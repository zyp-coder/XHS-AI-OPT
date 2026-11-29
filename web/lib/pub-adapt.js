/**
 * pub-adapt.js — 发布台 · 页面动作库（三家创作者后台的「传图填字 → 停/发」）
 *
 * 约定（很重要）：
 *  1) 这里的 NPA_* 全是「自包含注入函数」——由 background 用
 *     chrome.scripting.executeScript({ func: NPA_xx, args: [...] }) 注入到目标页面执行。
 *     函数体会被序列化，**不准引用本文件/外部的任何变量**（除了入参 args 和浏览器全局）。
 *     因此每个函数内部自带一份小工具（sleep / 可见判断 / 合成点击…）——是有意重复。
 *  2) 入参只走可结构化克隆的普通对象；文件走 base64 分片（NPA_BUF_ADD 攒、平台上传函数拼 File）。
 *     分片攒在 window.__npaBuf（同一扩展在同 frame 的注入共享同一世界，多次注入能接力）。
 *  3) 合成事件（dispatchEvent）三家都已实测吃得下：填入用它、话题芯片走「打字开下拉 → 点条目」。
 *     抖音上传的 input 是「点击时才创建、从不进 DOM」——先 NPA_DY_HOOK（MAIN world）再点上传区。
 *     小红书「发布」按钮封在 <xhs-publish-btn> 的 closed shadow 里——靠 lib/pub-shadow-hook.js
 *     （document_start·MAIN 强制 open 并记档）开壳后，NPA_XHS_SEND 才找得到它。
 *  4) 本文件不碰站外接口，只有页面内的 DOM 动作（老板红线：就浏览器扩展的形式）。
 *  5) 点击一律走 humanClick 拟真（2026-10-11 防风控加固）：轨迹移动 → 悬停 → 按下 → 抬起，
 *     落点 ±2px、时序随机——磨掉「凭空闪现 / 永远正中 / 零间隔」三个机器特征。
 *     填字不做逐字模拟（内容本来就是复制粘贴场景，一次性填入即真）。
 *     humanClick 在各函数体内联一份——同 1) 的约束（会被序列化，引不了外部）。
 *  6) 节奏加厚（2026-10-11 四十三改，发布方式三档同批）：进页先安顿 2~6 秒并随便晃几步鼠标；
 *     每处落字前 / 落完各停一拍；全自动发布前整页下限 60~90 秒＋贴到按钮旁停 1~3 秒再点；
 *     发完定住 2~5 秒再走。目的是把「填完即发、开页即动手」的节奏磨成人的节奏。
 *  7) 手发核收（四十三改）：NPA_PUB_CHECK——hold 档「备好等您点」把页面交到用户手上后，
 *     background 在标签页一动 / 每分钟时注入这里看「点了发布没有」；只认明确成功特征，
 *     拿不准一律算没发（误报会把没发的标成已发，比漏报糟）。
 */

/* 分片大小（base64 字符数；3MB ≈ 2.2MB 原始文件一片） */
const NPA_CHUNK = 3 * 1024 * 1024;

/* ── 通用：攒分片（三家用同一套；key 形如 pub:<篇id>:<i>） ── */
const NPA_BUF_ADD = function (args) {
  const { key, b64, done } = args;
  const w = window;
  if (!w.__npaBuf) w.__npaBuf = {};
  if (!w.__npaBuf[key]) w.__npaBuf[key] = { parts: [], done: false };
  const rec = w.__npaBuf[key];
  rec.parts.push(b64 || '');
  if (done) rec.done = true;
  return { ok: true, parts: rec.parts.length, done: rec.done };
};
const NPA_BUF_CLEAR = function (args) {
  const w = window;
  if (w.__npaBuf && args && args.key) delete w.__npaBuf[args.key];
  return { ok: true };
};
/* 由分片拼出 File（供各平台上传统一调用；不导出，写在各函数体内的同名小工具里） */

/* ── 通用：探针（登录没有 / 页面到没到） ── */
const NPA_PROBE = function (args) {
  const pid = (args && args.pid) || '';
  const url = location.href;
  const txt = (document.body ? document.body.innerText : '').slice(0, 4000);
  const loginByUrl = /(^|\/\/)([^/]*\.)?(login|sso)\b/i.test(url) || /\/login/i.test(url);
  const loginByText = /扫码登录|登录后|请登录|二维码登录/.test(txt);
  const out = { url: url, login: loginByUrl || loginByText, ready: true };
  if (pid === 'xhs') {
    /* 发布按钮在 <xhs-publish-btn> 的 shadow 里——只认精确「发布」，别把导航「发布笔记」算进来 */
    const hasPub = (root) => {
      let els = [];
      try { els = root.querySelectorAll('button'); } catch (e) { return false; }
      for (const e of els) if ((e.innerText || '').trim() === '发布' && e.getBoundingClientRect().width > 0) return true;
      return false;
    };
    const host = document.querySelector('xhs-publish-btn');
    out.publishBtn = hasPub(document) || (host && host.shadowRoot && hasPub(host.shadowRoot)) ||
      (window.__npaShadowRoots || []).some(hasPub);
    out.shadowHook = !!window.__npaShadowHookOn;
    out.editor = !!document.querySelector('.tiptap.ProseMirror, .ql-editor');
  } else if (pid === 'douyin') {
    out.editor = !!document.querySelector('.zone-container[contenteditable], [contenteditable="true"]');
    out.publishBtn = !!([...document.querySelectorAll('button')].find(b => /^(发布|发布并保存)$/.test((b.innerText || '').trim())));
  } else if (pid === 'channels') {
    out.form = !!document.querySelector('.input-editor');
  }
  return out;
};

/* ── 通用：手发核收（四十三改）：hold 档交出页面后「您点完发布没有」看一眼。
   成功特征按各家发布后落点 + 成功吐司写（视频号吐司在表单 iframe 里，连同源 iframe 一起扫）；
   只认明确成功，拿不准算没发（误报会把没发的标成已发）。── */
const NPA_PUB_CHECK = function (args) {
  const pid = (args && args.pid) || '';
  const href = location.href;
  const texts = [];
  try { if (document.body) texts.push(document.body.innerText.slice(0, 6000)); } catch (e) {}
  try {
    for (const f of document.querySelectorAll('iframe')) {
      let d = null;
      try { d = f.contentDocument; } catch (e) { continue; }
      if (d && d.body) texts.push(d.body.innerText.slice(0, 6000));
    }
  } catch (e) {}
  const t = texts.join('\n');
  if (pid === 'xhs') {
    if (/\/publish\/success/.test(href) || /发布成功/.test(t)) return { sent: true, url: href };
  } else if (pid === 'douyin') {
    if (/\/content\/manage/.test(href) || /发布成功|作品发布成功/.test(t)) return { sent: true, url: href };
  } else if (pid === 'channels') {
    if (/\/platform\/post\/list|\/platform\/post\/created/.test(href) || /发表成功|发布成功|已发表/.test(t)) return { sent: true, url: href };
  }
  return { sent: false, url: href };
};

/* ═══════════════ 📕 小红书（creator.xiaohongshu.com/publish/publish） ═══════════════
   已探明：图文 input[accept=".jpg,.jpeg,.png,.webp"][multiple] 常驻 .img-list；
   标题 input[placeholder*=标题]（原生 setter + input 事件）；
   正文 .tiptap.ProseMirror（execCommand insertText）；
   话题＝打字 '#词' 开 .tippy-box 下拉 → 点 .item → 落 a.tiptap-topic；
   页面里有屏幕外克隆（负坐标），一切找元素都走「可见优先」。 */

/** 切到「上传图文 / 上传视频」页签（进错 tab 时 find input 落空） */
const NPA_XHS_TAB = function (args) {
  const want = (args && args.isVideo) ? '上传视频' : '上传图文';
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.x >= 0 && r.y >= 0; };
  /* 拟真点击（约定见文件头 5）；内联是注入约束决定的，别外提成公共函数 */
  const humanClick = async (el) => {
    const r = el.getBoundingClientRect();
    const tx = r.x + r.width / 2 + (r.width > 8 ? Math.random() * 4 - 2 : 0);
    const ty = r.y + r.height / 2 + (r.height > 8 ? Math.random() * 4 - 2 : 0);
    if (!window.__npaMouse) window.__npaMouse = { x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight };
    const sx = window.__npaMouse.x, sy = window.__npaMouse.y;
    const base = { bubbles: true, cancelable: true, composed: true, view: window };
    const ev = (C, t, x, y, o) => new C(t, Object.assign({ clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }, base, o || {}));
    const steps = 3 + Math.floor(Math.random() * 4);
    for (let i = 1; i <= steps; i++) {
      const k = i / steps, last = i === steps;
      const x = last ? tx : sx + (tx - sx) * k + (Math.random() * 6 - 3);
      const y = last ? ty : sy + (ty - sy) * k + (Math.random() * 6 - 3);
      const under = document.elementFromPoint(x, y) || el;
      under.dispatchEvent(ev(PointerEvent, 'pointermove', x, y));
      under.dispatchEvent(ev(MouseEvent, 'mousemove', x, y));
      await sleep(15 + Math.random() * 40);
    }
    el.dispatchEvent(ev(PointerEvent, 'pointerover', tx, ty));
    el.dispatchEvent(ev(PointerEvent, 'pointerenter', tx, ty, { bubbles: false, composed: false, cancelable: false }));
    el.dispatchEvent(ev(MouseEvent, 'mouseover', tx, ty));
    el.dispatchEvent(ev(MouseEvent, 'mouseenter', tx, ty, { bubbles: false, composed: false, cancelable: false }));
    await sleep(90 + Math.random() * 160);
    el.dispatchEvent(ev(PointerEvent, 'pointerdown', tx, ty, { button: 0, buttons: 1, pressure: 0.5 }));
    el.dispatchEvent(ev(MouseEvent, 'mousedown', tx, ty, { button: 0, buttons: 1 }));
    await sleep(50 + Math.random() * 80);
    el.dispatchEvent(ev(PointerEvent, 'pointerup', tx, ty, { button: 0, buttons: 0, pressure: 0 }));
    el.dispatchEvent(ev(MouseEvent, 'mouseup', tx, ty, { button: 0, buttons: 0 }));
    el.dispatchEvent(ev(MouseEvent, 'click', tx, ty, { button: 0, buttons: 0, detail: 1 }));
    window.__npaMouse = { x: tx, y: ty };
  };
  return (async () => {
    /* 进页安顿（四十三改）：刚落页先停 2~6 秒、随便晃几步鼠标——磨掉「开页即动手」的节奏特征 */
    if (!window.__npaMouse) window.__npaMouse = { x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight };
    const settleUntil = Date.now() + 2000 + Math.random() * 4000;
    while (Date.now() < settleUntil) {
      const m = window.__npaMouse;
      m.x = Math.max(2, Math.min(window.innerWidth - 2, m.x + (Math.random() * 260 - 130)));
      m.y = Math.max(2, Math.min(window.innerHeight - 2, m.y + (Math.random() * 220 - 110)));
      const under = document.elementFromPoint(m.x, m.y);
      if (under) {
        const base = { bubbles: true, cancelable: true, composed: true, view: window };
        under.dispatchEvent(new PointerEvent('pointermove', Object.assign({ clientX: m.x, clientY: m.y, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }, base)));
        under.dispatchEvent(new MouseEvent('mousemove', Object.assign({ clientX: m.x, clientY: m.y }, base)));
      }
      await sleep(180 + Math.random() * 420);
    }
    const el = (() => {
      const cands = [...document.querySelectorAll('div,span,button,a')].filter(e => {
        if ((e.innerText || '').trim() !== want) return false;
        if (e.children.length > 2) return false;
        return vis(e);
      });
      if (!cands.length) return null;
      cands.sort((a, b) => a.getBoundingClientRect().width - b.getBoundingClientRect().width);
      return cands[0];
    })();
    if (el) await humanClick(el);
    await sleep(900);
    return { ok: true, tab: want, clicked: !!el };
  })();
};

/** 传图/传视频：找常驻 input → 分片拼 File → DataTransfer 塞 → change → 等素材挂上编辑器 */
const NPA_XHS_UPLOAD = function (args) {
  const { keys, isVideo } = args;   // keys＝每份文件的 __npaBuf key
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  return (async () => {
    const pickInput = () => {
      const all = [...document.querySelectorAll('input[type="file"]')];
      const cand = all.filter(i => {
        const ac = String(i.accept || '');
        if (!ac) return false;
        if (/pdf|doc|ppt|\.txt/i.test(ac)) return false;     // 附件上传口，不要
        if (isVideo) return /video|mp4|mov|m4v|avi/i.test(ac);
        return /image|jpg|jpeg|png|webp/i.test(ac);
      });
      if (!cand.length) return null;
      const multi = cand.find(i => i.multiple) || cand[0];
      return multi;
    };
    let inp = null;
    for (let i = 0; i < 10 && !inp; i++) { inp = pickInput(); if (!inp) await sleep(600); }
    if (!inp) return { ok: false, msg: '没找到上传口（是不是还没进对应页签？）' };

    const buf = window.__npaBuf || {};
    const dt = new DataTransfer();
    const missed = [];
    for (const k of (keys || [])) {
      const rec = buf[k];
      if (!rec || !rec.done) { missed.push(k); continue; }
      const bin = atob(rec.parts.join(''));
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      const name = k.split('|')[1] || 'file';
      /* 认真身，别信名字：出图那套内容是 JPEG、名字却被叫成 .png，照扩展名递过去平台静默不收
         （2026-10-29 实踩：小红书缩略图 0/4、编辑器不出，等满 8 分钟）。只看头几个字节定：
         JPEG FFD8FF / PNG 89504E47 / GIF / WEBP / MP4·MOV(ftyp)。 */
      const real = (() => {
        const u = arr;
        if (u.length >= 12) {
          if (u[0] === 0xFF && u[1] === 0xD8 && u[2] === 0xFF) return 'image/jpeg';
          if (u[0] === 0x89 && u[1] === 0x50 && u[2] === 0x4E && u[3] === 0x47) return 'image/png';
          if (u[0] === 0x47 && u[1] === 0x49 && u[2] === 0x46 && u[3] === 0x38) return 'image/gif';
          if (u[0] === 0x52 && u[1] === 0x49 && u[2] === 0x46 && u[3] === 0x46 && u[8] === 0x57 && u[9] === 0x45 && u[10] === 0x42 && u[11] === 0x50) return 'image/webp';
          if (u[4] === 0x66 && u[5] === 0x74 && u[6] === 0x79 && u[7] === 0x70) {
            return /qt/i.test(String.fromCharCode(u[8], u[9], u[10], u[11])) ? 'video/quicktime' : 'video/mp4';
          }
        }
        return '';
      })();
      let mime = real;
      if (isVideo ? !/^video\//.test(mime) : !/^image\//.test(mime)) {
        mime = isVideo ? (/\.mov$/i.test(name) ? 'video/quicktime' : 'video/mp4') : (/\.png$/i.test(name) ? 'image/png' : /\.webp$/i.test(name) ? 'image/webp' : 'image/jpeg');
      }
      const ext = ({ 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'video/mp4': '.mp4', 'video/quicktime': '.mov' })[mime] || '';
      const fname = !ext ? name : (/\.[a-z0-9]{2,5}$/i.test(name) ? name.replace(/\.[a-z0-9]{2,5}$/i, ext) : name + ext);
      dt.items.add(new File([arr], fname, { type: mime }));
      delete buf[k];
    }
    if (!dt.files.length) return { ok: false, msg: '文件分片没攒齐：' + missed.join(',') };
    inp.files = dt.files;
    inp.dispatchEvent(new Event('change', { bubbles: true }));

    /* 等素材挂上：缩略图数量齐 / 视频等「更换」或时长的出现 */
    const needN = dt.files.length;
    for (let i = 0; i < 120; i++) {
      await sleep(1000);
      const imgs = document.querySelectorAll('.img-list img, [class*="img-list"] img').length;
      if (!isVideo && imgs >= needN) return { ok: true, n: dt.files.length };
      if (isVideo) {
        const vt = document.querySelector('video, [class*="video-container"], [class*="videoBox"]');
        if (vt) return { ok: true, n: dt.files.length };
      }
    }
    return { ok: false, msg: '素材传上去了但没见编辑器就绪' };
  })();
};

/** 填标题 + 正文 + 话题（先清空再填——草稿恢复的旧内容不跟新稿混） */
const NPA_XHS_FILL = function (args) {
  const { title, body, tags } = args;
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.x >= 0 && r.y >= 0; };
  /* 小红书标题硬上限 20 字：超了页面拦「标题最多输入20字哦~」，发布按钮点了没反应。
     优先收在标点/右引号后（保住前半句钩子），断点太靠前或没有才硬切。 */
  const clip20 = (s) => {
    const str = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    if (str.length <= 20) return str;
    let units;
    try { units = [...new Intl.Segmenter('zh', { granularity: 'grapheme' }).segment(str)].map(x => x.segment); }
    catch (_) { units = Array.from(str); }
    let out = '', cut = 0;
    for (const u of units) {
      if ((out + u).length > 20) break;
      out += u;
      if (/[。！？；：，、…—|·\s”’」』）】]/.test(u)) cut = out.length;
    }
    if (cut < 10) cut = out.length;
    let head = out.slice(0, cut).replace(/[\s，、：；…—|·]+$/, '').trim();
    const o = (head.match(/[“‘「『]/g) || []).length, c = (head.match(/[”’」』]/g) || []).length;
    if (o > c) head = head.replace(/^[“‘「『]\s*/, '');
    return head || out;
  };
  /* 拟真点击（约定见文件头 5）；内联是注入约束决定的，别外提成公共函数 */
  const humanClick = async (el) => {
    const r = el.getBoundingClientRect();
    const tx = r.x + r.width / 2 + (r.width > 8 ? Math.random() * 4 - 2 : 0);
    const ty = r.y + r.height / 2 + (r.height > 8 ? Math.random() * 4 - 2 : 0);
    if (!window.__npaMouse) window.__npaMouse = { x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight };
    const sx = window.__npaMouse.x, sy = window.__npaMouse.y;
    const base = { bubbles: true, cancelable: true, composed: true, view: window };
    const ev = (C, t, x, y, o) => new C(t, Object.assign({ clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }, base, o || {}));
    const steps = 3 + Math.floor(Math.random() * 4);
    for (let i = 1; i <= steps; i++) {
      const k = i / steps, last = i === steps;
      const x = last ? tx : sx + (tx - sx) * k + (Math.random() * 6 - 3);
      const y = last ? ty : sy + (ty - sy) * k + (Math.random() * 6 - 3);
      const under = document.elementFromPoint(x, y) || el;
      under.dispatchEvent(ev(PointerEvent, 'pointermove', x, y));
      under.dispatchEvent(ev(MouseEvent, 'mousemove', x, y));
      await sleep(15 + Math.random() * 40);
    }
    el.dispatchEvent(ev(PointerEvent, 'pointerover', tx, ty));
    el.dispatchEvent(ev(PointerEvent, 'pointerenter', tx, ty, { bubbles: false, composed: false, cancelable: false }));
    el.dispatchEvent(ev(MouseEvent, 'mouseover', tx, ty));
    el.dispatchEvent(ev(MouseEvent, 'mouseenter', tx, ty, { bubbles: false, composed: false, cancelable: false }));
    await sleep(90 + Math.random() * 160);
    el.dispatchEvent(ev(PointerEvent, 'pointerdown', tx, ty, { button: 0, buttons: 1, pressure: 0.5 }));
    el.dispatchEvent(ev(MouseEvent, 'mousedown', tx, ty, { button: 0, buttons: 1 }));
    await sleep(50 + Math.random() * 80);
    el.dispatchEvent(ev(PointerEvent, 'pointerup', tx, ty, { button: 0, buttons: 0, pressure: 0 }));
    el.dispatchEvent(ev(MouseEvent, 'mouseup', tx, ty, { button: 0, buttons: 0 }));
    el.dispatchEvent(ev(MouseEvent, 'click', tx, ty, { button: 0, buttons: 0, detail: 1 }));
    window.__npaMouse = { x: tx, y: ty };
  };
  return (async () => {
    const warn = [];
    /* 进度信标：填字注入超时后外面读 window.__npaFill，才知道是卡在标题、正文还是话题 */
    const beacon = (step, extra) => { try { window.__npaFill = Object.assign({ step: step, at: Date.now() }, extra || {}); } catch (e) {} };
    beacon('title');
    /* 标题：不按「x/y 都为正」筛（页面滚下去会被漏掉），有多个时优先屏内的 */
    const tis = [...document.querySelectorAll('input')].filter(i => /标题/.test(i.placeholder || '') && !i.disabled && (() => { const r = i.getBoundingClientRect(); return r.width > 0 && r.height > 0; })());
    const ti = (() => {
      if (!tis.length) return null;
      const inView = (e) => { const r = e.getBoundingClientRect(); return r.y > -4 && r.y < window.innerHeight; };
      return tis.filter(inView)[0] || tis[0];
    })();
    if (ti) {
      try {
        const r0 = ti.getBoundingClientRect();
        if (r0.y < 0 || r0.y > window.innerHeight) { ti.scrollIntoView({ block: 'center' }); await sleep(300); }
      } catch (e) {}
      await humanClick(ti);
      await sleep(400 + Math.random() * 800);   // 点进停一拍（四十三改）
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(ti, clip20(title));
      ti.dispatchEvent(new Event('input', { bubbles: true }));
      ti.dispatchEvent(new Event('change', { bubbles: true }));
      await sleep(500 + Math.random() * 1000);  // 落完停一拍再挪去正文（四十三改）
    } else warn.push('标题框没找到');
    beacon('editor');

    /* 正文编辑器：传完素材页面还会换一版，先等它出来（最多 ~20 秒）；
       认几种长相（tiptap 各版本 / 一般可编辑框 / 兜底 textarea），套壳（shadow）里的也翻进去。
       不按「x/y 都为正」筛：页面滚下去后框顶在屏幕外，会被当成不存在漏掉 */
    const findEd = () => {
      const roots = [document];
      const walk = (root) => {
        let all = [];
        try { all = [...root.querySelectorAll('*')]; } catch (e) { return; }
        for (const el of all) {
          let sr = null;
          try { sr = el.shadowRoot; } catch (e) {}
          if (sr && roots.indexOf(sr) < 0) { roots.push(sr); walk(sr); }
        }
      };
      walk(document);
      try { for (const r of (window.__npaShadowRoots || [])) if (r && roots.indexOf(r) < 0) roots.push(r); } catch (e) {}
      const hit = [];
      for (const root of roots) {
        let list = [];
        try { list = [...root.querySelectorAll('.tiptap.ProseMirror, .tiptap, .ProseMirror, .ql-editor, [contenteditable]:not([contenteditable="false"]), textarea')]; } catch (e) { continue; }
        for (const e of list) {
          if (hit.indexOf(e) >= 0 || e.tagName === 'INPUT' || e.disabled || e.readOnly) continue;
          if (!(e.isContentEditable || e.tagName === 'TEXTAREA')) continue;
          const r = e.getBoundingClientRect();
          if (r.width <= 200 || r.height <= 40) continue;
          hit.push(e);
        }
      }
      if (!hit.length) return null;
      const inView = (e) => { const r = e.getBoundingClientRect(); return r.y > -4 && r.y < window.innerHeight; };
      hit.sort((a, b) => {
        const ia = inView(a) ? 1 : 0, ib = inView(b) ? 1 : 0;
        if (ia !== ib) return ib - ia;
        return b.getBoundingClientRect().width - a.getBoundingClientRect().width;
      });
      return hit[0];
    };
    let ed = null;
    for (let i = 0; i < 40 && !ed; i++) { ed = findEd(); if (!ed) await sleep(500); }
    if (!ed) {
      let nEd = 0, nSr = 0;
      try { nEd = document.querySelectorAll('[contenteditable]').length; } catch (e) {}
      try { nSr = (window.__npaShadowRoots || []).length; } catch (e) {}
      return { ok: false, msg: '正文编辑器没找到（页面上可编辑框 ' + nEd + ' 个、套壳层 ' + nSr + ' 个；页面 ' + String(location.href).slice(0, 90) + '）', warn };
    }
    beacon('body');
    try {
      const r0 = ed.getBoundingClientRect();
      if (r0.y < 0 || r0.y > window.innerHeight) { ed.scrollIntoView({ block: 'center' }); await sleep(400); }
    } catch (e) {}
    await humanClick(ed);
    ed.focus();
    await sleep(400 + Math.random() * 800);   // 点进来停一拍（四十三改）
    /* 清空 */
    try { document.execCommand('selectAll'); document.execCommand('delete'); } catch (e) {}
    await sleep(150);
    /* 正文 */
    const put = (t) => { document.execCommand('insertText', false, t); };
    const putBody = () => {
      try { document.execCommand('selectAll'); document.execCommand('delete'); } catch (e) {}
      const lines = String(body || '').split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (i) document.execCommand('insertParagraph');
        put(lines[i]);
      }
    };
    const bodyTxt = () => String(ed.tagName === 'TEXTAREA' ? (ed.value || '') : (ed.innerText || ed.textContent || '')).replace(/[\u200b\s]/g, '');
    putBody();
    await sleep(500 + Math.random() * 1000);   // 落完停一拍再接话题（四十三改）
    /* 落完当场核对：框里没字就再填一遍（编辑器没吃进插入时最常见），两遍都不行才交给人 */
    for (let i = 0; i < 2 && !bodyTxt(); i++) {
      try {
        const sel = window.getSelection();
        const rng = document.createRange();
        rng.selectNodeContents(ed);
        sel.removeAllRanges();
        sel.addRange(rng);
      } catch (e) {}
      ed.focus();
      await sleep(300);
      putBody();
      await sleep(800);
    }
    if (!bodyTxt()) {
      const rb = ed.getBoundingClientRect();
      return { ok: false, msg: '正文框找到了但字没落进去（框 ' + Math.round(rb.width) + '×' + Math.round(rb.height) + '）', warn };
    }
    /* 话题：正文底下空一行，打 '#词' 开下拉 → 点匹配的（没有就点第一条）；
       下拉没开就点工具栏「话题」再来一遍；两遍都不开才留纯文字并记进回执 */
    const norm = (s) => String(s || '').replace(/^[#＃]/, '').replace(/[\s\u200b]/g, '');
    const topicWrap = () => [...document.querySelectorAll('.tippy-box, .tippy-content, [class*="popover"], [class*="dropdown"], [class*="suggest"], [class*="mention"], [role="listbox"]')].filter(vis);
    const pickItem = (want) => {
      let firstAny = null;
      for (const box of topicWrap()) {
        let its = [];
        try { its = [...box.querySelectorAll('.item, li, [class*="item"], [class*="option"], [role="option"]')]; } catch (e) { continue; }
        its = its.filter(it => vis(it) && String(it.innerText || it.textContent || '').trim());
        if (!its.length) continue;
        const hit = its.find(it => norm(it.innerText || it.textContent) === norm(want));
        if (hit) return hit;
        if (!firstAny) firstAny = its[0];
      }
      return firstAny;
    };
    /* 把光标前刚打的那串删掉（下拉没开、换「话题」按钮重来时用） */
    const backspace = (n) => {
      try {
        const sel = window.getSelection();
        if (!sel || !sel.rangeCount) return;
        const r = sel.getRangeAt(0);
        if (r.startContainer.nodeType !== 3) return;
        r.setStart(r.startContainer, Math.max(0, r.startOffset - n));
        sel.removeAllRanges();
        sel.addRange(r);
        document.execCommand('delete');
      } catch (e) {}
    };
    const callTopicBtn = async () => {
      const btn = [...document.querySelectorAll('button, [role="button"], [class*="btn"], span, div')].find(e => {
        const t = String(e.innerText || e.textContent || '').trim();
        return /^[#＃]?\s*话题\s*$/.test(t) && e.children.length <= 3 && vis(e);
      });
      if (!btn) return false;
      await humanClick(btn);
      await sleep(600);
      return true;
    };
    beacon('tags', { n: (tags || []).length, tag: 0 });
    const tagFail = [];
    let tagsOk = 0;
    const tagList = (tags || []).map(x => String(x).replace(/^#/, '').trim()).filter(Boolean);
    /* 话题是填字里最磨时间的一段：下拉不出来时每个要删掉重打一遍，7 个就能把注入拖过超时线。
       给这一段总预算 20 秒，超了剩下的按纯文字补进正文——照样带上，只是没有芯片。 */
    const tagT0 = Date.now();
    const TAG_BUDGET_MS = 20000;
    let firstTag = true;
    for (let ti = 0; ti < tagList.length; ti++) {
      const word = tagList[ti];
      beacon('tags', { n: tagList.length, tag: ti + 1 });
      if (Date.now() - tagT0 > TAG_BUDGET_MS) {
        const rest = tagList.slice(ti);
        put(' ' + rest.map(w => '#' + w).join(' '));
        warn.push('话题到时限了·剩下 ' + rest.length + ' 个按纯文字带上（' + rest.join('、') + '）');
        rest.forEach((w) => tagFail.push(w));
        break;
      }
      if (firstTag) { document.execCommand('insertParagraph'); document.execCommand('insertParagraph'); firstTag = false; }
      else put(' ');
      put('#' + word);
      let item = null;
      for (let i = 0; i < 30 && !item; i++) { await sleep(150); item = pickItem(word); if (Date.now() - tagT0 > TAG_BUDGET_MS) break; }
      if (!item && Date.now() - tagT0 <= TAG_BUDGET_MS) {
        /* 兜底：删掉刚打的 '#词'，点工具栏「话题」把下拉叫出来再打一遍；按钮也没有就退回纯文字 */
        backspace(word.length + 1);
        await sleep(250);
        if (await callTopicBtn()) {
          put(word);   // 按钮已经把 '#' 插进编辑器了
          for (let i = 0; i < 20 && !item; i++) { await sleep(150); item = pickItem(word); if (Date.now() - tagT0 > TAG_BUDGET_MS) break; }
        } else {
          put('#' + word);   // 没有「话题」按钮：按纯文字留着
        }
      }
      if (item) { await humanClick(item); await sleep(450); tagsOk++; }
      else { put(' '); tagFail.push(word); }
    }
    /* 🏷 回执口径（2026-11-28 老板要「发出去的稿面上看得见井号」）：报几个成芯片、几个只留成纯文字——
       纯文字那也是带上了，别写成「没落上」让人以为整批丢了。 */
    if (tagList.length) {
      warn.push(tagFail.length
        ? ('话题 ' + tagList.length + ' 个：芯片落上 ' + tagsOk + ' 个、纯文字带上 ' + tagFail.length + ' 个（' + tagFail.join('、') + '）')
        : ('话题 ' + tagList.length + ' 个全成芯片了'));
    }
    beacon('done');
    return { ok: true, warn: warn, tagsFail: tagFail, tagsOk: tagsOk, tagsN: tagList.length };
  })();
};

/** 📍 小红书「添加地点」：点开地点选择 → 搜基础配置里的详细地址 → 选第一条（老板 2026-11-18 口径）。
 *  失败只回报、不拦发布；exec-core 拿 placeWarn 在回执/顶条上标一句。 */
const NPA_XHS_PLACE = function (args) {
  const place = String((args && args.place) || '').trim();
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const hasSize = (e) => { try { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; } catch (x) { return false; } };
  const inView = (e) => { try { const r = e.getBoundingClientRect(); return r.y > -4 && r.y < window.innerHeight; } catch (x) { return false; } };
  const humanClick = async (el) => {
    const r = el.getBoundingClientRect();
    const tx = r.x + r.width / 2 + (r.width > 8 ? Math.random() * 4 - 2 : 0);
    const ty = r.y + r.height / 2 + (r.height > 8 ? Math.random() * 4 - 2 : 0);
    const base = { bubbles: true, cancelable: true, composed: true, view: window };
    const ev = (C, t, x, y, o) => new C(t, Object.assign({ clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }, base, o || {}));
    el.dispatchEvent(ev(PointerEvent, 'pointerover', tx, ty));
    el.dispatchEvent(ev(PointerEvent, 'pointerenter', tx, ty, { bubbles: false, composed: false, cancelable: false }));
    el.dispatchEvent(ev(MouseEvent, 'mousemove', tx, ty));
    el.dispatchEvent(ev(MouseEvent, 'mouseover', tx, ty));
    await sleep(90 + Math.random() * 120);
    el.dispatchEvent(ev(PointerEvent, 'pointerdown', tx, ty, { button: 0, buttons: 1, pressure: 0.5 }));
    el.dispatchEvent(ev(MouseEvent, 'mousedown', tx, ty, { button: 0, buttons: 1 }));
    await sleep(50 + Math.random() * 70);
    el.dispatchEvent(ev(PointerEvent, 'pointerup', tx, ty, { button: 0, buttons: 0, pressure: 0 }));
    el.dispatchEvent(ev(MouseEvent, 'mouseup', tx, ty, { button: 0, buttons: 0 }));
    el.dispatchEvent(ev(MouseEvent, 'click', tx, ty, { button: 0, buttons: 0, detail: 1 }));
  };
  return (async () => {
    if (!place) return { ok: true, skip: true, msg: '没配定位' };
    const findTrigger = () => {
      const wraps = [...document.querySelectorAll('.address-card-select, [class*="address-card"], [class*="address-select"]')].filter(hasSize);
      for (const w of wraps) {
        const el = [...w.querySelectorAll('.d-select, [class*="select"]')].filter(hasSize)[0];
        if (el) return el;
      }
      const byText = [...document.querySelectorAll('div,span,button,a')].filter(e => {
        const t = String(e.innerText || e.textContent || '').trim();
        return /^添加地[点址]$/.test(t) && e.children.length <= 3 && hasSize(e);
      });
      return byText[byText.length - 1] || null;
    };
    let trg = null;
    for (let i = 0; i < 20 && !trg; i++) { trg = findTrigger(); if (!trg) await sleep(300); }
    if (!trg) return { ok: false, msg: '页面上没找到「添加地点」' };
    if (!inView(trg)) { try { trg.scrollIntoView({ block: 'center' }); await sleep(350); } catch (e) {} }
    await humanClick(trg);
    /* 面板里的搜索框（也可能是个直接列附近地点的列表，没输入框） */
    const findInput = () => [...document.querySelectorAll('input')].filter(i => hasSize(i) && !i.disabled && !i.readOnly)
      .find(i => /搜|地点|位置|地址|附近/.test(i.placeholder || '')) || null;
    const pickFirst = () => {
      const boxes = [...document.querySelectorAll('[class*="poi"], [class*="address"], [class*="location"], [class*="popover"], [class*="dropdown"], [role="listbox"]')].filter(hasSize);
      for (const b of boxes) {
        let its = [];
        try { its = [...b.querySelectorAll('li, [class*="item"], [class*="cell"], [class*="option"], [role="option"]')]; } catch (e) { continue; }
        its = its.filter(it => hasSize(it) && !it.querySelector('input') && String(it.innerText || it.textContent || '').trim().length >= 2);
        if (its.length) return its[0];
      }
      return null;
    };
    let inp = null, item = null;
    for (let i = 0; i < 30 && !inp && !item; i++) { inp = findInput(); if (!inp) item = pickFirst(); if (!inp && !item) await sleep(200); }
    if (inp) {
      await humanClick(inp);
      await sleep(250);
      try {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(inp, place);
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.dispatchEvent(new Event('change', { bubbles: true }));
      } catch (e) {
        try { inp.value = place; inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (e2) {}
      }
      for (let i = 0; i < 30 && !item; i++) { await sleep(200); item = pickFirst(); }
    }
    if (!item) return { ok: false, msg: '搜「' + place + '」没出地点（面板' + (inp ? '开了、没结果' : '没开') + '）' };
    const picked = String(item.innerText || item.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    await humanClick(item);
    await sleep(700);
    return { ok: true, picked: picked, place: place };
  })();
};

/** 复制到剪贴板这件事没有公共函数：clipboard API 优先、被拒退 execCommand 临时框，两处逻辑各自内联在
 *  注入函数里——executeScript 只搬那一个函数的源码进页面，公共名字在页面里是空的（11-28 长文就是这么炸的）。 */

/** 📝 小红书「长文模式」一趟（2026-11-28 照公网实测页重写，五段路）：
 *    ①发布页顶页签 div.creator-tab「写长文」→ 进的是**长文首页**（新的创作／导入链接／长文合集／草稿箱），不是编辑页；
 *    ②点「新的创作」才进编辑页——标题是 textarea[placeholder=输入标题]（上限 64），
 *      正文是 div.tiptap.ProseMirror（空着只有 40px 高，别拿高度当门槛），粘 text/plain 会自动按行切 <p>；
 *    ③编辑页页脚只有 暂存离开／一键排版，**没有发布钮**——必须点「一键排版」（标题空着会被拦「请输入标题」），
 *      面板里 19 套模板默认选中一个，正文按约 330 字/张切成卡片（71 字实测共 2 张，编辑器硬上限 10000 字），底部出现「下一步」；
 *    ④「下一步」到发布信息页 .publish-page-content，提交钮是 <xhs-publish-btn submit-text=发布>（壳在 closed shadow 里，
 *      由 pub-shadow-hook 开壳后交给 NPA_XHS_SEND 点，与图文同一颗钮）。
 *    ⑤**这屏的「正文描述」是空框**（长文正文只变成卡片图，没带进描述，上限 1000 字），标题倒是自动带过来了——
 *      照老板 11-28 口径正常填文章内容、话题沿用图文那条实测机制（打 '#词' 开下拉 → 点条目，落不上留纯文字并记回执）。
 *  ✅ 不要封面、不要配图、不为塞图文框砍字数（老板 11-27 定的长文·B 档）。
 *  ⚠️ 话题别在②的编辑器里打：那儿打「#」不弹话题，只会在卡片图上留一串裸井号（11-28 实测）——要话题就在⑤打。
 *  ⚠️ 点完下一步会弹一句 d-toast「笔记图片生成中，请稍后...」，但同一刻卡片图已在预览区、钮也没禁用，
 *     隐藏窗口里那枚 toast 的自动消失定时器还会被掐掉不走——所以拿「预览图张数＋submit-disabled」当闸，别拿这句文案当闸。
 *  返回 {ok, copied, mode, filled, info, warn, boxes, chars, paras, descChars, tagsOk, tagFail, imgs}：
 *  mode＝进到编辑页了；filled＝标题＋正文落上了；info＝走到发布信息页、看见那颗钮了。 */
const NPA_XHS_LONG = function (args) {
  const { title, body, tags } = args;
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.x >= 0 && r.y >= 0; };
  /* 长文标题框 maxlength=64（图文那个 20 字硬剪是另一条线，别套过来把长标题剪残）：超了才按句读收一刀 */
  const clipTitle = (s) => {
    const str = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    if (str.length <= 64) return str;
    let units;
    try { units = [...new Intl.Segmenter('zh', { granularity: 'grapheme' }).segment(str)].map(x => x.segment); }
    catch (_) { units = Array.from(str); }
    let out = '', cut = 0;
    for (const u of units) {
      if ((out + u).length > 64) break;
      out += u;
      if (/[。！？；：，、…—|·\s”’」』）】]/.test(u)) cut = out.length;
    }
    if (cut < 20) cut = out.length;
    return out.slice(0, cut).replace(/[\s，、：；…—|·]+$/, '').trim() || out;
  };
  /* 发布信息页那格「正文描述」上限 1000 字（实测打字即计数）：长文动辄两三千字，超了按整句收一刀，别在句子中间断 */
  const clipBody = (s, limit) => {
    const str = String(s == null ? '' : s).replace(/\r/g, '').trim();
    if (str.length <= limit) return str;
    let units;
    try { units = [...new Intl.Segmenter('zh', { granularity: 'grapheme' }).segment(str)].map(x => x.segment); }
    catch (_) { units = Array.from(str); }
    let out = '', cut = 0;
    for (const u of units) {
      if ((out + u).length > limit) break;
      out += u;
      if (/[。！？；…—\n”’」』）】]/.test(u)) cut = out.length;
    }
    if (cut < limit * 0.5) cut = out.length;
    return out.slice(0, cut).replace(/\s+$/, '');
  };
  const humanClick = async (el) => {
    const r = el.getBoundingClientRect();
    const tx = r.x + r.width / 2 + (r.width > 8 ? Math.random() * 4 - 2 : 0);
    const ty = r.y + r.height / 2 + (r.height > 8 ? Math.random() * 4 - 2 : 0);
    if (!window.__npaMouse) window.__npaMouse = { x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight };
    const sx = window.__npaMouse.x, sy = window.__npaMouse.y;
    const base = { bubbles: true, cancelable: true, composed: true, view: window };
    const ev = (C, t, x, y, o) => new C(t, Object.assign({ clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }, base, o || {}));
    const steps = 3 + Math.floor(Math.random() * 4);
    for (let i = 1; i <= steps; i++) {
      const k = i / steps, last = i === steps;
      const x = last ? tx : sx + (tx - sx) * k + (Math.random() * 6 - 3);
      const y = last ? ty : sy + (ty - sy) * k + (Math.random() * 6 - 3);
      const under = document.elementFromPoint(x, y) || el;
      under.dispatchEvent(ev(PointerEvent, 'pointermove', x, y));
      under.dispatchEvent(ev(MouseEvent, 'mousemove', x, y));
      await sleep(15 + Math.random() * 40);
    }
    el.dispatchEvent(ev(PointerEvent, 'pointerover', tx, ty));
    el.dispatchEvent(ev(MouseEvent, 'mouseover', tx, ty));
    await sleep(90 + Math.random() * 160);
    el.dispatchEvent(ev(PointerEvent, 'pointerdown', tx, ty, { button: 0, buttons: 1, pressure: 0.5 }));
    el.dispatchEvent(ev(MouseEvent, 'mousedown', tx, ty, { button: 0, buttons: 1 }));
    await sleep(50 + Math.random() * 80);
    el.dispatchEvent(ev(PointerEvent, 'pointerup', tx, ty, { button: 0, buttons: 0, pressure: 0 }));
    el.dispatchEvent(ev(MouseEvent, 'mouseup', tx, ty, { button: 0, buttons: 0 }));
    el.dispatchEvent(ev(MouseEvent, 'click', tx, ty, { button: 0, buttons: 0, detail: 1 }));
    window.__npaMouse = { x: tx, y: ty };
  };
  /* 兜底：粘不进去就逐行敲（清场同 pasteBody，只圈编辑器自己） */
  const putLines = (ed, text) => {
    ed.focus();
    try {
      const rg = document.createRange();
      rg.selectNodeContents(ed);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(rg);
      document.execCommand('delete');
    } catch (e) {}
    const lines = String(text || '').split('\n').filter(s => s.trim());
    for (let i = 0; i < lines.length; i++) {
      if (i) document.execCommand('insertParagraph');
      document.execCommand('insertText', false, lines[i]);
    }
  };
  /* 剪贴板：注入函数必须自包含——NPA_COPY_TEXT 长在后台，executeScript 只把这一个函数搬进页面，
     页面里没有那个名字，11-27 那趟就是第一行 ReferenceError 整段没跑完（回执只留了句「没填实」）。 */
  const copyText = async (text) => {
    const s = String(text || '');
    if (!s) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(s); return true; }
    } catch (e) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = s; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  };
  /* 页签找法照 NPA_XHS_TAB（图文那条实测能用）：文本精确相等、子节点≤2、可见、取最小框 */
  const findTab = (want) => {
    const cands = [...document.querySelectorAll('div,span,button,a')].filter((e) => {
      if ((e.innerText || '').trim() !== want) return false;
      if (e.children.length > 2) return false;
      return vis(e);
    });
    if (!cands.length) return null;
    cands.sort((a, b) => a.getBoundingClientRect().width - b.getBoundingClientRect().width);
    return cands[0];
  };
  /* 长文编辑页的标题是 textarea（图文那条才是 input），只认 input 就永远找不到——11-28 卡死在这儿 */
  const findTitle = () => [...document.querySelectorAll('input,textarea')].find(e => /标题/.test(e.placeholder || '') && vis(e));
  /* 正文框空着时只有 40px 高（塞了字才长起来），拿高度当门槛会把空编辑器判成「没找到」；只按宽度认 */
  const findBody = () => {
    const eds = [...document.querySelectorAll('.tiptap.ProseMirror, [contenteditable="true"]')].filter(e => {
      if (!vis(e)) return false;
      return e.getBoundingClientRect().width > 200;
    });
    eds.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width);
    return eds[0] || null;
  };
  /* 页面上按精确文字找可点的东西（新的创作／一键排版／下一步）：子节点≤2、可见、取最小框，避开轮盘里那份离屏克隆 */
  const findBtn = (want) => {
    const cands = [...document.querySelectorAll('button,div,span,a')].filter((e) => {
      if ((e.innerText || '').trim() !== want) return false;
      if (e.children.length > 2) return false;
      return vis(e);
    });
    if (!cands.length) return null;
    cands.sort((a, b) => a.getBoundingClientRect().width - b.getBoundingClientRect().width);
    return cands[0];
  };
  const putVal = (el, v) => {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    try { Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v); }
    catch (e) { try { el.value = v; } catch (e2) { return false; } }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  };
  /* 光标挪到编辑器末尾（话题要在正文尾巴上接着打） */
  const caretEnd = (ed) => {
    try {
      const rg = document.createRange();
      rg.selectNodeContents(ed);
      rg.collapse(false);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(rg);
    } catch (e) {}
  };
  /* 整篇粘进 tiptap：实测一页 ClipboardEvent('paste', text/plain) 就把每一行切成一个 <p>，比逐行 execCommand 稳。
     清场只能用 Range 圈编辑器自己——document.execCommand('selectAll') 在窗口失焦时会把整篇文档选上，
     紧接着的 paste 就被 ProseMirror 丢掉（11-28 空跑那趟 paras=0、页面吐「请填入你的正文」就是这么来的）。
     删完必须再 focus 一次：11-28 实测「框里原本有几十段、清完直接贴」会整贴丢（清场把焦点弄丢了），重新聚焦后同一份内容就吃进去了。 */
  const pasteBody = (ed, text) => {
    ed.focus();
    try {
      const rg = document.createRange();
      rg.selectNodeContents(ed);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(rg);
      document.execCommand('delete');
    } catch (e) {}
    try {
      ed.focus();
      caretEnd(ed);
      const dt = new DataTransfer();
      dt.setData('text/plain', String(text || ''));
      ed.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt }));
      return true;
    } catch (e) { return false; }
  };
  return (async () => {
    const warn = [];
    /* 整篇先备一份进剪贴板（入口没摸准时人接手直接粘）。不带 #话题——长文正文里打井号不弹话题，
       只会把一串裸「#词」印进排版卡片图上（11-28 实测），要话题走发布信息页那颗「话题」钮。 */
    const full = [String(title || '').trim(), String(body || '').trim()].filter(Boolean).join('\n\n');
    const copied = await copyText(full);
    /* 进页安顿（与图文那条同节拍）：先停 2~6 秒、随便晃几步鼠标，别一开页就动手 */
    if (!window.__npaMouse) window.__npaMouse = { x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight };
    const settleUntil = Date.now() + 2000 + Math.random() * 4000;
    while (Date.now() < settleUntil) {
      const m = window.__npaMouse;
      m.x = Math.max(2, Math.min(window.innerWidth - 2, m.x + (Math.random() * 260 - 130)));
      m.y = Math.max(2, Math.min(window.innerHeight - 2, m.y + (Math.random() * 220 - 110)));
      const under = document.elementFromPoint(m.x, m.y);
      if (under) {
        const bs = { bubbles: true, cancelable: true, composed: true, view: window };
        under.dispatchEvent(new PointerEvent('pointermove', Object.assign({ clientX: m.x, clientY: m.y, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }, bs)));
        under.dispatchEvent(new MouseEvent('mousemove', Object.assign({ clientX: m.x, clientY: m.y }, bs)));
      }
      await sleep(180 + Math.random() * 420);
    }
    /* ① 顶页签那排＝上传视频 / 上传图文 / 写长文 / 发博客，长文这篇挑「写长文」 */
    let mode = false, info = false, filled = false;
    const boxes = { tab: false, home: false, newcreate: false, title: false, body: false, tpl: false, next: false, pub: false, desc: false, imgs: false };
    const entry = findTab('写长文');
    boxes.tab = !!entry;
    if (!entry) {
      warn.push('页面上没有「写长文」这一页签（整篇已复制好，请手点入口再粘贴）');
      return { ok: true, copied, mode, filled, info, warn, page: String(location.href).slice(0, 90), boxes };
    }
    await humanClick(entry);
    /* ② 点完先到的是「长文首页」（实测：新的创作／导入链接／长文合集），不是编辑页——
       先等这一页露出来；有的版本直接落编辑页，那就跳过点「新的创作」这步 */
    for (let i = 0; i < 12 && !boxes.home && !mode; i++) {
      await sleep(700 + Math.random() * 500);
      boxes.home = !!findBtn('新的创作');
      mode = !!(findTitle() && findBody());
    }
    if (boxes.home && !mode) {
      const nc = findBtn('新的创作');
      boxes.newcreate = !!nc;
      if (nc) {
        await humanClick(nc);
        for (let i = 0; i < 14 && !mode; i++) { await sleep(700 + Math.random() * 500); mode = !!(findTitle() && findBody()); }
      }
    }
    if (!mode) warn.push(boxes.home ? '点了「新的创作」还没进编辑页（标题框/正文框没出现）' : '「写长文」点下去没见到长文首页（「新的创作」没出现）');
    /* ③ 标题（textarea，64 字内）＋正文（tiptap 粘 text/plain 自动分行） */
    const ti = findTitle();
    boxes.title = !!ti;
    if (ti) {
      await humanClick(ti); await sleep(400 + Math.random() * 700);
      putVal(ti, clipTitle(title));
      await sleep(300 + Math.random() * 400);
    } else warn.push('标题框没找到');
    const ed = findBody();
    boxes.body = !!ed;
    let paras = 0;
    if (ed) {
      await humanClick(ed); await sleep(500 + Math.random() * 800);
      pasteBody(ed, body);
      for (let i = 0; i < 10 && !paras; i++) { await sleep(400 + Math.random() * 400); paras = ed.querySelectorAll('p').length; }
      /* 贴空了就重来一遍（11-28 实测：清完场那一瞬编辑器丢焦点，同一份内容再贴一次就吃进去了） */
      for (let k = 0; k < 2 && !paras; k++) {
        await humanClick(ed); await sleep(300 + Math.random() * 400);
        pasteBody(ed, body);
        for (let i = 0; i < 10 && !paras; i++) { await sleep(400 + Math.random() * 400); paras = ed.querySelectorAll('p').length; }
        if (!paras) {
          putLines(ed, body);
          await sleep(700 + Math.random() * 500);
          paras = ed.querySelectorAll('p').length;
          warn.push('粘贴两回没吃进去，改用逐行敲（敲完 ' + paras + ' 段）');
        }
      }
    } else warn.push('正文编辑器没找到（整篇已在剪贴板）');
    filled = !!(ti && ed && paras && String(ti.value || '').trim());
    /* ④ 编辑页页脚只有 暂存离开／一键排版，没有发布钮——发布必须走「一键排版 → 下一步」到发布信息页；
       标题空着时一键排版会被拦一句「请输入标题」，所以这一步排在填完之后 */
    if (filled) {
      const yb = findBtn('一键排版');
      boxes.tpl = !!yb;
      if (yb) {
        await humanClick(yb);
        for (let i = 0; i < 12 && !boxes.next; i++) { await sleep(700 + Math.random() * 500); boxes.next = !!findBtn('下一步'); }
      }
      if (!boxes.next) warn.push('点了「一键排版」没出排版面板（「下一步」没出现）');
      else {
        await humanClick(findBtn('下一步'));
        /* 到发布信息页的凭据就是那颗 <xhs-publish-btn>（真按钮在它的 shadow 里，图文那条已跑通同一颗） */
        for (let i = 0; i < 14 && !boxes.pub; i++) { await sleep(700 + Math.random() * 500); boxes.pub = !!document.querySelector('xhs-publish-btn'); }
        info = boxes.pub;
        if (!boxes.pub) warn.push('点了「下一步」没到发布信息页（没看见「发布」那颗钮）');
      }
    }
    /* ⑤ 发布信息页：标题是从编辑页带过来的（不动它），「正文描述」这屏是空框——长文正文只变成了卡片图。
       照老板 11-28 口径正常填文章内容（上限 1000 字、超了按整句收），话题沿用图文那条实测机制打在描述尾巴上。 */
    let descChars = 0, tagsOk = 0, imgs = 0;
    const tagFail = [];
    const tagList = (tags || []).map(x => String(x).replace(/^#/, '').trim()).filter(Boolean);
    const dEd = info ? findBody() : null;
    if (info) {
      boxes.desc = !!dEd;
      const reserve = tagList.reduce((a, w) => a + w.length + 3, 0) + 24;
      const clip = clipBody(body, Math.max(240, 1000 - reserve));
      if (dEd) {
        await humanClick(dEd); await sleep(400 + Math.random() * 600);
        pasteBody(dEd, clip);
        for (let i = 0; i < 10 && !descChars; i++) { await sleep(350 + Math.random() * 350); descChars = String(dEd.innerText || '').trim().length; }
        for (let k = 0; k < 2 && !descChars; k++) {
          await humanClick(dEd); await sleep(300 + Math.random() * 400);
          pasteBody(dEd, clip);
          for (let i = 0; i < 10 && !descChars; i++) { await sleep(350 + Math.random() * 350); descChars = String(dEd.innerText || '').trim().length; }
          if (!descChars) {
            putLines(dEd, clip);
            await sleep(700 + Math.random() * 500);
            descChars = String(dEd.innerText || '').trim().length;
            warn.push('描述框粘贴没吃进去，改用逐行敲（敲完 ' + descChars + ' 字）');
          }
        }
        if (!descChars) warn.push('正文描述没填上（长文照发，只是这条笔记没有文字说明）');
      } else warn.push('发布信息页的正文描述框没找到（长文照发，只是没有文字说明与话题）');
      /* 话题（与图文同一套）：打 '#词' 开下拉 → 点条目；下拉没开就点工具栏「话题」重来；
         这段最磨时间，总预算 20s，超了剩下的按纯文字带上并在回执里说清。 */
      if (dEd && tagList.length) {
        const norm = (s) => String(s || '').replace(/^[#＃]/, '').replace(/[\s‘'’]/g, '').trim().toLowerCase();
        const wrap = () => [...document.querySelectorAll('.tippy-box, .tippy-content, [class*="popover"], [class*="dropdown"], [class*="suggest"], [class*="mention"], [role="listbox"]')].filter(vis);
        const pickItem = (want) => {
          let firstAny = null;
          for (const box of wrap()) {
            let its = [];
            try { its = [...box.querySelectorAll('.item, li, [class*="item"], [class*="option"], [role="option"]')]; } catch (e) { continue; }
            its = its.filter(it => vis(it) && String(it.innerText || it.textContent || '').trim());
            if (!its.length) continue;
            const hit = its.find(it => norm(it.innerText || it.textContent) === norm(want));
            if (hit) return hit;
            if (!firstAny) firstAny = its[0];
          }
          return firstAny;
        };
        const backspace = (n) => {
          try {
            const sel = window.getSelection();
            if (!sel || !sel.rangeCount) return;
            const r = sel.getRangeAt(0);
            if (r.startContainer.nodeType !== 3) return;
            r.setStart(r.startContainer, Math.max(0, r.startOffset - n));
            sel.removeAllRanges();
            sel.addRange(r);
            document.execCommand('delete');
          } catch (e) {}
        };
        const callTopicBtn = async () => {
          const btn = [...document.querySelectorAll('button, [role="button"], [class*="btn"], span, div')].find(e => {
            const t = String(e.innerText || e.textContent || '').trim();
            return /^[#＃]?\s*话题\s*$/.test(t) && e.children.length <= 3 && vis(e);
          });
          if (!btn) return false;
          await humanClick(btn);
          await sleep(600);
          return true;
        };
        const put = (t) => { dEd.focus(); caretEnd(dEd); document.execCommand('insertText', false, t); };
        const tagT0 = Date.now();
        let firstTag = true;
        for (let k = 0; k < tagList.length; k++) {
          const word = tagList[k];
          if (Date.now() - tagT0 > 20000) {
            const rest = tagList.slice(k);
            put(' ' + rest.map(w => '#' + w).join(' '));
            warn.push('话题到时限了·剩下 ' + rest.length + ' 个按纯文字带上（' + rest.join('、') + '）');
            rest.forEach((w) => tagFail.push(w));
            break;
          }
          dEd.focus();
          if (firstTag) { caretEnd(dEd); document.execCommand('insertParagraph'); document.execCommand('insertParagraph'); firstTag = false; }
          else put(' ');
          put('#' + word);
          let item = null;
          for (let i = 0; i < 30 && !item; i++) { await sleep(150); item = pickItem(word); if (Date.now() - tagT0 > 20000) break; }
          if (!item && Date.now() - tagT0 <= 20000) {
            backspace(word.length + 1);
            await sleep(250);
            if (await callTopicBtn()) {
              put(word);
              for (let i = 0; i < 20 && !item; i++) { await sleep(150); item = pickItem(word); if (Date.now() - tagT0 > 20000) break; }
            } else put('#' + word);
          }
          if (item) { await humanClick(item); await sleep(450); tagsOk++; }
          else { put(' '); tagFail.push(word); }
        }
        if (tagList.length) {
          warn.push(tagFail.length
            ? ('话题 ' + tagList.length + ' 个：芯片落上 ' + tagsOk + ' 个、纯文字带上 ' + tagFail.length + ' 个（' + tagFail.join('、') + '）')
            : ('话题 ' + tagList.length + ' 个全成芯片了'));
        }
        descChars = String(dEd.innerText || '').trim().length;
      }
      /* 图片闸：数预览区那几张卡片图 + 那颗钮没禁用没转圈。别拿「笔记图片生成中」那句 toast 文案当门槛——
         它是 d-toast，图已经在预览区了它还可能赖着不走（11-28 实测），拿它当闸会把发不出去说成还在生成。 */
      const countImgs = () => [...document.querySelectorAll('img')].filter((e) => {
        const c = String(e.className || '');
        const r = e.getBoundingClientRect();
        return /previ?ew|preivew/i.test(c) && r.width > 40 && r.height > 40;
      }).length;
      for (let i = 0; i < 20 && !imgs; i++) { imgs = countImgs(); if (!imgs) await sleep(600 + Math.random() * 400); }
      boxes.imgs = !!imgs;
      if (!imgs) warn.push('没数到预览卡片图（可能还在生成），点发布前扫一眼');
    }
    return {
      ok: true, copied: copied, mode: mode, filled: filled, info: info, warn: warn,
      /* 出问题时回执里能看见当时站在哪一步、哪一页——别只留一句「没填实」让人猜 */
      page: String(location.href).slice(0, 90),
      chars: ed ? String(ed.innerText || '').trim().length : 0,
      paras: paras,
      descChars: descChars, tagsOk: tagsOk, tagFail: tagFail, tagsN: tagList.length, imgs: imgs,
      boxes: boxes,
    };
  })();
};

/** 📝 抖音「文字模式」B 档（2026-10-19 长文）：只把整篇复制好——抖音文字发布入口结构没实锤，人手点一下发。
 *  返回 {ok, copied, warn}。 */
const NPA_DY_LONG = function (args) {
  const { title, body, tags } = args;
  /* 同样自包含：这段也是整份搬进页面跑的，引用不到后台那份 NPA_COPY_TEXT */
  const copyText = async (text) => {
    const s = String(text || '');
    if (!s) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(s); return true; }
    } catch (e) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = s; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  };
  return (async () => {
    const tagTxt = (tags || []).map(t => '#' + String(t).replace(/^#/, '')).join(' ');
    const full = [String(title || '').trim(), String(body || '').trim(), tagTxt].filter(Boolean).join('\n\n');
    const copied = await copyText(full);
    return { ok: true, copied: copied, warn: copied ? [] : ['剪贴板没写进去，请手动从档案复制正文'] };
  })();
};

/** 找（并可点）发布按钮。dry=true 只回报在不在、点的位置，不点。
    发布按钮封在 <xhs-publish-btn> 的 closed shadow 里——先靠 lib/pub-shadow-hook.js 开壳
    （window.__npaShadowRoots），这里把 document + 所有能到的 open shadow 都翻一遍。 */
/** 小红书填字后自查：标题框 / 正文编辑器里现在有没有字（填字注入超时后，先看是不是其实已经填上了）
 *  认框写法与 NPA_XHS_FILL 保持一致，别一边认得一边不认得 */
const NPA_XHS_FILL_STATE = function () {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.x >= 0 && r.y >= 0; };
  let ti = null;
  try { ti = [...document.querySelectorAll('input')].find(i => /标题/.test(i.placeholder || '') && vis(i)) || null; } catch (e) {}
  let ed = null;
  try {
    const roots = [document];
    const walk = (root) => {
      let all = [];
      try { all = [...root.querySelectorAll('*')]; } catch (e) { return; }
      for (const el of all) {
        let sr = null;
        try { sr = el.shadowRoot; } catch (e) {}
        if (sr && roots.indexOf(sr) < 0) { roots.push(sr); walk(sr); }
      }
    };
    walk(document);
    try { for (const r of (window.__npaShadowRoots || [])) if (r && roots.indexOf(r) < 0) roots.push(r); } catch (e) {}
    const hit = [];
    for (const root of roots) {
      let list = [];
      try { list = [...root.querySelectorAll('.tiptap.ProseMirror, .tiptap, .ProseMirror, .ql-editor, [contenteditable]:not([contenteditable="false"]), textarea')]; } catch (e) { continue; }
      for (const e of list) {
        if (hit.indexOf(e) >= 0 || e.tagName === 'INPUT' || e.disabled || e.readOnly) continue;
        if (!(e.isContentEditable || e.tagName === 'TEXTAREA')) continue;
        const r = e.getBoundingClientRect();
        if (r.width <= 200 || r.height <= 40) continue;
        hit.push(e);
      }
    }
    hit.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width);
    ed = hit[0] || null;
  } catch (e) {}
  return {
    title: ti ? String(ti.value || '') : '',
    body: ed ? String(ed.tagName === 'TEXTAREA' ? (ed.value || '') : (ed.innerText || '')) : '',
    found: !!(ti || ed),
  };
};

/** 填字进度信标：NPA_XHS_FILL 每进一段写一次 window.__npaFill；注入超时后外面读它，
 *  回执就能写清「卡在标题 / 找正文框 / 话题第几个」，不用再猜。 */
const NPA_XHS_FILL_PROG = function () {
  try { return window.__npaFill || null; } catch (e) { return null; }
};

const NPA_XHS_SEND = function (args) {
  const dry = !!(args && args.dry);
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.x >= 0 && r.y >= 0; };
  const findBtn = () => {
    const roots = [document];
    const seen = new Set();
    const push = (r) => { if (r && !seen.has(r)) { seen.add(r); roots.push(r); } };
    (window.__npaShadowRoots || []).forEach(push);
    const walk = (node) => {
      let els = [];
      try { els = node.querySelectorAll('*'); } catch (e) { return; }
      for (const el of els) {
        if (el.shadowRoot) { push(el.shadowRoot); walk(el.shadowRoot); }
      }
    };
    walk(document);
    const pool = [];
    for (const root of roots) {
      let els = [];
      try { els = root.querySelectorAll('button,div,span,a'); } catch (e) { continue; }
      for (const e of els) {
        if ((e.innerText || '').trim() !== '发布') continue;   // 精确「发布」：撇开「发布笔记」「定时发布」
        if (e.children.length > 3) continue;
        if (root === document && e.getBoundingClientRect().x < 250) continue;   // 左栏导航不算
        if (!vis(e)) continue;
        pool.push(e);
      }
    }
    if (!pool.length) return null;
    pool.sort((a, b) => {
      const ba = a.tagName === 'BUTTON' ? 1 : 0, bb = b.tagName === 'BUTTON' ? 1 : 0;
      if (ba !== bb) return bb - ba;                                        // 真按钮优先
      return b.getBoundingClientRect().y - a.getBoundingClientRect().y;      // 再取最靠下的（底栏）
    });
    return pool[0];
  };
  const usable = (b) => {
    if (!b) return false;
    if (b.isConnected === false) return false;              // 旧节点被 React 换掉了：别对着空气点
    if (b.disabled) return false;
    if (b.getAttribute('aria-disabled') === 'true') return false;
    if (/disabled/i.test(String(b.className || ''))) return false;
    return true;
  };
  /* 拟真点击（约定见文件头 5）；composed 全保留——「发布」封在 <xhs-publish-btn> 的封闭
     shadow 里，事件不带 composed 出不了 shadow 边界（2026-10-09 实踩：缺它整条发布无反应） */
  const humanClick = async (b) => {
    const r = b.getBoundingClientRect();
    const tx = r.x + r.width / 2 + (r.width > 8 ? Math.random() * 4 - 2 : 0);
    const ty = r.y + r.height / 2 + (r.height > 8 ? Math.random() * 4 - 2 : 0);
    if (!window.__npaMouse) window.__npaMouse = { x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight };
    const sx = window.__npaMouse.x, sy = window.__npaMouse.y;
    const base = { bubbles: true, cancelable: true, composed: true, view: window };
    const ev = (C, t, x, y, o) => new C(t, Object.assign({ clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }, base, o || {}));
    const steps = 3 + Math.floor(Math.random() * 4);
    for (let i = 1; i <= steps; i++) {
      const k = i / steps, last = i === steps;
      const x = last ? tx : sx + (tx - sx) * k + (Math.random() * 6 - 3);
      const y = last ? ty : sy + (ty - sy) * k + (Math.random() * 6 - 3);
      const under = document.elementFromPoint(x, y) || b;
      under.dispatchEvent(ev(PointerEvent, 'pointermove', x, y));
      under.dispatchEvent(ev(MouseEvent, 'mousemove', x, y));
      await sleep(15 + Math.random() * 40);
    }
    b.dispatchEvent(ev(PointerEvent, 'pointerover', tx, ty));
    b.dispatchEvent(ev(PointerEvent, 'pointerenter', tx, ty, { bubbles: false, composed: false, cancelable: false }));
    b.dispatchEvent(ev(MouseEvent, 'mouseover', tx, ty));
    b.dispatchEvent(ev(MouseEvent, 'mouseenter', tx, ty, { bubbles: false, composed: false, cancelable: false }));
    await sleep(90 + Math.random() * 160);
    b.dispatchEvent(ev(PointerEvent, 'pointerdown', tx, ty, { button: 0, buttons: 1, pressure: 0.5 }));
    b.dispatchEvent(ev(MouseEvent, 'mousedown', tx, ty, { button: 0, buttons: 1 }));
    await sleep(50 + Math.random() * 80);
    b.dispatchEvent(ev(PointerEvent, 'pointerup', tx, ty, { button: 0, buttons: 0, pressure: 0 }));
    b.dispatchEvent(ev(MouseEvent, 'mouseup', tx, ty, { button: 0, buttons: 0 }));
    b.dispatchEvent(ev(MouseEvent, 'click', tx, ty, { button: 0, buttons: 0, detail: 1 }));
    window.__npaMouse = { x: tx, y: ty };
  };
  /* 页面上此刻能读到的提示原话（弹框 / toast / 红字）——失败时原样带回回执，别再只报「没成」 */
  const pageHints = () => {
    const out = [];
    const seen = new Set();
    const take = (t) => {
      const s = String(t || '').replace(/\s+/g, ' ').trim();
      if (!s || s.length < 2) return;
      if (seen.has(s)) return;
      seen.add(s); out.push(s.slice(0, 120));
    };
    let boxes = [];
    try { boxes = document.querySelectorAll('[role="dialog"], [class*="modal"], [class*="dialog"], [class*="toast"], [class*="message"], [class*="notice"]'); } catch (e) {}
    let n = 0;
    for (const el of boxes) {
      if (n >= 5) break;
      if (!vis(el)) continue;
      const t = (el.innerText || '').trim();
      if (t) { take(t); n++; }
    }
    return out;
  };
  /* 点完「发布」若弹出一道要再确认的框：只认框里带「发布」、按钮是「确认/继续/发布」这类；
     带「违规/风险/失败/修改」字样的框一律不点，只把原话留着报回去 */
  const findConfirm = () => {
    const roots = [document];
    (window.__npaShadowRoots || []).forEach(r => { if (r && roots.indexOf(r) < 0) roots.push(r); });
    const picked = [];
    for (const root of roots) {
      let boxes = [];
      try { boxes = root.querySelectorAll('[role="dialog"], [class*="modal"], [class*="dialog"]'); } catch (e) { continue; }
      for (const box of boxes) {
        if (!vis(box)) continue;
        const r = box.getBoundingClientRect();
        if (r.width > window.innerWidth * 0.95 || r.height > window.innerHeight * 0.95) continue;   // 整页外壳不算弹框
        let pos = '';
        try { pos = getComputedStyle(box).position; } catch (e) {}
        if (pos !== 'fixed' && pos !== 'absolute') continue;                                          // 弹框都是浮层
        const t = String(box.innerText || '');
        if (!t || t.length > 300 || !/发布/.test(t)) continue;
        if (/违规|风险|失败|错误|修改|请重新/.test(t)) continue;
        let els = [];
        try { els = box.querySelectorAll('button,div,span,a'); } catch (e) { continue; }
        for (const e of els) {
          const s = (e.innerText || '').replace(/\s+/g, '');
          if (['确认发布', '继续发布', '发布', '确定发布', '立即发布', '确认', '继续'].indexOf(s) < 0) continue;
          if (e.children.length > 2) continue;
          if (!vis(e)) continue;
          picked.push(e);
        }
      }
    }
    if (!picked.length) return null;
    picked.sort((a, b) => (b.tagName === 'BUTTON' ? 1 : 0) - (a.tagName === 'BUTTON' ? 1 : 0));
    return picked[0];
  };
  const checkDone = () => {
    if (!/publish\/publish/.test(location.href)) return { ok: true, sent: true, url: location.href };
    const t = (document.body ? document.body.innerText : '');
    if (/发布成功/.test(t.slice(0, 3000))) return { ok: true, sent: true, url: location.href };
    if (/发布失败|请勿提交|错误/.test(t.slice(0, 3000))) return { ok: false, msg: '页面报发布失败', state: { hint: pageHints().join('；'), url: location.href } };
    return null;
  };

  return (async () => {
    const t0 = Date.now();
    const HARD_MS = 330000;   // 整趟上限：页面再磨也 5 分半内给结果，别让外层 420 秒空等
    let tried = 0;
    let btn = findBtn();
    if (!btn) return { ok: false, msg: '发布按钮没找到' + (window.__npaShadowHookOn ? '' : '（shadow 钩子没装上）') };
    const inShadow = !!(btn.getRootNode && btn.getRootNode() !== document);
    if (dry) {
      const dr = btn.getBoundingClientRect();
      return { ok: true, dry: true, text: (btn.innerText || '').trim(), tag: btn.tagName, inShadow,
        disabled: !usable(btn), x: Math.round(dr.x), y: Math.round(dr.y) };
    }
    /* 整页下限（四十三改）：开页到点发布之间至少隔 60~90 秒——磨掉「进页几十秒就发出去」的节奏 */
    const floorMs = 60000 + Math.random() * 30000;
    const past = performance.now();
    if (past < floorMs) await sleep(Math.min(floorMs - past, 95000));
    /* 图还在传/校验时「发布」是禁用态，点了白点——等到它真亮再点（最多 3 分钟）；
       一直不亮就停手，把页面上当时的提示原话带回去，别灰着也点。 */
    let waited = 0;
    while (!usable(btn) && waited < 180 && Date.now() - t0 < HARD_MS) {
      await sleep(1000); waited++;
      if (waited % 5 === 0) btn = findBtn() || btn;
    }
    if (!usable(btn)) {
      return { ok: false, msg: '发布按钮一直是灰的（等了 3 分钟）', state: { hint: pageHints().join('；'), url: location.href } };
    }
    /* 点击 + 观察 ×4 轮：一轮 15 秒没动静就重扫按钮再点（React 可能已替换元素）
       中途弹「确认发布/继续」这类框就顺手点掉；带违规/风险字样的框不碰，只记原话 */
    let lastHint = '';
    for (let attempt = 0; attempt < 4; attempt++) {
      tried++;
      if (Date.now() - t0 > HARD_MS) break;
      btn = findBtn() || btn;
      /* 上一轮点完按钮可能又变灰（平台回到校验）——这一轮也别盲点 */
      if (!usable(btn)) {
        let w2 = 0;
        while (!usable(btn) && w2 < 60 && Date.now() - t0 < HARD_MS) {
          await sleep(1000); w2++;
          if (w2 % 5 === 0) btn = findBtn() || btn;
        }
        if (!usable(btn)) break;
      }
      if (!window.__npaMouse) window.__npaMouse = { x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight };
      /* 发布前凑近按钮旁挪几步再定住一拍（四十三改）：别「填完即发、直奔按钮」 */
      const preN = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < preN; i++) {
        const r = btn.getBoundingClientRect(), m = window.__npaMouse;
        const px = r.x + r.width / 2 + (Math.random() * 120 - 60), py = r.y + r.height / 2 + (Math.random() * 90 - 45);
        m.x = m.x + (px - m.x) * (i + 1) / preN + (Math.random() * 8 - 4);
        m.y = m.y + (py - m.y) * (i + 1) / preN + (Math.random() * 8 - 4);
        const under = document.elementFromPoint(m.x, m.y);
        if (under) {
          const base = { bubbles: true, cancelable: true, composed: true, view: window };
          under.dispatchEvent(new PointerEvent('pointermove', Object.assign({ clientX: m.x, clientY: m.y, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }, base)));
          under.dispatchEvent(new MouseEvent('mousemove', Object.assign({ clientX: m.x, clientY: m.y }, base)));
        }
        await sleep(120 + Math.random() * 260);
      }
      await sleep(1000 + Math.random() * 2000);   // 定住一拍再按（四十三改）
      await humanClick(btn);
      let confirms = 0;
      for (let i = 0; i < 15; i++) {
        await sleep(1000);
        const d = checkDone();
        if (d) {
          if (d.sent) await sleep(2000 + Math.random() * 3000);   // 发完定住看两眼再走（四十三改）
          return d;
        }
        const cb = findConfirm();
        if (cb && cb !== btn && confirms < 3) {
          confirms++;
          await humanClick(cb);
          await sleep(1200);
          continue;
        }
        const hs = pageHints();
        if (hs.length) lastHint = hs[0];
      }
    }
    return { ok: false, msg: (Date.now() - t0 > HARD_MS ? '等了 5 分半还是没发出去' : '点了发布但页面一直在原地（重点了 ' + tried + ' 轮）'), state: { hint: lastHint || pageHints().join('；'), url: location.href } };
  })();
};

/* ═══════════════ 🎵 抖音（creator.douyin.com/creator-micro/content/post/…） ═══════════════
   已探明：上传 input 是「点击上传区时临时创建、从不进 DOM」→ 必须先在 MAIN world 装
   createElement 钩子（NPA_DY_HOOK），再合成点击上传区，从钩子记录里拿引用塞文件。
   正文 .zone-container（先合成点击聚焦，再 execCommand）；话题＝打字 '#词' 开
   [class*=mention-suggest-item-container] 下拉 → 点条目 → 落 data-mention 芯片。 */

/** MAIN world：装「抓 file input」钩子。存 window.__npaDyInputs（数组） */
const NPA_DY_HOOK = function () {
  const w = window;
  if (!w.__npaDyHooked) {
    w.__npaDyHooked = true;
    w.__npaDyInputs = [];
    const orig = document.createElement;
    document.createElement = function (tag) {
      const el = orig.apply(this, arguments);
      try { if (String(tag).toLowerCase() === 'input') w.__npaDyInputs.push(el); } catch (e) {}
      return el;
    };
  }
  return { ok: true };
};

/** 点击上传入口 + 塞文件（MAIN world：要读 window.__npaDyInputs）
    2026-10-09 视频页实踩：视频页的文件口是页面加载就常驻的，点入口也不新建——
    所以「钩子新抓到的」优先，抓不到就退回页面现成的（accept 对得上的）那个口。 */
const NPA_DY_UPLOAD = function (args) {
  const { keys, isVideo } = args;
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.x >= 0 && r.y >= 0; };
  /* 拟真点击（约定见文件头 5）；内联是注入约束决定的，别外提成公共函数 */
  const humanClick = async (el) => {
    const r = el.getBoundingClientRect();
    const tx = r.x + r.width / 2 + (r.width > 8 ? Math.random() * 4 - 2 : 0);
    const ty = r.y + r.height / 2 + (r.height > 8 ? Math.random() * 4 - 2 : 0);
    if (!window.__npaMouse) window.__npaMouse = { x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight };
    const sx = window.__npaMouse.x, sy = window.__npaMouse.y;
    const base = { bubbles: true, cancelable: true, composed: true, view: window };
    const ev = (C, t, x, y, o) => new C(t, Object.assign({ clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }, base, o || {}));
    const steps = 3 + Math.floor(Math.random() * 4);
    for (let i = 1; i <= steps; i++) {
      const k = i / steps, last = i === steps;
      const x = last ? tx : sx + (tx - sx) * k + (Math.random() * 6 - 3);
      const y = last ? ty : sy + (ty - sy) * k + (Math.random() * 6 - 3);
      const under = document.elementFromPoint(x, y) || el;
      under.dispatchEvent(ev(PointerEvent, 'pointermove', x, y));
      under.dispatchEvent(ev(MouseEvent, 'mousemove', x, y));
      await sleep(15 + Math.random() * 40);
    }
    el.dispatchEvent(ev(PointerEvent, 'pointerover', tx, ty));
    el.dispatchEvent(ev(PointerEvent, 'pointerenter', tx, ty, { bubbles: false, composed: false, cancelable: false }));
    el.dispatchEvent(ev(MouseEvent, 'mouseover', tx, ty));
    el.dispatchEvent(ev(MouseEvent, 'mouseenter', tx, ty, { bubbles: false, composed: false, cancelable: false }));
    await sleep(90 + Math.random() * 160);
    el.dispatchEvent(ev(PointerEvent, 'pointerdown', tx, ty, { button: 0, buttons: 1, pressure: 0.5 }));
    el.dispatchEvent(ev(MouseEvent, 'mousedown', tx, ty, { button: 0, buttons: 1 }));
    await sleep(50 + Math.random() * 80);
    el.dispatchEvent(ev(PointerEvent, 'pointerup', tx, ty, { button: 0, buttons: 0, pressure: 0 }));
    el.dispatchEvent(ev(MouseEvent, 'mouseup', tx, ty, { button: 0, buttons: 0 }));
    el.dispatchEvent(ev(MouseEvent, 'click', tx, ty, { button: 0, buttons: 0, detail: 1 }));
    window.__npaMouse = { x: tx, y: ty };
  };
  return (async () => {
    const w = window;
    if (!w.__npaDyHooked) return { ok: false, msg: '钩子没装上（注入顺序）' };
    /* 进页安顿（四十三改）：刚落页先停 2~6 秒、随便晃几步鼠标——磨掉「开页即动手」的节奏特征 */
    if (!w.__npaMouse) w.__npaMouse = { x: Math.random() * w.innerWidth, y: Math.random() * w.innerHeight };
    const settleUntil = Date.now() + 2000 + Math.random() * 4000;
    while (Date.now() < settleUntil) {
      const m = w.__npaMouse;
      m.x = Math.max(2, Math.min(w.innerWidth - 2, m.x + (Math.random() * 260 - 130)));
      m.y = Math.max(2, Math.min(w.innerHeight - 2, m.y + (Math.random() * 220 - 110)));
      const under = document.elementFromPoint(m.x, m.y);
      if (under) {
        const base = { bubbles: true, cancelable: true, composed: true, view: w };
        under.dispatchEvent(new PointerEvent('pointermove', Object.assign({ clientX: m.x, clientY: m.y, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }, base)));
        under.dispatchEvent(new MouseEvent('mousemove', Object.assign({ clientX: m.x, clientY: m.y }, base)));
      }
      await sleep(180 + Math.random() * 420);
    }
    const before = w.__npaDyInputs.length;
    const accOK = (i) => {
      const a = String(i.accept || '');
      return isVideo ? /video|mp4|mov|m4v|flv|avi/i.test(a) : /image|jpg|jpeg|png|webp/i.test(a);
    };
    /* 找上传入口：先「继续添加」/「上传」类按钮，再「点击上传/拖拽」短文案块（大容器文案长，不算） */
    const btn = [...document.querySelectorAll('button')].find(b => /^(继续添加|上传图片|上传视频|上传)$/.test((b.innerText || '').trim()) && vis(b))
      || [...document.querySelectorAll('div,span,label')].find(e => e.children.length <= 2 && (e.innerText || '').trim().length <= 60 && /点击上传|拖拽|上传图片|上传视频/.test((e.innerText || '').trim()) && vis(e));
    if (btn) await humanClick(btn);
    let inp = null;
    for (let i = 0; i < 12 && !inp; i++) {
      await sleep(250);
      const news = w.__npaDyInputs.slice(before).filter(x => x.type === 'file' && accOK(x));
      inp = news[news.length - 1]
        || [...document.querySelectorAll('input[type="file"]')].filter(accOK).pop()
        || null;
    }
    if (!inp) return { ok: false, msg: btn ? '点了上传区但没抓到文件口' : '上传口没找到（没入口、也没有现成文件口）' };

    const buf = w.__npaBuf || {};
    const dt = new DataTransfer();
    for (const k of (keys || [])) {
      const rec = buf[k];
      if (!rec || !rec.done) continue;
      const bin = atob(rec.parts.join(''));
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      const name = k.split('|')[1] || 'file';
      /* 认真身，别信名字：出图那套内容是 JPEG、名字却被叫成 .png，照扩展名递过去平台静默不收
         （2026-10-29 实踩：小红书缩略图 0/4、编辑器不出，等满 8 分钟）。只看头几个字节定：
         JPEG FFD8FF / PNG 89504E47 / GIF / WEBP / MP4·MOV(ftyp)。 */
      const real = (() => {
        const u = arr;
        if (u.length >= 12) {
          if (u[0] === 0xFF && u[1] === 0xD8 && u[2] === 0xFF) return 'image/jpeg';
          if (u[0] === 0x89 && u[1] === 0x50 && u[2] === 0x4E && u[3] === 0x47) return 'image/png';
          if (u[0] === 0x47 && u[1] === 0x49 && u[2] === 0x46 && u[3] === 0x38) return 'image/gif';
          if (u[0] === 0x52 && u[1] === 0x49 && u[2] === 0x46 && u[3] === 0x46 && u[8] === 0x57 && u[9] === 0x45 && u[10] === 0x42 && u[11] === 0x50) return 'image/webp';
          if (u[4] === 0x66 && u[5] === 0x74 && u[6] === 0x79 && u[7] === 0x70) {
            return /qt/i.test(String.fromCharCode(u[8], u[9], u[10], u[11])) ? 'video/quicktime' : 'video/mp4';
          }
        }
        return '';
      })();
      let mime = real;
      if (isVideo ? !/^video\//.test(mime) : !/^image\//.test(mime)) {
        mime = isVideo ? (/\.mov$/i.test(name) ? 'video/quicktime' : 'video/mp4') : (/\.png$/i.test(name) ? 'image/png' : /\.webp$/i.test(name) ? 'image/webp' : 'image/jpeg');
      }
      const ext = ({ 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'video/mp4': '.mp4', 'video/quicktime': '.mov' })[mime] || '';
      const fname = !ext ? name : (/\.[a-z0-9]{2,5}$/i.test(name) ? name.replace(/\.[a-z0-9]{2,5}$/i, ext) : name + ext);
      dt.items.add(new File([arr], fname, { type: mime }));
      delete buf[k];
    }
    if (!dt.files.length) return { ok: false, msg: '文件分片没攒齐' };
    inp.files = dt.files;
    inp.dispatchEvent(new Event('change', { bubbles: true }));

    const needN = dt.files.length;
    for (let i = 0; i < 150; i++) {
      await sleep(1000);
      const t = document.body ? document.body.innerText : '';
      if (!isVideo) {
        const m = t.match(/已添加(\d+)张图片/);
        if (m && Number(m[1]) >= needN) return { ok: true, n: needN };
      } else {
        if (/作品封面|选择封面|封面/.test(t) && /地址|位置|发布/.test(t)) return { ok: true, n: 1 };
      }
    }
    return { ok: false, msg: '传了但没见上传完成' };
  })();
};

/** 填标题（20 字）+ 描述 + 话题芯片
    这台编辑器（ACE/editor-kit，data-slate-editor）自带模型层：execCommand 只改 DOM
    不改模型，打字 '#' 一触发 mention 插件按模型重渲，DOM 就被盖回去（验证通过只是假象）。
    正确通路＝React fiber 上挂着 ACE 实例（memoizedProps.editor）→ selection.selectAll()
    设模型全选 → 派发合成 paste（DataTransfer 带 text/plain + text/html 分段）→ 编辑器
    自己的粘贴通路在模型层整体替换。拿不到实例再退 DOM 老路（只当抢救，会带 warn）。
    另外这页挂载时（约 3.5s）会从服务端把草稿回灌进编辑器，回灌可能晚到、盖掉先填的字，
    所以：开填前等内容连续 2s 不动，替换完 2s 复核、被盖就重来，话题落完再终检。
    话题芯片走页面原生流程（已实测）：点「#添加话题」按钮（把 '#' 插进模型并真开下拉）→
    execCommand 打字（mention 会话激活时编辑器会把输入收进模型，建议列表跟着筛）→
    点 [class*="tag-hash-view-name"] 里和目标词匹配的条目 → 芯片落位（data-mention，模型级、稳）。
    （fiber 属性只在页面主世界可见——调用方必须用 MAIN world 注入。） */
const NPA_DY_FILL = function (args) {
  const { title, body, tags } = args;
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  /** ACE 编辑器实例（fiber 链上 memoizedProps.editor，带 selection 模块） */
  const getAce = (el) => {
    try {
      const fk = Object.keys(el).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
      let f = fk ? el[fk] : null, steps = 0;
      while (f && steps < 12) {
        const pr = f.memoizedProps;
        if (pr && pr.editor && pr.editor.selection) return pr.editor;
        f = f.return; steps++;
      }
    } catch (_) {}
    return null;
  };
  /* 拟真点击（约定见文件头 5）；内联是注入约束决定的，别外提成公共函数 */
  const humanClick = async (el) => {
    const r = el.getBoundingClientRect();
    const tx = r.x + r.width / 2 + (r.width > 8 ? Math.random() * 4 - 2 : 0);
    const ty = r.y + r.height / 2 + (r.height > 8 ? Math.random() * 4 - 2 : 0);
    if (!window.__npaMouse) window.__npaMouse = { x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight };
    const sx = window.__npaMouse.x, sy = window.__npaMouse.y;
    const base = { bubbles: true, cancelable: true, composed: true, view: window };
    const ev = (C, t, x, y, o) => new C(t, Object.assign({ clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }, base, o || {}));
    const steps = 3 + Math.floor(Math.random() * 4);
    for (let i = 1; i <= steps; i++) {
      const k = i / steps, last = i === steps;
      const x = last ? tx : sx + (tx - sx) * k + (Math.random() * 6 - 3);
      const y = last ? ty : sy + (ty - sy) * k + (Math.random() * 6 - 3);
      const under = document.elementFromPoint(x, y) || el;
      under.dispatchEvent(ev(PointerEvent, 'pointermove', x, y));
      under.dispatchEvent(ev(MouseEvent, 'mousemove', x, y));
      await sleep(15 + Math.random() * 40);
    }
    el.dispatchEvent(ev(PointerEvent, 'pointerover', tx, ty));
    el.dispatchEvent(ev(PointerEvent, 'pointerenter', tx, ty, { bubbles: false, composed: false, cancelable: false }));
    el.dispatchEvent(ev(MouseEvent, 'mouseover', tx, ty));
    el.dispatchEvent(ev(MouseEvent, 'mouseenter', tx, ty, { bubbles: false, composed: false, cancelable: false }));
    await sleep(90 + Math.random() * 160);
    el.dispatchEvent(ev(PointerEvent, 'pointerdown', tx, ty, { button: 0, buttons: 1, pressure: 0.5 }));
    el.dispatchEvent(ev(MouseEvent, 'mousedown', tx, ty, { button: 0, buttons: 1 }));
    await sleep(50 + Math.random() * 80);
    el.dispatchEvent(ev(PointerEvent, 'pointerup', tx, ty, { button: 0, buttons: 0, pressure: 0 }));
    el.dispatchEvent(ev(MouseEvent, 'mouseup', tx, ty, { button: 0, buttons: 0 }));
    el.dispatchEvent(ev(MouseEvent, 'click', tx, ty, { button: 0, buttons: 0, detail: 1 }));
    window.__npaMouse = { x: tx, y: ty };
  };
  const clickAtCenter = async (el) => {   // 下拉条目：按矩形中心点 elementFromPoint 最里层，再拟真点击
    const r = el.getBoundingClientRect();
    const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) || el;
    await humanClick(t);
  };
  return (async () => {
    const warn = [];
    /* 标题：不按「x/y 都为正」筛（页面滚下去会被漏掉），有多个时优先屏内的 */
    const tis = [...document.querySelectorAll('input')].filter(i => /标题/.test(i.placeholder || '') && !i.disabled && (() => { const r = i.getBoundingClientRect(); return r.width > 0 && r.height > 0; })());
    const ti = (() => {
      if (!tis.length) return null;
      const inView = (e) => { const r = e.getBoundingClientRect(); return r.y > -4 && r.y < window.innerHeight; };
      return tis.filter(inView)[0] || tis[0];
    })();
    if (ti) {
      try {
        const r0 = ti.getBoundingClientRect();
        if (r0.y < 0 || r0.y > window.innerHeight) { ti.scrollIntoView({ block: 'center' }); await sleep(300); }
      } catch (e) {}
      await humanClick(ti);
      await sleep(400 + Math.random() * 800);   // 点进停一拍（四十三改）
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(ti, String(title || '').slice(0, 30));
      ti.dispatchEvent(new Event('input', { bubbles: true }));
      ti.dispatchEvent(new Event('change', { bubbles: true }));
      await sleep(500 + Math.random() * 1000);  // 落完停一拍再挪去描述（四十三改）
    } else warn.push('标题框没找到');

    /* 描述框：传完素材页面还会换一版，先等它出来（最多 ~20 秒）；
       多认几种（zone-container / 一般可编辑框 / 兜底 textarea），套壳（shadow）里的也翻进去 */
    const findEd = () => {
      const roots = [document];
      const walk = (root) => {
        let all = [];
        try { all = [...root.querySelectorAll('*')]; } catch (e) { return; }
        for (const el of all) {
          let sr = null;
          try { sr = el.shadowRoot; } catch (e) {}
          if (sr && roots.indexOf(sr) < 0) { roots.push(sr); walk(sr); }
        }
      };
      walk(document);
      try { for (const r of (window.__npaShadowRoots || [])) if (r && roots.indexOf(r) < 0) roots.push(r); } catch (e) {}
      const hit = [];
      for (const root of roots) {
        let list = [];
        try { list = [...root.querySelectorAll('.zone-container[contenteditable], .semi-input-textarea, [contenteditable]:not([contenteditable="false"]), textarea')]; } catch (e) { continue; }
        for (const e of list) {
          if (hit.indexOf(e) >= 0 || e.tagName === 'INPUT' || e.disabled || e.readOnly) continue;
          if (!(e.isContentEditable || e.tagName === 'TEXTAREA')) continue;
          const r = e.getBoundingClientRect();
          if (r.width <= 150 || r.height <= 15) continue;
          hit.push(e);
        }
      }
      if (!hit.length) return null;
      const inView = (e) => { const r = e.getBoundingClientRect(); return r.y > -4 && r.y < window.innerHeight; };
      hit.sort((a, b) => {
        const ia = inView(a) ? 1 : 0, ib = inView(b) ? 1 : 0;
        if (ia !== ib) return ib - ia;
        return b.getBoundingClientRect().width - a.getBoundingClientRect().width;
      });
      return hit[0];
    };
    let ed = null;
    for (let i = 0; i < 40 && !ed; i++) { ed = findEd(); if (!ed) await sleep(500); }
    if (!ed) {
      let nEd = 0, nSr = 0;
      try { nEd = document.querySelectorAll('[contenteditable]').length; } catch (e) {}
      try { nSr = (window.__npaShadowRoots || []).length; } catch (e) {}
      return { ok: false, msg: '描述框没找到（页面上可编辑框 ' + nEd + ' 个、套壳层 ' + nSr + ' 个；页面 ' + String(location.href).slice(0, 90) + '）', warn };
    }
    try {
      const r0 = ed.getBoundingClientRect();
      if (r0.y < 0 || r0.y > window.innerHeight) { ed.scrollIntoView({ block: 'center' }); await sleep(400); }
    } catch (e) {}
    await humanClick(ed);
    ed.focus();
    await sleep(400 + Math.random() * 800);   // 点进来停一拍（四十三改，原来 300 定值）
    const clean = (s) => String(s || '').replace(/[\u200b\n\r]/g, '');
    const want = clean(body);
    /* 草稿回灌可能还没落：先等内容连续 2s 不动（最多等 15s）再开填 */
    let prev = null, calm = 0;
    for (let i = 0; i < 30; i++) {
      const cur = clean(ed.textContent);
      if (cur === prev) { calm++; if (calm >= 4) break; } else { calm = 0; prev = cur; }
      await sleep(500);
    }
    /* 全选 + 一次替换；这台编辑器「对账打架」会吞插入，所以替换完必须核对——不对就再来。 */
    const setCaretEnd = () => {
      const rng = document.createRange();
      rng.selectNodeContents(ed);
      rng.collapse(false);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(rng);
    };
    const ace = getAce(ed);
    if (!ace) warn.push('没摸到编辑器实例，按 DOM 替换试试（不保稳）');
    /* 主路：模型全选 + 合成 paste —— 编辑器自己的粘贴通路在模型层整体替换 */
    const pasteReplace = async () => {
      const dt = new DataTransfer();
      dt.setData('text/plain', String(body || ''));
      dt.setData('text/html', String(body || '').split('\n').map(l => '<div>' + esc(l) + '</div>').join(''));
      try { ace.selection.selectAll(); } catch (_) {}
      await sleep(150);
      ed.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt }));
      await sleep(900);
      return clean(ed.textContent) === want;
    };
    const insertBody = async () => {
      if (ace && (await pasteReplace())) { setCaretEnd(); return true; }
      /* 退路：DOM 全选 + insertText（模型不认，只当抢救） */
      const sel = window.getSelection();
      const rng = document.createRange();
      rng.selectNodeContents(ed);
      sel.removeAllRanges();
      sel.addRange(rng);
      await sleep(250);
      document.execCommand('insertText', false, String(body || ''));
      await sleep(1200);
      if (clean(ed.textContent) !== want) return false;
      setCaretEnd();   // 替换后光标会落在开头，话题要打在正文末尾，显式挪过去
      return true;
    };
    /* 🏷 话题回执（2026-11-28 与小红书那套统一口径）：几个点成芯片、几个只留成纯文字 */
    let tagsChip = 0;
    const tagPlain = [];
    const typeTags = async () => {
      for (const tg of (tags || [])) {
        const word = String(tg).replace(/^#/, '');
        /* ① 点页面自带的「#添加话题」——它把 '#' 插进模型，并把 mention 下拉真开出来 */
        const btn = [...document.querySelectorAll('div,span,button,a')].find(e => {
          const t = (e.innerText || '').trim();
          return /^#?\s*添加话题$/.test(t) && e.children.length <= 3 && vis(e);
        });
        if (!btn) { tagPlain.push(word); continue; }
        await humanClick(btn);
        /* ② 等下拉条目冒头 */
        let names = [];
        for (let i = 0; i < 20; i++) {
          await sleep(200);
          names = [...document.querySelectorAll('[class*="tag-hash-view-name"]')].filter(vis);
          if (names.length) break;
        }
        if (!names.length) { tagPlain.push(word); continue; }
        /* ③ 打字筛建议（会话激活时输入会进模型；建议列表实测跟着筛） */
        document.execCommand('insertText', false, word);
        /* ④ 等匹配条目：先精确、后包含（包含路多等 1.4s 让列表先筛完） */
        let hit = null;
        for (let i = 0; i < 15 && !hit; i++) {
          await sleep(200);
          const spans = [...document.querySelectorAll('[class*="tag-hash-view-name"]')].filter(vis);
          hit = spans.find(e => e.textContent.trim() === word) || null;
          if (!hit && i >= 7) hit = spans.find(e => e.textContent.includes(word)) || null;
        }
        if (!hit) { tagPlain.push(word); continue; }
        /* ⑤ 点中 → 芯片落位（data-mention） */
        await clickAtCenter(hit);
        await sleep(900);
        tagsChip++;
      }
    };
    const squeeze = (s) => String(s || '').replace(/[\s\u200b]/g, '');
    const verifyAll = () => {
      const fin = squeeze(ed.textContent);
      return {
        body: fin.startsWith(squeeze(want)),
        tags: (tags || []).every(t => fin.includes(squeeze(String(t).replace(/^#/, '')))),
        fin,
      };
    };
    let okBody = false;
    for (let attempt = 0; attempt < 3 && !okBody; attempt++) okBody = await insertBody();
    if (!okBody) return { ok: false, msg: '描述没填利索（编辑器把插入吞了），框里现在是：' + clean(ed.textContent).slice(0, 40), warn };
    /* 静置复核：回灌/对账可能晚到，2s 后被动过就重插一遍 */
    await sleep(2000);
    if (clean(ed.textContent) !== want) {
      okBody = false;
      for (let attempt = 0; attempt < 3 && !okBody; attempt++) okBody = await insertBody();
      if (!okBody) return { ok: false, msg: '描述填完被页面盖了回去，重插没按住：' + clean(ed.textContent).slice(0, 40), warn };
      await sleep(1500);
      if (clean(ed.textContent) !== want) return { ok: false, msg: '描述反复被页面盖掉：' + clean(ed.textContent).slice(0, 40), warn };
    }

    await typeTags();
    /* 终检：话题落完静置 2s；正文被连根盖回去就整篇重填（含话题），两轮修不回就报错（绝不假装成功） */
    await sleep(2000);
    let v = verifyAll();
    if (!v.body) {
      let repaired = false;
      for (let a = 0; a < 2 && !repaired; a++) {
        okBody = false;
        for (let b = 0; b < 3 && !okBody; b++) okBody = await insertBody();
        if (!okBody) break;
        await sleep(1500);
        await typeTags();
        await sleep(2500);
        v = verifyAll();
        repaired = v.body;
      }
      if (!repaired) return { ok: false, msg: '描述被页面反复盖回去：' + v.fin.slice(0, 40), warn };
    }
    if (!v.tags) warn.push('话题没在描述里对上，回头过目时看一眼');
    if ((tags || []).length) {
      warn.push(tagPlain.length
        ? ('话题 ' + tags.length + ' 个：芯片落上 ' + tagsChip + ' 个、纯文字带上 ' + tagPlain.length + ' 个（' + tagPlain.join('、') + '）')
        : ('话题 ' + tags.length + ' 个全成芯片了'));
    }
    return { ok: true, warn: warn, tagsOk: tagsChip, tagFail: tagPlain, tagsN: (tags || []).length };
  })();
};

/** 📍 抖音「添加位置」：点开 → 搜基础配置里的详细地址 → 选第一条（老板 2026-11-18 口径；失败只回报不拦发布） */
const NPA_DY_PLACE = function (args) {
  const place = String((args && args.place) || '').trim();
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const hasSize = (e) => { try { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; } catch (x) { return false; } };
  const inView = (e) => { try { const r = e.getBoundingClientRect(); return r.y > -4 && r.y < window.innerHeight; } catch (x) { return false; } };
  const humanClick = async (el) => {
    const r = el.getBoundingClientRect();
    const tx = r.x + r.width / 2, ty = r.y + r.height / 2;
    const base = { bubbles: true, cancelable: true, composed: true, view: window };
    const ev = (C, t, x, y, o) => new C(t, Object.assign({ clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }, base, o || {}));
    el.dispatchEvent(ev(PointerEvent, 'pointerover', tx, ty));
    el.dispatchEvent(ev(MouseEvent, 'mousemove', tx, ty));
    el.dispatchEvent(ev(MouseEvent, 'mouseover', tx, ty));
    await sleep(80 + Math.random() * 120);
    el.dispatchEvent(ev(PointerEvent, 'pointerdown', tx, ty, { button: 0, buttons: 1, pressure: 0.5 }));
    el.dispatchEvent(ev(MouseEvent, 'mousedown', tx, ty, { button: 0, buttons: 1 }));
    await sleep(50 + Math.random() * 70);
    el.dispatchEvent(ev(PointerEvent, 'pointerup', tx, ty, { button: 0, buttons: 0, pressure: 0 }));
    el.dispatchEvent(ev(MouseEvent, 'mouseup', tx, ty, { button: 0, buttons: 0 }));
    el.dispatchEvent(ev(MouseEvent, 'click', tx, ty, { button: 0, buttons: 0, detail: 1 }));
  };
  return (async () => {
    if (!place) return { ok: true, skip: true, msg: '没配定位' };
    const findTrigger = () => {
      const exact = [...document.querySelectorAll('div,span,button,a')].filter(e => {
        const t = String(e.innerText || e.textContent || '').trim();
        return /^[#＃]?\s*添加(地[点址]|位置)$/.test(t) && e.children.length <= 3 && hasSize(e);
      });
      if (exact.length) return exact[exact.length - 1];
      const loose = [...document.querySelectorAll('div,span,button,a')].filter(e => {
        const t = String(e.innerText || e.textContent || '').trim();
        return /^位置$/.test(t) && e.children.length <= 2 && hasSize(e);
      });
      return loose[loose.length - 1] || null;
    };
    let trg = null;
    for (let i = 0; i < 20 && !trg; i++) { trg = findTrigger(); if (!trg) await sleep(300); }
    if (!trg) return { ok: false, msg: '页面上没找到「添加位置」' };
    if (!inView(trg)) { try { trg.scrollIntoView({ block: 'center' }); await sleep(350); } catch (e) {} }
    await humanClick(trg);
    const findInput = () => [...document.querySelectorAll('input')].filter(i => hasSize(i) && !i.disabled && !i.readOnly)
      .find(i => /搜|地点|位置|地址|附近/.test(i.placeholder || '')) || null;
    const pickFirst = () => {
      const boxes = [...document.querySelectorAll('[class*="poi"], [class*="address"], [class*="location"], [class*="popover"], [class*="dropdown"], [class*="modal"], [role="listbox"]')].filter(hasSize);
      for (const b of boxes) {
        let its = [];
        try { its = [...b.querySelectorAll('li, [class*="item"], [class*="cell"], [class*="option"], [role="option"]')]; } catch (e) { continue; }
        its = its.filter(it => hasSize(it) && !it.querySelector('input') && String(it.innerText || it.textContent || '').trim().length >= 2);
        if (its.length) return its[0];
      }
      return null;
    };
    let inp = null, item = null;
    for (let i = 0; i < 30 && !inp && !item; i++) { inp = findInput(); if (!inp) item = pickFirst(); if (!inp && !item) await sleep(200); }
    if (inp) {
      await humanClick(inp);
      await sleep(250);
      try {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(inp, place);
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.dispatchEvent(new Event('change', { bubbles: true }));
      } catch (e) {
        try { inp.value = place; inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (e2) {}
      }
      for (let i = 0; i < 30 && !item; i++) { await sleep(200); item = pickFirst(); }
    }
    if (!item) return { ok: false, msg: '搜「' + place + '」没出位置（面板' + (inp ? '开了、没结果' : '没开') + '）' };
    const picked = String(item.innerText || item.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    await humanClick(item);
    await sleep(700);
    return { ok: true, picked: picked, place: place };
  })();
};

/** 找（并可点）发布按钮 */
const NPA_DY_SEND = function (args) {
  const dry = !!(args && args.dry);
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.x >= 0 && r.y >= 0; };
  /* 拟真点击（约定见文件头 5）；内联是注入约束决定的，别外提成公共函数 */
  const humanClick = async (el) => {
    const r = el.getBoundingClientRect();
    const tx = r.x + r.width / 2 + (r.width > 8 ? Math.random() * 4 - 2 : 0);
    const ty = r.y + r.height / 2 + (r.height > 8 ? Math.random() * 4 - 2 : 0);
    if (!window.__npaMouse) window.__npaMouse = { x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight };
    const sx = window.__npaMouse.x, sy = window.__npaMouse.y;
    const base = { bubbles: true, cancelable: true, composed: true, view: window };
    const ev = (C, t, x, y, o) => new C(t, Object.assign({ clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }, base, o || {}));
    const steps = 3 + Math.floor(Math.random() * 4);
    for (let i = 1; i <= steps; i++) {
      const k = i / steps, last = i === steps;
      const x = last ? tx : sx + (tx - sx) * k + (Math.random() * 6 - 3);
      const y = last ? ty : sy + (ty - sy) * k + (Math.random() * 6 - 3);
      const under = document.elementFromPoint(x, y) || el;
      under.dispatchEvent(ev(PointerEvent, 'pointermove', x, y));
      under.dispatchEvent(ev(MouseEvent, 'mousemove', x, y));
      await sleep(15 + Math.random() * 40);
    }
    el.dispatchEvent(ev(PointerEvent, 'pointerover', tx, ty));
    el.dispatchEvent(ev(PointerEvent, 'pointerenter', tx, ty, { bubbles: false, composed: false, cancelable: false }));
    el.dispatchEvent(ev(MouseEvent, 'mouseover', tx, ty));
    el.dispatchEvent(ev(MouseEvent, 'mouseenter', tx, ty, { bubbles: false, composed: false, cancelable: false }));
    await sleep(90 + Math.random() * 160);
    el.dispatchEvent(ev(PointerEvent, 'pointerdown', tx, ty, { button: 0, buttons: 1, pressure: 0.5 }));
    el.dispatchEvent(ev(MouseEvent, 'mousedown', tx, ty, { button: 0, buttons: 1 }));
    await sleep(50 + Math.random() * 80);
    el.dispatchEvent(ev(PointerEvent, 'pointerup', tx, ty, { button: 0, buttons: 0, pressure: 0 }));
    el.dispatchEvent(ev(MouseEvent, 'mouseup', tx, ty, { button: 0, buttons: 0 }));
    el.dispatchEvent(ev(MouseEvent, 'click', tx, ty, { button: 0, buttons: 0, detail: 1 }));
    window.__npaMouse = { x: tx, y: ty };
  };
  return (async () => {
    const btns = [...document.querySelectorAll('button')].filter(b => /^(发布|发布并保存)$/.test((b.innerText || '').trim()) && vis(b));
    btns.sort((a, b) => b.getBoundingClientRect().y - a.getBoundingClientRect().y);
    const btn = btns[0];
    if (!btn) return { ok: false, msg: '发布按钮没找到' };
    if (dry) return { ok: true, dry: true, text: (btn.innerText || '').trim(), disabled: !!btn.disabled };
    /* 整页下限（四十三改）：开页到点发布之间至少隔 60~90 秒 */
    const floorMs = 60000 + Math.random() * 30000;
    const past = performance.now();
    if (past < floorMs) await sleep(Math.min(floorMs - past, 95000));
    if (!window.__npaMouse) window.__npaMouse = { x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight };
    /* 发布前凑近按钮旁挪几步再定住一拍（四十三改）：别「填完即发、直奔按钮」 */
    const preN = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < preN; i++) {
      const r = btn.getBoundingClientRect(), m = window.__npaMouse;
      const px = r.x + r.width / 2 + (Math.random() * 120 - 60), py = r.y + r.height / 2 + (Math.random() * 90 - 45);
      m.x = m.x + (px - m.x) * (i + 1) / preN + (Math.random() * 8 - 4);
      m.y = m.y + (py - m.y) * (i + 1) / preN + (Math.random() * 8 - 4);
      const under = document.elementFromPoint(m.x, m.y);
      if (under) {
        const base = { bubbles: true, cancelable: true, composed: true, view: window };
        under.dispatchEvent(new PointerEvent('pointermove', Object.assign({ clientX: m.x, clientY: m.y, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }, base)));
        under.dispatchEvent(new MouseEvent('mousemove', Object.assign({ clientX: m.x, clientY: m.y }, base)));
      }
      await sleep(120 + Math.random() * 260);
    }
    await sleep(1000 + Math.random() * 2000);   // 定住一拍再按（四十三改）
    await humanClick(btn);
    for (let i = 0; i < 90; i++) {
      await sleep(1000);
      /* 全文扫（吐司在 body 末尾，别截断） */
      const t = (document.body ? document.body.innerText : '');
      /* 平台弹手机验证码（2026-10-09 实测：点发布后触发「为确保是本人操作…」）——
         这是身份核验，留页给人工输码，不代过。 */
      if (/接收短信验证码/.test(t) || (/本人操作/.test(t) && /验证码/.test(t))) {
        return { ok: false, needVerify: true, msg: '要求手机验证码——验证框已弹出，请人工在页面输入（验证码发到账号绑定手机）' };
      }
      if (/发布成功|作品发布成功/.test(t)) { await sleep(2000 + Math.random() * 3000); return { ok: true, sent: true, url: location.href }; }
      if (/\/content\/manage/.test(location.href)) { await sleep(2000 + Math.random() * 3000); return { ok: true, sent: true, url: location.href }; }
      if (/发布失败|请检查/.test(t)) return { ok: false, msg: '页面报发布失败' };
    }
    return { ok: false, msg: '点了发布但 90 秒没见成功' };
  })();
};

/* ═══════════════ 🎥 视频号（channels.weixin.qq.com/platform/post/create） ═══════════════
   真表单在同源 iframe（/micro/content/post/create）里——主框架从 iframe.contentDocument 直取，
   全部动作只注主框架（world MAIN）。
   ⚠️ 别改回 allFrames / frameIds 找 frame：向「还在加载中」的 iframe 注脚本会永久吊死，
   连累之后所有跨帧注入（2026-10-09 实踩：整条发布链冻死在一个不返回的 exec 上）。
   input（antd）accept=video/*、常驻；描述 .input-editor；话题打字即转 span.hl.topic。 */

/** 表单出来了没：主文档里同源 iframe 的 contentDocument 中找编辑器/文件口 */
const NPA_CH_PROBE_FRAME = function () {
  const hit = (d) => { try { return !!(d && (d.querySelector('.input-editor, [class*="input-editor"]') || d.querySelector('input[type="file"][accept*="video"]'))); } catch (e) { return false; } };
  if (hit(document)) return { form: true, href: location.href, top: true };
  for (const f of document.querySelectorAll('iframe')) {
    let d = null;
    try { d = f.contentDocument; } catch (e) { continue; }
    if (hit(d)) return { form: true, href: String((d.location && d.location.href) || '').slice(0, 120) };
  }
  return { form: false, href: location.href };
};

/** 传视频（iframe 内：antd 常驻 input）
    就绪判定＝video 元素的 src 换新（空表单是「从没视频到有视频」，换发场景 src 必然变）。
    不能只看「有 video」——表单里已挂着旧视频时会假阳（2026-10-09 实踩）。 */
const NPA_CH_UPLOAD = function (args) {
  const { keys } = args;
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const findDoc = () => {
    if (document.querySelector('input[type="file"][accept*="video"]')) return document;
    for (const f of document.querySelectorAll('iframe')) {
      let d = null;
      try { d = f.contentDocument; } catch (e) { continue; }
      if (d && d.querySelector('input[type="file"][accept*="video"]')) return d;
    }
    return null;
  };
  return (async () => {
    const doc = findDoc();
    if (!doc) return { ok: false, msg: '视频上传口没找到（表单还没出来）' };
    const W = doc.defaultView || window;
    const inp = doc.querySelector('input[type="file"][accept*="video"]');
    if (!inp) return { ok: false, msg: '视频上传口没找到' };
    /* 进页安顿（四十三改）：表单找到了先停 2~6 秒、随便晃几步鼠标——磨掉「开页即动手」的节奏特征 */
    if (!W.__npaMouse) W.__npaMouse = { x: Math.random() * W.innerWidth, y: Math.random() * W.innerHeight };
    const settleUntil = Date.now() + 2000 + Math.random() * 4000;
    while (Date.now() < settleUntil) {
      const m = W.__npaMouse;
      m.x = Math.max(2, Math.min(W.innerWidth - 2, m.x + (Math.random() * 260 - 130)));
      m.y = Math.max(2, Math.min(W.innerHeight - 2, m.y + (Math.random() * 220 - 110)));
      const under = doc.elementFromPoint(m.x, m.y);
      if (under) {
        const base = { bubbles: true, cancelable: true, composed: true, view: W };
        under.dispatchEvent(new W.PointerEvent('pointermove', Object.assign({ clientX: m.x, clientY: m.y, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }, base)));
        under.dispatchEvent(new W.MouseEvent('mousemove', Object.assign({ clientX: m.x, clientY: m.y }, base)));
      }
      await sleep(180 + Math.random() * 420);
    }
    const sig = (v) => (v ? String(v.currentSrc || v.src || '') : '');
    const before = sig(doc.querySelector('video'));
    const buf = window.__npaBuf || {};
    /* File/DataTransfer 用表单所在 document 的构造器，跨 realm 塞进 input.files 最稳 */
    const dt = new W.DataTransfer();
    for (const k of (keys || [])) {
      const rec = buf[k];
      if (!rec || !rec.done) continue;
      const bin = atob(rec.parts.join(''));
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      const name = k.split('|')[1] || 'file.mp4';
      dt.items.add(new W.File([arr], name, { type: /\.mov$/i.test(name) ? 'video/quicktime' : 'video/mp4' }));
      delete buf[k];
    }
    if (!dt.files.length) return { ok: false, msg: '文件分片没攒齐' };
    inp.files = dt.files;
    inp.dispatchEvent(new W.Event('change', { bubbles: true }));
    /* 等视频挂上：src 从无到有 / 从旧换新（最多 3 分钟） */
    for (let i = 0; i < 180; i++) {
      await sleep(1000);
      const cur = sig(doc.querySelector('video'));
      if (cur && cur !== before) return { ok: true, n: dt.files.length, src: cur.slice(0, 80) };
    }
    return { ok: false, msg: '传了但视频没挂上（src 没换新）' };
  })();
};

/** 填描述 + 话题 + （短标题若在）（表单在同源 iframe 的 contentDocument 里） */
const NPA_CH_FILL = function (args) {
  const { title, body, tags } = args;
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const findDoc = () => {
    if (document.querySelector('.input-editor, [class*="input-editor"]')) return document;
    for (const f of document.querySelectorAll('iframe')) {
      let d = null;
      try { d = f.contentDocument; } catch (e) { continue; }
      if (d && d.querySelector('.input-editor, [class*="input-editor"]')) return d;
    }
    return null;
  };
  return (async () => {
    const warn = [];
    const doc = findDoc();
    if (!doc) return { ok: false, msg: '描述框没找到（表单还没出来）', warn };
    const W = doc.defaultView || window;
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    /* 拟真点击（约定见文件头 5）：事件用表单所在 document 的构造器发，页面监听才收得到；
       内联是注入约束决定的，别外提成公共函数 */
    const humanClick = async (el) => {
      const r = el.getBoundingClientRect();
      const tx = r.x + r.width / 2 + (r.width > 8 ? Math.random() * 4 - 2 : 0);
      const ty = r.y + r.height / 2 + (r.height > 8 ? Math.random() * 4 - 2 : 0);
      if (!W.__npaMouse) W.__npaMouse = { x: Math.random() * W.innerWidth, y: Math.random() * W.innerHeight };
      const sx = W.__npaMouse.x, sy = W.__npaMouse.y;
      const base = { bubbles: true, cancelable: true, composed: true, view: W };
      const ev = (C, t, x, y, o) => new C(t, Object.assign({ clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }, base, o || {}));
      const steps = 3 + Math.floor(Math.random() * 4);
      for (let i = 1; i <= steps; i++) {
        const k = i / steps, last = i === steps;
        const x = last ? tx : sx + (tx - sx) * k + (Math.random() * 6 - 3);
        const y = last ? ty : sy + (ty - sy) * k + (Math.random() * 6 - 3);
        const under = doc.elementFromPoint(x, y) || el;
        under.dispatchEvent(ev(W.PointerEvent, 'pointermove', x, y));
        under.dispatchEvent(ev(W.MouseEvent, 'mousemove', x, y));
        await sleep(15 + Math.random() * 40);
      }
      el.dispatchEvent(ev(W.PointerEvent, 'pointerover', tx, ty));
      el.dispatchEvent(ev(W.PointerEvent, 'pointerenter', tx, ty, { bubbles: false, composed: false, cancelable: false }));
      el.dispatchEvent(ev(W.MouseEvent, 'mouseover', tx, ty));
      el.dispatchEvent(ev(W.MouseEvent, 'mouseenter', tx, ty, { bubbles: false, composed: false, cancelable: false }));
      await sleep(90 + Math.random() * 160);
      el.dispatchEvent(ev(W.PointerEvent, 'pointerdown', tx, ty, { button: 0, buttons: 1, pressure: 0.5 }));
      el.dispatchEvent(ev(W.MouseEvent, 'mousedown', tx, ty, { button: 0, buttons: 1 }));
      await sleep(50 + Math.random() * 80);
      el.dispatchEvent(ev(W.PointerEvent, 'pointerup', tx, ty, { button: 0, buttons: 0, pressure: 0 }));
      el.dispatchEvent(ev(W.MouseEvent, 'mouseup', tx, ty, { button: 0, buttons: 0 }));
      el.dispatchEvent(ev(W.MouseEvent, 'click', tx, ty, { button: 0, buttons: 0, detail: 1 }));
      W.__npaMouse = { x: tx, y: ty };
    };
    /* 描述编辑器：contenteditable 是空属性，选择器用 [contenteditable] */
    const eds = [...doc.querySelectorAll('.input-editor, .input-editor [contenteditable], [contenteditable]')].filter(e => {
      const r = e.getBoundingClientRect();
      return vis(e) && r.width > 150 && r.height > 30;
    });
    eds.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width);
    const ed = eds[0];
    if (!ed) return { ok: false, msg: '描述框没找到', warn };
    await humanClick(ed);
    ed.focus();
    await sleep(400 + Math.random() * 800);   // 点进来停一拍（四十三改，原来 200 定值）
    try { doc.execCommand('selectAll'); doc.execCommand('delete'); } catch (e) {}
    await sleep(150);
    const put = (t) => { doc.execCommand('insertText', false, t); };
    const lines = String(body || '').split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (i) doc.execCommand('insertParagraph');
      put(lines[i]);
    }
    await sleep(200);
    /* 话题：这边打字就自动转芯片。每打一个回头核一眼字在不在框里——没落上得记进 tagFail，
       回执要说数（光打不看＝悄悄少发几个话题，11-28 老板查的就是这个）。
       ⚠️ 这句数话留到 return 前才压进 warn：warn 一有字，下面就要把标题重复塞进描述开头。 */
    const tagFail = [];
    let tagLine = '';
    for (const tg of (tags || [])) {
      const word = String(tg).replace(/^#/, '');
      put(' ');
      put('#' + word + ' ');
      await sleep(250);
      if (String(ed.innerText || '').indexOf('#' + word) < 0) tagFail.push(word);
    }
    if ((tags || []).length) {
      const chip = (tags.length - tagFail.length);
      tagLine = tagFail.length
        ? ('话题 ' + tags.length + ' 个：芯片落上 ' + chip + ' 个、纯文字带上 ' + tagFail.length + ' 个（' + tagFail.join('、') + '）')
        : ('话题 ' + tags.length + ' 个全成芯片了');
    }
    /* 短标题（有就填，没有不勉强）。这格校验会拦「特殊字符」（·—| 等中英标点都能触发
       「标题包含特殊字符」提示），只留汉字/字母/数字，其余符号换空格——免整单被卡。 */
    const ti = [...doc.querySelectorAll('input')].find(i => /短标题|标题/.test(i.placeholder || '') && vis(i));
    if (ti && title) {
      await humanClick(ti);
      await sleep(400 + Math.random() * 800);   // 点进停一拍（四十三改）
      const setter = Object.getOwnPropertyDescriptor(W.HTMLInputElement.prototype, 'value').set;
      const safeTitle = String(title).replace(/[^\u4e00-\u9fa5A-Za-z0-9 　]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 30);
      setter.call(ti, safeTitle);
      ti.dispatchEvent(new W.Event('input', { bubbles: true }));
      ti.dispatchEvent(new W.Event('change', { bubbles: true }));
      ti.dispatchEvent(new W.Event('blur', { bubbles: true }));
    } else if (title) warn.push('短标题框没找到，标题并进描述头了');
    if (warn.length && title) {
      /* 兜底：标题并在描述开头 */
      await humanClick(ed);
      const sel = doc.getSelection();
      if (sel) { const rng = doc.createRange(); rng.selectNodeContents(ed); rng.collapse(true); sel.removeAllRanges(); sel.addRange(rng); }
      put(String(title) + '\n');
    }
    if (tagLine) warn.push(tagLine);
    return { ok: true, warn: warn, tagsOk: ((tags || []).length - tagFail.length), tagFail: tagFail, tagsN: (tags || []).length };
  })();
};

/** 找（并可点）「发表」按钮（表单在同源 iframe 的 contentDocument 里） */
const NPA_CH_SEND = function (args) {
  const dry = !!(args && args.dry);
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const findDoc = () => {
    if (document.querySelector('.input-editor, [class*="input-editor"]')) return document;
    for (const f of document.querySelectorAll('iframe')) {
      let d = null;
      try { d = f.contentDocument; } catch (e) { continue; }
      if (d && d.querySelector('.input-editor, [class*="input-editor"]')) return d;
    }
    return null;
  };
  return (async () => {
    const doc = findDoc();
    if (!doc) return { ok: false, msg: '表单还没出来（发表按钮找不到）' };
    const W = doc.defaultView || window;
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    /* 拟真点击（约定见文件头 5）：事件用表单所在 document 的构造器发；内联是注入约束决定的 */
    const humanClick = async (el) => {
      const r = el.getBoundingClientRect();
      const tx = r.x + r.width / 2 + (r.width > 8 ? Math.random() * 4 - 2 : 0);
      const ty = r.y + r.height / 2 + (r.height > 8 ? Math.random() * 4 - 2 : 0);
      if (!W.__npaMouse) W.__npaMouse = { x: Math.random() * W.innerWidth, y: Math.random() * W.innerHeight };
      const sx = W.__npaMouse.x, sy = W.__npaMouse.y;
      const base = { bubbles: true, cancelable: true, composed: true, view: W };
      const ev = (C, t, x, y, o) => new C(t, Object.assign({ clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }, base, o || {}));
      const steps = 3 + Math.floor(Math.random() * 4);
      for (let i = 1; i <= steps; i++) {
        const k = i / steps, last = i === steps;
        const x = last ? tx : sx + (tx - sx) * k + (Math.random() * 6 - 3);
        const y = last ? ty : sy + (ty - sy) * k + (Math.random() * 6 - 3);
        const under = doc.elementFromPoint(x, y) || el;
        under.dispatchEvent(ev(W.PointerEvent, 'pointermove', x, y));
        under.dispatchEvent(ev(W.MouseEvent, 'mousemove', x, y));
        await sleep(15 + Math.random() * 40);
      }
      el.dispatchEvent(ev(W.PointerEvent, 'pointerover', tx, ty));
      el.dispatchEvent(ev(W.PointerEvent, 'pointerenter', tx, ty, { bubbles: false, composed: false, cancelable: false }));
      el.dispatchEvent(ev(W.MouseEvent, 'mouseover', tx, ty));
      el.dispatchEvent(ev(W.MouseEvent, 'mouseenter', tx, ty, { bubbles: false, composed: false, cancelable: false }));
      await sleep(90 + Math.random() * 160);
      el.dispatchEvent(ev(W.PointerEvent, 'pointerdown', tx, ty, { button: 0, buttons: 1, pressure: 0.5 }));
      el.dispatchEvent(ev(W.MouseEvent, 'mousedown', tx, ty, { button: 0, buttons: 1 }));
      await sleep(50 + Math.random() * 80);
      el.dispatchEvent(ev(W.PointerEvent, 'pointerup', tx, ty, { button: 0, buttons: 0, pressure: 0 }));
      el.dispatchEvent(ev(W.MouseEvent, 'mouseup', tx, ty, { button: 0, buttons: 0 }));
      el.dispatchEvent(ev(W.MouseEvent, 'click', tx, ty, { button: 0, buttons: 0, detail: 1 }));
      W.__npaMouse = { x: tx, y: ty };
    };
    const btns = [...doc.querySelectorAll('button,div,span')].filter(e => {
      const t = (e.innerText || '').trim();
      if (t !== '发表' && t !== '发布') return false;
      if (e.children.length > 2) return false;
      return vis(e);
    });
    /* 真按钮优先：weui 把 <button> 包在 .weui-desktop-popover__wrp 里，包装层 innerText 同样是「发表」——
       点在包装层上事件只向上冒泡、到不了按钮里（2026-10-09 实踩：run3 就是点错这层才「点了没反应」）。
       再取最靠下的（排除页首导航）。 */
    btns.sort((a, b) => {
      const ba = a.tagName === 'BUTTON' ? 1 : 0, bb = b.tagName === 'BUTTON' ? 1 : 0;
      if (ba !== bb) return bb - ba;
      return b.getBoundingClientRect().y - a.getBoundingClientRect().y;
    });
    const btn = btns[0];
    if (!btn) return { ok: false, msg: '发表按钮没找到' };
    /* 禁用态在 class 上（weui-desktop-btn_disabled），不是 disabled 属性 */
    const isOff = () => !!(btn.disabled || /_disabled/.test(String(btn.className || '')) || btn.getAttribute('aria-disabled') === 'true');
    if (dry) return { ok: true, dry: true, text: (btn.innerText || '').trim(), disabled: isOff() };
    /* 视频还在处理时按钮是灰的——等它亮（最多 2 分钟） */
    for (let i = 0; i < 120 && isOff(); i++) await sleep(1000);
    if (isOff()) return { ok: false, msg: '发表按钮一直灰着（视频可能还在处理）' };
    /* 整页下限（四十三改）：开页到点发布之间至少隔 60~90 秒 */
    const floorMs = 60000 + Math.random() * 30000;
    const past = performance.now();
    if (past < floorMs) await sleep(Math.min(floorMs - past, 95000));
    if (!W.__npaMouse) W.__npaMouse = { x: Math.random() * W.innerWidth, y: Math.random() * W.innerHeight };
    /* 发布前凑近按钮旁挪几步再定住一拍（四十三改）：别「填完即发、直奔按钮」 */
    const preN = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < preN; i++) {
      const r = btn.getBoundingClientRect(), m = W.__npaMouse;
      const px = r.x + r.width / 2 + (Math.random() * 120 - 60), py = r.y + r.height / 2 + (Math.random() * 90 - 45);
      m.x = m.x + (px - m.x) * (i + 1) / preN + (Math.random() * 8 - 4);
      m.y = m.y + (py - m.y) * (i + 1) / preN + (Math.random() * 8 - 4);
      const under = doc.elementFromPoint(m.x, m.y);
      if (under) {
        const base = { bubbles: true, cancelable: true, composed: true, view: W };
        under.dispatchEvent(new W.PointerEvent('pointermove', Object.assign({ clientX: m.x, clientY: m.y, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }, base)));
        under.dispatchEvent(new W.MouseEvent('mousemove', Object.assign({ clientX: m.x, clientY: m.y }, base)));
      }
      await sleep(120 + Math.random() * 260);
    }
    await sleep(1000 + Math.random() * 2000);   // 定住一拍再按（四十三改）
    await humanClick(btn);
    for (let i = 0; i < 90; i++) {
      await sleep(1000);
      /* 全文扫（别截断——吐司挂在 body 末尾，截前 4000 字会漏） */
      const t = (doc.body ? doc.body.innerText : '') + ' ' + (document.body ? document.body.innerText : '');
      if (/发表成功|发布成功|已发表/.test(t)) { await sleep(2000 + Math.random() * 3000); return { ok: true, sent: true, url: location.href }; }
      if (/\/platform\/post\/list|\/platform\/post\/created/.test(location.href)) { await sleep(2000 + Math.random() * 3000); return { ok: true, sent: true, url: location.href }; }
      if (/发表失败|发布失败|错误/.test(t)) return { ok: false, msg: '页面报发表失败' };
    }
    return { ok: false, msg: '点了发表但 90 秒没见成功' };
  })();
};
