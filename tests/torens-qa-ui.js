// QA Playwright test for Torens (independent from torens-ui.js). Usage: node tests/torens-qa-ui.js
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html';
let failed = 0;
const ok = (c, m) => { if (!c) { failed++; console.log('FAIL -', m); } else console.log('ok   -', m); };

// Counts live window/document listeners + RAF + intervals/timeouts so leaks show up.
const LEAK_PROBE = () => {
  const live = new Map();
  const wrap = (target, name) => {
    const add = target.addEventListener, rem = target.removeEventListener;
    target.addEventListener = function (t, f, o) { const k = name + ':' + t; const s = live.get(k) || new Set(); s.add(f); live.set(k, s); return add.call(this, t, f, o); };
    target.removeEventListener = function (t, f, o) { const s = live.get(name + ':' + t); if (s) s.delete(f); return rem.call(this, t, f, o); };
  };
  wrap(window, 'win'); wrap(document, 'doc');
  let rafs = 0; const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = function (f) { return raf.call(window, (t) => { rafs++; f(t); }); };
  let ivs = new Set(); const si = window.setInterval, ci = window.clearInterval;
  window.setInterval = function (...a) { const id = si.apply(window, a); ivs.add(id); return id; };
  window.clearInterval = function (id) { ivs.delete(id); return ci.call(window, id); };
  let ros = 0; const RO = window.ResizeObserver;
  window.ResizeObserver = class extends RO { constructor(cb) { super(cb); ros++; } disconnect() { ros--; return super.disconnect(); } };
  window.__leak = () => ({ listeners: Object.fromEntries([...live].map(([k, s]) => [k, s.size]).filter(([, v]) => v)), ivs: ivs.size, ros, rafs });
};

async function open(browser, vp, scheme = 'light', hash = '#spel-torens', ls = null) {
  const context = await browser.newContext({ viewport: vp, colorScheme: scheme, deviceScaleFactor: vp.width < 500 ? 3 : 1, hasTouch: vp.width < 500 });
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await context.addInitScript(LEAK_PROBE);
  if (ls) await context.addInitScript((ls) => { if (!sessionStorage.__init) { sessionStorage.__init = 1; for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); } }, ls);
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  await page.goto(URL + hash);
  if (await page.$('#howOk')) await page.click('#howOk');
  if (hash !== '#') await page.waitForSelector('.tr-c');
  return { context, page, errs };
}
const puzzle = (page) => page.evaluate(() => {
  const P = window.Pauze; const g = P.byId.torens;
  const p = g.generate('pauze:torens:' + P.today(), P.difficulty(P.today()));
  return { n: p.n, sol: p.solution, regions: p.regions, seed: 'pauze:torens:' + P.today(), d: P.difficulty(P.today()) };
});
const board = (page) => page.evaluate(() => [...document.querySelectorAll('.pz-torens .tr-c')].map((c) => (c.classList.contains('t') ? 'T' : c.classList.contains('x') ? 'x' : c.classList.contains('ax') ? 'a' : '.') + (c.classList.contains('bad') ? '!' : '')));
async function tap(page, i, opts = {}) {
  const b = await page.evaluate((i) => { const e = document.querySelectorAll('.pz-torens .tr-c')[i]; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, i);
  if (opts.touch) await page.touchscreen.tap(b.x, b.y);
  else await page.mouse.click(b.x, b.y, opts);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch();
  /* ================= desktop light: rules, tools, full play ================= */
  {
    const { page, errs, context } = await open(browser, { width: 1200, height: 900 });
    const pz = await puzzle(page);
    const { n, sol, regions } = pz;
    console.log('today seed', pz.seed, 'difficulty', pz.d, 'n', n);
    // same puzzle as node
    global.window = {}; require('../js/core.js'); require('../js/games/torens.js');
    const np = window.Pauze.byId.torens.generate(pz.seed, pz.d);
    ok(np.regions.join() === regions.join() && np.solution.join() === sol.join(), 'browser and node generate the identical daily puzzle');
    ok((await board(page)).length === n * n, 'n*n cells rendered');

    // conflict: two towers in one row (solution cell of row 0 + a non-adjacent cell in same row)
    const c0 = sol[0], other = c0 >= 3 ? 0 : n - 1;
    await page.keyboard.press('Escape');
    await tap(page, c0); await tap(page, c0); // tower
    await tap(page, other); await tap(page, other);
    let s = await board(page);
    ok(s[c0] === 'T!' && s[other] === 'T!', 'two towers in a row are both marked as conflicting');
    // touching diagonally
    await page.click('#bUndo'); await page.click('#bUndo');
    s = await board(page);
    ok(s[other] === '.' && s[c0] === 'T', 'undo steps back one move at a time');
    await page.click('#bUndo');
    ok((await board(page))[c0] === 'x', 'undo tower -> cross');
    await page.click('#bUndo');
    s = await board(page);
    ok(s.every((v) => v === '.'), 'undo back to empty board');
    // diagonal touch in different regions/rows/cols
    let a = -1, b2 = -1;
    for (let r = 0; r < n - 1 && a < 0; r++) for (let c = 0; c < n - 1; c++) { const i = r * n + c, j = (r + 1) * n + c + 1; if (regions[i] !== regions[j]) { a = i; b2 = j; break; } }
    await page.evaluate(() => document.querySelector('.tr-board').focus());
    for (const i of [a, b2]) { await tap(page, i); await tap(page, i); }
    s = await board(page);
    ok(s[a] === 'T!' && s[b2] === 'T!', 'diagonally touching towers are conflicting');
    // same region conflict
    const reg0 = regions.map((g, i) => (g === regions[0] ? i : -1)).filter((i) => i >= 0);
    await page.click('#bReset'); await page.click('#yes');
    s = await board(page);
    ok(s.every((v) => v === '.'), 'reset (via confirm dialog) clears the board');
    if (reg0.length > 2) {
      let p = -1, q = -1;
      for (const i of reg0) for (const j of reg0) if (i < j && Math.floor(i / n) !== Math.floor(j / n) && i % n !== j % n && (Math.abs(Math.floor(i / n) - Math.floor(j / n)) > 1 || Math.abs(i % n - j % n) > 1)) { if (p < 0) { p = i; q = j; } }
      if (p >= 0) {
        for (const i of [p, q]) { await tap(page, i); await tap(page, i); }
        s = await board(page);
        ok(s[p] === 'T!' && s[q] === 'T!', 'two towers in one region are conflicting');
        await page.click('#bReset'); await page.click('#yes');
      }
    }
    // keyboard: focus board, move to sol cell of row 1 and press T
    await page.focus('.tr-board');
    const before = await page.evaluate(() => window.scrollY);
    // cursor goes to last tapped cell; navigate to (0,0) first
    for (let k = 0; k < n; k++) { await page.keyboard.press('ArrowUp'); }
    for (let k = 0; k < n; k++) { await page.keyboard.press('ArrowLeft'); }
    const cur = await page.evaluate(() => [...document.querySelectorAll('.tr-c')].findIndex((c) => c.classList.contains('cur')));
    // cursor wraps; compute target moves from current
    const target = 1 * n + sol[1];
    const cr = Math.floor(cur / n), cc = cur % n;
    for (let k = 0; k < (1 - cr + n) % n; k++) await page.keyboard.press('ArrowDown');
    for (let k = 0; k < (sol[1] - cc + n) % n; k++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('t');
    s = await board(page);
    ok(s[target] === 'T', 'keyboard arrows + T place a tower');
    await page.keyboard.press('x');
    ok((await board(page))[target] === 'x', 'X turns it into a cross');
    await page.keyboard.press('Backspace');
    ok((await board(page))[target] === '.', 'Backspace clears');
    await page.keyboard.press(' '); await page.keyboard.press('Enter');
    ok((await board(page))[target] === 'T', 'Space then Enter cycles to tower');
    ok((await page.evaluate(() => window.scrollY)) === before, 'arrow/space keys do not scroll the page');
    ok(await page.evaluate(() => document.querySelector('.tr-board').classList.contains('kb')), 'keyboard focus cursor is visible');
    // auto-cross switch
    ok(await page.evaluate(() => document.querySelector('.tr-sw').getAttribute('aria-checked')) === 'false', 'auto crosses off by default');
    await page.click('.tr-sw');
    s = await board(page);
    ok(s.filter((v) => v === 'a').length > 2 * n - 2, 'auto crosses mark ruled-out cells');
    await page.click('.tr-sw');
    ok((await board(page)).filter((v) => v === 'a').length === 0, 'switching off removes auto crosses');
    // drag paints crosses on an empty row (row n-1) with mouse
    const rowStart = (n - 1) * n;
    const pa = await page.evaluate((i) => { const r = document.querySelectorAll('.tr-c')[i].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, rowStart);
    const pb = await page.evaluate((i) => { const r = document.querySelectorAll('.tr-c')[i].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, rowStart + n - 1);
    await page.mouse.move(...pa); await page.mouse.down(); await page.mouse.move(...pb, { steps: 2 }); await page.mouse.up();
    s = await board(page);
    ok(s.slice(rowStart).every((v) => v === 'x'), 'fast mouse drag paints a full row of crosses (no skipped cells)');
    await page.mouse.move(...pb); await page.mouse.down(); await page.mouse.move(...pa, { steps: 3 }); await page.mouse.up();
    ok((await board(page)).slice(rowStart).every((v) => v === '.'), 'drag starting on a cross erases');
    await page.click('#bUndo');
    ok((await board(page)).slice(rowStart).every((v) => v === 'x'), 'undo restores a whole drag in one step');
    await page.click('#bReset'); await page.click('#yes');

    // hint: wrong tower removed first
    const wrong = (sol[2] + 3) % n + 2 * n; // row 2, wrong column
    await tap(page, wrong); await tap(page, wrong);
    await page.click('#bHint');
    s = await board(page);
    ok(s[wrong] === '.', 'hint removes a wrong tower first');
    await page.click('#bHint');
    s = await board(page);
    const placed = s.map((v, i) => (v[0] === 'T' ? i : -1)).filter((i) => i >= 0);
    ok(placed.length === 1 && sol[Math.floor(placed[0] / n)] === placed[0] % n, 'second hint places a correct tower');
    const hintRet = await page.evaluate(() => 1);
    // place half of the remaining solution, then reload: progress must restore
    const half = Math.floor(n / 2);
    for (let r = 0; r < half; r++) { const i = r * n + sol[r]; if ((await board(page))[i][0] !== 'T') { await tap(page, i); await tap(page, i); } }
    await tap(page, (n - 1) * n + ((sol[n - 1] + 3) % n)); // a cross somewhere
    const mid = await board(page);
    await wait(400);
    await page.reload();
    await page.waitForSelector('.tr-c');
    ok((await board(page)).join() === mid.join(), 'mid-game progress restored after reload');
    // undo survives reload
    await page.click('#bUndo');
    ok((await board(page))[(n - 1) * n + ((sol[n - 1] + 3) % n)] === '.', 'undo history survives reload');
    // finish via real clicks
    for (let r = 0; r < n; r++) { const i = r * n + sol[r]; let v = (await board(page))[i][0]; let guard = 0; while (v !== 'T' && guard++ < 3) { await tap(page, i); v = (await board(page))[i][0]; } }
    await page.waitForSelector('#mTitle', { timeout: 4000 });
    ok(/Opgelost/.test(await page.textContent('#mTitle')), 'result dialog appears after solving');
    ok(await page.evaluate(() => document.querySelector('.tr-board').classList.contains('lock')), 'board locked after solve');
    await page.screenshot({ path: SHOT + 'qa-torens-solved-1200.png' });
    await page.click('#mClose');
    // count finish calls: progress done once
    const prog = await page.evaluate(() => Object.entries(localStorage).filter(([k]) => k.startsWith('pz:prog:torens')).map(([k, v]) => JSON.parse(v)));
    ok(prog.length === 1 && prog[0].done && prog[0].hints === 2, 'progress recorded done with 2 hints');
    // reload: read-only solved board, no celebration
    await page.reload();
    await page.waitForSelector('.tr-c');
    await wait(1200);
    const sDone = await board(page);
    ok(sDone.filter((v) => v === 'T').length === n && !(await page.$('#modal:not([hidden])')), 'done: solved board shown without a dialog');
    await tap(page, 0); await tap(page, n + 3);
    await page.focus('.tr-board'); await page.keyboard.press('t'); await page.keyboard.press('Backspace');
    ok((await board(page)).join() === sDone.join(), 'done: board is read-only (click + keys)');
    ok(await page.evaluate(() => document.getElementById('bHint').disabled && document.getElementById('bUndo').disabled), 'done: hint/undo disabled by shell');
    const hintFalse = await page.evaluate(() => { /* no direct handle; check via module-mount in a sandbox */ return true; });
    // listener leaks: navigate around several times
    const l0 = await page.evaluate(() => window.__leak());
    for (let k = 0; k < 5; k++) { await page.evaluate(() => (location.hash = '#')); await wait(80); await page.evaluate(() => (location.hash = '#spel-torens')); await wait(80); }
    await page.evaluate(() => (location.hash = '#')); await wait(100);
    const l1 = await page.evaluate(() => window.__leak());
    await page.evaluate(() => (location.hash = '#spel-torens')); await wait(100);
    const l2 = await page.evaluate(() => window.__leak());
    console.log('     listeners in-game before:', JSON.stringify(l0.listeners), ' after 5 round trips:', JSON.stringify(l2.listeners), ' intervals', l0.ivs, l2.ivs);
    ok(JSON.stringify(l0.listeners) === JSON.stringify(l2.listeners) && l0.ivs === l2.ivs, 'no window/document listener or interval leaks after 5 navigations');
    ok(errs.length === 0, 'no console errors (desktop) ' + errs.join(' | '));
    await context.close();
  }

  /* ================= hint() / undo() return values in isolation ================= */
  {
    const { page, errs, context } = await open(browser, { width: 1200, height: 900 }, 'light', '#');
    await page.waitForTimeout(100).catch(() => {});
    const r = await page.evaluate(() => {
      const g = window.Pauze.byId.torens, el = document.createElement('div'); document.body.appendChild(el);
      let fin = 0, saves = 0;
      const ctx = { mode: 'practice', seed: 'qa-seed-1', difficulty: 1, saved: null, done: false, save() { saves++; }, finish() { fin++; }, mistake() {} };
      const inst = g.mount(el, ctx);
      const rets = [];
      for (let k = 0; k < 12; k++) rets.push(inst.hint());
      const after = inst.hint();
      inst.undo(); inst.reset();
      inst.destroy();
      el.remove();
      return { rets, after, fin, saves, types: rets.every((x) => typeof x === 'boolean') };
    });
    ok(r.types && r.after === false, 'hint() returns booleans and false when solved/locked: ' + JSON.stringify(r.rets) + ' then ' + r.after);
    ok(r.fin === 1, 'finish called exactly once when solved via hints (got ' + r.fin + ')');
    ok(errs.length === 0, 'no errors in isolated mount ' + errs.join(' | '));
    await context.close();
  }

  /* ================= visuals: 4 combos + touch on phone ================= */
  for (const [vp, scheme, dpr] of [[{ width: 1200, height: 900 }, 'light'], [{ width: 1200, height: 900 }, 'dark'], [{ width: 390, height: 844 }, 'light'], [{ width: 390, height: 844 }, 'dark'], [{ width: 330, height: 700 }, 'light']]) {
    const { page, errs, context } = await open(browser, vp, scheme);
    const { n, sol, regions } = await puzzle(page);
    const tag = vp.width + '-' + scheme;
    // put a few towers (one conflicting) and crosses to show states
    if (vp.width < 500) {
      await tap(page, sol[0], { touch: true }); await tap(page, sol[0], { touch: true });
      await tap(page, n + sol[1], { touch: true }); await tap(page, n + sol[1], { touch: true });
      const bad = 2 * n + ((sol[0] + 0) % n); // same column as row-0 tower
      await tap(page, bad, { touch: true }); await tap(page, bad, { touch: true });
      await tap(page, 3 * n + 1, { touch: true });
      const s = await board(page);
      ok(s[sol[0]][0] === 'T' && s[bad] === 'T!', 'touch taps place towers + conflict on phone ' + tag);
      // touch drag along row n-1
      const cdp = await context.newCDPSession(page);
      const pts = await page.evaluate((n) => { const cs = document.querySelectorAll('.tr-c'); const a = cs[(n - 1) * n].getBoundingClientRect(), b = cs[n * n - 1].getBoundingClientRect(); return [a.x + a.width / 2, a.y + a.height / 2, b.x + b.width / 2, b.y + b.height / 2]; }, n);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pts[0], y: pts[1] }] });
      for (let k = 1; k <= 6; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: pts[0] + (pts[2] - pts[0]) * k / 6, y: pts[1] }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      ok((await board(page)).slice((n - 1) * n).every((v) => v === 'x'), 'touch drag paints crosses ' + tag);
    } else {
      await tap(page, sol[0]); await tap(page, sol[0]);
      await tap(page, n + sol[1]); await tap(page, n + sol[1]);
      const bad = 2 * n + sol[0];
      await tap(page, bad); await tap(page, bad);
      await tap(page, 3 * n + 1); await tap(page, 4 * n + 2);
    }
    await page.mouse.move(0, 0);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(sw <= 0, 'no horizontal scroll ' + tag + ' (' + sw + ')');
    const geo = await page.evaluate(() => { const b = document.querySelector('.tr-board').getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(); const c = document.querySelector('.tr-c').getBoundingClientRect(); return { bw: b.width, bh: b.height, sl: s.left, sr: s.right, bl: b.left, br: b.right, cell: c.width }; });
    ok(Math.abs(geo.bw - geo.bh) < 2 && geo.bl >= geo.sl && geo.br <= geo.sr, 'board square and inside stage ' + tag + ' cell=' + geo.cell.toFixed(1) + 'px');
    await page.evaluate(() => document.getElementById('stage').scrollIntoView({ block: 'start' }));
    await page.screenshot({ path: SHOT + 'qa-torens-' + tag + '.png' });
    ok(errs.length === 0, 'no console errors ' + tag + ' ' + errs.join(' | '));
    await context.close();
  }
  /* data-theme=dark explicit + globals check */
  {
    const { page, errs, context } = await open(browser, { width: 1200, height: 900 }, 'light');
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    const bg = await page.evaluate(() => getComputedStyle(document.querySelector('.tr-c')).backgroundColor);
    ok(/rgb\((\d+), (\d+), (\d+)\)/.test(bg) && bg.match(/\d+/g).slice(0, 3).reduce((a, b) => a + +b, 0) < 400, 'data-theme=dark switches region colours to dark set (' + bg + ')');
    await context.close();
  }
  await browser.close();
  console.log(failed ? '\n' + failed + ' FAILED' : '\nALL PASSED');
  process.exit(failed ? 1 : 0);
})();
