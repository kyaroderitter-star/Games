// node tests/kernwoord-content.js — content, matching and determinism checks for Kernwoord.
global.window = {};
require('../js/core.js');
global.Pauze = window.Pauze;
require('../js/games/kernwoord.js');
const P = window.Pauze;
const g = P.byId.kernwoord;
const { tiers, all, words, stem } = g._data;

let fails = 0;
const fail = (m) => { fails++; console.log('FAIL', m); };
const ok = (c, m) => { if (!c) fail(m); };

// ---------- structure ----------
ok(all.length >= 300, 'at least 300 categories, got ' + all.length);
for (const t of [1, 2, 3]) ok(tiers[t].length >= 100, 'tier ' + t + ' has >= 100, got ' + tiers[t].length);
const answers = new Set();
for (const c of all) {
  const tag = '[' + c.answer + ']';
  ok(c.clues.length === 5, tag + ' has 5 clues');
  ok(new Set(c.clues.map((x) => x.toLowerCase())).size === 5, tag + ' clues unique');
  ok(c.clues.every((x) => x && x.length <= 26), tag + ' clue lengths');
  ok(!answers.has(c.answer.toLowerCase()), tag + ' duplicate answer');
  answers.add(c.answer.toLowerCase());
  ok(c.variants.length >= 1, tag + ' has variants');
  ok(words(c.key).join('').length >= 2 && c.key.length <= 22, tag + ' key "' + c.key + '" usable for the hint');
  ok(c.answer.length <= 48, tag + ' answer short enough');
  // no clue may give the answer away literally
  for (const cl of c.clues) {
    const cw = words(cl).map(stem);
    for (const v of c.variants) {
      const vw = words(v).map(stem);
      const hit = vw.length && cw.join(' ').split(' ').some((_, i, arr) => vw.every((x, j) => arr[i + j] === x));
      if (hit) fail(tag + ' clue "' + cl + '" contains variant "' + v + '"');
    }
  }
}

// ---------- matching ----------
let nVar = 0;
for (const c of all) {
  ok(g.match(c.answer, c), 'own answer matches: ' + c.answer);
  ok(g.match(c.key, c), 'key alone matches: ' + c.key + ' for ' + c.answer);
  ok(g.match(c.answer.toUpperCase() + '!', c), 'shouting matches: ' + c.answer);
  for (const v of c.variants) { nVar++; ok(g.match(v, c), 'variant matches: ' + v + ' for ' + c.answer); }
  ok(g.match('het zijn ' + c.key, c), 'phrase with key matches ' + c.answer);
  // typo tolerance for long keys
  if (c.key.length >= 6) {
    const typo = c.key.slice(0, 2) + c.key[3] + c.key[2] + c.key.slice(4); // swap is 2 edits; use a substitution instead
    const sub = c.key.slice(0, 3) + (c.key[3] === 'x' ? 'y' : 'x') + c.key.slice(4);
    ok(g.match(sub, c), 'one-letter typo matches: ' + sub + ' for ' + c.answer);
    void typo;
  }
  // none of the clues themselves is accepted as the answer
  for (const cl of c.clues) if (g.match(cl, c)) fail('clue accepted as answer: "' + cl + '" for ' + c.answer);
}
// generic / obviously wrong answers
const generic = ['dingen', 'iets', 'spullen', 'woorden', 'weet ik niet', 'geen idee', 'xyz', '', '???', 'ja', 'nee', 'alles', 'eten en drinken'];
for (const c of all) for (const w of generic) if (g.match(w, c)) fail('generic "' + w + '" accepted for ' + c.answer);

// a specific spot check list
const spot = [
  ['Dingen met een sleutel', 'dingen met sleutels', true], ['Dingen met een sleutel', 'sloten', false],
  ['Fruit', 'fruitsoorten', true], ['Fruit', 'groente', false],
  ['Planeten', 'planeeten', true], ['Planeten', 'sterren', false],
  ['Woorden met een dier erin', 'er zit een dier in', true], ['Woorden met een dier erin', 'groente', false],
  ['Met ‘zee’ ervoor', 'zee', true], ['Met ‘zee’ ervoor', 'alles met zee ervoor', true], ['Met ‘zee’ ervoor', 'water', false],
  ['E-mail', 'e-mail', true], ['E-mail', 'e mails', true], ['Auto-onderdelen', 'auto onderdelen', true], ['Auto-onderdelen', "auto's", true],
  ['Kantoorartikelen', 'kantoorartikelen', true], ['Kantoorartikelen', 'kantor artikelen', true],
  ['Nederlandse provincies', 'provincie', true], ['Nederlandse provincies', 'steden', false],
  ['Met ‘hand’ ervoor', 'met tand ervoor', false], ['Dingen met een kop', 'dingen met een dop', false], ['Dingen met tanden', 'landen', false],
  ['Kleuren', 'kleren', false], ['Bomen', 'boten', false], ['Fietsonderdelen', 'iets', false],
  ['Priemgetallen', 'priemgetallen', true], ['Priemgetallen', 'oneven getallen', false],
];
const byAns = Object.fromEntries(all.map((c) => [c.answer, c]));
for (const [a, guess, exp] of spot) {
  ok(byAns[a], 'spot category exists: ' + a);
  if (byAns[a]) ok(g.match(guess, byAns[a]) === exp, 'spot: "' + guess + '" for ' + a + ' should be ' + exp);
}

// cross collisions: another category's official answer accepted here
const allowed = new Set([
  // the other answer literally contains this category's keyword; harmless
]);
const coll = [];
for (const a of all) for (const b of all) if (a !== b && g.match(b.answer, a)) coll.push(a.answer + '  <=  ' + b.answer);
console.log('cross collisions (other answer accepted):', coll.length);
for (const c of coll) if (!allowed.has(c)) console.log('   ', c);

// ---------- determinism + daily rotation ----------
const t0 = Date.now();
for (let i = 0; i < 2000; i++) g.generate('oefen:kernwoord:' + i, 1 + (i % 3));
const dt = Date.now() - t0;
ok(dt < 400, '2000 generates < 400ms (' + dt + 'ms)');
for (const t of [1, 2, 3]) {
  const seen = new Map();
  let d = '2026-12-01';
  for (let i = 0; i < 100; i++) {
    const s = 'pauze:kernwoord:' + d;
    const a = g.generate(s, t).category.answer;
    ok(g.generate(s, t).category.answer === a, 'deterministic ' + s);
    if (seen.has(a)) fail('tier ' + t + ' repeat within 100 days: ' + a + ' on ' + seen.get(a) + ' and ' + d);
    seen.set(a, d);
    d = P.addDays(d, 1);
  }
  ok(seen.size === 100, 'tier ' + t + ' has 100 different answers in 100 days');
}
// the real schedule (difficulty by weekday) for a year: no repeats within 100 days
{
  let d = '2026-12-01';
  const last = new Map();
  for (let i = 0; i < 365; i++) {
    const a = g.generate('pauze:kernwoord:' + d, P.difficulty(d)).category.answer;
    if (last.has(a) && i - last.get(a) < 100) fail('schedule repeat within 100 days: ' + a + ' on ' + d);
    last.set(a, i);
    d = P.addDays(d, 1);
  }
}
// practice seeds vary
const practice = new Set();
for (let i = 0; i < 200; i++) practice.add(g.generate('oefen:kernwoord:x' + i, 2).category.answer);
ok(practice.size > 60, 'practice variety ' + practice.size);
// same seed, same result across calls (fresh rng each time)
ok(g.generate('oefen:kernwoord:abc', 3).category.answer === g.generate('oefen:kernwoord:abc', 3).category.answer, 'practice deterministic');

console.log('categories:', all.length, 'tiers:', [1, 2, 3].map((t) => tiers[t].length).join('/'), 'variants checked:', nVar, 'generate x2000:', dt + 'ms');
console.log(fails ? fails + ' FAILURES' : 'ALL OK');
process.exit(fails ? 1 : 0);
