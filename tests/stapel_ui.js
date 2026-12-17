// Playwright test for Stapel. Usage: node tests/stapel_ui.js
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html#spel-stapel';
let fails = 0;
const assert = (c, m) => { if (!c) { fails++; console.log('ASSERT FAIL:', m); } else console.log('ok -', m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(browser, vp, scheme, extra = {}) {
  const context = await browser.newContext({ viewport: vp, colorScheme: scheme, ...extra });
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load|net::ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  await page.goto(URL);
  await page.click('#howOk');
  await page.waitForSelector('canvas.st-canvas');
  return { context, page, errs };
}
const info = (page) => page.evaluate(() => document.querySelector('canvas.st-canvas').__stapel.info());
// Bot: drop when the sliding block is within `tol` of the tower (in page, every frame).
const botDrop = (page, tol, mode = 'key') => page.evaluate(([tolSrc, mode]) => new Promise((res) => {
  const tol = new Function('x', 'return (' + tolSrc + ')(x)');
  const c = document.querySelector('canvas.st-canvas');
  const t0 = performance.now();
  (function tick() {
    const i = c.__stapel.info();
    if (i.state !== 'play' || !i.moving) return res(i);
    if (Math.abs(i.moving.d) <= tol(i)) {
      if (mode === 'key') window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      else { const r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.7, bubbles: true, button: 0 })); }
      return requestAnimationFrame(() => res(c.__stapel.info()));
    }
    if (performance.now() - t0 > 8000) return res(i);
    requestAnimationFrame(tick);
  })();
}), [String(tol), mode]);

(async () => {
  const browser = await chromium.launch();
  for (const [vp, scheme, name, extra] of [[{ width: 1200, height: 900 }, 'light', 'desktop-light', {}], [{ width: 390, height: 844 }, 'dark', 'phone-dark', { isMobile: true, hasTouch: true, deviceScaleFactor: 3 }], [{ width: 1200, height: 900 }, 'dark', 'desktop-dark', {}], [{ width: 390, height: 844 }, 'light', 'phone-light', { isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
    const { context, page, errs } = await open(browser, vp, scheme, extra);
    await sleep(400);
    let i = await info(page);
    console.log(name, 'canvas', i.cssW, 'x', i.cssH, 'dpr', i.dpr);
    assert(Math.abs(i.cssH / i.cssW - 1.25) < 0.01, name + ': 4:5 aspect');
    assert(i.cssH <= vp.height * 0.78 + 1, name + ': height <= 78vh');
    const box = await page.locator('canvas.st-canvas').boundingBox();
    const sbox = await page.locator('#stage').boundingBox();
    assert(Math.abs((box.x + box.width / 2) - (sbox.x + sbox.width / 2)) < 2, name + ': canvas centred in card');
    assert(i.state === 'ready', name + ': ready state');
    await page.locator('#stage').scrollIntoViewIfNeeded();
    await page.screenshot({ path: SHOT + 'stapel-' + name + '-ready.png' });

    // start
    if (extra.hasTouch) await page.locator('canvas.st-canvas').tap(); else await page.keyboard.press('Space');
    await sleep(100);
    i = await info(page);
    assert(i.state === 'play', name + ': playing after start');
    // perfect drops
    const mode = extra.hasTouch ? 'tap' : 'key';
    for (let n = 0; n < 4; n++) i = await botDrop(page, () => 2.6, mode);
    assert(i.perfects === 4 && i.score === 8, name + ': 4 perfect drops -> score 8 (' + i.score + ')');
    // imperfect drops: cut
    const w0 = i.top.sx;
    i = await botDrop(page, (x) => (Math.abs(x.moving.d) > 20 && Math.abs(x.moving.d) < 30 ? 99 : -1), mode);
    assert(i.placed === 5 && i.score === 9, name + ': cut drop scores 1');
    assert((i.lv % 2 === 1 ? i.top.sx : i.top.sz) < BASE_CHECK(i), name + ': tower narrowed after a cut');
    await sleep(120);
    await page.screenshot({ path: SHOT + 'stapel-' + name + '-cut.png' });
    // grow back: three perfects in a row
    const area0 = i.top.sx * i.top.sz;
    for (let n = 0; n < 3; n++) i = await botDrop(page, () => 2.6, mode);
    assert(i.top.sx * i.top.sz > area0, name + ': block grew back after 3 perfects');
    console.log('   after 3 perfects streak', i.streak, 'top', JSON.stringify(i.top));
    assert(i.streak === 3, name + ': streak 3');
    // jump high for scenery screenshots
    for (const [lvl, tag] of [[14, 'office'], [6, 'ceiling'], [16, 'clouds'], [30, 'plane'], [36, 'space']]) {
      await page.evaluate((n) => document.querySelector('canvas.st-canvas').__stapel.setLevel(n), lvl);
      await sleep(500);
      if (name.startsWith('desktop') || tag === 'ceiling' || tag === 'space') await page.screenshot({ path: SHOT + 'stapel-' + name + '-' + tag + '.png' });
    }
    // pause on blur
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    i = await info(page);
    assert(i.state === 'pause', name + ': auto-pause on blur');
    await page.screenshot({ path: SHOT + 'stapel-' + name + '-pause.png' });
    if (extra.hasTouch) await page.locator('canvas.st-canvas').tap(); else await page.keyboard.press('Space');
    i = await info(page);
    assert(i.state === 'play', name + ': resume from pause (no drop: placed ' + i.placed + ')');
    // miss: wait until far away then drop
    const before = i.score;
    i = await botDrop(page, (x) => (Math.abs(x.moving.d) > x.moving.size + 10 ? 999 : -1), mode);
    assert(i.state === 'dying', name + ': miss -> dying');
    assert(i.score === before, name + ': miss scores nothing');
    await sleep(300);
    await page.screenshot({ path: SHOT + 'stapel-' + name + '-dying.png' });
    await sleep(700);
    i = await info(page);
    assert(i.state === 'over', name + ': game over screen');
    // input lock
    await page.keyboard.press('Space');
    i = await info(page);
    const locked = i.state === 'over';
    await sleep(1400);
    await page.screenshot({ path: SHOT + 'stapel-' + name + '-over.png' });
    assert(locked, name + ': input locked right after game over');
    const best = await page.evaluate(() => (window.Pauze._app.me().arcade.stapel || {}).best);
    assert(best === before, name + ': finish recorded best ' + best);
    if (extra.hasTouch) await page.locator('canvas.st-canvas').tap(); else await page.keyboard.press('Enter');
    await sleep(100);
    i = await info(page);
    assert(i.state === 'play' && i.score === 0, name + ': restart works');
    // page should not scroll on space
    const sy = await page.evaluate(() => scrollY);
    await page.keyboard.press('Space'); await page.keyboard.press('Space');
    assert((await page.evaluate(() => scrollY)) === sy, name + ': space does not scroll');
    assert(errs.length === 0, name + ': no console errors ' + errs.join(' | '));
    await context.close();
  }
  // destroy: navigate away and make sure keys do nothing / no errors
  {
    const { context, page, errs } = await open(browser, { width: 1200, height: 900 }, 'light');
    await page.keyboard.press('Space');
    await page.goto('file:///home/user/pauze/index.html#');
    await page.waitForSelector('.card');
    await page.keyboard.press('Space');
    await sleep(300);
    assert(errs.length === 0, 'no errors after leaving the game ' + errs.join(' | '));
    await context.close();
  }
  await browser.close();
  console.log(fails ? fails + ' FAILED' : 'ALL STAPEL TESTS PASSED');
  process.exitCode = fails ? 1 : 0;
})();
function BASE_CHECK() { return 150; }
