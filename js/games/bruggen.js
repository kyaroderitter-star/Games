/* Pauze — Bruggen: verbind alle bureau-eilandjes met bruggen; elk getal = aantal bruggen. */
(() => {
  const P = window.Pauze;
  const ID = 'bruggen';

  /* =========================================================
     Logic (pure, deterministic)
     Puzzle: { w, h, islands: [[x, y, v], ...], edges: [[a, b], ...], solution: [k per edge] }
     ========================================================= */

  // Directions: 0 right, 1 down, 2 left, 3 up
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

  /** Build the candidate-edge graph for a set of islands. */
  function prep(w, h, islands) {
    const N = islands.length;
    const at = new Int16Array(w * h).fill(-1);
    islands.forEach((p, i) => (at[p[1] * w + p[0]] = i));
    const ea = [], eb = [], vert = [];
    for (let i = 0; i < N; i++) {
      const [x, y] = islands[i];
      for (let xx = x + 1; xx < w; xx++) { const j = at[y * w + xx]; if (j >= 0) { ea.push(i); eb.push(j); vert.push(0); break; } }
      for (let yy = y + 1; yy < h; yy++) { const j = at[yy * w + x]; if (j >= 0) { ea.push(i); eb.push(j); vert.push(1); break; } }
    }
    const E = ea.length;
    const cross = Array.from({ length: E }, () => []);
    for (let e = 0; e < E; e++) {
      if (vert[e]) continue;
      const y = islands[ea[e]][1], x1 = islands[ea[e]][0], x2 = islands[eb[e]][0];
      for (let f = 0; f < E; f++) {
        if (!vert[f]) continue;
        const x = islands[ea[f]][0], y1 = islands[ea[f]][1], y2 = islands[eb[f]][1];
        if (x1 < x && x < x2 && y1 < y && y < y2) { cross[e].push(f); cross[f].push(e); }
      }
    }
    const inc = Array.from({ length: N }, () => []);
    const nb = Array.from({ length: N }, () => [-1, -1, -1, -1]);
    for (let e = 0; e < E; e++) {
      inc[ea[e]].push(e); inc[eb[e]].push(e);
      if (vert[e]) { nb[ea[e]][1] = e; nb[eb[e]][3] = e; } else { nb[ea[e]][0] = e; nb[eb[e]][2] = e; }
    }
    const num = Int8Array.from(islands, (p) => p[2] | 0);
    return { N, E, ea, eb, vert, cross, inc, nb, num, w, h };
  }

  /* ---- union-find helpers on small arrays ---- */
  function comps(G, lo) {
    const par = new Int16Array(G.N);
    for (let i = 0; i < G.N; i++) par[i] = i;
    const f = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
    for (let e = 0; e < G.E; e++) if (lo[e] > 0) { const a = f(G.ea[e]), b = f(G.eb[e]); if (a !== b) par[a] = b; }
    const root = new Int16Array(G.N);
    for (let i = 0; i < G.N; i++) root[i] = f(i);
    return root;
  }

  /** Constraint propagation. Mutates lo/hi; returns false on contradiction. */
  function propagate(G, lo, hi) {
    const { N, E, ea, eb, inc, num, cross } = G;
    const def = new Int16Array(N);
    for (let guard = 0; guard < 200; guard++) {
      let ch = false;
      // island sums
      for (let i = 0; i < N; i++) {
        let sl = 0, sh = 0;
        const L = inc[i];
        for (let k = 0; k < L.length; k++) { sl += lo[L[k]]; sh += hi[L[k]]; }
        const v = num[i];
        if (sl > v || sh < v) return false;
        for (let k = 0; k < L.length; k++) {
          const e = L[k];
          const nl = v - (sh - hi[e]), nh = v - (sl - lo[e]);
          if (nl > lo[e]) { sh += 0; sl += nl - lo[e]; lo[e] = nl; ch = true; }
          if (nh < hi[e]) { sh -= hi[e] - nh; hi[e] = nh; ch = true; }
          if (lo[e] > hi[e]) return false;
        }
      }
      // crossings
      for (let e = 0; e < E; e++) {
        if (lo[e] <= 0) continue;
        const C = cross[e];
        for (let k = 0; k < C.length; k++) {
          const f = C[k];
          if (lo[f] > 0) return false;
          if (hi[f] > 0) { hi[f] = 0; ch = true; }
        }
      }
      if (ch) continue;
      if (N <= 1) return true;
      // connectivity of the possible graph (hi > 0) + cut edges must exist
      {
        const adjE = Array.from({ length: N }, () => []);
        for (let e = 0; e < E; e++) if (hi[e] > 0) { adjE[ea[e]].push(e); adjE[eb[e]].push(e); }
        const tin = new Int16Array(N).fill(-1), low = new Int16Array(N);
        let t = 0, seen = 0;
        const cut = [];
        const dfs = (u, pe) => {
          tin[u] = low[u] = t++; seen++;
          const A = adjE[u];
          for (let k = 0; k < A.length; k++) {
            const e = A[k];
            if (e === pe) continue;
            const v = ea[e] === u ? eb[e] : ea[e];
            if (tin[v] >= 0) { if (tin[v] < low[u]) low[u] = tin[v]; }
            else {
              dfs(v, e);
              if (low[v] < low[u]) low[u] = low[v];
              if (low[v] > tin[u]) cut.push(e);
            }
          }
        };
        dfs(0, -1);
        if (seen < N) return false;
        for (const e of cut) if (lo[e] < 1) { lo[e] = 1; ch = true; }
        if (ch) continue;
      }
      // closed components (fixed bridges forming a saturated group that is not everything)
      {
        const root = comps(G, lo);
        const cdef = new Int16Array(N), csize = new Int16Array(N);
        for (let i = 0; i < N; i++) {
          let s = 0;
          const L = inc[i];
          for (let k = 0; k < L.length; k++) s += lo[L[k]];
          def[i] = num[i] - s;
          cdef[root[i]] += def[i];
          csize[root[i]]++;
        }
        for (let i = 0; i < N; i++) if (root[i] === i && cdef[i] === 0 && csize[i] < N) return false;
        // an edge raised to its maximum must not close off a group
        for (let e = 0; e < E; e++) {
          if (hi[e] <= lo[e]) continue;
          const a = ea[e], b = eb[e], k = hi[e] - lo[e];
          if (def[a] !== k || def[b] !== k) continue;
          const ra = root[a], rb = root[b];
          if (ra === rb) {
            if (cdef[ra] === 2 * k && csize[ra] < N) { hi[e]--; ch = true; }
          } else if (cdef[ra] === k && cdef[rb] === k && csize[ra] + csize[rb] < N) { hi[e]--; ch = true; }
        }
        if (ch) continue;
      }
      return true;
    }
    return true;
  }

  function initBounds(G) {
    const lo = new Int8Array(G.E), hi = new Int8Array(G.E);
    for (let e = 0; e < G.E; e++) hi[e] = Math.min(2, G.num[G.ea[e]], G.num[G.eb[e]]);
    return { lo, hi };
  }

  /** Count solutions (cap) by propagation + backtracking. */
  function countSolutions(G, cap = 2, lo0, hi0) {
    let found = 0, first = null, nodes = 0;
    const rec = (lo, hi) => {
      nodes++;
      if (!propagate(G, lo, hi)) return;
      // most constrained undecided edge: touching the island with the least slack
      let best = -1, bestScore = 1e9;
      for (let e = 0; e < G.E; e++) {
        if (lo[e] === hi[e]) continue;
        const score = (hi[e] - lo[e]) * 10 + Math.min(G.inc[G.ea[e]].length, G.inc[G.eb[e]].length);
        if (score < bestScore) { bestScore = score; best = e; }
      }
      if (best < 0) { found++; if (!first) first = Array.from(lo); return; }
      for (let v = hi[best]; v >= lo[best]; v--) {
        const l2 = lo.slice(), h2 = hi.slice();
        l2[best] = h2[best] = v;
        rec(l2, h2);
        if (found >= cap) return;
      }
    };
    const b = initBounds(G);
    if (lo0) for (let e = 0; e < G.E; e++) { b.lo[e] = Math.max(b.lo[e], lo0[e]); if (hi0) b.hi[e] = Math.min(b.hi[e], hi0[e]); }
    rec(b.lo, b.hi);
    return { count: found, solution: first, nodes };
  }

  /** Human-style solve: propagation (level 0) plus single-edge trial elimination (level 1).
      Returns the number of trial rounds needed (0 = pure propagation), or -1 if stuck. */
  function logicLevel(G, maxLevel) {
    const { lo, hi } = initBounds(G);
    if (!propagate(G, lo, hi)) return -1;
    const decided = () => { for (let e = 0; e < G.E; e++) if (lo[e] !== hi[e]) return false; return true; };
    if (decided()) return 0;
    if (maxLevel < 1) return -1;
    let rounds = 0;
    for (;;) {
      let ch = false;
      for (let e = 0; e < G.E && !ch; e++) {
        if (lo[e] === hi[e]) continue;
        for (const v of [lo[e], hi[e]]) {
          const l2 = lo.slice(), h2 = hi.slice();
          l2[e] = h2[e] = v;
          if (!propagate(G, l2, h2)) {
            if (v === lo[e]) lo[e]++; else hi[e]--;
            if (!propagate(G, lo, hi)) return -1;
            ch = true;
            break;
          }
        }
      }
      if (!ch) return -1;
      rounds++;
      if (decided()) return rounds;
    }
  }

  const SIZES = [null, { n: [7], isl: [[8, 10]] }, { n: [9], isl: [[14, 18]] }, { n: [11, 12], isl: [[22, 27], [25, 30]] }];

  /** Grow a random connected, crossing-free bridge network. */
  function grow(r, d) {
    const cfg = SIZES[d];
    const si = Math.floor(r() * cfg.n.length);
    const n = cfg.n[si], w = n, h = n, range = cfg.isl[si];
    const target = P.randInt(r, range[0], range[1]);
    const at = new Int16Array(w * h).fill(-1);
    const hb = new Uint8Array(w * h), vb = new Uint8Array(w * h); // cells covered by horizontal / vertical bridges
    const isl = [], br = []; // br: [a, b, k, vertical]
    const used = []; // used[i][dir]
    const add = (x, y) => { at[y * w + x] = isl.length; isl.push([x, y]); used.push([0, 0, 0, 0]); };
    const nearIsland = (x, y) => {
      for (let k = 0; k < 4; k++) {
        const xx = x + DX[k], yy = y + DY[k];
        if (xx >= 0 && yy >= 0 && xx < w && yy < h && at[yy * w + xx] >= 0) return true;
      }
      return false;
    };
    const pDouble = [0, 0.32, 0.3, 0.28][d];
    add(P.randInt(r, 0, w - 1), P.randInt(r, 0, h - 1));
    let tries = 0;
    while (isl.length < target && tries++ < 600) {
      const i = Math.floor(r() * isl.length);
      const dir = Math.floor(r() * 4);
      if (used[i][dir]) continue;
      const [x0, y0] = isl[i];
      const opts = [];
      for (let L = 1; ; L++) {
        const x = x0 + DX[dir] * L, y = y0 + DY[dir] * L;
        if (x < 0 || y < 0 || x >= w || y >= h) break;
        const c = y * w + x;
        if (at[c] >= 0) break;
        if (dir & 1 ? hb[c] : vb[c]) break; // would cross a bridge
        if (L >= 2 && !hb[c] && !vb[c] && !nearIsland(x, y)) opts.push(L);
      }
      if (!opts.length) continue;
      // favour shorter hops a bit so the board fills up evenly
      const L = opts[Math.floor(Math.pow(r(), 1.35) * opts.length)];
      const x = x0 + DX[dir] * L, y = y0 + DY[dir] * L;
      for (let s = 1; s < L; s++) { const c = (y0 + DY[dir] * s) * w + x0 + DX[dir] * s; if (dir & 1) vb[c] = 1; else hb[c] = 1; }
      const j = isl.length;
      add(x, y);
      used[i][dir] = 1; used[j][(dir + 2) % 4] = 1;
      br.push([i, j, r() < pDouble ? 2 : 1]);
    }
    if (isl.length < range[0]) return null;
    // the islands should use the whole board
    let mnx = w, mxx = 0, mny = h, mxy = 0;
    for (const [x, y] of isl) { mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mny = Math.min(mny, y); mxy = Math.max(mxy, y); }
    if (mxx - mnx < w - 1 || mxy - mny < h - 1) return null;
    // ...and spread over it: no big empty square without any desk
    const sq = new Int16Array(w * h);
    let big = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = y * w + x;
      if (at[c] >= 0) continue;
      sq[c] = x && y ? 1 + Math.min(sq[c - 1], sq[c - w], sq[c - w - 1]) : 1;
      if (sq[c] > big) big = sq[c];
    }
    if (big > Math.floor(n * 0.45)) return null;
    // extra bridges between islands that can already see each other (loops)
    const pLoop = [0, 0.3, 0.33, 0.36][d];
    const pairs = [];
    for (let i = 0; i < isl.length; i++) for (const dir of [0, 1]) {
      if (used[i][dir]) continue;
      const [x0, y0] = isl[i];
      for (let L = 1; ; L++) {
        const x = x0 + DX[dir] * L, y = y0 + DY[dir] * L;
        if (x < 0 || y < 0 || x >= w || y >= h) break;
        const c = y * w + x;
        if (at[c] >= 0) { if (L >= 2) pairs.push([i, at[c], dir, L]); break; }
      }
    }
    for (const [i, j, dir, L] of P.shuffle(r, pairs)) {
      if (r() >= pLoop || used[i][dir]) continue;
      const [x0, y0] = isl[i];
      let ok = true;
      for (let s = 1; s < L; s++) { const c = (y0 + DY[dir] * s) * w + x0 + DX[dir] * s; if (hb[c] || vb[c]) { ok = false; break; } }
      if (!ok) continue;
      for (let s = 1; s < L; s++) { const c = (y0 + DY[dir] * s) * w + x0 + DX[dir] * s; if (dir & 1) vb[c] = 1; else hb[c] = 1; }
      used[i][dir] = 1; used[j][(dir + 2) % 4] = 1;
      br.push([i, j, r() < 0.25 ? 2 : 1]);
    }
    // numbers
    const v = new Array(isl.length).fill(0);
    for (const [a, b, k] of br) { v[a] += k; v[b] += k; }
    const islands = isl.map(([x, y], i) => [x, y, v[i]]);
    return { w, h, islands, br };
  }

  /** Deterministic puzzle from a seed string. */
  function generate(seed, difficulty) {
    const d = Math.max(1, Math.min(3, difficulty | 0 || 2));
    let fallback = null;
    for (let attempt = 0; attempt < 400; attempt++) {
      const r = P.rng(attempt ? seed + '#' + attempt : String(seed));
      const g = grow(r, d);
      if (!g) continue;
      const G = prep(g.w, g.h, g.islands);
      const lvl = logicLevel(G, d === 1 ? 0 : 1);
      if (lvl < 0) continue;
      // hard days should need at least some look-ahead; medium ones not too much
      if (d === 3 && lvl < 1 && attempt < 300) continue;
      if (d === 2 && lvl > 3 && attempt < 200) continue;
      const res = countSolutions(G, 2);
      if (res.count !== 1) continue;
      const edges = G.ea.map((a, e) => [a, G.eb[e]]);
      const p = { w: g.w, h: g.h, islands: g.islands, edges, solution: res.solution, difficulty: d, attempt, level: lvl };
      if (fallback === null) fallback = p;
      return p;
    }
    return fallback;
  }

  /** Number of solutions (capped at 2). */
  function solve(puzzle) {
    const G = prep(puzzle.w, puzzle.h, puzzle.islands);
    return countSolutions(G, 2).count;
  }

  /* =========================================================
     UI
     ========================================================= */
  const ICON = '<svg viewBox="0 0 64 64">' +
    '<path d="M22 16.5h20M22 23.5h20" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>' +
    '<path d="M14 30v12" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>' +
    '<path d="M22 50h11" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="3 4" opacity=".7"/>' +
    '<g fill="#fff"><circle cx="14" cy="20" r="9.5"/><circle cx="50" cy="20" r="9.5"/><circle cx="14" cy="50" r="9.5"/></g>' +
    '<circle cx="47" cy="50" r="8" fill="none" stroke="#fff" stroke-width="3" opacity=".85"/>' +
    '<g fill="#fff" opacity=".6"><rect x="3" y="7" width="5" height="5" rx="1.6"/><rect x="56" y="7" width="5" height="5" rx="1.6"/><rect x="3" y="58" width="5" height="5" rx="1.6"/></g>' +
    '<g fill="#0b5f80" font-family="Fredoka,Arial,sans-serif" font-weight="700" font-size="12" text-anchor="middle"><text x="14" y="24.3">3</text><text x="50" y="24.3">2</text><text x="14" y="54.3">1</text></g></svg>';

  const HOW = '<p>Verbind alle bureau-eilandjes tot <b>één netwerk</b> met bruggen.</p><ul>' +
    '<li>Het getal op een eilandje zegt hoeveel bruggen eraan vastzitten.</li>' +
    '<li>Bruggen lopen recht (horizontaal of verticaal), met hooguit <b>twee</b> tussen dezelfde eilandjes.</li>' +
    '<li>Bruggen kruisen elkaar niet en lopen niet over eilandjes heen.</li>' +
    '<li>Klaar als elk getal klopt en alles met elkaar verbonden is.</li></ul>' +
    '<p><b>Muis en touch:</b> sleep van een eilandje naar zijn buur, of tik het ene en dan het andere eilandje. Elke keer gaat het van 1 naar 2 bruggen en daarna weer weg. Tik op een brug om hem te wisselen.</p>' +
    '<p><b>Toetsenbord:</b> pijltjes verplaatsen de focus, <b>Shift + pijltje</b> legt een brug in die richting, Enter of spatie selecteert.</p>';

  let R = 0.39; // island radius in cell units (a bit larger on dense boards, set per mount)

  function injectCSS() {
    if (document.querySelector('style[data-game="' + ID + '"]')) return;
    const s = document.createElement('style');
    s.dataset.game = ID;
    s.textContent = `
.pz-bruggen{--gc:var(--g,#0f8fbf);--bp:color-mix(in srgb,var(--gc) 42%,var(--card));--bs:color-mix(in srgb,var(--gc) 62%,var(--ink) 22%);--fl:color-mix(in srgb,var(--card2) 55%,var(--card));display:flex;flex-direction:column;align-items:center;gap:12px;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.pz-bruggen .bg-svg{display:block;width:min(100%,680px,calc(100vh - 290px));width:min(100%,680px,calc(100svh - 290px));min-width:min(100%,300px);height:auto;touch-action:none;border-radius:16px;outline:none;overflow:visible}
.pz-bruggen.kbd .bg-svg:focus-visible{box-shadow:0 0 0 3px var(--sun)}
.pz-bruggen .bg-floor{fill:var(--fl);stroke:var(--line);stroke-width:.03}
.pz-bruggen .bg-dot{fill:var(--line)}
.pz-bruggen .bg-hit{stroke:transparent;stroke-width:.5;fill:none;cursor:pointer;pointer-events:stroke}
.pz-bruggen .bg-pl{stroke:var(--bp);stroke-width:.16;stroke-linecap:round}
.pz-bruggen .bg-sl{stroke:var(--bs);stroke-width:.16;stroke-dasharray:.03 .1;opacity:.7}
.pz-bruggen .bg-rail{stroke:var(--bs);stroke-width:.022;opacity:.75}
.pz-bruggen .bg-b.flash .bg-pl{stroke:var(--bad);animation:bg-flash .5s ease 2}
.pz-bruggen .bg-b.hint .bg-pl{animation:bg-hint 1s ease 2}
.pz-bruggen .bg-ghost{stroke:var(--gc);stroke-width:.1;stroke-dasharray:.12 .1;stroke-linecap:round;opacity:.55;animation:bg-march .6s linear infinite}
.pz-bruggen .bg-i{cursor:pointer}
.pz-bruggen .bg-sh{fill:rgba(0,0,0,.16)}
.pz-bruggen .bg-ch{fill:color-mix(in srgb,var(--gc) 30%,var(--card2))}
.pz-bruggen .bg-desk{fill:var(--card);stroke:var(--gc);stroke-width:.055;transition:fill .18s,stroke .18s}
.pz-bruggen .bg-rim{fill:none;stroke:color-mix(in srgb,var(--gc) 25%,transparent);stroke-width:.02}
.pz-bruggen .bg-n{fill:var(--ink);font:600 .5px Fredoka,Inter,system-ui,sans-serif;text-anchor:middle;dominant-baseline:central;pointer-events:none;transition:fill .18s}
.pz-bruggen .bg-ring{fill:none;stroke:none;stroke-width:.06}
.pz-bruggen.dense .bg-n{font-size:.56px}
.pz-bruggen .bg-ihit{fill:transparent}
.pz-bruggen .bg-i.ok .bg-desk{fill:var(--gc);stroke:color-mix(in srgb,var(--gc) 70%,#000)}
.pz-bruggen .bg-i.ok .bg-n{fill:#fff}
.pz-bruggen .bg-i.ok .bg-rim{stroke:rgba(255,255,255,.35)}
.pz-bruggen .bg-i.ok .bg-ch{fill:color-mix(in srgb,var(--gc) 65%,var(--card))}
.pz-bruggen .bg-i.over .bg-desk{fill:var(--bad);stroke:color-mix(in srgb,var(--bad) 70%,#000)}
.pz-bruggen .bg-i.over .bg-n{fill:#fff}
.pz-bruggen .bg-i.over .bg-rim{stroke:rgba(255,255,255,.5);stroke-dasharray:.06 .06;stroke-width:.04}
.pz-bruggen .bg-i.over .bg-d{animation:bg-shake .3s ease}
.pz-bruggen .bg-i.sel .bg-ring{stroke:var(--gc);animation:bg-pulse 1.1s ease-in-out infinite}
.pz-bruggen .bg-i.tgt .bg-ring{stroke:var(--gc);opacity:.55}
.pz-bruggen.kbd .bg-i.foc .bg-ring{stroke:var(--sun);stroke-dasharray:.1 .07}
.pz-bruggen.kbd .bg-i.foc.sel .bg-ring{stroke:var(--gc);stroke-dasharray:none}
.pz-bruggen .bg-d{transform-box:view-box;transform-origin:0 0}
.pz-bruggen.won .bg-i .bg-d{animation:bg-pop .55s cubic-bezier(.3,1.6,.5,1) both;animation-delay:var(--dl,0s)}
.pz-bruggen.won .bg-b .bg-pl{animation:bg-glow .7s ease both;animation-delay:var(--dl,0s)}
.pz-bruggen.solved .bg-pl{stroke:color-mix(in srgb,var(--gc) 75%,var(--card))}
.pz-bruggen.solved .bg-sl{stroke:color-mix(in srgb,var(--gc) 60%,#000 25%)}
.pz-bruggen.solved .bg-i,.pz-bruggen.solved .bg-hit{cursor:default}
.pz-bruggen.solved .bg-ring{stroke:none!important}
.pz-bruggen .bg-bar{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;min-height:32px;font-size:14px;color:var(--muted);text-align:center}
.pz-bruggen .bg-stat{display:inline-flex;align-items:center;gap:8px;font-weight:600}
.pz-bruggen .bg-meter{width:90px;height:8px;border-radius:9px;background:var(--card2);overflow:hidden}
.pz-bruggen .bg-meter i{display:block;height:100%;width:0;background:var(--gc);border-radius:9px;transition:width .25s ease}
.pz-bruggen .bg-note{background:color-mix(in srgb,var(--sun) 28%,transparent);color:var(--ink);border-radius:14px;padding:6px 14px;font-weight:600;max-width:520px;line-height:1.35}
.pz-bruggen .bg-note[hidden]{display:none}
.pz-bruggen.solved .bg-stat{color:var(--good)}
@keyframes bg-pop{0%{transform:scale(1)}40%{transform:scale(1.28)}100%{transform:scale(1)}}
@keyframes bg-glow{0%{stroke:var(--bp)}40%{stroke:var(--sun)}100%{stroke:color-mix(in srgb,var(--gc) 75%,var(--card))}}
@keyframes bg-pulse{0%,100%{stroke-width:.05;opacity:1}50%{stroke-width:.1;opacity:.6}}
@keyframes bg-flash{50%{opacity:.35}}
@keyframes bg-hint{0%,100%{stroke:var(--bp)}50%{stroke:var(--sun)}}
@keyframes bg-shake{25%{transform:translateX(-.06px)}75%{transform:translateX(.06px)}}
@keyframes bg-march{to{stroke-dashoffset:-.22}}
@media(prefers-reduced-motion:reduce){.pz-bruggen *{animation:none!important}}
`;
    document.head.appendChild(s);
  }

  const NS = 'http://www.w3.org/2000/svg';

  function mount(el, ctx) {
    injectCSS();
    const pz = generate(ctx.seed, ctx.difficulty);
    const G = prep(pz.w, pz.h, pz.islands);
    const sol = pz.solution;
    const { N, E, ea, eb, vert, nb, num, w, h } = G;
    R = w >= 11 ? 0.42 : 0.39;
    const isl = pz.islands;
    const cnt = new Int8Array(E);
    let hist = [];
    let locked = false, solvedOnce = false;
    let sel = -1, foc = 0, last = 0, deferT = 0;

    const fromStr = (s) => {
      if (typeof s !== 'string' || s.length !== E || /[^012]/.test(s)) return false;
      for (let e = 0; e < E; e++) cnt[e] = +s[e];
      return true;
    };
    const str = () => Array.from(cnt).join('');
    if (ctx.saved && ctx.saved.c) fromStr(ctx.saved.c);

    // ---------- DOM ----------
    const root = document.createElement('div');
    root.className = 'pz-bruggen' + (w >= 11 ? ' dense' : '');
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'bg-svg');
    svg.setAttribute('viewBox', '-0.15 -0.15 ' + (w + 0.3) + ' ' + (h + 0.3));
    svg.style.aspectRatio = (w + 0.3) + ' / ' + (h + 0.3);
    svg.setAttribute('tabindex', '0');
    svg.setAttribute('role', 'application');
    svg.setAttribute('aria-label', 'Bruggenbord met ' + N + ' eilandjes. Pijltjes: focus verplaatsen. Shift plus pijltje: brug leggen.');
    let floor = '<rect class="bg-floor" x="-0.1" y="-0.1" width="' + (w + 0.2) + '" height="' + (h + 0.2) + '" rx="0.35"/>';
    // small dots where desks may stand
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) floor += '<circle class="bg-dot" cx="' + (x + 0.5) + '" cy="' + (y + 0.5) + '" r="0.035"/>';
    svg.innerHTML = '<g>' + floor + '</g><g class="bg-bl"></g><g class="bg-gl"></g><g class="bg-hl"></g><g class="bg-il"></g>';
    const gB = svg.querySelector('.bg-bl'), gGhost = svg.querySelector('.bg-gl'), gHit = svg.querySelector('.bg-hl'), gI = svg.querySelector('.bg-il');
    // islands
    let ih = '';
    const chairs = [45, 135, 225, 315].map((a) => {
      const rad = (a * Math.PI) / 180, d = R + 0.085;
      return '<rect class="bg-ch" x="-0.075" y="-0.075" width="0.15" height="0.15" rx="0.045" transform="translate(' + (Math.cos(rad) * d).toFixed(3) + ' ' + (Math.sin(rad) * d).toFixed(3) + ') rotate(' + a + ')"/>';
    }).join('');
    for (let i = 0; i < N; i++) {
      const [x, y, v] = isl[i];
      ih += '<g class="bg-i" data-i="' + i + '" transform="translate(' + (x + 0.5) + ' ' + (y + 0.5) + ')"><g class="bg-d">' +
        '<ellipse class="bg-sh" cx="0" cy="0.06" rx="' + (R + 0.02) + '" ry="' + (R + 0.0) + '"/>' + chairs +
        '<circle class="bg-desk" r="' + R + '"/><circle class="bg-rim" r="' + (R - 0.075) + '"/>' +
        '<text class="bg-n" y="0.015">' + v + '</text><circle class="bg-ring" r="' + (R + 0.12) + '"/></g>' +
        '<circle class="bg-ihit" r="0.5"/></g>';
    }
    gI.innerHTML = ih;
    const iEls = [...gI.children];
    const bar = document.createElement('div');
    bar.className = 'bg-bar';
    bar.innerHTML = '<span class="bg-stat" aria-live="polite"><span class="bg-meter"><i></i></span><span class="bg-st"></span></span><span class="bg-note" hidden>Alle getallen kloppen, maar het netwerk is nog niet één geheel. Verbind de losse groepjes!</span>';
    root.append(svg, bar);
    el.appendChild(root);
    const stEl = bar.querySelector('.bg-st'), meter = bar.querySelector('.bg-meter i'), note = bar.querySelector('.bg-note');

    // ---------- geometry ----------
    const cx = (i) => isl[i][0] + 0.5, cy = (i) => isl[i][1] + 0.5;
    function seg(e, off) {
      const a = ea[e], b = eb[e], g = R + 0.04;
      if (vert[e]) return [cx(a) + off, cy(a) + g, cx(b) + off, cy(b) - g];
      return [cx(a) + g, cy(a) + off, cx(b) - g, cy(b) + off];
    }
    const ln = (cls, s, extra = '') => '<line class="' + cls + '" x1="' + s[0].toFixed(3) + '" y1="' + s[1].toFixed(3) + '" x2="' + s[2].toFixed(3) + '" y2="' + s[3].toFixed(3) + '"' + extra + '/>';
    function plank(e, off) {
      const s = seg(e, off), q = 0.08;
      const r1 = vert[e] ? [s[0] - q, s[1], s[2] - q, s[3]] : [s[0], s[1] - q, s[2], s[3] - q];
      const r2 = vert[e] ? [s[0] + q, s[1], s[2] + q, s[3]] : [s[0], s[1] + q, s[2], s[3] + q];
      return ln('bg-pl', s) + ln('bg-sl', s) + ln('bg-rail', r1) + ln('bg-rail', r2);
    }

    // ---------- state helpers ----------
    const sums = () => {
      const s = new Int16Array(N);
      for (let e = 0; e < E; e++) { s[ea[e]] += cnt[e]; s[eb[e]] += cnt[e]; }
      return s;
    };
    function connected() {
      const root2 = comps(G, cnt);
      for (let i = 1; i < N; i++) if (root2[i] !== root2[0]) return false;
      return true;
    }
    let dist = null;
    function bfs(from) {
      const d = new Int16Array(N).fill(-1);
      d[from] = 0;
      const q = [from];
      while (q.length) {
        const u = q.shift();
        for (let k = 0; k < 4; k++) {
          const e = nb[u][k];
          if (e < 0 || !cnt[e]) continue;
          const v = ea[e] === u ? eb[e] : ea[e];
          if (d[v] < 0) { d[v] = d[u] + 1; q.push(v); }
        }
      }
      return d;
    }

    function render() {
      let bh = '', hh = '';
      for (let e = 0; e < E; e++) {
        const k = cnt[e];
        if (k) {
          let dl = '';
          if (dist) dl = ' style="--dl:' + (Math.min(dist[ea[e]], dist[eb[e]]) * stepMs + stepMs / 2) + 'ms"';
          bh += '<g class="bg-b" data-b="' + e + '"' + dl + '>' + (k === 1 ? plank(e, 0) : plank(e, -0.13) + plank(e, 0.13)) + '</g>';
        }
      }
      // hit lines: empty gaps first, existing bridges on top
      for (const pass of [0, 1]) for (let e = 0; e < E; e++) if (!!cnt[e] === !!pass) hh += ln('bg-hit', seg(e, 0), ' data-e="' + e + '"');
      gB.innerHTML = bh;
      gHit.innerHTML = hh;
      const s = sums();
      let ok = 0;
      for (let i = 0; i < N; i++) {
        const c = iEls[i].classList;
        c.toggle('ok', s[i] === num[i]);
        c.toggle('over', s[i] > num[i]);
        c.toggle('sel', i === sel);
        c.toggle('foc', i === foc);
        if (s[i] === num[i]) ok++;
        if (dist) iEls[i].style.setProperty('--dl', dist[i] * stepMs + 'ms');
      }
      const conn = connected();
      const all = ok === N;
      stEl.textContent = locked ? 'Alles verbonden!' : ok + ' van ' + N + ' eilandjes compleet';
      meter.style.width = (100 * ok) / N + '%';
      note.hidden = locked || !all || conn;
      return all && conn;
    }
    let stepMs = 60;

    function flashBridge(e) {
      const g = gB.querySelector('[data-b="' + e + '"]');
      if (!g) return;
      g.classList.remove('flash');
      requestAnimationFrame(() => g.classList.add('flash'));
    }

    function commit() {
      ctx.save({ c: str() });
      const won = render();
      if (won && !locked) win();
    }

    function setEdge(e, k) {
      if (locked || e < 0) return false;
      if (k > 0 && !cnt[e]) {
        const blocker = G.cross[e].find((f) => cnt[f] > 0);
        if (blocker !== undefined) { flashBridge(blocker); return false; }
      }
      hist.push(str());
      if (hist.length > 300) hist.shift();
      cnt[e] = k;
      last = cnt[e] ? ea[e] : last;
      commit();
      return true;
    }
    const cycle = (e) => setEdge(e, (cnt[e] + 1) % 3);

    function win() {
      locked = true;
      sel = -1;
      if (!P.reducedMotion()) {
        dist = bfs(last);
        let mx = 0;
        for (let i = 0; i < N; i++) mx = Math.max(mx, dist[i]);
        stepMs = Math.max(25, Math.min(70, Math.floor(520 / Math.max(1, mx))));
        render();
        root.classList.add('won');
      }
      root.classList.add('solved');
      render();
      if (!solvedOnce) { solvedOnce = true; ctx.finish(); }
    }

    function tapIsland(i) {
      if (locked) return;
      if (sel >= 0 && sel !== i) {
        const k = nb[sel].findIndex((e) => e >= 0 && (ea[e] === i || eb[e] === i));
        if (k >= 0) {
          const e = nb[sel][k];
          sel = -1;
          cycle(e);
          render();
          return;
        }
      }
      sel = sel === i ? -1 : i;
      render();
    }

    // ---------- pointer ----------
    let drag = null;
    const pt = (ev) => {
      const r = svg.getBoundingClientRect();
      return { x: ((ev.clientX - r.left) / r.width) * (w + 0.3) - 0.15, y: ((ev.clientY - r.top) / r.height) * (h + 0.3) - 0.15 };
    };
    function setGhost(i, dir) {
      gGhost.innerHTML = '';
      iEls.forEach((x) => x.classList.remove('tgt'));
      if (i < 0 || dir < 0) return -1;
      const e = nb[i][dir];
      if (e < 0) return -1;
      const o = ea[e] === i ? eb[e] : ea[e];
      iEls[o].classList.add('tgt');
      gGhost.innerHTML = ln('bg-ghost', seg(e, 0));
      return e;
    }
    function onDown(ev) {
      if (locked || (ev.button !== undefined && ev.button > 0)) return;
      const t = ev.target.closest('[data-i],[data-e]');
      if (!t) { if (sel >= 0) { sel = -1; render(); } return; }
      root.classList.remove('kbd');
      const p = pt(ev);
      drag = { id: ev.pointerId, x: p.x, y: p.y, i: t.dataset.i != null ? +t.dataset.i : -1, e: t.dataset.e != null ? +t.dataset.e : -1, moved: false, dir: -1, edge: -1 };
      if (drag.i >= 0) { foc = drag.i; }
      try { svg.setPointerCapture(ev.pointerId); } catch (_) {}
      svg.focus({ preventScroll: true });
      ev.preventDefault();
    }
    function onMove(ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      const p = pt(ev), dx = p.x - drag.x, dy = p.y - drag.y, d = Math.hypot(dx, dy);
      if (d > 0.3) drag.moved = true;
      if (drag.i < 0) return;
      const dir = d < 0.4 ? -1 : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
      if (dir !== drag.dir) { drag.dir = dir; drag.edge = setGhost(drag.i, dir); }
    }
    function onUp(ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      setGhost(-1, -1);
      if (d.i >= 0) {
        if (d.moved) { if (d.edge >= 0) { sel = -1; cycle(d.edge); } else render(); }
        else tapIsland(d.i);
      } else if (d.e >= 0 && !d.moved) { sel = -1; cycle(d.e); render(); }
    }
    function onCancel() { drag = null; setGhost(-1, -1); }
    svg.addEventListener('pointerdown', onDown);
    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerup', onUp);
    svg.addEventListener('pointercancel', onCancel);
    svg.addEventListener('contextmenu', (e) => e.preventDefault());

    // ---------- keyboard ----------
    const KEYDIR = { ArrowRight: 0, ArrowDown: 1, ArrowLeft: 2, ArrowUp: 3 };
    function moveFocus(dir) {
      const e = nb[foc][dir];
      if (e >= 0) return ea[e] === foc ? eb[e] : ea[e];
      const [x0, y0] = isl[foc];
      let best = -1, bs = 1e9;
      for (let i = 0; i < N; i++) {
        if (i === foc) continue;
        const dx = isl[i][0] - x0, dy = isl[i][1] - y0;
        const along = dir === 0 ? dx : dir === 2 ? -dx : dir === 1 ? dy : -dy;
        const side = dir & 1 ? Math.abs(dx) : Math.abs(dy);
        if (along <= 0) continue;
        const sc = along + side * 2.2;
        if (sc < bs) { bs = sc; best = i; }
      }
      return best < 0 ? foc : best;
    }
    function onKey(ev) {
      if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
      const dir = KEYDIR[ev.key];
      if (dir !== undefined) {
        ev.preventDefault();
        root.classList.add('kbd');
        if (ev.shiftKey) { if (!locked) { const e = nb[foc][dir]; if (e >= 0) { sel = -1; cycle(e); } } }
        else foc = moveFocus(dir);
        render();
      } else if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        root.classList.add('kbd');
        tapIsland(foc);
      } else if (ev.key === 'Escape' && sel >= 0) {
        sel = -1;
        render();
      }
    }
    svg.addEventListener('keydown', onKey);
    svg.addEventListener('focus', () => { if (!drag) root.classList.add('kbd'); render(); });
    svg.addEventListener('blur', () => root.classList.remove('kbd'));

    // ---------- start ----------
    if (ctx.done) {
      const s0 = sums();
      let good = connected();
      for (let i = 0; i < N && good; i++) if (s0[i] !== num[i]) good = false;
      if (!good) for (let e = 0; e < E; e++) cnt[e] = sol[e];
      locked = solvedOnce = true;
      root.classList.add('solved');
      render();
    } else {
      // a restored board that is already complete (e.g. closed during the animation):
      // finish after mount returns, the shell is not ready for ctx.finish() during mount
      if (render()) { locked = true; deferT = setTimeout(() => { locked = false; if (root.isConnected) win(); }, 0); }
    }

    function hint() {
      if (locked) return false;
      // 1. remove a wrong bridge
      for (let e = 0; e < E; e++) if (cnt[e] > sol[e]) {
        hist.push(str());
        cnt[e] = sol[e];
        commit();
        return true;
      }
      // 2. add a bridge that follows logically from the correct bridges already placed
      const b = initBounds(G);
      for (let e = 0; e < E; e++) b.lo[e] = Math.max(b.lo[e], cnt[e]);
      const ok = propagate(G, b.lo, b.hi);
      const s = sums();
      let best = -1, bs = -1;
      for (let e = 0; e < E; e++) {
        if (cnt[e] >= sol[e]) continue;
        const forced = ok && b.lo[e] > cnt[e];
        const sc = (forced ? 100 : 0) + (s[ea[e]] || s[eb[e]] ? 10 : 0) - (num[ea[e]] - s[ea[e]] + num[eb[e]] - s[eb[e]]) * 0.1;
        if (sc > bs) { bs = sc; best = e; }
      }
      if (best < 0) return false;
      hist.push(str());
      cnt[best]++;
      last = ea[best];
      commit();
      const g = gB.querySelector('[data-b="' + best + '"]');
      if (g) g.classList.add('hint');
      return true;
    }

    return {
      destroy() { drag = null; clearTimeout(deferT); },
      reset() {
        if (locked) return;
        hist.push(str());
        cnt.fill(0);
        sel = -1;
        commit();
      },
      undo() {
        if (locked || !hist.length) return;
        fromStr(hist.pop());
        sel = -1;
        commit();
      },
      hint,
    };
  }

  P.register({
    id: ID,
    name: 'Bruggen',
    kind: 'daily',
    tagline: 'Verbind alle bureau-eilandjes met bruggen.',
    color: '#0f8fbf',
    icon: ICON,
    par: [60, 130, 240],
    howTo: HOW,
    mount,
    generate,
    solve,
    _t: { prep, propagate, countSolutions, logicLevel, grow },
  });
})();
