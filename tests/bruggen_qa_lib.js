// Independent Bruggen solver used by the QA tests (shares no code with js/games/bruggen.js).
/** Own exhaustive solver: returns array of up to `cap` solutions as maps "a-b" -> count. */
function mySolve(p, cap = 2, split = false) {
  const { w, h, islands } = p;
  const n = islands.length;
  const grid = new Map(islands.map(([x, y], i) => [x + ',' + y, i]));
  const edges = []; // {a,b,horiz,x1,x2,y | y1,y2,x}
  islands.forEach(([x, y], i) => {
    for (let xx = x + 1; xx < w; xx++) if (grid.has(xx + ',' + y)) { edges.push({ a: i, b: grid.get(xx + ',' + y), hz: true, lo: x, hi: xx, c: y }); break; }
    for (let yy = y + 1; yy < h; yy++) if (grid.has(x + ',' + yy)) { edges.push({ a: i, b: grid.get(x + ',' + yy), hz: false, lo: y, hi: yy, c: x }); break; }
  });
  const E = edges.length;
  const crosses = edges.map(() => []);
  for (let i = 0; i < E; i++) for (let j = 0; j < E; j++) {
    const A = edges[i], B = edges[j];
    if (!A.hz || B.hz) continue;
    if (A.lo < B.c && B.c < A.hi && B.lo < A.c && A.c < B.hi) { crosses[i].push(j); crosses[j].push(i); }
  }
  const inc = islands.map(() => []);
  edges.forEach((e, k) => { inc[e.a].push(k); inc[e.b].push(k); });
  const val = new Array(E).fill(-1);
  const need = islands.map((t) => t[2]);
  // island order: BFS from 0 over candidate graph
  const order = [], seen = new Array(n).fill(false);
  for (let s = 0; s < n; s++) {
    if (seen[s]) continue;
    const q = [s]; seen[s] = true;
    while (q.length) { const u = q.shift(); order.push(u); for (const k of inc[u]) { const v = edges[k].a === u ? edges[k].b : edges[k].a; if (!seen[v]) { seen[v] = true; q.push(v); } } }
  }
  const sols = [];
  const assigned = (i) => inc[i].reduce((s, k) => s + Math.max(0, val[k]), 0);
  const open = (i) => inc[i].filter((k) => val[k] < 0);
  function connectedAll() {
    const par = [...Array(n).keys()];
    const f = (i) => (par[i] === i ? i : (par[i] = f(par[i])));
    edges.forEach((e, k) => { if (val[k] > 0) par[f(e.a)] = f(e.b); });
    const r = f(0);
    for (let i = 1; i < n; i++) if (f(i) !== r) return false;
    return true;
  }
  function closedComponentPrune() {
    // component (via val>0) whose islands all have no open edges, smaller than n -> dead
    const par = [...Array(n).keys()];
    const f = (i) => (par[i] === i ? i : (par[i] = f(par[i])));
    edges.forEach((e, k) => { if (val[k] > 0) par[f(e.a)] = f(e.b); });
    const openComp = new Map(), size = new Map();
    for (let i = 0; i < n; i++) {
      const r = f(i);
      size.set(r, (size.get(r) || 0) + 1);
      if (open(i).length) openComp.set(r, true);
    }
    for (const [r, s] of size) if (s < n && !openComp.get(r)) return true;
    return false;
  }
  function rec(idx) {
    if (sols.length >= cap) return;
    if (idx === n) {
      if (connectedAll() !== split) {
        const m = {};
        edges.forEach((e, k) => { if (val[k] > 0) m[Math.min(e.a, e.b) + '-' + Math.max(e.a, e.b)] = val[k]; });
        sols.push(m);
      }
      return;
    }
    const i = order[idx];
    const ks = open(i);
    const rem = need[i] - assigned(i);
    if (rem < 0) return;
    // enumerate values for open edges summing to rem
    const tryK = (j, left) => {
      if (sols.length >= cap) return;
      if (j === ks.length) {
        if (left !== 0) return;
        if (!split && closedComponentPrune()) return;
        rec(idx + 1);
        return;
      }
      const k = ks[j], e = edges[k];
      const other = e.a === i ? e.b : e.a;
      for (let v = 0; v <= 2 && v <= left; v++) {
        if (v > 0) {
          if (crosses[k].some((c) => val[c] > 0)) break;
          if (assigned(other) + v > need[other]) break;
        }
        val[k] = v;
        tryK(j + 1, left - v);
        val[k] = -1;
      }
    };
    tryK(0, rem);
  }
  rec(0);
  return sols;
}

module.exports = { mySolve };
