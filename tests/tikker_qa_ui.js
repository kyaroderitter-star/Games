// Independent Playwright QA for Tikker. Usage: node tests/tikker_qa_ui.js
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html';
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL -', m); } else console.log('ok   -', m); };

async function newCtx(browser, vp, scheme = 'light', extra = {}) {
  const context = await browser.newContext({ viewport: vp, colorScheme: scheme, ...extra });
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await context.addInitScript(() => {
    window.__keys0 = Object.keys(window);
    const cnt = (window.__lst = {});
    for (const T of [window, document]) {
      const name = T === window ? 'w:' : 'd:';
      const a = T.addEventListener.bind(T), r = T.removeEventListener.bind(T);
      T.addEventListener = (t, f, o) => { cnt[name + t] = (cnt[name + t] || 0) + 1; return a(t, f, o); };
      T.removeEventListener = (t, f, o) => { cnt[name + t] = (cnt[name + t] || 0) - 1; return r(t, f, o); };
    }
    // count RAF callbacks per second
    window.__raf = 0;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => raf((t) => { window.__raf++; f(t); });
    // count ctx.finish calls of tikker
    window.__fin = [];
    let PZ;
    Object.defineProperty(window, 'Pauze', { configurable: true, get: () => PZ, set: (v) => {
      PZ = v;
      let reg;
      Object.defineProperty(v, 'register', { configurable: true, get: () => reg, set: (fn) => {
        reg = (g) => {
          if (g && g.id === 'tikker') {
            const m = g.mount;
            g.mount = (el, ctx) => {
              const f = ctx.finish;
              ctx.finish = (r) => { window.__fin.push(r && r.score); return f.call(ctx, r); };
              return m(el, ctx);
            };
          }
          return fn(g);
        };
      } });
    } });
  });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load|net::ERR/.test(m.text())) errs.push(m.text()); });
  return { context, page, errs };
}
const tk = (page, expr) => page.evaluate('(() => { const t = document.querySelector(".pz-tikker")._tk; return ' + expr + '; })()');
const canvasInfo = (page) => page.evaluate(() => {
  const c = document.querySelector('.pz-tikker canvas');
  const r = c.getBoundingClientRect();
  return { cw: c.width, ch: c.height, w: r.width, h: r.height, dpr: devicePixelRatio, sw: document.documentElement.scrollWidth };
});
// type the lowest word using real keyboard events
async function typeLowest(page, mistakes = false) {
  const w = await tk(page, 't.words.slice().sort((a,b)=>b.y-a.y).map(w=>w.text)[0] || ""');
  if (!w) return 0;
  if (mistakes) await page.keyboard.press('q');
  await page.keyboard.type(w, { delay: 15 });
  return w.length;
}

(async () => {
  const browser = await chromium.launch();

  // ===================== desktop =====================
  for (const scheme of ['light', 'dark']) {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 }, scheme);
    await page.goto(URL + '#spel-tikker');
    await page.waitForSelector('.pz-tikker canvas');
    // how-to dialog is open: keys must be ignored
    ok(await page.evaluate(() => window.Pauze.isModalOpen()), 'how-to dialog open on first visit');
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })));
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true })));
    ok((await tk(page, 't.state')) === 'ready', 'space/letters ignored while dialog open');
    await page.screenshot({ path: SHOT + 'tikker-qa-how-' + scheme + '.png' });
    await page.click('#howOk');
    await page.waitForTimeout(200);
    let ci = await canvasInfo(page);
    ok(Math.abs(ci.w / ci.h - 1.6) < 0.02, 'desktop canvas is 16:10 (' + ci.w + 'x' + ci.h + ')');
    ok(Math.abs(ci.cw - Math.round(ci.w * ci.dpr)) <= 1 && Math.abs(ci.ch - Math.round(ci.h * ci.dpr)) <= 1, 'canvas backing store matches css size x dpr');
    await page.screenshot({ path: SHOT + 'tikker-qa-ready-' + scheme + '.png' });
    // start with space: page must not scroll
    await page.evaluate(() => { document.body.style.paddingBottom = '3000px'; window.scrollTo(0, 200); });
    await page.keyboard.press('Space');
    ok((await tk(page, 't.state')) === 'play', 'space starts the game');
    const y0 = await page.evaluate(() => scrollY);
    for (const k of ['ArrowDown', 'ArrowDown', 'Space', 'ArrowUp']) await page.keyboard.press(k);
    await page.waitForTimeout(400);
    ok((await page.evaluate(() => scrollY)) === y0, 'space/arrows do not scroll the page while playing');
    // play a few seconds with the keyboard
    let typed = 0;
    const t0 = Date.now();
    await tk(page, 't.spawn()');
    while (Date.now() - t0 < 5000) {
      typed += await typeLowest(page, typed === 0);
      await page.waitForTimeout(120);
      if ((await tk(page, 't.words.length')) === 0) await tk(page, 't.spawn()');
    }
    const sc = await tk(page, 't.score');
    ok(sc > 0 && typed > 0, 'typing destroys words, score ' + sc + ' after ' + typed + ' letters');
    // golden word -> slow motion
    await tk(page, 't.spawn("bonus")');
    await tk(page, 't.spawn("spoed")');
    await page.waitForTimeout(300);
    await page.screenshot({ path: SHOT + 'tikker-qa-play-' + scheme + '.png' });
    const bonus = await tk(page, 't.words.find(w=>w.type==="bonus").text');
    // free the lock first
    await page.keyboard.press('Backspace');
    ok((await tk(page, 't.lock')) === null, 'Backspace releases the lock');
    await page.keyboard.type(bonus, { delay: 10 });
    ok((await tk(page, 't.slow')) > 4, 'golden word triggers slow motion');
    await page.waitForTimeout(250);
    await page.screenshot({ path: SHOT + 'tikker-qa-slow-' + scheme + '.png' });
    // pause: Escape / visibility / blur
    await page.keyboard.press('Escape');
    ok((await tk(page, 't.state')) === 'pause', 'Escape pauses');
    await page.screenshot({ path: SHOT + 'tikker-qa-pause-' + scheme + '.png' });
    await page.keyboard.press('Space');
    ok((await tk(page, 't.state')) === 'play', 'Space resumes');
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    ok((await tk(page, 't.state')) === 'pause', 'auto-pause on visibilitychange hidden');
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); });
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    ok((await tk(page, 't.state')) === 'pause', 'auto-pause on window blur');
    const tp = await tk(page, 't.t');
    await page.waitForTimeout(500);
    ok((await tk(page, 't.t')) === tp, 'time frozen while paused');
    await page.keyboard.press('Space');
    // dialog opened mid-game pauses and swallows keys
    await page.click('#bHow');
    await page.waitForTimeout(100);
    ok((await tk(page, 't.state')) === 'pause', 'opening the hub dialog pauses');
    await page.click('#howOk');
    await page.keyboard.press('Space');
    // game over
    const finBefore = await page.evaluate(() => window.__fin.length);
    await tk(page, 't.kill()');
    await page.waitForTimeout(150);
    ok((await tk(page, 't.state')) === 'over', 'losing the last cup ends the game');
    const fin = await page.evaluate(() => window.__fin);
    ok(fin.length === finBefore + 1 && Number.isInteger(fin[fin.length - 1]), 'ctx.finish called once with integer score ' + fin[fin.length - 1]);
    await page.keyboard.press('Space');
    ok((await tk(page, 't.state')) === 'over', 'restart blocked during the first 0.9 s');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: SHOT + 'tikker-qa-over-' + scheme + '.png' });
    await page.waitForTimeout(500);
    ok((await page.evaluate(() => window.__fin.length)) === finBefore + 1, 'finish not called again while on game-over screen');
    await page.keyboard.press('Enter');
    ok((await tk(page, 't.state')) === 'play' && (await tk(page, 't.score')) === 0 && (await tk(page, 't.lives')) === 5, 'Enter restarts with fresh score and 5 cups');
    // second game over -> second finish
    await tk(page, 't.spawn()');
    await tk(page, 't.kill()');
    await page.waitForTimeout(150);
    ok((await page.evaluate(() => window.__fin.length)) === finBefore + 2, 'second game over -> exactly one more finish');

    // resize to phone width
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    ci = await canvasInfo(page);
    ok(Math.abs(ci.w / ci.h - 0.8) < 0.02 && ci.sw <= 390, 'after resize to 390px: 4:5 canvas, no horizontal scroll (' + ci.w + 'x' + ci.h + ')');
    ok(Math.abs(ci.cw - Math.round(ci.w * ci.dpr)) <= 1, 'canvas crisp after resize');
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.waitForTimeout(300);
    ci = await canvasInfo(page);
    ok(Math.abs(ci.w / ci.h - 1.6) < 0.02, 'back to 16:10 after resizing up');

    // navigation leak check
    const l0 = await page.evaluate(() => JSON.stringify(window.__lst));
    for (let k = 0; k < 4; k++) {
      await page.evaluate(() => (location.hash = '#'));
      await page.waitForTimeout(60);
      await page.evaluate(() => (location.hash = '#spel-tikker'));
      await page.waitForTimeout(60);
    }
    await page.waitForTimeout(200);
    const l1 = await page.evaluate(() => JSON.stringify(window.__lst));
    ok(l0 === l1, 'no listener growth after 4 round trips');
    const r0 = await page.evaluate(() => window.__raf);
    await page.waitForTimeout(1000);
    const rate = (await page.evaluate(() => window.__raf)) - r0;
    ok(rate > 20 && rate < 80, 'exactly one RAF loop running on the game page (' + rate + ' callbacks/s)');
    await page.evaluate(() => (location.hash = '#'));
    await page.waitForTimeout(300);
    const r1 = await page.evaluate(() => window.__raf);
    await page.waitForTimeout(1000);
    ok((await page.evaluate(() => window.__raf)) - r1 === 0, 'no RAF after leaving the game');
    const leaked = await page.evaluate(() => Object.keys(window).filter((k) => !window.__keys0.includes(k) && !/^__/.test(k)));
    ok(!leaked.some((k) => /tik|word|WORDS/i.test(k)), 'no tikker globals leaked');
    ok(errs.length === 0, 'no console errors (desktop ' + scheme + ') ' + errs.join(' | '));
    await context.close();
  }

  // ===================== phone (touch) =====================
  for (const scheme of ['light', 'dark']) {
    const { context, page, errs } = await newCtx(browser, { width: 390, height: 844 }, scheme, { hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
    await page.goto(URL + '#spel-tikker');
    await page.waitForSelector('.pz-tikker canvas');
    await page.tap('#howOk');
    await page.waitForTimeout(150);
    const ci = await canvasInfo(page);
    ok(Math.abs(ci.w / ci.h - 0.8) < 0.02 && ci.sw <= 390, 'phone: 4:5 canvas, no horizontal scroll');
    ok(await page.isVisible('.pz-tikker .tk-in'), 'phone: text field visible under the canvas');
    await page.evaluate(() => document.querySelector('.pz-tikker').scrollIntoView({ block: 'end' }));
    await page.screenshot({ path: SHOT + 'tikker-qa-phone-ready-' + scheme + '.png' });
    const box = await page.$eval('.pz-tikker canvas', (c) => { const r = c.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await page.touchscreen.tap(box.x, box.y);
    await page.waitForTimeout(100);
    ok((await tk(page, 't.state')) === 'play', 'phone: tap starts');
    ok(await page.evaluate(() => document.activeElement === document.querySelector('.pz-tikker .tk-in')), 'phone: tap focuses the text field');
    await tk(page, 't.spawn()');
    const w = await tk(page, 't.words[0].text');
    const s0 = await tk(page, 't.score');
    // simulate the soft keyboard: insertText fires input events without key events
    for (const ch of w) await page.keyboard.insertText(ch);
    const s1 = await tk(page, 't.score');
    ok((await tk(page, 't.words.length')) === 0 && s1 > s0, 'phone: word typed via input events is destroyed');
    ok((await page.inputValue('.pz-tikker .tk-in')) === '', 'phone: text field cleared after each input');
    // physical keys into the field: no double typing
    await tk(page, 't.spawn()');
    const w2 = await tk(page, 't.words[0].text');
    await page.type('.pz-tikker .tk-in', w2.slice(0, 2));
    ok((await tk(page, 't.lock && t.lock.typed')) === 2, 'phone: keys typed into the field count once (typed=2)');
    await tk(page, 't.spawn()'); await tk(page, 't.spawn()');
    await page.waitForTimeout(600);
    await page.evaluate(() => document.querySelector('.pz-tikker').scrollIntoView({ block: 'end' }));
    await page.screenshot({ path: SHOT + 'tikker-qa-phone-play-' + scheme + '.png' });
    // keyboard closed -> pause
    await page.evaluate(() => document.querySelector('.pz-tikker .tk-in').blur());
    await page.waitForTimeout(250);
    ok((await tk(page, 't.state')) === 'pause', 'phone: closing the keyboard (blur) pauses');
    await page.evaluate(() => document.querySelector('.pz-tikker').scrollIntoView({ block: 'end' }));
    await page.screenshot({ path: SHOT + 'tikker-qa-phone-pause-' + scheme + '.png' });
    await page.touchscreen.tap(box.x, box.y);
    await tk(page, 't.kill()');
    await page.waitForTimeout(1300);
    await page.evaluate(() => document.querySelector('.pz-tikker').scrollIntoView({ block: 'end' }));
    await page.screenshot({ path: SHOT + 'tikker-qa-phone-over-' + scheme + '.png' });
    ok((await page.evaluate(() => window.__fin.length)) === 1, 'phone: one finish per game over');
    ok(errs.length === 0, 'no console errors (phone ' + scheme + ') ' + errs.join(' | '));
    await context.close();
  }

  // ===================== HUD crowding check on narrow: combo + slow motion =====================
  {
    const { context, page, errs } = await newCtx(browser, { width: 390, height: 844 }, 'light');
    await page.goto(URL + '#spel-tikker');
    await page.click('#howOk');
    await page.keyboard.press('Space');
    for (let i = 0; i < 7; i++) { await tk(page, 't.spawn()'); const w = await tk(page, 't.words.slice().sort((a,b)=>b.y-a.y)[0].text'); await page.keyboard.type(w); }
    await tk(page, 't.spawn("bonus")');
    await page.keyboard.press('Backspace');
    const b = await tk(page, 't.words.find(w=>w.type==="bonus").text');
    await page.keyboard.type(b);
    await page.waitForTimeout(2500);
    await page.evaluate(() => document.querySelector('.pz-tikker').scrollIntoView({ block: 'end' }));
    await page.screenshot({ path: SHOT + 'tikker-qa-narrow-hud.png' });
    ok(errs.length === 0, 'no console errors (hud) ' + errs.join(' | '));
    await context.close();
  }

  await browser.close();
  console.log(fails ? '\n' + fails + ' FAILURE(S)' : '\nALL OK');
  process.exit(fails ? 1 : 0);
})();
