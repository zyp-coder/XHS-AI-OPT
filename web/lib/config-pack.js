/* 🧩 按人设配一轮（2026-11-19）
   新号不该继承上一家的模板：评论场景表 / 知识库角色词 / 写稿禁忌 / 获客关键词。
   按这个号的人设、卖点、知识库出四项候选，看过了点「采用」才写进这个号。
   只生成稿，不发：配完以后，发笔记、发评论还是你自己点发布。
   两项入口：账号规划·问卷里的按钮、获客规划页头上的按钮；问卷同步成功也会自动跑一轮。 */
(function (root) {
  'use strict';

  var STORE = 'ai_config_pack';
  var AUTO = 'ai_config_pack_auto';
  var ITEMS = [
    { id: 'cards', name: '评论场景表', desc: '顾客会在评论区问什么、每种情况怎么说' },
    { id: 'roles', name: '知识库角色词', desc: '评论区会出现哪几类人、各自认什么词' },
    { id: 'taboo', name: '写稿禁忌', desc: '这个行业不能说的话' },
    { id: 'keywords', name: '获客关键词', desc: '还没词或词少的玩法，各补一批' },
  ];
  var PB_LABEL = { top: 'TOP搜索', pain: '咨询帖', latest: '本地泛搜索', local: '同城本业', cross: '同城异业' };

  var _pack = null;
  var _busy = {};
  var _autoRun = false;

  function $(id) { return document.getElementById(id); }
  function toast(msg, kind) { try { if (typeof root.toast === 'function') root.toast(msg, kind); } catch (_) {} }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function itemDef(id) {
    for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) return ITEMS[i];
    return { id: id, name: id, desc: '' };
  }

  /* ── 存 ── */
  function blankPack(acc) { return { v: 1, acc: acc || '', at: 0, items: {}, backups: {} }; }
  async function loadPack() {
    try {
      var d = await chrome.storage.local.get(STORE);
      var p = d && d[STORE];
      if (p && p.items && typeof p.items === 'object') return p;
    } catch (_) {}
    return blankPack('');
  }
  async function savePack() {
    if (!_pack) return;
    _pack.at = Date.now();
    try { await chrome.storage.local.set({ [STORE]: _pack }); } catch (_) {}
  }
  async function getCfg() {
    try {
      if (typeof root.readConfigPlain === 'function') return await root.readConfigPlain();
    } catch (_) {}
    var d = await chrome.storage.local.get('config');
    var cfg = (d && d.config) || {};
    return (typeof root.DataPrivacy !== 'undefined') ? root.DataPrivacy.unlockConfig(cfg) : cfg;
  }
  async function saveCfg(cfg) {
    if (typeof root._diagSaveCfg === 'function') return await root._diagSaveCfg(cfg);
    var v = (typeof root.DataPrivacy !== 'undefined') ? await root.DataPrivacy.lockConfig(cfg) : cfg;
    await chrome.storage.local.set({ config: v });
  }
  async function accId() {
    try {
      var g = await root.XhsGate.check(false);
      return String((g && g.me && g.me.id) || '');
    } catch (_) { return ''; }
  }
  function personaText(cfg) {
    return String((cfg && cfg.persona && cfg.persona.text) || '').trim();
  }

  /* ── 出候选（一次一项） ── */
  function mark(what, st) {
    _pack.items[what] = st;
    savePack();
  }
  async function genOne(what) {
    if (_busy[what]) return false;
    _busy[what] = true;
    var st = { status: 'loading', data: null, error: '', at: Date.now() };
    mark(what, st);
    paint();
    try {
      var data = { what: what };
      if (what === 'keywords') {
        var pick = await pickPlaybooks();
        if (!pick.list.length) {
          mark(what, { status: 'skip', data: { keywords: [] }, note: pick.why, at: Date.now() });
          await savePack();
          return true;
        }
        data.playbooks = pick.list;
      }
      var r = await chrome.runtime.sendMessage({ action: 'configPackGen', data: data });
      if (!r || r.ok === false) throw new Error((r && r.error) || 'AI 没回来，再试一次');
      if (_pack.items[what] !== st) return false;
      mark(what, { status: 'ready', data: r, error: '', at: Date.now() });
      await savePack();
      return true;
    } catch (e) {
      if (_pack.items[what] !== st) return false;
      mark(what, { status: 'error', data: null, error: String((e && e.message) || e), at: Date.now() });
      await savePack();
      toast(itemDef(what).name + '没配成：' + String((e && e.message) || e), 'error');
      return false;
    } finally {
      _busy[what] = false;
      paint();
    }
  }
  /* 哪些玩法该补词：界面上露出来的、词少于 4 个的；同城三类没填城市先跳过 */
  async function pickPlaybooks() {
    var cfg = await getCfg();
    var city = String((cfg.myCity && cfg.myCity.city) || '').trim();
    var sc = null;
    try {
      var r = await chrome.runtime.sendMessage({ action: 'drainGetScanCfg' });
      if (r && r.ok !== false) sc = r.cfg || null;
    } catch (_) {}
    var visible = (root.DRAIN_PB_WORD_VISIBLE && root.DRAIN_PB_WORD_VISIBLE.length)
      ? Array.prototype.slice.call(root.DRAIN_PB_WORD_VISIBLE) : ['top', 'latest', 'local', 'cross'];
    var cityNeed = { latest: 1, local: 1, cross: 1 };
    var words = (sc && sc.keywords) || [];
    var list = [], cityMiss = 0, full = 0;
    visible.forEach(function (pb) {
      var n = 0;
      words.forEach(function (e) { if (e && e.on !== false && e.types && e.types[pb]) n++; });
      if (n >= 4) { full++; return; }
      if (cityNeed[pb] && !city) { cityMiss++; return; }
      list.push(pb);
    });
    var why = '';
    if (!list.length) {
      if (cityMiss) why = '同城三类玩法要先填城市（账号规划 → 基础配置），填完再配这一项' + (full ? '；TOP 已经有词了' : '');
      else if (full) why = '每个玩法都已有 4 个以上的词，这次不用补';
      else why = '暂时没有要补词的玩法';
    }
    return { list: list.slice(0, 4), why: why };
  }

  /* ── 采用（只动这个号） ── */
  async function ensureCards() {
    if (root.DrainCards) return;
    await new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = 'lib/comment-cards.js';
      s.onload = function () { res(true); };
      s.onerror = function () { rej(new Error('场景表组件没加载，刷新页面再试')); };
      document.head.appendChild(s);
    });
    if (!root.DrainCards) throw new Error('场景表组件没加载，刷新页面再试');
  }
  function backup(what, val) {
    _pack.backups = _pack.backups || {};
    _pack.backups[what] = { at: Date.now(), value: val };
  }
  async function applyCards(data) {
    await ensureCards();
    var list = (data && data.cards) || [];
    if (!list.length) throw new Error('没有可用的场景卡');
    var cur = await root.DrainCards.getCards();
    var dnames = (root.DrainCards.DEFAULT_CARDS || []).map(function (c) { return c.name; });
    var isTpl = cur.length > 0 && cur.every(function (c) {
      return !c.revised && dnames.indexOf(c.name) >= 0;
    });
    var have = {};
    (cur || []).forEach(function (c) { have[String(c.name || '').slice(0, 8)] = 1; });
    var add = list.filter(function (c) { return !have[String(c.name || '').slice(0, 8)]; });
    backup('cards', cur);
    if (isTpl) await root.DrainCards.saveCards(list.slice());
    else if (add.length) await root.DrainCards.saveCards(cur.concat(add));
    else return '这些场景原来就有，没重复加';
    return isTpl ? ('替掉旧模板，换成 ' + list.length + ' 张') : ('在后面加了 ' + add.length + ' 张，原来的没动');
  }
  async function applyRoles(data) {
    var roles = (data && data.roles) || {};
    var names = Object.keys(roles);
    if (!names.length) throw new Error('没有可用的角色词');
    var cfg = await getCfg();
    backup('roles', cfg.roleKeywords || {});
    cfg.roleKeywords = Object.assign({}, roles);
    await saveCfg(cfg);
    return '换成 ' + names.length + ' 类角色词';
  }
  async function applyTaboo(data) {
    var taboos = (data && data.taboos) || [];
    if (!taboos.length) throw new Error('没有可用的禁忌');
    var cfg = await getCfg();
    cfg.product = cfg.product || {};
    var old = Array.isArray(cfg.product.tabooList) ? cfg.product.tabooList.slice() : null;
    backup('taboo', old);
    var next;
    if (!old || !old.length || isBuiltinTaboo(old)) next = taboos.slice();
    else {
      next = old.slice();
      taboos.forEach(function (t) { if (next.indexOf(t) < 0) next.push(t); });
    }
    cfg.product.tabooList = next.slice(0, 20);
    await saveCfg(cfg);
    return (!old || !old.length || isBuiltinTaboo(old)) ? ('换成 ' + cfg.product.tabooList.length + ' 条') : '加进清单，现在 ' + cfg.product.tabooList.length + ' 条';
  }
  /* 手里这份还是不是内置默认（内置默认才整份替掉；自己写过的往后加） */
  function isBuiltinTaboo(list) {
    var m = root.DIAG_TABOO_BY_IND;
    if (!m) return false;
    return Object.keys(m).some(function (k) {
      var d = m[k] || [];
      return d.length === list.length && d.every(function (x, i) { return x === list[i]; });
    });
  }
  async function applyKeywords(data) {
    var blocks = (data && data.keywords) || [];
    var r = await chrome.runtime.sendMessage({ action: 'drainGetScanCfg' });
    if (!r || r.ok === false || !r.cfg) throw new Error((r && r.error) || '读不到词池');
    var cfg = r.cfg;
    var have = {};
    (cfg.keywords || []).forEach(function (e) { if (e && e.k) have[e.k] = 1; });
    var max = 1000;
    try { if (typeof root.drainPoolMax === 'function') max = await root.drainPoolMax(); } catch (_) {}
    var added = 0, skipped = 0;
    blocks.forEach(function (b) {
      (b.words || []).forEach(function (w) {
        w = String(w || '').trim();
        if (!w) return;
        if (have[w] || (cfg.keywords || []).length >= max) { skipped++; return; }
        var e = { k: w, on: true, src: 'ai', batch: '默认', days: null, types: {} };
        e.types[b.playbook] = true;
        cfg.keywords.push(e);
        have[w] = 1;
        added++;
      });
    });
    if (!added) return skipped ? '词都已经有了，没重复加' : '这次没拿到新词';
    var s = await chrome.runtime.sendMessage({ action: 'drainSaveScanCfg', cfg: cfg });
    if (!s || s.ok === false) throw new Error((s && s.error) || '词池没存上');
    return '加了 ' + added + ' 个词' + (skipped ? '（' + skipped + ' 个已有／超上限，没加）' : '');
  }
  async function applyOne(what) {
    if (_busy['apply-' + what]) return false;
    var st = _pack.items[what];
    if (!st || (st.status !== 'ready' && st.status !== 'applied')) return false;
    _busy['apply-' + what] = true;
    paint();
    try {
      var msg = '';
      if (what === 'cards') msg = await applyCards(st.data);
      else if (what === 'roles') msg = await applyRoles(st.data);
      else if (what === 'taboo') msg = await applyTaboo(st.data);
      else if (what === 'keywords') msg = await applyKeywords(st.data);
      st.status = 'applied';
      st.appliedAt = Date.now();
      st.result = msg;
      await savePack();
      refreshViews();
      toast('✅ ' + itemDef(what).name + '：' + msg);
      return true;
    } catch (e) {
      toast(itemDef(what).name + '没存上：' + String((e && e.message) || e), 'error');
      return false;
    } finally {
      _busy['apply-' + what] = false;
      paint();
    }
  }

  /* ── 界面 ── */
  function ensureModal() {
    if ($('cpMask')) return;
    var d = document.createElement('div');
    d.className = 'modal-mask';
    d.id = 'cpMask';
    d.innerHTML =
      '<style>' +
      '.cp-sub{font-size:12px;color:#6b7280;line-height:1.75;margin:0 0 10px;}' +
      '.cp-note{font-size:12px;color:var(--c-brand-text);background:var(--c-brand-soft);border:1px solid var(--c-brand-line);border-radius:8px;padding:7px 10px;margin:0 0 10px;line-height:1.7;}' +
      '.cp-row{border:1px solid #eceef0;border-radius:10px;padding:9px 11px;margin:0 0 8px;background:#fff;}' +
      '.cp-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}' +
      '.cp-h b{font-size:13px;color:#1f2937;}' +
      '.cp-st{font-size:11.5px;color:#6b7280;}' +
      '.cp-st.load{color:#2563eb;}' +
      '.cp-st.ok{color:#0a8f4c;font-weight:600;}' +
      '.cp-st.err{color:#c62828;}' +
      '.cp-ops{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap;}' +
      '.cp-ops button{font:inherit;font-size:11.5px;padding:3px 10px;border-radius:7px;border:1px solid #dfe5ea;background:#fff;color:#374151;cursor:pointer;}' +
      '.cp-ops button.primary{border-color:var(--c-brand);background:var(--c-brand);color:#fff;font-weight:600;}' +
      '.cp-ops button:disabled{opacity:.45;cursor:default;}' +
      '.cp-body{font-size:11.5px;color:#4b5563;line-height:1.75;margin-top:5px;max-height:110px;overflow:auto;white-space:normal;}' +
      '.cp-body .b{font-weight:700;color:#1f2937;}' +
      '.cp-ft{display:flex;gap:8px;justify-content:flex-end;align-items:center;margin-top:12px;flex-wrap:wrap;}' +
      '.cp-ft .more{font-size:11.5px;color:#9ca3af;margin-right:auto;}' +
      '</style>' +
      '<div class="modal-box" style="max-width:620px;">' +
      '<h3>🧩 按人设配一轮</h3>' +
      '<div class="cp-sub" id="cpSub">按这个号的人设、卖点、知识库出四项候选。看过了点「采用」才写进这个号；不点就什么都不改。<br>配好以后，发笔记、发评论还是你自己点发布。</div>' +
      '<div class="cp-note" id="cpNote" style="display:none;"></div>' +
      '<div id="cpRows"></div>' +
      '<div class="cp-ft">' +
      '<button type="button" id="cpRegen" class="btn btn-outline" style="margin:0;">🔄 重新生成</button>' +
      '<span style="flex:1;"></span>' +
      '<button type="button" id="cpClose" class="btn btn-outline" style="margin:0;">关闭</button>' +
      '<button type="button" id="cpAll" class="btn btn-primary" style="margin:0;">✅ 全部采用</button>' +
      '</div></div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (ev) {
      if (ev.target === d) closeModal();
    });
    $('cpClose').onclick = closeModal;
    $('cpAll').onclick = function () { applyAll(); };
    $('cpRegen').onclick = function () { regenAll(); };
    $('cpRows').addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-cp]') : null;
      if (!b) return;
      var what = b.getAttribute('data-what');
      if (b.getAttribute('data-cp') === 'retry') genOne(what);
      else if (b.getAttribute('data-cp') === 'apply') applyOne(what);
    });
  }
  function closeModal() { var m = $('cpMask'); if (m) m.classList.remove('open'); }

  function statusLine(st) {
    if (!st) return { cls: '', text: '还没配' };
    if (st.status === 'loading') return { cls: ' load', text: 'AI 正在出…' };
    if (st.status === 'error') return { cls: ' err', text: '没配成' };
    if (st.status === 'skip') return { cls: '', text: '这次不用补' };
    var d = st.data || {};
    var n = '';
    if (st.data && st.data.cards) n = (st.data.cards || []).length + ' 张';
    else if (st.data && st.data.roles) n = Object.keys(st.data.roles || {}).length + ' 类';
    else if (st.data && st.data.taboos) n = (st.data.taboos || []).length + ' 条';
    else if (st.data && st.data.keywords) {
      var t = 0;
      (st.data.keywords || []).forEach(function (b) { t += (b.words || []).length; });
      n = t + ' 个词';
    }
    if (st.status === 'applied') return { cls: ' ok', text: '已采用 · ' + (st.result || n) };
    return { cls: ' ok', text: '出好了 · ' + n };
  }
  function previewHtml(what, st) {
    if (!st) return '还没配。点右下「🔄 重新生成」。';
    if (st.status === 'loading') return '正在按人设想…';
    if (st.status === 'error') return esc(st.error || '没配成');
    if (st.status === 'skip') return esc(st.note || '这个号不用补');
    var d = st.data || {};
    if (what === 'cards') {
      return (d.cards || []).map(function (c) { return '<span class="b">' + esc(c.name) + '</span>'; }).join('、');
    }
    if (what === 'roles') {
      var rs = d.roles || {};
      return Object.keys(rs).map(function (n) {
        return '<span class="b">' + esc(n) + '</span>：' + esc((rs[n] || []).join(' / '));
      }).join('<br>');
    }
    if (what === 'taboo') return (d.taboos || []).map(function (t) { return '· ' + esc(t); }).join('<br>');
    if (what === 'keywords') {
      return (d.keywords || []).map(function (b) {
        var nm = '<span class="b">' + esc(PB_LABEL[b.playbook] || b.playbook) + '</span>：';
        if (b.error) return nm + esc(b.error);
        return nm + esc((b.words || []).join(' / '));
      }).join('<br>');
    }
    return '';
  }
  function paint() {
    var box = $('cpRows');
    if (!box || !_pack) return;
    box.innerHTML = ITEMS.map(function (it) {
      var st = _pack.items[it.id];
      var sl = statusLine(st);
      var canApply = !!(st && st.status === 'ready');
      var canRetry = !_busy[it.id];
      var ops = '';
      if (st && (st.status === 'error' || st.status === 'skip' || st.status === 'applied')) {
        ops += '<button type="button" data-cp="retry" data-what="' + it.id + '"' + (canRetry ? '' : ' disabled') + '>重新生成</button>';
      }
      if (st && st.status === 'ready') {
        ops += '<button type="button" class="primary" data-cp="apply" data-what="' + it.id + '"' + (_busy['apply-' + it.id] ? ' disabled' : '') + '>' + (_busy['apply-' + it.id] ? '正在写…' : '采用') + '</button>';
      }
      return '<div class="cp-row">' +
        '<div class="cp-h"><b>' + it.name + '</b><span class="cp-st' + sl.cls + '">' + esc(sl.text) + '</span>' +
        '<span class="cp-ops">' + ops + '</span></div>' +
        '<div class="cp-body">' + previewHtml(it.id, st) + '</div>' +
        '</div>';
    }).join('');
    var anyReady = ITEMS.some(function (it) {
      var st = _pack.items[it.id];
      return st && st.status === 'ready';
    });
    var allDone = ITEMS.every(function (it) {
      var st = _pack.items[it.id];
      return st && (st.status === 'applied' || st.status === 'skip');
    });
    var all = $('cpAll');
    if (all) {
      all.disabled = !anyReady;
      all.textContent = allDone ? '✅ 全部采用（已完成）' : '✅ 全部采用';
    }
    var reg = $('cpRegen');
    if (reg) reg.disabled = ITEMS.some(function (it) { return _busy[it.id]; });
  }

  /* ── 一轮：生成 / 重来 / 全部采用 ── */
  async function genAll() {
    for (var i = 0; i < ITEMS.length; i++) {
      var it = ITEMS[i];
      var st = _pack.items[it.id];
      if (st && st.status === 'applied') continue;
      await genOne(it.id);
    }
  }
  async function regenAll() {
    if (ITEMS.some(function (it) { return _busy[it.id]; })) return;
    for (var i = 0; i < ITEMS.length; i++) {
      var it = ITEMS[i];
      delete _pack.items[it.id];
    }
    await savePack();
    paint();
    await genAll();
  }
  async function applyAll() {
    for (var i = 0; i < ITEMS.length; i++) {
      var it = ITEMS[i];
      var st = _pack.items[it.id];
      if (st && st.status === 'ready') await applyOne(it.id);
    }
  }
  function refreshViews() {
    try {
      var nav = document.getElementById('diagSubTabs');
      var act = nav && nav.querySelector('.active[data-go]');
      var diagBody = document.getElementById('diagBody');
      if (act && diagBody && diagBody.getClientRects().length && typeof root.diagGo === 'function') {
        root.diagGo(Number(act.getAttribute('data-go')), true);
      }
    } catch (_) {}
    try {
      var dpc = document.getElementById('drainPlanContent');
      if (dpc && dpc.getClientRects().length && typeof root.renderDrainPlan === 'function') root.renderDrainPlan(dpc);
    } catch (_) {}
  }

  /* ── 对外：手动开 / 问卷后自动跑一轮 ── */
  function setNote(text) {
    var n = $('cpNote');
    if (!n) return;
    n.style.display = text ? '' : 'none';
    n.textContent = text || '';
  }
  async function open(opts) {
    opts = opts || {};
    ensureModal();
    var acc = await accId();
    var fresh = await loadPack();
    if (fresh.acc && acc && fresh.acc !== acc) fresh = blankPack(acc);
    if (!fresh.acc) fresh.acc = acc;
    _pack = fresh;
    paint();
    $('cpMask').classList.add('open');
    var cfg = await getCfg();
    if (!personaText(cfg)) {
      setNote('人设还是空的：先到「账号规划 → 问卷」答完并保存，人设有了再来配。');
      return;
    }
    setNote(opts.auto ? '刚按问卷生成的人设配的，扫一眼；点「全部采用」就写进这个号。' : '');
    var hasAny = ITEMS.some(function (it) { return _pack.items[it.id]; });
    if (!hasAny) await genAll();
    else paint();
  }
  async function auto() {
    if (_autoRun) return;
    var cfg = await getCfg();
    if (!personaText(cfg)) return;
    var acc = await accId();
    var done = null;
    try { var d = await chrome.storage.local.get(AUTO); done = d && d[AUTO]; } catch (_) {}
    if (done && ((acc && done.acc === acc) || (!acc && done.at))) return;
    _autoRun = true;
    try {
      await open({ auto: true });
      var ok = ITEMS.some(function (it) {
        var st = _pack.items[it.id];
        return st && (st.status === 'ready' || st.status === 'applied' || st.status === 'skip');
      });
      if (ok) {
        try { await chrome.storage.local.set({ [AUTO]: { acc: acc, at: Date.now() } }); } catch (_) {}
      }
    } finally {
      _autoRun = false;
    }
  }

  try {
    root.ConfigPack = { open: open, auto: auto, genOne: genOne, STORE: STORE };
  } catch (_) {}
})(typeof self !== 'undefined' ? self : this);
