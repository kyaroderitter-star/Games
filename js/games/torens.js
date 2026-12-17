/* Pauze — Torens: één toren per rij, kolom en kleurvlak; torens raken elkaar nooit. */
(() => {
  const P = window.Pauze;
  const ID = 'torens';

  /* =========================================================
     Logic (pure, deterministic)
     ========================================================= */

  /** Count solutions (up to cap). regions: flat array n*n of region ids 0..n-1.
      Returns { count, sols: [colsPerRow,...] }. Row-by-row backtracking with
      bitmasks for used columns/regions and a prune for regions that ran out of room. */
  let WORK = 0; // search nodes visited: a deterministic measure of generator effort
  function search(n, regions, cap = 2, rnd = null) {
    const sols = [];
    const pos = new Array(n);
    let count = 0;
    // Remaining cells per region per row (bitmask of columns) to prune: a region
    // that has no free cell left in the remaining rows kills the branch.
    // below[g * (n + 1) + r]: columns where region g still has cells in rows >= r
    const N1 = n + 1, below = new Int32Array(n * N1);
    for (let r = n - 1; r >= 0; r--) {
      for (let g = 0; g < n; g++) below[g * N1 + r] = below[g * N1 + r + 1];
      for (let c = 0; c < n; c++) below[regions[r * n + c] * N1 + r] |= 1 << c;
    }
    const reg = Int8Array.from(regions);
    const full = (1 << n) - 1;
    function rec(r, colMask, regMask, prev) {
      WORK++;
      if (count >= cap) return;
      if (r === n) {
        count++;
        sols.push(pos.slice());
        return;
      }
      // prune: every unused region must still have a usable cell in rows r..n-1
      const free = ~colMask;
      for (let g = 0, k = r; g < n; g++, k += N1) {
        if (!(regMask & (1 << g)) && !(below[k] & free)) return;
      }
      let avail = ~colMask & full;
      if (prev >= 0) avail &= ~(7 << prev >> 1);
      if (rnd) {
        // randomized order: used for sampling rival solutions fairly
        const cs = [];
        while (avail) { const b = avail & -avail; avail ^= b; cs.push(31 - Math.clz32(b)); }
        for (let k = cs.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); const t = cs[k]; cs[k] = cs[j]; cs[j] = t; }
        for (const c of cs) {
          const g = reg[r * n + c];
          if (regMask & (1 << g)) continue;
          pos[r] = c;
          rec(r + 1, colMask | (1 << c), regMask | (1 << g), c);
          if (count >= cap) return;
        }
        return;
      }
      while (avail) {
        const b = avail & -avail;
        avail ^= b;
        const c = 31 - Math.clz32(b);
        const g = reg[r * n + c];
        if (regMask & (1 << g)) continue;
        pos[r] = c;
        rec(r + 1, colMask | b, regMask | (1 << g), c);
        if (count >= cap) return;
      }
    }
    rec(0, 0, 0, -1);
    return { count, sols };
  }

  function solve(puzzle) {
    return search(puzzle.n, puzzle.regions, 2).count;
  }

  /* ---------- logical grader: which deduction tier is needed ---------- */
  // tier 1: singles + confinement (region in one row/col, row/col in one region)
  // tier 2: + "this cell would wipe out a whole unit" + pigeonhole with 2 units
  // tier 3: + pigeonhole up to 4 units
  // tier 4: + one-step trial (contradiction by propagation)
  function makeUnits(n, regions) {
    const units = [];
    for (let r = 0; r < n; r++) units.push(Array.from({ length: n }, (_, c) => r * n + c));
    for (let c = 0; c < n; c++) units.push(Array.from({ length: n }, (_, r) => r * n + c));
    for (let g = 0; g < n; g++) units.push([]);
    for (let i = 0; i < n * n; i++) units[2 * n + regions[i]].push(i);
    return units;
  }
  function neighbours(n, i) {
    const r = (i / n) | 0, c = i % n, out = [];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr, cc = c + dc;
      if (rr >= 0 && rr < n && cc >= 0 && cc < n) out.push(rr * n + cc);
    }
    return out;
  }
  /** Cells that become impossible when a tower stands on i. */
  function zoneOf(n, regions, i) {
    const r = (i / n) | 0, c = i % n, g = regions[i], z = new Set(neighbours(n, i));
    for (let k = 0; k < n; k++) { z.add(r * n + k); z.add(k * n + c); }
    for (let j = 0; j < n * n; j++) if (regions[j] === g) z.add(j);
    z.delete(i);
    return [...z];
  }

  function makeLogic(n, regions) {
    const units = makeUnits(n, regions);
    const zones = Array.from({ length: n * n }, (_, i) => zoneOf(n, regions, i));
    const cellUnits = Array.from({ length: n * n }, (_, i) => [((i / n) | 0), n + (i % n), 2 * n + regions[i]]);
    // 4 x 32-bit masks (n*n <= 100 cells) for fast set tests
    const toMask = (cells) => { const m = new Uint32Array(4); for (const j of cells) m[j >> 5] |= 1 << (j & 31); return m; };
    const unitMask = units.map(toMask);
    const zoneMask = zones.map(toMask);
    return { n, regions, units, zones, cellUnits, unitMask, zoneMask };
  }

  /** state: Int8Array (0 unknown, 1 tower, -1 excluded). Returns false on contradiction. */
  function place(L, st, i) {
    if (st[i] === -1) return false;
    st[i] = 1;
    for (const j of L.zones[i]) {
      if (st[j] === 1) return false;
      st[j] = -1;
    }
    return true;
  }
  function unitInfo(L, st, u) {
    WORK += 3;
    let cand = 0, towers = 0, last = -1;
    for (const i of L.units[u]) {
      if (st[i] === 1) towers++;
      else if (st[i] === 0) { cand++; last = i; }
    }
    return { cand, towers, last };
  }
  function contradiction(L, st) {
    for (let u = 0; u < L.units.length; u++) {
      const { cand, towers } = unitInfo(L, st, u);
      if (towers > 1 || (towers === 0 && cand === 0)) return true;
    }
    return false;
  }
  // Apply one round of rules up to `tier`. Returns true if progress was made.
  function step(L, st, tier) {
    const { n, units } = L;
    // singles
    for (let u = 0; u < units.length; u++) {
      const { cand, towers, last } = unitInfo(L, st, u);
      if (!towers && cand === 1) { if (!place(L, st, last)) return 'x'; return true; }
    }
    // confinement / pigeonhole: k units of one kind whose candidates fit inside
    // k units of another kind -> clear the rest of those k units.
    const maxK = tier >= 3 ? 4 : tier >= 2 ? 2 : 1;
    const kinds = [0, 1, 2];
    let progress = false;
    const open = (kind) => {
      const out = [];
      for (let k = 0; k < n; k++) {
        const u = kind * n + k;
        if (!unitInfo(L, st, u).towers) out.push(u);
      }
      return out;
    };
    const cover = (u, kind) => {
      let m = 0;
      for (const i of units[u]) if (st[i] === 0) m |= 1 << L.cellUnits[i][kind] - kind * n;
      return m;
    };
    for (const a of kinds) for (const b of kinds) {
      if (a === b) continue;
      const ua = open(a);
      const covers = ua.map((u) => cover(u, b));
      // subsets of size k (k <= maxK) of ua
      const m = ua.length;
      const pick = [];
      const tryK = (start, k, mask) => {
        if (progress) return;
        if (pick.length === k) {
          let bits = 0, x = mask;
          while (x) { x &= x - 1; bits++; }
          if (bits !== k) return;
          const inside = new Set(pick.map((p) => ua[p]));
          // clear candidates in the b-units of mask that are not in the a-units picked
          for (let t = 0; t < n; t++) {
            if (!(mask & (1 << t))) continue;
            for (const i of units[b * n + t]) {
              if (st[i] !== 0) continue;
              if (inside.has(L.cellUnits[i][a])) continue;
              st[i] = -1;
              progress = true;
            }
          }
          return;
        }
        for (let p = start; p < m; p++) {
          const nm = mask | covers[p];
          let bits = 0, x = nm;
          while (x) { x &= x - 1; bits++; }
          if (bits > k) continue;
          pick.push(p);
          tryK(p + 1, k, nm);
          pick.pop();
          if (progress) return;
        }
      };
      for (let k = 1; k <= Math.min(maxK, m - 1); k++) {
        tryK(0, k, 0);
        if (progress) return true;
      }
    }
    if (tier < 2) return false;
    // a candidate that would wipe out a whole unit is excluded
    const cm = new Uint32Array(4), tm = new Uint32Array(4);
    for (let i = 0; i < n * n; i++) {
      if (st[i] === 0) cm[i >> 5] |= 1 << (i & 31);
      else if (st[i] === 1) tm[i >> 5] |= 1 << (i & 31);
    }
    const U = units.length, uc = new Uint32Array(U * 4), openU = [];
    for (let u = 0; u < U; u++) {
      const m = L.unitMask[u];
      if ((m[0] & tm[0]) | (m[1] & tm[1]) | (m[2] & tm[2]) | (m[3] & tm[3])) continue;
      for (let w = 0; w < 4; w++) uc[u * 4 + w] = m[w] & cm[w];
      openU.push(u);
    }
    WORK += n * n + U;
    for (let i = 0; i < n * n; i++) {
      if (st[i] !== 0) continue;
      const z = L.zoneMask[i], cu = L.cellUnits[i];
      WORK += openU.length >> 2;
      for (const u of openU) {
        if (u === cu[0] || u === cu[1] || u === cu[2]) continue;
        const k = u * 4;
        if (!((uc[k] & ~z[0]) | (uc[k + 1] & ~z[1]) | (uc[k + 2] & ~z[2]) | (uc[k + 3] & ~z[3]))) { st[i] = -1; return true; }
      }
    }
    if (tier < 4) return false;
    // trial: placing here leads to contradiction under tier-2 propagation
    for (let i = 0; i < n * n; i++) {
      if (st[i] !== 0) continue;
      const t = Int8Array.from(st);
      let bad = !place(L, t, i);
      while (!bad) {
        if (contradiction(L, t)) { bad = true; break; }
        const s = step(L, t, 2);
        if (s === 'x') { bad = true; break; }
        if (!s) break;
      }
      if (bad) { st[i] = -1; return true; }
    }
    return false;
  }
  /** Run logic with rules up to tier; returns state when stuck/solved. */
  function runLogic(L, tier, st) {
    st = st || new Int8Array(L.n * L.n);
    for (let guard = 0; guard < 400; guard++) {
      const s = step(L, st, tier);
      if (s === 'x') return null;
      if (!s) break;
    }
    return st;
  }
  function solvedBy(L, tier) {
    const st = runLogic(L, tier);
    if (!st) return false;
    let t = 0;
    for (const v of st) if (v === 1) t++;
    return t === L.n;
  }
  function grade(n, regions) {
    const L = makeLogic(n, regions);
    for (const t of [1, 2, 3, 4]) if (solvedBy(L, t)) return t;
    return 5;
  }

  /* ---------- generator ---------- */
  function randomSolution(r, n) {
    const pos = new Array(n), used = new Array(n).fill(false);
    const rec = (row) => {
      if (row === n) return true;
      for (const c of P.shuffle(r, [...Array(n).keys()])) {
        if (used[c] || (row && Math.abs(pos[row - 1] - c) < 2)) continue;
        used[c] = true; pos[row] = c;
        if (rec(row + 1)) return true;
        used[c] = false;
      }
      return false;
    };
    rec(0);
    return pos;
  }
  const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  function growRegions(r, n, sol, difficulty) {
    const N2 = n * n;
    const reg = new Int8Array(N2).fill(-1);
    // Per-puzzle personality: how uneven region sizes are and which shape styles dominate.
    const skew = difficulty === 1 ? 1.6 + r() * 1.6 : difficulty === 2 ? 0.9 + r() * 1.2 : 0.4 + r() * 0.9;
    const mix = [r() + 0.15, r() + 0.15, r() * 0.8 + 0.1]; // blob, strip, wild
    const tot = mix[0] + mix[1] + mix[2];
    const regs = [];
    for (let g = 0; g < n; g++) {
      const x = r() * tot;
      const style = x < mix[0] ? 0 : x < mix[0] + mix[1] ? 1 : 2;
      regs.push({ w: Math.pow(r(), skew) + 0.04, style, axis: r() < 0.5 ? 0 : 1, size: 1 });
      const i = g * n + sol[g];
      reg[i] = g;
    }
    // Sometimes freeze one region tiny (easier) or cap sizes (harder, more even).
    let left = N2 - n;
    // Medium/hard: every region starts with at least two cells (no free single cells).
    if (difficulty >= 2) {
      for (const g of P.shuffle(r, [...Array(n).keys()])) {
        const i = g * n + sol[g], a = g, b = sol[g];
        const free = DIRS.map(([dr, dc]) => [a + dr, b + dc]).filter(([x, y]) => x >= 0 && y >= 0 && x < n && y < n && reg[x * n + y] < 0);
        if (!free.length) continue;
        const [x, y] = P.pick(r, free);
        reg[x * n + y] = g; regs[g].size++; left--;
      }
    }
    const cap = difficulty === 3 ? Math.ceil(N2 / n * (1.7 + r() * 0.6)) : N2;
    while (left > 0) {
      // frontier per region
      const fronts = regs.map(() => []);
      for (let i = 0; i < N2; i++) {
        if (reg[i] < 0) continue;
        const rr = (i / n) | 0, cc = i % n;
        for (const [dr, dc] of DIRS) {
          const a = rr + dr, b = cc + dc;
          if (a < 0 || b < 0 || a >= n || b >= n) continue;
          const j = a * n + b;
          if (reg[j] < 0) fronts[reg[i]].push({ j, dr, dc });
        }
      }
      let sum = 0;
      const cand = [];
      for (let g = 0; g < n; g++) {
        if (!fronts[g].length) continue;
        let w = regs[g].w;
        if (regs[g].size >= cap) w *= 0.02;
        cand.push([g, w]);
        sum += w;
      }
      let x = r() * sum, g = cand[cand.length - 1][0];
      for (const [gg, w] of cand) { if ((x -= w) <= 0) { g = gg; break; } }
      const R = regs[g];
      // score frontier cells by style
      let best = null, bestS = -1e9;
      for (const f of fronts[g]) {
        const a = (f.j / n) | 0, b = f.j % n;
        let same = 0;
        for (const [dr, dc] of DIRS) {
          const aa = a + dr, bb = b + dc;
          if (aa >= 0 && bb >= 0 && aa < n && bb < n && reg[aa * n + bb] === g) same++;
        }
        let s = r() * 1.5;
        if (R.style === 0) s += same * 1.2;
        else if (R.style === 1) s += (R.axis === 0 ? (f.dr === 0 ? 2.2 : 0) : (f.dc === 0 ? 2.2 : 0)) - (same - 1) * 0.8;
        else s += r() * 2;
        if (s > bestS) { bestS = s; best = f.j; }
      }
      reg[best] = g;
      R.size++;
      left--;
    }
    return reg;
  }

  function connectedWithout(n, reg, cell) {
    const g = reg[cell];
    const cells = [];
    for (let i = 0; i < n * n; i++) if (reg[i] === g && i !== cell) cells.push(i);
    if (!cells.length) return false;
    const seen = new Set([cells[0]]), q = [cells[0]];
    while (q.length) {
      const i = q.pop(), a = (i / n) | 0, b = i % n;
      for (const [dr, dc] of DIRS) {
        const aa = a + dr, bb = b + dc;
        if (aa < 0 || bb < 0 || aa >= n || bb >= n) continue;
        const j = aa * n + bb;
        if (j !== cell && reg[j] === g && !seen.has(j)) { seen.add(j); q.push(j); }
      }
    }
    return seen.size === cells.length;
  }

  /* Repair non-uniqueness. Rival solutions are sampled with randomized searches;
     the non-solution cells they lean on most are moved into a neighbouring region
     (any piece of the old region cut off by the move goes along). Of a few candidate
     moves the one leaving the fewest solutions wins; recently moved cells are tabu.
     Solution cells never move, so the planted solution stays valid throughout. */
  const REPAIR_CAP = 64;
  function sampleRivals(n, reg, r) {
    const seen = new Set(), sols = [];
    for (let k = 0; k < 6; k++) {
      for (const s of search(n, reg, 10, r).sols) {
        const key = s.join(',');
        if (!seen.has(key)) { seen.add(key); sols.push(s); }
      }
    }
    return sols;
  }
  function applyMove(n, reg, i, g, solCell) {
    const A = reg[i];
    const changed = [[i, A]];
    reg[i] = g;
    const seen = new Uint8Array(n * n), q = [solCell[A]];
    seen[solCell[A]] = 1;
    while (q.length) {
      const k = q.pop(), a = (k / n) | 0, b = k % n;
      for (const [dr, dc] of DIRS) {
        const aa = a + dr, bb = b + dc;
        if (aa < 0 || bb < 0 || aa >= n || bb >= n) continue;
        const j = aa * n + bb;
        if (!seen[j] && reg[j] === A) { seen[j] = 1; q.push(j); }
      }
    }
    for (let j = 0; j < n * n; j++) if (reg[j] === A && !seen[j]) { changed.push([j, A]); reg[j] = g; }
    return changed;
  }
  const revert = (reg, changed) => { for (const [j, A] of changed) reg[j] = A; };

  function makeUnique(r, n, reg, sol, minSize = 1, maxIt = 70) {
    const solCell = new Array(n);
    const solSet = new Set();
    sol.forEach((c, row) => { solCell[reg[row * n + c]] = row * n + c; solSet.add(row * n + c); });
    const tabu = new Map();
    const size = new Array(n).fill(0);
    for (const g of reg) size[g]++;
    let cnt = search(n, reg, REPAIR_CAP).count;
    let low = cnt, lowAt = 0;
    for (let it = 0; it < maxIt; it++) {
      if (cnt === 1) return true;
      if (cnt === 0) return false;
      if (cnt < low) { low = cnt; lowAt = it; }
      else if (it - lowAt > (cnt < REPAIR_CAP ? 8 : 14)) return false; // stagnating: let the caller reseed
      const use = new Map();
      for (const s of sampleRivals(n, reg, r)) for (let row = 0; row < n; row++) {
        const i = row * n + s[row];
        if (!solSet.has(i)) use.set(i, (use.get(i) || 0) + 1);
      }
      const hot = [...use.entries()].map(([i, u]) => [i, u + r() * 0.9]).sort((x, y) => y[1] - x[1]);
      let best = null;
      for (let pass = 0; pass < 2 && !best; pass++) {
        let tried = 0;
        const maxCarry = pass ? 14 : 6;
        for (const [i, u] of hot) {
          if (tried >= 7) break;
          if (!pass && (tabu.get(i) || -1) > it) continue;
          const a = (i / n) | 0, b = i % n;
          const opts = [];
          for (const [dr, dc] of DIRS) {
            const aa = a + dr, bb = b + dc;
            if (aa < 0 || bb < 0 || aa >= n || bb >= n) continue;
            const g = reg[aa * n + bb];
            if (g !== reg[i] && !opts.includes(g)) opts.push(g);
          }
          if (size[reg[i]] <= minSize) continue;
          for (const g of opts) {
            const ch = applyMove(n, reg, i, g, solCell);
            if (ch.length <= maxCarry && size[ch[0][1]] - ch.length >= minSize) {
              tried++;
              const c = search(n, reg, best ? Math.min(best.c + 1, REPAIR_CAP) : REPAIR_CAP).count;
              const score = c * 100 - u - ch.length * 3;
              if (c > 0 && (!best || score < best.score)) best = { i, g, c, score };
            }
            revert(reg, ch);
            if (best && best.c === 1) break;
          }
          if (best && best.c === 1) break;
        }
      }
      if (!best) return false;
      const ch = applyMove(n, reg, best.i, best.g, solCell);
      size[ch[0][1]] -= ch.length;
      size[best.g] += ch.length;
      for (const [j] of ch) tabu.set(j, it + 6);
      cnt = best.c >= REPAIR_CAP ? search(n, reg, REPAIR_CAP).count : best.c;
    }
    return cnt === 1;
  }

  /** Random walk on region borders that keeps the solution unique and never lowers
      the logic tier; stops once the target tier is reached. */
  function harden(r, n, reg, sol, tier, target, minSize, tries = 40) {
    const solCell = new Array(n), solSet = new Set();
    sol.forEach((c, row) => { solCell[reg[row * n + c]] = row * n + c; solSet.add(row * n + c); });
    const size = new Array(n).fill(0);
    for (const g of reg) size[g]++;
    for (let t = 0; t < tries && tier < target; t++) {
      const i = Math.floor(r() * n * n);
      if (solSet.has(i) || size[reg[i]] <= minSize) continue;
      const a = (i / n) | 0, b = i % n, opts = [];
      for (const [dr, dc] of DIRS) {
        const aa = a + dr, bb = b + dc;
        if (aa < 0 || bb < 0 || aa >= n || bb >= n) continue;
        const g = reg[aa * n + bb];
        if (g !== reg[i] && !opts.includes(g)) opts.push(g);
      }
      if (!opts.length || !connectedWithout(n, reg, i)) continue;
      const old = reg[i], g = P.pick(r, opts);
      reg[i] = g;
      let keep = false;
      if (search(n, reg, 2).count === 1) {
        const ng = grade(n, reg);
        if (ng >= tier) { keep = true; tier = ng; }
      }
      if (keep) { size[old]--; size[g]++; } else reg[i] = old;
    }
    return tier;
  }

  function sizeFor(seed, difficulty) {
    const r = P.rng(seed + '|size');
    if (difficulty <= 1) return r() < 0.5 ? 6 : 7;
    if (difficulty === 2) return 8;
    return r() < 0.45 ? 9 : 10;
  }
  const TARGET = { 1: [1, 1], 2: [2, 2], 3: [3, 4] };
  const MAX_ATTEMPTS = { 1: 30, 2: 40, 3: 60 };
  const BUDGET = { 1: 3e6, 2: 3e6, 3: 3.6e6 };
  function minRegionSize(n, regions) {
    const c = new Array(n).fill(0);
    for (const g of regions) c[g]++;
    return Math.min(...c);
  }

  /** Deterministic puzzle from seed + difficulty. */
  function generate(seed, difficulty) {
    difficulty = Math.max(1, Math.min(3, difficulty | 0 || 2));
    const n = sizeFor(String(seed), difficulty);
    const [lo, hi] = TARGET[difficulty];
    let fallback = null, fbScore = 1e9;
    const maxAttempts = MAX_ATTEMPTS[difficulty];
    WORK = 0;
    for (let attempt = 0; attempt < 3000; attempt++) {
      if (fallback && (attempt >= maxAttempts || WORK > BUDGET[difficulty])) break;
      const r = P.rng(seed + '#' + difficulty + '#' + attempt);
      const sol = randomSolution(r, n);
      const reg = growRegions(r, n, sol, difficulty);
      if (!makeUnique(r, n, reg, sol, difficulty === 1 ? 1 : 2)) continue;
      // Hard puzzles: no free one-cell regions.
      if (difficulty === 3 && minRegionSize(n, reg) < 2) continue;
      let g = grade(n, reg);
      if (g < lo) g = harden(r, n, reg, sol, g, lo, difficulty === 1 ? 1 : 2, difficulty === 3 ? 90 : 40);
      const regions = Array.from(reg);
      const minSize = minRegionSize(n, regions);
      let miss = g < lo ? lo - g : g > hi ? g - hi : 0;
      if (difficulty === 2 && minSize < 2) miss += 0.25;
      if (!miss) return finalize(n, regions, sol, g, attempt);
      if (miss < fbScore) { fbScore = miss; fallback = finalize(n, regions, sol, g, attempt); }
    }
    return fallback;
  }
  /** Renumber regions in reading order so ids are stable and compact. */
  function finalize(n, regions, sol, tier, attempt) {
    const map = new Map();
    const out = regions.map((g) => { if (!map.has(g)) map.set(g, map.size); return map.get(g); });
    return { n, regions: out, solution: sol.slice(), tier, attempt, work: WORK };
  }

  const api = { generate, solve, search, grade, makeLogic, runLogic, zoneOf };

  /* =========================================================
     UI
     ========================================================= */
  // 10 region colours: [light, dark, hue, saturated?]
  const PAL = [
    ['#cbb8ff', '#5b4a9e', 262, 1], // lavendel
    ['#ffc39b', '#a5532a', 22, 1],  // perzik
    ['#9fe3c0', '#2b7a57', 150, 1], // mint
    ['#a6cfff', '#2d5f97', 212, 1], // hemel
    ['#f6e07a', '#9c8016', 50, 1],  // citroen
    ['#ffadc4', '#923e59', 342, 1], // roze
    ['#cde29c', '#4d7a2a', 95, 1],  // salie
    ['#93e0e4', '#1f6f72', 183, 1], // aqua
    ['#e6cfae', '#6e5d4c', 34, 0],  // zand
    ['#d4d1e4', '#4c4a62', 248, 0], // grijs-lila
  ];
  function colourRegions(seed, n, regions) {
    const adj = Array.from({ length: n }, () => new Set());
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const a = regions[r * n + c];
      for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
        const rr = r + dr, cc = c + dc;
        if (rr >= n || cc < 0 || cc >= n) continue;
        const b = regions[rr * n + cc];
        if (a !== b) { adj[a].add(b); adj[b].add(a); }
      }
    }
    const pen = (i, j) => {
      let d = Math.abs(PAL[i][2] - PAL[j][2]);
      d = Math.min(d, 360 - d);
      let p = Math.max(0, 62 - d) / 62;
      if (!PAL[i][3] && !PAL[j][3]) p += 1;
      return p;
    };
    const r = P.rng(seed + '|kleur');
    let best = null, bestS = 1e9;
    for (let t = 0; t < 160 && bestS > 0; t++) {
      const perm = P.shuffle(r, [...Array(10).keys()]).slice(0, n);
      let s = 0;
      for (let a = 0; a < n; a++) for (const b of adj[a]) if (b > a) s += pen(perm[a], perm[b]);
      if (s < bestS) { bestS = s; best = perm; }
    }
    return best;
  }

  const TOWER = '<svg viewBox="0 0 40 40" aria-hidden="true"><path class="tw-pole" d="M20 11V3.5"/><path class="tw-flag" d="M20.6 3.4l8.2 2.7-8.2 2.7z"/>' +
    '<path class="tw-b" d="M10 11h4v3h3.2v-3h5.6v3H26v-3h4v7.4H10z"/><path class="tw-b" d="M12 18h16l1.8 15.2H10.2z"/>' +
    '<rect class="tw-b" x="7.5" y="32.6" width="25" height="4.6" rx="1.6"/><path class="tw-h" d="M16.8 33.2v-4.6a3.2 3.2 0 0 1 6.4 0v4.6z"/><rect class="tw-h" x="18.9" y="21" width="2.2" height="3.6" rx="1"/></svg>';
  const CROSS = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M14 14l12 12M26 14L14 26"/></svg>';
  const ICON = '<svg viewBox="0 0 64 64"><path d="M32 17V7" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M33 6.5l12 4-12 4z" fill="#ffc928"/>' +
    '<path d="M17 17h6v5h5v-5h8v5h5v-5h6v11H17z" fill="#fff"/><path d="M20 28h24l3 22H17z" fill="#fff"/><rect x="13" y="49" width="38" height="7" rx="2.5" fill="#fff"/>' +
    '<path d="M27 50v-7a5 5 0 0 1 10 0v7z" fill="#7b5cff"/><rect x="30.3" y="31" width="3.4" height="5.4" rx="1.4" fill="#7b5cff"/></svg>';

  const CSS = `
.pz-torens{--edge:light-dark(#2a2340,#07070b);--thin:light-dark(rgba(30,20,60,.16),rgba(0,0,0,.34));--tw:light-dark(#241c3c,#fbf9ff);--twh:light-dark(#fff7d6,#2a2340);--two:light-dark(rgba(255,255,255,.5),#07070b);--xk:light-dark(rgba(36,28,60,.62),rgba(255,255,255,.72));--tk:2px;display:flex;flex-direction:column;align-items:center;gap:14px;padding:6px 0 4px;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
${PAL.map((p, i) => `.pz-torens .tr-c[data-k="${i}"]{--rc:light-dark(${p[0]},${p[1]})}`).join('\n')}
.pz-torens .tr-board{display:grid;width:min(100%,var(--bw));aspect-ratio:1;border:3px solid var(--edge);border-radius:14px;overflow:hidden;touch-action:none;outline:none;background:var(--edge);box-shadow:0 10px 30px -16px rgba(30,20,80,.55);position:relative;cursor:pointer}
.pz-torens .tr-board:focus{outline:none}.pz-torens .tr-board.kb:focus{box-shadow:0 0 0 3px var(--card),0 0 0 6px var(--sun)}
.pz-torens .tr-c{position:relative;background:var(--rc);display:grid;place-items:center;transition:filter .12s}
.pz-torens .tr-c::before{content:"";position:absolute;inset:0;pointer-events:none;border-style:solid;border-color:var(--thin);border-width:0 var(--br,1px) var(--bb,1px) 0;z-index:1}
.pz-torens .tr-c.eR::before{--br:0}.pz-torens .tr-c.eB::before{--bb:0}
.pz-torens .tr-e{position:absolute;pointer-events:none;background:var(--edge);z-index:2}
.pz-torens .tr-e.v{top:0;bottom:0;width:calc(var(--tk)*2);right:calc(var(--tk)*-1)}
.pz-torens .tr-e.h{left:0;right:0;height:calc(var(--tk)*2);bottom:calc(var(--tk)*-1)}
.pz-torens .tr-e.v.x1{top:calc(var(--tk)*-1)}.pz-torens .tr-e.v.x2{bottom:calc(var(--tk)*-1)}
.pz-torens .tr-e.h.x1{left:calc(var(--tk)*-1)}.pz-torens .tr-e.h.x2{right:calc(var(--tk)*-1)}
.pz-torens .tr-m{position:relative;z-index:3;width:80%;height:80%;display:grid;place-items:center;pointer-events:none}
.pz-torens .tr-m svg{width:100%;height:100%;display:block;overflow:visible}
.pz-torens .tr-c.x .tr-m{width:70%;height:70%}
.pz-torens .tr-c.x svg path,.pz-torens .tr-c.ax svg path{fill:none;stroke:var(--xk);stroke-width:3.4;stroke-linecap:round}
.pz-torens .tr-c.ax svg path{stroke-width:2.6;opacity:.42}
.pz-torens .tr-c.ax .tr-m{width:50%;height:50%}
.pz-torens .tw-b{fill:var(--tw);stroke:var(--two);stroke-width:1.1;paint-order:stroke;stroke-linejoin:round}
.pz-torens .tw-h{fill:var(--twh)}
.pz-torens .tw-pole{stroke:var(--tw);stroke-width:1.8;stroke-linecap:round;fill:none}
.pz-torens .tw-flag{fill:#ffb800;stroke:light-dark(#8a5a00,#ffd86b);stroke-width:.6;stroke-linejoin:round}
.pz-torens .tr-c.t svg{filter:drop-shadow(0 1.5px 0 light-dark(rgba(255,255,255,.55),rgba(0,0,0,.45)))}
.pz-torens .tr-c.t.new .tr-m{animation:tr-pop .26s cubic-bezier(.3,1.6,.5,1)}
.pz-torens .tr-c.x.new .tr-m{animation:tr-fade .14s ease-out}
.pz-torens .tr-c.bad::after{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--bad) 62%,transparent) 0 4px,transparent 4px 9px);box-shadow:inset 0 0 0 2px var(--bad)}
.pz-torens .tr-c.bad.t .tw-b{fill:light-dark(#a31f14,#ffd2cc)}
.pz-torens .tr-board.kb .tr-c.cur{outline:3px solid var(--sun);outline-offset:-5px}
.pz-torens .tr-c.hl::after{content:"";position:absolute;inset:3px;border-radius:8px;z-index:4;pointer-events:none;box-shadow:0 0 0 3px #fff,0 0 0 6px var(--g,#7b5cff);animation:tr-hint 1.4s ease-out forwards}
@media(hover:hover){.pz-torens .tr-board:not(.lock) .tr-c:hover{filter:brightness(1.06) saturate(1.05)}}
.pz-torens .tr-board.lock{cursor:default}
.pz-torens .tr-board.win .tr-c.x .tr-m,.pz-torens .tr-board.win .tr-c.ax .tr-m{opacity:0;transition:opacity .4s}
.pz-torens .tr-board.win .tr-c.t .tr-m{animation:tr-win .5s cubic-bezier(.3,1.7,.5,1) both;animation-delay:calc(var(--d,0)*90ms)}
.pz-torens .tr-board.win::after{content:"";position:absolute;inset:0;z-index:5;pointer-events:none;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.55) 48%,transparent 66%);background-size:250% 100%;animation:tr-shine 1.1s .3s ease-out both}
.pz-torens .tr-bar{display:flex;align-items:center;justify-content:space-between;gap:10px 16px;width:min(100%,var(--bw));flex-wrap:wrap;font-size:14px;color:var(--muted)}
.pz-torens .tr-prog{display:flex;align-items:center;gap:8px;font-weight:600}
.pz-torens .tr-pips{display:flex;gap:3px}
.pz-torens .tr-pips i{width:10px;height:14px;border-radius:3px 3px 2px 2px;background:var(--card2);border:1px solid var(--line);transition:background .2s,transform .2s}
.pz-torens .tr-pips i.on{background:var(--g,#7b5cff);border-color:var(--g,#7b5cff);transform:translateY(-2px)}
.pz-torens .tr-sw{display:inline-flex;align-items:center;gap:9px;cursor:pointer;font-weight:600;color:var(--ink);min-height:40px;background:none;border:0;padding:0 2px;font-size:14px}
.pz-torens .tr-sw span.k{width:38px;height:22px;border-radius:99px;background:var(--card2);border:1px solid var(--line);position:relative;transition:background .18s;flex:none}
.pz-torens .tr-sw span.k::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.35);transition:transform .18s}
.pz-torens .tr-sw[aria-checked=true] span.k{background:var(--g,#7b5cff);border-color:var(--g,#7b5cff)}
.pz-torens .tr-sw[aria-checked=true] span.k::after{transform:translateX(16px)}
.pz-torens .tr-sw:focus-visible{outline:3px solid var(--sun);outline-offset:3px;border-radius:8px}
.pz-torens .tr-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@keyframes tr-pop{0%{transform:scale(.3);opacity:0}100%{transform:scale(1);opacity:1}}
@keyframes tr-fade{0%{transform:scale(.6);opacity:0}100%{transform:scale(1);opacity:1}}
@keyframes tr-win{0%{transform:scale(1)}40%{transform:scale(1.32) translateY(-6%)}100%{transform:scale(1)}}
@keyframes tr-shine{0%{background-position:120% 0;opacity:1}100%{background-position:-60% 0;opacity:0}}
@keyframes tr-hint{0%{opacity:0;transform:scale(1.25)}20%{opacity:1;transform:scale(1)}75%{opacity:1}100%{opacity:0}}
@media(max-width:520px){.pz-torens{--tk:1.5px}.pz-torens .tr-board{border-radius:10px}}
@media(prefers-reduced-motion:reduce){.pz-torens .tr-board.win::after{display:none}}
`;
  function injectCss() {
    if (document.querySelector('style[data-game="' + ID + '"]')) return;
    const s = document.createElement('style');
    s.dataset.game = ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  const AUTO_KEY = 'pz:torens:auto';
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  function mount(el, ctx) {
    injectCss();
    const pz = generate(ctx.seed, ctx.difficulty);
    const n = pz.n, N = n * n, reg = pz.regions, sol = pz.solution;
    const solCell = sol.map((c, r) => r * n + c);
    const solSet = new Set(solCell);
    const colours = colourRegions(ctx.seed, n, reg);
    // 0 empty, 1 cross, 2 tower
    let b = new Uint8Array(N);
    let hist = [];
    let locked = !!ctx.done, won = false;
    let cur = 0;
    let auto = !!lsGet(AUTO_KEY, false);
    const timers = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };

    if (ctx.done) { for (const i of solCell) b[i] = 2; }
    else if (ctx.saved && typeof ctx.saved.b === 'string' && ctx.saved.b.length === N) {
      for (let i = 0; i < N; i++) b[i] = Math.max(0, Math.min(2, +ctx.saved.b[i] || 0));
      if (typeof ctx.saved.u === 'string' && ctx.saved.u) {
        try {
          hist = ctx.saved.u.split('|').map((mv) => mv.split(';').map((t) => t.split('.').map(Number)))
            .filter((mv) => mv.every((c) => c.length === 3 && c[0] >= 0 && c[0] < N && c.every((x) => Number.isInteger(x))));
        } catch { hist = []; }
      }
    }

    el.innerHTML = '';
    const root = document.createElement('div');
    root.className = 'pz-torens';
    root.style.setProperty('--bw', Math.min(600, n * 62) + 'px');
    root.style.setProperty('--g', '#7b5cff'); // the shell's .stage resets --g (see report)
    const board = document.createElement('div');
    board.className = 'tr-board' + (locked ? ' lock' : '');
    board.tabIndex = 0;
    board.setAttribute('role', 'grid');
    board.setAttribute('aria-label', 'Torens-puzzel ' + n + ' bij ' + n + '. Pijltjes verplaatsen, spatie wisselt, T zet een toren, X een kruisje.');
    board.style.gridTemplateColumns = 'repeat(' + n + ',minmax(0,1fr))';
    board.style.gridTemplateRows = 'repeat(' + n + ',minmax(0,1fr))';
    board.style.gap = '0';
    const cells = [], marks = [];
    for (let i = 0; i < N; i++) {
      const r = (i / n) | 0, c = i % n, g = reg[i];
      const d = document.createElement('div');
      d.className = 'tr-c';
      d.dataset.k = colours[g];
      d.setAttribute('role', 'gridcell');
      const right = c < n - 1 && reg[i + 1] !== g;
      const down = r < n - 1 && reg[i + n] !== g;
      if (c === n - 1 || right) d.classList.add('eR');
      if (r === n - 1 || down) d.classList.add('eB');
      if (right) {
        const e = document.createElement('i');
        e.className = 'tr-e v';
        // extend into corners where a horizontal border meets, so joints look solid
        if (r > 0 && (reg[i - n] !== g || reg[i - n + 1] !== reg[i + 1])) e.classList.add('x1');
        if (r < n - 1 && (reg[i + n] !== g || reg[i + n + 1] !== reg[i + 1])) e.classList.add('x2');
        d.appendChild(e);
      }
      if (down) {
        const e = document.createElement('i');
        e.className = 'tr-e h';
        if (c > 0 && (reg[i - 1] !== g || reg[i + n - 1] !== reg[i + n])) e.classList.add('x1');
        if (c < n - 1 && (reg[i + 1] !== g || reg[i + n + 1] !== reg[i + n])) e.classList.add('x2');
        d.appendChild(e);
      }
      const m = document.createElement('span');
      m.className = 'tr-m';
      d.appendChild(m);
      board.appendChild(d);
      cells.push(d); marks.push(m);
    }
    const bar = document.createElement('div');
    bar.className = 'tr-bar';
    bar.innerHTML = '<div class="tr-prog"><span class="tr-pips">' + '<i></i>'.repeat(n) + '</span><span class="tr-cnt"></span></div>' +
      '<button type="button" class="tr-sw" role="switch" aria-checked="' + auto + '"><span class="k"></span>Automatische kruisjes</button>';
    const live = document.createElement('div');
    live.className = 'tr-sr';
    live.setAttribute('aria-live', 'polite');
    root.append(board, bar, live);
    el.appendChild(root);
    const pips = [...bar.querySelectorAll('.tr-pips i')];
    const cnt = bar.querySelector('.tr-cnt');
    const sw = bar.querySelector('.tr-sw');

    /* ---------- rules ---------- */
    function conflicts() {
      const t = [];
      for (let i = 0; i < N; i++) if (b[i] === 2) t.push(i);
      const bad = new Set();
      for (let x = 0; x < t.length; x++) for (let y = x + 1; y < t.length; y++) {
        const i = t[x], j = t[y];
        const ri = (i / n) | 0, ci = i % n, rj = (j / n) | 0, cj = j % n;
        if (ri === rj || ci === cj || reg[i] === reg[j] || (Math.abs(ri - rj) <= 1 && Math.abs(ci - cj) <= 1)) { bad.add(i); bad.add(j); }
      }
      return { towers: t, bad };
    }
    function autoSet(towers) {
      const s = new Set();
      if (!auto) return s;
      for (const i of towers) for (const j of zoneOf(n, reg, i)) s.add(j);
      return s;
    }

    /* ---------- paint ---------- */
    const shown = new Int8Array(N).fill(-1);
    function paint(fresh) {
      const { towers, bad } = conflicts();
      const ax = autoSet(towers);
      for (let i = 0; i < N; i++) {
        const v = b[i] === 0 && ax.has(i) ? 3 : b[i];
        const c = cells[i];
        if (shown[i] !== v) {
          c.classList.toggle('x', v === 1);
          c.classList.toggle('t', v === 2);
          c.classList.toggle('ax', v === 3);
          marks[i].innerHTML = v === 2 ? TOWER : v === 1 || v === 3 ? CROSS : '';
          c.classList.toggle('new', !!(fresh && fresh.has(i)) && !P.reducedMotion());
          shown[i] = v;
          const r = ((i / n) | 0) + 1, col = (i % n) + 1;
          c.setAttribute('aria-label', 'Rij ' + r + ', kolom ' + col + ': ' + (v === 2 ? 'toren' : v === 1 ? 'kruisje' : v === 3 ? 'uitgesloten' : 'leeg'));
        }
        c.classList.toggle('bad', bad.has(i));
        c.classList.toggle('cur', i === cur);
      }
      pips.forEach((p, k) => p.classList.toggle('on', k < towers.length));
      cnt.textContent = towers.length + ' / ' + n + ' torens';
      return { towers, bad };
    }

    function save() {
      if (locked) return;
      const keep = hist.slice(-250);
      ctx.save({ b: Array.from(b).join(''), u: keep.map((mv) => mv.map((c) => c.join('.')).join(';')).join('|') });
    }

    function checkWin(towers, bad) {
      if (locked || towers.length !== n || bad.size) return;
      locked = won = true;
      board.classList.add('lock');
      // stagger the celebration in reading order
      towers.forEach((i, k) => cells[i].style.setProperty('--d', k));
      if (!P.reducedMotion()) board.classList.add('win');
      live.textContent = 'Opgelost!';
      ctx.save({ b: Array.from(b).join(''), u: '' });
      ctx.finish();
    }

    /** Apply a move: list of [i, newValue]. */
    function commit(changes, record = true) {
      const mv = [], fresh = new Set();
      for (const [i, nv] of changes) {
        if (b[i] === nv) continue;
        mv.push([i, b[i], nv]);
        b[i] = nv;
        fresh.add(i);
      }
      if (!mv.length) return false;
      if (record) hist.push(mv);
      const { towers, bad } = paint(fresh);
      if (mv.some((m) => m[2] === 2) && bad.size) {
        const nb = mv.filter((m) => m[2] === 2 && bad.has(m[0]));
        if (nb.length) live.textContent = 'Deze toren botst met een andere.';
      }
      save();
      checkWin(towers, bad);
      return true;
    }

    /* ---------- pointer: tap cycles, drag paints crosses ---------- */
    let drag = null, ptrFocus = false;
    const cellAt = (x, y) => {
      const rc = board.getBoundingClientRect();
      const bw = board.clientLeft;
      const w = rc.width - bw * 2, h = rc.height - bw * 2;
      const c = Math.floor(((x - rc.left - bw) / w) * n), r = Math.floor(((y - rc.top - bw) / h) * n);
      if (r < 0 || c < 0 || r >= n || c >= n) return -1;
      return r * n + c;
    };
    function onDown(e) {
      if (locked || (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2)) return;
      const i = cellAt(e.clientX, e.clientY);
      if (i < 0) return;
      e.preventDefault();
      ptrFocus = true;
      board.focus({ preventScroll: true });
      ptrFocus = false;
      board.classList.remove('kb');
      cur = i;
      if (e.button === 2) { commit([[i, b[i] === 1 ? 0 : b[i] === 0 ? 1 : b[i]]]); return; }
      drag = { id: e.pointerId, start: i, last: i, moved: false, mode: b[i] === 1 ? 0 : 1, mv: [] };
      try { board.setPointerCapture(e.pointerId); } catch {}
      paint();
    }
    function paintDrag(i) {
      if (b[i] === 2) return;
      const nv = drag.mode;
      if (drag.mode === 1 && b[i] !== 0) return;
      if (drag.mode === 0 && b[i] !== 1) return;
      drag.mv.push([i, b[i], nv]);
      b[i] = nv;
      const f = new Set([i]);
      paint(f);
    }
    function onMove(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const i = cellAt(e.clientX, e.clientY);
      if (i < 0 || i === drag.last) return;
      if (!drag.moved) { drag.moved = true; paintDrag(drag.start); }
      // fill cells along the line so fast swipes don't skip any
      const r0 = (drag.last / n) | 0, c0 = drag.last % n, r1 = (i / n) | 0, c1 = i % n;
      const steps = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
      for (let s = 1; s <= steps; s++) {
        const rr = Math.round(r0 + ((r1 - r0) * s) / steps), cc = Math.round(c0 + ((c1 - c0) * s) / steps);
        paintDrag(rr * n + cc);
      }
      drag.last = i;
      cur = i;
    }
    function onUp(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      if (e.type === 'pointercancel' && !d.moved) return;
      if (!d.moved) {
        const i = d.start;
        commit([[i, (b[i] + 1) % 3]]);
        return;
      }
      if (d.mv.length) { hist.push(d.mv); save(); }
      paint();
    }
    board.addEventListener('pointerdown', onDown);
    board.addEventListener('pointermove', onMove);
    board.addEventListener('pointerup', onUp);
    board.addEventListener('pointercancel', onUp);
    board.addEventListener('contextmenu', (e) => e.preventDefault());

    /* ---------- keyboard ---------- */
    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key;
      const r = (cur / n) | 0, c = cur % n;
      let handled = true;
      if (k === 'ArrowUp') cur = ((r + n - 1) % n) * n + c;
      else if (k === 'ArrowDown') cur = ((r + 1) % n) * n + c;
      else if (k === 'ArrowLeft') cur = r * n + ((c + n - 1) % n);
      else if (k === 'ArrowRight') cur = r * n + ((c + 1) % n);
      else if (locked) handled = false;
      else if (k === ' ' || k === 'Enter') commit([[cur, (b[cur] + 1) % 3]]);
      else if (k === 'x' || k === 'X') commit([[cur, b[cur] === 1 ? 0 : 1]]);
      else if (k === 't' || k === 'T') commit([[cur, b[cur] === 2 ? 0 : 2]]);
      else if (k === 'Backspace' || k === 'Delete') commit([[cur, 0]]);
      else handled = false;
      if (!handled) return;
      e.preventDefault();
      board.classList.add('kb');
      paint();
    }
    board.addEventListener('keydown', onKey);
    board.addEventListener('blur', () => board.classList.remove('kb'));
    board.addEventListener('focus', () => { if (!ptrFocus && !locked) { board.classList.add('kb'); paint(); } });

    sw.addEventListener('click', () => {
      auto = !auto;
      lsSet(AUTO_KEY, auto);
      sw.setAttribute('aria-checked', auto);
      paint();
    });

    /* ---------- tools ---------- */
    function flash(i) {
      const c = cells[i];
      c.classList.remove('hl');
      void c.offsetWidth;
      c.classList.add('hl');
      later(() => c.classList.remove('hl'), 1500);
    }
    function hint() {
      if (locked) return false;
      // first remove a wrong tower
      for (let i = 0; i < N; i++) if (b[i] === 2 && !solSet.has(i)) {
        commit([[i, 0]]);
        cur = i; paint(); flash(i);
        live.textContent = 'Deze toren stond verkeerd en is weggehaald.';
        return true;
      }
      // then place the most constrained missing tower (smallest region first)
      const size = new Array(n).fill(0);
      for (const g of reg) size[g]++;
      const missing = solCell.filter((i) => b[i] !== 2).sort((x, y) => size[reg[x]] - size[reg[y]] || x - y);
      if (!missing.length) return false;
      const i = missing[0];
      commit([[i, 2]]);
      if (!locked) { cur = i; paint(); flash(i); live.textContent = 'Er is een toren geplaatst.'; }
      return true;
    }
    function undo() {
      if (locked || !hist.length) return;
      const mv = hist.pop();
      const fresh = new Set();
      for (let k = mv.length - 1; k >= 0; k--) { b[mv[k][0]] = mv[k][1]; fresh.add(mv[k][0]); }
      cur = mv[mv.length - 1][0];
      const { towers, bad } = paint(fresh);
      save();
      checkWin(towers, bad);
    }
    function reset() {
      if (locked) return;
      b = new Uint8Array(N);
      hist = [];
      paint();
      save();
    }

    paint();
    if (locked) board.classList.add('lock');

    return {
      destroy() { for (const t of timers) clearTimeout(t); timers.clear(); drag = null; },
      reset, hint, undo,
    };
  }

  P.register({
    id: ID,
    name: 'Torens',
    kind: 'daily',
    tagline: 'Eén toren per rij, kolom en kleurvlak.',
    color: '#7b5cff',
    icon: ICON,
    par: [60, 120, 240],
    howTo: '<p>Zet precies <b>één toren</b> in elke rij, elke kolom en elk kleurvlak.</p>' +
      '<ul><li>Twee torens mogen elkaar <b>nooit raken</b>, ook niet schuin.</li>' +
      '<li>Tik of klik op een vakje: leeg → kruisje → toren → leeg. Kruisjes zijn je eigen notities voor vakjes waar zeker geen toren kan.</li>' +
      '<li>Sleep over het bord om snel een rij kruisjes te zetten (begin je op een kruisje, dan gum je ze weg). Rechtsklik zet ook een kruisje.</li>' +
      '<li>Toetsenbord: pijltjes om te bewegen, spatie of Enter wisselt, <b>T</b> zet een toren, <b>X</b> een kruisje en Backspace maakt leeg.</li>' +
      '<li>Botsende torens kleuren rood gestreept. Zet je <i>Automatische kruisjes</i> aan, dan zie je meteen welke vakjes zijn uitgesloten.</li></ul>' +
      '<p>Er is altijd precies één oplossing, en je vindt hem met logisch nadenken.</p>',
    mount,
    generate,
    solve,
    _api: api,
  });
})();
