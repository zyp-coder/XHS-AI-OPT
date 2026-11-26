/* 本机执行器在网页上「举个手」
 *
 * 干什么：网页（公网那几页）分不清自己开在哪台电脑上，只能看到服务器记的「这只号上次认号」。
 *   这里把本机这只手的 handId 打在 <html data-kml-hand>，网页据此判断「已登录」是不是这台电脑认的：
 *   对不上就写灰「这台还没认过」，不再拿另一台机器的绿骗人。
 *
 * 谁读：web/popup.js 的 localHandId()（账号胶囊三盏灯 + 账号菜单的平台行）。
 * 别把 token 或别的凭据打上去——这里只放 handId，网页是公网页面。 */
(function () {
  'use strict';
  function put(id) {
    try { document.documentElement.setAttribute('data-kml-hand', String(id || '')); } catch (_) {}
  }
  try {
    chrome.storage.local.get('ex.cred', function (d) {
      var c = d && d['ex.cred'];
      put(c && c.handId ? c.handId : '');
    });
  } catch (_) {}
})();
