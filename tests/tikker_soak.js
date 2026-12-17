// Difficulty soak test for Tikker: simulated typists at several speeds. Usage: node tests/tikker_soak.js
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  for (const touch of [false, true]) {
    const context = await browser.newContext({ viewport: touch ? { width: 390, height: 844 } : { width: 1200, height: 900 }, hasTouch: touch, isMobile: touch });
    await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
    await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    const page = await context.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto('file:///home/user/pauze/index.html#spel-tikker');
    await page.click('#howOk');
    for (const wpm of [25, 40, 60, 90]) {
      const r = await page.evaluate((wpm) => {
        const t = document.querySelector('.pz-tikker')._tk;
        // start a fresh game
        if (t.state !== 'play') { window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' })); }
        const cps = (wpm * 5) / 60;
        let budget = 0, react = 0, maxWords = 0, steps = 0;
        while (t.state === 'play' && steps < 120 * 900) {
          t.step(1); steps++;
          maxWords = Math.max(maxWords, t.words.length);
          budget += cps / 120;
          if (react > 0) { react -= 1 / 120; continue; }
          while (budget >= 1) {
            budget -= 1;
            let w = t.lock;
            if (!w) {
              const vis = t.words.filter((x) => x.y > 0);
              if (!vis.length) break;
              w = vis.reduce((a, b) => (b.y > a.y ? b : a));
              react = 0.25; // time to read a new word
            }
            t.typeChar(w.text[w.typed]);
            if (!t.lock) break;
          }
        }
        return { secs: Math.round(t.t), score: Math.round(t.score), maxWords, state: t.state };
      }, wpm);
      console.log((touch ? 'phone ' : 'desktop ') + wpm + ' wpm -> survived ' + r.secs + ' s, score ' + r.score + ', max words on screen ' + r.maxWords + ' (' + r.state + ')');
      await page.waitForTimeout(1000);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(100);
    }
    console.log(errs.length ? 'ERRORS ' + errs.join(' | ') : 'no errors');
    await context.close();
  }
  await browser.close();
})();
