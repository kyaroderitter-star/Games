// Adversarial browser QA for Woordjacht. Usage: node tests/woord_qa_ui.js
const fs = require('fs');
const { chromium, SHOT, BASE, newCtx, ok, done } = require('./qa_common');

const ans = (page) => page.evaluate(() => { const P = window.Pauze; return P.byId.woord.generate('pauze:woord:' + P.today(), P.difficulty(P.today())).answer; });
const rows = (page) => page.evaluate(() => [...document.querySelectorAll('.wj-row')].map((r) => [...r.children].map((t) => t.textContent + ((t.className.match(/\bs(\d)\b/) || [])[1] || '')).join('')));
const wrongWords = (page, a, n) => page.evaluate(([a, n]) => window.Pauze.byId.woord._lists.answers.filter((w) => w !== a && !w.includes(a[0])).slice(0, n), [a, n]);
async function guess(page, w, wait = 1800) { await page.keyboard.type(w, { delay: 15 }); await page.keyboard.press('Enter'); await page.waitForTimeout(wait); }
const spyFinish = (page) => page.evaluate(() => {
  const g = window.Pauze.byId.woord; if (g.__spied) return; g.__spied = true;
  const m = g.mount; window.__fin = [];
  g.mount = (el, ctx) => { const f = ctx.finish; ctx.finish = (r) => { window.__fin.push(JSON.parse(JSON.stringify(r || null))); return f.call(ctx, r); }; return m.call(g, el, ctx); };
});

(async () => {
  const browser = await chromium.launch();
  // ---- globals leak: only Pauze.register may be touched ----
  {
    const page = await browser.newPage();
    await page.goto('about:blank');
    await page.addScriptTag({ content: fs.readFileSync('/home/user/pauze/js/core.js', 'utf8') });
    const before = await page.evaluate(() => Object.getOwnPropertyNames(window));
    await page.addScriptTag({ content: fs.readFileSync('/home/user/pauze/js/games/woord.js', 'utf8') });
    const after = await page.evaluate(() => Object.getOwnPropertyNames(window));
    ok(after.length === before.length, 'no new globals from woord.js (' + after.filter((x) => !before.includes(x)).join(',') + ')');
    const reg = await page.evaluate(() => { const g = window.Pauze.byId.woord; return { f: ['id', 'name', 'kind', 'tagline', 'color', 'icon', 'par', 'howTo'].filter((k) => g[k] == null), tl: g.tagline.length, par: g.par, m: typeof g.mount, gen: typeof g.generate, sv: typeof g.solve, icon: /width=|height=/.test(g.icon.split('>')[0]) }; });
    ok(!reg.f.length && reg.tl <= 60 && reg.par.length === 3 && reg.m === 'function' && reg.gen === 'function' && reg.sv === 'function' && !reg.icon, 'register fields complete ' + JSON.stringify(reg));
    await page.close();
  }

  // ---- desktop light: leaks over navigation, play to solve, reload ----
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 }, 'light');
    await page.goto(BASE + '#');
    await page.waitForSelector('.card');
    const base = await page.evaluate(() => window.__listeners());
    for (let i = 0; i < 5; i++) {
      await page.evaluate(() => (location.hash = '#spel-woord'));
      await page.waitForSelector('.pz-woord');
      if (i === 0) { await page.waitForSelector('#howOk'); await page.click('#howOk'); }
      await page.keyboard.type('ab');
      await page.evaluate(() => (location.hash = '#'));
      await page.waitForSelector('.card');
    }
    const after = await page.evaluate(() => window.__listeners());
    ok(JSON.stringify(base) === JSON.stringify(after), 'no window/document listener leak after 5 visits ' + JSON.stringify(after));
    await page.evaluate(() => localStorage.removeItem(Object.keys(localStorage).find((k) => k.startsWith('pz:prog:woord')) || 'x'));
    await spyFinish(page);
    await page.evaluate(() => (location.hash = '#spel-woord'));
    await page.waitForSelector('.pz-woord');
    const a = await ans(page);
    // single listener check while mounted
    const kd = await page.evaluate(() => window.__listeners().keydown);
    ok(kd === base.keydown + 1, 'exactly one extra keydown listener while mounted (' + kd + ' vs base ' + base.keydown + ')');
    // Enter with a toolbar button focused must submit the guess, not click the button
    await page.focus('#bHow');
    const w = await wrongWords(page, a, 3);
    await page.keyboard.type(w[0]);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1900);
    ok(!(await page.isVisible('#howOk')) && (await rows(page))[0].length > 5, 'Enter on focused toolbar button submits guess: ' + (await rows(page))[0]);
    await page.screenshot({ path: SHOT + 'woord-d-1guess.png' });
    // mid game: reload restores
    await page.keyboard.type('xy');
    await page.waitForTimeout(300);
    await page.reload();
    await page.waitForSelector('.pz-woord');
    await spyFinish(page);
    await page.evaluate(() => { location.hash = '#'; });
    await page.waitForSelector('.card');
    await page.evaluate(() => { location.hash = '#spel-woord'; });
    await page.waitForSelector('.pz-woord');
    const r1 = await rows(page);
    ok(r1[0].replace(/\d/g, '') === w[0] && r1[1] === 'xy', 'mid-game restore after reload: ' + r1.slice(0, 2).join('|'));
    // reset clears the typed row only
    await page.click('#bReset');
    await page.click('#yes');
    await page.waitForTimeout(200);
    const r2 = await rows(page);
    ok(r2[0].replace(/\d/g, '') === w[0] && r2[1] === '', 'reset clears typed letters, keeps guesses');
    // hint
    await page.click('#bHint');
    await page.waitForTimeout(200);
    const h1 = await page.evaluate(() => document.querySelectorAll('.wj-hint i.on').length);
    await page.click('#bHint');
    await page.click('#bHint');
    await page.waitForTimeout(200);
    const h2 = await page.evaluate(() => document.querySelectorAll('.wj-hint i.on').length);
    const toast = await page.evaluate(() => document.getElementById('toast').textContent);
    ok(h1 === 1 && h2 === 2 && /Geen hint/.test(toast), 'hints: 1 then 2, third refused (' + toast + ')');
    // on-screen keyboard clicks for the solve
    for (const ch of a) await page.click('.wj-k[data-k="' + ch + '"]');
    await page.screenshot({ path: SHOT + 'woord-d-typed.png' });
    await page.click('.wj-k[data-k="enter"]');
    await page.waitForSelector('#mTitle', { timeout: 6000 });
    await page.waitForTimeout(300);
    const title = await page.textContent('#mTitle');
    const share = await page.textContent('#shareTxt');
    ok(/Opgelost/.test(title), 'result dialog: ' + title);
    ok(/🟧🟧🟧🟧🟧/.test(share) && !share.toLowerCase().includes(a), 'share has grid and no answer:\n' + share);
    const fin = await page.evaluate(() => window.__fin);
    ok(fin.length === 1 && !fin[0].failed && typeof fin[0].share === 'string', 'finish called exactly once: ' + JSON.stringify(fin));
    await page.screenshot({ path: SHOT + 'woord-d-result.png' });
    await page.click('#mClose');
    await page.screenshot({ path: SHOT + 'woord-d-solved.png' });
    // reload: read-only, no celebration, finish not called again
    await page.reload();
    await spyFinish(page);
    await page.evaluate(() => { location.hash = '#'; });
    await page.waitForSelector('.card');
    await page.evaluate(() => { location.hash = '#spel-woord'; });
    await page.waitForSelector('.pz-woord');
    await page.waitForTimeout(1200);
    const before = await rows(page);
    await page.keyboard.type('abcde');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    ok(JSON.stringify(before) === JSON.stringify(await rows(page)), 'read-only after reload');
    ok(!(await page.isVisible('#mTitle')) && (await page.evaluate(() => window.__fin.length)) === 0, 'no result dialog / finish on reload');
    ok(await page.evaluate(() => document.querySelector('.wj-ans') && document.querySelector('.wj-ans').textContent), 'answer shown in done state');
    ok(errs.length === 0, 'no console errors desktop ' + errs.join(' | '));
    await context.close();
  }

  // ---- phone dark: lose the game, layout fit ----
  for (const [scheme, attr] of [['light', null], ['dark', null], ['light', 'dark']]) {
    const { context, page, errs } = await newCtx(browser, { width: 390, height: 844 }, scheme, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await page.goto(BASE + '#');
    if (attr) await page.evaluate((a) => document.documentElement.setAttribute('data-theme', a), attr);
    await spyFinish(page);
    await page.evaluate(() => (location.hash = '#spel-woord'));
    await page.waitForSelector('#howOk');
    await page.screenshot({ path: SHOT + 'woord-p-' + scheme + (attr || '') + '-howto.png' });
    await page.click('#howOk');
    await page.waitForTimeout(400);
    await page.screenshot({ path: SHOT + 'woord-p-' + scheme + (attr || '') + '-empty.png' });
    const a = await ans(page);
    const ws = await wrongWords(page, a, 6);
    // play two guesses with partial matches for a colourful board
    const sc = await page.evaluate((a) => window.Pauze.byId.woord._lists.answers.filter((w) => w !== a).map((w) => [w, window.Pauze.byId.woord.score(w, a)]).filter(([, s]) => s.includes(1) && s.includes(2)).slice(0, 2).map((x) => x[0]), a);
    const list = [...new Set(sc.concat(ws))].slice(0, 6);
    ok(errs.length === 0, 'no console errors (how-to, ' + scheme + ')' + errs.join(' | '));
    await context.close();
    // fresh context (how-to already seen) for a full losing game with taps
    const c2 = await newCtx(browser, { width: 390, height: 844 }, scheme, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const p2 = c2.page;
    await p2.goto(BASE + '#');
    if (attr) await p2.evaluate((a) => document.documentElement.setAttribute('data-theme', a), attr);
    await spyFinish(p2);
    await p2.evaluate(() => { localStorage.setItem('pz:seen:woord', 'true'); location.hash = '#spel-woord'; });
    await p2.waitForSelector('.pz-woord');
    for (let i = 0; i < 6; i++) {
      for (const ch of list[i]) await p2.tap('.wj-k[data-k="' + ch + '"]');
      await p2.tap('.wj-k[data-k="enter"]');
      await p2.waitForTimeout(1900);
      if (i === 2) {
        await p2.screenshot({ path: SHOT + 'woord-p-' + scheme + (attr || '') + '-mid.png' });
        const fit = await p2.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, kb: document.querySelector('.wj-kb').getBoundingClientRect().bottom, vh: innerHeight }));
        ok(fit.sw <= fit.cw, 'no horizontal overflow on phone ' + JSON.stringify(fit));
      }
    }
    await p2.waitForSelector('#mTitle', { timeout: 6000 });
    const t = await p2.textContent('#mTitle');
    const fin = await p2.evaluate(() => window.__fin);
    ok(/niet gelukt/i.test(t) && fin.length === 1 && fin[0].failed === true, 'lost after 6: ' + t + ' ' + JSON.stringify(fin));
    await p2.screenshot({ path: SHOT + 'woord-p-' + scheme + (attr || '') + '-lostdialog.png' });
    await p2.click('#mClose');
    await p2.waitForTimeout(300);
    await p2.screenshot({ path: SHOT + 'woord-p-' + scheme + (attr || '') + '-lost.png', fullPage: true });
    ok(c2.errs.length === 0, 'no console errors phone ' + scheme + ' ' + c2.errs.join(' | '));
    await c2.context.close();
  }

  // ---- practice puzzle via #oefen-woord ----
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 }, 'dark');
    await page.goto(BASE + '#oefen-woord');
    await page.waitForSelector('#howOk');
    await page.click('#howOk');
    const a = await page.evaluate(() => { const pr = JSON.parse(localStorage.getItem('pz:practice:woord')); return window.Pauze.byId.woord.generate(pr.seed, pr.diff).answer; });
    const s = await page.evaluate((a) => window.Pauze.byId.woord._lists.answers.filter((w) => w !== a).map((w) => [w, window.Pauze.byId.woord.score(w, a)]).filter(([, s]) => s.includes(1) && s.includes(2)).slice(0, 2).map((x) => x[0]), a);
    for (const w of s) await guess(page, w);
    await guess(page, 'qqqqq', 400);
    await page.screenshot({ path: SHOT + 'woord-d-dark-practice.png' });
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1900);
    ok((await rows(page))[2].startsWith('q0'), 'unknown word accepted on second Enter');
    await guess(page, a, 2600);
    ok(await page.isVisible('#mTitle'), 'practice solved dialog');
    ok(errs.length === 0, 'no console errors practice ' + errs.join(' | '));
    await context.close();
  }
  await browser.close();
  done();
})().catch((e) => { console.error(e); process.exit(1); });
