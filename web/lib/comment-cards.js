/* 🧩 评论场景表（2026-11-11）
   一张卡＝一类评论场景；卡里分「情况」，每种情况带 2～3 句现成说法。
   生成时：AI 只认场景/情况、按参考改写成 2～3 句候选；选哪句由程序随机，不交给 AI。
   发过的句子进 7 天账本：开头 6 个字相同、或连续 8 个字相同，就不再用。
   这张表里没有的评论＝「未收录」，只走共情/一句判断，不硬套、不编案例。
   卡按号分开存：这一格在本号自己的账里（网页那份就是服务器上这个号的账本），
   这个号没卡＝空表。
   v2（2026-11-28）：老号存过的那张表按 V2_NEW_IDS 补新场景（只补 id，不覆盖、不复活删掉的）。内置那 14 张只在「按人设配一轮」判旧模板时用，不再顶到界面上。
   本文件是面板这一代（比干活那几层多带「顺手存服务器」）；执行器读的是服务器那份，不走这里。 */
(function (root) {
  'use strict';

  var KEY = 'drain_comment_cards';
  var PUSH_KEY = 'drain_cards_push';
  var LOG_KEY = 'drain_comment_log';
  var VERSION = 3;
  var DAY = 86400000;
  /* 这批是 v2 新加的（1323 条真评论里数出来的高频主题），只补进老号已存的那张表 */
  var V2_NEW_IDS = ['coach', 'safety', 'weight', 'sick', 'tighttime'];
  /* v3（2026-11-29 老板定「按本地商家·服务者姿态说，场景再补多点」）新增这 6 张：
     被同行练废过 / 焦虑比较 / 晒娃 / 练一半想退 / 要不要买器材 / 练伤了。
     同样只补新 id：他改过的不动、删掉的不复活（v2 那批不重补，免得把删掉的顶回来）。 */
  var V3_NEW_IDS = ['burnt', 'behind', 'showoff', 'quit', 'tool', 'injury'];

  /* ── 内置 14 张（体适能/体智能一个号）：只当「按人设配一轮」认出旧模板的底，不再自动塞进任何号 ── */
  var DEFAULT_CARDS = [
    { id: 'sit', name: '孩子上课坐不住，十分钟就要起来走',
      when: '家长说孩子坐不住、老师说不专心、问是不是不适合；也可能只是随口抱怨一句。',
      ex: ['我家也是，一节课坐不住，愁死了', '4岁半，老师说他坐不住，是不是不适合？', '一节课十分钟就要起来走', '老师说再这样跟不上进度'],
      branches: [
        { cond: '只是抱怨一句，没问具体问题', goal: '先接住，再问几岁', say: [
          { angle: '共情接住', text: '太理解了，这个年纪的娃坐不住太常见了。你家几岁啦？' },
          { angle: '随口搭话', text: '我家馆里也一堆这样的，先别急着贴标签。孩子几岁啦？' }
        ] },
        { cond: '说了年龄（3-5 岁）', goal: '先玩够大动作，再要求坐住', say: [
          { angle: '专业判断', text: '3-5岁专注时间本来就短，4岁半坐不住十分钟很正常。先看他是身体没动够，还是对画画没兴趣。' },
          { angle: '方法拆解', text: '上课前半小时让他跑跳、单脚站、爬一圈，把劲使掉；静态课排在后面，坐得住的时间会慢慢变长。' },
          { angle: '案例带人', text: '我这边见过一个跟你家差不多大的孩子，也是画画坐不住；先补平衡和协调，后来老师说能坐的时间长了不少。' }
        ] },
        { cond: '问「是不是不适合 / 要不要停」', goal: '先别停，给两周观察法', say: [
          { angle: '避坑提醒', text: '先别急着停。这个年纪很多不是不适合，是身体没动够；停掉反而少了一个练专注的机会。' },
          { angle: '方法拆解', text: '先试两周：上课前放电、课后别追问画了什么，只问他玩得开不开心；两周后再看老师的反馈。' }
        ] }
      ],
      mat: '分龄表；转班案例（未落成稿，先用泛例）',
      forbid: '不说多动症 / 感统失调，不做医疗判断，不承诺「一定能坐住」',
      src: ['你的例子', '人设'] },

    { id: 'age', name: '孩子几岁开始学画画 / 练体能合适',
      when: '家长直接问几岁开始、我家 3 岁半是不是太早、要不要再等等。',
      ex: ['孩子几岁开始学画画比较好？', '同问，我们3岁半是不是太早', '4岁学画画是不是太早', '几岁开始练体能合适'],
      branches: [
        { cond: '问「几岁开始」', goal: '给年龄判断 + 一条能核对的标准', say: [
          { angle: '专业判断', text: '4岁接触画画不早，但别用「坐满一节课」当标准。先看孩子能不能拿笔涂完一张、听得懂一个小指令；这两件能做到，就可以慢慢来。' },
          { angle: '数据实证', text: '3-5岁先把走跑跳爬玩够，专注时间本来就短；画画课安排20-30分钟、中间能活动一下，比硬坐一节课合适。' }
        ] },
        { cond: '说「我家 3 岁半，是不是太早」', goal: '按孩子表现判断，不按岁数卡', say: [
          { angle: '对比取舍', text: '3岁半早不早，看孩子：能自己拿笔涂、能听指令做完一件小事，就可以玩着上；坐不住就先补大动作，晚半年一点不耽误。' },
          { angle: '专业判断', text: '不用卡岁数。看两件事：能不能离开家长上完一节课、能不能听懂老师的一个指令；能做到就可以试。' }
        ] }
      ],
      mat: '知识库「3-12 岁体能训练对照表：各年龄段先练什么」',
      forbid: '不说越早越好，不承诺「赢在起跑线」',
      src: ['知识库'] },

    { id: 'clumsy', name: '孩子动作笨、老摔跤、跑起来不稳',
      when: '家长说孩子笨手笨脚、老摔跤、跳绳学不会，怀疑天生运动细胞差。',
      ex: ['孩子跑步老摔跤', '动作看着笨笨的', '跳绳怎么都学不会', '是不是天生运动细胞差'],
      branches: [
        { cond: '只是说笨 / 摔跤', goal: '先给三个自查动作，不贴标签', say: [
          { angle: '方法拆解', text: '先别急着说笨。在家看三个动作：单脚站5秒、原地跳落地稳不稳、脚跟顶脚尖走直线；三个都吃力，再考虑补平衡和协调。' },
          { angle: '专业判断', text: '很多不是笨，是平衡和核心还没练起来。先玩单脚站、拍气球、熊爬，每天10分钟，两周就能看出变化。' }
        ] },
        { cond: '问「是不是天生运动细胞差」', goal: '不做判断，讲清能练的', say: [
          { angle: '避坑提醒', text: '别给孩子贴「运动细胞差」的标签。这个年纪大部分是练得少，不是天生不行；先补基础动作，比报专项班有用。' },
          { angle: '方法拆解', text: '先练三样：平衡、落地、爬行。单脚站、原地跳、熊爬走一圈，每天挑一个玩10分钟，不用买器械。' }
        ] }
      ],
      mat: '知识库「孩子动作笨拙、老摔跤？先观察这三个动作」',
      forbid: '不说「天生笨」，不做医疗诊断',
      src: ['知识库'] },

    { id: 'vs', name: '先报体适能，还是直接报篮球 / 轮滑 / 跆拳道',
      when: '家长在体适能和专项班之间犹豫，问会不会耽误学专项、几岁能加专项。',
      ex: ['先报体适能还是篮球班', '练体能会不会耽误学专项', '6岁能加专项了吗', '是不是直接报篮球就行'],
      branches: [
        { cond: '还没报，问先报哪个', goal: '讲地基和专项的先后', say: [
          { angle: '对比取舍', text: '体适能练的是跑跳爬、平衡、协调这些底子，专项练的是技术。底子没打好直接上专项，孩子容易动作变形、也容易受挫。' },
          { angle: '专业判断', text: '先看孩子缺什么：动作控制弱、老摔跤，先补体适能；跑跳稳、能听指令，直接上专项也可以。两个不冲突。' }
        ] },
        { cond: '已经报了专项，问要不要补体能', goal: '不贬低专项，讲补什么', say: [
          { angle: '方法拆解', text: '已经报了专项就继续上，平时每周补一次平衡和协调就行；不用停专项，也别两头加量，孩子会累。' },
          { angle: '避坑提醒', text: '别为了补体能把专项停了。先看专项课上老师有没有说他动作跟不上，有的话再补，不用提前焦虑。' }
        ] }
      ],
      mat: '知识库「体适能和单项运动班差在哪」',
      forbid: '不贬低专项班或别家馆',
      src: ['知识库'] },

    { id: 'home', name: '在家能练吗？要不要买器械？',
      when: '家长没时间送馆、想在家练，问买什么器械、每天练多久。',
      ex: ['在家能练吗？不想那么早报班', '要不要买平衡木 / 蹦床', '没时间去馆里怎么办', '每天在家练多久'],
      branches: [
        { cond: '问「在家能练吗」', goal: '给 1-3 个不用器械的游戏', say: [
          { angle: '方法拆解', text: '在家就能练：单脚站左右各5秒、原地跳落地膝盖别内扣、脚跟顶脚尖走直线；每天挑一个玩10分钟。' },
          { angle: '方法拆解', text: '不用器械。脚印走路、拍气球不落地、熊爬走一圈，三个游戏轮着玩，每天10分钟就够。' }
        ] },
        { cond: '问「要不要买器械」', goal: '先不买，玩顺了再加', say: [
          { angle: '避坑提醒', text: '先别买。这个年纪把平衡和爬行玩顺，比买一堆器械有用；真要用，一个软垫加一条胶带就够了。' },
          { angle: '专业判断', text: '器械不是必需。先看孩子单脚能不能站稳、落地稳不稳；这两件在家就能练，玩顺了再考虑加难度。' }
        ] }
      ],
      mat: '知识库「在家 10 分钟：三个不用器械的亲子体能游戏」',
      forbid: '不推荐具体品牌器械，不承诺效果',
      src: ['知识库'] },

    { id: 'pick', name: '怎么挑体能班？试听的时候看什么？',
      when: '家长准备报班，问怎么判断教练专不专业、试听要看什么、怎么不被销售带着走。',
      ex: ['怎么挑体能班', '试听要看什么', '怎么知道教练专不专业', '怕被销售忽悠'],
      branches: [
        { cond: '还没试听，问看什么', goal: '给四条能当场核对的看课标准', say: [
          { angle: '避坑提醒', text: '试听别只看孩子玩得开不开心。看四件事：有没有按年龄分组、课前有没有热身、动作有没有一个个纠、下课有没有跟你说孩子哪里需要练。' },
          { angle: '专业判断', text: '教练专不专业，看他会不会拆动作。一个动作孩子做不对，他能拆成两步教，而不是只说「再来一次」。' }
        ] },
        { cond: '已经试听，问这家行不行', goal: '不点名对比，给判断标准', say: [
          { angle: '对比取舍', text: '每家侧重点不一样，你先看课上让孩子练什么、教练纠不纠动作；两家都试一节，看孩子上完是累还是怕。' },
          { angle: '避坑提醒', text: '别被「包学会 / 包长高」这类话带走。体能是慢功夫，先看课上有没有按孩子水平分组。' }
        ] }
      ],
      mat: '知识库「报体能班前，家长要看的四件事」',
      forbid: '不点名对比本地同行',
      src: ['知识库'] },

    { id: 'height', name: '练体能能不能长高？多久能长高？',
      when: '家长直接问长高、问多久见效、怀疑是不是智商税。',
      ex: ['练体能能长高吗', '多久能长高', '是不是智商税', '能长几厘米'],
      branches: [
        { cond: '问「能不能长高」', goal: '讲清能练的和不能承诺的', say: [
          { angle: '专业判断', text: '体能练的是动作、平衡、心肺和习惯，这些能练；身高主要看遗传、睡眠、营养，不能拿课程打包票。' },
          { angle: '避坑提醒', text: '谁跟你说「练这个能长高几厘米」，你反而要小心。能承诺的是把动作练好、把运动习惯养起来。' }
        ] },
        { cond: '问「多久能看到变化」', goal: '说清能观察到的变化，不承诺身高', say: [
          { angle: '数据实证', text: '别盯身高，先看这些：单脚站从3秒到5秒、跳下来落地稳了、上楼不喊累；这些一般几周就能看出来。' },
          { angle: '方法拆解', text: '想帮长高，先把睡眠和户外时间补够；体能课负责让他动起来、动作协调，不负责保证长几厘米。' }
        ] }
      ],
      mat: '知识库「做了 8 年，我为什么不承诺长高」',
      forbid: '不承诺具体身高，不拿别家孩子数据',
      src: ['知识库'] },

    { id: 'shy', name: '孩子胆小、不敢跳、一上器械就哭',
      when: '家长说孩子怕生、不敢跳箱子、一到新环境就躲，问要不要逼一逼。',
      ex: ['孩子胆小不敢跳', '一上器械就哭', '特别怕生', '要不要逼他一下'],
      branches: [
        { cond: '说孩子不敢跳 / 怕生', goal: '先接住情绪，把动作拆小', say: [
          { angle: '共情接住', text: '孩子不是胆小，是还没准备好。先别推他，把动作拆小一点，让他自己选从哪开始。' },
          { angle: '方法拆解', text: '先不跳箱子，从跳过低一点的障碍开始；他在旁边看也行，等他主动说想试，再扶一把。' }
        ] },
        { cond: '问「要不要逼一逼」', goal: '不逼，给台阶', say: [
          { angle: '避坑提醒', text: '别硬逼。逼一次可能当下跳了，下一次更不敢来；给他一个能完成的台阶，比推他有用。' },
          { angle: '案例带人', text: '我这边见过一个不敢跳箱子的孩子，前几次只在旁边看；后来自己举手先上，第三个月才敢跳。每个孩子节奏不一样。' }
        ] }
      ],
      mat: '规划案例「一个不敢跳箱子的孩子，第三个月自己举手先上」（未落成稿）',
      forbid: '不贴「胆小」标签，不逼孩子，不说「多见见人就好了」',
      src: ['规划', '人设'] },

    { id: 'price', name: '一节课多少钱？一个月大概多少？',
      when: '家长问价格、问有没有体验价、说别家更便宜。',
      ex: ['一节课多少钱', '一个月大概多少', '有没有体验价', '别家比你们便宜'],
      branches: [
        { cond: '公开评论区问价格', goal: '不报价，讲怎么判断值不值', say: [
          { angle: '专业判断', text: '价格看你买的是什么：一节课几个孩子、教练会不会一个个纠动作、有没有按年龄分组。光比单价容易踩坑。' },
          { angle: '避坑提醒', text: '公开评论里我不报价格，每个城市和班型都不一样；你先看课上怎么上，觉得合适再私信问。' }
        ] },
        { cond: '说「别家更便宜」', goal: '不贬低同行，给比较维度', say: [
          { angle: '对比取舍', text: '便宜有便宜的上法，你先看两件事：一节课几个孩子、教练纠不纠动作；这两件对上，再看价格才准。' },
          { angle: '随口搭话', text: '别只看单价，问清楚一节课多久、几个孩子、能不能试听；算下来每节课真正落到孩子身上的时间，差挺多的。' }
        ] }
      ],
      mat: '知识库「报班四件事」',
      forbid: '不报价、不留联系方式、不说便宜 / 划算',
      src: ['玩法硬闸'] },

    { id: 'score', name: '体育中考怎么练？体测成绩差怎么办？',
      when: '家长问体育中考、体测提分、现在练来不来得及。',
      ex: ['体育中考怎么练', '体测成绩差怎么办', '现在练来得及吗', '跳绳 / 跑步怎么提分'],
      branches: [
        { cond: '问「怎么练 / 来不来得及」', goal: '讲练体和测体两回事，先补短板', say: [
          { angle: '专业判断', text: '体测是测，体能是底子。先看哪一项丢分：跳绳、跑步、坐位体前屈，每项练法不一样，别一上来就全套加量。' },
          { angle: '方法拆解', text: '先测一次，把最差的一项挑出来，每周练3次、每次15分钟；两项轮着来，比一次练一小时有用。' }
        ] },
        { cond: '问「现在练来得及吗」', goal: '不承诺分数，给时间判断', say: [
          { angle: '避坑提醒', text: '来不来得及看离考试多久、现在差多少；先测一次再定计划，别信「一个月提多少分」的保证。' },
          { angle: '方法拆解', text: '时间紧就先抓最容易提的项：跳绳练节奏、跑步练呼吸；每天15分钟，比周末突击一次强。' }
        ] }
      ],
      mat: '知识库「体适能和单项运动班差在哪」＋ 规划热点题',
      forbid: '不承诺分数，不押题',
      src: ['知识库', '规划'] },

    { id: 'freq', name: '一周练几次？多久能看到效果？',
      when: '家长问频率、问多久见效、问每天要不要练。',
      ex: ['一周练几次', '多久能看到效果', '每天都要练吗', '练一个月有用吗'],
      branches: [
        { cond: '问频率', goal: '按年龄给频率', say: [
          { angle: '专业判断', text: '3-6岁一周2次就够，中间在家玩10分钟；7岁以上想练专项，可以加到2-3次，别天天上强度。' },
          { angle: '方法拆解', text: '一周2次课 + 在家2次10分钟游戏，比一周5次课更适合这个年纪；留出恢复时间，孩子才不容易烦。' }
        ] },
        { cond: '问「多久见效」', goal: '说清能观察的变化', say: [
          { angle: '数据实证', text: '别按「几天」算。先看4周：单脚站稳不稳、跳下来落地稳不稳、上课还喊不喊累；这些比体重和身高更早变化。' },
          { angle: '避坑提醒', text: '说「一周见效」的基本是卖课话术。体能是慢功夫，4周看动作，3个月看习惯。' }
        ] }
      ],
      mat: '知识库「3-12 岁体能训练对照表」',
      forbid: '不承诺「几天见效」',
      src: ['知识库'] },

    { id: 'addr', name: '你们馆在哪？怎么报名？',
      when: '家长问地址、问怎么去、问怎么报名。',
      ex: ['你们馆在哪', '佛山哪里', '怎么报名', '离我远不远'],
      branches: [
        { cond: '公开评论区问地址', goal: '不写地址，引导主页 / 私信', say: [
          { angle: '随口搭话', text: '公开评论里不方便写地址，你看我主页简介，或者私信我发你位置。' },
          { angle: '专业判断', text: '先看你在哪个区，离得远不远；远的话没必要折腾，就近找一家能长期上的更重要。' }
        ] },
        { cond: '问「怎么报名 / 有没有体验」', goal: '站内引导，不报价', say: [
          { angle: '随口搭话', text: '想来看的话私信我，先约一节试试；具体安排私信里说，评论里不占大家地方。' },
          { angle: '避坑提醒', text: '别急着报名，先试一节看孩子喜不喜欢、教练合不合适；合适再定，不用当天交钱。' }
        ] }
      ],
      mat: '无（不需要素材）',
      forbid: '不写地址、电话、微信、二维码',
      src: ['红线'] },

    { id: 'first_art', name: '首评：博主在讲孩子坐不住 / 学画画坚持不下去',
      when: '博主正文在讲孩子坐不住、学艺术、要不要坚持；笔记层还没有人给出具体判断。',
      ex: ['（首评没有评论原文，看博主正文）'],
      branches: [
        { cond: '博主在讲「坐不住，是不是不适合」', goal: '接住「不是不专心」+ 一句体适能视角', say: [
          { angle: '专业判断', text: '坐不住这个事，先别急着给孩子下结论。4岁半的娃专注时间本来就短，很多不是不喜欢画画，是身体没放电。' },
          { angle: '方法拆解', text: '可以试试把画画课放在运动后面：课前半小时跑跳、单脚站、爬一圈，把劲使掉再坐下来，先看两周。' }
        ] },
        { cond: '博主在讲「学艺术坚持不下去」', goal: '不劝坚持，给一个观察点', say: [
          { angle: '共情接住', text: '孩子说不想去，先别急着劝。先分清是累、没兴趣、还是课上受挫；三种情况处理不一样。' },
          { angle: '避坑提醒', text: '别用「交了钱不能退」逼他。先陪他去一次，看他是进教室前就怕，还是上到一半才烦。' }
        ] }
      ],
      mat: '分龄知识；口述案例可不用',
      forbid: '不报店名价格，不写「来我馆」',
      src: ['你的例子', '知识库'] },

    { id: 'first_kid', name: '首评：博主在讲孩子动作笨 / 体质弱 / 老生病',
      when: '博主正文在讲孩子动作笨、体质弱、老感冒；笔记层需要一条内行判断。',
      ex: ['（首评没有评论原文，看博主正文）'],
      branches: [
        { cond: '博主在讲「动作笨 / 老摔跤」', goal: '给一条内行判断 + 一个家里能看的点', say: [
          { angle: '专业判断', text: '动作笨不一定是天生，先看平衡和核心。单脚站、原地跳落地稳不稳，这两件就能看出大半。' },
          { angle: '方法拆解', text: '在家先玩三个：单脚站、拍气球、熊爬；每天10分钟，两周再看跑跳有没有稳一点。' }
        ] },
        { cond: '博主在讲「体质弱 / 老生病」', goal: '不诊断，讲运动和作息', say: [
          { angle: '避坑提醒', text: '老生病先看睡眠、饮食和户外时间，别指望一节体能课解决；运动是加分项，不是药。' },
          { angle: '专业判断', text: '体能课能帮的是心肺和运动习惯；频次别一下拉太高，一周2次、慢慢加，比突击练更稳。' }
        ] }
      ],
      mat: '知识库「先观察三个动作」',
      forbid: '不做诊断，不承诺',
      src: ['知识库'] },

    { id: 'coach', name: '教练凶、课太水、一个班顾不过来',
      when: '家长吐槽教练吼孩子、态度差、课上孩子太多管不过来；也可能反过来觉得「严格就是负责」。',
      ex: ['那种板着脸说话很冲的教学机构，我也是服气了', '教练是个年轻小伙子，凶的要死，每天不是骂就是吼', '一个班十几个孩子，老师根本看不过来', '好教练和差教练差别真的大'],
      branches: [
        { cond: '说教练吼孩子 / 态度差', goal: '不安慰也不劝忍，给一条判断标准', say: [
          { angle: '专业判断', text: '严格和说话冲是两件事：严格是动作做不对，他停下来单独教你一遍；说话冲是他自己的情绪。孩子上完课是更敢试，还是不敢举手，这个最准。' },
          { angle: '避坑提醒', text: '孩子说「老师凶」，你先问他哪一步没做好。老师讲不出哪一步不对、只会重复「认真点」，这种课再便宜也别续。' }
        ] },
        { cond: '觉得「严格＝负责」', goal: '把标准拉回课上到底发生了什么', say: [
          { angle: '对比取舍', text: '严格的课和吼孩子的课，差别在有没有给台阶：练不对能拆成两步重教的算严格，只会喊再来一次的算省事。' },
          { angle: '方法拆解', text: '看两次课就够：教练记不记得你孩子上次哪里卡住、下课前有没有交代回家练什么。这两件都有，态度凶一点问题不大。' }
        ] },
        { cond: '已经报了，问要不要退', goal: '先换老师换班，再决定退', say: [
          { angle: '避坑提醒', text: '先别急着退，问一句能不能换老师或换班次。同一家馆不同教练差很多，未必是课本身的问题。' },
          { angle: '随口搭话', text: '换个班次可能就变了。我见过一个班换教练后，孩子第二天自己背着包要去的。' }
        ] }
      ],
      mat: '知识库「报体能班前，家长要看的四件事」',
      forbid: '不点名说哪家教练不行，不劝人退别人的课',
      src: ['真评论', '人设'] },

    { id: 'safety', name: '会不会受伤？场地、器械安不安全',
      when: '家长担心磕碰，问场地有没有软包、器械适龄不适龄，或者说孩子在别处磕过。',
      ex: ['这么小的孩子练这个会不会受伤', '场地是水泥地，就铺了层薄垫子', '上次在别的地方磕破了额头', '器械是不是越大越难越好'],
      branches: [
        { cond: '问会不会受伤', goal: '给三条当场能核对的', say: [
          { angle: '方法拆解', text: '现场看三样：地面软包够不够厚、器械按不按身高配、热身做没做够。这三样过关，比孩子在家乱跑还稳。' },
          { angle: '专业判断', text: '真正的风险不在器械，在一个教练带几个孩子。十几个孩子一个老师，摔了都没人看见。' }
        ] },
        { cond: '说孩子在别处磕过', goal: '不评判别家，给下一步', say: [
          { angle: '共情接住', text: '磕过一次都会谨慎。下次去先问两句：一个班几个孩子、热身几分钟。这两件答不上来的，换一家。' },
          { angle: '避坑提醒', text: '别拿「男孩子磕磕碰碰正常」劝自己。头、手腕、膝盖反复磕到，就是课的节奏或保护有问题。' }
        ] }
      ],
      mat: '知识库「报班四件事」里的场地安全那条',
      forbid: '不说别家馆出过事故，不承诺绝对不会受伤',
      src: ['真评论', '知识库'] },

    { id: 'weight', name: '孩子太胖 / 太瘦，要不要练',
      when: '家长想给孩子减重，或嫌孩子太瘦想练壮，问练什么、要不要忌口、每天练多久。',
      ex: ['孩子有点胖，练什么合适', '八岁六十多斤，是不是要控制吃饭', '太瘦了，练体能能长肉吗', '每天跳多久呀'],
      branches: [
        { cond: '想让孩子减肥', goal: '不节食，给能执行的两件事', say: [
          { angle: '专业判断', text: '孩子减重别从饭量下手，正在长个子，砍饭量等于砍身高。先砍两样：甜饮料和睡前那顿；运动一周三次、每次三十分钟动起来就够。' },
          { angle: '避坑提醒', text: '别给孩子吃所谓减肥餐。孩子看的是围度和精神头，不是秤上数字，一个月掉两斤以内反而稳得住。' }
        ] },
        { cond: '嫌孩子太瘦想练壮', goal: '练动作＋吃＋睡，不承诺长肉', say: [
          { angle: '方法拆解', text: '瘦孩子先把食欲练出来：白天跑跳到出汗，晚饭才吃得下。这个阶段别上重量，练平衡、爬行、跳落这些基础动作。' },
          { angle: '数据实证', text: '一周两次课加两次户外，一个月看两件事：饭量有没有变、上楼还喊不喊累。体重的变化排在最后。' }
        ] }
      ],
      mat: '无（只讲判断）',
      forbid: '不说肥胖症，不承诺具体斤数，不提代餐和药',
      src: ['真评论', '知识库'] },

    { id: 'sick', name: '体质弱老生病 / 病刚好能不能练',
      when: '家长说孩子总感冒、刚支原体好转，问能不能开始练、会不会更累。',
      ex: ['动不动就感冒，是不是体质差', '刚出院两周能练吗', '一生病就停，停了又想补回来', '练完会不会更累'],
      branches: [
        { cond: '老生病想练体质', goal: '讲清体能不是药，给循序渐进频次', say: [
          { angle: '专业判断', text: '体能课帮的是心肺和习惯，不是保证不生。老感冒先看睡够没、户外有多少，再谈练；一周两次起步，别一次上到五次。' },
          { angle: '方法拆解', text: '落下的课不用赶。头两周只做低强度，跑跳量减半，看他课后精神怎么样；不咳了、睡得着了再加回原量。' }
        ] },
        { cond: '问「刚病好能不能练」', goal: '不替医生决定，给能自己看的信号', say: [
          { angle: '避坑提醒', text: '这个先问医生一句能不能动，比谁都准。能动的信号是平时走路、上楼不喘不喊累；还咳还虚就先别上课。' },
          { angle: '共情接住', text: '生病就停、好了就想补，这个循环家家都有。别追进度，孩子肯动比练够次数重要。' }
        ] }
      ],
      mat: '无（不做医疗判断）',
      forbid: '不提药名、不做诊断，不说练了就不生病',
      src: ['真评论'] },

    { id: 'tighttime', name: '作业多、接送没时间，只能周末练',
      when: '家长说平时没时间、老人接送不方便、只能周末去一次，问这样练有没有用。',
      ex: ['平时作业写到八九点', '只有周末有空，一周一次行不行', '老人接送，跑远了不现实', '上下班来不及'],
      branches: [
        { cond: '只能周末练一次', goal: '不贬低低频次，补家里那十分钟', say: [
          { angle: '对比取舍', text: '一周一次总比零次强，但光靠周末那节，中间五天全忘干净了。把家里的十分钟补上：单脚站、原地跳、熊爬，任选一个。' },
          { angle: '方法拆解', text: '作业多就练碎片：写完一项出来跳二十下、上楼不坐电梯、睡前靠墙站三十秒。这些比多上一节实用。' }
        ] },
        { cond: '接送不方便、嫌远', goal: '按能不能长期去挑，别为牌子跑远', say: [
          { angle: '专业判断', text: '选馆先看能不能长期去。骑车二十分钟到的，比一个半小时车程的牌子有用——一年掉下来的课，多数是路上掉的。' },
          { angle: '避坑提醒', text: '别为一节体验课专门跑一趟远的。真要去，先确认晚高峰能不能到、好不好停车，这两件决定你能坚持多久。' }
        ] }
      ],
      mat: '知识库「在家 10 分钟：三个不用器械的亲子体能游戏」',
      forbid: '不贬低远距离的馆，不说在家练就够了',
      src: ['真评论', '知识库'] },
    /* ── v3 新增（2026-11-29）：本地商家·服务者姿态那四拍，把以前不敢接的场面也接住 ── */
    { id: 'burnt', name: '在别处练了几个月，没啥变化',
      when: '家长报过别的班、练完没效果，语气是失望，或者反过来质疑「练这个到底有没有用」。',
      ex: ['之前练过半年，没啥变化', '报过班，白花钱了', '练了也没见长个'],
      branches: [
        { cond: '说练了没效果', goal: '认这个问题常见，讲为什么没效果，再给一把尺', say: [
          { angle: '专业判断', text: '几个月没变化，多半是一节课孩子太多、动作没人纠。这个年纪一周两次，教练盯不盯得住，差别就在能不能看出来。' },
          { angle: '避坑提醒', text: '下次去看课别先看场地多大、器材多少，先看一节课几个孩子、教练会不会挨个纠动作；这两条不对，换哪家都白搭。' }
        ] },
        { cond: '在问要不要换个地方', goal: '不贬同行，给换不换的判断标准', say: [
          { angle: '方法拆解', text: '先别急着退。让孩子把这一期上完，你旁听一次：教练会不会把动作拆成两步教、练完有没有跟你说练的是哪一项，说了才算在教。' },
          { angle: '对比取舍', text: '换地方可以，但先量出现在差哪项：跳绳、跑步还是平衡。有靶子，换哪儿都不亏；没靶子，换了也一样。' }
        ] }
      ],
      mat: '无（不需要素材）',
      forbid: '不贬低别家、不说别人教得差，不承诺「来我们这就能变好」',
      src: ['人设', '玩法硬闸'] },

    { id: 'behind', name: '同龄都会了，我家还不会，是不是落后了',
      when: '家长拿别的孩子比，说落后、跟不上，或者怀疑是不是发育慢。',
      ex: ['同龄都会跳绳了我家还不会', '是不是发育慢了', '班里就他不会'],
      branches: [
        { cond: '焦虑比较，没问具体怎么办', goal: '把月龄差说开，给两条自己能观察的', say: [
          { angle: '专业判断', text: '半年内谁先会跳绳真说明不了什么。先看更底层的两条：单脚站得稳不稳、落地会不会蹲下去缓冲。这两条没问题，就差练，不差天分。' },
          { angle: '共情接住', text: '这个急法我见得多。多数孩子不是不会，是没人把动作拆开教过他，直接让他连着跳，谁也跳不明白。' }
        ] },
        { cond: '问是不是发育慢、要不要看医生', goal: '不做医疗判断，建议先去就近看一次', say: [
          { angle: '避坑提醒', text: '这个我不能替你判断，先去就近儿保看一眼更准。查下来没事，就是练法和量的问题，那反而好办。' },
          { angle: '方法拆解', text: '在家先玩十分钟就够：单脚站数五下、脚跟顶脚尖走直线。两周看变化，比天天着急有用，也不用先花钱。' }
        ] }
      ],
      mat: '无（不需要素材）',
      forbid: '不说发育迟缓 / 感统失调这类判断，不劝做检查，不借焦虑邀体验课',
      src: ['真评论', '人设'] },

    { id: 'showoff', name: '晒孩子学会了新动作，就想听一句',
      when: '家长发孩子跳绳连了几十个、会前滚翻了、跑得飞快；没问问题，是来晒的。',
      ex: ['今天一口气跳了 80 个', '终于会前滚翻了', '他自己要求去练了'],
      branches: [
        { cond: '纯晒，没问问题', goal: '夸到点上，顺带一句别过量', say: [
          { angle: '共情接住', text: '80 个不间断，说明节奏找着了，这个比个数值钱。接下来别猛加量，一周多十个就够。' },
          { angle: '随口搭话', text: '这动作同龄的不多。落地时膝盖别往里扣，能跳得更久，也不容易伤。' }
        ] },
        { cond: '晒完问下一步练什么', goal: '给一个方向，不推课', say: [
          { angle: '方法拆解', text: '别急着学新花样，先把现在的动作变稳：同一组动作连着两周不掉链子，再加新的。孩子记住的是稳，不是多。' }
        ] }
      ],
      mat: '无（不需要素材）',
      forbid: '不借晒娃邀课、不提「来馆里测一下」',
      src: ['真评论', '人设'] },

    { id: 'quit', name: '去了就哭、上三次就想退，要不要逼',
      when: '家长说孩子练一半不想去了、进教室就哭、想给他退了。',
      ex: ['一去就哭', '想给他退了', '上三次就不肯进了'],
      branches: [
        { cond: '问要不要退', goal: '先分清怕什么，给不花钱的试法', say: [
          { angle: '专业判断', text: '先分清是怕累还是怕生。怕累就把频率降下来，一周一次也行；怕生就拉个认识的小朋友一起进去，比在门口讲道理管用。' },
          { angle: '共情接住', text: '这情况见得多，多数不是不喜欢动，是某一次被难住了没说。先别退，也别硬加练。' }
        ] },
        { cond: '已经退了或正在退', goal: '不拦不劝，留一句实在话', say: [
          { angle: '避坑提醒', text: '退了没什么，硬逼反而把这件事记恨上，以后更难。等他自己说想动了再捡起来，成本更低。' }
        ] }
      ],
      mat: '无（不需要素材）',
      forbid: '不劝「再坚持坚持」，不借退课递体验课',
      src: ['真评论', '人设'] },

    { id: 'tool', name: '家里要不要买器材？买哪种',
      when: '家长问要不要买跳绳、平衡车、跳箱、软垫，买哪种。',
      ex: ['跳绳买哪种', '家里需要置办什么', '要不要买个跳箱'],
      branches: [
        { cond: '问买什么', goal: '先说不用花钱也能练，别急着买', say: [
          { angle: '专业判断', text: '先别买。一根普通跳绳、地上一条能走直线的砖缝，就能练两个月。孩子能不能坚持，比器材值钱得多。' },
          { angle: '避坑提醒', text: '带电子计数那种先别碰，坏一次就得修，孩子也不爱用。真练下去了再买不带电的。' }
        ] },
        { cond: '已经买了，问怎么练', goal: '给两个在家就能玩的', say: [
          { angle: '方法拆解', text: '拿它玩两样就够：单脚左右各站五秒、脚跟顶脚尖走直线。一天十分钟，比攒到周末练一小时强。' }
        ] }
      ],
      mat: '无（不需要素材）',
      forbid: '不推荐品牌和链接，不说「我们这有卖」',
      src: ['人设', '知识库'] },

    { id: 'injury', name: '练完腿疼、崴了脚，还能不能练',
      when: '家长说孩子练完喊疼、扭到脚、膝盖酸，问要不要停。',
      ex: ['练完说腿酸', '脚崴了肿了', '膝盖一蹲就疼'],
      branches: [
        { cond: '喊酸但能正常走', goal: '分清酸和伤，给停练的判断', say: [
          { angle: '专业判断', text: '酸是肌肉的事，两三天自己就消；肿、不敢落地、夜里疼醒——这三条占一条就别练了，去看，别自己揉。' },
          { angle: '避坑提醒', text: '当天别再练，也别让人使劲踩开。先停两天，看还疼不疼再说。' }
        ] },
        { cond: '看过医生说不碍事', goal: '给回来的节奏，别补练', say: [
          { angle: '方法拆解', text: '回来先减一半量，退回到两周前的强度，别急着把落下的补上；一周两次稳一周，再往上加。' }
        ] }
      ],
      mat: '无（不需要素材）',
      forbid: '不做医疗判断、不说「没事」，不劝「练开就好了」',
      src: ['红线', '人设'] },
  ];

  var ANGLES = ['共情接住', '案例带人', '方法拆解', '数据实证', '专业判断', '避坑提醒', '对比取舍', '随口搭话'];
  /* 每种情况先认「对方是谁」，再决定说什么（2026-11-11 老板定）。不限＝不区分，照旧。 */
  var WHO_OPTS = ['不限', '家长本人', '同行', '老师', '路人'];
  /* 一张卡可以勾多个适用笔记类型（2026-11-12）：跟笔记类型表同一套 id；空＝通用 */
  var NOTE_TYPES = [
    { id: 'bigv', name: '大V帖' }, { id: 'help', name: '求助咨询帖' },
    { id: 'localbiz', name: '同城本业' }, { id: 'localcross', name: '同城异业' },
    { id: 'normal', name: '普通帖' }, { id: 'ad', name: '广告招生帖' }, { id: 'sad', name: '悲伤纠纷帖' },
  ];
  var NT_IDS = NOTE_TYPES.map(function (t) { return t.id; });

  /* ── 小工具 ── */
  function str(v) { return String(v == null ? '' : v).trim(); }
  function hasChrome() {
    try { return typeof chrome !== 'undefined' && chrome && chrome.storage && chrome.storage.local; } catch (_) { return false; }
  }
  async function storeGet(keys) {
    if (!hasChrome()) return {};
    try { return (await chrome.storage.local.get(keys)) || {}; } catch (_) { return {}; }
  }
  async function storeSet(obj) {
    if (!hasChrome()) return false;
    try { await chrome.storage.local.set(obj); return true; } catch (_) { return false; }
  }

  function normalizeCands(list) {
    var out = [];
    (Array.isArray(list) ? list : []).forEach(function (x) {
      if (x == null) return;
      var text = str(typeof x === 'string' ? x : (x.text || x.copy || x.say));
      if (!text) return;
      var angle = str(typeof x === 'object' ? (x.angle || x.style || x.label) : '');
      if (ANGLES.indexOf(angle) < 0) angle = angle || '专业判断';
      out.push({ angle: angle, text: text });
    });
    return out;
  }

  function normalizeCards(arr) {
    var out = [], seen = {};
    (Array.isArray(arr) ? arr : []).forEach(function (c, i) {
      if (!c || typeof c !== 'object') return;
      var id = str(c.id) || ('c' + (i + 1));
      while (seen[id]) id = id + '_' + i;
      seen[id] = 1;
      var branches = (Array.isArray(c.branches) ? c.branches : []).map(function (b) {
        b = b || {};
        var who = str(b.who);
        if (WHO_OPTS.indexOf(who) < 0) who = WHO_OPTS[0];
        return { who: who, cond: str(b.cond), goal: str(b.goal), say: normalizeCands(b.say) };
      }).filter(function (b) { return b.cond || b.say.length; });
      var types = (Array.isArray(c.types) ? c.types : []).map(function (t) {
        return str(t).toLowerCase();
      }).filter(function (t, i, a) { return NT_IDS.indexOf(t) >= 0 && a.indexOf(t) === i; });
      out.push({
        id: id,
        name: str(c.name) || ('场景 ' + (i + 1)),
        when: str(c.when),
        ex: (Array.isArray(c.ex) ? c.ex : []).map(str).filter(Boolean).slice(0, 8),
        branches: branches,
        mat: str(c.mat),
        forbid: str(c.forbid),
        src: (Array.isArray(c.src) ? c.src : []).map(str).filter(Boolean),
        types: types,
        revised: !!c.revised,
      });
    });
    return out;
  }

  /* 已存过表的号：只补 v2 新增的 id，改过的不动、删掉的不复活；空表照旧留空，不顶默认卡 */
  async function mergeV2(list, meta) {
    if ((Number(meta && meta.v) || 1) >= VERSION) return list;
    var have = {};
    list.forEach(function (c) { have[c.id] = 1; });
    var wantIds = (Number(meta && meta.v) || 1) >= 2 ? V3_NEW_IDS : V2_NEW_IDS.concat(V3_NEW_IDS);
    var add = DEFAULT_CARDS.filter(function (c) { return wantIds.indexOf(c.id) >= 0 && !have[c.id]; });
    var next = list.concat(clone(add));
    await storeSet({ [KEY]: { v: VERSION, updatedAt: Date.now(), cards: next } });
    pushToServer(next);
    return next;
  }
  async function getCards() {
    var d = await storeGet(KEY);
    var v = d && d[KEY];
    if (Array.isArray(v) && v.length) return mergeV2(normalizeCards(v), null);
    if (v && typeof v === 'object' && Array.isArray(v.cards)) return mergeV2(normalizeCards(v.cards), v);
    return [];
  }
  /* 这一格的实话：本号存过没存过、什么时候存的、服务器收没收到（卡按号存，别号的不会串进来）*/
  async function cardStatus() {
    var d = await storeGet([KEY, PUSH_KEY]);
    var v = d && d[KEY];
    var list = Array.isArray(v) ? v : (v && typeof v === 'object' && Array.isArray(v.cards) ? v.cards : null);
    var p = (d && d[PUSH_KEY]) || null;
    return {
      saved: !!v,
      count: list ? list.length : 0,
      savedAt: (v && typeof v === 'object' && Number(v.updatedAt)) || 0,
      push: p ? { at: Number(p.at) || 0, count: Number(p.count) || 0, error: String(p.error || '') } : null,
    };
  }
  async function saveCards(cards) {
    var list = normalizeCards(cards);
    await storeSet({ [KEY]: { v: VERSION, updatedAt: Date.now(), cards: list } });
    pushToServer(list);
    return list;
  }
  /* 「清空这个号的卡」：只清本号这一格，并把空表同步给服务器（执行器那头就没卡可套，回到不套场景的说法）。
     名字沿用 resetCards 会让以为是「换回内置那 14 张」，2026-11-19 老板定：改成清空。 */
  async function clearCards() {
    await storeSet({ [KEY]: { v: VERSION, updatedAt: Date.now(), cards: [] } });
    pushToServer([]);
    return [];
  }
  /* 网页版多存一份到服务器（2026-11-19）：执行器评笔记前按号来取，两边读同一份卡。
     扩展里没有这个口，失败就算了，不影响本地保存；收没收到记一笔给界面看。 */
  function pushToServer(list) {
    try {
      if (typeof fetch !== 'function' || typeof document === 'undefined') return;
      fetch('api/exec/cards/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cards: list }),
      }).then(function (r) { return r.json(); }).then(function (j) {
        storeSet({ [PUSH_KEY]: j && j.ok
          ? { at: Date.now(), count: Number(j.count) || 0, error: '' }
          : { at: Date.now(), count: 0, error: String((j && j.error) || '服务器没回话').slice(0, 40) } });
      }).catch(function (e) {
        storeSet({ [PUSH_KEY]: { at: Date.now(), count: 0, error: String((e && e.message) || e).slice(0, 40) } });
      });
    } catch (_) {}
  }
  async function countCards(cards) {
    var list = cards || (await getCards());
    var br = 0, say = 0;
    list.forEach(function (c) {
      br += (c.branches || []).length;
      (c.branches || []).forEach(function (b) { say += (b.say || []).length; });
    });
    return { cards: list.length, branches: br, says: say };
  }

  /* ── 给 AI 的场景菜单 ── */
  /* 这张卡适不适用这几类帖：没勾类型＝通用；判不出类型＝不筛 */
  function cardApplies(card, types) {
    var t = (Array.isArray(types) ? types : []).map(function (x) { return str(x).toLowerCase(); }).filter(Boolean);
    if (!t.length) return true;
    var ct = (card && Array.isArray(card.types)) ? card.types : [];
    if (!ct.length) return true;
    return ct.some(function (x) { return t.indexOf(x) >= 0; });
  }
  function sceneMenuText(cards, opt) {
    var o = opt || {};
    var wantTypes = (Array.isArray(o.types) ? o.types : []).filter(Boolean);
    var list = (cards || []).filter(function (c) {
      if (o.kind === 'reply' && String(c.id).indexOf('first_') === 0) return false;
      if (wantTypes.length && !cardApplies(c, wantTypes)) return false;
      return true;
    });
    /* 2026-11-22 老板定：一张卡只给一句参考；适用类型、真评论例子、素材不再印进提示词——
       真实号里的卡本来全是通用；老卡多出来的句子留在数据里，不删。 */
    var L = ['【评论场景表（只从这里认场景）】',
      '只从下面这些场景里认；对不上就 scene="none"，不许硬套、不许自己编场景。',
      '每条先认 scene（# 后面的 id）和 branch（情况序号，从 1 数）。',
      '「说法参考」只当参考：必须换成自己的话，不许逐字照抄，也不许只改一两个字。',
      '没有真材料（案例、数字、分龄标准）就只讲判断，不许编故事、编数据、编别家孩子。',
      'scene="none"（未收录）时，最多一句共情或一句专业判断；拿不准就不给候选。',
      ''];
    list.forEach(function (c) {
      L.push('#' + c.id + '｜' + c.name);
      if (c.when) L.push('  什么时候用：' + c.when);
      (c.branches || []).forEach(function (b, i) {
        L.push('  情况' + (i + 1) + '：' + (b.who && b.who !== '不限' ? '【对方：' + b.who + '】' : '') + (b.cond || '') + (b.goal ? (' → ' + b.goal) : ''));
        if (b.say && b.say.length) L.push('    参考：（' + b.say[0].angle + '）' + b.say[0].text);
      });
      if (c.forbid) L.push('  这个场景不能说：' + c.forbid);
    });
    return L.join('\n');
  }

  /* ── 本地粗匹配（只用于重放页提示，不代替 AI 认场景）── */
  function matchLocal(text, cards) {
    var t = str(text);
    if (!t) return [];
    var out = [];
    (cards || []).forEach(function (c) {
      var hay = [c.name, c.when].concat(c.ex || []).concat((c.branches || []).map(function (b) { return b.cond + ' ' + (b.say || []).map(function (s) { return s.text; }).join(' '); })).join(' ');
      var hit = 0;
      (c.ex || []).forEach(function (e) {
        var key = str(e).slice(0, 6);
        if (key && key.length >= 4 && t.indexOf(key) >= 0) hit += 3;
      });
      var nameKey = str(c.name).slice(0, 4);
      if (nameKey && nameKey.length >= 2 && t.indexOf(nameKey) >= 0) hit += 2;
      (c.branches || []).forEach(function (b) {
        var k = str(b.cond).slice(0, 4);
        if (k && k.length >= 3 && t.indexOf(k) >= 0) hit += 1;
      });
      if (hit > 0) out.push({ id: c.id, name: c.name, score: hit, hay: hay });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out.slice(0, 3);
  }

  /* ── 查重：开头 6 个字相同，或连续 8 个字相同 ── */
  function normText(s) {
    return str(s).replace(/[\s，。！？、,.!?;；:：""''「」【】（）()~～…—\-]/g, '');
  }
  function sameOpening(a, b) {
    var x = normText(a), y = normText(b);
    if (x.length < 6 || y.length < 6) return x.length >= 4 && x === y;
    return x.slice(0, 6) === y.slice(0, 6);
  }
  function longestCommon(a, b) {
    var x = normText(a).replace(/[^\u4e00-\u9fa5]/g, '');
    var y = normText(b).replace(/[^\u4e00-\u9fa5]/g, '');
    if (!x || !y) return 0;
    var prev = new Array(y.length + 1).fill(0), best = 0;
    for (var i = 1; i <= x.length; i++) {
      var cur = new Array(y.length + 1).fill(0);
      for (var j = 1; j <= y.length; j++) {
        if (x.charAt(i - 1) === y.charAt(j - 1)) {
          cur[j] = prev[j - 1] + 1;
          if (cur[j] > best) best = cur[j];
        }
      }
      prev = cur;
    }
    return best;
  }
  function tooSimilar(a, b) {
    return sameOpening(a, b) || longestCommon(a, b) >= 8;
  }
  function similarToAny(text, list) {
    for (var i = 0; i < (list || []).length; i++) {
      var x = list[i];
      var t = typeof x === 'string' ? x : (x && x.text);
      if (t && tooSimilar(text, t)) return str(t).slice(0, 18) + (str(t).length > 18 ? '…' : '');
    }
    return '';
  }

  /* ── 红线：联系方式 / 站外 / 报价 / 承诺效果 / 贬低同行 ── */
  var REDLINES = [
    { re: /(微信|加\s*[vV]|VX|vx|二维码|扫码|公众号|小程序|https?:|www\.|\.com|手机号|联系电话|电话号码|加我)/, why: '联系方式或站外' },
    { re: /([¥￥]\s*\d|\d+\s*(元|块|万元?))/, why: '报价' },
    { re: /((保证|包).{0,8}(见效|学会|长高|提分|坐住|进步)|一定(能|会).{0,6}(见效|长高|坐住|提分))/, why: '承诺效果' },
    { re: /((别家|同行|那家|隔壁).{0,10}(坑|骗|黑心|差劲|不行))/, why: '贬低同行' },
  ];
  function redlineHit(text) {
    var t = str(text);
    for (var i = 0; i < REDLINES.length; i++) {
      if (REDLINES[i].re.test(t)) return REDLINES[i].why;
    }
    return '';
  }
  var META = /(评论(?:的)?必要|值得评论|不适合评论|不评了|跳过(?:这条|这篇|这则)?|^分析[:：]|^结论[:：]|^判断[:：])/;
  function looksMeta(text) {
    var t = str(text);
    return !t || META.test(t);
  }

  /* ── 程序随机挑一句 ── */
  function pickCandidate(cands, recent, opt) {
    var o = opt || {};
    var list = normalizeCands(cands);
    var blocked = [], ok = [];
    var angleCount = o.angleCount || {};
    var angleMax = Math.max(1, Number(o.angleMax) || 2);
    list.forEach(function (c) {
      var why = '';
      if (looksMeta(c.text)) why = '像解释句，不能发';
      else if (redlineHit(c.text)) why = '踩红线：' + redlineHit(c.text);
      else if ((angleCount[c.angle] || 0) >= angleMax) why = '「' + c.angle + '」这批发够了 ' + angleMax + ' 条';
      else {
        var hit = similarToAny(c.text, recent);
        if (hit) why = '跟最近 7 天太像（' + hit + '）';
        else if (o.batchTexts && o.batchTexts.length) {
          var hit2 = similarToAny(c.text, o.batchTexts);
          if (hit2) why = '跟这一批前面太像（' + hit2 + '）';
        }
      }
      if (why) blocked.push({ angle: c.angle, text: c.text, why: why });
      else ok.push(c);
    });
    if (!ok.length) {
      return {
        picked: '', angle: '', blocked: blocked,
        reason: blocked.length ? ('候选全被拦住：' + blocked.map(function (b) { return b.why; }).join('；')) : '没有候选',
      };
    }
    var pick = ok[Math.floor(Math.random() * ok.length)];
    return {
      picked: pick.text,
      angle: pick.angle,
      blocked: blocked,
      reason: blocked.length ? ('避开 ' + blocked.length + ' 条：' + blocked[0].why) : '没撞最近 7 天',
    };
  }

  /* ── 最近 7 天发过的句子（真账本）── */
  function msOf(v) {
    var n = Number(v || 0);
    if (!n) return 0;
    return n > 1e12 ? n : (n > 1e9 ? n * 1000 : 0);
  }
  async function recentTexts(days) {
    var since = Date.now() - Math.max(1, Number(days) || 7) * DAY;
    var d = await storeGet(['watering_logs', 'auto_water_history', 'ex_note_snaps']);
    var out = [], seen = {};
    function add(text, ts, scene) {
      var t = str(text);
      var at = msOf(ts);
      if (!t || !at || at < since || seen[t]) return;
      if (/^[[{]/.test(t) || /"(?:note_types|main_type|verdict|reason|comment|text)"\s*:/.test(t)) return;   // 11-26 存进去的整包判型 JSON，别再当「说过的话」拦人
      seen[t] = 1;
      out.push({ text: t, ts: at, scene: str(scene) });
    }
    (Array.isArray(d.watering_logs) ? d.watering_logs : []).forEach(function (r) {
      if (!r) return;
      add(r.replyText, r.ts, '');
      add(r.noteComment, r.ts, '');
    });
    var hist = d.auto_water_history;
    var hv = Array.isArray(hist) ? hist : (hist && typeof hist === 'object' ? Object.keys(hist).map(function (k) {
      var x = hist[k];
      return (x && typeof x === 'object') ? Object.assign({ __key: k }, x) : null;
    }) : []);
    hv.forEach(function (r) {
      if (!r) return;
      var ts = r.wateredAt || r.ts;
      add(r.replyText, ts, '');
      add(r.noteComment, ts, '');
    });
    (Array.isArray(d.ex_note_snaps) ? d.ex_note_snaps : []).forEach(function (s) {
      if (!s) return;
      var ts = s.at || s.ts;
      add(s.noteComment, ts, s.scenario);
      (Array.isArray(s.replies) ? s.replies : []).forEach(function (x) { add(x && x.t, ts, s.scenario); });
    });
    out.sort(function (a, b) { return b.ts - a.ts; });
    return out;
  }

  /* ── 决策日志：这一条用了哪个场景、哪种情况、哪几句候选、为什么选它 ── */
  async function recordDecision(rec) {
    if (!rec) return false;
    var d = await storeGet(LOG_KEY);
    var list = Array.isArray(d[LOG_KEY]) ? d[LOG_KEY] : [];
    var item = Object.assign({ at: Date.now() }, rec);
    item.candidates = normalizeCands(rec.candidates).slice(0, 6);
    item.blocked = (Array.isArray(rec.blocked) ? rec.blocked : []).slice(0, 6);
    list.unshift(item);
    if (list.length > 300) list.length = 300;
    await storeSet({ [LOG_KEY]: list });
    return true;
  }
  async function getDecisions(limit) {
    var d = await storeGet(LOG_KEY);
    var list = Array.isArray(d[LOG_KEY]) ? d[LOG_KEY] : [];
    return list.slice(0, Math.max(1, Number(limit) || 50));
  }

  function branchLabel(card, branch) {
    if (!card || !Array.isArray(card.branches)) return '';
    var b = card.branches[Number(branch) - 1];
    return b ? ('情况' + Number(branch) + ' · ' + (b.cond || '')) : '';
  }
  function findCard(cards, id) {
    var s = str(id).replace(/^#+/, '');
    if (!s || s === 'none') return null;
    return (cards || []).filter(function (c) { return c.id === s; })[0] || null;
  }

  var api = {
    DEFAULT_CARDS: DEFAULT_CARDS,
    ANGLES: ANGLES,
    WHO_OPTS: WHO_OPTS,
    KEY: KEY,
    LOG_KEY: LOG_KEY,
    getCards: getCards,
    saveCards: saveCards,
    clearCards: clearCards,
    cardStatus: cardStatus,
    countCards: countCards,
    normalizeCards: normalizeCards,
    normalizeCands: normalizeCands,
    sceneMenuText: sceneMenuText,
    cardApplies: cardApplies,
    NOTE_TYPES: NOTE_TYPES,
    matchLocal: matchLocal,
    pickCandidate: pickCandidate,
    recentTexts: recentTexts,
    recordDecision: recordDecision,
    getDecisions: getDecisions,
    redlineHit: redlineHit,
    looksMeta: looksMeta,
    sameOpening: sameOpening,
    longestCommon: longestCommon,
    tooSimilar: tooSimilar,
    branchLabel: branchLabel,
    findCard: findCard,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  try { root.DrainCards = api; } catch (_) {}
})(typeof self !== 'undefined' ? self : this);
