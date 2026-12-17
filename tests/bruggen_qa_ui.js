// Independent Playwright QA for Bruggen. Usage: node tests/bruggen_qa_ui.js
const { chromium } = require('playwright');
global.window = {};
require('../js/core.js');
require('../js/games/bruggen.js');
const GN = window.Pauze.byId.bruggen;
const { mySolve } = require('./bruggen_qa_lib.js');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html';
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL -', m); } else console.log('ok   -', m); };

// find practice seeds: a d1 puzzle that has a "numbers ok but split" assignment, and a d3 one
let splitSeed = null, splitAssign = null;
for (let i = 0; i < 400 && !splitSeed; i++) {
  const seed = 'oefen:bruggen:split' + i;
  const p = GN.generate(seed, 1);
  const s = mySolve(p, 1, true);
  if (s.length) { splitSeed = seed; splitAssign = s[0]; }
}
console.log('split seed', splitSeed);
const assignToStr = (p, m) => p.edges.map(([a, b]) => m[Math.min(a, b) + '-' + Math.max(a, b)] || 0).join('');

async function newCtx(browser, vp, scheme = 'light', extra = {}) {
  const context = await browser.newContext({ viewport: vp, colorScheme: scheme, ...extra });
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await context.addInitScript(() => {
    window.__keys0 = Object.keys(window);
    const cnt = (window.__lst = {});
    for (const T of [window, document]) {
      const name = T === window ? 'w:' : 'd:';
      const a = T.addEventListener.bind(T), r = T.removeEventListener.bind(T);
      T.addEventListener = (t, f, o) => { cnt[name + t] = (cnt[name + t] || 0) + 1; return a(t, f, o); };
      T.removeEventListener = (t, f, o) => { cnt[name + t] = (cnt[name + t] || 0) - 1; return r(t, f, o); };
    }
  });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load|net::ERR/.test(m.text())) errs.push(m.text()); });
  return { context, page, errs };
}
const centre = (page, i) => page.evaluate((i) => {
  const r = document.querySelectorAll('.pz-bruggen .bg-i')[i].querySelector('.bg-desk').getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width };
}, i);
const domState = (page) => page.evaluate(() => {
  const o = {};
  document.querySelectorAll('.pz-bruggen .bg-b').forEach((g) => (o[g.dataset.b] = g.querySelectorAll('.bg-pl').length));
  return o;
});
const strOf = (p, o) => p.edges.map((_, e) => o[e] || 0).join('');
async function dragTo(page, a, b) {
  const A = await centre(page, a), B = await centre(page, b);
  await page.mouse.move(A.x, A.y);
  await page.mouse.down();
  await page.mouse.move((A.x + B.x) / 2, (A.y + B.y) / 2, { steps: 6 });
  await page.mouse.up();
}
async function clickPair(page, a, b) {
  const A = await centre(page, a), B = await centre(page, b);
  await page.mouse.click(A.x, A.y);
  await page.mouse.click(B.x, B.y);
}
const modalOpen = (page) => page.evaluate(() => !document.getElementById('modal').hidden);
const title = (page) => page.evaluate(() => (document.getElementById('mTitle') || {}).textContent || '');

(async () => {
  const browser = await chromium.launch();

  // ================= desktop light: full play of today's daily =================
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 });
    await page.goto(URL + '#spel-bruggen');
    await page.click('#howOk');
    await page.waitForSelector('.pz-bruggen .bg-i');
    const date = await page.evaluate(() => window.Pauze.today());
    const d = await page.evaluate(() => window.Pauze.difficulty(window.Pauze.today()));
    const p = GN.generate('pauze:bruggen:' + date, d);
    const mine = mySolve(p, 2);
    ok(mine.length === 1, 'today puzzle unique by own solver (' + p.w + 'x' + p.h + ', ' + p.islands.length + ' islands, d' + d + ')');
    const sol = p.edges.map(([a, b]) => mine[0][Math.min(a, b) + '-' + Math.max(a, b)] || 0);
    await page.screenshot({ path: SHOT + 'bruggen-qa-empty-desktop.png' });

    // conflict: overload an island with value 1 (or any) by adding bridges beyond its number
    const i1 = p.islands.findIndex((q) => q[2] === 1);
    const eOver = p.edges.findIndex(([a, b]) => a === i1 || b === i1);
    const [oa, ob] = p.edges[eOver];
    await dragTo(page, oa, ob); await dragTo(page, oa, ob); // 2 bridges on a "1"
    let st = await domState(page);
    ok(st[eOver] === 2, 'drag twice gives a double bridge');
    ok(await page.evaluate((i) => document.querySelectorAll('.pz-bruggen .bg-i')[i].classList.contains('over'), i1), 'island with too many bridges turns red (.over)');
    await page.screenshot({ path: SHOT + 'bruggen-qa-over-desktop.png' });
    await dragTo(page, oa, ob);
    st = await domState(page);
    ok(!st[eOver], 'third drag removes the bridge (2 -> 0)');
    // undo returns to 2, undo again -> 1
    await page.click('#bUndo');
    ok((await domState(page))[eOver] === 2, 'undo restores the double bridge');
    await page.click('#bUndo'); await page.click('#bUndo');
    ok(!(await domState(page))[eOver], 'undo back to empty');

    // play half the solution with mixed inputs
    const order = sol.map((k, e) => e).filter((e) => sol[e] > 0);
    const half = Math.floor(order.length / 2);
    for (let n = 0; n < half; n++) {
      const e = order[n], [a, b] = p.edges[e];
      for (let k = 0; k < sol[e]; k++) {
        if (n % 3 === 0) await dragTo(page, a, b);
        else if (n % 3 === 1) await clickPair(page, a, b);
        else {
          // keyboard: focus island a by clicking (select toggles), then Escape, then Shift+arrow
          const A = await centre(page, a);
          await page.mouse.click(A.x, A.y);
          await page.keyboard.press('Escape');
          const dir = p.islands[b][0] > p.islands[a][0] ? 'ArrowRight' : p.islands[b][0] < p.islands[a][0] ? 'ArrowLeft' : p.islands[b][1] > p.islands[a][1] ? 'ArrowDown' : 'ArrowUp';
          await page.keyboard.press('Shift+' + dir);
        }
      }
    }
    st = await domState(page);
    const exp = order.slice(0, half);
    ok(exp.every((e) => st[e] === sol[e]) && Object.keys(st).length === half, 'half of the solution placed with drag / click-click / Shift+arrow (' + half + ' edges)');
    await page.screenshot({ path: SHOT + 'bruggen-qa-mid-desktop.png' });
    const before = strOf(p, st);
    await page.waitForTimeout(400); // save debounce
    await page.reload();
    await page.waitForSelector('.pz-bruggen .bg-i');
    ok(!(await modalOpen(page)), 'no how-to dialog on second visit');
    ok(strOf(p, await domState(page)) === before, 'mid-game progress restored after reload');

    // reset
    await page.click('#bReset');
    await page.click('#yes');
    ok(Object.keys(await domState(page)).length === 0, 'reset clears the board');
    await page.click('#bUndo');
    ok(strOf(p, await domState(page)) === before, 'undo after reset brings the board back');

    // hint: places one correct bridge
    const h0 = await domState(page);
    await page.click('#bHint');
    const h1 = await domState(page);
    const changed = p.edges.map((_, e) => e).filter((e) => (h0[e] || 0) !== (h1[e] || 0));
    ok(changed.length === 1 && (h1[changed[0]] || 0) <= sol[changed[0]], 'hint changes exactly one bridge toward the solution');
    // hint removes a wrong bridge
    const wrongE = p.edges.findIndex((_, e) => sol[e] === 0 && !(h1[e]) && p.islands[p.edges[e][0]][2] > 0 && !hasCrossBlock(p, h1, e));
    function hasCrossBlock() { return false; }
    if (wrongE >= 0) {
      await dragTo(page, p.edges[wrongE][0], p.edges[wrongE][1]);
      const w1 = await domState(page);
      if (w1[wrongE]) {
        await page.click('#bHint');
        ok(!(await domState(page))[wrongE], 'hint removes a wrong bridge first');
      } else console.log('     (wrong bridge was refused by a crossing; skipped)');
    }
    // finish via keyboard-free clicks for the rest
    let cur = await domState(page);
    for (let e = 0; e < p.edges.length; e++) {
      let guard = 0;
      while ((cur[e] || 0) !== sol[e] && guard++ < 3) {
        await clickPair(page, p.edges[e][0], p.edges[e][1]);
        cur = await domState(page);
      }
    }
    // after the last move the shell shows the result ~0.9s later
    await page.waitForTimeout(250);
    await page.screenshot({ path: SHOT + 'bruggen-qa-anim-desktop.png' });
    await page.waitForSelector('#modal:not([hidden])', { timeout: 3000 }).catch(() => {});
    ok(/Opgelost/.test(await title(page)), 'result dialog "Opgelost!" appears');
    await page.screenshot({ path: SHOT + 'bruggen-qa-result-desktop.png' });
    await page.click('#mClose');
    await page.waitForTimeout(1500);
    ok(!(await modalOpen(page)), 'result dialog shown only once');
    const doneState = strOf(p, await domState(page));
    ok(doneState === sol.join(''), 'board equals the unique solution');
    // read-only
    await clickPair(page, p.edges[0][0], p.edges[0][1]);
    await dragTo(page, p.edges[1][0], p.edges[1][1]);
    ok(strOf(p, await domState(page)) === doneState, 'solved board is read-only');
    await page.screenshot({ path: SHOT + 'bruggen-qa-solved-desktop.png' });
    await page.reload();
    await page.waitForSelector('.pz-bruggen .bg-i');
    await page.waitForTimeout(1300);
    ok(!(await modalOpen(page)), 'no celebration on revisit');
    ok(await page.evaluate(() => document.querySelector('.pz-bruggen').classList.contains('solved')), 'revisit shows solved board');
    await clickPair(page, p.edges[0][0], p.edges[0][1]);
    ok(strOf(p, await domState(page)) === doneState, 'revisited board read-only');

    // navigation leaks
    const l0 = await page.evaluate(() => JSON.stringify(window.__lst));
    for (let k = 0; k < 4; k++) {
      await page.evaluate(() => (location.hash = '#'));
      await page.waitForTimeout(80);
      await page.evaluate(() => (location.hash = '#spel-bruggen'));
      await page.waitForTimeout(80);
    }
    const l1 = await page.evaluate(() => JSON.stringify(window.__lst));
    ok(l0 === l1, 'no global listener growth after 4 navigation round-trips ' + l1);
    ok((await page.$$('style[data-game="bruggen"]')).length === 1, 'CSS injected once');
    const leaked = await page.evaluate(() => Object.keys(window).filter((k) => !window.__keys0.includes(k)));
    console.log('     new window keys:', leaked.join(','));
    ok(!leaked.some((k) => /brug|bg|island/i.test(k)), 'no bruggen globals leaked');
    ok(errs.length === 0, 'no console errors (desktop) ' + errs.join(' | '));
    await context.close();
  }

  // ================= split-network note =================
  if (splitSeed) {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 });
    const p = GN.generate(splitSeed, 1);
    await page.goto(URL + '#');
    await page.evaluate(([seed, c]) => {
      localStorage.setItem('pz:practice:bruggen', JSON.stringify({ seed, diff: 1 }));
      localStorage.setItem('pz:prog:bruggen:' + seed, JSON.stringify({ elapsed: 5000, data: { c }, done: false, hints: 0, mistakes: 0 }));
    }, [splitSeed, assignToStr(p, splitAssign)]);
    await page.goto(URL + '#oefen-bruggen');
    const how = await page.$('#howOk'); if (how) await how.click();
    await page.waitForSelector('.pz-bruggen .bg-i');
    const vis = await page.evaluate(() => !document.querySelector('.pz-bruggen .bg-note').hidden);
    ok(vis, 'split network note visible when all numbers ok but network split');
    ok(!(await page.evaluate(() => document.querySelector('.pz-bruggen').classList.contains('solved'))), 'split network is NOT accepted as solved');
    await page.screenshot({ path: SHOT + 'bruggen-qa-split-desktop.png' });
    ok(errs.length === 0, 'no console errors (split) ' + errs.join(' | '));
    await context.close();
  }

  // ================= phone, dark, hard practice, touch =================
  for (const scheme of ['dark', 'light']) {
    const { context, page, errs } = await newCtx(browser, { width: 390, height: 844 }, scheme, { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const seed = 'oefen:bruggen:qa-phone-' + scheme;
    await page.goto(URL + '#');
    await page.evaluate((seed) => localStorage.setItem('pz:practice:bruggen', JSON.stringify({ seed, diff: 3 })), seed);
    await page.goto(URL + '#oefen-bruggen');
    const how = await page.$('#howOk'); if (how) await how.tap();
    await page.waitForSelector('.pz-bruggen .bg-i');
    const p = GN.generate(seed, 3);
    const m = mySolve(p, 2)[0];
    const sol = p.edges.map(([a, b]) => m[Math.min(a, b) + '-' + Math.max(a, b)] || 0);
    await page.screenshot({ path: SHOT + 'bruggen-qa-phone-' + scheme + '-empty.png', fullPage: false });
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    ok(sw <= 390, 'no horizontal scroll at 390px (' + sw + ')');
    const sz = await centre(page, 0);
    console.log('     island diameter on phone: ' + sz.w.toFixed(1) + 'px (' + p.w + 'x' + p.h + ')');
    // tap-tap solve the first 60%
    const es = sol.map((k, e) => e).filter((e) => sol[e]);
    for (const e of es.slice(0, Math.ceil(es.length * 0.6))) for (let k = 0; k < sol[e]; k++) {
      const A = await centre(page, p.edges[e][0]), B = await centre(page, p.edges[e][1]);
      await page.touchscreen.tap(A.x, A.y); await page.touchscreen.tap(B.x, B.y);
    }
    const st = await domState(page);
    ok(es.slice(0, Math.ceil(es.length * 0.6)).every((e) => st[e] === sol[e]), 'phone tap-tap places bridges correctly (' + scheme + ')');
    await page.evaluate(() => document.querySelector('.pz-bruggen').scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: SHOT + 'bruggen-qa-phone-' + scheme + '-mid.png' });
    // finish
    let cur = st;
    for (let e = 0; e < p.edges.length; e++) {
      let guard = 0;
      while ((cur[e] || 0) !== sol[e] && guard++ < 3) {
        const A = await centre(page, p.edges[e][0]), B = await centre(page, p.edges[e][1]);
        await page.touchscreen.tap(A.x, A.y); await page.touchscreen.tap(B.x, B.y);
        cur = await domState(page);
      }
    }
    await page.waitForSelector('#modal:not([hidden])', { timeout: 3000 }).catch(() => {});
    ok(/Opgelost/.test(await title(page)), 'phone: result dialog after solving hard practice (' + scheme + ')');
    await page.click('#mClose');
    await page.evaluate(() => document.querySelector('.pz-bruggen').scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: SHOT + 'bruggen-qa-phone-' + scheme + '-solved.png' });
    ok(errs.length === 0, 'no console errors (phone ' + scheme + ') ' + errs.join(' | '));
    await context.close();
  }

  // ================= dark via data-theme attribute, desktop =================
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 }, 'light');
    await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.documentElement.setAttribute('data-theme', 'dark')));
    await page.goto(URL + '#');
    await page.evaluate(() => localStorage.setItem('pz:practice:bruggen', JSON.stringify({ seed: 'oefen:bruggen:qa-attr', diff: 3 })));
    await page.goto(URL + '#oefen-bruggen');
    const how = await page.$('#howOk'); if (how) await how.click();
    await page.waitForSelector('.pz-bruggen .bg-i');
    const p = GN.generate('oefen:bruggen:qa-attr', 3);
    // a few bridges for the look
    const m = mySolve(p, 2)[0];
    let n = 0;
    for (const [a, b] of p.edges) { const k = m[Math.min(a, b) + '-' + Math.max(a, b)] || 0; for (let j = 0; j < k && n < 14; j++, n++) await clickPair(page, a, b); }
    await page.keyboard.press('ArrowRight');
    await page.screenshot({ path: SHOT + 'bruggen-qa-desktop-dark-attr.png' });
    ok(errs.length === 0, 'no console errors (attr dark) ' + errs.join(' | '));
    await context.close();
  }

  await browser.close();
  console.log(fails ? '\n' + fails + ' FAILURE(S)' : '\nALL OK');
  process.exit(fails ? 1 : 0);
})();
