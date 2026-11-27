const PLAT_LABEL = { xhs: '小红书', douyin: '抖音', channels: '视频号' };

const KIND_LABEL = {
  note_publish: '发笔记',
  acquire: '获客',
  daily_browse: '日常浏览',
  self_test: '自检',
  leads: 'AI 客服',
  relogin: '去登录',
  film: '出片',
  batch_send: '批量发送',
};

const STATE_LABEL = {
  queued: '排队中',
  sent: '执行中',
  done: '已完成',
  failed: '没跑成',
};

function pad(n) {
  return String(n).padStart(2, '0');
}

function fmtTime(ts) {
  if (!ts) return '';
  const d = new Date(Number(ts));
  if (isNaN(d.getTime())) return '';
  return (d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

function fmtAgo(ts) {
  if (!ts) return '';
  const s = Math.floor((Date.now() - Number(ts)) / 1000);
  if (s < 60) return '刚刚';
  if (s < 3600) return Math.floor(s / 60) + ' 分钟前';
  if (s < 86400) return Math.floor(s / 3600) + ' 小时前';
  return Math.floor(s / 86400) + ' 天前';
}

function platNames(list) {
  return (Array.isArray(list) ? list : []).map((p) => PLAT_LABEL[p] || p).join('、');
}

function kindLabel(kind) {
  return KIND_LABEL[kind] || kind;
}

function stateLabel(state) {
  return STATE_LABEL[state] || state || '';
}

function noteStatusClass(st) {
  if (st === '待发' || st === '代发') return 'ok';
  if (st === '草稿') return 'warn';
  return '';
}

module.exports = {
  PLAT_LABEL,
  fmtTime,
  fmtAgo,
  platNames,
  kindLabel,
  stateLabel,
  noteStatusClass,
};
