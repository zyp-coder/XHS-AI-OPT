/**
 * auto-water.js — 笔记搜索 + 已灌水状态检查
 * 运行在 background service worker 上下文
 * 职责：关键词搜索笔记、标记已灌水状态
 * 注意：自动灌水/AI筛选/调度功能已移除（功能策略调整）；
 *       旧「会员密钥」卡密层已删除，灌水功能统一由版本开关（edition.js autoWater）管控
 */

/* ─── 状态常量（简化版：仅保留搜索和错误） ─── */
const PHASE = {
  IDLE: 'IDLE',
  SEARCHING: 'SEARCHING',
  ERROR: 'ERROR',
};

/* ─── 核心引擎（仅搜索 + 状态检查） ─── */
const AutoWater = {

  /* 获取当前状态 */
  async getStatus() {
    const state = await Storage.getAutoWaterState();
    const config = await Storage.getAutoWaterConfig();
    const todayCount = await Storage.getAutoWaterDailyCount();
    return {
      ...state,
      todayCount,
      dailyMax: config.schedule?.dailyMax || 20,
      perRound: Number(config.schedule?.perRound) || 0,   // 0=不限（真源＝note_trend_config.maxPerRound）
      keywords: config.keywords || [],
    };
  },

  /* ── 搜索笔记：一次只搜“当前目标词”，默认按该词「到点该跑的类型」逐个搜：
     最新 1 搜 + TOP（每个勾选排序各 1 搜）+ 本地 1 搜 + 求助（每个求助词各 1 搜）
     不批量遍历所有关键词（避免反复刷新小红书页）
     opts.kw       队列点单：就搜这个词（不用列表指针，也不顺延到别的词）
     opts.scenario 前台手点了某一类（获客页的类型按钮）→ 只搜这一类、立刻搜、不顺延到别的词
     opts.force    忽略“到点”判断 ─── */
  async searchNotes(opts) {
    const o = opts || {};
    const only = o.scenario ? String(o.scenario) : '';
    // ★ 盯的账号（👤）：o.profile = 博主主页链接 → 直接开他的主页扒最近的笔记，
    //   不搜词、不看词池、不碰列表指针（词池空也照样跑）
    const acctUrl = String(o.profile || '').trim();
    const config = await Storage.getAutoWaterConfig();
    console.log('[一键灌水] searchNotes - 读取到配置:', JSON.stringify(config));
    let all = (config.keywords || []).filter(Boolean);
    if (acctUrl) all = [String(o.label || '').trim() || acctUrl];
    if (all.length === 0) {
      return { ok: false, error: '请先在左上方输入框填写搜索关键词，再按回车/点搜索' };
    }
    // 当前目标词 = 列表指针 kwIdx（0 起），越界回 0
    let start = parseInt(config.schedule && config.schedule.kwIdx, 10);
    if (!Number.isFinite(start) || start < 0 || start >= all.length) start = 0;
    // ★ 队列跑的是「词 × 类型」这一项：词直接来自队列项，必须精确命中，不能顺延
    if (o.kw && !acctUrl) {
      const want = String(o.kw).trim();
      const at = all.indexOf(want);
      if (at < 0) return { ok: false, error: '「' + want + '」不在启用词里（可能被停用/移除了）：去「🎯 获客 → 任务配置 → 📚 关键词池」重新勾上' };
      start = at;
    }

    // ★ 一个关键词 → N 个搜索动作（类型 × 筛选）：与截流「扫描一轮」共用同一套派生规则
    //   只有"到点该搜"的类型才进清单（节奏在「任务配置 → 📚 关键词池」表头整列设）；
    //   本词一个动作都没到点 → 顺延到下一个词；全都没到点 → 直接提示，不白刷小红书页
    let scanCfg = null;
    try { scanCfg = await drainGetScanCfg(); } catch (e) {
      console.warn('[一键灌水] 读取扫描来源失败，回退只搜评论最多:', (e && e.message) || e);
    }
    let idx = -1, plan = [];
    const skipped = [];
    if (acctUrl) {
      // 盯的账号：一个主页 = 一个动作（kind=profile → 开他的主页，不搜词）
      idx = 0;
      plan = [{ kind: 'profile', k: acctUrl, term: acctUrl, sort: '', scenario: drainScenarioId(o.scenario || 'highv') }];
    } else if (scanCfg && only) {
      // 前台手点：只认这一个类型，也不顺延（她点的就是这个词这类）
      let p = [];
      try { p = drainKeywordPasses(all[start], scanCfg, 0, { only, force: true, passId: o.passId }); } catch (_) { p = []; }
      if (!p.length) {
        const meta = (typeof DRAIN_TYPE_META !== 'undefined') ? DRAIN_TYPE_META.find(m => m.scenario === only) : null;
        if (meta && meta.needCity && !String(scanCfg.city || '').trim()) {
          return { ok: false, error: '「' + all[start] + '」要搜「' + (drainPassLabel({ scenario: only }) || only) + '」，但还没设城市：同城玩法（本地泛搜索 / 同城本业 / 同城异业）搜的是「账号规划 → 基础配置」里的同城城市，去那里抓一下主页或手填。' };
        }
        return { ok: false, error: '「' + all[start] + '」没勾「' + (drainPassLabel({ scenario: only }) || only) + '」这一类：到「任务配置 → 📚 关键词池」把这个词这一列的格勾上，或换一个词。' };
      }
      idx = start; plan = p;
    } else if (scanCfg && o.kw) {
      // 队列点单：word×筛选拆行后，opts.passId 精确指定「第几次搜索」；没给类型时跑这个词到点的类型，一个都没到点也不换词
      let p = [];
      try { p = drainKeywordPasses(all[start], scanCfg, 0, { force: !!o.force, passId: o.passId }); } catch (_) { p = []; }
      if (!p.length) {
        return { ok: false, error: '「' + all[start] + '」的搜索动作还没到点：到「任务配置 → 📚 关键词池」表头把这列的节奏改成「每轮跑」，或等「隔N小时」到点再来。' };
      }
      idx = start; plan = p;
    } else if (scanCfg) {
      // ★ 只认词标签上的这一个词：这个词都没到点就提示去改，不偷偷顺延到别的词
      let p = [];
      try { p = drainKeywordPasses(all[start], scanCfg); } catch (_) { p = []; }
      if (p.length) { idx = start; plan = p; }
      else skipped.push(all[start]);
    }
    if (idx < 0) {
      if (scanCfg) {
        return {
          ok: false,
          error: '「' + skipped.join('、') + '」的搜索动作都还没到点：到「任务配置 → 📚 关键词池」表头把这列的节奏改成「每轮跑」，或等「隔N小时」到点再来；也可以直接在词标签上选类型手点一个词，立刻搜这一类。',
        };
      }
      idx = start;
      plan = [{ scenario: 'latest', term: all[idx], sort: 'comments' }];
    }
    /* ★ 一轮＝一类（2026-10-23 确认单）：到点清单按类切开，这一趟只跑第一类；
       后面几类交给服务器排着，到点再一类一类往下派。TOP 的 3 搜 / 求助的 4 搜留在同一类里连着跑。 */
    const _groups = [];
    for (const ps of plan) {
      const sc = ps.scenario || 'latest';
      let g = _groups.find(x => x.scenario === sc);
      if (!g) { g = { scenario: sc, passes: [] }; _groups.push(g); }
      g.passes.push(ps);
    }
    let _pick = 0, latestNotDue = false;
    if (!only && !acctUrl) {
      const li = _groups.findIndex(g => g.scenario === 'latest');
      if (li >= 0) _pick = li;
      else { _pick = 0; latestNotDue = true; }
    }
    const _chosen = _groups[_pick] || { scenario: 'latest', passes: plan };
    const roundPlan = _chosen.passes;
    const _scName = (s) => {
      try { return (typeof drainScenarioDef === 'function') ? drainScenarioDef(s).label : s; } catch (_) { return s; }
    };
    // 手点某类 / 盯的账号 → 就这一轮，不排队；正常搜索 → 后面的类排给服务器
    const chainRemain = (only || acctUrl) ? [] : _groups.slice(_pick + 1).map(g => g.scenario);
    const keyword = all[idx];
    if (skipped.length) console.log('[一键灌水] 跳过未到点的词: ' + skipped.join('、') + ' → 改搜 "' + keyword + '"');
    // 指针推进到实际要搜的词，下次点搜索从这里接着走（盯的账号不占词池指针）
    if (!acctUrl && idx !== start) {
      try {
        const raw = await chrome.storage.local.get('auto_water_config');
        const aw = raw['auto_water_config'] || {};
        aw.schedule = aw.schedule || {};
        aw.schedule.kwIdx = idx;
        await chrome.storage.local.set({ auto_water_config: aw });
      } catch (_) {}
    }

    // ★ 新一轮搜索作废旧任务：旧任务卡在 sendMessage 时再点搜索，不会双任务互踩 state
    this._searchGen = (this._searchGen || 0) + 1;

    const searchState = {
      searching: true,
      keywords: [keyword],            // 只搜这一个词
      currentKeywordIdx: 0,
      currentKeyword: keyword,
      plan: roundPlan,                // 这一轮＝这一类；TOP 的 3 搜 / 求助的 4 搜在同一轮里连着跑
      planIdx: 0,
      planTotal: roundPlan.length,
      typeStats: {},                  // { latest: { found: 12 }, top: {...} } 供前台逐类显示
      foundNotes: [],
      totalKeywords: 1,
      completedKeywords: 0,
      kwIdx: acctUrl ? null : idx,    // 该词在完整列表中的位置（盯的账号不占词池指针 → null）
      kwTotal: acctUrl ? null : all.length,   // 完整列表长度（用于 UI 显示第几个/共几个）
      acct: !!acctUrl,                // 这一趟是"进某人主页扒笔记"（不是搜词）
      scenario: _chosen.scenario,
      round: _chosen.scenario,        // 这一轮的类
      roundName: _scName(_chosen.scenario),
      chainRemain,                    // 这个词后面还没跑的类（交给服务器排期）
      chainRemainNames: chainRemain.map(_scName),
      latestNotDue,                   // 最新关着/没到点，先跑了第一个到点的类
      searchStartedAt: Date.now(),    // popup 超时兜底用
    };
    await Storage.setAutoWaterState({
      phase: 'IDLE',
      searchState,
      searchResults: null,
      logs: [],
      error: null,
    });
    console.log('[一键灌水] 开始' + (acctUrl ? '盯主页' : '搜索当前词') + ': "' + keyword + '"（列表第 ' + (idx + 1) + '/' + all.length + '），这一轮 ' + _scName(_chosen.scenario) + '：' + roundPlan.map(p => drainPassLabel(p)).join(' / ') +
      (latestNotDue ? '（最新没到点，先跑这一轮）' : '') +
      (chainRemain.length ? '；后面还有: ' + chainRemain.map(_scName).join(' / ') : ''));
    this._doSearchNotes().catch(err => {
      console.error('[一键灌水] searchNotes 异常:', err);
      /* 2026-11-22：这类异常原先只写本机控制台，日志里一个字没有，执行器还会傻等满额 */
      try { this._pubLog('🔴 搜索这一步出异常：' + ((err && err.message) || String(err)) + '（这一项先不算跑过）'); } catch (_) {}
      this._syncError(err).catch(() => {});
    });
    return {
      ok: true, keyword: keyword, kwIdx: idx, kwTotal: all.length, acct: !!acctUrl,
      planTotal: roundPlan.length, plan: roundPlan.map(p => drainPassLabel(p)),
      round: _chosen.scenario, roundName: _scName(_chosen.scenario),
      remain: chainRemain, remainNames: chainRemain.map(_scName),
      latestNotDue,
    };
  },

  /* 取消搜索 */
  async cancelSearch() {
    const state = await Storage.getAutoWaterState();
    if (state.searchState) {
      state.searchState.searching = false;
      await Storage.setAutoWaterState(state);
    }
    return { ok: true };
  },

  /* ─── 当前页点不到时的兜底：回到「这一行搜的那个词」的搜索页，按 noteId 再点一次 ───
     绝不拿笔记标题去搜：标题一搜，页面就被带出这个词，后面的笔记全对不上（2026-11-03 实锤）。
     ★ 找不到就跳过，不再往下滚一屏去追：滚动会把列表换成另一屏，追到的也不是原来那一篇（2026-11-05）。
     返回 { ok, via, noteId } 或 { ok:false, skipped:true, error } */
  async _openBySearch(tab, item) {
    const title = String((item && item.title) || '').trim();
    const noteId = String((item && item.noteId) || '').trim();
    if (!noteId) return { ok: false, skipped: true, error: '这篇没有笔记 ID，当前页又点不到——跳过' };
    const term = await this._currentSearchTerm();
    if (!term) return { ok: false, skipped: true, error: '这一行不是搜词（主页/追涨），当前页点不到——跳过' };

    let cur = '';
    try { cur = (await chrome.tabs.get(tab.id)).url || ''; } catch (_) {}
    let sameTerm = false;
    try { sameTerm = /\/search_result/.test(cur) && decodeURIComponent(cur).includes('keyword=' + term); } catch (_) {}
    if (!sameTerm) {
      console.log('[一键灌水] 当前页不是「' + term + '」的搜索结果，拉回来再点:', title);
      try {
        await chrome.tabs.update(tab.id, { url: DRAIN_SEARCH_URL(term) });
        await this._waitForTabLoad(tab.id, 20000);
        await this._sleep(1200);
      } catch (e) {
        return { ok: false, error: '回到「' + term + '」的搜索页失败: ' + (e && e.message ? e.message : e) };
      }
      /* 整页刷新会把页面里那份脚本冲掉：补装再核词，别对着空页面点 */
      try {
        if (!(await this._tabAlive(tab.id))) {
          await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
          await this._sleep(800);
        }
      } catch (_) {}
      let landed = false;
      const until = Date.now() + 10000;
      while (Date.now() < until) {
        try {
          const st = await this._send(tab.id, { action: 'getSearchState' }, 3000);
          if (st && st.searching && String(st.keyword || '') === term) { landed = true; break; }
        } catch (_) {}
        await this._sleep(600);
      }
      if (!landed) return { ok: false, skipped: true, error: '没能回到「' + term + '」的搜索结果页（页面没换过来），跳过' };
    }

    let r = null;
    try { r = await this._send(tab.id, { action: 'clickNoteLink', title, noteId }, 15000); } catch (_) {}
    if (!(r && r.clicked) && noteId) {
      /* 刚加载的搜索页也是虚拟列表：这一篇可能在屏幕外，滚下去按 noteId 找，找到再点 */
      let sv = null;
      try { sv = await this._send(tab.id, { action: 'findNoteByScroll', noteId, maxScreens: 8 }, 20000); } catch (_) {}
      if (sv && sv.found) {
        try { r = await this._send(tab.id, { action: 'clickNoteLink', title, noteId }, 15000); } catch (_) {}
      }
    }
    if (r && r.clicked) return { ok: true, via: 'term:' + (r.method || '?'), noteId };
    return { ok: false, skipped: true, error: '滚了 8 屏也没在「' + term + '」的搜索结果里找到这一篇，跳过' };
  },

  /* 这一行正在搜的词（老账多筛选的取最后那一搜）；主页/追涨返回空 */
  async _currentSearchTerm() {
    try {
      const state = await Storage.getAutoWaterState();
      const ss = (state && state.searchState) || {};
      const plan = ss.plan || [];
      const p = plan[ss.planIdx] || plan[plan.length - 1] || null;
      if (!p || p.kind === 'profile') return '';
      const term = String(p.term || ss.currentKeyword || '').trim();
      return /^https?:/i.test(term) ? '' : term;
    } catch (_) {
      return '';
    }
  },

  /* ── 单篇打开笔记（模拟用户点击笔记链接，触发 SPA 路由跳转） ─── */
  async openNote(note) {
    // ★ 允许只有标题没 ID 的笔记（截流列表里的旧笔记常有标题没 ID）：走搜索通路即可打开
    if (!note || (!note.noteId && !note.title)) {
      return { ok: false, error: '笔记信息不完整（既没有 ID 也没有标题）', stage: 'params' };
    }

    const item = {
      noteId: note.noteId || '',
      url: note.url || (note.noteId ? `https://www.xiaohongshu.com/explore/${note.noteId}` : ''),
      title: note.title || '',
      author: note.author || '',
    };

    await handleDrainTrackNote(note);
    console.log('[一键灌水] openNote:', item.title);
    const tab = await this._getXhsTab();
    if (!tab) {
      return { ok: false, error: '未找到小红书标签页', stage: 'tab' };
    }

    // ★★ 关键：先把小红书标签页切到前台并聚焦窗口。
    //   小红书评论区是懒加载（靠元素进入可视区触发）；标签页留在后台时浏览器会节流，
    //   评论区根本不渲染/不加载 → 抓不到评论。这正是“手动进没事、列表打开抓不到”的坑。
    //   激活后等一小会儿让页面从节流态恢复、开始渲染。
    // ★ 切前台前先记住“用户原来在哪个窗口/标签”，等评论加载完后由 popup 切回去（见 refreshData）。
    try {
      const prev = await chrome.windows.getLastFocused({ populate: true });
      const act = (prev.tabs || []).find(t => t.active);
      await chrome.storage.local.set({
        _focus_restore: { windowId: prev.id, tabId: act ? act.id : null, ts: Date.now() },
      });
    } catch (e) {
      console.warn('[一键灌水] 记录原窗口失败:', e);
    }
    try {
      await chrome.tabs.update(tab.id, { active: true });
      if (tab.windowId !== undefined) {
        await chrome.windows.update(tab.windowId, { focused: true });
      }
      await this._sleep(300);
    } catch (e) {
      console.warn('[一键灌水] 激活标签页失败（继续尝试）:', e);
    }

    // ★ 扩展刚重载过时，页面里那份 content.js 会失联：消息发得出去、永远等不到回话，
    //   于是每开一篇都白等十几秒。点之前先探一下，没回话就补装一份再往下走。
    const alive = await this._tabAlive(tab.id);
    if (!alive) {
      console.log('[一键灌水] 小红书页面的脚本没回话 → 补装 content.js 后再点');
      try {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
        await this._sleep(800);
      } catch (e) {
        console.warn('[一键灌水] 补装 content.js 失败:', e && e.message ? e.message : e);
      }
    }

    // ★ 点开后轮询笔记详情页“就绪”（有评论区/回复框）；未就绪则自愈重试（最多 2 次，总上限 20 秒）。
    //   搜索结果页刚加载完 SPA 路由可能未绑定、列表还在虚拟滚动重排，编程点击常被吞掉，
    //   第二次点击时页面已稳定，成功率大增。retryFn 传哪个通路的“再开一次”。
    const _awaitReady = async (t0, retryFn) => {
      const buffer = await this._dwell('noteOpenBuffer', 300);
      await this._sleep(buffer);
      let ready = await this._waitNoteReady(tab.id, 4000);
      let retries = 0;
      while (!ready && retries < 2 && Date.now() - t0 < 20000) {
        retries++;
        console.log(`[一键灌水] 笔记未就绪（${Math.round((Date.now() - t0) / 100) / 10}s），第 ${retries} 次重试打开...`);
        if (retryFn) { try { await retryFn(); } catch (_) {} }
        await this._sleep(500);
        ready = await this._waitNoteReady(tab.id, 4000);
      }
      const waitedMs = Date.now() - t0;
      console.log('[一键灌水] 笔记就绪状态:', ready, '重试次数:', retries, '等待(ms):', waitedMs);
      return { ready, retries, waitedMs };
    };
    const _clickMsg = { action: 'clickNoteLink', title: item.title, noteId: item.noteId, rawLinkIndex: note.rawLinkIndex };

    try {
      // ①：当前搜索结果页里就有这张卡片 → 直接点（最快最准，保持原通路）
      // 生成 trusted click event，XHS 无法区分是真用户还是脚本
      if (item.noteId) {
        let resp = null;
        try { resp = await this._send(tab.id, _clickMsg, 15000); }
        catch (e) { console.warn('[一键灌水] 点击笔记链接失败（转搜索通路）:', e && e.message ? e.message : e); }
        if (resp && resp.clicked) {
          console.log('[一键灌水] 已点击笔记链接, method:', resp.method);
          const r = await _awaitReady(Date.now(), () => this._send(tab.id, _clickMsg, 15000));
          if (!(await this._openedIsNotes(tab.id, item.noteId))) {
            return { ok: false, skipped: true, error: '打开的是另一篇（清单里标题和笔记 ID 配错了），跳过不评', noteTitle: item.title, noteId: item.noteId };
          }
          return { ok: true, success: true, message: '已打开笔记', noteTitle: item.title, noteId: item.noteId, ready: r.ready, waitedMs: r.waitedMs, via: 'click' };
        }
        console.log('[一键灌水] 当前页没有这张卡片 → 回到本行搜索词再按笔记 ID 点开');
      }

      // ①.5：还在搜索结果页、只是这一篇在屏幕外（虚拟列表把卡片回收了）→ 按 noteId 滚下去找
      if (item.noteId) {
        let onList = false;
        try { onList = /\/search_result/.test((await chrome.tabs.get(tab.id)).url || ''); } catch (_) {}
        if (onList) {
          let sv = null;
          try { sv = await this._send(tab.id, { action: 'findNoteByScroll', noteId: item.noteId, maxScreens: 8 }, 20000); } catch (_) {}
          if (sv && sv.found) {
            console.log('[一键灌水] 滚了 ' + sv.screens + ' 屏找到卡片 → 再点一次:', item.title);
            let resp2 = null;
            try { resp2 = await this._send(tab.id, _clickMsg, 15000); } catch (_) {}
            if (resp2 && resp2.clicked) {
              const r = await _awaitReady(Date.now(), () => this._send(tab.id, _clickMsg, 15000));
              if (!(await this._openedIsNotes(tab.id, item.noteId))) {
                return { ok: false, skipped: true, error: '打开的是另一篇（清单里标题和笔记 ID 配错了），跳过不评', noteTitle: item.title, noteId: item.noteId };
              }
              return { ok: true, success: true, message: '已打开笔记（滚动找到）', noteTitle: item.title, noteId: item.noteId, ready: r.ready, waitedMs: r.waitedMs, via: 'scroll' };
            }
          }
        }
      }

      // ②：回到本行搜索词页按 noteId 点（列表里的旧笔记、只有标题没 ID 的笔记也走这里，不拿标题去搜）
      const t1 = Date.now();
      const alt = await this._openBySearch(tab, item);
      if (alt.ok) {
        console.log('[一键灌水] ✅ 回搜索词页打开成功（' + alt.via + '）:', item.title);
        const r = await _awaitReady(t1, () => this._send(tab.id, _clickMsg, 15000));
        if (!(await this._openedIsNotes(tab.id, alt.noteId || item.noteId))) {
          return { ok: false, skipped: true, error: '打开的是另一篇（清单里标题和笔记 ID 配错了），跳过不评', noteTitle: item.title, noteId: item.noteId };
        }
        return { ok: true, success: true, message: '已打开笔记（回本行搜索词）', noteTitle: item.title, noteId: alt.noteId || item.noteId, ready: r.ready, waitedMs: Date.now() - t1, via: 'search' };
      }
      return { ok: false, skipped: true, error: alt.error || '没能在搜索结果里匹配到这篇笔记', noteTitle: item.title, noteId: item.noteId };
    } catch (e) {
      // content script 不可用（常见于扩展重载后旧标签页脚本丢失）：重新注入 content.js 再试一次，
      // 而不是直接跳过——否则重载扩展后第一次点开任何笔记都会“页面脚本不可用”
      try {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
        await this._sleep(300);
        const t2 = Date.now();
        const alt = await this._openBySearch(tab, item);
        if (alt.ok) {
          const r = await _awaitReady(t2, () => this._send(tab.id, _clickMsg, 15000));
          if (!(await this._openedIsNotes(tab.id, alt.noteId || item.noteId))) {
            return { ok: false, skipped: true, error: '打开的是另一篇（清单里标题和笔记 ID 配错了），跳过不评', noteTitle: item.title, noteId: item.noteId };
          }
          console.log('[一键灌水] 重注入 content.js 后重试打开成功, 就绪:', r.ready, '重试次数:', r.retries);
          return { ok: true, success: true, message: '已打开笔记（回本行搜索词·重注入后）', noteTitle: item.title, noteId: alt.noteId || item.noteId, ready: r.ready, waitedMs: Date.now() - t2, via: 'search' };
        }
        return { ok: false, skipped: true, error: alt.error || '未能在搜索结果里匹配到这篇笔记，已跳过', noteTitle: item.title, noteId: item.noteId };
      } catch (e2) {
        // 重注入后仍不可用：跳过本篇
        console.log('[一键灌水] content script 不可用（重注入后仍失败）:', e2.message);
        return { ok: false, skipped: true, error: '页面脚本不可用，已跳过', noteTitle: item.title, noteId: item.noteId };
      }
    }
  },

  /* ─── 翻下一屏（方案A）：在当前搜索结果页再往下滚动一屏，重新提取“当前可见快照”，
   * 替换 searchResults / foundNotes（列表永远=当前可见项，绝不累积滚动后的离线卡片 → 根除“CTRL+F 找不到”脱节）。
   * 返回 { ok, hasMore, newNotes }；hasMore=false 表示已滚动到底。 */
  async advanceResults() {
    const tab = await this._getXhsTab();
    if (!tab) return { ok: false, error: '未找到小红书标签页' };
    if (!/\/search_result/.test(tab.url || '')) {
      return { ok: false, error: '当前不在搜索结果页，无法加载下一屏' };
    }
    let more = null;
    try { more = await this._send(tab.id, { action: 'scrollLoadMore' }, 15000); }
    catch (e) { return { ok: false, error: '滚动加载失败: ' + (e && e.message ? e.message : e) }; }
    const notes = (more && more.notes) || [];
    const hasMore = !!(more && more.hasMore);
    // 本屏与首屏同属一次关键词搜索 → 沿用当前搜索类型（最新笔记 / 搜索TOP）
    let curSc = 'latest';
    try { const st0 = await Storage.getAutoWaterState(); curSc = (st0.searchState && st0.searchState.scenario) || 'latest'; } catch (_) {}
    notes.forEach(n => { n.scenario = curSc; });
    await handleDrainTrackNotes({ notes });
    // 用当前可见快照整体替换列表（不跨屏累积），保证后续打开的一定在 DOM 里可定位
    try {
      const st = await Storage.getAutoWaterState();
      if (st.searchState) {
        st.searchState.foundNotes = notes;
        st.searchResults = notes;
        st.searchState.searching = false;
        await Storage.setAutoWaterState(st);
      }
    } catch (e) {
      console.warn('[一键灌水] advanceResults 更新状态失败:', e);
    }
    return { ok: true, hasMore, newNotes: notes.length };
  },

  /* ─── 从当前搜索结果里删掉一篇（工作台笔记列表的 🗑，2026-09-25 三十一改）───
   * 只动列表快照（searchResults / searchState.foundNotes）：笔记池（截流池）与灌水记录都不动，
   * 删了只是"这一趟搜索里不再排它"。执行器跑着的时候调用方会拦住（列表正被翻屏整体替换）。 */
  async removeSearchResult(data) {
    const noteId = String((data && data.noteId) || '');
    const url = String((data && data.url) || '').split('?')[0];
    if (!noteId && !url) return { ok: false, error: '缺 noteId / url' };
    const hit = (n) => !!n && (
      (noteId && String(n.noteId || '') === noteId) ||
      (url && String(n.url || '').split('?')[0] === url)
    );
    try {
      const st = await Storage.getAutoWaterState();
      const before = (st.searchResults || []).length;
      st.searchResults = (st.searchResults || []).filter(n => !hit(n));
      if (st.searchState && Array.isArray(st.searchState.foundNotes)) {
        st.searchState.foundNotes = st.searchState.foundNotes.filter(n => !hit(n));
      }
      await Storage.setAutoWaterState(st);
      return { ok: true, removed: Math.max(0, before - (st.searchResults || []).length) };
    } catch (e) {
      return { ok: false, error: (e && e.message) || String(e) };
    }
  },

  /* ─── 内部：按搜索动作清单逐个搜（当前关键词 × 派生类型/筛选） ───
   * ★ 防卡死三件套：
   *   1. 所有 tabs.sendMessage 走 _send 带超时（页面繁忙/content script 卡死不再无限等）
   *   2. 导航异常（标签页被关等）catch 后跳过本搜，不中断整轮
   *   3. try/finally 收尾：无论正常完成/中途异常/被新任务取代，当前任务若仍是“最新”就关闭 searching 并落 searchResults
   *      （否则 searching 永远 true，popup 永久显示“正在搜索”） */
  async _doSearchNotes() {
    const gen = this._searchGen || 0;
    try {
      let state = await Storage.getAutoWaterState();
      const plan = state.searchState?.plan || [];
      if (!plan.length) {
        /* 没计划就直接收闸：留着 searching=true 会让执行器白等满一整轮 */
        try { await this._syncError(new Error('这一轮没有可搜的动作（搜索计划是空的），下次再跑')); } catch (_) {}
        return;
      }
      const keyword = state.searchState.currentKeyword || '';

      // ★ 排序/类型由搜索动作清单自带（最新 / 点赞最多 / …）；搜索页不再勾「未看过」范围筛选
      //   （去重靠笔记池的冷却/复核，跟截流那条通路口径一致）
      const typeStats = {};   // 类型累计（最新/TOP/本地/求助各找到几篇）
      const passStats = [];   // 每一搜找到几篇（与 plan 下标对齐）
      let pageErr = 0, pageOk = 0;   // 页面打不开 / 拿到了搜索页（0 篇也算拿到了）

      for (let i = 0; i < plan.length; i++) {
        state = await Storage.getAutoWaterState();
        /* ★ 只有「最新一趟」才能动页面：旧一趟卡在 sendMessage/重试里醒来时，
           会把新一趟刚打开的页刷掉、把新一趟的列表点乱（2026-11-25 17:24 实锤：
           新一趟刚导航，旧一趟的「刷新回来」2 秒后把页冲了，新一趟一直等不到页面脚本）。 */
        if (gen !== this._searchGen) {
          console.log('[一键灌水] 这一趟已被新任务取代，收手（不动页面）');
          return;
        }
        if (!state.searchState?.searching) {
          console.log('[一键灌水] _doSearchNotes: 搜索已被取消');
          return;
        }

        const pass = plan[i];
        passStats[i] = 0;
        state.searchState.planIdx = i;
        state.searchState.scenario = pass.scenario;
        state.searchState.typeStats = typeStats;
        state.searchState.passStats = passStats;
        state.searchState.pageErrors = pageErr;
        state.searchState.pageOk = pageOk;
        await Storage.setAutoWaterState(state);
        console.log('[一键灌水] 搜索动作 ' + (i + 1) + '/' + plan.length + ': ' + drainPassLabel(pass) + ' → ' + pass.term);

        const tab = await this._getXhsTab();
        if (!tab) {
          console.error('[一键灌水] 未找到小红书标签页');
          pageErr++;
          continue;
        }
        /* ★ 页面在后台时，浏览器把 setTimeout 压到秒级/分钟级：筛选、排序那些等待
           会从几十秒拖成几分钟（2026-11-25 实锤：排序点了 8 分钟才回话）。
           搜索前把这一页顶到前台，让页面里的脚本按正常节奏跑。 */
        await this._frontXhsTab(tab);

        // ★ 盯的账号（kind=profile）：开他的个人主页；词（kind 缺省）才拼搜索 URL
        const isProfile = pass.kind === 'profile';
        const searchUrl = isProfile
          ? (String(pass.term).startsWith('http') ? String(pass.term) : 'https://www.xiaohongshu.com' + String(pass.term))
          : DRAIN_SEARCH_URL(pass.term);
        console.log('[一键灌水] [诊断] 导航URL:', searchUrl, '| 当前tab:', tab.url);
        /* 2026-11-05 换词校验：
           · 页面已经停在这一词上就不再重载（整页刷新会把页面脚本冲掉，也是在同一个词上白等）
           · 换词后一律核对页面 URL 里的词真是本行这个词；不对就跳过这一行，绝不拿上一页的旧列表往下跑 */
        const wantKw = isProfile ? '' : String(pass.term || '').trim();
        let alreadyThere = false;
        let sigBefore = '';
        if (wantKw) {
          try {
            const st0 = await this._send(tab.id, { action: 'getSearchState' }, 4000);
            alreadyThere = !!(st0 && st0.searching && String(st0.keyword || '') === wantKw);
            sigBefore = String((st0 && st0.sig) || '');
          } catch (_) {}
        }
        if (alreadyThere) {
          console.log('[一键灌水] 页面已经停在「' + wantKw + '」上，这次不重载');
        } else {
          if (gen !== this._searchGen) { console.log('[一键灌水] 已被新任务取代，不导航'); return; }
          await this._setStep('正在打开「' + wantKw + '」的搜索结果页');
          this._pubLog('🔎 「' + wantKw + '」：正在打开搜索结果页…');
          try {
            await chrome.tabs.update(tab.id, { url: searchUrl });
            await this._waitForTabLoad(tab.id, 15000);
          } catch (navErr) {
            // 标签页被关闭等导航异常：跳过本搜（外层 finally 保证状态收尾）
            console.error('[一键灌水] 导航到搜索页失败，跳过本搜:', navErr.message);
            pageErr++;
            continue;
          }
        }
        if (gen !== this._searchGen) { console.log('[一键灌水] 已被新任务取代，不再等这一页'); return; }
        /* 导航是一次真刷新，页面里那份 content.js 也跟着没了：先探活、补装，再核对词 */
        if (!(await this._tabAlive(tab.id))) {
          try {
            await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
            await this._sleep(800);
          } catch (ie) {
            console.warn('[一键灌水] 补装页面脚本失败:', (ie && ie.message) || ie);
            try { this._pubLog('🔴 页面脚本补装失败：' + ((ie && ie.message) || String(ie))); } catch (_) {}
          }
        }
        if (wantKw) {
          /* ★ 两道都要过：①网址/搜索框真是这个词；②页面上的笔记列表真的换了一批。
             只核网址不够——新词的结果还在加载时，页面会先挂着上一份列表，这时候抓到的就是旧名单
             （2026-11-05 实锤：搜「孩子上课不配合」，抓到的 28 篇全是「上体能课穿什么」的）。 */
          await this._setStep('正在核对页面是否换到「' + wantKw + '」');
          let landed = false;
          let listChanged = !!alreadyThere;
          /* 2026-11-22 实锤：页面地址明明已经是这个词，仍被判「换词没成功」却查不出原因。
             把页面最后回的话一起记下来：是脚本没回话，还是它报的词/页面不对。 */
          let lastProbe = null;
          let probeErr = '';
          const kwUntil = Date.now() + 28000;
          while (Date.now() < kwUntil && gen === this._searchGen) {
            let st1 = null;
            try { st1 = await this._send(tab.id, { action: 'getSearchState' }, 4000); } catch (e1) { probeErr = (e1 && e1.message) || String(e1); }
            if (st1) { lastProbe = st1; probeErr = ''; }
            if (st1 && st1.searching && String(st1.keyword || '') === wantKw) {
              landed = true;
              const sigNow = String(st1.sig || '');
              if (alreadyThere || (sigNow && sigNow !== sigBefore)) { listChanged = true; break; }
            }
            await this._sleep(700);
          }
          if (gen !== this._searchGen) { console.log('[一键灌水] 已被新任务取代，不再核对换词'); return; }
          if (!landed) {
            let where = '';
            try { const t2 = await chrome.tabs.get(tab.id); where = '；页面现在：' + String((t2 && t2.url) || '').slice(0, 140); } catch (_) {}
            const why = lastProbe
              ? '页面报的是词「' + String(lastProbe.keyword || '—') + '」' + (lastProbe.searching ? '、在搜索页' : '、不在搜索结果页')
              : ('页面脚本没回话' + (probeErr ? '：' + String(probeErr).slice(0, 60) : ''));
            const bad = '🔴 换词没成功（' + why + '）：「' + wantKw + '」这一行跳过（不拿旧列表充数）' + where;
            console.warn('[一键灌水] ' + bad);
            this._pubLog(bad);
            pageErr++;
            continue;
          }
          if (!listChanged) {
            const bad = '🔴 「' + wantKw + '」换词后页面还挂着上一份列表（始终没换），这一行跳过，不拿旧名单充数';
            console.warn('[一键灌水] ' + bad);
            this._pubLog(bad);
            pageErr++;
            continue;
          }
          this._pubLog('🔎 「' + wantKw + '」：页面已换到这个词（名单是新的一批）');
        }

        // ★ 同城玩法：先在「筛选」里点「同城」，再点排序；点不上这一行不假装跑过
        if (pass.region === 'same') {
          if (gen !== this._searchGen) return;
          await this._setStep('正在点「筛选 → 同城」');
          this._pubLog('🏙 「' + wantKw + '」：正在点「筛选 → 同城」…');
          const rr = await this._applyRegionWithRetry(tab.id, wantKw, false, gen);
          if (rr && rr.stale) return;
          if (rr && rr.geoBlocked) {
            /* 这一整趟就地停：每个词都卡同一道权限，接着跑只是把队列白烧一遍（欠账还在，放开权限后从这一行接着跑） */
            const bad = '🛑 「' + wantKw + '」× ' + (drainPassLabel(pass) || '同城') + '：' + (rr.reason || '浏览器没给小红书定位权限');
            console.warn('[一键灌水] ' + bad);
            this._pubLog(bad);
            this._pubLog('🛑 本地玩法这一趟停下来：定位权限没放开，后面的词也会卡在同一道闸上');
            pageErr++;
            break;
          }
          if (!rr || !rr.ok) {
            const bad = '🔴 「' + wantKw + '」× ' + (drainPassLabel(pass) || '同城') + '：同城筛选没点上（' + ((rr && rr.reason) || '页面没回话') + '），这一行先不算跑过，下一轮再试';
            console.warn('[一键灌水] ' + bad);
            this._pubLog(bad);
            pageErr++;
            continue;
          }
          this._pubLog('🏙 「' + wantKw + '」同城筛选已点上' + (rr.already ? '（面板里本来就勾着同城，没重筛）' : (rr.changed ? '，列表换了一批' : ''))
            + (rr.unseen === 'on' ? '，已勾「未看过」' : (rr.unseen === 'missing' ? '；页面上没找到「未看过」这一项' : (rr.unseen === 'unclear' ? '；「未看过」点了但看不出勾上没有' : ''))));
          await this._sleep(800);
        }

        // ★ 按本搜的排序筛一遍；点不上就标红并跳过这一行（不假装成功）
        //   主页没有排序筛选这回事，跳过（主页本来就按时间倒序）
        const sortKey = isProfile ? '' : (pass.sort || '');
        if (sortKey) {
          if (gen !== this._searchGen) return;
          const sortName = drainPassLabel(pass) || sortKey;
          await this._setStep('正在点排序「' + sortName + '」');
          this._pubLog('🔎 「' + wantKw + '」：正在点排序「' + sortName + '」…');
          /* 超时/端口断开先就地重试；页面进了后台缓存还会刷新补装再点一次（2026-11-15） */
          const sr = await this._applySortWithRetry(tab.id, sortKey, wantKw, false, gen);
          if (sr && sr.stale) return;
          if (!sr || !sr.ok) {
            /* ★ 排序没点上不再降级跑（2026-11-13 老板定）：玩法写的是「点赞最多」，
               按默认顺序收上来的不是这个玩法——白跑还占掉这一天的额度。这一行先不算跑过，下一轮重试。
               （2026-11-05 曾改成"照默认顺序收"，因为平台改版每次都点不上会被判死；现在先多试两次，
                 真点不上就明确报出来，不再假装跑过。） */
            const bad = '🔴 「' + wantKw + '」× ' + sortName + '：排序没点上（' + ((sr && sr.reason) || '页面没回话') + '），这一行先不算跑过，下一轮再试';
            console.warn('[一键灌水] ' + bad);
            this._pubLog(bad);
            pageErr++;
            continue;
          } else if (sr.changed) {
            this._pubLog('🔎 「' + wantKw + '」× ' + sortName + '：排序已点上，列表换了一批');
          } else {
            this._pubLog('⚠️ 「' + wantKw + '」× ' + sortName + '：排序点上了，但列表没变——照这一页往下跑');
          }
          await this._sleep(900);
        }

        /* 点完排序再核一次词：点歪把页面带走的话，这一行宁可不读 */
        if (wantKw) {
          if (gen !== this._searchGen) return;
          try {
            const st2 = await this._send(tab.id, { action: 'getSearchState' }, 4000);
            if (!(st2 && st2.searching && String(st2.keyword || '') === wantKw)) {
              const bad = '🔴 「' + wantKw + '」：点完排序页面跑偏了，这一行跳过';
              console.warn('[一键灌水] ' + bad);
              this._pubLog(bad);
            pageErr++;
              continue;
            }
          } catch (_) {}
        }

        // ★ 记「这个词 × 这个类型刚跑过」：词池里设成「隔几小时跑」的据此算下次到点时间
        //   盯的账号记在主页链接上（drainAccountState 按同一个键查）
        try { await drainMarkPassRan(pass.k || keyword, pass.scenario, Date.now(), '', pass.passId); } catch (me) {
          console.warn('[一键灌水] 记录搜索时间失败(忽略):', (me && me.message) || me);
        }

        let results;
        await this._setStep('正在读这一屏的笔记');
        this._pubLog('📥 「' + wantKw + '」：正在读这一屏的笔记…');
        if (gen !== this._searchGen) return;
        try {
          results = await this._send(tab.id, { action: 'extractSearchResults' }, 15000);
        } catch (e) {
          try {
            await chrome.scripting.executeScript({
              target: { tabId: tab.id },
              files: ['content.js'],
            });
            await this._sleep(1000);
            results = await this._send(tab.id, { action: 'extractSearchResults' }, 15000);
          } catch (e2) {
            console.error('[一键灌水] 提取搜索结果失败:', e2);
            pageErr++;
            continue;
          }
        }
        /* 抓到空页先别急着判「没有结果」：等卡片渲染，再不行就刷新补装重抓一次 */
        if (wantKw && (!results || !(results.notes || []).length)) {
          await this._waitListHasNotes(tab.id, 8000);
          try { results = await this._send(tab.id, { action: 'extractSearchResults' }, 15000); } catch (_) {}
          if (!results || !(results.notes || []).length) {
            if (gen !== this._searchGen) return;
            if (await this._recoverXhsTab(tab.id, wantKw, gen)) {
              if (gen !== this._searchGen) return;
              await this._waitListHasNotes(tab.id, 8000);
              /* 刷新回来只是补一刀：用单次快版，别在恢复路径上再把整套重试跑来一遍（会比机器人肯等的时间还长） */
              if (pass.region === 'same') await this._applyRegionWithRetry(tab.id, wantKw, true, gen);
              if (sortKey) await this._applySortWithRetry(tab.id, sortKey, wantKw, true, gen);
              try { results = await this._send(tab.id, { action: 'extractSearchResults' }, 15000); } catch (_) {}
            }
          }
        }
        /* 读这一屏可能等了一二十秒：这期间来了新任务，结果归新任务之前先收手，别把旧名单写进新一趟 */
        if (gen !== this._searchGen) { console.log('[一键灌水] 已被新任务取代，丢弃刚读到的结果'); return; }
        pageOk++;

        if (!results || !results.notes || results.notes.length === 0) {
          console.log('[一键灌水] 本搜无结果:', drainPassLabel(pass), '|', pass.term);
          state = await Storage.getAutoWaterState();
          if (state.searchState) {
            state.searchState.planIdx = i + 1;
            state.searchState.typeStats = typeStats;
            state.searchState.passStats = passStats;
            state.searchState.pageErrors = pageErr;
            state.searchState.pageOk = pageOk;
            /* ★ 最后一搜没结果也要当场关闸：别把 searching=false 留给 finally 的单次补写 */
            if (i + 1 >= plan.length) {
              state.searchState.searching = false;
              state.searchState.completedKeywords = (state.searchState.keywords || []).length;
              state.searchState.finishedAt = Date.now();
              state.searchResults = state.searchState.foundNotes;
            }
            await Storage.setAutoWaterState(state);
          }
          continue;
        }

        // ★ 方案A：初始只提取【当前可见首屏】，不再提前滚动累积。
        //   小红书搜索页是虚拟瀑布流，顶部卡片滚过后会被回收 → 累积的“离线卡片”打开时 CTRL+F 必找不到。
        //   更深的笔记改由冷启动机器人/AutoWater.advanceResults() 滚动加载下一屏时再逐屏替换进来（列表永远=可见）。

        passStats[i] = (results.notes || []).length;
        typeStats[pass.scenario] = { found: ((typeStats[pass.scenario] || {}).found || 0) + (results.notes || []).length };
        await handleDrainTrackNotes({ notes: (results.notes || []).map(n => Object.assign({ scenario: pass.scenario }, n)) });
        state = await Storage.getAutoWaterState();
        if (gen !== this._searchGen || !state.searchState) return;

        // 归一化标题作为去重键（定位笔记按标题 CTRL+F，同标题留多份没意义）
        //   标题为空/无标题时回退用 noteId，避免多篇空标题被误并成一篇。
        const _titleKey = function (n) {
          const t = (n.title || '').replace(/\s+/g, '').trim();
          return t && t !== '无标题' ? 't:' + t : 'id:' + (n.noteId || '');
        };

        let addedCount = 0;
        // 已入库标题集（同一关键词的各搜之间、跨关键词都按标题去重）
        const existingKeys = new Set(state.searchState.foundNotes.map(_titleKey));
        for (const note of (results.notes || [])) {
          const k = _titleKey(note);
          if (!existingKeys.has(k)) {
            state.searchState.foundNotes.push({
              noteId: note.noteId,
              url: note.url || 'https://www.xiaohongshu.com/explore/' + note.noteId,
              title: note.title || '无标题',
              author: note.author || '未知',
              likes: note.likes || '',
              stats: note.stats || [], // 卡片统计全量（点赞/收藏/评论，按 DOM 顺序，平台不拆分语义）
              keyword: keyword,
              scenario: pass.scenario,   // 本搜的类型（最新/TOP/本地/求助）
              searchIndex: note.searchIndex,
              rawLinkIndex: note.rawLinkIndex,
              linkHref: note.linkHref,
              watered: await Storage.isNoteWatered(note.noteId),
            });
            existingKeys.add(k);
            addedCount++;
          }
        }

        state.searchState.planIdx = i + 1;
        state.searchState.typeStats = typeStats;
        state.searchState.passStats = passStats;
        state.searchState.pageErrors = pageErr;
        state.searchState.pageOk = pageOk;
        state.searchState.scenario = pass.scenario;
        /* ★ 最后一搜的这一笔写入就把「跑完了」一起落定：原先把 searching=false 单独留给 finally，
           那一次读改写在扩展后台被打断时闸门就一直开着，执行器干等 15 分钟也不见停。 */
        if (i + 1 >= plan.length) {
          state.searchState.searching = false;
          state.searchState.completedKeywords = (state.searchState.keywords || []).length;
          state.searchState.finishedAt = Date.now();
          state.searchResults = state.searchState.foundNotes;
        }
        await Storage.setAutoWaterState(state);
        console.log('[一键灌水] 搜索动作 ' + (i + 1) + '/' + plan.length + ' 完成（' + drainPassLabel(pass) + '）: 新增 ' + addedCount + ' 篇, 累计 ' + state.searchState.foundNotes.length + ' 篇');
      }
    } finally {
      // ★ 收尾：只有自己仍是“最新任务”才关闭 searching + 落 searchResults（新任务的 state 不能被误清）
      try {
        const st = await Storage.getAutoWaterState();
        if (st.searchState && gen === this._searchGen) {
          st.searchState.searching = false;
          st.searchState.completedKeywords = (st.searchState.keywords || []).length;
          st.searchState.planIdx = (st.searchState.plan || []).length;
          st.searchState.pageErrors = pageErr;
          st.searchState.pageOk = pageOk;
          st.searchResults = st.searchState.foundNotes;
          await Storage.setAutoWaterState(st);
          console.log('[一键灌水] 搜索结束（收尾），共找到 ' + (st.searchResults?.length || 0) + ' 篇笔记');
        }
      } catch (finalErr) {
        console.error('[一键灌水] 搜索收尾失败:', finalErr);
      }
    }
  },

  /* ─── 工具方法 ─── */

  /* 带超时的 tabs.sendMessage：页面导航中/主线程繁忙/content script 卡死时不再无限等待。
     超时或接收端不存在 → reject，由调用方 catch 走跳过/重试分支 */
  /* 页面脚本还活着吗：3 秒内回一句话就算活。超时/断开都当“死了”，交给调用方补装 */
  async _tabAlive(tabId) {
    try {
      const r = await this._send(tabId, { action: 'countSearchNotes' }, 3000);
      return !!r;
    } catch (_) {
      return false;
    }
  },

  _send(tabId, msg, timeoutMs) {
    return new Promise(function (resolve, reject) {
      const timer = setTimeout(function () {
        reject(new Error('内容脚本响应超时（' + (msg && msg.action || '?') + '）'));
      }, timeoutMs || 10000);
      chrome.tabs.sendMessage(tabId, msg, function (resp) {
        clearTimeout(timer);
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else resolve(resp);
      });
    });
  },

  /* 页面脚本还连得上吗：这些错都是「这一页的脚本没了」，刷新补装就能接着干 */
  _isPortBroken(reason) {
    return /back\/forward cache|message channel is closed|Receiving end does not exist|Could not establish connection|内容脚本响应超时/.test(String(reason || ''));
  },

  /* 只是这一句回得慢（页面那头还在点），不是连接断了：别刷新，先等一下再问一次。
     2026-11-24：「内容脚本响应超时」是我们自己掐的时间，以前和真的端口断开混在
     _isPortBroken 里，结果每慢一次就把整页刷新掉——名单没了，还串到下一趟正在用的页面上。 */
  _isOnlySlow(reason) {
    const r = String(reason || '');
    return /内容脚本响应超时/.test(r) && !/Receiving end|Could not establish|forward cache|message channel/i.test(r);
  },

  /* 页面进了后台缓存 / 脚本端口断了：硬刷新一页、补装 content.js，再等关键词落地。
     返回 true 表示页面回到能干活的状态。 */
  async _recoverXhsTab(tabId, wantKw, gen) {
    /* ★ 旧一趟醒来时绝不能刷页：这一页可能已经是新一趟刚打开的（2026-11-25 实锤，
       新一趟刚导航 2 秒，旧一趟的「刷新回来」把页冲掉，新一趟一直等不到页面脚本）。 */
    if (gen !== undefined && gen !== this._searchGen) {
      console.warn('[一键灌水] 页面脚本断了，但这一趟已被新任务取代，不刷新（让新一趟自己修）');
      return false;
    }
    try { console.warn('[一键灌水] 页面脚本断了，刷新回来再干:', wantKw || ''); } catch (_) {}
    await this._setStep('页面脚本断了，正在刷新回来重试');
    this._pubLog('🔁 「' + (wantKw || '') + '」：页面脚本断了，正在刷新回来重试…');
    /* 2026-11-24 先认页再刷新：这一趟可能早收工了、页面已换成下一个词——刷新等于把别人
       正在用的页冲掉（当天 76 次自愈一多半是这么串台的）。页没了就直接收手，别闷头耗一分半。 */
    let _nowUrl = '';
    try { const _t = await chrome.tabs.get(tabId); _nowUrl = String((_t && _t.url) || ''); }
    catch (_) { this._pubLog('🔴 「' + (wantKw || '') + '」：那一页已经不在了，这一趟不刷新（下一趟重开新页再跑）'); return false; }
    if (wantKw) {
      let _onPage = '';
      try { _onPage = decodeURIComponent(new URL(_nowUrl).searchParams.get('keyword') || ''); } catch (_) {}
      if (_onPage && _onPage !== wantKw) {
        this._pubLog('🔴 「' + (wantKw || '') + '」：这一页已经换到「' + _onPage + '」了，不动它，这一行下一轮再试');
        return false;
      }
    }
    if (gen !== undefined && gen !== this._searchGen) return false;
    try { await chrome.tabs.reload(tabId); } catch (_) {}
    try { await this._waitForTabLoad(tabId, 20000); } catch (_) {}
    await this._sleep(800);
    if (gen !== undefined && gen !== this._searchGen) return false;
    if (!(await this._tabAlive(tabId))) {
      try { await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] }); }
      catch (ie) {
        /* 原先把错吞了，账上只剩一句 Could not establish connection，看不出是补装没装进去 */
        this._pubLog('🔴 「' + (wantKw || '') + '」：页面脚本补装失败（' + ((ie && ie.message) || String(ie)) + '），这一行下一轮再试');
        return false;
      }
      await this._sleep(800);
    }
    if (!wantKw) return true;
    const until = Date.now() + 15000;
    while (Date.now() < until) {
      if (gen !== undefined && gen !== this._searchGen) return false;
      try {
        const st = await this._send(tabId, { action: 'getSearchState' }, 3000);
        if (st && st.searching && String(st.keyword || '') === wantKw) return true;
      } catch (_) {}
      await this._sleep(600);
    }
    return false;
  },

  /* 等这一页真的把笔记卡片渲染出来（虚拟列表偶尔慢半拍，早了就抓到空页） */
  async _waitListHasNotes(tabId, ms) {
    const until = Date.now() + (ms || 8000);
    while (Date.now() < until) {
      try {
        const r = await this._send(tabId, { action: 'countSearchNotes' }, 3000);
        if (r && Number(r.count) > 0) return Number(r.count);
      } catch (_) {}
      await this._sleep(500);
    }
    return 0;
  },

  /* 点排序：先就地重试一次；还是不通就刷新页面补装脚本，再点一次。
     返回 { ok, reason, changed }；ok=false 时调用方按「这一行没跑成」处理。
     fast=true（刷新恢复后补点）只点一次，不再跑整套重试。 */
  async _applySortWithRetry(tabId, sortKey, wantKw, fast, gen) {
    const stale = () => gen !== undefined && gen !== this._searchGen;
    const once = async () => {
      if (stale()) return { ok: false, stale: true, reason: '这一趟已被新任务取代' };
      let sr = null;
      /* 2026-11-24 病根：页面那头点排序最坏要 21 秒（等筛选条 8s + 三轮点法 ~7s + 等列表换批 6s），
         原先只等 10 秒——页面还在正常点，宿主先判超时，接着刷新把刚换好的名单冲掉。
         当天日志：排序超时重试 5 次、最终没点上 5 次，全是被这 10 秒掐出来的假失败。
         2026-11-29 同一条病又犯（6 次「页面上没点到「评论最多」」）：后台页定时器被压慢，这条也跟着放宽到 32 秒。 */
      try { sr = await this._send(tabId, { action: 'applySearchFilter', sortKey }, 32000); }
      catch (fe) { sr = { ok: false, reason: (fe && fe.message) || String(fe) }; }
      return sr || { ok: false, reason: '页面没回话' };
    };
    let sr = await once();
    if (stale()) return { ok: false, stale: true, reason: '这一趟已被新任务取代' };
    if (!fast && !sr.ok) {
      this._pubLog('🔁 「' + (wantKw || '') + '」：排序第 2 次重试（上次：' + String(sr.reason || '页面没回话').slice(0, 40) + '）');
      await this._sleep(1200);
      try { const _tb = await chrome.tabs.get(tabId); if (_tb && _tb.id) await this._frontXhsTab(_tb); } catch (_) {}
      if (stale()) return { ok: false, stale: true, reason: '这一趟已被新任务取代' };
      if (!(await this._tabAlive(tabId))) {
        try { await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] }); } catch (_) {}
        await this._sleep(800);
      }
      sr = await once();
      if (stale()) return { ok: false, stale: true, reason: '这一趟已被新任务取代' };
    }
    if (sr.ok) return sr;
    /* 回话慢但页面还在（脚本答得上 countSearchNotes）→ 等这一屏画完再点一次，不刷新 */
    if (!fast && this._isOnlySlow(sr.reason)) {
      await this._waitListHasNotes(tabId, 6000);
      if (stale()) return { ok: false, stale: true, reason: '这一趟已被新任务取代' };
      if (await this._tabAlive(tabId)) return await once();
    }
    if (!fast && this._isPortBroken(sr.reason)) {
      const back = await this._recoverXhsTab(tabId, wantKw, gen);
      if (back) {
        await this._sleep(600);
        const again = await once();
        if (again.ok) {
          this._pubLog('🔁 页面脚本断了一次，已经刷新回来，排序补点上了');
          return again;
        }
        return again;
      }
      if (stale()) return { ok: false, stale: true, reason: '这一趟已被新任务取代' };
    }
    return sr;
  },

  /* 同城筛选：点「筛选」→ 同城，点不上就让这一行不算跑过（与排序同一规矩） */
  async _applyRegionWithRetry(tabId, wantKw, fast, gen) {
    const stale = () => gen !== undefined && gen !== this._searchGen;
    const once = async () => {
      if (stale()) return { ok: false, stale: true, reason: '这一趟已被新任务取代' };
      let rr = null;
      /* 页面侧最坏：开面板 1.5s + 点同城 ~3s + 等换批 4s + 「不限→同城」兜底 ~7s + 勾未看过 1s ≈ 16 秒；
         标签页在后台时老写法（定时器数拍子）要吃 2~3 倍，所以留到 45 秒
         （2026-11-29：公网 21 次「内容脚本响应超时（applySearchFilter）」全是 32 秒卡在边界上撞的）。
         同一趟里的等待已改成 MutationObserver 驱动，后台页也不再有被压慢的定时器。 */
      try { rr = await this._send(tabId, { action: 'applySearchFilter', region: 'same' }, 45000); }
      catch (fe) { rr = { ok: false, reason: (fe && fe.message) || String(fe) }; }
      return rr || { ok: false, reason: '页面没回话' };
    };
    let rr = await once();
    if (stale()) return { ok: false, stale: true, reason: '这一趟已被新任务取代' };
    if (rr && rr.geoBlocked) return rr;   // 没给定位权限：再重试也是白烧，交回上层当场说清楚
    if (!fast && !rr.ok) {
      this._pubLog('🔁 「' + (wantKw || '') + '」：同城筛选第 2 次重试（上次：' + String(rr.reason || '页面没回话').slice(0, 40) + '）');
      await this._sleep(1000);
      /* 上一趟没成，很可能就是它被丢在后台标签页里跑的：重试前先顶回前台（2026-11-25 实锤那条病） */
      try { const _tb = await chrome.tabs.get(tabId); if (_tb && _tb.id) await this._frontXhsTab(_tb); } catch (_) {}
      if (stale()) return { ok: false, stale: true, reason: '这一趟已被新任务取代' };
      if (!(await this._tabAlive(tabId))) {
        try { await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] }); } catch (_) {}
        await this._sleep(800);
      }
      rr = await once();
      if (stale()) return { ok: false, stale: true, reason: '这一趟已被新任务取代' };
    }
    if (!fast && !rr.ok && this._isOnlySlow(rr.reason) && (await this._tabAlive(tabId))) {
      if (stale()) return { ok: false, stale: true, reason: '这一趟已被新任务取代' };
      rr = await once();
    }
    if (!fast && !rr.ok && this._isPortBroken(rr.reason)) {
      const back = await this._recoverXhsTab(tabId, wantKw, gen);
      if (back) {
        await this._sleep(600);
        rr = await once();
      } else if (stale()) {
        return { ok: false, stale: true, reason: '这一趟已被新任务取代' };
      }
    }
    return rr;
  },

  /* 把灌水页顶到前台：页面看不见时，内容脚本里的 350ms/6s 等待会被浏览器压成
     几十秒甚至一分钟一次，筛选面板点开就像卡死（2026-11-25 实锤）。窗口最小化时顺手还原。 */
  async _frontXhsTab(tab) {
    if (!tab || !tab.id) return false;
    let already = false;
    try {
      const [act] = await chrome.tabs.query({ active: true, windowId: tab.windowId });
      already = !!(act && act.id === tab.id);
    } catch (_) {}
    try {
      if (!already) await chrome.tabs.update(tab.id, { active: true });
      if (tab.windowId !== undefined) {
        const w = await chrome.windows.get(tab.windowId);
        const patch = { focused: true };
        if (w && w.state === 'minimized') patch.state = 'normal';
        await chrome.windows.update(tab.windowId, patch);
      }
    } catch (e) {
      console.warn('[一键灌水] 顶前台失败（继续跑）:', (e && e.message) || e);
      return false;
    }
    if (!already) {
      try { this._pubLog('🪟 已把小红书页顶到前台（后台标签页会卡住筛选）'); } catch (_) {}
      await this._sleep(300);
    }
    return true;
  },

  async _getXhsTab() {
    // ★ 双引擎方案：优先用已绑定的「💧 灌水工作台」专属 tab，避免与客服 tab 抢同一个页面
    try {
      const t = await getEngineTab('water');
      if (t && t.id) { console.log('[一键灌水] 使用绑定的灌水工作台标签页:', t.id); return t; }
    } catch (_) {}
    const activeTabs = await chrome.tabs.query({ url: '*://www.xiaohongshu.com/*', active: true });
    if (activeTabs.length > 0) {
      console.log('[一键灌水] 使用当前活跃标签页:', activeTabs[0].id);
      return activeTabs[0];
    }
    const tabs = await chrome.tabs.query({ url: '*://www.xiaohongshu.com/*' });
    if (tabs.length > 0) {
      console.log('[一键灌水] 使用已打开的 XHS 标签页:', tabs[0].id);
      return tabs[0];
    }
    console.log('[一键灌水] 未找到 XHS 标签页，创建新标签页');
    const tab = await chrome.tabs.create({ url: 'https://www.xiaohongshu.com' });
    await this._waitForTabLoad(tab.id, 10000);
    return tab;
  },

  _waitForTabLoad(tabId, timeoutMs) {
    return new Promise(function(resolve) {
      var timeout = setTimeout(function() {
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }, timeoutMs);

      function listener(updatedTabId, changeInfo) {
        if (updatedTabId === tabId && changeInfo.status === 'complete') {
          clearTimeout(timeout);
          chrome.tabs.onUpdated.removeListener(listener);
          setTimeout(resolve, 1500);
        }
      }
      chrome.tabs.onUpdated.addListener(listener);
    });
  },

  _sleep(ms) {
    return new Promise(function(resolve) { setTimeout(resolve, ms); });
  },

  /* 停留时间配置（设置页「⏱️ 停留时间」，存 delay_config，默认 0）：
   实际停留 = 区间随机 min~max（更自然）；floor 为技术下限。
   兼容旧数值 n → min=n、max≈n*1.6 */
  async _dwell(key, floor) {
    let c;
    try {
      const r = await chrome.storage.local.get('delay_config');
      c = (r.delay_config || {})[key];
    } catch (_) { c = undefined; }
    let minV = 0, maxV = 0;
    if (c && typeof c === 'object') { minV = Math.max(0, Number(c.min) || 0); maxV = Math.max(0, Number(c.max) || 0); }
    else { minV = maxV = Math.max(0, Number(c) || 0); if (maxV) maxV = Math.round(maxV * 1.6); }
    let v = 0;
    if (maxV > minV) v = minV + Math.random() * (maxV - minV);
    else v = minV;
    return Math.max(floor || 0, v);
  },

  /* 打开后核对：地址栏里的笔记 ID 是不是要开的那一篇。
     URL 读不到/解析不出就不拦（中转态），只拦“明确开成了另一篇”。 */
  async _openedIsNotes(tabId, noteId) {
    if (!noteId) return true;
    try {
      const t = await chrome.tabs.get(tabId);
      const url = String((t && t.url) || '');
      const m = url.match(/\/(?:explore|note|search_result)\/([a-z0-9]+)/i);
      if (!m || !m[1]) return true;
      return String(m[1]).toLowerCase() === String(noteId).toLowerCase();
    } catch (_) { return true; }
  },

  /* ── 轮询等待笔记详情页就绪（有评论区/回复框，不是卡片过渡态） ──
     就绪了就立即返回 true（快）；超时仍未就绪返回 false（交给上层自愈重试） */
  async _waitNoteReady(tabId, timeoutMs) {
    const deadline = Date.now() + (timeoutMs || 8000);
    while (Date.now() < deadline) {
      try {
        const r = await this._send(tabId, { action: 'checkNoteReady' }, 6000);
        if (r && r.ready) return true;
      } catch (_) {
        // content.js 还没注入/页面切换中，稍后重试
      }
      await this._sleep(500);
    }
    return false;
  },

  /* 写公网运行日志（2026-11-05）：执行器后台里走外壳给的口子，网页端走页面上的钩子。
     写不出去不拦活——日志只是给人看的。 */
  _pubLog(msg) {
    try {
      if (typeof self !== 'undefined' && typeof self.__xhsBotReport === 'function') return self.__xhsBotReport(String(msg));
    } catch (_) {}
    try {
      if (typeof window !== 'undefined' && typeof window.__xhsBotLog === 'function') return window.__xhsBotLog(String(msg), 'warn');
    } catch (_) {}
  },

  _log(state, msg) {
    var entry = '[' + new Date().toLocaleTimeString() + '] ' + msg;
    if (!state.logs) state.logs = [];
    state.logs.push(entry);
    if (state.logs.length > 100) state.logs = state.logs.slice(-100);
    console.log('[一键灌水] ' + msg);
    Storage.setAutoWaterState(state);
  },

  /* 这一趟现在干到哪一步（2026-11-22）：执行器等搜索时会读这句当心跳，
     页面卡住时就能看见「一直在点同城」，而不是两分半一片空白。写不进去不拦活。 */
  async _setStep(text) {
    try {
      var st = await Storage.getAutoWaterState();
      if (!st || !st.searchState) return;
      st.searchState.step = String(text || '');
      st.searchState.stepAt = Date.now();
      await Storage.setAutoWaterState(st);
    } catch (_) {}
  },

  /* 将错误同步写入 state */
  async _syncError(err) {
    try {
      var state = await Storage.getAutoWaterState();
      state.phase = PHASE.ERROR;
      state.error = err.message || String(err);
      await Storage.setAutoWaterState(state);
    } catch (_) {}
  },
};

if (typeof module !== 'undefined') {
  module.exports = AutoWater;
}
