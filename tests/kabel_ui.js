// Playwright UI test for Kabel. Usage: node tests/kabel_ui.js
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html';
let fails = 0;
const assert = (c, m) => { if (!c) { fails++; console.log('ASSERT FAIL:', m); } else console.log('ok -', m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function newCtx(browser, vp, scheme = 'light', extra = {}) {
  const context = await browser.newContext({ viewport: vp, colorScheme: scheme, ...extra });
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await context.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.__rafCount = 0;
    window.requestAnimationFrame = (cb) => { window.__rafCount++; return raf(cb); };
  });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load|net::ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  return { context, page, errs };
}
const K = (page, expr) => page.evaluate('(() => { const k = document.querySelector(".kb-wrap")._kabel; return ' + expr + '; })()');

(async () => {
  const browser = await chromium.launch();
  // ---------- desktop light ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 });
    await page.goto(URL + '#spel-kabel');
    await page.screenshot({ path: SHOT + 'kabel-howto.png' });
    await page.click('#howOk');
    await page.waitForSelector('.kb-wrap canvas');
    await sleep(300);
    assert((await K(page, 'k.state')) === 'ready', 'ready state');
    const dims = await K(page, 'k.dims');
    assert(dims[0] === 20 && dims[1] === 14, 'wide grid 20x14');
    const cv = await page.$eval('.kb-wrap canvas', (c) => ({ w: c.clientWidth, h: c.clientHeight, cw: c.width, ch: c.height, pad: getComputedStyle(document.querySelector('.kb-pad')).display }));
    console.log('canvas', cv);
    assert(cv.pad === 'none', 'no d-pad on desktop');
    await page.screenshot({ path: SHOT + 'kabel-ready-desktop.png' });
    // start with space, it moves ~7 cells/s
    await page.keyboard.press('Space');
    assert((await K(page, 'k.state')) === 'play', 'space starts');
    const h0 = (await K(page, 'k.body'))[0];
    await sleep(1000);
    const h1 = (await K(page, 'k.body'))[0];
    const moved = h1[0] - h0[0];
    assert(moved >= 5 && moved <= 9, 'speed ~7 moves/s (moved ' + moved + ')');
    // reverse is ignored, queue holds 2 turns
    await page.keyboard.press('Space'); // pause
    assert((await K(page, 'k.state')) === 'pause', 'space pauses');
    await page.screenshot({ path: SHOT + 'kabel-paused.png' });
    const hp = (await K(page, 'k.body'))[0];
    await sleep(400);
    assert(JSON.stringify((await K(page, 'k.body'))[0]) === JSON.stringify(hp), 'paused cable does not move');
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowLeft');
    assert((await K(page, 'k.queue')).length === 0, 'reverse turn ignored');
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowUp');
    const q = await K(page, 'k.queue');
    assert(q.length <= 2, 'queue max 2 (' + JSON.stringify(q) + ')');
    await sleep(500);
    // eat food: put it right in front of the head
    const before = await K(page, '({ s: k.score, l: k.body.length, d: k.dir, h: k.body[0] })');
    await page.evaluate(() => { const k = document.querySelector('.kb-wrap')._kabel; const h = k.body[0]; const D = [[1, 0], [0, 1], [-1, 0], [0, -1]][k.dir]; k.placeFood(h[0] + D[0], h[1] + D[1]); });
    await sleep(350);
    const after = await K(page, '({ s: k.score, l: k.body.length })');
    assert(after.s === before.s + 10, 'bean +10 (' + after.s + ')');
    assert(after.l >= before.l + 1, 'cable grew');
    // level 2 -> obstacle; steer to safety first: keep going toward the centre
    await page.evaluate(() => document.querySelector('.kb-wrap')._kabel.setScore(40));
    await page.evaluate(() => { const k = document.querySelector('.kb-wrap')._kabel; const h = k.body[0]; const D = [[1, 0], [0, 1], [-1, 0], [0, -1]][k.dir]; k.placeFood(h[0] + D[0], h[1] + D[1]); });
    await sleep(300);
    const obs = await K(page, 'k.obstacles');
    assert(obs.length >= 1, 'obstacle appears at level 2');
    assert((await K(page, 'k.speed()')) === 8, 'speed up at 50 points');
    for (let i = 0; i < 4; i++) await page.evaluate(() => document.querySelector('.kb-wrap')._kabel.spawnObstacle());
    await page.keyboard.press('Space');
    await page.screenshot({ path: SHOT + 'kabel-obstacles-paused.png' });
    await page.keyboard.press('Space');
    // eat until waffle
    for (let i = 0; i < 6 && !(await K(page, 'k.waffle')); i++) {
      const st = await K(page, 'k.state'); if (st !== 'play') break;
      await page.evaluate(() => { const k = document.querySelector('.kb-wrap')._kabel; const h = k.body[0]; const D = [[1, 0], [0, 1], [-1, 0], [0, -1]][k.dir]; const x = h[0] + D[0], y = h[1] + D[1]; if (x >= 0 && y >= 0 && x < k.dims[0] && y < k.dims[1]) k.placeFood(x, y); });
      await sleep(220);
      // steer away from walls
      await page.evaluate(() => {
        const k = document.querySelector('.kb-wrap')._kabel; const h = k.body[0]; const [W, H] = k.dims;
        const ev = (key) => window.dispatchEvent(new KeyboardEvent('keydown', { key }));
        if (k.dir === 0 && h[0] > W - 4) ev(h[1] < H / 2 ? 'ArrowDown' : 'ArrowUp');
        else if (k.dir === 2 && h[0] < 3) ev(h[1] < H / 2 ? 'ArrowDown' : 'ArrowUp');
        else if (k.dir === 1 && h[1] > H - 4) ev(h[0] < W / 2 ? 'ArrowRight' : 'ArrowLeft');
        else if (k.dir === 3 && h[1] < 3) ev(h[0] < W / 2 ? 'ArrowRight' : 'ArrowLeft');
      });
    }
    const wf = await K(page, 'k.waffle');
    assert(!!wf, 'golden stroopwafel spawned after 5 beans');
    if ((await K(page, 'k.state')) === 'play') { await page.keyboard.press('Space'); await page.screenshot({ path: SHOT + 'kabel-waffle-paused.png' }); await page.keyboard.press('Space'); }
    // blur auto-pauses
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    const sb = await K(page, 'k.state');
    assert(sb === 'pause' || sb === 'over' || sb === 'dying', 'blur pauses (' + sb + ')');
    // now crash into the wall: resume and steer up repeatedly
    if (sb === 'pause') await page.keyboard.press('Space');
    const d = await K(page, 'k.dir');
    await page.keyboard.press(d === 0 || d === 2 ? 'ArrowUp' : 'ArrowLeft');
    let st = '';
    for (let i = 0; i < 40; i++) { st = await K(page, 'k.state'); if (st === 'dying' || st === 'over') break; await sleep(100); }
    assert(st === 'dying' || st === 'over', 'collision ends the game');
    await sleep(150);
    await page.screenshot({ path: SHOT + 'kabel-dying.png' });
    await sleep(1200);
    assert((await K(page, 'k.state')) === 'over', 'game over screen');
    await page.screenshot({ path: SHOT + 'kabel-over-desktop.png' });
    const rec = await page.evaluate(() => JSON.parse(localStorage.getItem('pz:player')).arcade.kabel);
    assert(rec && rec.plays === 1 && rec.best > 0, 'score recorded via ctx.finish: ' + JSON.stringify(rec));
    await page.keyboard.press('Enter');
    assert((await K(page, 'k.state')) === 'ready', 'enter restarts to ready');
    await page.keyboard.press('ArrowDown');
    assert((await K(page, 'k.state')) === 'play', 'arrow key starts the game');
    await sleep(200);
    // leaving the page stops the loop
    await page.evaluate(() => (location.hash = '#'));
    await sleep(300);
    const r0 = await page.evaluate(() => window.__rafCount);
    await sleep(500);
    const r1 = await page.evaluate(() => window.__rafCount);
    assert(r1 - r0 < 3, 'RAF stopped after leaving (' + (r1 - r0) + ')');
    assert(errs.length === 0, 'no console errors (desktop) ' + errs.join(' | '));
    await context.close();
  }
  // ---------- desktop dark: ready + play shot ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 }, 'dark');
    await page.goto(URL + '#spel-kabel');
    await page.click('#howOk');
    await page.waitForSelector('.kb-wrap canvas');
    await sleep(1300);
    await page.screenshot({ path: SHOT + 'kabel-ready-dark.png' });
    await page.keyboard.press('Space');
    await page.evaluate(() => { const k = document.querySelector('.kb-wrap')._kabel; k.setScore(140); for (let i = 0; i < 4; i++) k.spawnObstacle(); });
    await sleep(700);
    await page.keyboard.press('ArrowDown');
    await sleep(250);
    await page.screenshot({ path: SHOT + 'kabel-play-dark.png' });
    assert(errs.length === 0, 'no console errors (dark) ' + errs.join(' | '));
    await context.close();
  }
  // ---------- phone ----------
  for (const scheme of ['light', 'dark']) {
    const { context, page, errs } = await newCtx(browser, { width: 390, height: 844 }, scheme, { hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
    await page.goto(URL + '#spel-kabel');
    await page.click('#howOk');
    await page.waitForSelector('.kb-wrap canvas');
    await sleep(300);
    const dims = await K(page, 'k.dims');
    assert(dims[0] === 14 && dims[1] === 18, 'narrow grid 14x18');
    const info = await page.evaluate(() => { const c = document.querySelector('.kb-wrap canvas'); return { w: c.clientWidth, h: c.clientHeight, cw: c.width, pad: getComputedStyle(document.querySelector('.kb-pad')).display, sw: document.documentElement.scrollWidth }; });
    console.log('phone canvas', info);
    assert(info.pad === 'grid', 'd-pad visible on phone');
    assert(info.sw <= 390, 'no horizontal scroll');
    await page.evaluate(() => document.querySelector('.kb-wrap').scrollIntoView({ block: 'start' }));
    await page.screenshot({ path: SHOT + 'kabel-phone-ready-' + scheme + '.png' });
    const box = await page.$eval('.kb-wrap canvas', (c) => { const r = c.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await page.touchscreen.tap(box.x, box.y);
    assert((await K(page, 'k.state')) === 'play', 'tap starts');
    // d-pad turn
    await page.dispatchEvent('.kb-pad .kb-down', 'pointerdown');
    await sleep(250);
    assert((await K(page, 'k.dir')) === 1, 'd-pad down turns');
    // swipe right-to-left is reverse? we go down now; swipe left
    await page.evaluate(() => {
      const c = document.querySelector('.kb-wrap canvas'), r = c.getBoundingClientRect();
      const o = { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true };
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      c.dispatchEvent(new PointerEvent('pointerdown', { ...o, clientX: x, clientY: y }));
      c.dispatchEvent(new PointerEvent('pointermove', { ...o, clientX: x - 20, clientY: y + 2 }));
      c.dispatchEvent(new PointerEvent('pointermove', { ...o, clientX: x - 50, clientY: y + 3 }));
      c.dispatchEvent(new PointerEvent('pointerup', { ...o, clientX: x - 50, clientY: y + 3 }));
    });
    await sleep(250);
    assert((await K(page, 'k.dir')) === 2, 'swipe left turns');
    await page.evaluate(() => { const k = document.querySelector('.kb-wrap')._kabel; k.setScore(60); k.spawnObstacle(); k.spawnObstacle(); });
    await sleep(200);
    await page.screenshot({ path: SHOT + 'kabel-phone-play-' + scheme + '.png' });
    let st = '';
    for (let i = 0; i < 50; i++) { st = await K(page, 'k.state'); if (st === 'over') break; await sleep(100); }
    assert(st === 'over', 'phone game ends at desk edge');
    await page.screenshot({ path: SHOT + 'kabel-phone-over-' + scheme + '.png' });
    await sleep(500);
    await page.touchscreen.tap(box.x, box.y);
    assert((await K(page, 'k.state')) === 'ready', 'tap on game over -> ready');
    assert(errs.length === 0, 'no console errors (phone ' + scheme + ') ' + errs.join(' | '));
    await context.close();
  }
  await browser.close();
  console.log(fails ? fails + ' FAILURES' : 'ALL UI TESTS PASSED');
  process.exitCode = fails ? 1 : 0;
})();
