/* Pauze — Vergadermol: houd je collega's wakker tijdens de eindeloze videovergadering. */
(() => {
  const P = window.Pauze;
  const ID = 'mol';

  const rnd = (a, b) => a + Math.random() * (b - a);
  const rint = (a, b) => Math.floor(rnd(a, b + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const easeOutBack = (t) => { const c = 1.9; t = clamp(t, 0, 1) - 1; return 1 + (c + 1) * t * t * t + c * t * t; };
  const easeIn = (t) => t * t;

  /* ---------- characters ---------- */
  const SKIN = ['#f8d5b8', '#efc09c', '#dca27a', '#b9805a', '#8d5a3c', '#5e3b29'];
  const HAIR = ['#2b1d16', '#4a2f22', '#7a4a2a', '#c98a3c', '#e8c46a', '#b33a2e', '#1e2033', '#7c4fd0', '#d8d8de'];
  const SHIRT = ['#3b82f6', '#46b15a', '#f28c28', '#e85d75', '#8b5cf6', '#14b8a6', '#facc15', '#ef4444', '#0ea5e9', '#a3e635'];
  const WALL = ['#f6e7d0', '#dbeafe', '#e9e2f7', '#dcf3e4', '#fde2d6', '#e5e7eb', '#fef3c7', '#d6eef5'];
  const NAMES = ['Sanne', 'Joris', 'Fatima', 'Daan', 'Noor', 'Bram', 'Yara', 'Mehmet', 'Lotte', 'Sem', 'Iris', 'Kofi', 'Eva', 'Tim', 'Priya', 'Luuk', 'Mila', 'Ravi', 'Femke', 'Thijs', 'Anouk', 'Jesse', 'Ilse', 'Milan'];
  function makeLook(boss) {
    if (boss) {
      return { boss: true, skin: pick(SKIN.slice(0, 5)), hair: pick(['#d8d8de', '#9ca3af', '#4b5563']), style: pick([0, 4, 5]), shirt: '#2f3344', glasses: Math.random() < 0.6 ? 2 : 0, beard: Math.random() < 0.3, headset: false, wall: pick(['#e7e1d6', '#d9dde6']), deco: 3, name: 'De baas' };
    }
    return {
      boss: false, skin: pick(SKIN), hair: pick(HAIR), style: rint(0, 6), shirt: pick(SHIRT),
      glasses: Math.random() < 0.38 ? rint(1, 2) : 0, beard: Math.random() < 0.16, headset: Math.random() < 0.25,
      earring: Math.random() < 0.2, wall: pick(WALL), deco: rint(0, 2), name: pick(NAMES),
    };
  }

  /* ---------- drawing helpers ---------- */
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }

  /* Home-office background inside a screen. u = screen width / 100 */
  function drawRoom(c, x, y, w, h, look) {
    const u = w / 100;
    c.fillStyle = look.wall;
    c.fillRect(x, y, w, h);
    c.fillStyle = shade(look.wall, -0.06);
    c.fillRect(x, y + h * 0.72, w, h * 0.28);
    if (look.deco === 0) { // shelf with books + plant
      c.fillStyle = shade(look.wall, -0.25);
      c.fillRect(x + 6 * u, y + 20 * u, 26 * u, 2 * u);
      const bc = ['#e85d75', '#3b82f6', '#facc15', '#46b15a'];
      for (let i = 0; i < 4; i++) { c.fillStyle = bc[i]; c.fillRect(x + (8 + i * 4.2) * u, y + (11 + (i % 2) * 2) * u, 3.4 * u, (9 - (i % 2) * 2) * u); }
      c.fillStyle = '#b4693a'; c.fillRect(x + 78 * u, y + 15 * u, 8 * u, 7 * u);
      c.fillStyle = '#46b15a'; ell(c, x + 82 * u, y + 12 * u, 6 * u, 4.5 * u); c.fill();
    } else if (look.deco === 1) { // framed picture
      c.fillStyle = '#ffffff'; c.fillRect(x + 70 * u, y + 7 * u, 20 * u, 15 * u);
      c.fillStyle = '#8fd3f7'; c.fillRect(x + 72 * u, y + 9 * u, 16 * u, 11 * u);
      c.fillStyle = '#46b15a'; c.beginPath(); c.moveTo(x + 72 * u, y + 20 * u); c.lineTo(x + 79 * u, y + 13 * u); c.lineTo(x + 88 * u, y + 20 * u); c.fill();
    } else if (look.deco === 2) { // window with blinds
      c.fillStyle = '#bfe3f6'; c.fillRect(x + 8 * u, y + 6 * u, 22 * u, 20 * u);
      c.fillStyle = 'rgba(255,255,255,.7)';
      for (let i = 0; i < 5; i++) c.fillRect(x + 8 * u, y + (7 + i * 4) * u, 22 * u, 1.4 * u);
    } else { // boss: corner office, diploma + bookcase
      c.fillStyle = '#8b5a2b'; c.fillRect(x + 4 * u, y + 4 * u, 22 * u, 40 * u);
      c.fillStyle = '#6b4220';
      for (let i = 0; i < 3; i++) c.fillRect(x + 4 * u, y + (16 + i * 12) * u, 22 * u, 1.5 * u);
      c.fillStyle = '#c9a227'; c.fillRect(x + 74 * u, y + 8 * u, 16 * u, 12 * u);
      c.fillStyle = '#fff8e6'; c.fillRect(x + 75.5 * u, y + 9.5 * u, 13 * u, 9 * u);
    }
  }

  /* A colleague. cx/baseY: bottom centre of the screen; u = screen width / 100.
     ex: { lid 0..1, wide, angry, nod, yawn, snore } */
  function drawPerson(c, cx, baseY, u, L, ex) {
    const hx = cx + (ex.nod || 0) * 3 * u;
    const hy = baseY - 40 * u + Math.abs(ex.nod || 0) * 3 * u;
    const tilt = (ex.nod || 0) * 0.16;
    // torso
    c.fillStyle = L.shirt;
    c.beginPath();
    c.moveTo(cx - 36 * u, baseY + 2 * u);
    c.quadraticCurveTo(cx - 34 * u, baseY - 20 * u, cx - 12 * u, baseY - 21 * u);
    c.lineTo(cx + 12 * u, baseY - 21 * u);
    c.quadraticCurveTo(cx + 34 * u, baseY - 20 * u, cx + 36 * u, baseY + 2 * u);
    c.closePath();
    c.fill();
    if (L.boss) {
      c.fillStyle = '#ffffff';
      c.beginPath(); c.moveTo(cx - 9 * u, baseY - 21 * u); c.lineTo(cx, baseY - 6 * u); c.lineTo(cx + 9 * u, baseY - 21 * u); c.fill();
      c.fillStyle = '#d7263d';
      c.beginPath(); c.moveTo(cx - 2.6 * u, baseY - 20 * u); c.lineTo(cx + 2.6 * u, baseY - 20 * u); c.lineTo(cx + 3.6 * u, baseY - 3 * u); c.lineTo(cx, baseY + 1 * u); c.lineTo(cx - 3.6 * u, baseY - 3 * u); c.fill();
      c.fillStyle = '#a81b2e'; c.fillRect(cx - 2.6 * u, baseY - 20.5 * u, 5.2 * u, 3 * u);
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.2 * u;
      c.beginPath(); c.moveTo(cx - 9 * u, baseY - 21 * u); c.lineTo(cx - 4 * u, baseY - 4 * u); c.moveTo(cx + 9 * u, baseY - 21 * u); c.lineTo(cx + 4 * u, baseY - 4 * u); c.stroke();
    } else {
      c.fillStyle = shade(L.shirt, -0.2);
      c.beginPath(); c.moveTo(cx - 8 * u, baseY - 21 * u); c.lineTo(cx, baseY - 14 * u); c.lineTo(cx + 8 * u, baseY - 21 * u); c.fill();
    }
    // neck
    c.fillStyle = shade(L.skin, -0.12);
    c.fillRect(cx - 5.5 * u, baseY - 27 * u, 11 * u, 8 * u);

    c.save();
    c.translate(hx, hy);
    c.rotate(tilt);
    // long hair behind head
    if (L.style === 1 || L.style === 6) {
      c.fillStyle = L.hair;
      rr(c, -19 * u, -14 * u, 38 * u, 34 * u, 12 * u); c.fill();
    }
    // ears
    c.fillStyle = shade(L.skin, -0.05);
    ell(c, -17 * u, 1 * u, 3.4 * u, 4.4 * u); c.fill();
    ell(c, 17 * u, 1 * u, 3.4 * u, 4.4 * u); c.fill();
    if (L.earring) { c.fillStyle = '#facc15'; ell(c, -17.5 * u, 6 * u, 1.3 * u, 1.3 * u); c.fill(); ell(c, 17.5 * u, 6 * u, 1.3 * u, 1.3 * u); c.fill(); }
    // head
    c.fillStyle = L.skin;
    ell(c, 0, 0, 16.5 * u, 19 * u); c.fill();
    if (ex.angry) { c.fillStyle = 'rgba(230,40,40,' + (0.35 * ex.angry) + ')'; ell(c, 0, 0, 16.5 * u, 19 * u); c.fill(); }
    // cheeks
    c.fillStyle = 'rgba(240,110,110,.22)';
    ell(c, -9.5 * u, 6 * u, 3.6 * u, 2.4 * u); c.fill();
    ell(c, 9.5 * u, 6 * u, 3.6 * u, 2.4 * u); c.fill();
    // beard
    if (L.beard) {
      c.fillStyle = L.hair;
      c.beginPath();
      c.moveTo(-16 * u, 2 * u);
      c.quadraticCurveTo(-14 * u, 20 * u, 0, 20 * u);
      c.quadraticCurveTo(14 * u, 20 * u, 16 * u, 2 * u);
      c.quadraticCurveTo(10 * u, 10 * u, 0, 9.5 * u);
      c.quadraticCurveTo(-10 * u, 10 * u, -16 * u, 2 * u);
      c.fill();
    }
    // hair on top
    c.fillStyle = L.hair;
    const s = L.style;
    if (s === 0) { // short
      c.beginPath(); c.ellipse(0, -8 * u, 17.5 * u, 13 * u, 0, Math.PI, 0); c.quadraticCurveTo(10 * u, -12 * u, -6 * u, -9 * u); c.quadraticCurveTo(-14 * u, -7 * u, -17.5 * u, -6 * u); c.fill();
    } else if (s === 1) { // long with fringe
      c.beginPath(); c.ellipse(0, -7 * u, 18 * u, 14 * u, 0, Math.PI, 0); c.quadraticCurveTo(4 * u, -6 * u, -18 * u, -5 * u); c.fill();
    } else if (s === 2) { // bun
      ell(c, 0, -21 * u, 7 * u, 6 * u); c.fill();
      c.beginPath(); c.ellipse(0, -8 * u, 17.5 * u, 12.5 * u, 0, Math.PI, 0); c.quadraticCurveTo(0, -11 * u, -17.5 * u, -8 * u); c.fill();
    } else if (s === 3) { // curls
      for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; ell(c, Math.cos(a) * 15 * u, -6 * u + Math.sin(a) * 13 * u, 6 * u, 6 * u); c.fill(); }
    } else if (s === 4) { // bald with sides
      ell(c, -15.5 * u, -5 * u, 3.5 * u, 6 * u); c.fill();
      ell(c, 15.5 * u, -5 * u, 3.5 * u, 6 * u); c.fill();
      c.fillStyle = 'rgba(255,255,255,.25)'; ell(c, -5 * u, -14 * u, 5 * u, 2.5 * u); c.fill();
    } else if (s === 5) { // quiff
      c.beginPath(); c.moveTo(-17 * u, -4 * u); c.quadraticCurveTo(-18 * u, -20 * u, -2 * u, -22 * u); c.quadraticCurveTo(14 * u, -27 * u, 19 * u, -16 * u); c.quadraticCurveTo(12 * u, -15 * u, 17 * u, -5 * u); c.quadraticCurveTo(0, -14 * u, -17 * u, -4 * u); c.fill();
    } else { // side ponytail
      c.beginPath(); c.ellipse(0, -8 * u, 17.5 * u, 12.5 * u, 0, Math.PI, 0); c.quadraticCurveTo(-4 * u, -14 * u, 17.5 * u, -6 * u); c.fill();
      ell(c, 20 * u, 4 * u, 4.5 * u, 10 * u); c.fill();
    }
    // eyes
    const lid = clamp(ex.lid || 0, 0, 1);
    const ey = -1 * u, exs = 6.8 * u;
    const wide = ex.wide ? 1.25 : 1;
    for (const sx of [-1, 1]) {
      const x = sx * exs;
      if (lid > 0.96 || ex.snore) {
        c.strokeStyle = '#2b2233'; c.lineWidth = 1.6 * u; c.lineCap = 'round';
        c.beginPath(); c.arc(x, ey - 0.5 * u, 3.2 * u, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
        continue;
      }
      c.fillStyle = '#ffffff';
      ell(c, x, ey, 3.7 * u * wide, 4.3 * u * wide); c.fill();
      c.fillStyle = '#2b2233';
      ell(c, x + (ex.look || 0) * 0.8 * u, ey + 0.6 * u + lid * 1.2 * u, 2.1 * u * wide, 2.3 * u * wide); c.fill();
      c.fillStyle = '#fff'; ell(c, x + 0.7 * u, ey - 0.4 * u, 0.7 * u, 0.7 * u); c.fill();
      if (lid > 0.02) { // eyelid sliding down
        c.save();
        ell(c, x, ey, 3.9 * u * wide, 4.5 * u * wide); c.clip();
        c.fillStyle = shade(L.skin, -0.1);
        c.fillRect(x - 5 * u, ey - 5 * u, 10 * u, 9.6 * u * lid);
        c.strokeStyle = '#2b2233'; c.lineWidth = 1.2 * u;
        c.beginPath(); c.moveTo(x - 5 * u, ey - 5 * u + 9.6 * u * lid); c.lineTo(x + 5 * u, ey - 5 * u + 9.6 * u * lid); c.stroke();
        c.restore();
      }
    }
    // eyebrows
    c.strokeStyle = L.boss ? '#2b2233' : shade(L.hair, -0.25);
    c.lineWidth = (L.boss ? 2.6 : 1.5) * u; c.lineCap = 'round';
    const by = ey - (ex.wide ? 8.5 : 6.5) * u + lid * 1.5 * u;
    for (const sx of [-1, 1]) {
      c.beginPath();
      if (L.boss || ex.angry) { c.moveTo(sx * 10.5 * u, by - 1.5 * u); c.lineTo(sx * 3.2 * u, by + 1.6 * u); }
      else { c.moveTo(sx * 10 * u, by + 0.5 * u); c.quadraticCurveTo(sx * 7 * u, by - 1.4 * u, sx * 4 * u, by + 0.2 * u); }
      c.stroke();
    }
    // glasses
    if (L.glasses) {
      c.strokeStyle = L.boss ? '#1f2937' : '#3b3355'; c.lineWidth = 1.3 * u;
      for (const sx of [-1, 1]) {
        if (L.glasses === 1) { ell(c, sx * exs, ey, 5.4 * u, 5.2 * u); c.stroke(); }
        else { rr(c, sx * exs - 5.6 * u, ey - 4.4 * u, 11.2 * u, 8.6 * u, 2 * u); c.stroke(); }
      }
      c.beginPath(); c.moveTo(-1.5 * u, ey - 0.5 * u); c.lineTo(1.5 * u, ey - 0.5 * u); c.stroke();
    }
    // nose
    c.fillStyle = shade(L.skin, -0.14);
    ell(c, 0, 4.5 * u, 1.9 * u, 1.5 * u); c.fill();
    // mouth
    c.strokeStyle = '#5b2a2a'; c.fillStyle = '#7a2e36'; c.lineWidth = 1.5 * u; c.lineCap = 'round';
    const my = 10.5 * u;
    if (ex.snore || ex.yawn > 0.05) {
      const o = ex.snore ? 0.7 : ex.yawn;
      ell(c, 0, my + 0.5 * u, 2.4 * u + o * 1.2 * u, 1.4 * u + o * 3 * u); c.fill();
    } else if (ex.wide) {
      ell(c, 0, my + 0.5 * u, 3 * u, 3.4 * u); c.fill();
    } else if (L.boss || ex.angry) {
      c.beginPath(); c.moveTo(-5 * u, my + 1.5 * u); c.quadraticCurveTo(0, my - 1.2 * u, 5 * u, my + 1.5 * u); c.stroke();
      if (L.boss) { c.fillStyle = L.hair; rr(c, -6.5 * u, my - 4.6 * u, 13 * u, 2.8 * u, 1.4 * u); c.fill(); }
    } else {
      c.beginPath(); c.moveTo(-5 * u, my - 0.5 * u); c.quadraticCurveTo(0, my + 4 * u * (1 - lid * 0.8), 5 * u, my - 0.5 * u); c.stroke();
    }
    // headset
    if (L.headset) {
      c.strokeStyle = '#2b2d3a'; c.lineWidth = 2.2 * u;
      c.beginPath(); c.arc(0, -2 * u, 19 * u, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
      c.fillStyle = '#2b2d3a';
      rr(c, -21.5 * u, -3 * u, 5 * u, 9 * u, 2 * u); c.fill();
      rr(c, 16.5 * u, -3 * u, 5 * u, 9 * u, 2 * u); c.fill();
      c.lineWidth = 1.4 * u;
      c.beginPath(); c.moveTo(-19 * u, 5 * u); c.quadraticCurveTo(-15 * u, 13 * u, -6 * u, 12 * u); c.stroke();
      c.fillStyle = '#e85d75'; ell(c, -6 * u, 12 * u, 1.6 * u, 1.6 * u); c.fill();
    }
    c.restore();
  }

  function drawCup(c, cx, cy, u, glow, t) {
    // glow
    const g = c.createRadialGradient(cx, cy, 2 * u, cx, cy, 40 * u);
    g.addColorStop(0, 'rgba(255,214,90,' + (0.55 + 0.25 * glow) + ')');
    g.addColorStop(1, 'rgba(255,214,90,0)');
    c.fillStyle = g;
    c.fillRect(cx - 45 * u, cy - 45 * u, 90 * u, 90 * u);
    // steam
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2.4 * u; c.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      c.beginPath();
      const x0 = cx + i * 7 * u, y0 = cy - 14 * u;
      c.moveTo(x0, y0);
      c.bezierCurveTo(x0 + 4 * u * Math.sin(t * 4 + i), y0 - 5 * u, x0 - 4 * u * Math.sin(t * 4 + i), y0 - 10 * u, x0 + 2 * u * Math.sin(t * 3), y0 - 15 * u);
      c.stroke();
    }
    // cup
    const gold = c.createLinearGradient(cx - 14 * u, 0, cx + 14 * u, 0);
    gold.addColorStop(0, '#f5b301'); gold.addColorStop(0.45, '#ffe58a'); gold.addColorStop(1, '#d99400');
    c.fillStyle = gold;
    c.beginPath();
    c.moveTo(cx - 15 * u, cy - 11 * u); c.lineTo(cx + 15 * u, cy - 11 * u); c.lineTo(cx + 12 * u, cy + 14 * u);
    c.quadraticCurveTo(cx, cy + 18 * u, cx - 12 * u, cy + 14 * u); c.closePath(); c.fill();
    c.strokeStyle = '#d99400'; c.lineWidth = 3.4 * u;
    c.beginPath(); c.arc(cx + 15 * u, cy + 1 * u, 6.5 * u, -Math.PI / 2, Math.PI / 2); c.stroke();
    c.fillStyle = '#6b3d1f'; ell(c, cx, cy - 11 * u, 15 * u, 3 * u); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; rr(c, cx - 10 * u, cy - 7 * u, 3 * u, 14 * u, 1.5 * u); c.fill();
    // sparkle
    const sp = (x, y, r) => { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.3, y - r * 0.3); c.lineTo(x + r, y); c.lineTo(x + r * 0.3, y + r * 0.3); c.lineTo(x, y + r); c.lineTo(x - r * 0.3, y + r * 0.3); c.lineTo(x - r, y); c.lineTo(x - r * 0.3, y - r * 0.3); c.fill(); };
    sp(cx - 20 * u, cy - 12 * u, (3 + 2 * Math.sin(t * 7)) * u);
    sp(cx + 22 * u, cy + 8 * u, (2.5 + 2 * Math.sin(t * 6 + 2)) * u);
  }

  /* =========================================================
     Game
     ========================================================= */
  function mount(el, ctx) {
    const wrap = document.createElement('div');
    wrap.className = 'pz-mol';
    wrap.style.cssText = 'position:relative;width:100%;line-height:0;touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none';
    const cv = document.createElement('canvas');
    cv.style.cssText = 'display:block;width:100%;cursor:pointer;touch-action:manipulation';
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', 'Vergadermol: tik op collega\'s die in slaap vallen');
    wrap.appendChild(cv);
    el.appendChild(wrap);
    const c = cv.getContext('2d');
    const reduced = P.reducedMotion();

    /* ---------- sizing ---------- */
    let W = 800, H = 520, dpr = 1, cols = 4, rows = 3;
    let tiles = [];
    let geo = { hud: 44, pad: 12 };
    function makeTiles(n) {
      const old = tiles;
      tiles = [];
      for (let i = 0; i < n; i++) tiles.push(old[i] || { occ: null, cool: 0, bump: 0, glow: 0 });
    }
    function resize() {
      const w = Math.max(280, Math.round(el.clientWidth || 600));
      const wantCols = w >= 560 ? 4 : 3;
      if (wantCols !== cols && state !== 'play' && state !== 'paused') { cols = wantCols; }
      if (tiles.length !== cols * rows) makeTiles(cols * rows);
      const aspect = cols === 4 ? 0.66 : 1.06;
      W = w; H = Math.round(w * aspect);
      dpr = Math.min(3, window.devicePixelRatio || 1);
      cv.style.height = H + 'px';
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      layout();
      draw();
    }
    function layout() {
      const hud = Math.round(clamp(H * 0.095, 40, 58));
      const pad = Math.round(clamp(W * 0.02, 8, 18));
      const gap = Math.round(clamp(W * 0.018, 6, 16));
      const top = hud + pad * 0.6, bottom = H - pad;
      const cw = (W - pad * 2 - gap * (cols - 1)) / cols;
      const ch = (bottom - top - gap * (rows - 1)) / rows;
      const ar = cols === 3 ? 0.75 : 0.625; // 4:3 webcams on phones, 16:10 on wide screens
      const sw = Math.min(cw * 0.96, ch / (ar + 0.22));
      geo = { hud, pad, gap, cw, ch, sw, top };
      tiles.forEach((t, i) => {
        const col = i % cols, row = Math.floor(i / cols);
        const x = pad + col * (cw + gap), y = top + row * (ch + gap);
        const sh = sw * ar, bez = sw * 0.04, baseH = sw * 0.11;
        const lw = sw + bez * 2, lh = sh + bez * 2 + baseH;
        t.cell = { x, y, w: cw, h: ch };
        t.lx = x + (cw - lw) / 2;
        t.ly = y + (ch - lh) / 2;
        t.sx = t.lx + bez; t.sy = t.ly + bez; t.sw = sw; t.sh = sh; t.bez = bez; t.baseH = baseH; t.lw = lw;
        t.key = KEYROWS[row][col];
      });
    }
    const KEYROWS = [['Q', 'W', 'E', 'R'], ['A', 'S', 'D', 'F'], ['Z', 'X', 'C', 'V']];

    /* ---------- state ---------- */
    let state = 'ready', score = 0, lives = 3, streak = 0, mult = 1, lastHit = -9, hits = 0;
    let tPlay = 0, now = 0, spawnT = 0, coffeeT = 0, slowT = 0, shake = 0, flash = 0, flashCol = '255,80,80', overAt = 0, result = null;
    let parts = [], texts = [], banner = null;
    function newGame() {
      if (cols !== (W >= 560 ? 4 : 3)) { cols = W >= 560 ? 4 : 3; makeTiles(cols * rows); resize(); }
      score = 0; lives = 3; streak = 0; mult = 1; lastHit = -9; hits = 0;
      tPlay = 0; spawnT = 0.7; coffeeT = rnd(14, 20); slowT = 0; shake = 0; flash = 0; result = null;
      parts = []; texts = []; banner = { text: 'De vergadering begint!', t: 1.6 };
      tiles.forEach((t) => { t.occ = null; t.cool = 0; t.bump = 0; });
      state = 'play';
    }
    function pause() { if (state === 'play') state = 'paused'; }
    function resume() { if (state === 'paused') { state = 'play'; last = performance.now(); } }

    /* difficulty curves (seconds of play) */
    const gapAt = (T) => Math.max(0.27, 1.15 * Math.pow(0.985, T));
    const dozeAt = (T) => Math.max(1.0, 3.0 * Math.pow(0.988, T));
    const maxAt = (T) => Math.min(cols === 4 ? 6 : 5, 1 + Math.floor(T / 10));
    const bossAt = (T) => (T < 5 ? 0 : Math.min(0.27, 0.1 + T * 0.0028));

    function spawn(forceType, forceTile) {
      const active = tiles.filter((t) => t.occ && t.occ.st !== 'fall').length;
      if (forceType == null && active >= maxAt(tPlay)) return;
      const free = tiles.map((t, i) => i).filter((i) => !tiles[i].occ && tiles[i].cool <= 0);
      if (!free.length) return;
      const i = forceTile != null ? forceTile : pick(free);
      let type = forceType;
      if (!type) {
        const r = Math.random();
        const b = bossAt(tPlay);
        type = r < b ? 'boss' : r < b + 0.13 ? 'off' : 'doze';
        // never two bosses at once
        if (type === 'boss' && tiles.some((t) => t.occ && t.occ.type === 'boss')) type = 'doze';
      }
      const o = { type, t: 0, st: 'rise', look: makeLook(type === 'boss'), stT: 0, z: 0 };
      const used = new Set(tiles.filter((t) => t.occ && t.occ.look).map((t) => t.occ.look.name));
      for (let k = 0; k < 12 && used.has(o.look.name) && type !== 'boss'; k++) o.look.name = pick(NAMES);
      if (type === 'doze') o.doze = dozeAt(tPlay) * rnd(0.9, 1.15);
      if (type === 'boss') o.dur = rnd(1.3, 2.1);
      if (type === 'off') o.dur = rnd(1.4, 2.4);
      if (type === 'coffee') o.dur = 1.7;
      tiles[i].occ = o;
    }
    function setSt(o, st) { o.st = st; o.stT = 0; }

    function hitTile(i) {
      if (state !== 'play') return;
      const t = tiles[i];
      if (!t) return;
      t.bump = 1;
      const o = t.occ;
      const cx = t.sx + t.sw / 2, cy = t.sy + t.sh * 0.42;
      if (!o || o.st === 'fall' || o.st === 'hit' || o.st === 'snore') { burst(cx, cy, 'dust', 4); return; }
      if (o.type === 'doze') {
        const fast = o.t / o.doze < 0.35;
        streak = now - lastHit < 1.7 ? streak + 1 : 1;
        lastHit = now;
        mult = Math.min(5, 1 + Math.floor((streak - 1) / 2));
        const pts = 10 * mult + (fast ? 5 : 0);
        score += pts;
        hits++;
        setSt(o, 'hit');
        burst(cx, cy, 'star', 9);
        addText(cx, t.sy + t.sh * 0.18, '+' + pts, mult > 1 ? '#ffc928' : '#ffffff', 1 + (mult - 1) * 0.12);
        if (mult > 1 && streak % 2 === 1) addText(cx, t.sy + t.sh * 0.55, 'combo ×' + mult, '#ffc928', 0.8);
        else if (fast) addText(cx, t.sy + t.sh * 0.55, 'Snel!', '#9ef0c4', 0.75);
      } else if (o.type === 'boss') {
        setSt(o, 'angry');
        loseLife(cx, cy, 'Oei, de baas!');
      } else if (o.type === 'coffee') {
        score += 50;
        slowT = 3.5;
        setSt(o, 'hit');
        burst(cx, cy, 'gold', 16);
        addText(cx, t.sy + t.sh * 0.2, '+50 koffie!', '#ffd34d', 1.15);
        banner = { text: 'Koffiepauze: alles even trager', t: 1.3 };
      } else if (o.type === 'off') {
        o.wob = 1;
        addText(cx, t.sy + t.sh * 0.3, 'camera uit', 'rgba(255,255,255,.75)', 0.7);
      }
    }
    function loseLife(x, y, msg) {
      lives--;
      streak = 0; mult = 1;
      flash = 1; flashCol = '255,70,70';
      if (!reduced) shake = 0.35;
      addText(x, y - 10, msg, '#ff8a80', 0.95);
      burst(x, y, 'red', 10);
      if (lives <= 0) gameOver();
    }
    function gameOver() {
      state = 'over';
      overAt = now;
      let r = {};
      try { r = ctx.finish({ score: Math.floor(score) }) || {}; } catch (e) { console.error(e); }
      result = { score: Math.floor(score), best: r.best != null ? r.best : Math.max(ctx.best || 0, score), record: !!r.record && score > 0, hits, office: Math.max(ctx.officeBest ? ctx.officeBest() || 0 : 0, Math.floor(score)) };
      if (result.record) for (let i = 0; i < 40; i++) parts.push({ k: 'conf', x: rnd(0, W), y: rnd(-H * 0.3, 0), vx: rnd(-40, 40), vy: rnd(60, 180), r: rnd(0, 6), vr: rnd(-6, 6), t: rnd(2, 3.5), m: 3.5, s: rnd(4, 8), col: pick(SHIRT) });
    }
    function burst(x, y, kind, n) {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, Math.PI * 2), sp = rnd(60, 220);
        parts.push({ k: kind, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, r: rnd(0, 6), vr: rnd(-8, 8), t: rnd(0.4, 0.8), m: 0.8, s: rnd(3, 7), col: kind === 'gold' ? pick(['#ffd34d', '#fff1b0', '#f5b301']) : kind === 'red' ? pick(['#ff6b6b', '#ffb3b3']) : kind === 'dust' ? 'rgba(255,255,255,.6)' : pick(['#ffc928', '#ffffff', '#8fd3f7', '#f07fb0']) });
      }
    }
    function addText(x, y, text, col, size) { texts.push({ x, y, text, col, size: size || 1, t: 0, m: 0.95 }); }

    /* ---------- simulation ---------- */
    function step(dt) {
      now += dt;
      if (state === 'play' && P.isModalOpen()) pause();
      const k = slowT > 0 ? 0.5 : 1;
      const gdt = dt * k;
      if (state === 'play') {
        tPlay += gdt;
        if (!autoSpawn) spawnT = coffeeT = 99;
        if (slowT > 0) slowT -= dt;
        spawnT -= gdt;
        if (spawnT <= 0) { spawn(); spawnT = gapAt(tPlay) * rnd(0.8, 1.2); }
        coffeeT -= gdt;
        if (coffeeT <= 0) { spawn('coffee'); coffeeT = rnd(18, 28); }
        // keep at least someone dozing
        if (!tiles.some((t) => t.occ && t.occ.type === 'doze') && spawnT > 0.35) spawnT = 0.35;
      }
      for (let i = 0; i < tiles.length; i++) {
        const t = tiles[i];
        t.bump = Math.max(0, t.bump - dt * 6);
        if (t.cool > 0) t.cool -= gdt;
        const o = t.occ;
        if (!o) continue;
        if (state !== 'play' && state !== 'ready' && state !== 'over') continue;
        const odt = state === 'play' ? gdt : dt;
        o.t += odt; o.stT += odt;
        if (o.wob) o.wob = Math.max(0, o.wob - dt * 3);
        if (o.st === 'rise' && o.stT >= 0.2) setSt(o, 'up');
        if (o.type === 'doze' && (o.st === 'up' || o.st === 'rise')) {
          const d = o.t / o.doze;
          if (d > 0.45) {
            o.z -= odt;
            if (o.z <= 0) { o.z = 0.45; parts.push({ k: 'z', x: t.sx + t.sw * 0.66, y: t.sy + t.sh * 0.3, vx: rnd(10, 24), vy: -rnd(22, 34), r: 0, vr: 0, t: 1.2, m: 1.2, s: t.sw * rnd(0.06, 0.09), col: '#ffffff' }); }
          }
          if (d >= 1 && state === 'play') {
            setSt(o, 'snore');
            loseLife(t.sx + t.sw / 2, t.sy + t.sh * 0.4, 'Zzz… in slaap!');
          } else if (d >= 1) setSt(o, 'fall');
        }
        if (o.st === 'up' && o.dur && o.t >= o.dur) setSt(o, 'fall');
        if (o.st === 'hit' && o.stT >= (o.type === 'coffee' ? 0.25 : 0.38)) setSt(o, 'fall');
        if (o.st === 'angry' && o.stT >= 0.7) setSt(o, 'fall');
        if (o.st === 'snore' && o.stT >= 1.0) setSt(o, 'fall');
        if (o.st === 'fall' && o.stT >= 0.2) { t.occ = null; t.cool = 0.35; }
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.t -= dt;
        if (p.t <= 0) { parts.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        if (p.k === 'z') { p.vx *= 0.99; } else if (p.k === 'conf') { p.vx += Math.sin(now * 3 + p.r) * 20 * dt; } else { p.vy += 420 * dt; p.vx *= 0.98; }
      }
      for (let i = texts.length - 1; i >= 0; i--) { texts[i].t += dt; if (texts[i].t >= texts[i].m) texts.splice(i, 1); }
      if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
      shake = Math.max(0, shake - dt);
      flash = Math.max(0, flash - dt * 2.5);
      // idle demo on the ready screen
      if (state === 'ready') {
        demoT -= dt;
        if (demoT <= 0) {
          demoT = 0.9;
          const free = tiles.map((t, i) => i).filter((i) => !tiles[i].occ);
          if (free.length > tiles.length - 3) { const i = pick(free); tiles[i].occ = { type: Math.random() < 0.2 ? 'boss' : Math.random() < 0.15 ? 'off' : 'doze', t: 0, st: 'rise', stT: 0, look: null, z: 0, doze: rnd(2.2, 3), dur: rnd(1.6, 2.4) }; tiles[i].occ.look = makeLook(tiles[i].occ.type === 'boss'); }
        }
      }
    }
    let demoT = 0.3, autoSpawn = true;

    /* ---------- theme ---------- */
    function isDark() {
      const th = document.documentElement.dataset.theme;
      if (th === 'dark') return true;
      if (th === 'light') return false;
      try { return matchMedia('(prefers-color-scheme: dark)').matches; } catch (_) { return false; }
    }

    /* ---------- render ---------- */
    function draw() {
      const dark = isDark();
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      let sx = 0, sy = 0;
      if (shake > 0) { sx = rnd(-1, 1) * shake * 18; sy = rnd(-1, 1) * shake * 12; }
      c.save();
      c.translate(sx, sy);
      drawBackdrop(dark);
      for (let i = 0; i < tiles.length; i++) drawTile(tiles[i], i, dark);
      drawParts();
      c.restore();
      if (slowT > 0 && state === 'play') {
        const a = Math.min(1, slowT) * 0.35;
        const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
        g.addColorStop(0, 'rgba(255,200,60,0)'); g.addColorStop(1, 'rgba(255,190,40,' + a + ')');
        c.fillStyle = g; c.fillRect(0, 0, W, H);
      }
      if (flash > 0) { c.fillStyle = 'rgba(' + flashCol + ',' + flash * 0.28 + ')'; c.fillRect(0, 0, W, H); }
      drawHud(dark);
      if (banner && state === 'play') drawBanner();
      if (state === 'ready') drawReady();
      else if (state === 'paused') drawPaused();
      else if (state === 'over') drawOver();
    }
    const FONT = (wt, px) => wt + ' ' + Math.round(px) + 'px Fredoka, Inter, system-ui, sans-serif';

    function drawBackdrop(dark) {
      const g = c.createLinearGradient(0, 0, 0, H);
      if (dark) { g.addColorStop(0, '#191b2b'); g.addColorStop(1, '#232640'); }
      else { g.addColorStop(0, '#eef0fb'); g.addColorStop(1, '#dfe3f5'); }
      c.fillStyle = g;
      c.fillRect(-20, -20, W + 40, H + 40);
      // soft wall pattern: big rounded "window" shapes with a slow parallax drift
      const drift = (now * 6) % 80;
      c.fillStyle = dark ? 'rgba(255,255,255,.025)' : 'rgba(35,64,255,.035)';
      for (let x = -80 + drift; x < W + 80; x += 80) { rr(c, x, geo.hud + 6, 56, H - geo.hud - 12, 28); c.fill(); }
      // desk strip under every laptop row
      for (let r = 0; r < rows; r++) {
        const t = tiles[r * cols];
        if (!t || !t.cell) continue;
        const y = t.ly + t.sh + t.bez * 2 + t.baseH * 0.55;
        c.fillStyle = dark ? 'rgba(0,0,0,.18)' : 'rgba(60,70,120,.07)';
        rr(c, geo.pad * 0.4, y, W - geo.pad * 0.8, t.baseH * 0.9, t.baseH * 0.45); c.fill();
      }
    }

    function drawTile(t, i, dark) {
      const { sx, sy, sw, sh, bez, baseH, lx, ly, lw } = t;
      const o = t.occ;
      const bump = t.bump;
      c.save();
      // squash the whole laptop a touch when tapped
      const pivotY = ly + sh + bez * 2 + baseH;
      c.translate(lx + lw / 2, pivotY);
      c.scale(1 + bump * 0.03, 1 - bump * 0.04);
      c.translate(-(lx + lw / 2), -pivotY);
      // base (keyboard deck)
      const by = ly + sh + bez * 2;
      c.fillStyle = dark ? '#8a90a6' : '#b8bdcc';
      c.beginPath();
      c.moveTo(lx - bez * 1.2, by + baseH * 0.15); c.lineTo(lx + lw + bez * 1.2, by + baseH * 0.15);
      c.lineTo(lx + lw + bez * 2.2, by + baseH); c.lineTo(lx - bez * 2.2, by + baseH); c.closePath(); c.fill();
      c.fillStyle = dark ? '#a9afc3' : '#d5d9e4';
      c.fillRect(lx - bez * 1.2, by, lw + bez * 2.4, baseH * 0.22);
      // key label
      if (state !== 'ready' || true) {
        const kw = baseH * 1.15;
        c.fillStyle = dark ? '#e9ecf5' : '#ffffff';
        rr(c, lx + lw / 2 - kw / 2, by + baseH * 0.28, kw, baseH * 0.62, baseH * 0.16); c.fill();
        c.fillStyle = dark ? '#3a3f55' : '#5b5e69';
        c.font = FONT(700, baseH * 0.5);
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(t.key, lx + lw / 2, by + baseH * 0.61);
      }
      // lid / bezel
      const bossOn = o && o.type === 'boss' && o.st !== 'fall';
      c.fillStyle = dark ? '#0e0f17' : '#262a3a';
      rr(c, lx, ly, lw, sh + bez * 2, bez * 1.6); c.fill();
      if (bossOn) { c.strokeStyle = 'rgba(255,80,80,.85)'; c.lineWidth = Math.max(2, bez * 0.7); rr(c, lx + 1, ly + 1, lw - 2, sh + bez * 2 - 2, bez * 1.6); c.stroke(); }
      // camera dot
      c.fillStyle = o && o.type !== 'off' && o.st !== 'fall' ? '#46b15a' : '#444a60';
      ell(c, lx + lw / 2, ly + bez * 0.5, bez * 0.22, bez * 0.22); c.fill();
      // screen
      c.save();
      rr(c, sx, sy, sw, sh, bez * 0.6);
      c.clip();
      if (!o) drawEmpty(t, dark);
      else drawOcc(t, o);
      c.restore();
      c.restore();
    }

    function drawEmpty(t, dark) {
      const { sx, sy, sw, sh } = t;
      const g = c.createLinearGradient(sx, sy, sx, sy + sh);
      g.addColorStop(0, '#2a2e42'); g.addColorStop(1, '#1d2030');
      c.fillStyle = g; c.fillRect(sx, sy, sw, sh);
      // little sleeping laptop logo
      const u = sw / 100;
      c.globalAlpha = 0.18 + 0.06 * Math.sin(now * 1.5 + t.sx);
      c.fillStyle = '#ffffff';
      rr(c, sx + sw / 2 - 9 * u, sy + sh / 2 - 6 * u, 18 * u, 11 * u, 2 * u); c.fill();
      c.fillRect(sx + sw / 2 - 12 * u, sy + sh / 2 + 6 * u, 24 * u, 2 * u);
      c.globalAlpha = 1;
    }

    function drawOcc(t, o) {
      const { sx, sy, sw, sh } = t;
      const u = sw / 100;
      // vertical position: rise with overshoot, fall back down
      let off;
      if (o.st === 'rise') off = 1 - easeOutBack(o.stT / 0.2);
      else if (o.st === 'fall') off = easeIn(o.stT / 0.2);
      else off = 0;
      let sq = 1;
      if (o.st === 'rise') sq = 1 + Math.sin(clamp(o.stT / 0.2, 0, 1) * Math.PI) * 0.12;
      if (o.st === 'hit') sq = 1 + Math.sin(clamp(o.stT / 0.3, 0, 1) * Math.PI * 2) * 0.14;
      if (o.st === 'angry') sq = 1 + Math.sin(o.stT * 30) * 0.03;
      if (o.type === 'off') {
        c.fillStyle = '#2b2f45'; c.fillRect(sx, sy, sw, sh);
        const wob = o.wob ? Math.sin(o.wob * 20) * o.wob * 4 * u : 0;
        const cy = sy + sh * 0.45 + off * sh;
        c.fillStyle = shade(o.look.shirt, -0.1);
        ell(c, sx + sw / 2 + wob, cy, 15 * u, 15 * u); c.fill();
        c.fillStyle = '#fff';
        c.font = FONT(700, 13 * u); c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(o.look.name.slice(0, 1) + o.look.name.slice(-1).toUpperCase(), sx + sw / 2 + wob, cy + 0.5 * u);
        // crossed camera icon
        const ix = sx + sw * 0.86, iy = sy + sh * 0.14;
        c.fillStyle = 'rgba(255,255,255,.75)';
        rr(c, ix - 5 * u, iy - 3 * u, 7 * u, 6 * u, 1.2 * u); c.fill();
        c.beginPath(); c.moveTo(ix + 2 * u, iy); c.lineTo(ix + 5.5 * u, iy - 2.5 * u); c.lineTo(ix + 5.5 * u, iy + 2.5 * u); c.fill();
        c.strokeStyle = '#ff6b6b'; c.lineWidth = 1.4 * u;
        c.beginPath(); c.moveTo(ix - 6 * u, iy - 4.5 * u); c.lineTo(ix + 6 * u, iy + 4.5 * u); c.stroke();
        nameTag(t, o.look.name + ' (camera uit)', false);
        return;
      }
      if (o.type === 'coffee') {
        const g = c.createLinearGradient(sx, sy, sx, sy + sh);
        g.addColorStop(0, '#3a2a1c'); g.addColorStop(1, '#5a3a22');
        c.fillStyle = g; c.fillRect(sx, sy, sw, sh);
        const cy = sy + sh * 0.55 + off * sh;
        c.save();
        c.translate(sx + sw / 2, cy); c.scale(2 - sq, sq); c.translate(-(sx + sw / 2), -cy);
        drawCup(c, sx + sw / 2, cy, u * 0.95, Math.sin(now * 6) * 0.5 + 0.5, now);
        c.restore();
        nameTag(t, 'Gouden koffie', true);
        return;
      }
      drawRoom(c, sx, sy, sw, sh, o.look);
      const ex = {};
      if (o.type === 'doze') {
        const d = clamp(o.t / o.doze, 0, 1);
        if (o.st === 'hit') { ex.wide = true; }
        else if (o.st === 'snore') { ex.snore = true; ex.lid = 1; ex.nod = 0.6; }
        else {
          ex.lid = clamp((d - 0.12) / 0.8, 0, 1);
          ex.nod = d > 0.35 ? Math.sin(o.t * (3 + d * 3)) * (d - 0.35) * 0.9 : 0;
          ex.yawn = d > 0.55 && d < 0.8 ? Math.sin(((d - 0.55) / 0.25) * Math.PI) : 0;
          ex.look = Math.sin(o.t * 0.9 + sx) * 0.6;
        }
      } else if (o.type === 'boss') {
        ex.look = Math.sin(o.t * 2) * 0.8;
        if (o.st === 'angry') { ex.angry = Math.min(1, o.stT * 3); ex.wide = true; }
      }
      const baseY = sy + sh + off * sh * 1.05;
      c.save();
      c.translate(sx + sw / 2, sy + sh);
      c.scale(2 - sq, sq);
      c.translate(-(sx + sw / 2), -(sy + sh));
      drawPerson(c, sx + sw / 2, baseY, u * (sh / sw > 0.7 ? 1.22 : 1.1), o.look, ex);
      c.restore();
      if (o.type === 'doze' && o.st === 'snore') {
        const k = clamp(o.stT / 0.4, 0, 1);
        const bx = sx + sw * 0.5 - 13 * u, byy = sy + sh * 0.6;
        c.fillStyle = 'rgba(200,235,255,.75)';
        ell(c, bx, byy, (3 + 6 * k + Math.sin(o.stT * 8) * 1) * u, (3 + 6 * k) * u); c.fill();
        c.fillStyle = 'rgba(255,255,255,.9)'; ell(c, bx - 2 * u * k, byy - 2.5 * u * k, 1.6 * u * k, 1.3 * u * k); c.fill();
      }
      if (o.type === 'boss' && o.st === 'angry') {
        c.fillStyle = '#ff4d4d';
        c.font = FONT(700, 22 * u); c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('!', sx + sw * 0.8, sy + sh * 0.25 + Math.sin(o.stT * 20) * u);
      }
      // drowsiness meter (thin bar on the bottom of the video)
      if (o.type === 'doze' && (o.st === 'up' || o.st === 'rise')) {
        const d = clamp(o.t / o.doze, 0, 1);
        c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(sx, sy + sh - 2.6 * u, sw, 2.6 * u);
        c.fillStyle = d < 0.6 ? '#ffc928' : d < 0.85 ? '#ff9f43' : '#ff5b5b';
        c.fillRect(sx, sy + sh - 2.6 * u, sw * d, 2.6 * u);
      }
      nameTag(t, o.look.name, o.type === 'boss');
    }
    function nameTag(t, text, special) {
      const u = t.sw / 100;
      const fs = Math.max(9, 7 * u);
      c.font = '600 ' + Math.round(fs) + 'px Inter, system-ui, sans-serif';
      const w = c.measureText(text).width + fs * 0.9;
      const x = t.sx + 3 * u, y = t.sy + t.sh - fs * 1.55 - 3.5 * u;
      c.fillStyle = special ? (text === 'De baas' ? 'rgba(200,30,45,.92)' : 'rgba(217,148,0,.92)') : 'rgba(10,12,24,.6)';
      rr(c, x, y, w, fs * 1.5, fs * 0.4); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(text, x + fs * 0.45, y + fs * 0.78);
    }

    function drawParts() {
      for (const p of parts) {
        const a = clamp(p.t / p.m, 0, 1);
        c.globalAlpha = p.k === 'z' ? Math.min(1, a * 1.6) * 0.9 : a;
        if (p.k === 'z') {
          c.fillStyle = p.col; c.strokeStyle = 'rgba(30,30,60,.6)'; c.lineWidth = Math.max(1.5, p.s * 0.14);
          c.font = FONT(700, p.s * (1.5 - a * 0.5)); c.textAlign = 'center'; c.textBaseline = 'middle';
          c.strokeText('z', p.x, p.y); c.fillText('z', p.x, p.y);
        } else if (p.k === 'star' || p.k === 'gold') {
          c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.col;
          const r = p.s;
          c.beginPath();
          for (let k = 0; k < 10; k++) { const rad = k % 2 ? r * 0.42 : r; const ang = (k / 10) * Math.PI * 2; c.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad); }
          c.fill(); c.restore();
        } else if (p.k === 'conf') {
          c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.col; c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); c.restore();
        } else {
          c.fillStyle = p.col; ell(c, p.x, p.y, p.s * 0.6, p.s * 0.6); c.fill();
        }
      }
      c.globalAlpha = 1;
      for (const tx of texts) {
        const k = tx.t / tx.m;
        const pop = k < 0.15 ? easeOutBack(k / 0.15) : 1;
        c.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
        const fs = Math.max(14, geo.sw * 0.13) * tx.size * pop;
        c.font = FONT(700, fs); c.textAlign = 'center'; c.textBaseline = 'middle';
        c.lineWidth = Math.max(3, fs * 0.18); c.strokeStyle = 'rgba(20,16,40,.75)'; c.lineJoin = 'round';
        const y = tx.y - k * 26;
        c.strokeText(tx.text, tx.x, y);
        c.fillStyle = tx.col; c.fillText(tx.text, tx.x, y);
      }
      c.globalAlpha = 1;
    }

    function drawHud(dark) {
      const h = geo.hud;
      c.fillStyle = dark ? 'rgba(10,11,20,.55)' : 'rgba(255,255,255,.75)';
      c.fillRect(0, 0, W, h);
      c.fillStyle = dark ? 'rgba(255,255,255,.06)' : 'rgba(20,30,80,.08)';
      c.fillRect(0, h - 1, W, 1);
      const ink = dark ? '#eef0f6' : '#15161b', mut = dark ? '#9ca2b2' : '#5b5e69';
      c.textBaseline = 'middle';
      // recording dot + score
      const blink = state === 'play' ? (Math.sin(now * 5) > 0 ? 1 : 0.35) : 0.35;
      c.fillStyle = 'rgba(255,70,70,' + blink + ')';
      ell(c, geo.pad + 6, h / 2, 5, 5); c.fill();
      c.fillStyle = ink; c.textAlign = 'left';
      c.font = FONT(700, h * 0.5);
      c.fillText(P.fmtNum(score), geo.pad + 18, h / 2 + 1);
      const sw = c.measureText(P.fmtNum(score)).width;
      if (mult > 1 && state === 'play') {
        const x = geo.pad + 26 + sw;
        c.font = FONT(700, h * 0.32);
        const tw = c.measureText('×' + mult).width + 14;
        c.fillStyle = '#ffc928'; rr(c, x, h / 2 - h * 0.22, tw, h * 0.44, h * 0.22); c.fill();
        c.fillStyle = '#3b2a00'; c.textAlign = 'center'; c.fillText('×' + mult, x + tw / 2, h / 2 + 1);
      }
      // lives as hearts
      const hs = h * 0.17;
      const lx0 = W / 2 - hs * 3.3;
      for (let i = 0; i < 3; i++) {
        const x = lx0 + i * hs * 3.3 + hs * 1.6, y = h / 2;
        const on = i < lives;
        c.fillStyle = on ? '#ff5b6e' : (dark ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.12)');
        c.beginPath();
        c.moveTo(x, y + hs * 1.1);
        c.bezierCurveTo(x - hs * 2.2, y - hs * 0.3, x - hs * 1.1, y - hs * 1.7, x, y - hs * 0.6);
        c.bezierCurveTo(x + hs * 1.1, y - hs * 1.7, x + hs * 2.2, y - hs * 0.3, x, y + hs * 1.1);
        c.fill();
      }
      // record
      c.textAlign = 'right';
      c.font = '600 ' + Math.round(h * 0.28) + 'px Inter, system-ui, sans-serif';
      c.fillStyle = mut;
      const best = Math.max(ctx.best || 0, state === 'over' && result ? result.best : 0);
      c.fillText((W < 420 ? 'Record ' : 'Jouw record ') + P.fmtNum(best), W - geo.pad, h / 2 + 1);
    }

    function panel(w, h) {
      const x = (W - w) / 2, y = geo.hud + (H - geo.hud - h) / 2;
      c.fillStyle = 'rgba(8,10,24,.55)';
      c.fillRect(0, geo.hud, W, H - geo.hud);
      c.fillStyle = isDark() ? '#1f2233' : '#ffffff';
      c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 30; c.shadowOffsetY = 10;
      rr(c, x, y, w, h, 22); c.fill();
      c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
      return { x, y };
    }
    function drawBanner() {
      const a = Math.min(1, banner.t * 2);
      c.globalAlpha = a;
      const fs = clamp(W * 0.032, 14, 22);
      c.font = FONT(700, fs);
      const w = c.measureText(banner.text).width + fs * 2;
      const x = W / 2 - w / 2, y = geo.hud + 8;
      c.fillStyle = '#8f5bd6'; rr(c, x, y, w, fs * 1.9, fs); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(banner.text, W / 2, y + fs * 0.98);
      c.globalAlpha = 1;
    }
    function drawReady() {
      const dark = isDark();
      const w = Math.min(W - 24, 470), h = Math.min(H - geo.hud - 20, W < 420 ? 330 : 300);
      const { x, y } = panel(w, h);
      const ink = dark ? '#eef0f6' : '#15161b', mut = dark ? '#9ca2b2' : '#5b5e69';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#8f5bd6'; c.font = FONT(700, clamp(w * 0.085, 24, 36));
      c.fillText('Vergadermol', W / 2, y + h * 0.13);
      c.fillStyle = mut; c.font = '500 ' + Math.round(clamp(w * 0.034, 12, 15)) + 'px Inter, system-ui, sans-serif';
      c.fillText('Houd je collega\'s wakker tijdens de vergadering!', W / 2, y + h * 0.25);
      // legend: three mini faces
      const items = [['doze', 'Tik: wakker!'], ['boss', 'Niet tikken'], ['coffee', 'Bonus']];
      const cw = w / 3;
      items.forEach(([type, label], k) => {
        const cx = x + cw * (k + 0.5), cy = y + h * 0.5;
        const s = Math.min(cw * 0.7, h * 0.26);
        c.save();
        rr(c, cx - s / 2, cy - s * 0.36, s, s * 0.625, 6); c.clip();
        const fake = { sx: cx - s / 2, sy: cy - s * 0.36, sw: s, sh: s * 0.625 };
        const look = legend[type];
        if (type === 'coffee') { c.fillStyle = '#4a3220'; c.fillRect(fake.sx, fake.sy, s, s * 0.625); drawCup(c, cx, fake.sy + fake.sh * 0.55, s / 100 * 0.9, 0.5, now); }
        else { drawRoom(c, fake.sx, fake.sy, s, fake.sh, look); drawPerson(c, cx, fake.sy + fake.sh, s / 100, look, type === 'doze' ? { lid: 0.55 + 0.4 * Math.sin(now * 2) ** 2, nod: Math.sin(now * 3) * 0.3 } : { look: Math.sin(now * 2) }); }
        c.restore();
        c.fillStyle = type === 'boss' ? '#e5484d' : ink;
        c.font = '600 ' + Math.round(clamp(w * 0.032, 11, 14)) + 'px Inter, system-ui, sans-serif';
        c.fillText(label, cx, cy + s * 0.4);
      });
      const pulse = 1 + Math.sin(now * 4) * 0.03;
      c.fillStyle = ink; c.font = FONT(700, clamp(w * 0.042, 14, 19) * pulse);
      c.fillText('Tik of druk op spatie om te starten', W / 2, y + h * 0.8);
      c.fillStyle = mut; c.font = '500 ' + Math.round(clamp(w * 0.028, 10, 13)) + 'px Inter, system-ui, sans-serif';
      c.fillText(cols === 4 ? 'Toetsen: Q W E R · A S D F · Z X C V' : 'Toetsen: Q W E · A S D · Z X C', W / 2, y + h * 0.91);
    }
    const legend = { doze: Object.assign(makeLook(false), { style: 3, glasses: 1, headset: false, beard: false, shirt: '#14b8a6', hair: '#4a2f22', skin: '#dca27a', wall: '#dbeafe', deco: 2 }), boss: makeLook(true) };
    function drawPaused() {
      const dark = isDark();
      const w = Math.min(W - 24, 380), h = 150;
      const { y } = panel(w, h);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = dark ? '#eef0f6' : '#15161b'; c.font = FONT(700, 30);
      c.fillText('Even pauze', W / 2, y + 50);
      c.fillStyle = dark ? '#9ca2b2' : '#5b5e69'; c.font = '500 14px Inter, system-ui, sans-serif';
      c.fillText('Tik of druk op spatie om verder te gaan', W / 2, y + 100);
    }
    let againBtn = null;
    function drawOver() {
      const dark = isDark();
      const w = Math.min(W - 24, 400), h = Math.min(H - geo.hud - 16, 290);
      const { x, y } = panel(w, h);
      const ink = dark ? '#eef0f6' : '#15161b', mut = dark ? '#9ca2b2' : '#5b5e69';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = mut; c.font = '600 ' + Math.round(clamp(w * 0.04, 13, 16)) + 'px Inter, system-ui, sans-serif';
      c.fillText('De vergadering is voorbij', W / 2, y + h * 0.12);
      c.fillStyle = ink; c.font = FONT(700, clamp(w * 0.16, 40, 60));
      c.fillText(P.fmtNum(result ? result.score : score), W / 2, y + h * 0.32);
      if (result && result.record) {
        const s = 1 + Math.sin(now * 5) * 0.04;
        c.font = FONT(700, 18 * s);
        const tw = c.measureText('Nieuw record!').width + 26;
        c.fillStyle = '#ffc928'; rr(c, W / 2 - tw / 2, y + h * 0.47, tw, 30, 15); c.fill();
        c.fillStyle = '#3b2a00'; c.fillText('Nieuw record!', W / 2, y + h * 0.47 + 15.5);
      } else {
        c.fillStyle = mut; c.font = '600 15px Inter, system-ui, sans-serif';
        c.fillText('Jouw record: ' + P.fmtNum(result ? result.best : 0), W / 2, y + h * 0.52);
      }
      c.fillStyle = mut; c.font = '500 ' + Math.round(clamp(w * 0.034, 12, 14)) + 'px Inter, system-ui, sans-serif';
      c.fillText(result ? result.hits + (result.hits === 1 ? ' collega' : ' collega\'s') + ' wakker gehouden · kantoorrecord ' + P.fmtNum(result.office) : '', W / 2, y + h * 0.65);
      const bw = Math.min(w - 60, 220), bh = 48;
      const bx = W / 2 - bw / 2, byy = y + h * 0.76;
      againBtn = { x: bx, y: byy, w: bw, h: bh };
      const ready = now - overAt > 0.6;
      c.globalAlpha = ready ? 1 : 0.5;
      c.fillStyle = '#8f5bd6'; rr(c, bx, byy, bw, bh, 14); c.fill();
      c.fillStyle = '#fff'; c.font = FONT(700, 19);
      c.fillText('Opnieuw', W / 2, byy + bh / 2 + 1);
      c.globalAlpha = 1;
      void x;
    }

    /* ---------- loop ---------- */
    let raf = 0, last = performance.now(), acc = 0;
    const STEP = 1 / 120;
    function frame(ts) {
      raf = requestAnimationFrame(frame);
      let dt = (ts - last) / 1000;
      last = ts;
      if (!(dt > 0)) dt = 0;
      if (dt > 0.1) dt = 0.1;
      if (state === 'paused') { draw(); return; }
      acc += dt;
      while (acc >= STEP) { step(STEP); acc -= STEP; }
      draw();
    }

    /* ---------- input ---------- */
    const live = () => cv.isConnected && !P.isModalOpen();
    function primary() {
      if (state === 'ready') { tiles.forEach((t) => { t.occ = null; }); newGame(); return true; }
      if (state === 'paused') { resume(); return true; }
      if (state === 'over') { if (now - overAt > 0.6) { tiles.forEach((t) => { t.occ = null; }); newGame(); } return true; }
      return false;
    }
    function onPointer(e) {
      if (!live()) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      if (state !== 'play') { primary(); return; }
      const r = cv.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
      for (let i = 0; i < tiles.length; i++) {
        const cl = tiles[i].cell;
        if (x >= cl.x - geo.gap / 2 && x < cl.x + cl.w + geo.gap / 2 && y >= cl.y - geo.gap / 2 && y < cl.y + cl.h + geo.gap / 2) { hitTile(i); return; }
      }
    }
    const CODE_COL = { KeyQ: [0, 0], KeyW: [0, 1], KeyE: [0, 2], KeyR: [0, 3], KeyA: [1, 0], KeyS: [1, 1], KeyD: [1, 2], KeyF: [1, 3], KeyZ: [2, 0], KeyX: [2, 1], KeyC: [2, 2], KeyV: [2, 3],
      Numpad7: [0, 0], Numpad8: [0, 1], Numpad9: [0, 2], Numpad4: [1, 0], Numpad5: [1, 1], Numpad6: [1, 2], Numpad1: [2, 0], Numpad2: [2, 1], Numpad3: [2, 2] };
    function onKey(e) {
      if (!live()) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const code = e.code;
      if (code === 'Space' || e.key === ' ') {
        e.preventDefault();
        if (e.repeat) return;
        if (!primary() && state === 'play') pause();
        return;
      }
      if (e.key === 'Enter') {
        if (state === 'play') return;
        if (t && t.tagName === 'BUTTON' || t && t.tagName === 'A') return;
        e.preventDefault(); primary(); return;
      }
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (state === 'play') { e.preventDefault(); pause(); }
        else if (state === 'paused' && (e.key === 'p' || e.key === 'P')) { e.preventDefault(); resume(); }
        return;
      }
      if (/^Arrow/.test(e.key) && state === 'play') { e.preventDefault(); return; }
      const m = CODE_COL[code];
      if (m && state === 'play') {
        e.preventDefault();
        if (e.repeat) return;
        if (m[1] >= cols) return;
        hitTile(m[0] * cols + m[1]);
      }
    }
    const onBlur = () => pause();
    const onVis = () => { if (document.hidden) pause(); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);
    cv.addEventListener('pointerdown', onPointer);
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    const ro = new ResizeObserver(() => resize());
    ro.observe(el);
    resize();
    raf = requestAnimationFrame(frame);

    wrap._mol = {
      get state() { return state; }, get score() { return score; }, get lives() { return lives; }, get mult() { return mult; }, get cols() { return cols; },
      get tiles() { return tiles; }, get slow() { return slowT; }, get result() { return result; },
      spawn: (type, i) => spawn(type, i), hit: (i) => hitTile(i), step: (s) => { for (let k = 0; k < s * 120; k++) step(1 / 120); },
      setPlay: (t) => { tPlay = t; },
      set auto(v) { autoSpawn = !!v; },
    };
    return {
      destroy() {
        cancelAnimationFrame(raf);
        ro.disconnect();
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('blur', onBlur);
        document.removeEventListener('visibilitychange', onVis);
      },
    };
  }

  const ICON = '<svg viewBox="0 0 64 64">' +
    '<rect x="8" y="12" width="48" height="31" rx="5" fill="#fff"/>' +
    '<rect x="12" y="16" width="40" height="23" rx="2.5" fill="#8f5bd6" opacity=".35"/>' +
    '<circle cx="32" cy="27" r="7.5" fill="#fff"/>' +
    '<path d="M28.6 26.6q1.4 1.2 2.8 0M33.2 26.6q1.4 1.2 2.8 0" stroke="#8f5bd6" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
    '<path d="M22 39q10-9 20 0z" fill="#fff"/>' +
    '<path d="M4 47h56l-4 5H8z" fill="#fff"/>' +
    '<text x="43" y="22" font-family="Arial,sans-serif" font-weight="700" font-size="8" fill="#fff">z</text>' +
    '<text x="47" y="16" font-family="Arial,sans-serif" font-weight="700" font-size="6" fill="#fff">z</text>' +
    '</svg>';

  P.register({
    id: ID,
    name: 'Vergadermol',
    kind: 'arcade',
    tagline: 'Tik je indommelende collega\'s wakker. Niet de baas!',
    color: '#8f5bd6',
    icon: ICON,
    howTo:
      '<p>De vergadering duurt eindeloos en je collega\'s vallen om de beurt in slaap. Houd ze wakker!</p>' +
      '<ul><li><b>Tik of klik</b> op een collega die indommelt (ogen vallen dicht, zzz) om hem of haar wakker te maken.</li>' +
      '<li>Valt iemand helemaal in slaap (snurkbel), dan kost dat een leven.</li>' +
      '<li><b>Niet tikken op de baas</b> (pak, stropdas, rood naambordje): dat kost ook een leven. Camera-uit-schermen doen niets.</li>' +
      '<li>Snel achter elkaar raak geeft een <b>combo</b> tot ×5. De <b>gouden koffie</b> geeft 50 punten en zet alles even in slow-motion.</li>' +
      '<li><b>Toetsenbord</b>: elk scherm heeft een toets: Q W E (R) · A S D (F) · Z X C (V). Spatie start en pauzeert.</li></ul>' +
      '<p>Je hebt drie levens. Het tempo gaat steeds omhoog.</p>',
    mount,
  });
})();
