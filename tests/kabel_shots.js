// Screenshot scenes for Kabel (visual check). Usage: node tests/kabel_shots.js
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch();
  for (const [name, vp, scheme, extra] of [['desk-light', { width: 1200, height: 900 }, 'light', {}], ['desk-dark', { width: 1200, height: 900 }, 'dark', {}], ['phone-light', { width: 390, height: 844 }, 'light', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }]]) {
    const context = await browser.newContext({ viewport: vp, colorScheme: scheme, ...extra });
    await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
    const page = await context.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto('file:///home/user/pauze/index.html#spel-kabel');
    await page.click('#howOk');
    await page.waitForSelector('.kb-wrap canvas');
    await sleep(500);
    await page.screenshot({ path: SHOT + 'kabel-s-ready-' + name + '.png' });
    await page.keyboard.press('Space');
    // a route that curls around: feed beans constantly
    const turns = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];
    for (let i = 0; i < 26; i++) {
      await page.evaluate(() => { const k = document.querySelector('.kb-wrap')._kabel; const h = k.body[0]; const D = [[1, 0], [0, 1], [-1, 0], [0, -1]][k.dir]; const x = h[0] + D[0], y = h[1] + D[1]; if (x >= 0 && y >= 0 && x < k.dims[0] && y < k.dims[1]) k.placeFood(x, y); });
      if (i % 4 === 3) await page.keyboard.press(turns[(i / 4) | 0]);
      await sleep(140);
      if ((await page.evaluate(() => document.querySelector('.kb-wrap')._kabel.state)) !== 'play') break;
    }
    await page.evaluate(() => { const k = document.querySelector('.kb-wrap')._kabel; for (let i = 0; i < 3; i++) k.spawnObstacle(); });
    await sleep(700);
    if (name.startsWith('phone')) await page.evaluate(() => window.scrollTo(0, document.querySelector('.kb-wrap').getBoundingClientRect().top + scrollY - 120));
    await page.screenshot({ path: SHOT + 'kabel-s-play-' + name + '.png' });
    console.log(name, await page.evaluate(() => { const k = document.querySelector('.kb-wrap')._kabel; return k.state + ' score ' + k.score + ' len ' + k.body.length; }), errs);
    await context.close();
  }
  await browser.close();
})();
