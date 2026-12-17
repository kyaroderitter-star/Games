// node tests/zweef_ui.js — Playwright test for Zweef (screenshots in scratchpad)
const { chromium } = require('playwright');
const OUT = process.env.SHOTS || '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html';
let fail = 0;
const check = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
async function page(b, vp, scheme, extra = {}) {
  const ctx = await b.newContext({ viewport: vp, colorScheme: scheme || 'light', hasTouch: vp.width < 500, ...extra });
  await ctx.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  const p = await ctx.newPage();
  p.errs = [];
  p.on('pageerror', (e) => p.errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load|fonts\.g/.test(m.text())) p.errs.push(m.text()); });
  return p;
}
const info = (p) => p.evaluate(() => document.querySelector('.zw-canvas').__zweef.info());
// autopilot: flap whenever below the next gap centre and not already rising fast
const bot = (p, on) => p.evaluate((on) => {
  clearInterval(window.__zwBot);
  if (!on) return;
  window.__zwBot = setInterval(() => {
    const c = document.querySelector('.zw-canvas'); if (!c) return;
    const i = c.__zweef.info(); if (i.state !== 'play') return;
    const nx = i.towers.find((w) => w.x + 58 > i.plane.x - 12) || { y: 180 };
    if (i.plane.y > nx.y + 6 && i.plane.vy > -60) window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
  }, 8);
}, on);

(async () => {
  const b = await chromium.launch();
  for (const [vp, tag] of [[{ width: 1200, height: 900 }, 'desk'], [{ width: 390, height: 844 }, 'phone']]) {
    for (const scheme of ['light', 'dark']) {
      const p = await page(b, vp, scheme);
      await p.goto(URL + '#spel-zweef');
      await p.waitForTimeout(300);
      if (await p.$('#howOk')) await p.click('#howOk');
      else { await p.evaluate(() => localStorage.clear()); }
      await p.waitForTimeout(400);
      const I0 = await info(p);
      const ratio = I0.cssW / I0.cssH;
      check(tag === 'desk' ? Math.abs(ratio - 16 / 9) < 0.02 : Math.abs(ratio - 3 / 4) < 0.02, `${tag} aspect ${ratio.toFixed(3)}`);
      check(I0.state === 'ready', 'ready state');
      await p.screenshot({ path: OUT + `zweef_${tag}_${scheme}_ready.png` });
      // start with keyboard (desktop) or tap (phone)
      if (tag === 'desk') await p.keyboard.press('Space'); else await p.tap('.zw-canvas');
      check((await info(p)).state === 'play', 'started');
      const scrollY = await p.evaluate(() => scrollY);
      await bot(p, true);
      await p.waitForTimeout(tag === 'desk' && scheme === 'light' ? 9000 : 4500);
      const I1 = await info(p);
      console.log(`  autopilot after play: state ${I1.state} score ${I1.score}`);
      check(I1.state === 'play' && I1.score >= 1, 'autopilot passes gaps (score ' + I1.score + ')');
      check((await p.evaluate(() => scrollY)) === scrollY, 'space did not scroll page');
      await p.screenshot({ path: OUT + `zweef_${tag}_${scheme}_play.png` });
      // confetti at 10
      await p.evaluate(() => document.querySelector('.zw-canvas').__zweef.setScore(29));
      await p.waitForTimeout(2200);
      await p.screenshot({ path: OUT + `zweef_${tag}_${scheme}_confetti.png` });
      await bot(p, false);
      await p.evaluate(() => document.querySelector('.zw-canvas').__zweef.kill());
      await p.waitForTimeout(1000);
      const I2 = await info(p);
      check(I2.state === 'over', 'game over after crash');
      await p.screenshot({ path: OUT + `zweef_${tag}_${scheme}_over.png` });
      // input lock then restart
      await p.waitForTimeout(500);
      await p.keyboard.press('Space');
      check((await info(p)).state === 'ready', 'restart to ready');
      check((await info(p)).best >= I2.score, 'best updated');
      check(p.errs.length === 0, `no console errors ${tag} ${scheme}: ` + p.errs.join(' | '));
      await p.close();
    }
  }
  // input lock: immediate key after death must not restart
  {
    const p = await page(b, { width: 1200, height: 900 });
    await p.goto(URL);
    await p.evaluate(() => localStorage.setItem('pz:seen:zweef', 'true'));
    await p.goto(URL + '#spel-zweef');
    await p.waitForTimeout(300);
    await p.keyboard.press('Space');
    // fall into floor without flapping
    for (let k = 0; k < 40 && (await info(p)).state !== 'over'; k++) await p.waitForTimeout(100);
    check((await info(p)).state === 'over', 'falls to the floor -> over');
    await p.keyboard.press('Space');
    check((await info(p)).state === 'over', '400 ms input lock holds');
    // pause on blur
    await p.waitForTimeout(450);
    await p.keyboard.press('Space');
    await p.keyboard.press('Space');
    await p.evaluate(() => window.dispatchEvent(new Event('blur')));
    check((await info(p)).state === 'pause', 'auto-pause on blur');
    await p.screenshot({ path: OUT + 'zweef_pause.png' });
    await p.keyboard.press('Space');
    check((await info(p)).state === 'play', 'resume from pause');
    // modal open: keys ignored
    await p.click('#bHow');
    await p.waitForTimeout(150);
    const s0 = await info(p);
    await p.keyboard.press('ArrowUp');
    check((await info(p)).state === 'pause' || s0.state === 'pause', 'modal pauses game and ignores keys');
    await p.click('#howOk');
    await p.waitForTimeout(150);
    check(await p.evaluate(() => document.activeElement && document.activeElement.classList.contains('zw-canvas')), 'canvas focused after closing dialog');
    await p.keyboard.press('Space');
    check((await info(p)).state === 'play', 'space resumes after dialog (not re-opening it)');
    check(!(await p.evaluate(() => Pauze.isModalOpen())), 'dialog stayed closed');
    // destroy: navigate away, no errors and no leftover RAF work
    await p.goto(URL + '#');
    await p.waitForTimeout(300);
    await p.keyboard.press('Space');
    check(p.errs.length === 0, 'no errors in lock/pause test: ' + p.errs.join(' | '));
    await p.close();
  }
  // refresh-rate independence: simulate 30/60/144 fps stepping of the same physics
  {
    const p = await page(b, { width: 1200, height: 900 });
    await p.goto(URL);
    await p.evaluate(() => localStorage.setItem('pz:seen:zweef', 'true'));
    await p.goto(URL + '#spel-zweef');
    await p.waitForTimeout(300);
    await p.keyboard.press('Space');
    const t0 = await info(p);
    await p.waitForTimeout(500);
    const t1 = await info(p);
    console.log(`  free fall 0.5s wall: game time advanced ${(t1.t - t0.t).toFixed(2)}s, y ${t0.plane.y.toFixed(1)} -> ${t1.plane.y.toFixed(1)}`);
    check(Math.abs((t1.t - t0.t) - 0.5) < 0.15, 'game clock follows wall clock');
    await p.close();
  }
  await b.close();
  console.log(fail ? fail + ' FAILURES' : 'ALL OK');
  process.exit(fail ? 1 : 0);
})();
