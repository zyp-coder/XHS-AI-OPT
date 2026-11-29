/* 小程序薄接口（/api/mp/*）
 * 小程序不直接碰执行器，也不搬整套 /api/exec/orders——这里只回「看状态、发已备好的稿、开始/停止获客」要用的那一小撮。
 * 真正的派单仍然走 exec-channel 的 placeOrder，档位、暂停、认号、防连点这些闸一道不少。
 *
 * 登录：老板在网页面板生成 6 位一次性绑定码（10 分钟有效、只用一次）→ 小程序里输码 →
 * 服务器把微信 openid 绑到客户号，发一张 180 天的 Bearer 令牌。之后小程序每次带
 * Authorization: Bearer <token>，服务器只认令牌，不认 cookie。
 *
 * 88 版那条通道：客户面前没有「带颜色 / 不带颜色」的开关，走哪套口径由账号定，
 *   判据、限量、开通/关停全在 mp88.mjs 那一处，这里只负责把它读给小程序看。
 * 「带颜色」出稿走 /api/mp/draft：这里只记 88 那本账，稿子本身仍然叫 dev-server 的
 *   genCaseScript + genCasePubInfo 去写（写稿口径全系统一处，小程序不另起一套）。
 * 认段走 /api/mp/frames + /api/mp/job：手机端把视频抽成几十张画面分几批递上来，
 *   服务器在后台叫 visionSegments 认（看图 Key 只在这台机器上），小程序每两三秒问一次好了没。
 *   帧只活在内存里，半小时没动就丢——这东西不进账本，重启丢了让客户重导一遍就行。
 */
import { toneOf, describe88, grant88, revoke88, takeDraft, giveDraftBack, quota88, is88Lane, visionState, visionTake, visionDayText, MP88 } from './mp88.mjs';
const MP_SESSION_DAYS = 180;
const MP_CODE_TTL_MS = 10 * 60 * 1000;
const MP_FAIL_MAX = 30;
const MP_FAIL_WIN_MS = 10 * 60 * 1000;
const PUB_ROUND = ['xhs', 'douyin', 'channels'];
const MP_JOB_TTL_MS = 30 * 60 * 1000;
export const MP_JOB_MAX_FRAMES = 48;
const MP_JOB_MAX_IMG = 400 * 1024;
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

/* 小程序递上来的切段：字段和形状跟 dev-server 的 genCaseScript 对齐，这里只做尺寸收口 */
function normSegs(v) {
  return (Array.isArray(v) ? v : []).map((s) => ({
    cat: String((s && s.cat) || '').slice(0, 12),
    catName: String((s && s.catName) || '').slice(0, 16),
    name: String((s && s.name) || '').slice(0, 40),
    desc: String((s && s.desc) || '').slice(0, 160),
    tags: (Array.isArray(s && s.tags) ? s.tags : []).map((x) => String(x || '').trim()).filter(Boolean).slice(0, 4),
    secs: Math.max(1, Math.min(60, Number(s && s.secs) || 0)),
  })).filter((s) => s.name || s.desc).slice(0, 30);
}

export function createMpApi(ctx) {
  const {
    store, persist, json, resolveAccount, startSession, webEdition, quotaOf,
    bookBagFor, adminGate, adminAccountOf, clientIp, execCh, runAction,
    visionAs, visionCats,
  } = ctx;

  /* 认段这一趟：帧只在内存里攒，不进账本（几十张 base64 写进 data.json 会把账本撑爆） */
  const jobs = new Map();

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
    const tone = toneOf(acc, store.tier_table);
    return {
      id: acc.id,
      name: acc.name || '',
      phoneTail: String(acc.phone || '').slice(-4),
      tier: ed.label || ed.tier || '',
      tierLabel: ed.tierLabel || '',
      tone: tone.tone,
      toneSrc: tone.src,
      mp88: describe88(acc, store.tier_table),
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

  function jobOut(j) {
    return {
      ok: true, job: j.id, state: j.state, got: j.frames.length,
      segs: j.state === 'ready' ? j.segs : [],
      error: j.state === 'fail' ? j.error : '', partial: !!j.partial,
    };
  }

  /* 后台认段：这一趟不占出稿额度（额度只在出稿那一步记），但要看两本账——
       ① 88 通道自己那本每日看图流水（store.mp88_vision，上限在 mp88.mjs，后台可改）：到顶就拦在这，一次模型都不打；
       ② 全站每天那道 AI 总预算：还是由 visionSegments 那边判，回什么话就原样带给客户，不闷着。
     主系统号不吃①这本账，跟以前一样只受总预算管。 */
  function jobTag(acc, j) {
    j.state = 'tag';
    j.at = Date.now();
    if (is88Lane(acc, store.tier_table)) {
      const v = visionTake(store);
      if (!v.ok) {
        j.state = 'fail';
        j.error = visionDayText(v);
        j.at = Date.now();
        console.log(`[mp88] 认段挡下：今天 ${v.used}/${v.cap} 条已到上限（账号 ${acc.id}）`);
        return;
      }
      persist();
    }
    Promise.resolve().then(async () => {
      let cats = [];
      try { cats = (visionCats && visionCats()) || []; } catch (_) { cats = []; }
      const r = await visionAs(acc, 'npVisionSegments', { frames: j.frames, dur: j.dur, tagPool: cats });
      j.at = Date.now();
      if (!r || !r.ok) { j.state = 'fail'; j.error = (r && r.error) || '这一条没认出段来'; return; }
      j.state = 'ready';
      j.partial = !!r.partial;
      j.segs = (Array.isArray(r.segments) ? r.segments : []).slice(0, 40).map((s, i) => {
        const a = Math.round(Number(s && s.a) * 10) / 10;
        const b = Math.round(Number(s && s.b) * 10) / 10;
        return {
          a, b,
          secs: Math.max(1, Math.round(b - a)),
          cat: String((s && s.mcat) || ''),
          catName: String(((s && s.tags) || [])[0] || ''),
          name: String((s && s.name) || ('第 ' + (i + 1) + ' 段')).slice(0, 24),
          desc: String((s && s.desc) || '').slice(0, 80),
          tags: (Array.isArray(s && s.btags) ? s.btags : []).slice(0, 4).map(String),
        };
      });
    }).catch((e) => { j.state = 'fail'; j.error = String((e && e.message) || e); j.at = Date.now(); });
  }

  function framesUp(acc, body, res) {
    const t = toneOf(acc, store.tier_table);
    if (t.tone !== 'hot') {
      return json(res, 200, {
        ok: false, code: 'no-tone', lane: 'plain',
        error: '认段这条得先开通（88 元）才给用——没开通就自己挑几段，按通用写法出稿',
      });
    }
    const now = Date.now();
    for (const [id, old] of jobs) { if (now - (old.at || 0) > MP_JOB_TTL_MS) jobs.delete(id); }
    const id = String((body && body.job) || '').replace(/[^\w-]/g, '').slice(0, 40);
    if (!id) return json(res, 200, { ok: false, error: '没给这一趟的号' });
    let j = jobs.get(id);
    if (j && j.accountId !== acc.id) return json(res, 200, { ok: false, error: '这一趟不是你的' });
    if (!j) {
      j = { id, accountId: acc.id, frames: [], dur: 0, state: 'upload', segs: [], error: '', partial: false, at: now };
      jobs.set(id, j);
    }
    if (j.state !== 'upload') { j.at = now; return json(res, 200, jobOut(j)); }
    const incoming = Array.isArray(body && body.frames) ? body.frames : [];
    for (const f of incoming) {
      const img = String((f && f.img) || '');
      const ts = Number(f && f.t);
      if (!/^data:image\//.test(img) || img.length > MP_JOB_MAX_IMG || !isFinite(ts) || ts < 0) continue;
      if (j.frames.some((x) => Math.abs(x.t - ts) < 0.05)) continue;
      j.frames.push({ t: Math.round(ts * 100) / 100, img });
      if (j.frames.length >= MP_JOB_MAX_FRAMES) break;
    }
    j.frames.sort((a, b) => a.t - b.t);
    if (body && body.dur) j.dur = Math.max(0, Math.min(600, Number(body.dur) || 0));
    j.at = now;
    if (!body || !body.final) return json(res, 200, jobOut(j));
    if (!(j.dur > 0.5)) { j.state = 'fail'; j.error = '读不出这条视频有多长——重导一次试试'; return json(res, 200, jobOut(j)); }
    if (j.frames.length < 2) {
      j.state = 'fail';
      j.error = '只抽到 ' + j.frames.length + ' 张画面，认不了段——这台手机可能解不动这个格式';
      return json(res, 200, jobOut(j));
    }
    jobTag(acc, j);
    return json(res, 200, jobOut(j));
  }

  function jobPoll(acc, body, res) {
    const now = Date.now();
    for (const [id, old] of jobs) { if (now - (old.at || 0) > MP_JOB_TTL_MS) jobs.delete(id); }
    const id = String((body && body.job) || '').replace(/[^\w-]/g, '').slice(0, 40);
    const j = id ? jobs.get(id) : null;
    if (!j || j.accountId !== acc.id) return json(res, 200, { ok: false, code: 'gone', error: '这一趟没了——重新导一次视频' });
    j.at = now;
    return json(res, 200, jobOut(j));
  }

  /* 「带颜色」出稿：88 版和主系统号都进这一条。稿子本身仍由 dev-server 那两处现成的写手出
     （genCaseScript 出正文三块＋口播，genCasePubInfo 出标题＋话题），这里只记账、拼文案，不再写一套口径。
     账在出稿前记，写砸了退回去——客户不该为一次失败白吃一篇额度。 */
  async function draft(acc, body, req, res) {
    const segs = normSegs(body && body.segs);
    if (!segs.length) return json(res, 200, { ok: false, error: '一段素材都没有——先把视频导进来切几段' });
    const t = takeDraft(acc, store.tier_table);
    if (!t.ok) {
      return json(res, 200, {
        ok: false, code: t.code, lane: t.code === 'no-tone' ? 'plain' : 'server',
        error: t.error, quota: t.code === 'quota' ? t.quota : quota88(acc),
      });
    }
    const colName = String((body && body.colName) || '').trim().slice(0, 40) || '这次的素材';
    const r = await runAction('genCaseScript', {
      data: {
        segments: segs, colName, mode: String((body && body.mode) || ''),
        recentTexts: (Array.isArray(body && body.recentTexts) ? body.recentTexts : []).slice(0, 3),
      },
    }, req);
    if (!r || !r.ok) {
      giveDraftBack(acc);
      return json(res, 200, Object.assign({}, r, { quota: quota88(acc) }));
    }
    const text = String(r.body || [r.intro, r.content, r.door].filter(Boolean).join('\n\n')).trim();
    const p = await runAction('genCasePubInfo', { data: { body: text, segs } }, req);
    const tags = (p && p.ok && Array.isArray(p.tags) ? p.tags : []).map((x) => String(x).replace(/^#+/, '').trim()).filter(Boolean);
    const titles = (p && p.ok && Array.isArray(p.titles) ? p.titles : []).filter(Boolean);
    return json(res, 200, {
      ok: true, lane: 'server', src: t.src, quota: t.unlimited ? { unlimited: true } : quota88(acc),
      title: titles[0] || String(r.title || ''), titles, tags,
      intro: String(r.intro || ''), content: String(r.content || ''), door: String(r.door || ''), doorSay: String(r.doorSay || ''),
      text: text + (tags.length ? '\n\n' + tags.map((x) => '#' + x).join(' ') : ''),
      script: Array.isArray(r.lines) ? r.lines : [],
    });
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

    /* 老板侧：给某只号开 / 关 88 通道（88 不进价目表，所以只能从这台机器上开关）；
       act:'vision-cap' 改的是 88 通道每天认段的上限——那是全通道一本账，不挂在某只号上。 */
    if (path === '/api/mp/admin/mp88') {
      if (!adminGate(req, res)) return true;
      const wantAct = String((body && body.act) || 'show');
      if (wantAct === 'vision-cap') {
        const n = Math.floor(Number(body && body.n) || 0);
        if (!(n >= 1 && n <= 100000)) return json(res, 200, { ok: false, error: '上限要给一个 1~100000 的数' });
        visionState(store);
        store.mp88_vision.cap = n;
        await persist();
        return json(res, 200, { ok: true, act: 'vision-cap', vision: visionState(store) });
      }
      const acc = adminAccountOf(body || {});
      if (!acc) return json(res, 404, { ok: false, error: '没找到这只客户号（传 accountId 或手机号）' });
      const act = wantAct;
      if (act === 'grant') grant88(acc, (body && body.days) || MP88.days);
      else if (act === 'revoke') revoke88(acc);
      else if (act !== 'show') return json(res, 200, { ok: false, error: 'act 只认 show / grant / revoke / vision-cap' });
      if (act !== 'show') await persist();
      return json(res, 200, {
        ok: true, act,
        account: { id: acc.id, name: acc.name || '', phoneTail: String(acc.phone || '').slice(-4) },
        tone: toneOf(acc, store.tier_table),
        mp88: describe88(acc, store.tier_table),
        until: Number(acc.mp88 && acc.mp88.until) || 0,
        vision: visionState(store),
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
    if (path === '/api/mp/draft') {
      if (req.method !== 'POST') return json(res, 405, { ok: false, error: '只收 POST' });
      return draft(acc, body || {}, req, res);
    }
    if (path === '/api/mp/frames') {
      if (req.method !== 'POST') return json(res, 405, { ok: false, error: '只收 POST' });
      return framesUp(acc, body || {}, res);
    }
    if (path === '/api/mp/job') {
      if (req.method !== 'POST') return json(res, 405, { ok: false, error: '只收 POST' });
      return jobPoll(acc, body || {}, res);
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
