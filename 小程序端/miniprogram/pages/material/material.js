const api = require('../../utils/api');
const frames = require('../../utils/frames');

function secsText(s) {
  const n = Math.max(0, Math.round(Number(s) || 0));
  if (n < 60) return n + ' 秒';
  return Math.floor(n / 60) + ' 分 ' + (n % 60) + ' 秒';
}

function buildSegs(list) {
  return (list || []).map((s, i) => ({
    i: i,
    name: String(s.name || ('第 ' + (i + 1) + ' 段')).slice(0, 24),
    cat: s.cat || '',
    catName: s.catName || '',
    a: Number(s.a) || 0,
    b: Number(s.b) || 0,
    secs: Math.max(1, Math.round(Number(s.secs) || 0)),
    range: secsText(s.a) + ' 起 · ' + secsText(s.secs),
    desc: s.desc || '',
    tags: s.tags || [],
    on: true,
  }));
}

/* 没开 88 通道（或服务器认段失败）时的兜底：按时间平均切几段，段名靠客户自己认 */
function localCut(dur) {
  const n = Math.max(2, Math.min(6, Math.round(dur / 8)));
  const step = dur / n;
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = i * step;
    out.push({
      i: i,
      name: '第 ' + (i + 1) + ' 段',
      cat: '',
      catName: '',
      a: Math.round(t * 10) / 10,
      b: Math.round((t + step) * 10) / 10,
      secs: Math.max(1, Math.round(step)),
      range: secsText(t) + ' 起 · ' + secsText(step),
      desc: '',
      tags: [],
      on: true,
    });
  }
  return out;
}

function quotaText(q) {
  if (!q) return '';
  if (q.unlimited) return '不限量';
  if (q.left != null) return '本月还能写 ' + q.left + ' 篇（共 ' + q.cap + '）';
  return '';
}

Page({
  data: {
    loading: true,
    err: '',
    laneText: '',
    quotaText: '',
    src: '',
    durText: '',
    stepText: '',
    segs: [],
    picked: 0,
    colName: '',
    out: null,
    busy: false,
    manual: false,
  },

  onLoad() {
    this._job = frames.newJob();
    this.load();
  },

  onPullDownRefresh() {
    this.load(true);
  },

  load(refresh) {
    if (this._loading) return;
    this._loading = true;
    this.setData({ loading: !this.data.src, err: '' });
    api.ensureLogin().then((ok) => {
      if (!ok) return null;
      return api.call('/api/mp/home', {});
    }).then((r) => {
      if (!r) return;
      if (!r.ok) throw r;
      const acc = r.account || {};
      this._tone = acc.tone || 'plain';
      this.setData({
        loading: false,
        err: '',
        laneText: (acc.mp88 && acc.mp88.text) || '',
      });
    }).catch((e) => {
      if (api.authFail(e)) return;
      this.setData({ loading: false, err: (e && e.error) || '没读到状态，下拉再试' });
    }).then(() => {
      this._loading = false;
      if (refresh) wx.stopPullDownRefresh();
    });
  },

  chooseVideo() {
    if (this.data.busy) return;
    const one = (src, dur) => {
      if (!src) return;
      this._job = frames.newJob();
      this._dur = Math.max(0, Number(dur) || 0);
      if (!(this._dur > 0)) {
        wx.getVideoInfo({
          src: src,
          success: (r) => { this._dur = Math.max(0, Number((r && r.duration) || 0)); this.setData({ durText: secsText(this._dur) }); },
          fail: () => this.setData({ durText: '' }),
        });
      }
      this.setData({
        src: src, durText: secsText(this._dur), segs: [], out: null, err: '',
        manual: false, picked: 0,
      });
      this.cut();
    };
    if (wx.chooseMedia) {
      wx.chooseMedia({
        count: 1,
        mediaType: ['video'],
        sourceType: ['album'],
        maxDuration: 60,
        success: (res) => {
          const f = (res.tempFiles || [])[0] || {};
          one(f.tempFilePath, f.duration);
        },
        fail: (e) => {
          const msg = String((e && e.errMsg) || '');
          if (msg.indexOf('cancel') < 0) this.setData({ err: '没选中视频——相册权限要给一下' });
        },
      });
      return;
    }
    wx.chooseVideo({
      sourceType: ['album'],
      compressed: false,
      maxDuration: 60,
      success: (res) => one(res.tempFilePath, res.duration),
      fail: () => this.setData({ err: '没选中视频——相册权限要给一下' }),
    });
  },

  /* 抽帧 → 分批上送 → 问好了没；全程把进度写在 stepText 上 */
  async cut() {
    if (!this.data.src) {
      api.toast('先选一条视频');
      return;
    }
    if (this.data.busy) return;
    if (this._tone === 'plain') {
      this.fallbackCut('这个号还没开通，自动认段用不了', 'no-tone');
      return;
    }
    this.setData({ busy: true, err: '', stepText: '在手机上抽画面…', segs: [], out: null, manual: false });
    let r = null;
    try {
      r = await frames.run({
        page: this,
        job: this._job,
        src: this.data.src,
        onProgress: (p) => {
          if (p.stage === 'cut') this.setData({ stepText: '在手机上抽画面 ' + p.done + '/' + p.total + (p.miss ? '（' + p.miss + ' 张没解出来）' : '') });
          else if (p.stage === 'send') this.setData({ stepText: '第 ' + p.done + '/' + p.total + ' 批画面递上去了' });
          else if (p.stage === 'tag') this.setData({ stepText: '服务器在看画面认段…' });
        },
      });
    } catch (e) {
      if (api.authFail(e)) { this.setData({ busy: false, stepText: '' }); return; }
      this.fallbackCut(String((e && e.error) || '这一条没认成'), e && e.code);
      return;
    }
    this.setData({ busy: false, stepText: '' });
    if (r.state === 'fail') {
      this.fallbackCut(r.error || '服务器没认出段来', '');
      return;
    }
    const segs = buildSegs(r.segs);
    if (!segs.length) {
      this.fallbackCut('这条没认出段来——先自己按时间切', '');
      return;
    }
    this.setData({ segs: segs, picked: segs.length, err: r.partial ? '有几段没认全，剩下的按时间切了' : '' });
  },

  /* 认段没走成：不空手待着——本地按时间切，稿子照样能出（口径由账号定，服务器那口会拦） */
  fallbackCut(msg, code) {
    const dur = this._dur || 0;
    if (!(dur > 1)) {
      this.setData({ err: msg, manual: false });
      return;
    }
    const segs = localCut(dur);
    this.setData({
      segs: segs,
      picked: segs.length,
      manual: true,
      err: msg + (code === 'no-tone' ? '（没开通 88 只能自己按时间挑段）' : ''),
    });
  },

  onColName(e) {
    this.setData({ colName: e.detail.value });
  },

  toggleSeg(e) {
    const i = Number(e.currentTarget.dataset.i);
    const segs = this.data.segs.map((s) => (s.i === i ? Object.assign({}, s, { on: !s.on }) : s));
    this.setData({ segs: segs, picked: segs.filter((s) => s.on).length });
  },

  async genDraft() {
    if (this.data.busy) return;
    const chosen = this.data.segs.filter((s) => s.on).map((s) => ({
      cat: s.cat, catName: s.catName, name: s.name, desc: s.desc, tags: s.tags, secs: s.secs,
    }));
    if (!chosen.length) {
      api.toast('至少勾一段');
      return;
    }
    this.setData({ busy: true, err: '', stepText: '在写这一条…' });
    try {
      const r = await api.call('/api/mp/draft', {
        segs: chosen,
        colName: this.data.colName,
      });
      if (!r || !r.ok) throw Object.assign({ error: (r && r.error) || '没写成' }, r || {});
      this.setData({
        busy: false,
        stage: '',
        stepText: '',
        err: '',
        quotaText: quotaText(r.quota) || this.data.quotaText,
        out: {
          title: r.title || (r.titles && r.titles[0]) || '',
          titles: r.titles || [],
          tags: r.tags || [],
          text: r.text || '',
          script: r.script || [],
          sayText: (r.script || []).filter(Boolean).join('\n'),
          src: r.src || '',
          doorSay: r.doorSay || '',
        },
      });
    } catch (e) {
      if (api.authFail(e)) { this.setData({ busy: false }); return; }
      this.setData({ busy: false, stepText: '', err: (e && e.error) || '没写成，再来一次' });
    }
  },

  useTitle(e) {
    const out = this.data.out;
    if (!out) return;
    const t = out.titles[Number(e.currentTarget.dataset.i)];
    if (!t) return;
    this.setData({ out: Object.assign({}, out, { title: t }) });
  },

  copyText(e) {
    const text = String((e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.v) || '');
    if (!text) return;
    wx.setClipboardData({ data: text, success: () => api.toast('已复制，去小红书粘贴发') });
  },
});