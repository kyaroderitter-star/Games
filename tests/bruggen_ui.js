// Playwright UI test for Bruggen. Usage: node tests/bruggen_ui.js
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
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load|net::ERR_FAILED|ERR_NAME|ERR_INTERNET/.test(m.text())) errs.push(m.text()); });
  return { context, page, errs };
}
// the puzzle currently on screen
const puzzle = (page, practice) => page.evaluate((practice) => {
  const P = window.Pauze, g = P.byId.bruggen;
  let seed, d;
  if (practice) { const pr = JSON.parse(localStorage.getItem('pz:practice:bruggen')); seed = pr.seed; d = pr.diff; }
  else { seed = 'pauze:bruggen:' + P.today(); d = P.difficulty(P.today()); }
  return g.generate(seed, d);
}, practice);
const isl = (page, i) => page.evaluate((i) => {
  const r = document.querySelectorAll('.pz-bruggen .bg-i')[i].querySelector('.bg-desk').getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width };
}, i);
const counts = (page) => page.evaluate(() => {
  // read bridge counts from the DOM
  const out = {};
  document.querySelectorAll('.pz-bruggen .bg-b').forEach((g) => (out[g.dataset.b] = g.querySelectorAll('.bg-pl').length));
  return out;
});
async function drag(page, a, b) {
  const A = await isl(page, a), B = await isl(page, b);
  await page.mouse.move(A.x, A.y);
  await page.mouse.down();
  const tx = A.x + Math.sign(B.x - A.x) * A.w * 1.2, ty = A.y + Math.sign(B.y - A.y) * A.w * 1.2;
  await page.mouse.move(tx, ty, { steps: 5 });
  await page.mouse.up();
}
async function clickClick(page, a, b) {
  const A = await isl(page, a), B = await isl(page, b);
  await page.mouse.click(A.x, A.y);
  await page.mouse.click(B.x, B.y);
}

(async () => {
  const browser = await chromium.launch();
  // ---------- desktop light: play today's puzzle to the end ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 });
    await page.goto(URL + '#spel-bruggen');
    await page.click('#howOk');
    await page.waitForSelector('.pz-bruggen .bg-i');
    const p = await puzzle(page);
    console.log('today: ' + p.w + 'x' + p.h + ', ' + p.islands.length + ' islands, d' + p.difficulty);
    assert((await page.$$('.pz-bruggen .bg-i')).length === p.islands.length, 'all islands rendered');
    await page.screenshot({ path: SHOT + 'bruggen-empty-desktop.png' });
    const noHScroll = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert(noHScroll, 'no horizontal scroll');

    // pick an edge with solution > 0; test drag cycle 0 -> 1 -> 2 -> 0
    const e0 = p.solution.findIndex((k) => k > 0);
    const [a0, b0] = p.edges[e0];
    await drag(page, a0, b0);
    assert((await counts(page))[e0] === 1, 'drag adds a bridge');
    await drag(page, b0, a0);
    assert((await counts(page))[e0] === 2, 'drag back makes it double');
    await drag(page, a0, b0);
    assert((await counts(page))[e0] === undefined, 'third drag removes it');
    // click-click
    await clickClick(page, a0, b0);
    assert((await counts(page))[e0] === 1, 'click-click adds a bridge');
    // tap the bridge itself
    const mid = await page.evaluate((e) => { const r = document.querySelector('.pz-bruggen [data-b="' + e + '"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, e0);
    await page.mouse.click(mid.x, mid.y);
    assert((await counts(page))[e0] === 2, 'tapping a bridge cycles it');
    // undo
    await page.click('#bUndo');
    assert((await counts(page))[e0] === 1, 'undo');
    // over-full island turns red: add bridges around an island with number 1 if available
    const one = p.islands.findIndex((x, i) => x[2] === 1 && p.edges.filter(([a, b]) => a === i || b === i).length >= 1);
    if (one >= 0) {
      const e1 = p.edges.findIndex(([a, b]) => a === one || b === one);
      const other = p.edges[e1][0] === one ? p.edges[e1][1] : p.edges[e1][0];
      await page.click('#bReset'); await page.click('#yes');
      await drag(page, one, other); await drag(page, one, other);
      const over = await page.evaluate((i) => document.querySelectorAll('.pz-bruggen .bg-i')[i].classList.contains('over'), one);
      assert(over, 'island over its number is marked red');
      await page.screenshot({ path: SHOT + 'bruggen-over-desktop.png' });
    }
    await page.click('#bReset'); await page.click('#yes');
    assert(Object.keys(await counts(page)).length === 0, 'reset clears board');

    // crossing is blocked
    const crossPair = await page.evaluate(() => {
      const g = window.Pauze.byId.bruggen, P = window.Pauze;
      const pz = g.generate('pauze:bruggen:' + P.today(), P.difficulty(P.today()));
      const G = g._t.prep(pz.w, pz.h, pz.islands);
      for (let e = 0; e < G.E; e++) if (G.cross[e].length) return [e, G.cross[e][0], G.ea[e], G.eb[e], G.ea[G.cross[e][0]], G.eb[G.cross[e][0]]];
      return null;
    });
    if (crossPair) {
      const [e, f, a, b, c, d] = crossPair;
      await drag(page, a, b);
      await drag(page, c, d);
      const cs = await counts(page);
      assert(cs[e] === 1 && cs[f] === undefined, 'crossing bridge refused');
      await page.click('#bReset'); await page.click('#yes');
    } else console.log('(no crossing candidates in today\'s puzzle)');

    // hint adds a correct bridge
    await page.click('#bHint');
    const ch = await counts(page);
    const he = Object.keys(ch).map(Number);
    assert(he.length === 1 && p.solution[he[0]] >= ch[he[0]], 'hint adds one correct bridge');
    await page.click('#bUndo');

    // keyboard: focus board, use Shift+arrow on first edge of island 0
    await page.focus('.pz-bruggen .bg-svg');
    // move focus to island a of a solution edge via the API is not possible; navigate from island 0 using arrows on the bridge graph
    // simple check: Shift+arrow from focused island 0 in a direction with a neighbour
    const f0 = await page.evaluate(() => [...document.querySelectorAll('.pz-bruggen .bg-i')].findIndex((x) => x.classList.contains('foc')));
    const dirs = await page.evaluate((f0) => {
      const g = window.Pauze.byId.bruggen, P = window.Pauze;
      const pz = g.generate('pauze:bruggen:' + P.today(), P.difficulty(P.today()));
      const G = g._t.prep(pz.w, pz.h, pz.islands);
      return G.nb[f0];
    }, f0);
    const kd = dirs.findIndex((e) => e >= 0);
    const KEY = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'][kd];
    await page.keyboard.press('Shift+' + KEY);
    assert((await counts(page))[dirs[kd]] === 1, 'Shift+arrow adds a bridge');
    await page.waitForTimeout(400);
    await page.screenshot({ path: SHOT + 'bruggen-kbd-desktop.png' });
    await page.keyboard.press('Shift+' + KEY);
    await page.keyboard.press('Shift+' + KEY);
    assert((await counts(page))[dirs[kd]] === undefined, 'Shift+arrow cycles back to 0');
    await page.keyboard.press(KEY);
    const foc = await page.evaluate(() => [...document.querySelectorAll('.pz-bruggen .bg-i')].findIndex((x) => x.classList.contains('foc')));
    const ex = dirs[kd];
    const pe = p.edges[ex];
    assert(foc === (pe[0] === f0 ? pe[1] : pe[0]), 'arrow moves focus to neighbour');

    // split-network note: impossible to stage generally; check it is hidden now
    assert(await page.evaluate(() => document.querySelector('.pz-bruggen .bg-note').hidden), 'split note hidden');

    // save/restore mid-game
    await drag(page, a0, b0);
    await page.waitForTimeout(300);
    await page.reload();
    await page.waitForSelector('.pz-bruggen .bg-i');
    assert((await counts(page))[e0] === 1, 'board restored after reload');
    await page.click('#bReset'); await page.click('#yes');

    // solve: apply solution with a mix of drags / click-clicks
    let n = 0;
    for (let e = 0; e < p.edges.length; e++) {
      for (let k = 0; k < p.solution[e]; k++) {
        const [a, b] = p.edges[e];
        if (n++ % 2) await drag(page, a, b); else await clickClick(page, a, b);
      }
      if (e === Math.floor(p.edges.length / 2)) await page.screenshot({ path: SHOT + 'bruggen-mid-desktop.png' });
    }
    await page.waitForTimeout(250);
    await page.screenshot({ path: SHOT + 'bruggen-anim-desktop.png' });
    assert(await page.evaluate(() => document.querySelector('.pz-bruggen').classList.contains('solved')), 'solved state');
    await page.waitForSelector('#mTitle', { timeout: 3000 });
    const title = await page.textContent('#mTitle');
    assert(/Opgelost/.test(title), 'result dialog shows: ' + title);
    await page.screenshot({ path: SHOT + 'bruggen-result-desktop.png' });
    await page.click('#mClose');
    await page.screenshot({ path: SHOT + 'bruggen-solved-desktop.png' });
    // read-only after done & on reload
    await page.reload();
    await page.waitForSelector('.pz-bruggen .bg-i');
    assert(await page.evaluate(() => document.querySelector('.pz-bruggen').classList.contains('solved')), 'done board shown solved after reload');
    const before = JSON.stringify(await counts(page));
    await drag(page, a0, b0);
    assert(JSON.stringify(await counts(page)) === before, 'done board is read-only');
    assert(!(await page.$('#mTitle')), 'no celebration dialog on revisit');
    assert(errs.length === 0, 'no console errors desktop: ' + errs.join(' | '));
    await context.close();
  }
  // ---------- phone dark, practice hard ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 390, height: 844 }, 'dark', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await page.goto(URL + '#oefen-bruggen');
    await page.click('#howOk');
    await page.waitForSelector('.pz-bruggen .bg-i');
    // choose hard
    await page.click('[data-d="3"]');
    await page.waitForSelector('.pz-bruggen .bg-i');
    if (await page.$('#howOk')) await page.click('#howOk');
    const p = await puzzle(page, true);
    console.log('practice: ' + p.w + 'x' + p.h + ', ' + p.islands.length + ' islands, d' + p.difficulty);
    assert(p.difficulty === 3, 'practice hard');
    const noHScroll = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert(noHScroll, 'no horizontal scroll on phone');
    // tap-tap with touch
    const e0 = p.solution.findIndex((k) => k > 0);
    const [a0, b0] = p.edges[e0];
    const A = await isl(page, a0), B = await isl(page, b0);
    console.log('island size on phone: ' + A.w.toFixed(1) + 'px');
    await page.touchscreen.tap(A.x, A.y);
    await page.touchscreen.tap(B.x, B.y);
    assert((await counts(page))[e0] === 1, 'touch tap-tap adds bridge');
    // crossing refused (hard puzzles nearly always have crossing candidates)
    const cr = await page.evaluate(() => {
      const g = window.Pauze.byId.bruggen, pr = JSON.parse(localStorage.getItem('pz:practice:bruggen'));
      const pz = g.generate(pr.seed, pr.diff);
      const G = g._t.prep(pz.w, pz.h, pz.islands);
      for (let e = 0; e < G.E; e++) if (G.cross[e].length) return [e, G.cross[e][0], G.ea[e], G.eb[e], G.ea[G.cross[e][0]], G.eb[G.cross[e][0]]];
      return null;
    });
    if (cr) {
      await page.click('#bReset'); await page.click('#yes');
      const tap2 = async (a, b) => { const P1 = await isl(page, a), P2 = await isl(page, b); await page.touchscreen.tap(P1.x, P1.y); await page.touchscreen.tap(P2.x, P2.y); };
      await tap2(cr[2], cr[3]);
      await tap2(cr[4], cr[5]);
      const cs = await counts(page);
      assert(cs[cr[0]] === 1 && cs[cr[1]] === undefined, 'crossing bridge refused (touch)');
      await page.click('#bReset'); await page.click('#yes');
      await page.touchscreen.tap(A.x, A.y);
      await page.touchscreen.tap(B.x, B.y);
    } else console.log('(no crossing candidates)');
    // solve most of it
    const tot = p.solution.length;
    for (let e = 0; e < tot - 3; e++) for (let k = 0; k < p.solution[e] - (e === e0 ? 1 : 0); k++) {
      const P1 = await isl(page, p.edges[e][0]), P2 = await isl(page, p.edges[e][1]);
      await page.touchscreen.tap(P1.x, P1.y);
      await page.touchscreen.tap(P2.x, P2.y);
    }
    await page.evaluate(() => document.querySelector('.pz-bruggen').scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: SHOT + 'bruggen-phone-dark.png' });
    // hints until done
    for (let k = 0; k < 20 && !(await page.$('#mTitle')); k++) { await page.click('#bHint').catch(() => {}); await page.waitForTimeout(80); }
    await page.waitForSelector('#mTitle', { timeout: 3000 });
    assert(/Opgelost/.test(await page.textContent('#mTitle')), 'hints finish the puzzle');
    await page.click('#mClose');
    await page.evaluate(() => document.querySelector('.pz-bruggen').scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: SHOT + 'bruggen-phone-dark-solved.png' });
    assert(errs.length === 0, 'no console errors phone: ' + errs.join(' | '));
    await context.close();
  }
  // ---------- phone light easy (forced dark attr check too) ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 390, height: 844 }, 'light', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await page.goto(URL + '#oefen-bruggen');
    await page.click('#howOk');
    await page.click('[data-d="1"]');
    await page.waitForSelector('.pz-bruggen .bg-i');
    await page.screenshot({ path: SHOT + 'bruggen-phone-light-easy.png' });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.click('[data-d="2"]');
    await page.waitForSelector('.pz-bruggen .bg-i');
    await page.screenshot({ path: SHOT + 'bruggen-phone-attrdark-medium.png' });
    assert(errs.length === 0, 'no console errors phone light: ' + errs.join(' | '));
    await context.close();
  }
  await browser.close();
  console.log(fails ? fails + ' FAILURES' : 'ALL OK');
  process.exitCode = fails ? 1 : 0;
})();
