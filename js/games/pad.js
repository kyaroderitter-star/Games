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

    function degOk(prev, cur) {
      const a = adj[prev];
      for (let i = 0; i < a.length; i++) {
        const u = a[i];
        if (vis[u]) continue;
        let d = 0;
        const au = adj[u];
        for (let j = 0; j < au.length; j++) { const w = au[j]; if (!vis[w] || w === cur) d++; }
        if (d < (u === end ? 1 : 2)) return false;
        if (d === 2 && u !== end) {
          // u now has exactly two ways left, so both are its route neighbours. A free cell that is
          // demanded like that by three cells (two if it is the end) can never satisfy them all.
          for (let j = 0; j < au.length; j++) {
            const x = au[j];
            if (vis[x]) continue;
            let dem = 0;
            const ax = adj[x];
            for (let k = 0; k < ax.length; k++) {
              const y = ax[k];
              if (vis[y] || y === end) continue;
              let dy = 0;
              const ay = adj[y];
              for (let m = 0; m < ay.length; m++) { const w = ay[m]; if (!vis[w] || w === cur) dy++; }
              if (dy === 2) dem++;
            }
            if (dem > (x === end ? 1 : 2)) return false;
          }
        }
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
    // Articulation test (Tarjan) on H = free cells + head. The rest of the route is a Hamiltonian path
    // of H from the head to `end`, so: H must be connected, the head may not split it, and any part that
    // hangs off a single cell (a pocket the route can enter but never leave) must contain the end.
    const disc = new Int32Array(N), low = new Int32Array(N), itS = new Uint8Array(N), mark = new Int32Array(N);
    // flat adjacency (4 slots per cell) for the hot loops
    const AD = new Int16Array(N * 4), DG = new Uint8Array(N);
    for (let i = 0; i < N; i++) { DG[i] = adj[i].length; for (let k = 0; k < DG[i]; k++) AD[i * 4 + k] = adj[i][k]; }
    let mstamp = 0;
    function articOk(root, remaining) {
      mstamp++;
      let time = 1, sp = 1, kids = 0;
      stack[0] = root; itS[0] = 0; mark[root] = mstamp; disc[root] = low[root] = 1;
      while (sp) {
        const u = stack[sp - 1];
        const it = itS[sp - 1];
        if (it < DG[u]) {
          itS[sp - 1] = it + 1;
          const w = AD[u * 4 + it];
          if (vis[w] && w !== root) continue;
          if (mark[w] !== mstamp) {
            mark[w] = mstamp; disc[w] = low[w] = ++time;
            if (u === root) kids++;
            stack[sp] = w; itS[sp] = 0; sp++;
          } else if (disc[w] < low[u]) low[u] = disc[w];
        } else if (--sp) {
          const p = stack[sp - 1];
          if (low[u] < low[p]) low[p] = low[u];
          // u's subtree = everything discovered since u; it hangs off p alone -> it must hold the end
          if (p !== root && low[u] >= disc[p] && !(mark[end] === mstamp && disc[end] >= disc[u])) return false;
        }
      }
      return kids <= 1 && time - 1 === remaining;
    }
    // The way to the next number may not run through any other number (they would come out of order).
    const cellK = new Int16Array(K + 2).fill(-1);
    for (let i = 0; i < N; i++) if (cp[i]) cellK[cp[i]] = i;
    function nextReachable(root, next) {
      if (next > K) return true;
      const goal = cellK[next];
      stamp++;
      let sp = 1;
      stack[0] = root; seenS[root] = stamp;
      while (sp) {
        const u = stack[--sp], o = u * 4, du = DG[u];
        for (let i = 0; i < du; i++) {
          const w = AD[o + i];
          if (w === goal) return true;
          if (vis[w] || cp[w] || seenS[w] === stamp) continue;
          seenS[w] = stamp; stack[sp++] = w;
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
        const nx = c ? next + 1 : next;
        // the expensive global tests only run when the local picture says the free area may have changed shape
        if (depth + 1 === N || (degOk(cur, v) && (!maySplit(cur, v) || (articOk(v, N - depth - 1) && nextReachable(v, nx))))) dfs(v, depth + 1, nx);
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

  /* Per-difficulty knobs. cps: [min, max] numbers; walls: [min, max] random starting walls (only kept
     when they do real work); cap: max walls; wallP: chance to cut an alternative solution with a wall
     instead of a number; extra: numbers above target to start from; budgets are search-node counts
     (deterministic, so the worst case stays fast without using wall time). */
  const CFG = [null,
    { sizes: [5, 6], cps: (n) => (n <= 5 ? [8, 10] : [10, 12]), walls: [0, 0], cap: 0, wallP: 0, extra: 3, dense: 99, sb: 250000, bb: 700000, total: 700000, swap: 0 },
    { sizes: [6, 7], cps: () => [7, 9], walls: [1, 2], cap: 6, wallP: 0.4, extra: 3, dense: 99, sb: 250000, bb: 700000, total: 700000, swap: 2 },
    { sizes: [8], cps: () => [5, 6], walls: [3, 5], cap: 16, wallP: 0.7, extra: 2, dense: 5, sb: 100000, bb: 600000, total: 800000, swap: 3 },
    { sizes: [9, 10], cps: (n) => (n === 9 ? [5, 6] : [6, 7]), walls: [4, 6], cap: 24, wallP: 0.7, extra: 2, dense: 4, sb: 30000, bb: 420000, total: 650000, swap: 4, even: true },
  ];

  function build(seed, d, attempt, bb) {
    const C = CFG[d];
    const r = P.rng(seed + '|' + d + (attempt ? '#' + attempt : ''));
    const n = P.pick(P.rng(seed + '|' + d + '|n'), C.sizes); // size fixed by the seed, retries keep it
    const N = n * n;
    const nb = neighbours(n);
    const path = randomPath(n, r, nb);
    const pos = new Int16Array(N);
    path.forEach((c, i) => (pos[c] = i));
    const pathEdge = (a, b) => Math.abs(pos[a] - pos[b]) === 1;

    // walls: a few random non-path edges to start with (kept apart so they read as separate pieces)
    const walls = [];
    const wset = new Set();
    const addWall = (e) => { walls.push(e); wset.add(wkey(e[0], e[1])); };
    const dropWall = (e) => { walls.splice(walls.indexOf(e), 1); wset.delete(wkey(e[0], e[1])); };
    const cand = [];
    for (let i = 0; i < N; i++) for (const j of nb[i]) if (i < j && !pathEdge(i, j)) cand.push([i, j]);
    const nW = P.randInt(r, C.walls[0], C.walls[1]);
    for (const e of P.shuffle(r, cand)) {
      if (walls.length >= nW) break;
      const near = walls.some(([a, b]) => a === e[0] || a === e[1] || b === e[0] || b === e[1]);
      if (!near) addWall(e);
    }
    const startWalls = walls.slice();

    // initial checkpoints: start, end + jittered spread
    const [tMin, tMax] = C.cps(n);
    const target = P.randInt(r, tMin, tMax);
    const init = Math.min(N, Math.max(target + C.extra, Math.round(N / C.dense)));
    const idx = new Set([0, N - 1]);
    const step = (N - 1) / (init - 1);
    for (let k = 1; k < init - 1; k++) {
      let pi = Math.round(k * step + (r() - 0.5) * step * 0.8);
      pi = Math.max(1, Math.min(N - 2, pi));
      idx.add(pi);
    }
    let spent = 0;
    const FAIL = () => ({ fail: true, nodes: spent });
    const run = () => {
      const res = search(n, cpFrom(path, [...idx], N), walls, 2, true, C.sb);
      spent += res.nodes;
      return res;
    };
    const unique = (res) => res.count === 1 && !res.aborted;
    const altOf = (res) => res.sols.find((s) => s.some((c, i) => c !== path[i]));
    // a wall on an edge of the alternative that the true path does not use (always cuts it)
    const cutAlt = (alt) => {
      const opts = [];
      for (let i = 1; i < N; i++) { const a = alt[i - 1], b = alt[i]; if (!pathEdge(a, b) && !wset.has(wkey(a, b))) opts.push([a, b]); }
      if (!opts.length) return null;
      const e = P.pick(r, opts);
      addWall(e);
      return e;
    };

    // 1. make it unique: cut alternative solutions with walls or numbers
    let guard = 0;
    for (;;) {
      const res = run();
      if (unique(res)) break;
      if (++guard > N || spent > bb) return FAIL();
      const alt = altOf(res);
      if (!alt) {
        if (!res.aborted) return FAIL();
        // search too hard to settle: add a number in the middle of the widest gap and try again
        const sorted = [...idx].sort((a, b) => a - b);
        let gi = 0;
        for (let i = 1; i < sorted.length; i++) if (sorted[i] - sorted[i - 1] > sorted[gi + 1] - sorted[gi]) gi = i - 1;
        const mid = (sorted[gi] + sorted[gi + 1]) >> 1;
        if (mid <= sorted[gi]) return FAIL();
        idx.add(mid);
        continue;
      }
      if (walls.length < C.cap - 3 && r() < C.wallP && cutAlt(alt)) continue;
      // number on a cell whose segment differs in the alternative (guaranteed to cut it)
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
      if (!bad.length) return FAIL();
      idx.add(P.pick(r, bad));
    }

    // 2. greedy removal of numbers down to the target; a few walls may stand in for a number
    const tryRemove = (pi) => {
      idx.delete(pi);
      let res = run();
      const added = [];
      while (!unique(res) && walls.length < C.cap && added.length < C.swap && spent <= bb) {
        const alt = altOf(res);
        const e = alt && cutAlt(alt);
        if (!e) break;
        added.push(e);
        res = run();
      }
      if (unique(res)) return true;
      idx.add(pi);
      for (const e of added) dropWall(e);
      return false;
    };
    if (!C.even) {
      for (const pi of P.shuffle(r, [...idx].filter((i) => i !== 0 && i !== N - 1))) {
        if (idx.size <= target || spent > bb) break;
        tryRemove(pi);
      }
    } else {
      // big grids: try numbers in crowded stretches first (jittered), so no test faces one huge open gap
      const tried = new Set();
      while (idx.size > target && spent <= bb) {
        const sorted = [...idx].sort((a, b) => a - b);
        let bestPi = -1, bestS = Infinity;
        for (let i = 1; i < sorted.length - 1; i++) {
          const pi = sorted[i];
          if (tried.has(pi)) continue;
          const sc = (sorted[i + 1] - sorted[i - 1]) * (0.5 + r());
          if (sc < bestS) { bestS = sc; bestPi = pi; }
        }
        if (bestPi < 0) break;
        tried.add(bestPi);
        tryRemove(bestPi);
      }
    }
    // 3. walls must do real work: walls added to cut an alternative did so when they were placed;
    //    the random starting walls are dropped again if the puzzle stays unique without them
    if (startWalls.length) {
      for (const e of startWalls) {
        if (spent > bb + C.sb) break;
        dropWall(e);
        if (!unique(run())) addWall(e);
      }
    }
    const sorted = [...idx].sort((a, b) => a - b);
    const checkpoints = {};
    sorted.forEach((pi, k) => (checkpoints[path[pi]] = k + 1));
    walls.forEach((w) => w.sort((a, b) => a - b));
    walls.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return { n, checkpoints, walls, path, k: sorted.length, nodes: spent, good: sorted.length <= tMax + 1 };
  }

  function generate(seed, difficulty) {
    const d = Math.max(1, Math.min(4, difficulty | 0 || 2));
    const C = CFG[d];
    // A layout that kept too many numbers (its uniqueness was too costly to prove with fewer) is only
    // used when the node budget for retries is spent. Budgets count search nodes: deterministic.
    let best = null, spent = 0;
    for (let a = 0; a < 40; a++) {
      const p = build(String(seed), d, a, best ? Math.min(C.bb, C.total - spent) : C.bb);
      spent += p.nodes;
      if (!p.fail) {
        if (!best || p.k < best.k) best = p;
        if (p.good) break;
      }
      if (best && spent >= C.total) break;
    }
    if (best) { delete best.nodes; delete best.good; return best; }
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
.pz-pad .pd-seg{fill:none;stroke-width:.42;stroke-linecap:butt}
.pz-pad .pd-sh{fill:none;stroke:rgba(0,0,0,.13);stroke-width:.46;stroke-linecap:round;stroke-linejoin:round;transform:translate(0,.05px)}
.pz-pad .pd-wall{stroke:var(--pd-wall);stroke-width:.12;stroke-linecap:round}
.pz-pad .pd-wall.bump{animation:pd-bump .35s ease}
.pz-pad .pd-head{fill:var(--pd-b);stroke:var(--card);stroke-width:.05}
.pz-pad .pd-headdot{fill:#fff}
.pz-pad .pd-hring{fill:none;stroke:var(--pd-b);stroke-width:.055;opacity:0;transform-box:fill-box;transform-origin:center}
.pz-pad .pd-hring.on{animation:pd-hring 1.3s ease-out infinite}
.pz-pad .pd-hring.still{opacity:.55}
.pz-pad .pd-board.won .pd-segs{animation:pd-segwin 1.1s ease}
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
@keyframes pd-hring{0%{opacity:.75;transform:scale(.85)}100%{opacity:0;transform:scale(1.55)}}
@keyframes pd-segwin{0%,100%{filter:none}40%{filter:brightness(1.18) saturate(1.25)}}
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
    svg.innerHTML = '<g>' + gl + '</g><g class="pd-segs"></g><path class="pd-pulse" pathLength="100" stroke-dasharray="14 120"/><circle class="pd-head" r=".29"/><g>' + wl + '</g><g>' + nl + '</g><circle class="pd-hring" r=".36"/><circle class="pd-headdot" r=".1"/><rect class="pd-cur" width=".86" height=".86" rx=".18"/>';
    board.appendChild(svg);
    const segG = svg.querySelector('.pd-segs');
    const head = svg.querySelector('.pd-head');
    const headDot = svg.querySelector('.pd-headdot');
    const hring = svg.querySelector('.pd-hring');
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
        dots += '<circle cx="' + cx(a) + '" cy="' + cy(a) + '" r=".21" style="fill:' + mix(i - 1) + '"/>';
      }
      segs = '<defs>' + defs + '</defs>' + (L > 1 ? '<path class="pd-sh" d="' + pathD(path) + '"/>' : '') + segs + dots;
      segG.innerHTML = segs;
      const e = end();
      head.setAttribute('cx', cx(e)); head.setAttribute('cy', cy(e));
      head.style.fill = L > 1 ? mix(L - 1) : '';
      head.style.opacity = L > 1 ? '1' : '0';
      headDot.setAttribute('cx', cx(e)); headDot.setAttribute('cy', cy(e));
      headDot.style.opacity = L > 1 && !cp[e] && !done ? '1' : '0';
      hring.setAttribute('cx', cx(e)); hring.setAttribute('cy', cy(e));
      hring.classList.toggle('on', !done && !reduced);
      hring.classList.toggle('still', !done && reduced);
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
    let drag = null; // {before, id, x, y (pointer in cell units), bad (cell that last gave feedback)}
    function ptOf(e) {
      const r = board.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * n, ((e.clientY - r.top) / r.height) * n];
    }
    function cellOfPt(x, y) { return x < 0 || y < 0 || x >= n || y >= n ? -1 : Math.min(n - 1, y | 0) * n + Math.min(n - 1, x | 0); }
    // cells strictly after the end up to c when c is in the end's row/column, if every step is legal
    function lineTo(c) {
      let e = end(), nx = nextNum();
      const er = (e / n) | 0, ec = e % n, tr = (c / n) | 0, tc = c % n;
      if (er !== tr && ec !== tc) return null;
      const step = er === tr ? Math.sign(tc - ec) : n * Math.sign(tr - er);
      const out = [];
      for (let x = e + step; ; x += step) {
        if (onPath[x] >= 0 || !open(e, x) || cp[e] === K) return null;
        if (cp[x]) { if (cp[x] !== nx) return null; nx++; }
        out.push(x);
        e = x;
        if (x === c) return out;
      }
    }
    function legalStep(from, c, nx) {
      return onPath[c] < 0 && open(from, c) && cp[from] !== K && (!cp[c] || cp[c] === nx);
    }
    // One pointer sample of a drag, at (x, y) in cell units. Returns true when the path changed.
    function dragSample(x, y) {
      const c = cellOfPt(x, y);
      const e = end();
      if (c < 0 || c === e) return false;
      const L = path.length;
      const fx = x - Math.floor(x), fy = y - Math.floor(y);
      const inner = (m) => fx > m && fx < 1 - m && fy > m && fy < 1 - m;
      // a step to a neighbour counts once the pointer is a little past the shared edge (no corner jitter)
      if (adjacent(e, c)) {
        const depth = Math.abs(c - e) === 1 ? Math.abs(x - Math.max(c % n, e % n)) : Math.abs(y - Math.max((c / n) | 0, (e / n) | 0));
        if (depth < 0.1) return false;
      }
      if (L > 1 && c === path[L - 2]) return retract(); // dragging back
      if (onPath[c] >= 0) return inner(0.22) ? truncate(onPath[c]) : false; // back onto an earlier part: cut there
      if (adjacent(e, c)) {
        if (tryExtend(c, drag.bad !== c)) { drag.bad = -1; return true; }
        drag.bad = c;
        return false;
      }
      if (!inner(0.12)) return false;
      const er = (e / n) | 0, ec = e % n, cr = (c / n) | 0, cc = c % n;
      if (Math.abs(er - cr) === 1 && Math.abs(ec - cc) === 1) {
        // cut a corner: take the in-between cell that makes both steps legal (prefer the one passed nearest)
        const nx = nextNum();
        const opts = [er * n + cc, cr * n + ec].filter((m) => legalStep(e, m, nx) && legalStep(m, c, cp[m] ? nx + 1 : nx));
        if (!opts.length) return false;
        let m = opts[0];
        if (opts.length > 1) {
          const d = (k) => Math.hypot(drag.x - ((k % n) + 0.5), drag.y - (((k / n) | 0) + 0.5));
          if (d(opts[1]) < d(m)) m = opts[1];
        }
        return tryExtend(m, false) && (tryExtend(c, false) || true);
      }
      const line = lineTo(c); // skipped straight over a few cells: fill them in
      if (!line) return false;
      for (const x2 of line) tryExtend(x2, false);
      return true;
    }
    function onDown(e) {
      if (done || (e.pointerType === 'mouse' && e.button)) return;
      const [x, y] = ptOf(e);
      const c = cellOfPt(x, y);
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
        const line = lineTo(c);
        if (line) { for (const x2 of line) tryExtend(x2, false); ok = true; }
        else {
          shake(numEls[cp[end()]] || null);
          say(path.length > 1 ? 'Ga verder vanaf het eind van je lijn.' : 'Begin bij 1.', '', 1400);
        }
      }
      if (!ok) return;
      drag = { before, id: e.pointerId, x, y, bad: -1 };
      try { board.setPointerCapture(e.pointerId); } catch {}
      after(before.join() !== path.join());
    }
    function onMove(e) {
      if (!drag || e.pointerId !== drag.id || done) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      let changed = false;
      for (const ev of evs.length ? evs : [e]) {
        const [x, y] = ptOf(ev);
        // walk the pointer's track in small steps so fast moves still pass through every cell
        const steps = Math.max(1, Math.ceil(Math.hypot(x - drag.x, y - drag.y) / 0.2));
        const x0 = drag.x, y0 = drag.y;
        for (let s = 1; s <= steps; s++) {
          const sx = x0 + ((x - x0) * s) / steps, sy = y0 + ((y - y0) * s) / steps;
          if (dragSample(sx, sy)) changed = true;
          drag.x = sx; drag.y = sy;
          if (path.length === N) break;
        }
        if (path.length === N) break;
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
          // up to the next number; on big boards with few numbers at most a short stretch
          const most = N >= 64 ? Math.round(N / 10) : N;
          for (let j = path.length; j < N && added.length < most; j++) {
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
    par: [45, 90, 180, 300],
    expert: true,
    howTo: '<p>Trek <b>één doorlopende lijn</b> die bij <b>1</b> begint, de cijfers <b>op volgorde</b> aandoet (1, 2, 3 …) en eindigt bij het <b>hoogste cijfer</b>.</p>' +
      '<ul><li>Je lijn gaat door <b>elk vakje precies één keer</b>.</li>' +
      '<li>Alleen horizontaal en verticaal. Over een dik <b>muurtje</b> kun je niet heen.</li>' +
      '<li><b>Muis of touch:</b> sleep vanaf het eind van je lijn (of vanaf 1). Snel slepen mag: overgeslagen vakjes op een rechte lijn worden ingevuld. Sleep terug om in te korten, tik op een vakje in het verlengde van het eind om de lijn erheen te trekken, of tik op een vakje van je lijn om daar af te knippen.</li>' +
      '<li><b>Toetsenbord:</b> pijltjes verlengen je lijn, de andere kant op maakt hem korter. Backspace haalt de laatste stap weg.</li>' +
      '<li>Op zondag is Pad een <b>Expert</b>-puzzel: groter, weinig cijfers en veel muurtjes.</li>' +
      '<li>Lukt het niet? <b>Hint</b> zet je lijn een stukje verder of terug naar waar het goed was.</li></ul>',
    mount,
    generate,
    solve,
  });
})();
