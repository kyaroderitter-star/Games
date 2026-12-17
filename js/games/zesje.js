/* Pauze — Zesje: 6×6 number placement with 2×3 blocks. */
(() => {
  const P = window.Pauze;
  const ID = 'zesje';
  const N = 6, NN = 36, ALL = 63;

  /* =========================================================
     Geometry
     ========================================================= */
  const rowOf = (i) => (i / N) | 0;
  const colOf = (i) => i % N;
  const boxOf = (i) => ((rowOf(i) >> 1) * 2) + ((colOf(i) / 3) | 0);
  const UNITS = []; // 0-5 rows, 6-11 cols, 12-17 blocks
  for (let r = 0; r < N; r++) UNITS.push(Array.from({ length: N }, (_, c) => r * N + c));
  for (let c = 0; c < N; c++) UNITS.push(Array.from({ length: N }, (_, r) => r * N + c));
  for (let b = 0; b < N; b++) {
    const r0 = (b >> 1) * 2, c0 = (b & 1) * 3, u = [];
    for (let r = r0; r < r0 + 2; r++) for (let c = c0; c < c0 + 3; c++) u.push(r * N + c);
    UNITS.push(u);
  }
  const UNITS_OF = Array.from({ length: NN }, (_, i) => [rowOf(i), N + colOf(i), 2 * N + boxOf(i)]);
  const PEERS = Array.from({ length: NN }, (_, i) => {
    const s = new Set();
    for (const u of UNITS_OF[i]) for (const j of UNITS[u]) if (j !== i) s.add(j);
    return [...s].sort((a, b) => a - b);
  });
  const BIT = (d) => 1 << (d - 1);
  const POP = Array.from({ length: 64 }, (_, m) => { let c = 0; while (m) { c += m & 1; m >>= 1; } return c; });
  const LOWD = Array.from({ length: 64 }, (_, m) => { for (let d = 1; d <= 6; d++) if (m & BIT(d)) return d; return 0; });
  const digitsOf = (m) => { const a = []; for (let d = 1; d <= 6; d++) if (m & BIT(d)) a.push(d); return a; };

  /* =========================================================
     Fast bitmask solver: number of solutions (capped)
     ========================================================= */
  function countSolutions(grid, cap = 2) {
    const g = grid.slice();
    const rm = new Array(N).fill(0), cm = new Array(N).fill(0), bm = new Array(N).fill(0);
    for (let i = 0; i < NN; i++) {
      const d = g[i];
      if (!d) continue;
      const b = BIT(d), r = rowOf(i), c = colOf(i), x = boxOf(i);
      if ((rm[r] | cm[c] | bm[x]) & b) return 0;
      rm[r] |= b; cm[c] |= b; bm[x] |= b;
    }
    let count = 0;
    (function rec() {
      let best = -1, bestMask = 0, bestPop = 7;
      for (let i = 0; i < NN; i++) {
        if (g[i]) continue;
        const m = ALL & ~(rm[rowOf(i)] | cm[colOf(i)] | bm[boxOf(i)]);
        const p = POP[m];
        if (p < bestPop) { best = i; bestMask = m; bestPop = p; if (p <= 1) break; }
      }
      if (best < 0) { count++; return; }
      if (!bestPop) return;
      const r = rowOf(best), c = colOf(best), x = boxOf(best);
      for (let d = 1; d <= 6 && count < cap; d++) {
        const b = BIT(d);
        if (!(bestMask & b)) continue;
        g[best] = d; rm[r] |= b; cm[c] |= b; bm[x] |= b;
        rec();
        g[best] = 0; rm[r] &= ~b; cm[c] &= ~b; bm[x] &= ~b;
      }
    })();
    return count;
  }

  /* =========================================================
     Random full grid
     ========================================================= */
  function fullGrid(r) {
    const g = new Array(NN).fill(0);
    const rm = new Array(N).fill(0), cm = new Array(N).fill(0), bm = new Array(N).fill(0);
    const order = [1, 2, 3, 4, 5, 6];
    (function rec(i) {
      if (i === NN) return true;
      const ro = rowOf(i), co = colOf(i), bo = boxOf(i);
      const m = ALL & ~(rm[ro] | cm[co] | bm[bo]);
      for (const d of P.shuffle(r, order)) {
        const b = BIT(d);
        if (!(m & b)) continue;
        g[i] = d; rm[ro] |= b; cm[co] |= b; bm[bo] |= b;
        if (rec(i + 1)) return true;
        g[i] = 0; rm[ro] &= ~b; cm[co] &= ~b; bm[bo] &= ~b;
      }
      return false;
    })(0);
    // Relabel digits, permute rows inside bands, bands, columns inside stacks and stacks.
    const lab = [0].concat(P.shuffle(r, [1, 2, 3, 4, 5, 6]));
    const bands = P.shuffle(r, [0, 1, 2]);
    const rows = [];
    for (const b of bands) rows.push(...P.shuffle(r, [b * 2, b * 2 + 1]));
    const stacks = P.shuffle(r, [0, 1]);
    const cols = [];
    for (const s of stacks) cols.push(...P.shuffle(r, [s * 3, s * 3 + 1, s * 3 + 2]));
    const out = new Array(NN);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) out[y * N + x] = lab[g[rows[y] * N + cols[x]]];
    return out;
  }

  /* =========================================================
     Human-style logical solver (used for grading and hints)
     ========================================================= */
  function candidatesFrom(vals) {
    const cand = new Array(NN).fill(0);
    for (let i = 0; i < NN; i++) {
      if (vals[i]) continue;
      let used = 0;
      for (const j of PEERS[i]) if (vals[j]) used |= BIT(vals[j]);
      cand[i] = ALL & ~used;
    }
    return cand;
  }
  function place(vals, cand, i, d) {
    vals[i] = d; cand[i] = 0;
    const b = BIT(d);
    for (const j of PEERS[i]) cand[j] &= ~b;
  }
  const UNIT_ORDER = [12, 13, 14, 15, 16, 17, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  function placedIn(vals, u) { let m = 0; for (const j of UNITS[u]) if (vals[j]) m |= BIT(vals[j]); return m; }

  function findSingle(vals, cand) {
    // Hidden single in a block is the friendliest deduction, then naked singles, then rows/cols.
    for (const u of UNIT_ORDER.slice(0, 6)) { const s = hiddenIn(vals, cand, u); if (s) return s; }
    for (let i = 0; i < NN; i++) if (!vals[i] && POP[cand[i]] === 1) return { kind: 'naked', i, d: LOWD[cand[i]], level: 1 };
    for (const u of UNIT_ORDER.slice(6)) { const s = hiddenIn(vals, cand, u); if (s) return s; }
    return null;
  }
  function hiddenIn(vals, cand, u) {
    const have = placedIn(vals, u);
    for (let d = 1; d <= 6; d++) {
      const b = BIT(d);
      if (have & b) continue;
      let at = -1, n = 0;
      for (const j of UNITS[u]) if (!vals[j] && (cand[j] & b)) { at = j; n++; }
      if (n === 1) return { kind: 'hidden', i: at, d, unit: u, level: 1 };
    }
    return null;
  }
  // Each elimination technique: returns { level, name, cells:[...], unit } after applying, or null.
  function elimPointing(vals, cand) {
    for (let b = 0; b < N; b++) {
      const box = UNITS[12 + b];
      for (let d = 1; d <= 6; d++) {
        const bit = BIT(d);
        const cs = box.filter((j) => !vals[j] && (cand[j] & bit));
        if (cs.length < 2) continue;
        for (const lineOf of [rowOf, colOf]) {
          const l = lineOf(cs[0]);
          if (!cs.every((j) => lineOf(j) === l)) continue;
          const u = lineOf === rowOf ? l : N + l;
          let hit = false;
          for (const j of UNITS[u]) if (boxOf(j) !== b && !vals[j] && (cand[j] & bit)) { cand[j] &= ~bit; hit = true; }
          if (hit) return { level: 2, name: 'pointing', unit: 12 + b, d };
        }
      }
    }
    for (let u = 0; u < 12; u++) {
      for (let d = 1; d <= 6; d++) {
        const bit = BIT(d);
        const cs = UNITS[u].filter((j) => !vals[j] && (cand[j] & bit));
        if (cs.length < 2) continue;
        const b = boxOf(cs[0]);
        if (!cs.every((j) => boxOf(j) === b)) continue;
        let hit = false;
        for (const j of UNITS[12 + b]) if (!UNITS[u].includes(j) && !vals[j] && (cand[j] & bit)) { cand[j] &= ~bit; hit = true; }
        if (hit) return { level: 2, name: 'claiming', unit: u, d };
      }
    }
    return null;
  }
  function elimSubsets(vals, cand, size, level) {
    for (const u of UNIT_ORDER) {
      const free = UNITS[u].filter((j) => !vals[j]);
      if (free.length <= size) continue;
      // naked subset
      const combos = combinations(free, size);
      for (const cs of combos) {
        let m = 0;
        for (const j of cs) m |= cand[j];
        if (POP[m] !== size) continue;
        let hit = false;
        for (const j of free) if (!cs.includes(j) && (cand[j] & m)) { cand[j] &= ~m; hit = true; }
        if (hit) return { level, name: 'naked' + size, unit: u, cells: cs };
      }
      // hidden subset
      const missing = digitsOf(ALL & ~placedIn(vals, u));
      for (const ds of combinations(missing, size)) {
        let dm = 0;
        for (const d of ds) dm |= BIT(d);
        const cs = free.filter((j) => cand[j] & dm);
        if (cs.length !== size) continue;
        if (!ds.every((d) => cs.some((j) => cand[j] & BIT(d)))) continue;
        let hit = false;
        for (const j of cs) if (cand[j] & ~dm) { cand[j] &= dm; hit = true; }
        if (hit) return { level, name: 'hidden' + size, unit: u, cells: cs };
      }
    }
    return null;
  }
  function elimXWing(vals, cand) {
    for (const base of [0, N]) {
      for (let d = 1; d <= 6; d++) {
        const bit = BIT(d);
        const pos = [];
        for (let k = 0; k < N; k++) {
          const cs = UNITS[base + k].filter((j) => !vals[j] && (cand[j] & bit));
          pos.push(cs.length === 2 ? cs.map(base ? rowOf : colOf) : null);
        }
        for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) {
          if (!pos[a] || !pos[b] || pos[a][0] !== pos[b][0] || pos[a][1] !== pos[b][1]) continue;
          let hit = false;
          for (const o of pos[a]) {
            const cross = UNITS[(base ? 0 : N) + o];
            for (const j of cross) {
              const k = base ? colOf(j) : rowOf(j);
              if (k === a || k === b || vals[j] || !(cand[j] & bit)) continue;
              cand[j] &= ~bit; hit = true;
            }
          }
          if (hit) return { level: 3, name: 'xwing', d };
        }
      }
    }
    return null;
  }
  function combinations(arr, k) {
    const out = [];
    (function rec(s, cur) {
      if (cur.length === k) { out.push(cur.slice()); return; }
      for (let i = s; i < arr.length; i++) { cur.push(arr[i]); rec(i + 1, cur); cur.pop(); }
    })(0, []);
    return out;
  }
  function elimStep(vals, cand) {
    return elimPointing(vals, cand) || elimSubsets(vals, cand, 2, 2) || elimSubsets(vals, cand, 3, 3) || elimXWing(vals, cand);
  }
  /** Number of different cells that can be filled right now with a single. */
  function availableSingles(vals, cand) {
    let n = 0;
    const seen = new Array(NN).fill(false);
    for (let i = 0; i < NN; i++) if (!vals[i] && POP[cand[i]] === 1) { seen[i] = true; n++; }
    for (let u = 0; u < 18; u++) {
      const have = placedIn(vals, u);
      for (let d = 1; d <= 6; d++) {
        const b = BIT(d);
        if (have & b) continue;
        let at = -1, c = 0;
        for (const j of UNITS[u]) if (!vals[j] && (cand[j] & b)) { at = j; c++; }
        if (c === 1 && !seen[at]) { seen[at] = true; n++; }
      }
    }
    return n;
  }
  /** Grade a puzzle: { ok, level, l2 (pair/pointing steps), l3 (triples/x-wing), singles, tight (steps with one option) } */
  function grade(givens) {
    const vals = givens.slice();
    const cand = candidatesFrom(vals);
    let level = 1, l2 = 0, l3 = 0, singles = 0, tight = 0;
    for (;;) {
      let empty = 0;
      for (let i = 0; i < NN; i++) if (!vals[i]) { empty++; if (!cand[i]) return { ok: false }; }
      if (!empty) return { ok: true, level, l2, l3, singles, tight };
      const s = findSingle(vals, cand);
      if (s) { if (availableSingles(vals, cand) <= 1) tight++; place(vals, cand, s.i, s.d); singles++; continue; }
      const e = elimStep(vals, cand);
      if (!e) return { ok: false, level: 9 };
      if (e.level === 2) l2++; else l3++;
      level = Math.max(level, e.level);
    }
  }
  function singlesSolvable(givens) {
    const vals = givens.slice();
    const cand = candidatesFrom(vals);
    for (;;) {
      let empty = 0;
      for (let i = 0; i < NN; i++) if (!vals[i]) { empty++; if (!cand[i]) return false; }
      if (!empty) return true;
      const s = findSingle(vals, cand);
      if (!s) return false;
      place(vals, cand, s.i, s.d);
    }
  }

  /* =========================================================
     Generator
     ========================================================= */
  const SYMS = ['rot180', 'rot180', 'mirrorLR', 'mirrorTB', 'diag', 'rot90', 'none', 'none'];
  function orbitOf(i, sym) {
    const r = rowOf(i), c = colOf(i), s = new Set([i]);
    const at = (y, x) => y * N + x;
    if (sym === 'rot180') s.add(at(5 - r, 5 - c));
    else if (sym === 'mirrorLR') s.add(at(r, 5 - c));
    else if (sym === 'mirrorTB') s.add(at(5 - r, c));
    else if (sym === 'diag') s.add(at(c, r));
    else if (sym === 'rot90') { s.add(at(c, 5 - r)); s.add(at(5 - r, 5 - c)); s.add(at(5 - c, r)); }
    return [...s].sort((a, b) => a - b);
  }
  function orbitsFor(sym) {
    const seen = new Set(), out = [];
    for (let i = 0; i < NN; i++) {
      if (seen.has(i)) continue;
      const o = orbitOf(i, sym);
      o.forEach((j) => seen.add(j));
      out.push(o);
    }
    return out;
  }
  /* Validity-preserving transforms: rows inside bands, bands, columns inside stacks, stacks. */
  const ROW_PERMS = [], COL_PERMS = [];
  {
    const perms = (a) => (a.length <= 1 ? [a] : a.flatMap((x, k) => perms(a.slice(0, k).concat(a.slice(k + 1))).map((p) => [x].concat(p))));
    for (const bp of perms([0, 1, 2])) for (let m = 0; m < 8; m++) {
      const p = [];
      bp.forEach((b, k) => { const sw = (m >> k) & 1; p.push(b * 2 + sw, b * 2 + 1 - sw); });
      ROW_PERMS.push(p);
    }
    for (const sp of [[0, 1], [1, 0]]) for (const a of perms([0, 1, 2])) for (const b of perms([0, 1, 2])) {
      COL_PERMS.push([].concat(a.map((x) => sp[0] * 3 + x), b.map((x) => sp[1] * 3 + x)));
    }
  }
  // cell map: new position of cell i
  const cellMap = (rp, cp) => Array.from({ length: NN }, (_, i) => rp[rowOf(i)] * N + cp[colOf(i)]);
  const SYM_GEN = {
    rot180: (i) => NN - 1 - i,
    mirrorLR: (i) => rowOf(i) * N + 5 - colOf(i),
    mirrorTB: (i) => (5 - rowOf(i)) * N + colOf(i),
    diag: (i) => colOf(i) * N + rowOf(i),
    rot90: (i) => colOf(i) * N + 5 - rowOf(i),
    none: (i) => i,
  };
  const TRANSFORMS = {}; // per symmetry: cell maps that keep that symmetry intact
  function transformsFor(sym) {
    if (TRANSFORMS[sym]) return TRANSFORMS[sym];
    const S = SYM_GEN[sym], out = [];
    for (const rp of ROW_PERMS) for (const cp of COL_PERMS) {
      const T = cellMap(rp, cp);
      let ok = true;
      for (let i = 0; i < NN && ok; i++) if (T[S(i)] !== S(T[i])) ok = false;
      if (ok) out.push(T);
    }
    return (TRANSFORMS[sym] = out);
  }
  /** Canonical key of a givens pattern under all transforms + relabelling (for de-duplication in tests). */
  function canon(g) {
    let best = null;
    for (const T of transformsFor('none')) {
      const h = new Array(NN).fill(0);
      for (let i = 0; i < NN; i++) h[T[i]] = g[i];
      const lab = [0], o = [];
      let k = 0;
      for (let i = 0; i < NN; i++) { const v = h[i]; if (v && !lab[v]) lab[v] = ++k; o.push(v ? lab[v] : 0); }
      const s = o.join('');
      if (best === null || s < best) best = s;
    }
    return best;
  }
  const TARGET = { 1: [16, 18], 2: [12, 14], 3: [9, 12] };

  /* Easy: built from scratch. Random full grid, then clues removed (in symmetric orbits) while the
     puzzle stays solvable with singles alone (which also proves the solution is unique). */
  function easyAttempt(seed) {
    const r = P.rng(seed);
    const sol = fullGrid(r);
    const sym = P.pick(r, SYMS);
    const order = P.shuffle(r, orbitsFor(sym));
    const [lo, hi] = TARGET[1];
    const target = P.randInt(r, lo, hi);
    const g = sol.slice();
    let clues = NN;
    for (const o of order) {
      if (clues <= target) break;
      if (clues - o.length < lo) continue;
      for (const j of o) g[j] = 0;
      if (singlesSolvable(g)) clues -= o.length;
      else for (const j of o) g[j] = sol[j];
    }
    return { givens: g, solution: sol, sym, clues };
  }

  /* Medium and hard: on a 6×6 board fewer than 1 in 200 random minimal puzzles needs more than singles
     (1 in 1000 with symmetric clues), far too rare to find within a few milliseconds. So these start from
     a bank of hard clue patterns found offline (tests/zesje_bank.js, tests/zesje_mkbank.js) and get a fresh
     look every day: random digit relabelling plus a random row/band/column/stack shuffle that keeps the
     pattern's symmetry (up to 3456 x 720 variants per pattern). Every result is re-verified below. */
  const BANK = {2:{rot180:'AAAJADVHEODFjAXAAAAAABRcCAjDAHFLVAAAJAZAAAVAcBAFAAAnARBAACVAEHFjEHAGVAAjBOAVAAEBFjHVAAGADHBAAOVAcHVCBFADBAAjAAHACDLAFjAPVjAGAAAAHACDAcpMDAqOAEAABRAAVAAcODEAACAApVABAAHRADBcVAMGAAOAAABODcDBAAcVFHDVAAHODEAAAjCcFAAAOOGEJAVAcABAFqAHADADAsHRcAjAAAqCAAAGABsEABOCAZAABVAAKAjFqAAHOXBAAAVEAAAjNGDABRAcACEAAAAOHAFAscAAHARAEjBVFcAWAGAAAHACDABcVDEHAVjAGAABAODECADjAOVqFAOAABAAOZAcRREAZCAAjAAHACAKSABjAeNAOABABOVAAEECAAjcjAAGEjAAJCDABcAABcAjOUAAAJAAAWEACVAHpAAAbAJAAAVCOEAAjDVCAAArABCAHVAcFODAGEAcOAAJAOABXAAAARcAFAnAHAODAEcAVBAFVAqGADBACVAcEABHAOFAEcAH',mirrorLR:'BRcEAOAeAXAnDAqAAAAJAXALjACRAkAAAHAGHREAAAOnDAAACMcAdAAAAJAZFSHVACPAhAAAAAAJAZAAAPAhpARVABAAAHREVAFlAbAAAOnDAAAHREjABVACAAAOnDBAOVAEAAASAmAAAeAbHREAAAcAFAXAOuDAAAAAAHRECLVAAAclDAaAAJAVABAhAjACOpEAAAHREAAAOABBAVVAFjdDBAOOADCAVcABAAAaAsHREAAAAMAVAGjZBBAVBRccABAAAFLqCAHAeAAAAHREEAHjLGAiAqACBRcVACjADDAjGAVcAGAJAOABDAcAfAFAqqAFBAOAZAAkAEAjAMAqABHACARAAeAVAFOADAaAHACAZAATAcAGAeAOADAJAVAEHADAdABAjcmBHACAWAVAEFAOOADDAHAJAVABcAFBAcAvADAH',mirrorTB:'AAABODEDBCFEFHCAAAAAABRAAVeAjbDNAAAABRcAAAAnAAWAAAACMVHOZAAAAcCAHFAAAOqfHAACVBAAhAAsGcDVAABARABAJAAfAAACAEAkBODVAAAAWAAejAAGcFBAAOADVeAHTAcAFDAAHACDAASAjbAcCAAjAEAABARAEJAFWAAhAAACAAHODADPAElAcGAAAOHAAARAAHfAjJArAjAAAABAOZDAHCAjAHfAAFBODcAAAAWAAlVAAFqEBODcAAAAnAAUVAAGcFAAHODEcjAHVAjCBAAcBAAOVcAEVAFHHjODAAJDAAACfAApAAAAFPEAABAJAVfAApAAPAcAGAJADAAOcAHOAjAAqrAEAHCVEAABFAGEcFAAjDBCAAVcAFOAGVAqHCDAHRAEAHAFOAEqBAjjdAABOBADejAtHAGAFACq',diag:'AHRAALHOAAAAkAcsAAHACDcFCqAAAAAAGvAZBAOOVcChHAHAKOAAAAAABAREBXFCjAAAAmHAJAVZBOAAAFAHfCjAAABAOVBEAAAFABOAGGCHBODcVORAEAAAFAAVcBHARAAAAAeAFAcqBVHqJAAZBAAAADAdAEFAGHBOVcAOVjqAAAmqCAAjBCAXEBAcATAEAAAEGCHCDAAcAAAjEPFGAcFAAAABREFVCEAFAAACMDBOAZAAcDAAVhAGAAFBJDcVCHAOAdAATAAAACBCAVOAEDAHVjABqAACBAAOVAEBDAOFAAGAKjHREAcASjAVAAAABcAXBCDOVLEAAVACDAAlDABCAOVBDAAcAFAAGGBcAHRABAOAEEFAqABHcVAAHAODEAOAABHjCCBjAHACADOEAAVBAAnGDHHAAAOVECjAjcGZAAADHCDAAcAFAOjGCAAjDCHARAEAAAMFAAOVAjqCAABARcFqAEAjCEqqAABACVAcAEHAHAFcBHAqBAOODBAEAEjCqAADCGBAOVOACEVAVCjcAAGA',rot90:'HCDAAAckAAZFAAAjOBAAABRcEAHCAjFLVAAAHREAAAcACjAGAAAOnDAAABRcDAOFAqCnVAAAHODEAHAAFcAABAqqDBBCACAKVAAAAEKAjAqVHACAVAAJcETAAGAOABBAAAODAfOCWAOFAAAqAHACDHDAEjAVGVOAGAABABOVcAjFAGDCcAcAHODABAEAFjAHAcAqCEAHOVEABACOAcAjGCFA',none:'HCDOEBAVAAAAnACAOEBCVVBcCcjqAASAAAAAHACAWAAEKAAAclVAAEAJDOEBcPAAjAAAAVACAAAHRECADDAhAAABjCHCVAAACAhcDAOAtABABCVAAAcTAFHAADAAWjAAAHODcDjAqHrACAcAHAAARHAAEAMRAAAVsAAAAJDAAOAfCFFEVAAGAAAJADEABmAEAOhABAHOVAVAAhqqACAAAAuOBCDAOhAaAHAAAAAFECHREAAAAVAlAAAJFAnBBARCVAAAecAAEjWAAABOAAVAABDVCEOnAEAAABOAADDEAEHCAlcAAFBREDAHcAAFVAAFAEAGHACCAAADEVcAcAjGEDABAAJVAcACaAEAHVAFHRAVAAAEACAjAjBOFcAAJAKADAAcjVjAqGcABOAVCAAAcHAAjEqGDFAHCVAABAAOAcnBODAjBACAVAEjAqAEAcPAOqJADEjHBAVAAFOAjADA'},3:{rot180:'ABRAAAAOVBEAAAAmqAJVAAAAVBAAcCAAAAFtBODAAACAEHAOAAAOFqBODAAAEAjDAHAAAqEVBCDAAAEABjAcAAAqVHJAAVAADAEcAjAACAAWAABACVcjHDFEFOAHAAHAACVAECAAOjADqAAEAAJADAAcFOGAAOAvAABAOVAAcFAAjEAAGGAHHACABADEFjcVAjAcAGAHRABAAcVDFAAVAPDAHAACZAAHODFAAscAAGHODDAAAcFjBAAAcVFCAABODEAVAAEAcHFqAAAAJODAAcAAFAAOBKAAAHOADBAAcFAAqOADCAAHOCDAABAAcAAjqBFAAJDDAcVAAAAFEAVqZAHCADOEFAAAAcVEqAqDAAHCDAAcjBCAAHOGAAAHACAVEVFjDcGAHAEAAHOAADDCAAOcOAAFGAAHODAAAcBVCAAAjGDAAHAOAVBEAAVjGAEAFABACAVACAEjAOAEAVAqAHCDAAAhAArAAAcHCAAHRAEAHAcCAFAVAhBABAAACVcDAAHEFqAAAqABCAAZAVHFCAnAAVHAJAAVCAEBAAHOAOFAAsJAAAWAhAAAAnAuAAAbAHCADHAcFOBAGVAcGAABCVHAAcjGEAADEcVAHAOAVBAEFcjAjBABAGBAOARAcAVCAFAsADAH',mirrorLR:'AAABRcAAAFZOEAVApABAOAZAVAFFAVAtADAcAJACAVASAjACOAEAiAHACARAcADAaAAJAVAGHACARABAcAeAVAFArA',mirrorTB:'JAVAAAAZBAKFAAAtAH',diag:'HCDAEBAjAWFAAAARAAHACDAhAAAAEGBAAbFAAHACVEaqAAAAAAKDAjHCVAABAAAVEAcAFBAiJAVcBAAAADFHjDcAAAHOVEAAOFHAjAjHOAAABOVcAHVAAAAjMEAAAAHCDAAAAVCOAcAEAcjAHOVAAAcARAEAjHAAVBAHACVBZAFAAAAADDqOABAARcCAVmAABcOAAAHCVAOAEBAjHOqFHAAAHCAAZAFAAPAFAAqAFABCAOVACcAjAAAAaAAHAABACVAAEFAqCGAHqAAABARcCAjEAAFcAqAABAAODAAEADjGAACABVBAAOADAAEAFOAEjEqAHOADAAVEAAHFAABADqBCAOVHDcAHAAEADAAjHOVAAcjAEABAhAAAVABOAZAAOEAAHVAFOAAGJAAVAEAAhAGAAVBEHVAHACDAcAAFAcACkAAVHAAACAAVCEDAAAFAjqHODAAHcABAFAEAAqHEBACXAAAHAAAcAEFcArAJAAADHEAcjAAAGDAOAABAOVEAjAAGCVAqCAAJAAAVHAcVACFqAAGABAOVBEAOADAFOAAEDAHCAAVEDAcjAAAOAGADBODcAAHAOAAEAHCOFqAHCDAAcABAFcACAjqEAJAAAVcADjEADACAjqJAAVcAFVOAAFAqAAGE',rot90:'BCAAOBVAOCAEOFAAqc',none:'AAAAABCAVAhAOAqtAAAAAJAAAAVAcpAmAGAAAAHAOVAAAZAABFcAjAHAOAOVAAAAECOjAcAGAAABOADAcjAqADAcAOBRAVAOAAAAAhAqACGABARAAACAAcFAACrAAABAAAODAcFABAnVAAAAHCAAVEABmAAAEAAAjAAHCXAEAEjAABjDAAAAAAHJAAAVEAAAAkAGACBAAAODAAAEAMAAAOEqAAHOAZEAAAjqAAAFqcAAHCADhAGAAAOAAtACAAAHCDAAEFVAAqAOBGHAACVAAEVAAOAAAEjBHACAAVEAjjAGOFEAAABAAODAcFVAABjcOAAABOVcAAAHTAAACAAADqAAHOADAcjAVCAAAcOGAAJAADEAAOAFmHOAAAAAHACAZAAjADAHjhAABAACVADASAcAADFAGAAAHBCDcAAVjAAAbDEAABAAARAcHAAFTAADAAAJAAADEAAjOGAEOAAFAABACVLjAAqAAEAAcNABCDEACjAAAFOqAEAABAAAODAAHACEcFqAjAJAAVBAAAHAEFBFGAjAHAAARAAASAFAAiAGAFAJAADAXAHHAAcAFAEAAHRAAHCVEcAAFAAAGAAAHAOABDAEBAAAjvCAABCHDAAcAAjBGAAAAjABOOADAcHVAEDFAGAAAABOAVAcAjCAcqAFEAAABBOAVAEAjAcAGAAjABAJDAEAAAOjAqHAACHCAAODAAEFAVqAADAj'}};
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const bankList = (diff) => {
    const out = [];
    for (const sym in BANK[diff]) { const s = BANK[diff][sym]; for (let k = 0; k + 18 <= s.length; k += 18) out.push({ sym, code: s.slice(k, k + 18) }); }
    return out;
  };
  function unpack(code) {
    const g = [];
    for (const ch of code) { const v = B64.indexOf(ch); g.push((v / 7) | 0, v % 7); }
    return g;
  }
  function solutionOf(givens) {
    const g = givens.slice();
    (function rec() {
      let best = -1, bestMask = 0, bestPop = 7;
      for (let i = 0; i < NN; i++) {
        if (g[i]) continue;
        let used = 0;
        for (const j of PEERS[i]) if (g[j]) used |= BIT(g[j]);
        const m = ALL & ~used;
        if (POP[m] < bestPop) { best = i; bestMask = m; bestPop = POP[m]; }
      }
      if (best < 0) return true;
      for (let d = 1; d <= 6; d++) if (bestMask & BIT(d)) { g[best] = d; if (rec()) return true; }
      g[best] = 0;
      return false;
    })();
    return g;
  }
  function bankAttempt(seed, diff) {
    const r = P.rng(seed);
    const list = bankList(diff);
    const t = list[Math.floor(r() * list.length)];
    const lab = [0].concat(P.shuffle(r, [1, 2, 3, 4, 5, 6]));
    const Ts = transformsFor(t.sym);
    const T = Ts[Math.floor(r() * Ts.length)];
    const src = unpack(t.code);
    const g = new Array(NN).fill(0);
    for (let i = 0; i < NN; i++) g[T[i]] = lab[src[i]];
    const clues = g.filter(Boolean).length;
    return { givens: g, solution: solutionOf(g), sym: t.sym, clues };
  }
  function accept(p, diff) {
    const [lo, hi] = TARGET[diff];
    if (p.clues < lo || p.clues > hi) return null;
    if (countSolutions(p.givens, 2) !== 1) return null;
    const gr = grade(p.givens);
    if (!gr.ok) return null;
    const adv = gr.l2 + gr.l3;
    if (diff === 1 && gr.level !== 1) return null;
    if (diff === 2 && !(gr.level === 2 && adv >= 1)) return null;
    if (diff === 3 && !(adv >= 2 || gr.level === 3)) return null;
    return gr;
  }
  function generate(seed, difficulty) {
    const diff = Math.min(3, Math.max(1, difficulty | 0 || 2));
    let p = null, gr = null, n = 0;
    for (; n < 50 && !gr; n++) {
      const sd = String(seed) + ':' + diff + (n ? '#' + n : '');
      p = diff === 1 ? easyAttempt(sd) : bankAttempt(sd, diff);
      gr = accept(p, diff);
    }
    if (!gr) { p = easyAttempt(String(seed) + ':fallback'); gr = grade(p.givens); }
    return { size: N, givens: p.givens, solution: p.solution, sym: p.sym, clues: p.clues, difficulty: diff, grade: gr, tries: n };
  }
  function solve(puzzle) {
    const g = Array.isArray(puzzle) ? puzzle : puzzle && puzzle.givens;
    if (!g || g.length !== NN) return 0;
    return countSolutions(g.map((v) => v | 0), 2);
  }

  /* =========================================================
     Hint engine on the player's (correct) entries
     ========================================================= */
  function nextDeduction(vals) {
    const v = vals.slice();
    const cand = candidatesFrom(v);
    let usedElim = null;
    for (let guard = 0; guard < 60; guard++) {
      const s = findSingle(v, cand);
      if (s) return Object.assign(s, { via: usedElim });
      const e = elimStep(v, cand);
      if (!e) return null;
      if (!usedElim) usedElim = e;
    }
    return null;
  }

  const UNIT_THIS = (u) => (u < 6 ? 'deze rij' : u < 12 ? 'deze kolom' : 'dit blok');

  /* =========================================================
     Presentation
     ========================================================= */
  const ICON = '<svg viewBox="0 0 64 64">' +
    '<rect x="8" y="8" width="48" height="48" rx="9" fill="#fff" opacity=".22"/>' +
    '<rect x="11" y="11" width="19.5" height="13" rx="3.5" fill="#fff"/><rect x="33.5" y="11" width="19.5" height="13" rx="3.5" fill="#fff" opacity=".7"/>' +
    '<rect x="11" y="27" width="19.5" height="10" rx="3.5" fill="#fff" opacity=".7"/><rect x="33.5" y="27" width="19.5" height="26" rx="3.5" fill="#fff"/>' +
    '<rect x="11" y="40" width="19.5" height="13" rx="3.5" fill="#fff"/>' +
    '<path d="M47.6 31.5c-4.6-.9-9 2.4-9 8.6 0 4.1 2.2 6.6 5.3 6.6 3 0 5-2.2 5-5.1 0-2.8-1.9-4.8-4.6-4.8-1.6 0-2.9.7-3.6 1.8" fill="none" stroke="#2a7df4" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="17" cy="17.5" r="2.3" fill="#2a7df4"/><circle cx="24.5" cy="17.5" r="2.3" fill="#2a7df4"/><circle cx="20.75" cy="46.5" r="2.3" fill="#2a7df4"/>' +
    '</svg>';

  const CSS = `
.pz-zesje{--zg:var(--g,#2a7df4);display:flex;flex-direction:column;align-items:center;gap:12px;padding:4px 0 6px;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.pz-zesje .zs-wrap{width:min(100%,470px);container-type:inline-size;display:flex;flex-direction:column;gap:12px}
.pz-zesje .zs-board{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:2.2cqw;padding:2.2cqw;border-radius:5cqw;background:color-mix(in srgb,var(--zg) 26%,var(--card2));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--zg) 30%,transparent),0 10px 28px -18px color-mix(in srgb,var(--zg) 80%,#000);outline:none;touch-action:manipulation}
.pz-zesje .zs-box{display:grid;grid-template-columns:repeat(3,1fr);gap:1cqw;padding:1cqw;border-radius:3.2cqw;background:color-mix(in srgb,var(--zg) 10%,var(--line))}
.pz-zesje .zs-c{position:relative;aspect-ratio:1;border:0;margin:0;padding:0;border-radius:2.3cqw;background:var(--card);color:var(--zg);display:grid;place-items:center;font:600 9.6cqw/1 Fredoka,Inter,system-ui,sans-serif;cursor:pointer;transition:background-color .14s ease,color .14s ease,transform .14s ease;font-variant-numeric:tabular-nums}
.pz-zesje .zs-c.gv{color:var(--ink);background:color-mix(in srgb,var(--ink) 5%,var(--card));font-weight:700}
.pz-zesje .zs-c.pe{background:color-mix(in srgb,var(--zg) 11%,var(--card))}
.pz-zesje .zs-c.gv.pe{background:color-mix(in srgb,var(--zg) 13%,color-mix(in srgb,var(--ink) 5%,var(--card)))}
.pz-zesje .zs-c.sd{background:color-mix(in srgb,var(--zg) 30%,var(--card))}
.pz-zesje .zs-c.sl{background:var(--zg);color:#fff;transform:scale(1.04);box-shadow:0 6px 16px -8px color-mix(in srgb,var(--zg) 90%,#000);z-index:2}
.pz-zesje .zs-board:focus-visible .zs-c.sl{outline:3px solid var(--sun);outline-offset:1px}
.pz-zesje .zs-c.bad{color:var(--bad);background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--bad) 16%,var(--card)) 0 5px,var(--card) 5px 10px)}
.pz-zesje .zs-c.gv.bad{color:var(--bad)}
.pz-zesje .zs-c.sl.bad{background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--bad) 85%,#000) 0 5px,var(--bad) 5px 10px);color:#fff}
.pz-zesje .zs-v{display:block;pointer-events:none}
.pz-zesje .zs-c.pop .zs-v{animation:zs-pop .26s cubic-bezier(.3,1.6,.5,1)}
.pz-zesje .zs-n{position:absolute;inset:7%;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(2,1fr);pointer-events:none;font:600 3.5cqw/1 Inter,system-ui,sans-serif;color:var(--muted)}
.pz-zesje .zs-n i{font-style:normal;display:grid;place-items:center;opacity:0;transform:scale(.4);transition:opacity .12s,transform .12s}
.pz-zesje .zs-n i.on{opacity:1;transform:none}
.pz-zesje .zs-c.sl .zs-n{color:rgba(255,255,255,.92)}
.pz-zesje .zs-n i.hl{color:var(--zg);font-weight:800}
.pz-zesje .zs-c.sl .zs-n i.hl{color:#fff;text-decoration:underline}
.pz-zesje .zs-c.glow{animation:zs-glow .9s ease-out}
.pz-zesje .zs-c.why{box-shadow:inset 0 0 0 .8cqw var(--sun)}
.pz-zesje .zs-c.hint{animation:zs-hint 1.4s ease-out}
.pz-zesje .zs-c.rip{animation:zs-rip .7s cubic-bezier(.3,1.4,.5,1) both}
.pz-zesje.done .zs-c{cursor:default;color:var(--ink)}
.pz-zesje.done .zs-c:not(.gv){color:color-mix(in srgb,var(--good) 85%,var(--ink))}
.pz-zesje.done .zs-board{background:color-mix(in srgb,var(--good) 24%,var(--card2));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--good) 40%,transparent)}
.pz-zesje.done .zs-box{background:color-mix(in srgb,var(--good) 12%,var(--line))}
.pz-zesje .zs-msg{min-height:1.45em;margin:0;text-align:center;font-size:14.5px;line-height:1.45;color:var(--muted);font-weight:500;transition:color .2s}
.pz-zesje .zs-msg b{color:var(--ink)}
.pz-zesje .zs-msg.tip{color:var(--ink)}
.pz-zesje .zs-msg.tip::before{content:"";display:inline-block;width:.6em;height:.6em;border-radius:50%;background:var(--sun);margin-right:.45em;vertical-align:.05em}
.pz-zesje .zs-msg.yay{color:var(--good);font-weight:700}
.pz-zesje .zs-pad{display:grid;grid-template-columns:repeat(6,1fr);gap:1.8cqw}
.pz-zesje .zs-k{position:relative;min-height:48px;height:15cqw;max-height:64px;border:1px solid var(--line);border-radius:3.4cqw;background:var(--card2);color:var(--ink);font:600 clamp(20px,7.4cqw,30px)/1 Fredoka,Inter,system-ui,sans-serif;cursor:pointer;display:grid;place-items:center;transition:transform .08s ease,background-color .15s,opacity .2s,color .15s;touch-action:manipulation;padding:0}
.pz-zesje .zs-k:hover{background:color-mix(in srgb,var(--zg) 14%,var(--card2))}
.pz-zesje .zs-k:active{transform:scale(.93)}
.pz-zesje .zs-k:focus-visible{outline:3px solid var(--sun);outline-offset:2px}
.pz-zesje .zs-k .zs-dots{position:absolute;left:0;right:0;bottom:12%;display:flex;justify-content:center;gap:2px}
.pz-zesje .zs-k .zs-dots i{width:4px;height:4px;border-radius:50%;background:color-mix(in srgb,var(--ink) 22%,transparent)}
.pz-zesje .zs-k .zs-dots i.on{background:var(--zg)}
.pz-zesje .zs-k.full{color:var(--muted);opacity:.55}
.pz-zesje .zs-k.full .zs-dots i{background:var(--good)}
.pz-zesje.notes .zs-k[data-d]{font-size:clamp(15px,5cqw,20px);color:var(--zg);align-items:start;justify-items:start;padding:12% 0 0 16%}
.pz-zesje.notes .zs-k[data-d] .zs-dots{display:none}
.pz-zesje .zs-k.wide{grid-column:span 3;font:600 16px/1 Inter,system-ui,sans-serif;display:flex;gap:8px;align-items:center;justify-content:center;height:auto;min-height:48px}
.pz-zesje .zs-k.wide svg{width:20px;height:20px;flex:none}
.pz-zesje .zs-k.wide small{font-size:12px;font-weight:700;padding:3px 7px;border-radius:99px;background:color-mix(in srgb,var(--ink) 10%,transparent);color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.pz-zesje .zs-k[aria-pressed=true]{background:var(--zg);border-color:var(--zg);color:#fff}
.pz-zesje .zs-k[aria-pressed=true] small{background:rgba(255,255,255,.22);color:#fff}
.pz-zesje .zs-k[disabled]{opacity:.4;cursor:default;transform:none}
@keyframes zs-pop{0%{transform:scale(.4);opacity:.2}100%{transform:scale(1);opacity:1}}
@keyframes zs-glow{0%{background:color-mix(in srgb,var(--good) 50%,var(--card));color:var(--ink)}100%{}}
@keyframes zs-hint{0%,30%{background:var(--sun);color:#15161b;transform:scale(1.12)}100%{}}
@keyframes zs-rip{0%{transform:none}35%{transform:translateY(-14%) scale(1.14);background:color-mix(in srgb,var(--good) 45%,var(--card));color:var(--ink)}100%{transform:none}}
@media (prefers-reduced-motion:reduce){.pz-zesje .zs-c,.pz-zesje .zs-k,.pz-zesje .zs-n i{transition:none}}
`;
  function injectCSS() {
    if (document.querySelector('style[data-game="' + ID + '"]')) return;
    const s = document.createElement('style');
    s.dataset.game = ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  const PENCIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-4.6L15.8 4.8a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M13.5 7l3.5 3.5" stroke="currentColor" stroke-width="2"/></svg>';
  const ERASE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11v14H9l-6-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9.5l5 5M17 9.5l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  /* =========================================================
     Mount
     ========================================================= */
  function mount(el, ctx) {
    injectCSS();
    const puz = generate(ctx.seed, ctx.difficulty);
    const givens = puz.givens, sol = puz.solution;
    const isGiven = givens.map((v) => v > 0);

    let vals = givens.slice();
    let notes = new Array(NN).fill(0);
    let done = !!ctx.done;
    let finished = done;
    let sel = -1;
    let notesMode = false;
    const hist = [];
    const timers = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };

    // Restore
    const sv = ctx.saved;
    if (sv && typeof sv.v === 'string' && sv.v.length === NN) {
      for (let i = 0; i < NN; i++) {
        const d = +sv.v[i] | 0;
        if (!isGiven[i]) vals[i] = d >= 1 && d <= 6 ? d : 0;
      }
      if (typeof sv.n === 'string' && sv.n.length === NN) for (let i = 0; i < NN; i++) notes[i] = Math.max(0, B64.indexOf(sv.n[i])) & ALL;
    }
    if (done) { vals = sol.slice(); notes.fill(0); }

    el.innerHTML = '';
    const root = document.createElement('div');
    root.className = 'pz-zesje';
    root.innerHTML =
      '<div class="zs-wrap"><div class="zs-board" role="grid" tabindex="0" aria-label="Zesje-bord, 6 bij 6"></div>' +
      '<p class="zs-msg" aria-live="polite"></p>' +
      '<div class="zs-pad" role="group" aria-label="Cijfers">' +
      [1, 2, 3, 4, 5, 6].map((d) => '<button type="button" class="zs-k" data-d="' + d + '" aria-label="Cijfer ' + d + '">' + d + '<span class="zs-dots">' + '<i></i>'.repeat(6) + '</span></button>').join('') +
      '<button type="button" class="zs-k wide zs-nt" aria-pressed="false">' + PENCIL + 'Notities <small>uit</small></button>' +
      '<button type="button" class="zs-k wide zs-del" aria-label="Wis vakje">' + ERASE + 'Wis</button>' +
      '</div></div>';
    el.appendChild(root);
    const board = root.querySelector('.zs-board');
    const msg = root.querySelector('.zs-msg');
    const keys = [...root.querySelectorAll('.zs-k[data-d]')];
    const btnNotes = root.querySelector('.zs-nt');
    const btnDel = root.querySelector('.zs-del');

    const cells = new Array(NN);
    for (let b = 0; b < N; b++) {
      const box = document.createElement('div');
      box.className = 'zs-box';
      for (const i of UNITS[12 + b]) {
        const c = document.createElement('button');
        c.type = 'button';
        c.className = 'zs-c' + (isGiven[i] ? ' gv' : '');
        c.dataset.i = i;
        c.tabIndex = -1;
        c.setAttribute('role', 'gridcell');
        c.innerHTML = '<span class="zs-v"></span><span class="zs-n">' + '<i></i>'.repeat(6) + '</span>';
        cells[i] = c;
        box.appendChild(c);
      }
      board.appendChild(box);
    }
    const noteEls = cells.map((c) => [...c.querySelectorAll('.zs-n i')]);
    noteEls.forEach((arr) => arr.forEach((n, k) => (n.textContent = k + 1)));

    let msgT = null;
    function idleMsg() {
      if (done) return setMsg(ctx.done ? 'Deze Zesje heb je al opgelost.' : 'Opgelost! Mooi werk.', 'yay');
      if (notesMode) return setMsg('Notities staan aan: tik cijfers om ze als potloodstreepje te noteren.');
      setMsg(sel < 0 ? 'Tik een vakje en kies een cijfer.' : '');
    }
    function setMsg(html, cls = '', ms = 0) {
      clearTimeout(msgT);
      msg.className = 'zs-msg' + (cls ? ' ' + cls : '');
      msg.innerHTML = html;
      if (ms) msgT = later(idleMsg, ms);
    }

    /* ---------- rules ---------- */
    function conflicts() {
      const bad = new Array(NN).fill(false);
      for (const u of UNITS) {
        for (let a = 0; a < N; a++) {
          const i = u[a];
          if (!vals[i]) continue;
          for (let b = a + 1; b < N; b++) { const j = u[b]; if (vals[j] === vals[i]) { bad[i] = bad[j] = true; } }
        }
      }
      return bad;
    }
    const unitComplete = (u, bad) => UNITS[u].every((j) => vals[j] && !bad[j]);

    /* ---------- render ---------- */
    function render() {
      const bad = conflicts();
      const sv = sel >= 0 ? vals[sel] : 0;
      const counts = [0, 0, 0, 0, 0, 0, 0];
      for (let i = 0; i < NN; i++) counts[vals[i]]++;
      for (let i = 0; i < NN; i++) {
        const c = cells[i];
        const peer = sel >= 0 && i !== sel && (rowOf(i) === rowOf(sel) || colOf(i) === colOf(sel) || boxOf(i) === boxOf(sel));
        c.classList.toggle('sl', i === sel && !done);
        c.classList.toggle('pe', peer && !done);
        c.classList.toggle('sd', !done && sv > 0 && i !== sel && vals[i] === sv);
        c.classList.toggle('bad', bad[i]);
        c.firstChild.textContent = vals[i] || '';
        const nm = vals[i] ? 0 : notes[i];
        for (let k = 0; k < 6; k++) {
          const on = !!(nm & (1 << k));
          noteEls[i][k].classList.toggle('on', on);
          noteEls[i][k].classList.toggle('hl', on && sv === k + 1);
        }
        const lbl = 'Rij ' + (rowOf(i) + 1) + ', kolom ' + (colOf(i) + 1) + ': ' + (vals[i] ? vals[i] + (isGiven[i] ? ' (gegeven)' : '') : nm ? 'notities ' + digitsOf(nm).join(' ') : 'leeg') + (bad[i] ? ', dubbel' : '');
        c.setAttribute('aria-label', lbl);
        c.setAttribute('aria-selected', i === sel ? 'true' : 'false');
      }
      keys.forEach((k, idx) => {
        const n = counts[idx + 1];
        k.classList.toggle('full', n >= 6 && !notesMode);
        k.querySelectorAll('.zs-dots i').forEach((dot, j) => dot.classList.toggle('on', j < n));
        k.disabled = done;
      });
      btnNotes.setAttribute('aria-pressed', notesMode ? 'true' : 'false');
      btnNotes.querySelector('small').textContent = notesMode ? 'aan' : 'uit';
      btnNotes.disabled = done; btnDel.disabled = done;
      root.classList.toggle('notes', notesMode && !done);
      root.classList.toggle('done', done);
    }
    function flash(list, cls, ms) {
      for (const i of list) {
        const c = cells[i];
        c.classList.remove(cls);
        void c.offsetWidth;
        c.classList.add(cls);
        later(() => c.classList.remove(cls), ms);
      }
    }

    /* ---------- state ---------- */
    const snap = () => ({ v: vals.slice(), n: notes.slice() });
    function pushHist() { hist.push(snap()); if (hist.length > 400) hist.shift(); }
    function save() {
      ctx.save({ v: vals.join(''), n: notes.map((m) => B64[m & ALL]).join('') });
    }
    function afterMove(i, prevBad) {
      const bad = conflicts();
      if (i >= 0 && vals[i] && !bad[i]) {
        // celebrate freshly completed rows/cols/blocks
        const fresh = [];
        for (const u of UNITS_OF[i]) if (unitComplete(u, bad)) fresh.push(...UNITS[u]);
        if (fresh.length && !Pauze.reducedMotion()) flash([...new Set(fresh)], 'glow', 950);
      }
      render();
      save();
      checkSolved(i);
    }
    function checkSolved(from) {
      if (finished) return;
      if (vals.some((v) => !v)) return;
      const bad = conflicts();
      if (bad.some(Boolean)) { setMsg('Bijna! Er staan nog dubbele cijfers in het rood.', 'tip', 3200); return; }
      finished = true; done = true; sel = -1;
      notes.fill(0);
      render();
      save();
      setMsg('Opgelost! Mooi werk.', 'yay');
      if (!P.reducedMotion()) {
        const o = from >= 0 ? from : 0;
        for (let i = 0; i < NN; i++) {
          const dist = Math.abs(rowOf(i) - rowOf(o)) + Math.abs(colOf(i) - colOf(o));
          const c = cells[i];
          c.style.animationDelay = dist * 55 + 'ms';
          c.classList.add('rip');
          later(() => { c.classList.remove('rip'); c.style.animationDelay = ''; }, 800 + dist * 55);
        }
      }
      ctx.finish();
    }

    function enter(d) {
      if (done || sel < 0) { if (!done && sel < 0) setMsg('Kies eerst een vakje.', 'tip', 1800); return; }
      const i = sel;
      if (isGiven[i]) { flash([i], 'hint', 500); return; }
      if (notesMode) return toggleNote(i, d);
      pushHist();
      if (vals[i] === d) { vals[i] = 0; afterMove(-1); return; }
      vals[i] = d;
      notes[i] = 0;
      const b = BIT(d);
      for (const j of PEERS[i]) notes[j] &= ~b;
      cells[i].classList.remove('pop'); void cells[i].offsetWidth; cells[i].classList.add('pop');
      afterMove(i);
      if (!done) {
        const clash = UNITS_OF[i].filter((u) => UNITS[u].some((j) => j !== i && vals[j] === d));
        if (clash.length) setMsg('Die <b>' + d + '</b> staat al in ' + clash.map(UNIT_THIS).join(' en ') + '.', 'tip', 2600);
        else if (!notesMode) idleMsg();
      }
    }
    function toggleNote(i, d) {
      if (done || isGiven[i]) return;
      if (vals[i]) { setMsg('Wis eerst het cijfer om notities te maken.', 'tip', 1800); return; }
      pushHist();
      notes[i] ^= BIT(d);
      afterMove(-1);
    }
    function clearCell() {
      if (done || sel < 0 || isGiven[sel]) return;
      if (!vals[sel] && !notes[sel]) return;
      pushHist();
      if (vals[sel]) vals[sel] = 0; else notes[sel] = 0;
      afterMove(-1);
    }
    function select(i) {
      if (done) return;
      sel = i;
      render();
      if (!notesMode) idleMsg();
    }
    function setNotes(on) {
      if (done) return;
      notesMode = on;
      render();
      idleMsg();
    }

    /* ---------- input ---------- */
    board.addEventListener('pointerdown', (e) => {
      const c = e.target.closest('.zs-c');
      if (!c) return;
      e.preventDefault();
      if (done) return;
      board.focus({ preventScroll: true });
      select(+c.dataset.i);
    });
    board.addEventListener('click', (e) => { if (e.detail === 0) { const c = e.target.closest('.zs-c'); if (c) select(+c.dataset.i); } });
    keys.forEach((k) => k.addEventListener('click', () => enter(+k.dataset.d)));
    // keep focus on the board for keyboard users; pad buttons must not steal the selection
    root.querySelector('.zs-pad').addEventListener('pointerdown', (e) => { if (e.target.closest('.zs-k')) e.preventDefault(); });
    btnNotes.addEventListener('click', () => setNotes(!notesMode));
    btnDel.addEventListener('click', clearCell);

    function onKey(e) {
      if (!board.isConnected || done) return;
      if (P.isModalOpen && P.isModalOpen()) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.altKey) return;
      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z') && !e.shiftKey) { e.preventDefault(); undo(); return; }
      if (e.ctrlKey || e.metaKey) return;
      const onButton = t && t.tagName === 'BUTTON' && !t.classList.contains('zs-c');
      const k = e.key;
      const m = /^(?:Digit|Numpad)([0-9])$/.exec(e.code || '');
      const digit = m ? +m[1] : /^[0-9]$/.test(k) ? +k : -1;
      const mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k];
      if (mv) {
        e.preventDefault();
        if (sel < 0) { select(vals.findIndex((v, i) => !v) >= 0 ? vals.findIndex((v) => !v) : 0); return; }
        const r = Math.min(5, Math.max(0, rowOf(sel) + mv[0])), c = Math.min(5, Math.max(0, colOf(sel) + mv[1]));
        select(r * N + c);
        return;
      }
      if (digit >= 1 && digit <= 6) {
        e.preventDefault();
        if (sel < 0) return setMsg('Kies eerst een vakje.', 'tip', 1800);
        if (e.shiftKey && !notesMode) toggleNote(sel, digit); else enter(digit);
        return;
      }
      if (k === 'Backspace' || k === 'Delete' || digit === 0) { e.preventDefault(); clearCell(); return; }
      if ((k === 'n' || k === 'N') && !onButton) { e.preventDefault(); setNotes(!notesMode); return; }
      if (k === 'Escape' && sel >= 0) { sel = -1; render(); idleMsg(); }
    }
    document.addEventListener('keydown', onKey);

    /* ---------- tools ---------- */
    function undo() {
      if (done || !hist.length) return;
      const s = hist.pop();
      vals = s.v; notes = s.n;
      render(); save();
      idleMsg();
    }
    function reset() {
      if (done) return;
      pushHist();
      vals = givens.slice();
      notes = new Array(NN).fill(0);
      sel = -1;
      render(); save();
      idleMsg();
    }
    function hint() {
      if (done) return false;
      clearWhy();
      // 1. A wrong entry? Fix it first.
      const bad = conflicts();
      const wrong = [];
      for (let i = 0; i < NN; i++) if (!isGiven[i] && vals[i] && vals[i] !== sol[i]) wrong.push(i);
      if (wrong.length) {
        wrong.sort((a, b) => (bad[b] - bad[a]) || a - b);
        const i = wrong[0];
        pushHist();
        const old = vals[i];
        vals[i] = sol[i]; notes[i] = 0;
        for (const j of PEERS[i]) notes[j] &= ~BIT(sol[i]);
        sel = i;
        afterMove(i);
        flash([i], 'hint', 1500);
        if (!done) setMsg('Hier hoort geen <b>' + old + '</b> maar een <b>' + sol[i] + '</b>.', 'tip', 5200);
        return true;
      }
      // 2. The easiest logical deduction from the correct entries.
      const st = nextDeduction(vals);
      let i, d, why = [], text;
      if (st) {
        i = st.i; d = st.d;
        if (st.kind === 'hidden') {
          why = UNITS[st.unit].filter((j) => j !== i);
          text = 'In ' + UNIT_THIS(st.unit) + ' kan de <b>' + d + '</b> alleen nog hier.';
        } else {
          why = PEERS[i].filter((j) => vals[j]);
          text = 'Rij, kolom en blok bevatten samen al alle andere cijfers: hier past alleen een <b>' + d + '</b>.';
        }
        if (st.via) {
          const v = st.via;
          const pre = v.name === 'pointing' ? 'In ' + UNIT_THIS(v.unit) + ' kan de <b>' + v.d + '</b> maar op één lijn, dus elders op die lijn niet. '
            : v.name === 'claiming' ? 'In ' + UNIT_THIS(v.unit) + ' moet de <b>' + v.d + '</b> binnen één blok staan, dus elders in dat blok niet. '
            : /2$/.test(v.name) ? 'Twee vakjes in ' + UNIT_THIS(v.unit) + ' vormen samen een paar, dus die twee cijfers kunnen daar nergens anders. '
            : 'Eerst wat kandidaten wegstrepen met een slimme combinatie. ';
          text = pre + 'Daarna: ' + text.charAt(0).toLowerCase() + text.slice(1);
        }
      } else {
        i = vals.findIndex((v) => !v);
        if (i < 0) return false;
        d = sol[i];
        text = 'Hier hoort een <b>' + d + '</b>.';
      }
      pushHist();
      vals[i] = d; notes[i] = 0;
      for (const j of PEERS[i]) notes[j] &= ~BIT(d);
      sel = i;
      afterMove(i);
      if (!done) {
        why.forEach((j) => cells[j].classList.add('why'));
        whyT = later(clearWhy, 2600);
        flash([i], 'hint', 1500);
        setMsg(text, 'tip', 6000);
      }
      return true;
    }
    let whyT = null;
    function clearWhy() { clearTimeout(whyT); timers.delete(whyT); cells.forEach((c) => c.classList.remove('why')); }

    render();
    idleMsg();

    return {
      destroy() {
        document.removeEventListener('keydown', onKey);
        timers.forEach((t) => clearTimeout(t));
        timers.clear();
        clearTimeout(msgT);
      },
      reset, hint, undo,
    };
  }

  P.register({
    id: ID,
    name: 'Zesje',
    kind: 'daily',
    tagline: 'Elk cijfer 1 t/m 6 één keer per rij, kolom en blok.',
    color: '#2a7df4',
    icon: ICON,
    par: [75, 150, 240],
    howTo:
      '<p>Vul het bord zo dat in <b>elke rij</b>, <b>elke kolom</b> en <b>elk blok van 2×3</b> de cijfers 1 tot en met 6 precies één keer staan. Er is altijd maar één oplossing, en je kunt hem vinden zonder te gokken.</p>' +
      '<ul><li><b>Tik</b> op een vakje en daarna op een cijfer onder het bord. Tik nog eens op hetzelfde cijfer om het weg te halen.</li>' +
      '<li>Zet <b>Notities</b> aan om kleine potloodcijfers te noteren. Plaats je een cijfer, dan verdwijnt dat cijfer vanzelf uit de notities in dezelfde rij, kolom en blok.</li>' +
      '<li>Dubbele cijfers kleuren meteen <b>rood</b>. Een volle rij, kolom of blok licht even op.</li>' +
      '<li><b>Toetsenbord</b>: pijltjes om te bewegen, 1 t/m 6 om in te vullen, Backspace/Delete/0 om te wissen, N voor notities (Shift + cijfer zet direct een notitie), Ctrl/Cmd + Z maakt ongedaan.</li>' +
      '<li>Vast? Een <b>hint</b> vult het makkelijkste vakje in en laat zien waarom.</li></ul>',
    mount,
    generate,
    solve,
    _grade: grade,
    _count: countSolutions,
    _internals: { grade, countSolutions, orbits: orbitsFor, fullGrid, canon, transformsFor },
  });
})();
