// 话题进正文自检（需求档案：资料/话题进正文-确认单-20261128.md ＋ 输出/话题进正文-demo-1128.html）
// 验四件事：
//   A 逻辑真跑：npTagsOfW／npTagsSet／npBodyTagSync 这几个函数从 popup.js 里抠出来，接真 Platforms 跑一遍
//                —— 正文末尾那行只能有一层，删一个、加一个、手改那行都得跟着对齐
//   B 三站都挂上了：④改稿（npTags）／⑤长文（npLongStepHtml＋npLongBodyHtml）／⑥片台（npDvStepHtml）各有那一栏，且进屏就画
//   C 口径没处不在：提示词里不许再残留写死的「slice(0, 8)」「3~6 个标签」这类数量
//   D 发出去算得清：四家注入器统一报 tagsOk/tagFail/tagsN → 后台收成一条 → 回执那一格画出「🏷12（芯片9·文字3）」
// 跑法：node scripts/dev/check_tags_inline.mjs
//       只验某几份：node scripts/dev/check_tags_inline.mjs extension/popup.js:extension/lib/platforms.js
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '../..');
const PAIRS = process.argv.slice(2).filter((a) => !a.startsWith('--')).length
  ? process.argv.slice(2).map((a) => {
      const [p, l] = a.split(':');
      return { popup: p, lib: l || 'extension/lib/platforms.js' };
    })
  : [
      { popup: 'extension/popup.js', lib: 'extension/lib/platforms.js' },
      { popup: 'executor/popup.js', lib: 'executor/lib/platforms.js' },
      { popup: 'web/popup.js', lib: 'web/lib/platforms.js' },
      { popup: 'web/download/_proto/popup.js', lib: 'web/download/_proto/lib/platforms.js' },
    ];
const FNS = ['npTagsBound', 'npTagsOfW', 'npTagsSet', 'npBodyTagSync', 'npTagBarHtml', 'npTagViewsSync', 'npTagRepaint', 'npTagBarPaint'];
const ERR = [];
const ok = (name, cond, extra) => { if (!cond) ERR.push(name + (extra ? '：' + extra : '')); return !!cond; };

/** 顶层 function 抠源（花括号配对，注释里的同名不算） */
function grab(src, sig) {
  const at = src.indexOf(sig);
  if (at < 0) return '';
  let depth = 0, i = src.indexOf('{', at);
  for (let k = i; k < src.length; k++) {
    if (src[k] === '{') depth++;
    else if (src[k] === '}') { depth--; if (!depth) return src.slice(at, k + 1); }
  }
  return '';
}

for (const { popup, lib } of PAIRS) {
  const tag = popup.replace(/\\/g, '/');
  let src = '';
  try { src = readFileSync(path.join(ROOT, popup), 'utf8'); } catch (_) { ok(tag + ' · 文件在', false, '读不到'); continue; }
  if (!src.includes('function npTagsSet(')) { ok(tag + ' · 有话题那一栏', false, '没找到 npTagsSet（这份还没同步？）'); continue; }
  const Platforms = require(path.join(ROOT, lib));

  const code = FNS.map((f) => grab(src, 'function ' + f + '(')).join('\n');
  const touched = FNS.filter((f) => !grab(src, 'function ' + f + '('));
  ok(tag + ' · 函数齐', !touched.length, '缺 ' + touched.join('、'));
  if (touched.length) continue;

  const mkDom = () => {
    const el = (id) => ({ id, innerHTML: '', value: '', _ls: {}, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, focus() {} });
    const box = el('npTagBar');
    const root = { querySelector: (s) => (s === '#' + box.id ? box : null), querySelectorAll: () => [], };
    return { box, root, els: { npTagBar: box } };
  };

  const run = (over) => {
    const d = mkDom();
    const note = { title: '', tags: [], draft: null };
    const w = Object.assign({
      arId: 'a1', platform: 'xhs', draft: { content: '第一段\n第二段', tags: [] }, longform: '', tags: [],
    }, over || {});
    note.draft = w.draft;
    const f = new Function('Platforms', 'esc', '_npNote', 'npPid', 'npArchiveTouch', 'document', '_npEl',
      code + '\nreturn { npTagsOfW, npTagsSet, npBodyTagSync, npTagBarPaint, npTagBarHtml, npTagViewsSync, npTagRepaint };');
    return { api: f(Platforms, (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;'), note, () => w.platform || 'xhs', () => {}, d.root, (c, id) => c.querySelector('#' + id)), w, note, dom: d };
  };

  const TWELVE = ['猫咪绝育', '宠物医院', '新手养猫', '猫粮怎么选', '猫咪疫苗', '宠物绝育前准备', '养猫成本', '杭州宠物医院', '上门喂猫', '铲屎官日常', '猫咪健康管理', '宠物避坑'];

  /* A1 一次写入：正文末尾出现且只出现一行 # */
  {
    const { api, w, note } = run();
    const got = api.npTagsSet(w, TWELVE.map((t) => '#' + t).concat(['重复词', '重复词']));
    ok(tag + ' · 洗词去重带上限', got.length === Platforms.tagCapOf('xhs') && new Set(got).size === got.length, got.length + ' 个');
    ok(tag + ' · 正文只有一行话题', (w.draft.content.match(/#/g) || []).length === got.length, w.draft.content.slice(-90));
    ok(tag + ' · 话题落在最后一段', /^#[^\s]+( #[^\s]+)*$/.test(w.draft.content.split('\n').filter((x) => x.trim()).pop() || ''));
    ok(tag + ' · 账本同步', note.tags.length === got.length && w.draft.tags.length === got.length && w.tags.length === got.length);
    api.npTagsSet(w, got);
    ok(tag + ' · 再写一次不叠层', (w.draft.content.match(/#/g) || []).length === got.length, w.draft.content.slice(-90));
  }

  /* A2 删一个 → 那行跟着少一个，别的不动 */
  {
    const { api, w } = run();
    api.npTagsSet(w, TWELVE.slice(0, 6));
    const before = w.draft.content;
    api.npTagsSet(w, TWELVE.slice(0, 6).filter((t) => t !== '宠物医院'));
    ok(tag + ' · 删一个少一个', (w.draft.content.match(/#/g) || []).length === 5 && !w.draft.content.includes('#宠物医院'), w.draft.content.slice(-60));
    ok(tag + ' · 正文段落没被碰', before.split('\n')[0] === w.draft.content.split('\n')[0]);
  }

  /* A3 长文稿同源：改话题时长文稿末尾那行也重写 */
  {
    const { api, w } = run({ longform: '长文第一段\n长文第二段' });
    api.npTagsSet(w, ['猫咪绝育', '宠物医院', '养猫']);
    ok(tag + ' · 长文稿带那行', /^#[^\s]+ #[^\s]+ #[^\s]+$/.test(w.longform.split('\n').pop()), w.longform.split('\n').pop());
    api.npTagsSet(w, ['猫咪绝育', '宠物医院']);
    ok(tag + ' · 长文稿不叠层', (w.longform.match(/#/g) || []).length === 2 && (w.longform.match(/\n#[^\n]*\n#[^\n]*/) === null), w.longform.slice(-60));
  }

  /* A4 反向：手改正文那行 → 芯片跟着变（且不回写正文，免得抢光标） */
  {
    const { api, w, note } = run();
    api.npTagsSet(w, ['猫咪绝育', '宠物医院', '养猫', '猫粮']);
    const head = w.draft.content.split('\n').slice(0, -1).join('\n');
    const hand = head + '\n\n#猫咪绝育 #宠物医院';
    const changed = api.npBodyTagSync(w, hand);
    ok(tag + ' · 手改那行认出来了', changed === true && note.tags.join(',') === '猫咪绝育,宠物医院', note.tags.join(','));
    ok(tag + ' · 认出来不回喷正文', api.npBodyTagSync(w, hand) === false);
    ok(tag + ' · 半截井号不误判', api.npBodyTagSync(w, head + '\n\n#猫咪绝育 #') === false);
    ok(tag + ' · 正文中段井号不当话题', api.npBodyTagSync(w, '# 小标题\n正文一句') === false);
  }

  /* A5 超 1000 字：队尾丢，且丢了多少要说出来 */
  {
    const { api, w } = run();
    const long = Array.from({ length: 26 }, (_, i) => '第' + (i + 1) + '段：' + '铲屎官都要过的这一关写它个几十个字凑字数'.repeat(3)).join('\n');
    w.draft.content = long;
    api.npTagsSet(w, TWELVE);
    const tail = w.draft.content.split('\n').filter((x) => x.trim()).pop();
    ok(tag + ' · 硬闸不超 1000', w.draft.content.length <= 1000, w.draft.content.length + ' 字');
    ok(tag + ' · 末尾还是话题行', /^#/.test(tail), tail.slice(0, 40));
    ok(tag + ' · 装不下要出声', !!w.draft.tagFitWarn, String(w.draft.tagFitWarn));
  }

  /* A6 那一栏 HTML：芯片数＝账本数，闲鱼不带 # */
  {
    const { api, dom, w } = run();
    api.npTagsSet(w, ['猫咪绝育', '宠物医院', '养猫']);
    api.npTagBarPaint(dom.root, w, 'npTagBar');
    ok(tag + ' · 栏里画出芯片', (dom.box.innerHTML.match(/data-ti=/g) || []).length === 3, (dom.box.innerHTML.match(/data-ti=/g) || []).length + ' 个');
    ok(tag + ' · 栏里写的是话题字样', /#猫咪绝育/.test(dom.box.innerHTML));
    const m = run({ platform: 'xianyu' });
    m.api.npTagsSet(m.w, ['二手相机', '相机回收']);
    m.api.npTagBarPaint(m.dom.root, m.w, 'npTagBar');
    ok(tag + ' · 闲鱼那栏不带 #', !/#二手相机/.test(m.dom.box.innerHTML) && /关键词/.test(m.dom.box.innerHTML), m.dom.box.innerHTML.slice(0, 120));
    ok(tag + ' · 闲鱼正文尾部也不带 #', !/#/.test(m.w.draft.content), m.w.draft.content.slice(-40));
  }
}

/* B 三站挂载（只看主本那份结构，副本按各自的站名验） */
{
  const src = readFileSync(path.join(ROOT, 'extension/popup.js'), 'utf8');
  ok('主本 · ⑤长文站挂了那栏', /return head \+ tagBar \+/.test(src) && /npTagBarHtml\(\)/.test(src));
  ok('主本 · 进 ⑤ 就画', /npBody\(container, npLongStepHtml\(_npWiz\)\); npTagBarPaint\(container, _npWiz, 'npTagBar'\);/.test(src));
  ok('主本 · ⑥片台挂了那栏', /npDvStepHtml[\s\S]{0,9000}npTagBarHtml\(\);/.test(src));
  ok('主本 · 进 ⑥ 就画', /npBody\(container, npDvStepHtml\(_npWiz\)\);\s*npTagBarPaint\(container, _npWiz, 'npTagBar'\);/.test(src));
  ok('主本 · 嵌在④的长文稿块也挂', /np-long-toout[\s\S]{0,140}npTagBarHtml\(\)/.test(src));
  ok('主本 · 档案里「直接出长文」那条也挂', /np-l-todone[\s\S]{0,140}npTagBarHtml\(\)/.test(src));
  ok('主本 · ④站那栏走同一支画笔', /function renderNpTags\(container, d\) \{[\s\S]{0,160}npTagBarPaint\(container, _npWiz, 'npTags'\)/.test(src));
  ok('主本 · 手打正文会反向同步', /t\.id === 'npResult'[\s\S]{0,200}npBodyTagWatch\(w, t\)/.test(src));
  ok('主本 · 长文框手打也反向同步', /contains\('np-long-ta'\)[\s\S]{0,260}npBodyTagWatch\(lw, t\)/.test(src));
  ok('主本 · 复制文案用幂等拼', /async function npCopyAll[\s\S]{0,700}Platforms\.withTagTail\(npPid\(w\), body, npTagsOfW\(w\)\)/.test(src));
  ok('主本 · 存档案话题不只认 _npNote', /tags: \(\(note\.tags && note\.tags\.length\) \? note\.tags : \(w\.tags \|\| d\.tags \|\| \[\]\)\)/.test(src));
  ok('主本 · AI 补配话题那颗钮在', /np-tag-ai[\s\S]{0,80}npTagAskAi/.test(src) && /action: 'genNoteTags'/.test(src));
}

/* C 数量口径别再各处写死（本机内核 + 云端内核都要过——网页那台发布是云端跑的） */
const KERNELS = ['extension/background.js', 'server/bg/background.js'];
for (const kf of KERNELS) {
  const bg = readFileSync(path.join(ROOT, kf), 'utf8');
  const t = kf.replace(/\.js$/, '');
  ok(t + ' · 没有 slice(0, 8) 剪话题', !/tags[\s\S]{0,12}?\.slice\(0, 8\)/.test(bg), '还留着 slice(0, 8)');
  ok(t + ' · 没有 slice(0, 4) 剪话题', !/tags\.slice\(0, 4\)/.test(bg), '还留着 slice(0, 4)');
  ok(t + ' · 提示词不再写「3~6 个标签」', !/3~6 个/.test(bg) && !/5~8 个/.test(bg), '还有写死的数量');
  /* 出稿那几发各挂各的：本机内核 7 发（含 IP 稿／引流多版／选题picked），云端内核只有 4 发（那三发本机独有） */
  const needTagRules = kf.startsWith('server/') ? 4 : 6;
  ok(t + ' · 每发出稿都取同一口径', (bg.match(/Platforms\.tagRuleOf\(/g) || []).length >= needTagRules,
    (bg.match(/Platforms\.tagRuleOf\(/g) || []).length + ' 处（应有 ≥' + needTagRules + '）');
  ok(t + ' · 补配话题那一发已挂路由', /genNoteTags: \(data\) =>/.test(bg));
  ok(t + ' · 注入发布器前先剥那行', /function _npPubFillArgs[\s\S]{0,400}Platforms\.stripTagTail/.test(bg));
  ok(t + ' · 长文那一发也带上话题', /function genNoteLongformBg[\s\S]{0,4000}Platforms\.withTagTail/.test(bg));
  ok(t + ' · 出稿那几版话题拼进正文', /fitTagTail\(pid, rawBody/.test(bg) || /Platforms\.fitTagTail/.test(bg), '没走 fitTagTail');
}

/* D 发布侧回执：注入器报的数一路带到回执那一格，中间不许掉 */
{
  const pa = readFileSync(path.join(ROOT, 'extension/lib/pub-adapt.js'), 'utf8');
  const src = readFileSync(path.join(ROOT, 'extension/popup.js'), 'utf8');

  /* D1 四家注入器统一口径：都报 tagsOk / tagFail / tagsN */
  ['NPA_XHS_FILL', 'NPA_XHS_LONG', 'NPA_DY_FILL', 'NPA_CH_FILL'].forEach((fn) => {
    const body = grab(pa, 'const ' + fn + ' = function');
    const has = (re) => (body.match(re) || []).length;
    ok('注入器 · ' + fn + ' 报话题数', has(/tagsOk:/) && has(/tagFail:|tagsFail:/) && has(/tagsN:/) && has(/return \{ ok: true/), '返回里没带 tagsOk/tagFail/tagsN');
    ok('注入器 · ' + fn + ' 那句话统一', /个：芯片落上[\s\S]{0,80}个、纯文字带上/.test(body) && /全成芯片了/.test(body), '回执那句不一致');
  });
  ok('注入器 · 视频号那句不污染 warn', /if \(tagLine\) warn\.push\(tagLine\);\s*return \{ ok: true, warn: warn, tagsOk:/.test(pa),
    '话题那句要在标题兜底之后才压进 warn（否则每条都会重复贴标题）');

  /* D2/D3 两份内核各跑一遍：本机发＋云端发同一条路 */
  for (const kf of KERNELS) {
  const bg = readFileSync(path.join(ROOT, kf), 'utf8');
  const bt = kf.replace(/\.js$/, '');
  /* D2 background 里那段汇总——真跑一遍 */
  const statSrc = grab(bg, 'function _npPubTagStat(');
  const lineSrc = grab(bg, 'function _npPubTagLine(');
  ok(bt + ' · 有 _npPubTagStat', !!statSrc && !!lineSrc);
  if (statSrc && lineSrc) {
    const f = new Function(statSrc + '\n' + lineSrc + '\nreturn { _npPubTagStat, _npPubTagLine };');
    const { _npPubTagStat, _npPubTagLine } = f();
    const s1 = _npPubTagStat({ tagsOk: 9, tagFail: ['养猫', '铲屎官', '避坑'], tagsN: 12 }, { tagFitWarn: '正文装不下，丢了 2 个话题：同城、探店' });
    ok(bt + ' · 落账结构对', s1 && s1.n === 12 && s1.chip === 9 && s1.plain === 3 && s1.words.join() === '养猫,铲屎官,避坑' && /丢了 2 个/.test(s1.fit), JSON.stringify(s1));
    ok(bt + ' · 说人话那句带落差', /话题 12 个：芯片 9 个、纯文字 3 个（养猫、铲屎官、避坑）/.test(_npPubTagLine(s1)), _npPubTagLine(s1));
    const s2 = _npPubTagStat({ tagsOk: 6, tagFail: [], tagsN: 6 }, {});
    ok(bt + ' · 全成芯片不报错', s2 && s2.plain === 0 && _npPubTagLine(s2) === '话题 6 个全成芯片', _npPubTagLine(s2));
    ok(bt + ' · 没带话题就不占格子', _npPubTagStat({ tagsOk: 0, tagFail: [], tagsN: 0 }, {}) === null && _npPubTagLine(null) === '');
    /* 旧字段名 tagsFail 也得认（三份副本先后同步期间不能哑掉） */
    const s3 = _npPubTagStat({ tagsOk: 4, tagsFail: ['x', 'y'], tagsN: 6 }, null);
    ok(bt + ' · 认旧字段名', s3 && s3.plain === 2 && s3.chip === 4, JSON.stringify(s3));
  }
  /* D3 四条发布路线都把 stat 交出去，回执条目收下，覆盖式补发不丢 */
  ['_npPubBgRunXhs', '_npPubBgRunDouyin', '_npPubBgRunChannels', '_npPubBgRunLong'].forEach((fn) => {
    const body = grab(bg, 'async function ' + fn + '(');
    ok(bt + ' · ' + fn + ' 带出 tags', /tags: tagStat/.test(body) && /const tagStat = _npPubTagStat\(/.test(body), '没把话题落点交出去');
  });
  ok(bt + ' · 回执条目落 tags', /if \(oc\.tags && entry\[pid\]\) entry\[pid\]\.tags = oc\.tags;/.test(bg));
  ok(bt + ' · 核收覆盖时留住 tags', /!oc\.tags && old && old\.tags\) oc\.tags = old\.tags/.test(bg));
  ok(bt + ' · 长文那句不再自说一套', !/const tagTxt =/.test(bg) && /_npPubTagLine\(tagStat\)/.test(bg));
  ok(bt + ' · 适配稿末尾也拼那行', /_npPubBgAdapt[\s\S]{0,3000}Platforms\.withTagTail\(pid/.test(bg));
  }

  /* D4 回执那一格真跑：有落差要出 ⚠ */
  const cellSrc = grab(src, 'function npPubTagCellHtml(');
  ok('主本 · 有 npPubTagCellHtml', !!cellSrc);
  if (cellSrc) {
    const g = new Function('npArAttr', cellSrc + '\nreturn npPubTagCellHtml;')((x) => String(x).replace(/"/g, '&quot;'));
    ok('主本 · 没话题不出格', g(null) === '' && g({ n: 0 }) === '');
    const clean = g({ n: 10, chip: 10, plain: 0, words: [], fit: '' });
    ok('主本 · 全芯片只报个数', /🏷10/.test(clean) && !/⚠/.test(clean) && !/（芯片/.test(clean), clean);
    const soft = g({ n: 12, chip: 9, plain: 3, words: ['养猫', '铲屎官', '避坑'], fit: '正文装不下，丢了 2 个话题' });
    ok('主本 · 有落差标 ⚠', /⚠🏷12（芯片9·文字3）/.test(soft), soft);
    ok('主本 · 哪几个没点成写在 tooltip', /养猫、铲屎官、避坑/.test(soft) && /丢了 2 个话题/.test(soft), soft);
  }
  ok('主本 · 回执那格挂上了', /function npPubLogRowHtml[\s\S]{0,1400}st\.ok[\s\S]{0,400}\+ tagCell \+ '<\/span>'/.test(src));
  ok('主本 · 等你点发布那格也挂', /if \(st\.pending\)[\s\S]{0,300}\+ tagCell \+ '<\/span>'/.test(src));

  /* D5 在线台（web 那份）同一格也要挂——发布是云端跑的，回执在那儿看 */
  const wsrc = readFileSync(path.join(ROOT, 'web/popup.js'), 'utf8');
  ok('在线台 · 有 npPubTagCellHtml', /function npPubTagCellHtml\(tags\) \{[\s\S]{0,900}🏷' \+ n/.test(wsrc));
  ok('在线台 · 回执两格都挂', (wsrc.match(/\+ tagCell \+ '<\/span>'/g) || []).length >= 2,
    (wsrc.match(/\+ tagCell \+ '<\/span>'/g) || []).length + ' 处');
}

if (ERR.length) { console.log('❌ 没过 ' + ERR.length + ' 处：\n  - ' + ERR.join('\n  - ')); process.exit(1); }
console.log('✅ 话题进正文：' + PAIRS.length + ' 份副本逻辑真跑 + 三站挂载 + 口径收口 + 发布回执 全过');
