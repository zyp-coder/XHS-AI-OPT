/**
 * topic-table.js — 行业选题表（账号资料里选一个行业 → 「笔记规划」直接出这张表）
 *
 * 和 tmp/nc-demo/gen.mjs 同一份数据、同一套口径：
 *   一组 → 这一组为的是什么（喂提示词）；一条 → 标题 + 形态 + 写法。
 *   形态只有三种：视频（素材剪辑）/ 图文（多图解析）/ 长文。
 *   出口跟着写法走（2026-11-09 晚老板拍）：清单→长文、对比/问答→图文、案例·讲故事→视频。
 *   写法先按组定主写法，再按题形改第二写法；换一个写法＝另一篇（出口跟着一起换）。
 *
 * 纯数据 + 纯函数：popup（script）与 background（importScripts）共用。
 */

var TopicTable = (function () {
  const CARRIERS = {
    video: { name: '视频', why: '这条有必须看动作、看现场、听当事人说的东西，写成字读者学不会' },
    image: { name: '图文', why: '这条要几张图摆开对照，一屏一个点，能存下来照着比' },
    long: { name: '长文', why: '这条要连着讲好几层（多个阶段、合同条款、整份账），图说不完' },
  };
  const CARRIER_ORDER = ['video', 'image', 'long'];
  /* 排产表结构版本：老表读的时候当旧的，最近一次生成时重排（写过的照旧保留） */
  const PLAN_VERSION = 6;   /* v6：出口跟着写法走（清单→长文、对比/问答→图文、案例讲故事→视频）（2026-11-09 晚）；v5：知识题一律图文；v4：只出知识＋案例 */
  /* 抖音 / 视频号只出视频；小红书出口跟着写法走（清单→长文、对比/问答→图文、案例讲故事→视频） */
  const VIDEO_PLATFORMS = { douyin: 1, dy: 1, channels: 1, sph: 1 };

  /* 写法收到五种（2026-11-06 老板拍）：清单 / 对比 / 讲故事 / 问答 / 吐槽。
     旧的对照表、纠错并进「对比」，测评并进「问答」，现场记录并进「讲故事」——
     41 条题的 form 键不改，读的时候用 FORM_ALIAS 折过来。
     每种写法三样东西：
       look＝一眼看懂「这么写长什么样」（选题时要给他看的那一行）
       why ＝什么题适合这么写（换一个写法时给的理由）
       img ＝这套图怎么出（card＝信息卡，不是照片；none＝这篇不出卡片图，清单走长文；不带＝按正文切分幕） */
  const FORMS = {
    list: { name: '清单',
      look: '给你一份能照着做的单子，看完能直接拿去用',
      why: '这题本身就是几个能数出来的点，列成单子最省事',
      /* 清单不出卡片图（2026-11-06 老板拍）：清单是长文，一条一条讲透；只有题本身是动作演示时才走视频 */
      img: { mode: 'none', roles: [] },
      rule: [
        '- 第一句说清「看完你能拿到什么」：几条、每条管什么用。',
        '- 主体一条一条给，一条一个独立的意思，不许两条讲同一件事。',
        '- 每一条都要能被读者直接拿去用（说清在哪儿做、做多久、看什么）。',
        '- 条数就按选题里的那个数字来，不多不少。',
      ].join('\n') },
    compare: { name: '对比',
      look: '一个维度一张表，几个选项横着比；最后一张告诉你「你这种情况就选这个」',
      why: '这题是在几个东西之间比，把维度拆开一维一张，读者一眼能选',
      /* 对比（2026-11-07 老板照 demo 拍）：一个维度一张表（2~4 张）＋最后一张怎么选；
         一张表里横着是几个选项、竖着是这个维度下的几个角度，左上角那一格空着 */
      img: { mode: 'card', roles: ['封面', '维度页', '怎么选页'], dyn: 'cmp' },
      rule: [
        '- 第一句把要比的东西和要比的几个维度摆出来：比谁、比哪几项，直接说「差在哪」。',
        '- 正文按维度一段一段比：一个维度一段，把几个选项在同一维度下横着比，落到具体怎么算（次数 / 时长 / 谁带 / 能不能停）。',
        '- 每个选项在同一维度下都要有具体值或具体做法，不许一边有数、一边只有形容词。',
        '- 必须给出判断条件：什么情况选哪个，用「你要是……就选……」说清，不许「看情况」「因人而异」和稀泥。',
        '- 结尾就收在这句判断上，不再总结、不再劝。',
      ].join('\n') },
    story: { name: '讲故事',
      look: '一个人的一件真事，按发生顺序讲下来',
      why: '这题底下有一件完整的真事，直接讲出来最有说服力',
      img: { mode: 'scene', roles: [] },
      rule: [
        '- 第一句就把人放进去：谁、什么时候、当时在干什么。不许先讲道理。',
        '- 主体按发生顺序讲，必须有具体的动作和一个细节（一句对话 / 一个表情 / 一个数字）。',
        '- 只讲这一件事，不许中途转去讲方法、讲道理。',
        '- 结尾可以有一句自己的感受，但不许升华成「所以大家一定要……」。',
        '- 不许添加真事里没有的人物关系、时间、情节转折。',
      ].join('\n'),
      variants: {
        /* 老的「现场记录」：按时间记现场，不下结论 */
        record: { name: '现场记录', look: '当天现场按时间记下来，不总结、不下结论',
          img: { mode: 'scene', roles: [] },
          rule: [
            '- 第一句报时间、地点、正在发生的事（「周末早上七点五十，门口已经站了六个人」）。',
            '- 主体按时间顺序往下记，写具体动作、声音、数量，允许写不顺的那部分。',
            '- 不总结、不升华、不加评论——让读者自己看出来你在干什么。',
            '- 结尾就停在最后一个动作或那句话上。',
          ].join('\n') },
      } },
    qa: { name: '问答',
      look: '封面先把问题全摊开，一个问题两张（问题和解法），最后一张告诉你怎么判断',
      why: '这题就是读者最常问的那几句，按问答写最对味',
      /* 问答按问题数出页（2026-11-06 老板拍）：封面把这一篇要答的问题全部列上；
         一个问题两张——问题页（问题＋原因）＋解法页（结论＋步骤），2~3 个问题；最后一张总结（碰到什么｜怎么判断｜怎么解决）。
         老的「测评」并进问答，不再单列 */
      img: { mode: 'card', roles: ['封面', '问题页', '解法页', '总结页'], dyn: 'q' },
      rule: [
        '- 第一句就是读者最常问的那一句原话，加引号。',
        '- 一篇讲 2~3 个问题，一个问题讲透，别凑成连环问答。',
        '- 每个问题先把问题说清、再讲为什么会这样；原因要落到人身上的具体表现，不写泛泛的可能性。',
        '- 每个问题后面紧跟解法：先一句结论（能 / 不能 / 先做哪一步），再给 2~3 步当天能照做的动作。',
        '- 收在一个今天回家就能做的动作上。',
      ].join('\n') },
    rant: { name: '吐槽',
      look: '一句不讨喜的实话，落到具体发生过的事上',
      why: '这题适合用平语气说句实话，不绕弯、不劝人',
      img: { mode: 'scene', roles: [] },
      rule: [
        '- 第一句就说一句不讨喜的实话，语气越平越好，不许提高音量。',
        '- 主体一条一条说，每条都要落到一件具体发生过的事上（谁、什么情况），不许纯发议论。',
        '- 不许地图炮（「现在的家长都……」），不许点名具体的人。',
        '- 收在自己的做法上：我遇到这种怎么办——是态度，不是教别人做人。',
      ].join('\n') },
  };
  const FORM_ORDER = ['list', 'compare', 'story', 'qa', 'rant'];
  /* 老键 → 新写法 + 版本：老数据不重写，读的时候折过来 */
  const FORM_ALIAS = { table: 'compare', fix: 'compare', log: 'story', check: 'qa' };
  const FORM_VARIANT = { table: 'dim', fix: 'wrong', log: 'record', check: 'check' };

  /** 出口只认写法（2026-11-09 老板拍）：清单＝长文、对比 / 问答＝图文、讲故事＝视频；
   *  载体是视频的题（案例）一律视频，视频平台一律视频。载体只兜底「这题主打什么」，不再直接当出口。 */
  function outFor(carrier, form, platform) {
    if (isVideoPlatform(platform)) return 'video';
    const c = String(carrier || '');
    if (c === 'video') return 'video';
    if (c === 'long') return 'long';
    const fi = formInfo(form || 'list');
    return (fi && fi.img && fi.img.mode === 'none') ? 'long' : 'image';
  }
  /** 这条题能出的口：出口跟着写法走，一种写法只有一个口 */
  function carriersForForm(form, carriers) {
    const src = (Array.isArray(carriers) && carriers.length) ? carriers : ['image'];
    return [outFor(src[0], form)];
  }
  /** 换写法时把出口一起收口：出口只由写法决定，载体用题上第一个 */
  function carrierForForm(form, carrier, carriers) {
    const src = (Array.isArray(carriers) && carriers.length) ? carriers : [carrier || 'image'];
    return outFor(src[0], form);
  }
  function isVideoPlatform(platform) { return !!VIDEO_PLATFORMS[String(platform || '')]; }
  /** 这条题在某个平台能出哪些口：题上第一个载体 + 写法；视频平台一律视频 */
  function outletsFor(carriers, form, platform) {
    if (isVideoPlatform(platform)) return ['video'];
    const src = (Array.isArray(carriers) && carriers.length) ? carriers : ['image'];
    return [outFor(src[0], form)];
  }
  /** 默认出口＝写法定的那一种；视频平台一律视频 */
  function defaultCarrierFor(carriers, form, platform) {
    if (isVideoPlatform(platform)) return 'video';
    const src = (Array.isArray(carriers) && carriers.length) ? carriers : ['image'];
    return outFor(src[0], form);
  }
  /** 用户选的出口不再单独生效：出口跟着写法走（老档里的 image 也按写法折成 long） */
  function resolveCarrierFor(carriers, form, platform, chosen) {
    return defaultCarrierFor(carriers, form, platform);
  }

  const CARRIER_RULES = {
    long: [
      '【载体：长文】',
      '- 开头一句给结论：这篇能帮读者解决什么，不铺垫。',
      '- 主体分节，每节一个小标题，一节讲透一个点。',
      '- 每节要有「为什么」和「怎么做」，不许只列结论。',
      '- 800~1500 字，宁可短而完整，不许为凑长度重复。',
    ].join('\n'),
    image: [
      '【载体：图文】',
      '- 第一句要能直接当封面标题：≤14 字，狠、具体、一眼看懂。',
      '- 正文 150~350 字，按屏分句，一屏一个点。',
      '- 每屏不超过 28 字，口语，不写长句——图上印的就是这几句。',
      '- 收在一句能被截图转发的话上。',
    ].join('\n'),
    video: [
      '【载体：视频口播稿】',
      '- 前 3 秒一句话：问题或冲突，必须是能念出来的口语。',
      '- 之后每句一个信息点，一句不超过 20 字，短句，能直接念。',
      '- 全篇必须写满 200~350 字（约 45~90 秒），不够就把这件事的来龙去脉讲透，不许写几句就收。',
      '- 每句话都要有画面感（能配上素材画面），不写抽象形容词。',
      '- 收在一句行动指令或一个反问上。',
    ].join('\n'),
  };

  /* 载体 × 平台的字数区间（取严的那条；prompt 与成稿后的长度检查共用一份） */
  const LEN = {
    xhs: { long: [800, 1500], image: [150, 350], video: [200, 350] },
    dy: { video: [200, 400], image: [150, 350], long: [800, 1500] },
    sph: { video: [150, 300], image: [150, 350], long: [800, 1500] },
  };
  const PLATFORM_RULES = {
    xhs: { name: '小红书', title: '标题 ≤20 字（含标点），6 条不同钩子', tag: '5~8 个话题，不带#', len: '' },
    dy: { name: '抖音', title: '标题 ≤30 字，带钩子，6 条', tag: '5~8 个话题', len: '台词总长 200~400 字，前 3 秒必须抓住人，节奏比小红书快' },
    sph: { name: '视频号', title: '标题 ≤20 字，稳一点，别用夸张钩子，6 条', tag: '3~5 个话题', len: '台词 150~300 字，语气更平实，像跟熟人说话' },
  };

  /* 组 → 现有五条线里的哪一条（发笔记 ④ 的线×写法界面还要认它，别让这套表把老界面弄坏） */
  const TYPE_OF_GROUP = { k1: 'howto', k2: 'howto', k3: 'howto', k4: 'howto', k5: 'howto', d1: 'tale', d2: 'tale', d3: 'case', d4: 'howto', d5: 'tale' };
  /* 日常只发两类（2026-11-09 老板拍）：知识（k1~k5）＋案例（d3）。
     人设 / 本地场景 / 纯过程 / 资料测评四组下架——题不再出，组名和写法还留着：
     旧排班格、旧稿标签要靠这些字认。 */
  const GROUPS_OFF = { d1: 1, d2: 1, d4: 1, d5: 1 };
  /* 知识只这三种讲法；讲故事 / 吐槽只作案例内部口径，不进知识选题的写法菜单 */
  const KNOWLEDGE_FORMS = ['list', 'compare', 'qa'];
  /* 新写法 → 现有写法键 */
  const KIND_OF_FORM = { list: 'list', table: 'calc', fix: 'pitfall', compare: 'calc', story: 'scene', rant: 'rant', log: 'scene', qa: 'qna', check: 'pitfall' };

  /* ══════════════════════════════════════════════════════════
     一、儿童体适能
     ══════════════════════════════════════════════════════════ */
  const FITNESS = {
    key: 'fitness', name: '儿童体适能',
    account: {
      industry: '儿童体适能',
      aw: '家长',
      persona: `我在这个片区开了一家儿童体适能馆，到今年第六年，带过的孩子有八百多个，3 岁刚会跑的到 14 岁准备中考体育的都有。
我是体育教育出身，在小学代过两年体育课，后来发现很多孩子的问题不是不练，是练错了方向，才出来自己开馆。
我们馆不做那种让孩子在垫子上疯跑的课。我更在意一个孩子敢不敢、稳不稳、坐不坐得住——这三样有了，动作自然就好看。`,
      bio: '这个片区 · 第 6 年 · 带过 800+ 个孩子',
      loc: { city: '成都', district: '高新区', poi: '儿童体适能馆' },
      proof: ['体育教育出身，代过两年小学体育课', '带过 800 多个孩子', '自己开馆第 6 年', '馆里的课全程录像，每节课后回放'],
      taboo: ['不做医疗诊断，不说「治好 / 矫正」', '不贬低同行和家长', '不编具体孩子姓名、幼儿园、小区', '不承诺「多久见效」'],
      audience: '3–12 岁孩子的家长，妈妈居多，30–42 岁；不少是孩子在幼儿园被老师说「坐不住、含胸、不合群」之后找过来的',
      kb: `【3–6 岁基础动作】
这个阶段练的是底子：走、跑、跳、钻、爬、投、接、踢。
能对照的几条：3–4 岁会双脚离地跳、会单脚站 3 秒左右；4–5 岁会单脚跳、会接反弹球；5–6 岁会连续跳绳、单脚站 8–10 秒、能双脚交替下楼梯。
这些做不到不算「发育迟缓」，但说明这一块练得少，可以在家补。

【体态】
含胸驼背常见三个来源：一是久坐、书包重，胸前肌肉紧、后背肌肉弱；二是视力问题导致头前伸；三是核心力量不足，站一会儿就往下塌。
不是所有驼背都能靠练解决——脊柱侧弯、结构性后凸要去医院，练不管用。自己先看：让孩子弯腰双手下垂，两侧背部是不是一样高。

【感统】
「感统失调」不是一个诊断名词，家长常说的多指前庭、本体、触觉这几块反应异常。
常见信号：怕荡秋千、怕被举高；老撞东西、用力过猛；挑食、怕理发剪指甲；坐不住、爱转圈；写字用力过重或过轻。
有一条不等于失调，要看是不是持续、是不是影响生活。

【训练量】
学龄前每天累计 3 小时活动，其中 1 小时是中高强度（跑跳、攀爬）。
中高强度的判断标准：孩子会出汗、呼吸变快、说话有点接不上。

【常见误区】
1. 把「孩子在动」当成「练到了」——疯跑半小时，心率没上去、动作没质量，等于没练。
2. 过早做专项（5 岁前练单一项目），基础动作没铺开，后面容易受伤。
3. 用「坐不住」当多动症——先看是不是运动量不够、是不是坐的时间太长。
4. 只练大肌肉不练稳定——核心和肩背稳定不够，动作再花也是散的。
5. 每天练很久但都是同一套——动作多样性比时长更重要。`,
    },
    groups: [
      { id: 'k1', name: '自查与判断类', goal: '收藏最高的一组' },
      { id: 'k2', name: '家庭训练类', goal: '转发最多——家长会转给另一半' },
      { id: 'k3', name: '选课避坑类', goal: '家长之间传得最快' },
      { id: 'k4', name: '年龄规划类', goal: '长尾搜索多' },
      { id: 'k5', name: '运动常识类', goal: '破除谣言，转发高' },
      { id: 'd1', name: '过程和训练方式类', goal: '体适能最强的一组' },
      { id: 'd2', name: '教练人设类', goal: '建立「这个人懂孩子」' },
      { id: 'd3', name: '案例类', goal: '讲变化，不给结论' },
      { id: 'd4', name: '资料与测评类', goal: '整份直接给，不用留话' },
      { id: 'd5', name: '本地场景类', goal: '必须带城市、区' },
    ],
    topics: [
      { id: 'f1', gid: 'k1', title: '孩子体质差不差，看这 4 个表现', carriers: ['image'], form: 'list', forms: ['list', 'table', 'fix'],
        brief: '四个在家就能看的表现，看完能自己判断个大概',
        fact: '上个月一个妈妈带孩子来，说「他就是不如别人家孩子有劲」。我没急着测，先让她在边上看着：我让孩子单脚站、往前跳、接球、爬上低跳箱，四个动作走一遍，我心里就有数了。她看完说的第一句是：原来不是没劲，是不会用。' },
      { id: 'f2', gid: 'k1', title: '3–6 岁该会哪些动作，对照这张表看看', carriers: ['image'], form: 'table', forms: ['table', 'list'],
        brief: '按年龄列成一张表，家长对着自己孩子看',
        fact: '上周有个 4 岁半的孩子来试课，妈妈说他「什么都慢半拍」。我让他单脚站，站了 2 秒就倒；让他接我抛的皮球，五次里接住一次。我没急着下结论，先问了一句：他平时在家里跳得多吗？妈妈说家里是瓷砖地，怕摔，基本不让跳。' },
      { id: 'f3', gid: 'k1', title: '孩子总含胸驼背，可能不是坐姿问题', carriers: ['image'], form: 'fix', forms: ['fix', 'list'],
        brief: '驼背的三个来源，坐姿只是其中一个',
        fact: '前两周一个五年级孩子的妈妈来找我，说孩子坐姿已经纠正半年了，还是驼。我让他背对墙站直、后脑贴墙，他站了不到一分钟肩膀就塌下来——这不是故意坐歪，是后背那两片肌肉根本撑不住。' },
      { id: 'f4', gid: 'k1', title: '孩子坐不住，先别急着说「多动」', carriers: ['image'], form: 'fix', forms: ['fix', 'story'],
        brief: '先分清是运动量不够、坐太久，还是真的需要看医生',
        fact: '有个家长带 5 岁男孩来，说幼儿园老师让去看看是不是多动症。我先问了一句：他每天在外面跑多久？妈妈说，除了幼儿园那半小时，回家基本是坐着看平板。我们课上让他连跑带跳四十分钟，下课他自己坐着拼了二十分钟积木。' },
      { id: 'f5', gid: 'k1', title: '感统失调的 5 个信号，别等到上小学才发现', carriers: ['image'], form: 'list', forms: ['list', 'table'],
        brief: '五个家长能观察到的信号，以及「有几条才算」',
        fact: '一个 6 岁孩子来试课，妈妈说他「从小就不一样」。我让他荡秋千，他抓着绳子喊停；我把他举高，他整个人僵住；让他光脚踩在垫子上，他踮着脚不肯落。妈妈在旁边看着说了一句：这些我一直以为是胆子小。' },
      { id: 'f6', gid: 'k1', title: '孩子不爱运动，可能是之前被泼过冷水', carriers: ['image'], form: 'qa', forms: ['qa', 'list'],
        brief: '不爱运动往往不是懒，是某一次被打击过',
        fact: '一个 7 岁的女孩来的时候，一说「我们跑一下」她就往妈妈身后躲。上了三次课我才从妈妈嘴里问出来：幼儿园大班跳绳比赛，她一个都没跳过去，全班笑她。从那以后她一听到「比赛」两个字就不动。' },

      { id: 'f7', gid: 'k2', title: '在家就能做的 5 个动作，每天 10 分钟', carriers: ['image'], form: 'list', forms: ['list', 'table'],
        brief: '5 个不用器材、在家就能做的动作，每天 10 分钟',
        fact: '这套动作是我给一个 5 岁男孩的家里作业。他来的时候单脚站不到 3 秒，跑起来总摔。我给了他五个动作：单脚站、原地跳、小飞机、熊爬、靠墙站。每天十分钟，家长陪着做，做完在群里发一个视频给我。五周之后单脚站能到 9 秒。家长说得最实在的一句是：原来不用买器材。' },
      { id: 'f8', gid: 'k2', title: '跳绳总绊脚，问题多半在手腕', carriers: ['image'], form: 'fix', forms: ['fix', 'list'],
        brief: '绊脚不是腿的问题，先看手腕和绳长',
        fact: '馆里这个月有四个孩子卡在跳绳上。我一个个看过去：一个是整条胳膊在抡；一个是绳子拖在地上半截；还有一个是起跳太高，落地一次绳已经转过来了。就这三个原因，家长在家看孩子跳三十秒就能对上号。' },
      { id: 'f9', gid: 'k2', title: '平衡能力怎么练，3 个游戏就够', carriers: ['image'], form: 'list', forms: ['list'],
        brief: '三个不用器材的游戏，从易到难',
        fact: '平衡这块我一般不让孩子「练」，都是玩。最简单的那个是单脚站，先睁眼，再闭眼，闭眼能站十秒就换脚。第二个是一直线走，地上贴一条胶带。第三个是走「石头路」，用几个靠垫摆在客厅。' },
      { id: 'f10', gid: 'k2', title: '孩子运动量够不够，按这个标准看', carriers: ['image'], form: 'table', forms: ['table', 'list'],
        brief: '按年龄给一条能对照的标准，别凭感觉',
        fact: '家长问我最多的一句就是「他这样算运动够了吗」。我一般不回答够不够，先问三个问题：出汗了吗、喘了吗、说话还能不能接上。三个都没有，那就是没够。' },
      { id: 'f11', gid: 'k2', title: '每天 20 分钟，改善孩子含胸驼背', carriers: ['image'], form: 'list', forms: ['list', 'fix'],
        brief: '20 分钟能做的几个动作，重点在哪个',
        fact: '含胸这块，我不让孩子「挺胸站好」，那样他撑不住五分钟。我给的是三个：靠墙站、趴着抬手、门框拉胸。前两个练后背，第三个松前面。顺序不能反——先松再练，练完还是塌。' },

      { id: 'f12', gid: 'k3', title: '报体适能班前必须问的 6 个问题', carriers: ['image'], form: 'list', forms: ['list', 'qa'],
        brief: '六个问题，问完就知道这家班值不值得报',
        fact: '问这六个问题，是我自己被问出来的。有个家长带孩子来试课，问到第五个问题——「一节课几个教练、带几个孩子」——我才发现我们那节课是一个教练带十二个。那天晚上我就把排课改了，现在最多八个。' },
      { id: 'f13', gid: 'k3', title: '怎么判断教练专不专业，看这 3 点', carriers: ['image'], form: 'table', forms: ['table', 'list'],
        brief: '三个能当场看出来的东西，不用懂专业',
        fact: '我招教练的时候也看这三点。有一次来了个证书很齐的，我让他带十分钟孩子做「跳」，他全程站在旁边喊「再高一点」。孩子跳得挺开心，但我看完就pass了——他没有一次蹲下来跟孩子平视说话。' },
      { id: 'f14', gid: 'k3', title: '体能课和专项课（篮球、游泳、轮滑），先上哪个', carriers: ['image'], form: 'compare', forms: ['compare', 'qa'],
        brief: '两种课练的不是一回事，按孩子情况选',
        fact: '来问这个的家长，我基本都先问一句：孩子现在几岁、能不能单脚站十秒。能站住的，五六岁以后上专项不吃亏；站不住的，先补底子，专项课里没人有时间教他这些。' },
      { id: 'f15', gid: 'k3', title: '年卡、次卡、私教，哪种更适合你家孩子', carriers: ['image'], form: 'compare', forms: ['compare', 'list'],
        brief: '三种买法各适合什么情况',
        fact: '这三种我店里都卖过。年卡卖得最多，但退卡也最多。次卡的人来得最勤。私教我一般只推荐给两种孩子：一种是跟不上大课的，一种是马上要中考体育的。' },
      { id: 'f16', gid: 'k3', title: '试听课怎么听，别只看孩子开不开心', carriers: ['image'], form: 'list', forms: ['list', 'fix'],
        brief: '试听课上该看什么、该忽略什么',
        fact: '试听课最没参考价值的就是「孩子开不开心」。我见过太多孩子上一节试听课玩得特别高兴，因为那节课教练就是哄着玩。真有参考价值的是下课以后：孩子能不能说出今天练了什么。' },
      { id: 'f17', gid: 'k3', title: '退费条款怎么看，这 3 条要写进合同', carriers: ['image'], form: 'list', forms: ['list', 'fix'],
        brief: '三条必看的条款，签字前对一遍',
        fact: '退费这块我见过最坑的一个家长：合同上写「已上课时按原价扣除」，一年卡打折买的，退的时候按单节课的原价扣，上了十次就扣掉一半。签之前一定要问一句：退的时候按哪个价扣。' },

      { id: 'f18', gid: 'k4', title: '3–6 岁、7–9 岁、10–12 岁，每个阶段该练什么', carriers: ['image'], form: 'table', forms: ['table', 'list'],
        brief: '三个阶段各练什么、别提前做什么',
        fact: '这三个阶段我带过的孩子都有。3–6 岁我基本不碰专项；7–9 岁开始加一点力量和协调的组合；10–12 岁才开始上强度。提前上强度的孩子，我见过好几个到初中反而伤得多。' },
      { id: 'f19', gid: 'k4', title: '幼小衔接，体能这块要提前准备什么', carriers: ['image'], form: 'list', forms: ['list', 'table'],
        brief: '上小学前，体能上真正要准备的三件事',
        fact: '每年六月我这儿都会来一批「九月上小学」的孩子。家长最担心的是跳绳，其实我看下来最影响开学的是另一件事：能不能坐住四十分钟。这个不是练腿，是练核心和静下来。' },
      { id: 'f20', gid: 'k4', title: '几岁开始学游泳、轮滑、跳绳比较合适', carriers: ['image'], form: 'table', forms: ['table', 'qa'],
        brief: '按项目给一个说法，别一岁数套所有项目',
        fact: '这三样我这儿都教过。跳绳最容易提前，五岁半到六岁；轮滑要等平衡和脚踝稳一点，六岁以后；游泳看的是孩子敢不敢把头埋进水里，跟岁数没关系，有的四岁就能，有的七岁还怕。' },

      { id: 'f21', gid: 'k5', title: '运动会不会影响长高（这个问题家长问得最多）', carriers: ['image'], form: 'qa', forms: ['qa', 'fix'],
        brief: '把这个说法讲清楚，别拿「多运动就长高」糊弄',
        fact: '这个问题我一个星期能被问三次。我的答法一直没变：运动本身不会让孩子变矮，但练错方向会。负重太早、强度太猛、睡眠不够，这三样凑一起，才是问题。' },
      { id: 'f22', gid: 'k5', title: '孩子运动后该吃什么、不该吃什么', carriers: ['image'], form: 'list', forms: ['list', 'qa'],
        brief: '练完半小时内吃什么，以及最常犯的一个错',
        fact: '馆里下课那会儿，我见过家长递过来的东西：一瓶甜饮料、一包饼干、一根烤肠。这三样我都不建议。练完最该补的是水和一点蛋白质，一个鸡蛋、一杯奶就够了。' },
      { id: 'f23', gid: 'k5', title: '孩子运动受伤，第一时间该做什么', carriers: ['image'], form: 'list', forms: ['list', 'qa'],
        brief: '崴脚、磕碰、拉伤，前三步做什么',
        fact: '上个月一个孩子从跳箱上下来崴了脚。我第一件事不是揉，是让他坐下、把鞋脱了、脚抬高。头二十四小时冰敷，别热敷、别揉、别贴膏药。这三条家长最容易做反。' },

      { id: 'f24', gid: 'd1', title: '一个孩子从不敢跳，到现在能自己上，用了半年', carriers: ['video'], form: 'story', forms: ['story', 'log'],
        brief: '一个孩子从不敢跳到能自己上，中间发生了什么',
        fact: '这个孩子来的时候四岁十个月，不敢从二十公分高的台阶上跳下来。第一次试课，他站在台阶边上站了整整七分钟，手一直抓着我的裤子。我们没催他。前两个月就是让他从五公分开始，跳下来我接住。第三个月他能自己跳十公分。到第六个月，他自己爬上了一米高的跳箱，回头看了我一眼，然后跳了下来。' },
      { id: 'f25', gid: 'd1', title: '我把一节课的录像回放了三遍，找出这个问题', carriers: ['video'], form: 'log', forms: ['log', 'fix'],
        brief: '回放录像，看出一节课里真正的毛病',
        fact: '那节课我上完觉得挺顺，孩子都笑了。晚上回放三遍，我发现一个问题：八十分钟里，我蹲下来的次数是两次。全程我站着，孩子在仰头看我。第二天我把场地重新摆了一遍，自己坐在垫子上上了整节课。' },
      { id: 'f26', gid: 'd1', title: '同一个动作，三个孩子三种教法', carriers: ['video'], form: 'compare', forms: ['compare', 'log'],
        brief: '同一个动作，三个孩子要用三种教法',
        fact: '同一个「双脚连续跳」，我手上三个孩子。第一个是力气够但不会落地，跳下来膝盖是直的、砸地响——我让他先练落地，从十公分往下跳，落地要没声。第二个是不敢跳，站在圈前面不动——我不让他跳圈，先让他跨过去走，走顺了再跳。第三个是跳得又快又乱，踩线、撞圈——我在地上加了两条线，让他必须跳进格子里。同一个动作，三个人三条路。' },
      { id: 'f27', gid: 'd1', title: '训练记录：这个月我们到底练了什么', carriers: ['video'], form: 'list', forms: ['list', 'log'],
        brief: '一个月的训练记录，家长能看见练了什么',
        fact: '这个月我们馆的课表：第一周练落地和单脚站，第二周加熊爬和侧向移动，第三周上低跳箱，第四周做组合障碍。八节课，每节课最后十分钟是自由玩。有个孩子第四周第一次自己爬上四十公分的跳箱，之前三周他都是绕过去的。' },
      { id: 'f28', gid: 'd1', title: '今天一个孩子哭了，我是这么处理的', carriers: ['video'], form: 'story', forms: ['story', 'fix'],
        brief: '课上孩子哭了，教练当场怎么处理',
        fact: '今天上午第三节课，一个五岁男孩做前滚翻，翻到一半卡住了，趴在那儿不动，然后开始哭。我没把他拉起来，也没说「不哭不哭」。我蹲在旁边，等他哭完，然后问他一句：刚才是哪儿不舒服？他指了指脖子。' },

      { id: 'f29', gid: 'd2', title: '带过 800 个孩子，说几句家长不爱听的话', carriers: ['video'], form: 'rant', forms: ['rant', 'list'],
        brief: '几句不讨喜的实话，讲给真正想孩子好的家长',
        fact: '带过八百多个孩子，有三句话我一直想说又不好当面说：第一，孩子不动，多半是大人在动嘴不动腿；第二，报了班回家不练，等于一周白上；第三，最贵的不是课时费，是孩子养成「运动很痛苦」这个印象。' },
      { id: 'f30', gid: 'd2', title: '这几种孩子，我会建议家长先别急着报名', carriers: ['video'], form: 'rant', forms: ['rant', 'list'],
        brief: '哪几种情况先别急着报班，先说清楚',
        fact: '有几种孩子我会直接劝家长先别报。一种是刚上幼儿园、分离还哭的，先解决分离；一种是身上有伤还在恢复的；还有一种，是家长自己想让孩子来、孩子完全不愿意的——这种上三节课就断。' },
      { id: 'f31', gid: 'd2', title: '我们馆最怕遇到的一类家长', carriers: ['video'], form: 'rant', forms: ['rant', 'story'],
        brief: '说一类我们最怕的家长，不是挑刺的那种',
        fact: '我们最怕的其实不是挑剔的家长，是那种一进门就说「我不指望他练成什么样，就是来玩玩」的。这种孩子往往上到第三个月就不来了。因为家长不跟进，回家不练，孩子在课上刚有点起色，下一周又回到原点。我碰到过一个孩子，来了四个月，单脚站从 2 秒到 8 秒，结果寒假一个月没来，开学回来又站不住 3 秒。' },
      { id: 'f32', gid: 'd2', title: '我为什么不让家长在玻璃外面盯着看', carriers: ['video'], form: 'story', forms: ['story', 'rant'],
        brief: '为什么把家长请到等候区，讲一件真事',
        fact: '我们馆的玻璃我一直想换成磨砂的，没换成，就先跟家长说「上课别在玻璃外面站着」。有个孩子，妈妈在外面看一节课，他能回头二十次。后来妈妈去楼下坐着，那节课他一次没回头。' },

      { id: 'f33', gid: 'd3', title: '一个孩子这学期的变化，不是长高了几厘米', carriers: ['video'], form: 'story', forms: ['story', 'log'],
        brief: '讲一个孩子这学期的变化，不讲结论',
        fact: '这个孩子九月来的，第一次上课，跳绳一个都跳不过去，跳两下就把绳子踩住。昨天他自己连着跳了二十三个。他妈妈在旁边拍视频，手一直在抖。我们没教他什么新动作，这半年就练了三样：脚踝、手腕、节奏。' },
      { id: 'f34', gid: 'd3', title: '家长最常问我的一句话，我是这么答的', carriers: ['video'], form: 'qa', forms: ['qa', 'story'],
        brief: '家长最常问的那个问题，正面回答',
        fact: '家长问我最多的一句是：「他这样算不算落后？」我一般不给「算」或「不算」。我先问：他跟同龄孩子一起玩的时候，是跟不上，还是不愿意跟？这两个差很远——一个是能力，一个是意愿。' },
      { id: 'f35', gid: 'd3', title: '从坐不住到能上完整节课，中间发生了什么', carriers: ['video'], form: 'story', forms: ['story', 'log'],
        brief: '一个坐不住的孩子，是怎么慢慢坐住的',
        fact: '这个孩子五岁半，刚来的时候一节课要跑出去三次。我们没按着他坐，先让他动够：每节课前二十分钟就是跑、跳、爬。动够了，后面二十分钟他能坐下来听。三个月后他妈妈跟我说，幼儿园老师问他是不是换了个班。' },

      { id: 'f36', gid: 'd4', title: '《3–6 岁动作发展对照表》，照着对就行', carriers: ['long'], form: 'table', forms: ['table', 'list'],
        brief: '把自己整理的表整份放出来，不用留话',
        fact: '这张表是我这几年一个个孩子对出来的，不是网上抄的。上面写了 3 到 6 岁每个年龄段该会的动作，还有「这条对不上先练什么」。我印了两百份放在前台。' },
      { id: 'f37', gid: 'd4', title: '在家拍三张照片，先看孩子体态对不对', carriers: ['long'], form: 'check', forms: ['check', 'list'],
        brief: '教家长自己拍三张照片，先看个大概',
        fact: '拍三张：正面站直、侧面站直、弯腰双手下垂。侧面看耳垂、肩峰、大转子是不是一条线；弯腰从后面看两侧背部是不是一样高。我每周会收到十几张这样的照片，一半以上是「看着像驼背，其实是头前伸」。真正需要去医院看的，是弯腰时两侧不一样高的那种。' },
      { id: 'f38', gid: 'd4', title: '《报班避坑清单》20 条，照着问就不会被绕', carriers: ['long'], form: 'list', forms: ['list', 'table'],
        brief: '20 条问题，拿去问任何一家班',
        fact: '这二十条是我把这几年家长踩过的坑一条条记下来的。最前面三条是：一节课几个教练、退费按哪个价扣、受伤了谁负责。这三条问清楚，后面十几条都问不倒你。' },

      { id: 'f39', gid: 'd5', title: '周末早上八点，我们馆门口是什么样的', carriers: ['video'], form: 'log', forms: ['log', 'story'],
        brief: '周末早上八点的馆门口，给同城的家长看',
        fact: '周末早上七点五十，门口已经站了六七个家长。八点整第一节是 3–4 岁的班，孩子进门先脱鞋，光脚踩垫子。有个奶奶每次都在门口站着看，看到孩子跑起来才走。' },
      { id: 'f40', gid: 'd5', title: '这个片区我带过的孩子，从幼儿园到初中', carriers: ['video'], form: 'log', forms: ['log', 'story'],
        brief: '这个片区的孩子我都带过，说说本地的实情',
        fact: '这个片区我带过的孩子，从幼儿园中班一直到初三。最早那批现在有两个在上初中校队。片区里几个幼儿园的老师都认识我，有孩子坐不住的，她们会跟家长说：你去那家馆看看。' },
      { id: 'f41', gid: 'd5', title: '在我们馆待一天，说点家长不知道的', carriers: ['video'], form: 'log', forms: ['log', 'story'],
        brief: '在馆里待一整天，讲家长看不到的那些事',
        fact: '早上七点半到馆，先开窗、擦垫子、把跳箱螺丝紧一遍。九点第一节，中间一直没停到十二点。下午两点开始排下周课表。晚上八点最后一节课下完，地上能扫出一小堆沙子——孩子鞋里带进来的。' },
    ],
  };

  const INDUSTRIES = { fitness: FITNESS };
  const INDUSTRY_ORDER = ['fitness'];

  /* ══════════════════════════════════════════════════════════
     二、校验（数据错就停下；只告警，别把整页弄崩）
     ══════════════════════════════════════════════════════════ */
  const problems = [];
  Object.keys(INDUSTRIES).forEach(function (key) {
    const ind = INDUSTRIES[key];
    ind.topics.forEach(function (t) {
      const bad = [];
      if (!Array.isArray(t.carriers) || !t.carriers.length) bad.push('没有形态');
      if (t.carriers && t.carriers.length > 1) bad.push('形态要卡成一个');
      if (t.carriers && t.carriers.some(function (c) { return CARRIER_ORDER.indexOf(c) < 0; })) bad.push('有认不出的形态');
      if (!Array.isArray(t.forms) || !t.forms.length) bad.push('没有可选写法');
      if (t.forms && t.forms.map(formKey).indexOf(formKey(t.form)) < 0) bad.push('默认写法不在可选写法里');
      if (t.forms && t.forms.some(function (f) { return FORM_ORDER.indexOf(formKey(f)) < 0; })) bad.push('有认不出的写法');
      if (!ind.groups.some(function (g) { return g.id === t.gid; })) bad.push('组不存在');
      if (bad.length) problems.push(t.id + ' ' + t.title + ' → ' + bad.join('、'));
    });
  });
  if (problems.length && typeof console !== 'undefined' && console.warn) {
    console.warn('[topic-table] 选题表有 ' + problems.length + ' 条不合规则：\n' + problems.join('\n'));
  }

  /* ══════════════════════════════════════════════════════════
     三、查表与计划条目
     ══════════════════════════════════════════════════════════ */
  /* 运行时装进来的表（2026-11-13）：AI 按本账号人设 + 知识库生成的选题表，
     跟内置行业表同一套用法——排产 / 挑题 / 已写计数都照旧走 plan()。 */
  const DYNAMIC = {};
  /* 账号那一层（行业 / 人设 / 凭据 / 禁忌 / 读者 / 知识库）内置行业表都带；
     AI 生成的表由页面按这个号的资料填一份，缺的项补空——拼提示词时空的那几行自动不写。 */
  function accountOf(pack) {
    const a = (pack && pack.account && typeof pack.account === 'object') ? pack.account : {};
    return {
      industry: String(a.industry || (pack && pack.name) || '本行业'),
      aw: String(a.aw || '读者'),
      persona: String(a.persona || ''),
      bio: String(a.bio || ''),
      loc: (a.loc && typeof a.loc === 'object') ? a.loc : {},
      proof: Array.isArray(a.proof) ? a.proof.map(function (x) { return String(x || '').trim(); }).filter(Boolean) : [],
      taboo: Array.isArray(a.taboo) ? a.taboo.map(function (x) { return String(x || '').trim(); }).filter(Boolean) : [],
      audience: String(a.audience || ''),
      kb: String(a.kb || ''),
    };
  }
  function register(key, pack) {
    const k = String(key || '').trim();
    if (!k || !pack || !Array.isArray(pack.groups) || !Array.isArray(pack.topics)) return false;
    const gids = {};
    pack.groups.forEach(function (g) { if (g && g.id) gids[g.id] = 1; });
    const groupsOk = pack.groups.filter(function (g) { return g && g.id && g.name; });
    const topicsOk = pack.topics.filter(function (t) {
      return t && t.id && t.title && gids[t.gid] && Array.isArray(t.carriers) && t.carriers.length &&
        Array.isArray(t.forms) && t.forms.length && t.form;
    });
    if (!groupsOk.length || !topicsOk.length) return false;
    DYNAMIC[k] = { key: k, name: String(pack.name || 'AI 选题'), groups: groupsOk, topics: topicsOk, account: accountOf(pack) };
    return true;
  }
  function industry(key) { const k = String(key || ''); return DYNAMIC[k] || INDUSTRIES[k] || null; }
  /** 这一组下架了没有（旧排班格 / 旧稿还要认它，只是不再出新题） */
  function groupOff(gid) { return !!GROUPS_OFF[String(gid || '')]; }
  function list() {
    const out = INDUSTRY_ORDER.map(function (k) { return { key: k, name: INDUSTRIES[k].name }; });
    Object.keys(DYNAMIC).forEach(function (k) {
      if (!INDUSTRIES[k]) out.push({ key: k, name: DYNAMIC[k].name });
    });
    return out;
  }
  function groups(key) {
    const ind = industry(key);
    return ind ? ind.groups.filter(function (g) { return !groupOff(g.id); }) : [];
  }
  /** 排班这一格能挑哪几组：小红书两组都收；抖音 / 视频号只收案例（案例只出视频，知识只出图文） */
  function planGroupsFor(key, platform) {
    const all = groups(key);
    if (!isVideoPlatform(platform)) return all;
    return all.filter(function (g) { return TYPE_OF_GROUP[g.id] === 'case'; });
  }
  function topics(key) {
    const ind = industry(key);
    return ind ? ind.topics.filter(function (t) { return !groupOff(t.gid); }) : [];
  }
  function groupOf(key, gid) {
    const ind = industry(key);
    return ind ? (ind.groups.find(function (g) { return g.id === gid; }) || null) : null;
  }
  function topicOf(key, tid) {
    const ind = industry(key);
    return ind ? (ind.topics.find(function (t) { return t.id === tid; }) || null) : null;
  }
  function groupName(g) {
    return String((g && g.name) || '').replace(/类$/, '');
  }
  function carrierName(k) { return (CARRIERS[k] && CARRIERS[k].name) || String(k || ''); }
  function formKey(k) { const s = String(k || ''); return FORM_ALIAS[s] || s; }
  function formVariant(k) { return FORM_VARIANT[String(k || '')] || ''; }
  /** 写法（可能带一个版本）→ 名字 / 样子 / 理由 / 这套图怎么出 / 正文规矩 */
  function formInfo(key, variant) {
    const k = formKey(key);
    const f = FORMS[k] || FORMS.list;
    const v = (variant && f.variants && f.variants[variant]) ? f.variants[variant] : null;
    return {
      key: k, variant: v ? String(variant) : '',
      name: v ? v.name : f.name, altName: v ? f.name : '',
      look: v ? v.look : f.look, why: f.why,
      img: (v && v.img) || f.img || { mode: 'scene', roles: [] },
      rule: (v && v.rule) || f.rule,
    };
  }
  function formName(k) { return formInfo(k).name; }
  function carrierToForm(k) { return ({ video: '视频', image: '图文', long: '长文' })[k] || ''; }
  function formToCarrier(f) { return ({ '视频': 'video', '图文': 'image', '长文': 'long' })[String(f || '')] || ''; }
  /** 一条题可选的新写法（默认那款排第一，带它自己的版本）
   *  案例组固定「讲故事」；知识组只留清单 / 对比 / 问答（讲故事、吐槽只作案例内部口径）。 */
  function formsOf(t) {
    const out = [];
    (Array.isArray(t && t.forms) ? t.forms : []).forEach(function (k) {
      const nk = formKey(k);
      if (out.indexOf(nk) < 0) out.push(nk);
    });
    if (!out.length) out.push(formKey(t && t.form) || 'list');
    if (t && t.gid === 'd3') return ['story'];
    if (t && !groupOff(t.gid)) {
      const ok = out.filter(function (k) { return KNOWLEDGE_FORMS.indexOf(k) >= 0; });
      if (ok.length) return ok;
    }
    return out;
  }
  /** 一条题的写法选项（老键折成新键、版本一起带；折过来同一种只留一条）——
   *  对比的比档位/比错对、问答的测评都并进了主写法，所以按「折过来的键＋还在的版本」去重 */
  function formOpts(t) {
    const raw = (Array.isArray(t && t.forms) && t.forms.length) ? t.forms
      : (String((t && t.form) || '') ? [t.form] : []);
    /* 案例固定按「讲故事」讲；知识只留清单 / 对比 / 问答——下架组的老条目照原样留着 */
    if (t && t.gid === 'd3') return [{ key: 'story', variant: '' }];
    const baseKey = formKey(t && t.form);
    const baseVar = String((t && t.variant) || formVariant(t && t.form) || '');
    const out = [];
    const seen = {};
    raw.forEach(function (k) {
      const nk = formKey(k);
      if (!nk) return;
      let v = formVariant(k);
      if (!v && nk === baseKey) v = baseVar;
      const inf = formInfo(nk, v);
      const sig = inf.key + '|' + inf.variant;
      if (seen[sig]) return;
      seen[sig] = 1;
      out.push({ key: inf.key, variant: inf.variant });
    });
    if (!out.length) out.push({ key: 'list', variant: '' });
    if (!groupOff(t && t.gid)) {
      const ok = out.filter(function (o) { return KNOWLEDGE_FORMS.indexOf(o.key) >= 0; });
      if (ok.length) return ok;
    }
    return out;
  }
  function formChoices(item) {
    const it = item || {};
    let opts = (Array.isArray(it.formOpts) && it.formOpts.length) ? it.formOpts : formOpts(it);
    if (it.gid === 'd3') opts = [{ key: 'story', variant: '' }];
    else if (!groupOff(it.gid)) {
      const ok = opts.filter(function (o) { return o && KNOWLEDGE_FORMS.indexOf(o.key) >= 0; });
      if (ok.length) opts = ok;
    }
    const baseKey = formKey(it.form);
    const baseVar = String(it.variant || formVariant(it.form) || '');
    return opts.map(function (o) {
      const inf = formInfo(o.key, o.variant);
      return {
        key: inf.key, variant: inf.variant, name: inf.name, altName: inf.altName,
        look: inf.look, why: whyFor(it, o.key, o.variant),
        def: (inf.key === baseKey && String(inf.variant || '') === baseVar),
      };
    }).sort(function (a, b) { return (b.def ? 1 : 0) - (a.def ? 1 : 0); });
  }
  /** 为什么这一条用这个写法：先看题形（数字 / 二选一 / 一句问话 / 有真事），再退回这条题的默认 */
  function whyFor(item, key, variant) {
    const it = item || {};
    const k = formKey(key);
    const def = (k === it.form);
    const v = String(variant || '') || (def ? String(it.variant || '') : '');
    const t = String(it.title || '') + ' ' + String(it.brief || '');
    const listSig = /[0-9一二三四五六七八九十]+\s*(个|条|步|种|点|招|件事|张)/.test(t);
    const cmpSig = /还是|怎么选|选哪|哪个|哪种|区别|对比/.test(t);
    const qaSig = /[？?]|算不算|要不要|该不该|能不能|是不是|怎么判断/.test(t);
    if (k === 'compare') {
      if (cmpSig) return '这题本来就在几个东西之间比，按维度一张一张摆出来最清楚';
      return '把几个选项按维度摆开比，读者更容易下决心';
    }
    if (k === 'story') {
      if (v === 'record') return '这题写的是一段现场，按时间记下来最真';
      if (it.fact) return '这题底下有一件完整的真事，直接讲出来最有力';
      return '这一题适合用一件真事带出来，比讲道理好懂';
    }
    if (k === 'qa') {
      if (qaSig) return '这题就是读者嘴边的一句问话，按问答写最对味';
      return '读者带着问题来搜，先给答案最接得住';
    }
    if (k === 'list' && listSig) return '标题里就带着数量，列成清单最顺';
    if (k === 'rant') return '这题适合用平语气说句实话，不绕弯';
    if (def) return '这条题的料（要讲的＋这件真事）本来就是按这个写法备的';
    return (FORMS[k] && FORMS[k].why) || '';
  }
  function carrierLine(carriers) {
    return (Array.isArray(carriers) ? carriers : []).map(function (c) { return CARRIERS[c] ? CARRIERS[c].name : c; }).join('、');
  }
  function formsLine(forms) {
    return (Array.isArray(forms) ? forms : []).map(function (f) { return FORMS[f] ? FORMS[f].name : f; }).join('、');
  }

  /** 一条选题 → 排产表里的那一篇（多带的字段写进 planItem，写稿提示词直接读它） */
  function itemOf(key, t, no) {
    const g = groupOf(key, t.gid);
    return {
      no: Number(no) || 0,
      title: t.title,
      type: TYPE_OF_GROUP[t.gid] || 'howto',
      kind: KIND_OF_FORM[t.form] || 'list',
      goal: (g && g.goal) || '',
      scope: 'related',
      credential: '',
      arc: null,
      col: '',
      day: 0,
      src: 'industry',
      industryKey: key,
      tid: t.id,
      gid: t.gid,
      group: groupName(g),
      groupGoal: (g && g.goal) || '',
      /* 形态按题卡死：这条题的料只出一种，小红书就是这个 */
      carrier: defaultCarrierFor(t.carriers, t.form, 'xhs'),
      carriers: t.carriers.slice(),
      form: formKey(t.form),
      variant: formVariant(t.form),
      forms: formsOf(t),
      formOpts: formOpts(t),
      brief: t.brief || '',
      fact: t.fact || '',
    };
  }
  /** 整张表 → note_plan（旧的 AI 排产表整张换掉；已写过的勾按 tid 保留） */
  function plan(key, oldPlan) {
    const ind = industry(key);
    if (!ind) return null;
    const items = topics(key).map(function (t, i) { return itemOf(key, t, i + 1); });
    return mergeDone({ v: PLAN_VERSION, src: 'industry', industryKey: key, industryName: ind.name, builtAt: Date.now(), items: items }, oldPlan);
  }
  function mergeDone(planNew, oldPlan) {
    if (!planNew) return planNew;
    const olds = (oldPlan && Array.isArray(oldPlan.items)) ? oldPlan.items : [];
    const byTid = {};
    olds.forEach(function (it) {
      if (!it) return;
      if (it.tid) byTid[String(it.tid)] = it;
      else if (it.title) byTid['t:' + it.title] = it;
    });
    planNew.items = planNew.items.map(function (it) {
      const old = byTid[String(it.tid)] || byTid['t:' + it.title] || null;
      if (!old) return it;
      if (old.done) {
        it.done = true;
        it.doneAt = old.doneAt || 0;
        if (old.arId) it.arId = old.arId;
      }
      /* 用户亲手挑过写法 / 出口的，重排时不被默认值盖掉 */
      if (old.picked) {
        const pk = old.form ? formKey(old.form) : '';
        const okForm = pk && (it.formOpts || []).some(function (o) { return o.key === pk; });
        if (okForm) { it.form = pk; it.variant = String(old.variant || ''); }
        it.carrier = resolveCarrierFor(it.carriers, it.form, 'xhs', old.carrier);
        it.picked = true;
      }
      return it;
    });
    return planNew;
  }
  /** 这条选题能不能用这个载体（多载体里的一档；换载体＝同一题另一种出法；用不了就换成这个写法能用的那个） */
  function withCarrier(it, carrier, platform) {
    if (!it) return it;
    const c = String(carrier || '');
    if (!c) return it;
    const ok = outletsFor(it.carriers, it.form || 'list', platform || 'xhs');
    if (ok.indexOf(c) < 0) return it;
    return Object.assign({}, it, { carrier: c });
  }
  /** 排班给的形式 → 下一条还没写的选题（先找默认载体对得上的，再找多载体的另一档） */
  function nextForForm(key, planObj, form, skipIds, platform) {
    const items = (planObj && Array.isArray(planObj.items)) ? planObj.items : [];
    const skip = skipIds || {};
    const plat = platform || 'xhs';
    const carrier = formToCarrier(form);
    if (!carrier) return null;
    const free = items.filter(function (it) {
      return it && !it.done && it.src === 'industry' && !groupOff(it.gid) && !skip[String(it.tid)];
    });
    const exact = free.find(function (it) { return it.carrier === carrier; });
    if (exact) return exact;
    const any = free.find(function (it) {
      return outletsFor(it.carriers, it.form || 'list', plat).indexOf(carrier) >= 0;
    });
    return any ? withCarrier(any, carrier, plat) : null;
  }
  /** 排班给的是哪一组 → 这一组里下一条还没写的选题
   *  form＝载体名（图文/长文/视频）；pform＝写法键（list/compare/…），这一格选过写法就先找写得了那种的题 */
  function nextForGroup(key, planObj, gid, form, skipIds, pform, platform) {
    const items = (planObj && Array.isArray(planObj.items)) ? planObj.items : [];
    const skip = skipIds || {};
    const plat = platform || 'xhs';
    const g = String(gid || '');
    if (!g || groupOff(g)) return null;
    let free = items.filter(function (it) {
      return it && !it.done && it.src === 'industry' && String(it.gid || '') === g && !skip[String(it.tid)];
    });
    if (!free.length) return null;
    const pk = pform ? formKey(pform) : '';
    if (pk) {
      const pool = free.filter(function (it) {
        const fs = Array.isArray(it.forms) ? it.forms.map(formKey) : [];
        return fs.indexOf(pk) >= 0;
      });
      if (pool.length) free = pool;
    }
    const carrier = formToCarrier(form);
    if (!carrier) return free[0];
    const exact = free.find(function (it) { return it.carrier === carrier; });
    if (exact) return exact;
    const any = free.find(function (it) {
      return outletsFor(it.carriers, it.form || 'list', plat).indexOf(carrier) >= 0;
    });
    return any ? withCarrier(any, carrier, plat) : free[0];
  }
  /** 发布定位：过程 / 案例 / 本地场景挂到门店一级，其余到区一级 */
  function locationFor(item, loc) {
    const l = (loc && typeof loc === 'object') ? loc : {};
    const city = String(l.city || '').trim();
    const district = String(l.district || '').trim();
    const poi = String(l.poi || '').trim();
    const deep = !!item && ['d1', 'd3', 'd5'].indexOf(String(item.gid || '')) >= 0;
    return [city, district].concat(deep && poi ? [poi] : []).filter(Boolean).join(' · ');
  }
  function isLocal(item) { return !!item && String(item.gid || '') === 'd5'; }
  function isCase(item) { return !!item && String(item.gid || '') === 'd3'; }
  function lenOf(carrier, platform) {
    const p = LEN[String(platform || 'xhs')] || LEN.xhs;
    return p[carrier] || LEN.xhs[carrier] || [0, 0];
  }

  /* ══════════════════════════════════════════════════════════
     四、提示词（组目的 → 载体 → 写法 → 平台 → 定位）
     ══════════════════════════════════════════════════════════ */
  function noteRules(aw, hasFact) {
    const useFact = hasFact !== false;
    return [
      '【笔记骨架 · 每一篇都按这个写】',
      '目标：让看完的' + aw + '觉得「这人懂行、说得对」，该存下的存下，该记住的记住。',
      '- 第一句按下面【这一篇的写法】里说的开头来写，不铺垫、不写「今天跟大家聊聊」。',
      '- 主体讲清这件事：怎么做、为什么这么做；中间必须点出最容易做错的那一步，并说清错了会怎样。',
      '- 每一篇都要有一个只有天天干这行的人才说得出的判断——这是这篇值不值得看的根。',
      useFact
        ? '- 只用手里的「这件真事」和知识库：不许添加人物关系（夫妻/父子/朋友）、具体时间（昨天下午/今天一早）、新的情节转折。缺细节就写「有个' + aw + '」「那天」，不许编。'
        : '- 只用「这一篇要讲的」和知识库写：材料里没有的人物关系（夫妻/父子/朋友）、具体时间、地点、对话、新的情节转折，一律不编；细节缺就说得笼统一点。',
      '- 收尾收在一个判断或一句能对号的话上（每家情况不一样、具体得看现场），不升华、不喊口号。',
      '- 不介绍课程/产品、不带价格；不写私信我、加微信、看主页、评论区说一声，也不写「要的话找我」——资料和清单直接放在正文里，不拿它换评论。',
    ].join('\n');
  }

  function goalRule(goal) {
    const g = String(goal || '');
    if (/收藏/.test(g)) return '这一组要让人「先存下来」：给的是以后还能翻出来对照、照着用的东西，别写成一件事的感慨。';
    if (/辟谣|破除谣言/.test(g)) return '这一组是破谣：先把大家信的那个说法摆出来，再用经手的事把它掰回来，不绕弯。';
    if (/传得最快/.test(g)) return '这一组要能被人一句话转述给旁边的人：给的是能替对方少踩坑的判断，短、具体、记得住。';
    if (/转发/.test(g)) return '这一组要让人转给另一半或朋友一起看：语气是提醒，不是教人；写到两个人能一起对号的程度。';
    if (/长尾|搜索/.test(g)) return '这一组吃的是搜索：读者带着具体问题来搜，第一句就接住这个问题，答案具体到能照着做。';
    if (/最强/.test(g)) return '这一组是账号的看家本事：把只有天天干这行的人才知道的判断写透，这是别人抄不走的那部分。';
    if (/靠得住|建立/.test(g)) return '这一组是让人信这个人：讲自己的取舍和底线，用一件真事撑着，不喊口号、不自我表扬。';
    if (/讲变化|不给结论/.test(g)) return '这一组只讲变化：把前后发生了什么写清楚，结尾停在一个具体细节上，不下判断、不总结、不给结论。';
    if (/整份|不用留话/.test(g)) return '这一组把整份东西直接放进正文：不设门槛、不拿资料换评论、不留「要的话找我」。';
    if (/城市|区/.test(g)) return '这一组是本地：正文里要让人看出是哪个片区，写现场、写这条街上发生的事。';
    return '';
  }

  function platformBlock(platform) {
    const p = PLATFORM_RULES[String(platform || 'xhs')] || PLATFORM_RULES.xhs;
    return [
      '【发到：' + p.name + '】',
      p.title,
      '话题：' + p.tag,
      p.len ? '长度：' + p.len : '',
    ].join('\n');
  }

  /** 这套图怎么出（2026-11-07 照 demo 定）：
   *  对比＝一个维度一张表（2~4 张）→ 最后一张怎么选（你这种情况就选这个）；
   *  问答＝封面列全问题 → 一个问题两张（问题＋解法）→ 总结页（碰到什么｜怎么判断｜怎么解决）；
   *  故事/吐槽不出卡片（分幕出图片，每拍把正文那一整段写进画面）；清单不出图（走长文）。 */
  function imagePlanRule(img, form) {
    const p = img || {};
    if (p.mode !== 'card') return '';
    const dyn = String(p.dyn || '');
    const total = dyn === 'cmp' ? '1 张封面 + 2~4 张维度页（一个维度一张）+ 最后 1 张怎么选页'
      : dyn === 'q' ? '1 张封面 + 2~3 组「问题页 + 解法页」+ 最后 1 张总结页'
      : dyn === 'dim' ? '1 张封面 + 3~6 张维度页 + 1 张怎么选页'
      : '若干张内页';
    const head = [
      '【这套图怎么出】共 ' + total + '，都是信息卡，不是照片：不要人物、不要场景实拍、不要插画。',
      dyn === 'q'
        ? '- 封面那一张：主标题一行（≤14 字，写读者会搜的那句），标题下面把这个篇要答的问题全部列出来——一个问题一行，就是读者原话（≤14 字，2~3 行），封面就把问题全摊开。'
        : '- 封面那一张：主标题一行（≤14 字，写读者会搜的那句，把对象和范围说清），副标题一行（≤18 字，写「看完能得到什么」或「我教你什么」）；不逐条罗列。',
      '- 卡片要比正文更细：正文讲这件事的来龙去脉，卡片写具体到能照着做、能对着数的标准；同一个意思不许两边各写一遍，也不许把正文原句搬上来。',
      '- 每一行都要带一个具体的量或做法：几岁、几厘米、几秒、几次、几分钟、几条算过、多少以内、做不到先练什么、在家怎么试。',
      '- 不许写「多练习」「注意安全」「因人而异」这种空话；一行只讲一件事，行首不要自己加序号（序号由版式加）。',
      '- 底色干净（米白或浅色），文字是主角；不要花纹、不要图标堆砌。',
    ];
    if (dyn === 'cmp') {
      head.splice(1, 0,
        '- 这一篇要比 2~4 个维度（比如 一周来几次 / 单次怎么算 / 谁带着练 / 能不能停），一个维度一张，不许两张讲同一个维度，也不许把两个维度塞进一张。',
        '- 维度页是一张表：表头横着写要比的 2~3 个选项（比如 年卡 / 次卡 / 私教）；表格左边第一列写这个维度下的 3~4 个角度，左上角那一格空着、一个字都不写；往右每一格写这个选项在这个角度上的具体值或做法。',
        '- 同一行必须横着能比：几个选项都要有具体的数或具体的做法，不许一边有数、一边只有形容词；一格只讲一个意思，同一句话不许写两遍。',
        '- 最后一张怎么选页：两列，左边「如果你」、右边「就选」；3~4 行判断条件，一行一个人的状态，写成「一周能来两次以上｜年卡」，不许「看情况」。'
      );
    } else if (dyn === 'q') {
      head.splice(1, 0,
        '- 这一篇讲 2~3 个问题，一个问题两张、必须挨着放：先「问题页」，再「解法页」。',
        '- 问题页：标题就是读者那句问题（≤14 字）；下面 3~4 行讲「为什么会这样」，一行一个原因，落到人身上的具体表现；最后一行写「看哪儿能对上」。',
        '- 解法页：标题是一句能拍板的结论（≤14 字）；下面 4~6 行，一行一步，写清做什么、做多久、做到什么算对。',
        '- 最后一张总结页：三列——「碰到什么」「怎么判断」「怎么解决」；3~4 行，一行一种情况，最后一行落在「先去做什么」。'
      );
    } else if (dyn === 'dim') {
      head.splice(1, 0,
        '- 维度页一张只比一个维度：维度按这条题现定（3~6 个，比如 幅度 / 时长 / 代价 / 适合谁），一张一个维度，不许两张讲同一个维度。',
        '- 维度页是一张表：表头横着写要比的 2~3 个对象；左边一列写这个维度下的角度（3~5 行），往右每一格写那个对象在这个角度上的具体值或做法。',
        '- 同一行必须横着能比：几个对象都要有具体的数或具体的做法，不许一边有数、一边只有形容词。',
        '- 最后一张怎么选页：两列，左列「什么情况」、右列「选哪个 / 先做什么」，3~5 行判断条件，不许「看情况」。'
      );
    } else {
      head.splice(1, 0,
        '- 内页每一张：标题一行（≤12 字）；下面 6~9 行，每行 16~26 字，一行一条，写成「小标题：具体标准或做法」。'
      );
    }
    return head.join('\n');
  }

  /** 拼这一篇的 system：人设 → 骨架 → 组目的 → 载体 → 写法 → 平台 → 定位 → 硬要求 */
  function buildSystem(pack, item, opts) {
    const o = opts || {};
    const a = pack.account;
    const g = groupOf(pack.key, item.gid) || { name: '', goal: item.groupGoal || '' };
    const carrier = item.carrier || (item.carriers && item.carriers[0]) || 'image';
    const fi = formInfo(item.form || 'list', item.variant || '');
    /* 卡不卡只认写法（2026-11-07 修）：选题格里「怎么发」选的是视频 / 长文，这一篇最后出图文时，
       对比 / 问答照样得把每张卡交回来，不然出图那一步没卡可排 */
    const cardMode = !!(fi.img && fi.img.mode === 'card');
    const cardDyn = cardMode ? String(fi.img.dyn || '') : '';
    const loc = o.loc || {};
    const locTxt = [loc.city, loc.district, loc.poi].filter(Boolean).join(' · ');
    const addrFull = String(loc.address || '').trim();
    const addrShort = String(loc.addressShort || '').trim();
    const addrMode = String(loc.addressMode || 'full');
    const addrUse = addrMode === 'none' ? '' : (addrMode === 'street' ? (addrShort || addrFull) : addrFull);
    const ownPersona = String(o.persona || '').trim();
    const persona = ownPersona || a.persona;
    const hasFact = !!String(item.fact || '').trim();
    const len = lenOf(carrier, o.platform);
    return [
      '你是' + a.industry + '行业的账号写手。账号人设：',
      persona,
      (ownPersona || !a.proof.length) ? '' : ('账号凭据：' + a.proof.join('；')),
      a.taboo.length ? ('不能碰的：' + a.taboo.join('；')) : '',
      '',
      noteRules(a.aw, hasFact),
      '',
      '【这一组：' + groupName(g) + '】这一组为的是：' + (g.goal || ''),
      goalRule(g.goal),
      '',
      CARRIER_RULES[carrier],
      '',
      '【这一篇的写法】' + fi.name + (fi.altName ? '（' + fi.altName + '）' : '') + '——' + fi.look + '。' +
        (String(o.formWhy || '').trim() ? ('这一格选它的理由：' + String(o.formWhy).trim() + '。') : ''),
      fi.rule,
      '',
      imagePlanRule(fi.img, fi.key),
      '',
      platformBlock(o.platform),
      '',
      '【发布定位】账号资料里的定位：' + (locTxt || '（还没填）'),
      '- 每一篇都要给一个定位，发布时挂上。小红书、抖音都要挂；视频号能挂就挂。',
      '- 定位只能从上面这一串里取，不许编路名、商圈名、门店名；资料里缺哪一级就少挂哪一级。',
      '- 除过程、案例、本地场景这三组挂到「城市 · 区 · 门店」外，其余挂到「城市 · 区」这一级。',
      isCase(item) ? (addrUse
        ? '【到店地址】' + addrUse + '——正文收尾自然带一句到店（只出现一次，像给熟人指路，不写成广告）；地址照上面原样用，不许改字、不许编。'
        : '【到店地址】账号资料里没填店地址，或选择不在正文写——正文就不提地址，发布定位照上面挂。') : '',
      isLocal(item) ? ('【本地场景的硬要求】正文里要出现' + ((loc.district || loc.city) ? '「' + (loc.district || loc.city) + '」这个区' : '城市名') + '，让人一看就知道是哪个片区；提到门店就用资料里那个名字。') : '',
      '硬要求：',
      '1) 标题 6 条，必须条条角度不同——疑问 / 数字 / 痛点 / 反常识 / 身份代入 / 结果前置，不许是同一句换词。',
      hasFact
        ? '2) 正文必须落在下面给的「这件真事」上，不许换成别的情形，也不许另编一件。'
        : '2) 这题没有现成的真事：只用「这一篇要讲的」和知识库写，不编具体人物、时间、地点、对话和情节；缺细节就说得笼统一点。',
      hasFact ? '3) 知识库只用在能对上这件真事的地方，不许整段照抄。' : '3) 知识库只用在能对上这条题的地方，不许整段照抄。',
      '4) 每条知识都要挂一个「我为什么知道」——要么是我经手过的，要么是我见过的；没有来路的知识不要写。',
      '5) 不许编具体人名、小区/幼儿园名、精确价格；不做医疗或诊断式表述，不承诺多久见效。',
      '6) 字数必须落在 ' + len[0] + '~' + len[1] + ' 字（这条载体在这家平台的区间），写完自己数：超了就删掉重复和铺垫的句子，不够就补这件事里的细节，不许靠排比、不许加一段总结凑字。超上限 10 字以上算不合格。',
      cardMode ? ('7) ' + (cardDyn === 'cmp'
        ? 'cards 按对比出：1 张封面 + 2~4 张「维度页」（一个维度一张）+ 最后 1 张「怎么选页」，顺序照【这套图怎么出】。每张维度页写四个字段：role＝「维度页」，dim＝这个维度叫什么（≤8 字），cols＝要比的 2~3 个选项（横着排，比如 年卡 / 次卡 / 私教），title＝同 dim，lines＝一行一个角度（写成「角度｜选项一的值｜选项二的值｜…」，3~4 行，几个选项就要几列值）。怎么选页写 role＝「怎么选页」、cols＝["如果你","就选"]、lines＝3~4 行（写成「什么情况｜选哪个」）。封面只有 title 主标题和一行副标题。角色名照写，不许改。'
        : cardDyn === 'q'
        ? 'cards 按问答出：1 张封面 + 每个问题两张（先 role＝「问题页」、再 role＝「解法页」，共 2~3 个问题，同一问题的两张必须挨着）+ 最后 1 张「总结页」。封面 lines 要把这一篇要答的问题全部列出来（一个问题一行，就是读者原话，≤14 字），title 是一句总标题。问题页 title 是那句问题、lines 是 3~4 行原因；解法页 title 是一句结论、lines 是 4~6 行做法。总结页写 role＝「总结页」、cols＝["碰到什么","怎么判断","怎么解决"]、lines＝3~4 行（每行「现象｜判断依据｜第一步做什么」）。角色名照写，不许改。'
        : cardDyn === 'dim'
        ? 'cards 按维度出：1 张封面 + 3~6 张「维度页」+ 最后 1 张「怎么选页」，顺序照【这套图怎么出】。每张维度页写四个字段：role＝「维度页」，dim＝这个维度叫什么（≤8 字），cols＝要比的 2~3 个对象（横着排），title＝同 dim，lines＝一行一个角度（写成「角度｜对象一的值｜对象二的值」，3~5 行）。怎么选页写 role＝「怎么选页」、cols＝["什么情况","选哪个"]、lines（3~5 行，写成「什么情况｜选哪个」）。封面只有 title 主标题和一行副标题。'
        : 'cards 的张数和顺序照【这套图怎么出】来：' + ((fi.img.roles || []).join(' / ')) + '，一张不多、一张不少；每张的 role 照这几个名字写，title 是这张卡的大标题，lines 是这张卡上要出现的行（按顺序，别自己加序号）。')) : '',
      cardMode
        ? (cardDyn === 'cmp'
          ? '只输出严格 JSON：{"titles":["…6条…"],"content":"正文","cards":[{"role":"封面","title":"主标题","lines":["副标题"]},{"role":"维度页","dim":"维度名","cols":["年卡","次卡","私教"],"title":"维度名","lines":["角度｜年卡的值｜次卡的值｜私教的值","…"]},{"role":"怎么选页","cols":["如果你","就选"],"lines":["什么情况｜选哪个","…"]}],"tags":["…"],"location":"城市 · 区（· 门店）","timeTip":"建议时段"}'
          : cardDyn === 'q'
          ? '只输出严格 JSON：{"titles":["…6条…"],"content":"正文","cards":[{"role":"封面","title":"主标题","lines":["问题1","问题2","…"]},{"role":"问题页","title":"问题","lines":["原因1","原因2"]},{"role":"解法页","title":"结论","lines":["第1步","第2步"]},{"role":"总结页","cols":["碰到什么","怎么判断","怎么解决"],"lines":["现象｜判断｜第一步做什么","…"]}],"tags":["…"],"location":"城市 · 区（· 门店）","timeTip":"建议时段"}'
          : cardDyn === 'dim'
          ? '只输出严格 JSON：{"titles":["…6条…"],"content":"正文","cards":[{"role":"封面","title":"主标题","lines":["副标题"]},{"role":"维度页","dim":"维度名","cols":["对象A","对象B"],"title":"维度名","lines":["角度｜值A｜值B","…"]}],"tags":["…"],"location":"城市 · 区（· 门店）","timeTip":"建议时段"}'
          : '只输出严格 JSON：{"titles":["…6条…"],"content":"正文","cards":[{"role":"封面","title":"主标题","lines":["副标题"]},{"role":"清单页","title":"…","lines":["…","…","…"]}],"tags":["…"],"location":"城市 · 区（· 门店）","timeTip":"建议时段"}')
        : '只输出严格 JSON：{"titles":["…6条…"],"content":"正文","screens":["第一屏/第一句","…"],"tags":["…"],"location":"城市 · 区（· 门店）","timeTip":"建议时段"}',
    ].filter(Boolean).join('\n');
  }

  /** 这一篇的 user：选题 + 要讲的 + 这件真事 + 读者 + 知识库（账号自己的料放前头） */
  function buildUser(pack, item, extraKb) {
    const a = pack.account;
    const kb = [String(extraKb || '').trim(), String(a.kb || '').trim()].filter(Boolean).join('\n\n');
    return [
      '【选题】' + String(item.title || ''),
      '【这一篇要讲的】' + String(item.brief || ''),
      (String(item.fact || '').trim() ? '【这件真事（必须落在这上面）】' + String(item.fact || '') : ''),
      a.audience ? ('【读者】' + a.audience) : '',
      '【知识库】\n' + kb,
    ].filter(Boolean).join('\n\n---\n\n');
  }

  return {
    CARRIERS, CARRIER_ORDER, FORMS, FORM_ORDER, KIND_OF_FORM, TYPE_OF_GROUP,
    FORM_ALIAS, FORM_VARIANT, carriersForForm, carrierForForm, outFor,
    PLAN_VERSION, isVideoPlatform, outletsFor, defaultCarrierFor, resolveCarrierFor,
    LEN, PLATFORM_RULES, problems,
    register,
    industry, list, groups, planGroupsFor, topics, groupOf, topicOf, groupOff, GROUPS_OFF, KNOWLEDGE_FORMS,
    carrierName, formName, carrierToForm, formToCarrier, carrierLine, formsLine, groupName,
    formKey, formVariant, formInfo, formsOf, formOpts, formChoices, whyFor, imagePlanRule,
    itemOf, plan, mergeDone, withCarrier, nextForForm, nextForGroup,
    locationFor, isLocal, lenOf,
    noteRules, goalRule, buildSystem, buildUser,
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = TopicTable;
