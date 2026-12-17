// Playwright UI test for Sprint: screenshots, controls, frame-rate independence, game over.
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html#spel-sprint';
const assert = (c, m) => { if (!c) { console.log('ASSERT FAIL:', m); process.exitCode = 1; } else console.log('ok -', m); };
async function open(browser, vp, scheme, extra = {}, init) {
  const context = await browser.newContext({ viewport: vp, colorScheme: scheme, ...extra });
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load|net::ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  await page.goto(URL);
  await page.click('#howOk');
  await page.waitForSelector('.ar-sprint canvas');
  await page.waitForTimeout(200);
  return { context, page, errs };
}
const st = (page) => page.evaluate(() => document.querySelector('.ar-sprint')._sprint.state);

(async () => {
  const browser = await chromium.launch();
  // ---- frame-rate independence: fake rAF at 30/60/120/144 Hz
  const dist = {};
  for (const hz of [30, 60, 120, 144]) {
    const init = `(() => { const hz = ${hz}; window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 1000 / hz); window.cancelAnimationFrame = (id) => clearTimeout(id); })();`;
    const { context, page, errs } = await open(browser, { width: 1200, height: 900 }, 'light', {}, init);
    await page.focus('.ar-sprint canvas');
    await page.keyboard.press('Space');
    const a = await st(page);
    await page.waitForTimeout(1100); // before the first obstacle arrives (the hero never jumps here)
    const b = await st(page);
    dist[hz] = (b.cam - a.cam) / (b.t - a.t);
    console.log(hz + ' Hz: sim speed ' + dist[hz].toFixed(1) + ' u/s over ' + (b.t - a.t).toFixed(2) + ' s sim time');
    assert(!errs.length, 'no errors at ' + hz + ' Hz');
    await context.close();
  }
  const v = Object.values(dist);
  assert(Math.max(...v) - Math.min(...v) < 3, 'same speed at every refresh rate');

  // ---- desktop light: ready, running, night, game over
  {
    const { context, page, errs } = await open(browser, { width: 1200, height: 900 }, 'light');
    const box = await page.$eval('.ar-sprint canvas', (c) => { const r = c.getBoundingClientRect(); return { w: r.width, h: r.height, cw: c.width }; });
    assert(Math.abs(box.w / box.h - 16 / 6) < 0.02, 'wide canvas is 16:6 (' + (box.w / box.h).toFixed(3) + ')');
    await page.screenshot({ path: SHOT + 'sprint-ready-desktop.png' });
    // keyboard start and jump
    await page.keyboard.press('Space');
    assert((await st(page)).mode === 'play', 'space starts the game');
    await page.waitForTimeout(150);
    await page.keyboard.down('Space');
    await page.waitForTimeout(120);
    const s1 = await st(page);
    assert(!s1.hero.ground && s1.hero.y > 10, 'space jumps (y=' + s1.hero.y.toFixed(0) + ')');
    await page.keyboard.up('Space');
    await page.waitForTimeout(700);
    await page.keyboard.down('ArrowDown');
    await page.waitForTimeout(80);
    assert((await st(page)).hero.duck, 'arrow down ducks');
    await page.keyboard.up('ArrowDown');
    // run a scripted scene: clear obstacles and place a showcase
    await page.evaluate(() => {
      const T = document.querySelector('.ar-sprint')._sprint;
      T.stop();
      T.clear();
      T.spawn('stapler', 160); T.spawn('stack2', 270); T.spawn('chair', 380); T.spawn('bin', 520); T.spawn('plane', 600, 32); T.spawn('drone', 440, 76);
      T.input.jumpPress(); T.step(30); T.input.jumpRelease();
      T.render(1);
    });
    await page.screenshot({ path: SHOT + 'sprint-play-desktop.png' });
    // night
    await page.evaluate(() => { const T = document.querySelector('.ar-sprint')._sprint; T.set('night', 1); T.render(1); });
    await page.screenshot({ path: SHOT + 'sprint-night-desktop.png' });
    // game over (record)
    await page.evaluate(() => { const T = document.querySelector('.ar-sprint')._sprint; T.set('score', 1234); T.crash(); T.step(240); T.render(1); });
    await page.screenshot({ path: SHOT + 'sprint-over-desktop.png' });
    const best = await page.evaluate(() => Pauze._app.me().arcade.sprint);
    assert(best && best.best === 1234, 'finish recorded score (' + JSON.stringify(best) + ')');
    // restart through the canvas loop
    await page.evaluate(() => { const T = document.querySelector('.ar-sprint')._sprint; T.set('night', 0); });
    assert(!errs.length, 'desktop no errors ' + errs.join('|'));
    await context.close();
  }
  // ---- real collision in real time & restart by tap
  {
    const { context, page, errs } = await open(browser, { width: 1200, height: 900 }, 'dark');
    await page.screenshot({ path: SHOT + 'sprint-ready-dark.png' });
    await page.click('.ar-sprint canvas');
    await page.waitForTimeout(100);
    assert((await st(page)).mode === 'play', 'click starts');
    // never jump: must crash on the first obstacle
    await page.waitForFunction(() => document.querySelector('.ar-sprint')._sprint.state.mode === 'over', null, { timeout: 8000 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: SHOT + 'sprint-over-dark.png' });
    const sc = (await st(page)).score;
    assert(sc > 0, 'crashed with score ' + sc);
    await page.click('.ar-sprint canvas');
    assert((await st(page)).mode === 'play', 'click restarts after game over');
    // auto-pause on blur / modal
    await page.click('#bHow');
    await page.waitForTimeout(100);
    assert((await st(page)).mode === 'pause', 'opening the dialog pauses');
    await page.click('#howOk');
    await page.keyboard.press('Space');
    // focus returned to the Uitleg button: space must not reopen the dialog
    await page.waitForTimeout(100);
    assert(!(await page.evaluate(() => Pauze.isModalOpen())), 'space after dialog does not reopen it');
    assert((await st(page)).mode === 'play', 'space resumes');
    const y0 = await page.evaluate(() => scrollY);
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Space');
    assert((await page.evaluate(() => scrollY)) === y0, 'keys do not scroll the page');
    assert(!errs.length, 'dark no errors ' + errs.join('|'));
    await context.close();
  }
  // ---- mobile
  for (const scheme of ['light', 'dark']) {
    const { context, page, errs } = await open(browser, { width: 390, height: 844 }, scheme, { hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
    const box = await page.$eval('.ar-sprint canvas', (c) => { const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, cw: c.width }; });
    assert(Math.abs(box.w / box.h - 16 / 10) < 0.02, 'narrow canvas is 16:10');
    assert(box.cw === Math.round(box.w * 3), 'canvas backing store at devicePixelRatio');
    await page.screenshot({ path: SHOT + 'sprint-ready-mobile-' + scheme + '.png' });
    await page.touchscreen.tap(box.x + box.w / 2, box.y + box.h * 0.3);
    assert((await st(page)).mode === 'play', 'tap starts');
    await page.waitForTimeout(200);
    await page.touchscreen.tap(box.x + box.w / 2, box.y + box.h * 0.3);
    await page.waitForTimeout(60);
    assert(!(await st(page)).hero.ground, 'tap jumps');
    await page.waitForTimeout(700);
    // press lower half = duck (dispatch pointer events to hold)
    await page.evaluate(({ x, y }) => {
      const cv = document.querySelector('.ar-sprint canvas');
      cv.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, isPrimary: true }));
    }, { x: box.x + box.w / 2, y: box.y + box.h * 0.85 });
    await page.waitForTimeout(80);
    const d = await st(page);
    assert(d.mode !== 'play' || d.hero.duck, 'touch lower half ducks');
    await page.evaluate(({ x, y }) => {
      const cv = document.querySelector('.ar-sprint canvas');
      cv.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, isPrimary: true }));
    }, { x: box.x + box.w / 2, y: box.y + box.h * 0.85 });
    await page.evaluate(() => {
      const T = document.querySelector('.ar-sprint')._sprint;
      T.stop(); T.clear();
      T.spawn('stack3', 150); T.spawn('plane', 300, 6); T.spawn('drone', 400, 32);
      T.render(1);
    });
    await page.screenshot({ path: SHOT + 'sprint-play-mobile-' + scheme + '.png' });
    await page.evaluate(() => { const T = document.querySelector('.ar-sprint')._sprint; T.set('score', 321); T.crash(); T.step(240); T.render(1); });
    await page.screenshot({ path: SHOT + 'sprint-over-mobile-' + scheme + '.png' });
    const sw = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert(sw, 'no horizontal scroll on mobile');
    assert(!errs.length, 'mobile ' + scheme + ' no errors ' + errs.join('|'));
    await context.close();
  }
  // ---- destroy: navigating away removes listeners and stops the loop
  {
    const { context, page, errs } = await open(browser, { width: 1200, height: 900 }, 'light');
    await page.evaluate(() => { window.__raf = 0; const o = window.requestAnimationFrame; window.requestAnimationFrame = (cb) => { window.__raf++; return o(cb); }; });
    await page.waitForTimeout(200);
    await page.evaluate(() => { location.hash = '#'; });
    await page.waitForTimeout(200);
    const a = await page.evaluate(() => window.__raf);
    await page.waitForTimeout(400);
    const b = await page.evaluate(() => window.__raf);
    assert(a === b, 'animation loop stops after leaving the game');
    await page.keyboard.press('Space');
    assert(!errs.length, 'no errors after destroy ' + errs.join('|'));
    await context.close();
  }
  await browser.close();
})();
