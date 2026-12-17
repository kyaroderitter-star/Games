// Renders every library picture (colour + mono) into a PNG gallery. Usage: node tests/pixel_gallery.js [out.png]
const fs = require('fs'), path = require('path');
global.window = global;
eval(fs.readFileSync(path.join(__dirname, '../js/core.js'), 'utf8'));
eval(fs.readFileSync(path.join(__dirname, '../js/games/pixel.js'), 'utf8'));
const L = window.Pauze.byId.pixel._logic;
const { chromium } = require('playwright');
const out = process.argv[2] || '/tmp/claude-0/s/074761889260/scratchpad/pixel_gallery.png';
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
let html = '<body style="margin:0;background:#888;font:11px sans-serif;display:flex;flex-wrap:wrap;gap:6px;padding:6px;width:1400px">';
for (const pic of L.PICS) {
  if (only && !only.test(pic.name)) continue;
  const pz = L.picPuzzle(pic);
  const cs = pic.w === 10 ? 9 : 6;
  const cell = (i, mono) => `<i style="background:${pz.sol[i] ? (mono ? '#222' : pz.colors[i]) : mono ? '#fff' : pz.bg}"></i>`;
  const grid = (mono) => `<div style="display:grid;grid-template-columns:repeat(${pic.w},${cs}px);grid-auto-rows:${cs}px">${Array.from({ length: pic.w * pic.h }, (_, i) => cell(i, mono)).join('')}</div>`;
  html += `<div style="background:#fff;padding:4px;text-align:center"><div style="display:flex;gap:4px">${grid(false)}${grid(true)}</div>${pic.idx} ${pic.name}</div>`;
}
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1412, height: 800 } });
  await pg.setContent(html);
  await pg.screenshot({ path: out, fullPage: true });
  await b.close();
})();
