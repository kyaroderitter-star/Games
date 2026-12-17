// node tests/duo_qa_solver.js [N] — independent QA check of the Duo generator.
// Uses its OWN naive cell-by-cell backtracking solver (does not reuse the game's engine),
// checks uniqueness, rule validity, determinism (in-process and across a fresh node process),
// timing and variety over consecutive dates.
const path = require('path');
const { execFileSync } = require('child_process');
global.window = {};
require(path.join(__dirname, '../js/core.js'));
require(path.join(__dirname, '../js/games/duo.js'));
const P = window.Pauze, g = P.byId.duo;
const N = +process.argv[2] || 250;

if (process.argv[2] === '--dump') {
  // child mode: print a hash of puzzles for the determinism-across-processes check
  const out = [];
  for (const d of [1, 2, 3]) for (let k = 0; k < 40; k++) out.push(JSON.stringify(g.generate('pauze:duo:2027-01-' + k, d)));
  process.stdout.write(require('crypto').createHash('sha1').update(out.join('\n')).digest('hex'));
  process.exit(0);
}

/** Naive solver: fill cells in reading order, prune on partial-rule violations. Returns count (capped). */
function countNaive(pz, cap = 2) {
  const n = pz.n, h = n / 2, N2 = n * n;
  const g = pz.givens.slice();
  const rel = Array.from({ length: N2 }, () => []);
  for (const [a, b, t] of pz.marks) { rel[a].push([b, t]); rel[b].push([a, t]); }
  let cnt = 0;
  function ok(i) {
    const r = Math.floor(i / n), c = i % n, v = g[i];
    // three in a row (check windows that include i)
    for (let s = c - 2; s <= c; s++) if (s >= 0 && s + 2 < n) {
      const a = g[r * n + s], b = g[r * n + s + 1], d = g[r * n + s + 2];
      if (a >= 0 && a === b && b === d) return false;
    }
    for (let s = r - 2; s <= r; s++) if (s >= 0 && s + 2 < n) {
      const a = g[s * n + c], b = g[(s + 1) * n + c], d = g[(s + 2) * n + c];
      if (a >= 0 && a === b && b === d) return false;
    }
    // counts
    let rz = 0, ro = 0, cz = 0, co = 0;
    for (let k = 0; k < n; k++) {
      const x = g[r * n + k], y = g[k * n + c];
      if (x === 0) rz++; else if (x === 1) ro++;
      if (y === 0) cz++; else if (y === 1) co++;
    }
    if (rz > h || ro > h || cz > h || co > h) return false;
    // relations
    for (const [o, t] of rel[i]) if (g[o] >= 0 && ((g[o] !== v) !== !!t)) return false;
    return true;
  }
  // givens must be self-consistent
  for (let i = 0; i < N2; i++) if (g[i] >= 0 && !ok(i)) return 0;
  (function rec(i) {
    if (cnt >= cap) return;
    while (i < N2 && pz.givens[i] >= 0) i++;
    if (i === N2) { cnt++; return; }
    for (const v of [0, 1]) {
      g[i] = v;
      if (ok(i)) rec(i + 1);
      if (cnt >= cap) break;
    }
    g[i] = -1;
  })(0);
  return cnt;
}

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

let fail = 0;
const check = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };
for (const d of [1, 2, 3]) {
  let tMax = 0, tSum = 0, sMax = 0;
  const sigs = new Set();
  for (let k = 0; k < N; k++) {
    const seed = 'pauze:duo:' + P.addDays('2027-01-01', k);
    const t0 = process.hrtime.bigint();
    const pz = g.generate(seed, d);
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    tMax = Math.max(tMax, ms); tSum += ms;
    check(pz.n === (d === 3 ? 8 : 6), 'size');
    check(pz.marks.every(([a, b, t]) => (b === a + 1 && a % pz.n < pz.n - 1) || b === a + pz.n) && pz.marks.every((m) => m[2] === 0 || m[2] === 1), 'mark geometry ' + seed);
    check(validFull(pz, pz.sol), 'solution valid ' + seed);
    const t1 = process.hrtime.bigint();
    const c = countNaive(pz, 2);
    sMax = Math.max(sMax, Number(process.hrtime.bigint() - t1) / 1e6);
    check(c === 1, 'unique (own solver) ' + seed + ' d' + d + ' -> ' + c);
    check(g.solve(pz) === c, 'game solver agrees ' + seed);
    sigs.add(pz.givens.join('') + JSON.stringify(pz.marks));
    check(JSON.stringify(g.generate(seed, d)) === JSON.stringify(pz), 'deterministic ' + seed);
  }
  // consecutive dates: how different are adjacent puzzles (solution Hamming distance)
  let hd = 0;
  for (let k = 0; k < 30; k++) {
    const a = g.generate('pauze:duo:' + P.addDays('2027-03-01', k), d), b = g.generate('pauze:duo:' + P.addDays('2027-03-01', k + 1), d);
    hd += a.sol.filter((v, i) => v !== b.sol[i]).length / a.sol.length;
  }
  console.log(`d${d}: ${N} dates  gen avg ${(tSum / N).toFixed(1)} ms max ${tMax.toFixed(1)} ms  own-solver max ${sMax.toFixed(1)} ms  distinct ${sigs.size}/${N}  adjacent-day solution diff ${(hd / 30 * 100).toFixed(0)}%`);
  check(sigs.size === N, 'distinct d' + d);
}
// determinism across fresh node processes
const h1 = execFileSync('node', [__filename, '--dump']).toString();
const h2 = execFileSync('node', [__filename, '--dump']).toString();
check(h1 === h2 && h1.length === 40, 'cross-process determinism');
console.log('cross-process hash', h1, h1 === h2 ? 'same' : 'DIFFERENT');
// bad input robustness
for (const d of [0, 4, -1, 'x', undefined, 2.7]) { try { const pz = g.generate('x', d); check(pz && pz.n, 'diff ' + d); } catch (e) { check(false, 'diff ' + d + ' threw ' + e.message); } }
console.log(fail ? fail + ' FAILURES' : 'ALL OK');
process.exit(fail ? 1 : 0);
