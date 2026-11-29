/* 活水「同篇不叠两条」冒烟：直接抠 executor/auto-bot.js 里那段判定真跑一遍
   用法：node scripts/dev/_smoke_no_double_water.js */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..', '..');
const START = 'var _mcLikes = Number(mc.likes) || 0;';
const END = "              await self._goBackToList();\n              continue;\n            }";

function gateOf(rel) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const a = src.indexOf(START);
  assert.ok(a > 0, rel + '：找不到活水判定起点（这段被改过？记得同步这个冒烟）');
  const b = src.indexOf(END, a);
  assert.ok(b > 0, rel + '：找不到活水判定终点');
  const body = src.slice(a, b + END.length);
  const run = new Function('mc', 'noteTitle', 'nid', `
    var log = [], plan = {}, _skipNotes = 0;
    function botLog(t) { log.push(t); }
    function _planNote(id, title, o) { Object.assign(plan, o); }
    function _planTm() { return 'tm'; }
    var self = { _goBackToList: function () { return Promise.resolve(); } };
    return (async function () {
      var posted = false;
      do { ${body} posted = true; } while (false);
      return { posted: posted, log: log.join(' | '), plan: plan, skipped: _skipNotes };
    })();
  `);
  return run;
}

const cases = [
  { mc: { checked: true, found: true, rank: 5, likes: 0 }, want: false, why: '11-26 那次：掉到第 5 位、0 赞 → 不再叠第二条' },
  { mc: { checked: true, found: true, rank: 2, likes: 0 }, want: false, why: '还在前排 → 不动' },
  { mc: { checked: true, found: true, rank: 8, likes: 6 }, want: false, why: '前排有人赞 → 不动' },
  { mc: { checked: true, found: false, rank: 0, likes: null }, want: true, why: '这篇没咱的评论 → 补一条' },
];

(async function main() {
  for (const rel of ['executor/auto-bot.js', 'extension/auto-bot.js']) {
    const run = gateOf(rel);
    for (const c of cases) {
      const r = await run(c.mc, '测试笔记', 'note_' + c.mc.rank);
      assert.strictEqual(r.posted, c.want, rel + ' ' + c.why + '（实跑：' + (r.posted ? '补了' : '没补') + '）');
      console.log('  ✔ ' + rel.replace('/auto-bot.js', '') + ' · ' + c.why + ' → ' + (r.posted ? '补一条' : '不补'));
    }
    const dropped = await run({ checked: true, found: true, rank: 5, likes: 0 }, 'T', 'n');
    assert.ok(/同篇已有咱的一条/.test(dropped.log), '日志要写清为什么没补');
    assert.strictEqual(dropped.plan.why, '同篇已有一条', '队列计划里要落这一格原因');
  }

  const nt = require(path.join(ROOT, 'executor/lib/note-trend.js'));
  const t = { samples: [1, 2], tag: 'growing', wateredCount: 1, lastWateredAt: Date.now() - 72 * 3600000 };
  const picked = nt.explainPick('n1', t, {}, Date.now(), { n1: 1 });
  assert.strictEqual(picked.picked, false, '默认每篇 1 次：灌过的篇不该再被追涨挑中');
  console.log('  ✔ 追涨复核 · 已灌过 1 次的篇 → ' + picked.reason);
  const two = nt.explainPick('n1', t, { maxPerNote: 2 }, Date.now(), { n1: 1 });
  assert.strictEqual(two.picked, true, '拨回 2 就该恢复旧行为（旋钮还得管用）');
  console.log('  ✔ 设置页拨成 2 · 同一篇仍可再顶一条（旋钮管用）');
  console.log('\n✅ 同篇不叠两条：活水和追涨两条路都堵上了，日志/计划里看得见原因');
})().catch((e) => { console.error('\n❌ ' + e.message); process.exit(1); });
