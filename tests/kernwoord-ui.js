// node tests/kernwoord-ui.js — plays Kernwoord in Chromium at 1366x800 (one win, one loss).
const { chromium } = require('playwright');
const SHOT = process.env.SHOT_DIR || '/tmp/claude-0/s/074761889260/scratchpad';
const URL = 'file:///home/user/pauze/index.html';

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1366, height: 800 } });
  // never talk to the live database
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const closeHow = async () => { const b = page.locator('#howOk'); if (await b.isVisible().catch(() => false)) await b.click(); };

  // ---------- daily: win at clue 3 (wrong guess, skip, right) ----------
  await page.goto(URL + '#spel-kernwoord');
  await page.waitForSelector('.pz-kernwoord');
  await closeHow();
  const info = await page.evaluate(() => {
    const P = window.Pauze, d = P.today();
    const c = P.byId.kernwoord.generate('pauze:kernwoord:' + d, P.difficulty(d)).category;
    return { answer: c.answer, key: c.key, clues: c.clues };
  });
  console.log('today:', info.answer, info.clues.join(', '));
  ok(await page.locator('.kw-clue.on').count() === 1, 'one clue visible at start');
  ok((await page.locator('.kw-clue.on .w').first().innerText()).toLowerCase() === info.clues[0].toLowerCase(), 'first clue shown');
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('kw-in')), 'input has focus after closing the how-to');
  await page.fill('.kw-in', 'xylofoons en trommels');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(250);
  ok(await page.locator('.kw-clue.on').count() === 2, 'wrong guess reveals clue 2');
  ok(await page.locator('.kw-try').count() === 1, 'wrong guess listed');
  // duplicate wrong guess is free
  await page.fill('.kw-in', 'Xylofoons en trommels');
  await page.click('.kw-b.go');
  await page.waitForTimeout(150);
  ok(await page.locator('.kw-clue.on').count() === 2, 'duplicate guess costs nothing');
  // hint
  await page.click('#bHint');
  await page.waitForTimeout(150);
  ok(await page.locator('.kw-hint').isVisible(), 'hint shows key letters');
  const hintTxt = await page.locator('.kw-hint').innerText();
  ok(hintTxt.toLowerCase().includes(info.key[0].toLowerCase()), 'hint shows first letter');
  await page.click('.kw-pass');
  await page.waitForTimeout(200);
  ok(await page.locator('.kw-clue.on').count() === 3, 'skip reveals clue 3');
  await page.screenshot({ path: SHOT + '/kb-kernwoord-play.png' });
  // reload mid-game: progress restored
  await page.reload();
  await page.waitForSelector('.pz-kernwoord');
  await closeHow();
  ok(await page.locator('.kw-clue.on').count() === 3, 'progress restored after reload');
  ok(await page.locator('.kw-hint').isVisible(), 'hint restored after reload');
  await page.fill('.kw-in', info.key);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  ok(await page.locator('.kw-end').isVisible(), 'end panel visible after correct answer');
  ok((await page.locator('.kw-end .a').innerText()) === info.answer, 'official answer shown');
  ok(await page.locator('.kw-clue.on').count() === 5, 'all five clues revealed');
  await page.waitForSelector('#modal:not([hidden])', { timeout: 4000 });
  const modalTxt = await page.locator('#modal').innerText();
  ok(/Kernwoord: geraden bij hint 3\/5 🟥⬜🟩/.test(modalTxt), 'share text in result dialog');
  ok(!modalTxt.includes(info.answer), 'share text does not spoil the answer');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await page.screenshot({ path: SHOT + '/kb-kernwoord-win.png' });
  await page.reload();
  await page.waitForSelector('.pz-kernwoord');
  ok(await page.locator('.kw-form').isHidden(), 'done puzzle is read-only after reload');
  ok(await page.locator('.kw-end').isVisible(), 'done puzzle shows answer after reload');

  // ---------- archive: lose (5 wrong) ----------
  await page.goto(URL + '#dag-kernwoord-2026-12-16');
  await page.waitForSelector('.pz-kernwoord');
  await closeHow();
  const ans2 = await page.evaluate(() => window.Pauze.byId.kernwoord.generate('pauze:kernwoord:2026-12-16', window.Pauze.difficulty('2026-12-16')).category.answer);
  for (const w of ['appelflappen', 'regenjassen', 'trompetten', 'zeilboten']) { await page.fill('.kw-in', w); await page.keyboard.press('Enter'); await page.waitForTimeout(120); }
  ok(await page.locator('.kw-pass').innerText() === 'Opgeven', 'last skip button says Opgeven');
  await page.click('.kw-pass');
  await page.waitForTimeout(400);
  ok(await page.locator('.kw-end.lost').isVisible(), 'loss shows the answer');
  ok((await page.locator('.kw-end .a').innerText()) === ans2, 'loss reveals official answer');
  await page.waitForSelector('#modal:not([hidden])', { timeout: 4000 });
  ok(/Kernwoord: niet geraden 🟥🟥🟥🟥⬜/.test(await page.locator('#modal').innerText()), 'failed share text');
  await page.keyboard.press('Escape');

  // ---------- practice at difficulty 3 loads ----------
  await page.goto(URL + '#oefen-kernwoord');
  await page.waitForSelector('.pz-kernwoord');
  ok(await page.locator('.kw-clue.on').count() >= 1, 'practice puzzle loads');

  ok(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(fails ? fails + ' FAILURES' : 'ALL OK');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
