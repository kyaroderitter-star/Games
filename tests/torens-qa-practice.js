// QA: practice mode (#oefen-torens) at hard difficulty on a 330px phone, dark theme.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 330, height: 720 }, colorScheme: 'dark', deviceScaleFactor: 2, hasTouch: true });
  await ctx.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('file:///home/user/pauze/index.html#oefen-torens');
  await p.click('#howOk');
  await p.click('[data-d="3"]');
  await p.waitForSelector('.tr-c');
  const n = await p.evaluate(() => Math.sqrt(document.querySelectorAll('.tr-c').length));
  const g = await p.evaluate(() => ({ cell: document.querySelector('.tr-c').getBoundingClientRect().width, hs: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
  await p.evaluate(() => document.getElementById('stage').scrollIntoView({ block: 'center' }));
  await p.screenshot({ path: '/tmp/claude-0/s/074761889260/scratchpad/qa-torens-practice-330-dark.png' });
  console.log(JSON.stringify({ n, ...g, errs }));
  await b.close();
})();
