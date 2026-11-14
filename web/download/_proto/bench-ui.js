/* 执行器 · 三块进度窗（?bench=1）
   发笔记 / 获客 / AI客服 各一栏：在干什么、接下来干什么、刚干完什么、哪件事等你。
   只读展示——队列、排班、配置都读公网下发的那份；这里不排班、不改词、不存第二份计划。
   干活宿主仍是 popup.html?mode=big（带通行证那一种），本页只在 ?bench=1 时接管画面。 */
(() => {
  'use strict';
  const qs = new URLSearchParams(location.search || '');
  if (qs.get('bench') !== '1') return;

  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  const pad2 = (n) => String(n).padStart(2, '0');
  const hhmm = (ts) => {
    const d = new Date(Number(ts) || 0);
    if (!Number(ts)) return '—';
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  };
  const sameDay = (ts) => {
    const a = new Date(Number(ts) || 0), b = new Date();
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  };
  const isoDay = () => new Date().toISOString().slice(0, 10);
  const num = (v) => Number(v) || 0;

  let cred = null;
  let lastHtml = '';
  let busy = false;

  /* ── 面板专用端口（普通 sendMessage 会被内核总机先回一句「未知 action」） ── */
  let port = null;
  function ensurePort() {
    if (port) return port;
    port = chrome.runtime.connect({ name: 'ex-panel' });
    port.onDisconnect.addListener(() => { port = null; });
    return port;
  }
  function portSend(type, extra, timeoutMs) {
    return new Promise((resolve) => {
      let p;
      try { p = ensurePort(); } catch (e) { resolve({ error: (e && e.message) || String(e) }); return; }
      const reqId = Math.random().toString(16).slice(2);
      const onMsg = (m) => {
        if (!m || m.reqId !== reqId) return;
        try { p.onMessage.removeListener(onMsg); } catch (_) {}
        clearTimeout(timer);
        resolve(m.data);
      };
      const timer = setTimeout(() => {
        try { p.onMessage.removeListener(onMsg); } catch (_) {}
        resolve({ error: '通道超时' });
      }, timeoutMs || 30000);
      p.onMessage.addListener(onMsg);
      try { p.postMessage({ type, reqId, ...(extra || {}) }); }
      catch (e) { clearTimeout(timer); resolve({ error: (e && e.message) || '发不出去' }); }
    });
  }

  function toast(text) {
    const el = $('bnToast');
    if (!el) return;
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('on'), 3200);
  }

  function openWeb() {
    const s = (cred && cred.server) || '';
    if (!s) { toast('还没挂线，先在面板里挂上'); return; }
    try { chrome.tabs.create({ url: s }); } catch (_) { window.open(s, '_blank'); }
  }

  /* ── 数据：发笔记 ── */
  function noteTitle(notes, id) {
    const n = (notes || []).find((x) => x && String(x.id) === String(id));
    if (!n) return '这一篇';
    try { return npNoteTitleOf(n) || ('第 ' + n.id + ' 篇'); } catch (_) { return n.title || ('第 ' + n.id + ' 篇'); }
  }
  function noteRowsOf(notes) {
    const today = (typeof npPlanDateStr === 'function') ? npPlanDateStr(Date.now()) : '';
    return (notes || []).filter((n) => n && String(n.planDate || '') === today && String(n.status) !== '已归档');
  }
  function noteQueueTomorrow(notes, todayRows) {
    const tomorrow = (typeof npPlanDateStr === 'function') ? npPlanDateStr(Date.now() + 86400000) : '';
    return (notes || [])
      .filter((n) => n && String(n.planDate || '') === tomorrow && String(n.status) !== '已归档')
      .sort((a, b) => String(a.planTime || '').localeCompare(String(b.planTime || '')))
      .slice(0, 2)
      .map((n) => ({
        t: '明天 ' + String(n.planTime || '12:00'),
        x: (() => { try { return npNoteTitleOf(n) || '新的一篇'; } catch (_) { return n.title || '新的一篇'; } })()
          + (n.form ? ' · ' + n.form : ''),
        c: String(n.status || '草稿') === '已发' ? '已发' : '排好了',
        cls: 'auto',
      }));
  }

  /* ── 数据：AI客服 ── */
  function bucketOf(p) {
    if (!p) return 'notif';
    if (p.inbound || p.direction === 'inbound' || (p.source && p.source.stageEntry === '消息')) return 'msg';
    return 'notif';
  }
  const isOutbound = (p) => p && (p.direction === 'outbound' || (!p.direction && !p.inbound && !!p.convId));
  const isClosed = (p) => !!(p && (p.status === '已成交' || p.status === '已废弃' || p.discarded === true
    || (p.funnel && p.funnel.step === 'closed')));
  async function readProspects() {
    try {
      const r = await chrome.runtime.sendMessage({ action: 'getProspectList', data: {} });
      if (r && r.ok) return Array.isArray(r.list) ? r.list : [];
    } catch (_) {}
    return [];
  }

  /* ── 一次取全 ── */
  async function collect() {
    const d = await chrome.storage.local.get([
      'np_notes', 'np_pub_live', 'np_pub_stuck', 'np_pub_files', 'np_pub_ran',
      'drain_queue', 'drain_scan_cfg', 'auto_water_daily', 'auto_water_config',
      'chat_follow_state', 'chat_follow_queue', 'ai_cs_daily',
      'msg_watch_on', 'msg_watch_tick', 'msg_watch_state', 'msg_watch_log', 'today_film_state',
      'prospect_scan_auto', 'prospect_scan_interval_min', 'ex.activity', 'ex.link',
    ]);
    const notes = Array.isArray(d.np_notes) ? d.np_notes : [];
    const out = { d, notes, at: Date.now() };
    const sn = await portSend('ex.snapshot', null, 4000);

    /* 发笔记：今天那几篇 */
    let snap = { rows: [] };
    try { snap = await todaySnapshot(); } catch (_) {}
    out.qcfg = snap.qcfg || {};
    const rows = (snap.rows || []).filter((r) => !r.q);
    const planRows = rows.filter((r) => !r.f);
    const doneN = planRows.filter((r) => r.st === 'done').length;
    const totalN = planRows.length;
    const live = d.np_pub_live;
    let run = null;
    if (live && Array.isArray(live.notes)) {
      outer:
      for (const nr of live.notes) {
        for (const pl of (nr.plats || [])) {
          if (pl && pl.st === 'doing') {
            const step = (typeof npBenchStepText === 'function')
              ? npBenchStepText(pl.step, pl.pct) : (pl.step || '在发');
            run = {
              title: noteTitle(notes, nr.id),
              where: (typeof Platforms !== 'undefined' && Platforms.pubChannel && Platforms.pubChannel(pl.p))
                ? (Platforms.pubChannel(pl.p).nm || pl.p) : pl.p,
              step: step, pct: num(pl.pct),
            };
            break outer;
          }
        }
      }
    }
    const stuck = Array.isArray(d.np_pub_stuck) ? d.np_pub_stuck : [];
    out.note = {
      total: totalN, done: doneN, left: Math.max(0, totalN - doneN),
      pct: totalN ? Math.round(doneN / totalN * 100) : 0,
      queue: rows.filter((r) => r.st !== 'done').map((r, i) => ({
        t: String(r.tm || '') + (r.f ? '' : ''),
        x: (r.f ? '录片 · ' : (i + 1) + '. ') + String(r.tx || ''),
        c: String(r.txt || ''), cls: r.st === 'bad' ? 'bad' : (r.st === 'doing' ? 'go' : 'wait'),
      })),
      tomorrow: noteQueueTomorrow(notes, planRows),
      logs: planRows.filter((r) => r.st === 'done').map((r) => ({
        t: '', x: String(r.tx || ''), c: '已发',
      })).reverse().slice(0, 2),
      run: run,
      stuck: stuck,
      stuckN: stuck.length,
    };
    /* 已发时间从 np_notes 的 statusAt 补上 */
    const sent = notes.filter((n) => n && sameDay(n.statusAt && n.statusAt['已发']))
      .sort((a, b) => num(b.statusAt && b.statusAt['已发']) - num(a.statusAt && a.statusAt['已发']));
    if (sent.length) {
      out.note.logs = sent.slice(0, 2).map((n) => ({
        t: hhmm(n.statusAt && n.statusAt['已发']),
        x: (() => { try { return npNoteTitleOf(n) || '这一篇'; } catch (_) { return n.title || '这一篇'; } })(),
        c: '已发',
      }));
    }
    const film = d['today_film_state'];
    if (film && sameDay(film.at) && String(film.day || '') === (snap.today || '')) {
      out.note.logs = [{ t: hhmm(film.at), x: '录片 · ' + (film.st === 'ok' ? '录好了' : (film.why || '处理中')), c: film.st === 'ok' ? '完成' : '进行' }]
        .concat(out.note.logs).slice(0, 2);
    }

    /* 获客：队列里接下来跑什么 */
    const q = (d.drain_queue && typeof d.drain_queue === 'object') ? d.drain_queue : {};
    const qRow = (snap.rows || []).find((r) => r.q) || null;
    let plan = null;
    try {
      if (typeof drainQueuePlan === 'function' && typeof drainGetQueue === 'function' && typeof drainGetScanCfg === 'function') {
        const qq = await drainGetQueue();
        const sc = await drainGetScanCfg();
        plan = drainQueuePlan(sc, qq, Date.now(), null);
      }
    } catch (_) { plan = null; }
    const itemText = (it) => {
      if (!it) return '';
      if (it.acct) return '看主页 · ' + String(it.label || it.k || '');
      if (it.scenario === 'daily') return '日常浏览 · 刷首页';
      const short = (typeof DRAIN_TYPE_SHORT !== 'undefined' && DRAIN_TYPE_SHORT[it.scenario]) || '';
      return (short ? short + ' ' : '') + '「' + String(it.k || '') + '」'
        + (it.passLabel ? ' · ' + it.passLabel : '');
    };
    const qRows = [];
    if (plan) {
      (plan.todo || []).slice(0, 3).forEach((it) => qRows.push({ t: '现在', x: itemText(it), c: '待跑', cls: 'wait' }));
      if (qRows.length < 3) {
        (plan.waiting || []).slice(0, 3 - qRows.length).forEach((it) => {
          const tm = (typeof _drainQStamp === 'function') ? _drainQStamp(it.nextAt) : '';
          qRows.push({ t: tm || '待定', x: itemText(it), c: '待跑', cls: '' });
        });
      }
    }
    const block1 = (plan && Array.isArray(plan.blocked) && plan.blocked[0]) || null;
    const doneQ = (Array.isArray(q.done) ? q.done : []).filter((x) => x && sameDay(x.at))
      .sort((a, b) => num(b.at) - num(a.at));
    out.drain = {
      why: block1 ? String(block1.why || '卡住了，等你处理') : '',
      whyOn: block1 ? itemText(block1) : '',
      done: qRow ? num(qRow.qdone) : doneQ.length,
      left: qRow ? num(qRow.qleft) : (plan ? (plan.todo || []).length + (plan.waiting || []).length : 0),
      state: qRow ? String(qRow.qstate || '') : '',
      blockedN: plan ? (plan.blocked || []).length : 0,
      running: !!(qRow && qRow.qstate === 'running'),
      queue: qRows,
      logs: doneQ.slice(0, 2).map((x) => {
        const nm = String(x.label || x.k || '');
        const stat = [];
        if (num(x.commentN)) stat.push('评论 ' + num(x.commentN) + ' 条');
        if (num(x.foundN)) stat.push('收 ' + num(x.foundN) + ' 人');
        return { t: hhmm(x.at), x: nm + (stat.length ? ' · ' + stat.join(' · ') : ' · 跑完'), c: '完成' };
      }),
    };
    out.drain.pct = (out.drain.done + out.drain.left)
      ? Math.round(out.drain.done / (out.drain.done + out.drain.left) * 100) : 0;

    /* AI客服：通知回访 + 私信 */
    const convs = ((d.chat_follow_state || {}).conversations) || {};
    const pendNotif = Object.keys(convs).map((k) => Object.assign({ userId: k }, convs[k]))
      .filter((c) => c && c.needReply && c.pendingIncoming && !c.stale && !c.sold);
    const pros = await readProspects();
    const msgPending = pros.filter((p) => p && bucketOf(p) === 'msg' && !isOutbound(p) && !isClosed(p)
      && (p.lastFrom ? p.lastFrom !== 'me' : true));
    const aiDay = (d.ai_cs_daily || {})[isoDay()] || {};
    let replied = 0;
    Object.keys(aiDay).forEach((k) => { if (typeof aiDay[k] === 'number') replied += aiDay[k]; });
    const chatq = d.chat_follow_queue || {};
    const chatDone = (Array.isArray(chatq.done) ? chatq.done : []).filter((x) => x && sameDay(x.at))
      .sort((a, b) => num(b.at) - num(a.at));
    const leadQueue = [];
    if (d.prospect_scan_auto === true) {
      leadQueue.push({ t: '每 ' + (num(d.prospect_scan_interval_min) || 20) + ' 分', x: '看通知 / 私信', c: '自动', cls: 'auto' });
    }
    if (d.msg_watch_on === true) {
      leadQueue.push({ t: '每 ' + (num(d.msg_watch_tick) || 30) + ' 秒', x: '轻窥私信新消息', c: '自动', cls: 'auto' });
    }
    if (pendNotif.length) leadQueue.push({ t: '现在', x: '回通知 · 待回 ' + pendNotif.length + ' 位', c: '待你', cls: 'wait' });
    if (msgPending.length) leadQueue.push({ t: '现在', x: '回私信 · 待回 ' + msgPending.length + ' 位', c: '待你', cls: 'wait' });
    out.lead = {
      notif: pendNotif.length, msg: msgPending.length,
      wait: pendNotif.length + msgPending.length,
      replied: replied,
      pct: (replied + pendNotif.length) ? Math.round(replied / (replied + pendNotif.length) * 100) : 0,
      queue: leadQueue,
      logs: (() => {
        const rows = chatDone.map((x) => ({
          at: num(x.at), t: hhmm(x.at),
          x: '回 ' + String(x.userName || '对方') + (x.status === 'ok' ? ' · 成功' : (x.status === 'skip' ? ' · 跳过' : ' · 没回成')),
          c: x.status === 'ok' ? '成功' : '', cls: x.status === 'ok' ? '' : 'bad',
        }));
        /* 私信监听 / 自动触达也是执行器在干的活，它自己留了日志（msg_watch_log） */
        const MW = {
          hit: (e) => ({ x: '私信有新动静' + (num(e.unread) ? ' · 未读 ' + num(e.unread) : ''), c: '看到', cls: '' }),
          touch: (e) => ({ x: '自动触达发出 ' + num(e.sent) + ' 条' + (num(e.queued) ? ' · 排队 ' + num(e.queued) : ''), c: '已发', cls: '' }),
          on: (e) => ({ x: '私信监听开了 · 每 ' + num(e.sec) + ' 秒看一眼', c: '开启', cls: '' }),
          off: () => ({ x: '私信监听关了', c: '停止', cls: '' }),
          'no-page': () => ({ x: '监听页没开着，这一轮没看成', c: '没看', cls: 'bad' }),
          busy: () => ({ x: '监听页正在忙，这一轮让路', c: '让路', cls: '' }),
          cooling: () => ({ x: '刚回过，冷却中', c: '等一会', cls: '' }),
          'esc-fail': () => ({ x: '打开私信没成功', c: '失败', cls: 'bad' }),
        };
        (Array.isArray(d.msg_watch_log) ? d.msg_watch_log : []).forEach((e) => {
          if (!e || !sameDay(e.at)) return;
          const f = MW[e.ev];
          if (!f) return;
          const m = f(e);
          rows.push({ at: num(e.at), t: hhmm(e.at), x: m.x, c: m.c, cls: m.cls });
        });
        rows.sort((a, b) => b.at - a.at);
        return rows.slice(0, 2);
      })(),
      watchOn: d.msg_watch_on === true,
      tickSec: num(d.msg_watch_tick) || 0,
      run: !!(chatq.running && chatq.running.userId) ? {
        who: String(chatq.running.userName || '对方'),
        idx: num(chatq.running.idx) + 1,
        total: num(chatq.running.total),
      } : null,
    };
    /* 只催「本来绑了视频号、现在掉线/登错」的；没绑过的号不拿这条红块烦人 */
    const ch = sn && sn.bindings && sn.bindings.channels;
    const st = sn && sn.bindState && sn.bindState.channels;
    const chBound = !!(ch && (ch.displayId || ch.uid));
    if (chBound && st && (st.status === 'mismatch' || st.status === 'loggedout' || st.status === 'noperm')) {
      out.lead.needChPerm = true;
    }

    /* 顶栏在线状态 */
    if (sn && !sn.error) {
      cred = sn.cred || null;
      const st = sn.state || {};
      const okAt = num(sn.link && sn.link.okAt);
      out.top = {
        name: (sn.cred && sn.cred.account && sn.cred.account.name) || '',
        tier: st.tierLabel || st.tier || '',
        status: st.status,
        loginWait: !!st.loginWait,
        killed: st.status === 'killed',
        okAt: okAt,
        stale: !okAt || (Date.now() - okAt > 35000),
        activity: (sn.activity && sn.activity.text) || '',
      };
    } else {
      out.top = { stale: true, activity: '' };
    }
    return out;
  }

  /* ── 画 ── */
  function qHtml(rows, emptyText) {
    if (!rows || !rows.length) return '<div class="bn-empty">' + esc(emptyText || '这会儿没有排着的活') + '</div>';
    return '<ul class="bn-q">' + rows.map((r) => (
      '<li><span class="t">' + esc(r.t) + '</span>' +
      '<span class="x">' + esc(r.x) + '</span>' +
      '<span class="c ' + esc(r.cls || '') + '"' + (r.click ? ' data-bn-click="' + esc(r.click.k) + '|' + esc(r.click.id) + '|' + esc(r.click.p) + '"' : '') + '>' + esc(r.c) + '</span></li>'
    )).join('') + '</ul>';
  }
  function logHtml(rows) {
    if (!rows || !rows.length) return '<div class="bn-empty">最近还没有干完的活</div>';
    return '<ul class="bn-log">' + rows.map((r) => (
      '<li><span class="t">' + esc(r.t || '—') + '</span><span class="x">' + esc(r.x) + '</span><span class="c ' + esc(r.cls || '') + '">' + esc(r.c) + '</span></li>'
    )).join('') + '</ul>';
  }
  const STUCK_TXT = {
    long: '长文写好了，等你点发布', pending: '发布页停在等你点确认', verify: '发布页等你输验证码',
    noimg: '缺图，补齐后才发', nofilm: '缺片子，录完才发', login: '小红书掉登录了',
    perm: '要一次网页授权', fail: '这篇没发成', missed: '到点了没发出去', nostart: '派出去没回话',
  };
  function noteHoldHtml(stuck) {
    if (!stuck || !stuck.length) return '';
    const x = stuck[0];
    return '<div class="bn-hold"><div class="h">' + esc(STUCK_TXT[x.k] || '这篇卡住了') + '</div>' +
      '<div class="m">' + esc(noteTitle((renderCache && renderCache.notes) || [], x.id)) + ' · ' +
      esc(({ xhs: '小红书', douyin: '抖音', channels: '视频号' })[x.p] || x.p || '') + '</div>' +
      '<button data-bn-stuck="' + esc(x.k) + '|' + esc(x.id) + '|' + esc(x.p) + '">去处理</button>' +
      (stuck.length > 1 ? '<button class="ghost" data-bn-stuckmore="1">还有 ' + (stuck.length - 1) + ' 件</button>' : '') +
      '</div>';
  }

  let renderCache = null;

  function paint(s) {
    renderCache = s;
    const t = s.top || {};
    const alertN = (s.note.stuckN || 0) + (s.drain.blockedN || 0) + (s.lead.wait || 0);
    const html = [
      '<div class="bn-top">',
      '<span class="bn-brand">客满来 · 执行器</span>',
      t.name ? '<span class="bn-acct">' + esc(t.name) + '</span>' : '',
      t.tier ? '<span class="bn-tier">' + esc(t.tier) + '</span>' : '',
      '<span class="bn-spacer"></span>',
      '<span class="bn-link ' + (t.killed ? 'bad' : (t.stale || t.loginWait ? 'warn' : '')) + '"><i></i>' +
      esc(t.killed ? '被服务器熔断' : (t.loginWait ? '停手等登录' : (t.stale ? '正连服务器…' : ('与服务器同步 · ' + (t.okAt ? hhmm(t.okAt) : '刚刚'))))) +
      '</span>',
      '<button class="bn-refresh" id="bnRefresh">↻ 刷新</button>',
      '</div>',
      '<div class="bn-alert"' + (alertN ? '' : ' hidden') + '><span>⚠</span><span class="grow">' +
      esc(alertN ? ('有 ' + alertN + ' 件事等你：' +
        [s.note.stuckN ? '发笔记 ' + s.note.stuckN + ' 件' : '', s.drain.blockedN ? '获客 ' + s.drain.blockedN + ' 件' : '', s.lead.wait ? 'AI客服 ' + s.lead.wait + ' 条待回' : ''].filter(Boolean).join(' · '))
        : '') +
      '</span></div>',
      '<div class="bn-cols">',

      /* 发笔记 */
      '<section class="bn-col' + (s.note.run ? ' run' : '') + (s.note.stuckN ? ' attn' : '') + '" style="--mc:#0d9488;--mc-soft:#f0fdfa;--mc-bg:#f7fdfb;--mc-line:#ccece6;">',
      '<header><span class="ico">📝</span><h2>发笔记</h2><span class="bn-pill">' +
      esc(s.note.run ? '正在干活' : (s.note.stuckN ? '等你处理' : '待命')) + '</span></header>',
      '<div class="bn-body" id="bnnoteBody">',
      '<div class="bn-big"><b>' + s.note.total + '</b> 篇今天 <span class="dim">· 已发 ' + s.note.done + ' · 还剩 ' + s.note.left + '</span></div>',
      '<div class="bn-bar"><i style="width:' + s.note.pct + '%"></i></div>',
      '<div class="bn-sub">' + (s.note.total ? '到点自己发；缺图缺片会提前补。' : '今天没排笔记。') + '</div>',
      s.note.run ? ('<div class="bn-live"><div class="t">⏳ 正在发《' + esc(s.note.run.title) + '》· ' + esc(s.note.run.where) + '</div>' +
        '<div class="d">' + esc(s.note.run.step) + '</div>' +
        '<div class="bar"><i style="width:' + Math.max(4, s.note.run.pct) + '%"></i></div></div>') : '',
      noteHoldHtml(s.note.stuck),
      '<div class="bn-sec">准备干的活</div>',
      qHtml((s.note.queue || []).concat(s.note.tomorrow || []), '今天排的篇都发完了'),
      '<div class="bn-sec">最近</div>',
      logHtml(s.note.logs),
      '</div>',
      '<footer><span>要你处理 <span class="n' + (s.note.stuckN ? ' bad' : '') + '">' + s.note.stuckN + '</span> 件</span><span class="grow"></span>' +
      '<button class="go-web">去网页 →</button>' +
      (s.note.run ? '<button class="stop" id="bnStopNote">⏹ 停这一趟</button>' : '') +
      '</footer></section>',

      /* 获客 */
      '<section class="bn-col' + (s.drain.running ? ' run' : '') + (s.drain.blockedN ? ' attn' : '') + '" style="--mc:#c2410c;--mc-soft:#fff7ed;--mc-bg:#fffaf4;--mc-line:#fed7aa;">',
      '<header><span class="ico">🔥</span><h2>获客</h2><span class="bn-pill">' +
      esc(s.drain.running ? '正在干活' : (s.drain.blockedN ? '等你处理' : '待命')) + '</span></header>',
      '<div class="bn-body" id="bndrainBody">',
      '<div class="bn-big"><b>' + s.drain.done + '</b> 次已跑 <span class="dim">· 还剩 ' + s.drain.left + ' 次（' + esc(qWindow()) + '）</span></div>',
      '<div class="bn-bar"><i style="width:' + s.drain.pct + '%"></i></div>',
      '<div class="bn-sub">' + (s.drain.state === 'none' ? '今天没排到活——去网页队列里配词。' : '一轮一行，跑完接下一行。') + '</div>',
      s.drain.running ? '<div class="bn-live"><div class="t">⏳ 这一轮正在跑</div><div class="d">跑完一行接着下一行，不用人盯。</div></div>' : '',
      s.drain.why ? ('<div class="bn-hold"><div class="h">' + esc(s.drain.why) + '</div>' +
        '<div class="m">' + esc(s.drain.whyOn) + '</div><button data-bn-drainfix="1">去处理</button></div>') : '',
      '<div class="bn-sec">准备干的活</div>',
      qHtml(s.drain.queue, '这会儿没有到点的搜索'),
      '<div class="bn-sec">最近</div>',
      logHtml(s.drain.logs),
      '</div>',
      '<footer><span>要你处理 <span class="n' + (s.drain.blockedN ? ' bad' : '') + '">' + s.drain.blockedN + '</span> 件</span><span class="grow"></span>' +
      '<button class="go-web">去网页 →</button>' +
      (s.drain.running ? '<button class="stop" id="bnStopDrain">⏹ 停这一趟</button>' : '') +
      '</footer></section>',

      /* AI客服 */
      '<section class="bn-col' + (s.lead.run ? ' run' : '') + (s.lead.wait ? ' attn' : '') + '" style="--mc:#2563eb;--mc-soft:#eff6ff;--mc-bg:#f7faff;--mc-line:#bfdbfe;">',
      '<header><span class="ico">💬</span><h2>AI客服</h2><span class="bn-pill">' +
      esc(s.lead.wait ? '等你处理' : (s.lead.run ? '正在干活' : '待命')) + '</span></header>',
      '<div class="bn-body" id="bnleadBody">',
      '<div class="bn-big"><b>' + s.lead.wait + '</b> 条待回 <span class="dim">· 通知 ' + s.lead.notif + ' · 私信 ' + s.lead.msg + '</span></div>',
      '<div class="bn-bar"><i style="width:' + s.lead.pct + '%"></i></div>',
      '<div class="bn-sub">' + (s.lead.watchOn ? ('监听开着：每 ' + s.lead.tickSec + ' 秒看一眼私信。') : '监听没开，只按排的班扫。') + ' · 今天回了 ' + s.lead.replied + ' 条</div>',
      s.lead.run ? ('<div class="bn-live"><div class="t">⏳ 正在回 @' + esc(s.lead.run.who) + '</div>' +
        '<div class="d">第 ' + s.lead.run.idx + ' / ' + (s.lead.run.total || '?') + ' 位</div></div>') : '',
      '<div class="bn-sec">准备干的活</div>',
      qHtml(s.lead.queue, '没开自动看；去网页 AI客服 里配'),
      (s.lead.needChPerm ? '<div class="bn-hold"><div class="h">视频号还没给网页权限</div><div class="m">给了才能认号、帮着回视频号的私信。</div><button data-bn-chperm="1">去授权</button></div>' : ''),
      '<div class="bn-sec">最近</div>',
      logHtml(s.lead.logs),
      '</div>',
      '<footer><span>要你处理 <span class="n' + (s.lead.wait ? ' bad' : '') + '">' + s.lead.wait + '</span> 条</span><span class="grow"></span>' +
      '<button class="go-web">去网页 →</button></footer></section>',

      '</div>',
      '<div class="bn-foot"><span>三块各跑各的；排班、写稿、改配置都在网页上。</span><span class="grow"></span>' +
      '<span>' + esc(t.activity && t.activity !== '待命' ? ('现在：' + t.activity) : '') + '</span></div>',
      '<div class="bn-toast" id="bnToast"></div>',
    ].join('');
    const root = $('benchRoot');
    if (html !== lastHtml) {
      const scroll = {};
      ['note', 'drain', 'lead'].forEach((k) => {
        const b = root.querySelector('#bn' + k + 'Body');
        if (b) scroll[k] = b.scrollTop;
      });
      root.innerHTML = html;
      lastHtml = html;
      bind();
    }
  }

  function qWindow() {
    const c = renderCache && renderCache.qcfg;
    return (c && c.from && c.to) ? (c.from === c.to ? '全天' : c.from + '–' + c.to) : '09:00–18:00';
  }

  function bind() {
    const root = $('benchRoot');
    const fresh = $('bnRefresh');
    if (fresh) fresh.onclick = () => { lastHtml = ''; tick(true); };
    root.querySelectorAll('.go-web').forEach((b) => { b.onclick = openWeb; });
    const sn = $('bnStopNote');
    if (sn) sn.onclick = async () => {
      await chrome.storage.local.set({ np_pub_stop: { at: Date.now(), why: 'user' } });
      toast('好——当前这家做到收尾就停；这趟后面没轮到的都不跑了');
      tick(true);
    };
    const sd = $('bnStopDrain');
    if (sd) sd.onclick = async () => {
      await portSend('ex.stop', null, 6000);
      toast('好——这一轮做到收尾就停');
      tick(true);
    };
    root.querySelectorAll('[data-bn-stuck]').forEach((b) => {
      b.onclick = async () => {
        const [k, id, p] = String(b.getAttribute('data-bn-stuck') || '').split('|');
        if (k === 'pending' || k === 'verify' || k === 'login' || k === 'fail' || k === 'nostart') {
          try { await npBenchStuckDo(k, id, p); } catch (_) {}
          toast('去处理这一件了');
        } else {
          openWeb();
          toast(k === 'long' ? '长文机器发不了——去网页「笔记档案」点这篇的「🚀 发布」' : '去网页「笔记档案」把这一篇补齐');
        }
        tick(true);
      };
    });
    root.querySelectorAll('[data-bn-drainfix]').forEach((b) => {
      b.onclick = () => { openWeb(); toast('去网页「获客 · 队列」看这一行为什么没跑'); };
    });
    root.querySelectorAll('[data-bn-stuckmore]').forEach((b) => {
      b.onclick = () => { openWeb(); toast('其余几件去网页「发笔记 · 工作台」看'); };
    });
    root.querySelectorAll('[data-bn-chperm]').forEach((b) => {
      b.onclick = async () => {
        let ok = false;
        try { ok = await chrome.permissions.request({ origins: ['https://channels.weixin.qq.com/*'] }); } catch (_) { ok = false; }
        if (!ok) { toast('没允许——要打开视频号后台看一眼再点「允许」'); return; }
        toast('认号中：读一遍视频号…（没登录会把后台留着，扫完码再点一次）');
        const r = await portSend('ex.bind', { platform: 'channels' }, 90000);
        toast(r && r.ok ? '✓ 视频号已认上' : ((r && r.error) || '没认上视频号'));
        tick(true);
      };
    });
  }

  async function tick(force) {
    if (busy) return;
    busy = true;
    try {
      /* 首次进来先等获客那包文件到（队列计划要用它） */
      if (window.__wbLazy && !force && !tick._waited) {
        tick._waited = true;
        try { await window.__wbLazy.wait(); } catch (_) {}
      }
      const s = await collect();
      paint(s);
    } catch (e) {
      try { console.warn('[bench]', e); } catch (_) {}
    } finally { busy = false; }
  }

  function boot() {
    document.body.classList.add('bench');
    document.title = '客满来 · 执行器';
    let root = $('benchRoot');
    if (!root) {
      root = document.createElement('div');
      root.id = 'benchRoot';
      document.body.appendChild(root);
    }
    tick();
    setInterval(tick, 3000);
    try {
      chrome.storage.onChanged.addListener((chg, area) => {
        if (area !== 'local' || !chg) return;
        const keys = Object.keys(chg);
        if (keys.some((k) => k.indexOf('np_pub') === 0 || k === 'drain_queue' || k === 'ex.activity')) {
          setTimeout(() => tick(true), 150);
        }
      });
    } catch (_) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
