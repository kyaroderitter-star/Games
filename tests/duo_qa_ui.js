// node tests/duo_qa_ui.js — independent QA of Duo in the browser (real clicks / keys).
const { chromium } = require('playwright');
const OUT = '/tmp/claude-0/s/074761889260/scratchpad/';
const URL = 'file:///home/user/pauze/index.html';
let fail = 0;
const check = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };

async function open(b, vp, scheme, hash, storage) {
  const ctx = await b.newContext({ viewport: vp, colorScheme: scheme, hasTouch: vp.width < 500, isMobile: vp.width < 500, deviceScaleFactor: vp.width < 500 ? 2 : 1 });
  await ctx.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  const p = await ctx.newPage();
  p.errs = [];
  p.on('pageerror', (e) => p.errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load|fonts\.g/.test(m.text())) p.errs.push(m.text()); });
  await p.goto(URL + hash);
  await p.waitForTimeout(300);
  return p;
}
const state = (p) => p.evaluate(() => [...document.querySelectorAll('.duo-c .duo-sym')].map((s) => +(s.dataset.v || 0)));
const puzzle = (p) => p.evaluate(() => {
  const P = Pauze, today = P.today();
  let seed = 'pauze:duo:' + today, d = P.difficulty(today);
  if (location.hash.startsWith('#oefen')) { const pr = JSON.parse(localStorage.getItem('pz:practice:duo')); seed = pr.seed; d = pr.diff; }
  return P.byId.duo.generate(seed, d);
});
const cell = (p, i) => p.locator('.duo-c').nth(i);

(async () => {
  const b = await chromium.launch();
  /* ---------------- desktop, light: full feature walk ---------------- */
  let p = await open(b, { width: 1200, height: 900 }, 'light', '#spel-duo');
  check(await p.isVisible('#howOk'), 'how-to dialog on first visit');
  await p.screenshot({ path: OUT + 'qa_duo_howto.png' });
  await p.click('#howOk');
  const pz = await puzzle(p);
  const n = pz.n, N = n * n;
  let s = await state(p);
  check(s.every((v, i) => v === pz.givens[i] + 1), 'rendered givens match generate(seed)');
  check((await p.locator('.duo-c.giv').count()) === pz.givens.filter((v) => v >= 0).length, 'givens locked class');
  check((await p.locator('.duo-m').count()) === pz.marks.length, 'marks rendered');
  const free = s.map((v, i) => (pz.givens[i] < 0 ? i : -1)).filter((i) => i >= 0);
  // tap cycles forward, right click backward, given locked
  const f0 = free[0];
  await cell(p, f0).click();
  check((await state(p))[f0] === 1, 'click → bean');
  await cell(p, f0).click();
  check((await state(p))[f0] === 2, 'click → leaf');
  await cell(p, f0).click();
  check((await state(p))[f0] === 0, 'click → empty');
  await cell(p, f0).click({ button: 'right' });
  check((await state(p))[f0] === 2, 'right click → leaf (backwards)');
  await cell(p, f0).click({ button: 'right' });
  check((await state(p))[f0] === 1, 'right click → bean');
  const gi = pz.givens.findIndex((v) => v >= 0);
  if (gi >= 0) { const before = (await state(p))[gi]; await cell(p, gi).click(); check((await state(p))[gi] === before, 'given cell locked'); }
  // undo twice → back to leaf then empty
  await p.click('#bUndo');
  check((await state(p))[f0] === 2, 'undo 1');
  await p.click('#bUndo');
  check((await state(p))[f0] === 0, 'undo 2 → empty');
  await p.click('#bUndo'); await p.click('#bUndo'); await p.click('#bUndo');
  check((await state(p))[f0] === 0, 'undo all the way back → empty, extra undo harmless');
  // three-in-a-row conflict
  let tri = null;
  for (let r = 0; r < n && !tri; r++) for (let c = 0; c + 2 < n && !tri; c++) {
    const idx = [0, 1, 2].map((k) => r * n + c + k);
    const gv = idx.map((i) => pz.givens[i]).filter((v) => v >= 0);
    if (gv.every((v) => v === (gv[0] ?? 0))) tri = { idx, v: (gv[0] ?? 0) + 1 };
  }
  if (tri) {
    for (const i of tri.idx) if (pz.givens[i] < 0) { await cell(p, i).click(); if (tri.v === 2) await cell(p, i).click(); }
    const triCls = await p.evaluate((idx) => idx.map((i) => document.querySelectorAll('.duo-c')[i].classList.contains('tri')), tri.idx);
    check(triCls.every(Boolean), 'three in a row → red stripes on all three');
    check(/Drie dezelfde/.test(await p.textContent('.duo-msg')), 'warning message shown');
    // hover over a striped cell keeps the stripes
    await cell(p, tri.idx[1]).hover();
    const bgi = await p.evaluate((i) => getComputedStyle(document.querySelectorAll('.duo-c .duo-in')[i]).backgroundImage, tri.idx[1]);
    check(/gradient/.test(bgi), 'stripes visible while hovering');
    await p.mouse.move(2, 2);
    await p.screenshot({ path: OUT + 'qa_duo_desk_light_conflict.png' });
    await p.click('#bReset'); await p.click('#yes');
    s = await state(p);
    check(s.every((v, i) => v === pz.givens[i] + 1), 'reset clears to givens');
    check(!(await p.locator('.duo-c.tri').count()), 'conflict cleared after reset');
    await p.click('#bUndo');
    check((await p.locator('.duo-c.tri').count()) >= 3, 'undo after reset restores board');
    await p.click('#bReset'); await p.click('#yes');
  } else console.log('  (no tri window available)');
  // broken mark
  const mk = pz.marks.findIndex(([a, bb]) => pz.givens[a] < 0 || pz.givens[bb] < 0);
  if (mk >= 0) {
    const [a, bb, t] = pz.marks[mk];
    const fixed = pz.givens[a] >= 0 ? a : pz.givens[bb] >= 0 ? bb : -1;
    const va = fixed === a ? pz.givens[a] : 0;
    const other = fixed === a ? bb : a;
    if (fixed < 0) { await cell(p, a).click(); }
    const want = t ? va : 1 - va; // violate
    const target = fixed < 0 ? bb : other;
    await cell(p, target).click(); if (want === 1) await cell(p, target).click();
    check(await p.locator('.duo-m').nth(mk).evaluate((e) => e.classList.contains('bad')), 'broken ' + (t ? '×' : '=') + ' mark turns red');
    await p.click('#bReset'); await p.click('#yes');
    check(!(await p.locator('.duo-m.bad').count()), 'mark ok after reset');
  }
  // over-half line (e.g. 4 beans in a 6-row): try pattern 110110 / 011011 / 11011011-like
  const pats = n === 6 ? ['110110', '011011', '110011', '101101', '011101'] : ['11011011', '11011010'.replace(/0$/, '1')];
  let lineDone = false;
  for (let r = 0; r < n && !lineDone; r++) for (const pt of pats) {
    const ok = [...pt].every((ch, c) => pz.givens[r * n + c] < 0 || pz.givens[r * n + c] === (ch === '1' ? 0 : 1));
    if (!ok) continue;
    for (let c = 0; c < n; c++) { const i = r * n + c; if (pz.givens[i] < 0 && pt[c] === '1') await cell(p, i).click(); }
    const lineCls = await p.evaluate(([r, n]) => [...Array(n)].map((_, c) => document.querySelectorAll('.duo-c')[r * n + c].classList.contains('line')), [r, n]);
    check(lineCls.every(Boolean), 'row with too many beans highlighted');
    lineDone = true;
    await p.click('#bReset'); await p.click('#yes');
    break;
  }
  if (!lineDone) console.log('  (no over-half row pattern available)');
  // wrong cell + hint corrects it
  const wrong = free.find((i) => pz.sol[i] === 1) ?? free[0];
  await cell(p, wrong).click(); if (pz.sol[wrong] === 0) await cell(p, wrong).click();
  await p.click('#bHint');
  check((await state(p))[wrong] === pz.sol[wrong] + 1, 'hint corrects a wrong cell');
  check(/Hint gebruikt/.test(await p.textContent('#toast')), 'shell counted the hint (hint returned true)');
  // logical hint fills one correct cell
  const filled0 = (await state(p)).filter(Boolean).length;
  await p.click('#bHint');
  s = await state(p);
  check(s.filter(Boolean).length === filled0 + 1 && s.every((v, i) => !v || v === pz.sol[i] + 1), 'logical hint fills exactly one correct cell');
  // save + restore mid-game
  await p.waitForTimeout(400);
  const before = await state(p);
  await p.reload(); await p.waitForTimeout(400);
  check(JSON.stringify(await state(p)) === JSON.stringify(before), 'progress restored after reload');
  check(!(await p.isVisible('#howOk')), 'how-to not shown again');
  // keyboard solve: start at cell 0 using arrow keys / 1 / 2
  await p.focus('.duo-board');
  for (let k = 0; k < 10; k++) { await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowLeft'); }
  s = await state(p);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const i = r * n + c;
      if (pz.givens[i] < 0 && s[i] !== pz.sol[i] + 1) {
        if (r === n - 1 && c === n - 1) break; // leave the last one for a mouse click
        await p.keyboard.press(pz.sol[i] ? (i % 2 ? 'l' : '2') : (i % 2 ? 'b' : '1'));
      }
      if (c < n - 1) await p.keyboard.press('ArrowRight');
    }
    if (r < n - 1) { await p.keyboard.press('ArrowDown'); for (let c = 0; c < n; c++) await p.keyboard.press('ArrowLeft'); }
  }
  check(!(await p.locator('.duo-board.done').count()) || pz.givens[N - 1] >= 0, 'not solved before last cell');
  await p.screenshot({ path: OUT + 'qa_duo_desk_light_almost.png' });
  const last = [...Array(N).keys()].reverse().find((i) => pz.givens[i] < 0 && (s[i] !== pz.sol[i] + 1 || true));
  const cur = (await state(p))[last];
  if (cur !== pz.sol[last] + 1) { await cell(p, last).click(); if ((await state(p))[last] !== pz.sol[last] + 1) await cell(p, last).click(); }
  await p.waitForTimeout(250);
  await p.screenshot({ path: OUT + 'qa_duo_desk_light_wave.png' });
  await p.waitForTimeout(1200);
  check((await p.textContent('#mTitle').catch(() => '')) === 'Opgelost!', 'result dialog appears');
  const share = await p.textContent('#shareTxt');
  check(/Duo #\d+/.test(share) && /tekens/.test(share), 'share text: ' + share.replace(/\n/g, ' / '));
  await p.screenshot({ path: OUT + 'qa_duo_desk_light_result.png' });
  const prog = await p.evaluate(() => Object.entries(localStorage).filter(([k]) => k.startsWith('pz:prog:duo')).map(([, v]) => JSON.parse(v))[0]);
  check(prog && prog.done && prog.hints === 2, 'progress done, 2 hints recorded');
  await p.keyboard.press('Escape');
  // read-only after done
  const doneS = await state(p);
  await cell(p, free[0]).click();
  await p.focus('.duo-board'); await p.keyboard.press('Space'); await p.keyboard.press('Backspace');
  check(JSON.stringify(await state(p)) === JSON.stringify(doneS), 'board read-only after solving');
  await p.reload(); await p.waitForTimeout(1300);
  check((await p.locator('.duo-board.done').count()) === 1, 'done state after reload');
  check(!(await p.isVisible('#modal')), 'no celebration on revisit');
  check(JSON.stringify(await state(p)) === JSON.stringify(pz.sol.map((v) => v + 1)), 'solved board shown after reload');
  await cell(p, free[0]).click();
  check(JSON.stringify(await state(p)) === JSON.stringify(pz.sol.map((v) => v + 1)), 'read-only after reload');
  check(await p.isDisabled('#bHint'), 'hint disabled when done');
  await p.screenshot({ path: OUT + 'qa_duo_desk_light_done.png', fullPage: false });
  check(!p.errs.length, 'no console errors (desktop light) ' + p.errs.join(' | '));
  await p.context().close();

  /* ---------------- screenshots at all sizes / themes / difficulties ---------------- */
  for (const [vp, tag] of [[{ width: 1200, height: 900 }, 'desk'], [{ width: 390, height: 844 }, 'phone'], [{ width: 330, height: 700 }, 'tiny']]) {
    for (const scheme of ['light', 'dark']) {
      for (const d of [1, 3]) {
        const q = await open(b, vp, scheme, '#oefen-duo');
        if (await q.isVisible('#howOk')) await q.click('#howOk');
        await q.click('[data-d="' + d + '"]');
        await q.waitForTimeout(300);
        const z = await puzzle(q);
        check(z.n === (d === 3 ? 8 : 6), `${tag} ${scheme} d${d}: practice board ${z.n}x${z.n}`);
        // fill ~40% correct, one wrong to show feedback
        const fr = z.givens.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0);
        for (const i of fr.slice(0, Math.floor(fr.length * 0.4))) { await q.locator('.duo-c').nth(i).tap ? null : null; await q.locator('.duo-c').nth(i).click(); if (z.sol[i] === 1) await q.locator('.duo-c').nth(i).click(); }
        const ov = await q.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, bw: document.querySelector('.duo-board').getBoundingClientRect().width, sh: document.querySelector('.duo-board').getBoundingClientRect().height }));
        check(ov.sw <= ov.cw, `${tag} ${scheme} d${d}: no horizontal scroll (${ov.sw}/${ov.cw})`);
        check(Math.abs(ov.bw - ov.sh) < 2, `${tag} ${scheme} d${d}: square board ${ov.bw.toFixed(0)}px`);
        await q.mouse.move(1, 1);
        await q.screenshot({ path: OUT + `qa_duo_${tag}_${scheme}_d${d}.png` });
        check(!q.errs.length, 'no console errors ' + q.errs.join(' | '));
        await q.context().close();
      }
    }
  }

  /* ---------------- touch: tap forward, long-press backward ---------------- */
  p = await open(b, { width: 390, height: 844 }, 'light', '#spel-duo');
  await p.click('#howOk').catch(() => {});
  const z = await puzzle(p);
  const i0 = z.givens.findIndex((v) => v < 0);
  await cell(p, i0).tap();
  check((await state(p))[i0] === 1, 'tap → bean');
  const box = await cell(p, i0).boundingBox();
  const cdp = await p.context().newCDPSession(p);
  const pt = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] });
  await p.waitForTimeout(650);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p.waitForTimeout(150);
  check((await state(p))[i0] === 0, 'long press → backwards (bean → empty), no extra tap cycle');
  await cell(p, i0).tap();
  check((await state(p))[i0] === 1, 'next tap after long press works');
  check(!p.errs.length, 'no console errors (touch) ' + p.errs.join(' | '));
  await b.close();
  console.log(fail ? fail + ' FAILURES' : 'ALL OK');
  process.exit(fail ? 1 : 0);
})();
