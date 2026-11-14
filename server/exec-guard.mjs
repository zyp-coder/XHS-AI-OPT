/* 服务器 · 行为层（2026-11-06 · 单脑搬家）
 *
 * 一句话：以前这些闸门长在客户机里（account-guard.js），公网叫干活、机器还能回一句「我不干」。
 * 现在全部搬到公网：什么时候能跑、什么时候不许跑、一天能跑多少，都由这里算；
 * 客户机那份只留一本计数器（今天实际干了多少），不再挡人。
 *
 * 管的四件事（每日动作额度 2026-11-09 已全删，只剩前三件＋记账）：
 *   ① 静默期 21:00–09:00
 *   ② 09:00 后随机等 0~40 分钟才开工（每号每天抽一次，抽完记在公网）
 *   ③ 发笔记前后两道缓冲：发前 15 分钟不再派别的活；发完 15 分钟全停
 *   （附）今天实际干了多少只记账，不再有上限
 * 干歇（每小时最多动 30 分钟）、每周单休已取消。
 *
 * 账：store.exec_sched.guard[accId]
 *   { d, wakeMin, wave, used{}, postUntil, segs, lastSegAt, lastSegDoneAt, segGapMs, dailyN, dailyAt }
 */
const QUIET_FROM = 21, QUIET_TO = 9;
const WAKE_MAX_MIN = 40;
export const POST_LEAD_MIN = 15;
export const POST_HOLD_MIN = 15;
const KINDS = ['open', 'like', 'save', 'comment', 'follow', 'dm', 'post'];

const pad2 = (n) => String(n).padStart(2, '0');
const dstr = (d) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const dayKey = (now) => dstr(new Date(now || Date.now()));
function at(d, h, m) { const x = new Date(d); x.setHours(h, m || 0, 0, 0); return x.getTime(); }

export function createExecGuard({ store }) {
  function ensure() {
    store.exec_sched = store.exec_sched || {};
    store.exec_sched.guard = store.exec_sched.guard || {};
  }

  /* 今天这份：跨天就重抽起床延迟与日波动（抽完记在公网，机器换一台也不变） */
  function rec(accId, now) {
    ensure();
    let r = store.exec_sched.guard[accId];
    const today = dayKey(now);
    if (!r || r.d !== today) {
      r = {
        d: today,
        wakeMin: Math.floor(Math.random() * (WAKE_MAX_MIN + 1)),
        wave: Math.round((0.6 + Math.random() * 0.4) * 100) / 100,
        used: {}, postUntil: 0,
        segs: 0, lastSegAt: 0, lastSegDoneAt: 0, segGapMs: 0, dailyN: 0, dailyAt: 0,
        /* 回执同步水位：只从今天 0 点起算，别把昨天的计数当今天的 */
        syncedAt: at(new Date(now), 0, 0),
      };
      store.exec_sched.guard[accId] = r;
    }
    KINDS.forEach((k) => { r.used[k] = Math.max(0, parseInt(r.used[k], 10) || 0); });
    return r;
  }

  /* 现在能不能开工：返回 null＝能；否则 {code,text,at} */
  function wall(accId, now, opt) {
    const r = rec(accId, now);
    const o = opt || {};
    const h = new Date(now).getHours();
    if (h >= QUIET_FROM || h < QUIET_TO) {
      return { code: 'quiet', text: '静默期（21:00–09:00）不跑', at: nextWorkAt(accId, now, o) };
    }
    const wake = at(new Date(now), QUIET_TO, 0) + r.wakeMin * 60000;
    if (now < wake) {
      return { code: 'wake', text: `还没到起床时间（今天这个号 09:${pad2(r.wakeMin)} 开工）`, at: wake };
    }
    if (r.postUntil > now) {
      return { code: 'post', text: '刚发完笔记——15 分钟内不跑别的', at: r.postUntil };
    }
    /* 发前留空：下一条要发的笔记到点前的 15 分钟内，不派别的活（把页面和手空出来） */
    if (o.leadUntil && now >= o.leadUntil - POST_LEAD_MIN * 60000 && now < o.leadUntil) {
      return { code: 'lead', text: '马上要发笔记——发布前 15 分钟不再派别的活', at: o.leadUntil };
    }
    return null;
  }

  /* 下一个能开工的 09:00（起床延迟只管今天） */
  function nextWorkAt(accId, now, opt) {
    for (let i = 0; i < 10; i++) {
      const d = new Date(now); d.setDate(d.getDate() + i);
      const s = at(d, QUIET_TO, 0);
      if (i > 0) return s;
      const wake = s + rec(accId, now).wakeMin * 60000;
      if (now < wake) return wake;
      if (now < at(d, QUIET_FROM, 0)) return now;
    }
    return at(new Date(now), QUIET_TO, 0);
  }

  /* 执行器每段回执带上它那本计数（实际干了的数）：以它为准，单调不回退 */
  function syncUsed(accId, used, now) {
    if (!used || typeof used !== 'object') return false;
    const r = rec(accId, now);
    let dirty = false;
    KINDS.forEach((k) => {
      const n = Math.max(0, parseInt(used[k], 10) || 0);
      if (n > (r.used[k] || 0)) { r.used[k] = n; dirty = true; }
    });
    return dirty;
  }

  /* 每日动作额度 2026-11-09 全删：这个名字只留给老调用点的签名，回今天的计数、不再有上限 */
  function capsFor(accId, now) {
    const r = rec(accId, now);
    return { used: r.used, caps: null };
  }

  /* 真发出去一篇笔记：记一笔 + 起 15 分钟全停 */
  function notePublished(accId, now) {
    const r = rec(accId, now);
    r.used.post = (r.used.post || 0) + 1;
    r.postUntil = Math.max(r.postUntil || 0, now + POST_HOLD_MIN * 60000);
  }

  /* 派了一段：记下派单时刻，并把「这一段跑完后歇多久」抽好存下来（3~10 分钟，见 exec-sched） */
  function markSeg(accId, now, gapMs) {
    const r = rec(accId, now);
    r.segs = (r.segs || 0) + 1;
    r.lastSegAt = now;
    const g = Math.round(Number(gapMs) || 0);
    if (g > 0) r.segGapMs = g;
  }
  /* 这一段真跑完了（回执到了）：下一次派单从这一刻起再歇那段随机时间 */
  function markSegDone(accId, at) {
    const r = rec(accId, Date.now());
    if (at > (r.lastSegDoneAt || 0)) r.lastSegDoneAt = at;
  }
  function markDaily(accId, now) {
    const r = rec(accId, now);
    r.dailyN = (r.dailyN || 0) + 1;
    r.dailyAt = now;
  }

  return {
    ensure, rec, capsFor, wall, nextWorkAt,
    syncUsed, notePublished, markSeg, markSegDone, markDaily,
    POST_LEAD_MIN, POST_HOLD_MIN, WAKE_MAX_MIN,
  };
}
