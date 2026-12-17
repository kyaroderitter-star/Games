// Playwright UI test for Pixel. Usage: node tests/pixel_ui.js
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/';
const BASE = 'file:///home/user/pauze/index.html';
let fails = 0;
const assert = (c, m) => { if (!c) { fails++; console.log('ASSERT FAIL:', m); } else console.log('ok -', m); };
async function newCtx(browser, vp, scheme = 'light', extra = {}, init) {
  const context = await browser.newContext({ viewport: vp, colorScheme: scheme, ...extra });
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load|net::ERR_FAILED|ERR_NAME|ERR_INTERNET/.test(m.text())) errs.push(m.text()); });
  return { context, page, errs };
}
const px = (page, expr) => page.evaluate((expr) => { const t = document.querySelector('.pz-pixel')._px; return eval(expr); }, expr);
const cellBox = (page, i) => page.evaluate((i) => { const r = document.querySelectorAll('.pz-pixel .px-cell')[i].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; }, i);
const state = (page) => px(page, 't.cells.join("")');
async function solveByMouse(page, skipLast = false) {
  const { w, h, sol } = await px(page, '({w:t.pz.w,h:t.pz.h,sol:Array.from(t.pz.sol)})');
  // clear wrong cells first by reading state
  const runs = [];
  for (let r = 0; r < h; r++) { let c = 0; while (c < w) { if (sol[r * w + c]) { let e = c; while (e + 1 < w && sol[r * w + e + 1]) e++; runs.push([r * w + c, r * w + e]); c = e + 1; } else c++; } }
  const cur = await state(page);
  for (let k = 0; k < runs.length - (skipLast ? 1 : 0); k++) {
    const [a, b] = runs[k];
    if ([...cur.slice(a, b + 1)].every((v) => v === '1')) continue;
    const A = await cellBox(page, a), B = await cellBox(page, b);
    await page.mouse.move(A.x, A.y); await page.mouse.down(); await page.mouse.move(B.x, B.y, { steps: 3 }); await page.mouse.up();
  }
  return runs;
}

(async () => {
  const browser = await chromium.launch();
  /* ---------- desktop, light ---------- */
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 });
    await page.goto(BASE + '#spel-pixel');
    await page.click('#howOk');
    await page.waitForSelector('.pz-pixel .px-cell');
    const info = await px(page, '({w:t.pz.w,name:t.pz.name,kind:t.pz.kind})');
    console.log('daily puzzle:', info);
    const bw = await page.evaluate(() => { const b = document.querySelector('.pz-pixel .px-board').getBoundingClientRect(); const s = document.getElementById('stage').getBoundingClientRect(); return [b.width, s.width, b.height]; });
    assert(bw[0] <= bw[1], 'board fits in stage ' + bw.map(Math.round));
    await page.screenshot({ path: SHOT + 'pixel-desktop-start.png' });
    // click cycles 0 -> 1 -> 2 -> 0
    const c0 = await cellBox(page, 0);
    await page.mouse.click(c0.x, c0.y);
    assert((await state(page))[0] === '1', 'click fills');
    await page.mouse.click(c0.x, c0.y);
    assert((await state(page))[0] === '2', 'second click crosses');
    await page.mouse.click(c0.x, c0.y);
    assert((await state(page))[0] === '0', 'third click clears');
    // right-click X
    await page.mouse.click(c0.x, c0.y, { button: 'right' });
    assert((await state(page))[0] === '2', 'right click crosses');
    await page.mouse.click(c0.x, c0.y, { button: 'right' });
    // drag a row (axis lock: slight vertical wobble stays in row)
    const a = await cellBox(page, 11), b = await cellBox(page, 15);
    await page.mouse.move(a.x, a.y); await page.mouse.down();
    await page.mouse.move(b.x, b.y + a.w * 0.8, { steps: 6 }); await page.mouse.up();
    let st = await state(page);
    assert(st.slice(11, 16) === '11111' && !st.slice(21, 26).includes('1'), 'drag fills a straight row segment');
    // undo the drag via hub button
    await page.click('#bUndo');
    st = await state(page);
    assert(!st.slice(11, 16).includes('1'), 'undo reverts the whole stroke');
    // keyboard: arrows + space, x
    await page.mouse.move(5, 5);
    await page.keyboard.press('ArrowLeft');
    const cur0 = await px(page, 't.cursor');
    await page.keyboard.press('Space');
    assert((await state(page))[cur0] === '1', 'space fills at cursor');
    await page.keyboard.press('x');
    assert((await state(page))[cur0] === '2', 'x crosses at cursor');
    await page.keyboard.press('Backspace');
    assert((await state(page))[cur0] === '0', 'backspace clears');
    // held space paints while moving
    await page.keyboard.down('Space'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.up('Space');
    st = await state(page);
    assert(st[cur0] === '1' && st[cur0 + 1] === '1' && st[cur0 + 2] === '1', 'held space paints 3 cells');
    const sy = await page.evaluate(() => scrollY);
    await page.keyboard.press('ArrowDown');
    assert((await page.evaluate(() => scrollY)) === sy, 'arrows do not scroll the page');
    await page.keyboard.press('Control+z');
    st = await state(page);
    assert(st[cur0] === '0', 'ctrl+z undoes held-space stroke');
    // make a deliberately wrong line -> red clue
    const { w, sol } = await px(page, '({w:t.pz.w,sol:Array.from(t.pz.sol)})');
    await page.click('#bReset'); await page.click('#yes');
    assert(/^0+$/.test(await state(page)), 'reset clears board');
    // fill an entire row: contradiction for any row whose clue is not the full width
    let rowBad = -1;
    for (let r = 0; r < w; r++) if (sol.slice(r * w, r * w + w).some((v) => !v)) { rowBad = r; break; }
    const A = await cellBox(page, rowBad * w), B = await cellBox(page, rowBad * w + w - 1);
    await page.mouse.move(A.x, A.y); await page.mouse.down(); await page.mouse.move(B.x, B.y, { steps: 5 }); await page.mouse.up();
    assert(await page.evaluate((r) => document.querySelectorAll('.pz-pixel .px-rc')[r].classList.contains('bad'), rowBad), 'impossible row gets red clue');
    await page.screenshot({ path: SHOT + 'pixel-desktop-bad.png' });
    // hint fixes a wrong cell
    const before = await state(page);
    await page.click('#bHint');
    const after = await state(page);
    assert(before !== after, 'hint changed a cell');
    const diffI = [...after].findIndex((v, i) => v !== before[i]);
    assert((after[diffI] === '1') === !!sol[diffI], 'hint value is correct');
    await page.keyboard.press('Control+z'); // undo hint
    await page.click('#bReset'); await page.click('#yes');
    // hint on empty board deduces a correct cell
    await page.click('#bHint');
    const hs = await state(page);
    const hi = [...hs].findIndex((v) => v !== '0');
    assert(hi >= 0 && ((hs[hi] === '1') === !!sol[hi]), 'hint on fresh board reveals a correct cell');
    // partial progress shot
    const runs = await solveByMouse(page, true);
    await page.screenshot({ path: SHOT + 'pixel-desktop-mid.png' });
    assert(!(await px(page, 't.done')), 'not done before last run');
    // finish
    const [la, lb] = runs[runs.length - 1];
    const LA = await cellBox(page, la), LB = await cellBox(page, lb);
    await page.mouse.move(LA.x, LA.y); await page.mouse.down(); await page.mouse.move(LB.x, LB.y, { steps: 3 }); await page.mouse.up();
    await page.waitForTimeout(150);
    assert(await px(page, 't.done'), 'puzzle detected as solved');
    await page.waitForTimeout(500);
    await page.screenshot({ path: SHOT + 'pixel-desktop-reveal.png' });
    await page.waitForSelector('#modal:not([hidden])', { timeout: 3000 });
    assert(/Opgelost/.test(await page.textContent('#mTitle')), 'result dialog shows');
    await page.screenshot({ path: SHOT + 'pixel-desktop-result.png' });
    await page.click('#mClose');
    // read-only after solve
    const solvedState = await state(page);
    const c1 = await cellBox(page, 0);
    await page.mouse.click(c1.x, c1.y);
    assert((await state(page)) === solvedState, 'read-only after solve');
    // reload: solved board rendered, no celebration
    await page.evaluate(() => { location.hash = '#'; });
    await page.waitForSelector('.card');
    await page.evaluate(() => { location.hash = '#spel-pixel'; });
    await page.waitForSelector('.pz-pixel .px-board.done');
    assert(await page.isVisible('.pz-pixel .px-reveal.on'), 'reveal name shown when re-opened');
    await page.waitForTimeout(400);
    assert(await page.evaluate(() => document.getElementById('modal').hidden), 'no result dialog when re-opened');
    await page.screenshot({ path: SHOT + 'pixel-desktop-done-reload.png' });
    assert(errs.length === 0, 'no console errors (desktop) ' + errs.join(' | '));
    await context.close();
  }
  /* ---------- save / restore mid-game ---------- */
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 }, 'dark', {}, () => { localStorage.setItem('pz:seen:pixel', 'true'); });
    await page.goto(BASE + '#spel-pixel');
    await page.waitForSelector('.pz-pixel .px-cell');
    for (const i of [0, 5, 22]) { const c = await cellBox(page, i); await page.mouse.click(c.x, c.y); }
    const c = await cellBox(page, 9); await page.mouse.click(c.x, c.y, { button: 'right' });
    await page.waitForTimeout(400);
    const s1 = await state(page);
    // leave the game and come back (file:// localStorage is not reliably visible across reloads in headless Chromium)
    await page.evaluate(() => { location.hash = '#'; });
    await page.waitForSelector('.card');
    await page.evaluate(() => { location.hash = '#spel-pixel'; });
    await page.waitForSelector('.pz-pixel .px-cell');
    const s2 = await state(page);
    assert(s2 === s1, 'progress restored after reload ' + s1 + ' vs ' + s2);
    await page.screenshot({ path: SHOT + 'pixel-desktop-dark.png' });
    assert(errs.length === 0, 'no console errors (restore) ' + errs.join(' | '));
    await context.close();
  }
  /* ---------- phone, dark, 15x15 practice, touch ---------- */
  for (const [diff, seed, tag] of [[3, 'oefen:pixel:ui15', '15'], [1, null, 'pat8']]) {
    const init = `localStorage.setItem('pz:seen:pixel','true');localStorage.setItem('pz:practice:pixel', JSON.stringify({seed:${JSON.stringify(seed)}||window.__patSeed, diff:${diff}}));`;
    let patSeed = null;
    if (!seed) {
      // find a practice seed that yields a pattern
      global.window = global; const fs = require('fs');
      if (!global.Pauze) { eval(fs.readFileSync('/home/user/pauze/js/core.js', 'utf8')); eval(fs.readFileSync('/home/user/pauze/js/games/pixel.js', 'utf8')); }
      for (let k = 0; k < 200 && !patSeed; k++) if (global.Pauze.byId.pixel.generate('oefen:pixel:p' + k, 1).kind === 'pat') patSeed = 'oefen:pixel:p' + k;
    }
    const { context, page, errs } = await newCtx(browser, { width: 390, height: 844 }, 'dark', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
      `window.__patSeed=${JSON.stringify(patSeed)};` + init);
    await page.goto(BASE + '#oefen-pixel');
    await page.waitForSelector('.pz-pixel .px-cell');
    const info = await px(page, '({w:t.pz.w,kind:t.pz.kind,name:t.pz.name})');
    console.log('practice', tag, info);
    const ov = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert(ov[0] <= ov[1], 'no horizontal scroll on phone ' + ov);
    const bw = await page.evaluate(() => { const b = document.querySelector('.pz-pixel .px-board').getBoundingClientRect(); return [b.left, b.right, innerWidth]; });
    assert(bw[0] >= 0 && bw[1] <= bw[2], 'board inside viewport ' + bw.map(Math.round));
    // tap fills, switch to cross mode, tap crosses
    const t0 = await cellBox(page, 0);
    await page.touchscreen.tap(t0.x, t0.y);
    assert((await state(page))[0] === '1', 'tap fills');
    await page.click('.px-seg [data-m=x]');
    const t1 = await cellBox(page, 1);
    await page.touchscreen.tap(t1.x, t1.y);
    assert((await state(page))[1] === '2', 'cross mode tap crosses');
    await page.click('.px-seg [data-m=fill]');
    // touch drag via CDP
    const A = await cellBox(page, info.w * 2), B = await cellBox(page, info.w * 2 + 3);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: A.x, y: A.y }] });
    for (let s = 1; s <= 6; s++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: A.x + (B.x - A.x) * s / 6, y: A.y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const st = await state(page);
    assert(st.slice(info.w * 2, info.w * 2 + 4) === '1111', 'touch drag fills 4 cells');
    await page.evaluate(() => document.querySelector('.pz-pixel').scrollIntoView({ block: 'start' }));
    await page.screenshot({ path: SHOT + 'pixel-phone-' + tag + '.png' });
    // solve it completely with taps → reveal
    await page.evaluate(() => {}); 
    const { w, sol } = await px(page, '({w:t.pz.w,sol:Array.from(t.pz.sol)})');
    const cur = await state(page);
    for (let i = 0; i < sol.length; i++) {
      const want = sol[i] ? '1' : '0';
      let v = cur[i];
      if ((v === '1') === (want === '1')) continue;
      const c = await cellBox(page, i);
      // cycle until right
      for (let k = 0; k < 3 && ((await state(page))[i] === '1') !== (want === '1'); k++) await page.touchscreen.tap(c.x, c.y);
    }
    await page.waitForTimeout(1200);
    assert(await px(page, 't.done'), 'phone puzzle solved');
    await page.click('#mClose').catch(() => {});
    await page.evaluate(() => document.querySelector('.pz-pixel').scrollIntoView({ block: 'start' }));
    await page.screenshot({ path: SHOT + 'pixel-phone-' + tag + '-done.png' });
    assert(errs.length === 0, 'no console errors (phone ' + tag + ') ' + errs.join(' | '));
    await context.close();
  }
  await browser.close();
  console.log(fails ? fails + ' FAILURES' : 'ALL UI CHECKS PASSED');
  process.exit(fails ? 1 : 0);
})();
