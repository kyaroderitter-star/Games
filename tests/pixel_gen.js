// Node test for the Pixel generator + solver. Usage: node tests/pixel_gen.js [seedsPerDifficulty]
const fs = require('fs'), path = require('path');
global.window = global;
eval(fs.readFileSync(path.join(__dirname, '../js/core.js'), 'utf8'));
eval(fs.readFileSync(path.join(__dirname, '../js/games/pixel.js'), 'utf8'));
const P = window.Pauze, g = P.byId.pixel, L = g._logic;
const N = +process.argv[2] || 300;
let fail = 0;
const bad = (m) => { fail++; console.log('FAIL', m); };
const verify = (pz, tag) => {
  const cl = L.cluesOf(pz.w, pz.h, pz.sol);
  if (JSON.stringify(cl.rows) !== JSON.stringify(pz.rows) || JSON.stringify(cl.cols) !== JSON.stringify(pz.cols)) bad(tag + ' clues mismatch');
  const n = g.solve({ w: pz.w, h: pz.h, rows: pz.rows, cols: pz.cols });
  if (n !== 1) bad(tag + ' solutions=' + n);
  if (!L.lineRounds(pz)) bad(tag + ' not line-solvable');
  if (pz.colors.some((c, i) => !!c !== !!pz.sol[i])) bad(tag + ' colours');
};
// 1. dailies over a year: determinism, uniqueness, repeat distance
for (const d of [1, 2, 3]) {
  let worst = 0, sum = 0;
  const seen = new Map(), gaps = [];
  for (let k = 0; k < 365; k++) {
    const date = P.addDays('2026-12-01', k);
    if (P.difficulty(date) !== d) continue;
    const seed = 'pauze:pixel:' + date;
    const t0 = performance.now();
    const pz = g.generate(seed, d);
    const ms = performance.now() - t0;
    worst = Math.max(worst, ms); sum += ms;
    verify(pz, seed);
    const again = g.generate(seed, d);
    if (again.solution !== pz.solution || again.name !== pz.name) bad(seed + ' not deterministic');
    const exp = d === 3 ? 15 : 10;
    if (pz.w !== exp) bad(seed + ' size ' + pz.w);
    if (seen.has(pz.name)) gaps.push(k - seen.get(pz.name));
    seen.set(pz.name, k);
  }
  console.log(`daily d${d}: distinct=${seen.size} min repeat gap=${gaps.length ? Math.min(...gaps) : '-'} days, worst ${worst.toFixed(1)}ms`);
}
// 2. practice seeds
for (const d of [1, 2, 3]) {
  let worst = 0, sum = 0, pats = 0, mir = 0;
  const names = new Set();
  for (let k = 0; k < N; k++) {
    const seed = 'oefen:pixel:t' + k;
    const t0 = performance.now();
    const pz = g.generate(seed, d);
    const ms = performance.now() - t0;
    worst = Math.max(worst, ms); sum += ms;
    verify(pz, seed + '/' + d);
    if (pz.kind === 'pat') { pats++; const exp = [8, 10, 15][d - 1]; if (pz.w !== exp) bad('pattern size'); }
    if (String(pz.id).includes('m')) mir++;
    names.add(pz.name + pz.solution);
    if (g.generate(seed, d).solution !== pz.solution) bad(seed + ' practice not deterministic');
  }
  console.log(`practice d${d}: ${N} seeds, patterns ${pats}, mirrored ${mir}, distinct ${names.size}, avg ${(sum / N).toFixed(1)}ms worst ${worst.toFixed(1)}ms`);
  if (worst > 400) bad('too slow d' + d);
}
// 3. pattern generator directly
for (const size of [8, 10, 15]) {
  let worst = 0, sum = 0, nulls = 0;
  const uniq = new Set();
  for (let k = 0; k < N; k++) {
    const t0 = performance.now();
    const pz = L.patternPuzzle('p' + size + ':' + k, size);
    const ms = performance.now() - t0;
    worst = Math.max(worst, ms); sum += ms;
    if (!pz) { nulls++; continue; }
    verify(pz, 'pattern ' + size + ':' + k);
    uniq.add(Array.from(pz.sol).join(''));
  }
  console.log(`pattern ${size}x${size}: ${N} seeds, failed ${nulls}, distinct ${uniq.size}, avg ${(sum / N).toFixed(1)}ms worst ${worst.toFixed(1)}ms`);
  if (nulls) bad('pattern nulls ' + size);
  if (worst > 400) bad('pattern too slow ' + size);
}
// 4. solver sanity: an ambiguous puzzle gives 2
const amb = { w: 2, h: 2, rows: [[1], [1]], cols: [[1], [1]] };
if (g.solve(amb) !== 2) bad('ambiguous 2x2 should give 2');
console.log(fail ? fail + ' FAILURES' : 'ALL OK');
process.exit(fail ? 1 : 0);
