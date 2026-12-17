// Node test for the Bruggen generator + solver. Usage: node tests/bruggen_gen.js [seedsPerDifficulty]
global.window = {};
require('../js/core.js');
let G = null;
window.Pauze.register = ((orig) => (g) => { if (g.id === 'bruggen') G = g; orig(g); })(window.Pauze.register);
require('../js/games/bruggen.js');
const P = window.Pauze;
const N = +process.argv[2] || 200;
let fail = 0;
const assert = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };

function check(p) {
  const { w, h, islands, edges, solution } = p;
  // solution validity: sums, crossings, connectivity, max 2
  const sum = new Array(islands.length).fill(0);
  edges.forEach(([a, b], e) => { sum[a] += solution[e]; sum[b] += solution[e]; assert(solution[e] >= 0 && solution[e] <= 2, 'range'); });
  islands.forEach((isl, i) => assert(sum[i] === isl[2], 'sum island ' + i));
  // no orthogonally adjacent islands, inside grid
  const set = new Set(islands.map(([x, y]) => x + ',' + y));
  for (const [x, y] of islands) {
    assert(x >= 0 && y >= 0 && x < w && y < h, 'inside');
    for (const [dx, dy] of [[1, 0], [0, 1]]) assert(!set.has(x + dx + ',' + (y + dy)), 'adjacent islands');
  }
  // connectivity
  const par = islands.map((_, i) => i);
  const f = (i) => (par[i] === i ? i : (par[i] = f(par[i])));
  edges.forEach(([a, b], e) => { if (solution[e]) par[f(a)] = f(b); });
  assert(new Set(islands.map((_, i) => f(i))).size === 1, 'connected');
  // crossings
  edges.forEach(([a, b], e) => {
    if (!solution[e] || islands[a][1] !== islands[b][1]) return;
    edges.forEach(([c, d], g) => {
      if (!solution[g] || islands[c][0] !== islands[d][0]) return;
      const y = islands[a][1], x = islands[c][0];
      if (islands[a][0] < x && x < islands[b][0] && islands[c][1] < y && y < islands[d][1]) assert(false, 'crossing');
    });
  });
}

const sigs = new Set();
for (const d of [1, 2, 3]) {
  const times = [], counts = [], attempts = [], levels = {}, sizes = {};
  let maxT = 0, maxSeed = '';
  for (let s = 0; s < N; s++) {
    const seed = 'pauze:bruggen:test-' + d + '-' + s;
    const t0 = process.hrtime.bigint();
    const p = G.generate(seed, d);
    const t = Number(process.hrtime.bigint() - t0) / 1e6;
    times.push(t);
    if (t > maxT) { maxT = t; maxSeed = seed; }
    assert(p, 'generated ' + seed);
    if (!p) continue;
    check(p);
    assert(G.solve(p) === 1, 'unique ' + seed);
    // determinism
    if (s < 10) assert(JSON.stringify(G.generate(seed, d)) === JSON.stringify(p), 'deterministic');
    counts.push(p.islands.length);
    attempts.push(p.attempt);
    levels[p.level] = (levels[p.level] || 0) + 1;
    sizes[p.w] = (sizes[p.w] || 0) + 1;
    sigs.add(JSON.stringify(p.islands));
  }
  times.sort((a, b) => a - b);
  const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  console.log(`d${d}: ${N} seeds | time avg ${avg(times)} ms, p95 ${times[Math.floor(N * 0.95)].toFixed(1)} ms, max ${maxT.toFixed(1)} ms (${maxSeed}) | islands ${Math.min(...counts)}-${Math.max(...counts)} avg ${avg(counts)} | attempts avg ${avg(attempts)} max ${Math.max(...attempts)} | levels ${JSON.stringify(levels)} | sizes ${JSON.stringify(sizes)}`);
  assert(maxT < 400, 'd' + d + ' max time < 400ms');
}
assert(sigs.size === 3 * N, 'all layouts distinct (' + sigs.size + ')');
// solver sanity: a puzzle with an extra ambiguous configuration should report 2
{
  // 4 islands in a square, each 2 -> loop of single bridges OR two doubles (disconnected -> invalid) ; unique 1
  const sq = { w: 3, h: 3, islands: [[0, 0, 2], [2, 0, 2], [0, 2, 2], [2, 2, 2]] };
  assert(G.solve(sq) === 1, 'square of 2s unique');
  const sq3 = { w: 3, h: 3, islands: [[0, 0, 3], [2, 0, 3], [0, 2, 3], [2, 2, 3]] };
  assert(G.solve(sq3) === 2, 'square of 3s has 2 solutions (' + G.solve(sq3) + ')');
  const bad = { w: 3, h: 3, islands: [[0, 0, 1], [2, 0, 1], [0, 2, 1], [2, 2, 1]] };
  assert(G.solve(bad) === 0, 'square of 1s unsolvable');
}
console.log(fail ? fail + ' FAILURES' : 'all ok');
process.exitCode = fail ? 1 : 0;
