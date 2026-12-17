// Playwright UI test for Vergadermol. Usage: node tests/mol_ui.js
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html#spel-mol';
let fails = 0;
const assert = (c, m) => { if (!c) { fails++; console.log('ASSERT FAIL:', m); } else console.log('ok -', m); };
async function newCtx(browser, vp, scheme = 'light', extra = {}) {
  const context = await browser.newContext({ viewport: vp, colorScheme: scheme, ...extra });
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load|net::ERR_FAILED|ERR_NAME|ERR_INTERNET/.test(m.text())) errs.push(m.text()); });
  return { context, page, errs };
}
const ml = (page, expr) => page.evaluate((expr) => { const t = document.querySelector('.pz-mol')._mol; return eval(expr); }, expr);
const shot = async (page, name) => { await page.evaluate(() => document.querySelector('.pz-mol').scrollIntoView({ block: 'center' })); await page.screenshot({ path: SHOT + name }); };

(async () => {
  const browser = await chromium.launch();
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 });
    await page.goto(URL);
    await page.click('#howOk');
    await page.waitForSelector('.pz-mol canvas');
    const box = await page.evaluate(() => { const r = document.querySelector('.pz-mol canvas').getBoundingClientRect(); return [r.width, r.height]; });
    assert(Math.abs(box[1] / box[0] - 0.66) < 0.02, 'wide canvas aspect ' + box.map(Math.round));
    assert((await ml(page, 't.cols')) === 4, '4x3 grid on wide');
    const cv = await page.evaluate(() => { const c = document.querySelector('.pz-mol canvas'); return [c.width, c.getBoundingClientRect().width, devicePixelRatio]; });
    assert(Math.abs(cv[0] - cv[1] * cv[2]) <= 1, 'canvas scaled by devicePixelRatio');
    await page.waitForTimeout(1500);
    await shot(page, 'mol-ready-desktop.png');
    await page.keyboard.press('a');
    assert((await ml(page, 't.state')) === 'ready', 'letters do not start');
    const sy = await page.evaluate(() => scrollY);
    await page.keyboard.press('Space');
    assert((await ml(page, 't.state')) === 'play', 'space starts');
    assert((await page.evaluate(() => scrollY)) === sy, 'space does not scroll');
    await ml(page, 't.auto = false');
    // dozer on tile 0 (Q) -> hit with key
    await ml(page, 't.spawn("doze", 0)');
    await page.waitForTimeout(300);
    await page.keyboard.press('q');
    let sc = await ml(page, 't.score');
    assert(sc >= 10, 'Q wakes dozer on tile 0: score ' + sc);
    // combo: three quick hits
    for (const [i, key] of [[5, 's'], [6, 'd'], [9, 'x']]) { await ml(page, `t.spawn("doze", ${i})`); await page.waitForTimeout(260); await page.keyboard.press(key); }
    assert((await ml(page, 't.mult')) >= 2, 'combo multiplier grows: x' + (await ml(page, 't.mult')));
    // boss on tile 1 (W) -> lose a life
    await page.waitForTimeout(400);
    await ml(page, 't.spawn("boss", 1)');
    await page.waitForTimeout(250);
    await page.keyboard.press('w');
    assert((await ml(page, 't.lives')) === 2, 'hitting the boss costs a life');
    assert((await ml(page, 't.mult')) === 1, 'boss hit resets combo');
    // camera off is neutral
    await page.waitForTimeout(900);
    await ml(page, 't.spawn("off", 3)');
    const before = await ml(page, '[t.score, t.lives]');
    await page.waitForTimeout(250);
    await page.keyboard.press('r');
    const after = await ml(page, '[t.score, t.lives]');
    assert(before[0] === after[0] && before[1] === after[1], 'camera-off screen is neutral');
    // coffee by mouse click
    await ml(page, 't.spawn("coffee", 7)');
    await page.waitForTimeout(250);
    const tc = await page.evaluate(() => { const m = document.querySelector('.pz-mol')._mol; const t = m.tiles[7]; const r = document.querySelector('.pz-mol canvas').getBoundingClientRect(); const k = r.width / (document.querySelector('.pz-mol canvas').width / devicePixelRatio); return [r.left + (t.sx + t.sw / 2) * k, r.top + (t.sy + t.sh / 2) * k]; });
    const s0 = await ml(page, 't.score');
    await page.mouse.click(tc[0], tc[1]);
    assert((await ml(page, 't.score')) === s0 + 50 && (await ml(page, 't.slow')) > 0, 'clicking golden coffee: +50 and slow motion');
    // pause on blur
    // pause on blur
    {
      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      assert((await ml(page, 't.state')) === 'paused', 'auto-pause on blur');
      await shot(page, 'mol-paused.png');
      await page.keyboard.press('Space');
      assert((await ml(page, 't.state')) === 'play', 'space resumes');
      await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
      assert((await ml(page, 't.state')) === 'paused', 'auto-pause when the tab is hidden');
      await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
      await page.keyboard.press('Space');
      assert((await ml(page, 't.state')) === 'play', 'resume after tab visible again');
    }
    // busy screenshot
    for (const [i, ty] of [[0, 'doze'], [2, 'doze'], [4, 'boss'], [8, 'off'], [10, 'doze'], [11, 'coffee']]) await ml(page, `t.spawn("${ty}", ${i})`);
    await page.waitForTimeout(1300);
    await shot(page, 'mol-play-desktop.png');
    // dozer falling asleep costs a life
    await page.waitForTimeout(3500);
    const lv = await ml(page, 't.lives');
    assert(lv < 2, 'unattended dozers fall asleep and cost lives (lives=' + lv + ')');
    // game over
    await ml(page, 't.auto = true');
    await page.waitForFunction(() => document.querySelector('.pz-mol')._mol.state === 'over', null, { timeout: 30000 });
    const res = await ml(page, 't.result');
    assert(res && res.score >= 0, 'game over result ' + JSON.stringify(res));
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('pz:player')).arcade.mol);
    assert(stored && stored.best === res.score && stored.plays === 1, 'finish recorded best ' + JSON.stringify(stored));
    assert(res.record === (res.score > 0), 'first game is a record when score > 0');
    await page.waitForTimeout(700);
    await shot(page, 'mol-over-desktop.png');
    await page.keyboard.press('Space');
    assert((await ml(page, 't.state')) === 'play' && (await ml(page, 't.lives')) === 3, 'space restarts after game over');
    // modal open -> pause and ignore keys
    await page.click('#bHow');
    await page.waitForTimeout(100);
    assert((await ml(page, 't.state')) === 'paused', 'opening the hub dialog pauses');
    await page.keyboard.press('q');
    await page.click('#howOk');
    // destroy: navigate away, no errors, RAF stops
    await page.evaluate(() => { location.hash = '#'; });
    await page.waitForTimeout(300);
    assert(!(await page.$('.pz-mol')), 'unmounted on navigation');
    await page.keyboard.press('Space');
    assert(errs.length === 0, 'no console errors (desktop) ' + errs.join(' | '));
    await context.close();
  }
  for (const scheme of ['dark', 'light']) {
    const { context, page, errs } = await newCtx(browser, { width: 390, height: 844 }, scheme, { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await page.goto(URL);
    await page.click('#howOk');
    await page.waitForSelector('.pz-mol canvas');
    assert((await ml(page, 't.cols')) === 3, '3x3 grid on phone');
    const ov = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert(ov[0] <= ov[1], 'no horizontal overflow ' + ov);
    await page.waitForTimeout(1200);
    await shot(page, 'mol-ready-phone-' + scheme + '.png');
    const r = await page.evaluate(() => { const b = document.querySelector('.pz-mol canvas').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
    await page.touchscreen.tap(r[0], r[1]);
    assert((await ml(page, 't.state')) === 'play', 'tap starts');
    await ml(page, 't.auto = false');
    await ml(page, 't.spawn("doze", 4)');
    await page.waitForTimeout(300);
    const tc = await page.evaluate(() => { const m = document.querySelector('.pz-mol')._mol; const t = m.tiles[4]; const r = document.querySelector('.pz-mol canvas').getBoundingClientRect(); return [r.left + t.sx + t.sw / 2, r.top + t.sy + t.sh / 2]; });
    await page.touchscreen.tap(tc[0], tc[1]);
    assert((await ml(page, 't.score')) >= 10, 'tap wakes dozer');
    for (const [i, ty] of [[0, 'doze'], [2, 'boss'], [6, 'doze'], [7, 'off'], [8, 'coffee']]) await ml(page, `t.spawn("${ty}", ${i})`);
    await page.waitForTimeout(1400);
    await shot(page, 'mol-play-phone-' + scheme + '.png');
    await ml(page, 't.auto = true');
    await page.waitForFunction(() => document.querySelector('.pz-mol')._mol.state === 'over', null, { timeout: 40000 });
    await page.waitForTimeout(800);
    await shot(page, 'mol-over-phone-' + scheme + '.png');
    assert(errs.length === 0, 'no console errors (phone ' + scheme + ') ' + errs.join(' | '));
    await context.close();
  }
  await browser.close();
  console.log(fails ? fails + ' FAILURES' : 'ALL UI CHECKS PASSED');
  process.exit(fails ? 1 : 0);
})();
