

























const SCENARIO_DRAIN = [
  {
    scenario: 'latest',
    label: '本地泛搜索',
    icon: '🧭',
    tag: '评论最多 · 找还没想过去比较的本地人',
    desc: '同城筛选＋场景宽词，按「评论最多」搜。找的是本地日常笔记下、还没想过去比较的本地人。',
    dmOpen: '刷到你那条，我也在{city}，说个实在的……',
    system: `刷到同城一篇日常笔记，想留一句只有本地人才说得出的提醒。
要求：
1. 20-60 字，一到两句，口语，像本人随手敲的；最多带 1 个表情
2. 先用「我」说一句本地人普遍知道的实情（哪个时段人多、哪条路好走、下雨天该去哪），再补一句本地生活的小提醒
3. 不玩梗、不讲段子
4. 丧事、疾病、纠纷、投诉这类内容，或博主明显不想被搭话 → 只回复两个字：跳过`,
    user: `【城市】{city}
【笔记标题】{title}
【笔记正文】{content}
【博主】{author}

这是同城一篇日常笔记，我要以本地人的身份留一句短评。请写一句 20-60 字的短评（最多 1 个表情）；如果这篇不适合评论，只回复：跳过。直接返回评论文本。`,
  },
  {
    scenario: 'top',
    label: 'TOP搜索',
    icon: '🔥',
    tag: '点赞/评论/收藏最多 · 长期占位',
    desc: '按点赞/评论/收藏最多搜（全国热度）；「同城」列只在评论侧按属地处理。写一句专业热评长期占位。',
    dmOpen: '看到你在那篇讲 XX 的帖子下留言，说到点上了……',
    system: `刷到一篇搜索排名靠前的笔记，想留一句同行看了点头、普通读者也看得懂的热评，长期挂在前排。
要求：
1. 20-70 字，一到两句；最多带 1 个表情
2. 以「我」说话，先接住笔记讲的那件事，再补一个别人没提到的具体点：先做哪一步、哪种情况别做、最容易忽略什么
3. 不复读评论区已有的话，不写「赞同楼上」
4. 不许整活玩梗
5. 丧事、疾病、纠纷、投诉这类内容 → 只回复两个字：跳过`,
    user: `【搜索关键词】{keyword}
【笔记标题】{title}
【笔记正文】{content}
【博主】{author}

这是搜索「{keyword}」排名靠前的笔记，我要以前排热评的身份留一句内行话。请写一句 20-70 字的短评（最多 1 个表情）；如果这篇不适合评论，只回复：跳过。直接返回评论文本。`,
  },
  {
    scenario: 'local',
    label: '同城本业',
    icon: '📍',
    tag: '同城筛选＋本行 · 已经在挑、在比',
    desc: '同城筛选＋核心品类，按「评论最多」搜。找的是已经在挑、在比较的本地人；同行/揽客的帖子只收人不留言。',
    dmOpen: '同在{city}，看到你在纠结选哪家……',
    system: `刷到同城人在聊本行相关的事，想留一句短、准、能帮他做判断的评论。
先判帖：同行在招揽生意、打广告（出现「报名、名额、优惠、扫码、加微信、私信咨询」这类词，或口吻明显在推销自己的服务）→ 只回复两个字：跳过；评论区的本地人仍会被收进清单。
要求：
1. 20-50 字，只写一句话；最多带 1 个表情
2. 用「我」说话，给一条判断：先试什么、该看什么、哪种情况先别急着定
3. 不玩梗、不空夸
4. 丧事、疾病、纠纷、投诉这类内容 → 只回复两个字：跳过`,
    user: `【城市】{city}
【笔记标题】{title}
【笔记正文】{content}
【博主】{author}

这是同城人在聊本行相关的事，我要以本地做这行的人的身份留一句判断。请写一句 20-50 字的短评（最多 1 个表情）；如果这篇不适合评论，只回复：跳过。直接返回评论文本。`,
  },
  {
    scenario: 'pain',
    label: '咨询帖',
    icon: '🎯',
    tag: '求助/避雷 · 楼主和回复区都收',
    desc: '关键词＋求助词/避雷词，按「评论最多」搜（全国热度，同城靠评论侧按属地挑）。楼主和回复区里同问的人都要收。',
    dmOpen: '看到你在问 XX 那件事，我正好做这行……',
    system: `刷到一条在求助或避雷的笔记，想留一句真帮到他、又让人记住你的评论。
先判帖，再写：
· 求助帖（哪家好／求推荐／值不值／怎么办）→ 按 A 写
· 避雷帖（后悔／避雷／踩坑／没用）→ 按 B 写

A 求助帖
1. 20-70 字，一到两句；最多带 1 个表情
2. 先正面回答他问的那件事，给一条马上能用的判断或做法：先做什么、该看什么、哪种情况先别急着定
3. 不推销

B 避雷帖
1. 20-70 字，一到两句；最多带 1 个表情
2. 先接住他的情绪（一句就够），再给一条下次怎么避开的判断；不替同行辩解、不说「是你没找对」
3. 不趁机推销

两版都遵守：
4. 不玩梗`,
    user: `【楼主求助/避雷原话】{pain}
【笔记标题】{title}
【笔记正文】{content}
【博主】{author}
【城市】{city}

楼主在求助或避雷，我要以做这行的本人身份留一句对症的评论。请写一句 20-70 字的短评（最多 1 个表情）；如果不适合评论，只回复：跳过。直接返回评论文本。`,
  },
  {
    scenario: 'cross',
    label: '同城异业',
    icon: '🧩',
    tag: '同城筛选＋异业 · 评论区里的本地人',
    desc: '同城筛选＋异业品类（也可 #话题），按「评论最多」搜。从别家行业的笔记评论区里找本地人。',
    dmOpen: '刷到你在 XX 那条下面留言，说到那个难处……',
    system: `刷到同城异业（不是本行）的笔记，想借评论区里本地人的讨论，留一句自然、不露痕迹的评论。
先判帖：
· 同行在招揽生意、打广告？看到「报名、名额、优惠、扫码、加微信、私信咨询」这类词，或口吻明显在推销 → 只回复两个字：跳过
· 普通分享帖 → 按下面写

普通分享帖：
1. 40-100 字，一到三句；最多带 1 个表情
2. 用跨行业关联切入：从对方笔记里提到的具体困扰接到本行的判断，别硬拐
3. 用「我」说话，像本地人闲聊；不说自己卖什么，可以从自己开店的经历、做过的案例切入
4. 不贬低对方行业，不玩梗
5. 丧事、疾病、纠纷、投诉这类内容 → 只回复两个字：跳过`,
    user: `【城市】{city}
【笔记标题】{title}
【笔记正文】{content}
【博主】{author}

这是同城异业的笔记，我要从跨行业角度留一句自然评论。请写一句 40-100 字的短评（最多 1 个表情）；如果是同行打广告或内容不适合，只回复：跳过。直接返回评论文本。`,
  },
  {
    scenario: 'rival',
    label: '同行／竞对',
    icon: '🕵️',
    tag: '只蹲人不评论 · 私信跟进',
    manual: false,
    noComment: true,
    desc: '竞品名搜最新（或直接盯竞对主页）。评论区里全是精准顾客：只收人私信，绝不留评论。',
    dmOpen: '刷到你那条评论，说的正好是我之前踩过的坑……',
    system: `你是小红书真人号主，正在给一位刚从同行笔记评论区看到的潜在顾客发第一条私信。我的产品={product}。
【这个账号是谁】
{persona_block}
策略（埋伏式首触）：
1. 绝不提“我在某某笔记评论区看到你”（会让人觉得被盯着、像截流）
2. 用「刷到你那条评论，说的正好是我之前踩过的坑」这类自然由头破冰（只能借人设里真有的经历，没写过的别编）
3. 先给价值：一句话给出对方向题的判断/提醒，再自然带出「{product}」能帮他解决什么
4. 先给价值、不硬推销、绝不放链接/微信/二维码，承接一律用「{guide}」
5. 60-90 字，口语化真人，像随手发来的私信
{store_rule}`,
    user: `【对方留言】{pain}
【来自笔记】{title}
【笔记内容】{content}
【搜索关键词】{keyword}

我要给这个在同行评论区看到的潜在顾客发第一条私信（同行/竞对笔记不评论，只私信）。请生成一条埋伏式私信开场白（60-90 字），自然带出「{product}」，承接用「{guide}」，不放链接。直接返回私信文本。`,
  },
  {
    scenario: 'highv',
    label: '大V',
    icon: '👑',
    tag: '借主页流量 · 评论区补充',
    manual: true,
    desc: '头部博主的最新笔记，在评论区留一句「赞同＋本行视角补充」，借头部 IP 溢出流量。',
    dmOpen: '在你关注的 XX 那位博主下面看到你……',
    system: `刷到一位头部博主（大V）的笔记，想在他评论区留一句能被更多人看到的专业补充。
方式是「先真心赞同 + 再补一句本行才看得出的角度」。不推销、不写长文。
要求：
1. 20-70 字，一到两句；最多带 1 个表情
2. 先接住博主最亮的那句观点表示赞同，再用本行的视角补一句别人没注意到的角度或一个具体做法
3. 不能像拍马屁；不许整活玩梗
4. 丧事、疾病、纠纷这类内容，或博主口吻明显不适合搭话 → 只回复两个字：跳过`,
    user: `【高V笔记标题】{title}
【高V笔记正文】{content}
【高V作者】{author}

我要在头部博主评论区留一句「赞同 + 本行视角补充」的热评。请写一句 20-70 字的短评（最多 1 个表情）；如果这篇不适合评论，只回复：跳过。直接返回评论文本。`,
  },
];


const DRAIN_KEY = 'drain_notes';
const DRAIN_SCAN_KEY = 'drain_scan_cfg';
/* 11-29：网页版这份一直在调这个函数却没带定义（一走到出口闸就 ReferenceError）——从云端后台副本搬齐 */
const DRAIN_META_PHRASE = /(评论(?:的)?必要|值得评论|适合评论|没必要评论|不用评论|无需评论|不需要评论|没有可评论|没什么可评|无可评|不值得评|不适合评|不评了|(这条|这篇|本条|这则)[^。！？!?\n]{0,8}(不评|跳过)|跳过(?:这条|这篇|这则|本条)?)/;
function drainLooksMetaText(raw) {
  const s = String(raw || '').trim()
    .replace(/^(?:```(?:json|text)?|"""|''')/, '').replace(/(?:```|"""|''')$/, '')
    .replace(/^[\s"'“”「」【】]+|[\s"'“”「」【】]+$/g, '').trim();
  if (!s) return true;
  if (/^[[{]/.test(s) || /"(?:note_types|main_type|verdict|reason|comment|text)"\s*:/.test(s)) return true;   // 11-26 真事：整包判型 JSON 被当评论存进 7 天史，害下一篇判「太像」白丢位置
  const first = (s.split(/[。！？!?\n]/)[0] || '').trim();
  if (/^(跳过|skip|不评论|不适合评论|不值得评论|没必要评论|无需评论|不用评论)[。.!！?？\s]*$/i.test(first)) return true;
  if (/^(分析|结论|判断|说明|复盘)\s*[:：]/.test(first)) return true;
  if (/^(这篇|本条|这则|这个笔记|本文|该笔记)[^。！？!?\n]{0,12}(笔记|内容|帖子|文章)[^。！？!?\n]{0,24}(没|不|无|评论|必要|值得|适合|跳过)/.test(first)) return true;
  if (DRAIN_META_PHRASE.test(s)) return true;
  if (/^(the note|this note|analysis|conclusion|skip)\b/i.test(first)) return true;
  if (/no need to comment|not (?:worth|suitable for) comment/i.test(s)) return true;
  return false;
}



const DRAIN_PAIN_WORDS = ['求推荐', '听劝', '怎么办', '求建议'];



const DRAIN_SPLIT_PASSES = false;
const DRAIN_PB_HIDDEN = DRAIN_SPLIT_PASSES ? [] : ['pain'];

const DRAIN_LEGACY = { burst: 'latest', evergreen: 'top', city: 'local', topic: 'top' };

const DRAIN_TYPE_META = [
  { scenario: 'top', tip: '关键词 + 点赞/评论/收藏最多（TOP搜索）' },
  { scenario: 'pain', tip: '关键词 + 求助词/避雷词（咨询帖）', painWords: true },
  { scenario: 'latest', tip: '关键词 + 同城筛选 + 未看过 + 评论最多（本地泛搜索）', needCity: true },
  { scenario: 'local', tip: '关键词 + 同城筛选 + 未看过 + 评论最多（同城本业）', needCity: true },
  { scenario: 'cross', tip: '关键词 + 同城筛选 + 未看过 + 评论最多（同城异业：从别家行业评论区找本地人）', needCity: true },
];







const DRAIN_PLAYBOOK = {
  latest: { name: '本地泛搜索', icon: '🧭', send: 'both', find: 'commenters', keep: '抢前排',
    tip: '本地泛搜索：同城筛选＋未看过＋场景宽词搜评论最多，对笔记发一条本地人短评，同时回评论区里搭话的人，顺手把有商机的收进获客清单' },
  top: { name: 'TOP搜索', icon: '🔥', send: 'both', find: 'commenters', keep: '活水维护',
    tip: 'TOP搜索：按点赞/评论/收藏最多搜（全国热度），「同城」列只在评论侧按属地处理；发一条专业热评长期占位，同时回评论区里问方法的人' },
  local: { name: '同城本业', icon: '📍', send: 'both', find: 'commenters', keep: '地域信任',
    tip: '同城本业：同城筛选＋未看过＋本行词搜评论最多，在同城人的笔记下留一条判断型短评，同时回评论区里在比较的人；同行/揽客的帖子只收人、不留言' },
  pain: { name: '咨询帖', icon: '🎯', send: 'both', find: 'commenters', keep: '活水维护',
    tip: '咨询帖：求助帖/避雷帖里，对笔记发一条评论，同时回复评论区里同问的人' },
  cross: { name: '同城异业', icon: '🧩', send: 'both', find: 'commenters', keep: '跨行业关联',
    tip: '同城异业：同城筛选＋未看过＋异业词搜评论最多，普通分享帖可以评论（同行揽客帖跳过），同时回评论区里说同一件难事的人' },
  rival: { name: '同行／竞对', icon: '🕵️', send: 'none', find: 'commenters', keep: '私信跟进',
    tip: '同行／竞对：只在评论区找人拉进获客清单去私信，绝不评论、不惊动对方' },
  highv: { name: '大V', icon: '👑', send: 'both', find: 'commenters', keep: '借头部流量',
    tip: '大V：在头部博主笔记下发一条「赞同＋本行补充」，同时回评论区里接话的人' },
};
function drainPlaybookOf(id) {
  return DRAIN_PLAYBOOK[drainScenarioId(id)] || DRAIN_PLAYBOOK.latest;
}
 
function drainPlaybookLabel(id) {
  const pb = drainPlaybookOf(id);
  const sendTxt = { note: '评笔记', both: '评笔记+回评论者', none: '只蹲人不评论' }[pb.send] || pb.send;
  return pb.icon + pb.name + ' · ' + sendTxt + (pb.find === 'commenters' && pb.send !== 'both' ? '+扫商机' : '');
}
const DRAIN_SORT_LABEL = { latest: '最新', likes: '点赞最多', comments: '评论最多', collects: '收藏最多' };
const DRAIN_DEFAULT_TYPES = { latest: true, top: true, local: true, pain: true, cross: true };

const DRAIN_DEFAULT_TOP_SORTS = DRAIN_SPLIT_PASSES ? ['likes', 'comments', 'collects'] : ['comments'];
const DRAIN_MODE_HOURS_DEFAULT = 6;


const DRAIN_TYPE_RUN_DEFAULT = {
  latest: { mode: 'each' },
  top: { mode: 'interval', hours: DRAIN_MODE_HOURS_DEFAULT },
  local: { mode: 'interval', hours: DRAIN_MODE_HOURS_DEFAULT },
  pain: { mode: 'interval', hours: DRAIN_MODE_HOURS_DEFAULT },
  cross: { mode: 'interval', hours: DRAIN_MODE_HOURS_DEFAULT },
  
  rival: { mode: 'interval', hours: 12 },
};


const DRAIN_ACCT_RUN_DEFAULT = {
  highv: { mode: 'interval', hours: 12 },
  rival: { mode: 'interval', hours: 12 },
};
const DRAIN_RUN_PRESETS = [1, 3, 6, 12, 24];
 
 
const DRAIN_GUIDE_DEFAULT = '我主页/私信';
const DRAIN_SEARCH_URL = (term) => 'https://www.xiaohongshu.com/search_result?keyword=' + encodeURIComponent(term) + '&source=web_search_result_note';




const DRAIN_DAILY_DEF = { scenario: 'daily', label: '日常流程', icon: '🌿', tag: '泛刷一轮 · 只记自己的账' };

 
function drainScenarioDef(id) {
  const key = DRAIN_LEGACY[id] || id;
  if (key === 'daily') return DRAIN_DAILY_DEF;
  return SCENARIO_DRAIN.find(s => s.scenario === key) || SCENARIO_DRAIN[0];
}
function drainScenarioId(id) { return drainScenarioDef(id).scenario; }
 
function drainScenarioTag(id) {
  const s = drainScenarioId(id);
  if (s === 'top' && !DRAIN_SPLIT_PASSES) return '评论最多 · 长期占位';
  return drainScenarioDef(s).tag || '';
}

 
function drainPassLabel(pass) {
  if (!pass) return '';
  const sc = drainScenarioDef(pass.scenario);
  return sc.icon + ' ' + sc.label + (pass.sort && pass.sort !== 'latest' && DRAIN_SORT_LABEL[pass.sort] ? '·' + DRAIN_SORT_LABEL[pass.sort] : '');
}
 
function drainPassId(pass) {
  const sc = drainScenarioId((pass && pass.scenario) || '');
  if (sc === 'top') return 'top:' + String((pass && pass.sort) || 'likes');
  if (sc === 'pain') return 'pain:' + String((pass && pass.pw) || '');
  return sc;
}
 
function drainPassFilter(pass) {
  const sc = drainScenarioId((pass && pass.scenario) || '');
  if (sc === 'top') {
    const s = String((pass && pass.sort) || 'likes');
    return DRAIN_SORT_LABEL[s] || '点赞最多';
  }
  if (sc === 'pain') return String((pass && pass.pw) || '');
  if (pass && pass.region === 'same') return '同城' + (DRAIN_SORT_LABEL[String((pass && pass.sort) || '')] ? '·' + DRAIN_SORT_LABEL[String((pass && pass.sort) || '')] : '');
  if (sc === 'highv' || sc === 'rival') return '主页最新';
  return '';
}






const DRAIN_PLATS = ['xhs', 'dy'];
const DRAIN_PLAT_LABEL = { xhs: '小红书', dy: '抖音' };


function drainMultiPlatOn() {
  try {
    if (typeof editionFeatureOn === 'function') return !!editionFeatureOn('multiPlatform');
    if (typeof Edition !== 'undefined' && Edition.hasFeature) return !!Edition.hasFeature('multiPlatform');
  } catch (_) {}
  return true;
}
function drainPlatsNorm(p) {
  const o = (p && typeof p === 'object') ? p : {};
  return { xhs: o.xhs !== false, dy: o.dy === true };
}
function drainCfgPlats(cfg) {
  const p = drainPlatsNorm((cfg || {}).plats);
  return DRAIN_PLATS.filter(id => p[id] && (id !== 'dy' || drainMultiPlatOn()));
}

function _drainPoolEntry(k, extra) {
  if (k && typeof k === 'object') {
    const key = String(k.k || '').trim();
    if (!key) return null;
    return Object.assign({
      k: key,
      on: k.on !== false,
      src: k.src || 'manual',
      batch: drainBatchName(k),
      
      types: (k.types && typeof k.types === 'object') ? k.types : { latest: true },
      
      days: Array.isArray(k.days) ? k.days.map(Number).filter(d => Number.isFinite(d) && d >= 0 && d <= 6) : null,
    }, extra || {});
  }
  const key = String(k || '').trim();
  if (!key) return null;
  return Object.assign({ k: key, on: true, src: 'manual', batch: drainBatchName(null), types: { latest: true }, days: null }, extra || {});
}

 
const DRAIN_DEFAULT_BATCH = '默认';
const WK_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
 
function drainBatchName(e) {
  const n = (typeof e === 'string') ? e : (e && e.batch);
  return String(n || DRAIN_DEFAULT_BATCH).trim() || DRAIN_DEFAULT_BATCH;
}
 
function drainBatchOnToday(batchName, cfg, now) {
  const days = (((cfg || {}).batchPlan) || {})[drainBatchName(batchName)];
  if (!Array.isArray(days) || !days.length) return true;
  return days.indexOf(new Date(now || Date.now()).getDay()) >= 0;
}







const DRAIN_PB_ORDER = ['highv', 'top', 'pain', 'latest', 'local', 'cross'];
 
const DRAIN_PB_WORD = ['top', 'pain', 'latest', 'local', 'cross'];
 
const DRAIN_PB_WORD_VISIBLE = DRAIN_PB_WORD.filter(s => DRAIN_PB_HIDDEN.indexOf(s) < 0);
const DRAIN_PB_ORDER_VISIBLE = DRAIN_PB_ORDER.filter(s => DRAIN_PB_HIDDEN.indexOf(s) < 0);
 
const DRAIN_PB_ICON_STYLE = {
  latest: 'background:#e6f5f3;color:#0a7067;',
  top: 'background:#fdeef4;color:#be185d;',
  local: 'background:#eaf1fd;color:#2563eb;',
  pain: 'background:#fdf3e3;color:#b45309;',
  cross: 'background:#f1ecfd;color:#6d28d9;',
  rival: 'background:#eef2f6;color:#475569;',
  highv: 'background:#e6f6fa;color:#0e7490;',
};




const DRAIN_PB_DEFAULT = {
  latest: { days: [1, 3, 5], perDay: 3, store: 'identity' },
  top: { days: [1, 2, 3, 4, 5, 6, 0], perDay: 3, store: 'case' },
  local: { days: [1, 3, 5], perDay: 3, store: 'identity' },
  pain: { days: [2, 4, 6], perDay: 3, store: 'store' },
  cross: { days: [2, 5], perDay: 2, store: 'case' },
  rival: { days: [6], perDay: 2, store: 'none' },
  highv: { days: [2, 4], perDay: 1, store: 'case' },
};
const DRAIN_PB_STORE = { none: '不提', identity: '只提身份', case: '讲案例', store: '可报店名' };
 
const DRAIN_PB_STORE_V9 = { latest: 'identity', top: 'none', local: 'store', pain: 'store', cross: 'identity', highv: 'identity' };
 
const DRAIN_PB_CITY_MODE = 'priority';


const DRAIN_PB_MODE = { note: '只评笔记', both: '评笔记＋回评论区', reply: '只回评论区', people: '只收人' };
const DRAIN_PB_GUIDE = { none: '不引导', ask: '收尾问一句', dm: '私信我', home: '看主页', visit: '到店' };
const DRAIN_PB_ENTRY = { follow: '顺着他说', judge: '给一条判断', ask: '反问一句', story: '补一条经验', light: '轻接一句' };
 
const DRAIN_PB_MODE_DEFAULT = { rival: 'people' };


function drainPbModeOptions(scenario) {
  return drainScenarioId(scenario) === 'top'
    ? { note: DRAIN_PB_MODE.note, both: DRAIN_PB_MODE.both }
    : DRAIN_PB_MODE;
}
const DRAIN_PB_ENTRY_DEFAULT = { top: 'light', pain: 'judge', local: 'judge' };
/* ── 笔记类型表（2026-11-12）──────────────────────────────────────
   打开帖子先判类型（可多个，标一个主类型），再按类型决定「评不评 / 评论动作 / 提店到哪一步 / 收不收人」。
   一项配置只留一个家：这四件事只在类型表里说，渠道（玩法）那边不再各存一份。
   mode 三档：rate＝评（动作按 act 走）；silent＝不评·只收人；block＝完全不碰（不评也不收）。 */
/* 2026-11-18 老板定顺序：大V → 求助 → 普通 → 同城异业 → 同城本业 → 广告 → 悲伤 */
const DRAIN_NOTE_TYPE_ORDER = ['bigv', 'help', 'normal', 'localcross', 'localbiz', 'ad', 'selfsell', 'sad'];
const DRAIN_NOTE_TYPE_DEF = {
  bigv:       { icon: '👑', name: '大V帖',       mode: 'rate',   act: 'both', store: 'case',     collect: true,
                judge: '盯的账号名单里的头部博主；笔记本身有热度和评论量', why: '可说自己干这行、讲做过的案例；不报店名、不提产品' },
  help:       { icon: '🎯', name: '求助咨询帖',   mode: 'rate',   act: 'both', store: 'store',    collect: true,
                judge: '楼主在求助、避雷、问哪家靠谱；回复区里同问的也算', why: '可以先正面回答，再留下自己是谁；价格不提' },
  localbiz:   { icon: '📍', name: '同城本业',     mode: 'silent', act: 'people', store: 'none',     collect: true, fixed: true,
                judge: '同城、本行的笔记，人在挑在比、问哪家好', why: '不留言，只把评论区里露出需求的人收进清单' },
  localcross: { icon: '🧩', name: '同城异业',     mode: 'rate',   act: 'both', store: 'case',     collect: true,
                judge: '同城、别家行业（舞蹈 / 游泳 / 轮滑 / 画画…）的笔记', why: '讲开店的经历和真案例；不报店名、不提自己卖什么' },
  normal:     { icon: '🔥', name: '普通帖',       mode: 'rate',   act: 'both', store: 'identity', collect: true,
                judge: '热帖 / 日常 / 闲聊，没有明确求助，也没在挑', why: '只给一句内行判断；评论区有人接话再回一句；不报店名、不提产品' },
  ad:         { icon: '🚫', name: '广告招生帖',   mode: 'silent', act: 'people', store: 'none',   collect: true, veto: true,
                judge: '同行招生、卖课、招生简章、优惠团购；纯广告带货也算', why: '一条评论都不发；评论区里露出真实需求的人还是收进清单' },
  selfsell:   { icon: '🧾', name: '作者自营带货', mode: 'rate',   act: 'reply',  store: 'none',   collect: true, veto: true,
                judge: '笔记本身不像广告（晒娃、分享日常），但作者自己在往一家店引：她本人在评论区反复提同一个店名／地址，或这条笔记挂了商品／团购／门店', why: '不在笔记下面发首评（她自己就在推，最反感别人占她评论区）；评论区里问「哪家／多少钱」的人照样回、照样收' },
  sad:        { icon: '🕯', name: '悲伤纠纷帖',   mode: 'block',  act: '',       store: 'none',   collect: false, veto: true,
                judge: '生病、事故、纠纷、投诉、维权、招聘求助', why: '一条都不碰' },
};
const DRAIN_NOTE_MODE = { rate: '评', silent: '不评·只收人', block: '完全不碰' };
 
const DRAIN_NOTE_ACT = { note: '只评笔记', both: '评笔记＋回评论区', reply: '只回评论区', people: '只收人' };
const DRAIN_NOTE_STORE = DRAIN_PB_STORE;                 
const DRAIN_NOTE_STORE_CAP = { none: 0, identity: 1, case: 2, store: 3 };
 
const DRAIN_NOTE_TYPE_ALIAS = { ask: 'help', solicit: 'ad', opinion: 'bigv', daily: 'normal' };
function drainNoteTypeId(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return '';
  if (DRAIN_NOTE_TYPE_DEF[s]) return s;
  return DRAIN_NOTE_TYPE_ALIAS[s] || '';
}
 
function drainNoteTypesNorm(raw) {
  const o = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
  const out = {};
  DRAIN_NOTE_TYPE_ORDER.forEach(id => {
    const d = DRAIN_NOTE_TYPE_DEF[id];
    const r = (o[id] && typeof o[id] === 'object') ? o[id] : {};
    if (d.veto || d.fixed) {
      out[id] = { mode: d.mode, act: d.act, store: d.store, collect: d.collect };
      return;
    }
    const mode = DRAIN_NOTE_MODE[r.mode] ? r.mode : d.mode;
    const act = mode !== 'rate' ? (mode === 'silent' ? 'people' : '')
      : (DRAIN_NOTE_ACT[r.act] && r.act !== 'people' ? r.act : d.act);
    out[id] = {
      mode,
      act,
      store: (mode === 'rate' && DRAIN_NOTE_STORE[r.store]) ? r.store : d.store,
      collect: mode === 'block' ? false : (r.collect !== false),
    };
  });
  return out;
}
function drainNoteTypesFor(cfg) { return drainNoteTypesNorm((cfg || {}).noteTypes); }



function drainNoteTypePlan(cfg, ids) {
  const types = drainNoteTypesFor(cfg);
  const list = (Array.isArray(ids) ? ids : [ids]).map(drainNoteTypeId)
    .filter((id, i, a) => id && a.indexOf(id) === i);
  if (!list.length) return null;
  const evals = list.map(id => Object.assign({ id: id }, types[id] || {}));
  const rateTypes = evals.filter(t => t.mode === 'rate');
  const blocked = evals.some(t => t.mode === 'block');
  

  const vetoSilent = evals.some(t => t.mode === 'silent' && DRAIN_NOTE_TYPE_DEF[t.id] && DRAIN_NOTE_TYPE_DEF[t.id].veto);
  const primary = rateTypes[0] || evals[0] || null;
  const store = rateTypes.length ? rateTypes.reduce((best, t) =>
    DRAIN_NOTE_STORE_CAP[t.store] < DRAIN_NOTE_STORE_CAP[best] ? t.store : best, 'store') : 'none';
  if (blocked) {
    const bt = evals.find(t => t.mode === 'block');
    return { ids: list, mode: 'block', act: '', store: 'none', collect: false, mainType: bt ? bt.id : '' };
  }
  if (vetoSilent) {
    const st = evals.find(t => t.mode === 'silent' && DRAIN_NOTE_TYPE_DEF[t.id] && DRAIN_NOTE_TYPE_DEF[t.id].veto);
    return { ids: list, mode: 'silent', act: 'people', store: 'none', collect: st ? st.collect !== false : true, mainType: st ? st.id : '' };
  }
  if (!rateTypes.length) {
    const st = evals.find(t => t.mode === 'silent');
    return { ids: list, mode: 'silent', act: 'people', store: 'none', collect: st ? st.collect !== false : true, mainType: st ? st.id : '' };
  }
  /* 作者自己就在卖货（selfsell）：这条笔记的评论区是她的门面，首屏那条一露脸就被她当广告删／举报。
     多类型时（如 ['normal','selfsell']）主类型的「评笔记」会漏出去，这里压死成只回评论区。 */
  const ss = evals.find(t => t.id === 'selfsell');
  if (ss) {
    return { ids: list, mode: 'rate', act: 'reply', store: store, collect: ss.collect !== false, mainType: 'selfsell' };
  }
  return { ids: list, mode: 'rate', act: (primary && primary.act) || 'note', store: store, collect: primary ? primary.collect !== false : true, mainType: primary ? primary.id : '' };
}


function drainNoteTypeMenuText(cfg) {
  const types = drainNoteTypesFor(cfg);
  return DRAIN_NOTE_TYPE_ORDER.map(id => {
    const d = DRAIN_NOTE_TYPE_DEF[id];
    const t = types[id];
    const run = t.mode === 'rate'
      ? ('评 · ' + DRAIN_NOTE_ACT[t.act] + ' · 提店到「' + DRAIN_PB_STORE[t.store] + '」 · ' + (t.collect ? '收人' : '不收人'))
      : (t.mode === 'silent' ? ('不评·只收人 · 不留言 · ' + (t.collect ? '收人' : '不收人')) : '完全不碰（不评也不收）');
    return '- ' + id + '（' + d.name + '）：' + d.judge + '｜' + run;
  }).join('\n');
}
const DRAIN_WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];   
 
function drainPbWordRuleNorm(raw) {
  return String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 160);
}
function drainPbPlanNorm(raw, scenario) {
  const d = DRAIN_PB_DEFAULT[scenario] || { days: [], perDay: 3, store: 'none' };
  const o = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
  const days = Array.isArray(o.days)
    ? Array.from(new Set(o.days.map(Number).filter(x => Number.isFinite(x) && x >= 0 && x <= 6))).sort((a, b) => a - b)
    : d.days.slice();
  const per = parseInt(o.perDay, 10);
  const modeOpts = drainPbModeOptions(scenario);
  const mode = modeOpts[o.mode] ? o.mode : (DRAIN_PB_MODE_DEFAULT[scenario] || 'both');
  return {
    days,
    perDay: (Number.isFinite(per) && per >= 1) ? Math.min(20, per) : d.perDay,
    store: DRAIN_PB_STORE[o.store] ? o.store : d.store,
    city: DRAIN_PB_CITY_MODE,
    who: String(o.who || '').replace(/\s+/g, ' ').trim().slice(0, 400),
    wordRule: drainPbWordRuleNorm(o.wordRule),
    mode,
     
    guide: DRAIN_PB_GUIDE[o.guide] ? o.guide : 'none',
    entry: DRAIN_PB_ENTRY[o.entry] ? o.entry : (DRAIN_PB_ENTRY_DEFAULT[scenario] || 'follow'),
     
    collect: mode === 'people' ? true : (o.collect === false ? false : true),
  };
}
function drainPbPlan(cfg, scenario) {
  const p = ((cfg || {}).pbPlan || {})[scenario];
  return drainPbPlanNorm(p, scenario);
}
function drainPbOnDay(cfg, scenario, now) {
  const p = drainPbPlan(cfg, scenario);
  if (!p.days.length) return false;
  return p.days.indexOf(new Date(now || Date.now()).getDay()) >= 0;
}
function drainPbPerDay(cfg, scenario) { return drainPbPlan(cfg, scenario).perDay; }




const DRAIN_ROT_ANCHOR = [2026, 0, 5];
function drainWeekIdx(t) {
  const d = new Date(t || Date.now());
  const noon = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  const dow = (noon.getDay() + 6) % 7;   
  const mon = new Date(noon.getFullYear(), noon.getMonth(), noon.getDate() - dow, 12);
  const an = new Date(DRAIN_ROT_ANCHOR[0], DRAIN_ROT_ANCHOR[1], DRAIN_ROT_ANCHOR[2], 12);
  return Math.round((mon - an) / 604800000);
}
 
function drainPbRotStat(cfg, scenario) {
  const p = drainPbPlan(cfg, scenario);
  if (DRAIN_PB_WORD.indexOf(scenario) < 0) return null;
  const N = ((cfg || {}).keywords || [])
    .filter(e => e && e.on !== false && drainWordTypeOn(e, scenario)).length;
  const slots = p.days.length * p.perDay;
  return {
    N: N,
    slots: slots,
    weeks: slots ? Math.ceil(N / slots) : 0,
    overflow: slots ? Math.max(0, N - slots) : 0,
    off: !p.days.length,
  };
}
function drainPbWordsFor(cfg, scenario, now) {
  const p = drainPbPlan(cfg, scenario);
  const t = now || Date.now();
  if (!p.days.length || p.days.indexOf(new Date(t).getDay()) < 0) return [];
  if (DRAIN_PB_WORD.indexOf(scenario) < 0) return [];
  const words = ((cfg || {}).keywords || [])
    .filter(e => e && e.on !== false && drainWordTypeOn(e, scenario))
    .map(e => e.k);
  if (!words.length) return [];
  const idx = DRAIN_WEEK_ORDER.indexOf(new Date(t).getDay());
  let occ = 0;
  for (let i = 0; i <= idx; i++) if (p.days.indexOf(DRAIN_WEEK_ORDER[i]) >= 0) occ++;
  const slots = p.days.length * p.perDay;
  const base = drainWeekIdx(t) * slots + Math.max(0, occ - 1) * p.perDay;
  const start = ((base % words.length) + words.length) % words.length;
  const n = Math.min(p.perDay, words.length);
  const out = [];
  for (let i = 0; i < n; i++) out.push(words[(start + i) % words.length]);
  return out;
}
 
function drainPbSelMap(cfg, now) {
  const m = {};
  DRAIN_PB_WORD.forEach(s => { m[s] = new Set(drainPbWordsFor(cfg, s, now)); });
  return m;
}
 
function drainPbWeek(cfg, baseNow) {
  const b = new Date(baseNow || Date.now());
  const base0 = new Date(b.getFullYear(), b.getMonth(), b.getDate(), 12, 0, 0, 0);
  const dow = (base0.getDay() + 6) % 7;   
  const mon = new Date(base0.getFullYear(), base0.getMonth(), base0.getDate() - dow, 12, 0, 0, 0);
  const out = {};
  DRAIN_PB_ORDER.forEach(s => {
    out[s] = DRAIN_WEEK_ORDER.map((wd, i) => {
      const day = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i, 12, 0, 0, 0);
      return { wd, at: day.getTime(), words: drainPbWordsFor(cfg, s, day.getTime()) };
    });
  });
  return out;
}




const DRAIN_TALK_V = 11;


const DRAIN_TALK_DEFAULT = {
  latest: '本地说「哪家好、怎么选、有没有靠谱的」，就是商机。笔记下面留一句本地经验抢前排；评论区里回你的、跟着问的，顺着他的原话各回一句，不推销。不提店名，最多说自己是做这行的。',
  top: '评论区里认真问方法、问有没有用的人，就是商机。笔记下面只给一句内行判断，不长篇、不导流；谁在那条底下追问，就回一句他马上能试的。不报店名、不提产品；自己开店的情形、带过的人、做过的案例可以讲，只说真事。',
  local: '对方在挑、在比较、在问哪家靠谱，就是商机。笔记下面接一句判断型短评，回复区里同问的人逐个回；同行揽客的帖子只收人、不留言。只说自己是干这行的；不报店名、不提产品、不报价。',
  pain: '楼主在求助、避雷、问哪家靠谱，就是商机；回复区里同问的人也算。笔记下面先正面回答他问的那件事，再给一条能马上试的；评论区里谁追问就回谁。可以报自己是谁、开的哪家；价格不提。',
  cross: '别家评论区里有人在吐槽同一件难事（没人教、找不着门路、试了没用），这就是商机。笔记下面从别的角度搭一句，回复区里说同一困扰的逐个接一句本地经验。不报店名、不提自己卖什么；自己开店的经历和做过的案例可以讲，只说真事。',
  highv: '大V评论区里接话、问方法的人，就是商机。在大V笔记下面留一句「赞同＋本行视角补充」借势露脸；谁在那条底下回你、接着问，就回一句。可以说自己干这行，也能讲自己开店的情形或做过的案例；不报店名、不提产品。',
};
 
const DRAIN_TALK_V9 = {
  top: '评论区里认真问方法、问有没有用的人，就是商机。笔记下面只给一句内行判断，不长篇、不导流；谁在那条底下追问，就回一句他马上能试的。不提店名，也不说自己是谁。',
  local: '对方在挑、在比较、在问哪家靠谱，就是商机。笔记下面接一句判断型短评，回复区里同问的人逐个回；同行揽客的帖子只收人、不留言。可以说自己干这行，店名等对方明确问起再报。',
  pain: '楼主在求助、避雷、问哪家靠谱，就是商机；回复区里同问的人也算。笔记下面先正面回答他问的那件事，再给一条能马上试的；评论区里谁追问就回谁。可以说自己干这行，店名等对方明确问起再报。',
  cross: '别家评论区里有人在吐槽同一件难事（没人教、找不着门路、试了没用），这就是商机。笔记下面从别的角度搭一句，回复区里说同一困扰的逐个接一句本地经验。不提店名，最多说自己是做这行的。',
  highv: '大V评论区里接话、问方法的人，就是商机。在大V笔记下面留一句「赞同＋本行视角补充」借势露脸；谁在那条底下回你、接着问，就回一句，只说自己是干这行的。不主动报店名，往下走私信。',
};


const DRAIN_PB_WHO_DEFAULT = {
  latest: '在本地泛搜的笔记底下，找随口问「哪家好 / 怎么选」、还没想过去比较的本地人；先占个前排混个脸熟，别急着成交。',
  top: '在全国热帖的笔记和评论区里，找认真问方法、问有没有用的人；借热帖露一次脸，让同话题的人记住有你这么个懂行的。',
  local: '在同城本行的笔记和评论区里，找正在挑、正在比、问哪家靠谱的本地人；先给一条判断，把同城的机会接住。',
  pain: '在求助 / 避雷 / 问哪家靠谱的帖子里，找楼主和评论区里同问的人；先帮他解决问题，再留个印象。',
  cross: '在别家行业的笔记评论区里，找吐槽同一件难事（没人教、找不着门路、试了没用）的本地人；从那个困扰切进来，不暴露自己在卖什么。',
  rival: '在竞对的评论区里，找露出真实需求的精准顾客；一个字都不留言，只收进清单去私信。',
  highv: '在头部博主的笔记和评论区里，找接话、追问方法的人；用「赞同＋本行视角」露脸，接住往下问的人。',
};
 
function drainPbWho(cfg, scenario) {
  const id = drainScenarioId(scenario);
  const own = String((drainPbPlan(cfg, id).who) || '').trim();
  return own || DRAIN_PB_WHO_DEFAULT[id] || '';
}
function drainWhoBlock(cfg, scenario) {
  const who = drainPbWho(cfg, scenario);
  return who ? '【这个玩法捞谁·为了什么】\n' + who : '';
}



function drainPackOf(cfg) {
  const p = (cfg || {}).pbPack;
  return (p && typeof p === 'object' && !Array.isArray(p)) ? p : null;
}
 
function drainPbCopy(cfg, id, field) {
  const one = (((cfg || {}).pbSeed || {})[drainScenarioId(id)] || {});
  return String(one[field] || '').trim();
}
 
function drainSeedFromPack(cfg) {
  const pack = drainPackOf(cfg);
  if (!pack) return false;
  const needSeed = !cfg.pbSeed;
  if (cfg.pbSeedFromPack && !needSeed) return false;
  const pb = (pack.pb && typeof pack.pb === 'object') ? pack.pb : {};
  if (needSeed) {
    const seed = {};
    Object.keys(pb).forEach(id => {
      const one = pb[id] || {};
      const keep = {};
      ['talk', 'tag', 'desc', 'wordRule'].forEach(k => { if (one[k]) keep[k] = String(one[k]); });
      if (Object.keys(keep).length) seed[id] = keep;
    });
    if (Object.keys(seed).length) cfg.pbSeed = seed;
  }
  if (cfg.pbSeedFromPack) return true;
  const prompt = {}, dm = {}, hint = {}, tip = {};
  Object.keys(pb).forEach(id => {
    const one = pb[id] || {};
    if (one.system || one.user) prompt[id] = { system: String(one.system || ''), user: String(one.user || '') };
    if (one.dm) dm[id] = String(one.dm);
    if (one.hint) hint[id] = String(one.hint);
    if (one.pbTip) tip[id] = String(one.pbTip);
  });
  if (Object.keys(prompt).length) cfg.pbPrompt = Object.assign({}, cfg.pbPrompt, prompt);
  if (Object.keys(dm).length) cfg.pbDm = Object.assign({}, cfg.pbDm, dm);
  if (Object.keys(hint).length) cfg.pbHint = Object.assign({}, cfg.pbHint, hint);
  if (Object.keys(tip).length) cfg.pbTip = Object.assign({}, cfg.pbTip, tip);
  const sr = pack.storeRules;
  if (sr && typeof sr === 'object') cfg.pbStoreRules = Object.assign({}, sr);
  if (Array.isArray(pack.solicit)) cfg.pbSolicit = pack.solicit.slice();
  if (pack.label) cfg.pbLabel = String(pack.label);
  cfg.pbSeedFromPack = true;
  return true;
}
 
function drainPackLabel(cfg) {
  return String((cfg || {}).pbLabel || '').trim();
}
 
function drainPbTip(id, cfg) {
  return String(((cfg || {}).pbTip || {})[drainScenarioId(id)] || '').trim()
    || (DRAIN_PLAYBOOK[drainScenarioId(id)] || {}).tip || '';
}
 
function drainSolicitWords(cfg) {
  const extra = (cfg || {}).pbSolicit;
  if (!Array.isArray(extra)) return DRAIN_SOLICIT_WORDS;
  return DRAIN_SOLICIT_WORDS.concat(extra.map(x => String(x || '').trim()).filter(Boolean));
}
 
let _drainTalkOpen = null;
 
let _drainOrphanFixTried = false;
 
 
function _drainTalkFromSteps(raw) {
  const st = (raw && raw.steps && typeof raw.steps === 'object') ? raw.steps : null;
  if (!st) return '';
  const sm = (raw.sample && typeof raw.sample === 'object') ? raw.sample : {};
  const l1 = [st.who, st.open].map(x => String(x || '').trim()).filter(Boolean).join(' ');
  const l2 = String(st.lead || '').trim();
  const l3 = String(st.deliver || '').trim();
  const demo = String(sm.a || '').trim();
  return [l1, l2, l3 + (demo ? '（示范：' + demo + '）' : '')].filter(Boolean).join('\n');
}
function drainPbTalkNorm(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const text = (String(raw.text || '').trim() || _drainTalkFromSteps(raw)).slice(0, 1600);
  if (!text) return null;
  return {
    text: text,
    persona: String(raw.persona || '').trim().slice(0, 800),
    at: Number(raw.at) || 0,
    v: DRAIN_TALK_V,
  };
}
 
function _drainTalkKey(scenario) {
  return (String(scenario || '') === 'rival') ? 'local' : drainScenarioId(scenario);
}
function drainPbTalkOf(cfg, scenario) {
  const t = (((cfg || {}).pbTalk) || {})[_drainTalkKey(scenario)];
  return (t && typeof t === 'object' && String(t.text || '').trim()) ? t : null;
}
 
function drainTalkBlock(t) {
  if (!t || !t.text) return '';
  return '【这个玩法的口吻参考（只学怎么说；提不提自己、能不能报店名，一律按这一段之外的「能提自己到哪一步」，这段里相反的话不算；找谁按「捞谁·为了什么」那格，别重复说）】\n' + String(t.text).trim().slice(0, 1200);
}


function drainPbExtraBlock(cfg, scenario) {
  const ex = cfg && cfg.pbExtra;
  if (!ex || typeof ex !== 'object' || Array.isArray(ex)) return '';
  const all = String(ex._all || '').trim();
  const one = String(ex[drainScenarioId(scenario)] || '').trim();
  return [all, one].filter(Boolean).join('\n');
}





const DRAIN_PROMPT_KEY = 'drain_prompt_last';
const DRAIN_PROMPT_ACTS = [
  { id: 'note', label: '笔记下评一句' },
  { id: 'finder', label: '回评论区那句' },
  { id: 'dm', label: '私信开头' },
];
function drainPromptAct(id) {
  return DRAIN_PROMPT_ACTS.some(function (a) { return a.id === id; }) ? id : 'note';
}
function drainPromptSlot(scenario, act) {
  return drainScenarioId(scenario) + '.' + drainPromptAct(act);
}
function drainPromptCut(v, n) {
  const s = String(v == null ? '' : v);
  const max = Math.max(1, Math.floor(Number(n) || 0));
  return s.length > max ? s.slice(0, max) + '…' : s;
}
 
async function drainPromptSave(rec) {
  if (!rec || (!rec.sys && !rec.skip)) return false;
  try {
    const key = DRAIN_PROMPT_KEY;
    const d = await chrome.storage.local.get(key);
    const old = d && d[key];
    const all = (old && typeof old === 'object' && !Array.isArray(old)) ? old : {};
    const used = String(rec.used || '');
    all[drainPromptSlot(rec.scenario, rec.act)] = {
      at: Date.now(),
      scenario: drainScenarioId(rec.scenario),
      act: drainPromptAct(rec.act),
      sys: String(rec.sys || ''),
      user: String(rec.user || ''),
      raw: drainPromptCut(rec.raw, 4000),
      used: drainPromptCut(used, 2000),
      skip: drainPromptCut(rec.skip, 300),
      ms: Math.max(0, Math.floor(Number(rec.ms) || 0)),
      chars: used.length,
      tokensIn: Math.max(0, Math.floor(Number(rec.tokensIn) || 0)),
      tokensOut: Math.max(0, Math.floor(Number(rec.tokensOut) || 0)),
      model: String(rec.model || ''),
      material: (rec.material && typeof rec.material === 'object') ? rec.material : null,
    };
    await chrome.storage.local.set({ [key]: all });
    return true;
  } catch (_) { return false; }
}
 
function drainPromptMaterial(act, data) {
  const d = data || {};
  if (act === 'dm') {
    const p = d.person || d || {};
    const src = p.source || {};
    const pf = p.profile || {};
    return {
      person: {
        nickname: drainPromptCut(p.nickname, 40),
        source: {
          comment: drainPromptCut(src.comment, 300),
          noteTitle: drainPromptCut(src.noteTitle, 120),
          scenario: drainPromptCut(src.scenario, 20),
        },
        profile: {
          tags: (Array.isArray(pf.tags) ? pf.tags : []).slice(0, 8).map(function (x) { return drainPromptCut(x, 20); }),
          needs: drainPromptCut(pf.needs, 200),
          painPoints: drainPromptCut(pf.painPoints, 200),
          dmAngle: drainPromptCut(pf.dmAngle, 200),
        },
      },
    };
  }
  return {
    title: drainPromptCut(d.title || d.noteTitle, 120),
    author: drainPromptCut(d.author || d.noteAuthor, 40),
    description: drainPromptCut(d.description || d.noteContent, 800),
    comments: (Array.isArray(d.comments) ? d.comments : []).slice(0, 8).map(function (c) {
      return {
        author: drainPromptCut(c && c.author, 30),
        content: drainPromptCut(c && c.content, 200),
        location: drainPromptCut(c && c.location, 20),
      };
    }),
  };
}
 
function drainPromptSample(act) {
  if (act === 'dm') {
    return drainPromptMaterial('dm', {
      person: {
        nickname: '小城店主',
        source: {
          comment: '店里想在网上露个脸，不知道从哪下手，怕花了钱没效果。',
          noteTitle: '实体店想做线上，先做哪一步',
          scenario: 'pain',
        },
        profile: {
          tags: ['本地店主', '没做过线上'],
          needs: '想知道先从哪里开始、预算不高能做什么',
          painPoints: '怕被外包忽悠，花冤枉钱',
          dmAngle: '先给一条能马上试的，不急着卖方案',
        },
      },
    });
  }
  return drainPromptMaterial(act, {
    title: '实体店想做线上，先做哪一步',
    author: '小城店主',
    description: '店里客流一般，想在网上多露个脸。有人说先做内容，有人说先投流，不知道先做哪一步，预算也不多，怕花了钱没效果。',
    comments: [
      { author: '街角咖啡', content: '我也试过，后来还是先把店里的账号做起来了。', location: '广东' },
      { author: '小城店主', content: '那你们一开始都发了些什么？花了多少钱？', location: '广东' },
      { author: '阿良', content: '同问，本地有没有靠谱的能帮忙看看的？', location: '广东深圳' },
    ],
  });
}
 
const DRAIN_PROMPT_MARKS = [
  { key: '【你是谁】', label: '你是谁', tone: 'tpl' },
  { key: '【这个账号是谁】', label: '你是谁', tone: 'tpl' },
  { key: '【这一趟要干什么', label: '这一趟要干什么', tone: 'play' },
  { key: '【这一趟怎么做', label: '这一趟怎么做', tone: 'play' },
  { key: '【能提自己到哪一步', label: '能提自己到哪一步', tone: 'rule' },
  { key: '【话术库', label: '话术库', tone: 'rule' },
  { key: '【红线', label: '红线', tone: 'rule' },
  { key: '【这个玩法的口吻参考', label: '口吻参考', tone: 'play' },
  { key: '【这个号复盘后补的规矩', label: '复盘补的规矩', tone: 'extra' },
];
function drainPromptSegments(text) {
  const s = String(text || '');
  if (!s.trim()) return [];
  const hits = [];
  DRAIN_PROMPT_MARKS.forEach(function (m) {
    let i = s.indexOf(m.key);
    while (i >= 0) { hits.push({ i: i, label: m.label, tone: m.tone }); i = s.indexOf(m.key, i + 1); }
  });
  hits.sort(function (a, b) { return a.i - b.i; });
  const out = [];
  let pos = 0, label = '提示词模板', tone = 'tpl';
  hits.forEach(function (h) {
    if (h.i < pos) return;
    if (h.i > pos) {
      const body = s.slice(pos, h.i).replace(/^\n+/, '').trim();
      if (body) out.push({ label: label, tone: tone, text: body });
    }
    pos = h.i; label = h.label; tone = h.tone;
  });
  const tail = s.slice(pos).replace(/^\n+/, '').trim();
  if (tail) out.push({ label: label, tone: tone, text: tail });
  return out;
}





const TALK_STYLES = [
  { id: 'empathy',  name: '共情接住', w: 25, need: '情绪', fallback: '', inst: '先接住对方的情绪，再轻轻给一句做法。' },
  { id: 'case',     name: '案例带人', w: 25, need: '一个真实的人或事', fallback: '退成泛例', inst: '用一个具体的人或事带出做法，优先人设里写过的真事。' },
  { id: 'method',   name: '方法拆解', w: 15, need: '一条能拆的流程', fallback: '退成判断、只给一个起点', inst: '把怎么做拆成一两步马上能照做的动作，用「先…再…」。' },
  { id: 'data',     name: '数据实证', w: 15, need: '真数字或标准', fallback: '跳过这种讲法', inst: '只用知识库 / 人设里原样写着的数字、标准、政策。' },
  { id: 'judge',    name: '专业判断', w: 10, need: '一条能核对的标准', fallback: '', inst: '给一条内行才说得出的判断或能核对的标准。' },
  { id: 'pitfall',  name: '避坑提醒', w: 5,  need: '一个真坑', fallback: '退成判断', inst: '说一个人设或知识库里真有的坑，讲清怎么绕。' },
  { id: 'contrast', name: '对比取舍', w: 5,  need: '两个方案各适合谁', fallback: '退成判断', inst: '两个做法客观摆开，讲清各自适合谁、代价是什么。' },
  { id: 'chat',     name: '随口搭话', w: 0,  need: '闲聊', fallback: '', inst: '像本地人随口接一句，短、松，只用于闲聊夸奖。' },
];

function talkStyleCatalog() {
  return TALK_STYLES.map(s => '· ' + s.name + '：' + s.inst).join('\n')
    + '\n没有对应真料就退成专业判断。\n同一批里同一种说法最多 2 条。';
}

 



function drainStrategyRule(cfg, scenario, act) {
  const p = drainPbPlan(cfg, scenario);
   
  const mode = (act === 'note' || act === 'both' || act === 'reply' || act === 'people') ? act : p.mode;
  const L = [];
  if (mode === 'note') L.push('这篇笔记只做一件事：在笔记下面评一句，评论区里谁接话都不回。');
  else if (mode === 'reply') L.push('这篇笔记不在下面露面：一条一级评论都不发，只回评论区里已经接话的人。');
  else if (mode === 'people') L.push('这一趟只收人：公开评论区一个字都不发，只把有商机的人收进清单，等对方来私信。');
  else L.push('这篇笔记要做两件事：笔记下面评一句，评论区里谁接话就回谁。');
  if (mode !== 'people') {
    L.push('怎么开口：' + ({
      follow: '先接住对方那句话，表示有同感，再往下说。',
      judge: '直接给一个内行判断，别绕弯。',
      ask: '用一个对方好接的问题开口。',
      story: '用自己碰到过的一个具体例子开口。',
      light: '只回一两个词、一句话，不展开。',
    })[p.entry]);
  }
  L.push('引导：' + ({
    none: '一句引导都不许有，讲完就收：别让人私信、别让人看主页、也别说到店。',
    ask: '收尾：最后一句留一个对方能接的问题（孩子多大、平时在哪个区、现在卡在哪一步这类），让他回一句；但不让人私信、不教人看主页、也不说到店。同一批里问法要换，别每条都问同一句。',
    dm: '最多一句「拿不准就私信我」这种站内话。',
    home: '最多一句「细节在我主页 / 置顶那篇」这种站内话。',
    visit: '评论里一律不写门店名和地址；只有对方私信追问时，才说可以来店里。',
  })[p.guide] || '一句引导都不许有，讲完就收。');
  return L.join('\n');
}
 
function drainGuideByPlan(cfg, scenario) {
  const p = drainPbPlan(cfg, scenario);
  return ({
    none: '这次不引导：讲完就收，别让人私信、别让人看主页、也别说到店。',
    ask: '收尾留一个对方能接的问题，等他回一句；不让人私信、不教看主页、也不说到店。',
    dm: '拿不准就私信我（站内私信，不出现站外联系方式）。',
    home: '细节在我主页 / 置顶那篇。',
    visit: '评论里不提门店和地址；只有对方私信追问时，才说可以来店里。',
  })[p.guide] || '这次不引导：讲完就收，别让人私信、别让人看主页、也别说到店。';
}



async function drainReplyStrategyBlock(scenario, opt) {
  const id = String(scenario || '');
  if (!id || id === 'daily' || typeof drainGetScanCfg !== 'function') return '';
  let cfg = null;
  try { cfg = await drainGetScanCfg(); } catch (_) { return ''; }
  const o = opt || {};
  const _pl = drainPbPlan(cfg, id);
   
  const store = o.noCity ? 'none' : _pl.store;
  const talk = drainTalkBlock(drainPbTalkOf(cfg, id));
  let block = '\n\n【这一趟怎么做（跟「在笔记下面评一句」共用）】\n'
    + drainStrategyRule(cfg, id) + '\n'
    + (talk || '（这个玩法还没写话术：按人设自然接话）');
  block += '\n\n' + drainStoreRule(store, cfg, { guide: _pl.guide });
   
  const pbExtra = drainPbExtraBlock(cfg, id);
  if (pbExtra) block += '\n\n【这个号复盘后补的话术参考（策略请去玩法配置改）】\n' + pbExtra;
  return block;
}



function drainPbTalkHint(id, cfg) {
  const own = String(((cfg || {}).pbHint || {})[drainScenarioId(id)] || '').trim();
  if (own) return own;
  return {
    latest: '本地泛搜索：找还没想过这件事的本地人。第一句说本地的实情，不提产品、不提价格。',
    top: 'TOP搜索：写全国热评长期占位。只给内行判断，不导流。',
    local: '同城本业：对方已经在挑、在比较。给一条判断，不贬低同行、不报价；同行揽客的帖子不留言，只收人去私信。',
    pain: '咨询帖：对方在求助 / 避雷。先正面回答他问的那件事，再给一条能马上试的。',
    cross: '同城异业：从别家行业的评论区切进来。别暴露职业，只给一条本地经验。',
    rival: '同行／竞对：不在评论区留言，第 4 步直接当私信开场；绝不提在哪看到他。',
    highv: '大V：在头部博主笔记下借势。先赞同博主补一句本行视角，评论区里回追问的人，不抢人。',
  }[drainScenarioId(id)] || '';
}

 
function drainWordOnDay(entry, cfg, now) {
  const sel = drainPbSelMap(cfg, now);
  return DRAIN_PB_WORD.some(s => sel[s] && sel[s].has(entry && entry.k));
}


function drainCfgSig(cfgIn) {
  const cfg = _drainNormalizeScanCfg(cfgIn || {});
  const kw = (cfg.keywords || []).map(e => [
    e.k,
    e.on !== false ? '1' : '0',
    DRAIN_TYPE_META.map(m => drainTypeMode(e, m.scenario, cfg).mode).join(','),
  ].join('~')).join('|');
  const ac = (cfg.accounts || []).map(a => [a.k, a.on !== false ? '1' : '0', a.scenario || ''].join('~')).join('|');
  
  const pb = DRAIN_PB_ORDER.map(s => {
    const p = drainPbPlan(cfg, s);
    return s + ':' + (p.days.length ? p.days.join('-') : '不跑') + ':' + p.perDay + ':' + p.store;
  }).join('|');
  return [drainCfgPlats(cfg).join(','), String(cfg.city || '').trim(), kw, ac, pb].join('#');
}
 
function drainBatchesOf(pool, cfg) {
  const out = [DRAIN_DEFAULT_BATCH];
  ((cfg && cfg.batches) || []).forEach(n => {
    n = String(n || '').trim();
    if (n && out.indexOf(n) < 0 && n !== DRAIN_DEFAULT_BATCH) out.push(n);
  });
  (Array.isArray(pool) ? pool : []).forEach(e => {
    const n = drainBatchName(e);
    if (out.indexOf(n) < 0) out.push(n);
  });
  return out;
}

/* ── 盯的账号（👤）：{ k:主页链接, name:昵称, on:启用, scenario:'highv'|'rival'|'selfsell', auto:'manual'|'ai', why:依据 } ──
   盯人走主页：进他的个人主页扒最近的笔记，不是拿名字去搜（搜名字会漏会串）。
   2026-11-28 加第三档 selfsell：作者自己就在卖货的人——名单只用来「拦住不评她」，
   不排进队列、不进她主页（她已把咱屏蔽了，进一次白烧一步），所以叫「只拦不盯」。 */
const DRAIN_WATCH_SCENARIOS = {
  highv: { icon: '👑', name: '借势', tip: '在他笔记下发一条露脸热评借流量，顺带扫评论区' },
  rival: { icon: '🕵️', name: '蹲人', tip: '只扫评论区把有商机的人收进获客清单去私信，绝不评论' },
  selfsell: { icon: '🧾', name: '只拦不盯', tip: '她自己就在推东西：不在她笔记下露面，只回评论区里问「哪家／多少钱」的人；也不再进她主页' },
  blocked: { icon: '⛔', name: '屏蔽咱了', tip: '这篇打不开（她把咱屏蔽了／笔记删了）：不再进她主页、她的笔记一概不碰' },
};
function _drainWatchScenario(raw) {
  const s = String(raw || '').trim();
  return (s === 'rival' || s === 'selfsell' || s === 'blocked') ? s : 'highv';
}
function _drainAcctEntry(a) {
  if (!a) return null;
  if (typeof a === 'string') { const k = a.trim(); return k ? { k, name: '', on: true, scenario: 'highv', auto: 'manual' } : null; }
  const k = String(a.k || a.url || a.term || '').trim();
  if (!k) return null;
  const e = { k, name: String(a.name || '').trim(), on: a.on !== false, scenario: _drainWatchScenario(a.scenario) };
  // 来路：ai＝系统认出来的（必须带原话依据），manual＝老板自己加的。两种都能一键删
  e.auto = String(a.auto || '').trim() === 'ai' ? 'ai' : 'manual';
  const why = String(a.why || '').replace(/\s+/g, ' ').trim();
  if (why) e.why = why.slice(0, 200);
  // 这个号单独设的节奏（小时）：不写＝跟随整列 acctRun
  const h = Number(a.hours) || 0;
  if (h > 0) e.hours = h;
  return e;
}
function drainAccountLabel(ac) {
  if (!ac) return '';
  return ac.name || _drainProfileId(ac.k) || ac.k;
}
/* 名单里这一档是不是「只拦不盯」：不进她主页、不排队列，只在认上人的那一次改口径 */
function drainWatchNoVisit(scenario) {
  const s = _drainWatchScenario(scenario);
  return s === 'selfsell' || s === 'blocked';
}
/* 🤖 系统认出来的「别再碰她」作者，自动进名单（2026-11-28 老板定：AI 可以自动加，但只认硬依据）。
   两道硬杠：① 必须有可引用的依据（她自己的原话／这条挂的商品团购门店），光「看着像同行」不进这里；
   ② 只允许进「只拦不盯」那两档，不会替老板去盯一个新号。
   本机这份先顶住（同作者下面还有笔记时不用再判一次），同时递公网——公网那本才是真源，
   老板在他看的那页能看见「拦了谁、凭什么」，一行就能删。 */
async function drainAutoWatchAdd(scenario, o) {
  o = o || {};
  const sc = _drainWatchScenario(scenario);
  if (!drainWatchNoVisit(sc)) return { ok: false, reason: '只允许自动记「只拦不盯」这类' };
  const uid = String(o.uid || '').trim();
  const name = String(o.name || '').trim();
  const why = String(o.why || '').replace(/\s+/g, ' ').trim();
  if (!uid && !name) return { ok: false, reason: '没读到作者身份，先不记' };
  if (!why) return { ok: false, reason: '没有可引用的原话/挂载依据，不自动进名单' };
  const k = uid ? ('https://www.xiaohongshu.com/user/profile/' + uid) : ('name:' + name);
  let cfg = null;
  try { cfg = await drainGetScanCfg(); } catch (_) { return { ok: false, reason: '读不到获客配置' }; }
  const list = Array.isArray((cfg || {}).accounts) ? cfg.accounts.slice() : [];
  const pid = _drainProfileId(k);
  const dup = list.some(a => a && ((pid && _drainProfileId(a.k) === pid) || (!pid && name && String(a.name || '') === name)));
  if (dup) return { ok: true, dup: true };
  const entry = _drainAcctEntry({ k, name, on: true, scenario: sc, auto: 'ai', why });
  if (!entry) return { ok: false, reason: '名单条目没建起来' };
  try { await drainSaveScanCfg(Object.assign({}, cfg, { accounts: list.concat([entry]) })); } catch (_) {}
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
      Promise.resolve(chrome.runtime.sendMessage({ type: 'ex.watchadd', entry })).catch(() => {});
    }
  } catch (_) {}
  return { ok: true, entry };
}
/* 主页链接的稳定指纹：/user/profile/<id>。同一博主的 xsec_token 会变，
   身份/去重都认这个 id，别拿整条 URL 当身份（URL 本身要留着，带 token 才打得开） */
function _drainProfileId(u) {
  const m = String(u || '').match(/\/user\/profile\/([^/?#]+)/);
  return m ? m[1] : '';
}


function drainMatchWatchAccount(cfg, authorUid, authorName) {
  const uid = String(authorUid || '').trim();
  const norm = (s) => String(s || '').replace(/[\s@·.。，,]/g, '').toLowerCase();
  const name = norm(authorName);
  const list = ((cfg && cfg.accounts) || []).filter(a => a && a.k && a.on !== false);
  if (uid) {
    for (const a of list) {
      const id = _drainProfileId(a.k);
      if (id && id === uid) return { scenario: _drainWatchScenario(a.scenario), label: drainAccountLabel(a), account: a, by: 'id' };
    }
    return null;
  }
  if (!name) return null;
  for (const a of list) {
    if (a.name && norm(a.name) === name) return { scenario: _drainWatchScenario(a.scenario), label: drainAccountLabel(a), account: a, by: 'name' };
  }
  return null;
}



function drainDecideNote(o) {
  o = o || {};
  if (o.forceAction) return { action: o.forceAction, text: o.forceText || o.forceAction, reason: o.forceReason || '' };
  const matched = o.matched || '';
  const v = o.verdict || '';
  const mode = o.mode || '';
  const hasProsp = !!o.hasProspects;
  const collect = o.collect !== false;
  const allowNote = !mode || mode === 'note' || mode === 'both';
  const allowReply = !mode || mode === 'both' || mode === 'reply';
  
  if (matched === 'rival') {
    if (hasProsp && collect) return { action: 'collect', text: '只蹲人：不评论，把评论区的人收进清单', reason: '竞对笔记' };
    return { action: 'skip', text: '只蹲人：这篇没有可收的人', reason: '竞对笔记' };
  }
  
  if (v === 'blocked' || o.typeMode === 'block') return { action: 'skip', text: '跳过：这类帖完全不碰', reason: o.blockReason || '悲伤 / 纠纷：不评也不收' };
  
  if (o.typeMode === 'silent') {
    const tName = (DRAIN_NOTE_TYPE_DEF[o.typeId] || {}).name || '这类帖';
    if (collect && hasProsp) return { action: 'collect', text: '只收人：不留言，把评论区的人收进清单', reason: tName + ' · 只收人' };
    return { action: 'skip', text: '跳过：' + tName + '不留言', reason: tName + ' · 这一篇没有可收的人' };
  }
  
  if (v === 'ignore' || o.typeMode === 'ignore') {
    return { action: 'skip', text: '跳过：这篇没话题，不评也不收人', reason: '普通日常帖，没有能接着聊的话头' };
  }
  
  if (o.fallback) {
    if (allowReply && hasProsp) return { action: 'reply', text: '只回评论区', reason: '这篇没判出有没有话题，不评笔记，评论区的人照回' };
    if (collect && hasProsp) return { action: 'collect', text: '只收人', reason: '这篇没判出有没有话题，不评笔记，只收人' };
    return { action: 'skip', text: '跳过', reason: '这篇没判出有没有话题，也没有可做的事' };
  }
  
  if (matched === 'highv') {
    
    if (allowNote) {
      if (v === 'grab') return { action: 'grab', text: '抢第一条（大V写法）', reason: '有话题 · 前排还没定调' };
      if (v === 'worth') return { action: 'comment', text: '评一句（大V写法）', reason: '有话题，值得补一句' };
    }
    if (allowReply && hasProsp) return { action: 'reply', text: '不评笔记，只回接我话的人', reason: allowNote ? '这篇没得接，但有人接着聊' : '玩法配的是「不评笔记」' };
    return { action: 'skip', text: '跳过：大V这篇没得接', reason: 'AI 判定没有话头' };
  }
  
  if (v === 'grab' && allowNote) return { action: 'grab', text: '抢第一条', reason: '有话题 · 前排还没定调' };
  if (v === 'worth' && allowNote) return { action: 'comment', text: '在笔记下评一句', reason: '有话题，值得补一句' };
  if (allowReply && hasProsp) return { action: 'reply', text: '只回评论区', reason: '笔记不评，评论区有人' };
  if (collect && hasProsp) return { action: 'collect', text: '只收人', reason: '不评论，收进清单' };
  return { action: 'skip', text: '跳过', reason: '这篇没有可做的事' };
}


function drainAccountState(ac, cfg, now) {
  now = now || Date.now();
  const off = { mode: 'off', due: false, lastAt: 0, nextAt: 0, hours: 0 };
  if (!ac || !ac.k || ac.on === false) return off;
  if (drainWatchNoVisit(ac.scenario)) return Object.assign({}, off, { noVisit: true });
  const g = (((cfg || {}).acctRun) || {})[ac.scenario] || DRAIN_ACCT_RUN_DEFAULT[ac.scenario];
  let m = _drainRunNorm(g);
  
  if (m.mode !== 'off' && Number(ac.hours) > 0) m = { mode: 'interval', hours: Math.max(1, Number(ac.hours)) };
  if (m.mode === 'off') return off;
  const lastAt = Number(((((cfg || {}).kwRuns) || {})[ac.k] || {})[ac.scenario]) || 0;
  if (m.mode === 'each') return { mode: 'each', due: true, lastAt, nextAt: 0, hours: 0 };
  
  const nextAt = lastAt ? lastAt + m.hours * 3600e3 : 0;
  return { mode: 'interval', hours: m.hours, due: !lastAt || now >= nextAt, lastAt, nextAt };
}



function drainWordTypeOn(entry, scenario) {
  const t = entry && entry.types && entry.types[scenario];
  if (t === true) return true;
  if (t === false) return false;
  if (t && typeof t === 'object') return t.mode !== 'off' && t.on !== false;
  return false;
}

 
function _drainRunNorm(one) {
  const m = (one && one.mode) || 'each';
  if (m === 'off') return { mode: 'off' };
  if (m === 'interval') return { mode: 'interval', hours: Math.max(1, parseInt(one && one.hours, 10) || DRAIN_MODE_HOURS_DEFAULT) };
  return { mode: 'each' };
}

 
function drainTypeMode(entry, scenario, cfg) {
  if (!drainWordTypeOn(entry, scenario)) return { mode: 'off' };
  const g = (((cfg || {}).typeRun) || {})[scenario] || DRAIN_TYPE_RUN_DEFAULT[scenario];
  return _drainRunNorm(g);
}




function _drainRunKey(scenario, plat, passId) {
  const s = String(scenario || '') + (passId ? ('#' + String(passId)) : '');
  return (plat && plat !== 'xhs') ? (s + '@' + plat) : s;
}
function drainPassState(entry, scenario, cfg, now, plat, passId) {
  now = now || Date.now();
  const m = drainTypeMode(entry, scenario, cfg);
  if (m.mode === 'off') return { mode: 'off', due: false, lastAt: 0, nextAt: 0, hours: 0 };
  let lastAt = Number(((((cfg || {}).kwRuns) || {})[entry.k] || {})[_drainRunKey(scenario, plat, passId)]) || 0;
  
  if (passId && !lastAt) lastAt = Number(((((cfg || {}).kwRuns) || {})[entry.k] || {})[_drainRunKey(scenario, plat)]) || 0;
  if (m.mode === 'each') return { mode: 'each', due: true, lastAt, nextAt: 0, hours: 0 };
  
  const nextAt = lastAt ? lastAt + m.hours * 3600e3 : 0;
  return { mode: 'interval', hours: m.hours, due: !lastAt || now >= nextAt, lastAt, nextAt };
}






 
function drainStripCity(keyword, city) {
  const kw = String(keyword || '').trim();
  const c = String(city || '').trim();
  if (!kw || !c) return kw;
  return kw.split(c).join(' ').replace(/\s+/g, ' ').trim();
}

function drainKeywordPasses(kw, cfg, now, opts) {
  const o = opts || {};
  const c = _drainNormalizeScanCfg(cfg || {});
  const raw = _drainPoolEntry(kw);
  if (!raw) return [];
  
  const entry = (kw && typeof kw === 'object') ? raw : ((c.keywords || []).find(e => e.k === raw.k) || raw);
  if (entry.on === false) return [];
  const keyword = entry.k;
  
  const city = String(c.city || '').trim();
  
  const topSorts = DRAIN_DEFAULT_TOP_SORTS;
  const sel = drainPbSelMap(c, now);
  const out = [];
   
  const add = (pass) => {
    const pid = drainPassId(pass);
    if (o.passId && pid !== String(o.passId)) return;
    if (!o.force && !drainPassState(entry, pass.scenario, c, now, '', pid).due) return;
    pass.passId = pid;
    pass.passLabel = drainPassFilter(pass);
    out.push(pass);
  };
  for (const meta of DRAIN_TYPE_META) {
    if (DRAIN_PB_HIDDEN.indexOf(meta.scenario) >= 0) continue;   
    if (o.only && meta.scenario !== o.only) continue;
    
    if (drainTypeMode(entry, meta.scenario, c).mode === 'off') continue;
    
    if (!o.force && !(sel[meta.scenario] && sel[meta.scenario].has(keyword))) continue;
    if (meta.needCity && !city) continue;
    if (meta.painWords) {
      for (const w of DRAIN_PAIN_WORDS) add({ k: keyword, scenario: 'pain', term: keyword + ' ' + w, sort: 'comments', pw: w });
      continue;
    }
    if (meta.scenario === 'local' || meta.scenario === 'cross') {
      
      add({ k: keyword, scenario: meta.scenario, term: drainStripCity(keyword, city), sort: 'comments', region: 'same' });
      continue;
    }
    if (meta.scenario === 'top') {
      

      for (const s of topSorts) {
        add({ k: keyword, scenario: 'top', term: keyword, sort: s });
      }
      continue;
    }
    add({ k: keyword, scenario: meta.scenario, term: drainStripCity(keyword, city), sort: 'comments', region: 'same' });
  }
  return out;
}

 
function drainNextDueAt(entry, cfg, now) {
  now = now || Date.now();
  let next = 0;
  for (const meta of DRAIN_TYPE_META) {
    const st = drainPassState(entry, meta.scenario, cfg, now);
    if (st.mode === 'interval' && st.nextAt > now) next = next ? Math.min(next, st.nextAt) : st.nextAt;
  }
  return next;
}

 
function _uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
 
function _drainNormalizeNotes(list) {
  const arr = Array.isArray(list) ? list : [];
  for (const n of arr) if (n && DRAIN_LEGACY[n.scenario]) n.scenario = DRAIN_LEGACY[n.scenario];
  return arr;
}
async function drainLoad() {
  const d = await chrome.storage.local.get(DRAIN_KEY);
  return _drainNormalizeNotes(Array.isArray(d[DRAIN_KEY]) ? d[DRAIN_KEY] : []);
}
async function drainSave(a) { await chrome.storage.local.set({ [DRAIN_KEY]: _drainNormalizeNotes(Array.isArray(a) ? a.slice() : a) }); }
async function drainGetScanCfg() {
  const d = await chrome.storage.local.get(DRAIN_SCAN_KEY);
  const raw = (d && d[DRAIN_SCAN_KEY]) || {};
  const cfg = _drainNormalizeScanCfg(raw);
   
  if (Number(raw.talkSeed || 0) < DRAIN_TALK_V || (raw.pbPack && !raw.pbSeed)) {
    try { await chrome.storage.local.set({ [DRAIN_SCAN_KEY]: cfg }); } catch (_) {}
  }
  
  
  try {
    const c = (typeof Storage !== 'undefined' && Storage && Storage.getConfig)
      ? await Storage.getConfig()
      : (typeof readConfigPlain === 'function' ? await readConfigPlain() : null);
    const mc = (c && c.myCity) || {};
    cfg.city = String(mc.city || mc.ipLocation || '').trim();
    const scm = String((c && c.sameCityMode) || '').trim();
    cfg.sameCityMode = ['force', 'priority', 'off'].includes(scm) ? scm : 'priority';
  } catch (_) {}
  return cfg;
}
async function drainSaveScanCfg(c) {
  const cfg = _drainNormalizeScanCfg(c);
  await chrome.storage.local.set({ [DRAIN_SCAN_KEY]: cfg });
  await drainSyncEnabledKeywords(cfg);
  return cfg;
}





function _drainMergeRivalIntoLocal(cfg) {
  if (Number(cfg.v || 1) >= 9) return;
  const prevPb = (cfg.pbPlan && typeof cfg.pbPlan === 'object' && !Array.isArray(cfg.pbPlan)) ? cfg.pbPlan : {};
  if (prevPb.rival && typeof prevPb.rival === 'object') {
    const localRaw = (prevPb.local && typeof prevPb.local === 'object') ? prevPb.local : null;
    const base = drainPbPlanNorm(localRaw, 'local');
    const rv = drainPbPlanNorm(prevPb.rival, 'rival');
    prevPb.local = {
      days: Array.from(new Set([...(base.days || []), ...(rv.days || [])])).sort((a, b) => a - b),
      perDay: Math.max(base.perDay || 3, rv.perDay || 2),
      store: (localRaw && DRAIN_PB_STORE[localRaw.store]) ? localRaw.store : 'identity',
    };
    delete prevPb.rival;
  }
  cfg.pbPlan = prevPb;
  (cfg.keywords || []).forEach(e => {
    if (!e || !e.types || typeof e.types !== 'object') return;
    if (e.types.rival) e.types.local = true;
    delete e.types.rival;
  });
  const prevTalk = (cfg.pbTalk && typeof cfg.pbTalk === 'object' && !Array.isArray(cfg.pbTalk)) ? cfg.pbTalk : {};
  if (prevTalk.rival && !prevTalk.local) {
    prevTalk.local = Object.assign({}, prevTalk.rival);
  }
  delete prevTalk.rival;
  cfg.pbTalk = prevTalk;
  cfg.v = 9;
}





function _drainStoreTierV10(cfg, nextPb) {
  if (Number(cfg.v || 1) >= 10) return;
  Object.keys(DRAIN_PB_STORE_V9).forEach(s => {
    const p = nextPb && nextPb[s];
    if (!p) return;
    const want = (DRAIN_PB_DEFAULT[s] || {}).store;
    if (want && p.store === DRAIN_PB_STORE_V9[s] && want !== p.store) p.store = want;
  });
}

 
function _drainTalkTierV10(nextTalk) {
  Object.keys(DRAIN_TALK_V9).forEach(s => {
    const t = nextTalk && nextTalk[s];
    if (t && String(t.text || '').trim() === DRAIN_TALK_V9[s]) t.text = DRAIN_TALK_DEFAULT[s];
  });
}





function _drainNormalizeScanCfg(raw) {
  const cfg = Object.assign({
    sources: [], keywords: [], accounts: [], types: Object.assign({}, DRAIN_DEFAULT_TYPES),
    autoScanMin: 0, lastScanAt: 0, lastScanSummary: null, kwRuns: {},
    batches: [], batchPlan: {},
  }, raw || {});
  
  cfg.plats = drainPlatsNorm(cfg.plats);
  
  
  if (Number(cfg.v || 1) < 2) {
    const keywords = [], manual = [];
    for (const s of (cfg.sources || [])) {
      const term = String((s && s.term) || '').trim();
      if (!term) continue;
      if ((s.kind || 'search') === 'profile') { manual.push(s); continue; }  
      const id = drainScenarioId(s.scenario || 'latest');
      
      if (id === 'local' || id === 'pain') continue;
      keywords.push(term);
    }
    cfg.keywords = Array.from(new Set(keywords));
    cfg.sources = manual;
  }
  
  cfg.accounts = (Array.isArray(cfg.accounts) ? cfg.accounts : []).map(a => _drainAcctEntry(a)).filter(Boolean);
  
  
  const legacyTerms = [];
  cfg.sources = (Array.isArray(cfg.sources) ? cfg.sources : []).filter(s => {
    const term = String((s && s.term) || '').trim();
    if (!term) return false;
    if ((s.kind || 'search') === 'profile') {
      const e = _drainAcctEntry({ k: term, scenario: s.scenario });
      if (e && !cfg.accounts.some(x => x.k === e.k)) cfg.accounts.push(e);
    } else legacyTerms.push(term);
    return false;
  });
  
  const seen = new Set();
  cfg.keywords = (Array.isArray(cfg.keywords) ? cfg.keywords : []).map(k => _drainPoolEntry(k))
    .filter(e => { if (!e || seen.has(e.k)) return false; seen.add(e.k); return true; });
  for (const t of legacyTerms) {
    if (seen.has(t)) continue;
    seen.add(t);
    cfg.keywords.push(_drainPoolEntry(t, { src: 'manual' }));
  }
  cfg.kwRuns = (cfg.kwRuns && typeof cfg.kwRuns === 'object' && !Array.isArray(cfg.kwRuns)) ? cfg.kwRuns : {};
  
  const batchNames = Array.from(new Set((cfg.keywords || []).map(e => drainBatchName(e)))).filter(n => n !== DRAIN_DEFAULT_BATCH);
  cfg.batches = Array.from(new Set([...(Array.isArray(cfg.batches) ? cfg.batches.map(n => String(n || '').trim()).filter(Boolean) : []), ...batchNames]));
  const bp = (cfg.batchPlan && typeof cfg.batchPlan === 'object' && !Array.isArray(cfg.batchPlan)) ? cfg.batchPlan : {};
  cfg.batchPlan = {};
  Object.keys(bp).forEach(n => {
    if (!Array.isArray(bp[n]) || !bp[n].length) { cfg.batchPlan[n] = []; return; }
    const days = Array.from(new Set(bp[n].map(Number).filter(d => Number.isFinite(d) && d >= 0 && d <= 6)));
    cfg.batchPlan[n] = days;
  });
  
  
  
  if (Number(cfg.v || 1) < 6) {
    cfg.keywords.forEach(e => {
      if (Array.isArray(e.days)) return;
      const legacy = (cfg.batchPlan || {})[e.batch];
      if (Array.isArray(legacy) && legacy.length) e.days = legacy.slice();
    });
  }
  
  
  const prevRun = (cfg.typeRun && typeof cfg.typeRun === 'object') ? cfg.typeRun : {};
  const nextRun = {}, typesMirror = {};
  DRAIN_TYPE_META.forEach(meta => {
    const s = meta.scenario;
    const raw = prevRun[s];
    nextRun[s] = raw ? _drainRunNorm(raw)
      : ((cfg.types && cfg.types[s] === false) ? { mode: 'off' } : _drainRunNorm(DRAIN_TYPE_RUN_DEFAULT[s]));
    typesMirror[s] = nextRun[s].mode !== 'off';
  });
  cfg.typeRun = nextRun;
  cfg.types = typesMirror;
  
  const prevAcctRun = (cfg.acctRun && typeof cfg.acctRun === 'object') ? cfg.acctRun : {};
  const nextAcctRun = {};
  ['highv', 'rival'].forEach(s => { nextAcctRun[s] = _drainRunNorm(prevAcctRun[s] || DRAIN_ACCT_RUN_DEFAULT[s]); });
  cfg.acctRun = nextAcctRun;
  
  const _qa = (cfg.queueAuto && typeof cfg.queueAuto === 'object' && !Array.isArray(cfg.queueAuto)) ? cfg.queueAuto : {};
  cfg.queueAuto = {
    enabled: _qa.enabled === undefined ? true : !!_qa.enabled,
    days: Array.from(new Set((Array.isArray(_qa.days) ? _qa.days : []).map(Number).filter(d => Number.isFinite(d) && d >= 0 && d <= 6))),
    from: /^\d{1,2}:\d{2}$/.test(String(_qa.from || '').trim()) ? String(_qa.from).trim() : '09:00',
    to: /^\d{1,2}:\d{2}$/.test(String(_qa.to || '').trim()) ? String(_qa.to).trim() : '18:00',
  };
  



  if (Number(cfg.v || 1) < 7) {
    cfg.keywords.forEach(e => {
      if (!e.types || typeof e.types !== 'object') e.types = {};
      DRAIN_TYPE_META.forEach(m => {
        
        if (!(m.scenario in e.types)) e.types[m.scenario] = (m.scenario !== 'cross');
      });
    });
  }
  _drainMergeRivalIntoLocal(cfg);
   
  drainSeedFromPack(cfg);
  const prevPb = (cfg.pbPlan && typeof cfg.pbPlan === 'object' && !Array.isArray(cfg.pbPlan)) ? cfg.pbPlan : null;
  const nextPb = {};
  DRAIN_PB_ORDER.forEach(s => {
    if (prevPb && prevPb[s] && typeof prevPb[s] === 'object') { nextPb[s] = drainPbPlanNorm(prevPb[s], s); return; }
    const base = drainPbPlanNorm(null, s);
    
    if (s !== 'highv') {
      const days = new Set();
      (cfg.keywords || []).forEach(e => {
        if (!drainWordTypeOn(e, s)) return;
        if (Array.isArray(e.days)) e.days.forEach(d => { if (d >= 0 && d <= 6) days.add(d); });
      });
      if (days.size) base.days = Array.from(days).sort((a, b) => a - b);
    }
    nextPb[s] = base;
  });
   
  if (!cfg.pbCitySeed && ['force', 'priority', 'off'].includes(String(cfg.sameCityMode || ''))) {
    DRAIN_PB_ORDER.forEach(s => { if (nextPb[s]) nextPb[s].city = String(cfg.sameCityMode); });
    cfg.pbCitySeed = true;
  }
  cfg.pbPlan = nextPb;
   
  _drainStoreTierV10(cfg, nextPb);
  


  const prevTalk = (cfg.pbTalk && typeof cfg.pbTalk === 'object' && !Array.isArray(cfg.pbTalk)) ? cfg.pbTalk : {};
  const nextTalk = {};
  if (Number(cfg.talkSeed || 0) < DRAIN_TALK_V) {
    const at = Date.now();
    DRAIN_PB_ORDER.forEach(s => {
       
      const text = drainPbCopy(cfg, s, 'talk') || DRAIN_TALK_DEFAULT[s];
      if (!text) return;
      nextPb[s].store = DRAIN_PB_DEFAULT[s].store || nextPb[s].store;
      nextTalk[s] = { text: text, persona: '', at, v: DRAIN_TALK_V };
    });
    cfg.talkSeed = DRAIN_TALK_V;
  } else {
    DRAIN_PB_ORDER.forEach(s => { const t = drainPbTalkNorm(prevTalk[s]); if (t) nextTalk[s] = t; });
  }
  cfg.pbTalk = nextTalk;
  _drainTalkTierV10(nextTalk);
   
  cfg.noteTypes = drainNoteTypesNorm(cfg.noteTypes);
  cfg.v = 10;
  return cfg;
}



async function drainSyncEnabledKeywords(cfgIn) {
  let cfg = cfgIn || await drainGetScanCfg();
  let enabled = (cfg.keywords || []).filter(e => e.on !== false).map(e => e.k);
  try {
    const d = await chrome.storage.local.get('auto_water_config');
    const aw = d['auto_water_config'] || {};
    const cur = (Array.isArray(aw.keywords) ? aw.keywords : []).map(x => String(x || '').trim()).filter(Boolean);
    if (!cfg.keywords.length && cur.length) {
      cfg.keywords = cur.map(k => _drainPoolEntry(k));
      enabled = cur.slice();
      await chrome.storage.local.set({ [DRAIN_SCAN_KEY]: _drainNormalizeScanCfg(cfg) });
    } else {
      const same = cur.length === enabled.length && cur.every((x, i) => x === enabled[i]);
      if (!same) {
        aw.keywords = enabled;
        aw.schedule = aw.schedule || {};
        const ki = parseInt(aw.schedule.kwIdx, 10);
        if (!(ki >= 0 && ki < enabled.length)) aw.schedule.kwIdx = 0;
        await chrome.storage.local.set({ auto_water_config: aw });
        if (enabled[0]) await chrome.storage.local.set({ _aw_last_keyword: enabled[0] });
      }
    }
  } catch (e) { console.warn('[词池] 同步获客关键词失败:', (e && e.message) || e); }
  try { if (typeof window !== 'undefined' && typeof window._kwBarReload === 'function') await window._kwBarReload(); } catch (_) {}
  return enabled;
}



async function drainPoolApplyList(list, max) {
  const cfg = await drainGetScanCfg();
  const m = Number(max);
  const maxN = (isFinite(m) && m >= 1) ? m : Infinity;
  const want = Array.from(new Set((list || []).map(x => String(x || '').trim()).filter(Boolean)))
    .map(k => drainStripCity(k, cfg.city)).filter(Boolean);
  const byKey = new Map((cfg.keywords || []).map(e => [e.k, e]));
  const next = [];
  for (const k of want) {
    const e = byKey.get(k);
    if (e) { e.on = true; byKey.delete(k); next.push(e); }
    else if (next.length < maxN) next.push(_drainPoolEntry(k, { src: 'manual' }));
  }
  for (const e of byKey.values()) { e.on = false; next.push(e); }
  cfg.keywords = next.slice(0, maxN);
  await drainSaveScanCfg(cfg);
  return cfg.keywords.filter(e => e.on !== false).map(e => e.k);
}

 
let _drainPoolMaxCache = 0;
async function drainPoolMax() {
  if (_drainPoolMaxCache) return _drainPoolMaxCache;
  try {
    const r = await chrome.runtime.sendMessage({ action: 'getEdition' });
    const v = Number(r && r.edition && r.edition.keywordMax);
    _drainPoolMaxCache = (isFinite(v) && v >= 1) ? v : Infinity;
  } catch (_) { _drainPoolMaxCache = Infinity; }
  return _drainPoolMaxCache;
}

 
async function drainPoolWordsFor(scenario) {
  const cfg = await drainGetScanCfg();
  return (cfg.keywords || [])
    .filter(e => e.on !== false && drainWordTypeOn(e, scenario))
    .map(e => e.k);
}
if (typeof window !== 'undefined') window.drainPoolWordsFor = drainPoolWordsFor;



async function drainMarkPassRan(k, scenario, at, plat, passId) {
  const key = String(k || '').trim();
  if (!key || !scenario) return;
  const cfg = await drainGetScanCfg();
  cfg.kwRuns[key] = Object.assign({}, cfg.kwRuns[key] || {}, { [_drainRunKey(scenario, plat, passId)]: at || Date.now() });
  await drainSaveScanCfg(cfg);
}





const DRAIN_QUEUE_KEY = 'drain_queue';
const DRAIN_QUEUE_DONE_KEEP = 60;



function _drainQKey(k, s, plat, passId) {
  const base = String(k || '').trim() + '|' + String(s || '') + (passId ? ('#' + String(passId)) : '');
  return (plat && plat !== 'xhs') ? (base + '@' + plat) : base;
}


function _drainQHit(x, k, s, plat, passId) {
  if (!x) return false;
  const key = _drainQKey(k, s, plat, passId);
  if (_drainQKey(x.k, x.scenario, x.plat, x.passId) === key) return true;
  return !x.passId && _drainQKey(x.k, x.scenario, x.plat) === _drainQKey(k, s, plat);
}


function drainIsLegacyDone(rec, cfg) {
  if (!rec || rec.passId) return false;
  const s = String(rec.scenario || '');
  if (s === 'daily' || s === 'highv') return false;
  const k = String(rec.k || '').trim();
  if (!k || /^https?:\/\//i.test(k)) return false;
  const accts = (((cfg || {}).accounts) || []).map(a => String((a && a.k) || '').trim());
  return accts.indexOf(k) < 0;
}
 
function _drainQName(x) { return (x && (x.label || x.k)) || ''; }function _drainQItem(x) {
  if (!x) return null;
  const k = String(x.k || '').trim();
  if (!k) return null;
  return {
    k,
    label: String(x.label || ''),   
    scenario: drainScenarioId(x.scenario),
     
    passId: String(x.passId || ''),
    passLabel: String(x.passLabel || ''),
    plat: (x.plat === 'dy') ? 'dy' : 'xhs',   
    

    day: String(x.day || ''),
    at: Number(x.at) || 0,
     
    n: Number(x.n) || 0,
    foundN: Number(x.foundN) || 0,
    commentN: Number(x.commentN) || 0,
     
    allSkipped: !!x.allSkipped,
    note: String(x.note || ''),
    
    
    notes: (Array.isArray(x.notes) ? x.notes : [])
      .map(n => ({ id: String((n && n.id) || ''), t: String((n && n.t) || '').slice(0, 60), s: Number(n && n.s) || 0 }))
      .filter(n => n.t && n.s > 0)
      .slice(0, 50),
  };
}
function _drainQNorm(raw) {
  const q = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
  const arr = (a) => (Array.isArray(a) ? a : []).map(_drainQItem).filter(Boolean);
  const dm = (q.dailyMark && typeof q.dailyMark === 'object') ? q.dailyMark : {};
  

  const plan = (Array.isArray(q.dailyPlan) ? q.dailyPlan : []).map(x => {
    const k = String((x && (x.k || x.id)) || '').trim();
    if (!k) return null;
    const at = Number(x && x.at) || 0;
    return { id: String((x && x.id) || ('dp' + at + '_' + k)), k, label: String((x && x.label) || ''), at };
  }).filter(Boolean);
  

  const tp = (q.todayPlan && typeof q.todayPlan === 'object') ? q.todayPlan : {};
   
  const dr = (q.drop && typeof q.drop === 'object') ? q.drop : {};
  return {
    v: 1,
    running: _drainQItem(q.running) || null,
    carry: arr(q.carry),
    manual: arr(q.manual),
    done: arr(q.done).slice(0, DRAIN_QUEUE_DONE_KEEP),
    dailyPlan: plan,
    
    dailyMark: { lastAt: Number(dm.lastAt) || 0 },
    drop: {
      day: String(dr.day || ''),
      keys: (Array.isArray(dr.keys) ? dr.keys : []).map(x => String(x || '')).filter(Boolean).slice(0, 600),
    },
     
    skipDay: {
      day: String((q.skipDay && q.skipDay.day) || ''),
      keys: ((q.skipDay && Array.isArray(q.skipDay.keys)) ? q.skipDay.keys : []).map(x => String(x || '')).filter(Boolean).slice(0, 80),
    },
     
    blocked: (function () {
      const bk = (q.blocked && typeof q.blocked === 'object') ? q.blocked : {};
      const rows = (Array.isArray(bk.rows) ? bk.rows : []).map(x => {
        const k = String((x && x.k) || '').trim();
        if (!k) return null;
        return {
          k, label: String((x && x.label) || ''), scenario: drainScenarioId(x && x.scenario),
          passId: String((x && x.passId) || ''), passLabel: String((x && x.passLabel) || ''),
          plat: (x && x.plat === 'dy') ? 'dy' : 'xhs', why: String((x && x.why) || ''),
          at: Number(x && x.at) || 0, n: Number(x && x.n) || 0,
        };
      }).filter(Boolean).slice(0, 200);
      return { day: String(bk.day || ''), rows };
    })(),
     
    lastStop: (q.lastStop && typeof q.lastStop === 'object' && q.lastStop.why)
      ? {
        k: String(q.lastStop.k || ''), label: String(q.lastStop.label || ''), scenario: String(q.lastStop.scenario || ''),
        passId: String(q.lastStop.passId || ''), passLabel: String(q.lastStop.passLabel || ''),
        plat: String(q.lastStop.plat || 'xhs'), why: String(q.lastStop.why || ''),
        at: Number(q.lastStop.at) || 0, n: Number(q.lastStop.n) || 0, global: !!q.lastStop.global,
      }
      : null,
    todayPlan: {
      day: String(tp.day || ''),
      at: Number(tp.at) || 0,
      keys: (Array.isArray(tp.keys) ? tp.keys : []).map(x => String(x || '')).filter(Boolean).slice(0, 600),
      
      sig: String(tp.sig || ''),
      
      cfg: (tp.cfg && typeof tp.cfg === 'object' && !Array.isArray(tp.cfg)) ? tp.cfg : null,
    },
  };
}
async function drainGetQueue() {
  const d = await chrome.storage.local.get(DRAIN_QUEUE_KEY);
  return _drainQNorm(d && d[DRAIN_QUEUE_KEY]);
}
async function drainSaveQueue(q) {
  const next = _drainQNorm(q);
  await chrome.storage.local.set({ [DRAIN_QUEUE_KEY]: next });
  

  drainPushQueue(next);
  return next;
}
 
function drainPushQueue(q) {
  try {
    if (typeof window !== 'undefined' && window.__XHS_DEMO_SHIM__) return;
    if (typeof chrome === 'undefined' || !chrome.runtime || typeof chrome.runtime.sendMessage !== 'function') return;
    if (!chrome.runtime.id || chrome.runtime.id === 'demo-page') return;
    chrome.runtime.sendMessage({ type: 'ex.queue.push', queue: q }, () => { void (chrome.runtime && chrome.runtime.lastError); });
  } catch (_) {}
}


async function drainQueueTouch(patch) {
  const p = patch || {};
  const q = await drainGetQueue();
  const it = q.running;
  if (!it) return null;
  const next = Object.assign({}, it);
  if (p.n != null) next.n = Math.max(0, Number(p.n) || 0);
  if (p.foundN != null) next.foundN = Math.max(0, Number(p.foundN) || 0);
  if (p.commentN != null) next.commentN = Math.max(0, Number(p.commentN) || 0);
  return await drainSaveQueue(Object.assign({}, q, { running: next }));
}



function drainRowRuleOf(cfg) {
  const r = (cfg && cfg.rowRule && typeof cfg.rowRule === 'object') ? cfg.rowRule : {};
  const num = (v, d, lo, hi) => {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) && n >= lo ? Math.min(hi, n) : d;
  };
  return { passes: num(r.passes, 2, 1, 10), minComments: num(r.minComments, 2, 0, 50), minNotes: num(r.minNotes, 3, 1, 50) };
}


function drainDailyOn() {
  try {
    if (typeof editionFeatureOn === 'function') return !!editionFeatureOn('dailyBrowse');
    if (typeof Edition !== 'undefined' && Edition.hasFeature) return !!Edition.hasFeature('dailyBrowse');
  } catch (_) {}
  return true;
}



async function drainDailyCtx() {
  try {
    if (typeof DailyBrowse === 'undefined') return null;
    if (!drainDailyOn()) return null;
    return { cfg: await DailyBrowse.getConfig(), daily: await DailyBrowse.getDaily() };
  } catch (_) { return null; }
}

function _drainDayKey(now) {
  const d = new Date(now || Date.now());
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
 
function drainQRecDay(x) {
  return String((x && x.day) || '') || _drainDayKey((x && x.at) || Date.now());
}
 
function drainQDropSet(q, now) {
  const dr = (q && q.drop) || {};
  if (String(dr.day || '') !== _drainDayKey(now)) return new Set();
  return new Set((dr.keys || []).map(String));
}


function drainQSkipDaySet(q, now) {
  const s = (q && q.skipDay) || {};
  if (String(s.day || '') !== _drainDayKey(now)) return new Set();
  return new Set((s.keys || []).map(String));
}


function drainQRowLive(rec, cfgIn) {
  if (!rec) return false;
  const c = _drainNormalizeScanCfg(cfgIn || {});
  const sc = drainScenarioId(rec.scenario);
  if (sc === 'daily') return true;
  const plat = String(rec.plat || 'xhs');
  if (DRAIN_PLATS.indexOf(plat) < 0) return false;
  if (sc === 'highv' || sc === 'rival') {
    const a = (c.accounts || []).find(x => x.k === rec.k && drainScenarioId(x.scenario) === sc);
    return !!a && a.on !== false;
  }
  const e = (c.keywords || []).find(x => x.k === rec.k);
  if (!e) return false;
  return e.on !== false && drainTypeMode(e, sc, c).mode !== 'off';
}




function drainQueuePlan(cfgIn, qIn, now, dbIn) {
  now = now || Date.now();
  const q = _drainQNorm(qIn);
  


  const cfgNow = _drainNormalizeScanCfg(cfgIn || {});
  const tpLock = (q.todayPlan && q.todayPlan.day === _drainDayKey(now)) ? q.todayPlan : null;
  const lockedCfg = (tpLock && tpLock.cfg && tpLock.sig && tpLock.sig === drainCfgSig(cfgNow)) ? tpLock.cfg : null;
  const cfg = _drainNormalizeScanCfg(lockedCfg || cfgIn || {});
  


  if (lockedCfg) cfg.kwRuns = cfgNow.kwRuns || {};
  const db = dbIn || null;
  const dbOn = !!(db && db.cfg && db.cfg.enabled);
  

  const dayDir = (typeof DailyBrowse !== 'undefined' && DailyBrowse.dir)
    ? DailyBrowse.dir()
    : { id: 'd1', name: '日常浏览' };
  const carryAt = {}, manualAt = {}, carryRec = {}, manualRec = {};
  q.carry.forEach(c => { const k = _drainQKey(c.k, c.scenario, c.plat, c.passId); carryAt[k] = c.at || 1; carryRec[k] = c; });
  q.manual.forEach(c => { const k = _drainQKey(c.k, c.scenario, c.plat, c.passId); manualAt[k] = c.at || 1; manualRec[k] = c; });
  


  const dayKey = _drainDayKey(now);
  const recDay = drainQRecDay;
  const pending = [], pendKeys = new Set();
  const addPend = (x) => {
    const pk = _drainQKey(x.k, x.scenario, x.plat, x.passId);
    if (pendKeys.has(pk)) return;
    pendKeys.add(pk);
    pending.push(x);
  };
  const city = String(cfg.city || '').trim();
  

  const plats = drainCfgPlats(cfg);
  const dropSet = drainQDropSet(q, now);
  const blockSet = drainQBlockSet(q, now);
  const skipDaySet = drainQSkipDaySet(q, now);
  


  const rowRule = drainRowRuleOf(cfg);
  const rowFullList = [];
  const rowWhyOut = {};
  const rowDoneToday = (key, lkey) => q.done.filter(it => (drainQRecDay(it) === dayKey)
    && (_drainQKey(it.k, it.scenario, it.plat, it.passId) === key || _drainQKey(it.k, it.scenario, it.plat, it.passId) === lkey));
  const rowFullWhy = (key, lkey) => {
    const rows = rowDoneToday(key, lkey);
    if (!rows.length) return '';
    if (rows.length >= rowRule.passes) return '今天已经跑了 ' + rows.length + ' 趟';
    let last = rows[0];
    rows.forEach((x) => { if ((Number(x.at) || 0) >= (Number(last.at) || 0)) last = x; });
    if (rowRule.minComments > 0 && (Number(last.commentN) || 0) <= rowRule.minComments) {
      return '上一趟只多 ' + (Number(last.commentN) || 0) + ' 条评论';
    }
    if (rowRule.minNotes > 0 && (Number(last.foundN) || 0) < rowRule.minNotes) {
      return '上一趟只看到 ' + (Number(last.foundN) || 0) + ' 篇';
    }
    return '';
  };
  const markRowFull = (key, lkey, why) => {
    [key, lkey].forEach((x) => {
      if (!x || rowWhyOut[x] != null) return;
      rowWhyOut[x] = why;
      if (rowFullList.indexOf(x) < 0) rowFullList.push(x);
    });
  };
  const todo = [], waiting = [], noCity = [], dailyItems = [];
   
  const sel = drainPbSelMap(cfg, now);
  for (const e of (cfg.keywords || [])) {
    if (e.on === false) continue;
    for (const meta of DRAIN_TYPE_META) {
      const picked = !!(sel[meta.scenario] && sel[meta.scenario].has(e.k));
      for (const plat of plats) {
        if (plat !== 'xhs' && meta.scenario !== 'latest') continue;
        if (drainTypeMode(e, meta.scenario, cfg).mode === 'off') continue;
        
        if (meta.needCity && !city) { noCity.push({ k: e.k, scenario: meta.scenario, plat }); continue; }
        

        const passes = drainKeywordPasses(e, cfg, now, { only: meta.scenario, force: true });
        for (const pass of passes) {
          const key = _drainQKey(e.k, meta.scenario, plat, pass.passId);
           
          const lkey = _drainQKey(e.k, meta.scenario, plat);
          if (dropSet.has(key) || dropSet.has(lkey)) continue;
           
          if (blockSet.has(key) || blockSet.has(lkey)) continue;
          const st = drainPassState(e, meta.scenario, cfg, now, plat, pass.passId);
          const cRec = carryRec[key] || carryRec[lkey];
          const mRec = manualRec[key] || manualRec[lkey];
          let isCarry = !!cRec;
          const isManual = !!mRec;
           
          const carryOld = isCarry && !isManual && recDay(cRec) !== dayKey;
          if (carryOld) {
            isCarry = false;
            addPend({
              k: e.k, label: '', scenario: meta.scenario, plat, passId: pass.passId, passLabel: pass.passLabel,
              kind: 'carry', at: cRec.at || 0, day: recDay(cRec), note: cRec.note || '', why: cRec.note || '',
            });
          }
           
          if (!picked && !isCarry && !isManual) continue;
          

          if (!isCarry && !isManual && (skipDaySet.has(key) || skipDaySet.has(lkey))) continue;
           
          if (!isCarry && !isManual && rowWhyOut[key] == null) {
            const fullWhy = rowFullWhy(key, lkey);
            if (fullWhy) { markRowFull(key, lkey, fullWhy); continue; }
          }
          const item = {
            k: e.k, scenario: meta.scenario, plat, passId: pass.passId, passLabel: pass.passLabel,
            lastAt: st.lastAt, hours: st.hours || 0, nextAt: st.nextAt || 0,
            carry: isCarry, manual: isManual, carryNote: isCarry ? (cRec.note || '') : '',
             
            why: isManual ? '手插最前' : (isCarry ? '欠账没跑完' : (picked ? '玩法排到今天' : '排班外补跑')),
          };
          if (!isCarry && !isManual && !st.due) { waiting.push(item); continue; }
          const cAt = (carryAt[key] != null) ? carryAt[key] : carryAt[lkey];
          const mAt = (manualAt[key] != null) ? manualAt[key] : manualAt[lkey];
          
          item.sort = isManual ? (-2e15 - mAt) : (isCarry ? (cAt - 1e15) : (st.lastAt || 0));
          todo.push(item);
        }
      }
    }
  }
  
  
  for (const ac of (cfg.accounts || [])) {
    // 🧾 只拦不盯：这位作者不进队列（drainAccountState 已回 off，这里再挡一道，别绕过来）
    if (drainWatchNoVisit(ac.scenario)) continue;
    const st = drainAccountState(ac, cfg, now);
    if (st.mode === 'off') continue;
    const key = _drainQKey(ac.k, ac.scenario, 'xhs');
    if (dropSet.has(key)) continue;
    if (blockSet.has(key)) continue;
    const cRec = carryRec[key], mRec = manualRec[key];
    let isCarry = !!cRec;
    const isManual = !!mRec;
    const carryOld = isCarry && !isManual && recDay(cRec) !== dayKey;
    if (carryOld) {
      isCarry = false;
      addPend({
        k: ac.k, label: drainAccountLabel(ac), acct: true, scenario: ac.scenario, plat: 'xhs',
        passId: '', passLabel: '', kind: 'carry', at: cRec.at || 0, day: recDay(cRec),
        note: cRec.note || '', why: cRec.note || '',
      });
    }
    
    const apb = (ac.scenario === 'rival') ? 'local' : 'highv';
    const picked = drainPbOnDay(cfg, apb, now);
    if (!picked && !isCarry && !isManual) continue;
    const item = {
      k: ac.k, label: drainAccountLabel(ac), acct: true, scenario: ac.scenario, plat: 'xhs',
      lastAt: st.lastAt, hours: st.hours || 0, nextAt: st.nextAt || 0, carry: isCarry, manual: isManual,
      carryNote: isCarry ? (cRec.note || '') : '',
      why: isManual ? '手插最前' : (isCarry ? '欠账没跑完' : (picked ? '玩法排到今天' : '排班外补跑')),
    };
    if (!isCarry && !isManual && !st.due) { waiting.push(item); continue; }
    item.sort = isManual ? (-2e15 - manualAt[key]) : (isCarry ? (carryAt[key] - 1e15) : (st.lastAt || 0));
    todo.push(item);
  }
  



  const hasManualDaily = q.manual.some(x => x.scenario === 'daily');
  for (const x of q.manual) {
    if (x.scenario !== 'daily') continue;
    dailyItems.push({
      k: x.k, label: dayDir.name, scenario: 'daily', daily: true, manual: true,
      lastAt: (q.dailyMark || {}).lastAt || 0, nextAt: 0, sort: -2e15 - (x.at || 1), why: '你手塞的',
    });
  }
  for (const x of q.carry) {
    if (x.scenario !== 'daily') continue;
    if (hasManualDaily) continue;
     
    if (recDay(x) !== dayKey) {
      addPend({
        k: x.k, label: dayDir.name, scenario: 'daily', plat: 'xhs', passId: '', passLabel: '',
        kind: 'carry', at: x.at || 0, day: recDay(x), note: x.note || '', why: x.note || '',
      });
      continue;
    }
    dailyItems.push({
      k: x.k, label: dayDir.name, scenario: 'daily', daily: true, carry: true, carryNote: x.note || '',
      lastAt: (q.dailyMark || {}).lastAt || 0, nextAt: 0, sort: (x.at || 1) - 1e15, why: '欠账没跑完',
    });
  }
  

  for (const x of (q.dailyPlan || [])) {
    const it = {
      k: x.k, label: dayDir.name, scenario: 'daily', daily: true, planned: true,
      planId: x.id, planAt: x.at, nextAt: x.at,
      lastAt: (q.dailyMark || {}).lastAt || 0, manual: false, carry: false, why: '你手塞的',
    };
    if (x.at > now) { waiting.push(it); continue; }
    it.sort = (x.at || now) - 5e14;
    todo.push(it);
  }
  todo.push(...dailyItems);
  todo.sort((a, b) => a.sort - b.sort);
  waiting.sort((a, b) => (a.nextAt || 0) - (b.nextAt || 0));
   
  const live = (x) => drainQRowLive(x, cfg);
  const bkAll = ((q.blocked && Array.isArray(q.blocked.rows)) ? q.blocked.rows : []).filter(live);
   
  const bkToday = bkAll.filter(x => _drainDayKey(x.at) === dayKey);
  bkAll.filter(x => _drainDayKey(x.at) !== dayKey).forEach(x => addPend({
    k: x.k, label: x.label || '', scenario: x.scenario, plat: x.plat || 'xhs',
    passId: x.passId || '', passLabel: x.passLabel || '',
    kind: 'red', at: x.at || 0, day: _drainDayKey(x.at), why: x.why || '', n: Number(x.n) || 0,
  }));
   
  const liveKeys = new Set(todo.concat(waiting).map(it => _drainQKey(it.k, it.scenario, it.plat, it.passId)));
  const pendingOut = pending
    .filter(x => !liveKeys.has(_drainQKey(x.k, x.scenario, x.plat, x.passId)))
    .sort((a, b) => (b.at || 0) - (a.at || 0));
  const lsToday = (q.lastStop && _drainDayKey(q.lastStop.at) === _drainDayKey(now)) ? q.lastStop : null;
   
  const lastStop = (lsToday && (lsToday.global || drainQRowLive(lsToday, cfg))) ? lsToday : null;
  return {
    cfg, q, todo, waiting, noCity, db, dbOn,
    carry: q.carry.filter(live), manual: q.manual.filter(live), running: q.running,
    blocked: bkToday, pending: pendingOut, lastStop,
    rowFull: rowFullList, rowWhy: rowWhyOut,
  };
}



function drainQueueEmptyWhy(cfgIn, now) {
  const cfg = _drainNormalizeScanCfg(cfgIn || {});
  const now0 = now || Date.now();
  const poolOn = (cfg.keywords || []).filter(e => e.on !== false);
  const accts = (cfg.accounts || []).filter(a => a.on !== false);
  const why = [];
  if (!poolOn.length && !accts.length) why.push('词池里一个词都没有、「盯的账号」也是空的');
  const pbOff = DRAIN_PB_WORD_VISIBLE.filter(s => !drainPbPlan(cfg, s).days.length && poolOn.some(e => drainWordTypeOn(e, s)));
  if (pbOff.length) why.push(pbOff.length + ' 个玩法没勾周几（勾了才跑）：' + pbOff.map(s => drainScenarioDef(s).label).join('、'));
  const noType = poolOn.filter(e => DRAIN_TYPE_META.every(m => drainTypeMode(e, m.scenario, cfg).mode === 'off'));
  if (noType.length) why.push(noType.length + ' 个词一个玩法都没挂（在词池那张表里勾上玩法）');
  
  const city = String(cfg.city || '').trim();
  const onlyLocal = poolOn.filter(e => {
    const on = DRAIN_TYPE_META.filter(m => drainTypeMode(e, m.scenario, cfg).mode !== 'off');
    return on.length > 0 && on.every(m => m.needCity);
  });
  if (!city && onlyLocal.length) why.push(onlyLocal.length + ' 个词只挂了同城玩法，但同城城市还没填');
  if (!drainCfgPlats(cfg).length) why.push('「投放平台」一个都没勾');
  const anyToday = DRAIN_PB_ORDER.some(s => drainPbOnDay(cfg, s, now0));
  if (!anyToday) why.push('今天（' + WK_LABELS[new Date(now0).getDay()] + '）一个玩法都没排');
  return why.join('；');
}



function drainQueueForecast(cfgIn, now) {
  const now0 = now || Date.now();
  const itemsOn = (t) => drainQueuePlan(cfgIn, {}, t, null).todo.filter(it => !it.daily);
  const todayItems = itemsOn(now0);
  const wordsOn = (arr) => new Set(arr.filter(it => !it.acct).map(it => it.k)).size;
  const today = todayItems.length;
  return {
    today, tomorrow: itemsOn(now0 + 86400000).length,
    words: wordsOn(todayItems),
    why: today ? '' : drainQueueEmptyWhy(cfgIn, now0),
  };
}



async function drainQueueTake(skip) {
  const cfg = await drainGetScanCfg();
  const q = await drainGetQueue();
  const p = drainQueuePlan(cfg, q, Date.now(), await drainDailyCtx());
  const sk = skip || {};
  

  const d0 = new Date();
  const dayKey = d0.getFullYear() + '-' + String(d0.getMonth() + 1).padStart(2, '0') + '-' + String(d0.getDate()).padStart(2, '0');
  const liveSig = drainCfgSig(p.cfg);
  const tpOld = (q.todayPlan && q.todayPlan.day === dayKey && q.todayPlan.keys.length) ? q.todayPlan : null;
  let tp = (tpOld && tpOld.sig && tpOld.sig === liveSig) ? tpOld : null;
  if (!tp) tp = { day: dayKey, at: Date.now(), keys: p.todo.map(it => _drainQKey(it.k, it.scenario, it.plat, it.passId)), sig: liveSig, cfg: p.cfg };
  else if (!tp.cfg) tp = Object.assign({}, tp, { cfg: p.cfg });
  const rank = (it) => { const i = tp.keys.indexOf(_drainQKey(it.k, it.scenario, it.plat, it.passId)); return i < 0 ? 1e9 : i; };
  const ordered = p.todo.slice().sort((a, b) => (rank(a) - rank(b)) || ((a.sort || 0) - (b.sort || 0)));
  const item = ordered.find(it => !sk[_drainQKey(it.k, it.scenario, it.plat, it.passId)]);
   
  const keep = {
    carry: p.carry, manual: p.manual,
    dailyPlan: (q.dailyPlan || []).filter(x => !(item && item.planId && x.id === item.planId)),
    todayPlan: tp,
    skipDay: q.skipDay,
    

    blocked: (q.blocked && Array.isArray(q.blocked.rows))
      ? { day: String(q.blocked.day || ''), rows: (q.blocked.rows || []).filter(x => drainQRowLive(x, p.cfg)).slice(0, 60) }
      : q.blocked,
  };
  if (!item) { await drainSaveQueue(Object.assign({}, q, keep, { running: null })); return null; }
  await drainSaveQueue(Object.assign({}, q, keep, { running: {
    k: item.k, label: item.label || '', scenario: item.scenario, plat: item.plat || 'xhs',
    passId: item.passId || '', passLabel: item.passLabel || '', at: Date.now(), note: '正在跑',
  } }));
  return item;
}


async function drainQueueFinish(item, summary) {
  const s = summary || {};
  await drainMarkPassRan(item.k, item.scenario, Date.now(), item.plat, item.passId);
  const q = await drainGetQueue();
  const dm = q.dailyMark || { lastAt: 0 };
  const nextMark = (item.scenario === 'daily')
    ? { lastAt: Date.now() }
    : { lastAt: dm.lastAt || 0 };
  

  const _today = _drainDayKey();
  const _prevSkip = (q.skipDay && String(q.skipDay.day || '') === _today) ? q.skipDay : null;
  const skipDay = s.allSkipped
    ? {
      day: _today,
      keys: [_drainQKey(item.k, item.scenario, item.plat, item.passId)]
        .concat((_prevSkip && _prevSkip.keys) || [])
        .filter((v, i, a) => v && a.indexOf(v) === i)
        .slice(0, 80),
    }
    : (q.skipDay || null);
  const done = [{
    k: item.k, label: item.label || '', scenario: item.scenario, plat: item.plat || 'xhs',
    passId: item.passId || '', passLabel: item.passLabel || '', at: Date.now(),
    foundN: Number(s.foundN) || 0, commentN: Number(s.commentN) || 0, allSkipped: !!s.allSkipped,
    note: String(s.note || ''),
    notes: Array.isArray(s.notes) ? s.notes : [],
  }].concat(q.done);
  await drainSaveQueue(Object.assign({}, q, {
    running: null, done, dailyMark: nextMark, skipDay,
    carry: q.carry.filter(x => !_drainQHit(x, item.k, item.scenario, item.plat, item.passId)),
    manual: q.manual.filter(x => !_drainQHit(x, item.k, item.scenario, item.plat, item.passId)),
     
    blocked: (q.blocked && Array.isArray(q.blocked.rows))
      ? { day: String(q.blocked.day || ''), rows: q.blocked.rows.filter(x => !_drainQHit(x, item.k, item.scenario, item.plat, item.passId)) }
      : q.blocked,
  }));
}
 
async function drainQueueHold(item, note) {
  const q = await drainGetQueue();
  const prev = (q.carry || []).find(x => _drainQHit(x, item.k, item.scenario, item.plat, item.passId));
  const carry = [{
    k: item.k, label: item.label || '', scenario: item.scenario, plat: item.plat || 'xhs',
    passId: item.passId || '', passLabel: item.passLabel || '',
     
    day: (prev && drainQRecDay(prev)) || _drainDayKey(),
    at: Date.now(), note: String(note || ''),
  }].concat(q.carry.filter(x => !_drainQHit(x, item.k, item.scenario, item.plat, item.passId)));
  await drainSaveQueue(Object.assign({}, q, { running: null, carry }));
}


async function drainQueueHoldRunning(note) {
  const q = await drainGetQueue();
  const it = q.running;
  if (!it) return null;
  await drainQueueHold(it, note || '卡住了，没跑完');
  return it;
}



async function drainQueuePushFront(k, scenario, label, plat, passId, passLabel) {
  const q = await drainGetQueue();
  const sc = drainScenarioId(scenario);
  const dayKey = _drainDayKey();
  const manual = [{
    k: String(k), label: String(label || ''), scenario: sc, plat: (plat === 'dy' ? 'dy' : 'xhs'),
    passId: String(passId || ''), passLabel: String(passLabel || ''), at: Date.now(),
  }].concat(q.manual.filter(x => !_drainQHit(x, k, sc, plat, passId)));
  await drainSaveQueue(Object.assign({}, q, {
    manual,
     
    carry: (q.carry || []).filter(x => !_drainQHit(x, k, sc, plat, passId)),
    blocked: (q.blocked && Array.isArray(q.blocked.rows))
      ? { day: String(q.blocked.day || ''), rows: q.blocked.rows.filter(x => !_drainQHit(x, k, sc, plat, passId)) }
      : q.blocked,
    
    drop: (q.drop && q.drop.day === dayKey)
      ? { day: dayKey, keys: q.drop.keys.filter(x => x !== _drainQKey(k, sc, plat, passId) && !(passId && x === _drainQKey(k, sc, plat))) }
      : q.drop,
    
    dailyPlan: (sc === 'daily') ? (q.dailyPlan || []).filter(x => x.k !== String(k)) : (q.dailyPlan || []),
  }));
}
async function drainQueueAgain(k, scenario, label, plat, passId, passLabel) {
  const q = await drainGetQueue();
  const sc = drainScenarioId(scenario);
  const dayKey = _drainDayKey();
  const keep = (q.done || []).filter(x => drainQRecDay(x) !== dayKey || !_drainQHit(x, k, sc, plat, passId));
  await drainSaveQueue(Object.assign({}, q, { done: keep }));
  await drainQueuePushFront(k, sc, label, plat, passId, passLabel);
}
async function drainQueueAgainAll(list) {
  const arr = (Array.isArray(list) ? list : []).filter(x => x && String(x.k || '').trim());
  if (!arr.length) return 0;
  const q = await drainGetQueue();
  const dayKey = _drainDayKey();
  const hits = arr.map(x => ({
    k: String(x.k), sc: drainScenarioId(x.sc), plat: (x.plat === 'dy' ? 'dy' : 'xhs'),
    pid: String(x.pid || x.passId || ''),
  }));
  const hitOf = (x) => hits.some(h => _drainQHit(x, h.k, h.sc, h.plat, h.pid));
  const keep = (q.done || []).filter(x => drainQRecDay(x) !== dayKey || !hitOf(x));
  const picked = hits.map(h => _drainQKey(h.k, h.sc, h.plat, h.pid));
  const manual = arr.map(x => ({
    k: String(x.k), label: String(x.name || x.label || ''), scenario: drainScenarioId(x.sc),
    plat: (x.plat === 'dy' ? 'dy' : 'xhs'), passId: String(x.pid || x.passId || ''),
    passLabel: String(x.plabel || ''), at: Date.now(),
  })).concat(q.manual.filter(m => !hitOf(m)));
  await drainSaveQueue(Object.assign({}, q, {
    done: keep,
    manual,
    carry: (q.carry || []).filter(x => !hitOf(x)),
    blocked: (q.blocked && Array.isArray(q.blocked.rows))
      ? { day: String(q.blocked.day || ''), rows: q.blocked.rows.filter(x => !hitOf(x)) }
      : q.blocked,
    drop: (q.drop && q.drop.day === dayKey)
      ? { day: dayKey, keys: q.drop.keys.filter(x => picked.indexOf(x) < 0) }
      : q.drop,
  }));
  return arr.length;
}
async function drainQueueDrop(k, scenario, plat, passId) {
  const q = await drainGetQueue();
  const key = _drainQKey(k, scenario, plat, passId);
  const sc = drainScenarioId(scenario);
  const dayKey = _drainDayKey();
  
  const prevDrop = (q.drop && q.drop.day === dayKey) ? q.drop.keys : [];
  const drop = (sc === 'daily')
    ? { day: dayKey, keys: prevDrop }
    : { day: dayKey, keys: prevDrop.filter(x => x !== key).concat([key]) };
  await drainSaveQueue(Object.assign({}, q, {
    drop,
    manual: q.manual.filter(x => !_drainQHit(x, k, sc, plat, passId)),
    carry: q.carry.filter(x => !_drainQHit(x, k, sc, plat, passId)),
    
    dailyPlan: (sc === 'daily') ? (q.dailyPlan || []).filter(x => x.k !== String(k)) : (q.dailyPlan || []),
  }));
}




async function drainQueueBlock(item, why) {
  const q = await drainGetQueue();
  const dayKey = _drainDayKey();
   
  const prevRows = (q.blocked && Array.isArray(q.blocked.rows)) ? q.blocked.rows : [];
  const prev = prevRows.find(x => drainQRecDay(x) === dayKey && _drainQHit(x, item.k, item.scenario, item.plat, item.passId));
  const n = (prev ? Number(prev.n) || 0 : 0) + 1;
  const row = {
    k: item.k, label: item.label || '', scenario: item.scenario, plat: item.plat || 'xhs',
    passId: item.passId || '', passLabel: item.passLabel || '',
    why: String(why || '跑不起来'), at: Date.now(), day: dayKey, n,
  };
  const rows = [row].concat(prevRows.filter(x => !_drainQHit(x, item.k, item.scenario, item.plat, item.passId))).slice(0, 60);
  await drainSaveQueue(Object.assign({}, q, {
    running: null, blocked: { day: dayKey, rows },
     
    carry: (q.carry || []).filter(x => !_drainQHit(x, item.k, item.scenario, item.plat, item.passId)),
    manual: (q.manual || []).filter(x => !_drainQHit(x, item.k, item.scenario, item.plat, item.passId)),
  }));
  return n;
}
 
async function drainQueueUnblock(k, scenario, plat, passId) {
  const q = await drainGetQueue();
  const bk = q.blocked || { day: '', rows: [] };
  await drainSaveQueue(Object.assign({}, q, {
    blocked: { day: bk.day, rows: (bk.rows || []).filter(x => !_drainQHit(x, k, scenario, plat, passId)) },
  }));
}



function drainQBlockSet(q, now) {
  const day = _drainDayKey(now);
  const rows = ((q && q.blocked) || {}).rows || [];
  return new Set(rows.filter(x => (Number(x.n) || 0) >= 3 && drainQRecDay(x) === day)
    .map(x => _drainQKey(x.k, x.scenario, x.plat, x.passId)));
}
 
async function drainQueueLastStop(item, why, extra) {
  const q = await drainGetQueue();
  await drainSaveQueue(Object.assign({}, q, {
    lastStop: {
      k: (item && item.k) || '', label: (item && item.label) || '', scenario: (item && item.scenario) || '',
      passId: (item && item.passId) || '', passLabel: (item && item.passLabel) || '',
      plat: (item && (item.plat || 'xhs')) || 'xhs', why: String(why || ''), at: Date.now(),
      n: Number((extra && extra.n) || 0), global: !!(extra && extra.global),
    },
  }));
}



function drainBuildSources(cfg, now) {
  const out = [];
  const c = _drainNormalizeScanCfg(cfg || {});
  for (const e of (c.keywords || [])) {
    if (e.on === false) continue;
    for (const p of drainKeywordPasses(e, c, now)) out.push(Object.assign({ kind: 'search', auto: true }, p));
  }
  // 👤 盯的账号：kind=profile → 进他的个人主页扒（不走搜索词），也跟着大V / 同城本业那一行的周几
  // 「🧾 只拦不盯」（作者自己在卖货）不进这里：名单只用来拦，别再往她主页烧步数
  for (const ac of (c.accounts || [])) {
    if (drainWatchNoVisit(ac.scenario)) continue;
    const apb = (drainScenarioId(ac.scenario) === 'rival') ? 'local' : 'highv';
    if (!drainPbOnDay(c, apb, now)) continue;
    const st = drainAccountState(ac, c, now);
    if (st.mode === 'off' || !st.due) continue;
    out.push({ kind: 'profile', auto: true, k: ac.k, term: ac.k, name: drainAccountLabel(ac), scenario: ac.scenario, sort: '' });
  }
  return out;
}







function drainJudge(scenario, signals, opts) {
  const s = signals || {};
  const t = String(s.title || '');
  const likes = Number(s.likes || 0);
  const delta = Number(s.delta || 0);
  const mc = s.myComment || null;
  const growth = Number((opts && opts.growthDelta) != null ? opts.growthDelta : 50);
  const mineAt = mc && mc.found ? `第${mc.rank || '?'}位${mc.likes != null ? '·👍' + mc.likes : ''}` : '';
  switch (drainScenarioId(scenario)) {
    case 'latest':
      
      if (delta >= growth) return { verdict: '点赞+' + delta + ' · 去评论', tone: 'green' };
      if (mc && mc.found) return { verdict: '已评论(' + mineAt + ')', tone: 'blue' };
      return likes > 0 ? { verdict: '爬坡观察 Δ' + delta, tone: 'blue' } : { verdict: '待观察', tone: 'gray' };
    case 'top':
      
      if (mc && mc.found) {
        if (mc.rank > 0 && mc.rank <= 3) return { verdict: '黄金位·前3', tone: 'green' };
        return { verdict: '在榜·' + mineAt, tone: 'blue' };
      }
      if (mc && mc.checked) {
        return mc.seen
          ? { verdict: '掉榜 · 去补评论', tone: 'red' }
          : { verdict: '未占位 · 去评论', tone: 'blue' };
      }
      return { verdict: '待查活水', tone: 'gray' };
    case 'local':
      
      if (mc && mc.found) return { verdict: '已评论·本地', tone: 'green' };
      return { verdict: '本地刚需 · 去评论', tone: 'blue' };
    case 'pain': {
      const hit = DRAIN_PAIN_WORDS.some(w => t.includes(w));
      if (mc && mc.found) return { verdict: '在榜·求助', tone: 'green' };
      if (mc && mc.checked) {
        return mc.seen
          ? { verdict: '掉榜 · 去补评论', tone: 'red' }
          : { verdict: '未占位 · 去评论', tone: 'blue' };
      }
      return hit ? { verdict: '求助命中 · 去评论', tone: 'green' } : { verdict: '监控·意图待定', tone: 'gray' };
    }
    case 'rival':
      
      return { verdict: '埋伏·只蹲人不评论', tone: 'purple' };
    case 'cross':
      
      if (mc && mc.found) return { verdict: '已评论·异业', tone: 'green' };
      return mc && mc.checked
        ? { verdict: '未占位 · 去评论', tone: 'blue' }
        : { verdict: '跨行业关联 · 去评论', tone: 'blue' };
    case 'highv':
      return { verdict: '借V监控·溢出', tone: 'purple' };
    default:
      return { verdict: '监控', tone: 'gray' };
  }
}

 
let _drainNotesChanged = null;
let _cand = null;    
let _kwPopFor = '';  
let _pbPopDoc = null; 
let _kwSel = new Set();    
let _poolSel = new Set();  
let _cfgWant = null; 
let _cfgSec = 'run';  
let _cfgPlanTab = 'find';  
let _ntCands = null;
let _ntReadFold = false;
let _ntReadOpen = {};
let _ntReadRest = false;       
const _dbDetOpen = { round: false, social: false };  
let _lastScanInfo = null;   
 
const DRAIN_TYPE_SHORT = { latest: '本地泛搜', top: 'TOP', local: '同城本业', pain: '咨询帖', cross: '同城异业', rival: '同行', highv: '大V' };




 
function _goCfg() {
  if (typeof window === 'undefined') return;
  try {
    const box = document.getElementById('drainPlanContent');
    if (box) box._qTab = 'bulk';
    if (typeof window.switchMainTab === 'function') window.switchMainTab('plan');
  } catch (_) {}
}






let _drainQChanged = null;
function _drainQTxt(s) { return escHtml(String(s == null ? '' : s)); }
 
function _drainQTitle(parts) {
  return parts.filter(Boolean).map(p => String(p).replace(/<[^>]*>/g, '')).join(' · ').replace(/"/g, '&quot;');
}
function _drainQAgo(ts, now) {
  if (!ts) return '从未跑过';
  const d = now - ts;
  if (d < 60000) return '刚刚';
  if (d < 3600000) return Math.floor(d / 60000) + ' 分钟前';
  if (d < 86400000) return Math.floor(d / 3600000) + ' 小时前';
  return Math.floor(d / 86400000) + ' 天前';
}
function _drainQIn(ts, now) {
  if (!ts) return '待定';
  const d = ts - now;
  if (d <= 0) return '现在';
  if (d < 3600000) return Math.ceil(d / 60000) + ' 分钟后';
  if (d < 86400000) return Math.ceil(d / 3600000) + ' 小时后';
  return Math.ceil(d / 86400000) + ' 天后';
}
function _drainQType(scenario) {
  const def = drainScenarioDef(scenario) || {};
  return (def.icon || '') + ' ' + (DRAIN_TYPE_SHORT[def.scenario] || def.label || scenario);
}
 
function _drainQStamp(ts, now) {
  const t = Number(ts) || 0;
  if (!t) return '';
  const d = new Date(t), base = new Date(now || Date.now());
  const hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  return (d.toDateString() === base.toDateString() ? '' : (d.getMonth() + 1) + '-' + d.getDate() + ' ') + hm;
}
 
function _drainQLate(ts, now) {
  const d = (now || Date.now()) - (Number(ts) || 0);
  if (d < 60000) return '刚到点';
  if (d < 3600000) return '欠 ' + Math.floor(d / 60000) + ' 分钟';
  if (d < 86400000) return '欠 ' + Math.floor(d / 3600000) + ' 小时';
  return '欠 ' + Math.floor(d / 86400000) + ' 天';
}




const STRAT_WATCH_KEYS = ['drain_scan_cfg', 'note_trend_config', 'auto_water_config', 'auto_water_daily', 'delay_config', 'delay_preset'];
const _stratBound = (typeof WeakSet !== 'undefined') ? new WeakSet() : null;

 
function _stratRunTxt(run) {
  if (!run || run.mode === 'off') return '';
  return run.mode === 'each' ? '每轮都跑' : '每 ' + (run.hours || DRAIN_MODE_HOURS_DEFAULT) + ' 小时';
}
 
function _stratActTxt(s, pb, growth, cfg) {
  if (pb.send === 'none') return '只在评论区找有商机的人收进获客清单、去私信跟进——绝不评论、不惊动对方';
  const head = (s === 'highv') ? '在头部博主的笔记下' : '对笔记';
  let t;
  if (s === 'latest') t = '点赞一轮涨够 ' + growth + ' 就' + head + '发一条露脸评论抢前排';
  else if (s === 'local') t = '以本地人身份' + head + '评一条；' + '同行揽客的帖子不留言、只收人';
  else if (s === 'cross') t = '以跨行业关联的角度' + head + '评一条';
  else t = head + '发一条露脸评论';
  if (pb.send === 'both') t += '，同时回评论区里搭话 / 追问的人';
  else if (pb.find === 'commenters') t += '，顺手扫评论区把有商机的人收进获客清单';
  else t += '，不扫评论区';
  if (s === 'top' || s === 'pain') t += '；之后回看我的评论还在不在前排（活水维护）';
  if (s === 'highv') t += '，借头部博主的溢出流量';
  return t;
}
 
function _stratTypeRows(cfg, growth) {
  const on = (e) => e && e.on !== false;
  const wN = (s) => (cfg.keywords || []).filter(e => on(e) && drainWordTypeOn(e, s)).length;
  const aN = (s) => (cfg.accounts || []).filter(a => on(a) && drainScenarioId(a.scenario || 'highv') === s).length;
  let live = 0;
  const rows = DRAIN_PB_ORDER_VISIBLE.map(s => {
    const pb = DRAIN_PLAYBOOK[s];
    const run = (cfg.typeRun || {})[s] || DRAIN_TYPE_RUN_DEFAULT[s];
    const arun = (s === 'local')
      ? ((cfg.acctRun || {}).rival || DRAIN_ACCT_RUN_DEFAULT.rival)
      : ((cfg.acctRun || {})[s] || DRAIN_ACCT_RUN_DEFAULT[s]);
    const words = wN(s), accts = aN(s) + (s === 'local' ? aN('rival') : 0);
    let status, isOn;
    if (s === 'highv') {
      isOn = aN(s) > 0 && arun.mode !== 'off';
      status = (_stratRunTxt(arun) || '整列关着') + ' · ' + (aN(s) ? aN(s) + ' 个账号' : '还没加「盯的账号」');
    } else if (s === 'local') {
      
      const wRun = _stratRunTxt(run), aRun = _stratRunTxt(arun);
      const wPart = (words && wRun) ? (wRun + ' · ' + words + ' 个词') : (words ? '词的节奏关着' : '词上没勾这一列');
      const aPart = (accts && aRun) ? (aRun + ' · ' + accts + ' 个竞对号') : (accts ? '账号的节奏关着' : '还没加竞对号');
      isOn = (words > 0 && !!wRun) || (accts > 0 && !!aRun);
      status = wPart + ' + ' + aPart;
      if (words > 0 && !cfg.city) { status += '（没填同城城市，词搜跑不了）'; isOn = (accts > 0 && !!aRun); }
    } else {
      isOn = words > 0 && run.mode !== 'off';
      status = (_stratRunTxt(run) || '整列关着') + ' · ' + (words ? words + ' 个词' : '词上没勾这一列');
      if (s === 'cross' && !cfg.city) { status += '（没填同城城市，跑不了）'; isOn = false; }
    }
    if (isOn) live++;
    const short = DRAIN_TYPE_SHORT[s] || s;
    const name = pb.icon + ' ' + short + (pb.name && pb.name !== short ? ' · ' + pb.name : '');
    return '<tr class="' + (isOn ? '' : 'off') + '">' +
      '<td class="s-h">' + _drainQTxt(name) + '</td>' +
      '<td class="s-n">' + _drainQTxt(status) + '</td>' +
      '<td class="s-t">' + _drainQTxt(_stratActTxt(s, pb, growth, cfg)) + '</td></tr>';
  });
  return { rows: rows.join(''), live };
}
async function drainPaintStrategy(el) {
  if (!el || typeof document === 'undefined') return;
  const sum = el.querySelector('.strat-h'), body = el.querySelector('.strat-b');
  if (!sum || !body) return;
  try {
    const cfg = await drainGetScanCfg();
    const r = await chrome.storage.local.get(STRAT_WATCH_KEYS.slice(1));
    const trend = r['note_trend_config'] || {};
    const sch = (r['auto_water_config'] || {}).schedule || {};
    const day = new Date().toISOString().slice(0, 10);
    const sentToday = Number((r['auto_water_daily'] || {})[day]) || 0;
    let growth = 50;
    try { growth = Number((await drainGetReplenishCfg()).growthDelta) || 50; } catch (_) {}
    const selScope = document.getElementById('botScopeSel'), selPace = document.getElementById('botPaceSel');
    const scope = (selScope && selScope.value) || 'all';
    const pace = (selPace && selPace.value) || 'interval';
    const { rows, live } = _stratTypeRows(cfg, growth);
    const dailyMax = Number(sch.dailyMax) || 0;
    const perRound = Number(trend.maxPerRound) || Number(sch.perRound) || 0;
    
    let presetTxt = '';
    if (typeof DELAY_PRESETS !== 'undefined') {
      const dc = r['delay_config'] || {};
      const mid = c => ((Number((c || {}).min) || 0) + (Number((c || {}).max) || 0)) / 2;
      let lvl = Number(r['delay_preset']);
      if (!DELAY_PRESETS.some(x => x.level === lvl)) {
        if (Object.keys(dc).some(k => k !== '_noDelayApplied')) {
          let bd = Infinity;
          DELAY_PRESETS.forEach(x => { const d = Math.abs(mid(x.cfg.browseDwell) - mid(dc.browseDwell)); if (d < bd) { bd = d; lvl = x.level; } });
        } else lvl = -1;
      }
      const p = DELAY_PRESETS.find(x => x.level === lvl);
      if (p) presetTxt = '挡位 ' + p.level + '（' + p.short + '） · ';
    }
    
    const capTxt = dailyMax > 0 ? '每天最多 <b class="strat-n">' + dailyMax + '</b> 条'
      : (perRound > 0 ? '每次搜索最多 <b class="strat-n">' + perRound + '</b> 篇' : '每次搜索不限篇数');
    sum.innerHTML = '📖 评论节奏：AI 造梗露脸短句 · 现在开着 <b class="strat-n">' + live + '</b> 类 · ' + capTxt + ' · 不该评的自动跳过';
    body.innerHTML =
      '<div class="strat-sec"><span class="strat-sec-h">① 队列怎么跑</span><br>' +
      '到点的一行（一次搜索） → 按这一行搜一批笔记 → 一篇一篇打开 → AI 写一条评论 → 发出 → 该扫评论区的顺手把有商机的人收进获客清单 → 记一笔完成 → 下一行。<br>' +
      '口径：<b>' + (scope === 'growing' ? '只追涨势' : '全部未灌过') + '</b>' +
      (scope === 'growing' ? '（只挑点赞在涨的笔记）' : '（已灌过、队列跑过的自动跳过）') +
      ' ｜ 节奏：<b>' + (pace === 'interval' ? '定时轮' : '一遍跑完') + '</b>' +
      (pace === 'interval' ? '（每 ' + (Number(trend.scanIntervalMin) || 10) + ' 分钟跑一项，把额度摊开到一天）' : '（从队首连跑到队尾）') + '</div>' +
      '<div class="strat-sec"><span class="strat-sec-h">② 各玩法怎么评</span>' +
      '<table class="strat-tab"><thead><tr><th>类型</th><th>开没开 · 节奏 · 来源</th><th>怎么评</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="strat-sec"><span class="strat-sec-h">③ 评论长什么样</span><br>' +
      'AI 按这一类的口吻写 15~30 字短句（接梗 / 抖机灵 / 捧场），像真人随手留的；不提产品、品牌、链接、主页、私信。严肃、悲伤、纠纷这类内容自动「跳过」不评；刚发出去的那条也不会被当成商机回头再回一遍。</div>' +
      '<div class="strat-sec"><span class="strat-sec-h">④ 评多少</span><br>' +
      presetTxt + '每次搜索最多打开 <b>' + (perRound > 0 ? perRound + ' 篇' : '不限篇数') + '</b>' +
      ' · 同一篇 <b>' + (Number(trend.cooldownHours) || 24) + ' 小时</b>内不重评（每篇总次数 ≤ ' + (Number(trend.maxPerNote) || 1) + '）' +
      ' · 今天已发 <b>' + sentToday + ' 条</b>' + (dailyMax > 0 ? '（每天最多 ' + dailyMax + ' 条）' : '（没设每日上限）') +
      '。跑满这个数就换下一行（下一次搜索），不在一行上耗到底。</div>';
    if (_stratBound && !_stratBound.has(el)) {
      _stratBound.add(el);
      chrome.storage.onChanged.addListener((ch, area) => {
        if (area !== 'local' || !el.isConnected) return;
        if (!Object.keys(ch).some(k => STRAT_WATCH_KEYS.indexOf(k) >= 0)) return;
        drainPaintStrategy(el);
      });
    }
  } catch (e) {
    sum.textContent = '📖 评论节奏：暂时读不出来（' + ((e && e.message) || e) + '）';
    body.innerHTML = '';
  }
}
if (typeof window !== 'undefined') window.drainPaintStrategy = drainPaintStrategy;
 
if (typeof document !== 'undefined') {
  const _paintAllStrat = () => document.querySelectorAll('details.strat-fold').forEach(el => drainPaintStrategy(el));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _paintAllStrat);
  else setTimeout(_paintAllStrat, 0);
}






let _bqOpen = false;




function drainQueueWithBench(q, bench) {
  if (!q || !bench || typeof bench !== 'object') return q;
  const pick = (x) => (x && (x.k || x.label)) ? {
    k: String(x.k || ''), label: String(x.label || ''), scenario: String(x.scenario || ''),
    plat: (x.plat === 'dy') ? 'dy' : 'xhs',
    passId: String(x.passId || ''), passLabel: String(x.passLabel || ''), at: Number(x.at) || 0,
    foundN: Number(x.foundN) || 0, commentN: Number(x.commentN) || 0,
    allSkipped: !!x.allSkipped, why: String(x.why || ''), n: Number(x.n) || 0,
    day: String(x.day || ''), note: String(x.note || ''),
  } : null;
  const out = Object.assign({}, q);
  if (!out.running && bench.running) out.running = pick(bench.running);
  if (!(Array.isArray(out.done) && out.done.length) && Array.isArray(bench.done)) {
    out.done = bench.done.map(pick).filter(Boolean);
  }
  if (Array.isArray(bench.carry) && bench.carry.length) {
    const have = new Set((Array.isArray(out.carry) ? out.carry : []).map(x => _drainQKey(x.k, x.scenario, x.plat, x.passId)));
    out.carry = (Array.isArray(out.carry) ? out.carry.slice() : [])
      .concat(bench.carry.map(pick).filter(x => x && !have.has(_drainQKey(x.k, x.scenario, x.plat, x.passId))));
  }
  const bkRows = (out.blocked && Array.isArray(out.blocked.rows)) ? out.blocked.rows : [];
  if (!bkRows.length && Array.isArray(bench.blocked) && bench.blocked.length) {
    out.blocked = { day: String(bench.blocked[0].day || ''), rows: bench.blocked.map(pick).filter(Boolean) };
  }
  if (!out.lastStop && bench.lastStop) out.lastStop = pick(bench.lastStop);
  return out;
}





async function drainSchedView() {
  try {
    const o = await chrome.storage.local.get('exec_sched_view');
    const v = o && o.exec_sched_view;
    return (v && typeof v === 'object') ? v : null;
  } catch (_) { return null; }
}
function drainSchedLine(v, now) {
  if (!v) return '';
  const WD = ['日', '一', '二', '三', '四', '五', '六'];
  const hm = (ms) => {
    const d = new Date(Number(ms) || 0);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };
  const whenTxt = (ms) => {
    const t = Number(ms) || 0;
    if (!t) return '';
    const a = new Date(t), b = new Date(now);
    const dayA = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
    const dayB = new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime();
    const n = Math.round((dayA - dayB) / 86400000);
    if (n <= 0) return hm(t);
    if (n === 1) return '明天 ' + hm(t);
    return (a.getMonth() + 1) + '月' + a.getDate() + '日 ' + hm(t);
  };
  const ds = Array.isArray(v.days) ? v.days.map(Number).filter((n) => n >= 0 && n <= 6) : [];
  const daysTxt = (!ds.length || ds.length >= 7) ? '每天' : ds.slice().sort((x, y) => x - y).map((n) => '周' + WD[n]).join('、');
  const winTxt = (v.from && v.to) ? (v.from === v.to ? ' 全天' : ' ' + v.from + '–' + v.to) : '';
  const segsTxt = v.segs ? (' · 今天已派 ' + v.segs + ' 趟') : ' · 今天还没派过';
  if (!v.on) return '⏸ 自动跑：关着 · 不会再自己起' + segsTxt;
  const head = '自动跑：' + (v.qOn ? (daysTxt + winTxt) : '日常浏览')
    + (v.qOn && v.dbOn ? '（还有日常浏览）' : '');
  if (v.why) {
    return '⏸ ' + head + ' · 现在没动：' + v.why
      + (v.nextAt ? ' · 下一单约 ' + whenTxt(v.nextAt) : '') + segsTxt;
  }
  if (v.nextAt) return '▶ ' + head + ' · 下一单约 ' + whenTxt(v.nextAt) + segsTxt;
  return '▶ ' + head + ' · 下一单就在这一两分钟' + segsTxt;
}

/* ── 「下一单约几点」那句话（2026-11-19 老板定：顶栏要看得见、关着要说关着、没盖章要标是估的）──
   v＝服务器每 60 秒盖的章（账本 key exec_sched_view）；没章就照号上时段估一句、尾巴标「估」。
   返回 { txt 全称, short 短版, tail 跟在「获客在跑」后面那半句, quick 要不要摆「让它自己跑」 } */
function _drainWhen(ms, now) {
  const t = Number(ms) || 0;
  if (!t) return '';
  const p = (n) => String(n).padStart(2, '0');
  const a = new Date(t), b = new Date(now || Date.now());
  const dayA = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
  const dayB = new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime();
  const hm = p(a.getHours()) + ':' + p(a.getMinutes());
  const n = Math.round((dayA - dayB) / 864e5);
  if (n <= 0) return hm;
  if (n === 1) return '明天 ' + hm;
  return (a.getMonth() + 1) + '月' + a.getDate() + '日 ' + hm;
}
function _drainQaWinTxt(qa) {
  const WD = ['日', '一', '二', '三', '四', '五', '六'];
  const ds = Array.isArray(qa && qa.days) ? qa.days.map(Number).filter((n) => n >= 0 && n <= 6) : [];
  const days = (!ds.length || ds.length >= 7) ? '每天' : ds.slice().sort((x, y) => x - y).map((n) => '周' + WD[n]).join('、');
  const from = String((qa && qa.from) || ''), to = String((qa && qa.to) || '');
  return days + (from && to ? (from === to ? ' 全天' : ' ' + from + '–' + to) : '');
}
/* 下一个「时段开头」：今天还没到就今天，过了往后找允许的星期（最多看 8 天）——与服务器 exec-sched 同口径 */
function _drainNextWinStart(qa, now) {
  const nowMs = now || Date.now();
  const tm = (s) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '')); return m ? (Number(m[1]) % 24) * 60 + Math.min(59, Number(m[2])) : null; };
  const ALL = [0, 1, 2, 3, 4, 5, 6];
  const ds = Array.isArray(qa && qa.days) ? qa.days.map(Number).filter((n) => ALL.indexOf(n) >= 0) : [];
  const days = ds.length ? ds : ALL;
  const a = tm(qa && qa.from), b = tm(qa && qa.to);
  const same = a == null || b == null || a === b;
  const hh = same ? 0 : Math.floor(a / 60), mm = same ? 0 : a % 60;
  for (let i = 0; i < 8; i++) {
    const d = new Date(nowMs); d.setDate(d.getDate() + i);
    if (days.indexOf(d.getDay()) < 0) continue;
    const x = new Date(d); x.setHours(hh, mm, 0, 0);
    if (x.getTime() >= nowMs) return x.getTime();
  }
  return 0;
}
/* 这一刻在不在自动跑的跑动时段里（跟服务器那套同一口径：天数＋起止，起止相等＝全天） */
function _drainQaOn(qa, now) {
  now = now || Date.now();
  if (!qa || !qa.enabled) return false;
  const tm = (s) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '')); return m ? (Number(m[1]) % 24) * 60 + Math.min(59, Number(m[2])) : null; };
  const ds = Array.isArray(qa.days) ? qa.days.map(Number) : [];
  if (ds.length && ds.indexOf(new Date(now).getDay()) < 0) return false;
  const a = tm(qa.from), b = tm(qa.to);
  if (a == null || b == null || a === b) return true;
  const d0 = new Date(now), cur = d0.getHours() * 60 + d0.getMinutes();
  return a < b ? (cur >= a && cur < b) : (cur >= a || cur < b);
}
/* 今天真跑出来的隔多久一趟（含跑一条＋中间歇的那几分钟）：只看最近 3 小时那几笔，取中间那档，一笔异常拉不歪 */
function _drainCadMin(dones) {
  const ts = (dones || []).map((x) => Number(x && x.at) || 0).filter(Boolean).sort((x, y) => x - y);
  if (ts.length < 3) return 12;
  const last = ts[ts.length - 1];
  const recent = ts.filter((t) => last - t <= 3 * 3600000);
  if (recent.length < 3) return 12;
  const gaps = [];
  for (let i = 1; i < recent.length; i++) { const g = (recent[i] - recent[i - 1]) / 60000; if (g > 0) gaps.push(g); }
  if (gaps.length < 2) return 12;
  gaps.sort((x, y) => x - y);
  const mid = gaps[Math.floor(gaps.length / 2)];
  return Math.max(4, Math.min(40, Math.round(mid)));
}
function drainNextRunSay(v, cfg, now, running) {
  now = now || Date.now();
  const qa = (cfg && typeof cfg.queueAuto === 'object' && cfg.queueAuto) ? cfg.queueAuto : {};
  const OFF = '自动跑关着——只在你点「开始」时才跑';
  if (!v) {
    if (!qa.enabled) return { txt: OFF, short: '自动跑关着', tail: OFF, quick: true, on: false };
    const est = _drainNextWinStart(qa, now);
    const win = _drainQaWinTxt(qa);
    const t = est ? ('自动跑 ' + win + ' · 下一单约 ' + _drainWhen(est, now) + '（按你的时段估：还没等到服务器盖章）')
      : ('自动跑 ' + win + ' · 时段里随时会起（按你的时段估：还没等到服务器盖章）');
    return { txt: t, short: est ? ('约 ' + _drainWhen(est, now) + '（估）') : '随时会起（估）', tail: t, quick: false, on: true };
  }
  if (!v.on) return { txt: OFF, short: '自动跑关着', tail: OFF, quick: true, on: false };
  const why = String(v.why || '');
  const when = _drainWhen(v.nextAt, now);
  const segs = v.segs ? (' · 今天已派 ' + v.segs + ' 趟') : ' · 今天还没派过';
  const head = '自动跑 ' + (v.qOn ? _drainQaWinTxt(v) : '（日常浏览）');
  if (why === '机器不在线') {
    return { txt: '这号没挂电脑——只会手点', short: '机器不在线', tail: '这号没挂电脑——只会手点', quick: false, on: true };
  }
  if (why === '服务器暂停了派单') {
    return { txt: '服务器暂停了派单——到点也不会自己起', short: '服务器暂停', tail: '服务器暂停了派单', quick: false, on: true };
  }
  if (why === '正在跑这一趟' || running) {
    const tl = when ? ('这一段跑完约 ' + when + ' 派下一单') : '这一段跑完歇 3~10 分钟再派下一单';
    return { txt: head + ' · ' + tl + segs, short: when ? ('这一段跑完约 ' + when) : '跑完接着派', tail: tl, quick: false, on: true };
  }
  if (why) {
    const tl = '现在没动：' + why + (when ? (' · 下一单约 ' + when) : '');
    return { txt: head + ' · ' + tl + segs, short: '现在没动：' + why, tail: tl, quick: false, on: true };
  }
  const tl = when ? ('下一单约 ' + when + segs) : ('下一单就在这一两分钟' + segs);
  return { txt: head + ' · ' + tl, short: when ? ('约 ' + when) : '就在这一两分钟', tail: tl, quick: false, on: true };
}


async function renderBenchQueueBar() {
  const host = document.getElementById('benchQueueBar');
  const sumEl = document.getElementById('bqSummary');
  const bodyEl = document.getElementById('queueBody');
  const capsEl = document.getElementById('queueCaps');
  if (!host || !sumEl || !bodyEl) return;
  const now = Date.now();
  const cfg = await drainGetScanCfg();
  const q = drainQueueWithBench(await drainGetQueue(), window.__xhsExecBench || null);
  const p = drainQueuePlan(cfg, q, now, await drainDailyCtx());
  const d0 = new Date(now);
  const dayKey = d0.getFullYear() + '-' + String(d0.getMonth() + 1).padStart(2, '0') + '-' + String(d0.getDate()).padStart(2, '0');
   
  const tpKeys = (q.todayPlan && q.todayPlan.day === dayKey && q.todayPlan.keys.length
    && (!q.todayPlan.sig || q.todayPlan.sig === drainCfgSig(cfg))) ? q.todayPlan.keys : [];
  const rank = (it) => { const i = tpKeys.indexOf(_drainQKey(it.k, it.scenario, it.plat, it.passId)); return i < 0 ? 1e9 : i; };
  const keyOf = (it) => _drainQKey(it.k, it.scenario, it.plat, it.passId);
  const runKey = p.running ? keyOf(p.running) : '';
  const today0 = d0.toDateString();
   
  const doneToday = (q.done || []).filter(x => new Date(x.at).toDateString() === today0 && drainQRowLive(x, cfg));
   
  const doneByKey = new Map();
  doneToday.forEach(it => { const kk = _drainQKey(it.k, it.scenario, it.plat, it.passId); if (!doneByKey.has(kk)) doneByKey.set(kk, it); });
   
  const rowFullSet = new Set(p.rowFull || []);
  const rowWhyOf = (it) => (p.rowWhy || {})[keyOf(it)] || (p.rowWhy || {})[_drainQKey(it.k, it.scenario, it.plat)] || '';

   
  const items = [];
  if (p.running) items.push(Object.assign({}, p.running, { _st: 'run' }));
  p.todo.forEach(it => { if (runKey && keyOf(it) === runKey) return; items.push(Object.assign({}, it, { _st: 'todo' })); });
  p.waiting.forEach(it => { if (runKey && keyOf(it) === runKey) return; items.push(Object.assign({}, it, { _st: 'wait' })); });
  doneToday.forEach(it => {
    if (items.some(x => keyOf(x) === keyOf(it))) return;
    items.push(Object.assign({}, it, { _st: 'done', _old: drainIsLegacyDone(it, cfg) }));
  });
  /* 顺序：正在跑 → 还没跑的（按今天这份清单） → 跑完的沉到最后（老板 2026-11-19 定） */
  const _BK = { run: 0, todo: 1, wait: 2, done: 3 };
  items.sort((a, b) => {
    const ba = _BK[a._st] == null ? 4 : _BK[a._st], bb = _BK[b._st] == null ? 4 : _BK[b._st];
    if (ba !== bb) return ba - bb;
    if (ba === 3) return (Number(b.at) || 0) - (Number(a.at) || 0);
    const ra = a._st === 'run' ? -1 : rank(a), rb = b._st === 'run' ? -1 : rank(b);
    return (ra - rb) || ((a.sort || 0) - (b.sort || 0)) || ((a.nextAt || 0) - (b.nextAt || 0));
  });
   
  const total = items.filter(x => !x._old).length;
  const oldN = items.filter(x => x._old).length;
  const posOf = new Map();
  let _pos = 0;
  items.forEach((it) => { if (it._old || it._st === 'done') return; const kk = keyOf(it); if (!posOf.has(kk)) posOf.set(kk, ++_pos); });

   
  const rows = [];
  const rowByGk = new Map();
  items.forEach(it => {
    const gk = it.daily ? ('daily|' + it.k + '|' + (it.planId || '')) : (it.acct ? 'acct|' + it.k : 'kw|' + it.k);
    let g = rowByGk.get(gk);
    if (!g) {
      g = { gk, k: it.k, name: it.daily ? (it.label || it.k) : (it.acct ? (it.label || it.k) : it.k), items: [], first: posOf.get(keyOf(it)) || 99 };
      rowByGk.set(gk, g); rows.push(g);
    }
    g.items.push(it);
  });

  const wordsOn = (cfg.keywords || []).filter(e => e.on !== false);
  const kwRows = rows.filter(g => !g.gk.startsWith('daily|') && !g.gk.startsWith('acct|'));
   
  let doneN = 0;
  doneByKey.forEach((rec) => { if (!drainIsLegacyDone(rec, cfg)) doneN++; });
  const badN = (p.blocked || []).filter(x => (Number(x.n) || 0) >= 3).length + (p.noCity || []).length;
  const runItem = (function () {
    for (const g of rows) { const hit = g.items.find(x => x._st === 'run'); if (hit) return hit; }
    return null;
  })();

   
  let sum = '';
  if (!kwRows.length && !wordsOn.length && !(cfg.accounts || []).length) {
    sum = '<span class="bq-sub">还没配关键词：</span><a href="#" id="bqToCfg">去获客规划加词</a>';
  } else if (!total) {
    const why = drainQueueEmptyWhy(cfg, now);
    sum = '<span class="bq-sub">今天一项都没排' + (why ? '：' + escHtml(why) : '') + '</span>';
  } else {
    const runNm = runItem
      ? (runItem.daily ? (runItem.label || '日常浏览') : (runItem.acct ? (runItem.label || runItem.k) : runItem.k))
      : '';
    const runTxt = runItem
      ? ' · 正在跑：<b>' + escHtml(runNm) + '</b>' + (runItem.passLabel ? ' · ' + escHtml(runItem.passLabel) : '')
      : '';
    sum = '今天 <b>' + kwRows.length + '</b> 个词 · <b>' + total + '</b> 次搜索 · 已跑 <b>' + doneN + '</b> 次' + runTxt;
    if (oldN) sum += ' · <span class="bq-sub">另旧账 ' + oldN + ' 条（不计入）</span>';
    if (badN) sum += ' · <b style="color:#dc2626;">' + badN + '</b> 次等你处理';
     
    if ((p.pending || []).length) sum += ' · <span class="bq-sub" style="color:#1d4ed8;">之前没跑完 <b>' + p.pending.length + '</b> 次（在底下，点才补）</span>';
  }
   
  const cfgChanged = !!(q.todayPlan && q.todayPlan.day === dayKey && q.todayPlan.sig && q.todayPlan.sig !== drainCfgSig(cfg));
  if (cfgChanged) {
    sum += '<span style="display:block;font-size:11.5px;color:#b45309;font-weight:600;margin-top:2px;">⚠️ 配置改过了：今天的清单已经按新配置重排（跑完的不重跑）</span>';
  }
   
  if (typeof window !== 'undefined' && window.__xhsExecOnline === false) {
    sum += '<span style="display:block;font-size:11.5px;color:#dc2626;font-weight:600;margin-top:2px;">🔴 机器不在线：这上面排的活要等它上线才会跑（打开那台电脑、让执行器挂上线就好）</span>';
  }
  

  if (typeof window !== 'undefined' && Array.isArray(window.__xhsHandCaps)
    && window.__xhsQueueSync === false && !(Number(window.__xhsQueueAt) > 0)
    && window.__xhsExecOnline !== false) {
    sum += '<span style="display:block;font-size:11.5px;color:#dc2626;font-weight:600;margin-top:2px;">🔴 机器上那份还是旧的：它不看这一页的队列，跑的可能不是这里排的——到那台电脑重下专属包，扩展页点一次「重新加载」</span>';
  }
   
  try {
    const sv = await drainSchedView();
    { /* 盖章没来（这号还没挂电脑／服务器还没算到）也得有话：照号上时段估一句，句子尾巴自己标明是估的 */
      const line = sv ? drainSchedLine(sv, now)
        : '⏰ ' + (typeof drainNextRunSay === 'function' ? drainNextRunSay(null, cfg, now, !!(p && p.running)).txt : '自动跑还没算到');
      if (line) {
        sum += '<span class="bq-sched"' + (sv && sv.on ? '' : ' style="color:#b45309;"') + '>'
          + escHtml(line) + '</span>';
      }
    }
  } catch (_) {}
  sumEl.innerHTML = sum;
   
  const mini = document.getElementById('bqMiniSummary');
  if (mini) {
    const tmp = document.createElement('div');
    tmp.innerHTML = sum;
    mini.textContent = (tmp.textContent || '').replace(/\s+/g, ' ').trim() || '今天的队列';
  }

   
  const icoOf = (it) => it.daily ? '🌿' : (it.acct ? '👤' : (drainScenarioDef(it.scenario).icon || ''));
  const typeOf = (it) => it.daily ? '日常浏览' : (it.acct ? (it.scenario === 'rival' ? '蹲人' : '借势') : (DRAIN_TYPE_SHORT[it.scenario] || it.scenario));
  const nameOf = (it) => it.daily ? (it.label || '日常浏览') : (it.acct ? (it.label || it.k) : it.k);
   
  const filtOf = (it) => {
    if (it.daily) return '';
    if (it.acct) return '主页最新';
    if (it.passLabel) return it.passLabel;
    return (it._st === 'done' || it._st === 'run') ? '整词（旧）' : '';
  };
  const _qa = (cfg && cfg.queueAuto && typeof cfg.queueAuto === 'object') ? cfg.queueAuto : {};
  const _cad = _drainCadMin(doneToday);
  const _qaLive = _drainQaOn(_qa, now);
  const _runNow = !!p.running;
  const _ahead = new Map();
  let _ah = 0;
  items.forEach((it) => { if (it._old) return; const kk = keyOf(it); if (_ahead.has(kk)) return; _ahead.set(kk, _ah); if (it._st !== 'done') _ah++; });
  const etaOf = (it) => {
    const ahead = _ahead.get(keyOf(it)) || 0;
    const w = '前面还排 ' + ahead + ' 条 · 按今天最近几笔的中间那档一趟 ' + _cad + ' 分钟估（跑一条＋中间歇的那几分钟）';
    if (typeof window !== 'undefined' && window.__xhsExecOnline === false) return { t: '机器不在线', w: '那台电脑上的执行器没挂上线：排的活要等它上线才轮得到', bad: true };
    if (!_qa.enabled && !_runNow) return { t: '不会自己跑', w: '每周自动跑没开：开了才按这个顺序自己往下跑，不用一条条点', bad: true };
    let base;
    if (_qaLive || _runNow) base = now + (_runNow ? 1 : 6) * 60000;
    else {
      const nx = _drainNextWinStart(_qa, now);
      if (!nx) return { t: '等时段', w: '自动跑开着，但现在不在跑动时段（' + _drainQaWinTxt(_qa) + '）', bad: true };
      base = nx;
    }
    return { t: '约 ' + _drainWhen(base + ahead * _cad * 60000, now) + ' 跑', w: w };
  };
  const progOf = (it) => {
    if (it._st === 'run') {
      

      const bp = (typeof window !== 'undefined' && window.__xhsExecBench && window.__xhsExecBench.plan) || null;
      let extra = '';
      if (bp && Array.isArray(bp.notes) && bp.notes.length) {
        const done = bp.notes.filter(x => x.st === 'done' || x.st === 'err').length;
        const skip = bp.notes.filter(x => x.st === 'skip').length;
        const run = bp.notes.find(x => x.st === 'run');
        extra = ' · 名单 ' + bp.notes.length + ' 篇 · 已看 ' + done
          + (skip ? ' · 跳过 ' + skip : '') + (run && run.i ? ' · 正在看第 ' + run.i + ' 篇' : '');
      } else if ((Number(it.n) || 0) > 0) extra = ' · 已看 ' + Number(it.n) + ' 篇';
      return '<span class="bq-prog">正在跑' + extra + '</span>';
    }
    const drec = doneByKey.get(keyOf(it));
    const resTxt = drec
      ? (drec.allSkipped
        ? ('搜到 ' + (Number(drec.foundN) || 0) + ' 篇 · 都评过了 · 0 条')
        : ('找到 ' + (Number(drec.foundN) || 0) + ' 篇 · 评论 ' + (Number(drec.commentN) || 0) + ' 条'))
      : '';
     
    if (it._st === 'done') {
      const full = rowFullSet.has(keyOf(it));
      const recs = doneToday.filter((x) => keyOf(x) === keyOf(it));
      const stamp = _drainQStamp(it.at, now);
      let sumF = 0, sumC = 0;
      recs.forEach((x) => { sumF += (Number(x.foundN) || 0); sumC += (Number(x.commentN) || 0); });
      const body = recs.length > 1
        ? ('今天 ' + recs.length + ' 次 · 共 ' + sumF + ' 篇 · 评论 ' + sumC + ' 条 · 最近 ' + stamp)
        : (stamp + ' 跑成 · ' + (resTxt || '跑完了'));
      return '<span class="bq-prog" style="color:#0a7b5a;font-weight:600;" title="跑完于 ' + escAttr(stamp) + '">✅ ' + body + '</span>'
        + (full ? '<span class="bq-prog" style="color:#6b7280;" title="' + escAttr(rowWhyOf(it)) + '">今天够了 · 换下一行</span>'
          + '<span class="bq-ops"><button type="button" data-bq-again="' + escAttr(it.k) + '" data-bq-name="' + escAttr(nameOf(it)) + '" data-bq-sc="' + escAttr(it.scenario) + '" data-bq-plat="' + escAttr(it.plat || 'xhs') + '" data-bq-pass="' + escAttr(it.passId || '') + '" data-bq-plabel="' + escAttr(it.passLabel || '') + '" title="清掉这行今天的跑过记录，插到队头，下一趟先跑它">↻ 今天重跑</button></span>' : '');
    }
    if (it._st === 'wait') {
      const e = etaOf(it);
      const next = it.nextAt ? ('准备 ' + _drainWhen(it.nextAt, now) + ' 跑') : e.t;
      const tip = it.nextAt ? ('这行表上写的到点时间 · 前面还排 ' + (_ahead.get(keyOf(it)) || 0) + ' 条') : e.w;
      return drec
        ? '<span class="bq-prog" style="color:#0a7b5a;font-weight:600;">✅ ' + resTxt + '</span><span class="bq-prog" style="color:#1d4ed8;font-weight:600;" title="' + escAttr(tip) + '">' + escHtml(next) + '</span>'
        : '<span class="bq-prog" style="color:#1d4ed8;font-weight:600;" title="' + escAttr(tip) + '">' + escHtml(next) + '</span>';
    }
    const e = etaOf(it);
    const etaHtml = '<span class="bq-prog" style="color:' + (e.bad ? '#b45309' : '#1d4ed8') + ';font-weight:600;" title="' + escAttr(e.w) + '">' + escHtml(e.t) + '</span><span class="bq-prog">待跑</span>';
    return drec
      ? '<span class="bq-prog" style="color:#0a7b5a;font-weight:600;">✅ ' + resTxt + '</span>' + etaHtml
      : etaHtml;
  };
  const rowHtml = (it) => {
    const isRun = it._st === 'run';
    const isDone = it._st === 'done';
    const nm = nameOf(it);
    const filt = filtOf(it);
    const why = it.why || '';
    const canOp = it._st === 'todo' || it._st === 'wait';
    const ops = canOp
      ? '<span class="bq-ops">' +
          '<button type="button" data-bq-front="' + escAttr(it.k) + '" data-bq-name="' + escAttr(nm) + '" data-bq-sc="' + escAttr(it.scenario) + '" data-bq-plat="' + escAttr(it.plat || 'xhs') + '" data-bq-pass="' + escAttr(it.passId || '') + '" data-bq-plabel="' + escAttr(it.passLabel || '') + '" title="拎到最前：只动这一次搜索">⤴</button>' +
          '<button type="button" data-bq-drop="' + escAttr(it.k) + '" data-bq-name="' + escAttr(nm) + '" data-bq-sc="' + escAttr(it.scenario) + '" data-bq-plat="' + escAttr(it.plat || 'xhs') + '" data-bq-pass="' + escAttr(it.passId || '') + '" title="从今天这份清单撤掉这一次搜索（配置里的勾不动）">✕</button>' +
        '</span>'
      : '';
    return '<div class="bq-row' + (isRun ? ' is-run' : '') + (isDone ? ' is-done' : '') + '">' +
      '<span class="bq-no">' + (posOf.get(keyOf(it)) || '') + '</span>' +
      '<span class="bq-name" title="' + escAttr(nm) + '">' + escHtml(nm) + '</span>' +
      (why ? '<span class="bq-why">· ' + escHtml(why) + '</span>' : '') +
      '<span class="bq-types"><span class="bq-t ' + it._st + '">' + icoOf(it) + escHtml(typeOf(it)) + '</span></span>' +
      (filt ? '<span class="bq-filt" title="筛选条件">' + escHtml(filt) + '</span>' : '') +
      progOf(it) +
      ops +
      '</div>';
  };
  const bodyHtml = rows.map(g => {
    const nNew = g.items.filter(x => !x._old).length;
    const nOld = g.items.length - nNew;
    const nDoneG = g.items.filter((x) => x._st === 'done' && !x._old).length;
    const nLeftG = nNew - nDoneG;
    const head = g.gk.startsWith('kw|')
      ? '<div class="bq-grp">' + escHtml(g.name)
        + (nNew ? ' · ' + nNew + ' 次搜索（已跑 ' + nDoneG + ' · 还剩 ' + nLeftG + '）' : '')
        + (nOld ? ' · 旧账 ' + nOld + ' 条（不计入）' : '') + '</div>'
      : (g.gk.startsWith('acct|') ? '<div class="bq-grp">👤 ' + escHtml(g.name) + '</div>' : '');
    return head + g.items.map(rowHtml).join('');
  }).join('');
  


  const _bkName = (x) => x.label || x.k;
  const _bkType = (x) => {
    const sc = (x && typeof x === 'object') ? x.scenario : x;
    const nm = ((DRAIN_PLAYBOOK[sc] || {}).name || sc);
    const fl = (x && typeof x === 'object' && x.passLabel) ? (' · ' + x.passLabel) : '';
    return nm + fl;
  };
  const _stopTxt = (function () {
    const s = p.lastStop;
    if (!s || !s.why) return '';
    const t = new Date(s.at || Date.now());
    const hh = String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');
    const qa = cfg.queueAuto || {};
    const tail = qa.enabled
      ? '｜⏰ 每周自动跑开着，下一个到点会自己再拉起'
      : '｜点「🤖 开始」就从这一行接着跑';
    return '<div style="background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;border-radius:8px;padding:6px 10px;font-size:11.5px;line-height:1.6;margin-bottom:8px;">'
      + '⏸ 队列停在「' + escHtml(_bkName(s)) + '」· ' + (_bkType(s)) + ' · ' + hh + '：' + escHtml(s.why) + tail + '</div>';
  })();
  const _redRows = (p.blocked || []).filter(x => (Number(x.n) || 0) >= 3);
  const _amberRows = (p.blocked || []).filter(x => (Number(x.n) || 0) < 3);
  const _cityRows = (p.noCity || []);
  

  const _pendRows = (p.pending || []);
  const _pendType = (x) => x.acct
    ? (x.scenario === 'rival' ? '🕵️ 蹲人' : '👑 借势')
    : (x.scenario === 'daily' ? '🌿 日常浏览' : _bkType(x));
  const _pendHtml = _pendRows.length
    ? '<div style="margin-top:10px;border-top:1px dashed #93c5fd;padding-top:8px;">'
      + '<div style="font-size:11.5px;font-weight:700;color:#1d4ed8;margin-bottom:4px;">⏸ 之前没跑完（' + _pendRows.length + ' 次）— 不点「接着补」今天不跑它</div>'
      + _pendRows.map(x => {
        const when = _drainQStamp(x.at, now);
        const tail = x.kind === 'red'
          ? ('跑不了 · ' + (x.why || '跑不起来'))
          : ('没跑完' + (x.why ? ' · ' + x.why : ''));
        return '<div style="display:flex;align-items:center;gap:8px;font-size:11.5px;padding:3px 0;flex-wrap:wrap;">'
          + '<span style="color:#1e40af;font-weight:600;">' + escHtml(_bkName(x)) + '</span>'
          + '<span style="color:#9ca3af;">· ' + escHtml(_pendType(x)) + (x.plat === 'dy' ? '（抖音）' : '') + '</span>'
          + '<span style="color:' + (x.kind === 'red' ? '#dc2626' : '#1d4ed8') + ';flex:1;min-width:120px;">' + escHtml(when + ' ' + tail) + '</span>'
          + '<button type="button" class="btn btn-sm" data-bq-pick="' + escAttr(x.k) + '" data-bq-name="' + escAttr(_bkName(x)) + '" data-bq-sc="' + escAttr(String(x.scenario || '')) + '" data-bq-plat="' + escAttr(x.plat || 'xhs') + '" data-bq-pass="' + escAttr(x.passId || '') + '" data-bq-plabel="' + escAttr(x.passLabel || '') + '" title="排到今天队头，下一趟第一个跑它">接着补</button>'
          + '</div>';
      }).join('')
      + '</div>'
    : '';
  const _redHtml = (_redRows.length || _amberRows.length || _cityRows.length)
    ? '<div style="margin-top:10px;border-top:1px dashed #fca5a5;padding-top:8px;">'
      + (_redRows.length || _cityRows.length
        ? '<div style="font-size:11.5px;font-weight:700;color:#b91c1c;margin-bottom:4px;">🔴 这些次搜索今天跑不了，等你处理（' + (_redRows.length + _cityRows.length) + ' 次）</div>'
          + _redRows.map(x => '<div style="display:flex;align-items:center;gap:8px;font-size:11.5px;padding:3px 0;flex-wrap:wrap;">'
            + '<span style="color:#dc2626;font-weight:600;">' + escHtml(_bkName(x)) + '</span>'
            + '<span style="color:#9ca3af;">· ' + escHtml(_bkType(x)) + (x.plat === 'dy' ? '（抖音）' : '') + '</span>'
            + '<span style="color:#dc2626;flex:1;min-width:120px;">' + escHtml(x.why || '跑不起来') + '（今天第 ' + Number(x.n) + ' 次）</span>'
            + '<button type="button" class="btn btn-sm" data-bq-retry="' + escAttr(x.k) + '" data-bq-sc="' + escAttr(String(x.scenario || '')) + '" data-bq-plat="' + escAttr(x.plat || 'xhs') + '" data-bq-pass="' + escAttr(x.passId || '') + '" data-bq-plabel="' + escAttr(x.passLabel || '') + '" title="撤掉标红，让它重新排队">再试一次</button>'
          + '</div>').join('')
          + _cityRows.map(x => '<div style="display:flex;align-items:center;gap:8px;font-size:11.5px;padding:3px 0;flex-wrap:wrap;">'
            + '<span style="color:#dc2626;font-weight:600;">' + escHtml(x.k) + '</span>'
            + '<span style="color:#9ca3af;">· ' + escHtml(_bkType(x)) + '</span>'
            + '<span style="color:#dc2626;flex:1;min-width:120px;">这一类的搜法要带属地，可城市还没填</span>'
            + '<span style="color:#9a3412;">到「📊 诊断」页的「同城挡位 &amp; 城市」填一下就好</span>'
          + '</div>').join('')
        : '')
      + (_amberRows.length
        ? '<div style="font-size:11.5px;font-weight:700;color:#b45309;margin:' + (_redRows.length || _cityRows.length ? '8px 0 4px' : '0 0 4px') + ';">🟡 这些次搜索这一趟没跑成，下次开跑自动再试（今天最多试 3 次，满 3 次才标红）</div>'
          + _amberRows.map(x => '<div style="display:flex;align-items:center;gap:8px;font-size:11.5px;padding:3px 0;flex-wrap:wrap;">'
            + '<span style="color:#b45309;font-weight:600;">' + escHtml(_bkName(x)) + '</span>'
            + '<span style="color:#9ca3af;">· ' + escHtml(_bkType(x)) + (x.plat === 'dy' ? '（抖音）' : '') + '</span>'
            + '<span style="color:#b45309;flex:1;min-width:120px;">今天第 ' + Number(x.n) + ' 次没跑成：' + escHtml(x.why || '跑不起来') + '</span>'
          + '</div>').join('')
        : '')
      + '</div>'
    : '';
  const _againRows = items
    .filter(it => it._st === 'done' && rowFullSet.has(keyOf(it)))
    .map(it => ({
      k: it.k, name: nameOf(it), sc: it.scenario || 'latest', plat: it.plat || 'xhs',
      pid: it.passId || '', plabel: it.passLabel || '',
    }));
  const _againHtml = _againRows.length
    ? '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:#eef6ff;border:1px solid #bfdbfe;border-radius:8px;padding:7px 10px;margin-bottom:8px;">'
      + '<button type="button" class="btn btn-sm" data-bq-again-all="1" style="font-weight:700;background:#1d4ed8;color:#fff;border-color:#1d4ed8;" title="把这些行今天跑过的记录清掉、全部插到队头；点「开始」一趟跑一行">↻ 今天全部重跑（' + _againRows.length + ' 行）</button>'
      + '<span style="font-size:11.5px;color:#1e40af;">今天跑过、判了「今天够了」的这几行，点一下全放回队头——再点「🤖 开始」就一趟跑一行</span>'
      + '</div>'
    : '';
  bodyEl.innerHTML = _stopTxt + _againHtml + (items.length
    ? bodyHtml
    : '<div class="bq-empty">' + (wordsOn.length || (cfg.accounts || []).length
      ? '今天没有排到点的搜索' + (p.waiting.length ? ' · 计划里还有 ' + p.waiting.length + ' 次搜索' : '')
      : '还没配关键词<br><a href="#" id="bqToCfg2">去获客规划加词</a>') + '</div>') + _pendHtml + _redHtml;

   
  if (capsEl) {
    let used = 0, dailyMax = 0;
    try {
      const d = await chrome.storage.local.get(['auto_water_daily', 'auto_water_config']);
      const day = new Date().toISOString().slice(0, 10);
      used = Number((d['auto_water_daily'] || {})[day]) || 0;
      dailyMax = Number((((d['auto_water_config'] || {}).schedule) || {}).dailyMax) || 0;
    } catch (_) {}
    const qa = cfg.queueAuto || { enabled: false, days: [], from: '09:00', to: '18:00' };
    const qaDayList = (qa.days || []).slice().sort((x, y) => x - y);
    const qaTxt = qa.enabled
      ? ((qaDayList.length ? qaDayList.map(d => WK_LABELS[d]).join('、') : '还没选星期') + ' ' + (qa.from === qa.to ? '全天' : qa.from + '–' + qa.to))
      : '关';
    capsEl.innerHTML = '<div style="font-size:11.5px;color:#6b7280;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<span>今日评论 <b>' + used + '</b>' + (dailyMax > 0 ? '/' + dailyMax : '（不限）') +
      ' · 待跑 <b>' + p.todo.length + '</b> 次搜索' + (p.waiting.length ? ' · 计划 ' + p.waiting.length + ' 次' : '') +
      (p.noCity.length ? ' · <span style="color:#d97706;">⚠️ 本地没填属地，' + p.noCity.length + ' 次不参与</span>' : '') + '</span>' +
       
      '<span>⏰ 自己跑：' + escHtml(qaTxt) + '（在顶上「今天」里改）</span></div>';
  }

   
  const toCfg = () => { try { if (typeof switchMainTab === 'function') switchMainTab('plan'); } catch (_) {} };
  bodyEl.querySelectorAll('#bqToCfg, #bqToCfg2').forEach(a => a.onclick = (e) => { e.preventDefault(); toCfg(); });
  host.querySelectorAll('#bqToCfg').forEach(a => a.onclick = (e) => { e.preventDefault(); toCfg(); });
   
  bodyEl.querySelectorAll('[data-bq-front]').forEach(btn => btn.onclick = async () => {
    const k = btn.getAttribute('data-bq-front');
    const nm = btn.getAttribute('data-bq-name') || k;
    const sc = btn.getAttribute('data-bq-sc') || 'latest';
    const plat = btn.getAttribute('data-bq-plat') || 'xhs';
    const pid = btn.getAttribute('data-bq-pass') || '';
    const plabel = btn.getAttribute('data-bq-plabel') || '';
    await drainQueuePushFront(k, sc, nm, plat, pid, plabel);
    drainToast('已拎到最前：' + nm + (plabel ? ' · ' + plabel : ''));
    await renderBenchQueueBar();
  });
   
  bodyEl.querySelectorAll('[data-bq-pick]').forEach(btn => btn.onclick = async () => {
    const k = btn.getAttribute('data-bq-pick');
    const nm = btn.getAttribute('data-bq-name') || k;
    const sc = btn.getAttribute('data-bq-sc') || 'latest';
    const plat = btn.getAttribute('data-bq-plat') || 'xhs';
    const pid = btn.getAttribute('data-bq-pass') || '';
    const plabel = btn.getAttribute('data-bq-plabel') || '';
    await drainQueuePushFront(k, sc, nm, plat, pid, plabel);
    drainToast('已接着补：' + nm + '（下一趟第一个跑它）');
    await renderBenchQueueBar();
  });
   
  bodyEl.querySelectorAll('[data-bq-retry]').forEach(btn => btn.onclick = async () => {
    const k = btn.getAttribute('data-bq-retry');
    const sc = btn.getAttribute('data-bq-sc') || 'latest';
    const plat = btn.getAttribute('data-bq-plat') || 'xhs';
    const pid = btn.getAttribute('data-bq-pass') || '';
    const plabel = btn.getAttribute('data-bq-plabel') || '';
    await drainQueueUnblock(k, sc, plat, pid);
    await drainQueuePushFront(k, sc, '', plat, pid, plabel);
    drainToast('已重新排上：下一趟第一个试它');
    await renderBenchQueueBar();
  });
  bodyEl.querySelectorAll('[data-bq-drop]').forEach(btn => btn.onclick = async () => {
    const k = btn.getAttribute('data-bq-drop');
    const nm = btn.getAttribute('data-bq-name') || k;
    const sc = btn.getAttribute('data-bq-sc') || 'latest';
    const plat = btn.getAttribute('data-bq-plat') || 'xhs';
    await drainQueueDrop(k, sc, plat, btn.getAttribute('data-bq-pass') || '');
    drainToast('已从今天这份撤掉：' + nm + '（配置里的勾还在）');
    await renderBenchQueueBar();
  });

   
  bodyEl.querySelectorAll('[data-bq-again]').forEach(btn => btn.onclick = async () => {
    const k = btn.getAttribute('data-bq-again');
    const nm = btn.getAttribute('data-bq-name') || k;
    const sc = btn.getAttribute('data-bq-sc') || 'latest';
    const plat = btn.getAttribute('data-bq-plat') || 'xhs';
    const pid = btn.getAttribute('data-bq-pass') || '';
    const plabel = btn.getAttribute('data-bq-plabel') || '';
    await drainQueueAgain(k, sc, nm, plat, pid, plabel);
    drainToast('已放回今天：' + nm + (plabel ? ' · ' + plabel : '') + '（点「开始」先跑它）');
    await renderBenchQueueBar();
  });
  bodyEl.querySelectorAll('[data-bq-again-all]').forEach(btn => btn.onclick = async () => {
    if (!_againRows.length) return;
    const n = await drainQueueAgainAll(_againRows);
    drainToast('已放回今天：' + n + ' 行（点「开始」从第一行跑起）');
    await renderBenchQueueBar();
  });
  const bqBody = document.getElementById('bqBody');
  const bqTri = document.getElementById('bqTri');
  const paintOpen = () => {
    if (bqBody) bqBody.style.display = _bqOpen ? '' : 'none';
    if (bqTri) bqTri.textContent = _bqOpen ? '▴' : '▾';
  };
  if (bqTri && !bqTri.dataset.bqWired) {
    bqTri.dataset.bqWired = '1';
    bqTri.onclick = () => { _bqOpen = !_bqOpen; paintOpen(); };
  }
  paintOpen();
  const dailyBtn = document.getElementById('bqDailyBtn');
  if (dailyBtn) dailyBtn.onclick = async () => {
    await drainInsertBrowseOnce();
    await renderBenchQueueBar();
  };
  const manualBtn = document.getElementById('bqManualBtn');
  if (manualBtn) manualBtn.onclick = () => { try { if (typeof switchMainTab === 'function') switchMainTab('scenarioDrain'); } catch (_) {} };
   
  drainWireRowRule(cfg);
}
 
function drainWireRowRule(cfg) {
  const box = document.getElementById('bqRowRule');
  const iPass = document.getElementById('bqRulePass');
  const iCmt = document.getElementById('bqRuleCmt');
  const iNote = document.getElementById('bqRuleNote');
  if (!box || !iPass || !iCmt || !iNote) return;
  const rule = drainRowRuleOf(cfg);
  const put = (el, v) => { if (document.activeElement !== el) el.value = String(v); };
  put(iPass, rule.passes); put(iCmt, rule.minComments); put(iNote, rule.minNotes);
  if (box.dataset.wired === '1') return;
  box.dataset.wired = '1';
  const intOf = (el, d, lo, hi) => {
    const n = Math.floor(Number(el.value));
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
  };
  const commit = async () => {
    const cfgNow = await drainGetScanCfg();
    const next = Object.assign({}, cfgNow, {
      rowRule: {
        passes: intOf(iPass, 2, 1, 10),
        minComments: intOf(iCmt, 2, 0, 50),
        minNotes: intOf(iNote, 3, 1, 50),
      },
    });
    await drainSaveScanCfg(next);
    drainToast('换行规矩改好了：一行每天最多 ' + next.rowRule.passes + ' 趟；上一趟只多 ≤' + next.rowRule.minComments + ' 条评论、或只看到 <' + next.rowRule.minNotes + ' 篇，今天就换下一行', 'info');
    await renderBenchQueueBar();
  };
  [iPass, iCmt, iNote].forEach((el) => { el.onchange = commit; });
}
if (typeof window !== 'undefined') window.renderBenchQueueBar = renderBenchQueueBar;
if (typeof window !== 'undefined') { window.drainSchedLine = drainSchedLine; window.drainNextRunSay = drainNextRunSay; }



async function drainInsertBrowseOnce() {
  const db = await drainDailyCtx();
  if (!db || !db.cfg) { drainToast('这一档没开通「日常浏览」', 'warn'); return 'off'; }
  if (db.cfg.enabled === false) drainToast('日常浏览总开关是关的：手塞的照跑，队列不会自动排它', 'warn');
  const dir = (typeof DailyBrowse !== 'undefined' && DailyBrowse.dir)
    ? DailyBrowse.dir()
    : { id: 'd1', name: '日常浏览' };
  const now = Date.now();
  const q = await drainGetQueue();
  const plan = (q.dailyPlan || []).slice();
  plan.push({ id: 'dp' + now + Math.random().toString(36).slice(2, 6), k: dir.id, label: dir.name, at: now });
  await drainSaveQueue(Object.assign({}, q, { dailyPlan: plan }));
  drainToast('🌿 已塞 1 趟待跑：刷一轮首页');
  return 'ok';
}

async function renderDrainPlan(container) {
  if (!container) return;
  

  if (!container.querySelector('#drainCfgContent')) return;
  container._qTab = 'bulk';
  

  let _bulkMounted = false;
  const mountBulk = () => {
    if (_bulkMounted) return;
    const cfgBox = container.querySelector('#drainCfgContent');
    if (!cfgBox) return;
    _bulkMounted = true;
    renderScenarioDrain(cfgBox, 'cfg');
  };
  const paintView = () => {
    

    const cfgBox = container.querySelector('#drainCfgContent');
    if (cfgBox) cfgBox.style.display = '';
    mountBulk();
  };
   
  const q1 = (sel) => container.querySelector(sel);
  container._openAcct = openAcctModal;
  container._openBrowse = openBrowseModal;
  container._insertBrowse = insertBrowse;

  if (_drainQChanged) chrome.storage.onChanged.removeListener(_drainQChanged);
  _drainQChanged = (changes, area) => {
    if (area !== 'local' || !container.isConnected) return;
    
    if (!changes[DRAIN_QUEUE_KEY] && !changes[DRAIN_SCAN_KEY] && !changes['auto_water_state']) return;
    render();
  };
  chrome.storage.onChanged.addListener(_drainQChanged);

   
  const closeModal = (id) => { const m = container.querySelector('#' + id); if (m) m.classList.remove('open'); };
  container.querySelectorAll('#qAcctModal, #qBrowseModal').forEach(m => {
    m.onclick = (ev) => { if (ev.target === m) m.classList.remove('open'); };
  });
  if (q1('#qAcctClose')) q1('#qAcctClose').onclick = () => closeModal('qAcctModal');
  if (q1('#qBrowseClose')) q1('#qBrowseClose').onclick = () => closeModal('qBrowseModal');
  async function openAcctModal() {
    const m = container.querySelector('#qAcctModal');
    if (!m) return;
    m.classList.add('open');
    await renderAcctPanel(container.querySelector('#qAcctBody'));
  }
  async function openBrowseModal() {
    const m = container.querySelector('#qBrowseModal');
    if (!m) return;
    m.classList.add('open');
    try { await chrome.storage.local.set({ drain_q_hint_off: true }); } catch (_) {}
    await renderDailyPanel(container.querySelector('#qBrowseBody'));
  }
   
  async function insertBrowse() {
    const r = await drainInsertBrowseOnce();
    if (r === 'nodir') await openBrowseModal();
    else if (r === 'ok') await render();
  }

  async function render() {
    

    paintView();
    

    const sw = container.querySelector('#qStratWrap');
    if (sw) sw.style.display = 'none';
    try { if (typeof window.renderBenchQueueBar === 'function') await window.renderBenchQueueBar(); } catch (_) {}
  }
  container._qRender = render;   
  await render();
}



let _dqTab = 'now';
function drainPbRotNoteHtml(cfg) {
  const lines = [];
  DRAIN_PB_WORD_VISIBLE.forEach(s => {
    const st = drainPbRotStat(cfg, s);
    if (!st || !st.N) return;
    const def = drainScenarioDef(s);
    const head = def.icon + ' ' + escHtml(def.label);
    if (st.off) lines.push({ warn: false, text: head + '：这周没排日子，一个词都不跑' });
    else if (st.overflow > 0) lines.push({ warn: true, text: head + '：一周 ' + st.slots + ' 个槽、有 ' + st.N + ' 个词，这一周跑到第 ' + st.slots + ' 个，还有 ' + st.overflow + ' 个排不上；下周从第 ' + (st.slots + 1) + ' 个接着往下，约 ' + st.weeks + ' 周轮完一圈' });
    else if (st.N < st.slots) lines.push({ warn: false, text: head + '：一周 ' + st.slots + ' 个槽、只有 ' + st.N + ' 个词，跑完会绕回去，把前面的词再跑一遍' });
    else lines.push({ warn: false, text: head + '：一周 ' + st.slots + ' 个槽、' + st.N + ' 个词，刚好一圈跑完' });
  });
  if (!lines.length) return '';
  return '<div class="pbp-rotbox">' + lines.map(x => '<div class="pbp-rot' + (x.warn ? ' warn' : '') + '">' + x.text + '</div>').join('') + '</div>';
}
function drainWeekCardHtml(cfg, off) {
  off = off ? 1 : 0;
  const now = Date.now();
  const wk = drainPbWeek(cfg, now + off * 7 * 24 * 3600 * 1000);
  const t0 = new Date(now);
  const todayWd = t0.getDay();
  const acctN = (s) => (cfg.accounts || []).filter(a => a && a.on !== false && drainScenarioId(a.scenario) === s).length;
  const sameDay = (ts) => {
    const d = new Date(ts);
    return !off && d.getFullYear() === t0.getFullYear() && d.getMonth() === t0.getMonth() && d.getDate() === t0.getDate();
  };
  return `<style>
    .pbp-weekcard-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;}
    .pbp-weekcard-h .t{font-size:12.5px;font-weight:700;color:#1f2937;white-space:nowrap;}
    .pbp-weekcard-h .x{font-size:11px;color:#9ca3af;}
    .pbp-weekwrap{overflow-x:auto;}
    .pbp-wkseg{display:inline-flex;border:1px solid #e5e7eb;border-radius:7px;overflow:hidden;background:#fff;}
    .pbp-wkseg button{border:0;background:#fff;font:inherit;font-size:11px;color:#4b5563;padding:3px 10px;cursor:pointer;}
    .pbp-wkseg button+button{border-left:1px solid #eef0f3;}
    .pbp-wkseg button.on{background:var(--c-brand-soft,#f2f8fd);color:var(--c-brand-ink,#0a6b8a);font-weight:700;}
    .pbp-wkwarn{display:inline-block;margin-left:5px;font-size:10.5px;font-weight:700;color:#b45309;background:#fffbeb;border:1px solid #fde68a;border-radius:20px;padding:0 6px;line-height:1.7;vertical-align:1px;}
    .pbp-rotbox{margin-top:9px;padding:8px 10px;background:#fafbfc;border:1px solid #eef0f3;border-radius:8px;}
    .pbp-rot{font-size:11.5px;line-height:1.85;color:#4b5563;}
    .pbp-rot.warn{color:#b45309;}
    .pbp-week{width:100%;min-width:760px;border-collapse:collapse;table-layout:fixed;font-size:12px;}
    .pbp-week th,.pbp-week td{border:1px solid #eef0f3;padding:9px 10px;vertical-align:top;text-align:left;}
    .pbp-week th{background:#f8fafc;color:#6b7280;font-weight:700;text-align:center;font-size:11.5px;padding:9px 8px;}
    .pbp-week th.today{color:#b45309;background:#fffbeb;}
    .pbp-week td.pbp-wk-name{font-weight:700;color:#374151;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
    .pbp-week td.today{background:#f2fbf9;}
    .pbp-week tbody tr:hover td{background:#fcfdfe;}
    .pbp-week tbody tr:hover td.today{background:#effaf7;}
    .pbp-wchip{display:inline-block;background:#f3f4f6;border-radius:8px;padding:3px 8px;margin:2px 2px 0 0;font-size:11.5px;line-height:1.6;color:#4b5563;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:top;}
    .pbp-wempty{color:#d1d5db;font-size:12px;}
  </style>
  <div>
    <div class="pbp-weekcard-h">
      <span class="t">📅 队列规划</span>
      <span class="sx-count">${off ? '下周' : '这一周'}每个玩法跑哪些词</span>
      <span style="flex:1;"></span>
      <span class="pbp-wkseg">
        <button type="button" class="${off ? '' : 'on'}" data-dqwkoff="0">本周</button>
        <button type="button" class="${off ? 'on' : ''}" data-dqwkoff="1">下周（接着轮）</button>
      </span>
      <span class="x">按排班轮出来的，停用的词不进来</span>
    </div>
    <div class="sx-hint" style="margin:0 0 8px;line-height:1.7;">按「关键词配置」里的排班和「每天挑几个」轮着算出来的；停用的词不进来。词比一周的槽多时，下一周从这周停下的地方接着往下，不会每周都从头。手插和欠账不受排班限制。</div>
    <div class="pbp-weekwrap">
      <table class="pbp-week">
        <thead><tr><th style="width:150px;">玩法</th>${DRAIN_WEEK_ORDER.map(d => `<th${!off && d === todayWd ? ' class="today"' : ''}>${WK_LABELS[d]}</th>`).join('')}</tr></thead>
        <tbody>${DRAIN_PB_ORDER_VISIBLE.map(s => {
          const def = drainScenarioDef(s);
          const n = acctN(s);
          const rs = drainPbRotStat(cfg, s);
          return `<tr><td class="pbp-wk-name">${def.icon} ${escHtml(def.label)}${rs && rs.overflow ? `<span class="pbp-wkwarn" title="${escAttr('一周只有 ' + rs.slots + ' 个槽，排不上 ' + rs.overflow + ' 个词；下周接着往下轮')}">⚠ ${rs.overflow}</span>` : ''}</td>${wk[s].map(cell => {
            const words = cell.words || [];
            if (words.length) return `<td${sameDay(cell.at) ? ' class="today"' : ''}>${words.map(w => `<span class="pbp-wchip" title="${escAttr(w)}">${escHtml(w)}</span>`).join('')}</td>`;
            if (s === 'highv' && n && drainPbOnDay(cfg, s, cell.at)) return `<td${sameDay(cell.at) ? ' class="today"' : ''}>👤 ${n} 个号</td>`;
            return `<td${sameDay(cell.at) ? ' class="today"' : ''}><span class="pbp-wempty">—</span></td>`;
          }).join('')}</tr>`;
        }).join('')}</tbody>
      </table>
    </div>
    ${drainPbRotNoteHtml(cfg)}
    <div class="sx-hint" style="margin:10px 0 0;">要改周几和词，去「获客规划 → 🔑 关键词配置」。 <a href="#" id="dqGoPlan" style="color:var(--c-brand-ink,#0a6b8a);font-weight:700;">去关键词配置 →</a></div>
  </div>`;
}




let _ccOpen = {};   
let _ccEditId = '';
const CCB_ANGLE_STYLE = {
  '共情接住': 'background:#fff4e5;border-color:#f2d3a4;color:#9a5b00;',
  '案例带人': 'background:#e8f1fd;border-color:#c3d8f5;color:#1d4f91;',
  '方法拆解': 'background:#e6f5f3;border-color:#b5ddd7;color:#0a7067;',
  '数据实证': 'background:#ecebfd;border-color:#cfcdf0;color:#4b3fa3;',
  '专业判断': 'background:#eef1f5;border-color:#d5dbe4;color:#3f4a5c;',
  '避坑提醒': 'background:#fdeeee;border-color:#f2c7c7;color:#a52a2a;',
  '对比取舍': 'background:#f6ebfb;border-color:#e3c8f0;color:#74358f;',
  '随口搭话': 'background:#f1f3f6;border-color:#dfe4ea;color:#5b6472;',
};
const CCB_CSS = `
<style>
.ccb-tools{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 0 9px;}
.ccb-q{width:280px;max-width:100%;border:1px solid #dfe3e8;border-radius:8px;padding:5px 9px;font:inherit;font-size:12px;outline:none;}
.ccb-q:focus{border-color:#0a6b8a;}
/* 列表（2026-11-18）：一行一张卡，不再用 7 列密表 */
.ccb-list{border:1px solid #eceef0;border-radius:12px;overflow:hidden;background:#fff;}
.ccb-item{border-bottom:1px solid #f1f3f5;}
.ccb-item:last-child{border-bottom:0;}
.ccb-item.open{background:#fcfdfe;}
.ccb-it-h{display:flex;align-items:center;gap:10px;padding:11px 14px;}
.ccb-item:hover .ccb-it-h{background:#fcfdfe;}
.ccb-it-no{flex:none;width:26px;font-size:11px;color:#9ca3af;font-variant-numeric:tabular-nums;}
.ccb-it-main{flex:1;min-width:0;}
.ccb-it-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}
.ccb-it-nm{font-size:13px;font-weight:800;color:#1f2937;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:430px;}
.ccb-it-when{font-size:11.5px;color:#6b7280;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.ccb-it-meta{flex:none;font-size:11px;color:#9ca3af;white-space:nowrap;}
.ccb-it-ops{flex:none;display:flex;gap:4px;}
.ccb-it-b{padding:4px 16px 14px 50px;background:#fbfcfd;border-top:1px dashed #eef0f3;}
.ccb-line{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;font-size:11px;color:#9ca3af;margin-top:9px;line-height:1.8;}
.ccb-line b{flex:none;color:#6b7280;font-size:11px;}
.ccb-chip{display:inline-block;border-radius:20px;padding:1px 7px;font-size:10.5px;background:#f3f4f6;border:1px solid #e5e7eb;color:#6b7280;}
.ccb-br{background:#fff;border:1px solid #eceef0;border-radius:8px;padding:8px 11px;margin-top:7px;}
.ccb-brh{display:flex;align-items:baseline;gap:7px;flex-wrap:wrap;font-size:12px;color:#1f2937;}
.ccb-brh .goal{font-size:11px;color:#0a6b8a;}
.ccb-who{display:inline-block;border-radius:20px;padding:0 7px;font-size:10.5px;background:#eef7fb;border:1px solid #d5e6f2;color:#0a6b8a;font-weight:700;}
.ccb-says{margin-top:6px;display:flex;flex-direction:column;gap:4px;}
.ccb-say{display:flex;align-items:flex-start;gap:7px;font-size:12px;color:#1f2937;background:#fafbfc;border:1px solid #eceef0;border-radius:6px;padding:5px 8px;line-height:1.7;}
.ccb-say>span:nth-child(2){flex:1;}
.ccb-sn{flex:none;width:16px;height:16px;border-radius:50%;background:#eef5fb;color:#0a6b8a;font-size:10px;display:inline-flex;align-items:center;justify-content:center;margin-top:2px;}
.ccb-angle{display:inline-block;border-radius:20px;padding:0 7px;font-size:10.5px;font-weight:700;border:1px solid #d5dbe4;background:#eef1f5;color:#3f4a5c;}
.ccb-empty{padding:26px 16px;text-align:center;color:#9ca3af;font-size:12px;background:#fff;}
.ccb-br-edit{border:1px solid #eceef0;border-radius:8px;padding:9px 11px;margin-bottom:8px;background:#fbfcfd;}
.ccb-sayrow{display:flex;gap:6px;align-items:flex-start;margin-bottom:5px;}
.ccb-sayrow select{width:104px;flex:none;}
.ccb-sayrow input{flex:1;}
.ccb-draft{background:#f2f8fd;border:1px solid #cfe4f5;border-radius:8px;padding:11px 12px;}
.ccb-grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
/* 编辑弹窗（2026-11-18 二次重排）：加宽到 1040、正文留白更大、情况卡三列排 */
.ccb-ed{max-width:1040px!important;width:100%;max-height:92vh!important;padding:0!important;overflow:hidden!important;display:flex!important;flex-direction:column;border-radius:14px;}
.ccb-ed-h{display:flex;align-items:center;gap:8px;padding:15px 22px;border-bottom:1px solid #eef0f3;flex:none;}
.ccb-ed-h h3{margin:0;font-size:16px;}
.ccb-ed-x{margin-left:auto;border:0;background:none;font-size:16px;color:#9ca3af;cursor:pointer;line-height:1;padding:5px 7px;border-radius:6px;}
.ccb-ed-x:hover{color:#374151;background:#f3f4f6;}
.ccb-ed-b{padding:16px 22px;overflow:auto;flex:1;min-height:0;}
.ccb-ed-grid2{display:grid;grid-template-columns:1.15fr .85fr;gap:12px;}
.ccb-ed-grid3{display:grid;grid-template-columns:150px 1fr 1fr;gap:10px;}
.ccb-ed-sec{border:1px solid #eef1f4;border-radius:12px;padding:14px 16px;margin-bottom:12px;background:#fff;}
.ccb-ed-sech{display:flex;align-items:center;gap:8px;margin-bottom:10px;font-size:12.5px;font-weight:800;color:#1f2937;}
.ccb-ed-sech .s{font-weight:400;font-size:11px;color:#9ca3af;}
.ccb-ed .profile-field{margin-bottom:10px;}
.ccb-ed .profile-field label{font-size:11.5px;color:#6b7280;margin-bottom:4px;display:block;}
.ccb-ed .profile-field input,.ccb-ed .profile-field select,.ccb-ed .profile-field textarea{font-size:12.5px;padding:7px 9px;border-radius:8px;border:1px solid #e5e7eb;background:#fff;box-sizing:border-box;}
.ccb-ed .ccb-br-edit{border:1px solid #eef1f4;background:#fbfcfd;border-radius:11px;padding:13px 15px;margin-bottom:10px;}
.ccb-br-no{display:inline-flex;align-items:center;height:20px;padding:0 9px;border-radius:20px;background:#eef5fb;color:#0a6b8a;font-size:11px;font-weight:800;margin-right:6px;}
.ccb-ed .ccb-sayrow{display:grid;grid-template-columns:130px 1fr;gap:7px;align-items:center;margin-bottom:6px;}
.ccb-ed .ccb-sayrow select,.ccb-ed .ccb-sayrow input{width:100%;height:32px;box-sizing:border-box;border:1px solid #e5e7eb;border-radius:8px;padding:6px 9px;font-size:12.5px;font-family:inherit;background:#fff;outline:none;}
.ccb-ed .ccb-sayrow select:focus,.ccb-ed .ccb-sayrow input:focus{border-color:var(--c-brand,#0a6b8a);}
.ccb-ed-f{display:flex;justify-content:flex-end;gap:8px;padding:12px 18px;border-top:1px solid #eef0f3;background:#fff;flex:none;}
.ccb-ed-f button{font-size:12px;padding:6px 16px;border-radius:8px;border:1px solid var(--line,#dfe3e8);background:#fff;cursor:pointer;font-weight:600;}
.ccb-ed-f button.primary{background:var(--c-brand,#0a6b8a);border-color:var(--c-brand,#0a6b8a);color:#fff;}
.ccb-ed-f button.primary:hover{filter:brightness(.96);}
</style>`;
function ccbCards() { return (window.DrainCards && window.DrainCards.getCards) ? window.DrainCards.getCards() : Promise.resolve([]); }
function ccbAngles() { return (window.DrainCards && window.DrainCards.ANGLES) || ['共情接住', '案例带人', '方法拆解', '数据实证', '专业判断', '避坑提醒', '对比取舍', '随口搭话']; }
function ccbWhos() { return (window.DrainCards && window.DrainCards.WHO_OPTS) || ['不限', '家长本人', '同行', '老师', '路人']; }
function ccbAngleChip(a) {
  if (!a) return '';
  return '<span class="ccb-angle" style="' + (CCB_ANGLE_STYLE[a] || '') + '">' + escHtml(a) + '</span>';
}
function ccbCardHtml(c, idx) {
  const open = !!_ccOpen[c.id];
  const brs = c.branches || [];
  let says = 0;
  brs.forEach(b => { if ((b.say || []).length) says++; });
  const id = escAttr(c.id);
  const head = '<div class="ccb-it-h">'
    + '<span class="ccb-it-no">' + (idx < 9 ? '0' : '') + (idx + 1) + '</span>'
    + '<div class="ccb-it-main">'
      + '<div class="ccb-it-top"><span class="ccb-it-nm" title="' + escAttr(c.name) + '">' + escHtml(c.name) + '</span></div>'
      + '<div class="ccb-it-when" title="' + escAttr(c.when || '') + '">' + escHtml(c.when || '（什么时候用还没写）') + '</div>'
    + '</div>'
    + '<span class="ccb-it-meta">' + brs.length + ' 种情况 · ' + says + ' 句</span>'
    + '<div class="ccb-it-ops">'
      + '<button type="button" class="btn btn-sm" data-ccbedit="' + id + '">编辑</button>'
      + '<button type="button" class="btn btn-sm" data-ccbdel="' + id + '" style="color:#a52a2a;border-color:#f2c7c7;">删</button>'
      + '<button type="button" class="btn btn-sm" data-ccbfold="' + id + '">' + (open ? '收起 ▴' : '展开 ▾') + '</button>'
    + '</div></div>';
  if (!open) return '<div class="ccb-item" data-ccbid="' + id + '">' + head + '</div>';
  const body = brs.map((b, i) => {
    const s0 = (b.say || [])[0];
    const say = s0 ? '<div class="ccb-say"><span>' + escHtml(s0.text) + '</span>' + ccbAngleChip(s0.angle) + '</div>' : '';
    return '<div class="ccb-br"><div class="ccb-brh"><b>情况 ' + (i + 1) + '</b>'
      + (b.who && b.who !== '不限' ? '<span class="ccb-who">对方：' + escHtml(b.who) + '</span>' : '')
      + '<span>' + escHtml(b.cond || '（没写条件）') + '</span>'
      + (b.goal ? '<span class="goal">→ ' + escHtml(b.goal) + '</span>' : '') + '</div>'
      + '<div class="ccb-says">' + (say || '<div class="ccb-line">还没写现成说法</div>') + '</div></div>';
  }).join('');
  const tail = c.forbid ? '<div class="ccb-line"><b>不能说</b>' + escHtml(c.forbid) + '</div>' : '';
  return '<div class="ccb-item open" data-ccbid="' + id + '">' + head
    + '<div class="ccb-it-b">' + (body || '<div class="ccb-line">还没分情况</div>') + tail + '</div></div>';
}
 
function ccbSayRowHtml(angle, text) {
  return '<div class="ccb-sayrow">'
    + '<select data-s="angle">' + ccbAngles().map(a => '<option value="' + escAttr(a) + '"' + (a === angle ? ' selected' : '') + '>' + escHtml(a) + '</option>').join('') + '</select>'
    + '<input data-s="text" value="' + escAttr(text || '') + '" placeholder="现成说法；AI 会参考改写，不照抄">'
    + '</div>';
}
function ccbBranchHtml(b) {
  b = b || {};
  const whos = ccbWhos();
  const who = whos.indexOf(b.who) >= 0 ? b.who : '不限';
  return '<div class="ccb-br-edit">'
    + '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;"><span class="ccb-br-no">情况</span><span style="font-size:11px;color:#9ca3af;">先认「对方是谁」，再决定说什么</span><span style="flex:1;"></span>'
    + '<button type="button" class="btn btn-sm" data-ccbdelbr="1">删这种情况</button></div>'
    + '<div class="ccb-ed-grid3">'
    + '<div class="profile-field"><label>对方是谁</label><select data-b="who">' + whos.map(w => '<option value="' + escAttr(w) + '"' + (w === who ? ' selected' : '') + '>' + escHtml(w) + '</option>').join('') + '</select></div>'
    + '<div class="profile-field"><label>什么条件</label><input data-b="cond" value="' + escAttr(b.cond || '') + '" placeholder="例：只是抱怨一句，没问具体问题"></div>'
    + '<div class="profile-field"><label>怎么回</label><input data-b="goal" value="' + escAttr(b.goal || '') + '" placeholder="例：先接住，再问几岁"></div>'
    + '</div>'
    + '<div class="ccb-says">' + ccbSayRowHtml(((b.say || [])[0] || {}).angle || '共情接住', ((b.say || [])[0] || {}).text || '') + '</div>'
    + '</div>';
}
async function ccbInit(root) {
  if (!root) return;
  const D = window.DrainCards;
  const listEl = root.querySelector('#ccbList');
  if (!listEl) return;
  const statEl = root.querySelector('#ccbStat');
  const qEl = root.querySelector('#ccbQ');
  let cards = [];
  let q = '';
  let ccStatus = null;
  let accName = '';

  const matchCard = (c, s) => {
    if (!s) return true;
    let hay = [c.name, c.when, c.mat, c.forbid, (c.src || []).join(' ')].join(' ');
    (c.ex || []).forEach(x => { hay += ' ' + x; });
    (c.branches || []).forEach(b => {
      hay += ' ' + (b.who || '') + ' ' + b.cond + ' ' + b.goal;
      (b.say || []).forEach(x => { hay += ' ' + x.angle + ' ' + x.text; });
    });
    return hay.toLowerCase().indexOf(s.toLowerCase()) >= 0;
  };
  const statLine = () => {
    let brN = 0, sayN = 0;
    cards.forEach(c => { brN += (c.branches || []).length; (c.branches || []).forEach(b => { sayN += (b.say || []).length; }); });
    const P = [];
    if (accName) P.push('这个号：' + escHtml(accName));
    P.push(cards.length + ' 张卡 · ' + brN + ' 种情况 · ' + sayN + ' 句现成说法');
    P.push(ccStatus && ccStatus.saved
      ? ('本号存过 · ' + fmtTime(ccStatus.savedAt) + ' 改')
      : '这个号还没存过卡');
    const p = ccStatus && ccStatus.push;
    if (p && p.error) P.push('<span style="color:#a52a2a;">云端没收到（' + escHtml(p.error) + '）</span>');
    else if (p) P.push('干活那台拿的是云端这份 · ' + p.count + ' 张 · ' + fmtTime(p.at));
    else if (cards.length) P.push('还没往云端存过');
    return P.join('　｜　');
  };
  const syncStatus = (again) => {
    if (!(D && D.cardStatus)) return;
    D.cardStatus().then(s => { ccStatus = s; if (statEl) statEl.innerHTML = statLine(); }).catch(() => {});
    if (again !== false) setTimeout(() => syncStatus(false), 1600);
  };
  const paint = () => {
    if (statEl) statEl.innerHTML = statLine();
    const show = cards.filter(c => matchCard(c, q.trim()));
    if (!show.length) {
      if (q.trim()) { listEl.innerHTML = '<div class="ccb-empty">没搜到匹配的场景</div>'; return; }
      listEl.innerHTML = `<div class="ccb-empty" style="padding:20px 16px;line-height:2;">
        <b style="font-size:13.5px;">这个号还没有场景卡</b><br>
        卡是按号存的，别的号的卡不会挪进来；这个号没卡时，评论就照老办法自由发挥（不套场景）。<br>
        <span style="display:inline-flex;gap:8px;margin-top:9px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="ccbEmptyPack" title="AI 照这个号的人设、卖点、知识库出候选卡；只出候选，你点采用才写进这个号">🧩 按人设配一轮</button>
          <button type="button" class="btn btn-sm" id="ccbEmptyDraft">✨ 自己起草一张</button>
          <button type="button" class="btn btn-sm" id="ccbEmptyNew">＋ 新建一张</button>
        </span>
      </div>`;
      const ep = listEl.querySelector('#ccbEmptyPack');
      if (ep) ep.onclick = () => { if (window.ConfigPack && window.ConfigPack.open) window.ConfigPack.open(); else drainToast('「按人设配一轮」组件没加载，刷新一下页面', 'warn'); };
      const ed = listEl.querySelector('#ccbEmptyDraft');
      if (ed) ed.onclick = () => openDraft();
      const en = listEl.querySelector('#ccbEmptyNew');
      if (en) en.onclick = () => openEditor(null);
      return;
    }
    listEl.innerHTML = show.map((c, i) => ccbCardHtml(c, i)).join('');
    const byId = (id) => cards.filter(x => x.id === id)[0] || null;
    listEl.querySelectorAll('[data-ccbfold]').forEach(b => b.onclick = () => {
      const id = b.getAttribute('data-ccbfold');
      if (_ccOpen[id]) delete _ccOpen[id]; else _ccOpen[id] = 1;
      paint();
    });
    listEl.querySelectorAll('[data-ccbedit]').forEach(b => b.onclick = () => openEditor(byId(b.getAttribute('data-ccbedit'))));
    listEl.querySelectorAll('[data-ccbdel]').forEach(b => b.onclick = async () => {
      const c = byId(b.getAttribute('data-ccbdel'));
      if (!c || !(D && D.saveCards)) return;
      if (!confirm('删掉「' + c.name + '」？这张卡的情况和现成说法要重录。')) return;
      cards = await D.saveCards(cards.filter(x => x.id !== c.id));
      paint();
      syncStatus();
      drainToast('已删掉一张');
    });
    return show;
  };
  const ccbUniqueId = (base) => {
    let id = String(base || 'card').replace(/[^a-zA-Z0-9_\-]/g, '') || 'card';
    if (!cards.some(c => c.id === id)) return id;
    let i = 2;
    while (cards.some(c => c.id === id + '_' + i)) i++;
    return id + '_' + i;
  };

   
  const mask = root.querySelector('#ccbEditMask');
  const edBranches = root.querySelector('#ccbEdBranches');
  const renumber = () => {
    edBranches.querySelectorAll('.ccb-br-edit').forEach((el, i) => {
      const t = el.querySelector('.ccb-br-no');
      if (t) t.textContent = '情况' + (i + 1);
    });
  };
  const openEditor = (card) => {
    if (!mask) return;
    _ccEditId = card ? card.id : '';
    mask.querySelector('#ccbEdTitle').textContent = card ? '改这张卡' : '新建场景卡';
    mask.querySelector('#ccbEdName').value = card ? card.name : '';
    mask.querySelector('#ccbEdWhen').value = card ? (card.when || '') : '';
    mask.querySelector('#ccbEdForbid').value = card ? (card.forbid || '') : '';
    edBranches.innerHTML = ((card && card.branches && card.branches.length) ? card.branches : [{}]).map(ccbBranchHtml).join('');
    renumber();
    mask.classList.add('open');
    setTimeout(() => { const n = mask.querySelector('#ccbEdName'); if (n) n.focus(); }, 30);
  };
  const closeEditor = () => { if (mask) mask.classList.remove('open'); };
  const collectEditor = () => {
    const old = cards.find(c => c.id === _ccEditId) || null;
    const branches = Array.from(edBranches.querySelectorAll('.ccb-br-edit')).map((el, i) => {
      const row = el.querySelector('.ccb-sayrow');
      const first = row ? {
        angle: (row.querySelector('[data-s="angle"]') || {}).value || '',
        text: ((row.querySelector('[data-s="text"]') || {}).value || '').trim(),
      } : null;
      const rest = ((old && old.branches && old.branches[i] && old.branches[i].say) || []).slice(1);
      const say = (first && first.text ? [first] : []).concat(rest.map(s => ({ angle: s.angle, text: s.text })));
      return {
        who: (el.querySelector('[data-b="who"]') || {}).value || '不限',
        cond: ((el.querySelector('[data-b="cond"]') || {}).value || '').trim(),
        goal: ((el.querySelector('[data-b="goal"]') || {}).value || '').trim(),
        say,
      };
    }).filter(b => b.cond || b.say.length);
    return {
      id: _ccEditId || ccbUniqueId('c'),
      name: (mask.querySelector('#ccbEdName').value || '').trim(),
      types: ((old || {}).types || []).slice(),
      when: (mask.querySelector('#ccbEdWhen').value || '').trim(),
      ex: ((old || {}).ex || []).slice(),
      branches,
      mat: (old && old.mat) || '',
      forbid: (mask.querySelector('#ccbEdForbid').value || '').trim(),
      src: ((old || {}).src || []).slice(),
    };
  };
  const saveEditor = async () => {
    if (!(D && D.saveCards)) { drainToast('场景表组件没加载，刷新一下页面', 'warn'); return; }
    const card = collectEditor();
    if (!card.name) { drainToast('先写场景名', 'warn'); mask.querySelector('#ccbEdName').focus(); return; }
    if (!card.branches.length) { drainToast('至少写一种情况', 'warn'); return; }
    const next = cards.slice();
    const i = next.findIndex(x => x.id === card.id);
    if (i >= 0) next[i] = card; else next.push(card);
    cards = await D.saveCards(next);
    closeEditor();
    paint();
    syncStatus();
    drainToast(i >= 0 ? '已存进表，改完立刻生效' : '已新建一张，改完立刻生效');
  };

  if (mask) {
    mask.querySelector('#ccbEdClose').onclick = closeEditor;
    const edX = mask.querySelector('#ccbEdX');
    if (edX) edX.onclick = closeEditor;
    mask.querySelector('#ccbEdSave').onclick = saveEditor;
    mask.onclick = (ev) => { if (ev.target === mask) closeEditor(); };
    if (mask.querySelector('#ccbEdAddBranch')) mask.querySelector('#ccbEdAddBranch').onclick = () => {
      edBranches.insertAdjacentHTML('beforeend', ccbBranchHtml({}));
      renumber();
      const all = edBranches.querySelectorAll('.ccb-br-edit');
      const last = all[all.length - 1];
      if (last) { const inp = last.querySelector('[data-b="cond"]'); if (inp) inp.focus(); }
    };
    edBranches.addEventListener('click', (e) => {
      const t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-ccbdelbr]')) {
        const br = t.closest('.ccb-br-edit');
        if (br) br.remove();
        renumber();
        return;
      }
    });
  }

   
  const dmask = root.querySelector('#ccbDraftMask');
  let draft = null;
  const closeDraft = () => { if (dmask) dmask.classList.remove('open'); };
  if (dmask) {
    dmask.querySelector('#ccbDrClose').onclick = closeDraft;
    dmask.onclick = (ev) => { if (ev.target === dmask) closeDraft(); };
    dmask.querySelector('#ccbDrGo').onclick = async () => {
      const idea = (dmask.querySelector('#ccbDrIdea').value || '').trim();
      const comments = (dmask.querySelector('#ccbDrComments').value || '').split('\n').map(x => x.trim()).filter(Boolean);
      if (!idea && !comments.length) { drainToast('先写一句想补什么场景，或贴几条真评论', 'warn'); return; }
      const btn = dmask.querySelector('#ccbDrGo');
      btn.disabled = true;
      dmask.querySelector('#ccbDrState').textContent = 'AI 在起草…（约 20～40 秒）';
      let r = null;
      try { r = await chrome.runtime.sendMessage({ action: 'commentCardsDraft', data: { idea: idea, comments: comments } }); } catch (e) { r = { ok: false, error: e.message }; }
      btn.disabled = false;
      if (!r || r.ok === false) { dmask.querySelector('#ccbDrState').textContent = '没起草出来：' + ((r && r.error) || '服务器没回话'); return; }
      draft = r.card;
      dmask.querySelector('#ccbDrState').textContent = '起草好了；点「收下」才进表。';
      dmask.querySelector('#ccbDrAccept').disabled = false;
      const c = r.card || {};
      dmask.querySelector('#ccbDrPreview').innerHTML = '<div class="ccb-draft"><h3 style="margin:0 0 6px;font-size:13px;">' + escHtml(c.name) + '</h3>'
        + '<div style="font-size:11.5px;color:#6b7280;margin-bottom:7px;">' + escHtml(c.when) + '</div>'
        + (c.ex || []).map(x => '<span class="ccb-chip">' + escHtml(x) + '</span> ').join('')
        + (c.branches || []).map((b, i) => '<div class="ccb-br"><div class="ccb-brh"><b>情况' + (i + 1) + '</b><span>' + escHtml(b.cond) + '</span>'
          + (b.goal ? '<span class="goal">→ ' + escHtml(b.goal) + '</span>' : '') + '</div>'
          + ((b.say || [])[0] ? '<div class="ccb-say"><span style="flex:1;">' + escHtml(b.say[0].text) + '</span>' + ccbAngleChip(b.say[0].angle) + '</div>' : '')
          + '</div>').join('')
        + (c.forbid ? '<div class="ccb-line" style="color:#a52a2a;">🚫 ' + escHtml(c.forbid) + '</div>' : '')
        + '</div>';
    };
    dmask.querySelector('#ccbDrAccept').onclick = async () => {
      if (!draft || !(D && D.saveCards)) return;
      const card = JSON.parse(JSON.stringify(draft));
      card.id = ccbUniqueId(card.id || 'ai');
      card.src = ['AI 起草·你收下'];
      card.branches = (card.branches || []).map(b => Object.assign({}, b, { say: (b.say || []).slice(0, 1) }));
      cards = await D.saveCards(cards.concat([card]));
      closeDraft();
      paint();
      syncStatus();
      drainToast('已收下，进表了；先拿 5～10 条真评论重放看效果');
    };
  }

   
  if (qEl) qEl.oninput = () => { q = qEl.value; paint(); };
  const newBtn = root.querySelector('#ccbNew');
  if (newBtn) newBtn.onclick = () => openEditor(null);
  const draftBtn = root.querySelector('#ccbDraft');
  const openDraft = () => {
    if (!dmask) return;
    draft = null;
    dmask.querySelector('#ccbDrIdea').value = '';
    dmask.querySelector('#ccbDrComments').value = '';
    dmask.querySelector('#ccbDrState').textContent = '';
    dmask.querySelector('#ccbDrPreview').innerHTML = '';
    dmask.querySelector('#ccbDrAccept').disabled = true;
    dmask.classList.add('open');
  };
  if (draftBtn) draftBtn.onclick = openDraft;
  const clearBtn = root.querySelector('#ccbClear');
  if (clearBtn) clearBtn.onclick = async () => {
    if (!(D && D.clearCards)) { drainToast('场景表组件没加载，刷新一下页面', 'warn'); return; }
    if (!cards.length) { drainToast('这个号本来就是空的'); return; }
    if (!confirm('清空「' + (accName || '这个号') + '」的场景卡？现在这 ' + cards.length
      + ' 张全清掉，只动这个号。\n清完这个号评论就不按卡说了，要重新用可以点「🧩 按人设配一轮」。')) return;
    await D.clearCards();
    cards = [];
    paint();
    syncStatus();
    drainToast('这个号的卡清空了');
  };
  try {
    if (window.XhsGate && window.XhsGate.check) {
      const g = await window.XhsGate.check(false);
      accName = String((g && g.me && g.me.name) || '');
    }
  } catch (_) {}
  try { cards = D ? await D.getCards() : []; } catch (_) { cards = []; }
  paint();
  syncStatus();
}

async function renderDrainQueue(container) {
  if (!container) return;
  _bqOpen = true;
  

  let tabs = document.getElementById('dqTabs');
  if (!tabs) {
    tabs = document.createElement('div');
    tabs.id = 'dqTabs';
    tabs.className = 'dq-tabs';
    container.insertBefore(tabs, container.firstChild);
  }
  tabs.innerHTML = `<button type="button" data-dqtab="week">📅 队列规划</button>
    <button type="button" data-dqtab="now">▶ 今天队列</button>
    <button type="button" data-dqtab="work">🧐 工作台</button>
    <span style="flex:1;"></span><span style="font-size:11px;color:#9ca3af;padding:0 8px;">队列规划＝这一周怎么排；今天队列＝今天跑什么、跑到哪；工作台＝跑的时候看什么（评论 / 商机 / 日志）</span>`;
  let wkBox = container.querySelector('#dqWeek');
  if (!wkBox) {
    wkBox = document.createElement('div');
    wkBox.id = 'dqWeek';
    wkBox.style.cssText = 'display:none;flex:1;min-height:0;overflow-y:auto;padding:12px 14px;';
    const bar = container.querySelector('#benchQueueBar');
    if (bar && bar.nextSibling) container.insertBefore(wkBox, bar.nextSibling);
    else container.appendChild(wkBox);
  }
  const paintTabs = () => {
    tabs.querySelectorAll('[data-dqtab]').forEach(b => b.classList.toggle('on', b.getAttribute('data-dqtab') === _dqTab));
  };
  const weekOff = { v: 0 };
  const paintWeek = async () => {
    const cfg = await drainGetScanCfg();
    wkBox.innerHTML = drainWeekCardHtml(cfg, weekOff.v);
    wkBox.querySelectorAll('[data-dqwkoff]').forEach(b => b.onclick = () => {
      weekOff.v = Number(b.getAttribute('data-dqwkoff')) ? 1 : 0;
      paintWeek();
    });
    const go = wkBox.querySelector('#dqGoPlan');
    if (go) go.onclick = (e) => { e.preventDefault(); try { if (typeof switchMainTab === 'function') switchMainTab('plan'); } catch (_) {} };
  };
  const paint = async (tab) => {
    _dqTab = tab === 'week' ? 'week' : (tab === 'work' ? 'work' : 'now');
    

    window.__xhsDqTab = _dqTab;
    window.__xhsDqWeek = _dqTab === 'week';
    paintTabs();
    if (typeof window.dqWorkTab === 'function') window.dqWorkTab(_dqTab === 'work');
    if (_dqTab === 'work') { wkBox.style.display = 'none'; return; }
    const host = container.querySelector('#benchQueueBar');
    const foot = container.querySelector('.q-pagefoot');
    if (_dqTab === 'week') {
      if (host) host.style.display = 'none';
      if (foot) foot.style.display = 'none';
      wkBox.style.display = '';
      await paintWeek();
    } else {
      wkBox.style.display = 'none';
      if (foot) foot.style.display = '';
      if (host) host.style.display = '';
      try {
        if (typeof window.renderBenchQueueBar === 'function') await window.renderBenchQueueBar();
      } catch (_) {}
    }
  };
  tabs.querySelectorAll('[data-dqtab]').forEach(b => b.onclick = () => paint(b.getAttribute('data-dqtab')));
   
  window.__xhsDqGoTab = (t) => paint(t);
  if (window.__xhsDqTab === 'week' || window.__xhsDqTab === 'work' || window.__xhsDqTab === 'now') _dqTab = window.__xhsDqTab;
  await paint(_dqTab);
}






async function renderAcctPanel(root) {
  if (!root) return;
  const cfg = await drainGetScanCfg();
  const accts = cfg.accounts || [];
  const now = Date.now();
  const ago = (ts) => {
    if (!ts) return '还没盯过';
    const m = Math.round((now - ts) / 60000);
    return m < 1 ? '刚盯过' : (m < 60 ? m + ' 分钟前' : Math.round(m / 60) + ' 小时前');
  };
  const save = async (next, msg) => {
    await drainSaveScanCfg(Object.assign({}, cfg, next));
    if (msg) drainToast(msg);
    const qb = document.getElementById('drainPlanContent');
    if (qb && typeof qb._qRender === 'function') await qb._qRender();
    await renderAcctPanel(root);
  };
   
  const hoursOpts = (a) => {
    const g = (cfg.acctRun || {})[a.scenario] || {};
    const follow = '跟随整列 · ' + (g.mode === 'each' ? '每轮' : (g.mode === 'off' ? '不跑' : '每' + (g.hours || 12) + '时'));
    const cur = Number(a.hours) || 0;
    
    const opts = (cur > 0 && DRAIN_RUN_PRESETS.indexOf(cur) < 0) ? DRAIN_RUN_PRESETS.concat([cur]).sort((x, y) => x - y) : DRAIN_RUN_PRESETS;
    return '<option value="">' + escHtml(follow) + '</option>' +
      opts.map(h => '<option value="' + h + '"' + (cur === h ? ' selected' : '') + '>每' + h + '小时</option>').join('');
  };
  const rows = accts.map((a, i) => {
    const st = drainAccountState(a, cfg, now);
    const pid = _drainProfileId(a.k) || a.k;
    const onlyBlock = drainWatchNoVisit(a.scenario);
    const wName = (DRAIN_WATCH_SCENARIOS[_drainWatchScenario(a.scenario)] || DRAIN_WATCH_SCENARIOS.highv).name;
    const sub = (a.name ? '主页 ID · ' + pid : String(a.k)) + ' · ' + (onlyBlock ? (wName + ' · 不再进她主页')
      : (st.lastAt ? '上次 ' + ago(st.lastAt) : '还没盯过')) +
      (st.mode === 'off' && !onlyBlock ? ' · 这一列不跑' : '');
    return '<tr>' +
      '<td class="onc"><input type="checkbox" data-qacc-on="' + i + '"' + (a.on !== false ? ' checked' : '') + ' style="width:14px;height:14px;accent-color:var(--c-brand);cursor:pointer;" title="' + escAttr(a.on !== false ? '停用：暂时不盯这个号（还留着）' : '启用') + '"></td>' +
      '<td><div class="nm" title="' + escAttr(drainAccountLabel(a)) + '">' + escHtml(drainAccountLabel(a)) + '</div><div class="sb" title="' + escAttr(sub) + '">' + escHtml(sub) + '</div>' +
      // 为什么进的名单（老板 11-28 定：拦了谁、凭什么拦的，得在这页当场看得见，一行可删）
      (a.why ? '<div class="sb" style="color:#b45309;" title="' + escAttr(a.why) + '">' + (a.auto === 'ai' ? '🤖 ' : '✍️ ') + escHtml(String(a.why).slice(0, 46)) + '</div>' : '') + '</td>' +
      '<td><select class="ie-sel" data-qacc-sc="' + i + '" title="' + escAttr(Object.keys(DRAIN_WATCH_SCENARIOS).map(k => DRAIN_WATCH_SCENARIOS[k].icon + ' ' + DRAIN_WATCH_SCENARIOS[k].name + '＝' + DRAIN_WATCH_SCENARIOS[k].tip).join('；')) + '">' +
        Object.keys(DRAIN_WATCH_SCENARIOS).map(k => '<option value="' + k + '"' + (_drainWatchScenario(a.scenario) === k ? ' selected' : '') + '>' + DRAIN_WATCH_SCENARIOS[k].icon + ' ' + DRAIN_WATCH_SCENARIOS[k].name + '</option>').join('') +
      '</select></td>' +
      '<td>' + (onlyBlock
        ? '<span class="ie-sel" style="opacity:.45;cursor:default;" title="只拦不盯的号不进她主页，没有节奏可设">—</span>'
        : '<select class="ie-sel" data-qacc-h="' + i + '" title="多久进他主页看一次新笔记（单独设了就以这里为准）">' + hoursOpts(a) + '</select>') + '</td>' +
      '<td class="delc"><button type="button" class="del" data-qacc-del="' + i + '" title="取消盯这个账号">✕</button></td>' +
    '</tr>';
  }).join('');
  root.innerHTML =
    '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
      '<span style="font-size:12px;color:#6b7280;">共 ' + accts.length + ' · 启用 ' + accts.filter(a => a.on !== false).length + '</span>' +
      '<span style="flex:1;"></span>' +
      '<button type="button" class="btn btn-sm" id="qAccGrab" title="你现在停在博主主页上时，点它直接把那个主页加进来">📥 抓当前页主页</button>' +
    '</div>' +
    '<table class="qacct-t"><thead><tr><th class="onc">盯</th><th>账号</th><th>类型</th><th>多久看一次</th><th class="delc"></th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="5" style="padding:18px 8px;text-align:center;color:#9ca3af;font-size:12px;line-height:2;">还没盯人<br>打开博主主页点右上「📥 抓当前页主页」，或把主页链接粘到下面回车</td></tr>') +
    '</tbody></table>' +
    '<input id="qAccAdd" placeholder="粘博主主页链接后回车" style="width:100%;box-sizing:border-box;margin-top:8px;padding:6px 8px;border:1px solid #e5e7eb;border-radius:8px;font-size:12px;outline:none;">' +
    '<div style="font-size:10.5px;color:#9ca3af;margin-top:5px;line-height:1.7;" title="盯人走主页：进他的个人主页扒最近笔记（不是拿名字去搜，搜名字会漏会串）。节奏留空＝跟随整列，单独选了就按这个号自己算。">盯人走主页，不看名字搜索</div>';

  root.querySelectorAll('[data-qacc-on]').forEach(c => c.onchange = async () => {
    const i = parseInt(c.getAttribute('data-qacc-on'), 10);
    const next = accts.map(a => Object.assign({}, a));
    next[i].on = c.checked;
    await save({ accounts: next }, c.checked ? '👤 继续盯：' + drainAccountLabel(next[i]) : '👤 暂停盯：' + drainAccountLabel(next[i]));
  });
  root.querySelectorAll('[data-qacc-sc]').forEach(s => s.onchange = async () => {
    const i = parseInt(s.getAttribute('data-qacc-sc'), 10);
    const next = accts.map(a => Object.assign({}, a));
    next[i].scenario = _drainWatchScenario(s.value);
    const w = DRAIN_WATCH_SCENARIOS[next[i].scenario] || DRAIN_WATCH_SCENARIOS.highv;
    await save({ accounts: next }, '已改成 ' + w.icon + ' ' + w.name + '：' + w.tip);
  });
  root.querySelectorAll('[data-qacc-h]').forEach(s => s.onchange = async () => {
    const i = parseInt(s.getAttribute('data-qacc-h'), 10);
    const h = Number(s.value) || 0;
    const next = accts.map(a => {
      const o = Object.assign({}, a);
      if (h > 0) o.hours = h; else delete o.hours;
      return o;
    });
    await save({ accounts: next }, h > 0 ? ('这个号：每 ' + h + ' 小时进一次主页') : '这个号：跟随整列节奏');
  });
  root.querySelectorAll('[data-qacc-del]').forEach(b => b.onclick = async () => {
    const i = parseInt(b.getAttribute('data-qacc-del'), 10);
    const a = accts[i];
    if (!a) return;
    if (!window.confirm('取消盯「' + drainAccountLabel(a) + '」？他名下排着的那一项也会一起撤掉。')) return;
    await drainQueueDrop(a.k, a.scenario);
    await save({ accounts: accts.filter((_, j) => j !== i) }, '已取消盯这个账号');
  });
  const addOne = async (url, name) => {
    if (!/^https?:\/\/[^/]*xiaohongshu\.com\/user\/profile\//.test(url)) {
      drainToast('要博主主页链接：打开他的主页→复制网址，或点「📥 抓当前页主页」', 'warn');
      return false;
    }
    const pid = _drainProfileId(url);
    if (accts.some(a => (pid && _drainProfileId(a.k) === pid) || a.k === url)) { drainToast('这个主页已经在盯了', 'warn'); return false; }
    await save({ accounts: accts.concat([{ k: url, name: (name || '').trim(), on: true, scenario: 'highv' }]) },
      '已加入：' + (name || pid || url) + '（默认 👑 借势，右边可改蹲人）');
    return true;
  };
  const add = root.querySelector('#qAccAdd');
  if (add) add.addEventListener('keydown', async (e) => {
    if (e.key !== 'Enter') return;
    const v = String(add.value || '').trim();
    if (!v) return;
    if (await addOne(v, '')) add.value = '';
  });
  const grab = root.querySelector('#qAccGrab');
  if (grab) grab.onclick = async () => {
    grab.disabled = true;
    grab.textContent = '抓取中…';
    let d;
    try { d = await drainGrabActiveProfile(); } catch (err) { drainToast('抓取失败：' + ((err && err.message) || err), 'warn'); }
    grab.disabled = false;
    grab.textContent = '📥 抓当前页主页';
    if (d === undefined) return;
    if (!d) { drainToast('当前不在博主主页：要停在 xiaohongshu.com/user/profile/… 那个页面', 'warn'); return; }
    await addOne(d.url, d.name);
  };
}

async function renderDailyPanel(root) {
  if (!root) return;
  if (typeof DailyBrowse === 'undefined') {
    root.innerHTML = '<div style="padding:16px 8px;text-align:center;color:#9ca3af;font-size:12px;">这一档没开通「日常浏览」。</div>';
    return;
  }
  const c = await DailyBrowse.getConfig();
  const dl = await DailyBrowse.getDaily();
  const au = c.autorun || { enabled: false, from: '09:00', to: '21:00' };
  const repaint = () => renderDailyPanel(root);
  const num = (key, label, val, min, max, unit, tip) =>
    '<label class="nbr" title="' + escAttr(tip || '') + '">' + label +
    '<input type="number" data-dbn="' + key + '" value="' + val + '" min="' + min + '" max="' + max + '">' + (unit || '') + '</label>';
   
  let autoLine;
  if (au.enabled) {
    const nowMs = Date.now();
    let hold = 0, broke = null, rs = {};
    try {
      hold = await DailyBrowse.autoHoldUntil();
      broke = (await chrome.storage.local.get('daily_browse_broken')).daily_browse_broken;
      rs = (await chrome.storage.local.get('daily_browse_run_state')).daily_browse_run_state || {};
    } catch (_) {}
    let s;
    if (rs.running) s = '<b style="color:#0a8f4c;">正在跑</b>';
    else if (hold > nowMs) s = '<span style="color:#d97706;">今天被「停止本轮」按住，不再自动拉起（点「🤖 开始」即刻恢复）</span>';
    else if (broke && (nowMs - (Number(broke.at) || 0)) < 30 * 60000) s = '<span style="color:#dc2626;">连续 3 次没跑起来，歇 30 分钟再看（先确认小红书页面正常）</span>';
    else s = DailyBrowse.autorunOn(c, nowMs) ? '时段内：到点会自己把队列拉起来' : ('还没到时段（' + escHtml(au.from) + ' 开始）');
    autoLine = '⏰ 每天自动开跑 ' + escHtml(au.from) + '–' + escHtml(au.to) + '：' + s;
  } else {
    autoLine = '⏰ 每天自动开跑：<span style="color:#6b7280;">关（打开＝不用守着点开始，时段内整条队列自己跑）</span>';
  }
  const l1 = '🌿 今日刷 <b>' + (dl.count || 0) + '</b> 篇' +
    '　💬 评论 ' + ((dl.comments || 0) + (dl.replies || 0)) + ' · 关注 ' + (dl.follows || 0) +
    '　已跑 ' + (dl.rounds || 0) + ' 轮';
  root.innerHTML =
     
    '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
      '<label style="display:inline-flex;align-items:center;gap:5px;font-size:12.5px;color:#374151;font-weight:700;"><input type="checkbox" id="qDbOn"' + (c.enabled ? ' checked' : '') + ' style="width:14px;height:14px;accent-color:var(--c-brand);cursor:pointer;"> 每趟跑队列，先刷一轮首页</label>' +
      '<span style="flex:1;"></span>' +
      '<button type="button" class="btn btn-sm" id="qDbStop" title="让当前这一轮刷完手上这篇就停；队列里其他项不受影响。点过它，今天不会再自动拉起（明天照常）">⏹ 停止本轮</button>' +
    '</div>' +
    '<div style="background:#f8fafc;border:1px solid #eef0f3;border-radius:8px;padding:7px 10px;font-size:12px;color:#374151;line-height:1.75;margin-bottom:10px;">' +
      '<div>' + l1 + '</div><div>' + autoLine + '</div>' +
    '</div>' +
    '<div style="font-size:12px;font-weight:700;color:#1f2937;margin:8px 0 4px;">一轮怎么刷 <span style="font-weight:400;font-size:10.5px;color:#9ca3af;" title="只在首页推荐里刷，不按关键词搜">只在首页推荐里刷</span></div>' +
    '<div style="display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px;">' +
      num('perRoundMin', '每轮', c.perRoundMin, 1, 40, '篇') +
      num('perRoundMax', '~', c.perRoundMax, c.perRoundMin, 40, '篇', '每轮在这两个数之间随机取一个：比如 18~22，就差不多每轮 20 篇') +
      num('openRate', '打开', c.openRate, 0, 100, '%', '刷到的笔记里打开细看的比例') +
    '</div>' +
    '<div style="font-size:12px;font-weight:700;color:#1f2937;margin:10px 0 4px;">打开后怎么看法 <span style="font-weight:400;font-size:10.5px;color:#9ca3af;">按打开的篇数算，余下＝正常看</span></div>' +
    '<div style="display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px;">' +
      num('bounceRate', '⚡ 秒退', c.bounceRate, 0, 100, '%', '打开后 2~5 秒就退：看一眼不感兴趣就划走') +
      num('fullRate', '👀 看完', c.fullRate, 0, 100, '%', '视频播到结尾 / 图文翻到底，最长 2 分钟') +
      '<label class="nbr" title="秒退和看完之外剩下的比例，自动算">正常看<span style="font-weight:400;color:#6b7280;">（余下）</span><input type="number" id="dbNormPct" value="' + Math.max(0, 100 - c.bounceRate - c.fullRate) + '" readonly style="background:#f3f4f6;width:52px;"></label>' +
    '</div>' +
    '<div style="display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px;margin-top:4px;">' +
      num('dwellMin', '正常看停留', c.dwellMin, 3, 120, '~') +
      num('dwellMax', '', c.dwellMax, 3, 300, '秒', '正常看那一档停多久：图文翻半段就走，视频从中间起、最多到上限的 1.6 倍（封顶 2 分钟）') +
      num('likeRate', '点赞', c.likeRate, 0, 100, '%') +
      num('collectRate', '收藏', c.collectRate, 0, 100, '%') +
    '</div>' +
    '<div style="font-size:10.5px;color:#9ca3af;margin-top:2px;" title="秒退那一眼就走，不点赞/收藏/评论/关注；其余按下面的概率来，不是每篇都做">秒退不互动，其余按概率</div>' +
    '<div style="font-size:12px;font-weight:700;color:#1f2937;margin:10px 0 4px;">顺手互动 <span style="font-weight:400;font-size:10.5px;color:#9ca3af;" title="只按概率，不设每天几条；填 0% ＝ 这个动作不做">填 0% ＝ 不做</span></div>' +
    '<div style="display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px;">' +
      num('comment.rate', '💬 评论：打开的笔记里', c.comment.rate, 0, 100, '%', '发一条新评论，或者回评论区里某个人一句——都算这一项，不另设概率') +
      num('follow.rate', '➕ 关注作者：打开的笔记里', c.follow.rate, 0, 100, '%') +
    '</div>' +
    '<div style="font-size:10.5px;color:#9ca3af;margin-top:2px;" title="一天的总量由「账号安全」那道挡位兜着（评论——含回别人一句——按挡位合计），这里不再单独卡条数">总量由「账号安全」挡位兜着</div>' +
    '<div style="font-size:12px;font-weight:700;color:#1f2937;margin:14px 0 6px;border-top:1px dashed #e5e7eb;padding-top:10px;">整条队列什么时候自己开跑 <span style="font-weight:400;font-size:10.5px;color:#9ca3af;">跟上面的开关不是一回事</span></div>' +
    '<div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;">' +
      '<label style="font-size:12px;color:#374151;font-weight:600;"><input type="checkbox" id="qmAutoOn"' + (au.enabled ? ' checked' : '') + ' style="vertical-align:middle;"> 每天自动开跑</label>' +
      '<input id="qmFrom" maxlength="5" value="' + escAttr(String(au.from || '09:00')) + '" style="width:58px;padding:3px 6px;border:1px solid #e5e7eb;border-radius:6px;font-size:12px;text-align:center;">' +
      '<span style="font-size:11px;color:#9ca3af;">→</span>' +
      '<input id="qmTo" maxlength="5" value="' + escAttr(String(au.to || '21:00')) + '" style="width:58px;padding:3px 6px;border:1px solid #e5e7eb;border-radius:6px;font-size:12px;text-align:center;">' +
      '<span style="font-size:10.5px;color:#9ca3af;">（起止一样＝全天）</span>' +
      '<span style="flex:1;"></span>' +
      '<button type="button" class="btn btn-sm btn-primary" id="qDbAutoSave">💾 保存</button>' +
    '</div>' +
    '<div style="font-size:10.5px;color:#9ca3af;margin-top:6px;line-height:1.7;" title="每趟开跑（手点开始 / 每天自动开跑）时插一轮到队首；在队列页点「🌿 塞一趟」是马上塞一趟待跑。刷了什么、赞藏评了什么不进消息 / 通知 / 线索 / 评论记录。">每趟开跑先插一轮；「🌿 塞一趟」＝马上塞一趟待跑</div>';

  const dbSave = async (patch, msg) => {
    try { await DailyBrowse.saveConfig(patch); }
    catch (e) { drainToast('保存失败：' + ((e && e.message) || e), 'warn'); return; }
    if (msg) drainToast(msg);
    const qb = document.getElementById('drainPlanContent');
    if (qb && typeof qb._qRender === 'function') await qb._qRender();
  };
  const on = root.querySelector('#qDbOn');
  if (on) on.onchange = async () => {
    await dbSave({ enabled: on.checked }, on.checked ? '🌿 日常浏览已开：每趟跑队列会先刷一轮' : '🌿 日常浏览已关：队列不再自动插它（手塞的照跑）');
    await repaint();
  };
  const stop = root.querySelector('#qDbStop');
  if (stop) stop.onclick = async () => {
    await DailyBrowse.stop();
    drainToast('⏹ 已发出停止：这一轮刷完手上这篇就停（今天不再自动拉起）');
    await repaint();
  };
   
  root.querySelectorAll('[data-dbn]').forEach(el => el.onchange = async () => {
    const key = el.getAttribute('data-dbn');
    const v = parseInt(el.value, 10);
    if (!isFinite(v)) return;
    const patch = {};
    if (key.indexOf('.') > 0) {
      const ps = key.split('.');
      patch[ps[0]] = Object.assign({}, c[ps[0]] || {}, { [ps[1]]: v });
    } else patch[key] = v;
    await dbSave(patch);
     
    if (key === 'perRoundMin' || key === 'perRoundMax') {
      const mnEl = root.querySelector('[data-dbn="perRoundMin"]');
      const mxEl = root.querySelector('[data-dbn="perRoundMax"]');
      const mn = parseInt(mnEl && mnEl.value, 10) || 1;
      const mx = parseInt(mxEl && mxEl.value, 10) || mn;
      if (mx < mn) {
        if (mxEl) mxEl.value = mn;
        await dbSave({ perRoundMax: mn }, '每轮上限跟着抬到 ' + mn + ' 篇');
      }
    }
     
    if (key === 'bounceRate' || key === 'fullRate') {
      const bEl = root.querySelector('[data-dbn="bounceRate"]');
      const fEl = root.querySelector('[data-dbn="fullRate"]');
      let b = Math.max(0, parseInt(bEl && bEl.value, 10) || 0);
      let f = Math.max(0, parseInt(fEl && fEl.value, 10) || 0);
      if (b + f > 100) {
        if (key === 'bounceRate') { f = Math.max(0, 100 - b); if (fEl) fEl.value = f; }
        else { b = Math.max(0, 100 - f); if (bEl) bEl.value = b; }
        await dbSave({ bounceRate: b, fullRate: f }, '秒退＋看完不能超过 100%，另一项已压到 ' + (100 - (key === 'bounceRate' ? b : f)) + '%');
      }
      const nEl = root.querySelector('#dbNormPct');
      if (nEl) nEl.value = Math.max(0, 100 - b - f);
    }
  });
  const autoSave = root.querySelector('#qDbAutoSave');
  if (autoSave) autoSave.onclick = async () => {
    const from = String((root.querySelector('#qmFrom') || {}).value || '').trim();
    const to = String((root.querySelector('#qmTo') || {}).value || '').trim();
    if (!/^\d{1,2}:\d{2}$/.test(from) || !/^\d{1,2}:\d{2}$/.test(to)) { drainToast('时段要写成 09:00 这样（起止一样＝全天）', 'warn'); return; }
    const autoOn = !!(root.querySelector('#qmAutoOn') || {}).checked;
    await dbSave({ autorun: { enabled: autoOn, from: from, to: to } }, '🌿 已保存：每天自动开跑 ' + (autoOn ? (from === to ? '全天' : from + '–' + to) : '关'));
    try { chrome.runtime.sendMessage({ action: 'dailyAutoKick' }); } catch (_) {}
    await repaint();
  };
}







let _sxFitRaf = 0;
function sxFitMergeRows() {
  const rows = document.querySelectorAll('.kwp-table.kwp-merge tbody tr');
  const pick = (tr) => {
    const a = tr.children[3] && tr.children[3].firstElementChild;
    const b = tr.children[4] && tr.children[4].firstElementChild;
    return a && b ? [a, b] : null;
  };
  rows.forEach((tr) => {
    const p = pick(tr);
    if (!p) return;
    p.forEach((el) => { el.style.height = ''; el.style.boxSizing = 'border-box'; });
  });
  rows.forEach((tr) => {
    const p = pick(tr);
    if (!p) return;
    const h = Math.max(p[0].getBoundingClientRect().height, p[1].getBoundingClientRect().height);
    if (h > 0) p.forEach((el) => { el.style.height = h + 'px'; });
  });
}
 
let _sxFitT1 = 0, _sxFitT2 = 0;
function sxFitMergeRowsSoon() {
  const run = () => { try { sxFitMergeRows(); } catch (_) {} };
  run();
  if (_sxFitRaf) cancelAnimationFrame(_sxFitRaf);
  _sxFitRaf = requestAnimationFrame(() => { _sxFitRaf = 0; run(); });
  clearTimeout(_sxFitT1); clearTimeout(_sxFitT2);
  _sxFitT1 = setTimeout(run, 150);
  _sxFitT2 = setTimeout(run, 600);
}
if (typeof window !== 'undefined') {
  window.addEventListener('resize', sxFitMergeRowsSoon);
  window.drainOpenCandidates = async (kind) => {
    _cfgSec = 'run';
    _cfgWant = (kind === 'topic') ? 'topic' : 'ai';
    
    try { const box = document.getElementById('drainPlanContent'); if (box) box._qTab = 'bulk'; } catch (_) {}
    if (typeof window.switchMainTab === 'function') window.switchMainTab('plan');
  };
}

async function renderScenarioDrain(container, mode) {
  if (!container) return;
  const isCfg = mode === 'cfg';
  if (_drainNotesChanged) chrome.storage.onChanged.removeListener(_drainNotesChanged);
  const _sel = (id) => container.querySelector('#' + id);
  let notes = await drainLoad();
  const st = { scenario: 'all', showDead: true, busyGrab: false, growthDelta: 50, cfg: null };

  container.innerHTML = `
    <style>
      .sx-wrap{padding:14px;font-size:13px;color:var(--ink,#1f2937);}
      .sx-bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px;}
      .sx-bar select,.sx-in{font-size:12px;padding:6px 8px;border:1px solid #e5e7eb;border-radius:8px;color:#1f2937;background:#fff;outline:none;}
      .sx-hint{font-size:11px;color:#8a8f99;line-height:1.7;margin:8px 0;}
      .sx-count{font-size:12px;color:#6b7280;}
      .sx-empty{text-align:center;color:#9ca3af;padding:30px 10px;font-size:12px;line-height:2;}
      /* 笔记列表：表格（沿用获客清单 .pl-table 的表头观感） */
      .sx-table{width:100%;table-layout:fixed;}
      .sx-table tbody td{padding:6px 6px;border-bottom:1px solid var(--line);vertical-align:middle;font-size:12px;}
      .sx-table tbody tr:hover td{background:#fafafa;}
      .sx-table .sx-t-type{width:74px;}
      /* 数据列：点赞 / 评论 / 二级评论 合成一格（2026-11-08 复盘并进来，给评论列腾地方）；
         没采集过整格写「—」，鼠标停上去看表头说明 */
      .sx-table .sx-t-nums{width:88px;text-align:right;font-size:11.5px;color:#374151;font-variant-numeric:tabular-nums;white-space:nowrap;}
      .sx-nums-empty{color:#c7ccd4;font-size:11px;}
      .sx-table .sx-t-judge{width:104px;}
      .sx-table .sx-t-ops{width:62px;text-align:center;}
      /* 我们回的：最近 3 天的评论逐条摊在每一行里（复盘并进笔记池） */
      .sx-table .sx-col-note{width:26%;}
      .sx-table .sx-t-cmt{width:auto;vertical-align:top;}
      .sx-bar .sx-btn{font-size:12px;padding:6px 10px;border:1px solid var(--c-brand-line,#cfe4f5);border-radius:8px;background:var(--c-brand-soft,#f2f8fd);color:var(--c-brand-ink,#0a6b8a);cursor:pointer;font-weight:700;font-family:inherit;}
      .sx-bar .sx-btn:hover{filter:brightness(.98);}
      .sx-bar .sx-btn:disabled{color:#9ca3af;background:#f8fafc;border-color:#eceef0;cursor:default;font-weight:400;}
      /* 📊 这几天：按天算的处理 / 评论账（2026-11-05） */
      .sx-daily{border:1px solid var(--line,#eceef0);border-radius:10px;background:linear-gradient(180deg,#fff 0%,#fdfafb 100%);padding:10px 12px;margin-bottom:10px;}
      .sx-daily-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12.5px;font-weight:800;color:#1f2937;}
      .sx-daily-h .tag{font-size:10.5px;font-weight:600;color:#6b7280;background:#f6f8fa;border:1px solid var(--line,#eceef0);border-radius:20px;padding:1px 8px;}
      .sx-daily-seg{display:inline-flex;border:1px solid #e5e7eb;border-radius:7px;overflow:hidden;background:#fff;}
      .sx-daily-seg button{border:0;background:#fff;font:inherit;font-size:11px;color:#4b5563;padding:3px 9px;cursor:pointer;}
      .sx-daily-seg button+button{border-left:1px solid var(--line,#eceef0);}
      .sx-daily-seg button.on{background:#fdecef;color:#c41d3c;font-weight:700;}
      .sx-daily-num{display:flex;gap:20px;flex-wrap:wrap;margin-top:8px;}
      .sx-daily-num .cell b{font-size:20px;font-variant-numeric:tabular-nums;margin-right:4px;}
      .sx-daily-num .cell span{font-size:11.5px;color:#6b7280;}
      .sx-daily-num .cell.a b{color:#c41d3c;}
      .sx-daily-num .cell.b b{color:#0a6b8a;}
      .sx-daily-why{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;}
      .sx-daily-pill{font-size:10.5px;border-radius:20px;padding:1px 8px;background:#fdf3e3;color:#b45309;}
      .sx-daily-pill.g{background:#eaf7ef;color:#1f7a45;}
      .sx-daily-pill.gray{background:#f3f4f6;color:#6b7280;}
      .sx-daily-tbl{width:100%;border-collapse:collapse;margin-top:6px;}
      .sx-daily-tbl th{font-size:10.5px;color:#6b7280;text-align:left;padding:4px 6px;border-bottom:1px solid var(--line,#eceef0);white-space:nowrap;}
      .sx-daily-tbl td{font-size:12px;padding:5px 6px;border-bottom:1px dashed var(--line,#eceef0);font-variant-numeric:tabular-nums;}
      .sx-daily-tbl tr:last-child td{border-bottom:0;}
      .sx-daily-tbl .d{color:#6b7280;white-space:nowrap;}
      .sx-daily-tbl .num{font-weight:700;}
      .sx-daily-bar{height:7px;border-radius:4px;background:#f1f3f5;overflow:hidden;min-width:80px;}
      .sx-daily-bar i{display:block;height:7px;background:#e3b7c1;border-radius:4px;}
      .sx-daily-bar.b i{background:#9cc8d8;}
      .sx-rec{margin-top:3px;font-size:10.5px;line-height:1.5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
      .sx-rec.ok{color:#0a8f4c;}
      .sx-rec.no{color:#b45309;}
      .sx-col-note a,.sx-note-t{display:block;color:#1f2937;text-decoration:none;font-weight:600;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .sx-col-note a:hover{color:var(--c-brand-text);}
      .sx-sub{font-size:10px;color:#8a8f99;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      /* 笔记列元信息行：作者/时间 + 行末的 ✕（操作列只留「打开」，移除收进这一行） */
      .sx-sub-row{display:flex;align-items:center;gap:6px;}
      .sx-sub-tx{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .sx-row-del{flex:0 0 auto;border:0;background:none;padding:0 2px;font-size:11px;line-height:1;color:#c7ccd4;cursor:pointer;}
      .sx-row-del:hover{color:#d32f2f;}
      .sx-ico{border:1px solid #e5e7eb;background:#fff;border-radius:6px;width:22px;height:22px;font-size:11px;line-height:1;padding:0;cursor:pointer;color:#4b5563;}
      .sx-ico+.sx-ico{margin-left:3px;}
      .sx-ico:hover{border-color:var(--c-brand);color:var(--c-brand-text);}
      .sx-ico-del:hover{border-color:#d32f2f;color:#d32f2f;}
      /* 🧭 渠道排班（2026-11-18）：四列——渠道 / 周几跑 / 每天挑几个 / 出词策略（同城一律「优先」，不再给列） */
      .pbp-table{width:100%;min-width:680px;border-collapse:collapse;table-layout:fixed;}
      .pbp-table th{background:#f8fafc;color:#6b7280;font-size:10.5px;font-weight:700;text-align:left;padding:7px 10px;border-bottom:1px solid #eef0f3;white-space:nowrap;}
      .pbp-table td{padding:7px 10px;border-bottom:1px dashed #eef0f3;vertical-align:top;}
      .pbp-table tbody tr:hover td{background:#fcfdfe;}
      .pbp-name{font-size:12px;font-weight:700;color:#1f2937;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
      .pbp-name .qhelp{margin-left:2px;}
      .pbp-name .pbp-sub{display:block;font-size:10px;font-weight:500;color:#9ca3af;margin-top:2px;overflow:hidden;text-overflow:ellipsis;}
      .pbp-days{display:flex;gap:3px;flex:0 0 auto;}
      .pbp-day{width:27px;height:23px;font-size:11px;border:1px solid #e5e7eb;background:#fff;border-radius:6px;color:#9ca3af;cursor:pointer;padding:0;}
      .pbp-day:hover{border-color:var(--c-brand-line);}
      .pbp-day.on{border-color:var(--c-brand-line);background:var(--c-brand-soft);color:var(--c-brand-ink);font-weight:700;}
      .pbp-day.today{box-shadow:inset 0 0 0 1px #f59e0b;}
      .pbp-per{width:46px;font-size:11px;padding:3px 4px;border:1px solid #e5e7eb;border-radius:6px;color:#374151;background:#fff;outline:none;text-align:center;}
      .pbp-storepills{display:inline-flex;border:1px solid #e5e7eb;border-radius:7px;overflow:hidden;background:#fff;}
      .pbp-storepills button{border:0;background:#fff;color:#4b5563;font:inherit;font-size:11px;padding:3px 10px;cursor:pointer;}
      .pbp-storepills button+button{border-left:1px solid #eef0f3;}
      .pbp-storepills button.on{background:var(--c-brand-soft2,#e6f3fb);color:var(--c-brand-ink,#0a6b8a);font-weight:700;}
      .pbp-storenote{color:#9ca3af;}
      .pbp-dash{color:#b3b9c2;font-size:11px;}
      .pbp-tag{font-size:10.5px;color:#9ca3af;white-space:nowrap;}
      .pbp-tag.on{color:#0a8f4c;font-weight:600;}
      .pbp-tag.off{color:#b45309;}
      .pbp-cnt{font-size:10.5px;color:var(--c-brand-ink,#0a6b8a);background:var(--c-brand-soft,#f2f8fd);border:1px solid var(--c-brand-line,#cfe4f5);border-radius:20px;padding:1px 8px;text-decoration:none;display:inline-block;line-height:1.7;}
      .pbp-cnt:hover{filter:brightness(.97);}
      .pbp-cnt.plain{color:#9ca3af;background:#f8fafc;border-color:var(--line,#eceef0);}
      .pbp-wordcell .pbp-sub2{display:block;font-size:10px;color:#9ca3af;margin-top:3px;}
      .pbp-percell .pbp-tag{white-space:nowrap;}
      /* 🎛 评论策略十列（2026-11-04 老板定）：一格一项，点开就地选，不再挤在一格里 */
      .pbp-chip{display:inline-flex;align-items:center;gap:4px;max-width:100%;border:1px solid #e5e7eb;background:#fff;border-radius:20px;padding:2px 9px;font:inherit;font-size:11px;line-height:1.7;color:#374151;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
      .pbp-chip:hover{border-color:var(--c-brand-line);background:var(--c-brand-soft);}
      .pbp-chip .cv{font-weight:700;color:var(--c-brand-ink);}
      .pbp-chip.seloff{color:#9ca3af;background:#f8fafc;border-color:#eceef0;}
      .pbp-chip.seloff .cv{color:#9ca3af;font-weight:500;}
      .pbp-chip.warn{color:#b45309;border-color:#fed7aa;background:#fff7ed;}
      .pbp-pop{position:fixed;z-index:99999;background:#fff;border:1px solid #e5e7eb;border-radius:11px;box-shadow:0 12px 32px rgba(16,24,40,.16);padding:9px 10px;min-width:140px;max-width:300px;}
      .pbp-pop-h{font-size:10.5px;line-height:1.6;color:#8a8f99;margin:0 0 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
      .pbp-popopts{display:flex;flex-wrap:wrap;gap:5px;}
      .pbp-popopt{border:1px solid #e5e7eb;background:#fff;border-radius:8px;padding:4px 9px;font:inherit;font-size:11.5px;color:#374151;cursor:pointer;}
      .pbp-popopt:hover{border-color:var(--c-brand-line);background:var(--c-brand-soft);}
      .pbp-popopt.on{border-color:var(--c-brand-line);background:var(--c-brand-soft2);color:var(--c-brand-ink);font-weight:700;}
      .pbp-popwho{width:290px;}
      .pbp-popwho textarea{width:100%;box-sizing:border-box;border:1px solid #e3e8ee;border-radius:7px;padding:6px 8px;font:inherit;font-size:11.5px;line-height:1.6;color:#374151;resize:vertical;}
      .pbp-popdays{display:flex;gap:4px;}
      .pbp-popday{width:30px;height:28px;border:1px solid #e5e7eb;background:#fff;border-radius:7px;font:inherit;font-size:12px;color:#6b7280;cursor:pointer;padding:0;}
      .pbp-popday.on{background:var(--c-brand-soft2);border-color:var(--c-brand-line);color:var(--c-brand-ink);font-weight:800;}
      .pbp-popquick{display:flex;gap:4px;margin-top:7px;flex-wrap:wrap;}
      .pbp-popquick button{border:0;background:#f3f4f6;border-radius:6px;font:inherit;font-size:10.5px;color:#4b5563;padding:2px 7px;cursor:pointer;}
      .pbp-popquick button:hover{background:var(--c-brand-soft);}
      .pbp-popfoot{display:flex;gap:6px;align-items:center;margin-top:8px;padding-top:7px;border-top:1px solid #f1f3f6;}
      .pbp-popmsg{flex:1;font-size:10.5px;color:#9ca3af;}
      /* ✍ 出词策略弹层（2026-11-18）：点「改」弹一层写，不再在表里撑一行 */
      .pbp-pop.pbp-popwr{min-width:380px;max-width:520px;}
      .pbp-popwr textarea{width:100%;box-sizing:border-box;min-height:96px;font:inherit;font-size:12px;line-height:1.8;border:1px solid #e5e7eb;border-radius:8px;padding:7px 9px;color:#374151;background:#fff;resize:vertical;}
      .pbp-popwr textarea:focus{outline:none;border-color:var(--c-brand,#2b8cc4);box-shadow:0 0 0 2px rgba(43,140,196,.12);}
      .pbp-popwr .pbp-popdef{font-size:10.5px;line-height:1.7;color:#9ca3af;margin-top:6px;background:#f8fafc;border:1px solid #eef0f3;border-radius:7px;padding:5px 8px;max-height:76px;overflow:auto;}
      .pbp-popwr .pbp-popfoot .btn{font-size:11px;padding:3px 10px;}
      /* 🔑 关键词弹层（2026-11-18）：加词 / 找词 / 勾选移出都在这一层 */
      .pbp-pop.pbp-popkw{min-width:400px;max-width:470px;}
      .kwp-popq{display:flex;align-items:center;gap:6px;}
      .kwp-popq input{flex:1;min-width:0;font:inherit;font-size:11.5px;padding:4px 8px;border:1px solid #e5e7eb;border-radius:7px;outline:none;}
      .kwp-popq input:focus{border-color:var(--c-brand,#2b8cc4);}
      .kwp-popq .n{font-size:10.5px;color:#9ca3af;white-space:nowrap;}
      .kwp-poplist{max-height:230px;overflow:auto;margin:7px 0;border:1px solid #eef0f3;border-radius:8px;background:#fcfdfe;}
      .kwp-poprow{display:flex;align-items:center;gap:7px;padding:5px 9px;font-size:12px;color:#374151;border-bottom:1px solid #f3f5f7;cursor:pointer;}
      .kwp-poprow:last-child{border-bottom:none;}
      .kwp-poprow:hover{background:#f8fafc;}
      .kwp-poprow input{width:13px;height:13px;margin:0;accent-color:var(--c-brand);flex:none;cursor:pointer;}
      .kwp-poprow .k{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .kwp-poprow.off .k{color:#9ca3af;text-decoration:line-through;}
      .kwp-poprow .offtag{font-size:9px;color:#b45309;background:#fdf3e3;border-radius:4px;padding:0 4px;flex:none;}
      .kwp-popadd{display:flex;gap:5px;margin-bottom:6px;}
      .kwp-popadd input{flex:1;min-width:0;font:inherit;font-size:11.5px;padding:4px 8px;border:1px solid #e5e7eb;border-radius:7px;outline:none;}
      .kwp-popadd input:focus{border-color:var(--c-brand,#2b8cc4);}
      .kwp-poptools{display:flex;align-items:center;gap:5px;flex-wrap:wrap;}
      .kwp-popcand{margin-top:8px;padding-top:7px;border-top:1px dashed #eef0f3;}
      .kwp-popcand-h{font-size:10.5px;font-weight:700;color:#92400e;margin-bottom:5px;}
      .kwp-popcand-l{display:flex;flex-wrap:wrap;gap:5px;max-height:150px;overflow:auto;}
      .kwp-popcand-l label{display:inline-flex;align-items:center;gap:4px;background:#fffdf5;border:1px solid #fde68a;border-radius:20px;padding:2px 9px;font-size:11px;color:#374151;cursor:pointer;}
      .kwp-popcand-l label.inpb{opacity:.55;cursor:default;text-decoration:line-through;}
      .kwp-popcand-l input{width:13px;height:13px;margin:0;accent-color:var(--c-brand);}
      .kwp-popcand-l .n{color:#9ca3af;}
      /* 👤 盯的账号（2026-11-18 改表）：一行一个号 */
      .qacct-t{width:100%;border-collapse:collapse;}
      .qacct-t th{font-size:10.5px;font-weight:700;color:#6b7280;text-align:left;padding:5px 6px;border-bottom:1px solid #eef0f3;background:#f8fafc;}
      .qacct-t td{padding:6px;border-bottom:1px solid #f1f3f5;vertical-align:middle;font-size:12px;}
      .qacct-t tr:last-child td{border-bottom:none;}
      .qacct-t .onc{width:28px;text-align:center;}
      .qacct-t .delc{width:30px;text-align:center;}
      .qacct-t th:nth-child(3),.qacct-t td:nth-child(3){width:92px;}
      .qacct-t th:nth-child(4),.qacct-t td:nth-child(4){width:142px;}
      .qacct-t td:nth-child(3) .ie-sel,.qacct-t td:nth-child(4) .ie-sel{width:100%;box-sizing:border-box;}
      .qacct-t .nm{font-size:12.5px;font-weight:600;color:#1f2937;max-width:240px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .qacct-t .sb{font-size:10.5px;color:#9ca3af;margin-top:1px;max-width:240px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .qacct-t .del{border:0;background:none;color:#c7ccd4;cursor:pointer;font-size:14px;line-height:1;padding:0 2px;}
      .qacct-t .del:hover{color:#d32f2f;}
      .pbp-todaycell .pbp-tag{border-radius:20px;padding:0 8px;border:1px solid #eceef0;background:#f6f8fa;color:#6b7280;display:inline-block;line-height:1.8;}
      .pbp-todaycell .pbp-tag.on{background:#ecfdf5;border-color:#a7f3d0;color:#047857;}
      .pbp-todaycell .pbp-tag.off{background:#fff7ed;border-color:#fed7aa;color:#9a3412;}
      .pbp-weekcard-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;}
      .pbp-weekcard-h .t{font-size:12.5px;font-weight:700;color:#1f2937;white-space:nowrap;}
      .pbp-weekcard-h .x{font-size:11px;color:#9ca3af;}
      .pbp-weekwrap{overflow-x:auto;}
      .pbp-wkseg{display:inline-flex;border:1px solid #e5e7eb;border-radius:7px;overflow:hidden;background:#fff;}
      .pbp-wkseg button{border:0;background:#fff;font:inherit;font-size:11px;color:#4b5563;padding:3px 10px;cursor:pointer;}
      .pbp-wkseg button+button{border-left:1px solid #eef0f3;}
      .pbp-wkseg button.on{background:var(--c-brand-soft,#f2f8fd);color:var(--c-brand-ink,#0a6b8a);font-weight:700;}
      .pbp-wkwarn{display:inline-block;margin-left:5px;font-size:10.5px;font-weight:700;color:#b45309;background:#fffbeb;border:1px solid #fde68a;border-radius:20px;padding:0 6px;line-height:1.7;vertical-align:1px;}
      .pbp-rotbox{margin-top:9px;padding:8px 10px;background:#fafbfc;border:1px solid #eef0f3;border-radius:8px;}
      .pbp-rot{font-size:11.5px;line-height:1.85;color:#4b5563;}
      .pbp-rot.warn{color:#b45309;}
      .pbp-week{width:100%;min-width:760px;border-collapse:collapse;table-layout:fixed;font-size:12px;}
      .pbp-week th,.pbp-week td{border:1px solid #eef0f3;padding:9px 10px;vertical-align:top;text-align:left;}
      .pbp-week th{background:#f8fafc;color:#6b7280;font-weight:700;text-align:center;font-size:11.5px;padding:9px 8px;}
      .pbp-week th.today{color:#b45309;background:#fffbeb;}
      .pbp-week td.pbp-wk-name{font-weight:700;color:#374151;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
      .pbp-week td.today{background:#f2fbf9;}
      .pbp-week tbody tr:hover td{background:#fcfdfe;}
      .pbp-week tbody tr:hover td.today{background:#effaf7;}
      .pbp-wchip{display:inline-block;background:#f3f4f6;border-radius:8px;padding:3px 8px;margin:2px 2px 0 0;font-size:11.5px;line-height:1.6;color:#4b5563;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:top;}
      .pbp-wempty{color:#d1d5db;font-size:12px;}
      /* 🗣 获客话术（2026-11-03）：每个玩法的话术直接摆在排班行下面，点「改」就地展开 */
      .pbp-scroll{overflow-x:auto;border:1px solid #eef0f3;border-radius:10px;background:#fff;}
      .pbp-talkline{display:flex;align-items:flex-start;gap:6px;padding:5px 8px;background:#f7fbfe;border:1px solid #e3f0f9;border-left:3px solid #9ccbe8;border-radius:6px;font-size:11.5px;line-height:1.7;color:#40566b;}
      .pbp-talkline b{color:#0a6b8a;font-weight:700;margin-right:5px;}
      .pbp-talkline .tx{flex:1;min-width:0;}
      .pbp-talkedit{flex:none;border:1px solid #d5e6f2;background:#fff;color:#0a6b8a;border-radius:20px;font:inherit;font-size:10.5px;padding:0 9px;cursor:pointer;font-weight:600;line-height:20px;}
      .pbp-talkedit:hover{border-color:#9ccbe8;}
      .pbp-tedit{display:none;}
      .pbp-tedit.open{display:table-row;}
      .pbp-tedit>td{padding:0;border-bottom:1px dashed #eef0f3;background:#fbfdff;}
      .pbp-teditbox{padding:10px 12px 12px;border-left:3px solid var(--c-brand,#2b8cc4);}
      .pbp-tedit .hint{font-size:11px;color:#6b7280;line-height:1.7;margin:0 0 6px;}
      .pbp-tedit .storerow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0 0;font-size:11px;color:#6b7280;}
      .pbp-tedit textarea{width:100%;min-height:84px;font:inherit;font-size:12px;line-height:1.8;border:1px solid #e5e7eb;border-radius:7px;padding:7px 9px;color:#374151;background:#fff;resize:vertical;}
      .pbp-tedit textarea:focus{outline:none;border-color:var(--c-brand,#2b8cc4);box-shadow:0 0 0 2px rgba(43,140,196,.12);}
      .pbp-tedit .airow{display:flex;gap:6px;margin-top:7px;background:#f6fbff;border:1px solid #d9ebf7;border-radius:8px;padding:6px 8px;}
      .pbp-tedit .airow .k{font-size:11px;color:#0a6b8a;font-weight:700;align-self:center;white-space:nowrap;}
      .pbp-tedit .airow input{flex:1;min-width:0;font:inherit;font-size:11.5px;border:1px solid #dbe1e8;border-radius:6px;padding:4px 8px;color:#374151;background:#fff;}
      .pbp-tedit .airow input:focus{outline:none;border-color:var(--c-brand,#2b8cc4);box-shadow:0 0 0 2px rgba(43,140,196,.12);}
      .pbp-tedit .talkmsg{font-size:11px;color:#6b7280;min-height:16px;margin-top:5px;}
      .pbp-tedit .talkmsg.ok{color:#0a8f4c;}
      .pbp-tedit .talkmsg.err{color:#dc2626;}
      .pbp-tedit .talkacts{display:flex;align-items:center;gap:6px;margin-top:6px;}
      /* 🔤 出词策略（2026-11-04）：找词按哪句，摆在排班行第四列，点「改」跟评论策略同一块展开 */
      .pbp-wrcell{vertical-align:top;}
      .pbp-wrline{display:flex;align-items:flex-start;gap:6px;padding:5px 8px;background:#f6f4ff;border:1px solid #e4defb;border-left:3px solid #b6a6f0;border-radius:6px;font-size:11.5px;line-height:1.7;color:#4c3d75;}
      .pbp-wrline .tx{flex:1;min-width:0;}
      .pbp-wrline .tx>span:first-child{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;word-break:break-all;}
      .pbp-wrsrc{font-size:9px;font-weight:700;border-radius:4px;padding:0 4px;margin-left:5px;vertical-align:1px;background:#eeeafd;color:#6d5bb8;white-space:nowrap;}
      .pbp-wrsrc.own{background:#e8f7ef;color:#0a8f4c;}
      .pbp-wrbox{margin-top:10px;padding-top:9px;border-top:1px dashed #e4defb;}
      .pbp-wrbox .h{font-size:11px;color:#6b7280;line-height:1.7;margin:0 0 6px;}
      .pbp-wrbox textarea{width:100%;box-sizing:border-box;min-height:52px;font:inherit;font-size:12px;line-height:1.8;border:1px solid #e5e7eb;border-radius:7px;padding:7px 9px;color:#374151;background:#fff;resize:vertical;}
      .pbp-wrbox textarea:focus{outline:none;border-color:#a78bfa;box-shadow:0 0 0 2px rgba(139,92,246,.12);}
      .pbp-wrbox .wrdefault{font-size:10.5px;color:#8b7cb8;background:#f6f4ff;border-radius:6px;padding:5px 8px;margin-top:6px;line-height:1.7;}
      .pbp-wrbox .wracts{display:flex;align-items:center;gap:6px;margin-top:7px;}
      .pbp-wrbox .wrmsg{font-size:11px;color:#6b7280;min-height:16px;flex:1;}
      .pbp-wrbox .wrmsg.ok{color:#0a8f4c;}
      .pbp-wrbox .wrmsg.err{color:#dc2626;}
      /* 投放平台：队列配置只有一份，这一份派给哪几个平台（2026-10-25） */
      .sx-platsel{display:flex;align-items:center;gap:6px 14px;flex-wrap:wrap;background:var(--c-brand-soft,#f2f8fd);border:1px solid var(--c-brand-line,#cfe4f5);border-radius:10px;padding:6px 12px;margin:0 0 8px;font-size:12px;color:#1f2937;}
      .sx-platsel>b{color:var(--c-brand-ink,#0a6b8a);flex:none;}
      .sx-platsel label{display:inline-flex;align-items:center;gap:4px;font-weight:600;cursor:pointer;margin:0;}
      .sx-platsel label.off{color:#9ca3af;cursor:default;font-weight:400;}
      .sx-platsel input[type=checkbox]{width:14px;height:14px;margin:0;vertical-align:middle;cursor:pointer;accent-color:var(--c-brand);}
      /* 📚 关键词表（2026-11-02）：一行一个玩法，中间摊词，右列节奏；底部折叠「全部词」 */
      .kwp-scroll{overflow-x:auto;border:1px solid var(--line,#eceef0);border-radius:10px;background:#fff;}
      .kwp-table{width:100%;min-width:620px;border-collapse:collapse;table-layout:fixed;}
      .kwp-table th{background:#f8fafc;border-bottom:1px solid var(--line,#eceef0);padding:7px 11px;text-align:left;font-size:10.5px;font-weight:700;color:#6b7280;}
      .kwp-table td{border-bottom:1px solid #eef1f5;padding:9px 11px;vertical-align:top;}
      .kwp-table tbody tr:last-child td{border-bottom:none;}
      .kwp-table tbody tr:hover td{background:#fcfdfe;}
      .kwp-table tr.kwp-flash td{animation:kwpFlash 1s ease;}
      @keyframes kwpFlash{0%{background:#ccfbf1;}100%{background:transparent;}}
      .kwp-table tr.kwp-acct td{background:#fbfcfd;}
      .kwp-acctcell{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px;color:#6b7280;line-height:1.8;}
      .kwp-acctcell b{color:#374151;}
      .kwp-pbcell{display:flex;flex-direction:column;gap:3px;}
      .kwp-pbline{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}
      .kwp-meta{font-size:10.5px;color:#9ca3af;line-height:1.7;}
      .kwp-meta b{color:#374151;}
      .kwp-icon{width:24px;height:24px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;font-size:13px;flex:none;}
      .kwp-name{font-size:12.5px;font-weight:800;color:#1f2937;white-space:nowrap;}
      .kwp-tag{font-size:10.5px;color:#9ca3af;line-height:1.55;}
      .kwp-cnt{font-size:10.5px;color:#6b7280;background:#f4f6f9;border-radius:20px;padding:1px 8px;white-space:nowrap;align-self:flex-start;}
      .kwp-cnt b{color:#374151;}
      .kwp-today{font-size:10px;font-weight:800;color:#0a8f4c;background:#e8f7ef;border:1px solid #bfe8d3;border-radius:20px;padding:1px 7px;white-space:nowrap;}
      /* 🔑 关键词格（2026-11-18）：套一层淡紫框（跟玩法图标同色系），词多摆几个；增删改进「改」弹层 */
      .kwp-brief{display:flex;flex-direction:column;gap:6px;background:#f8f5fe;border:1px solid #e8e0f9;border-radius:10px;padding:7px 9px;}
      .kwp-brieftags{display:flex;flex-wrap:wrap;gap:4px;align-items:center;}
      .kwp-brieftags .pbtag{font-size:10.5px;background:#fff;border:1px solid #e2d7f7;border-radius:5px;padding:0 7px;color:#5947a8;white-space:nowrap;line-height:1.75;}
      .kwp-brieftags .pbtag.off{opacity:.55;text-decoration:line-through;}
      .kwp-more{font-size:10.5px;font-weight:700;color:#8a78c9;}
      .kwp-briefmeta{display:flex;align-items:center;gap:6px;font-size:10.5px;color:#9a8fc0;}
      .kwp-empty{font-size:11px;color:#9ca3af;padding:2px 0 8px;}
      .kwp-empty2{font-size:11px;color:#9ca3af;}
      /* ☑ 全部词表最右那列＝给「批量删除」 */
      .kwp-batchdel{border-color:#f3c6c6;color:#b4342a;background:#fff5f5;}
      .kwp-batchdel:hover:not(:disabled){border-color:#e8a1a1;background:#feecec;}
      .kwp-batchdel:disabled{opacity:.5;cursor:default;}
      .kwp-percell{vertical-align:middle;}
      /* 🔑 关键词配置合表（2026-11-12）：六列挤在一行里，格子留白收一点，出词策略停在 3 行内 */
      .kwp-merge{min-width:860px;}
      .kwp-merge td{padding:8px 9px;}
      .kwp-merge .pbp-wrline{display:flex;align-items:flex-start;gap:5px;}
      .kwp-merge .pbp-wrline .tx>span:first-child{-webkit-line-clamp:3;}
      .kwp-merge .pbp-talkedit{flex:none;}
      .kwp-perlab{display:flex;align-items:center;gap:4px;font-size:11.5px;color:#6b7280;white-space:nowrap;}
      .kwp-allbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:8px 0 9px;}
      .kwp-allbar .note{font-size:10.5px;color:#9ca3af;}
      .kwp-alltable .kwp-sel{width:13px;height:13px;margin:0;accent-color:#dc2626;vertical-align:middle;cursor:pointer;}
      .kwp-all{border:1px solid var(--line,#eceef0);border-radius:10px;margin-top:9px;background:#fff;}
      .kwp-all>summary{list-style:none;display:flex;align-items:center;gap:8px;padding:9px 11px;cursor:pointer;font-size:12px;font-weight:800;color:#374151;user-select:none;}
      .kwp-all>summary::-webkit-details-marker{display:none;}
      .kwp-all>summary::before{content:'▸';color:#9ca3af;}
      .kwp-all[open]>summary::before{content:'▾';}
      .kwp-all>summary .s{font-weight:400;font-size:10.5px;color:#9ca3af;}
      .kwp-allbody{padding:0 11px 11px;}
      .kwp-alltable{width:100%;border-collapse:collapse;table-layout:fixed;font-size:11.5px;}
      .kwp-alltable th{background:#f8fafc;color:#6b7280;font-weight:600;font-size:10.5px;text-align:left;padding:5px 6px;border-bottom:1px solid var(--line,#eceef0);}
      .kwp-alltable td{padding:5px 6px;border-bottom:1px solid #eef1f5;vertical-align:middle;}
      .kwp-alltable tr:last-child td{border-bottom:none;}
      .kwp-alltable tr.off td{opacity:.55;}
      .kwp-alltable .c-word{display:flex;align-items:center;gap:6px;overflow:hidden;}
      .kwp-alltable .c-word input{width:14px;height:14px;margin:0;accent-color:var(--c-brand);flex:none;}
      .kwp-alltable .word{font-weight:700;color:#1f2937;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .kwp-alltable .pbtags{display:flex;flex-wrap:wrap;gap:3px;}
      .kwp-alltable .pbtag{font-size:9.5px;background:#f3f4f6;border-radius:4px;padding:0 4px;color:#4b5563;white-space:nowrap;}
      .kwp-alltable .pbtag.none{background:#fdf3e3;color:#b45309;}
      .kwp-alltable .ago{font-size:10.5px;color:#9ca3af;white-space:nowrap;}
      .sx-judge{font-size:10px;padding:2px 8px;border-radius:20px;font-weight:600;white-space:nowrap;}
      .sx-judge.green{background:#e9fcf2;color:#0a8f4c;}
      .sx-judge.blue{background:#eff6ff;color:#2563eb;}
      .sx-judge.gray{background:#f3f4f6;color:#6b7280;}
      .sx-judge.purple{background:#f5f3ff;color:#7c3aed;}
      .sx-judge.red{background:#fef2f2;color:#dc2626;}
      .sx-chip-sel{font-size:11px;padding:2px 4px;border-radius:20px;border:1px solid var(--c-brand-line);background:var(--c-brand-soft);color:var(--c-brand-ink);font-weight:600;outline:none;cursor:pointer;max-width:132px;}
      .sx-input{width:100%;box-sizing:border-box;margin-top:6px;}
      /* 💧 评论记录：原来单占一个二级页，现在收在列表底下的折叠块里 */
      .sx-logs{margin-top:16px;border-top:1px solid var(--line,#eceef0);padding-top:10px;}
      .sx-logs>summary{display:flex;align-items:center;gap:6px;list-style:none;cursor:pointer;user-select:none;padding:2px 0;font-size:12px;font-weight:700;color:#374151;}
      .sx-logs>summary::-webkit-details-marker{display:none;}
      .sx-logs>summary::before{content:'▸';color:#b9bec7;font-size:10px;}
      .sx-logs[open]>summary::before{content:'▾';}
      .sx-logs>summary:hover{color:var(--c-brand-text);}
      .sx-logs-n{font-weight:400;color:#9ca3af;font-size:11px;}
      /* 配置页三张卡（2026-10-24）：🔎 跑什么 / 🌿 日常浏览 / 🎯 推广目标·承接，点卡头展开收起 */
      .cfgcard{margin-bottom:10px;background:#fff;border:1px solid var(--line,#eceef0);border-radius:12px;box-shadow:0 1px 3px rgba(16,24,40,.05);}
      .cfgcard-h{list-style:none;display:flex;align-items:center;gap:8px;padding:10px 12px;cursor:pointer;user-select:none;flex-wrap:wrap;}
      .cfgcard-h::-webkit-details-marker{display:none;}
      .cfgcard-t{font-size:12.5px;font-weight:800;color:#1f2937;white-space:nowrap;}
      .cfgcard-s{font-size:11px;color:#6b7280;background:#f6f8fa;border:1px solid #eceef0;border-radius:20px;padding:1px 8px;white-space:nowrap;}
      .cfgcard-x{font-size:11px;color:#9ca3af;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;}
      .cfgcard-chev{margin-left:auto;color:#b9bec7;font-size:10px;transition:transform .15s;flex:none;}
      .cfgcard[open] .cfgcard-chev{transform:rotate(180deg);}
      .cfgcard-b{padding:2px 12px 12px;border-top:1px solid var(--line,#eceef0);}
      .sx-sec-h{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#1f2937;margin:14px 0 6px;padding-top:10px;border-top:1px dashed #e5e7eb;}
      .sx-sec-h.first{margin-top:0;padding-top:0;border-top:0;}
      /* 🧭 获客规划两个横签（2026-11-12）：去哪儿找 / 怎么评 */
      .plan-tabs{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 0 10px;padding:4px;background:#f6f8fa;border:1px solid var(--line,#eceef0);border-radius:10px;}
      .plan-tab{border:none;background:transparent;border-radius:8px;padding:7px 14px;font:inherit;font-size:13px;font-weight:700;color:#4b5563;cursor:pointer;display:inline-flex;align-items:center;gap:6px;}
      .plan-tab .s{font-size:10.5px;font-weight:400;color:#9ca3af;}
      .plan-tab:hover{background:#eef2f5;}
      .plan-tab.on{background:#fff;color:#0a6b8a;box-shadow:0 1px 3px rgba(16,24,40,.08);}
      .plan-tab.on .s{color:#5b7f92;}
      .plan-tabs-hint{font-size:11px;color:#9ca3af;padding:0 8px;}
      /* 📝 笔记类型表：一篇怎么跑只看这张表 */
      .nt-scroll{overflow-x:auto;border:1px solid #eef0f3;border-radius:10px;background:#fff;}
      .nt-table{width:100%;min-width:760px;border-collapse:collapse;table-layout:fixed;}
      .nt-table th{background:#f8fafc;color:#6b7280;font-size:10.5px;font-weight:700;text-align:left;padding:7px 11px;border-bottom:1px solid #eef0f3;}
      .nt-table td{padding:9px 11px;border-bottom:1px solid #eef1f5;vertical-align:top;font-size:12px;color:#374151;}
      .nt-table tbody tr:last-child td{border-bottom:none;}
      .nt-table tbody tr:hover td{background:#fcfdfe;}
      .nt-table tr.nt-veto td{background:#fbfbfc;}
      .nt-name{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12.5px;font-weight:800;color:#1f2937;}
      .nt-icon{width:24px;height:24px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;font-size:13px;background:#f4f6f9;flex:none;}
      .nt-fixed{display:inline-block;font-size:11.5px;font-weight:700;color:#6b7280;background:#f3f4f6;border-radius:6px;padding:3px 8px;}
      .nt-sel{font:inherit;font-size:11.5px;padding:3px 6px;border:1px solid #dfe5ea;border-radius:6px;background:#fff;color:#374151;cursor:pointer;max-width:100%;}
      .nt-sel:disabled{opacity:.45;cursor:default;background:#f8fafc;}
      .nt-collect{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;color:#374151;cursor:pointer;white-space:nowrap;}
      .nt-collect input{width:14px;height:14px;margin:0;accent-color:var(--c-brand,#0a6b8a);}
      .nt-collect input:disabled{cursor:default;}
      .nt-judge{font-size:11px;color:#6b7280;line-height:1.7;}
      .nt-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0 0;}
      .nt-tools .note{font-size:11px;color:#9ca3af;}
      /* 🧩 复盘补卡候选（2026-11-12）：AI 只出候选，点「加入场景表」才进表 */
      .nt-cands{margin:10px 0 0;border:1px solid #d9e6f2;background:linear-gradient(180deg,#f7fbfe 0%,#fff 62%);border-radius:10px;padding:10px 12px;}
      .nt-cands-h{font-size:12.5px;font-weight:800;color:#0f3f57;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;}
      .nt-cands-h b{color:#0a6b8a;font-variant-numeric:tabular-nums;}
      .nt-cands-h .s{font-size:11px;font-weight:400;color:#7b8a96;}
      .nt-cand{border:1px solid #e3edf5;background:#fff;border-radius:9px;padding:8px 10px;margin-top:8px;}
      .nt-cand.added{border-color:#bfe6d0;background:#f7fdf9;}
      .nt-cand.ignored{opacity:.55;}
      .nt-cand-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;font-weight:800;color:#1f2937;}
      .nt-cand-h .sp{flex:1;}
      .nt-cand-h .src{font-size:10.5px;font-weight:400;color:#8a94a0;}
      .nt-cand-tg{font-size:10px;font-weight:600;border-radius:20px;padding:0 7px;background:#eef5fb;color:#23637f;}
      .nt-cand-b{margin-top:6px;font-size:11.5px;color:#374151;line-height:1.7;}
      .nt-cand-lb{font-weight:700;color:#7b8794;margin-right:5px;}
      .nt-exchip{display:inline-block;background:#f3f7fa;border:1px solid #e4ecf3;border-radius:20px;padding:0 8px;margin:0 4px 4px 0;font-size:11px;color:#4b5563;}
      .nt-br{margin-top:5px;padding-left:8px;border-left:2px solid #dbe7f1;}
      .nt-br-h{font-size:11px;color:#5b6672;}
      .nt-br-h .who{display:inline-block;background:#eef5fb;color:#23637f;border-radius:4px;padding:0 5px;margin-right:5px;font-weight:700;}
      .nt-br-h .goal{color:#0a6b8a;margin-left:5px;}
      .nt-say{display:flex;gap:6px;margin:3px 0 0;color:#1f2937;}
      .nt-say .n{flex:none;width:14px;height:14px;border-radius:50%;background:#eaf3fa;color:#23637f;font-size:9.5px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;margin-top:2px;}
      .nt-cand-f{display:flex;align-items:center;gap:8px;font-size:10.5px;color:#8a94a0;margin-top:8px;}
      .nt-cand-f .sp{flex:1;}
      .nt-reads{border:1px solid #e6e2f5;background:linear-gradient(180deg,#faf8ff 0%,#fff 60%);border-radius:9px;padding:8px 10px;margin-bottom:10px;}
      .nt-reads-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;font-weight:800;color:#4a3f7a;}
      .nt-reads-h .s{font-size:11px;font-weight:400;color:#8a83a8;}
      .nt-reads-h .sp{flex:1;}
      .nt-read{border-top:1px dashed #e8e4f5;padding:6px 0 2px;}
      .nt-read-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11.5px;color:#374151;}
      .nt-read-h b{font-weight:700;color:#1f2937;max-width:46%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .nt-read-h .sp{flex:1;}
      .nt-read-tg{font-size:10px;font-weight:600;border-radius:20px;padding:0 7px;background:#efeafd;color:#5b43a8;}
      .nt-read-dec{font-size:10.5px;font-weight:700;border-radius:4px;padding:0 5px;}
      .nt-read-dec.ok{background:#e9f7ef;color:#0a8f4c;}
      .nt-read-dec.skip{background:#f4f4f5;color:#8a94a0;}
      .nt-read-why{font-size:10.5px;color:#8a94a0;}
      .nt-read-b{margin:4px 0 2px 6px;padding-left:8px;border-left:2px solid #e6e2f5;}
      .nt-read-cm{font-size:11px;color:#4b5563;line-height:1.7;}
      .nt-read-cm .who{color:#23637f;font-weight:700;margin-right:4px;}
      .nt-read-rest{margin-top:6px;}
      .nt-read.rest{border-top-style:solid;opacity:.85;}
      /* 问号气泡 .qhelp / 折叠块 .fdet 是全站公用样式，在 ui.css 里 */
    </style>
    <div class="sx-wrap">
      ${isCfg ? `
      <div class="sx-hint" id="sxScanNote" style="display:none;margin:0 0 8px;white-space:pre-line;color:#d97706;"></div>
      <div id="sxScanCfgPanel"></div>
      ` : `
      <div class="sx-bar">
        <span style="font-size:13px;font-weight:700;color:#1f2937;">📋 笔记列表</span>
        <select id="sxFilter" class="sx-in">
          <option value="all">全部类型</option>
          ${SCENARIO_DRAIN.map(s => `<option value="${s.scenario}">${s.icon} ${s.label}</option>`).join('')}
        </select>
        <span class="sx-count" id="sxCount"></span>
        <span style="flex:1"></span>
        <span class="sx-count" id="sxRevHint"></span>
        <button type="button" class="sx-btn" id="sxGrade" style="display:none;">AI 判一遍</button>
      </div>
      <div class="sx-hint" id="sxSrcLine" style="margin:0 0 8px;"></div>
      <div id="sxReviewTop"></div>
      <div id="sxDaily"></div>
      `}
      <div id="sxList"></div>
      ${isCfg ? '' : `
      <div id="sxReviewFoot"></div>
      <details class="sx-logs" id="sxWaterFold" style="display:none;">
        <summary>💬 评论记录 <span class="sx-logs-n" id="sxWaterN"></span></summary>
        <div id="sxWaterBody"></div>
      </details>`}
    </div>
  `;

   
  const renderScanCfg = async () => {
    const r = await chrome.runtime.sendMessage({ action: 'drainGetScanCfg' });
    

    const cfg = _drainNormalizeScanCfg((r && r.ok && r.cfg) || {});
    st.cfg = cfg;
    const panel = _sel('sxScanCfgPanel');
    if (!panel) return;
    

    document.querySelectorAll('.pbp-pop').forEach(el => el.remove());
    if (_pbPopDoc) {
      document.removeEventListener('mousedown', _pbPopDoc[0], true);
      document.removeEventListener('keydown', _pbPopDoc[1], true);
      _pbPopDoc = null;
    }
    
    _cfgSec = 'run';
    const max = await drainPoolMax();
     
    let personaText = '';
    try {
      const st = await chrome.storage.local.get('config');
      const c0 = (st && st.config) || {};
      personaText = String((c0.persona && c0.persona.text) || '').trim();
    } catch (_) {}
    const run = cfg.typeRun || DRAIN_TYPE_RUN_DEFAULT;
    let pool = cfg.keywords || [];
    const enabledN = pool.filter(e => e.on !== false).length;
    const now = Date.now();
    const todayWd = new Date(now).getDay();
     
    const orphanWords = pool.filter(e => e.on !== false && !DRAIN_PB_WORD.some(s => drainWordTypeOn(e, s)));
    const save = async (next, quiet) => {
      const merged = Object.assign({}, cfg, next);
      let r = null;
      try { r = await chrome.runtime.sendMessage({ action: 'drainSaveScanCfg', cfg: merged }); } catch (_) {}
      
      try { const qb = document.getElementById('drainPlanContent'); if (qb && typeof qb._qRender === 'function') qb._qRender(); } catch (_) {}
      
      try { if (typeof window._kwBarReload === 'function') await window._kwBarReload(); } catch (_) {}
      

      if (!r || r.ok === false) {
        const err = (r && r.error) || '服务器没回话';
         
        if (!quiet && !(r && r.demo === 'readonly-foundation')) drainToast('没存上：' + err, 'warn');
      } else if (!quiet) {
        const f = drainQueueForecast(merged, Date.now());
        const why = String(f.why || '').split('；')[0];
        const whyShort = why.length > 42 ? why.slice(0, 42) + '…' : why;
        drainToast(f.today
          ? ('✅ 已存：今天 ' + f.today + ' 次搜索（' + f.words + ' 个词） · 明天 ' + f.tomorrow + ' 次')
          : ('✅ 已存：今天不跑' + (whyShort ? ' · ' + whyShort : '') + (f.tomorrow ? ' · 明天 ' + f.tomorrow + ' 次搜索' : '')));
      }
      await renderScanCfg();
      return r;
    };
    

    if (orphanWords.length && !_drainOrphanFixTried) {
      _drainOrphanFixTried = true;
      const next = pool.map(e => Object.assign({}, e, { types: Object.assign({}, e.types) }));
      let n = 0;
      next.forEach(e => {
        if (e.on === false) return;
        if (DRAIN_PB_WORD.some(s => drainWordTypeOn(e, s))) return;
        e.types.latest = true;
        n++;
      });
      if (n) {
        const rr = await save({ keywords: next }, true);
        if (rr && rr.ok !== false) drainToast('有 ' + n + ' 个词还没挂玩法，已自动挂到「🧭 本地泛搜索」');
        return;
      }
    }
    const agoTxt = (ts) => {
      if (!ts) return '没跑过';
      const mins = Math.round((now - ts) / 60000);
      return mins < 1 ? '刚跑过' : (mins < 60 ? mins + ' 分钟前' : Math.round(mins / 60) + ' 小时前');
    };
    const srcTag = (s) => ({ ai: '<span style="color:#7c3aed;">AI</span>', topic: '<span style="color:#2563eb;">话题</span>' }[s] || '<span style="color:#9ca3af;">手填</span>');
    



    const kwpWords = (s) => pool.filter(e => drainWordTypeOn(e, s));
    const kwpSelN = (s) => pool.filter(e => _kwSel.has(s + '|' + e.k)).length;
     
    const kwpBrief = (s) => {
      const ws = kwpWords(s);
      const offN = ws.filter(e => e.on === false).length;
      if (!ws.length) {
        return `<div class="kwp-brief"><span class="kwp-empty2">还没配词</span>
          <div class="kwp-briefmeta"><span></span><button type="button" class="pbp-talkedit" data-kwedit="${s}" title="点开加词、找词、移出这一行的词">改</button></div></div>`;
      }
       
      const head = ws.slice().sort((a, b) => (a.on === false ? 1 : 0) - (b.on === false ? 1 : 0)).slice(0, 12);
      return `<div class="kwp-brief">
        <div class="kwp-brieftags">${head.map(e => `<span class="pbtag${e.on === false ? ' off' : ''}" title="${escAttr(e.on === false ? e.k + '（停用）' : e.k)}">${escHtml(e.k)}</span>`).join('')}${ws.length > head.length ? `<span class="kwp-more">+${ws.length - head.length}</span>` : ''}</div>
        <div class="kwp-briefmeta"><span>共 ${ws.length} 个${offN ? ' · ' + offN + ' 停用' : ''}</span><span style="flex:1;"></span><button type="button" class="pbp-talkedit" data-kwedit="${s}" title="点开加词、找词、移出这一行的词">改</button></div>
      </div>`;
    };
    const kwpHighvRow = () => {
      const acctN = pbAcctN('highv');
      const p = drainPbPlan(cfg, 'highv');
      const cadOff = !!(run.highv && run.highv.mode === 'off');
      return `<tr id="row-highv" class="kwp-acct">
        <td>
          <div class="kwp-pbcell">
            <div class="kwp-pbline">
              <span class="kwp-icon" style="${DRAIN_PB_ICON_STYLE.highv}">👑</span>
              <span class="kwp-name">大V</span>
            </div>
            <div class="kwp-tag">借主页流量 · 评论区补充</div>
            <span class="kwp-cnt">不出词</span>
          </div>
        </td>
        <td>${pbChipHtml('highv', 'days', cadOff ? '已停用 · 点恢复' : pbDayLabel(p.days), {
          warn: cadOff,
          tip: cadOff ? '老设置里这个玩法被定成「不跑」，点一下恢复默认节奏' : '点开选周几跑：一天可多选，也能一次套「每天 / 工作日 / 周末」',
        })}</td>
        <td class="kwp-meta">—</td>
        <td colspan="2">
          <div class="kwp-acctcell">
            <span>不出词：按排班看主页最新（<b>${acctN}</b> 个号），在笔记下面留一句「赞同＋本行视角补充」，评论区里回追问的人。</span>
            <button type="button" class="btn btn-sm" data-kwacct="1" title="看现在盯了哪些账号：启停、借势还是蹲人、多久进一次主页">看盯的账号</button>
          </div>
        </td>
      </tr>`;
    };
    const kwpAllWords = () => {
      const selN = pool.filter(e => _poolSel.has(e.k)).length;
      const rows = pool.map(e => {
        const tags = DRAIN_PB_WORD_VISIBLE.filter(s => drainWordTypeOn(e, s)).map(s => `<span class="pbtag">${drainScenarioDef(s).icon}${escHtml(drainScenarioDef(s).label)}</span>`);
        const last = Math.max(0, ...DRAIN_TYPE_META.map(m => drainPassState(e, m.scenario, cfg, now).lastAt));
        return `<tr${e.on === false ? ' class="off"' : ''}>
          <td>
            <label class="c-word">
              <input type="checkbox" data-poolon="${escAttr(e.k)}"${e.on !== false ? ' checked' : ''} title="${escAttr(e.on !== false ? '停用：不参与搜索，词还留在池里' : '启用这个词')}">
              <span class="word" title="${escAttr(e.k)}">${escHtml(e.k)}</span>
              ${srcTag(e.src)}
            </label>
          </td>
          <td><span class="pbtags">${tags.length ? tags.join('') : '<span class="pbtag none">未挂玩法</span>'}</span></td>
          <td class="ago">${agoTxt(last)}</td>
          <td style="text-align:center;"><input type="checkbox" class="kwp-sel" data-poolsel="${escAttr(e.k)}"${_poolSel.has(e.k) ? ' checked' : ''} title="勾上＝待批量删除"></td>
        </tr>`;
      }).join('');
      return `<details class="kwp-all"${_poolSel.size ? ' open' : ''}>
        <summary>📋 全部词 <span class="s">${pool.length} 个 · 只管停用 / 删除 / 看上次跑</span></summary>
        <div class="kwp-allbody">
          <div class="kwp-allbar">
            <button type="button" class="btn btn-sm kwp-batchdel" id="sxPoolBatchDel"${selN ? '' : ' disabled'} title="把右边勾上的词从词池彻底删掉（所有玩法里都没了，找不回来）">🗑 批量删除${selN ? '（' + selN + '）' : ''}</button>
            <span class="note">第一个框＝停用／启用（词还在）；最右边那个框＝勾给批量删除（真删）。</span>
            <span style="flex:1;"></span>
            <button type="button" class="btn btn-sm" id="sxPoolSelAll"${pool.length ? '' : ' disabled'} title="一次勾上全部 ${pool.length} 个词">全选</button>
          </div>
          <table class="kwp-alltable">
            <thead><tr><th style="width:45%;">关键词</th><th>挂了哪些玩法</th><th style="width:92px;">上次跑</th><th style="width:40px;">勾删</th></tr></thead>
            <tbody>${rows || `<tr><td colspan="4" class="kwp-empty" style="padding:18px 6px;">词池是空的：上面任意一行加词（回车），或点右边「✨ 找词 / 🏷 话题」从候选里勾。</td></tr>`}</tbody>
          </table>
        </div>
      </details>`;
    };
    const platOn = drainPlatsNorm(cfg.plats);
    const mpOn = drainMultiPlatOn();
    const platBarHtml = `
      <div class="sx-platsel" style="margin:0 0 9px;">
        <b>投放平台</b>
        ${DRAIN_PLATS.map(id => (id === 'dy' && !mpOn)
          ? `<label class="off" title="抖音获客要「全平台版（699）」才开——前三档只跑小红书"><input type="checkbox" disabled>${DRAIN_PLAT_LABEL[id]}</label>`
          : `<label title="${escAttr('这份队列派给' + DRAIN_PLAT_LABEL[id] + (id === 'dy' ? '（这轮只跑「综合」）' : ''))}"><input type="checkbox" data-cfgplat="${id}" ${platOn[id] ? 'checked' : ''}>${DRAIN_PLAT_LABEL[id]}</label>`).join('')}
        <span style="flex:1;"></span>
        <button type="button" class="btn btn-sm" data-kwacct="1" title="看现在盯了哪些大 B 账号：启停、借势还是蹲人、多久进一次主页">👤 盯的账号</button>
        <button type="button" class="btn btn-sm" id="sxKwDaily" title="日常浏览：开关 / 一轮怎么刷 / 顺手互动 / 每天自动开跑">🌿 日常浏览</button>
      </div>`;
     
    const WK_SHORT = ['日', '一', '二', '三', '四', '五', '六'];
    const pbAcctN = (s) => (cfg.accounts || []).filter(a => a && a.on !== false && drainScenarioId(a.scenario) === s).length;
     
    const wrTxHtml = (s, custom) => {
      const full = String(custom || '').trim() || drainAiKeywordRule(s, cfg.city, '', cfg);
      return `<span class="tx" title="${escAttr(full)}"><span>${escHtml(full)}</span>${custom ? '<span class="pbp-wrsrc own">自己写的</span>' : '<span class="pbp-wrsrc">内置</span>'}</span>`;
    };
     
    const pbDayLabel = (days) => {
      const d = (days || []).slice().sort((a, b) => a - b);
      if (!d.length) return '这周不跑';
      if (d.length === 7) return '每天';
      if (d.length === 5 && [1, 2, 3, 4, 5].every(x => d.indexOf(x) >= 0)) return '工作日';
      if (d.length === 2 && d.indexOf(0) >= 0 && d.indexOf(6) >= 0) return '周末';
      return d.map(x => WK_SHORT[x]).join('、');
    };
    const pbChipHtml = (s, kind, label, o) => {
      o = o || {};
      return `<button type="button" class="pbp-chip${o.dim ? ' seloff' : ''}${o.warn ? ' warn' : ''}" data-pbpop="${s}|${kind}" title="${escAttr(o.tip || '')}"><span class="cv">${escHtml(label)}</span></button>`;
    };
    


    const pbRow = (s) => {
      const def = drainScenarioDef(s);
      const p = drainPbPlan(cfg, s);
      const running = drainPbOnDay(cfg, s, now);
      const rivalN = (s === 'local') ? (cfg.accounts || []).filter(a => a && a.on !== false && drainScenarioId(a.scenario) === 'rival').length : 0;
      

      const wrBuiltin = drainAiKeywordRule(s, cfg.city, '', cfg);
      const wrOwn = p.wordRule;
      const cadOff = !!(run[s] && run[s].mode === 'off');
      return `<tr id="row-${s}" data-pb="${s}">
        <td>
          <div class="kwp-pbcell">
            <div class="kwp-pbline">
              <span class="kwp-icon" style="${DRAIN_PB_ICON_STYLE[s] || ''}">${def.icon}</span>
              <span class="kwp-name">${escHtml(def.label)}</span>
              ${running ? '<span class="kwp-today">今天跑</span>' : ''}
            </div>
            <div class="kwp-tag">${escHtml(drainPbCopy(cfg, s, 'tag') || drainScenarioTag(s) || '')}</div>
            ${rivalN ? `<div class="kwp-meta">👤 还盯着 <b>${rivalN}</b> 个竞对主页：只收人，不评论</div>` : ''}
          </div>
        </td>
        <td>${pbChipHtml(s, 'days', cadOff ? '已停用 · 点恢复' : pbDayLabel(p.days), {
          warn: cadOff,
          tip: cadOff ? '老设置里这个玩法被定成「不跑」，点一下恢复默认节奏' : '点开选周几跑：一天可多选，也能一次套「每天 / 工作日 / 周末」',
        })}</td>
        <td class="kwp-percell">
          <label class="kwp-perlab" title="每天挑几个：这个玩法每个排上的日子从词池里轮着挑几个词"><input class="pbp-per" type="number" min="1" max="20" value="${p.perDay}" data-pbper="${s}"> 个</label>
        </td>
        <td>
          ${kwpBrief(s)}
        </td>
        <td class="pbp-wrcell">
          <div class="pbp-wrline">
            <span data-wrbox="${s}">${wrTxHtml(s, wrOwn)}</span>
            <button type="button" class="pbp-talkedit" data-wredit="${s}" title="点开写这一行的出词策略（点「✨ 找词」时 AI 按这句找）">改</button>
          </div>
        </td>
      </tr>`;
    };
    const cardBox = 'background:#fff;border:1px solid var(--line,#eceef0);border-radius:12px;padding:10px 12px;box-shadow:0 1px 3px rgba(16,24,40,.05);';
    

    

    const ntTypes = drainNoteTypesFor(cfg);
    const ntSel = (id, kind, cur, dis) => {
      const map = kind === 'act' ? DRAIN_NOTE_ACT : DRAIN_PB_STORE;
      const keys = Object.keys(map).filter(k => kind !== 'act' || k !== 'people');
      return `<select class="nt-sel" data-nt="${id}|${kind}" title="${escAttr(kind === 'act' ? '这一类帖子里做几件事' : '评论里能提自己到哪一步')}"${dis ? ' disabled' : ''}>`
        + keys.map(k => `<option value="${k}"${k === cur ? ' selected' : ''}>${escHtml(map[k])}</option>`).join('')
        + '</select>';
    };
    const ntRow = (id) => {
      const d = DRAIN_NOTE_TYPE_DEF[id];
      const t0 = ntTypes[id];
      const veto = !!d.veto;
      const locked = veto || !!d.fixed;
      const rate = t0.mode === 'rate';
      return `<tr${veto ? ' class="nt-veto"' : ''}>
        <td><div class="nt-name"><span class="nt-icon">${d.icon}</span><span>${escHtml(d.name)}</span></div></td>
        <td>${locked
          ? '<span class="nt-fixed">' + escHtml(DRAIN_NOTE_MODE[t0.mode]) + '</span>'
          : ntSel(id, 'act', t0.act, false)}</td>
        <td>${ntSel(id, 'store', t0.store, !rate)}</td>
        <td><label class="nt-collect" title="${escAttr(t0.mode === 'block' ? '这一类一条都不碰，也不收人' : '这一类帖子里露出需求的人，进不进获客清单')}"><input type="checkbox" data-ntcollect="${id}"${t0.collect ? ' checked' : ''}${(t0.mode === 'block' || d.fixed) ? ' disabled' : ''}>${t0.mode === 'block' ? '不收' : '收进清单'}</label></td>
        <td class="nt-judge">${escHtml(d.judge)}</td>
      </tr>`;
    };
     
    const ntReadsHtml = (() => {
      if (!_ntCands || _ntCands.busy || _ntCands.err) return '';
      const stats = _ntCands.stats || {};
      const read = Array.isArray(stats.read) ? stats.read : [];
      const rest = Array.isArray(stats.rest) ? stats.rest : [];
      if (!read.length && !rest.length) return '';
      const sentN = read.reduce((n, x) => n + (x.comments || []).length, 0);
      const head = '<div class="nt-reads-h">📖 这次读了什么' +
        '<span class="s">' + read.length + ' 篇笔记带进 ' + sentN + ' 条原话' +
        (rest.length ? '，另有 ' + rest.length + ' 篇打开过没带进' : '') + '</span>' +
        '<span class="sp"></span>' +
        '<button type="button" class="btn btn-sm" data-ntrfold="1">' + (_ntReadFold ? '展开' : '收起') + '</button></div>';
      if (_ntReadFold) return '<div class="nt-reads">' + head + '</div>';
      const noteRows = read.map((x, i) => {
        const open = !!_ntReadOpen[i];
        const dec = x.decide || '';
        const isSkip = /不评|跳过|不碰|不参与/.test(dec);
        const why = x.reason ? '<span class="nt-read-why">' + escHtml(x.reason) + '</span>' : '';
        const cmN = (x.comments || []).length;
        const h = '<div class="nt-read-h">' +
          (x.typeName ? '<span class="nt-read-tg">' + escHtml(x.typeName) + '</span>' : '') +
          '<b title="' + escAttr(x.title || '') + '">' + escHtml(x.title || '（无标题）') + '</b>' +
          (dec ? '<span class="nt-read-dec' + (isSkip ? ' skip' : ' ok') + '">' + escHtml(dec) + '</span>' : '') + why +
          '<span class="sp"></span>' +
          '<button type="button" class="btn btn-sm" data-ntrnote="' + i + '">带进 ' + cmN + ' 条' +
          (x.dropped ? '（' + x.dropped + ' 条没用上）' : '') + (open ? ' ▴' : ' ▾') + '</button></div>';
        const body = open
          ? '<div class="nt-read-b">' + (x.comments || []).map(c =>
              '<div class="nt-read-cm">' + (c.a ? '<span class="who">@' + escHtml(c.a) + '</span>' : '') + escHtml(c.t) + '</div>'
            ).join('') + '</div>'
          : '';
        return '<div class="nt-read">' + h + body + '</div>';
      }).join('');
      const restHtml = rest.length ? (() => {
        const btn = '<div class="nt-read-rest"><button type="button" class="btn btn-sm" data-ntrall="1">另有 ' + rest.length + ' 篇打开过没带进' + (_ntReadRest ? ' ▴' : ' ▾') + '</button></div>';
        if (!_ntReadRest) return btn;
        const rows = rest.map(x => {
          let whyNot = '';
          if (x.readErr) whyNot = x.readErr;
          else if (!x.readN) whyNot = '评论区没读到';
          else whyNot = '读到 ' + x.readN + ' 条，没有能带进的原话';
          return '<div class="nt-read rest"><div class="nt-read-h">' +
            (x.typeName ? '<span class="nt-read-tg">' + escHtml(x.typeName) + '</span>' : '') +
            '<b title="' + escAttr(x.title || '') + '">' + escHtml(x.title || '（无标题）') + '</b>' +
            (x.decide ? '<span class="nt-read-dec skip">' + escHtml(x.decide) + '</span>' : '') +
            (x.reason ? '<span class="nt-read-why">' + escHtml(x.reason) + '</span>' : '') +
            '<span class="sp"></span><span class="nt-read-why">' + escHtml(whyNot) + '</span></div></div>';
        }).join('');
        return btn + rows;
      })() : '';
      return '<div class="nt-reads">' + head + noteRows + restHtml + '</div>';
    })();
    const ntCandsHtml = (() => {
      if (!_ntCands) return '';
      if (_ntCands.busy) return '<div class="nt-cands"><div class="nt-cands-h">🤖 正在读最近 3 天打开过的笔记、归场景… <span class="s">大约 10~60 秒；笔记越多越慢</span></div></div>';
      if (_ntCands.err) {
        return '<div class="nt-cands"><div class="nt-cands-h" style="color:#b91c1c;">没归成：' + escHtml(_ntCands.err) + '</div>' +
          '<div class="nt-cand-f"><span>再点一次「🤖 让 AI 补卡」重试。</span><span class="sp"></span></div></div>';
      }
      const stats = _ntCands.stats || {};
      const list = _ntCands.cards || [];
      const fromSnaps = stats.src !== 'log';
      if (!list.length) {
        const head = !fromSnaps
          ? '🤖 读了最近 3 天的复盘日志：' + (stats.missed || 0) + ' 条没归上卡'
          : stats.notes
            ? '🤖 读了最近 3 天打开过的 ' + (stats.notes || 0) + ' 篇笔记、' + (stats.comments || 0) + ' 条评论'
            : '🤖 最近 3 天没有打开过的笔记';
        return '<div class="nt-cands">' + ntReadsHtml + '<div class="nt-cands-h">' + head + ' ' +
          '<span class="s">' + escHtml(_ntCands.tip || '没归出新场景：原话还不够 2 条，或者跟现有卡重复了') + '</span></div></div>';
      }
      const left = list.filter(x => x.state === 'new').length;
      const items = list.map((x, i) => {
        const c = x.card || {};
        const added = x.state === 'added';
        const ignored = x.state === 'ignored';
        const tags = (c.types || []).map(t => '<span class="nt-cand-tg">' + escHtml((DRAIN_NOTE_TYPE_DEF[t] && DRAIN_NOTE_TYPE_DEF[t].name) || t) + '</span>').join('') || '<span class="nt-cand-tg">通用</span>';
        const head = '<div class="nt-cand-h"><b>场景 ' + (i + 1) + ' · ' + escHtml(c.name || '') + '</b>' + tags +
          '<span class="src">来自 ' + (x.srcN || (c.ex || []).length) + ' 条评论</span><span class="sp"></span>' +
          (added ? '<span style="font-size:11px;color:#0a8f4c;font-weight:700;">✅ 已加入场景表</span>'
            : ignored ? '<span style="font-size:11px;color:#9ca3af;">已忽略</span>'
              : '<button type="button" class="btn btn-sm" data-ntcig="' + i + '">忽略</button>' +
                '<button type="button" class="btn btn-sm" data-ntcadd="' + i + '" style="background:var(--c-brand,#0a6b8a);border-color:var(--c-brand,#0a6b8a);color:#fff;">加入场景表</button>') +
          '</div>';
        if (added || ignored) return '<div class="nt-cand' + (added ? ' added' : ' ignored') + '">' + head + '</div>';
        const body = '<div class="nt-cand-b">' +
          '<div><span class="nt-cand-lb">真实例子</span>' + (c.ex || []).map(e => '<span class="nt-exchip">' + escHtml(e) + '</span>').join('') + '</div>' +
          (c.branches || []).map(b => '<div class="nt-br"><div class="nt-br-h"><span class="who">对方：' + escHtml(b.who || '不限') + '</span>' +
            escHtml(b.cond || '') + (b.goal ? '<span class="goal">→ ' + escHtml(b.goal) + '</span>' : '') + '</div>' +
            (b.say || []).map((s, si) => '<div class="nt-say"><span class="n">' + (si + 1) + '</span><span>' + escHtml(s.text) +
              ' <span style="color:#9ca3af;">（' + escHtml(s.angle) + '）</span></span></div>').join('') + '</div>').join('') +
          (c.forbid ? '<div style="margin-top:5px;"><span class="nt-cand-lb">不能说</span>' + escHtml(c.forbid) + '</div>' : '') +
          '</div>';
        return '<div class="nt-cand">' + head + body + '</div>';
      }).join('');
      return '<div class="nt-cands">' + ntReadsHtml + '<div class="nt-cands-h">' + (fromSnaps
          ? '🤖 读了最近 3 天打开过的 <b>' + (stats.notes || 0) + '</b> 篇笔记、<b>' + (stats.comments || 0) + '</b> 条评论，归出 <b>' + list.length + '</b> 个场景'
          : '🤖 读了最近 3 天的复盘日志：<b>' + (stats.missed || 0) + '</b> 条没归上卡，归出 <b>' + list.length + '</b> 个场景') +
        '<span class="s">（同一个场景至少 2 条才出卡；跟现有卡重复的不出）</span></div>' + items +
        '<div class="nt-cand-f"><span>加入后进下面「评论场景表」，改完立刻生效。</span><span class="sp"></span>' +
        (left ? '<button type="button" class="btn btn-sm" data-ntcall="1">剩下 ' + left + ' 张全部加入</button>' : '') + '</div></div>';
    })();
    const ntHtml = `
      <div class="cfgcard" style="margin-bottom:10px;">
        <div class="cfgcard-h" style="cursor:default;">
          <span class="cfgcard-t">📝 笔记类型表</span>
          <span class="cfgcard-s">7 类</span>
          <span class="cfgcard-x">一篇怎么跑只看这张表：评不评 / 评论动作 / 提店到哪一步 / 收不收人</span>
        </div>
        <div class="cfgcard-b">
          <div class="sx-hint" style="margin:-2px 0 8px;line-height:1.8;">AI 先判这一篇是哪种帖（可以同时中几类），再照这张表跑。同时中几类时：<b>评论动作跟主类型</b>，<b>提店取最严的一档</b>（不提 &lt; 只提身份 &lt; 讲案例 &lt; 可报店名）。同城本业固定「不评 · 只收人」；广告 / 悲伤是安全兜底，不给改。</div>
          <div class="nt-scroll">
            <table class="nt-table">
              <colgroup><col style="width:132px;"><col style="width:150px;"><col style="width:148px;"><col style="width:104px;"><col></colgroup>
              <thead><tr><th>笔记类型</th><th>怎么评</th><th>提店到哪一步</th><th>收不收人</th><th>怎么认（AI 照这句判）</th></tr></thead>
              <tbody>${DRAIN_NOTE_TYPE_ORDER.map(ntRow).join('')}</tbody>
            </table>
          </div>
          <div class="nt-tools">
            <button type="button" class="btn btn-sm" data-ntprompt="1" title="看判帖这一步现在拼给 AI 的提示词（含这张表）">👁 看提示词</button>
          </div>
        </div>
      </div>`;
    const cfgTabHtml = `
      <div class="plan-tabs">
        <button type="button" class="plan-tab${_cfgPlanTab === 'find' ? ' on' : ''}" data-cfgplan="find">🔑 关键词配置</button>
        <button type="button" class="plan-tab${_cfgPlanTab === 'rate' ? ' on' : ''}" data-cfgplan="rate">📝 笔记类型</button>
        <button type="button" class="plan-tab${_cfgPlanTab === 'cards' ? ' on' : ''}" data-cfgplan="cards">🧩 评论场景表</button>
        <button type="button" class="plan-tab${_cfgPlanTab === 'gear' ? ' on' : ''}" data-cfgplan="gear">🕒 设置</button>
        <span style="flex:1;"></span>
        <button type="button" class="plan-tab" id="planPackBtn" title="按人设重新生成评论场景表、角色词、写稿禁忌、获客关键词；只出候选，点了采用才写进这个号">🧩 按人设配一轮</button>
      </div>`;
    

    const gearHtml = `
      <div class="cfgcard" style="margin-bottom:10px;">
        <div class="cfgcard-h" style="cursor:default;">
          <span class="cfgcard-t">🕒 跑活节奏 · 拟人化</span>
          <span class="cfgcard-s">挡位 · 各环节停留 · 灌水频率 · 互动</span>
          <span class="cfgcard-x">挡位 2「标准拟人」是推荐默认；点哪档就是哪档，立刻生效</span>
        </div>
        <div class="cfgcard-b" style="padding:0;">
          <iframe id="planGearFrame" title="跑活节奏与拟人化" style="display:block;width:100%;height:76vh;min-height:520px;border:0;border-radius:0 0 10px 10px;background:#fff;"></iframe>
        </div>
      </div>`;
    

    const kwHtml = `
      <div class="kwhead" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 9px;padding-bottom:9px;border-bottom:1px solid var(--line,#eceef0);">
        <span class="sx-count" style="background:#f6f8fa;border:1px solid #eceef0;border-radius:20px;padding:1px 8px;">${pool.length} 个词 · 启用 ${enabledN} · ${DRAIN_PB_WORD_VISIBLE.length} 个玩法</span>
        <span class="qhelp" tabindex="0" data-tip="一张表：一行一个玩法。周几跑＝哪几天排这个玩法；每天挑几个＝每个排上的日子从这行的词里轮着挑几个；词只有一份，一个词可以同时挂在几行里。要一次清掉几个词：先勾词前面的框，再点这一行「🗑 批量移出」（词还在池里，挂着的别的玩法照跑）。停用 / 彻底删除 / 看上次跑，在最底下「📋 全部词」里。">?</span>
        <span style="flex:1;"></span>
      </div>
      ${platBarHtml}
      <div class="kwp-scroll">
        <table class="kwp-table kwp-merge">
          <colgroup><col style="width:176px;"><col style="width:92px;"><col style="width:82px;"><col><col></colgroup>
          <thead><tr><th>玩法</th><th>周几跑</th><th>每天挑几个</th><th>关键词</th><th>出词策略（找词按这句）</th></tr></thead>
          <tbody>
            ${kwpHighvRow()}
            ${DRAIN_PB_WORD_VISIBLE.map(pbRow).join('')}
          </tbody>
        </table>
      </div>
      ${kwpAllWords()}
    `;
    

    try {
      if (!window.DrainCards) {
        await new Promise((res) => {
          const s = document.createElement('script');
          s.src = 'lib/comment-cards.js';
          s.onload = () => res(true);
          s.onerror = () => res(false);
          document.head.appendChild(s);
        });
      }
    } catch (_) {}
    

    const ccBoardHtml = `${CCB_CSS}
      <div class="cfgcard" style="margin-bottom:10px;">
        <div class="cfgcard-h" style="cursor:default;">
          <span class="cfgcard-t">🧩 评论场景表</span>
          <span class="cfgcard-s" id="ccbStat">正在读表…</span>
          <span class="cfgcard-x">遇到什么话、分几种情况、每种情况怎么说；卡按号分开存，这个号的卡不会跑到别的号去；改完立刻生效</span>
        </div>
        <div class="cfgcard-b">
          <div class="ccb-tools">
            <input class="ccb-q" id="ccbQ" placeholder="搜场景 / 评论例子 / 情况 / 现成说法 / 不许说">
            <button type="button" class="btn btn-sm" id="ccbDraft" title="AI 按你写的想法或几条真评论，起草一张卡；点「收下」才进表">✨ AI 起草一张卡</button>
            <button type="button" class="btn btn-sm" data-ntcard="1"${_ntCands && _ntCands.busy ? ' disabled' : ''} title="读最近 3 天打开过的笔记里读到的评论原话，AI 归出 2~3 张候选卡；点「加入场景表」才进表，不点就当没看见">🤖 让 AI 补卡</button>
            <button type="button" class="btn btn-sm" id="ccbNew">＋ 新建场景卡</button>
            <span style="flex:1;"></span>
            <button type="button" class="btn btn-sm" id="ccbClear" title="把这个号存的卡全清掉（只动这个号，别号的卡不受影响）；清完评论不按卡说，可点「🧩 按人设配一轮」重新出候选">🗑 清空这个号的卡</button>
          </div>
          ${ntCandsHtml}
          <div id="ccbList" class="ccb-list"><div class="ccb-empty">正在读表…</div></div>
        </div>
      </div>
      <div class="modal-mask" id="ccbEditMask"><div class="modal-box ccb-ed">
        <div class="ccb-ed-h"><h3 id="ccbEdTitle">改这张卡</h3><button type="button" class="ccb-ed-x" id="ccbEdX" title="关掉">✕</button></div>
        <div class="ccb-ed-b">
          <div class="ccb-ed-sec">
            <div class="ccb-ed-sech"><span>基本信息</span><span class="s">场景名一句话说清</span></div>
            <div class="ccb-ed-grid2">
              <div class="profile-field"><label>场景名</label><input id="ccbEdName" placeholder="例：孩子上课坐不住，十分钟就要起来走"></div>
              <div class="profile-field"><label>什么时候用</label><input id="ccbEdWhen" placeholder="例：家长说孩子坐不住、老师说不专心"></div>
            </div>
          </div>
          <div class="ccb-ed-sec">
            <div class="ccb-ed-sech"><span>分几种情况</span><span class="s">先认「对方是谁」，再决定说什么</span><span style="flex:1;"></span><button type="button" class="btn btn-sm" id="ccbEdAddBranch">＋ 加一种情况</button></div>
            <div id="ccbEdBranches"></div>
          </div>
          <div class="ccb-ed-sec">
            <div class="ccb-ed-sech"><span>这个场景不能说</span><span class="s">写死的红线，AI 会守住</span></div>
            <div class="profile-field" style="margin-bottom:0;"><input id="ccbEdForbid" placeholder="例：不说多动症，不承诺坐得住"></div>
          </div>
        </div>
        <div class="ccb-ed-f"><button type="button" id="ccbEdClose">取消</button><button type="button" class="primary" id="ccbEdSave">存下</button></div>
      </div></div>
      <div class="modal-mask" id="ccbDraftMask"><div class="modal-box" style="max-width:720px;max-height:86vh;overflow:auto;">
        <h3>✨ AI 起草一张卡</h3>
        <div class="profile-field"><label>想补什么场景（一句话）</label><input id="ccbDrIdea" placeholder="例：家长说孩子写作业坐不住，问要不要报体能"></div>
        <div class="profile-field"><label>真评论原话（一行一条，可留空）</label><textarea id="ccbDrComments" style="min-height:80px;"></textarea></div>
        <div style="display:flex;align-items:center;gap:8px;margin:6px 0;">
          <button type="button" class="btn btn-sm" id="ccbDrGo">开始起草</button>
          <span id="ccbDrState" style="font-size:11.5px;color:#6b7280;"></span>
        </div>
        <div id="ccbDrPreview"></div>
        <div class="modal-footer"><button type="button" id="ccbDrClose">关闭</button><button type="button" id="ccbDrAccept" disabled style="background:#0a6b8a;border-color:#0a6b8a;color:#fff;">收下，进表</button></div>
      </div></div>`;
    

    panel.innerHTML = `
      ${cfgTabHtml}
      ${_cfgPlanTab === 'rate'
        ? ntHtml
        : (_cfgPlanTab === 'cards'
          ? ccBoardHtml
          : (_cfgPlanTab === 'gear'
            ? gearHtml
            : `<div style="${cardBox}">${kwHtml}</div>`))}
    `;
    if (_cfgPlanTab === 'cards') { try { await ccbInit(panel); } catch (_) {} }
    if (_cfgPlanTab === 'gear') {
      try {
        if (typeof _embedSettingsFrame === 'function') _embedSettingsFrame('planGearFrame', 'delays');
        else { const gf = panel.querySelector('#planGearFrame'); if (gf) gf.setAttribute('src', 'settings.html?embed=1#delays'); }
      } catch (_) {}
    }
    
    try { const sw = document.getElementById('qStratWrap'); if (sw) sw.style.display = 'none'; } catch (_) {}
    sxFitMergeRowsSoon();

    

    const pbSave = async (s, patch, msg) => {
      const nextPb = Object.assign({}, cfg.pbPlan || {});
      nextPb[s] = drainPbPlanNorm(Object.assign({}, drainPbPlan(cfg, s), patch), s);
      const r = await save({ pbPlan: nextPb }, true);
      if (!r || r.ok === false) {
        drainToast('没存上：' + ((r && r.error) || '服务器没回话'), 'warn');
        return false;
      }
      cfg.pbPlan = nextPb;
      if (msg) drainToast(msg);
      return true;
    };
     
    let _pbPopEl = null;
    const pbClosePop = () => {
       
      document.querySelectorAll('.pbp-pop').forEach(el => el.remove());
      _pbPopEl = null;
      _kwPopFor = '';
      document.removeEventListener('mousedown', pbPopOutside, true);
      document.removeEventListener('keydown', pbPopKey, true);
      if (_pbPopDoc && _pbPopDoc[0] === pbPopOutside) _pbPopDoc = null;
    };
    function pbPopOutside(ev) {
      if (!_pbPopEl) return;
      if (_pbPopEl.contains(ev.target)) return;
      if (ev.target && ev.target.closest && ev.target.closest('[data-pbpop],[data-wredit],[data-kwedit]')) return;
      pbClosePop();
    }
    function pbPopKey(ev) { if (ev.key === 'Escape') pbClosePop(); }
    const pbPopOpen = (anchor, s, kind) => {
      pbClosePop();
      const def = drainScenarioDef(s);
      const p = drainPbPlan(cfg, s);
      const people = p.mode === 'people';
      const TITLE = {
        days: '周几跑（可多选）',
        mode: drainScenarioId(s) === 'top' ? '评论动作：TOP 一定先评主笔记（不适合的帖仍跳过）' : '评论动作：这篇笔记做几件事',
        who: '捞谁 · 为了什么（这个玩法找什么样的人、为了什么）',
        guide: '引导：想让对方下一步做什么',
        store: '提店：能提自己到哪一步', entry: '进场：这条评论怎么开口',
        collect: '收不收人',
      };
      const OPT = { mode: drainPbModeOptions(s), guide: DRAIN_PB_GUIDE, store: DRAIN_PB_STORE, entry: DRAIN_PB_ENTRY };
      let body = '';
      if (kind === 'days') {
        const cur = p.days.slice();
        body = `<div class="pbp-popdays">${DRAIN_WEEK_ORDER.map(d => `<button type="button" class="pbp-popday${cur.indexOf(d) >= 0 ? ' on' : ''}" data-popday="${d}">${WK_SHORT[d]}</button>`).join('')}</div>
          <div class="pbp-popquick"><button type="button" data-popset="12345">工作日</button><button type="button" data-popset="06">周末</button><button type="button" data-popset="all">每天</button><button type="button" data-popset="none">清空</button></div>
          <div class="pbp-popfoot"><span class="pbp-popmsg">改完点「存下」</span><button type="button" class="btn btn-sm btn-primary" data-popok="1">存下</button></div>`;
      } else if (kind === 'who') {
        body = `<div class="pbp-popwho"><textarea data-popwho rows="5" maxlength="400" placeholder="${escAttr(DRAIN_PB_WHO_DEFAULT[drainScenarioId(s)] || '写：这个玩法在什么样的人 / 评论里找机会，为了什么')}">${escHtml(p.who || '')}</textarea>
          <div class="pbp-popfoot"><span class="pbp-popmsg">留空＝用内置那句</span><button type="button" class="btn btn-sm btn-primary" data-popwhook="1">存下</button></div></div>`;
      } else if (kind === 'collect') {
        body = `<div class="pbp-popopts"><button type="button" class="pbp-popopt${p.collect !== false ? ' on' : ''}" data-popval="1">收进清单</button><button type="button" class="pbp-popopt${p.collect === false ? ' on' : ''}" data-popval="0">不收，只评</button></div>`;
      } else {
        const map = OPT[kind] || {};
        body = `<div class="pbp-popopts">${Object.keys(map).map(k => `<button type="button" class="pbp-popopt${p[kind] === k ? ' on' : ''}" data-popval="${k}" title="${escAttr(map[k])}">${escHtml(map[k])}</button>`).join('')}</div>`;
      }
      const el = document.createElement('div');
      el.className = 'pbp-pop';
      el.innerHTML = `<div class="pbp-pop-h">${escHtml(def.icon + ' ' + def.label + ' · ' + (TITLE[kind] || ''))}</div>${body}`;
      document.body.appendChild(el);
      _pbPopEl = el;
      const r = anchor.getBoundingClientRect();
      const w = el.offsetWidth, h = el.offsetHeight;
      const left = Math.min(Math.max(8, r.left), window.innerWidth - w - 8);
      let top = r.bottom + 6;
      if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
      el.style.left = left + 'px';
      el.style.top = top + 'px';

      if (kind === 'days') {
        let cur = p.days.slice();
        const paint = () => {
          el.querySelectorAll('[data-popday]').forEach(b => b.classList.toggle('on', cur.indexOf(Number(b.getAttribute('data-popday'))) >= 0));
          const msg = el.querySelector('.pbp-popmsg');
          if (msg) msg.textContent = pbDayLabel(cur);
        };
        el.querySelectorAll('[data-popday]').forEach(b => b.onclick = () => {
          const d = Number(b.getAttribute('data-popday'));
          const i = cur.indexOf(d);
          if (i >= 0) cur.splice(i, 1); else cur.push(d);
          cur.sort((a, b2) => a - b2);
          paint();
        });
        el.querySelectorAll('[data-popset]').forEach(b => b.onclick = () => {
          const k = b.getAttribute('data-popset');
          cur = k === 'none' ? [] : k === 'all' ? [0, 1, 2, 3, 4, 5, 6] : k === '06' ? [0, 6] : k.split('').map(Number);
          paint();
        });
        el.querySelector('[data-popok]').onclick = async () => {
          const days = cur.slice();
          pbClosePop();
          await pbSave(s, { days }, `${def.icon}${def.label}：` + (days.length ? days.map(x => WK_LABELS[x]).join('、') : '这周不跑'));
        };
      } else if (kind === 'who') {
        const ta = el.querySelector('[data-popwho]');
        const saveWho = async () => {
          const v = String((ta && ta.value) || '').replace(/\s+/g, ' ').trim().slice(0, 400);
          pbClosePop();
          await pbSave(s, { who: v }, `${def.icon}${def.label}：捞谁·为了什么已存`);
        };
        if (ta) ta.onkeydown = (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) saveWho(); };
        const ok = el.querySelector('[data-popwhook]');
        if (ok) ok.onclick = saveWho;
      } else {
        const apply = (v) => {
          if (kind === 'collect') return pbSave(s, { collect: v === '1' }, `${def.icon}${def.label}：` + (v === '1' ? '找到的人收进获客清单' : '不收人，只评'));
          const txt = (OPT[kind] || {})[v] || v;
          return pbSave(s, { [kind]: v }, `${def.icon}${def.label}：` + txt);
        };
        el.querySelectorAll('[data-popval]').forEach(b => b.onclick = () => {
          const v = b.getAttribute('data-popval');
          pbClosePop();
          apply(v);
        });
        if (people && ['store', 'guide', 'entry'].indexOf(kind) >= 0) {
          const msg = document.createElement('div');
          msg.className = 'pbp-pop-h';
          msg.style.margin = '6px 0 0';
          msg.textContent = '这个玩法配的是「只收人」，这格改了也不生效';
          el.appendChild(msg);
        }
        if (kind === 'mode' && drainScenarioId(s) === 'top') {
          const msg = document.createElement('div');
          msg.className = 'pbp-pop-h';
          msg.style.margin = '6px 0 0';
          msg.textContent = '回评论区：同省的人排前面（按账号规划里填的城市）。';
          el.appendChild(msg);
        }
      }
      setTimeout(() => {
        _pbPopDoc = [pbPopOutside, pbPopKey];
        document.addEventListener('mousedown', pbPopOutside, true);
        document.addEventListener('keydown', pbPopKey, true);
      }, 0);
    };
    

    const wrPopOpen = (s, anchor) => {
      pbClosePop();
      const def = drainScenarioDef(s);
      const p = drainPbPlan(cfg, s);
      const builtin = drainAiKeywordRule(s, cfg.city, '', cfg);
      const own = p.wordRule;
      const el = document.createElement('div');
      el.className = 'pbp-pop pbp-popwr';
      el.setAttribute('data-wrpop', s);
      el.innerHTML = `<div class="pbp-pop-h">${escHtml(def.icon + ' ' + def.label + '：出词策略')}</div>
        <div class="pbp-pop-h" style="font-weight:400;color:#6b7280;margin:2px 0 8px;">点「✨ 找词」时 AI 按这句去找词</div>
        <textarea data-popwr rows="5" maxlength="400" placeholder="写这一行怎么出词；留空＝用下面那句内置口径">${escHtml(own)}</textarea>
        <div class="pbp-popdef">内置口径：${escHtml(builtin)}</div>
        <div class="pbp-popfoot"><button type="button" class="btn btn-sm" data-popwrreset="1">清掉自己写的</button><span class="pbp-popmsg">留空＝用内置那句</span><button type="button" class="btn btn-sm btn-primary" data-popwrsave="1">保存</button></div>`;
      document.body.appendChild(el);
      _pbPopEl = el;
      const r = anchor.getBoundingClientRect();
      const w = el.offsetWidth, h = el.offsetHeight;
      const left = Math.min(Math.max(8, r.left), window.innerWidth - w - 8);
      let top = r.bottom + 6;
      if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
      el.style.left = left + 'px';
      el.style.top = top + 'px';
      const ta = el.querySelector('[data-popwr]');
      const msg = el.querySelector('.pbp-popmsg');
      const okBtn = el.querySelector('[data-popwrsave]');
      const resetBtn = el.querySelector('[data-popwrreset]');
      const saveWr = async () => {
        const txt = drainPbWordRuleNorm(ta ? ta.value : '');
        if (txt.length < 6) { if (msg) msg.textContent = '太短了 AI 抓不住：至少写一句怎么说词（如「都要带杭州、别出品牌名」）'; return; }
        const nextPb = Object.assign({}, cfg.pbPlan || {});
        nextPb[s] = drainPbPlanNorm(Object.assign({}, drainPbPlan(cfg, s), { wordRule: txt }), s);
        if (okBtn) okBtn.disabled = true;
        try {
          const rr = await chrome.runtime.sendMessage({ action: 'drainSaveScanCfg', cfg: Object.assign({}, cfg, { pbPlan: nextPb }) });
          if (!rr || rr.ok === false) throw new Error((rr && rr.error) || '服务器没回话');
          cfg.pbPlan = nextPb;
          const box = panel.querySelector('[data-wrbox="' + s + '"]');
          if (box) box.innerHTML = wrTxHtml(s, txt);
          pbClosePop();
          drainToast(`${def.icon}${def.label}：出词策略已存（${txt.length} 字）`);
        } catch (e) {
          if (msg) msg.textContent = '没存上：' + ((e && e.message) || e) + '，原来那句还在';
          if (okBtn) okBtn.disabled = false;
        }
      };
      if (resetBtn) resetBtn.onclick = () => {
        if (ta) { ta.value = ''; ta.focus(); }
        if (msg) msg.textContent = '框里空着＝用下面那句内置口径，点「保存」才生效';
      };
      if (ta) ta.onkeydown = (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) saveWr(); };
      if (okBtn) okBtn.onclick = saveWr;
      setTimeout(() => {
        if (ta) ta.focus();
        _pbPopDoc = [pbPopOutside, pbPopKey];
        document.addEventListener('mousedown', pbPopOutside, true);
        document.addEventListener('keydown', pbPopKey, true);
      }, 30);
    };
    

    const adoptCand = async (picked) => {
      if (!picked.length) { drainToast('先勾几个词', 'warn'); return; }
      if (!_cand) return;
      
      picked = Array.from(new Set(picked.map(k => drainStripCity(k, cfg.city)).filter(Boolean)));
      if (!picked.length) return;
      
      const pb = _cand.playbook || 'latest';
      const pbLabel = drainScenarioDef(pb).icon + ' ' + drainScenarioDef(pb).label;
      const next = pool.map(e => Object.assign({}, e, { types: Object.assign({}, e.types) }));
      const byKey = new Map(next.map(e => [e.k, e]));
      let onN = next.filter(e => e.on !== false).length, added = 0, back = 0, skip = 0, tick = 0;
      for (const k of picked) {
        const hit = byKey.get(k);
        if (hit) {
          if (hit.on === false) {
            if (onN >= max) { skip++; continue; }
            hit.on = true; onN++; back++;
          }
          if (!drainWordTypeOn(hit, pb)) { hit.types = Object.assign({}, hit.types, { [pb]: true }); tick++; }
          continue;
        }
        if (next.length >= max || onN >= max) { skip++; continue; }
        const ne = _drainPoolEntry(k, { src: _cand.kind, types: { [pb]: true } });
        next.push(ne); byKey.set(k, ne); onN++; added++;
      }
      const bits = [];
      if (added) bits.push('新加 ' + added);
      if (back) bits.push('恢复 ' + back);
      if (tick) bits.push('补挂 ' + tick);
      if (skip) bits.push(skip + ' 个因上限/已在池跳过');
      drainToast((bits.length ? '入池：' + bits.join('，') : '没变化') + '（挂到「' + pbLabel + '」）', (added + back + tick) ? 'ok' : 'warn');
      _cand = null;
      save({ keywords: next });
    };
    const kwPopOpen = (s, anchor) => {
      pbClosePop();
      _kwPopFor = s;
      const def = drainScenarioDef(s);
      const el = document.createElement('div');
      el.className = 'pbp-pop pbp-popkw';
      el.setAttribute('data-kwpop', s);
      el.innerHTML = `<div class="pbp-pop-h">${escHtml(def.icon + ' ' + def.label + ' · 关键词')}</div>
        <div class="kwp-popq"><input data-kwq placeholder="搜这一行的词"><span class="n" data-kwqcnt></span></div>
        <div class="kwp-poplist" data-kwlist></div>
        <div class="kwp-popadd"><input data-kwnew placeholder="加一个词，回车"><button type="button" class="btn btn-sm" data-kwnewadd="1">＋ 添加</button></div>
        <div class="kwp-poptools">
          <button type="button" class="btn btn-sm" data-kwaipop="1" title="按这一行的出词策略找一批词，勾完只进这个玩法">✨ 找词</button>
          ${s === 'cross' ? '<button type="button" class="btn btn-sm" data-kwtopicpop="1" title="从话题采集池挑：挑进来只挂「同城异业」">🏷 话题</button>' : ''}
          <span style="flex:1;"></span>
          <button type="button" class="btn btn-sm kwp-batchdel" data-kwdelpop="1">🗑 移出勾选的</button>
        </div>
        <div data-kwcand></div>
        <div class="pbp-popfoot"><span class="pbp-popmsg">勾上的词可以一次移出这一行，词还留在词池</span><button type="button" class="btn btn-sm" data-kwclose="1">关</button></div>`;
      document.body.appendChild(el);
      _pbPopEl = el;
      const r = anchor.getBoundingClientRect();
      const w = el.offsetWidth, h = el.offsetHeight;
      const left = Math.min(Math.max(8, r.left), window.innerWidth - w - 8);
      let top = r.bottom + 6;
      if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
      el.style.left = left + 'px';
      el.style.top = top + 'px';

      const qEl = el.querySelector('[data-kwq]');
      const listEl = el.querySelector('[data-kwlist]');
      const cntEl = el.querySelector('[data-kwqcnt]');
      const delBtn = el.querySelector('[data-kwdelpop]');
      const candBox = el.querySelector('[data-kwcand]');
      const paintDel = () => {
        const n = kwpSelN(s);
        if (delBtn) { delBtn.disabled = !n; delBtn.textContent = '🗑 移出勾选的' + (n ? '（' + n + '）' : ''); }
      };
      const paintList = () => {
        const q = String(qEl.value || '').trim().toLowerCase();
        const all = kwpWords(s);
        const ws = all.filter(e => !q || e.k.toLowerCase().indexOf(q) >= 0);
        listEl.innerHTML = ws.length ? ws.map(e => {
          const key = s + '|' + e.k;
          const off = e.on === false;
          return `<label class="kwp-poprow${off ? ' off' : ''}"><input type="checkbox" data-kwsel2="${escAttr(key)}"${_kwSel.has(key) ? ' checked' : ''}><span class="k">${escHtml(e.k)}</span>${off ? '<span class="offtag">停用</span>' : ''}</label>`;
        }).join('') : `<div class="kwp-empty2" style="padding:10px 8px;">${all.length ? '没有含「' + escHtml(q) + '」的词' : '这一行还没词：下面直接加一个，或点「✨ 找词」'}</div>`;
        listEl.querySelectorAll('[data-kwsel2]').forEach(c => c.onchange = () => {
          const key = c.getAttribute('data-kwsel2');
          if (c.checked) _kwSel.add(key); else _kwSel.delete(key);
          paintDel();
        });
        cntEl.textContent = all.length ? (q ? ws.length + ' / ' + all.length + ' 个' : '共 ' + all.length + ' 个') : '';
        paintDel();
      };
      const paintCand = () => {
        if (!_cand || (_cand.playbook || 'latest') !== s) { candBox.innerHTML = ''; return; }
        const its = _cand.items || [];
        candBox.innerHTML = `<div class="kwp-popcand">
          <div class="kwp-popcand-h">${_cand.loading ? '正在找…（' + escHtml(_cand.label || '') + '）' : '候选（' + escHtml(_cand.label || '') + '）共 ' + its.length + ' 个'}</div>
          ${_cand.loading ? '' : `<div class="kwp-popcand-l">${its.map(x => {
            const inPb = pool.some(e => e.k === x.k && drainWordTypeOn(e, s));
            return `<label${inPb ? ' class="inpb"' : ''} title="${escAttr(inPb ? '已经在这个玩法里了' : '')}"><input type="checkbox" data-cand2="${escAttr(x.k)}"${inPb ? ' disabled' : (x.def === false ? '' : ' checked')}> ${escHtml(x.k)}${inPb ? '<span class="n"> 已在</span>' : (x.n ? '<span class="n">×' + x.n + '</span>' : '')}</label>`;
          }).join('')}</div>
          <div class="kwp-poptools" style="margin-top:6px;"><button type="button" class="btn btn-sm" data-cand2all="1">全选</button><span style="flex:1;"></span><button type="button" class="btn btn-sm" data-cand2close="1">关掉候选</button><button type="button" class="btn btn-sm btn-primary" data-cand2ok="1">勾选的入池</button></div>`}
        </div>`;
        if (_cand.loading) return;
        const allB = candBox.querySelector('[data-cand2all]');
        if (allB) allB.onclick = () => {
          const boxes = candBox.querySelectorAll('input[data-cand2]');
          const on = Array.from(boxes).every(b => b.checked);
          boxes.forEach(b => { b.checked = !on; });
          allB.textContent = on ? '全选' : '全不选';
        };
        const clB = candBox.querySelector('[data-cand2close]');
        if (clB) clB.onclick = () => { _cand = null; paintCand(); };
        const okB = candBox.querySelector('[data-cand2ok]');
        if (okB) okB.onclick = () => adoptCand(Array.from(candBox.querySelectorAll('input[data-cand2]:checked')).map(b => b.getAttribute('data-cand2')));
      };
      qEl.oninput = paintList;
      const newInp = el.querySelector('[data-kwnew]');
      const addBtn = el.querySelector('[data-kwnewadd]');
      newInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addWordTo(s, newInp); } });
      addBtn.onclick = () => addWordTo(s, newInp);
      const aiBtn = el.querySelector('[data-kwaipop]');
      if (aiBtn) aiBtn.onclick = () => fetchAiCandidates(s);
      const tpBtn = el.querySelector('[data-kwtopicpop]');
      if (tpBtn) tpBtn.onclick = () => fetchTopicCandidates();
      delBtn.onclick = async () => {
        const keys = pool.filter(e => _kwSel.has(s + '|' + e.k)).map(e => e.k);
        if (!keys.length) { drainToast('先勾几个词', 'warn'); return; }
        const next = pool.map(e => Object.assign({}, e, { types: Object.assign({}, e.types) }));
        const old = delBtn.textContent;
        delBtn.disabled = true;
        for (let i = 0; i < keys.length; i++) {
          delBtn.textContent = '移出中 ' + (i + 1) + '/' + keys.length + '…';
          const it = next.find(x => x.k === keys[i]);
          if (it) it.types[s] = false;
          _kwSel.delete(s + '|' + keys[i]);
          await new Promise(rs => setTimeout(rs, 140));
        }
        delBtn.textContent = old;
        save({ keywords: next });
        drainToast('已从「' + def.label + '」移出 ' + keys.length + ' 个词；词还在词池，挂着的别的玩法照跑');
      };
      el.querySelector('[data-kwclose]').onclick = () => pbClosePop();
      paintList();
      paintCand();
      setTimeout(() => {
        _pbPopDoc = [pbPopOutside, pbPopKey];
        document.addEventListener('mousedown', pbPopOutside, true);
        document.addEventListener('keydown', pbPopKey, true);
      }, 30);
    };
    


    


    const openPromptView = async (s) => {
      const def = drainScenarioDef(s);
      const isOwner = (() => { try { return !!localStorage.getItem('demo_admin_pass'); } catch (_) { return false; } })();
      const ACTS = DRAIN_PROMPT_ACTS;
      const recs = {}, prevs = {};
      let act = 'note';
      let mode = 'last';
      if (!document.getElementById('dqvStyle')) {
        const css = document.createElement('style');
        css.id = 'dqvStyle';
        css.textContent = [
          '.dqv-mask{position:fixed;inset:0;z-index:99990;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;}',
          '.dqv-sheet{width:min(900px,100%);max-height:92vh;background:#fff;border-radius:14px;box-shadow:0 18px 60px rgba(0,0,0,.3);display:flex;flex-direction:column;overflow:hidden;font:13px/1.7 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;color:#1f2937;}',
          '.dqv-h{display:flex;align-items:center;gap:9px;padding:12px 15px;border-bottom:1px solid #eceef0;font-size:14px;}',
          '.dqv-h .dqv-play{font-size:12px;color:#0a6b8a;background:#eef7fb;border:1px solid #d5e6f2;border-radius:20px;padding:1px 9px;}',
          '.dqv-x{border:none;background:transparent;font-size:20px;line-height:1;cursor:pointer;color:#6b7280;padding:0 4px;}',
          '.dqv-tabs{display:flex;gap:6px;padding:9px 15px 0;flex-wrap:wrap;}',
          '.dqv-tab{border:1px solid #e3e8ee;background:#fff;color:#374151;border-radius:20px;padding:4px 13px;font:inherit;font-size:12.5px;cursor:pointer;}',
          '.dqv-tab.on{background:#0a6b8a;border-color:#0a6b8a;color:#fff;font-weight:700;}',
          '.dqv-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 15px;border-bottom:1px solid #f0f2f4;}',
          '.dqv-src{display:inline-flex;border:1px solid #dfe5ea;border-radius:8px;overflow:hidden;}',
          '.dqv-src button{border:none;background:#fff;color:#4b5563;font:inherit;font-size:12px;padding:4px 11px;cursor:pointer;}',
          '.dqv-src button.on{background:#e8f4f8;color:#0a6b8a;font-weight:700;}',
          '.dqv-note{font-size:11.5px;color:#8a939c;}',
          '.dqv-ro{font-size:11.5px;color:#9aa3ab;}',
          '.dqv-body{padding:12px 15px 18px;overflow:auto;flex:1;}',
          '.dqv-src2{font-size:11.5px;color:#6b7280;margin:0 0 8px;}',
          '.dqv-h2{font-size:12px;font-weight:800;color:#111827;margin:12px 0 6px;}',
          '.dqv-seg{border:1px solid #eceef0;border-radius:9px;margin:0 0 7px;overflow:hidden;background:#fcfcfd;}',
          '.dqv-tag{display:inline-block;font-size:10.5px;font-weight:700;padding:3px 9px;letter-spacing:.3px;}',
          '.dqv-tag.tpl{background:#eef2f7;color:#334155;}',
          '.dqv-tag.play{background:#e8f4f8;color:#0a6b8a;}',
          '.dqv-tag.rule{background:#fff4e5;color:#9a5b00;}',
          '.dqv-tag.dedup{background:#f3ecff;color:#5b3fa8;}',
          '.dqv-tag.extra{background:#e9f7ef;color:#0a7b5a;}',
          '.dqv-tag.note{background:#fdecec;color:#a13b3b;}',
          '.dqv-pre{margin:0;padding:7px 10px 9px;white-space:pre-wrap;word-break:break-word;font:12px/1.72 ui-monospace,SFMono-Regular,Consolas,"Microsoft YaHei",monospace;color:#243040;}',
          '.dqv-final{border:1px solid #dfe5ea;border-radius:9px;padding:8px 10px;margin:10px 0 0;background:#f8fafc;}',
          '.dqv-fh{display:flex;align-items:center;gap:8px;margin:0 0 6px;font-size:12px;}',
          '.dqv-fh .btn{font-size:11px;padding:2px 9px;}',
          '.dqv-ta{width:100%;box-sizing:border-box;height:112px;border:1px solid #e3e8ee;border-radius:7px;padding:7px 9px;font:11.5px/1.68 ui-monospace,Consolas,monospace;color:#374151;background:#fff;resize:vertical;}',
          '.dqv-out{border:1px solid #e7ecef;border-radius:9px;margin:12px 0 0;padding:9px 11px;background:#fbfdfe;}',
          '.dqv-oh{font-size:11.5px;font-weight:800;color:#374151;margin:5px 0 3px;}',
          '.dqv-raw{white-space:pre-wrap;word-break:break-word;font:11.5px/1.7 ui-monospace,Consolas,monospace;color:#6b7280;background:#f5f7f9;border-radius:7px;padding:6px 8px;max-height:150px;overflow:auto;}',
          '.dqv-used{white-space:pre-wrap;word-break:break-word;font-size:12.5px;color:#0f3d2e;background:#eefaf3;border:1px solid #cdeedd;border-radius:7px;padding:7px 9px;}',
          '.dqv-skip{font-size:12.5px;color:#9a3412;background:#fff7ed;border:1px solid #fdba74;border-radius:7px;padding:7px 9px;}',
          '.dqv-meta{font-size:11px;color:#8a939c;margin-top:6px;}',
          '.dqv-load{font-size:12.5px;color:#6b7280;padding:12px 2px;}',
          '.dqv-err{font-size:12.5px;color:#b91c1c;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:8px 10px;}',
          '.dqv-previewtip{font-size:11.5px;color:#8a939c;margin-top:9px;}',
          '.dqv-own{border-top:1px solid #eceef0;padding:10px 15px;background:#fcfcfd;}',
          '.dqv-ownh{font-size:11.5px;color:#6b7280;margin:0 0 7px;}',
          '.dqv-ownrow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}',
          '.dqv-genmsg{font-size:11.5px;color:#0a7b5a;}',
          '.dqv-cand{border:1px solid #d5e6f2;border-radius:9px;padding:8px 10px;margin-top:8px;background:#f7fbfd;}',
          '@media (max-width:640px){.dqv-sheet{max-height:96vh;}.dqv-body{padding:10px 11px 14px;}}',
        ].join('');
        document.head.appendChild(css);
      }
      const mask = document.createElement('div');
      mask.className = 'dqv-mask';
      mask.innerHTML = '<div class="dqv-sheet" role="dialog" aria-modal="true">'
        + '<div class="dqv-h"><b>👁 看提示词</b><span class="dqv-play">' + escHtml(def.icon + ' ' + def.label) + '</span>'
        + '<span style="flex:1;"></span><button type="button" class="dqv-x" data-dqvx="1" title="关掉">×</button></div>'
        + '<div class="dqv-tabs">' + ACTS.map(function (a) { return '<button type="button" class="dqv-tab" data-dqvact="' + a.id + '">' + escHtml(a.label) + '</button>'; }).join('') + '</div>'
        + '<div class="dqv-bar"><span class="dqv-src"><button type="button" data-dqvmode="last">最近一次</button><button type="button" data-dqvmode="preview">试拼</button></span>'
        + '<span class="dqv-note" id="dqvNote"></span><span style="flex:1;"></span>'
        + '<span class="dqv-ro">' + (isOwner ? '这台电脑是老板的：下面可让 AI 重写' : '只读：要改就回玩法配置改参数') + '</span></div>'
        + '<div class="dqv-body" id="dqvBody"><div class="dqv-load">读取中…</div></div>'
        + (isOwner ? '<div class="dqv-own"><div class="dqv-ownh">让 AI 按这个玩法现在的料重写它那段话术（只改这个号自己这层，内置提示词和行业包不动）。</div>'
          + '<div class="dqv-ownrow"><button type="button" class="btn btn-sm btn-primary" id="dqvGen">✨ 让 AI 重写这个玩法的提示词</button>'
          + '<span id="dqvGenMsg" class="dqv-genmsg"></span></div><div id="dqvGenOut"></div></div>' : '')
        + '</div>';
      document.body.appendChild(mask);

      const bodyEl = () => mask.querySelector('#dqvBody');
      const fmtAt = (t) => {
        const n = Number(t) || 0;
        if (!n) return '';
        const d = new Date(n);
        const p2 = (x) => (x < 10 ? '0' + x : '' + x);
        return p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
      };
      const loadPreview = async (a) => {
        prevs[a] = { loading: true };
        try {
          const material = (recs[a] && recs[a].material) || drainPromptSample(a);
          const r = await chrome.runtime.sendMessage({ action: 'drainPromptPreview', data: { act: a, scenario: s, material: material } });
          prevs[a] = (r && r.ok !== false) ? (r || {}) : { ok: false, error: (r && r.error) || '服务器没回话' };
        } catch (e) {
          prevs[a] = { ok: false, error: (e && e.message) || String(e) };
        }
      };
      const paintTabs = () => {
        mask.querySelectorAll('[data-dqvact]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-dqvact') === act); });
        mask.querySelectorAll('[data-dqvmode]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-dqvmode') === mode); });
      };
      const outCard = (r) => {
        const used = String(r.used || '');
        const raw = String(r.raw || '');
        const skip = String(r.skip || '');
        const meta = [];
        if (r.chars) meta.push('用出去 ' + r.chars + ' 字');
        if (r.ms) meta.push('用时 ' + (Number(r.ms) / 1000).toFixed(1) + ' 秒');
        if (r.tokensIn || r.tokensOut) meta.push('tokens ' + (r.tokensIn || 0) + ' / ' + (r.tokensOut || 0));
        if (r.model) meta.push(r.model);
        return '<div class="dqv-out">'
          + (skip ? '<div class="dqv-skip">这一趟没生成：' + escHtml(skip) + '</div>' : '')
          + (raw ? '<div class="dqv-oh">AI 原话（回来的原文）</div><div class="dqv-raw">' + escHtml(raw) + '</div>' : '')
          + (used ? '<div class="dqv-oh">实际发出去的字</div><div class="dqv-used">' + escHtml(used) + '</div>' : '')
          + (Number(r.chars) > 2000 ? '<div class="dqv-meta">（这里只留前 2000 字，原长 ' + r.chars + ' 字）</div>' : '')
          + (meta.length ? '<div class="dqv-meta">' + escHtml(meta.join(' · ')) + '</div>' : '')
          + '</div>';
      };
      const paint = () => {
        paintTabs();
        const b = bodyEl();
        if (!b) return;
        if (mode === 'preview' && prevs[act] === undefined) {
          b.innerHTML = '<div class="dqv-load">⏳ 按你现在的配置拼一份（不调模型、不计费）……</div>';
          loadPreview(act).then(paint);
          return;
        }
        if (mode === 'last' && !recs[act]) {
          const n0 = mask.querySelector('#dqvNote');
          if (n0) n0.textContent = '这个号还没真跑过这一步';
          b.innerHTML = '<div class="dqv-load">这一步还没真跑过，没有可看的「最近一次」。点上面的「试拼」，看按现在的配置会拼成什么样。</div>';
          return;
        }
        const r = (mode === 'last') ? recs[act] : prevs[act];
        const noteEl = mask.querySelector('#dqvNote');
        if (noteEl) {
          noteEl.textContent = (mode === 'last'
            ? (r && r.at ? ('这一份是 ' + fmtAt(r.at) + ' 真的发出去的那次') : '')
            : '按现在的配置试拼，不会真的发，也不计费');
        }
        if (!r) { b.innerHTML = '<div class="dqv-load">这一趟还没跑过。</div>'; return; }
        if (r.ok === false || r.error) { b.innerHTML = '<div class="dqv-err">拼不出来：' + escHtml(String(r.error || '未知原因')) + '</div>'; return; }
        const p = r.prompts || { system: r.sys, user: r.user };
        if (!p || (!p.system && !r.skip)) {
          b.innerHTML = '<div class="dqv-err">这一趟没留下提示词' + (r.skip ? '：' + escHtml(String(r.skip)) : '') + '</div>';
          return;
        }
         
        if (!p.system && !p.user) {
          b.innerHTML = '<div class="dqv-skip">这一步没生成：' + escHtml(String(r.skip || r.reason || '没过闸门')) + '</div>';
          return;
        }
        const segs = drainPromptSegments(p.system);
        const userTxt = String(p.user || '');
        b.innerHTML = '<div class="dqv-src2">' + (mode === 'last' ? '最近一次真发的那一份' : '试拼：按现在的配置 + ' + (recs[act] && recs[act].material ? '上次用的料' : '一份样例料')) + '</div>'
          + '<div class="dqv-h2">System · 给 AI 的规矩（按来源分段）</div>'
          + (segs.length ? segs.map(function (x) {
            return '<div class="dqv-seg"><span class="dqv-tag ' + x.tone + '">' + escHtml(x.label) + '</span><pre class="dqv-pre">' + escHtml(x.text) + '</pre></div>';
          }).join('') : '<div class="dqv-load">（没有 System）</div>')
          + '<div class="dqv-h2">User · 这一单的料</div>'
          + '<div class="dqv-seg"><span class="dqv-tag note">这一单的料</span><pre class="dqv-pre">' + escHtml(userTxt) + '</pre></div>'
          + '<div class="dqv-final"><div class="dqv-fh"><b>两段全文（可直接复制）</b><button type="button" class="btn btn-sm" data-dqvcopy="1">📋 复制</button></div>'
          + '<textarea class="dqv-ta" readonly>' + escHtml('【System】\n' + String(p.system || '') + '\n\n【User】\n' + userTxt) + '</textarea></div>'
          + (mode === 'last' ? outCard(r) : '<div class="dqv-previewtip">试拼不调模型：这里没有 AI 的原话，也没有用出去的字。</div>');
      };
      const genTalk = async () => {
        const msg = mask.querySelector('#dqvGenMsg');
        const out = mask.querySelector('#dqvGenOut');
        const btn = mask.querySelector('#dqvGen');
        if (!msg || !out || !btn) return;
        if (!personaText) { msg.textContent = '先到「账号规划 → 基础配置」写一句自我介绍，才能按人设重写。'; return; }
        btn.disabled = true;
        msg.textContent = 'AI 正在按这个玩法重写…（十来秒）';
        out.innerHTML = '';
        try {
          const r = await chrome.runtime.sendMessage({ action: 'aiGenerateDrainTalk', scenario: s, instruction: '', last: null });
          if (r && r.ok === false) throw new Error(r.error || 'AI 没回话');
          const text = String((r && (r.text || (r.talk && r.talk.text))) || '').trim();
          if (!text) throw new Error('AI 回来的格式不对，再点一次试试');
          out.dataset.text = text;
          out.innerHTML = '<div class="dqv-cand"><div class="dqv-oh">AI 写的这一版（还没存）</div>'
            + '<div class="dqv-used">' + escHtml(text) + '</div>'
            + '<div class="dqv-ownrow" style="margin-top:7px;"><button type="button" class="btn btn-sm btn-primary" data-dqvkeep="1">存下这版</button>'
            + '<button type="button" class="btn btn-sm" data-dqvagain="1">再来一版</button>'
            + '<span class="dqv-genmsg">存下会替换这个玩法现在的话术。</span></div></div>';
          msg.textContent = '写好了，看下面。';
        } catch (e) {
          msg.textContent = '没配上：' + ((e && e.message) || e);
        } finally {
          btn.disabled = false;
        }
      };
      mask.addEventListener('click', async (ev) => {
        if (ev.target === mask) { mask.remove(); return; }
        const t = ev.target;
        if (!t || !t.closest) return;
        if (t.closest('[data-dqvx]')) { mask.remove(); return; }
        const ab = t.closest('[data-dqvact]');
        if (ab) { act = ab.getAttribute('data-dqvact'); paint(); return; }
        const mb = t.closest('[data-dqvmode]');
        if (mb) { mode = mb.getAttribute('data-dqvmode'); paint(); return; }
        if (t.closest('[data-dqvcopy]')) {
          const ta = mask.querySelector('.dqv-ta');
          if (!ta) return;
          try {
            await navigator.clipboard.writeText(ta.value);
            drainToast('📋 两段全文已复制');
          } catch (_) {
            ta.select();
            try { document.execCommand('copy'); drainToast('📋 已复制'); } catch (e2) { drainToast('复制不了：自己框选一下', true); }
          }
          return;
        }
        if (t.closest('#dqvGen')) { genTalk(); return; }
        if (t.closest('[data-dqvagain]')) { genTalk(); return; }
        if (t.closest('[data-dqvkeep]')) {
          const out = mask.querySelector('#dqvGenOut');
          const txt = String((out && out.dataset.text) || '');
          if (!txt) return;
          if (!window.confirm('存下会替换「' + def.label + '」现在的话术，接着存？')) return;
          try {
            await talkSaveOne(s, txt);
            mask.querySelector('#dqvGenMsg').textContent = '✅ 已存下；下一趟就按新的拼。';
            out.innerHTML = '';
          } catch (e) {
            mask.querySelector('#dqvGenMsg').textContent = '没存上：' + ((e && e.message) || e);
          }
          return;
        }
      });
      try {
        const d = await chrome.storage.local.get(DRAIN_PROMPT_KEY);
        const all = (d && d[DRAIN_PROMPT_KEY]) || {};
        ACTS.forEach(function (a) { recs[a.id] = all[drainPromptSlot(s, a.id)] || null; });
      } catch (_) {}
      if (!recs[act]) mode = 'preview';
      paint();
    };

    

    const loadSuggestSnaps = async () => {
      if (window.chrome && chrome.runtime && chrome.runtime.id === 'demo-page') {
        try {
          const r = await fetch('api/exec/notesnap/get', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ all: 1 }),
          });
          const j = await r.json();
          return (j && j.ok && Array.isArray(j.snaps)) ? j.snaps : [];
        } catch (_) { return []; }
      }
      try {
        const d = await chrome.storage.local.get('ex_note_snaps');
        return Array.isArray(d && d.ex_note_snaps) ? d.ex_note_snaps : [];
      } catch (_) { return []; }
    };
    const cleanPeer = (t) => {
      let x = String(t || '').replace(/\s+/g, ' ').trim();
      x = x.replace(/^作者\s+/, '');
      const DT = '(?:20\\d{2}-\\d{1,2}-\\d{1,2}|\\d{1,2}-\\d{1,2}|\\d+\\s*(?:秒|分钟|小时|天)前|刚刚|昨天|今天|前天)';
      const TAIL = '(?:\\s+(?:[\\u4e00-\\u9fa5]{2,6}|\\d+)){0,2}';
      const reReply = new RegExp('\\s+' + DT + TAIL + '\\s*回复\\s*$');
      const reBare = new RegExp('\\s+' + DT + TAIL + '\\s*$');
      for (let i = 0; i < 3; i++) {
        const y = x.replace(reReply, '').replace(reBare, '');
        if (y === x) break;
        x = y.trim();
      }
      return x.replace(/\s*回复\s*$/, '').trim();
    };
    const isJunkPeer = (peer, s) => {
      const n = peer.replace(/\s+/g, '');
      if (!n) return true;
      if (/^猜你想搜/.test(peer)) return true;
      if (/^\d{1,2}-\d{1,2}\S*$/.test(n)) return true;
      const body = String(s.body || '').replace(/\s+/g, '');
      if (body && n.length >= 20 && (body.indexOf(n.slice(0, 40)) >= 0 || n.indexOf(body.slice(0, 40)) >= 0)) return true;
      return false;
    };
    const rowsFromSnaps = (snaps, cut) => {
      const byNote = {};
      (snaps || []).forEach(s => {
        if (!s) return;
        const at = Number(s.at || s.ts || 0);
        if (at < cut) return;
        const key = String(s.noteId || s.title || s.id || '').trim();
        if (!key) return;
        if (!byNote[key] || at >= Number(byNote[key].at || 0)) byNote[key] = s;
      });
      const list = Object.keys(byNote).map(k => byNote[k]).sort((a, b) => {
        const sa = a.result === 'skip' ? 1 : 0;
        const sb = b.result === 'skip' ? 1 : 0;
        if (sa !== sb) return sa - sb;
        return Number(b.at || 0) - Number(a.at || 0);
      });
      const fresh = [], done = [];
      const notesRead = [];
      let comments = 0;
      list.forEach(s => {
        const seen = {};
        const note = String(s.title || '').replace(/\s+/g, ' ').trim();
        const reps = {};
        (Array.isArray(s.replies) ? s.replies : []).forEach(r => {
          const a = String((r && r.a) || '').trim();
          if (a) reps[a] = String((r && r.t) || '').replace(/\s+/g, ' ').trim();
        });
        const rv = s.noteReview || {};
        const typeId = drainNoteTypeId(rv.mainType || (Array.isArray(rv.noteTypes) ? rv.noteTypes[0] : '')) || '';
        const entry = {
          title: note,
          typeName: typeId ? ((DRAIN_NOTE_TYPE_DEF[typeId] || {}).name || '') : '',
          decide: String(s.decide || '').replace(/\s+/g, ' ').trim().slice(0, 40),
          reason: String(s.reason || '').replace(/\s+/g, ' ').trim().slice(0, 60),
          readErr: String(s.readErr || '').trim(),
          total: Number(s.totalComments || 0),
          readN: Array.isArray(s.comments) ? s.comments.length : 0,
          comments: [], dropped: 0,
        };
        let perNote = 0;
        (Array.isArray(s.comments) ? s.comments : []).forEach(c => {
          const peer = cleanPeer((c && c.t) || '');
          if (!peer || isJunkPeer(peer, s)) { entry.dropped++; return; }
          const key = peer.replace(/\s+/g, '').slice(0, 20);
          if (seen[key]) { entry.dropped++; return; }
          seen[key] = 1;
          comments++;
          if (perNote >= 6) { entry.dropped++; return; }
          perNote++;
          const ours = reps[String((c && c.a) || '').trim()] || '';
          const row = { pos: '评论回复', note: note.slice(0, 60), peer: peer.slice(0, 100), ours: ours.slice(0, 120), type: '' };
          (ours ? done : fresh).push(row);
          entry.comments.push({ a: String((c && c.a) || '').trim().slice(0, 24), t: peer.slice(0, 100), row: row });
        });
        notesRead.push(entry);
      });
      const rows = fresh.concat(done).slice(0, 30);
      rows.forEach((r, i) => { r.k = 's' + i; });
      const used = new Set(rows);
      const read = [], rest = [];
      notesRead.forEach(e => {
        const sent = e.comments.filter(c => used.has(c.row)).map(c => ({ a: c.a, t: c.t }));
        if (!sent.length) {
          if (e.total || e.decide || e.readErr) rest.push({ title: e.title, typeName: e.typeName, decide: e.decide, reason: e.reason, total: e.total, readN: e.readN, readErr: e.readErr });
          return;
        }
        read.push({
          title: e.title, typeName: e.typeName, decide: e.decide, reason: e.reason,
          total: e.total, readN: e.readN, dropped: e.dropped + (e.comments.length - sent.length),
          comments: sent,
        });
      });
      return { rows: rows, notes: list.length, comments: comments, unreplied: rows.filter(r => !r.ours).length, read: read, rest: rest };
    };
    const runCardSuggest = async () => {
      if (_ntCands && _ntCands.busy) return;
      if (!window.DrainCards) { drainToast('场景表还没加载，刷新一下再试', 'warn'); return; }
      _ntCands = { busy: true };
      _ntReadFold = false; _ntReadOpen = {}; _ntReadRest = false;
      renderScanCfg();
      try {
        const cut = Date.now() - 3 * 86400000;
        let snaps = [];
        try { snaps = await loadSuggestSnaps(); } catch (_) { snaps = []; }
        const fromSnaps = rowsFromSnaps(snaps, cut);
        let rows = fromSnaps.rows;
        let src = 'snaps';
        if (!rows.length) {
          let dec = [];
          try { dec = await window.DrainCards.getDecisions(300); } catch (_) {}
          const seen = {};
          (dec || []).forEach(d => {
            if (!d || Number(d.at || 0) < cut) return;
            const sc = String(d.scene || '').trim();
            if (sc && sc !== 'none') return;
            const note = String(d.noteTitle || '').trim();
            let peer = String(d.peer || '').trim();
            if (!peer || peer === '（这篇笔记本身）') peer = note;
            peer = peer.replace(/\s+/g, ' ');
            if (!peer) return;
            const key = peer.replace(/\s+/g, '').slice(0, 20);
            if (seen[key]) return;
            seen[key] = 1;
            rows.push({
              k: 'd' + rows.length, pos: d.kind === 'note' ? '笔记留言' : '评论回复',
              note: note.slice(0, 60), peer: peer.slice(0, 100),
              ours: String(d.picked || '').slice(0, 120), type: String(d.angle || ''),
            });
          });
          if (rows.length) src = 'log';
        }
        const stats = {
          missed: rows.length, notes: fromSnaps.notes, comments: fromSnaps.comments,
          unreplied: fromSnaps.unreplied, src: src,
          read: fromSnaps.read || [], rest: fromSnaps.rest || [],
        };
        if (!rows.length) {
          _ntCands = {
            stats: stats, cards: [],
            tip: fromSnaps.notes
              ? '最近 3 天打开过 ' + fromSnaps.notes + ' 篇笔记，但没读到能归的评论'
              : '最近 3 天没有打开过的笔记，先跑一趟获客再来补卡',
          };
          renderScanCfg();
          return;
        }
        const res = await chrome.runtime.sendMessage({
          action: 'drainCardSuggest',
          rows: rows.slice(0, 30),
        });
        if (!res || res.ok === false) throw new Error((res && res.error) || 'AI 没回话');
        const list = (Array.isArray(res.cards) ? res.cards : []).map(x => ({ card: x, srcN: x.srcN || 0, state: 'new' }));
        _ntCands = { stats: stats, cards: list, tip: res.tip || '', at: Date.now() };
        if (!list.length) drainToast('这回没归出新场景：原话还不够，或者跟现有卡重复了');
        else drainToast('AI 归出 ' + list.length + ' 张候选卡：点「加入场景表」才进表');
      } catch (e) {
        _ntCands = { err: (e && e.message) || String(e) };
      }
      renderScanCfg();
    };
    const ntSaveCands = async (idxs) => {
      if (!window.DrainCards) return 0;
      const cards = await window.DrainCards.getCards();
      const ids = cards.map(c => c.id);
      const add = [];
      idxs.forEach(i => {
        const x = _ntCands && _ntCands.cards && _ntCands.cards[i];
        if (!x || x.state !== 'new') return;
        let id = String(x.card.id || ('ai' + Date.now().toString(36)));
        while (ids.indexOf(id) >= 0) id = id + '2';
        ids.push(id);
        const srcLabel = (_ntCands && _ntCands.stats && _ntCands.stats.src === 'log') ? '复盘日志' : '打开过的笔记';
        const card = Object.assign({}, x.card, { id: id, src: [srcLabel] });
        card.branches = (card.branches || []).map(b => Object.assign({}, b, { say: (b.say || []).slice(0, 1) }));
        add.push({ i: i, card: card });
      });
      if (!add.length) return 0;
      try { await window.DrainCards.saveCards(cards.concat(add.map(a => a.card))); } catch (_) {}
      add.forEach(a => { _ntCands.cards[a.i].card = a.card; _ntCands.cards[a.i].state = 'added'; });
      return add.length;
    };

    panel.onclick = (ev) => {
      const t = ev.target;
      if (!t || !t.closest) return;
      if (t.closest('#planPackBtn')) {
        ev.preventDefault();
        if (window.ConfigPack) window.ConfigPack.open();
        else drainToast('配一轮的组件还没加载，刷新页面再试', 'warn');
        return;
      }
      const cpt = t.closest('[data-cfgplan]');
      if (cpt) {
        ev.preventDefault();
        const v = cpt.getAttribute('data-cfgplan');
        if (v !== _cfgPlanTab) { _cfgPlanTab = v; renderScanCfg(); }
        return;
      }
      const ntp = t.closest('[data-ntprompt]');
      if (ntp) { ev.preventDefault(); openPromptView('latest'); return; }
      if (t.closest('[data-ntcard]')) { ev.preventDefault(); runCardSuggest(); return; }
      const nrt = t.closest('[data-ntrnote]');
      if (nrt) {
        ev.preventDefault();
        const i = Number(nrt.getAttribute('data-ntrnote'));
        if (_ntReadOpen[i]) delete _ntReadOpen[i]; else _ntReadOpen[i] = 1;
        renderScanCfg();
        return;
      }
      if (t.closest('[data-ntrfold]')) { ev.preventDefault(); _ntReadFold = !_ntReadFold; renderScanCfg(); return; }
      if (t.closest('[data-ntrall]')) { ev.preventDefault(); _ntReadRest = !_ntReadRest; renderScanCfg(); return; }
      const nca = t.closest('[data-ntcadd]');
      if (nca) {
        ev.preventDefault();
        const i = Number(nca.getAttribute('data-ntcadd'));
        nca.disabled = true;
        ntSaveCands([i]).then(n => {
          if (n > 0) {
            const nm = (_ntCands && _ntCands.cards && _ntCands.cards[i] && _ntCands.cards[i].card.name) || '';
            drainToast('加入场景表：' + nm + '（下一趟评论就按这张卡说）');
          }
          renderScanCfg();
        });
        return;
      }
      const nci = t.closest('[data-ntcig]');
      if (nci) {
        ev.preventDefault();
        const i = Number(nci.getAttribute('data-ntcig'));
        const x = _ntCands && _ntCands.cards && _ntCands.cards[i];
        if (x && x.state === 'new') x.state = 'ignored';
        renderScanCfg();
        return;
      }
      if (t.closest('[data-ntcall]')) {
        ev.preventDefault();
        const all = (_ntCands && _ntCands.cards || []).map((x, i) => (x.state === 'new' ? i : -1)).filter(i => i >= 0);
        ntSaveCands(all).then(n => {
          if (n > 0) drainToast('全部加入：场景表多了 ' + n + ' 张卡');
          renderScanCfg();
        });
        return;
      }
      const popBtn = t.closest('[data-pbpop]');
      if (popBtn) {
        ev.preventDefault();
        const kv = String(popBtn.getAttribute('data-pbpop') || '').split('|');
        const s = kv[0], kind = kv[1];
        if (!s || !kind) return;
         
        if (kind === 'days' && run[s] && run[s].mode === 'off') {
          const nextRun = Object.assign({}, cfg.typeRun || DRAIN_TYPE_RUN_DEFAULT);
          nextRun[s] = _drainRunNorm(DRAIN_TYPE_RUN_DEFAULT[s] || { mode: 'each' });
          save({ typeRun: nextRun });
          drainToast(drainScenarioDef(s).icon + drainScenarioDef(s).label + '：已恢复默认节奏');
          return;
        }
        pbPopOpen(popBtn, s, kind);
        return;
      }
      const pv = t.closest('[data-promptview]');
      if (pv) { ev.preventDefault(); openPromptView(pv.getAttribute('data-promptview')); return; }
      const tk = t.closest('[data-talkedit],[data-talkclose]');
      if (tk) { ev.preventDefault(); talkToggle(tk.getAttribute('data-talkedit') || tk.getAttribute('data-talkclose')); return; }
      const wr = t.closest('[data-wredit]');
      if (wr) {
        ev.preventDefault();
        const sid = wr.getAttribute('data-wredit');
        if (_pbPopEl && _pbPopEl.getAttribute('data-wrpop') === sid) pbClosePop();
        else wrPopOpen(sid, wr);
        return;
      }
      const kw = t.closest('[data-kwedit]');
      if (kw) {
        ev.preventDefault();
        const sid = kw.getAttribute('data-kwedit');
        if (_pbPopEl && _pbPopEl.getAttribute('data-kwpop') === sid) pbClosePop();
        else kwPopOpen(sid, kw);
        return;
      }
    };
    panel.querySelectorAll('[data-pbper]').forEach(inp => inp.onchange = () => {
      const s = inp.getAttribute('data-pbper');
      const n = Math.max(1, Math.min(20, parseInt(inp.value, 10) || 1));
      inp.value = n;
      const def = drainScenarioDef(s);
      pbSave(s, { perDay: n }, `${def.icon}${def.label}：每个排上的日子挑 ${n} 个词`);
    });
    

    panel.querySelectorAll('[data-nt]').forEach(sel => sel.onchange = async () => {
      const kv = String(sel.getAttribute('data-nt') || '').split('|');
      const id = kv[0], kind = kv[1];
      const d0 = DRAIN_NOTE_TYPE_DEF[id];
      if (!d0 || !kind) return;
      const types = drainNoteTypesFor(cfg);
      types[id] = Object.assign({}, types[id], { [kind]: sel.value });
      const r = await save({ noteTypes: drainNoteTypesNorm(types) }, true);
      if (!r || r.ok === false) return;
      const label = kind === 'mode' ? DRAIN_NOTE_MODE[sel.value] : (kind === 'act' ? DRAIN_NOTE_ACT[sel.value] : DRAIN_PB_STORE[sel.value]);
      drainToast(d0.icon + d0.name + '：' + label);
    });
    panel.querySelectorAll('[data-ntcollect]').forEach(inp => inp.onchange = async () => {
      const id = inp.getAttribute('data-ntcollect');
      const d0 = DRAIN_NOTE_TYPE_DEF[id];
      if (!d0) return;
      const types = drainNoteTypesFor(cfg);
      types[id] = Object.assign({}, types[id], { collect: !!inp.checked });
      const r = await save({ noteTypes: drainNoteTypesNorm(types) }, true);
      if (r && r.ok !== false) drainToast(d0.icon + d0.name + '：' + (inp.checked ? '有需求的人收进清单' : '不收人'));
    });
     
    const _talkEl = (s, attr) => panel.querySelector('[' + attr + '="' + s + '"]');
     
    const _talkPick = (raw) => {
      if (!raw) return '';
      if (String(raw.text || '').trim()) return String(raw.text).trim();
      const old = drainPbTalkNorm(raw);
      return old ? old.text : '';
    };
    const talkMsg = (s, txt, cls) => {
      const el = _talkEl(s, 'data-talkmsg');
      if (el) { el.className = 'talkmsg' + (cls ? ' ' + cls : ''); el.textContent = txt || ''; }
    };
    const talkBusy = (s, on) => {
      const box = panel.querySelector('#talkedit-' + s);
      if (!box) return;
      ['[data-talksave]', '[data-talkreset]', '[data-talktext]'].forEach(sel => {
        const el = box.querySelector(sel);
        if (el) el.disabled = !!on;
      });
      const ai = box.querySelector('[data-talkai]');
      if (ai) ai.disabled = !!on || !personaText;
    };
     
    const talkSaveOne = async (s, text) => {
      const next = Object.assign({}, cfg.pbTalk || {});
      const norm = drainPbTalkNorm({ text: text, persona: personaText, at: Date.now(), v: DRAIN_TALK_V });
      if (!norm) throw new Error('评论策略还是空的');
      next[s] = norm;
      const r = await chrome.runtime.sendMessage({ action: 'drainSaveScanCfg', cfg: Object.assign({}, cfg, { pbTalk: next }) });
      if (!r || r.ok === false) throw new Error((r && r.error) || '服务器没回话');
      cfg.pbTalk = next;
      const ta = _talkEl(s, 'data-talktext'); if (ta) ta.value = norm.text;
      const line = _talkEl(s, 'data-talkline'); if (line) line.textContent = norm.text;
      return true;
    };
     
    const talkGen = async (s, instruction) => {
      const ta = _talkEl(s, 'data-talktext');
      if (!ta || ta.disabled) return;
      if (!personaText) {
        talkMsg(s, '还没填人设：先去「账号规划 → 基础配置」写一句「用一句话介绍你自己」，评论策略才写得准。', 'err');
        return;
      }
      const cur = String(ta.value || '').trim();
      const ins = String(instruction || '').trim();
      if (ins && !cur) { talkMsg(s, '先有内容才能改：自己写两句，或点「恢复默认」。', 'err'); return; }
      const askEl = _talkEl(s, 'data-talkask');
      if (ins && askEl) askEl.value = '';
      talkBusy(s, true);
      talkMsg(s, ins ? 'AI 正在按「' + ins + '」改…（十来秒）' : 'AI 正在按账号人设整段重写…（十来秒）');
      try {
        const r = await chrome.runtime.sendMessage({ action: 'aiGenerateDrainTalk', scenario: s, instruction: ins, last: cur || null });
        if (r && r.ok === false) throw new Error(r.error || 'AI 没回话');
        const text = _talkPick((r && (r.talk || r)) || null);
        if (!text) throw new Error('AI 回来的格式不对，再点一次试试');
        ta.value = text;
        await talkSaveOne(s, text);
        talkMsg(s, (ins ? '✅ 改好了，已存下' : '✅ 写好了，已存下') + '：哪句不顺手直接改，或再说一句让它改。', 'ok');
      } catch (e) {
        talkMsg(s, '❌ 没配上：' + ((e && e.message) || e) + '，旧的那份没动；再点一次重试', 'err');
      } finally {
        talkBusy(s, false);
      }
    };
    const talkToggle = (s, from) => {
      const box = panel.querySelector('#talkedit-' + s);
      if (!box) return;
      const open = !box.classList.contains('open');
      panel.querySelectorAll('.pbp-tedit.open').forEach(el => el.classList.remove('open'));
      panel.querySelectorAll('[data-talkedit]').forEach(b => { b.textContent = '📄 改'; });
      panel.querySelectorAll('[data-wredit]').forEach(b => { b.textContent = '改'; });
      if (open) {
        box.classList.add('open');
        panel.querySelectorAll(`[data-talkedit="${s}"]`).forEach(b => { b.textContent = '收起'; });
        panel.querySelectorAll(`[data-wredit="${s}"]`).forEach(b => { b.textContent = '收起'; });
        _drainTalkOpen = s;
        const ta = _talkEl(s, from === 'wr' ? 'data-writext' : 'data-talktext');
        if (ta) ta.focus();
      } else {
        _drainTalkOpen = null;
      }
    };
    panel.querySelectorAll('[data-talksave]').forEach(b => b.onclick = async () => {
      const s = b.getAttribute('data-talksave');
      const ta = _talkEl(s, 'data-talktext');
      const text = ta ? String(ta.value || '').trim() : '';
      if (!text) { talkMsg(s, '评论策略还是空的，先写两句再存。', 'err'); return; }
      b.disabled = true;
      try {
        await talkSaveOne(s, text);
        talkMsg(s, '✅ 已存下。', 'ok');
        drainToast('💬 「' + drainScenarioDef(s).label + '」的评论策略已存');
      } catch (e) {
        talkMsg(s, '没存上：' + ((e && e.message) || e), 'err');
      } finally { b.disabled = false; }
    });
    panel.querySelectorAll('[data-talkreset]').forEach(b => b.onclick = () => {
      const s = b.getAttribute('data-talkreset');
      const ta = _talkEl(s, 'data-talktext');
      if (ta) ta.value = drainPbCopy(st.cfg, s, 'talk') || DRAIN_TALK_DEFAULT[s] || '';
      talkMsg(s, '已恢复成这一段默认，点保存才算存下。');
    });
    panel.querySelectorAll('[data-talkai]').forEach(b => b.onclick = () => {
      const s = b.getAttribute('data-talkai');
      const askEl = _talkEl(s, 'data-talkask');
      talkGen(s, askEl ? String(askEl.value || '').trim() : '');
    });
    panel.querySelectorAll('[data-talkask]').forEach(inp => inp.onkeydown = (ev) => {
      if (ev.key !== 'Enter') return;
      ev.preventDefault();
      const btn = _talkEl(inp.getAttribute('data-talkask'), 'data-talkai');
      if (btn) btn.click();
    });

     
    panel.querySelectorAll('[data-poolon]').forEach(c => c.onchange = () => {
      const k = c.getAttribute('data-poolon');
      const next = pool.map(e => Object.assign({}, e));
      if (c.checked && enabledN >= max) { c.checked = false; drainToast(`启用中的词已达本版本上限（${max} 个），先停用一个再加`, 'warn'); return; }
      const it = next.find(x => x.k === k);
      if (it) it.on = c.checked;
      save({ keywords: next });
    });
     
     
    panel.querySelectorAll('[data-poolsel]').forEach(c => c.onchange = () => {
      const k = c.getAttribute('data-poolsel');
      if (c.checked) _poolSel.add(k); else _poolSel.delete(k);
      const btn = _sel('sxPoolBatchDel');
      const n = pool.filter(e => _poolSel.has(e.k)).length;
      if (btn) { btn.disabled = !n; btn.textContent = '🗑 批量删除' + (n ? '（' + n + '）' : ''); }
    });
    const poolSelAll = _sel('sxPoolSelAll');
    if (poolSelAll) poolSelAll.onclick = () => {
      const all = pool.every(e => _poolSel.has(e.k));
      pool.forEach(e => { if (all) _poolSel.delete(e.k); else _poolSel.add(e.k); });
      renderScanCfg();
    };
    const poolBatchDel = _sel('sxPoolBatchDel');
    if (poolBatchDel) poolBatchDel.onclick = async () => {
      const keys = pool.filter(e => _poolSel.has(e.k)).map(e => e.k);
      if (!keys.length) { drainToast('先在右边那一列勾几个词', 'warn'); return; }
      const old = poolBatchDel.textContent;
      poolBatchDel.disabled = true;
      for (let i = 0; i < keys.length; i++) {
        poolBatchDel.textContent = '删除中 ' + (i + 1) + '/' + keys.length + '…';
        _poolSel.delete(keys[i]);
        await new Promise(r => setTimeout(r, 140));
      }
      poolBatchDel.textContent = old;
      save({ keywords: pool.filter(x => keys.indexOf(x.k) < 0) });
      drainToast('已从词池彻底删除 ' + keys.length + ' 个词（每个玩法里都没了）');
    };
     
    panel.querySelectorAll('[data-cfgplat]').forEach(c => c.onchange = () => {
      const p = c.getAttribute('data-cfgplat');
      const next = drainPlatsNorm(cfg.plats);
      next[p] = c.checked;
      if (!next.xhs && !next.dy) {
        next[p] = true; c.checked = true;
        drainToast('至少留一个平台；这条队列暂时不想跑，把「⏰ 每周自动跑」关掉', 'warn');
        return;
      }
      save({ plats: next });
    });

     
    const addWordTo = (s, input) => {
       
      const v = drainStripCity(String((input && input.value) || '').trim(), cfg.city);
      if (!v) return;
      if (input) input.value = '';
      const def = drainScenarioDef(s);
      const hit = pool.find(x => x.k === v);
      if (hit) {
        if (drainWordTypeOn(hit, s)) { drainToast('「' + v + '」已经在「' + def.label + '」里了'); return; }
        const wasOff = hit.on === false;
        if (wasOff && enabledN >= max) { drainToast(`启用中的词已达上限（${max} 个）`, 'warn'); return; }
        const next = pool.map(e => Object.assign({}, e, { types: Object.assign({}, e.types) }));
        const it = next.find(x => x.k === v);
        it.types[s] = true;
        if (wasOff) it.on = true;
        save({ keywords: next });
        drainToast('已把「' + v + '」挂到「' + def.label + '」' + (wasOff ? '，并顺手启用了这个词' : ''));
        return;
      }
      if (pool.length >= max) { drainToast(`词池已达本版本上限（${max} 个），先移除一个再加`, 'warn'); return; }
      save({ keywords: pool.map(x => Object.assign({}, x)).concat(_drainPoolEntry(v, { src: 'manual', types: { [s]: true } })) });
      drainToast('已加词「' + v + '」，挂在「' + def.label + '」');
    };
     
    panel.querySelectorAll('[data-kwacct]').forEach(b => b.onclick = () => {
      const box = document.getElementById('drainPlanContent');
      if (box && typeof box._openAcct === 'function') box._openAcct();
    });
    const kwDaily = _sel('sxKwDaily');
    if (kwDaily) kwDaily.onclick = () => {
      const box = document.getElementById('drainPlanContent');
      if (box && typeof box._openBrowse === 'function') box._openBrowse();
    };
    
    await renderLastScan();
     
    if (_kwPopFor) {
      const kb = panel.querySelector('[data-kwedit="' + _kwPopFor + '"]');
      if (kb) kwPopOpen(_kwPopFor, kb); else _kwPopFor = '';
    }
  };

   
  const fetchAiCandidates = async (pbArg) => {
    const cfg = await drainGetScanCfg();
    const max = await drainPoolMax();
    _cfgSec = 'run';   
    const playbook = (pbArg && DRAIN_PB_WORD.indexOf(pbArg) >= 0) ? pbArg : 'latest';
    const pbDef = drainScenarioDef(playbook);
    const pbLabel = pbDef.icon + ' ' + pbDef.label;
     
    const ownRule = String(((cfg.pbPlan || {})[playbook] || {}).wordRule || '').trim();
    _cand = { kind: 'ai', playbook, label: 'AI 找词 · ' + pbLabel + (ownRule ? '（按你写的那句）' : '（内置口径）'), loading: true, items: [] };
    await renderScanCfg();
    try {
      const need = Math.min(15, Math.max(8, max));
      const r = await chrome.runtime.sendMessage({ action: 'aiGenKeywords', data: { need, playbook, exclude: (cfg.keywords || []).map(e => e.k) } });
      if (!r || r.ok === false) throw new Error((r && r.error) || 'AI 找词失败');
      _cand = { kind: 'ai', playbook: (r.playbook || playbook), label: 'AI 找词 · ' + pbLabel, items: (r.keywords || []).map(k => ({ k })) };
    } catch (e) {
      _cand = null;
      drainToast('AI 找词失败：' + (e.message || e), 'error');
    }
    await renderScanCfg();
    
    if (_cand && _kwPopFor !== (_cand.playbook || playbook)) {
      drainToast('AI 找词回来 ' + ((_cand.items || []).length) + ' 个，点这一行的「改」进去勾', 'ok');
    }
  };
  const fetchTopicCandidates = async () => {
    let list = [];
    try { list = (window.NoteTags && await window.NoteTags.list()) || []; } catch (_) { list = []; }
    _cfgSec = 'run';
    if (!list.length) {
      _cand = null;
      await renderScanCfg();
      drainToast('还没采集到 #话题：先搜索或点开几篇笔记，正文里的话题会自动收录（读得越多越准）', 'warn');
      return;
    }
    
    _cand = { kind: 'topic', playbook: 'cross', label: '话题采集池（挂同城异业）', items: list.slice(0, 40).map(x => ({ k: x.tag, n: x.n, def: (x.n || 0) >= 2 })) };
    await renderScanCfg();
    if (_kwPopFor !== 'cross') drainToast('话题池回来 ' + _cand.items.length + ' 个，点「同城异业」那一行的「改」进去勾', 'ok');
  };

  

  let _snapList = [];
  let _dayRange = 't';
  const _snapTime = (s) => { const n = Number(s && (s.at || s.ts)); return (Number.isFinite(n) && n > 1000000000000) ? n : 0; };
  const _dayKey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const _mmdd = (t) => { const d = new Date(t); return String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function _dayLabel(key) {
    const now = Date.now();
    if (key === _dayKey(now)) return '今天 ' + _mmdd(now);
    if (key === _dayKey(now - 86400000)) return '昨天 ' + _mmdd(now - 86400000);
    return key.split('-').slice(1).map(x => String(x).padStart(2, '0')).join('-');
  }
  async function loadSnaps() {
    try {
      if (window.chrome && chrome.runtime && chrome.runtime.id === 'demo-page') {
        const r = await fetch('api/exec/notesnap/get', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ all: 1 }),
        });
        const j = await r.json();
        if (j && j.ok && Array.isArray(j.snaps) && j.snaps.length) return j.snaps;
      }
    } catch (_) {}
    try {
      const d = await chrome.storage.local.get('ex_note_snaps');
      return Array.isArray(d && d.ex_note_snaps) ? d.ex_note_snaps : [];
    } catch (_) { return []; }
  }
   
  function _snapKey(s) {
    const nid = String((s && s.noteId) || '').trim();
    if (nid) return 'id:' + nid;
    const t = String((s && s.title) || '').trim();
    if (t) return 't:' + t;
    return 'x:' + ((s && (s.id || s.ts)) || '');
  }
  function _snapStats(list) {
    const latest = {};
    (list || []).forEach(s => {
      const k = _snapKey(s);
      if (!latest[k] || _snapTime(s) >= _snapTime(latest[k])) latest[k] = s;
    });
    const rows = Object.keys(latest).map(k => latest[k]);
    let sent = 0, no = 0;
    const why = {};
    rows.forEach(s => {
      const n = Number(s && s.sent) || 0;
      sent += n;
      if (n <= 0) {
        no++;
        const w = String((s && (s.reason || s.decide)) || '没留原因').trim().replace(/^不评：/, '');
        const k = w.length > 16 ? w.slice(0, 16) + '…' : w;
        why[k] = (why[k] || 0) + 1;
      }
    });
    return { n: rows.length, sent, no, why };
  }
  function _whyPills(why, limit) {
    return Object.keys(why).sort((a, b) => why[b] - why[a]).slice(0, limit || 4)
      .map(k => `<span class="sx-daily-pill">没评 · ${escHtml(k)}${why[k] > 1 ? ' ×' + why[k] : ''}</span>`).join('');
  }
  function _indexSnaps() {
    _snapByNote = {};
    _snapList.slice().sort((a, b) => _snapTime(a) - _snapTime(b)).forEach(s => {
      if (s && s.noteId) _snapByNote['id:' + s.noteId] = s;
      if (s && s.title) _snapByNote['t:' + String(s.title).trim()] = s;
    });
  }
  let _snapByNote = {};
  function _snapForNote(n) {
    if (!n) return null;
    const nid = String(n.noteId || '').trim();
    if (nid && _snapByNote['id:' + nid]) return _snapByNote['id:' + nid];
    const t = String(n.title || '').trim();
    return (t && _snapByNote['t:' + t]) || null;
  }
   
  function _reviewInfo(rev) {
    if (!rev || typeof rev !== 'object') return null;
    const who = rev.matched === 'highv' ? '👑 大V'
      : rev.matched === 'rival' ? '🕵️ 竞对' : '';
    const topic = rev.verdict === 'ignore' ? '⏭ 没话题' : (rev.verdict ? '💬 有话题' : '');
    const ACT = { grab: '抢第一条', comment: '值得评', reply: '只回评论', collect: '只收人', skip: '跳过' };
    const act = rev.fallback ? '没判成·按玩法' : (ACT[rev.action] || (rev.verdict === 'blocked' ? '跳过' : ''));
    const bits = [who, topic, act].filter(Boolean);
    if (!bits.length) return null;
    const tip = [
      who ? (rev.matched === 'highv'
        ? '作者在你盯的大V名单里：整篇按大V口径——先赞同博主再补本行一句，不报店名，不主动捞评论区'
        : '作者在你盯的竞对名单里：这一篇只蹲人，不评论') : '',
      rev.reason ? ('AI 判断：' + rev.reason) : '',
      rev.why ? ('这一篇这么做：' + rev.why) : '',
    ].filter(Boolean).join('\n');
    return { text: bits.join(' · '), tip };
  }
  function _recLine(rec) {
    if (!rec) return '';
    const rv = _reviewInfo(rec.noteReview);
    const badge = rv
      ? `<span class="sx-rv" title="${escAttr(rv.tip)}" style="display:inline-block;margin-right:6px;padding:0 6px;border-radius:6px;background:#eef6fb;color:#0a6b8a;font-size:11px;vertical-align:1px;">${escHtml(rv.text)}</span>`
      : '';
    const n = Number(rec.sent) || 0;
    const reps = Array.isArray(rec.replies) ? rec.replies : [];
    if (n > 0) {
      const txt = String(rec.noteComment || '').trim();
      const first = (reps[0] && String(reps[0].t || '').trim()) || '';
      const said = txt || first;
      const who = (!txt && reps[0] && reps[0].a) ? '@' + reps[0].a + '：' : '';
      const head = txt ? '评了：「'
        : (reps.length > 1 ? '回了 ' + reps.length + ' 条：「' : '回了：「');
      const more = (txt && reps.length) ? ' · 另回 ' + reps.length + ' 人' : '';
      const line = said ? head + escHtml(who + said) + '」' + more : '评了 ' + n + ' 条';
      const tip = [
        rv ? rv.tip : '',
        txt ? '在笔记下评的：' + txt : '',
        reps.length ? '回了评论区：\n' + reps.map(x => '@' + (x.a || '') + '：' + (x.t || '')).join('\n') : '',
      ].filter(Boolean).join('\n') || line;
      return `<div class="sx-rec ok" title="${escAttr(tip)}">${badge}✅ ${line}</div>`;
    }
    const why = String(rec.reason || rec.decide || '没留原因').trim().replace(/^不评：/, '');
    const tipNo = [rv ? rv.tip : '', why].filter(Boolean).join('\n');
    return `<div class="sx-rec no" title="${escAttr(tipNo)}">${badge}没评 · ${escHtml(why)}</div>`;
  }
  async function paintDaily() {
    const box = _sel('sxDaily');
    if (!box) return;
    const had = _snapList.length;
    _snapList = await loadSnaps();
    _indexSnaps();
    if (!had && _snapList.length && !isCfg) { try { render(); } catch (_) {} }   
    const now = Date.now();
    const todayKey = _dayKey(now);
    const todayList = _snapList.filter(s => _snapTime(s) && _dayKey(_snapTime(s)) === todayKey);
    const t = _snapStats(todayList);
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const t0 = now - i * 86400000;
      const k = _dayKey(t0);
      days.push(Object.assign({ key: k, label: _dayLabel(k) }, _snapStats(_snapList.filter(s => _snapTime(s) && _dayKey(_snapTime(s)) === k))));
    }
    const maxN = Math.max(1, ...days.map(d => d.n));
    const maxC = Math.max(1, ...days.map(d => d.sent));
    const weekRows = days.map(d => `
      <tr>
        <td class="d">${escHtml(d.label)}</td>
        <td class="num">${d.n}</td>
        <td><div class="sx-daily-bar"><i style="width:${Math.round(d.n / maxN * 100)}%"></i></div></td>
        <td class="num" style="color:#0a6b8a;">${d.sent}</td>
        <td><div class="sx-daily-bar b"><i style="width:${Math.round(d.sent / maxC * 100)}%"></i></div></td>
        <td style="color:#b45309;">${d.no}</td>
      </tr>`).join('');
    const empty = !_snapList.length;
    box.innerHTML = `
      <div class="sx-daily">
        <div class="sx-daily-h">
          <span>📊 这几天</span>
          ${empty ? '<span class="tag">账从今天开始记（跑过一篇就出现）</span>' : ''}
          <span style="flex:1;"></span>
          <span class="sx-daily-seg">
            <button type="button" data-day="t" class="${_dayRange === 't' ? 'on' : ''}">今天</button>
            <button type="button" data-day="w" class="${_dayRange === 'w' ? 'on' : ''}">近 7 天</button>
          </span>
        </div>
        <div id="sxDailyBody">
          ${_dayRange === 't' ? `
          <div class="sx-daily-num">
            <div class="cell a"><b>${t.n}</b><span>篇处理完</span></div>
            <div class="cell b"><b>${t.sent}</b><span>条评论</span></div>
            <div class="cell"><b style="color:#b45309;">${t.no}</b><span>篇没评</span></div>
          </div>
          ${t.no ? '<div class="sx-daily-why">' + _whyPills(t.why, 4) + '</div>' : (t.n ? '<div class="sx-daily-why"><span class="sx-daily-pill g">今天跑过的都评上了</span></div>' : '')}
          ` : `
          <table class="sx-daily-tbl">
            <thead><tr><th>日期</th><th>处理篇数</th><th></th><th>评论条数</th><th></th><th>没评的篇数</th></tr></thead>
            <tbody>${weekRows}</tbody>
          </table>
          <div class="sx-hint" style="margin:4px 0 0;">只记跑过的篇；更早的日子没有逐篇记录，就是空。</div>
          `}
        </div>
      </div>`;
    box.querySelectorAll('[data-day]').forEach(b => {
      b.onclick = () => { _dayRange = b.getAttribute('data-day'); paintDaily(); };
    });
  }

   
  async function renderLastScan() {
    const sv = _sel('sxScanNote');
    if (!sv) return;
    if (_lastScanInfo) {
      sv.textContent = _lastScanInfo.text;
      sv.style.whiteSpace = 'pre-line';
      sv.style.color = _lastScanInfo.warn ? '#d97706' : '';
      sv.style.display = '';
      return;
    }
    const r = await chrome.runtime.sendMessage({ action: 'drainGetScanCfg' });
    const sm = r && r.ok && r.cfg.lastScanSummary;
    if (!sm) return;
    sv.textContent = `上次扫描：新${sm.foundNew} 并入获客${sm.imported || 0} 补${sm.backfilled} 共${sm.total}`;
    sv.style.display = '';
  }

  

  async function refreshSrcLine() {
    const box = _sel('sxSrcLine');
    if (!box) return;
    let cfg = null;
    try { cfg = await drainGetScanCfg(); } catch (_) {}
    st.cfg = cfg;   
    if (!cfg) { box.innerHTML = ''; return; }
    const pool = (cfg.keywords || []);
    const onN = pool.filter(e => e.on !== false).length;
    let due = 0;
    try { due = drainBuildSources(cfg).length; } catch (_) {}
    box.innerHTML = `📚 词池 ${onN}/${pool.length} 个启用 · 本轮到点 <b style="color:var(--c-brand-text);">${due}</b> 个来源
      ${due ? '' : '<span style="color:#d97706;margin-left:6px;">（还没到点：可在「队列 → ⚙️ 配置」把要跑的类型改成「每轮跑」）</span>'}`;
  }

  if (isCfg) {
    await renderScanCfg();   
    
    const want = _cfgWant;
    _cfgWant = null;
    if (want) {
      if (want === 'topic') await fetchTopicCandidates(); else await fetchAiCandidates();
    }
    return;
  }

   
  await refreshSrcLine();
   
  const waterFold = _sel('sxWaterFold');
  if (waterFold && typeof renderWaterSummary === 'function') {
    waterFold.style.display = '';
    const wBody = _sel('sxWaterBody');
    const wNum = _sel('sxWaterN');
    const paintWaterN = async () => {
      if (!wNum || typeof getWaterLogs !== 'function') return;
      try {
        const logs = await getWaterLogs();
        const t0 = new Date(); t0.setHours(0, 0, 0, 0);
        const n = logs.filter(l => Number(l.ts) >= t0.getTime()).length;
        wNum.textContent = logs.length ? `今天 ${n} 条 · 共 ${logs.length} 条` : '还没有记录';
      } catch (_) {}
    };
    await paintWaterN();
    waterFold.addEventListener('toggle', () => {
      if (!waterFold.open) return;
      if (wBody) renderWaterSummary(wBody);
      paintWaterN();
    });
  }
   
  paintDaily();

  

  let revCtx = null;
  let revBusy = false;
  let revFail = '';
  let revProgress = '';
  let revAutoTried = false;
  const revLoad = async () => {
    if (!window.AcquireReview) { revCtx = null; return; }
    try { window.AcquireReview.injectStyle(); } catch (_) {}
    try { revCtx = await window.AcquireReview.load(); } catch (_) { revCtx = null; }
  };
  const revChanged = async () => {
    await revLoad();
    paintRevTop();
    render();
  };
  const paintRevBar = () => {
    const hint = _sel('sxRevHint');
    const btn = _sel('sxGrade');
    const ready = !!(revCtx && window.AcquireReview);
    const pend = ready ? window.AcquireReview.pending(revCtx) : 0;
    if (hint) hint.textContent = !ready ? '' : (revBusy ? (revProgress ? `AI 正在判 ${revProgress}` : 'AI 正在判…') : (pend ? `${pend} 条待判` : (revCtx.rows3.length ? '都判完了' : '最近 3 天没有记录')));
    if (btn) {
      btn.style.display = ready ? '' : 'none';
      btn.disabled = !ready || revBusy || !pend;
      btn.textContent = revBusy ? 'AI 正在判…' : 'AI 判一遍';
    }
  };
  const paintRevTop = () => {
    if (!revCtx || !window.AcquireReview) return;
    const top = _sel('sxReviewTop');
    if (top) {
      top.innerHTML = window.AcquireReview.topHtml(revCtx, { fail: revFail });
      window.AcquireReview.bindTop(top, revCtx, revChanged);
    }
    const foot = _sel('sxReviewFoot');
    if (foot) foot.innerHTML = window.AcquireReview.versionsHtml(revCtx) || '';
    paintRevBar();
  };
  async function revRunGrade() {
    if (revBusy || !revCtx || !window.AcquireReview) return;
    revBusy = true;
    revFail = '';
    revProgress = '';
    paintRevBar();
    try {
      const res = await window.AcquireReview.grade(revCtx, (done, total) => {
        revProgress = `${done} / ${total}`;
        paintRevBar();
      });
      revFail = res.fail || '';
      if (!res.fail && res.graded) drainToast(`判完了：${res.graded} 条`);
      await revLoad();
    } catch (e) {
      revFail = (e && e.message) || String(e);
    }
    revBusy = false;
    revProgress = '';
    paintRevTop();
    render();
  }
  const revGradeBtn = _sel('sxGrade');
  if (revGradeBtn) revGradeBtn.onclick = revRunGrade;
  await revLoad();

  function render() {
    if (isCfg) return;   
    const lst = notes.filter(n => (st.scenario === 'all' || n.scenario === st.scenario));
    const byType = SCENARIO_DRAIN.map(s => ({ s, n: notes.filter(x => drainScenarioId(x.scenario) === s.scenario).length })).filter(x => x.n > 0);
    const deadN = notes.filter(x => x.dead).length;
    _sel('sxCount').textContent = `共 ${notes.length} 篇` + (byType.length > 1 ? '（' + byType.map(x => x.s.icon + x.n).join(' ') + '）' : '') + ` · 当前 ${lst.length} 篇` + (deadN ? ` · ⛔作废 ${deadN} 篇` : '');
    const rowOf = (n) => {
      const s = drainScenarioDef(n.scenario);
      const dead = !!n.dead;
      
      const j = dead ? { verdict: '⛔ 已作废', tone: 'purple' } : drainJudge(n.scenario, n.signals || {}, { growthDelta: st.growthDelta });
      const sg = n.signals || {};
      const mc = sg.myComment;
      
      const num = (v) => (v == null ? '—' : (Number(v) >= 10000 ? (Number(v) / 10000).toFixed(1).replace(/\.0$/, '') + '万' : v));
      const nv = (v) => (v == null ? '<span class="sx-nums-empty">—</span>' : num(v));
      const cmts = (revCtx && window.AcquireReview) ? window.AcquireReview.rowsOfNote(revCtx, n) : [];
      const mcTxt = (mc && mc.found)
        ? `<span style="color:#0a8f4c;font-weight:600;">第${mc.rank || '?'}位</span>${mc.likes != null ? `<span style="color:#8a8f99;"> 👍${num(mc.likes)}</span>` : ''}`
        : (mc && mc.checked ? '<span style="color:#dc2626;">没找到</span>' : '<span style="color:#c7ccd4;">—</span>');
      const sub = [n.author ? escHtml(n.author) : '', '入列 ' + fmtTime(n.addedAt), n.lastJudgedAt ? '判于 ' + fmtTime(n.lastJudgedAt) : ''].filter(Boolean).join(' · ');
      const rec = _snapForNote(n);
      return `
        <tr${dead ? ' style="opacity:.55;"' : ''}>
          <td class="sx-t-type">
            <select class="sx-chip-sel" data-scenario="${n.id}" style="max-width:62px;" title="笔记类型（决定评论/维护方式）：${escAttr(s.label)}">
              ${SCENARIO_DRAIN.map(d => `<option value="${d.scenario}" ${d.scenario === drainScenarioId(n.scenario) ? 'selected' : ''}>${d.icon} ${DRAIN_TYPE_SHORT[d.scenario] || d.label}</option>`).join('')}
            </select>
            <div class="sx-sub" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="跑法：${escAttr(drainPbTip(n.scenario, st.cfg))}">${escHtml(drainPlaybookLabel(n.scenario))}</div>
          </td>
          <td class="sx-col-note">
            <div class="sx-note-t" title="${escAttr(n.title || '(无标题)')}">${escHtml(n.title || '(无标题)')}</div>
            ${_recLine(rec)}
            <div class="sx-sub sx-sub-row">
              <span class="sx-sub-tx" title="${escAttr(sub)}">${sub}</span>
              <button class="sx-row-del" data-act="drop" data-id="${n.id}" title="从复盘列表移除（只把这条从监控列表拿掉，不删笔记）">✕</button>
            </div>
          </td>
          <td class="sx-t-nums" title="打开这篇时从评论区数到的：点赞 / 一级评论 / 二级评论">
            ${nv(sg.likes)} / ${nv(sg.comments)} / ${nv(sg.subComments)}
          </td>
          <td class="sx-t-judge">
            <span class="sx-judge ${j.tone}" title="${escAttr(dead ? ('已作废：' + (n.deadReason || '标题+作者都搜不到') + ' · ' + fmtTime(n.deadAt)) : j.verdict)}">${j.verdict}</span>
            <div class="sx-sub" title="我的评论（活水：还在不在前排）">我的评论 ${mcTxt}</div>
          </td>
          <td class="sx-t-cmt">${(revCtx && window.AcquireReview) ? window.AcquireReview.cellHtml(revCtx, cmts) : '<div class="sx-cmt-none">—</div>'}</td>
        </tr>`;
    };
    
    const outHtml = (revCtx && window.AcquireReview && st.scenario === 'all')
      ? window.AcquireReview.outsideGroups(revCtx, notes).map(g => {
          const t = g.title || '（未记标题）';
          return `
          <tr style="opacity:.78;background:#fcfcfd;">
            <td class="sx-t-type"><span class="sx-judge purple">池外</span><div class="sx-sub">已移出池子</div></td>
            <td class="sx-col-note">
              <div class="sx-note-t" title="${escAttr(t)}">${escHtml(t)}</div>
              <div class="sx-sub">不在复盘列表 · 最近 3 天 ${g.rows.length} 条</div>
            </td>
            <td class="sx-t-nums"><span class="sx-nums-empty">—</span></td>
            <td class="sx-t-judge"><span class="sx-judge gray">—</span><div class="sx-sub">池外不判活水</div></td>
            <td class="sx-t-cmt">${window.AcquireReview.cellHtml(revCtx, g.rows)}</td>
          </tr>`;
        }).join('')
      : '';
    
    if (!lst.length && !outHtml) { _sel('sxList').innerHTML = '<div class="sx-empty">列表为空<br/>队列按排班扫到笔记后会自动进来。</div>'; paintRevBar(); return; }
    _sel('sxList').innerHTML = `
      <table class="pl-table sx-table">
        <thead>
          <tr>
            <th class="sx-t-type">类型</th>
            <th class="sx-col-note">笔记 · 跑了什么</th>
            <th class="sx-t-nums" title="打开这篇时从评论区数到的：点赞 / 一级评论 / 二级评论">赞/评/回</th>
            <th class="sx-t-judge">判定 · 我的评论</th>
            <th class="sx-t-cmt">我们回的（最近 3 天，摊开）</th>
          </tr>
        </thead>
        <tbody>${lst.map(rowOf).join('')}${outHtml}</tbody>
      </table>`;
    _sel('sxList').querySelectorAll('select[data-scenario]').forEach(sel => {
      sel.onchange = async () => {
        const note = notes.find(n => n.id === sel.getAttribute('data-scenario'));
        if (!note) return;
        note.scenario = drainScenarioId(sel.value);
        await drainSave(notes);
        drainToast('已改为 ' + drainScenarioDef(note.scenario).label);
        render();
      };
    });
    _sel('sxList').querySelectorAll('[data-act]').forEach(btn => {
      btn.onclick = (ev) => {
        const id = btn.getAttribute('data-id');
        const note = notes.find(n => n.id === id);
        if (!note) return;
        const act = btn.getAttribute('data-act');
        if (act === 'drop') { ev.preventDefault(); notes = notes.filter(n => n.id !== id); drainSave(notes); render(); }
      };
    });
    if (revCtx && window.AcquireReview) window.AcquireReview.bindCell(_sel('sxList'), revCtx, revChanged);
    paintRevBar();
  };

  _sel('sxFilter').onchange = (e) => { st.scenario = e.target.value; render(); };
  _drainNotesChanged = (changes, area) => {
    if (area !== 'local' || !changes[DRAIN_KEY] || !container.isConnected) return;
    notes = Array.isArray(changes[DRAIN_KEY].newValue) ? changes[DRAIN_KEY].newValue : [];
    render();
  };
  chrome.storage.onChanged.addListener(_drainNotesChanged);
  notes = await drainLoad();
  paintRevTop();
  render();
   
  if (!revAutoTried && revCtx && !revCtx.readOnly && window.AcquireReview && window.AcquireReview.pending(revCtx)) {
    revAutoTried = true;
    revRunGrade();
  }
  try {
    const result = await chrome.runtime.sendMessage({ action: 'drainImportFound' });
    if (!result || !result.ok) throw new Error((result && result.error) || '后台未返回结果');
  } catch (e) { drainToast('同步获客笔记失败：' + (e.message || e), 'error'); }
}

 
function escHtml(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function escAttr(s) { return escHtml(s); }
function fmtTime(ts) { if (!ts) return '—'; const d = new Date(ts); if (isNaN(d)) return '—'; return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
function drainToast(msg, type) {
  const el = document.createElement('div');
  const bg = { ok: '#059669', warn: '#d97706', error: '#dc2626' };
  el.textContent = msg;
  Object.assign(el.style, { position: 'fixed', bottom: '16px', left: '50%', transform: 'translateX(-50%)', background: bg[type] || '#059669', color: '#fff', padding: '8px 14px', borderRadius: '8px', fontSize: '12px', zIndex: 99999, boxShadow: '0 4px 12px rgba(0,0,0,.15)' });
  document.body.appendChild(el);
  setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 2600);
}

 
async function drainGrabActiveNote() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const tab = tabs && tabs[0];
  if (!tab || !tab.id || !String(tab.url || '').includes('xiaohongshu.com')) return null;
  const m = await drainReadTabMetrics(tab.id);
  const url = (tab.url || '').split('#')[0];
  if (!/\/explore\//.test(url)) return null;
  return Object.assign({ url, title: m.title || '', author: m.author || '' }, m);
}

 
async function drainGrabActiveProfile() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const tab = tabs && tabs[0];
  if (!tab || !tab.id || !String(tab.url || '').includes('xiaohongshu.com')) return null;
  
  const url = String(tab.url || '').split('#')[0];
  if (!/\/user\/profile\//.test(url)) return null;
  let name = '';
  try { const m = await drainReadTabMetrics(tab.id); name = String(m.title || '').trim(); } catch (_) {}
  return { url, name };
}

 
async function drainReadTabMetrics(tabId) {
  const r = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => {
      const q = (s) => { const e = document.querySelector(s); return e ? ((e.getAttribute('content')) || (e.textContent || '')).trim() : ''; };
      const ogTitle = q('meta[property="og:title"]').replace(/ - 小红书.*$/, '').trim();
      const ogDesc = q('meta[property="og:description"]');
      const txt = (document.body && document.body.innerText) || '';
      const num = (re) => { const m = txt.match(re); if (!m || !m[1]) return null; let v = m[1].replace(/,,/g, '') ; const w = v.includes('万') ? 10000 : 1; const n = parseFloat(v) * w; return isNaN(n) ? 0 : Math.round(n); };
      const author = (document.querySelector('meta[name="author"]') || {}).content || '';
      return {
        title: ogTitle || document.title.replace(/ - 小红书.*$/, '').trim(),
        content: ogDesc || '',
        author: (author || '').trim(),
        likes: num(/([\d.,万]+)\s*(赞|次赞|喜欢)/),
        comments: num(/([\d.,万]+)\s*(评论)/),
        collects: num(/([\d.,万]+)\s*(收藏)/),
      };
    },
  });
  const res = r && r[0] && r[0].result;
  return res || {};
}



async function drainReadMyCommentFromTab(tabId, names) {
  const list = (names || []).map(n => String(n || '').trim()).filter(Boolean);
  if (!tabId || !list.length) return null;
  try {
    const r = await chrome.tabs.sendMessage(tabId, { action: 'extractMyComment', names: list });
    if (r && r.ok) {
      return { found: !!r.found, checked: true, rank: r.rank || 0, likes: r.likes != null ? r.likes : null, excerpt: r.excerpt || '', total: r.total || 0, at: Date.now() };
    }
  } catch (_) {}
  return null;
}



async function drainMyAccountNames() {
  try {
    let cfg = null;
    if (typeof Storage !== 'undefined' && Storage && Storage.getConfig) {
      cfg = await Storage.getConfig();
    } else if (typeof readConfigPlain === 'function') {
      cfg = await readConfigPlain();
    } else {
      const resp = await chrome.runtime.sendMessage({ action: 'getConfig' });
      cfg = (resp && resp.config) || null;
    }
    return ((cfg && Array.isArray(cfg.myAccountNames)) ? cfg.myAccountNames : [])
      .map(n => String(n || '').trim()).filter(Boolean);
  } catch (_) { return []; }
}


function drainMergeMyComment(prev, mc) {
  if (!mc) return prev || null;
  if (mc.found || (prev && (prev.seen || prev.found))) mc.seen = true;
  return mc;
}







async function _scanExtractList(tab, url, sortKey) {
  if (!tab) return { notes: [], ok: false, err: '未找到小红书标签页' };
  try {
    await chrome.tabs.update(tab.id, { url });
    await AutoWater._waitForTabLoad(tab.id, 15000);
    await AutoWater._sleep(1300);
    
    if (sortKey && DRAIN_SORT_LABEL[sortKey]) {
      try {
        await AutoWater._send(tab.id, { action: 'applySearchFilter', sortKey }, 8000);
        await AutoWater._sleep(900);
      } catch (fe) {
        console.warn('[截流扫描] 应用排序失败(忽略): ' + sortKey, fe && fe.message || fe);
      }
    }
    let res, triedInject = false;
    try {
      res = await AutoWater._send(tab.id, { action: 'extractSearchResults' }, 15000);
    } catch (e) {
      triedInject = true;
      try { await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] }); } catch (_) {}
      await AutoWater._sleep(800);
      try { res = await AutoWater._send(tab.id, { action: 'extractSearchResults' }, 15000); } catch (e2) { res = null; }
    }
    const notes = (res && res.notes) || [];
    if (!notes.length) {
      return { notes: [], ok: true, err: (triedInject ? '已重注入内容脚本；' : '') + '未提取到笔记（多半是未登录/风控/页面没加载出来）' };
    }
    return { notes, ok: true, err: '' };
  } catch (e) {
    return { notes: [], ok: false, err: e && e.message || String(e) };
  }
}
async function _mergeAutoWaterFound() {
  const st = await Storage.getAutoWaterState();
  const found = (st && st.searchState && st.searchState.foundNotes) || [];
  const result = await handleDrainTrackNotes({ notes: found, onlyNew: true });
  return result.added;
}

 
function _drainMarkDead(note, why) {
  if (!note) return;
  note.dead = true;
  note.deadAt = Date.now();
  note.deadReason = why || '标题+作者都搜不到';
}
function _drainRevive(note) {
  if (!note || !note.dead) return;
  note.dead = false;
  note.deadAt = 0;
  note.deadReason = '';
}



async function _drainOpenNoteViaSearch(tab, note) {
  try {
    const r = await AutoWater._openBySearch(tab, {
      noteId: note.noteId || '', title: note.title || '', author: note.author || '',
    });
    if (!r || !r.ok) return { ok: false, error: (r && r.error) || '打开失败', miss: !!(r && r.miss) };
    if (r.noteId && r.noteId !== note.noteId) { note.noteId = r.noteId; note.url = note.url || ('https://www.xiaohongshu.com/explore/' + r.noteId); }
    
    for (let i = 0; i < 8; i++) {
      await AutoWater._sleep(1000);
      const m = await drainReadTabMetrics(tab.id);
      if (m && m.likes != null) return { ok: true, metrics: m };
    }
    return { ok: false, error: '打开后没读到笔记指标' };
  } catch (e) { return { ok: false, error: (e && e.message) || String(e) }; }
}

async function _scanBackfill(note, tab) {
  try {
    if (!note.noteId && !note.title) return false;
    
    if (typeof AccountGuard !== 'undefined') {
      const g = await AccountGuard.decide('open', 1);
      if (!g.ok) return 'guard';
    }
    const open = await _drainOpenNoteViaSearch(tab, note);
    if (!open.ok) { if (open.miss) _drainMarkDead(note, open.error); return false; }
    if (typeof AccountGuard !== 'undefined') { try { await AccountGuard.spend('open', 1); } catch (_) {} }
    const m = open.metrics;
    const prev = (note.signals && note.signals.likes) || 0;
    note.signals = Object.assign({}, note.signals, m, { delta: (m.likes != null && prev != null) ? (m.likes - prev) : 0 });
    if (m.title) note.title = m.title;
    if (m.author && !note.author) note.author = m.author;
    _drainRevive(note);
    note.missRounds = 0;
    note.lastSeenAt = Date.now();
    note.lastJudgedAt = Date.now();
    return true;
  } catch (e) { return false; }
}



let _drainWriteQueue = Promise.resolve();
function drainUpdateNotes(update) {
  const pending = _drainWriteQueue.then(async () => {
    const notes = await drainLoad();
    const result = update(notes);
    await drainSave(notes);
    return result;
  });
  _drainWriteQueue = pending.catch(() => {});
  return pending;
}
function drainMergeNotes(updates) {
  return drainUpdateNotes(notes => {
    for (const note of updates) {
      const index = notes.findIndex(n => n.id === note.id || (note.noteId && n.noteId === note.noteId));
      if (index < 0) notes.push(note);
      else if ((notes[index].lastSeenAt || 0) <= (note.lastSeenAt || 0)) notes[index] = note;
    }
  });
}
function drainNoteId(url) {
  return (String(url || '').match(/\/(?:explore|note|discovery\/item|search_result)\/([a-f0-9]+)/i) || [])[1] || '';
}


function drainScenarioOfSort(sortKey) { return sortKey === 'latest' ? 'latest' : 'top'; }
async function handleDrainTrackNote(data) {
  const result = await handleDrainTrackNotes({ notes: [data] });
  return result.tracked ? result : { ok: false, error: '缺笔记信息' };
}
async function handleDrainTrackNotes(data) {
  const found = Array.isArray(data.notes) ? data.notes : [];
  if (!found.length) return { ok: true, added: 0, tracked: 0 };
  return drainUpdateNotes(notes => {
    let added = 0, tracked = 0;
    for (const item of found) {
      if (!item) continue;
      const url = String(item.url || '').split('#')[0];
      const noteId = String(item.noteId || drainNoteId(url));
      if (!noteId) continue;
      let note = notes.find(n => (n.noteId || drainNoteId(n.url)) === noteId);
      if (note && data.onlyNew) continue;
      const now = Date.now();
      if (!note) {
        
        const sc = item.scenario ? drainScenarioId(item.scenario)
          : (item.sort ? drainScenarioOfSort(item.sort) : 'latest');
        note = { id: _uid(), scenario: sc, noteId, url: url || ('https://www.xiaohongshu.com/explore/' + noteId), title: '（待抓取标题）', author: '', signals: { rank: 0, delta: 0 }, state: 'monitoring', addedAt: now };
        notes.unshift(note);
        added++;
      }
      note.noteId = noteId;
      if (url && drainNoteId(url) === noteId) note.url = url;
      if (item.title) note.title = item.title;
      if (item.author) note.author = item.author;
      _drainRevive(note);   
      note.signals = note.signals || {};
      if (item.likes != null && item.likes !== '') {
        const text = String(item.likes).replace(/,/g, '');
        const likes = parseFloat(text) * (/万|w/i.test(text) ? 10000 : /k/i.test(text) ? 1000 : 1);
        if (Number.isFinite(likes)) note.signals.likes = Math.round(likes);
      }
      if (item.commentsCount != null) note.signals.comments = item.commentsCount;
      if (item.subCommentsCount != null) note.signals.subComments = item.subCommentsCount;
      note.signals.title = note.title;
      note.lastSeenAt = now;
      note.lastJudgedAt = now;
      note.missRounds = 0;
      tracked++;
    }
    return { ok: true, total: notes.length, added, tracked };
  });
}

async function handleDrainScan(data) {
  
  try {
    if (typeof AccountGuard !== 'undefined') {
      const wall = await AccountGuard.blockAllReason();
      if (wall) return { ok: false, error: '🛡 ' + wall.text };
    }
  } catch (_) {}
  let cfg = await drainGetScanCfg();
  
  if (!(cfg.keywords || []).length && !(cfg.accounts || []).length) {
    const config = await Storage.getConfig();
    const kws = (config.keywords || []).filter(Boolean).slice(0, 10);
    cfg.keywords = (kws.length ? kws : ['金融理财']).map(k => _drainPoolEntry(k));
  }
  const srcs = drainBuildSources(cfg);

  
  const importedWater = await _mergeAutoWaterFound();

  const notes = await drainLoad();
  const seen = new Set();

  
  let tab = await AutoWater._getXhsTab();
  if (!tab) throw new Error('未找到小红书标签页，请先打开一个小红书页面');

  let foundNew = 0, refreshed = 0;
  let allEmpty = 0, anyFail = false;
  let blocked = 0;
   
  const blockWords = (Array.isArray(cfg.blockWords) ? cfg.blockWords : [])
    .map(w => String(w || '').trim()).filter(Boolean);
  const blockHit = (n) => {
    if (!blockWords.length) return '';
    const hay = String((n && n.title) || '') + ' ' + String((n && n.author) || '');
    return blockWords.find(w => hay.indexOf(w) >= 0) || '';
  };
  const detail = [];
  for (let i = 0; i < srcs.length; i++) {
    const src = srcs[i];
    
    try {
      if (typeof AccountGuard !== 'undefined') {
        const g = await AccountGuard.spend('open', 1);
        if (!g.ok) {
          detail.push({ term: src.term, kind: src.kind || 'search', scenario: src.scenario || '', sort: src.sort || '', got: 0, ok: false, err: '🛡 ' + g.text });
          break;
        }
      }
    } catch (_) {}
    const url = src.kind === 'profile'
      ? (String(src.term).startsWith('http') ? src.term : 'https://www.xiaohongshu.com' + String(src.term))
      : DRAIN_SEARCH_URL(src.term);
    const r = await _scanExtractList(tab, url, src.sort);
    const list = r.notes || [];
    if (!r.ok) anyFail = true;
    if (!list.length) allEmpty++;
    const scDef = drainScenarioDef(src.scenario);
    detail.push({ term: src.term, kind: src.kind || 'search', scenario: scDef.scenario, sort: src.sort || '', got: list.length, ok: r.ok, err: r.err || '' });
    for (const n of list) {
      const noteId = n.noteId;
      if (!noteId) continue;
      seen.add(noteId);
      if (blockHit(n)) { blocked++; continue; }
      const key = (x) => x.noteId === noteId || (n.noteId && x.url && x.url.includes(noteId));
      const exist = notes.find(key);
      if (exist) {
        exist.signals = Object.assign({}, exist.signals, { likes: n.likes || exist.signals.likes, rank: exist.signals.rank || 0 });
        if (n.title) exist.title = n.title;
        if (n.author) exist.author = n.author;
        _drainRevive(exist);   
        exist.lastSeenAt = Date.now();
        if (exist.missRounds) { exist.missRounds = 0; }
        refreshed++;
      } else {
        notes.push({
          id: _uid(), scenario: drainScenarioId(src.scenario || 'latest'), noteId, url: n.url || 'https://www.xiaohongshu.com/explore/' + noteId,
          title: n.title || '（待抓取标题）', author: n.author || '',
          signals: { likes: n.likes || 0, rank: 0, delta: 0 }, state: 'monitoring',
          addedAt: Date.now(), lastSeenAt: Date.now(), lastJudgedAt: Date.now(), missRounds: 0,
        });
        foundNew++;
      }
    }
    await drainMergeNotes(notes);
    
    if (src.auto && src.k && src.scenario) {
      cfg.kwRuns[src.k] = Object.assign({}, cfg.kwRuns[src.k] || {}, { [src.scenario]: Date.now() });
    }
  }

  
  let backfilled = 0, missDiscarded = 0;
  const MISS_CAP = 3;
  for (const note of notes) {
    if (note.dead) continue;   
    if (!note.noteId) continue;
    if (seen.has(note.noteId)) { if (note.missRounds) note.missRounds = 0; continue; }
    const okR = await _scanBackfill(note, tab);
    if (okR === 'guard') break;   
    if (okR) { backfilled++; }
    else {
      note.missRounds = (note.missRounds || 0) + 1;
      if (note.missRounds >= MISS_CAP) missDiscarded++;
    }
  }
  await drainMergeNotes(notes);

  cfg.lastScanAt = Date.now();
  let note = '';
  if (foundNew === 0 && !notes.length) {
    note = allEmpty >= srcs.length
      ? '所有来源都未提取到笔记：多半是浏览器未登录小红书，或那个标签页没在有结果的搜索页。请登录后重试。'
      : '没有新笔记（本轮来源已扫描）。详情见下方。';
  }
  cfg.lastScanSummary = { foundNew, refreshed, backfilled, missDiscarded, blocked, total: notes.length, at: Date.now(), detail, note, imported: importedWater };
  if ((data && data.autoScanMin) != null) cfg.autoScanMin = data.autoScanMin;
  await drainSaveScanCfg(cfg);

  return { ok: true, summary: cfg.lastScanSummary };
}

async function handleDrainGetScanCfg() {
  return { ok: true, cfg: await drainGetScanCfg() };
}
async function handleDrainSaveScanCfg(data) {
  const cfg = data && data.cfg;
  if (!cfg || typeof cfg !== 'object') throw new Error('配置格式不对');
  const next = _drainNormalizeScanCfg(cfg);
  next.keywords = (next.keywords || []).filter(e => e && String(e.k || '').trim());
  await drainSaveScanCfg(next);
  return { ok: true, cfg: next };
}





function _drainReplenishDefaults() {
  return {
    
    enabled: false,
    
    strategy: {
      latest: { mode: 'ttl', ttlHours: 24 },
      local: { mode: 'ttl', ttlHours: 24 },
      top: { mode: 'interval', intervalHours: 8 },
      pain: { mode: 'interval', intervalHours: 6 },
      
      rival: { mode: 'interval', intervalHours: 12 },
      highv: { mode: 'always' },
    },
    growthDelta: 50,   
    lastReplenishAt: 0,
    lastReplenishSummary: null,
  };
}
async function drainGetReplenishCfg() {
  const cfg = await drainGetScanCfg();
  const stored = Object.assign({}, cfg.replenish || {});
  delete stored.strategy;   
  

  if (stored.enabled === true && !stored.reEnabled) {
    stored.enabled = false;
    try { await drainSaveReplenishCfg(stored); } catch (_) {}
  }
  return Object.assign(_drainReplenishDefaults(), stored);
}
async function drainSaveReplenishCfg(repl) {
  const cfg = await drainGetScanCfg();
  const next = Object.assign(_drainReplenishDefaults(), repl || {});
  next.strategy = Object.assign({}, _drainReplenishDefaults().strategy);
  next.reEnabled = next.enabled === true;   
  cfg.replenish = next;
  await drainSaveScanCfg(cfg);
  return cfg.replenish;
}

 
function drainDecideOpen(note, now, stratCfg) {
  const last = Number(note.replenishedAt || note.lastSeenAt || 0);
  const mode = (stratCfg && stratCfg.mode) || 'interval';
  const ivMs = ((stratCfg && stratCfg.intervalHours) || 12) * 3600 * 1000;
  const ttlMs = ((stratCfg && stratCfg.ttlHours) || 24) * 3600 * 1000;
  if (mode === 'always') return 'open';
  if (mode === 'ttl') {
    
    if (last > 0 && (now - last) > ttlMs) return 'expire';
    return 'open';
  }
  
  if (last === 0) return 'open';
  return (now - last) >= ivMs ? 'open' : 'skip';
}

 
async function _drainReopenNote(note, tab, myNames) {
  try {
    if (!note.noteId && !note.title) return { ok: false };
    
    if (typeof AccountGuard !== 'undefined') {
      const g = await AccountGuard.decide('open', 1);
      if (!g.ok) return { ok: false, guard: true, error: g.text };
    }
    const open = await _drainOpenNoteViaSearch(tab, note);
    if (!open.ok) { if (open.miss) _drainMarkDead(note, open.error); return { ok: false, error: open.error, miss: !!open.miss }; }
    if (typeof AccountGuard !== 'undefined') { try { await AccountGuard.spend('open', 1); } catch (_) {} }
    const m = open.metrics;
    if (m.author && !note.author) note.author = m.author;
    _drainRevive(note);
    const prev = (note.signals && note.signals.likes) || 0;
    note.signals = Object.assign({}, note.signals, m, { delta: (m.likes != null && prev != null) ? (m.likes - prev) : 0 });
    if (m.title) note.title = m.title;
    
    if (myNames && myNames.length) {
      const mc = await drainReadMyCommentFromTab(tab.id, myNames);
      if (mc) note.signals.myComment = drainMergeMyComment(note.signals.myComment, mc);
    }
    note.replenishedAt = Date.now();
    note.lastSeenAt = Date.now();
    note.lastJudgedAt = Date.now();
    note.missRounds = 0;
    return { ok: true };
  } catch (e) { return { ok: false }; }
}

let _drainReplenishing = false;
async function handleDrainReplenish(data) {
  if (_drainReplenishing) return { ok: true, busy: true };
  
  try {
    if (typeof AccountGuard !== 'undefined') {
      const wall = await AccountGuard.blockAllReason();
      if (wall) return { ok: false, error: '🛡 ' + wall.text };
    }
  } catch (_) {}
  _drainReplenishing = true;
  try {
    let repl = await drainGetReplenishCfg();
    
    if (repl.enabled === false && !(data && data.force)) return { ok: true, disabled: true };
    const strat = repl.strategy || _drainReplenishDefaults().strategy;
    const typeRun = (await drainGetScanCfg()).typeRun || {};
    const notes = await drainLoad();
    const myNames = await drainMyAccountNames();
    const now = Date.now();
    const tab = await AutoWater._getXhsTab();
    let opened = 0, skipped = 0, expired = 0, failed = 0, candidates = 0;
    const seen = new Set(); 

    for (const note of notes) {
      if (note.state === 'expired' || note.is_active === false) continue;
      if (note.dead) { skipped++; continue; }   
      const sc = drainScenarioId(note.scenario || 'latest');
      
      if (typeRun[sc] && typeRun[sc].mode === 'off') { skipped++; continue; }
      const scStrat = strat[sc] || { mode: 'interval', intervalHours: 12 };
      const decision = drainDecideOpen(note, now, scStrat);
      if (decision === 'skip') { skipped++; continue; }
      if (decision === 'expire') { note.state = 'expired'; note.exit_reason = 'no_potential'; note.exitedAt = now; expired++; continue; }
      
      candidates++;
      
      const uniqKey = note.noteId || ('t:' + String(note.title || '').replace(/\s+/g, ''));
      if (!uniqKey || uniqKey === 't:' || seen.has(uniqKey)) { skipped++; continue; }
      seen.add(uniqKey);
      const r = await _drainReopenNote(note, tab, myNames);
      if (r && r.ok) opened++;
      else if (r && r.guard) break;   
      else { note.missRounds = (note.missRounds || 0) + 1; failed++; }
    }
    await drainMergeNotes(notes);

    repl.lastReplenishAt = now;
    repl.lastReplenishSummary = { opened, skipped, expired, failed, candidates, at: now };
    await drainSaveReplenishCfg(repl);

    return { ok: true, summary: repl.lastReplenishSummary };
  } finally {
    _drainReplenishing = false;
  }
}
async function handleDrainGetReplenishCfg() { return { ok: true, repl: await drainGetReplenishCfg() }; }
async function handleDrainSaveReplenishCfg(data) { const repl = await drainSaveReplenishCfg(data && data.repl); return { ok: true, repl }; }






function drainAiKeywordRule(scenario, city, customRule, cfg) {
   
  const own = String(customRule || '').trim();
  if (own) return own;
  const fromPack = drainPbCopy(cfg, scenario, 'wordRule');
  if (fromPack) return fromPack;
  const c = String(city || '').trim() || '（城市没填：先用「本地城市」占位）';
  switch (drainScenarioId(scenario)) {
    case 'latest':
      return '玩法＝本地泛搜索：出「' + c + ' + 本地日常场景」的宽词（如「' + c + ' 周末去哪」「' + c + ' 附近推荐」），每个词都要带「' + c + '」，别带本行品类词。';
    case 'top':
      return '玩法＝TOP搜索：出全国流量的行业词、痛点词、人群词，不用带城市（如「这件事怎么办」），要能搜到高赞笔记。';
    case 'local':
      return '玩法＝同城本业：出「' + c + ' + 本行核心品类」的挑选词（如「' + c + ' 本行品类」「' + c + ' 品类哪家好」），每个词都要带「' + c + '」；也可以出本地同品类的通用叫法，用来找到同行笔记下的人；绝不要编具体品牌名。';
    case 'pain':
      return '玩法＝咨询帖：出求助、避雷口吻的词（求推荐 / 听劝 / 哪家好 / 避雷 / 踩坑），可以不带城市；别出品牌名。';
    case 'cross':
      return '玩法＝同城异业：只出「' + c + ' + 别的行业品类」的词（本地常见的几个异业品类各配一条），每个词都要带「' + c + '」；绝不出本行品类词。';
    case 'rival':
      return '玩法＝同行/竞对：只出「' + c + ' + 同品类门店的通用叫法」5~8 个，纯名字、不带广告词；绝不要编具体品牌名——真正的同行品牌由用户自己往词池里填。';
  }
  return '';
}




function drainStoreRule(store, cfg, opt) {
  const o = opt || {};
  const priv = !!o.private;
  const guide = String(o.guide || '');
  const key = (store === 'identity' || store === 'case' || store === 'store') ? store : 'none';
  const own = String((((cfg || {}).pbStoreRules) || {})[key] || '').trim();
  const L = ['【能提自己到哪一步】'];
  if (own) L.push(own.replace(/^【提店口径】/, '').trim());
  else if (priv) {
    if (key === 'store') L.push('这个号这一趟：私信里对方问起，就可以报自己开的店、说清你怎么做；不报价、不留站外联系方式、不发链接。');
    else if (key === 'case') L.push('这个号这一趟：私信里可以讲自己开店的实情、带过的人、经手的案例——只用人设里写过的，没写过的不编；不报店名、不报价。');
    else if (key === 'identity') L.push('这个号这一趟：私信里可以自然带一句「我是做这行的」，让本地人知道你的身份；但不主动报店名、不报价。');
    else L.push('这个号这一趟：私信里也不提自己做什么、在哪、什么店：先只当一个懂行的本地人说话。');
  } else {
    if (key === 'store') L.push('这个号这一趟：对方明确问起你开的哪家、怎么做，就直接说清自己的店和做法；不写地址、不主动揽客，报价、联系方式、站外链接都不写。前面若写着「不报店」，指的是不主动揽客，问起可以报。');
    else if (key === 'case') L.push('这个号这一趟：可以讲自己开店的实情、带过的人、经手的案例——只用人设里写过的，没写过的一个字不编；不报店名、不说产品、不报价、不留联系方式。前面若写着「不暴露自己是谁／是做什么的」，按这一条：身份和真事可以讲，店名和产品不提。');
    else if (key === 'identity') L.push('这个号这一趟：可以在句尾带一句「我自己开过店／我是做这行的」，让人知道你是同行；不报店名、不说产品、不报价、不留联系方式。');
    else L.push('这个号这一趟：一个字都不提自己做什么、有什么工具、做过什么案例。');
  }
   
  if (!priv && key !== 'none') L.push('这一段禁的是店名、地址、联系方式、具体金额。体验方案、活动默认不提；只有对方主动问了价／地址／怎么报名，才按钩子那段接一句行里的常识（「这种一般都可以约一次，都不贵」），照旧不报店名、不写地址、不留联系方式。'); // 🎣 钩子不算产品／报价（2026-11-20）：不补这句，同屏的「不说产品、不报价」会把体验方案压掉
  if (!priv) L.push('同行在揽客、避雷吐槽的帖子：一句都不提自己，先把他的问题解决。');
   
  if (!priv && guide === 'dm') L.push('对方主动问价格：不报数，先按行里的常识说一句（「这种一般都可以约一次，都不贵，先试试再定」——按钩子里那条政策自己的叫法说，不提金额，也别说「我们这边有…你过来」）；对方还追问，才拿一顿家常饭／一件衣服这种生活开支做参照，一句说完、40 字以内，紧接一句「价格私信里说」；评论里一个具体金额都不许出现。没配钩子就只说「价格私信说」。');
  return L.join('\n');
}



function drainPlaybookDmRule(id, cfg) {
  const own = String(((cfg || {}).pbDm || {})[drainScenarioId(id)] || '').trim();
  if (own) return own;
  const key = drainScenarioId(id);
  return {
    latest: '来源＝本地泛搜索：对方是在同城笔记下留言的本地人。开场聊本地的实情，别报价、别发链接。',
    top: '来源＝TOP搜索：对方是在全国热帖下留言的人，可能不在本地。先接住他评论里的具体问题，别一上来问城市。',
    local: '来源＝同城本业：对方已经在挑、在比较，也可能是在同行笔记评论区看到的。先给一条判断，别主动报店名，绝不提在谁的评论区看到他。',
    pain: '来源＝咨询帖：对方在求助或避雷。先正面回答他问的那件事，再给价值；不推销、不趁机贬低同行。',
    cross: '来源＝同城异业：对方是在别家行业笔记下留言的本地人。从那个具体困扰切进来，别暴露职业。',
    rival: '来源＝同行/竞对：对方是在竞品评论区看到的精准顾客。绝不提「在某某笔记看到你」，用自己踩过的坑破冰。',
    highv: '来源＝大V：对方是在头部博主评论区留言的人。用「赞同＋本行视角」承接，别让人觉得你是在捞人。',
  }[key] || '来源不明的线索：只按对方评论原话自然接话，别猜场景。';
}

function _fillSentiment(pick, data) {
  const product = (data && data.product) || '本产品';
  const cheap = (s) => String(s || '')
    .replace(/\{product\}/g, product)
    .replace(/\{guide\}/g, (data && data.guide) || DRAIN_GUIDE_DEFAULT)
    .replace(/\{title\}/g, (data && data.noteTitle) || '（这篇笔记的主题）')
    .replace(/\{content\}/g, (data && data.noteContent) || '（未提供正文，基于标题发挥）')
    .replace(/\{author\}/g, (data && data.noteAuthor) || '博主')
    .replace(/\{keyword\}/g, (data && data.keyword) || '示例关键词')
    .replace(/\{city\}/g, (data && data.city) || '')
    .replace(/\{region\}/g, (data && data.region) || '')   
    .replace(/\{pain\}/g, (data && data.painText) || (data && data.noteTitle) || '用户正在求助的原文')
    .replace(/\{store_rule\}/g, (data && data.storeRule) || drainStoreRule('none'))
    .replace(/\{persona_block\}/g, (data && data.personaBlock) || '（这个号还没填人设：就按一个懂行的真人说，别装专家、也别说外行话）');
  return cheap(pick);
}



function drainPersonaBlock(config) {
  const p = (config && config.persona) || {};
  const text = String(p.text || '').trim();
  const card = p.card || {};
  const parts = [];
  if (text) parts.push(text);
  else {
    if (String(card.identity || '').trim()) parts.push(String(card.identity).trim());
    if (String(card.proof || '').trim()) parts.push('我的底子：' + String(card.proof).trim());
    if (String(card.stance || '').trim()) parts.push('我的态度：' + String(card.stance).trim());
  }
  if (String(card.taboo || '').trim()) parts.push('我不做的事：' + String(card.taboo).trim());
  return parts.join('\n').slice(0, 1500);
}

 
function drainResolveGuide(config) {
  const p = String(((config && config.product) || {}).guideText || '').trim();
  return p || DRAIN_GUIDE_DEFAULT;
}



function drainHookList(config) {
  const c = config || {};
  if (Array.isArray(c.hooks)) {
    return c.hooks.filter(function (h) {
      return h && (h.type === 'material' || h.type === 'policy' || h.type === 'case') && String(h.name || '').trim();
    });
  }
  const raw = String(((c.product || {}).hook) || '').trim();
  if (!raw) return [];
  const name = raw.replace(/^\s*\d+(?:\.\d+)?\s*(?:元|块)\s*[＝=]?\s*/, '')
    .split(/[，,。；;]/)[0].trim().slice(0, 18) || '销售政策';
  return [{ id: 'legacy', type: 'policy', name: name, body: raw, ratio: 0.3, on: true, legacy: true }];
}
function drainHookAmount(text) {
  const m = String(text || '').match(/(\d+(?:\.\d+)?)\s*(元|块)/);
  return m ? parseFloat(m[1]) : null;
}
function drainHookWord(amount) {
  if (!(amount > 0)) return '几十块钱';
  return amount <= 100 ? '几十块钱' : amount <= 300 ? '一两百块钱' : '几百块钱';
}
 
/* 🤝 本地商家·服务者姿态（2026-11-29 老板定）：评论区不是广告位，是「这一行里干活的人在帮人把问题说明白」。
   四拍骨架＝认问题 → 讲这行一般怎么处理 → 推向就近 → 收在半句人话；措辞全部行业中立，
   自指／就近／体验三个说法从人设卡取（persona.card 的 selfRef、nearby、trial），没填就用通用词，
   换装修、茶叶这类行业同一段话照样成立。所有号默认生效，不设号级开关。 */
/* 这个人设里认得出的「场所」（2026-11-29）：认的是他自己写下的字——场所后缀＋前面那两个字，
   体能馆 / 社区泳馆 / 小公司 / 工地都能认；不内置行业词表，换个行业同一套认法。认不出返回空串，由调用方退回通用说法。 */
function drainVenueWord(config) {
  const p = ((config || {}).persona || {});
  const text = String(p.text || '') + ' ' + String(((p.card || {}).identity) || '');
  const m = text.match(/([一-龥]{1,2})(工作室|俱乐部|琴行|画室|茶室|茶馆|门店|公司|场馆|馆|店|铺)/);
  if (!m) return null;
  const noun = m[1].replace(/[的了家间个这那是在我做好开经营]/g, '') + m[2];
  return { noun: noun, self: '我们' + noun + '里' };
}
function drainIndustryWord(config, key, fallback) {
  const p = ((config || {}).persona || {});
  const card = p.card || {};
  const v = String(card[key] || '').trim();
  if (v) return v;
  /* 人设卡没填这三样，就从这个人自己写的人设正文里认；再认不出才用通用说法 */
  if (key === 'selfRef') {
    const d = (String(p.text || '') + ' ' + String(card.identity || '')).match(/(?:我们|咱)(?:馆|店里|店|铺|工作室|公司|工地|厂|园|行|队|所)里?/);
    if (d) return d[0];
    const venue = drainVenueWord(config);
    return venue ? venue.self : fallback;
  }
  if (key === 'nearby') {
    const venue = drainVenueWord(config);
    return venue ? '就近找个' + venue.noun : fallback;
  }
  if (key === 'trial') {
    const m = (String(p.text || '') + ' ' + String(card.identity || '')).match(/(体验课|试听课|试听|上门量房|量房|看样|试喝|品鉴|试用)/);
    if (m) return '约一次' + m[1];
  }
  return fallback;
}
/* 体验那件事在这个行业怎么叫：人设卡填了就用它，否则从钩子政策名里认（量房／看样／体验课…） */
/* 人设卡里 trial 常写成名词（体验课 / 试喝 / 量房），直接拼进「都可以X」就不成话；统一补成动词短语 */
function drainTrialPhrase(w) {
  const s = String(w || '').trim();
  if (!s) return '约一次';
  return /^(约|先|去|试|到|上门|看)/.test(s) ? s : '约一次' + s;
}
function drainTrialWord(config) {
  const own = drainIndustryWord(config, 'trial', '');
  if (own) return drainTrialPhrase(own);
  const pol = drainHookList(config).filter(function (h) { return h.on !== false && h.type === 'policy'; })[0];
  const nm = pol ? String(pol.name || '') : '';
  if (/量房|上门/.test(nm)) return '约个师傅上门量房';
  if (/看样|样板|样块|样品/.test(nm)) return '约个时间看样';
  if (/试听|体验课|试课/.test(nm)) return '约一节体验课';
  if (/试喝|品鉴|到店|到店尝/.test(nm)) return '约个时间到店试试';
  if (/体验|团购|预约/.test(nm)) return '约一次体验';
  return '约一次';
}
/* 对方是不是主动问过价／地址／怎么报名／有没有体验——只有问过，评论才允许接那句政策 */
function drainAskedPolicy(txt) {
  const s = String(txt || '');
  if (/多少钱|什么价|多少一|价格|报价|怎么报|报名|怎么买|怎么约|在哪|地址|位置|体验|试听|试课|量房|看样|预约/.test(s)) return true;
  /* 求助帖也算问过（2026-11-29 老板定「同城本业降姿态、求助帖就带钩子」）：他在挑在比，可以按行里的常识递一句「先去试一次再定」 */
  return /求推荐|求建议|听劝|怎么办|哪家好|哪家(靠谱|强|好)|避雷|踩坑|有推荐/.test(s);
}
/* 人设卡里「在家／自己先试的动作」：拆成短句，评论第③拍照抄，省得模型自己编动作 */
function drainHomeTryWords(config) {
  const raw = String((((config || {}).persona || {}).card || {}).homeTry || '').trim();
  if (!raw) return [];
  return raw.split(/[、，,；;\/\n]+/).map(function (s) { return s.trim().slice(0, 14); }).filter(Boolean).slice(0, 6);
}
function drainServicePostureBlock(config) {
  const self = drainIndustryWord(config, 'selfRef', '我们这行');
  const near = drainIndustryWord(config, 'nearby', '就近找一家');
  const trial = drainTrialWord(config);
  const home = drainHomeTryWords(config);
  const L = ['【说话的姿态：一条评论按这四拍走】'];
  L.push('你是' + self + '干活的人，在评论区是帮人把问题说明白的，不是来揽客的。姿态放平：既专业又亲切，本地做的是长久生意。');
  L.push('① 认问题：先用对方自己的词把他的情况说一句，让他知道你看懂了，别换成术语、别背书。');
  L.push('② 讲这一行一般怎么处理：这是个什么问题、行里通常怎么看、一般怎么处理，说实在话；可以讲' + self + '遇到的真事，人设里没写过的一律不编。');
  L.push('③ 推向就近：先给不花钱的那半——' + (home.length ? '这些在家、自己先试就行：' + home.join('、') + '（照人设这几条说，别自己另编动作）' : '可以说「有些在家先试一下就行，不用着急花钱」') + '；要看出准结果，建议对方' + near + '当面看一下、比一比，顺手给一把他自己能用的尺——去看的时候盯哪两三件事、怎么算靠谱。');
  L.push('④ 收在半句人话：结尾是一句顺带的提醒或补充。可以自然搭一句（「孩子几岁啦」这种），但别考对方、别布置作业（「你在家试试再告诉我」）、别写「需要的话找我 / 跟我说一声」。');
  L.push('别把话头引回自己家：' + self + '可以说，店名、地址、联系方式一个字不写。要提「可以' + trial + '」这类话，只在对方主动问过之后说，并且说成行里的常识（「这种一般都可以' + trial + '，都不贵」），不说「我们这边有…你过来」。');
  return L.join('\n');
}

function drainHookCommentBlock(config) {
  const trial = drainTrialWord(config);
  const list = drainHookList(config).filter(function (h) { return h.on !== false; });
  const mats = list.filter(function (h) { return h.type === 'material'; });
  const pols = list.filter(function (h) { return h.type === 'policy'; });
  const cases = list.filter(function (h) { return h.type === 'case'; });
  if (!mats.length && !pols.length && !cases.length) return '';
  const lines = [];
  lines.push('【钩子什么时候才带】评论默认一个钩子都不带——不递资料、不讲自家活动、不邀请对方来店里。'
    + '只有对方在这条评论或这篇帖子里主动问了「多少钱 / 在哪 / 怎么报名 / 有没有体验」，才接一句政策，而且要按行里的常识说：'
    + '① 该这么开口：「这种一般都可以' + trial + '，都不贵，先试一次心里有数再定。」'
    + '② 不该这么开口：「我们这边可以' + trial + '，你过来看一下。」——这是揽客，评论里不许出现。'
    + '③ 对方没问：这条只把问题说明白，资料、案例留到私信里再说，别在评论里递。'
    + '④ 同一篇笔记下连评几条：为了带而带不如不带，一条钩子都没有也照常发。');
  if (mats.length) {
    lines.push('【手头的资料】（评论里不主动递；等对方私信开口要了再大大方方给，只提资料本身、不贴全文、不报价）');
    mats.forEach(function (h) {
      const name = String(h.name || '').trim();
      const digest = String(h.digest || '').trim();
      lines.push('· 《' + name + '》' + (digest ? '：' + digest.slice(0, 200) : '') +
        '\n  私信里、对方开口要了才用这种口气：「我这边整理了一份《' + name + '》，需要的话跟我说一声，我发你」；只提资料本身，别把整份内容贴进评论，不报价、不说收费。');
    });
  }
  if (cases.length) {
    lines.push('【能讲的真案例】（用来说明你懂这行，不用来勾人：不带名字、学校、班级、门店和具体数字；评论里不主动举例，也不许拿案例引到课程、价格、报名上）');
    cases.forEach(function (h) {
      const sit = String(h.situation || '').trim();
      const act = String(h.action || '').trim();
      const res = String(h.result || '').trim();
      lines.push('· 【' + String(h.name || '案例').trim() + '】情况：' + sit + (act ? '；怎么处理：' + act : '') + (res ? '；后来：' + res : '')
        + '\n  私信里开口先说「哎，我遇到过一个也这样的」，再把情况和结果压到 40 字上下（怎么处理可以带一句，别整段照念），别引到报名和价格上。');
    });
  }
  if (pols.length) {
    pols.forEach(function (h) {
      const name = String(h.name || '').trim();
      const body = String(h.body || '').trim();
      const word = drainHookWord(drainHookAmount(body));
      lines.push('· 【' + name + '】政策：' + body +
        '\n  只有对方主动问过才接，说成行里的常识、不提金额：「这种一般都可以' + trial + '，都不贵，先试一次再定」——政策里怎么叫就怎么叫（体验课 / 试听 / 量房 / 看样），别硬套「体验课」三个字，也别说「我们这边有…你过来」。' +
        '\n  对方追问价，再用「' + word + '」这类生活对比，一句说完、紧接一句「价格私信里说」；含什么照说；原价现价、团购链接、微信号都不写。');
    });
    lines.push('【这六类对方主动问了必须接话，不能装没看见】问价 / 问体验 / 嫌贵 / 犹豫 / 问报名 / 问地址——'
      + '按上面行业常识那种说法接，先给判断、金额一律模糊；对方没问，这六类一个字都不提。');
  }
  return lines.join('\n');
}
/* 每条评论必须带一个钩子（2026-11-23 定）：AI 自己带了就不动，漏了按帖子内容补一句最贴的 */
function drainHookHasInText(config, text) {
  const t = String(text || '');
  if (!t) return false;
  if (/整理了一份|我整理过|我发你|需要的话我发|要的话说一声|资料/.test(t)) return true;
  if (/案例|带过.*孩子|有个孩子|遇到过一个|接过类似|可以问我|可以找我/.test(t)) return true;
  if (/过来看|来试|来玩|试一次|试听|体验一下|可以来|想来的话|量房|看样/.test(t)) return true;
  const list = drainHookList(config).filter(function (h) { return h.on !== false; });
  return list.some(function (h) {
    const n = String(h.name || '').trim();
    return n && h.type === 'material' && t.indexOf(n) >= 0;
  });
}
function drainHookPick(config, seed, ctx) {
  const list = drainHookList(config).filter(function (h) { return h.on !== false; });
  const pools = {
    material: list.filter(function (h) { return h.type === 'material'; }),
    case: list.filter(function (h) { return h.type === 'case'; }),
    policy: list.filter(function (h) { return h.type === 'policy'; })
  };
  const txt = String(ctx || '');
  let kind = '';
  if (/怕|不敢|哭|坐不住|不想去|抗拒|焦虑|摔|绊|发呆/.test(txt)) kind = 'case';
  else if (/怎么练|方法|选班|报班|选哪|清单|几步|练什么|先报什么|动作|力竭|质量|强度|顺序/.test(txt)) kind = 'material';
  else if (/体验|多少钱|价格|贵|报名|地址|试一试|试课/.test(txt)) kind = 'policy';
  if (!pools[kind] || !pools[kind].length) {
    kind = ['case', 'material', 'policy'].filter(function (k) { return pools[k] && pools[k].length; })[0] || '';
  }
  if (!kind) return '';
  /* 2026-11-29 老板定：评论只允许接政策那一句，资料／案例不再自动往句尾塞（留给私信说） */
  if (kind !== 'policy') return '';
  const arr = pools[kind];
  const v = Math.abs(Number(seed) || 0);
  const _pref = kind === 'material'
    ? (/报班|选班|避坑|试课|教练/.test(ctx) ? /选班|避坑/ : (/在家|平衡|单脚|摔|绊/.test(ctx) ? /在家|平衡/ : null))
    : null;
  const it = (_pref && arr.find(function (x) { return _pref.test(String(x.name || '')); })) || arr[v % arr.length] || arr[0] || {};
  if (kind === 'material') {
    const name = String(it.name || '').trim() || '选班避坑清单';
    const says = [
      '我这边整理了一份《' + name + '》，需要的话我发你',
      '《' + name + '》我这边有整理，要的话说一声',
      '我整理过一份《' + name + '》，想看看可以找我'
    ];
    return says[v % says.length];
  }
  if (kind === 'case') {
    /* 老板 11-21 在钩子页填过真案例（名字＋情况＋结果），以前那三句万能话把它整个盖掉了。
       还得按帖子文字挑最贴的一条：讲跳绳却念「走路稳一些」，一眼就是套的。 */
    const word = String(ctx || '');
    const hit = function (x) {
      const n = String(x.name || '').replace(/\s/g, '');
      const w = String(x.situation || '').replace(/\s/g, '');
      let sc = 0, si = 0;
      for (let i = 0; i + 1 < n.length; i++) if (word.indexOf(n.slice(i, i + 2)) >= 0) sc++;
      for (let i = 0; i + 1 < w.length; i++) if (word.indexOf(w.slice(i, i + 2)) >= 0) si++;
      return sc * 3 + si >= 3 ? sc * 3 + si : 0;
    };
    let pick = it, best = 0;
    arr.forEach(function (x) { const sc = hit(x); if (sc > best) { best = sc; pick = x; } });
    const nm = String(pick.name || '').trim();
    const rs = String(pick.result || '').trim();
    if (!nm) return '';
    const one = '之前带过一个娃，' + nm + '，' + rs + '。你家这个情况可以问我。';
    const says = rs ? (best ? [one, '这种情况我带过，' + rs + '。想知道怎么弄的可以问我。'] : [one])
                    : ['我这边带过' + nm + '的孩子，想怎么弄的可以问我。'];
    return says[v % says.length];
  }
  /* 政策名里可能带金额，只按品类说，绝不把名字整段念出去；说成行里的常识，不用「我们这边有…你过来」那种揽客句 */
  return '这种一般都可以' + drainTrialWord(config) + '，看过再定。';
}
function drainEnsureHookLine(config, copy, seed, ctx) {
  const t = String(copy || '').trim();
  if (!t || drainHookHasInText(config, t)) return t;
  /* 2026-11-29 老板定：对方没主动问过价／地址／怎么报名，一个钩子都不补 */
  if (!drainAskedPolicy(String(ctx || ''))) return t;
  const add = drainHookPick(config, seed, ctx + ' ' + t);
  if (!add) return t;
  /* 上一句以问号收尾时别再补句号：「你家几岁啦？。哎，我这边…」是这么来的 */
  const base = t.replace(/[。！!，,；;、\s～~]+$/, '');
  return base + (/[？?]$/.test(base) ? '' : '。') + add;
}
function drainClipComment(text, max) {
  const s = String(text || '');
  const n = Math.max(1, Math.floor(Number(max) || 300));
  if (s.length <= n) return s;
  const head = s.slice(0, n);
  const cut = Math.max(head.lastIndexOf('。'), head.lastIndexOf('！'), head.lastIndexOf('？'), head.lastIndexOf('…'), head.lastIndexOf('\n'));
  return (cut >= Math.floor(n * 0.6) ? head.slice(0, cut + 1) : head).trim();
}
async function handleDrainComment(data) {
  const sc = (SCENARIO_DRAIN || []).find(s => s.scenario === (data && data.scenario));
  if (!sc) throw new Error('未知截流场景: ' + (data && data.scenario));
  const _pvOnly = !!(data && (data.preview || data.previewOnly));
  const isJudge = !!(data && data.judge);   
  const _pvMat = drainPromptMaterial('note', data || {});
  const config = await Storage.getConfig();
  let store = (data && data.store) || '';
  let talkBlock = '';
  let scanCfg = null;
  let stratRule = '';
  let plan = null;
  try {
    scanCfg = await drainGetScanCfg();
    plan = drainPbPlan(scanCfg, data.scenario);
    if (!store) store = plan.store;
     
    if (!String((scanCfg && scanCfg.city) || '').trim()) store = 'none';
    
    talkBlock = drainTalkBlock(drainPbTalkOf(scanCfg, data.scenario));
    

    stratRule = drainStrategyRule(scanCfg, data.scenario, (data && data.act) || '');
    if (isJudge) stratRule = stratRule.split('\n').slice(1).join('\n');
  } catch (_) {}
  

  const _actNow = String((data && data.act) || '') || (plan && plan.mode) || '';
  if (!isJudge && plan && (_actNow === 'reply' || _actNow === 'people')) {
    const reason = '这个渠道配的是「' + DRAIN_PB_MODE[_actNow] + '」：不在笔记下面评';
    if (_pvOnly) return { ok: true, preview: true, skip: reason, prompts: { system: '', user: '' } };
    await drainPromptSave({ act: 'note', scenario: data.scenario, skip: reason, material: _pvMat });
    return { ok: true, skip: true, comment: '', scenario: data.scenario, verdict: isJudge ? 'none' : undefined, reason: reason };
  }
   
  if (drainScenarioId(data && data.scenario) === 'local' && drainLooksSolicit(data, scanCfg)) {
    const reason = '同行在揽客的帖子：只收人、不留言';
    if (_pvOnly) return { ok: true, preview: true, skip: reason, prompts: { system: '', user: '' } };
    await drainPromptSave({ act: 'note', scenario: data.scenario, skip: reason, material: _pvMat });
    return { ok: true, skip: true, comment: '', scenario: data.scenario, verdict: isJudge ? 'none' : undefined, reason: reason };
  }
  /* 2026-11-28 判「作者自营带货」的两个信号，都从页面来：
     _says＝作者本人在她评论区说过的话（原话摘录），_mch＝这条笔记挂的商品/团购/门店。
     读不到要当成「读不到」说出来，不能悄悄当成「作者没在卖」——那会把首评放出去。 */
  const _clean = (v, n, cap) => (Array.isArray(v) ? v : []).map(s => String(s || '').replace(/\s+/g, ' ').trim())
    .filter(Boolean).slice(0, n).map(s => (cap && s.length > cap) ? s.slice(0, cap) + '…' : s);
  const _says = _clean(data && data.authorSays, 8, 60);
  const _mch = _clean(data && data.commerce, 4, 40);
  const aiCfg = Object.assign({}, config.ai || {}, { maxTokens: 900 });
  if (!_pvOnly && !aiCfg.apiKey && !aiCfg.fallbackApiKey) throw new Error('尚未配置 AI（请在设置里填 API Key）');
  const product = (config.product && config.product.name) || '本产品';
   
  const guide = drainGuideByPlan(scanCfg, data.scenario) || drainResolveGuide(config);
  const payload = Object.assign({}, data, {
    product, guide,
     
    storeRule: isJudge
      ? '提店到哪一步，按这次判出的笔记类型表里那一档来：不提 / 只提身份 / 讲案例 / 可报店名；报价、联系方式、站外链接一律不写。'
      : drainStoreRule(store, scanCfg, { guide: plan ? plan.guide : '' }),
    personaBlock: drainPersonaBlock(config),
  });
  if (!String(payload.city || '').trim()) payload.city = String((scanCfg && scanCfg.city) || '').trim();
   
  const ownPrompt = ((scanCfg || {}).pbPrompt || {})[drainScenarioId(data.scenario)] || {};
  const sysBuiltin = String(ownPrompt.system || '').trim() || sc.system;
  const userBuiltin = String(ownPrompt.user || '').trim() || sc.user;
   
  const personaHead = '【你是谁】\n这个号就是你在打理。下面这段人设就是你的真实身份、经历和立场，不能改、不能演别人：\n'
    + String(payload.personaBlock || '（这个号还没填人设：就按一个懂行的真人说，别装专家、也别说外行话）')
    + '\n人设里写过的经历、数字可以自然用；没写过的一律不许编，别把自己写成顾客、路人或别的职业。';
  const cityLine = (['latest', 'local', 'cross'].indexOf(drainScenarioId(data.scenario)) >= 0 && String(payload.city || '').trim())
    ? '\n你是本地人，就在' + String(payload.city).trim() + '做这一行。' : '';
   
  const tplHasPersona = /\{persona_block\}|【这个账号是谁】/.test(sysBuiltin);
  const tplHasStore = /\{store_rule\}|【提店口径】|【能提自己到哪一步】/.test(sysBuiltin);
  let sysPrompt = tplHasPersona ? '' : (personaHead + cityLine);
  const stratLines = stratRule ? stratRule.split('\n') : [];
  const modeLine = stratLines.shift() || (isJudge
    ? '先判这一篇是什么帖，再按「笔记类型表」里这一类的动作来：评不评、怎么评、能提到哪一步。'
    : '');
  const whoBlock = drainWhoBlock(scanCfg, data.scenario);
  const whoText = whoBlock ? whoBlock.replace('【这个玩法捞谁·为了什么】\n', '') : '';
  sysPrompt += '\n\n【这一趟要干什么】\n' + modeLine;
  if (whoText) sysPrompt += '\n捞谁：' + whoText.replace(/\n/g, ' ');
  sysPrompt += '\n' + _fillSentiment(sysBuiltin, payload);
  if (stratLines.length) sysPrompt += '\n' + stratLines.join('\n');
  sysPrompt += '\n语感：像本人随手打字，不用「首先 / 总之 / 建议收藏」这种腔，不堆四字词。';
  if (!isJudge) sysPrompt += '\n\n' + drainServicePostureBlock(config);
  if (!tplHasStore && !isJudge) sysPrompt += '\n\n' + drainStoreRule(store, scanCfg, { guide: plan ? plan.guide : '' });
  if (talkBlock) sysPrompt += '\n\n' + talkBlock;
  sysPrompt += '\n\n【话术库（每条挑一种说法，整批别一个套路）】\n' + talkStyleCatalog();
  sysPrompt += '\n\n【红线】\n不出现站外平台名、链接、二维码、微信号；不承诺效果（几天见效、涨多少粉）；不贬低同行、不点名别家。';
  const hookBlock = drainHookCommentBlock(config);
  if (hookBlock) sysPrompt += '\n\n' + hookBlock;
  if (isJudge) {
    const relText = data.matched === 'highv' ? '大V（「盯的账号」名单里的头部博主）'
      : data.matched === 'rival' ? '竞对／同行'
      : data.matched === 'selfsell' ? '作者自己在卖货（「盯的账号」名单里标了🧾只拦不盯）'
      : data.matched === 'blocked' ? '她把咱屏蔽了／这篇打不开（名单里标了⛔）' : '普通作者';
    const _hrs = Number(data.publishAt) > 0 ? (Date.now() - Number(data.publishAt)) / 3600000 : null;
    const timeText = (_hrs == null || _hrs < 0) ? '发布时间没读到（不要据此判断新不新）' : ('发布于 ' + _hrs.toFixed(1) + ' 小时前');
    const likes = (data.likes != null && Number.isFinite(Number(data.likes))) ? String(data.likes) : '没读到';
    const cmts = (data.commentsCount != null && Number.isFinite(Number(data.commentsCount))) ? String(data.commentsCount) : '没读到';
    sysPrompt += '\n\n【先判这一篇是什么帖，再按笔记类型决定这篇怎么跑】\n'
      + '类型可以多个（比如既是「求助咨询帖」又是「同城本业」），第一个当主类型；只填这张表里的 id：\n'
      + drainNoteTypeMenuText(scanCfg) + '\n'
      + '多类型同时命中：评论动作跟主类型；提店取最严的一档（不提 < 只提身份 < 讲案例 < 可报店名）；'
      + '只要命中「广告招生帖」（同行/机构发招生广告，但整篇不是纯卖货）就不留言、只收人（comment 留空、verdict="none"）；招聘、纯带货按下面的硬拦走，完全不碰（verdict="blocked"）；只要命中「悲伤纠纷帖」就完全不碰（verdict="blocked"）。\n'
      + '只要命中「作者自营带货」（博主自己在推她的店：她的评论里反复出现同一家店名/地址，或这条笔记挂了商品、团购、门店）→ 首评不发（comment 留空、verdict="none"），'
      + '因为整篇评论区是她的获客门面，咱那条一露面就被她当广告删掉；但评论区里问「哪家／多少钱」的人照样回、照样收。\n'
      + '写 comment 时，「提店到哪一步」以这里判出的那一档为准；上面若给了更宽的说法（比如可报店名），一律按这张表收窄。\n'
      + '判类型只看这篇本身是什么帖，不要因为「是哪个词搜到的」就将就。\n'
      + '\n【这篇要不要评：只看有没有话题，不看新不新、赞多不多】\n'
      + '第一步，硬拦：命中任意一条 → verdict="blocked"，整篇完全不碰（不评、也不收人）：招聘/招人/招商加盟；吵架/维权/纠纷/挂人；悲伤/病痛/事故/悼念；纯带货（通篇卖货、带货链接、没有可聊的内容）。\n'
      + '第二步，看这篇有没有「话题性」——也就是会不会有人接着聊、会不会扩散。满足任意一条就算有话题：\n'
      + '① 求助、求推荐、问价、问哪家好、纠结选哪家（评论区会一起出主意）；\n'
      + '② 避雷、踩坑、吐槽、翻车经历（评论区会跟着倒苦水）；\n'
      + '③ 有争议的观点、站队、地域/行业/育儿/装修上的分歧（评论区会吵起来）；\n'
      + '④ 具体到同城、同小区的真实场景（街坊会接话）；\n'
      + '⑤ 蹭着热点、热门话题、热门标签（正在被大量讨论）；\n'
      + '⑥ 一类人共同的处境：带娃、装修、考试、搬家、上班通勤、养宠（一群人有共鸣）。\n'
      + '第三步，没话题的普通笔记 → verdict="ignore"，整篇跳过：不评论，也不收评论区的人。'
      + '典型是：日常 vlog、晒生活/晒娃/晒吃、博主自己的事/碎碎念、打卡记录、随手拍没有观点的、纯风景/纯自拍。'
      + '拿不准这篇有没有话题时，一律按 ignore 处理，宁可不评。\n'
      + '第四步，有话题怎么评：\n'
      + 'grab＝有话题，而且前排还没定调（没什么评论、或者评论都还很浅）→ 现在就去抢第一条，把位置占住；\n'
      + 'worth＝有话题，评论区已经聊起来了，补一句本行视角还能被看到 → 正常评一句；\n'
      + 'none＝有话题，但跟我们这行没关系，或者话题已经聊死了 → 不评（评论区里的人照收）。\n'
      + '热帖（评论已经很多）只要还有话题，照样评、照样往前排靠；不要因为「人多了」「已经很多人评了」就不评，也不要为了避免重复而不评。\n'
      + '作者是' + relText + '：' + (data.matched === 'highv'
        ? '只借势（赞同＋补一句本行视角），不抢话、不教育博主；内容没得接就 none。'
        : (data.matched === 'rival' ? '一律 none（不评论）。'
          : (data.matched === 'selfsell'
            ? '一律 none、comment 留空（名单里已经记了她自己在卖货，不在她笔记下露面）；但她的评论区里问「哪家／多少钱」的人照样回、照样收——那是她没接住的人。'
            : '按上面正常判断。'))) + '\n'
      + '发布时间、赞数、评论数只是参考，不设任何门槛：发得早不等于该评，发得晚也不等于不该评。\n'
      + 'verdict 是 none / ignore / blocked 时，comment 必须是空字符串。\n'
      + 'comment 只能是要发出去的那句话本身：不许写「这篇/本条/分析/结论/跳过/没必要/不值得」这类判断和解释，不许提 AI、不许说明你为什么写或不写。\n'
      + '输出只给一个 JSON（不要 markdown、不要多余文字）：\n'
      + '{"note_types":["bigv|help|localbiz|localcross|normal|ad|selfsell|sad"],"main_type":"上面第一个","verdict":"grab|worth|none|ignore|blocked","reason":"一句话说清为什么","block":"招聘|纯广告|纠纷|悲伤|纯带货|","comment":"要发的评论；none/ignore/blocked 留空"}';
    sysPrompt += '\n【笔记信息】\n作者：' + (data.noteAuthor || '未知') + '（' + relText + '）\n' + timeText + '\n赞：' + likes + ' · 评论：' + cmts;
    sysPrompt += _says.length
      ? ('\n作者本人在她评论区说过的话（' + _says.length + ' 条，页面原话）：\n' + _says.map(s => '· ' + s).join('\n'))
      : '\n作者本人在她评论区说过的话：这次没读到——别因为「没读到」就判「作者自营带货」，也不排除它，按笔记本身判。';
    sysPrompt += _mch.length
      ? ('\n这条笔记挂着的：' + _mch.join(' / ') + '（挂了商品/团购/门店＝作者自己在卖货的硬证据）')
      : '\n这条笔记挂着的：没读到商品/团购/门店（页面没认出来，不等于没挂）';
  } else {
    sysPrompt += '\n\n【只输出】\n直接返回评论正文，不要解释、不要标题、不要分点。';
  }
  let userPrompt = _fillSentiment(userBuiltin, payload);
  if (!String(payload.city || '').trim()) userPrompt = userPrompt.replace(/^【城市】.*$/gm, '');
   
  if (isJudge) {
    userPrompt = userPrompt.replace(/直接返回[^。\n]*。?/g, '').trim();
    userPrompt += '\n\n【最后一步·只约束回什么格式，不改上面怎么写】'
      + '\n只回一个 JSON 对象，不要 markdown、不要代码块、不要在 JSON 前后写任何字：'
      + '\n{"note_types":["bigv|help|localbiz|localcross|normal|ad|selfsell|sad"],"main_type":"上面第一个","verdict":"grab|worth|none|ignore|blocked","reason":"一句话原因","block":"招聘|纯广告|纠纷|悲伤|纯带货|","comment":"要发的评论；none/ignore/blocked 留空"}'
      + '\nverdict=ignore（没话题的日常帖）时 comment 留空。'
      + '\n写 comment 时仍按【你是谁】的身份说话；这里只约束回什么形状，不推翻上面任何写法要求。';
  }
  if (_pvOnly) return { ok: true, preview: true, comment: '', scenario: data.scenario, prompts: { system: sysPrompt, user: userPrompt } };
  const _t0 = Date.now();
  const r = await AiClient.chatCompletion(aiCfg, sysPrompt, userPrompt);
  const _ms = Date.now() - _t0;
  const _usage = (r && r.usage) || {};
  let text = String((r && r.content) || '').trim();
  let verdict = '', block = '', aiReason = '', noteTypes = [], mainType = '', typePlan = null;
  let autoWatchNote = '';   // 这次自动记进名单的依据（没记就空）——回带给运行时写进日志，别让降级悄悄发生
  if (isJudge) {
    const o = drainParseJudgeJson(text);
    if (o) {
      const v = String(o.verdict || '').trim();
      verdict = ['grab', 'worth', 'none', 'ignore', 'blocked'].indexOf(v) >= 0 ? v : 'none';
      block = String(o.block || '').trim().slice(0, 20);
      aiReason = String(o.reason || '').trim().slice(0, 200);
      noteTypes = (Array.isArray(o.note_types) ? o.note_types : [o.note_types || o.note_type])
        .map(drainNoteTypeId).filter((id, i, a) => id && a.indexOf(id) === i);
      mainType = drainNoteTypeId(o.main_type) || noteTypes[0] || '';
      /* 名单认到的作者不让 AI 改类型：大V＝只借势，竞对＝同行招生（只收人），自营带货＝只回评论区 */
      if (data.matched === 'highv') { noteTypes = ['bigv']; mainType = 'bigv'; }
      else if (data.matched === 'rival') { noteTypes = ['ad']; mainType = 'ad'; }
      else if (data.matched === 'selfsell') { noteTypes = ['selfsell']; mainType = 'selfsell'; }
      else if (data.matched === 'blocked') { noteTypes = ['sad']; mainType = 'sad'; }
      // 页面真读到挂了商品/团购/门店：硬证据，不等 AI 认（补进类型里，由表把动作压成只回评论区）
      else if (_mch.length && noteTypes.indexOf('selfsell') < 0) { noteTypes = noteTypes.concat(['selfsell']); }
      typePlan = drainNoteTypePlan(scanCfg, noteTypes);
      // 表判成自营带货时主类型跟着改：日志里那行要说清「为什么这篇没发首评」，不能留着 AI 那句「普通帖」
      if (typePlan && typePlan.mainType === 'selfsell') mainType = 'selfsell';
      /* 认出来她自己在卖货 → 记进名单（她的笔记不止一篇，下一篇认上人就自动压住，不用再赌 AI 判得一致）。
         依据必须是可以引用的原话或挂载：只有挂载、或她自己说过的那句，才够格进；光「像同行」不记。 */
      if (typePlan && typePlan.mainType === 'selfsell' && data.matched !== 'selfsell' && !_pvOnly) {
        const _ev = []
          .concat(_mch.length ? ['挂了' + _mch.join('、')] : [])
          .concat(_says.length ? ['她自己在评论区说：「' + _says[0].slice(0, 40) + '」'] : [])
          .concat(aiReason ? ['判词：' + aiReason.slice(0, 40)] : []);
        try {
          const aw = await drainAutoWatchAdd('selfsell', { uid: (data && (data.authorUid || data.uid)) || '', name: data.noteAuthor || '', why: _ev.join('；') });
          if (aw && aw.ok && !aw.dup) autoWatchNote = _ev.join('；') || '作者自营带货';
          else if (aw && !aw.ok) autoWatchNote = '没记进名单（' + aw.reason + '），这篇按自营带货处理';
        } catch (_) { autoWatchNote = '名单没写进去（本机写入失败），这篇按自营带货处理'; }
      }
      /* 2026-11-13：这四档不管类型表怎么算，一律完全不碰（AI 判的拦截档说话） */
      if (['招聘', '纠纷', '悲伤', '纯带货'].indexOf(block) >= 0) {
        typePlan = Object.assign({ ids: noteTypes }, typePlan || {}, { mode: 'block', act: '', store: 'none', collect: false });
      }
      text = String(o.comment || '').trim();
    } else {
       
      verdict = 'none';
      aiReason = 'AI 没按格式回，这篇不评（评论区的人照收）';
      text = '';
    }
  }
  text = text.replace(/^(```(?:json|text)?|"""|''')/, '').replace(/(```|"""|''')$/, '').trim();
  text = text.replace(/^["']|["']$/g, '').trim();
  

  if (isJudge && typePlan && typePlan.mode === 'block') {
    const _blk = String(block || '').trim();
    const tName = _blk ? (_blk + '帖') : ((DRAIN_NOTE_TYPE_DEF[typePlan.mainType] || {}).name || '这类帖');
    const reason = tName + '：完全不碰，不评也不收';
    await drainPromptSave({
      act: 'note', scenario: data.scenario, sys: sysPrompt, user: userPrompt,
      raw: text, skip: reason, ms: _ms, tokensIn: _usage.prompt_tokens || 0,
      tokensOut: _usage.completion_tokens || 0, model: aiCfg.model, material: _pvMat,
    });
    return {
      ok: true, skip: true, comment: '', scenario: data.scenario,
      verdict: 'blocked', block: block || '', reason: reason,
      ms: _ms, tokensIn: _usage.prompt_tokens || 0, tokensOut: _usage.completion_tokens || 0,
      prompts: { system: sysPrompt, user: userPrompt },
      noteType: mainType, noteTypes: noteTypes, mainType: mainType,
      typeMode: 'block', typeAct: '', typeStore: 'none', typeCollect: false,
    };
  }
  if (isJudge && typePlan && typePlan.mode === 'silent') {
    const tName = (DRAIN_NOTE_TYPE_DEF[typePlan.mainType] || {}).name || '这类帖';
    const reason = tName + '：不留言，只收人';
    await drainPromptSave({
      act: 'note', scenario: data.scenario, sys: sysPrompt, user: userPrompt,
      raw: text, skip: reason, ms: _ms, tokensIn: _usage.prompt_tokens || 0,
      tokensOut: _usage.completion_tokens || 0, model: aiCfg.model, material: _pvMat,
    });
    return {
      ok: true, skip: true, comment: '', scenario: data.scenario,
      verdict: 'none', block: block || '', reason: reason,
      ms: _ms, tokensIn: _usage.prompt_tokens || 0, tokensOut: _usage.completion_tokens || 0,
      prompts: { system: sysPrompt, user: userPrompt },
      noteType: mainType, noteTypes: noteTypes, mainType: mainType,
      typeMode: 'silent', typeAct: 'people', typeStore: 'none', typeCollect: typePlan.collect,
    };
  }
   
  if (isJudge && verdict === 'ignore') {
    const reason = aiReason || '这篇没话题：不评，也不收人';
    await drainPromptSave({
      act: 'note', scenario: data.scenario, sys: sysPrompt, user: userPrompt,
      raw: text, skip: reason, ms: _ms, tokensIn: _usage.prompt_tokens || 0,
      tokensOut: _usage.completion_tokens || 0, model: aiCfg.model, material: _pvMat,
    });
    return {
      ok: true, skip: true, comment: '', scenario: data.scenario,
      verdict: 'ignore', block: block || '', reason: reason,
      ms: _ms, tokensIn: _usage.prompt_tokens || 0, tokensOut: _usage.completion_tokens || 0,
      prompts: { system: sysPrompt, user: userPrompt },
      noteType: mainType, noteTypes: noteTypes, mainType: mainType,
      typeMode: 'ignore', typeAct: '', typeStore: 'none', typeCollect: false,
    };
  }
  
  
  const looksMeta = drainLooksMetaText(text);
  const verdictAllows = !verdict || verdict === 'grab' || verdict === 'worth';
  if (looksMeta || !verdictAllows) {
    const reason = !verdictAllows
      ? (aiReason || 'AI 判断这篇不值得评论')
      : 'AI 想解释，没发（没有可发的评论正文）';
    await drainPromptSave({
      act: 'note', scenario: data.scenario, sys: sysPrompt, user: userPrompt,
      raw: text, skip: reason, ms: _ms, tokensIn: _usage.prompt_tokens || 0,
      tokensOut: _usage.completion_tokens || 0, model: aiCfg.model, material: _pvMat,
    });
    return {
      ok: true, skip: true, comment: '', scenario: data.scenario,
      verdict: isJudge ? (verdict || 'none') : undefined, block: block || '', reason: reason,
      noteType: isJudge ? mainType : undefined, noteTypes: noteTypes, mainType: mainType,
      typeMode: typePlan ? typePlan.mode : '', typeAct: typePlan ? typePlan.act : '',
      typeStore: typePlan ? typePlan.store : '', typeCollect: typePlan ? typePlan.collect : null,
      autoWatch: autoWatchNote,
      ms: _ms, tokensIn: _usage.prompt_tokens || 0, tokensOut: _usage.completion_tokens || 0,
      prompts: { system: sysPrompt, user: userPrompt },
    };
  }
  let used = drainFuzzyAmounts(drainClipComment(text, 300), config);
  if (used) {
    used = drainEnsureHookLine(config, used, Number(data && data.index) || 0,
      String((data && data.noteContent) || '') + ' ' + String((data && data.noteTitle) || ''));
  }
  await drainPromptSave({
    act: 'note', scenario: data.scenario, sys: sysPrompt, user: userPrompt,
    raw: text, used: used, ms: _ms, tokensIn: _usage.prompt_tokens || 0,
    tokensOut: _usage.completion_tokens || 0, model: aiCfg.model, material: _pvMat,
  });
  return {
    comment: used, scenario: data.scenario,
    verdict: isJudge ? verdict : undefined, block: block || '', reason: aiReason,
    noteType: isJudge ? mainType : undefined, noteTypes: noteTypes, mainType: mainType,
    typeMode: typePlan ? typePlan.mode : '', typeAct: typePlan ? typePlan.act : '',
    typeStore: typePlan ? typePlan.store : '', typeCollect: typePlan ? typePlan.collect : null,
    autoWatch: autoWatchNote,
    ms: _ms, tokensIn: _usage.prompt_tokens || 0, tokensOut: _usage.completion_tokens || 0,
    prompts: { system: sysPrompt, user: userPrompt },
  };
}