/* 88 三刀的本机实弹验（不碰公网、不打真 AI）
 * 起一台只吃 tmp/mp88-verify/ 账本、AI 指到死端口的 dev-server，用一只「个人文本额度已经用满」的 88 号跑：
 *   ① 出稿不该再被个人文本额度卡住（代码里那条闸还在，别的号照旧卡）；
 *   ② 看图流水与后台上限旋钮写在根上，重启不丢、也不会被搬进账号模板。
 * 用法：node scripts/dev/_verify_mp88_live.mjs */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const DATA = join(ROOT, 'tmp', 'mp88-verify');
const PORT = Number(process.env.VERIFY_PORT || 8899);
const BASE = 'http://127.0.0.1:' + PORT;
const ADMIN = 'localtest-only';
const DAY = 86400000;

rmSync(DATA, { recursive: true, force: true });
mkdirSync(DATA, { recursive: true });
const now = Date.now();
writeFileSync(join(DATA, 'store.json'), JSON.stringify({
  accounts: {
    v88: {
      id: 'v88', name: '八八自测号', phone: '19900000001', kind: 'user', noTrial: true,
      tier: '免费', perk: { on: [], off: [] }, trialUntil: 0, paidUntil: 0, trialTier: '',
      createdAt: now, mp: { openid: 'o-v88', boundAt: now },
      mp88: { until: now + 365 * DAY, month: new Date(now).toISOString().slice(0, 7), used: 0, grantedAt: now },
    },
  },
  sessions: {},
  books: { __template__: {} },
  /* 把这只号的个人文本次数预置成「用满了」：免费档每月 50 次 */
  demo_quota: { used: { v88: { count: 50 } } },
  mp_bind_codes: {}, mp_bind_fails: {},
  mp88_vision: { day: '2000-01-01', used: 999 },
}, null, 2));

function boot() {
  const p = spawn(process.execPath, [join(ROOT, 'server', 'dev-server.mjs')], {
    cwd: ROOT,
    env: Object.assign({}, process.env, {
      PORT: String(PORT),
      DEMO_DATA_DIR: DATA,
      DEMO_ADMIN_PASS: ADMIN,
      DEMO_AI_BASE: 'http://127.0.0.1:1/v1',   // 死端口：一次真模型都不打
      DEMO_AI_KEY: 'zzz',
    }),
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const logs = [];
  const pipe = (s) => s.on('data', (d) => { logs.push(String(d)); });
  pipe(p.stdout); pipe(p.stderr);
  return { p, logs };
}

async function waitUp(ms = 12000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    try {
      const r = await fetch(BASE + '/api/mp/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      if (r.status) return true;
    } catch (_) {}
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('服务器没起来');
}
const post = async (path, body, opts) => {
  const headers = { 'content-type': 'application/json' };
  if (opts && opts.token) headers.authorization = 'Bearer ' + opts.token;
  if (opts && opts.admin) headers['x-admin-pass'] = ADMIN;
  const r = await fetch(BASE + path, { method: 'POST', headers, body: JSON.stringify(body || {}) });
  let j = null;
  try { j = await r.json(); } catch (_) {}
  return { status: r.status, j };
};

let n = 0, bad = 0;
const ok = (cond, label, extra) => {
  n++;
  if (cond) console.log('  ✓ ' + label);
  else { bad++; console.log('  ✗ ' + label + (extra !== undefined ? ' → ' + JSON.stringify(extra) : '')); }
};

const segs = [{ cat: 'work', catName: '现场', name: '上课', desc: '孩子自己走完平衡木', secs: 5 }];let srv = boot();
try {
  await waitUp();
  console.log('1) 起来的这台只吃 tmp/mp88-verify 这本账');
  const lg = await post('/api/mp/login', { openid: 'o-v88' });
  ok(lg.j && lg.j.ok && lg.j.token, '绑定过的 openid 直接拿到凭据', lg.j && lg.j.error);
  const token = (lg.j && lg.j.token) || '';
  ok(lg.j && lg.j.account && lg.j.account.tone === 'hot' && lg.j.account.toneSrc === '88 版', '这只号是 88 通道那条', lg.j && lg.j.account);

  const home = await post('/api/mp/home', {}, { token });
  const tq = home.j && home.j.quota && home.j.quota.text;
  ok(tq && tq.used >= tq.max, '先把前提摆实：这只号个人文本额度确实见底了', tq);

  console.log('2) 刀一：88 号出稿不再被个人文本额度卡');
  const ctrl = await post('/api/action', { action: 'genCaseArticle', data: { segments: segs, colName: '对照' } }, { token });
  ok(ctrl.j && ctrl.j.result && ctrl.j.result.code === 'quota', '先拿没改的那条写手做对照：同一个号确实被个人文本额度卡住', ctrl.j);
  const direct = await post('/api/action', { action: 'genCaseScript', data: { segments: segs, colName: '直试' } }, { token });
  ok(direct.j && direct.j.result && direct.j.result.code !== 'quota', '改过的这条写手：同一个号不再回「额度用完」', direct.j && direct.j.result);
  const d = await post('/api/mp/draft', { segs, colName: '验三刀' }, { token });
  ok(d.j && d.j.code !== 'quota', '报的不再是「额度用完」这句', d.j && { code: d.j.code, error: d.j.error });
  ok(d.j && /http|ECONNREFUSED|连接|没写出来|失败/.test(String((d.j && d.j.error) || '')) || (d.j && d.j.ok),
    '卡点已经挪到真正打模型那一步（这台机器的 AI 口被我指到死端口，所以只可能报连不上）', d.j && d.j.error);
  ok(d.j && d.j.ok !== true && d.j.quota && d.j.quota.used === 0, '这一篇没成，8 篇那本账也立刻退回了', d.j && d.j.quota);

  console.log('3) 刀二：看图流水与上限旋钮');
  const show = await post('/api/mp/admin/mp88', { accountId: 'v88', act: 'show' }, { admin: true });
  ok(show.j && show.j.ok && show.j.vision && show.j.vision.cap === 200, 'show 里带回今天那本看图流水（默认一天 200 条）', show.j && show.j.vision);
  ok(show.j.vision.used === 0, '跨天了，昨天那 999 条自己清零', show.j.vision);
  const cap = await post('/api/mp/admin/mp88', { act: 'vision-cap', n: 7 }, { admin: true });
  ok(cap.j && cap.j.ok && cap.j.vision.cap === 7, '旋钮能把每日上限改成 7', cap.j && cap.j.vision);
  const bad1 = await post('/api/mp/admin/mp88', { act: 'vision-cap', n: -5 }, { admin: true });
  ok(bad1.j && bad1.j.ok === false, '乱填（-5）挡回去', bad1.j && bad1.j.error);
  const noadm = await post('/api/mp/admin/mp88', { act: 'show', accountId: 'v88' }, {});
  ok(noadm.status === 403 || (noadm.j && noadm.j.ok === false), '没有后台口令进不去', noadm.status);

  console.log('4) 重启一次：这本账还在根上，没被搬进账号模板');
  srv.p.kill();
  await new Promise((r) => setTimeout(r, 600));
  const storeFile = join(DATA, 'store.json');
  const raw = JSON.parse(readOrEmpty(storeFile));
  ok(raw.mp88_vision && raw.mp88_vision.cap === 7, '落盘的账本里 cap=7 还在根上', raw.mp88_vision);
  ok(!(raw.books && raw.books.__template__ && raw.books.__template__.mp88_vision), '账号模板里没混进这本看图账');
  srv = boot();
  await waitUp();
  const show2 = await post('/api/mp/admin/mp88', { accountId: 'v88', act: 'show' }, { admin: true });
  ok(show2.j && show2.j.vision && show2.j.vision.cap === 7, '重启后旋钮仍是 7（不用改代码）', show2.j && show2.j.vision);
  const d2 = await post('/api/mp/draft', { segs }, { token: ((await post('/api/mp/login', { openid: 'o-v88' })).j || {}).token });
  ok(d2.j && d2.j.code !== 'quota', '重启后 88 号出稿照样不吃个人文本额度那句', d2.j && { code: d2.j.code, error: d2.j.error });
} finally {
  srv.p.kill();
}
function readOrEmpty(p) {
  try { return readFileSync(p, 'utf8'); } catch (_) { return '{}'; }
}
console.log(bad ? '\n✗ ' + bad + '/' + n + ' 项不过' : '\n✅ ' + n + ' 项全过（本机隔离账本，没打真模型）');
process.exit(bad ? 1 : 0);
