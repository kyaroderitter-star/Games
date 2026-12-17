// node tests/ballon-ui.js — plays Ballon in Chromium at 1366x800: start, steer, game over, restart.
const { chromium } = require('playwright');
const SHOT = process.env.SHOT_DIR || '/tmp/claude-0/s/074761889260/scratchpad';

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1366, height: 800 } });
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const info = () => page.evaluate(() => document.querySelector('#stage canvas').__ballon.info());

  await page.goto('file:///home/user/pauze/index.html#spel-ballon');
  await page.waitForSelector('#stage canvas');
  if (await page.locator('#howOk').isVisible().catch(() => false)) await page.click('#howOk');
  await page.waitForTimeout(300);
  let s = await info();
  ok(s.state === 'ready', 'ready screen');
  ok(Math.abs(s.cssW / s.cssH - 0.75) < 0.01, 'portrait 3:4 canvas ' + s.cssW + 'x' + s.cssH);
  ok(s.cssH <= 800 * 0.78 + 1, 'height capped at 78vh');
  const scroll0 = await page.evaluate(() => window.scrollY);
  await page.keyboard.press('Space');
  await page.waitForTimeout(200);
  ok((await info()).state === 'play', 'space starts');
  ok(await page.evaluate(() => window.scrollY) === scroll0, 'space did not scroll the page');
  // steering checks run without collisions so a crash cannot spoil them
  await page.evaluate(() => document.querySelector('#stage canvas').__ballon.god(true));
  // steer: hold right, then left
  const x0 = (await info()).x;
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(350); await page.keyboard.up('ArrowRight');
  const x1 = (await info()).x;
  ok(x1 > x0 + 15, 'arrow right moves right (' + x0.toFixed(0) + ' -> ' + x1.toFixed(0) + ')');
  await page.keyboard.down('a'); await page.waitForTimeout(700); await page.keyboard.up('a');
  ok((await info()).x < x1 - 15, 'A moves left');
  // pointer hold on the right half
  const box = await page.locator('#stage canvas').boundingBox();
  const xa = (await info()).x;
  await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.5);
  await page.mouse.down(); await page.waitForTimeout(800); await page.mouse.up();
  ok((await info()).x > xa + 10, 'holding the right half steers right');
  // drag: balloon follows the pointer x
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.6);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.6, { steps: 6 });
  await page.waitForTimeout(1100);
  const xd = (await info()).x;
  await page.mouse.up();
  ok(Math.abs(xd - 300 * 0.2) < 25, 'drag: balloon follows finger (x=' + xd.toFixed(0) + ')');
  await page.evaluate(() => document.querySelector('#stage canvas').__ballon.god(false));
  // let it play a few seconds untouched (it will usually hit something), then force a game over
  await page.waitForTimeout(2500);
  s = await info();
  ok(s.alt > 150, 'balloon rose (' + Math.round(s.alt) + ' units, score ' + s.score + ')');
  ok(s.floors.length >= 3 && s.hazards.length >= 1, 'world generated: ' + s.floors.length + ' floors, ' + s.hazards.length + ' hazards');
  await page.screenshot({ path: SHOT + '/kb-ballon-play.png' });
  if (s.state === 'play') await page.evaluate(() => document.querySelector('#stage canvas').__ballon.kill());
  await page.waitForTimeout(1500);
  s = await info();
  ok(s.state === 'over', 'game over after the pop');
  ok(s.best >= s.score, 'best updated (' + s.best + ')');
  await page.screenshot({ path: SHOT + '/kb-ballon-over.png' });
  await page.keyboard.press('Space');
  await page.waitForTimeout(150);
  ok((await info()).state === 'ready', 'space restarts to the ready screen');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  ok((await info()).state === 'play', 'enter starts a new round');
  // pause on blur
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.waitForTimeout(100);
  ok((await info()).state === 'pause', 'blur pauses');
  await page.keyboard.press('Space');
  ok((await info()).state === 'play', 'space resumes');
  // how-to dialog pauses and keys are ignored while open
  await page.click('#bHow');
  await page.waitForTimeout(150);
  ok((await info()).state === 'pause', 'opening the dialog pauses');
  await page.click('#howOk');
  // fairness: simulate far ahead and check every storey has a passable gap
  const fair = await page.evaluate(() => {
    const api = document.querySelector('#stage canvas').__ballon;
    api.setAlt(20000);
    const f = api.info().floors.filter((x) => x.gx != null);
    return f.every((x) => x.gw >= 60 && x.gx - x.gw / 2 >= 12 && x.gx + x.gw / 2 <= 288);
  });
  ok(fair, 'late-game gaps stay wide enough and inside the walls');
  // leaving the page cleans up
  await page.goto('file:///home/user/pauze/index.html#');
  await page.waitForTimeout(200);
  ok(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(fails ? fails + ' FAILURES' : 'ALL OK');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
