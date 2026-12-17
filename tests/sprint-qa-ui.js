// QA Playwright test for Sprint (independent from sprint-ui.js). Usage: node tests/sprint-qa-ui.js
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html';
let failed = 0;
const ok = (c, m) => { if (!c) { failed++; console.log('FAIL -', m); } else console.log('ok   -', m); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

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
  let ros = 0; const RO = window.ResizeObserver;
  window.ResizeObserver = class extends RO { constructor(cb) { super(cb); ros++; } disconnect() { ros--; return super.disconnect(); } };
  window.__leak = () => ({ listeners: Object.fromEntries([...live].map(([k, s]) => [k, s.size]).filter(([, v]) => v)), ros, rafs });
};

async function open(browser, vp, scheme = 'light', opts = {}) {
  const context = await browser.newContext({ viewport: vp, colorScheme: scheme, deviceScaleFactor: opts.dpr || 1, hasTouch: !!opts.touch, isMobile: !!opts.touch, reducedMotion: opts.reduced ? 'reduce' : 'no-preference' });
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await context.addInitScript(LEAK_PROBE);
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  await page.goto(URL + '#spel-sprint');
  await page.waitForSelector('.ar-sprint canvas');
  return { context, page, errs };
}
const st = (page) => page.evaluate(() => { const s = document.querySelector('.ar-sprint')._sprint.state; return { mode: s.mode, score: s.score, speed: s.speed, t: s.t, y: s.hero.y, duck: s.hero.duck, ground: s.hero.ground, night: s.night, W: s.W, H: s.H }; });
const plays = (page) => page.evaluate(() => { const a = window.Pauze._app.me().arcade.sprint; return a ? { plays: a.plays, best: a.best } : { plays: 0, best: 0 }; });
const geo = (page) => page.evaluate(() => { const c = document.querySelector('.ar-sprint canvas'), r = c.getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(); return { cw: r.width, ch: r.height, bw: c.width, bh: c.height, sw: s.width, dpr: devicePixelRatio, hs: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });

(async () => {
  const browser = await chromium.launch();
  /* ============ desktop: flow, keys, dialog, pause, finish ============ */
  {
    const { page, errs, context } = await open(browser, { width: 1200, height: 900 });
    ok(!!(await page.$('#howOk')), 'how-to dialog opens on first visit');
    await page.screenshot({ path: SHOT + 'qa-sprint-howto-1200.png' });
    // keys while dialog open must be ignored
    await page.keyboard.press('ArrowUp'); await page.keyboard.press('w'); await page.keyboard.press('ArrowDown');
    await wait(100);
    ok((await st(page)).mode === 'ready' && !!(await page.$('#modal:not([hidden])')), 'game keys ignored while how-to dialog is open');
    await page.keyboard.press('Space'); // activates the focused "Begrijp ik" button
    await wait(150);
    ok((await st(page)).mode === 'ready' && !(await page.$('#modal:not([hidden])')), 'Space on the dialog button closes it without starting the game');
    await page.click('#bHow'); await page.click('#howOk'); await page.mouse.move(5, 5);
    await wait(150);
    ok((await st(page)).mode === 'ready', 'closing the dialog with a click does not start the game');
    let g = await geo(page);
    ok(Math.abs(g.cw - g.sw) <= 2 && Math.abs(g.ch - g.cw * 6 / 16) <= 1.5, `wide canvas 16:6 (${g.cw}x${g.ch})`);
    ok(g.bw === Math.round(g.cw * g.dpr), 'backing store matches dpr');
    await page.screenshot({ path: SHOT + 'qa-sprint-ready-1200-light.png' });
    const y0 = await page.evaluate(() => window.scrollY);
    await page.keyboard.press('Space');
    await wait(100);
    let s = await st(page);
    ok(s.mode === 'play', 'Space starts the game');
    ok((await page.evaluate(() => window.scrollY)) === y0, 'Space does not scroll the page');
    // hold jump vs tap jump heights (real key events)
    await page.evaluate(() => { const h = document.querySelector('.ar-sprint')._sprint; h.clear(); });
    await wait(200);
    const peak = async (holdMs) => {
      await page.keyboard.down('Space');
      let m = 0; const t0 = Date.now();
      let released = false;
      while (Date.now() - t0 < 900) { if (!released && Date.now() - t0 >= holdMs) { await page.keyboard.up('Space'); released = true; } const q = await st(page); m = Math.max(m, q.y); await wait(8); }
      if (!released) await page.keyboard.up('Space');
      return m;
    };
    const tapH = await peak(10), holdH = await peak(400);
    ok(holdH > tapH * 1.3, `variable jump height: tap ${tapH.toFixed(0)} vs hold ${holdH.toFixed(0)}`);
    // duck with ArrowDown
    await page.keyboard.down('ArrowDown'); await wait(80);
    ok((await st(page)).duck === true, 'ArrowDown ducks');
    await page.keyboard.up('ArrowDown'); await wait(50);
    ok((await st(page)).duck === false, 'releasing ArrowDown stands up');
    // auto-pause: visibility hidden
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    ok((await st(page)).mode === 'pause', 'auto-pause on visibilitychange hidden');
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
    const tp = await st(page); await wait(1500);
    const tq = await st(page);
    ok(tq.t === tp.t && tq.speed === tp.speed, 'world + speed ramp frozen while paused (visible page, e.g. blur/dialog)');
    await page.screenshot({ path: SHOT + 'qa-sprint-pause-1200.png' });
    await page.keyboard.press('Space'); await wait(80);
    ok((await st(page)).mode === 'play', 'Space resumes');
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    ok((await st(page)).mode === 'pause', 'auto-pause on window blur');
    await page.keyboard.press('Space'); await wait(50);
    // dialog opens mid-game -> pause; keys ignored while open
    await page.click('#bHow');
    await wait(100);
    ok((await st(page)).mode === 'pause', 'opening the Uitleg dialog pauses');
    await page.keyboard.press('Space'); await wait(80);
    ok((await st(page)).mode === 'pause', 'Space on the dialog button closes the dialog but does not resume the game');
    if (await page.$('#modal:not([hidden])')) await page.keyboard.press('Escape'); await wait(80);
    ok(!(await page.$('#modal:not([hidden])')), 'dialog closed');
    await page.keyboard.press('Space'); await wait(80);
    ok((await st(page)).mode === 'play', 'resume after dialog');
    ok(!(await page.$('#modal:not([hidden])')), 'Space after closing the dialog does not reopen it (focus was on Uitleg button)');
    // play naturally: let obstacles arrive, no input -> crash
    const p0 = await plays(page);
    await page.evaluate(() => { const h = document.querySelector('.ar-sprint')._sprint; h.set('nextX', h.state.cam + 400); });
    let t0 = Date.now();
    while ((await st(page)).mode === 'play' && Date.now() - t0 < 15000) await wait(100);
    s = await st(page);
    ok(s.mode === 'over', 'running into an obstacle ends the game');
    await wait(600);
    await page.screenshot({ path: SHOT + 'qa-sprint-over-1200-light.png' });
    const p1 = await plays(page);
    ok(p1.plays === p0.plays + 1 && Number.isInteger(p1.best), `finish called once per game over with integer (plays ${p0.plays}->${p1.plays}, best ${p1.best})`);
    await wait(1000);
    ok((await plays(page)).plays === p1.plays, 'finish not called again while game-over screen is up');
    await page.keyboard.press('Enter'); await wait(80);
    ok((await st(page)).mode === 'play', 'Enter restarts ("Opnieuw")');
    // immediate press after crash must be ignored (anti accidental restart)
    await page.evaluate(() => document.querySelector('.ar-sprint')._sprint.crash());
    await page.keyboard.press('Space'); await wait(30);
    ok((await st(page)).mode === 'over', 'Space right after crash ignored (no accidental restart)');
    ok((await plays(page)).plays === p1.plays + 1, 'forced crash -> exactly one more finish');
    await wait(600);
    // click "Opnieuw" button on canvas
    const box = await page.$eval('.ar-sprint canvas', (c) => { const r = c.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.75 }; });
    await page.mouse.click(box.x, box.y); await wait(60);
    ok((await st(page)).mode === 'play', 'click restarts after game over');
    // evening look + milestone: just render with night=1
    await page.evaluate(() => { const h = document.querySelector('.ar-sprint')._sprint; h.set('night', 1); h.set('score', 2100); });
    await page.keyboard.press('KeyP');
    await page.evaluate(() => { const h = document.querySelector('.ar-sprint')._sprint; h.set('night', 1); });
    await wait(50);
    await page.screenshot({ path: SHOT + 'qa-sprint-night-1200.png' });
    await page.keyboard.press('KeyP');
    // resize viewport -> canvas follows
    await page.setViewportSize({ width: 600, height: 900 });
    await wait(200);
    g = await geo(page);
    ok(Math.abs(g.cw - g.sw) <= 2 && Math.abs(g.ch - g.cw * 10 / 16) <= 1.5 && g.bw === Math.round(g.cw), `after resize to 600px: 16:10 canvas ${g.cw}x${g.ch}`);
    await page.setViewportSize({ width: 1200, height: 900 });
    await wait(200);
    g = await geo(page);
    ok(Math.abs(g.ch - g.cw * 6 / 16) <= 1.5, `after resize back to 1200px: 16:6 canvas ${g.cw}x${g.ch}`);
    // leaks + RAF stop
    const l0 = await page.evaluate(() => window.__leak());
    for (let k = 0; k < 5; k++) { await page.evaluate(() => (location.hash = '#')); await wait(60); await page.evaluate(() => (location.hash = '#spel-sprint')); await wait(60); }
    await page.evaluate(() => (location.hash = '#')); await wait(150);
    const r1 = (await page.evaluate(() => window.__leak())).rafs; await wait(500);
    const lh = await page.evaluate(() => window.__leak());
    ok(lh.rafs - r1 <= 1, `RAF loop stops after leaving the game (${lh.rafs - r1} frames in 500ms on home)`);
    await page.evaluate(() => (location.hash = '#spel-sprint')); await wait(150);
    const l2 = await page.evaluate(() => window.__leak());
    const ra = l2.rafs; await wait(1000); const rb = (await page.evaluate(() => window.__leak())).rafs;
    console.log('     listeners before', JSON.stringify(l0.listeners), 'ros', l0.ros, '\n     after 5 trips  ', JSON.stringify(l2.listeners), 'ros', l2.ros, 'raf/s', rb - ra);
    ok(JSON.stringify(l0.listeners) === JSON.stringify(l2.listeners) && l0.ros === l2.ros, 'no listener / ResizeObserver leaks after 5 navigations');
    ok(rb - ra < 75, 'only one RAF loop running (frames/s ' + (rb - ra) + ')');
    // globals
    const globals = await page.evaluate(() => Object.keys(window).filter((k) => /sprint|torens|bakkie|KINDS|LIFT|PAL\b/i.test(k)));
    ok(globals.length === 0, 'no leaked globals ' + globals.join(','));
    ok(errs.length === 0, 'no console errors desktop ' + errs.join(' | '));
    await context.close();
  }
  /* ============ phone: touch, aspect, crisp, scrolling ============ */
  for (const scheme of ['light', 'dark']) {
    const { page, errs, context } = await open(browser, { width: 390, height: 844 }, scheme, { dpr: 3, touch: true });
    await page.click('#howOk');
    let g = await geo(page);
    ok(Math.abs(g.ch - g.cw * 10 / 16) <= 1.5 && g.bw === Math.round(g.cw * 3) && g.hs <= 0, `phone ${scheme}: 16:10 canvas ${g.cw}x${g.ch}, backing ${g.bw}px (dpr 3), no h-scroll`);
    await page.evaluate(() => document.getElementById('stage').scrollIntoView({ block: 'center' }));
    await wait(100);
    await page.screenshot({ path: SHOT + 'qa-sprint-ready-390-' + scheme + '.png' });
    const r = await page.$eval('.ar-sprint canvas', (c) => { const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    const yS = await page.evaluate(() => window.scrollY);
    await page.touchscreen.tap(r.x + r.w / 2, r.y + r.h * 0.3); await wait(80);
    ok((await st(page)).mode === 'play', 'tap starts on phone ' + scheme);
    await page.evaluate(() => document.querySelector('.ar-sprint')._sprint.clear());
    await page.touchscreen.tap(r.x + r.w / 2, r.y + r.h * 0.3);
    await wait(60);
    ok((await st(page)).y > 5, 'tap (upper part) jumps');
    await wait(700);
    // press lower half and hold -> duck
    const cdp = await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x + r.w / 2, y: r.y + r.h * 0.85 }] });
    await wait(100);
    ok((await st(page)).duck === true, 'holding the lower part ducks');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await wait(60);
    ok((await st(page)).duck === false, 'release stands up');
    ok((await page.evaluate(() => window.scrollY)) === yS, 'touch does not scroll page');
    await page.evaluate(() => { const h = document.querySelector('.ar-sprint')._sprint; h.set('nextX', h.state.cam + 300); });
    let t0 = Date.now();
    while ((await st(page)).mode === 'play' && Date.now() - t0 < 15000) { await wait(100); }
    await page.screenshot({ path: SHOT + 'qa-sprint-play-390-' + scheme + '.png' });
    await wait(700);
    await page.screenshot({ path: SHOT + 'qa-sprint-over-390-' + scheme + '.png' });
    ok(errs.length === 0, 'no console errors phone ' + scheme + ' ' + errs.join(' | '));
    await context.close();
  }
  /* ============ desktop dark + mid-game screenshot ============ */
  {
    const { page, errs, context } = await open(browser, { width: 1200, height: 900 }, 'dark', { dpr: 2 });
    await page.click('#howOk');
    await page.screenshot({ path: SHOT + 'qa-sprint-ready-1200-dark.png' });
    await page.keyboard.press('Space');
    await page.evaluate(() => { const h = document.querySelector('.ar-sprint')._sprint; h.spawn('stapler', 300); h.spawn('chair', 520); h.spawn('drone', 680, 32); h.spawn('plane', 420, 76); h.set('nextX', h.state.cam + 2000); });
    await wait(120);
    await page.keyboard.press('KeyP');
    await page.screenshot({ path: SHOT + 'qa-sprint-play-1200-dark.png' });
    ok(errs.length === 0, 'no console errors dark ' + errs.join(' | '));
    await context.close();
  }
  /* ============ reduced motion: no shake ============ */
  {
    const { page, errs, context } = await open(browser, { width: 1200, height: 900 }, 'light', { reduced: true });
    await page.click('#howOk');
    await page.keyboard.press('Space');
    await page.evaluate(() => document.querySelector('.ar-sprint')._sprint.crash());
    const shake = await page.evaluate(() => { const h = document.querySelector('.ar-sprint')._sprint; return h.state; });
    ok(shake.mode === 'over', 'reduced motion: game over works');
    ok(errs.length === 0, 'no console errors reduced ' + errs.join(' | '));
    await context.close();
  }
  await browser.close();
  console.log(failed ? '\n' + failed + ' FAILED' : '\nALL PASSED');
  process.exit(failed ? 1 : 0);
})();
