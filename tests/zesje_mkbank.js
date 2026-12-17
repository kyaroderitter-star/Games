// Build the packed template bank for Zesje from offline search output files.
// Usage: node tests/zesje_mkbank.js <dir-with-bank*_<sym>.txt>
global.window = {};
require('../js/core.js');
require('../js/games/zesje.js');
const I = window.Pauze.byId.zesje._internals;
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const SY = ['rot180', 'mirrorLR', 'mirrorTB', 'diag', 'rot90', 'none'];
const WANT = { 2: { rot180: 30, mirrorLR: 24, mirrorTB: 24, diag: 30, rot90: 12, none: 26 }, 3: { rot180: 36, mirrorLR: 14, mirrorTB: 16, diag: 36, rot90: 6, none: 40 } };
const pack = (g) => { let s = ''; for (let i = 0; i < 36; i += 2) s += B64[g[i] * 7 + g[i + 1]]; return s; };
const relabel = (g) => { const lab = [0]; let k = 0; return g.map((v) => (v ? lab[v] || (lab[v] = ++k) : 0)); };
const out = { 2: {}, 3: {} };
for (const s of SY) {
  const seen = new Map();
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('_' + s + '.txt'))) {
    for (const l of fs.readFileSync(path.join(dir, f), 'utf8').trim().split('\n')) {
      if (l.length !== 36) continue;
      const g = [...l].map(Number);
      const key = I.canon(g);
      if (!seen.has(key)) seen.set(key, g);
    }
  }
  const all = [...seen.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((e) => e[1]);
  const d2 = [], d3 = [];
  for (const g of all) {
    const gr = I.grade(g), c = g.filter(Boolean).length;
    if (!gr.ok || I.countSolutions(g, 2) !== 1) continue;
    const adv = gr.l2 + gr.l3;
    if (gr.level === 2 && adv <= 2 && c >= 12 && c <= 14) d2.push(g);
    else if (c >= 9 && c <= 12 && (adv >= 2 || gr.level === 3)) d3.push(g);
  }
  const take = (arr, n) => { if (arr.length <= n) return arr; const r = []; for (let k = 0; k < n; k++) r.push(arr[Math.floor((k * arr.length) / n)]); return r; };
  out[2][s] = take(d2, WANT[2][s]).map((g) => pack(relabel(g))).join('');
  out[3][s] = take(d3, WANT[3][s]).map((g) => pack(relabel(g))).join('');
  console.error(s, 'unique classes', all.length, 'd2', d2.length, '->', out[2][s].length / 18, 'd3', d3.length, '->', out[3][s].length / 18);
}
console.log('  const BANK = ' + JSON.stringify(out, null, 0).replace(/"(\w+)":/g, '$1:').replace(/"/g, "'") + ';');
