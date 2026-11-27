const TOKEN_KEY = 'mp_token';

function getToken() {
  try { return wx.getStorageSync(TOKEN_KEY) || ''; } catch (e) { return ''; }
}

function setToken(t) {
  try { wx.setStorageSync(TOKEN_KEY, String(t || '')); } catch (e) {}
}

function clearToken() {
  try { wx.removeStorageSync(TOKEN_KEY); } catch (e) {}
}

function isBindPage() {
  const pages = getCurrentPages ? getCurrentPages() : [];
  const cur = pages && pages[pages.length - 1];
  return !!(cur && cur.route === 'pages/bind/bind');
}

function goBind() {
  if (isBindPage()) return;
  wx.reLaunch({ url: '/pages/bind/bind' });
}

function call(path, body, opts) {
  opts = opts || {};
  const token = opts.noToken ? '' : getToken();
  return new Promise((resolve, reject) => {
    if (!wx.cloud) {
      reject({ error: '这个微信版本还不支持云开发，请升级微信再试' });
      return;
    }
    wx.cloud.callFunction({
      name: 'srv',
      data: {
        path: path,
        method: opts.method || 'POST',
        body: body || {},
        token: token,
      },
    }).then((res) => {
      const r = (res && res.result) || {};
      const data = r.data || {};
      if (r.status === 401 || data.code === 'need-login') {
        clearToken();
        reject({ needBind: true, error: data.error || '先绑定客户号' });
        return;
      }
      resolve(data);
    }).catch((e) => {
      reject({ error: (e && (e.errMsg || e.message)) || '网络没通，再试一次' });
    });
  });
}

function login() {
  return call('/api/mp/login', {}, { noToken: true }).then((r) => {
    if (r && r.ok && r.token) {
      setToken(r.token);
      return r;
    }
    return r || {};
  });
}

function ensureLogin() {
  if (getToken()) return Promise.resolve(true);
  return login().then((r) => {
    if (r && r.ok) return true;
    goBind();
    return false;
  }).catch(() => {
    goBind();
    return false;
  });
}

function authFail(e) {
  if (e && e.needBind) {
    goBind();
    return true;
  }
  return false;
}

function toast(text) {
  wx.showToast({
    title: String(text || '').slice(0, 30),
    icon: 'none',
    duration: 2200,
  });
}

module.exports = {
  getToken,
  setToken,
  clearToken,
  goBind,
  call,
  login,
  ensureLogin,
  authFail,
  toast,
};
