// QA: independent check of the Torens generator with an independent solver
// (region-first MRV search over explicit candidate lists, no bitmasks, no code shared with torens.js).
// Usage: node tests/torens-qa-gen.js [seedsPerDifficulty] [printHash]
global.window = {};
require('../js/core.js');
const P = window.Pauze;
require('../js/games/torens.js');
const G = P.byId.torens;
const SEEDS = +process.argv[2] || 200;

/** Count solutions (cap 2): choose the unfilled region with fewest legal cells. */
function countSolutions(n, regions, cap = 2) {
  const cellsOf = Array.from({ length: n }, () => []);
  regions.forEach((g, i) => cellsOf[g].push(i));
  const rowUsed = new Array(n).fill(false), colUsed = new Array(n).fill(false), regDone = new Array(n).fill(false);
  const towers = [];
  let found = 0;
  const sols = [];
  const legal = (i) => {
    const r = Math.floor(i / n), c = i % n;
    if (rowUsed[r] || colUsed[c]) return false;
    for (const t of towers) {
      const tr = Math.floor(t / n), tc = t % n;
      if (Math.abs(tr - r) <= 1 && Math.abs(tc - c) <= 1) return false;
    }
    return true;
  };
  (function go() {
    if (found >= cap) return;
    if (towers.length === n) { found++; sols.push(towers.slice().sort((a, b) => a - b)); return; }
    let best = -1, bestList = null;
    for (let g = 0; g < n; g++) {
      if (regDone[g]) continue;
      const list = cellsOf[g].filter(legal);
      if (!list.length) return; // dead region
      if (!bestList || list.length < bestList.length) { best = g; bestList = list; }
    }
    for (const i of bestList) {
      const r = Math.floor(i / n), c = i % n;
      rowUsed[r] = colUsed[c] = regDone[best] = true; towers.push(i);
      go();
      towers.pop(); rowUsed[r] = colUsed[c] = regDone[best] = false;
      if (found >= cap) return;
    }
  })();
  return { found, sols };
}

function connected(n, regions) {
  const ids = new Set(regions);
  if (ids.size !== n) return false;
  for (const id of ids) {
    const cells = [];
    regions.forEach((v, i) => v === id && cells.push(i));
    const seen = new Set([cells[0]]), q = [cells[0]];
    while (q.length) {
      const i = q.pop(), a = Math.floor(i / n), b = i % n;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const aa = a + dr, bb = b + dc;
        if (aa < 0 || bb < 0 || aa >= n || bb >= n) continue;
        const j = aa * n + bb;
        if (regions[j] === id && !seen.has(j)) { seen.add(j); q.push(j); }
      }
    }
    if (seen.size !== cells.length) return false;
  }
  return true;
}

// Shape signature that ignores translation of the whole layout: region-size multiset + border pattern
const borderSig = (n, reg) => { let s = ''; for (let i = 0; i < n * n; i++) s += (i % n < n - 1 && reg[i] !== reg[i + 1] ? 1 : 0) + '' + (i < n * (n - 1) && reg[i] !== reg[i + n] ? 1 : 0); return s; };
const hamming = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++; return d; };

let fails = 0;
const allHash = [];
for (const d of [1, 2, 3]) {
  const times = [], seen = new Set(), sizes = {}, tiers = {}, singles = [0];
  let minDist = 1e9, distSum = 0, distN = 0, prevSig = null, prevN = 0;
  for (let k = 0; k < SEEDS; k++) {
    // real daily seeds: consecutive dates
    const date = P.addDays('2026-12-01', k);
    const seed = 'pauze:torens:' + date;
    const t0 = process.hrtime.bigint();
    const p = G.generate(seed, d);
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    times.push(ms);
    const { n, regions, solution } = p;
    sizes[n] = (sizes[n] || 0) + 1;
    tiers[p.tier] = (tiers[p.tier] || 0) + 1;
    if (d === 1 && n !== 6 && n !== 7) { fails++; console.log('bad size', seed, d, n); }
    if (d === 2 && n !== 8) { fails++; console.log('bad size', seed, d, n); }
    if (d === 3 && n !== 9 && n !== 10) { fails++; console.log('bad size', seed, d, n); }
    if (regions.length !== n * n || !connected(n, regions)) { fails++; console.log('bad regions', seed, d); }
    const { found, sols } = countSolutions(n, regions);
    if (found !== 1) { fails++; console.log('NOT UNIQUE', seed, d, found); continue; }
    const mine = sols[0].join(',');
    const theirs = solution.map((c, r) => r * n + c).sort((a, b) => a - b).join(',');
    if (mine !== theirs) { fails++; console.log('solution mismatch', seed, d); }
    if (G.solve(p) !== 1) { fails++; console.log('their solve() disagrees', seed, d); }
    const key = n + ':' + regions.join('');
    if (seen.has(key)) { fails++; console.log('duplicate', seed, d); }
    seen.add(key);
    // determinism in-process
    const p2 = G.generate(seed, d);
    if (p2.regions.join('') !== regions.join('') || p2.solution.join() !== solution.join()) { fails++; console.log('nondeterministic', seed, d); }
    const cnt = new Array(n).fill(0); regions.forEach((g) => cnt[g]++);
    if (Math.min(...cnt) === 1) singles[0]++;
    const sig = borderSig(n, regions);
    if (prevSig && prevN === n) { const h = hamming(sig, prevSig) / sig.length; minDist = Math.min(minDist, h); distSum += h; distN++; }
    prevSig = sig; prevN = n;
    allHash.push(d + '|' + seed + '|' + regions.join(''));
  }
  times.sort((a, b) => a - b);
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  console.log(`diff ${d}: ${SEEDS} seeds, unique=${seen.size}, avg ${avg.toFixed(1)} ms, p95 ${times[Math.floor(times.length * 0.95)].toFixed(1)} ms, max ${times[times.length - 1].toFixed(1)} ms, sizes ${JSON.stringify(sizes)}, tiers ${JSON.stringify(tiers)}, with 1-cell region ${singles[0]}, consecutive-day border diff avg ${(distSum / Math.max(1, distN) * 100).toFixed(0)}% min ${(minDist * 100).toFixed(0)}%`);
}
// cross-process determinism fingerprint
const crypto = require('crypto');
console.log('fingerprint', crypto.createHash('sha1').update(allHash.join('\n')).digest('hex'));
console.log(fails ? 'FAILURES: ' + fails : 'ALL OK');
process.exit(fails ? 1 : 0);
