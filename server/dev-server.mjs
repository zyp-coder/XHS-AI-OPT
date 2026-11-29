/* 服务器试用 demo · 本机开发服务器
 * v0（第 1 步 · 2026-10-12）：只管把 web/ 端出来。
 * v1（第 2 步 · 2026-10-13）：+ 存储真读真写（data/store.json：内存做真源、改动串行原子落盘）。
 * v2（第 3 步 · 2026-10-13）：+ 后台副本上岗——server/bg/ 里的 background.js 副本在假浏览器
 *     环境（bg-env.mjs）里真跑；/api/action 按白名单放行（诊断&配置 / 发笔记那批纯 AI+存储动作），
 *     白名单以外一律回「要扩展」。AI 走服务器上的 Key（server/.env，账本里只存标记）。
 * v3（第 4 步 · 2026-10-13）：+ "/" 改指 start.html（一屏简版问卷：填完真出人设/卖点/知识库/规划）；
 *     + 空账号自动铺一份建材店演示样例兜底（不填也能先逛）；第一次真实生成前自动清掉样例。
 * v4（2026-10-13 晚）：+ 免费额度与 Key 继承换向——每个 IP 前 N 次生成由服务器 Key 请客
 *     （账本里按 IP 记账；数额在 .env 的 DEMO_FREE_QUOTA，默认 50）；到线后 AI 动作在出门口
 *     被拦下、回"到「设置 → AI 模型配置」填上你自己的 AI Key 就能继续"；填了自己的 Key
 *     就不再走服务器 Key、也不计数（这就是"继承换向"）。看数据/存配置这类动作永远不拦。
 * v6（2026-10-13 傍晚 · 上云）：+ 两道公网防护——①X-Forwarded-For 默认不认（直连公网时它可伪造，
 *     会绕额度/领号上限；挂了真代理再在 .env 配 DEMO_TRUST_PROXY=1 打开）；②每日全站 AI 总预算闸
 *     （跨账号的当日总账，到线全站一起拦；数额在 .env 的 DEMO_DAILY_CAP，默认 500 次/天）。
 * v7（2026-10-13 晚 · 去慢三件）：①存储回包瘦身——set/remove/clear 不再回吐旧值（页面全代码零处
 *     用它；写一次 np_notes 少下几十万字节）；②大图出账本——≥8KB 的 data:image 在入账时搬去
 *     data/blobs/ 存成 /api/blob/<id> 链接（内容哈希去重、开机存量自动迁移；读回照旧当 <img src>
 *     用，同源带 cookie、强缓存）→ 档案键不再被整张 base64 撑大（老板账号 44 万→几千字节）；
 *     ③静态与 API 开 gzip + ETag——工作台反复打开不再整份重下（文本压 6~7 成）。
 *     例外：markImg（印记图）不搬——布局形状里它有 ^data:image 滤网，搬了会被滤掉。
 *     扩展一个字不动，全在服务器这一侧。
 * v5（2026-10-13 中午）：+ 正式版账号体系——一个手机号一个号（称呼＋手机号＋自设密码，无短信）；
 *     进门（点生成那一下）弹领号卡；每个新号自动带一份建材店样例；各账号数据隔开
 *     （一本账分"每人一个小账本"books[账号]，后台副本按请求路由到对应小账本）；
 *     额度挂账号（一号 50 次）；起始页「退出/换账号」；本机 /admin 账号名单页。
 *     存量账本自动升级：旧数据整包搬进「账号模板」，新号都从模板克隆。
 * v8（2026-10-14 · 服务器正式版 A 期）：+ 执行器通道（server/exec-channel.mjs）——服务器当大脑、
 *     扩展当手：执行器登录挂线（/api/exec/pair）→ 心跳/长轮询拉命令 → 干完回执（ack）→ 流水落账本；
 *     网页下单（/api/exec/order，按档位拦）＋ 老板一键熔断（/api/exec/kill）。碰平台的动作永远在
 *     执行器（客户浏览器）里跑，服务器只递纸条＋记账。/api/admin/set-tier 给账号挂档位。
 * v9（2026-10-14 · C 期）：+ 进门与分发——欢迎页撤下（"/" 直落起始页 start.html）；装执行器页
 *     （/setup → web/setup.html）＋下载口（download/executor.zip；MIME 补 .zip/.txt）；网页侧状态带
 *     （web/exec-bridge.js）把"没挂执行器"指向 /setup。
 * v10（2026-10-14 · 排期自动下单 · §8.2 #6 收尾）：+ server/exec-sched.mjs——服务器自己看表：
 *     发布队列到点 / 队列整条每周自动跑 / 日常浏览每天自动跑 → 到点自动下单（与网页手点同一条链）；
 *     网页交的发笔记素材由服务器代管（/api/blob/put 原始上传 → data/blobs/；执行器拿挂线凭据从
 *     /api/exec/blob 取回）；老板侧 /api/exec/sched-tick 可立刻看一次表。静默期/熔断不派单。
 * v11（2026-10-14 · D 期）：+ 多账号 / 换机解绑重挂 / 审计与限流——①网页侧 /api/exec/unpair
 *     （自己解绑这台电脑）＋换机重挂时把旧机器"在飞"的单标作废＋超时没回执的死单由 sweepStale 自动作废
 *     （不自动重发，防重复发到平台）；②下单防连点（同类不重复排、最多排 3 条）；③登录/挂线共用
 *     密码试错闸（同 IP 10 次歇 15 分钟）；④名单页带执行器在线状态，老板侧 /api/exec/order-all 带最近命令。
 *     多账号隔离（一人一本账 / 一只手只递对应账号的单）自 v5/v8 起即成立，D 期补的是"真开两号跑通"与上述收口。
 * 2026-10-15（发放页 · 配对号 · 引导页）：+ 执行器上岗凭据换成「配对号」（exec-channel 认 code）；
 *     开档位那一刻发码（set-tier 里生成，免费档不生成）、老板可换码（/api/admin/new-code，旧码废＋
 *     踢机器）、发放页手工打勾「包发了没」（/api/admin/pack-sent）；名单口带出 pairCode/packSentAt；
 *     + /guide 引导页路由；老板侧新增 /api/exec/admin-stop（发放页「停这一趟」）。
 * 用法：node server/dev-server.mjs  →  http://127.0.0.1:8799/（起始页；popup.html 是完整界面）
 * 规矩：零依赖（只用 node 内置）；碰平台的动作永远不会出现在服务器上——
 *       服务器只管网页、账本、动作表；碰平台全在客户浏览器那一侧（白名单里没有那些名字）。 */
import { createServer } from 'node:http';
import { readFile, writeFile, rename, mkdir, stat, statfs } from 'node:fs/promises';
import { readFileSync, writeFileSync, mkdirSync, createReadStream, existsSync, statSync, renameSync, unlinkSync, readdirSync, appendFileSync, rmSync } from 'node:fs';
import { randomBytes, scryptSync, timingSafeEqual, webcrypto, createHash } from 'node:crypto';
import { gzipSync, brotliCompress, constants as zc } from 'node:zlib';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AsyncLocalStorage } from 'node:async_hooks';
import { bootBackground, DEMO_KEY_MARKER } from './bg-env.mjs';
import { createExecChannel } from './exec-channel.mjs';
import { createExecSched } from './exec-sched.mjs';
import { createMpApi } from './mp-api.mjs';
import { is88Lane } from './mp88.mjs';
import { ensureSeatPackage } from './seat-pack.mjs';
import { createFilmJobs } from './film/jobs.mjs';
import { createLipJobs } from './lip/jobs.mjs';
import { ensureTierStore, editionOf, normalizeAcc, setTierTable, tierNow, startTrial, startPlan, renewPlan, planExpiredAt, TRIAL_DAYS, PAID_DAYS, TIERS, KIND_KEYS } from './tier.mjs';
import {
  ensureAiStore, packSummary, grantPack, removePack, textQuotaInfo, textQuotaBlockedText,
  textQuotaTake, dhQuotaInfo, dhQuotaTake, imagePackTake, imagePackGiveBack,
} from './ai-quota.mjs';
import { DEMO_ACCOUNTS, DEMO_IDS, DEMO_BY_KEY, INDUSTRY_FOUNDATIONS, buildPlan, demoCatalog, foundationCatalog } from './demo-accounts.mjs';
import { ensureVoiceStore, voiceInfo, voiceTake, voiceGiveBack } from './voice-quota.mjs';
import { DOUBAO_VOICES, ttsReady, isDoubaoVoice, synthDoubao } from './tts-doubao.mjs';
import dns from 'node:dns';
import net from 'node:net';

/* 到方舟偶发握手超时（2026-11-03 实测）：DNS 会回 IPv6 地址，但这台机器没有 IPv6 出口，
   Node 默认两栈一起试，会踩着死路一直等到超时——自动挑路 20 次挂 8 次，只走 IPv4 20 次全通。
   这里钉死 IPv4 优先并关掉双栈自动挑选；换机器、换线路也不靠启动参数兜。 */
dns.setDefaultResultOrder('ipv4first');
try { net.setDefaultAutoSelectFamily(false); } catch (_) {}

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = fileURLToPath(new URL('../web/', import.meta.url));
const DATA_DIR = process.env.DEMO_DATA_DIR || fileURLToPath(new URL('./data/', import.meta.url));
const STORE_FILE = join(DATA_DIR, 'store.json');
const BG_DIR = join(HERE, 'bg');
const PORT = Number(process.env.PORT || 8799);
const MAX_BODY = 64 * 1024 * 1024; // 演示够用；知识库带图时值会比较大
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.zip': 'application/zip', '.txt': 'text/plain; charset=utf-8',
};

/* ── 账本：内存做真源（读得快），每次改动串行落盘（防两个请求交叉把文件写坏）。
 *    ★ v2 起账本对象"引用不许换"——后台副本的存储垫片直接抱着这个对象，
 *      重构对象（store = {}）会让两边各说各话，所以 clear 走逐键删除。── */
let store = {};
try {
  const raw = JSON.parse(await readFile(STORE_FILE, 'utf8'));
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) store = raw;
} catch { /* 首次运行：没有账本文件＝空账本 */ }
let writeChain = Promise.resolve();
function persist() {
  const snapshot = JSON.stringify(store);
  writeChain = writeChain.then(async () => {
    await mkdir(DATA_DIR, { recursive: true });
    const tmp = STORE_FILE + '.tmp';
    await writeFile(tmp, snapshot);       // 先写临时文件再改名——中途断电也不会留半截账本
    await rename(tmp, STORE_FILE);
  }).catch((e) => console.error('[demo] 账本落盘失败：', e.message));
  return writeChain;
}

/* ── v5 账号体系（2026-10-13 中午）：一本账分两层——
 *    meta 层（留在根上）：accounts 账号 / sessions 会话 / books 各人的小账本 / signup_ips 领号防刷 / demo_quota 额度；
 *    books 层：每个账号一本小账本（键形状与老账本一模一样），外加一份 books.__template__ 账号模板。
 *    ★ 老账本自动升级：根上除 meta 外的旧键整包搬进模板；每个新号从模板 JSON 深克隆一本
 *      （连 _crypt_salt_v1 盐一起克隆——加密数据才解得开）。
 *    ★ 后台副本按请求路由：bg 每次读写 storage.local 时用 bookBagFor(当前账号) 决定落哪本；
 *      没有请求上下文（启动初始化 / 种子 / 维护）时落模板。
 *    ★ 单个小账本内部仍是老结构（config/note_plan… 全在里面），扩展代码一个字不用改。 ── */
const META_KEYS = new Set(['accounts', 'sessions', 'books', 'signup_ips', 'demo_quota', 'demo_budget', 'blobs', 'blobs_h',
  /* v8 起：执行器通道的名册层（挂在根上，别被当成"0 号用户旧账"搬进模板） */
  'exec_hands', 'exec_cmds', 'exec_log', 'exec_killed', 'exec_reports',
  /* v10 起：排期到点自动下单的账（exec-sched.mjs 写） */
  'exec_sched',
  /* v11 起：登录/挂线的密码试错账（按 IP 记数——D 期限流） */
  'auth_fails',
  /* 云端出片：排队账本（server/film/jobs.mjs 写；成片落在 data/film-jobs/<任务号>/） */
  'film_jobs',
  /* 2026-10-16 档位收口：全局档位表（四档 × 八格，唯一真源；server/tier.mjs 读写） */
  'tier_table',
  /* 2026-10-21 出图接口：按账号按张的额度账（试用 10 张一次性 / 正式每月 150 张） */
  'image_quota',
  /* 2026-10-21 AI 额度与算力包：文本/数字人的月度账（server/ai-quota.mjs 读写）＋算力包发放记录 */
  'ai_quota', 'ai_packs',
  /* 2026-11-01 试用：给存量免费档号补 30 天的一次性标记 */
  'trial_backfill_30d_at', 'paid_backfill_30d_at',
  /* 2026-11-16 店铺：管理员把两个号关联成「同一家店」，看板按店合数（只影响看板） */
  'shops',
  /* 2026-11-26 小程序：一次性绑定码 / 绑定试错账（挂在根上，别搬进账号模板） */
  'mp_bind_codes', 'mp_bind_fails',
  /* 2026-11-29 88 版：通道每天认段那本流水＋上限（server/mp88.mjs 读写，全站一本，不挂某个号） */
  'mp88_vision']);
const BOOK_TEMPLATE = '__template__';
const SESSION_DAYS = 30;
const deepClone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

async function ensureV5Shape() {
  let changed = false;
  for (const k of ['accounts', 'sessions', 'books', 'signup_ips', 'shops']) {
    if (!store[k] || typeof store[k] !== 'object' || Array.isArray(store[k])) { store[k] = {}; changed = true; }
  }
  /* 存量升级：根上除 meta 外的键全是"0 号用户"的旧账 → 整包搬进模板（就地删，账本引用不换）。 */
  const legacy = Object.keys(store).filter((k) => !META_KEYS.has(k));
  if (legacy.length && !store.books[BOOK_TEMPLATE]) {
    const tpl = {};
    for (const k of legacy) { tpl[k] = store[k]; delete store[k]; }
    store.books[BOOK_TEMPLATE] = tpl;
    console.log(`[demo] v5 升级：旧账本 ${legacy.length} 个键整包搬进账号模板（新号都从模板克隆）`);
    changed = true;
  }
  if (!store.books[BOOK_TEMPLATE]) { store.books[BOOK_TEMPLATE] = {}; changed = true; }
  const now = Date.now();
  for (const [t, s] of Object.entries(store.sessions)) {
    if (!s || !s.expiresAt || s.expiresAt < now) { delete store.sessions[t]; changed = true; }
  }
  if (changed) await persist();
}
await ensureV5Shape();

/* ── 2026-10-16 档位收口：开机把全局档位表 + 每账号的小灶/试用字段补齐（已有值不动）──
 *   这张表是全系统「哪一档开哪几格」的唯一真源；客户端包里那张降为进门默认。 */
ensureTierStore(store);
ensureAiStore(store);
ensureVoiceStore(store);
await persist();

/* ── v7 大图外置：账本里只留链接，原图落 data/blobs/ ──
 * 动机：导图长图/配图是整串 data:image/png;base64（一张就 40 万字节级），而档案是
 * 「读整条→改→写整条」——每动一下都把它来回搬。入账时搬出去，读回是一行 URL，
 * 页面照 <img src> 用（同源、自动带 cookie、还能被浏览器强缓存）。
 * 规矩：≥8KB 才搬；markImg 不搬（布局形状里有 ^data:image 滤网，换成链接会被滤没）；
 * 按内容 sha256 去重（同一张反复落账只存一件）。 */
const BLOB_DIR = join(DATA_DIR, 'blobs');
const BLOB_MIN = 8 * 1024;
const BLOB_ID_RE = /^[a-f0-9]{24}$/;
/* 通用落仓（v10）：网页交的发笔记素材（/api/blob/put 原始上传）与账本大图（dataURL）都走这儿。
   按内容 sha256 去重——同一张反复交只存一件；meta.name 给执行器取回时认文件名。 */
function putBlobBuf(buf, mime, name, accId) {
  if (!buf || !buf.length) return null;
  const h = createHash('sha256').update(buf).digest('hex');
  if (!store.blobs) store.blobs = {};
  if (!store.blobs_h) store.blobs_h = {};
  if (store.blobs_h[h] && store.blobs[store.blobs_h[h]]) return store.blobs_h[h];
  const id = randomBytes(12).toString('hex');
  mkdirSync(BLOB_DIR, { recursive: true });
  writeFileSync(join(BLOB_DIR, id), buf);
  store.blobs[id] = { m: mime || 'application/octet-stream', b: buf.length, at: Date.now(), acc: accId || '', name: String(name || '').slice(0, 80) };
  store.blobs_h[h] = id;
  return id;
}
function putBlob(dataUrl, accId) {
  const m = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl);
  if (!m) return null;
  let buf;
  try { buf = Buffer.from(m[2], 'base64'); } catch { return null; }
  const id = putBlobBuf(buf, m[1].toLowerCase(), '', accId);
  return id ? '/api/blob/' + id : null;
}
/* 取回一整件（执行器侧 /api/exec/blob 用）：meta + 原字节 */
async function getBlobFull(id) {
  const meta = (BLOB_ID_RE.test(String(id || '')) && store.blobs) ? store.blobs[id] : null;
  if (!meta) return null;
  try { return { m: meta.m || 'application/octet-stream', name: meta.name || '', acc: meta.acc || '', buf: await readFile(join(BLOB_DIR, id)) }; }
  catch { return null; }
}
/* 参考图：把账本里的图（定妆照）读成 data URL 交给方舟。方舟抓不到我们的 /api/blob，
   所以这里必须自己读文件；单张 ≤8MB，一次最多 3 张（Seedream 5 最多 10 张，留余量）。 */
function blobDataUrl(id) {
  try {
    const s = String(id || '');
    if (!BLOB_ID_RE.test(s)) return '';
    const meta = store.blobs && store.blobs[s];
    if (!meta) return '';
    const p = join(BLOB_DIR, s);
    const st = statSync(p);
    if (!st || st.size > 8 * 1024 * 1024) return '';
    const m = String(meta.m || 'image/jpeg');
    if (!/^image\//.test(m)) return '';
    return 'data:' + m + ';base64,' + readFileSync(p).toString('base64');
  } catch { return ''; }
}
/** 递归把大图串换成链接（keyHint＝上一层的键名；同步——blob 落盘是一次性的小事） */
function blobsOut(v, keyHint, accId) {
  if (typeof v === 'string') {
    if (v.length >= BLOB_MIN && keyHint !== 'markImg' && v.startsWith('data:image/')) {
      return putBlob(v, accId) || v;
    }
    return v;
  }
  if (Array.isArray(v)) return v.map((x) => blobsOut(x, keyHint, accId));
  if (v && typeof v === 'object') {
    const out = {};
    for (const k of Object.keys(v)) out[k] = blobsOut(v[k], k, accId);
    return out;
  }
  return v;
}
/** 开机迁移：存量账本里的大图一次性搬出去（幂等——没有大图就秒过） */
{
  let moved = 0, touched = false;
  for (const [accId, bag] of Object.entries(store.books || {})) {
    if (!bag || typeof bag !== 'object') continue;
    for (const k of Object.keys(bag)) {
      let raw;
      try { raw = JSON.stringify(bag[k]); } catch { continue; }
      if (!raw || raw.indexOf('data:image/') < 0) continue;
      const out = blobsOut(bag[k], k, accId === BOOK_TEMPLATE ? '' : accId);
      if (JSON.stringify(out) !== raw) { bag[k] = out; touched = true; moved++; }
    }
  }
  if (touched) {
    console.log(`[demo] v7 迁移：${moved} 个键里的大图搬出账本 → data/blobs/`);
    await persist();
  }
}

/* ══════════ 素材跨设备中转（v13）：只寄存，取完即删、到期即清 ══════════
   素材本体只在本机浏览器仓（xhsCase），换电脑就取不到。这里只做「行李寄存」：
   发件机把选中的几条切块送进 data/case-relay/<包裹>/<序号>，收件机按清单来取；
   每取走一条、并核实已经落到那台电脑的浏览器仓里，服务器就把这条删掉；整包取完连清单一起删；
   7 天没人取的整包自动清。不进 data/blobs、不进 store.blobs——服务器不留副本。
   规矩：只认登录的人、只看得到自己的包裹；单条 ≤512MB、单块 ≤16MB；
   临时区总量 ≤8G、盘余量不够当场拒。 */
const RELAY_DIR = join(DATA_DIR, 'case-relay');
const RELAY_TTL = 7 * 24 * 3600 * 1000;
const RELAY_PART_TTL = 12 * 3600 * 1000;
const RELAY_MAX_TOTAL = 8 * 1024 * 1024 * 1024;
const RELAY_MAX_FILE = 512 * 1024 * 1024;
const RELAY_MAX_CHUNK = 16 * 1024 * 1024;
const RELAY_ID_RE = /^[a-f0-9]{18}$/;
const caseUps = new Map();

function relayPath(pid, idx) { return join(RELAY_DIR, String(pid), String(idx)); }
function relayRead(pid) {
  if (!RELAY_ID_RE.test(String(pid || ''))) return null;
  try { return JSON.parse(readFileSync(join(RELAY_DIR, pid + '.json'), 'utf8')); } catch { return null; }
}
function relaySave(p) {
  mkdirSync(RELAY_DIR, { recursive: true });
  const tmp = join(RELAY_DIR, p.id + '.json.tmp');
  writeFileSync(tmp, JSON.stringify(p));
  renameSync(tmp, join(RELAY_DIR, p.id + '.json'));
}
function relayDrop(p) {
  try { rmSync(join(RELAY_DIR, p.id), { recursive: true, force: true }); } catch (_) {}
  try { unlinkSync(join(RELAY_DIR, p.id + '.json')); } catch (_) {}
}
function relayAll() {
  const out = [];
  try {
    for (const n of readdirSync(RELAY_DIR)) {
      if (!n.endsWith('.json')) continue;
      const p = relayRead(n.slice(0, -5));
      if (p) out.push(p);
    }
  } catch (_) {}
  return out;
}
function relayUsedBytes() {
  let n = 0;
  for (const p of relayAll()) for (const it of p.items || []) n += Number(it.size) || 0;
  return n;
}
function relaySweep() {
  try {
    mkdirSync(RELAY_DIR, { recursive: true });
    for (const p of relayAll()) {
      if (Date.now() - (Number(p.at) || 0) > RELAY_TTL) { relayDrop(p); console.log('[case] 中转包裹到期清理：' + p.id); }
    }
    for (const n of readdirSync(RELAY_DIR)) {
      const d = join(RELAY_DIR, n);
      let st; try { st = statSync(d); } catch { continue; }
      if (n.endsWith('.json.tmp')) { try { unlinkSync(d); } catch (_) {} continue; }
      if (!st.isDirectory()) continue;
      if (!relayRead(n)) { try { rmSync(d, { recursive: true, force: true }); } catch (_) {} continue; }
      for (const f of readdirSync(d)) {
        if (!f.endsWith('.part')) continue;
        try { if (Date.now() - statSync(join(d, f)).mtimeMs > RELAY_PART_TTL) unlinkSync(join(d, f)); } catch (_) {}
      }
    }
  } catch (_) {}
  for (const [up, rec] of caseUps) {
    if (Date.now() - (Number(rec.at) || 0) > RELAY_PART_TTL) caseUps.delete(up);
  }
}
relaySweep();
setInterval(relaySweep, 3600 * 1000).unref();

async function caseDiskFree() {
  try { const st = await statfs(DATA_DIR); return st.bavail * st.bsize; }
  catch (_) { return -1; }
}
function hashFileAsync(p) {
  return new Promise((res, rej) => {
    const h = createHash('sha256');
    const s = createReadStream(p);
    s.on('data', (d) => h.update(d));
    s.on('end', () => res(h.digest('hex')));
    s.on('error', rej);
  });
}

/* 小账本定位：没请求上下文（启动初始化 / 种子 / 维护）→ 模板。 */
function bookBagFor(accountId) {
  if (!accountId) return store.books[BOOK_TEMPLATE];
  if (!store.books[accountId]) store.books[accountId] = deepClone(store.books[BOOK_TEMPLATE] || {});
  return store.books[accountId];
}

/* ── 代加解密（/api/crypt/*）：给「非安全上下文」的页面用 ──
 * 页面从局域网 / 公网地址（非 localhost）打开时，浏览器会禁掉 crypto.subtle——
 * 页面自己锁不了/开不了数据（保存类按钮会当场卡住）。这时页面把这份活交给这里代做：
 * 算法、参数、盐、密文格式与 web/lib/crypto-box.js（及 server/bg 副本）逐项对齐，
 * 产出与本机页面自己算的完全互通。盐就是账号小账本里的 _crypt_salt_v1。 */
const CB_PEPPER = 'xhs-local-vault-2026-09';   // 与 crypto-box.js 的 PEPPER 一致
const CB_ITER = 120000;                        // 与 crypto-box.js 的 STORE_ITER 一致
const CB_PREFIX = 'enc:v1:';
const CB_FMT = 'xhs-enc-v1';
async function cbDeriveKey(saltB64) {
  const base = await webcrypto.subtle.importKey('raw', new TextEncoder().encode(CB_PEPPER), 'PBKDF2', false, ['deriveKey']);
  return webcrypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: Buffer.from(saltB64, 'base64'), iterations: CB_ITER, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
/* 账本里没有盐就生成一把写回（与页面 ensureSalt 同口径：16 字节随机、base64） */
async function cbSaltFor(bag) {
  if (bag._crypt_salt_v1) return bag._crypt_salt_v1;
  const s = Buffer.from(webcrypto.getRandomValues(new Uint8Array(16))).toString('base64');
  bag._crypt_salt_v1 = s;
  await persist();
  return s;
}

/* ── 密码 / 会话 ──
 *    密码：scrypt ＋ 每账号独立随机盐（只存哈希）；会话：cookie demo_session=<token>
 *    （HttpOnly、SameSite=Lax、30 天；上云走 https 时自动带 Secure），token 表在 store.sessions。── */
function hashPass(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(String(password), salt, 32);
  return { salt: salt.toString('hex'), hash: hash.toString('hex') };
}
function verifyPass(password, rec) {
  try {
    const hash = scryptSync(String(password), Buffer.from(rec.salt, 'hex'), 32);
    const want = Buffer.from(rec.hash, 'hex');
    return hash.length === want.length && timingSafeEqual(hash, want);
  } catch { return false; }
}
function normPhone(s) {
  const d = String(s || '').replace(/\D/g, '');
  return (d.length === 11 && d.startsWith('1')) ? d : '';
}
/* 老板侧按「账号id 或 手机号」找号：手机号为空时不能拿空串去匹配——演示号 phone 都是空，
   以前会先命中第一只演示号，开档位/换码/试用全落到它头上。 */
function adminAccountOf(body) {
  const phone = normPhone(body && body.phone);
  const id = String((body && body.accountId) || '');
  return Object.values(store.accounts).find((a) => (id && a.id === id) || (phone && a.phone === phone)) || null;
}
function newToken() { return randomBytes(18).toString('hex'); }

function sessionToken(req) {
  /* 小程序走 Bearer：Authorization: Bearer <token>；网页仍旧读 cookie */
  const auth = String((req && req.headers && req.headers.authorization) || '');
  const bm = /^Bearer\s+([A-Za-z0-9]+)$/i.exec(auth.trim());
  if (bm) return bm[1];
  const raw = (req && req.headers && req.headers.cookie) || '';
  const m = /(?:^|;\s*)demo_session=([A-Za-z0-9]+)/.exec(raw);
  return m ? m[1] : '';
}
function resolveAccount(req) {
  const token = sessionToken(req);
  if (!token) return null;
  const s = store.sessions[token];
  if (!s || !s.expiresAt || s.expiresAt < Date.now()) {
    if (s) { delete store.sessions[token]; persist(); }
    return null;
  }
  return store.accounts[s.accountId] || null;
}
function startSession(accountId, days) {
  const token = newToken();
  const n = Number(days) > 0 ? Number(days) : SESSION_DAYS;
  store.sessions[token] = { accountId, createdAt: Date.now(), expiresAt: Date.now() + n * 86400000 };
  return token;
}
function cookieFor(token, req, maxAgeSec) {
  const secure = /https/.test(String(req.headers['x-forwarded-proto'] || '')) ? '; Secure' : '';
  return `demo_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure}`;
}
function setSession(res, token, req) { res.setHeader('Set-Cookie', cookieFor(token, req, SESSION_DAYS * 86400)); }
function clearSession(res, req) { res.setHeader('Set-Cookie', cookieFor('', req, 0)); }
/** 网页界面吃的版本摘要：形状与扩展后台那份对齐（顶栏徽标、设置页、锁格都读这些字段），
 *  八格由这台服务器那张档位表算；没登录 / 没配对号 → 只给共用的那三格。 */
function webEdition(acc) {
  const ed = editionOf(acc, store);
  const demo = !!(acc && acc.kind === 'demo');
  return Object.assign({
    type: 'server', licensee: (acc && acc.name) || '', builtAt: 0, expireAt: 0, validDays: 0,
    neverExpires: true, hasBinding: false, tampered: false, keywordMax: 0, noDelay: false,
    boundAccount: { xhsId: '', name: '' },
    demo: demo ? { key: acc.demoKey || '', label: acc.demoLabel || acc.name || '', industry: acc.industry || '' } : null,
    readonlyFoundation: demo,
  }, ed, { label: ed.tierLabel, fromServer: true });
}

/* 工作台首帧按档位预藏：服务器发 popup.html 时就把不属于本档的一级项标出来，
   页面脚本跑起来之前也不会先露一遍（edition-source.js 上锁后会把这三个类摘掉）。 */
function popupBootClasses(ed) {
  const f = (ed && ed.features) || {};
  const cls = [];
  if (!f.autoWater) cls.push('ed-no-huoke');
  if (!f.prospectList) cls.push('ed-no-prospect');
  if (ed && ed.draftOnly) cls.push('ed-draft-only');
  return cls;
}
function popupBootTag(cls) {
  if (!cls.length) return '';
  return '<script>document.documentElement.classList.add(' + cls.map((c) => JSON.stringify(c)).join(',') + ');</script>';
}
function publicAccount(acc) {
  if (!acc) return null;
  const demo = acc.kind === 'demo';
  /* 自己这只手在不在：装机页要看，客户不用再去后台问 */
  const hand = Object.values(store.exec_hands || {}).find((h) => h.accountId === acc.id) || null;
  return {
    id: acc.id, name: acc.name, phone: acc.phone || '', phoneTail: (acc.phone || '').slice(-4),
    createdAt: acc.createdAt, lastAt: acc.lastAt || acc.createdAt,
    pairCode: acc.pairCode || '',   // 自己的码给本人看（起始页账号行）；免费档没有＝空串
    tier: acc.tier || '免费',
    hasExec: !!hand,
    exec: hand ? { online: (Date.now() - (hand.lastSeen || 0)) < 35000, label: hand.label || '', lastSeen: hand.lastSeen || 0 } : null,
    /* 演示号：kind 让前端别把它混进真实客户；底子只读标记随账号走 */
    kind: demo ? 'demo' : 'real',
    demoKey: demo ? (acc.demoKey || '') : '',
    demoLabel: demo ? (acc.demoLabel || acc.name || '') : '',
    industry: demo ? (acc.industry || '') : '',
    readonlyFoundation: demo,
    /* 两个平台各绑的哪个号（2026-10-23）：没绑的＝null；bindState 是最近一次开窗认号的结果 */
    bindings: execCh.api.bindingsOf(acc),
    bindState: execCh.api.bindStateOf(acc),
    /* 这位现在能点哪几格（档 ∪ 小灶加 − 小灶撤；试用期内按试用档）——网页界面吃这个，不再吃包里那张 */
    edition: editionOf(acc, store),
  };
}
/** 这位的 AI 额度一本账（文本 / 出图 / 数字人 / 算力包）；演示号不限本人次数，照旧报「不限」 */
function quotaOf(acc) {  if (!acc) return null;
  const text = textQuotaInfo(store, acc, quotaUsed(acc.id));
  const voice = voiceInfo(store, acc, Date.now());
  if (acc.kind === 'demo') {
    return {
      used: 0, max: 0, unlimited: true, monthly: false, mode: 'demo',
      text, image: imageQuotaInfo(acc), dh: dhQuotaInfo(store, acc), voice,
      pack: packSummary(store, acc.id),
    };
  }
  return {
    used: text.used, max: text.max, monthly: text.monthly, mode: text.mode,
    text, image: imageQuotaInfo(acc), dh: dhQuotaInfo(store, acc), voice,
    pack: packSummary(store, acc.id),
  };
}

/* ── 数据看板（2026-11-16，原叫「店铺看板」）──
 * 管理员在发放页把两个号关联成「同一家店」后，两边打开看板看到的是同一份当天的数。
 * 四个数全部从服务器已经收到的账本里数：
 *   发出去   ← 小账本 np_pub_log（发布回执落账，一条＝一篇）
 *   评论区回了 ← 小账本 watering_logs（执行器回传的评论/灌水记录，一条＝回了一句）
 *   收进清单 ← 运行播报 exec_reports 里「已收进获客清单：@谁」的行（按人去重）
 *   AI 客服回了 ← 小账本 ai_dm_log（私信回执落账，一条＝真发出去一条私信）
 * 私信内容不上服务器，只记条数；低意向被拦下、私信受限没发成的不算。 */
function shopOf(acc) {
  const s = (acc && acc.shopId) ? (store.shops || {})[String(acc.shopId)] : null;
  return (s && s.id) ? s : null;
}
function dashDayKey(ts) {
  const d = new Date(Number(ts) || Date.now());
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function dashDayStart(ts) {
  const d = new Date(Number(ts) || Date.now());
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
/* 数一只号的账：dayKey → {pub, comments, collected, dm, notif, plats}（集合不给页面，只给数） */
function dashEmptyDay() {
  return { pub: new Set(), comments: 0, collected: new Set(), dm: 0, notif: 0, plats: { xhs: 0, douyin: 0, channels: 0 } };
}
function dashScan(a) {
  const bag = store.books[a.id] || {};
  const reps = Array.isArray(store.exec_reports[a.id]) ? store.exec_reports[a.id] : [];
  const days = {};   // dayKey → 上面那个形状
  const day = (k) => (days[k] = days[k] || dashEmptyDay());

  /* 发出去：一条 np_pub_log＝一次发布。同一篇补发另一家平台会再来一条回执——
     一篇只算第一天发成的那一次，别让「篇数」跟着平台数翻倍 */
  const pubLog = (Array.isArray(bag.np_pub_log) ? bag.np_pub_log : [])
    .filter((x) => x && Number(x.at)).sort((x, y) => Number(x.at) - Number(y.at));
  const seenPub = new Set();
  pubLog.forEach((x) => {
    const d = day(dashDayKey(x.at));
    const id = String(x.id || '');
    /* 发成功才算一篇：至少一家平台回执 ok 才记（全失败的是「注入超时／填字没成」这种，别当真发出去）；
       一条回执里没有任何平台对象的老格式仍按发出去算 */
    const plats = ['xhs', 'douyin', 'channels'].filter((p) => x[p] && typeof x[p] === 'object');
    const okAny = plats.length ? plats.some((p) => x[p].ok) : true;
    if (id && okAny && !seenPub.has(id)) { seenPub.add(id); d.pub.add(id); }
    ['xhs', 'douyin', 'channels'].forEach((p) => { if (x[p] && x[p].ok) d.plats[p] += 1; });
  });
  /* 评论区回了：优先读按天的累计数（明细只留 500 条，数明细会把月合计顶死在 500）；
     没有累计的日子（改这版之前的老账）仍按明细一条一条数 */
  const wd = (bag.watering_daily && typeof bag.watering_daily === 'object' && !Array.isArray(bag.watering_daily))
    ? bag.watering_daily : {};
  const wdDays = new Set();
  Object.entries(wd).forEach(([k, n]) => {
    const v = Math.max(0, Number(n) || 0);
    if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(String(k))) return;
    wdDays.add(String(k));
    day(String(k)).comments += v;
  });
  (Array.isArray(bag.watering_logs) ? bag.watering_logs : []).forEach((x) => {
    const ts = Number(x && x.ts);
    if (!ts) return;
    const k = dashDayKey(ts);
    if (wdDays.has(k)) return;
    day(k).comments += 1;
  });
  /* AI 回评：通知回访发成功的次数（执行器 ai_cs_daily[日期].notif_reply 回传，日期键是 UTC，
     按天近似对到本机这一天，月头月尾差几小时不影响总数） */
  Object.entries(bag.ai_cs_daily && typeof bag.ai_cs_daily === 'object' ? bag.ai_cs_daily : {}).forEach(([k, v]) => {
    const n = Math.max(0, Number(v && v.notif_reply) || 0);
    if (!n || !/^\d{4}-\d{2}-\d{2}$/.test(String(k))) return;
    day(String(k)).notif += n;
  });
  /* 收进清单：从运行播报里数（两种写法都认） */
  reps.forEach((r) => {
    const at = Number(r && r.at);
    if (!at) return;
    const text = String((r && r.text) || '');
    const d = day(dashDayKey(at));
    const add = (re) => { const m = text.match(re); if (m && m[1]) d.collected.add(String(m[1]).trim()); };
    add(/已收进获客清单：@([^（(\s]+)/);
    add(/已自动写入获客清单：@([^（(\s]+)/);
  });
  /* AI 客服回了：一条私信算一条。ai_dm_log 由回执落账写入（exec-channel 的 ack）；
     这版上线前发出去的还压在订单流水里（只留 200 单，不能当账），今天就先按单补一次，同一单只算一次 */
  const seenDm = new Set();
  (Array.isArray(bag.ai_dm_log) ? bag.ai_dm_log : []).forEach((x) => {
    const at = Number(x && x.at);
    if (!at) return;
    if (x.id) seenDm.add(String(x.id));
    const n = Math.max(0, Number(x.n) || 0);
    if (n) day(dashDayKey(at)).dm += n;
  });
  const today0 = dashDayStart();
  Object.values(store.exec_cmds || {}).forEach((c) => {
    if (!c || c.accountId !== a.id || c.kind !== 'leads') return;
    const p = c.params || {};
    if (String(p.op || '') !== 'dm' || c.state !== 'done' || !c.ok) return;
    const at = Number(c.doneAt) || 0;
    if (!at || at < today0 || (c.id && seenDm.has(String(c.id)))) return;
    let n = 0;
    try { const d = JSON.parse(String(c.detail || '')); n = Number(d && d.sent) || 0; } catch (_) {}
    if (!n) n = Array.isArray(p.people) ? p.people.length : (p.person ? 1 : 0);
    if (n > 0) day(dashDayKey(at)).dm += n;
  });
  return days;
}
/* 最近 7 天（老→今）的数：getDay(k) 没这天的账就给空 */
function dashWeek(getDay, now) {
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const ds = dashDayStart(now - i * 86400000);
    const k = dashDayKey(ds);
    const d = getDay(k) || dashEmptyDay();
    out.push({
      d: k, label: String(new Date(ds).getDate()),
      pub: d.pub.size, comments: d.comments,
      collected: d.collected.size, dm: d.dm, notif: d.notif || 0,
      plats: d.plats,
    });
  }
  return out;
}
function dashAccount(a) {
  const now = Date.now();
  const days = dashScan(a);
  const outDays = dashWeek((k) => days[k], now);
  const today = outDays[outDays.length - 1];
  const hand = Object.values(store.exec_hands || {}).find((h) => h.accountId === a.id) || null;
  return {
    id: a.id, name: a.name,
    machine: {
      hasExec: !!hand, label: (hand && hand.label) || '',
      online: !!(hand && (now - (hand.lastSeen || 0)) < 35000),
      lastSeen: (hand && hand.lastSeen) || 0,
    },
    today: {
      pub: today.pub, comments: today.comments, collected: today.collected, dm: today.dm, notif: today.notif,
      pubPlats: today.plats || { xhs: 0, douyin: 0, channels: 0 },
    },
    days: outDays,
  };
}
function shopDashFor(acc) {
  const shop = shopOf(acc);
  const members = Object.values(store.accounts || {})
    .filter((a) => a && (a.id === acc.id || (a.kind !== 'demo' && shop && a.shopId === shop.id)))
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  /* 「收进清单」按人算，同一家店里两个号碰到同一个人只记一次——先合账再数 */
  const merged = {};
  const list = members.map((a) => {
    const r = dashAccount(a);
    r.self = a.id === acc.id;
    const days = dashScan(a);
    Object.keys(days).forEach((k) => {
      const into = merged[k] = merged[k] || dashEmptyDay();
      const d = days[k];
      d.pub.forEach((x) => into.pub.add(a.id + ':' + x));
      d.collected.forEach((x) => into.collected.add(x));
      into.comments += d.comments;
      into.dm += d.dm || 0;
      into.notif += d.notif || 0;
      Object.keys(into.plats).forEach((p) => { into.plats[p] += d.plats[p] || 0; });
    });
    return r;
  });
  const week = dashWeek((k) => merged[k], Date.now());
  const today = week[week.length - 1];
  /* 本月：自然月 1 号到今天，按天账加总（两个号合起来算） */
  const monthKey = dashDayKey().slice(0, 7);
  const month = { pub: 0, comments: 0, collected: 0, dm: 0, notif: 0 };
  Object.keys(merged).forEach((k) => {
    if (!k.startsWith(monthKey)) return;
    const d = merged[k];
    month.pub += d.pub.size;
    month.comments += d.comments;
    month.collected += d.collected.size;
    month.dm += d.dm || 0;
    month.notif += d.notif || 0;
  });
  const offline = list.filter((r) => !r.machine.online);
  return {
    ok: true,
    day: dashDayKey(), dayStart: dashDayStart(),
    shop: shop ? { id: shop.id, name: shop.name } : null,
    selfId: acc.id,
    demo: acc.kind === 'demo',
    members: list,
    total: {
      pub: today.pub, comments: today.comments, collected: today.collected, dm: today.dm, notif: today.notif,
      pubPlats: today.plats || { xhs: 0, douyin: 0, channels: 0 },
    },
    month,
    days: week,
    /* 没开机的号：看板上要说清，别把「没数据」显示成 0 */
    offline: offline.map((r) => ({ id: r.id, name: r.name, hasExec: r.machine.hasExec, lastSeen: r.machine.lastSeen })),
  };
}

/* 领号防刷：同一网络（IP）每天最多 signupMax() 个号（默认 5，.env 的 DEMO_SIGNUP_MAX 改）。 */
function dayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function signupRoom(ip) {
  const rec = store.signup_ips[ip];
  if (!rec || rec.day !== dayKey()) return { ok: true, used: 0 };
  const used = Number(rec.count) || 0;
  return { ok: used < signupMax(), used };
}
function bumpSignup(ip) {
  const day = dayKey();
  const rec = store.signup_ips[ip];
  if (!rec || rec.day !== day) store.signup_ips[ip] = { day, count: 1, firstAt: Date.now() };
  else rec.count = (Number(rec.count) || 0) + 1;
}

/* ── server/.env：AI 真 Key 放这（不进 git；账本里只存标记，出门才换真身）── */
function readEnvFile(fp) {
  const out = {};
  try {
    const txt = readFileSync(fp, 'utf8');
    for (const line of txt.split(/\r?\n/)) {
      if (line.trim().startsWith('#')) continue;
      const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
      if (!m) continue;
      let v = m[2].trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      out[m[1]] = v;
    }
  } catch { /* 没有 .env 就算了 */ }
  return out;
}
function readEnv() {
  const f = readEnvFile(join(HERE, '.env'));
  const q = Number(process.env.DEMO_FREE_QUOTA || f.DEMO_FREE_QUOTA);
  const sm = Number(process.env.DEMO_SIGNUP_MAX || f.DEMO_SIGNUP_MAX);
  const dc = Number(process.env.DEMO_DAILY_CAP || f.DEMO_DAILY_CAP);
  return {
    key: process.env.DEMO_AI_KEY || f.AI_API_KEY || '',
    base: process.env.DEMO_AI_BASE || f.AI_API_BASE || '',
    model: process.env.DEMO_AI_MODEL || f.AI_MODEL || '',
    /* 豆包配音（2026-11-03）：Key 只在这台服务器上换声音，客户浏览器拿不到。
       新版控制台给 API Key（VOLC_TTS_API_KEY）；旧版给 App ID + Access Token，两套都认。
       没配就照旧走微软免费声音，界面会标「服务器还没配」。 */
    ttsApiKey: process.env.VOLC_TTS_API_KEY || f.VOLC_TTS_API_KEY || '',
    ttsAppId: process.env.VOLC_TTS_APPID || f.VOLC_TTS_APPID || '',
    ttsToken: process.env.VOLC_TTS_TOKEN || f.VOLC_TTS_TOKEN || '',
    ttsCluster: process.env.VOLC_TTS_CLUSTER || f.VOLC_TTS_CLUSTER || 'volcano_tts',
    ttsEndpoint: process.env.VOLC_TTS_ENDPOINT || f.VOLC_TTS_ENDPOINT || '',
    adminPass: process.env.DEMO_ADMIN_PASS || f.DEMO_ADMIN_PASS || '',
    quota: Number.isFinite(q) && q > 0 ? Math.floor(q) : 50,
    signupMax: Number.isFinite(sm) && sm > 0 ? Math.floor(sm) : 5,
    dailyCap: Number.isFinite(dc) && dc > 0 ? Math.floor(dc) : 500,
    trustProxy: process.env.DEMO_TRUST_PROXY || f.DEMO_TRUST_PROXY || '',
    /* 云端出片四个旋钮（资料/云端出片-确认单.md §5）：一人一天几条 / 一次跑几条 /
       一条最多几幕 / 一条最多几秒 / 素材与成片留几天。.env 里改一行就生效，不用动代码。 */
    filmDaily: Number(process.env.FILM_DAILY || f.FILM_DAILY) || 0,
    filmConc: Number(process.env.FILM_CONC || f.FILM_CONC) || 0,
    filmMaxScenes: Number(process.env.FILM_MAX_SCENES || f.FILM_MAX_SCENES) || 0,
    filmMaxSecs: Number(process.env.FILM_MAX_SECS || f.FILM_MAX_SECS) || 0,
    filmKeepDays: Number(process.env.FILM_KEEP_DAYS || f.FILM_KEEP_DAYS) || 0,
    filmPage: process.env.FILM_PAGE || f.FILM_PAGE || '',
    /* 口播那两档的旋钮（资料/发笔记-口播选出口三档设计.md）：一天接几单 / 一条占用几分钟 /
       次日几点前交片 / 自己念与照片两档的字数上限 / 一段最长几字与最多几段 / 料与成片留几天 /
       照片、单句视频、成片的体积上限。一行一个，不改代码。 */
    lipDailyCap: Number(process.env.LIP_DAILY_CAP || f.LIP_DAILY_CAP) || 0,
    lipPerMins: Number(process.env.LIP_PER_MINS || f.LIP_PER_MINS) || 0,
    lipDueHour: Number(process.env.LIP_DUE_HOUR || f.LIP_DUE_HOUR) || 0,
    lipCapVoice: Number(process.env.LIP_CAP_VOICE || f.LIP_CAP_VOICE) || 0,
    lipCapAvatar: Number(process.env.LIP_CAP_AVATAR || f.LIP_CAP_AVATAR) || 0,
    lipCapSelfup: Number(process.env.LIP_CAP_SELFUP || f.LIP_CAP_SELFUP) || 0,
    lipSegMax: Number(process.env.LIP_SEG_MAX || f.LIP_SEG_MAX) || 0,
    lipSegCount: Number(process.env.LIP_SEG_COUNT || f.LIP_SEG_COUNT) || 0,
    lipKeepDays: Number(process.env.LIP_KEEP_DAYS || f.LIP_KEEP_DAYS) || 0,
    lipMaxPhotoMB: Number(process.env.LIP_MAX_PHOTO_MB || f.LIP_MAX_PHOTO_MB) || 0,
    lipMaxSegMB: Number(process.env.LIP_MAX_SEG_MB || f.LIP_MAX_SEG_MB) || 0,
    lipMaxWholeMB: Number(process.env.LIP_MAX_WHOLE_MB || f.LIP_MAX_WHOLE_MB) || 0,
    lipMaxOutMB: Number(process.env.LIP_MAX_OUT_MB || f.LIP_MAX_OUT_MB) || 0,
    /* 出图接口（资料/发笔记-出图接口-确认单.md）：方舟按量计费的 Key（与文本那把分开）、模型与额度。
       Key 只在这台服务器上，网页和客户浏览器里拿不到；一行一个旋钮，改完重启即生效。 */
    imgKey: process.env.IMAGE_API_KEY || f.IMAGE_API_KEY || process.env.VISION_API_KEY || f.VISION_API_KEY || '',
    imgBase: (process.env.IMAGE_API_BASE || f.IMAGE_API_BASE || 'https://ark.cn-beijing.volces.com/api/v3').replace(/\/+$/, ''),
    imgModel: process.env.IMAGE_MODEL || f.IMAGE_MODEL || 'doubao-seedream-5-0-flash-260915',
    imgQuotaTrial: posInt(process.env.IMAGE_QUOTA_TRIAL || f.IMAGE_QUOTA_TRIAL, 10),
    imgQuotaMonth: posInt(process.env.IMAGE_QUOTA_MONTH || f.IMAGE_QUOTA_MONTH, 150),
    imgDailyCap: posInt(process.env.IMAGE_DAILY_CAP || f.IMAGE_DAILY_CAP, 500),
    imgPrice: posNum(process.env.IMAGE_PRICE || f.IMAGE_PRICE, 0.12),
    /* 看图（素材库切段认内容）：默认跟出图共用同一把方舟 Key，模型可在 .env 换。
       VISION_PRICE_FRAME 只用来在界面上估个大概（元/帧），不参与计费。 */
    visionKey: process.env.VISION_API_KEY || f.VISION_API_KEY || process.env.IMAGE_API_KEY || f.IMAGE_API_KEY || '',
    visionBase: (process.env.VISION_API_BASE || f.VISION_API_BASE || process.env.IMAGE_API_BASE || f.IMAGE_API_BASE || 'https://ark.cn-beijing.volces.com/api/v3').replace(/\/+$/, ''),
    visionModel: process.env.VISION_MODEL || f.VISION_MODEL || 'doubao-seed-2-1-lite-260915',
    visionPriceFrame: posNum(process.env.VISION_PRICE_FRAME || f.VISION_PRICE_FRAME, 0.001),
  };
}
function posInt(v, def) { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.floor(n) : def; }
function posNum(v, def) { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : def; }

/* ── 云端出片的外部程序路径：.env 里写 FILM_BROWSER / FILM_FFMPEG / FILM_FFPROBE / FILM_PYTHON，
 *    造片工序那份直接看环境变量——开机时把 .env 里这几行补进 process.env（命令行给过的以命令行为准）。 ── */
(() => {
  const f = readEnvFile(join(HERE, '.env'));
  for (const k of ['FILM_BROWSER', 'FILM_FFMPEG', 'FILM_FFPROBE', 'FILM_PYTHON']) {
    if (!process.env[k] && f[k]) process.env[k] = f[k];
  }
})();

/* ── 出图接口（2026-10-21 · 资料/发笔记-出图接口-确认单.md）──
 *    ⑤ 一键出图：网页把这一张的提示词交给服务器，服务器用 .env 里那把方舟按量计费 Key
 *    （IMAGE_API_KEY，与文本那把分开）调 Seedream，图下载回 data/blobs/，只回 /api/blob/<id>。
 *    额度按张记：试用号送 10 张（一次性，不按月恢复）；正式档每月 150 张（1 号自然月滚）；
 *    全站每天再加一道 IMAGE_DAILY_CAP 张的上限（防换号刷）。
 *    先扣后调、失败退回——并发时也不会把额度冲穿；只有服务器半路崩了才可能留下一次已扣。
 *    账本：image_quota={ day:'YYYY-MM-DD', used:<今日全站张数>, by:{ <账号id>:{ month, used, trialUsed, total, ... } } }。 */
function imageMonth() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}
function imageQuotaRec(accId) {
  const q = (store.image_quota = store.image_quota || { day: '', used: 0, by: {} });
  if (!q.by || typeof q.by !== 'object') q.by = {};
  const month = imageMonth();
  const rec = (q.by[accId] = q.by[accId] || { month, used: 0, trialUsed: 0, total: 0, firstAt: Date.now(), lastAt: 0 });
  if (rec.month !== month) { rec.month = month; rec.used = 0; }   // 正式档按月清零；试用那 10 张永不清
  return rec;
}
function imagePaid(acc) {
  return acc.kind !== 'demo' && tierNow(acc, store.tier_table).label !== '免费';
}
function imageQuotaInfo(acc, env) {
  env = env || readEnv();
  const q = store.image_quota || {};
  const day = budgetDay();
  const month = imageMonth();
  const demo = acc.kind === 'demo';
  const paid = imagePaid(acc);
  const rec = (q.by && q.by[acc.id]) || null;
  const sameMonth = !!(rec && rec.month === month);
  const used = demo ? 0 : (paid ? (sameMonth ? Number(rec.used) || 0 : 0) : ((rec && Number(rec.trialUsed)) || 0));
  const max = demo ? 0 : (paid ? env.imgQuotaMonth : env.imgQuotaTrial);
  const tierLeft = demo ? 0 : Math.max(0, max - used);
  const pk = packSummary(store, acc.id);
  return {
    ok: true, mode: demo ? 'demo' : (paid ? 'paid' : 'trial'), unlimited: demo,
    month, used, max, tierLeft, packLeft: demo ? 0 : pk.left.image, left: tierLeft + (demo ? 0 : pk.left.image),
    keyReady: !!env.imgKey,
    dayUsed: q.day === day ? Number(q.used) || 0 : 0, dayCap: env.imgDailyCap,
    pack: pk,
  };
}
/* 角色定妆图（老板 2026-10-30 定）：「这种不常用的，默认给他用就好」——不限次数、不扣客户本人额度，
   只计入全站当日总张数与账号总量（全站那道闸还留着，防的是整站被刷穿）。
   老号 rec.charFree 里记的「前 3 张白送」不再看。 */
function imageQuotaTakeChar(acc, charId) {
  const env = readEnv();
  if (!env.imgKey) return { ok: false, code: 'no-key', error: '出图 Key 还没配，先自己传图（配好后这里就能一键出图）' };
  const q = (store.image_quota = store.image_quota || { day: '', used: 0, by: {} });
  const day = budgetDay();
  if (q.day !== day) { q.day = day; q.used = 0; }
  if ((Number(q.used) || 0) >= env.imgDailyCap) {
    return { ok: false, code: 'day-cap', error: `今天全站出图到上限了（${env.imgDailyCap} 张）——明天再来，或先自己传图` };
  }
  const rec = imageQuotaRec(acc.id);
  rec.total = (Number(rec.total) || 0) + 1;
  rec.lastAt = Date.now();
  q.used = (Number(q.used) || 0) + 1;
  acc.lastAt = Date.now();
  return { ok: true, tok: { accId: acc.id, paid: false, month: rec.month, day, charShot: String(charId || '').slice(0, 64) || 'char' } };
}
/* 先扣一张：返回 {ok, tok} 才允许去调接口；任何原因没扣成都不发请求。
   付费档先扣当月 150 张、再扣算力包；免费号先扣算力包（会过期）、再扣试用那 10 张；演示号不限张数。 */
function imageQuotaTake(acc) {
  const env = readEnv();
  if (!env.imgKey) return { ok: false, code: 'no-key', error: '出图 Key 还没配，先自己传图（配好后这里就能一键出图）' };
  const q = (store.image_quota = store.image_quota || { day: '', used: 0, by: {} });
  const day = budgetDay();
  if (q.day !== day) { q.day = day; q.used = 0; }
  if ((Number(q.used) || 0) >= env.imgDailyCap) {
    return { ok: false, code: 'day-cap', error: `今天全站出图到上限了（${env.imgDailyCap} 张）——明天再来，或先自己传图` };
  }
  /* 演示号：不按张限，只记全站当日用量与账号总量（演示 / 试用演示不被 10 张卡住） */
  if (acc.kind === 'demo') {
    const rec = imageQuotaRec(acc.id);
    rec.total = (Number(rec.total) || 0) + 1;
    rec.lastAt = Date.now();
    q.used = (Number(q.used) || 0) + 1;
    acc.lastAt = Date.now();
    return { ok: true, tok: { accId: acc.id, paid: false, demo: true, month: rec.month, day } };
  }
  const paid = imagePaid(acc);
  const rec = imageQuotaRec(acc.id);
  const used = paid ? rec.used : rec.trialUsed;
  const max = paid ? env.imgQuotaMonth : env.imgQuotaTrial;
  if (!paid) {
    const p = imagePackTake(store, acc);
    if (p) {
      q.used = (Number(q.used) || 0) + 1;
      if (acc) acc.lastAt = Date.now();
      return { ok: true, tok: { accId: acc.id, paid: false, month: rec.month, day, packId: p.id } };
    }
  }
  if (used < max) {
    if (paid) rec.used += 1; else rec.trialUsed += 1;
    rec.total = (rec.total || 0) + 1;
    rec.lastAt = Date.now();
    q.used = (Number(q.used) || 0) + 1;
    if (acc) acc.lastAt = Date.now();
    return { ok: true, tok: { accId: acc.id, paid, month: rec.month, day } };
  }
  if (paid) {
    const p = imagePackTake(store, acc);
    if (p) {
      q.used = (Number(q.used) || 0) + 1;
      if (acc) acc.lastAt = Date.now();
      return { ok: true, tok: { accId: acc.id, paid: false, month: rec.month, day, packId: p.id } };
    }
  }
  return {
    ok: false, code: 'quota',
    error: paid
      ? `这个月的 ${max} 张出图额度用完了——下月 1 日恢复，或加一份 30 元算力包（+30 张）；也可以先自己传图`
      : `试用送的 ${max} 张出图额度用完了——可以加一份 30 元算力包（+30 张），或先自己传图`,
  };
}
async function imageQuotaGiveBack(tok) {
  if (!tok) return;
  const q = store.image_quota;
  if (!q) return;
  if (tok.demo) {
    if (q.day === tok.day) q.used = Math.max(0, (Number(q.used) || 0) - 1);
    const rec = q.by && q.by[tok.accId];
    if (rec) rec.total = Math.max(0, (Number(rec.total) || 0) - 1);
    await persist();
    return;
  }
  if (tok.packId) {
    imagePackGiveBack(store, tok.accId, tok.packId);
    if (q.day === tok.day) q.used = Math.max(0, (Number(q.used) || 0) - 1);
    await persist();
    return;
  }
  const rec = q.by && q.by[tok.accId];
  if (tok.charFree || tok.charShot) {
    if (q.day === tok.day) q.used = Math.max(0, (Number(q.used) || 0) - 1);
    if (tok.charFree && rec && rec.charFree && rec.charFree[tok.charFree]) {
      rec.charFree[tok.charFree] = Math.max(0, (Number(rec.charFree[tok.charFree]) || 0) - 1);
    }
    if (rec) rec.total = Math.max(0, (Number(rec.total) || 0) - 1);
    await persist();
    return;
  }
  if (q.day === tok.day) q.used = Math.max(0, (Number(q.used) || 0) - 1);
  if (rec && rec.month === tok.month) {
    if (tok.paid) rec.used = Math.max(0, (Number(rec.used) || 0) - 1);
    else rec.trialUsed = Math.max(0, (Number(rec.trialUsed) || 0) - 1);
    rec.total = Math.max(0, (Number(rec.total) || 0) - 1);
  }
  await persist();
}
/* 页面递来的尺寸（'竖版 3:4' 之类）→ 方舟 size。只认这三档，别的按 3:4。 */
const IMG_SIZES = { '3:4': '1728x2304', '9:16': '1440x2560', '1:1': '2048x2048' };
function imageSizeOf(v) {
  const m = /(\d+)\s*[:：]\s*(\d+)/.exec(String(v || ''));
  return (m && IMG_SIZES[m[1] + ':' + m[2]]) || IMG_SIZES['3:4'];
}
/* 这台机器到方舟是跨境链路：实测 10-31、11-01 两次约两到三成请求在握手阶段直接超时
   （curl 正常，Node fetch 偶发 ETIMEDOUT / fetch failed）。出图一次要几十秒，
   一次抖动就退回额度太亏，所以连接级失败先自己重试三次；HTTP 报错（Key / 模型 / 审核）不重试。 */
async function fetchImgWithRetry(url, init, ctl, tries) {
  const n = tries || 3;
  let last = null;
  for (let i = 1; i <= n; i++) {
    try {
      return await fetch(url, init);
    } catch (e) {
      last = e;
      if (!e || e.name === 'AbortError') throw e;
      const code = String((e.cause && e.cause.code) || '');
      if (!/ETIMEDOUT|ECONNRESET|ECONNREFUSED|ENETUNREACH|EHOSTUNREACH|EAI_AGAIN|UND_ERR_CONNECT_TIMEOUT/.test(code)) throw e;
      if (i < n) await new Promise((r) => setTimeout(r, 600 * i));
    }
  }
  throw last;
}
/* 一次出图：扣额度 → 调方舟 → 下载原图 → 落 data/blobs → 回同源链接；失败退回额度
   refs＝参考图（IP 角色定妆照）的 blob id；opts.charId 有值＝这趟是「角色定妆图」，
   不限次数、不扣客户本人额度（仍计入全站当日张数）。 */
async function genNoteImageOnce(acc, prompt, sizeHint, refs, opts) {
  opts = opts || {};
  const take = opts.charId ? imageQuotaTakeChar(acc, String(opts.charId).slice(0, 64)) : imageQuotaTake(acc);
  if (!take.ok) return take;
  const env = readEnv();
  const size = imageSizeOf(sizeHint);
  const refImgs = (Array.isArray(refs) ? refs : []).map(blobDataUrl).filter(Boolean).slice(0, 3);
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 180000);
  try {
    /* 10-31 硬闸：出图全面禁真人写实。定妆照、图文配图、视频补画面全走这一条路，
       在这里统一追加，客户机上的旧提示词也绕不过去。 */
    const NO_REAL = '。整张图必须是画出来的（2D、3D、动漫、二次元、公仔、插画），不要真人照片、不要写实摄影、不要真实皮肤和布料质感；人物、背景、道具统一用同一种画法。';
    const safePrompt = /不要真人照片|不许真人|禁真人/.test(prompt)
      ? prompt
      : (String(prompt).replace(/[。\s]+$/, '') + NO_REAL);
    const reqBody = { model: env.imgModel, prompt: safePrompt, size, response_format: 'url', watermark: false };
    if (refImgs.length) reqBody.image = refImgs;   // 定妆照当参考：同一张脸、同一组标志物
    const r = await fetchImgWithRetry(env.imgBase + '/images/generations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.imgKey },
      body: JSON.stringify(reqBody),
      signal: ctl.signal,
    }, ctl, 3);
    const txt = await r.text();
    let j = null;
    try { j = JSON.parse(txt); } catch { /* 下面按错回 */ }
    if (!r.ok) {
      const msg = (j && j.error && (j.error.message || j.error.code)) || ('HTTP ' + r.status);
      throw new Error(msg);
    }
    if (!j) throw new Error('接口回了看不懂的内容');
    const item = (j.data && j.data[0]) || null;
    let buf = null, mime = 'image/png';
    if (item && item.b64_json) {
      buf = Buffer.from(String(item.b64_json), 'base64');
    } else if (item && item.url) {
      const ir = await fetch(String(item.url), { signal: ctl.signal });
      if (!ir.ok) throw new Error('图下载失败（HTTP ' + ir.status + '）');
      const ct = String(ir.headers.get('content-type') || '').toLowerCase();
      if (ct.indexOf('image/') === 0) mime = ct.split(';')[0];
      buf = Buffer.from(await ir.arrayBuffer());
    }
    if (!buf || !buf.length) throw new Error('接口没回图');
    if (buf.length > 30 * 1024 * 1024) throw new Error('出的图太大（超过 30MB）');
    /* 名字和类型都按文件头认真身：接口回的可能就是 JPEG（b64 那条路以前一律当 png），
       叫成 .png 会让发布端按扩展名认类型、递错给平台（2026-10-29 实踩） */
    const _sniff = (b) => {
      if (!b || b.length < 12) return '';
      if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return 'image/jpeg';
      if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return 'image/png';
      if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return 'image/gif';
      if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
      return '';
    };
    mime = _sniff(buf) || mime;
    const genExt = ({ 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' })[String(mime).toLowerCase()] || '.png';
    const id = putBlobBuf(buf, mime, 'gen-' + Date.now() + genExt, acc.id);
    if (!id) throw new Error('图没存下来');
    await persist();
    const q = imageQuotaInfo(acc, env);
    const qTxt = q.mode === 'paid' ? `本月 ${q.used}/${q.max}` : q.unlimited ? '演示号不限' : `试用 ${q.used}/${q.max}`;
    console.log(`[demo] 出图：${acc.name || acc.id} ${size}（${Math.round(buf.length / 1024)}KB）→ ${id}；${qTxt}，今日全站 ${q.dayUsed}/${q.dayCap}`);
    return { ok: true, url: '/api/blob/' + id, blobId: id, size, mode: q.mode, used: q.used, max: q.max, left: q.left, unlimited: !!q.unlimited };
  } catch (e) {
    await imageQuotaGiveBack(take.tok);
    const msg = (e && e.name === 'AbortError') ? '等接口太久（3 分钟）' : String((e && e.message) || e);
    console.log(`[demo] 出图失败（已退回 1 张额度）：${acc.name || acc.id} ${msg}`);
    return { ok: false, code: 'gen-failed', error: '出图失败（没扣张数）：' + msg };
  } finally {
    clearTimeout(timer);
  }
}
async function runImageAction(name, body, req) {
  const acc = resolveAccount(req);
  if (!acc) return { ok: false, error: '先领个号（或登录）就能用了', demo: 'need-account' };
  if (name === 'getImageQuota') return imageQuotaInfo(acc);
  const data = (body && body.data) || {};
  const prompt = String(data.prompt || '').trim();
  if (!prompt) return { ok: false, error: '提示词是空的——先把这一张的画面写出来' };
  if (prompt.length > 4000) return { ok: false, error: '提示词太长了（超过 4000 字）' };
  if (name === 'genCharImage') {
    return genNoteImageOnce(acc, prompt, data.size, data.refs, { charId: String(data.charId || '') });
  }
  return genNoteImageOnce(acc, prompt, data.size, data.refs);
}

/* ── 豆包配音（2026-11-03 · 资料/画面分组-硬切-音色-确认单-20261103.md §7）──
   客户浏览器递一句文字，这台服务器换真声；Key 不出服务器。
   字数先扣再念（念失败退回）：付费三档每月 2 万字、免费号 2000 字、演示号不限。
   服务器没配凭据 → 回 no-key，客户机自动换回微软免费声音，不让出片卡死。 */
async function runVoiceAction(name, body, req) {
  const acc = resolveAccount(req);
  if (!acc) return { ok: false, error: '先领个号（或登录）就能用了', demo: 'need-account' };
  const env = readEnv();
  if (name === 'voiceQuota') return { ok: true, ready: ttsReady(env), voices: DOUBAO_VOICES, ...voiceInfo(store, acc, Date.now()) };
  const data = (body && body.data) || {};
  const text = String(data.text || '').trim();
  const voice = String(data.voice || '');
  if (!text) return { ok: false, error: '这一句是空的' };
  if (text.length > 800) return { ok: false, error: '这一句太长了（最多 800 字）——先把它断成两幕' };
  if (!isDoubaoVoice(voice)) return { ok: false, error: '这个音色不在豆包列表里' };
  if (!ttsReady(env)) {
    return {
      ok: false, code: 'no-key',
      error: '服务器还没配豆包语音的 Key——先用免费声音（晓晓这些）出片，配好后这里自动可用',
    };
  }
  const chars = Array.from(text).length;
  const take = voiceTake(store, acc, chars, Date.now());
  if (!take.ok) return { ok: false, code: take.code, error: take.error, quota: take.info };
  try {
    const r = await synthDoubao(text, { voice, rate: data.rate, env, accId: acc.id });
    await persist();
    const info = voiceInfo(store, acc, Date.now());
    const qTxt = info.unlimited ? '演示号不限' : `${info.used}/${info.max}`;
    console.log(`[demo] 配音：${acc.name || acc.id} ${voice} ${chars} 字（${r.audio.length} 字节，${r.chunks} 块）；本月 ${qTxt}`);
    return { ok: true, audio: r.audio.toString('base64'), mime: 'audio/mpeg', durationMs: r.durationMs, used: chars, quota: info };
  } catch (e) {
    voiceGiveBack(store, acc, chars, Date.now());
    await persist();
    const msg = String((e && e.message) || e);
    console.log(`[demo] 配音失败（${chars} 字已退回）：${acc.name || acc.id} ${msg}`);
    return { ok: false, code: 'tts-failed', error: '这次没念成（字数已退回）：' + msg, quota: voiceInfo(store, acc, Date.now()) };
  }
}

/* ── 看图认内容（2026-10-22 · 素材库改版3）──
   客户浏览器只递「压缩后的小图」（data URL），原视频不上传；Key 只在这台服务器上换。
   认完即弃：不落盘、不写日志、不回传图片。方舟账号没开通看图模型时如实回 not-activated，
   界面据此禁用按钮并说明，不假装看懂了。 */
/* 探测图必须 ≥14px：方舟部分看图模型对 1×1 直接回 InvalidParameter，会误判成「未开通」 */
const VISION_TINY_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFElEQVR4nGPYRyJgGNUwqmH4agAABjc6H6TQwGQAAAAASUVORK5CYII=';
let _visionProbe = { at: 0, model: '', keyReady: false, active: false, code: '', error: '', hint: '' };
function visionActivationHint(model) {
  return '去火山方舟控制台 →「开通管理」搜 ' + (model || '看图模型') + ' → 点开通（按量付费）；开通后不用换 Key，回这里点「重新检查」。';
}
/* 判断顺序有讲究：方舟把「图太小」也回成 InvalidParameter，回包里还带着模型名，
   先判「没开通」就会把图的毛病说成没开通——所以先看图、再看网络，最后才说开通。 */
function visionErrInfo(e, model) {
  const raw = String((e && e.message) || e || '看图接口出错');
  const low = raw.toLowerCase();
  if (/too\s*small|too\s*large|dimension|pixel|太小|太大|分辨率/.test(low)) return { code: 'bad-image', error: '发给方舟的小图不合要求（尺寸太小或太大），方舟没收这张图', hint: '这不是没开通——点「重新检查」再试一次；切段、入库都不受影响' };
  if (/401|403|unauthor|invalid.*key|apikey|api key/.test(low)) return { code: 'bad-key', error: '看图 Key 不对或没权限：' + raw, hint: '检查 server/.env 的 IMAGE_API_KEY / VISION_API_KEY' };
  const notOpen = /未开通|not\s*activated|not\s*open|invalid.*(endpoint|model)|model.*not.*found|404/.test(low) || /未开通|不支持.*模型|模型.*不存在/.test(raw);
  if (notOpen) return { code: 'not-activated', error: '这个账号还没开通看图模型「' + (model || '未配置') + '」，认不了画面内容', hint: visionActivationHint(model) };
  if (/timeout|abort|超时/.test(low)) return { code: 'timeout', error: '看图接口等太久了，这次没认成', hint: '网络或方舟繁忙，过会儿再点一次' };
  if (/fetch failed|enotfound|econnrefused|econnreset|econn|certificate|self[- ]signed|unable to verify|socket|dns/.test(low)) return { code: 'network', error: '这台服务器连不上方舟，这次没认成', hint: '这不是没开通——过一会儿点「重新检查」再试；切段、入库都不受影响' };
  return { code: 'vision-failed', error: '看图这次没成：' + raw.slice(0, 160), hint: '点「重新检查」再试一次；切段、入库都不受影响' };
}
function visionJson(text) {
  let s = String(text || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a >= 0 && b > a) s = s.slice(a, b + 1);
  try { return JSON.parse(s); } catch (_) { return null; }
}
/* 网络/超时这一类失败是一次连着坏，隔几百毫秒再发基本就过去了；
   Key 不对、没开通这种再发也是同样报错，当场把错抛回去。 */
async function visionChatOnce(env, opts) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await visionChatOnceRaw(env, opts);
    } catch (e) {
      const code = visionErrInfo(e, env.visionModel).code;
      if (attempt >= 3 || (code !== 'network' && code !== 'timeout')) throw e;
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
}
async function visionChatOnceRaw(env, opts) {
  const o = opts || {};
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), Math.max(15000, Number(o.timeout) || 90000));
  try {
    const content = [];
    if (o.text) content.push({ type: 'text', text: String(o.text) });
    (o.images || []).forEach((im) => {
      if (im && /^data:image\//.test(String(im.url || ''))) content.push({ type: 'image_url', image_url: { url: String(im.url) } });
    });
    const r = await fetch(env.visionBase + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.visionKey },
      body: JSON.stringify({
        model: env.visionModel,
        messages: [
          { role: 'system', content: String(o.system || '你只看画面里看得见的东西，不猜人名、身份、品牌，不评价好坏。只按要求的 JSON 回。') },
          { role: 'user', content: content.length > 1 ? content : String(o.text || '') },
        ],
        temperature: Number(o.temperature) >= 0 ? Number(o.temperature) : 0.1,
        max_tokens: Math.max(8, Number(o.maxTokens) || 900),
      }),
      signal: ctl.signal,
    });
    const txt = await r.text();
    let j = null;
    try { j = JSON.parse(txt); } catch (_) {}
    if (!r.ok) {
      const msg = (j && j.error && (j.error.message || j.error.code)) || ('HTTP ' + r.status + (txt ? '：' + txt.slice(0, 180) : ''));
      throw new Error(msg);
    }
    const choice = (j && j.choices && j.choices[0]) || {};
    const out = String(((choice.message && choice.message.content) || choice.text) || '').trim();
    if (!out) throw new Error('看图接口没回内容');
    return { content: out, usage: (j && j.usage) || {} };
  } catch (e) {
    if (e && e.name === 'AbortError') throw new Error('等看图接口超时');
    throw e;
  } finally { clearTimeout(timer); }
}
async function visionProbe(force) {
  const env = readEnv();
  if (!env.visionKey) {
    _visionProbe = { at: Date.now(), model: env.visionModel, keyReady: false, active: false, code: 'no-key', error: '服务器还没配看图 Key（IMAGE_API_KEY / VISION_API_KEY）', hint: '配好 Key 后回这里点「重新检查」' };
    return _visionProbe;
  }
  if (!force && _visionProbe.at && _visionProbe.model === env.visionModel && Date.now() - _visionProbe.at < (_visionProbe.active ? 10 * 60 * 1000 : 60 * 1000)) return _visionProbe;
  if (budgetUsed() >= dailyCap()) {
    _visionProbe = { at: Date.now(), model: env.visionModel, keyReady: true, active: false, code: 'budget', error: '今天的服务器 AI 总预算用完了', hint: '明天再试' };
    return _visionProbe;
  }
  /* 重试已经收在 visionChatOnce 里（网络/超时试三次），这里只探一次、如实定性。 */
  let lastErr = null;
  try {
    await visionChatOnce(env, {
      system: '只回 OK 两个字母。',
      text: '这是一张测试小图。如果你能看到图片，只回 OK。',
      images: [{ url: VISION_TINY_PNG }],
      maxTokens: 8, timeout: 30000,
    });
    _visionProbe = { at: Date.now(), model: env.visionModel, keyReady: true, active: true, code: '', error: '', hint: '' };
    return _visionProbe;
  } catch (e) {
    lastErr = e;
  }
  const info = visionErrInfo(lastErr, env.visionModel);
  _visionProbe = { at: Date.now(), model: env.visionModel, keyReady: true, active: false, code: info.code, error: info.error, hint: info.hint };
  return _visionProbe;
}
function visionFrameList(frames) {
  const list = Array.isArray(frames) ? frames : [];
  const out = [];
  for (const f of list) {
    if (!f || !/^data:image\//.test(String(f.img || ''))) continue;
    if (String(f.img).length > 900 * 1024) continue;
    const t = Number(f.t);
    if (!isFinite(t) || t < 0) continue;
    out.push({ t: Math.round(t * 100) / 100, img: String(f.img) });
  }
  out.sort((a, b) => a.t - b.t);
  return out.slice(0, 240);
}
function visionTagPool(pool) {
  const arr = Array.isArray(pool) ? pool.map(x => String(x || '').trim()).filter(Boolean) : [];
  return Array.from(new Set(arr)).slice(0, 40);
}
/* 素材库四个大类怎么跟画面挂上（2026-11-09 老板定的）——只讲画面特征，不碰行业，
   行业词一个都不写：账号换行业，这套照样用。
   n 必须逐字等于 web/lib/asset-kinds.js 的 NP_MAT_CATS （池子是前端传上来的，对不上的那类会被 visionCatBrief 滤掉，AI 看都看不见它）。 */
const VISION_CATS = [
  { n: '我本人',     k: 'me',    d: '画面主体是账号本人——正脸、背影、手、侧面，露不露脸都算' },
  { n: '场馆',     k: 'place', d: '场地环境、门面、器材、窗外、成品摆出来；案例封面取这一类的第一帧' },
  { n: '现场',     k: 'work',  d: '正在上手干活的过程：施工、上课、制作、操作、收拾' },
  { n: '到店指引',   k: 'door',  d: '门头招牌、怎么走、停车 / 电梯、进门那一路；案例末段用它' },
  /* 2026-11-18 第 5 类：材料包固定的「优惠政策」那一格 */
  { n: '优惠政策',   k: 'promo', d: '价目牌、活动价、体验课政策、门口海报这类写清楚价钱 / 怎么报名的画面' },
];
function visionCatBrief(pool) {
  const hit = VISION_CATS.filter(c => pool.indexOf(c.n) >= 0);
  if (!hit.length) return '';
  return hit.map(c => c.n + '（' + c.d + '）').join('；') +
    '。tag 只准照抄上面的大类名本身，不要写括号里的解释；只有一个契合才填，拿不准留空'
}
function visionCatKey(name) {
  const c = VISION_CATS.find(x => x.n === String(name || '').trim());
  return c ? c.k : '';
}
/* 业务标签（2026-11-18）：AI 顺带认出的具体类别，比如单杠 / 平衡木 / 铺贴 / 搬运。
   一行一个行业，词表不写死，让模型按画面里的东西自己叫；空泛词和单字一律丢掉。 */
const VISION_BTAG_BAD = ['视频', '画面', '内容', '镜头', '素材', '场景', '动作', '人物', '东西', '物品', '其他人'];
function visionBtagList(v) {
  const arr = Array.isArray(v) ? v : (typeof v === 'string' ? v.split(/[、,，/／\s]+/) : []);
  const out = [];
  arr.forEach((x) => {
    let t = String(x || '').replace(/[「」“”"'《》()（）\[\]:：;；.。,，、]/g, '').trim();
    if (t.length > 8) t = t.slice(0, 8);
    if (t.length < 2 || VISION_BTAG_BAD.indexOf(t) >= 0) return;
    if (out.indexOf(t) < 0) out.push(t);
  });
  return out;
}
function visionBtagsOf(items) {
  const cnt = new Map();
  (items || []).forEach(x => visionBtagList(x && x.btags).forEach(t => cnt.set(t, (cnt.get(t) || 0) + 1)));
  const need = Math.max(1, Math.ceil((items || []).length / 3));
  return Array.from(cnt.entries())
    .filter(e => e[1] >= need)
    .sort((a, b) => b[1] - a[1])
    .map(e => e[0]).slice(0, 3);
}
const AI_GRAINS = {
  coarse: { label: '粗', min: 20, target: 25 },
  mid: { label: '中', min: 10, target: 15 },
  fine: { label: '细', min: 5, target: 8 },
};
function aiGrainProfile(grain, dur) {
  const key = AI_GRAINS[grain] ? grain : 'mid';
  const g = AI_GRAINS[key];
  const d = Math.max(0, Number(dur) || 0);
  const minLen = Math.min(g.min, Math.max(2.5, d / 2));
  return {
    key, label: g.label, target: g.target,
    minLen: Math.round(minLen * 10) / 10,
    maxN: Math.max(1, Math.ceil(d / g.target)),
  };
}
function visionPick(items, key) {
  const cnt = new Map();
  items.forEach(x => { const v = String((x && x[key]) || '').trim(); if (v) cnt.set(v, (cnt.get(v) || 0) + 1); });
  let best = '', n = -1;
  cnt.forEach((v, k) => { if (v > n) { n = v; best = k; } });
  return best;
}
/* 模型有时把提示词里的「在哪：/动作：」照抄进正文，段名里会多出一个标签前缀——入库前摘掉 */
function visionCleanText(s, max) {
  let t = String(s || '').replace(/[\r\n]+/g, ' ').trim();
  t = t.replace(/^(?:画面)?(?:在哪|位置|地点|场地|场景)\s*[:：]\s*/, '')
    .replace(/^(?:动作|做什么|在做什么)\s*[:：]\s*/, '')
    .replace(/^(?:阶段|做到哪一步|进度)\s*[:：]\s*/, '')
    .replace(/^画面是\s*[:：]?\s*/, '')
    .replace(/^[“"'《]+|[”"'》]+$/g, '')
    .trim();
  return max ? t.slice(0, max) : t;
}
function visionSummary(items, pool, seq) {
  const scene = visionPick(items, 'scene');
  const action = visionPick(items, 'action');
  const stage = visionPick(items, 'stage');
  const tags = [];
  if (pool.length) {
    const cnt = new Map();
    items.forEach(x => {
      const t = String((x && x.tag) || '').trim();
      if (t && pool.indexOf(t) >= 0) cnt.set(t, (cnt.get(t) || 0) + 1);
    });
    Array.from(cnt.entries()).sort((a, b) => b[1] - a[1]).forEach(([t]) => { if (tags.length < 2 && tags.indexOf(t) < 0) tags.push(t); });
  }
  const name = (scene && action && scene !== action ? scene + '·' + action : (scene || action || ('第 ' + (Number(seq) + 1) + ' 段'))).slice(0, 24);
  const bits = [];
  if (scene) bits.push('画面是' + scene);
  if (action) bits.push(action);
  if (stage) bits.push(stage);
  return { scene, action, stage, tags, btags: visionBtagsOf(items), name, desc: (bits.length ? bits.join('，') : '这一段画面里看不到明确内容').slice(0, 80) };
}
function visionStrong(a, b) {
  if (!a || !b) return false;
  if (a.scene && b.scene && a.scene !== b.scene) return true;
  if (a.stage && b.stage && a.stage !== b.stage) return true;
  return false;
}
function visionGroupFromBeats(beats, from, to, pool, base) {
  const items = [];
  for (let i = from; i <= to; i++) items.push(...(beats[i].items || []));
  const sm = visionSummary(items, pool, from);
  const b = base || {};
  const name = String(b.name || '').trim().slice(0, 24) || sm.name;
  const desc = String(b.desc || '').trim().slice(0, 80) || sm.desc;
  const tags = Array.isArray(b.tags) && b.tags.length ? b.tags.slice(0, 2) : sm.tags;
  const btags = Array.isArray(b.btags) && b.btags.length ? visionBtagList(b.btags).slice(0, 3) : sm.btags;
  return { from, to, a: beats[from].a, b: beats[to].b, name, desc, tags, btags };
}
/* 第二遍只发文字：把所有小段描述按时间顺序交给 AI，让它决定哪几段接成一大段。 */
async function visionGroups(env, beats, dur, prof, pool) {
  const lines = beats.map((b, i) => '[' + i + '] ' + b.a.toFixed(1) + '–' + b.b.toFixed(1) + '秒｜房间：' + (b.scene || '不明') +
    '｜动作：' + (b.action || '不明') + '｜阶段：' + (b.stage || '不明') + (b.tags.length ? '｜标签：' + b.tags.join('/') : '')).join('\n');
  const sys = '你在整理一条实拍视频的分段。只按看到的内容整理，不猜人名、身份、品牌，不评价好坏。严格只回 JSON。';
  const text = '你在整理一条实拍视频的分段。下面按时间顺序列出每一小段画面的描述（编号从 0 开始）。\n' +
    '请把讲同一件事、同一处地方的连续小段接成一大段；不要因为换动作、换工具、换角度、走近走远就断开。\n' +
    '只有换场地 / 区域、做事阶段明显变了、镜头对准完全不同的主体，才断开。宁可少切，不要切碎。\n' +
    '这条视频总长 ' + dur + ' 秒；按「' + prof.label + '」的目标，大约每段 ' + prof.target + ' 秒、最多 ' + prof.maxN + ' 段，每段最短约 ' + prof.minLen + ' 秒。\n' +
    '下面共 ' + beats.length + ' 条，必须每一条都覆盖到、不重不漏、前后相接（第一组从 0 开始，最后一组到 ' + (beats.length - 1) + ' 结束）。\n\n' +
    lines + '\n\n只回 JSON：{"groups":[{"from":0,"to":7,"name":"这一段叫什么（≤24字）","desc":"一句看得见的说明（≤80字）","tag":"从给定大类里挑0或1个，拿不准空着"}]}\n' +
    '大类只能从这些里挑：' + (visionCatBrief(pool) || (pool.join('、') || '（不给大类）')) + '。';
  const read = (r) => {
    const j = visionJson(r.content);
    const arr = j && Array.isArray(j.groups) ? j.groups : null;
    if (!arr || !arr.length) return null;
    let next = 0;
    for (const raw of arr) {
      const from = Number(raw && raw.from), to = Number(raw && raw.to);
      if (!Number.isInteger(from) || !Number.isInteger(to) || from !== next || to < from || to >= beats.length) return null;
      next = to + 1;
    }
    if (next !== beats.length) return null;
    return arr.map((raw) => {
      const from = Number(raw.from), to = Number(raw.to);
      let tag = String(raw.tag || '').trim();
      if (tag && pool.indexOf(tag) < 0) tag = '';
      return visionGroupFromBeats(beats, from, to, pool, {
        name: String(raw.name || '').trim(),
        desc: String(raw.desc || '').trim(),
        tags: tag ? [tag] : [],
      });
    });
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await visionChatOnce(env, { system: sys, text, maxTokens: 1600, temperature: 0.1, timeout: 90000 });
      const groups = read(r);
      if (groups) return groups;
    } catch (_) {}
  }
  return null;
}
/* 强边界只拆「换房间 / 换阶段」，且两边都够长才拆；不按动作拆。 */
function visionSplitStrong(groups, beats, prof, pool) {
  const out = [];
  groups.forEach((g) => {
    const cuts = [];
    for (let k = g.from; k < g.to; k++) {
      if (!visionStrong(beats[k], beats[k + 1])) continue;
      const left = beats[k].b - beats[g.from].a;
      const right = beats[g.to].b - beats[k + 1].a;
      if (left >= prof.minLen && right >= prof.minLen) cuts.push(k);
    }
    if (!cuts.length) { out.push(g); return; }
    let start = g.from;
    cuts.forEach((k) => { out.push(visionGroupFromBeats(beats, start, k, pool)); start = k + 1; });
    out.push(visionGroupFromBeats(beats, start, g.to, pool));
  });
  return out;
}
/* 档位护栏：短于最少秒数、或多于最多段数时，把最短的往旁边并；只并，不按动作拆。 */
function visionEnforce(groups, beats, prof, pool) {
  const list = groups.map(g => Object.assign({}, g));
  for (let guard = 0; guard < 500; guard++) {
    list.forEach((g) => { g.dur = g.b - g.a; });
    const over = list.length > prof.maxN;
    const hasShort = list.some(g => g.dur < prof.minLen - 0.05);
    if (!over && !hasShort) break;
    let best = null;
    for (let i = 0; i < list.length - 1; i++) {
      const a = list[i], b = list[i + 1];
      const strong = visionStrong(beats[a.to], beats[b.from]);
      const touchesShort = a.dur < prof.minLen - 0.05 || b.dur < prof.minLen - 0.05;
      if (strong && !touchesShort) continue;
      const cost = a.dur + b.dur;
      let better = !best;
      if (best && hasShort) {
        if (touchesShort && !best.touchesShort) better = true;
        else if (touchesShort === best.touchesShort && cost < best.cost) better = true;
      } else if (best && cost < best.cost) better = true;
      if (better) best = { i, cost, touchesShort };
    }
    if (!best) break;
    const a = list[best.i], b = list[best.i + 1];
    const merged = visionGroupFromBeats(beats, a.from, b.to, pool);
    merged.grainMerged = true;
    list.splice(best.i, 2, merged);
  }
  return list;
}
/* 分段：第一遍每批 8 帧、1 帧重叠，只记场景/动作/阶段/标签；
   把连续相同的描述攒成候选小段，第二遍整体合并，最后按粗细护栏落段。 */
async function visionSegments(env, data) {
  const frames = visionFrameList(data.frames);
  const dur = Number(data.dur) || 0;
  if (!(dur > 0.5)) throw new Error('这条视频读不出时长');
  if (frames.length < 2) throw new Error('抽到的画面太少，认不了分段');
  const cands = (Array.isArray(data.candidates) ? data.candidates : []).map(Number).filter(t => isFinite(t) && t > 0.4 && t < dur - 0.4).slice(0, 200);
  const pool = visionTagPool(data.tagPool);
  const prof = aiGrainProfile(data.grain, dur);
  const batches = [];
  for (let start = 0; start < frames.length; start += 7) {
    const part = frames.slice(start, start + 8);
    if (part.length >= 2) batches.push({ start, frames: part });
    if (start + 8 >= frames.length) break;
  }
  const labels = new Map();
  const changes = new Set();
  let okN = 0, lastErr = null;
  for (const bt of batches) {
    const lines = bt.frames.map((f, i) => '第' + (i + 1) + '张：t=' + f.t.toFixed(1) + '秒').join('\n');
    const sys = '你在看一条实拍视频的连续画面。只写画面里看得见的东西：在哪、谁在做什么动作、手上做到哪一步。你这一步只记录内容，不决定怎么分段；同时按给定的几个大类给每一帧挑最贴的一个（拿不准就空着，不硬塞）。另外按这一行的行话，给这一帧 0~2 个业务标签：看得见的器械 / 材料 / 工序 / 区域（比如 铺贴、搬运、放样、裁切、收口、灯带、铰链），每个 2~6 个字，看不出来就空着。不猜人名、身份、品牌，不评价好坏。严格只回 JSON。';
    const user = '按顺序看这 ' + bt.frames.length + ' 张画面，已知整条视频长 ' + dur + ' 秒。\n' + lines +
      '\n\n请回：{"frames":[{"i":0,"scene":"在哪：场地 / 区域 / 门口","action":"画面里谁在做什么","stage":"做到哪一步，看不见就空","tag":"从给定大类里挑0或1个","btags":["这一帧具体的器械 / 材料 / 工序，0~2个"]}],...每张都要},"changes":[内容明显变化的帧序号（从0开始）...]}\n' +
      '规则：changes 只标这三种——换场地 / 区域、做事阶段明显变了、镜头对准完全不同的主体；同一处换动作、换工具、换个角度、走近走远都不要标。拿不准就不标。第 1 张只是承接上一批，不要标。' +
      '大类只能从这些里挑：' + (visionCatBrief(pool) || (pool.join('、') || '（不给大类）')) + '。';
    try {
      const r = await visionChatOnce(env, { system: sys, text: user, images: bt.frames.map(f => ({ url: f.img })), maxTokens: 1000, temperature: 0.1 });
      const j = visionJson(r.content);
      if (!j) throw new Error('AI 回的格式看不懂');
      okN++;
      (Array.isArray(j.frames) ? j.frames : []).forEach((x) => {
        const li = Number(x && x.i);
        if (!(li >= 0 && li < bt.frames.length)) return;
        labels.set(bt.start + li, {
          scene: visionCleanText(x && x.scene, 20),
          action: visionCleanText(x && x.action, 30),
          stage: visionCleanText(x && x.stage, 30),
          tag: String((x && x.tag) || '').trim().slice(0, 20),
          btags: visionBtagList(x && x.btags).slice(0, 2),
        });
      });
      (Array.isArray(j.changes) ? j.changes : []).forEach((li) => {
        const i = Number(li);
        if (i > 0 && i < bt.frames.length) changes.add(bt.start + i);
      });
    } catch (e) { lastErr = e; }
  }
  if (!okN) throw lastErr || new Error('这次没认出来');
  const runs = [];
  let cur = null;
  frames.forEach((f, i) => {
    const x = labels.get(i) || { scene: '', action: '', stage: '', tag: '' };
    const key = x.scene + '\u0001' + x.action + '\u0001' + x.stage;
    if (!cur || key !== cur.key || changes.has(i)) {
      if (cur) runs.push(cur);
      cur = { i0: i, i1: i, a: i === 0 ? 0 : f.t, b: dur, key, items: [] };
    }
    cur.i1 = i;
    cur.items.push(x);
  });
  if (cur) runs.push(cur);
  const bounds = runs.map(r => Math.round(r.a * 10) / 10).concat(Math.round(dur * 10) / 10);
  /* 刀口落在「最后一张旧场景图」和「第一张新场景图」之间：这一秒里有扫到的真刀口就用它，
     没有就取正中间，不往新场景那边多带画面（最多 0.5 秒，原来最多带 1 秒）。 */
  for (let i = 1; i < runs.length; i++) {
    const oldT = frames[runs[i - 1].i1].t;
    const newT = frames[runs[i].i0].t;
    const mid = (oldT + newT) / 2;
    let at = mid, bestD = Infinity;
    cands.forEach((c) => {
      if (c < oldT - 0.05 || c > newT + 0.05) return;
      const d = Math.abs(c - mid);
      if (d < bestD) { bestD = d; at = c; }
    });
    bounds[i] = Math.round(Math.min(Math.max(at, bounds[i - 1] + 0.3), newT) * 10) / 10;
  }
  runs.forEach((r, i) => { r.a = bounds[i]; r.b = bounds[i + 1]; });
  let beats = runs.map((r, i) => {
    const sm = visionSummary(r.items, pool, i);
    return { a: r.a, b: r.b, items: r.items, scene: sm.scene, action: sm.action, stage: sm.stage, tags: sm.tags, name: sm.name, desc: sm.desc };
  });
  while (beats.length > 120) {
    let pick = -1, pickCost = Infinity;
    for (let i = 0; i < beats.length - 1; i++) {
      if (visionStrong(beats[i], beats[i + 1])) continue;
      const cost = (beats[i].b - beats[i].a) + (beats[i + 1].b - beats[i + 1].a);
      if (cost < pickCost) { pickCost = cost; pick = i; }
    }
    if (pick < 0) {
      for (let i = 0; i < beats.length - 1; i++) {
        const cost = (beats[i].b - beats[i].a) + (beats[i + 1].b - beats[i + 1].a);
        if (cost < pickCost) { pickCost = cost; pick = i; }
      }
    }
    if (pick < 0) break;
    const items = beats[pick].items.concat(beats[pick + 1].items);
    const sm = visionSummary(items, pool, pick);
    beats.splice(pick, 2, { a: beats[pick].a, b: beats[pick + 1].b, items, scene: sm.scene, action: sm.action, stage: sm.stage, tags: sm.tags, name: sm.name, desc: sm.desc });
  }
  const usableChange = Array.from(changes).some((gi) => { const f = frames[gi]; return f && f.t > 0.6 && f.t < dur - 0.6; });
  const whole = beats.length <= 1 && !usableChange;
  let groups, groupCount, secondPass;
  if (beats.length <= 1) {
    groups = [visionGroupFromBeats(beats, 0, beats.length - 1, pool)];
    groupCount = 1;
    secondPass = 'skipped';
  } else {
    const merged = await visionGroups(env, beats, dur, prof, pool);
    if (merged) {
      groups = visionSplitStrong(merged, beats, prof, pool);
      groupCount = merged.length;
      secondPass = 'merged';
    } else {
      groups = beats.map((_, i) => visionGroupFromBeats(beats, i, i, pool));
      groupCount = groups.length;
      secondPass = 'fallback';
    }
  }
  groups = visionEnforce(groups, beats, prof, pool);
  const segs = groups.map((g, i) => {
    const cat = String((g.tags || [])[0] || '').trim();
    return {
      a: Math.round(g.a * 10) / 10,
      b: Math.round(g.b * 10) / 10,
      name: String(g.name || '').trim().slice(0, 24) || ('第 ' + (i + 1) + ' 段'),
      tags: cat ? [cat] : [],
      mcat: visionCatKey(cat),
      btags: Array.isArray(g.btags) ? g.btags.slice(0, 3) : [],
      desc: String(g.desc || '').trim().slice(0, 80) || '这一段画面里看不到明确内容',
    };
  }).filter(s => s.b - s.a > 0.05);
  if (!segs.length) throw new Error('AI 没分出可用的段');
  return {
    ok: true, model: env.visionModel, grain: prof.key, segments: segs,
    frames: frames.length, batches: batches.length, partial: okN < batches.length,
    candidates: beats.length, groups: groupCount, whole, secondPass,
  };
}
/* 认段：每批 8 张关键帧，认名字 / 一个标签 / 一句说明；某张失败就回 ok:false，界面保底用模板 */
async function visionLabels(env, data) {
  const segs = (Array.isArray(data.segments) ? data.segments : [])
    .filter(s => s && String(s.id || '') && /^data:image\//.test(String(s.img || '')))
    .slice(0, 24);
  if (!segs.length) throw new Error('没有可认的关键帧');
  const pool = visionTagPool(data.tagPool);
  const items = [];
  for (let start = 0; start < segs.length; start += 8) {
    const part = segs.slice(start, start + 8);
    const text = '这是同一集合里 ' + part.length + ' 段素材的关键帧，顺序如下：\n' +
      part.map((s, i) => '第' + (i + 1) + '张 id=' + s.id + '（' + (Number(s.a) || 0) + '–' + (Number(s.b) || 0) + '秒）').join('\n') +
      '\n\n逐张认，只回 JSON：{"items":[{"id":"原样抄","scene":"这一张在哪：场地 / 区域 / 门口 / 路面（≤6字）","name":"这一段叫什么（在哪 + 在做什么，≤16字）","tag":"从给定大类里挑1个，拿不准空着","btags":["这一段具体的器械 / 材料 / 工序 / 区域，0~2个，每个2~6字"],"desc":"一句看得见的说明（在哪 + 谁在做什么，≤50字）"}]}\n' +
      '大类只能从这些里挑：' + (visionCatBrief(pool) || (pool.join('、') || '（不给大类）')) + '。btags 按这一行的行话写看得见的器械 / 材料 / 工序 / 区域（比如 铺贴、搬运、放样、裁切、收口、灯带、铰链），看不出来就空着。不猜人名/身份/品牌，不评价好坏。';
    try {
      const r = await visionChatOnce(env, { text, images: part.map(s => ({ url: String(s.img) })), maxTokens: 900, temperature: 0.1 });
      const j = visionJson(r.content);
      if (!j) throw new Error('AI 回的格式看不懂');
      const got = Array.isArray(j.items) ? j.items : [];
      part.forEach((s) => {
        const hit = got.find(x => x && String(x.id) === String(s.id)) || null;
        if (!hit) { items.push({ id: String(s.id), ok: false, error: '这张没认出来' }); return; }
        let tag = String(hit.tag || '').trim();
        if (tag && pool.indexOf(tag) < 0) tag = '';
        if (!tag && Array.isArray(s.hints)) tag = String(s.hints.find(t => pool.indexOf(String(t)) >= 0) || '');
        items.push({
          id: String(s.id), ok: true,
          scene: visionCleanText(hit.scene, 8),
          name: visionCleanText(hit.name, 24),
          tags: tag ? [tag] : [],
          mcat: visionCatKey(tag),
          btags: visionBtagList(hit.btags).slice(0, 3),
          desc: visionCleanText(hit.desc, 80),
        });
      });
    } catch (e) {
      part.forEach(s => items.push({ id: String(s.id), ok: false, error: String((e && e.message) || e) }));
    }
  }
  const okN = items.filter(x => x.ok).length;
  if (!okN) { const e = items.find(x => x.error); throw new Error((e && e.error) || '这次没认出来'); }
  return { ok: true, model: env.visionModel, items, failed: items.length - okN };
}
async function runVisionAction(name, body, req, accIn) {
  const acc = accIn || resolveAccount(req);
  if (!acc) return { ok: false, error: '先领个号（或登录）就能用了', demo: 'need-account' };
  const data = (body && body.data) || {};
  if (name === 'npVisionStatus') {
    const p = await visionProbe(!!data.force);
    return {
      ok: true, keyReady: p.keyReady, active: p.active, model: p.model,
      code: p.code, error: p.error, hint: p.hint,
      priceFrame: readEnv().visionPriceFrame,
      budgetLeft: Math.max(0, dailyCap() - budgetUsed()),
    };
  }
  const env = readEnv();
  if (!env.visionKey) return { ok: false, code: 'no-key', error: '服务器还没配看图 Key（IMAGE_API_KEY / VISION_API_KEY）', hint: '配好 Key 后回这里点「重新检查」' };
  if (budgetUsed() >= dailyCap()) return { ok: false, code: 'budget', error: '今天的服务器 AI 总预算用完了（每天上限 ' + dailyCap() + ' 次）——明天再试' };
  try {
    const out = name === 'npVisionSegments' ? await visionSegments(env, data) : await visionLabels(env, data);
    try { await bumpQuota(acc.id, name, true, false); } catch (_) {}
    return out;
  } catch (e) {
    const info = visionErrInfo(e, env.visionModel);
    console.log('[demo] 看图「' + name + '」失败：' + info.error);
    return { ok: false, code: info.code, error: info.error, hint: info.hint };
  }
}
/* 案例正文：只用每段说明里的信息，按挑段顺序写成一篇能直接进草稿的正文 */
async function textChatOnce(opts) {
  const o = opts || {};
  const env = readEnv();
  if (!env.key) throw new Error('服务器还没配写稿 Key（server/.env 的 AI_API_KEY）');
  const base = (env.base || 'https://api.deepseek.com/v1').replace(/\/+$/, '');
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 120000);
  try {
    const r = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.key },
      body: JSON.stringify({
        model: env.model || 'deepseek-chat',
        messages: [
          { role: 'system', content: String(o.system || '') },
          { role: 'user', content: String(o.user || '') },
        ],
        temperature: Number(o.temperature) >= 0 ? Number(o.temperature) : 0.7,
        max_tokens: Math.max(64, Number(o.maxTokens) || 1200),
      }),
      signal: ctl.signal,
    });
    const txt = await r.text();
    let j = null;
    try { j = JSON.parse(txt); } catch (_) {}
    if (!r.ok) {
      const msg = (j && j.error && (j.error.message || j.error.code)) || ('HTTP ' + r.status);
      throw new Error(msg);
    }
    const choice = (j && j.choices && j.choices[0]) || {};
    const out = String(((choice.message && choice.message.content) || choice.text) || '').trim();
    if (!out) throw new Error('接口没回内容');
    return { content: out, usage: (j && j.usage) || {} };
  } catch (e) {
    if (e && e.name === 'AbortError') throw new Error('等写稿接口超时');
    throw e;
  } finally { clearTimeout(timer); }
}
/* 案例插知识（2026-11-26）：正文在「为什么这么做」的地方插 1~3 处知识句，每句 15~25 字。
   来源只认这篇题上挂的 kb（笔记题挂 / 环节挂 / 段落挂，客户端合成一批标题传上来）——
   按标题到本号知识库现查，查不到就整段跳过，绝不自己补；不编数字、原话、承诺。
   返回 know:{titles,lines}；titles 用来校验 AI 交回的「这句出自哪条」，对不上就丢。 */
async function caseKbBrief(acc, data) {
  const want = (Array.isArray(data && data.kb) ? data.kb : [])
    .map(x => String((x && typeof x === 'object') ? (x.title || x.id) : x || '').trim())
    .filter(Boolean)
    .slice(0, 12);
  if (!want.length || !bg) return { titles: [], lines: '' };
  let entries = [];
  try {
    const r = await quotaCtx.run({ ip: 'case-kb', accountId: acc.id, swaps: 0, action: 'getKnowledgeBase' },
      () => bg.dispatch({ action: 'getKnowledgeBase' }));
    entries = (r && Array.isArray(r.entries)) ? r.entries : [];
  } catch (_) { entries = []; }
  const got = [];
  const seen = new Set();
  for (const t of want) {
    const hit = entries.find(e => {
      if (!e || e.isActive === false) return false;
      const et = String(e.title || '').trim();
      return !!et && (et === t || et.indexOf(t) >= 0 || t.indexOf(et) >= 0);
    });
    if (!hit) continue;
    const et = String(hit.title || '').trim();
    if (!et || seen.has(et)) continue;
    const body = String(hit.content || hit.text || '').replace(/\s+/g, ' ').trim().slice(0, 240);
    if (!body) continue;
    seen.add(et);
    got.push({ title: et, body: body });
  }
  if (!got.length) return { titles: [], lines: '' };
  return { titles: got.map(x => x.title), lines: got.map(x => '《' + x.title + '》：' + x.body).join('\n') };
}
/* AI 交回的知识句：必须是正文里真有的单独一句、长度 15~25 字（留一点余量）、来源还得是给过的那几条 */
function caseKnowsNorm(list, content, titles) {
  const okTitles = new Set((titles || []).map(String));
  const flat = String(content || '').replace(/\s+/g, '');
  const out = [], seen = new Set();
  (Array.isArray(list) ? list : []).forEach(x => {
    const t = String((x && (x.text || x.w)) || '')
      .replace(/^["“「『]+|["”」』]+$/g, '').replace(/\s+/g, '').replace(/[。！？!?，,；;、]+$/, '').trim();
    const k = String((x && (x.kb || x.src || x.source)) || '').replace(/^[《「【\[]+|[》」】\]]+$/g, '').trim();
    if (!t || !okTitles.has(k)) return;
    if (t.length < 12 || t.length > 30 || /[。！？!?]/.test(t)) return;
    if (!flat.includes(t) || seen.has(t)) return;
    seen.add(t); out.push({ text: t, kb: k });
  });
  return out.slice(0, 3);
}
const CASE_KNOW_RULES = [
  '【插知识】这一篇的题上挂了知识（见下面「题上挂的知识」）。在正文里「为什么这么做」的地方插 1~3 处知识句：',
  '1) 每处就一句话、15~25 个字，单独成句（前后用句号断死，不许和上下句拿逗号连成一长句）；',
  '2) 只讲知识里写明的东西，用来解释这个动作/工序为什么这么做；知识里没有的工序细节别补；',
  '3) 不编数字（尺寸、价格、工期、次数）、不编业主/家长原话、不承诺效果；知识原文里有数字可以照说，没写就一个数字都不出；',
  '4) 不要放在正文最后一句——结尾照旧自然收住，不下结论、不总结、不拔高；',
  '5) 这三处之间要岔开位置，别都挤在一段里；',
  '6) 另交一份 knows，把插进去的那几句原样抄回来，每句标上出自哪一条知识（kb 必须用给的标题原样）。',
];

async function runCaseArticleAction(body, req) {
  const acc = resolveAccount(req);
  if (!acc) return { ok: false, error: '先领个号（或登录）就能用了', demo: 'need-account' };
  const data = (body && body.data) || {};
  const segs = (Array.isArray(data.segments) ? data.segments : [])
    .map(s => ({
      name: String((s && s.name) || '').trim().slice(0, 30),
      desc: String((s && s.desc) || '').trim().slice(0, 160),
      tags: Array.isArray(s && s.tags) ? s.tags.map(x => String(x || '').trim()).filter(Boolean).slice(0, 3) : [],
    }))
    .filter(s => s.name || s.desc)
    .slice(0, 40);
  if (!segs.length) return { ok: false, error: '还没挑段——先勾几段素材' };
  if (budgetUsed() >= dailyCap()) return { ok: false, code: 'budget', error: '今天的服务器 AI 总预算用完了（每天上限 ' + dailyCap() + ' 次）——明天再试' };
  const info = acc.kind === 'demo' ? null : textQuotaInfo(store, acc, quotaUsed(acc.id));
  if (info && info.left <= 0) return { ok: false, code: 'quota', error: textQuotaBlockedText(acc, info) };
  const colName = String(data.colName || '').trim().slice(0, 40) || '这次做的案例';
  const brief = String(data.brief || '').trim().slice(0, 120);
  const kb = await caseKbBrief(acc, data);
  const lines = segs.map((s, i) => (i + 1) + '. ' + (s.name || '') + '：' + (s.desc || '') + (s.tags.length ? '（标签：' + s.tags.join('、') + '）' : '')).join('\n');
  try {
    const r = await textChatOnce({
      system: '你是小红书案例笔记的写手，行业以「集合」和「背景」里给的为准，不预设行业。只写正文，不写标题，不加话题标签，不用 Markdown，不用编号。只用给出的每段说明里的信息，不编数字、不编人名、不编品牌、不评价好坏。按拍摄顺序写，像带人从头走一遍；自然分段，口语一点，不要“首先/其次/最后”这种套话。' +
        (kb.lines ? '\n' + CASE_KNOW_RULES.join('\n') + '\n只输出一个 JSON 对象，前后不要任何解释文字：{"text":"正文","knows":[{"text":"插进正文里的一句（原样）","kb":"出自哪条知识的标题"}]}' : ''),
      user: '集合：' + colName + '\n背景：' + (brief || '（没写）') + '\n按这个顺序写一条案例正文：\n' + lines +
        (kb.lines ? '\n\n【题上挂的知识（插知识只能用这里面的内容，标 kb 用这里的标题）】\n' + kb.lines : '') +
        '\n\n' + (kb.lines ? '交 JSON。' : '直接给正文，别解释，别加引号。'),
      maxTokens: 1200, temperature: 0.65,
    });
    let text = String(r.content || '').trim().replace(/^```[a-z]*\s*/i, '').replace(/```$/, '').trim().replace(/^["“]|["”]$/g, '').trim();
    let knows = [];
    if (kb.lines) {
      const m = text.match(/\{[\s\S]*\}/);
      let obj = null;
      try { obj = JSON.parse(m ? m[0] : text); } catch (_) { obj = null; }
      if (obj && typeof obj.text === 'string') text = obj.text;
      text = text.replace(/^```[a-z]*\s*/i, '').replace(/```$/, '').trim().replace(/^["“]|["”]$/g, '').trim();
      knows = caseKnowsNorm(obj && obj.knows, text, kb.titles);
    }
    if (text.length > 1500) text = text.slice(0, 1500);
    if (text.length < 30) throw new Error('写出来的正文太短');
    if (knows.length) knows = caseKnowsNorm(knows, text, kb.titles);
    try { await bumpQuota(acc.id, 'genCaseArticle', true, true); } catch (_) {}
    return { ok: true, text, chars: text.length, knows: knows };
  } catch (e) {
    return { ok: false, code: 'gen-failed', error: '案例正文没写出来：' + String((e && e.message) || e) };
  }
}
/* 案例一条龙（2026-11-10 老板定）：勾完段，AI 一次给标题＋按段分的口播＋正文。
   讲法固定四块——场馆 → 本人（顺口说哪个场）→ 今天干了什么／谁表现怎么样 → 到店就一句招呼；
   每行不超过这段画面的字数上限（跟出片字幕同一把尺），不编人数/名字/效果。 */
/* 案例一条龙（2026-11-10 v2 老板定）：勾完段 → 只出三块「引言 / 内容 / 到店」。
   引言和到店按账号资料现拼（一般不用改）；内容由 AI 把各段画面说明融成一段故事。
   合并正文＝三块连起来，发帖和片子都用它；视频按每句真实朗读时长切镜。 */

/* 🎣 到店那两句的拼法（2026-11-17 老板定）：成片结尾必须带钩子；视频里只报店名＋片区，
   详细门址只写进正文——一长串门牌号念出来还上字幕，太啰嗦。
   写稿（runCaseScriptAction）和老稿补钩子（composeCaseDoorAction）共用这一处，别两边各写一套。
   钩子原话里的「＝」「＋」是给眼睛看的，口播转成「，」「、」。 */
function composeCaseDoor(cfg, acc, opts) {
  const o = opts || {};
  const prod = (cfg.product && typeof cfg.product === 'object') ? cfg.product : {};
  const persona = (cfg.persona && typeof cfg.persona === 'object') ? cfg.persona : {};
  let pText = String(persona.text || '').trim();
  if (!pText && persona.card && typeof persona.card === 'object') {
    pText = [persona.card.identity, persona.card.proof, persona.card.stance, persona.card.catchphrase]
      .map(x => String(x || '').trim()).filter(Boolean).join('；');
  }
  if (!pText) pText = String(persona.bio || '').trim();
  const indKey = o.indKey || (() => {
    const hay = [String(prod.industry || prod.category || ''), String((acc && acc.name) || ''), pText].join(' ');
    if (/全屋定制|定制柜|板材|柜体|工厂|旧房改造|翻新/.test(hay)) return 'custom';
    if (/家居|软装|沙发|窗帘|灯具|地毯|展厅/.test(hay)) return 'home';
    return 'fitness';
  })();
  const cty = (cfg.myCity && typeof cfg.myCity === 'object') ? cfg.myCity : {};
  const locShort = String(cty.district || cty.city || '').trim();
  const addrFull = String(cty.address || '').trim();
  const addrShort = String(cty.addressShort || '').trim();
  const addrMode = String(cty.addressMode || 'full');
  const addrSay = addrMode === 'none' ? '' : (addrMode === 'street' ? (addrShort || addrFull) : addrFull);
  const hookRaw = String(prod.hook || '').trim();
  const hookSpoken = (() => {
    if (!hookRaw || prod.hookInNote === false) return '';
    const body = hookRaw.replace(/\s*[＝=]\s*/g, '，').replace(/\s*[＋+]\s*/g, '、').replace(/[。\s]+$/, '').trim();
    if (!body) return '';
    const lead = indKey === 'fitness' ? '想让孩子来试试的，' : (indKey === 'home' ? '想换一套的，' : '想改的，');
    const tail = indKey === 'fitness' ? '过来就能上' : '当面聊就行';
    return lead + body + '，' + tail + '。';
  })();
  const hookMark = hookSpoken ? hookSpoken.replace(/^[^，]+，/, '').slice(0, 6) : '';
  const hookUp = /上门/.test(hookRaw);
  const doorPoi = String(cty.poi || '').trim();     // 店名只认门店名，不拿账号名冒充
  /* 上门型的钩子不喊「来店里」——人不上门，喊来店拧着 */
  const doorHead = hookUp ? '附近的朋友' : '附近的朋友来看看';
  const doorLongLoc = (() => {
    const lo = String(locShort || '').trim(), ad = String(addrSay || '').trim();
    if (ad && lo && ad.indexOf(lo) >= 0) return ad;   // 地址里已经带区名，就不再重复一遍
    return [lo, ad].filter(Boolean).join('，');
  })();
  const doorSayLoc = String(locShort || '').trim();
  const doorMainOf = (loc, at) => doorPoi
    ? (loc ? doorHead + '，' + doorPoi + at + loc : doorHead + '，我们店叫' + doorPoi)
    : (loc ? doorHead + '，店' + at + loc : (hookUp ? '' : doorHead + '，来店里坐坐'));
  const withHook = (t) => {
    const s = String(t || '').replace(/[。\s]+$/, '').trim();
    if (!hookSpoken) return s;
    if (hookMark && s.indexOf(hookMark) >= 0) return s + '。';
    return (s ? s + '。' : '') + hookSpoken;
  };
  /* 正文那句：店名＋详细地址＋钩子 */
  const doorText = [doorMainOf(doorLongLoc, '在'), hookSpoken].filter(Boolean).join('。');
  /* 视频念的那句：店名＋片区＋钩子，不报门牌 */
  const doorSayText = [doorMainOf(doorSayLoc, '就在'), hookSpoken].filter(Boolean).join('。');
  return { doorText: doorText, doorSayText: doorSayText, hookSpoken: hookSpoken, withHook: withHook, poi: doorPoi, addrMode: addrMode };
}

async function runCaseScriptAction(body, req) {
  const acc = resolveAccount(req);
  if (!acc) return { ok: false, error: '先领个号（或登录）就能用了', demo: 'need-account' };
  const data = (body && body.data) || {};
  const segs = (Array.isArray(data.segments) ? data.segments : [])
    .map(s => ({
      cat: String((s && s.cat) || '').trim().slice(0, 12),
      catName: String((s && s.catName) || '').trim().slice(0, 16),
      name: String((s && s.name) || '').trim().slice(0, 40),
      desc: String((s && s.desc) || '').trim().slice(0, 160),
      tags: Array.isArray(s && s.tags) ? s.tags.map(x => String(x || '').trim()).filter(Boolean).slice(0, 4) : [],
      secs: Math.max(1, Math.min(60, Number(s && s.secs) || 0)),
    }))
    .filter(s => s.name || s.desc)
    .slice(0, 30);
  if (!segs.length) return { ok: false, error: '还没挑段——先勾几段素材' };
  if (budgetUsed() >= dailyCap()) return { ok: false, code: 'budget', error: '今天的服务器 AI 总预算用完了（每天上限 ' + dailyCap() + ' 次）——明天再试' };
  /* 88 通道那条号只受「每月 8 篇」那本账管，个人文本额度既不查也不扣（判据在 mp88.mjs 那一处） */
  const lane88 = is88Lane(acc, store.tier_table);
  const info = (acc.kind === 'demo' || lane88) ? null : textQuotaInfo(store, acc, quotaUsed(acc.id));
  if (info && info.left <= 0) return { ok: false, code: 'quota', error: textQuotaBlockedText(acc, info) };
  const colName = String(data.colName || '').trim().slice(0, 40) || '今天干的活';
  const instruct = String(data.instruct || '').trim().slice(0, 200);
  const prev = (data.current && typeof data.current === 'object') ? data.current : null;
  const clean = (x) => String(x == null ? '' : x).replace(/^["“「『]+|["”」』]+$/g, '').trim();
  const prevContent = clean(prev && prev.content).slice(0, 400);
  const again = String(data.mode || '') === 'again' || !!prevContent;
  /* 最近几篇的正文（客户端从笔记档案带过来）：小名、开头句式、同一种案例别反复用 */
  const recentTexts = (Array.isArray(data.recentTexts) ? data.recentTexts : [])
    .map(x => clean(x).replace(/\s*\n+\s*/g, '').slice(0, 200))
    .filter(Boolean).slice(0, 3);
  const recentLine = recentTexts.length
    ? '最近写过的几篇（换对象、换称呼、换开头、换讲法——这些称呼、开头句式、用过的例子别再用）：\n' +
      recentTexts.map((t, i) => (i + 1) + '. ' + t).join('\n')
    : '';
  /* 题上挂了知识才插；一条都查不到就整段跳过（不插、不提示） */
  const kb = await caseKbBrief(acc, data);

  /* 人设／位置：开场"我是谁、做了多少年、这是我们的场馆"、到店"店在哪儿"都从账号资料读 */
  let cfg = {};
  try {
    const bag = bookBagFor(acc.id);
    cfg = (bag && bag.config && typeof bag.config === 'object') ? bag.config : {};
  } catch (_) {}
  const persona = (cfg.persona && typeof cfg.persona === 'object') ? cfg.persona : {};
  let pText = String(persona.text || '').trim();
  if (!pText && persona.card && typeof persona.card === 'object') {
    pText = [persona.card.identity, persona.card.proof, persona.card.stance, persona.card.catchphrase]
      .map(x => String(x || '').trim()).filter(Boolean).join('；');
  }
  if (!pText) pText = String(persona.bio || '').trim();
  const cty = (cfg.myCity && typeof cfg.myCity === 'object') ? cfg.myCity : {};
  const locParts = [cty.city, cty.district, cty.poi].map(x => String(x || '').trim()).filter(Boolean);
  const loc = locParts.join(' · ');
  const locShort = String(cty.district || cty.city || '').trim();
  const storeName = String(cty.poi || acc.name || '').trim();
  /* 店地址跟着人设页那个「怎么写」：完整 / 只到街道 / 正文不写（2026-11-12 老板要：到店那段直接说店名和位置） */
  const addrFull = String(cty.address || '').trim();
  const addrShort = String(cty.addressShort || '').trim();
  const addrMode = String(cty.addressMode || 'full');
  const addrSay = addrMode === 'none' ? '' : (addrMode === 'street' ? (addrShort || addrFull) : addrFull);

  const cleanLine = (x) => String(x == null ? '' : x).replace(/^["“「『]+|["”」』]+$/g, '').replace(/\s+/g, ' ').trim();
  /* 超长的别硬砍在半个词上：先找上限内最后一个标点收住，实在没有再硬截 */
  const fit = (s, n) => {
    s = String(s || '').trim();
    if (s.length <= n) return s;
    const head = s.slice(0, n);
    const cut = (head.match(/^[\s\S]*[，,、。；;！!？?]/) || [''])[0].replace(/[，,、。；;！!？?]+$/, '').trim();
    return cut.length >= Math.max(6, Math.round(n * 0.6)) ? cut : head.replace(/[，,、。；;！!？?]+$/, '').trim();
  };
  /* 正文超字数不留在半句上：先收在句号处（宁可少讲一句），没有句号就收在一个完整短句后补句号 */
  const fitEnd = (s, n) => {
    s = String(s || '').trim();
    if (s.length <= n) return s;
    const head = s.slice(0, n);
    const sentCut = (head.match(/^[\s\S]*[。！？!?]/) || [''])[0].replace(/[。！？!?]+$/, '').trim();
    if (sentCut.length >= Math.max(8, Math.round(n * 0.55))) return sentCut;
    const cut = (head.match(/^[\s\S]*[，,、；;]/) || [''])[0].replace(/[，,、；;。！？!?]+$/, '').trim();
    if (cut.length >= Math.max(6, Math.round(n * 0.4))) return cut + '。';
    return head.replace(/[，,、；;。！？!?]+$/, '').trim();
  };
  const splitSent = (s) => String(s || '').split(/(?<=[。！？!?；;])/).map(x => x.trim()).filter(Boolean);

  const introIdx = segs.map((s, i) => (s.cat === 'place' || s.cat === 'me') ? i : -1).filter(i => i >= 0);
  /* 优惠政策跟到店指引都算末段导流（2026-11-18 第 5 类） */
  const isDoor = (c) => c === 'door' || c === 'promo';
  const workIdx = segs.map((s, i) => (s.cat !== 'place' && s.cat !== 'me' && !isDoor(s.cat)) ? i : -1).filter(i => i >= 0);
  const doorIdx = segs.map((s, i) => isDoor(s.cat) ? i : -1).filter(i => i >= 0);
  const placeSecs = introIdx.reduce((n, i) => n + (segs[i].cat === 'place' ? segs[i].secs : 0), 0);
  const meTailSecs = introIdx.reduce((n, i) => n + (segs[i].cat === 'me' ? Math.min(segs[i].secs, 2) : 0), 0);
  const introSecs = placeSecs > 0 ? placeSecs + meTailSecs : introIdx.reduce((n, i) => n + segs[i].secs, 0);
  const doorSecs = doorIdx.reduce((n, i) => n + segs[i].secs, 0);
  const workSecs = workIdx.reduce((n, i) => n + segs[i].secs, 0);
  const introMax = Math.max(26, Math.min(48, Math.round(introSecs * 4.4) || 30));
  const prod = (cfg.product && typeof cfg.product === 'object') ? cfg.product : {};
  /* 行业口径：讲法池、默认禁忌、模板词都按人设和店名里认出的行当换（行业表已撤，不再读配置那个键） */
  const indKey = (() => {
    const hay = [String(prod.industry || prod.category || ''), String(acc.name || ''), pText].join(' ');
    if (/全屋定制|定制柜|板材|柜体|工厂|旧房改造|翻新/.test(hay)) return 'custom';
    if (/家居|软装|沙发|窗帘|灯具|地毯|展厅/.test(hay)) return 'home';
    return 'fitness';
  })();
  const IC = {
    fitness: {
      ind: '儿童体适能', who: '孩子', whos: '孩子们', reader: '家长', place: '场馆', scene: '课上',
      unit: '这节课', act: '练', worker: '教练',
      projEx: '走了平衡木、跨了栏，还上了单杠',
      caseEx: '坐不住、不敢上器械、动作不稳',
      changeEx: '上课能坐得住了、敢自己走完平衡木',
      detailEx: '走到一半停、要人托、落地晃一下',
      resultEx: '有人护着能翻成倒挂了',
      singleWhy: '单杠看着是翻上去，其实先练的是抓握和腰腹',
      quoteEx: '「哎，他在家连沙发都不敢跳，你们是怎么教的？」',
      listWhat: '给孩子选这种课',
      mythEx: '“孩子坐不住就是多动，长大就好了”',
      rollWhat: '今天来的几个孩子',
      priceEx: '一节课多少钱、一个月几节',
      swapSay: '“另一个孩子”“后面那个孩子”',
      noAdd: '“自己能行”“站稳了”',
      noNum: '不写精确年龄、成绩数字；变化只写到“能不能做到”，不编家长原话。',
      youSay: '“咱们”“您家孩子”',
    },
    home: {
      ind: '家居软装', who: '业主', whos: '业主', reader: '业主', place: '展厅', scene: '展厅和上门',
      unit: '这一单', act: '做', worker: '师傅',
      projEx: '上午上门量了一套房，下午给另一家送装沙发',
      caseEx: '尺寸不合、颜色跟想象的不一样、沙发进不了门',
      changeEx: '换完尺寸刚好、窗帘拉上光是暖的',
      detailEx: '拿卷尺比了三遍、电梯门差了五公分、靠背太矮脖子悬空',
      resultEx: '摆进去刚好卡住那面墙',
      singleWhy: '沙发看着是好不好看，其实先看坐深和坐高合不合适',
      quoteEx: '「我怕买回去摆不下，色卡看着挺好，到家会不会不搭？」',
      listWhat: '挑沙发和窗帘',
      mythEx: '“沙发越软越舒服”“窗帘越遮光越好”',
      rollWhat: '今天经手的几样东西',
      priceEx: '一套沙发、一副窗帘多少钱，预算怎么分',
      swapSay: '“另一样东西”“后面那件”',
      noAdd: '“业主特别满意”“完全没有味道”',
      noNum: '不写具体价格和交期除非资料里有；不编业主原话，不写小区名、门牌号。',
      youSay: '“咱们”“您家”',
    },
    custom: {
      ind: '全屋定制', who: '业主', whos: '业主', reader: '业主', place: '工厂', scene: '工厂和工地',
      unit: '这一单', act: '做', worker: '师傅',
      projEx: '上午在厂里盯柜体封边，下午去工地装柜门',
      caseEx: '尺寸没复准、板材不环保、装完缝隙大',
      changeEx: '柜门装上齐了、缝收住了',
      detailEx: '复尺差了两公分、铰链调了三遍、收口条留缝',
      resultEx: '柜门一排装齐，缝隙一致',
      singleWhy: '柜门看着是齐不齐，其实先看柜体尺寸和铰链调得准不准',
      quoteEx: '「你们这个报价里到底包不包五金和安装？」',
      listWhat: '定柜子',
      mythEx: '“柜子越多越好”“板材没味道就是环保”',
      rollWhat: '今天过手的几件',
      priceEx: '按投影面积还是展开面积、单价多少、工期几天',
      swapSay: '“另一件”“后面那件”',
      noAdd: '“业主特别满意”“一点缝都没有”',
      noNum: '不写具体价格和工期除非资料里有；不编业主原话，不写小区名、门牌号。',
      youSay: '“咱们”“您家”',
    },
  }[indKey];
  const IND_STYLES = {
    fitness: ['fitmove', 'fitchange', 'fitparent', 'fitemo', 'fitcoach', 'fitprep'],
    home: ['homem', 'homeinstall', 'homeaccept', 'homequote', 'homebudget', 'homeredo'],
    custom: ['cusboard', 'cusprice', 'cusquote', 'cussched', 'cusmyth', 'cusfactory'],
  };
  /* 写法：编号与客户端 NPC_CASE_STYLES 对齐（2026-11-15 扩到 18 种） */
  const CASE_STYLE = {
    process: { name: '过程汇报', mult: 4.5 },
    single: { name: '单点拆解', mult: 4.4 },
    contrast: { name: '前后对比', mult: 4.4 },
    qa: { name: '问答', mult: 4.4 },
    diary: { name: '现场日记', mult: 5.1 },
    quote: { name: '口吻转述', mult: 4.6 },
    list: { name: '清单', mult: 4.8 },
    reverse: { name: '结果倒叙', mult: 4.4 },
    myth: { name: '误区纠错', mult: 4.6 },
    detail: { name: '细节特写', mult: 4.4 },
    roll: { name: '挨个说一句', mult: 5.0 },
    calc: { name: '算账', mult: 4.8 },
    fitmove: { name: '动作拆解', mult: 4.4 },
    fitchange: { name: '课上变化', mult: 4.4 },
    fitparent: { name: '家长最常问', mult: 4.4 },
    fitemo: { name: '情绪处理', mult: 4.5 },
    fitcoach: { name: '教练视角', mult: 4.5 },
    fitprep: { name: '报班前提醒', mult: 4.8 },
    homem: { name: '量尺搭配', mult: 4.4 },
    homeinstall: { name: '送货安装', mult: 4.4 },
    homeaccept: { name: '验收细节', mult: 4.4 },
    homequote: { name: '业主原话', mult: 4.6 },
    homebudget: { name: '预算怎么分', mult: 4.8 },
    homeredo: { name: '翻新前后', mult: 4.4 },
    cusboard: { name: '板材五金', mult: 4.4 },
    cusprice: { name: '计价方式', mult: 4.8 },
    cusquote: { name: '报价单怎么看', mult: 4.8 },
    cussched: { name: '工期安装', mult: 4.4 },
    cusmyth: { name: '柜体设计误区', mult: 4.6 },
    cusfactory: { name: '工厂/工地实拍', mult: 4.4 },
  };
  const STYLE_ALIAS = { report: 'process', checklist: 'list' };
  const styleWant = String(data.style || '') || String(prod.caseStyle || '');
  const styleCanon = CASE_STYLE[styleWant] ? styleWant : (STYLE_ALIAS[styleWant] || '');
  /* 料不够、或者拿了别行业的讲法：换成能干的那个，不硬写 */
  const workN = workIdx.length;
  const styleFits = (k) => {
    if (!CASE_STYLE[k]) return false;
    if (IND_STYLES.fitness.includes(k) && indKey !== 'fitness') return false;
    if (IND_STYLES.home.includes(k) && indKey !== 'home') return false;
    if (IND_STYLES.custom.includes(k) && indKey !== 'custom') return false;
    const need = { process: 2, diary: 3, roll: 3, detail: 2, contrast: 2 }[k] || 0;
    return workN >= need;
  };
  let styleKey = styleCanon || '';
  if (!styleFits(styleKey)) styleKey = ['process', 'qa', 'single', 'list'].find(styleFits) || 'qa';
  const contentMax = Math.max(16, Math.min(260, Math.round((workSecs || 12) * CASE_STYLE[styleKey].mult)));
  /* 到店那句要给店名＋地址留位置：上限至少容得下整句模板，别把地址砍成半截 */
  const doorMaxBase = Math.max(14, Math.min(30, Math.round(doorSecs * 3.2) || 16));

  /* 引言／到店：模板现拼；上一版老板改过就沿用他的字，不重写 */
  const years = (pText.match(/[一二三四五六七八九十百零两\d]+\s*年/) || [''])[0].replace(/\s+/g, '');
  const locSay = String(locShort || '').replace(/[区县]$/, '');
  const who = storeName || String(acc.name || '').trim() || '这家店的老板';
  /* 开头那句「这就是我们的——」按行当换词：体适能＝场馆、家居软装＝展厅、全屋定制／旧房改造＝工厂；
     从账号名和人设里认，哪样都不像就还说场馆 */
  const siteWord = (() => {
    const hay = [String((prod && (prod.industry || prod.category)) || ''), String(acc.name || ''), pText].join(' ');
    if (/全屋定制|定制柜|板材|柜体|工厂|旧房改造|翻新/.test(hay)) return '工厂';
    if (/家居|软装|沙发|窗帘|灯具|地毯|展厅/.test(hay)) return '展厅';
    return '场馆';
  })();
  const yrClause = years ? ('，在' + (locSay || '这儿') + '做了' + years) : (locSay ? ('，在' + locSay) : '');
  const intro = fit(clean(prev && prev.intro) || ('大家好，我是' + who + yrClause + '，这就是我们的' + siteWord), introMax);
  /* 🎣 到店两句：拼法在 composeCaseDoor（正文带详细地址；视频只报店名＋片区＋钩子） */
  const doorPk = composeCaseDoor(cfg, acc, { indKey: indKey });
  const withHook = doorPk.withHook;
  const doorMax = Math.max(doorMaxBase, Math.min(140, doorPk.doorText.length || 20));
  const door = fit(withHook(clean(prev && prev.door) || doorPk.doorText), doorMax);
  const prevSay = clean(prev && prev.doorSay);
  const doorSay = fit(withHook(prevSay || doorPk.doorSayText), 140);

  const whoLine = '账号：' + String(acc.name || '').trim() + (storeName && storeName !== String(acc.name || '') ? '（店：' + storeName + '）' : '') + (loc ? '；位置：' + loc : '');
  const personLine = pText ? '人设里的身份和口气（照这个写，不许变成顾客/路人，也不报履历流水账）：' + pText.slice(0, 600) : '';
  /* 人设硬要求（2026-11-12 老板定）：每一篇正文都要听出「我」是谁、什么态度、怎么说——不再只当口气参考 */
  const pcard = (persona.card && typeof persona.card === 'object') ? persona.card : {};
  const pBits = [
    String(pcard.identity || '').trim() ? '身份：' + String(pcard.identity).trim() : '',
    String(pcard.stance || '').trim() ? '态度：' + String(pcard.stance).trim() : '',
    String(pcard.catchphrase || '').trim() ? '常挂嘴边的一句：' + String(pcard.catchphrase).trim() : '',
  ].filter(Boolean).join('；');
  const personaLock = (personLine || pBits)
    ? ['【每一篇都必须带上「我」】' + (pBits ? pBits + '。' : '') +
      '正文里至少有一句能听出我是谁、我是什么态度：用顺口的方式说（比如「我带体能八年」「我不说包会」），别整段自我介绍、别报履历流水账。',
      '这句每次换着说法：最近几篇里已经出现过的身份句、口号、口头禅，这次别原样搬，换个说法或者改讲我的态度和做法。',
      '就算在转述' + IC.reader + '或' + IC.who + '的话，说话的一直是「我」，不许整篇变成' + IC.reader + '、顾客的口气。',
      '交 JSON 时把正文里那句能听出「我」的话原样抄进 persona 字段（4~20 字）。'].join('\n')
    : '';
  /* 人设那句「常说的」「我是谁」最近刚原样用过 → 明令这一篇不许照搬（2026-11-12 实测：只写「换着说法」模型不听） */
  const banPhrases = [];
  if (recentTexts.length) {
    const cands = [
      String(pcard.catchphrase || ''), String(pcard.identity || ''), String(pcard.stance || ''),
      ...String(persona.text || '').split(/[。！？\n]+/).map(x => x.trim()).filter(x => x.length >= 6 && x.length <= 24),
    ];
    cands.forEach(p => {
      [p, p.split(/[，,；;]/)[0]].forEach(seg => {
        const s = String(seg || '').trim();
        if (s.length >= 4 && !banPhrases.includes(s) && recentTexts.some(t => t.includes(s))) banPhrases.push(s);
      });
    });
  }
  const banLine = banPhrases.length
    ? '下面这几句最近几篇刚原样用过，这一篇一个字都别照搬——意思可以留，换个说法讲，或者这次干脆只讲我的做法：' +
      banPhrases.slice(0, 5).map(x => '「' + x + '」').join('、')
    : '';
  const sps = Array.isArray(cfg.product && cfg.product.sellPoints) ? cfg.product.sellPoints : [];
  const sellLine = sps.length ? ('这个号的卖点（挑 1~2 条最贴的用，按意思重说，别照抄）：\n' +
    sps.slice(0, 6).map(x => '- ' + String((x && x.title) || '').trim() + '：' + String((x && x.content) || '').trim().slice(0, 90)).join('\n')) : '';
  /* 写稿禁忌与称呼：设置页「✍ 写稿禁忌」一栏管这两项。
     字段不存在＝没配过 → 按行业给默认六条；空数组＝老板明确清空 → 不做禁忌。 */
  const DEFAULT_TABOO = indKey === 'home' ? [
    '不承诺“最低价”“全网最便宜”',
    '不说“比别家强”，不贬低同行和其他卖场',
    '不编具体小区名、门牌号、楼层',
    '不替业主做结构改造、水电安全的判断',
    '不承诺“零甲醛”“绝对环保”',
    '不写没有依据的交期和折扣',
  ] : (indKey === 'custom' ? [
    '不承诺“零甲醛”“绝对环保”',
    '不说“比别家强”，不贬低同行',
    '不编具体小区名、门牌号、楼层',
    '不承诺“最低价”“全网最便宜”',
    '不替业主判断承重墙、结构能不能改',
    '不写没有依据的绝对工期',
  ] : [
    '不保证长高',
    '不保证体质达标、体测满分',
    '不说“几节课包会”',
    '不说“一个班固定几个人”，改说“小班”“人不多”',
    '不说“比别家强”，不贬低同行',
    '不替家长下医疗判断',
  ]);
  const tabooList = Array.isArray(prod.tabooList)
    ? prod.tabooList.map(x => String(x || '').trim()).filter(Boolean).slice(0, 20)
    : DEFAULT_TABOO;
  const isKid = indKey === 'fitness';
  const kidNick = isKid && prod.kidNickname !== false;
  /* 班额那条还在不在：决定「孩子们今天的状态」能不能报具体人数 */
  const classTaboo = isKid && tabooList.some(x => /班额|人数|几个人|多少人|几个孩子|多少孩子|一个班/.test(x));
  const tabooLine = tabooList.length
    ? ('这些不能写（写了就重写）：' + tabooList.join('；') + '。这条比下面「老板要这么改」优先，冲突时听这里的；被要求写禁忌里的内容，直接绕开，别把话头带出来（别写成“多少钱、有没有优惠”这种半句）。')
    : '';
  /* 班额那条还在：连“今天来了几个孩子”这种具体人数也不写——模型容易把“班额”和“今天到场人数”分开算 */
  const classLine = classTaboo ? '具体人数一个都不写：不管是“一个班几个”还是“今天来了几个”，都用“十来个”“七八个”“人不多”这种说法。这条同样比「老板要这么改」优先。' : '';
  /* 这一篇指定了孩子的叫法（改稿屏「孩子称呼」）：none＝这篇不起名，其它＝就用这个名字 */
  const kidNameWant = String(data.kidName || '').trim().slice(0, 6);
  const kidNone = kidNameWant === 'none';
  /* 报班提醒、误区纠错这两种本来不围着某个孩子讲，不硬要求起名；
     画面里本来就没孩子（纯场地/器材）也不硬要 */
  const kidInFrames = (segs || []).some(x => /孩子|小朋友|娃|男孩|女孩|小姑娘|小家伙/.test(String(x.name || '') + String(x.desc || '') + String((x.tags || []).join(''))));
  const kidForce = kidNick && !kidNone && kidInFrames && !['list', 'myth', 'fitprep'].includes(styleKey);
  const nickLine = kidNick
    ? ((kidNone ? '孩子不起名字，用“有个孩子”“一个上大班的孩子”这种说法，不写真实姓名、姓氏、全名。'
        : '孩子只用小名称呼（比如小宇、果果、豆豆这种，全篇用同一个），不写真实姓名、姓氏、全名。' +
          (kidForce ? '只要正文写到某一个具体孩子（哪怕只有一句），就必须给他一个小名，不要用“有个孩子”“一个孩子”来指一个正在做动作的具体孩子。' : '')))
    : (isKid ? '孩子不起名字，用“有个孩子”“一个上大班的孩子”这种说法，不写真实姓名、姓氏、全名。'
      : '不写真实姓名：用「一位' + IC.who + '」「有位' + IC.who + '」这种说法，不写小区名、门牌号、楼层。');
  const nickFixedLine = (kidNameWant && !kidNone && /^[\u4e00-\u9fa5]{1,4}$/.test(kidNameWant))
    ? '这一篇那个具体孩子就叫「' + kidNameWant + '」，全篇都用这个名字（不写姓氏和全名）。'
    : '';
  /* 老板 2026-11-12：稿里老是只讲动作、不落到孩子身上，名字自然就没有了 */
  const kidLandLine = kidForce
    ? '这条稿要落到人：至少讲到一个画面里的孩子，用他的小名说（比如“豆豆走到一半就停，我在旁边等着”），别整段只说练了什么、练得怎么样，一个孩子都不提。'
    : '';
  const nickAsk = kidNick
    ? (kidNone ? '用“有个孩子”这种说法，不起名字' : '给他起个小名叫着（比如小宇、果果、豆豆这种，全篇用同一个，不写姓氏和全名）')
    : (isKid ? '用“有个孩子”这种说法，不起名字' : '用「一位' + IC.who + '」这种说法');
  /* 讲法骨架（2026-11-15 扩到 18 种）：通用 12 用 IC 里的行业词现拼；行业 6 种各写各的。
     同一批画面标签，换骨架＝换一条稿。 */
  const groupState = indKey === 'fitness'
    ? (classTaboo
      ? '② 孩子们今天的状态：写多少人用“十来个”“七八个”这种大概说法，谁玩得最起劲，整体活不活跃；这段可以放开写，得像课堂上的样子。'
      : '② 孩子们今天的状态：人数可以照实说（这个号把班额那条禁忌删了），今天来了多少个孩子就写多少个，谁玩得最起劲，整体活不活跃；这段可以放开写，得像课堂上的样子。')
    : (indKey === 'home'
      ? '② 今天这一单的进度：到哪一步了、现场什么情况、' + IC.reader + '当时在不在场；这段可以放开写，得像现场的样子。'
      : '② 今天这一单的进度：到哪一步了、车间或工地什么情况、' + IC.reader + '最在意哪一点；这段可以放开写，得像现场的样子。');
  const STYLE_TIPS = {
    process: [
      '这一块是给' + IC.reader + '看的当天汇报，按这个顺序写（可以合并句子，但四层都要有）：',
      '① 今天' + IC.unit + '干了什么：一句话点名项目和动作（例：' + IC.projEx + '）。',
      groupState,
      '③ 讲一个具体的变化：' + nickAsk + '，原来是什么情况（' + IC.caseEx + '），' + IC.act + '完之后现在怎么样——只讲一个看得出的变化，讲清楚（比如' + IC.changeEx + '）。这个例子可以是平时真实见过的，不要求和画面里的是同一个，但别把画面里某个' + IC.who + '的动作安到别人身上。',
      '④ 把卖点织进这件事里：从下面给的卖点里挑 1~2 条最贴的，说成这件事里发生的变化，别整段念卖点、别写成广告词。',
      '对象和卖点换着来：讲哪个' + IC.who + '（' + IC.caseEx + '）、现在什么变化、用哪条卖点，每次挑不一样的；连着换一版时别把上一版的案例照搬。',
    ],
    single: [
      '这条只讲一个动作/操作。从素材里挑今天最有画面的一个（' + IC.projEx + ' 里选一个），其余最多一句带过，别铺开。',
      '按这个顺序写：',
      '① 今天重点就这一个，先一句话说它到底解决什么（比如' + IC.singleWhy + '）。',
      '② ' + IC.who + '一开始卡在哪：结合画面说清楚（比如' + IC.detailEx + '）。',
      '③ 我们怎么' + IC.act + '的：用大白话说，别写操作清单，也别写成电报句。',
      '④ 今天做到了什么：只写画面里看得到的（比如' + IC.resultEx + '），不写画面里没有的。',
      '⑤ 卖点挑 1 条，织进这个动作里。',
    ],
    qa: [
      '这条用“' + IC.reader + '问、我来答”的写法。',
      '① 开头先抛一个' + IC.reader + '最常问的问题，而且这个问题今天' + IC.scene + '正好能回答（比如' + IC.caseEx + '）。',
      '② 用今天' + IC.scene + '的画面回答：我们是怎么看的、怎么做的。',
      '③ 说一句平时我们碰到这类情况会先做什么。',
      '④ 今天有什么变化，只写画面里看得到的，别补' + IC.noAdd + '。',
      '⑤ 卖点挑 1 条织进去。',
      '开头要像真有人问，别写成“最近很多' + IC.reader + '问我”这种套话。',
    ],
    diary: [
      '这条像当天随手记的现场日记，按时间顺序讲，不总结大道理。',
      '① 进门 / ' + IC.place + '里是什么样。',
      '② 先' + IC.act + '了什么，' + IC.whos + '什么状态。',
      '③ 中间挑一个细节（' + IC.detailEx + '）说两句。',
      '④ 后面又' + IC.act + '了什么——注意换项目很可能是换' + IC.who + '，别把前后几段写成同一个人，换人就换称呼。',
      '⑤ 收尾一句今天的感受，别写欢迎到店。',
      '卖点最多挑 1 条，顺着某句话带出来，别硬塞；这条可以少讲卖点，把现场感写足。',
    ],
    contrast: [
      '这条讲一个前后对比，只讲同一段画面里的前后变化，别跨段合并，别编“以前那会儿”。',
      '① 先是什么样：比如' + IC.detailEx + '。',
      '② 后来什么样：同一段里后来' + IC.resultEx + '。只写画面看得到的结果，不补' + IC.noAdd + '。',
      '③ 中间我们做了什么：一句说清平时怎么' + IC.act + '。',
      '④ 一句卖点收住。',
      '对比要落在“能不能做到 / 合不合适”上；哪一段里看不出前后变化，就别硬拿来说。',
      '标题要讲这条片子里的事，不要写“同一段里的前后变化”这种内部说法。',
    ],
    quote: [
      '这条用“' + IC.reader + '跟我说了什么”的写法。',
      '① 开头原话引一句' + IC.reader + '说的话，像真人在门口跟你唠：可以带一点口语碎片（例：' + IC.quoteEx + '），但整句要念得顺，别堆语气词。',
      '② 接住这句话：用我的身份和做法回答（我会先看什么、先做哪一步），带上我自己的说法，别讲大道理。',
      '③ 落到今天画面里的一个' + IC.who + '，只写画面看得到的变化。',
      '④ 卖点最多一句，顺着这句对话带出来，别转成广告词。',
      '整篇是「我」在转述' + IC.reader + '的话，不是' + IC.reader + '在自述；对方的话只占一小句。',
    ],
    list: [
      '这条不汇报今天，改成「' + IC.listWhat + '之前，先看三件事」。',
      '① 开头一句就点明：' + IC.listWhat + '，先看三件事。',
      '② 三件事逐条说，每件一句标准，再接今天画面里的一个例子。',
      '③ 每一条都要带「我」的判断：我见过太多……、我不建议……、我一般先……',
      '④ 收尾一句我的态度，不喊到店、不总结大道理。',
    ],
    reverse: [
      '这条倒着讲：先给结果，再回头讲过程。',
      '① 第一句直接甩今天最出结果的那一下（' + IC.resultEx + '），让人想听下去。',
      '② 回头讲之前卡在哪、我当时怎么' + IC.act + '的——用「我」的做法说，别写成旁观者。',
      '③ 再说今天做到了哪一步，只写画面看得到的，不补' + IC.noAdd + '。',
      '④ 卖点挑 1 条收住。',
    ],
    roll: [
      '这条挨个说，一个对象一句。',
      '① ' + IC.rollWhat + '，一样一句，每句给一个小细节（' + IC.detailEx + '），别点名式罗列。',
      '② 中间穿插一两句我的旁白：我怎么看、我怎么' + IC.act + '，带上我的身份和经验。',
      '③ 最后收一句共同的变化或标准，再接一句我的态度。',
      '④ 换对象就换称呼（' + IC.swapSay + '），别把几个对象写混。',
    ],
    myth: [
      '这条先破一个' + IC.reader + '常见的误解。',
      '① 开头就抛误解：「很多' + IC.reader + '以为' + IC.mythEx + '，其实不是」。误解要跟今天画面里的事对得上。',
      '② 用今天画面上发生的事来证明，只写看得到的。',
      '③ 接我的做法：我平时怎么处理这类情况，带上我的身份和态度。',
      '④ 卖点挑 1 条，顺着误解的答案带出来。',
    ],
    detail: [
      '这条只挑两三个画面，每个画面一个细节，不铺全场、不讲流程。',
      '① 每段就一句画面里的小事（' + IC.detailEx + '），像随手记。',
      '② 每个细节后面带一句我的判断或做法，能听出是我在做。',
      '③ 短句、口语，不总结大道理、不喊口号。',
      '④ 卖点最多 1 条，可以不提。',
    ],
    calc: [
      '这条算一笔账，把' + IC.reader + '最关心的价格/数量/工期说清楚。',
      '① 先给一个具体的数（' + IC.priceEx + '），别绕。',
      '② 再说这个数是怎么来的：拆成两三块，每块一句。',
      '③ 用今天画面里具体的对象举例，让数字落到事情上。',
      '④ 说一句我不建议省的那一项，带上我的态度。',
      '⑤ 卖点最多 1 条。',
      '只写给的资料里有的数字；没给的不要编。',
    ],
    /* ── 体适能 6 种 ── */
    fitmove: [
      '这条只拆一个动作，把“看着是什么、其实练什么”说透。',
      '① 先点名动作（单杠 / 平衡木 / 跨栏 / 爬绳里选一个），一句话说它真正练的是什么。',
      '② 拆成两三个关键点：手怎么抓、脚怎么站、身体怎么收，用大白话说。',
      '③ 用今天的孩子举例：他卡在哪一步，我们怎么帮他过这一步。',
      '④ 今天做到了哪一步，只写画面看得到的。',
      '⑤ 卖点挑 1 条。',
    ],
    fitchange: [
      '这条只讲一个孩子这阵子的变化，不铺全班。',
      '① 先说原来什么样（坐不住、不敢上器械、落地不稳），说具体一点。',
      '② 再说现在什么样：只讲一个看得出的变化（能坐住半节课、敢自己走完平衡木）。',
      '③ 中间加一句我是怎么带的：先练什么、怎么鼓励。',
      '④ 卖点织进这个变化里。',
      '不写日期、不写几节课，变化只写到“能不能做到”。',
    ],
    fitparent: [
      '这条挑一个家长问得最多的问题，用今天的画面回答。',
      '① 开头直接复述那个问题（“孩子坐不住是不是多动”“几岁开始练合适”这种）。',
      '② 先给一句我的判断，不给模棱两可的话。',
      '③ 用今天课上的画面解释我为什么这么看。',
      '④ 说一句我平时会怎么带这类孩子。',
      '⑤ 卖点最多 1 条。',
    ],
    fitemo: [
      '这条讲一个孩子情绪上来的那一刻，以及我们怎么接住。',
      '① 先说当时发生了什么：哭了、不敢上、卡在原地、要找人。',
      '② 说我当时怎么做的：先不催、蹲下来、换一个简单动作、让他看着别人做。',
      '③ 说后来他怎么样了，只写画面看得到的。',
      '④ 收一句我的态度：孩子怕的时候，先接住情绪，再谈动作。',
      '不写心理分析，不替家长下判断。',
    ],
    fitcoach: [
      '这条用教练带课的视角写，讲“我在场上看到什么、怎么判断”。',
      '① 先说今天这节课我重点看什么（落地稳不稳、敢不敢松手、能不能听指令）。',
      '② 用一个孩子的画面举例：我看到了什么。',
      '③ 说我为什么在意这一点，跟平时怎么练有关。',
      '④ 卖点挑 1 条织进判断里。',
      '别写成教学大纲，像一个教练在跟家长解释。',
    ],
    fitprep: [
      '这条不汇报今天，讲“给孩子报体适能班之前，先看三件事”。',
      '① 开头点明：报班之前，先看三件事。',
      '② 三件事：一节课几个教练、孩子有没有机会被单独纠正、场地和器械安不安全。',
      '③ 每件事给一句判断标准，再接今天画面里的一个例子。',
      '④ 收一句我的态度，不贬低同行、不喊到店。',
    ],
    /* ── 家居软装 6 种 ── */
    homem: [
      '这条讲量尺和搭配：为什么尺寸和颜色要现场定。',
      '① 先说今天量了什么：沙发墙多宽、窗帘盒多深、进门通道多窄。',
      '② 说一个差点出错的尺寸（差几公分就进不了门 / 摆不下）。',
      '③ 说颜色和面料怎么跟业主家里对上：地板、墙面、采光。',
      '④ 落到今天这位业主最后选了什么，只写画面看得到的。',
      '不编小区名、门牌号。',
    ],
    homeinstall: [
      '这条讲送货安装这一天，业主最在意的其实是能不能顺利进门、装好。',
      '① 先说今天送装的是什么、几点到的。',
      '② 说进门这一段：电梯、楼道转角、拆包装，哪里卡了一下。',
      '③ 说安装和摆位：怎么调平、怎么对墙、怎么收边。',
      '④ 收一句业主当时的反应（概括说，不编原话）。',
      '卖点最多 1 条。',
    ],
    homeaccept: [
      '这条讲交付验收：我带着业主一项一项看。',
      '① 先说验收看哪几项：尺寸、缝隙、平整、颜色、开关顺不顺。',
      '② 挑今天查出的一个小问题说清楚（比如靠背和墙有缝、轨道有点涩），以及怎么处理。',
      '③ 说我们平时验收的标准，带上我的态度。',
      '④ 卖点挑 1 条。',
      '只写画面看得到的，不编“业主特别满意”。',
    ],
    homequote: [
      '这条用“业主跟我说了什么”的写法。',
      '① 开头引一句业主的原话（例：「我怕买回去摆不下，色卡看着挺好，到家会不会不搭？」）。',
      '② 接住这句话：我先问什么、怎么量、怎么拿样对比。',
      '③ 落到今天这单的结果，只写画面看得到的。',
      '④ 卖点最多一句。',
      '整篇是「我」在转述，不是业主自述。',
    ],
    homebudget: [
      '这条帮业主算预算：同样的钱先花在哪、后花在哪。',
      '① 先给一个总数或比例（比如沙发占一半、窗帘和灯占三成）。',
      '② 说哪几样值得多花：天天坐的、天天拉的、天天看的。',
      '③ 说哪几样可以先省：装饰性的、以后能换的。',
      '④ 用今天展厅里的东西举例。',
      '⑤ 收一句我的建议，带上态度。',
      '只写资料里有的数字，没给的不要编。',
    ],
    homeredo: [
      '这条讲一个空间翻新前后的对比。',
      '① 先说原来什么样：旧沙发塌了、窗帘透光、颜色发闷。',
      '② 说换完之后什么样：尺寸合了、光变暖了、颜色顺了。',
      '③ 中间说一句我们做对了哪一步（复尺、拿样、调灯）。',
      '④ 卖点挑 1 条收住。',
      '只写画面看得到的，不编“住了十年”这种过去。',
    ],
    /* ── 全屋定制 6 种 ── */
    cusboard: [
      '这条讲板材和五金：业主看不见，但决定柜子用几年。',
      '① 先说今天在看的板材是什么、封边怎么做的。',
      '② 说五金：铰链、导轨、拉手，什么等级，开合顺不顺。',
      '③ 说怎么判断：看封边、闻气味、开合试手感。',
      '④ 落到今天这单用了什么，只写画面看得到的。',
      '不承诺“零甲醛”，只说材料等级和做法。',
    ],
    cusprice: [
      '这条讲计价：按投影面积还是展开面积，差在哪。',
      '① 先把两种算法各用一句话说清。',
      '② 用今天这单的数字举例，算给业主看。',
      '③ 说哪些项目容易漏报：五金、见光板、拉篮、安装。',
      '④ 收一句我的建议，带上态度。',
      '只写资料里有的数字，没给的不要编。',
    ],
    cusquote: [
      '这条教业主看报价单，不讲今天干了什么也行。',
      '① 先说报价单先看哪三行：板材、五金、安装。',
      '② 说哪几个词最容易藏钱：见光板、收口、异形、加急。',
      '③ 用今天的一张报价单画面举例。',
      '④ 收一句我的态度：报价单越清楚，后面越少扯皮。',
      '不点名同行、不说“别家都坑”。',
    ],
    cussched: [
      '这条讲工期：从量尺到装完，每一步要多久。',
      '① 先把节点说清：复尺、出图、生产、送货、安装。',
      '② 说今天这一单走到哪一步了。',
      '③ 说哪一步最容易拖：复尺没复准、板材没到、工地没具备安装条件。',
      '④ 收一句我的做法：提前把哪件事确认好。',
      '不承诺绝对工期，说“正常情况下”。',
    ],
    cusmyth: [
      '这条先破一个做柜子的常见误区。',
      '① 开头抛误解（“柜子越多越好”“做到顶就一定好用”“板材没味道就是环保”）。',
      '② 用今天画面里的柜体证明为什么不是。',
      '③ 说我的做法：先问怎么用，再定尺寸和分区。',
      '④ 卖点挑 1 条。',
    ],
    cusfactory: [
      '这条带业主看工厂或工地，讲看不到的那一面。',
      '① 先说今天在厂里/工地看到什么（封边、开料、排孔、装柜门）。',
      '② 挑一个工序说清楚它为什么重要。',
      '③ 说我们平时怎么盯这一道。',
      '④ 收一句我的态度。',
      '只写画面里真正拍到的，不编车间规模。',
    ],
  };
  const styleIntro = STYLE_TIPS[styleKey];
  const list = segs.map((s, i) => {
    const tag = s.catName || ({ place: '场馆', me: '本人', work: '干活', door: '到店', promo: '优惠' })[s.cat] || '画面';
    const use = (s.cat === 'place' || s.cat === 'me') ? '；只配开头那句的画面，别写进内容'
      : ((s.cat === 'door' || s.cat === 'promo') ? '；只配最后那句招呼的画面，别写进内容' : '');
    return '[' + i + '] 【' + tag + '】' + (s.desc || s.name) +
      '（标签：' + (s.tags.length ? s.tags.join('、') : '无') + '；这段 ' + s.secs + ' 秒' + use + '）';
  }).join('\n');
  const system = [
    '你在给一家线下门店写一条「今天干活」短视频的中间那段口播。说话的人就是店主本人，对着镜头讲，不是广告文案。',
    whoLine, ...(personLine ? [personLine] : []), ...(personaLock ? [personaLock] : []),
    '开头那句（我是谁、做了几年、在哪个片区、这就是我们的' + siteWord + '）和最后一句到店招呼已经由系统写好了，你别写、也别重复。',
    '你只写中间「内容」这一块。这不是逐镜解说：别照着画面顺序一镜一句地复述；' +
      (isKid ? '今天哪个孩子练了什么、做到哪一步、我怎么带的，要用他的小名讲出来。'
        : '今天' + IC.unit + '做到哪一步、' + IC.who + '当时是什么情况、我怎么' + IC.act + '的，要用具体的事讲出来。'),
    ...styleIntro,
    sellLine,
    '【' + siteWord + '】【本人】【到店】那几段是给开头和结尾配画面的，它们的画面别写进内容。',
    '不同段可能是不同' + IC.who + '，别把几段并成同一个' + IC.who + '；一个对象只对应一段画面，换人就说' + IC.swapSay + '。',
    '只写画面看得到的结果：' + IC.resultEx + '；画面里没有的别补，别替画面加' + IC.noAdd + '。',
    styleKey === 'quote'
      ? (IC.reader + '那句原话可以带一句家里或现场的反应，但只一句、不编具体细节；讲现在这件事，就不写“以前那会儿”具体怎样、不写日期。')
      : '画面里没有的过去别硬编：讲画面里这个' + IC.who + '，就不写“刚来那会儿”具体怎样、不写日期；要讲真实见过的例子，用“咱们这儿有个' + IC.who + '”概括说，别安到画面里这个' + IC.who + '身上。',
    styleKey === 'quote'
      ? ('只写给的资料里有的数字；' + IC.reader + '那句原话就是概括出来的一句常见说法，别编具体家庭情况和承诺。')
      : IC.noNum,
    nickLine,
    ...(nickFixedLine ? [nickFixedLine] : []),
    ...(kidLandLine ? [kidLandLine] : []),
    tabooLine,
    classLine,
    '口气要亲切，像' + (isKid ? '课后跟来接孩子的家长' : '跟上门或到店的' + IC.reader) + '唠两句：可以说' + IC.youSay + '这种话，也可以用“哈”“呀”收一下，但别腻、别卖萌、别喊“亲”“家人们”。',
    '每句说完整，像对着人说话那样一口气讲完；不许写成“扶着挪两步”“拆成小步再来”这种电报句。',
    '口语，' + (styleKey === 'diary' ? '6~10' : '5~8') + ' 句，一段写完不分段；总共不超过 ' + contentMax + ' 字——这是硬上限，写超了会被截断。',
    '字数紧就先压场景描写和' + (isKid ? '项目' : '东西') + '罗列，' + IC.who + '的变化和卖点必须留着。',
    '结尾自然收住，别写“欢迎来店里”“附近的朋友来看看”“店在哪儿”这类到店招呼，系统会在后面接一句。',
    kb.lines ? CASE_KNOW_RULES.join('\n') : '',
    kb.lines ? '【题上挂的知识（插知识只能用这里面的内容，knows 的 kb 用这里的标题原样）】\n' + kb.lines : '',
    '全文不提镜头、视频、字幕、片段；不用“首先/其次/最后”；不堆感叹号；不带话题标签；不用 Markdown。',
    recentLine,
    banLine,
    recentTexts.length ? '标题也要贴着这一篇的画面和讲法自己取，不许跟最近几篇重样、别直接拿口号当标题。' : '',
    prevContent ? '上一版是：「' + prevContent + '」。这版要明显不一样：换一个' + IC.who + '讲、换一条卖点、换开头的说法，别重复上一版的句式和顺序。' : '',
    instruct ? '老板要这么改：' + instruct : '',
    (instruct && (tabooLine || classLine)) ? '最后再核一遍：上面那些禁忌和人数规则是硬的，改法里跟它冲突的部分不写。' : '',
    '顺手把这一篇的重点也标出来（3~6 个，最多 6 个）：挑' + IC.reader + '一听就记住的那几处，做成视频时会弹在画面上，所以只标真正重要的。',
    '每条的 w 必须从正文里原样抠出来（连续 2~14 个字），一个字都别改、别带标点，也别自己拼一句正文里没有的话；k 只能从这四个里选一个：' +
      'num＝数字、次数、时长、岁数（比如“三岁半”“练了八个月”）；' +
      'card＝一句判断或标准（比如“先练站稳再练走”“不硬扶着走”）；' +
      'step＝步骤、顺序（比如“先看他敢不敢上”“第一件事是暖身”）；' +
      'big＝能当小标题的短句（不超过 14 字，比如“他自己走完了平衡木”）。',
    '一句最多标一处；同一处别标两条；没有真正值得放大的，宁可不给，别为了凑数把整句都标上。',
    '只输出 JSON，不要解释、不要代码块：{"title":"不超过 20 字","content":"…","persona":"正文里那句能听出我是谁/我的态度的话（原样抄，4~20 字）","kidName":' +
      (isKid ? '"正文里那个孩子的称呼（比如小宇）；正文没写具体孩子就留空"' : '""') + ',"em":[{"w":"正文里原样的一段话","k":"num"},{"w":"…","k":"card"}]' +
      (kb.lines ? ',"knows":[{"text":"插进正文里的那一句（原样抄，不含句号）","kb":"出自哪条知识的标题"}]' : '') + '}',
  ].filter(Boolean).join('\n');
  const parseReply = (rawIn) => {
    let raw = String(rawIn || '').trim().replace(/^```[a-z]*\s*/i, '').replace(/```$/, '').trim();
    const m = raw.match(/\{[\s\S]*\}/);
    let obj = null;
    try { obj = JSON.parse(m ? m[0] : raw); } catch (_) { obj = null; }
    let content = cleanLine(obj && obj.content);
    if (!content && !obj) content = cleanLine(raw);   // AI 直接回了一段话也收下
    content = content
      .replace(/^内容[:：]\s*/, '')
      .replace(/\s*\n+\s*/g, '')
      .replace(/^["“「『]+|["”」』]+$/g, '')
      .trim();
    /* 结尾如果自己收了到店招呼，去掉——后面已经有到店那块了 */
    let sents = splitSent(content);
    while (sents.length > 1 && /(附近的朋友|欢迎来|来店里|店就在|店在哪儿|有空来|来找我)/.test(sents[sents.length - 1])) sents.pop();
    content = sents.join('').replace(/[。，]+$/, '').trim();
    const kidRaw = cleanLine(obj && obj.kidName).replace(/[“”"「」『』]/g, '').slice(0, 6);
    /* 重点词：AI 给的不一定规整（字段名、大小写、带了标点、压根不在正文里），这里全兜一遍；
       一条都对不上就当没给，出片时走规则兜底（数字/序数词） */
    const emFlat = content.replace(/[，。！？、；：""''（）\s]/g, '');
    const emKinds = { num: 'num', card: 'card', step: 'step', big: 'big' };
    const emSeen = new Set();
    const em = [];
    (Array.isArray(obj && obj.em) ? obj.em : []).forEach(x => {
      let w = '', k = '';
      if (typeof x === 'string') w = x;
      else if (x && typeof x === 'object') { w = x.w || x.word || x.text || x.t || ''; k = x.k || x.kind || x.type || x.style || ''; }
      w = String(w || '').replace(/[，。！？、；：""''（）\s]/g, '').trim();
      k = String(k || '').trim().toLowerCase();
      /* 模型偶尔只给词不给形态（或整条写成一个字符串）：带量的当数字，别的当重点卡，别整条丢掉 */
      if (!emKinds[k]) k = /^[0-9一二两三四五六七八九十]/.test(w) ? 'num' : 'card';
      if (w.length < 2 || w.length > 16) return;
      if (emSeen.has(w) || !emFlat.includes(w)) return;
      emSeen.add(w);
      em.push({ w: w, k: k });
    });
    return {
      aiTitle: cleanLine(obj && obj.title), content: content, sents: splitSent(content), mark: cleanLine(obj && obj.persona),
      kidName: (kidRaw && /^[\u4e00-\u9fa5]{1,4}$/.test(kidRaw) && content.includes(kidRaw)) ? kidRaw : '',
      em: em.slice(0, 6),
      knows: caseKnowsNorm(obj && obj.knows, content, kb.titles),
    };
  };
  /* 人设自检：正文里得真能听出「我」——AI 抄回的那句要在正文里，或正文里出现人设的身份/态度/口头禅 */
  const personaLanded = (content, mark) => {
    if (!personLine && !pBits) return true;
    const mk = String(mark || '').trim();
    if (mk.length >= 4 && content.includes(mk)) return true;
    const keys = [String(pcard.identity || ''), String(pcard.stance || ''), String(pcard.catchphrase || ''), String(pcard.proof || '')]
      .flatMap(x => String(x || '').split(/[，,；;。\s、]+/))
      .map(x => x.trim()).filter(x => x.length >= 4);
    return keys.some(k => content.includes(k));
  };
  const user = '素材文件夹：' + colName + '\n按画面顺序（下标从 0 开始）：\n' + list + '\n\n交 JSON。';
  const reusedLine = (content) => banPhrases.filter(p => String(content || '').includes(p)).slice(0, 3);
  /* 该起小名的那几种，别用“有个孩子”指一个正在做动作的具体孩子（“咱们这儿有个孩子”那种举例不算）；
     正文里真讲到孩子了，就得有一个小名（老板 2026-11-12：稿里不能老是没名字） */
  const unnamedKid = (content) => /(?<!咱们这儿)有个(孩子|小朋友)/.test(String(content || ''));
  const hasKidWord = (content) => /孩子|小朋友|娃|男孩|女孩|小家伙/.test(String(content || ''));
  const noKidName = (content, nm) => {
    const c = String(content || '');
    if (!hasKidWord(c)) return false;
    const n = String(nm || '').trim();
    return !(n && c.includes(n));
  };
  try {
    const r = await textChatOnce({ system: system, user: user, maxTokens: 900, temperature: again ? 0.9 : 0.7 });
    let parsed = parseReply(r.content);
    const why = [];
    const fixes = [];
    if (!personaLanded(parsed.content, parsed.mark)) {
      why.push('没把「我」写出来');
      fixes.push('必须有一句能听出我是谁、我是什么态度，但换个说法说（可以直接说身份/年资，或讲我的做法）');
    }
    const dup = reusedLine(parsed.content);
    if (dup.length) {
      why.push('照搬了最近用过的原话（' + dup.map(x => '「' + x + '」').join('、') + '）');
      fixes.push('上面点名的原话一个字都别再用');
    }
    const kidWantNow = (kidNameWant && !kidNone) ? String(kidNameWant) : '';
    if (kidForce && unnamedKid(parsed.content)) {
      why.push('把具体孩子写成了“有个孩子”，没起小名');
      fixes.push('文里那个具体孩子要带小名（小宇、果果、豆豆这种），全篇同一个，别写“有个孩子”');
    } else if (kidForce && !hasKidWord(parsed.content)) {
      why.push('整段只说练了什么，一个孩子都没提到');
      fixes.push('至少讲到一个画面里的孩子，用他的小名说' + (kidWantNow ? '（就用「' + kidWantNow + '」）' : '（小宇、果果、豆豆这种）'));
    } else if (kidForce && noKidName(parsed.content, kidWantNow || parsed.kidName)) {
      why.push('讲了孩子却没给小名');
      fixes.push('文里那个具体孩子要带小名' + (kidWantNow ? '，就用「' + kidWantNow + '」' : '（小宇、果果、豆豆这种）') + '，全篇同一个');
    }
    if (why.length) {
      const retrySys = system + '\n【补一道，上一版' + why.join('；') + '】' + fixes.join('；') + '，再交。';
      const r2 = await textChatOnce({ system: retrySys, user: user, maxTokens: 900, temperature: 0.8 });
      const p2 = parseReply(r2.content);
      const ok2 = p2.content && !reusedLine(p2.content).length
        && (!kidForce || (!unnamedKid(p2.content) && hasKidWord(p2.content) && !noKidName(p2.content, kidWantNow || p2.kidName)));
      if (ok2 && (personaLanded(p2.content, p2.mark) || !parsed.content)) parsed = p2;
      else if (!parsed.content && p2.content) parsed = p2;
    }
    const aiTitle = parsed.aiTitle;
    let content = parsed.content;
    let sents = parsed.sents;
    if (content.length < 8) throw new Error('AI 写的内容太短');
    content = fitEnd(content, contentMax);
    /* 班额那条还在时，模型偶尔会被「老板要这么改」带着报具体人数——兜一道：
       只动“今天来了四个孩子 / 班里五个娃”这种到场人数，画面里的“两个孩子在爬绳”不动。 */
    if (classTaboo) {
      content = content
        .replace(/(来了|一共|总共|班里|班上|课上|今天有|今天来)\s*([0-9]{1,3}|[一二两三四五六七八九十]{1,2})\s*个?\s*(孩子|人|娃|小朋友)/g, '$1十来个$3')
        .replace(/十来来个/g, '十来个');
    }
    const title = cleanLine((prev && prev.title) || aiTitle).slice(0, 20) || colName;
    /* 截断、改人数之后正文里已经没有的重点词就丢掉，别留一条匹配不上的 */
    const flatFinal = content.replace(/[，。！？、；：""''（）\s]/g, '');
    const em = (parsed.em || []).filter(x => flatFinal.includes(x.w)).slice(0, 6);
    const body = [intro, content, door].filter(Boolean).join('\n\n');

    /* 老界面兜底：按原来的 groups/lines 形状回一份（逐段一句），新界面只认三块 */
    const groups = [];
    if (introIdx.length) groups.push({ role: 'intro', segIdx: introIdx, text: intro, max: introMax, secs: introSecs });
    workIdx.forEach((i, k) => {
      const max = Math.max(9, Math.min(36, Math.round(segs[i].secs * 3.2)));
      const part = k < workIdx.length - 1 ? (sents[k] || '') : (sents.slice(k).join('') || sents[sents.length - 1] || '');
      groups.push({ role: 'work', segIdx: [i], text: fit(part, max), max, secs: segs[i].secs });
    });
    if (doorIdx.length) groups.push({ role: 'door', segIdx: doorIdx, text: door, max: doorMax, secs: doorSecs });
    const lines = segs.map(() => '');
    const maxBy = segs.map(() => 0);
    groups.forEach(g => g.segIdx.forEach(i => { lines[i] = g.text; maxBy[i] = g.max; }));

    try { await bumpQuota(acc.id, 'genCaseScript', !lane88, true); } catch (_) {}
    const knows = parsed.knows.length ? caseKnowsNorm(parsed.knows, content, kb.titles) : [];
    return {
      ok: true, blocks: true, title: title, intro: intro, content: content, door: door, doorSay: doorSay, body: body,
      em: em, knows: knows,
      style: styleKey, styleName: CASE_STYLE[styleKey].name,
      kidName: kidNone ? ''
        : (kidNameWant && content.includes(kidNameWant)) ? String(kidNameWant)
          : (String(parsed.kidName || '') && content.includes(String(parsed.kidName))) ? String(parsed.kidName) : '',
      blockMax: { intro: introMax, content: contentMax, door: doorMax },
      groups: groups, lines: lines, bodyOld: body, max: maxBy, loc: loc, introSecs: introSecs,
    };
  } catch (e) {
    return { ok: false, code: 'gen-failed', error: '这条内容没写出来：' + String((e && e.message) || e) };
  }
}

/* 案例发布信息（2026-11-18）：按定稿正文＋画面说明出 3 条钩子标题和 5~6 个话题。
   标题只当候选给人挑、话题给人删——都不自动改正文。 */
async function runCasePubInfoAction(body, req) {
  const acc = resolveAccount(req);
  if (!acc) return { ok: false, error: '先领个号（或登录）就能用了', demo: 'need-account' };
  const data = (body && body.data) || {};
  const text = String(data.body || '').trim().slice(0, 2000);
  if (!text) return { ok: false, error: '正文还是空的——先写正文再来定标题' };
  if (budgetUsed() >= dailyCap()) return { ok: false, code: 'budget', error: '今天的服务器 AI 总预算用完了（每天上限 ' + dailyCap() + ' 次）——明天再试' };
  const lane88 = is88Lane(acc, store.tier_table);
  const info = (acc.kind === 'demo' || lane88) ? null : textQuotaInfo(store, acc, quotaUsed(acc.id));
  if (info && info.left <= 0) return { ok: false, code: 'quota', error: textQuotaBlockedText(acc, info) };
  let cfg = {};
  try {
    const bag = bookBagFor(acc.id);
    cfg = (bag && bag.config && typeof bag.config === 'object') ? bag.config : {};
  } catch (_) {}
  const cty = (cfg.myCity && typeof cfg.myCity === 'object') ? cfg.myCity : {};
  const city = String(cty.city || '').trim();
  const district = String(cty.district || '').trim();
  const poi = String(cty.poi || '').trim();
  const not = (Array.isArray(data.not) ? data.not : []).map(x => String(x || '').trim()).filter(Boolean).slice(0, 3);
  const segs = (Array.isArray(data.segs) ? data.segs : []).map(s => ({
    name: String((s && s.name) || '').trim().slice(0, 40),
    desc: String((s && s.desc) || '').trim().slice(0, 120),
    tags: Array.isArray(s && s.tags) ? s.tags.map(x => String(x || '').trim()).filter(Boolean).slice(0, 4) : [],
  })).filter(s => s.name || s.desc).slice(0, 20);
  const system = [
    '你在给一家线下门店的小红书笔记定发出去要用的「标题」和「话题」。读者是本地有需求的普通人，不是同行。',
    '标题给 3 条，每条都要：',
    '1) 20 字以内（含标点）；',
    '2) 三条钩子各不一样——从「疑问」「具体数字或结果前置」「反常识」「身份代入」里挑三种，别三条一个路子；',
    '3) 必须落在正文里真有的东西上：具体的孩子小名、练的项目、到店或上门的场景，让人一眼看见画面；',
    '4) 前 6 个字就要有画面或反差，别把最抓人的词放后面；',
    '5) 不用口号、不写「前后变化」「同一段」这类内部说法、不提平台名、不承诺效果（几天见效、包会这种）、不编数字；',
    '6) 别用「今天在XX」这种报流水账的开头。',
    '话题给 5~6 个：',
    '1) 每个 2~6 个字，不带 # 号，中间不带空格；',
    '2) 要有：1~2 个泛流量大话题（比如 育儿日常、儿童运动）+ 2~3 个垂类话题（按正文里练的项目或做的事）+ 1~2 个同城话题（用给的城市或区）；没给城市就不出同城；',
    '3) 不要「免费」「福利」「推荐」「必看」这类营销词。',
    '只输出一个 JSON 对象，前后不要任何解释文字：{"titles":["标题1","标题2","标题3"],"tags":["话题1","话题2","话题3","话题4","话题5"]}',
  ].join('\n');
  const user = [
    '【门店】' + (poi || '（没填）') + '　【所在】' + ([city, district].filter(Boolean).join(' ') || '（没填）'),
    '【正文】\n' + text,
    segs.length ? '【画面说明】\n' + segs.map((s, i) => (i + 1) + '. ' + (s.name || '') + (s.desc ? '：' + s.desc : '') + (s.tags.length ? '（标签：' + s.tags.join('、') + '）' : '')).join('\n') : '',
    not.length ? '【已经给过的标题（这次都别再给）】' + not.join('｜') : '',
  ].filter(Boolean).join('\n\n');
  try {
    const r = await textChatOnce({ system, user, maxTokens: 700, temperature: 0.85 });
    const m = String(r.content || '').match(/\{[\s\S]*\}/);
    let obj = null;
    try { obj = JSON.parse(m ? m[0] : String(r.content || '')); } catch (_) { obj = null; }
    const clean = x => String(x == null ? '' : x).replace(/^["“「『#]+|["”」』]+$/g, '').replace(/\s+/g, ' ').trim();
    const titles = (Array.isArray(obj && obj.titles) ? obj.titles : [])
      .map(x => clean(x))
      .filter(Boolean)
      .map(t => {
        const arr = Array.from(t);
        return (arr.length > 20 ? arr.slice(0, 20).join('').replace(/[，、：；…—]+$/, '') : t).trim();
      })
      .filter(Boolean).slice(0, 3);
    const tags = (Array.isArray(obj && obj.tags) ? obj.tags : [])
      .map(x => clean(x).replace(/[#\s]/g, ''))
      .filter(t => t.length >= 2 && t.length <= 8)
      .slice(0, 6);
    if (!titles.length && !tags.length) throw new Error('没给出能用的标题或话题');
    try { await bumpQuota(acc.id, 'genCasePubInfo', !lane88, true); } catch (_) {}
    return { ok: true, titles: titles, tags: tags };
  } catch (e) {
    return { ok: false, code: 'gen-failed', error: '标题话题没想出来：' + String((e && e.message) || e) };
  }
}

/* 老案例稿补给（2026-11-17）：稿子是接钩子之前写的，只有正文那条到店句，没有视频念的那条。
   打开时按现在的基础配置补一条「视频里念的那句」（店名＋片区＋钩子）——正文一个字不动。
   认不准就不补：正文里的店名跟现在配的门店名对不上（换过店/改过名），或基础配置里没钩子。 */
async function composeCaseDoorAction(body, req) {
  const acc = resolveAccount(req);
  if (!acc) return { ok: false, error: '先领个号（或登录）就能用了', demo: 'need-account' };
  const data = (body && body.data) || {};
  let cfg = {};
  try {
    const bag = bookBagFor(acc.id);
    cfg = (bag && bag.config && typeof bag.config === 'object') ? bag.config : {};
  } catch (_) {}
  const pk = composeCaseDoor(cfg, acc);
  if (!pk.hookSpoken) return { ok: true, skip: 'no-hook' };
  const door = String(data.door || '').trim();
  /* 只有认得出「同一家店」才动它：店名对不上就是换过店，别拿新店的地址去改老稿 */
  if (door && pk.poi && door.indexOf(pk.poi) < 0) return { ok: true, skip: 'poi-mismatch' };
  return { ok: true, door: pk.doorText, doorSay: pk.doorSayText, hookSpoken: pk.hookSpoken };
}

/* ── 免费额度（v4 起；v5 起挂账号）：每个账号前 N 次"动服务器 Key 的生成"由我们请客；
 *    到线就拦、要求填自己的 Key（继承换向）。计数口径＝出门口真拨了服务器 Key 的动作——
 *    一次生成算 1 次（一轮问卷算 1 次、以后生成一篇稿算 1 次）；看数据/存配置不花钱，永远不拦。
 *    账本：demo_quota.used[<账号id>].count；N 在 .env 的 DEMO_FREE_QUOTA 一行改。
 *    AsyncLocalStorage：把"这次请求是谁发的（账号/ip）"挂到整个动作执行链上——
 *    后台副本深处的出门口（envFetch）与存储垫片顺着它能认人、记账、找对账本。── */
const quotaCtx = new AsyncLocalStorage();
function quotaMax() { return readEnv().quota; }
function signupMax() { return readEnv().signupMax; }
/* 每日全站总预算闸（v6）：跨账号的当日总账——公网上就算有人换着号领，也烧不穿这个上限。
 * 账本：demo_budget={day:'YYYY-MM-DD',used:N}；N 在 .env 的 DEMO_DAILY_CAP 改（默认 500）。 */
function dailyCap() { return readEnv().dailyCap; }
function budgetDay() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function budgetUsed() {
  const b = store.demo_budget;
  return b && b.day === budgetDay() ? Number(b.used) || 0 : 0;
}
function quotaUsed(accountId) {
  const rec = store.demo_quota && store.demo_quota.used && store.demo_quota.used[accountId];
  return (rec && Number(rec.count)) || 0;
}
async function bumpQuota(accountId, name, personalOk = true, charge = true) {
  const acc = store.accounts[accountId];
  const demo = !!(acc && acc.kind === 'demo');
  /* 演示号：不记本人次数（谁都能接着用），但全站每日总闸照记——防止公用号被刷爆服务器 Key。
     正式号/免费号：只有「扣额度那一类动作」且动作成了才扣（接口失败原样退回）；
     诊断/规划等不扣额度的动作只记全站总闸。全站总闸不管成败都记，因为请求已经发出去、钱已经花了。 */
  let rec = null, tok = null;
  if (!demo && personalOk && charge) {
    const t = textQuotaTake(store, acc, quotaUsed(accountId));
    tok = t && t.ok ? t.tok : null;
    if (!tok) console.log(`[demo] ⚠ 额度没扣成（${name || accountId}）：${(t && t.error) || '未知'}`);
    /* 免费号那 50 次的老账仍记在 demo_quota 里；付费档的月度账与算力包在 ai_quota / ai_packs */
    if (tok && tok.kind === 'legacy') {
      const dq = (store.demo_quota = store.demo_quota || { v: 1, used: {} });
      rec = (dq.used[accountId] = dq.used[accountId] || { count: 0, firstAt: Date.now(), lastAt: 0 });
      rec.count += 1;
      rec.lastAt = Date.now();
    }
  }
  if (acc) acc.lastAt = Date.now();
  const bd = budgetDay();
  const b = (store.demo_budget = store.demo_budget || { day: bd, used: 0 });
  if (b.day !== bd) { b.day = bd; b.used = 0; }
  b.used += 1;
  await persist();
  const q = acc && acc.kind !== 'demo' ? textQuotaInfo(store, acc, quotaUsed(accountId)) : null;
  console.log(demo
    ? `[demo] 演示号出网：${name || accountId}（不限本人次数；今日全站 ${b.used}/${dailyCap()}）`
    : !charge ? `[demo] 不扣本人额度：${name || accountId}（诊断/规划/内部动作；今日全站 ${b.used}/${dailyCap()}）`
    : `[demo] AI 额度：${name || accountId} ${personalOk ? '已扣' : '失败未扣'}${tok && tok.kind === 'pack' ? '（算力包）' : ''}${q ? `；本月文本 ${q.used}/${q.max}${q.packLeft ? '，算力包剩 ' + q.packLeft : ''}` : ''}（今日全站 ${b.used}/${dailyCap()}）`);
}
function clientIp(req) {
  /* 云上直连时，X-Forwarded-For 是访客自己就能伪造的头——默认不认它（认了就能绕额度/领号上限）。
     以后挂了 nginx/CDN 这类真代理，再在 .env 配 DEMO_TRUST_PROXY=1 打开。 */
  if (readEnv().trustProxy === '1') {
    const xf = req && req.headers && req.headers['x-forwarded-for'];
    if (xf) { const first = String(xf).split(',')[0].trim(); if (first) return first; }
  }
  return (req && req.socket && req.socket.remoteAddress) || 'unknown';
}

/* ── 密码试错闸（v11 · D 期限流）：登录与挂线两个口共用一本 IP 账——同一个网络连着试错
 *    AUTH_FAIL_MAX 次，就歇 AUTH_FAIL_WIN_MS 再试（成功一次清零）。挡的是"拿字典硬猜密码"。 ── */
const AUTH_FAIL_MAX = 10;
const AUTH_FAIL_WIN_MS = 15 * 60 * 1000;
function authRec(ip) {
  const f = (store.auth_fails = store.auth_fails || {});
  const r = f[ip];
  if (!r || (Date.now() - (r.firstAt || 0)) > AUTH_FAIL_WIN_MS) return null;
  return r;
}
const authGate = {
  blocked: (ip) => { const r = authRec(ip); return !!r && Number(r.n) >= AUTH_FAIL_MAX; },
  fail: (ip) => {
    const f = (store.auth_fails = store.auth_fails || {});
    const r = authRec(ip);
    if (r) r.n = Number(r.n) + 1;
    else f[ip] = { n: 1, firstAt: Date.now() };
    persist();
  },
  ok: (ip) => { if (store.auth_fails && store.auth_fails[ip]) { delete store.auth_fails[ip]; persist(); } },
};

/* ── AI 出门口（执行器专用 · B 期）：拿 server/.env 里的真 Key 代执行器出网一次。
 *    为什么：执行器（客户浏览器）里绝不落 AI Key——获客评论、AI 客服这些话术生成，
 *    都由执行器把 system/user 发到服务器，服务器出网、把内容回给执行器。
 *    与网页侧"标记 Key 出门换真身"是同一条规矩，只是这条线上压根没有标记、只有服务器自己的 Key。
 *    保护：过每日全站预算闸（防某只执行器空转烧穿）；不占客户的 50 次免费额度（付了费的活）。 ── */
async function aiChatOnce({ system, user, maxTokens, accountName }) {
  const env = readEnv();
  if (!env.key) throw new Error('服务器还没配 AI Key（server/.env 的 AI_API_KEY）');
  if (budgetUsed() >= dailyCap()) throw new Error(`今天的服务器 AI 总预算用完了（每天上限 ${dailyCap()} 次）——明天再跑`);
  const base = (env.base || 'https://api.deepseek.com/v1').replace(/\/$/, '');
  const model = env.model || 'deepseek-chat';
  const resp = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.key}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: String(system || '') },
        { role: 'user', content: String(user || '') },
      ],
      temperature: 0.8,
      max_tokens: Number(maxTokens) > 0 ? Number(maxTokens) : 4096,
    }),
  });
  if (!resp.ok) {
    let msg = `HTTP ${resp.status}`;
    try { const j = await resp.json(); msg = (j && j.error && j.error.message) || (j && j.message) || msg; } catch (_) {}
    throw new Error(msg);
  }
  const j = await resp.json();
  const choice = (j && j.choices && j.choices[0]) || {};
  const content = String(((choice.message && choice.message.content) || choice.text) || '');
  const bd = budgetDay();
  const b = (store.demo_budget = store.demo_budget || { day: bd, used: 0 });
  if (b.day !== bd) { b.day = bd; b.used = 0; }
  b.used += 1;
  await persist();
  console.log(`[demo] 执行器代出网 AI：${accountName || '?'} 已用（今日全站 ${b.used}/${dailyCap()}）`);
  return { content, usage: (j && j.usage) || {} };
}

/* ── 执行器通道（v8 · A 期）：服务器当大脑、扩展当手——下单/命令队列/回执/流水/熔断。
 *    碰平台的动作永远在执行器（客户浏览器）里跑，服务器只递纸条＋记账。接口全在 /api/exec/。 ── */
const execCh = createExecChannel({
  store, persist, json, normPhone, verifyPass, resolveAccount, clientIp, readEnv,
  bookBagFor,             // 进度/回执记到这口账号的账本里（网页读的是同一本）
  aiChat: (p) => aiChatOnce(p),
  getBlob: getBlobFull,   // v10：执行器取回托管素材（/api/exec/blob）
  putBlobBuf,             // 2026-10-26：派单兜底——工单里还带 b64 的先转成素材编号（工单别扛大文件）
  authGate,               // v11：挂线口过密码试错闸（与网页登录同一本 IP 账）
});

/* ── 小程序薄接口（2026-11-26）：绑定码 / Bearer 登录 / 看状态 / 发已备好的稿 / 开始-停止获客。
 *    只是把现有 placeOrder 和账本包一层，不另起一套执行逻辑。 ── */
const mpApi = createMpApi({
  store, persist, json, resolveAccount, startSession, webEdition, quotaOf,
  bookBagFor, adminGate, adminAccountOf, clientIp, execCh, runAction,
  visionAs: (acc, name, data) => runVisionAction(name, { data }, null, acc),
  visionCats: () => VISION_CATS.map((c) => c.n),
});

/* ── 排期到点自动下单（v10 · §8.2 #6 收尾）：网页手点单与它共用 placeOrder 一条链。
 *    它只看表、只递纸条（跟网页手点一模一样），碰平台永远在执行器里。 ── */
const execSched = createExecSched({
  store, persist, bookBagFor,
  placeOrder: execCh.api.placeOrder,
  report: execCh.api.report,
  online: execCh.api.online,
  sweepStale: execCh.api.sweepStale,   // v11：每钩顺带扫一遍"超时没回执的死单"
  platformPauseOf: execCh.api.platformPauseOf,   // 分平台暂停：小红书这头暂停时不派获客
  stopChain: execCh.api.stopChain,     // 搜索链：静默/断线/失败时停手留原因（网页弹红条/橙条）
  pruneChains: execCh.api.pruneChains, // 搜索链：跑完/停手的留 3 天后清掉
});
execCh.api.attachSched(execSched);

/* ── 云端出片（2026-10-16）：服务器自己念配音、自己开没界面的浏览器画画面、自己用剪辑工具压片。
 *    客户机只交这一篇要出的东西（稿子＋分幕＋风格＋底图），片子好了在云端等客户来取；
 *    碰平台的动作一条也不在这里——发还是客户机自己点。排队与配额在 server/film/jobs.mjs。 ── */
const filmJobs = createFilmJobs({
  store, persist, resolveAccount, readEnv, getBlobFull, execCh, clientIp,
  dataDir: DATA_DIR, port: PORT,
});

/* ── 口播工单（2026-10-19）：客户交料（照片/逐段录音）、老板人工做片再传回来，
 *    片子回客户机自己取、位置到了自己发。碰平台的动作一条也不在这里。账本在 server/lip/jobs.mjs。 ── */
const lipJobs = createLipJobs({
  store, persist, resolveAccount, readEnv, getBlobFull, execCh, clientIp, readRawBody,
  dataDir: DATA_DIR,
  aiQuota: {
    info: (acc) => dhQuotaInfo(store, acc),
    take: (acc) => dhQuotaTake(store, acc),
  },
});

/* ── 动作白名单：诊断&配置 + 发笔记里"纯 AI / 纯存储、不碰平台"的那批。
 *    白名单外一律回「这个功能要装了扩展才能用」——不是没做，是规矩：
 *    服务器不碰平台，碰平台的动作只在客户浏览器里跑。 ── */
const WHITELIST = new Set([
  // 配置 / 版本 / 账号状态（纯存储）
  'checkConfig', 'getConfig', 'updateConfig', 'testAiConnection', 'getEdition', 'accountStatus',
  // 人设 / 知识库（诊断&配置）
  'getPersona', 'setPersona', 'clearPersona', 'aiPersonaBuild', 'aiToneProfile',
  'aiKbBuild', 'aiKbSave', 'aiKbImport', 'getKnowledgeBase', 'updateKnowledgeEntry',
  'saveKnowledgeBase', 'clearKnowledgeBase',
  // 问卷同步 / 账号诊断 / 内容规划（AI）
  'aiDiagnosisSync', 'accountDiagnose', 'diagnoseRefine', 'notePlan', 'aiNotePlan',
  'aiNoteStyleAdvice', 'aiWeekPlan', 'aiDeepReport', 'aiSellPointBuild', 'aiTabooBuild',
  'aiGenerateSellPoints', 'aiGeneratePeople', 'aiGenerateTopics', 'aiGenerateHotspots', 'aiTopicBankBuild',
  'aiCategorizeKb', 'aiGenKeywords',
  // 🧩 按人设配一轮（2026-11-19）：场景表 / 角色词 / 写稿禁忌 / 获客词，只出候选＋采用时写这个号
  'configPackGen',
  // 🗣 获客话术（2026-10-29）：按账号人设生成四步 + 一条示范评论（纯 AI，不碰平台）
  'aiGenerateDrainTalk',
  // 👁 看提示词（2026-11-08）：只拼不调模型，纯存储读取
  'drainPromptPreview',
  // 📈 拓客复盘（2026-11-08）：把昨天的评论逐条判分（纯 AI，不碰平台、不改账本）
  'acquireReviewGrade',
  // 🧩 评论场景表（2026-11-11）：真评论重放 / AI 起草一张卡（纯 AI＋存储，不发送）
  // 🧩 复盘补卡（2026-11-12）：没归上卡的原话 → 2~3 张候选卡（只出候选，不写表）
  'commentCardsReplay', 'commentCardsDraft', 'drainCardSuggest',
  // ✍️ 发笔记写稿链（AI）
  'aiRewriteNote', 'formOpenings', 'aiGenerateWriteVariants', 'aiGenerateDrainVariants', 'aiMindStructure', 'aiMindEdit',
  'aiCaseStages', 'aiCaseVo', 'aiCaseCovers',
  'reviseNote', 'suggestNoteCuts', 'regenNoteDescs', 'genNoteCover', 'genAssetNeeds',
  'genNoteShots', 'genIpStories', 'genIpDraft', 'genNoteLongform',
  // 🖼 出图接口（2026-10-21）：读本月/试用还剩几张 + 真出这一张（服务器持有方舟 Key，不经过后台副本）
  'getImageQuota', 'genNoteImage', 'genCharImage',
  // 🔊 配音接口（2026-11-03）：读本月还剩多少字 + 念这一句（豆包凭据只在服务器上）
  'voiceQuota', 'ttsVoice',
  // 🎭 IP 角色（2026-10-30）：AI 随机生成一个人设的文字描述 / 把一段话拆成角色字段（纯 AI，不碰平台）
  'aiIpCharBuild', 'aiIpCharParse',
  // 🪟 门面笔记（2026-10-19）：主页置顶那两篇——照钉死提纲逐段填 / 只改那一句（纯 AI，不碰平台）
  'genFacadeNote', 'genFacadeSentence',
  'configAssetKinds',   // 素材库 18 类判类（AI 判「这类该不该有料」，纯 AI＋存储，不碰平台）
  'voiceRewrite', 'genNoteVoiceScript', 'genNoteDvSegs', 'genNoteFilmPicks', 'genNoteFilmScript',
  // 🗂 知识笔记（2026-11-19）：选题后推荐形式 / 知识视频按幕挑素材标签（纯 AI，不碰平台；不扣文本额度）
  'aiKFormPick', 'aiKFilmPick',
  // 状态 / 配置类（纯存储；执行器动作不放行）
  'getAutoWaterStatus', 'dailyBrowseStatus', 'npPubRearm', 'npPlanPrep',   // 笔记规划备稿（纯 AI＋存储）
  'interactGuard', 'interactGuardLog',
  // 截流配置与数据融合（纯存储）
  'drainScenarios', 'drainGetScanCfg', 'drainSaveScanCfg', 'drainGetReplenishCfg',
  'drainSaveReplenishCfg', 'drainTrackNote', 'drainImportFound',
  // AI 客服配置 / 通知回访记录（读）
  'getAiCsConfig', 'saveAiCsConfig', 'importAiCsConfig', 'chatFollowGetReplyHistory',
  'setAutoScanChat', 'setMsgWatch',
  // 获客清单读取 + 纯 AI 草拟（不碰平台；演示号也要能真读、真生成，才看得懂页面）
  'getProspectList', 'generateDm', 'optimizeDm', 'chatFollowReply', 'aiCsTouch',
]);

/* ── 扣客户文本额度的动作（写稿 / 改稿 / 出成稿这类"一次生成"）。
 *    账号诊断、内容规划、选题、关键词、素材判类、AI 客服等不扣——跟确认单「其他 AI 动作不扣」一致；
 *    图片走 image_quota，不算文本。没列进来的动作即使拨了服务器 Key，也只记全站总闸。 ── */
const TEXT_CHARGE_ACTIONS = new Set([
  'aiRewriteNote', 'aiGenerateWriteVariants', 'aiGenerateDrainVariants', 'aiMindStructure', 'aiMindEdit',
  'aiCaseStages', 'aiCaseVo', 'aiCaseCovers',
  'reviseNote', 'suggestNoteCuts', 'regenNoteDescs', 'genNoteCover', 'genAssetNeeds',
  'genNoteShots', 'genIpStories', 'genIpDraft', 'genNoteLongform',
  'genFacadeNote', 'genFacadeSentence',
  'voiceRewrite', 'genNoteVoiceScript', 'genNoteDvSegs', 'genNoteFilmPicks', 'genNoteFilmScript',
]);

/* ── 后台副本：启动（失败也不塌——页面照常能翻，动作回"后台没起来"）── */
let bg = null;
let bgBootError = '';
try {
  bg = await bootBackground({
    dir: BG_DIR,
    store,
    persist,
    aiKey: readEnv().key,
    log: (s) => console.log(s),
    bookFor: (accountId) => bookBagFor(accountId),
    requesterCtx: () => quotaCtx.getStore() || null,
    canUseServerKey: (ctx) => {
      if (!(ctx && ctx.accountId)) return false;
      if (budgetUsed() >= dailyCap()) return false;
      const acc = store.accounts[ctx.accountId];
      if (acc && acc.kind === 'demo') return true;   // 演示号不限本人次数（每日全站总闸仍在上面）
      /* 不扣额度的动作（诊断 / 规划 / 内部）不看个人余额——个人余额用完也照样能诊断、排计划 */
      if (!TEXT_CHARGE_ACTIONS.has(String(ctx.action || ''))) return true;
      return textQuotaInfo(store, acc, quotaUsed(ctx.accountId)).left > 0;
    },
    quotaBlockedMessage: () => {
      if (budgetUsed() >= dailyCap()) return `今天的服务器 AI 总预算用完了（每天上限 ${dailyCap()} 次）——明天再来`;
      const c = quotaCtx.getStore();
      const acc = c && c.accountId ? store.accounts[c.accountId] : null;
      if (!acc) return 'AI 额度用完了——明天再来';
      return textQuotaBlockedText(acc, textQuotaInfo(store, acc, quotaUsed(acc.id)));
    },
  });
} catch (e) {
  bgBootError = e.message;
  console.error('[demo] ⚠ 后台副本没起来（页面/账本不受影响）：', e.message);
}

/* 演示 AI 输出上限：扩展默认 4096 会被模型"思考"占满（内容规划这类长任务写不出正文），
 * 抬到 16384（扩展报错文案自己的建议值）；用户手动设得更高的不动。 */
const DEMO_MAX_TOKENS = 16384;

async function seedDemoAi() {
  if (!bg) return;
  const env = readEnv();
  try {
    const cur = await bg.dispatch({ action: 'getConfig' });
    const curAi = (cur && cur.ok && cur.config && cur.config.ai) || {};
    /* 输出上限校正（2026-10-13 真跑实测：思考 7104 字顶爆 4096、内容规划没出正文）。 */
    if (Number(curAi.maxTokens || 0) < DEMO_MAX_TOKENS) {
      const r = await bg.dispatch({ action: 'updateConfig', data: { ai: { maxTokens: DEMO_MAX_TOKENS } } });
      console.log(r && r.ok
        ? `[demo] AI 最大输出 tokens：${curAi.maxTokens || '(默认)'} → ${DEMO_MAX_TOKENS}（防"思考"占满、长计划写不出来）`
        : '[demo] ⚠ 抬 maxTokens 失败：' + ((r && r.error) || '未知'));
    }
    const hasKey = !!curAi.apiKey;
    if (hasKey) { console.log('[demo] 账本里已有 AI 配置，跳过注入'); return; }
    if (!env.key) {
      console.log('[demo] 还没配 AI Key（server/.env 里填 AI_API_KEY）——AI 类动作会回"还没配"；补上后重启即生效');
      return;
    }
    const ai = { apiKey: DEMO_KEY_MARKER, maxTokens: DEMO_MAX_TOKENS };
    if (env.base) ai.apiBaseUrl = env.base;
    if (env.model) ai.model = env.model;
    const r = await bg.dispatch({ action: 'updateConfig', data: { ai } });
    console.log(r && r.ok
      ? '[demo] 已注入演示 AI 配置（账本里是标记 Key；真 Key 只在服务器出门口用）'
      : '[demo] ⚠ 注入 AI 配置失败：' + ((r && r.error) || '未知'));
  } catch (e) {
    console.log('[demo] ⚠ 注入 AI 配置出错：' + e.message);
  }
}
await seedDemoAi();

/* ── 演示样例兜底：一个建材店的底子（人设 / 6 条卖点 / 知识库 6 条 / 排产 12 篇）。
 *   为什么：试用者不填问卷也要能先把界面逛明白（起始页右上角"不填，先进工作台逛逛"）。
 *   怎么写：配置与知识库一律走后台动作（updateConfig / aiKbSave）——这两块是加密存的，
 *     直接往账本里塞明文，后台读的时候解不开；note_plan 是明文，直接写账本。
 *   何时铺：v5 起铺进「账号模板」——启动时（无请求上下文 → 落模板）先看一眼：
 *     模板里已有真实数据/样例就跳过；没有才铺。之后每个新号从模板克隆，天生自带样例。 ── */
async function seedDemoData() {
  if (!bg) return;
  const tpl = store.books[BOOK_TEMPLATE];
  try {
    if (tpl.demo_preset) { console.log('[demo] 演示样例已在模板里（建材店）'); return; }
    const cfgRes = await bg.dispatch({ action: 'getConfig' });
    const cfg = (cfgRes && cfgRes.config) || {};
    const kbRes = await bg.dispatch({ action: 'getKnowledgeBase' });
    const kbLen = kbRes && Array.isArray(kbRes.entries) ? kbRes.entries.length : 0;
    if ((cfg.persona && cfg.persona.text) || tpl.note_plan || kbLen || (cfg.diagnosis && cfg.diagnosis.signature)) {
      console.log('[demo] 模板里已有真实数据，跳过铺演示样例');
      return;
    }
    const now = Date.now();
    const coverHook = '帮上千户配齐主材的建材店老板';
    const persona = {
      text: [
        '我是在本地建材城开建材店的，从送货小工做到自己开店用了 12 年，瓷砖、卫浴、五金辅料都经手过，前后帮上千户业主把装修主材配齐——老房翻新、新房全屋、单独换套卫浴，什么样的预算和坑都见过。',
        '我这人不爱吹参数，店里常年摆着料头让人上手摸：同样叫“全瓷砖”，吸水率、釉面、平整度差一点，上墙下地、厨卫阳台用起来就是两种结果。我不接只图便宜的单，也不承诺“绝对低价”——建材一分钱一分货，我的活是帮你把预算花在刀刃上。',
        '这个号就干一件事：把 12 年卖建材的门道和报价的实话写出来，帮准备装修的业主少花冤枉钱。买建材先来问一句，比完价再来也行。',
      ].join('\n\n'),
      bio: '',
      qa: {},
      updatedAt: now,
      card: {
        identity: '本地建材城建材店老板，从业 12 年',
        proof: '帮上千户配齐主材；瓷砖卫浴五金一手渠道；送货上楼自己带车',
        story: '从建材城送货小工做起，后来自己盘下店面',
        stance: '不接只图便宜的单；不承诺“绝对低价”；不贬低同行',
        catchphrase: '先量尺，再谈价',
        taboo: '不承诺具体价格底线，不贬低同行',
        address: '你',
      },
      coverHook,
    };
    const sellPoints = [
      { title: '十二年只做建材', content: '从送货小工到自己开店，12 年帮上千户业主把主材配齐，什么样的户型预算都见过。' },
      { title: '先量尺再报价', content: '不先谈价格：到现场或以图纸量完尺寸、算完损耗，报价才作数。' },
      { title: '瓷砖卫浴一手拿', content: '瓷砖、卫浴、五金直接对接厂家渠道，同样预算能多配一间，用料说得清来路。' },
      { title: '送货上楼自己带车', content: '送货、上料、多退少补，都是店里自己人，不转手不甩给物流。' },
      { title: '旧房翻新先上门看', content: '翻新怕拆坏、怕尺寸对不上，先上门实测一遍，方案和清单一起给。' },
      { title: '清单写明白', content: '主材、辅料、损耗分开列，哪一项加钱、加多少，白纸黑字。' },
    ];
    const product = {
      name: '瓷砖·卫浴·五金主材',
      description: sellPoints.map((s) => s.title + '：' + s.content).join('\n'),
      sellPoints,
      guideText: '想买建材先私信我，发户型图或尺寸，我先帮你算用量、比价格。',
      coverHook,
    };
    const diagnosis = {
      profile: { name: '我的账号', fans: '0' },
      bio: '',
      answers: [],
      signature: 'demo-preset-v1',
      accountType: '个人IP/创始人型',
      results: {
        persona: { status: 'done', message: '已生成并保存' },
        product: { status: 'done', message: '已保存 6 条卖点及产品信息' },
        knowledge: { status: 'done', message: '新增 6 条，更新 0 条，重复 0 条' },
        plan: { status: 'done', message: '已生成并保存' },
      },
      updatedAt: now,
    };
    const r1 = await bg.dispatch({ action: 'updateConfig', data: { persona, product, diagnosis } });
    if (!r1 || !r1.ok) throw new Error((r1 && r1.error) || 'updateConfig 失败');
    const kbEntries = [
      { title: '全瓷和半瓷，一字之差差在哪', category: '产品介绍', tags: ['瓷砖', '全瓷', '吸水率'], content: '“全瓷”指吸水率 ≤0.5% 的瓷质砖，密度高、硬度大，地上墙上都能用；“半瓷”吸水率高，只适合上墙。判断看包装上吸水率那一栏，或翻背面：全瓷坯体颜色一体、敲声清脆。' },
      { title: '买瓷砖要算多少损耗，一次说清', category: '数据·成本', tags: ['损耗', '预算', '用量'], content: '常规铺法按面积多算 5%~8% 损耗；斜铺、拼花 10%~15% 起。厨房阳台小砖、包立管这些零碎最费料。算完写进单子，多退少补提前说好。' },
      { title: '业主买建材最怕的三件事：价格、色差、找不到人', category: '顾客痛点', tags: ['被坑', '报价', '售后'], content: '业主买建材最怕：①价格说不清，事后一项项加钱；②送来的批次有色差；③出了问题找不到人。这三件事在开单前讲清做法，比报低价管用。' },
      { title: '低价瓷砖都在哪几处省', category: '避坑经验', tags: ['低价', '色差', '平整度'], content: '明显低于行情的瓷砖，多在这几处省：坯体偷薄、釉面薄、平整度差（铺完轻踩就翘边）、色号批次混发。单片看不出，铺完一对比就现形。' },
      { title: '进店三招，自己验瓷砖', category: '使用技巧', tags: ['检测', '平整度', '方法'], content: '进店三招：①两片砖釉面相对立着放，缝隙均匀说明平整度好；②翻背面敲一下，声音清脆发亮的是全瓷；③同色号拿两箱对比，色差一眼看出。不用仪器。' },
      { title: '配货上千户后，我为什么坚持不外包', category: '个人经历', tags: ['配货', '经验', '售后'], content: '配过上千户后发现：建材买得顺不顺，一半看货，一半看人。同样一单，量尺细心、损耗算准、送货上楼、退补痛快，业主记住的是这家店——所以这些环节我全部自己做。' },
    ];
    const r2 = await bg.dispatch({ action: 'aiKbSave', data: { entries: kbEntries } });
    if (!r2 || !r2.ok) throw new Error((r2 && r2.error) || 'aiKbSave 失败');
    const GOAL = {
      howto: '抓一个具体的痛点，把解决方案直接给出来——冷启动期收藏是最快的权重',
      tale: '把知识库抽象成一段故事讲出来，让人第一次刷到就记住你是干什么的、信你不骗人',
      echo: '写一个大家都不敢承认的情绪，换共鸣与评论',
      meme: '用梗点套选题，最容易被转发，把圈外人带进来',
      hot: '借本周热点破圈，扩大曝光面',
    };
    const mix = [
      { type: 'howto', goal: GOAL.howto, ex: '一个能立刻照做的判断标准（3 步 / 一张表）', count: 4, share: 30 },
      { type: 'tale', goal: GOAL.tale, ex: '把一道工艺 / 一段来路，换成古人的同类事讲一遍', count: 3, share: 25 },
      { type: 'echo', goal: GOAL.echo, ex: '一件大家心里都有、嘴上不说的事', count: 2, share: 20 },
      { type: 'meme', goal: GOAL.meme, ex: '把这件事写成一份判决书 / 一套游戏任务', count: 2, share: 15 },
      { type: 'hot', goal: GOAL.hot, ex: '这周大家都在聊的那件事，你怎么看', count: 1, share: 10 },
    ];
    const items = [
      { title: '买瓷砖前先自查这 3 条：色差往往不是砖的问题', angle: '教业主拿两箱对比、看包装色号批次，分清是砖的质量还是批次混发', type: 'howto', kind: 'pitfall', scope: 'related', credential: '12 年配货上千户', kb: '进店三招，自己验瓷砖' },
      { title: '同一档预算，钱怎么花在刀刃上：一张账摆给你看', angle: '把瓷砖、卫浴、五金、辅料四项拆开算，讲清哪项能省哪项不能省', type: 'howto', kind: 'calc', scope: 'related', credential: '瓷砖卫浴一手渠道', kb: '买瓷砖要算多少损耗，一次说清' },
      { title: '被问最多的问题：瓷砖到底多少钱一片', angle: '不给一个死数，先说清决定价格的三个数：规格、吸水率、花色工艺', type: 'howto', kind: 'qna', scope: 'related', credential: '上千户报过价的单', kb: '买瓷砖要算多少损耗，一次说清' },
      { title: '从量尺到送货 7 步：每一步验什么', angle: '按配货顺序列 7 步，每步给一个业主当场能检查的点（对色号、查平整度、点数量）', type: 'howto', kind: 'steps', scope: 'related', credential: '送货上楼自己带车', kb: '配货上千户后，我为什么坚持不外包' },
      { title: '我从送货小工做起，为什么最后自己盘下了建材店', angle: '讲从业 12 年的来路：在建材城扛砖送货、吃过的亏、决定自己开店的那个节点', type: 'tale', kind: 'myway', scope: 'related', credential: '12 年从业 → 自己开店', kb: '' },
      { title: '一个算错损耗的下午，老顾客教我的事', angle: '现场故事：少算两箱砖的代价，以及后来为什么坚持复尺再下单', type: 'tale', kind: 'scene', scope: 'related', credential: '亲身经历', kb: '配货上千户后，我为什么坚持不外包' },
      { title: '“抛釉砖”三个字是怎么来的：一道釉的来路', angle: '讲瓷砖工艺的来路：釉面是怎么抛出来的，为什么耐磨和花色难两全', type: 'tale', kind: 'history', scope: 'related', credential: '一手渠道见过原厂', kb: '全瓷和半瓷，一字之差差在哪' },
      { title: '装修到一半才发现，预算全砸在看不见的地方', angle: '把“预算超支”的处境原样说出来，让正在装修的人对号入座', type: 'echo', kind: 'mirror', scope: 'related', credential: '上千户里一半这么栽', kb: '' },
      { title: '今天劝退了一单，心里反而踏实', angle: '生活切片：一单明显不合适的活，为什么劝别买比做成更对', type: 'echo', kind: 'slice', scope: 'samePeople', credential: '亲身经历', kb: '' },
      { title: '把一片劣质砖写成一份“体检报告”', angle: '用体检报告的文体逐项“体检”低价砖：坯体、釉面、平整度、批次', type: 'meme', kind: 'docform', scope: 'related', credential: '拆包验货见过的坑', kb: '低价瓷砖都在哪几处省' },
      { title: '如果买建材是一场游戏：你到第几关开始崩', angle: '把流程写成游戏关卡：比价、定金、量尺、送货、补货，每关一个坑', type: 'meme', kind: 'sceneswap', scope: 'related', credential: '亲身经历', kb: '' },
      { title: '这周大家都在说“装修降级”，建材这笔钱能不能省', angle: '借“装修降级”的由头，讲哪几项能省、哪几项省了后面更贵', type: 'hot', kind: 'hotIndustry', scope: 'breakout', credential: '12 年行情了解', kb: '买瓷砖要算多少损耗，一次说清' },
    ].map((it, i) => ({ no: i + 1, col: '', day: 0, goal: GOAL[it.type], ...it }));
    const plan = {
      v: 3,
      stage: 'cold',
      stageName: '冷启动期',
      stageNote: '还没信任资产：先让人知道你是干什么的、信你不骗人',
      accountType: '个人IP/创始人型',
      contentFocus: '瓷砖卫浴五金怎么选、怎么买、多少钱——用 12 年配货经验帮装修业主避坑',
      targetPeople: '准备装修、要换窗的业主（正在比价、怕被坑）',
      rhythm: '一周 3 篇，晚上 7-9 点发',
      perWeek: 3,
      timing: '晚上 7-9 点',
      pinned: { title: '12 年建材店老板：买主材的坑，我先替你踩过了', outline: '我是谁（12 年配货上千户）+ 能给你什么（免费帮算用量评估价）+ 去哪找我（看主页简介）' },
      items,
      mix,
      mixWeights: { howto: 30, tale: 25, echo: 20, meme: 15, hot: 10 },
      short: [],
      columns: [],
      weekText: '',
      colProblems: [],
      style: cfg.noteStyle || null,
      materials: { persona: true, kbCount: 6, kbHasMethod: true, kbHasData: true, photoCount: 50, hasChat: true, hasVideo: true },
      map: { unlocked: ['tale', 'echo', 'meme', 'hot', 'howto'], groups: [] },
      generatedAt: now,
      problems: [],
    };
    tpl.note_plan = plan;
    tpl.demo_preset = { v: 1, seededAt: now, note: '建材店样例' };
    await persist();
    console.log('[demo] 已铺演示样例进账号模板：建材店（人设 / 6 条卖点 / 知识库 6 条 / 排产 12 篇）');
  } catch (e) {
    console.log('[demo] ⚠ 铺演示样例出错：' + e.message);
  }
}
await seedDemoData();

/* ── 随便逛逛（2026-10-18）：9 个固定公用演示号 ──
 * 四个行业号（装修建材 / 母婴 / 教培 / 儿童体适能）＋ 五个建材档位体验号（免费/基础/升级/全功能/全平台）。
 * 底子：建材直接复用账号模板里那套样例；母婴、教培、儿童体适能在克隆后整份换成人设/卖点/知识库/规划。
 * 规矩：只建一次（bag.demo_seed_v=1），之后访客怎么改都保留——不重置、不自动恢复、不清理。
 * 这些号不带 demo_preset（那是真实新号的「样例」标记，首次真实生成会被清掉）。 */
const DEMO_RO_MSG = '演示号只读，注册自己的号后可改';
const DEMO_CONFIG_KEEP = new Set(['weekPlan', 'weekPlanPlat', 'weekPlanGrid', 'weekTopicGrid', 'weekPlanTime', 'planAutoImg']);   // 排期是操作，不算底子

/* 演示号底子只读：动作层先拦一批，存储层再兜一道（规划/知识库是页面直接写 storage 的） */
const DEMO_LOCKED_ACTIONS = new Set([
  // 人设 / 说话风格
  'setPersona', 'clearPersona', 'aiPersonaBuild', 'aiToneProfile',
  // 卖点（注意 aiGenerateSellPoints 是写稿时按已选卖点提炼，纯生成，不在此列）
  'aiSellPointBuild',
  // 知识库
  'aiKbSave', 'aiKbImport', 'aiKbBuild', 'aiCategorizeKb',
  'updateKnowledgeEntry', 'saveKnowledgeBase', 'clearKnowledgeBase',
  // 问卷诊断 / 规划与评估（重新生成一律锁）
  'aiDiagnosisSync', 'accountDiagnose', 'diagnoseRefine', 'notePlan', 'aiNotePlan', 'aiDeepReport',
  // 获客 / AI客服里会真写账本的动作（演示数据只读；纯 AI 草拟不在此列）
  'drainSaveScanCfg', 'drainSaveReplenishCfg', 'drainTrackNote', 'drainImportFound',
  'saveAiCsConfig', 'importAiCsConfig', 'setAutoScanChat', 'setMsgWatch',
]);
const DEMO_LOCKED_STORAGE = new Set([
  'knowledge_base', 'note_plan', 'deep_report', 'note_plan_mix', 'note_columns',
  'tenants', 'current_tenant_id', 'demo_preset', 'demo_seed_v', '_crypt_salt_v1',
  // 获客 / AI客服的业务账本：演示数据只读，访客点真动作也改不动
  'drain_scan_cfg', 'drain_notes', 'drain_queue',
  'auto_water_state', 'auto_water_config', 'auto_water_daily', 'auto_water_history',
  'watering_logs', 'watered_notes', 'replied_comments', 'opened_notes',
  'note_trend_config', 'note_trends', 'topic_pool',
  'prospect_list', 'chat_follow_state', 'chat_follow_queue', 'chat_follow_reply_history',
  'prospect_dm_history', 'ai_cs_daily', 'demo_bench',
  'demo_biz_seed_v', 'demo_biz_seed_day',
]);

function configFoundation(cfg) {
  if (!cfg || typeof cfg !== 'object') return null;
  const product = {};
  const p = cfg.product && typeof cfg.product === 'object' ? cfg.product : null;
  if (p) for (const k of Object.keys(p)) if (!DEMO_CONFIG_KEEP.has(k)) product[k] = p[k] === undefined ? null : p[k];
  return { persona: cfg.persona || null, diagnosis: cfg.diagnosis || null, product };
}
function demoConfigTouchesFoundation(partial) {
  if (!partial || typeof partial !== 'object') return false;
  if ('persona' in partial || 'diagnosis' in partial) return true;
  if (partial.product && typeof partial.product === 'object') {
    for (const k of Object.keys(partial.product)) if (!DEMO_CONFIG_KEEP.has(k)) return true;
  }
  return false;
}
function demoStorageBlocked(items, bag) {
  for (const k of Object.keys(items || {})) {
    if (DEMO_LOCKED_STORAGE.has(k) || k.indexOf('tenant_data__') === 0) return k;
    if (k === 'config') {
      const next = items[k];
      const cur = bag && bag.config;
      if (JSON.stringify(configFoundation(next)) !== JSON.stringify(configFoundation(cur))) return k;
    }
  }
  return '';
}
function demoRoResult() {
  return { ok: false, error: DEMO_RO_MSG, demo: 'readonly-foundation' };
}

async function demoSeedCtx(accountId, fn) {
  return quotaCtx.run({ accountId, ip: 'demo-seed', swaps: 0 }, fn);
}

function putDemoBookFields(book, d) {
  book.demo_seed_v = 1;
  book.demo_seed_at = Date.now();
  book.demo_key = d.key;
}

async function seedDemoIndustry(d, foundation) {
  const now = Date.now();
  const f = foundation;
  const persona = {
    text: f.persona.text,
    bio: '',
    qa: {},
    updatedAt: now,
    card: f.persona.card,
    coverHook: f.coverHook,
  };
  const product = {
    name: f.product.name,
    names: [],
    description: f.sellPoints.map((s) => s.title + '：' + s.content).join('\n'),
    sellPoints: f.sellPoints.map((s) => ({ ...s })),
    guideText: f.product.guideText,
    cta: f.product.cta,
    coverHook: f.product.coverHook,
  };
  const diagnosis = {
    profile: { name: '我的账号', fans: '0' },
    bio: '',
    answers: [],
    signature: 'demo-' + d.key + '-v1',
    accountType: f.accountType,
    results: {
      persona: { status: 'done', message: '已生成并保存' },
      product: { status: 'done', message: '已保存 6 条卖点及产品信息' },
      knowledge: { status: 'done', message: '新增 6 条，更新 0 条，重复 0 条' },
      plan: { status: 'done', message: '已生成并保存' },
    },
    updatedAt: now,
  };
  return demoSeedCtx(d.id, async () => {
    /* 克隆来的建材知识库整份换掉；配置走后台动作（加密由后台处理） */
    const rClear = await bg.dispatch({ action: 'clearKnowledgeBase' });
    if (!rClear || !rClear.ok) throw new Error((rClear && rClear.error) || '清空知识库失败');
    const rCfg = await bg.dispatch({ action: 'updateConfig', data: { persona, product, diagnosis } });
    if (!rCfg || !rCfg.ok) throw new Error((rCfg && rCfg.error) || 'updateConfig 失败');
    const rKb = await bg.dispatch({ action: 'aiKbSave', data: { entries: f.kb } });
    if (!rKb || !rKb.ok) throw new Error((rKb && rKb.error) || 'aiKbSave 失败');
    store.books[d.id].note_plan = buildPlan(f, now);
    /* 获客玩法的行业口径（2026-11-04）：这套底子带包就写进这个号自己的获客配置 */
    if (f.drainPack) await seedDrainPack(d.id, f.drainPack);
  });
}

/* 把行业口径包写进这个号的获客配置，并把那六段话术显式换成包里那句。
   必须显式覆盖：默认话术只在这个号第一次读到配置时铺一遍（talkSeed 闸），之后改代码救不了已经铺过的号。 */
async function seedDrainPack(accId, pack) {
  const r = await bg.dispatch({ action: 'drainGetScanCfg' });
  if (!r || !r.ok) throw new Error((r && r.error) || '读获客配置失败');
  const cfg = r.cfg || {};
  const at = Date.now();
  const pbTalk = Object.assign({}, cfg.pbTalk || {});
  ['latest', 'top', 'local', 'pain', 'cross', 'highv'].forEach((s) => {
    const text = String((((pack.pb || {})[s] || {}).talk) || '').trim();
    if (text) pbTalk[s] = { text, persona: '', at };
  });
  cfg.pbPack = pack;
  cfg.pbTalk = pbTalk;
  const w = await bg.dispatch({ action: 'drainSaveScanCfg', data: { cfg } });
  if (!w || !w.ok) throw new Error((w && w.error) || '获客行业口径没写进去');
  return Object.keys(pbTalk).length;
}

/* 后台「按行业铺底子」：把一套写好的行业底子整份灌给一个真号（人设 / 卖点 / 知识库 / 排产）。
   跟演示号开机铺底子走同一条链，只是对象换成真号；铺完摘掉建材店样例标记，
   免得他第一次点「重新诊断」时样例清理把这套底子一起带走。 */
async function seedFoundationToAccount(acc, key) {
  const f = INDUSTRY_FOUNDATIONS[key];
  if (!f) throw new Error('没有这套底子：' + key);
  await seedDemoIndustry({ id: acc.id, key, name: acc.name }, f);
  const bag = store.books[acc.id];
  if (bag) {
    delete bag.demo_preset;
    bag.foundation_key = key;
    bag.foundation_at = Date.now();
  }
  await persist();
  return { sells: f.sellPoints.length, kb: f.kb.length, plan: f.plan.items.length };
}

async function seedDemoBook(d) {
  const cur = store.books[d.id];
  if (cur && cur.demo_seed_v === 1) return false;
  if (!bg) {
    console.log(`[demo] ⚠ 演示号「${d.name}」：后台副本没起来，底子下次开机再铺`);
    return false;
  }
  const source = d.group === 'tier' ? store.books['demo_deco_full'] : store.books[BOOK_TEMPLATE];
  if (!source || (!source.note_plan && !source.config)) {
    console.log(`[demo] ⚠ 演示号「${d.name}」的底子还没铺好（${d.group === 'tier' ? '建材全功能号' : '账号模板'}是空的），下次开机再试`);
    return false;
  }
  if (!store.books[d.id]) store.books[d.id] = {};
  const bag = store.books[d.id];
  const cloned = deepClone(source);
  for (const k of Object.keys(bag)) delete bag[k];
  Object.assign(bag, cloned);
  delete bag.demo_preset;   // 演示号不挂真实新号的样例标记

  if (d.group === 'tier') {
    /* 五个档位体验号：和建材全功能号同一套底子，只差档位 */
    putDemoBookFields(bag, d);
    await persist();
    console.log(`[demo] 演示号就位：${d.name}（底子＝装修建材全功能号）`);
    return true;
  }
  if (!INDUSTRY_FOUNDATIONS[d.key]) {
    /* 装修建材：模板本身就是这套底子，只补承接话术（模板默认是开发期的占位） */
    const r = await demoSeedCtx(d.id, () => bg.dispatch({
      action: 'updateConfig',
      data: { product: { cta: '想买建材先私信我，发户型图或尺寸，我帮你算用量。', names: [] } },
    }));
    if (!r || !r.ok) throw new Error((r && r.error) || '装修建材承接话术没写进去');
    putDemoBookFields(bag, d);
    await persist();
    console.log(`[demo] 演示号就位：${d.name}（底子＝账号模板里的建材样例）`);
    return true;
  }
  await seedDemoIndustry(d, INDUSTRY_FOUNDATIONS[d.key]);
  putDemoBookFields(bag, d);
  await persist();
  console.log(`[demo] 演示号就位：${d.name}（人设 / 6 条卖点 / 知识库 6 条 / 排产 12 篇）`);
  return true;
}

/* ── 随便逛逛 · 业务演示数据（2026-10-22）──
 * 演示号只铺底子时，获客 / AI客服两页是空的——访客会以为功能坏了。
 * 这里给八个演示号各铺一份「像真跑过一轮」的只读业务数据：搜索列表、笔记池、评论记录、
 * 线索清单、待回通知。四个行业各一套内容，tier 号复用装修建材那套。
 * 规矩：所有人物 / 笔记都以「示例·」开头；这些键在 DEMO_LOCKED_STORAGE 里锁死，访客改不动；
 * 每天首次进号重铺一次，保证「刚刚 / 今天」不过期（访客改不动，所以重铺不会覆盖他的东西）。 */
const DEMO_BIZ_SEED_V = 3;
const DEMO_BIZ = {
  deco: {
    city: '杭州',
    keywords: ['瓷砖怎么选', '卫生间翻新', '半包全包区别', '装修报价明细', '旧房改造', '全屋定制'],
    notes: [
      { sc: 'latest', title: '卫生间翻新踩了3个坑，第2个最费钱', author: '示例·装修日记', likes: 12000, comments: 326, sub: 88, delta: 36, hours: 5, mc: { rank: 2, likes: 36, excerpt: '我们上周刚做完，防水和找坡一样重要，别只盯防水。' } },
      { sc: 'top', title: '瓷砖怎么选？跑完8家店我整理了一张表', author: '示例·建材阿棠', likes: 8567, comments: 412, sub: 96, delta: 12, hours: 9, mc: { rank: 1, likes: 58, excerpt: '先看开间和采光，再看吸水率和防滑，别一上来就问几折。' } },
      { sc: 'local', title: '杭州老房改造｜65㎡半包清单+报价明细', author: '示例·小城装修记', likes: 3421, comments: 188, sub: 42, delta: 8, hours: 8 },
      { sc: 'pain', title: '装修报价看不懂怎么办？求过来人帮我看看', author: '示例·杭漂小两口', likes: 923, comments: 76, sub: 21, delta: 3, hours: 6 },
      { sc: 'top', title: '全屋定制避坑：这5个增项一定要提前问', author: '示例·定制避坑指南', likes: 23000, comments: 508, sub: 132, delta: 21, hours: 12, mc: { rank: 3, likes: 27, excerpt: '见光板、收口条、五金升级，这三个最容易临时加钱。' } },
      { sc: 'latest', title: '旧房改造拆改前，先看这份注意事项', author: '示例·老房改造笔记', likes: 687, comments: 44, sub: 9, delta: 5, hours: 2 },
      { sc: 'rival', title: '装修公司不会告诉你的半包账', author: '示例·整装工作室', likes: 15000, comments: 289, sub: 74, delta: 16, hours: 14, mc: { rank: 4, likes: 19, excerpt: '半包最容易漏的是垃圾清运和成品保护，签合同前问清楚。' } },
    ],
    logs: [
      { n: 0, author: '示例·李女士', comment: '我们家也是卫生间返潮，师傅说防水没做好，你这个后来怎么处理的？', reply: '先别急着砸砖：把地漏周边和阴阳角重新做一遍，闭水 48 小时再看，还返潮就查水管。拿不准可以私信我，帮你看下现场照片。', source: 'batch', hours: 3 },
      { n: 1, author: '示例·王先生', comment: '800×800 和 750×1500 到底怎么选？家里采光一般。', reply: '采光一般先选浅色、哑光，缝少一点更显亮；大板好看但损耗和人工都高，预算紧就 800 的。', source: 'single', hours: 7 },
      { n: 2, author: '示例·陈小姐', comment: '65 平半包大概多少钱？', reply: '杭州这边半包一般按项目算，拆改、水电、泥木、油漆分开列；你把户型图发我，我先帮你估个区间。', source: 'batch', hours: 26 },
    ],
    leads: [
      { nick: '示例·李女士', entry: '评论', n: 0, comment: '我们家也是卫生间返潮，师傅说防水没做好，你这个后来怎么处理的？', signal: '评论里问到卫生间返潮处理', hours: 0.4, intent: 'high', tags: ['卫生间翻新', '近30天'], summary: '家里卫生间返潮，正在找处理办法', keyword: '卫生间翻新', reply: '李女士，返潮先查地漏和阴阳角，闭水 48 小时；还不行就查水管。方便的话拍两张现场照片，我帮你看看该先动哪一步。' },
      { nick: '示例·王先生', entry: '点赞', n: 1, comment: '', signal: '赞了你的评论「瓷砖别只看花色，先看吸水率和防滑」', hours: 1.3, intent: 'medium', tags: ['瓷砖', '预算敏感'], summary: '关注瓷砖选择，已点赞评论', reply: '王先生，选砖先把采光和预算定下来：采光一般选浅色哑光，预算紧就常规尺寸。你大概什么时候开工？我按进度给你列个先后。' },
      { nick: '示例·陈小姐', entry: '关键词命中', n: 2, comment: '65 平半包大概多少钱？', signal: '评论里同时出现「半包」「报价」', hours: 2.6, intent: 'high', tags: ['半包', '杭州'], summary: '65 平老房，正在比半包报价', keyword: '半包全包区别', reply: '陈小姐，65 平半包主要差在拆改量和水电点位。你把户型图发我，我按项目给你列一版，哪项能省、哪项别省都标出来。' },
      { nick: '示例·周先生', entry: '收藏', n: 4, comment: '', signal: '收藏了你的笔记「全屋定制避坑」', hours: 5, intent: 'medium', tags: ['全屋定制'], summary: '准备做全屋定制，先收藏避坑清单', reply: '周先生，定制签合同前把见光板、收口条、五金升级这三项写进报价，后面就不容易被临时加钱。需要的话我发你一份对照清单。' },
      { nick: '示例·赵女士', entry: '关注', n: 5, comment: '', signal: '关注了你', hours: 8, intent: 'low', tags: ['旧房改造'], summary: '关注旧房改造内容，需求还不明确', reply: '赵女士，看到你关注了旧房改造。你家大概哪一年的房子、这次想动哪几个空间？先聊两句，我帮你判断要不要大改。' },
      { nick: '示例·孙先生', entry: '回复', n: 0, comment: '防水刷几遍？', signal: '在你的评论下追问防水遍数', hours: 20, intent: 'high', tags: ['卫生间翻新', '防水'], summary: '正在施工，追问防水做法', reply: '孙先生，墙面一般两遍、地面两到三遍，每遍干透再刷下一遍，阴阳角和管根先做附加层。你家现在做到哪一步了？' },
      { nick: '示例·吴女士', entry: '评论', n: 6, comment: '老房拆墙要注意什么？', signal: '评论里问老房拆墙注意事项', hours: 30, intent: 'medium', tags: ['旧房改造', '拆改'], summary: '老房准备拆改，先问注意事项', await: true, reply: '吴女士，老房先确认哪面是承重墙，再看有没有旧管线；拆之前把水电总阀和相邻墙面拍照留底。你家准备先动哪一面墙？' },
    ],
    msgs: [
      { nick: '示例·郑先生', msg: '那你们半包包含哪些？', ctx: '你在他笔记下评论：半包和全包差在主材谁买，别只看总价。', history: [['assistant', '半包和全包差在主材谁买，别只看总价。'], ['user', '那你们半包包含哪些？']], hours: 0.25, unread: true, status: '谈单中', step: 'talking', intent: 'high', tags: ['半包', '量房'], summary: '正在比半包报价，已问包含项', reply: '包含拆改、水电、泥木、油漆和辅材，主材你自己买；垃圾清运和成品保护我先给你写上，免得后面加钱。' },
      { nick: '示例·何女士', msg: '我先量一下尺寸，晚点发你', ctx: '你私信她：把客厅和卧室的长宽发我，我先帮你估瓷砖用量。', history: [['assistant', '把客厅和卧室的长宽发我，我先帮你估瓷砖用量。'], ['user', '我先量一下尺寸，晚点发你']], hours: 1.2, unread: true, status: '谈单中', step: 'talking', intent: 'medium', tags: ['瓷砖', '用量'], summary: '准备量尺寸，等回传', reply: '好，不着急。量的时候把门窗位置也拍进去，我顺手帮你把损耗算进去。' },
      { nick: '示例·陈先生', msg: '好的，谢谢，我先和家里商量一下', ctx: '你私信他：这是按 65 平做的半包明细，你先对照看看。', history: [['assistant', '这是按 65 平做的半包明细，你先对照看看。'], ['user', '好的，谢谢，我先和家里商量一下']], hours: 26, unread: false, status: '已成交', step: 'closed', intent: 'high', tags: ['半包', '已成交'], summary: '已确认半包方案并成交', sold: true, repliedIncoming: '好的，谢谢，我先和家里商量一下', reply: '好的，商量好跟我说一声，我这边先把开工前的材料清单给你备着。' },
      { nick: '示例·林女士', msg: '你们能上门量房吗？', ctx: '你私信她：先发户型图，我帮你看下大概怎么改。', history: [['assistant', '先发户型图，我帮你看下大概怎么改。'], ['user', '你们能上门量房吗？']], hours: 96, unread: false, status: '已触达', step: 'touched', intent: 'medium', tags: ['量房'], summary: '问上门量房，尚未回复', await: true, reply: '可以的，杭州主城区都能上门。你先说下大概位置和方便的时间，我看看能不能排到这两天。' },
    ],
    bench: {
      n: 0,
      summary: '这条笔记的评论区里，有 3 个人说到了自家的具体情况（返潮怎么处理、防水刷几遍、老房拆墙），可以直接回过去接着聊。',
      hits: [
        { author: '示例·李女士', comment: '我们家也是卫生间返潮，师傅说防水没做好，你这个后来怎么处理的？', why: '评论里问到卫生间返潮怎么处理，家里正为这事发愁', loc: '浙江杭州', same: true, approach: '先给判断',
          copies: [
            '返潮先别急着砸砖：把地漏周边和阴阳角重新看一遍，闭水 48 小时再判断，还返潮就要查水管。拍两张现场照片发过来，我帮你看看该先动哪一步。',
            '返潮大多出在三处：地漏周边、阴阳角、管根。先撬开一小块确认是哪一处，别一上来全屋砸，这两种做法的费用差不少。',
            '我们在杭州做老房翻新，卫生间是先闭水 48 小时验收合格再贴砖。你在哪个区？方便的话去现场看一眼，该动哪儿当面就说清。',
          ],
          labels: ['朋友分享型', '数据分析型', '产品介绍型'] },
        { author: '示例·孙先生', comment: '防水刷几遍？', why: '在你上一条回复底下追问防水遍数，像是要动工了', loc: '浙江', same: true, approach: '直接给做法',
          copies: [
            '墙面一般两遍、地面两到三遍，每遍干透再刷下一遍，阴阳角和管根先做附加层。你家现在做到哪一步了？',
            '遍数其实不是关键，厚度才是：一般刷到 1.5mm 左右，一次刷太厚反而容易开裂。你买的是柔性还是通用型？',
            '我们这边标准做法是墙刚地柔，地面两遍加附加层，做完闭水 48 小时。是自己刷还是师傅做？自己刷我给你排个顺序。',
          ],
          labels: ['朋友分享型', '数据分析型', '产品介绍型'] },
        { author: '示例·吴女士', comment: '老房拆墙要注意什么？', why: '评论里问老房拆墙注意事项，准备动结构', loc: '上海', same: false, approach: '提醒风险',
          copies: [
            '老房先确认哪面是承重墙，再看有没有旧管线；拆之前把水电总阀和相邻墙面拍照留底。你家准备先动哪一面墙？',
            '老房最容易踩两个坑：把轻体墙当成承重墙、拆到旧铸铁管。没有图纸就看墙厚，24 公分以上的那类基本别动。',
            '拆改我们这边是先看房再列清单，主要看墙体和管线走向。你要是在上海，我先发你一份拆改前的自查清单。',
          ],
          labels: ['朋友分享型', '数据分析型', '产品介绍型'] },
      ],
      filler: [
        { author: '示例·周先生', comment: '收藏了，明年装修翻出来对着看', loc: '江苏' },
        { author: '示例·郑女士', comment: '第2个坑我也踩过，看着心疼', loc: '广东' },
        { author: '示例·胡先生', comment: '看哭了，我家墙面也是返潮起皮', loc: '四川' },
        { author: '示例·小陈', comment: '楼主家最后总共花了多少', loc: '北京' },
        { author: '示例·阿蓝', comment: '已转发给老公，让他看着办', loc: '' },
      ],
    },
  },
  home: {
    city: '广州',
    keywords: ['沙发怎么选', '窗帘遮光', '客厅软装搭配', '旧房换新家具', '小户型家具', '灯具怎么配'],
    notes: [
      { sc: 'latest', title: '买沙发前先量这3个尺寸，我家就吃了亏', author: '示例·装修日记', likes: 9800, comments: 286, sub: 64, delta: 28, hours: 4, mc: { rank: 2, likes: 31, excerpt: '坐深和过道先量，别只看客厅能放多长，进门和拐角也要算。' } },
      { sc: 'top', title: '窗帘遮光率怎么选？跑完6家店整理了一张表', author: '示例·软装阿棠', likes: 12300, comments: 452, sub: 103, delta: 19, hours: 8, mc: { rank: 1, likes: 66, excerpt: '卧室85%到95%，客厅40%到60%，全遮光白天也得开灯。' } },
      { sc: 'local', title: '广州老房换新｜63㎡软装清单和预算', author: '示例·小城改造记', likes: 3120, comments: 165, sub: 38, delta: 7, hours: 9 },
      { sc: 'pain', title: '沙发坐半年就塌了，求懂行的帮我看看', author: '示例·天河小两口', likes: 876, comments: 72, sub: 18, delta: 4, hours: 5, mc: { rank: 3, likes: 22, excerpt: '先看海绵密度和框架，便宜沙发多半在这两样上省。' } },
      { sc: 'top', title: '软装配色翻车现场：这5个坑提前避开', author: '示例·软装避坑指南', likes: 18600, comments: 398, sub: 92, delta: 15, hours: 11 },
      { sc: 'latest', title: '旧房换家具前，先看门框和楼道尺寸', author: '示例·老房换新记', likes: 654, comments: 41, sub: 8, delta: 3, hours: 2 },
      { sc: 'rival', title: '家居店不会告诉你的报价明细', author: '示例·整家工作室', likes: 14200, comments: 267, sub: 71, delta: 14, hours: 13, mc: { rank: 4, likes: 17, excerpt: '上楼费、安装费、旧家具清运，开单前都要问清楚含不含。' } },
    ],
    logs: [
      { n: 0, author: '示例·李女士', comment: '我们家客厅不大，沙发坐深选多少合适？怕买大了过道没了。', reply: '客厅进深有限就选坐深 55-60 厘米的，起身不费劲；量一下沙发到电视柜还剩多宽，过道至少留 60 厘米。你把大概尺寸发我，我帮你算一版。', source: 'batch', hours: 2 },
      { n: 1, author: '示例·王先生', comment: '卧室窗帘想睡懒觉，遮光要多少？', reply: '卧室想要睡懒觉，遮光 85%-95% 就够；别一味追求全遮光，白天也要开灯。褶皱常规 1.8-2 倍，太少会显平。', source: 'single', hours: 6 },
      { n: 2, author: '示例·陈小姐', comment: '63 平旧房换沙发和窗帘，大概多少钱？', reply: '广州这边主要看沙发尺寸、面料和窗帘米数。你把客厅长宽和窗户尺寸发我，我先按两个档给你估个区间，再说到店看样。', source: 'batch', hours: 25 },
    ],
    leads: [
      { nick: '示例·李女士', entry: '评论', n: 0, comment: '我们家客厅不大，沙发坐深选多少合适？怕买大了过道没了。', signal: '评论里问到沙发坐深和过道尺寸', hours: 0.4, intent: 'high', tags: ['沙发', '尺寸'], summary: '客厅偏小，正在挑沙发尺寸', keyword: '沙发怎么选', reply: '李女士，先量客厅进深和沙发到电视柜的距离，过道留 60 厘米以上；坐深 55-60 厘米更稳。尺寸发我，我帮你排一版。' },
      { nick: '示例·王先生', entry: '点赞', n: 1, comment: '', signal: '赞了你的评论「窗帘先看朝向和作息，再谈遮光率」', hours: 1.2, intent: 'medium', tags: ['窗帘', '遮光'], summary: '关注窗帘遮光，已点赞评论', reply: '王先生，卧室按 85%-95% 选，客厅 40%-60% 就够。你家窗户朝哪边？我按朝向给你说个更准的数。' },
      { nick: '示例·陈小姐', entry: '关键词命中', n: 2, comment: '63 平旧房换沙发和窗帘，大概多少钱？', signal: '评论里同时出现「旧房换新」「窗帘」', hours: 2.4, intent: 'high', tags: ['旧房换新', '广州'], summary: '63 平旧房，准备换沙发和窗帘', keyword: '旧房换新家具', reply: '陈小姐，把客厅长宽和窗户尺寸发我，我先按两个档给你估区间；旧房换新还要量门框和楼道，免得沙发进不去。' },
      { nick: '示例·周先生', entry: '收藏', n: 4, comment: '', signal: '收藏了你的笔记「软装配色翻车现场」', hours: 4, intent: 'medium', tags: ['软装', '配色'], summary: '准备配软装，先收藏配色清单', reply: '周先生，先定墙地柜的颜色，再挑沙发窗帘；拿不准就用同色系深浅变化，比撞色稳。需要的话我发你一份搭配顺序。' },
      { nick: '示例·赵女士', entry: '关注', n: 5, comment: '', signal: '关注了你', hours: 7, intent: 'low', tags: ['软装'], summary: '关注软装内容，需求还不明确', reply: '赵女士，看到你关注了软装搭配。你家这次是想整套换，还是先换一两件？先聊两句，我帮你排个先后。' },
      { nick: '示例·孙先生', entry: '回复', n: 0, comment: '海绵密度怎么看？', signal: '在你的评论下追问沙发海绵', hours: 18, intent: 'high', tags: ['沙发', '海绵'], summary: '正在挑沙发，追问海绵密度', reply: '孙先生，看标签上的密度，低于 30D 的久坐容易塌；再当场坐三下看回弹。你是在店里看还是网上挑？' },
      { nick: '示例·吴女士', entry: '评论', n: 6, comment: '旧房换沙发，门框太窄进不去怎么办？', signal: '评论里问旧房沙发搬运', hours: 28, intent: 'medium', tags: ['旧房换新', '送货'], summary: '旧房准备换沙发，先问搬运', await: true, reply: '吴女士，先量门框净宽、楼道拐角和电梯尺寸；沙发的包装宽度一般比成品大，按包装尺寸留余量。量完发我，我帮你挑能进的款。' },
    ],
    msgs: [
      { nick: '示例·郑先生', msg: '那你们这个沙发包含送货安装吗？', ctx: '你在他笔记下评论：沙发先量尺寸，再谈面料和价格。', history: [['assistant', '沙发先量尺寸，再谈面料和价格。'], ['user', '那你们这个沙发包含送货安装吗？']], hours: 0.25, unread: true, status: '谈单中', step: 'talking', intent: 'high', tags: ['沙发', '送货'], summary: '正在问送货安装，已聊到报价', reply: '含送货和安装，上楼费按有没有电梯算，开单前给你写清楚；旧家具清运要另外说一声，我帮你一起排。' },
      { nick: '示例·何女士', msg: '我先量一下客厅，晚点把尺寸发你', ctx: '你私信她：把客厅长宽、窗户尺寸和门框净宽发我，我先帮你排沙发和窗帘。', history: [['assistant', '把客厅长宽、窗户尺寸和门框净宽发我，我先帮你排沙发和窗帘。'], ['user', '我先量一下客厅，晚点把尺寸发你']], hours: 1.1, unread: true, status: '谈单中', step: 'talking', intent: 'medium', tags: ['尺寸', '窗帘'], summary: '准备量尺寸，等回传', reply: '好，不着急。量的时候把沙发到电视柜的距离也带上，我顺手帮你留过道。' },
      { nick: '示例·陈先生', msg: '好的，谢谢，我先和家里商量一下', ctx: '你私信他：这是按 63 平排的沙发窗帘清单，你先对照看看。', history: [['assistant', '这是按 63 平排的沙发窗帘清单，你先对照看看。'], ['user', '好的，谢谢，我先和家里商量一下']], hours: 25, unread: false, status: '已成交', step: 'closed', intent: 'high', tags: ['整屋软装', '已成交'], summary: '已确认软装清单并成交', sold: true, repliedIncoming: '好的，谢谢，我先和家里商量一下', reply: '好的，商量好跟我说一声，我先把到货和安装的顺序给你排出来。' },
      { nick: '示例·林女士', msg: '你们店在哪？想去看看实物', ctx: '你私信她：先把想要的风格发我，我提前给你备好面料和色板。', history: [['assistant', '先把想要的风格发我，我提前给你备好面料和色板。'], ['user', '你们店在哪？想去看看实物']], hours: 92, unread: false, status: '已触达', step: 'touched', intent: 'medium', tags: ['到店'], summary: '想来看实物，尚未回复', await: true, reply: '在广州，具体位置我发你。你来之前说一声想要的风格，我把沙发面料和窗帘色板提前摆出来，到了直接看。' },
    ],
    bench: {
      n: 0,
      summary: '这条笔记的评论区里，有 3 个人说到了自家的具体情况（客厅小怎么选坐深、旧沙发塌了、窗帘遮光），可以直接回过去接着聊。',
      hits: [
        { author: '示例·李女士', comment: '我们家客厅不大，沙发坐深选多少合适？怕买大了过道没了。', why: '评论里问到沙发坐深和过道，家里正在挑', loc: '广东广州', same: true, approach: '先给判断',
          copies: [
            '先量客厅进深和沙发到电视柜的距离，过道留 60 厘米以上；坐深 55-60 厘米更稳，起身也不费劲。尺寸发我，我帮你算。',
            '小客厅别只看沙发能放多长，进门拐角和过道也要算；坐深超过 65 厘米，空间会明显变挤。',
            '我们店里小客厅一般推荐坐深 55-60 厘米、细腿款，视觉上更轻。你客厅大概多宽？我按尺寸给你挑两款。',
          ],
          labels: ['朋友分享型', '数据分析型', '产品介绍型'] },
        { author: '示例·王先生', comment: '沙发坐半年就塌了，是不是海绵问题？', why: '在你上一条评论下追问海绵，像是准备换沙发', loc: '广东', same: true, approach: '直接给做法',
          copies: [
            '先看海绵密度，低于 30D 的久坐容易塌；再当场坐三下看回弹，起身慢的就是密度不够。',
            '塌陷一半在海绵、一半在框架：框架用薄板或没做加固，坐久了也会下沉。你是在店里买的还是网上？',
            '我们店的沙发会标海绵密度和框架材质，密度 35D 以上更耐坐。你要是在广州，来店里坐十分钟比看图准。',
          ],
          labels: ['朋友分享型', '数据分析型', '产品介绍型'] },
        { author: '示例·吴女士', comment: '旧房换沙发，门框太窄进不去怎么办？', why: '评论里问旧房搬运，准备换沙发', loc: '广东佛山', same: false, approach: '提醒风险',
          copies: [
            '先量门框净宽、楼道拐角和电梯尺寸；沙发的包装宽度一般比成品大，要按包装留余量。',
            '旧房最怕买完进不去：拆包装、拆扶手都能救，但有的款拆不了。开单前把尺寸报给店家，让他们确认能不能进。',
            '我们送货前会先问门框和电梯尺寸，进不去的款提前换。你把门框净宽发我，我帮你筛一遍。',
          ],
          labels: ['朋友分享型', '数据分析型', '产品介绍型'] },
      ],
      filler: [
        { author: '示例·周先生', comment: '收藏了，明年换家具翻出来对着看', loc: '广东' },
        { author: '示例·郑女士', comment: '第2个坑我也踩过，坐垫半年就塌', loc: '广东' },
        { author: '示例·胡先生', comment: '看完想把家里窗帘换了', loc: '四川' },
        { author: '示例·小陈', comment: '楼主家最后总共花了多少', loc: '北京' },
        { author: '示例·阿蓝', comment: '已转发给老公，让他看着办', loc: '' },
      ],
    },
  },
  baby: {
    city: '苏州',
    keywords: ['待产包清单', '奶粉怎么选', '纸尿裤怎么囤', '宝宝辅食添加', '新生儿护理', '母婴好物'],
    notes: [
      { sc: 'latest', title: '新手爸妈必看｜待产包真正用得上的是这些', author: '示例·新手妈妈小满', likes: 18000, comments: 402, sub: 110, delta: 42, hours: 4, mc: { rank: 2, likes: 41, excerpt: '产褥垫先买一包，不够再补；刀纸看医院要求，别一次囤太多。' } },
      { sc: 'top', title: '奶粉怎么选？对比了6款后我留下这张表', author: '示例·母婴测评阿圆', likes: 6234, comments: 356, sub: 82, delta: 15, hours: 10, mc: { rank: 1, likes: 33, excerpt: '先看段位和配料表，再看预算，别被「越贵越好」带着走。' } },
      { sc: 'local', title: '苏州母婴店探店｜纸尿裤囤货价', author: '示例·苏州宝妈日记', likes: 2876, comments: 143, sub: 31, delta: 6, hours: 7 },
      { sc: 'pain', title: '宝宝辅食添加顺序搞不清怎么办？求有经验的妈妈', author: '示例·六个月宝妈', likes: 745, comments: 68, sub: 19, delta: 2, hours: 5 },
      { sc: 'top', title: '0-1岁育儿好物清单，踩雷的都剔掉了', author: '示例·育儿好物站', likes: 31000, comments: 611, sub: 168, delta: 24, hours: 13, mc: { rank: 3, likes: 52, excerpt: '恒温壶和消毒柜看使用频率，别为了凑单买一堆用不上的。' } },
      { sc: 'latest', title: '夜奶戒不掉，试了这个方法三天见效', author: '示例·睡眠引导师', likes: 5120, comments: 208, sub: 47, delta: 11, hours: 3 },
      { sc: 'rival', title: '母婴店不会主动说的囤货套路', author: '示例·母婴同行', likes: 9800, comments: 177, sub: 52, delta: 9, hours: 15, mc: { rank: 4, likes: 21, excerpt: '临期折扣先看生产日期，纸尿裤别按箱囤，孩子长得快。' } },
    ],
    logs: [
      { n: 0, author: '示例·李女士', comment: '待产包里的产褥垫买多少够用？我预产期下个月', reply: '先买一包十片装，医院一般也会给；不够再让家人补，别一次囤一箱。刀纸先问医院要不要，省得买重。', source: 'batch', hours: 2 },
      { n: 1, author: '示例·张妈妈', comment: '奶粉是不是越贵越好？', reply: '不是，先看段位对不对、配料表前几位是什么，再看孩子喝了胀不胀气。预算内选稳定的，别频繁换。', source: 'single', hours: 6 },
      { n: 2, author: '示例·刘小姐', comment: '苏州这边纸尿裤哪里买便宜？', reply: '我一般对比门店活动和线上大促，先买小包装试，不红屁屁再囤；尺码别跨太多，孩子长得快。', source: 'batch', hours: 27 },
    ],
    leads: [
      { nick: '示例·李女士', entry: '评论', n: 0, comment: '待产包里的产褥垫买多少够用？我预产期下个月', signal: '评论里问待产包用量', hours: 0.5, intent: 'high', tags: ['待产包', '孕晚期'], summary: '预产期下个月，正在备待产包', keyword: '待产包清单', reply: '李女士，产褥垫先买一包十片装就够住院用，不够再补；刀纸先问医院要不要，别买重。你预产期具体哪天？我按时间帮你排个采购顺序。' },
      { nick: '示例·张妈妈', entry: '点赞', n: 1, comment: '', signal: '赞了你的评论「看配料表比看广告靠谱」', hours: 1.5, intent: 'medium', tags: ['奶粉', '成分党'], summary: '选奶粉中，关注配料表', reply: '张妈妈，选奶粉先定段位，再看配料表前几位；孩子喝得稳比买得贵重要。你家宝宝现在几个月？我帮你对一下段位。' },
      { nick: '示例·刘小姐', entry: '关键词命中', n: 2, comment: '苏州这边纸尿裤哪里买便宜？', signal: '评论里同时出现「纸尿裤」「苏州」', hours: 2.8, intent: 'high', tags: ['纸尿裤', '苏州'], summary: '在苏州，想找纸尿裤囤货渠道', keyword: '纸尿裤怎么囤', reply: '刘小姐，纸尿裤先买小包装试，不红屁屁再囤；苏州门店活动我整理过一份，你告诉我宝宝体重，我按尺码给你说怎么买划算。' },
      { nick: '示例·赵妈妈', entry: '收藏', n: 4, comment: '', signal: '收藏了你的笔记「0-1岁育儿好物清单」', hours: 5.5, intent: 'medium', tags: ['育儿好物'], summary: '准备囤育儿好物，先收藏清单', reply: '赵妈妈，清单里恒温壶和消毒柜看使用频率再买，别为凑单囤一堆用不上的。你预产期什么时候？我帮你把必买和可缓的拆开。' },
      { nick: '示例·孙女士', entry: '关注', n: 5, comment: '', signal: '关注了你', hours: 9, intent: 'low', tags: ['夜奶'], summary: '关注夜奶内容，需求还不明确', reply: '孙女士，看到你关注了夜奶这块。宝宝现在几个月、一夜醒几次？先说下情况，我帮你判断是饿还是习惯性醒。' },
      { nick: '示例·周妈妈', entry: '回复', n: 0, comment: '产褥垫和刀纸都要准备吗？', signal: '在你的评论下追问待产包', hours: 21, intent: 'high', tags: ['待产包', '孕晚期'], summary: '追问待产包清单', reply: '周妈妈，产褥垫基本都要，刀纸看医院要求；先问产检医院有没有清单，照着准备最稳。你几周了？' },
      { nick: '示例·吴女士', entry: '评论', n: 6, comment: '夜奶怎么断的？求方法', signal: '评论里问夜奶怎么断', hours: 31, intent: 'medium', tags: ['夜奶', '睡眠'], summary: '想戒夜奶，问方法', await: true, reply: '吴女士，先区分是真饿还是习惯性醒：睡前那顿喂饱，夜里醒了先拍哄不急着喂，每次拉长一点间隔。宝宝现在多大？我按月龄给你说得细一点。' },
    ],
    msgs: [
      { nick: '示例·郑妈妈', msg: '那你们店里奶粉能帮忙留货吗？', ctx: '你私信她：奶粉先按段位选，别频繁换。', history: [['assistant', '奶粉先按段位选，别频繁换。'], ['user', '那你们店里奶粉能帮忙留货吗？']], hours: 0.3, unread: true, status: '谈单中', step: 'talking', intent: 'high', tags: ['奶粉', '苏州'], summary: '想留货，正在确认段位', reply: '可以的，你把宝宝月龄和现在喝的段位发我，我先看店里有没有同段位；留货一般给你留三天，够你过来拿。' },
      { nick: '示例·何女士', msg: '我先按你发的清单整理一下，晚点再问你', ctx: '你私信她：待产包先按医院清单准备，缺的再补。', history: [['assistant', '待产包先按医院清单准备，缺的再补。'], ['user', '我先按你发的清单整理一下，晚点再问你']], hours: 1.1, unread: true, status: '谈单中', step: 'talking', intent: 'medium', tags: ['待产包'], summary: '在整理待产包，等回问', reply: '好，整理的时候把医院要求的那页拍给我，我帮你看看有没有漏的，别到住院前一天才发现缺东西。' },
      { nick: '示例·陈妈妈', msg: '好的，谢谢，我先和家里商量一下', ctx: '你私信她：纸尿裤按体重选尺码，先拿小包装试。', history: [['assistant', '纸尿裤按体重选尺码，先拿小包装试。'], ['user', '好的，谢谢，我先和家里商量一下']], hours: 27, unread: false, status: '已成交', step: 'closed', intent: 'high', tags: ['纸尿裤', '已成交'], summary: '已确认纸尿裤囤货方案', sold: true, repliedIncoming: '好的，谢谢，我先和家里商量一下', reply: '好的，商量好跟我说，我先按宝宝体重把尺码和数量列好。' },
      { nick: '示例·林女士', msg: '周末能来店里看看纸尿裤吗？', ctx: '你私信她：纸尿裤先看尺码和吸水量，别只看价格。', history: [['assistant', '纸尿裤先看尺码和吸水量，别只看价格。'], ['user', '周末能来店里看看纸尿裤吗？']], hours: 96, unread: false, status: '已触达', step: 'touched', intent: 'medium', tags: ['纸尿裤', '到店'], summary: '想周末到店看纸尿裤', await: true, reply: '可以的，周末上午人少一点。你把宝宝体重发我，我提前把合适尺码和两款价位留出来，你到店直接对比就行。' },
    ],
    bench: {
      n: 0,
      summary: '这条笔记底下有 3 条评论带着自家的时间或月龄（预产期下个月、追问待产包、想断夜奶），回过去就能接着往下聊。',
      hits: [
        { author: '示例·李女士', comment: '待产包里的产褥垫买多少够用？我预产期下个月', why: '评论里问待产包用量，预产期就在下个月', loc: '江苏苏州', same: true, approach: '先给数量',
          copies: [
            '产褥垫先拿一包十片装就够住院用，不够再让家人补，别一次囤一箱；刀纸先问产检医院要不要，省得买重。你预产期具体哪天？我按时间帮你排个采购顺序。',
            '按住院三天算：产褥垫一天大概两三片，一包十片刚好，剩下的还能垫在小床边；用不完的那部分基本是囤多了。',
            '我们店里的待产包是按孕周分装的，产褥垫、刀纸、一次性内裤各成一袋。你在苏州哪个区？可以拿医院那份清单来对着补缺口。',
          ],
          labels: ['朋友分享型', '数据分析型', '产品介绍型'] },
        { author: '示例·周妈妈', comment: '产褥垫和刀纸都要准备吗？', why: '在你的评论底下追问待产包两样要不要都买', loc: '江苏', same: true, approach: '说清用途',
          copies: [
            '产褥垫基本都要，刀纸看医院要求；先问产检医院有没有给清单，照着准备最稳。你现在几周了？',
            '两个用途不一样：产褥垫是垫在床上排恶露用，刀纸是生的时候垫身下。先按医院那份清单买，别自己一样囤一堆。',
            '我们一般建议 34 周前把待产包分装好，产褥垫、刀纸、出院穿的一套各一袋。你把医院的清单拍给我，我帮你看还缺什么。',
          ],
          labels: ['朋友分享型', '数据分析型', '产品介绍型'] },
        { author: '示例·吴女士', comment: '夜奶怎么断的？求方法', why: '评论里问断夜奶的具体方法，正在为夜醒发愁', loc: '上海', same: false, approach: '先分情况',
          copies: [
            '先区分是真饿还是习惯性醒：睡前那顿喂饱，夜里醒了先拍哄、不急着喂，每次把间隔拉长一点。宝宝现在多大？我按月龄说得细一些。',
            '断夜奶先看月龄：六个月以上生理上可以断，六个月以下多半是真饿。连着记三天醒的时间点，基本就能看出是哪一种。',
            '我们这边会先按宝宝月龄把白天和睡前的喂养时间排一版，夜醒次数一般跟着往下走。方便说下孩子几个月、一夜醒几次吗？',
          ],
          labels: ['朋友分享型', '数据分析型', '产品介绍型'] },
      ],
      filler: [
        { author: '示例·张奶奶', comment: '我32周开始准备，还来得及吧', loc: '江苏' },
        { author: '示例·林先生', comment: '我家老大当时就是不肯戒奶睡', loc: '广东' },
        { author: '示例·小满', comment: '楼主用的恒温壶是哪个牌子', loc: '浙江' },
        { author: '示例·阿朱', comment: '看完感觉生二胎得先做个攻略', loc: '北京' },
        { author: '示例·董女士', comment: '整理得挺全，已收藏', loc: '' },
      ],
    },
  },
  edu: {
    city: '成都',
    keywords: ['孩子握笔姿势', '幼小衔接', '硬笔书法', '练字方法', '孩子写字慢', '坐姿矫正'],
    notes: [
      { sc: 'latest', title: '孩子握笔姿势不对，练字前先改这个', author: '示例·书法老师林老师', likes: 9420, comments: 287, sub: 76, delta: 28, hours: 4, mc: { rank: 2, likes: 29, excerpt: '先看虎口和笔杆角度，握笔器只是辅助，手部力量才是根。' } },
      { sc: 'top', title: '幼小衔接到底要不要报班？过来人说点实话', author: '示例·一年级妈妈', likes: 14000, comments: 398, sub: 104, delta: 18, hours: 9, mc: { rank: 1, likes: 47, excerpt: '先看孩子坐得住多久、会不会整理书包，比提前学多少字重要。' } },
      { sc: 'local', title: '成都硬笔书法班怎么挑｜试听5家', author: '示例·成都家长圈', likes: 3210, comments: 156, sub: 38, delta: 7, hours: 6 },
      { sc: 'pain', title: '孩子写字慢怎么办？求推荐练字方法', author: '示例·二年级家长', likes: 812, comments: 73, sub: 22, delta: 3, hours: 5 },
      { sc: 'top', title: '一年级练字帖别乱买，这3本够用', author: '示例·练字干货铺', likes: 28000, comments: 487, sub: 119, delta: 20, hours: 12, mc: { rank: 3, likes: 36, excerpt: '先练基本笔画和结构，别一上来就写整篇。' } },
      { sc: 'latest', title: '坐姿矫正三个月，视力保住了', author: '示例·护眼笔记', likes: 5678, comments: 190, sub: 44, delta: 9, hours: 3 },
      { sc: 'rival', title: '写字班招生不会告诉你的排课真相', author: '示例·教培同行', likes: 7600, comments: 166, sub: 41, delta: 8, hours: 14, mc: { rank: 4, likes: 17, excerpt: '试听看老师怎么纠错，不看教室装修和礼品。' } },
    ],
    logs: [
      { n: 0, author: '示例·李妈妈', comment: '我家孩子握笔总是握得很紧，写一会就喊累', reply: '先别急着上练字帖：握笔紧多半是手部力量不够。每天捏橡皮泥、夹豆子五分钟，再调笔杆角度，两周就能看出来。', source: 'batch', hours: 2.5 },
      { n: 1, author: '示例·陈爸爸', comment: '幼小衔接不报班，上一年级会跟不上吗？', reply: '先看孩子能不能坐住二十分钟、会不会自己整理东西；识字和拼音提前碰一点就行，习惯比抢跑重要。', source: 'single', hours: 6.5 },
      { n: 2, author: '示例·刘女士', comment: '成都南门有推荐的硬笔班吗？', reply: '我试听下来主要看老师会不会当场纠错、一个班多少人；南门那几家我可以按你的时间帮你排个试听顺序。', source: 'batch', hours: 28 },
    ],
    leads: [
      { nick: '示例·李妈妈', entry: '评论', n: 0, comment: '我家孩子握笔总是握得很紧，写一会就喊累', signal: '评论里问握笔紧、写字累', hours: 0.4, intent: 'high', tags: ['握笔', '幼小衔接'], summary: '孩子握笔紧，写字容易累', keyword: '孩子握笔姿势', reply: '李妈妈，握笔紧先练手部力量，再调笔杆角度；握笔器只能辅助，别一上来就靠它。孩子几岁、现在写多久会喊累？我按情况给你排个小练习。' },
      { nick: '示例·陈爸爸', entry: '点赞', n: 1, comment: '', signal: '赞了你的评论「先看孩子坐得住多久」', hours: 1.4, intent: 'medium', tags: ['幼小衔接'], summary: '关注幼小衔接，已点赞评论', reply: '陈爸爸，幼小衔接先看习惯：坐得住、会整理、能听指令，比提前学多少字重要。孩子现在大班还是中班？我帮你列个入学前三个月的准备清单。' },
      { nick: '示例·刘女士', entry: '关键词命中', n: 2, comment: '成都南门这边有推荐的硬笔班吗？', signal: '评论里同时出现「硬笔」「成都」', hours: 2.5, intent: 'high', tags: ['硬笔书法', '成都'], summary: '在成都南门找硬笔班', keyword: '硬笔书法', reply: '刘女士，南门这边挑班主要看老师会不会当场纠错、一个班几个孩子。你把周末方便的时间发我，我按试听顺序帮你排一下。' },
      { nick: '示例·张妈妈', entry: '收藏', n: 4, comment: '', signal: '收藏了你的笔记「一年级练字帖别乱买」', hours: 5, intent: 'medium', tags: ['练字帖'], summary: '准备买练字帖，先收藏', reply: '张妈妈，练字帖先练基本笔画和结构，别一上来写整篇；买一本带笔顺的就够，写完再换。孩子现在几年级？我按阶段给你说用哪本。' },
      { nick: '示例·王先生', entry: '关注', n: 5, comment: '', signal: '关注了你', hours: 8, intent: 'low', tags: ['坐姿'], summary: '关注坐姿内容，需求还不明确', reply: '王先生，看到你关注了坐姿这块。孩子平时写作业多久、桌子高度合不合适？先看这两点，再决定要不要矫正器。' },
      { nick: '示例·周妈妈', entry: '回复', n: 0, comment: '握笔器有用吗？', signal: '在你的评论下追问握笔器', hours: 19, intent: 'high', tags: ['握笔', '握笔器'], summary: '问握笔器有没有用', reply: '周妈妈，握笔器能帮孩子找到位置，但不能代替手部力量；每天练五分钟捏夹动作，再配合握笔器，效果更稳。孩子多大了？' },
      { nick: '示例·吴女士', entry: '评论', n: 3, comment: '写字慢是不是因为专注力不够？', signal: '评论里问写字慢的原因', hours: 30, intent: 'medium', tags: ['写字慢', '专注力'], summary: '孩子写字慢，怀疑专注力问题', await: true, reply: '吴女士，写字慢先排三个原因：握笔费力、看一笔写一笔、注意力容易飘。你先观察他是写两分钟就停，还是一直写但很慢？我按表现给你说怎么练。' },
    ],
    msgs: [
      { nick: '示例·郑妈妈', msg: '你们班一周几次课？每次多长时间？', ctx: '你私信她：先带孩子来试听一节，看能不能坐得住。', history: [['assistant', '先带孩子来试听一节，看能不能坐得住。'], ['user', '你们班一周几次课？每次多长时间？']], hours: 0.35, unread: true, status: '谈单中', step: 'talking', intent: 'high', tags: ['硬笔书法', '排课'], summary: '在问排课，准备试听', reply: '一周两次，一次六十分钟，前二十分钟讲结构、后面练。孩子刚上一年级的话，先按一周一次过渡也行，你更方便哪种？' },
      { nick: '示例·何爸爸', msg: '我先带孩子去试听一节可以吗', ctx: '你私信他：先看孩子握笔和坐姿，再决定报不报。', history: [['assistant', '先看孩子握笔和坐姿，再决定报不报。'], ['user', '我先带孩子去试听一节可以吗']], hours: 1.3, unread: true, status: '谈单中', step: 'talking', intent: 'medium', tags: ['试听'], summary: '想先试听一节', reply: '可以，试听不用带东西，提前十分钟到就行。你周末上午还是下午方便？我看看哪个班还有位置。' },
      { nick: '示例·陈妈妈', msg: '好的，谢谢，我先和家里商量一下', ctx: '你私信她：这是按孩子年级排的练字计划，你先看看。', history: [['assistant', '这是按孩子年级排的练字计划，你先看看。'], ['user', '好的，谢谢，我先和家里商量一下']], hours: 25, unread: false, status: '已成交', step: 'closed', intent: 'high', tags: ['硬笔书法', '已成交'], summary: '已确认练字计划并成交', sold: true, repliedIncoming: '好的，谢谢，我先和家里商量一下', reply: '好的，商量好跟我说，我先把试听课要带的东西发你。' },
      { nick: '示例·林女士', msg: '暑假班还有名额吗？', ctx: '你私信她：暑假班按年级分班，先看孩子基础。', history: [['assistant', '暑假班按年级分班，先看孩子基础。'], ['user', '暑假班还有名额吗？']], hours: 96, unread: false, status: '已触达', step: 'touched', intent: 'medium', tags: ['暑假班'], summary: '问暑假班名额，尚未回复', await: true, reply: '还有几个位置，主要看孩子年级和基础分班。你说下孩子几年级、之前练过没有，我帮你看看哪个班合适。' },
    ],
    bench: {
      n: 0,
      summary: '这条笔记底下有 3 条评论说到了孩子写字时的具体表现（握得紧喊累、问握笔器、写字慢），是可以直接回过去的情形。',
      hits: [
        { author: '示例·李妈妈', comment: '我家孩子握笔总是握得很紧，写一会就喊累', why: '评论里说孩子握笔紧、写一会儿就喊累', loc: '四川成都', same: true, approach: '先给原因',
          copies: [
            '握笔紧多半不是态度问题，是手上小肌肉还没劲儿。每天捏橡皮泥、夹豆子五分钟，再调笔杆角度，两周左右能看出变化。孩子几岁、写多久会喊累？',
            '先看两个地方：虎口有没有空、笔杆是不是立得太直。握得紧的孩子一般笔杆贴到食指第二关节，手指就没松快过。',
            '我们班课前会先做两分钟手部小游戏，再看握姿和坐姿，一节课下来孩子不太会喊累。成都这边可以先来听一节，当面看他的握笔。',
          ],
          labels: ['朋友分享型', '数据分析型', '产品介绍型'] },
        { author: '示例·周妈妈', comment: '握笔器有用吗？', why: '在你的评论底下追问握笔器要不要买', loc: '四川', same: true, approach: '说清边界',
          copies: [
            '握笔器能帮孩子找到手指位置，但不能代替手部力量；配合每天五分钟的捏、夹练习会更稳。孩子现在多大？',
            '分两种：孩子不知道手指放哪儿，握笔器有帮助；知道位置但捏得死，套上反而更累，这种情况先练力量。',
            '我们一般是先把握姿和坐姿一节课一节课调，手部力量跟上后再把握笔器撤掉。你家孩子几年级？我按年龄说个大概周期。',
          ],
          labels: ['朋友分享型', '数据分析型', '产品介绍型'] },
        { author: '示例·吴女士', comment: '写字慢是不是因为专注力不够？', why: '评论里问写字慢的原因，担心是专注力问题', loc: '重庆', same: false, approach: '先排查',
          copies: [
            '写字慢先排三个原因：握笔费力、看一笔写一笔、写着写着停下来。你先观察他是写两分钟就停，还是一直在写但很慢，这两种练法不一样。',
            '大半不是专注力问题，是记字形跟不上——看一笔写一笔，眼睛和手来回对。可以先练读帖：看完整一个字再下笔。',
            '我们新生来上课前会先看他写一张字，握笔、笔顺、看字方式各占一块，再定从哪儿练。你在哪个区？离得近可以先来测一次。',
          ],
          labels: ['朋友分享型', '数据分析型', '产品介绍型'] },
      ],
      filler: [
        { author: '示例·郑爸爸', comment: '我们老师也让买握笔器，回头看看', loc: '广东' },
        { author: '示例·方方', comment: '楼主家用的是哪种铅笔', loc: '北京' },
        { author: '示例·小夏', comment: '已转发给孩子他爸', loc: '江苏' },
        { author: '示例·余女士', comment: '看哭了，我家写作业也是磨蹭', loc: '陕西' },
        { author: '示例·阿凯', comment: '马克一下，暑假带娃练起来', loc: '' },
      ],
    },
  },
  kidsport: {
    city: '武汉',
    keywords: ['儿童体适能', '孩子平衡感', '跳绳训练', '感统训练', '儿童运动启蒙', '孩子老摔跤'],
    notes: [
      { sc: 'latest', title: '儿童体适能到底练什么？一节课看明白', author: '示例·体能教练大刘', likes: 8730, comments: 264, sub: 71, delta: 25, hours: 4, mc: { rank: 2, likes: 24, excerpt: '不是提前练力量，先把平衡、协调、灵敏打底，动作模式对了再加量。' } },
      { sc: 'top', title: '孩子老摔跤，是平衡感差吗？', author: '示例·儿童运动笔记', likes: 11000, comments: 322, sub: 86, delta: 17, hours: 8, mc: { rank: 1, likes: 38, excerpt: '先看是单脚站不稳，还是跑起来不会刹车，两种情况练法不一样。' } },
      { sc: 'local', title: '武汉儿童运动馆实测｜3家对比', author: '示例·武汉家长帮', likes: 2650, comments: 132, sub: 29, delta: 5, hours: 6 },
      { sc: 'pain', title: '跳绳总不及格怎么办？求教练支招', author: '示例·三年级家长', likes: 690, comments: 61, sub: 18, delta: 2, hours: 5 },
      { sc: 'top', title: '感统训练是不是智商税', author: '示例·感统老师', likes: 26000, comments: 445, sub: 121, delta: 19, hours: 11, mc: { rank: 3, likes: 31, excerpt: '看孩子是不是真的存在感统失调，别把普通的好动都往感统上套。' } },
      { sc: 'latest', title: '运动启蒙从几岁开始？看完不焦虑', author: '示例·运动育儿说', likes: 4380, comments: 176, sub: 39, delta: 7, hours: 3 },
      { sc: 'rival', title: '运动馆招生话术里的三个坑', author: '示例·体培同行', likes: 7100, comments: 158, sub: 37, delta: 8, hours: 13, mc: { rank: 4, likes: 15, excerpt: '先看教练会不会按孩子状态调难度，不看送多少节课。' } },
    ],
    logs: [
      { n: 0, author: '示例·李妈妈', comment: '四岁半适合上体适能吗？会不会太早', reply: '四岁半正合适，但别按成人那套练力量；先练平衡、跳跃落地和听指令，一次三四十分钟就够。孩子平时爱动还是偏安静？', source: 'batch', hours: 2.2 },
      { n: 1, author: '示例·陈爸爸', comment: '孩子老摔跤，是不是平衡感差？', reply: '先看是单脚站不稳，还是跑起来不会刹车；前者练平衡，后者练控制和落地。你在家让他单脚站十秒试试，两边差得多不多？', source: 'single', hours: 6.2 },
      { n: 2, author: '示例·周女士', comment: '武汉光谷这边有儿童运动馆吗？', reply: '光谷那边有几家，主要看教练配比和场地；试听时看孩子愿不愿意再来，比看装修有用。你住光谷哪一片？我按距离帮你排。', source: 'batch', hours: 27 },
    ],
    leads: [
      { nick: '示例·李妈妈', entry: '评论', n: 0, comment: '四岁半适合上体适能吗？会不会太早', signal: '评论里问四岁半能不能练', hours: 0.45, intent: 'high', tags: ['体适能', '4岁'], summary: '孩子四岁半，想了解体适能', keyword: '儿童体适能', reply: '李妈妈，四岁半可以练，但先练平衡、落地和听指令，不急着上力量。孩子平时爱跑跳吗？我按他的状态给你说先练哪几项。' },
      { nick: '示例·陈爸爸', entry: '点赞', n: 1, comment: '', signal: '赞了你的评论「先练平衡再练力量」', hours: 1.6, intent: 'medium', tags: ['平衡感'], summary: '关注孩子平衡感', reply: '陈爸爸，平衡先看单脚站和走直线，再看跑动中能不能停住。你孩子几岁、平时摔跤多在跑还是跳？我帮你分一下该练哪块。' },
      { nick: '示例·周女士', entry: '关键词命中', n: 2, comment: '武汉光谷这边有儿童运动馆吗？', signal: '评论里同时出现「儿童运动馆」「武汉」', hours: 2.7, intent: 'high', tags: ['儿童运动馆', '武汉'], summary: '在武汉光谷找儿童运动馆', keyword: '儿童体适能', reply: '周女士，光谷这边选馆先看教练带几个孩子、场地够不够跑；试听看孩子愿不愿意再去。你住光谷哪一片？我按距离给你排两家。' },
      { nick: '示例·张爸爸', entry: '收藏', n: 4, comment: '', signal: '收藏了你的笔记「感统训练是不是智商税」', hours: 5.2, intent: 'medium', tags: ['感统'], summary: '在了解感统训练', reply: '张爸爸，感统先看孩子是不是真的存在失调表现，别把普通好动都往上套。你孩子主要是什么情况？我先帮你判断要不要做评估。' },
      { nick: '示例·王妈妈', entry: '关注', n: 5, comment: '', signal: '关注了你', hours: 9, intent: 'low', tags: ['运动启蒙'], summary: '关注运动启蒙，需求还不明确', reply: '王妈妈，看到你关注了运动启蒙。孩子现在几岁、平时最喜欢哪类活动？先说下，我帮你判断现阶段适合玩什么。' },
      { nick: '示例·孙爸爸', entry: '回复', n: 0, comment: '一节课大概几个孩子？', signal: '在你的评论下追问班级人数', hours: 20, intent: 'high', tags: ['体适能', '班级'], summary: '问班级人数，准备试听', reply: '孙爸爸，一个班最多六个孩子，按年龄和基础分；人少一点教练能一个个看动作。你孩子几岁？我看看哪个班还有位置。' },
      { nick: '示例·吴女士', entry: '评论', n: 3, comment: '跳绳用什么绳子好？', signal: '评论里问跳绳选绳', hours: 29, intent: 'medium', tags: ['跳绳'], summary: '孩子跳绳不及格，问选绳', await: true, reply: '吴女士，初学先用轻一点的竹节绳或塑料绳，长度踩住中间、手柄到胸口就差不多；先练节奏，再追求个数。孩子现在一分钟能跳多少？' },
    ],
    msgs: [
      { nick: '示例·郑爸爸', msg: '你们体验课怎么约？周末有空吗', ctx: '你私信他：先带孩子来体验，看动作和听指令。', history: [['assistant', '先带孩子来体验，看动作和听指令。'], ['user', '你们体验课怎么约？周末有空吗']], hours: 0.4, unread: true, status: '谈单中', step: 'talking', intent: 'high', tags: ['体验课', '武汉'], summary: '想约周末体验课', reply: '周末上午十点和下午三点各有一节，你选一个时间，我把地址和要穿的衣服发你；提前十分钟到，先让孩子熟悉场地。' },
      { nick: '示例·何妈妈', msg: '孩子有点内向，能适应吗', ctx: '你私信她：第一次先上一节一对一，熟悉了再进小班。', history: [['assistant', '第一次先上一节一对一，熟悉了再进小班。'], ['user', '孩子有点内向，能适应吗']], hours: 1.5, unread: true, status: '谈单中', step: 'talking', intent: 'medium', tags: ['适应'], summary: '担心孩子内向不适应', reply: '可以先安排一节一对一，让教练带他熟悉场地和动作，第二次再进小班；孩子有安全感了，适应会快很多。他平时愿意跟陌生小朋友玩吗？' },
      { nick: '示例·陈爸爸', msg: '好的，谢谢，我先和家里商量一下', ctx: '你私信他：这是按孩子年龄排的训练计划，你先看看。', history: [['assistant', '这是按孩子年龄排的训练计划，你先看看。'], ['user', '好的，谢谢，我先和家里商量一下']], hours: 28, unread: false, status: '已成交', step: 'closed', intent: 'high', tags: ['体适能', '已成交'], summary: '已确认训练计划并成交', sold: true, repliedIncoming: '好的，谢谢，我先和家里商量一下', reply: '好的，商量好跟我说，我先把第一次来要带的东西发你。' },
      { nick: '示例·林女士', msg: '你们馆在哪个位置？停车方便吗', ctx: '你私信她：先看场地和教练，再决定要不要体验。', history: [['assistant', '先看场地和教练，再决定要不要体验。'], ['user', '你们馆在哪个位置？停车方便吗']], hours: 96, unread: false, status: '已触达', step: 'touched', intent: 'medium', tags: ['到店'], summary: '问到店位置和停车，尚未回复', await: true, reply: '在洪山区这边，楼下有停车场，周末车位会紧一点，建议提前十分钟到。你大概从哪边过来？我发你一条好走的路线。' },
    ],
    bench: {
      n: 0,
      summary: '这条笔记底下有 3 条评论问的是自家孩子能不能上、几个人一班、附近有没有馆，回过去就能约到体验。',
      hits: [
        { author: '示例·李妈妈', comment: '四岁半适合上体适能吗？会不会太早', why: '评论里问四岁半这个年龄能不能开始练', loc: '湖北武汉', same: true, approach: '先给年龄判断',
          copies: [
            '四岁半可以练，但先练平衡、落地和听指令，不急着上力量。孩子平时爱跑跳吗？我按他的状态说先练哪几项。',
            '四到六岁是动作模式打底的阶段，练平衡、协调、灵敏；这个年纪上力量训练反而是负担，很多馆是不做的。',
            '我们班四岁半的孩子先来一节一对一，看落地和听指令，熟了再进小班。你住武汉哪一片？我把最近的馆和周末时间发你。',
          ],
          labels: ['朋友分享型', '数据分析型', '产品介绍型'] },
        { author: '示例·孙爸爸', comment: '一节课大概几个孩子？', why: '在你的评论底下追问班级人数，在比班型', loc: '湖北', same: true, approach: '给班型',
          copies: [
            '一个班最多六个孩子，按年龄和基础分班；人少一点教练能一个个看动作。你孩子几岁？我看看哪个班还有位置。',
            '同样六十分钟，六个孩和十二个孩的运动密度差一倍——差别主要花在排队等器材的时间上。',
            '我们是一个教练带六个，四到六岁单独一个班。孩子多大、之前上过课没有？我按基础给你安排到哪一档。',
          ],
          labels: ['朋友分享型', '数据分析型', '产品介绍型'] },
        { author: '示例·周女士', comment: '武汉光谷这边有儿童运动馆吗？', why: '评论里同时出现「儿童运动馆」和「武汉」，在找附近的馆', loc: '湖北武汉', same: true, approach: '引导体验',
          copies: [
            '光谷这边选馆先看两点：一个教练带几个孩子、场地够不够跑跳；体验课看孩子愿不愿意再去第二次。你住光谷哪一片？我按距离给你排两家。',
            '场馆好不好，看层高够不够跑跳、地面有没有缓冲，比看装修和礼品实在；教练是不是每个动作都纠正更重要。',
            '我们馆就在光谷，走路十分钟能到。你周末上午还是下午方便？给孩子约一节体验，先看看他的动作和听指令的情况。',
          ],
          labels: ['朋友分享型', '数据分析型', '产品介绍型'] },
      ],
      filler: [
        { author: '示例·何先生', comment: '收藏了，周末带娃去试试', loc: '广东' },
        { author: '示例·琴琴', comment: '看着就累，我家娃一分钟都坚持不住', loc: '湖南' },
        { author: '示例·八零爸', comment: '教练都是体育专业出身的吗', loc: '浙江' },
        { author: '示例·小北', comment: '同城的馆看着场地挺大', loc: '江苏' },
        { author: '示例·桃桃妈', comment: '已转发给爸爸看', loc: '' },
      ],
    },
  },
};

function _demoBizDay(now) {
  return new Date(now || Date.now()).toISOString().slice(0, 10);
}
function _demoBizAgo(now, hours) {
  return Math.round(now - (Number(hours) || 0) * 3600e3);
}
function _demoBizStamp(now, hours) {
  const h = Number(hours) || 0;
  if (h < 0.05) return '刚刚';
  if (h < 1) return Math.max(1, Math.round(h * 60)) + '分钟前';
  if (h < 24) return Math.round(h) + '小时前';
  if (h < 48) return '昨天';
  return Math.round(h / 24) + '天前';
}
function _demoBizHex(seed) {
  return Buffer.from(String(seed)).toString('hex').slice(0, 24).padEnd(24, '0');
}

function _demoBizBuild(d) {
  const key = d.key;
  const B = DEMO_BIZ[d.group === 'tier' ? 'deco' : key];
  const now = Date.now();
  const ago = (h) => _demoBizAgo(now, h);
  const stamp = (h) => _demoBizStamp(now, h);
  const kws = B.keywords.slice();
  const likesText = (n) => (Number(n) >= 10000 ? (Number(n) / 10000).toFixed(1).replace(/\.0$/, '') + '万' : String(n));
  const notes = B.notes.map((n, i) => {
    const noteId = _demoBizHex('xhs-demo-' + key + '-note-' + (i + 1));
    return Object.assign({}, n, { noteId, url: 'https://www.xiaohongshu.com/explore/' + noteId, at: ago(n.hours) });
  });
  const noteOf = (i) => notes[Math.max(0, Math.min(notes.length - 1, Number(i) || 0))];
  const chType = (entry) => (entry === '关注' ? '关注'
    : (entry === '点赞' || entry === '收藏') ? '点赞&收藏'
      : (entry === '关键词命中' || entry === 'AI路由') ? 'AI' : '评论');

  const drainNotes = notes.map((n, i) => ({
    id: 'demo_' + key + '_n' + (i + 1),
    noteId: n.noteId,
    scenario: n.sc,
    url: n.url,
    title: n.title,
    author: n.author,
    signals: {
      likes: n.likes, comments: n.comments, subComments: n.sub, delta: n.delta || 0,
      rank: 0, title: n.title,
      myComment: n.mc
        ? { found: true, checked: true, rank: n.mc.rank || 0, likes: n.mc.likes == null ? null : n.mc.likes, seen: true, excerpt: n.mc.excerpt || '', at: n.at }
        : { found: false, checked: true, rank: 0, likes: null, seen: false, excerpt: '', at: n.at },
    },
    state: 'monitoring',
    addedAt: ago(n.hours + 2),
    lastJudgedAt: n.at,
    dead: false,
  }));

  const searchResults = notes.slice(0, 6).map((n, i) => ({
    noteId: n.noteId,
    url: n.url,
    title: n.title,
    author: n.author,
    likes: likesText(n.likes),
    stats: [likesText(n.likes), likesText(Math.round(n.likes * 0.2)), String(n.comments)],
    scenario: n.sc,
    rawLinkIndex: i,
    searchIndex: i,
    commentCount: n.comments,
  }));

  const wateringLogs = B.logs.map((L, i) => {
    const n = noteOf(L.n);
    return {
      ts: ago(L.hours), noteTitle: n.title, author: L.author,
      comment: L.comment, replyText: L.reply, source: L.source || (i % 2 ? 'single' : 'batch'),
    };
  });

  const leads = B.leads.map((L, i) => {
    const n = L.n != null ? noteOf(L.n) : null;
    const at = ago(L.hours);
    return {
      id: 'demo_' + key + '_l' + (i + 1),
      userId: 'demo_' + key + '_u' + (i + 1),
      nickname: L.nick,
      stage: 'lead',
      status: L.await ? '已触达' : '待触达',
      lead: { signalCount: 1, signals: [{ type: L.entry, text: L.signal || L.comment || '', at }], lastSignalAt: at },
      source: {
        stageEntry: L.entry,
        comment: L.comment || '',
        noteTitle: n ? n.title : '',
        noteUrl: n ? n.url : '',
        signalText: L.signal || L.comment || '',
      },
      channels: [{
        type: chType(L.entry), entry: L.entry, comment: L.comment || '',
        noteTitle: n ? n.title : '', userUrl: '',
        nTime: at, nTimeStr: stamp(L.hours), signalText: L.signal || L.comment || '',
      }],
      profile: { intentLevel: L.intent, tags: L.tags || [], summary: L.summary || '', needs: L.summary || '', dmAngle: '' },
      affinity: { intentLevel: L.intent },
      replySuggest: L.reply || '',
      nTime: at, nTimeStr: stamp(L.hours),
      createdAt: at, updatedAt: at,
      ...(L.keyword ? { keywordHit: L.keyword } : {}),
      ...(L.await ? { awaitingReply: true, dmStatus: 'sent', dmDraft: L.reply || '', lastDmAt: ago(L.hours + 1), direction: 'outbound' } : {}),
    };
  });

  const msgs = B.msgs.map((M, i) => {
    const at = ago(M.hours);
    const history = (M.history || []).map((x) => ({ role: x[0], content: x[1], at: ago(M.hours + 0.5) }));
    return {
      id: 'demo_' + key + '_m' + (i + 1),
      userId: 'demo_' + key + '_c' + (i + 1),
      nickname: M.nick,
      stage: 'prospect',
      inbound: true,
      direction: 'inbound',
      convId: 'demo_' + key + '_conv' + (i + 1),
      unread: !!M.unread,
      lastFrom: 'them',
      lastMsg: M.msg,
      lastConvFp: { msg: M.msg, at },
      status: M.status,
      funnel: { step: M.step, dmCount: M.step === 'touched' ? 1 : 2, lastDmAt: ago(M.hours + 1) },
      profile: { intentLevel: M.intent, tags: M.tags || [], summary: M.summary || '', needs: M.summary || '', dmAngle: '' },
      affinity: { intentLevel: M.intent },
      replySuggest: M.reply || '',
      source: { stageEntry: '消息', signalText: '主动私信你' },
      chatHistory: history,
      nTime: at, nTimeStr: stamp(M.hours),
      createdAt: ago(M.hours + 30), updatedAt: at,
      ...(M.await ? { awaitingReply: true } : {}),
    };
  });

  const conversations = {};
  B.msgs.forEach((M, i) => {
    const uid = msgs[i].userId;
    const pending = !M.sold;
    const hist = [{ role: 'context', content: M.ctx || ('你在对方笔记下的评论：' + (M.msg || '')) }];
    (M.history || []).forEach((x) => hist.push({ role: x[0], content: x[1], at: ago(M.hours + 0.5) }));
    if (M.sold) hist.push({ role: 'assistant', content: M.reply || '好的，收到，我这边给你安排。' });
    conversations[uid] = {
      userName: M.nick,
      history: hist,
      turnCount: Math.max(1, (M.history || []).filter((x) => x[0] === 'user').length),
      needReply: pending,
      pendingIdx: pending ? i * 2 : -1,
      pendingIncoming: pending ? M.msg : '',
      lastRepliedIncoming: pending ? '' : (M.repliedIncoming || ''),
      sold: !!M.sold,
      lastReplyAt: M.sold ? ago(2) : 0,
      stale: false,
    };
  });

  const chatDone = [
    { userId: msgs[2].userId, userName: msgs[2].nickname, at: ago(2.5), status: 'ok', reply: B.msgs[2].reply || '好的，收到', reason: '', incoming: B.msgs[2].msg },
    { userId: 'demo_' + key + '_x1', userName: '示例·已回访顾客A', at: ago(3.4), status: 'ok', reply: '按你说的尺寸算了一下，发你参考。', reason: '', incoming: '尺寸我量好了，你帮我看看' },
    { userId: 'demo_' + key + '_x2', userName: '示例·已回访顾客B', at: ago(4.6), status: 'skip', reply: '', reason: '对方只是随口一问，不像要买', incoming: '哈哈好的' },
  ];
  const replyHistory = chatDone.filter((x) => x.status === 'ok').map((x) => ({
    userId: x.userId, userName: x.userName, at: x.at,
    repliedIncoming: x.incoming, replyText: x.reply,
  }));

  const kwRuns = {};
  kws.forEach((k, i) => {
    kwRuns[k] = {
      latest: ago(0.6 + i * 0.35),
      top: ago(2.4 + i * 0.8),
      local: ago(3.2 + i * 0.9),
      pain: ago(5.4 + i * 1.1),
      rival: i === kws.length - 1 ? ago(7.2) : 0,
    };
  });

  const scanCfg = {
    sources: [],
    keywords: kws.map((k, i) => ({ k, on: true, src: 'ai', batch: '主推', types: i === kws.length - 1 ? { rival: true } : {} })),
    accounts: [
      { k: 'https://www.xiaohongshu.com/user/profile/' + _demoBizHex('demo-' + key + '-acct-1'), name: '示例·同城高赞号', on: true, scenario: 'highv' },
      { k: 'https://www.xiaohongshu.com/user/profile/' + _demoBizHex('demo-' + key + '-acct-2'), name: '示例·同行观察', on: true, scenario: 'rival' },
    ],
    types: { latest: true, top: true, local: true, pain: true, rival: true },
    autoScanMin: 0,
    lastScanAt: ago(0.7),
    lastScanSummary: { foundNew: 6, refreshed: 2, backfilled: 1, missDiscarded: 0, total: notes.length, at: ago(0.7), detail: '', note: '', importedWater: 3 },
    kwRuns,
    batches: ['主推'],
    batchPlan: {},
    typeRun: {
      latest: { mode: 'each' },
      top: { mode: 'interval', hours: 6 },
      local: { mode: 'interval', hours: 6 },
      pain: { mode: 'interval', hours: 6 },
      rival: { mode: 'interval', hours: 12 },
    },
    acctRun: { highv: { mode: 'interval', hours: 12 }, rival: { mode: 'interval', hours: 12 } },
    queueAuto: { enabled: true, days: [0, 1, 2, 3, 4, 5, 6], from: '09:00', to: '18:00' },
    v: 5,
  };

  const doneNotes = notes.slice(0, 5).map((n, i) => ({ id: drainNotes[i].id, t: n.title, s: [3, 5, 2, 4, 3][i] }));
  const drainDone = notes.slice(0, 5).map((n, i) => ({
    k: kws[i % kws.length], label: '', scenario: n.sc,
    at: ago([0.7, 2.2, 3.1, 5.2, 6.4][i]),
    foundN: [6, 4, 3, 2, 5][i], commentN: [3, 5, 2, 4, 3][i],
    note: '跑完', notes: [{ id: drainNotes[i].id, t: n.title, s: [3, 5, 2, 4, 3][i] }],
  }));

  const today = _demoBizDay(now);
  const yesterday = _demoBizDay(now - 864e5);
  const waterHistory = {};
  [0, 2, 4].forEach((idx, i) => {
    const n = notes[idx];
    waterHistory[n.noteId] = { title: n.title, url: n.url, status: 'success', keyword: kws[i], wateredAt: ago(5 + i * 2) };
  });
  const repliedComments = {};
  [0, 2].forEach((idx, i) => {
    const n = notes[idx];
    const L = B.logs[i] || B.logs[0];
    repliedComments[n.url] = [{ author: L.author, comment: L.comment, replyText: L.reply, repliedAt: ago(4 + i * 3) }];
  });

  /* 获客工作台那一屏的样本：打开某一篇 → 扫到这些评论 → 挑出这几个人 → 各配三版话术。
     演示号进工作台就照这份画（画师在 web/lib/demo-ui.js），访客改不动，每天重铺一次。 */
  const BQ = B.bench || { n: 0, summary: '', hits: [], filler: [] };
  const bn = noteOf(BQ.n);
  const benchComments = [];
  const benchProspects = [];
  (BQ.hits || []).forEach((h) => {
    const idx = benchComments.length;
    benchComments.push({ author: h.author, content: h.comment, location: h.loc || '', userLink: '' });
    benchProspects.push({
      index: idx, author: h.author, original_comment: h.comment, interest_reason: h.why,
      approach: h.approach || '回复', location: h.loc || '', same_city: h.same === true,
      suggested_copies: h.copies || [], copy_labels: h.labels || [], best_index: 0, _verified: true, userLink: '',
    });
  });
  (BQ.filler || []).forEach((f) => {
    benchComments.push({ author: f.author, content: f.comment, location: f.loc || '', userLink: '' });
  });
  const demoBench = {
    noteId: bn.noteId, url: bn.url, title: bn.title, author: bn.author, likes: bn.likes,
    sourceLabel: '关键词命中', summary: BQ.summary || '',
    comments: benchComments, prospects: benchProspects,
  };

  return {
    __city: B.city,
    drain_scan_cfg: scanCfg,
    drain_notes: drainNotes,
    drain_queue: {
      v: 1, running: null, carry: [], manual: [], done: drainDone,
      dailyMark: { sinceN: 3, lastAt: ago(2) },
    },
    auto_water_state: {
      phase: 'IDLE', searchState: null, logs: [], error: null,
      searchResults,
    },
    auto_water_config: {
      keywords: kws,
      schedule: { minInterval: 180, maxInterval: 600, dailyMax: 40, perRound: 8, kwIdx: 1, activeHoursStart: 9, activeHoursEnd: 22 },
    },
    auto_water_daily: { [today]: 12, [yesterday]: 18 },
    auto_water_history: waterHistory,
    watering_logs: wateringLogs,
    watered_notes: [notes[0].url, notes[2].url],
    replied_comments: repliedComments,
    opened_notes: [notes[0].url, notes[1].url, notes[2].url],
    prospect_list: leads.concat(msgs),
    chat_follow_state: { conversations, lastSyncAt: ago(0.15) },
    chat_follow_queue: { v: 1, running: null, done: chatDone },
    chat_follow_reply_history: replyHistory,
    prospect_dm_history: [
      { id: 'demo_' + key + '_dm1', sentAt: ago(28), userId: msgs[2].userId, nickname: msgs[2].nickname, text: B.msgs[2].ctx || '', scene: 'dm_first' },
      { id: 'demo_' + key + '_dm2', sentAt: ago(5), userId: msgs[0].userId, nickname: msgs[0].nickname, text: msgs[0].replySuggest, scene: 'chat_follow' },
    ],
    ai_cs_daily: { [today]: { notif_reply: 3 }, [yesterday]: { notif_reply: 5 } },
    demo_bench: demoBench,
  };
}

async function seedDemoBusiness(d) {
  const bag = store.books[d.id];
  if (!bag) return false;
  const today = _demoBizDay();
  if (bag.demo_biz_seed_v === DEMO_BIZ_SEED_V && bag.demo_biz_seed_day === today) return false;
  const data = _demoBizBuild(d);
  const city = data.__city;
  delete data.__city;
  for (const k of Object.keys(data)) bag[k] = data[k];
  bag.config = bag.config || {};
  bag.config.myCity = Object.assign({}, bag.config.myCity || {}, { city });
  bag.demo_biz_seed_v = DEMO_BIZ_SEED_V;
  bag.demo_biz_seed_day = today;
  await persist();
  console.log(`[demo] 演示号「${d.name}」业务数据就位：笔记 ${data.drain_notes.length} 篇 / 线索 ${data.prospect_list.length} 个 / 评论记录 ${data.watering_logs.length} 条（${today}）`);
  return true;
}

async function ensureDemoAccounts() {
  const now = Date.now();
  for (const d of DEMO_ACCOUNTS) {
    let acc = store.accounts[d.id];
    if (!acc) {
      store.accounts[d.id] = {
        id: d.id, name: d.name, phone: '',
        kind: 'demo', demoKey: d.key, demoLabel: d.name, industry: d.industry,
        readonlyFoundation: true,
        createdAt: now, lastAt: now, lastIp: '',
        tier: d.tier, perk: { on: [], off: [] }, trialUntil: 0, trialTier: '全功能',
      };
    } else {
      /* 固定演示号的身份字段每次开机校正；档位只在第一次建号时定（之后老板要改也不拦） */
      acc.kind = 'demo';
      acc.demoKey = d.key;
      acc.demoLabel = d.name;
      acc.name = d.name;
      acc.industry = d.industry;
      acc.readonlyFoundation = true;
      if (!TIERS.includes(acc.tier)) acc.tier = d.tier;
      acc.perk = { on: [], off: [] };
      acc.trialUntil = 0;
    }
  }
  await persist();
  const order = ['demo_deco_full'];
  for (const id of order) {
    const d = DEMO_ACCOUNTS.find((x) => x.id === id);
    if (!d) continue;
    try { await seedDemoBook(d); }
    catch (e) { console.log(`[demo] ⚠ 演示号「${d.name}」铺底子出错：` + e.message); }
    try { await seedDemoBusiness(d); }
    catch (e) { console.log(`[demo] ⚠ 演示号「${d.name}」铺业务数据出错：` + e.message); }
  }
}
await ensureDemoAccounts();

/* 试用期回填（2026-11-01 一次性）：以前注册的号当时没有自动开试用，这里补 30 天。
   只补「非演示 + 还没开过试用 + 档位仍是免费」的号；示例/测试/自测这些内部号跳过，
   已经买了正式档的号也不动（试用对他们没意义）。跑过就记标记，以后不再补。 */
function backfillTrialsOnce() {
  const KEY = 'trial_backfill_30d_at';
  if (store[KEY]) return -1;
  const SKIP = /示例|演示|测试|自测|本地|点验/;
  let n = 0;
  for (const acc of Object.values(store.accounts || {})) {
    if (!acc || acc.kind === 'demo' || acc.noTrial) continue;
    if (Number(acc.trialUntil) > 0) continue;
    if (acc.tier && acc.tier !== '免费') continue;
    if (SKIP.test(String(acc.name || ''))) continue;
    startTrial(acc);
    n++;
    console.log(`[demo] 试用回填：${acc.name} 补 ${TRIAL_DAYS} 天（期内按「${acc.trialTier}」开）`);
  }
  store[KEY] = Date.now();
  return n;
}
const _trialBackfilled = backfillTrialsOnce();
if (_trialBackfilled >= 0) {
  await persist();
  console.log(`[demo] 试用回填完成：补了 ${_trialBackfilled} 个号（各 ${TRIAL_DAYS} 天）`);
}

/* 付费到期日回填（2026-11-02 一次性）：月费口径上线前开的付费号没有到期日，
   统一从今天起算 30 天，给客户宽限、不会一上线就掉功能。演示号不动。跑过就记标记。 */
function backfillPaidPlansOnce() {
  const KEY = 'paid_backfill_30d_at';
  if (store[KEY]) return -1;
  let n = 0;
  for (const acc of Object.values(store.accounts || {})) {
    if (!acc || acc.kind === 'demo') continue;
    if (!TIERS.includes(acc.tier) || acc.tier === '免费') continue;
    if (Number(acc.paidUntil) > 0) continue;
    startPlan(acc);
    n++;
    console.log(`[demo] 付费到期回填：${acc.name}（${acc.tier}）→ ${new Date(acc.paidUntil).toISOString().slice(0, 10)}`);
  }
  store[KEY] = Date.now();
  return n;
}
const _paidBackfilled = backfillPaidPlansOnce();
if (_paidBackfilled >= 0) {
  await persist();
  console.log(`[demo] 付费到期回填完成：补了 ${_paidBackfilled} 个号（各 ${PAID_DAYS} 天）`);
}

/* ── 第一次真实生成前，把演示样例清干净（免得 AI 出的人和样例混在一起）。
 *    v5 起按账号清：只动当前账号那本小账本，别人和模板的样例不动。
 *    失败也不拦人——aiDiagnosisSync 自己会按 signature 对不上就整链重跑；
 *    这里清干净只是为了让"生成中"的进度从零开始、结果里只有他自己那一份。 ── */
async function clearDemoPreset(accountId) {
  const bag = store.books[accountId];
  if (!bg || !bag || !bag.demo_preset) return;
  console.log(`[demo] 账号「${accountId}」第一次真实生成：先清掉建材店演示样例`);
  try { await bg.dispatch({ action: 'clearKnowledgeBase' }); }
  catch (e) { console.log('[demo] ⚠ 清演示知识库出错：' + e.message); }
  try {
    await bg.dispatch({
      action: 'updateConfig',
      data: { persona: null, product: { name: '', coverHook: '', description: '', sellPoints: [], guideText: '' } },
    });
  } catch (e) { console.log('[demo] ⚠ 清演示配置出错：' + e.message); }
  delete bag.note_plan;
  delete bag.demo_preset;
  await persist();
}

/* ── 动作路由：白名单 → 后台副本；白名单外 → 要扩展；没领号 → 要账号。
 *    v5 起先过账号闸门（cookie 会话 → 账号）；出门口换真 Key 前过额度闸门、
 *    换完按账号记账（一个动作烧多笔也只记这一次动作）；存储与 AI 都落在该账号的小账本上。 ── */
async function runAction(name, body, req) {
  /* 「我是哪档 / 能点哪几格」在这一台算：网页界面吃这张档位表，不再吃包里那张
     （包里那张只是执行器从没领到过表时的进门默认）。没登录 / 还没配对号 → 只给共用的那三格。 */
  if (name === 'getEdition') return { ok: true, expired: false, noNetwork: false, remainingDays: null, edition: webEdition(resolveAccount(req)) };
  /* 出图接口不经过后台副本：Key 只在这台服务器上换，后台副本碰不到；服务器没配出图 Key 也照常回“没配” */
  if (name === 'getImageQuota' || name === 'genNoteImage' || name === 'genCharImage') {
    try { return await runImageAction(name, body, req); }
    catch (e) { return { ok: false, error: '[demo] 出图接口出错：' + e.message }; }
  }
  /* 配音接口同一条规矩：豆包凭据只在这台服务器上，后台副本碰不到 */
  if (name === 'ttsVoice' || name === 'voiceQuota') {
    try { return await runVoiceAction(name, body, req); }
    catch (e) { return { ok: false, error: '[demo] 配音接口出错：' + e.message }; }
  }
  /* 看图认内容 / 案例正文也走这台上：小图只过路、不落盘；Key 不进客户浏览器 */
  if (name === 'npVisionStatus' || name === 'npVisionSegments' || name === 'npVisionLabel') {
    try { return await runVisionAction(name, body, req); }
    catch (e) { return { ok: false, error: '[demo] 看图接口出错：' + e.message }; }
  }
  if (name === 'genCaseArticle') {
    try { return await runCaseArticleAction(body, req); }
    catch (e) { return { ok: false, error: '[demo] 案例正文接口出错：' + e.message }; }
  }
  if (name === 'genCaseScript') {
    try { return await runCaseScriptAction(body, req); }
    catch (e) { return { ok: false, error: '[demo] 案例口播接口出错：' + e.message }; }
  }
  if (name === 'genCasePubInfo') {
    try { return await runCasePubInfoAction(body, req); }
    catch (e) { return { ok: false, error: '[demo] 标题话题接口出错：' + e.message }; }
  }
  /* 老案例稿补「视频里念的那句」：不吃 AI 额度，不写库，只算给你看 */
  if (name === 'composeCaseDoor') {
    try { return await composeCaseDoorAction(body, req); }
    catch (e) { return { ok: false, error: '[demo] 到店句拼接出错：' + e.message }; }
  }
  if (!bg) return { ok: false, error: '[demo] 后台副本没起来：' + (bgBootError || '未知原因') };
  if (!WHITELIST.has(name)) {
    console.log(`[demo] 动作「${name}」→ 拦下（这个功能要装了扩展才能用）`);
    return { ok: false, error: '这个功能要装了扩展才能用', demo: 'need-extension' };
  }
  const acc = resolveAccount(req);
  if (!acc) {
    console.log(`[demo] 动作「${name}」→ 拦下（还没领号）`);
    return { ok: false, error: '先领个号（或登录）就能用了', demo: 'need-account' };
  }
  if (acc.kind === 'demo') {
    if (DEMO_LOCKED_ACTIONS.has(name)) {
      console.log(`[demo] 演示号「${acc.name}」动作「${name}」→ 拦下（底子只读）`);
      return demoRoResult();
    }
    if (name === 'updateConfig' && demoConfigTouchesFoundation(body && body.data)) {
      console.log(`[demo] 演示号「${acc.name}」改底子配置 → 拦下（底子只读）`);
      return demoRoResult();
    }
  }
  const ctx = { ip: clientIp(req), accountId: acc.id, action: name, swaps: 0 };
  const t0 = Date.now();
  let result;
  try {
    result = await quotaCtx.run(ctx, async () => {
      /* 真生成要清演示样例（只清这个账号的）；但 .env 没配真 Key、或这个账号的免费额度
         已用完时，这一趟注定失败——样例先留着，别让一次失败的点按把"不填能逛"的底气清没了。 */
      if (name === 'aiDiagnosisSync') {
        if (!readEnv().key) console.log('[demo] 还没配真 AI Key：这次生成会失败，演示样例先留着不动');
        else if (textQuotaInfo(store, acc, quotaUsed(acc.id)).left <= 0 || budgetUsed() >= dailyCap()) console.log('[demo] AI 额度/今日全站总量已到线：这趟不会生成，演示样例先留着不动');
        else await clearDemoPreset(acc.id);
      }
      return bg.dispatch(body);
    });
  } catch (e) { result = { ok: false, error: '[demo] 动作执行出错：' + e.message }; }
  const took = Date.now() - t0;
  if (ctx.swaps > 0) {
    const charge = TEXT_CHARGE_ACTIONS.has(name);
    try { await bumpQuota(acc.id, acc.name, !!(result && result.ok), charge); }
    catch (e) { console.error('[demo] 额度记账失败：', e.message); }
  }
  const mark = result && result.ok ? 'ok' : '失败';
  const charge = TEXT_CHARGE_ACTIONS.has(name);
  const burn = ctx.swaps > 0
    ? (!charge
        ? `（拨了 ${ctx.swaps} 次服务器 Key，这类动作不扣本人额度）`
        : (result && result.ok ? `（拨了 ${ctx.swaps} 次服务器 Key，记 1 次额度）` : `（拨了 ${ctx.swaps} 次服务器 Key，失败没扣本人额度）`))
    : '';
  console.log(`[demo] 动作「${name}」→ ${mark}（${took}ms）${burn}${result && result.error ? '：' + result.error : ''}`);
  return result;
}

/* ── 小工具 ── */
/* v7：静态文本的 gzip 缓存（键＝文件路径|etag；文件没变不重压） */
const gzAssetCache = new Map();
function json(res, code, obj) {
  const body = Buffer.from(JSON.stringify(obj));
  /* v7：大回包（存储整份读等）也压——JSON 文本能省 6~7 成下行 */
  const ae = String((res.req && res.req.headers && res.req.headers['accept-encoding']) || '');
  if (body.length > 1024 && ae.includes('gzip')) {
    const gz = gzipSync(body);
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Encoding': 'gzip', 'Content-Length': gz.length, 'Cache-Control': 'no-store' });
    res.end(gz);
    return;
  }
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on('data', (c) => {
      n += c.length;
      if (n > MAX_BODY) { reject(new Error('请求体太大')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); }
      catch (e) { reject(new Error('JSON 解析失败：' + e.message)); }
    });
    req.on('error', reject);
  });
}
/* 原始字节版（v10 素材托管 /api/blob/put 用；不走 JSON） */
function readRawBody(req) {
  return new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on('data', (c) => {
      n += c.length;
      if (n > MAX_BODY) { reject(new Error('请求体太大')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

/* 老板侧口令闸：配了 DEMO_ADMIN_PASS 就验 x-admin-pass 头；没配只放本机（上云必须在 .env 配）。
   过了返回 true；没过已经写回包，调用方直接 return。 */
function adminGate(req, res) {
  const pass = readEnv().adminPass;
  if (pass) {
    if (String(req.headers['x-admin-pass'] || '') !== pass) { json(res, 403, { ok: false, error: '口令不对' }); return false; }
    return true;
  }
  const ip = clientIp(req);
  const loop = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];
  if (!loop.includes(ip)) { json(res, 403, { ok: false, error: '只开给本机——上云后要在 .env 配 DEMO_ADMIN_PASS' }); return false; }
  return true;
}

/* ── 接口（全部 POST JSON）──
 * 账号四口：/api/auth/signup 领号 {name,phone,password} → {ok, account, quota, serverHasKey}（下发会话 cookie）
 *           /api/auth/login  登录 {phone,password}          → 同上
 *           /api/auth/logout 退出                            → {ok}
 *           /api/auth/me     我是谁（无会话时 account:null） → {ok, account, quota, serverHasKey}
 * 名单页：  /api/admin/accounts  本机直连或带 x-admin-pass 头 → {ok, accounts:[…]}
 * 存储四口（v5 起按会话路由到账号的小账本；没会话回 need-account）：
 * /api/storage/get    {keys: null|string[]}     → {ok, items}
 * /api/storage/set    {items:{k:v}}             → {ok, changes}   改动格式对齐 chrome.storage.onChanged
 * /api/storage/remove {keys: string|string[]}   → {ok, changes}
 * /api/storage/clear  {}                        → {ok, changes}
 * /api/action         {action, data}            → {ok, result}   result＝后台 sendResponse 原样 */
async function handleApi(path, body, req, res) {
  /* 小程序薄接口先过一手：/api/mp/* 全归它（绑定码 / Bearer 登录 / 状态 / 发布 / 获客） */
  if (path.startsWith('/api/mp/')) { if (await mpApi.handle(path, body, req, res)) return; }
  /* v8 执行器通道先过一手：/api/exec/* 全归它；不是它的一律往下走 */
  if (path.startsWith('/api/exec/')) { if (await execCh.handle(path, body, req, res)) return; }
  /* 云端出片五口（POST JSON）：收单 / 查一条 / 查我的 / 撤单 / 环境体检；取成片走 GET /api/film/out/<id> */
  if (path.startsWith('/api/film/')) {
    if (path === '/api/film/probe') {
      const pass = readEnv().adminPass;
      const ok = pass ? String(req.headers['x-admin-pass'] || '') === pass : ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(clientIp(req));
      return json(res, ok ? 200 : 403, ok ? { ok: true, env: filmJobs.api.envProbe() } : { ok: false, error: '口令不对' });
    }
    const a = { '/api/film/submit': filmJobs.api.submit, '/api/film/status': filmJobs.api.status,
      '/api/film/mine': filmJobs.api.listMine, '/api/film/cancel': filmJobs.api.cancel,
      '/api/film/tts': filmJobs.api.tts }[path];
    if (!a) return json(res, 404, { ok: false, error: '没有这个出片接口' });
    try { return await json(res, 200, await a(body, req)); }
    catch (e) { return json(res, 500, { ok: false, error: e.message }); }
  }
  /* 口播工单（POST JSON）：客户四口 建单/查我的/查一条/撤单 ＋ 念稿页取那张条 ＋ 老板侧 列单/接单/交片/退回 ＋ 体检。
     照片、逐段录音、成片是二进制，走 /api/lip/put 那条原始字节口（在下面静态那里拦）。 */
  if (path.startsWith('/api/lip/')) {
    if (path === '/api/lip/probe') {
      if (!adminGate(req, res)) return;
      return json(res, 200, { ok: true, env: lipJobs.api.envProbe() });
    }
    const A = {
      '/api/lip/submit': lipJobs.api.submit, '/api/lip/mine': lipJobs.api.listMine,
      '/api/lip/status': lipJobs.api.status, '/api/lip/cancel': lipJobs.api.cancel,
      '/api/lip/feed': (b, r) => lipJobs.api.feed(b.id, b.t),
      '/api/lip/jobs': lipJobs.api.listJobs, '/api/lip/claim': lipJobs.api.claim,
      '/api/lip/done': lipJobs.api.deliver, '/api/lip/reject': lipJobs.api.reject,
      /* 门面⑤ 那一站的「给这条片加字幕」：排一条云端烧字幕，烧好顶掉旧片；↩ 回上一版走 sub_revert */
      '/api/lip/sub': lipJobs.api.sub, '/api/lip/sub_revert': lipJobs.api.subRevert,
    }[path];
    if (!A) return json(res, 404, { ok: false, error: '没有这个工单接口' });
    try {
      const out = await A(body, req);
      return json(res, out && out.code ? out.code : 200, out);
    }
    catch (e) { return json(res, 500, { ok: false, error: e.message }); }
  }
  /* 随便逛逛：列表与进号（不用密码，固定 8 个公用演示号；不记本人 AI 次数，全站总闸照旧） */
  if (path === '/api/auth/demos') {
    return json(res, 200, { ok: true, demos: demoCatalog() });
  }
  if (path === '/api/auth/demo') {
    const key = String(body.key || '').trim();
    const wantId = String(body.id || '').trim();
    const d = DEMO_BY_KEY[key] || DEMO_ACCOUNTS.find((x) => x.id === wantId);
    if (!d) return json(res, 200, { ok: false, error: '没有这个演示号' });
    let acc = store.accounts[d.id];
    if (!acc || acc.kind !== 'demo') {
      await ensureDemoAccounts();
      acc = store.accounts[d.id];
    }
    if (!acc) return json(res, 200, { ok: false, error: '演示号还没准备好——过一会儿再试' });
    /* 每天第一次进号重铺一次：获客/AI客服的「今天/刚刚」跟着日历走，过期数据看着像坏了 */
    try { await seedDemoBusiness(d); }
    catch (e) { console.log(`[demo] ⚠ 演示号「${d.name}」刷新业务数据出错：` + e.message); }
    acc.lastAt = Date.now();
    acc.lastIp = clientIp(req);
    const token = startSession(acc.id);
    setSession(res, token, req);
    await persist();
    console.log(`[demo] 进演示号：${acc.name}，来自 ${acc.lastIp}`);
    return json(res, 200, { ok: true, account: publicAccount(acc), quota: quotaOf(acc), serverHasKey: !!readEnv().key });
  }
  if (path === '/api/auth/signup') {
    const name = String(body.name || '').trim().slice(0, 24);
    const phone = normPhone(body.phone);
    const password = String(body.password || '');
    if (!name) return json(res, 200, { ok: false, error: '还没填称呼' });
    if (!phone) return json(res, 200, { ok: false, error: '手机号看着不对——填 11 位手机号就行' });
    if (password.length < 6) return json(res, 200, { ok: false, error: '密码至少 6 位' });
    if (Object.values(store.accounts).some((a) => a.phone === phone)) {
      return json(res, 200, { ok: false, error: '这个手机号已经领过号了——直接登录就行' });
    }
    const ip = clientIp(req);
    const room = signupRoom(ip);
    if (!room.ok) {
      console.log(`[demo] 领号拦下：${ip} 今天已领 ${room.used} 个（上限 ${signupMax()}）`);
      return json(res, 200, { ok: false, error: `今天这个网络已经领了 ${room.used} 个号（上限 ${signupMax()} 个）——明天再来，或换台设备/网络` });
    }
    const acc = {
      id: 'acc_' + randomBytes(6).toString('hex'),
      name, phone, pass: hashPass(password),
      createdAt: Date.now(), lastAt: Date.now(), lastIp: ip,
      /* 档位三件套（2026-10-16 收口）：落在哪档 / 小灶加减 / 试用到期。
         2026-11-01 起新号注册即自动开 30 天试用（按全功能），到期落回免费档、不锁号。 */
      tier: '免费', perk: { on: [], off: [] }, trialUntil: 0, trialTier: '全功能',
      /* 配对号＝这个号的身份（2026-11-24 起注册那一刻就发，长期不变）：
         有了码，专属包在下载那一口就能现打出来，客户不用等我们开档。
         能不能真干活不由码管——挂线看档位（exec-channel /api/exec/pair）、派活看 canKind（tier.mjs）。 */
      pairCode: execCh.api.genCode(),
      /* 平台认号（2026-10-23）：挂线时各认一次；空着＝这个平台还用不了 */
      bindings: { xhs: null, douyin: null },
    };
    startTrial(acc);
    store.accounts[acc.id] = acc;
    store.books[acc.id] = deepClone(store.books[BOOK_TEMPLATE] || {}); // 新号自带建材店样例（从模板克隆）
    bumpSignup(ip);
    const token = startSession(acc.id);
    setSession(res, token, req);
    await persist();
    console.log(`[demo] 新号：${name}（尾号${phone.slice(-4)}）来自 ${ip}`);
    return json(res, 200, { ok: true, account: publicAccount(acc), quota: quotaOf(acc), serverHasKey: !!readEnv().key });
  }
  if (path === '/api/auth/login') {
    const ip = clientIp(req);
    if (authGate.blocked(ip)) return json(res, 200, { ok: false, error: '密码试错太多次了——歇 15 分钟再试' });
    const phone = normPhone(body.phone);
    const password = String(body.password || '');
    const acc = Object.values(store.accounts).find((a) => a.phone === phone);
    if (!acc || !verifyPass(password, acc.pass)) {
      authGate.fail(ip);
      return json(res, 200, { ok: false, error: '手机号或密码不对' });
    }
    authGate.ok(ip);
    acc.lastAt = Date.now();
    const token = startSession(acc.id);
    setSession(res, token, req);
    await persist();
    console.log(`[demo] 登录：${acc.name}（尾号${acc.phone.slice(-4)}）`);
    return json(res, 200, { ok: true, account: publicAccount(acc), quota: quotaOf(acc), serverHasKey: !!readEnv().key });
  }
  if (path === '/api/auth/logout') {
    const token = sessionToken(req);
    if (token && store.sessions[token]) { delete store.sessions[token]; await persist(); }
    clearSession(res, req);
    return json(res, 200, { ok: true });
  }
  if (path === '/api/auth/me') {
    const acc = resolveAccount(req);
    return json(res, 200, {
      ok: true,
      account: publicAccount(acc),
      quota: acc ? quotaOf(acc) : null,
      serverHasKey: !!readEnv().key,
    });
  }
  /* 客户本人换号（2026-11-16）：网页上「号不对」那条旁边点「换成这个号」走到这里。
     新号不让客户手填——取执行器最近一次认号读到的那个（bind_state.mismatch.saw），
     所以顺序永远是：先在那台电脑登录新号 → 点「认一下」 → 这里亮按钮 → 点确认。 */
  if (path === '/api/account/switch-binding') {
    const acc = resolveAccount(req);
    if (!acc) return json(res, 200, { ok: false, error: '先登录' });
    const platform = String(body.platform || 'xhs');
    const bs = (acc.bind_state || {})[platform] || {};
    if (bs.status !== 'mismatch' || !bs.saw) {
      return json(res, 200, { ok: false, error: '还没读到你现在登录的号——回执行器面板点「认一下」，读到后这里才让换' });
    }
    const hand = Object.values(store.exec_hands || {}).find((h) => h.accountId === acc.id) || null;
    const r = await execCh.api.switchBinding(acc, platform, bs.saw, hand);
    if (r.ok) await persist();
    return json(res, 200, r);
  }
  if (path === '/api/admin/accounts') {
    if (!adminGate(req, res)) return;
    /* v11：每行带上"这只账号的执行器"状态（老板名单页一眼看谁在线、最近动没动）
       2026-10-15：带上配对号与「包发了没」（发放页两列） */
    const handsByAcc = {};
    for (const h of Object.values(store.exec_hands || {})) handsByAcc[h.accountId] = h;
    /* 各格的「最近一单」：小红书格只看获客/日常浏览，抖音格/视频号格只看发笔记；历史单只读不改 */
    const lastJob = {};
    for (const c of Object.values(store.exec_cmds || {})) {
      if (!c || !c.accountId) continue;
      let ps = [];
      if (c.kind === 'acquire' || c.kind === 'daily_browse') ps = ['xhs'];
      else if (c.kind === 'note_publish') {
        ps = (c.params && Array.isArray(c.params.platforms))
          ? c.params.platforms.map((x) => String((x && x.platform) || x || ''))
          : [String((c.params && c.params.platform) || 'xhs')];
        ps = ps.filter((p) => p === 'douyin' || p === 'channels');
      }
      if (!ps.length) continue;
      const at = c.doneAt || c.sentAt || c.createdAt || 0;
      const bag = lastJob[c.accountId] = lastJob[c.accountId] || {};
      for (const p of ps) if (!bag[p] || at > bag[p].at) bag[p] = { kind: c.kind, at, state: c.state || '', ok: c.ok !== false };
    }
    const env = readEnv();
    const all = Object.values(store.accounts).map((a) => {
      const bag = store.books[a.id] || {};
      const h = handsByAcc[a.id] || null;
      const demo = a.kind === 'demo';
      const iq = imageQuotaInfo(a, env);
      const tq = textQuotaInfo(store, a, quotaUsed(a.id));
      const dq = dhQuotaInfo(store, a);
      const pk = packSummary(store, a.id);
      return {
        id: a.id, name: a.name, phone: a.phone || '', phoneTail: (a.phone || '').slice(-4),
        createdAt: a.createdAt, lastAt: a.lastAt || a.createdAt, lastIp: a.lastIp || '',
        used: demo ? 0 : tq.used, max: demo ? 0 : tq.max,
        tier: a.tier || '免费', hasExec: !!h,
        pairCode: a.pairCode || '', packSentAt: a.packSentAt || 0,
        /* 2026-11-16 店铺：发放页那一列「同一家店」（关联后两边看板合数） */
        shopId: demo ? '' : (a.shopId || ''), shopName: demo ? '' : ((shopOf(a) || {}).name || ''),
        /* 2026-10-23：发号名单分平台看认的号，错号在名单上直接红 */
        bindings: execCh.api.bindingsOf(a),
        bindState: execCh.api.bindStateOf(a),
        /* 2026-11-16：本人换号记录（最近 5 条，名单「更多」里摊开）；11-18 起再给个总次数 */
        switches: demo ? [] : execCh.api.switchesOf(a.id, 5),
        switchCount: demo ? 0 : (execCh.api.switchCountOf ? execCh.api.switchCountOf(a.id) : 0),
        /* 2026-11-26 小程序：微信绑没绑（发放页「更多」里生成一次性绑定码） */
        mpBound: !!(a.mp && a.mp.openid), mpBoundAt: (a.mp && a.mp.boundAt) || 0, mpLabel: (a.mp && a.mp.label) || '',
        /* 2026-10-25：两头各一个暂停开关＋各自主活最近一单（发放页两格） */
        platformPause: execCh.api.platformPauseOf(a),
        jobs: lastJob[a.id] || {},
        kind: demo ? 'demo' : 'real',
        demoKey: demo ? (a.demoKey || '') : '',
        demoLabel: demo ? (a.demoLabel || a.name || '') : '',
        industry: demo ? (a.industry || '') : '',
        /* 2026-10-16 档位收口：名单页要看小灶与试用，顺带回合并后的八格 */
        edition: editionOf(a, store),
        exec: h ? { online: (Date.now() - (h.lastSeen || 0)) < 35000, label: h.label || '', lastSeen: h.lastSeen || 0 } : null,
        hasSample: !!bag.demo_preset, bookKeys: Object.keys(bag).length,
        foundationKey: bag.foundation_key || '',
        /* 2026-10-21：出图额度（试用/正式分开看）+ 老板视角的 ¥ 成本 */
        img: {
          mode: iq.mode, used: iq.used, max: iq.max, left: iq.left, packLeft: iq.packLeft, unlimited: !!iq.unlimited,
          cost: Number((iq.used * env.imgPrice).toFixed(2)),
        },
        /* 2026-10-21：AI 文本与数字人的本月用量＋算力包 */
        ai: {
          text: { used: tq.used, max: tq.max, left: tq.left, monthly: !!tq.monthly },
          dh: { used: dq.used, max: dq.max, left: dq.left, inflight: dq.inflight },
          pack: { count: pk.count, monthCount: pk.monthCount, maxPerMonth: pk.maxPerMonth, left: pk.left, daysLeft: pk.daysLeft, price: pk.price },
        },
      };
    });
    const list = all.filter((a) => a.kind !== 'demo').sort((x, y) => (y.lastAt || 0) - (x.lastAt || 0));
    const demoList = all.filter((a) => a.kind === 'demo')
      .sort((x, y) => DEMO_ACCOUNTS.findIndex((d) => d.id === x.id) - DEMO_ACCOUNTS.findIndex((d) => d.id === y.id));
    const tpl = store.books[BOOK_TEMPLATE] || {};
    const imgUsed = all.reduce((s, a) => s + (a.img ? a.img.used : 0), 0);
    return json(res, 200, {
      ok: true,
      accounts: list,
      demoAccounts: demoList,
      budget: { day: budgetDay(), used: budgetUsed(), cap: dailyCap() },
      image: {
        keyReady: !!env.imgKey, model: env.imgModel, price: env.imgPrice,
        monthCap: env.imgQuotaMonth, trialCap: env.imgQuotaTrial,
        used: imgUsed, cost: Number((imgUsed * env.imgPrice).toFixed(2)),
        dayUsed: (store.image_quota && store.image_quota.day === budgetDay()) ? Number(store.image_quota.used) || 0 : 0,
        dayCap: env.imgDailyCap,
      },
      template: { keys: Object.keys(tpl).length, hasSample: !!tpl.demo_preset },
      tier_table: store.tier_table,
      /* 2026-11-16 已有的店（发放页关联时给人挑，免得同一个店名打成两个） */
      shops: Object.values(store.shops || {})
        .filter((s) => s && s.id && s.name)
        .map((s) => ({ id: s.id, name: s.name, n: Object.values(store.accounts).filter((a) => a && a.shopId === s.id).length }))
        .sort((x, y) => (y.n - x.n) || String(x.name).localeCompare(String(y.name), 'zh')),
      /* 2026-11-16：全站最近换号（名单页顶上一条，扫一眼就知道最近谁动过） */
      recentSwitches: (Array.isArray(store.bind_switches) ? store.bind_switches.slice(-12).reverse() : []),
    });
  }
  /* 老板改档位（发放页「开档位」／A 期脚本：给账号挂上"基础/升级/全功能"；本机直连或带 x-admin-pass） */
  if (path === '/api/admin/set-tier') {
    if (!adminGate(req, res)) return;
    const tier = String(body.tier || '');
    if (!['免费', '基础', '升级', '全功能', '全平台'].includes(tier)) return json(res, 200, { ok: false, error: '档位不认识（免费/基础/升级/全功能/全平台）' });
    const acc = adminAccountOf(body);
    if (!acc) return json(res, 200, { ok: false, error: '没这个号' });
    acc.tier = tier;
    /* 2026-11-02 月费口径：开付费档＝从今天起 30 天（试用剩的作废）；同档位内换档不延长；
       已过期的号再开＝重新从今天算。缩回免费＝收掉到期日。 */
    if (tier === '免费') {
      acc.paidUntil = 0;
    } else {
      acc.trialUntil = 0;
      if (!Number(acc.paidUntil) || Number(acc.paidUntil) <= Date.now()) startPlan(acc);
    }
    /* 配对号不再随档位收放（2026-11-24）：收码会把人家的包连同挂线一起作废，缩回来还得重下包。
       档位掉了要拦的是"这只手继续干活"——直接踢下线；重新开档照旧用同一个码重挂。 */
    if (tier === '免费') {
      if (!acc.pairCode) { acc.pairCode = execCh.api.genCode(); console.log(`[demo] 配对号补发：${acc.name} → ${acc.pairCode}（一直没码的老号）`); }
      const kicked = await execCh.api.kick(acc.id, '档位缩回免费：这只手先下线，开通后用同一个配对号重挂');
      if (kicked) console.log(`[demo] 缩回免费档：${acc.name} 在飞 ${kicked} 单作废`);
    } else if (!acc.pairCode) {
      acc.pairCode = execCh.api.genCode();
      console.log(`[demo] 配对号生成：${acc.name} → ${acc.pairCode}`);
    }
    await persist();
    console.log(`[demo] 改档位：${acc.name} → ${tier}`);
    /* 开档即出包：专属包只认账号 id，这一下有码就能打。打不出来只记一笔，不影响开档。 */
    if (tier !== '免费') {
      const pk = await ensureSeatPackage(acc);
      if (!pk.ok) console.log(`[seat] 开档后没出包（${pk.reason || pk.error}）：${acc.name}`);
    }
    return json(res, 200, { ok: true, account: publicAccount(acc), tier, pairCode: acc.pairCode || '' });
  }
  /* 老板换配对号（发放页「换码」）：旧码当场作废＋把已挂的机器踢下线，客户用新码重挂 */
  if (path === '/api/admin/new-code') {
    if (!adminGate(req, res)) return;
    const acc = adminAccountOf(body);
    if (!acc) return json(res, 200, { ok: false, error: '没这个号' });
    if (execCh.api.rankOf(editionOf(acc, store).label) < 1) return json(res, 200, { ok: false, error: '还是免费档——先开档位再发码' });
    const old = acc.pairCode || '';
    acc.pairCode = execCh.api.genCode();
    const kicked = await execCh.api.kick(acc.id, '作废：老板换了配对号，这台机器要用新码重挂');
    await persist();
    console.log(`[demo] 换配对号：${acc.name} ${old || '(还没码)'} → ${acc.pairCode}${kicked ? `（在飞 ${kicked} 单标作废）` : ''}`);
    /* 包里的配对号跟着换：下次下载拿到的就是新码，不用再手动重打 */
    const pk = await ensureSeatPackage(acc);
    if (!pk.ok) console.log(`[seat] 换码后没重出包（${pk.reason || pk.error}）：${acc.name}`);
    return json(res, 200, { ok: true, accountId: acc.id, old, pairCode: acc.pairCode, kicked });
  }
  /* 老板侧取专属包（2026-11-30）：包从静态口挪走了，发放页要包只能过口令。
     package-check 只回「有没有、多大」（装机消息那句提示要用）；package-get 把 zip 交下来方便转发。 */
  if (path === '/api/admin/package-check' || path === '/api/admin/package-get') {
    if (!adminGate(req, res)) return;
    const acc = adminAccountOf(body);
    if (!acc) return json(res, 200, { ok: false, error: '没这个号' });
    const pk = await ensureSeatPackage(acc);
    if (path === '/api/admin/package-check') {
      return json(res, 200, { ok: !!pk.ok, cached: !!pk.cached, size: pk.size || 0, reason: pk.reason || '', accountId: acc.id });
    }
    if (!pk.ok || !pk.zip) return json(res, 200, { ok: false, error: '包打不出来（' + (pk.reason || pk.error || '未知') + '）' });
    try {
      const buf = await readFile(pk.zip);
      res.writeHead(200, {
        'Content-Type': 'application/zip',
        'Content-Length': buf.length,
        'Content-Disposition': `attachment; filename="${acc.id}.zip"`,
        'Cache-Control': 'no-store',
      });
      res.end(buf);
    } catch (e) { return json(res, 200, { ok: false, error: '包读不出来：' + e.message }); }
    return;
  }
  /* 老板换绑（2026-10-23）：按平台清一格——只清这个平台的号、只踢这台机器；
     另外两家一点不动。客户下次挂线只会把清掉的那一格重新认上。 */
  if (path === '/api/admin/rebind') {
    if (!adminGate(req, res)) return;
    const acc = adminAccountOf(body);
    if (!acc) return json(res, 200, { ok: false, error: '没这个号' });
    const platform = String(body.platform || '');
    if (!execCh.api.bindLabel[platform]) return json(res, 200, { ok: false, error: '只认 xhs / douyin / channels 三个平台' });
    const r = await execCh.api.clearBinding(acc, platform);
    if (!r.ok) return json(res, 200, r);
    await persist();
    const label = execCh.api.bindLabel[platform];
    console.log(`[demo] 换绑${label}：${acc.name} 那一格已清${r.already ? '（本来就没绑）' : ''}${r.kicked ? `，在飞 ${r.kicked} 单标作废` : ''}`);
    return json(res, 200, { ok: true, accountId: acc.id, platform, kicked: r.kicked || 0, bindings: execCh.api.bindingsOf(acc) });
  }
  /* 分平台暂停（2026-10-25）：小红书格＝暂停获客＋日常浏览，抖音格＝暂停发笔记＋抖音获客。
     只挡以后的新单（含定时自动派），在飞的不动；演示号只读。 */
  if (path === '/api/admin/platform-pause') {
    if (!adminGate(req, res)) return;
    const acc = adminAccountOf(body);
    if (!acc) return json(res, 200, { ok: false, error: '没这个号' });
    if (acc.kind === 'demo') return json(res, 200, { ok: false, error: '演示号只逛不真发——不用暂停' });
    const platform = String(body.platform || '');
    const paused = body.paused === undefined ? true : !!body.paused;
    const r = await execCh.api.setPlatformPause(acc, platform, paused, 'admin');
    if (!r.ok) return json(res, 200, r);
    const what = (execCh.api.pauseWhat && execCh.api.pauseWhat[platform]) || '发笔记＋获客';
    console.log(`[demo] ${paused ? '暂停' : '恢复'}：${acc.name} ${(((execCh.api.pauseLabel || execCh.api.bindLabel) || {})[platform]) || platform}${what}`);
    return json(res, 200, { ok: true, accountId: acc.id, platform, paused, platformPause: r.platformPause });
  }
  /* 发放页「包发了没」：手工打勾 / 取消（老板自己的记账，不影响任何功能） */
  if (path === '/api/admin/pack-sent') {
    if (!adminGate(req, res)) return;
    const acc = adminAccountOf(body);
    if (!acc) return json(res, 200, { ok: false, error: '没这个号' });
    /* body 带 sent:true/false 就照它设（复制装机消息＝幂等记「已发」）；不带还是老规矩点一下翻转 */
    acc.packSentAt = typeof body.sent === 'boolean'
      ? (body.sent ? (acc.packSentAt || Date.now()) : 0)
      : (acc.packSentAt ? 0 : Date.now());
    await persist();
    return json(res, 200, { ok: true, packSentAt: acc.packSentAt });
  }
  /* 发放页「算力包」：加一份 / 撤一份（2026-10-21；同一自然月最多 2 份，购买起 30 天） */
  if (path === '/api/admin/pack') {
    if (!adminGate(req, res)) return;
    const acc = adminAccountOf(body);
    if (!acc) return json(res, 200, { ok: false, error: '没这个号' });
    const op = String(body.op || (Number(body.delta) === -1 ? 'remove' : 'add'));
    if (op === 'remove') {
      const r = removePack(store, acc.id);
      if (!r.ok) return json(res, 200, { ok: false, error: r.error });
      await persist();
      console.log(`[demo] 算力包：${acc.name} 撤掉一份（剩 ${r.summary.count} 份）`);
      return json(res, 200, { ok: true, pack: r.summary, ai: dhQuotaInfo(store, acc) });
    }
    const r = grantPack(store, acc.id);
    if (!r.ok) return json(res, 200, { ok: false, error: r.error });
    await persist();
    const tq = textQuotaInfo(store, acc, quotaUsed(acc.id));
    console.log(`[demo] 算力包：${acc.name} +1 份（本月第 ${r.summary.monthCount} 份，${r.summary.days} 天有效）→ 文本剩 ${tq.left} / 图剩 ${imageQuotaInfo(acc).left} / 数字人剩 ${dhQuotaInfo(store, acc).left}`);
    return json(res, 200, { ok: true, pack: r.summary, text: tq, image: imageQuotaInfo(acc), dh: dhQuotaInfo(store, acc) });
  }
  /* ── 2026-10-16 档位收口：三档由这台服务器说了算，改完客户机下一次对账（≤15 秒）跟上 ── */
  /* 小灶：只动这一位——mode 'on' 额外开 / 'off' 额外撤 / 'base' 跟档（不动全局表） */
  if (path === '/api/admin/perk') {
    if (!adminGate(req, res)) return;
    const acc = adminAccountOf(body);
    if (!acc) return json(res, 200, { ok: false, error: '没这个号' });
    const key = String(body.key || '');
    const mode = String(body.mode || 'base');
    if (!KIND_KEYS.includes(key)) return json(res, 200, { ok: false, error: '功能格不认识：' + key });
    normalizeAcc(acc);
    acc.perk.on = acc.perk.on.filter((x) => x !== key);
    acc.perk.off = acc.perk.off.filter((x) => x !== key);
    if (mode === 'on' || mode === 'off') acc.perk[mode].push(key);
    await persist();
    console.log(`[demo] 小灶：${acc.name} ${key} → ${mode}`);
    return json(res, 200, { ok: true, accountId: acc.id, perk: acc.perk, edition: editionOf(acc, store) });
  }
  /* 试用：给这一位开 N 天试用期（期内整张表按「试用档」取），days=0 关掉＝立刻落回他本来的档 */
  if (path === '/api/admin/trial') {
    if (!adminGate(req, res)) return;
    const acc = adminAccountOf(body);
    if (!acc) return json(res, 200, { ok: false, error: '没这个号' });
    normalizeAcc(acc);
    const days = Math.max(0, Math.min(365, Number(body.days) || 0));
    if (TIERS.includes(String(body.trialTier))) acc.trialTier = String(body.trialTier);
    acc.trialUntil = days > 0 ? Date.now() + days * 86400000 : 0;
    /* 试用期按试用档开，带执行器的档位就该和「开档」同待遇：发码＋出包。
       不然试用客户在工作台点下载拿不到包（2026-11-16 齐美生活踩过）。关试用不收码，别把已装的机器踢下线。 */
    const trialEd = editionOf(acc, store);
    const trialNeedExec = days > 0 && execCh.api.rankOf(trialEd.label) >= 1;
    if (trialNeedExec && !acc.pairCode) {
      acc.pairCode = execCh.api.genCode();
      console.log(`[demo] 试用发码：${acc.name} → ${acc.pairCode}`);
    }
    await persist();
    console.log(`[demo] 试用：${acc.name} ${days > 0 ? days + ' 天（按「' + acc.trialTier + '」开）' : '关掉（落回「' + acc.tier + '」）'}`);
    if (trialNeedExec) {
      const pk = await ensureSeatPackage(acc);
      if (!pk.ok) console.log(`[seat] 开试用后没出包（${pk.reason || pk.error}）：${acc.name}`);
    }
    return json(res, 200, { ok: true, accountId: acc.id, trialUntil: acc.trialUntil, trialTier: acc.trialTier, pairCode: acc.pairCode || '', edition: editionOf(acc, store) });
  }
  /* 月费续费（2026-11-02）：在现有到期日上顺延 30 天；已过期则从今天算 */
  if (path === '/api/admin/renew') {
    if (!adminGate(req, res)) return;
    const acc = adminAccountOf(body);
    if (!acc) return json(res, 200, { ok: false, error: '没这个号' });
    normalizeAcc(acc);
    if (!TIERS.includes(acc.tier) || acc.tier === '免费') return json(res, 200, { ok: false, error: '还是免费档——先开档位再续' });
    const days = Math.max(1, Math.min(365, Number(body.days) || PAID_DAYS));
    renewPlan(acc, days);
    await persist();
    console.log(`[demo] 续费：${acc.name} +${days} 天 → ${new Date(acc.paidUntil).toISOString().slice(0, 10)}`);
    return json(res, 200, { ok: true, accountId: acc.id, paidUntil: acc.paidUntil, days, edition: editionOf(acc, store) });
  }
  /* 改到期日（老板手填日期；传 0 ＝ 清掉到期日、这个号不再按月） */
  if (path === '/api/admin/plan-date') {
    if (!adminGate(req, res)) return;
    const acc = adminAccountOf(body);
    if (!acc) return json(res, 200, { ok: false, error: '没这个号' });
    normalizeAcc(acc);
    const raw = body.until;
    let until = 0;
    if (raw === 0 || raw === '0' || raw === '') until = 0;
    else if (/^\d{4}-\d{2}-\d{2}$/.test(String(raw))) until = new Date(String(raw) + 'T23:59:59').getTime();
    else until = Number(raw) || 0;
    if (until && !Number.isFinite(until)) return json(res, 200, { ok: false, error: '日期看不懂（填 2026-12-02 这种）' });
    acc.paidUntil = until;
    await persist();
    console.log(`[demo] 改到期日：${acc.name} → ${until ? new Date(until).toISOString().slice(0, 10) : '不过期'}`);
    return json(res, 200, { ok: true, accountId: acc.id, paidUntil: acc.paidUntil, edition: editionOf(acc, store) });
  }
  /* 按行业铺底子（2026-11-04）：后台点一下，把写好的底子整份灌给一个真号。
     真号的账本是从账号模板克隆来的、带建材店样例标记——第一次真跑 aiDiagnosisSync 会连底子一起清掉，
     所以铺完当场把样例标记摘掉（清的动作只认 demo_preset，摘了就不会再动这套底子）。 */
  if (path === '/api/admin/foundations') {
    if (!adminGate(req, res)) return;
    return json(res, 200, { ok: true, foundations: foundationCatalog() });
  }
  if (path === '/api/admin/seed-foundation') {
    if (!adminGate(req, res)) return;
    const acc = adminAccountOf(body);
    if (!acc) return json(res, 200, { ok: false, error: '没这个号' });
    if (acc.kind === 'demo') return json(res, 200, { ok: false, error: '演示号的底子开机自己铺，不用手铺' });
    if (!bg) return json(res, 200, { ok: false, error: '后台副本没起来——稍后再试' });
    const key = String((body && body.key) || '').trim();
    if (!INDUSTRY_FOUNDATIONS[key]) return json(res, 200, { ok: false, error: '没有这套底子：' + (key || '（没选）') });
    try {
      const r = await seedFoundationToAccount(acc, key);
      console.log(`[demo] 铺底子：「${acc.name}」← ${key}（卖点 ${r.sells} / 知识库 ${r.kb} / 排产 ${r.plan}）`);
      return json(res, 200, { ok: true, accountId: acc.id, key, ...r });
    } catch (e) {
      return json(res, 200, { ok: false, error: e.message });
    }
  }
  /* 档位表：不带 table＝读一眼；带 table＝改（只认已知档 × 已知格，改完全体跟着变，不用重打包） */
  if (path === '/api/admin/tier-table') {
    if (!adminGate(req, res)) return;
    if (!body || !body.table) return json(res, 200, { ok: true, table: store.tier_table });
    const r = setTierTable(store, body.table);
    await persist();
    console.log(`[demo] 改档位表：${Object.keys(body.table).join('/')}${r.errors.length ? '（跳过 ' + r.errors.length + ' 项不认的）' : ''}`);
    return json(res, 200, { ok: true, table: r.table, errors: r.errors });
  }
  /* 2026-11-16 店铺：把两个号关联成「同一家店」——只影响看板，账号本身各管各的（各自档位/各自执行器） */
  if (path === '/api/admin/shop-join') {
    if (!adminGate(req, res)) return;
    const acc = adminAccountOf(body);
    if (!acc) return json(res, 200, { ok: false, error: '没这个号' });
    if (acc.kind === 'demo') return json(res, 200, { ok: false, error: '演示号不进店铺' });
    const raw = String((body && body.shopName) || '').trim();
    if (!raw) return json(res, 200, { ok: false, error: '店名还没填' });
    const name = raw.slice(0, 40);
    /* 先按店号找（发放页点已有的店就是用店号），没给店号就按店名找，都找不到才新建 */
    const wantId = String((body && body.shopId) || '').trim();
    let shop = wantId ? (store.shops || {})[wantId] : null;
    if (!shop) {
      shop = Object.values(store.shops || {}).find((s) => s && s.name === name) || null;
    }
    if (!shop) {
      const id = 'shop_' + randomBytes(6).toString('hex');
      shop = { id, name, createdAt: Date.now() };
      store.shops = store.shops || {};
      store.shops[id] = shop;
    }
    acc.shopId = shop.id;
    await persist();
    const n = Object.values(store.accounts).filter((a) => a && a.shopId === shop.id).length;
    console.log(`[demo] 店铺关联：「${acc.name}」→ ${shop.name}（现在 ${n} 个号）`);
    return json(res, 200, { ok: true, accountId: acc.id, shop: { id: shop.id, name: shop.name }, members: n });
  }
  if (path === '/api/admin/shop-leave') {
    if (!adminGate(req, res)) return;
    const acc = adminAccountOf(body);
    if (!acc) return json(res, 200, { ok: false, error: '没这个号' });
    const old = (store.shops || {})[acc.shopId || ''] || null;
    delete acc.shopId;
    /* 店里没人了就跟着撤掉，别在关联弹窗里留一堆空店名 */
    if (old) {
      const left = Object.values(store.accounts).filter((a) => a && a.shopId === old.id).length;
      if (!left) delete store.shops[old.id];
    }
    await persist();
    console.log(`[demo] 店铺解除：「${acc.name}」${old ? '← ' + old.name : ''}`);
    return json(res, 200, { ok: true, accountId: acc.id, shop: null });
  }
  /* 看板取数口：客户端打开「数据看板」调这一口，四个数按「同一家店」合起来算 */
  if (path === '/api/shop/dash') {
    const a = resolveAccount(req);
    if (!a) return json(res, 200, { ok: false, error: '先登录', demo: 'need-account' });
    return json(res, 200, shopDashFor(a));
  }

  /* ── 存储四口 + 动作口：v5 起按会话路由到账号的小账本（没领号 → need-account，页面据此请人领号）── */
  const acc = resolveAccount(req);
  if (!acc) {
    /* 没登录也得能问「我是哪档」——网页界面照这张表锁格（没号就按免费那行，别整页都开着） */
    if (path === '/api/action' && String(body.action || '') === 'getEdition') {
      return json(res, 200, { ok: true, result: await runAction('getEdition', body, req) });
    }
    const dead = { ok: false, error: '先领个号（或登录）就能用了', demo: 'need-account' };
    /* 动作口与其他动作回包同形（{ok:true,result} 包一层）；存储口按老形状直接回。 */
    if (path === '/api/action') return json(res, 200, { ok: true, result: dead });
    return json(res, 200, dead);
  }
  const bag = bookBagFor(acc.id);
  /* 代加解密口：给非安全上下文的页面用（局域网/公网 http 打开时页面自己算不了）。
     明文原样回、算不动报错——页面侧按「读空 / 保存失败」各自兜底。 */
  if (path === '/api/crypt/encrypt') {
    const plain = String(body.plain == null ? '' : body.plain);
    const key = await cbDeriveKey(await cbSaltFor(bag));
    const iv = webcrypto.getRandomValues(new Uint8Array(12));
    const ct = await webcrypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain));
    const inner = JSON.stringify({ f: CB_FMT, v: 1, i: Buffer.from(iv).toString('base64'), d: Buffer.from(ct).toString('base64') });
    return json(res, 200, { ok: true, result: CB_PREFIX + Buffer.from(inner, 'utf8').toString('base64') });
  }
  if (path === '/api/crypt/decrypt') {
    const blob = String(body.blob == null ? '' : body.blob);
    if (blob.indexOf(CB_PREFIX) !== 0) return json(res, 200, { ok: true, result: blob });   // 存量明文原样回
    try {
      const inner = JSON.parse(Buffer.from(blob.slice(CB_PREFIX.length), 'base64').toString('utf8'));
      if (!inner || inner.f !== CB_FMT || !inner.i || !inner.d) throw new Error('密文格式不认识');
      const key = await cbDeriveKey(await cbSaltFor(bag));
      const pt = await webcrypto.subtle.decrypt({ name: 'AES-GCM', iv: Buffer.from(inner.i, 'base64') }, key, Buffer.from(inner.d, 'base64'));
      return json(res, 200, { ok: true, result: new TextDecoder().decode(pt) });
    } catch (e) {
      return json(res, 200, { ok: false, error: '解不开：' + e.message });   // 与页面口径一致：解不开按空处理
    }
  }
  if (path === '/api/storage/get') {
    const items = {};
    const keys = body.keys;
    if (keys == null) { for (const k of Object.keys(bag)) items[k] = JSON.parse(JSON.stringify(bag[k])); }
    else { for (const k of keys) if (k in bag) items[k] = JSON.parse(JSON.stringify(bag[k])); }
    return json(res, 200, { ok: true, items });
  }
  if (path === '/api/storage/set') {
    const items = body.items || {};
    if (acc.kind === 'demo') {
      const hit = demoStorageBlocked(items, bag);
      if (hit) {
        console.log(`[demo] 演示号「${acc.name}」直接写底子「${hit}」→ 拦下（底子只读）`);
        return json(res, 200, demoRoResult());
      }
    }
    const changes = {};
    for (const k of Object.keys(items)) {
      /* v7：入账前把大图搬去 blobs（账本里只留 /api/blob/<id> 链接）；回包不带旧值——省一趟整份下行 */
      const val = blobsOut(items[k], k, acc.id);
      changes[k] = { newValue: JSON.parse(JSON.stringify(val)) };
      bag[k] = JSON.parse(JSON.stringify(val));
    }
    await persist();
    return json(res, 200, { ok: true, changes });
  }
  if (path === '/api/storage/remove') {
    const keys = typeof body.keys === 'string' ? [body.keys] : (body.keys || []);
    if (acc.kind === 'demo') {
      const hit = keys.find((k) => DEMO_LOCKED_STORAGE.has(k) || k.indexOf('tenant_data__') === 0 || k === 'config');
      if (hit) {
        console.log(`[demo] 演示号「${acc.name}」删底子「${hit}」→ 拦下（底子只读）`);
        return json(res, 200, demoRoResult());
      }
    }
    const changes = {};
    for (const k of keys) if (k in bag) { changes[k] = {}; delete bag[k]; }
    await persist();
    return json(res, 200, { ok: true, changes });
  }
  if (path === '/api/storage/clear') {
    if (acc.kind === 'demo') {
      console.log(`[demo] 演示号「${acc.name}」整本清空 → 拦下（底子只读）`);
      return json(res, 200, demoRoResult());
    }
    const changes = {};
    for (const k of Object.keys(bag)) changes[k] = {};
    for (const k of Object.keys(bag)) delete bag[k];   // 逐键删：账本对象引用不能换（后台垫片抱着它）
    await persist();
    return json(res, 200, { ok: true, changes });
  }
  if (path === '/api/action') {
    const name = String(body.action || '(无 action)');
    const result = await runAction(name, body, req);
    return json(res, 200, { ok: true, result });
  }
  return json(res, 404, { ok: false, error: '没有这个接口：' + path });
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const path = decodeURIComponent(url.pathname);
    /* 云端出片取回口：GET /api/film/out/<任务号>?t=<取回口令>——整条 MP4 原样交出去（附件下载）。
       认的是任务上那枚一次性口令，客户机举着它就能取，不必带会话；文件不在就直接说人话。 */
    if (path.startsWith('/api/film/out/')) return void filmJobs.api.handleOut(req, res, url);
    /* 口播工单三口（2026-10-19）：POST /api/lip/put?job=&part=photo|seg|out&i=&mime=&t= 原始字节交料；
       GET /api/lip/out/<单号>?t= 客户机取成片（一取就转「已送回」）；GET /api/lip/file/<单号>?p=photo|track|seg:i|out 看/下载单上那一样。
       认的是单上那枚口令——手机上开念稿页不必登录也能交录音。 */
    if (path === '/api/lip/put') {
      if (req.method !== 'POST') return json(res, 405, { ok: false, error: '只收 POST' });
      try { const out = await lipJobs.api.putFile({}, req, url); return json(res, out && out.code ? out.code : 200, out); }
      catch (e) { return json(res, 500, { ok: false, error: e.message }); }
    }
    if (path.startsWith('/api/lip/out/')) return void lipJobs.api.handleOut(req, res, url);
    if (path.startsWith('/api/lip/file/')) return void lipJobs.api.handleFile(req, res, url);
    /* 专属包口（2026-11-30）：GET/HEAD /api/pkg —— 只认当前会话自己那个号，URL 里不带账号 id。
       以前是静态直链 /download/customers/<账号id>.zip：知道 id 就能不登录把别人的包下走，
       而包里的 prefill.json 带着那个号的配对号（拿到就能冒充它的执行器接单）。
       包会随换码/母版更新而变，所以一口 no-store，别让浏览器留一份旧码的包。 */
    if (path === '/api/pkg') {
      const acc = resolveAccount(req);
      if (!acc) { res.writeHead(401, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('401 先登录你的号'); return; }
      const pk = await ensureSeatPackage(acc);
      if (!pk.ok || !pk.zip) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('这个号的专属包还没打出来（配对号没发或母版不在），跟运营说一声'); return;
      }
      try {
        const buf = await readFile(pk.zip);
        res.writeHead(200, {
          'Content-Type': 'application/zip',
          'Content-Length': buf.length,
          'Content-Disposition': `attachment; filename="${acc.id}.zip"`,
          'Cache-Control': 'no-store',
        });
        if (req.method !== 'HEAD') res.end(buf); else res.end();
      } catch (e) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('包读不出来：' + e.message);
      }
      return;
    }
    /* v7 大图口：GET /api/blob/<24位id>——账本里的大图原样取回（同源带 cookie，<img src> 直接用）。
       强缓存：同一 id 内容永不变，浏览器一周内不再问。
       注：/api/blob/put 也以 /api/blob/ 开头——必须放行到下面的托管口，别被这条 24 位 id 分支吞掉。 */
    if (path.startsWith('/api/blob/') && path !== '/api/blob/put') {
      const id = path.slice('/api/blob/'.length);
      if (!resolveAccount(req)) { res.writeHead(401, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('401'); return; }
      const meta = (BLOB_ID_RE.test(id) && store.blobs) ? store.blobs[id] : null;
      if (!meta) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('404'); return; }
      try {
        const buf = await readFile(join(BLOB_DIR, id));
        res.writeHead(200, {
          'Content-Type': meta.m || 'application/octet-stream',
          'Content-Length': buf.length,
          'Cache-Control': 'private, max-age=604800, immutable',
        });
        res.end(buf);
      } catch { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('404'); }
      return;
    }
    /* v13 素材跨设备中转口：/api/case/*——服务器只寄存，取完一条删一条，7 天没取自动清。
       发件：parcel/open → item/open → item/chunk×N → item/finish → parcel/seal
       收件：inbox 看清单 → GET item 取一条 → item/taken（对方确认已存进本机仓）删这条 */
    if (path.startsWith('/api/case/')) {
      const accC = resolveAccount(req);
      if (!accC) return json(res, 401, { ok: false, error: '先登录' });
      const sub = path.slice('/api/case/'.length);

      if (sub === 'item' && req.method === 'GET') {
        const pid = String(url.searchParams.get('pid') || '');
        const idx = Number(url.searchParams.get('idx') || 0) || 0;
        const p = relayRead(pid);
        if (!p || p.acc !== accC.id) return json(res, 404, { ok: false, error: '这个包裹没了（可能已经取完）' });
        const it = (p.items || []).find((x) => Number(x.idx) === idx);
        if (!it) return json(res, 404, { ok: false, error: '这条不在包裹里了' });
        const f = relayPath(pid, idx);
        let st; try { st = statSync(f); } catch { return json(res, 404, { ok: false, error: '这条文件不在了' }); }
        res.writeHead(200, {
          'Content-Type': it.mime || 'application/octet-stream',
          'Content-Length': st.size,
          'Cache-Control': 'no-store',
          'X-Case-Sha': it.sha || '',
          'X-Case-Key': encodeURIComponent(it.key || ''),
          'X-Case-Name': encodeURIComponent(it.name || ''),
        });
        const s = createReadStream(f);
        s.on('error', () => { try { res.destroy(); } catch (_) {} });
        s.pipe(res);
        return;
      }

      if (req.method !== 'POST') return json(res, 405, { ok: false, error: '只收 POST' });

      if (sub === 'space') {
        return json(res, 200, { ok: true, free: await caseDiskFree(), used: relayUsedBytes(), cap: RELAY_MAX_TOTAL });
      }

      if (sub === 'parcel/open') {
        const id = randomBytes(9).toString('hex');
        const p = {
          id, acc: accC.id, at: Date.now(),
          label: String(url.searchParams.get('label') || '').slice(0, 40),
          sealed: false, items: [],
        };
        relaySave(p);
        return json(res, 200, { ok: true, pid: id });
      }

      if (sub === 'parcel/seal' || sub === 'parcel/cancel') {
        const p = relayRead(String(url.searchParams.get('pid') || ''));
        if (!p || p.acc !== accC.id) return json(res, 200, { ok: false, error: '这个包裹没了' });
        if (sub === 'parcel/cancel') { relayDrop(p); return json(res, 200, { ok: true }); }
        p.sealed = true; p.at = Date.now(); relaySave(p);
        return json(res, 200, { ok: true, count: (p.items || []).length });
      }

      if (sub === 'item/open') {
        const p = relayRead(String(url.searchParams.get('pid') || ''));
        if (!p || p.acc !== accC.id) return json(res, 200, { ok: false, error: '这个包裹没了，重开一次发送' });
        const size = Number(url.searchParams.get('size') || 0) || 0;
        if (!(size > 0)) return json(res, 200, { ok: false, error: '不知道这条多大，先别传' });
        if (size > RELAY_MAX_FILE) return json(res, 200, { ok: false, error: '单条超过 ' + Math.round(RELAY_MAX_FILE / 1048576) + 'MB，跳过这条' });
        if (relayUsedBytes() + size > RELAY_MAX_TOTAL) {
          return json(res, 200, { ok: false, error: '临时区满了（上限 ' + Math.round(RELAY_MAX_TOTAL / 1073741824) + 'G），等那边取走一些再传' });
        }
        const free = await caseDiskFree();
        if (free >= 0 && free < size + 256 * 1024 * 1024) {
          return json(res, 200, { ok: false, error: '服务器盘不够了（剩 ' + Math.round(free / 1048576) + 'MB）', free });
        }
        const key = String(url.searchParams.get('key') || '').slice(0, 200);
        const old = (p.items || []).find((x) => x.key === key);
        const idx = old ? Number(old.idx) : (p.items || []).reduce((m, x) => Math.max(m, Number(x.idx) || 0), -1) + 1;
        const up = randomBytes(9).toString('hex');
        const part = relayPath(p.id, idx) + '.part';
        try { mkdirSync(join(RELAY_DIR, p.id), { recursive: true }); writeFileSync(part, Buffer.alloc(0)); }
        catch (e) { return json(res, 500, { ok: false, error: '开不了临时文件：' + e.message }); }
        caseUps.set(up, {
          pid: p.id, acc: accC.id, idx, path: part, key,
          name: String(url.searchParams.get('name') || '').slice(0, 120),
          mime: String(url.searchParams.get('mime') || '').slice(0, 60),
          size, written: 0, at: Date.now(),
        });
        return json(res, 200, { ok: true, up, idx });
      }

      if (sub === 'item/chunk') {
        const rec = caseUps.get(String(url.searchParams.get('up') || ''));
        if (!rec) return json(res, 200, { ok: false, error: '这条上传没了（服务器重启过？）重开一次' });
        if (rec.acc !== accC.id) return json(res, 403, { ok: false, error: '不是你的包裹' });
        const off = Number(url.searchParams.get('off') || 0) || 0;
        if (off !== rec.written) return json(res, 200, { ok: false, error: '块位置对不上（服务器在 ' + rec.written + '）' });
        let buf;
        try { buf = await readRawBody(req); } catch (e) { return json(res, 400, { ok: false, error: e.message }); }
        if (buf.length > RELAY_MAX_CHUNK) return json(res, 200, { ok: false, error: '这一块太大' });
        if (rec.written + buf.length > rec.size) return json(res, 200, { ok: false, error: '传超了这条的大小' });
        try { appendFileSync(rec.path, buf); } catch (e) { return json(res, 500, { ok: false, error: '写不进：' + e.message }); }
        rec.written += buf.length; rec.at = Date.now();
        return json(res, 200, { ok: true, written: rec.written });
      }

      if (sub === 'item/finish') {
        const up = String(url.searchParams.get('up') || '');
        const rec = caseUps.get(up);
        if (!rec) return json(res, 200, { ok: false, error: '这条上传没了，重传一次' });
        if (rec.acc !== accC.id) return json(res, 403, { ok: false, error: '不是你的包裹' });
        if (rec.written !== rec.size) return json(res, 200, { ok: false, error: '还差 ' + (rec.size - rec.written) + ' 字节没传完' });
        let sha = '';
        try { sha = await hashFileAsync(rec.path); }
        catch (e) { return json(res, 500, { ok: false, error: '算不了内容指纹：' + e.message }); }
        const p = relayRead(rec.pid);
        if (!p || p.acc !== accC.id) { try { unlinkSync(rec.path); } catch (_) {}; caseUps.delete(up); return json(res, 200, { ok: false, error: '这个包裹没了（发件那头取消了？）' }); }
        try { renameSync(rec.path, relayPath(rec.pid, rec.idx)); }
        catch (e) { return json(res, 500, { ok: false, error: '收尾失败：' + e.message }); }
        caseUps.delete(up);
        const item = { idx: rec.idx, key: rec.key, name: rec.name, mime: rec.mime, size: rec.size, sha, at: Date.now() };
        const i = (p.items || []).findIndex((x) => x.key === rec.key);
        if (i >= 0) p.items[i] = item; else p.items.push(item);
        relaySave(p);
        return json(res, 200, { ok: true, idx: rec.idx, sha, count: p.items.length });
      }

      if (sub === 'item/abort') {
        const up = String(url.searchParams.get('up') || '');
        const rec = caseUps.get(up);
        if (rec && rec.acc === accC.id) { try { unlinkSync(rec.path); } catch (_) {} caseUps.delete(up); }
        return json(res, 200, { ok: true });
      }

      if (sub === 'inbox') {
        const list = relayAll()
          .filter((p) => p.acc === accC.id && (p.items || []).length)
          .map((p) => ({
            pid: p.id, at: p.at, label: p.label || '', sealed: !!p.sealed,
            items: (p.items || []).map((x) => ({ idx: x.idx, key: x.key, name: x.name || '', mime: x.mime || '', size: x.size, at: x.at })),
          }))
          .sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0));
        return json(res, 200, { ok: true, parcels: list, used: relayUsedBytes(), free: await caseDiskFree() });
      }

      if (sub === 'item/taken') {
        const pid = String(url.searchParams.get('pid') || '');
        const idx = Number(url.searchParams.get('idx') || 0) || 0;
        const p = relayRead(pid);
        if (!p || p.acc !== accC.id) return json(res, 200, { ok: true, left: 0, gone: true });
        const it = (p.items || []).find((x) => Number(x.idx) === idx);
        if (!it) return json(res, 200, { ok: true, left: (p.items || []).length, gone: true });
        const sha = String(url.searchParams.get('sha') || '');
        if (it.sha && sha && sha !== it.sha) return json(res, 200, { ok: false, error: '内容对不上，这条先留着' });
        try { unlinkSync(relayPath(pid, idx)); } catch (_) {}
        p.items = (p.items || []).filter((x) => Number(x.idx) !== idx);
        if (!p.items.length) relayDrop(p); else relaySave(p);
        return json(res, 200, { ok: true, left: p.items.length });
      }

      return json(res, 404, { ok: false, error: '没有这个口：' + sub });
    }
    /* v10 素材托管口：POST /api/blob/put?name=&mime=——网页交的发笔记素材原样大件存进 data/blobs/。
       账本里只落 {id,name,mime,size} 索引（np_srv_files）；执行器排期到点靠 id 从 /api/exec/blob 取原件。 */
    if (path === '/api/blob/put') {
      if (req.method !== 'POST') return json(res, 405, { ok: false, error: '只收 POST' });
      const acc0 = resolveAccount(req);
      if (!acc0) return json(res, 401, { ok: false, error: '先登录' });
      const name = String(url.searchParams.get('name') || '').slice(0, 80);
      const mime = String(url.searchParams.get('mime') || '').slice(0, 60);
      let buf;
      try { buf = await readRawBody(req); }
      catch (e) { return json(res, 400, { ok: false, error: e.message }); }
      const id = putBlobBuf(buf, mime, name, acc0.id);
      if (!id) return json(res, 200, { ok: false, error: '空的素材没存' });
      return json(res, 200, { ok: true, id, size: buf.length });
    }
    if (path.startsWith('/api/')) {
      if (req.method !== 'POST') return json(res, 405, { ok: false, error: '动作接口只收 POST' });
      let body = {};
      try { body = await readBody(req); }
      catch (e) { return json(res, 400, { ok: false, error: e.message }); }
      try { return await handleApi(path, body, req, res); }
      catch (e) { return json(res, 500, { ok: false, error: e.message }); }
    }
    /* 静态：web/ 端出来（/ ＝ 起始问卷〔2026-10-14 正式版：欢迎页撤下，进门直落〕；/setup ＝ 装执行器页；popup.html 是完整工作台界面；/admin 是名单页） */
    let p = path;
    if (p === '/') p = '/start.html';
    if (p === '/setup' || p === '/setup/') p = '/setup.html';
    if (p === '/guide' || p === '/guide/') p = '/guide.html';
    if (p === '/admin' || p === '/admin/') p = '/admin.html';
    /* 口播工单两页（2026-10-19）：/lip-read 客户一段段念（手机也开这个）；/lip-jobs 老板工单台 */
    if (p === '/lip-read' || p === '/lip-read/') p = '/lip-record.html';
    if (p === '/lip-jobs' || p === '/lip-jobs/') p = '/lip-admin.html';
    /* 专属包不再挂静态口（2026-11-30）：老地址 /download/customers/<id>.zip 已随落盘挪走，
       取包一律走上面的 /api/pkg（认会话）或 /api/admin/package-get（认口令）。 */
    const fp = normalize(join(ROOT, p));
    if (!fp.startsWith(normalize(ROOT))) { res.writeHead(403); res.end('403'); return; }
    const st = await stat(fp);
    const mime = MIME[extname(fp).toLowerCase()] || 'application/octet-stream';
    /* 工作台首帧按档位预藏：同一份 popup.html 因账号档位不同而内容不同 → ETag 带上档位签名，
       换档后浏览器不会拿旧档的 304 空壳（gzip 缓存也按这个 etag 分开存）。 */
    const isPopup = p === '/popup.html';
    const popEd = isPopup ? webEdition(resolveAccount(req)) : null;
    const bootCls = isPopup ? popupBootClasses(popEd) : [];
    const bootSig = bootCls.join('.');
    /* v7：静态开 ETag——工作台反复打开不再整份重下（文件没变就回 304 空壳） */
    const etag = '"' + st.size.toString(16) + '-' + Math.floor(st.mtimeMs).toString(16) + (bootSig ? '-' + bootSig : '') + '"';
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, { 'ETag': etag, 'Cache-Control': 'no-cache' });
      res.end();
      return;
    }
    let buf = await readFile(fp);
    if (isPopup) {
      const tag = popupBootTag(bootCls);
      if (tag) buf = Buffer.from(buf.toString('utf8').replace('<head>', '<head>' + tag), 'utf8');
    }
    const head = { 'Content-Type': mime, 'Cache-Control': 'no-cache', 'ETag': etag, 'Content-Length': buf.length };
    /* v7：文本类开压缩（popup.js 1.5MB → gzip ~473KB／brotli ~372KB）；压过的按 etag 缓存，别每次压。
       浏览器多数都收 brotli（比 gzip 再少 2 成，跨境那趟就是这段路最贵），收不到的仍走 gzip。 */
    const ae = String(req.headers['accept-encoding'] || '');
    const compressible = buf.length > 1024 && /text|javascript|json|svg|xml/i.test(mime);
    if (compressible && ae.includes('br')) {
      const ck = fp + '|br|' + etag;
      let br = gzAssetCache.get(ck);
      if (!br) {
        if (gzAssetCache.size > 80) gzAssetCache.clear();
        br = await new Promise((res2) => brotliCompress(buf, { params: { [zc.BROTLI_PARAM_QUALITY]: 9 } }, (e2, out) => res2(e2 ? null : out)));
        if (br) gzAssetCache.set(ck, br);
      }
      if (br) {
        head['Content-Encoding'] = 'br';
        head['Vary'] = 'Accept-Encoding';
        head['Content-Length'] = br.length;
        res.writeHead(200, head);
        res.end(br);
        return;
      }
    }
    if (compressible && ae.includes('gzip')) {
      const ck = fp + '|gz|' + etag;
      let gz = gzAssetCache.get(ck);
      if (!gz) {
        if (gzAssetCache.size > 80) gzAssetCache.clear();
        gz = gzipSync(buf);
        gzAssetCache.set(ck, gz);
      }
      head['Content-Encoding'] = 'gzip';
      head['Vary'] = 'Accept-Encoding';
      head['Content-Length'] = gz.length;
      res.writeHead(200, head);
      res.end(gz);
      return;
    }
    res.writeHead(200, head);
    res.end(buf);
  } catch (e) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 ' + req.url);
  }
}).listen(PORT, () => {
  const FK = filmJobs.api.knobs();
  const LK = lipJobs.api.knobs();
  console.log(`[demo] v11 已就位：web/（进门直落起始页 / 装执行器页 /setup / 新手引导页 /guide）＋ 账号体系（一个手机号一个号）＋分账本（新号自带建材店样例）＋后台副本（${bg ? '已上岗' : '没起来'}）＋执行器通道（配对号挂线/下单/回执/熔断/解绑——服务器只递纸条，碰平台的活在客户浏览器里）＋发放页（开档位发码/换码踢机/停这一趟）＋排期到点自动下单（发布队列/队列每周自动跑/日常浏览每天自动跑；静默期与熔断不派单）＋免费额度／AI 额度（付费每月 150 次文本 / 150 张图 / 2 条数字人；免费 ${quotaMax()} 次文本 / 10 张一次性；算力包 30 元 +150/+30/+2）＋每日全站总闸（${dailyCap()} 次）＋大图外置/gzip/ETag ＋ D 期（多账号隔离/换机解绑重挂/试错闸/下单防连点）＋云端出片（先来后到排队·一次跑 ${FK.conc} 条·一人一天 ${FK.daily} 条·一条最多 ${FK.maxSecs} 秒/${FK.maxScenes} 幕·片子留 ${FK.keepDays} 天）＋口播工单（客户交料·老板人工出片·${LK.dailyCap} 单/天·承诺${lipJobs.api.dueLabel()}好·料与片留 ${LK.keepDays} 天） → http://127.0.0.1:${PORT}/`);
  execSched.start();
  filmJobs.start();
  lipJobs.start();
});
