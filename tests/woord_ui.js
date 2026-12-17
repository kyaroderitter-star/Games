// Playwright UI test for Woordjacht. Usage: node tests/woord_ui.js
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/';
const BASE = 'file:///home/user/pauze/index.html';
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok -', m); };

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
const todayAnswer = (page) => page.evaluate(() => { const P = window.Pauze; return P.byId.woord.generate('pauze:woord:' + P.today(), P.difficulty(P.today())).answer; });
const practiceAnswer = (page) => page.evaluate(() => { const pr = JSON.parse(localStorage.getItem('pz:practice:woord')); return window.Pauze.byId.woord.generate(pr.seed, pr.diff).answer; });
const rowState = (page, r) => page.evaluate((r) => [...document.querySelectorAll('.wj-row')[r].children].map((t) => (t.className.match(/s(\d)/) || [0, '-'])[1] + t.textContent).join(' '), r);
const msg = (page) => page.evaluate(() => document.querySelector('.wj-msg').textContent);
// a valid word sharing no letters with the answer (prefers frequent words)
const wrongWord = (page, ans, avoid = []) => page.evaluate(([ans, avoid]) => {
  const { answers, allowed } = window.Pauze.byId.woord._lists;
  return answers.concat(allowed).find((w) => w !== ans && !avoid.includes(w) && ![...w].some((c) => ans.includes(c)) && new Set(w).size === 5);
}, [ans, avoid]);
const someWord = (page, ans, avoid = []) => page.evaluate(([ans, avoid]) => {
  const { answers } = window.Pauze.byId.woord._lists;
  const sc = window.Pauze.byId.woord.score;
  return answers.find((w) => w !== ans && !avoid.includes(w) && sc(w, ans).includes(1) && sc(w, ans).includes(2));
}, [ans, avoid]);

async function typeWord(page, w) { await page.keyboard.type(w, { delay: 25 }); await page.keyboard.press('Enter'); await page.waitForTimeout(1750); }

(async () => {
  const browser = await chromium.launch();

  // ---------- desktop light: daily solve ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 }, 'light');
    await page.goto(BASE + '#spel-woord');
    await page.waitForSelector('#howOk');
    await page.screenshot({ path: SHOT + 'woord-howto.png' });
    // keys ignored while the how-to modal is open
    await page.keyboard.type('abc');
    ok((await rowState(page, 0)).replace(/[- ]/g, '') === '', 'typing ignored while modal open');
    await page.click('#howOk');
    await page.waitForSelector('.pz-woord');
    await page.screenshot({ path: SHOT + 'woord-empty-desktop.png' });
    ok(await page.evaluate(() => document.getElementById('bUndo').hidden), 'no undo button (hidden attribute; see shell CSS note)');
    ok(await page.isVisible('#bHint'), 'hint button present');
    const ans = await todayAnswer(page);
    console.log('answer today:', ans);
    // too short
    await page.keyboard.type('ab');
    await page.keyboard.press('Enter');
    ok(/Te weinig/.test(await msg(page)), 'short word message');
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Backspace');
    // not in list -> warning, second Enter accepts
    await page.keyboard.type('qxzvq');
    await page.keyboard.press('Enter');
    ok(/Niet in de woordenlijst/.test(await msg(page)), 'unknown word warning');
    ok((await rowState(page, 0)).includes('-q'), 'row 0 still unrevealed after first Enter');
    // Enter while a shell button has focus must submit, not click the button
    await page.focus('#bHint');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1800);
    ok(!/[-]/.test(await rowState(page, 0)), 'second Enter accepts unknown word: ' + await rowState(page, 0));
    ok(!(await page.evaluate(() => window.Pauze.isModalOpen())), 'Enter on focused button did not trigger it');
    const w2 = await someWord(page, ans);
    await typeWord(page, w2);
    const r1 = await rowState(page, 1);
    ok(/2/.test(r1) && /1/.test(r1), 'mixed feedback row: ' + w2 + ' -> ' + r1);
    // repeated guess rejected
    await page.keyboard.type(w2);
    await page.keyboard.press('Enter');
    ok(/al geprobeerd/.test(await msg(page)), 'repeat guess rejected');
    for (let i = 0; i < 5; i++) await page.keyboard.press('Backspace');
    // key colours
    const keyCls = await page.evaluate((c) => document.querySelector('.wj-k[data-k="' + c + '"]').className, w2[[...w2].findIndex((c, i) => ans[i] === c)]);
    ok(/s2/.test(keyCls), 'keyboard key marked correct: ' + keyCls);
    await page.keyboard.type(ans.slice(0, 3));
    await page.screenshot({ path: SHOT + 'woord-mid-desktop.png' });
    for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace');
    // hint
    await page.click('#bHint');
    await page.waitForTimeout(200);
    ok(await page.isVisible('.wj-hint'), 'hint line visible');
    // solve
    await typeWord(page, ans);
    await page.waitForTimeout(1200);
    ok(await page.evaluate(() => window.Pauze.isModalOpen()), 'result dialog after solving');
    const share = await page.evaluate(() => document.querySelector('#shareTxt') && document.querySelector('#shareTxt').textContent);
    ok(/Poging 3\/6/.test(share) && /(\uD83D\uDFE7){5}/.test(share), 'share has emoji grid: ' + JSON.stringify(share));
    await page.screenshot({ path: SHOT + 'woord-result-desktop.png' });
    await page.click('#mClose');
    await page.screenshot({ path: SHOT + 'woord-solved-desktop.png' });
    // reload: read-only solved board
    await page.reload();
    await page.waitForSelector('.pz-woord');
    await page.waitForTimeout(300);
    ok(await page.evaluate(() => document.querySelector('.pz-woord').classList.contains('ro')), 'read-only after reload');
    ok((await rowState(page, 2)).split(' ').every((x) => x[0] === '2'), 'solved row restored');
    await page.keyboard.type('abcde');
    ok((await rowState(page, 4)).replace(/[- ]/g, '') === '', 'no typing when done');
    ok(!(await page.evaluate(() => window.Pauze.isModalOpen())), 'no celebration on reload');
    await page.screenshot({ path: SHOT + 'woord-readonly-desktop.png' });
    ok(errs.length === 0, 'no console errors (desktop): ' + errs.join(' | '));
    await context.close();
  }

  // ---------- phone dark: practice, on-screen keyboard, failure ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 390, height: 844 }, 'dark', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await page.goto(BASE + '#oefen-woord');
    await page.click('#howOk');
    await page.waitForSelector('.pz-woord');
    const ans = await practiceAnswer(page);
    const used = [];
    const tapWord = async (w) => {
      for (const c of w) await page.tap('.wj-k[data-k="' + c + '"]');
      await page.tap('.wj-k[data-k="enter"]');
      await page.waitForTimeout(1750);
    };
    const w1 = await someWord(page, ans);
    used.push(w1);
    await tapWord(w1);
    const r0 = await rowState(page, 0);
    ok(!r0.includes('-'), 'tapped word revealed: ' + r0);
    const w2 = await wrongWord(page, ans, used);
    used.push(w2);
    await tapWord(w2);
    await page.tap('.wj-k[data-k="' + ans[0] + '"]');
    await page.tap('.wj-k[data-k="' + ans[1] + '"]');
    await page.tap('.wj-k[data-k="back"]');
    ok((await rowState(page, 2)).replace(/[- ]/g, '') === ans[0], 'on-screen backspace works');
    await page.screenshot({ path: SHOT + 'woord-mid-phone-dark.png' });
    const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    ok(noScroll, 'no horizontal scroll on phone');
    await page.tap('.wj-k[data-k="back"]');
    for (let i = 0; i < 4; i++) { const w = await wrongWord(page, ans, used); used.push(w); await tapWord(w); }
    await page.waitForTimeout(1200);
    ok(await page.evaluate(() => window.Pauze.isModalOpen()), 'result dialog after 6 misses');
    const txt = await page.evaluate(() => document.querySelector('#mBody').textContent);
    ok(/niet gelukt/i.test(txt) && /Poging X\/6/.test(txt), 'failed result with share');
    await page.screenshot({ path: SHOT + 'woord-fail-result-phone.png' });
    await page.click('#mClose');
    const endTxt = await page.evaluate(() => document.querySelector('.wj-end').textContent);
    ok(endTxt.toLowerCase().includes(ans), 'answer revealed after failure: ' + endTxt);
    await page.screenshot({ path: SHOT + 'woord-fail-phone-dark.png', fullPage: true });
    ok(errs.length === 0, 'no console errors (phone): ' + errs.join(' | '));
    await context.close();
  }

  // ---------- data-theme=dark on <html>, desktop, hints exhaust ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 }, 'light');
    await page.addInitScript(() => { try { localStorage.setItem('pz:seen:woord', 'true'); } catch {} });
    await page.goto(BASE + '#oefen-woord');
    await page.waitForSelector('.pz-woord');
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    const ans = await practiceAnswer(page);
    const w1 = await someWord(page, ans);
    await typeWord(page, w1);
    const w2 = await wrongWord(page, ans, [w1]);
    await typeWord(page, w2);
    await page.click('#bHint'); await page.waitForTimeout(150);
    await page.click('#bHint'); await page.waitForTimeout(150);
    await page.click('#bHint'); await page.waitForTimeout(150);
    const toast = await page.evaluate(() => document.getElementById('toast').textContent);
    ok(/Geen hint/.test(toast), 'third hint refused: ' + toast);
    const hintN = await page.evaluate(() => document.querySelectorAll('.wj-hint i.on').length);
    ok(hintN === 2, 'two hint letters shown');
    await page.keyboard.type(ans.slice(0, 2));
    await page.screenshot({ path: SHOT + 'woord-dark-attr-desktop.png' });
    // hub navigation away and back keeps progress
    await page.goto(BASE + '#');
    await page.goto(BASE + '#oefen-woord');
    await page.waitForSelector('.pz-woord');
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.waitForTimeout(200);
    ok((await rowState(page, 1)).replace(/[- 0-2]/g, '') === w2, 'progress restored after navigation');
    ok((await rowState(page, 2)).replace(/[- ]/g, '') === ans.slice(0, 2), 'typed letters restored');
    ok(errs.length === 0, 'no console errors (dark attr): ' + errs.join(' | '));
    await context.close();
  }

  // ---------- reduced motion ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 800, height: 900 }, 'light', { reducedMotion: 'reduce' });
    await page.addInitScript(() => { try { localStorage.setItem('pz:seen:woord', 'true'); } catch {} });
    await page.goto(BASE + '#oefen-woord');
    await page.waitForSelector('.pz-woord');
    const ans = await practiceAnswer(page);
    await page.keyboard.type(ans);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    ok((await rowState(page, 0)).split(' ').every((x) => x[0] === '2'), 'instant reveal under reduced motion');
    await page.waitForTimeout(300);
    ok(await page.evaluate(() => window.Pauze.isModalOpen()), 'result shown quickly under reduced motion');
    ok(errs.length === 0, 'no console errors (reduced): ' + errs.join(' | '));
    await context.close();
  }

  await browser.close();
  console.log(fails ? fails + ' FAILURES' : 'ALL OK');
  process.exit(fails ? 1 : 0);
})();
