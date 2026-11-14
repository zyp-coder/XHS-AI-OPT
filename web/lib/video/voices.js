/* 音色清单：面板和扩展共用这一份。
   n（中文短名）同时是样音文件名（样音/<n>.m4a）和成片配音文件名（配音-<稿子>-<n>.m4a）的一部分。
   字效编辑器「③ 音色」按 d（听感）与 use（适合）铺成一张表：选哪条看这两列，rec 标默认那条。

   k 标这声音在哪儿合成：
     doubao ＝ 豆包 2.0（服务器合成，按字数扣额度，客户浏览器拿不到凭据）；
     edge   ＝ 微软免费那条（客户机自己念，不扣字数，要 Edge 浏览器）。
   豆包念不成（没配凭据 / 额度用完 / 网络）时，出片会自动换回免费那条，不卡住。

   11-09 起最前面 7 条是抖音/剪映同款的热门口播声；后面 6 条豆包、5 条免费是原有那批，都保留。
   11-10 又加了 9 条「像真人、有底气、专业」的（四郎/霸气青叔/渊博小叔/深夜播客/高冷沉稳/东方浩然/
   儒雅逸辰/温暖阿虎/亲切女声），老板听完第三批试音挑的。
   京腔侃爷 / 广州德哥 / 妹坨洁儿 三条方言是豆包 1.0 音色，这个号还没开通 1.0（只开通了 2.0），
   现在调会失败退回免费声，所以先不上表；控制台开通「语音合成 1.0」后再加回来。 */
window.VOICES = {
  list: [
    { v: 'zh_male_cixingjieshuonan_uranus_bigtts',    n: '磁性解说男声 2.0', k: 'doubao', d: '男声 · 解说腔，稳、有分量 · 抖音/剪映同款', use: '知识、经验、商家口播' },
    { v: 'zh_male_guanggaojieshuo_uranus_bigtts',     n: '广告解说 2.0',     k: 'doubao', d: '男声 · 带货口播腔，利落 · 剪映同款',     use: '促销、带货、卖点讲解' },
    { v: 'zh_male_xuanyijieshuo_uranus_bigtts',       n: '悬疑解说 2.0',     k: 'doubao', d: '男声 · 压着讲，有钩子 · 抖音/剪映同款', use: '开头留人、讲故事、案例' },
    { v: 'zh_female_zhishuaiyingzi_uranus_bigtts',    n: '直率英子 2.0',     k: 'doubao', d: '女声 · 直爽、接地气 · 抖音/剪映同款', use: '老板娘自述、经验分享' },
    { v: 'zh_female_gujie_uranus_bigtts',             n: '顾姐 2.0',         k: 'doubao', d: '女声 · 中年、可信 · 抖音/剪映同款',    use: '教培、装修、本地生活' },
    { v: 'zh_female_wenroushunv_uranus_bigtts',       n: '温柔淑女 2.0',     k: 'doubao', d: '女声 · 柔和、清楚 · 剪映同款',         use: '知识、教程、种草' },
    { v: 'zh_female_jitangmei_uranus_bigtts',         n: '鸡汤妹妹 2.0',     k: 'doubao', d: '女声 · 有情绪、偏治愈 · 抖音同款',     use: '感悟、故事、情感号' },
    /* 11-10 加的 9 条：像真人、有底气、专业那一挂（老板听完第三批试音挑的） */
    { v: 'zh_male_silang_uranus_bigtts',              n: '四郎 2.0',         k: 'doubao', d: '男声 · 皇上腔，有底气、带威 · 抖音/豆包/剪映同款', use: '老板口播、压场、剧情' },
    { v: 'zh_male_baqiqingshu_uranus_bigtts',         n: '霸气青叔 2.0',     k: 'doubao', d: '男声 · 中年、低沉，压得住场 · 番茄/豆包/剪映同款', use: '教练、老板、强观点' },
    { v: 'zh_male_yuanboxiaoshu_uranus_bigtts',       n: '渊博小叔 2.0',     k: 'doubao', d: '男声 · 中年、像懂行的老板', use: '专家讲解、经验分享' },
    { v: 'zh_male_shenyeboke_uranus_bigtts',          n: '深夜播客 2.0',     k: 'doubao', d: '男声 · 低缓、电台感', use: '长文讲读、故事、睡前' },
    { v: 'zh_male_gaolengchenwen_uranus_bigtts',      n: '高冷沉稳 2.0',     k: 'doubao', d: '男声 · 冷静、有距离 · 猫箱同款', use: '专业讲解、品牌向' },
    { v: 'zh_male_dongfanghaoran_uranus_bigtts',      n: '东方浩然 2.0',     k: 'doubao', d: '男声 · 端正、有正气', use: '机构介绍、正式说明' },
    { v: 'zh_male_ruyayichen_uranus_bigtts',          n: '儒雅逸辰 2.0',     k: 'doubao', d: '男声 · 文气、偏朗读', use: '知识、长文、讲解' },
    { v: 'zh_male_wennuanahu_uranus_bigtts',          n: '温暖阿虎 2.0',     k: 'doubao', d: '男声 · 厚实温暖', use: '教练、亲子、服务介绍' },
    { v: 'zh_female_qinqienv_uranus_bigtts',          n: '亲切女声 2.0',     k: 'doubao', d: '女声 · 平和亲切，像店员 · 豆包同款', use: '本地生活、到店介绍' },
    { v: 'zh_male_liufei_uranus_bigtts',        n: '刘飞 2.0',     k: 'doubao', d: '男声 · 新闻播报，字正腔圆', use: '知识、干货、正式讲解', rec: true },
    { v: 'zh_male_jieshuoxiaoming_uranus_bigtts', n: '解说小明 2.0', k: 'doubao', d: '男声 · 专题片旁白', use: '教程、案例、知识解说' },
    { v: 'zh_male_ruyaqingnian_uranus_bigtts',  n: '儒雅青年 2.0', k: 'doubao', d: '男声 · 沉稳、有质感', use: '知识、干货、长文讲读' },
    { v: 'zh_female_zhixingnv_uranus_bigtts',   n: '知性女声 2.0', k: 'doubao', d: '女声 · 清楚、专业不冷', use: '知识、教程、职场' },
    { v: 'zh_male_kailangdidi_uranus_bigtts',   n: '开朗弟弟 2.0', k: 'doubao', d: '男声 · 轻快、像朋友聊', use: '日常、种草、轻松向' },
    { v: 'zh_female_wenrouxiaoya_uranus_bigtts', n: '温柔小雅 2.0', k: 'doubao', d: '女声 · 柔和、慢一点', use: '情感、生活、治愈' },
    { v: 'zh-CN-XiaoxiaoNeural', n: '晓晓', k: 'edge', d: '女声 · 温和自然 · 免费', use: '讲干货、知识口播；最不挑稿子', free: true },
    { v: 'zh-CN-XiaoyiNeural',   n: '晓伊', k: 'edge', d: '女声 · 年轻 · 免费',     use: '种草、日常分享；软一点', free: true },
    { v: 'zh-CN-YunxiNeural',    n: '云希', k: 'edge', d: '男声 · 年轻 · 免费',     use: '聊经验、教程；像真人朋友', free: true },
    { v: 'zh-CN-YunyangNeural',  n: '云扬', k: 'edge', d: '男声 · 播报腔 · 免费',   use: '正式说明、品牌向；稳', free: true },
    { v: 'zh-CN-YunjianNeural',  n: '云健', k: 'edge', d: '男声 · 有力 · 免费',     use: '强观点、催行动；有劲', free: true },
  ],
  short: v => (window.VOICES.list.find(o => o.v === v) || {}).n || v,
  providerOf: v => (window.VOICES.list.find(o => o.v === v) || {}).k || 'edge',
  sample: n => '样音/' + n + '.m4a',
};
