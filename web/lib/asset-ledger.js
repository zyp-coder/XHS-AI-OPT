/**
 * asset-ledger.js — 素材账（2026-11-09 老板要的那张统计表；四类改版后按视频段数结账）
 *
 * 纯数据 + 纯函数：不发请求、不碰 DOM、不写 window（popup 的 script 直接引；Node 里也能直接跑）。
 *
 * 三样东西别混：
 *   - 4 组（asset-groups.js）＝「发图文要什么」，那一层只数照片；
 *   - 4 个大类（asset-kinds.js NP_MAT_CATS）＝料怎么摆、怎么筛、这一页怎么结账；
 *   - 露脸（clip.face）＝这条料能不能让人认出是你 / 你的客人：'ok' 可露脸 / 'no' 不露脸 / 空 还没标。
 *     跟 fo（那是地点：📍待标 / 场地名）不是一回事，别拿 fo 当授权。
 *
 * 案例出的是视频，所以「够不够」按视频段数算（主数字），照片只进照片数：
 *   工作地点（place）≥1、引题（me）≥1、内容段（work）≥1 才放行；到店指引（door）缺了只提示、不挡。
 *
 * 「用过哪几篇」两路并起来看：
 *   - usedBy / usedByName 是「现在正占着」的一段，发完 / 撤下来自动放；
 *   - note.asm.libClips[].clipId、note.shots.items[].imgClip、note.shots.cv.imgClip 是落进档案的引用，
 *     只有这些才算真用过。没落档的半成品不进屋。
 */

const NPL_FACE_TEXT = { ok: '可露脸', no: '不露脸', ask: '还没标' };
const NPL_FACE_ORDER = ['ok', 'no', 'ask'];
/** 案例成片必须有的三类（按类 id）；door 只提示不挡 */
const NPL_SEG_GATE = ['place', 'me', 'work'];

/** 一条料的露脸标记：只认 ok / no，其它一律当「还没标」 */
function npLedgerFaceOf(clip) {
  const f = String((clip && clip.face) || '');
  return (f === 'ok' || f === 'no') ? f : '';
}

/** 标一下：还没标 → 可露脸 → 不露脸 → 还没标（点一下换一档，不弹窗） */
function npLedgerFaceNext(cur) {
  const f = String(cur || '');
  return f === '' ? 'ok' : (f === 'ok' ? 'no' : '');
}

/** 这一篇用掉了哪几条料（段＋照片）：只在档案里落过的才算 */
function npLedgerNoteClips(note) {
  const out = [];
  const push = function (id) {
    const s = String(id || '');
    if (s && out.indexOf(s) < 0) out.push(s);
  };
  const asm = note && note.asm;
  if (asm && Array.isArray(asm.libClips)) asm.libClips.forEach(function (r) { push(r && r.clipId); });
  const sh = note && note.shots;
  if (sh && typeof sh === 'object') {
    if (sh.cv && sh.cv.imgClip) push(sh.cv.imgClip);
    (Array.isArray(sh.items) ? sh.items : []).forEach(function (i) { if (i && i.imgClip) push(i.imgClip); });
  }
  return out;
}

/** 料 id → 用过它的笔记 [{id,title,status,at}]（同一篇只算一次） */
function npLedgerUses(notes) {
  const map = {};
  (Array.isArray(notes) ? notes : []).forEach(function (n) {
    if (!n || !n.id) return;
    const at = Number(n.updatedAt || n.at || n.savedAt || 0) || 0;
    npLedgerNoteClips(n).forEach(function (cid) {
      (map[cid] = map[cid] || []).push({
        id: String(n.id),
        title: String(n.title || '没起名的一篇'),
        status: String(n.status || ''),
        at: at
      });
    });
  });
  return map;
}

/** 一条料归哪个大类：老标签经 npMatCatOfTags 落到四类；认不出返回空串＝待分类 */
function npLedgerCatOf(tags) {
  if (typeof npMatCatOfTags === 'function') return npMatCatOfTags(tags) || '';
  const gs = (typeof npPhotoGroupsOfTags === 'function') ? npPhotoGroupsOfTags(tags) : [];
  return gs[0] || '';
}

/**
 * 四类结账。
 * opts = {
 *   clips:  要数的料（调用方已按「库里摊得出来」筛过：照片＋原视频还在的段）；
 *   tagsOf: function(clip) → 这条料带的标签（段要连原视频的标签一起算，那是 npLibTagsAll 的事）；
 *   notes:  全部档案，用来算「用过哪几篇」；
 *   uses:   也可以直接把 npLedgerUses(notes) 的结果传进来（省一遍扫描）。
 * }
 * 返回 { rows:[{k,n,d,beat,need,segNeed,photos,segs,face:{ok,no,ask},have,full,short,gate,used,locked,items}],
 *        total:{...}, caseOk, caseMiss:[类名] }
 *   have＝这一类的视频段数（主数字）；need 仍是「发图文要几张照片」，两回事分开看。
 */
function npLedgerRows(opts) {
  const o = opts || {};
  const clips = (Array.isArray(o.clips) ? o.clips : []).filter(Boolean);
  const groups = (typeof NP_PHOTO_GROUPS !== 'undefined' && Array.isArray(NP_PHOTO_GROUPS)) ? NP_PHOTO_GROUPS : [];
  const tagsOf = (typeof o.tagsOf === 'function') ? o.tagsOf : function (c) { return (c && c.tags) || []; };
  const uses = o.uses || npLedgerUses(o.notes);
  const byGroup = {};
  groups.forEach(function (g) {
    const cat = (typeof npMatCatHit === 'function' && npMatCatHit(g.tags && g.tags[0])) || null;
    byGroup[g.k] = {
      k: g.k, n: g.n, d: g.d, beat: (cat && cat.beat) || '', need: g.need, tags: (g.tags || []).slice(),
      segNeed: 1,
      photos: 0, segs: 0, face: { ok: 0, no: 0, ask: 0 },
      used: [], locked: [], items: []
    };
  });
  clips.forEach(function (c) {
    let tags = [];
    try { tags = tagsOf(c) || []; } catch (_) { tags = []; }
    const k = npLedgerCatOf(tags);
    const r = byGroup[k];
    if (!k || !r) return;
    const faceKey = npLedgerFaceOf(c) || 'ask';
    r.items.push(c);
    if (c.imgOnly) r.photos++; else r.segs++;
    r.face[faceKey] = (r.face[faceKey] || 0) + 1;
    (uses[String(c.id)] || []).forEach(function (u) {
      if (!r.used.some(function (x) { return String(x.id) === String(u.id); })) r.used.push(u);
    });
    if (c.usedBy) r.locked.push({ id: String(c.id), name: String(c.name || c.src || '一段'), note: String(c.usedByName || '另一条笔记') });
  });
  const rows = groups.map(function (g) { return byGroup[g.k]; }).filter(Boolean).map(function (r) {
    r.used.sort(function (a, b) { return (Number(b.at) || 0) - (Number(a.at) || 0); });
    r.locked.sort(function (a, b) { return String(a.note).localeCompare(String(b.note)); });
    const segs = r.segs;
    return Object.assign({}, r, {
      have: segs,
      full: segs >= r.segNeed,
      short: Math.max(0, r.segNeed - segs),
      gate: NPL_SEG_GATE.indexOf(r.k) >= 0
    });
  });
  const seen = {};
  rows.forEach(function (r) { r.used.forEach(function (u) { seen[String(u.id)] = 1; }); });
  const sum = function (fn) { return rows.reduce(function (s, r) { return s + fn(r); }, 0); };
  const tally = { ids: {}, photos: {}, segs: {}, face: { ok: {}, no: {}, ask: {} }, untagged: 0 };
  clips.forEach(function (c) {
    let tags = [];
    try { tags = tagsOf(c) || []; } catch (_) { tags = []; }
    if (!npLedgerCatOf(tags)) { tally.untagged++; return; }
    tally.ids[String(c.id)] = 1;
    (c.imgOnly ? tally.photos : tally.segs)[String(c.id)] = 1;
    tally.face[npLedgerFaceOf(c) || 'ask'][String(c.id)] = 1;
  });
  const caseMiss = rows.filter(function (r) { return r.gate && !r.full; }).map(function (r) { return r.n; });
  return {
    rows: rows,
    caseOk: !caseMiss.length,
    caseMiss: caseMiss,
    total: {
      items: Object.keys(tally.ids).length,
      photos: Object.keys(tally.photos).length,
      segs: Object.keys(tally.segs).length,
      untagged: tally.untagged,
      faceOk: Object.keys(tally.face.ok).length,
      faceNo: Object.keys(tally.face.no).length,
      faceAsk: Object.keys(tally.face.ask).length,
      full: rows.filter(function (r) { return r.full; }).length,
      need: 1,
      usedNotes: Object.keys(seen).length,
      locked: sum(function (r) { return r.locked.length; })
    }
  };
}
