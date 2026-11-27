/**
 * hand-client-trim.js — 出包时把「客户机上永远跑不到的页」从 popup.js 里剥掉
 *
 * 为什么能剥：客户包 popup.html 只有 9 个入口（获客/计划/队列/评论/词池/线索/通知/私信/诊断），
 * 笔记台、切片台、素材库、发笔记、档案、店铺这些页在客户包里既没有 DOM、也没有票进不去；
 * 宿主页 popup.html?mode=big&host=1 只跑自动化，不跑这些页的渲染。
 *
 * 怎么判「跑不到」：从真实的调用入口做可达闭包，闭包摸不到的顶层函数才删。
 *   根（一定留）：
 *     ① 包里其它文件（exec-core / auto-bot / content / panel / boot-pack / popup.html …）里出现的名字；
 *     ② popup.js 顶层语句里出现的名字（初始化、事件绑定、顶层 const 对象）；
 *     ③ 已经留下的代码里任何字符串字面量中整词出现的名字（data-npl、wbGate('diag') 这类靠名字调的）；
 *   传递：留下的函数体里引用到的顶层函数，一起留。
 *   删完再复核一遍：被删的名字在留下的代码里（含字符串）一次都不许出现，出现就中止出包。
 *
 * 用法：
 *   node scripts/hand-client-trim.js executor/popup.js --roots-from web/download/_proto --report
 *   node scripts/hand-client-trim.js executor/popup.js --roots-from web/download/_proto --write 输出文件
 */
'use strict';

const fs = require('fs');
const path = require('path');
const acorn = require('acorn');

const TEXT_EXT = new Set(['.js', '.html', '.json', '.css']);
const SKIP_DIR = /^(icons|vendor|node_modules)$/;

function readCorpus(dir, selfBase) {
  let txt = '';
  const walk = (rel) => {
    for (const ent of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
      const r = path.join(rel, ent.name);
      if (ent.isDirectory()) { if (!SKIP_DIR.test(ent.name)) walk(r); continue; }
      if (/\.bak/i.test(ent.name)) continue;
      if (r.split(path.sep).includes('vendor')) continue;
      if (ent.name === selfBase) continue;
      if (!TEXT_EXT.has(path.extname(ent.name).toLowerCase())) continue;
      txt += fs.readFileSync(path.join(dir, r), 'utf8') + '\n';
    }
  };
  walk('');
  return txt;
}

/* stubBodies：把「客户机上跑不到的页入口」的函数体原地换成一句提示。
   比删调用点稳——调用方还在、名字还在，不会 ReferenceError；
   而它原来调的那一串页内函数因为没人引用了，下一步可达性剥离会整簇带走。
   行数保持：函数体替换成同样多的行（首行是提示，其余补空行）。 */
function stubBodies(src, stubs) {
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script' });
  const want = new Map(stubs.map((s) => [s.name, s.label || s.name]));
  const hits = [];
  const edits = [];
  for (const n of ast.body) {
    if (n.type !== 'FunctionDeclaration' || !n.id || !want.has(n.id.name)) continue;
    const bodyStart = src.indexOf('{', n.body.start);
    const bodyEnd = n.body.end - 1;
    const seg = src.slice(bodyStart, n.body.end);
    const nl = seg.split('\n').length - 1;
    const inner = '{ return __handWebOnly(' + JSON.stringify(want.get(n.id.name)) + ');' + '\n'.repeat(nl) + '}';
    edits.push({ start: bodyStart, end: n.body.end, text: inner });
    hits.push(n.id.name);
  }
  let out = '';
  let at = 0;
  for (const e of edits.sort((a, b) => a.start - b.start)) {
    out += src.slice(at, e.start) + e.text;
    at = e.end;
  }
  out += src.slice(at);
  const missing = stubs.map((s) => s.name).filter((n) => !hits.includes(n));
  return { out, stubbed: hits, missing };
}

/* 从别的文件里被摘掉的函数：谁定义了这些名字、留下的人还在调 → 生成一段兜底 stub 贴到产物尾部 */
function stubBlockFor(names, label) {
  return names.map((n) => 'function ' + n + '(){ return __handWebOnly(' + JSON.stringify(label) + '); }').join('\n');
}

/* 一段文本里出现的「候选名字」：标识符 + 字符串字面量里的整词 */
function namesIn(node, src, bag, words) {
  const addId = (n) => { if (n && n.type === 'Identifier') bag.add(n.name); };
  const addStr = (s) => { for (const m of String(s).matchAll(/[A-Za-z_$][A-Za-z0-9_$]*/g)) words.add(m[0]); };
  (function visit(n) {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { n.forEach(visit); return; }
    if (n.type === 'Identifier') bag.add(n.name);
    if (n.type === 'Literal' && typeof n.value === 'string') addStr(n.value);
    if (n.type === 'TemplateElement') addStr(n.value && n.value.cooked);
    for (const k in n) { if (k === 'type' || k === 'start' || k === 'end' || k === 'loc') continue; visit(n[k]); }
  })(node);
}

function collect(src, corpus) {
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script' });
  const body = ast.body;
  const decls = new Map();           // name -> { start, end, node }
  const topLevel = [];               // 顶层非函数声明的节点（全是根）
  for (const n of body) {
    if (n.type === 'FunctionDeclaration' && n.id) decls.set(n.id.name, { start: n.start, end: n.end, node: n });
    else topLevel.push(n);
  }
  /* 根①：包里其它文件出现的名字（标识符或整词） */
  const otherWords = new Set();
  for (const m of corpus.matchAll(/[A-Za-z_$][A-Za-z0-9_$]*/g)) otherWords.add(m[0]);
  /* 根②：顶层语句 */
  const keep = new Set();
  const bag = new Set();
  const topWords = new Set();
  for (const n of topLevel) namesIn(n, src, bag, topWords);
  for (const id of bag) if (decls.has(id)) keep.add(id);
  for (const w of topWords) if (decls.has(w)) keep.add(w);
  /* 根③：别处的字符串里整词命中（保守：其它文件里凡是整词等于某个函数名就算根） */
  for (const name of decls.keys()) if (otherWords.has(name)) keep.add(name);

  /* 传递闭包：留下的代码里引用到的、以及留下的字符串里整词命中的，一起留 */
  const queue = [...keep];
  while (queue.length) {
    const name = queue.pop();
    const d = decls.get(name);
    if (!d) continue;
    const ids = new Set(); const strs = new Set();
    namesIn(d.node, src, ids, strs);
    for (const id of ids) if (decls.has(id) && !keep.has(id)) { keep.add(id); queue.push(id); }
    for (const w of strs) if (decls.has(w) && !keep.has(w)) { keep.add(w); queue.push(w); }
  }
  return { ast, decls, keep, topLevel };
}
/* sever：切断分流器里指向「客户没有的页」的分支（只作用于包内副本，源文件不动）。
   每条是 [说明, 正则, 替换]；替换成 `;` 保行号。命中 0 次的条目要报出来——
   主本改了结构、规则却没跟上，宁可不剥也别瞎剥。 */
function severDispatch(src, sever) {
  const applied = [];
  let out = src;
  for (const [what, re, to] of sever || []) {
    const before = out;
    out = out.replace(re, to);
    applied.push({ what, hit: out !== before });
  }
  return { out, applied };
}

function trim(src, opts) {
  const dir = opts.rootsFrom;
  const corpus = readCorpus(dir, 'popup.js');
  const sv = opts.sever && opts.sever.length ? severDispatch(src, opts.sever) : { out: src, applied: [] };
  const text = sv.out;
  if (text.split('\n').length !== src.split('\n').length) {
    return { out: src, drop: [], forced: [], kept: 0, total: 0, droppedBytes: 0, bad: [], badSites: [], parseErr: 'sever 规则改变了行数（必须整行等量替换，别跨行）', severApplied: sv.applied };
  }
  const { decls, keep } = collect(text, corpus);
  /* 强制剥离：名单里的函数不管被谁引用，都当「客户跑不到」处理；
     引用它的分支必须已经被 sever 切断，否则下面的复核会报断链并给出行号。 */
  let drop = [...decls.keys()].filter((n) => !keep.has(n));
  const forced = [];
  for (const pat of opts.forceDrop || []) {
    for (const n of decls.keys()) {
      if (keep.has(n) && pat.test(n) && !drop.includes(n)) { drop.push(n); forced.push(n); }
    }
  }
  const ranges = drop.map((n) => decls.get(n)).sort((a, b) => a.start - b.start);
  let out = '';
  let at = 0;
  for (const d of ranges) {
    out += text.slice(at, d.start);
    const nl = text.slice(d.start, d.end).split('\n').length - 1;
    out += '\n'.repeat(nl);            // 保行号：崩了堆栈还能对上源文件
    at = d.end;
  }
  out += text.slice(at);

  /* 复核：把留下的产物重新解析一遍（注释不算），被剥掉的名字只要还出现——标识符或字符串整词——就算断链，
     并且把断链落在哪一行、那一行的原文抓出来，供我写 sever 规则。 */
  let bad = [];
  let badSites = [];
  let parseErr = '';
  try {
    const kept = acorn.parse(out, { ecmaVersion: 'latest', sourceType: 'script' });
    const ids = new Set(); const strs = new Set();
    namesIn(kept, out, ids, strs);
    bad = drop.filter((n) => ids.has(n) || strs.has(n));
    const lines = out.split('\n');
    for (const n of bad) {
      const re = new RegExp('(^|[^A-Za-z0-9_$])' + n.replace(/\$/g, '\\$') + '([^A-Za-z0-9_$]|$)');
      let hits = 0;
      for (let i = 0; i < lines.length && hits < 3; i++) {
        if (lines[i].length > 400 || /^\s*$/.test(lines[i])) continue;
        if (re.test(lines[i])) { badSites.push({ name: n, line: i + 1, text: lines[i].trim().slice(0, 150) }); hits++; }
      }
    }
  } catch (e) {
    parseErr = String(e.message).slice(0, 120);
  }
  const droppedBytes = ranges.reduce((s, d) => s + (d.end - d.start), 0);
  return { out, drop, forced, kept: keep.size, total: decls.size, droppedBytes, bad, badSites, parseErr, severApplied: sv.applied };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const file = args[0];
  const src = fs.readFileSync(file, 'utf8');
  const rootsFrom = args.includes('--roots-from') ? args[args.indexOf('--roots-from') + 1] : 'web/download/_proto';
  const r = trim(src, { rootsFrom });
  const kb = (n) => (n / 1024).toFixed(0) + 'KB';
  console.log('顶层函数 %d 个｜留下 %d｜剥掉 %d 个（%s）', r.total, r.kept, r.drop.length, kb(r.droppedBytes));
  if (r.parseErr) {
    console.log('\n❌ 剥完产物解析不过：' + r.parseErr);
    process.exit(1);
  }
  if (r.bad.length) {
    console.log('\n❌ 断链：剥掉的名字仍被引用（%d 个）：\n   %s', r.bad.length, r.bad.slice(0, 40).join(', '));
    process.exit(1);
  }
  console.log('✔ 复核：剥掉的名字在留下的代码里已无引用');
  if (args.includes('--write')) {
    const to = args[args.indexOf('--write') + 1];
    fs.writeFileSync(to, r.out);
    console.log('  写出 %s（%s → %s）', to, kb(Buffer.byteLength(src)), kb(Buffer.byteLength(r.out)));
  }
  if (args.includes('--report')) console.log('  剥掉的（前 60 个）：' + r.drop.slice(0, 60).join(', '));
}

module.exports = { trim, readCorpus, stubBodies, stubBlockFor };
