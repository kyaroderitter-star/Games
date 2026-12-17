// Playwright UI test for Zesje. Usage: node tests/zesje_ui.js
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html';
let fails = 0;
const assert = (c, m) => { if (!c) { fails++; console.log('ASSERT FAIL:', m); } else console.log('ok -', m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
const puzzleInfo = (page, practice) => page.evaluate((practice) => {
  const P = window.Pauze, g = P.byId.zesje;
  let seed, d;
  if (practice) { const pr = JSON.parse(localStorage.getItem('pz:practice:zesje')); seed = pr.seed; d = pr.diff; }
  else { seed = 'pauze:zesje:' + P.today(); d = P.difficulty(P.today()); }
  const p = g.generate(seed, d);
  return { givens: p.givens, sol: p.solution, d, clues: p.clues, sym: p.sym };
}, practice);
const boardVals = (page) => page.evaluate(() => [...document.querySelectorAll('.zs-c')].sort((a, b) => a.dataset.i - b.dataset.i).map((c) => +c.querySelector('.zs-v').textContent || 0));
const cell = (page, i) => page.locator('.zs-c[data-i="' + i + '"]');
const cls = (page, i) => cell(page, i).getAttribute('class');

(async () => {
  const browser = await chromium.launch();

  /* ---------------- desktop light: daily ---------------- */
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 });
    await page.goto(URL + '#spel-zesje');
    await page.click('#howOk');
    await page.waitForSelector('.zs-c');
    const info = await puzzleInfo(page);
    console.log('today: difficulty', info.d, 'clues', info.clues, 'sym', info.sym);
    assert((await page.$$('.zs-c')).length === 36, '36 cells');
    assert((await page.$$('.zs-c.gv')).length === info.clues, 'givens rendered');
    await page.screenshot({ path: SHOT + 'zesje-desktop-empty.png' });

    const empties = info.givens.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    const e0 = empties[0];
    // select + pad
    await cell(page, e0).click();
    assert((await cls(page, e0)).includes('sl'), 'cell selected on click');
    const wrongD = info.sol[e0] === 1 ? 2 : 1;
    await page.click('.zs-k[data-d="' + info.sol[e0] + '"]');
    assert((await boardVals(page))[e0] === info.sol[e0], 'pad enters digit');
    // duplicate detection: put the same digit in a peer cell in same row
    const r0 = Math.floor(e0 / 6);
    const peer = empties.find((i) => i !== e0 && Math.floor(i / 6) === r0);
    if (peer != null) {
      await cell(page, peer).click();
      await page.keyboard.press(String(info.sol[e0]));
      assert((await cls(page, peer)).includes('bad') && (await cls(page, e0)).includes('bad'), 'duplicate in row shows red on both cells');
      await sleep(350);
      await page.screenshot({ path: SHOT + 'zesje-desktop-conflict.png' });
      await page.keyboard.press('Backspace');
      assert(!(await cls(page, e0)).includes('bad'), 'clearing removes conflict');
    }
    // undo restores previous digit state
    await page.click('#bUndo');
    assert((await boardVals(page))[peer] === info.sol[e0], 'undo restores cleared digit');
    await page.click('#bUndo');
    await page.click('#bUndo');
    assert((await boardVals(page))[e0] === 0, 'undo back to empty');

    // notes: N toggles, digits add marks, entering digit in peer removes notes
    await cell(page, e0).click();
    await page.keyboard.press('n');
    assert(await page.locator('.zs-nt[aria-pressed=true]').count() === 1, 'N toggles notes mode');
    const dA = info.sol[e0], dB = wrongD;
    await page.keyboard.press(String(dA));
    await page.keyboard.press(String(dB));
    let on = await page.$$eval('.zs-c[data-i="' + e0 + '"] .zs-n i.on', (a) => a.map((x) => +x.textContent));
    assert(on.length === 2 && on.includes(dA) && on.includes(dB), 'two notes set ' + on);
    await sleep(350);
    await page.screenshot({ path: SHOT + 'zesje-desktop-notes.png' });
    await page.click('.zs-nt');
    // place dB somewhere in the same block/row/col of e0 (an empty peer)
    const peers = empties.filter((i) => i !== e0 && (Math.floor(i / 6) === r0 || i % 6 === e0 % 6));
    await cell(page, peers[0]).click();
    await page.keyboard.press(String(dB));
    on = await page.$$eval('.zs-c[data-i="' + e0 + '"] .zs-n i.on', (a) => a.map((x) => +x.textContent));
    assert(on.length === 1 && on[0] === dA, 'placing a digit removes it from peer notes ' + on);
    await page.click('#bUndo');
    on = await page.$$eval('.zs-c[data-i="' + e0 + '"] .zs-n i.on', (a) => a.map((x) => +x.textContent));
    assert(on.length === 2, 'undo restores notes too');

    // keyboard arrows move selection
    await cell(page, 0).click();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    assert((await cls(page, 7)).includes('sl'), 'arrows move selection');
    const scrollY = await page.evaluate(() => scrollY);
    await page.keyboard.press('ArrowDown');
    assert((await page.evaluate(() => scrollY)) === scrollY, 'arrow keys do not scroll page');

    // save/restore: reload page, notes + digits persist
    await cell(page, peers[0]).click();
    await page.keyboard.press(String(info.sol[peers[0]]));
    await sleep(400);
    await page.reload();
    await page.waitForSelector('.zs-c');
    const v2 = await boardVals(page);
    assert(v2[peers[0]] === info.sol[peers[0]], 'digit restored after reload');
    on = await page.$$eval('.zs-c[data-i="' + e0 + '"] .zs-n i.on', (a) => a.length);
    assert(on >= 1, 'notes restored after reload');

    // hint fills a correct cell
    const before = (await boardVals(page)).filter(Boolean).length;
    await page.click('#bHint');
    await sleep(120);
    const after = await boardVals(page);
    assert(after.filter(Boolean).length === before + 1, 'hint fills one cell');
    assert(after.every((v, i) => !v || v === info.sol[i]), 'hint result is correct');
    const msg = await page.textContent('.zs-msg');
    console.log('   hint message:', msg);
    await page.screenshot({ path: SHOT + 'zesje-desktop-hint.png' });
    // wrong entry then hint fixes it
    const emp2 = after.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    await cell(page, emp2[0]).click();
    const wrong = info.sol[emp2[0]] % 6 + 1;
    await page.keyboard.press(String(wrong));
    await page.click('#bHint');
    assert((await boardVals(page))[emp2[0]] === info.sol[emp2[0]], 'hint fixes a wrong entry');

    // solve the rest via keyboard
    const cur = await boardVals(page);
    for (let i = 0; i < 36; i++) {
      if (cur[i]) continue;
      await cell(page, i).click();
      await page.keyboard.press(String(info.sol[i]));
    }
    await page.waitForTimeout(250);
    await page.screenshot({ path: SHOT + 'zesje-desktop-ripple.png' });
    await page.waitForSelector('#modal:not([hidden])', { timeout: 4000 });
    const title = await page.textContent('#mTitle');
    assert(/Opgelost/.test(title), 'result dialog shows: ' + title);
    await page.screenshot({ path: SHOT + 'zesje-desktop-result.png' });
    await page.click('#mClose');
    await sleep(300);
    assert(await page.locator('.pz-zesje.done').count() === 1, 'board in done state');
    // read-only after done
    const vb = await boardVals(page);
    await cell(page, 0).click();
    await page.keyboard.press('Backspace');
    await page.keyboard.press('1');
    assert(JSON.stringify(await boardVals(page)) === JSON.stringify(vb), 'board read-only after solve');
    await page.screenshot({ path: SHOT + 'zesje-desktop-done.png' });
    // reload -> solved board, no dialog
    await page.reload();
    await page.waitForSelector('.zs-c');
    await sleep(1200);
    assert(await page.locator('#modal[hidden]').count() === 1, 'no celebration dialog on revisit');
    assert(JSON.stringify(await boardVals(page)) === JSON.stringify(info.sol), 'done state shows solution');
    assert(errs.length === 0, 'no console errors (desktop): ' + errs.join(' | '));
    await context.close();
  }

  /* ---------------- phone dark: practice hard ---------------- */
  for (const [scheme, vp, name] of [['dark', { width: 390, height: 844 }, 'phone-dark'], ['light', { width: 390, height: 844 }, 'phone-light'], ['dark', { width: 1200, height: 900 }, 'desktop-dark']]) {
    const { context, page, errs } = await newCtx(browser, vp, scheme, vp.width < 500 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {});
    await page.goto(URL + '#oefen-zesje');
    await page.click('#howOk');
    await page.waitForSelector('.zs-c');
    await page.click('.diffs [data-d="3"]');
    await page.waitForSelector('.zs-c');
    const info = await puzzleInfo(page, true);
    console.log(name, 'practice: difficulty', info.d, 'clues', info.clues, 'sym', info.sym);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    assert(sw <= vp.width, name + ': no horizontal scroll (' + sw + ')');
    const box = await page.locator('.zs-board').boundingBox();
    console.log('   board', Math.round(box.width), 'x', Math.round(box.height));
    // play a few moves by tapping
    const empties = info.givens.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    if (vp.width < 500) {
      await cell(page, empties[0]).tap();
      await page.locator('.zs-k[data-d="' + info.sol[empties[0]] + '"]').tap();
      await cell(page, empties[1]).tap();
      await page.locator('.zs-nt').tap();
      await page.locator('.zs-k[data-d="1"]').tap();
      await page.locator('.zs-k[data-d="4"]').tap();
      await page.locator('.zs-k[data-d="6"]').tap();
      assert((await boardVals(page))[empties[0]] === info.sol[empties[0]], name + ': tap entry works');
    } else {
      await cell(page, empties[0]).click();
      await page.keyboard.press(String(info.sol[empties[0]]));
      await cell(page, empties[1]).click();
      await page.keyboard.press('n');
      for (const k of '146') await page.keyboard.press(k);
    }
    await page.evaluate(() => window.scrollTo(0, document.querySelector('.gtop').offsetTop));
    await page.screenshot({ path: SHOT + 'zesje-' + name + '.png' });
    // hint on hard puzzle: run hints until solved, all must be correct
    let n = 0;
    while (n < 40 && !(await page.locator('.pz-zesje.done').count())) {
      await page.locator('#bHint').click();
      n++;
      if (n === 3) await page.screenshot({ path: SHOT + 'zesje-' + name + '-hint.png' });
    }
    assert(await page.locator('.pz-zesje.done').count() === 1, name + ': repeated hints solve the puzzle (' + n + ' hints)');
    await page.waitForSelector('#modal:not([hidden])', { timeout: 4000 });
    await page.screenshot({ path: SHOT + 'zesje-' + name + '-result.png' });
    assert(errs.length === 0, name + ': no console errors: ' + errs.join(' | '));
    await context.close();
  }

  /* ---------------- reset + destroy ---------------- */
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 });
    await page.goto(URL + '#oefen-zesje');
    await page.click('#howOk');
    await page.waitForSelector('.zs-c');
    const info = await puzzleInfo(page, true);
    const empties = info.givens.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    await cell(page, empties[0]).click();
    await page.keyboard.press('3');
    await page.click('#bReset');
    await page.click('#yes');
    assert((await boardVals(page)).filter(Boolean).length === info.clues, 'reset clears the board');
    await page.click('#bUndo');
    assert((await boardVals(page))[empties[0]] === 3, 'reset can be undone');
    // navigate away and type digits: nothing should break
    await page.goto(URL + '#');
    await page.waitForSelector('.card');
    await page.keyboard.press('3');
    await page.keyboard.press('ArrowDown');
    assert(errs.length === 0, 'no console errors after leaving: ' + errs.join(' | '));
    await context.close();
  }
  await browser.close();
  console.log(fails ? fails + ' FAILED' : 'ALL UI TESTS PASSED');
  process.exitCode = fails ? 1 : 0;
})();
