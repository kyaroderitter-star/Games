// node tests/duo_zweef_qa_leaks.js — listener / RAF / observer leak check for Duo and Zweef.
// Navigates #spel-<id> <-> # many times and compares global listener counts and RAF rate.
const { chromium } = require('playwright');
let fail = 0;
const check = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } });
  await ctx.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript(() => {
    localStorage.setItem('pz:seen:duo', 'true');
    localStorage.setItem('pz:seen:zweef', 'true');
    const live = new Map();
    const key = (t, type, fn, cap) => t + '|' + type + '|' + (typeof cap === 'object' ? !!(cap && cap.capture) : !!cap);
    const wrap = (target, name) => {
      const add = target.addEventListener, rem = target.removeEventListener;
      const ids = new WeakMap(); let nid = 0;
      const id = (fn) => { if (!ids.has(fn)) ids.set(fn, ++nid); return ids.get(fn); };
      target.addEventListener = function (type, fn, cap) { if (fn) live.set(key(name, type, 0, cap) + '|' + id(fn), 1); return add.call(this, type, fn, cap); };
      target.removeEventListener = function (type, fn, cap) { if (fn) live.delete(key(name, type, 0, cap) + '|' + id(fn)); return rem.call(this, type, fn, cap); };
    };
    wrap(window, 'win'); wrap(document, 'doc');
    window.__listeners = () => live.size;
    window.__listenerList = () => [...live.keys()];
    let rafCalls = 0; const r0 = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => r0((t) => { rafCalls++; cb(t); });
    window.__raf = () => rafCalls;
    const RO = window.ResizeObserver; let roLive = 0;
    window.ResizeObserver = class extends RO { constructor(cb) { super(cb); this.__on = false; } observe(...a) { if (!this.__on) { this.__on = true; roLive++; } return super.observe(...a); } disconnect() { if (this.__on) { this.__on = false; roLive--; } return super.disconnect(); } };
    window.__ro = () => roLive;
  });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|ERR_FAILED|Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.goto('file:///home/user/pauze/index.html#');
  await p.waitForTimeout(400);
  const base = await p.evaluate(() => ({ l: __listeners(), ro: __ro(), list: __listenerList() }));
  const rafRate = async () => { const a = await p.evaluate(() => __raf()); await p.waitForTimeout(1000); return (await p.evaluate(() => __raf())) - a; };
  const idle = await rafRate();
  for (const id of ['duo', 'zweef']) {
    let one = null;
    for (let k = 0; k < 6; k++) {
      await p.evaluate((id) => (location.hash = '#spel-' + id), id);
      await p.waitForTimeout(250);
      if (id === 'zweef' && k % 2) { await p.keyboard.press('Space'); await p.waitForTimeout(200); }
      if (id === 'duo' && k % 2) { await p.click('.duo-c:not(.giv)'); }
      if (k === 0) one = await rafRate();
      await p.evaluate(() => (location.hash = '#'));
      await p.waitForTimeout(150);
    }
    await p.evaluate((id) => (location.hash = '#spel-' + id), id);
    await p.waitForTimeout(300);
    const inGame = await rafRate();
    const l = await p.evaluate(() => __listeners());
    console.log(`  ${id}: raf/s idle ${idle}, first mount ${one}, after 6 remounts ${inGame}; listeners in game ${l} (base ${base.l})`);
    check(inGame <= one * 1.3 + 5, id + ' no duplicate RAF loops after remounts');
    await p.evaluate(() => (location.hash = '#'));
    await p.waitForTimeout(300);
    const after = await p.evaluate(() => ({ l: __listeners(), ro: __ro(), list: __listenerList() }));
    if (after.l !== base.l) console.log('  extra:', after.list.filter((x) => !base.list.includes(x)));
    check(after.l === base.l, id + ' global listeners back to baseline (' + after.l + ' vs ' + base.l + ')');
    check(after.ro === base.ro, id + ' ResizeObservers disconnected (' + after.ro + ')');
    const r = await rafRate();
    check(r <= idle + 5, id + ' RAF stops after leaving (' + r + '/s)');
  }
  // our two game files only: load core + game into a blank page and diff the globals
  const fs = require('fs');
  const g2 = await b.newPage();
  await g2.setContent('<html><body></body></html>');
  const std = await g2.evaluate(() => Object.getOwnPropertyNames(window));
  for (const f of ['js/core.js', 'js/games/duo.js', 'js/games/zweef.js']) await g2.addScriptTag({ content: fs.readFileSync('/home/user/pauze/' + f, 'utf8') });
  const globals = await g2.evaluate((std) => Object.getOwnPropertyNames(window).filter((k) => !std.includes(k)), std);
  console.log('  globals after core+duo+zweef:', globals.join(', '));
  check(globals.join() === 'Pauze', 'no leaked globals from duo.js / zweef.js');
  const shellG = await p.evaluate(() => ['route', 'playDaily', 'toast'].filter((k) => typeof window[k] === 'function'));
  if (shellG.length) console.log('  NOTE shell bug: app.js leaks function declarations as globals:', shellG.join(', '));
  check(!errs.length, 'no console errors ' + errs.join(' | '));
  await b.close();
  console.log(fail ? fail + ' FAILURES' : 'ALL OK');
  process.exit(fail ? 1 : 0);
})();
