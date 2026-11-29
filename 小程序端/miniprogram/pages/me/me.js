const api = require('../../utils/api');
const fmt = require('../../utils/format');

function buildView(h) {
  const hand = h.hand || {};
  const q = h.quota || {};
  const binds = (h.bindings || []).map((p) => fmt.PLAT_LABEL[p] || p);
  const text = q.text ? ((q.text.used || 0) + '/' + (q.text.max || 0)) : '—';
  const image = q.image ? ((q.image.used || 0) + '/' + (q.image.max || 0)) : '—';
  return {
    name: (h.account && h.account.name) || '',
    tier: (h.account && (h.account.tierLabel || h.account.tier)) || '',
    laneText: (h.account && h.account.mp88 && h.account.mp88.text) || '',
    handText: !hand.paired ? '没挂执行器' : (hand.online ? '执行器在线' : '执行器离线'),
    handOnline: !!hand.online,
    handSeen: hand.lastSeen ? fmt.fmtAgo(hand.lastSeen) : '',
    bindingText: binds.length ? binds.join('、') : '还没认平台号',
    countsText: '可发 ' + ((h.counts && h.counts.ready) || 0) + ' 篇 · 待发 ' + ((h.counts && h.counts.pending) || 0) + ' 篇',
    textQuota: text,
    imageQuota: image,
    features: (h.account && h.account.features) || {},
  };
}

Page({
  data: {
    loading: true,
    err: '',
    view: null,
  },

  onShow() {
    this.load();
  },

  load() {
    this.setData({ loading: !this.data.view, err: '' });
    api.ensureLogin().then((ok) => {
      if (!ok) return null;
      return api.call('/api/mp/home', {});
    }).then((h) => {
      if (!h) return;
      if (!h.ok) throw h;
      this.setData({ loading: false, err: '', view: buildView(h) });
    }).catch((e) => {
      if (api.authFail(e)) return;
      this.setData({ loading: false, err: (e && e.error) || '没读到账号信息' });
    });
  },

  changeBind() {
    wx.showModal({
      title: '换绑微信',
      content: '换绑后这台微信要重新输老板发的 6 位绑定码。\n客户号里的笔记、素材、额度都不动。',
      confirmText: '重新绑定',
      success: (res) => {
        if (!res.confirm) return;
        api.clearToken();
        wx.reLaunch({ url: '/pages/bind/bind' });
      },
    });
  },

  showHelp() {
    wx.showModal({
      title: '小程序怎么干活',
      content: '小程序只负责发指令：开始/停止获客、发布备好的笔记、看状态。\n\n真正打开平台去发、去回评论的，是你电脑上一直开着的那个浏览器（执行器）。\n\n所以小程序可以关，电脑和执行器要开着。',
      showCancel: false,
    });
  },
});
