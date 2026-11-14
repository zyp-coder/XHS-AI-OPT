/**
 * asset-groups.js — 「发笔记要的素材」四类口径（2026-11-09 老板定的那一版，替掉原来的五组）
 *
 * 纯数据 + 纯函数：不发请求、不碰 DOM、不写 window（popup 的 script 直接引）。
 *
 * 三样东西别混：
 *   - 18 类（asset-kinds.js）＝ AI 判「这类该不该备料」；
 *   - 4 个大类（NP_MAT_CATS）＝ 素材库怎么平铺 / 怎么筛 / 一条料归哪类，类名就是标签；
 *   - 这里这 4 组 ＝ 「发图文要什么」，只回答两件事：够不够开功能、这一题缺哪组。
 *
 * 一条素材按它归的那个大类进组（旧标签先经 npLibTag8 落到四类上）；一组有料＝至少一张照片，
 * 不设张数门槛（2026-11-10 老板定的：有一张 / 一段就够用）；库里有照片就放开「用素材发图文」。
 */

const NP_PHOTO_GROUPS = [
  { k: 'me',    n: '我本人',      d: '露不露脸都算：正脸 / 背影 / 手 / 侧面', need: 1, tags: ['我本人'] },
  { k: 'place', n: '场馆',        d: '教室、门面、器材、窗外、成品摆出来',     need: 1, tags: ['场馆'] },
  { k: 'work',  n: '现场',        d: '上课、纠正动作、陪练、施工的过程',       need: 1, tags: ['现场'] },
  { k: 'door',  n: '到店指引',    d: '门头、怎么走、停车 / 电梯、进门那一路',   need: 1, tags: ['到店指引'] },
];

/** 写法 → 这一题要用哪几组的料（清单不出图；对比改用信息卡，不占真实照片） */
const NP_PHOTO_FORM_NEEDS = {
  story:   ['work', 'place'],
  rant:    ['work', 'place'],
  qa:      ['place'],
  compare: [],
  list:    [],
};

/** 图文会改用本人照片的写法（料不够要拦）；问答/对比仍是信息卡，清单不出图 */
const NP_PHOTO_GATED_FORMS = ['story', 'rant'];
function npPhotoGatedForm(form) { return NP_PHOTO_GATED_FORMS.indexOf(String(form || '')) >= 0; }

const NP_PHOTO_GROUP_MAP = {};
NP_PHOTO_GROUPS.forEach(function (g) { NP_PHOTO_GROUP_MAP[g.k] = g; });

function npPhotoGroup(k) { return NP_PHOTO_GROUP_MAP[String(k || '')] || null; }

/** 一串标签 → 归到哪几组（旧标签先落到四类；一条可挂多组，按标签各算一份） */
function npPhotoGroupsOfTags(tags) {
  const out = [];
  (Array.isArray(tags) ? tags : []).forEach(function (t) {
    const s = (typeof npLibTag8 === 'function') ? npLibTag8(t) : String(t || '').trim();
    if (!s || s === '待分类') return;
    NP_PHOTO_GROUPS.forEach(function (g) {
      if (g.tags.indexOf(s) >= 0 && out.indexOf(g.k) < 0) out.push(g.k);
    });
  });
  return out;
}

/** 素材库里的条目 → 每组有几张
 *  只数照片（imgOnly）：视频段是拿来出片子的，不是贴图文的（账本那边另按段数结）；
 *  tagsOf(item) 由调用方给（段要连原视频的标签一起算，那是 npLibTagsAll 的事）。 */
function npPhotoCounts(items, tagsOf) {
  const out = {};
  NP_PHOTO_GROUPS.forEach(function (g) { out[g.k] = 0; });
  (Array.isArray(items) ? items : []).forEach(function (it) {
    if (!it || !it.imgOnly) return;
    let tags = [];
    try { tags = tagsOf ? (tagsOf(it) || []) : (it.tags || []); } catch (_) { tags = []; }
    npPhotoGroupsOfTags(tags).forEach(function (k) { out[k] = (out[k] || 0) + 1; });
  });
  return out;
}

/** 四组的横切面：哪组有照片、几张、能不能开会（有一组照片就开，不再凑组数） */
function npPhotoGap(counts) {
  const c = counts || {};
  const rows = NP_PHOTO_GROUPS.map(function (g) {
    const have = Math.max(0, Number(c[g.k]) || 0);
    return { k: g.k, n: g.n, d: g.d, need: g.need, have: have, full: have >= g.need, short: Math.max(0, g.need - have) };
  });
  const full = rows.filter(function (r) { return r.full; }).length;
  return { rows: rows, full: full, total: rows.length, need: 1, pass: full > 0 };
}

/** 这一题（写法）的素材比例：x＝有料的组数合计，y＝要的组数合计；miss＝缺的组名 */
function npPhotoRate(counts, form) {
  const c = counts || {};
  const need = NP_PHOTO_FORM_NEEDS[String(form || '')] || [];
  let x = 0, y = 0;
  const miss = [];
  need.forEach(function (k) {
    const g = npPhotoGroup(k);
    if (!g) return;
    const have = Math.max(0, Number(c[k]) || 0);
    x += Math.min(have, g.need);
    y += g.need;
    if (have < g.need) miss.push(g.n);
  });
  return { x: x, y: y, ok: !miss.length, miss: miss, groups: need.map(function (k) { return (npPhotoGroup(k) || {}).n; }).filter(Boolean) };
}

/** 写法不出图（清单 / 对比）→ 这条选题压根不涉及素材 */
function npPhotoFormNone(form) { return !(NP_PHOTO_FORM_NEEDS[String(form || '')] || []).length; }
