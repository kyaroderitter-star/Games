// node tests/zweef_qa_ui.js — independent QA of Zweef (flow, finish, pause, modal, scroll, resize, visuals).
const { chromium } = require('playwright');
const OUT = '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html#spel-zweef';
let fail = 0;
const check = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
async function open(b, vp, scheme, opts = {}) {
  const ctx = await b.newContext({ viewport: vp, colorScheme: scheme, hasTouch: vp.width < 500, isMobile: vp.width < 500, deviceScaleFactor: opts.dpr || (vp.width < 500 ? 3 : 1) });
  await ctx.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  const p = await ctx.newPage();
  p.errs = [];
  p.on('pageerror', (e) => p.errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load|fonts\.g/.test(m.text())) p.errs.push(m.text()); });
  await p.goto(URL);
  await p.waitForTimeout(300);
  return p;
}
const info = (p) => p.evaluate(() => document.querySelector('.zw-canvas').__zweef.info());
const plays = (p) => p.evaluate(() => { const a = Pauze._app.me().arcade.zweef; return a ? a.plays : 0; });
const bot = (p, on) => p.evaluate((on) => {
  clearInterval(window.__qaBot);
  if (!on) return;
  window.__qaBot = setInterval(() => {
    const c = document.querySelector('.zw-canvas'); if (!c) return;
    const i = c.__zweef.info(); if (i.state !== 'play') return;
    const nx = i.towers.find((w) => w.x + 58 > i.plane.x - 14) || { y: 180 };
    if (i.plane.y > nx.y + 8 && i.plane.vy > -40) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
  }, 8);
}, on);

(async () => {
  const b = await chromium.launch();
  let p = await open(b, { width: 1200, height: 900 }, 'light');
  check(await p.isVisible('#howOk'), 'how-to dialog shown');
  // keys ignored while how-to is open
  await p.keyboard.press('ArrowUp'); await p.keyboard.press('w'); await p.keyboard.press('Enter'.replace('Enter', 'W'));
  await p.click('.sheet h2'); // focus away from the OK button, then Space
  await p.keyboard.press('Space');
  await p.waitForTimeout(150);
  check((await info(p)).state === 'ready', 'keys ignored while how-to dialog is open');
  await p.click('#howOk');
  await p.waitForTimeout(200);
  let I = await info(p);
  check(I.state === 'ready', 'ready screen');
  check(Math.abs(I.cssW / I.cssH - 16 / 9) < 0.02 && I.cssW === (await p.evaluate(() => document.getElementById('stage').clientWidth)), `desktop 16:9 & full width (${I.cssW}x${I.cssH})`);
  const px = await p.evaluate(() => { const c = document.querySelector('.zw-canvas'); return [c.width, c.height, devicePixelRatio]; });
  check(px[0] === Math.round(I.cssW * px[2]), 'canvas backing store matches DPR');
  await p.screenshot({ path: OUT + 'qa_zw_desk_light_ready.png' });
  // ready bobbing does not fall
  await p.waitForTimeout(1500);
  check((await info(p)).state === 'ready', 'stays in ready without input');
  // Space starts; page doesn't scroll
  await p.evaluate(() => { document.body.style.minHeight = '3000px'; window.scrollTo(0, 0); document.activeElement && document.activeElement.blur(); });
  await p.keyboard.press('Space');
  check((await info(p)).state === 'play', 'Space starts the game');
  await p.waitForTimeout(100);
  check((await p.evaluate(() => scrollY)) === 0, 'Space did not scroll the page');
  // ArrowUp / W flap
  let y0 = (await info(p)).plane.vy;
  await p.keyboard.press('w');
  check((await info(p)).plane.vy < -300, 'W flaps (vy ' + (await info(p)).plane.vy.toFixed(0) + ')');
  // no input → falls and crashes into floor → over, finish called once
  const pl0 = await plays(p);
  await p.waitForTimeout(2600);
  I = await info(p);
  check(I.state === 'over', 'falls and game over (state ' + I.state + ')');
  check((await plays(p)) === pl0 + 1, 'ctx.finish called exactly once per game over');
  await p.waitForTimeout(800);
  check((await plays(p)) === pl0 + 1, 'still once after waiting');
  const rec = await p.evaluate(() => Pauze._app.me().arcade.zweef);
  check(Number.isInteger(rec.best), 'score recorded as integer: ' + rec.best);
  await p.screenshot({ path: OUT + 'qa_zw_desk_light_over0.png' });
  // restart lock: immediate press within 400ms ignored
  await p.evaluate(() => document.querySelector('.zw-canvas').__zweef.kill());
  // start again → play, die and immediately press space
  await p.keyboard.press('Space'); // over → ready (lock already passed)
  check((await info(p)).state === 'ready', 'Opnieuw → ready');
  await p.keyboard.press('Space');
  await p.evaluate(() => document.querySelector('.zw-canvas').__zweef.kill());
  await p.waitForTimeout(800); // dying 0.75 s
  await p.waitForFunction(() => document.querySelector('.zw-canvas').__zweef.info().state === 'over');
  await p.keyboard.press('Space');
  check((await info(p)).state === 'over', 'press within 400 ms after game over is ignored');
  await p.waitForTimeout(450);
  await p.mouse.click(600, 400);
  check((await info(p)).state === 'ready', 'click after lock restarts');
  check((await plays(p)) === pl0 + 2, 'two game overs → two finishes');
  // auto pause: blur and visibilitychange
  await p.keyboard.press('Space');
  await bot(p, true);
  await p.waitForTimeout(600);
  await p.evaluate(() => window.dispatchEvent(new Event('blur')));
  check((await info(p)).state === 'pause', 'blur pauses');
  const tP = (await info(p)).t;
  await p.waitForTimeout(500);
  check((await info(p)).t === tP, 'time frozen while paused');
  await p.screenshot({ path: OUT + 'qa_zw_desk_light_pause.png' });
  await p.keyboard.press('Space');
  check((await info(p)).state === 'play', 'resume with Space');
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  check((await info(p)).state === 'pause', 'visibilitychange hidden pauses');
  await p.evaluate(() => { delete document.hidden; Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  check((await info(p)).state === 'pause', 'stays paused when visible again (until input)');
  // opening how-to during play pauses, keys ignored
  await p.keyboard.press('Space');
  await p.click('#bHow');
  await p.waitForTimeout(100);
  check((await info(p)).state === 'pause', 'opening Uitleg pauses');
  await p.click('.sheet h2');
  await p.keyboard.press('Space'); await p.keyboard.press('ArrowUp');
  check((await info(p)).state === 'pause' && (await p.isVisible('#howOk')), 'Space while dialog open ignored');
  await p.click('#howOk');
  await p.waitForTimeout(100);
  check(await p.evaluate(() => document.activeElement === document.querySelector('.zw-canvas')), 'focus returns to canvas after closing dialog');
  await p.keyboard.press('Space');
  check((await info(p)).state === 'play', 'Space after dialog resumes (does not reopen Uitleg)');
  check(!(await p.isVisible('#howOk')), 'dialog not reopened');
  // autopilot for a while: score, gap fairness
  await p.waitForTimeout(9000);
  I = await info(p);
  console.log('  autopilot score after ~10 s:', I.score, 'state', I.state);
  check(I.state === 'play' && I.score >= 4, 'autopilot survives and scores');
  await p.screenshot({ path: OUT + 'qa_zw_desk_light_play.png' });
  await bot(p, false);
  await p.evaluate(() => document.querySelector('.zw-canvas').__zweef.setScore(24));
  await bot(p, true);
  await p.waitForTimeout(4000);
  await bot(p, false);
  await p.evaluate(() => document.querySelector('.zw-canvas').__zweef.kill());
  await p.waitForTimeout(1300);
  await p.screenshot({ path: OUT + 'qa_zw_desk_light_over_ribbon.png' });
  // resize
  for (const w of [390, 800, 1200, 500]) {
    await p.setViewportSize({ width: w, height: 900 });
    await p.waitForTimeout(250);
    const r = await p.evaluate(() => { const c = document.querySelector('.zw-canvas'); const st = document.getElementById('stage'); return { cw: c.clientWidth, ch: c.clientHeight, bw: c.width, bh: c.height, sw: st.clientWidth, dpr: devicePixelRatio, sx: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth }; });
    const asp = r.cw / r.ch, want = r.cw < 560 ? 3 / 4 : 16 / 9;
    check(r.cw === r.sw && Math.abs(asp - want) < 0.02 && r.bw === Math.round(r.cw * r.dpr) && r.sx <= r.vw, `resize ${w}: canvas ${r.cw}x${r.ch} aspect ${asp.toFixed(3)} backing ${r.bw}x${r.bh}`);
  }
  check(!p.errs.length, 'no console errors ' + p.errs.join(' | '));
  await p.context().close();

  // screenshots in all combos
  for (const [vp, tag] of [[{ width: 1200, height: 900 }, 'desk'], [{ width: 390, height: 844 }, 'phone']]) {
    for (const scheme of ['light', 'dark']) {
      p = await open(b, vp, scheme);
      await p.click('#howOk');
      await p.waitForTimeout(300);
      I = await info(p);
      if (tag === 'phone') check(Math.abs(I.cssW / I.cssH - 0.75) < 0.02, 'phone 3:4 canvas ' + I.cssW + 'x' + I.cssH + ' dpr ' + I.dpr);
      await p.screenshot({ path: OUT + `qa_zw_${tag}_${scheme}_ready.png` });
      if (tag === 'phone') await p.tap('.zw-canvas'); else await p.keyboard.press('Space');
      await bot(p, true);
      await p.waitForTimeout(3500);
      await p.evaluate(() => document.querySelector('.zw-canvas').__zweef.setScore(19));
      await p.waitForTimeout(2500);
      await p.screenshot({ path: OUT + `qa_zw_${tag}_${scheme}_play.png` });
      await bot(p, false);
      await p.evaluate(() => document.querySelector('.zw-canvas').__zweef.kill());
      await p.waitForTimeout(1400);
      await p.screenshot({ path: OUT + `qa_zw_${tag}_${scheme}_over.png` });
      check(!p.errs.length, `${tag} ${scheme}: no console errors ` + p.errs.join(' | '));
      await p.context().close();
    }
  }
  await b.close();
  console.log(fail ? fail + ' FAILURES' : 'ALL OK');
  process.exit(fail ? 1 : 0);
})();
