// node tests/duo_stats.js — retry/fallback statistics and worst-case timing over many seeds
const path = require('path');
global.window = {};
require(path.join(__dirname, '../js/core.js'));
require(path.join(__dirname, '../js/games/duo.js'));
const g = window.Pauze.byId.duo;
const N = +process.argv[2] || 1000;
for (const d of [1, 2, 3]) {
  let fb = 0, max = 0;
  for (let k = 0; k < N; k++) {
    const t0 = Date.now();
    const pz = g.generate('2027-' + k + ':duo', d);
    max = Math.max(max, Date.now() - t0);
    if (pz.givens.every((v) => v >= 0)) fb++;
  }
  console.log(`d${d}: ${N} seeds, fallbacks ${fb}, max ${max} ms`);
}
