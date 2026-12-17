// Independent QA (Playwright) for Pad: real clicks/keys/drags, save/restore, undo/reset/hint,
// conflict feedback, completion + result dialog, read-only after reload, listener leaks, visuals.
// Usage: node tests/pad_qa_ui.js
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/qa-pad-';
const URL = 'file:///home/user/pauze/index.html';
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL -', m); } else console.log('ok -', m); };

async function open(browser, vp, scheme = 'light', opts = {}) {
  const context = await browser.newContext({ viewport: vp, colorScheme: scheme, ...opts });
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|net::ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  return { context, page, errs };
}
const today = (page) => page.evaluate(() => { const P = window.Pauze; return P.byId.pad.generate('pauze:pad:' + P.today(), (() => { const t = P.today(), d = P.difficulty(t); return d === 3 && P.parseDate(t).getDay() === 0 ? 4 : d; })()); });
const practice = (page) => page.evaluate(() => { const pr = JSON.parse(localStorage.getItem('pz:practice:pad')); return window.Pauze.byId.pad.generate(pr.seed, pr.diff); });
async function geom(page) { return page.$eval('.pd-board', (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }); }
function centre(b, n, c) { const s = b.w / n; return { x: b.x + (c % n) * s + s / 2, y: b.y + Math.floor(c / n) * s + s / 2 }; }
const count = (page) => page.$eval('.pd-count', (e) => +e.textContent);
const keyFor = (n, a, b) => (b === a + 1 ? 'ArrowRight' : b === a - 1 ? 'ArrowLeft' : b === a + n ? 'ArrowDown' : 'ArrowUp');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch();

  /* ======== 1. desktop light: taps, conflicts, undo/reset/hint, save/restore, solve, read-only ======== */
  {
    const { context, page, errs } = await open(browser, { width: 1200, height: 900 });
    await page.goto(URL + '#spel-pad');
    await page.waitForSelector('#howOk');
    await page.screenshot({ path: SHOT + 'howto.png' });
    await page.click('#howOk');
    // count finish calls: wrap mount, then remount by navigating away and back
    await page.evaluate(() => {
      const g = window.Pauze.byId.pad, m = g.mount;
      window.__fin = 0;
      g.mount = (el, ctx) => { const f = ctx.finish; ctx.finish = (...a) => { window.__fin++; return f(...a); }; return m(el, ctx); };
    });
    await page.evaluate(() => { location.hash = '#'; });
    await page.waitForSelector('.pd-board', { state: 'detached' });
    await page.evaluate(() => { location.hash = '#spel-pad'; });
    await page.waitForSelector('.pd-board');
    const pz = await today(page);
    const n = pz.n, N = n * n, sol = pz.path, K = Object.keys(pz.checkpoints).length;
    console.log('today: n=' + n + ' K=' + K + ' walls=' + pz.walls.length);
    ok((await page.$$('.pd-n')).length === K, 'renders all ' + K + ' numbers');
    ok((await page.$$('.pd-wall')).length === pz.walls.length, 'renders all walls');
    let b = await geom(page);
    ok(Math.abs(b.w - b.h) < 1, 'board is square (' + b.w.toFixed(1) + 'x' + b.h.toFixed(1) + ')');

    // tap along the solution for 6 steps
    for (let i = 1; i <= 6; i++) { const p = centre(b, n, sol[i]); await page.mouse.click(p.x, p.y); }
    ok((await count(page)) === 7, 'tapping adjacent cells extends (7 cells)');
    // conflict: try to tap/enter a checkpoint out of order -> blocked + message
    const order = sol.filter((c) => pz.checkpoints[c]);
    const kNext = order.find((c) => sol.indexOf(c) > 6);
    const later = order[order.length - 1];
    // find a cell adjacent to the path end that is an out-of-order checkpoint (rare); otherwise verify via keyboard path later
    // tap far away (not adjacent) -> message, no change
    const far = sol[N - 3];
    { const p = centre(b, n, far); await page.mouse.click(p.x, p.y); }
    ok((await count(page)) === 7, 'tapping a far cell does not change the path');
    // undo (hub button) -> 6
    await page.click('#bUndo');
    ok((await count(page)) === 6, 'Ongedaan removes one step');
    // truncate by tapping a path cell
    { const p = centre(b, n, sol[2]); await page.mouse.click(p.x, p.y); }
    ok((await count(page)) === 3, 'tapping a path cell truncates there');
    await page.click('#bUndo');
    ok((await count(page)) === 6, 'undo restores the truncated part');
    // save/restore mid-game
    await sleep(400);
    await page.reload();
    await page.waitForSelector('.pd-board');
    ok((await count(page)) === 6, 'progress restored after reload');
    // (re)install the finish counter after the reload and remount
    await page.evaluate(() => {
      const g = window.Pauze.byId.pad, m = g.mount;
      window.__fin = 0;
      g.mount = (el, ctx) => { const f = ctx.finish; ctx.finish = (...a) => { window.__fin++; return f(...a); }; return m(el, ctx); };
      location.hash = '#';
    });
    await page.waitForSelector('.pd-board', { state: 'detached' });
    await page.evaluate(() => { location.hash = '#spel-pad'; });
    await page.waitForSelector('.pd-board');
    ok((await count(page)) === 6, 'progress restored after remount');
    b = await geom(page);
    // reset via hub button + confirm
    await page.click('#bReset');
    await page.click('#yes');
    ok((await count(page)) === 1, 'Opnieuw clears the board');
    // hint extends to next checkpoint
    await page.click('#bHint');
    const firstCp = Math.min(sol.findIndex((c, i) => i > 0 && pz.checkpoints[c]), N >= 64 ? Math.round(N / 10) : N); // hints stop after a short stretch on big boards
    ok((await count(page)) === firstCp + 1, 'hint extends to checkpoint 2 (' + (firstCp + 1) + ' cells)');
    // wrong move then hint truncates back
    const e = sol[firstCp];
    const nbs = [e - n, e + n, (e % n) ? e - 1 : -1, (e % n) < n - 1 ? e + 1 : -1].filter((c) => c >= 0 && c < N);
    const wall = new Set(pz.walls.map(([a, c]) => a + ',' + c));
    const wrong = nbs.find((c) => c !== sol[firstCp + 1] && !sol.slice(0, firstCp + 1).includes(c) && !pz.checkpoints[c] && !wall.has(Math.min(c, e) + ',' + Math.max(c, e)));
    if (wrong !== undefined) {
      const p = centre(b, n, wrong); await page.mouse.click(p.x, p.y);
      ok((await count(page)) === firstCp + 2, 'wrong step accepted');
      await page.click('#bHint');
      ok((await count(page)) === firstCp + 1, 'hint truncates back to the last correct cell');
      const msg = await page.$eval('.pd-msg', (m) => m.textContent);
      ok(/mis/.test(msg), 'hint explains truncation: "' + msg + '"');
    } else console.log('(no wrong neighbour available for hint-truncate test)');
    // keyboard: try to walk into an out-of-order checkpoint if one is adjacent to the path end along the path
    // generic conflict check via evaluate: simulate a key toward a later checkpoint when adjacent
    // walk with keyboard until one step before a checkpoint, check a later checkpoint adjacency
    await page.focus('.pd-board');
    let cur = await count(page);
    let conflictTested = false, wallTested = false;
    for (let i = cur; i < N; i++) {
      const a = sol[i - 1];
      // before stepping, look for an adjacent out-of-order checkpoint or a wall around the end
      if (!conflictTested || !wallTested) {
        const nextNum = (() => { let k = 1; for (let j = 0; j < i; j++) if (pz.checkpoints[sol[j]]) k = pz.checkpoints[sol[j]] + 1; return k; })();
        const around = [a - n, a + n, (a % n) ? a - 1 : -1, (a % n) < n - 1 ? a + 1 : -1].filter((c) => c >= 0 && c < N && !sol.slice(0, i).includes(c));
        for (const c of around) {
          const w = wall.has(Math.min(a, c) + ',' + Math.max(a, c));
          if (!wallTested && w) {
            await page.keyboard.press(keyFor(n, a, c));
            const m = await page.$eval('.pd-msg', (x) => x.textContent);
            ok((await count(page)) === i && /muur/.test(m), 'wall blocks the move with message "' + m + '"');
            wallTested = true;
          } else if (!conflictTested && !w && pz.checkpoints[c] && pz.checkpoints[c] !== nextNum) {
            await page.keyboard.press(keyFor(n, a, c));
            const m = await page.$eval('.pd-msg', (x) => x.textContent);
            const shook = await page.$eval('.pd-n[data-k="' + pz.checkpoints[c] + '"]', (x) => x.classList.contains('shake'));
            ok((await count(page)) === i && /Eerst/.test(m) && shook, 'out-of-order checkpoint blocked with shake + "' + m + '"');
            conflictTested = true;
          }
        }
      }
      if (i === N - 1) await page.screenshot({ path: SHOT + 'desk-almost.png' });
      await page.keyboard.press(keyFor(n, a, sol[i]));
    }
    console.log('conflict tested:', conflictTested, 'wall tested:', wallTested);
    await page.waitForSelector('#mTitle', { timeout: 3000 });
    const title = await page.$eval('#mTitle', (x) => x.textContent);
    ok(title === 'Opgelost!', 'result dialog appears: ' + title);
    await page.screenshot({ path: SHOT + 'desk-result.png' });
    ok((await page.evaluate(() => window.__fin)) === 1, 'ctx.finish called exactly once');
    // extra keys after solve do nothing
    await page.keyboard.press('Escape');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Backspace');
    ok((await count(page)) === N, 'solved board ignores keys');
    ok((await page.evaluate(() => window.__fin)) === 1, 'still exactly one finish');
    await page.screenshot({ path: SHOT + 'desk-solved.png' });
    // reload -> done/read-only
    await page.reload();
    await page.waitForSelector('.pd-board');
    ok(await page.$eval('.pd-board', (x) => x.classList.contains('done')), 'reload shows done board');
    ok((await count(page)) === N, 'done board shows full path');
    b = await geom(page);
    { const p = centre(b, n, sol[3]); await page.mouse.click(p.x, p.y); }
    await page.focus('.pd-board'); await page.keyboard.press('ArrowUp');
    ok((await count(page)) === N, 'done board is read-only (click + key)');
    ok(!(await page.$('#mTitle')), 'no celebration dialog on revisit');
    ok(await page.$eval('#bHint', (x) => x.disabled), 'hub hint button disabled when done');
    await page.screenshot({ path: SHOT + 'desk-done-revisit.png' });
    ok(errs.length === 0, 'no console errors (desktop) ' + errs.join(' | '));
    await context.close();
  }

  /* ======== 2. listener / timer leak test across navigation ======== */
  {
    const { context, page, errs } = await open(browser, { width: 1200, height: 900 });
    await context.addInitScript(() => {
      const live = (window.__live = { win: 0, doc: 0, ro: 0, raf: 0 });
      const wrap = (obj, key) => {
        const add = obj.addEventListener, rem = obj.removeEventListener, set = new Set();
        obj.addEventListener = function (t, f, o) { if (!/\/js\//.test(new Error().stack)) return add.call(this, t, f, o); const k = t + '|' + (o === true || (o && o.capture) ? 1 : 0); if (!f.__ids) f.__ids = new Set(); if (!f.__ids.has(k)) { f.__ids.add(k); live[key]++; } return add.call(this, t, f, o); };
        obj.removeEventListener = function (t, f, o) { const k = t + '|' + (o === true || (o && o.capture) ? 1 : 0); if (f && f.__ids && f.__ids.has(k)) { f.__ids.delete(k); live[key]--; } return rem.call(this, t, f, o); };
      };
      wrap(window, 'win'); wrap(document, 'doc');
      const RO = window.ResizeObserver;
      window.ResizeObserver = class extends RO { constructor(cb) { super(cb); live.ro++; this.__on = true; } disconnect() { if (this.__on) { live.ro--; this.__on = false; } return super.disconnect(); } };
    });
    await page.goto(URL + '#spel-pad');
    await page.click('#howOk');
    await page.evaluate(() => { location.hash = '#'; });
    await sleep(100);
    const base = await page.evaluate(() => ({ ...window.__live }));
    for (let i = 0; i < 6; i++) {
      await page.evaluate(() => { location.hash = '#spel-pad'; });
      await page.waitForSelector('.pd-board');
      await page.evaluate(() => { location.hash = '#'; });
      await sleep(60);
    }
    const after = await page.evaluate(() => ({ ...window.__live }));
    console.log('listeners base', JSON.stringify(base), 'after 6 round trips', JSON.stringify(after));
    ok(after.win === base.win && after.doc === base.doc && after.ro === base.ro, 'no listener/observer leaks after 6 mounts');
    // only one keydown handler acts: count path changes for one key press while mounted
    await page.evaluate(() => { location.hash = '#spel-pad'; });
    await page.waitForSelector('.pd-board');
    const before = await count(page);
    await page.focus('.pd-board');
    const pz = await today(page);
    // press toward the solution's next step if path is at start
    const n = pz.n;
    await page.keyboard.press(keyFor(n, pz.path[before - 1], pz.path[before]));
    ok((await count(page)) === before + 1, 'single key press = single step (no duplicate handlers)');
    // globals: only expected keys
    const globals = await page.evaluate(() => Object.keys(window).filter((k) => /^(pad|kabel|pd|kb)|Pad|Kabel/.test(k)));
    ok(globals.length === 0, 'no game globals leaked: ' + JSON.stringify(globals));
    ok(errs.length === 0, 'no console errors (leak test) ' + errs.join(' | '));
    await context.close();
  }

  /* ======== 3. phone: practice at each difficulty, drag-solve, layout, dark ======== */
  for (const scheme of ['light', 'dark']) {
    const { context, page, errs } = await open(browser, { width: 390, height: 844 }, scheme, { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await page.goto(URL + '#oefen-pad');
    await page.click('#howOk');
    for (const d of [1, 2, 3]) {
      await page.click('[data-d="' + d + '"]');
      await page.waitForSelector('.pd-board');
      const pz = await practice(page);
      const n = pz.n, sol = pz.path;
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      ok(sw <= 390, scheme + ' d' + d + ' (' + n + 'x' + n + '): no horizontal scroll (' + sw + ')');
      await page.$eval('.pd-board', (e) => e.scrollIntoView({ block: 'center' }));
      const b = await geom(page);
      ok(b.w >= 300 && b.x >= 0 && b.x + b.w <= 390, scheme + ' d' + d + ': board fits (' + b.w.toFixed(0) + 'px at x=' + b.x.toFixed(0) + ')');
      if (d === 3) await page.screenshot({ path: SHOT + 'phone-' + scheme + '-empty.png' });
      // drag through ~half the solution with the touch-like pointer (mouse events on a mobile page)
      const half = Math.floor(sol.length / 2);
      let p = centre(b, n, sol[0]);
      await page.mouse.move(p.x, p.y); await page.mouse.down();
      for (let i = 1; i <= half; i++) { p = centre(b, n, sol[i]); await page.mouse.move(p.x, p.y, { steps: 2 }); }
      // drag back two cells
      for (let i = half - 1; i >= half - 2; i--) { p = centre(b, n, sol[i]); await page.mouse.move(p.x, p.y, { steps: 2 }); }
      await page.mouse.up();
      ok((await count(page)) === half - 1, scheme + ' d' + d + ': drag extends and drag-back retracts (' + (await count(page)) + ')');
      if (d === 3) await page.screenshot({ path: SHOT + 'phone-' + scheme + '-mid.png' });
      // finish with a fast drag skipping cells
      p = centre(b, n, sol[half - 2]);
      await page.mouse.move(p.x, p.y); await page.mouse.down();
      for (let i = half - 1; i < sol.length; i++) { p = centre(b, n, sol[i]); await page.mouse.move(p.x, p.y, { steps: 1 }); }
      await page.mouse.up();
      await page.waitForSelector('#mTitle', { timeout: 3000 });
      ok(true, scheme + ' d' + d + ': solved by dragging, result dialog shown');
      if (d === 3) { await sleep(300); await page.screenshot({ path: SHOT + 'phone-' + scheme + '-result.png' }); }
      await page.keyboard.press('Escape');
      if (d === 3) { await page.$eval('.pd-board', (e) => e.scrollIntoView({ block: 'center' })); await page.screenshot({ path: SHOT + 'phone-' + scheme + '-solved.png' }); }
    }
    ok(errs.length === 0, 'no console errors (phone ' + scheme + ') ' + errs.join(' | '));
    await context.close();
  }

  /* ======== 4. desktop dark screenshot mid-game, with data-theme attribute ======== */
  {
    const { context, page, errs } = await open(browser, { width: 1200, height: 900 }, 'light');
    await page.goto(URL + '#oefen-pad');
    await page.click('#howOk');
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.click('[data-d="3"]');
    await page.waitForSelector('.pd-board');
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    const pz = await practice(page);
    const b = await geom(page);
    for (let i = 1; i < 30; i++) { const p = centre(b, pz.n, pz.path[i]); await page.mouse.click(p.x, p.y); }
    await page.screenshot({ path: SHOT + 'desk-dark-mid.png' });
    ok(errs.length === 0, 'no console errors (desktop dark) ' + errs.join(' | '));
    await context.close();
  }

  await browser.close();
  console.log(fails ? 'FAILURES: ' + fails : 'ALL OK');
  process.exit(fails ? 1 : 0);
})();
