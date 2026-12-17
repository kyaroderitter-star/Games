// Independent QA check for Bruggen: own solver (no code shared with bruggen.js), uniqueness,
// determinism (also across processes via a hash file), timing, variety.
// Usage: node tests/bruggen_qa_solver.js [seedsPerDifficulty] [--hash out.json] [--cmp in.json]
global.window = {};
require('../js/core.js');
require('../js/games/bruggen.js');
const G = window.Pauze.byId.bruggen;
const fs = require('fs');
const N = +process.argv[2] || 300;
const hashOut = process.argv.includes('--hash') ? process.argv[process.argv.indexOf('--hash') + 1] : null;
const cmpIn = process.argv.includes('--cmp') ? process.argv[process.argv.indexOf('--cmp') + 1] : null;

const { mySolve } = require('./bruggen_qa_lib.js');

function validateGenerated(p) {
  const errs = [];
  const set = new Set();
  for (const [x, y, v] of p.islands) {
    if (x < 0 || y < 0 || x >= p.w || y >= p.h) errs.push('outside');
    if (v < 1 || v > 8) errs.push('bad number ' + v);
    set.add(x + ',' + y);
  }
  if (set.size !== p.islands.length) errs.push('duplicate island');
  for (const [x, y] of p.islands) if (set.has(x + 1 + ',' + y) || set.has(x + ',' + (y + 1))) errs.push('adjacent');
  return errs;
}

// --- toy cases for my solver ---
{
  // two islands 1-1 in a row: unique
  const a = mySolve({ w: 5, h: 1, islands: [[0, 0, 1], [3, 0, 1]] });
  if (a.length !== 1) throw new Error('toy1');
  // square of 4 islands all 2 : solutions: ring (1 each) or two doubles (disconnected) -> 1 connected solution... plus ring only
  const b = mySolve({ w: 3, h: 3, islands: [[0, 0, 2], [2, 0, 2], [0, 2, 2], [2, 2, 2]] });
  if (b.length !== 1) throw new Error('toy2 ' + b.length);
  // square all 3: ring with mixed doubles: 2 solutions (1,2,1,2 and 2,1,2,1)
  const c = mySolve({ w: 3, h: 3, islands: [[0, 0, 3], [2, 0, 3], [0, 2, 3], [2, 2, 3]] });
  if (c.length !== 2) throw new Error('toy3 ' + c.length);
  // crossing: plus-shape, center empty; 4 islands with 1 each -> no connected solution
  const d = mySolve({ w: 5, h: 5, islands: [[2, 0, 1], [2, 4, 1], [0, 2, 1], [4, 2, 1]] });
  if (d.length !== 0) throw new Error('toy4 ' + d.length);
  console.log('own solver toy cases OK');
}

let fail = 0;
const hashes = {};
const allSig = new Set();
const report = {};
for (const d of [1, 2, 3]) {
  const t = [], isl = [], sizes = {}, starts = new Set();
  let worst = 0, worstSeed = '', sTime = 0;
  const shapeSig = new Set();
  for (let s = 0; s < N; s++) {
    const seed = 'qa:' + d + ':' + s + ':' + (s * 7919).toString(36);
    const t0 = process.hrtime.bigint();
    const p = G.generate(seed, d);
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    t.push(ms);
    if (ms > worst) { worst = ms; worstSeed = seed; }
    if (!p) { fail++; console.log('NULL puzzle', seed); continue; }
    const ve = validateGenerated(p);
    if (ve.length) { fail++; console.log('INVALID', seed, ve); }
    const t1 = Date.now();
    const sols = mySolve(p, 2);
    sTime += Date.now() - t1;
    if (sols.length !== 1) { fail++; console.log('NOT UNIQUE (own solver)', seed, sols.length); continue; }
    // the stored solution must match mine
    const mine = sols[0];
    const theirs = {};
    p.edges.forEach(([a, b], e) => { if (p.solution[e] > 0) theirs[Math.min(a, b) + '-' + Math.max(a, b)] = p.solution[e]; });
    if (JSON.stringify(Object.entries(mine).sort()) !== JSON.stringify(Object.entries(theirs).sort())) { fail++; console.log('SOLUTION MISMATCH', seed); }
    if (G.solve(p) !== 1) { fail++; console.log('their solve() != 1', seed); }
    const sig = p.w + ':' + p.islands.map((q) => q.join('.')).join('|');
    if (allSig.has(sig)) { fail++; console.log('DUPLICATE LAYOUT', seed); }
    allSig.add(sig);
    shapeSig.add(p.islands.map((q) => q[0] + '.' + q[1]).join('|'));
    isl.push(p.islands.length);
    sizes[p.w] = (sizes[p.w] || 0) + 1;
    hashes[seed] = sig;
    if (s < 25 && JSON.stringify(G.generate(seed, d)) !== JSON.stringify(p)) { fail++; console.log('NONDETERMINISTIC', seed); }
  }
  t.sort((a, b) => a - b);
  report['d' + d] = {
    n: N, avgMs: +(t.reduce((a, b) => a + b, 0) / t.length).toFixed(2), p95Ms: +t[Math.floor(t.length * 0.95)].toFixed(1), maxMs: +worst.toFixed(1), worstSeed,
    islands: [Math.min(...isl), Math.max(...isl)], avgIslands: +(isl.reduce((a, b) => a + b, 0) / isl.length).toFixed(1), sizes, distinctLayouts: shapeSig.size, ownSolverTotalMs: sTime,
  };
}
console.log(JSON.stringify(report, null, 1));
if (hashOut) fs.writeFileSync(hashOut, JSON.stringify(hashes));
if (cmpIn) {
  const prev = JSON.parse(fs.readFileSync(cmpIn, 'utf8'));
  let diff = 0;
  for (const k in prev) if (prev[k] !== hashes[k]) diff++;
  console.log('cross-process determinism: compared', Object.keys(prev).length, 'diffs', diff);
  if (diff) fail++;
}
console.log(fail ? 'FAILURES: ' + fail : 'ALL OK');
process.exit(fail ? 1 : 0);
