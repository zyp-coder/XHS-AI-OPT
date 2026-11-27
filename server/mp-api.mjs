/* 小程序薄接口（/api/mp/*）
 * 小程序不直接碰执行器，也不搬整套 /api/exec/orders——这里只回「看状态、发已备好的稿、开始/停止获客」要用的那一小撮。
 * 真正的派单仍然走 exec-channel 的 placeOrder，档位、暂停、认号、防连点这些闸一道不少。
 *
 * 登录：老板在网页面板生成 6 位一次性绑定码（10 分钟有效、只用一次）→ 小程序里输码 →
 * 服务器把微信 openid 绑到客户号，发一张 180 天的 Bearer 令牌。之后小程序每次带
 * Authorization: Bearer <token>，服务器只认令牌，不认 cookie。
 */
const MP_SESSION_DAYS = 180;
const MP_CODE_TTL_MS = 10 * 60 * 1000;
const MP_FAIL_MAX = 30;
const MP_FAIL_WIN_MS = 10 * 60 * 1000;
const PUB_ROUND = ['xhs', 'douyin', 'channels'];
const PLAT_LABEL = { xhs: '小红书', douyin: '抖音', channels: '视频号' };
const KIND_LABEL = {
  note_publish: '发笔记', acquire: '获客', daily_browse: '日常浏览', self_test: '自检',
  leads: 'AI 客服', relogin: '去登录', film: '出片', batch_send: '批量发送',
};

function cleanPlats(v, allow) {
  const arr = Array.isArray(v) ? v.map(String) : [];
  return arr.filter((p, i) => allow.indexOf(p) >= 0 && arr.indexOf(p) === i);
}

function isVideoForm(form) {
  const f = String(form || '');
  return f === '视频' || f === '案例成片' || f.indexOf('口播') >= 0 || f === '数字人';
}

function allowedPlats(form, multiPlatform) {
  const all = isVideoForm(form) ? ['xhs', 'douyin', 'channels'] : ['xhs', 'douyin'];
  const ok = multiPlatform === false ? ['xhs'] : all;
  return ok.filter((p) => PUB_ROUND.indexOf(p) >= 0);
}

function dayStart() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function noteTags(note) {
  return (Array.isArray(note && note.tags) ? note.tags : [])
    .map((t) => String(t || '').replace(/^#+/, '').replace(/[\s#]/g, '').trim())
    .filter(Boolean).slice(0, 8)
    .map((t) => '#' + t);
}

function noteStatus(note) {
  const s = String((note && note.status) || '');
  return ['草稿', '代发', '待发', '已发', '已归档'].indexOf(s) >= 0 ? s : '草稿';
}

export function createMpApi(ctx) {
  const {
    store, persist, json, resolveAccount, startSession, webEdition, quotaOf,
    bookBagFor, adminGate, adminAccountOf, clientIp, execCh,
  } = ctx;

  /* ── 绑定码 ── */
  function sweepCodes(now) {
    const codes = (store.mp_bind_codes = store.mp_bind_codes || {});
    for (const [code, r] of Object.entries(codes)) {
      const at = Number(r && r.createdAt) || 0;
      if ((r && r.usedAt) || !at || (now - at) > 24 * 60 * 60 * 1000) delete codes[code];
    }
  }

  function newCode() {
    const codes = (store.mp_bind_codes = store.mp_bind_codes || {});
    for (let i = 0; i < 20; i++) {
      const c = String(100000 + (Math.floor(Math.random() * 900000)));
      if (!codes[c]) return c;
    }
    return String(100000 + (Date.now() % 900000));
  }

  /* ── 绑定试错闸（按 IP；不跟网页登录共用，避免云函数出口 IP 把大家都锁住）── */
  function failRec(ip) {
    const f = (store.mp_bind_fails = store.mp_bind_fails || {});
    const r = f[ip];
    if (!r || (Date.now() - (r.firstAt || 0)) > MP_FAIL_WIN_MS) return null;
    return r;
  }
  function failBlocked(ip) {
    const r = failRec(ip);
    return !!r && Number(r.n) >= MP_FAIL_MAX;
  }
  function failAdd(ip) {
    const f = (store.mp_bind_fails = store.mp_bind_fails || {});
    const r = failRec(ip);
    if (r) r.n = Number(r.n) + 1;
    else f[ip] = { n: 1, firstAt: Date.now() };
    persist();
  }
  function failClear(ip) {
    if (store.mp_bind_fails && store.mp_bind_fails[ip]) { delete store.mp_bind_fails[ip]; persist(); }
  }

  function accountOut(acc) {
    const ed = webEdition(acc);
    const f = (ed && ed.features) || {};
    return {
      id: acc.id,
      name: acc.name || '',
      phoneTail: String(acc.phone || '').slice(-4),
      tier: ed.label || ed.tier || '',
      tierLabel: ed.tierLabel || '',
      features: {
        multiPlatform: !!f.multiPlatform,
        notePublish: !!f.notePublish,
        autoWater: !!f.autoWater,
      },
    };
  }

  function sessionFor(acc) {
    const token = startSession(acc.id, MP_SESSION_DAYS);
    const s = store.sessions[token];
    if (s) { s.mp = true; s.createdAt = Date.now(); }
    return token;
  }

  /* 换微信 / 重新绑：把这口账号以前发出去的小程序令牌全作废，旧手机立刻掉线 */
  function revokeMpSessions(accountId) {
    for (const [t, s] of Object.entries(store.sessions || {})) {
      if (s && s.accountId === accountId && s.mp) delete store.sessions[t];
    }
  }

  function bindingsOf(acc) {
    try { return execCh.api.bindingsOf(acc) || {}; } catch (_) { return {}; }
  }

  function pauseOf(acc) {
    let p = {};
    try { p = execCh.api.platformPauseOf(acc) || {}; } catch (_) {}
    return { xhs: !!p.xhs, douyin: !!p.douyin, channels: !!p.channels };
  }

  function cmdsOf(acc) {
    return Object.values(store.exec_cmds || {})
      .filter((c) => c && c.accountId === acc.id)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  function cmdOut(c) {
    return {
      id: c.id,
      kind: c.kind,
      kindLabel: KIND_LABEL[c.kind] || c.kind,
      state: c.state,
      ok: c.ok,
      title: String((c.params && c.params.note && c.params.note.title) || '').slice(0, 80),
      note: String(c.note || '').slice(0, 300),
      createdAt: c.createdAt || 0,
      sentAt: c.sentAt || 0,
      doneAt: c.doneAt || 0,
    };
  }

  function benchOut(b) {
    if (!b || typeof b !== 'object') return null;
    const s = (v, n) => String(v == null ? '' : v).slice(0, n);
    const run = (b.running && typeof b.running === 'object') ? {
      label: s(b.running.label, 80), k: s(b.running.k, 60),
      plat: b.running.plat === 'dy' ? 'douyin' : 'xhs',
    } : null;
    const plan = (b.plan && typeof b.plan === 'object') ? {
      label: s(b.plan.label, 80), total: Number(b.plan.total) || 0,
      done: !!b.plan.done, live: !!b.plan.live,
    } : null;
    return { at: Number(b.at) || 0, running: run, plan, lastStop: (b.lastStop && typeof b.lastStop === 'object')
      ? { label: s(b.lastStop.label, 80), why: s(b.lastStop.why, 100) } : null };
  }

  function countsOf(acc) {
    const bag = bookBagFor(acc.id) || {};
    const notes = Array.isArray(bag.np_notes) ? bag.np_notes : [];
    const files = bag.np_srv_files && typeof bag.np_srv_files === 'object' ? bag.np_srv_files : {};
    const live = notes.filter((n) => {
      const st = noteStatus(n);
      return st !== '已发' && st !== '已归档';
    });
    const ready = live.filter((n) => {
      const fs = Array.isArray(files[n.id]) ? files[n.id].filter((f) => f && f.id) : [];
      return fs.length > 0 && String(n.form || '') !== '长文';
    });
    const t0 = dayStart();
    const log = Array.isArray(bag.np_pub_log) ? bag.np_pub_log : [];
    const pubToday = new Set();
    for (const e of log) {
      if (!e || Number(e.at) < t0) continue;
      if (e.xhs && e.xhs.ok) pubToday.add(String(e.id || ''));
      if (e.douyin && e.douyin.ok) pubToday.add(String(e.id || ''));
      if (e.channels && e.channels.ok) pubToday.add(String(e.id || ''));
    }
    return {
      notes: live.length,
      ready: ready.length,
      pending: live.filter((n) => noteStatus(n) === '待发').length,
      pubToday: pubToday.size,
    };
  }

  function homeOut(acc) {
    const hand = execCh.api.findHandByAccount(acc.id);
    const online = execCh.api.online(hand);
    const cmds = cmdsOf(acc);
    const now = Date.now();
    const active = cmds.find((c) => (c.state === 'queued' || c.state === 'sent') && (now - (c.sentAt || c.createdAt || 0)) < 6 * 3600 * 1000) || null;
    const reports = (store.exec_reports && store.exec_reports[acc.id] || []).slice(-6).reverse()
      .map((r) => ({ text: String((r && r.text) || '').slice(0, 300), at: Number(r && r.at) || 0, t: String((r && r.t) || '') }));
    const bag = bookBagFor(acc.id) || {};
    const cfgPlats = (bag.drain_scan_cfg && bag.drain_scan_cfg.plats && typeof bag.drain_scan_cfg.plats === 'object')
      ? bag.drain_scan_cfg.plats : {};
    const acquirePlats = [];
    if (cfgPlats.xhs !== false) acquirePlats.push('xhs');
    if (cfgPlats.dy === true) acquirePlats.push('douyin');
    const q = quotaOf(acc) || {};
    return {
      ok: true,
      serverNow: now,
      account: accountOut(acc),
      hand: {
        paired: !!hand,
        online,
        lastSeen: hand ? (hand.lastSeen || 0) : 0,
        label: hand ? String(hand.label || '') : '',
        version: hand ? String(hand.version || '') : '',
      },
      busy: !!active,
      current: active ? cmdOut(active) : null,
      last: cmds[0] ? cmdOut(cmds[0]) : null,
      reports,
      bench: benchOut(store.exec_bench && store.exec_bench[acc.id]),
      pause: pauseOf(acc),
      bindings: Object.keys(bindingsOf(acc)).filter((p) => {
        const b = bindingsOf(acc)[p];
        return !!(b && (b.uid || b.displayId));
      }),
      acquirePlats,
      counts: countsOf(acc),
      quota: {
        used: Number(q.used) || 0,
        max: Number(q.max) || 0,
        unlimited: !!q.unlimited,
        text: q.text ? { used: Number(q.text.used) || 0, max: Number(q.text.max) || 0, mode: q.text.mode || '' } : null,
        image: q.image ? { used: Number(q.image.used) || 0, max: Number(q.image.max) || 0, left: Number(q.image.left) || 0 } : null,
      },
    };
  }

  function notesOut(acc) {
    const bag = bookBagFor(acc.id) || {};
    const notes = Array.isArray(bag.np_notes) ? bag.np_notes : [];
    const files = bag.np_srv_files && typeof bag.np_srv_files === 'object' ? bag.np_srv_files : {};
    const ed = webEdition(acc);
    const multi = !!((ed.features || {}).multiPlatform);
    const list = notes
      .filter((n) => n && n.id)
      .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0))
      .slice(0, 60)
      .map((n) => {
        const fs = Array.isArray(files[n.id]) ? files[n.id].filter((f) => f && f.id) : [];
        const st = noteStatus(n);
        const plats = allowedPlats(n.form, multi);
        return {
          id: n.id,
          title: String(n.title || '(无标题)').slice(0, 80),
          form: String(n.form || '图文'),
          status: st,
          planDate: String(n.planDate || ''),
          planTime: String(n.planTime || ''),
          fileCount: fs.length,
          coverId: fs.length ? fs[0].id : '',
          ready: st !== '已发' && st !== '已归档' && fs.length > 0 && String(n.form || '') !== '长文',
          platforms: plats,
        };
      });
    return { ok: true, account: accountOut(acc), notes: list };
  }

  async function publish(acc, body, res) {
    const noteId = String((body && body.noteId) || '');
    if (!noteId) return json(res, 200, { ok: false, error: '没选要发哪一篇' });
    const bag = bookBagFor(acc.id) || {};
    const note = (Array.isArray(bag.np_notes) ? bag.np_notes : []).find((n) => n && String(n.id) === noteId);
    if (!note) return json(res, 200, { ok: false, error: '这篇稿子不在这只账号里' });
    const st = noteStatus(note);
    if (st === '已发' || st === '已归档') return json(res, 200, { ok: false, error: `这篇已经是「${st}」了，不能再发` });
    if (String(note.form || '') === '长文') return json(res, 200, { ok: false, error: '长文要在电脑上发（小程序只发图文 / 视频）' });
    const files0 = Array.isArray(bag.np_srv_files && bag.np_srv_files[noteId])
      ? bag.np_srv_files[noteId].filter((f) => f && f.id) : [];
    if (!files0.length) return json(res, 200, { ok: false, error: '这篇还没图 / 视频——去电脑上补好素材再发' });

    const ed = webEdition(acc);
    const multi = !!((ed.features || {}).multiPlatform);
    const allowed = allowedPlats(note.form, multi);
    const want = cleanPlats(body && body.platforms, allowed);
    const asked = Array.isArray(body && body.platforms) ? body.platforms.map(String) : [];
    if (asked.length && !want.length) {
      return json(res, 200, { ok: false, error: `这篇发不了勾中的平台——现在能发：${allowed.map((p) => PLAT_LABEL[p]).join('、')}` });
    }
    const sel = want.length ? want : allowed.slice();
    if (!sel.length) return json(res, 200, { ok: false, error: '这一档没有能发的平台' });

    const tags = noteTags(note);
    const fallback = { title: note.title || '', body: note.draft || '', tags };
    const platforms = sel.map((p) => {
      const one = (note.pub && note.pub.adapted && note.pub.adapted[p]) || fallback;
      return { platform: p, adapted: tags.length ? Object.assign({}, one, { tags }) : one };
    });
    const params = {
      note: { id: note.id, form: note.form || '图文', title: note.title || '' },
      platform: platforms[0].platform,
      platforms,
      files: files0.map((f) => ({ blobId: f.id, name: f.name || '', mime: f.mime || '' })),
      manual: true,
    };
    const r = await execCh.api.placeOrder(acc, 'note_publish', params, 'web');
    if (!r.ok) return json(res, 200, r);
    return json(res, 200, { ok: true, cmdId: r.cmdId, delivered: !!r.delivered, ahead: r.ahead || 0, platforms: sel });
  }

  async function acquire(acc, body, res) {
    const want = cleanPlats(body && body.plats, ['xhs', 'douyin']);
    const params = { scope: 'all', pace: 'interval', manual: true, queueBehind: true, runQuota: 0 };
    if (want.length) params.plats = want;
    const r = await execCh.api.placeOrder(acc, 'acquire', params, 'web');
    if (!r.ok) return json(res, 200, r);
    return json(res, 200, { ok: true, cmdId: r.cmdId, delivered: !!r.delivered, ahead: r.ahead || 0, plats: want });
  }

  async function handle(path, body, req, res) {
    /* 老板侧：给某只客户号发一次性绑定码 */
    if (path === '/api/mp/admin/code') {
      if (!adminGate(req, res)) return true;
      const acc = adminAccountOf(body || {});
      if (!acc) return json(res, 404, { ok: false, error: '没找到这只客户号（传 accountId 或手机号）' });
      const now = Date.now();
      sweepCodes(now);
      const codes = (store.mp_bind_codes = store.mp_bind_codes || {});
      /* 同一只号只留最新一张未用的码，旧码作废 */
      for (const [c, r] of Object.entries(codes)) {
        if (r && r.accountId === acc.id && !r.usedAt) delete codes[c];
      }
      const code = newCode();
      const expiresAt = now + MP_CODE_TTL_MS;
      codes[code] = { accountId: acc.id, createdAt: now, expiresAt, usedAt: 0 };
      await persist();
      return json(res, 200, {
        ok: true, code, expiresAt, ttlSec: Math.floor(MP_CODE_TTL_MS / 1000),
        account: { id: acc.id, name: acc.name || '', phoneTail: String(acc.phone || '').slice(-4) },
        mpBound: !!(acc.mp && acc.mp.openid),
        mpBoundAt: (acc.mp && acc.mp.boundAt) || 0,
      });
    }

    /* 小程序侧：输码绑定 */
    if (path === '/api/mp/bind') {
      const ip = clientIp(req);
      if (failBlocked(ip)) return json(res, 429, { ok: false, error: '试错太多次了，过 10 分钟再试' });
      const code = String((body && body.code) || '').replace(/\D/g, '');
      const openid = String((body && body.openid) || '').trim();
      if (!/^\d{6}$/.test(code)) { failAdd(ip); return json(res, 200, { ok: false, code: 'bad-code', error: '绑定码是 6 位数字' }); }
      if (!openid) return json(res, 400, { ok: false, error: '缺微信身份（要从这个小程序里点绑定）' });
      const now = Date.now();
      sweepCodes(now);
      const rec = (store.mp_bind_codes || {})[code];
      if (!rec || rec.usedAt || Number(rec.expiresAt) < now) {
        failAdd(ip);
        return json(res, 200, { ok: false, code: 'bad-code', error: '绑定码不对或过期了——让老板重新发一张' });
      }
      const acc = store.accounts[rec.accountId];
      if (!acc) { failAdd(ip); return json(res, 200, { ok: false, code: 'bad-code', error: '这只客户号不在了' }); }
      const other = Object.values(store.accounts || {}).find((a) => a && a.id !== acc.id && a.mp && a.mp.openid === openid);
      if (other) {
        return json(res, 200, { ok: false, code: 'already-bound', error: `这个微信已经绑了「${other.name || '另一个客户号'}」——要换绑先找老板` });
      }
      acc.mp = {
        openid,
        boundAt: now,
        label: String((body && body.label) || '').slice(0, 40),
      };
      rec.usedAt = now;
      failClear(ip);
      revokeMpSessions(acc.id);
      const token = sessionFor(acc);
      await persist();
      return json(res, 200, { ok: true, token, expiresAt: (store.sessions[token] || {}).expiresAt || 0, account: accountOut(acc) });
    }

    /* 小程序侧：换手机 / 清缓存后，靠 openid 自动回来 */
    if (path === '/api/mp/login') {
      const openid = String((body && body.openid) || '').trim();
      if (!openid) return json(res, 400, { ok: false, error: '缺微信身份' });
      const acc = Object.values(store.accounts || {}).find((a) => a && a.mp && a.mp.openid === openid);
      if (!acc) return json(res, 200, { ok: false, code: 'need-bind', error: '这个微信还没绑客户号' });
      const token = sessionFor(acc);
      await persist();
      return json(res, 200, { ok: true, token, expiresAt: (store.sessions[token] || {}).expiresAt || 0, account: accountOut(acc) });
    }

    /* 以下都要令牌 */
    const acc = resolveAccount(req);
    if (!acc) return json(res, 401, { ok: false, code: 'need-login', error: '先绑定客户号' });

    if (path === '/api/mp/home') {
      return json(res, 200, homeOut(acc));
    }
    if (path === '/api/mp/notes') {
      return json(res, 200, notesOut(acc));
    }
    if (path === '/api/mp/publish') {
      if (req.method !== 'POST') return json(res, 405, { ok: false, error: '只收 POST' });
      return publish(acc, body || {}, res);
    }
    if (path === '/api/mp/acquire') {
      if (req.method !== 'POST') return json(res, 405, { ok: false, error: '只收 POST' });
      return acquire(acc, body || {}, res);
    }
    if (path === '/api/mp/stop') {
      if (req.method !== 'POST') return json(res, 405, { ok: false, error: '只收 POST' });
      /* 停这一趟复用执行器通道那一口（Bearer 令牌在 sessionToken 里已认） */
      return execCh.handle('/api/exec/stop', {}, req, res);
    }
    return json(res, 404, { ok: false, error: '没有这个接口：' + path });
  }

  return { handle };
}
