const api = require('../../utils/api');
const fmt = require('../../utils/format');

function buildView(h) {
  const hand = h.hand || {};
  const cur = h.current || null;
  const reports = (h.reports || []).map((r, i) => ({
    idx: i,
    text: r.text,
    ago: fmt.fmtAgo(r.at),
  }));
  const last = reports[0] || null;
  return {
    accountName: (h.account && h.account.name) || '',
    tier: (h.account && (h.account.tierLabel || h.account.tier)) || '',
    handText: !hand.paired ? '没挂执行器' : (hand.online ? '执行器在线' : '执行器离线'),
    handOnline: !!hand.online,
    handSeen: hand.lastSeen ? fmt.fmtAgo(hand.lastSeen) : '',
    busy: !!h.busy,
    currentLabel: cur ? (fmt.kindLabel(cur.kind) + ' · ' + fmt.stateLabel(cur.state)) : '空闲',
    currentNote: cur ? (cur.title || cur.note || '') : '',
    currentAt: cur ? fmt.fmtTime(cur.createdAt) : '',
    lastReport: last ? last.text : '',
    lastReportAgo: last ? last.ago : '',
    reports: reports,
    ready: (h.counts && h.counts.ready) || 0,
    pending: (h.counts && h.counts.pending) || 0,
    pubToday: (h.counts && h.counts.pubToday) || 0,
  };
}

function buildPlats(h) {
  const def = h.acquirePlats || ['xhs'];
  const binds = h.bindings || [];
  const pause = h.pause || {};
  const multi = !!(h.account && h.account.features && h.account.features.multiPlatform);
  const out = [];
  out.push({
    key: 'xhs',
    label: '小红书',
    on: def.indexOf('xhs') >= 0 && !pause.xhs && binds.indexOf('xhs') >= 0,
    disabled: !!pause.xhs || binds.indexOf('xhs') < 0,
    tip: pause.xhs ? '（暂停）' : (binds.indexOf('xhs') < 0 ? '（没认号）' : ''),
  });
  if (def.indexOf('douyin') >= 0 || (multi && binds.indexOf('douyin') >= 0)) {
    out.push({
      key: 'douyin',
      label: '抖音',
      on: def.indexOf('douyin') >= 0 && !pause.douyin && binds.indexOf('douyin') >= 0,
      disabled: !!pause.douyin || binds.indexOf('douyin') < 0,
      tip: pause.douyin ? '（暂停）' : (binds.indexOf('douyin') < 0 ? '（没认号）' : ''),
    });
  }
  return out;
}

Page({
  data: {
    loading: true,
    err: '',
    view: null,
    plats: [],
  },

  onShow() {
    this.load();
  },

  onPullDownRefresh() {
    this.load(true);
  },

  load(refresh) {
    if (this._loading) return;
    this._loading = true;
    const hadData = !!this.data.view;
    this.setData({ loading: !hadData, err: '' });
    api.ensureLogin().then((ok) => {
      if (!ok) return null;
      return api.call('/api/mp/home', {});
    }).then((h) => {
      if (!h) return;
      if (!h.ok) throw h;
      this.setData({
        loading: false,
        err: '',
        view: buildView(h),
        plats: buildPlats(h),
      });
    }).catch((e) => {
      if (api.authFail(e)) return;
      this.setData({ loading: false, err: (e && e.error) || '没读到状态，下拉再试' });
    }).then(() => {
      this._loading = false;
      if (refresh) wx.stopPullDownRefresh();
    });
  },

  togglePlat(e) {
    const key = e.currentTarget.dataset.key;
    const plats = this.data.plats.map((p) => {
      if (p.key !== key || p.disabled) return p;
      return Object.assign({}, p, { on: !p.on });
    });
    if (!plats.some((p) => p.on && !p.disabled)) {
      api.toast('至少留一个平台', true);
      return;
    }
    this.setData({ plats: plats });
  },

  startAcquire() {
    const chosen = this.data.plats.filter((p) => p.on && !p.disabled);
    if (!chosen.length) {
      api.toast('现在没有能跑的平台', true);
      return;
    }
    const names = chosen.map((p) => p.label).join('、');
    wx.showModal({
      title: '开始获客',
      content: '让执行器现在跑一轮获客：' + names + '。\n执行器不在线会先排着，等它上线再跑。',
      confirmText: '开始',
      success: (res) => {
        if (!res.confirm) return;
        wx.showLoading({ title: '下单中…', mask: true });
        api.call('/api/mp/acquire', { plats: chosen.map((p) => p.key) }).then((r) => {
          wx.hideLoading();
          if (!r || !r.ok) {
            wx.showModal({ title: '没下成', content: (r && r.error) || '服务器没接这单', showCancel: false });
            return;
          }
          api.toast(r.delivered ? '已开跑' : '已排上，等执行器上线');
          this.load();
        }).catch((e) => {
          wx.hideLoading();
          if (api.authFail(e)) return;
          wx.showModal({ title: '没下成', content: (e && e.error) || '网络没通', showCancel: false });
        });
      },
    });
  },

  stopRun() {
    wx.showModal({
      title: '停这一趟',
      content: '让执行器现在这趟停下；还没派出去的单也一起作废。',
      confirmText: '停',
      success: (res) => {
        if (!res.confirm) return;
        wx.showLoading({ title: '正在停…', mask: true });
        api.call('/api/mp/stop', {}).then((r) => {
          wx.hideLoading();
          if (!r || !r.ok) {
            wx.showModal({ title: '没停成', content: (r && r.error) || '服务器没接', showCancel: false });
            return;
          }
          api.toast('已让执行器停这一趟');
          this.load();
        }).catch((e) => {
          wx.hideLoading();
          if (api.authFail(e)) return;
          wx.showModal({ title: '没停成', content: (e && e.error) || '网络没通', showCancel: false });
        });
      },
    });
  },

  goNotes() {
    wx.switchTab({ url: '/pages/notes/notes' });
  },

  goMaterial() {
    wx.navigateTo({ url: '/pages/material/material' });
  },
});
