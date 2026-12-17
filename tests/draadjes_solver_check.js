// Cross-check the Draadjes solver against brute force on small random puzzles.
const fs = require('fs'), path = require('path');
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '../js/core.js'), 'utf8'));
let mod; window.Pauze.register = (g) => (mod = g);
eval(fs.readFileSync(path.join(__dirname, '../js/games/draadjes.js'), 'utf8'));
const P = window.Pauze;
function brute(pz) {
  const W = pz.w, H = pz.h, N = W * H, K = pz.pairs.length, g = new Int8Array(N).fill(-1);
  const nb = (i) => { const x = i % W, y = (i / W) | 0, l = []; if (y) l.push(i - W); if (x < W - 1) l.push(i + 1); if (y < H - 1) l.push(i + W); if (x) l.push(i - 1); return l; };
  pz.pairs.forEach(([a, b], c) => { g[a] = c; g[b] = c; });
  let count = 0;
  const go = (c, cur) => {
    if (c === K) { if (g.every((v) => v >= 0)) count++; return; }
    const target = pz.pairs[c][1];
    for (const n of nb(cur)) {
      if (n === target) { go(c + 1, c + 1 < K ? pz.pairs[c + 1][0] : -1); continue; }
      if (g[n] !== -1) continue;
      g[n] = c; go(c, n); g[n] = -1;
    }
  };
  go(0, pz.pairs[0][0]);
  return count;
}
const r = P.rng('check');
let n = 0, bad = 0, multi = 0, uniq = 0, none = 0;
for (let t = 0; t < 600; t++) {
  const W = 3 + ((r() * 3) | 0), H = 3 + ((r() * 2) | 0), N = W * H;
  const K = 2 + ((r() * 3) | 0);
  // random distinct sockets
  const cells = P.shuffle(r, [...Array(N).keys()]).slice(0, 2 * K);
  const pz = { w: W, h: H, pairs: [] };
  for (let c = 0; c < K; c++) pz.pairs.push([cells[2 * c], cells[2 * c + 1]]);
  const b = brute(pz);
  const s = mod.countSolutions(pz, 1e9).count;
  n++;
  if (b !== s) { bad++; console.log('MISMATCH', JSON.stringify(pz), 'brute', b, 'solver', s); }
  if (b === 0) none++; else if (b === 1) uniq++; else multi++;
}
console.log(`checked ${n} random puzzles (3-5 x 3-4, 2-4 pairs): ${none} unsolvable, ${uniq} unique, ${multi} multiple; mismatches ${bad}`);
if (bad) process.exit(1);
// generated easy puzzles: brute force must also find exactly one solution
{
  let ok = 0, t0 = Date.now();
  for (let s = 0; s < 40; s++) {
    const pz = mod.generate('bf-' + s, 1);
    const b = brute({ w: pz.w, h: pz.h, pairs: pz.pairs });
    if (b === 1) ok++; else console.log('NOT UNIQUE by brute force', s, b);
  }
  console.log(`brute force confirms uniqueness of ${ok}/40 generated difficulty-1 puzzles (${Date.now() - t0} ms)`);
  if (ok !== 40) process.exit(1);
}
