// Headless balance check for Bureautennis: a human-like bot plays the CPU ladder.
// node tests/tennis_sim.js [matchesPerLevel]
const fs = require('fs'), path = require('path');
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '../js/core.js'), 'utf8'));
let mod; window.Pauze.register = (g) => (mod = g);
eval(fs.readFileSync(path.join(__dirname, '../js/games/tennis.js'), 'utf8'));
const { createMatch } = mod._sim;
const M = +process.argv[2] || 150;
const A = 100, SIDE = 11, BR = 1.9, LO = SIDE + BR, HI = A - SIDE - BR;
function botFactory(skill) {
  // skill: {react, err, keyboard}
  let plan = 0, goal = 50, errS = 0, lastDir = 0, aim = 0;
  return (m, dt) => {
    const b = m.ball;
    if (m.phase === 'play' && b.vu < 0) {
      if (lastDir >= 0) {
        plan = skill.react;
        const g = Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random());
        const sp = Math.hypot(b.vu, b.vv) / (m.speedBase || Math.hypot(b.vu, b.vv));
        errS = g * skill.err * Math.pow(Math.hypot(b.vu, b.vv) / ((m.faceC() - m.faceP()) / 1.1), 1.2);
        aim = skill.smart ? (m.cpu.v > 50 ? 1 : -1) * (4 + Math.random() * 5) : (Math.random() * 2 - 1) * 7;
      }
      lastDir = -1;
      plan -= dt;
      if (plan <= 0) {
        plan = 0.12;
        const t = (m.faceP() + BR - b.u) / b.vu;
        let x = b.v + b.vv * t - LO; const w = HI - LO;
        x = ((x % (2 * w)) + 2 * w) % (2 * w); if (x > w) x = 2 * w - x;
        goal = LO + x + errS + aim;
      }
    } else { lastDir = 1; if (m.phase !== 'serve') goal = 50; }
    return { target: goal, dir: 0, serve: false };
  };
}
function play(level, skill, Lu, fc, fp) {
  const m = createMatch(Lu, level, { fc, fp });
  const bot = botFactory(skill);
  const dt = 1 / 120;
  let t = 0, hits = 0, rallies = 0;
  while (m.phase !== 'done' && t < 600) {
    const ev = m.step(dt, bot(m, dt));
    for (const e of ev) { if (e.type === 'hit') hits++; if (e.type === 'point') rallies++; }
    t += dt;
  }
  return { win: m.winner === 0, t, hits, rallies, score: m.score };
}
for (const [label, Lu, fc, fp] of [['wide 16:9', 177.8, 0.08, 0.08], ['phone 3:4', 133.3, 0.13, 0.06]]) {
  console.log('== ' + label);
  for (const [sname, skill] of [['casual', { react: 0.24, err: 6 }], ['good', { react: 0.18, err: 4 }], ['smart', { react: 0.18, err: 4, smart: true }]]) {
    let line = sname.padEnd(7);
    for (let lv = 0; lv < 11; lv++) {
      let w = 0, tt = 0, hh = 0, rr = 0;
      for (let i = 0; i < M; i++) { const r = play(lv, skill, Lu, fc, fp); if (r.win) w++; tt += r.t; hh += r.hits; rr += r.rallies; }
      line += ` L${lv + 1}:${Math.round((w / M) * 100)}%/${Math.round(tt / M)}s/${(hh / rr).toFixed(1)}h`;
    }
    console.log(line);
  }
}
// CPU return reliability: a near-perfect wall (no error) feeds random-angle shots; how often does each CPU miss?
console.log('== CPU miss rate per return (perfect feeder with random angles), wide / phone');
for (const [Lu, fc, fp] of [[177.8, 0.08, 0.08], [133.3, 0.13, 0.06]]) {
  let line = '';
  for (let lv = 0; lv < 11; lv++) {
    let att = 0, miss = 0;
    for (let i = 0; i < 40; i++) {
      const m = createMatch(Lu, lv, { fc, fp });
      const bot = botFactory({ react: 0.05, err: 0 });
      let t = 0;
      while (m.phase !== 'done' && t < 400) {
        const ev = m.step(1 / 120, bot(m, 1 / 120));
        for (const e of ev) { if (e.type === 'hit' && e.who === 0) att++; if (e.type === 'point' && e.who === 0) miss++; }
        t += 1 / 120;
      }
    }
    line += ` L${lv + 1}:${((miss / att) * 100).toFixed(1)}%`;
  }
  console.log(line);
}
