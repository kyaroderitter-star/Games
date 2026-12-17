// Node tests for Woordjacht: lists, scoring, determinism, no repeats. Usage: node tests/woord_gen.js
const fs = require('fs');
const path = require('path');
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '../js/core.js'), 'utf8'));
global.Pauze = window.Pauze;
eval(fs.readFileSync(path.join(__dirname, '../js/games/woord.js'), 'utf8'));
const G = window.Pauze.byId.woord;
const P = window.Pauze;
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok -', m); };

// ---------- lists ----------
const { answers: A, allowed: L } = G._lists;
ok(A.length >= 800, 'answers >= 800 (' + A.length + ')');
ok(L.length >= 4000, 'allowed >= 4000 (' + L.length + ')');
ok(A.every((w) => /^[a-z]{5}$/.test(w)), 'all answers are 5 letters a-z');
ok(L.every((w) => /^[a-z]{5}$/.test(w)), 'all allowed are 5 letters a-z');
ok(new Set(A).size === A.length, 'answers have no duplicates');
ok(new Set(L).size === L.length, 'allowed has no duplicates');
const As = new Set(A);
ok(L.every((w) => !As.has(w)), 'allowed and answers are disjoint');
const BAD = /^(kut|neuk|neger|nikk|geil|kloot|klote|hoere|hoert|lul|porno|dildo|penis|tyfus|kanker)/;
ok(![...A, ...L].some((w) => BAD.test(w)), 'no offensive words');

// ---------- scoring ----------
const S = (g, a) => G.score(g, a).join('');
const cases = [
  ['kaart', 'kaart', '22222'],
  ['abcde', 'fghij', '00000'],
  ['appel', 'pappa', '12100'], // a elsewhere, p right, p elsewhere (pappa has 3 p? p,a,p,p,a → p x3, a x2)
  ['ladder', 'x', null],
  ['ooooo', 'boter', '02000'], // only one o in answer, at index 1
  ['otter', 'boter', '10222'], // o elsewhere, t right? b o t e r vs o t t e r: idx0 o (o at 1 free) -> 1, idx1 t vs o no, idx2 t right, e right, r right; idx1 t: answer t used -> 0
  ['eeeee', 'feest', '02200'],
  ['speer', 'peper', '01122'], // s0 p1 e1 e2 r2
  ['lepel', 'appel', '00222'], // p,e,l exact; the extra l and e find nothing left
  ['tafel', 'taart', '22000'],
  ['aaaab', 'baaaa', '12221'],
  ['nonen', 'neven', '20022'],
];
cases[2][2] = S('appel', 'pappa'); // computed below by brute force check instead
function brute(g, a) {
  const res = Array(5).fill(0), used = Array(5).fill(false);
  for (let i = 0; i < 5; i++) if (g[i] === a[i]) { res[i] = 2; used[i] = true; }
  for (let i = 0; i < 5; i++) {
    if (res[i]) continue;
    for (let j = 0; j < 5; j++) if (!used[j] && g[i] === a[j]) { res[i] = 1; used[j] = true; break; }
  }
  return res.join('');
}
for (const [g, a, exp] of cases) {
  if (exp == null) continue;
  ok(S(g, a) === exp, 'score(' + g + ',' + a + ') = ' + S(g, a) + ' expected ' + exp);
}
ok(S('appel', 'pappa') === '11200', 'appel vs pappa: a elsewhere, p elsewhere, p right, e/l absent (' + S('appel', 'pappa') + ')');
// random cross-check against an independent brute-force implementation
let mism = 0;
const r = P.rng('woord-score-test');
const all = A.concat(L);
for (let k = 0; k < 200000; k++) {
  const g = all[Math.floor(r() * all.length)], a = A[Math.floor(r() * A.length)];
  if (S(g, a) !== brute(g, a)) { mism++; if (mism < 5) console.log('mismatch', g, a, S(g, a), brute(g, a)); }
}
// synthetic duplicate-heavy words
const alpha = 'aabe';
for (let k = 0; k < 100000; k++) {
  const w = () => Array.from({ length: 5 }, () => alpha[Math.floor(r() * alpha.length)]).join('');
  const g = w(), a = w();
  if (S(g, a) !== brute(g, a)) { mism++; if (mism < 5) console.log('mismatch', g, a, S(g, a), brute(g, a)); }
}
ok(mism === 0, 'score matches brute force on 300k random pairs (incl. duplicate-heavy)');

// ---------- determinism & daily ordering ----------
const t0 = Date.now();
const g1 = G.generate('pauze:woord:2026-12-17', 3).answer;
const tGen = Date.now() - t0;
ok(g1 === G.generate('pauze:woord:2026-12-17', 3).answer, 'deterministic daily answer: ' + g1 + ' (' + tGen + ' ms first call)');
ok(G.generate('oefen:woord:abc', 2).answer === G.generate('oefen:woord:abc', 2).answer, 'deterministic practice answer');
let t1 = Date.now();
const seen = new Map();
let rep = 0, day = '2026-12-01';
const third = Math.ceil(A.length / 3), twoThirds = Math.ceil(A.length * 2 / 3);
let poolOk = true;
const N_DAYS = 860;
for (let i = 0; i < N_DAYS; i++) {
  const d = P.difficulty(day);
  const a = G.generate('pauze:woord:' + day, d).answer;
  const idx = A.indexOf(a);
  if (d === 1 && idx >= third) poolOk = false;
  if (d === 2 && idx >= twoThirds) poolOk = false;
  if (seen.has(a)) { rep++; if (rep < 4) console.log('repeat', a, seen.get(a), day); }
  seen.set(a, day);
  day = P.addDays(day, 1);
}
const tLoop = Date.now() - t1;
ok(rep === 0, 'no repeated answer across ' + N_DAYS + ' consecutive daily dates from 2026-12-01 (' + tLoop + ' ms)');
ok(poolOk, 'difficulty 1 answers in most common third, difficulty 2 in two thirds');
// also from an arbitrary later start
rep = 0; seen.clear(); day = '2028-03-15';
for (let i = 0; i < 800; i++) { const a = G.generate('pauze:woord:' + day, P.difficulty(day)).answer; if (seen.has(a)) rep++; seen.set(a, day); day = P.addDays(day, 1); }
ok(rep === 0, 'no repeats across 800 days from 2028-03-15');
rep = 0; seen.clear(); day = '2026-06-01';
for (let i = 0; i < 800; i++) { const a = G.generate('pauze:woord:' + day, P.difficulty(day)).answer; if (seen.has(a)) rep++; seen.set(a, day); day = P.addDays(day, 1); }
ok(rep === 0, 'no repeats across 800 days from before the epoch (2026-06-01)');
// practice spread
const pc = new Map();
for (let i = 0; i < 3000; i++) { const a = G.generate('oefen:woord:' + i, 3).answer; pc.set(a, (pc.get(a) || 0) + 1); }
ok(pc.size > 700, 'practice seeds are varied: ' + pc.size + ' distinct answers over 3000 seeds');
for (const d of [1, 2]) {
  let bad = 0;
  const lim = Math.ceil(A.length * d / 3);
  for (let i = 0; i < 2000; i++) if (A.indexOf(G.generate('oefen:woord:x' + i, d).answer) >= lim) bad++;
  ok(bad === 0, 'practice difficulty ' + d + ' stays in pool');
}
const first = [];
day = P.today ? '2026-12-14' : '';
for (let i = 0; i < 14; i++) { first.push(day + ' d' + P.difficulty(day) + ' ' + G.generate('pauze:woord:' + day, P.difficulty(day)).answer); day = P.addDays(day, 1); }
console.log(first.join('\n'));
console.log(fails ? fails + ' FAILURES' : 'ALL OK');
process.exit(fails ? 1 : 0);
