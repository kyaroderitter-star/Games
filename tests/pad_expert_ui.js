// Playwright check for Pad at laptop size (1366x800): Expert in practice, drawing feel (fast drags that
// skip cells, corner cutting, drag-back, tap-truncate, tap in line), solve by real mouse drags, result
// dialog, the daily via #spel-pad, zero console errors, one Expert screenshot.
// Usage: node tests/pad_expert_ui.js
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html';
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL -', m); } else console.log('ok -', m); };

async function open(browser) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 800 } });
  // js/config.js points at the live backend: never load it
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|net::ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  return { context, page, errs };
}
const count = (page) => page.$eval('.pd-count', (e) => +e.textContent);
async function geo(page, n) {
  const b = await page.$eval('.pd-board', (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width }; });
  const s = b.w / n;
  return (c, dx = 0, dy = 0) => ({ x: b.x + (c % n + 0.5 + dx) * s, y: b.y + (Math.floor(c / n) + 0.5 + dy) * s });
}
// split a route into straight runs: indices where the direction changes
function corners(path) {
  const out = [0];
  for (let i = 1; i < path.length - 1; i++) if (path[i] - path[i - 1] !== path[i + 1] - path[i]) out.push(i);
  out.push(path.length - 1);
  return out;
}
// drag along the route from index a to b, ONE pointer event per straight run (skips cells)
async function fastDrag(page, at, path, a, b) {
  let p = at(path[a]);
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  for (const i of corners(path)) if (i > a && i <= b) { p = at(path[i]); await page.mouse.move(p.x, p.y, { steps: 1 }); }
  if (!corners(path).includes(b)) { p = at(path[b]); await page.mouse.move(p.x, p.y, { steps: 1 }); }
  await page.mouse.up();
}

(async () => {
  const browser = await chromium.launch();

  /* ---------- practice, Expert ---------- */
  {
    const { context, page, errs } = await open(browser);
    await page.goto(URL + '#oefen-pad');
    if (await page.$('#howOk')) await page.click('#howOk');
    await page.waitForSelector('.pd-board');
    await page.click('.diffs [data-d="4"]');
    await page.waitForSelector('.pd-board');
    const pz = await page.evaluate(() => { const pr = JSON.parse(localStorage.getItem('pz:practice:pad')); return Object.assign(window.Pauze.byId.pad.generate(pr.seed, pr.diff), { diff: pr.diff }); });
    const { n, path } = pz, N = n * n;
    ok(pz.diff === 4 && (n === 9 || n === 10), 'Expert practice puzzle: ' + n + 'x' + n + ', ' + pz.k + ' numbers, ' + pz.walls.length + ' walls');
    ok(/Expert/.test(await page.textContent('body')), 'Expert label shown');
    const at = await geo(page, n);

    // fast drag over the first part: one pointer event per straight run -> skipped cells are filled in
    const cs = corners(path);
    const mid = cs[Math.min(cs.length - 2, 8)];
    await fastDrag(page, at, path, 0, mid);
    ok((await count(page)) === mid + 1, 'fast drag (1 event per straight run) fills skipped cells: ' + (await count(page)) + '/' + (mid + 1));
    const state = await page.evaluate(() => [...document.querySelectorAll('.pd-c.on')].length);
    ok(state === mid + 1, 'cells marked on the path');
    await page.screenshot({ path: SHOT + 'pad-expert.png' });

    // drag back from the end over 3 cells retracts
    let p = at(path[mid]);
    await page.mouse.move(p.x, p.y); await page.mouse.down();
    p = at(path[mid - 3]);
    // a single move back along a straight run or a few separate ones; walk via the route for corners
    for (let i = mid - 1; i >= mid - 3; i--) { p = at(path[i]); await page.mouse.move(p.x, p.y, { steps: 2 }); }
    await page.mouse.up();
    ok((await count(page)) === mid - 2, 'drag back retracts (' + (await count(page)) + ')');
    await page.click('#bUndo');
    ok((await count(page)) === mid + 1, 'undo restores the gesture');

    // tap on an earlier cell of the path truncates there
    p = at(path[2]); await page.mouse.click(p.x, p.y);
    ok((await count(page)) === 3, 'tap on the path truncates');
    await page.click('#bUndo');
    ok((await count(page)) === mid + 1, 'undo after truncate');

    // corner cut: from the end, move diagonally into the cell two steps ahead when the route turns there
    const L0 = mid + 1;
    let turn = -1;
    for (let i = L0; i < N - 2; i++) {
      const a = path[i - 1], b = path[i], c = path[i + 1];
      if (b - a !== c - b && Math.abs((a % n) - (c % n)) === 1 && Math.abs(Math.floor(a / n) - Math.floor(c / n)) === 1) { turn = i; break; }
      if (i > L0 + 30) break;
    }
    if (turn > 0) {
      await fastDrag(page, at, path, L0 - 1, turn - 1);
      p = at(path[turn - 1]);
      await page.mouse.move(p.x, p.y); await page.mouse.down();
      p = at(path[turn + 1]);
      await page.mouse.move(p.x, p.y, { steps: 1 }); // straight diagonal jump across the corner
      await page.mouse.up();
      const len = await count(page);
      await page.waitForTimeout(400); // the hub debounces saves
      const route = await page.evaluate(() => JSON.parse(localStorage.getItem('pz:prog:pad:' + JSON.parse(localStorage.getItem('pz:practice:pad')).seed)).data.p);
      ok(len === turn + 2 && route[turn] === path[turn], 'diagonal move across a corner takes the legal in-between cell (' + len + ')');
    }

    // finish with fast drags + check result dialog
    const L = await count(page);
    await fastDrag(page, at, path, L - 1, N - 1);
    await page.waitForSelector('#mTitle', { timeout: 5000 });
    ok(/Opgelost/.test(await page.textContent('#mTitle')), 'Expert solved by mouse drags -> result dialog: ' + (await page.textContent('#mTitle')));
    ok(errs.length === 0, 'no console errors (practice) ' + errs.join(' | '));
    await context.close();
  }

  /* ---------- daily via #spel-pad ---------- */
  {
    const { context, page, errs } = await open(browser);
    await page.goto(URL + '#spel-pad');
    await page.waitForSelector('#howOk');
    await page.click('#howOk');
    await page.waitForSelector('.pd-board');
    const pz = await page.evaluate(() => { const P = window.Pauze, t = P.today(), d0 = P.difficulty(t); return P.byId.pad.generate('pauze:pad:' + t, d0 === 3 && P.parseDate(t).getDay() === 0 ? 4 : d0); });
    const { n, path } = pz;
    const at = await geo(page, n);
    // tap in line with the end: fills the straight stretch
    const cs = corners(path);
    if (cs[1] >= 2) {
      const p = at(path[cs[1]]); await page.mouse.click(p.x, p.y);
      ok((await count(page)) === cs[1] + 1, 'tap in line with the end fills the stretch (' + cs[1] + ' cells)');
    }
    const L = await count(page);
    await fastDrag(page, at, path, L - 1, path.length - 1);
    await page.waitForSelector('#mTitle', { timeout: 5000 });
    ok(/Opgelost/.test(await page.textContent('#mTitle')), 'daily (' + n + 'x' + n + ') solved by drags -> result dialog');
    ok(errs.length === 0, 'no console errors (daily) ' + errs.join(' | '));
    await context.close();
  }
  await browser.close();
  console.log(fails ? fails + ' FAILURES' : 'ALL OK');
  process.exitCode = fails ? 1 : 0;
})();
