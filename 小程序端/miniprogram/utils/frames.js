/* 手机端抽帧：整条视频递不上去（云函数中转一趟约 1 MB、15 秒就断），
 * 所以在手机上按秒抽成几十张小 jpeg，一小批一小批递上去，服务器那边再叫看图的模型认段。
 * 用的是 VideoDecoder（基础库 2.11.0+）：seek 到某个时间点（单位毫秒），取一帧画到画布上，
 * 再压成 360 宽的小图读成 base64。解不动的机器（个别安卓）会一张也抽不出，
 * 这里如实报错、不默默出空段——让客户重导一次或去电脑上做这条。
 */
const api = require('./api');

const MAX_FRAMES = 48;      // 服务器那头只收 48 张，多抽是白发
const OUT_W = 360;          // 跟电脑端切片台同一个宽度，模型认这个够
const QUALITY = 0.6;        // jpeg 质量：看得清画面就行，越小越好传
const CHUNK = 4;            // 一趟递几张：云函数事件体积有上限，分几批走
const SEEK_PUMP = 30;       // seek 之后最多等这么多帧还拿不到画面，这张算抽废
const SEQ_CAP = 1500;       // 顺序解的兜底上限，防死循环
const IMG_MAX = 380 * 1024; // 单张 base64 超过这个服务器会丢，直接不收

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fail(msg, e) {
  const why = e && (e.errMsg || e.message || e.error);
  return { error: msg + (why ? '：' + why : '') };
}

/* 一趟的号：抽帧—认段—出稿串起来的凭据，服务器只在内存里留半小时 */
function newJob() {
  return 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/* 1 秒 1 张，最少 2 张、最多 48 张，取每段中点，避开首尾的黑帧 */
function timesOf(dur) {
  const n = Math.max(2, Math.min(MAX_FRAMES, Math.round(dur)));
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push(Math.max(0, Math.min(dur - 0.05, (i + 0.5) * (dur / n))));
  }
  return out;
}

/* 解码器这些方法：2.16.1 起返回 Promise，老基础库只回调或只发事件——三条路都等，
   等不到就按时限放过（后面抽不到画面会如实报，不能在这儿把页面卡死） */
function callAsync(node, method, arg, evt, waitMs) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const off = () => { if (evt) { try { node.off(evt, ok); } catch (e) {} } };
    const ok = (r) => { if (settled) return; settled = true; off(); resolve(r); };
    const bad = (e) => { if (settled) return; settled = true; off(); reject(fail(method + ' 没成', e)); };
    if (evt) { try { node.on(evt, ok); } catch (e) {} }
    let ret;
    try { ret = node[method](Object.assign({}, arg, { success: ok, fail: bad })); } catch (e) { bad(e); return; }
    if (ret && typeof ret.then === 'function') ret.then(ok, bad);
    setTimeout(ok, waitMs || 1200);
  });
}

function videoInfo(src) {
  return new Promise((resolve, reject) => {
    wx.getVideoInfo({
      src: src,
      success: (r) => resolve(r || {}),
      fail: (e) => reject(fail('读不出这条视频', e)),
    });
  });
}

function canvasNode(page, id) {
  return new Promise((resolve, reject) => {
    wx.createSelectorQuery().in(page).select('#' + id).fields({ node: true, size: true }).exec((res) => {
      const node = res && res[0] && res[0].node;
      if (node) resolve(node);
      else reject({ error: '画布没准备好——退出这页再进来一次' });
    });
  });
}

function nextPaint(canvas) {
  return new Promise((resolve) => {
    let settled = false;
    const go = () => { if (!settled) { settled = true; resolve(); } };
    try { canvas.requestAnimationFrame(go); } catch (e) { go(); }
    setTimeout(go, 200);
  });
}

function readB64(filePath) {
  return new Promise((resolve, reject) => {
    wx.getFileSystemManager().readFile({
      filePath: filePath,
      encoding: 'base64',
      success: (r) => resolve(String((r && r.data) || '')),
      fail: (e) => reject(fail('小图读不出来', e)),
    });
  });
}

/* seek 有两种写法：现在签名的数字，文档示例的 {position}——先按数字试，抛错就换对象 */
async function doSeek(decoder, ms, st) {
  if (st.obj) {
    await callAsync(decoder, 'seek', { position: ms }, null, 600);
    return;
  }
  try {
    const r = decoder.seek(ms);
    if (r && typeof r.then === 'function') await r;
  } catch (e) {
    st.obj = true;
    await callAsync(decoder, 'seek', { position: ms }, null, 600);
  }
}

/* 等到一张解出来的画面（缓冲区空的时候 getFrameData 会给 null，得等几个动画帧） */
async function grabOne(canvas, decoder, cap) {
  for (let i = 0; i < (cap || SEEK_PUMP); i++) {
    await nextPaint(canvas);
    let d = null;
    try { d = decoder.getFrameData(); } catch (e) { d = null; }
    if (d && d.data && d.width && d.height) return d;
  }
  return null;
}

/* seek 都不认的机器：从头顺序解，每约 1 秒取一张 */
async function grabSequential(canvas, decoder, fps, onProgress) {
  const step = Math.max(1, Math.round(fps));
  const out = [];
  let idx = 0;
  while (out.length < MAX_FRAMES && idx < SEQ_CAP) {
    const d = await grabOne(canvas, decoder, 3);
    if (!d) break;
    if (idx % step === 0) out.push({ frame: d, t: idx / step });
    idx += step;
    if (onProgress) onProgress({ stage: 'cut', done: out.length, total: MAX_FRAMES });
  }
  return out;
}

/* 一张画面 → 360 宽的 jpeg data URL（太大就别递了，服务器那头也收不下） */
async function toJpegDataUrl(canvas, d) {
  const ctx = canvas.getContext('2d');
  canvas.width = d.width;
  canvas.height = d.height;
  ctx.putImageData(ctx.createImageData(d.data, d.width, d.height), 0, 0);
  const destW = Math.min(OUT_W, d.width);
  const destH = Math.max(1, Math.round(d.height * (destW / d.width)));
  const r = await new Promise((resolve, reject) => {
    wx.canvasToTempFilePath({
      canvas: canvas,
      x: 0,
      y: 0,
      width: d.width,
      height: d.height,
      destWidth: destW,
      destHeight: destH,
      fileType: 'jpg',
      quality: QUALITY,
      success: resolve,
      fail: (e) => reject(fail('画面压不成小图', e)),
    });
  });
  const b64 = await readB64(r.tempFilePath);
  if (!b64 || b64.length > IMG_MAX) return '';
  return 'data:image/jpeg;base64,' + b64;
}

/* 抽：视频 → { frames: [{t, img}], dur } */
async function extract(opts) {
  const onProgress = opts.onProgress || function () {};
  const info = await videoInfo(opts.src);
  const dur = Math.max(0, Math.min(600, Number(info.duration) || 0));
  const fps = Number(info.fps) > 1 ? Number(info.fps) : 25;
  if (!(dur > 0.5)) throw { error: '读不出这条视频有多长——重导一次试试' };
  if (!wx.createVideoDecoder) throw { error: '这台手机的微信版本太老，抽不了画面——这条去电脑上做' };
  const canvas = await canvasNode(opts.page, opts.canvasId || 'fx');
  const decoder = wx.createVideoDecoder();
  const frames = [];
  let miss = 0;
  try {
    await callAsync(decoder, 'start', { source: opts.src, abortAudio: true }, 'start', 2000);
    const times = timesOf(dur);
    const st = { obj: false };
    for (const t of times) {
      try {
        await doSeek(decoder, Math.round(t * 1000), st);
      } catch (e) {
        miss += 1;
        break;
      }
      const d = await grabOne(canvas, decoder);
      if (!d) { miss += 1; continue; }
      const img = await toJpegDataUrl(canvas, d);
      if (!img) { miss += 1; continue; }
      frames.push({ t: Math.round(t * 100) / 100, img: img });
      onProgress({ stage: 'cut', done: frames.length, total: times.length });
    }
    if (!frames.length) {
      const got = await grabSequential(canvas, decoder, fps, onProgress);
      for (const g of got) {
        const img = await toJpegDataUrl(canvas, g.frame);
        if (img) frames.push({ t: Math.round(g.t * 100) / 100, img: img });
      }
    }
    if (miss) onProgress({ stage: 'cut', done: frames.length, total: timesOf(dur).length, miss: miss });
  } finally {
    try { await callAsync(decoder, 'stop', {}, 'stop', 800); } catch (e) {}
    try { await callAsync(decoder, 'remove', {}, null, 800); } catch (e) {}
  }
  frames.sort((a, b) => a.t - b.t);
  if (frames.length < 2) {
    throw { error: '只抽到 ' + frames.length + ' 张画面，认不了段——这台手机可能解不动这个格式，换一条或去电脑上做' };
  }
  return { frames: frames, dur: dur };
}

/* 递：分几批上送，最后一批带上 final 让服务器开始认 */
async function upload(job, frames, dur, onProgress) {
  const total = Math.max(1, Math.ceil(frames.length / CHUNK));
  let out = null;
  for (let i = 0; i < frames.length; i += CHUNK) {
    const r = await api.call('/api/mp/frames', {
      job: job,
      frames: frames.slice(i, i + CHUNK),
      dur: dur,
      final: i + CHUNK >= frames.length,
    });
    if (!r || r.ok === false) throw Object.assign({ error: (r && r.error) || '画面没递上去' }, r || {});
    out = r;
    if (onProgress) onProgress({ stage: 'send', done: Math.ceil((i + CHUNK) / CHUNK), total: total, state: r.state });
    if (r.state === 'tag' || r.state === 'ready' || r.state === 'fail') break;
  }
  if (!out) {
    const r = await api.call('/api/mp/frames', { job: job, frames: [], dur: dur, final: true });
    if (!r || r.ok === false) throw Object.assign({ error: (r && r.error) || '画面没递上去' }, r || {});
    out = r;
  }
  return out;
}

/* 问：每两三秒问一次好了没，最多等两分钟 */
async function wait(job, onProgress, timeoutMs) {
  const until = Date.now() + (timeoutMs || 120000);
  for (;;) {
    const r = await api.call('/api/mp/job', { job: job });
    if (!r || r.ok === false) throw Object.assign({ error: (r && r.error) || '问不到这一趟' }, r || {});
    if (r.state === 'ready' || r.state === 'fail') return r;
    if (onProgress) onProgress({ stage: 'tag', state: r.state, got: r.got });
    if (Date.now() > until) throw { error: '认段等太久了——这条先自己挑几段' };
    await sleep(2200);
  }
}

/* 一趟跑完：抽 → 递 → 问 */
async function run(opts) {
  const job = opts.job || newJob();
  const onProgress = opts.onProgress || function () {};
  const cut = await extract(opts);
  onProgress({ stage: 'send', done: 0, total: Math.ceil(cut.frames.length / CHUNK) });
  const up = await upload(job, cut.frames, cut.dur, onProgress);
  if (up.state === 'ready' || up.state === 'fail') return Object.assign({ job: job }, up);
  const done = await wait(job, onProgress, opts.timeoutMs);
  return Object.assign({ job: job }, done);
}

module.exports = {
  MAX_FRAMES: MAX_FRAMES,
  CHUNK: CHUNK,
  newJob: newJob,
  timesOf: timesOf,
  extract: extract,
  upload: upload,
  wait: wait,
  run: run,
};
