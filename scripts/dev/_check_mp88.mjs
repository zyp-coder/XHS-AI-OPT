/** _check_mp88.mjs — 88 版身份与配额自检（node scripts/dev/_check_mp88.mjs）
 *  盯五件事：判据只一处、88 不进对外价目表、限量与跨月对、失败能退、看图那本流水单记且能封顶。 */
import { readFileSync } from 'node:fs';
import {
  MP88, normalize88, is88, grant88, revoke88, toneOf, quota88, takeDraft, giveDraftBack, describe88,
  is88Lane, visionState, visionDayText,
} from '../../server/mp88.mjs';
import { TIERS, TIER_PRICE, DEFAULT_TABLE, editionOf } from '../../server/tier.mjs';
import { createMpApi, MP_JOB_MAX_FRAMES } from '../../server/mp-api.mjs';

const DAY = 86400000;
let n = 0, bad = 0;
const ok = (cond, label, extra) => {
  n++;
  if (cond) console.log(`  ✓ ${label}`);
  else { bad++; console.log(`  ✗ ${label}${extra !== undefined ? ' → ' + JSON.stringify(extra) : ''}`); }
};
const freeAcc = (id) => ({ id, tier: '免费', perk: { on: [], off: [] }, trialUntil: 0, paidUntil: 0, trialTier: '全功能' });

console.log('1) 88 不能混进对外价目表');
ok(!TIERS.includes('88') && !('88' in TIER_PRICE) && !('88' in DEFAULT_TABLE), 'TIERS / 价目 / 默认表里都没有 88', { TIERS });

console.log('2) 三种账号的口径判定');
const now = Date.now();
const none = freeAcc('a-none');
const p88 = freeAcc('a-88'); grant88(p88, null, now);
const paid = { id: 'a-paid', tier: '基础', perk: { on: [], off: [] }, trialUntil: 0, paidUntil: now + 30 * DAY, trialTier: '全功能' };
const trial = { ...freeAcc('a-trial'), trialUntil: now + 12 * DAY };
ok(toneOf(none, DEFAULT_TABLE, now).tone === 'plain', '什么号都不是 → 通用裸写', toneOf(none, DEFAULT_TABLE, now));
ok(toneOf(p88, DEFAULT_TABLE, now).tone === 'hot' && toneOf(p88, DEFAULT_TABLE, now).src === '88 版', '88 身份 → 客满来口径，来源标 88 版');
ok(toneOf(paid, DEFAULT_TABLE, now).main === true, '主系统付费号 → 算主系统，不占 88 的账');
ok(toneOf(trial, DEFAULT_TABLE, now).main === true, '试用中的号也算主系统号（他本来就是客满来的客户）');
ok(toneOf({ ...freeAcc('a-exp'), paidUntil: now - DAY }, DEFAULT_TABLE, now).tone === 'plain', '付费到期落回免费 → 掉回裸写（不给他留口径）');

console.log('3) 88 版限量与跨月');
ok(MP88.draftsPerMonth === 8 && MP88.days === 365, `默认参数：${MP88.price} 元 / ${MP88.days} 天 / 每月 ${MP88.draftsPerMonth} 篇`);
const q = freeAcc('a-quota'); grant88(q, null, now);
let allow = 0, denied = null;
for (let i = 0; i < 10; i++) {
  const r = takeDraft(q, DEFAULT_TABLE, now);
  if (r.ok) allow++; else denied = r;
}
ok(allow === MP88.draftsPerMonth, '第 9 篇才拦，前 8 篇放行', { allow });
ok(denied && denied.code === 'quota' && /下月.*自动恢复/.test(denied.error), '拦下时给的是「下月自动恢复」这句', denied && denied.error);
const nextMonth = new Date(now + 32 * DAY);
ok(quota88(q, nextMonth).left === MP88.draftsPerMonth, '跨到下一月自动清零', quota88(q, nextMonth));
ok(takeDraft(q, DEFAULT_TABLE, nextMonth).ok === true, '下月第一篇能出');
const usedAfter = quota88(q, nextMonth).used;
giveDraftBack(q, nextMonth);
ok(quota88(q, nextMonth).used === usedAfter - 1, '出稿失败能退一笔', { usedAfter, now: quota88(q, nextMonth).used });

console.log('4) 主系统号不受这限量');
const m = { ...freeAcc('a-main'), tier: '全功能', paidUntil: now + 30 * DAY };
let cnt = 0;
for (let i = 0; i < 20; i++) { if (takeDraft(m, DEFAULT_TABLE, now).ok) cnt++; }
ok(cnt === 20, '主系统号连出 20 篇都不拦', { cnt });
ok(quota88(m, now).used === 0, '而且不记在 88 那本账上', quota88(m, now));

console.log('5) 开通 / 关掉头');
const g = freeAcc('a-grant');
ok(is88(g, now) === false, '没开过的号 is88 = false');
grant88(g, null, now);
ok(is88(g, now + 364 * DAY) === true && toneOf(g, DEFAULT_TABLE, now).tone === 'hot', '开一年：第 364 天还在');
ok(is88(g, now + 366 * DAY) === false, '第 366 天掉回未开通');
revoke88(g);
ok(is88(g, now) === false && toneOf(g, DEFAULT_TABLE, now).tone === 'plain', '关掉头立刻掉回裸写（号还在、数据不动）');
normalize88({ id: 'x', mp88: { until: 'abc', used: null } });
ok(true, '脏账本（until 是字符串 / used 是 null）不会炸');

console.log('6) 界面那一行字');
ok(describe88(none, DEFAULT_TABLE, now).tag === '未开通', '未开通 → 说清现在给的是样例');
ok(/还能出 \d+ 篇/.test(describe88(p88, DEFAULT_TABLE, now).text), '88 版 → 报剩余天数和剩余篇数', describe88(p88, DEFAULT_TABLE, now).text);
ok(/主系统/.test(describe88(paid, DEFAULT_TABLE, now).text), '主系统号 → 说明条数走主系统那本账');

console.log('7) 接口那层（mp-api）真的接上了');
const store = { accounts: {}, sessions: {}, tier_table: JSON.parse(JSON.stringify(DEFAULT_TABLE)) };
let out = null;
const put = (id, acc) => { acc.id = id; acc.mp = { openid: 'o-' + id }; store.accounts[id] = acc; return acc; };
const api = createMpApi({
  store,
  persist: async () => {},
  json: (_res, _code, obj) => { out = obj; },
  resolveAccount: (req) => store.accounts[req && req.acc] || null,
  startSession: (id) => { store.sessions.tk = { accountId: id, expiresAt: Date.now() + 1e6 }; return 'tk'; },
  webEdition: (acc) => editionOf(acc, store),
  quotaOf: () => ({}),
  bookBagFor: () => ({}),
  adminGate: () => true,
  adminAccountOf: (b) => store.accounts[b && b.accountId] || null,
  clientIp: () => '127.0.0.1',
  execCh: { api: {}, handle: () => {} },
  runAction: async () => ({ ok: false, error: '这一段不该碰写手' }),
});
const c88 = put('c88', freeAcc('c88'));
await api.handle('/api/mp/admin/mp88', { accountId: 'c88', act: 'show' }, {}, {});
ok(out && out.ok && out.tone.tone === 'plain' && out.mp88.tag === '未开通', 'show：没开通时如实报未开通', out);
await api.handle('/api/mp/admin/mp88', { accountId: 'c88', act: 'grant' }, {}, {});
ok(out && out.tone.tone === 'hot' && out.tone.src === '88 版' && out.mp88.tag === '88 版', 'grant：立刻转客满来口径', out);
await api.handle('/api/mp/login', { openid: 'o-c88' }, {}, {});
ok(out && out.ok && out.account.tone === 'hot' && out.account.toneSrc === '88 版' && out.account.mp88.tag === '88 版',
  '小程序登录包里带回身份（客户页才有的可显示）', out && out.account);
await api.handle('/api/mp/admin/mp88', { accountId: 'c88', act: 'revoke' }, {}, {});
ok(out && out.tone.tone === 'plain' && is88(c88) === false, 'revoke：立刻掉回裸写，号还在', out);
await api.handle('/api/mp/admin/mp88', { accountId: '不存在', act: 'grant' }, {}, {});
ok(out && out.ok === false, '找不到的号不会被误开通', out);
const cMain = put('c-main', { id: 'c-main', tier: '升级', perk: { on: [], off: [] }, trialUntil: 0, paidUntil: now + 30 * DAY });
await api.handle('/api/mp/login', { openid: 'o-c-main' }, {}, {});
ok(out && out.account.tone === 'hot' && out.account.toneSrc === '主系统' && out.account.mp88.tag === '主系统号',
  '主系统号登录：口径来自主系统，不挂 88 的账', out && out.account);
ok(cMain.mp88 === undefined, '主系统号根本没被写入 mp88 账本', cMain.mp88);

console.log('8) 带颜色只出稿接口（/api/mp/draft）');
const store2 = { accounts: {}, sessions: {}, tier_table: JSON.parse(JSON.stringify(DEFAULT_TABLE)) };
let calls = [];
let scriptOut = { ok: true, intro: '引言', content: '内容', door: '到店', body: '引言\n\n内容\n\n到店', lines: [{ t: '第一句' }] };
let pubOut = { ok: true, titles: ['标题一', '标题二'], tags: ['儿童体适能', '同城遛娃'] };
const api2 = createMpApi({
  store: store2,
  persist: async () => {},
  json: (_res, _code, obj) => { out = obj; },
  resolveAccount: (req) => store2.accounts[req && req.acc] || null,
  startSession: (id) => { store2.sessions.tk = { accountId: id, expiresAt: Date.now() + 1e6 }; return 'tk'; },
  webEdition: (acc) => editionOf(acc, store2),
  quotaOf: () => ({}),
  bookBagFor: () => ({}),
  adminGate: () => true,
  adminAccountOf: (b) => store2.accounts[b && b.accountId] || null,
  clientIp: () => '127.0.0.1',
  execCh: { api: {}, handle: () => {} },
  runAction: async (name, b) => { calls.push({ name, b }); return name === 'genCaseScript' ? scriptOut : pubOut; },
});
const dreq = (id) => ({ method: 'POST', acc: id });
const dsegs = [{ cat: 'work', name: '平衡木', desc: '孩子自己走完', secs: 4 }, { cat: 'door', name: '到店', desc: '进门前台', secs: 3 }];
const nobody = { id: 'd-none', tier: '免费', perk: { on: [], off: [] }, trialUntil: 0, paidUntil: 0, trialTier: '全功能' };
store2.accounts['d-none'] = nobody;
calls = [];
await api2.handle('/api/mp/draft', { segs: dsegs }, dreq('d-none'), {});
ok(out && out.ok === false && out.code === 'no-tone' && out.lane === 'plain', '未开通：拦住并说明走通用裸写那条', out);
ok(calls.length === 0, '未开通连服务器写手都没碰（不烧我的额度）', calls.length);
const d88 = { id: 'd-88', tier: '免费', perk: { on: [], off: [] }, trialUntil: 0, paidUntil: 0, trialTier: '全功能' };
grant88(d88, null, now); store2.accounts['d-88'] = d88;
calls = [];
await api2.handle('/api/mp/draft', { segs: dsegs, colName: '周六的课' }, dreq('d-88'), {});
ok(out && out.ok === true && out.lane === 'server' && out.src === '88 版', '88 版：出稿成功，来源标 88 版', out && out.src);
ok(calls.map((c) => c.name).join('+') === 'genCaseScript+genCasePubInfo', '复用现有两处写手，没另起口径', calls.map((c) => c.name));
ok(calls[0].b.data.colName === '周六的课' && calls[0].b.data.segments.length === 2, '切段和这趟的名字原样递给写手', calls[0].b.data);
ok(/#儿童体适能 #同城遛娃$/.test(out.text) && out.titles.length === 2, '话题按口径贴在正文最后一行', out.text.slice(-40));
ok(out.quota.used === 1 && out.quota.left === MP88.draftsPerMonth - 1, '出成一篇记一笔', out.quota);
for (let i = 0; i < 7; i++) await api2.handle('/api/mp/draft', { segs: dsegs }, dreq('d-88'), {});
ok(quota88(d88, now).used === MP88.draftsPerMonth, `本月 ${MP88.draftsPerMonth} 篇记满`, quota88(d88, now));
calls = [];
await api2.handle('/api/mp/draft', { segs: dsegs }, dreq('d-88'), {});
ok(out && out.ok === false && out.code === 'quota' && calls.length === 0, '第 9 篇直接拦，不再打服务器', { code: out && out.code, calls: calls.length });
scriptOut = { ok: false, code: 'gen-failed', error: '这条内容没写出来：接口没回内容' };
const dm = { id: 'd-main', tier: '升级', perk: { on: [], off: [] }, trialUntil: 0, paidUntil: now + 30 * DAY, trialTier: '全功能' };
store2.accounts['d-main'] = dm;
await api2.handle('/api/mp/draft', { segs: dsegs }, dreq('d-main'), {});
ok(out && out.ok === false && /没写出来/.test(out.error || ''), '写手报错时如实把话带给客户', out && out.error);
ok(quota88(dm, now).used === 0, '主系统号出稿不吃 8 篇这本账', quota88(dm, now));
const d9 = { id: 'd-9', tier: '免费', perk: { on: [], off: [] }, trialUntil: 0, paidUntil: 0, trialTier: '全功能' };
grant88(d9, null, now); store2.accounts['d-9'] = d9;
await api2.handle('/api/mp/draft', { segs: dsegs }, dreq('d-9'), {});
ok(out && out.ok === false && quota88(d9, now).used === 0, '88 版出稿失败这一笔退回去，不白吃额度', quota88(d9, now));
scriptOut = { ok: true, intro: '引言', content: '内容', door: '到店', body: '引言\n\n内容\n\n到店', lines: [] };
await api2.handle('/api/mp/draft', { segs: [] }, dreq('d-9'), {});
ok(out && out.ok === false && /一段素材都没有/.test(out.error || '') && quota88(d9, now).used === 0, '空段不记账也不打服务器', out && out.error);

console.log('9) 手机端上送帧认段（/api/mp/frames ＋ /api/mp/job）');
const store3 = { accounts: {}, sessions: {}, tier_table: JSON.parse(JSON.stringify(DEFAULT_TABLE)) };
let vCalls = [];
let vOut = { ok: true, segments: [{ a: 0, b: 4.2, name: '上课', mcat: 'work', tags: ['现场'], btags: ['平衡木'], desc: '孩子自己走完平衡木' }], partial: false };
const CATS5 = ['我本人', '场馆', '现场', '到店指引', '优惠政策'];
const api3 = createMpApi({
  store: store3,
  persist: async () => {},
  json: (_res, _code, obj) => { out = obj; },
  resolveAccount: (req) => store3.accounts[req && req.acc] || null,
  startSession: (id) => { store3.sessions.tk = { accountId: id, expiresAt: Date.now() + 1e6 }; return 'tk'; },
  webEdition: (acc) => editionOf(acc, store3),
  quotaOf: () => ({}),
  bookBagFor: () => ({}),
  adminGate: () => true,
  adminAccountOf: (b) => store3.accounts[b && b.accountId] || null,
  clientIp: () => '127.0.0.1',
  execCh: { api: {}, handle: () => {} },
  runAction: async () => ({ ok: false, error: '认段这步不该叫写手' }),
  visionAs: async (acc, name, data) => { vCalls.push({ acc, name, data }); return vOut; },
  visionCats: () => CATS5,
});
const fr = (t) => ({ t, img: 'data:image/jpeg;base64,' + 'A'.repeat(240) });
const settle = () => new Promise((r) => setTimeout(r, 0));
const stray = { id: 'f-none', tier: '免费', perk: { on: [], off: [] }, trialUntil: 0, paidUntil: 0, trialTier: '全功能' };
store3.accounts['f-none'] = stray;
vCalls = [];
await api3.handle('/api/mp/frames', { job: 'j0', frames: [fr(1), fr(2)], final: true, dur: 9 }, { method: 'POST', acc: 'f-none' }, {});
ok(out && out.ok === false && out.code === 'no-tone' && out.lane === 'plain', '未开通：认段这条路先拦下，说清是不开通的缘故', out);
ok(vCalls.length === 0, '未开通一次看图都没打（不烧服务器预算）', vCalls.length);
const f88 = { id: 'f-88', tier: '免费', perk: { on: [], off: [] }, trialUntil: 0, paidUntil: 0, trialTier: '全功能' };
grant88(f88, null, now); store3.accounts['f-88'] = f88;
const freq = (extra) => Object.assign({ method: 'POST', acc: 'f-88' }, extra || {});
await api3.handle('/api/mp/frames', { job: 'j1', frames: [fr(1), fr(2), fr(3)] }, freq(), {});
await api3.handle('/api/mp/frames', { job: 'j1', frames: [fr(4), fr(5), fr(6)] }, freq(), {});
ok(out && out.state === 'upload' && out.got === 6, '分批上送：先攒着，没喊「齐了」不开工', out && out.state && out.got);
await api3.handle('/api/mp/frames', { job: 'j1', frames: [fr(3), fr(99)] }, freq(), {});
ok(out.got === 7, '同一时刻的帧不重记（断线重发不翻倍）', out.got);
await api3.handle('/api/mp/frames', { job: 'j1', frames: [{ t: 8, img: 'data:text/html;base64,AAA' }, { t: 9, img: 'data:image/jpeg;base64,' + 'B'.repeat(500000) }] }, freq(), {});
ok(out.got === 7, '不是图片的、超 400K 的都丢', out.got);
vCalls = [];
await api3.handle('/api/mp/frames', { job: 'j1', frames: [], final: true, dur: 20 }, freq(), {});
ok(out && out.state === 'tag' && out.segs.length === 0, '喊齐了当场先答「在认」，段是回头轮询才给的', out && out.state);
await settle();
await api3.handle('/api/mp/job', { job: 'j1' }, freq(), {});
ok(out && out.state === 'ready' && out.segs.length === 1, '轮询：认完了把段交回去', out && out.state);
ok(out.segs[0].cat === 'work' && out.segs[0].catName === '现场' && out.segs[0].secs === 4,
  '段带上大类键 / 大类名 / 秒数——小程序直接能拼 draft 的入参', out.segs[0]);
ok(out.segs[0].tags.join() === '平衡木' && out.segs[0].name === '上课', '业务标签和段名原样带回来', out.segs[0]);
ok(vCalls.length === 1 && vCalls[0].name === 'npVisionSegments' && vCalls[0].data.tagPool.join() === CATS5.join(),
  '复用服务器那一处认段，大类也是从那一处取的', vCalls.length && vCalls[0].data.tagPool);
ok(vCalls[0].data.frames.length === 7 && vCalls[0].data.dur === 20, '攒下的帧和时长一起递给认段的', vCalls[0].data.frames.length);
ok(!store3.mp_jobs && !store3.accounts['f-88'].mp88.frames, '帧不落进账本（重启丢就丢了，不撑爆 data.json）');
await api3.handle('/api/mp/frames', { job: 'j2', frames: [fr(1)], final: true, dur: 12 }, freq(), {});
ok(out && out.state === 'fail' && /只抽到 1 张/.test(out.error), '只抽到 1 张：如实说解不动这个格式', out && out.error);
await api3.handle('/api/mp/frames', { job: 'j3', frames: [fr(1), fr(2)], final: true }, freq(), {});
ok(out && out.state === 'fail' && /读不出/.test(out.error), '没给时长：叫客户重导', out && out.error);
await api3.handle('/api/mp/frames', { job: 'j4', frames: Array.from({ length: 70 }, (_, i) => fr(i)), final: true, dur: 70 }, freq(), {});
await settle();
await api3.handle('/api/mp/job', { job: 'j4' }, freq(), {});
ok(vCalls[vCalls.length - 1].data.frames.length === MP_JOB_MAX_FRAMES, '一条最多收 ' + MP_JOB_MAX_FRAMES + ' 帧，超出就截', vCalls[vCalls.length - 1].data.frames.length);
await api3.handle('/api/mp/job', { job: 'j1' }, { method: 'POST', acc: 'f-none' }, {});
ok(out && out.ok === false && out.code === 'gone', '别的号问不出别人那一趟', out && out.code);
vOut = { ok: false, error: '今天的服务器 AI 总预算用完了（每天上限 500 次）——明天再试' };
await api3.handle('/api/mp/frames', { job: 'j5', frames: [fr(1), fr(2)], final: true, dur: 8 }, freq(), {});
await settle();
await api3.handle('/api/mp/job', { job: 'j5' }, freq(), {});
ok(out && out.state === 'fail' && /总预算用完/.test(out.error), '预算用完那句原样带给客户，不闷着报错', out && out.error);
await api3.handle('/api/mp/frames', { job: '../x<>&', frames: [fr(1)] }, freq(), {});
ok(out && out.ok === true && /^[A-Za-z0-9_-]+$/.test(out.job), '这一趟的号只留安全字符', out && out.job);

console.log('10) 88 通道那本看图流水');
ok(is88Lane(p88, DEFAULT_TABLE, now) === true, '只挂 88 身份的号 = 走 88 通道', is88Lane(p88, DEFAULT_TABLE, now));
ok(is88Lane(paid, DEFAULT_TABLE, now) === false && is88Lane(trial, DEFAULT_TABLE, now) === false, '主系统号 / 试用号不算 88 通道');
ok(is88Lane(none, DEFAULT_TABLE, now) === false, '没开通的号也不算');
const ds = readFileSync(new URL('../../server/dev-server.mjs', import.meta.url), 'utf8');
ok(/const lane88 = is88Lane\(acc, store.tier_table\);/.test(ds), 'dev-server 那两处写手用的是同一句判据（不另起一套）');
ok((ds.match(/try \{ await bumpQuota\(acc\.id, 'genCase(Script|PubInfo)', !lane88, true\)/g) || []).length === 2,
  '88 号出稿不再扣个人文本额度（两处写手都改成 !lane88）', (ds.match(/bumpQuota\(acc\.id, 'genCase/g) || []));
ok((ds.match(/const info = \(acc\.kind === 'demo' \|\| lane88\) \? null : textQuotaInfo/g) || []).length === 2,
  '88 号出稿前也不拿个人文本额度卡他', (ds.match(/const info = .*textQuotaInfo/g) || []));

const vBefore = visionState(store3, now).used;
vCalls = [];
await api3.handle('/api/mp/frames', { job: 'v1', frames: [fr(1), fr(2), fr(3)], final: true, dur: 15 }, freq(), {});
await settle();
ok(visionState(store3, now).used === vBefore + 1, '88 号认一条视频在流水上占一格（按条记，不按帧数）', visionState(store3, now));
vCalls = [];
await api3.handle('/api/mp/frames', { job: 'v2', frames: [fr(1)], final: true, dur: 15 }, freq(), {});
ok(visionState(store3, now).used === vBefore + 1, '抽到 1 张就散的那条不算进流水（没打模型就不记账）', visionState(store3, now));
const fmain = { id: 'f-main', tier: '全功能', perk: { on: [], off: [] }, trialUntil: 0, paidUntil: now + 30 * DAY, trialTier: '全功能' };
store3.accounts['f-main'] = fmain;
await api3.handle('/api/mp/frames', { job: 'v3', frames: [fr(1), fr(2)], final: true, dur: 9 }, { method: 'POST', acc: 'f-main' }, {});
await settle();
ok(visionState(store3, now).used === vBefore + 1, '主系统号认段不吃这本流水', visionState(store3, now));
await api3.handle('/api/mp/admin/mp88', { accountId: 'f-88', act: 'vision-cap', n: 2 }, {}, {});
ok(out && out.ok && out.vision.cap === 2 && out.vision.used === vBefore + 1, '后台那口能把每日上限改小（全通道一本账）', out && out.vision);
await api3.handle('/api/mp/admin/mp88', { accountId: 'f-88', act: 'vision-cap', n: 0 }, {}, {});
ok(out && out.ok === false && /1~100000/.test(out.error || ''), '上限给 0 挡回去', out && out.error);
vCalls = [];
await api3.handle('/api/mp/frames', { job: 'v4', frames: [fr(1), fr(2), fr(3)], final: true, dur: 20 }, freq(), {});
ok(out && out.state === 'fail' && /认段到上限/.test(out.error || ''), '到顶当场就拦，交回一句客户看得懂的话', out && out.error);
ok(vCalls.length === 0, '到顶之后一次模型都不打', vCalls.length);
ok(/一天 2 条/.test(visionDayText(visionState(store3, now))), '那句话里的数字跟账上的一致', visionDayText(visionState(store3, now)));
await api3.handle('/api/mp/admin/mp88', { accountId: 'f-88', act: 'vision-cap', n: MP88.visionPerDay }, {}, {});
ok(out && out.vision.cap === MP88.visionPerDay && out.vision.left === MP88.visionPerDay - visionState(store3, now).used,
  '调回默认上限后接着能认', out && out.vision);
const vNext = visionState(store3, now + DAY);
ok(vNext.used === 0 && vNext.day !== visionState(store3, now).day, '跨到第二天流水自己清零', vNext);

console.log(bad ? `\n✗ ${bad}/${n} 项不过` : `\n✅ ${n} 项全过`);
process.exit(bad ? 1 : 0);
