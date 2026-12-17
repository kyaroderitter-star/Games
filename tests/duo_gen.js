// node tests/duo_gen.js [N] — generator timing, uniqueness, determinism, grading stats for Duo.
const path = require('path');
global.window = {};
require(path.join(__dirname, '../js/core.js'));
const P = window.Pauze;
global.Pauze = P;
require(path.join(__dirname, '../js/games/duo.js'));
const g = P.byId.duo, E = g._engine;
const N = +process.argv[2] || 300;
let fail = 0;
function check(cond, msg) { if (!cond) { fail++; console.log('FAIL', msg); } }

function validFull(pz, s) {
  const n = pz.n, h = n / 2;
  for (let r = 0; r < n; r++) {
    let a = 0, b = 0;
    for (let c = 0; c < n; c++) { a += s[r * n + c]; b += s[c * n + r]; }
    if (a !== h || b !== h) return false;
    for (let c = 0; c + 2 < n; c++) {
      if (s[r * n + c] === s[r * n + c + 1] && s[r * n + c] === s[r * n + c + 2]) return false;
      if (s[c * n + r] === s[(c + 1) * n + r] && s[c * n + r] === s[(c + 2) * n + r]) return false;
    }
  }
  for (const [a, b, t] of pz.marks) if ((s[a] !== s[b]) !== !!t) return false;
  for (let i = 0; i < n * n; i++) if (pz.givens[i] >= 0 && pz.givens[i] !== s[i]) return false;
  return true;
}

const sigs = new Set();
for (const d of [1, 2, 3]) {
  let tMax = 0, tSum = 0, gSum = 0, mSum = 0, l1 = 0, eqSum = 0;
  for (let k = 0; k < N; k++) {
    const seed = 'pauze:duo:test' + k;
    const t0 = process.hrtime.bigint();
    const pz = g.generate(seed, d);
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    tMax = Math.max(tMax, ms); tSum += ms;
    check(pz.n === (d === 3 ? 8 : 6), 'size ' + d);
    check(g.solve(pz) === 1, 'unique ' + seed + ' d' + d);
    check(validFull(pz, pz.sol), 'solution valid ' + seed);
    const lv = E.logicSolve(pz, d === 1 ? 1 : 2);
    check(lv.solved, 'logic-solvable ' + seed + ' d' + d);
    if (E.logicSolve(pz, 1).solved) l1++;
    gSum += pz.givens.filter((v) => v >= 0).length;
    mSum += pz.marks.length;
    eqSum += pz.marks.filter((m) => !m[2]).length;
    sigs.add(d + ':' + pz.givens.join(',') + '|' + JSON.stringify(pz.marks));
    if (k < 20) {
      const again = g.generate(seed, d);
      check(JSON.stringify(again) === JSON.stringify(pz), 'deterministic ' + seed);
    }
  }
  console.log(`d${d}: ${N} seeds  avg ${(tSum / N).toFixed(1)} ms  max ${tMax.toFixed(1)} ms  givens avg ${(gSum / N).toFixed(1)}  marks avg ${(mSum / N).toFixed(1)} (= ${(eqSum / N).toFixed(1)})  L1-solvable ${l1}/${N}`);
}
check(sigs.size === 3 * N, 'all puzzles distinct: ' + sigs.size);
console.log('distinct puzzles', sigs.size, '/', 3 * N);
console.log(fail ? fail + ' FAILURES' : 'ALL OK');
// line-step histogram
for (const d of [2, 3]) {
  const h = {};
  for (let k = 0; k < 200; k++) { const pz = g.generate('h' + k, d); const ls = E.logicSolve(pz, 2).lineSteps; h[ls] = (h[ls] || 0) + 1; }
  console.log('d' + d + ' lineSteps histogram', JSON.stringify(h));
}
process.exit(fail ? 1 : 0);
