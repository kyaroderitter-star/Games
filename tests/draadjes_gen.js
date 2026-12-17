// node tests/draadjes_gen.js [seeds]  — generator timing, validity and uniqueness checks
const fs = require('fs'), path = require('path');
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '../js/core.js'), 'utf8'));
let core = null, mod = null;
window.__DRAADJES_TEST = (c) => (core = c);
window.Pauze.register = (g) => (mod = g);
eval(fs.readFileSync(path.join(__dirname, '../js/games/draadjes.js'), 'utf8'));
const gen = (mod && mod.generate) || core.generate, solve = (mod && mod.solve) || core.solve;
const S = +process.argv[2] || 150;
let fail = 0;
function validate(pz) {
  const N = pz.w * pz.h, seen = new Int8Array(N);
  if (pz.sol.length !== pz.pairs.length) return 'sol count';
  for (let c = 0; c < pz.sol.length; c++) {
    const p = pz.sol[c];
    if (p.length < 3) return 'short path';
    if (p[0] !== pz.pairs[c][0] || p[p.length - 1] !== pz.pairs[c][1]) return 'endpoints';
    for (let i = 0; i < p.length; i++) {
      if (seen[p[i]]) return 'overlap'; seen[p[i]] = 1;
      if (i) { const a = p[i - 1], b = p[i]; const ok = (Math.abs(a - b) === 1 && ((a / pz.w) | 0) === ((b / pz.w) | 0)) || Math.abs(a - b) === pz.w; if (!ok) return 'not adjacent'; }
    }
  }
  for (let i = 0; i < N; i++) if (!seen[i]) return 'uncovered';
  return null;
}
for (const d of [1, 2, 3]) {
  const times = [], sizes = {}, ks = {}, att = [];
  const layouts = new Set();
  for (let s = 0; s < S; s++) {
    const t0 = process.hrtime.bigint();
    const pz = gen('test-' + s, d);
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    times.push(ms);
    if (!pz) { console.log('FAIL null', d, s); fail++; continue; }
    const v = validate(pz); if (v) { console.log('FAIL', v, d, s); fail++; }
    const c = solve({ w: pz.w, h: pz.h, pairs: pz.pairs }); if (c !== 1) { console.log('FAIL not unique', d, s, c); fail++; }
    const again = gen('test-' + s, d); if (JSON.stringify(again) !== JSON.stringify(pz)) { console.log('FAIL nondeterministic', d, s); fail++; }
    sizes[pz.w] = (sizes[pz.w] || 0) + 1; ks[pz.pairs.length] = (ks[pz.pairs.length] || 0) + 1; att.push(pz.attempts);
    layouts.add(JSON.stringify(pz.pairs.map((p) => p.slice().sort((a, b) => a - b)).sort()));
  }
  times.sort((a, b) => a - b);
  console.log(`d${d}: n=${S} avg ${(times.reduce((a, b) => a + b, 0) / S).toFixed(1)}ms p50 ${times[S >> 1].toFixed(1)} p95 ${times[Math.floor(S * 0.95)].toFixed(1)} max ${times[S - 1].toFixed(1)}ms | sizes ${JSON.stringify(sizes)} pairs ${JSON.stringify(ks)} | attempts avg ${(att.reduce((a, b) => a + b, 0) / att.length).toFixed(1)} max ${Math.max(...att)} | distinct ${layouts.size}`);
}
console.log(fail ? 'FAILURES: ' + fail : 'ALL OK');
process.exit(fail ? 1 : 0);
