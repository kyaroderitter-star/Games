// Playwright tests for Inbox Zero (physics, power-ups, flow, layouts, screenshots). Usage: node tests/inbox_ui.js
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html#spel-inbox';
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
const H = (page, fn, arg) => page.evaluate(([src, arg]) => { const h = document.querySelector('.ar-inbox')._inbox; return new Function('h', 'arg', src)(h, arg); }, [fn, arg]);
const st = (page) => H(page, 'const s = h.state; return { mode: s.mode, level: s.level, score: s.score, lives: s.lives, balls: s.balls, breakable: s.breakable, bricks: s.bricks, W: s.W, H: s.H, narrow: s.narrow, pad: s.pad, family: s.family };');

(async () => {
  const browser = await chromium.launch();

  // ================= desktop light =================
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 }, 'light');
    await page.goto(URL);
    await page.click('#howOk');
    await page.waitForSelector('.ar-inbox canvas');
    await page.waitForTimeout(400);
    await page.screenshot({ path: SHOT + 'inbox-ready-desktop.png' });
    const dims = await page.evaluate(() => { const r = document.querySelector('.ar-inbox canvas').getBoundingClientRect(); return { w: r.width, h: r.height }; });
    ok(Math.abs(dims.h / dims.w - 0.75) < 0.01, 'desktop canvas is 4:3 (' + dims.w + 'x' + dims.h + ')');
    // keys ignored while modal open
    await page.click('#bHow');
    await page.keyboard.press('Space');
    ok((await st(page)).mode === 'ready', 'space ignored while modal open');
    if (await page.evaluate(() => window.Pauze.isModalOpen())) await page.click('#howOk');
    await page.focus('.ar-inbox canvas');
    await page.keyboard.press('Space');
    let s = await st(page);
    ok(s.mode === 'play' && s.balls[0].stuck != null, 'space starts game, ball on paddle');
    const scrollY = await page.evaluate(() => window.scrollY);
    ok(scrollY === 0, 'space did not scroll the page');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: SHOT + 'inbox-serve-desktop.png' });
    // keyboard movement
    await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(300); await page.keyboard.up('ArrowLeft');
    const pl = (await st(page)).pad.x;
    ok(pl < s.W / 2 - 50, 'arrow left moves paddle (' + Math.round(pl) + ')');
    await page.keyboard.press('Space');
    await page.waitForTimeout(100);
    s = await st(page);
    ok(s.balls[0].stuck == null && s.balls[0].vy < 0, 'space launches the ball');
    // pause / resume
    await page.keyboard.press('p');
    ok((await st(page)).mode === 'pause', 'P pauses');
    await page.screenshot({ path: SHOT + 'inbox-pause-desktop.png' });
    await page.keyboard.press('Space');
    ok((await st(page)).mode === 'play', 'space resumes');
    await page.keyboard.press('Escape');
    ok((await st(page)).mode === 'pause', 'Escape pauses');
    await page.keyboard.press('p');
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    ok((await st(page)).mode === 'pause', 'auto-pause on blur');
    await page.keyboard.press('Space');

    // ---------- deterministic physics checks (RAF stopped, manual steps) ----------
    await H(page, 'h.stop();');
    // continuous collision: absurdly fast ball straight up into a single brick row
    let r = await H(page, `
      const s = h.state, G = s.G;
      h.setBricks([{ x: s.W/2 - 30, y: 200, w: 60, h: G.bh, type: 'n' }, { x: s.W/2 - 30 - 65, y: 200, w: 60, h: G.bh, type: 'n' }]);
      h.setBall({ x: s.W/2, y: 400, vx: 0, vy: -60000 });
      h.step(1);
      const b = h.state.balls[0];
      return { bricks: h.state.bricks, vy: b.vy, y: b.y };`);
    ok(r.bricks === 1 && r.vy > 0 && r.y > 200 + 25, 'no tunneling at 60000 u/s (250 px per step): brick hit, ball reflected (' + JSON.stringify(r) + ')');
    // corner/diagonal fast sweep through a dense wall
    r = await H(page, `
      const s = h.state, G = s.G, list = [];
      for (let i = 0; i < 12; i++) list.push({ x: 20 + i * 63, y: 150, w: 58, h: G.bh, type: 'n' });
      h.setBricks(list);
      let tunneled = 0;
      for (let k = 0; k < 300; k++) {
        h.setBricks(list.map((b) => ({ ...b })));
        const a = (Math.random() - 0.5) * 2.2;
        h.setBall({ x: 60 + Math.random() * 680, y: 420, vx: Math.sin(a) * 30000, vy: -Math.cos(a) * 30000 });
        for (let i = 0; i < 3; i++) h.step(1);
        const b = h.state.balls[0];
        if (b.y < 150 && h.state.bricks === 12) tunneled++;
      }
      return { tunneled };`);
    ok(r.tunneled === 0, '300 random fast diagonal shots: none passed a brick wall without a hit');
    // minimum vertical speed after a bounce
    r = await H(page, `
      const s = h.state;
      h.setBricks([{ x: 300, y: 100, w: 50, h: 25, type: 's' }]);
      h.setBall({ x: 400, y: 300, vx: 500, vy: -2 });
      for (let i = 0; i < 400; i++) h.step(1);
      const b = h.state.balls[0], sp = Math.hypot(b.vx, b.vy);
      return { ratio: Math.abs(b.vy) / sp, sp, expect: h.speedFor() };`);
    ok(r.ratio >= 0.299 && Math.abs(r.sp - r.expect) < 1, 'near-horizontal ball gets minimum vertical speed after a wall bounce (' + r.ratio.toFixed(3) + ')');
    // paddle reflection angles
    r = await H(page, `
      const s = h.state, G = s.G, out = [];
      h.setBricks([{ x: 10, y: 60, w: 40, h: 25, type: 's' }]);
      for (const off of [0, 0.5, -0.95]) {
        h.padTo(400);
        h.setBall({ x: 400 + off * h.state.pad.w / 2, y: G.padY - 60, vx: 0, vy: 300 });
        for (let i = 0; i < 80; i++) { h.padTo(400); h.step(1); if (h.state.balls[0].vy < 0) break; }
        const b = h.state.balls[0];
        out.push(Math.atan2(b.vx, -b.vy) * 180 / Math.PI);
      }
      return out;`);
    ok(Math.abs(r[0]) < 5 && r[1] > 20 && r[1] < 40 && r[2] < -45, 'paddle angle depends on hit position: ' + r.map((x) => x.toFixed(1)).join(', '));
    // urgent: two hits + crack; spam indestructible
    r = await H(page, `
      const s = h.state, G = s.G;
      h.set('combo', 0);
      h.setBricks([{ x: 370, y: 150, w: 60, h: G.bh, type: 'u' }, { x: 100, y: 150, w: 60, h: G.bh, type: 's' }]);
      const sc0 = h.state.score;
      h.setBall({ x: 400, y: 300, vx: 0, vy: -400 }); for (let i = 0; i < 120; i++) h.step(1);
      const after1 = h.state.bricks;
      h.setBall({ x: 400, y: 300, vx: 0, vy: -400 }); for (let i = 0; i < 120; i++) h.step(1);
      const after2 = h.state.bricks;
      h.setBall({ x: 130, y: 300, vx: 0, vy: -400 }); for (let i = 0; i < 120; i++) h.step(1);
      return { after1, after2, after3: h.state.bricks, gained: h.state.score - sc0, clearing: h.state.clearing };`);
    ok(r.after1 === 2 && r.after2 === 1 && r.after3 === 1, 'urgent needs 2 hits, spam survives: ' + JSON.stringify(r));
    ok(r.clearing, 'level clears when only spam remains');
    // level clear banner -> next level
    await H(page, 'h.render();');
    await page.screenshot({ path: SHOT + 'inbox-clear-desktop.png' });
    r = await H(page, 'const l = h.state.level; h.step(240 * 2.2); return { from: l, to: h.state.level, serve: h.state.balls[0].stuck != null };');
    ok(r.to === r.from + 1 && r.serve, 'next level starts with ball on paddle: ' + JSON.stringify(r));
    // power-ups
    r = await H(page, `
      const s0 = h.state; const w0 = s0.pad.w; const sp0 = h.speedFor(); const l0 = s0.lives;
      h.action(); h.step(30);
      h.applyPowerUp('wide'); h.step(240);
      const w1 = h.state.pad.w;
      h.applyPowerUp('slow'); const sp1 = h.speedFor();
      h.applyPowerUp('multi'); const nb = h.state.balls.length;
      h.applyPowerUp('life'); const l1 = h.state.lives;
      h.applyPowerUp('sticky');
      return { w0, w1, sp0, sp1, nb, l0, l1, sticky: h.state.stickyT };`);
    ok(r.w1 > r.w0 * 1.4, 'wide paddle power-up (' + Math.round(r.w0) + ' -> ' + Math.round(r.w1) + ')');
    ok(r.sp1 < r.sp0 * 0.7, 'slow ball power-up');
    ok(r.nb === 3, 'multi-ball adds 2 balls');
    ok(r.l1 === r.l0 + 1, 'extra life');
    // sticky catch & release
    r = await H(page, `
      const s = h.state, G = s.G;
      h.setBricks([{ x: 10, y: 60, w: 40, h: 25, type: 'n' }, { x: 60, y: 60, w: 40, h: 25, type: 'n' }]);
      h.padTo(400);
      h.setBall({ x: 410, y: G.padY - 80, vx: 0, vy: 300 });
      for (let i = 0; i < 120; i++) h.step(1);
      const stuck = h.state.balls[0].stuck;
      h.action(); h.step(2);
      return { stuck, vy: h.state.balls[0].vy };`);
    ok(r.stuck != null && r.vy < 0, 'sticky paddle catches and releases: ' + JSON.stringify(r));
    // let the timers run out
    r = await H(page, 'h.step(240 * 13); const s = h.state; return { wideT: s.wideT, slowT: s.slowT, stickyT: s.stickyT };');
    ok(r.wideT === 0 && r.slowT === 0 && r.stickyT === 0, 'power-up timers expire');
    // power-up falling & caught by paddle
    r = await H(page, `
      const s = h.S; s.pus.push({ x: s.pad.x, y: 300, kind: 'wide', vy: 0, t: 0 });
      for (let i = 0; i < 240 * 3; i++) { h.padTo(s.pad.x); h.step(1); }
      return { pus: h.state.pus, wideT: h.state.wideT };`);
    ok(r.pus === 0 && r.wideT > 0, 'falling power-up caught by paddle');

    // ---------- bot plays a real game: score, combo, levels ----------
    await H(page, 'h.run();');
    await page.keyboard.press('p'); // pause (from play)
    await H(page, 'h.stop();');
    r = await H(page, `
      h.action(); // resume
      // fresh start
      const S = h.S; S.lives = 3;
      let escaped = 0, steps = 0, lvl0 = h.state.level, maxLevel = lvl0;
      for (let i = 0; i < 240 * 240 && h.state.mode === 'play'; i++) {
        const st = h.S;
        if (st.balls.length) {
          const low = st.balls.reduce((a, b) => (b.y > a.y ? b : a));
          if (low.vy < 0 && !h._up) { h._up = true; h._aim = (Math.random() * 2 - 1) * st.pad.w * 0.4; }
          if (low.vy > 0) h._up = false;
          h.padTo(Math.max(st.pad.w / 2, Math.min(low.x - (h._aim || 0), h.state.W - st.pad.w / 2)));
          if (low.stuck != null && i % 60 === 0) h.action();
        }
        h.step(1); steps++;
        for (const b of st.balls) if (b.x < -1 || b.x > h.state.W + 1 || b.y < st.balls[0].y - 1e9 || b.y < h.state.G.top - 1) escaped++;
        maxLevel = Math.max(maxLevel, h.state.level);
      }
      return { steps, escaped, left: h.state.breakable, level: h.state.level, score: h.state.score, lives: h.state.lives, mode: h.state.mode, lvl0, maxLevel };`);
    console.log('bot run:', JSON.stringify(r));
    ok(r.escaped === 0, 'ball never leaves the play field over ' + r.steps + ' steps');
    ok(r.maxLevel >= r.lvl0 + 2, 'bot clears several generated levels (reached level ' + r.maxLevel + ')');
    await H(page, 'h.render();');
    await page.screenshot({ path: SHOT + 'inbox-bot-desktop.png' });
    // game over: lose all lives
    r = await H(page, `
      const S = h.S; S.lives = 1; h.loseBall();
      h.step(240);
      return { mode: h.state.mode, score: h.state.score };`);
    ok(r.mode === 'over', 'game over after last life');
    await H(page, 'h.run();');
    await page.waitForTimeout(800);
    await page.screenshot({ path: SHOT + 'inbox-over-desktop.png' });
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('pz:player')).arcade.inbox);
    ok(stored && stored.best === Math.floor(r.score) && stored.plays === 1, 'score recorded via ctx.finish: ' + JSON.stringify(stored));
    await page.keyboard.press('Space');
    ok((await st(page)).mode === 'play' && (await st(page)).score === 0 && (await st(page)).lives === 3, 'space restarts after game over');

    // ---------- layout generator over many levels ----------
    r = await H(page, `
      const t0 = performance.now(); let bad = 0, empty = 0; const fams = {};
      for (let k = 0; k < 3000; k++) {
        const lv = 1 + (k % 40), narrow = k % 2 === 1;
        const L = h.makeLayout(lv, narrow ? 8 : 12, narrow ? 11 : 9, Math.random, !narrow);
        fams[L.family] = (fams[L.family] || 0) + 1;
        let n = 0; for (const row of L.types) for (const t of row) if (t && t !== 's') n++;
        if (!n) empty++;
        // reachability re-check
        const R = L.rows, C = L.cols, seen = L.types.map((r) => r.map(() => false)), q = [];
        const seed = (r, c) => { if (!seen[r][c] && L.types[r][c] !== 's') { seen[r][c] = true; q.push([r, c]); } };
        for (let c = 0; c < C; c++) seed(R - 1, c);
        if (!narrow) { for (let r = 0; r < R; r++) { seed(r, 0); seed(r, C - 1); } for (let c = 0; c < C; c++) seed(0, c); }
        while (q.length) { const [r, c] = q.pop(); for (const [a, b] of [[r+1,c],[r-1,c],[r,c+1],[r,c-1]]) if (a >= 0 && b >= 0 && a < R && b < C) seed(a, b); }
        for (let r2 = 0; r2 < R; r2++) for (let c = 0; c < C; c++) if (L.types[r2][c] && L.types[r2][c] !== 's' && !seen[r2][c]) bad++;
      }
      return { ms: performance.now() - t0, bad, empty, fams };`);
    ok(r.bad === 0 && r.empty === 0, '3000 generated layouts: all bricks reachable, none empty (' + r.ms.toFixed(0) + ' ms total)');
    ok(Object.keys(r.fams).length >= 10, 'all pattern families used: ' + JSON.stringify(r.fams));
    ok(errs.length === 0, 'no console errors (desktop): ' + errs.join(' | '));
    await context.close();
  }

  // ================= phone dark, touch =================
  {
    const { context, page, errs } = await newCtx(browser, { width: 390, height: 844 }, 'dark', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await page.goto(URL);
    await page.click('#howOk');
    await page.waitForSelector('.ar-inbox canvas');
    await page.waitForTimeout(300);
    const box = await page.evaluate(() => { const r = document.querySelector('.ar-inbox canvas').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    ok(Math.abs(box.h / box.w - 4 / 3) < 0.01, 'phone canvas is 3:4 (' + box.w + 'x' + box.h + ')');
    await page.screenshot({ path: SHOT + 'inbox-ready-phone-dark.png' });
    await page.touchscreen.tap(box.x + box.w / 2, box.y + box.h / 2);
    let s = await st(page);
    ok(s.mode === 'play' && s.narrow, 'tap starts (narrow world ' + s.W + 'x' + s.H + ')');
    // relative drag via CDP touch events
    const cdp = await context.newCDPSession(page);
    const tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const x0 = box.x + box.w * 0.8, y0 = box.y + box.h * 0.5;
    const padBefore = (await st(page)).pad.x;
    await tp('touchStart', x0, y0);
    for (let i = 1; i <= 10; i++) { await tp('touchMove', x0 - i * 12, y0); await page.waitForTimeout(16); }
    await tp('touchEnd');
    await page.waitForTimeout(250);
    const padAfter = (await st(page)).pad.x;
    ok(padAfter < padBefore - 80, 'relative touch drag moves paddle left (' + Math.round(padBefore) + ' -> ' + Math.round(padAfter) + ')');
    ok((await st(page)).balls[0].stuck != null, 'a drag does not launch');
    await page.touchscreen.tap(box.x + box.w / 2, box.y + box.h * 0.3);
    await page.waitForTimeout(80);
    ok((await st(page)).balls[0].stuck == null, 'tap launches');
    await page.waitForTimeout(1200);
    await H(page, "h.applyPowerUp('multi'); h.applyPowerUp('wide'); h.S.pus.push({ x: 140, y: 380, kind: 'sticky', vy: 0, t: 0 }, { x: 330, y: 300, kind: 'life', vy: 0, t: 0 }); h.set('combo', 9);");
    await page.waitForTimeout(500);
    await page.screenshot({ path: SHOT + 'inbox-play-phone-dark.png' });
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no horizontal scroll on phone');
    ok(errs.length === 0, 'no console errors (phone): ' + errs.join(' | '));
    await context.close();
  }

  // ================= data-theme dark attr + light-forced, reduced motion =================
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 }, 'light', { reducedMotion: 'reduce' });
    await page.addInitScript(() => { try { localStorage.setItem('pz:seen:inbox', 'true'); } catch {} });
    await page.goto(URL);
    await page.waitForSelector('.ar-inbox canvas');
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.keyboard.press('Space');
    await page.waitForTimeout(1300);
    await page.keyboard.press('Space');
    await page.waitForTimeout(1500);
    await H(page, 'h.set("level", 6); h.S.bricks = []; ');
    await H(page, "h.stop(); const s = h.S; s.level = 5; h.levelClear(); h.step(240 * 2.1); h.action(); h.step(240 * 0.6); h.render();");
    await page.screenshot({ path: SHOT + 'inbox-level6-darkattr.png' });
    const s = await st(page);
    ok(s.level === 6 && s.bricks > 0, 'level 6 generated: ' + s.family + ', ' + s.bricks + ' bricks');
    await H(page, 'h.loseBall(); h.step(10); h.render();');
    ok(errs.length === 0, 'no console errors (dark attr, reduced): ' + errs.join(' | '));
    await context.close();
  }

  await browser.close();
  console.log(fails ? fails + ' FAILURES' : 'ALL OK');
  process.exit(fails ? 1 : 0);
})();
