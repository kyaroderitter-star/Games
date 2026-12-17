// Authoring tool: makes every library picture solvable by line logic alone (=> unique)
// by flipping as few, visually cheap pixels as possible. Rewrites js/games/pixel.js in place
// and prints a before/after diff for review. Usage: node tests/pixel_fix.js [--dry]
const fs = require('fs'), path = require('path');
const FILE = path.join(__dirname, '../js/games/pixel.js');
global.window = global;
eval(fs.readFileSync(path.join(__dirname, '../js/core.js'), 'utf8'));
eval(fs.readFileSync(FILE, 'utf8'));
const L = window.Pauze.byId.pixel._logic;
const dry = process.argv.includes('--dry');

function undetermined(w, h, rows) {
  const sol = new Int8Array(w * h);
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) sol[r * w + c] = rows[r][c] !== '.' ? 1 : 0;
  const cl = L.cluesOf(w, h, sol);
  const g = new Int8Array(w * h);
  const res = L.propagate({ w, h, rows: cl.rows, cols: cl.cols }, g);
  const u = [];
  for (let i = 0; i < w * h; i++) if (!g[i]) u.push(i);
  return u;
}
function fix(pic) {
  const { w, h } = pic;
  let rows = pic.rows.map((r) => r.split(''));
  const flips = [];
  for (let step = 0; step < 8; step++) {
    const u = undetermined(w, h, rows.map((r) => r.join('')));
    if (!u.length) return { rows: rows.map((r) => r.join('')), flips };
    const cand = new Set();
    for (const i of u) {
      const y = Math.floor(i / w), x = i % w;
      for (const [dy, dx] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const yy = y + dy, xx = x + dx;
        if (yy >= 0 && yy < h && xx >= 0 && xx < w) cand.add(yy * w + xx);
      }
    }
    let best = null;
    for (const i of cand) {
      const y = Math.floor(i / w), x = i % w;
      const was = rows[y][x];
      const nb = {};
      let filledN = 0, tot = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dy && !dx) continue;
        const yy = y + dy, xx = x + dx;
        if (yy < 0 || yy >= h || xx < 0 || xx >= w) continue;
        tot++;
        const ch = rows[yy][xx];
        if (ch !== '.') { filledN++; nb[ch] = (nb[ch] || 0) + (dy && dx ? 1 : 2); }
      }
      let now;
      if (was === '.') { const ks = Object.keys(nb).sort((a, b) => nb[b] - nb[a]); now = ks[0] || 'k'; }
      else now = '.';
      const penalty = was === '.' ? tot - filledN : filledN;
      rows[y][x] = now;
      const u2 = undetermined(w, h, rows.map((r) => r.join(''))).length;
      rows[y][x] = was;
      const score = u2 * 3 + penalty;
      if (!best || score < best.score) best = { i, now, was, score, u2 };
    }
    const y = Math.floor(best.i / w), x = best.i % w;
    rows[y][x] = best.now;
    flips.push(`(${y},${x}) ${best.was}->${best.now}`);
  }
  return null;
}
let src = fs.readFileSync(FILE, 'utf8');
let changed = 0;
for (const pic of L.PICS) {
  if (!undetermined(pic.w, pic.h, pic.rows).length) continue;
  const res = fix(pic);
  if (!res) { console.log('COULD NOT FIX', pic.name); continue; }
  console.log(pic.name, res.flips.join(', '));
  for (let r = 0; r < pic.h; r++) console.log('  ' + pic.rows[r] + '   ' + res.rows[r] + (pic.rows[r] !== res.rows[r] ? '  <' : ''));
  const from = "'" + pic.name + "', '" + pic.rows.join('/') + "'";
  const to = "'" + pic.name + "', '" + res.rows.join('/') + "'";
  if (!src.includes(from)) { console.log('  (source not found)'); continue; }
  src = src.replace(from, to);
  changed++;
}
if (!dry && changed) fs.writeFileSync(FILE, src);
console.log(changed + ' pictures ' + (dry ? 'would be ' : '') + 'updated');
