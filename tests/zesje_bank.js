// Offline search for Zesje hard templates (puzzles that need pairs/pointing).
// Usage: node tests/zesje_bank.js <sym> <seconds> > out.txt   (prints one 36-digit givens string per line)
global.window = {};
require('../js/core.js');
require('../js/games/zesje.js');
const g = window.Pauze.byId.zesje, P = window.Pauze, I = g._internals;
const sym = process.argv[2] || 'none', secs = +process.argv[3] || 30, tag = process.argv[4] || '';
const orb = I.orbits(sym);
const t0 = Date.now(), found = new Set();
let s = 0;
while (Date.now() - t0 < secs * 1000) {
  const r = P.rng('bank:' + tag + sym + ':' + s++);
  const sol = I.fullGrid(r);
  const gg = sol.slice();
  // unique-only removal to a minimal puzzle
  for (const o of P.shuffle(r, orb)) { for (const j of o) gg[j] = 0; if (I.countSolutions(gg, 2) !== 1) for (const j of o) gg[j] = sol[j]; }
  let gr = I.grade(gg);
  if (!gr.ok) {
    // stuck even with triples: add clues back until it becomes solvable, hoping it still needs pairs
    for (const o of P.shuffle(r, orb)) {
      if (gg[o[0]]) continue;
      for (const j of o) gg[j] = sol[j];
      gr = I.grade(gg);
      if (gr.ok) break;
      for (const j of o) gg[j] = 0;
    }
  }
  if (gr.ok && gr.l2 + gr.l3 >= 1) {
    // re-minimise while still logically solvable
    for (const o of P.shuffle(r, orb)) { if (!gg[o[0]]) continue; for (const j of o) gg[j] = 0; const g2 = I.grade(gg); if (!(g2.ok && g2.l2 + g2.l3 >= 1)) for (const j of o) gg[j] = sol[j]; }
    const key = I.canon(gg);
    if (!found.has(key)) { found.add(key); console.log(gg.join('')); }
  }
}
console.error(sym, 'attempts', s, 'found', found.size);
