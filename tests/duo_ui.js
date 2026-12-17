// node tests/duo_ui.js — Playwright UI test for Duo (screenshots in scratchpad)
const { chromium } = require('playwright');
const OUT = process.env.SHOTS || '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html';
let fail = 0;
const check = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };

async function page(b, vp, scheme) {
  const ctx = await b.newContext({ viewport: vp, colorScheme: scheme || 'light', hasTouch: vp.width < 500 });
  await ctx.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  const p = await ctx.newPage();
  p.errs = [];
  p.on('pageerror', (e) => p.errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load|fonts\.g/.test(m.text())) p.errs.push(m.text()); });
  return p;
}
const info = (p) => p.evaluate(() => {
  const g = Pauze.byId.duo; const t = Pauze.today();
  const pr = JSON.parse(localStorage.getItem('pz:practice:duo') || 'null');
  const isPr = location.hash.startsWith('#oefen');
  const pz = isPr ? g.generate(pr.seed, pr.diff) : g.generate('pauze:duo:' + t, Pauze.difficulty(t));
  return { n: pz.n, sol: pz.sol, givens: pz.givens };
});
const cellsState = (p) => p.$$eval('.pz-duo .duo-sym', (els) => els.map((e) => +(e.dataset.v || 0)));

(async () => {
  const b = await chromium.launch();
  // ---------- desktop light: interaction ----------
  let p = await page(b, { width: 1200, height: 900 });
  await p.goto(URL + '#spel-duo');
  await p.waitForTimeout(300);
  await p.click('#howOk');
  await p.waitForTimeout(200);
  const gvar = await p.$eval('.pz-duo', (e) => getComputedStyle(e).getPropertyValue('--duo-g').trim() + ' | --g on stage: "' + getComputedStyle(document.getElementById('stage')).getPropertyValue('--g') + '"');
  console.log('colour var:', gvar);
  const I = await info(p);
  check(I.n === 6 || I.n === 8, 'board size ' + I.n);
  await p.screenshot({ path: OUT + 'duo_desk_empty.png' });
  const free = I.givens.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0);
  const c0 = free[0];
  const sel = (i) => `.pz-duo .duo-c[data-i="${i}"]`;
  await p.click(sel(c0));
  check((await cellsState(p))[c0] === 1, 'click -> bean');
  await p.click(sel(c0));
  check((await cellsState(p))[c0] === 2, 'click -> leaf');
  await p.click(sel(c0));
  check((await cellsState(p))[c0] === 0, 'click -> empty');
  await p.click(sel(c0), { button: 'right' });
  check((await cellsState(p))[c0] === 2, 'right click -> leaf (backwards)');
  // givens locked
  const gi = I.givens.findIndex((v) => v >= 0);
  if (gi >= 0) { const before = (await cellsState(p))[gi]; await p.click(sel(gi)); check((await cellsState(p))[gi] === before, 'given locked'); }
  // undo
  await p.click('#bUndo');
  check((await cellsState(p))[c0] === 0, 'undo');
  // keyboard
  await p.focus('.pz-duo .duo-board');
  await p.keyboard.press('Home');
  const curIdx = async () => p.$eval('.pz-duo .duo-c.cur', (e) => +e.dataset.i);
  const startCur = await curIdx();
  await p.keyboard.press('ArrowRight');
  check((await curIdx()) === Math.min(startCur + 1, startCur - (startCur % I.n) + I.n - 1), 'arrow moves cursor');
  // go to a free cell via clicks then keys
  await p.click(sel(c0));
  await p.keyboard.press('Backspace');
  check((await cellsState(p))[c0] === 0, 'backspace clears');
  await p.keyboard.press('b');
  check((await cellsState(p))[c0] === 1, 'B = bean');
  await p.keyboard.press('2');
  check((await cellsState(p))[c0] === 2, '2 = leaf');
  await p.keyboard.press(' ');
  check((await cellsState(p))[c0] === 0, 'space cycles');
  // make a triple violation: find 3 consecutive free cells in some row
  let trip = null;
  for (let r = 0; r < I.n && !trip; r++) for (let c = 0; c + 2 < I.n; c++) { const a = r * I.n + c; if (I.givens[a] < 0 && I.givens[a + 1] < 0 && I.givens[a + 2] < 0) { trip = [a, a + 1, a + 2]; break; } }
  if (trip) {
    for (const i of trip) await p.click(sel(i));
    await p.waitForTimeout(100);
    check((await p.$$('.pz-duo .duo-c.tri')).length >= 3, 'triple marked red');
    await p.screenshot({ path: OUT + 'duo_desk_error.png' });
    for (let k = 0; k < 3; k++) await p.click('#bUndo');
  }
  // broken mark
  const bad = await p.evaluate(() => {
    const t = Pauze.today(); const pz = Pauze.byId.duo.generate('pauze:duo:' + t, Pauze.difficulty(t));
    return pz.marks.find(([a, b]) => pz.givens[a] < 0 && pz.givens[b] < 0) || null;
  });
  if (bad) {
    const [a, b2, t] = bad;
    await p.click(sel(a)); // bean
    await p.click(sel(b2)); if (!t) await p.click(sel(b2)); // same -> breaks ×, different -> breaks =
    check((await p.$$('.pz-duo .duo-m.bad')).length >= 1, 'broken mark turns red');
    await p.click('#bUndo'); await p.click('#bUndo'); if (!t) await p.click('#bUndo');
  }
  check((await cellsState(p)).every((v, i) => (I.givens[i] >= 0 ? v === I.givens[i] + 1 : v === 0)), 'board back to start after undos');
  // hint
  await p.click('#bHint');
  await p.waitForTimeout(150);
  const afterHint = await cellsState(p);
  const hinted = afterHint.findIndex((v, i) => I.givens[i] < 0 && v);
  check(hinted >= 0 && afterHint[hinted] === I.sol[hinted] + 1, 'hint fills a correct cell');
  await p.screenshot({ path: OUT + 'duo_desk_hint.png' });
  // wrong cell, hint corrects it
  const wrongI = free.find((i) => !afterHint[i]);
  const wrongV = I.sol[wrongI] === 0 ? 2 : 1;
  for (let k = 0; k < wrongV; k++) await p.click(sel(wrongI));
  await p.click('#bHint');
  check((await cellsState(p))[wrongI] === I.sol[wrongI] + 1, 'hint corrects a wrong cell');
  // save / restore: reload
  await p.waitForTimeout(400);
  const beforeReload = await cellsState(p);
  await p.reload();
  await p.waitForTimeout(400);
  check(JSON.stringify(await cellsState(p)) === JSON.stringify(beforeReload), 'state restored after reload');
  // solve: click each free cell to solution
  const st = await cellsState(p);
  for (const i of free) {
    const want = I.sol[i] + 1;
    let v = st[i];
    while (v !== want) { await p.click(sel(i)); v = (v + 1) % 3; }
  }
  await p.waitForTimeout(250);
  await p.screenshot({ path: OUT + 'duo_desk_wave.png' });
  check(await p.$eval('.pz-duo .duo-board', (e) => e.classList.contains('done')), 'solved detected');
  await p.waitForTimeout(1200);
  check(await p.$eval('#modal', (e) => !e.hidden), 'result dialog shown');
  await p.screenshot({ path: OUT + 'duo_desk_result.png' });
  await p.keyboard.press('Escape');
  await p.reload();
  await p.waitForTimeout(400);
  const ro = await cellsState(p);
  check(ro.every((v, i) => v === I.sol[i] + 1), 'done: solved board rendered');
  await p.click(sel(free[0]));
  check((await cellsState(p))[free[0]] === I.sol[free[0]] + 1, 'done: read-only');
  await p.screenshot({ path: OUT + 'duo_desk_done.png' });
  check(p.errs.length === 0, 'no console errors desktop: ' + p.errs.join(' | '));
  await p.close();

  // ---------- practice boards: all difficulties, light + dark, desktop + phone ----------
  for (const [vp, tag] of [[{ width: 1200, height: 900 }, 'desk'], [{ width: 390, height: 844 }, 'phone']]) {
    for (const scheme of ['light', 'dark']) {
      for (const d of [1, 3]) {
        p = await page(b, vp, scheme);
        await p.goto(URL);
        await p.evaluate((d) => { localStorage.setItem('pz:seen:duo', 'true'); localStorage.setItem('pz:practice:duo', JSON.stringify({ seed: 'oefen:duo:shot' + d, diff: d })); }, d);
        await p.goto(URL + '#oefen-duo');
        await p.waitForTimeout(400);
        const J = await info(p);
        // play a few correct and one wrong-ish move for visuals
        const fr = J.givens.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0);
        for (const i of fr.slice(0, 5)) { for (let k = 0; k <= J.sol[i]; k++) await p.tap ? await p.click(sel(i)) : 0; }
        const ow = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
        check(!ow, `no horizontal scroll ${tag} ${scheme} d${d}`);
        const bw = await p.$eval('.pz-duo .duo-board', (e) => e.getBoundingClientRect().width);
        console.log(`  board width ${tag} d${d}: ${bw}`);
        await p.screenshot({ path: OUT + `duo_${tag}_${scheme}_d${d}.png`, fullPage: tag === 'phone' });
        check(p.errs.length === 0, `no errors ${tag} ${scheme} d${d}: ` + p.errs.join(' | '));
        await p.close();
      }
    }
  }
  // ---------- touch long press ----------
  p = await page(b, { width: 390, height: 844 });
  await p.goto(URL);
  await p.evaluate(() => { localStorage.setItem('pz:seen:duo', 'true'); localStorage.setItem('pz:practice:duo', JSON.stringify({ seed: 'oefen:duo:lp', diff: 2 })); });
  await p.goto(URL + '#oefen-duo');
  await p.waitForTimeout(300);
  const K = await info(p);
  const fi = K.givens.findIndex((v) => v < 0);
  await p.tap(sel(fi));
  check((await cellsState(p))[fi] === 1, 'tap -> bean');
  const box = await p.$eval(sel(fi), (e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await p.evaluate(({ x, y, s }) => {
    const el = document.querySelector(s);
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', clientX: x, clientY: y, isPrimary: true }));
  }, { ...box, s: sel(fi) });
  await p.waitForTimeout(600);
  await p.evaluate(({ s }) => {
    const el = document.querySelector(s);
    el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true }));
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0 }));
  }, { s: sel(fi) });
  check((await cellsState(p))[fi] === 0, 'long press -> backwards, no extra click');
  check(p.errs.length === 0, 'no errors touch');
  await p.close();
  // ---------- keys with nothing focused go to the board; focus ring visible ----------
  p = await page(b, { width: 1200, height: 900 }, 'dark');
  await p.goto(URL);
  await p.evaluate(() => { localStorage.setItem('pz:seen:duo', 'true'); localStorage.setItem('pz:practice:duo', JSON.stringify({ seed: 'oefen:duo:kb', diff: 3 })); });
  await p.goto(URL + '#oefen-duo');
  await p.waitForTimeout(300);
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('ArrowRight');
  check(await p.evaluate(() => document.activeElement.classList.contains('duo-board')), 'global arrow focuses board');
  check((await p.$eval('.pz-duo .duo-c.cur', (e) => +e.dataset.i)) === 9, 'cursor moved by global arrows');
  const M = await info(p);
  if (M.givens[9] < 0) { await p.keyboard.press('l'); check((await cellsState(p))[9] === 2, 'L places leaf at cursor'); }
  await p.mouse.move(5, 5);
  await p.screenshot({ path: OUT + 'duo_desk_dark_kb.png' });
  check(p.errs.length === 0, 'no errors kb');
  await b.close();
  console.log(fail ? fail + ' FAILURES' : 'ALL OK');
  process.exit(fail ? 1 : 0);
})();
