/* Pauze — Draadjes: plug every patch cable into its matching socket and fill the whole panel. */
(() => {
  const P = window.Pauze;
  const ID = 'draadjes';

  /* =========================================================
     Generator + solver (pure, deterministic)
     ========================================================= */
  const SIZES = {
    1: { n: [5, 6], k: { 5: [4, 5], 6: [4, 5] } },
    2: { n: [7, 8], k: { 7: [6, 7], 8: [7, 8] } },
    3: { n: [9, 10], k: { 9: [8, 10], 10: [9, 11] } },
  };

  function neighbours(W, H) {
    const nb = [];
    for (let i = 0; i < W * H; i++) {
      const x = i % W, y = (i / W) | 0, l = [];
      if (y > 0) l.push(i - W);
      if (x < W - 1) l.push(i + 1);
      if (y < H - 1) l.push(i + W);
      if (x > 0) l.push(i - 1);
      nb.push(l);
    }
    return nb;
  }

  /** Random cover of the grid by induced (never self-touching) paths of length >= 3. */
  const OPT = { wild: 0.5, noise: 3 };
  function randomCover(r, W, H, k, kmax = k) {
    const N = W * H;
    const nb = neighbours(W, H);
    const own = new Int16Array(N).fill(-1);
    const paths = [];
    const freeDeg = (i) => { let d = 0; for (const m of nb[i]) if (own[m] < 0) d++; return d; };
    const okAdd = (n, end, id) => { for (const m of nb[n]) if (m !== end && own[m] === id) return false; return true; };
    const avg = N / k;
    const lo = Math.max(3, Math.round(avg * 0.45)), hi = Math.max(lo + 1, Math.round(avg * 0.95));

    /* 1. grow paths, Warnsdorff-style (tight cells first) with noise */
    for (;;) {
      let best = [], bd = 9;
      for (let i = 0; i < N; i++) if (own[i] < 0) {
        const d = freeDeg(i);
        if (d < bd) { bd = d; best = [i]; } else if (d === bd) best.push(i);
      }
      if (!best.length) break;
      const id = paths.length;
      let s = best[(r() * best.length) | 0];
      if (bd > 1 && r() < OPT.wild) {
        const free = [];
        for (let i = 0; i < N; i++) if (own[i] < 0) free.push(i);
        s = free[(r() * free.length) | 0];
      }
      let path = [s];
      own[s] = id;
      const L = lo + ((r() * (hi - lo + 1)) | 0);
      let flips = 0;
      while (path.length < L) {
        const end = path[path.length - 1];
        let pickN = -1, ps = 1e9;
        for (const n of nb[end]) {
          if (own[n] >= 0 || !okAdd(n, end, id)) continue;
          const sc = freeDeg(n) + r() * OPT.noise;
          if (sc < ps) { ps = sc; pickN = n; }
        }
        if (pickN < 0) {
          if (flips++ < 1) { path.reverse(); continue; }
          break;
        }
        own[pickN] = id;
        path.push(pickN);
      }
      paths.push(path);
    }

    const pathsOf = () => paths.filter(Boolean);
    const relabel = (id) => { for (const c of paths[id]) own[c] = id; };
    const canJoin = (A, B, a, b) => {
      // A ends at a, B starts at b (a-b adjacent): merged path must stay induced
      const idB = own[B[0]];
      for (const c of A) for (const m of nb[c]) if (own[m] === idB && !(c === a && m === b)) return false;
      return true;
    };
    const tryMerge = (ia, ib) => {
      let A = paths[ia], B = paths[ib];
      const opts = [];
      for (const ra of [false, true]) for (const rb of [false, true]) {
        const a = ra ? A[0] : A[A.length - 1];
        const b = rb ? B[B.length - 1] : B[0];
        if (nb[a].includes(b)) opts.push([ra, rb]);
      }
      for (const [ra, rb] of P.shuffle(r, opts)) {
        const AA = ra ? A.slice().reverse() : A, BB = rb ? B.slice().reverse() : B;
        if (canJoin(AA, BB, AA[AA.length - 1], BB[0])) {
          paths[ia] = AA.concat(BB);
          paths[ib] = null;
          relabel(ia);
          return true;
        }
      }
      return false;
    };
    const endAdj = (ia) => {
      const A = paths[ia], s = new Set();
      for (const e of [A[0], A[A.length - 1]]) for (const m of nb[e]) {
        const j = own[m];
        if (j !== ia && j >= 0) { const B = paths[j]; if (m === B[0] || m === B[B.length - 1]) s.add(j); }
      }
      return [...s].sort((x, y) => x - y);
    };

    /* 2. absorb short paths (length 1-2): attach them to a neighbour path, splitting it if needed */
    const mark = new Int32Array(N);
    let mk = 0;
    const induced = (A, B) => {
      // A and B are induced paths; is A+B induced?
      mk++;
      for (const c of B) mark[c] = mk;
      const a = A[A.length - 1], b = B[0];
      for (const c of A) for (const m of nb[c]) if (mark[m] === mk && !(c === a && m === b)) return false;
      return true;
    };
    for (let guard = 0; guard < 300; guard++) {
      let i = -1;
      paths.forEach((p, j) => { if (p && p.length < 3 && (i < 0 || p.length < paths[i].length)) i = j; });
      if (i < 0) break;
      const opts = [];
      for (const S of [paths[i], paths[i].slice().reverse()]) {
        const e = S[S.length - 1];
        for (const m of nb[e]) {
          const j = own[m];
          if (j === i || j < 0) continue;
          const Q = paths[j], at = Q.indexOf(m);
          for (const [part, left] of [[Q.slice(at), Q.slice(0, at)], [Q.slice(0, at + 1).reverse(), Q.slice(at + 1)]]) {
            if (!induced(S, part)) continue;
            const bad = left.length && left.length < 3 ? 1 : 0;
            opts.push({ j, p: S.concat(part), left, bad });
          }
        }
      }
      if (!opts.length) return null;
      const minBad = Math.min(...opts.map((o) => o.bad));
      const good = opts.filter((o) => o.bad === minBad);
      const o = good[(r() * good.length) | 0];
      paths[i] = o.p;
      paths[o.j] = o.left.length ? o.left : null;
      relabel(i);
      if (o.left.length) relabel(o.j);
    }
    if (pathsOf().some((p) => p.length < 3)) return null;

    /* 3. merge neighbouring paths until we reach k */
    for (let guard = 0; guard < 400 && pathsOf().length > k; guard++) {
      const live = [];
      paths.forEach((p, i) => { if (p) live.push(i); });
      // prefer merging short paths
      const key = {};
      for (const i of live) key[i] = paths[i].length + r() * 6;
      live.sort((a, b) => key[a] - key[b] || a - b);
      let done = false;
      for (const cap of [avg * 2.2, N]) {
        for (const i of live) {
          for (const j of P.shuffle(r, endAdj(i))) {
            if (paths[i].length + paths[j].length > cap) continue;
            if (tryMerge(i, j)) { done = true; break; }
          }
          if (done) break;
        }
        if (done) break;
      }
      if (!done) break;
    }
    if (pathsOf().length > kmax) return null;
    /* 4. too few? split the longest */
    for (let guard = 0; guard < 20 && pathsOf().length < k; guard++) {
      let li = -1;
      paths.forEach((p, i) => { if (p && (li < 0 || p.length > paths[li].length)) li = i; });
      const p = paths[li];
      if (p.length < 7) return null;
      const cut = 3 + ((r() * (p.length - 5)) | 0);
      paths[li] = p.slice(0, cut);
      paths.push(p.slice(cut));
      relabel(paths.length - 1);
    }
    const out = pathsOf();
    if (out.length < k || out.length > kmax) return null;
    return out;
  }

  /**
   * Count solutions (capped) of a puzzle {w,h,pairs:[[a,b],...]}.
   * Edge-based search: every socket has degree 1, every other cell degree 2, colours flow along
   * edges, no loops. Propagation: degree rules, colour domains, loop prevention, and per-colour
   * reachability (which also catches dead ends and cut-off regions).
   */
  const pc = (v) => { v = v - ((v >> 1) & 0x5555); v = (v & 0x3333) + ((v >> 2) & 0x3333); v = (v + (v >> 4)) & 0x0f0f; return (v + (v >> 8)) & 0x1f; };

  function countSolutions(pz, cap = 2, keep = false, maxNodes = Infinity) {
    const W = pz.w, H = pz.h, N = W * H, K = pz.pairs.length;
    const ea = [], eb = [], ce = Array.from({ length: N }, () => []);
    for (let i = 0; i < N; i++) {
      const x = i % W, y = (i / W) | 0;
      if (x < W - 1) { ce[i].push(ea.length); ce[i + 1].push(ea.length); ea.push(i); eb.push(i + 1); }
      if (y < H - 1) { ce[i].push(ea.length); ce[i + W].push(ea.length); ea.push(i); eb.push(i + W); }
    }
    const E = ea.length;
    const es = new Uint8Array(E), on = new Uint8Array(N), unk = new Uint8Array(N), need = new Uint8Array(N).fill(2);
    const dom = new Uint16Array(N).fill((1 << K) - 1), other = new Int32Array(N);
    for (let i = 0; i < N; i++) { unk[i] = ce[i].length; other[i] = i; }
    pz.pairs.forEach(([a, b], c) => { need[a] = need[b] = 1; dom[a] = dom[b] = 1 << c; });
    const trail = [];
    let q = [];
    let count = 0, nodes = 0, aborted = false;
    const sols = [];

    const setDom = (i, d) => {
      if (dom[i] === d) return true;
      if (!d) return false;
      trail.push(1, i, dom[i]);
      dom[i] = d;
      q.push(i);
      return true;
    };
    const setOther = (i, v) => { trail.push(2, i, other[i]); other[i] = v; };
    const setEdge = (e, v) => {
      if (es[e]) return es[e] === v;
      const a = ea[e], b = eb[e];
      if (v === 1) {
        if (on[a] >= need[a] || on[b] >= need[b] || other[a] === b) return false;
        const d = dom[a] & dom[b];
        if (!d) return false;
        trail.push(0, e, 0);
        es[e] = 1; on[a]++; on[b]++; unk[a]--; unk[b]--;
        const oa = other[a], ob = other[b];
        setOther(oa, ob); setOther(ob, oa);
        if (!setDom(a, d) || !setDom(b, d)) return false;
        q.push(a, b, oa, ob);
      } else {
        trail.push(0, e, 0);
        es[e] = 2; unk[a]--; unk[b]--;
        q.push(a, b);
      }
      return true;
    };
    const undo = (mark) => {
      while (trail.length > mark) {
        const old = trail.pop(), i = trail.pop(), kind = trail.pop();
        if (kind === 0) {
          const a = ea[i], b = eb[i];
          if (es[i] === 1) { on[a]--; on[b]--; }
          unk[a]++; unk[b]++;
          es[i] = 0;
        } else if (kind === 1) dom[i] = old;
        else other[i] = old;
      }
    };
    const local = () => {
      while (q.length) {
        const i = q.pop();
        if (on[i] + unk[i] < need[i] || on[i] > need[i]) return false;
        for (const e of ce[i]) if (es[e] === 1) {
          const j = ea[e] === i ? eb[e] : ea[e];
          if (dom[j] !== dom[i]) { const d = dom[i] & dom[j]; if (!setDom(i, d) || !setDom(j, d)) return false; }
        }
        if (!unk[i]) continue;
        if (on[i] === need[i]) { for (const e of ce[i]) if (!es[e] && !setEdge(e, 2)) return false; continue; }
        if (on[i] + unk[i] === need[i]) { for (const e of ce[i]) if (!es[e] && !setEdge(e, 1)) return false; continue; }
        for (const e of ce[i]) if (!es[e]) {
          const j = ea[e] === i ? eb[e] : ea[e];
          if (!(dom[i] & dom[j]) || (on[i] && other[i] === j)) { if (!setEdge(e, 2)) return false; }
        }
      }
      return true;
    };
    const seen = new Int32Array(N);
    let stamp = 0;
    const bfs = [];
    const global = () => {
      for (let c = 0; c < K; c++) {
        const bit = 1 << c, [sa, sb] = pz.pairs[c];
        stamp++;
        bfs.length = 0;
        bfs.push(sa); seen[sa] = stamp;
        for (let h = 0; h < bfs.length; h++) {
          const i = bfs[h];
          for (const e of ce[i]) if (es[e] !== 2) {
            const j = ea[e] === i ? eb[e] : ea[e];
            if (seen[j] !== stamp && (dom[j] & bit)) { seen[j] = stamp; bfs.push(j); }
          }
        }
        if (seen[sb] !== stamp) return false;
        for (let i = 0; i < N; i++) if ((dom[i] & bit) && seen[i] !== stamp && !setDom(i, dom[i] & ~bit)) return false;
      }
      return true;
    };
    const propagate = () => {
      for (;;) {
        if (!local()) return false;
        const before = trail.length;
        if (!global()) return false;
        if (trail.length === before) return true;
      }
    };
    const solve = () => {
      if (++nodes > maxNodes) { aborted = true; count = cap; return; }
      if (!propagate()) { q = []; return; }
      let bi = -1, bo = 1e9;
      for (let i = 0; i < N; i++) if (on[i] < need[i]) {
        const rem = need[i] - on[i];
        const o = (rem === 1 ? unk[i] : (unk[i] * (unk[i] - 1)) / 2) * 16 + pc(dom[i]);
        if (o < bo) { bo = o; bi = i; if (o <= 17) break; }
      }
      if (bi < 0) {
        count++;
        if (keep) sols.push(extract());
        return;
      }
      let be = -1;
      for (const e of ce[bi]) if (!es[e]) { be = e; break; }
      const mark = trail.length;
      if (setEdge(be, 1)) solve();
      q = [];
      undo(mark);
      if (count >= cap) return;
      if (setEdge(be, 2)) solve();
      q = [];
      undo(mark);
    };
    const extract = () => pz.pairs.map(([a, b]) => {
      const p = [a];
      let prev = -1, cur = a;
      while (cur !== b) {
        let nx = -1;
        for (const e of ce[cur]) if (es[e] === 1) { const j = ea[e] === cur ? eb[e] : ea[e]; if (j !== prev) { nx = j; break; } }
        if (nx < 0) break;
        prev = cur; cur = nx; p.push(cur);
      }
      return p;
    });
    for (let i = 0; i < N; i++) q.push(i);
    solve();
    return { count: aborted ? -1 : count, nodes, sols, aborted };
  }

  const runInfo = (p) => {
    let best = 2, run = 2, bends = 0;
    for (let i = 2; i < p.length; i++) {
      if (p[i] - p[i - 1] === p[i - 1] - p[i - 2]) run++;
      else { run = 2; bends++; }
      if (run > best) best = run;
    }
    return { best, bends };
  };
  /** Higher = more interesting: needs look-ahead, winding cables, few long straight runs. */
  function quality(cover, n, nodes) {
    let bends = 0, longRuns = 0;
    for (const p of cover) { const ri = runInfo(p); bends += ri.bends; if (ri.best >= n - 1) longRuns++; }
    return Math.log2(nodes + 1) + (bends / (n * n)) * 10 - longRuns * 1.2;
  }

  function generate(seed, difficulty) {
    const d = Math.max(1, Math.min(3, difficulty | 0 || 1));
    const spec = SIZES[d];
    const r = P.rng('draadjes|' + seed + '|' + d);
    const n = spec.n[(r() * 2) | 0];
    const [kl, kh] = spec.k[n];
    const want = d === 1 ? 2 : 3;
    let best = null, found = 0;
    for (let attempt = 0; attempt < 3000 && found < want; attempt++) {
      const k = kl + ((r() * (kh - kl + 1)) | 0);
      const cover = randomCover(r, n, n, k, kh);
      if (!cover) continue;
      const pz = { w: n, h: n, pairs: cover.map((p) => [p[0], p[p.length - 1]]) };
      const res = countSolutions(pz, 2, false, 5000);
      if (res.count !== 1) continue;
      found++;
      const q = quality(cover, n, res.nodes);
      if (!best || q > best.q) best = { q, cover, pairs: pz.pairs, attempts: attempt + 1, nodes: res.nodes };
    }
    if (!best) return null;
    // colour order: shuffle which palette colour each cable gets (first k colours are the most distinct)
    const order = P.shuffle(r, best.cover.map((_, i) => i));
    return { w: n, h: n, pairs: order.map((i) => best.pairs[i]), sol: order.map((i) => best.cover[i]), attempts: best.attempts, nodes: best.nodes };
  }

  function solve(pz) { return Math.min(2, countSolutions(pz, 2).count); }

  /* =========================================================
     UI
     ========================================================= */
  // 12 cable colours, most distinct first. ink = letter colour on the colour, d = casing (darker)
  const COLORS = [
    { c: '#e8423f', d: '#9e1f1c', ink: '#fff' },
    { c: '#2f74ea', d: '#1a46a3', ink: '#fff' },
    { c: '#f5c518', d: '#a88400', ink: '#2b2200' },
    { c: '#1fa65a', d: '#0f6b37', ink: '#fff' },
    { c: '#ff8a1e', d: '#b85500', ink: '#2b1500' },
    { c: '#9a55f0', d: '#6229b5', ink: '#fff' },
    { c: '#19c3d1', d: '#0b7d88', ink: '#062a2e' },
    { c: '#f0509c', d: '#a81f60', ink: '#fff' },
    { c: '#9b6a3c', d: '#5f3d1c', ink: '#fff' },
    { c: '#a6d930', d: '#628a0e', ink: '#1d2a00' },
    { c: '#eeeae0', d: '#8f897a', ink: '#2a2720' },
    { c: '#7b8496', d: '#454c5c', ink: '#fff' },
  ];
  const LETTERS = 'ABCDEFGHIJKL';
  const U = 100; // svg units per cell
  const KEYS = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0] };

  const CSS = `
.pz-draadjes{display:flex;flex-direction:column;align-items:center;gap:12px;
  --dj-panel:light-dark(#e7e3d8,#11141b);--dj-rim:light-dark(#d2cdbf,#262b38);--dj-hole:light-dark(#cbc5b5,#232835);
  --dj-hole2:light-dark(#b9b2a0,#1a1e28);--dj-jack:light-dark(#2a2d36,#07080b);--dj-shadow:light-dark(rgba(40,30,10,.28),rgba(0,0,0,.55))}
.pz-draadjes .dj-board{position:relative;width:min(100%,620px);aspect-ratio:1;border-radius:clamp(12px,2.6vw,20px);padding:clamp(5px,1.4vw,10px);
  background:linear-gradient(180deg,color-mix(in srgb,var(--dj-rim) 70%,#fff 30%),var(--dj-rim));
  box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 10px 30px -18px rgba(0,0,0,.5);touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.pz-draadjes .dj-svg{display:block;width:100%;height:100%;border-radius:clamp(8px,1.8vw,14px);cursor:pointer;outline:none;overflow:visible}
.pz-draadjes .dj-svg:focus-visible{box-shadow:0 0 0 3px var(--sun)}
.pz-draadjes.done .dj-svg{cursor:default}
.pz-draadjes .dj-bg{fill:var(--dj-panel)}
.pz-draadjes .dj-hole{fill:var(--dj-hole);stroke:var(--dj-hole2);stroke-width:2;transition:opacity .2s}
.pz-draadjes .dj-hole.off{opacity:0}
.pz-draadjes .dj-screw{fill:var(--dj-hole2)}
.pz-draadjes.empty-warn .dj-hole:not(.off){fill:color-mix(in srgb,var(--bad) 55%,var(--dj-hole));animation:dj-blink 1s ease-in-out 2}
.pz-draadjes .dj-wash{transition:fill-opacity .2s}
.pz-draadjes .dj-cable path{fill:none;stroke-linecap:round;stroke-linejoin:round}
.pz-draadjes .dj-sh{stroke:var(--dj-shadow);stroke-width:42}
.pz-draadjes .dj-cs{stroke-width:38}
.pz-draadjes .dj-bd{stroke-width:28}
.pz-draadjes .dj-hl{stroke:#fff;stroke-opacity:.42;stroke-width:7}
.pz-draadjes .dj-cable.flash .dj-bd{animation:dj-flash .9s ease-out 1}
.pz-draadjes .dj-tip{transition:transform .12s}
.pz-draadjes .dj-tip.live{animation:dj-breathe 1.1s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
.pz-draadjes .dj-sock{transform-box:fill-box;transform-origin:center}
.pz-draadjes .dj-sock.pop{animation:dj-pop .42s cubic-bezier(.3,1.6,.5,1) 1}
.pz-draadjes .dj-sock text{font:700 30px Fredoka,Inter,system-ui,sans-serif;text-anchor:middle;dominant-baseline:central;pointer-events:none}
.pz-draadjes .dj-cursor{fill:none;stroke:var(--ink);stroke-width:5;stroke-dasharray:14 9;rx:16;opacity:0;pointer-events:none}
.pz-draadjes .dj-svg:focus-visible .dj-cursor,.pz-draadjes .dj-cursor.on{opacity:.85}
.pz-draadjes .dj-cursor.grab{stroke:var(--sun);stroke-dasharray:none;stroke-width:7}
.pz-draadjes .dj-pulse{fill:none;stroke:#fff;stroke-linecap:round;stroke-width:14;stroke-dasharray:16 100;stroke-dashoffset:116;opacity:0;filter:drop-shadow(0 0 6px #fff)}
.pz-draadjes.solving .dj-pulse{animation:dj-run 1.1s ease-in-out var(--dl,0s) 2}
.pz-draadjes.solving .dj-board{animation:dj-glow 1.6s ease-out 1}
.pz-draadjes.done .dj-bd{filter:saturate(1.08) brightness(1.04)}
.pz-draadjes .dj-status{display:flex;align-items:center;gap:12px;width:min(100%,620px);font-weight:600;font-size:15px;color:var(--muted)}
.pz-draadjes .dj-bar{flex:1;height:10px;border-radius:9px;background:var(--card2);overflow:hidden}
.pz-draadjes .dj-bar i{display:block;height:100%;width:0;border-radius:9px;background:linear-gradient(90deg,var(--g,#ff6b35),color-mix(in srgb,var(--g,#ff6b35) 60%,var(--sun)));transition:width .25s ease}
.pz-draadjes .dj-txt{font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--ink)}
.pz-draadjes .dj-txt b{color:var(--muted);font-weight:600}
.pz-draadjes .dj-msg{min-height:1.4em;margin:0;font-size:14px;color:var(--muted);text-align:center;max-width:620px}
.pz-draadjes .dj-msg.warn{color:var(--bad);font-weight:600}
.pz-draadjes .dj-msg.good{color:var(--good);font-weight:700}
@media(max-width:420px){.pz-draadjes .dj-status{font-size:13px;gap:8px}}
@keyframes dj-pop{0%{transform:scale(1)}50%{transform:scale(1.22)}100%{transform:scale(1)}}
@keyframes dj-breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}
@keyframes dj-flash{0%{stroke:#fff}100%{}}
@keyframes dj-blink{50%{fill:var(--bad)}}
@keyframes dj-run{0%{stroke-dashoffset:116;opacity:0}10%{opacity:1}90%{opacity:1}100%{stroke-dashoffset:0;opacity:0}}
@keyframes dj-glow{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--g,#ff6b35) 70%,transparent)}40%{box-shadow:0 0 0 8px color-mix(in srgb,var(--g,#ff6b35) 35%,transparent),0 0 50px -6px var(--g,#ff6b35)}100%{box-shadow:0 0 0 0 transparent,0 10px 30px -18px rgba(0,0,0,.5)}}
`;

  function mount(el, ctx) {
    if (!document.querySelector('style[data-game="' + ID + '"]')) {
      const st = document.createElement('style');
      st.dataset.game = ID;
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    const pz = generate(ctx.seed, ctx.difficulty);
    el.innerHTML = '';
    if (!pz) { el.innerHTML = '<p class="empty">Deze puzzel kon niet worden gemaakt.</p>'; return {}; }
    const W = pz.w, H = pz.h, N = W * H, K = pz.pairs.length;
    const sockOf = new Int16Array(N).fill(-1);
    pz.pairs.forEach(([a, b], c) => { sockOf[a] = c; sockOf[b] = c; });
    const partner = (c, s) => (pz.pairs[c][0] === s ? pz.pairs[c][1] : pz.pairs[c][0]);
    const adj = (a, b) => (Math.abs(a - b) === 1 && ((a / W) | 0) === ((b / W) | 0)) || Math.abs(a - b) === W;
    const cx = (i) => (i % W) * U + U / 2, cy = (i) => ((i / W) | 0) * U + U / 2;
    const reduced = P.reducedMotion();

    let paths = Array.from({ length: K }, () => []);
    let done = !!ctx.done, solving = false;
    let hist = [];
    let drag = null; // {c, path, base, before}
    let kbGrab = false;
    let cursor = pz.pairs[0][0];
    let prevComplete = new Set();
    let flashC = -1;
    const timers = [];

    /* ---------- DOM ---------- */
    const root = document.createElement('div');
    root.className = 'pz-draadjes';
    root.innerHTML =
      '<div class="dj-board"><svg class="dj-svg" viewBox="0 0 ' + W * U + ' ' + H * U + '" tabindex="0" role="application" aria-roledescription="puzzelbord" ' +
      'aria-label="Draadjes, ' + W + ' bij ' + H + ' vakjes met ' + K + ' kabelparen. Pijltjes verplaatsen de cursor, Enter of spatie pakt een kabel op, daarna verlengen de pijltjes de kabel.">' +
      '<rect class="dj-bg" x="0" y="0" width="' + W * U + '" height="' + H * U + '" rx="18"/>' +
      '<g class="dj-holes"></g><g class="dj-washes"></g><g class="dj-cables"></g><g class="dj-socks"></g><g class="dj-pulses"></g>' +
      '<rect class="dj-cursor" width="' + (U - 8) + '" height="' + (U - 8) + '"/></svg></div>' +
      '<div class="dj-status"><div class="dj-bar" aria-hidden="true"><i></i></div><span class="dj-txt" aria-live="polite"></span></div><p class="dj-msg" role="status"></p>';
    el.appendChild(root);
    const svg = root.querySelector('svg');
    const gHoles = root.querySelector('.dj-holes'), gWash = root.querySelector('.dj-washes'), gCab = root.querySelector('.dj-cables');
    const gSock = root.querySelector('.dj-socks'), gPulse = root.querySelector('.dj-pulses'), curEl = root.querySelector('.dj-cursor');
    const bar = root.querySelector('.dj-bar i'), txt = root.querySelector('.dj-txt'), msg = root.querySelector('.dj-msg');

    let h = '', w = '';
    for (let i = 0; i < N; i++) {
      h += '<rect class="dj-hole" data-i="' + i + '" x="' + (cx(i) - 13) + '" y="' + (cy(i) - 13) + '" width="26" height="26" rx="7"/>';
      w += '<rect class="dj-wash" x="' + (cx(i) - U / 2 + 3) + '" y="' + (cy(i) - U / 2 + 3) + '" width="' + (U - 6) + '" height="' + (U - 6) + '" rx="14" fill-opacity="0"/>';
    }
    gHoles.innerHTML = h;
    gWash.innerHTML = w;
    const holes = gHoles.children, washes = gWash.children;

    /* ---------- state helpers ---------- */
    const clone = (ps) => ps.map((p) => p.slice());
    const isComplete = (c, p = paths[c]) => p.length >= 2 && sockOf[p[0]] === c && p[p.length - 1] === partner(c, p[0]);
    const snap = () => JSON.stringify(paths);
    function occupancy(ps) {
      const occ = new Int16Array(N).fill(-1);
      ps.forEach((p, c) => { if (p.length >= 2) for (const x of p) occ[x] = c; });
      return occ;
    }
    function validPaths(ps) {
      if (!Array.isArray(ps) || ps.length !== K) return false;
      const used = new Int8Array(N);
      for (let c = 0; c < K; c++) {
        const p = ps[c];
        if (!Array.isArray(p)) return false;
        if (!p.length) continue;
        if (sockOf[p[0]] !== c) return false;
        for (let i = 0; i < p.length; i++) {
          const x = p[i];
          if (!Number.isInteger(x) || x < 0 || x >= N || used[x]) return false;
          used[x] = 1;
          if (i && !adj(p[i - 1], x)) return false;
          if (i && sockOf[x] >= 0 && (sockOf[x] !== c || i !== p.length - 1)) return false;
        }
      }
      return true;
    }
    const stats = () => {
      const occ = occupancy(paths);
      let filled = 0;
      for (let i = 0; i < N; i++) if (occ[i] >= 0) filled++;
      let conn = 0;
      for (let c = 0; c < K; c++) if (isComplete(c)) conn++;
      return { occ, filled, conn };
    };

    /* ---------- rendering ---------- */
    const dOf = (p) => 'M' + p.map((x) => cx(x) + ' ' + cy(x)).join('L');
    function render() {
      const { occ, filled, conn } = stats();
      for (let i = 0; i < N; i++) {
        const c = occ[i];
        holes[i].classList.toggle('off', c >= 0 || sockOf[i] >= 0);
        if (c >= 0) { washes[i].setAttribute('fill', COLORS[c].c); washes[i].setAttribute('fill-opacity', '.2'); }
        else washes[i].setAttribute('fill-opacity', '0');
      }
      let cab = '';
      const drawing = drag ? drag.c : -1;
      for (let c = 0; c < K; c++) {
        const p = paths[c];
        if (p.length < 2) continue;
        const col = COLORS[c], d = dOf(p);
        cab += '<g class="dj-cable' + (c === flashC ? ' flash' : '') + '">' +
          '<path class="dj-sh" d="' + d + '" transform="translate(2 6)"/>' +
          '<path class="dj-cs" d="' + d + '" stroke="' + col.d + '"/>' +
          '<path class="dj-bd" d="' + d + '" stroke="' + col.c + '"/>' +
          '<path class="dj-hl" d="' + d + '" transform="translate(-4 -6)"/>';
        if (!isComplete(c)) {
          const t = p[p.length - 1];
          cab += '<g class="dj-tip' + (c === drawing ? ' live' : '') + '"><circle cx="' + cx(t) + '" cy="' + cy(t) + '" r="22" fill="' + col.d + '"/>' +
            '<circle cx="' + cx(t) + '" cy="' + cy(t) + '" r="15" fill="' + col.c + '"/><circle cx="' + (cx(t) - 5) + '" cy="' + (cy(t) - 5) + '" r="5" fill="#fff" opacity=".55"/></g>';
        }
        cab += '</g>';
      }
      gCab.innerHTML = cab;
      // sockets
      const nowComplete = new Set();
      let sk = '';
      for (let c = 0; c < K; c++) {
        const col = COLORS[c], comp = isComplete(c), p = paths[c];
        if (comp) nowComplete.add(c);
        for (const s of pz.pairs[c]) {
          const plugged = comp || (p.length >= 2 && p[0] === s);
          const pop = comp && !prevComplete.has(c) && !reduced && !done;
          sk += '<g class="dj-sock' + (pop ? ' pop' : '') + '" data-c="' + c + '">' +
            '<circle cx="' + cx(s) + '" cy="' + (cy(s) + 4) + '" r="38" fill="var(--dj-shadow)"/>' +
            '<circle cx="' + cx(s) + '" cy="' + cy(s) + '" r="37" fill="' + col.c + '" stroke="' + col.d + '" stroke-width="5"/>' +
            '<circle cx="' + cx(s) + '" cy="' + cy(s) + '" r="25" fill="' + (plugged ? col.d : 'var(--dj-jack)') + '"/>' +
            (plugged ? '<circle cx="' + cx(s) + '" cy="' + cy(s) + '" r="20" fill="' + col.c + '"/>' : '') +
            '<path d="M' + (cx(s) - 22) + ' ' + (cy(s) - 18) + 'a30 30 0 0 1 30 -14" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/>' +
            '<text x="' + cx(s) + '" y="' + (cy(s) + 1) + '" fill="' + (plugged ? col.ink : '#fff') + '">' + LETTERS[c] + '</text></g>';
        }
      }
      gSock.innerHTML = sk;
      prevComplete = nowComplete;
      // cursor
      curEl.setAttribute('x', cx(cursor) - U / 2 + 4);
      curEl.setAttribute('y', cy(cursor) - U / 2 + 4);
      curEl.classList.toggle('grab', kbGrab);
      // status
      const pct = Math.round((filled / N) * 100);
      bar.style.width = pct + '%';
      txt.innerHTML = conn + ' van ' + K + ' verbonden <b>·</b> ' + pct + '% gevuld';
      if (done) setMsg(ctx.done && !solving ? 'Opgelost! Alle kabels zitten erin.' : 'Opgelost! Alle kabels zitten erin.', 'good');
      else if (conn === K && filled < N && !drag) {
        setMsg('Alle kabels zitten erin, maar niet elk vakje is gevuld. Leid een kabel om via de lege vakjes.', 'warn');
        root.classList.add('empty-warn');
      } else { setMsg('', ''); root.classList.remove('empty-warn'); }
    }
    function setMsg(t, cls) { msg.textContent = t; msg.className = 'dj-msg' + (cls ? ' ' + cls : ''); }

    /* ---------- moves ---------- */
    function pushHist() { hist.push(snap()); if (hist.length > 300) hist.shift(); }
    function save() { ctx.save({ p: paths }); }
    function startAt(cell) {
      if (done) return false;
      let c = sockOf[cell], path;
      if (c >= 0) path = [cell];
      else {
        const occ = occupancy(paths);
        c = occ[cell];
        if (c < 0) return false;
        path = paths[c].slice(0, paths[c].indexOf(cell) + 1);
      }
      const base = clone(paths);
      base[c] = [];
      drag = { c, path, base, before: snap() };
      apply();
      return true;
    }
    function apply() {
      const inPath = new Set(drag.path);
      paths = drag.base.map((p, d) => {
        if (d === drag.c) return drag.path.slice();
        const cut = p.findIndex((x) => inPath.has(x));
        return cut < 0 ? p.slice() : p.slice(0, cut);
      });
      // a cut cable that only keeps its socket is simply unplugged
      paths = paths.map((p) => (p.length === 1 ? [] : p));
      if (drag.path.length === 1) paths[drag.c] = [drag.path[0]];
      render();
    }
    function step(n) {
      const p = drag.path, c = drag.c;
      const at = p.indexOf(n);
      if (at >= 0) { p.length = at + 1; return true; }
      const head = p[p.length - 1];
      if (!adj(head, n)) return false;
      if (p.length >= 2 && sockOf[head] === c) return false; // already plugged in
      if (sockOf[n] >= 0 && sockOf[n] !== c) return false;
      p.push(n);
      return true;
    }
    function moveTo(cell) {
      if (!drag) return;
      let guard = 0, changed = false;
      while (guard++ < 40) {
        const head = drag.path[drag.path.length - 1];
        if (head === cell) break;
        if (drag.path.includes(cell)) { changed = step(cell) || changed; break; }
        const hx = head % W, hy = (head / W) | 0, tx = cell % W, ty = (cell / W) | 0;
        const dx = tx - hx, dy = ty - hy;
        const opts = [];
        if (Math.abs(dx) >= Math.abs(dy)) { if (dx) opts.push(head + Math.sign(dx)); if (dy) opts.push(head + Math.sign(dy) * W); }
        else { if (dy) opts.push(head + Math.sign(dy) * W); if (dx) opts.push(head + Math.sign(dx)); }
        let ok = false;
        for (const o of opts) if (step(o)) { ok = true; break; }
        if (!ok) break;
        changed = true;
      }
      if (changed) apply();
    }
    function endDrag() {
      if (!drag) return;
      const before = drag.before, c = drag.c;
      if (paths[c].length === 1) paths[c] = [];
      drag = null;
      kbGrab = false;
      if (snap() !== before) {
        hist.push(before);
        if (hist.length > 300) hist.shift();
        save();
      }
      render();
      checkDone();
    }
    function checkDone() {
      if (done) return;
      const { filled, conn } = stats();
      if (conn === K && filled === N) {
        done = true;
        solving = true;
        root.classList.add('done');
        if (!reduced) {
          let pu = '';
          paths.forEach((p, c) => { pu += '<path class="dj-pulse" pathLength="100" style="--dl:' + (c * 0.07).toFixed(2) + 's" d="' + dOf(p) + '"/>'; });
          gPulse.innerHTML = pu;
          root.classList.add('solving');
          timers.push(setTimeout(() => { root.classList.remove('solving'); gPulse.innerHTML = ''; solving = false; }, 2800));
        }
        render();
        save();
        ctx.finish();
      }
    }

    /* ---------- pointer ---------- */
    function cellAt(e, loose) {
      const r = svg.getBoundingClientRect();
      const fx = ((e.clientX - r.left) / r.width) * W, fy = ((e.clientY - r.top) / r.height) * H;
      if (fx < 0 || fy < 0 || fx >= W || fy >= H) return -1;
      const x = Math.floor(fx), y = Math.floor(fy);
      if (!loose && drag) {
        // ignore the outer rim of a cell so diagonal wiggles don't jump cables
        const ox = fx - x, oy = fy - y;
        if (Math.min(ox, oy, 1 - ox, 1 - oy) < 0.12) return -1;
      }
      return y * W + x;
    }
    let pid = null;
    function onDown(e) {
      if (done || (e.button !== undefined && e.button > 0)) return;
      const cell = cellAt(e, true);
      if (cell < 0) return;
      e.preventDefault();
      if (drag) endDrag();
      cursor = cell;
      curEl.classList.remove('on');
      if (startAt(cell)) {
        pid = e.pointerId;
        try { svg.setPointerCapture(pid); } catch {}
      } else render();
    }
    function onMove(e) {
      if (!drag || pid === null || e.pointerId !== pid) return;
      e.preventDefault();
      const cell = cellAt(e, false);
      if (cell >= 0) moveTo(cell);
    }
    function onUp(e) {
      if (pid === null || e.pointerId !== pid) return;
      pid = null;
      endDrag();
    }
    svg.addEventListener('pointerdown', onDown);
    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerup', onUp);
    svg.addEventListener('pointercancel', onUp);
    svg.addEventListener('lostpointercapture', onUp);

    /* ---------- keyboard ---------- */
    function onKey(e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (done) return;
      const k = e.key;
      if (KEYS[k]) {
        e.preventDefault();
        const [dx, dy] = KEYS[k];
        const x = cursor % W + dx, y = ((cursor / W) | 0) + dy;
        if (x < 0 || y < 0 || x >= W || y >= H) return;
        const n = y * W + x;
        curEl.classList.add('on');
        if (kbGrab && drag) {
          moveTo(n);
          cursor = drag.path[drag.path.length - 1];
          render();
          if (drag && drag.path.length >= 2 && isComplete(drag.c, drag.path)) endDrag();
        } else { cursor = n; render(); }
      } else if (k === 'Enter' || k === ' ') {
        e.preventDefault();
        curEl.classList.add('on');
        if (kbGrab) endDrag();
        else if (startAt(cursor)) { kbGrab = true; render(); }
      } else if (k === 'Escape' && kbGrab) {
        e.preventDefault();
        endDrag();
      }
    }
    svg.addEventListener('keydown', onKey);
    svg.addEventListener('blur', () => { if (kbGrab) endDrag(); curEl.classList.remove('on'); });

    /* ---------- restore ---------- */
    const sv = ctx.saved && ctx.saved.p;
    if (validPaths(sv)) paths = clone(sv).map((p) => (p.length === 1 ? [] : p));
    if (done) {
      const occ = occupancy(paths);
      const full = paths.every((p, c) => isComplete(c, p)) && occ.every((c) => c >= 0);
      if (!full) paths = clone(pz.sol);
      root.classList.add('done');
    }
    prevComplete = new Set(paths.map((p, c) => (isComplete(c, p) ? c : -1)).filter((c) => c >= 0));
    render();

    return {
      destroy() { timers.forEach(clearTimeout); if (pid !== null) { try { svg.releasePointerCapture(pid); } catch {} } },
      reset() {
        if (done) return;
        drag = null; kbGrab = false;
        if (paths.some((p) => p.length)) pushHist();
        paths = Array.from({ length: K }, () => []);
        save();
        render();
      },
      undo() {
        if (done) return;
        if (drag) endDrag();
        if (!hist.length) return;
        paths = JSON.parse(hist.pop());
        save();
        render();
      },
      hint() {
        if (done) return false;
        if (drag) endDrag();
        const wrong = [];
        for (let c = 0; c < K; c++) {
          const s = pz.sol[c], p = paths[c];
          const same = p.length === s.length && (p.every((x, i) => x === s[i]) || p.every((x, i) => x === s[s.length - 1 - i]));
          if (!same) wrong.push(c);
        }
        if (!wrong.length) return false;
        // the longest missing cable helps most
        wrong.sort((a, b) => pz.sol[b].length - pz.sol[a].length || a - b);
        const c = wrong[0];
        pushHist();
        const sol = pz.sol[c], inSol = new Set(sol);
        paths = paths.map((p, d) => {
          if (d === c) return sol.slice();
          const cut = p.findIndex((x) => inSol.has(x));
          const q = cut < 0 ? p : p.slice(0, cut);
          return q.length === 1 ? [] : q;
        });
        flashC = c;
        render();
        flashC = -1;
        save();
        checkDone();
        return true;
      },
    };
  }

  const ICON = '<svg viewBox="0 0 64 64">' +
    '<path d="M15 44c0-14 8-20 17-20s10 8 17 8 0-14 0-14" fill="none" stroke="#b8410f" stroke-width="9" stroke-linecap="round" transform="translate(1.5 2.5)" opacity=".45"/>' +
    '<path d="M15 44c0-14 8-20 17-20s10 8 17 8 0-14 0-14" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>' +
    '<circle cx="15" cy="48" r="9" fill="#fff"/><circle cx="15" cy="48" r="4.2" fill="#ff6b35"/>' +
    '<circle cx="49" cy="15" r="9" fill="#fff"/><circle cx="49" cy="15" r="4.2" fill="#ff6b35"/>' +
    '<circle cx="49" cy="48" r="7.5" fill="none" stroke="#fff" stroke-width="3.5" opacity=".75"/><circle cx="31" cy="48" r="2.6" fill="#fff" opacity=".6"/><circle cx="15" cy="30" r="2.6" fill="#fff" opacity=".6"/>' +
    '</svg>';

  P.register({
    id: ID,
    name: 'Draadjes',
    kind: 'daily',
    tagline: 'Plug elke kabel in en vul het hele paneel.',
    color: '#ff6b35',
    icon: ICON,
    par: [50, 110, 210],
    howTo: '<p>Verbind elk paar <b>stopcontacten met dezelfde kleur en letter</b> met één kabel.</p>' +
      '<ul><li>Kabels lopen alleen horizontaal en verticaal, <b>kruisen nooit</b> en delen geen vakjes.</li>' +
      '<li>Samen vullen de kabels <b>elk vakje</b> van het paneel. Pas dan is de puzzel opgelost.</li>' +
      '<li><b>Muis of touch:</b> sleep vanaf een stopcontact (of het losse eind van een kabel). Sleep terug om in te korten. Trek je over een andere kabel, dan knip je die door.</li>' +
      '<li><b>Toetsenbord:</b> pijltjes verplaatsen de cursor, <b>Enter</b> of <b>spatie</b> pakt de kabel onder de cursor op, daarna verlengen de pijltjes hem. Nog eens Enter laat los.</li>' +
      '<li>Tik op een stopcontact om die kabel helemaal los te halen. Elke puzzel heeft precies één oplossing.</li></ul>',
    mount,
    generate,
    solve,
    countSolutions, // for tests
  });
})();
