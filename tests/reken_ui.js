// Playwright UI test for Rekensprint. Usage: node tests/reken_ui.js
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html#spel-reken';
let fails = 0;
const assert = (c, m) => { if (!c) { fails++; console.log('ASSERT FAIL:', m); } else console.log('ok -', m); };

async function newCtx(browser, vp, scheme, extra = {}) {
  const context = await browser.newContext({ viewport: vp, colorScheme: scheme, ...extra });
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load|net::ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  return { context, page, errs };
}
const answer = (page) => page.evaluate(() => {
  const q = document.querySelector('.rk-q').textContent;
  const js = q.replace(/\u00d7/g, '*').replace(/\u00f7/g, '/').replace(/\u2212/g, '-');
  return /^[0-9+\-*/ ]+$/.test(js) ? String(Function('return (' + js + ')')()) : null;
});
const hud = (page) => page.evaluate(() => ({
  score: document.querySelector('.rk-score b').textContent,
  typed: document.querySelector('.rk-a').textContent,
  q: document.querySelector('.rk-q').textContent,
  ov: !document.querySelector('.rk-ov').hidden,
  ovText: document.querySelector('.rk-card').textContent,
  bar: parseFloat((document.querySelector('.rk-time i').style.transform.match(/scaleX\(([\d.]+)\)/) || [0, 1])[1]),
}));
async function waitPlay(page) { await page.waitForFunction(() => document.querySelector('.rk-ov').hidden, null, { timeout: 5000 }); await page.waitForTimeout(200); }
async function solveOne(page, how) {
  const a = await answer(page);
  if (how === 'pad') { for (const d of a) await page.tap('.rk-k[data-k="' + d + '"]'); }
  else await page.keyboard.type(a);
  await page.waitForTimeout(230);
  return a;
}

(async () => {
  const browser = await chromium.launch();
  // ---------- desktop, light: full round ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 }, 'light');
    await page.goto(URL);
    await page.click('#howOk');
    await page.waitForSelector('.pz-reken');
    await page.screenshot({ path: SHOT + 'reken-ready-desktop.png' });
    // keys ignored while hub modal is open
    await page.click('#bHow');
    await page.keyboard.press('Space');
    assert((await hud(page)).ovText.includes('Rekensprint'), 'space ignored while modal open');
    if (await page.evaluate(() => window.Pauze.isModalOpen())) await page.click('#howOk');
    await page.keyboard.press('Space');
    await page.waitForTimeout(250);
    await page.screenshot({ path: SHOT + 'reken-count-desktop.png' });
    await waitPlay(page);
    const h0 = await hud(page);
    assert(!h0.ov && h0.q.length > 2, 'playing, sum shown: ' + h0.q);
    // five correct -> +1s bonus
    for (let k = 0; k < 4; k++) await solveOne(page, 'kb');
    const before = (await hud(page)).bar;
    await solveOne(page, 'kb');
    const after = (await hud(page)).bar;
    assert(after > before - 0.002, 'fifth in a row gives time bonus (' + before.toFixed(3) + ' -> ' + after.toFixed(3) + ')');
    const s1 = await hud(page);
    assert(+s1.score.replace(/\D/g, '') > 0, 'score increased: ' + s1.score);
    await page.screenshot({ path: SHOT + 'reken-play-desktop.png' });
    // wrong answer: -2s
    const a = await answer(page);
    const wrongAns = String((+a + 1) % 10000);
    const b0 = (await hud(page)).bar;
    await page.keyboard.type(wrongAns.length > a.length ? wrongAns : wrongAns);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(120);
    const w = await hud(page);
    assert(w.bar < b0 - 0.025, 'wrong answer costs time (' + b0.toFixed(3) + ' -> ' + w.bar.toFixed(3) + ')');
    await page.screenshot({ path: SHOT + 'reken-wrong-desktop.png' });
    await page.waitForTimeout(700);
    // backspace works
    await page.keyboard.type('9');
    await page.keyboard.press('Backspace');
    assert((await hud(page)).typed === '', 'backspace clears digit');
    // modal open during play -> pauses and ignores digits
    await page.click('#bHow');
    await page.waitForTimeout(150);
    await page.keyboard.type('5');
    assert((await hud(page)).typed === '', 'digits ignored while modal open');
    await page.click('#howOk');
    const p = await hud(page);
    assert(p.ov && /Gepauzeerd/.test(p.ovText) && p.typed === '', 'modal pauses game and digits are ignored');
    await page.keyboard.press('Space');
    await page.waitForTimeout(150);
    assert(!(await hud(page)).ov, 'space resumes');
    // blur pauses
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    assert(/Gepauzeerd/.test((await hud(page)).ovText), 'blur pauses');
    await page.screenshot({ path: SHOT + 'reken-pause-desktop.png' });
    await page.keyboard.press('Space');
    // play a while to ramp difficulty, then wait for the end
    for (let k = 0; k < 25; k++) await solveOne(page, 'kb');
    console.log('   after 30 correct:', (await hud(page)).q, 'level', await page.textContent('.rk-lvl'));
    await page.screenshot({ path: SHOT + 'reken-late-desktop.png' });
    await page.waitForFunction(() => /Tijd!/.test(document.querySelector('.rk-card').textContent), null, { timeout: 80000 });
    await page.waitForTimeout(400);
    const over = await hud(page);
    console.log('   game over text:', over.ovText.replace(/\s+/g, ' ').slice(0, 160));
    assert(/Nieuw record!/.test(over.ovText), 'first game shows Nieuw record!');
    await page.screenshot({ path: SHOT + 'reken-over-desktop.png' });
    const best = await page.evaluate(() => window.Pauze._app.me().arcade.reken);
    assert(best && best.best > 0 && best.plays === 1, 'score recorded by shell: ' + JSON.stringify(best));
    // restart via Enter
    await page.waitForTimeout(500);
    await page.keyboard.press('Enter');
    await waitPlay(page);
    assert(!(await hud(page)).ov && (await hud(page)).score === '0', 'Enter restarts with score 0');
    // navigate away: destroy cleans up (no errors after)
    await page.goto('file:///home/user/pauze/index.html#');
    await page.waitForTimeout(300);
    await page.keyboard.press('Space');
    assert(errs.length === 0, 'desktop: no console errors ' + JSON.stringify(errs));
    await context.close();
  }
  // ---------- phone, dark: touch pad ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 390, height: 844 }, 'dark', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await page.goto(URL);
    await page.tap('#howOk');
    await page.waitForSelector('.pz-reken');
    await page.screenshot({ path: SHOT + 'reken-ready-phone.png' });
    const keyH = await page.evaluate(() => Math.min(...[...document.querySelectorAll('.rk-k')].map((b) => b.getBoundingClientRect().height)));
    const keyW = await page.evaluate(() => Math.min(...[...document.querySelectorAll('.rk-k')].map((b) => b.getBoundingClientRect().width)));
    assert(keyH >= 48 && keyW >= 48, 'pad keys are >= 48px (' + Math.round(keyW) + 'x' + Math.round(keyH) + ')');
    const fits = await page.evaluate(() => { const r = document.querySelector('.pz-reken').getBoundingClientRect(); return { bottom: r.bottom + scrollY, vh: innerHeight, noH: document.documentElement.scrollWidth <= innerWidth }; });
    console.log('   phone game bottom', Math.round(fits.bottom), 'viewport', fits.vh);
    assert(fits.noH, 'phone: no horizontal scroll');
    await page.tap('.rk-ov');
    await waitPlay(page);
    for (let k = 0; k < 10; k++) await solveOne(page, 'pad');
    await page.waitForTimeout(150);
    await page.screenshot({ path: SHOT + 'reken-play-phone.png' });
    for (let k = 0; k < 14; k++) await solveOne(page, 'pad');
    const longA = await answer(page);
    for (const d of String(+longA + 1)) await page.tap('.rk-k[data-k="' + d + '"]');
    await page.tap('.rk-k[data-k="ok"]');
    await page.waitForTimeout(150);
    const wrap = await page.evaluate(() => { const s = document.querySelector('.rk-sum'); return { h: s.getBoundingClientRect().height, fs: parseFloat(getComputedStyle(s).fontSize), sw: s.scrollWidth, cw: s.clientWidth }; });
    assert(wrap.h < wrap.fs * 1.6 && wrap.sw <= wrap.cw + 1, 'phone: long sum stays on one line ' + JSON.stringify(wrap));
    await page.screenshot({ path: SHOT + 'reken-wrong-phone.png' });
    await page.waitForTimeout(700);
    const h = await hud(page);
    assert(+h.score.replace(/\D/g, '') > 100, 'phone: pad answers score (' + h.score + ')');
    // visibility hidden pauses
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    assert(/Gepauzeerd/.test((await hud(page)).ovText), 'phone: hidden tab pauses');
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); });
    await page.screenshot({ path: SHOT + 'reken-pause-phone.png' });
    assert(errs.length === 0, 'phone: no console errors ' + JSON.stringify(errs));
    await context.close();
  }
  await browser.close();
  console.log(fails ? fails + ' FAILURES' : 'ALL OK');
  process.exitCode = fails ? 1 : 0;
})();
