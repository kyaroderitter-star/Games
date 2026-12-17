// node tests/zweef_qa_late.js — late-game fairness: a look-ahead autopilot (knows the physics constants and
// the tower motion) starts at score 0 / 15 / 40 and flies; reports how many gaps it passes before dying.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1200, height: 900 } });
  await c.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await c.addInitScript(() => localStorage.setItem('pz:seen:zweef', 'true'));
  const p = await c.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('file:///home/user/pauze/index.html#spel-zweef');
  await p.waitForTimeout(400);
  const runs = [];
  for (const start of [0, 15, 40, 40, 60]) {
    await p.keyboard.press('Space');
    await p.evaluate((start) => {
      const H = document.querySelector('.zw-canvas').__zweef;
      H.setScore(start); window.__death = null;
      const GRAV = 1250, FLAP = -372, VMAX = 540, DT = 1 / 120, TW = 58, FLOOR = 322;
      const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
      const hits = (x, y, i, tt, a) => {
        const c = Math.cos(a), s = Math.sin(a);
        const circ = [[12, 0, 6.5 + 1.5], [-5, 1, 9.5 + 1.5]].map(([px, py, r]) => [x + px * c - py * s, y + px * s + py * c, r]);
        for (const w of i.towers) {
          const wx = w.x - i.speed * tt;
          if (wx > x + 30 || wx + TW < x - 30) continue;
          const yy = w.amp ? w.base + Math.sin((i.t + tt) * w.w + w.ph) * w.amp : w.y;
          const top = yy - w.gap / 2, bot = yy + w.gap / 2;
          for (const [cx, cy, r] of circ) {
            const nx = cl(cx, wx, wx + TW);
            for (const [y0, y1] of [[-50, top], [bot, FLOOR]]) { const ny = cl(cy, y0, y1); if ((cx - nx) ** 2 + (cy - ny) ** 2 < r * r) return true; }
          }
        }
        return y > FLOOR - 9;
      };
      const stepA = (a, v) => a + (cl(v / 560, -0.45, 1.05) - a) * Math.min(1, DT * 12);
      // returns true if some flap schedule (decisions every 0.1 s) survives the horizon
      const survive = (y, vy, a, tt, depth, i) => {
        if (depth === 0) return true;
        for (const f of [false, true]) {
          let yy = y, v = f ? FLAP : vy, ok = true, aa = a;
          for (let k = 0; k < 12; k++) { v = Math.min(VMAX, v + GRAV * DT); yy += v * DT; if (yy < 8) { yy = 8; v = Math.max(v, 0); } aa = stepA(aa, v); if (hits(i.plane.x, yy, i, tt + (k + 1) * DT, aa)) { ok = false; break; } }
          if (ok && survive(yy, v, aa, tt + 0.1, depth - 1, i)) return true;
        }
        return false;
      };
      clearInterval(window.__zwBot);
      window.__zwBot = setInterval(() => {
        const i = H.info();
        if (i.state !== 'play') { if (i.state === 'dying' && !window.__death) window.__death = JSON.stringify({ prev: window.__prevI && { y: +window.__prevI.plane.y.toFixed(1), vy: +window.__prevI.plane.vy.toFixed(0), a: +window.__prevI.plane.a.toFixed(2), x: window.__prevI.plane.x, towers: window.__prevI.towers.filter((w) => w.x < 400).map((w) => ({ x: +w.x.toFixed(0), y: +w.y.toFixed(0), gap: +w.gap.toFixed(0), amp: +w.amp.toFixed(0) })) } }); return; }
        window.__prevI = i;
        // flap now only if not flapping cannot survive but flapping can
        let yy = i.plane.y, v = i.plane.vy, okNo = true, aa = i.plane.a;
        for (let k = 0; k < 12; k++) { v = Math.min(VMAX, v + GRAV * DT); yy += v * DT; aa = stepA(aa, v); if (hits(i.plane.x, yy, i, (k + 1) * DT, aa)) { okNo = false; break; } }
        if (okNo && survive(yy, v, aa, 0.1, 7, i)) return;
        window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      }, 5);
    }, start);
    const t0 = Date.now();
    let last = null;
    while (Date.now() - t0 < 40000) {
      await p.waitForTimeout(250);
      last = await p.evaluate(() => document.querySelector('.zw-canvas').__zweef.info());
      if (last.state !== 'play') break;
    }
    console.log('death', await p.evaluate(() => window.__death));
    runs.push({ start, passed: last.score - start, state: last.state, secs: +((Date.now() - t0) / 1000).toFixed(0), gap: Math.round(last.towers[0] && last.towers[0].gap), moving: last.towers.filter((w) => w.amp).length + '/' + last.towers.length });
    await p.evaluate(() => clearInterval(window.__zwBot));
    if (last.state === 'play') await p.evaluate(() => document.querySelector('.zw-canvas').__zweef.kill());
    await p.waitForTimeout(1300);
    await p.keyboard.press('Space');
    await p.waitForTimeout(200);
  }
  console.log(JSON.stringify(runs, null, 0));
  console.log('errors', errs.length ? errs : 'none');
  await b.close();
})();
