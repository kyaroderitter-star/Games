// Playwright UI test for Torens. Usage: node tests/torens-ui.js
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html';
const assert = (c, m) => { if (!c) { console.log('ASSERT FAIL:', m); process.exitCode = 1; } else console.log('ok -', m); };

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
const info = (page) => page.evaluate(() => {
  const P = window.Pauze, g = P.byId.torens;
  const seed = 'pauze:torens:' + P.today();
  const p = g.generate(seed, P.difficulty(P.today()));
  return { n: p.n, sol: p.solution, regions: p.regions };
});
async function cellBox(page, i) {
  return page.evaluate((i) => { const e = document.querySelectorAll('.tr-c')[i]; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; }, i);
}
const state = (page) => page.evaluate(() => [...document.querySelectorAll('.tr-c')].map((c) => (c.classList.contains('t') ? 'T' : c.classList.contains('x') ? 'x' : c.classList.contains('ax') ? 'a' : '.')).join(''));

(async () => {
  const browser = await chromium.launch();
  // ---------- desktop light ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 });
    await page.goto(URL + '#spel-torens');
    await page.click('#howOk');
    await page.waitForSelector('.tr-c');
    const { n, sol, regions } = await info(page);
    console.log('today n=', n);
    assert((await page.$$('.tr-c')).length === n * n, 'board has n*n cells');
    await page.screenshot({ path: SHOT + 'torens-empty-desktop.png' });

    // tap cycle on cell 0
    let b = await cellBox(page, 0);
    await page.mouse.click(b.x, b.y);
    assert((await state(page))[0] === 'x', 'click -> cross');
    await page.mouse.click(b.x, b.y);
    assert((await state(page))[0] === 'T', 'click -> tower');
    await page.mouse.click(b.x, b.y);
    assert((await state(page))[0] === '.', 'click -> empty');

    // drag crosses across row n-1
    const a = await cellBox(page, (n - 1) * n), z = await cellBox(page, (n - 1) * n + n - 1);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(z.x, z.y, { steps: 4 });
    await page.mouse.up();
    let s = await state(page);
    assert(s.slice((n - 1) * n).split('').every((ch) => ch === 'x'), 'drag paints whole row with crosses');
    // undo the drag in one step
    await page.click('#bUndo');
    s = await state(page);
    assert(s.slice((n - 1) * n).split('').every((ch) => ch === '.'), 'undo removes the whole drag');

    // conflict: two towers in row 0
    b = await cellBox(page, 0);
    for (let k = 0; k < 3; k++) await page.mouse.click(b.x, b.y); // sets cursor to cell 0, back to empty
    await page.keyboard.press('t');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('t');
    s = await state(page);
    assert(s[0] === 'T' && s[2] === 'T', 'keyboard T places towers');
    const bad = await page.$$eval('.tr-c.bad', (x) => x.length);
    assert(bad === 2, 'two conflicting towers highlighted (' + bad + ')');
    // auto-cross toggle
    await page.click('.tr-sw');
    await page.waitForTimeout(100);
    assert((await state(page)).includes('a'), 'auto crosses shown');
    await page.screenshot({ path: SHOT + 'torens-conflict-desktop.png' });
    await page.click('.tr-sw');
    // backspace clear
    await page.focus('.tr-board');
    await page.keyboard.press('Backspace');
    assert((await state(page))[2] === '.', 'backspace clears');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('x');
    assert((await state(page))[0] === 'x', 'X sets cross over tower');

    // hint: should remove wrong tower first
    await page.keyboard.press('ArrowRight');
    const wrong = sol[0] === 1 ? 4 : 1; // a cell in row 0 not in the solution
    await page.evaluate(() => {});
    const wb = await cellBox(page, wrong);
    await page.mouse.click(wb.x, wb.y); await page.mouse.click(wb.x, wb.y);
    assert((await state(page))[wrong] === 'T', 'wrong tower placed');
    await page.click('#bHint');
    await page.waitForTimeout(100);
    assert((await state(page))[wrong] === '.', 'hint removed wrong tower');
    await page.click('#bHint');
    await page.waitForTimeout(150);
    const tCount = (await state(page)).split('').filter((c) => c === 'T').length;
    assert(tCount === 1, 'hint placed one correct tower');
    await page.screenshot({ path: SHOT + 'torens-hint-desktop.png' });

    // reload restores state
    await page.waitForTimeout(400);
    const before = await state(page);
    await page.reload();
    await page.waitForSelector('.tr-c');
    assert((await state(page)) === before, 'state restored after reload');
    // undo still works after reload (history persisted)
    await page.click('#bUndo');
    assert((await state(page)).split('').filter((c) => c === 'T').length === 0, 'undo after reload works');

    // solve by clicking (two clicks each = tower)
    for (let r = 0; r < n; r++) {
      const i = r * n + sol[r];
      const cb = await cellBox(page, i);
      const cur = (await state(page))[i];
      const clicks = cur === '.' ? 2 : cur === 'x' ? 1 : 0;
      for (let k = 0; k < clicks; k++) await page.mouse.click(cb.x, cb.y);
    }
    await page.waitForTimeout(450);
    await page.screenshot({ path: SHOT + 'torens-win-anim.png' });
    await page.waitForSelector('#mTitle');
    const title = await page.textContent('#mTitle');
    assert(/Opgelost/.test(title), 'result dialog shows: ' + title);
    await page.screenshot({ path: SHOT + 'torens-result.png' });
    // reload: done -> read-only
    await page.reload();
    await page.waitForSelector('.tr-c');
    const s2 = await state(page);
    assert(s2.split('').filter((c) => c === 'T').length === n, 'done board shows solution');
    const cb = await cellBox(page, sol[0] === 0 ? 2 : 0);
    await page.mouse.click(cb.x, cb.y);
    assert((await state(page)) === s2, 'done board is read-only');
    await page.screenshot({ path: SHOT + 'torens-done-desktop.png' });
    assert(errs.length === 0, 'no console errors desktop: ' + errs.join(' | '));
    await context.close();
  }
  // ---------- dark, practice hard ----------
  for (const [vp, tag] of [[{ width: 1200, height: 900 }, 'desktop'], [{ width: 390, height: 844 }, 'mobile']]) {
    const { context, page, errs } = await newCtx(browser, vp, 'dark', vp.width < 500 ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {});
    await page.goto(URL + '#oefen-torens');
    await page.click('#howOk');
    await page.waitForSelector('.tr-c');
    // switch to hard
    await page.click('[data-d="3"]');
    await page.waitForSelector('.tr-c');
    const n = Math.round(Math.sqrt(await page.$$eval('.tr-c', (x) => x.length)));
    console.log(tag, 'practice hard n=', n);
    // put some marks
    const box = await cellBox(page, n + 1);
    if (vp.width < 500) {
      await page.touchscreen.tap(box.x, box.y);
      await page.touchscreen.tap(box.x, box.y);
      assert((await state(page))[n + 1] === 'T', 'touch taps cycle to tower');
    } else {
      await page.mouse.click(box.x, box.y); await page.mouse.click(box.x, box.y);
    }
    const b2 = await cellBox(page, 3 * n + 4);
    await page.mouse.click(b2.x, b2.y);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    assert(sw, tag + ' no horizontal scroll');
    await page.screenshot({ path: SHOT + 'torens-dark-' + tag + '.png' });
    // light mobile too
    if (vp.width < 500) {
      await page.emulateMedia({ colorScheme: 'light' });
      await page.screenshot({ path: SHOT + 'torens-light-mobile.png' });
      await page.screenshot({ path: SHOT + 'torens-light-mobile-full.png', fullPage: true });
      // touch drag via dispatched pointer events
      await page.evaluate((n) => {
        const cells = document.querySelectorAll('.tr-c'), board = document.querySelector('.tr-board');
        const pt = (i) => { const r = cells[i].getBoundingClientRect(); return { clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }; };
        const base = { pointerId: 7, pointerType: 'touch', bubbles: true, isPrimary: true, button: 0 };
        board.dispatchEvent(new PointerEvent('pointerdown', { ...base, ...pt(5 * n) }));
        for (let c = 1; c < n; c++) board.dispatchEvent(new PointerEvent('pointermove', { ...base, ...pt(5 * n + c) }));
        board.dispatchEvent(new PointerEvent('pointerup', { ...base, ...pt(5 * n + n - 1) }));
      }, n);
      const st = await state(page);
      assert(st.slice(5 * n, 6 * n).split('').every((c) => c === 'x'), 'touch drag paints row');
    }
    assert(errs.length === 0, tag + ' no console errors: ' + errs.join(' | '));
    await context.close();
  }
  // ---------- data-theme=dark solved board on desktop (all sizes render) ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 });
    await page.goto(URL + '#oefen-torens');
    await page.click('#howOk');
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.click('[data-d="1"]');
    await page.waitForSelector('.tr-c');
    const ok = await page.evaluate(() => {
      const H = window.Pauze._app; return !!H;
    });
    // hint until solved
    for (let k = 0; k < 12; k++) {
      if (await page.$('#mTitle') || await page.$('#bHint[disabled]')) break;
      await page.click('#bHint');
      await page.waitForTimeout(60);
    }
    await page.waitForTimeout(500);
    await page.screenshot({ path: SHOT + 'torens-dark-easy-solved.png' });
    await page.waitForSelector('#mTitle');
    assert(/Opgelost/.test(await page.textContent('#mTitle')), 'solving with hints finishes the puzzle');
    assert(ok && errs.length === 0, 'no console errors (theme): ' + errs.join(' | '));
    await context.close();
  }
  await browser.close();
})();
