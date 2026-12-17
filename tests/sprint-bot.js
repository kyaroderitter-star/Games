// Fairness + physics test for Sprint: a look-ahead bot plays many simulated minutes.
// Usage: node tests/sprint-bot.js [runs] [secondsPerRun]
const { chromium } = require('playwright');
const RUNS = +process.argv[2] || 12, SECS = +process.argv[3] || 240;
(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('file:///home/user/pauze/index.html#spel-sprint');
  await page.click('#howOk');
  await page.waitForSelector('.ar-sprint canvas');
  const out = await page.evaluate(({ RUNS, SECS }) => {
    const T = document.querySelector('.ar-sprint')._sprint;
    T.stop();
    const DT = 1 / 240;
    // --- physics: apex of tap vs hold jump
    T.input.jumpPress(); T.step(1); // ready -> play
    T.clear();
    const apex = (holdSteps) => {
      T.input.jumpPress();
      let max = 0;
      for (let i = 0; i < 240; i++) { if (i === holdSteps) T.input.jumpRelease(); T.step(1); max = Math.max(max, T.state.hero.y); if (T.state.hero.ground && i > 5) break; }
      T.input.jumpRelease();
      T.step(30);
      return Math.round(max);
    };
    const physics = { tap: apex(1), hold: apex(240) };
    const res = [];
    for (let run = 0; run < RUNS; run++) {
      T.crash(); T.set('overT', 5); T.input.jumpPress(); // restart
      let crashed = null, duck = false, holding = false;
      const steps = SECS * 240;
      let maxScore = 0;
      for (let i = 0; i < steps; i++) {
        const st = T.state;
        if (st.mode !== 'play') { crashed = crashed || { t: st.t, score: st.score }; break; }
        const hx = st.cam + T.HX, sp = st.speed, h = st.hero;
        // nearest relevant obstacle ahead
        let wantJump = false, wantDuck = false, hold = false;
        const obs = T.obsList.filter((o) => o.x + o.w > hx + 6).sort((a, b) => a.x - b.x);
        for (const o of obs) {
          const rel = sp - o.vx;
          const dist = o.x - (hx + 36);
          const tt = dist / rel;
          if (o.lift >= 70) continue; // high flyer: just stay low
          if (o.lift === 32) { if (tt < 0.22 && o.x + o.w > hx) wantDuck = true; break; }
          // ground or low flyer: jump so the apex is over its middle
          const tall = o.h > 45 || (obs[1] && obs[1].x - (o.x + o.w) < 10 && obs[1].lift === 0);
          if (tt < (tall ? 0.2 : 0.17) && tt > -0.05) { wantJump = true; hold = tall; }
          break;
        }
        // do not jump into a high flyer overhead
        const high = obs.find((o) => o.lift >= 70 && (o.x - hx) / (sp - o.vx) < 0.55 && o.x + o.w > hx);
        if (high && h.ground) wantJump = false;
        if (wantDuck !== duck) { duck = wantDuck; duck ? T.input.duckPress() : T.input.duckRelease(); }
        if (wantJump && h.ground && !duck) { T.input.jumpPress(); holding = true; }
        if (holding && (!hold || h.vy < 0) && !wantJump) { T.input.jumpRelease(); holding = false; }
        if (holding && !hold && !h.ground && h.vy < 400) { T.input.jumpRelease(); holding = false; }
        T.step(1);
        maxScore = st.score;
      }
      T.input.duckRelease(); T.input.jumpRelease();
      const st = T.state;
      res.push({ crashed: st.mode === 'over', t: +st.t.toFixed(1), score: st.score, speed: Math.round(st.speed), obsNear: st.mode === 'over' ? T.obsList.filter((o) => Math.abs(o.x - (st.cam + T.HX)) < 120).map((o) => o.kind + '@' + o.lift + ' h' + o.h) : [] });
    }
    return { physics, res };
  }, { RUNS, SECS });
  console.log('jump apex (units): tap', out.physics.tap, 'hold', out.physics.hold);
  let crashes = 0;
  for (const r of out.res) { if (r.crashed) crashes++; console.log(JSON.stringify(r)); }
  console.log('bot crashes:', crashes, '/', out.res.length, ' errors:', errs.length ? errs : 'none');
  await browser.close();
})();
