// Pixel library check: widths, uniqueness, line-solvability, difficulty pools.
// Usage: node tests/pixel_lib.js
const fs = require('fs'), path = require('path');
global.window = global;
eval(fs.readFileSync(path.join(__dirname, '../js/core.js'), 'utf8'));
eval(fs.readFileSync(path.join(__dirname, '../js/games/pixel.js'), 'utf8'));
const g = window.Pauze.byId.pixel, L = g._logic;
let fail = 0;
const bad = (m) => { fail++; console.log('FAIL', m); };
const names = new Set();
let n10 = 0, n15 = 0;
for (const pic of L.PICS) {
  if (pic.w !== pic.h || (pic.w !== 10 && pic.w !== 15)) bad(pic.name + ' size ' + pic.w + 'x' + pic.h);
  if (pic.rows.some((r) => r.length !== pic.w)) bad(pic.name + ' ragged rows ' + pic.rows.map((r) => r.length));
  for (const ch of pic.rows.join('')) if (ch !== '.' && !L.PAL[ch]) bad(pic.name + ' unknown colour ' + ch);
  if (pic.opt.alt) for (const c of pic.opt.alt.split(':')[1].split(',')) if (!L.PAL[c]) bad(pic.name + ' alt colour ' + c);
  const key = pic.name + pic.w;
  if (names.has(key)) bad('duplicate ' + key);
  names.add(key);
  pic.w === 10 ? n10++ : n15++;
  const pz = L.picPuzzle(pic);
  const t0 = performance.now();
  const n = L.countSolutions(pz);
  const lr = L.lineRounds(pz);
  const ms = performance.now() - t0;
  const pzm = L.picPuzzle(pic, true);
  const nm = L.countSolutions(pzm);
  if (n !== 1 || nm !== 1) bad(pic.name + ' (' + pic.w + ') solutions=' + n + ' mirrored=' + nm);
  else if (!lr) console.log('note', pic.name, 'unique but needs guessing');
  if (process.argv[2] === '-v') console.log(pic.name.padEnd(20), pic.w, 'sol', n, 'rounds', lr, ms.toFixed(1) + 'ms');
}
const pools = L.pools();
console.log('pictures:', L.PICS.length, '(10x10:', n10 + ', 15x15:', n15 + ')', 'pools:', [1, 2, 3].map((d) => d + '=' + pools[d].length).join(' '));
if (L.PICS.length < 80) bad('need at least 80 pictures');
console.log(fail ? fail + ' FAILURES' : 'ALL OK');
process.exit(fail ? 1 : 0);
