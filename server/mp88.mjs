/** mp88.mjs — 「88 版」那条通道的身份与配额：唯一真源
 *
 * 2026-11-29 定：88 元做成独立小程序工具，不进 TIERS 那张对外价目表
 *   （不进打包下拉、不进档位页、不跟 239/399/539/699 并排），
 *   只在客户号上挂一个外部身份：acc.mp88 = { until, month, used, grantedAt }
 *
 * 客户面前没有「带颜色 / 不带颜色」这个开关——走哪套口径由账号决定（老板 2026-11-29 口径）：
 *   ① 主系统付费或试用中的号（label 不是「免费」）→ 客满来口径，条数不在这设上限
 *   ② 只有 88 身份的号 → 客满来口径，但每月限量出稿，且不给「替你发出去」
 *   ③ 什么身份都没有 → 通用裸写（微信额度那条路），只当样例，不占我的账
 *
 * 这里只管「是谁、还能出几篇」，不管稿子怎么写——写稿口径仍然只在服务器一处。
 */
import { featuresFor } from './tier.mjs';

export const MP88 = {
  price: 88,
  days: 365,          // 一次性 88 元用一年（到期不自动续，续当新的一次开）
  draftsPerMonth: 8,  // ②那条每月能出几篇稿
  visionPerDay: 200,  // ②那条一天最多认几条视频的画面（全站每天那道总闸仍压在它上面）
};

const monthKey = (ms) => new Date(Number(ms) || Date.now()).toISOString().slice(0, 7);

/** 账本懒建：缺啥补啥，不动已有值（月份键只由 roll 按当前时间滚，别拿 until 的月份去污染它） */
export function normalize88(acc) {
  const g = (acc.mp88 = acc.mp88 && typeof acc.mp88 === 'object' ? acc.mp88 : {});
  g.until = Number(g.until) || 0;
  g.month = String(g.month || '') || monthKey(Date.now());
  g.used = Number(g.used) || 0;
  g.grantedAt = Number(g.grantedAt) || 0;
  return g;
}

/** 跨到新的一个月就清零 */
function roll(acc, at) {
  const g = normalize88(acc);
  const mk = monthKey(at);
  if (g.month !== mk) { g.month = mk; g.used = 0; }
  return g;
}

/** 88 身份还活着吗 */
export function is88(acc, now) {
  return !!(acc && Number(acc.mp88 && acc.mp88.until) > (Number(now) || Date.now()));
}

/** 开一轮 88 通道（老板发码或后台直接开）：默认一年 */
export function grant88(acc, days, now) {
  const n = Math.max(1, Math.min(3660, Number(days) || MP88.days));
  normalize88(acc);
  const at = Number(now) || Date.now();
  acc.mp88.until = at + n * 86400000;
  acc.mp88.grantedAt = at;
  acc.mp88.month = monthKey(at);
  acc.mp88.used = 0;
  return acc.mp88.until;
}

/** 关掉头（退款、试用收回都走这里；号本身和数据不动） */
export function revoke88(acc) {
  if (acc && acc.mp88) acc.mp88.until = 0;
  return acc;
}

/** 这一号走哪套口径——判据全系统只在这一个函数里 */
export function toneOf(acc, table, now) {
  const at = Number(now) || Date.now();
  const f = featuresFor(acc || {}, table, at);
  const main = f.label !== '免费';
  const mp = is88(acc, at);
  return {
    tone: main || mp ? 'hot' : 'plain',
    main, mp,
    label: f.label,
    src: main ? '主系统' : (mp ? '88 版' : '无'),
    daysLeft: mp ? Math.max(0, Math.ceil((acc.mp88.until - at) / 86400000)) : 0,
  };
}

/** 88 版这个月的出稿额度（主系统号不受这限制，账也不记在这） */
export function quota88(acc, now) {
  const g = roll(acc, Number(now) || Date.now());
  return { month: g.month, used: g.used, cap: MP88.draftsPerMonth, left: Math.max(0, MP88.draftsPerMonth - g.used) };
}

/** 出一篇稿之前记一笔：够就记，不够就回一句给客户看的 */
export function takeDraft(acc, table, now) {
  const at = Number(now) || Date.now();
  const t = toneOf(acc, table, at);
  if (t.tone === 'plain') return { ok: false, code: 'no-tone', error: '这个号还没开通——88 元开一条通道，开通后才按客满来的写法出稿' };
  if (t.main) return { ok: true, src: '主系统', unlimited: true, left: null };
  const q = quota88(acc, at);
  if (q.left <= 0) return { ok: false, code: 'quota', quota: q, error: `这个月 ${q.cap} 篇做完了（下月 ${nextMonthLabel(q.month)} 自动恢复）——要不限量的那种，看「我的」里 239 那档` };
  roll(acc, at).used += 1;
  return { ok: true, src: '88 版', unlimited: false, quota: quota88(acc, at) };
}

/** 出稿失败了要把这一笔退回去，别白吃额度 */
export function giveDraftBack(acc, now) {
  const g = roll(acc, Number(now) || Date.now());
  g.used = Math.max(0, g.used - 1);
  return g.used;
}

function nextMonthLabel(mk) {
  const [y, m] = String(mk || '').split('-').map(Number);
  if (!y || !m) return '下一轮';
  return m >= 12 ? `${y + 1} 年 1 月` : `${m + 1} 月`;
}

/** 只靠 88 身份走路的那类号：看图要单记一本流水，出稿也不该碰他个人文本额度 */
export function is88Lane(acc, table, now) {
  const t = toneOf(acc, table, now);
  return t.mp && !t.main;
}

/* ── 88 通道每天的看图流水（全站一本，按自然日滚）──────────────────────
   记在 store.mp88_vision = { day:'YYYY-MM-DD', used:<今日条数>, cap:<可改的上限> }
   cap 没设就用 MP88.visionPerDay；后台那口可以直接写它，老板不用改代码。 */
function visionDay(ms) {
  const d = new Date(Number(ms) || Date.now());
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

export function visionState(store, now) {
  const at = Number(now) || Date.now();
  const v = (store.mp88_vision = store.mp88_vision && typeof store.mp88_vision === 'object' ? store.mp88_vision : {});
  const day = visionDay(at);
  if (v.day !== day) { v.day = day; v.used = 0; }
  v.used = Number(v.used) || 0;
  const cap = Number(v.cap) > 0 ? Math.floor(Number(v.cap)) : MP88.visionPerDay;
  return { day: v.day, used: v.used, cap, left: Math.max(0, cap - v.used) };
}

/** 认一段就占一格；到顶了不占，让调用方把话带给客户 */
export function visionTake(store, now) {
  const v = visionState(store, now);
  if (v.used >= v.cap) return Object.assign({ ok: false }, v);
  store.mp88_vision.used = v.used + 1;
  return Object.assign({ ok: true }, visionState(store, now));
}

/** 到顶那句给客户看的话（数值只有上面一处，别在界面里重拼） */
export function visionDayText(v) {
  return `今天 88 通道认段到上限了（一天 ${v.cap} 条）——这条先自己按时间挑几段，明天再来。`;
}

/** 给界面的一行说明：客户能看见的口径写在这里，别散到各页去 */
export function describe88(acc, table, now) {
  const t = toneOf(acc, table, now);
  if (t.main) return { tag: '主系统号', text: `你是「${t.label}」版的号，这边接着用，条数跟主系统那本账走。` };
  if (t.mp) {
    const q = quota88(acc, now);
    return { tag: '88 版', text: `88 元通道还剩 ${t.daysLeft} 天，本月还能出 ${q.left} 篇稿（共 ${q.cap} 篇）。` };
  }
  return { tag: '未开通', text: '现在给你的是通用写法（样例）。88 元开一条通道，就按客满来的手艺出稿。' };
}
