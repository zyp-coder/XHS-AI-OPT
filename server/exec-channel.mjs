/* 服务器 → 执行器 · 通道 v1（2026-10-14 · 服务器正式版 A 期；v10 起接排期自动下单）
 *
 * 一句话：这是"服务器当大脑、扩展当手"里那根**神经线**。服务器只干三件——下单、记账、看结果；
 * 碰平台的动作永远在客户自己的浏览器里（执行器）跑，服务器一个指头都不碰平台。
 *
 * 挂的口（全 POST JSON，都在 /api/exec/ 下）：
 *   执行器侧（认的是"这只手" handId+token，不是网页 cookie）：
 *     /api/exec/pair       凭配对号上岗 {code,label} → {handId,token,account,tier,tierRank}
 *                          （配对号＝开档位那一刻生成、长期不变；网页侧登录仍是手机号+密码）
 *     /api/exec/heartbeat  心跳对账 {handId,token}         → {valid,killed,tier,tierRank,pending}
 *     /api/exec/poll       拉命令（长轮询挂住 25 秒）{handId,token} → {cmd} | {cmd:null}
 *     /api/exec/ack        干完回执 {handId,token,cmdId,ok,note,detail}
 *     /api/exec/report     报句话（进度/异常）{handId,token,text}
 *     /api/exec/notesnap   一篇跑完留痕：{handId,token,snap}（正文＋读到的评论＋为什么评/不评）
 *     /api/exec/notesnap/get 网页点开某篇/复制某天：{id} 或 {all:1} → {snap,snaps}
 *     /api/exec/cards/get  取本号的评论场景卡 {handId,token} → {cards,at}（执行器评笔记前用）
 *     /api/exec/cards/save 网页保存场景卡 {cards} → {count}（网页面板每次保存/补卡顺手存一份）
 *     /api/exec/ai         AI 出门口 {handId,token,system,user,maxTokens} → {content,usage}
 *                          （执行器自己不落 AI Key；要 AI 说话的动作都发到这儿，服务器拿真 Key 出网）
 *     /api/exec/blob       素材取回 {handId,token,blobId} → {name,mime,b64}
 *                          （排期自动下单的单子只带素材 id——网页交的料由服务器代管，执行器来这儿取）
 *     /api/exec/prompts    提示词下发 {handId,token} → {version,prompts}
 *                          （客户包里不带提示词；执行器挂上线领一份，版本变了心跳会提醒再领）
 *     /api/exec/config     配置下发 {handId,token} → {version,config,knowledge_base,...}
 *                          （客户机不存独立配置：每个动作开跑前先刷这一份；AI Key 不发）
 *   网页侧（认的是登录会话 cookie）：
 *     /api/exec/order      下单 {kind,params} → {cmdId}（按档位拦）
 *     /api/exec/orders     看这只手的订单/在线状态/进度播报 → {hand,orders,reports,reports}
 *     /api/exec/stop       「⏹ 停这一趟」→ {delivered}（只停当前这一趟，不熔断不摘线）
 *   老板侧（本机直连或带 x-admin-pass）：
 *     /api/exec/order-all  全站的单（名单页用）
 *     /api/exec/admin-stop 老板在发放页点「停这一趟」（认账号，不认网页会话）
 *     /api/exec/kill       一键熔断 / /api/exec/unkill 解除
 *     /api/exec/sched-tick 排期立刻看一次表（验收/运维用；正常每 60 秒自己看）
 *
 * 档位（与 §8.4 对齐）：免费0 / 基础1(239) / 升级2(399) / 全功能3(539) / 全平台4(699)；
 *   能装的活：发笔记≥1、获客≥2、日常浏览≥2、AI客服≥3；自检0（A 期验线用，不碰平台）。
 *   抖音 / 视频号另看档位表里的「抖音 / 视频号」那一格（只有全平台档开），见 placeOrder 里的全平台闸。
 * 一个账号挂一台（§8.2 #7）：再 pair 一次＝解绑重挂（旧 token 作废）。
 * 熔断（§8.2 #3）：全局一键 → 毫秒级送达所有在线的执行器；重启也逃不掉（问服务器说了算）。
 * 排期到点自动下单（§8.2 #6 收尾 · v10）：服务器自己看表（发布队列到点 / 队列整条每周自动跑 /
 *   日常浏览每天自动跑）→ 到点由 exec-sched.mjs 调这里的 placeOrder 派单，与网页手点同一条链。
 *
 * D 期（2026-10-14）：换机 / 解绑重挂——网页侧新口 /api/exec/unpair（自己摘线）；重挂或解绑时把
 *   旧机器「在飞」的单标作废（旧机器不会再回执了）；派出去 3 小时没回执的单由 sweepStale 自动作废
 *   （网页上不留"永远在跑"的死单；作废的单不自动重发，防重复发到平台）。
 *   限流：下单防连点（同类活不重复排、手上最多排 PENDING_CAP 条没跑完的）；挂线口过配对号试错闸
 *   （authGate，与网页登录共用同一本 IP 账——试错太多次歇一会）。
 *
 * 2026-10-15（发放页 · 配对号）：执行器上岗凭据从「手机号+密码」换成「配对号」——/api/exec/pair
 *   认 code（网页侧登录仍是手机号+密码，认人分账本）；码在注册那一刻由 genCode 生成、长期不变，
 *   缩档也不收；老板换码＝作废重发＋把已挂机器踢下线（kick）。 */

import { createRequire } from 'node:module';
import { createHash, webcrypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { readFileSync, statSync } from 'node:fs';
import { ensureTierStore, editionOf, canKind, featuresFor } from './tier.mjs';

/* 客户包里不带提示词：这只手挂上线后凭挂线凭据来领。版本＝整份内容的哈希，
   变了就在心跳/派单回包里带上新版本号，执行器自己比对后重领。 */
const _require = createRequire(import.meta.url);
let _rulesPack = null;
function rulesPack() {
  if (_rulesPack) return _rulesPack;
  let prompts = {};
  try {
    const p = _require('./bg/lib/default-prompts.js');
    if (p && typeof p === 'object') prompts = p;
  } catch (e) {
    console.error('[exec] 读服务器提示词库失败：' + ((e && e.message) || e));
  }
  const version = createHash('sha256').update(JSON.stringify(prompts)).digest('hex').slice(0, 16);
  _rulesPack = { version, prompts };
  return _rulesPack;
}

/* 公网「装执行器」页发出去的那个包是哪个版本——pack.js 出包时跟 zip 一起写这个文件。
   版本闸：执行器报上来的版本和它不一样就不给派活（服务器上了新要求，客户机不能还拿老包跑）。
   文件没有＝这道闸不生效：老部署、或者读取失败，不至于把所有机器挡在门外。 */
const HAND_VER_FILE = fileURLToPath(new URL('../web/download/executor.version', import.meta.url));
let _handVer = { mtime: -1, v: '' };
function expectedHandVersion() {
  try {
    const m = statSync(HAND_VER_FILE).mtimeMs;
    if (m !== _handVer.mtime) {
      _handVer = { mtime: m, v: readFileSync(HAND_VER_FILE, 'utf8').trim().slice(0, 32) };
    }
    return _handVer.v;
  } catch (_) { return ''; }
}

/* ── 配置下发（/api/exec/config）：客户机不存独立配置，动作前先来这儿拿公网这一份。
 *    只发"做动作要用的设置"；运行流水/获客清单/回复记录这些数据类 key 一律不发。
 *    整块密文（knowledge_base / script_library）在服务器按账号的盐解开再给明文——
 *    客户机的盐和公网不是同一把，直接发密文它解不开。AI Key 永远不出门（走 /api/exec/ai）。 */
const EXEC_CFG_KEYS = [
  'config', 'knowledge_base', 'script_library', 'note_plan', 'note_columns',
  'delay_config', 'account_guard', 'ui_theme',
  'drain_scan_cfg', 'auto_water_config', 'daily_browse_config',
  /* 队列那本账（2026-11-13）：公网这份是真源——干活前整本发给机器，机器每走一步整本推回来 */
  'drain_queue',
];
const EXEC_CFG_ENC = new Set(['knowledge_base', 'script_library']);
const CB_PEPPER = 'xhs-local-vault-2026-09';
const CB_ITER = 120000;
const CB_PREFIX = 'enc:v1:';
const CB_FMT = 'xhs-enc-v1';

async function cbKeyFor(saltB64) {
  const base = await webcrypto.subtle.importKey('raw', new TextEncoder().encode(CB_PEPPER), 'PBKDF2', false, ['deriveKey']);
  return webcrypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: Buffer.from(saltB64, 'base64'), iterations: CB_ITER, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
}
/* 解整块密文；存量明文原样回；解不开返回 undefined（调用方跳过这个 key，别拿空值盖掉客户机缓存） */
async function unlockBagValue(bag, value) {
  if (typeof value !== 'string' || value.indexOf(CB_PREFIX) !== 0) return value;
  const salt = bag && bag._crypt_salt_v1;
  if (!salt) return undefined;
  try {
    const inner = JSON.parse(Buffer.from(value.slice(CB_PREFIX.length), 'base64').toString('utf8'));
    if (!inner || inner.f !== CB_FMT || !inner.i || !inner.d) throw new Error('密文格式不认识');
    const key = await cbKeyFor(salt);
    const pt = await webcrypto.subtle.decrypt(
      { name: 'AES-GCM', iv: Buffer.from(inner.i, 'base64') }, key, Buffer.from(inner.d, 'base64'));
    return JSON.parse(new TextDecoder().decode(pt));
  } catch (_) { return undefined; }
}

const HOLD_MS = 25000;          // 长轮询挂住的秒数
const ONLINE_MS = 35000;        // 多久没心跳算离线
const CMD_KEEP = 200;           // 订单流水保留条数
const LOG_KEEP = 500;           // 事件流水保留条数
const REPORT_KEEP = 2000;       // 每只手的进度播报保留条数（网页工作台的「操作日志」读它；2026-11-05 起公网有「运行日志」页，按天往回翻，400 条只够看一晚）
const NOTE_SNAP_KEEP = 240;     // 每只手保留多少篇「正文＋评论＋决定」快照（2026-11-05）
const PENDING_CAP = 3;          // 下单防连点：一个账号手上最多压几条没跑完的（D 期）
const PENDING_STALE_MS = 6 * 3600000;   // 超过这么久还在飞＝当没派成，不占防连点的名额
const DEMO_NO_EXEC_MSG = '演示号只逛不真发——这类活得注册自己的号、挂上执行器';
const SWEEP_MS = 3 * 3600000;   // 派出去 3 小时没回执＝自动作废（机器关了/换了；D 期）
const SEARCH_SWEEP_MS = 20 * 60 * 1000;   // 搜索单 20 分钟没回执＝作废（执行器自己 15 分钟必收场，留 5 分钟余量）
/* 发笔记单：派出去两分钟一个字都没回来＝这台执行器没接住（心跳还在，但没干活）。
   不再干等 3 小时——标「机器人没回话」、松开防连点，工作台上给一条「🔄 重派」（2026-10-26）。 */
const PUB_SILENCE_MS = 2 * 60 * 1000;
/* 搜索链：一类跑完歇约 10 分钟再派下一类（不给旋钮，确认单 2026-10-23） */
const CHAIN_GAP_MS = 10 * 60 * 1000;
const CHAIN_KEEP_MS = 3 * 86400000;   // 跑完/停手的链留 3 天给网页看结果，之后清掉

export const TIER_RANK = { '免费': 0, '基础': 1, '升级': 2, '全功能': 3, '全平台': 4 };
export const KIND_NEED = { self_test: 0, note_publish: 1, batch_send: 0, film: 1, acquire: 2, daily_browse: 2, leads: 3, relogin: 0 };
export const KIND_LABEL = { self_test: '自检', note_publish: '发笔记', batch_send: '整页发送', film: '本机出片', acquire: '获客', daily_browse: '日常浏览', leads: 'AI客服', relogin: '登录机器人' };

/* 同一种活里的细分动作（搜索 / 评论刷新 / 截流扫一轮 …）：防连点按「活＋动作」算一条，
   不然搜一下就把整页发送也堵住了。没分的活就按 kind 本身算。 */
function orderKey(kind, params) {
  const p = params || {};
  if (kind === 'acquire') return kind + ':' + String(p.op || 'round');
  if (kind === 'leads') return kind + ':' + String(p.op || 'watch');
  return kind;
}

/* 执行器报上来的"会哪些活"：只留短字符串、去重、限量（挂线/心跳都过这一道） */
function normalizeCaps(v) {
  if (!Array.isArray(v)) return null;
  const out = [];
  for (const x of v) {
    const s = String(x || '').trim().slice(0, 40);
    if (s && !out.includes(s)) out.push(s);
    if (out.length >= 80) break;
  }
  return out;
}

/* 队列里的 plats 叫 xhs / dy，服务器这边叫 xhs / douyin。 */
function platsFromCfg(cfg) {
  const p = (cfg && cfg.plats && typeof cfg.plats === 'object') ? cfg.plats : {};
  const out = [];
  if (p.xhs !== false) out.push('xhs');
  if (p.dy === true) out.push('douyin');
  return out;
}

/* 这一单投哪几个平台：新单由服务器下单时从公网本书现读（params.plats 带下来），
   老单还带着 snapshot 的按快照兜底；都没有＝只投小红书（跟升级前一样）。 */
function acquirePlats(params) {
  const p = params || {};
  if (Array.isArray(p.plats)) return p.plats.map(String).filter((x) => x === 'xhs' || x === 'douyin');
  const snap = (p.snapshot && typeof p.snapshot === 'object') ? p.snapshot : {};
  return platsFromCfg(snap.drain_scan_cfg);
}

/* 这只手会不会这一单：老包不报 caps（null）就不拦，让它自己拒；
   报了 caps 的，按"活 + 细分动作"核（换手 12A：服务器遇到不会的活直接提示升级，不硬派）。 */
function handSupports(h, kind, params) {
  const caps = h && Array.isArray(h.caps) ? h.caps : null;
  if (!caps || !caps.length) return true;
  const has = (k) => caps.includes(k);
  if (!has(kind)) return false;
  const p = params || {};
  if (kind === 'acquire') {
    const op = String(p.op || 'round');
    if (op !== 'round' && !has('acquire:' + op)) return false;
    /* 这单要投抖音、又没被这趟跳过 → 手得会抖音那一套（老包没 exec-douyin.js，提示升级，不硬派） */
    if (op === 'round') {
      const skip = Array.isArray(p.skipPlats) ? p.skipPlats.map((x) => String(x || '')) : [];
      if (acquirePlats(p).includes('douyin') && !skip.includes('dy') && !has('acquire:dy')) return false;
    }
  }
  if (kind === 'leads') {
    const dm = p.op === 'dm' || !!p.person || (Array.isArray(p.people) && p.people.length > 0);
    if (!has(dm ? 'leads:dm' : 'leads:watch')) return false;
  }
  return true;
}

/* 时间戳按服务器本机时区给（老板就看这一台的表）。原先用 toISOString＝UTC，网页上整条日志慢 8 小时，
   跟同一屏里本地时间的老行混在一起，看着像没在动。 */
const stamp = () => {
  const d = new Date();
  const p = (n, w) => String(n).padStart(w || 2, '0');
  return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) + '.' + p(d.getMilliseconds(), 3);
};

export function createExecChannel(ctx) {
  const { store, persist, json, resolveAccount, readEnv, bookBagFor } = ctx;

  /* 账本形状（懒建；都挂在根上＝名册层） */
  function ensure() {
    store.exec_hands = store.exec_hands || {};
    store.exec_cmds = store.exec_cmds || {};
    store.exec_log = store.exec_log || [];
    store.exec_reports = store.exec_reports || {};   // 每一只手的进度播报（网页上那根"实时进度"读它）
    store.exec_note_snaps = store.exec_note_snaps || {};   // 每一篇的「正文＋读到的评论＋为什么这么决定」（网页「运行日志」逐篇展开）
    store.exec_chains = store.exec_chains || {};     // 搜索链：这个词后面还没跑的几类（一类一轮，约 10 分钟派下一类）
    store.exec_last_search = store.exec_last_search || {};   // 每个号最新那一单搜索（旧单晚到的回执不立新链）
    store.exec_bench = store.exec_bench || {};       // 队列跑动摘要（执行器本机那本队列账，按账号存最近一份：正在跑哪个词/今天跑过几项）
    if (typeof store.exec_killed !== 'boolean') store.exec_killed = false;
    ensureTierStore(store);   // 档位表（唯一真源）：缺就按初始矩阵补，已有值不动
  }
  ensure();

  const waiters = [];   // 正挂着等命令的执行器 {res,timer,handId}

  /* 写完应答＝已处理（主程序按 handle() 的真值决定要不要让别人再处理——
     别直接 `return json(...)`：json 返回 undefined，会被当成"没处理"、主程序再写一次 → 头已发出去报错） */
  const done = (r, code, obj) => { json(r, code, obj); return true; };

  function log(kind, text) {
    store.exec_log.push({ t: stamp(), kind, text });
    if (store.exec_log.length > LOG_KEEP) store.exec_log.splice(0, store.exec_log.length - LOG_KEEP);
    console.log(`[exec] ${kind.padEnd(4)} ${text}`);
  }

  /* 往某只手的「实时进度」圈里塞一行（网页上那根进度条读的就是这个账）——排期模块的口 */
  function reportBy(accId, text) {
    log('SRV', text);
    const ring = (store.exec_reports[accId] = store.exec_reports[accId] || []);
    ring.push({ t: stamp(), at: Date.now(), text });   // at：毫秒时刻，网页按它认「是不是今天的」
    if (ring.length > REPORT_KEEP) ring.splice(0, ring.length - REPORT_KEEP);
  }

  const rankOf = (tier) => TIER_RANK[tier] || 0;
  /* 发给执行器 / 本机档位闸用的档：试用期内按试用档算。
     不然试用号（本档还是免费）领到活，到了本机又被「本档没开」挡回去。 */
  const accTier = (acc) => {
    if (!acc) return '免费';
    return featuresFor(acc, store && store.tier_table).label;
  };
  const online = (h) => !!h && Date.now() - (h.lastSeen || 0) < ONLINE_MS;
  const findHandByAccount = (accountId) => Object.values(store.exec_hands).find((h) => h.accountId === accountId) || null;

  /* ── 平台认号（2026-10-23）──
     一个网页账号在每个平台锁一个号：xhs＝小红书号（＋主页内部 id），douyin＝抖音号（＋uid/secUid）。
     给人看的是号（可能改名），机器校验用内部 id。没绑＝这个平台不能用；
     同一个号被别的网页账号绑过也放行（2026-10-29 老板定：不做这个限制），只记一笔。 */
  const BIND_LABEL = { xhs: '小红书', douyin: '抖音', channels: '视频号' };

  function cleanBinding(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const out = {};
    for (const k of ['displayId', 'uid', 'secUid', 'name']) {
      const v = String(raw[k] == null ? '' : raw[k]).replace(/\s+/g, ' ').trim().slice(0, 120);
      if (v) out[k] = v;
    }
    if (!out.displayId && !out.uid) return null;
    return out;
  }

  function sameBinding(a, b) {
    if (!a || !b) return false;
    if (a.uid && b.uid) return a.uid === b.uid;
    return !!a.displayId && a.displayId === b.displayId;
  }

  /* 有没有别的网页账号已经绑了同一个号（撞号）：uid 或 号的显示值撞上都算。
     只用来记账（老板要共用同一个号），不再拦绑定。 */
  function bindingOwner(platform, b, exceptAccId) {
    const list = Object.entries(store.accounts || {});
    for (const [id, a] of list) {
      if (id === exceptAccId || (a && a.kind === 'demo')) continue;
      const cur = a && a.bindings && a.bindings[platform];
      if (!cur) continue;
      if ((cur.uid && b.uid && cur.uid === b.uid) || (cur.displayId && b.displayId && cur.displayId === b.displayId)) return a;
    }
    return null;
  }

  function bindingsOf(acc) {
    const raw = (acc && acc.bindings) || {};
    const out = {};
    for (const p of Object.keys(BIND_LABEL)) out[p] = cleanBinding(raw[p]);
    return out;
  }

  /* 认号记录要带「哪台机器」：网页据此才敢写「已登录」——不是这台认的就别写绿。
     执行器重挂会换 handId，挂上当场就重认一遍，所以记 handId 不会长期错账。 */
  function machineLabelOf(ua) {
    const s = String(ua || '');
    const os = /Windows NT 10\.0/.test(s) ? 'Windows'
      : /Windows NT 6\.1/.test(s) ? 'Windows 7'
        : /Mac OS X/.test(s) ? 'macOS'
          : /Android/.test(s) ? 'Android'
            : /iPhone|iPad/.test(s) ? 'iOS' : '';
    const br = (s.match(/Edg\/(\d+)/) || s.match(/Chrome\/(\d+)/) || null);
    return [br ? (s.indexOf('Edg/') >= 0 ? 'Edge ' : 'Chrome ') + br[1] : '', os].filter(Boolean).join(' · ');
  }
  function machineOf(hand) {
    if (!hand) return { handId: '', label: '' };
    return {
      handId: String(hand.handId || ''),
      label: String(hand.label || '').trim() || machineLabelOf(hand.ua),
    };
  }

  function bindStateOf(acc) {
    const raw = (acc && acc.bind_state) || {};
    const out = {};
    for (const p of Object.keys(BIND_LABEL)) {
      const s = raw[p];
      out[p] = s && typeof s === 'object'
        ? {
          status: String(s.status || ''), saw: cleanBinding(s.saw) || null, at: Number(s.at) || 0,
          handId: String(s.handId || ''),           // 哪台机器的执行器认的（空＝老记录，没记下机器）
          machine: String(s.machine || ''),         // 机器签名（Edge 141 · Windows）
        }
        : null;
    }
    return out;
  }

  /* 分平台暂停（2026-10-25）：小红书这格管小红书获客（搜词/盯账号/截流）＋日常浏览；
     抖音这格管抖音发笔记＋抖音获客；视频号这格只管发笔记（2026-10-25 放开视频号时加；
     2026-10-26 起视频号也认号，三格都能单独停）。只挡以后的新单，
     不打断正在跑的那一趟；要当场停用「停这一趟」。 */
  const PAUSE_LABEL = { xhs: '小红书', douyin: '抖音', channels: '视频号' };
  const PAUSE_PLATS = ['xhs', 'douyin', 'channels'];
  const PAUSE_WHAT = { xhs: '获客', douyin: '发笔记和获客', channels: '发笔记' };
  function platformPauseOf(acc) {
    const raw = (acc && acc.platform_pause) || {};
    const out = {};
    for (const p of PAUSE_PLATS) {
      const v = raw[p];
      out[p] = v && typeof v === 'object' ? { at: Number(v.at) || 0, by: String(v.by || '') } : null;
    }
    return out;
  }
  /* 这一单被哪几头的暂停挡着：获客按"这份队列派给哪几个平台"算；
     发笔记只认抖音格、视频号格的「暂停发笔记」（小红书格暂停获客不影响发小红书笔记），别的活不挡 */
  function pausedOf(acc, kind, params) {
    const st = platformPauseOf(acc);
    if (kind === 'acquire') return acquirePlats(params).filter((p) => st[p]);
    if (kind === 'daily_browse') return st.xhs ? ['xhs'] : [];
    if (kind === 'note_publish') return platformsOf(kind, params).filter((p) => (p === 'douyin' || p === 'channels') && st[p]);
    return [];
  }
  function pauseMsg(kind, ps) {
    const names = ps.map((p) => PAUSE_LABEL[p] || p).join('、');
    return `老板暂停了${names}这头的${kind === 'note_publish' ? '发笔记' : '获客'}——等老板恢复再派`;
  }
  /* 老板在后台按暂停/恢复：状态存服务器，执行器离线下一次上线也照这个挡 */
  async function setPlatformPause(acc, platform, paused, by) {
    const p = String(platform || '');
    if (!PAUSE_LABEL[p]) return { ok: false, error: '只认 xhs / douyin / channels 三个平台' };
    acc.platform_pause = platformPauseOf(acc);
    acc.platform_pause[p] = paused ? { at: Date.now(), by: String(by || 'web') } : null;
    log('WEB', `${paused ? '⏸ 暂停' : '▶ 恢复'}：${acc.name} ${PAUSE_LABEL[p]}${PAUSE_WHAT[p]}`);
    await persist();
    return { ok: true, platformPause: platformPauseOf(acc) };
  }

  /* 认一个平台的号：空着＝绑上；同一个＝刷新显示；不同＝拒绝（换绑只能老板做）。
     返回 { ok, error?, binding?, same?, mismatch? } */
  function bindPlatform(acc, platform, raw) {
    const p = String(platform || '');
    if (!BIND_LABEL[p]) return { ok: false, error: '不认识的平台：' + (p || '(空)') };
    const b = cleanBinding(raw);
    if (!b) return { ok: false, error: '没读到' + BIND_LABEL[p] + '号——先登录，再打开本人主页重试' };
    acc.bindings = bindingsOf(acc);
    const cur = acc.bindings[p];
    if (cur) {
      if (!sameBinding(cur, b)) {
        return {
          ok: false, mismatch: true,
          error: '这台浏览器登录的' + BIND_LABEL[p] + '号是 ' + (b.displayId || b.uid) + (b.name ? '（' + b.name + '）' : '')
            + '，不是这个账号绑的 ' + (cur.displayId || cur.uid) + (cur.name ? '（' + cur.name + '）' : '')
            + '——换回原来的号，或找给你网址的人换绑',
        };
      }
      acc.bindings[p] = Object.assign({}, cur, b, { boundAt: cur.boundAt || Date.now() });
      return { ok: true, binding: acc.bindings[p], same: true };
    }
    const dup = bindingOwner(p, b, acc.id);
    if (dup) log('SRV', `🔗 撞号放行：${acc.name} 绑的${BIND_LABEL[p]}号 ${b.displayId || b.uid} 也绑在 ${dup.name || dup.id} 上`);
    acc.bindings[p] = Object.assign({}, b, { boundAt: Date.now() });
    return { ok: true, binding: acc.bindings[p], bound: true };
  }

  /* 客户本人换号（2026-11-16）：机器读到的新号跟绑定不一样时，本人在网页上点一下换过去。
     跟老板换绑的区别：机器留着（只换号，不踢下线）、在飞单作废、留一条换号记录给老板看。 */
  const SWITCH_MAX = 3;                 // 24 小时内最多换 3 次（防手滑反复切）
  const SWITCH_WINDOW = 86400000;
  async function switchBinding(acc, platform, raw, hand) {
    const p = String(platform || '');
    if (!BIND_LABEL[p]) return { ok: false, error: '不认识的平台：' + (p || '(空)') };
    const b = cleanBinding(raw);
    if (!b) return { ok: false, error: '没读到' + BIND_LABEL[p] + '号——先在浏览器里登录，再点「认一下」' };
    acc.bindings = bindingsOf(acc);
    const cur = acc.bindings[p] || null;
    if (cur && sameBinding(cur, b)) return { ok: false, same: true, error: '现在绑的就是这个号，不用换' };
    store.bind_switches = Array.isArray(store.bind_switches) ? store.bind_switches : [];
    const now = Date.now();
    const recent = store.bind_switches.filter((s) => s && s.accountId === acc.id && now - (s.at || 0) < SWITCH_WINDOW).length;
    if (recent >= SWITCH_MAX) {
      return { ok: false, error: `24 小时里已经换了 ${recent} 次——到上限了，确需再换找给你开通的人` };
    }
    const from = cur ? cleanBinding(cur) : null;
    acc.bindings[p] = Object.assign({}, b, { boundAt: (cur && cur.boundAt) || now, switchedAt: now });
    if (acc.bind_state) delete acc.bind_state[p];
    const m = machineOf(hand);
    const n = failInFlight(acc.id, '换号了：旧号手上的单作废，换完重新排');
    store.bind_switches.push({
      at: now, accountId: acc.id, accountName: acc.name || '', platform: p,
      from, to: b, handId: m.handId || '', machine: m.label || '', by: 'self',
    });
    if (store.bind_switches.length > 800) store.bind_switches.splice(0, store.bind_switches.length - 800);
    log('SRV', `🔁 本人换号：${acc.name}（${acc.id}）${BIND_LABEL[p]} `
      + `${from ? (from.displayId || from.uid) : '(空)'} → ${b.displayId || b.uid}${b.name ? '（' + b.name + '）' : ''}`
      + `${n ? `；在飞 ${n} 单作废` : ''}`);
    await persist();
    return { ok: true, from, to: b, failed: n, bindings: bindingsOf(acc), bindState: bindStateOf(acc) };
  }

  /* 这一个号最近换过几次（后台名单页显示用） */
  function switchesOf(accountId, limit) {
    const list = Array.isArray(store.bind_switches) ? store.bind_switches : [];
    return list.filter((s) => s && s.accountId === accountId).slice(-(limit || 5)).reverse();
  }
  /* 这个号一共换过几次（2026-11-18：名单行标「换过 N 次」，明细只给最近几条） */
  function switchCountOf(accountId) {
    const list = Array.isArray(store.bind_switches) ? store.bind_switches : [];
    return list.filter((s) => s && s.accountId === accountId).length;
  }

  /* 老板换绑：只清这个平台、只踢这台机器（客户下次挂线只补这一格） */
  async function clearBinding(acc, platform) {
    const p = String(platform || '');
    if (!BIND_LABEL[p]) return { ok: false, error: '不认识的平台：' + (p || '(空)') };
    acc.bindings = bindingsOf(acc);
    if (!acc.bindings[p]) return { ok: true, already: true };
    delete acc.bindings[p];
    if (acc.bind_state) delete acc.bind_state[p];
    const kicked = await kick(acc.id, `作废：老板换绑了${BIND_LABEL[p]}号，这台机器要用新号重挂`);
    log('WEB', `🔁 老板换绑${BIND_LABEL[p]}：${acc.name}（只动这一头${kicked ? '，在飞 ' + kicked + ' 单标作废' : ''}）`);
    return { ok: true, kicked };
  }

  /* 这一单要用哪个平台：发布按 params.platform，其余小红书活按 xhs */
  function platformOf(kind, params) {
    if (kind === 'note_publish') return String((params && params.platform) || 'xhs');
    if (kind === 'acquire' || kind === 'daily_browse' || kind === 'leads' || kind === 'batch_send') return 'xhs';
    return '';
  }
  /* 发布单可能要同时发几家：带 platforms 数组的按数组；老单只有 platform */
  function platformsOf(kind, params) {
    if (kind === 'note_publish') {
      const arr = Array.isArray(params && params.platforms)
        ? params.platforms.map((x) => String((x && x.platform) || x || '')).filter(Boolean)
        : [];
      return arr.length ? arr : [String((params && params.platform) || 'xhs')];
    }
    return [platformOf(kind, params)].filter(Boolean);
  }

  /* 视频号一天最多发几条（老板 2026-10-25 定的：一天一条）；数的是这只账号今天真发成的条数 */
  const CH_DAY_MAX = 1;
  function channelPostsToday(acc) {
    const bag = bookBagFor(acc.id);
    const arr = Array.isArray(bag.np_pub_log) ? bag.np_pub_log : [];
    const d0 = new Date(); d0.setHours(0, 0, 0, 0);
    const t0 = d0.getTime();
    return arr.filter((e) => e && e.channels && e.channels.ok && Number(e.at) >= t0 && Number(e.at) < t0 + 86400000).length;
  }

  /* 下单闸：这一单要用哪个平台的号、那个号绑没绑。发布单按 params.platform，其余小红书活按 xhs。
     只硬拦「没绑」；错号/没登录由执行器每次开窗现场复核并中止那一单——
     服务器若按上次的错号记账拦单，客户换回正确号后单就永远派不下去，也就没机会重新认号。 */
  function bindingBlock(acc, kind, params) {
    const p = platformOf(kind, params);
    if (!p || !BIND_LABEL[p]) return '';
    const b = bindingsOf(acc)[p];
    if (!b || !(b.uid || b.displayId)) {
      return `这个号还没认${BIND_LABEL[p]}号——打开执行器面板，点「认一下${BIND_LABEL[p]}」再试`;
    }
    return '';
  }

  /* 执行器开窗认完号报上来：只记账 + 记一条日志（错号时后台/网页据此提醒） */
  function reportBindCheck(acc, results, hand) {
    if (!results || typeof results !== 'object') return;
    acc.bind_state = acc.bind_state || {};
    const m = machineOf(hand);
    for (const p of Object.keys(BIND_LABEL)) {
      const r = results[p];
      if (!r || typeof r !== 'object') continue;
      const status = ['ok', 'mismatch', 'loggedout', 'unknown'].includes(String(r.status)) ? String(r.status) : 'unknown';
      const saw = cleanBinding(r.saw);
      acc.bind_state[p] = {
        status, saw: saw || null, at: Number(r.at) || Date.now(),
        handId: m.handId, machine: m.label,
      };
      if (status === 'mismatch' && saw) {
        const b = bindingsOf(acc)[p];
        log('EXT', `⛔ ${(acc && acc.name) || ''}${BIND_LABEL[p]}号对不上：绑的是 ${b ? (b.displayId || b.uid) : '—'}，现在登的是 ${saw.displayId || saw.uid}`);
      }
    }
  }

  /* 配对号：XHD- 开头 + 4 位（易混的 0/O/1/I/L 不进池）——开档位那一刻生成，长期不变。
     全站不重码（生成时拿在册账号碰一遍）。 */
  const CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  function genCode() {
    for (;;) {
      let s = '';
      for (let i = 0; i < 4; i++) s += CODE_ABC[Math.floor(Math.random() * CODE_ABC.length)];
      const code = 'XHD-' + s;
      if (!Object.values(store.accounts || {}).some((a) => a.pairCode === code)) return code;
    }
  }

  /* 把某账号的执行器踢下线（换码 / 发放页操作）：旧机器下一次心跳就知道失效、当场收队；
     在飞的单标作废（它不会再回执了）。返回作废的单数。 */
  async function kick(accId, why) {
    const h = findHandByAccount(accId);
    if (!h) return 0;
    delete store.exec_hands[h.handId];
    dropChain(accId, '执行器被踢下线');
    const n = failInFlight(accId, why);
    log('SRV', `🖐 执行器踢下线：${(store.accounts[accId] || {}).name || accId}（${why}）`);
    await persist();
    return n;
  }

  function publicHand(h) {
    if (!h) return { paired: false, online: false };
    const acc = store.accounts[h.accountId] || {};
    return {
      paired: true, handId: h.handId, name: acc.name || '', phoneTail: (acc.phone || '').slice(-4),
      label: h.label || '', online: online(h), lastSeen: h.lastSeen || 0, createdAt: h.createdAt,
      version: h.version || '', caps: Array.isArray(h.caps) ? h.caps : null,
      tier: accTier(acc), tierRank: rankOf(accTier(acc)),
    };
  }

  /* 队列跑动摘要（2026-11-10）：客户机那本队列账只在本机，公网工作台看不到「正在跑哪个词、
     今天跑过几项、卡在哪」。执行器随播报/回执捎一份上来，这里按账号存最近一份（只留展示要用的字段，剪短）。 */
  function sanitizeBench(b) {
    if (!b || typeof b !== 'object') return null;
    const s = (v, n) => String(v == null ? '' : v).slice(0, n);
    const n = (v) => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
    const item = (x) => (x && typeof x === 'object') ? {
      k: s(x.k, 60), label: s(x.label, 80), scenario: s(x.scenario, 24),
      plat: (x.plat === 'dy') ? 'dy' : 'xhs',
      passId: s(x.passId, 40), passLabel: s(x.passLabel, 40), at: n(x.at),
    } : null;
    const list = (arr, cap, extra) => (Array.isArray(arr) ? arr : []).slice(0, cap)
      .map((x) => Object.assign(item(x) || {}, extra(x && typeof x === 'object' ? x : {})));
    /* 这一趟的整批名单（2026-11-14）：状态只认这五个词，别的当排队中 */
    const planState = (v) => (['wait', 'run', 'skip', 'done', 'err'].includes(v) ? v : 'wait');
    const planNote = (x) => (x && typeof x === 'object') ? {
      i: n(x.i), id: s(x.id, 40), t: s(x.t, 80), st: planState(x.st),
      why: s(x.why, 80), c: n(x.c), s: n(x.s),
      cc: (x.cc == null ? -1 : n(x.cc)), dec: s(x.dec, 80), tm: s(x.tm, 8),
    } : null;
    const plan = (b.plan && typeof b.plan === 'object') ? {
      at: n(b.plan.at), live: !!b.plan.live, done: !!b.plan.done,
      k: s(b.plan.k, 60), label: s(b.plan.label, 80), scenario: s(b.plan.scenario, 24),
      seq: n(b.plan.seq), total: n(b.plan.total), why: s(b.plan.why, 100),
      notes: (Array.isArray(b.plan.notes) ? b.plan.notes : []).slice(0, 240).map(planNote).filter(Boolean),
    } : null;
    return {
      at: n(b.at) || Date.now(),
      running: item(b.running),
      lastStop: (b.lastStop && typeof b.lastStop === 'object')
        ? Object.assign(item(b.lastStop) || {}, { why: s(b.lastStop.why, 100) }) : null,
      done: list(b.done, 20, (x) => ({
        foundN: n(x.foundN), commentN: n(x.commentN), allSkipped: !!x.allSkipped, note: s(x.note, 100),
      })),
      carry: list(b.carry, 8, (x) => ({ day: s(x.day, 20), note: s(x.note, 100) })),
      blocked: list(b.blocked, 8, (x) => ({ why: s(x.why, 100), n: n(x.n) })),
      ...(plan ? { plan } : {}),
    };
  }

  function publicCmd(c, withLog) {
    return {
      id: c.id, kind: c.kind, kindLabel: KIND_LABEL[c.kind] || c.kind, state: c.state,
      params: c.params || {}, createdAt: c.createdAt, sentAt: c.sentAt || 0, doneAt: c.doneAt || 0,
      ok: c.ok, note: c.note || '', detail: c.detail || '',
      log: withLog ? (c.log || '') : '',   // 给人看的日志尾巴（机器那份 detail 不摊给网页）
      needLogin: !!c.needLogin,
    };
  }

  const cmdsOf = (accountId) => Object.values(store.exec_cmds)
    .filter((c) => c.accountId === accountId)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 50)
    .map((c, i) => publicCmd(c, i < 8));   // 只有最近 8 单带日志尾巴（每单最多 3KB，50 单全带上会把轮询拖重）

  /* ── 手上还压着几条活（D 期·下单防连点用）──
     排队中 + 已送达没回执；超 PENDING_STALE_MS 还在飞的当"没派成"，不占名额。 */
  function pendingOf(accountId, now) {
    const t = now || Date.now();
    return Object.values(store.exec_cmds || {}).filter((c) =>
      c.accountId === accountId && (c.state === 'queued' || c.state === 'sent')
      && (t - (c.sentAt || c.createdAt || 0)) < PENDING_STALE_MS);
  }

  /* 手上还有一趟真在跑（已送达没回执）——「排到队尾」的单要等它跑完才许递过去 */
  function inFlightOf(accountId, now) {
    const t = now || Date.now();
    return Object.values(store.exec_cmds || {}).some((c) =>
      c.accountId === accountId && c.state === 'sent' && !c.voided
      && (t - (c.sentAt || c.createdAt || 0)) < PENDING_STALE_MS);
  }

  /* ── 把某账号"在飞"（已送达没回执）的单标作废（换机 / 解绑时用）──
     旧机器不会再回执了，单留着只会挂在"进行中"。注：作废的单不自动重发
     （exec-sched 的对账把带「作废」的记成 done——防重复发到平台）。 */
  function failInFlight(accountId, why) {
    let n = 0;
    for (const c of Object.values(store.exec_cmds || {})) {
      if (c.accountId === accountId && c.state === 'sent') {
        c.state = 'failed'; c.ok = false; c.note = why; c.doneAt = Date.now();
        n++;
      }
    }
    return n;
  }

  /* ── 发笔记单「回话了没」（2026-10-26）──
     派出去的工单，执行器只要报过一条进度 / 回过一次执，就记 wordAt＝接住了。
     两分钟一个字都没有 → 判没接住：单标失败、工单里的大字节清掉、松开防连点（能重派）。 */
  function findSentPub(accountId) {
    let best = null;
    for (const c of Object.values(store.exec_cmds || {})) {
      if (c.accountId !== accountId || c.kind !== 'note_publish' || c.state !== 'sent') continue;
      if (!best || (c.sentAt || 0) > (best.sentAt || 0)) best = c;
    }
    return best;
  }
  function markWord(accountId) {
    const c = findSentPub(accountId);
    if (!c || c.wordAt) return false;
    c.wordAt = Date.now();
    return true;
  }
  function stripCmdFiles(c) {
    const arr = c && c.params && c.params.files;
    if (!Array.isArray(arr)) return false;
    let big = 0;
    const slim = arr.map((f) => {
      if (f && f.b64) { big += String(f.b64).length; return { blobId: f.blobId || '', localKey: f.localKey || '', name: f.name || '', mime: f.mime || '', size: f.size || 0 }; }
      return f;
    });
    if (!big) return false;
    c.params = Object.assign({}, c.params, { files: slim });
    return true;
  }
  function pubNoteIdOf(c) { return String((c && c.params && c.params.note && c.params.note.id) || ''); }
  /* 「等您接手」钉一条：整单没开跑（p 为空——不是某一家发失败） */
  function markPubNostart(acc, noteId) {
    if (!acc || !noteId) return false;
    const bag = bookBagFor(acc.id);
    let stuck = Array.isArray(bag.np_pub_stuck) ? bag.np_pub_stuck.slice() : [];
    stuck = stuck.filter((x) => !(x && String(x.id) === noteId && x.k === 'nostart'));
    stuck.push({ k: 'nostart', id: noteId, p: '', why: '机器人没回话', at: Date.now() });
    bag.np_pub_stuck = stuck;
    return true;
  }
  function clearPubNostart(acc, noteId) {
    if (!acc || !noteId) return false;
    const bag = bookBagFor(acc.id);
    const cur = Array.isArray(bag.np_pub_stuck) ? bag.np_pub_stuck : [];
    const next = cur.filter((x) => !(x && String(x.id) === noteId && x.k === 'nostart'));
    if (next.length === cur.length) return false;
    bag.np_pub_stuck = next;
    return true;
  }

  /* ── 房务定时（exec-sched 每 60 秒叫一次）：派出去很久没回执的单自动作废 ──
     （机器关了/崩了/换了——这单永远不会来回执；标作废，网页上不留"永远在跑"的死单。）
     搜索单单独短时限：执行器那边 15 分钟必收场，再留 5 分钟余量；到点就作废，
     好让用户马上能重新点搜索，不用被「还排着一条没跑完」挡到 6 小时后。 */
  function sweepStale(now) {
    const t = now || Date.now();
    let dirty = false;
    for (const c of Object.values(store.exec_cmds || {})) {
      /* 同一种病、排在队里那版：发笔记单两分钟没人来取，可这台手心跳还在、手上也没别的活在跑
         → 耳朵没在听（长轮询死了）。同样标没接住、松开重派；不留在队里，免得机器回来双发。 */
      if (c.state === 'queued' && c.kind === 'note_publish') {
        if ((t - (c.createdAt || 0)) < PUB_SILENCE_MS) continue;
        const h = findHandByAccount(c.accountId);
        if (!online(h)) continue;                 // 机器本来不在线：正常排着，不催
        const busy = Object.values(store.exec_cmds || {}).some((x) => x !== c && x.accountId === c.accountId && x.state === 'sent');
        if (busy) continue;                       // 手上还有活在跑：排队是正常的
        const acc = store.accounts[c.accountId];
        c.state = 'failed'; c.ok = false;
        c.note = '作废：排了两分钟没被取走（机器人没在听）——可以重派';
        c.doneAt = t;
        c.stalled = true;
        stripCmdFiles(c);
        markPubNostart(acc, pubNoteIdOf(c));
        log('SRV', `🤖 发笔记单排了 ${Math.round((t - (c.createdAt || t)) / 1000)} 秒没人取（心跳在、没别的活在跑）——已标没接住、松开可重派`);
        dirty = true;
        continue;
      }
      if (c.state !== 'sent') continue;
      /* 发笔记单：派出去两分钟一个字都没回来 → 没接住（心跳还在，但没干活）。
         标失败、松开防连点；工作台「等您接手」钉一条，给「🔄 重派」。 */
      if (c.kind === 'note_publish' && !c.wordAt) {
        if ((t - (c.sentAt || c.createdAt || 0)) < PUB_SILENCE_MS) continue;
        const acc = store.accounts[c.accountId];
        c.state = 'failed'; c.ok = false;
        c.note = '作废：派出去两分钟没回话（机器人没接到）——可以重派';
        c.doneAt = t;
        c.stalled = true;
        stripCmdFiles(c);   // 老工单里塞的 b64 一并清掉（省几十 MB）
        markPubNostart(acc, pubNoteIdOf(c));
        log('SRV', `🤖 发笔记单派出去 ${Math.round((t - (c.sentAt || t)) / 1000)} 秒没回话——已标没接住、松开可重派`);
        dirty = true;
        continue;
      }
      /* 搜索单、分段单都按 20 分钟算：2026-11-13 实锤一条分段单回执丢了、挂在「sent」3 小时，
         整台机器所有排期都被它一个人堵死（一个号同时只放一条）。分段单里一串笔记挨着跑，
         最久也就十几分钟；真跑着的会一直往 exec_reports 里播报，所以再看一眼「最近 10 分钟有没有真干活的播报」。
         只认 🤖 开头的行（执行器转过来的干活日志）、而且必须晚于这单派出的时刻——
         「🟢 执行器已就位」这类系统口信不算进度，否则死单会被一次重载刷出来的就位播报救活（11-13 实锤）。 */
      const cp = c.params || {};
      const isSearch = c.kind === 'acquire' && (String(cp.op || '') === 'search' || 'seg' in cp);
      const limit = isSearch ? SEARCH_SWEEP_MS : SWEEP_MS;
      if ((t - (c.sentAt || c.createdAt || 0)) < limit) continue;
      if (isSearch) {
        const ring = (store.exec_reports && store.exec_reports[c.accountId]) || [];
        const sentAt = c.sentAt || c.createdAt || 0;
        let lastWork = 0;
        for (let i = ring.length - 1; i >= 0; i--) {
          const r = ring[i] || {};
          const at = Number(r.at) || 0;
          if (at > sentAt && String(r.text || '').indexOf('🤖') === 0) { lastWork = at; break; }
        }
        if (lastWork && (t - lastWork) < 10 * 60 * 1000) continue;
      }
      c.state = 'failed'; c.ok = false;
      c.note = isSearch
        ? '作废：搜索/分段单 20 分钟没回执、也没播报（执行器卡住或断线了）——可以重新开始'
        : '作废：派出去 3 小时没回执（机器关了 / 断线了）';
      c.doneAt = t;
      log('SRV', `🧹 超时没回执的单自动作废（${KIND_LABEL[c.kind] || c.kind}）`);
      dirty = true;
    }
    return dirty;
  }

  /* ── 搜索链（2026-10-23 确认单）──
     点一次搜索＝只跑「最新」这一类；回执里带着「后面还有哪几类」，服务器记成一串活，
     由 exec-sched 每 60 秒看一次表，约 10 分钟派下一类。一个号同时只有一条链。 */
  function publicChain(accountId) {
    const c = store.exec_chains && store.exec_chains[accountId];
    if (!c) return null;
    return {
      id: c.id, kw: c.kw || '', status: c.status,
      round: c.round || '', roundName: c.roundName || '',
      remain: Array.isArray(c.remain) ? c.remain : [],
      remainNames: Array.isArray(c.remainNames) ? c.remainNames : [],
      nextAt: Number(c.nextAt) || 0, found: Number(c.found) || 0,
      roundFound: Number(c.roundFound) || 0, dayTotal: Number(c.dayTotal) || 0,
      lastNotes: Array.isArray(c.lastNotes) ? c.lastNotes : [],
      stopKind: c.stopKind || '', stopReason: c.stopReason || '',
      startedAt: c.startedAt || 0, updatedAt: c.updatedAt || 0,
    };
  }

  /* 这串活没了：新的搜索/队列开始、停这一趟、解绑、踢下线、熔断——直接撤掉，不弹横幅 */
  function dropChain(accountId, why) {
    const c = store.exec_chains && store.exec_chains[accountId];
    if (!c) return false;
    delete store.exec_chains[accountId];
    if (why) log('SRV', `🧵 撤掉搜索链（${c.kw || ''}）：${why}`);
    return true;
  }

  /* 自动停手：留着这条链和原因，网页顶上据此弹红条/橙条 */
  function stopChain(accountId, kind, reason) {
    const c = store.exec_chains && store.exec_chains[accountId];
    if (!c) return false;
    if (c.status === 'stopped') return false;
    c.status = 'stopped';
    c.stopKind = kind || 'fail';
    c.stopReason = String(reason || '').slice(0, 300);
    c.nextAt = 0;
    c.updatedAt = Date.now();
    log('SRV', `⏹ 搜索链停手（${c.kw || ''}）：${c.stopReason || kind}`);
    return true;
  }

  const guardStopRe = /🛡|账号安全|顺延|静默期|单休|起床/;

  /* 回执落到链上：首轮回执立链；后续每轮把跑完的那一类从队首去掉、约 10 分钟后再派 */
  function applyChainAck(acc, cmd, body) {
    const p = cmd.params || {};
    if (cmd.kind !== 'acquire' || String(p.op || '') !== 'search') return false;
    let d = null;
    try { d = JSON.parse(String(body.detail || '{}')); } catch (_) { d = null; }
    const cur = store.exec_chains && store.exec_chains[acc.id];
    const chained = !!(p.chainId && cur && cur.id === p.chainId);

    if (body.ok) {
      if (!d || typeof d !== 'object') return false;
      if (p.chainId) {
        if (!chained || cur.status === 'stopped') return false;   // 旧链 / 已撤 / 已停：不接
        cur.round = String(d.round || p.scenario || cur.round || '');
        cur.roundName = String(d.roundName || cur.roundName || '');
        /* 后面的类在「派下一类」那一刻就从 remain 里取走了，回执这里不再删 */
        cur.roundFound = Number(d.found) || 0;
        cur.found = (Number(cur.found) || 0) + (Number(d.found) || 0);
        cur.dayTotal = d.dayTotal != null ? (Number(d.dayTotal) || 0) : cur.dayTotal;
        cur.lastNotes = Array.isArray(d.notes) ? d.notes.slice(0, 10) : [];
        cur.updatedAt = Date.now();
        if (cur.remain.length) {
          cur.status = 'waiting';
          cur.nextAt = Date.now() + CHAIN_GAP_MS;
        } else {
          cur.status = 'done'; cur.nextAt = 0;
          log('SRV', `🏁 搜索链跑完：${cur.kw || ''} 共 ${cur.found} 篇（今天共 ${cur.dayTotal} 篇）`);
        }
        return true;
      }
      /* 首轮：只有它是这个号最新那一单搜索才立链（旧单晚到的回执不立） */
      if (store.exec_last_search[acc.id] && store.exec_last_search[acc.id] !== cmd.id) return false;
      const remain = Array.isArray(d.remain) ? d.remain.map(String) : [];
      if (!remain.length) return false;
      const remainNames = Array.isArray(d.remainNames) ? d.remainNames.map(String) : remain.slice();
      store.exec_chains[acc.id] = {
        id: 'chain_' + Math.random().toString(16).slice(2, 10),
        kw: String(d.kw || p.kw || ''), profile: String(p.profile || ''), label: String(p.label || ''),
        status: 'waiting', round: String(d.round || ''), roundName: String(d.roundName || ''),
        roundFound: Number(d.found) || 0,
        remain, remainNames,
        found: Number(d.found) || 0,
        dayTotal: Number(d.dayTotal) || 0,
        lastNotes: Array.isArray(d.notes) ? d.notes.slice(0, 10) : [],
        nextAt: Date.now() + CHAIN_GAP_MS,
        startedAt: Date.now(), updatedAt: Date.now(),
        cmdId: cmd.id, stopKind: '', stopReason: '',
      };
      log('SRV', `🧵 搜索链记下了：${d.kw || p.kw || ''} → 后面还有 ${remainNames.join(' / ')}（约 10 分钟一类）`);
      return true;
    }

    if (!chained || cur.status === 'stopped') return false;
    const note = String(body.note || '搜索没跑起来');
    const kind = body.needLogin ? 'login' : (guardStopRe.test(note) ? 'guard' : 'fail');
    return stopChain(acc.id, kind, note);
  }

  /* 旧链清账：跑完/停手留 3 天给网页看，之后删 */
  function pruneChains(now) {
    const t = now || Date.now();
    let dirty = false;
    for (const accId of Object.keys(store.exec_chains || {})) {
      const c = store.exec_chains[accId];
      if (!c) continue;
      const done = c.status === 'done' || c.status === 'stopped';
      if (done && t - (c.updatedAt || 0) > CHAIN_KEEP_MS) { delete store.exec_chains[accId]; dirty = true; }
    }
    return dirty;
  }


  /* 把一条命令递给"正挂着等"的执行器（可按 handId 定向）。
     真递出去就得记成「已送达」：原先进长轮询这条通路不改状态，单子一直挂在 queued，
     既躲过 sweepStale（只看 sent），又按 6 小时占着防连点名额——搜索卡住时后面点重试一直被挡。 */
  function deliver(cmd, onlyHandId) {
    /* 排到队尾的单（老板在机器正忙时点的那一下）：手上那趟没跑完就先压着，别递过去让人回一句"上一趟还没跑完" */
    const held = cmd && cmd.id ? store.exec_cmds[cmd.id] : null;
    if (held && held.queueBehind && inFlightOf(held.accountId)) return 0;
    let n = 0;
    for (let i = waiters.length - 1; i >= 0; i--) {
      const w = waiters[i];
      if (onlyHandId && w.handId !== onlyHandId) continue;
      waiters.splice(i, 1);
      clearTimeout(w.timer);
      json(w.res, 200, { ok: true, valid: true, cmd });
      n++;
    }
    const rec = cmd && cmd.id ? store.exec_cmds[cmd.id] : null;
    if (n > 0 && rec && rec.state === 'queued') {
      rec.state = 'sent'; rec.sentAt = Date.now();
      persist().catch(() => {});
    }
    return n;
  }

  function checkCred(body) {
    const handId = String(body.handId || '');
    const token = String(body.token || '');
    const h = store.exec_hands[handId];
    if (!h) return { ok: false, reason: '这只手没挂过线（先登录挂线）' };
    if (!h.token || h.token !== token) return { ok: false, reason: '挂线凭据不对（可能已在别处重挂）' };
    const acc = store.accounts[h.accountId];
    if (!acc) return { ok: false, reason: '账号不在了' };
    return { ok: true, h, acc };
  }

  /* 下单（网页手点与服务器排期共用这一条）：
     认活 → 过档位闸 → 找手 → 记一笔 → 在线就当场递（不在线就排着，等它来拉）。
     by：'web'＝网页上点的；'sched'＝排期到点服务器自己下的（流水与实时进度都标 ⏰）。 */
  async function placeOrder(acc, kind, params, by) {
    const tag = by === 'sched' ? 'sched' : 'web';
    if (!(kind in KIND_NEED)) return { ok: false, error: '不认识的活：' + kind };
    /* 获客投哪几个平台：新单从公网本书现读，写进这一单的参数（执行器不再带配置快照）；
       老单还带着 snapshot 的就按老快照走，别被公网默认值盖掉 */
    if (kind === 'acquire' && !Array.isArray(params && params.plats) && !(params && params.snapshot)) {
      const bag = (typeof bookBagFor === 'function' ? bookBagFor(acc.id) : null) || {};
      params = Object.assign({}, params || {}, { plats: platsFromCfg(bag.drain_scan_cfg) });
    }
    const rank = rankOf(accTier(acc));
    /* 档位闸（2026-10-16 起看的是公网那台那张表，含小灶与试用期，不再只比档位数） */
    const gate = canKind(acc, store, kind);
    if (!gate.ok) return { ok: false, error: gate.error };
    /* 全平台闸（2026-10-29）：抖音 / 视频号只在「全平台」档开。
       前三档 / 免费档：发笔记这一单只留小红书；获客里抖音那头按「这趟跳过」处理（跟暂停同一套机制）。
       写稿能选哪几个平台不受影响——那只是出文案，不碰账号。 */
    const feats = featuresFor(acc, store.tier_table).features;
    if (!feats.multiPlatform) {
      if (kind === 'note_publish' && Array.isArray(params && params.platforms)) {
        const keep = params.platforms.filter((x) => String((x && x.platform) || x || '') === 'xhs');
        const dropped = params.platforms.filter((x) => String((x && x.platform) || x || '') !== 'xhs');
        if (!keep.length) return { ok: false, error: '抖音 / 视频号要「全平台版（699）」才发——这一单先发小红书，或升级后再发' };
        if (dropped.length) {
          params = Object.assign({}, params, { platforms: keep, platform: 'xhs' });
          log('SRV', `🔒 全平台闸：抖音/视频号没开（当前「${accTier(acc)}」）——这单只发小红书：${acc.name}`);
        }
      } else if (kind === 'acquire' && acquirePlats(params).includes('douyin')) {
        const targets0 = acquirePlats(params);
        if (targets0.every((p) => p === 'douyin')) return { ok: false, error: '抖音获客要「全平台版（699）」才跑——这一档只做小红书' };
        const prev = Array.isArray(params && params.skipPlats) ? params.skipPlats.map(String) : [];
        if (!prev.includes('dy')) prev.push('dy');
        params = Object.assign({}, params, { skipPlats: prev });
        log('SRV', `🔒 全平台闸：抖音获客没开（当前「${accTier(acc)}」，要「全平台」档）——这趟只跑小红书：${acc.name}`);
      }
    }
    /* 暂停闸（2026-10-25）：只挡以后的新单，在飞的不动。
       发笔记按家算：把暂停的那家从这单里剔掉（恢复后只补没发成的），全暂停才不派。
       获客按「这份队列派给哪几个平台」算：某一头暂停 / 没认号 → 只跳过那一头（记进 skipPlats），
       另一头照跑；几个平台全跳过才不派。 */
    if (kind === 'note_publish' && Array.isArray(params && params.platforms)) {
      const paused = new Set(pausedOf(acc, kind, params));
      if (paused.size) {
        const keep = params.platforms.filter((x) => !paused.has(String((x && x.platform) || x || '')));
        if (!keep.length) return { ok: false, paused: true, error: pauseMsg(kind, [...paused]) };
        params = Object.assign({}, params, {
          platforms: keep,
          platform: String((keep[0] && keep[0].platform) || keep[0] || 'xhs'),
        });
        log('SRV', `⏸ 暂停跳过（${[...paused].map((p) => PAUSE_LABEL[p] || p).join('、')}）：发笔记 → ${acc.name}`);
      }
    } else if (kind === 'acquire') {
      const targets = acquirePlats(params);
      const st = platformPauseOf(acc);
      const binds = bindingsOf(acc);
      const lost = targets.filter((p) => {
        if (st[p]) return true;
        const b = binds[p];
        return !(b && (b.uid || b.displayId));
      });
      if (lost.length === targets.length) {
        const pausedP = lost.filter((p) => st[p]);
        const noBindP = lost.filter((p) => !st[p]);
        if (!noBindP.length) return { ok: false, paused: true, error: pauseMsg(kind, pausedP) };
        const names = noBindP.map((p) => BIND_LABEL[p] || p).join('、');
        const also = pausedP.length ? `（另外${pausedP.map((p) => BIND_LABEL[p] || p).join('、')}这头老板暂停着）` : '';
        return { ok: false, error: `这份队列要跑${names}，但这个号还没认${names}号——打开执行器面板，点「认一下${names}」再试${also}` };
      }
      if (lost.length) {
        /* 执行器/队列那边平台叫 xhs / dy，这里翻译过去；这趟只跑没被跳过的那几头
           （前面「全平台闸」可能已经塞了 dy，别把它盖掉） */
        const add = lost.map((p) => (p === 'douyin' ? 'dy' : p));
        const merged = Array.isArray(params.skipPlats) ? params.skipPlats.map(String) : [];
        add.forEach((x) => { if (!merged.includes(x)) merged.push(x); });
        params = Object.assign({}, params, { skipPlats: merged });
        log('SRV', `⏸ 这趟跳过（${lost.map((p) => (BIND_LABEL[p] || p) + (st[p] ? '暂停' : '没认号')).join('、')}）：获客 → ${acc.name}`);
      }
    } else {
      const paused = pausedOf(acc, kind, params);
      if (paused.length) return { ok: false, paused: true, error: pauseMsg(kind, paused) };
    }
    /* 视频号一天一条（2026-10-25 老板定的）：今天已经发成过一条 → 这单把视频号剔掉、别家照发；
       只剩视频号一家时直接不派，并说明原因。到点自动发的第二天自然就放开了。 */
    if (kind === 'note_publish' && platformsOf(kind, params).indexOf('channels') >= 0) {
      const used = channelPostsToday(acc);
      if (used >= CH_DAY_MAX) {
        const keepP = platformsOf(kind, params).filter((p) => p !== 'channels');
        if (!keepP.length) {
          return { ok: false, error: `视频号一天只发一条——今天已经发过 ${used} 条了，明天再发` };
        }
        const arr = Array.isArray(params.platforms)
          ? params.platforms.filter((x) => String((x && x.platform) || x || '') !== 'channels')
          : keepP.map((p) => ({ platform: p }));
        params = Object.assign({}, params, { platforms: arr, platform: keepP[0] });
        log('SRV', `📵 视频号今天已发过 ${used} 条（一天一条）——这趟跳过它，只发 ${keepP.map((p) => PAUSE_LABEL[p] || p).join('、')}：${acc.name}`);
      }
    }
    /* 平台认号闸（2026-10-26 起三家都认号）：没认上的那头从这单里剔掉、别家照发；
       全都没认才拒。错号/没登录由执行器每次开窗现场复核，同样只跳过那一头。 */
    if (kind === 'note_publish' && Array.isArray(params && params.platforms)) {
      const ps = platformsOf(kind, params);
      const binds = bindingsOf(acc);
      const unbound = ps.filter((p) => {
        const b = binds[p];
        return !(b && (b.uid || b.displayId));
      });
      if (unbound.length) {
        const names = unbound.map((p) => BIND_LABEL[p] || p).join('、');
        const keep = params.platforms.filter((x) => unbound.indexOf(String((x && x.platform) || x || '')) < 0);
        if (!keep.length) {
          return { ok: false, error: `这单要发${ps.map((p) => BIND_LABEL[p] || p).join('＋')}，但${names}还没认号——打开执行器面板点「认一下${names}」再试` };
        }
        params = Object.assign({}, params, {
          platforms: keep,
          platform: String((keep[0] && keep[0].platform) || keep[0] || 'xhs'),
        });
        log('SRV', `⏭ 没认号跳过（${names}）：发笔记 → ${acc.name}`);
      }
    }
    /* 获客单的绑号闸在上面按平台逐个算过了（没绑的那头只跳过，两头都不行才拒） */
    if (kind !== 'acquire') {
      const bindErr = bindingBlock(acc, kind, params);
      if (bindErr) return { ok: false, error: bindErr };
    }
    const h = findHandByAccount(acc.id);
    if (!h) return { ok: false, error: '还没挂执行器——先下载装上、登录挂线' };
    /* 版本闸：这台电脑上的执行器必须和公网发出去的那个包同版本，不同就不派 */
    const needVer = expectedHandVersion();
    if (needVer && String(h.version || '') !== needVer) {
      log('SRV', `⛔ 拒派（执行器 ${h.version || '旧版'} ≠ 要求 ${needVer}）：${KIND_LABEL[kind] || kind} → ${acc.name}`);
      return { ok: false, error: `这台电脑上的执行器是 ${h.version ? 'v' + h.version : '旧版'}，公网现在要 v${needVer}——打开扩展页点「重新加载」；还不行就重装最新执行器再派` };
    }
    if (!handSupports(h, kind, params)) {
      log('SRV', `⛔ 拒派（执行器 ${h.version || '旧版'} 不会）：${KIND_LABEL[kind] || kind} → ${acc.name}`);
      return { ok: false, error: `这只执行器的版本太旧，不会「${KIND_LABEL[kind] || kind}」这个动作——在客户机上重新装最新执行器再派` };
    }
    /* 「去登录」这一单（2026-11-04）：网页点红标 → 让那台电脑打开登录页等人扫码。
       不看档位、不看暂停、不看认号（号坏了正是要点它的时候）；但要求那台电脑当场连着——
       不在线点了也没人开页面，别留一条永远跑不了的单；正在跑别的活时先不插队（免得登录页顶掉干活窗口）。 */
    if (kind === 'relogin') {
      if (!online(h)) return { ok: false, error: '那台电脑的执行器现在没连上——在它浏览器右上角点开执行器图标，连上再点这一下' };
      const busy = pendingOf(acc.id).some((c) => c && c.kind !== 'relogin');
      if (busy) return { ok: false, error: '那台电脑正在干活——等这一趟跑完再点去登录' };
    }
    /* 下单防连点（D 期）：同类活还排着一条就不重复排；手上压着的活最多 PENDING_CAP 条。
       （排期自动下单不会撞这道闸——exec-sched 只在账号"没有在飞的单"时才派。）
       2026-11-06 单脑搬家：机器正跑着时手点「开始」＝排到队尾（那一下带 queueBehind），
       正在跑的那段不许打断，但同一类可以排一条在后面；队尾同时只许排一条。 */
    const pending = pendingOf(acc.id);
    const key = orderKey(kind, params);
    const behind = !!(params && params.queueBehind);
    const same = pending.filter((c) => orderKey(c.kind, c.params) === key);
    if (!behind && same.length) {
      const label = KIND_LABEL[kind] || kind;
      return { ok: false, error: `「${label}」还排着一条没跑完——等它跑完再点（不重复下单）` };
    }
    if (behind) {
      if (pending.some((c) => c.queueBehind && c.state === 'queued')) {
        return { ok: false, error: '已经排着一条了（同时只排一条）——等它跑完再点' };
      }
      if (same.some((c) => c.state === 'queued')) {
        const label = KIND_LABEL[kind] || kind;
        return { ok: false, error: `「${label}」还排着一条没跑完——等它跑完再点（不重复下单）` };
      }
    }
    if (pending.length >= PENDING_CAP) {
      return { ok: false, error: `手上排的活太多了（最多 ${PENDING_CAP} 条没跑完）——等跑完再点` };
    }
    /* 派单不扛整段视频的字节（2026-10-26）：网页若还把素材当 b64 塞进来（老页面 / 后备路），
       这里先转成服务器素材编号，工单里只留编号——几十 MB 的 b64 会把派单撑爆，
       执行器那头卡死、连回执都不给（10-26 那单就是这么没动静的）。转不成才照旧带 b64。 */
    if (kind === 'note_publish' && Array.isArray(params && params.files) && typeof ctx.putBlobBuf === 'function') {
      const conv = [];
      let moved = 0;
      for (const f of params.files) {
        if (f && f.b64 && !f.blobId) {
          try {
            const buf = Buffer.from(String(f.b64), 'base64');
            const bid = ctx.putBlobBuf(buf, f.mime || 'application/octet-stream', f.name || 'file', acc.id);
            if (bid) {
              moved++;
              conv.push({ blobId: bid, localKey: f.localKey || '', name: f.name || 'file', mime: f.mime || 'application/octet-stream', size: buf.length });
              continue;
            }
          } catch (_) {}
        }
        conv.push(f);
      }
      if (moved) {
        params = Object.assign({}, params, { files: conv });
        log('SRV', `📦 派单素材转托管：${moved} 件只带编号（带字节的工单太重，执行器接不住）`);
      }
    }
    /* 新单进来：把这条片先前那条「机器人没回话」收掉（老板点的就是重派，钉子该跟着新单走） */
    if (kind === 'note_publish') clearPubNostart(acc, String((params && params.note && params.note.id) || ''));
    const id = 'cmd_' + Math.random().toString(16).slice(2, 10) + Date.now().toString(16).slice(-6);
    /* 新的搜索 / 队列开始 → 先把旧的那串活撤掉，不叠两条；记下这是这个号最新一单，旧单晚到的回执不立新链 */
    const op = String((params && params.op) || 'round');
    if (kind === 'acquire' && !(params && params.chainId) && (op === 'search' || op === 'round')) {
      store.exec_last_search[acc.id] = id;
      dropChain(acc.id, '新的搜索/队列开始了');
    }
    const cmd = {
      id, accountId: acc.id, handId: h.handId, kind, params: params || {}, state: 'queued', createdAt: Date.now(), by: tag,
      queueBehind: !!(params && params.queueBehind),   // 手点在机器正忙时下的单：排到队尾，等手上那趟跑完
    };
    /* 手点排到队尾时，网页要说清"前面还有几条"（2026-11-06：点了不置灰，排到最后） */
    const ahead = cmd.queueBehind ? pending.length : 0;
    store.exec_cmds[id] = cmd;
    trimCmds();
    if (tag === 'sched') reportBy(acc.id, `⏰ 排期到点自动下单：${KIND_LABEL[kind] || kind}`);
    else log('WEB', `🖱 下单：${acc.name} → ${KIND_LABEL[kind] || kind}`);
    await persist();
    const handed = deliver({ id, type: 'run', kind, params: cmd.params, tier: accTier(acc), tierRank: rank, edition: editionOf(acc, store) }, h.handId);   // 在线就当场送达；忙时 queueBehind 那单先压着
    return { ok: true, cmdId: id, delivered: handed > 0, ahead };
  }

  /* 发布回执落账（2026-10-24 并行批）：执行器在 detail 里带的是每家各自的结果
     [{platform, ok, url, pending, needLogin, needPerm, needVerify, msg}]——
     ① 记「最近发过」流水（每家一格）；② 发成的家记进 np_pub_sent（部分成功只补没成的）；
     ③ 只在「这单要发的每家都发成」时才把篇标「已发」；④ 卡住的家进「等您接手」，发成的家收掉旧卡点。 */
  async function recordPublishAck(acc, cmd) {
    if (!cmd || cmd.kind !== 'note_publish') return false;
    let d = null;
    try { d = JSON.parse(String(cmd.detail || '')); } catch (_) { return false; }
    const list = d && Array.isArray(d.platforms) ? d.platforms : null;
    if (!list || !list.length) return false;
    const id = String((cmd.params && cmd.params.note && cmd.params.note.id) || '');
    if (!id) return false;
    const bag = bookBagFor(acc.id);
    const now = Date.now();
    const key = String(((cmd.params || {}).sched || {}).lineKey || '');
    const entry = { at: now, id, key };
    list.forEach((r) => {
      const p = String((r && r.platform) || '');
      if (!p) return;
      if (r.stopped) return;   // 被「⏹ 停这一趟」叫停的不算没上成（不记流水、不留卡点）
      if (r.ok) entry[p] = { ok: true, url: r.url || '' };
      else if (r.pending) entry[p] = { pending: true };
      else if (r.needLogin) entry[p] = { needLogin: true };
      else if (r.needPerm) entry[p] = { needPerm: true };
      else if (r.needVerify) entry[p] = { ok: false, needVerify: true, msg: r.msg || '' };
      else if (r.skip) entry[p] = { skip: true, msg: r.msg || '' };   // 认号没过的平台这趟跳过：别家照发，这头等认上号再补
      else if (r.prep) entry[p] = { prep: true };
      else entry[p] = { ok: false, msg: r.msg || '', audit: r.audit || null, scan: r.scan || null };
    });
    if (Object.keys(entry).length > 3) bag.np_pub_log = [entry].concat(Array.isArray(bag.np_pub_log) ? bag.np_pub_log : []).slice(0, 50);

    const sent = Object.assign({}, (bag.np_pub_sent && typeof bag.np_pub_sent === 'object') ? bag.np_pub_sent : {});
    const one = Object.assign({}, (sent[id] && typeof sent[id] === 'object') ? sent[id] : {});
    list.forEach((r) => { if (r && r.ok) one[String(r.platform)] = { ok: true, url: r.url || '', at: now }; });
    if (Object.keys(one).length) sent[id] = one; else delete sent[id];
    bag.np_pub_sent = sent;

    /* 卡点：发成的家收掉；没发成的家按四态钉上（执行器进度接口先到的话这里是补齐） */
    let stuck = Array.isArray(bag.np_pub_stuck) ? bag.np_pub_stuck.slice() : [];
    /* 真回执到了 → 先前那条「机器人没回话」自动收掉（它终究是开了工） */
    stuck = stuck.filter((x) => !(x && String(x.id) === id && x.k === 'nostart'));
    const drop = (p) => { stuck = stuck.filter((x) => !(x && String(x.id) === id && String(x.p) === p)); };
    list.forEach((r) => {
      const p = String((r && r.platform) || '');
      if (!p) return;
      drop(p);
      if (r.stopped) return;
      let k = '';
      if (r.ok || r.prep || r.skip) k = '';
      else if (r.pending) k = 'pending';
      else if (r.needVerify) k = 'verify';
      else if (r.needLogin) k = 'login';
      else if (r.needPerm) k = 'perm';
      else k = 'fail';
      if (k) stuck.push({ k: k, id: id, p: p, why: r.msg || '', at: now, tabId: r.tabId, windowId: r.windowId });
    });
    bag.np_pub_stuck = stuck;

    const targets = platformsOf('note_publish', cmd.params);
    const allOk = targets.length > 0 && targets.every((p) => list.some((r) => String(r.platform) === p && r.ok));
    const notes = Array.isArray(bag.np_notes) ? bag.np_notes : [];
    const note = notes.find((n) => n && String(n.id) === id);
    if (note && allOk) {
      note.status = '已发';
      note.statusAt = Object.assign({}, note.statusAt || {}, { '已发': now });
      note.pub = Object.assign({}, note.pub || {});
      /* 一家是上一趟补成的、一家是这一趟：链接都得回档案（one 是合并后的已发账） */
      Object.keys(one).forEach((p) => {
        const rec = one[p] || {};
        note.pub[p] = { url: rec.url || '', at: Number(rec.at) || now };
      });
      delete bag.np_pub_sent[id];
    }
    return true;
  }

  /* 排期模块（exec-sched.mjs）的挂载点：主程序建好它之后挂进来——
     ① 老板侧的「排期立刻看一次表」有地方调；② 模块反过来用上面的 placeOrder/reportBy 下单报信。 */
  let schedRef = null;
  function attachSched(s) { schedRef = s; }

  function isAdmin(req) {
    const pass = readEnv().adminPass;
    if (pass) return String(req.headers['x-admin-pass'] || '') === pass;
    const ip = ctx.clientIp(req);
    return ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip);
  }

  /* 配置版本：按账本里那几把钥匙的原文算哈希（不解密，心跳每 15 秒都能算）。
     客户机拿它跟自己缓存的那版比，不一样就重刷。 */
  function execConfigVersion(accountId) {
    const bag = (typeof ctx.bookBagFor === 'function' ? ctx.bookBagFor(accountId) : null) || {};
    const raw = {};
    for (const k of EXEC_CFG_KEYS) if (k in bag && k !== 'drain_queue') raw[k] = bag[k];   // 队列每走一步都在变，别算进配置指纹
    return createHash('sha256').update(JSON.stringify(raw)).digest('hex').slice(0, 16);
  }

  /* 返回 true＝已处理；false＝不归我管（交回主程序） */
  async function handle(path, body, req, res) {
    ensure();

    /* ── 执行器侧 ─────────────────────────────────────────────── */
    if (path === '/api/exec/pair') {
      const ip = ctx.clientIp(req);
      /* 配对号试错闸（D 期·限流）：与网页登录共用同一本 IP 账——试错太多次先歇一会 */
      if (ctx.authGate && ctx.authGate.blocked(ip)) {
        return done(res, 200, { ok: false, error: '配对号试错太多次了——歇 15 分钟再试' });
      }
      const code = String(body.code || '').trim().toUpperCase();
      const acc = code ? Object.values(store.accounts).find((a) => (a.pairCode || '') === code) : null;
      if (!acc) {
        if (ctx.authGate) ctx.authGate.fail(ip);
        return done(res, 200, { ok: false, error: '配对号不对——照抄网页上你账号那行里的那串（注册就有，点一下能复制）' });
      }
      if (ctx.authGate) ctx.authGate.ok(ip);
      /* 演示号只逛不真跑：不给挂线——公用的号挂上真电脑就变成替来人发平台动作了 */
      if (acc.kind === 'demo') {
        return done(res, 200, { ok: false, error: '演示号不能挂执行器（只用来逛）——注册自己的号，用你那行里的配对号挂' });
      }
      const tier = accTier(acc);
      if (rankOf(tier) < 1) {
        return done(res, 200, { ok: false, error: '这个号还没到能装执行器的档位（239 起）——打开网页的「装执行器」页看看怎么开通（网址后加 /setup）' });
      }
      const old = findHandByAccount(acc.id);
      if (old) {
        delete store.exec_hands[old.handId];
        log('SRV', `这把号重挂：${acc.name} 旧手（${old.handId.slice(0, 8)}）作废`);
        const killed = failInFlight(acc.id, '作废：这台已换机重挂，这单交给新机器了');
        if (killed) log('SRV', `🧹 换机重挂：${acc.name} 旧机器在飞的 ${killed} 单标作废`);
      }
      const handId = 'hand_' + Math.random().toString(16).slice(2, 10) + Date.now().toString(16).slice(-6);
      const token = Math.random().toString(16).slice(2, 18) + Math.random().toString(16).slice(2, 10);
      const h = {
        handId, accountId: acc.id, token, createdAt: Date.now(), lastSeen: Date.now(),
        label: String(body.label || '').slice(0, 40), ua: String(body.ua || '').slice(0, 120),
        version: String(body.version || '').slice(0, 32), caps: normalizeCaps(body.caps) || [],
      };
      store.exec_hands[handId] = h;
      log('EXT', `🔗 执行器挂线：${acc.name}（${tier}档 · ${h.version ? 'v' + h.version : '旧版未报版本'} · ${h.caps.length} 项能力）`);
      await persist();
      return done(res, 200, { ok: true, handId, token, account: { name: acc.name }, bindings: bindingsOf(acc), serverName: '客满来 · 服务器', tier, tierRank: rankOf(tier), edition: editionOf(acc, store), rulesVersion: rulesPack().version, configVersion: execConfigVersion(acc.id), expectVersion: expectedHandVersion() });
    }

    /* 认号（执行器侧）：挂线后各平台各认一次；空着＝绑上，同一个＝刷新，不同＝拒绝（换绑只能老板做） */
    if (path === '/api/exec/bind') {
      const c = checkCred(body);
      if (!c.ok) return done(res, 200, { ok: false, error: c.reason });
      const r = bindPlatform(c.acc, body.platform, body.binding);
      /* 读到的号和绑的不一样：记下来，网页/后台据此提醒（不自动换绑） */
      if (r.mismatch) {
        const m = machineOf(c.h);
        c.acc.bind_state = c.acc.bind_state || {};
        c.acc.bind_state[String(body.platform)] = {
          status: 'mismatch', saw: cleanBinding(body.binding), at: Date.now(),
          handId: m.handId, machine: m.label,
        };
      }
      await persist();
      return done(res, 200, Object.assign({ bindings: bindingsOf(c.acc) }, r));
    }

    /* 客户本人换号（执行器面板「换成这个号」2026-11-18）：跟网页那条走同一套——
       新号只认最近一次认号读到的那个，不让人手填；24 小时 3 次、在飞单作废、留换号记录都在 switchBinding 里。 */
    if (path === '/api/exec/switch-binding') {
      const c = checkCred(body);
      if (!c.ok) return done(res, 200, { ok: false, error: c.reason });
      const platform = String(body.platform || 'xhs');
      const bs = (c.acc.bind_state || {})[platform] || {};
      if (bs.status !== 'mismatch' || !bs.saw) {
        return done(res, 200, { ok: false, error: '还没读到你现在登录的号——先在那行点一次「认一下」' });
      }
      const r = await switchBinding(c.acc, platform, bs.saw, c.h);
      return done(res, 200, r);
    }

    /* 认号结果（执行器开窗认完报上来）：只记账，不拦单；错号在网页顶上提醒 */
    if (path === '/api/exec/bind-report') {
      const c = checkCred(body);
      if (!c.ok) return done(res, 200, { ok: false, error: c.reason });
      reportBindCheck(c.acc, body.results, c.h);
      await persist();
      return done(res, 200, { ok: true, bindState: bindStateOf(c.acc) });
    }

    if (path === '/api/exec/prompts') {
      const c = checkCred(body);
      if (!c.ok) return done(res, 200, { ok: false, valid: false, error: c.reason });
      const pack = rulesPack();
      if (!Object.keys(pack.prompts).length) return done(res, 200, { ok: false, error: '服务器还没装提示词库' });
      return done(res, 200, { ok: true, version: pack.version, prompts: pack.prompts });
    }

    /* 配置下发：客户机每个动作开跑前先来这儿刷一遍（本机只当缓存）。
       公网账本里没有的 key 就不发——客户机按默认值走，不拿本机旧设置顶上去。 */
    if (path === '/api/exec/config') {
      const c = checkCred(body);
      if (!c.ok) return done(res, 200, { ok: false, valid: false, error: c.reason });
      const bag = (typeof ctx.bookBagFor === 'function' ? ctx.bookBagFor(c.acc.id) : null) || {};
      const items = {};
      const warnings = [];
      for (const k of EXEC_CFG_KEYS) {
        if (!(k in bag) || bag[k] === undefined || bag[k] === null) continue;
        let v = bag[k];
        if (EXEC_CFG_ENC.has(k)) {
          v = await unlockBagValue(bag, v);
          if (v === undefined) { warnings.push(k + ' 解不开，先按客户机缓存走'); continue; }
        }
        items[k] = JSON.parse(JSON.stringify(v));
      }
      if (items.config && typeof items.config === 'object' && items.config.ai) {
        delete items.config.ai.apiKey;
        delete items.config.ai.fallbackApiKey;
      }
      const version = execConfigVersion(c.acc.id);
      return done(res, 200, Object.assign({ ok: true, version, fetchedAt: Date.now() }, items, warnings.length ? { warnings } : null));
    }

    if (path === '/api/exec/heartbeat') {
      const c = checkCred(body);
      if (!c.ok) return done(res, 200, { ok: true, valid: false, reason: c.reason, killed: !!store.exec_killed });
      c.h.lastSeen = Date.now();
      /* 版本/能力随心跳续报（升级后不用重挂也能让服务器认出新手） */
      if (body.version) c.h.version = String(body.version).slice(0, 32);
      const caps = normalizeCaps(body.caps);
      if (caps) c.h.caps = caps;
      const pending = Object.values(store.exec_cmds).filter((x) => x.accountId === c.acc.id && x.state === 'queued').length;
      /* stopAt 带上：执行器正忙着跑活时没挂长轮询，"停这一趟"推不进去——靠心跳补，
         执行器按时间戳去重（比自己记住的那个新才动手），不会重复触发。 */
      return done(res, 200, { ok: true, valid: true, killed: !!store.exec_killed, tier: accTier(c.acc), tierRank: rankOf(accTier(c.acc)), pending, stopAt: c.h.stopAt || 0, pauseOn: !!c.h.pauseOn, pauseAt: c.h.pauseAt || 0, edition: editionOf(c.acc, store), rulesVersion: rulesPack().version, configVersion: execConfigVersion(c.acc.id), expectVersion: expectedHandVersion() });
    }

    if (path === '/api/exec/poll') {
      const c = checkCred(body);
      if (!c.ok) return done(res, 200, { ok: true, valid: false, reason: c.reason, cmd: null });
      c.h.lastSeen = Date.now();
      /* 版本对不上：一条都不派（已经排着的老单也先压着，等客户换回正确版本再来拉）。
         长轮询照常挂住 25 秒，执行器不会在这儿空转。 */
      const needVer = expectedHandVersion();
      const verMismatch = !!needVer && String(c.h.version || '') !== needVer;
      /* 有排队中的活就先发（拉取即发）。
         排队期间这只手换了旧版/能力对不上：不会的活当场作废，不硬派（换手 12A）。 */
      /* 「排到队尾」的单：手上那趟还在跑就先不给它（等回执落地后下一轮拉取自然接上） */
      const busy = inFlightOf(c.acc.id);
      const queued = Object.values(store.exec_cmds)
        .filter((x) => !verMismatch && x.accountId === c.acc.id && x.state === 'queued')
        .filter((x) => !(x.queueBehind && busy))
        .sort((a, b) => a.createdAt - b.createdAt);
      let next = null;
      let dropped = false;
      for (const q of queued) {
        if (handSupports(c.h, q.kind, q.params)) { next = q; break; }
        q.state = 'failed'; q.ok = false;
        q.note = '这只执行器的版本太旧，不会这个动作（服务器没派）'; q.doneAt = Date.now();
        log('SRV', `⛔ 排队里的活作废（执行器 ${c.h.version || '旧版'} 不会）：${KIND_LABEL[q.kind] || q.kind} → ${c.acc.name}`);
        dropped = true;
      }
      if (dropped) persist();
      if (next) {
        next.state = 'sent'; next.sentAt = Date.now();
        log('SRV', `📤 下单送达（${KIND_LABEL[next.kind] || next.kind}）→ ${c.acc.name}`);
        persist();
        return done(res, 200, { ok: true, valid: true, edition: editionOf(c.acc, store), rulesVersion: rulesPack().version, configVersion: execConfigVersion(c.acc.id), expectVersion: needVer, cmd: { id: next.id, type: 'run', kind: next.kind, params: next.params || {}, tier: accTier(c.acc), tierRank: rankOf(accTier(c.acc)), edition: editionOf(c.acc, store) } });
      }
      const w = { res, timer: null, handId: c.h.handId };
      w.timer = setTimeout(() => {
        const i = waiters.indexOf(w);
        if (i >= 0) waiters.splice(i, 1);
        json(res, 200, { ok: true, valid: true, cmd: null, edition: editionOf(c.acc, store), rulesVersion: rulesPack().version, configVersion: execConfigVersion(c.acc.id), expectVersion: needVer, versionMismatch: verMismatch });
      }, HOLD_MS);
      waiters.push(w);
      req.on('close', () => {
        const i = waiters.indexOf(w);
        if (i >= 0) { waiters.splice(i, 1); clearTimeout(w.timer); }
      });
      return true;
    }

    /* 队列那本账（2026-11-13）：机器只执行，公网那本才是真源。
       op='get' → 整本给它；否则整本收下（机器开跑一行 / 翻完一篇 / 一行跑完都会推一次）。 */
    if (path === '/api/exec/queue') {
      const c = checkCred(body);
      if (!c.ok) return done(res, 200, { ok: false, error: c.reason });
      const bag = (typeof ctx.bookBagFor === 'function' ? ctx.bookBagFor(c.acc.id) : null) || {};
      if (String(body.op || '') === 'get') {
        const q0 = bag.drain_queue;
        return done(res, 200, { ok: true, queue: (q0 && typeof q0 === 'object') ? JSON.parse(JSON.stringify(q0)) : null, at: (q0 && Number(q0.__at)) || 0 });
      }
      const q = body.queue;
      if (!q || typeof q !== 'object' || Array.isArray(q)) return done(res, 200, { ok: false, error: '队列格式不对' });
      let out;
      try { out = JSON.parse(JSON.stringify(q)); } catch (_) { return done(res, 200, { ok: false, error: '队列带不上来' }); }
      out.__at = Date.now();
      bag.drain_queue = out;
      await persist();
      return done(res, 200, { ok: true, at: out.__at });
    }

    if (path === '/api/exec/ack') {
      const c = checkCred(body);
      if (!c.ok) return done(res, 200, { ok: false, error: c.reason });
      const cmd = store.exec_cmds[String(body.cmdId || '')];
      if (!cmd || cmd.accountId !== c.acc.id) return done(res, 200, { ok: false, error: '没这个单' });
      const wasVoided = !!cmd.voided;   // 「停这一趟」已经作废过：迟到的回执只落结果，不再把搜索链拉起来
      cmd.state = body.ok ? 'done' : 'failed';
      cmd.ok = !!body.ok;
      cmd.note = String(body.note || '').slice(0, 300);
      cmd.detail = String(body.detail || '').slice(0, 2000);
      /* 给人看的那份日志尾巴（不是 JSON）：网页画逐篇记录/这一趟干了什么用它，不去摊机器那份 detail */
      cmd.log = String(body.log || '').slice(0, 3000);
      /* 队列跑动摘要跟着回执一起落地（这一单跑完，队列里的「今天跑过」要立刻跟上） */
      const ab = sanitizeBench(body.bench);
      if (ab) store.exec_bench[c.acc.id] = ab;
      /* 登录过期：这一单失败，但要让网页醒目提醒「去扫码」——执行器那边已经停手了 */
      cmd.needLogin = !body.ok && !!body.needLogin;
      cmd.doneAt = Date.now();
      /* 这一单收尾了：暂停旗子跟着落地（下一单从"跑着"开始，别一上线就停住） */
      if (c.h) { c.h.pauseOn = false; c.h.pauseAt = 0; }
      /* 发布单：按 detail 里每家各自的结果落账（流水 / 已发 / 补发账 / 等您接手） */
      try { await recordPublishAck(c.acc, cmd); } catch (e) { log('SRV', '发布回执落账失败：' + ((e && e.message) || e)); }
      /* AI 客服私信：把「真发出去几条」落成按天的账（数据看板第 4 个数用它；
         订单流水只留 200 单，剪掉就补不回来了，不能直接当账）
         低意向被拦、私信受限没发成的，执行器回 ok=false，这里不计。 */
      if (body.ok && cmd.kind === 'leads' && String((cmd.params || {}).op || '') === 'dm') {
        let n = 0;
        try { const d = JSON.parse(String(body.detail || '')); n = Number(d && d.sent) || 0; } catch (_) {}
        if (!n) n = Array.isArray((cmd.params || {}).people) ? cmd.params.people.length : (cmd.params && cmd.params.person ? 1 : 0);
        if (n > 0) {
          const dmBag = bookBagFor(c.acc.id);
          const dmLog = Array.isArray(dmBag.ai_dm_log) ? dmBag.ai_dm_log : (dmBag.ai_dm_log = []);
          dmLog.push({ at: cmd.doneAt || Date.now(), n: n, id: cmd.id });
          if (dmLog.length > 2000) dmLog.splice(0, dmLog.length - 2000);
        }
      }
      /* 搜索链：首轮立链 / 后续轮推进 / 失败停手（网页从 /api/exec/orders 的 chain 读） */
      if (!wasVoided) applyChainAck(c.acc, cmd, body);
      log('EXT', `${body.ok ? '✅' : '⚠️'} 回执（${KIND_LABEL[cmd.kind] || cmd.kind}）：${c.acc.name}${cmd.note ? ' — ' + cmd.note : ''}${cmd.needLogin ? '（要扫码登录）' : ''}`);
      await persist();
      return done(res, 200, { ok: true });
    }

    if (path === '/api/exec/report') {
      const c = checkCred(body);
      if (!c.ok) return done(res, 200, { ok: false, error: c.reason });
      const text = String(body.text || '').slice(0, 300);
      log('EXT', `${c.acc.name}：${text}`);
      /* 网页上那根"实时进度"从这个按账号的环形账读（不用去翻全站事件流水） */
      const ring = (store.exec_reports[c.acc.id] = store.exec_reports[c.acc.id] || []);
      ring.push({ t: stamp(), at: Date.now(), text });   // at：毫秒时刻，网页按它认「是不是今天的」
      if (ring.length > REPORT_KEEP) ring.splice(0, ring.length - REPORT_KEEP);
      const rb = sanitizeBench(body.bench);
      if (rb) store.exec_bench[c.acc.id] = rb;
      markWord(c.acc.id);   // 这只手出声了＝接住了（发笔记单不再判「没回话」）
      await persist();
      return done(res, 200, { ok: true });
    }

    /* 🖊 每一篇的「正文＋读到的评论＋为什么这么决定」快照（2026-11-05）。
       和进度播报分两本账：播报是一行行日志，快照是一篇篇记录——老板要按篇回看、判断哪些该评。 */
    if (path === '/api/exec/notesnap') {
      const c = checkCred(body);
      if (!c.ok) return done(res, 200, { ok: false, error: c.reason });
      const s = (body.snap && typeof body.snap === 'object') ? body.snap : null;
      if (!s) return done(res, 200, { ok: false, error: '缺快照' });
      const clip = (v, n) => String(v == null ? '' : v).slice(0, n);
      const clipNum = (v, max) => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(max, Math.round(n))) : 0; };
      const snap = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        t: stamp(), at: Date.now(),
        noteId: clip(s.noteId, 64),
        title: clip(s.title, 120),
        scenario: clip(s.scenario, 24),
        mode: clip(s.mode, 24),
        body: clip(s.body, 4000),
        bodyLen: clipNum(s.bodyLen, 100000),
        totalComments: clipNum(s.totalComments, 10000),
        comments: (Array.isArray(s.comments) ? s.comments : []).slice(0, 10).map(x => ({
          a: clip(x && x.a, 24),
          t: clip(x && x.t, 120),
          l: clip(x && x.l, 24),
          rp: clip(x && x.rp, 24),
          hot: !!(x && x.hot),
        })),
        hotNames: (Array.isArray(s.hotNames) ? s.hotNames : []).slice(0, 20).map(x => clip(x, 24)),
        readErr: clip(s.readErr, 80),
        decide: clip(s.decide, 200),
        reason: clip(s.reason, 300),
        sent: clipNum(s.sent, 100),
        noteComment: clip(s.noteComment, 200),
        replies: (Array.isArray(s.replies) ? s.replies : []).slice(0, 20).map(x => ({
          a: clip(x && x.a, 24),
          t: clip(x && x.t, 120),
        })),
        result: clip(s.result, 24),
        // 🧠 先挖后评的笔记层结论（老板要回看「这篇为什么评/不评」）
        noteReview: (s.noteReview && typeof s.noteReview === 'object') ? {
          matched: clip(s.noteReview.matched, 12),
          verdict: clip(s.noteReview.verdict, 12),
          reason: clip(s.noteReview.reason, 200),
          fallback: !!s.noteReview.fallback,
          action: clip(s.noteReview.action, 12),
          text: clip(s.noteReview.text, 80),
          why: clip(s.noteReview.why, 160),
        } : null,
        ts: Number(s.ts) || Date.now(),
      };
      const ring = (store.exec_note_snaps[c.acc.id] = store.exec_note_snaps[c.acc.id] || []);
      ring.push(snap);
      if (ring.length > NOTE_SNAP_KEEP) ring.splice(0, ring.length - NOTE_SNAP_KEEP);
      markWord(c.acc.id);
      await persist();
      return done(res, 200, { ok: true });
    }

    /* 🧾 执行器认出来的「别再碰她」作者递上来（2026-11-28，判「作者自营带货」/「这篇打不开」时自动记）。
       为什么写在这本账而不是本机：配置真源是公网这一份，客户机每次动作前都会被它盖掉——
       记在这儿，老板在客户配置页一眼看得见拦了谁、凭什么，一行删得掉，version 一变所有机器下一趟自动跟上。
       只收「只拦不盯」这两档（系统不许自己新开一个要盯的人），且必须带可引用的依据。 */
    if (path === '/api/exec/watchadd') {
      const c = checkCred(body);
      if (!c.ok) return done(res, 200, { ok: false, error: c.reason });
      const e = (body.entry && typeof body.entry === 'object') ? body.entry : null;
      if (!e) return done(res, 200, { ok: false, error: '缺条目' });
      const sc = String(e.scenario || '').trim();
      if (sc !== 'selfsell' && sc !== 'blocked') return done(res, 200, { ok: false, error: '只接受「只拦不盯」这两档，要盯人请老板自己在名单里加' });
      const url = String(e.k || '').trim();
      if (!/^https?:\/\/[^/]*xiaohongshu\.com\/user\/profile\/[^/?#]+/.test(url) && !/^name:.+/.test(url)) {
        return done(res, 200, { ok: false, error: '要博主主页链接（或 name:昵称）' });
      }
      const why = String(e.why || '').replace(/\s+/g, ' ').trim().slice(0, 200);
      if (!why) return done(res, 200, { ok: false, error: '没有依据（原话／挂载），不自动记' });
      const bag = bookBagFor(c.acc.id);
      const cfg = (bag.drain_scan_cfg && typeof bag.drain_scan_cfg === 'object') ? bag.drain_scan_cfg : {};
      const list = Array.isArray(cfg.accounts) ? cfg.accounts : [];
      const pidOf = (u) => { const m = String(u || '').match(/\/user\/profile\/([^/?#]+)/); return m ? m[1] : ''; };
      const pid = pidOf(url);
      const nm = String(e.name || '').trim().slice(0, 40);
      const hit = list.find((a) => a && ((pid && pidOf(a.k) === pid) || (!pid && nm && String(a.name || '') === nm)));
      if (hit) {
        // 已经在名单里：只补依据，不改老板挑的那一档（他改成「蹲人」自有他的道理）
        if (!hit.why) hit.why = why;
        if (hit.auto === undefined) hit.auto = 'ai';
        await persist();
        return done(res, 200, { ok: true, dup: true });
      }
      if (list.length >= 40) return done(res, 200, { ok: false, error: '名单已到 40 条，先让老板清一清再自动记' });
      list.push({ k: url, name: nm, on: true, scenario: sc, auto: 'ai', why });
      cfg.accounts = list;
      bag.drain_scan_cfg = cfg;
      log('EXT', `${c.acc.name}：🧾 自动记进「盯的账号」（${sc === 'blocked' ? '⛔ 屏蔽咱了' : '🧾 只拦不盯'}）${nm || pid || url}——${why.slice(0, 60)}`);
      await persist();
      return done(res, 200, { ok: true, count: list.length });
    }

    /* 发布进度（2026-10-24 并行批）：执行器每走一步 POST 一次，服务器直接写进这只账号的小账本——
     * 网页工作台读的是同一本（np_pub_live / np_pub_runs / np_pub_stuck），不用另开一套通道。
     * body：{ live?:{...}|null, run?:{...}, stuckOps?:[{op:'add'|'clear', id, p, it?}],
     *         dy?:{ last?:{...}, leads?:[{key,...}] } }
     * dy（2026-10-25）：抖音获客一轮跑完回传——浏览器那只手只负责"看见并记下"，
     *   账记在这儿，网页工作台的「抖音」页签读同一本（与小红书的结果各记各的，不混）。 */
    if (path === '/api/exec/progress') {
      const c = checkCred(body);
      if (!c.ok) return done(res, 200, { ok: false, error: c.reason });
      const bag = bookBagFor(c.acc.id);
      if ('live' in body) bag.np_pub_live = (body.live && typeof body.live === 'object') ? body.live : null;
      if (body.dy && typeof body.dy === 'object') {
        const dy = body.dy;
        if (dy.last && typeof dy.last === 'object') {
          bag.dy_drain_last = Object.assign({ plat: 'dy' }, dy.last);
        }
        const add = Array.isArray(dy.leads) ? dy.leads.slice(0, 200) : [];
        if (add.length) {
          const cur = Array.isArray(bag.dy_leads) ? bag.dy_leads : [];
          const seen = new Set();
          cur.forEach((x) => { if (x && x.key) seen.add(String(x.key)); });
          const fresh = [];
          for (const x of add) {
            if (!x || !x.key || seen.has(String(x.key))) continue;
            seen.add(String(x.key));
            fresh.push(Object.assign({ plat: 'dy' }, x));
          }
          if (fresh.length) bag.dy_leads = fresh.concat(cur).slice(0, 500);
        }
      }
      if (body.run && typeof body.run === 'object') {
        const runs = Array.isArray(bag.np_pub_runs) ? bag.np_pub_runs : [];
        runs.unshift(body.run);
        bag.np_pub_runs = runs.slice(0, 3);
      }
      /* 💬 评论/灌水记录回传（11-04）：评论是在客户浏览器里发的，明细本来只落在客户机那本账上，
         网页「笔记池 → 💬 评论记录 / 💧 灌水历史」读的是服务器这本——不搬过来就是空的。
         只做"合并不覆盖"：同一句（时间＋笔记＋人＋话术）算一条，网页那边清空后不会又被旧数据灌回来
         （客户端只回传最近 200 条，本机清掉后自然也不再有）。 */
      if (body.water && typeof body.water === 'object') {
        const w = body.water;
        if (Array.isArray(w.logs) && w.logs.length) {
          const cur = Array.isArray(bag.watering_logs) ? bag.watering_logs : [];
          const keyOf = (x) => {
            const ts = Number((x && x.ts) || 0);
            const base = [String((x && x.noteUrl) || ''), String((x && x.author) || ''), String((x && x.comment) || ''), String((x && x.replyText) || '')].join('|');
            if (!base.replace(/\|/g, '')) return '';
            return ts ? (ts + '|' + base) : ('c|' + base);
          };
          const seen = new Set(cur.map(keyOf));
          const fresh = [];
          for (const x of w.logs.slice(0, 300)) {
            if (!x || typeof x !== 'object') continue;
            const k = keyOf(x);
            if (!k || seen.has(k)) continue;
            seen.add(k);
            fresh.push({
              noteUrl: String(x.noteUrl || '').slice(0, 500),
              noteTitle: String(x.noteTitle || '').slice(0, 200),
              author: String(x.author || '').slice(0, 100),
              comment: String(x.comment || '').slice(0, 800),
              replyText: String(x.replyText || '').slice(0, 800),
              source: x.source === 'batch' ? 'batch' : 'manual',
              ts: Number(x.ts) || Date.now(),
            });
          }
          if (fresh.length) {
            /* 🗓 每天回了多少条：明细只留最近 500 条，看板光数明细会把月合计顶死在 500，
               所以另记一本按天的累计数（这本不跟明细裁）。头一次到这儿先拿现有明细补一遍旧的。 */
            const dayKey = (ts) => {
              const d = new Date(Number(ts) || Date.now());
              return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
            };
            let wd = (bag.watering_daily && typeof bag.watering_daily === 'object' && !Array.isArray(bag.watering_daily))
              ? bag.watering_daily : null;
            if (!wd) {
              wd = {};
              cur.forEach((x) => {
                const ts = Number(x && x.ts);
                if (ts) { const k = dayKey(ts); wd[k] = (Number(wd[k]) || 0) + 1; }
              });
            }
            fresh.forEach((x) => { const k = dayKey(x.ts); wd[k] = (Number(wd[k]) || 0) + 1; });
            /* 留最近 90 天：够管月看板，也不让这本一直长 */
            bag.watering_daily = Object.fromEntries(
              Object.entries(wd).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 90),
            );
            bag.watering_logs = fresh.concat(cur).sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0)).slice(0, 500);
          }
        }
        if (w.hist && typeof w.hist === 'object' && !Array.isArray(w.hist)) {
          const cur = (bag.auto_water_history && typeof bag.auto_water_history === 'object' && !Array.isArray(bag.auto_water_history))
            ? bag.auto_water_history : {};
          for (const k of Object.keys(w.hist).slice(0, 300)) {
            const r = w.hist[k];
            if (!r || typeof r !== 'object') continue;
            cur[String(k)] = {
              title: String(r.title || '').slice(0, 200),
              url: String(r.url || '').slice(0, 500),
              status: String(r.status || '').slice(0, 40),
              author: String(r.author || '').slice(0, 100),
              comment: String(r.comment || '').slice(0, 800),
              replyText: String(r.replyText || '').slice(0, 800),
              wateredAt: Number(r.wateredAt) || Date.now(),
            };
          }
          const keep = Object.entries(cur)
            .sort((a, b) => (Number(b[1].wateredAt) || 0) - (Number(a[1].wateredAt) || 0))
            .slice(0, 300);
          bag.auto_water_history = Object.fromEntries(keep);
        }
        /* 🤖 AI 回评日账：客户机是按天累计的数，这里按天取大的那个（重传/重装都不会越加越多） */
        if (w.aiCs && typeof w.aiCs === 'object' && !Array.isArray(w.aiCs)) {
          const cur = (bag.ai_cs_daily && typeof bag.ai_cs_daily === 'object' && !Array.isArray(bag.ai_cs_daily))
            ? bag.ai_cs_daily : {};
          for (const k of Object.keys(w.aiCs).slice(0, 400)) {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(String(k))) continue;
            const r = w.aiCs[k];
            if (!r || typeof r !== 'object') continue;
            const n = Math.max(0, Number(r.notif_reply) || 0);
            if (!n) continue;
            const old = Math.max(0, Number((cur[k] || {}).notif_reply) || 0);
            cur[String(k)] = Object.assign({}, cur[k] || {}, { notif_reply: Math.max(old, n) });
          }
          const keep = Object.entries(cur).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 400);
          bag.ai_cs_daily = Object.fromEntries(keep);
        }
      }
      if (Array.isArray(body.stuckOps)) {
        let stuck = Array.isArray(bag.np_pub_stuck) ? bag.np_pub_stuck.slice() : [];
        for (const op of body.stuckOps.slice(0, 20)) {
          if (!op || typeof op !== 'object') continue;
          const id = String(op.id || ''); const p = String(op.p || '');
          if (!id) continue;
          stuck = stuck.filter((x) => !(x && String(x.id) === id && String(x.p) === p));
          if (op.op === 'add' && op.it && op.it.k) stuck.push(Object.assign({}, op.it, { id: id, p: p, at: Number(op.it.at) || Date.now() }));
        }
        bag.np_pub_stuck = stuck;
      }
      markWord(c.acc.id);   // 有进度回来＝接住了
      await persist();
      return done(res, 200, { ok: true });
    }

    /* AI 出门口：执行器自己不落 AI Key——获客/客服那些"要 AI 说话"的动作
     * 一律把 system/user 发到这儿，由服务器拿 .env 里的真 Key 出网、把内容回给执行器。
     * 客户浏览器永远见不到真 Key（与网页侧"标记 Key 出门换真身"是同一条规矩）。 */
    if (path === '/api/exec/ai') {
      const c = checkCred(body);
      if (!c.ok) return done(res, 200, { ok: false, error: c.reason });
      if (typeof ctx.aiChat !== 'function') return done(res, 200, { ok: false, error: '服务器还没配 AI 出网（server/.env 里填 AI_API_KEY）' });
      const system = String(body.system || '');
      const user = String(body.user || '');
      if (!system && !user) return done(res, 200, { ok: false, error: '空的 AI 请求' });
      /* 城市只认账号规划（2026-11-22）：执行器可能跑着旧代码、本机缓存也可能是旧城市，
         出口这一关按账号规划的「基础配置」统一改写；笔记正文在 user 里，只动开头那行【城市】，不碰正文。 */
      const bag = (typeof ctx.bookBagFor === 'function' ? ctx.bookBagFor(c.acc.id) : null) || {};
      const planCity = String((((bag.config || {}).myCity || {}).city) || '').trim();
      const fixSys = (s) => planCity ? String(s || '')
        .replace(/^(\s*)【城市】[^\n]*$/gm, (m, sp) => sp + '【城市】' + planCity)
        .replace(/我的城市：[^（(\n]{1,12}/g, () => '我的城市：' + planCity)
        .replace(/就在[^，。\n]{1,12}做这一行/g, () => '就在' + planCity + '做这一行') : String(s || '');
      const sysOut = fixSys(system);
      const usrOut = planCity
        ? user.replace(/^(\s*)【城市】[^\n]*$/gm, (m, sp) => sp + '【城市】' + planCity)
        : user;
      try {
        const r = await ctx.aiChat({ system: sysOut, user: usrOut, maxTokens: Number(body.maxTokens) || 0, accountName: c.acc.name });
        log('EXT', `🤖 代出网 AI（${c.acc.name}）：${String(usrOut).replace(/\s+/g, ' ').slice(0, 40)}…`);
        return done(res, 200, { ok: true, content: String((r && r.content) || ''), usage: (r && r.usage) || {} });
      } catch (e) {
        return done(res, 200, { ok: false, error: '服务器 AI 出网失败：' + ((e && e.message) || e) });
      }
    }

    /* 素材取回（执行器侧）：排期自动下单那类单子只带 blobId——网页交的料由服务器代管
     * （data/blobs/），执行器揣着挂线凭据来这儿把原图/原片取回去（只能拿自己账号的）。 */
    if (path === '/api/exec/blob') {
      const c = checkCred(body);
      if (!c.ok) return done(res, 200, { ok: false, error: c.reason });
      if (typeof ctx.getBlob !== 'function') return done(res, 200, { ok: false, error: '服务器没配素材仓' });
      const b = await ctx.getBlob(String(body.blobId || ''));
      if (!b) return done(res, 200, { ok: false, error: '素材不在服务器上了（可能清过）' });
      if (b.acc && b.acc !== c.acc.id) return done(res, 200, { ok: false, error: '这个素材不是这只账号的' });
      return done(res, 200, { ok: true, name: b.name || '', mime: b.m || 'application/octet-stream', b64: b.buf.toString('base64') });
    }

    /* 同上，但直接给原始二进制（2026-10-26）：几十 MB 的片走 b64 要多背三分之一、还看不出进度。
       执行器优先走这口，老服务器没这口它自己会回落到 /api/exec/blob。 */
    if (path === '/api/exec/blob-raw') {
      const c = checkCred(body);
      if (!c.ok) return done(res, 200, { ok: false, error: c.reason });
      if (typeof ctx.getBlob !== 'function') return done(res, 200, { ok: false, error: '服务器没配素材仓' });
      const b = await ctx.getBlob(String(body.blobId || ''));
      if (!b) return done(res, 200, { ok: false, error: '素材不在服务器上了（可能清过）' });
      if (b.acc && b.acc !== c.acc.id) return done(res, 200, { ok: false, error: '这个素材不是这只账号的' });
      const buf = b.buf;
      res.writeHead(200, {
        'Content-Type': b.m || 'application/octet-stream',
        'Content-Length': String(buf.length),
        'Cache-Control': 'no-store',
      });
      res.end(buf);
      return true;
    }

    /* ── 网页侧（登录会话）────────────────────────────────────── */
    if (path === '/api/exec/order') {
      const acc = resolveAccount(req);
      if (!acc) return done(res, 200, { ok: false, error: '先登录', demo: 'need-account' });
      /* 演示号不派活：网页这侧先把口子堵上（挂线口也拦了演示号） */
      if (acc.kind === 'demo') return done(res, 200, { ok: false, error: DEMO_NO_EXEC_MSG, demo: 'readonly-foundation' });
      const r = await placeOrder(acc, String(body.kind || ''), body.params || {}, 'web');
      /* 新一单开跑：把上一趟留下的暂停旗子清掉（不然机器人一上线就停在原地） */
      if (r && r.ok && String(body.kind || '') === 'acquire') {
        const h0 = findHandByAccount(acc.id);
        if (h0) { h0.pauseOn = false; h0.pauseAt = 0; }
      }
      return done(res, 200, r);
    }

    /* 逐篇记录点开再看正文/评论（网页侧）：只取一条，按 id 找 */
    if (path === '/api/exec/notesnap/get') {
      const acc = resolveAccount(req);
      if (!acc) return done(res, 200, { ok: false, error: '先登录', demo: 'need-account' });
      const id = String(body.id || '');
      /* 不带 id、带 all：一次把最近这批全文给出去（网页上「复制逐篇记录」用，点一次才取） */
      if (!id && body.all) {
        const arr = (store.exec_note_snaps[acc.id] || []).slice(-60);
        return done(res, 200, { ok: true, snaps: arr });
      }
      const s = id ? (store.exec_note_snaps[acc.id] || []).find(x => x && x.id === id) : null;
      if (!s) return done(res, 200, { ok: false, error: '这条记录已经不在了（服务器只留最近一批）' });
      return done(res, 200, { ok: true, snap: s });
    }

    /* 🧩 评论场景卡（2026-11-19）：卡在网页面板上改，执行器按号取——两边读的同一份。
       网页侧保存认 cookie；执行器取卡认 handId+token。只存卡本身，不在这里解读。 */
    if (path === '/api/exec/cards/save') {
      const acc = resolveAccount(req);
      if (!acc) return done(res, 200, { ok: false, error: '先登录', demo: 'need-account' });
      const list = (Array.isArray(body.cards) ? body.cards : [])
        .filter(c => c && typeof c === 'object' && String(c.id || '').trim())
        .slice(0, 40)
        .map(c => {
          const clip = (v, n) => String(v == null ? '' : v).slice(0, n);
          return {
            id: clip(c.id, 24),
            name: clip(c.name, 80),
            when: clip(c.when, 300),
            types: (Array.isArray(c.types) ? c.types : []).slice(0, 8).map(x => clip(x, 20)),
            ex: (Array.isArray(c.ex) ? c.ex : []).slice(0, 6).map(x => clip(x, 120)),
            branches: (Array.isArray(c.branches) ? c.branches : []).slice(0, 8).map(b => ({
              cond: clip(b && b.cond, 160),
              goal: clip(b && b.goal, 160),
              who: clip(b && b.who, 20),
              say: (Array.isArray(b && b.say) ? b.say : []).slice(0, 6).map(s => ({
                angle: clip(s && s.angle, 20),
                text: clip(s && s.text, 160),
              })),
            })),
            forbid: clip(c.forbid, 200),
            mat: clip(c.mat, 200),
            src: (Array.isArray(c.src) ? c.src : []).slice(0, 6).map(x => clip(x, 20)),
          };
        });
      store.exec_comment_cards = store.exec_comment_cards || {};
      store.exec_comment_cards[acc.id] = { cards: list, at: Date.now() };
      persist();
      return done(res, 200, { ok: true, count: list.length });
    }

    if (path === '/api/exec/cards/get') {
      const c = checkCred(body);
      if (!c.ok) return done(res, 200, { ok: false, error: c.reason });
      const rec = (store.exec_comment_cards || {})[c.acc.id] || null;
      return done(res, 200, {
        ok: true,
        cards: (rec && Array.isArray(rec.cards)) ? rec.cards : null,
        at: (rec && Number(rec.at)) || 0,
      });
    }

    if (path === '/api/exec/orders') {
      const acc = resolveAccount(req);
      if (!acc) return done(res, 200, { ok: false, error: '先登录', demo: 'need-account' });
      const h = findHandByAccount(acc.id);
      const clip = (v, n) => String(v == null ? '' : v).slice(0, n);
      return done(res, 200, {
        ok: true, killed: !!store.exec_killed,
        expectVersion: expectedHandVersion(),   /* 公网发出去的包是什么版本（网页可拿来提醒升级） */
        hand: publicHand(h),
        bindings: bindingsOf(acc),   // 两个平台各绑的哪个号（没绑的＝null）
        bindState: bindStateOf(acc), // 最近一次开窗认号的结果：ok / mismatch / loggedout / unknown
        pause: platformPauseOf(acc), // 老板按了两头的暂停没有：{xhs:{at}|null, douyin:{at}|null}
        orders: cmdsOf(acc.id),
        botPause: { on: !!(h && h.pauseOn), at: (h && h.pauseAt) || 0 },   // 工作台上的「暂停/继续」（不是平台暂停）
        chain: publicChain(acc.id),   // 搜索链：这一轮 / 后面还有哪几类 / 下一类几点 / 停手原因
        bench: store.exec_bench[acc.id] || null,   // 队列跑动摘要（哪个词正在跑/今天跑过几项/卡在哪）
        /* 队列那本账最后一笔书面时间（2026-11-13）：机器每走一步推一次，网页按它重画队列条 */
        qAt: (function () {
          const bag = (typeof ctx.bookBagFor === 'function' ? ctx.bookBagFor(acc.id) : null) || {};
          const q = bag.drain_queue;
          return (q && Number(q.__at)) || 0;
        })(),
        reports: (store.exec_reports[acc.id] || []).slice(-REPORT_KEEP),   // 网页上那根实时进度
        /* 逐篇记录只发「目录」：正文/评论另点开再取（全量塞进 8 秒一次的轮询会把慢网拖死） */
        noteSnaps: (store.exec_note_snaps[acc.id] || []).slice(-60).map(s => ({
          id: s.id, at: s.at, t: s.t, title: s.title, decide: s.decide, reason: s.reason,
          mode: s.mode, sent: s.sent, bodyLen: s.bodyLen, totalComments: s.totalComments, readErr: s.readErr,
          /* 每篇的「笔记层结论」小摘要：大V/竞对 · 有没有话题 · 本篇怎么做（正文/原因另点开取全文） */
          noteReview: (s.noteReview && typeof s.noteReview === 'object') ? {
            matched: clip(s.noteReview.matched, 12),
            verdict: clip(s.noteReview.verdict, 12),
            reason: clip(s.noteReview.reason, 200),
            fallback: !!s.noteReview.fallback,
            action: clip(s.noteReview.action, 12),
            text: clip(s.noteReview.text, 80),
            why: clip(s.noteReview.why, 160),
          } : null,
        })),
      });
    }

    /* 「解绑这台电脑」（D 期·网页点）：把这只手摘掉——旧电脑丢了 / 换机前先摘线。
       旧机器下一次心跳对账就知道自己失效了、当场收队（exec-shell 在凭据失效时会 workStop）；
       在飞的单标作废（它不会再回执了）。之后随时可以在新机器上重新挂线。 */
    if (path === '/api/exec/unpair') {
      const acc = resolveAccount(req);
      if (!acc) return done(res, 200, { ok: false, error: '先登录', demo: 'need-account' });
      const h = findHandByAccount(acc.id);
      if (!h) return done(res, 200, { ok: true, already: true });
      delete store.exec_hands[h.handId];
      dropChain(acc.id, '网页解绑了这台电脑');
      const killed = failInFlight(acc.id, '作废：网页解绑了这台电脑，这单不跑了');
      log('WEB', `🖐 网页解绑了「${acc.name}」的执行器（旧手作废${killed ? '，在飞 ' + killed + ' 单标作废' : ''}）`);
      await persist();
      return done(res, 200, { ok: true, killed });
    }

    /* 「⏹ 停这一趟」（网页上点）——只停当前这一趟活，不熔断、不摘线。
     * 长轮询正挂着就当场送达；执行器忙着跑活（没挂着）就等它下一次心跳对账时补——所以心跳回包也带 stop 标记。 */
    if (path === '/api/exec/stop') {
      const acc = resolveAccount(req);
      if (!acc) return done(res, 200, { ok: false, error: '先登录', demo: 'need-account' });
      const h = findHandByAccount(acc.id);
      if (!h) return done(res, 200, { ok: false, error: '还没挂执行器' });
      h.stopAt = Date.now();
      h.pauseOn = false; h.pauseAt = 0;      // 停比暂停大：停下去就不留暂停旗子
      dropChain(acc.id, '手动「停这一趟」（不弹横幅）');
      /* 还没派出去的单也一并作废：点了停，就不能等执行器一上线又把这几单跑起来 */
      let dropped = 0;
      for (const c of Object.values(store.exec_cmds || {})) {
        if (c.accountId !== acc.id || c.state !== 'queued') continue;
        c.state = 'failed'; c.ok = false;
        c.note = '作废：网页点了「停这一趟」，这单还没派出去就不跑了';
        c.doneAt = Date.now();
        dropped++;
      }
      /* ★ 已经派出去、但早就不会回执的单（执行器重载/关窗打断）也一起作废：
         不然网页会一直拿它算「正在跑」，按钮卡在「停止」，再点开就变成误停。 */
      const killed = failInFlight(acc.id, '作废：点了「停这一趟」，这一单已经没人接着跑、不会再有回执');
      for (const c of Object.values(store.exec_cmds || {})) {
        if (c.accountId === acc.id && c.state === 'failed' && c.note && c.note.indexOf('作废：点了「停这一趟」') === 0) c.voided = true;
      }
      const n = deliver({ type: 'stop', reason: '网页点了「停这一趟」', at: h.stopAt }, h.handId);
      log('WEB', `⏹ 网页让「${acc.name}」停这一趟（${n ? '当场送达' : '等心跳补'}${dropped ? '，撤掉还没派的 ' + dropped + ' 单' : ''}${killed ? '，作废在飞的 ' + killed + ' 单' : ''}）`);
      await persist();
      return done(res, 200, { ok: true, delivered: n, dropped, killed });
    }

    /* 「⏸ 暂停 / ▶ 继续」（网页工作台上点）——只让机器人停在下一个检查点，不结束这一趟、不丢队列进度。
     * 与「停」同一条送达路：长轮询挂着就当场送；执行器忙着跑活就靠心跳补（按 pauseAt 去重）。 */
    if (path === '/api/exec/pause') {
      const acc = resolveAccount(req);
      if (!acc) return done(res, 200, { ok: false, error: '先登录', demo: 'need-account' });
      const h = findHandByAccount(acc.id);
      if (!h) return done(res, 200, { ok: false, error: '还没挂执行器' });
      const on = body.on === undefined ? true : !!body.on;
      h.pauseOn = on;
      h.pauseAt = Date.now();
      const n = deliver({
        type: 'pause', on: on, at: h.pauseAt,
        reason: on ? '网页点了「暂停」' : '网页点了「继续」',
      }, h.handId);
      log('WEB', `${on ? '⏸' : '▶'} 网页让「${acc.name}」${on ? '暂停' : '继续'}（${n ? '当场送达' : '等心跳补'}）`);
      await persist();
      return done(res, 200, { ok: true, delivered: n, on });
    }

    /* ── 老板侧 ──────────────────────────────────────────────── */
    if (path === '/api/exec/order-all') {
      if (!isAdmin(req)) return done(res, 403, { ok: false, error: '要管理员口令' });
      const cmds = Object.values(store.exec_cmds || {})
        .sort((a, b) => b.createdAt - a.createdAt).slice(0, 40)
        .map((c) => Object.assign(publicCmd(c), { by: c.by || 'web', accountName: (store.accounts[c.accountId] || {}).name || '' }));
      return done(res, 200, {
        ok: true, killed: !!store.exec_killed,
        hands: Object.values(store.exec_hands || {}).map(publicHand),
        cmds,
        log: store.exec_log.slice(-120),
      });
    }
    /* 发放页的「停这一趟」：认账号（老板侧口令口），与网页侧同一个停令通道 */
    if (path === '/api/exec/admin-stop') {
      if (!isAdmin(req)) return done(res, 403, { ok: false, error: '要管理员口令' });
      const acc = Object.values(store.accounts).find((a) => a.id === String(body.accountId || ''));
      if (!acc) return done(res, 200, { ok: false, error: '没这个号' });
      const h = findHandByAccount(acc.id);
      if (!h) return done(res, 200, { ok: false, error: '这个号还没挂执行器' });
      h.stopAt = Date.now();
      dropChain(acc.id, '老板在发放页点了「停这一趟」（不弹横幅）');
      const killed = failInFlight(acc.id, '作废：点了「停这一趟」，这一单已经没人接着跑、不会再有回执');
      for (const c of Object.values(store.exec_cmds || {})) {
        if (c.accountId === acc.id && c.state === 'failed' && c.note && c.note.indexOf('作废：点了「停这一趟」') === 0) c.voided = true;
      }
      const n = deliver({ type: 'stop', reason: '老板在发放页点了「停这一趟」', at: h.stopAt }, h.handId);
      log('WEB', `⏹ 老板让「${acc.name}」停这一趟（${n ? '当场送达' : '等心跳补'}${killed ? '，作废在飞的 ' + killed + ' 单' : ''}）`);
      await persist();
      return done(res, 200, { ok: true, delivered: n });
    }
    if (path === '/api/exec/kill' || path === '/api/exec/unkill') {
      if (!isAdmin(req)) return done(res, 403, { ok: false, error: '要管理员口令' });
      const on = path.endsWith('/kill');
      store.exec_killed = on;
      if (on) for (const accId of Object.keys(store.exec_chains || {})) dropChain(accId, '一键熔断');
      log('WEB', on ? '🖱 一键熔断' : '🖱 解除熔断');
      const n = deliver({ type: on ? 'lock' : 'unlock', reason: on ? '服务器一键熔断' : '服务器解除熔断' });
      log('SRV', `📢 ${on ? '熔断' : '解冻'}指令已送达 ${n} 个在线的执行器`);
      await persist();
      return done(res, 200, { ok: true, delivered: n, killed: on });
    }

    /* 排期到点：立刻看一次表（不等下一个 60 秒节拍；验收/运维用） */
    if (path === '/api/exec/sched-tick') {
      if (!isAdmin(req)) return done(res, 403, { ok: false, error: '要管理员口令' });
      if (!schedRef || typeof schedRef.tickNow !== 'function') return done(res, 200, { ok: false, error: '排期模块没挂上' });
      const r = await schedRef.tickNow();
      return done(res, 200, Object.assign({ ok: true }, r || {}));
    }

    return false;
  }

  function trimCmds() {
    const all = Object.values(store.exec_cmds);
    if (all.length <= CMD_KEEP) return;
    all.sort((a, b) => a.createdAt - b.createdAt);
    for (const c of all.slice(0, all.length - CMD_KEEP)) delete store.exec_cmds[c.id];
  }

  return {
    handle,
    api: {
      placeOrder,                 // 排期模块下单走这条（与网页手点同一链）
      report: reportBy,           // 排期模块往实时进度圈塞行
      attachSched,                // 主程序把排期模块挂上来（sched-tick 口要用）
      sweepStale,                 // D 期房务：超时没回执的单自动作废（exec-sched 每钩叫一次）
      findHandByAccount,
      online,
      accTier,
      rankOf,
      genCode,                    // 开档位那一刻发一个没人用的新码（主程序 set-tier 用）
      kick,                       // 把某账号的执行器踢下线（换码用）
      /* 平台认号（2026-10-23）：名单页/网页读绑定，老板换绑走 clearBinding */
      bindingsOf,
      bindStateOf,
      bindPlatform,
      clearBinding,
      switchBinding,              // 客户本人换号（网页/执行器面板上认到别的号时点确认）
      switchesOf,                 // 换号记录（后台名单页读）
      switchCountOf,              // 换号总次数（名单行标「换过 N 次」）
      bindLabel: BIND_LABEL,
      /* 分平台暂停（2026-10-25）：后台读写，排期/下单共用同一份判断 */
      platformPauseOf,
      pausedOf,
      setPlatformPause,
      pauseLabel: PAUSE_LABEL,
      pausePlats: PAUSE_PLATS,
      pauseWhat: PAUSE_WHAT,
      checkCred,                  // 云端出片口认扩展发来的挂线凭据（handId+token）走这一份
      /* 搜索链：排期模块推进/清账用（失败停在链上，网页从 chain 读原因） */
      chainOf: publicChain,
      stopChain,
      dropChain,
      pruneChains,
      chainGapMs: CHAIN_GAP_MS,
    },
  };
}
