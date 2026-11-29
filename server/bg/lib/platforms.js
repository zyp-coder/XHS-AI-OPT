/**
 * platforms.js — 发布平台基座（唯一真源）
 *
 * 「发笔记」这条线（向导 → 成稿 → 出图）原来整条写死小红书。现在多平台：
 *   📕 小红书 = note 基座（图文笔记体系，与改动前逐字一致，别乱动）
 *   🎵 抖音 / ⚡ 快手 = short 基座（口播短视频为主，两家只差口吻与话题生态）
 *   🐟 闲鱼 = market 基座（搜索型交易帖：标题堆关键词、描述讲交付，没有话题标签体系）
 *
 * 谁读这份表：
 *   background.js 的八发提示词（卖点/人群/话题/成稿/改稿/图文提示词/口播稿/素材清单）按 base 取规则段；
 *   popup.js 的向导① 平台卡、⑤ 出图的两条路与表现形式按 paths/styles 取。
 *
 * 加平台/改口径只动这个文件——提示词里别再出现写死的「小红书」。
 */
(function () {
  'use strict';

  /** 平台枚举：顺序＝向导里的展示顺序（小红书放第一位＝默认） */
  const LIST = [
    {
      id: 'xhs',
      name: '小红书',
      icon: '📕',
      base: 'note',
      contentWord: '笔记',          // 这一篇在那个平台叫什么（进 UI 文案与提示词）
      flowWord: '发笔记',
      homeHint: '主页简介 / 私信我',
      topicWord: '引导话题',        // ③ 那一步选中的东西，在这一发提示词里叫什么
      topicNoun: '话题',            // 同上，但给界面格子用（要名词，不要动词）
      hint: '图文 / 视频笔记，靠话题标签找流量',   // 向导① 平台卡上那行小字
      pasteWord: '粘贴发布',        // 复制完文案后让用户去哪儿干什么
    },
    {
      id: 'douyin',
      name: '抖音',
      icon: '🎵',
      base: 'short',
      contentWord: '视频',
      flowWord: '发视频',
      homeHint: '点我头像看主页 / 评论区聊',
      topicWord: '引导选题',
      topicNoun: '选题',
      hint: '短视频为主，标题要勾人、前三秒定生死',
      pasteWord: '粘贴发布',
    },
    {
      id: 'kuaishou',
      name: '快手',
      icon: '⚡',
      base: 'short',
      contentWord: '视频',
      flowWord: '发视频',
      homeHint: '点我头像看主页 / 评论区聊',
      topicWord: '引导选题',
      topicNoun: '选题',
      hint: '短视频为主，说人话、接地气',
      pasteWord: '粘贴发布',
    },
    {
      id: 'xianyu',
      name: '闲鱼',
      icon: '🐟',
      base: 'market',
      contentWord: '宝贝',
      flowWord: '上架',
      homeHint: '站内私信',
      topicWord: '上架方向',
      topicNoun: '上架方向',
      hint: '商品帖，靠搜索关键词进人',
      pasteWord: '粘贴上架',
    },
  ];

  /** 出图的两条路：顺序＝出图页卡片顺序（第一个是该平台主推的那条路） */
  const PATHS = {
    note: ['image', 'video'],
    short: ['video', 'image'],
    market: ['image'],
  };
  const PATH_LABEL = {
    note: { image: '图文', video: '视频' },
    short: { image: '图文', video: '视频' },
    market: { image: '商品帖' },
  };

  /** 表现形式：每个（基座 × 路）可用哪几种。
   *  k＝名字（background 的规则字典按名字取），d＝给用户看的一句话，a＝素材清单提示词里的括号说明 */
  const STYLES = {
    note: {
      image: [
        { k: '清单卡片式', d: '1234 条并列、一条一屏，数字 / 短句打头——底色 + 大字就够，不用备图', a: '图文，底色+大字，几乎不用图' },
        { k: '教程步骤式', d: '第一步…第二步…，要过程画面（自己的操作截图最好），提示词会写清每步截什么', a: '图文，要过程/操作截图' },
        { k: '对比测评式', d: '前后 / 新旧 / AB 对着看，一张一个对比点——得有能对比的图', a: '图文，要前后/AB 对比图' },
        { k: '经验故事式', d: '叙事口吻、情绪打底，配氛围 / 场景图', a: '图文，要氛围/场景图' },
      ],
      video: [
        { k: '口播讲解', d: '大字文本动效 + 配音，本机直接出片，不用准备素材', a: '视频，大字动效+配音，不用图' },
        { k: '卡片轮播口播', d: '多张卡片切换 + 同一条口播，每卡一张底图；稿子按「一行一屏大字」写', a: '视频，每卡一张底图' },
      ],
    },
    short: {
      video: [
        { k: '口播讲解', d: '大字文本动效 + 配音，本机直接出片，不用准备素材', a: '视频，大字动效+配音，不用图' },
        { k: '卡片轮播口播', d: '多张卡片切换 + 同一条口播，每卡一张底图；稿子按「一行一屏大字」写', a: '视频，每卡一张底图' },
      ],
      image: [
        { k: '清单卡片式', d: '一屏一句大字，滑过去一条一个信息点——几乎不用备图', a: '图文，9:16 一屏一句大字，几乎不用图' },
        { k: '教程步骤式', d: '一屏一步，要过程画面（自己的操作截图最好）', a: '图文，一屏一步，要过程/操作截图' },
        { k: '对比测评式', d: '一屏一个对比点（前后 / 新旧 / AB），得有能对比的图', a: '图文，要前后/AB 对比图' },
        { k: '经验故事式', d: '叙事口吻、情绪打底，配氛围 / 场景图', a: '图文，要氛围/场景图' },
      ],
    },
    market: {
      image: [
        { k: '服务介绍式', d: '主图写清「我提供什么」，详情图讲交付流程与适合谁——买家看完就敢私信', a: '商品帖图，要服务介绍/交付流程/适合谁的说明图' },
        { k: '案例展示式', d: '主图一个结果 / 场景，详情图摆过程与对比——用图证明你真做过', a: '商品帖图，要过程/对比/结果展示图' },
      ],
    },
  };
  const STYLE_DEFAULT = {
    note: { image: '清单卡片式', video: '口播讲解' },
    short: { image: '清单卡片式', video: '口播讲解' },
    market: { image: '服务介绍式' },
  };

  /** ⑤ 出图两条路的卡片文案（按平台说人话，别让用户猜） */
  const PATH_CARDS = {
    note: {
      image: { title: '做图文', desc: '出「封面 + 配图」两段提示词，粘到千问 / 即梦 / 可灵等 AI 出图工具出图；标题、正文直接用上一步定好的成稿。', cta: '生成图文提示词', redo: '看 / 重出提示词' },
      video: { title: '做视频', desc: '把这版成稿写成口播稿，带进「字效编辑器」，本机直接出一版竖版成片（不用装剪辑软件）。', cta: '生成口播稿', redo: '看 / 重出稿子' },
    },
    short: {
      video: { title: '做视频', desc: '把这条文案写成口播稿，带进「字效编辑器」，本机出一版 9:16 竖版成片——这个平台的流量就吃这个格式。', cta: '生成口播稿', redo: '看 / 重出稿子' },
      image: { title: '做图文', desc: '出「封面 + 图文页」两段提示词，拿去 AI 出图工具做一版图文（一屏一句大字）。', cta: '生成图文提示词', redo: '看 / 重出提示词' },
    },
    market: {
      image: { title: '做商品帖图', desc: '出「主图 + 详情图」两段提示词，配合上一步定好的标题与描述一起上架。', cta: '生成主图提示词', redo: '看 / 重出提示词' },
    },
  };

  /* ─────────── 提示词规则段 ───────────
     每块 = { role, lines }：role 是这一发的身份句，lines 是按平台分叉的规则行。
     通用规则（人设 / 知识库 / JSON 结构 / 产品名）由 background.js 拼，不在这里。 */
  /* ════════ 🏷 话题（#）口径：数量的唯一真源 ════════
   * 老板定（2026-11-28）：话题不是侧栏里的一串词，是**写在正文末尾那一行**的 `#词 #词`——
   * 三类笔记（长文／图文／视频）都得带，发出去的稿面上肉眼看得见。
   * 数量往上调（原来满世界 slice(0,8) 把 AI 给的剪没了）：小红书 10~12，抖音/快手 6~8，闲鱼是检索词不带 #。
   * 五类配比固定：垂类 / 场景人群 / 本地 / 产品 / 泛流量——不够就先砍泛流量、再砍产品，垂类与本地保前。 */
  const TAG_BY_BASE = {
    note: { target: 10, max: 12 },
    short: { target: 6, max: 8 },
    market: { target: 5, max: 6 },
  };
  const TAG_MIX = [['垂类词', 'k'], ['场景人群词', 'p'], ['本地词', 'g'], ['产品词', 'n'], ['泛流量词', 'c']];
  /** 每家的配比（总数不同，砍的顺序一样：先砍泛流量、再砍产品，垂类与本地保前） */
  const TAG_MIX_BY_BASE = {
    note: { k: 3, p: 3, g: 2, n: 1, c: 1 },
    short: { k: 2, p: 2, g: 2, n: 1, c: 1 },
  };

  const RULES = {
    note: {
      sell: {
        role: '你是小红书产品运营。帮博主把"这次要卖什么"提炼成可单独推广的【卖点候选】（是价值主张，不是产品名）。',
        lines: [
          '每个卖点附：解决谁的什么问题(why)、是否适合作一篇主打(priority 高/中/低)、属于哪个 type(工具/情绪/混合)、以及适合的 play(这篇的内容打法：工具型=教程/避坑/测评/对比 之一；情绪型=测试/共鸣/种草/剧情 之一)。',
        ],
      },
      people: {
        role: '你是小红书选题策划。给定选定的【卖点】，推导它覆盖的【目标人群】。',
        lines: [
          '每个含 name(人群一句话，如"准备提前还房贷的上班族")、pain(痛点/不安)、scene(什么场景会点进来)、timing(发布时机)。',
        ],
      },
      topic: {
        role: '你是小红书选题策划。给定【选定卖点】+ 【已选定的人群】，为"这些人群 × 这个卖点"产出可发的小红书【候选话题】。',
        lines: [
          '候选话题：基于这些人群的真实痛点 + 小红书生态（身份认同/情绪共鸣/干货避坑/反常识观点）给出 6 个能直接当发帖方向的话题。',
        ],
      },
      draft: {
        role: '你是小红书爆款图文笔记写手，帮博主生成一篇可直接发布的图文笔记素材（要能直接发，不是草稿）。',
        lines: [
          '3) 标题给 3 个候选：A=强钩子型、B=悬念型、C=干货型，都要吸引点击。',
          '4) 正文按“钩子开场→共情/转折→干货分点→收在内容本身”组织，口语化、分段清晰；只讲内容本身，不介绍产品、不带卖点、不写承接或引导；语气要完全贴合所选人群的口吻和痛点，让这群人有共鸣。',
          '5) ' + tagRuleOfBase('note') + '话题只交在 tags 数组里，正文末尾那行 # 由系统拼，你别在正文里写 #。',
          '6) 给建议发布时间段 timeTip（如 12:00-13:00）。',
        ],
      },
      revise: {
        role: '你是小红书爆款图文笔记写手。用户手里有一篇【现有正文】，提了一句修改要求，你按这个要求改一版。',
        lines: [
          '结构仍是小红书图文：钩子开场→干货分点→收在内容本身；不写产品软广与承接引导；标题给 3 个候选、' + tagShortOfBase('note') + '。',
        ],
        tagHint: tagShortOfBase('note'),
        titleHint: 'A强钩子/B悬念/C干货',
      },
      visual: {
        role: '你是小红书图文的视觉指令工程师。',
        size: '竖版 3:4',
        shots: '每张图都是竖版 3:4，一张只讲正文里那一句：写清这张要讲什么 + 画面怎么呈现（人、实物、界面、格子这些看得见的具体东西）；' +
          '版式上给要写进图上的那一句留出位置（那一句由生图引擎画在图上，不归你写）。',
        cover: [
          '【封面提示词】写清：竖版 3:4 小红书封面；画面主体与场景；构图与留白位置（给标题留出位置）；配色与光线；风格（贴合账号人设与产品调性）；以及封面文字该写什么——给两句原文：①点题句（≤10 字，说清"这是什么、给谁看"）②钩子句（≤12 字，让人想点开）。',
          '封面必须让人在信息流里扫一眼就知道这篇是干什么的：点题句不能省，也不许只甩一句脱离上下文的半截话——反例「评论还是我自己翻」「我不想再熬夜了」：外人看不出讲什么，像是发错了。',
        ],
      },
      voice: {
        role: '你是小红书口播短视频的撰稿人。',
        head: '把下面这篇已经定稿的图文笔记，改写成一段可以直接照着念的【口播稿】（旁白）。',
        lines: [
          '6) 全稿 150~260 字，按每字约 0.25 秒算正好是 40~60 秒。',
          '7) 这是「我」对着镜头念的稿：第一人称口吻，像跟面前的人说话；别写成知识科普电台腔（科普长口吻是「长文稿」那条路的活，两边不许串）。',
        ],
      },
      longform: {
        role: '你是小红书长文模式的撰稿人——懂这行的人写的科普长文，读者看完觉得「这人真明白」，不是营销号凑字数。',
        head: '下面这篇是已经定稿的短文。你的活不是把它换个排版，是照着它**扩写成一篇讲透的长文**：每个判断都要有来由、有标准、有做法；原稿一句话带过的地方，正是你要展开的地方。',
        lines: [
          '6) 不设字数限制（别自己收着写，也别为凑字数注水）——把这条讲透为准，读完应该是一篇拿得出手的科普长文，不是一段扩了两句的短文。',
          '7) 必须结构化：分出清楚的层级，让人扫一眼就知道讲了哪几件事。怎么切由内容自己定——能并列的就列点、有先后的就标步骤、是对错对照的就成对写；小标题单独一行、短（不带标点）。不许一路平铺成几段散文。',
          '8) 专业感从这三处来：讲清背后的原理与因果、给出读者自己能上手比一比的判断标准、点破多数人会踩的误区与代价。行业常规做法、通用原理、公开常识都可以写。',
          '9) 知识普及口吻：讲清「是什么 / 为什么 / 怎么判断 / 怎么做」；第一人称尽量弱，不编个人经历、不讲故事线、不搞情绪钩子。',
        ],
      },
      /* ✍️ 长文线的改稿（2026-11-27 老板定：改稿那一发直接出长文，稿形必须跟图文那条分开）——
         图文改稿守 500~800 字段文，这一档守上面这套长文稿形，谁也不许把对方拽成自己的样子。 */
      reviseLong: {
        role: '你是小红书长文模式的撰稿人。用户手里有一篇【现有正文】，提了一句修改要求——你按这个要求改，改出来的仍然是一篇讲透的长文，不是短文。',
        lines: [
          '结构仍是长文：分层清楚、有小标题（单独一行、不带标点）、能并列的列点、有先后的标步骤；不许改回「一段钩子＋几条干货」那种图文短文形，也不许越改越短。',
          '不设字数限制：把改的这块讲透为止——原理、判断标准、常见误区，原稿一句话带过的就展开。',
          '原有的事实、人设口吻、已经写对的地方一个字不许丢；新加的只有解释和依据，不许编数字、案例、效果、承诺。',
        ],
        tagHint: tagShortOfBase('note'),
        titleHint: 'A强钩子/B悬念/C干货',
      },
      /* 📝 引流线的长文（2026-10-19 老板定稿：调性跟知识那条分开）——这行本人说话，不是科普条目 */
      longformD: {
        role: '你是小红书长文模式的撰稿人——这个号就是干这行的本人，写给正在挑、正在比的人看。',
        head: '把下面这篇已经定稿的内容，整篇重排成一篇【长文稿】：发的时候走小红书长文模式，它自己排版——你只管把字写好、把段分清。',
        lines: [
          '6) 不设字数限制（2026-11-27 老板定：长文一律不封顶，图文才收在 500~800）——把这段经历讲透为准，别注水；小标题可有可无——连着讲完更顺就别硬切，要切就单独一行、短（≤12 字、不带标点）。',
          '7) 第一人称：写你亲手处理过的情况、客户真问过真踩过的坑；通篇不带产品名、不报价。',
          '8) 这是长文不是口播：别写成一行一句的口播旁白；该分层分层、该列点列点，怎么把这段经历讲清楚怎么排，但整篇要有层次、不许一路平铺到底。',
        ],
      },
      asset: {
        role: '你是小红书图文 / 视频的素材筹备助手。',
        lines: [],
      },
    },

    short: {
      sell: {
        role: '你是短视频（抖音 / 快手）操盘手。帮博主把"这次要卖什么"提炼成可单独拍一条的【卖点候选】（是价值主张，不是产品名）。',
        lines: [
          '每个卖点附：解决谁的什么问题(why)、是否适合作一条主打(priority 高/中/低)、属于哪个 type(工具/情绪/混合)、以及适合的 play(这条视频的打法：工具型=口播教程/避坑/对比/亲测 之一；情绪型=吐槽/共鸣/剧情/真实经历 之一)。',
          '短视频卖点要"一句话说得清、三秒抓得住"：说不清的卖点直接降级，别硬凑。',
        ],
      },
      people: {
        role: '你是短视频选题策划。给定选定的【卖点】，推导它覆盖的【目标人群】。',
        lines: [
          '每个含 name(人群一句话)、pain(痛点/不安)、scene(刷到什么内容会停下来看完)、timing(什么时间/什么状态下会刷到)。',
          '短视频的关键是"停下来"：人群要挑那些刷到你的开场就会停手的人。',
        ],
      },
      topic: {
        role: '你是短视频选题策划。给定【选定卖点】+ 【已选定的人群】，产出可以拿去拍的【候选选题】。',
        lines: [
          '候选选题：6 个能直接开拍的视频选题（是"拍什么"，不是发帖话题）——每个都要能一句话说清"拍什么、给谁看、为什么有人愿意看完"。',
          '按短视频生态挑：信息差、强对比、亲测避坑、真实经历、情绪共鸣、反常识观点——开头三秒就得有钩子，平铺直叙的选题一律不要。',
        ],
      },
      draft: {
        role: '你是短视频（抖音 / 快手）操盘手，帮博主写一条能直接开拍的视频文案（要能直接念、直接发，不是草稿）。',
        lines: [
          '3) 标题给 3 个候选（都控制在 30 字内、都要带钩子）：A=痛点直击型（前半句戳痛、后半句给解法）、B=反常识型（“别再 XX 了”这类）、C=数字结果型。',
          '4) 正文＝这条视频的台词：前 3 秒必须一句话抓住人（说清“这条讲什么、为什么值得看完”）；中间每句一个信息点、口语短句（一句别超 20 字）、按意思分段讲；结尾把这条讲完就收住，不写看主页 / 私信我 / 评论区聊。总长 200~400 字（约 60~90 秒）。',
          '5) ' + tagRuleOfBase('short') + '话题只交在 tags 数组里，发布时拼在文案末尾那一行，你别在正文里写 #。',
          '6) 给建议发布时间段 timeTip（如 12:00-13:00、19:00-21:00）。',
        ],
      },
      revise: {
        role: '你是短视频（抖音 / 快手）操盘手。用户手里有一条【现有文案】，提了一句修改要求，你按这个要求改一版。',
        lines: [
          '结构仍是短视频台词：前三秒钩子→每句一个信息点、短句→结尾收在内容本身；标题给 3 个候选、' + tagShortOfBase('short') + '，总长 200~400 字。',
        ],
        tagHint: tagShortOfBase('short'),
        titleHint: 'A痛点直击/B反常识/C数字结果',
      },
      visual: {
        role: '你是竖版短视频的视觉指令工程师。',
        size: '竖版 9:16',
        shots: '每张图都是竖版 9:16（一屏一张），一张只讲文案里那一句：写清这屏要讲什么 + 画面怎么呈现（看得见的具体东西，别只写"展示产品"）；' +
          '字少、字大、一眼看懂，版式上给要写进图上的那一句留出位置。',
        cover: [
          '【封面提示词】写清：竖版 9:16 封面（这条视频的第一屏，也是图文的第一张）；画面主体与场景；主体居中偏上、下方留出信息区；配色与光线；风格（贴合账号人设与产品调性）；以及封面文字该写什么——给两句原文：①点题句（≤9 字，说清"这是什么、给谁看"）②钩子句（≤10 字，让人想停下来）。',
          '这个平台的封面是在快速滑动里被扫到的：字少、字大、一眼看懂，别堆两句以上，也别用外人看不懂的半截话。',
        ],
      },
      voice: {
        role: '你是竖版短视频的口播稿撰稿人。',
        head: '把下面这条已经定稿的文案，改写成一段可以直接照着念的【口播稿】（旁白）。',
        lines: [
          '6) 全稿 200~350 字，按每字约 0.25 秒算大约 50~90 秒；每 15~20 秒要有一个小钩子（反问 / 转折 / 抛结论），别让节奏平下来。',
          '7) 这是「我」对着镜头念的稿：第一人称口吻，像跟面前的人说话；别写成知识科普电台腔（科普长口吻是「长文稿」那条路的活，两边不许串）。',
        ],
      },
      longform: {
        role: '你是文字内容的撰稿人——科普口吻，把一条知识讲透。',
        head: '下面这篇是已经定稿的短文。你的活不是把它换个排版，是照着它**扩写成一篇讲透的长文**：每个判断都有来由、有标准、有做法；原稿一句话带过的地方就是要展开的地方。',
        lines: [
          '6) 不设字数限制（2026-11-27 老板定：长文一律不封顶，图文才收在 500~800）——讲透为准，也别凑字数注水。',
          '7) 必须结构化：层级分清楚，能并列的列点、有先后的标步骤、对错对照的成对写；小标题单独一行、短（≤12 字、不带标点）。不许一路平铺成几段散文。',
          '8) 知识普及口吻：讲清「是什么 / 为什么 / 怎么判断 / 怎么办」；第一人称尽量弱，不编个人经历、不讲故事线、不搞情绪钩子。',
        ],
      },
      /* 📝 引流线的长文（同上：跟知识那条的科普腔分开） */
      longformD: {
        role: '你是文字内容的撰稿人——以这行从业者的身份，写给正在比较的人看。',
        head: '把下面这篇已经定稿的内容，整篇重排成一篇【长文稿】：发的时候走平台的文字/长文模式，它自己排版——你只管把字写好、把段分清。',
        lines: [
          '6) 全篇 600~1200 字，分成 3~6 段；小标题按顺不顺来，别为切段硬加。',
          '7) 第一人称、有具体场景：你亲手处理过的情况、客户真踩的坑；通篇不带产品名、不报价。',
          '8) 段落为主、别堆编号列表，也别写成一行一句的口播旁白。',
        ],
      },
      asset: {
        role: '你是短视频的素材筹备助手。',
        lines: [
          '★ 这条视频若走「口播讲解」，基本不用备图，别硬凑条目；走「卡片轮播口播」才需要每卡一张底图。',
        ],
      },
    },

    market: {
      sell: {
        role: '你是闲鱼卖家。帮博主把"这次要卖什么"提炼成能单独挂一条链接的【卖点候选】（卖的是服务 / 资料 / 陪跑这类，不是实物）。',
        lines: [
          '每个卖点附：解决谁的什么问题(why)、是否适合作一条主打(priority 高/中/低)、属于哪个 type(工具/情绪/混合)、以及适合的 play(这条链接的切入角度：痛点解决/案例展示/服务介绍/交付说明 之一)。',
          '闲鱼是搜索场：卖点必须写成买家会主动搜的词能对上的东西，别用品牌自嗨的说法。',
        ],
      },
      people: {
        role: '你是闲鱼卖家运营。给定选定的【卖点】，推导它覆盖的【买家画像】。',
        lines: [
          '每个含 name(买家一句话)、pain(他现在卡在哪)、scene(什么情况下会去闲鱼搜这个词)、timing(什么阶段会来搜)。',
          '闲鱼买家是带着明确需求来的：人群要挑"已经知道自己要解决问题、正在找方案"的人。',
        ],
      },
      topic: {
        role: '你是闲鱼卖家运营。给定【选定卖点】+ 【已选定的人群】，产出可以单独上架的【服务 / 宝贝方向】。',
        lines: [
          '候选方向：6 个能各自挂一条链接的方向——每个都要写清"买家会用什么词搜它"（搜不到就等于不存在）。',
          '按闲鱼的搜索场景挑：买家带着明确需求来找解决方案，所以关键词要对得上他的说法；不玩情绪、不玩悬念。',
          '同一个方向可以换标题重上，所以不必刻意避开已上架过的方向——但别把同一个方向写成 6 遍。',
        ],
      },
      draft: {
        role: '你是闲鱼卖家，帮博主写一条能直接上架的宝贝描述（卖的是服务 / 资料 / 咨询这类），目标是买家搜得到、看得懂、来私信。',
        lines: [
          '3) 标题给 3 个候选：闲鱼靠搜索进人，标题要写成「关键词堆叠」而不是钩子——把「我提供什么 + 买家会搜的词」写清楚（如“小红书起号陪跑 代运营 从0到1 一对一”），30 字内，不玩悬念（看不懂就直接划走），不带 #。',
          '4) 正文＝宝贝描述，按这个顺序写：①一句话说清我提供什么、谁在做；②适合谁 / 解决什么问题（3~4 条，用买家自己的说法）；③具体怎么交付（流程、周期、怎么开始）；④买家最常问的 2~3 个问答；⑤怎么联系（站内私信，说清发什么给我）。总长 300~600 字，说人话、别堆形容词。',
          '5) tags 不给话题标签（闲鱼没有话题体系），改成 3~5 个「买家会搜的关键词」，供标题和描述里自然覆盖。',
          '6) 给建议发布时间段 timeTip（如 12:00-13:00、20:00-22:00）。',
          '8) 价格与交付周期只按【知识库参考】里有的写；资料里没有就别编数字，写一句“具体私信聊”。',
        ],
      },
      revise: {
        role: '你是闲鱼卖家。用户手里有一条【现有宝贝描述】，提了一句修改要求，你按这个要求改一版。',
        lines: [
          '结构仍是闲鱼宝贝描述：提供什么→适合谁→怎么交付→常见问答→站内私信；标题给 3 个堆关键词的候选、tags 给 ' + TAG_BY_BASE.market.target + '~' + TAG_BY_BASE.market.max + ' 个搜索关键词，总长 300~600 字。',
        ],
        tagHint: tagShortOfBase('market'),
        titleHint: '3 个都堆买家会搜的关键词，不玩悬念',
      },
      visual: {
        role: '你是闲鱼宝贝图的视觉指令工程师。',
        size: '方形 1:1',
        shots: '每张图（方形 1:1 或竖版 3:4）只讲描述里那一句，一张一个信息点（交付流程 / 适合谁 / 常见问题）：' +
          '写清这张要讲什么 + 画面怎么呈现（流程图、对照表、实物摆拍都算）；版式上给要写进图上的那一句留出位置。',
        cover: [
          '【主图提示词】写清：方形 1:1 主图（闲鱼列表里的小图）；画面主体与场景；配色与光线；风格（贴合账号人设与产品调性）；以及主图文字该写什么——给两句原文：①是什么（≤10 字，说清提供什么服务）②信任状（≤12 字，如“做了 X 年”“服务过 X 位”，只写知识库里有依据的，没有就不写）。',
          '闲鱼主图是在列表里被扫到的：一眼看懂卖什么最重要，别玩悬念、别只放一张风景图。',
        ],
      },
      voice: {
        role: '你是口播稿撰稿人。',
        head: '把下面这条已经定稿的描述，改写成一段可以直接照着念的口播稿。',
        lines: ['6) 全稿 150~260 字，按每字约 0.25 秒算大约 40~60 秒。',
          '7) 这是「我」念的稿：第一人称口吻；别写成科普电台腔（科普长口吻归「长文稿」那条路）。'],
      },
      longform: {
        role: '你是长文撰稿人——科普口吻。',
        head: '把下面这条已经定稿的内容，整篇重排成一篇【长文稿】：分小标题段，排版交给平台。',
        lines: [
          '6) 全篇 600~1200 字，3~6 个小标题段；知识普及口吻，第一人称尽量弱、不编经历故事。',
        ],
      },
      /* 📝 引流线的长文：闲鱼上「不报价」那条不适用（详情本来要标价），只把腔换成卖家本人说话 */
      longformD: {
        role: '你是长文撰稿人——以卖家本人的身份写，写给来问的人看。',
        head: '把下面这条已经定稿的内容，整篇重排成一篇【长文稿】：排版交给平台。',
        lines: [
          '6) 全篇 600~1200 字，3~6 段；第一人称、讲你实际做过的情况，开头两三句先把人钉住。',
        ],
      },
      asset: {
        role: '你是闲鱼卖家运营的素材筹备助手。',
        lines: [
          '★ 闲鱼的主图 / 详情图是给买家看的凭证：优先列交付流程、案例对比这类能建立信任的图，别列纯装饰图。',
        ],
      },
    },
  };

  /** 平台红线：拼进所有对外产出的提示词（成稿 / 改稿 / 口播稿 / 图文提示词）
   *  wxvideo＝视频号（发布通道，不进写稿向导；发前 AI 适配改稿按这套扫雷） */
  const COMPLIANCE = {
    note: [
      '★ 平台红线：正文里不出现站外平台名、渠道词、链接、二维码或微信号（如"微信""小程序""公众号""加V"）；也不写承接或引导（主页简介 / 私信我 / 点我头像 / 评论区聊都别出现）。不承诺效果、不报数字化成效、不写"最/保证/永久"这类词。',
    ],
    short: [
      '★ 平台红线：文案里绝不出现「小红书」「快手」这类竞品平台名，也不写"加微信 / 留邮箱 / 私信发资料"这类站外导流话；也不写承接或引导（点我头像看主页 / 评论区聊都别出现）。不承诺效果、不报数字化成效、不写"最/保证/永久"这类词。',
    ],
    market: [
      '★ 平台红线：不出现微信 / QQ / 电话 / 二维码，不写"加V""去别的平台下单"——也不写承接或引导（站内私信、主页简介都别出现）。不承诺效果、不写"包过 / 保证 / 稳赚"这类词。',
    ],
    wxvideo: [
      '★ 平台红线：这是微信视频号，文案里不出现「小红书」「抖音」这类别家平台名——更不写"加微信 / 留微信号 / 私信发资料"这类话（正文别当引流文献）；也不写承接或引导（点我头像 / 主页简介都别出现）。不承诺效果、不报数字化成效、不写"最/保证/永久"这类词。',
    ],
  };

  /** ☆ 发布通道（发布队列「排＋发」用的三家）：跟上面的 LIST 分开——视频号只做发布通道、不进写稿向导。
   *  videoOnly＝这家只收视频：图文篇的平台章不出现它（老板 2026-10-09 口径：视频的就都可以发，图文的就只能小红书和抖音）。
   *  顺序＝队列行里平台章的展示顺序。
   *  postImg / postVideo＝到点执行打开这张发布页；只长在收图/收视频的那家上（视频号只有 postVideo）。 */
  const PUB_CHANNELS = {
    xhs: { id: 'xhs', ico: '📕', nm: '小红书', base: 'note', videoOnly: false, creator: 'https://creator.xiaohongshu.com',
      postImg: 'https://creator.xiaohongshu.com/publish/publish?source=official',
      postVideo: 'https://creator.xiaohongshu.com/publish/publish?source=official' },
    douyin: { id: 'douyin', ico: '🎵', nm: '抖音', base: 'short', videoOnly: false, creator: 'https://creator.douyin.com',
      postImg: 'https://creator.douyin.com/creator-micro/content/post/image?enter_from=publish_page&media_type=image&type=new',
      postVideo: 'https://creator.douyin.com/creator-micro/content/post/video?enter_from=publish_page&media_type=video&type=new' },
    channels: { id: 'channels', ico: '🎥', nm: '视频号', base: 'wxvideo', videoOnly: true, creator: 'https://channels.weixin.qq.com',
      postVideo: 'https://channels.weixin.qq.com/platform/post/create' },
  };
  /** 按篇形式算出这篇的发布通道有哪些（视频篇 📕🎵🎥 三家；图文篇 📕🎵 两家） */
  function pubChannelsFor(isVideoForm) {
    return Object.keys(PUB_CHANNELS).filter(id => !PUB_CHANNELS[id].videoOnly || !!isVideoForm);
  }

  /** ⑤ 出图页上「拿到这份料之后怎么发」的一句话（按路给，别让用户自己猜） */
  const TIPS = {
    note: {
      image: '出好图后：小红书「+」→ 上传封面和配图 → 标题 / 正文 / 标签点左下「📋 复制发布文案」。',
      video: '字效编辑器「③ 音色」「④ 风格」两栏挑好 → 点出片，出一条竖版成片直接下载。',
    },
    short: {
      image: '出好图后：抖音 / 快手「+」→ 上传图文 → 标题 / 文案 / 话题点左下「📋 复制发布文案」。',
      video: '字效编辑器「③ 音色」「④ 风格」两栏挑好 → 点出片，出一条 9:16 竖版成片直接下载。',
    },
    market: {
      image: '出好图后：闲鱼「发布」→ 主图 / 详情图按顺序传上去 → 标题、描述、关键词点左下「📋 复制发布文案」粘贴过去。',
    },
  };

  const BY_ID = {};
  LIST.forEach(p => { BY_ID[p.id] = p; });
  const DEFAULT_ID = 'xhs';

  /** 未知 id 一律回落到小红书（老数据没有平台字段时也走这儿） */
  function get(id) {
    return BY_ID[String(id || '')] || BY_ID[DEFAULT_ID];
  }
  function ids() { return LIST.map(p => p.id); }
  function baseOf(id) { return get(id).base; }
  function pathsOf(id) { return (PATHS[baseOf(id)] || PATHS.note).slice(); }
  function pathLabel(id, path) { return ((PATH_LABEL[baseOf(id)] || {})[path]) || path; }
  function pathCard(id, path) { return ((PATH_CARDS[baseOf(id)] || {})[path]) || null; }
  function stylesOf(id, path) { return (((STYLES[baseOf(id)] || {})[path]) || []).slice(); }
  function styleKeys(id, path) { return stylesOf(id, path).map(s => s.k); }
  function defaultStyleOf(id, path) { return ((STYLE_DEFAULT[baseOf(id)] || {})[path]) || ''; }
  function rulesOf(id, key) { return ((RULES[baseOf(id)] || {})[key]) || null; }
  function complianceOf(id) { return ((COMPLIANCE[baseOf(id)]) || []).slice(); }
  function topicWord(id) { return get(id).topicWord || '引导话题'; }
  function topicNoun(id) { return get(id).topicNoun || '话题'; }

  /** 标签字段在④里叫什么：小红书/抖音是话题，闲鱼是搜索关键词（用途不同，别混着叫） */
  function tagLabel(id) {
    return baseOf(id) === 'market' ? '🔍 搜索关键词（写进标题和描述，不是发出去的 #）' : '🏷 话题标签';
  }
  /** 同上，但给提示词的输入块名用（不带 emoji 与解释） */
  function tagField(id) { return baseOf(id) === 'market' ? '搜索关键词' : '话题标签'; }
  /** ⑤ 出图页「拿到这份料之后怎么发」那句话 */
  function tipOf(id, path) { return ((TIPS[baseOf(id)] || {})[path]) || ''; }
  /** ③ 这一步在这平台上是干什么的（步条小字 + ② 标题用） */
  function topicStepHint(id) {
    const base = baseOf(id);
    if (base === 'market') return '挂哪几个方向';
    if (base === 'short') return '拍什么';
    return '聊什么';
  }

  /* ════════ 🏷 话题工具（口径那两份常量在 RULES 上面）════════ */
  /** 这一家每类给几个（AI 按这个配词，界面按这个分色） */
  function tagMixOf(id) { return Object.assign({}, TAG_MIX_BY_BASE[baseOf(id)] || TAG_MIX_BY_BASE.note); }
  /** 类名（界面图例／回执文案用） */
  function tagCatName(k) { const hit = TAG_MIX.filter(m => m[1] === k)[0]; return hit ? hit[0] : k; }
  /** 按基座取（RULES 那张表里直接用——那时 BY_ID 还没建好，不能走 baseOf） */
  function tagRuleOfBase(base) {
    if (base === 'market') {
      return '搜索关键词给 ' + TAG_BY_BASE.market.target + '~' + TAG_BY_BASE.market.max + ' 个真实检索词（这是交易帖的关键词，不带 # 号）。';
    }
    const c = TAG_BY_BASE[base] || TAG_BY_BASE.note;
    const mix = TAG_MIX_BY_BASE[base] || TAG_MIX_BY_BASE.note;
    return '话题给 ' + c.target + '~' + c.max + ' 个，按这五类配：' + TAG_MIX.map(m => m[0] + ' ' + mix[m[1]] + ' 个').join(' ＋ ')
      + '——垂类词、本地词排前面，凑不够就少给泛流量；词要能在平台上真搜到，不造词、不带 # 号（发布时自动拼在正文末尾另起一行）。';
  }
  function tagShortOfBase(base) {
    if (base === 'market') return TAG_BY_BASE.market.target + '~' + TAG_BY_BASE.market.max + ' 个买家会搜的关键词、不带 #';
    const c = TAG_BY_BASE[base] || TAG_BY_BASE.note;
    return c.target + '~' + c.max + ' 个（垂类/场景人群/本地/产品/泛流量），不带 # 号——发布时拼在正文末尾另起一行';
  }
  /** 短版口径（填在 tagHint 那种句子里，别把整段规矩塞进去） */
  function tagShortOf(id) { return tagShortOfBase(baseOf(id)); }
  function tagCapOf(id) { return (TAG_BY_BASE[baseOf(id)] || TAG_BY_BASE.note).max; }
  /** 目标个数（低于它就该提醒补话题） */
  function tagTargetOf(id) { return (TAG_BY_BASE[baseOf(id)] || TAG_BY_BASE.note).target; }
  /** 喂各发提示词的那一段规矩（别再每发各写一句「3~6 个」） */
  function tagRuleOf(id) { return tagRuleOfBase(baseOf(id)); }
  function tagNoun(id) { return baseOf(id) === 'market' ? '关键词' : '话题'; }
  /** 洗一批词：去空、去 #、去重、按平台上限截 */
  function tagNorm(id, tags) {
    const out = [];
    (Array.isArray(tags) ? tags : []).forEach(t => {
      const s = String(t == null ? '' : t).trim().replace(/^[#＃]+/, '').replace(/\s+/g, '').slice(0, 24);
      if (s && out.indexOf(s) === -1) out.push(s);
    });
    return out.slice(0, tagCapOf(id));
  }
  /** 话题尾行文本：'#a #b #c'（闲鱼＝顿号列检索词）；没词给空串 */
  function tagTail(id, tags) {
    const list = tagNorm(id, tags);
    if (!list.length) return '';
    return baseOf(id) === 'market' ? list.join('、') : list.map(t => '#' + t).join(' ');
  }
  /** 认一行是不是话题尾行：≥2 个「#词」才算（单个 # 词可能是正文里的强调，不当尾行） */
  function tagLineOf(line) {
    const s = String(line == null ? '' : line).trim();
    if (!s || !/^[#＃]/.test(s)) return null;
    const parts = s.split(/[\s、,，;；]+/).filter(Boolean);
    if (parts.length < 2 || !parts.every(p => /^[#＃]/.test(p))) return null;
    const out = parts.map(p => p.replace(/^[#＃]+/, '').trim()).filter(Boolean);
    if (out.length < 2 || out.length !== parts.length) return null;   // 手打到一半（「#词 #」）不算改完
    return out;
  }
  /** 剥掉正文末尾已有的话题行（连着空行），幂等靠它 */
  function stripTagTail(body) {
    const lines = String(body == null ? '' : body).split('\n');
    while (lines.length) {
      const last = lines[lines.length - 1];
      if (!String(last || '').trim()) { lines.pop(); continue; }
      if (tagLineOf(last)) { lines.pop(); continue; }
      break;
    }
    return lines.join('\n').replace(/\s+$/, '');
  }
  /** 正文＋话题 → 带尾行的成稿（空两行接上，肉眼看得见、手能改）；重复调用不会叠两层 */
  function withTagTail(id, body, tags) {
    const head = stripTagTail(body);
    const tail = tagTail(id, tags);
    if (!tail) return head;
    return head ? head + '\n\n' + tail : tail;
  }

  /** 正文框实测字数上限（超了平台自己截，话题那行会被截没）：只填实测过的，没实测的给 0＝不硬剪 */
  function bodyCapOf(id) { return String(id || '') === 'xhs' ? 1000 : 0; }
  /** 正文＋话题一起塞进上限：装不下就从队尾（泛流量→产品）丢词，还不够就按整行收正文——丢了什么一律报出来 */
  function fitTagTail(id, body, tags, capChars) {
    const cap = Number(capChars === undefined ? bodyCapOf(id) : capChars) || 0;
    const all = tagNorm(id, tags);
    const head = stripTagTail(body);
    const lines = head.split('\n');
    let list = all.slice(), bodyText = head, clipped = 0;
    for (;;) {
      const tail = tagTail(id, list);
      const full = tail ? (bodyText ? bodyText + '\n\n' + tail : tail) : bodyText;
      if (!cap || full.length <= cap) return { content: full, tags: list, dropped: all.slice(list.length), clippedLines: clipped };
      if (list.length > 4) { list = list.slice(0, list.length - 1); continue; }
      if (lines.length > 1 && bodyText.length > cap * 0.5) { lines.pop(); bodyText = lines.join('\n').replace(/\s+$/, ''); clipped++; continue; }
      return { content: full, tags: list, dropped: all.slice(list.length), clippedLines: clipped, overflow: true };
    }
  }

  const api = {
    LIST, DEFAULT_ID, COMPLIANCE, PUB_CHANNELS,
    get, ids, baseOf, pathsOf, pathLabel, pathCard,
    stylesOf, styleKeys, defaultStyleOf,
    rulesOf, complianceOf, tagLabel, tagField, tipOf, topicStepHint, topicWord, topicNoun,
    pubChannelsFor,
    TAG_BY_BASE, TAG_MIX, TAG_MIX_BY_BASE, tagMixOf, tagCatName,
    tagCapOf, tagTargetOf, tagRuleOf, tagRuleOfBase, tagShortOf, tagShortOfBase, tagNoun, tagNorm, tagTail, tagLineOf, stripTagTail, withTagTail, bodyCapOf, fitTagTail,
    /** 发布通道的元信息（ico / nm / base / videoOnly）；未知 id 回落 null */
    pubChannel: (id) => PUB_CHANNELS[String(id || '')] || null,
    /** 发布通道的红线（适配改稿 / 扫词用）：base 对到 COMPLIANCE 那一套 */
    pubComplianceOf: (id) => {
      const c = PUB_CHANNELS[String(id || '')];
      return ((c && COMPLIANCE[c.base]) || COMPLIANCE.note).slice();
    },
    has: (id) => !!BY_ID[String(id || '')],
  };

  if (typeof window !== 'undefined') window.Platforms = api;
  if (typeof self !== 'undefined') self.Platforms = api;
  if (typeof globalThis !== 'undefined') globalThis.Platforms = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
