// Extra Woordjacht screenshots (phone top-of-page, light). Usage: node tests/woord_shots.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await ctx.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('file:///home/user/pauze/index.html#spel-woord');
  await p.click('#howOk');
  await p.waitForSelector('.pz-woord');
  const ans = await p.evaluate(() => { const P = window.Pauze; return P.byId.woord.generate('pauze:woord:' + P.today(), P.difficulty(P.today())).answer; });
  const { answers } = await p.evaluate(() => window.Pauze.byId.woord._lists);
  const sc = (g) => p.evaluate(([g, a]) => window.Pauze.byId.woord.score(g, a), [g, ans]);
  let n = 0;
  for (const w of answers) { if (w === ans) continue; const s = await sc(w); if (s.includes(1) || s.includes(2)) { await p.keyboard.type(w); await p.keyboard.press('Enter'); await p.waitForTimeout(1700); if (++n === 3) break; } }
  await p.keyboard.type(ans.slice(0, 2));
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.screenshot({ path: '/tmp/claude-0/s/074761889260/scratchpad/woord-phone-top-light.png' });
  const r = await p.evaluate(() => { const k = document.querySelector('.wj-kb').getBoundingClientRect(); return { kbBottom: k.bottom, vh: innerHeight }; });
  console.log(JSON.stringify(r), 'errors', errs);
  await b.close();
})();
