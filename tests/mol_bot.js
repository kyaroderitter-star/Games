// Pacing check for Vergadermol: a bot with a given reaction time plays full games via the step hook.
// Usage: node tests/mol_bot.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [w, label] of [[1200, 'desktop 4x3'], [390, 'phone 3x3']]) {
    const context = await b.newContext({ viewport: { width: w, height: 900 } });
    await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
    await context.addInitScript(() => localStorage.setItem('pz:seen:mol', 'true'));
    const page = await context.newPage();
    await page.goto('file:///home/user/pauze/index.html#spel-mol');
    await page.waitForSelector('.pz-mol canvas');
    for (const [react, TAP] of [[0.4, 0.3], [0.5, 0.4], [0.6, 0.55]]) {
      const res = await page.evaluate(([react, TAP]) => {
        const m = document.querySelector('.pz-mol')._mol;
        const out = [];
        for (let g = 0; g < 6; g++) {
          if (m.state === 'over') m.step(1);
          if (m.state !== 'play') window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space' }));
          let T = 0, busyUntil = 0;
          const seen = new Map();
          while (m.state === 'play' && T < 600) {
            m.step(1 / 60); T += 1 / 60;
            if (T < busyUntil) continue;
            // target the most urgent dozer whose reaction time has passed (one tap per 0.18 s)
            let best = -1, bestD = -1;
            m.tiles.forEach((t, i) => {
              const o = t.occ;
              if (!o || o.type !== 'doze' || (o.st !== 'up' && o.st !== 'rise')) return;
              if (!seen.has(o)) seen.set(o, T);
              if (T - seen.get(o) < react) return;
              const d = o.t / o.doze;
              if (d > bestD) { bestD = d; best = i; }
            });
            if (best >= 0) { m.hit(best); busyUntil = T + TAP; }
          }
          out.push([Math.round(T), m.score]);
        }
        return out;
      }, [react, TAP]);
      console.log(label, 'reaction', react + 's', 'tap every', TAP + 's', '→ [seconds, score]:', JSON.stringify(res));
    }
    await context.close();
  }
  await b.close();
})();
