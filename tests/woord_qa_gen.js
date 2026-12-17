// Independent QA checks for Woordjacht (node). Does not reuse the game's scorer.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
function load() {
  const win = {};
  const fn = new Function('window', fs.readFileSync(path.join(ROOT, 'js/core.js'), 'utf8') + '\n' +
    'var Pauze = window.Pauze;\n' + fs.readFileSync(path.join(ROOT, 'js/games/woord.js'), 'utf8'));
  fn(win);
  return win.Pauze;
}
const P = load();
const g = P.byId.woord;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok - ' : 'FAIL - ') + m); if (!c) fails++; };

// --- reference feedback: per letter counting, written differently (greedy by letter) ---
function ref(guess, ans) {
  const out = Array(5).fill(0);
  const letters = new Set(guess);
  for (const L of letters) {
    const gi = [...guess].map((c, i) => (c === L ? i : -1)).filter((i) => i >= 0);
    const ai = [...ans].map((c, i) => (c === L ? i : -1)).filter((i) => i >= 0);
    let budget = ai.length;
    for (const i of gi) if (ans[i] === L) { out[i] = 2; budget--; }
    for (const i of gi) if (ans[i] !== L && budget > 0) { out[i] = 1; budget--; }
  }
  return out;
}
const cases = [
  ['lepel', 'appel', [0, 0, 2, 2, 2]], ['eeeee', 'appel', [0, 0, 0, 2, 0]], ['peper', 'appel', [1, 0, 2, 2, 0]],
  ['kaart', 'taart', [0, 2, 2, 2, 2]], ['aaaaa', 'taart', [0, 2, 2, 0, 0]], ['ataat', 'taart', [1, 1, 2, 0, 2]],
  ['stoel', 'toets', [1, 1, 1, 1, 0]], ['eeuwe', 'deken', [1, 2, 0, 0, 0]], ['lolly', 'molen', [0, 2, 2, 0, 0]],
];
for (const [gu, an, exp] of cases) ok(JSON.stringify(g.score(gu, an)) === JSON.stringify(exp) && JSON.stringify(ref(gu, an)) === JSON.stringify(exp), 'score(' + gu + ',' + an + ') = ' + exp.join(''));
const A = g._lists.answers, L = g._lists.allowed;
const all = A.concat(L);
let mism = 0;
const r = P.rng('qa');
for (let i = 0; i < 200000; i++) {
  const a = A[Math.floor(r() * A.length)];
  // bias towards repeated letters: half the time build a guess from the answer's letters
  const gu = i % 2 ? all[Math.floor(r() * all.length)] : Array.from({ length: 5 }, () => a[Math.floor(r() * 5)]).join('');
  if (JSON.stringify(g.score(gu, a)) !== JSON.stringify(ref(gu, a))) mism++;
}
ok(mism === 0, '200000 random feedback pairs match independent reference (' + mism + ' mismatches)');

// --- list sanity ---
ok(A.every((w) => /^[a-z]{5}$/.test(w)) && L.every((w) => /^[a-z]{5}$/.test(w)), 'all entries are 5 letters a-z');
ok(new Set(A).size === A.length && new Set(L).size === L.length, 'no duplicates inside lists');
ok(!A.some((w) => new Set(L).has(w)), 'no overlap answers/allowed');
ok(A.length >= 800 && L.length >= 4000, 'sizes ' + A.length + ' / ' + L.length);

// --- daily: no repeats over long consecutive ranges, from several starts ---
function dailyRun(start, n) {
  const seen = new Map(); let rep = null; const out = [];
  for (let i = 0; i < n; i++) {
    const d = P.addDays(start, i);
    const ans = g.generate('pauze:woord:' + d, P.difficulty(d)).answer;
    out.push(ans);
    if (seen.has(ans) && !rep) rep = d + ' repeats ' + seen.get(ans);
    seen.set(ans, d);
  }
  return { rep, out };
}
for (const s of ['2026-12-01', '2026-12-17', '2027-06-30', '2029-02-28', '2026-01-01', '2031-10-26']) {
  const { rep } = dailyRun(s, 850);
  ok(!rep, 'no repeat in 850 consecutive days from ' + s + (rep ? ' (' + rep + ')' : ''));
}
// difficulty pools: easy answers among most common third, medium among two thirds
let poolBad = 0;
for (let i = 0; i < 900; i++) {
  const d = P.addDays('2026-12-01', i); const df = P.difficulty(d);
  const idx = A.indexOf(g.generate('pauze:woord:' + d, df).answer);
  if (idx < 0 || (df === 1 && idx >= A.length / 3) || (df === 2 && idx >= A.length * 2 / 3)) poolBad++;
}
ok(poolBad === 0, 'daily answers respect difficulty pools over 900 days');
// variety: consecutive days differ in letters
const { out } = dailyRun('2026-12-01', 60);
let same = 0; for (let i = 1; i < out.length; i++) if (out[i] === out[i - 1]) same++;
ok(same === 0, 'consecutive days differ; first two weeks: ' + out.slice(0, 14).join(' '));

// --- determinism across a fresh node process ---
const script = "const fs=require('fs');const w={};new Function('window',fs.readFileSync('" + path.join(ROOT, 'js/core.js') + "','utf8')+';var Pauze=window.Pauze;'+fs.readFileSync('" + path.join(ROOT, 'js/games/woord.js') + "','utf8'))(w);" +
  "const g=w.Pauze.byId.woord;const o=[];for(let i=0;i<300;i++){const d=w.Pauze.addDays('2026-12-01',i);o.push(g.generate('pauze:woord:'+d,w.Pauze.difficulty(d)).answer);for(const df of [1,2,3])o.push(g.generate('oefen:woord:s'+i,df).answer);}console.log(o.join(','));";
const a1 = execFileSync('node', ['-e', script]).toString().trim();
const a2 = execFileSync('node', ['-e', script], { env: { ...process.env, TZ: 'Pacific/Kiritimati' } }).toString().trim();
const a3 = execFileSync('node', ['-e', script], { env: { ...process.env, TZ: 'America/Los_Angeles' } }).toString().trim();
const loc = [];
for (let i = 0; i < 300; i++) { const d = P.addDays('2026-12-01', i); loc.push(g.generate('pauze:woord:' + d, P.difficulty(d)).answer); for (const df of [1, 2, 3]) loc.push(g.generate('oefen:woord:s' + i, df).answer); }
ok(a1 === loc.join(',') && a2 === a1 && a3 === a1, 'identical across fresh processes and time zones (1200 puzzles)');

// --- practice: pools and variety per difficulty (200+ seeds each) ---
for (const df of [1, 2, 3]) {
  const s = new Set(); let out = 0;
  for (let i = 0; i < 400; i++) { const w = g.generate('oefen:woord:' + P.randomSeed(), df).answer; s.add(w); if (A.indexOf(w) >= Math.ceil(A.length * df / 3)) out++; }
  ok(out === 0 && s.size > 150, 'practice d' + df + ': 400 seeds -> ' + s.size + ' distinct, all in pool');
}
// --- timing ---
let worst = 0;
for (let i = 0; i < 3000; i++) { const t = process.hrtime.bigint(); g.generate(i % 2 ? 'pauze:woord:' + P.addDays('2026-12-01', i) : 'x' + i, 1 + (i % 3)); worst = Math.max(worst, Number(process.hrtime.bigint() - t) / 1e6); }
ok(worst < 50, 'worst generate time over 3000 calls: ' + worst.toFixed(2) + ' ms (first call builds the order)');
// solve
ok(g.solve(g.generate('pauze:woord:2026-12-17', 2)) === g.generate('pauze:woord:2026-12-17', 2).answer, 'solve returns answer');
console.log(fails ? fails + ' FAILED' : 'ALL OK');
process.exit(fails ? 1 : 0);
