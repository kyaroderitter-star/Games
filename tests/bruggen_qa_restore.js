// QA edge case: a saved board that is already complete but not marked done (e.g. tab closed mid-animation).
const { chromium } = require('playwright');
global.window = {};
require('../js/core.js');
require('../js/games/bruggen.js');
const GN = window.Pauze.byId.bruggen;
const URL = 'file:///home/user/pauze/index.html';
(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load|net::ERR/.test(m.text())) errs.push(m.text()); });
  const seed = 'oefen:bruggen:restore1';
  const p = GN.generate(seed, 1);
  await page.goto(URL + '#');
  await page.evaluate(([seed, c]) => {
    localStorage.setItem('pz:seen:bruggen', 'true');
    localStorage.setItem('pz:practice:bruggen', JSON.stringify({ seed, diff: 1 }));
    localStorage.setItem('pz:prog:bruggen:' + seed, JSON.stringify({ elapsed: 5000, data: { c }, done: false, hints: 0, mistakes: 0 }));
  }, [seed, p.solution.join('')]);
  await page.goto(URL + '#oefen-bruggen');
  await page.waitForTimeout(1600);
  const t = await page.evaluate(() => [...document.querySelectorAll('#mTitle')].map((x) => x.textContent).join('|'));
  const board = await page.$('.pz-bruggen .bg-i');
  const okRes = /Opgelost/.test(t) && !!board && errs.length === 0;
  console.log(okRes ? 'ok   - complete restored board finishes once, no errors (' + t + ')' : 'FAIL - ' + t + ' board:' + !!board + ' errs:' + errs.join(' | '));
  await browser.close();
  process.exit(okRes ? 0 : 1);
})();
