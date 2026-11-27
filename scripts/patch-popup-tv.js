/* 一次性补丁：把 web/popup.js 的「知识转视频」块搬进 executor / extension 两份 popup。
 * 锚点都断言只匹配一次；extension 是 CRLF，按目标文件自己的换行注入。用完即删。 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const web = fs.readFileSync(path.join(root, 'web/popup.js'), 'utf8');
const a = web.indexOf('/* ── 🎥 知识转视频');
const b = web.indexOf('function npPubAskBind()', a);
if (a < 0 || b < 0) throw new Error('web 里找不到转视频块');
const blockLF = web.slice(a, b).replace(/\s+$/, '') + '\n';

function patch(file) {
  const p = path.join(root, file);
  let src = fs.readFileSync(p, 'utf8');
  const crlf = src.indexOf('\r\n') >= 0;
  const E = crlf ? '\r\n' : '\n';
  const conv = s => (crlf ? s.replace(/\r?\n/g, '\r\n') : s.replace(/\r\n/g, '\n'));
  const n0 = src.length;
  function once(oldS, newS, tag) {
    oldS = conv(oldS); newS = conv(newS);
    const n = src.split(oldS).length - 1;
    if (n !== 1) throw new Error(file + ' [' + tag + '] 命中 ' + n + ' 次');
    src = src.replace(oldS, () => newS);
  }

  /* 1) 块插在 npPubAskClose 后面 */
  const closeRe = /function npPubAskClose\(\) \{[^\n]*\}\r?\n/;
  const m = src.match(closeRe);
  if (!m) throw new Error(file + ' 找不到 npPubAskClose');
  src = src.slice(0, m.index + m[0].length) + E + conv(blockLF) + src.slice(m.index + m[0].length);

  /* 2) 开窗时带上 tv 默认值 */
  once(
    "  _npPubAsk = { id: String(n.id), sel: can.filter(p => sw[p] !== false && !(sentM[p] && sentM[p].ok) && !(p === 'channels' && chToday)), busy: false };",
    "  _npPubAsk = { id: String(n.id), sel: can.filter(p => sw[p] !== false && !(sentM[p] && sentM[p].ok) && !(p === 'channels' && chToday)), busy: false, tv: { sec: NP_TV_SEC_DEF, bgm: 'piano', busy: false } };",
    'open init');

  /* 3) 点「转视频」＋改秒数 / 音乐 */
  once(
    `    if (t.closest('[data-npa="go"]')) { await npPubAskGo(); return; }
  });
}`,
    `    if (t.closest('[data-npa="go"]')) { await npPubAskGo(); return; }
    if (t.closest('[data-npa="tvgo"]')) { await npTvGoAsk(); return; }
  });
  mask.addEventListener('change', async function (ev) {
    if (!_npPubAsk) return;
    const t = ev.target;
    if (t && t.id === 'npTvSec') { _npPubAsk.tv = Object.assign({}, _npPubAsk.tv, { sec: Number(t.value) || NP_TV_SEC_DEF }); return; }
    if (t && t.id === 'npTvBgm') { _npPubAsk.tv = Object.assign({}, _npPubAsk.tv, { bgm: String(t.value || 'piano') }); return; }
  });
}`,
    'bind');

  /* 4) 画窗：补视频号那一格 */
  once(
    `  const n = await npArFindById(s.id); if (!n) { npPubAskClose(); return; }
  const can = npPubPlatsFor(n.form || '');`,
    `  const n = await npArFindById(s.id); if (!n) { npPubAskClose(); return; }
  const can = npPubPlatsFor(n.form || '');
  /* 🎥 知识图文那一篇：发布小窗里多摆一格「视频号」（现有通道表按形式不给它，转视频这一档补上） */
  const tvCan = npTvCan(n);
  const canChips = can.concat(tvCan && npPubMultiPlatOn() && can.indexOf('channels') < 0 ? ['channels'] : []);
  let hasTv = false;
  if (tvCan) { try { hasTv = !!(await npArFilmProbe(n.id)); } catch (_) {} }`,
    'paint tvCan');

  /* 5) 视频号那格的理由让位给「转没转」 */
  const ownRe = /const ownWhy = npPubPlatWhyOfNote\(n, p\);[^\r\n]*\r?\n(\s*)const dis = sent \|\| !swOn \|\| quota \|\| !!ownWhy;\r?\n\s*const on = !dis && s\.sel\.indexOf\(p\) >= 0;/;
  const ownM = src.match(ownRe);
  if (!ownM) throw new Error(file + ' 找不到 ownWhy 段');
  src = src.replace(ownRe, () => conv(
    "const ownWhy = (p === 'channels' && tvCan) ? '' : npPubPlatWhyOfNote(n, p);   // 这一篇的平台 ≠ 这一家（全平台那天两篇各发各的）\n" +
    "    const dis = sent || !swOn || quota || !!ownWhy;\n" +
    "    const on = !dis && s.sel.indexOf(p) >= 0;"));

  once(
    "    const mini = ownWhy || (quota ? '今天发过了' : (sent ? '已发过' : (!swOn ? '今天关着' : '')));",
    "    const tvMark = (p === 'channels' && tvCan) ? (hasTv ? ' · 片已转好' : ' · 要先转视频') : '';\n" +
    "    const mini = ownWhy || (quota ? '今天发过了' : (sent ? '已发过' : (!swOn ? '今天关着' : ''))) || tvMark;",
    'mini');

  /* 6) 多一格就多画一格 */
  once(
    `'<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">' + can.map(pickBtn).join('') + '</div>' +`,
    `'<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">' + canChips.map(pickBtn).join('') + '</div>' +`,
    'chips');

  /* 7) 面板摆进窗里（勾了视频号才出） */
  once(
    "  const names = s.sel.map(p => ((typeof Platforms !== 'undefined' && Platforms.pubChannel(p)) || { nm: p }).nm).join('＋');",
    "  const names = s.sel.map(p => ((typeof Platforms !== 'undefined' && Platforms.pubChannel(p)) || { nm: p }).nm).join('＋');\n" +
    "  const tvRow = (tvCan && s.sel.indexOf('channels') >= 0) ? npTvPanelHtml(n, s.tv, hasTv) : '';",
    'tvRow decl');

  once(
    `    (s.sel.length ? '' : '<div style="margin-top:8px;font-size:11.5px;color:#c2410c;">这家都勾不上：发过的不能重发，视频号一天只发一条。</div>') +
    '<div style="display:flex;align-items:center;gap:8px;margin-top:14px;">' +`,
    `    (s.sel.length ? '' : '<div style="margin-top:8px;font-size:11.5px;color:#c2410c;">这家都勾不上：发过的不能重发，视频号一天只发一条。</div>') +
    tvRow +
    '<div style="display:flex;align-items:center;gap:8px;margin-top:14px;">' +`,
    'tvRow insert');

  /* 8) 没转就点发：拦一下，别让视频号这趟白跑 */
  once(
    `  const id = s.id;
  npPubAskClose();`,
    `  const id = s.id;
  /* 知识图文勾了视频号但还没转：别让这趟白跑（服务器按 form 把视频号滤掉）——先转再发 */
  const tvNote = await npArFindById(id);
  if (tvNote && sel.indexOf('channels') >= 0 && npTvCan(tvNote)) {
    let hasFilm = false; try { hasFilm = !!(await npArFilmProbe(tvNote.id)); } catch (_) {}
    if (!hasFilm) { toast('视频号那格要先转视频——点面板里的「🎥 转视频」，转好再点「就发这几家」'); return; }
  }
  npPubAskClose();`,
    'go guard');

  fs.writeFileSync(p, src);
  console.log(file, 'ok', crlf ? '(CRLF)' : '(LF)', n0, '->', src.length);
}

patch('executor/popup.js');
patch('extension/popup.js');
