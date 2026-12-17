// Adversarial browser QA for Inbox Zero. Usage: node tests/inbox_qa_ui.js
const fs = require('fs');
const { chromium, SHOT, BASE, newCtx, ok, done } = require('./qa_common');
const st = (page) => page.evaluate(() => document.querySelector('.ar-inbox')._inbox.state);
const hook = (page, code) => page.evaluate(code);
const spyFinish = (page) => page.evaluate(() => {
  const g = window.Pauze.byId.inbox; if (g.__spied) return; g.__spied = true;
  const m = g.mount; window.__fin = [];
  g.mount = (el, ctx) => { const f = ctx.finish; ctx.finish = (r) => { window.__fin.push(r); return f.call(ctx, r); }; return m.call(g, el, ctx); };
});
const canvasInfo = (page) => page.evaluate(() => { const c = document.querySelector('.ar-inbox canvas'); const r = c.getBoundingClientRect(); return { cw: r.width, ch: r.height, bw: c.width, bh: c.height, dpr: devicePixelRatio, stage: document.getElementById('stage').clientWidth }; });

(async () => {
  const browser = await chromium.launch();
  {
    const page = await browser.newPage();
    await page.goto('about:blank');
    await page.addScriptTag({ content: fs.readFileSync('/home/user/pauze/js/core.js', 'utf8') });
    const before = await page.evaluate(() => Object.getOwnPropertyNames(window));
    await page.addScriptTag({ content: fs.readFileSync('/home/user/pauze/js/games/inbox.js', 'utf8') });
    const after = await page.evaluate(() => Object.getOwnPropertyNames(window));
    ok(after.length === before.length, 'no new globals from inbox.js');
    const reg = await page.evaluate(() => { const g = window.Pauze.byId.inbox; return { miss: ['id', 'name', 'kind', 'tagline', 'color', 'icon', 'howTo', 'mount'].filter((k) => !g[k]), kind: g.kind, tl: g.tagline.length }; });
    ok(!reg.miss.length && reg.kind === 'arcade' && reg.tl <= 60, 'register fields ' + JSON.stringify(reg));
    await page.close();
  }
  // ---------- desktop light ----------
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 }, 'light');
    await page.goto(BASE + '#');
    await page.waitForSelector('.card');
    const base = await page.evaluate(() => window.__listeners());
    const baseRaf = await page.evaluate(() => window.__rafRate(400));
    await page.evaluate(() => (location.hash = '#spel-inbox'));
    await page.waitForSelector('#howOk');
    // keys ignored while how-to is open
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(200);
    // (Space activates the focused "Begrijp ik" button, which closes the dialog; the game itself must not start)
    ok((await st(page)).mode === 'ready', 'space/arrows while how-to open do not start the game');
    if (await page.isVisible('#howOk')) await page.click('#howOk');
    const onRaf = await page.evaluate(() => window.__rafRate(500));
    for (let i = 0; i < 5; i++) {
      await page.evaluate(() => (location.hash = '#'));
      await page.waitForSelector('.card');
      await page.evaluate(() => (location.hash = '#spel-inbox'));
      await page.waitForSelector('.ar-inbox canvas');
      await page.keyboard.press('Space');
      await page.waitForTimeout(150);
    }
    const midRaf = await page.evaluate(() => window.__rafRate(500));
    await page.evaluate(() => (location.hash = '#'));
    await page.waitForSelector('.card');
    const offRaf = await page.evaluate(() => window.__rafRate(500));
    const after = await page.evaluate(() => window.__listeners());
    const ros = await page.evaluate(() => window.__ros());
    ok(JSON.stringify(base) === JSON.stringify(after), 'no listener leak after 6 visits ' + JSON.stringify(after));
    ok(Math.abs(midRaf - onRaf) < onRaf * 0.4 && offRaf <= baseRaf + 2, 'one RAF loop only: base ' + baseRaf + '/s, in game ' + onRaf + '/s, after 5 revisits ' + midRaf + '/s, after leaving ' + offRaf + '/s');
    ok(ros === 0, 'ResizeObservers disconnected (' + ros + ' live)');

    await spyFinish(page);
    await page.evaluate(() => (location.hash = '#spel-inbox'));
    await page.waitForSelector('.ar-inbox canvas');
    const ci = await canvasInfo(page);
    ok(Math.abs(ci.cw / ci.ch - 4 / 3) < 0.01 && ci.bw === Math.round(ci.cw * ci.dpr) && Math.round(ci.cw) === ci.stage, 'desktop canvas 4:3 and crisp ' + JSON.stringify(ci));
    await page.screenshot({ path: SHOT + 'inbox-d-light-ready.png' });
    // Space with the Uitleg button focused must start the game, not open the dialog; page must not scroll
    await page.focus('#bHow');
    await page.keyboard.press('Space');
    await page.waitForTimeout(250);
    ok((await st(page)).mode === 'play' && !(await page.isVisible('#howOk')), 'space on focused toolbar button starts game without opening dialog');
    for (let i = 0; i < 10; i++) await page.keyboard.press('Space');
    ok((await page.evaluate(() => scrollY)) === 0, 'space does not scroll the page');
    // play a few seconds with arrows
    const x0 = (await st(page)).pad.x;
    await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(400); await page.keyboard.up('ArrowLeft');
    const x1 = (await st(page)).pad.x;
    await page.keyboard.down('KeyD'); await page.waitForTimeout(300); await page.keyboard.up('KeyD');
    const x2 = (await st(page)).pad.x;
    ok(x1 < x0 - 50 && x2 > x1 + 50, 'arrow/A-D move paddle ' + [x0, x1, x2].map(Math.round).join(' -> '));
    // follow the ball with the mouse for a few seconds
    const box = await page.locator('.ar-inbox canvas').boundingBox();
    for (let i = 0; i < 40; i++) {
      const s = await st(page);
      const b = s.balls[0];
      if (b) await page.mouse.move(box.x + (b.x / s.W) * box.width, box.y + box.height * 0.9);
      await page.waitForTimeout(60);
      if (i === 25) await page.screenshot({ path: SHOT + 'inbox-d-light-play.png' });
    }
    ok((await st(page)).mode === 'play', 'still playing after mouse play; score ' + (await st(page)).score);
    // P pauses, P resumes; Escape pauses
    await page.keyboard.press('p');
    ok((await st(page)).mode === 'pause', 'P pauses');
    await page.screenshot({ path: SHOT + 'inbox-d-light-pause.png' });
    await page.keyboard.press('p');
    ok((await st(page)).mode === 'play', 'P resumes');
    await page.keyboard.press('Escape');
    ok((await st(page)).mode === 'pause', 'Escape pauses');
    await page.keyboard.press('Space');
    // visibility change
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    ok((await st(page)).mode === 'pause', 'auto-pause on visibilitychange hidden');
    await page.evaluate(() => { delete document.hidden; Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
    await page.keyboard.press('Space');
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    ok((await st(page)).mode === 'pause', 'auto-pause on window blur');
    await page.keyboard.press('Space');
    // opening the how-to mid game pauses
    await page.click('#bHow');
    await page.waitForTimeout(100);
    ok((await st(page)).mode === 'pause', 'opening Uitleg pauses');
    await page.keyboard.press('Space');
    ok((await st(page)).mode === 'pause', 'space while Uitleg open does not resume the game');
    if (await page.isVisible('#howOk')) await page.click('#howOk');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Space');
    // game over x2: finish once each, integer
    await page.evaluate(() => { const h = document.querySelector('.ar-inbox')._inbox; h.set('score', 1234.4); h.set('lives', 1); h.loseBall(); });
    await page.waitForTimeout(300);
    let f = await page.evaluate(() => window.__fin);
    ok((await st(page)).mode === 'over' && f.length === 1 && Number.isInteger(f[0].score) && f[0].score === 1234, 'game over -> finish once with integer ' + JSON.stringify(f));
    await page.keyboard.press('Space'); // too early (<0.6 s) must not restart
    await page.waitForTimeout(800);
    await page.screenshot({ path: SHOT + 'inbox-d-light-over.png' });
    ok((await st(page)).mode === 'over', 'game over screen holds briefly');
    await page.waitForTimeout(500);
    f = await page.evaluate(() => window.__fin);
    ok(f.length === 1, 'finish not repeated while over screen shown');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
    const s2 = await st(page);
    ok(s2.mode === 'play' && s2.score === 0 && s2.lives === 3 && s2.level === 1, 'Enter restarts fresh game');
    // natural loss: let the ball drop 3 times
    await page.evaluate(() => { const h = document.querySelector('.ar-inbox')._inbox; h.padTo(40); });
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('Space');
      await page.evaluate(() => { const h = document.querySelector('.ar-inbox')._inbox; h.setBall({ x: 700, y: 500, vx: 0, vy: 900 }); h.padTo(60); });
      await page.waitForTimeout(700);
    }
    f = await page.evaluate(() => window.__fin);
    ok((await st(page)).mode === 'over' && f.length === 2, 'three dropped balls -> game over, finish total 2 ' + JSON.stringify(f));
    ok(errs.length === 0, 'no console errors desktop ' + errs.join(' | '));
    // resize viewport to phone during ready/over -> narrow world, crisp canvas
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    const ci2 = await canvasInfo(page);
    const s3 = await st(page);
    ok(s3.narrow && Math.abs(ci2.cw / ci2.ch - 3 / 4) < 0.01 && ci2.bw === Math.round(ci2.cw * ci2.dpr) && Math.round(ci2.cw) === ci2.stage, 'after resize to 390: narrow 3:4 crisp ' + JSON.stringify(ci2));
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.waitForTimeout(400);
    const ci3 = await canvasInfo(page);
    ok(!(await st(page)).narrow && Math.abs(ci3.cw / ci3.ch - 4 / 3) < 0.01 && ci3.bw === Math.round(ci3.cw * ci3.dpr), 'after resize back to 1200: 4:3 ' + JSON.stringify(ci3));
    await context.close();
  }
  // ---------- physics: tunnelling, fixed step ----------
  {
    const { context, page } = await newCtx(browser, { width: 1200, height: 900 }, 'light');
    await page.goto(BASE + '#spel-inbox');
    await page.waitForSelector('#howOk'); await page.click('#howOk');
    await page.keyboard.press('Space');
    const r = await page.evaluate(() => {
      const h = document.querySelector('.ar-inbox')._inbox; h.stop();
      const S = h.S; const out = { through: 0, shots: 0, maxSpeedDrift: 0 };
      for (let k = 0; k < 400; k++) {
        // a single row of thin bricks across the field, ball fired from below at random angle and very high speed
        h.setBricks(Array.from({ length: 12 }, (_, i) => ({ x: 20 + i * 63, y: 200, w: 58, type: 's' })));
        const a = (Math.random() - 0.5) * 2.2, sp = 3000 + Math.random() * 30000;
        h.setBall({ x: 60 + Math.random() * 680, y: 420, vx: Math.sin(a) * sp, vy: -Math.cos(a) * sp });
        h.set('lives', 9);
        let crossed = false;
        for (let i = 0; i < 40; i++) { h.step(1); const b = S.balls[0]; if (!b) break; if (b.y < 200 && b.x > 28 && b.x < 763) { crossed = true; out.ex = [b.x, b.y, a, sp]; break; } if (b.vy > 0) break; }
        out.shots++; if (crossed) out.through++;
      }
      // speed stays constant through many bounces
      h.setBricks([]);
      h.setBall({ x: 400, y: 300, vx: 200, vy: -300 });
      const sp0 = h.speedFor();
      for (let i = 0; i < 2000; i++) { h.step(1); const b = S.balls[0]; if (!b) break; if (b.y > 500) { b.vy = -Math.abs(b.vy); } out.maxSpeedDrift = Math.max(out.maxSpeedDrift, Math.abs(Math.hypot(b.vx, b.vy) - sp0) / sp0); }
      return out;
    });
    ok(r.through === 0, 'no tunnelling: ' + r.shots + ' shots at 3k-33k u/s through a spam row, ' + r.through + ' passed ' + JSON.stringify(r.ex || ''));
    ok(r.maxSpeedDrift < 0.15, 'ball speed drift with spin under 15%: ' + (r.maxSpeedDrift * 100).toFixed(1) + '%');
    await context.close();
  }
  // ---------- phone + dark screenshots, touch play ----------
  for (const [scheme, attr] of [['light', null], ['dark', null], ['light', 'dark']]) {
    const { context, page, errs } = await newCtx(browser, { width: 390, height: 844 }, scheme, { isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
    await page.goto(BASE + '#');
    if (attr) await page.evaluate((a) => document.documentElement.setAttribute('data-theme', a), attr);
    await page.evaluate(() => { localStorage.setItem('pz:seen:inbox', 'true'); location.hash = '#spel-inbox'; });
    await page.waitForSelector('.ar-inbox canvas');
    await page.waitForTimeout(300);
    const tag = scheme + (attr || '');
    await page.screenshot({ path: SHOT + 'inbox-p-' + tag + '-ready.png' });
    const ci = await canvasInfo(page);
    ok(Math.abs(ci.cw / ci.ch - 3 / 4) < 0.01 && ci.bw === Math.round(ci.cw * 3), 'phone canvas 3:4 at dpr 3 ' + JSON.stringify(ci));
    await page.tap('.ar-inbox canvas');
    await page.waitForTimeout(1500);
    await page.tap('.ar-inbox canvas');
    for (let i = 0; i < 30; i++) {
      await page.evaluate(() => { const h = document.querySelector('.ar-inbox')._inbox; const s = h.state; if (s.balls[0]) h.padTo(Math.max(50, Math.min(s.W - 50, s.balls[0].x))); });
      await page.waitForTimeout(80);
    }
    if (tag !== 'light') await page.evaluate(() => { const h = document.querySelector('.ar-inbox')._inbox; h.applyPowerUp('wide'); h.applyPowerUp('sticky'); h.S.pus.push({ x: 200, y: 400, kind: 'multi', vy: 50, t: 0 }, { x: 330, y: 300, kind: 'life', vy: 50, t: 0 }); });
    await page.waitForTimeout(250);
    await page.screenshot({ path: SHOT + 'inbox-p-' + tag + '-play.png' });
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    ok(sw <= 390, 'no horizontal scroll phone ' + tag);
    await page.evaluate(() => { const h = document.querySelector('.ar-inbox')._inbox; h.set('lives', 1); h.loseBall(); });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: SHOT + 'inbox-p-' + tag + '-over.png' });
    ok(errs.length === 0, 'no console errors phone ' + tag + ' ' + errs.join(' | '));
    await context.close();
  }
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 }, 'dark');
    await page.goto(BASE + '#');
    await page.evaluate(() => { localStorage.setItem('pz:seen:inbox', 'true'); location.hash = '#spel-inbox'; });
    await page.waitForSelector('.ar-inbox canvas');
    await page.screenshot({ path: SHOT + 'inbox-d-dark-ready.png' });
    await page.keyboard.press('Space');
    await page.evaluate(() => { const h = document.querySelector('.ar-inbox')._inbox; h.S.level = 7; h.levelClear(); });
    await page.waitForTimeout(2100);
    await page.keyboard.press('Space');
    await page.waitForTimeout(1200);
    await page.screenshot({ path: SHOT + 'inbox-d-dark-l8.png' });
    await page.evaluate(() => { const h = document.querySelector('.ar-inbox')._inbox; for (const b of h.S.bricks.filter((b) => b.type !== 's').slice(1)) h.S.bricks.splice(h.S.bricks.indexOf(b), 1); h.S.bricks.filter((b) => b.type !== 's')[0] && h.levelClear(); });
    await page.waitForTimeout(500);
    await page.screenshot({ path: SHOT + 'inbox-d-dark-clear.png' });
    ok(errs.length === 0, 'no console errors desktop dark ' + errs.join(' | '));
    await context.close();
  }
  await browser.close();
  done();
})().catch((e) => { console.error(e); process.exit(1); });
