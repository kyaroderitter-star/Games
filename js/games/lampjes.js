/* Pauze — Lampjes: zet bureaulampen neer tot de hele kantoorvloer verlicht is. */
(() => {
  const P = window.Pauze;
  const ID = 'lampjes';

  /* =========================================================
     Logic (pure, deterministic)
     Cell codes: -2 = floor (white), -1 = plain wall, 0..4 = numbered wall.
     ========================================================= */
  const FLOOR = -2, WALL = -1;

  /** Precompute segments, visibility and number adjacency for a grid. */
  function analyze(n, cells) {
    const N = n * n;
    const hs = new Int16Array(N).fill(-1), vs = new Int16Array(N).fill(-1);
    const segs = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const i = r * n + c;
        if (cells[i] !== FLOOR) continue;
        if (c === 0 || cells[i - 1] !== FLOOR) segs.push([]);
        hs[i] = segs.length - 1;
        segs[segs.length - 1].push(i);
      }
    }
    for (let c = 0; c < n; c++) {
      for (let r = 0; r < n; r++) {
        const i = r * n + c;
        if (cells[i] !== FLOOR) continue;
        if (r === 0 || cells[i - n] !== FLOOR) segs.push([]);
        vs[i] = segs.length - 1;
        segs[segs.length - 1].push(i);
      }
    }
    const whites = [];
    for (let i = 0; i < N; i++) if (cells[i] === FLOOR) whites.push(i);
    const nums = []; // [wallIndex, value, [adjacent floor cells]]
    const numOf = Array.from({ length: N }, () => []); // floor cell -> indices into nums
    for (let i = 0; i < N; i++) {
      if (cells[i] < 0) continue;
      const adj = neighbours(n, i).filter((j) => cells[j] === FLOOR);
      const k = nums.length;
      nums.push([i, cells[i], adj]);
      for (const j of adj) numOf[j].push(k);
    }
    return { n, N, cells, hs, vs, segs, whites, nums, numOf };
  }

  function neighbours(n, i) {
    const r = (i / n) | 0, c = i % n, out = [];
    if (r > 0) out.push(i - n);
    if (c > 0) out.push(i - 1);
    if (c < n - 1) out.push(i + 1);
    if (r < n - 1) out.push(i + n);
    return out;
  }

  /* Search state: st[i] 0 unknown, 1 lamp, 2 no lamp; sl[seg] = lamp cell or -1. */
  function fresh(A) {
    return { st: new Int8Array(A.N), sl: new Int16Array(A.segs.length).fill(-1) };
  }
  const clone = (S) => ({ st: S.st.slice(), sl: S.sl.slice() });

  function setLamp(A, S, i) {
    const { st, sl } = S;
    if (st[i] === 1) return true;
    if (st[i] === 2) return false;
    const h = A.hs[i], v = A.vs[i];
    if (sl[h] >= 0 || sl[v] >= 0) return false;
    st[i] = 1;
    sl[h] = i;
    sl[v] = i;
    for (const j of A.segs[h]) if (j !== i) st[j] = 2;
    for (const j of A.segs[v]) if (j !== i) st[j] = 2;
    return true;
  }

  /** Basic deductions to a fixpoint. Returns false on contradiction. */
  function propagate(A, S) {
    const { st, sl } = S;
    let changed = true;
    while (changed) {
      changed = false;
      for (const [, val, adj] of A.nums) {
        let L = 0, U = 0;
        for (const j of adj) { if (st[j] === 1) L++; else if (st[j] === 0) U++; }
        if (L > val || L + U < val) return false;
        if (!U) continue;
        if (L === val) { for (const j of adj) if (st[j] === 0) st[j] = 2; changed = true; }
        else if (L + U === val) { for (const j of adj) if (st[j] === 0 && !setLamp(A, S, j)) return false; changed = true; }
      }
      for (const i of A.whites) {
        const h = A.hs[i], v = A.vs[i];
        if (sl[h] >= 0 || sl[v] >= 0) continue;
        let cand = -1, k = 0;
        for (const j of A.segs[h]) if (st[j] === 0) { cand = j; if (++k > 1) break; }
        if (k < 2) for (const j of A.segs[v]) if (j !== i && st[j] === 0) { cand = j; if (++k > 1) break; }
        if (k === 0) return false;
        if (k === 1) { if (!setLamp(A, S, cand)) return false; changed = true; }
      }
    }
    return true;
  }

  const unknownCount = (A, S) => { let u = 0; for (const i of A.whites) if (S.st[i] === 0) u++; return u; };

  /** Count solutions (capped) by propagation + binary branching. */
  function countSolutions(A, S, cap, out) {
    if (!propagate(A, S)) return 0;
    // pick the unlit cell with fewest candidate lamp spots
    let best = -1, bestK = 99;
    for (const i of A.whites) {
      const h = A.hs[i], v = A.vs[i];
      if (S.sl[h] >= 0 || S.sl[v] >= 0) continue;
      let k = 0, first = -1;
      for (const j of A.segs[h]) if (S.st[j] === 0) { k++; if (first < 0) first = j; }
      for (const j of A.segs[v]) if (j !== i && S.st[j] === 0) { k++; if (first < 0) first = j; }
      if (k < bestK) { bestK = k; best = first; if (k <= 2) break; }
    }
    if (best < 0) {
      // everything lit: propagation already forced every remaining unknown off and checked the numbers
      if (out && !out.sol) out.sol = S.st.slice();
      return 1;
    }
    const a = clone(S);
    let total = setLamp(A, a, best) ? countSolutions(A, a, cap, out) : 0;
    if (total >= cap) return total;
    const b = clone(S);
    b.st[best] = 2;
    total += countSolutions(A, b, cap - total, out);
    return total;
  }

  /** Human-style solve: basic rules, then (level 2) single-cell trials ("wat als hier een lamp staat?").
      Returns the state reached; solved when no unknowns and everything lit. */
  function logicSolve(A, level, S0) {
    const S = S0 ? clone(S0) : fresh(A);
    if (!propagate(A, S)) return null;
    if (level < 2) return S;
    let progress = true;
    while (progress && unknownCount(A, S)) {
      progress = false;
      for (const i of A.whites) {
        if (S.st[i] !== 0) continue;
        const t = clone(S);
        if (!(setLamp(A, t, i) && propagate(A, t))) {
          S.st[i] = 2;
          if (!propagate(A, S)) return null;
          progress = true;
          continue;
        }
        const e = clone(S);
        e.st[i] = 2;
        if (!propagate(A, e)) {
          if (!setLamp(A, S, i) || !propagate(A, S)) return null;
          progress = true;
        }
      }
    }
    return S;
  }
  const solvedState = (A, S) => S && unknownCount(A, S) === 0;

  /* ---------- walls ---------- */
  function orbitFn(n, sym) {
    const m = n - 1;
    return (r, c) => {
      const pts = [[r, c]];
      if (sym === 'rot2' || sym === 'rot4' || sym === 'both') pts.push([m - r, m - c]);
      if (sym === 'rot4') pts.push([c, m - r], [m - c, r]);
      if (sym === 'mirV' || sym === 'both') pts.push([r, m - c]);
      if (sym === 'mirH' || sym === 'both') pts.push([m - r, c]);
      if (sym === 'diag') pts.push([c, r]);
      if (sym === 'anti') pts.push([m - c, m - r]);
      return pts;
    };
  }

  function makeWalls(r, n) {
    const N = n * n;
    const cells = new Array(N).fill(FLOOR);
    const sym = P.pick(r, ['rot2', 'rot2', 'rot2', 'rot4', 'mirV', 'mirH', 'both', 'diag', 'anti', 'none', 'none']);
    const style = P.pick(r, ['scatter', 'bars', 'bars', 'mixed', 'rooms']);
    const orbit = orbitFn(n, sym);
    const dens = 0.17 + r() * 0.1 + (style === 'rooms' ? 0.03 : 0);
    const target = Math.round(N * dens);
    let walls = 0;
    const put = (rr, cc) => {
      for (const [a, b] of orbit(rr, cc)) {
        if (a < 0 || b < 0 || a >= n || b >= n) continue;
        const i = a * n + b;
        if (cells[i] === FLOOR) { cells[i] = WALL; walls++; }
      }
    };
    if (style === 'rooms') {
      // partition lines with doorways: reads like an office floor plan
      const lines = 1 + ((n / 6) | 0) + P.randInt(r, 0, 1);
      for (let k = 0; k < lines && walls < target * 0.7; k++) {
        const horiz = r() < 0.5, at = P.randInt(r, 1, n - 2);
        const from = P.randInt(r, 0, (n / 3) | 0), to = P.randInt(r, n - 1 - ((n / 3) | 0), n - 1);
        let run = 0;
        for (let x = from; x <= to; x++) {
          // doorways: random, and never more than 4 wall cells in a row
          if (r() < 0.3 || run >= 4) { run = 0; continue; }
          run++;
          horiz ? put(at, x) : put(x, at);
        }
      }
    }
    let guard = 0;
    while (walls < target && guard++ < 4000) {
      const rr = P.randInt(r, 0, n - 1), cc = P.randInt(r, 0, n - 1);
      const bar = style === 'bars' || (style === 'mixed' && r() < 0.5) || (style === 'rooms' && r() < 0.3);
      if (!bar) { put(rr, cc); continue; }
      const len = P.randInt(r, 2, n >= 12 ? 4 : 3), horiz = r() < 0.5;
      for (let k = 0; k < len; k++) horiz ? put(rr, cc + k) : put(rr + k, cc);
    }
    // a floor cell boxed in on all sides is a free lamp: wall it up instead
    for (let i = 0; i < N; i++) {
      if (cells[i] === FLOOR && neighbours(n, i).every((j) => cells[j] !== FLOOR)) cells[i] = WALL;
    }
    return { cells, sym, style };
  }

  /* ---------- generator ---------- */
  const SIZES = { 1: [7], 2: [9, 10], 3: [12, 14] };

  function attempt(seed, difficulty) {
    const r = P.rng(seed);
    const n = P.pick(r, SIZES[difficulty] || SIZES[2]);
    const { cells, sym, style } = makeWalls(r, n);
    const N = n * n;
    const orbit = orbitFn(n, sym);
    const lamps = new Int8Array(N);
    /** Light every dark floor cell from a random dark spot that sees it (keeps existing lamps). */
    function relight() {
      const A0 = analyze(n, cells);
      const S = fresh(A0);
      for (let i = 0; i < N; i++) if (lamps[i]) setLamp(A0, S, i);
      const lit = (i) => S.sl[A0.hs[i]] >= 0 || S.sl[A0.vs[i]] >= 0;
      for (const i of P.shuffle(r, A0.whites)) {
        if (lit(i)) continue;
        const spots = [];
        for (const j of A0.segs[A0.hs[i]]) if (!lit(j)) spots.push(j);
        for (const j of A0.segs[A0.vs[i]]) if (j !== i && !lit(j)) spots.push(j);
        const j = P.pick(r, spots);
        setLamp(A0, S, j);
        lamps[j] = 1;
      }
    }
    relight();
    const level = difficulty >= 3 ? 2 : 1;
    let full, A;
    for (let fix = 0; ; fix++) {
      // every wall gets its true number first
      full = cells.slice();
      for (let i = 0; i < N; i++) {
        if (full[i] !== WALL) continue;
        full[i] = neighbours(n, i).reduce((a, j) => a + lamps[j], 0);
      }
      A = analyze(n, full);
      const S = logicSolve(A, level);
      if (!S) return null;
      if (solvedState(A, S)) break;
      if (fix >= n * 2) return null;
      // still ambiguous: put a cabinet on an undecided spot (and its mirror images), then relight
      const open = A.whites.filter((i) => S.st[i] === 0 && !lamps[i]);
      if (!open.length) return null;
      const x = P.pick(r, open);
      for (const [a, b] of orbit((x / n) | 0, x % n)) {
        const j = a * n + b;
        if (cells[j] === FLOOR && !lamps[j]) cells[j] = WALL;
      }
      relight();
    }
    if (A.whites.length < N * 0.55) return null;
    // hide numbers greedily while the puzzle stays logically solvable (= unique)
    const numbered = [];
    for (let i = 0; i < N; i++) if (full[i] >= 0) numbered.push(i);
    const keepFrac = difficulty === 1 ? 0.35 : difficulty === 2 ? 0.12 : 0;
    const cur = full.slice();
    for (const i of P.shuffle(r, numbered)) {
      if (r() < keepFrac) continue;
      const v = cur[i];
      cur[i] = WALL;
      A = analyze(n, cur);
      if (!solvedState(A, logicSolve(A, level))) cur[i] = v;
    }
    A = analyze(n, cur);
    const sol = [];
    for (let i = 0; i < N; i++) if (lamps[i]) sol.push(i);
    return { id: ID, seed, difficulty, n, cells: cur, solution: sol, sym, style, numbers: cur.filter((x) => x >= 0).length };
  }

  function generate(seed, difficulty) {
    const d = difficulty === 1 || difficulty === 3 ? difficulty : 2;
    for (let k = 0; k < 60; k++) {
      const p = attempt(k ? seed + '#' + k : String(seed), d);
      if (p) { p.tries = k + 1; return p; }
    }
    // practically unreachable: a dense, fully numbered fallback
    return attempt(seed + '#fallback', 1);
  }

  /** Number of solutions, capped at 2. Accepts a puzzle {n, cells}. */
  function solve(puzzle) {
    const A = analyze(puzzle.n, puzzle.cells);
    return countSolutions(A, fresh(A), 2);
  }


  const LOGIC = { analyze, fresh, clone, setLamp, propagate, logicSolve, countSolutions, neighbours, FLOOR, WALL };

  /* =========================================================
     Art & style
     ========================================================= */
  const ICON = '<svg viewBox="0 0 64 64">' +
    '<path d="M21 31 9 54M43 31l12 23M32 33v22" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>' +
    '<path d="M25 9h14l7 21H18z" fill="#fff"/><ellipse cx="32" cy="30.5" rx="11" ry="3.6" fill="#fff6c8"/>' +
    '<path d="M32 34v18" stroke="#fff" stroke-width="4" stroke-linecap="round"/><rect x="21" y="51" width="22" height="6" rx="3" fill="#fff"/>' +
    '<circle cx="12" cy="14" r="2.4" fill="#fff" opacity=".7"/><circle cx="53" cy="18" r="1.8" fill="#fff" opacity=".7"/></svg>';
  const LAMP = '<svg viewBox="0 0 32 32" aria-hidden="true">' +
    '<ellipse class="lj-glow" cx="16" cy="19.5" rx="11" ry="5.5"/>' +
    '<path class="lj-arm" d="M16 19v7"/><rect class="lj-base" x="9.5" y="25" width="13" height="4" rx="2"/>' +
    '<path class="lj-shade" d="M12.4 5.2h7.2l4.2 12.6H8.2z"/><ellipse class="lj-bulb" cx="16" cy="18" rx="6.2" ry="1.9"/></svg>';
  const DOT = '<i class="lj-dot"></i>';

  const CSS = `
.pz-lampjes{--lj-floor:light-dark(#ebe7dc,#1b1f2b);--lj-tile:light-dark(rgba(70,55,20,.09),rgba(255,255,255,.05));--lj-lit:light-dark(#fff0b3,#4a3a10);--lj-lit2:light-dark(#fff8d9,#6b5418);--lj-ray:light-dark(rgba(255,170,0,.36),rgba(255,198,60,.42));--lj-wall:light-dark(#353a48,#07090e);--lj-wall2:light-dark(#4b5163,#1d212c);--lj-ok:light-dark(#8af5c4,#4fe3a2);--lj-badw:light-dark(#a8352a,#7a2219);--lj-arm:light-dark(#434857,#e6dfc8);
  display:flex;flex-direction:column;align-items:center;gap:14px;padding:4px 0 2px;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.pz-lampjes .lj-wrap{width:min(100%,calc(var(--n) * 58px + 8px),720px);container-type:inline-size}
.pz-lampjes .lj-board{--cs:calc((100cqw - 8px) / var(--n));display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));grid-template-rows:repeat(var(--n),minmax(0,1fr));aspect-ratio:1;background:var(--lj-wall);border:4px solid var(--lj-wall);border-radius:14px;overflow:hidden;touch-action:none;outline:none;box-shadow:0 14px 34px -18px rgba(10,10,30,.6);transition:box-shadow .6s ease}
.pz-lampjes .lj-board:focus-visible:not(.ptr){outline:3px solid var(--g,#f2b705);outline-offset:3px}
.pz-lampjes .lj-c{position:relative;display:grid;place-items:center;min-width:0;min-height:0;cursor:pointer}
.pz-lampjes .lj-c.f{background-color:var(--lj-floor);box-shadow:inset 0 0 0 .5px var(--lj-tile);transition:background-color .22s ease calc(var(--dd,0) * 26ms)}
.pz-lampjes .lj-c.f::before,.pz-lampjes .lj-c.f::after{content:"";position:absolute;pointer-events:none;opacity:0;transition:opacity .22s ease calc(var(--dd,0) * 26ms)}
.pz-lampjes .lj-c.f::before{left:0;right:0;top:31%;bottom:31%;background:linear-gradient(to bottom,transparent,var(--lj-ray) 50%,transparent)}
.pz-lampjes .lj-c.f::after{top:0;bottom:0;left:31%;right:31%;background:linear-gradient(to right,transparent,var(--lj-ray) 50%,transparent)}
.pz-lampjes .lj-c.f.lit{background-color:var(--lj-lit)}
.pz-lampjes .lj-c.f.lh::before,.pz-lampjes .lj-c.f.lv::after{opacity:1}
.pz-lampjes .lj-c.f.lamp{background:radial-gradient(circle at 50% 62%,var(--lj-lit2) 0,var(--lj-lit) 70%)}
.pz-lampjes .lj-c.f.lamp::before,.pz-lampjes .lj-c.f.lamp::after{opacity:.6}
.pz-lampjes .lj-c.f.bad{background:repeating-linear-gradient(-45deg,color-mix(in srgb,var(--bad) 34%,var(--lj-lit)) 0 5px,var(--lj-lit) 5px 10px)}
.pz-lampjes .lj-m{position:absolute;inset:5%;display:grid;place-items:center;z-index:1;pointer-events:none}
.pz-lampjes .lj-m svg{width:100%;height:100%;overflow:visible}
.pz-lampjes .lj-glow{fill:#ffe27a;opacity:.55;filter:blur(1.6px)}
.pz-lampjes .lj-arm{stroke:var(--lj-arm);stroke-width:2.4;stroke-linecap:round}
.pz-lampjes .lj-base{fill:var(--lj-arm)}
.pz-lampjes .lj-shade{fill:var(--g,#f2b705);stroke:light-dark(#8a6400,#ffe9a0);stroke-width:1.1;stroke-linejoin:round}
.pz-lampjes .lj-bulb{fill:#fffbe3}
.pz-lampjes .lj-c.bad .lj-shade{fill:var(--bad);stroke:light-dark(#6d150c,#ffd1ca)}
.pz-lampjes .lj-c.bad .lj-glow{fill:var(--bad);opacity:.4}
.pz-lampjes .lj-dot{display:block;width:20%;aspect-ratio:1;border-radius:50%;background:var(--muted);opacity:.75}
.pz-lampjes .lj-c.lit .lj-dot{background:light-dark(#a3790a,#e3be55)}
.pz-lampjes .lj-c.w{cursor:default;background:linear-gradient(170deg,var(--lj-wall2),var(--lj-wall));box-shadow:inset 0 0 0 .5px rgba(0,0,0,.4)}
.pz-lampjes .lj-c.w::before{content:"";position:absolute;inset:14%;border-radius:20%;border:1px solid rgba(255,255,255,.07);border-top-color:rgba(255,255,255,.14)}
.pz-lampjes .lj-c.w b{position:relative;font:600 calc(var(--cs) * .6)/1 Fredoka,Inter,system-ui,sans-serif;color:#f7f3e8;transition:color .2s}
.pz-lampjes .lj-c.w.ok b{color:var(--lj-ok)}
.pz-lampjes .lj-c.w.ok::after{content:"";position:absolute;left:30%;right:30%;bottom:13%;height:7%;min-height:2px;border-radius:9px;background:var(--lj-ok);opacity:.8}
.pz-lampjes .lj-c.w.over{background:linear-gradient(170deg,color-mix(in srgb,var(--lj-badw) 80%,#fff),var(--lj-badw))}
.pz-lampjes .lj-c.w.over b{color:#ffe1db}
.pz-lampjes .lj-board.kb .lj-c.cur{outline:3px solid var(--hot);outline-offset:-3px;z-index:3}
.pz-lampjes .lj-c.hint{z-index:2;animation:lj-hint .9s ease 3}
.pz-lampjes .lj-c.pop .lj-m{animation:lj-pop .3s cubic-bezier(.3,1.7,.5,1)}
.pz-lampjes .lj-board.lock .lj-c{cursor:default}
.pz-lampjes .lj-board.win .lj-c.f{animation:lj-flick .85s linear both;animation-delay:calc(var(--w) * 38ms)}
.pz-lampjes .lj-board.won{box-shadow:0 0 0 2px var(--lj-wall),0 0 46px -6px rgba(255,196,40,.85)}
.pz-lampjes .lj-bar{width:min(100%,calc(var(--n) * 58px + 8px),720px);display:flex;align-items:center;gap:12px}
.pz-lampjes .lj-meter{flex:1;height:10px;border-radius:9px;background:var(--card2);overflow:hidden}
.pz-lampjes .lj-meter i{display:block;height:100%;width:0;border-radius:9px;background:linear-gradient(90deg,var(--g,#f2b705),#ffd84d);transition:width .35s ease}
.pz-lampjes .lj-txt{font-size:14px;color:var(--muted);font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}
.pz-lampjes .lj-txt b{color:var(--ink)}
.pz-lampjes .lj-txt.warn{color:var(--bad)}
.pz-lampjes .lj-txt.done{color:var(--good)}
@keyframes lj-pop{0%{transform:scale(.35) translateY(20%);opacity:.2}100%{transform:none;opacity:1}}
@keyframes lj-hint{0%,100%{box-shadow:inset 0 0 0 0 var(--hot)}50%{box-shadow:inset 0 0 0 4px var(--hot)}}
@keyframes lj-flick{0%{filter:brightness(.45) saturate(.4)}10%{filter:brightness(1.4)}17%{filter:brightness(.6) saturate(.6)}27%{filter:brightness(1.3)}36%{filter:brightness(.85)}52%{filter:brightness(1.22)}100%{filter:none}}
@media (max-width:420px){.pz-lampjes .lj-board{border-width:3px;border-radius:10px}.pz-lampjes .lj-txt{font-size:13px}}
`;
  function injectCSS() {
    if (document.querySelector('style[data-game="' + ID + '"]')) return;
    const s = document.createElement('style');
    s.dataset.game = ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* =========================================================
     UI
     ========================================================= */
  function mountGame(el, ctx) {
    injectCSS();
    const pz = generate(ctx.seed, ctx.difficulty);
    const { n, cells } = pz;
    const N = n * n;
    const A = analyze(n, cells);
    const isSol = new Uint8Array(N);
    for (const i of pz.solution) isSol[i] = 1;
    const isFloor = (i) => cells[i] === FLOOR;
    const b = new Int8Array(N); // 0 leeg, 1 lamp, 2 stip
    let hist = [];
    let locked = false;
    let cur = A.whites[0];
    const timers = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };

    // ---------- restore ----------
    const sv = ctx.saved;
    if (sv && typeof sv.b === 'string' && sv.b.length === N) {
      for (let i = 0; i < N; i++) { const v = +sv.b[i]; if (isFloor(i) && (v === 1 || v === 2)) b[i] = v; }
      if (typeof sv.u === 'string' && sv.u) {
        hist = sv.u.split('|').map((mv) => mv.split(';').map((c) => c.split('.').map(Number)))
          .filter((mv) => mv.every((c) => c.length === 3 && c[0] >= 0 && c[0] < N && isFloor(c[0])));
      }
    }

    // ---------- DOM ----------
    el.innerHTML = '';
    const root = document.createElement('div');
    root.className = 'pz-lampjes';
    root.style.setProperty('--n', n);
    const wrap = document.createElement('div');
    wrap.className = 'lj-wrap';
    const board = document.createElement('div');
    board.className = 'lj-board';
    board.tabIndex = 0;
    board.setAttribute('role', 'grid');
    board.setAttribute('aria-label', 'Kantoorvloer van ' + n + ' bij ' + n + ' vakjes. Pijltjes om te bewegen, spatie om een lamp te zetten.');
    const els = new Array(N), marks = new Array(N);
    for (let i = 0; i < N; i++) {
      const c = document.createElement('div');
      const r = (i / n) | 0, col = i % n;
      c.setAttribute('role', 'gridcell');
      if (isFloor(i)) {
        c.className = 'lj-c f';
        c.style.setProperty('--w', r + col);
        const m = document.createElement('span');
        m.className = 'lj-m';
        c.appendChild(m);
        marks[i] = m;
      } else {
        c.className = 'lj-c w';
        if (cells[i] >= 0) { c.innerHTML = '<b>' + cells[i] + '</b>'; c.setAttribute('aria-label', 'Kast met ' + cells[i]); }
        else c.setAttribute('aria-label', 'Kast');
      }
      els[i] = c;
      board.appendChild(c);
    }
    wrap.appendChild(board);
    const bar = document.createElement('div');
    bar.className = 'lj-bar';
    bar.innerHTML = '<div class="lj-meter" aria-hidden="true"><i></i></div><div class="lj-txt" aria-live="polite"></div>';
    root.append(wrap, bar);
    el.appendChild(root);
    const meter = bar.querySelector('i'), txt = bar.querySelector('.lj-txt');

    // ---------- evaluation & paint ----------
    function evaluate() {
      const segL = new Int16Array(A.segs.length);
      for (const i of A.whites) if (b[i] === 1) { segL[A.hs[i]]++; segL[A.vs[i]]++; }
      const lh = (i) => segL[A.hs[i]] > 0, lv = (i) => segL[A.vs[i]] > 0;
      let dark = 0, lamps = 0, bad = 0;
      const badSet = new Set();
      for (const i of A.whites) {
        if (!lh(i) && !lv(i)) dark++;
        if (b[i] === 1) { lamps++; if (segL[A.hs[i]] > 1 || segL[A.vs[i]] > 1) { badSet.add(i); bad++; } }
      }
      const wall = new Map();
      let numsOk = true;
      for (const [w, v, adj] of A.nums) {
        let L = 0, free = 0;
        for (const j of adj) { if (b[j] === 1) L++; else if (b[j] === 0 && !lh(j) && !lv(j)) free++; }
        const s = L > v || L + free < v ? 'over' : L === v ? 'ok' : '';
        if (s !== 'ok') numsOk = false;
        wall.set(w, s);
      }
      return { lh, lv, dark, lamps, bad, badSet, wall, solved: dark === 0 && bad === 0 && numsOk };
    }

    const shown = new Int8Array(N).fill(-1);
    function paint(opts = {}) {
      const E = evaluate();
      const src = opts.lamp == null ? -1 : opts.lamp;
      const sr = src >= 0 ? (src / n) | 0 : 0, sc = src >= 0 ? src % n : 0;
      for (const i of A.whites) {
        const c = els[i], v = b[i];
        const h = E.lh(i), vv = E.lv(i);
        c.classList.toggle('lit', h || vv);
        c.classList.toggle('lh', h);
        c.classList.toggle('lv', vv);
        c.classList.toggle('lamp', v === 1);
        c.classList.toggle('bad', E.badSet.has(i));
        // light sweeps outward from a freshly placed lamp
        let dd = 0;
        if (src >= 0 && (A.hs[i] === A.hs[src] || A.vs[i] === A.vs[src])) dd = Math.abs(((i / n) | 0) - sr) + Math.abs((i % n) - sc);
        c.style.setProperty('--dd', dd);
        if (shown[i] !== v) {
          marks[i].innerHTML = v === 1 ? LAMP : v === 2 ? DOT : '';
          shown[i] = v;
          if (opts.pop && opts.pop.has(i) && v === 1 && !P.reducedMotion()) {
            c.classList.remove('pop');
            void c.offsetWidth;
            c.classList.add('pop');
          }
        }
        const r = ((i / n) | 0) + 1, col = (i % n) + 1;
        c.setAttribute('aria-label', 'Rij ' + r + ', kolom ' + col + ': ' + (v === 1 ? 'lamp' : v === 2 ? 'geen lamp' : 'leeg') + (h || vv ? ', verlicht' : ', donker'));
        c.classList.toggle('cur', i === cur);
      }
      for (let i = 0; i < N; i++) if (!isFloor(i)) els[i].classList.toggle('cur', i === cur);
      for (const [w, s] of E.wall) {
        els[w].classList.toggle('ok', s === 'ok');
        els[w].classList.toggle('over', s === 'over');
      }
      const total = A.whites.length;
      meter.style.width = (((total - E.dark) / total) * 100).toFixed(1) + '%';
      txt.classList.remove('warn', 'done');
      if (locked && E.solved) { txt.innerHTML = 'Alles verlicht. Mooi werk!'; txt.classList.add('done'); }
      else if (E.bad) { txt.textContent = 'Twee lampen schijnen op elkaar'; txt.classList.add('warn'); }
      else if (E.dark === 0) { txt.textContent = 'Alles verlicht, maar klopt elk getal?'; txt.classList.add('warn'); }
      else txt.innerHTML = '<b>' + E.lamps + '</b> ' + (E.lamps === 1 ? 'lamp' : 'lampen') + ' · nog <b>' + E.dark + '</b> donker';
      return E;
    }

    function save() {
      if (locked) return;
      const keep = hist.slice(-200);
      ctx.save({ b: Array.from(b).join(''), u: keep.map((mv) => mv.map((c) => c.join('.')).join(';')).join('|') });
    }

    function win(E, animate) {
      locked = true;
      cur = -1;
      board.classList.add('lock');
      if (animate && !P.reducedMotion()) {
        board.classList.add('win');
        later(() => board.classList.add('won'), 700);
      } else board.classList.add('won');
      paint();
      return E;
    }
    function checkWin(E) {
      if (locked || !E.solved) return;
      win(E, true);
      ctx.save({ b: Array.from(b).join(''), u: '' });
      ctx.finish();
    }

    /** Apply a move: list of [i, newValue]. */
    function commit(changes, record = true) {
      const mv = [], pop = new Set();
      let lamp = null;
      for (const [i, nv] of changes) {
        if (!isFloor(i) || b[i] === nv) continue;
        mv.push([i, b[i], nv]);
        b[i] = nv;
        pop.add(i);
        if (nv === 1) lamp = i;
      }
      if (!mv.length) return false;
      if (record) hist.push(mv);
      const E = paint({ lamp, pop });
      save();
      checkWin(E);
      return true;
    }
    const cycle = (v) => (v === 0 ? 1 : v === 1 ? 2 : 0);

    // ---------- pointer: tap cycles, drag paints "geen lamp" stippen ----------
    let drag = null;
    function cellAt(x, y) {
      const rc = board.getBoundingClientRect();
      const bw = board.clientLeft;
      const w = rc.width - bw * 2, h = rc.height - bw * 2;
      const c = Math.floor(((x - rc.left - bw) / w) * n), r = Math.floor(((y - rc.top - bw) / h) * n);
      if (r < 0 || c < 0 || r >= n || c >= n) return -1;
      return r * n + c;
    }
    function onDown(e) {
      if (locked || (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2)) return;
      const i = cellAt(e.clientX, e.clientY);
      if (i < 0) return;
      e.preventDefault();
      board.classList.add('ptr');
      board.focus({ preventScroll: true });
      board.classList.remove('kb');
      cur = i;
      if (!isFloor(i)) { paint(); return; }
      if (e.button === 2) { commit([[i, b[i] === 2 ? 0 : 2]]); return; }
      drag = { id: e.pointerId, start: i, last: i, moved: false, mode: b[i] === 2 ? 0 : 2, mv: [] };
      try { board.setPointerCapture(e.pointerId); } catch {}
    }
    function paintDrag(i) {
      if (!isFloor(i)) return;
      if (drag.mode === 2 ? b[i] !== 0 : b[i] !== 2) return;
      drag.mv.push([i, b[i], drag.mode]);
      b[i] = drag.mode;
      paint();
    }
    function onMove(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const i = cellAt(e.clientX, e.clientY);
      if (i < 0 || i === drag.last) return;
      if (!drag.moved) { drag.moved = true; paintDrag(drag.start); }
      const r0 = (drag.last / n) | 0, c0 = drag.last % n, r1 = (i / n) | 0, c1 = i % n;
      const steps = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
      for (let s = 1; s <= steps; s++) {
        paintDrag(Math.round(r0 + ((r1 - r0) * s) / steps) * n + Math.round(c0 + ((c1 - c0) * s) / steps));
      }
      drag.last = i;
      cur = i;
    }
    function onUp(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      try { board.releasePointerCapture(e.pointerId); } catch {}
      if (e.type === 'pointercancel' && !d.moved) return;
      if (!d.moved) { commit([[d.start, cycle(b[d.start])]]); return; }
      if (d.mv.length) { hist.push(d.mv); const E = paint(); save(); checkWin(E); }
    }
    const onCtx = (e) => e.preventDefault();

    // ---------- keyboard ----------
    function onKey(e) {
      if (P.isModalOpen && P.isModalOpen()) return;
      const k = e.key;
      board.classList.remove('ptr');
      if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'Z')) { e.preventDefault(); undo(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const r = (cur / n) | 0, c = cur % n;
      const mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k];
      if (mv) {
        e.preventDefault();
        cur = Math.min(n - 1, Math.max(0, r + mv[0])) * n + Math.min(n - 1, Math.max(0, c + mv[1]));
        board.classList.add('kb');
        paint();
        return;
      }
      let nv = null;
      if (k === ' ' || k === 'Enter') nv = cycle(b[cur]);
      else if (k === 'l' || k === 'L') nv = b[cur] === 1 ? 0 : 1;
      else if (k === '.' || k === 'x' || k === 'X') nv = b[cur] === 2 ? 0 : 2;
      else if (k === 'Backspace' || k === 'Delete' || k === '0') nv = 0;
      else return;
      e.preventDefault();
      board.classList.add('kb');
      if (locked || !isFloor(cur)) { paint(); return; }
      commit([[cur, nv]]);
    }

    // ---------- actions ----------
    function undo() {
      if (locked || !hist.length) return;
      const mv = hist.pop();
      for (let k = mv.length - 1; k >= 0; k--) b[mv[k][0]] = mv[k][1];
      paint();
      save();
    }
    function reset() {
      if (locked) return;
      b.fill(0);
      hist = [];
      paint();
      save();
    }
    function flash(i) {
      const c = els[i];
      c.classList.remove('hint');
      void c.offsetWidth;
      c.classList.add('hint');
      later(() => c.classList.remove('hint'), 2900);
    }
    function hint() {
      if (locked) return false;
      // 1) a lamp that does not belong: take it away (clashing ones first)
      const E = evaluate();
      const wrong = A.whites.filter((i) => b[i] === 1 && !isSol[i]);
      if (wrong.length) {
        const i = wrong.find((j) => E.badSet.has(j)) ?? wrong[0];
        cur = i;
        commit([[i, 0]]);
        flash(i);
        return true;
      }
      // 2) a lamp you can deduce from what is already right; fall back to any missing lamp
      const S = fresh(A);
      for (const i of A.whites) if (b[i] === 1) setLamp(A, S, i);
      const T = logicSolve(A, 2, S);
      const missing = A.whites.filter((i) => isSol[i] && b[i] !== 1);
      if (!missing.length) return false;
      const forced = T ? missing.filter((i) => T.st[i] === 1) : [];
      const pool = forced.length ? forced : missing;
      const cr = (cur / n) | 0, cc = cur % n;
      pool.sort((x, y) => Math.abs(((x / n) | 0) - cr) + Math.abs((x % n) - cc) - Math.abs(((y / n) | 0) - cr) - Math.abs((y % n) - cc) || x - y);
      const i = pool[0];
      cur = i;
      commit([[i, 1]]);
      flash(i);
      return true;
    }

    board.addEventListener('pointerdown', onDown);
    board.addEventListener('pointermove', onMove);
    board.addEventListener('pointerup', onUp);
    board.addEventListener('pointercancel', onUp);
    board.addEventListener('contextmenu', onCtx);
    board.addEventListener('keydown', onKey);

    if (ctx.done) {
      // already solved: show the finished floor, read-only, no fireworks
      if (!evaluate().solved) { b.fill(0); for (const i of pz.solution) b[i] = 1; }
      cur = -1;
      win(evaluate(), false);
    } else {
      const E = paint();
      if (E.solved) checkWin(E);
    }

    return {
      destroy() {
        for (const t of timers) clearTimeout(t);
        timers.clear();
        board.removeEventListener('pointerdown', onDown);
        board.removeEventListener('pointermove', onMove);
        board.removeEventListener('pointerup', onUp);
        board.removeEventListener('pointercancel', onUp);
        board.removeEventListener('contextmenu', onCtx);
        board.removeEventListener('keydown', onKey);
      },
      reset,
      hint,
      undo,
    };
  }

  Pauze.register({
    id: ID,
    name: 'Lampjes',
    kind: 'daily',
    tagline: 'Verlicht de hele kantoorvloer met bureaulampen.',
    color: '#f2b705',
    icon: ICON,
    par: [60, 130, 270],
    howTo: '<p>Zet <b>lampen</b> op de vloer tot <b>elk vakje verlicht</b> is.</p>' +
      '<ul><li>Een lamp schijnt over zijn hele rij en kolom, tot aan een kast (donker vakje).</li>' +
      '<li>Twee lampen mogen <b>nooit op elkaar schijnen</b>. Botsende lampen worden rood.</li>' +
      '<li>Een getal op een kast zegt precies hoeveel lampen er <b>direct naast</b> staan (boven, onder, links, rechts). Klopt het, dan kleurt het getal groen.</li>' +
      '<li>Tik of klik op een vakje: leeg → lamp → stip → leeg. Een stip is je eigen notitie voor <i>hier kan geen lamp</i>. Sleep om snel stippen te zetten; rechtsklik zet ook een stip.</li>' +
      '<li>Toetsenbord: pijltjes om te bewegen, spatie of Enter wisselt, <b>L</b> zet een lamp, <b>.</b> een stip, Backspace maakt leeg, Ctrl+Z maakt ongedaan.</li></ul>' +
      '<p>Er is altijd precies één oplossing, en je vindt hem met logisch nadenken.</p>',
    mount: mountGame,
    generate,
    solve,
    _logic: LOGIC,
  });
})();
