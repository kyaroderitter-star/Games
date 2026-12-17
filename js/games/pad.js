/* Pauze — Pad: draw one path through every cell, passing the numbered checkpoints in order. */
(() => {
  const P = window.Pauze;
  const ID = 'pad';

  /* =========================================================
     Generator + solver (pure, deterministic)
     ========================================================= */
  const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];
  const wkey = (a, b) => (a < b ? a * 1024 + b : b * 1024 + a);

  function neighbours(n) {
    const nb = [];
    for (let i = 0; i < n * n; i++) {
      const r = (i / n) | 0, c = i % n, l = [];
      for (const [dr, dc] of DIRS) {
        const rr = r + dr, cc = c + dc;
        if (rr >= 0 && cc >= 0 && rr < n && cc < n) l.push(rr * n + cc);
      }
      nb.push(l);
    }
    return nb;
  }

  /** Random Hamiltonian path: serpentine start + many backbite moves (Mansfield). */
  function randomPath(n, r, nb) {
    const N = n * n;
    let path = [];
    const horizontal = r() < 0.5;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      const bb = a % 2 ? n - 1 - b : b;
      path.push(horizontal ? a * n + bb : bb * n + a);
    }
    const pos = new Int16Array(N);
    path.forEach((c, i) => (pos[c] = i));
    const moves = 40 * N + ((r() * N) | 0);
    for (let m = 0; m < moves; m++) {
      const atEnd = r() < 0.5;
      const e = atEnd ? path[N - 1] : path[0];
      const opts = nb[e];
      const x = opts[(r() * opts.length) | 0];
      const k = pos[x];
      if (atEnd) {
        if (k === N - 2) continue;
        // reverse path[k+1 .. N-1]
        for (let i = k + 1, j = N - 1; i < j; i++, j--) { const t = path[i]; path[i] = path[j]; path[j] = t; pos[path[i]] = i; pos[path[j]] = j; }
      } else {
        if (k === 1) continue;
        // reverse path[0 .. k-1]
        for (let i = 0, j = k - 1; i < j; i++, j--) { const t = path[i]; path[i] = path[j]; path[j] = t; pos[path[i]] = i; pos[path[j]] = j; }
      }
    }
    if (r() < 0.5) path = path.reverse();
    return path;
  }

  /** Core search. cp: Int16Array cell -> checkpoint number (0 = none). Returns {count, sols, aborted}.
      `budget` caps the number of search nodes (generation only): when hit, `aborted` is true and the
      count is unreliable, so the generator treats the layout as "not proven unique". */
  function search(n, cp, walls, cap = 2, keep = false, budget = Infinity) {
    const N = n * n;
    const base = neighbours(n);
    const ws = new Set(walls.map(([a, b]) => wkey(a, b)));
    const adj = base.map((l, i) => l.filter((j) => !ws.has(wkey(i, j))));
    let K = 0, start = -1, end = -1;
    for (let i = 0; i < N; i++) if (cp[i] > K) K = cp[i];
    for (let i = 0; i < N; i++) { if (cp[i] === 1) start = i; if (cp[i] === K) end = i; }
    const out = { count: 0, sols: [], aborted: false, nodes: 0 };
    if (start < 0 || end < 0 || K < 2) return out;
    const vis = new Uint8Array(N);
    const path = new Int16Array(N);
    const stack = new Int16Array(N);
    let stamp = 0;
    const seenS = new Int32Array(N);

    function connected(cur, remaining) {
      // all unvisited cells reachable from cur through unvisited cells?
      stamp++;
      let sp = 0, got = 0;
      const a = adj[cur];
      for (let i = 0; i < a.length; i++) {
        const v = a[i];
        if (!vis[v] && seenS[v] !== stamp) { seenS[v] = stamp; stack[sp++] = v; got++; }
      }
      while (sp) {
        const u = stack[--sp];
        const au = adj[u];
        for (let i = 0; i < au.length; i++) {
          const v = au[i];
          if (!vis[v] && seenS[v] !== stamp) { seenS[v] = stamp; stack[sp++] = v; got++; }
        }
      }
      return got === remaining;
    }
    function degOk(prev, cur) {
      const a = adj[prev];
      for (let i = 0; i < a.length; i++) {
        const u = a[i];
        if (vis[u]) continue;
        let d = 0;
        const au = adj[u];
        for (let j = 0; j < au.length; j++) { const w = au[j]; if (!vis[w] || w === cur) d++; }
        if (d < (u === end ? 1 : 2)) return false;
      }
      return true;
    }
    // 8-ring around each cell (N, NE, E, SE, S, SW, W, NW) for a cheap local articulation test
    const RING = [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1]];
    const ring = new Int16Array(N * 8), ringOpen = new Uint8Array(N * 8);
    for (let i = 0; i < N; i++) {
      const r = (i / n) | 0, c = i % n;
      for (let k = 0; k < 8; k++) {
        const rr = r + RING[k][0], cc = c + RING[k][1];
        ring[i * 8 + k] = rr >= 0 && cc >= 0 && rr < n && cc < n ? rr * n + cc : -1;
      }
      for (let k = 0; k < 8; k++) {
        const a = ring[i * 8 + k], b = ring[i * 8 + ((k + 1) & 7)];
        ringOpen[i * 8 + k] = a >= 0 && b >= 0 && !ws.has(wkey(a, b)) ? 1 : 0;
      }
    }
    const rlab = new Int8Array(8);
    // Could visiting `prev` (now blocked) split the free cells? false = certainly not.
    function maySplit(prev, cur) {
      const o = prev * 8;
      for (let k = 0; k < 8; k++) { const x = ring[o + k]; rlab[k] = x >= 0 && (!vis[x] || x === cur) ? 0 : -1; }
      let lab = 0;
      for (let k = 0; k < 8; k++) {
        if (rlab[k] !== 0) continue;
        lab++;
        rlab[k] = lab;
        // walk forward and backward along the ring while connected
        for (let j = k; ; ) { const nj = (j + 1) & 7; if (rlab[nj] === 0 && ringOpen[o + j]) { rlab[nj] = lab; j = nj; } else break; }
        for (let j = k; ; ) { const pj = (j + 7) & 7; if (rlab[pj] === 0 && ringOpen[o + pj]) { rlab[pj] = lab; j = pj; } else break; }
      }
      let seenLab = 0;
      for (let k = 0; k < 8; k += 2) {
        const x = ring[o + k];
        if (rlab[k] > 0 && !ws.has(wkey(prev, x))) {
          if (seenLab && seenLab !== rlab[k]) return true;
          seenLab = rlab[k];
        }
      }
      return false;
    }
    function dfs(cur, depth, next) {
      if (++out.nodes > budget) { out.aborted = true; return; }
      if (depth === N) {
        out.count++;
        if (keep) out.sols.push(Array.from(path));
        return;
      }
      const a = adj[cur];
      // forced moves: a free neighbour whose only other exit is one cell must be entered now
      let forced = -1;
      for (let i = 0; i < a.length; i++) {
        const u = a[i];
        if (vis[u]) continue;
        let d = 1;
        const au = adj[u];
        for (let j = 0; j < au.length; j++) if (!vis[au[j]]) d++;
        if (u === end) { if (d === 1 && depth + 1 !== N) return; continue; }
        if (d < 2) return;
        if (d === 2) { if (forced >= 0) return; forced = u; }
      }
      for (let i = 0; i < a.length; i++) {
        const v = a[i];
        if (vis[v] || (forced >= 0 && v !== forced)) continue;
        const c = cp[v];
        if (c && c !== next) continue;
        if (v === end && depth + 1 !== N) continue;
        vis[v] = 1; path[depth] = v;
        if (depth + 1 === N || (degOk(cur, v) && (!maySplit(cur, v) || connected(v, N - depth - 1)))) dfs(v, depth + 1, c ? next + 1 : next);
        vis[v] = 0;
        if (out.count >= cap || out.aborted) return;
      }
    }
    vis[start] = 1; path[0] = start;
    dfs(start, 1, 2);
    return out;
  }

  function cpArray(N, checkpoints) {
    const cp = new Int16Array(N);
    for (const k in checkpoints) cp[+k] = checkpoints[k];
    return cp;
  }
  /** Number of solutions, capped at 2. */
  function solve(p) {
    return search(p.n, cpArray(p.n * p.n, p.checkpoints), p.walls || [], 2, false).count;
  }

  // checkpoint set (as sorted path indices) -> cp array
  function cpFrom(path, idxs, N) {
    const cp = new Int16Array(N);
    idxs.slice().sort((a, b) => a - b).forEach((pi, k) => (cp[path[pi]] = k + 1));
    return cp;
  }

  const SIZES = [null, [5, 6], [6, 7], [7, 8]];
  function targets(n, d) {
    // [min, max] number of checkpoints
    if (d === 1) return n <= 5 ? [8, 10] : [10, 12];
    if (d === 2) return n <= 6 ? [8, 10] : [8, 10];
    return n <= 7 ? [6, 8] : [7, 8];
  }
  const WALLS = [null, [0, 0], [0, 2], [2, 3]];
  const SEARCH_BUDGET = 250000, BUILD_BUDGET = 700000;

  function build(seed, d, attempt) {
    const r = P.rng(seed + '|' + d + (attempt ? '#' + attempt : ''));
    const n = P.pick(r, SIZES[d]);
    const N = n * n;
    const nb = neighbours(n);
    const path = randomPath(n, r, nb);
    const pos = new Int16Array(N);
    path.forEach((c, i) => (pos[c] = i));
    const pathEdge = (a, b) => Math.abs(pos[a] - pos[b]) === 1;

    // walls: random non-path edges
    const [wMin, wMax] = WALLS[d];
    const wallCap = d === 1 ? 0 : d === 2 ? 5 : n + 1;
    const walls = [];
    const wset = new Set();
    const cand = [];
    for (let i = 0; i < N; i++) for (const j of nb[i]) if (i < j && !pathEdge(i, j)) cand.push([i, j]);
    const nW = P.randInt(r, wMin, wMax);
    for (const e of P.shuffle(r, cand)) {
      if (walls.length >= nW) break;
      // keep walls apart a little so they read as distinct pieces
      const near = walls.some(([a, b]) => a === e[0] || a === e[1] || b === e[0] || b === e[1]);
      if (near) continue;
      walls.push(e); wset.add(wkey(e[0], e[1]));
    }

    // initial checkpoints: start, end + jittered spread
    const [tMin, tMax] = targets(n, d);
    const target = P.randInt(r, tMin, tMax);
    const init = Math.min(N, target + (d === 3 ? 1 : 3));
    const idx = new Set([0, N - 1]);
    const step = (N - 1) / (init - 1);
    for (let k = 1; k < init - 1; k++) {
      let pi = Math.round(k * step + (r() - 0.5) * step * 0.8);
      pi = Math.max(1, Math.min(N - 2, pi));
      idx.add(pi);
    }
    // make unique
    // node budgets keep the worst case fast; they are deterministic (node counts, not wall time)
    let spent = 0;
    const run = () => {
      const res = search(n, cpFrom(path, [...idx], N), walls, 2, true, SEARCH_BUDGET);
      spent += res.nodes;
      return res;
    };
    const unique = (res) => res.count === 1 && !res.aborted;
    let guard = 0;
    for (;;) {
      const res = run();
      if (unique(res)) break;
      if (++guard > N || spent > BUILD_BUDGET) return null;
      const alt = res.sols.find((s) => s.some((c, i) => c !== path[i]));
      if (!alt) {
        if (!res.aborted) return null;
        // search too hard to settle: add a number in the middle of the widest gap and try again
        const sorted = [...idx].sort((a, b) => a - b);
        let gi = 0;
        for (let i = 1; i < sorted.length; i++) if (sorted[i] - sorted[i - 1] > sorted[gi + 1] - sorted[gi]) gi = i - 1;
        const mid = (sorted[gi] + sorted[gi + 1]) >> 1;
        if (mid <= sorted[gi]) return null;
        idx.add(mid);
        continue;
      }
      const diffs = [];
      for (let i = 1; i < N; i++) if (alt[i] !== path[i]) diffs.push(i);
      const useWall = walls.length < wallCap - 3 && r() < 0.4;
      if (useWall) {
        // cut an edge of the alternative that is not on the true path
        const opts = [];
        for (let i = 1; i < N; i++) { const a = alt[i - 1], b = alt[i]; if (!pathEdge(a, b) && !wset.has(wkey(a, b))) opts.push([a, b]); }
        if (opts.length) { const e = P.pick(r, opts); walls.push(e); wset.add(wkey(e[0], e[1])); continue; }
      }
      // checkpoint on a cell whose segment differs in the alternative (guaranteed to cut it)
      const cpCells = [...idx].map((pi) => path[pi]);
      const apos = new Int16Array(N);
      alt.forEach((c, i) => (apos[c] = i));
      const bad = [];
      for (let pi = 1; pi < N - 1; pi++) {
        if (idx.has(pi)) continue;
        const x = path[pi];
        let sT = 0, sA = 0;
        for (const c of cpCells) { if (pos[c] <= pi) sT++; if (apos[c] <= apos[x]) sA++; }
        if (sT !== sA) bad.push(pi);
      }
      const pickFrom = bad.length ? bad : diffs.filter((i) => i < N - 1 && !idx.has(i));
      if (!pickFrom.length) return null;
      idx.add(P.pick(r, pickFrom));
    }
    // greedy removal down to the target count; on harder levels a wall may stand in for a number
    const cutAlt = (alt) => {
      const opts = [];
      for (let i = 1; i < N; i++) { const a = alt[i - 1], b = alt[i]; if (!pathEdge(a, b) && !wset.has(wkey(a, b))) opts.push([a, b]); }
      if (!opts.length) return null;
      const e = P.pick(r, opts);
      walls.push(e); wset.add(wkey(e[0], e[1]));
      return e;
    };
    for (const pi of P.shuffle(r, [...idx].filter((i) => i !== 0 && i !== N - 1))) {
      if (idx.size <= target) break;
      if (spent > BUILD_BUDGET) break;
      idx.delete(pi);
      let res = run();
      const added = [];
      while (!unique(res) && walls.length < wallCap && added.length < 3 && spent <= BUILD_BUDGET) {
        const alt = res.sols.find((s) => s.some((c, i) => c !== path[i]));
        const e = alt && cutAlt(alt);
        if (!e) break;
        added.push(e);
        res = run();
      }
      if (!unique(res)) {
        idx.add(pi);
        for (const e of added) { walls.splice(walls.indexOf(e), 1); wset.delete(wkey(e[0], e[1])); }
      }
    }
    const sorted = [...idx].sort((a, b) => a - b);
    const checkpoints = {};
    sorted.forEach((pi, k) => (checkpoints[path[pi]] = k + 1));
    walls.forEach((w) => w.sort((a, b) => a - b));
    walls.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return { n, checkpoints, walls, path, k: sorted.length };
  }

  function generate(seed, difficulty) {
    const d = Math.max(1, Math.min(3, difficulty | 0 || 2));
    for (let a = 0; a < 40; a++) {
      const p = build(String(seed), d, a);
      if (p) return p;
    }
    // Practically unreachable: a plain, fully numbered serpentine is always unique.
    const n = 5, path = [];
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) path.push(a * n + (a % 2 ? n - 1 - b : b));
    const checkpoints = {};
    path.forEach((c, i) => { if (i % 3 === 0 || i === n * n - 1) checkpoints[c] = Object.keys(checkpoints).length + 1; });
    return { n, checkpoints, walls: [], path, k: Object.keys(checkpoints).length };
  }

  /* =========================================================
     UI
     ========================================================= */
  const CSS = `
.pz-pad{--pd-g:#13a88a;--pd-a:light-dark(#53d8b6,#6ff0cf);--pd-b:light-dark(#0b7a66,#14a888);--pd-num:light-dark(#17191f,#07080b);--pd-ring:light-dark(rgba(0,0,0,0),rgba(255,255,255,.3));--pd-wall:light-dark(#20232b,#e9ecf4);--pd-alt:light-dark(#f7f6f1,#1d2029);
  display:flex;flex-direction:column;align-items:center;gap:12px;padding:4px 0 2px;user-select:none;-webkit-user-select:none}
.pz-pad .pd-board{position:relative;width:min(100%,540px,calc(100vh - 250px));min-width:min(100%,300px);aspect-ratio:1;touch-action:none;border-radius:16px;background:var(--card);
  box-shadow:0 0 0 2px var(--line),0 14px 34px -22px rgba(0,0,0,.45);outline:none;cursor:pointer;-webkit-tap-highlight-color:transparent;overflow:hidden}
.pz-pad .pd-board.kb:focus{box-shadow:0 0 0 2px var(--line),0 0 0 5px var(--sun)}
.pz-pad .pd-board.done{cursor:default}
.pz-pad .pd-board.done .pd-cur{display:none}
.pz-pad .pd-grid{position:absolute;inset:0;display:grid;grid-template-columns:repeat(var(--n),1fr);grid-template-rows:repeat(var(--n),1fr)}
.pz-pad .pd-c{background:var(--card);transition:background-color .18s ease}
.pz-pad .pd-c.alt{background:var(--pd-alt)}
.pz-pad .pd-c.on{background:color-mix(in srgb,var(--pd-g) 15%,var(--card))}
.pz-pad .pd-c.alt.on{background:color-mix(in srgb,var(--pd-g) 19%,var(--card))}
.pz-pad .pd-c.miss{background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--bad) 22%,var(--card)) 0 5px,var(--card) 5px 11px)}
.pz-pad .pd-c.flash{animation:pd-flash .7s ease-out}
.pz-pad svg.pd-svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}
.pz-pad .pd-gl{stroke:var(--line);stroke-width:.025}
.pz-pad .pd-seg{fill:none;stroke-width:.4;stroke-linecap:butt}
.pz-pad .pd-wall{stroke:var(--pd-wall);stroke-width:.12;stroke-linecap:round}
.pz-pad .pd-wall.bump{animation:pd-bump .35s ease}
.pz-pad .pd-head{fill:var(--pd-b)}
.pz-pad .pd-headdot{fill:#fff}
.pz-pad .pd-cur{fill:none;stroke:var(--sun);stroke-width:.07;opacity:0}
.pz-pad .pd-board.kb:focus .pd-cur{opacity:1}
.pz-pad .pd-board:focus-visible:not(.kb){outline:none}
.pz-pad .pd-n{transform-box:fill-box;transform-origin:center;transition:transform .2s ease}
.pz-pad .pd-n circle{fill:var(--pd-num);stroke:var(--pd-ring);stroke-width:.04;transition:fill .2s ease}
.pz-pad .pd-n text{fill:#fff;font:600 .36px Fredoka,Inter,system-ui,sans-serif;text-anchor:middle;dominant-baseline:central}
.pz-pad .pd-n.lit circle{fill:var(--pd-g);stroke:#fff;stroke-width:.055}
.pz-pad .pd-n.lit{transform:scale(1.06)}
.pz-pad .pd-n.shake{animation:pd-shake .4s ease}
.pz-pad .pd-halo{fill:none;stroke:var(--pd-g);stroke-width:.06;opacity:0;transform-box:fill-box;transform-origin:center}
.pz-pad .pd-halo.on{animation:pd-halo 1.6s ease-out infinite}
.pz-pad .pd-pulse{fill:none;stroke:#fff;stroke-width:.24;stroke-linecap:round;stroke-linejoin:round;opacity:0}
.pz-pad .pd-board.won .pd-pulse{animation:pd-run 1.1s ease-in-out forwards}
.pz-pad .pd-board.won .pd-n{animation:pd-pop .45s ease calc(var(--i) * 70ms + .2s) both}
.pz-pad .pd-board.won{animation:pd-glow 1.2s ease}
.pz-pad .pd-bar{width:min(100%,540px);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 12px;font-size:15px;color:var(--muted)}
.pz-pad .pd-bar b{color:var(--ink);font-variant-numeric:tabular-nums}
.pz-pad .pd-chip{display:inline-grid;place-items:center;min-width:26px;height:26px;padding:0 6px;border-radius:13px;background:var(--pd-num);color:#fff!important;font:600 15px/1 Fredoka,Inter,sans-serif;margin-left:4px;box-shadow:0 0 0 1.5px var(--pd-ring)}
.pz-pad .pd-chip.ok{background:var(--good)}
.pz-pad .pd-msg{flex-basis:100%;min-height:1.4em;text-align:center;font-weight:600;color:var(--ink);font-size:14px;transition:opacity .2s}
.pz-pad .pd-msg.bad{color:var(--bad)}
.pz-pad .pd-msg.good{color:var(--good)}
@keyframes pd-shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-9%)}40%{transform:translateX(8%)}60%{transform:translateX(-6%)}80%{transform:translateX(4%)}}
@keyframes pd-bump{0%,100%{stroke-width:.12}40%{stroke-width:.2;stroke:var(--bad)}}
@keyframes pd-halo{0%{opacity:.75;transform:scale(1)}100%{opacity:0;transform:scale(1.7)}}
@keyframes pd-flash{0%{background:color-mix(in srgb,var(--sun) 55%,var(--card))}}
@keyframes pd-run{0%{opacity:.95;stroke-dashoffset:14}85%{opacity:.95}100%{opacity:0;stroke-dashoffset:-104}}
@keyframes pd-pop{0%{transform:scale(1.06)}45%{transform:scale(1.35)}100%{transform:scale(1.06)}}
@keyframes pd-glow{0%{box-shadow:0 0 0 2px var(--line)}35%{box-shadow:0 0 0 4px var(--pd-g),0 0 40px -4px var(--pd-g)}100%{box-shadow:0 0 0 2px var(--line),0 14px 34px -22px rgba(0,0,0,.45)}}
`;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const KEYS = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };

  function mount(el, ctx) {
    if (!document.querySelector('style[data-game="' + ID + '"]')) {
      const st = document.createElement('style');
      st.dataset.game = ID;
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    const pz = generate(ctx.seed, ctx.difficulty);
    const n = pz.n, N = n * n;
    const sol = pz.path;
    const cp = cpArray(N, pz.checkpoints);
    const K = pz.k;
    const startCell = sol[0];
    const ws = new Set(pz.walls.map(([a, b]) => wkey(a, b)));
    const nb = neighbours(n);
    const adjacent = (a, b) => nb[a].includes(b);
    const open = (a, b) => adjacent(a, b) && !ws.has(wkey(a, b));
    const cellOf = {};
    for (const k in pz.checkpoints) cellOf[pz.checkpoints[k]] = +k;
    const reduced = P.reducedMotion();
    const uid = (Math.random() * 1e9) | 0;

    let path = [startCell];
    let onPath = new Int16Array(N).fill(-1);
    let done = !!ctx.done;
    let hist = [];
    let msgT = 0;
    const timers = [];

    /* ---------- DOM ---------- */
    el.innerHTML = '';
    const root = document.createElement('div');
    root.className = 'pz-pad';
    const board = document.createElement('div');
    board.className = 'pd-board';
    board.tabIndex = 0;
    board.setAttribute('role', 'application');
    board.setAttribute('aria-label', 'Pad: ' + n + ' bij ' + n + ' vakjes, ' + K + ' cijfers. Pijltjestoetsen verlengen of verkorten je lijn.');
    board.style.setProperty('--n', n);
    const grid = document.createElement('div');
    grid.className = 'pd-grid';
    const cells = [];
    for (let i = 0; i < N; i++) {
      const c = document.createElement('div');
      c.className = 'pd-c' + ((((i / n) | 0) + (i % n)) % 2 ? ' alt' : '');
      grid.appendChild(c);
      cells.push(c);
    }
    board.appendChild(grid);
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('class', 'pd-svg');
    svg.setAttribute('viewBox', '0 0 ' + n + ' ' + n);
    svg.setAttribute('aria-hidden', 'true');
    const cx = (i) => (i % n) + 0.5, cy = (i) => ((i / n) | 0) + 0.5;
    let gl = '';
    for (let k = 1; k < n; k++) gl += '<line class="pd-gl" x1="' + k + '" y1="0" x2="' + k + '" y2="' + n + '"/><line class="pd-gl" x1="0" y1="' + k + '" x2="' + n + '" y2="' + k + '"/>';
    let wl = '';
    for (const [a, b] of pz.walls) {
      const ra = (a / n) | 0, ca = a % n, rb = (b / n) | 0, cb = b % n;
      let x1, y1, x2, y2;
      if (ra === rb) { x1 = x2 = Math.max(ca, cb); y1 = ra; y2 = ra + 1; } else { y1 = y2 = Math.max(ra, rb); x1 = ca; x2 = ca + 1; }
      const inset = 0.0;
      if (x1 === x2) { y1 += inset; y2 -= inset; } else { x1 += inset; x2 -= inset; }
      wl += '<line class="pd-wall" data-w="' + wkey(a, b) + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>';
    }
    let nl = '';
    for (let k = 1; k <= K; k++) {
      const c = cellOf[k];
      nl += '<circle class="pd-halo" data-h="' + k + '" cx="' + cx(c) + '" cy="' + cy(c) + '" r=".31"/>' +
        '<g class="pd-n" data-k="' + k + '" style="--i:' + k + '"><circle cx="' + cx(c) + '" cy="' + cy(c) + '" r=".31"/><text x="' + cx(c) + '" y="' + (cy(c) + 0.015) + '">' + k + '</text></g>';
    }
    svg.innerHTML = '<g>' + gl + '</g><g class="pd-segs"></g><path class="pd-pulse" pathLength="100" stroke-dasharray="14 120"/><circle class="pd-head" r=".27"/><g>' + wl + '</g><g>' + nl + '</g><circle class="pd-headdot" r=".09"/><rect class="pd-cur" width=".86" height=".86" rx=".18"/>';
    board.appendChild(svg);
    const segG = svg.querySelector('.pd-segs');
    const head = svg.querySelector('.pd-head');
    const headDot = svg.querySelector('.pd-headdot');
    const curRect = svg.querySelector('.pd-cur');
    const pulse = svg.querySelector('.pd-pulse');
    const numEls = [], haloEls = [];
    for (let k = 1; k <= K; k++) { numEls[k] = svg.querySelector('[data-k="' + k + '"]'); haloEls[k] = svg.querySelector('[data-h="' + k + '"]'); }

    const bar = document.createElement('div');
    bar.className = 'pd-bar';
    bar.innerHTML = '<span class="pd-next">Volgende<b class="pd-chip">2</b></span><span><b class="pd-count">1</b> / ' + N + ' vakjes</span><span class="pd-msg" aria-live="polite"></span>';
    const chip = bar.querySelector('.pd-chip'), countEl = bar.querySelector('.pd-count'), msgEl = bar.querySelector('.pd-msg');
    root.appendChild(board);
    root.appendChild(bar);
    el.appendChild(root);

    /* ---------- state helpers ---------- */
    const end = () => path[path.length - 1];
    function nextNum() { let k = 1; for (const c of path) if (cp[c]) k = cp[c] + 1; return k; }
    function reindex() { onPath.fill(-1); path.forEach((c, i) => (onPath[c] = i)); }
    function say(text, kind = '', ms = 1800) {
      clearTimeout(msgT);
      msgEl.textContent = text;
      msgEl.className = 'pd-msg' + (kind ? ' ' + kind : '');
      if (ms) msgT = setTimeout(() => { msgEl.textContent = ''; msgEl.className = 'pd-msg'; render(); }, ms);
    }
    function shake(elm, cls = 'shake') {
      if (!elm || reduced) return;
      elm.classList.remove(cls);
      void elm.getBoundingClientRect();
      elm.classList.add(cls);
    }
    function pathD(list) { return list.map((c, i) => (i ? 'L' : 'M') + cx(c) + ' ' + cy(c)).join(''); }

    function render() {
      const L = path.length;
      // smooth colour along the length: per-segment gradients (butt caps) + joint discs of the exact vertex colour
      const mix = (i) => 'color-mix(in oklab,var(--pd-a) ' + (100 - (i / Math.max(1, N - 1)) * 100).toFixed(1) + '%,var(--pd-b))';
      let defs = '', segs = '', dots = '';
      for (let i = 1; i < L; i++) {
        const a = path[i - 1], b = path[i];
        defs += '<linearGradient id="pdg' + uid + '-' + i + '" gradientUnits="userSpaceOnUse" x1="' + cx(a) + '" y1="' + cy(a) + '" x2="' + cx(b) + '" y2="' + cy(b) + '"><stop offset="0" style="stop-color:' + mix(i - 1) + '"/><stop offset="1" style="stop-color:' + mix(i) + '"/></linearGradient>';
        segs += '<line class="pd-seg" x1="' + cx(a) + '" y1="' + cy(a) + '" x2="' + cx(b) + '" y2="' + cy(b) + '" stroke="url(#pdg' + uid + '-' + i + ')"/>';
        // disc at the segment's start vertex: round start cap (i = 1) or a seamless joint
        dots += '<circle cx="' + cx(a) + '" cy="' + cy(a) + '" r=".2" style="fill:' + mix(i - 1) + '"/>';
      }
      segs = '<defs>' + defs + '</defs>' + segs + dots;
      segG.innerHTML = segs;
      const e = end();
      head.setAttribute('cx', cx(e)); head.setAttribute('cy', cy(e));
      head.style.fill = L > 1 ? mix(L - 1) : '';
      head.style.opacity = L > 1 ? '1' : '0';
      headDot.setAttribute('cx', cx(e)); headDot.setAttribute('cy', cy(e));
      headDot.style.opacity = L > 1 && !cp[e] && !done ? '1' : '0';
      curRect.setAttribute('x', (e % n) + 0.07); curRect.setAttribute('y', ((e / n) | 0) + 0.07);
      const nx = nextNum();
      const atEnd = cp[e] === K;
      for (let i = 0; i < N; i++) {
        cells[i].classList.toggle('on', onPath[i] >= 0);
        cells[i].classList.toggle('miss', atEnd && !done && onPath[i] < 0);
      }
      for (let k = 1; k <= K; k++) {
        numEls[k].classList.toggle('lit', k < nx);
        haloEls[k].classList.toggle('on', k === nx && !done && !reduced);
      }
      chip.textContent = nx <= K ? nx : '✓';
      chip.classList.toggle('ok', nx > K);
      countEl.textContent = L;
      if (atEnd && L < N && !done && !msgEl.textContent) say('Je bent bij ' + K + ', maar nog niet elk vakje is gevuld.', 'bad', 0);
      if (!atEnd && msgEl.className === 'pd-msg bad' && /maar nog niet/.test(msgEl.textContent)) { msgEl.textContent = ''; msgEl.className = 'pd-msg'; }
    }

    function snapshot() { return path.slice(); }
    function pushHist(prev) {
      hist.push(prev);
      if (hist.length > 300) hist.shift();
    }
    function save() { ctx.save({ p: path.slice() }); }

    /* ---------- moves ---------- */
    // returns true when the path changed
    function tryExtend(c, feedback = true) {
      const e = end();
      if (onPath[c] >= 0 || !adjacent(e, c)) return false;
      if (cp[e] === K) { if (feedback) { shake(numEls[K]); say('Het pad eindigt bij ' + K + '.', 'bad'); } return false; }
      if (ws.has(wkey(e, c))) {
        if (feedback) { shake(svg.querySelector('[data-w="' + wkey(e, c) + '"]'), 'bump'); say('Daar zit een muurtje.', 'bad', 1200); }
        return false;
      }
      if (cp[c]) {
        const nx = nextNum();
        if (cp[c] !== nx) {
          if (feedback) { shake(numEls[cp[c]]); if (nx <= K) shake(numEls[nx]); say('Eerst ' + nx + ', dan pas ' + cp[c] + '.', 'bad'); }
          return false;
        }
      }
      path.push(c);
      onPath[c] = path.length - 1;
      return true;
    }
    function retract() {
      if (path.length <= 1) return false;
      onPath[path.pop()] = -1;
      return true;
    }
    function truncate(i) {
      if (i < 0 || i >= path.length - 1) return false;
      for (let j = i + 1; j < path.length; j++) onPath[path[j]] = -1;
      path.length = i + 1;
      return true;
    }
    function after(changed) {
      if (!changed) return;
      render();
      save();
      checkWin();
    }
    function checkWin() {
      if (done || path.length !== N || cp[end()] !== K) return;
      done = true;
      board.classList.add('done');
      clearTimeout(msgT);
      say('Opgelost! Mooi pad.', 'good', 0);
      render();
      if (!reduced) {
        pulse.setAttribute('d', pathD(path));
        board.classList.add('won');
        path.forEach((c, i) => timers.push(setTimeout(() => { cells[c].classList.remove('flash'); void cells[c].offsetWidth; cells[c].classList.add('flash'); }, 120 + i * (700 / N))));
      }
      ctx.finish();
    }

    /* ---------- pointer ---------- */
    let drag = null; // {last, before}
    function cellAt(e) {
      const r = board.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      if (x < 0 || y < 0 || x >= 1 || y >= 1) return -1;
      return Math.min(n - 1, (y * n) | 0) * n + Math.min(n - 1, (x * n) | 0);
    }
    function stepTo(c) {
      // one orthogonal cell of a drag
      if (path.length > 1 && c === path[path.length - 2]) return retract();
      if (onPath[c] < 0 && adjacent(end(), c)) return tryExtend(c);
      return false;
    }
    function onDown(e) {
      if (done || (e.pointerType === 'mouse' && e.button)) return;
      const c = cellAt(e);
      if (c < 0) return;
      e.preventDefault();
      board.classList.remove('kb');
      try { board.focus({ preventScroll: true }); } catch {}
      const before = snapshot();
      let ok = false;
      if (c === end()) ok = true;
      else if (onPath[c] >= 0) { truncate(onPath[c]); ok = true; }
      else if (adjacent(end(), c)) ok = tryExtend(c);
      else {
        shake(numEls[cp[end()]] || null);
        say(path.length > 1 ? 'Ga verder vanaf het eind van je lijn.' : 'Begin bij 1.', '', 1400);
      }
      if (!ok) return;
      drag = { last: c, before, id: e.pointerId };
      try { board.setPointerCapture(e.pointerId); } catch {}
      render();
    }
    function onMove(e) {
      if (!drag || e.pointerId !== drag.id || done) return;
      const t = cellAt(e);
      if (t < 0 || t === drag.last) return;
      let changed = false, guard = 0;
      // walk orthogonally from the last cell to the target so fast drags register every cell
      while (drag.last !== t && guard++ < 2 * n) {
        const lr = (drag.last / n) | 0, lc = drag.last % n, tr = (t / n) | 0, tc = t % n;
        const dr = tr - lr, dc = tc - lc;
        const nxt = Math.abs(dr) >= Math.abs(dc) ? (lr + Math.sign(dr)) * n + lc : lr * n + lc + Math.sign(dc);
        if (stepTo(nxt)) changed = true;
        drag.last = nxt;
      }
      if (changed) { render(); save(); checkWin(); }
    }
    function onUp(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      const before = drag.before;
      drag = null;
      if (before.join() !== path.join()) { pushHist(before); save(); }
    }

    /* ---------- keyboard ---------- */
    function onKey(e) {
      if (!board.isConnected || (P.isModalOpen && P.isModalOpen()) || e.ctrlKey || e.metaKey || e.altKey) return;
      const a = document.activeElement;
      // never steal keys from text fields; buttons/links (e.g. the hub's Hint button) don't use arrows
      if (a && a !== board && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
      if (a && a !== board && a.closest && a.closest('.modal, .sheet')) return;
      const dir = KEYS[e.key];
      if (dir === undefined && e.key !== 'Backspace') return;
      e.preventDefault();
      board.classList.add('kb');
      if (a !== board) try { board.focus({ preventScroll: true }); } catch {}
      if (done) return;
      const before = snapshot();
      let changed = false;
      if (e.key === 'Backspace') changed = retract();
      else {
        const ec = end(), r = (ec / n) | 0, c = ec % n;
        const rr = r + DIRS[dir][0], cc = c + DIRS[dir][1];
        if (rr < 0 || cc < 0 || rr >= n || cc >= n) return;
        const t = rr * n + cc;
        if (path.length > 1 && t === path[path.length - 2]) changed = retract();
        else if (onPath[t] >= 0) { say('Daar loopt je lijn al.', '', 1200); }
        else changed = tryExtend(t);
      }
      if (changed) { pushHist(before); after(true); }
    }

    /* ---------- restore ---------- */
    function load(list) {
      path = [startCell];
      reindex();
      if (!Array.isArray(list)) return;
      for (let i = 1; i < list.length; i++) {
        const c = list[i] | 0;
        if (c < 0 || c >= N || !tryExtend(c, false)) break;
      }
    }
    if (done) { path = sol.slice(); reindex(); board.classList.add('done'); }
    else load(ctx.saved && ctx.saved.p);
    reindex();
    render();
    if (done) say('Opgelost!', 'good', 0);

    board.addEventListener('pointerdown', onDown);
    board.addEventListener('pointermove', onMove);
    board.addEventListener('pointerup', onUp);
    board.addEventListener('pointercancel', onUp);
    board.addEventListener('lostpointercapture', onUp);
    board.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('keydown', onKey);

    return {
      destroy() {
        clearTimeout(msgT);
        timers.forEach(clearTimeout);
        document.removeEventListener('keydown', onKey);
      },
      reset() {
        if (done) return;
        if (path.length > 1) pushHist(snapshot());
        path = [startCell];
        reindex();
        clearTimeout(msgT); msgEl.textContent = ''; msgEl.className = 'pd-msg';
        render();
        save();
      },
      undo() {
        if (done || !hist.length) { if (!done) say('Niets om ongedaan te maken.', '', 1200); return; }
        path = hist.pop();
        reindex();
        render();
        save();
      },
      hint() {
        if (done) return false;
        let ok = 0;
        while (ok < path.length && path[ok] === sol[ok]) ok++;
        const before = snapshot();
        if (ok < path.length) {
          truncate(ok - 1);
          for (let j = ok; j < N; j++) cells[sol[j]].classList.remove('flash');
          say('Hier ging het mis: je lijn is teruggezet.', '', 2200);
        } else {
          if (path.length >= N) return false;
          const added = [];
          for (let j = path.length; j < N; j++) {
            path.push(sol[j]); onPath[sol[j]] = j; added.push(sol[j]);
            if (cp[sol[j]]) break;
          }
          if (!reduced) added.forEach((c, i) => timers.push(setTimeout(() => { cells[c].classList.remove('flash'); void cells[c].offsetWidth; cells[c].classList.add('flash'); }, i * 60)));
        }
        pushHist(before);
        render();
        save();
        checkWin();
        return true;
      },
    };
  }

  const ICON = '<svg viewBox="0 0 64 64">' +
    '<g fill="#fff" opacity=".35"><circle cx="14" cy="14" r="2.2"/><circle cx="32" cy="14" r="2.2"/><circle cx="50" cy="14" r="2.2"/><circle cx="14" cy="32" r="2.2"/><circle cx="32" cy="32" r="2.2"/><circle cx="50" cy="32" r="2.2"/><circle cx="14" cy="50" r="2.2"/><circle cx="32" cy="50" r="2.2"/><circle cx="50" cy="50" r="2.2"/></g>' +
    '<path d="M14 50V32h18v18h18V14H14" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M7 24h32" stroke="#0b4f43" stroke-width="3.6" stroke-linecap="round"/>' +
    '<circle cx="14" cy="50" r="8" fill="#0b4f43"/><text x="14" y="54" font-family="Fredoka,Inter,sans-serif" font-weight="700" font-size="12" fill="#fff" text-anchor="middle">1</text>' +
    '<circle cx="14" cy="14" r="8" fill="#0b4f43"/><text x="14" y="18" font-family="Fredoka,Inter,sans-serif" font-weight="700" font-size="12" fill="#fff" text-anchor="middle">3</text>' +
    '</svg>';

  P.register({
    id: ID,
    name: 'Pad',
    kind: 'daily',
    tagline: 'Eén lijn door elk vakje, langs de cijfers.',
    color: '#13a88a',
    icon: ICON,
    par: [45, 90, 160],
    howTo: '<p>Trek <b>één doorlopende lijn</b> die bij <b>1</b> begint, de cijfers <b>op volgorde</b> aandoet (1, 2, 3 …) en eindigt bij het <b>hoogste cijfer</b>.</p>' +
      '<ul><li>Je lijn gaat door <b>elk vakje precies één keer</b>.</li>' +
      '<li>Alleen horizontaal en verticaal. Over een dik <b>muurtje</b> kun je niet heen.</li>' +
      '<li><b>Muis of touch:</b> sleep vanaf het eind van je lijn (of vanaf 1). Sleep terug om in te korten, tik naast het eind om één stap te zetten, of tik op een vakje van je lijn om daar af te knippen.</li>' +
      '<li><b>Toetsenbord:</b> pijltjes verlengen je lijn, de andere kant op maakt hem korter. Backspace haalt de laatste stap weg.</li>' +
      '<li>Lukt het niet? <b>Hint</b> zet je lijn een stukje verder of terug naar waar het goed was.</li></ul>',
    mount,
    generate,
    solve,
  });
})();
