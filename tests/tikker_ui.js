// Playwright UI test for Tikker. Usage: node tests/tikker_ui.js
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html#spel-tikker';
let fails = 0;
const assert = (c, m) => { if (!c) { fails++; console.log('ASSERT FAIL:', m); } else console.log('ok -', m); };
async function newCtx(browser, vp, scheme = 'light', extra = {}) {
  const context = await browser.newContext({ viewport: vp, colorScheme: scheme, ...extra });
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load|net::ERR_FAILED|ERR_NAME|ERR_INTERNET/.test(m.text())) errs.push(m.text()); });
  return { context, page, errs };
}
const tk = (page, expr) => page.evaluate((expr) => { const t = document.querySelector('.pz-tikker')._tk; return eval(expr); }, expr);
const shot = async (page, name) => { await page.evaluate(() => document.querySelector('.pz-tikker').scrollIntoView({ block: 'center' })); await page.screenshot({ path: SHOT + name }); };

(async () => {
  const browser = await chromium.launch();
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 });
    await page.goto(URL);
    await page.click('#howOk');
    await page.waitForSelector('.pz-tikker canvas');
    const box = await page.evaluate(() => { const r = document.querySelector('.pz-tikker canvas').getBoundingClientRect(); return [r.width, r.height]; });
    assert(Math.abs(box[0] / box[1] - 1.6) < 0.02, 'canvas 16:10 on desktop (' + box.map(Math.round) + ')');
    assert(!(await page.isVisible('.tk-in')), 'text field hidden on desktop');
    await page.waitForTimeout(300);
    await shot(page, 'tikker-ready-desktop.png');
    assert((await tk(page, 't.state')) === 'ready', 'ready state');
    await page.keyboard.press('a');
    assert((await tk(page, 't.state')) === 'ready', 'letters do not start the game');
    await page.keyboard.press('Space');
    assert((await tk(page, 't.state')) === 'play', 'space starts');
    const sy = await page.evaluate(() => scrollY);
    await page.waitForFunction(() => document.querySelector('.pz-tikker')._tk.words.length > 0, null, { timeout: 5000 });
    // type the word in full
    const w = await tk(page, 't.words[0].text');
    await page.keyboard.type(w, { delay: 20 });
    assert((await tk(page, 't.words.length')) === 0 || !(await tk(page, 't.words.map(x=>x.text)')).includes(w), 'typed word destroyed: ' + w);
    const sc = await tk(page, 't.score');
    assert(sc >= w.length * 10 + w.length * w.length * 4 + 20, 'score after first word: ' + sc);
    assert((await page.evaluate(() => scrollY)) === sy, 'page does not scroll while typing/space');
    await page.waitForTimeout(80);
    await shot(page, 'tikker-zap-desktop.png');
    // spawn a few more and test lock / mistake / backspace
    await tk(page, 't.spawn("normal"), t.spawn("spoed"), t.spawn("bonus")');
    await page.waitForTimeout(1500);
    const ws = await tk(page, 't.words.map(x=>({text:x.text,type:x.type}))');
    const target = ws.find((x) => x.type === 'normal') || ws[0];
    await page.keyboard.type(target.text.slice(0, 2));
    assert((await tk(page, 't.lock && t.lock.typed')) === 2, 'lock after typing 2 letters');
    await shot(page, 'tikker-lock-desktop.png');
    // wrong letter
    const bad = 'abcdefghijklmnopqrstuvwxyz'.split('').find((c) => c !== target.text[2]);
    await page.keyboard.press(bad);
    assert((await tk(page, 't.mult')) === 1, 'mistake resets multiplier');
    await page.keyboard.press('Backspace');
    assert((await tk(page, 't.lock')) === null, 'backspace releases lock');
    // bonus word -> slow motion
    const bonus = (await tk(page, 't.words.map(x=>({text:x.text,type:x.type}))')).find((x) => x.type === 'bonus');
    if (bonus) {
      // make sure no other word starts with the same letter and is lower
      await page.evaluate((txt) => { const t = document.querySelector('.pz-tikker')._tk; t.words.forEach((x) => { if (x.text !== txt && x.text[0] === txt[0]) x.y = -200; }); }, bonus.text);
      await page.keyboard.type(bonus.text);
      assert((await tk(page, 't.slow')) > 4, 'bonus word triggers slow motion');
      await page.waitForTimeout(120);
      await shot(page, 'tikker-bonus-desktop.png');
    }
    // pause / resume
    await page.keyboard.press('Escape');
    assert((await tk(page, 't.state')) === 'pause', 'escape pauses');
    await shot(page, 'tikker-pause-desktop.png');
    await page.keyboard.press('Space');
    assert((await tk(page, 't.state')) === 'play', 'space resumes');
    await page.keyboard.press('Shift+P');
    assert((await tk(page, 't.state')) === 'pause', 'Shift+P pauses');
    await page.keyboard.press('Escape');
    assert((await tk(page, 't.state')) === 'play', 'escape resumes');
    // modal open: keys ignored
    await page.click('#bHow');
    await page.waitForSelector('#howOk');
    const before = await tk(page, 'JSON.stringify(t.words.map(w=>w.typed))');
    await page.waitForTimeout(100);
    assert((await tk(page, 't.state')) === 'pause', 'opening the hub dialog pauses the game');
    for (const c of 'abcdefghijklmnopqrstuvwxyz') await page.keyboard.press(c);
    assert((await tk(page, 'JSON.stringify(t.words.map(w=>w.typed))')) === before && (await tk(page, 't.state')) === 'pause', 'keys ignored while modal is open');
    await page.keyboard.press('Escape'); // closes the modal (shell) and must not reach the game
    assert((await tk(page, 't.state')) === 'pause', 'escape that closes the modal is not seen by the game');
    await page.keyboard.press('Space');
    assert((await tk(page, 't.state')) === 'play', 'space resumes after the dialog');
    // late game
    await tk(page, 't.setT(240)');
    await page.waitForTimeout(3500);
    await shot(page, 'tikker-late-desktop.png');
    const lives = await tk(page, 't.lives');
    console.log('lives after late-game wait: ' + lives + ', words on screen: ' + (await tk(page, 't.words.length')));
    // game over
    await tk(page, 't.kill()');
    await page.waitForTimeout(150);
    assert((await tk(page, 't.state')) === 'over', 'game over');
    await page.keyboard.press('Space');
    assert((await tk(page, 't.state')) === 'over', 'space ignored right after game over (guard)');
    await page.waitForTimeout(1100);
    await shot(page, 'tikker-over-desktop.png');
    const best = await page.evaluate(() => JSON.parse(localStorage.getItem('pz:player')).arcade.tikker.best);
    assert(best > 0, 'score recorded: ' + best);
    await page.keyboard.press('Enter');
    assert((await tk(page, 't.state')) === 'play' && (await tk(page, 't.score')) === 0, 'enter restarts');
    // auto pause on blur
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    assert((await tk(page, 't.state')) === 'pause', 'pauses on window blur');
    // navigate away: no errors, listeners gone
    await page.goto('file:///home/user/pauze/index.html#');
    await page.waitForTimeout(200);
    await page.keyboard.press('Space');
    assert(errs.length === 0, 'no console errors desktop: ' + errs.join(' | '));
    await context.close();
  }
  {
    const { context, page, errs } = await newCtx(browser, { width: 1200, height: 900 }, 'dark');
    await page.goto(URL);
    await page.click('#howOk');
    await page.waitForTimeout(200);
    await shot(page, 'tikker-ready-dark.png');
    await page.keyboard.press('Space');
    await tk(page, 't.setT(120)');
    await tk(page, 't.spawn("normal"), t.spawn("normal"), t.spawn("spoed"), t.spawn("bonus")');
    await page.waitForTimeout(2500);
    const w0 = await tk(page, 't.words.slice().sort((a,b)=>b.y-a.y)[0].text');
    await page.keyboard.type(w0.slice(0, Math.ceil(w0.length / 2)));
    await shot(page, 'tikker-play-dark.png');
    await page.keyboard.type(w0.slice(Math.ceil(w0.length / 2)));
    await page.waitForTimeout(70);
    await shot(page, 'tikker-zap-dark.png');
    await tk(page, 't.kill()');
    await page.waitForTimeout(1100);
    await shot(page, 'tikker-over-dark.png');
    assert(errs.length === 0, 'no console errors dark: ' + errs.join(' | '));
    await context.close();
  }
  {
    const { context, page, errs } = await newCtx(browser, { width: 390, height: 844 }, 'light', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await page.goto(URL);
    await page.click('#howOk');
    await page.waitForSelector('.pz-tikker canvas');
    const box = await page.evaluate(() => { const r = document.querySelector('.pz-tikker canvas').getBoundingClientRect(); return [r.width, r.height]; });
    assert(Math.abs(box[0] / box[1] - 0.8) < 0.02, 'canvas 4:5 on phone (' + box.map(Math.round) + ')');
    assert(await page.isVisible('.tk-in'), 'text field visible on touch');
    await shot(page, 'tikker-ready-phone.png');
    const cb = await page.evaluate(() => { const r = document.querySelector('.pz-tikker canvas').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await page.touchscreen.tap(cb.x, cb.y);
    assert((await tk(page, 't.state')) === 'play', 'tap starts on phone');
    assert(await page.evaluate(() => document.activeElement === document.querySelector('.tk-in')), 'text field focused after tap');
    await page.waitForFunction(() => document.querySelector('.pz-tikker')._tk.words.length > 0, null, { timeout: 5000 });
    const w = await tk(page, 't.words[0].text');
    await page.keyboard.type(w.slice(0, 2), { delay: 30 });
    assert((await tk(page, 't.lock && t.lock.typed')) === 2, 'text field input locks word (no double letters)');
    assert((await page.inputValue('.tk-in')) === '', 'text field is cleared');
    await page.keyboard.type(w.slice(2), { delay: 30 });
    assert((await tk(page, 't.score')) > 0 && (await tk(page, 't.lock')) === null, 'word completed via text field');
    await tk(page, 't.setT(90)');
    await tk(page, 't.spawn("normal"), t.spawn("spoed")');
    await page.waitForTimeout(2500);
    const w2 = await tk(page, 't.words.slice().sort((a,b)=>b.y-a.y)[0].text');
    await page.keyboard.type(w2.slice(0, 2));
    await shot(page, 'tikker-play-phone.png');
    await tk(page, 't.kill()');
    await page.waitForTimeout(1100);
    await shot(page, 'tikker-over-phone.png');
    const noHScroll = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert(noHScroll, 'no horizontal scroll on phone');
    assert(errs.length === 0, 'no console errors phone: ' + errs.join(' | '));
    await context.close();
  }
  await browser.close();
  console.log(fails ? fails + ' FAILURES' : 'ALL OK');
  process.exitCode = fails ? 1 : 0;
})();
