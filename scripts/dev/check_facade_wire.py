# 🪟 门面笔记批 4 点检 —— 接线与收口（公网那份 web/popup.js）。
# 需求档案：资料/发笔记-门面笔记设计.md（碰撞 #1 / #2 / #3＋批4 清单）
# 这一支只看四件事：
#   ① 档案那行「下一步」状态机认门面篇：没稿→编辑进门面流；有稿没出口→选出口；封面没定→还差封面（⑤ 那一站）；齐了（talk）→还没录给「拿逐句录的链接」、录完给成片预览（2026-10-19 三档改版后的口径）（永不指回写稿/出图/出片那几条线）
#   ② 门面篇不进每周排法（现行口径 2026-10-29 起：没有「自动找位子」那颗钮了）：周排方向表只认知识/引流/案例；档案那格悬停写「不进每周排法，发一次钉住就行」；收口那站只给「📅 自己挑个位子发」，提示去「🗓 笔记规划」勾一天
#   ③ 门面那条横幅（11-04 现行位置＝「复盘 → 📋 选题盘点」顶上）：缺的那格点名「还缺」＋给「✍️ 去建这一篇」；两篇齐了才说「不进每周排法」；置顶状态一颗一色；提纲段名还在数据里。退市契约＝旧「规划页」那块（_diagFacadeHtml／diagRenderPlan／diagStepPlan）与「📌 置顶 / 门面」那串彻底没了，代码 2026-11-04 已删净
#   ④ 「✏️ 编辑」按下去真落在门面那条流上（台上状态切到 facade、页面容器是写稿那一格）
# 本机：node 起一台只用临时账本的服务器（DEMO_DATA_DIR 指 tmp/，绝不碰 server/data/），AI 出口拨到小桩。
# 用法：python3 -X utf8 scripts/dev/check_facade_wire.py
import os
import sys
import time
import socket
import threading
import subprocess
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from _guide_gate import goto_big

sys.stdout.reconfigure(encoding='utf-8')
REPO = Path(__file__).resolve().parents[2]
PORT = 8905
BASE = 'http://127.0.0.1:%d' % PORT
DATA = REPO / 'tmp' / 'facade-wire-check' / 'data'
INTRO_SEGS = ['我是谁', '我天天在干什么', '我能帮你办什么事', '我做事的规矩', '凭什么信我', '你来找我怎么走']
DEAL_SEGS = ['这篇是干什么的', '你最常问我的几件事', '钱怎么算', '什么情况我不接', '怎么找我']
# 2026-11-04 删净的退市件：旧「规划页」那套函数名 + 当时铺在规划页上的三句话
RETIRED = ['_diagFacadeHtml', 'diagRenderPlan', 'diagStepPlan', 'diagPlanBuild', 'diagPlanRestore',
           '_diagMixHtml', '_diagColumnsHtml', '_diagKindName', 'diagRenderReport', 'diagCopyReport',
           '📌 置顶 / 门面', '从已发的案例篇里挑最强', '主页门面两篇']
fails = 0


def retired_leftovers():
    hits = []
    files = []
    for d in ('web', 'extension', 'executor', 'server'):
        for fp in (REPO / d).rglob('*'):
            if not fp.is_file() or fp.suffix not in ('.js', '.html'):
                continue
            if {'_rollback', 'download', 'node_modules', '.git'} & set(fp.parts):
                continue
            files.append(fp)
    for fp in files:
        try:
            t = fp.read_text(encoding='utf-8', errors='ignore')
        except OSError:
            continue
        got = [k for k in RETIRED if k in t]
        if got:
            hits.append('%s: %s' % (fp.relative_to(REPO), '、'.join(got)))
    return hits


def ok(msg):
    print('  PASS ' + msg, flush=True)


def bad(msg):
    global fails
    fails += 1
    print('  FAIL ' + msg, flush=True)


class Stub(BaseHTTPRequestHandler):
    def do_POST(self):
        self.rfile.read(int(self.headers.get('content-length') or 0))
        body = b'{"choices":[{"message":{"content":"{}"}}]}'
        self.send_response(200)
        self.send_header('content-type', 'application/json')
        self.send_header('content-length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *a):
        pass


JS = r'''async () => {
  const miss = [];
  ['npArNext', 'npArGoNext', 'npArDirCell', 'npFacStepDone', 'npDirNewNote', 'npNotesAll', 'npArchiveCoerce',
    'npFacadeSave', 'npFacadeBar', 'switchMainTab'].forEach(k => { if (typeof window[k] !== 'function') miss.push(k); });
  if (typeof NP_DIR_KIND === 'undefined') miss.push('NP_DIR_KIND');
  if (typeof FACADE_OUTLINE === 'undefined') miss.push('FACADE_OUTLINE');
  if (typeof npFacadeOf !== 'function') miss.push('npFacadeOf');
  if (miss.length) return { err: '页面里没有 ' + miss.join(' / '), url: location.href };

  const r = {};
  // ── ① 状态机：拿一篇真建出来的介绍篇当底子，只改档案上那几个字段 ──
  const ni = await npDirNewNote('f', '口播稿', 'intro');
  const nd = await npDirNewNote('f', '长文', 'deal');
  const list = await npNotesAll();
  const base = () => {
    const n = npArchiveCoerce(JSON.parse(JSON.stringify(list.find(x => x.id === ni.id))));
    n.draft = '我是老张，在成都做旧房翻新。';
    return n;
  };
  const COV = { name: '封面·大字压中·1.4s', lay: 'big', cTitle: '', at: 1.4, thumb: 'data:image/jpeg;base64,/9j/4AAQ', url: 'idb:cover:xx' };
  const S = [
    ['没稿', Object.assign(base(), { fSegs: null })],
    ['有稿没出口', Object.assign(base(), { fSegs: [['我是老张'], ['天天在工地']] })],
    ['出口了没封面', Object.assign(base(), { fSegs: [['我是老张']], fGate: 'talk', fCover: null })],
    ['齐了·还没录', Object.assign(base(), { fSegs: [['我是老张']], fGate: 'talk', fCover: COV })],
    ['齐了·录完了', Object.assign(base(), { fSegs: [['我是老张']], fGate: 'talk', fCover: COV, lip: { id: 'l1', route: 'self', state: 'taken' } })],
    ['齐了但归档', Object.assign(base(), { fSegs: [['我是老张']], fGate: 'talk', fCover: COV, status: '已归档' })],
    ['齐了但已发', Object.assign(base(), { fSegs: [['我是老张']], fGate: 'talk', fCover: COV, status: '已发' })],
  ];
  r.nx = S.map(([k, n]) => { const x = npArNext(n, null); return { k, lab: x.lab, to: x.to, dim: !!x.dim, tip: x.tip }; });
  // 承接篇是一篇长文：有稿但还没存成长文＝回那条流走收口；存成长文＝齐了（不逼人选出口、也不问封面）
  const dBase = () => Object.assign(npArchiveCoerce(JSON.parse(JSON.stringify(list.find(x => x.id === nd.id)))),
    { fSegs: [['这篇是干什么的']], fGate: '', fCover: null });
  const dx = npArNext(Object.assign(dBase(), { draft: '来了先看这篇' }), null);
  r.dealNoLong = { to: dx.to, lab: dx.lab, tip: dx.tip };
  const dx2 = npArNext(Object.assign(dBase(), { longform: '来了先看这篇，报价按平方算。' }), null);
  r.dealLong = { to: dx2.to, lab: dx2.lab };
  // 别的方向照旧（没被门面那颗分支带歪）
  const kn = npArchiveCoerce({ id: 'kk', dir: 'k', status: '草稿', form: '图文', voice: '' });
  const cn = npArchiveCoerce({ id: 'cc', dir: 'c', status: '草稿', form: '视频', voice: '' });
  const kx = npArNext(kn, null), cx = npArNext(cn, null);
  r.regress = { k: { lab: kx.lab, to: kx.to }, c: { lab: cx.lab, to: cx.to } };

  // ── ② 不进每周排法（现行口径：周排只认 k/d/c，门面那格只给悬停说明＋收口那颗「自己挑位子」）──
  const strip = (s) => String(s || '').replace(/<[^>]+>/g, '');
  const attr = (s, re) => { const m = String(s || '').match(re); return m ? m[1] : ''; };
  const fHtml = npArDirCell(base());
  const doneHtml = npFacStepDone({ kind: 'intro', title: '我是老张，在成都做旧房翻新', segs: [['我是老张', '天天在工地']], gate: 'talk' });
  r.place = {
    kinds: Object.keys(NP_DIR_KIND).sort().join(','),
    f: { lab: strip(fHtml), tip: attr(fHtml, /title="([^"]*)"/),
         noSlot: attr(fHtml, /title="([^"]*)"/).includes('不进每周排法'),
         pin: attr(fHtml, /title="([^"]*)"/).includes('发一次钉住就行') },
    done: { btn: strip(doneHtml).includes('📅 自己挑个位子发'),
            tip: attr(doneHtml, /npf-todate" title="([^"]*)"/),
            plan: attr(doneHtml, /npf-todate" title="([^"]*)"/).includes('笔记规划')
                  && attr(doneHtml, /npf-todate" title="([^"]*)"/).includes('勾一天') },
    d: strip(npArDirCell(npArchiveCoerce({ id: 'dd', dir: 'd', status: '代发', form: '图文', voice: '' }))),
    i: strip(npArDirCell(npArchiveCoerce({ id: 'ii', dir: 'i', status: '代发', form: '图文', voice: '' }))),
  };

  // ── ③ 门面横幅（现挂「复盘 → 📋 选题盘点」顶上）：只喂四种档案状态看它怎么画 ──
  const txt = (l) => npFacadeBar(l).replace(/<[^>]+>/g, '');
  const cnt = (s, sub) => s.split(sub).length - 1;
  const clone = (n, patch) => Object.assign(JSON.parse(JSON.stringify(n)), patch || {});
  const fac = () => list.filter(n => n.dir === 'f' && (n.fkind === 'intro' || n.fkind === 'deal'));
  const intro = () => fac().find(n => n.fkind === 'intro');
  const deal = () => fac().find(n => n.fkind === 'deal');
  const DAY = 86400000;
  const bNone = txt([]);
  const bOne = txt([clone(intro(), { title: '我是老张，在成都做旧房翻新' })]);
  const bBoth = txt([intro(), deal()]);
  const bPin = txt([clone(intro(), { pinned: true }), deal()]);
  const bOld = txt([intro(), clone(deal(), { status: '已发', statusAt: { '已发': Date.now() - 100 * DAY } })]);
  r.bar = {
    none: { head: bNone.includes('两篇必配，钉在主页顶上'), labs: bNone.includes('个人介绍') && bNone.includes('成交承接'),
            miss: cnt(bNone, '还缺'), go: cnt(bNone, '✍️ 去建这一篇'),
            use: bNone.includes('让人 30 秒知道你是谁') && bNone.includes('省掉来回问'), noSlot: bNone.includes('不进每周排法') },
    one: { miss: cnt(bOne, '还缺'), go: cnt(bOne, '✍️ 去建这一篇'), open: cnt(bOne, '✏️ 编辑这一篇'),
           noSlot: bOne.includes('不进每周排法') },
    both: { miss: cnt(bBoth, '还缺'), open: cnt(bBoth, '✏️ 编辑这一篇'), done: bBoth.includes('两篇齐了'),
            noSlot: bBoth.includes('不进每周排法'), noPin: cnt(bBoth, '还没置顶'),
            pinGo: cnt(bBoth, '📌 去置顶'), fresh: cnt(bBoth, '🔁 照底料重出一版') },
    pin: { ok: cnt(bPin, '✓ 已置顶'), no: cnt(bPin, '还没置顶'), go: cnt(bPin, '📌 去置顶') },
    old: { days: cnt(bOld, '天没动'), refresh: cnt(bOld, '🔁 照底料重出一版'),
           said: Number((bOld.match(/([0-9]+) 天没动/) || [0, 0])[1]) },
  };
  // 提纲段名现在的家＝数据（逐段问那条流拿它问），横幅上不再铺整页说明
  r.outline = {
    labs: [FACADE_OUTLINE.intro.lab, FACADE_OUTLINE.deal.lab],
    introSegs: FACADE_OUTLINE.intro.segs.map(s => s.k),
    dealSegs: FACADE_OUTLINE.deal.segs.map(s => s.k),
    ask: FACADE_OUTLINE.intro.segs.every(s => !!s.ask && !!s.n),
  };
  // 退市契约：旧「规划页」那批函数在页面上真的调不到
  r.retired = ['_diagFacadeHtml', 'diagRenderPlan', 'diagStepPlan', 'diagPlanBuild', 'diagPlanRestore',
    '_diagMixHtml', '_diagColumnsHtml', '_diagKindName', 'diagRenderReport']
    .filter(k => typeof window[k] === 'function');

  // ── ④ 「✏️ 编辑」按下去落在门面那条流上 ──
  await npArGoNext(list.find(x => x.id === ni.id), 'facade');
  await new Promise(res => setTimeout(res, 1200));
  r.landed = {
    mode: typeof _npMode !== 'undefined' ? _npMode : 'no-var',
    idMatch: (typeof _npFac !== 'undefined' && _npFac) ? String(_npFac.arId) === String(ni.id) : false,
    facKind: (typeof _npFac !== 'undefined' && _npFac) ? _npFac.kind : '',
    shown: ['notePublishContent', 'noteArchiveContent'].map(id => { const e = document.getElementById(id); return e ? e.style.display : 'x'; }),
    bodyHasFlow: !!document.getElementById('npFacSteps'),
  };
  switchMainTab('noteArchive');
  return r;
}'''


def main():
    print('── 🪟 门面笔记批 4：下一步状态机 + 不进周排 + 门面横幅 + 落点（公网那份）──', flush=True)
    import shutil
    if DATA.exists():
        shutil.rmtree(DATA)
    DATA.mkdir(parents=True, exist_ok=True)
    stub = ThreadingHTTPServer(('127.0.0.1', 0), Stub)
    threading.Thread(target=stub.serve_forever, daemon=True).start()
    env = dict(os.environ)
    env['DEMO_DATA_DIR'] = str(DATA)
    env['PORT'] = str(PORT)
    env['DEMO_AI_KEY'] = 'check-only'
    env['DEMO_AI_BASE'] = 'http://127.0.0.1:%d/v1' % stub.server_port
    env['DEMO_SIGNUP_MAX'] = '60'
    logf = open(REPO / 'tmp' / 'facade-wire-check.server.log', 'w', encoding='utf-8')
    srv = subprocess.Popen(['node', str(REPO / 'server' / 'dev-server.mjs')], env=env, stdout=logf, stderr=subprocess.STDOUT)
    for _ in range(80):
        try:
            socket.create_connection(('127.0.0.1', PORT), 1).close()
            break
        except OSError:
            time.sleep(0.5)
    else:
        bad('服务器没起来（看 tmp/facade-wire-check.server.log）')
        return
    time.sleep(2)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch(channel='msedge', headless=True)
            page = br.new_context(viewport={'width': 1500, 'height': 950}).new_page()
            errs = []
            page.on('pageerror', lambda e: errs.append(str(e)))
            page.goto(BASE + '/start.html', wait_until='domcontentloaded', timeout=90000)
            page.wait_for_timeout(2500)
            who = page.evaluate('''async (a) => await (await fetch('/api/auth/demo', { method: 'POST',
                headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: a.key }) })).json()''',
                {'key': 'deco'})
            if not who.get('ok'):
                bad('演示号没进上：%r' % (who,))
                br.close()
                return
            goto_big(page, BASE + '/popup.html?mode=big', wait_until='domcontentloaded', timeout=90000)
            page.wait_for_timeout(5000)
            r = page.evaluate(JS)
            shot = REPO / 'tmp' / 'facade-wire-check'
            shot.mkdir(parents=True, exist_ok=True)
            try:
                page.screenshot(path=str(shot / 'after.png'))
            except Exception as e:
                print('  （照片没拍成：%s）' % e, flush=True)
            br.close()
        if isinstance(r, dict) and r.get('err'):
            bad(r['err'])
            return
        if errs:
            bad('页面报错 %d 条：%s' % (len(errs), errs[0][:160]))

        exp = {
            '没稿': ('✏️ 编辑', 'facade'),
            '有稿没出口': ('✏️ 编辑', 'facade'),
            '出口了没封面': ('✏️ 编辑', 'facade'),
            '齐了·还没录': ('🎥 拿逐句录的链接', 'selfnew'),
            '齐了·录完了': ('🎬 成片预览', 'preview'),
            '齐了但归档': ('已归档', ''),
            '齐了但已发': ('👀 预览', 'preview'),
        }
        for row in r['nx']:
            e = exp.get(row['k'])
            if e and (row['lab'], row['to']) == e:
                ok('门面「%s」→ 按钮「%s」落点「%s」：%s' % (row['k'], row['lab'], row['to'] or '—', row['tip'][:38]))
            else:
                bad('门面「%s」状态机不对：lab=%s to=%s（想要 %s）' % (row['k'], row['lab'], row['to'], e))
        if r['nx'][1]['tip'].find('选出口') >= 0 and r['nx'][2]['tip'].find('还差封面') >= 0:
            ok('悬停那句话分别说清「还差选出口」「还差封面（⑤ 那一站挑一帧或传自己的图；字幕没加不拦）」')
        else:
            bad('悬停话不对：%s / %s' % (r['nx'][1]['tip'], r['nx'][2]['tip']))
        if r['dealNoLong']['to'] == 'facade' and '长文' in r['dealNoLong']['tip'] \
                and r['dealLong']['to'] == 'preview' and r['dealLong']['lab'] == '👀 预览':
            ok('承接篇是一篇长文：有稿还没存成长文＝回那条流收口；存成长文＝算齐了（不逼人选出口、也不问封面）')
        else:
            bad('承接篇那格不对：%s / %s' % (r['dealNoLong'], r['dealLong']))
        if r['regress']['k'] == {'lab': '✏️ 编辑', 'to': 'write'} \
                and r['regress']['c'] == {'lab': '📚 去挑素材', 'to': 'libpick'}:
            ok('知识那条老路照旧（✏️ 编辑 → 写稿）；案例那条是现行那颗「📚 去挑素材」——都没被门面分支带歪')
        else:
            bad('回归：知识 %s / 案例 %s' % (r['regress']['k'], r['regress']['c']))

        if r['place']['kinds'] == 'c,d,k':
            ok('每周排法的方向表只认知识 / 引流 / 案例（门面与 IP 玩法都进不去）')
        else:
            bad('方向表多了人：%s' % r['place']['kinds'])
        if r['place']['f']['lab'] == '🪟 介绍' and r['place']['f']['noSlot'] and r['place']['f']['pin']:
            ok('档案那格叫「🪟 介绍」，悬停说清「不进每周排法，发一次钉住就行」（%s）' % r['place']['f']['tip'][:26])
        else:
            bad('档案格说明不对：%s' % r['place']['f'])
        if r['place']['done']['btn'] and r['place']['done']['plan']:
            ok('收口那站给的是「📅 自己挑个位子发」，点明到「🗓 笔记规划」勾一天（%s）' % r['place']['done']['tip'][:30])
        else:
            bad('收口那颗位子钮不对：%s' % r['place']['done'])
        if '不进每周排法' not in r['place']['d'] and ('引流' in r['place']['d'] or '🎭' in r['place']['d']):
            ok('引流篇那格照旧（%s）' % r['place']['d'][:18])
        else:
            bad('引流篇那格被带歪：%s' % r['place']['d'])
        if '不进每周排法' not in r['place']['i']:
            ok('IP 玩法篇那格没被门面那句话污染（%s）' % r['place']['i'][:18])
        else:
            bad('IP 篇那格变了：%s' % r['place']['i'])

        bt = r['bar']
        if bt['none']['head'] and bt['none']['labs'] and bt['none']['miss'] == 2 and bt['none']['go'] == 2 \
                and bt['none']['use'] and not bt['none']['noSlot']:
            ok('横幅·两格都缺：两格各标「还缺」＋各一颗「✍️ 去建这一篇」，每格带一句用途；这时候不说「不进每周排法」')
        else:
            bad('横幅·两格都缺不对：%s' % bt['none'])
        if bt['one']['miss'] == 1 and bt['one']['go'] == 1 and bt['one']['open'] == 1 and not bt['one']['noSlot']:
            ok('横幅·只差一格：建好的给「✏️ 编辑这一篇」，缺的那格仍点名「还缺」')
        else:
            bad('横幅·一格不对：%s' % bt['one'])
        if bt['both']['miss'] == 0 and bt['both']['open'] == 2 and bt['both']['done'] and bt['both']['noSlot'] \
                and bt['both']['noPin'] == 2 and bt['both']['pinGo'] == 2 and bt['both']['fresh'] == 0:
            ok('横幅·两篇齐了才说收口那句（不进每周排法）＋各给「📌 去置顶」，新篇不催翻新')
        else:
            bad('横幅·齐了那格不对：%s' % bt['both'])
        if bt['pin']['ok'] == 1 and bt['pin']['no'] == 1 and bt['pin']['go'] == 1:
            ok('置顶状态一颗一色：钉过标「✓ 已置顶」且收起那颗去置顶钮，没钉的照旧「还没置顶」')
        else:
            bad('置顶状态不对：%s' % bt['pin'])
        if bt['old']['days'] == 1 and bt['old']['refresh'] == 1 and bt['old']['said'] >= 90:
            ok('满 90 天才催翻新：这次标「已 %s 天没动」＋给「🔁 照底料重出一版」' % bt['old']['said'])
        else:
            bad('翻新那格不对：%s' % bt['old'])
        ol = r['outline']
        if ol['labs'] == ['个人介绍', '成交承接'] and ol['introSegs'] == INTRO_SEGS and ol['dealSegs'] == DEAL_SEGS and ol['ask']:
            ok('两份提纲的段名还在数据里（介绍 6 段＋承接 5 段，逐段带问法）——摊在那条流里逐段问，不铺在横幅上')
        else:
            bad('提纲数据不全：%s' % ol)
        if not r['retired']:
            ok('旧「规划页」那 9 个函数页面上真调不到（退市）')
        else:
            bad('退市函数还在页面上：%s' % r['retired'])
        left = retired_leftovers()
        if not left:
            ok('代码层也净：web／extension／executor／server 全扫，旧规划页函数名＋三句旧文案 0 处（回滚快照除外）')
        else:
            bad('退市件还留在代码里：%s' % '；'.join(left))

        ld = r['landed']
        if ld['mode'] == 'facade' and ld['idMatch'] and ld['facKind'] == 'intro' \
                and ld['shown'] == ['', 'none'] and ld['bodyHasFlow']:
            ok('按「✏️ 编辑」真落进门面那条流：台上停在这一篇（%s）、容器是写稿那一格、步进条已搭好' % ld['facKind'])
        else:
            bad('落点不对：%s' % ld)
    finally:
        srv.terminate()
        logf.close()
    print('── 结果：%s ──' % ('全过' if not fails else '%d 条没过' % fails), flush=True)
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
