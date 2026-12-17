// Node test for the Torens generator + solver: uniqueness, validity, timing, variety.
// Usage: node tests/torens-gen.js [seedsPerDifficulty]
global.window = {};
require('../js/core.js');
const P = window.Pauze;
require('../js/games/torens.js');
const g = P.byId.torens;
const N = +process.argv[2] || 300;

function checkSolution(p) {
  const { n, regions, solution } = p;
  const rows = new Set(), cols = new Set(), regs = new Set();
  for (let r = 0; r < n; r++) {
    const c = solution[r];
    rows.add(r); cols.add(c); regs.add(regions[r * n + c]);
    if (r && Math.abs(solution[r - 1] - c) < 2) return 'adjacent';
  }
  if (cols.size !== n || regs.size !== n) return 'dup';
  // regions connected, n of them
  const ids = new Set(regions);
  if (ids.size !== n) return 'regioncount';
  for (const id of ids) {
    const cells = regions.map((v, i) => (v === id ? i : -1)).filter((i) => i >= 0);
    const seen = new Set([cells[0]]), q = [cells[0]];
    while (q.length) {
      const i = q.pop(), a = (i / n) | 0, b = i % n;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const aa = a + dr, bb = b + dc;
        if (aa < 0 || bb < 0 || aa >= n || bb >= n) continue;
        const j = aa * n + bb;
        if (regions[j] === id && !seen.has(j)) { seen.add(j); q.push(j); }
      }
    }
    if (seen.size !== cells.length) return 'disconnected';
  }
  return null;
}

let fail = 0;
for (const d of [1, 2, 3]) {
  const times = [], tiers = {}, sizes = {}, attempts = [], regionSizes = [], sigs = new Set();
  let minRegion1 = 0;
  for (let s = 0; s < N; s++) {
    const seed = 'pauze:torens:test-' + s;
    const t0 = process.hrtime.bigint();
    const p = g.generate(seed, d);
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    times.push(ms);
    if (!p) { fail++; console.log('NULL', d, seed); continue; }
    const cnt = g.solve(p);
    const bad = checkSolution(p);
    if (cnt !== 1 || bad) { fail++; console.log('FAIL', d, seed, cnt, bad); }
    // determinism
    if (s < 20) {
      const q = g.generate(seed, d);
      if (JSON.stringify(q.regions) !== JSON.stringify(p.regions)) { fail++; console.log('NONDET', seed); }
    }
    tiers[p.tier] = (tiers[p.tier] || 0) + 1;
    sizes[p.n] = (sizes[p.n] || 0) + 1;
    attempts.push(p.attempt);
    const counts = {};
    p.regions.forEach((v) => (counts[v] = (counts[v] || 0) + 1));
    const sz = Object.values(counts).sort((a, b) => a - b);
    regionSizes.push(sz);
    if (sz[0] === 1) minRegion1++;
    sigs.add(p.regions.join(''));
  }
  times.sort((a, b) => a - b);
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  console.log(`diff ${d}: n=${N} sizes=${JSON.stringify(sizes)} tiers=${JSON.stringify(tiers)} distinct=${sigs.size}`);
  console.log(`  time avg ${avg.toFixed(1)}ms median ${times[N >> 1].toFixed(1)} p95 ${times[Math.floor(N * 0.95)].toFixed(1)} max ${times[N - 1].toFixed(1)}ms`);
  console.log(`  attempts avg ${(attempts.reduce((a, b) => a + b, 0) / N).toFixed(2)} max ${Math.max(...attempts)}; puzzles with a 1-cell region: ${minRegion1}`);
}
console.log(fail ? 'FAILURES: ' + fail : 'ALL OK');
process.exit(fail ? 1 : 0);
