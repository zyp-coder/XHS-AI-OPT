const api = require('../../utils/api');

Page({
  data: {
    code: '',
    busy: false,
    err: '',
    hasToken: false,
  },

  onLoad() {
    this.setData({ hasToken: !!api.getToken() });
  },

  onInput(e) {
    const code = String(e.detail.value || '').replace(/\D/g, '').slice(0, 6);
    this.setData({ code: code, err: '' });
  },

  submit() {
    if (this.data.busy) return;
    const code = this.data.code;
    if (code.length !== 6) {
      this.setData({ err: '绑定码是 6 位数字' });
      return;
    }
    this.setData({ busy: true, err: '' });
    wx.showLoading({ title: '绑定中…', mask: true });
    api.call('/api/mp/bind', { code: code }, { noToken: true }).then((r) => {
      wx.hideLoading();
      this.setData({ busy: false });
      if (!r || !r.ok) {
        this.setData({ err: (r && r.error) || '绑定没成，再试一次' });
        return;
      }
      api.setToken(r.token);
      api.toast('绑好了');
      setTimeout(() => {
        wx.switchTab({ url: '/pages/home/home' });
      }, 500);
    }).catch((e) => {
      wx.hideLoading();
      this.setData({ busy: false, err: (e && e.error) || '网络没通，再试一次' });
    });
  },

  enter() {
    wx.switchTab({ url: '/pages/home/home' });
  },
});
