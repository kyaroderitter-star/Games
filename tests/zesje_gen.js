// Generator / solver test for Zesje. Usage: node tests/zesje_gen.js [seedsPerDifficulty]
global.window = {};
require('../js/core.js');
require('../js/games/zesje.js');
const P = window.Pauze, g = P.byId.zesje;
const N = +process.argv[2] || 300;
let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };

function valid(sol) {
  const units = [];
  for (let r = 0; r < 6; r++) units.push([0, 1, 2, 3, 4, 5].map((c) => r * 6 + c));
  for (let c = 0; c < 6; c++) units.push([0, 1, 2, 3, 4, 5].map((r) => r * 6 + c));
  for (let b = 0; b < 6; b++) { const r0 = (b >> 1) * 2, c0 = (b & 1) * 3, u = []; for (let r = r0; r < r0 + 2; r++) for (let c = c0; c < c0 + 3; c++) u.push(r * 6 + c); units.push(u); }
  return units.every((u) => new Set(u.map((i) => sol[i])).size === 6 && u.every((i) => sol[i] >= 1 && sol[i] <= 6));
}

for (const d of [1, 2, 3]) {
  const times = [], clues = [], tries = [], syms = {}, l2 = [], seen = new Set();
  let lvl = {};
  for (let s = 0; s < N; s++) {
    const seed = 'pauze:zesje:test-' + d + '-' + s;
    const t0 = process.hrtime.bigint();
    const p = g.generate(seed, d);
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
    const p2 = g.generate(seed, d);
    ok(p2.givens.join('') === p.givens.join(''), 'deterministic ' + seed);
    ok(valid(p.solution), 'solution valid ' + seed);
    ok(p.givens.every((v, i) => !v || v === p.solution[i]), 'givens match solution ' + seed);
    ok(g.solve(p) === 1, 'unique ' + seed);
    const gr = g._grade(p.givens);
    ok(gr.ok, 'logically solvable ' + seed);
    if (d === 1) ok(gr.level === 1, 'd1 singles only ' + seed);
    if (d === 2) ok(gr.level === 2 && gr.l2 >= 1, 'd2 needs pair/pointing ' + seed);
    if (d === 3) ok(gr.l2 + gr.l3 >= 2 || gr.level === 3, 'd3 needs advanced ' + seed);
    clues.push(p.clues); tries.push(p.tries); l2.push(gr.l2 + gr.l3);
    syms[p.sym] = (syms[p.sym] || 0) + 1;
    lvl[gr.level] = (lvl[gr.level] || 0) + 1;
    seen.add(p.givens.join(''));
  }
  times.sort((a, b) => a - b);
  const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(2);
  console.log(`d${d}: n=${N} time avg ${avg(times)}ms median ${times[N >> 1].toFixed(1)}ms p99 ${times[Math.floor(N * 0.99)].toFixed(1)}ms max ${times[N - 1].toFixed(1)}ms | clues ${Math.min(...clues)}-${Math.max(...clues)} avg ${avg(clues)} | tries avg ${avg(tries)} max ${Math.max(...tries)} | adv steps avg ${avg(l2)} | levels ${JSON.stringify(lvl)} | syms ${JSON.stringify(syms)} | distinct ${seen.size}`);
}
// solve() edge cases
ok(g.solve(new Array(36).fill(0)) === 2, 'empty grid has many solutions');
const bad = new Array(36).fill(0); bad[0] = 1; bad[1] = 1;
ok(g.solve(bad) === 0, 'contradiction has 0 solutions');
console.log(fail ? fail + ' failures' : 'ALL OK');
process.exitCode = fail ? 1 : 0;
