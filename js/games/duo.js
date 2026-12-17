/* Pauze — Duo: binary grid logic puzzle with koffiebonen, theeblaadjes and = / × marks. */
(() => {
  const P = window.Pauze;
  const ID = 'duo';

  /* =========================================================
     Engine (pure, deterministic)
     Cells: -1 unknown, 0 koffieboon, 1 theeblad.
     Marks: [a, b, t] with b = a+1 (horizontal) or a+n (vertical); t 0 '=' , 1 '×'.
     ========================================================= */
  const lineCache = {};
  function validLines(n) {
    if (lineCache[n]) return lineCache[n];
    const full = (1 << n) - 1, half = n / 2, out = [];
    for (let m = 0; m <= full; m++) {
      let pc = 0;
      for (let i = 0; i < n; i++) pc += (m >> i) & 1;
      if (pc !== half) continue;
      const z = ~m & full;
      if ((m & (m >> 1) & (m >> 2)) || (z & (z >> 1) & (z >> 2))) continue;
      out.push(m);
    }
    return (lineCache[n] = out);
  }

  /** Count solutions (cap) of a puzzle {n, givens, marks}; optionally return first solution. */
  function countSolutions(pz, cap = 2, wantSol = false) {
    const n = pz.n, half = n / 2, full = (1 << n) - 1;
    const lines = validLines(n);
    const gk = new Array(n).fill(0), gv = new Array(n).fill(0);
    const heq = new Array(n).fill(0), hne = new Array(n).fill(0);
    const veq = new Array(n).fill(0), vne = new Array(n).fill(0);
    for (let i = 0; i < n * n; i++) {
      const v = pz.givens[i];
      if (v === 0 || v === 1) { const r = (i / n) | 0, c = i % n; gk[r] |= 1 << c; if (v) gv[r] |= 1 << c; }
    }
    for (const [a, b, t] of pz.marks) {
      const r = (a / n) | 0, c = a % n;
      if (b === a + 1) { if (t) hne[r] |= 1 << c; else heq[r] |= 1 << c; }
      else { if (t) vne[r + 1] |= 1 << c; else veq[r + 1] |= 1 << c; }
    }
    const cands = [];
    for (let r = 0; r < n; r++) {
      cands.push(lines.filter((m) => (m & gk[r]) === gv[r] && !((m ^ (m >> 1)) & heq[r]) && !(~(m ^ (m >> 1)) & hne[r])));
    }
    const ones = new Array(n).fill(0);
    const rowsSel = new Array(n);
    let count = 0, sol = null;
    function dfs(r, p1, p2) {
      if (r === n) {
        count++;
        if (wantSol && !sol) sol = rowsSel.slice();
        return count >= cap;
      }
      const cs = cands[r];
      for (let k = 0; k < cs.length; k++) {
        const m = cs[k];
        if (r > 0) {
          const x = p1 ^ m;
          if ((x & veq[r]) || (~x & vne[r] & full)) continue;
          if (r > 1 && ((p2 & p1 & m) || (~p2 & ~p1 & ~m & full))) continue;
        }
        let ok = true;
        for (let c = 0; c < n; c++) {
          const o = ones[c] + ((m >> c) & 1);
          if (o > half || r + 1 - o > half) { ok = false; break; }
        }
        if (!ok) continue;
        for (let c = 0; c < n; c++) ones[c] += (m >> c) & 1;
        rowsSel[r] = m;
        const stop = dfs(r + 1, m, p1);
        for (let c = 0; c < n; c++) ones[c] -= (m >> c) & 1;
        if (stop) return true;
      }
      return false;
    }
    dfs(0, 0, 0);
    if (wantSol) {
      return { count, sol: sol && sol.flatMap((m) => Array.from({ length: n }, (_, c) => (m >> c) & 1)) };
    }
    return count;
  }

  /** Random complete valid grid (randomized row backtracking). */
  function randomGrid(n, r) {
    const half = n / 2, full = (1 << n) - 1, lines = validLines(n);
    const ones = new Array(n).fill(0), rows = new Array(n);
    let nodes = 0;
    function dfs(row, p1, p2) {
      if (row === n) return true;
      if (++nodes > 20000) return false;
      const cs = P.shuffle(r, lines);
      for (const m of cs) {
        if (row > 1 && ((p2 & p1 & m) || (~p2 & ~p1 & ~m & full))) continue;
        let ok = true;
        for (let c = 0; c < n; c++) {
          const o = ones[c] + ((m >> c) & 1);
          if (o > half || row + 1 - o > half) { ok = false; break; }
        }
        if (!ok) continue;
        for (let c = 0; c < n; c++) ones[c] += (m >> c) & 1;
        rows[row] = m;
        if (dfs(row + 1, m, p1)) return true;
        for (let c = 0; c < n; c++) ones[c] -= (m >> c) & 1;
      }
      return false;
    }
    if (!dfs(0, 0, 0)) return null;
    return rows.flatMap((m) => Array.from({ length: n }, (_, c) => (m >> c) & 1));
  }

  /* ---------- human-style logic solver (for grading and hints) ---------- */
  const geoCache = {};
  function geometry(n) {
    if (geoCache[n]) return geoCache[n];
    const lines = [];
    for (let r = 0; r < n; r++) lines.push(Array.from({ length: n }, (_, c) => r * n + c));
    for (let c = 0; c < n; c++) lines.push(Array.from({ length: n }, (_, r) => r * n + c));
    return (geoCache[n] = { lines });
  }
  function markIndex(pz) {
    // per cell: list of [other, t]; per line: in-line relation masks
    const n = pz.n, nb = Array.from({ length: n * n }, () => []);
    const lineEq = new Array(2 * n).fill(0), lineNe = new Array(2 * n).fill(0);
    for (const [a, b, t] of pz.marks) {
      nb[a].push([b, t]); nb[b].push([a, t]);
      if (b === a + 1) { const r = (a / n) | 0, c = a % n; if (t) lineNe[r] |= 1 << c; else lineEq[r] |= 1 << c; }
      else { const r = (a / n) | 0, c = a % n; if (t) lineNe[n + c] |= 1 << r; else lineEq[n + c] |= 1 << r; }
    }
    return { nb, lineEq, lineNe };
  }

  /**
   * Find deductions. level 1: pairs, sandwiches, full lines, marks with one known side.
   * level 2: + full single-line analysis (all valid patterns of a row/column).
   * Returns array of [cell, value, rule] (all from the first rule that fires), or null on contradiction, [] when stuck.
   */
  function findStep(pz, g, mi, level) {
    const n = pz.n, half = n / 2, { lines } = geometry(n);
    // marks
    for (let i = 0; i < n * n; i++) {
      if (g[i] < 0) continue;
      for (const [o, t] of mi.nb[i]) {
        const want = t ? 1 - g[i] : g[i];
        if (g[o] < 0) return [[o, want, 'mark']];
        if (g[o] !== want) return null;
      }
    }
    // pairs / sandwiches
    for (const L of lines) {
      for (let k = 0; k + 2 < n; k++) {
        const a = g[L[k]], b = g[L[k + 1]], c = g[L[k + 2]];
        if (a >= 0 && a === b && c === a) return null;
        if (a >= 0 && a === b && c < 0) return [[L[k + 2], 1 - a, 'pair']];
        if (b >= 0 && b === c && a < 0) return [[L[k], 1 - b, 'pair']];
        if (a >= 0 && a === c && b < 0) return [[L[k + 1], 1 - a, 'gap']];
      }
    }
    // full counts
    for (const L of lines) {
      let z = 0, o = 0;
      for (const i of L) { if (g[i] === 0) z++; else if (g[i] === 1) o++; }
      if (z > half || o > half) return null;
      if ((z === half || o === half) && z + o < n) {
        const v = z === half ? 1 : 0;
        return L.filter((i) => g[i] < 0).map((i) => [i, v, 'count']);
      }
    }
    if (level < 2) return [];
    // line analysis
    const all = validLines(n);
    for (let li = 0; li < lines.length; li++) {
      const L = lines[li];
      let km = 0, kv = 0;
      for (let k = 0; k < n; k++) { const v = g[L[k]]; if (v >= 0) { km |= 1 << k; if (v) kv |= 1 << k; } }
      if (km === (1 << n) - 1) continue;
      const eq = mi.lineEq[li], ne = mi.lineNe[li];
      let and = -1, or = 0, cnt = 0;
      for (const m of all) {
        if ((m & km) !== kv) continue;
        const x = m ^ (m >> 1);
        if ((x & eq) || (~x & ne)) continue;
        and &= m; or |= m; cnt++;
      }
      if (!cnt) return null;
      const out = [];
      for (let k = 0; k < n; k++) {
        if (km & (1 << k)) continue;
        if (and & (1 << k)) out.push([L[k], 1, 'line']);
        else if (!(or & (1 << k))) out.push([L[k], 0, 'line']);
      }
      if (out.length) return out;
    }
    return [];
  }

  /** Run the logic solver to completion. Returns {ok, solved, grid, usedLine}. */
  function logicSolve(pz, level, start) {
    const n = pz.n, g = Int8Array.from(start || pz.givens), mi = markIndex(pz);
    let usedLine = false, lineSteps = 0;
    for (let guard = 0; guard < 400; guard++) {
      const st = findStep(pz, g, mi, level);
      if (st === null) return { ok: false, solved: false, grid: g, usedLine, lineSteps };
      if (!st.length) break;
      if (st[0][2] === 'line') { usedLine = true; lineSteps++; }
      for (const [i, v] of st) g[i] = v;
    }
    let solved = true;
    for (let i = 0; i < n * n; i++) if (g[i] < 0) { solved = false; break; }
    return { ok: true, solved, grid: g, usedLine, lineSteps };
  }

  /* ---------- generator ---------- */
  const CFG = {
    1: { n: 6, level: 1, markFrac: 0.3, order: 'mixed', addBack: 3, maxLine: 0, minLine: 0 },
    2: { n: 6, level: 2, markFrac: 0.35, order: 'mixed', addBack: 0, maxLine: 3, minLine: 0 },
    3: { n: 8, level: 2, markFrac: 0.45, order: 'givensFirst', addBack: 2, maxLine: 6, minLine: 2 },
  };

  function tryGenerate(seed, diff) {
    const cfg = CFG[diff] || CFG[2];
    const n = cfg.n, r = P.rng('duo|' + seed + '|' + diff);
    const sol = randomGrid(n, r);
    if (!sol) return null;
    // all relation marks
    const allMarks = [];
    for (let i = 0; i < n * n; i++) {
      const rr = (i / n) | 0, c = i % n;
      if (c < n - 1) allMarks.push([i, i + 1, sol[i] === sol[i + 1] ? 0 : 1]);
      if (rr < n - 1) allMarks.push([i, i + n, sol[i] === sol[i + n] ? 0 : 1]);
    }
    const marks = P.shuffle(r, allMarks).slice(0, Math.round(allMarks.length * cfg.markFrac));
    const givens = sol.slice();
    // clue list: {k:'g', i} | {k:'m', m}
    const gClues = P.shuffle(r, givens.map((_, i) => ({ k: 'g', i })));
    const mClues = marks.map((m) => ({ k: 'm', m }));
    let order;
    if (cfg.order === 'givensFirst') order = gClues.concat(mClues);
    else if (cfg.order === 'marksFirst') order = mClues.concat(gClues);
    else order = P.shuffle(r, gClues.concat(mClues));
    const live = new Set(marks);
    const cur = () => ({ n, givens, marks: marks.filter((m) => live.has(m)) });
    const okLevel = (pz) => { const res = logicSolve(pz, cfg.level); return res.solved && res.lineSteps <= cfg.maxLine || (res.solved && cfg.level === 1); };
    for (const cl of order) {
      if (cl.k === 'g') {
        const v = givens[cl.i];
        givens[cl.i] = -1;
        if (!okLevel(cur())) givens[cl.i] = v;
      } else {
        live.delete(cl.m);
        if (!okLevel(cur())) live.add(cl.m);
      }
    }
    // easy puzzles: give back a few cells, preferring ones in emptier lines
    if (cfg.addBack) {
      const empties = P.shuffle(r, givens.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0));
      const rowCnt = new Array(n).fill(0);
      givens.forEach((v, i) => { if (v >= 0) rowCnt[(i / n) | 0]++; });
      empties.sort((a, b) => rowCnt[(a / n) | 0] - rowCnt[(b / n) | 0]);
      for (let k = 0; k < cfg.addBack && k < empties.length; k++) { givens[empties[k]] = sol[empties[k]]; rowCnt[(empties[k] / n) | 0]++; }
    }
    const pz = cur();
    // hard: must not fall to the basic rules alone
    const ls = logicSolve(pz, 2).lineSteps;
    if (ls < cfg.minLine) return null;
    // medium: prefer puzzles that need at least one line insight
    if (diff === 2 && !ls && r() < 0.6) return null;
    if (countSolutions(pz, 2) !== 1) return null; // paranoia: must be unique
    // stable ordering for marks (reading order)
    pz.marks.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return { n, d: diff, givens: pz.givens.slice(), marks: pz.marks.map((m) => m.slice()), sol };
  }

  function generate(seed, difficulty) {
    const d = Math.max(1, Math.min(3, difficulty | 0 || 2));
    for (let k = 0; k < 60; k++) {
      const pz = tryGenerate(k ? seed + '#' + k : seed, d);
      if (pz) return pz;
    }
    // ultimate fallback: full givens minus nothing (always unique)
    const sol = randomGrid(CFG[d].n, P.rng(seed + '#fallback'));
    return { n: CFG[d].n, d, givens: sol.slice(), marks: [], sol };
  }

  function solve(pz) { return countSolutions(pz, 2); }

  const engine = { validLines, countSolutions, randomGrid, logicSolve, findStep, markIndex, generate, solve };

  /* =========================================================
     UI
     ========================================================= */
  const BEAN = '<svg viewBox="0 0 40 40" aria-hidden="true"><g transform="rotate(-28 20 20)"><ellipse cx="20" cy="20" rx="12.5" ry="16" fill="url(#duoGB)"/><ellipse cx="20" cy="20" rx="12.5" ry="16" fill="none" stroke="#a8440f" stroke-opacity=".35" stroke-width="1.2"/>' +
    '<path d="M20.5 5.5c-4.6 4.4-1.2 9.6-1.6 14.5-.4 4.8-4.4 8.6-.4 14.5" fill="none" stroke="#7a2f08" stroke-width="2.6" stroke-linecap="round"/>' +
    '<ellipse cx="14.6" cy="12.5" rx="2.6" ry="4.2" fill="#fff" opacity=".38"/></g></svg>';
  const LEAF = '<svg viewBox="0 0 40 40" aria-hidden="true"><g transform="rotate(38 20 20)"><path d="M20 3.5C30.5 10 32.5 24 20 34.5 7.5 24 9.5 10 20 3.5z" fill="url(#duoGL)"/><path d="M20 3.5C30.5 10 32.5 24 20 34.5 7.5 24 9.5 10 20 3.5z" fill="none" stroke="#123f9c" stroke-opacity=".35" stroke-width="1.2"/>' +
    '<path d="M20 8v30" stroke="#ffffff" stroke-opacity=".85" stroke-width="1.8" stroke-linecap="round" fill="none"/>' +
    '<path d="M20 15l-5-3.5M20 15l5-3.5M20 21.5l-6-4M20 21.5l6-4M20 28l-4.5-3M20 28l4.5-3" stroke="#ffffff" stroke-opacity=".7" stroke-width="1.3" stroke-linecap="round" fill="none"/></g></svg>';
  const SYM = ['', BEAN, LEAF];
  const DEFS = '<svg width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false"><defs>' +
    '<radialGradient id="duoGB" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="#ffb070"/><stop offset=".55" stop-color="#f47a2a"/><stop offset="1" stop-color="#c9551a"/></radialGradient>' +
    '<linearGradient id="duoGL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6cc0ff"/><stop offset="1" stop-color="#2465e0"/></linearGradient></defs></svg>';
  const MARKSVG = [
    '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 7.6h9M5.5 12.4h9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6.5 6.5l7 7M13.5 6.5l-7 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  ];
  const ICON = '<svg viewBox="0 0 64 64"><g transform="rotate(-28 21 33)"><ellipse cx="21" cy="33" rx="10.5" ry="14" fill="#fff"/><path d="M21.5 20c-3.8 3.8-1 8.2-1.3 12.4-.3 4.1-3.6 7.4-.3 12.4" fill="none" stroke="#ff8a3d" stroke-width="2.8" stroke-linecap="round"/></g>' +
    '<g transform="rotate(36 44 31)"><path d="M44 15c9.5 5.8 11.3 18.6 0 28-11.3-9.4-9.5-22.2 0-28z" fill="#fff" opacity=".94"/><path d="M44 20v26M44 27l-4-3M44 27l4-3M44 33l-4.6-3.2M44 33l4.6-3.2" stroke="#ff8a3d" stroke-width="2" stroke-linecap="round" fill="none"/></g>' +
    '<circle cx="32" cy="52" r="6.5" fill="#fff" opacity=".9"/><path d="M29 50.6h6M29 53.4h6" stroke="#ff8a3d" stroke-width="1.8" stroke-linecap="round"/></svg>';

  const CSS = `
.pz-duo{--duo-g:var(--g,#ff8a3d);display:flex;flex-direction:column;align-items:center;gap:14px;padding:4px 0 6px;-webkit-tap-highlight-color:transparent}
.pz-duo .duo-board{position:relative;display:grid;width:min(100%,var(--duo-w));aspect-ratio:1;border-radius:16px;padding:5px;background:color-mix(in srgb,var(--line) 88%,var(--ink) 6%);outline:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation;box-shadow:0 10px 30px -18px rgba(10,20,60,.5)}
.pz-duo .duo-grid{position:relative;display:grid;width:100%;height:100%;gap:0}
.pz-duo .duo-c{position:relative;cursor:pointer;padding:2.5px}
.pz-duo .duo-in{position:absolute;inset:2.5px;border-radius:10px;background:var(--card);display:grid;place-items:center;transition:background .15s,box-shadow .15s,transform .12s}
.pz-duo .duo-c.giv .duo-in{background:color-mix(in srgb,var(--card2) 80%,var(--duo-g) 8%);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--line) 60%,var(--ink) 12%)}
.pz-duo .duo-c.giv{cursor:default}
.pz-duo .duo-c.giv .duo-in::after{content:"";position:absolute;right:5px;bottom:5px;width:5px;height:5px;border-radius:50%;background:var(--muted);opacity:.55}
.pz-duo .duo-sym{width:72%;height:72%;display:grid;place-items:center;pointer-events:none}
.pz-duo .duo-sym svg{width:100%;height:100%;display:block;filter:drop-shadow(0 2px 1.5px rgba(0,0,0,.18))}
.pz-duo .duo-sym.pop{animation:duoPop .22s cubic-bezier(.3,1.6,.5,1)}
@keyframes duoPop{0%{transform:scale(.45);opacity:.3}100%{transform:scale(1);opacity:1}}
@media(hover:hover) and (pointer:fine){.pz-duo .duo-c:not(.giv):hover .duo-in{background-color:color-mix(in srgb,var(--card) 88%,var(--duo-g) 12%)}}
.pz-duo .duo-c:not(.giv):active .duo-in{transform:scale(.94)}
.pz-duo .duo-grid .duo-c.line .duo-in,.pz-duo .duo-grid .duo-c.line:hover .duo-in{background-color:color-mix(in srgb,var(--card) 84%,var(--bad) 16%)}
.pz-duo .duo-grid .duo-c.giv.line .duo-in{background-color:color-mix(in srgb,var(--card2) 80%,var(--bad) 20%)}
.pz-duo .duo-grid .duo-c.tri .duo-in{background-image:repeating-linear-gradient(-45deg,color-mix(in srgb,var(--bad) 42%,transparent) 0 5px,transparent 5px 10px);box-shadow:inset 0 0 0 2px var(--bad)}
.pz-duo .duo-c.hint .duo-in{animation:duoHint 1.4s ease-out}
@keyframes duoHint{0%,40%{box-shadow:inset 0 0 0 3px var(--sun),0 0 0 4px color-mix(in srgb,var(--sun) 45%,transparent)}100%{box-shadow:inset 0 0 0 0 transparent,0 0 0 0 transparent}}
.pz-duo .duo-board.kb:focus .duo-c.cur .duo-in{box-shadow:inset 0 0 0 3px var(--duo-g),0 0 0 3px color-mix(in srgb,var(--duo-g) 35%,transparent);z-index:1}
.pz-duo .duo-m{position:absolute;z-index:2;width:var(--duo-mk);height:var(--duo-mk);margin:calc(var(--duo-mk) / -2) 0 0 calc(var(--duo-mk) / -2);border-radius:50%;background:var(--card);color:var(--ink);display:grid;place-items:center;box-shadow:0 0 0 2px var(--line),0 2px 6px -2px rgba(0,0,0,.35);pointer-events:none;transition:background .15s,color .15s}
.pz-duo .duo-m svg{width:72%;height:72%}
.pz-duo .duo-m.bad{background:var(--bad);color:#fff;box-shadow:0 0 0 2px var(--bad),0 0 0 5px color-mix(in srgb,var(--bad) 30%,transparent);animation:duoShake .3s}
@keyframes duoShake{25%{transform:translateX(-2px)}75%{transform:translateX(2px)}}
.pz-duo .duo-c.wave .duo-in{animation:duoWave .62s ease-in-out both}
@keyframes duoWave{0%{transform:scale(1)}40%{transform:scale(1.13) translateY(-3px);background:color-mix(in srgb,var(--card) 55%,var(--duo-g) 45%)}100%{transform:scale(1)}}
.pz-duo .duo-board.done{background:color-mix(in srgb,var(--line) 40%,var(--duo-g) 60%)}
.pz-duo .duo-board.done .duo-c{cursor:default}
.pz-duo .duo-msg{min-height:44px;display:flex;align-items:center;justify-content:center;gap:4px 16px;flex-wrap:wrap;text-align:center;font-size:14.5px;color:var(--muted);padding:0 6px;max-width:520px;line-height:1.35}
.pz-duo .duo-msg b{color:var(--ink)}
.pz-duo .duo-msg.warn{color:var(--bad);font-weight:600}
.pz-duo .duo-msg.tip{color:var(--ink);font-weight:600}
.pz-duo .duo-msg.ok{color:var(--good);font-weight:700}
.pz-duo .duo-lg{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.pz-duo .duo-lg b{margin-left:4px}
.pz-duo .duo-ic{display:inline-block;width:22px;height:22px}
.pz-duo .duo-ic svg{width:100%;height:100%}
.pz-duo .duo-mi{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--card);color:var(--ink);box-shadow:0 0 0 1.5px var(--line)}
.pz-duo .duo-mi svg{width:72%;height:72%}
.pz-duo .duo-mi.duo-sp{margin-left:10px}
`;

  function injectCss() {
    if (document.querySelector('style[data-game="' + ID + '"]')) return;
    const s = document.createElement('style');
    s.dataset.game = ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  const RULE_TXT = {
    mark: 'Kijk naar het teken: <b>=</b> betekent gelijk, <b>×</b> betekent verschillend.',
    pair: 'Nooit drie op een rij: naast twee dezelfde komt de andere.',
    gap: 'Tussen twee dezelfde past alleen de andere.',
    count: 'Deze lijn heeft al de helft van één soort: de rest is de andere.',
    line: 'Tel en puzzel: dit is de enige manier waarop deze lijn nog klopt.',
  };

  function mount(el, ctx) {
    injectCss();
    const pz = generate(ctx.seed, ctx.difficulty);
    const n = pz.n, half = n / 2, N = n * n;
    const mi = markIndex(pz);
    const giv = pz.givens.map((v) => v >= 0);
    let cells = pz.givens.map((v) => v + 1); // 0 empty, 1 bean, 2 leaf
    let done = !!ctx.done;
    let cur = 0, hist = [], msgT = null, waveT = null;
    const lp = { t: null, long: false, sup: false };

    // restore
    if (done) cells = pz.sol.map((v) => v + 1);
    else if (ctx.saved && typeof ctx.saved.c === 'string' && ctx.saved.c.length === N) {
      const s = ctx.saved.c;
      cells = cells.map((v, i) => (giv[i] ? v : Math.max(0, Math.min(2, +s[i] || 0))));
    }

    el.innerHTML = '';
    const root = document.createElement('div');
    root.className = 'pz-duo';
    root.innerHTML = DEFS;
    root.style.setProperty('--duo-w', n === 8 ? '540px' : '460px');
    root.style.setProperty('--duo-mk', n === 8 ? 'clamp(15px,4.2vw,22px)' : 'clamp(17px,5vw,24px)');
    const board = document.createElement('div');
    board.className = 'duo-board' + (done ? ' done' : '');
    board.tabIndex = 0;
    board.setAttribute('role', 'grid');
    board.setAttribute('aria-label', 'Duo-puzzel, ' + n + ' bij ' + n + '. Pijltjes om te bewegen, 1 of B voor een koffieboon, 2 of L voor een theeblad, spatie om te wisselen.');
    const grid = document.createElement('div');
    grid.className = 'duo-grid';
    grid.style.gridTemplateColumns = 'repeat(' + n + ',minmax(0,1fr))';
    grid.style.gridTemplateRows = 'repeat(' + n + ',minmax(0,1fr))';
    const cellEls = [], symEls = [];
    for (let i = 0; i < N; i++) {
      const c = document.createElement('div');
      c.className = 'duo-c' + (giv[i] ? ' giv' : '');
      c.dataset.i = i;
      c.setAttribute('role', 'gridcell');
      const inn = document.createElement('div');
      inn.className = 'duo-in';
      const sym = document.createElement('div');
      sym.className = 'duo-sym';
      inn.appendChild(sym);
      c.appendChild(inn);
      grid.appendChild(c);
      cellEls.push(c); symEls.push(sym);
    }
    const markEls = pz.marks.map(([a, b, t]) => {
      const m = document.createElement('div');
      m.className = 'duo-m';
      const r = (a / n) | 0, c = a % n;
      if (b === a + 1) { m.style.left = ((c + 1) / n) * 100 + '%'; m.style.top = ((r + 0.5) / n) * 100 + '%'; }
      else { m.style.left = ((c + 0.5) / n) * 100 + '%'; m.style.top = ((r + 1) / n) * 100 + '%'; }
      m.innerHTML = MARKSVG[t];
      m.setAttribute('aria-hidden', 'true');
      grid.appendChild(m);
      return m;
    });
    board.appendChild(grid);
    const msg = document.createElement('div');
    msg.className = 'duo-msg';
    msg.setAttribute('aria-live', 'polite');
    root.appendChild(board);
    root.appendChild(msg);
    el.appendChild(root);

    const restMsg = () =>
      done ? '<span>Opgelost! Mooi in balans.</span>'
        : '<span class="duo-lg">Per rij en kolom <b>' + half + '</b><span class="duo-ic">' + BEAN + '</span><b>' + half + '</b><span class="duo-ic">' + LEAF + '</span></span>' +
          '<span class="duo-lg"><span class="duo-mi">' + MARKSVG[0] + '</span>gelijk<span class="duo-mi duo-sp">' + MARKSVG[1] + '</span>anders</span>';
    function setMsg(html, cls, ms) {
      clearTimeout(msgT);
      msg.className = 'duo-msg' + (cls ? ' ' + cls : '');
      msg.innerHTML = html;
      if (ms) msgT = setTimeout(() => { msgT = null; paintMsg(); }, ms);
    }
    let lastIssue = '';
    function paintMsg(issue) {
      if (msgT) return;
      if (issue) setMsg(issue, 'warn');
      else setMsg(restMsg(), done ? 'ok' : '');
    }

    function paintCell(i, pop) {
      const v = cells[i];
      const sym = symEls[i];
      if (sym.dataset.v !== String(v)) {
        sym.innerHTML = SYM[v];
        sym.dataset.v = v;
        if (pop && v && !P.reducedMotion()) { sym.classList.remove('pop'); void sym.offsetWidth; sym.classList.add('pop'); }
      }
      const lbl = (giv[i] ? 'vast: ' : '') + (v === 1 ? 'koffieboon' : v === 2 ? 'theeblad' : 'leeg');
      cellEls[i].setAttribute('aria-label', 'rij ' + (((i / n) | 0) + 1) + ', kolom ' + ((i % n) + 1) + ': ' + lbl);
    }

    function analyse() {
      const tri = new Uint8Array(N), line = new Uint8Array(N);
      const { lines } = geometry(n);
      let triAny = false, overAny = false;
      for (const L of lines) {
        let a = 0, b = 0;
        for (const i of L) { if (cells[i] === 1) a++; else if (cells[i] === 2) b++; }
        if (a > half || b > half) { overAny = true; for (const i of L) line[i] = 1; }
        for (let k = 0; k + 2 < n; k++) {
          const v = cells[L[k]];
          if (v && v === cells[L[k + 1]] && v === cells[L[k + 2]]) { triAny = true; tri[L[k]] = tri[L[k + 1]] = tri[L[k + 2]] = 1; }
        }
      }
      const badMarks = pz.marks.map(([a, b, t]) => cells[a] && cells[b] && ((cells[a] !== cells[b]) !== !!t));
      return { tri, line, badMarks, triAny, overAny, markAny: badMarks.some(Boolean) };
    }

    function paintAll(popIdx) {
      for (let i = 0; i < N; i++) paintCell(i, i === popIdx);
      const an = done ? null : analyse();
      for (let i = 0; i < N; i++) {
        const c = cellEls[i];
        c.classList.toggle('tri', !!(an && an.tri[i]));
        c.classList.toggle('line', !!(an && an.line[i]));
        c.classList.toggle('cur', i === cur);
      }
      markEls.forEach((m, k) => {
        const bad = !!(an && an.badMarks[k]);
        if (bad !== m.classList.contains('bad')) m.classList.toggle('bad', bad);
      });
      let issue = '';
      if (an) {
        if (an.triAny) issue = 'Drie dezelfde op een rij mag niet.';
        else if (an.overAny) issue = 'Te veel van één soort in een rij of kolom.';
        else if (an.markAny) issue = 'Een teken klopt niet: = is gelijk, × is anders.';
        else if (cells.every((v) => v)) issue = 'Het bord is vol, maar er klopt nog iets niet.';
      }
      if (issue !== lastIssue) { lastIssue = issue; if (issue) { clearTimeout(msgT); msgT = null; } }
      paintMsg(issue);
    }

    const save = () => { if (!done) ctx.save({ c: cells.join('') }); };

    function checkSolved() {
      for (let i = 0; i < N; i++) if (cells[i] !== pz.sol[i] + 1) return false;
      done = true;
      board.classList.add('done');
      board.setAttribute('aria-label', 'Duo-puzzel opgelost');
      lastIssue = '';
      clearTimeout(msgT); msgT = null;
      if (!P.reducedMotion()) {
        cellEls.forEach((c, i) => {
          const r = (i / n) | 0, cc = i % n;
          c.querySelector('.duo-in').style.animationDelay = (r + cc) * (n === 8 ? 38 : 50) + 'ms';
          c.classList.add('wave');
        });
        waveT = setTimeout(() => cellEls.forEach((c) => { c.classList.remove('wave'); c.querySelector('.duo-in').style.animationDelay = ''; }), (2 * n) * 50 + 700);
      }
      paintAll();
      ctx.finish({ share: n + '×' + n + ' · ' + pz.marks.length + ' tekens · ' + pz.givens.filter((v) => v >= 0).length + ' vaste vakjes' });
      return true;
    }

    function setCell(i, v, opts = {}) {
      if (done || giv[i] || cells[i] === v) return false;
      if (!opts.noHist) { hist.push(cells.join('')); if (hist.length > 400) hist.shift(); }
      cells[i] = v;
      paintAll(i);
      save();
      checkSolved();
      return true;
    }
    const cycle = (i, dir) => setCell(i, (cells[i] + (dir > 0 ? 1 : 2)) % 3);

    function moveCur(i) {
      cur = Math.max(0, Math.min(N - 1, i));
      cellEls.forEach((c, k) => c.classList.toggle('cur', k === cur));
    }

    // ----- pointer -----
    const cellOf = (e) => { const c = e.target.closest && e.target.closest('.duo-c'); return c && grid.contains(c) ? +c.dataset.i : -1; };
    function onPointerDown(e) {
      board.classList.remove('kb');
      const i = cellOf(e);
      if (i < 0) return;
      moveCur(i);
      clearTimeout(lp.t);
      lp.sup = false; lp.long = false;
      if (e.pointerType !== 'mouse') {
        lp.t = setTimeout(() => {
          lp.t = null; lp.long = true; lp.sup = true;
          if (!done && !giv[i]) { cycle(i, -1); try { navigator.vibrate && navigator.vibrate(12); } catch {} }
        }, 430);
      }
    }
    const cancelLp = () => { clearTimeout(lp.t); lp.t = null; };
    function onClick(e) {
      const i = cellOf(e);
      if (i < 0) return;
      if (lp.sup) { lp.sup = false; return; }
      if (e.button) return;
      cycle(i, 1);
    }
    function onContext(e) {
      const i = cellOf(e);
      if (i < 0) return;
      e.preventDefault();
      if (lp.long) return; // this touch long-press already went backwards
      lp.sup = lp.t != null; // touch: swallow the click that follows the long press
      cancelLp();
      cycle(i, -1);
    }
    function onMove(e) {
      if (!lp.t) return;
      if (cellOf(e) !== cur) cancelLp();
    }

    // ----- keyboard -----
    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (P.isModalOpen && P.isModalOpen()) return;
      const k = e.key;
      const r = (cur / n) | 0, c = cur % n;
      let handled = true;
      if (k === 'ArrowLeft') moveCur(r * n + Math.max(0, c - 1));
      else if (k === 'ArrowRight') moveCur(r * n + Math.min(n - 1, c + 1));
      else if (k === 'ArrowUp') moveCur(Math.max(0, r - 1) * n + c);
      else if (k === 'ArrowDown') moveCur(Math.min(n - 1, r + 1) * n + c);
      else if (k === '1' || k === 'b' || k === 'B') setCell(cur, 1);
      else if (k === '2' || k === 'l' || k === 'L') setCell(cur, 2);
      else if (k === ' ' || k === 'Enter') cycle(cur, e.shiftKey ? -1 : 1);
      else if (k === 'Backspace' || k === 'Delete' || k === '0') setCell(cur, 0);
      else handled = false;
      if (handled) { e.preventDefault(); board.classList.add('kb'); }
    }

    board.addEventListener('pointerdown', onPointerDown);
    board.addEventListener('pointerup', cancelLp);
    board.addEventListener('pointercancel', cancelLp);
    board.addEventListener('pointerleave', cancelLp);
    board.addEventListener('pointermove', onMove);
    board.addEventListener('click', onClick);
    board.addEventListener('contextmenu', onContext);
    board.addEventListener('keydown', onKey);
    board.addEventListener('focus', () => { if (!board.matches(':hover')) board.classList.add('kb'); });
    // keys typed while nothing has focus (e.g. right after the page opens) go to the board
    const KEYS = /^(Arrow(Left|Right|Up|Down)|[12bBlL ]|Enter|Backspace|Delete)$/;
    function onDocKey(e) {
      if (e.defaultPrevented || !board.isConnected || done) return;
      const a = document.activeElement;
      if (a && a !== document.body && a !== document.documentElement) return;
      if (!KEYS.test(e.key)) return;
      try { board.focus({ preventScroll: true }); } catch {}
      onKey(e);
    }
    document.addEventListener('keydown', onDocKey);

    paintAll();
    // a complete, correct board that was saved but never finished (e.g. tab closed mid-animation)
    let bootT = null;
    if (!done && cells.every((v, i) => v === pz.sol[i] + 1)) bootT = setTimeout(() => { bootT = null; if (board.isConnected) checkSolved(); }, 0);

    function flash(i, cls) {
      const c = cellEls[i];
      c.classList.remove(cls); void c.offsetWidth; c.classList.add(cls);
      setTimeout(() => c.classList.remove(cls), 1500);
    }

    return {
      destroy() { clearTimeout(msgT); clearTimeout(waveT); clearTimeout(bootT); cancelLp(); document.removeEventListener('keydown', onDocKey); },
      reset() {
        if (done) return;
        hist.push(cells.join(''));
        cells = pz.givens.map((v) => v + 1);
        lastIssue = '';
        paintAll();
        save();
      },
      undo() {
        if (done || !hist.length) return;
        const s = hist.pop();
        const prev = cells;
        cells = s.split('').map(Number);
        let changed = -1;
        for (let i = 0; i < N; i++) if (prev[i] !== cells[i]) { changed = i; break; }
        if (changed >= 0) moveCur(changed);
        paintAll(changed);
        save();
      },
      hint() {
        if (done) return false;
        // 1. fix a wrong cell
        for (let i = 0; i < N; i++) {
          if (!giv[i] && cells[i] && cells[i] !== pz.sol[i] + 1) {
            moveCur(i);
            setCell(i, pz.sol[i] + 1);
            flash(i, 'hint');
            setMsg('Dit vakje klopte niet: het is verbeterd.', 'tip', 4500);
            return true;
          }
        }
        if (cells.every((v) => v)) return false;
        // 2. next logical step
        const g = Int8Array.from(cells.map((v) => v - 1));
        let st = findStep(pz, g, mi, 1);
        if (st && !st.length) st = findStep(pz, g, mi, 2);
        let i, v, rule = '';
        if (st && st.length) {
          // prefer a step near the cursor
          st.sort((a, b) => Math.abs(a[0] - cur) - Math.abs(b[0] - cur));
          [i, v, rule] = st[0];
        } else {
          i = cells.findIndex((x, k) => !x && !giv[k]);
          v = pz.sol[i];
        }
        if (v !== pz.sol[i]) v = pz.sol[i]; // safety: never hint a wrong value
        moveCur(i);
        setCell(i, v + 1);
        flash(i, 'hint');
        if (!done) setMsg(RULE_TXT[rule] || 'Hier hoort ' + (v ? 'een theeblad' : 'een koffieboon') + '.', 'tip', 5000);
        return true;
      },
    };
  }

  P.register({
    id: ID,
    name: 'Duo',
    kind: 'daily',
    color: '#ff8a3d',
    tagline: 'Bonen en blaadjes, altijd in balans.',
    icon: ICON,
    par: [75, 150, 280],
    howTo:
      '<p>Vul elk vakje met een <b>koffieboon</b> of een <b>theeblad</b>.</p><ul>' +
      '<li>Elke rij en kolom heeft evenveel bonen als blaadjes.</li>' +
      '<li>Nooit drie dezelfde naast of onder elkaar.</li>' +
      '<li><b>=</b> tussen twee vakjes: ze zijn hetzelfde. <b>×</b>: ze zijn verschillend.</li>' +
      '<li>Er is altijd precies één oplossing, en je hoeft nooit te gokken.</li></ul>' +
      '<p><b>Bediening:</b> tik op een vakje: leeg → boon → blad → leeg. Rechtsklik of lang drukken gaat terug. ' +
      'Met het toetsenbord: pijltjes om te bewegen, <b>1</b>/<b>B</b> boon, <b>2</b>/<b>L</b> blad, <b>spatie</b> wisselen, <b>Backspace</b> wissen.</p>',
    mount,
    generate,
    solve,
    _engine: engine,
  });
})();
