// Reduced-motion smoke test for Pad and Kabel (no errors, solve + game over still work).
const { chromium } = require('playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1200, height: 900 }, reducedMotion: 'reduce' });
  await c.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  const p = await c.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.goto('file:///home/user/pauze/index.html#spel-pad');
  await p.click('#howOk');
  await p.waitForSelector('.pd-board');
  const sol = await p.evaluate(() => { const P = window.Pauze; return P.byId.pad.generate('pauze:pad:' + P.today(), (() => { const t = P.today(), d = P.difficulty(t); return d === 3 && P.parseDate(t).getDay() === 0 ? 4 : d; })()); });
  await p.focus('.pd-board');
  const n = sol.n, key = (a, b) => (b === a - n ? 'ArrowUp' : b === a + n ? 'ArrowDown' : b === a + 1 ? 'ArrowRight' : 'ArrowLeft');
  for (let i = 1; i < sol.path.length; i++) await p.keyboard.press(key(sol.path[i - 1], sol.path[i]));
  await p.waitForSelector('#mTitle');
  console.log('pad solved (reduced):', await p.textContent('#mTitle'));
  await p.goto('file:///home/user/pauze/index.html#spel-kabel');
  await p.waitForSelector('.kb-wrap canvas');
  if (await p.$('#howOk')) await p.click('#howOk');
  await p.keyboard.press('Space');
  let st = '';
  for (let i = 0; i < 40; i++) { st = await p.evaluate(() => document.querySelector('.kb-wrap')._kabel.state); if (st === 'over') break; await sleep(100); }
  console.log('kabel state (reduced):', st);
  console.log(errs.length ? 'ERRORS ' + errs.join(' | ') : 'no errors');
  process.exitCode = errs.length || st !== 'over' ? 1 : 0;
  await b.close();
})();
