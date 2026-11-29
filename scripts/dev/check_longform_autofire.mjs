// 长文「两稿一次出」自检（需求档案：资料/长文两稿一次出-确认单-20261127.md）
// 验三件事：
//   A 守卫矩阵：npLongAutoFire 该串的时候串、不该串的时候一次都不多花一发 AI（函数从三份 popup.js 里抠出来真跑）
//   B 落点齐：主本④收尾串／两份副本④收尾＋进⑤各一串，三份都留了兜底「✨ 补一版」
//   C 撤干净：三份都不再有「必须手点」的那颗主色大钮（btn-primary np-long-gen）
// 跑法：node scripts/dev/check_longform_autofire.mjs
//       要验别的副本（如云端基底）：后面跟路径，只跑 A 守卫矩阵＋B 落点＋C 撤钮，跳过主本专属那条
// 例：node scripts/dev/check_longform_autofire.mjs tmp/cloud-deploy/longform-1128/popup.js
import { readFileSync } from 'node:fs';

const EXTRA = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const FILES = EXTRA.length ? EXTRA : ['web/popup.js', 'extension/popup.js', 'executor/popup.js'];
const PARENT = (rel) => rel.replace(/\\/g, '/').split('/').slice(-2, -1)[0];
const ERR = [];
const ok = (name, cond, extra) => { if (!cond) ERR.push(name + (extra ? '：' + extra : '')); return !!cond; };

/** 从 popup.js 里抠出 npLongAutoFire 的函数源（顶层那个，注释不算） */
function grab(src) {
  const at = src.indexOf('function npLongAutoFire(container) {');
  if (at < 0) return '';
  let depth = 0, i = src.indexOf('{', at);
  for (let k = i; k < src.length; k++) {
    if (src[k] === '{') depth++;
    else if (src[k] === '}') { depth--; if (!depth) return src.slice(at, k + 1); }
  }
  return '';
}

/** 拿抠出来的函数跑守卫矩阵：fires = 这一况下该不该串 */
function runGuard(src, label) {
  const body = grab(src);
  if (!ok(label + ' · 有 npLongAutoFire', !!body)) return;
  const mk = (w, line) => new Function('_npWiz', 'npIsLongLine', 'toast', 'npGenLongform', 'npActiveC',
    body + '\nreturn npLongAutoFire({});')
    (w, (x) => !!x.__longLine, () => {}, (c, o) => { w.__calls.push(o && o.auto); }, () => ({}));
  const base = (over) => Object.assign({ __longLine: true, longBusy: false, longAuto: false, longform: '', longError: '', draft: { content: '底子：这条讲三件事' }, __calls: [] }, over);

  let w = base();
  ok(label + ' · 正常一篇：串一发', mk(w) === true && w.__calls.length === 1 && w.longAuto === true, JSON.stringify({ calls: w.__calls, auto: w.longAuto }));
  ok(label + ' · 连点两下只一发', mk(w) === false && w.__calls.length === 1);
  w = base({ __longLine: false });
  ok(label + ' · 不是长文那条：不串', mk(w) === false && !w.__calls.length);
  w = base({ longform: '已经有一版长文了' });
  ok(label + ' · 已有长文：不覆盖', mk(w) === false && !w.__calls.length);
  w = base({ longError: '超时了' });
  ok(label + ' · 上一发写挂：不自动重试', mk(w) === false && !w.__calls.length);
  w = base({ longBusy: true });
  ok(label + ' · 正在写：不重发', mk(w) === false && !w.__calls.length);
  w = base({ draft: null });
  ok(label + ' · 底子没落地：不发空稿', mk(w) === false && !w.__calls.length);
  w = base({ draft: { content: '   ' } });
  ok(label + ' · 底子只有空白：不发', mk(w) === false && !w.__calls.length);
  w = base({ longAuto: true, longform: '' });   // 串过一次又手动清空长文框
  ok(label + ' · 本轮串过：不重烧', mk(w) === false && !w.__calls.length);
}

for (const rel of FILES) {
  const src = readFileSync(rel, 'utf8');
  const tag = PARENT(rel);
  runGuard(src, tag);

  /* B 落点 */
  const draftFn = src.slice(src.indexOf('async function npBuildDraft(container)'));
  const draftTail = draftFn.slice(0, draftFn.indexOf('\n}') + 2);
  ok(tag + ' · 底子收尾自动串', /if \(ok && _npWiz === w\) npLongAutoFire\(container\)/.test(draftTail));
  ok(tag + ' · 重写底子重新武装', /w\.longAuto = false;/.test(draftFn));
  ok(tag + ' · 状态字段带 longAuto', /longBusy: false, longError: '', longAuto: false/.test(src));
  ok(tag + ' · 自动那一发区分文案', /o\.auto \? '底子好了/.test(src));
  ok(tag + ' · 兜底「✨ 补一版」在', (src.match(/✨ 补一版/g) || []).length >= 2);

  /* C 撤干净：长文那条那颗必点大钮不许再出现（老 dir='l' 四屏的 np-l-gen 原样保留） */
  ok(tag + ' · 没有必点大钮', !/btn-primary np-long-gen/.test(src), '还留着 btn-primary np-long-gen');
  ok(tag + ' · 长文那条那颗已换兜底', !/np-long-gen[^>]*>\s*✨?\s*(出一版)?长文</.test(src), 'np-long-gen 还写着「✨ 出长文」');
  ok(tag + ' · 大钮只剩老 l 流', (src.match(/class="[^"]*">✨ 出长文</g) || []).every(s => /np-l-gen/.test(s)));
}

/* 副本（五站老结构）额外验：进 ⑤ 那一屏也补一发 */
for (const rel of FILES.filter((r) => PARENT(r) !== 'web')) {
  const src = readFileSync(rel, 'utf8');
  if (!src.includes('npLongStepHtml')) continue;   // 四站并站后的那份（主本、线上基底）没有 ⑤，不验这条
  ok(rel + ' · 进 ⑤ 自动补一发', /npBody\(container, npLongStepHtml\(_npWiz\)\);( npTagBarPaint\(container, _npWiz, 'npTagBar'\);)? npLongAutoFire\(container\); return;/.test(src));
}
/* 主本（并站后）额外验：进 ④ 时已有底子也要补一发 */
if (FILES.includes('web/popup.js')) {
  /* 主本残留那颗：行业线出口钮文案不再指「出长文」那一站，且不跳已撤的第 5 站 */
  ok('web/popup.js · 进 ④ 补一发', /else npLongAutoFire\(container\);/.test(readFileSync('web/popup.js', 'utf8')));
  const web = readFileSync('web/popup.js', 'utf8');
  ok('web · 行业线出口文案并进④', /long: '📝 下一步：改稿 · 出长文'/.test(web));
  ok('web · 行业线不再跳第 5 站', /w\.step = 4;\n\s*await npWizRender\(npActiveC\(\)/.test(web.replace(/\r\n/g, '\n')));
  ok('web · 行业出口定成长文后底栏走长文导航', /npIsInd\(_npWiz\) && s === 4 && !npIsLongLine\(_npWiz\)\) return npIndOutNav\(\)/.test(web));
}

if (ERR.length) { console.log('❌ 没过 ' + ERR.length + ' 处：\n  - ' + ERR.join('\n  - ')); process.exit(1); }
console.log('✅ 长文两稿一次出：' + FILES.length + ' 份副本守卫矩阵 + 落点 + 撤钮 全过（' + FILES.join(' / ') + '）');
