/* 📈 拓客复盘 · 并进笔记池（2026-11-08）
 * 不再单开一页、不做切换/折叠：笔记池那张表直接多两列——
 * 「赞/评/回」合成一格，「我们回的（最近 3 天，摊开）」把评论逐条摆出来。
 * 硬指标（对象错 / 同行 / 假记录 / 重复）由代码数，AI 只判「话本身」三档和类目。
 * 只读账本：不删已发评论、不改账本；采纳建议才写两处——扫描屏蔽词、这个号补的规矩。
 * 对外只挂 window.AcquireReview，表格与按钮位置由笔记池页面（scenario-drain.js）负责。 */
(function () {
  if (window.AcquireReview) return;

  var DAY = 86400000;
  var REVIEW_KEY = 'acquire_review';
  var STATE_KEY = 'acquire_review_state';
  var CHUNK = 8;
  var GRADE_MAX = 80;
  var ROW_MAX = 20;
  var VERSION_KEEP = 3;

  var HEAVY = /摔|伤|住院|手术|脑出血|骨折|生病|医院|吃药|化疗|花.{0,3}万|花了不少钱/;
  var BUILTIN_PEER = ['招生', '开班', '名额有限', '课程顾问', '体验课', '预约试听', '报名咨询', '扫码加', '私信咨询'];
  var STOP3 = /^(我们|你们|他们|这个|那个|就是|可以|其实|然后|因为|所以|但是|如果|一个|什么|怎么|不会|不是|没有|还是|已经|自己|孩子|真的|非常|特别)/;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }
  function num(n) { return Number(n) || 0; }
  function dayKey(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function mmdd(ts) {
    var d = new Date(ts);
    return String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function hhmm(ts) {
    var d = new Date(ts);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function timeText(ts) { return mmdd(ts) + ' ' + hhmm(ts); }
  function todayText(ts) {
    if (!ts) return '—';
    return (dayKey(ts) === dayKey(Date.now()) ? '今天 ' : (dayKey(ts) === dayKey(Date.now() - DAY) ? '昨天 ' : mmdd(ts) + ' ')) + hhmm(ts);
  }
  function toast(msg) {
    try { if (typeof window.drainToast === 'function') { window.drainToast(msg); return; } } catch (_) {}
    try { if (typeof window.toast === 'function') window.toast(msg); } catch (_) {}
  }
  function scenarioLabel(id) {
    if (!id) return '';
    try {
      if (typeof window.drainScenarioDef === 'function') {
        var d = window.drainScenarioDef(id);
        if (d && d.label) return d.label;
      }
    } catch (_) {}
    return String(id);
  }
  function noteIdOf(url) {
    var m = String(url || '').match(/explore\/([0-9a-zA-Z]+)/);
    return m ? m[1] : '';
  }
  /* 最近 3 天＝今天、昨天、前天（从昨天零点再往前一天算起） */
  function threeDayCutoff() {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime() - 2 * DAY;
  }
  function splitWords(s) {
    return String(s == null ? '' : s).split(/[、,，\s]+/).map(function (w) { return String(w || '').trim(); }).filter(Boolean);
  }

  /* ── 读账本（只读） ── */
  async function readRaw(key) {
    try { var d = await chrome.storage.local.get(key); return d && d[key]; } catch (_) { return null; }
  }
  async function readUnlocked(key) {
    var raw = await readRaw(key);
    if (raw == null) return null;
    try {
      if (typeof DataPrivacy !== 'undefined' && DataPrivacy && typeof DataPrivacy.unlock === 'function') {
        var v = await DataPrivacy.unlock(key, raw);
        if (v != null) return v;
      }
    } catch (_) {}
    return raw;
  }
  async function readList(key) {
    var v = await readUnlocked(key);
    if (Array.isArray(v)) return v;
    if (v && typeof v === 'object') {
      return Object.keys(v).map(function (k) { return Object.assign({ __key: k }, v[k] || {}); });
    }
    return [];
  }
  async function readSnaps() {
    try {
      if (window.chrome && chrome.runtime && chrome.runtime.id === 'demo-page') {
        var r = await fetch('api/exec/notesnap/get', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ all: 1 }),
        });
        var j = await r.json();
        if (j && j.ok && Array.isArray(j.snaps)) return j.snaps;
      }
    } catch (_) {}
    var raw = await readRaw('ex_note_snaps');
    return Array.isArray(raw) ? raw : [];
  }
  async function readScanCfg() {
    try {
      var r = await chrome.runtime.sendMessage({ action: 'drainGetScanCfg' });
      if (r && r.ok !== false && r.cfg && typeof r.cfg === 'object') return r.cfg;
    } catch (_) {}
    var raw = await readRaw('drain_scan_cfg');
    return (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
  }
  async function saveScanCfg(cfg) {
    var r = await chrome.runtime.sendMessage({ action: 'drainSaveScanCfg', cfg: cfg });
    if (!r || r.ok === false) throw new Error((r && r.error) || '配置没存上');
    return (r && r.cfg) || cfg;
  }
  async function readJson(key) {
    var v = await readRaw(key);
    return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
  }

  /* ── 把几本账并成一摞「发出去的评论」 ──
     ★ 同一句会从两本账各来一次（一级评论既进「评论记录」也进本篇快照），去重键：
       位置 + 哪篇笔记 + 对方原话 + 我们那句。笔记认 id 不认标题——
       评论记录里存的是页面上的短标题，快照里带「 - 小红书」尾巴，按标题比永远撞不上。 */
  function buildRows(logs, hist, snaps, notes) {
    var rows = [];
    var seen = {};
    var byCore = {};
    /* 同一笔的三个出处，可信度：本地评论记录 > 灌过水名单 > 本篇快照
       （快照只存「回了谁」，对方原话靠昵称回查，昵称撞车时会抄错人） */
    var RANK = { wl: 1, wh: 2, wh2: 2, sn: 3, sr: 3 };
    function rankOf(id) { return RANK[String(id || '').split(':')[0]] || 9; }
    function add(r) {
      /* 笔记认 id 不认标题：评论记录存页面上的短标题，快照那份带「 - 小红书」尾巴，按标题永远撞不上 */
      var which = noteIdOf(r.noteUrl) || String(r.noteTitle || '').replace(/\s*[-–—]\s*小红书\s*$/, '');
      var ours = String(r.ours || '').trim();
      var core = [r.pos, which, ours].join('|');
      var prev = ours ? byCore[core] : null;
      /* 同一篇、同一句、同一个位置＝同一笔被几本账各记了一次：留可信度高的那份；
         只要有一边没抄到对方原话，也按同一笔收（快照那份经常抄漏） */
      if (prev && (rankOf(r.id) >= rankOf(prev.id) || !prev.peer || !r.peer)) return;
      var sig = core + '|' + r.peer;
      if (seen[sig]) return;
      seen[sig] = 1;
      if (ours) byCore[core] = r;
      rows.push(r);
    }
    (logs || []).forEach(function (r, i) {
      var ts = num(r && r.ts);
      if (!ts) return;
      /* source=note＝这是发在笔记下面的那一条（作者那栏挂的是「笔记作者」），
         别当成正文里某个人的评论来显示，否则和快照那条并排重复出现 */
      var isNote = String((r && r.source) || '') === 'note' || String((r && r.author) || '') === '笔记作者';
      add({
        id: 'wl:' + ts + ':' + i, ts: ts, pos: isNote ? '笔记留言' : '评论回复',
        noteTitle: String((r && r.noteTitle) || '').trim() || '（未记标题）',
        noteUrl: String((r && r.noteUrl) || ''), play: '',
        peer: isNote ? '（这篇笔记本身）' : String((r && r.comment) || ''),
        ours: String((r && r.replyText) || ''),
      });
    });
    (hist || []).forEach(function (r) {
      var ts = num(r && r.wateredAt);
      if (!ts) return;
      var title = String((r && r.title) || '').trim() || '（未记标题）';
      if (r && r.noteComment) {
        add({ id: 'wh:' + ((r.__key || '') + ':' + ts), ts: ts, pos: '笔记留言', noteTitle: title, noteUrl: String(r.url || ''), play: '', peer: '（这篇笔记本身）', ours: String(r.noteComment || '') });
      }
      if (r && r.replyText) {
        add({ id: 'wh2:' + ((r.__key || '') + ':' + ts), ts: ts, pos: '评论回复', noteTitle: title, noteUrl: String(r.url || ''), play: '', peer: String(r.comment || ''), ours: String(r.replyText || '') });
      }
    });
    (snaps || []).forEach(function (s) {
      var ts = num(s && (s.at || s.ts));
      if (!ts) return;
      var title = String((s && s.title) || '').trim() || '（未记标题）';
      var url = s && s.noteId ? 'https://www.xiaohongshu.com/explore/' + s.noteId : '';
      var play = scenarioLabel(s && s.scenario);
      var cmts = Array.isArray(s && s.comments) ? s.comments : [];
      if (s && s.noteComment) {
        add({ id: 'sn:' + ts + ':' + (s.id || ''), ts: ts, pos: '笔记留言', noteTitle: title, noteUrl: url, play: play, peer: '（这篇笔记本身）', ours: String(s.noteComment || '') });
      }
      var reps = Array.isArray(s && s.replies) ? s.replies : [];
      reps.forEach(function (x, i) {
        /* 新账直接带对方原话（c）；老快照没带，只能按昵称回查——昵称撞车时会抄错人 */
        var peer = String((x && x.c) || '');
        if (!peer) {
          for (var j = 0; j < cmts.length; j++) {
            if (cmts[j] && String(cmts[j].a || '') === String((x && x.a) || '')) { peer = String(cmts[j].t || ''); break; }
          }
        }
        add({ id: 'sr:' + ts + ':' + (s.id || '') + ':' + i, ts: ts, pos: '评论回复', noteTitle: title, noteUrl: url, play: play, peer: peer, ours: String((x && x.t) || '') });
      });
    });
    var byNote = {};
    (notes || []).forEach(function (n) {
      if (!n) return;
      var nid = n.noteId || noteIdOf(n.url);
      if (nid) byNote['id:' + nid] = n;
      if (n.title) byNote['t:' + String(n.title).trim()] = n;
    });
    rows.forEach(function (r) {
      var nid = noteIdOf(r.noteUrl);
      var n = (nid && byNote['id:' + nid]) || byNote['t:' + String(r.noteTitle).trim()];
      if (n) {
        if (n.title) r.noteTitle = String(n.title);
        if (!r.play && n.scenario) r.play = scenarioLabel(n.scenario);
      }
    });
    rows.sort(function (a, b) { return b.ts - a.ts; });
    return rows;
  }

  /* ── 代码数硬指标（不靠 AI） ── */
  function flagRows(rows, cfg) {
    var words = [];
    try {
      if (typeof window.drainSolicitWords === 'function') words = window.drainSolicitWords(cfg) || [];
    } catch (_) {}
    if (!words.length) words = BUILTIN_PEER;
    words = words.map(function (w) { return String(w || '').trim(); }).filter(Boolean);

    var open = {};
    var grams = {};
    rows.forEach(function (r) {
      var ours = String(r.ours || '').trim();
      if (!ours) return;
      var o = ours.replace(/\s+/g, '').slice(0, 6);
      if (o.length >= 4) open[o] = (open[o] || 0) + 1;
      var t = ours.replace(/[^\u4e00-\u9fa5]/g, '');
      for (var i = 0; i + 3 <= t.length; i++) {
        var g = t.slice(i, i + 3);
        if (STOP3.test(g)) continue;
        grams[g] = (grams[g] || 0) + 1;
      }
    });
    var topGram = '', topCount = 0;
    Object.keys(grams).forEach(function (g) { if (grams[g] > topCount) { topCount = grams[g]; topGram = g; } });

    rows.forEach(function (r) {
      var ours = String(r.ours || '').trim();
      var peer = String(r.peer || '');
      r.fake = !ours;
      r.peerHit = !!ours && words.some(function (w) { return peer.indexOf(w) >= 0; });
      var o = ours.replace(/\s+/g, '').slice(0, 6);
      r.dupOpen = o.length >= 4 && (open[o] || 0) > 1;
      r.dupGram = !!(topGram && topCount >= 3 && ours.indexOf(topGram) >= 0);
      r.dup = !!(r.dupOpen || r.dupGram);
      r.heavy = !!ours && HEAVY.test(peer);
    });
    return { topGram: topGram, topCount: topCount, peerWords: words };
  }

  /* ── AI 判档（补缺，不重复花钱） ── */
  function dayBucket(cache, day) {
    var b = cache[day];
    if (!b || typeof b !== 'object' || Array.isArray(b)) b = cache[day] = {};
    if (!b.items || typeof b.items !== 'object' || Array.isArray(b.items)) b.items = {};
    return b;
  }
  function applyGrades(ctx, rows) {
    rows.forEach(function (r) {
      var it = ctx.graded[r.id];
      if (!it) {
        r.grade = r.fake ? '差' : '待判';
        r.type = ''; r.obj = '不确定';
        r.verdict = r.fake ? '账本记了成功，但没留下回复正文' : 'AI 还没判';
        r.fix = ''; r.block = '';
        return;
      }
      r.grade = it.grade || '可用';
      r.type = it.type || '';
      r.obj = it.obj || '不确定';
      r.verdict = it.verdict || '';
      r.fix = it.fix || '';
      r.block = it.block || '';
    });
  }
  async function grade(ctx, onProgress) {
    var todo = ctx.rows3.filter(function (r) {
      return String(r.ours || '').trim() && !ctx.graded[r.id];
    }).slice(0, GRADE_MAX);
    var fail = '';
    var sent = 0;
    for (var i = 0; i < todo.length; i += CHUNK) {
      var part = todo.slice(i, i + CHUNK);
      if (onProgress) onProgress(Math.min(i + part.length, todo.length), todo.length);
      var items = null;
      try {
        var res = await chrome.runtime.sendMessage({
          action: 'acquireReviewGrade',
          rows: part.map(function (x) {
            return { k: x.id, pos: x.pos, play: x.play, noteTitle: x.noteTitle, peer: x.peer, ours: x.ours };
          }),
        });
        if (res && res.ok === false) throw new Error(res.error || 'AI 没回话');
        items = (res && Array.isArray(res.items)) ? res.items : null;
        if (!items) throw new Error('AI 回来的格式不对');
      } catch (e) {
        fail = (e && e.message) || String(e);
        break;
      }
      items.forEach(function (it) {
        if (!it || !it.k) return;
        var k = String(it.k);
        var row = part.filter(function (x) { return x.id === k; })[0];
        if (!row) return;
        var item = {
          grade: it.grade || '可用', type: it.type || '无讲法', obj: it.obj || '不确定',
          verdict: it.verdict || '', fix: it.fix || '', block: it.block || '',
        };
        dayBucket(ctx.cache, dayKey(row.ts)).items[k] = item;
        ctx.graded[k] = item;
      });
      sent += part.length;
    }
    var keys = Object.keys(ctx.cache).sort();
    while (keys.length > 7) { delete ctx.cache[keys.shift()]; }
    try { await chrome.storage.local.set({ [REVIEW_KEY]: ctx.cache }); } catch (_) {}
    applyGrades(ctx, ctx.rows3);
    return { fail: fail, graded: sent };
  }

  /* 策略类改法（回不回 / 提不提 / 引不引 / 同不同城 / 评几条）：不自动写进提示词，
     只提示回玩法配置改（2026-11-09 老板定）。话术类（怎么说、说什么）才自动补。 */
  function isPolicyFix(t) {
    return /同城|提店|报店|店名|提自己|报身份|暴露|引流|引导|私信|主页|到店|回不回|要不要回|别回|都回|评不评|不要评|别评|都评|只评|每人|回几条|条数|名额|上限/.test(String(t || ''));
  }
  function gotoPlayCfg() {
    var cards = document.querySelectorAll('.cfgcard');
    var el = null;
    for (var i = 0; i < cards.length; i++) {
      var t = cards[i].querySelector('.cfgcard-t');
      if (t && String(t.textContent || '').indexOf('玩法配置') >= 0) { el = cards[i]; break; }
    }
    if (!el) { toast('去「获客 → 配置 → 玩法配置」改：这一格管回不回 / 提不提 / 引不引 / 同不同城'); return; }
    if (el.tagName === 'DETAILS') el.open = true;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ── 建议卡 ── */
  function buildCards(rows, flags, cfg, state) {
    var cards = [];
    var objRows = rows.filter(function (r) { return r.obj === '错' || r.peerHit; });
    var words = [];
    objRows.forEach(function (r) {
      if (r.block) {
        splitWords(r.block).forEach(function (w) {
          if (w && words.indexOf(w) < 0) words.push(w);
        });
      }
    });
    rows.filter(function (r) { return r.peerHit; }).forEach(function (r) {
      (flags.peerWords || []).forEach(function (w) {
        if (String(r.peer || '').indexOf(w) >= 0 && words.indexOf(w) < 0) words.push(w);
      });
    });
    var curBlock = Array.isArray(cfg.blockWords) ? cfg.blockWords : [];
    words = words.slice(0, 10);
    var remain = words.filter(function (w) { return curBlock.indexOf(w) < 0; });
    var blockAdopted = !!(state && state.cards && state.cards.block && state.cards.block.state === 'adopted');
    if (remain.length || blockAdopted) {
      var objN = rows.filter(function (r) { return r.obj === '错'; }).length;
      var peerN = rows.filter(function (r) { return r.peerHit; }).length;
      cards.push({
        id: 'block', kind: 'block', layer: 'config', layerName: '改配置', sev: '危害 高',
        h: '加「对象 / 同行」屏蔽词',
        now: '最近 3 天有 ' + objRows.length + ' 条评到了不该评的（对象错 ' + objN + ' / 同行招生 ' + peerN + '）',
        to: (remain.length ? remain : words).join(' · '),
        impact: '队列扫描时，标题或博主名命中这些词的笔记直接跳过；本机下一趟生效，客户机下次领配置带上',
        save: '少打开约 ' + objRows.length + ' 篇 / 天',
        words: remain,
        modal: '这条改的是扫描配置，不是提示词。写完下一趟搜索就跳过命中这些词的笔记，已经在池子里的旧笔记不动。',
      });
    }

    var dupRows = rows.filter(function (r) { return r.dup; });
    if (dupRows.length >= 2 && flags.topGram) {
      var line = '写新评论前先看近三天账本：开头 6 个字不能重复；「' + flags.topGram + '」这类反复出现的说法，一条里最多用一次；同一个检查点整批最多 2 条。';
      cards.push({
        id: 'dedup', kind: 'prompt', layer: 'prompt', layerName: '改提示词', sev: '危害 中',
        h: '近三天说过的开头别再说',
        now: '最近 3 天有 ' + dupRows.length + ' 条重复（「' + flags.topGram + '」这类说法出现 ' + flags.topCount + ' 次）',
        to: line,
        impact: '写话术时追加进这个号的获客提示词（不动内置和行业包）；本机下一趟生效，客户机下次领配置带上',
        save: '少 ' + dupRows.length + ' 条模板话',
        line: line,
        modal: '这条改的是这个号自己那一层提示词：内置的话术库和行业包一个字不动，只在这段后面追加一句规矩。',
      });
    }

    var heavy = rows.filter(function (r) { return r.heavy && r.grade !== '好'; });
    var badRows = rows.filter(function (r) { return r.grade === '差'; });
    if (heavy.length) {
      var line2 = '碰到受伤、生病、花大钱这类重话题：第一句先接住情绪，再给一个动作，别直接背清单。';
      cards.push({
        id: 'emotion', kind: 'prompt', layer: 'prompt', layerName: '改提示词', sev: heavy.length >= 3 ? '危害 高' : '危害 中',
        h: '重话题先接一句情绪，再给做法',
        now: '最近 3 天有 ' + heavy.length + ' 条重话题，其中 ' + heavy.filter(function (r) { return r.grade !== '好'; }).length + ' 条先给的还是动作清单',
        to: line2,
        impact: '写话术时追加进这个号的获客提示词（不动内置和行业包）；本机下一趟生效，客户机下次领配置带上',
        save: '影响共情接住这一类',
        line: line2,
        modal: '这条改的是这个号自己那一层提示词：只在后面追加一句，内置讲法和行业包不动。',
      });
    } else if (badRows.length) {
      var line3 = '写之前先把对方原话里的具体事挑出来，第一句就接它；接不上就少说，别用万能句。';
      cards.push({
        id: 'concrete', kind: 'prompt', layer: 'prompt', layerName: '改提示词', sev: '危害 中',
        h: '每条先接住对方原话里的具体事',
        now: '最近 3 天有 ' + badRows.length + ' 条判差（空话模板 / 没接住那句话）',
        to: line3,
        impact: '写话术时追加进这个号的获客提示词（不动内置和行业包）；本机下一趟生效，客户机下次领配置带上',
        save: '少 ' + badRows.length + ' 条空话',
        line: line3,
        modal: '这条改的是这个号自己那一层提示词：只在后面追加一句，内置讲法和行业包不动。',
      });
    }
    return cards.slice(0, 3);
  }

  function cardState(state, id) {
    var c = state && state.cards && state.cards[id];
    if (!c) return 'new';
    if ((c.state === 'later' || c.state === 'mute') && num(c.until) < Date.now()) return 'new';
    return c.state || 'new';
  }

  /* ── 读上下文 ── */
  async function load() {
    var packs = await Promise.all([
      readList('watering_logs'),
      readList('auto_water_history'),
      readSnaps(),
      readList('drain_notes'),
      readScanCfg(),
      readJson(REVIEW_KEY),
      readJson(STATE_KEY),
      (async function () {
        try {
          if (window.XhsGate && typeof XhsGate.check === 'function') return await XhsGate.check(false);
        } catch (_) {}
        return null;
      })(),
    ]);
    var ctx = {
      rowsAll: buildRows(packs[0], packs[1], packs[2], packs[3]),
      cfg: (packs[4] && typeof packs[4] === 'object' && !Array.isArray(packs[4])) ? packs[4] : {},
      cache: (packs[5] && typeof packs[5] === 'object' && !Array.isArray(packs[5])) ? packs[5] : {},
      state: (packs[6] && typeof packs[6] === 'object' && !Array.isArray(packs[6])) ? packs[6] : {},
      readOnly: !!(packs[7] && packs[7].isDemoAccount),
    };
    if (!ctx.state.cards || typeof ctx.state.cards !== 'object' || Array.isArray(ctx.state.cards)) ctx.state.cards = {};
    if (!Array.isArray(ctx.state.versions)) ctx.state.versions = [];
    ctx.graded = {};
    Object.keys(ctx.cache).forEach(function (k) {
      var b = ctx.cache[k];
      if (!b || !b.items) return;
      Object.keys(b.items).forEach(function (id) { if (!ctx.graded[id]) ctx.graded[id] = b.items[id]; });
    });
    var cut = threeDayCutoff();
    ctx.rows3 = ctx.rowsAll.filter(function (r) { return r.ts >= cut; });
    ctx.flags = flagRows(ctx.rows3, ctx.cfg);
    applyGrades(ctx, ctx.rows3);
    return ctx;
  }

  /* ── 从上下文里取：这一篇的评论 / 池外那些笔记 ── */
  function rowsOfNote(ctx, note) {
    if (!ctx || !note) return [];
    var nid = String(note.noteId || noteIdOf(note.url) || '').trim();
    var title = String(note.title || '').trim();
    var rows = ctx.rows3.filter(function (r) {
      if (nid && noteIdOf(r.noteUrl) === nid) return true;
      return !!(title && title !== '（待抓取标题）' && String(r.noteTitle).trim() === title);
    });
    rows.sort(function (a, b) { return b.ts - a.ts; });
    return rows.slice(0, ROW_MAX);
  }
  function outsideGroups(ctx, notes) {
    if (!ctx) return [];
    var ids = {};
    var titles = {};
    (notes || []).forEach(function (n) {
      if (!n) return;
      var nid = String(n.noteId || noteIdOf(n.url) || '').trim();
      if (nid) ids[nid] = 1;
      var t = String(n.title || '').trim();
      if (t && t !== '（待抓取标题）') titles[t] = 1;
    });
    var groups = {};
    var order = [];
    ctx.rows3.forEach(function (r) {
      var nid = noteIdOf(r.noteUrl);
      var t = String(r.noteTitle || '').trim();
      if ((nid && ids[nid]) || (t && titles[t])) return;
      var key = nid ? ('id:' + nid) : ('t:' + t);
      if (!groups[key]) {
        groups[key] = { key: key, title: t || '（未记标题）', rows: [] };
        order.push(key);
      }
      groups[key].rows.push(r);
    });
    var list = order.map(function (k) { return groups[k]; });
    list.forEach(function (g) {
      g.rows.sort(function (a, b) { return b.ts - a.ts; });
      g.rows = g.rows.slice(0, ROW_MAX);
    });
    list.sort(function (a, b) {
      return (b.rows[0] ? b.rows[0].ts : 0) - (a.rows[0] ? a.rows[0].ts : 0);
    });
    return list;
  }
  function outsideRows(ctx, notes) {
    var out = [];
    outsideGroups(ctx, notes).forEach(function (g) {
      g.rows.forEach(function (r) { out.push(r); });
    });
    return out;
  }
  function pending(ctx) {
    if (!ctx) return 0;
    return ctx.rows3.filter(function (r) {
      return String(r.ours || '').trim() && r.grade === '待判';
    }).length;
  }

  /* ── 汇总条 ── */
  function summaryHtml(ctx) {
    var rows = (ctx && ctx.rows3) || [];
    var n = rows.length;
    var good = rows.filter(function (r) { return r.grade === '好'; }).length;
    var ok = rows.filter(function (r) { return r.grade === '可用'; }).length;
    var bad = rows.filter(function (r) { return r.grade === '差'; }).length;
    var wait = rows.filter(function (r) { return r.grade === '待判'; }).length;
    var obj = rows.filter(function (r) { return r.obj === '错'; }).length;
    var peer = rows.filter(function (r) { return r.peerHit; }).length;
    var dup = rows.filter(function (r) { return r.dup; }).length;
    var fake = rows.filter(function (r) { return r.fake; }).length;
    var noteN = rows.filter(function (r) { return r.pos === '笔记留言'; }).length;
    var replyN = rows.filter(function (r) { return r.pos === '评论回复'; }).length;
    if (!n) {
      return '<div class="sx-sum">' +
        '<div class="big">最近 3 天没有发出去的评论。</div>' +
        '<div class="sp"></div>' +
        '<div class="sub2">笔记列表照常显示，评论格写「最近 3 天没发评论」。</div>' +
      '</div>';
    }
    var heroSub = '最该先修的：' +
      (obj ? '<b>对象错 ' + obj + ' 条</b> → 先加屏蔽词' : '对象错 0 条') + ' · ' +
      (dup ? '<b>重复 ' + dup + ' 条</b> → 先看是不是同一句' : '重复 0 条') + ' · ' +
      (fake ? '<b>假记录 ' + fake + ' 条</b> → 账本没留回复正文' : '假记录 0 条');
    return '<div class="sx-sum">' +
      '<div class="big">最近 3 天发了 <b>' + n + '</b> 条 · <span class="g">好 ' + good + '</span> <span class="o">可用 ' + ok + '</span> <span class="r">差 ' + bad + '</span>' + (wait ? ' <span class="w">待判 ' + wait + '</span>' : '') + '</div>' +
      '<div class="sp"></div>' +
      '<div class="sub2">' + heroSub + '</div>' +
      '<div class="sx-chips" style="margin:0;width:100%;">' +
        '<span class="sx-chip bad">对象错 ' + obj + ' 条</span>' +
        '<span class="sx-chip bad">同行招生 ' + peer + ' 条</span>' +
        '<span class="sx-chip warn">假记录 ' + fake + ' 条</span>' +
        '<span class="sx-chip warn">重复 ' + dup + ' 条</span>' +
        '<span class="sx-chip">笔记留言 ' + noteN + ' · 评论回复 ' + replyN + '</span>' +
      '</div>' +
    '</div>';
  }

  /* ── 建议条 ── */
  function suggestionsHtml(ctx) {
    var cards = buildCards(ctx.rows3, ctx.flags, ctx.cfg, ctx.state);
    var head = '<div class="sx-sugg-h">今天最该改的 ' + cards.length + ' 件事<span>' +
      (ctx.readOnly ? '演示号只看不改' : (cards.length ? '点「采纳」才真改，改之前会给你看原文' : '账本保持不动')) +
    '</span></div>';
    if (!cards.length) {
      return '<div class="sx-sugg">' + head.replace('今天最该改的 0 件事', '今天没有需要改的') +
        '<div style="font-size:11.5px;color:#9ca3af;">最近 3 天没有需要改的，账本保持不动。</div></div>';
    }
    var list = cards.map(function (c) {
      var st = cardState(ctx.state, c.id);
      var rec = (ctx.state.cards && ctx.state.cards[c.id]) || {};
      if (st === 'adopted' && c.kind === 'block' && (c.words || []).length) st = 'new';
      var done = st === 'adopted';
      var policy = c.kind !== 'block' && isPolicyFix(c.line || c.to);
      var btns = '';
      if (policy) {
        btns = '<button type="button" class="sx-btn2 primary" data-sxr-gocfg="1">去玩法配置改</button>';
      } else if (ctx.readOnly) {
        btns = '<span style="font-size:10.5px;color:#9ca3af;">只看不改</span>';
      } else if (done) {
        btns = '<button type="button" class="sx-btn2" data-sxr="revert" data-id="' + c.id + '">退回上一版</button>' +
          '<button type="button" class="sx-btn2" data-sxr="keep" data-id="' + c.id + '">就这样</button>';
      } else if (st === 'later' || st === 'mute') {
        btns = '<span style="font-size:10.5px;color:#9ca3af;">' + (st === 'later' ? '这一条先放着' : '这件事先不打扰') + '</span>';
      } else {
        btns = '<button type="button" class="sx-btn2 primary" data-sxr="adopt" data-id="' + c.id + '">采纳</button>' +
          '<button type="button" class="sx-btn2" data-sxr="later" data-id="' + c.id + '">先不改</button>' +
          '<button type="button" class="sx-btn2" data-sxr="mute" data-id="' + c.id + '">这周别再提</button>';
      }
      var toText = (c.kind === 'block')
        ? '加进屏蔽词：<b>' + esc((done && rec.add && rec.add.length ? rec.add.join(' · ') : c.to)) + '</b>'
        : (policy ? '这条是策略，不自动写：<b>' + esc(c.to) + '</b>' : esc(c.to));
      var nowText = done
        ? (c.kind === 'block' ? '已加屏蔽词' : '已写进这个号的提示词')
        : c.now;
      var footLeft = policy
        ? '回不回 / 提不提 / 引不引 / 同不同城，都在玩法配置里改；改完本机下一趟生效'
        : (done
          ? '下一趟搜索生效 · 客户机下次领配置带上'
          : (esc(c.impact) + ' · ' + esc(c.save)));
      var stateLine = '';
      if (done) stateLine = '<span class="sx-okline">✅ 已采纳 · 记一版账</span>';
      else if (st === 'later') stateLine = '<span style="font-size:10.5px;color:#9ca3af;">先不改，' + mmdd(rec.until || (Date.now() + 7 * DAY)) + ' 后可以再提</span>';
      else if (st === 'mute') stateLine = '<span style="font-size:10.5px;color:#9ca3af;">这周别再提，冷却到 ' + mmdd(rec.until || (Date.now() + 7 * DAY)) + '</span>';
      return '<div class="sx-sc' + (done ? ' done' : '') + '">' +
        '<div class="sx-sc-h">' + esc(c.h) + '<span class="sx-sc-sev' + (c.sev.indexOf('中') >= 0 ? ' mid' : '') + '">' + esc(c.sev) + '</span>' + stateLine + '</div>' +
        '<div class="sx-sc-now">' + esc(nowText) + '</div>' +
        '<div class="sx-sc-to">' + toText + '</div>' +
        '<div class="sx-sc-foot"><span>' + footLeft + '</span><span class="sp"></span>' + btns + '</div>' +
      '</div>';
    }).join('');
    return '<div class="sx-sugg">' + head + '<div class="sx-sugg-list">' + list + '</div></div>';
  }

  function versionsHtml(ctx) {
    var vs = ((ctx && ctx.state && ctx.state.versions) || []).slice(-VERSION_KEEP).reverse();
    if (!vs.length) return '';
    return '<b>换版记录</b> · ' + vs.map(function (v) {
      return todayText(v.at) + ' ' + (v.kind === 'block' ? '配置版' : '提示词版') + '（' + esc(v.label || '') + '）';
    }).join(' · ') + ' ｜ 上一版都留着，可退回';
  }

  /* ── 顶部整条：只读提示 + AI 报错 + 汇总 + 建议 ── */
  function topHtml(ctx, ui) {
    ui = ui || {};
    var html = '';
    if (ctx.readOnly) html += '<div class="sx-ro">演示号只看不改：清单和建议都能看，采纳按钮不出现。</div>';
    if (ui.fail) html += '<div class="sx-err">AI 没判成：' + esc(ui.fail) + '。记录和硬指标都在，问题不大；点右上「AI 判一遍」再试。</div>';
    html += summaryHtml(ctx);
    html += suggestionsHtml(ctx);
    return html;
  }

  /* ── 评论块（表格里那一列） ── */
  function cmtHtml(ctx, r) {
    var cls = r.grade === '好' ? 'good' : r.grade === '可用' ? 'ok' : r.grade === '差' ? 'bad' : 'wait';
    var tags = '';
    if (r.obj === '错') tags += '<span class="sx-tg">对象错</span>';
    if (r.peerHit) tags += '<span class="sx-tg">同行招生</span>';
    if (r.fake) tags += '<span class="sx-tg">假记录</span>';
    if (r.dup) tags += '<span class="sx-tg soft">重复</span>';
    var vd = '';
    if (r.verdict) {
      vd = '<div class="vd">' + esc(r.verdict) + (r.fix ? '<span class="fx">｜照这个改：' + esc(r.fix) + '</span>' : '') + '</div>';
    } else if (r.grade === '待判') {
      vd = '<div class="vd" style="color:#9ca3af;">还没判——点上面「AI 判一遍」。</div>';
    }
    var done = !!(ctx.state.cards['inline:' + r.id] && ctx.state.cards['inline:' + r.id].state === 'adopted');
    var policyRow = r.grade === '差' && isPolicyFix(r.fix || r.verdict);
    var act = '';
    if (policyRow) {
      act = '<div class="ft"><span style="font-size:10.5px;color:#b45309;">这条是策略，不自动写</span>'
        + '<button type="button" class="adopt-sm" data-sxr-gocfg="1">去玩法配置改</button></div>';
    } else if (r.grade === '差' && !ctx.readOnly) {
      if (done) {
        act = '<div class="ft"><span style="font-size:10.5px;color:#0a8f4c;font-weight:700;">✅ 已采纳 · 下一趟生效</span></div>';
      } else {
        var words = splitWords(r.block);
        var label = words.length ? ('采纳：屏蔽「' + words.join('」「') + '」') : '采纳：写进这个号的规矩';
        act = '<div class="ft"><button type="button" class="adopt-sm" data-sxr-inline="' + esc(r.id) + '">' + esc(label) + '</button></div>';
      }
    }
    return '<div class="sx-cmt">' +
      '<div class="sx-cmt-h">' +
        '<span>' + esc(timeText(r.ts)) + '</span>' +
        '<span class="sx-pos' + (r.pos === '评论回复' ? ' reply' : '') + '">' + esc(r.pos) + '</span>' +
        '<span class="sx-badge ' + cls + '">' + esc(r.grade) + '</span>' + tags +
        (r.type ? '<span style="color:#c1c6cf;">· ' + esc(r.type) + '</span>' : '') +
      '</div>' +
      '<p class="peer"><b>对方：</b>' + esc(r.peer || '（备注本没记原话）') + '</p>' +
      '<p class="ours"><b>我们：</b>' + esc(r.ours || '（空，没发出去）') + '</p>' +
      vd + act +
    '</div>';
  }
  function cellHtml(ctx, rows) {
    if (!rows || !rows.length) return '<div class="sx-cmt-none">最近 3 天没发评论</div>';
    return rows.slice(0, ROW_MAX).map(function (r) { return cmtHtml(ctx, r); }).join('');
  }

  /* ── 采纳 / 退回 ── */
  function saveState(ctx) {
    if (ctx.readOnly) return Promise.resolve();
    try { return chrome.storage.local.set({ [STATE_KEY]: ctx.state }); } catch (_) { return Promise.resolve(); }
  }
  async function adoptCard(ctx, card) {
    var next = await readScanCfg();
    var undo = {};
    if (card.kind === 'block') {
      var cur = Array.isArray(next.blockWords) ? next.blockWords.slice() : [];
      var add = (card.words || []).filter(function (w) { return cur.indexOf(w) < 0; });
      next.blockWords = cur.concat(add);
      undo = { kind: 'block', add: add };
    } else {
      var prev = (next.pbExtra && typeof next.pbExtra === 'object' && !Array.isArray(next.pbExtra)) ? next.pbExtra : {};
      var line = String(card.line || '');
      var all = String(prev._all || '');
      var lines = all.split('\n').map(function (x) { return x.trim(); });
      if (lines.indexOf(line.trim()) < 0) prev._all = all ? all + '\n' + line : line;
      next.pbExtra = prev;
      undo = { kind: 'prompt', line: line };
    }
    await saveScanCfg(next);
    ctx.cfg = next;
    ctx.state.cards[card.id] = Object.assign({ state: 'adopted', at: Date.now() }, undo);
    ctx.state.versions.push({ id: card.id, at: Date.now(), kind: undo.kind, label: card.h });
    if (ctx.state.versions.length > 30) ctx.state.versions = ctx.state.versions.slice(-30);
    await saveState(ctx);
  }
  async function adoptInline(ctx, row) {
    var next = await readScanCfg();
    var words = splitWords(row.block);
    var undo;
    if (words.length) {
      var cur = Array.isArray(next.blockWords) ? next.blockWords.slice() : [];
      var add = words.filter(function (w) { return cur.indexOf(w) < 0; });
      next.blockWords = cur.concat(add);
      undo = { kind: 'block', add: add };
    } else {
      var prev = (next.pbExtra && typeof next.pbExtra === 'object' && !Array.isArray(next.pbExtra)) ? next.pbExtra : {};
      var line = '遇到类似情况照这个改：' + String(row.fix || row.verdict || '').trim();
      var all = String(prev._all || '');
      var lines = all.split('\n').map(function (x) { return x.trim(); });
      if (lines.indexOf(line) < 0) prev._all = all ? all + '\n' + line : line;
      next.pbExtra = prev;
      undo = { kind: 'prompt', line: line };
    }
    await saveScanCfg(next);
    ctx.cfg = next;
    var key = 'inline:' + row.id;
    ctx.state.cards[key] = Object.assign({ state: 'adopted', at: Date.now(), row: row.id }, undo);
    ctx.state.versions.push({ id: key, at: Date.now(), kind: undo.kind, label: '单条 · ' + (row.noteTitle || '') });
    if (ctx.state.versions.length > 30) ctx.state.versions = ctx.state.versions.slice(-30);
    await saveState(ctx);
    return undo;
  }
  async function doRevert(ctx, card) {
    var rec = ctx.state.cards[card.id];
    if (!rec) return;
    var next = await readScanCfg();
    if (rec.kind === 'block') {
      var add = Array.isArray(rec.add) ? rec.add : [];
      next.blockWords = (Array.isArray(next.blockWords) ? next.blockWords : []).filter(function (w) { return add.indexOf(w) < 0; });
    } else {
      var prev = (next.pbExtra && typeof next.pbExtra === 'object' && !Array.isArray(next.pbExtra)) ? next.pbExtra : {};
      var line = String(rec.line || '').trim();
      var lines = String(prev._all || '').split('\n').map(function (x) { return x.trim(); }).filter(function (x) { return x && x !== line; });
      if (lines.length) prev._all = lines.join('\n'); else delete prev._all;
      next.pbExtra = prev;
    }
    await saveScanCfg(next);
    ctx.cfg = next;
    delete ctx.state.cards[card.id];
    ctx.state.versions = ctx.state.versions.filter(function (v) { return v.id !== card.id; });
    await saveState(ctx);
  }

  /* ── 弹窗（采纳前先看原文） ── */
  function openAdopt(ctx, card, onChanged) {
    if (ctx.readOnly) return;
    var mask = document.createElement('div');
    mask.className = 'sxr-mask';
    mask.innerHTML = '<div class="sxr-modal">' +
      '<div class="sxr-h"><h3>采纳这条改法？</h3><button type="button" data-sxr="x">×</button></div>' +
      '<div class="sxr-b">' +
        '<div class="lb">改成什么</div><div><b>' + esc(card.to) + '</b></div>' +
        '<div class="lb">影响谁</div><div>' + esc(card.impact) + '</div>' +
        '<div class="lb">说明</div><div>' + esc(card.modal) + '</div>' +
        '<div class="lb">记账</div><div>采纳后保留上一版，最近 3 版随时能退回。</div>' +
      '</div>' +
      '<div class="sxr-f"><button type="button" class="sx-btn2" data-sxr="cancel">先不改</button><button type="button" class="sx-btn2 primary" data-sxr="ok">确认采纳</button></div>' +
    '</div>';
    document.body.appendChild(mask);
    function close() { try { mask.remove(); } catch (_) {} }
    mask.addEventListener('click', function (e) { if (e.target === mask) close(); });
    mask.querySelector('[data-sxr="x"]').addEventListener('click', close);
    mask.querySelector('[data-sxr="cancel"]').addEventListener('click', close);
    mask.querySelector('[data-sxr="ok"]').addEventListener('click', async function () {
      var okBtn = mask.querySelector('[data-sxr="ok"]');
      okBtn.disabled = true;
      okBtn.textContent = '正在存…';
      try {
        await adoptCard(ctx, card);
        close();
        toast(card.kind === 'block' ? '采纳了：屏蔽词写进扫描配置，下一趟搜索就跳过命中这些词的笔记' : '采纳了：写进这个号的获客提示词，本机下一趟生效；客户机下次领配置带上');
        if (onChanged) await onChanged();
      } catch (e) {
        okBtn.disabled = false;
        okBtn.textContent = '确认采纳';
        toast('没存上：' + ((e && e.message) || e) + '，再点一次');
      }
    });
  }

  function bindTop(el, ctx, onChanged) {
    if (!el) return;
    el.querySelectorAll('[data-sxr-gocfg]').forEach(function (b) {
      b.addEventListener('click', function (ev) { ev.preventDefault(); gotoPlayCfg(); });
    });
    var cards = buildCards(ctx.rows3, ctx.flags, ctx.cfg, ctx.state);
    function cardOf(id) { return cards.filter(function (x) { return x.id === id; })[0]; }
    el.querySelectorAll('[data-sxr="adopt"]').forEach(function (b) {
      b.addEventListener('click', function () {
        var card = cardOf(b.getAttribute('data-id'));
        if (card) openAdopt(ctx, card, onChanged);
      });
    });
    el.querySelectorAll('[data-sxr="later"],[data-sxr="mute"]').forEach(function (b) {
      b.addEventListener('click', async function () {
        var id = b.getAttribute('data-id');
        var act = b.getAttribute('data-sxr');
        ctx.state.cards[id] = { state: act, until: Date.now() + 7 * DAY, at: Date.now() };
        await saveState(ctx);
        toast(act === 'later' ? '先不改：这条放着，7 天后可以再提' : '这周别再提：同一件事冷却 7 天');
        if (onChanged) await onChanged();
      });
    });
    el.querySelectorAll('[data-sxr="keep"]').forEach(function (b) {
      b.addEventListener('click', function () { toast('就这样，记一版账'); });
    });
    el.querySelectorAll('[data-sxr="revert"]').forEach(function (b) {
      b.addEventListener('click', async function () {
        var card = cardOf(b.getAttribute('data-id'));
        if (!card) return;
        try {
          await doRevert(ctx, card);
          toast('退回了上一版：下一趟按旧的跑');
          if (onChanged) await onChanged();
        } catch (e) {
          toast('没退成：' + ((e && e.message) || e) + '，再点一次');
        }
      });
    });
  }

  function bindCell(el, ctx, onChanged) {
    if (!el) return;
    el.querySelectorAll('[data-sxr-gocfg]').forEach(function (b) {
      b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); gotoPlayCfg(); });
    });
    el.querySelectorAll('[data-sxr-inline]').forEach(function (btn) {
      btn.addEventListener('click', async function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (btn.disabled) return;
        var id = btn.getAttribute('data-sxr-inline');
        var row = null;
        for (var i = 0; i < ctx.rows3.length; i++) { if (ctx.rows3[i].id === id) { row = ctx.rows3[i]; break; } }
        if (!row) return;
        btn.disabled = true;
        try {
          await adoptInline(ctx, row);
          toast('采纳了：下一趟按新的说');
          if (onChanged) await onChanged();
        } catch (e) {
          btn.disabled = false;
          toast('没存上：' + ((e && e.message) || e) + '，再点一次');
        }
      });
    });
  }

  /* ── 样式（只作用在笔记池这一页） ── */
  function injectStyle() {
    if (document.getElementById('sxr-style')) return;
    var st = document.createElement('style');
    st.id = 'sxr-style';
    st.textContent = [
      '#sxReviewTop .sx-sum{display:flex;align-items:center;gap:14px;flex-wrap:wrap;background:linear-gradient(180deg,#fff 0%,#fff8f9 100%);border:1px solid #f6d5dc;border-radius:12px;padding:9px 12px;margin-bottom:8px;}',
      '#sxReviewTop .sx-sum .big{font-size:12.5px;color:#374151;}',
      '#sxReviewTop .sx-sum .big b{font-size:17px;color:#a3122c;font-variant-numeric:tabular-nums;margin:0 2px;}',
      '#sxReviewTop .sx-sum .g{color:#0a8f4c;font-weight:700;}',
      '#sxReviewTop .sx-sum .o{color:#b9761a;font-weight:700;}',
      '#sxReviewTop .sx-sum .r{color:#dc2626;font-weight:700;}',
      '#sxReviewTop .sx-sum .w{color:#9ca3af;font-weight:700;}',
      '#sxReviewTop .sx-sum .sub2{font-size:11.5px;color:#6b7280;}',
      '#sxReviewTop .sx-sum .sub2 b{color:#dc2626;}',
      '#sxReviewTop .sx-sum .sp{flex:1;}',
      '#sxReviewTop .sx-chips{display:flex;gap:6px;flex-wrap:wrap;}',
      '#sxReviewTop .sx-chip{font-size:11px;border-radius:20px;padding:2px 9px;background:#f6f8fa;border:1px solid #eceef0;color:#6b7280;}',
      '#sxReviewTop .sx-chip.bad{background:#fef2f2;border-color:#fad4d4;color:#b91c1c;}',
      '#sxReviewTop .sx-chip.warn{background:#fdf3e3;border-color:#f6e0bd;color:#b45309;}',
      '#sxReviewTop .sx-sugg{border:1px solid #eceef0;border-radius:12px;padding:10px 12px;margin-bottom:10px;background:#fff;}',
      '#sxReviewTop .sx-sugg-h{display:flex;align-items:baseline;gap:8px;font-size:12.5px;font-weight:800;margin-bottom:8px;}',
      '#sxReviewTop .sx-sugg-h span{font-size:11px;font-weight:400;color:#9ca3af;}',
      '#sxReviewTop .sx-sugg-list{display:grid;grid-template-columns:1fr 1fr;gap:8px;}',
      '#sxReviewTop .sx-sc{border:1px solid #eceef0;border-left:3px solid #d81e3f;border-radius:9px;padding:8px 10px;background:#fffdfd;}',
      '#sxReviewTop .sx-sc.done{border-left-color:#0a8f4c;background:#fbfffd;}',
      '#sxReviewTop .sx-sc-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;font-weight:800;}',
      '#sxReviewTop .sx-sc-sev{font-size:10px;border-radius:20px;padding:1px 7px;background:#fef2f2;color:#b91c1c;font-weight:600;}',
      '#sxReviewTop .sx-sc-sev.mid{background:#fdf3e3;color:#b45309;}',
      '#sxReviewTop .sx-okline{font-size:11px;color:#0a8f4c;font-weight:700;}',
      '#sxReviewTop .sx-sc-now{font-size:11.5px;color:#6b7280;margin:3px 0;}',
      '#sxReviewTop .sx-sc-to{font-size:11.5px;color:#374151;background:#f8fafc;border-radius:6px;padding:4px 7px;margin:4px 0;}',
      '#sxReviewTop .sx-sc-to b{color:#a3122c;}',
      '#sxReviewTop .sx-sc-foot{display:flex;align-items:center;gap:8px;font-size:10.5px;color:#9ca3af;}',
      '#sxReviewTop .sx-sc-foot .sp{flex:1;}',
      '#sxReviewTop .sx-ro{border:1px solid #d8e3fb;background:#eaf0fd;color:#2f5597;border-radius:9px;padding:7px 10px;font-size:11.5px;margin-bottom:9px;}',
      '#sxReviewTop .sx-err{background:#fdecec;border:1px solid #f3cccc;color:#9c2b2b;border-radius:9px;padding:7px 10px;font-size:11.5px;margin-bottom:9px;}',
      '#sxReviewTop .sx-btn2,#sxReviewFoot .sx-btn2,.sxr-modal .sx-btn2{border:1px solid #e6e8ee;background:#fff;color:#374151;font:inherit;font-size:11px;padding:3px 9px;border-radius:8px;cursor:pointer;}',
      '#sxReviewTop .sx-btn2:hover,.sxr-modal .sx-btn2:hover{border-color:#f6d5dc;color:#a3122c;}',
      '#sxReviewTop .sx-btn2.primary,.sxr-modal .sx-btn2.primary{background:#d81e3f;border-color:#d81e3f;color:#fff;font-weight:700;}',
      '#sxReviewTop .sx-btn2.primary:hover,.sxr-modal .sx-btn2.primary:hover{background:#c01435;color:#fff;}',
      '#sxReviewTop .sx-btn2:disabled{opacity:.55;cursor:default;}',
      '.sx-cmt{border:1px solid #f0f2f5;border-radius:9px;padding:6px 8px;background:#fcfcfd;}',
      '.sx-cmt+.sx-cmt{margin-top:6px;}',
      '.sx-cmt-h{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:10.5px;color:#9ca3af;}',
      '.sx-cmt .sx-pos{font-size:10px;border-radius:20px;padding:1px 7px;background:#f2f4f7;color:#4b5563;}',
      '.sx-cmt .sx-pos.reply{background:#eef2ff;color:#3730a3;}',
      '.sx-cmt .sx-badge{font-size:10px;border-radius:20px;padding:1px 8px;font-weight:700;}',
      '.sx-cmt .sx-badge.good{background:#e9fcf2;color:#0a8f4c;}',
      '.sx-cmt .sx-badge.ok{background:#eff6ff;color:#2563eb;}',
      '.sx-cmt .sx-badge.bad{background:#fef2f2;color:#dc2626;}',
      '.sx-cmt .sx-badge.wait{background:#f3f4f6;color:#6b7280;}',
      '.sx-cmt .sx-tg{font-size:9.5px;border-radius:4px;padding:0 5px;background:#fef2f2;color:#b91c1c;}',
      '.sx-cmt .sx-tg.soft{background:#fdf3e3;color:#b45309;}',
      '.sx-cmt p{margin:3px 0 0;font-size:11.5px;line-height:1.6;}',
      '.sx-cmt .peer{color:#6b7280;}',
      '.sx-cmt .peer b,.sx-cmt .ours b{font-weight:600;color:#9ca3af;}',
      '.sx-cmt .ours{color:#1f2937;word-break:break-word;}',
      '.sx-cmt .vd{font-size:11px;color:#4b5563;margin-top:3px;line-height:1.6;}',
      '.sx-cmt .vd .fx{color:#a3122c;}',
      '.sx-cmt .ft{display:flex;gap:8px;align-items:center;margin-top:5px;}',
      '.sx-cmt .adopt-sm{border:1px solid #f6d5dc;background:#fff;color:#a3122c;font:inherit;font-size:10.5px;padding:2px 8px;border-radius:20px;cursor:pointer;}',
      '.sx-cmt .adopt-sm:hover{background:#fdecef;}',
      '.sx-cmt .adopt-sm:disabled{border-color:#eceef0;color:#9ca3af;background:#f8fafc;cursor:default;}',
      '.sx-cmt-none{font-size:11px;color:#c1c6cf;padding:2px 0;}',
      '#sxReviewFoot{margin-top:9px;font-size:11px;color:#9ca3af;line-height:1.8;}',
      '#sxReviewFoot b{color:#6b7280;}',
      '.sxr-mask{position:fixed;inset:0;background:rgba(28,32,40,.32);display:flex;align-items:center;justify-content:center;padding:18px;z-index:1200;}',
      '.sxr-modal{background:#fff;border-radius:14px;width:min(560px,100%);max-height:86vh;overflow:auto;box-shadow:0 18px 50px rgba(20,24,34,.22);font-size:12.5px;color:#1f2937;}',
      '.sxr-h{padding:13px 16px 9px;border-bottom:1px solid #e6e8ee;display:flex;align-items:center;gap:8px;}',
      '.sxr-h h3{margin:0;font-size:14px;}',
      '.sxr-h button{margin-left:auto;border:0;background:none;font-size:18px;color:#9ca3af;cursor:pointer;line-height:1;}',
      '.sxr-b{padding:12px 16px;line-height:1.8;}',
      '.sxr-b .lb{font-size:10.5px;color:#9ca3af;margin:9px 0 2px;}',
      '.sxr-f{padding:10px 16px 13px;display:flex;gap:7px;justify-content:flex-end;border-top:1px solid #e6e8ee;}',
      '.sxr-f .sx-btn2{padding:6px 12px;}',
      '@media (max-width:900px){#sxReviewTop .sx-sugg-list{grid-template-columns:1fr;}}',
    ].join('\n');
    document.head.appendChild(st);
  }

  window.AcquireReview = {
    load: load,
    rowsOfNote: rowsOfNote,
    outsideGroups: outsideGroups,
    outsideRows: outsideRows,
    pending: pending,
    summaryHtml: summaryHtml,
    topHtml: topHtml,
    versionsHtml: versionsHtml,
    cellHtml: cellHtml,
    bindTop: bindTop,
    bindCell: bindCell,
    grade: grade,
    injectStyle: injectStyle,
  };
})();
