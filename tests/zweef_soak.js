// node tests/zweef_soak.js — long autopilot run: checks the game stays playable (fair gaps) as it speeds up
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1200, height: 900 } });
  await c.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  const p = await c.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('file:///home/user/pauze/index.html');
  await p.evaluate(() => localStorage.setItem('pz:seen:zweef', 'true'));
  await p.goto('file:///home/user/pauze/index.html#spel-zweef');
  await p.waitForTimeout(400);
  const runs = [];
  for (let run = 0; run < 3; run++) {
    await p.keyboard.press('Space');
    await p.evaluate(() => {
      const H = document.querySelector('.zw-canvas').__zweef;
      clearInterval(window.__zwBot);
      window.__zwBot = setInterval(() => {
        const i = H.info(); if (i.state !== 'play') return;
        const nx = i.towers.find((w) => w.x + 58 > i.plane.x - 14) || { y: 180, gap: 120 };
        if (i.plane.y > nx.y + 8 && i.plane.vy > -60) window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      }, 4);
    });
    const t0 = Date.now();
    let last = null;
    while (Date.now() - t0 < 45000) {
      await p.waitForTimeout(500);
      last = await p.evaluate(() => document.querySelector('.zw-canvas').__zweef.info());
      if (last.state !== 'play') break;
    }
    runs.push({ score: last.score, state: last.state, secs: ((Date.now() - t0) / 1000).toFixed(0), moving: last.towers.filter((w) => w.amp).length });
    await p.evaluate(() => clearInterval(window.__zwBot));
    if (last.state === 'play') await p.evaluate(() => document.querySelector('.zw-canvas').__zweef.kill());
    await p.waitForTimeout(1300);
    await p.keyboard.press('Space');
    await p.waitForTimeout(200);
  }
  console.log(JSON.stringify(runs));
  console.log('errors', errs.length ? errs : 'none');
  await b.close();
})();
