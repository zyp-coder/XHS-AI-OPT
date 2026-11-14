/* work-min.js — 干活窗里的极简进度页（2026-11-13 老板定：这页只报进度，不再露出本机那套旧功能）
 *
 * 只装在干活宿主页里：popup.html?mode=big&host=1&t=<一次性通行证>…
 * 机器人还在下面那张宿主页里跑（引擎离不开这一页），这里整页盖住，只留：
 *   账号 / 这一趟在干什么 / 跑到哪一步 / 最近几步 / 去网页看结果 / 停这一趟。
 *
 * 数据来源：
 *   · 后台广播 ex.work.step —— 状态、步骤、结果
 *   · 宿主页日志面板 #logPanel —— 机器人真正在说的每句话（最近几条）
 *   · 本机存储 ex.cred / ex.bindings / ex.activity、会话里的 ex.workTask —— 账号、这一趟的标题
 *   · work-boot 递来的 wait 标记 —— 按计划歇着（等下一项到点 / 已暂停）时改说「在等时间」
 */
(() => {
  if (window.__workMinBoot) return;   // hand-mode 与 work-boot 都会拉一次，只装一张
  window.__workMinBoot = true;
  if (window.top !== window) return;
  const q = new URLSearchParams(location.search || '');
  if (q.get('host') !== '1') return;
  /* 这里不能再要求 ?t=：hand-mode 验完票会当场把 t 从地址栏抹掉，
     而这个脚本是 work-boot 后加载的，常常票已经抹完了。放不放行由 __XHS_HAND__ 说了算。 */

  /* 票验过之前别把旧界面露出来；票不对就撤掉自己的遮挡，让 hand-mode 那张「这页是给机器用的」出来 */
  let hide = null;
  try {
    hide = document.createElement('style');
    hide.textContent = 'html{visibility:hidden !important;background:#0f1420 !important}';
    (document.head || document.documentElement).appendChild(hide);
  } catch (_) { hide = null; }
  const clearHide = () => { try { if (hide) hide.remove(); } catch (_) {} hide = null; };

  const S = {
    installed: false, el: null,
    state: 'running', step: '', count: '', result: '', label: '',
    startedAt: 0, wait: false, waitUntil: 0, waitWhy: '',
    account: '', xhsId: '', server: '', lines: [], logTexts: null, logKey: '', follow: true, t0: Date.now(),
  };

  const MAX_LINES = 300;
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  const lineClass = (t) => {
    if (/❌|失败|出错|错误|没跑成|打不开|熔断/.test(t)) return 'err';
    if (/⚠|卡住|停|跳过|没评|超时|重试|跳过/.test(t)) return 'warn';
    if (/✅|干完|完成|发出|已评|成功/.test(t)) return 'ok';
    return '';
  };

  const fmtDur = (ms) => {
    const s = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(s / 60);
    const h = Math.floor(m / 60);
    if (h) return h + ' 小时 ' + (m % 60) + ' 分';
    return m > 0 ? (m + ' 分 ' + (s % 60) + ' 秒') : (s + ' 秒');
  };

  function apply(o) {
    if (!o || typeof o !== 'object') return;
    if (o.state != null) S.state = String(o.state);
    if (o.step != null) S.step = String(o.step);
    if (o.count != null) S.count = String(o.count);
    if (o.result != null) S.result = String(o.result);
    if (o.label != null && String(o.label)) S.label = String(o.label);
    if (o.startedAt != null && Number(o.startedAt)) { S.startedAt = Number(o.startedAt); S.t0 = S.startedAt; }
    if (o.wait != null) S.wait = !!o.wait;
    if (o.waitUntil != null) S.waitUntil = Number(o.waitUntil) || 0;
    if (o.waitWhy != null) S.waitWhy = String(o.waitWhy || '');
    paint();
  }
  window.__WorkMinSet = apply;

  const CSS = [
    '#__workMin{position:fixed;inset:0;z-index:2147483600;background:#0f1420;color:#e9edf7;',
    'font:14px/1.7 system-ui,-apple-system,"Microsoft YaHei",sans-serif;display:flex;align-items:flex-start;',
    'padding:4vh 16px 24px;overflow:auto;-webkit-font-smoothing:antialiased}',
    '#__workMin *{box-sizing:border-box}',
    '#__workMin .wm-card{width:min(880px,94vw);margin:0 auto;background:#151c2a;border:1px solid #263248;',
    'border-radius:18px;box-shadow:0 18px 50px rgba(0,0,0,.38);padding:26px 30px 22px}',
    '#__workMin .wm-top{display:flex;align-items:baseline;justify-content:space-between;gap:14px;flex-wrap:wrap}',
    '#__workMin .wm-brand{font-size:15px;font-weight:700;letter-spacing:.5px;color:#e8413c}',
    '#__workMin .wm-acct{font-size:12.5px;color:#97a1b8}',
    '#__workMin .wm-badge{display:inline-flex;align-items:center;gap:8px;margin-top:20px;padding:5px 13px;',
    'border-radius:999px;font-size:13px;font-weight:600;background:rgba(232,65,60,.14);color:#ff928e}',
    '#__workMin .wm-badge.done{background:rgba(74,222,128,.13);color:#6ee7a0}',
    '#__workMin .wm-badge.warn{background:rgba(251,191,36,.14);color:#fbbf24}',
    '#__workMin .wm-dot{width:8px;height:8px;border-radius:50%;background:#e8413c;',
    'animation:wmPulse 1.4s ease-in-out infinite}',
    '#__workMin .wm-badge.done .wm-dot,#__workMin .wm-badge.warn .wm-dot{display:none}',
    '@keyframes wmPulse{0%,100%{opacity:1}50%{opacity:.25}}',
    '#__workMin .wm-task{margin-top:16px;font-size:19px;font-weight:700;color:#f2f5fb}',
    '#__workMin .wm-step{margin-top:6px;font-size:15.5px;color:#dfe5f2;min-height:26px;word-break:break-all}',
    '#__workMin .wm-meta{margin-top:4px;font-size:12.5px;color:#8e99b3}',
    '#__workMin .wm-result{margin-top:10px;font-size:14px;color:#9fe6bb;word-break:break-all}',
    '#__workMin .wm-result.bad{color:#fbbf24}',
    '#__workMin .wm-logwrap{margin-top:18px;background:#0c111c;border:1px solid #22304a;border-radius:12px;overflow:hidden}',
    '#__workMin .wm-loghead{display:flex;align-items:center;justify-content:space-between;gap:12px;',
    'padding:8px 14px;border-bottom:1px solid #1b2740;font-size:12px;color:#8e99b3}',
    '#__workMin .wm-loghead b{font-size:12px;font-weight:600;color:#b9c4d8;letter-spacing:.4px}',
    '#__workMin .wm-copy{cursor:pointer;border:0;background:none;color:#8ea9d6;padding:2px 0;text-decoration:underline;',
    'font:600 12px system-ui,-apple-system,"Microsoft YaHei",sans-serif}',
    '#__workMin .wm-logbody{max-height:280px;overflow:auto;padding:8px 14px 10px;white-space:pre-wrap;',
    'word-break:break-all;font:12.5px/1.85 ui-monospace,Consolas,"Courier New",monospace;color:#a8b3c8}',
    '#__workMin .wm-logline{display:block}',
    '#__workMin .wm-logline .t{color:#5a6782;margin-right:8px}',
    '#__workMin .wm-logline.ok{color:#86efac}',
    '#__workMin .wm-logline.warn{color:#fbbf24}',
    '#__workMin .wm-logline.err{color:#fca5a5}',
    '#__workMin .wm-logempty{font-size:12.5px;color:#6f7a92}',
    '#__workMin .wm-btns{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:22px}',
    '#__workMin button{cursor:pointer;border:0;border-radius:10px;padding:10px 18px;',
    'font:600 13.5px system-ui,-apple-system,"Microsoft YaHei",sans-serif;transition:filter .15s ease}',
    '#__workMin button:not(:disabled):hover{filter:brightness(1.12)}',
    '#__workMin .wm-primary{background:#e8413c;color:#fff}',
    '#__workMin .wm-ghost{background:transparent;color:#cdd5e6;box-shadow:inset 0 0 0 1px #39465f}',
    '#__workMin button:disabled{opacity:.42;cursor:default;filter:none}',
    '#__workMin .wm-close{display:none;margin-top:12px;font-size:12px;color:#7c879f;background:none;',
    'padding:2px 0;text-decoration:underline}',
    '#__workMin .wm-foot{margin-top:14px;font-size:11.5px;color:#6f7a92}',
  ].join('');

  function build() {
    const el = document.createElement('div');
    el.id = '__workMin';
    el.innerHTML =
      '<div class="wm-card">'
      + '<div class="wm-top"><div class="wm-brand">客满来 · 执行器</div><div class="wm-acct"></div></div>'
      + '<div class="wm-badge"><i class="wm-dot"></i><span class="wm-badge-t">机器人干活中</span></div>'
      + '<div class="wm-task">这一趟</div>'
      + '<div class="wm-step"></div>'
      + '<div class="wm-meta"></div>'
      + '<div class="wm-result"></div>'
      + '<div class="wm-logwrap">'
      + '<div class="wm-loghead"><b>运行日志</b><button type="button" class="wm-copy">复制日志</button></div>'
      + '<div class="wm-logbody"></div>'
      + '</div>'
      + '<div class="wm-btns">'
      + '<button type="button" class="wm-primary wm-web">🌐 去网页看结果</button>'
      + '<button type="button" class="wm-ghost wm-stop">⏹ 停这一趟</button>'
      + '</div>'
      + '<button type="button" class="wm-close">关掉这扇窗</button>'
      + '<div class="wm-foot">这扇窗是机器人专用的：跑的时候别点、别关——关了就没人去平台上点了。</div>'
      + '</div>';
    return el;
  }

  function bind(el) {
    el.querySelector('.wm-stop').addEventListener('click', (ev) => {
      const b = ev.currentTarget;
      if (b.disabled) return;
      b.disabled = true;
      b.textContent = '已喊停：做完当前这一步就收…';
      try { chrome.runtime.sendMessage({ type: 'ex.stop' }, () => { try { void chrome.runtime.lastError; } catch (_) {} }); } catch (_) {}
      try { if (window.AutoBot && typeof window.AutoBot.stop === 'function') window.AutoBot.stop(); } catch (_) {}
    });
    el.querySelector('.wm-web').addEventListener('click', (ev) => {
      const b = ev.currentTarget;
      if (b.disabled) return;
      const url = S.server || 'http://8.138.233.252/';
      try { chrome.tabs.create({ url }, () => { try { void chrome.runtime.lastError; } catch (_) {} }); } catch (_) {}
    });
    el.querySelector('.wm-close').addEventListener('click', () => {
      try {
        chrome.windows.getCurrent((w) => {
          if (w && w.id != null) chrome.windows.remove(w.id, () => { try { void chrome.runtime.lastError; } catch (_) {} });
        });
      } catch (_) {}
    });
    const body = el.querySelector('.wm-logbody');
    if (body) {
      body.addEventListener('scroll', () => {
        S.follow = body.scrollHeight - body.scrollTop - body.clientHeight < 16;
      });
    }
    el.querySelector('.wm-copy').addEventListener('click', async (ev) => {
      const b = ev.currentTarget;
      if (!S.lines.length) return;
      const txt = S.lines.map((l) => l.t + ' ' + l.text).join('\n');
      try { await navigator.clipboard.writeText(txt); } catch (_) {
        try {
          const ta = document.createElement('textarea');
          ta.value = txt;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        } catch (_) {}
      }
      b.textContent = '已复制';
      setTimeout(() => { b.textContent = '复制日志'; }, 1500);
    });
  }

  function paint() {
    if (!S.installed) return;
    const el = S.el;
    const ended = S.state === 'done' || S.state === 'failed';
    const waiting = !ended && (S.wait || S.state === 'waiting');
    const human = S.state === 'human' || S.state === 'login' || S.state === 'loginDone';
    const okDone = S.state === 'done';

    const badge = el.querySelector('.wm-badge');
    const badgeT = el.querySelector('.wm-badge-t');
    badge.className = 'wm-badge' + (okDone ? ' done' : (ended || human || waiting ? ' warn' : ''));
    if (okDone) badgeT.textContent = '这一趟干完了';
    else if (S.state === 'failed') badgeT.textContent = '这一趟停在半路';
    else if (human) badgeT.textContent = '需要你本人处理一下（验证码 / 扫码）';
    else if (waiting) badgeT.textContent = '等时间';
    else if (S.state === 'idle') badgeT.textContent = '待命';
    else badgeT.textContent = '机器人干活中';

    const task = el.querySelector('.wm-task');
    task.textContent = S.label ? ('这一趟：' + S.label) : (ended ? '这一趟' : '机器人开工中');

    const step = el.querySelector('.wm-step');
    const lastLog = S.lines.length ? S.lines[S.lines.length - 1].text : '';
    if (ended) step.textContent = okDone ? '结果已交回网页，可以去网页看了。' : '没跑完，下面日志留着，去网页上看是哪一步卡住、要不要重新点开始。';
    else if (human) step.textContent = '平台页上要你本人扫一下 / 输一下验证码，弄完机器人自己接着干。';
    else if (waiting) step.textContent = String(S.waitWhy || '下一项还没到点');
    else step.textContent = '正在：' + String(S.step || lastLog || '准备中…');

    const res = el.querySelector('.wm-result');
    res.className = 'wm-result' + (ended && !okDone ? ' bad' : '');
    res.textContent = ended ? String(S.result || '') : '';

    paintLog();

    const acct = el.querySelector('.wm-acct');
    const who = [S.account, S.xhsId ? ('小红书 ' + S.xhsId) : ''].filter(Boolean).join(' · ');
    acct.textContent = who || '还没挂线';

    const web = el.querySelector('.wm-web');
    web.disabled = !ended;
    web.title = ended ? '' : '这一趟跑完这里就能点；现在网页上也看得到同样的进度';

    el.querySelector('.wm-stop').style.display = ended ? 'none' : '';
    el.querySelector('.wm-close').style.display = ended ? 'block' : 'none';

    tick();
  }

  function tick() {
    if (!S.installed) return;
    const el = S.el;
    const ended = S.state === 'done' || S.state === 'failed';
    const human = S.state === 'human' || S.state === 'login' || S.state === 'loginDone';
    const waiting = !ended && (S.wait || S.state === 'waiting');
    const meta = el.querySelector('.wm-meta');
    if (ended) { meta.textContent = ''; return; }
    if (human) { meta.textContent = '机器人停在这儿等你，不着急'; return; }
    if (waiting) {
      const left = S.waitUntil ? Math.max(0, S.waitUntil - Date.now()) : 0;
      meta.textContent = (left ? '下一项还有 ' + fmtDur(left) + ' 到点' : '歇一会儿再接着干')
        + (S.count ? ' · ' + S.count : '');
      return;
    }
    meta.textContent = '已 ' + fmtDur(Date.now() - (S.startedAt || S.t0)) + (S.count ? ' · ' + S.count : '');
  }

  /* 机器人每打一行，这里就抄一行上来（原来只留最后 4 行，看着太素——老板 11-13 要整段日志） */
  function readLog() {
    try {
      const panel = document.getElementById('logPanel');
      if (!panel) return;
      const now = Array.from(panel.querySelectorAll('.log-entry'))
        .map((e) => String(e.textContent || '').replace(/\s+/g, ' ').trim())
        .filter(Boolean);
      if (!now.length) return;
      const prev = S.logTexts || [];
      let addFrom = 0;
      if (prev.length) {
        if (now.length >= prev.length && now[0] === prev[0]) addFrom = prev.length;
        else {
          /* 面板被清过 / 换了一趟：找能接上的尾巴；接不上就当全新的一段，别把旧日志混进来 */
          let keep = 0;
          for (let k = Math.min(prev.length, now.length, 8); k >= 1; k--) {
            if (prev.slice(-k).join('\n') === now.slice(0, k).join('\n')) { keep = k; break; }
          }
          addFrom = keep;
          if (!keep) { S.lines = []; S.logKey = ''; }
        }
      }
      S.logTexts = now;
      if (addFrom >= now.length) return;
      const d = new Date();
      const stamp = [d.getHours(), d.getMinutes(), d.getSeconds()]
        .map((n) => String(n).padStart(2, '0')).join(':');
      for (let i = addFrom; i < now.length; i++) S.lines.push({ t: stamp, text: now[i] });
      if (S.lines.length > MAX_LINES) S.lines = S.lines.slice(-MAX_LINES);
      paintLog();
      if (!S.step && S.lines.length) {
        const stepEl = S.el && S.el.querySelector('.wm-step');
        const ended = S.state === 'done' || S.state === 'failed';
        if (stepEl && !ended && !S.wait) stepEl.textContent = '正在：' + S.lines[S.lines.length - 1].text;
      }
    } catch (_) {}
  }

  function paintLog() {
    if (!S.installed) return;
    const body = S.el.querySelector('.wm-logbody');
    if (!body) return;
    const key = S.lines.map((l) => l.t + l.text).join('\n');
    if (key === S.logKey) return;
    S.logKey = key;
    body.innerHTML = S.lines.length
      ? S.lines.map((l) => '<span class="wm-logline ' + lineClass(l.text) + '"><span class="t">' + l.t + '</span>'
        + esc(l.text) + '</span>').join('')
      : '<div class="wm-logempty">机器人一开工，日志就一行行打在这里。</div>';
    /* 人往上翻着看就别硬拽回底部；翻回底部继续跟着最新一行 */
    if (S.follow !== false) body.scrollTop = body.scrollHeight;
  }

  async function loadBase() {
    try {
      const st = await chrome.storage.local.get(['ex.cred', 'ex.bindings', 'ex.activity']);
      const cred = st && st['ex.cred'];
      if (cred) {
        S.account = String((cred.account && cred.account.name) || '');
        S.server = String(cred.server || '');
      }
      const b = (st && st['ex.bindings'] && st['ex.bindings'].xhs) || null;
      if (b) S.xhsId = String(b.displayId || b.uid || '');
      const act = st && st['ex.activity'];
      if (act && act.text && !S.step) S.step = String(act.text);
    } catch (_) {}
    try {
      const t = (await chrome.storage.session.get('ex.workTask'))['ex.workTask'];
      if (t) {
        if (t.label || t.kind) S.label = String(t.label || t.kind || '');
        if (Number(t.startedAt)) { S.startedAt = Number(t.startedAt); S.t0 = S.startedAt; }
      }
    } catch (_) {}
    paint();
  }

  function install() {
    if (S.installed) return;
    S.installed = true;
    try {
      const st = document.createElement('style');
      st.id = '__workMinCss';
      st.textContent = CSS;
      (document.head || document.documentElement).appendChild(st);
    } catch (_) {}
    const el = build();
    (document.body || document.documentElement).appendChild(el);
    S.el = el;
    bind(el);
    clearHide();
    try { document.title = '机器人干活中 · 客满来执行器'; } catch (_) {}
    /* 盖住以后连键盘也别漏到下面那张旧界面上（我们自己的按钮照常可用） */
    try {
      ['keydown', 'keypress', 'keyup'].forEach((ev) => {
        window.addEventListener(ev, (e) => {
          if (!e.isTrusted) return;
          try { if (e.target && e.target.closest && e.target.closest('#__workMin')) return; } catch (_) {}
          try { e.preventDefault(); } catch (_) {}
          try { e.stopPropagation(); } catch (_) {}
        }, { capture: true, passive: false });
      });
    } catch (_) {}
    paint();
    setInterval(tick, 1000);
    setInterval(readLog, 700);
    readLog();
    try { apply(window.HandCover && window.HandCover.data && window.HandCover.data()); } catch (_) {}
  }

  /* 票验过（hand-mode 放行）才装；票不对就去掉遮挡、什么都不干 */
  const t0 = Date.now();
  const wait = setInterval(() => {
    if (window.__XHS_HAND__ === true) {
      clearInterval(wait);
      try {
        chrome.runtime.onMessage.addListener((m) => {
          if (m && m.type === 'ex.work.step') apply(m);
        });
      } catch (_) {}
      try {
        chrome.storage.onChanged.addListener((ch, area) => {
          if (area !== 'local' && area !== 'session') return;
          if (ch['ex.workTask'] || ch['ex.activity'] || ch['ex.cred'] || ch['ex.bindings']) loadBase();
        });
      } catch (_) {}
      if (document.body) install(); else document.addEventListener('DOMContentLoaded', install, { once: true });
      loadBase();
      return;
    }
    if (window.__XHS_HAND_BLOCKED__ || Date.now() - t0 > 12000) {
      clearInterval(wait);
      clearHide();
    }
  }, 100);
})();
