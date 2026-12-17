// Node test for Rekensprint sums. Usage: node tests/reken_sums.js
const fs = require('fs');
const path = require('path');
global.window = global;
eval(fs.readFileSync(path.join(__dirname, '../js/core.js'), 'utf8'));
eval(fs.readFileSync(path.join(__dirname, '../js/games/reken.js'), 'utf8'));
const { makeSum, tierOf, pointsFor } = window.Pauze.byId.reken._sum;
let fail = 0;
const evalQ = (q) => {
  const js = q.replace(/\u00d7/g, '*').replace(/\u00f7/g, '/').replace(/\u2212/g, '-');
  if (!/^[0-9+\-*/ ]+$/.test(js)) throw new Error('bad chars ' + q);
  return Function('return (' + js + ')')();
};
for (let t = 0; t <= 8; t++) {
  const seen = new Set();
  let maxA = 0, maxLen = 0, ops = {};
  for (let k = 0; k < 20000; k++) {
    const s = makeSum(t, Math.random);
    const v = evalQ(s.q);
    if (v !== s.a || !Number.isInteger(s.a) || s.a < 0) { fail++; if (fail < 10) console.log('FAIL tier', t, s); }
    if (String(s.a).length > 4) { fail++; console.log('FAIL answer too long', s); }
    seen.add(s.q);
    maxA = Math.max(maxA, s.a);
    maxLen = Math.max(maxLen, s.q.length);
    for (const o of s.q.match(/[+\u2212\u00d7\u00f7]/g)) ops[o] = (ops[o] || 0) + 1;
  }
  const ex = [0, 1, 2].map(() => { const s = makeSum(t, Math.random); return s.q + ' = ' + s.a; }).join('   ');
  console.log(`tier ${t}: ${seen.size} distinct sums, max answer ${maxA}, longest "${maxLen}" chars, ops ${JSON.stringify(ops)}  e.g. ${ex}`);
}
console.log('tier(streak,correct):', [[0, 0], [3, 3], [9, 9], [15, 20], [24, 30], [40, 60]].map(([s, c]) => `${s},${c}->${tierOf(s, c)}`).join(' '));
console.log('points tier0 s0', pointsFor(0, 0), 'tier8 s20', pointsFor(8, 20));
console.log(fail ? fail + ' FAILURES' : 'ALL OK');
process.exitCode = fail ? 1 : 0;
