const api = require('../../utils/api');
const fmt = require('../../utils/format');

function buildNote(n) {
  const plats = n.platforms || [];
  return Object.assign({}, n, {
    statusClass: fmt.noteStatusClass(n.status),
    platText: fmt.platNames(plats) || '—',
    meta: [
      n.form,
      (n.fileCount || 0) + ' 个素材',
      n.planDate ? ('计划 ' + n.planDate + (n.planTime ? ' ' + n.planTime : '')) : '',
    ].filter(Boolean).join(' · '),
    btnText: n.ready ? '发布' : (n.status === '已发' ? '已发' : (n.form === '长文' ? '电脑上发' : '补素材')),
  });
}

Page({
  data: {
    loading: true,
    err: '',
    notes: [],
    account: null,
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
    const hadData = this.data.notes.length > 0;
    this.setData({ loading: !hadData, err: '' });
    api.ensureLogin().then((ok) => {
      if (!ok) return null;
      return api.call('/api/mp/notes', {});
    }).then((r) => {
      if (!r) return;
      if (!r.ok) throw r;
      this.setData({
        loading: false,
        err: '',
        account: r.account || null,
        notes: (r.notes || []).map(buildNote),
      });
    }).catch((e) => {
      if (api.authFail(e)) return;
      this.setData({ loading: false, err: (e && e.error) || '没读到笔记，下拉再试' });
    }).then(() => {
      this._loading = false;
      if (refresh) wx.stopPullDownRefresh();
    });
  },

  publishNote(e) {
    const id = e.currentTarget.dataset.id;
    const note = this.data.notes.find((n) => n.id === id);
    if (!note) return;
    if (!note.ready) {
      let msg = '这篇还不能发。';
      if (note.status === '已发') msg = '这篇已经发过了。';
      else if (note.status === '已归档') msg = '这篇已经归档了。';
      else if (note.form === '长文') msg = '长文要在电脑上发（小程序只发图文 / 视频）。';
      else if (!note.fileCount) msg = '这篇还没图 / 视频——去电脑上补好素材再来。';
      wx.showModal({ title: '还不能发', content: msg, showCancel: false });
      return;
    }
    const names = fmt.platNames(note.platforms);
    wx.showModal({
      title: '发布这篇',
      content: '《' + note.title + '》\n\n发到：' + names + '\n执行器会打开平台去发。',
      confirmText: '发布',
      success: (res) => {
        if (!res.confirm) return;
        wx.showLoading({ title: '下单中…', mask: true });
        api.call('/api/mp/publish', { noteId: note.id, platforms: note.platforms }).then((r) => {
          wx.hideLoading();
          if (!r || !r.ok) {
            wx.showModal({ title: '没下成', content: (r && r.error) || '服务器没接这单', showCancel: false });
            return;
          }
          api.toast(r.delivered ? '已交给执行器' : '已下单，等执行器上线');
          this.load();
        }).catch((err) => {
          wx.hideLoading();
          if (api.authFail(err)) return;
          wx.showModal({ title: '没下成', content: (err && err.error) || '网络没通', showCancel: false });
        });
      },
    });
  },
});
