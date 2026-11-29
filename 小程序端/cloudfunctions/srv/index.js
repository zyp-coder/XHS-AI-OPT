/* 云函数 srv：小程序 → 公网服务器 的唯一中转。
 * 小程序端不能直接请求 http:// IP，所以走云函数出网；这里只放行 /api/mp/* 这几口，
 * 并且把微信身份（openid）只注入给「绑定 / 自动登录」两个口，别的一律透传。
 *
 * 换服务器地址：云开发控制台 → 云函数 srv → 配置 → 环境变量 SRV_BASE
 * 默认 http://8.138.233.252（当前公网那台）。以后上了 HTTPS 域名，把这里换掉即可。
 */
const cloud = require('wx-server-sdk');
const http = require('http');
const https = require('https');
const { URL } = require('url');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const BASE = process.env.SRV_BASE || 'http://8.138.233.252';
const ALLOW = new Set([
  '/api/mp/bind',
  '/api/mp/login',
  '/api/mp/home',
  '/api/mp/notes',
  '/api/mp/publish',
  '/api/mp/acquire',
  '/api/mp/stop',
  '/api/mp/frames',
  '/api/mp/job',
  '/api/mp/draft',
]);

function postJson(target, method, headers, raw) {
  return new Promise((resolve, reject) => {
    let url;
    try { url = new URL(target); } catch (e) { reject(new Error('服务器地址不对')); return; }
    const lib = url.protocol === 'https:' ? https : http;
    const body = Buffer.from(raw || '', 'utf8');
    const opt = {
      protocol: url.protocol,
      hostname: url.hostname,
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: url.pathname + (url.search || ''),
      method: method || 'POST',
      timeout: 15000,
      headers: Object.assign({}, headers, { 'Content-Length': body.length }),
    };
    const req = lib.request(opt, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        let data;
        try { data = JSON.parse(text); } catch (e) {
          data = { ok: false, error: '服务器回了非 JSON（HTTP ' + (res.statusCode || 500) + '）' };
        }
        resolve({ status: res.statusCode || 500, data: data });
      });
    });
    req.on('timeout', () => req.destroy(new Error('等服务器太久（15 秒）')));
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

exports.main = async (event) => {
  const path = String((event && event.path) || '').split('?')[0];
  if (!ALLOW.has(path)) {
    return { status: 403, data: { ok: false, error: '这个接口不从小程序开放' } };
  }
  const method = String((event && event.method) || 'POST').toUpperCase();
  const body = Object.assign({}, (event && event.body) || {});
  const token = String((event && event.token) || '');

  /* 微信身份只在绑定/自动登录时给服务器；其他口只认令牌 */
  if (path === '/api/mp/bind' || path === '/api/mp/login') {
    const wx = cloud.getWXContext() || {};
    body.openid = wx.OPENID || '';
    body.label = body.label || '';
  }

  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;

  try {
    return await postJson(BASE + path, method, headers, JSON.stringify(body));
  } catch (e) {
    return { status: 502, data: { ok: false, error: '连不上公网服务器：' + ((e && e.message) || e) } };
  }
};
