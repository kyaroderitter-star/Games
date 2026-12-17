// Playwright UI test for Bureautennis. Usage: node tests/tennis_ui.js
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html';
let fails = 0;
const assert = (c, m) => { if (!c) { fails++; console.log('ASSERT FAIL:', m); } else console.log('ok -', m); };
async function newCtx(browser, vp, scheme = 'light', extra = {}) {
  const context = await browser.newContext({ viewport: vp, colorScheme: scheme, ...extra });
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load|net::ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  return { context, page, errs };
}
const info = (page) => page.evaluate(() => document.querySelector('.stage canvas').__tennis.info());
const hook = (page, fn) => page.evaluate((fn) => document.querySelector('.stage canvas').__tennis[fn](), fn);
async function waitPhase(page, ph, ms = 4000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { const i = await info(page); if (i.phase === ph) return true; await page.waitForTimeout(40); }
  return false;
}
async function force(page, fn) {
  for (let tries = 0; tries < 6; tries++) {
    const a = await info(page);
    if (a.state !== 'match') return false;
    await waitPhase(page, 'play', 4000);
    await hook(page, fn);
    await page.waitForTimeout(90);
    const b = await info(page);
    if (b.state !== 'match' || JSON.stringify(b.score) !== JSON.stringify(a.score)) return true;
  }
  return false;
}
async function waitState(page, st, ms = 5000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { const i = await info(page); if (i.state === st) return true; await page.waitForTimeout(40); }
  return false;
}

(async () => {
  const browser = await chromium.launch();
  for (const [label, vp, scheme, extra] of [
    ['desktop', { width: 1200, height: 900 }, 'light', {}],
    ['phone', { width: 390, height: 844 }, 'dark', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
  ]) {
    const { context, page, errs } = await newCtx(browser, vp, scheme, extra);
    await page.goto(URL + '#spel-tennis');
    await page.click('#howOk');
    await page.waitForSelector('.stage canvas');
    await page.waitForTimeout(300);
    let i = await info(page);
    console.log(label, 'layout', JSON.stringify({ vertical: i.vertical, w: i.cssW, h: i.cssH, Lu: Math.round(i.Lu) }));
    assert(label === 'phone' ? i.vertical : !i.vertical, label + ': orientation (' + (i.vertical ? 'vertical' : 'horizontal') + ')');
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    assert(sw <= vp.width, label + ': no horizontal scroll');
    assert(i.state === 'ready', label + ': ready screen');
    await page.screenshot({ path: SHOT + 'tennis-ready-' + label + '.png' });
    // start: tap / space
    const box = await page.$eval('.stage canvas', (c) => { const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    if (label === 'phone') await page.tap('.stage canvas'); else await page.keyboard.press('Space');
    await page.waitForTimeout(500);
    i = await info(page);
    assert(i.state === 'card', label + ': opponent card after start');
    await page.screenshot({ path: SHOT + 'tennis-card-' + label + '.png' });
    if (label === 'phone') await page.tap('.stage canvas'); else await page.keyboard.press('Space');
    await page.waitForTimeout(200);
    i = await info(page);
    assert(i.state === 'match', label + ': match started');
    // controls
    if (label === 'desktop') {
      await page.mouse.move(box.x + 60, box.y + box.h * 0.2);
      await page.waitForTimeout(400);
      let a = (await info(page)).you;
      await page.mouse.move(box.x + 60, box.y + box.h * 0.8, { steps: 4 });
      await page.waitForTimeout(400);
      let b = (await info(page)).you;
      assert(b - a > 25, 'mouse moves clipboard (' + a.toFixed(1) + ' -> ' + b.toFixed(1) + ')');
      await page.keyboard.down('ArrowUp'); await page.waitForTimeout(350); await page.keyboard.up('ArrowUp');
      const c = (await info(page)).you;
      assert(c < b - 15, 'arrow key moves clipboard (' + b.toFixed(1) + ' -> ' + c.toFixed(1) + ')');
      await page.keyboard.down('s'); await page.waitForTimeout(250); await page.keyboard.up('s');
      const d = await info(page);
      assert(d.you > c + 8, 'S key moves clipboard (' + c.toFixed(1) + ' -> ' + d.you.toFixed(1) + ', ' + d.state + '/' + d.phase + (d.paused ? ' paused' : '') + ')');
      const sy = await page.evaluate(() => window.scrollY);
      assert(sy === 0, 'arrow keys do not scroll the page');
    } else {
      // touch drag along the bottom
      const cdp = await context.newCDPSession(page);
      const y = box.y + box.h * 0.85;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + 40, y }] });
      for (let s = 1; s <= 6; s++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: box.x + 40, y }] });
      await page.waitForTimeout(400);
      const a = (await info(page)).you;
      for (let s = 1; s <= 8; s++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: box.x + 40 + (box.w - 80) * s / 8, y }] }); await page.waitForTimeout(16); }
      await page.waitForTimeout(400);
      const b = (await info(page)).you;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      assert(b - a > 30, 'touch drag moves clipboard (' + a.toFixed(1) + ' -> ' + b.toFixed(1) + ')');
    }
    // let a rally play out a bit for a screenshot
    await waitPhase(page, 'play', 3000);
    await page.waitForTimeout(label === 'phone' ? 350 : 500);
    await page.screenshot({ path: SHOT + 'tennis-play-' + label + '.png' });
    // win a point -> +1 and score
    const before = (await info(page)).total;
    await force(page, 'winPoint');
    await page.waitForTimeout(70);
    await page.screenshot({ path: SHOT + 'tennis-point-' + label + '.png' });
    i = await info(page);
    assert(i.total === before + 1 && i.score[0] >= 1, label + ': winning a point adds to score (' + i.total + ')');
    // pause on blur
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await page.waitForTimeout(100);
    i = await info(page);
    assert(i.paused, label + ': auto-pause on blur');
    await page.screenshot({ path: SHOT + 'tennis-pause-' + label + '.png' });
    const frozen = JSON.stringify((await info(page)).ball);
    await page.waitForTimeout(300);
    assert(JSON.stringify((await info(page)).ball) === frozen, label + ': game frozen while paused');
    if (label === 'phone') await page.tap('.stage canvas'); else await page.keyboard.press('Space');
    await page.waitForTimeout(100);
    assert(!(await info(page)).paused, label + ': resume');
    // win the match: 5 points
    for (let n = 0; n < 8 && (await info(page)).state === 'match'; n++) await force(page, 'winPoint');
    assert(await waitState(page, 'won', 2000), label + ': match won banner');
    await page.waitForTimeout(500);
    await page.screenshot({ path: SHOT + 'tennis-won-' + label + '.png' });
    assert(await waitState(page, 'card', 4000), label + ': next opponent card');
    i = await info(page);
    assert(i.level === 1, label + ': ladder advanced to level 2');
    await page.waitForTimeout(500);
    await page.screenshot({ path: SHOT + 'tennis-card2-' + label + '.png' });
    if (label === 'phone') await page.tap('.stage canvas'); else await page.keyboard.press('Enter');
    await waitState(page, 'match', 2000);
    await force(page, 'winPoint');
    // lose the match
    for (let n = 0; n < 12 && (await info(page)).state === 'match'; n++) await force(page, 'losePoint');
    assert(await waitState(page, 'over', 5000), label + ': game over after losing');
    i = await info(page);
    assert(i.total === 6, label + ': total score 6 (' + i.total + ')');
    await page.waitForTimeout(700);
    await page.screenshot({ path: SHOT + 'tennis-over-' + label + '.png' });
    const rec = await page.evaluate(() => JSON.parse(localStorage.getItem('pz:player')).arcade.tennis);
    assert(rec && rec.best === 6, label + ': finish recorded best 6');
    // restart
    if (label === 'phone') await page.tap('.stage canvas'); else await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    i = await info(page);
    assert(i.state === 'card' && i.total === 0 && i.level === 0, label + ': Opnieuw restarts the ladder');
    // leave the page: destroy must stop everything
    await page.evaluate(() => { location.hash = ''; });
    await page.waitForTimeout(300);
    await page.keyboard.press('Space');
    assert(!errs.length, label + ': no console errors: ' + errs.join(' | '));
    await context.close();
  }
  // reduced motion + data-theme dark quick look on desktop
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 }, 'light', { reducedMotion: 'reduce' });
    await page.goto(URL + '#spel-tennis');
    await page.click('#howOk');
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.keyboard.press('Space'); await page.waitForTimeout(400); await page.keyboard.press('Space');
    await waitPhase(page, 'play', 3000);
    await page.waitForTimeout(600);
    await page.screenshot({ path: SHOT + 'tennis-play-darktheme.png' });
    assert(!errs.length, 'reduced/dark: no console errors: ' + errs.join(' | '));
    await context.close();
  }
  await browser.close();
  console.log(fails ? 'FAILURES: ' + fails : 'ALL UI TESTS PASSED');
  process.exit(fails ? 1 : 0);
})();
