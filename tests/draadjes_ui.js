// Playwright UI test for Draadjes. Usage: node tests/draadjes_ui.js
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
const puzzle = (page, practice) => page.evaluate((practice) => {
  const P = window.Pauze, g = P.byId.draadjes;
  let seed, d;
  if (practice) { const pr = JSON.parse(localStorage.getItem('pz:practice:draadjes')); seed = pr.seed; d = pr.diff; }
  else { seed = 'pauze:draadjes:' + P.today(); d = P.difficulty(P.today()); }
  return g.generate(seed, d);
}, practice);
async function centre(page, pz, c) {
  const b = await page.$eval('.pz-draadjes .dj-svg', (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width }; });
  const s = b.w / pz.w;
  return { x: b.x + (c % pz.w) * s + s / 2, y: b.y + Math.floor(c / pz.w) * s + s / 2 };
}
async function drawPath(page, pz, path, upto = path.length) {
  let pt = await centre(page, pz, path[0]);
  await page.mouse.move(pt.x, pt.y); await page.mouse.down();
  for (let i = 1; i < upto; i++) { pt = await centre(page, pz, path[i]); await page.mouse.move(pt.x, pt.y, { steps: 4 }); }
  await page.mouse.up();
}
const status = (page) => page.$eval('.pz-draadjes .dj-txt', (e) => e.textContent);
const saved = (page) => page.evaluate(() => { const k = Object.keys(localStorage).find((k) => k.startsWith('pz:prog:draadjes:pauze')); return k && JSON.parse(localStorage.getItem(k)); });

(async () => {
  const browser = await chromium.launch();
  // ---------- desktop light: drag-solve ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 });
    await page.goto(URL + '#spel-draadjes');
    await page.screenshot({ path: SHOT + 'draadjes-howto.png' });
    await page.click('#howOk');
    await page.waitForSelector('.pz-draadjes .dj-svg');
    const pz = await puzzle(page);
    console.log('today: ' + pz.w + 'x' + pz.h + ' pairs=' + pz.pairs.length);
    await page.screenshot({ path: SHOT + 'draadjes-empty-desktop.png' });
    assert((await status(page)).startsWith('0 van ' + pz.pairs.length), 'status starts at 0 van k: ' + (await status(page)));
    // partial: first cable half, second full
    await drawPath(page, pz, pz.sol[0], Math.ceil(pz.sol[0].length / 2));
    await drawPath(page, pz, pz.sol[1]);
    assert((await status(page)).startsWith('1 van'), 'one cable connected: ' + (await status(page)));
    await page.screenshot({ path: SHOT + 'draadjes-partial-desktop.png' });
    // drawing over cable 1 cuts it; drag back restores
    {
      const a = pz.sol[1][Math.floor(pz.sol[1].length / 2)];
      const before = await status(page);
      // retract via drag back on cable 0
      const p0 = pz.sol[0], half = Math.ceil(p0.length / 2);
      let pt = await centre(page, pz, p0[half - 1]);
      await page.mouse.move(pt.x, pt.y); await page.mouse.down();
      pt = await centre(page, pz, p0[0]); await page.mouse.move(pt.x, pt.y, { steps: 12 });
      await page.mouse.up();
      await page.waitForTimeout(300);
      const s0 = await saved(page);
      assert(s0 && s0.data && s0.data.p[0].length === 0, 'drag back to socket retracts cable fully');
      await page.click('#bUndo');
      await page.waitForTimeout(250);
      const s1 = await saved(page);
      assert(s1.data.p[0].length === half, 'undo restores half cable (' + s1.data.p[0].length + ')');
    }
    // finish all cables
    for (let c = 0; c < pz.sol.length; c++) if (c !== 1) await drawPath(page, pz, pz.sol[c]);
    await page.waitForTimeout(350);
    await page.screenshot({ path: SHOT + 'draadjes-solving-desktop.png' });
    await page.waitForTimeout(900);
    const res = await page.$('#mTitle');
    assert(res && /Opgelost/.test(await res.textContent()), 'result dialog shows');
    await page.screenshot({ path: SHOT + 'draadjes-result-desktop.png' });
    await page.keyboard.press('Escape');
    await page.screenshot({ path: SHOT + 'draadjes-solved-desktop.png' });
    // reload: read-only solved board
    await page.reload();
    await page.waitForSelector('.pz-draadjes.done');
    assert(await page.$eval('#bHint', (b) => b.disabled), 'hint disabled when done');
    const st = await status(page);
    assert(st.startsWith(pz.pairs.length + ' van ' + pz.pairs.length) && st.includes('100%'), 'done board fully shown: ' + st);
    // pointer interaction does nothing
    let pt = await centre(page, pz, pz.pairs[0][0]);
    await page.mouse.click(pt.x, pt.y);
    assert((await status(page)) === st, 'read-only when done');
    // browser generator must equal node generator (same seed -> same puzzle everywhere)
    {
      const fs = require('fs');
      global.window = {};
      eval(fs.readFileSync(__dirname + '/../js/core.js', 'utf8'));
      let mod; window.Pauze.register = (g) => (mod = g);
      eval(fs.readFileSync(__dirname + '/../js/games/draadjes.js', 'utf8'));
      const seeds = []; for (let i = 0; i < 6; i++) for (const d of [1, 2, 3]) seeds.push(['det-' + i, d]);
      const inNode = seeds.map(([s, d]) => JSON.stringify(mod.generate(s, d)));
      const inPage = await page.evaluate((seeds) => seeds.map(([s, d]) => { let x; for (let k = 0; k < 3; k++) x = JSON.stringify(Pauze.byId.draadjes.generate(s, d)); return x; }), seeds);
      const first = await page.evaluate((seeds) => seeds.map(([s, d]) => JSON.stringify(Pauze.byId.draadjes.generate(s, d))), seeds);
      assert(inNode.every((x, i) => x === inPage[i] && x === first[i]), 'generator identical in node and browser (18 seeds, repeated calls)');
    }
    assert(!errs.length, 'no console errors (desktop): ' + errs.join(' | '));
    await context.close();
  }
  // ---------- phone dark: keyboard + hint + reset + restore ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 390, height: 844 }, 'dark', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await page.goto(URL + '#oefen-draadjes');
    await page.click('#howOk');
    await page.waitForSelector('.pz-draadjes .dj-svg');
    // switch to Pittig
    await page.click('[data-d="3"]');
    await page.waitForSelector('.pz-draadjes .dj-svg');
    const pz = await puzzle(page, true);
    console.log('practice: ' + pz.w + 'x' + pz.h + ' pairs=' + pz.pairs.length);
    const box = await page.$eval('.pz-draadjes .dj-board', (e) => { const r = e.getBoundingClientRect(); return [r.x, r.width, document.documentElement.scrollWidth]; });
    assert(box[0] >= 0 && box[0] + box[1] <= 390 && box[2] <= 390, 'board fits phone width ' + JSON.stringify(box));
    await page.screenshot({ path: SHOT + 'draadjes-empty-phone-dark.png', fullPage: false });
    // touch-drag one cable via tap events is hard; use keyboard for one cable
    await page.focus('.pz-draadjes .dj-svg');
    const path = pz.sol[0];
    // move cursor to the start socket
    const cur = await page.evaluate(() => 0);
    const sx = path[0] % pz.w, sy = Math.floor(path[0] / pz.w);
    // cursor starts at pairs[0][0] which equals path[0]
    await page.keyboard.press('Enter');
    for (let i = 1; i < path.length; i++) {
      const d = path[i] - path[i - 1];
      await page.keyboard.press(d === 1 ? 'ArrowRight' : d === -1 ? 'ArrowLeft' : d > 0 ? 'ArrowDown' : 'ArrowUp');
    }
    await page.waitForTimeout(200);
    assert((await status(page)).startsWith('1 van'), 'keyboard drew a full cable: ' + (await status(page)));
    // hint draws a cable
    await page.click('#bHint');
    await page.waitForTimeout(200);
    assert((await status(page)).startsWith('2 van'), 'hint connected a cable: ' + (await status(page)));
    await page.screenshot({ path: SHOT + 'draadjes-hint-phone-dark.png' });
    // touch drag a third cable
    {
      const p = pz.sol[2];
      const cdp = await context.newCDPSession(page);
      const pts = [];
      for (const c of p) pts.push(await centre(page, pz, c));
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pts[0].x, y: pts[0].y }] });
      for (let i = 1; i < pts.length; i++) {
        for (let s = 1; s <= 3; s++) {
          const x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * s / 3, y = pts[i - 1].y + (pts[i].y - pts[i - 1].y) * s / 3;
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
        }
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(200);
      const st = await status(page);
      const hinted = pz.sol.map((s) => s.length).indexOf(Math.max(...pz.sol.map((s) => s.length)));
      assert(st.startsWith(hinted === 2 ? '2 van' : '3 van'), 'touch drew a cable: ' + st);
    }
    // restore after reload
    await page.waitForTimeout(300);
    const before = await status(page);
    await page.reload();
    await page.waitForSelector('.pz-draadjes .dj-svg');
    await page.waitForTimeout(100);
    assert((await status(page)) === before, 'restored after reload: ' + before);
    // reset
    await page.click('#bReset');
    await page.click('#yes');
    await page.waitForTimeout(100);
    assert((await status(page)).startsWith('0 van'), 'reset clears board');
    await page.click('#bUndo');
    assert((await status(page)) === before, 'undo after reset restores');
    // hint until solved
    for (let i = 0; i < 20 && !(await page.$('.pz-draadjes.done')); i++) { await page.click('#bHint'); await page.waitForTimeout(60); }
    assert(!!(await page.$('.pz-draadjes.done')), 'hints eventually solve the puzzle');
    await page.waitForTimeout(400);
    await page.screenshot({ path: SHOT + 'draadjes-solving-phone-dark.png' });
    await page.waitForTimeout(1200);
    await page.keyboard.press('Escape');
    await page.screenshot({ path: SHOT + 'draadjes-solved-phone-dark.png' });
    assert(!errs.length, 'no console errors (phone): ' + errs.join(' | '));
    await context.close();
  }
  // ---------- cutting a cable while drawing, and restoring it by drawing back ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 });
    await page.goto(URL + '#oefen-draadjes');
    await page.click('#howOk');
    let pz, sc;
    for (let tries = 0; tries < 10; tries++) {
      await page.click('[data-d="2"]');
      await page.waitForSelector('.pz-draadjes .dj-svg');
      pz = await puzzle(page, true);
      const W = pz.w, owner = {}, sock = new Set(pz.pairs.flat());
      pz.sol.forEach((p, c) => p.forEach((x) => (owner[x] = c)));
      for (let c = 0; c < pz.pairs.length && !sc; c++) for (const s of pz.pairs[c]) {
        for (const n of [s - W, s + W, (s % W) ? s - 1 : -1, (s % W < W - 1) ? s + 1 : -1]) if (n >= 0 && n < W * W && !sock.has(n) && owner[n] !== c) { sc = { c, s, n, d: owner[n] }; break; }
        if (sc) break;
      }
      if (sc) break;
    }
    await drawPath(page, pz, pz.sol[sc.d]);
    assert((await status(page)).startsWith('1 van'), 'victim cable connected');
    let pt = await centre(page, pz, sc.s);
    await page.mouse.move(pt.x, pt.y); await page.mouse.down();
    pt = await centre(page, pz, sc.n); await page.mouse.move(pt.x, pt.y, { steps: 5 });
    const mid = await status(page);
    assert(mid.startsWith('0 van'), 'drawing over another cable cuts it: ' + mid);
    pt = await centre(page, pz, sc.s); await page.mouse.move(pt.x, pt.y, { steps: 5 });
    assert((await status(page)).startsWith('1 van'), 'drawing back restores the cut cable');
    await page.mouse.up();
    assert(!errs.length, 'no console errors (cut): ' + errs.join(' | '));
    await context.close();
  }
  // ---------- dark via data-theme, desktop, d1 practice for looks ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 }, 'light', { reducedMotion: 'reduce' });
    await page.goto(URL + '#oefen-draadjes');
    await page.click('#howOk');
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.click('[data-d="1"]');
    await page.waitForSelector('.pz-draadjes .dj-svg');
    const pz = await puzzle(page, true);
    for (let c = 0; c < pz.sol.length - 1; c++) await drawPath(page, pz, pz.sol[c]);
    await drawPath(page, pz, pz.sol[pz.sol.length - 1], 2);
    await page.screenshot({ path: SHOT + 'draadjes-d1-darktheme.png' });
    await drawPath(page, pz, pz.sol[pz.sol.length - 1]);
    await page.waitForTimeout(200);
    assert(!!(await page.$('.pz-draadjes.done')) && !(await page.$('.pz-draadjes.solving')), 'reduced motion: solved without pulse animation');
    assert(!errs.length, 'no console errors (theme): ' + errs.join(' | '));
    await context.close();
  }
  await browser.close();
  console.log(fails ? 'FAILURES: ' + fails : 'ALL UI TESTS PASSED');
  process.exit(fails ? 1 : 0);
})();
