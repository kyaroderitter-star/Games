// Playwright UI test for Lampjes. Usage: node tests/lampjes_ui.js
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
const info = (page, practice) => page.evaluate((practice) => {
  const P = window.Pauze, g = P.byId.lampjes;
  let seed = 'pauze:lampjes:' + P.today(), d = P.difficulty(P.today());
  if (practice) { const pr = JSON.parse(localStorage.getItem('pz:practice:lampjes')); seed = pr.seed; d = pr.diff; }
  const p = g.generate(seed, d);
  return { n: p.n, sol: p.solution, cells: p.cells };
}, practice);
async function cellBox(page, i) {
  return page.evaluate((i) => { const e = document.querySelectorAll('.lj-c')[i]; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; }, i);
}
const state = (page) => page.evaluate(() => [...document.querySelectorAll('.lj-c')].map((c) => (c.classList.contains('w') ? '#' : c.classList.contains('lamp') ? 'L' : c.querySelector('.lj-dot') ? 'o' : '.')).join(''));
async function tap(page, i) { const b = await cellBox(page, i); await page.mouse.click(b.x, b.y); }

(async () => {
  const browser = await chromium.launch();
  for (const [name, vp, scheme] of [['desktop', { width: 1200, height: 900 }, 'light'], ['phone', { width: 390, height: 844 }, 'dark']]) {
    const { context, page, errs } = await newCtx(browser, vp, scheme, name === 'phone' ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {});
    await page.goto(URL + '#spel-lampjes');
    await page.screenshot({ path: SHOT + 'lampjes-howto-' + name + '.png' });
    await page.click('#howOk');
    await page.waitForSelector('.lj-c');
    const { n, sol, cells } = await info(page);
    console.log(name, 'n=', n);
    assert((await page.$$('.lj-c')).length === n * n, name + ': board has n*n cells');
    const noHScroll = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    assert(noHScroll, name + ': no horizontal scroll');
    await page.screenshot({ path: SHOT + 'lampjes-empty-' + name + '.png', fullPage: true });
    const floor = cells.map((c, i) => (c === -2 ? i : -1)).filter((i) => i >= 0);
    const nonSol = floor.filter((i) => !sol.includes(i));

    // tap cycle
    const f0 = nonSol[0];
    await tap(page, f0);
    assert((await state(page))[f0] === 'L', name + ': tap -> lamp');
    await tap(page, f0);
    assert((await state(page))[f0] === 'o', name + ': tap -> dot');
    await tap(page, f0);
    assert((await state(page))[f0] === '.', name + ': tap -> empty');

    // conflicting lamps go red: find two floor cells in the same row segment
    let pair = null;
    for (let r = 0; r < n && !pair; r++) for (let c = 0; c + 1 < n; c++) { const i = r * n + c; if (cells[i] === -2 && cells[i + 1] === -2) { pair = [i, i + 1]; break; } }
    await tap(page, pair[0]); await tap(page, pair[1]);
    const bad = await page.evaluate((p) => p.map((i) => document.querySelectorAll('.lj-c')[i].classList.contains('bad')), pair);
    assert(bad[0] && bad[1], name + ': conflicting lamps flagged');
    await page.screenshot({ path: SHOT + 'lampjes-conflict-' + name + '.png' });
    // undo twice
    await page.click('#bUndo'); await page.click('#bUndo');
    assert(!(await state(page)).includes('L'), name + ': undo removes lamps');

    // hint places a correct lamp
    await page.click('#bHint');
    const s1 = await state(page);
    const placed = [...s1].map((ch, i) => (ch === 'L' ? i : -1)).filter((i) => i >= 0);
    assert(placed.length === 1 && sol.includes(placed[0]), name + ': hint places a correct lamp');
    // wrong lamp -> hint removes it
    await tap(page, nonSol[1]);
    await page.click('#bHint');
    assert((await state(page))[nonSol[1]] !== 'L', name + ': hint removes wrong lamp');

    // persist across reload
    await page.waitForTimeout(400);
    await page.reload();
    await page.waitForSelector('.lj-c');
    assert((await state(page))[placed[0]] === 'L', name + ': board restored after reload');

    // play to near the end: half the lamps by tap, some dots via drag
    const rest = sol.filter((i) => i !== placed[0]);
    for (const i of rest.slice(0, Math.floor(rest.length / 2))) await tap(page, i);
    await page.screenshot({ path: SHOT + 'lampjes-mid-' + name + '.png', fullPage: name === 'phone' });
    for (const i of rest.slice(Math.floor(rest.length / 2), -1)) await tap(page, i);
    // keyboard: move cursor to last lamp spot and press L
    const last = rest[rest.length - 1];
    await page.evaluate(() => document.querySelector('.lj-board').focus());
    // put cursor at cell 0 via arrows
    for (let k = 0; k < n; k++) { await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowLeft'); }
    const lr = Math.floor(last / n), lc = last % n;
    for (let k = 0; k < lr; k++) await page.keyboard.press('ArrowDown');
    for (let k = 0; k < lc; k++) await page.keyboard.press('ArrowRight');
    if (name === 'desktop') await page.screenshot({ path: SHOT + 'lampjes-almost-' + name + '.png' });
    await page.keyboard.press('l');
    await page.waitForTimeout(300);
    await page.screenshot({ path: SHOT + 'lampjes-wave-' + name + '.png' });
    await page.waitForTimeout(1300);
    const dlg = await page.evaluate(() => !document.getElementById('modal').hidden && document.getElementById('mTitle').textContent);
    assert(dlg === 'Opgelost!', name + ': solved dialog shown (' + dlg + ')');
    await page.screenshot({ path: SHOT + 'lampjes-result-' + name + '.png' });
    await page.click('#mClose');
    await page.screenshot({ path: SHOT + 'lampjes-solved-' + name + '.png', fullPage: name === 'phone' });
    // read-only after done
    const before = await state(page);
    await tap(page, nonSol[2]);
    assert((await state(page)) === before, name + ': read-only after solve');
    // reopen: done state rendered
    await page.reload();
    await page.waitForSelector('.lj-c');
    assert(await page.evaluate(() => document.querySelector('.lj-board').classList.contains('won')), name + ': revisit shows solved board');
    assert(errs.length === 0, name + ': no console errors ' + JSON.stringify(errs));
    await context.close();
  }

  // practice puzzles at each difficulty, both themes, screenshot boards
  for (const [d, scheme, vp] of [[1, 'dark', { width: 1200, height: 900 }], [2, 'light', { width: 390, height: 844 }], [3, 'dark', { width: 1200, height: 900 }], [3, 'light', { width: 390, height: 844 }]]) {
    const { context, page, errs } = await newCtx(browser, vp, scheme);
    await page.addInitScript((d) => { localStorage.setItem('pz:seen:lampjes', 'true'); localStorage.setItem('pz:practice:lampjes', JSON.stringify({ seed: 'oefen:lampjes:shot' + d, diff: d })); }, d);
    await page.goto(URL + '#oefen-lampjes');
    await page.waitForSelector('.lj-c');
    const { n, sol } = await info(page, true);
    for (const i of sol.slice(0, Math.ceil(sol.length * 0.6))) await tap(page, i);
    await page.waitForTimeout(400);
    const w = await page.evaluate(() => document.querySelector('.lj-board').getBoundingClientRect().width);
    console.log('practice d' + d, scheme, 'n=' + n, 'board px', Math.round(w));
    await page.screenshot({ path: SHOT + `lampjes-d${d}-${scheme}-${vp.width}.png`, fullPage: vp.width < 500 });
    assert(errs.length === 0, 'practice d' + d + ': no console errors ' + JSON.stringify(errs));
    await context.close();
  }
  await browser.close();
  console.log(fails ? fails + ' FAILURES' : 'ALL OK');
  process.exitCode = fails ? 1 : 0;
})();
