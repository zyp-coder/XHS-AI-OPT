/**
 * photo-text.js — 把字排到老板自己的照片上（2026-11-08 定的口径）
 *
 * 算法＝tmp/素材图文-整条链-demo.html 那一版，原样搬过来：
 *   1024×1280；字块左右各留 74；最多 4 行；字号从 52 往下试，最小 26（再小手机上看不清）；
 *   亮暗不看平均——取每行「最亮 10% / 最暗 10%」里最不利的那一处；
 *   压底只压字这一块、往画面里淡出，从浅到深试到 4.5:1 就停。
 *
 * 纯 canvas，不发请求、不碰 storage；popup 的 script 直接引。
 */

const NP_PT_W = 1024;
const NP_PT_H = 1280;
const NP_PT_PAD_X = 74;
const NP_PT_BOX_W = NP_PT_W - NP_PT_PAD_X * 2;
const NP_PT_LINE_H = 1.72;
const NP_PT_MAX_LINES = 4;
const NP_PT_FONTS = [52, 46, 40, 36, 32, 28, 26];
const NP_PT_FAMILY = '"Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif';
const NP_PT_NO_START = '，。！？、；：）〕］｝〉》」』】”’,.!?;:)]}';
const NP_PT_NO_END = '（〔［｛〈《「『【“‘([{';
/** 一张图上最多排多少字：再长就按句截，截完预览里能看见截掉哪半句 */
const NP_PT_TEXT_MAX = 64;

function npPtRelLum(r, g, b) {
  const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function npPtHexLum(hex) {
  const n = parseInt(String(hex || '#000').slice(1), 16);
  return npPtRelLum((n >> 16) & 255, (n >> 8) & 255, n & 255);
}
function npPtContrast(a, b) {
  const x = Math.max(a, b), y = Math.min(a, b);
  return (x + 0.05) / (y + 0.05);
}
function npPtHexA(hex, a) {
  const n = parseInt(String(hex || '#000').slice(1), 16);
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
}

/* 采样：不只看平均，还要看最亮那 10% 和最暗那 10%——
   白字会被一小块亮底吃掉，深字会被一小块暗底吃掉，平均值这个坑骗过人 */
function npPtStats(ctx, x, y, w, h) {
  x = Math.max(0, Math.round(x)); y = Math.max(0, Math.round(y));
  w = Math.min(NP_PT_W - x, Math.round(w)); h = Math.min(NP_PT_H - y, Math.round(h));
  if (w <= 0 || h <= 0) return { avg: 128, p10: 100, p90: 160 };
  const d = ctx.getImageData(x, y, w, h).data;
  const hist = new Uint32Array(256);
  let sum = 0, n = 0;
  for (let i = 0; i < d.length; i += 4 * 13) {
    const v = Math.round(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
    hist[v]++; sum += v; n++;
  }
  if (!n) return { avg: 128, p10: 100, p90: 160 };
  const at = pct => { let acc = 0; const want = n * pct; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= want) return v; } return 255; };
  return { avg: sum / n, p10: at(0.10), p90: at(0.90) };
}

/* 中文断行：标点不许落到行首，开引号括号不许留在行尾 */
function npPtWrap(ctx, text, maxW) {
  const out = []; let line = '';
  for (const ch of String(text || '')) {
    if (!line) { line = ch; continue; }
    const t = line + ch;
    if (ctx.measureText(t).width > maxW) {
      const last = line.slice(-1);
      if (NP_PT_NO_START.indexOf(ch) >= 0) { out.push(line + ch); line = ''; }
      else if (NP_PT_NO_END.indexOf(last) >= 0 && line.length > 1) { out.push(line.slice(0, -1)); line = last + ch; }
      else { out.push(line); line = ch; }
    } else line = t;
  }
  if (line) out.push(line);
  return out;
}

/* 字少就放大：先试 52，放不下才往下缩，最低 26 */
function npPtFit(ctx, text, maxW, maxLines) {
  for (const fs of NP_PT_FONTS) {
    ctx.font = '600 ' + fs + 'px ' + NP_PT_FAMILY;
    const lines = npPtWrap(ctx, text, maxW);
    if (lines.length <= maxLines) return { fs: fs, lines: lines };
  }
  return null;
}

/* 压底：只压字这一块，往画面里侧慢慢淡出；左右铺满，不留竖边 */
function npPtScrim(ctx, y, h, color, alpha, pos) {
  let g;
  if (pos === 'top') {
    g = ctx.createLinearGradient(0, y + h + 110, 0, y);
    g.addColorStop(0, npPtHexA(color, 0));
    g.addColorStop(0.32, npPtHexA(color, alpha * 0.82));
    g.addColorStop(1, npPtHexA(color, alpha));
    ctx.save(); ctx.fillStyle = g;
    ctx.fillRect(0, 0, NP_PT_W, y + h + 110);
    ctx.restore();
  } else {
    g = ctx.createLinearGradient(0, y - 110, 0, y + h);
    g.addColorStop(0, npPtHexA(color, 0));
    g.addColorStop(0.32, npPtHexA(color, alpha * 0.82));
    g.addColorStop(1, npPtHexA(color, alpha));
    ctx.save(); ctx.fillStyle = g;
    ctx.fillRect(0, y - 110, NP_PT_W, h + 110 + 18);
    ctx.restore();
  }
}

/** 照片铺满画布：按短边裁（不压扁、不留白边） */
function npPtDrawCover(ctx, img) {
  const iw = (img && (img.naturalWidth || img.width)) || 0;
  const ih = (img && (img.naturalHeight || img.height)) || 0;
  if (!iw || !ih) return false;
  const s = Math.max(NP_PT_W / iw, NP_PT_H / ih);
  const dw = iw * s, dh = ih * s;
  ctx.drawImage(img, (NP_PT_W - dw) / 2, (NP_PT_H - dh) / 2, dw, dh);
  return true;
}

/**
 * 一句话取到能排的长度：优先整句，超了就按句截；没有句号长句才硬裁。
 * 返回的字就是要排进画面的那行（预览里跟老板手上的稿子对得上）。
 */
function npPtPick(text, maxLen) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  const cap = Math.max(16, Number(maxLen) || NP_PT_TEXT_MAX);
  if (t.length <= cap) return t;
  const parts = t.match(/[^。！？!?；;]+[。！？!?；;]?/g) || [t];
  let out = '';
  for (const p of parts) {
    if ((out + p).trim().length > cap && out) break;
    out += p;
  }
  out = out.trim();
  if (out.length > cap) {
    out = out.slice(0, cap).replace(/[，,、；;。：:]$/, '') + '…';
  }
  return out;
}

/**
 * 排一张：ctx 已按 1024×1280 建好；img 是照片；text 是要排的那行。
 * pos：'bottom'（默认，字放下面）／'top'（字放上面）
 * 返回 { ok, fs, lines, lineH, alpha, contrast, bright, dark, ink, worst, luma, boxY, text }
 */
function npPtCompose(ctx, img, text, pos) {
  const say = String(text || '').replace(/\s+/g, ' ').trim();
  ctx.clearRect(0, 0, NP_PT_W, NP_PT_H);
  if (!npPtDrawCover(ctx, img)) return { ok: false, why: '这张图读不出来' };
  if (!say) return { ok: false, why: '这张还没字可排' };

  const fit = npPtFit(ctx, say, NP_PT_BOX_W, NP_PT_MAX_LINES);
  if (!fit) return { ok: false, why: '字太多，4 行排不下——回「✎ 改这张」把原句改短' };

  const lineH = Math.round(fit.fs * NP_PT_LINE_H);
  const blockH = fit.lines.length * lineH;
  const boxY = pos === 'top' ? 78 : (NP_PT_H - 96 - blockH);
  const boxH = blockH + 10;

  const st = npPtStats(ctx, NP_PT_PAD_X, boxY, NP_PT_BOX_W, boxH);
  const bright = st.avg > 170, dark = st.avg < 90;

  const rows = [];
  for (let i = 0; i < fit.lines.length; i++) {
    rows.push(npPtStats(ctx, NP_PT_PAD_X, boxY + i * lineH, NP_PT_BOX_W, lineH));
  }

  const ink = bright ? '#17181a' : '#ffffff';
  const whiteInk = ink === '#ffffff';
  /* 白字怕亮：取各行里最亮那 10% 的顶点；深字怕暗：取各行里最暗那 10% 的底 */
  const worst = whiteInk ? Math.max.apply(null, rows.map(r => r.p90)) : Math.min.apply(null, rows.map(r => r.p10));
  const inkLum = npPtHexLum(ink);
  const scrimColor = bright ? '#ffffff' : '#0b0b0b';
  const scrimGray = bright ? 255 : 11;

  let alpha = 0, cval = 0;
  /* 压底是从浅到深试出来的：把「底 + 压底」按真算术合成，够了就停，不凭手感 */
  for (const a of [0, .12, .22, .32, .42, .52, .62, .72, .8]) {
    const v = a * scrimGray + (1 - a) * worst;
    cval = npPtContrast(inkLum, npPtRelLum(v, v, v)); alpha = a;
    if (cval >= 4.5) break;
  }

  if (alpha > 0) npPtScrim(ctx, boxY, boxH, scrimColor, alpha, pos);

  ctx.save();
  ctx.font = '600 ' + fit.fs + 'px ' + NP_PT_FAMILY;
  ctx.textBaseline = 'top';
  ctx.fillStyle = ink;
  if (!dark && !bright) { ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 6; }
  fit.lines.forEach((ln, i) => ctx.fillText(ln, NP_PT_PAD_X, boxY + i * lineH));
  ctx.restore();

  return { ok: true, fs: fit.fs, lines: fit.lines.length, lineH: lineH, alpha: alpha, contrast: cval,
           bright: bright, dark: dark, ink: ink, worst: worst, luma: st.avg, boxY: boxY, text: say };
}

/** 建一块 1024×1280 画布并排好（给预览和落档共用） */
function npPtCanvas(img, text, pos) {
  const cv = document.createElement('canvas');
  cv.width = NP_PT_W; cv.height = NP_PT_H;
  const info = npPtCompose(cv.getContext('2d'), img, text, pos === 'top' ? 'top' : 'bottom');
  return { canvas: cv, info: info };
}

function npPtLoad(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => { try { URL.revokeObjectURL(url); } catch (_) {} resolve(img); };
    img.onerror = () => { try { URL.revokeObjectURL(url); } catch (_) {} reject(new Error('这张图读不出来')); };
    img.src = url;
  });
}

function npPtBlob(canvas, q) {
  return new Promise((resolve, reject) => {
    try {
      /* 不用 toBlob：某些环境里它要等一轮合成，同一块画布 toDataURL 几十毫秒就好了 */
      const url = canvas.toDataURL('image/jpeg', Number(q) || 0.92);
      const bin = atob(url.slice(url.indexOf(',') + 1));
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      resolve(new Blob([u8], { type: 'image/jpeg' }));
    } catch (e) { reject(e); }
  });
}

/** 缩略图只缩到 160：排好的那张大图已经单独存了，不再重复编码一遍中等尺寸 */
function npPtThumb(imgOrCanvas, max) {
  const MAX = Math.max(24, Number(max) || 160);
  const iw = (imgOrCanvas.naturalWidth || imgOrCanvas.width) || MAX;
  const ih = (imgOrCanvas.naturalHeight || imgOrCanvas.height) || MAX;
  const sc = Math.min(1, MAX / Math.max(iw, ih));
  const w = Math.max(1, Math.round(iw * sc)), h = Math.max(1, Math.round(ih * sc));
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  cv.getContext('2d').drawImage(imgOrCanvas, 0, 0, w, h);
  return cv.toDataURL('image/jpeg', 0.72);
}
