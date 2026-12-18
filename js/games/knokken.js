/* Knokken — platform fighter for the office. Online via Pauze.net, or offline against bots. */
(function () {
  'use strict';
  const P = window.Pauze;
  const TAU = Math.PI * 2;

  /* =========================================================
     Fighters
     ========================================================= */
  const CHARS = {
    damien: { name: 'Damien', title: 'De Muur', body: '#34466e', head: '#ffb84d', acc: '#e23b3b', hair: 'flat', weight: 1.35, spd: 5.3, air: 4.6, jump: 13.2, jumps: 1, grav: 0.66, fall: 12, reach: 1, power: 1.18, special: 'stamp',
      desc: 'Zwaar en moeilijk weg te slaan. Speciaal: Grondstamp, een schokgolf naar twee kanten (in de lucht eerst een duik).' },
    chris: { name: 'Chris', title: 'De Sprinter', body: '#14916a', head: '#7fe3b8', acc: '#ffd23f', hair: 'spike', weight: 0.86, spd: 7.9, air: 6.3, jump: 13.4, jumps: 2, grav: 0.62, fall: 11, reach: 0.95, power: 0.94, special: 'dash',
      desc: 'Razendsnel met drie sprongen. Speciaal: Sprintstoot, een stormloop dwars door je collega heen.' },
    daniel: { name: 'Daniel', title: 'De Werper', body: '#b8432a', head: '#ffc9a8', acc: '#5a3a1a', hair: 'curly', weight: 1.0, spd: 6.4, air: 5.4, jump: 13.4, jumps: 1, grav: 0.62, fall: 11, reach: 1, power: 1, special: 'beker',
      desc: 'Allrounder. Speciaal: Koffiebeker, gooi een hete beker in een boog.' },
    roderick: { name: 'Roderick', title: 'De Lange Arm', body: '#5b3aa8', head: '#c9b6ff', acc: '#2b2b33', hair: 'part', weight: 1.12, spd: 5.9, air: 5.0, jump: 13.0, jumps: 1, grav: 0.64, fall: 11.5, reach: 1.32, power: 1.05, special: 'laptop',
      desc: 'Het grootste bereik. Speciaal: Laptopmep, traag maar keihard.' },
    kyaro: { name: 'Kyaro', title: 'De Vlieger', body: '#1d6fd8', head: '#9fd0ff', acc: '#ff7a2f', hair: 'cap', weight: 0.92, spd: 6.8, air: 6.0, jump: 13.6, jumps: 2, grav: 0.5, fall: 9.5, reach: 1, power: 0.97, special: 'duik',
      desc: 'Zweeft lang en springt drie keer. Speciaal: Duikvlucht, een schuine trap vanuit de lucht.' },
    niru: { name: 'Niru', title: 'De Spiegel', body: '#c2307a', head: '#ffb3d6', acc: '#1e1e28', hair: 'bun', weight: 0.96, spd: 6.6, air: 5.5, jump: 13.4, jumps: 1, grav: 0.62, fall: 11, reach: 1.05, power: 1, special: 'tegen',
      desc: 'Technisch. Speciaal: Tegenzet, word je op het juiste moment geraakt dan sla je dubbel zo hard terug.' },
  };
  const CHAR_KEYS = Object.keys(CHARS);

  /* Moves: s startup, a active, r recovery (frames @60Hz); b hitbox [x,y,w,h] relative to feet, facing right;
     d damage, kb base knockback, kg growth per damage %, an launch angle (deg, 90 = up, negative = down). */
  const MOVES = {
    jab: { s: 3, a: 4, r: 9, b: [12, -80, 48, 26], d: 4, kb: 5, kg: 0.09, an: 35, pose: 'f' },
    ftilt: { s: 6, a: 4, r: 14, b: [14, -70, 62, 30], d: 7, kb: 6, kg: 0.15, an: 32, pose: 'f' },
    utilt: { s: 5, a: 6, r: 14, b: [-30, -146, 60, 58], d: 6, kb: 6.5, kg: 0.14, an: 88, pose: 'u' },
    dtilt: { s: 5, a: 4, r: 12, b: [8, -30, 66, 30], d: 6, kb: 5.5, kg: 0.12, an: 20, pose: 'd' },
    nair: { s: 4, a: 9, r: 12, b: [-44, -100, 88, 86], d: 6, kb: 5, kg: 0.12, an: 42, pose: 'n', air: 1 },
    fair: { s: 6, a: 5, r: 14, b: [12, -84, 60, 44], d: 8, kb: 6, kg: 0.16, an: 36, pose: 'f', air: 1 },
    uair: { s: 5, a: 5, r: 12, b: [-34, -150, 68, 58], d: 7, kb: 6, kg: 0.15, an: 86, pose: 'u', air: 1 },
    dair: { s: 8, a: 6, r: 16, b: [-24, -16, 48, 42], d: 9, kb: 5, kg: 0.15, an: -72, pose: 'dk', air: 1 },
    fsmash: { s: 12, a: 5, r: 24, b: [14, -82, 80, 44], d: 13, kb: 8, kg: 0.27, an: 36, ch: 1, pose: 'F' },
    usmash: { s: 10, a: 6, r: 24, b: [-38, -166, 76, 78], d: 12, kb: 8, kg: 0.25, an: 86, ch: 1, pose: 'U' },
    dsmash: { s: 10, a: 5, r: 24, b: [-84, -32, 168, 32], d: 11, kb: 7, kg: 0.24, an: 22, ch: 1, two: 1, pose: 'D' },
    fheavy: { s: 10, a: 5, r: 20, b: [12, -88, 72, 52], d: 11, kb: 7, kg: 0.23, an: 40, pose: 'F', air: 1 },
    uheavy: { s: 9, a: 6, r: 18, b: [-40, -160, 80, 72], d: 11, kb: 7, kg: 0.22, an: 84, pose: 'U', air: 1 },
    dheavy: { s: 10, a: 10, r: 18, b: [-26, -14, 52, 52], d: 12, kb: 6, kg: 0.2, an: -68, pose: 'dk', air: 1 },
    recover: { s: 3, a: 13, r: 2, b: [-34, -120, 68, 118], d: 5, kb: 6, kg: 0.07, an: 82, pose: 'u', helpless: 1 },
    stamp: { s: 14, a: 6, r: 18, b: [-125, -46, 250, 46], d: 13, kb: 9, kg: 0.24, an: 62, two: 1, pose: 'S', cd: 80 },
    dash: { s: 4, a: 13, r: 14, b: [6, -88, 54, 70], d: 9, kb: 7, kg: 0.18, an: 30, pose: 'R', cd: 60 },
    beker: { s: 8, a: 1, r: 16, b: null, d: 8, kb: 6, kg: 0.15, an: 40, pose: 'T', cd: 45 },
    laptop: { s: 16, a: 6, r: 20, b: [10, -122, 128, 100], d: 16, kb: 10, kg: 0.29, an: 40, pose: 'L', cd: 80 },
    duik: { s: 6, a: 40, r: 10, b: [-6, -48, 58, 48], d: 11, kb: 8, kg: 0.2, an: 30, pose: 'K', cd: 70 },
    tegen: { s: 3, a: 26, r: 22, b: null, d: 0, kb: 0, kg: 0, an: 0, pose: 'C', cd: 70 },
  };
  const MOVE_KEYS = Object.keys(MOVES);
  const MOVE_IX = Object.fromEntries(MOVE_KEYS.map((k, i) => [k, i]));

  /* =========================================================
     Arenas (world units, y grows downward, 0 = main floor)
     ========================================================= */
  const STAGES = {
    zaal: { name: 'Vergaderzaal', sky: ['#20325c', '#3e5c9a'],
      plats: [{ x: -520, y: 0, w: 1040, h: 80 }, { x: -400, y: -185, w: 230, h: 14, soft: 1 }, { x: 170, y: -185, w: 230, h: 14, soft: 1 }, { x: -115, y: -350, w: 230, h: 14, soft: 1 }],
      blast: { l: -1300, r: 1300, t: -1050, b: 680 }, spawn: [-300, 300, -110, 110, -430, 430] },
    dak: { name: 'Dakterras', sky: ['#ff9a6b', '#ffd59a'],
      plats: [{ x: -780, y: 0, w: 520, h: 100 }, { x: 260, y: 0, w: 520, h: 100 }, { x: -130, y: -160, w: 260, h: 14, soft: 1, mv: { ax: 300, per: 480 } }, { x: -660, y: -230, w: 200, h: 14, soft: 1 }, { x: 460, y: -230, w: 200, h: 14, soft: 1 }],
      blast: { l: -1550, r: 1550, t: -1100, b: 680 }, spawn: [-560, 560, -400, 400, -700, 700] },
    kantine: { name: 'Kantine', sky: ['#1c4a3c', '#3f8a6a'],
      plats: [{ x: -660, y: 0, w: 1320, h: 80 }, { x: -540, y: -135, w: 210, h: 14, soft: 1 }, { x: -105, y: -135, w: 210, h: 14, soft: 1 }, { x: 330, y: -135, w: 210, h: 14, soft: 1 }, { x: -330, y: -295, w: 210, h: 14, soft: 1 }, { x: 120, y: -295, w: 210, h: 14, soft: 1 }],
      blast: { l: -1420, r: 1420, t: -1050, b: 680 }, spawn: [-380, 380, -150, 150, -560, 560] },
  };
  const STAGE_KEYS = Object.keys(STAGES);
  const HURT_W = 20, HURT_H = 112;
  const MAX_FIGHTERS = 6;

  /* =========================================================
     Drawing helpers
     ========================================================= */
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
  const imgCache = new Map();
  function img(url) {
    if (!url) return null;
    let i = imgCache.get(url);
    if (!i) { i = new Image(); i.src = url; imgCache.set(url, i); }
    return i.complete && i.naturalWidth ? i : null;
  }

  function drawHead(c, ch, x, y, r, face, photo, mood) {
    c.save();
    c.translate(x, y);
    const im = img(photo);
    if (im) {
      c.beginPath(); c.arc(0, 0, r, 0, TAU); c.save(); c.clip();
      c.drawImage(im, -r, -r, r * 2, r * 2); c.restore();
      c.lineWidth = r * 0.16; c.strokeStyle = ch.body; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
      c.restore();
      return;
    }
    c.scale(face, 1);
    // hair behind
    c.fillStyle = ch.acc;
    if (ch.hair === 'bun') { c.beginPath(); c.arc(-r * 0.55, -r * 0.85, r * 0.42, 0, TAU); c.fill(); }
    c.fillStyle = ch.head;
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.lineWidth = r * 0.1; c.strokeStyle = shade(ch.head, -0.35); c.stroke();
    // face
    const ex = r * 0.18, ey = -r * 0.05;
    c.fillStyle = '#fff';
    c.beginPath(); c.ellipse(ex, ey, r * 0.2, r * 0.25, 0, 0, TAU); c.ellipse(ex + r * 0.48, ey, r * 0.17, r * 0.23, 0, 0, TAU); c.fill();
    c.fillStyle = '#1a1a22';
    const pd = mood === 'hurt' ? 0 : r * 0.07;
    if (mood === 'hurt') {
      c.lineWidth = r * 0.08; c.strokeStyle = '#1a1a22';
      for (const cx of [ex, ex + r * 0.48]) { c.beginPath(); c.moveTo(cx - r * 0.1, ey - r * 0.1); c.lineTo(cx + r * 0.1, ey + r * 0.1); c.moveTo(cx + r * 0.1, ey - r * 0.1); c.lineTo(cx - r * 0.1, ey + r * 0.1); c.stroke(); }
    } else {
      c.beginPath(); c.arc(ex + pd, ey + r * 0.03, r * 0.1, 0, TAU); c.arc(ex + r * 0.48 + pd, ey + r * 0.03, r * 0.09, 0, TAU); c.fill();
    }
    // brows
    c.lineWidth = r * 0.09; c.strokeStyle = shade(ch.head, -0.6); c.lineCap = 'round';
    const ang = mood === 'atk' ? 0.35 : 0;
    c.beginPath(); c.moveTo(ex - r * 0.16, ey - r * 0.36 - ang * r * 0.2); c.lineTo(ex + r * 0.16, ey - r * 0.34 + ang * r * 0.2);
    c.moveTo(ex + r * 0.34, ey - r * 0.34 + ang * r * 0.2); c.lineTo(ex + r * 0.64, ey - r * 0.36 - ang * r * 0.2); c.stroke();
    // mouth
    c.strokeStyle = '#1a1a22'; c.lineWidth = r * 0.08;
    c.beginPath();
    if (mood === 'atk') { c.fillStyle = '#1a1a22'; c.ellipse(ex + r * 0.26, r * 0.45, r * 0.15, r * 0.12, 0, 0, TAU); c.fill(); }
    else if (mood === 'hurt') { c.ellipse(ex + r * 0.26, r * 0.47, r * 0.12, r * 0.08, 0, 0, TAU); c.stroke(); }
    else { c.arc(ex + r * 0.26, r * 0.3, r * 0.2, 0.25, Math.PI - 0.25); c.stroke(); }
    // hair / hats
    c.fillStyle = ch.acc; c.strokeStyle = ch.acc;
    switch (ch.hair) {
      case 'flat': rr(c, -r * 0.95, -r * 1.15, r * 1.9, r * 0.6, r * 0.15); c.fill(); break;
      case 'spike':
        c.beginPath(); c.moveTo(-r, -r * 0.45);
        for (let i = 0; i < 5; i++) { c.lineTo(-r + (i + 0.5) * r * 0.4, -r * 1.45 + (i % 2) * r * 0.2); c.lineTo(-r + (i + 1) * r * 0.4, -r * 0.7); }
        c.closePath(); c.fill();
        c.fillStyle = '#fff'; c.fillRect(-r * 0.98, -r * 0.62, r * 1.96, r * 0.2); break;
      case 'curly': for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-r * 0.8 + i * r * 0.32, -r * 0.82 - (i % 2) * r * 0.12, r * 0.3, 0, TAU); c.fill(); } break;
      case 'part':
        c.beginPath(); c.moveTo(-r * 0.98, -r * 0.2); c.quadraticCurveTo(-r, -r * 1.2, 0, -r * 1.08); c.quadraticCurveTo(r * 0.9, -r * 1.05, r * 0.95, -r * 0.45);
        c.quadraticCurveTo(r * 0.2, -r * 0.95, -r * 0.1, -r * 0.62); c.quadraticCurveTo(-r * 0.5, -r * 0.6, -r * 0.98, -r * 0.2); c.fill();
        c.lineWidth = r * 0.07; c.strokeStyle = '#222';
        c.beginPath(); c.arc(ex, ey, r * 0.27, 0, TAU); c.moveTo(ex + r * 0.75, ey); c.arc(ex + r * 0.48, ey, r * 0.27, 0, TAU); c.moveTo(ex + r * 0.27, ey); c.lineTo(ex + r * 0.21, ey); c.stroke(); break;
      case 'cap':
        c.beginPath(); c.arc(0, -r * 0.3, r * 0.98, Math.PI, 0); c.fill();
        rr(c, 0, -r * 0.45, r * 1.45, r * 0.22, r * 0.1); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(-r * 0.1, -r * 0.85, r * 0.13, 0, TAU); c.fill(); break;
      case 'bun':
        c.beginPath(); c.arc(0, -r * 0.2, r * 1.02, Math.PI * 1.05, Math.PI * 1.95); c.lineTo(r * 0.2, -r * 0.6); c.closePath(); c.fill();
        c.lineWidth = r * 0.14; c.strokeStyle = '#2a2a34';
        c.beginPath(); c.arc(0, 0, r * 1.12, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
        c.fillStyle = '#2a2a34'; rr(c, -r * 1.2, -r * 0.25, r * 0.3, r * 0.55, r * 0.1); c.fill();
        c.lineWidth = r * 0.07; c.beginPath(); c.moveTo(-r * 1.05, r * 0.25); c.quadraticCurveTo(-r * 0.6, r * 0.75, r * 0.05, r * 0.65); c.stroke(); break;
    }
    c.restore();
  }

  // pose → limb angles (radians from straight down; positive = towards facing direction)
  function pose(f, tick) {
    const s = f.code, k = f.mvKey, m = k && MOVES[k];
    const run = Math.sin(tick * 0.32);
    let L1 = 0.12, L2 = -0.12, A1 = 0.3, A2 = -0.3, lean = 0, ext = 0, item = null;
    if (s === 1) { L1 = run * 0.75; L2 = -run * 0.75; A1 = -run * 0.7; A2 = run * 0.7; lean = 0.12; }
    else if (s === 2 || s === 6) { L1 = 0.5; L2 = -0.25; A1 = 2.2; A2 = -1.8; if (s === 6) lean = Math.sin(tick * 0.4) * 0.15; }
    else if (s === 4) { L1 = 0.8 + Math.sin(tick * 0.8) * 0.4; L2 = -0.6; A1 = 2.6 + Math.sin(tick * 0.9) * 0.5; A2 = -2.4; lean = -0.3; }
    else if (s === 5) { L1 = 0.9; L2 = -0.9; A1 = 1.0; A2 = -1.0; lean = 0.35; }
    else if (s === 0) { const b = Math.sin(tick * 0.07) * 0.08; A1 += b; A2 -= b; }
    if (m && (s === 3 || s === 8)) {
      const t = f.mvT, act = t > m.s && t <= m.s + m.a, wind = t <= m.s;
      const pz = m.pose;
      if (pz === 'f' || pz === 'F') { A1 = wind ? -0.7 : act ? Math.PI / 2 : 1.2; A2 = -0.6; lean = act ? 0.25 : -0.15; ext = act ? (pz === 'F' ? 1.35 : 1.15) : 1; }
      else if (pz === 'u' || pz === 'U') { A1 = wind ? 0.6 : act ? Math.PI * 0.97 : 2.2; A2 = act && pz === 'U' ? -Math.PI * 0.95 : -0.5; ext = act ? 1.15 : 1; }
      else if (pz === 'd' || pz === 'D') { L1 = act ? 1.25 : 0.4; L2 = pz === 'D' && act ? -1.25 : -0.3; A1 = 0.8; A2 = -0.8; lean = -0.1; }
      else if (pz === 'n') { L1 = 1.1; L2 = -1.1; A1 = 1.9; A2 = -1.9; lean = (t * 0.5) % TAU; }
      else if (pz === 'dk') { L1 = 0.15; L2 = -0.15; A1 = 2.4; A2 = -2.4; }
      else if (pz === 'S') { A1 = wind ? 2.9 : 0.9; A2 = wind ? -2.9 : -0.9; L1 = 0.6; L2 = -0.6; }
      else if (pz === 'R') { lean = 0.55; A1 = Math.PI / 2; A2 = -1.2; L1 = 1.0; L2 = -0.8; }
      else if (pz === 'T') { A1 = wind ? -2.4 : 1.9; A2 = -0.5; item = wind ? 'mug' : null; }
      else if (pz === 'L') { A1 = wind ? -2.6 : act ? 1.5 : 0.9; A2 = -0.4; item = 'laptop'; lean = act ? 0.3 : -0.25; }
      else if (pz === 'K') { L1 = 1.6; L2 = -0.3; A1 = 2.2; A2 = -2.4; lean = 0.25; }
      else if (pz === 'C') { A1 = 2.6; A2 = 2.1; item = act ? 'glow' : null; }
    }
    return { L1, L2, A1, A2, lean, ext, item };
  }

  function drawFighter(c, f, tick, photo) {
    const ch = CHARS[f.ch] || CHARS.daniel;
    const p = pose(f, tick + f.seed);
    c.save();
    c.translate(f.x, f.y);
    if (f.inv > 0 && !f.dead && Math.floor(tick / 4) % 2) c.globalAlpha = 0.45;
    if (f.code === 5) c.globalAlpha = 0.5;
    const face = f.face;
    c.scale(face, 1);
    const tilt = f.code === 4 ? Math.max(-0.9, Math.min(0.9, -f.vx * 0.03)) * face : p.lean;
    c.rotate(tilt * 0.6);
    const body = ch.body, dark = shade(body, -0.35);
    c.lineCap = 'round'; c.lineJoin = 'round';
    const limb = (x, y, a, len, w, col) => { const ex = x + Math.sin(a) * len, ey = y + Math.cos(a) * len; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke(); return [ex, ey]; };
    // back limbs
    limb(-4, -66, p.A2, 30, 10, dark);
    limb(-6, -36, p.L2, 36, 12, '#2a2a36');
    // torso
    c.fillStyle = body; rr(c, -18, -76, 36, 46, 12); c.fill();
    // accessory on torso
    if (ch.hair === 'flat') { c.fillStyle = ch.acc; c.beginPath(); c.moveTo(4, -72); c.lineTo(10, -72); c.lineTo(11, -44); c.lineTo(7, -38); c.lineTo(3, -44); c.closePath(); c.fill(); }
    else if (ch.hair === 'curly') { c.fillStyle = '#fff'; rr(c, 0, -62, 12, 12, 3); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(13, -56, 4, -1.2, 1.2); c.stroke(); }
    else if (ch.hair === 'cap') { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(2, -72); c.lineTo(0, -58); c.moveTo(12, -72); c.lineTo(13, -58); c.stroke(); }
    else if (ch.hair === 'spike') { c.fillStyle = ch.acc; c.fillRect(-18, -50, 36, 6); }
    else if (ch.hair === 'part') { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-2, -76); c.lineTo(8, -60); c.lineTo(16, -76); c.closePath(); c.fill(); }
    else if (ch.hair === 'bun') { c.fillStyle = shade(body, 0.25); rr(c, -14, -50, 28, 8, 3); c.fill(); }
    // front limbs
    limb(6, -36, p.L1, 36, 12, '#2a2a36');
    const hand = limb(4, -66, p.A1, 30 * p.ext, 11, body);
    c.fillStyle = ch.head; c.beginPath(); c.arc(hand[0], hand[1], 7, 0, TAU); c.fill();
    if (p.item === 'mug') { c.fillStyle = '#fff'; rr(c, hand[0] - 7, hand[1] - 16, 14, 16, 3); c.fill(); c.fillStyle = '#6b3b1b'; c.fillRect(hand[0] - 5, hand[1] - 14, 10, 4); }
    if (p.item === 'laptop') { c.save(); c.translate(hand[0], hand[1]); c.rotate(-p.A1 + Math.PI / 2); c.fillStyle = '#9aa3b5'; rr(c, -4, -38, 10, 46, 3); c.fill(); c.fillStyle = '#4b5b7c'; rr(c, -2, -35, 6, 40, 2); c.fill(); c.restore(); }
    if (p.item === 'glow') { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; c.beginPath(); c.arc(0, -60, 58 + Math.sin(tick * 0.6) * 4, 0, TAU); c.stroke(); }
    c.restore();
    // head (separate so photos are not mirrored)
    const hx = f.x + Math.sin(tilt * 0.6) * 90 * face, hy = f.y - 96 + (1 - Math.cos(tilt * 0.6)) * 40;
    const mood = f.code === 4 ? 'hurt' : (f.code === 3 || f.code === 8) ? 'atk' : '';
    c.save();
    if (f.inv > 0 && !f.dead && Math.floor(tick / 4) % 2) c.globalAlpha = 0.45;
    if (f.code === 5) c.globalAlpha = 0.5;
    drawHead(c, ch, hx, hy, 23, face, photo, mood);
    c.restore();
    if (f.flash > 0) { c.save(); c.globalAlpha = Math.min(0.7, f.flash / 10); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(f.x, f.y - 60, 34, 62, 0, 0, TAU); c.fill(); c.restore(); }
  }

  /* =========================================================
     Register
     ========================================================= */
  const ICON = '<svg viewBox="0 0 64 64"><path d="M32 4l6 13 14-6-5 14 13 6-13 6 5 14-14-6-6 13-6-13-14 6 5-14L4 37l13-6-5-14 14 6z" fill="#fff" opacity=".28"/><rect x="18" y="22" width="28" height="22" rx="8" fill="#fff"/><path d="M22 22v-4a4 4 0 0 1 8 0v4M30 22v-5a4 4 0 0 1 8 0v5M38 22v-3a4 4 0 0 1 8 0v8" fill="#fff"/><rect x="22" y="44" width="20" height="8" rx="3" fill="#fff" opacity=".85"/></svg>';

  P.register({
    id: 'knokken',
    name: 'Knokken',
    kind: 'arcade',
    wide: true,
    tagline: 'Mep je collega’s van het platform. Online of tegen bots.',
    color: '#e0435c',
    icon: ICON,
    howTo: '<p>Een vechtspel voor 2 tot 6 spelers. Hoe meer schade iemand heeft (het percentage), hoe verder hij wegvliegt. Sla iedereen buiten beeld. Wie als laatste nog levens heeft, wint.</p>' +
      '<ul><li><b>Lopen</b>: A/D of ←/→ · <b>Springen</b>: W, ↑ of spatie (in de lucht nog een keer)</li>' +
      '<li><b>Lichte aanval</b>: J of Z · houd ↑ of ↓ vast voor een andere aanval</li>' +
      '<li><b>Zware aanval</b>: K of X · ingedrukt houden laadt hem op</li>' +
      '<li><b>Speciaal</b>: L of C · met ↑ erbij: <b>herstelsprong</b> omhoog (1× per sprong)</li>' +
      '<li><b>Ontwijken</b>: Shift of V · met een richting rol of schiet je weg</li>' +
      '<li>↓ op een dun platform: erdoorheen zakken. ↓ in de lucht: sneller vallen. Esc: menu.</li>' +
      '<li>Een controller werkt ook (A springen, X licht, Y zwaar, B speciaal, schouderknop ontwijken).</li></ul>' +
      '<p><b>Online:</b> kies dezelfde kamernaam als je collega’s. De eerste in de kamer is de host en start het potje (en kan bots toevoegen).</p>',

    mount(el, ctx) {
      injectCss();
      const me = ctx.player();
      let myChar = localStorage.getItem('pz:knok:char');
      if (!CHARS[myChar]) myChar = CHAR_KEYS[Math.floor(Math.random() * CHAR_KEYS.length)];
      let usePhoto = localStorage.getItem('pz:knok:photo') !== '0';
      const myPhoto = () => (usePhoto && me.photo ? me.photo : null);
      const offline = { bots: 2, lv: 2, stage: 'zaal', stocks: 3 };
      try { Object.assign(offline, JSON.parse(localStorage.getItem('pz:knok:off') || '{}')); } catch {}

      el.innerHTML = '<div class="pz-knok"><canvas></canvas><div class="kk-ov"></div></div>';
      const root = el.firstChild, cv = root.querySelector('canvas'), ov = root.querySelector('.kk-ov');
      const c = cv.getContext('2d');
      let W = 800, H = 450, dpr = 1;
      const ro = new ResizeObserver(() => {
        W = Math.max(300, root.clientWidth); H = Math.round(Math.min(W * (W < 640 ? 0.75 : 9 / 16), Math.max(400, window.innerHeight - 170)));
        dpr = Math.min(2, window.devicePixelRatio || 1);
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        cv.style.height = H + 'px'; root.style.height = H + 'px';
      });
      ro.observe(root);

      /* ---------- game state ---------- */
      let screen = 'menu'; // menu | lobby | match | results
      let G = null; // current match
      let room = null, peers = [], roomCode = '', roomStatus = '', joinT = 0, hostCfg = { bots: 0, lv: 2, stage: 'zaal', stocks: 3 };
      let tick = 0, paused = false, shake = 0;
      const fx = [];
      const cam = { x: 0, y: -150, z: 0.6 };

      /* ---------- input ---------- */
      const keys = new Set();
      const pressed = new Set();
      const KEYMAP = { KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', Space: 'jump',
        KeyJ: 'light', KeyZ: 'light', KeyK: 'heavy', KeyX: 'heavy', KeyL: 'special', KeyC: 'special', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyV: 'dodge' };
      const typing = () => { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'SELECT' || a.tagName === 'TEXTAREA'); };
      function onKey(e) {
        if (!root.isConnected || P.isModalOpen() || typing()) return;
        if (e.key === 'Escape' && e.type === 'keydown' && screen === 'match') { togglePause(); e.preventDefault(); return; }
        const a = KEYMAP[e.code];
        if (!a || screen !== 'match') return;
        e.preventDefault();
        if (e.type === 'keydown') { if (!e.repeat) { pressed.add(a); if (a === 'u') pressed.add('jumpU'); if (a === 'd') pressed.add('down'); } keys.add(a); }
        else keys.delete(a);
      }
      const onBlur = () => { keys.clear(); if (screen === 'match' && G && G.offline && !paused) togglePause(); };
      const onVis = () => { if (document.hidden) onBlur(); };
      document.addEventListener('keydown', onKey);
      document.addEventListener('keyup', onKey);
      window.addEventListener('blur', onBlur);
      document.addEventListener('visibilitychange', onVis);
      let padPrev = [];
      function readPad(inp) {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        const gp = pads && [...pads].find(Boolean);
        if (!gp) return;
        const b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
        const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
        if (ax < -0.4 || b(14)) inp.l = true;
        if (ax > 0.4 || b(15)) inp.r = true;
        if (ay < -0.5 || b(12)) inp.u = true;
        if (ay > 0.5 || b(13)) inp.d = true;
        const now = [b(0), b(2), b(3), b(1), b(4) || b(5) || b(6) || b(7), ay > 0.5 || b(13)];
        if (now[0] && !padPrev[0]) inp.jump = true;
        if (now[1] && !padPrev[1]) inp.light = true;
        if (now[2] && !padPrev[2]) inp.heavy = true;
        if (now[2]) inp.heavyHeld = true;
        if (now[3] && !padPrev[3]) inp.special = true;
        if (now[4] && !padPrev[4]) inp.dodge = true;
        if (now[5] && !padPrev[5]) inp.down = true;
        padPrev = now;
      }
      let buffer = {}; // action -> frames left
      function humanInput() {
        const inp = { l: keys.has('l'), r: keys.has('r'), u: keys.has('u'), d: keys.has('d'), heavyHeld: keys.has('heavy') };
        for (const a of ['jump', 'light', 'heavy', 'special', 'dodge', 'down']) if (pressed.has(a)) buffer[a] = 7;
        if (pressed.has('jumpU')) buffer.jump = 7;
        pressed.clear();
        readPad(inp);
        for (const a of ['jump', 'light', 'heavy', 'special', 'dodge', 'down']) if (inp[a]) buffer[a] = 7;
        for (const a in buffer) { if (buffer[a] > 0) { inp[a] = true; buffer[a]--; } }
        return inp;
      }
      let consumer = null; // the fighter currently reading human input
      function consume(a) { if (consumer && consumer.id === me.id) buffer[a] = 0; }

      /* ---------- fighters ---------- */
      function newFighter(o) {
        return { id: o.id, name: o.name, ch: CHARS[o.ch] ? o.ch : 'daniel', uid: o.uid || null, ph: !!o.ph, bot: !!o.bot, lv: o.lv || 2, owner: o.owner, local: o.owner === myId(),
          x: o.x || 0, y: o.y || -40, vx: 0, vy: 0, face: (o.x || 0) > 0 ? -1 : 1, ground: null, jumps: 1, upUsed: false, airDodged: false, helpless: false,
          dmg: 0, stocks: o.stocks || 3, dead: false, out: false, gone: false, respawn: 0, inv: 90, stun: 0, freeze: 0, lag: 0, dodge: 0, dcd: 0, cd: 0, drop: 0, ff: false, flash: 0,
          atk: null, code: 0, mvKey: null, mvT: 0, kos: 0, falls: 0, dmgDone: 0, lastHit: null, outAt: 0, seed: Math.random() * 100,
          tx: o.x || 0, ty: o.y || -40, age: 0, bot_t: 0, bot_inp: {} };
      }
      const myId = () => me.id;
      function fighterPhoto(f) {
        if (f.bot || !f.ph) return null;
        if (f.id === me.id) return myPhoto();
        return ctx.photoOf(f.uid);
      }
      const chr = (f) => CHARS[f.ch];

      /* ---------- match setup ---------- */
      function makeMatch(cfg) {
        const st = STAGES[cfg.stage] || STAGES.zaal;
        const plats = st.plats.map((p) => Object.assign({ x0: p.x, dx: 0 }, p));
        const g = { cfg, st, plats, fighters: [], frame: 0, start: 180, limit: 60 * 60 * 4, ended: false, offline: !!cfg.offline, projs: [], rprojs: new Map(), result: null, outCount: 0, lastSend: 0 };
        cfg.roster.forEach((r, i) => {
          const f = newFighter(Object.assign({}, r, { x: st.spawn[i % st.spawn.length], y: -40, stocks: cfg.stocks }));
          f.face = f.x > 0 ? -1 : 1;
          f.tx = f.x; f.ty = f.y;
          g.fighters.push(f);
        });
        return g;
      }
      function startOffline() {
        const roster = [{ id: me.id, name: me.name, ch: myChar, uid: me.uid, ph: !!myPhoto(), owner: me.id }];
        const pool = CHAR_KEYS.filter((k) => k !== myChar);
        for (let i = 0; i < offline.bots; i++) {
          const ch = pool.splice(Math.floor(Math.random() * pool.length), 1)[0] || CHAR_KEYS[i];
          roster.push({ id: 'bot' + i, name: CHARS[ch].name + ' (bot)', ch, bot: 1, lv: offline.lv, owner: me.id });
        }
        G = makeMatch({ stage: offline.stage === 'random' ? STAGE_KEYS[Math.floor(Math.random() * STAGE_KEYS.length)] : offline.stage, stocks: offline.stocks, roster, offline: true });
        beginMatch();
      }
      function beginMatch() {
        screen = 'match'; paused = false; keys.clear(); pressed.clear(); buffer = {}; fx.length = 0;
        ov.innerHTML = ''; ov.hidden = true;
        cam.x = 0; cam.y = -150;
        if (room) room.setMeta(metaNow());
        cv.focus && cv.focus();
      }

      /* ---------- simulation ---------- */
      function platsUpdate(g) {
        for (const p of g.plats) if (p.mv) { const nx = p.x0 + Math.sin(g.frame * TAU / p.mv.per) * p.mv.ax; p.dx = nx - p.x; p.x = nx; }
      }
      function startMove(f, key) {
        const m = MOVES[key];
        f.atk = { k: key, m, t: 0, hit: new Set(), chg: 1, cf: 0, charging: !!m.ch, landed: false };
        if (m.cd) f.cd = m.cd;
        if (key === 'recover') { f.upUsed = true; f.vy = Math.min(f.vy, -2); }
        if (key === 'duik' && f.ground) { f.vy = -11; f.ground = null; }
        if (f.ground && key !== 'dash') f.vx *= 0.3;
      }
      function control(f, inp) {
        const c = chr(f), gnd = !!f.ground;
        const dirX = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
        if (f.helpless) {
          if (dirX) f.vx += dirX * 0.35; if (Math.abs(f.vx) > c.air * 0.8) f.vx *= 0.95;
          if (!gnd && inp.d && f.vy > -2) f.ff = true;
          return;
        }
        if (inp.dodge && f.dcd <= 0 && (gnd || !f.airDodged)) {
          consume('dodge');
          f.dodge = 22; f.dcd = 48;
          if (gnd) f.vx = dirX * 11;
          else { f.airDodged = true; const dy = inp.u ? -1 : inp.d ? 1 : 0; const n = Math.hypot(dirX, dy) || 1; f.vx = dirX / n * 10; f.vy = dy / n * 10; if (!dirX && !dy) f.vy = 0; }
          return;
        }
        if (inp.special) {
          if (inp.u && !f.upUsed) { consume('special'); if (dirX) f.face = dirX; startMove(f, 'recover'); return; }
          if (!inp.u && f.cd <= 0) { consume('special'); if (dirX) f.face = dirX; startMove(f, c.special); return; }
        }
        if (inp.heavy) {
          consume('heavy');
          if (gnd && dirX) f.face = dirX;
          startMove(f, gnd ? (inp.u ? 'usmash' : inp.d ? 'dsmash' : 'fsmash') : (inp.u ? 'uheavy' : inp.d ? 'dheavy' : 'fheavy'));
          return;
        }
        if (inp.light) {
          consume('light');
          if (gnd && dirX) f.face = dirX;
          startMove(f, gnd ? (inp.u ? 'utilt' : inp.d ? 'dtilt' : dirX ? 'ftilt' : 'jab') : (inp.u ? 'uair' : inp.d ? 'dair' : dirX ? 'fair' : 'nair'));
          return;
        }
        if (inp.jump) {
          if (gnd) { consume('jump'); f.vy = -c.jump; f.ground = null; puff(f.x, f.y, 6); }
          else if (f.jumps > 0) { consume('jump'); f.jumps--; f.vy = -c.jump * 0.94; f.ff = false; if (dirX) { f.vx = dirX * c.air; f.face = dirX; } puff(f.x, f.y, 4); }
        }
        if (gnd) {
          f.vx += (dirX * c.spd - f.vx) * 0.3;
          if (dirX) f.face = dirX;
          if (inp.down && f.ground && f.ground.soft) { consume('down'); f.drop = 10; f.ground = null; f.y += 2; }
        } else {
          if (dirX) { f.vx += dirX * 0.6; if (Math.abs(f.vx) > c.air) f.vx = Math.sign(f.vx) * Math.max(c.air, Math.abs(f.vx) * 0.96); }
          else f.vx *= 0.985;
          if (inp.d && f.vy > -3) f.ff = true;
        }
      }
      function moveBox(f, m) {
        const c = chr(f);
        let [bx, by, bw, bh] = m.b;
        if (bx >= 0) { bx *= c.reach; bw *= c.reach; }
        const x = f.face > 0 ? f.x + bx : f.x - bx - bw;
        return { x, y: f.y + by, w: bw, h: bh };
      }
      function hurt(f) { return { x: f.x - HURT_W, y: f.y - HURT_H, w: HURT_W * 2, h: HURT_H }; }
      const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
      function canBeHit(t) { return !t.dead && !t.out && !t.gone && t.inv <= 0 && t.code !== 5; }
      function tryHits(g, f, box, m, mult) {
        const atk = f.atk;
        for (const t of g.fighters) {
          if (f.atk !== atk) return; // got countered mid-swing
          if (t === f || atk.hit.has(t.id) || !canBeHit(t)) continue;
          if (!overlap(box, hurt(t))) continue;
          atk.hit.add(t.id);
          const dir = m.two ? (t.x >= f.x ? 1 : -1) : f.face;
          const h = { t: t.id, a: f.id, d: Math.round(m.d * chr(f).power * mult), kb: m.kb, kg: m.kg, an: m.an, dir, cm: mult };
          deliverHit(g, h, t);
          f.dmgDone += h.d;
          f.freeze = Math.max(f.freeze, 3 + Math.round(h.d / 4));
          spark((box.x + box.w / 2 + t.x) / 2, Math.max(box.y, t.y - HURT_H) + Math.min(box.h, 60) / 2, h.d);
        }
      }
      function deliverHit(g, h, t) {
        if (t.local) applyHit(g, t, h);
        else if (room) room.send('hit', h, { to: t.owner });
      }
      function applyHit(g, t, h) {
        if (!canBeHit(t) || t.dodge > 4) return;
        if (t.atk && t.atk.k === 'tegen' && t.atk.t > MOVES.tegen.s && t.atk.t <= MOVES.tegen.s + MOVES.tegen.a) {
          // counter!
          t.atk = { k: 'ftilt', m: MOVES.ftilt, t: MOVES.ftilt.s + 1, hit: new Set([h.a]), chg: 1, cf: 0, charging: false };
          t.inv = 24;
          const a = g.fighters.find((x) => x.id === h.a);
          if (a) { t.face = a.x >= t.x ? 1 : -1; const back = { t: h.a, a: t.id, d: Math.max(10, Math.round(h.d * 1.5)), kb: 10, kg: 0.3, an: 40, dir: t.face, cm: 1 }; deliverHit(g, back, a); t.dmgDone += back.d; }
          banner(t.x, t.y - 150, 'Tegenzet!', '#fff');
          sendFx({ k: 'txt', x: t.x, y: t.y - 150, s: 'Tegenzet!' });
          return;
        }
        const c = chr(t);
        t.dmg = Math.min(999, t.dmg + h.d);
        let kb = (h.kb + t.dmg * h.kg) * (1 + ((h.cm || 1) - 1) * 0.6) / c.weight;
        const rad = h.an * Math.PI / 180;
        t.vx = Math.cos(rad) * kb * h.dir;
        t.vy = -Math.sin(rad) * kb;
        if (t.ground && t.vy > 0) t.vy = -t.vy * 0.4;
        if (t.vy < 0) t.ground = null;
        t.stun = Math.min(75, Math.round(kb * 0.65 + 6));
        t.atk = null; t.dodge = 0; t.helpless = false; t.upUsed = false; t.airDodged = false; t.ff = false;
        t.jumps = Math.max(t.jumps, 1);
        t.lastHit = { by: h.a, at: g.frame };
        t.freeze = 3 + Math.round(h.d / 4);
        t.flash = 8;
        if (kb > 18 && !P.reducedMotion()) shake = Math.max(shake, Math.min(16, kb * 0.4));
      }
      function stepLocal(g, f, inp) {
        const c = chr(f);
        if (f.out || f.gone) return;
        if (f.dead) {
          if (--f.respawn <= 0) {
            if (f.stocks > 0) {
              const sx = g.st.spawn[Math.floor(Math.random() * 2)] * 0.6;
              Object.assign(f, { dead: false, x: sx, y: -430, vx: 0, vy: 0, dmg: 0, inv: 120, stun: 0, atk: null, helpless: false, upUsed: false, jumps: c.jumps, ground: null, lastHit: null, dodge: 0 });
            } else { f.out = true; }
          }
          f.code = 7;
          return;
        }
        if (f.flash > 0) f.flash--;
        if (f.freeze > 0) { f.freeze--; return; }
        if (f.inv > 0) f.inv--;
        if (f.cd > 0) f.cd--;
        if (f.dcd > 0) f.dcd--;
        if (f.drop > 0) f.drop--;
        // state machine
        if (f.stun > 0) {
          f.stun--;
          f.vx *= 0.975; if (f.vy < 0) f.vy *= 0.985;
        } else if (f.lag > 0) {
          f.lag--; f.vx *= 0.8;
        } else if (f.dodge > 0) {
          f.dodge--;
          if (f.ground) f.vx *= 0.9; else { f.vx *= 0.93; f.vy *= 0.93; }
        } else if (f.atk) {
          stepAtk(g, f, inp);
        } else {
          control(f, inp);
        }
        physics(g, f);
        // code for rendering / network
        f.code = f.stun > 0 ? 4 : f.dodge > 0 ? 5 : f.atk ? (f.atk.charging && f.atk.t >= f.atk.m.s - 1 ? 8 : 3) : f.helpless ? 6 : f.ground ? (Math.abs(f.vx) > 1 ? 1 : 0) : 2;
        f.mvKey = f.atk ? f.atk.k : null; f.mvT = f.atk ? f.atk.t : 0;
        // blast zone
        const b = g.st.blast;
        if (f.x < b.l || f.x > b.r || f.y > b.b || f.y < b.t) ko(g, f);
      }
      function stepAtk(g, f, inp) {
        const a = f.atk, m = a.m, c = chr(f);
        const dirX = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
        if (!f.ground) { if (dirX) f.vx += dirX * 0.25; if (Math.abs(f.vx) > c.air) f.vx *= 0.96; }
        else if (a.k !== 'dash') f.vx *= 0.82;
        if (a.charging && a.t === m.s - 1) {
          if (inp.heavyHeld && a.cf < 50) { a.cf++; a.chg = 1 + a.cf / 50 * 0.6; return; }
          a.charging = false;
        }
        a.t++;
        const act = a.t > m.s && a.t <= m.s + m.a;
        switch (a.k) {
          case 'recover': if (a.t === m.s) { f.vy = -15.5; f.vx = f.face * 3 + dirX * 2; f.ground = null; } break;
          case 'dash': if (act) { f.vx = f.face * 17; if (!f.ground) f.vy = Math.min(f.vy, 1); } break;
          case 'dheavy': if (a.t === m.s) f.vy = 13; break;
          case 'stamp':
            if (!f.ground && a.t === m.s - 1 && !a.landed) { f.vy = 18; f.vx *= 0.5; a.t--; return; }
            break;
          case 'duik':
            if (a.t >= m.s && !f.ground && !a.landed) { f.vx = f.face * 12.5; f.vy = 12.5; }
            if (f.ground && a.t > m.s) { a.t = Math.max(a.t, m.s + m.a); }
            break;
          case 'beker':
            if (a.t === m.s && g.projs.filter((p) => p.o === f.id).length < 2) g.projs.push({ id: f.id + ':' + g.frame, o: f.id, x: f.x + f.face * 24, y: f.y - 84, vx: f.face * 11 + f.vx * 0.3, vy: -7.5, life: 100, hit: new Set() });
            break;
        }
        if (act && m.b) { tryHits(g, f, moveBox(f, m), m, a.chg); if (f.atk !== a) return; }
        if (a.t >= m.s + m.a + m.r) { f.atk = null; if (m.helpless && !f.ground) f.helpless = true; }
      }
      function physics(g, f) {
        const c = chr(f);
        if (!f.ground) {
          f.vy += c.grav;
          const mf = f.ff ? c.fall * 1.5 : c.fall;
          if (f.stun <= 0 && f.vy > mf) f.vy = Math.max(mf, f.vy - 1.2);
        } else if (f.ground.dx) f.x += f.ground.dx;
        const px = f.x, py = f.y;
        f.x += f.vx; f.y += f.vy;
        const wasG = f.ground;
        f.ground = null;
        for (const p of g.plats) {
          const within = f.x >= p.x - 8 && f.x <= p.x + p.w + 8;
          if (within && f.vy >= 0 && py <= p.y + 1 && f.y >= p.y) {
            if (p.soft && f.drop > 0) continue;
            if (f.stun > 0 && f.vy > 8) { f.y = p.y; f.vy = -f.vy * 0.45; f.vx *= 0.8; puff(f.x, f.y, 8); continue; }
            f.y = p.y; f.vy = 0; f.ground = p;
            continue;
          }
          if (!p.soft && f.x + HURT_W > p.x && f.x - HURT_W < p.x + p.w && f.y > p.y + 1 && f.y - 90 < p.y + p.h) {
            if (py - 90 >= p.y + p.h - 2) { f.y = p.y + p.h + 90; if (f.vy < 0) f.vy = f.stun > 0 ? -f.vy * 0.4 : 0; }
            else if (px <= p.x + p.w / 2) { f.x = p.x - HURT_W; f.vx = f.stun > 0 ? -f.vx * 0.5 : Math.min(0, f.vx); }
            else { f.x = p.x + p.w + HURT_W; f.vx = f.stun > 0 ? -f.vx * 0.5 : Math.max(0, f.vx); }
          }
        }
        if (f.ground) {
          if (!wasG) {
            f.jumps = c.jumps; f.upUsed = false; f.helpless = false; f.airDodged = false; f.ff = false;
            if (f.atk) {
              const k = f.atk.k;
              if (k === 'stamp' && !f.atk.landed) { f.atk.landed = true; f.atk.t = MOVES.stamp.s - 4; }
              else if (k === 'duik') { f.atk.landed = true; f.atk.t = Math.max(f.atk.t, MOVES.duik.s + MOVES.duik.a); }
              else if (f.atk.m.air) { f.atk = null; f.lag = 6; }
              else if (k === 'recover') { f.atk = null; f.lag = 4; }
            }
          }
          if (f.stun > 0) f.vx *= 0.85;
        }
      }
      function ko(g, f) {
        f.dead = true; f.respawn = 110; f.stocks--; f.falls++;
        const by = f.lastHit && g.frame - f.lastHit.at < 60 * 8 ? f.lastHit.by : null;
        if (f.stocks <= 0) f.outAt = g.frame;
        const ev = { id: f.id, by, x: f.x, y: f.y, st: f.stocks };
        handleKo(g, ev);
        if (room) room.send('ko', ev);
      }
      function handleKo(g, ev) {
        const f = g.fighters.find((x) => x.id === ev.id);
        if (f) { f.dead = true; f.stocks = ev.st; if (ev.st <= 0 && !f.outAt) f.outAt = g.frame; if (!f.local) f.falls++; }
        const k = ev.by && g.fighters.find((x) => x.id === ev.by);
        if (k) k.kos++;
        // blast effect
        const b = g.st.blast;
        const x = Math.max(b.l + 60, Math.min(b.r - 60, ev.x)), y = Math.max(b.t + 60, Math.min(b.b - 60, ev.y));
        fx.push({ k: 'blast', x, y, a: Math.atan2(-y - 150, -x), life: 50, col: f ? chr(f).body : '#fff' });
        for (let i = 0; i < 24; i++) fx.push({ k: 'p', x, y, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 40, col: f ? chr(f).head : '#fff', r: 6 });
        banner(x * 0.6, y * 0.6, 'KO!', '#ffc928');
        if (!P.reducedMotion()) shake = Math.max(shake, 14);
      }
      function stepProjs(g) {
        for (const p of g.projs) {
          p.vy += 0.4; p.x += p.vx; p.y += p.vy; p.life--;
          const box = { x: p.x - 12, y: p.y - 12, w: 24, h: 24 };
          for (const t of g.fighters) {
            if (t.id === p.o || p.hit.has(t.id) || !canBeHit(t)) continue;
            if (overlap(box, hurt(t))) {
              p.hit.add(t.id); p.life = 0;
              const o = g.fighters.find((x) => x.id === p.o);
              const h = { t: t.id, a: p.o, d: MOVES.beker.d, kb: MOVES.beker.kb, kg: MOVES.beker.kg, an: MOVES.beker.an, dir: p.vx >= 0 ? 1 : -1, cm: 1 };
              deliverHit(g, h, t);
              if (o) o.dmgDone += h.d;
              spark(p.x, p.y, 8);
            }
          }
          for (const pl of g.plats) if (!pl.soft && p.x > pl.x && p.x < pl.x + pl.w && p.y > pl.y && p.y < pl.y + pl.h) { p.life = 0; spark(p.x, pl.y, 4); }
        }
        g.projs = g.projs.filter((p) => p.life > 0);
      }

      /* ---------- bots ---------- */
      function botInput(g, b) {
        const lv = b.lv, react = lv >= 3 ? 3 : lv === 2 ? 7 : 13;
        if (b.bot_t-- > 0) { const k = b.bot_inp; return { l: k.l, r: k.r, u: k.u, d: k.d, heavyHeld: k.heavyHeld }; }
        b.bot_t = react;
        const inp = { l: false, r: false, u: false, d: false };
        const main = g.plats.filter((p) => !p.soft).reduce((best, p) => (!best || Math.abs(p.x + p.w / 2 - b.x) < Math.abs(best.x + best.w / 2 - b.x) ? p : best), null);
        const off = b.x < main.x - 4 || b.x > main.x + main.w + 4 || b.y > main.y + 4;
        if (off) {
          const toward = b.x < main.x + main.w / 2 ? 1 : -1;
          inp[toward > 0 ? 'r' : 'l'] = true;
          if (b.vy > 0 || b.y > main.y - 30) {
            if (b.jumps > 0 && Math.random() < 0.7) inp.jump = true;
            else if (!b.upUsed && (b.y > main.y - 60 || Math.random() < 0.3)) { inp.special = true; inp.u = true; }
          }
          b.bot_t = 2;
          b.bot_inp = inp;
          return inp;
        }
        let tgt = null, bd = 1e9;
        for (const f of g.fighters) {
          if (f === b || f.dead || f.out || f.gone) continue;
          const d = Math.hypot(f.x - b.x, (f.y - b.y) * 1.4) - (f.bot ? 0 : 120);
          if (d < bd) { bd = d; tgt = f; }
        }
        if (!tgt) { b.bot_inp = inp; return inp; }
        const dx = tgt.x - b.x, dy = tgt.y - b.y, adx = Math.abs(dx);
        const aggr = lv === 1 ? 0.35 : lv === 2 ? 0.6 : 0.85;
        const edgeL = main.x + 40, edgeR = main.x + main.w - 40;
        if (adx > 70) { if (!((dx < 0 && b.x < edgeL) || (dx > 0 && b.x > edgeR)) || tgt.y < main.y - 40) inp[dx > 0 ? 'r' : 'l'] = true; }
        else if (b.face !== Math.sign(dx) && Math.random() < 0.5) inp[dx > 0 ? 'r' : 'l'] = true;
        if (dy < -110 && adx < 220 && Math.random() < 0.25) inp.jump = true;
        if (b.ground && b.ground.soft && dy > 80 && Math.random() < 0.3) inp.down = true;
        const close = adx < 95 * chr(b).reach && Math.abs(dy) < 90;
        if (tgt.code === 3 && adx < 120 && Math.random() < lv * 0.08) { inp.dodge = true; inp[dx > 0 ? 'l' : 'r'] = Math.random() < 0.5; }
        else if (close && Math.random() < aggr) {
          b.face = dx >= 0 ? 1 : -1;
          if (dy < -60) { inp.u = true; inp.light = true; }
          else if (tgt.dmg > 85 && Math.random() < 0.55) { inp.heavy = true; inp.heavyHeld = Math.random() < 0.5; }
          else if (Math.random() < 0.12 && b.cd <= 0) inp.special = true;
          else inp.light = true;
        } else if (adx < 420 && adx > 160 && Math.abs(dy) < 60 && b.cd <= 0 && Math.random() < 0.04 * lv && (b.ch === 'daniel' || b.ch === 'chris')) {
          b.face = dx >= 0 ? 1 : -1; inp.special = true;
        }
        b.bot_inp = { l: inp.l, r: inp.r, u: inp.u, d: inp.d, heavyHeld: inp.heavyHeld };
        return inp;
      }

      /* ---------- remote fighters (network) ---------- */
      function packFighter(f) {
        return [f.id, f.name, f.ch, f.ph ? 1 : 0, f.uid || '', Math.round(f.x), Math.round(f.y), Math.round(f.vx * 10), Math.round(f.vy * 10), f.face, f.code, f.mvKey ? MOVE_IX[f.mvKey] : -1, f.mvT, Math.round(f.dmg), f.stocks, f.inv > 0 ? 1 : 0, f.dead ? 1 : 0, f.out ? 1 : 0, f.flash, f.bot ? 1 : 0];
      }
      function onState(g, d, from) {
        if (!d || !Array.isArray(d.fs)) return;
        for (const a of d.fs) {
          if (!Array.isArray(a) || typeof a[0] !== 'string') continue;
          let f = g.fighters.find((x) => x.id === a[0]);
          if (f && f.local) continue;
          if (!f) {
            if (g.fighters.length >= 12) continue;
            f = newFighter({ id: a[0], name: String(a[1]).slice(0, 24), ch: a[2], ph: a[3], uid: a[4] || null, owner: from, bot: a[19], x: a[5], y: a[6], stocks: a[14] });
            f.local = false;
            g.fighters.push(f);
          }
          f.owner = from; f.gone = false;
          f.tx = +a[5] || 0; f.ty = +a[6] || 0; f.vx = (+a[7] || 0) / 10; f.vy = (+a[8] || 0) / 10;
          if (Math.abs(f.tx - f.x) > 260 || Math.abs(f.ty - f.y) > 260 || f.dead) { f.x = f.tx; f.y = f.ty; }
          f.face = a[9] === -1 ? -1 : 1; f.code = a[10] | 0;
          const mk = MOVE_KEYS[a[11]] || null;
          f.mvKey = mk; f.mvT = a[12] | 0;
          f.dmg = a[13] | 0; f.stocks = a[14] | 0; f.inv = a[15] ? 1 : 0; f.dead = !!a[16]; f.out = !!a[17];
          if (a[18] > f.flash) f.flash = a[18];
          f.age = 0;
        }
        if (Array.isArray(d.pr)) g.rprojs.set(from, d.pr.slice(0, 6).map((p) => ({ x: +p[0] || 0, y: +p[1] || 0, vx: +p[2] || 0, vy: +p[3] || 0 })));
      }
      function stepRemote(f) {
        if (f.age++ < 10) { f.tx += f.vx; f.ty += f.vy; }
        f.x += (f.tx - f.x) * 0.4; f.y += (f.ty - f.y) * 0.4;
        if (f.mvKey) f.mvT++;
        if (f.flash > 0) f.flash--;
      }

      /* ---------- effects ---------- */
      function spark(x, y, d) {
        const n = 6 + d;
        for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = 3 + Math.random() * (4 + d * 0.6); fx.push({ k: 'p', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 16 + Math.random() * 10, col: i % 3 ? '#ffd23f' : '#fff', r: 3 + d * 0.2 }); }
        fx.push({ k: 'ring', x, y, life: 12, r: 10 + d * 2 });
      }
      function puff(x, y, n) { for (let i = 0; i < n; i++) fx.push({ k: 'p', x: x + (Math.random() - 0.5) * 30, y, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2, life: 18, col: 'rgba(255,255,255,.7)', r: 5 }); }
      function banner(x, y, s, col) { fx.push({ k: 'txt', x, y, s, col, life: 60 }); }
      function sendFx(e) { if (room) room.send('fx', e); }

      /* ---------- networking ---------- */
      const isHost = () => { const h = hostOf(); return h && h.id === me.id; };
      function hostOf() { const l = peers.filter((p) => p.n); l.sort((a, b) => (a.t || 0) - (b.t || 0) || (a.id < b.id ? -1 : 1)); return l[0] || null; }
      function metaNow() {
        const m = { n: me.name, c: myChar, u: me.uid || '', ph: myPhoto() ? 1 : 0, t: joinT, s: screen === 'match' || screen === 'results' ? 'match' : 'lobby' };
        if (isHost()) m.cfg = hostCfg;
        return m;
      }
      function joinRoom(code) {
        leaveRoom();
        roomCode = code;
        joinT = Date.now();
        peers = [{ id: me.id, self: true, n: me.name, c: myChar, t: joinT }];
        room = ctx.room({ topic: 'pauze-knok-' + code, id: me.id, meta: metaNow(), on: {
          peers(list) {
            peers = list;
            const h = hostOf();
            if (h && !h.self && h.cfg) hostCfg = Object.assign(hostCfg, h.cfg);
            if (G && !G.offline) for (const f of G.fighters) if (!f.local && !peers.some((p) => p.id === f.owner)) { f.gone = true; }
            if (G && !G.offline && isHost()) room.setMeta(metaNow());
            if (screen === 'lobby') renderLobby();
          },
          status(s) { roomStatus = s; if (screen === 'lobby') renderLobby(); },
          msg: onMsg,
        } });
        if (!room) { ctx.login(); return; }
        screen = 'lobby';
        renderLobby();
      }
      function leaveRoom() { if (room) { room.leave(); room = null; } peers = []; }
      function onMsg(e, d, from) {
        if (e === 'st') { if (G && !G.offline) onState(G, d, from); }
        else if (e === 'hit') { if (G && !G.offline && d) { const t = G.fighters.find((x) => x.id === d.t && x.local); const a = G.fighters.find((x) => x.id === d.a); if (t && typeof d.d === 'number') { applyHit(G, t, { t: d.t, a: d.a, d: Math.max(0, Math.min(40, d.d)), kb: +d.kb || 0, kg: +d.kg || 0, an: +d.an || 0, dir: d.dir === -1 ? -1 : 1, cm: Math.min(1.6, +d.cm || 1) }); if (a) spark(t.x, t.y - 60, d.d); } } }
        else if (e === 'ko') { if (G && !G.offline && d) handleKo(G, d); }
        else if (e === 'fx') { if (G && d && d.k === 'txt') banner(+d.x || 0, +d.y || 0, String(d.s).slice(0, 20), '#fff'); }
        else if (e === 'start') { const h = hostOf(); if (h && h.id === from && d && Array.isArray(d.roster)) { if (d.roster.some((r) => r.owner === me.id) || screen === 'lobby') netStart(d); } }
        else if (e === 'end') { const h = hostOf(); if (G && !G.offline && (!h || h.id === from)) finishMatch(d); }
        else if (e === 'back') { if (screen === 'results' && room) { screen = 'lobby'; G = null; room.setMeta(metaNow()); renderLobby(); } }
      }
      function hostStart() {
        const players = peers.filter((p) => p.n && p.s !== 'match').slice(0, MAX_FIGHTERS);
        const roster = players.map((p) => ({ id: p.id, name: String(p.n).slice(0, 24), ch: CHARS[p.c] ? p.c : 'daniel', uid: p.u || null, ph: p.ph ? 1 : 0, owner: p.id }));
        const used = new Set(roster.map((r) => r.ch));
        for (let i = 0; i < hostCfg.bots && roster.length < MAX_FIGHTERS; i++) {
          const free = CHAR_KEYS.filter((k) => !used.has(k));
          const ch = (free.length ? free : CHAR_KEYS)[Math.floor(Math.random() * (free.length || CHAR_KEYS.length))];
          used.add(ch);
          roster.push({ id: me.id + ':bot' + i, name: CHARS[ch].name + ' (bot)', ch, bot: 1, lv: hostCfg.lv, owner: me.id });
        }
        if (roster.length < 2) return;
        const stage = hostCfg.stage === 'random' ? STAGE_KEYS[Math.floor(Math.random() * STAGE_KEYS.length)] : hostCfg.stage;
        const d = { stage, stocks: hostCfg.stocks, roster };
        room.send('start', d);
        netStart(d);
      }
      function netStart(d) {
        G = makeMatch({ stage: STAGES[d.stage] ? d.stage : 'zaal', stocks: Math.max(1, Math.min(5, d.stocks | 0 || 3)), roster: d.roster.slice(0, MAX_FIGHTERS), offline: false });
        G.spectator = !G.fighters.some((f) => f.id === me.id);
        beginMatch();
      }

      /* ---------- match flow ---------- */
      function checkEnd(g) {
        if (g.ended || g.frame < g.start + 30) return;
        if (!g.offline && !isHost()) return;
        const alive = g.fighters.filter((f) => !f.out && !f.gone && (f.stocks > 0 || f.dead && f.stocks > 0));
        const timeUp = g.frame - g.start >= g.limit;
        if (alive.length <= 1 || timeUp) {
          const order = g.fighters.slice().sort((a, b) => (b.out || b.gone ? 0 : 1) - (a.out || a.gone ? 0 : 1) || b.stocks - a.stocks || (b.outAt || 0) - (a.outAt || 0) || a.dmg - b.dmg);
          const res = { rank: order.map((f) => f.id), kos: Object.fromEntries(g.fighters.map((f) => [f.id, f.kos])), falls: Object.fromEntries(g.fighters.map((f) => [f.id, f.falls])), dmg: Object.fromEntries(g.fighters.map((f) => [f.id, Math.round(f.dmgDone)])), time: timeUp };
          if (room && !g.offline) room.send('end', res);
          finishMatch(res);
        }
      }
      function finishMatch(res) {
        if (!G || G.ended) return;
        G.ended = true;
        G.result = res;
        const mine = G.fighters.find((f) => f.id === me.id);
        let score = 0, outcome = null;
        if (mine && res && Array.isArray(res.rank)) {
          const place = res.rank.indexOf(me.id) + 1;
          const kos = (res.kos && res.kos[me.id]) | 0, dmg = (res.dmg && res.dmg[me.id]) | 0;
          score = kos * 100 + dmg + (place === 1 ? 300 : 0) + Math.max(0, (G.fighters.length - place)) * 25;
          outcome = ctx.finish({ score });
        }
        setTimeout(() => { if (G && G.result === res) showResults(score, outcome); }, 1600);
      }
      function togglePause() {
        if (!G) return;
        if (G.offline) paused = !paused;
        else paused = false;
        if (ov.hidden) {
          ov.hidden = false;
          ov.innerHTML = '<div class="kk-panel kk-small"><h2>' + (G.offline ? 'Gepauzeerd' : 'Menu') + '</h2>' + (G.offline ? '' : '<p class="kk-mut">Online loopt het potje gewoon door.</p>') +
            '<div class="kk-row"><button class="btn primary" data-a="resume">Verder</button>' + (G.offline ? '<button class="btn" data-a="again">Opnieuw</button>' : '') + '<button class="btn" data-a="quit">' + (G.offline ? 'Naar menu' : 'Potje verlaten') + '</button></div></div>';
          ov.onclick = (e) => {
            const a = e.target.closest('[data-a]'); if (!a) return;
            if (a.dataset.a === 'resume') { ov.hidden = true; paused = false; }
            if (a.dataset.a === 'again') startOffline();
            if (a.dataset.a === 'quit') { G = null; paused = false; if (room) { leaveRoom(); } renderMenu(); }
          };
        } else { ov.hidden = true; paused = false; }
      }

      /* ---------- main loop ---------- */
      let raf = 0, last = performance.now(), acc = 0;
      function frame(now) {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(0.1, (now - last) / 1000); last = now;
        acc += dt;
        let n = 0;
        while (acc >= 1 / 60 && n < 5) { acc -= 1 / 60; n++; step(); }
        if (n === 5) acc = 0;
        draw();
      }
      function step() {
        tick++;
        for (const e of fx) { e.life--; if (e.k === 'p') { e.x += e.vx; e.y += e.vy; e.vx *= 0.92; e.vy = e.vy * 0.92 + 0.2; } }
        for (let i = fx.length - 1; i >= 0; i--) if (fx[i].life <= 0) fx.splice(i, 1);
        if (shake > 0) shake *= 0.85;
        const g = G;
        if (!g || screen !== 'match' && screen !== 'results' || paused) return;
        g.frame++;
        platsUpdate(g);
        const go = g.frame >= g.start;
        const human = humanInput();
        for (const f of g.fighters) {
          if (!f.local) { stepRemote(f); continue; }
          if (!go || g.ended) { f.vx *= 0.8; physics(g, f); f.code = f.ground ? 0 : 2; continue; }
          const inp = f.bot ? botInput(g, f) : f.id === me.id ? human : {};
          consumer = f.bot ? null : f;
          stepLocal(g, f, inp);
          consumer = null;
        }
        stepProjs(g);
        if (room && !g.offline && g.frame - g.lastSend >= 3) {
          g.lastSend = g.frame;
          const mine = g.fighters.filter((f) => f.local);
          if (mine.length) room.send('st', { fs: mine.map(packFighter), pr: g.projs.map((p) => [Math.round(p.x), Math.round(p.y), +p.vx.toFixed(1), +p.vy.toFixed(1)]) }, { fast: true });
        }
        if (!g.offline) for (const [, list] of g.rprojs) for (const p of list) { p.vy += 0.4; p.x += p.vx; p.y += p.vy; }
        if (go) checkEnd(g);
      }

      /* ---------- rendering ---------- */
      function updateCam(g) {
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, n = 0;
        for (const f of g.fighters) {
          if (f.dead || f.out || f.gone) continue;
          const b = g.st.blast;
          const fx_ = Math.max(b.l + 250, Math.min(b.r - 250, f.x)), fy = Math.max(b.t + 300, Math.min(b.b - 100, f.y));
          x0 = Math.min(x0, fx_); x1 = Math.max(x1, fx_); y0 = Math.min(y0, fy - 120); y1 = Math.max(y1, fy); n++;
        }
        const main = g.plats.filter((p) => !p.soft);
        const sx0 = Math.min(...main.map((p) => p.x)), sx1 = Math.max(...main.map((p) => p.x + p.w));
        if (!n) { x0 = sx0; x1 = sx1; y0 = -300; y1 = 0; }
        x0 = Math.min(x0, sx0 + 150); x1 = Math.max(x1, sx1 - 150); y1 = Math.max(y1, 40); y0 = Math.min(y0, -260);
        const z = Math.max(W / 2600, Math.min(W / 1150, W / (x1 - x0 + 520), H / (y1 - y0 + 420)));
        const tx = (x0 + x1) / 2, ty = (y0 + y1) / 2 - 20;
        cam.z += (z - cam.z) * 0.06; cam.x += (tx - cam.x) * 0.08; cam.y += (ty - cam.y) * 0.08;
      }
      function drawBackdrop(g) {
        const st = g ? g.st : STAGES.zaal;
        const grd = c.createLinearGradient(0, 0, 0, H);
        grd.addColorStop(0, st.sky[0]); grd.addColorStop(1, st.sky[1]);
        c.fillStyle = grd; c.fillRect(0, 0, W, H);
        const px = -cam.x * cam.z * 0.15;
        c.save();
        if (st === STAGES.dak) {
          c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(W * 0.78 + px * 0.2, H * 0.22, H * 0.09, 0, TAU); c.fill();
          for (let i = -2; i < 14; i++) { const bw = 70 + (i * 37) % 60, bh = H * (0.25 + ((i * 53) % 40) / 100); const x = i * 110 + (px % 110); c.fillStyle = 'rgba(80,40,90,.28)'; c.fillRect(x, H - bh, bw, bh);
            c.fillStyle = 'rgba(255,240,200,.35)'; for (let wy = H - bh + 12; wy < H - 10; wy += 22) for (let wx = x + 10; wx < x + bw - 10; wx += 18) if (((wx * 7 + wy * 3) | 0) % 5) c.fillRect(wx, wy, 8, 10); }
        } else if (st === STAGES.kantine) {
          c.fillStyle = 'rgba(255,255,255,.08)';
          for (let i = -1; i < 10; i++) { const x = i * 180 + (px % 180); rr(c, x, H * 0.12, 120, H * 0.38, 8); c.fill(); }
          c.fillStyle = 'rgba(255,255,255,.12)'; for (let i = -1; i < 20; i++) c.fillRect(i * 90 + (px * 1.4 % 90), H * 0.68, 50, 6);
          c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(0, H * 0.72, W, H * 0.28);
        } else {
          c.fillStyle = 'rgba(255,255,255,.07)';
          for (let i = -1; i < 9; i++) { const x = i * 210 + (px % 210); rr(c, x, H * 0.1, 160, H * 0.5, 6); c.fill(); c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(x + 78, H * 0.1, 4, H * 0.5); c.fillStyle = 'rgba(255,255,255,.07)'; }
          c.fillStyle = 'rgba(255,255,255,.18)'; rr(c, W * 0.42 + px * 0.5, H * 0.16, W * 0.16, H * 0.2, 6); c.fill();
          c.strokeStyle = 'rgba(255,90,90,.5)'; c.lineWidth = 3; c.beginPath(); c.moveTo(W * 0.44 + px * 0.5, H * 0.32); c.lineTo(W * 0.48 + px * 0.5, H * 0.26); c.lineTo(W * 0.52 + px * 0.5, H * 0.29); c.lineTo(W * 0.56 + px * 0.5, H * 0.2); c.stroke();
        }
        c.restore();
      }
      function drawPlats(g) {
        for (const p of g.plats) {
          if (p.soft) {
            c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, p.x + 6, p.y + 8, p.w - 12, 10, 4); c.fill();
            c.fillStyle = g.st === STAGES.kantine ? '#e6c79c' : g.st === STAGES.dak ? '#8a5a3c' : '#d9dde8'; rr(c, p.x, p.y, p.w, p.h, 5); c.fill();
            c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(p.x + 4, p.y + p.h - 4, p.w - 8, 4);
            if (p.mv) { c.fillStyle = '#ffc928'; c.fillRect(p.x + p.w / 2 - 20, p.y + 4, 40, 4); }
          } else {
            const top = g.st === STAGES.dak ? '#5f6b7a' : g.st === STAGES.kantine ? '#c9a46a' : '#8ea0c8';
            const front = g.st === STAGES.dak ? '#3b4450' : g.st === STAGES.kantine ? '#8c6a3d' : '#4a5a85';
            c.fillStyle = front; rr(c, p.x, p.y, p.w, p.h + 40, 14); c.fill();
            c.fillStyle = top; rr(c, p.x - 6, p.y - 2, p.w + 12, 22, 8); c.fill();
            c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(p.x + 8, p.y + 1, p.w - 16, 3);
            c.fillStyle = 'rgba(0,0,0,.18)';
            for (let x = p.x + 40; x < p.x + p.w - 40; x += 120) rr(c, x, p.y + 36, 70, p.h - 30, 6), c.fill();
          }
        }
      }
      function headIcon(f, x, y, r) { drawHead(c, chr(f), x, y, r, 1, fighterPhoto(f), f.dead || f.out ? 'hurt' : ''); }
      function drawHud(g) {
        const list = g.fighters;
        const n = list.length, bw = Math.min(190, (W - 20) / n - 8), bh = 54, y = H - bh - 8;
        let x = (W - n * (bw + 8) + 8) / 2;
        for (const f of list) {
          const ch = chr(f);
          c.globalAlpha = f.out || f.gone || (f.dead && f.stocks <= 0) ? 0.45 : 1;
          c.fillStyle = 'rgba(10,12,24,.72)'; rr(c, x, y, bw, bh, 10); c.fill();
          c.fillStyle = ch.body; rr(c, x, y, 6, bh, 3); c.fill();
          headIcon(f, x + 28, y + bh / 2, 17);
          c.fillStyle = '#fff'; c.font = '600 12px system-ui,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top';
          const nm = f.id === me.id ? f.name + ' (jij)' : f.name;
          c.fillText(nm.length > 16 ? nm.slice(0, 15) + '…' : nm, x + 50, y + 6);
          const d = Math.round(f.dmg), hot = Math.min(1, d / 150);
          c.fillStyle = 'rgb(255,' + Math.round(255 - hot * 190) + ',' + Math.round(255 - hot * 230) + ')';
          c.font = '800 22px system-ui,sans-serif';
          c.fillText(f.out || (f.dead && f.stocks <= 0) ? 'uit' : f.gone ? 'weg' : d + '%', x + 50, y + 22);
          for (let i = 0; i < Math.max(0, f.stocks); i++) { c.fillStyle = ch.head; c.beginPath(); c.arc(x + bw - 12 - i * 12, y + 40, 4.5, 0, TAU); c.fill(); }
          x += bw + 8;
        }
        c.globalAlpha = 1;
        // timer
        const left = Math.max(0, g.limit - Math.max(0, g.frame - g.start));
        c.fillStyle = 'rgba(10,12,24,.6)'; rr(c, W / 2 - 38, 8, 76, 28, 8); c.fill();
        c.fillStyle = '#fff'; c.font = '700 16px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(P.fmtTime(left / 60 * 1000), W / 2, 22);
        if (!g.offline && room) {
          const pp = peers.filter((p) => !p.self);
          const direct = pp.filter((p) => p.p2p).length;
          c.font = '500 11px system-ui,sans-serif'; c.textAlign = 'right'; c.fillStyle = 'rgba(255,255,255,.75)';
          c.fillText('Kamer ' + roomCode + ' · ' + (pp.length ? direct + '/' + pp.length + ' direct' : 'alleen jij') + (roomStatus !== 'online' ? ' · ' + roomStatus : ''), W - 10, 18);
        }
        if (g.spectator) { c.font = '600 14px system-ui,sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('Je kijkt mee. Bij het volgende potje doe je mee.', W / 2, 54); }
        // countdown
        if (g.frame < g.start + 40) {
          const s = g.frame < g.start ? String(Math.ceil((g.start - g.frame) / 60)) : 'KNOK!';
          const k = g.frame < g.start ? 1 - ((g.start - g.frame) % 60) / 60 : (g.frame - g.start) / 40;
          c.save(); c.globalAlpha = g.frame < g.start ? 1 : 1 - k;
          c.font = '900 ' + Math.round(H * 0.18 * (1 + k * 0.2)) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.lineWidth = 8; c.strokeStyle = '#1a1030'; c.strokeText(s, W / 2, H * 0.42); c.fillStyle = '#ffc928'; c.fillText(s, W / 2, H * 0.42);
          c.restore();
        }
        if (g.ended) {
          const win = g.result && g.result.rank && g.fighters.find((f) => f.id === g.result.rank[0]);
          c.save(); c.font = '900 ' + Math.round(H * 0.1) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          const s = g.result && g.result.time ? 'Tijd!' : win ? win.name + ' wint!' : 'Klaar!';
          c.lineWidth = 7; c.strokeStyle = '#1a1030'; c.strokeText(s, W / 2, H * 0.4); c.fillStyle = '#fff'; c.fillText(s, W / 2, H * 0.4); c.restore();
        }
      }
      function draw() {
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        const g = G;
        if (!g || screen === 'menu' || screen === 'lobby') {
          drawBackdrop(null);
          c.fillStyle = 'rgba(8,10,20,.35)'; c.fillRect(0, 0, W, H);
          return;
        }
        updateCam(g);
        drawBackdrop(g);
        c.save();
        const sh = shake > 0.5 ? (Math.random() - 0.5) * shake : 0;
        c.translate(W / 2 + sh, H / 2 + sh * 0.6);
        c.scale(cam.z, cam.z);
        c.translate(-cam.x, -cam.y);
        drawPlats(g);
        // projectiles
        const drawMug = (p) => { c.save(); c.translate(p.x, p.y); c.rotate(tick * 0.3); c.fillStyle = '#fff'; rr(c, -10, -12, 20, 24, 4); c.fill(); c.fillStyle = '#6b3b1b'; c.fillRect(-8, -10, 16, 5); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(11, 0, 6, -1.3, 1.3); c.stroke(); c.restore(); };
        g.projs.forEach(drawMug);
        if (!g.offline) for (const [, list] of g.rprojs) list.forEach(drawMug);
        // fighters
        for (const f of g.fighters) {
          if (f.dead || f.out || f.gone) continue;
          if (f.ground || f.local) { /* shadow */ }
          drawFighter(c, f, tick, fighterPhoto(f));
          // name tag
          c.font = '700 ' + Math.round(Math.max(15, 12 / cam.z)) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom';
          const nm = f.id === me.id ? 'Jij' : f.name.replace(' (bot)', '');
          c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText(nm, f.x, f.y - 142); c.fillStyle = chr(f).head; c.fillText(nm, f.x, f.y - 142);
          if (f.code === 8) { c.strokeStyle = '#ffc928'; c.lineWidth = 3; c.beginPath(); c.arc(f.x, f.y - 60, 50 + Math.sin(tick) * 4, 0, TAU); c.stroke(); }
        }
        // effects
        for (const e of fx) {
          if (e.k === 'p') { c.globalAlpha = Math.min(1, e.life / 15); c.fillStyle = e.col; c.beginPath(); c.arc(e.x, e.y, e.r, 0, TAU); c.fill(); }
          else if (e.k === 'ring') { c.globalAlpha = e.life / 12; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(e.x, e.y, e.r + (12 - e.life) * 4, 0, TAU); c.stroke(); }
          else if (e.k === 'blast') { c.globalAlpha = e.life / 50; c.save(); c.translate(e.x, e.y); c.rotate(e.a); const gr = c.createLinearGradient(0, 0, 900, 0); gr.addColorStop(0, e.col); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(0, 0); c.lineTo(900, -120 * e.life / 50); c.lineTo(900, 120 * e.life / 50); c.closePath(); c.fill(); c.restore(); }
          else if (e.k === 'txt') { c.globalAlpha = Math.min(1, e.life / 20); c.font = '900 46px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 6; c.strokeStyle = '#1a1030'; c.strokeText(e.s, e.x, e.y - (60 - e.life)); c.fillStyle = e.col || '#fff'; c.fillText(e.s, e.x, e.y - (60 - e.life)); }
        }
        c.globalAlpha = 1;
        c.restore();
        // off-screen pointers
        for (const f of g.fighters) {
          if (f.dead || f.out || f.gone) continue;
          const sx = (f.x - cam.x) * cam.z + W / 2, sy = (f.y - 60 - cam.y) * cam.z + H / 2;
          if (sx > 0 && sx < W && sy > 0 && sy < H) continue;
          const px = Math.max(26, Math.min(W - 26, sx)), py = Math.max(26, Math.min(H - 90, sy));
          c.fillStyle = 'rgba(10,12,24,.7)'; c.beginPath(); c.arc(px, py, 22, 0, TAU); c.fill();
          c.strokeStyle = chr(f).body; c.lineWidth = 3; c.stroke();
          headIcon(f, px, py, 15);
        }
        drawHud(g);
      }

      /* ---------- DOM screens ---------- */
      function portrait(key, size, photo) {
        const cnv = document.createElement('canvas');
        const r = Math.min(2, window.devicePixelRatio || 1);
        cnv.width = size * r; cnv.height = size * r;
        const x = cnv.getContext('2d'); x.scale(r, r);
        const f = newFighter({ id: 'p', ch: key, owner: 'x' });
        f.x = size / 2 / (size / 150); f.y = 140; f.face = 1; f.inv = 0; f.code = 0;
        x.scale(size / 150, size / 150);
        drawFighter(x, f, 0, photo || null);
        return cnv;
      }
      function charGrid(compact) {
        return '<div class="kk-chars' + (compact ? ' compact' : '') + '">' + CHAR_KEYS.map((k) => '<button type="button" class="kk-ch" data-ch="' + k + '" aria-pressed="' + (k === myChar) + '" style="--cc:' + CHARS[k].body + '"><span class="kk-pt" data-pt="' + k + '" data-me="1"></span><b>' + CHARS[k].name + '</b>' + (compact ? '' : '<small>' + CHARS[k].title + '</small>') + '</button>').join('') + '</div>';
      }
      function fillPortraits(size) {
        ov.querySelectorAll('[data-pt]').forEach((s) => {
          const ph = s.dataset.me ? (s.dataset.pt === myChar ? myPhoto() : null) : s.dataset.uid === 'me' ? myPhoto() : s.dataset.uid ? ctx.photoOf(s.dataset.uid) : null;
          s.innerHTML = ''; s.appendChild(portrait(s.dataset.pt, size, ph));
        });
      }
      function bindChars(after) {
        ov.querySelectorAll('[data-ch]').forEach((b) => (b.onclick = () => {
          myChar = b.dataset.ch; localStorage.setItem('pz:knok:char', myChar);
          ov.querySelectorAll('[data-ch]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.ch === myChar));
          after && after();
        }));
      }
      function opt(v, cur, label) { return '<option value="' + v + '"' + (String(v) === String(cur) ? ' selected' : '') + '>' + label + '</option>'; }
      function stageOpts(cur) { return opt('random', cur, 'Willekeurig') + STAGE_KEYS.map((k) => opt(k, cur, STAGES[k].name)).join(''); }
      function renderMenu() {
        screen = 'menu'; G = null; ov.hidden = false;
        const canOnline = !!(ctx.online && P.net && P.net.available());
        const lastRoom = localStorage.getItem('pz:knok:room') || 'kantoor';
        ov.innerHTML = '<div class="kk-panel">' +
          '<div class="kk-head"><h2>Kies je vechter</h2><span class="kk-mut">Spelen als <b>' + P.esc(me.name) + '</b></span></div>' +
          charGrid(false) +
          '<p class="kk-desc" id="kkDesc"></p>' +
          (me.photo ? '<label class="kk-check"><input type="checkbox" id="kkPh"' + (usePhoto ? ' checked' : '') + '> Mijn profielfoto als hoofd</label>' : '') +
          '<div class="kk-modes">' +
          '<section class="kk-box"><h3>Oefenen tegen bots</h3><div class="kk-form">' +
          '<label>Bots<select id="kkBots">' + [1, 2, 3, 4, 5].map((n) => opt(n, offline.bots, n)).join('') + '</select></label>' +
          '<label>Niveau<select id="kkLv">' + opt(1, offline.lv, 'Makkelijk') + opt(2, offline.lv, 'Normaal') + opt(3, offline.lv, 'Lastig') + '</select></label>' +
          '<label>Arena<select id="kkSt">' + stageOpts(offline.stage) + '</select></label>' +
          '<label>Levens<select id="kkSk">' + [1, 2, 3, 4, 5].map((n) => opt(n, offline.stocks, n)).join('') + '</select></label></div>' +
          '<button class="btn primary" id="kkOff">Vechten!</button></section>' +
          '<section class="kk-box"><h3>Online met collega’s</h3>' +
          (canOnline ? '<div class="kk-form"><label class="kk-wide">Kamernaam<input id="kkRoom" maxlength="16" value="' + P.esc(lastRoom) + '" autocomplete="off"></label></div>' +
            '<button class="btn primary" id="kkOn">Kamer in</button><p class="kk-mut">Iedereen met dezelfde kamernaam komt bij elkaar.' + (me.loggedIn ? '' : ' Tip: <a href="#" id="kkLogin">log in</a> zodat je naam en foto meedoen.') + '</p>'
            : '<p class="kk-mut">Online spelen werkt op de bedrijfssite met de online ranglijst.</p>') +
          '</section></div>' +
          '<p class="kk-keys"><b>Toetsen</b>: A/D lopen · W/spatie springen · J licht · K zwaar (vasthouden) · L speciaal (+W = herstelsprong) · Shift ontwijken · S zakken/snel vallen · Esc menu</p>' +
          '</div>';
        fillPortraits(84);
        const desc = () => { const ch = CHARS[myChar]; ov.querySelector('#kkDesc').innerHTML = '<b>' + ch.name + ' – ' + ch.title + '.</b> ' + P.esc(ch.desc); };
        desc();
        bindChars(() => { desc(); fillPortraits(84); });
        const ph = ov.querySelector('#kkPh');
        if (ph) ph.onchange = () => { usePhoto = ph.checked; localStorage.setItem('pz:knok:photo', usePhoto ? '1' : '0'); fillPortraits(84); };
        const saveOff = () => { offline.bots = +ov.querySelector('#kkBots').value; offline.lv = +ov.querySelector('#kkLv').value; offline.stage = ov.querySelector('#kkSt').value; offline.stocks = +ov.querySelector('#kkSk').value; localStorage.setItem('pz:knok:off', JSON.stringify(offline)); };
        ov.querySelectorAll('select').forEach((s) => (s.onchange = saveOff));
        ov.querySelector('#kkOff').onclick = () => { saveOff(); startOffline(); };
        const on = ov.querySelector('#kkOn');
        if (on) {
          const go = () => { const code = (ov.querySelector('#kkRoom').value || 'kantoor').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16) || 'kantoor'; localStorage.setItem('pz:knok:room', code); joinRoom(code); };
          on.onclick = go;
          ov.querySelector('#kkRoom').onkeydown = (e) => { if (e.key === 'Enter') go(); };
        }
        const lg = ov.querySelector('#kkLogin');
        if (lg) lg.onclick = (e) => { e.preventDefault(); ctx.login(); };
      }
      function renderLobby() {
        if (screen !== 'lobby') return;
        ov.hidden = false;
        const host = hostOf(), amHost = isHost();
        const busy = peers.some((p) => p.s === 'match' && p.cfg);
        const players = peers.filter((p) => p.n);
        const rows = players.map((p) => {
          const ch = CHARS[p.c] || CHARS.daniel;
          return '<li style="--cc:' + ch.body + '"><span class="kk-pt" data-pt="' + (CHARS[p.c] ? p.c : 'daniel') + '" data-uid="' + (p.ph ? (p.self ? 'me' : P.esc(p.u || '')) : '') + '"></span><span><b>' + P.esc(p.n) + (p.self ? ' (jij)' : '') + '</b><small>' + ch.name + (p.id === (host && host.id) ? ' · host' : '') + (p.s === 'match' ? ' · in potje' : '') + (!p.self ? ' · ' + (p.p2p ? 'direct verbonden' : 'via server') : '') + '</small></span></li>';
        }).join('');
        const total = players.filter((p) => p.s !== 'match').length + hostCfg.bots;
        ov.innerHTML = '<div class="kk-panel">' +
          '<div class="kk-head"><h2>Kamer “' + P.esc(roomCode) + '”</h2><span class="kk-mut">' + (roomStatus === 'online' ? players.length + ' in de kamer' : roomStatus === 'fout' ? 'Kan de kamer niet openen' : 'Verbinden…') + '</span></div>' +
          '<div class="kk-lobby"><div><h3>Spelers</h3><ul class="kk-pl">' + rows + '</ul>' +
          (amHost ? '<div class="kk-form">' +
            '<label>Bots erbij<select id="kkHB">' + [0, 1, 2, 3, 4, 5].map((n) => opt(n, hostCfg.bots, n)).join('') + '</select></label>' +
            '<label>Niveau<select id="kkHL">' + opt(1, hostCfg.lv, 'Makkelijk') + opt(2, hostCfg.lv, 'Normaal') + opt(3, hostCfg.lv, 'Lastig') + '</select></label>' +
            '<label>Arena<select id="kkHS">' + stageOpts(hostCfg.stage) + '</select></label>' +
            '<label>Levens<select id="kkHK">' + [1, 2, 3, 4, 5].map((n) => opt(n, hostCfg.stocks, n)).join('') + '</select></label></div>' +
            '<div class="kk-row"><button class="btn primary" id="kkStart"' + (total < 2 ? ' disabled' : '') + '>Start potje (' + Math.min(MAX_FIGHTERS, total) + ' vechters)</button><button class="btn" id="kkLeave">Kamer uit</button></div>' +
            (total < 2 ? '<p class="kk-mut">Wacht op collega’s of zet een bot erbij.</p>' : '') + (total > MAX_FIGHTERS ? '<p class="kk-mut">Maximaal ' + MAX_FIGHTERS + ' vechters per potje.</p>' : '')
            : '<p class="kk-mut">' + (busy ? 'Er loopt nog een potje. Je doet mee met het volgende.' : 'Wachten tot ' + P.esc(host ? host.n : 'de host') + ' het potje start… (arena: ' + (hostCfg.stage === 'random' ? 'willekeurig' : (STAGES[hostCfg.stage] || STAGES.zaal).name) + ', ' + hostCfg.stocks + ' levens' + (hostCfg.bots ? ', ' + hostCfg.bots + ' bot' + (hostCfg.bots > 1 ? 's' : '') : '') + ')') + '</p><div class="kk-row"><button class="btn" id="kkLeave">Kamer uit</button></div>') +
          '</div><div><h3>Jouw vechter</h3>' + charGrid(true) + (me.photo ? '<label class="kk-check"><input type="checkbox" id="kkPh"' + (usePhoto ? ' checked' : '') + '> Mijn profielfoto als hoofd</label>' : '') + '</div></div></div>';
        fillPortraits(60);
        bindChars(() => { room && room.setMeta(metaNow()); renderLobby(); });
        const ph = ov.querySelector('#kkPh');
        if (ph) ph.onchange = () => { usePhoto = ph.checked; localStorage.setItem('pz:knok:photo', usePhoto ? '1' : '0'); room && room.setMeta(metaNow()); };
        ov.querySelector('#kkLeave').onclick = () => { leaveRoom(); renderMenu(); };
        if (amHost) {
          const upd = () => { hostCfg = { bots: +ov.querySelector('#kkHB').value, lv: +ov.querySelector('#kkHL').value, stage: ov.querySelector('#kkHS').value, stocks: +ov.querySelector('#kkHK').value }; room.setMeta(metaNow()); renderLobby(); };
          ov.querySelectorAll('select').forEach((s) => (s.onchange = upd));
          ov.querySelector('#kkStart').onclick = hostStart;
        }
      }
      function showResults(score, outcome) {
        if (!G) return;
        screen = 'results';
        const g = G, res = g.result || {};
        const order = (res.rank || []).map((id) => g.fighters.find((f) => f.id === id)).filter(Boolean);
        ov.hidden = false;
        ov.innerHTML = '<div class="kk-panel kk-small"><h2>' + (order[0] ? P.esc(order[0].name) + ' wint!' : 'Uitslag') + '</h2><table class="kk-res"><thead><tr><th>#</th><th>Speler</th><th>KO’s</th><th>Gevallen</th><th>Schade</th></tr></thead><tbody>' +
          order.map((f, i) => '<tr' + (f.id === me.id ? ' class="me"' : '') + '><td>' + (i + 1) + '</td><td><span class="kk-dot" style="background:' + chr(f).body + '"></span>' + P.esc(f.name) + '</td><td>' + ((res.kos && res.kos[f.id]) | 0) + '</td><td>' + ((res.falls && res.falls[f.id]) | 0) + '</td><td>' + ((res.dmg && res.dmg[f.id]) | 0) + '</td></tr>').join('') + '</tbody></table>' +
          (g.fighters.some((f) => f.id === me.id) ? '<p class="kk-score">Score: <b>' + P.fmtNum(score) + '</b>' + (outcome && outcome.record && score > 0 ? ' · <span class="kk-rec">Nieuw record!</span>' : outcome ? ' · record ' + P.fmtNum(outcome.best) : '') + '</p>' : '') +
          '<div class="kk-row">' + (g.offline ? '<button class="btn primary" data-a="again">Nog een keer</button><button class="btn" data-a="menu">Menu</button>'
            : (isHost() ? '<button class="btn primary" data-a="lobby">Terug naar de kamer</button>' : '<button class="btn primary" data-a="lobby">Naar de kamer</button>') + '<button class="btn" data-a="quit">Kamer uit</button>') + '</div></div>';
        ov.onclick = (e) => {
          const a = e.target.closest('[data-a]'); if (!a) return;
          const k = a.dataset.a;
          if (k === 'again') startOffline();
          else if (k === 'menu') renderMenu();
          else if (k === 'lobby') { if (isHost() && room) room.send('back', {}); screen = 'lobby'; G = null; room && room.setMeta(metaNow()); renderLobby(); }
          else if (k === 'quit') { leaveRoom(); renderMenu(); }
        };
        if (room) room.setMeta(metaNow());
      }

      renderMenu();
      raf = requestAnimationFrame(frame);
      // test hook
      cv.__knok = { get G() { return G; }, get screen() { return screen; }, step: (n) => { for (let i = 0; i < n; i++) step(); }, keys, pressed, peers: () => peers, room: () => room };

      return {
        destroy() {
          cancelAnimationFrame(raf);
          ro.disconnect();
          document.removeEventListener('keydown', onKey);
          document.removeEventListener('keyup', onKey);
          window.removeEventListener('blur', onBlur);
          document.removeEventListener('visibilitychange', onVis);
          leaveRoom();
        },
      };
    },
  });

  function injectCss() {
    if (document.querySelector('style[data-game="knokken"]')) return;
    const s = document.createElement('style');
    s.dataset.game = 'knokken';
    s.textContent = `
.pz-knok{position:relative;width:100%;background:#141a30;overflow:hidden;border-radius:inherit}
.pz-knok canvas{display:block;width:100%;outline:none}
.pz-knok .kk-ov{position:absolute;inset:0;overflow:auto;display:flex;align-items:flex-start;justify-content:center;padding:clamp(8px,2vw,22px);background:rgba(8,10,22,.35)}
.pz-knok .kk-ov[hidden]{display:none}
.pz-knok .kk-panel{width:min(100%,920px);margin:auto;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:16px;padding:clamp(12px,2vw,20px);box-shadow:0 20px 60px rgba(0,0,0,.35)}
.pz-knok .kk-small{width:min(100%,560px)}
.pz-knok h2{margin:0;font-size:1.25rem}.pz-knok h3{margin:0 0 8px;font-size:.95rem}
.pz-knok .kk-head{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.pz-knok .kk-mut{color:var(--muted);font-size:.85rem;margin:6px 0 0}
.pz-knok .kk-chars{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
.pz-knok .kk-chars.compact{grid-template-columns:repeat(3,minmax(0,1fr))}
@media(max-width:720px){.pz-knok .kk-chars{grid-template-columns:repeat(3,minmax(0,1fr))}}
.pz-knok .kk-ch{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px 8px;border:2px solid var(--line);border-radius:12px;background:var(--card2);color:var(--ink);cursor:pointer;font:inherit}
.pz-knok .kk-ch[aria-pressed=true]{border-color:var(--cc);box-shadow:0 0 0 3px color-mix(in srgb,var(--cc) 30%,transparent);background:color-mix(in srgb,var(--cc) 14%,var(--card2))}
.pz-knok .kk-ch b{font-size:.9rem}.pz-knok .kk-ch small{color:var(--muted);font-size:.72rem}
.pz-knok .kk-pt canvas{display:block;width:84px;height:84px}
.pz-knok .compact .kk-pt canvas,.pz-knok .kk-pl .kk-pt canvas{width:60px;height:60px}
.pz-knok .kk-desc{margin:10px 0 6px;font-size:.92rem}
.pz-knok .kk-check{display:inline-flex;gap:8px;align-items:center;font-size:.9rem;margin:6px 0}
.pz-knok .kk-modes{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:10px}
@media(max-width:720px){.pz-knok .kk-modes{grid-template-columns:1fr}}
.pz-knok .kk-box{border:1px solid var(--line);border-radius:12px;padding:12px;background:var(--card2)}
.pz-knok .kk-form{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}
.pz-knok .kk-form label{display:flex;flex-direction:column;gap:3px;font-size:.78rem;color:var(--muted)}
.pz-knok .kk-form .kk-wide{grid-column:1/-1}
.pz-knok select,.pz-knok input[type=text],.pz-knok input:not([type]){font:inherit;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:8px;padding:6px 8px}
.pz-knok .kk-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.pz-knok .kk-keys{font-size:.8rem;color:var(--muted);margin:12px 0 0}
.pz-knok .kk-lobby{display:grid;grid-template-columns:1.1fr 1fr;gap:16px}
@media(max-width:720px){.pz-knok .kk-lobby{grid-template-columns:1fr}}
.pz-knok .kk-pl{list-style:none;margin:0 0 10px;padding:0;display:flex;flex-direction:column;gap:6px}
.pz-knok .kk-pl li{display:flex;align-items:center;gap:10px;padding:4px 8px;border-radius:10px;background:var(--card2);border-left:4px solid var(--cc)}
.pz-knok .kk-pl small{display:block;color:var(--muted);font-size:.75rem}
.pz-knok .kk-res{width:100%;border-collapse:collapse;margin:10px 0;font-size:.9rem}
.pz-knok .kk-res th,.pz-knok .kk-res td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--line)}
.pz-knok .kk-res tr.me td{font-weight:700}
.pz-knok .kk-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px}
.pz-knok .kk-score{font-size:1rem}.pz-knok .kk-rec{color:var(--hot);font-weight:700}
`;
    document.head.appendChild(s);
  }
})();
