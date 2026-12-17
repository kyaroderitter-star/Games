// Playwright UI test for Pad. Usage: node tests/pad_ui.js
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
  const P = window.Pauze, g = P.byId.pad;
  let seed, d;
  if (practice) { const pr = JSON.parse(localStorage.getItem('pz:practice:pad')); seed = pr.seed; d = pr.diff; }
  else { seed = 'pauze:pad:' + P.today(); d = (() => { const t = P.today(), d = P.difficulty(t); return d === 3 && P.parseDate(t).getDay() === 0 ? 4 : d; })(); }
  return g.generate(seed, d);
}, practice);
async function centre(page, n, c) {
  const b = await page.$eval('.pd-board', (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width }; });
  const s = b.w / n;
  return { x: b.x + (c % n) * s + s / 2, y: b.y + Math.floor(c / n) * s + s / 2 };
}
const pathLen = (page) => page.$eval('.pd-count', (e) => +e.textContent);
const saved = (page) => page.evaluate(() => { const k = Object.keys(localStorage).find((k) => k.startsWith('pz:prog:pad:pauze')); return k && JSON.parse(localStorage.getItem(k)); });

(async () => {
  const browser = await chromium.launch();
  // ---------- desktop light: drag-solve ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 });
    await page.goto(URL + '#spel-pad');
    await page.screenshot({ path: SHOT + 'pad-howto.png' });
    await page.click('#howOk');
    await page.waitForSelector('.pd-board');
    const p = await puzzle(page);
    console.log('today: n=' + p.n + ' k=' + p.k + ' walls=' + p.walls.length);
    await page.screenshot({ path: SHOT + 'pad-empty-desktop.png' });
    // out-of-order: find a checkpoint >2 adjacent to start? test via keyboard on generic logic instead
    // drag first half of the solution
    const half = Math.floor(p.path.length / 2);
    let pt = await centre(page, p.n, p.path[0]);
    await page.mouse.move(pt.x, pt.y); await page.mouse.down();
    for (let i = 1; i < half; i++) { pt = await centre(page, p.n, p.path[i]); await page.mouse.move(pt.x, pt.y, { steps: 3 }); }
    await page.mouse.up();
    assert((await pathLen(page)) === half, 'drag extended path to ' + half);
    await page.screenshot({ path: SHOT + 'pad-half-desktop.png' });
    // drag back 3 cells retracts
    pt = await centre(page, p.n, p.path[half - 1]);
    await page.mouse.move(pt.x, pt.y); await page.mouse.down();
    for (let i = half - 2; i >= half - 4; i--) { pt = await centre(page, p.n, p.path[i]); await page.mouse.move(pt.x, pt.y, { steps: 3 }); }
    await page.mouse.up();
    assert((await pathLen(page)) === half - 3, 'drag back retracts');
    await page.click('#bUndo');
    assert((await pathLen(page)) === half, 'undo restores previous gesture');
    // tap on a path cell truncates
    pt = await centre(page, p.n, p.path[3]);
    await page.mouse.click(pt.x, pt.y);
    assert((await pathLen(page)) === 4, 'tap on path truncates');
    await page.click('#bUndo');
    assert((await pathLen(page)) === half, 'undo after truncate');
    // tap adjacent extends
    pt = await centre(page, p.n, p.path[half]);
    await page.mouse.click(pt.x, pt.y);
    assert((await pathLen(page)) === half + 1, 'tap adjacent extends');
    // persistence: reload
    await page.waitForTimeout(400);
    await page.reload();
    await page.waitForSelector('.pd-board');
    assert((await pathLen(page)) === half + 1, 'path restored after reload');
    // finish by dragging the rest (fast, large steps to test interpolation)
    pt = await centre(page, p.n, p.path[half]);
    await page.mouse.move(pt.x, pt.y); await page.mouse.down();
    for (let i = half + 1; i < p.path.length; i++) { pt = await centre(page, p.n, p.path[i]); await page.mouse.move(pt.x, pt.y, { steps: 1 }); }
    await page.mouse.up();
    await page.waitForTimeout(500);
    await page.screenshot({ path: SHOT + 'pad-won-anim.png' });
    await page.waitForSelector('#mTitle');
    const t = await page.textContent('#mTitle');
    assert(/Opgelost/.test(t), 'result dialog shows: ' + t);
    await page.screenshot({ path: SHOT + 'pad-result.png' });
    await page.click('#mClose');
    await page.screenshot({ path: SHOT + 'pad-solved-desktop.png' });
    // done & read-only after reload
    await page.reload();
    await page.waitForSelector('.pd-board.done');
    assert((await pathLen(page)) === p.n * p.n, 'solved board shown after reload');
    pt = await centre(page, p.n, p.path[5]);
    await page.mouse.click(pt.x, pt.y);
    assert((await pathLen(page)) === p.n * p.n, 'read-only when done');
    assert(errs.length === 0, 'no console errors (desktop) ' + errs.join(' | '));
    await context.close();
  }
  // ---------- practice: keyboard, hint, out-of-order, dark theme ----------
  for (const d of [1, 2, 3, 4]) {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 }, 'dark');
    await page.goto(URL + '#oefen-pad');
    await page.click('#howOk');
    await page.waitForSelector('.pd-board');
    await page.click('.diffs [data-d="' + d + '"]');
    await page.waitForSelector('.pd-board');
    const p = await puzzle(page, true);
    console.log('practice d' + d + ': n=' + p.n + ' k=' + p.k + ' walls=' + p.walls.length);
    if (d === 3) await page.screenshot({ path: SHOT + 'pad-dark-empty-d3.png' });
    await page.focus('.pd-board');
    // hint extends to next checkpoint
    await page.click('#bHint');
    const L1 = await pathLen(page);
    const cps = p.path.map((c, i) => (p.checkpoints[c] ? i : -1)).filter((i) => i > 0);
    const most = p.n * p.n >= 64 ? Math.round(p.n * p.n / 10) : Infinity;
    assert(L1 === Math.min(cps[0] + 1, 1 + most), 'hint extends up to checkpoint 2 or a short stretch (len ' + L1 + ')');
    // wrong move: go off-solution then hint truncates back
    await page.focus('.pd-board');
    const n = p.n, keyFor = (a, b) => (b === a - n ? 'ArrowUp' : b === a + n ? 'ArrowDown' : b === a + 1 ? 'ArrowRight' : 'ArrowLeft');
    // try a key that deviates from the solution
    const e = p.path[L1 - 1], good = p.path[L1];
    const r = Math.floor(e / n), c = e % n;
    const cand = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n).map(([a, b]) => a * n + b)
      .filter((x) => x !== good && !p.path.slice(0, L1).includes(x) && !p.checkpoints[x] && !p.walls.some(([u, v]) => (u === Math.min(e, x) && v === Math.max(e, x))));
    if (cand.length) {
      await page.keyboard.press(keyFor(e, cand[0]));
      assert((await pathLen(page)) === L1 + 1, 'keyboard wrong step accepted');
      await page.click('#bHint');
      assert((await pathLen(page)) === L1, 'hint truncates to last correct cell');
    }
    // out-of-order: find a non-next checkpoint adjacent to some reachable path end -> test via direct state
    const blocked = await page.evaluate(() => document.querySelector('.pd-msg').textContent);
    void blocked;
    // finish via keyboard
    await page.focus('.pd-board');
    for (let i = (await pathLen(page)); i < p.path.length; i++) await page.keyboard.press(keyFor(p.path[i - 1], p.path[i]));
    await page.waitForSelector('#mTitle', { timeout: 4000 });
    assert(/Opgelost/.test(await page.textContent('#mTitle')), 'keyboard solve d' + d);
    if (d === 3) { await page.click('#mClose'); await page.screenshot({ path: SHOT + 'pad-dark-solved-d3.png' }); }
    assert(errs.length === 0, 'no console errors (practice d' + d + ') ' + errs.join(' | '));
    await context.close();
  }
  // ---------- out-of-order block (constructed via practice seeds search) ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 });
    await page.goto(URL + '#oefen-pad');
    await page.click('#howOk');
    await page.waitForSelector('.pd-board');
    // find a practice seed where checkpoint 3 is adjacent to the start cell
    const found = await page.evaluate(() => {
      const g = window.Pauze.byId.pad;
      for (let i = 0; i < 400; i++) {
        const s = 'oefen:pad:ooo' + i, p = g.generate(s, 1), n = p.n, st = p.path[0];
        const nb = [st - n, st + n, st % n ? st - 1 : -1, st % n < n - 1 ? st + 1 : -1];
        for (const c of nb) if (c >= 0 && c < n * n && p.checkpoints[c] === 3 && !p.walls.some(([a, b]) => a === Math.min(st, c) && b === Math.max(st, c))) {
          localStorage.setItem('pz:practice:pad', JSON.stringify({ seed: s, diff: 1 }));
          return { s, c, st, n };
        }
      }
      return null;
    });
    if (found) {
      await page.reload();
      await page.waitForSelector('.pd-board');
      const a = await centre(page, found.n, found.st), b = await centre(page, found.n, found.c);
      await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 4 }); await page.mouse.up();
      assert((await pathLen(page)) === 1, 'out-of-order checkpoint blocked');
      const msg = await page.textContent('.pd-msg');
      assert(/Eerst 2/.test(msg), 'message: ' + msg);
      await page.screenshot({ path: SHOT + 'pad-blocked.png' });
    } else console.log('skip out-of-order test (no seed found)');
    assert(errs.length === 0, 'no console errors (ooo) ' + errs.join(' | '));
    await context.close();
  }
  // ---------- phone ----------
  for (const scheme of ['light', 'dark']) {
    const { context, page, errs } = await newCtx(browser, { width: 390, height: 844 }, scheme, { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await page.goto(URL + '#spel-pad');
    await page.click('#howOk');
    await page.waitForSelector('.pd-board');
    const p = await puzzle(page);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    assert(sw <= 390, 'no horizontal scroll on phone (' + sw + ')');
    // tap-extend a few cells
    for (let i = 1; i < 6; i++) { const pt = await centre(page, p.n, p.path[i]); await page.touchscreen.tap(pt.x, pt.y); }
    assert((await pathLen(page)) === 6, 'touch taps extend path');
    await page.evaluate(() => document.querySelector('.pd-board').scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: SHOT + 'pad-phone-' + scheme + '.png' });
    assert(errs.length === 0, 'no console errors (phone ' + scheme + ') ' + errs.join(' | '));
    await context.close();
  }
  await browser.close();
  console.log(fails ? fails + ' FAILURES' : 'ALL UI TESTS PASSED');
  process.exitCode = fails ? 1 : 0;
})();
