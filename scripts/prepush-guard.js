/**
 * prepush-guard.js — 推公网前的「别把别人的功能盖掉」闸
 *
 * 为什么有它：这库同时有两条会话/两份工作副本在写同名文件，推公网是整件覆盖——
 *   2026-11-28 就从本机推了一份「没有材料包」的 web/popup.js，把线上那份带 npPackSlots* 整套功能的盖掉了 25 分钟。
 *   纯看 md5／行数差不报警（本来就该有差异），这里改看「定义」：现网某文件里定义过的函数／常量／DOM id／CSS 类，
 *   本机这份一个字都没提到 —— 那就不是改动，是把人家的东西弄丢了，拦下。
 *
 * 用法（项目根目录）：
 *   node scripts/prepush-guard.js web/popup.js server/dev-server.mjs      # 推之前跑，非 0  exit 就是拦下
 *   node scripts/prepush-guard.js tmp/popup-merged-1128.js=web/popup.js   # 拿本机另一份文件当「要推的那份」
 *   node scripts/prepush-guard.js web/popup.js --mark                     # 推成之后跑：核对现网==本机并记对码
 *   FORCE=1 node scripts/prepush-guard.js ...                             # 确认是有意删功能，只报警不拦
 *   换机器：--host root@1.2.3.4 --app /opt/xhs-demo（或 PUSH_HOST / PUSH_APP 环境变量）
 *
 * 对码账本 .deploy-baseline.json（本机状态，不入库）：记着「上次从本机推上去的那份码」。
 *   现网码 ≠ 账本码 ⇒ 这文件被别人推过／线上动过，先对齐再推。
 */
'use strict';

const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const BASELINE = path.join(ROOT, '.deploy-baseline.json');

/* ── 「定义」抽取：只看这一文件里立起来的名字 ── */
const DEF_PATTERNS = [
  /\bfunction\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/g,
  /\b(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=/g,
  /\bid="([A-Za-z][A-Za-z0-9_-]{2,})"/g,
  /\.([a-z][a-z0-9]*(?:-[a-z0-9]+){1,})\s*\{/g,
  /^\s*([A-Za-z_$][A-Za-z0-9_$]*)\s*[:(]\s*(?:function|\()/gm,
  /* 数据实体也算「东西」：导出对象下的一级底子键、条目 id/key —— 2026-11-28 现网多出的 jiufang 底子就是靠这两条才拦住 */
  /^\s{2}([a-z][a-z0-9_]{2,})\s*:\s*\{/gm,
  /\b(?:id|key)\s*:\s*'([a-z][a-z0-9_-]{3,})'/g,
];
function defsOf(text) {
  const out = new Set();
  for (const re of DEF_PATTERNS) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text))) out.add(m[1]);
  }
  return out;
}
/** 现网定义了、本机一个字没提的名字＝本机把这东西丢了（调用它的那行也算「提到」，所以真丢的才是丢） */
function lostDefs(remoteText, localText) {
  const lost = [];
  for (const name of defsOf(remoteText)) {
    if (!localText.includes(name)) lost.push(name);
  }
  return lost.sort();
}
/** 只在本机有、现网没有的行数（给个「这次改了多少」的量感，不参与拦截） */
function onlyLineCount(aText, bText) {
  const key = (t) => {
    const m = new Map();
    for (const raw of t.split('\n')) {
      const k = raw.replace(/\r$/, '').trim();
      if (k) m.set(k, (m.get(k) || 0) + 1);
    }
    return m;
  };
  const a = key(aText), b = key(bText);
  let n = 0;
  for (const [k, v] of a) n += Math.max(0, v - (b.get(k) || 0));
  return n;
}

const md5Of = (buf) => crypto.createHash('md5').update(buf).digest('hex');
const short = (h) => String(h).slice(0, 8);

function readBaseline() {
  try { return JSON.parse(fs.readFileSync(BASELINE, 'utf8')); } catch (_) { return {}; }
}
function writeBaseline(o) {
  fs.writeFileSync(BASELINE, JSON.stringify(o, null, 2) + '\n', 'utf8');
}
function sshRun(host, cmd) {
  return cp.execSync(`ssh ${host} ${JSON.stringify(cmd)}`, { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }).toString('utf8');
}
function remoteMd5(host, p) {
  try {
    const out = sshRun(host, `md5sum ${p} 2>/dev/null || echo MISSING`).trim();
    return out === 'MISSING' ? null : out.split(/\s+/)[0];
  } catch (_) { return null; }
}
function remoteText(host, p) {
  return cp.execSync(`ssh ${host} ${JSON.stringify(`cat ${p} 2>/dev/null`)}`, { maxBuffer: 1 << 28, encoding: 'buffer' }).toString('utf8');
}

function parseArgs(argv) {
  const files = [];
  const opts = { host: process.env.PUSH_HOST || 'root@8.138.233.252', app: process.env.PUSH_APP || '/opt/xhs-demo', mark: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--mark') opts.mark = true;
    else if (a === '--host') opts.host = argv[++i];
    else if (a === '--app') opts.app = argv[++i];
    else if (a === '-h' || a === '--help') opts.help = true;
    else files.push(a);
  }
  return { files, opts };
}

function main() {
  const { files, opts } = parseArgs(process.argv.slice(2));
  if (opts.help || !files.length) {
    console.log('用法：node scripts/prepush-guard.js <现网相对路径>[=<本机文件>] ... [--mark] [--host root@IP] [--app /opt/xhs-demo]');
    process.exit(files.length ? 0 : 1);
  }
  const FORCE = process.env.FORCE === '1';
  const base = readBaseline();
  let blocked = 0, marked = 0, unknown = 0;

  console.log(`\n推公网前的对码闸 · ${opts.host}:${opts.app}`);
  for (const spec of files) {
    const [rel, localOverride] = spec.split('=');
    const localP = path.resolve(ROOT, localOverride || rel);
    const remoteP = rel.startsWith('/') ? rel : path.posix.join(opts.app, rel.split(path.sep).join('/'));
    if (!fs.existsSync(localP)) { console.log(`  ✗ ${rel}：本机找不到 ${localOverride || rel}`); blocked++; continue; }
    const lT = fs.readFileSync(localP, 'utf8');
    const lM = md5Of(Buffer.from(lT, 'utf8'));
    const rM = remoteMd5(opts.host, remoteP);
    const rec = base[rel] && base[rel].md5;

    if (!rM) {
      unknown++;
      console.log(`  ? ${rel}：现网没有 ${remoteP}（本机 ${short(lM)} · ${(lT.length / 1024).toFixed(0)}KB）`);
      console.log(`      要真是新铺一件就照常推；若不是，先看参数写反没有——语法是 现网路径=本机文件。`);
      if (!/^(web|server)\//.test(rel.split(path.sep).join('/'))) console.log(`      另：这路径不在 web/ 或 server/ 下，服务器一般不直接服务它。`);
      if (opts.mark) { base[rel] = { md5: lM, at: new Date().toISOString() }; marked++; }
      continue;
    }

    if (!rM) { console.log(`  ○ ${rel}：现网还没有这文件（首次铺），本机 ${short(lM)} · ${(lT.length / 1024).toFixed(0)}KB`); if (opts.mark) { base[rel] = { md5: lM, at: new Date().toISOString() }; marked++; } continue; }

    if (opts.mark) {
      if (rM === lM) { base[rel] = { md5: rM, at: new Date().toISOString() }; marked++; console.log(`  ✔ ${rel}：现网==本机 ${short(rM)}，已记账`); }
      else console.log(`  ⚠ ${rel}：现网 ${short(rM)} ≠ 本机 ${short(lM)}——没推上去，不记账`);
      continue;
    }

    if (rM === lM) { console.log(`  = ${rel}：本机与现网同码 ${short(rM)}（这件不用推）`); continue; }

    const rT = remoteText(opts.host, remoteP);
    const lost = lostDefs(rT, lT);
    const mine = onlyLineCount(lT, rT);
    const churn = onlyLineCount(rT, lT);
    const driftNote = rec && rec !== rM ? ` 〔账本记的是 ${short(rec)}——现网这文件被别人推过/线上动过〕` : (rec ? '' : ' 〔没账本，第一次比〕');
    const head = `  ${rel}：现网 ${short(rM)}（${(rT.length / 1024).toFixed(0)}KB）· 本机 ${short(lM)}（${(lT.length / 1024).toFixed(0)}KB）· 本机改/增 ${mine} 行、现网独有 ${churn} 行${driftNote}`;

    if (!lost.length) { console.log(head + '\n     ✔ 现网定义的名字本机都还在——可以推'); continue; }
    blocked++;
    console.log(head + `\n     ⛔ 现网有 ${lost.length} 个定义在本机不存在（推上去=把这些功能弄没）：`);
    console.log('        ' + lost.slice(0, 16).join('、') + (lost.length > 16 ? ` … 另 ${lost.length - 16} 个` : ''));
    console.log('        收法：以现网那份为底把你这两处重贴一遍（scp 下来改完再推），或确认是有意删除就 FORCE=1 强推');
  }

  if (opts.mark) {
    if (marked) { writeBaseline(base); console.log(`\n账本已更新 ${marked} 件 → .deploy-baseline.json`); }
    process.exit(0);
  }
  if (blocked) {
    if (FORCE) { console.log(`\n⚠ ${blocked} 件有「盖掉现网功能」的嫌疑${unknown ? `，另有 ${unknown} 件现网还没有` : ''}，FORCE=1 放行——请自己确认没吞别人的活。`); process.exit(0); }
    console.log(`\n❌ 拦下 ${blocked} 件。别整件推——先把现网那份里你缺的东西并回本机（或换底重贴改动）。\n`);
    process.exit(1);
  }
  console.log(`\n✅ 全过：本机这份没少现网的定义，可以推。${unknown ? `（其中 ${unknown} 件现网还没有，属新铺）` : ''}\n`);
}

if (require.main === module) main();
module.exports = { defsOf, lostDefs, onlyLineCount };
