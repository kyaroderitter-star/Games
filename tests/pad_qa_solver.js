// Independent QA for Pad's generator: own solver (not the module's), uniqueness, validity,
// determinism (also across processes), timings and variety.
// Usage: node tests/pad_qa_solver.js [seedsPerDifficulty=220]
//        node tests/pad_qa_solver.js --hash   (prints a digest of 60 puzzles; used for cross-process check)
const path = require('path');
global.window = {};
require(path.join(__dirname, '../js/core.js'));
require(path.join(__dirname, '../js/games/pad.js'));
const P = window.Pauze;
const G = P.byId.pad;
const crypto = require('crypto');

if (process.argv.includes('--hash')) {
  const h = crypto.createHash('sha1');
  for (let d = 1; d <= 4; d++) for (let i = 0; i < (d === 4 ? 8 : 20); i++) { const p = G.generate('hash-' + i, d); h.update(JSON.stringify([p.n, p.checkpoints, p.walls, p.path])); }
  console.log(h.digest('hex'));
  process.exit(0);
}

/* ---------- my own solver (independent of the module): DFS; at EVERY node a recursive Tarjan pass over
   the free cells + head (connected, head not a cut, every pocket behind a cut cell holds the end) and a
   BFS that the next number is reachable without crossing another number ---------- */
function mySolve(p, cap = 2) {
  const n = p.n, N = n * n;
  const wall = new Set((p.walls || []).map(([a, b]) => Math.min(a, b) + ',' + Math.max(a, b)));
  const adj = [];
  for (let i = 0; i < N; i++) {
    const r = Math.floor(i / n), c = i % n, l = [];
    if (r > 0) l.push(i - n);
    if (r < n - 1) l.push(i + n);
    if (c > 0) l.push(i - 1);
    if (c < n - 1) l.push(i + 1);
    adj.push(l.filter((j) => !wall.has(Math.min(i, j) + ',' + Math.max(i, j))));
  }
  const cp = new Array(N).fill(0);
  let K = 0;
  for (const k in p.checkpoints) { cp[+k] = p.checkpoints[k]; K = Math.max(K, p.checkpoints[k]); }
  const start = cp.indexOf(1), end = cp.indexOf(K);
  const vis = new Array(N).fill(false);
  let count = 0, nodes = 0;
  const sols = [];
  const route = [start];
  function feasible(head, left) {
    const disc = new Array(N).fill(0), low = new Array(N).fill(0);
    let t = 0, ok = true, kids = 0, seen = 0;
    function tarjan(u) {
      disc[u] = low[u] = ++t; seen++;
      let hasEnd = u === end;
      for (const v of adj[u]) {
        if (vis[v] && v !== head) continue;
        if (!disc[v]) {
          if (u === head) kids++;
          const he = tarjan(v);
          if (!ok) return false;
          hasEnd = hasEnd || he;
          low[u] = Math.min(low[u], low[v]);
          if (u !== head && low[v] >= disc[u] && !he) { ok = false; return false; }
        } else low[u] = Math.min(low[u], disc[v]);
      }
      return hasEnd;
    }
    tarjan(head);
    return ok && kids <= 1 && seen === left + 1;
  }
  function reach(from, next) {
    if (next > K) return true;
    const goal = cp.indexOf(next), seen = new Set([from]), q = [from];
    while (q.length) {
      const u = q.shift();
      for (const v of adj[u]) {
        if (v === goal) return true;
        if (vis[v] || cp[v] || seen.has(v)) continue;
        seen.add(v); q.push(v);
      }
    }
    return false;
  }
  function dfs(cur, depth, next) {
    nodes++;
    if (depth === N) { if (cur === end) { count++; sols.push(route.slice()); } return; }
    for (const v of adj[cur]) {
      if (vis[v]) continue;
      if (cp[v] && cp[v] !== next) continue;
      if (v === end && depth + 1 !== N) continue;
      const nx = cp[v] ? next + 1 : next;
      vis[v] = true; route.push(v);
      if (depth + 1 === N || (feasible(v, N - depth - 1) && reach(v, nx))) dfs(v, depth + 1, nx);
      route.pop(); vis[v] = false;
      if (count >= cap) return;
    }
  }
  vis[start] = true;
  dfs(start, 1, 2);
  return { count, sols, nodes };
}

function validSolution(p) {
  const n = p.n, N = n * n, s = p.path;
  if (!Array.isArray(s) || s.length !== N || new Set(s).size !== N) return 'not a permutation';
  const wall = new Set((p.walls || []).map(([a, b]) => Math.min(a, b) + ',' + Math.max(a, b)));
  for (let i = 1; i < N; i++) {
    const a = s[i - 1], b = s[i];
    const adjacent = Math.abs(a - b) === n || (Math.abs(a - b) === 1 && Math.floor(a / n) === Math.floor(b / n));
    if (!adjacent) return 'non-adjacent step ' + i;
    if (wall.has(Math.min(a, b) + ',' + Math.max(a, b))) return 'crosses wall at step ' + i;
  }
  let k = 0;
  for (const c of s) if (p.checkpoints[c]) { if (p.checkpoints[c] !== k + 1) return 'checkpoint order'; k++; }
  const K = Object.keys(p.checkpoints).length;
  if (k !== K) return 'checkpoint count';
  if (p.checkpoints[s[0]] !== 1 || p.checkpoints[s[N - 1]] !== K) return 'start/end';
  // walls only between cells that are not consecutive on the path
  const pos = []; s.forEach((c, i) => (pos[c] = i));
  for (const [a, b] of p.walls) if (Math.abs(pos[a] - pos[b]) === 1) return 'wall on true path';
  return null;
}

const SEEDS = +process.argv[2] || 100;
let fails = 0;
const fail = (m) => { fails++; if (fails < 30) console.log('FAIL', m); };
const stats = {};
for (let d = 1; d <= 4; d++) {
  const times = [], ks = [], ws = [], sizes = {}, routes = new Set();
  let uniq = 0, solveMs = 0;
  for (let i = 0; i < SEEDS; i++) {
    const seed = 'qa-' + d + '-' + i * 7919;
    const t0 = process.hrtime.bigint();
    const p = G.generate(seed, d);
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
    const v = validSolution(p);
    if (v) fail(seed + ' d' + d + ': ' + v);
    const t1 = process.hrtime.bigint();
    const mine = mySolve(p, 2);
    solveMs += Number(process.hrtime.bigint() - t1) / 1e6;
    if (mine.count === 1) uniq++;
    if (mine.count !== 1) fail(seed + ' d' + d + ': my solver found ' + mine.count + ' solutions');
    else if (mine.sols[0].join() !== p.path.join()) fail(seed + ' d' + d + ': unique solution differs from stored path');
    const theirs = G.solve(p);
    if (theirs !== mine.count) fail(seed + ' d' + d + ': module solve()=' + theirs + ' vs mine ' + mine.count);
    const q = G.generate(seed, d);
    if (JSON.stringify(q) !== JSON.stringify(p)) fail(seed + ' not deterministic');
    const exp = { 1: [5, 6], 2: [6, 7], 3: [8], 4: [9, 10] }[d];
    if (!exp.includes(p.n)) fail(seed + ' size ' + p.n);
    ks.push(Object.keys(p.checkpoints).length); ws.push(p.walls.length);
    sizes[p.n] = (sizes[p.n] || 0) + 1;
    routes.add(p.path.join());
  }
  times.sort((a, b) => a - b);
  const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length);
  stats[d] = {
    unique: uniq + '/' + SEEDS + ' (independent solver, ' + (solveMs / 1000).toFixed(1) + 's)',
    sizes, distinctRoutes: routes.size + '/' + SEEDS,
    clues: avg(ks).toFixed(1) + ' (' + Math.min(...ks) + '-' + Math.max(...ks) + ')',
    walls: avg(ws).toFixed(1) + ' (' + Math.min(...ws) + '-' + Math.max(...ws) + ')',
    ms: 'avg ' + avg(times).toFixed(1) + ' p95 ' + times[Math.floor(times.length * 0.95)].toFixed(1) + ' max ' + times[times.length - 1].toFixed(1),
  };
}
console.log(JSON.stringify(stats, null, 1));

/* ---------- my solver vs module solver on deliberately ambiguous puzzles ---------- */
{
  let agree = 0, multi = 0, total = 0;
  const r = P.rng('ambig');
  for (let i = 0; i < 150; i++) {
    const d = i % 10 === 9 ? 4 : 1 + (i % 3);
    const p = G.generate('amb-' + i, d);
    const keys = Object.keys(p.checkpoints).map(Number);
    const K = keys.length;
    // drop 1-3 interior checkpoints and renumber
    const order = p.path.filter((c) => p.checkpoints[c]);
    const drop = new Set();
    const nDrop = 1 + Math.floor(r() * 3);
    for (let j = 0; j < nDrop && K - drop.size > 3; j++) drop.add(order[1 + Math.floor(r() * (K - 2))]);
    const cps = {}; let k = 0;
    for (const c of order) if (!drop.has(c)) cps[c] = ++k;
    const walls = r() < 0.5 ? p.walls : p.walls.slice(0, Math.floor(p.walls.length / 2));
    const q = { n: p.n, checkpoints: cps, walls };
    const a = mySolve(q, 2).count, b = G.solve(q);
    total++; if (a === b) agree++; else fail('solver disagreement amb-' + i + ': mine ' + a + ' theirs ' + b);
    if (a > 1) multi++;
  }
  console.log('ambiguity cross-check: ' + agree + '/' + total + ' agree, ' + multi + ' with >1 solution');
}

/* ---------- variety across consecutive daily dates ---------- */
{
  let prev = null, base = [], sharedEdges = [], sameSize = 0, days = 0, identicalCluePos = 0;
  const edges = (p) => { const s = new Set(); for (let i = 1; i < p.path.length; i++) s.add(Math.min(p.path[i - 1], p.path[i]) + '-' + Math.max(p.path[i - 1], p.path[i])); return s; };
  for (let d = '2026-12-01'; d <= '2027-02-28'; d = P.addDays(d, 1)) {
    const lv = P.difficulty(d) === 3 && G.expert && P.parseDate(d).getDay() === 0 ? 4 : P.difficulty(d); // as js/app.js
    const p = G.generate('pauze:pad:' + d, lv);
    days++;
    if (prev && prev.n === p.n) {
      sameSize++;
      const a = edges(prev), b = edges(p);
      let s = 0; for (const e of a) if (b.has(e)) s++;
      sharedEdges.push(s / (p.n * p.n - 1));
      base.push((p.n * p.n - 1) / (2 * p.n * (p.n - 1)));
      if (Object.keys(prev.checkpoints).sort().join() === Object.keys(p.checkpoints).sort().join()) identicalCluePos++;
    }
    prev = p;
  }
  const avg = sharedEdges.reduce((x, y) => x + y, 0) / sharedEdges.length;
  console.log('variety over ' + days + ' days: consecutive same-size pairs ' + sameSize + ', avg shared path edges ' + (avg * 100).toFixed(1) + '% (chance level ' + (base.reduce((x, y) => x + y, 0) / base.length * 100).toFixed(1) + '%), identical clue layouts ' + identicalCluePos);
  if (avg > 0.7) fail('consecutive daily routes too similar');
  if (identicalCluePos) fail('identical clue layouts on consecutive days');
}

/* ---------- cross-process determinism ---------- */
{
  const { execFileSync } = require('child_process');
  const a = execFileSync(process.execPath, [__filename, '--hash']).toString().trim();
  const b = execFileSync(process.execPath, [__filename, '--hash']).toString().trim();
  console.log('cross-process digest', a, a === b ? 'identical' : 'DIFFERENT');
  if (a !== b) fail('cross-process determinism');
}

console.log(fails ? 'FAILURES: ' + fails : 'ALL OK');
process.exit(fails ? 1 : 0);
