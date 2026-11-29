// 镜像前先看「对方有、我没有」的定义——和 scripts/prepush-guard.js 同一把尺，只是拿本机两份文件比
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const RE = [
  /\bfunction\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/g,
  /\b(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=/g,
  /\bid="([A-Za-z][A-Za-z0-9_-]{2,})"/g,
  /\.([a-z][a-z0-9]*(?:-[a-z0-9]+){1,})\s*\{/g,
  /^\s*([A-Za-z_$][A-Za-z0-9_$]*)\s*[:(]\s*(?:function|\()/gm,
  /^\s{2}([a-z][a-z0-9_]{2,})\s*:\s*\{/gm,
  /\b(?:id|key)\s*:\s*'([a-z][a-z0-9_-]{3,})'/g,
];
const defs = (t) => {
  const s = new Set();
  for (const re of RE) { re.lastIndex = 0; let m; while ((m = re.exec(t))) s.add(m[1]); }
  return s;
};
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
let bad = 0;
for (const pair of process.argv.slice(2)) {
  const [src, dst] = pair.split('=');
  const a = read(src), b = read(dst);
  const lost = [...defs(b)].filter((n) => !a.includes(n)).sort();
  console.log((lost.length ? '⚠  ' : '✓  ') + dst + ' ← ' + src + (lost.length ? '：对方独有 ' + lost.length + ' 个 → ' + lost.slice(0, 40).join(', ') : ''));
  if (lost.length) bad++;
}
process.exit(bad ? 2 : 0);
