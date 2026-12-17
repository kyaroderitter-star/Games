// Independent QA (Playwright) for Kabel: state flow, finish-once, input rules, pause triggers,
// modal key blocking, scroll prevention, canvas crispness/resizing, touch controls, leaks, visuals.
// Usage: node tests/kabel_qa_ui.js
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/qa-kabel-';
const URL = 'file:///home/user/pauze/index.html';
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL -', m); } else console.log('ok -', m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(browser, vp, scheme = 'light', opts = {}) {
  const context = await browser.newContext({ viewport: vp, colorScheme: scheme, ...opts });
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await context.addInitScript(() => {
    // instrumentation: live listeners from app/game scripts, observers, RAF calls
    const live = (window.__live = { win: 0, doc: 0, ro: 0, raf: 0 });
    const wrap = (obj, key) => {
      const add = obj.addEventListener, rem = obj.removeEventListener;
      obj.addEventListener = function (t, f, o) { if (!/\/js\//.test(new Error().stack)) return add.call(this, t, f, o); const k = t + '|' + (o === true || (o && o.capture) ? 1 : 0); if (!f.__ids) f.__ids = new Set(); if (!f.__ids.has(k)) { f.__ids.add(k); live[key]++; } return add.call(this, t, f, o); };
      obj.removeEventListener = function (t, f, o) { const k = t + '|' + (o === true || (o && o.capture) ? 1 : 0); if (f && f.__ids && f.__ids.has(k)) { f.__ids.delete(k); live[key]--; } return rem.call(this, t, f, o); };
    };
    wrap(window, 'win'); wrap(document, 'doc');
    const RO = window.ResizeObserver;
    window.ResizeObserver = class extends RO { constructor(cb) { super(cb); live.ro++; this.__on = true; } disconnect() { if (this.__on) { live.ro--; this.__on = false; } return super.disconnect(); } };
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => raf((t) => { live.raf++; cb(t); });
  });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|net::ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  return { context, page, errs };
}
const K = (page) => page.evaluate(() => { const k = document.querySelector('.kb-wrap')._kabel; return { state: k.state, score: k.score, body: k.body, dir: k.dir, queue: k.queue, dims: k.dims, food: k.food }; });
async function installFinishSpy(page) {
  await page.evaluate(() => {
    const g = window.Pauze.byId.kabel, m = g.mount;
    window.__fin = [];
    g.mount = (el, ctx) => { const f = ctx.finish; ctx.finish = (a) => { window.__fin.push(a); return f(a); }; return m(el, ctx); };
    location.hash = '#';
  });
  await page.waitForSelector('.kb-wrap', { state: 'detached' });
  await page.evaluate(() => { location.hash = '#spel-kabel'; });
  await page.waitForSelector('.kb-wrap canvas');
}
async function crisp(page, label) {
  const c = await page.$eval('.kb-wrap canvas', (cv) => { const r = cv.getBoundingClientRect(); return { w: cv.width, h: cv.height, cw: r.width, ch: r.height, dpr: devicePixelRatio, el: cv.closest('.stage').clientWidth }; });
  const good = Math.abs(c.w - Math.round(c.cw * c.dpr)) <= 1 && Math.abs(c.h - Math.round(c.ch * c.dpr)) <= 1 && Math.abs(c.cw - c.el) <= 1;
  ok(good, label + ': canvas backing store matches CSS size x DPR (' + c.w + 'x' + c.h + ' for ' + c.cw + 'x' + c.ch + ' @' + c.dpr + ', stage ' + c.el + ')');
  return c;
}
async function dieIntoWall(page) {
  // steer up and wait for the top edge
  await page.keyboard.press('ArrowUp');
  for (let i = 0; i < 60; i++) { const s = (await K(page)).state; if (s === 'dying' || s === 'over') break; await sleep(100); }
}

(async () => {
  const browser = await chromium.launch();

  /* ======== desktop light: full flow ======== */
  {
    const { context, page, errs } = await open(browser, { width: 1200, height: 900 });
    await page.goto(URL + '#spel-kabel');
    await page.waitForSelector('#howOk');
    // keys while the how-to dialog is open must be ignored
    // (keydown only for Space/Enter: their activation on the focused #howOk button closes the dialog)
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('d');
    await page.keyboard.down(' ');
    ok((await K(page)).state === 'ready' && !!(await page.$('#howOk')), 'arrows/WASD/Space during how-to dialog do not start the game');
    await page.keyboard.down('Enter'); // activates the shell's focused #howOk button (closes the dialog)
    await page.keyboard.up('Enter');
    await page.keyboard.up(' ');
    ok((await K(page)).state === 'ready', 'closing the dialog with the keyboard does not start the game');
    if (await page.$('#howOk')) await page.click('#howOk');
    await installFinishSpy(page);
    await page.screenshot({ path: SHOT + 'desk-light-ready.png' });
    await crisp(page, 'desktop 1200');
    let k = await K(page);
    ok(k.dims.join() === '20,14', 'wide grid is 20x14 (' + k.dims + ')');
    // Space does not scroll the page
    await page.setViewportSize({ width: 1200, height: 600 });
    await sleep(200);
    await page.focus('.kb-wrap canvas');
    await page.evaluate(() => window.scrollTo(0, 120));
    const y0 = await page.evaluate(() => window.scrollY);
    await page.keyboard.press('Space');
    await sleep(50);
    const y1 = await page.evaluate(() => window.scrollY);
    ok(y0 === y1, 'Space does not scroll the page (' + y0 + ' -> ' + y1 + ')');
    ok(y0 === 120, 'page was scrolled for the test');
    ok((await K(page)).state === 'play', 'Space starts the game');
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.evaluate(() => window.scrollTo(0, 0));
    // speed: steps in ~1s
    let b0 = (await K(page)).body[0];
    await sleep(1000);
    let b1 = (await K(page)).body[0];
    const moved = Math.abs(b1[0] - b0[0]) + Math.abs(b1[1] - b0[1]);
    ok(moved >= 6 && moved <= 8, 'about 7 moves per second at start (' + moved + ')');
    // reverse ignored, queue of two
    k = await K(page);
    await page.keyboard.press('ArrowLeft');
    ok((await K(page)).queue.length === 0, 'reverse turn ignored');
    await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowDown');
    const q = (await K(page)).queue;
    ok(q.length <= 2, 'turn buffer holds at most 2 (' + JSON.stringify(q) + ')');
    await sleep(400);
    // arrows do not scroll either
    const ya = await page.evaluate(() => window.scrollY);
    await page.keyboard.press('ArrowDown');
    ok((await page.evaluate(() => window.scrollY)) === ya, 'arrow keys do not scroll the page');
    // eat some food with a simple steering bot (keys only)
    const t0 = Date.now();
    while (Date.now() - t0 < 6000) {
      k = await K(page);
      if (k.state !== 'play' || !k.food) break;
      const [hx, hy] = k.body[0];
      const d = k.queue.length ? k.queue[k.queue.length - 1] : k.dir;
      let want = d;
      if (k.food.x > hx && d !== 2) want = 0; else if (k.food.x < hx && d !== 0) want = 2; else if (k.food.y > hy && d !== 3) want = 1; else if (k.food.y < hy && d !== 1) want = 3;
      // avoid walls
      const nx = hx + [1, 0, -1, 0][want], ny = hy + [0, 1, 0, -1][want];
      if (nx < 0 || ny < 0 || nx >= k.dims[0] || ny >= k.dims[1]) want = ny < 0 || ny >= k.dims[1] ? (hx < k.dims[0] / 2 ? 0 : 2) : (hy < k.dims[1] / 2 ? 1 : 3);
      if (want !== d) await page.keyboard.press(['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'][want]);
      await sleep(30);
    }
    k = await K(page);
    console.log('bot score after ~6s:', k.score, 'state', k.state, 'length', k.body.length);
    ok(k.score > 0, 'eating beans scores points');
    if (k.state === 'play') await page.screenshot({ path: SHOT + 'desk-light-play.png' });
    // auto-pause on blur and on visibilitychange
    if (k.state === 'play') {
      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      ok((await K(page)).state === 'pause', 'window blur pauses');
      await page.screenshot({ path: SHOT + 'desk-light-pause.png' });
      await page.keyboard.press('Space');
      ok((await K(page)).state === 'play', 'Space resumes');
      await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
      ok((await K(page)).state === 'pause', 'visibilitychange (hidden) pauses');
      await page.evaluate(() => { delete document.hidden; Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
      const sc = (await K(page)).body[0].join();
      await sleep(400);
      ok((await K(page)).body[0].join() === sc, 'stays paused when visible again (until the player resumes)');
      await page.keyboard.press('Space');
      // dialog opened mid-game pauses
      await page.click('#bHow');
      await sleep(100);
      ok((await K(page)).state === 'pause', 'opening the how-to dialog pauses');
      await page.keyboard.press('Space'); // focus is on #howOk: shell button, must not resume the game
      await sleep(50);
      if (await page.$('#howOk')) await page.click('#howOk');
      ok((await K(page)).state === 'pause', 'still paused after closing the dialog');
      await page.focus('.kb-wrap canvas');
      await page.keyboard.press('Space');
    }
    // game over
    await dieIntoWall(page);
    await sleep(1100);
    k = await K(page);
    ok(k.state === 'over', 'hitting the desk edge ends the game (state ' + k.state + ')');
    let fin = await page.evaluate(() => window.__fin);
    ok(fin.length === 1 && Number.isInteger(fin[0].score) && fin[0].score === k.score, 'ctx.finish called once with integer score ' + JSON.stringify(fin));
    await page.screenshot({ path: SHOT + 'desk-light-over.png' });
    // keys in over state: arrows do nothing, Enter restarts
    await page.keyboard.press('ArrowUp');
    await sleep(500); // restart is debounced ~0.45 s after the game-over screen appears
    await page.keyboard.press('Enter');
    k = await K(page);
    ok(k.state === 'ready' && k.score === 0, 'Enter restarts to the ready screen');
    await page.keyboard.press('Space');
    ok((await K(page)).state === 'play', 'second game starts');
    await dieIntoWall(page);
    await sleep(1100);
    fin = await page.evaluate(() => window.__fin);
    ok(fin.length === 2, 'finish called once per game over (2 games -> ' + fin.length + ')');
    await sleep(500);
    // a click on the canvas restarts too
    const box = await page.$eval('.kb-wrap canvas', (c) => { const r = c.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await page.mouse.click(box.x, box.y);
    ok((await K(page)).state === 'ready', 'tap restarts after game over');
    await page.mouse.click(box.x, box.y);
    ok((await K(page)).state === 'play', 'tap starts from ready');
    // resize while playing keeps the grid and stays crisp
    await page.setViewportSize({ width: 1000, height: 900 });
    await sleep(300);
    await crisp(page, 'resized to 1000 while playing');
    ok((await K(page)).dims.join() === '20,14', 'grid unchanged during play');
    ok(errs.length === 0, 'no console errors (desktop light) ' + errs.join(' | '));
    await context.close();
  }

  /* ======== resizing in ready state, DPR 2 ======== */
  {
    const { context, page, errs } = await open(browser, { width: 1200, height: 900 }, 'light', { deviceScaleFactor: 2 });
    await page.goto(URL + '#spel-kabel');
    await page.click('#howOk');
    await crisp(page, 'DPR2 1200');
    for (const w of [800, 560, 390, 1200]) {
      await page.setViewportSize({ width: w, height: 844 });
      await sleep(250);
      const c = await crisp(page, 'DPR2 resized to ' + w);
      const dims = (await K(page)).dims.join();
      ok(dims === (c.el < 560 ? '14,18' : '20,14'), 'grid at stage width ' + c.el + ' is ' + dims);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      ok(sw <= w, 'no horizontal overflow at ' + w + ' (' + sw + ')');
    }
    ok(errs.length === 0, 'no console errors (resize) ' + errs.join(' | '));
    await context.close();
  }

  /* ======== leaks: navigate in and out several times ======== */
  {
    const { context, page, errs } = await open(browser, { width: 1200, height: 900 });
    await page.goto(URL + '#spel-kabel');
    await page.click('#howOk');
    await page.evaluate(() => { location.hash = '#'; });
    await page.waitForSelector('.kb-wrap', { state: 'detached' });
    const base = await page.evaluate(() => ({ ...window.__live }));
    for (let i = 0; i < 6; i++) {
      await page.evaluate(() => { location.hash = '#spel-kabel'; });
      await page.waitForSelector('.kb-wrap canvas');
      await sleep(80);
      await page.evaluate(() => { location.hash = '#'; });
      await page.waitForSelector('.kb-wrap', { state: 'detached' });
    }
    const after = await page.evaluate(() => ({ ...window.__live }));
    ok(after.win === base.win && after.doc === base.doc && after.ro === base.ro, 'no listener/observer leaks: base ' + JSON.stringify(base) + ' after ' + JSON.stringify(after));
    const r0 = await page.evaluate(() => window.__live.raf); await sleep(500);
    const r1 = await page.evaluate(() => window.__live.raf);
    ok(r1 - r0 === 0, 'no animation frames run after leaving the game (' + (r1 - r0) + ' in 0.5s)');
    await page.evaluate(() => { location.hash = '#spel-kabel'; });
    await page.waitForSelector('.kb-wrap canvas');
    await sleep(300);
    const a0 = await page.evaluate(() => window.__live.raf); await sleep(1000);
    const a1 = await page.evaluate(() => window.__live.raf);
    ok(a1 - a0 < 75, 'a single RAF loop while mounted (' + (a1 - a0) + ' frames/s)');
    // one key press -> one turn only (no duplicate handlers)
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowUp');
    ok((await K(page)).queue.length <= 1, 'single key press queues a single turn');
    const globals = await page.evaluate(() => Object.keys(window).filter((k) => /^(kabel|kb|pad|pd)|Kabel/.test(k)));
    ok(globals.length === 0, 'no game globals leaked ' + JSON.stringify(globals));
    ok(errs.length === 0, 'no console errors (leaks) ' + errs.join(' | '));
    await context.close();
  }

  /* ======== phone: touch controls, swipe, d-pad, light + dark ======== */
  for (const scheme of ['light', 'dark']) {
    const { context, page, errs } = await open(browser, { width: 390, height: 844 }, scheme, { hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
    await page.goto(URL + '#spel-kabel');
    await page.click('#howOk');
    await page.$eval('.kb-wrap', (e) => e.scrollIntoView({ block: 'end' }));
    await crisp(page, scheme + ' phone 390');
    ok((await K(page)).dims.join() === '14,18', 'narrow grid is 14x18');
    ok(await page.$eval('.kb-pad', (p) => getComputedStyle(p).display !== 'none'), 'd-pad visible on phone');
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    ok(sw <= 390, 'no horizontal overflow on phone (' + sw + ')');
    await page.screenshot({ path: SHOT + 'phone-' + scheme + '-ready.png' });
    const cb = await page.$eval('.kb-wrap canvas', (c) => { const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    await page.tap('.kb-wrap canvas', { position: { x: cb.w / 2, y: cb.h / 2 } });
    ok((await K(page)).state === 'play', scheme + ': tap starts');
    await page.tap('.kb-pad .kb-up');
    await sleep(60);
    let k = await K(page);
    ok(k.dir === 3 || k.queue.includes(3), scheme + ': d-pad up turns');
    await sleep(300);
    // swipe right on the canvas (pointer events)
    await page.mouse.move(cb.x + cb.w / 2, cb.y + cb.h / 2);
    await page.mouse.down();
    await page.mouse.move(cb.x + cb.w / 2 + 60, cb.y + cb.h / 2, { steps: 4 });
    await page.mouse.up();
    await sleep(60);
    k = await K(page);
    ok(k.dir === 0 || k.queue.includes(0), scheme + ': swipe right turns');
    await sleep(500);
    await page.screenshot({ path: SHOT + 'phone-' + scheme + '-play.png' });
    // tap on HUD pauses (touch players)
    await page.tap('.kb-wrap canvas', { position: { x: cb.w - 20, y: 20 } });
    ok((await K(page)).state === 'pause', scheme + ': tap on the HUD pause button pauses');
    await page.screenshot({ path: SHOT + 'phone-' + scheme + '-pause.png' });
    await page.tap('.kb-wrap canvas', { position: { x: cb.w / 2, y: cb.h / 2 } });
    ok((await K(page)).state === 'play', scheme + ': tap resumes');
    for (let i = 0; i < 80 && (await K(page)).state === 'play'; i++) { await page.tap('.kb-pad .kb-up'); await sleep(120); }
    await sleep(1600);
    ok((await K(page)).state === 'over', scheme + ': game over reached on phone');
    await page.screenshot({ path: SHOT + 'phone-' + scheme + '-over.png' });
    await page.tap('.kb-pad .kb-down');
    ok((await K(page)).state === 'ready', scheme + ': d-pad press restarts after game over');
    ok(errs.length === 0, 'no console errors (phone ' + scheme + ') ' + errs.join(' | '));
    await context.close();
  }

  /* ======== desktop dark screenshots incl. obstacles + waffle ======== */
  {
    const { context, page, errs } = await open(browser, { width: 1200, height: 900 }, 'dark');
    await page.goto(URL + '#spel-kabel');
    await page.click('#howOk');
    await page.screenshot({ path: SHOT + 'desk-dark-ready.png' });
    await page.keyboard.press('Space');
    // feed beans quickly via test hook to reach level 3 with obstacles + waffle
    for (let i = 0; i < 12; i++) {
      const k = await K(page);
      if (k.state !== 'play') break;
      const [hx, hy] = k.body[0];
      const d = k.dir, nx = hx + [1, 0, -1, 0][d], ny = hy + [0, 1, 0, -1][d];
      if (nx < 1 || ny < 1 || nx > k.dims[0] - 2 || ny > k.dims[1] - 2) await page.keyboard.press(['ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowRight'][d]);
      await page.evaluate(() => { const k = document.querySelector('.kb-wrap')._kabel, b = k.body[0], d = [[1, 0], [0, 1], [-1, 0], [0, -1]][k.dir]; k.placeFood(b[0] + d[0], b[1] + d[1]); });
      await sleep(180);
    }
    await sleep(700);
    const k = await K(page);
    const obs = await page.evaluate(() => document.querySelector('.kb-wrap')._kabel.obstacles.length);
    console.log('dark run: score', k.score, 'obstacles', obs, 'state', k.state);
    await page.screenshot({ path: SHOT + 'desk-dark-play.png' });
    ok(errs.length === 0, 'no console errors (desktop dark) ' + errs.join(' | '));
    await context.close();
  }

  await browser.close();
  console.log(fails ? 'FAILURES: ' + fails : 'ALL OK');
  process.exit(fails ? 1 : 0);
})();
