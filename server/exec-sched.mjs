/* 服务器 · 排期到点自动下单（v10 · 2026-10-14 · §8.2 #6 收尾）
 *
 * 一句话：以前是「网页手点才下单」；这个模块让服务器自己看表——发布队列到点 / 队列整条
 * 每周自动跑 / 日常浏览每天自动跑——到点把单派给在线执行器，走的是与手点同一条
 * placeOrder / 回执 / 流水链（碰平台的活依旧只在客户浏览器里跑，服务器只递纸条）。
 *
 * 口径与执行器内核**同源镜像**（不是新发明的规矩）：
 *   发布队列到点 ── 镜像 extension/background.js 的 _npPubBgRows/_npPubBgSlotDay/_npPubBgDueAt
 *                   （队列表位子 × 时间表；没定时间＝12:00；过去的日子不滚出来）
 *   每周自动跑  ── 镜像 background.js 的 _queueAutoOn（enabled + 星期 + 时段；起==止＝全天）
 *   每天自动跑  ── 镜像 extension/lib/daily-browse.js 的 autorunOn（开关 + 时段；起==止＝全天）
 *
 * 硬规矩（2026-11-06 单脑搬家，别在这放松）：
 *   · **什么时候能跑全在公网**（server/exec-guard.mjs）：静默期、起床延迟、
 *     发笔记前后缓冲（每日动作额度 2026-11-09 已全删）。执行器那边只有计数器，不再回「我不干」；
 *   · 获客改成**分段派单**：一段＝队列里的一行（词 × 玩法 × 平台），一段跑完随机歇 3~10 分钟再派下一段；
 *   · 熔断中不派（对账照做——早派出去的单回执得收）；
 *   · 档位不足 / 没挂线由 placeOrder 拦（这里只管"到没到点、该不该派"）；
 *   · 同一只账号同一时刻只推进一条单（有在飞的就先排队，回执到了再派下一条）。
 *
 * 账（挂账本根上，META 层）：store.exec_sched
 *   np[accId][`${lineKey}|${dateStr}`] = { state:'sent'|'retry'|'done'|'nofile'|'prep', attempts, at, cmdId, why }
 *   guard[accId] = { d, wakeMin, wave, used{}, postUntil, segs, lastSegAt, lastSegDoneAt, segGapMs, dailyN, dailyAt }
 *   发布行试够了（3 次）或已成定论＝done（当天不再动）；retry＝等 5 分钟再来；nofile＝缺料（补齐即接着发）。
 */
import { featuresFor } from './tier.mjs';
import { createExecGuard } from './exec-guard.mjs';

const TICK_MS = 60000;            // 每 60 秒看一次表
const QUIET_FROM = 21, QUIET_TO = 9;   // 静默期（服务器本地钟）：21:00–09:00 不派单
const NP_TRIES = 3;               // 发布行一天最多自动试几回（镜像内核 NP_PUB_BG_MAX_TRIES）
const NP_RETRY_MIN = 5;           // 试败了隔几分钟再来（镜像 NP_PUB_BG_RETRY_MIN）
const SEG_GAP_LO_MIN = 3;         // 分段派单：一段跑完随机歇 3~10 分钟再派下一段（2026-11-09 老板定）
const SEG_GAP_HI_MIN = 10;
const STALE_MS = 6 * 3600000;     // 派出去 6 小时没回执 ＝ 当没派成（机器关了/崩了）
const PRUNE_DAYS = 14;            // 排期账保留天数（镜像 np_pub_ran 的 14 天）

const stamp = () => new Date().toISOString().replace('T', ' ').slice(11, 19);
/* 两段之间的停留：每段抽一次 3~10 分钟，抽完记在 guard 账上（重启也不变） */
const drawSegGap = () => Math.round((SEG_GAP_LO_MIN + Math.random() * (SEG_GAP_HI_MIN - SEG_GAP_LO_MIN)) * 60000);
const pad2 = (n) => String(n).padStart(2, '0');
const dateStr = (d) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const clone = (v) => JSON.parse(JSON.stringify(v));

/* ── 时段口径（镜像 extension/lib/daily-browse.js 的 inWindow/_hm）── */
function toMin(s) {
  const m = String(s || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  return (parseInt(m[1], 10) % 24) * 60 + Math.min(59, parseInt(m[2], 10));
}
/* 现在在不在 [from,to) 里；支持跨零点（20:00–01:00）；非法/起止相同 → 不在 */
function inClock(from, to, nowMs) {
  const x = toMin(from), y = toMin(to);
  if (x == null || y == null || x === y) return false;
  const d = new Date(nowMs || Date.now());
  const cur = d.getHours() * 60 + d.getMinutes();
  if (x < y) return cur >= x && cur < y;
  return cur >= x || cur < y;   // 跨零点
}
/* 「每周自动跑」没写过＝默认开（2026-11-19 老板定：队列排好自己起，不用人点开始）；明确关过的照旧关。
   时段默认每天 09:00–18:00，跟面板归一化、执行器那边同一口径 */
function qaOf(bag) {
  const raw = bag && bag.drain_scan_cfg && bag.drain_scan_cfg.queueAuto;
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    /* 有对象但没带 enabled（老配置、或别处只写了时段）＝跟面板归一化一样算开，别两边口径打架 */
    return raw.enabled === undefined ? Object.assign({}, raw, { enabled: true }) : raw;
  }
  return { enabled: true, days: [], from: '09:00', to: '18:00' };
}
/* 队列整条「每周自动跑」（镜像 background.js _queueAutoOn：enabled + 星期 + 时段；起==止＝全天） */
function qWinOn(qAuto, nowMs) {
  const a = (qAuto && typeof qAuto === 'object') ? qAuto : {};
  if (!a.enabled) return false;
  const d = new Date(nowMs || Date.now());
  const days = Array.isArray(a.days) ? a.days.map(Number) : [];
  if (days.length && days.indexOf(d.getDay()) < 0) return false;
  const from = String(a.from || '').trim(), to = String(a.to || '').trim();
  if (!/^\d{1,2}:\d{2}$/.test(from) || !/^\d{1,2}:\d{2}$/.test(to)) return false;
  if (from === to) return true;
  return inClock(from, to, nowMs);
}
/* 日常浏览「每天自动跑」（镜像 lib/daily-browse.js autorunOn：开关 + 时段；起==止＝全天） */
function dbWinOn(cfgIn, nowMs) {
  const cfg = (cfgIn && typeof cfgIn === 'object') ? cfgIn : {};
  const a = (cfg.autorun && typeof cfg.autorun === 'object') ? cfg.autorun : {};
  if (!cfg.enabled || !a.enabled) return false;
  const from = String(a.from || ''), to = String(a.to || '');
  if (from && from === to) return true;
  return inClock(from, to, nowMs);
}
/* 静默期（服务器本地钟 21:00–09:00）——产品硬规矩，排期不绕 */
function inQuiet(nowMs) {
  const h = new Date(nowMs || Date.now()).getHours();
  return h >= QUIET_FROM || h < QUIET_TO;
}
/* 这份队列配置派给哪几个平台（配置里叫 dy，服务器这边叫 douyin）：老配置没写＝只投小红书 */
function platsOfCfg(cfgIn) {
  const cfg = (cfgIn && typeof cfgIn === 'object') ? cfgIn : {};
  const p = (cfg.plats && typeof cfg.plats === 'object') ? cfg.plats : {};
  const out = [];
  if (p.xhs !== false) out.push('xhs');
  if (p.dy === true) out.push('douyin');
  return out;
}

/* ── 到点口径（镜像 background.js _npPubBgDueAt/_npPubBgRows）── */
function dueAt(day, hhmm) {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
  const hh = m ? Math.min(23, Number(m[1])) : 12;   // 没定＝12:00（与 popup 展示同口径）
  const mm = m ? Math.min(59, Number(m[2])) : 0;
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hh, mm, 0, 0).getTime();
}
/* 到点的发布行（2026-10-29 发笔记重排）：从「笔记规划」来——篇上的 planDate / planTime；
   行键＝plan|篇id；没排日期 / 已发 / 已归档的不出现（队列整套撤了，镜像内核 _npPubBgRows）。 */
function npRows(bag, now) {
  const list = Array.isArray(bag.np_notes) ? bag.np_notes : [];
  const rows = [];
  for (const n of list) {
    if (!n || n.id == null) continue;
    const ds = String(n.planDate || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ds)) continue;
    const st = npStatus(n);
    if (st === '已发' || st === '已归档') continue;
    const day = new Date(ds + 'T00:00:00');
    if (isNaN(day.getTime())) continue;
    const slotKey = 'plan';
    rows.push({ slotKey, id: String(n.id), lineKey: slotKey + '|' + String(n.id), dueAt: dueAt(day, String(n.planTime || '')), dateStr: ds });
  }
  return rows;
}
/* 篇的状态（镜像背景 _npPubBgStatus）：认不得的按「草稿」——只推进「代发/待发」 */
function npStatus(note) {
  const s = String((note && note.status) || '');
  return ['草稿', '代发', '待发', '已发', '已归档'].indexOf(s) >= 0 ? s : '草稿';
}
/* 这轮接进开关/并行的三家（视频号 2026-10-25 放开）；按篇的形式再筛一遍 */
const PUB_ROUND = ['xhs', 'douyin', 'channels'];
function npPubIsVideoForm(form) {
  const f = String(form || '');
  return f === '视频' || f === '案例成片' || f.indexOf('口播') >= 0 || f === '数字人';
}
/* 全平台闸（2026-10-29）：抖音/视频号只在「全平台」档开；没开就按只做小红书算 */
function platsAllowedFor(acc, store) {
  return featuresFor(acc, store && store.tier_table).features.multiPlatform;
}
function npPubPlatsFor(form, multiPlatform) {
  const all = npPubIsVideoForm(form) ? ['xhs', 'douyin', 'channels'] : ['xhs', 'douyin'];
  const ok = multiPlatform === false ? ['xhs'] : all;
  return ok.filter((p) => PUB_ROUND.indexOf(p) >= 0);
}

export function createExecSched(ctx) {
  const { store, persist, bookBagFor, placeOrder, report, online, sweepStale, platformPauseOf } = ctx;
  const guard = createExecGuard({ store });

  function ensure() {
    store.exec_sched = store.exec_sched || {};
    store.exec_sched.np = store.exec_sched.np || {};
    store.exec_sched.auto = store.exec_sched.auto || {};
    guard.ensure();
  }

  /* 这只账号有没有"在飞"的单（排队中/已送达没回执；超 6 小时当没派成，不算数） */
  function activeCmdOf(accountId, now) {
    return Object.values(store.exec_cmds || {}).find((c) =>
      c.accountId === accountId && (c.state === 'queued' || c.state === 'sent')
      && (now - (c.sentAt || c.createdAt || 0)) < STALE_MS) || null;
  }

  /* 下一条要发的笔记到点时刻（发布前 15 分钟要留空给发布） */
  function nextNoteDue(bag, now) {
    let min = 0;
    for (const r of npRows(bag, new Date(now))) {
      if (r.dueAt <= now) continue;
      if (!min || r.dueAt < min) min = r.dueAt;
    }
    return min;
  }

  /* 执行器每段回执带着它那本计数（实际干了的数）：搬进公网这本账，单调不回退。
     也认「这一轮是日常浏览」。返回 true＝账动过（要落盘）。 */
  function syncGuard(acc, now) {
    const g = guard.rec(acc.id, now);
    const done = Object.values(store.exec_cmds || {})
      .filter((c) => c.accountId === acc.id && c.kind === 'acquire' && c.doneAt && c.doneAt > (g.syncedAt || 0))
      .sort((a, b) => a.doneAt - b.doneAt);
    if (!done.length) return false;
    let dirty = false;
    for (const c of done) {
      let d = null;
      try { d = JSON.parse(String(c.detail || '')); } catch (_) { d = null; }
      if (d && d.guard) { if (guard.syncUsed(acc.id, d.guard, now)) dirty = true; }
      if (d && d.seg === 'daily') { guard.markDaily(acc.id, c.doneAt); dirty = true; }
      /* 这一段真跑完了（回执到了）→ 下一次派单从完成时刻起再歇那段随机时间 */
      guard.markSegDone(acc.id, c.doneAt);
    }
    g.syncedAt = done[done.length - 1].doneAt;
    return true;
  }

  /* ── 回执对账（熔断/静默期也照做——早派出去的单回执得收）：把 sent 落成 done/retry ──
     attempts＝真派出去几次；试败只标 retry（等 5 分钟再来），到帽才 done。 */
  function reconcile(acc, now, did) {
    const led = (store.exec_sched.np[acc.id] = store.exec_sched.np[acc.id] || {});
    let dirty = false;
    for (const k of Object.keys(led)) {
      const e = led[k];
      if (!e || e.state !== 'sent' || !e.cmdId) continue;
      const cmd = store.exec_cmds[e.cmdId];
      if (!cmd) { led[k] = { state: (e.attempts || 1) >= NP_TRIES ? 'done' : 'retry', attempts: e.attempts || 1, at: now, why: '单子找不到了' }; dirty = true; continue; }
      if (cmd.state === 'queued' || cmd.state === 'sent') {
        if ((now - (cmd.sentAt || cmd.createdAt || 0)) >= STALE_MS) {
          led[k] = { state: (e.attempts || 1) >= NP_TRIES ? 'done' : 'retry', attempts: e.attempts || 1, at: now, why: '派出去 6 小时没回执' };
          dirty = true;
        }
        continue;   // 还在飞：等它
      }
      const note = String(cmd.note || '');
      let next;
      if (cmd.state === 'done') {
        next = { state: 'done', attempts: e.attempts, at: now, why: note || '已回执' };
        /* 真发出去了 → 公网记一笔「发笔记」并起 15 分钟全停（发布后缓冲） */
        if (cmd.kind === 'note_publish' && cmd.ok && !/备好停在发布按钮前/.test(note)) {
          guard.notePublished(acc.id, now);
          dirty = true;
        }
      } else if (/备好停在发布按钮前/.test(note)) {
        next = { state: 'done', attempts: e.attempts, at: now, why: '备好停在发布按钮前（等人点）' };   // hold 档：交到手了，当天不再动
      } else if (/顺延|静默|单休|起床|账号安全|🛡/.test(note)) {
        next = { state: 'done', attempts: e.attempts, at: now, why: '被账号安全的闸挡住（顺延）' };      // 🛡 不绕墙，今天不再试
      } else if (/作废/.test(note)) {
        /* 换机 / 解绑 / 超时（exec-channel 的 failInFlight / sweepStale 标的）——旧机器可能已经
           把这一步发出去了，只是回执没回来。**不自动重发**（防重复发到平台）：当天记 done，
           要发请手动再点一次。 */
        next = { state: 'done', attempts: e.attempts, at: now, why: '这单作废了（换机/解绑/超时）——不自动重发' };
      } else if (cmd.state === 'failed') {
        next = ((e.attempts || 1) >= NP_TRIES)
          ? { state: 'done', attempts: e.attempts, at: now, why: '试够了：' + note }
          : { state: 'retry', attempts: e.attempts, at: now, why: note };
      }
      if (next) { led[k] = next; dirty = true; did.push(`[${acc.name}] 发布回执：${next.state}${next.why ? '（' + next.why + '）' : ''}`); }
    }
    return dirty;
  }

  /* ── 笔记规划到点：挨行看，到点且没结账的就派（一条账一天一套账）
     返回 {placed, dirty}：placed＝这钩真派了单（后面就别再派别的），dirty＝账动过 ── */
  async function jobNp(acc, bag, now, did) {
    const notesArr = Array.isArray(bag.np_notes) ? bag.np_notes : [];
    const notesById = {};
    for (const n of notesArr) if (n && n.id != null) notesById[String(n.id)] = n;
    const srvFiles = (bag.np_srv_files && typeof bag.np_srv_files === 'object') ? bag.np_srv_files : {};
    const platsAll = (bag.np_pub_plats && typeof bag.np_pub_plats === 'object') ? bag.np_pub_plats : {};
    const switches = (bag.np_pub_switch && typeof bag.np_pub_switch === 'object') ? bag.np_pub_switch : {};
    const sentAll = (bag.np_pub_sent && typeof bag.np_pub_sent === 'object') ? bag.np_pub_sent : {};
    const led = (store.exec_sched.np[acc.id] = store.exec_sched.np[acc.id] || {});
    const pause = platformPauseOf ? platformPauseOf(acc) : {};
    let dirty = false;

    /* 工作台「等您接手」里这两类自动收：long＝旧版「长文·等你点发布」留下的条（2026-11-27 起长文自己发，
       不再新增；老条等这篇真发出去 / 改回草稿就收掉）；noimg＝图补齐了
       （镜像内核 _npPubStuckSyncFails；清单就是包里这份 np_pub_stuck，网页工作台读的也是它） */
    if (Array.isArray(bag.np_pub_stuck) && bag.np_pub_stuck.length) {
      const keep = bag.np_pub_stuck.filter((x) => {
        if (!x) return false;
        const n = notesById[String(x.id)];
        const st2 = n ? npStatus(n) : '';
        const pending = !!(n && (st2 === '代发' || st2 === '待发'));
        if (x.k === 'long') return !!(pending && String(n.form || '') === '长文');
        if (x.k === 'noimg' || x.k === 'nofilm') {
          const f = Array.isArray(srvFiles[String(x.id)]) ? srvFiles[String(x.id)].filter((y) => y && y.id) : [];
          return !!(pending && !f.length);
        }
        return true;
      });
      if (keep.length !== bag.np_pub_stuck.length) { bag.np_pub_stuck = keep; dirty = true; }
    }

    for (const r of npRows(bag, new Date(now))) {
      if (r.dueAt > now) continue;                                     // 还没到点
      const note = notesById[r.id];
      if (!note) continue;
      const st = npStatus(note);
      if (st !== '代发' && st !== '待发') continue;                     // 草稿/已发：不动
      const key = r.lineKey + '|' + r.dateStr;
      const e = led[key];
      if (e && (e.state === 'done' || e.state === 'sent')) continue;   // 今天已成定论 / 还在飞
      if (e && e.state === 'retry' && (now - (e.at || 0)) < NP_RETRY_MIN * 60000) continue;   // 试败了：歇 5 分钟

      /* 📝 长文（2026-11-27 老板改版）：走小红书长文模式，机器自己贴自己点——照常派单，
         不再记「等你点发布」。稿子还没出一版的先不派（长文没料可交，缺的就是稿）。 */
      const isLongForm = String(note.form || '') === '长文';
      if (isLongForm && !String(note.longform || '').trim()) {
        if (!(e && e.state === 'noform')) {
          report(acc.id, `📝 「${note.title || r.id}」到点了——这篇还没出一版长文，去「✏️ 编辑 · 改稿出长文」整出来再发`);
          did.push(`[${acc.name}] 长文没稿：${note.title || r.id}`);
        }
        led[key] = { state: 'noform', attempts: 0, at: now, why: '长文稿还没出' };
        dirty = true;
        continue;
      }

      /* 笔记规划那行（plan|篇id）：到点自己发，不再有 hold / prep 档
         视频篇的片子是页面开着录的——到点还没录出来就不硬发，挂进工作台「等您接手」 */
      const files = Array.isArray(srvFiles[r.id]) ? srvFiles[r.id].filter((f) => f && f.id) : [];
      const isVid = npPubIsVideoForm(note.form || '图文');
      if (!isLongForm && !files.length) {
        if (!(e && e.state === 'nofile')) {
          const kk = isVid ? 'nofilm' : 'noimg';
          if (!Array.isArray(bag.np_pub_stuck)) bag.np_pub_stuck = [];
          if (!bag.np_pub_stuck.some((x) => x && x.k === kk && String(x.id) === String(r.id))) {
            bag.np_pub_stuck.push({ k: kk, id: String(r.id), p: isVid ? 'douyin' : 'xhs', at: now });
          }
          report(acc.id, isVid
            ? `⏰ 「${note.title || r.id}」到点了，但片子还没录出来——打开「📒 笔记档案」这一篇的「🎬 录片」，页面开着录完再点「🚀 发布」`
            : `⏰ 「${note.title || r.id}」到点了，但配图还没出齐（料没进待发区）——打开「📒 笔记档案」这篇补图，补齐后到点自动接着发`);
          did.push(`[${acc.name}] 到点缺料：${note.title || r.id}${isVid ? '（片子还没录）' : ''}`);
        }
        led[key] = { state: 'nofile', attempts: 0, at: now, why: isVid ? '片子还没录出来' : '素材还没交到服务器' };
        dirty = true;
        continue;
      }

      /* 长文这篇要贴的是那篇长文稿，不是图文 draft（2026-11-27 改版：长文模式直接吃整篇） */
      const adapted = {
        title: note.title || '',
        body: isLongForm ? (String(note.longform || '').trim() || String(note.draft || '').trim()) : String(note.draft || ''),
        tags: [],
      };
      /* 这次发哪几家：每篇选好的（没记过＝按形式全发）∩ 本轮两家 ∩ 总开关，再刨掉已经发成的家
         （部分成功＝只补没成的那家，不重复打扰已发出去的那家） */
      const can = npPubPlatsFor(note.form || '图文', platsAllowedFor(acc, store));
      const recSel = Array.isArray(platsAll[r.lineKey]) ? platsAll[r.lineKey].filter((p) => can.indexOf(p) >= 0) : [];
      const baseSel = recSel.length ? recSel : can.slice();
      const sentRec = (sentAll[r.id] && typeof sentAll[r.id] === 'object') ? sentAll[r.id] : {};
      /* 视频号一天一条：今天已经发成过一条（哪一篇都算）就不再发第二条 */
      const day0 = new Date(now); day0.setHours(0, 0, 0, 0);
      const chDoneToday = Object.keys(sentAll).some((nid) => {
        const c = sentAll[nid] && sentAll[nid].channels;
        return !!(c && c.ok && Number(c.at || 0) >= day0.getTime());
      });
      const baseOk = baseSel
        .filter((p) => switches[p] !== false)
        .filter((p) => !((p === 'douyin' || p === 'channels') && pause[p]))   // 抖音格/视频号格暂停发笔记：这一行原样等着，恢复后下一分钟接着发
        .filter((p) => !(sentRec[p] && sentRec[p].ok));
      const chCap = chDoneToday && baseOk.indexOf('channels') >= 0;
      const platforms = (chCap ? baseOk.filter((p) => p !== 'channels') : baseOk)
        .map((p) => ({
          platform: p,
          /* 长文不套旧适配稿（那是为图文框压过的版本）——整篇长文照贴 */
          adapted: (!isLongForm && note.pub && note.pub.adapted && note.pub.adapted[p]) || adapted,
        }));
      if (!platforms.length) {
        /* 只剩视频号、而它今天已经发过一条：记一笔，今天不再试 */
        if (chCap) {
          if (!(e && e.state === 'chcap')) {
            report(acc.id, `🎥 「${note.title || r.id}」到点了——视频号一天只发一条，今天那条已经发过了，这条不补发`);
            did.push(`[${acc.name}] 视频号当日已发过，跳过：${note.title || r.id}`);
          }
          led[key] = { state: 'chcap', attempts: 0, at: now, why: '视频号今天已经发过一条' };
          dirty = true;
        }
        continue;   // 两家都关了 / 都已经发成：这一行今天不派，开关一开下分钟就接上
      }
      const params = {
        note: { id: r.id, form: note.form || '图文', title: note.title || '' },
        platform: platforms[0].platform,
        platforms,
        files: files.map((f) => ({ blobId: f.id, name: f.name || '', mime: f.mime || '' })),
        hold: false,
        sched: { lineKey: r.lineKey, dateStr: r.dateStr },
      };
      const res = await placeOrder(acc, 'note_publish', params, 'sched');
      if (res && res.ok) {
        led[key] = { state: 'sent', attempts: (e && e.attempts || 0) + 1, at: now, cmdId: res.cmdId };
        did.push(`[${acc.name}] ⏰ 发布到点派单：${note.title || r.id}（${platforms.map((x) => x.platform).join('+')}）`);
        return { placed: true, dirty: true };   // 一趟最多派一条：这条跑完（回执到）下一钩再派下一条
      }
      if (res && res.paused) continue;   // 刚按下的暂停：这一行不记 done，恢复后照常到点发
      led[key] = { state: 'done', attempts: 0, at: now, why: (res && res.error) || '没派出去' };
      report(acc.id, `⏰ 排期没派出去（「${note.title || r.id}」）：${(res && res.error) || '未知原因'}`);
      did.push(`[${acc.name}] 发布派单失败：${(res && res.error) || ''}`);
      dirty = true;
      return { placed: false, dirty };
    }
    return { placed: false, dirty };
  }

  /* ── 搜索链：一类跑完歇约 10 分钟，到点派下一类（2026-10-23 确认单）──
     链在 exec-channel 收到首轮回执时立下；这里只负责「到点派下一类」和几道停手闸。 */
  function chainStop(accId, kind, reason) {
    if (typeof ctx.stopChain === 'function') return ctx.stopChain(accId, kind, reason);
    const c = (store.exec_chains || {})[accId];
    if (!c || c.status === 'stopped') return false;
    c.status = 'stopped'; c.stopKind = kind || 'fail'; c.stopReason = String(reason || '');
    c.nextAt = 0; c.updatedAt = Date.now();
    return true;
  }

  async function jobChain(acc, hand, now, did) {
    const ch = (store.exec_chains || {})[acc.id];
    if (!ch) return false;

    /* 派出去的那一单回执没落到链上（单被房务作废/找不到）：兜底停手或接着往下走 */
    if (ch.status === 'running') {
      const cmd = ch.cmdId ? (store.exec_cmds || {})[ch.cmdId] : null;
      if (cmd && (cmd.state === 'queued' || cmd.state === 'sent')
        && (now - (cmd.sentAt || cmd.createdAt || 0)) < STALE_MS) return false;
      if (cmd && cmd.state === 'failed') {
        const note = String(cmd.note || '这一类没跑成');
        const kind = cmd.needLogin ? 'login' : (/🛡|账号安全|顺延|静默期|单休|起床/.test(note) ? 'guard' : 'fail');
        chainStop(acc.id, kind, note);
        did.push(`[${acc.name}] ⏹ 搜索链停手：${note}`);
        return true;
      }
      ch.status = 'waiting'; ch.nextAt = now; ch.updatedAt = now;
      return true;
    }

    if (ch.status !== 'waiting') return false;
    if (store.exec_killed) return false;   // 熔断时通道已撤链；这里兜底不派
    /* 老板暂停了小红书这头：链停在原地，不判失败、不刷日志；恢复后下一钩接着派 */
    if (platformPauseOf && platformPauseOf(acc).xhs) return false;
    if (inQuiet(now)) {
      chainStop(acc.id, 'quiet', '到了静默期（21:00–09:00），这一串活先停；明早回工作台再点「搜索」接着跑');
      did.push(`[${acc.name}] ⏹ 搜索链停在静默期（${ch.kw || ''}）`);
      return true;
    }
    if (!online(hand)) {
      if (now - ((hand && hand.lastSeen) || 0) > 24 * 3600000) {
        chainStop(acc.id, 'offline', '电脑超过 24 小时没上线，这一串活作废了；回来重新点「搜索」');
        did.push(`[${acc.name}] ⏹ 搜索链作废（断线超 24 小时）`);
        return true;
      }
      return false;   // 等它上线
    }
    if (activeCmdOf(acc.id, now)) return false;   // 手上还有活：等着
    if (!ch.nextAt || now < ch.nextAt) return false;

    const next = (ch.remain || [])[0];
    if (!next) {
      ch.status = 'done'; ch.nextAt = 0; ch.updatedAt = now;
      return true;
    }
    const nextName = (ch.remainNames || [])[0] || next;
    const res = await placeOrder(acc, 'acquire', {
      op: 'search', kw: ch.kw || undefined, profile: ch.profile || undefined, label: ch.label || undefined,
      scenario: next, force: true,
      chainId: ch.id, seq: 'chain-' + now.toString(36),
    }, 'sched');
    if (res && res.ok) {
      ch.status = 'running';
      ch.round = next; ch.roundName = nextName;
      ch.remain = (ch.remain || []).slice(1);
      ch.remainNames = (ch.remainNames || []).slice(1);
      ch.cmdId = res.cmdId; ch.nextAt = 0; ch.updatedAt = now;
      report(acc.id, `⏰ 搜索链接着跑：下一类「${nextName}」已派给执行器（后面还有 ${ch.remain.length} 类）`);
      did.push(`[${acc.name}] ⏰ 搜索链派下一类：${nextName}`);
      return true;
    }
    const why = (res && res.error) || '没派出去';
    if (/太多|排着一条|还没挂执行器/.test(why)) return false;   // 有别的活在干：下一钩再试
    chainStop(acc.id, 'fail', '下一类没派出去：' + why);
    did.push(`[${acc.name}] ⏹ 搜索链停手：${why}`);
    return true;
  }

  /* ── 分段派单：一段＝队列里的一行（词 × 玩法 × 平台）──
     一段**跑完**随机歇 3~10 分钟再派下一段；今天排到的格子跑完一圈接着下一圈。
     日常浏览在队列里就是普通一行（两轮 2 小时、一天 6 轮由客户端按队列派生），这里不再单独特判。
     什么时候许派由 exec-guard 判（静默/起床/发布缓冲）；每日动作额度已删（2026-11-09 老板定）。 */
  async function jobSeg(acc, hand, bag, now, did) {
    const qWin = qWinOn(qaOf(bag), now);
    const dbWin = dbWinOn(bag.daily_browse_config, now);
    if (!qWin && !dbWin) return false;
    /* 老板暂停了某一头：那一头的趟跳过（别的平台照跑）；这份队列派的平台全暂停才整趟不派
       （全平台闸：抖音只在「全平台」档开，没开就只按小红书这一头算） */
    if (platformPauseOf) {
      const pause = platformPauseOf(acc);
      const mp = platsAllowedFor(acc, store);
      if (!platsOfCfg(bag.drain_scan_cfg).filter((p) => p === 'xhs' || mp).some((p) => !pause[p])) return false;
    }
    /* 搜索链还没跑完：让它先走完这几类，别让后台队列把它撤掉 */
    const ch = (store.exec_chains || {})[acc.id];
    if (ch && (ch.status === 'waiting' || ch.status === 'running')) return false;

    const g = guard.rec(acc.id, now);
    /* 两项之间停多久：上一段跑完（回执）那一刻起算，随机 3~10 分钟；没抽过就按最短的算 */
    const gapMs = (g.segGapMs > 0 ? g.segGapMs : SEG_GAP_LO_MIN * 60000);
    const since = Math.max(g.lastSegDoneAt || 0, g.lastSegAt || 0);
    if (since && (now - since) < gapMs) return false;
    if (!online(hand)) return false;                                       // 机器没在线：下一钩再看
    if (activeCmdOf(acc.id, now)) return false;                            // 有单在飞：等它跑完

    const params = { seg: 1, scope: 'all', pace: 'once', seq: 'seg-' + now.toString(36) };
    const res = await placeOrder(acc, 'acquire', params, 'sched');
    if (res && res.ok) {
      guard.markSeg(acc.id, now, drawSegGap());
      report(acc.id, '⏰ 派一段：队列下一行（这一段跑完随机歇 3~10 分钟再派下一段）');
      did.push(`[${acc.name}] ⏰ 派一段（今天第 ${g.segs} 段）`);
      return true;
    }
    if (res && res.paused) return false;   // 刚按下的暂停：这趟不派，恢复后下一钩接上
    did.push(`[${acc.name}] 分段没派出去：${(res && res.error) || ''}`);
    guard.markSeg(acc.id, now, drawSegGap());   // 派失败了也歇一阵，别每 60 秒撞一次
    return true;
  }

  /* ── 看一次表 ── */
  async function tick() {
    if (busy) return { busy: true };
    busy = true;
    ensure();
    const did = [];
    let dirty = false;
    try {
      const now = Date.now();
      /* 房务（D 期）：超时没回执的死单自动作废（换机/关机留下的）——与对账同理，熔断/静默也照做 */
      if (typeof sweepStale === 'function') { try { if (await sweepStale(now)) dirty = true; } catch (_) {} }
      for (const h of Object.values(store.exec_hands || {})) {
        const acc = store.accounts[h.accountId];
        if (!acc) continue;
        const bag = bookBagFor(acc.id);
        if (!bag || typeof bag !== 'object') continue;
        try {
          if (reconcile(acc, now, did)) dirty = true;                    // 回执对账：熔断/静默也照做
          if (syncGuard(acc, now)) dirty = true;                         // 执行器回传的实际动作数搬进公网这本账
          if (stampSchedView(acc, h, bag, now)) dirty = true;            // 网页那一行「下一单约几点」
          if (store.exec_killed) continue;                               // ⛔ 熔断中：不派新单
          /* 什么时候许开工：公网一个人说了算（静默/起床/发布前后缓冲） */
          const wall = guard.wall(acc.id, now, { leadUntil: nextNoteDue(bag, now) });
          if (wall) {
            /* 被静默挡住时，搜索链要留下「停在这儿」这条原因给网页弹橙条 */
            if (wall.code === 'quiet') {
              if (await jobChain(acc, h, now, did)) dirty = true;
            }
            continue;
          }
          if (activeCmdOf(acc.id, now)) continue;                        // 有单在飞：这钩先让路
          const npRes = await jobNp(acc, bag, now, did);                 // 发布优先；一趟一条
          if (npRes.dirty) dirty = true;
          if (npRes.placed) continue;
          if (await jobChain(acc, h, now, did)) dirty = true;            // 搜索链：到点派下一类
          if (await jobSeg(acc, h, bag, now, did)) dirty = true;         // 分段：一段一行
        } catch (e) {
          did.push(`[${acc.name}] 排期看表出错：${(e && e.message) || e}`);
        }
      }
      /* 账清旧：发布账留 14 天；队列账留 3 天 */
      const t14 = now - PRUNE_DAYS * 864e5;
      const t3 = now - 3 * 864e5;
      for (const accId of Object.keys(store.exec_sched.np)) {
        const led = store.exec_sched.np[accId];
        for (const k of Object.keys(led)) {
          const d = String(k.split('|').pop() || '');
          const dt = new Date(d + 'T00:00:00').getTime();
          if (!d || isNaN(dt) || dt < t14) { delete led[k]; dirty = true; }
        }
        if (!Object.keys(led).length) { delete store.exec_sched.np[accId]; dirty = true; }
      }
      for (const accId of Object.keys(store.exec_sched.auto)) {
        const rec = store.exec_sched.auto[accId];
        const dt = rec && rec.d ? new Date(rec.d + 'T00:00:00').getTime() : 0;
        if (!dt || isNaN(dt) || dt < t3) { delete store.exec_sched.auto[accId]; dirty = true; }
      }
      /* 行为层那本账：一个月没动的号清掉 */
      for (const accId of Object.keys(store.exec_sched.guard || {})) {
        const r = store.exec_sched.guard[accId];
        const dt = r && r.d ? new Date(r.d + 'T00:00:00').getTime() : 0;
        if (!dt || isNaN(dt) || dt < now - 30 * 864e5) { delete store.exec_sched.guard[accId]; dirty = true; }
      }
      /* 跑完/停手的搜索链留 3 天给网页看结果，之后清掉 */
      if (typeof ctx.pruneChains === 'function' && ctx.pruneChains(now)) dirty = true;
    } finally { busy = false; }
    if (dirty) { try { await persist(); } catch (_) {} }
    return { did: did.slice(0, 40), at: stamp() };
  }

  let busy = false;
  let timer = null;
  /* 上岗：开机 5 秒先看一次（错开启动洪峰），之后每 60 秒一钩 */
  function start() {
    if (timer) return;
    setTimeout(() => { tick().catch((e) => console.error('[sched] 看表出错：', e && e.message)); }, 5000);
    timer = setInterval(() => { tick().catch((e) => console.error('[sched] 看表出错：', e && e.message)); }, TICK_MS);
    if (timer.unref) timer.unref();
    console.log('[sched] 排期到点自动下单已上岗：每 60 秒看一次表（发布队列到点 / 队列每周自动跑 / 日常浏览每天自动跑）');
  }

  /* ── 「下一单大概几点」：写给网页看的那一行（2026-11-16 老板要的透明度）
   *   以前网页只知道时段、不知道服务器下一单什么时候来，看着像"偷偷起"。
   *   每钩算一次写进这口账号的账本 key `exec_sched_view`；网页读的是同一本账（不加新接口）。
   *   字段 { on, qOn, dbOn, days, from, to, segs, lastSegAt, nextAt, why, at }
   *   nextAt＝0 且没有 why ＝这一两分钟就派；有 why ＝现在不动，原因写在 why。 ── */
  const WEEK_ALL = [0, 1, 2, 3, 4, 5, 6];
  function qaDays(win) {
    const ds = Array.isArray(win && win.days) ? win.days.map(Number).filter((n) => n >= 0 && n <= 6) : [];
    return ds.length ? ds : WEEK_ALL.slice();
  }
  /* 下一个「时段开头」：今天还没到就今天；过了就往后找允许的星期（最多看 8 天） */
  function nextWinStart(win, now) {
    const from = toMin(win && win.from), to = toMin(win && win.to);
    const days = qaDays(win);
    const same = from == null || to == null || from === to;
    const hh = same ? 0 : Math.floor(from / 60), mm = same ? 0 : from % 60;
    for (let i = 0; i < 8; i++) {
      const d = new Date(now); d.setDate(d.getDate() + i);
      if (days.indexOf(d.getDay()) < 0) continue;
      const x = new Date(d); x.setHours(hh, mm, 0, 0);
      if (x.getTime() >= now) return x.getTime();
    }
    return 0;
  }
  function schedViewOf(accId, bag, hand, now) {
    const qa = qaOf(bag);
    const dbCfg = (bag && bag.daily_browse_config) || null;
    const dbAuto = (dbCfg && dbCfg.autorun && typeof dbCfg.autorun === 'object') ? dbCfg.autorun : {};
    const g = guard.rec(accId, now);
    const v = {
      on: false, qOn: !!qa.enabled, dbOn: !!(dbCfg && dbCfg.enabled && dbAuto.enabled),
      days: qaDays(qa), from: String(qa.from || ''), to: String(qa.to || ''),
      segs: Number(g.segs) || 0, lastSegAt: Number(g.lastSegAt) || 0,
      nextAt: 0, why: '', at: now,
    };
    v.on = v.qOn || v.dbOn;
    if (!v.on) return v;
    if (store.exec_killed) { v.why = '服务器暂停了派单'; return v; }
    if (!online(hand)) { v.why = '机器不在线'; return v; }
    const winStartOf = () => {
      const starts = [];
      if (v.qOn) starts.push(nextWinStart(qa, now));
      if (v.dbOn) starts.push(nextWinStart(dbAuto, now));
      return starts.filter((x) => x > 0).sort((a, b) => a - b)[0] || 0;
    };
    const wall = guard.wall(accId, now, { leadUntil: nextNoteDue(bag, now) });
    if (wall) {
      v.why = String(wall.text || '现在不动');
      v.nextAt = Math.max(Number(wall.at) || 0, winStartOf());
      return v;
    }
    if (!((v.qOn && qWinOn(qa, now)) || (v.dbOn && dbWinOn(dbCfg, now)))) {
      v.why = '不在时段里';
      v.nextAt = winStartOf();
      return v;
    }
    if (activeCmdOf(accId, now)) { v.why = '正在跑这一趟'; return v; }
    const since = Math.max(Number(g.lastSegDoneAt) || 0, Number(g.lastSegAt) || 0);
    const gapMs = (g.segGapMs > 0 ? g.segGapMs : SEG_GAP_LO_MIN * 60000);
    const cand = since ? since + gapMs : 0;
    v.nextAt = (cand && cand > now) ? cand : 0;   // 0＝这一两分钟就看下一眼
    return v;
  }
  /* 值变了才写（别每 60 秒都把整本账刷一次盘） */
  function stampSchedView(acc, hand, bag, now) {
    const v = schedViewOf(acc.id, bag, hand, now);
    const p = bag.exec_sched_view;
    const same = p && p.on === v.on && p.qOn === v.qOn && p.dbOn === v.dbOn
      && p.why === v.why && p.segs === v.segs
      && Math.abs((Number(p.nextAt) || 0) - v.nextAt) < 60000;
    if (same) return false;
    bag.exec_sched_view = v;
    return true;
  }

  /* 网页要看的「为什么现在没动 / 今天实际干了多少」 */
  function statusOf(accId, bag, nowMs) {
    const now = nowMs || Date.now();
    const b = bag || {};
    return {
      wall: guard.wall(accId, now, { leadUntil: nextNoteDue(b, now) }),
      used: guard.rec(accId, now).used,     // 今天实际干了多少（只当账看，不再当上限）
      wakeMin: guard.rec(accId, now).wakeMin,
      segs: guard.rec(accId, now).segs || 0,
      lastSegAt: guard.rec(accId, now).lastSegAt || 0,
      dailyN: guard.rec(accId, now).dailyN || 0,
      dailyAt: guard.rec(accId, now).dailyAt || 0,
      postUntil: guard.rec(accId, now).postUntil || 0,
      at: now,
    };
  }

  return {
    start,
    tick,
    tickNow: () => tick(),
    statusOf,
  };
}
