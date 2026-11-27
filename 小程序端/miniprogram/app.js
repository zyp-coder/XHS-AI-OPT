App({
  globalData: {
    account: null,
  },
  onLaunch() {
    if (!wx.cloud) {
      console.error('基础库太低：请在微信开发者工具里把调试基础库调到 2.2.3 以上');
      return;
    }
    wx.cloud.init({
      env: wx.cloud.DYNAMIC_CURRENT_ENV,
      traceUser: true,
    });
  },
  onShow() {
    this.checkUpdate();
  },
  checkUpdate() {
    if (!wx.getUpdateManager) return;
    const um = wx.getUpdateManager();
    um.onUpdateReady(() => {
      wx.showModal({
        title: '有新版本',
        content: '小程序更新好了，重启一下就能用。',
        showCancel: false,
        success: () => um.applyUpdate(),
      });
    });
  },
});
