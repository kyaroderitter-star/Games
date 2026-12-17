// Shared helpers for the QA browser tests (woord_qa_ui.js, inbox_qa_ui.js).
const { chromium } = require('playwright');
const SHOT = '/tmp/claude-0/s/074761889260/scratchpad/s/';
const BASE = 'file:///home/user/pauze/index.html';
// Counts live window/document listeners and RAF callbacks so leaks after navigation can be detected.
const LEAK_PROBE = () => {
  const live = new Map();
  const keyOf = (t, type, fn, cap) => { if (!fn.__qid) fn.__qid = Math.random().toString(36).slice(2); return (t === window ? 'W' : 'D') + ':' + type + ':' + fn.__qid + ':' + !!(typeof cap === 'object' ? cap && cap.capture : cap); };
  const add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener;
  EventTarget.prototype.addEventListener = function (type, fn, cap) { if ((this === window || this === document) && fn) live.set(keyOf(this, type, fn, cap), type); return add.call(this, type, fn, cap); };
  EventTarget.prototype.removeEventListener = function (type, fn, cap) { if ((this === window || this === document) && fn) live.delete(keyOf(this, type, fn, cap)); return rem.call(this, type, fn, cap); };
  window.__listeners = () => { const c = {}; for (const t of live.values()) c[t] = (c[t] || 0) + 1; return c; };
  let rafs = 0; const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((t) => { rafs++; cb(t); });
  window.__rafRate = async (ms = 500) => { const a = rafs; await new Promise((r) => setTimeout(r, ms)); return (rafs - a) / (ms / 1000); };
  const ROs = new Set(); const RO = window.ResizeObserver;
  window.ResizeObserver = class extends RO { constructor(cb) { super(cb); this.__on = false; } observe(...a) { ROs.add(this); return super.observe(...a); } disconnect() { ROs.delete(this); return super.disconnect(); } };
  window.__ros = () => ROs.size;
};
async function newCtx(browser, vp, scheme, extra = {}) {
  const context = await browser.newContext({ viewport: vp, colorScheme: scheme, ...extra });
  await context.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
  await context.addInitScript(LEAK_PROBE);
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|net::ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  page.on('requestfailed', (r) => { if (!/^file:.*js\/games\/(kernwoord|ballon)\.js$/.test(r.url()) && !/fonts/.test(r.url())) errs.push('requestfailed ' + r.url()); });
  return { context, page, errs };
}
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL - ' + m); } else console.log('ok - ' + m); };
const done = () => { console.log(fails ? fails + ' FAILED' : 'ALL OK'); process.exit(fails ? 1 : 0); };
const globalsProbe = () => {
  // own-property names on window that are not present on a fresh about:blank window
  return Object.getOwnPropertyNames(window);
};
module.exports = { chromium, SHOT, BASE, newCtx, ok, done, globalsProbe };
