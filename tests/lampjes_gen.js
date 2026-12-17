// Node test for the Lampjes generator + solver. Usage: node tests/lampjes_gen.js [seedsPerDifficulty]
const fs = require('fs');
const path = require('path');
global.window = global;
eval(fs.readFileSync(path.join(__dirname, '../js/core.js'), 'utf8'));
eval(fs.readFileSync(path.join(__dirname, '../js/games/lampjes.js'), 'utf8'));
const g = window.Pauze.byId.lampjes;
const L = g._logic;
const SEEDS = +process.argv[2] || 200;
let fail = 0;
const bad = (m) => { fail++; console.log('FAIL', m); };

function validSolution(p, lamps) {
  const { n, cells } = p;
  const A = L.analyze(n, cells);
  const set = new Set(lamps);
  for (const s of A.segs) if (s.filter((i) => set.has(i)).length > 1) return 'two lamps see each other';
  for (const i of A.whites) {
    if (!A.segs[A.hs[i]].some((j) => set.has(j)) && !A.segs[A.vs[i]].some((j) => set.has(j))) return 'dark cell ' + i;
  }
  for (const [w, v, adj] of A.nums) if (adj.filter((j) => set.has(j)).length !== v) return 'number wrong at ' + w;
  for (const i of lamps) if (cells[i] !== -2) return 'lamp on wall';
  return null;
}

for (const d of [1, 2, 3]) {
  const times = [], tries = [], sizes = {}, syms = {}, styles = {}, nums = [], whitesFrac = [];
  const layouts = new Set();
  for (let k = 0; k < SEEDS; k++) {
    const seed = 'pauze:lampjes:test' + k;
    const t0 = process.hrtime.bigint();
    const p = g.generate(seed, d);
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    times.push(ms);
    tries.push(p.tries);
    sizes[p.n] = (sizes[p.n] || 0) + 1;
    syms[p.sym] = (syms[p.sym] || 0) + 1;
    styles[p.style] = (styles[p.style] || 0) + 1;
    nums.push(p.numbers / p.cells.filter((c) => c !== -2).length);
    whitesFrac.push(p.cells.filter((c) => c === -2).length / p.cells.length);
    layouts.add(p.cells.map((c) => (c === -2 ? '.' : '#')).join(''));
    const cnt = g.solve(p);
    if (cnt !== 1) bad(`d${d} seed ${k}: ${cnt} solutions`);
    const err = validSolution(p, p.solution);
    if (err) bad(`d${d} seed ${k}: stored solution invalid: ${err}`);
    // determinism
    if (k < 20) {
      const q = g.generate(seed, d);
      if (JSON.stringify(q.cells) !== JSON.stringify(p.cells)) bad(`d${d} seed ${k}: not deterministic`);
    }
  }
  times.sort((a, b) => a - b);
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  console.log(`difficulty ${d}: ${SEEDS} seeds, unique layouts ${layouts.size}, gen ms avg ${avg(times).toFixed(1)} p50 ${times[SEEDS >> 1].toFixed(1)} p95 ${times[(SEEDS * 0.95) | 0].toFixed(1)} max ${times[SEEDS - 1].toFixed(1)}`);
  console.log(`   tries avg ${avg(tries).toFixed(2)} max ${Math.max(...tries)}, sizes ${JSON.stringify(sizes)}, numbered walls ${(avg(nums) * 100).toFixed(0)}%, floor ${(avg(whitesFrac) * 100).toFixed(0)}%`);
  console.log(`   symmetry ${JSON.stringify(syms)} style ${JSON.stringify(styles)}`);
}
// sample board print
const p = g.generate('pauze:lampjes:2026-12-18', 3);
for (let r = 0; r < p.n; r++) {
  let s = '';
  for (let c = 0; c < p.n; c++) { const v = p.cells[r * p.n + c]; s += v === -2 ? (p.solution.includes(r * p.n + c) ? '* ' : '. ') : v === -1 ? '# ' : v + ' '; }
  console.log(s);
}
console.log(fail ? fail + ' FAILURES' : 'ALL OK');
process.exitCode = fail ? 1 : 0;
