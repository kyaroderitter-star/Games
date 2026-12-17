// Node test for the Pad generator + solver: validity, uniqueness, timing, variety.
// Usage: node tests/pad_gen.js [seedsPerDifficulty]
global.window = {};
require('../js/core.js');
const P = window.Pauze;
require('../js/games/pad.js');
const g = P.byId.pad;
const S = +process.argv[2] || 200;
let fail = 0;
const bad = (m) => { fail++; console.log('FAIL', m); };

function validPath(p) {
  const { n, path, checkpoints, walls } = p;
  const N = n * n;
  if (path.length !== N || new Set(path).size !== N) return 'not hamiltonian';
  const ws = new Set(walls.map(([a, b]) => a * 1024 + b));
  for (let i = 1; i < N; i++) {
    const a = path[i - 1], b = path[i];
    const ra = (a / n) | 0, ca = a % n, rb = (b / n) | 0, cb = b % n;
    if (Math.abs(ra - rb) + Math.abs(ca - cb) !== 1) return 'not adjacent';
    if (ws.has(Math.min(a, b) * 1024 + Math.max(a, b))) return 'crosses wall';
  }
  let next = 1;
  for (const c of path) if (checkpoints[c]) { if (checkpoints[c] !== next) return 'order'; next++; }
  if (checkpoints[path[0]] !== 1) return 'start';
  if (checkpoints[path[N - 1]] !== next - 1) return 'end';
  return null;
}

for (let d = 1; d <= 4; d++) {
  const times = [], ks = [], ws = [], sizes = {};
  const shapes = new Set();
  const SD = d === 4 ? Math.min(S, 100) : S;
  for (let s = 0; s < SD; s++) {
    const seed = 'pauze:pad:test' + s;
    const t0 = performance.now();
    const p = g.generate(seed, d);
    const t = performance.now() - t0;
    times.push(t);
    const e = validPath(p);
    if (e) bad(d + ' ' + seed + ' ' + e);
    const cnt = g.solve(p);
    if (cnt !== 1) bad(d + ' ' + seed + ' solutions=' + cnt);
    const again = g.generate(seed, d);
    if (JSON.stringify(again) !== JSON.stringify(p)) bad('nondeterministic ' + seed);
    ks.push(Object.keys(p.checkpoints).length); ws.push(p.walls.length);
    sizes[p.n] = (sizes[p.n] || 0) + 1;
    shapes.add(p.path.join(','));
  }
  times.sort((a, b) => a - b);
  const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  console.log(`d${d}: sizes ${JSON.stringify(sizes)} time avg ${avg(times)}ms p95 ${times[Math.floor(SD * 0.95)].toFixed(0)}ms max ${times[times.length - 1].toFixed(0)}ms | checkpoints avg ${avg(ks)} [${Math.min(...ks)}-${Math.max(...ks)}] walls avg ${avg(ws)} [${Math.min(...ws)}-${Math.max(...ws)}] | distinct paths ${shapes.size}/${SD}`);
  if (d === 4 && times[times.length - 1] > 800) bad('expert generation too slow: ' + times[times.length - 1].toFixed(0) + 'ms');
}
console.log(fail ? fail + ' failures' : 'ALL OK');
process.exitCode = fail ? 1 : 0;

// Cross-check the pruned solver against a simple reference solver (visited + order + flood fill only),
// also on perturbed puzzles (a checkpoint removed) so that multi-solution cases get compared too.
function refCount(p, cap = 2) {
  const { n, checkpoints, walls } = p, N = n * n;
  const ws = new Set(walls.map(([a, b]) => Math.min(a, b) * 1024 + Math.max(a, b)));
  const adj = [];
  for (let i = 0; i < N; i++) {
    const r = (i / n) | 0, c = i % n, l = [];
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const rr = r + dr, cc = c + dc; if (rr >= 0 && cc >= 0 && rr < n && cc < n) { const j = rr * n + cc; if (!ws.has(Math.min(i, j) * 1024 + Math.max(i, j))) l.push(j); } }
    adj.push(l);
  }
  const K = Math.max(...Object.values(checkpoints));
  const start = +Object.keys(checkpoints).find((k) => checkpoints[k] === 1);
  const end = +Object.keys(checkpoints).find((k) => checkpoints[k] === K);
  const vis = new Uint8Array(N);
  let count = 0;
  const flood = (cur, rem) => { const seen = new Uint8Array(N), st = []; let got = 0; for (const v of adj[cur]) if (!vis[v] && !seen[v]) { seen[v] = 1; st.push(v); got++; } while (st.length) { const u = st.pop(); for (const v of adj[u]) if (!vis[v] && !seen[v]) { seen[v] = 1; st.push(v); got++; } } return got === rem; };
  (function go(cur, depth, next) {
    if (depth === N) { if (cur === end) count++; return; }
    if (!flood(cur, N - depth)) return;
    for (const v of adj[cur]) {
      if (vis[v]) continue;
      const c = checkpoints[v] || 0;
      if (c && c !== next) continue;
      vis[v] = 1; go(v, depth + 1, c ? next + 1 : next); vis[v] = 0;
      if (count >= cap) return;
    }
  })((vis[start] = 1, start), 1, 2);
  return count;
}
{
  let compared = 0, multi = 0;
  for (let s = 0; s < 40; s++) for (const d of (s < 12 ? [1, 2, 3] : [1, 2])) {
    const p = g.generate('xref' + s, d);
    if (refCount(p) !== g.solve(p)) bad('reference mismatch ' + s);
    compared++;
    // drop one middle checkpoint and renumber -> often ambiguous
    const cells = Object.keys(p.checkpoints).map(Number).sort((a, b) => p.checkpoints[a] - p.checkpoints[b]);
    const drop = cells[1 + (s % (cells.length - 2))];
    const cps = {}; let k = 1; for (const c of cells) if (c !== drop) cps[c] = k++;
    const q = { n: p.n, checkpoints: cps, walls: p.walls };
    const a = refCount(q), b = g.solve(q);
    if (a !== b) bad('reference mismatch (perturbed) ' + s + ' ' + a + ' vs ' + b);
    if (a === 2) multi++;
    compared++;
  }
  console.log('reference cross-check: ' + compared + ' puzzles compared (' + multi + ' with 2+ solutions)');
  console.log(fail ? fail + ' failures' : 'CROSS-CHECK OK');
  process.exitCode = fail ? 1 : 0;
}
