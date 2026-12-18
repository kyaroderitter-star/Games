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
      desc: 'Zwaar en moeilijk weg te slaan. Signature: Grondstamp, een schokgolf naar twee kanten.' },
    chris: { name: 'Chris', title: 'De Sprinter', body: '#14916a', head: '#7fe3b8', acc: '#ffd23f', hair: 'spike', weight: 0.86, spd: 7.9, air: 6.3, jump: 13.4, jumps: 2, grav: 0.62, fall: 11, reach: 0.95, power: 0.94, special: 'dash',
      desc: 'Razendsnel en licht. Signature: Sprintstoot, een stormloop dwars door je collega heen.' },
    daniel: { name: 'Daniel', title: 'De Werper', body: '#b8432a', head: '#ffc9a8', acc: '#5a3a1a', hair: 'curly', weight: 1.0, spd: 6.4, air: 5.4, jump: 13.4, jumps: 1, grav: 0.62, fall: 11, reach: 1, power: 1, special: 'beker',
      desc: 'Allrounder. Signature: Koffiebeker, gooi een hete beker in een boog.' },
    roderick: { name: 'Roderick', title: 'De Lange Arm', body: '#5b3aa8', head: '#c9b6ff', acc: '#2b2b33', hair: 'part', weight: 1.12, spd: 5.9, air: 5.0, jump: 13.0, jumps: 1, grav: 0.64, fall: 11.5, reach: 1.32, power: 1.05, special: 'laptop',
      desc: 'Het grootste bereik. Signature: Laptopmep, traag maar keihard.' },
    kyaro: { name: 'Kyaro', title: 'De Vlieger', body: '#1d6fd8', head: '#9fd0ff', acc: '#ff7a2f', hair: 'cap', weight: 0.92, spd: 6.8, air: 6.0, jump: 13.6, jumps: 2, grav: 0.5, fall: 9.5, reach: 1, power: 0.97, special: 'duik',
      desc: 'Zweeft lang en valt langzaam. Signature: Duikvlucht, een schuine trap vanuit de lucht.' },
    niru: { name: 'Niru', title: 'De Spiegel', body: '#c2307a', head: '#ffb3d6', acc: '#1e1e28', hair: 'bun', weight: 0.96, spd: 6.6, air: 5.5, jump: 13.4, jumps: 1, grav: 0.62, fall: 11, reach: 1.05, power: 1, special: 'tegen',
      desc: 'Technisch. Signature: Tegenzet, word je op het juiste moment geraakt dan sla je dubbel zo hard terug.' },
  };
  const CHAR_KEYS = Object.keys(CHARS);
  const ULTS = {
    damien: ['Aardbeving', 'springt hoog op en laat het hele platform schudden'],
    chris: ['Lichtsnelheid', 'een onstuitbare sprint dwars over het veld'],
    daniel: ['Koffieregen', 'laat hete bekers regenen op iedereen'],
    roderick: ['Eindpresentatie', 'een gigantische beamerstraal'],
    kyaro: ['Meteoor', 'schiet omhoog en slaat in als een meteoor'],
    niru: ['Spiegelflits', 'teleporteert achter de dichtstbijzijnde collega en slaat toe'],
  };
  const TAUNTS = { damien: 'Is dat alles?', chris: 'Te traag!', daniel: 'Koffie?', roderick: 'Volgende slide!', kyaro: 'Wieee!', niru: 'Gespiegeld.' };
  const ITEMS = {
    espresso: { name: 'Espresso', col: '#8a5230', txt: 'Sneller!' },
    kracht: { name: 'Krachtvoer', col: '#e23b3b', txt: 'Harder slaan!' },
    schild: { name: 'Schild', col: '#2f8cff', txt: 'Schild!' },
    herstel: { name: 'Pleister', col: '#22b36b', txt: '-40%' },
    energie: { name: 'Energie', col: '#ffb400', txt: 'Ultimate +60' },
  };
  const ITEM_KEYS = Object.keys(ITEMS);
  const WEAPONS = {
    paraplu: { name: 'Paraplu', reach: 1.25, dmg: 1.1, spd: 1, col: '#2b6cff' },
    bezem: { name: 'Bezem', reach: 1.6, dmg: 1, spd: 0.92, col: '#c8902f' },
    ordner: { name: 'Ordnerhamer', reach: 1.3, dmg: 1.32, spd: 0.8, col: '#22a06b' },
    niet: { name: 'Nietpistolen', reach: 1, dmg: 0.85, spd: 1.15, col: '#8a8fa3', ranged: 1 },
    wanten: { name: 'Ovenwanten', reach: 1.05, dmg: 1.15, spd: 1.2, col: '#ff7a2f' },
  };
  const WEAPON_KEYS = Object.keys(WEAPONS);
  const KITS = { damien: ['ordner', 'wanten'], chris: ['wanten', 'paraplu'], daniel: ['niet', 'paraplu'], roderick: ['bezem', 'ordner'], kyaro: ['paraplu', 'bezem'], niru: ['niet', 'bezem'] };
  const SIG_NAMES = { stamp: 'Grondstamp', dash: 'Sprintstoot', beker: 'Koffiebeker', laptop: 'Laptopmep', duik: 'Duikvlucht', tegen: 'Tegenzet' };
  const GADGETS = { bom: { name: 'Stuiterbom', col: '#ff4d3a' }, mijn: { name: 'Drukmijn', col: '#ffb400' }, prik: { name: 'Prikbal', col: '#9aa0b4' } };
  const GADGET_KEYS = Object.keys(GADGETS);
  const DROPS = Object.assign({ wapen: { name: 'Wapen', col: '#ffd23f' } }, GADGETS, ITEMS);
  const PKIND = ['mug', 'niet', 'wpn', 'bom', 'mijn', 'prik'];
  const BOMB = { d: 16, kb: 9, kg: 0.22, an: 55, r: 135 }, MINE = { d: 14, kb: 9, kg: 0.21, an: 72, r: 115 };
  const PRIK = { d: 9, kb: 6, kg: 0.14, an: 40 }, THROWN = { d: 10, kb: 7, kg: 0.16, an: 35 }, NIET = { d: 5, kb: 4.2, kg: 0.09, an: 22 };
  // damage shown as a colour, like classic platform fighters
  function dmgCol(d) { return d < 40 ? '#ffffff' : d < 80 ? '#ffe45c' : d < 120 ? '#ff9a2e' : d < 165 ? '#ff3b30' : '#b0001e'; }
  const wmCache = new Map();
  function wmove(w, key) {
    const base = MOVES[key], W_ = WEAPONS[w];
    if (!W_ || !base || base.ult || !base.b || SIG_NAMES[key] || key === 'taunt') return base;
    const id = w + ':' + key;
    let m = wmCache.get(id);
    if (m) return m;
    let [bx, by, bw, bh] = base.b;
    if (bx >= 0) bw *= W_.reach; else { const cx = bx + bw / 2; bw *= W_.reach; bx = cx - bw / 2; }
    m = Object.assign({}, base, { b: [bx, by, bw, bh], s: Math.max(2, Math.round(base.s / W_.spd)), r: Math.max(4, Math.round(base.r / W_.spd)), d: Math.round(base.d * W_.dmg), kb: base.kb * (0.85 + 0.15 * W_.dmg), wpn: w });
    wmCache.set(id, m);
    return m;
  }
  const TEAM_COL = ['#ff4d5e', '#3d8bff'];
  const TEAM_NAME = ['Team Rood', 'Team Blauw'];

  /* Tiny synthesiser: no audio files, starts only after a key press or click. */
  const SND = (() => {
    let ac = null, master = null, nb = null, muted = localStorage.getItem('pz:knok:mute') === '1';
    function A() {
      if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.3; master.connect(ac.destination); } catch { ac = null; } }
      return ac;
    }
    const ok = () => !muted && A() && ac.state === 'running';
    function env(node, t, a, d, v) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); node.connect(g); g.connect(master); }
    function tone(f0, f1, dur, type, vol, delay) {
      if (!ok()) return;
      const t = ac.currentTime + (delay || 0), o = ac.createOscillator();
      o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      env(o, t, 0.005, dur, vol); o.start(t); o.stop(t + dur + 0.05);
    }
    function noise(dur, vol, fc, delay) {
      if (!ok()) return;
      const t = ac.currentTime + (delay || 0);
      if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const s = ac.createBufferSource(); s.buffer = nb;
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = fc;
      s.connect(f); env(f, t, 0.003, dur, vol); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
    }
    return {
      unlock() { if (A() && ac.state === 'suspended') ac.resume(); },
      hit(d) { const k = Math.min(1, d / 22); noise(0.06 + k * 0.14, 0.45 + k * 0.5, 1600 + k * 2400); tone(190 - k * 100, 45, 0.1 + k * 0.18, 'sine', 0.55 + k * 0.4); },
      swing() { noise(0.07, 0.12, 5000); },
      jump() { tone(300, 640, 0.08, 'square', 0.06); },
      land() { noise(0.07, 0.2, 420); },
      dodge() { noise(0.14, 0.18, 6000); tone(900, 1500, 0.1, 'sine', 0.05); },
      ko() { noise(0.7, 0.9, 900); tone(240, 38, 0.8, 'sawtooth', 0.3); tone(980, 240, 0.45, 'square', 0.1, 0.06); },
      ult() { tone(180, 1400, 0.55, 'sawtooth', 0.22); tone(270, 2100, 0.55, 'square', 0.08, 0.06); noise(0.6, 0.25, 5000, 0.1); },
      boom() { noise(0.8, 1, 650); tone(130, 28, 0.9, 'sine', 1); },
      beep(hi) { tone(hi ? 1046 : 659, hi ? 1046 : 659, hi ? 0.4 : 0.14, 'square', 0.1); },
      pick() { tone(660, 1320, 0.12, 'triangle', 0.22); tone(990, 1980, 0.14, 'triangle', 0.18, 0.08); },
      block() { tone(1400, 900, 0.15, 'triangle', 0.25); },
      win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.22, 'square', 0.09, i * 0.12)); },
      get muted() { return muted; },
      toggle() { muted = !muted; localStorage.setItem('pz:knok:mute', muted ? '1' : '0'); if (!muted) this.unlock(); return muted; },
    };
  })();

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
    recover: { s: 3, a: 13, r: 2, b: [-34, -120, 68, 118], d: 5, kb: 6, kg: 0.07, an: 82, pose: 'u' },
    stamp: { s: 14, a: 6, r: 18, b: [-125, -46, 250, 46], d: 13, kb: 9, kg: 0.24, an: 62, two: 1, pose: 'S', cd: 80 },
    dash: { s: 4, a: 13, r: 14, b: [6, -88, 54, 70], d: 9, kb: 7, kg: 0.18, an: 30, pose: 'R', cd: 60 },
    beker: { s: 8, a: 1, r: 16, b: null, d: 8, kb: 6, kg: 0.15, an: 40, pose: 'T', cd: 45 },
    laptop: { s: 16, a: 6, r: 20, b: [10, -122, 128, 100], d: 16, kb: 10, kg: 0.29, an: 40, pose: 'L', cd: 80 },
    duik: { s: 6, a: 40, r: 10, b: [-6, -48, 58, 48], d: 11, kb: 8, kg: 0.2, an: 30, pose: 'K', cd: 70 },
    tegen: { s: 3, a: 26, r: 22, b: null, d: 0, kb: 0, kg: 0, an: 0, pose: 'C', cd: 70 },
    taunt: { s: 0, a: 0, r: 70, b: null, d: 0, kb: 0, kg: 0, an: 0, pose: 'E' },
    gooi: { s: 2, a: 1, r: 10, b: null, d: 0, kb: 0, kg: 0, an: 0, pose: 'T' },
    // ultimates
    u_damien: { s: 22, a: 8, r: 26, b: [-430, -100, 860, 100], d: 24, kb: 12, kg: 0.32, an: 74, two: 1, pose: 'S', ult: 1 },
    u_chris: { s: 12, a: 26, r: 18, b: [-10, -104, 84, 100], d: 21, kb: 12, kg: 0.31, an: 34, pose: 'R', ult: 1 },
    u_daniel: { s: 16, a: 1, r: 22, b: null, d: 11, kb: 8, kg: 0.22, an: 70, pose: 'T', ult: 1 },
    u_roderick: { s: 26, a: 16, r: 22, b: [24, -160, 780, 130], d: 22, kb: 12, kg: 0.31, an: 32, pose: 'L', ult: 1 },
    u_kyaro: { s: 20, a: 60, r: 14, b: [-34, -90, 112, 96], d: 18, kb: 11, kg: 0.28, an: 45, pose: 'K', ult: 1 },
    u_niru: { s: 16, a: 7, r: 18, b: [-40, -140, 150, 140], d: 23, kb: 12.5, kg: 0.32, an: 42, pose: 'F', ult: 1 },
  };
  const BOOM = { d: 24, kb: 12, kg: 0.32, an: 62, two: 1 };
  const MOVE_KEYS = Object.keys(MOVES);
  const MOVE_IX = Object.fromEntries(MOVE_KEYS.map((k, i) => [k, i]));

  /* =========================================================
     Arenas (world units, y grows downward, 0 = main floor)
     ========================================================= */
  const STAGES = {
    zaal: { name: 'Vergaderzaal', sky: ['#20325c', '#3e5c9a'], dust: '#cdd7ff',
      plats: [{ x: -520, y: 0, w: 1040, h: 80 }, { x: -400, y: -185, w: 230, h: 14, soft: 1 }, { x: 170, y: -185, w: 230, h: 14, soft: 1 }, { x: -115, y: -350, w: 230, h: 14, soft: 1 }],
      blast: { l: -1300, r: 1300, t: -1050, b: 680 }, spawn: [-300, 300, -110, 110, -430, 430] },
    dak: { name: 'Dakterras', sky: ['#ff9a6b', '#ffd59a'], dust: '#ffd8c4',
      plats: [{ x: -780, y: 0, w: 520, h: 1000 }, { x: 260, y: 0, w: 520, h: 1000 }, { x: -130, y: -160, w: 260, h: 14, soft: 1, mv: { ax: 300, per: 480 } }, { x: -660, y: -230, w: 200, h: 14, soft: 1 }, { x: 460, y: -230, w: 200, h: 14, soft: 1 }],
      blast: { l: -1550, r: 1550, t: -1100, b: 680 }, spawn: [-560, 560, -400, 400, -700, 700] },
    kantine: { name: 'Kantine', sky: ['#1c4a3c', '#3f8a6a'], dust: '#fff0d4',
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

  /* =========================================================
     Fighter renderer: bold cartoon look with ink outlines, cel shading,
     two-bone limbs, smoothed poses, squash & stretch and attack smears
     ========================================================= */
  const INK = '#151020';
  const LOOK = {
    damien: { pants: '#2a2f45', shoe: '#5a3826', sleeve: 1 },
    chris: { pants: '#1b2b36', shoe: '#f2f2f6', sleeve: 0 },
    daniel: { pants: '#3d2c24', shoe: '#2c2c32', sleeve: 0 },
    roderick: { pants: '#2a2540', shoe: '#18161f', sleeve: 1 },
    kyaro: { pants: '#22344f', shoe: '#ff7a2f', sleeve: 1 },
    niru: { pants: '#2b2030', shoe: '#1c1a24', sleeve: 1 },
  };
  const LT = 22, LS = 24, UA = 19, FA = 18, TH = 36;
  const WLEN = { paraplu: 84, bezem: 146, ordner: 80, niet: 30, wanten: 10 };
  function seeded(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function drawHead(c, ch, x, y, r, face, photo, mood, rot, flash) {
    c.save();
    c.translate(x, y);
    if (rot) c.rotate(rot);
    const lw = Math.max(1.4, r * 0.12);
    const im = img(photo);
    if (im) {
      c.beginPath(); c.arc(0, 0, r, 0, TAU); c.save(); c.clip();
      c.drawImage(im, -r, -r, r * 2, r * 2);
      if (flash) { c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(-r, -r, r * 2, r * 2); }
      c.restore();
      c.lineWidth = r * 0.16; c.strokeStyle = ch.body; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
      c.lineWidth = lw * 0.7; c.strokeStyle = INK; c.beginPath(); c.arc(0, 0, r * 1.08, 0, TAU); c.stroke();
      c.restore();
      return;
    }
    c.scale(face, 1);
    c.lineJoin = 'round'; c.lineCap = 'round';
    const skin = flash ? '#fff' : ch.head, hairC = flash ? '#fff' : ch.acc;
    const outline = () => { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); };
    if (ch.hair === 'bun') { c.fillStyle = hairC; c.beginPath(); c.arc(-r * 0.62, -r * 0.78, r * 0.42, 0, TAU); c.fill(); outline(); }
    // ear on the far side
    c.fillStyle = skin; c.beginPath(); c.arc(-r * 0.8, r * 0.1, r * 0.24, 0, TAU); c.fill(); outline();
    // head with a cel-shaded crescent and a soft shine
    c.beginPath(); c.arc(0, 0, r, 0, TAU);
    c.fillStyle = flash ? '#fff' : shade(ch.head, -0.24); c.fill();
    c.save(); c.clip();
    c.fillStyle = skin; c.beginPath(); c.arc(r * 0.16, -r * 0.12, r * 0.94, 0, TAU); c.fill();
    if (!flash) { c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(r * 0.3, -r * 0.58, r * 0.4, r * 0.2, -0.35, 0, TAU); c.fill(); }
    c.restore();
    c.beginPath(); c.arc(0, 0, r, 0, TAU); outline();
    if (!flash) { c.fillStyle = 'rgba(255,80,110,.28)'; c.beginPath(); c.ellipse(r * 0.6, r * 0.36, r * 0.16, r * 0.1, 0, 0, TAU); c.fill(); }
    // eyes
    const ex = r * 0.2, ey = -r * 0.06, e2 = ex + r * 0.5;
    if (mood === 'hurt') {
      c.strokeStyle = INK; c.lineWidth = r * 0.09;
      for (const cx of [ex, e2]) { c.beginPath(); c.moveTo(cx - r * 0.11, ey - r * 0.11); c.lineTo(cx + r * 0.11, ey + r * 0.11); c.moveTo(cx + r * 0.11, ey - r * 0.11); c.lineTo(cx - r * 0.11, ey + r * 0.11); c.stroke(); }
    } else {
      const eh = mood === 'atk' ? 0.19 : 0.27;
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ex, ey, r * 0.2, r * eh, 0, 0, TAU); c.moveTo(e2 + r * 0.17, ey); c.ellipse(e2, ey, r * 0.17, r * (eh - 0.02), 0, 0, TAU); c.fill();
      c.strokeStyle = INK; c.lineWidth = lw * 0.55; c.stroke();
      c.fillStyle = INK; c.beginPath(); c.arc(ex + r * 0.06, ey + r * 0.03, r * 0.11, 0, TAU); c.moveTo(e2 + r * 0.16, ey + r * 0.03); c.arc(e2 + r * 0.06, ey + r * 0.03, r * 0.1, 0, TAU); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + r * 0.1, ey - r * 0.03, r * 0.04, 0, TAU); c.arc(e2 + r * 0.1, ey - r * 0.03, r * 0.035, 0, TAU); c.fill();
    }
    // brows
    c.lineWidth = r * 0.1; c.strokeStyle = flash ? INK : shade(ch.acc === '#ffffff' ? '#333333' : ch.head, -0.62);
    const ang = mood === 'atk' ? 0.4 : mood === 'hurt' ? -0.25 : 0;
    c.beginPath(); c.moveTo(ex - r * 0.17, ey - r * 0.38 - ang * r * 0.22); c.lineTo(ex + r * 0.17, ey - r * 0.36 + ang * r * 0.22);
    c.moveTo(e2 - r * 0.15, ey - r * 0.36 + ang * r * 0.22); c.lineTo(e2 + r * 0.17, ey - r * 0.38 - ang * r * 0.22); c.stroke();
    // mouth
    c.strokeStyle = INK; c.lineWidth = r * 0.08;
    const mx = ex + r * 0.27;
    if (mood === 'atk') { c.fillStyle = '#5a1020'; c.beginPath(); c.ellipse(mx, r * 0.46, r * 0.17, r * 0.14, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#ff7b8f'; c.beginPath(); c.ellipse(mx, r * 0.53, r * 0.09, r * 0.05, 0, 0, TAU); c.fill(); }
    else if (mood === 'hurt') { c.beginPath(); c.ellipse(mx, r * 0.48, r * 0.11, r * 0.08, 0, 0, TAU); c.stroke(); }
    else { c.beginPath(); c.arc(mx, r * 0.28, r * 0.2, 0.3, Math.PI - 0.3); c.stroke(); }
    // hair / hats
    c.fillStyle = hairC;
    switch (ch.hair) {
      case 'flat':
        c.beginPath(); c.moveTo(-r * 0.98, -r * 0.35); c.quadraticCurveTo(-r * 1.05, -r * 1.18, -r * 0.1, -r * 1.16); c.quadraticCurveTo(r * 0.9, -r * 1.16, r * 0.98, -r * 0.62);
        c.quadraticCurveTo(r * 0.4, -r * 0.82, -r * 0.3, -r * 0.7); c.quadraticCurveTo(-r * 0.7, -r * 0.62, -r * 0.98, -r * 0.35); c.fill(); outline(); break;
      case 'spike':
        c.beginPath(); c.moveTo(-r * 1.02, -r * 0.4);
        for (let i = 0; i < 5; i++) { c.lineTo(-r + (i + 0.5) * r * 0.42, -r * 1.5 + (i % 2) * r * 0.22); c.lineTo(-r + (i + 1) * r * 0.42, -r * 0.72); }
        c.lineTo(r * 1.02, -r * 0.4); c.closePath(); c.fill(); outline();
        c.fillStyle = flash ? '#fff' : '#ffffff'; c.beginPath(); c.rect(-r * 1.0, -r * 0.66, r * 2.0, r * 0.22); c.fill(); outline(); break;
      case 'curly':
        c.beginPath();
        for (let i = 0; i < 6; i++) { const cx = -r * 0.82 + i * r * 0.33, cy = -r * 0.8 - (i % 2) * r * 0.14; c.moveTo(cx + r * 0.3, cy); c.arc(cx, cy, r * 0.3, 0, TAU); }
        c.moveTo(-r * 0.75, -r * 0.35); c.arc(-r * 0.88, -r * 0.4, r * 0.24, 0, TAU);
        c.fill(); outline(); break;
      case 'part':
        c.beginPath(); c.moveTo(-r * 0.98, -r * 0.2); c.quadraticCurveTo(-r, -r * 1.22, 0, -r * 1.1); c.quadraticCurveTo(r * 0.92, -r * 1.06, r * 0.97, -r * 0.45);
        c.quadraticCurveTo(r * 0.2, -r * 0.95, -r * 0.1, -r * 0.62); c.quadraticCurveTo(-r * 0.5, -r * 0.6, -r * 0.98, -r * 0.2); c.fill(); outline();
        c.lineWidth = r * 0.08; c.strokeStyle = INK;
        c.beginPath(); c.arc(ex, ey, r * 0.27, 0, TAU); c.moveTo(e2 + r * 0.27, ey); c.arc(e2, ey, r * 0.27, 0, TAU); c.moveTo(ex + r * 0.27, ey); c.lineTo(e2 - r * 0.27, ey); c.moveTo(ex - r * 0.27, ey); c.lineTo(-r * 0.7, ey - r * 0.05); c.stroke();
        if (!flash) { c.fillStyle = 'rgba(190,230,255,.25)'; c.beginPath(); c.arc(ex, ey, r * 0.24, 0, TAU); c.arc(e2, ey, r * 0.24, 0, TAU); c.fill(); }
        break;
      case 'cap':
        c.beginPath(); c.arc(0, -r * 0.32, r * 1.0, Math.PI, 0); c.closePath(); c.fill(); outline();
        c.beginPath(); c.moveTo(r * 0.2, -r * 0.42); c.lineTo(r * 1.55, -r * 0.42); c.quadraticCurveTo(r * 1.6, -r * 0.24, r * 1.4, -r * 0.2); c.lineTo(r * 0.2, -r * 0.24); c.closePath(); c.fill(); outline();
        c.fillStyle = flash ? '#fff' : shade(ch.acc, 0.35); c.beginPath(); c.arc(-r * 0.05, -r * 0.92, r * 0.14, 0, TAU); c.fill(); outline(); break;
      case 'bun':
        c.beginPath(); c.arc(0, -r * 0.2, r * 1.03, Math.PI * 1.02, Math.PI * 1.98); c.lineTo(r * 0.25, -r * 0.55); c.quadraticCurveTo(-r * 0.3, -r * 0.5, -r * 1.0, -r * 0.12); c.closePath(); c.fill(); outline();
        c.lineWidth = r * 0.14; c.strokeStyle = '#2a2a34';
        c.beginPath(); c.arc(0, 0, r * 1.14, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
        c.fillStyle = '#2a2a34'; rr(c, -r * 1.24, -r * 0.25, r * 0.32, r * 0.56, r * 0.1); c.fill(); c.strokeStyle = INK; c.lineWidth = lw * 0.7; c.stroke();
        c.strokeStyle = '#2a2a34'; c.lineWidth = r * 0.07; c.beginPath(); c.moveTo(-r * 1.08, r * 0.27); c.quadraticCurveTo(-r * 0.6, r * 0.78, r * 0.05, r * 0.66); c.stroke(); break;
    }
    c.restore();
  }

  // pose: angles per bone (radians from straight down, positive = towards the facing direction)
  function P2(fa0, fa1, ba0, ba1, fl0, fl1, bl0, bl1, lean) { return { fa: [fa0, fa1], ba: [ba0, ba1], fl: [fl0, fl1], bl: [bl0, bl1], lean: lean || 0, ext: 1, item: null, spin: 0 }; }
  function clonePose(p) { return { fa: p.fa.slice(), ba: p.ba.slice(), fl: p.fl.slice(), bl: p.bl.slice(), lean: p.lean, ext: p.ext, item: p.item, spin: p.spin }; }
  function lerpPose(a, b, k) {
    for (const key of ['fa', 'ba', 'fl', 'bl']) { a[key][0] += (b[key][0] - a[key][0]) * k; a[key][1] += (b[key][1] - a[key][1]) * k; }
    a.lean += (b.lean - a.lean) * k; a.ext += (b.ext - a.ext) * k; a.item = b.item; a.spin = b.spin;
  }
  function pose(f, tick) {
    const s = f.code, k = f.mvKey, m = k && MOVES[k];
    let p;
    if (s === 1) {
      const ph = tick * 0.34, sn = Math.sin(ph), cs = Math.cos(ph);
      const t1 = 0.15 + sn * 0.85, t2 = 0.15 - sn * 0.85;
      p = P2(0.25 - sn * 0.9, 2.0 - sn * 0.9, 0.25 + sn * 0.9, 2.0 + sn * 0.9, t1, t1 - 0.2 - Math.max(0, cs) * 1.4, t2, t2 - 0.2 - Math.max(0, -cs) * 1.4, 0.26);
    } else if (s === 2) {
      p = (f.vy || 0) < 0 ? P2(2.1, 2.7, -1.0, -0.3, 1.3, 0.15, 0.35, -0.75, -0.04) : P2(1.8, 2.7, -1.3, -0.8, 0.65, -0.05, 0.1, -0.6, 0.06);
    } else if (s === 6) { const w = Math.sin(tick * 0.4); p = P2(2.6 + w * 0.4, 3.0, -2.4 - w * 0.4, -2.9, 0.8, 0.2, -0.3, -0.8, w * 0.15); }
    else if (s === 4) { const w = Math.sin(tick * 0.9); p = P2(-2.4 + w * 0.3, -2.0, -1.9 - w * 0.3, -1.5, 0.9 + w * 0.2, 0.5, -0.4, -0.15, -0.35); }
    else if (s === 5) p = P2(1.2, 2.6, 0.8, 2.4, 1.45, -0.35, 1.0, -0.85, 0.5);
    else { const b = Math.sin(tick * 0.08); p = P2(0.55 + b * 0.05, 2.45 + b * 0.05, 0.3 - b * 0.04, 2.25, 0.42, 0.0, -0.22, -0.6, 0.06 + b * 0.015); }
    if (m && (s === 3 || s === 8)) {
      const t = f.mvT || 0, act = t > m.s && t <= m.s + m.a, wind = t <= m.s, pz = m.pose;
      const set = (o) => { for (const kk in o) p[kk] = o[kk]; };
      switch (pz) {
        case 'f': set(wind ? { fa: [-0.55, 1.15], ba: [0.5, 2.4], lean: -0.12 } : act ? { fa: [1.57, 1.57], ba: [-0.45, 0.5], lean: 0.26, ext: 1.15, fl: [0.8, 0.3], bl: [-0.5, -0.65] } : { fa: [1.1, 1.9], ba: [0.1, 1.9], lean: 0.12 }); break;
        case 'F': set(wind ? { fa: [-1.1, 0.0], ba: [0.9, 2.4], lean: -0.32, fl: [0.6, -0.3], bl: [-0.1, -0.9] } : act ? { fa: [1.57, 1.57], ba: [-0.8, -0.1], lean: 0.42, ext: 1.32, fl: [1.05, 0.45], bl: [-0.75, -0.8] } : { fa: [1.2, 1.8], ba: [-0.3, 1.0], lean: 0.25, fl: [0.9, 0.35], bl: [-0.6, -0.75] }); break;
        case 'u': case 'U': set(wind ? { fa: [0.35, 0.9], ba: [0.2, 2.3], lean: 0.12, fl: [0.95, -0.35], bl: [0.25, -1.0] } : act ? { fa: [2.95, 3.1], ba: pz === 'U' ? [2.75, 3.0] : [-0.35, 0.5], lean: -0.08, ext: 1.15, fl: [0.2, 0.12], bl: [-0.25, -0.3] } : { fa: [2.3, 2.9], ba: [0.1, 2.0], lean: 0 }); break;
        case 'd': set(wind ? { fl: [1.0, -0.6], bl: [-0.2, -0.85], lean: -0.15 } : act ? { fl: [1.45, 1.5], bl: [-0.4, -1.0], fa: [0.9, 2.1], ba: [-0.7, 0.1], lean: -0.32 } : { fl: [0.8, 0.3], bl: [-0.3, -0.8], lean: -0.1 }); break;
        case 'D': set(wind ? { fl: [0.7, -0.9], bl: [-0.7, -1.6], fa: [0.9, 2.5], ba: [-0.6, 0.9], lean: 0.1 } : act ? { fl: [1.5, 1.52], bl: [-1.5, -1.52], fa: [1.9, 1.8], ba: [-1.9, -1.8], lean: 0 } : { fl: [1.0, 0.6], bl: [-1.0, -0.6], lean: 0 }); break;
        case 'n': set({ fl: [1.25, 1.1], bl: [-1.25, -1.1], fa: [1.9, 2.0], ba: [-1.9, -2.0], lean: 0, spin: act ? (t - m.s) * 0.55 : 0 }); break;
        case 'dk': set(wind ? { fl: [1.6, 0.1], bl: [1.2, -0.4], fa: [2.4, 2.9], ba: [-2.2, -2.8], lean: 0.1 } : act ? { fl: [0.12, 0.05], bl: [-0.12, -0.15], fa: [2.7, 3.0], ba: [-2.7, -3.0], lean: -0.05 } : { fl: [0.8, 0.1], bl: [0.2, -0.6] }); break;
        case 'S': set(wind ? { fa: [2.95, 3.1], ba: [2.75, 3.0], lean: -0.15, fl: [0.6, -0.2], bl: [-0.2, -0.8] } : { fa: [1.0, 0.75], ba: [0.75, 0.55], lean: 0.38, fl: [1.15, -0.45], bl: [-0.25, -1.35] }); break;
        case 'R': set({ fa: [1.57, 1.57], ba: [-1.2, -0.6], lean: 0.55, ext: act ? 1.12 : 1, fl: [1.05, 0.4], bl: [-0.95, -0.9] }); break;
        case 'T': set(wind ? { fa: [3.6, 3.9], ba: [0.6, 1.8], lean: -0.22 } : { fa: [1.9, 1.6], ba: [-0.5, 0.4], lean: 0.3, fl: [0.75, 0.25], bl: [-0.5, -0.7] }); p.item = wind && (k === 'beker' || k === 'u_daniel') ? 'mug' : null; break;
        case 'L': set(wind ? { fa: [3.35, 3.8], ba: [3.1, 3.6], lean: -0.25 } : act ? { fa: [1.6, 1.35], ba: [1.4, 1.25], lean: 0.38, fl: [0.9, 0.35], bl: [-0.6, -0.7] } : { fa: [1.2, 1.0], ba: [1.0, 0.9], lean: 0.25 }); p.item = 'laptop'; break;
        case 'K': set({ fl: [1.15, 1.2], bl: [-0.35, -1.45], fa: [2.4, 2.9], ba: [-1.8, -1.3], lean: 0.25 }); break;
        case 'C': set({ fa: [1.85, 3.0], ba: [1.45, 2.85], lean: -0.05 }); p.item = act ? 'glow' : null; break;
        case 'E': { const w = Math.sin(t * 0.35); set({ fa: [2.7 + w * 0.4, 3.0 + w * 0.5], ba: [-2.7 - w * 0.3, -3.0], fl: [0.3 + Math.abs(Math.sin(t * 0.2)) * 0.3, 0], lean: w * 0.06 }); break; }
      }
      p.strike = pz === 'd' || pz === 'D' || pz === 'K' || pz === 'dk' ? 'foot' : pz === 'n' || pz === 'C' || pz === 'E' || pz === 'T' ? null : 'hand';
      p.hot = act || (t >= m.s - 1 && t <= m.s + m.a + 2);
    }
    return p;
  }

  function drawWeapon(c, w, x, y, ang, flash) {
    c.save(); c.translate(x, y); c.rotate(ang); c.lineCap = 'round'; c.lineJoin = 'round';
    const F = (col) => (flash ? '#fff' : col);
    const stick = (x1, x2, wd, col) => { c.beginPath(); c.moveTo(x1, 0); c.lineTo(x2, 0); c.strokeStyle = INK; c.lineWidth = wd + 5; c.stroke(); c.strokeStyle = F(col); c.lineWidth = wd; c.stroke(); };
    const shape = (col) => { c.fillStyle = F(col); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); };
    if (w === 'paraplu') {
      c.beginPath(); c.arc(-7, 7, 7, -Math.PI / 2, Math.PI / 2, true); c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); c.strokeStyle = F('#5a3a28'); c.lineWidth = 4; c.stroke();
      stick(0, 86, 4, '#3a3a46');
      c.beginPath(); c.moveTo(14, -11); c.quadraticCurveTo(50, -15, 82, -2); c.lineTo(82, 2); c.quadraticCurveTo(50, 15, 14, 11); c.quadraticCurveTo(18, 0, 14, -11); shape('#2b6cff');
      if (!flash) { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(20, -7); c.quadraticCurveTo(50, -10, 76, -1); c.stroke(); }
    } else if (w === 'bezem') {
      stick(-30, 112, 5, '#9a6634');
      c.beginPath(); c.moveTo(106, -7); c.lineTo(148, -18); c.quadraticCurveTo(152, 0, 148, 18); c.lineTo(106, 7); c.closePath(); shape('#f0c95e');
      c.fillStyle = F('#c0392b'); c.fillRect(104, -8, 6, 16);
      if (!flash) { c.strokeStyle = '#c99a32'; c.lineWidth = 1.5; for (let i = -12; i <= 12; i += 6) { c.beginPath(); c.moveTo(114, i * 0.35); c.lineTo(146, i); c.stroke(); } }
    } else if (w === 'ordner') {
      stick(0, 58, 5, '#3b3b44');
      rr(c, 50, -28, 32, 56, 5); shape('#22a06b');
      c.fillStyle = F('#fff'); rr(c, 57, -13, 18, 24, 3); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
      if (!flash) { c.fillStyle = '#22a06b'; c.fillRect(60, -7, 12, 2); c.fillRect(60, -2, 12, 2); c.fillRect(60, 3, 8, 2); }
    } else if (w === 'niet') {
      rr(c, -6, -11, 38, 13, 5); shape('#5d6275');
      rr(c, -6, 1, 32, 8, 3); shape('#9aa0b4');
      c.fillStyle = F('#ff4d3a'); c.fillRect(-2, -8, 8, 4);
    }
    c.restore();
  }

  // two-bone limb with one continuous ink outline; returns joint and end point
  function limb2(c, x, y, a1, l1, a2, l2, w1, w2, col1, col2, ink) {
    const kx = x + Math.sin(a1) * l1, ky = y + Math.cos(a1) * l1;
    const ex = kx + Math.sin(a2) * l2, ey = ky + Math.cos(a2) * l2;
    c.strokeStyle = ink; c.lineWidth = w1 + 5; c.beginPath(); c.moveTo(x, y); c.lineTo(kx, ky); c.stroke();
    c.lineWidth = w2 + 5; c.beginPath(); c.moveTo(kx, ky); c.lineTo(ex, ey); c.stroke();
    c.strokeStyle = col1; c.lineWidth = w1; c.beginPath(); c.moveTo(x, y); c.lineTo(kx, ky); c.stroke();
    c.strokeStyle = col2; c.lineWidth = w2; c.beginPath(); c.moveTo(kx, ky); c.lineTo(ex, ey); c.stroke();
    return [kx, ky, ex, ey];
  }
  function drawTrail(c, pts, col, wmax) {
    const n = pts.length;
    if (n < 2) return;
    const L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const w = wmax * (i / (n - 1));
      L.push(pts[i].x - dy * w, pts[i].y + dx * w); R.push(pts[i].x + dy * w, pts[i].y - dx * w);
    }
    c.beginPath(); c.moveTo(L[0], L[1]);
    for (let i = 2; i < L.length; i += 2) c.lineTo(L[i], L[i + 1]);
    for (let i = R.length - 2; i >= 0; i -= 2) c.lineTo(R[i], R[i + 1]);
    c.closePath(); c.fillStyle = col; c.fill();
  }

  /* o: { ghost: colour } draws a flat afterimage; o.still skips the render state (portraits) */
  function drawFighter(c, f, tick, photo, o) {
    o = o || {};
    const ch = CHARS[f.ch] || CHARS.daniel, look = LOOK[f.ch] || LOOK.daniel;
    const tp = pose(f, tick + (f.seed || 0));
    let p = tp, rs = null, adv = false;
    if (!o.ghost && !o.still) {
      rs = f.rs || (f.rs = { p: clonePose(tp), sq: 0, pc: f.code, hip: null, trail: [], t: -1 });
      if (rs.t !== tick) {
        adv = true;
        rs.t = tick;
        const fast = f.code === 3 || f.code === 8 || f.code === 4 || f.code === 5;
        lerpPose(rs.p, tp, fast ? 0.5 : 0.3);
        rs.p.strike = tp.strike; rs.p.hot = tp.hot;
        const wasAir = rs.pc === 2 || rs.pc === 6, nowGround = f.code === 0 || f.code === 1;
        if (wasAir && nowGround) rs.sq = 1;
        else if ((rs.pc === 0 || rs.pc === 1) && f.code === 2 && (f.vy || 0) < -4) rs.sq = -1;
        rs.sq *= 0.8; rs.pc = f.code;
        for (const q of rs.trail) q.age++;
        while (rs.trail.length && rs.trail[0].age > 6) rs.trail.shift();
      }
      p = rs.p;
    }
    const flash = !o.ghost && f.flash > 3;
    const gcol = o.ghost;
    const pick = (x) => (gcol ? gcol : flash ? '#ffffff' : x);
    const ink = gcol ? shade(gcol, -0.35) : f.code === 5 ? '#4fb4ff' : INK;
    const body = pick(ch.body), bodyD = gcol ? gcol : flash ? '#e6e6f0' : shade(ch.body, -0.32);
    const skin = pick(ch.head), skinD = gcol ? gcol : flash ? '#e6e6f0' : shade(ch.head, -0.25);
    const pants = pick(look.pants), pantsD = gcol ? gcol : flash ? '#e6e6f0' : shade(look.pants, -0.3);
    const shoe = pick(look.shoe);
    const sleeveF = look.sleeve ? body : skin, sleeveB = look.sleeve ? bodyD : skinD;
    // where are the feet?
    const grounded = f.code === 0 || f.code === 1 || ((f.code === 3 || f.code === 8 || f.code === 5) && (f.ground || (f.local === false && Math.abs(f.vy || 0) < 0.6) || o.still));
    const footDown = (l) => Math.cos(l[0]) * LT + Math.cos(l[1]) * LS;
    const hipT = grounded ? Math.max(footDown(p.fl), footDown(p.bl), 18) + 5 : LT + LS + 3;
    let hip = hipT;
    if (rs) { rs.hip = rs.hip == null ? hipT : rs.hip + (hipT - rs.hip) * 0.45; hip = rs.hip; }
    // squash & stretch
    let sx = 1, sy = 1;
    if (rs) {
      const q = rs.sq;
      if (q > 0) { sy = 1 - 0.2 * q; sx = 1 + 0.16 * q; } else { sy = 1 - 0.16 * q; sx = 1 + 0.1 * q; }
      if (!grounded && f.code !== 4) { const v = Math.min(1, Math.abs(f.vy || 0) / 22); sy *= 1 + 0.08 * v; sx *= 1 - 0.05 * v; }
    }
    const face = f.face || 1;
    const jx = flash && f.flash % 2 ? 3 : flash ? -3 : 0;
    const tilt = f.code === 4 ? Math.max(-0.9, Math.min(0.9, -(f.vx || 0) * 0.03)) * face : 0;
    const rot = tilt + (p.spin || 0);
    const cr = Math.cos(rot), sr = Math.sin(rot), cl = Math.cos(p.lean), sl = Math.sin(p.lean);
    // body-frame point → world
    const bodyToW = (x, y) => { y += 60; const x2 = x * cr - y * sr, y2 = x * sr + y * cr - 60; return [f.x + jx + x2 * face * sx, f.y + y2 * sy]; };
    const torsoToBody = (x, y) => [x * cl - y * sl, x * sl + y * cl - hip];
    const applyBody = () => { c.translate(f.x + jx, f.y); c.scale(face * sx, sy); if (rot) { c.translate(0, -60); c.rotate(rot); c.translate(0, 60); } };
    let alpha = 1;
    if (f.inv > 0 && !f.dead && Math.floor(tick / 4) % 2) alpha = 0.45;
    if (f.code === 5) alpha = 0.55;
    // front hand in torso frame (for smears and weapons)
    const shF = [6, -TH + 7], shB = [-5, -TH + 7];
    const ext = p.ext || 1;
    const elF = [shF[0] + Math.sin(p.fa[0]) * UA, shF[1] + Math.cos(p.fa[0]) * UA];
    const hdF = [elF[0] + Math.sin(p.fa[1]) * FA * ext, elF[1] + Math.cos(p.fa[1]) * FA * ext];
    // smear trail
    if (rs) {
      if (adv && p.hot && p.strike && (f.code === 3 || f.code === 8)) {
        let tip;
        if (p.strike === 'foot') { const hx = 5, hy = -hip; tip = bodyToW(hx + Math.sin(p.fl[0]) * LT + Math.sin(p.fl[1]) * (LS + 10), hy + Math.cos(p.fl[0]) * LT + Math.cos(p.fl[1]) * (LS + 10)); }
        else { const wl = WLEN[f.wpn] || 6; const t = torsoToBody(hdF[0] + Math.sin(p.fa[1]) * wl, hdF[1] + Math.cos(p.fa[1]) * wl); tip = bodyToW(t[0], t[1]); }
        const last = rs.trail[rs.trail.length - 1];
        if (!last || Math.hypot(last.x - tip[0], last.y - tip[1]) > 3) rs.trail.push({ x: tip[0], y: tip[1], age: 0 });
      }
      if (rs.trail.length > 1) {
        c.save(); c.globalAlpha = 0.75;
        const wc = f.wpn ? (WEAPONS[f.wpn] || {}).col : null;
        drawTrail(c, rs.trail, wc || ch.acc, f.wpn ? 15 : 11);
        c.globalAlpha = 0.95; drawTrail(c, rs.trail, '#ffffff', f.wpn ? 7 : 5);
        c.restore();
      }
    }
    c.lineCap = 'round'; c.lineJoin = 'round';
    // ---- back layer: back arm, back leg, torso, front leg
    c.save(); c.globalAlpha *= alpha; applyBody();
    c.save(); c.translate(0, -hip); c.rotate(p.lean);
    const bh = limb2(c, shB[0], shB[1], p.ba[0], UA, p.ba[1], FA, 11, 10, bodyD, sleeveB, ink);
    c.fillStyle = skinD; c.beginPath(); c.arc(bh[2], bh[3], 7.5, 0, TAU); c.fill(); c.strokeStyle = ink; c.lineWidth = 3; c.stroke();
    c.restore();
    const leg = (hx, l, pc, front) => {
      const e = limb2(c, hx, -hip, l[0], LT, l[1], LS, 13, 11.5, pc, pc, ink);
      c.save(); c.translate(e[2], e[3]); c.rotate(-l[1]);
      rr(c, -7, -5, 23, 10, 5); c.fillStyle = front ? shoe : (gcol || flash ? shoe : shade(look.shoe, -0.25)); c.fill(); c.strokeStyle = ink; c.lineWidth = 3; c.stroke();
      if (!gcol && !flash) { c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-5, 2, 19, 2); }
      c.restore();
    };
    leg(-4, p.bl, pantsD, false);
    // pelvis + torso
    c.save(); c.translate(0, -hip); c.rotate(p.lean);
    rr(c, -14, -7, 28, 15, 7); c.fillStyle = pants; c.fill(); c.strokeStyle = ink; c.lineWidth = 4; c.stroke();
    c.beginPath(); c.moveTo(-13, 1); c.lineTo(13, 1); c.quadraticCurveTo(20, -TH * 0.5, 17, -TH + 4); c.quadraticCurveTo(16, -TH - 3, 7, -TH - 3); c.lineTo(-7, -TH - 3); c.quadraticCurveTo(-16, -TH - 3, -17, -TH + 4); c.quadraticCurveTo(-20, -TH * 0.5, -13, 1); c.closePath();
    c.fillStyle = body; c.fill();
    c.save(); c.clip();
    if (!gcol && !flash) {
      c.fillStyle = bodyD; c.beginPath(); c.moveTo(-22, 4); c.lineTo(-7, 4); c.quadraticCurveTo(-12, -TH * 0.5, -6, -TH - 6); c.lineTo(-22, -TH - 6); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(8, -TH + 3, 5, TH - 10);
      // outfit details
      const acc = ch.acc;
      switch (ch.hair) {
        case 'flat': c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-6, -TH - 3); c.lineTo(3, -TH + 6); c.lineTo(12, -TH - 3); c.fill(); c.fillStyle = acc; c.beginPath(); c.moveTo(1, -TH + 3); c.lineTo(6, -TH + 3); c.lineTo(8, -10); c.lineTo(3.5, -4); c.lineTo(-1, -10); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke(); break;
        case 'spike': c.fillStyle = acc; c.beginPath(); c.moveTo(-20, -6); c.lineTo(20, -24); c.lineTo(20, -16); c.lineTo(-20, 2); c.fill(); c.fillStyle = '#fff'; c.font = '900 11px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('7', 3, -TH + 12); break;
        case 'curly': c.fillStyle = '#fff'; rr(c, -1, -24, 13, 13, 3); c.fill(); c.fillStyle = '#6b3b1b'; c.fillRect(1, -22, 9, 3); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(13, -17.5, 3.5, -1.2, 1.2); c.stroke(); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(-18, -4, 36, 3); break;
        case 'part': c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-5, -TH - 3); c.lineTo(4, -TH + 10); c.lineTo(13, -TH - 3); c.closePath(); c.fill(); c.strokeStyle = '#ff7a2f'; c.lineWidth = 2; c.beginPath(); c.moveTo(-3, -TH); c.lineTo(-6, -16); c.stroke(); c.fillStyle = '#fff'; rr(c, -11, -17, 10, 12, 2); c.fill(); c.fillStyle = '#5b3aa8'; c.fillRect(-9, -14, 6, 2); break;
        case 'cap': c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(3, -TH + 2); c.lineTo(1, -TH + 16); c.moveTo(12, -TH + 2); c.lineTo(13, -TH + 15); c.stroke(); c.fillStyle = 'rgba(0,0,0,.18)'; rr(c, -10, -16, 22, 11, 4); c.fill(); c.fillStyle = shade(ch.body, -0.45); c.beginPath(); c.arc(-9, -TH - 2, 10, 0, Math.PI); c.fill(); break;
        case 'bun': c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-2, -TH - 3); c.lineTo(5, -TH + 14); c.lineTo(12, -TH - 3); c.fill(); c.fillStyle = shade(ch.body, -0.4); c.beginPath(); c.moveTo(-2, -TH - 3); c.lineTo(4, -12); c.lineTo(-10, -TH + 6); c.closePath(); c.fill(); c.beginPath(); c.moveTo(12, -TH - 3); c.lineTo(6, -12); c.lineTo(18, -TH + 6); c.closePath(); c.fill(); c.fillStyle = acc; c.beginPath(); c.arc(5, -18, 2.2, 0, TAU); c.arc(5, -10, 2.2, 0, TAU); c.fill(); break;
      }
    }
    c.restore();
    c.strokeStyle = ink; c.lineWidth = 4.5; c.stroke();
    c.restore();
    leg(5, p.fl, pants, true);
    c.restore();
    const armBehind = p.fa[0] > 1.95;
    if (armBehind) frontArm();
    // ---- head (drawn unmirrored so photos stay readable)
    const nk = torsoToBody(3, -TH - 20);
    const hw = bodyToW(nk[0], nk[1]);
    const mood = f.code === 4 ? 'hurt' : (f.code === 3 || f.code === 8) ? 'atk' : '';
    c.save(); c.globalAlpha *= alpha;
    if (gcol) { c.fillStyle = gcol; c.beginPath(); c.arc(hw[0], hw[1], 24, 0, TAU); c.fill(); }
    else drawHead(c, ch, hw[0], hw[1], 24, face, photo, mood, (p.lean * 0.6 + rot) * face, flash);
    c.restore();
    if (!armBehind) frontArm();
    // ---- front arm, weapon and held items
    function frontArm() {
    c.save(); c.globalAlpha *= alpha; applyBody(); c.translate(0, -hip); c.rotate(p.lean);
    const fh = limb2(c, shF[0], shF[1], p.fa[0], UA, p.fa[1], FA * ext, 11.5, 10.5, body, sleeveF, ink);
    const fang = Math.atan2(Math.cos(p.fa[1]), Math.sin(p.fa[1]));
    if (f.wpn && f.wpn !== 'wanten' && !p.item && !gcol) drawWeapon(c, f.wpn, fh[2], fh[3], fang, flash);
    const glove = f.wpn === 'wanten';
    c.fillStyle = glove ? pick('#ff7a2f') : skin; c.beginPath(); c.arc(fh[2], fh[3], glove ? 12 : 8.5, 0, TAU); c.fill(); c.strokeStyle = ink; c.lineWidth = 3.2; c.stroke();
    if (glove && !gcol) { c.fillStyle = pick('#ffd23f'); c.beginPath(); c.arc(fh[2] - Math.sin(p.fa[1]) * 10, fh[3] - Math.cos(p.fa[1]) * 10, 6, 0, TAU); c.fill(); c.stroke(); }
    if (p.item === 'mug' && !gcol) { rr(c, fh[2] - 8, fh[3] - 19, 16, 18, 4); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke(); c.fillStyle = '#6b3b1b'; c.fillRect(fh[2] - 6, fh[3] - 17, 12, 4); }
    if (p.item === 'laptop' && !gcol) { c.save(); c.translate(fh[2], fh[3]); c.rotate(fang); rr(c, -6, -8, 52, 16, 3); c.fillStyle = '#aab3c5'; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.fillStyle = '#3f66b8'; rr(c, 2, -4, 40, 8, 2); c.fill(); c.restore(); }
    if (p.item === 'glow') { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 4; c.beginPath(); c.arc(0, -10, 62 + Math.sin(tick * 0.6) * 4, 0, TAU); c.stroke(); }
    c.restore();
    }
  }

  /* =========================================================
     Stage art painters (rendered once into tiles)
     ========================================================= */
  function skyline(o) {
    return (x, tw, th, R) => {
      let px = -10;
      while (px < tw) {
        const bw = o.w[0] + R() * (o.w[1] - o.w[0]), bh = o.h[0] + R() * (o.h[1] - o.h[0]), top = th - bh;
        x.fillStyle = o.col; x.fillRect(px, top, bw, bh + 2);
        const r1 = R();
        if (r1 < 0.28) x.fillRect(px + bw * 0.45, top - 34 - R() * 50, 4, 90);
        else if (r1 < 0.48) x.fillRect(px + bw * 0.12, top - 16, bw * 0.34, 17);
        else if (r1 < 0.62 && o.tower) { const tx = px + bw * 0.5; x.fillRect(tx - 18, top - 46, 36, 30); x.beginPath(); x.moveTo(tx - 21, top - 46); x.lineTo(tx, top - 62); x.lineTo(tx + 21, top - 46); x.fill(); x.fillRect(tx - 16, top - 17, 3, 18); x.fillRect(tx + 13, top - 17, 3, 18); }
        if (o.edge) { x.fillStyle = o.edge; x.fillRect(px, top, bw, 3); }
        const cw = o.win, gx = cw * 2, gy = cw * 2.4;
        for (let wy = top + 12; wy < th - 8; wy += gy) for (let wx = px + 7; wx < px + bw - 7 - cw; wx += gx) { const r = R(); if (r < o.lit) { x.fillStyle = r < o.lit * 0.3 ? o.lit2 : o.lit1; x.fillRect(wx, wy, cw, cw * 1.35); } }
        px += bw + (R() < 0.25 ? 8 + R() * 30 : 0);
      }
      if (o.haze) { const g = x.createLinearGradient(0, 0, 0, th); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, o.haze); x.fillStyle = g; x.fillRect(0, 0, tw, th); }
    };
  }
  function paintStars(x, tw, th, R) {
    for (let i = 0; i < 170; i++) { const a = 0.25 + R() * 0.7, s = R() < 0.1 ? 2.4 : 1.3; x.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')'; x.fillRect(R() * tw, R() * th, s, s); }
  }
  function paintClouds(x, tw, th, R) {
    for (let i = 0; i < 9; i++) {
      const cx = R() * tw, cy = th * (0.15 + R() * 0.75), w = 150 + R() * 260, h = 16 + R() * 22;
      for (const off of [-tw, 0, tw]) {
        x.fillStyle = 'rgba(255,150,170,.26)'; x.beginPath(); x.ellipse(cx + off, cy, w, h, 0, 0, TAU); x.fill();
        x.fillStyle = 'rgba(255,220,190,.3)'; x.beginPath(); x.ellipse(cx + off - w * 0.1, cy - h * 0.35, w * 0.7, h * 0.45, 0, 0, TAU); x.fill();
      }
    }
  }
  function paintWindowFrame(x, tw, th) {
    x.fillStyle = 'rgba(170,195,255,.05)';
    x.beginPath(); x.moveTo(140, 0); x.lineTo(360, 0); x.lineTo(60, th * 0.6); x.lineTo(-160, th * 0.6); x.fill();
    x.beginPath(); x.moveTo(560, 0); x.lineTo(640, 0); x.lineTo(420, th * 0.45); x.lineTo(340, th * 0.45); x.fill();
    x.fillStyle = '#080b1e'; x.fillRect(0, 0, 32, th); x.fillStyle = '#2b3672'; x.fillRect(27, 0, 3, th);
    x.fillStyle = '#080b1e'; x.fillRect(0, th - 560, tw, 24); x.fillStyle = '#2b3672'; x.fillRect(0, th - 538, tw, 2);
    const g = x.createLinearGradient(0, th - 230, 0, th); g.addColorStop(0, '#151b46'); g.addColorStop(1, '#090c22');
    x.fillStyle = g; x.fillRect(0, th - 230, tw, 230); x.fillStyle = '#3e4a90'; x.fillRect(0, th - 230, tw, 4);
  }
  function paintCanteenWall(x, tw, th, R) {
    x.fillStyle = '#ead7b2'; x.fillRect(0, 0, tw, th);
    for (const wx of [90, 560]) {
      const wy = 140, ww = 360, wh = 560;
      const g = x.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, '#8fcfff'); g.addColorStop(1, '#e2f4ff');
      x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
      x.fillStyle = '#b4cadb'; x.fillRect(wx + 40, wy + 230, 110, wh - 230); x.fillStyle = '#a3bccf'; for (let k = 0; k < 6; k++) x.fillRect(wx + 52, wy + 250 + k * 40, 86, 14);
      for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? '#5fae5a' : '#4b9a4e'; x.beginPath(); x.arc(wx + 20 + i * 55, wy + wh - 120 - R() * 90, 55 + R() * 30, 0, TAU); x.fill(); }
      x.fillStyle = '#3f8a46'; x.fillRect(wx, wy + wh - 90, ww, 90);
      x.strokeStyle = '#fbf7ee'; x.lineWidth = 16; x.strokeRect(wx, wy, ww, wh); x.lineWidth = 9; x.beginPath(); x.moveTo(wx + ww / 2, wy); x.lineTo(wx + ww / 2, wy + wh); x.moveTo(wx, wy + wh * 0.4); x.lineTo(wx + ww, wy + wh * 0.4); x.stroke();
      x.fillStyle = 'rgba(90,60,30,.16)'; x.fillRect(wx - 10, wy + wh + 8, ww + 20, 14);
    }
    x.fillStyle = '#c59a6a'; x.fillRect(0, th - 330, tw, 330); x.fillStyle = '#ad8456'; for (let i = 0; i < tw; i += 50) x.fillRect(i, th - 330, 4, 330);
    x.fillStyle = '#8a6440'; x.fillRect(0, th - 336, tw, 10);
  }
  function paintCanteenMid(x, tw, th) {
    const top = th - 300;
    x.fillStyle = '#d6ece6'; x.fillRect(0, top - 210, tw, 210);
    x.strokeStyle = 'rgba(80,140,130,.35)'; x.lineWidth = 2;
    for (let i = 0; i <= tw; i += 35) { x.beginPath(); x.moveTo(i, top - 210); x.lineTo(i, top); x.stroke(); }
    for (let j = top - 210; j <= top; j += 35) { x.beginPath(); x.moveTo(0, j); x.lineTo(tw, j); x.stroke(); }
    x.fillStyle = '#7a4b2c'; x.fillRect(0, top, tw, 300); x.fillStyle = '#93603a'; for (let i = 0; i < tw; i += 140) x.fillRect(i + 8, top + 30, 124, 260);
    x.fillStyle = '#eef3f4'; x.fillRect(0, top - 16, tw, 20); x.fillStyle = '#b5c1c6'; x.fillRect(0, top + 2, tw, 5);
    const bx = 120;
    x.fillStyle = '#5a3a22'; x.fillRect(bx - 12, top - 540, 324, 250); x.fillStyle = '#25332d'; x.fillRect(bx, top - 528, 300, 226);
    x.fillStyle = '#f4f1e6'; x.font = '800 36px system-ui,sans-serif'; x.textBaseline = 'alphabetic'; x.fillText('MENU', bx + 26, top - 478);
    x.font = '500 23px system-ui,sans-serif'; ['Kroket ........ 2,50', 'Soep ........... 1,80', 'Tosti ........... 2,20', 'Koffie ...... gratis'].forEach((s, i) => x.fillText(s, bx + 26, top - 436 + i * 32));
    const cx = 760;
    x.fillStyle = '#2d2f38'; x.fillRect(cx, top - 196, 130, 180); x.fillStyle = '#474b58'; x.fillRect(cx + 12, top - 184, 106, 62);
    x.fillStyle = '#7fe3b8'; x.fillRect(cx + 22, top - 172, 50, 22);
    x.fillStyle = '#ff6a3d'; x.beginPath(); x.arc(cx + 34, top - 100, 8, 0, TAU); x.fill(); x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(cx + 62, top - 100, 8, 0, TAU); x.fill();
    x.fillStyle = '#fff'; x.fillRect(cx + 52, top - 56, 26, 34);
    x.fillStyle = '#8a5a34'; x.fillRect(1010, top - 340, 320, 12);
    ['#ff6a3d', '#3d8bff', '#ffd23f', '#22a06b', '#c2307a', '#ffffff'].forEach((col, i) => { x.fillStyle = col; x.fillRect(1024 + i * 50, top - 374, 30, 34); x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(1024 + i * 50, top - 374, 8, 34); });
    x.fillStyle = '#3f8a46'; x.beginPath(); x.arc(560, top - 46, 46, Math.PI, 0); x.fill(); x.fillStyle = '#c8613a'; x.fillRect(526, top - 50, 68, 34);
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
    howTo: '<p>Een platformvechtspel voor 2 tot 6 spelers. Hoe meer schade iemand heeft, hoe verder hij wegvliegt. Sla iedereen buiten beeld; wie als laatste nog levens heeft, wint. In Klassiek zie je de schade als kleur rond het portret: wit, geel, oranje, rood en donkerrood.</p>' +
      '<ul><li><b>Lopen</b>: A/D of ←/→ · <b>Springen</b>: W, ↑ of spatie. Je hebt <b>3 luchtacties</b> (sprongen en je herstel samen). Een muur aanraken geeft ze terug, en tegen een muur springen is gratis.</li>' +
      '<li><b>Licht</b>: J, Z of linkermuisknop · neutraal, zijwaarts, ↑ of ↓ geeft elk een andere aanval, op de grond en in de lucht.</li>' +
      '<li><b>Zwaar</b>: K, X of rechtermuisknop (vasthouden laadt op). Op de grond: ↓ veegt, zijwaarts is je <b>signature</b> als je een wapen hebt, neutraal slaat omhoog. In de lucht: ↓ is een grondstamp, anders je <b>herstel</b> (1× per sprong, kost een luchtactie).</li>' +
      '<li><b>Ontwijken</b>: L, C of Shift · op de grond met een richting is het een <b>dash</b>, in de lucht kan het in 8 richtingen. Raak je iemand, dan mag je meteen nog een keer ontwijken (chase dodge). Ontwijk op de plek in de lucht en druk dan een aanval: dan doe je een grondaanval in de lucht (gravity cancel).</li>' +
      '<li><b>Wapens</b> vallen uit de lucht. Ga erop staan en druk H, V of de middelste muisknop. Elke vechter heeft 2 eigen wapens: Paraplu, Bezem, Ordnerhamer, Nietpistolen of Ovenwanten. Je pakt steeds het andere wapen op. Nog een keer H gooit je wapen weg (↑ in een boog, ↓ naar beneden).</li>' +
      '<li><b>Gadgets</b>: Stuiterbom (ontploft bij contact), Drukmijn (blijft liggen en gaat af als iemand erop stapt, ook jijzelf) en Prikbal (stuitert rond). Pak op met H en gooi met H.</li>' +
      '<li><b>Chaos-regels</b>: ook ultimates (U of B als je meter vol is) en power-ups: Espresso, Krachtvoer, Schild, Pleister en Energie.</li>' +
      '<li>↓ op een dun platform: erdoorheen zakken. ↓ in de lucht: sneller vallen. T: plagen. Esc: menu.</li>' +
      '<li>Controller: A springen, X licht, B zwaar, Y oppakken/gooien, RB of triggers ontwijken, LB ultimate.</li></ul>' +
      '<p><b>Teams</b>: kies de modus Teams en speel rood tegen blauw. Je kunt je teamgenoten niet raken.</p>' +
      '<p><b>Online:</b> kies dezelfde kamernaam als je collega’s. De eerste in de kamer is de host en start het potje (en kan bots toevoegen).</p>',

    mount(el, ctx) {
      injectCss();
      const me = ctx.player();
      let myChar = localStorage.getItem('pz:knok:char');
      if (!CHARS[myChar]) myChar = CHAR_KEYS[Math.floor(Math.random() * CHAR_KEYS.length)];
      let usePhoto = localStorage.getItem('pz:knok:photo') !== '0';
      const myPhoto = () => (usePhoto && me.photo ? me.photo : null);
      const offline = { bots: 2, lv: 2, stage: 'zaal', stocks: 3, teams: 0, rules: 'klassiek' };
      try { Object.assign(offline, JSON.parse(localStorage.getItem('pz:knok:off') || '{}')); } catch {}

      el.innerHTML = '<div class="pz-knok"><canvas></canvas><div class="kk-ov"></div><button type="button" class="kk-mute" aria-label="Geluid aan of uit"></button></div>';
      const root = el.firstChild, cv = root.querySelector('canvas'), ov = root.querySelector('.kk-ov'), muteB = root.querySelector('.kk-mute');
      const paintMute = () => { muteB.textContent = SND.muted ? '🔇' : '🔊'; muteB.title = SND.muted ? 'Geluid aanzetten' : 'Geluid uitzetten'; };
      paintMute();
      muteB.onclick = () => { SND.toggle(); paintMute(); };
      const unlock = () => SND.unlock();
      root.addEventListener('pointerdown', unlock);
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
      let room = null, peers = [], roomCode = '', roomStatus = '', joinT = 0, hostCfg = { bots: 0, lv: 2, stage: 'zaal', stocks: 3, teams: 0, rules: 'klassiek' };
      let slowT = 0, flashA = 0, punch = 0, cine = null, endCine = null, combo = null, lastKo = null;
      let tick = 0, paused = false, shake = 0, streak = 0;
      const fx = [];
      const cam = { x: 0, y: -150, z: 0.6 };

      /* ---------- input ---------- */
      const keys = new Set();
      const pressed = new Set();
      const KEYMAP = { KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', Space: 'jump',
        KeyJ: 'light', KeyZ: 'light', KeyK: 'heavy', KeyX: 'heavy', KeyL: 'dodge', KeyC: 'dodge', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyH: 'throw', KeyV: 'throw', KeyU: 'ult', KeyB: 'ult', KeyI: 'ult', KeyT: 'taunt' };
      const ACTIONS = ['jump', 'light', 'heavy', 'dodge', 'down', 'ult', 'taunt', 'throw'];
      // mouse: left = light, right = heavy (hold to charge), middle = pick up / throw
      const MOUSE = ['light', 'throw', 'heavy'];
      function onMouse(e) {
        if (screen !== 'match' || !ov.hidden || P.isModalOpen()) return;
        const a = MOUSE[e.button];
        if (!a) return;
        e.preventDefault();
        if (e.type === 'pointerdown') { pressed.add(a); keys.add(a); SND.unlock(); } else keys.delete(a);
      }
      const noMenu = (e) => { if (screen === 'match') e.preventDefault(); };
      cv.addEventListener('pointerdown', onMouse);
      cv.addEventListener('pointerup', onMouse);
      cv.addEventListener('contextmenu', noMenu);
      const typing = () => { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'SELECT' || a.tagName === 'TEXTAREA'); };
      function onKey(e) {
        if (!root.isConnected || P.isModalOpen() || typing()) return;
        if (e.type === 'keydown') SND.unlock();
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
        // A jump · X light · B heavy · Y pick up/throw · triggers/RB dodge · LB ultimate · select taunt
        const now = [b(0), b(2), b(1), b(5) || b(6) || b(7), b(5) || b(6) || b(7), ay > 0.5 || b(13), b(4), b(8) || b(9), b(3)];
        if (now[0] && !padPrev[0]) inp.jump = true;
        if (now[1] && !padPrev[1]) inp.light = true;
        if (now[2] && !padPrev[2]) inp.heavy = true;
        if (now[2]) inp.heavyHeld = true;
        if (now[8] && !padPrev[8]) inp.throw = true;
        if (now[4] && !padPrev[4]) inp.dodge = true;
        if (now[6] && !padPrev[6]) inp.ult = true;
        if (now[7] && !padPrev[7]) inp.taunt = true;
        if (now[5] && !padPrev[5]) inp.down = true;
        padPrev = now;
      }
      let buffer = {}; // action -> frames left
      function humanInput() {
        const inp = { l: keys.has('l'), r: keys.has('r'), u: keys.has('u'), d: keys.has('d'), heavyHeld: keys.has('heavy') };
        for (const a of ACTIONS) if (pressed.has(a)) buffer[a] = 7;
        if (pressed.has('jumpU')) buffer.jump = 7;
        pressed.clear();
        readPad(inp);
        for (const a of ACTIONS) if (inp[a]) buffer[a] = 7;
        for (const a in buffer) { if (buffer[a] > 0) { inp[a] = true; buffer[a]--; } }
        return inp;
      }
      let consumer = null; // the fighter currently reading human input
      function consume(a) { if (consumer && consumer.id === me.id) buffer[a] = 0; }

      /* ---------- fighters ---------- */
      function newFighter(o) {
        return { id: o.id, name: o.name, ch: CHARS[o.ch] ? o.ch : 'daniel', uid: o.uid || null, ph: !!o.ph, bot: !!o.bot, lv: o.lv || 2, owner: o.owner, local: o.owner === myId(),
          x: o.x || 0, y: o.y || -40, vx: 0, vy: 0, face: (o.x || 0) > 0 ? -1 : 1, ground: null, air: 3, dash: 0, gc: 0, chase: 0, spotAir: false, wpn: null, gadget: null, lastW: null, wantPick: 0, upUsed: false, airDodged: false, helpless: false,
          dmg: 0, stocks: o.stocks || 3, dead: false, out: false, gone: false, respawn: 0, inv: 90, stun: 0, freeze: 0, lag: 0, dodge: 0, dcd: 0, cd: 0, drop: 0, ff: false, flash: 0,
          atk: null, code: 0, mvKey: null, mvT: 0, kos: 0, falls: 0, dmgDone: 0, lastHit: null, outAt: 0, seed: Math.random() * 100,
          tx: o.x || 0, ty: o.y || -40, age: 0, bot_t: 0, bot_inp: {},
          meter: 0, team: o.team | 0, buff: null, buffT: 0, shield: false, wallT: 0, wallDir: 0, wallJumps: 0, combo: 0, comboT: 0, lastTarget: null };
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
        const g = { cfg, st, plats, fighters: [], frame: 0, start: 180, limit: 60 * 60 * 4, ended: false, offline: !!cfg.offline, projs: [], rprojs: new Map(), result: null, outCount: 0, lastSend: 0, items: [], ritems: [], pending: new Set(), itemT: 60 * 7, itemN: 0, teams: !!cfg.teams, useItems: true, chaos: cfg.rules === 'chaos', gadRun: 0 };
        g.itemT = 1;
        cfg.roster.forEach((r, i) => {
          const f = newFighter(Object.assign({}, r, { x: st.spawn[i % st.spawn.length], y: -40, stocks: cfg.stocks }));
          f.face = f.x > 0 ? -1 : 1;
          f.tx = f.x; f.ty = f.y;
          g.fighters.push(f);
        });
        return g;
      }
      function startOffline() {
        const roster = [{ id: me.id, name: me.name, ch: myChar, uid: me.uid, ph: !!myPhoto(), owner: me.id, team: 0 }];
        const pool = CHAR_KEYS.filter((k) => k !== myChar);
        for (let i = 0; i < offline.bots; i++) {
          const ch = pool.splice(Math.floor(Math.random() * pool.length), 1)[0] || CHAR_KEYS[i];
          roster.push({ id: 'bot' + i, name: CHARS[ch].name + ' (bot)', ch, bot: 1, lv: offline.lv, owner: me.id, team: (i + 1) % 2 });
        }
        G = makeMatch({ stage: offline.stage === 'random' ? STAGE_KEYS[Math.floor(Math.random() * STAGE_KEYS.length)] : offline.stage, stocks: offline.stocks, roster, offline: true, teams: offline.teams && offline.bots >= 2, rules: offline.rules });
        beginMatch();
      }
      function beginMatch() {
        screen = 'match'; paused = false; keys.clear(); pressed.clear(); buffer = {}; fx.length = 0;
        slowT = 0; flashA = 0; punch = 0; cine = null; endCine = null; combo = null; lastKo = null;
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
        const m = f.wpn ? wmove(f.wpn, key) : MOVES[key];
        f.atk = { k: key, m, t: 0, hit: new Set(), chg: 1, cf: 0, charging: !!m.ch, landed: false };
        if (m.cd) f.cd = m.cd;
        if (key === 'recover') { f.upUsed = true; f.vy = Math.min(f.vy, -2); }
        if (key === 'duik' && f.ground) { f.vy = -11; f.ground = null; }
        if (f.ground && key !== 'dash') f.vx *= 0.3;
      }
      function control(f, inp) {
        const c = chr(f), gnd = !!f.ground;
        const dirX = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
        const sp = f.buff === 'espresso' ? 1.35 : 1;
        if (inp.ult && f.meter >= 100 && G && G.chaos) {
          consume('ult');
          const k = 'u_' + f.ch;
          f.meter = 0; f.helpless = false;
          if (dirX) f.face = dirX;
          startMove(f, k);
          f.inv = Math.max(f.inv, MOVES[k].s + 6);
          startCine(f);
          sendFx({ k: 'ult', id: f.id });
          return;
        }
        if (inp.taunt && gnd) { consume('taunt'); startMove(f, 'taunt'); return; }
        if (inp.throw) {
          consume('throw');
          if (!nearDrop(G, f) && throwThing(f, dirX, inp)) return;
          f.wantPick = 8;
        }
        // dodge: spot / 8 directions in the air; on the ground with a direction it is a dash
        if (inp.dodge && f.wallT <= 0 && (f.dcd <= 0 || f.chase > 0)) {
          consume('dodge');
          const chase = f.dcd > 0;
          f.chase = 0;
          if (f.id === me.id) SND.dodge();
          if (gnd && dirX) { f.dash = 18; f.vx = dirX * 15 * sp; f.face = dirX; f.inv = Math.max(f.inv, 8); f.dcd = Math.max(f.dcd, 24); puff(f.x - dirX * 20, f.y, 5); return; }
          f.dodge = chase ? 14 : 20;
          if (gnd) { f.vx = 0; f.dcd = 60; }
          else {
            const dy = inp.u ? -1 : inp.d ? 1 : 0;
            const n = Math.hypot(dirX, dy) || 1;
            f.spotAir = !dirX && !dy;
            f.vx = f.spotAir ? f.vx * 0.3 : dirX / n * 11; f.vy = f.spotAir ? 0 : dy / n * 11;
            f.dcd = chase ? 75 : 163;
          }
          return;
        }
        const grounded = gnd || f.gc > 0; // gravity cancel: ground attacks in the air
        if (inp.heavy) {
          if (grounded) {
            consume('heavy'); f.gc = 0;
            if (dirX) f.face = dirX;
            startMove(f, inp.d ? 'dsmash' : dirX ? (f.wpn ? c.special : 'fsmash') : 'usmash');
            return;
          }
          if (inp.d) { consume('heavy'); startMove(f, 'dheavy'); return; }
          if (!f.upUsed && f.air > 0) { consume('heavy'); if (dirX) f.face = dirX; f.air--; startMove(f, 'recover'); return; }
        }
        if (inp.light) {
          consume('light');
          if (grounded && dirX) f.face = dirX;
          startMove(f, grounded ? (inp.d ? 'dtilt' : dirX ? 'ftilt' : inp.u ? 'utilt' : 'jab') : (inp.d ? 'dair' : dirX ? 'fair' : inp.u ? 'uair' : 'nair'));
          f.gc = 0;
          return;
        }
        if (inp.jump) {
          if (gnd) { consume('jump'); f.vy = -c.jump * (sp > 1 ? 1.08 : 1); f.ground = null; puff(f.x, f.y, 6); if (f.id === me.id) SND.jump(); }
          else if (f.wallT > 0) { consume('jump'); f.vy = -c.jump * 0.98; f.vx = -f.wallDir * 9; f.face = -f.wallDir; f.wallT = 0; f.ff = false; puff(f.x + f.wallDir * 20, f.y - 50, 6); if (f.id === me.id) SND.jump(); }
          else if (f.air > 0) { consume('jump'); f.air--; f.vy = -c.jump * 0.94; f.ff = false; if (dirX) { f.vx = dirX * c.air; f.face = dirX; } puff(f.x, f.y, 4); if (f.id === me.id) SND.jump(); }
        }
        if (gnd) {
          f.vx += (dirX * c.spd * sp - f.vx) * 0.3;
          if (sp > 1 && dirX && tick % 3 === 0) fx.push({ k: 'p', x: f.x - dirX * 20, y: f.y - 10, vx: -dirX * 2, vy: -1, life: 14, col: 'rgba(255,220,180,.6)', r: 5 });
          if (dirX) f.face = dirX;
          if (inp.down && f.ground && f.ground.soft) { consume('down'); f.drop = 10; f.ground = null; f.y += 2; }
        } else {
          if (dirX) { f.vx += dirX * 0.6; if (Math.abs(f.vx) > c.air * sp) f.vx = Math.sign(f.vx) * Math.max(c.air * sp, Math.abs(f.vx) * 0.96); }
          if (f.wallT > 0 && dirX === f.wallDir && f.vy > 2.5) { f.vy = 2.5; if (tick % 4 === 0) fx.push({ k: 'p', x: f.x + f.wallDir * 20, y: f.y - 30, vx: 0, vy: -1, life: 12, col: 'rgba(255,255,255,.5)', r: 4 }); }
          else f.vx *= 0.985;
          if (inp.d && f.vy > -3) f.ff = true;
        }
      }
      function throwThing(f, dirX, inp) {
        const g = G;
        if (!g || (!f.gadget && !f.wpn)) return false;
        const kind = f.gadget || 'wpn';
        const dir = dirX || f.face;
        let vx = dir * 16, vy = -4;
        if (inp.u) { vx = dir * 4; vy = -17; } else if (inp.d) { vx = dir * 7; vy = 13; }
        const p = { id: f.id + ':t' + g.frame, o: f.id, x: f.x + dir * 22, y: f.y - 72, vx: vx + f.vx * 0.3, vy, life: 60, hit: new Set(), kind, age: 0 };
        if (kind === 'wpn') { p.w = f.wpn; p.grav = 0.25; p.m = THROWN; f.wpn = null; }
        else if (kind === 'bom') { p.life = 180; p.grav = 0.45; f.gadget = null; }
        else if (kind === 'mijn') { p.life = 60 * 12; p.grav = 0.5; f.gadget = null; }
        else { p.life = 160; p.grav = 0.45; p.m = PRIK; f.gadget = null; }
        g.projs.push(p);
        f.face = dir;
        startMove(f, 'gooi');
        SND.swing();
        return true;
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
          if (t === f || atk.hit.has(t.id) || !canBeHit(t) || mates(f, t)) continue;
          if (!overlap(box, hurt(t))) continue;
          atk.hit.add(t.id);
          const dir = m.two ? (t.x >= f.x ? 1 : -1) : f.face;
          const h = { t: t.id, a: f.id, d: Math.round(m.d * chr(f).power * mult * (f.buff === 'kracht' ? 1.4 : 1)), kb: m.kb, kg: m.kg, an: m.an, dir, cm: mult };
          if (t.shield) { blocked(t); deliverHit(g, h, t); continue; }
          deliverHit(g, h, t);
          scored(f, t, h, m);
          spark((box.x + box.w / 2 + t.x) / 2, Math.max(box.y, t.y - HURT_H) + Math.min(box.h, 60) / 2, h.d);
        }
      }
      function mates(a, b) { return !!(G && G.teams && a.team === b.team); }
      function scored(f, t, h, m) {
        f.dmgDone += h.d;
        f.freeze = Math.max(f.freeze, 3 + Math.round(h.d / 4));
        if (!m || !m.ult) f.meter = Math.min(100, f.meter + h.d * 1.25);
        if (f.lastTarget === t.id && f.comboT > 0 && (t.stun > 0 || t.code === 4)) f.combo++; else f.combo = 1;
        f.lastTarget = t.id; f.comboT = 70;
        f.chase = 40;
        if (f.id === me.id && f.combo >= 2) combo = { n: f.combo, t: 80 };
        SND.hit(h.d);
        if (G && G.chaos) fx.push({ k: 'num', x: t.x + (Math.random() - 0.5) * 30, y: t.y - 130, s: '+' + h.d + '%', life: 42, col: h.d >= 18 ? '#ff7a2f' : '#fff' });
        if (h.d >= 15 && !P.reducedMotion()) streak = 14;
        punch = Math.max(punch, Math.min(0.14, h.d / 120));
        if (m && m.ult && !P.reducedMotion()) shake = Math.max(shake, 18);
      }
      function blocked(t) { spark(t.x, t.y - 60, 6); banner(t.x, t.y - 150, 'Geblokt!', '#7fc2ff'); SND.block(); }
      function deliverHit(g, h, t) {
        if (t.local) applyHit(g, t, h);
        else if (room) room.send('hit', h, { to: t.owner });
      }
      function applyHit(g, t, h) {
        if (!canBeHit(t) || t.dodge > 4) return;
        if (t.shield) { t.shield = false; if (t.buff === 'schild') { t.buff = null; t.buffT = 0; } t.inv = Math.max(t.inv, 30); if (t.id === me.id || !G.offline) blocked(t); return; }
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
        t.meter = Math.min(100, t.meter + h.d * 0.8);
        t.combo = 0;
        let kb = (h.kb + t.dmg * h.kg) * (1 + ((h.cm || 1) - 1) * 0.6) / c.weight;
        const rad = h.an * Math.PI / 180;
        t.vx = Math.cos(rad) * kb * h.dir;
        t.vy = -Math.sin(rad) * kb;
        if (t.ground && t.vy > 0) t.vy = -t.vy * 0.4;
        if (t.vy < 0) t.ground = null;
        t.stun = Math.min(75, Math.round(kb * 0.65 + 6));
        t.atk = null; t.dodge = 0; t.helpless = false; t.upUsed = false; t.airDodged = false; t.ff = false;
        if (t.air <= 0) t.air = 1; // hit while out of jumps: one extra jump
        t.dash = 0; t.gc = 0;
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
              Object.assign(f, { dead: false, x: sx, y: -430, vx: 0, vy: 0, dmg: 0, inv: 120, stun: 0, atk: null, helpless: false, upUsed: false, air: 3, dash: 0, gc: 0, wpn: null, gadget: null, ground: null, lastHit: null, dodge: 0, buff: null, buffT: 0, shield: false, wallT: 0 });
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
        if (f.wallT > 0) f.wallT--;
        if (f.gc > 0) f.gc--;
        if (f.chase > 0) f.chase--;
        if (f.wantPick > 0) f.wantPick--;
        if (f.comboT > 0) f.comboT--;
        if (f.buffT > 0 && --f.buffT === 0) { if (f.buff === 'schild') f.shield = false; f.buff = null; }
        if (f.shield && !f.buff) f.shield = false;
        // state machine
        if (f.stun > 0) {
          f.stun--;
          f.vx *= 0.975; if (f.vy < 0) f.vy *= 0.985;
        } else if (f.lag > 0) {
          f.lag--; f.vx *= 0.8;
        } else if (f.dash > 0) {
          f.dash--;
          if (f.dash < 12 && (inp.jump || inp.light || inp.heavy || inp.throw)) { f.dash = 0; control(f, inp); }
          else { f.vx *= 0.94; if (!f.ground) f.dash = 0; }
        } else if (f.dodge > 0) {
          if (f.spotAir && !f.ground && (inp.light || inp.heavy) && f.dodge < 18) { f.dodge = 0; f.spotAir = false; f.gc = 8; control(f, inp); }
          else { f.dodge--; if (f.ground) f.vx *= 0.9; else { f.vx *= 0.93; f.vy *= 0.93; } if (!f.dodge) f.spotAir = false; }
        } else if (f.atk) {
          stepAtk(g, f, inp);
        } else {
          control(f, inp);
        }
        physics(g, f);
        // code for rendering / network
        if (f.dash > 0 && tick % 3 === 0) fx.push({ k: 'ghost', f: snapshot(f), life: 10 });
        f.code = f.stun > 0 ? 4 : f.dodge > 0 ? 5 : f.dash > 0 ? 1 : f.atk ? (f.atk.charging && f.atk.t >= f.atk.m.s - 1 ? 8 : 3) : f.helpless ? 6 : f.ground ? (Math.abs(f.vx) > 1 ? 1 : 0) : 2;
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
            if (a.t === 1 && f.ground) { f.vy = -12; f.ground = null; }
            if (a.t >= m.s && !f.ground && !a.landed) { f.vx = f.face * 12.5; f.vy = 12.5; }
            if (f.ground && a.t > m.s) { a.t = Math.max(a.t, m.s + m.a); }
            break;
          case 'beker':
            if (a.t === m.s && g.projs.filter((p) => p.o === f.id && !p.kind).length < 2) g.projs.push({ id: f.id + ':' + g.frame, o: f.id, x: f.x + f.face * 24, y: f.y - 84, vx: f.face * 11 + f.vx * 0.3, vy: -7.5, life: 100, hit: new Set() });
            break;
          case 'ftilt': case 'fair': case 'jab': case 'dair': case 'nair':
            if (f.wpn === 'niet' && a.t === m.s) {
              const shots = a.k === 'nair' ? [[1, 0], [-1, 0]] : a.k === 'dair' ? [[0.5, 1]] : [[1, 0]];
              for (const [sx, sy] of shots) g.projs.push({ id: f.id + ':n' + g.frame + sx, o: f.id, x: f.x + f.face * sx * 24, y: f.y - 76, vx: f.face * sx * 19, vy: sy * 17, life: 32, hit: new Set(), kind: 'niet', grav: 0, m: NIET });
              SND.swing();
            }
            break;
          case 'u_damien':
            if (a.t === 1 && f.ground) { f.vy = -17; f.ground = null; }
            if (a.t === m.s - 1 && !a.landed && !f.ground) { if (f.vy > -2) f.vy = 26; f.vx *= 0.8; a.t--; return; }
            if (a.t === m.s + 1) { ultBoom(f.x, f.y, 430, chr(f).acc); }
            break;
          case 'u_chris':
            if (act) { f.vx = f.face * 30; f.vy = Math.min(f.vy, 0.4); if (tick % 2 === 0) fx.push({ k: 'ghost', f: snapshot(f), life: 14 }); }
            break;
          case 'u_daniel':
            if (a.t === m.s) {
              const foes = g.fighters.filter((t) => t !== f && !t.dead && !t.out && !t.gone && !mates(f, t));
              const xs = [];
              for (const t of foes) for (let k = -1; k <= 1; k++) xs.push(t.x + k * 80 + (Math.random() - 0.5) * 30);
              for (let k = 0; k < 5; k++) xs.push((Math.random() - 0.5) * 1100);
              xs.forEach((x, i) => g.projs.push({ id: f.id + ':r' + g.frame + ':' + i, o: f.id, x, y: -760 - (i % 4) * 130, vx: (Math.random() - 0.5) * 2, vy: 5, life: 220, hit: new Set(), m: MOVES.u_daniel, big: 1 }));
            }
            break;
          case 'u_roderick':
            if (act && tick % 2 === 0 && !P.reducedMotion()) shake = Math.max(shake, 5);
            break;
          case 'u_kyaro':
            if (a.t === 1) { f.vy = -22; f.ground = null; }
            if (a.t === m.s) {
              const t = nearestFoe(g, f);
              let dx = t ? t.x - f.x : f.face * 300, dy = t ? t.y - 40 - f.y : 400;
              if (dy < 120) dy = 120;
              const n = Math.hypot(dx, dy) || 1;
              a.ax = dx / n * 25; a.ay = dy / n * 25; f.face = dx >= 0 ? 1 : -1;
            }
            if (a.t > m.s && !a.landed) { f.vx = a.ax; f.vy = a.ay; if (tick % 2 === 0) fx.push({ k: 'p', x: f.x, y: f.y - 50, vx: -a.ax * 0.2, vy: -a.ay * 0.2, life: 22, col: tick % 4 ? '#ff7a2f' : '#ffd23f', r: 12 }); }
            if (a.boom) {
              a.boom = false;
              ultBoom(f.x, f.y, 240, '#ff7a2f');
              tryHits(g, f, { x: f.x - 230, y: f.y - 190, w: 460, h: 200 }, BOOM, 1);
              if (f.atk !== a) return;
              a.t = m.s + m.a;
            }
            break;
          case 'u_niru':
            if (a.t === m.s - 5) {
              const t = nearestFoe(g, f);
              if (t) {
                puff(f.x, f.y - 40, 10);
                fx.push({ k: 'ghost', f: snapshot(f), life: 20 });
                const side = -(t.face || 1);
                f.x = t.x + side * 70; f.y = t.y; f.vx = 0; f.vy = 0; f.face = -side; f.ground = null;
                puff(f.x, f.y - 40, 10);
                fx.push({ k: 'ring', x: f.x, y: f.y - 60, life: 12, r: 40 });
              }
            }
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
            if (!wasG && f.vy > 10) { puff(f.x, f.y, 7); if (f.id === me.id) SND.land(); }
            f.y = p.y; f.vy = 0; f.ground = p;
            continue;
          }
          if (!p.soft && f.x + HURT_W > p.x && f.x - HURT_W < p.x + p.w && f.y > p.y + 1 && f.y - 90 < p.y + p.h) {
            if (py - 90 >= p.y + p.h - 2) { f.y = p.y + p.h + 90; if (f.vy < 0) f.vy = f.stun > 0 ? -f.vy * 0.4 : 0; }
            else if (px <= p.x + p.w / 2) { f.x = p.x - HURT_W; f.vx = f.stun > 0 ? -f.vx * 0.5 : Math.min(0, f.vx); if (f.stun <= 0 && !f.ground) { f.wallT = 8; f.wallDir = 1; f.air = 3; f.upUsed = false; } }
            else { f.x = p.x + p.w + HURT_W; f.vx = f.stun > 0 ? -f.vx * 0.5 : Math.max(0, f.vx); if (f.stun <= 0 && !f.ground) { f.wallT = 8; f.wallDir = -1; f.air = 3; f.upUsed = false; } }
          }
        }
        if (f.ground) {
          if (!wasG) {
            f.air = 3; f.upUsed = false; f.helpless = false; f.airDodged = false; f.ff = false; f.spotAir = false;
            if (f.dcd > 75) f.dcd = 75;
            if (!f.atk && f.stun <= 0 && f.dodge <= 0) f.lag = Math.max(f.lag, 4);
            if (f.atk) {
              const k = f.atk.k;
              if (k === 'stamp' && !f.atk.landed) { f.atk.landed = true; f.atk.t = MOVES.stamp.s - 4; }
              else if (k === 'u_damien') { if (!f.atk.landed && f.atk.t >= MOVES.u_damien.s - 2) { f.atk.landed = true; f.atk.t = MOVES.u_damien.s - 1; } }
              else if (k === 'u_kyaro') { if (f.atk.t > MOVES.u_kyaro.s && !f.atk.landed) { f.atk.landed = true; f.atk.boom = true; } }
              else if (f.atk.m.ult || k === 'taunt') { /* keep going */ }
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
        const k = ev.by && ev.by !== ev.id && g.fighters.find((x) => x.id === ev.by);
        if (k) k.kos++;
        // blast effect
        const b = g.st.blast;
        const x = Math.max(b.l + 60, Math.min(b.r - 60, ev.x)), y = Math.max(b.t + 60, Math.min(b.b - 60, ev.y));
        fx.push({ k: 'blast', x, y, a: Math.atan2(-y - 150, -x), life: 50, col: f ? chr(f).head : '#fff' });
        fx.push({ k: 'shock', x, y, r: 420, life: 26, max: 26, col: f ? chr(f).head : '#fff' });
        for (let i = 0; i < 24; i++) fx.push({ k: 'p', x, y, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 40, col: f ? chr(f).head : '#fff', r: 6 });
        banner(x * 0.6, y * 0.6, 'KO!', '#ffc928');
        if (k && f) fx.push({ k: 'sub', s: k.name.replace(' (bot)', '') + ' → ' + f.name.replace(' (bot)', ''), life: 120 });
        flashA = 0.55; SND.ko();
        lastKo = { x: ev.x, y: ev.y };
        if (!P.reducedMotion()) shake = Math.max(shake, 14);
      }
      function boomFx(x, y, r) {
        fx.push({ k: 'boom', x, y, r, life: 22 });
        for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, sp = 4 + Math.random() * 12; fx.push({ k: 'p', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, life: 22 + Math.random() * 14, col: i % 3 ? '#ff9a2e' : '#ffe45c', r: 6 + Math.random() * 6 }); }
        SND.boom();
        if (!P.reducedMotion()) shake = Math.max(shake, 12);
      }
      function explode(g, p, pm) {
        const o = g.fighters.find((x) => x.id === p.o);
        boomFx(p.x, p.y, pm.r);
        sendFx({ k: 'boom', x: Math.round(p.x), y: Math.round(p.y), r: pm.r });
        for (const t of g.fighters) {
          if (!canBeHit(t) || (o && t !== o && mates(o, t))) continue;
          const hb = hurt(t);
          const cx = Math.max(hb.x, Math.min(p.x, hb.x + hb.w)), cy = Math.max(hb.y, Math.min(p.y, hb.y + hb.h));
          if (Math.hypot(cx - p.x, cy - p.y) > pm.r) continue;
          const h = { t: t.id, a: p.o, d: pm.d, kb: pm.kb, kg: pm.kg, an: pm.an, dir: t.x >= p.x ? 1 : -1, cm: 1 };
          if (t.shield) { blocked(t); deliverHit(g, h, t); continue; }
          deliverHit(g, h, t);
          if (o && o !== t) scored(o, t, h, pm);
        }
      }
      function stepProjs(g) {
        for (const p of g.projs) {
          p.age = (p.age || 0) + 1;
          const kind = p.kind || 'mug';
          const bouncy = kind === 'bom' || kind === 'prik' || kind === 'mijn';
          p.life--;
          if (p.stuck) { if (p.pl) { p.x = p.pl.x + p.ox; p.y = p.pl.y; } }
          else {
            const py = p.y;
            p.vy += p.grav != null ? p.grav : 0.4; p.x += p.vx; p.y += p.vy;
            if (bouncy) {
              for (const pl of g.plats) {
                if (p.vy >= 0 && p.x > pl.x && p.x < pl.x + pl.w && py <= pl.y + 1 && p.y >= pl.y) {
                  p.y = pl.y;
                  if (kind === 'mijn') { p.stuck = 1; p.vx = 0; p.vy = 0; p.pl = pl; p.ox = p.x - pl.x; }
                  else { p.vy = -p.vy * 0.62; p.vx *= 0.86; if (Math.abs(p.vy) < 2.5) p.vy = 0; }
                } else if (!pl.soft && p.y > pl.y + 6 && p.y < pl.y + pl.h && p.x > pl.x && p.x < pl.x + pl.w) { p.vx = -p.vx * 0.7; p.x += p.vx * 2; }
              }
            }
          }
          if (p.y > g.st.blast.b) { p.life = 0; continue; }
          if (kind === 'bom' || kind === 'mijn') {
            let boom = p.life <= 0;
            if (!boom && (kind === 'bom' ? p.age > 6 : p.stuck && p.age > 40)) {
              const zone = kind === 'bom' ? { x: p.x - 16, y: p.y - 16, w: 32, h: 32 } : { x: p.x - 44, y: p.y - 30, w: 88, h: 34 };
              const po = g.fighters.find((x) => x.id === p.o);
              for (const t of g.fighters) {
                if (!canBeHit(t) || (t.id === p.o && kind === 'bom' && p.age < 45) || (po && t !== po && mates(po, t))) continue;
                if (overlap(zone, hurt(t))) { boom = true; break; }
              }
            }
            if (boom) { p.life = 0; explode(g, p, kind === 'bom' ? BOMB : MINE); }
            continue;
          }
          const box = { x: p.x - 13, y: p.y - 13, w: 26, h: 26 };
          for (const t of g.fighters) {
            const po = g.fighters.find((x) => x.id === p.o);
            if (t.id === p.o || p.hit.has(t.id) || !canBeHit(t) || (po && mates(po, t))) continue;
            if (overlap(box, hurt(t))) {
              p.hit.add(t.id);
              if (kind === 'prik') { p.vx = -p.vx * 0.5; p.vy = -7; } else p.life = 0;
              const o = po;
              const pm = p.m || MOVES.beker;
              const h = { t: t.id, a: p.o, d: Math.round(pm.d * (o && o.buff === 'kracht' ? 1.4 : 1)), kb: pm.kb, kg: pm.kg, an: pm.an, dir: p.vx >= 0 ? 1 : -1, cm: 1 };
              if (kind === 'prik') h.dir = t.x >= p.x ? 1 : -1;
              if (t.shield) { blocked(t); deliverHit(g, h, t); continue; }
              deliverHit(g, h, t);
              if (o) scored(o, t, h, pm);
              spark(p.x, p.y, 8);
            }
          }
          if (!bouncy) for (const pl of g.plats) if (!pl.soft && p.x > pl.x && p.x < pl.x + pl.w && p.y > pl.y && p.y < pl.y + pl.h) { p.life = 0; spark(p.x, pl.y, 4); }
        }
        g.projs = g.projs.filter((p) => p.life > 0);
      }

      function nearestFoe(g, f) {
        let best = null, bd = 1e9;
        for (const t of g.fighters) {
          if (t === f || t.dead || t.out || t.gone || mates(f, t)) continue;
          const d = Math.hypot(t.x - f.x, t.y - f.y);
          if (d < bd) { bd = d; best = t; }
        }
        return best;
      }
      function snapshot(f) { return { x: f.x, y: f.y, face: f.face, code: f.code, mvKey: f.mvKey, mvT: f.mvT, ch: f.ch, vx: f.vx, inv: 0, flash: 0, seed: f.seed, dead: false }; }
      function ultBoom(x, y, r, col) {
        fx.push({ k: 'wave', x, y, r, life: 30, col });
        for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI, s = 6 + Math.random() * 16; fx.push({ k: 'p', x: x + (Math.random() - 0.5) * r, y, vx: Math.cos(a) * s * (Math.random() < 0.5 ? -1 : 1), vy: -Math.sin(a) * s, life: 30 + Math.random() * 20, col: i % 3 ? col : '#fff', r: 5 + Math.random() * 6 }); }
        SND.boom();
        if (!P.reducedMotion()) shake = Math.max(shake, 22);
        flashA = Math.max(flashA, 0.35);
      }
      function startCine(f) {
        const u = ULTS[f.ch] || ['Ultimate', ''];
        cine = { id: f.id, name: f.name.replace(' (bot)', ''), ult: u[0], col: chr(f).body, acc: chr(f).head, t: 75, x: f.x, y: f.y };
        SND.ult();
        if (G && G.offline) slowT = Math.max(slowT, 26);
        punch = Math.max(punch, 0.25);
      }
      /* items (power-ups) — spawned and owned by the host, picked up by whoever touches them */
      const itemAuth = (g) => g.offline || isHost();
      function spawnItem(g, t, x) {
        if (!t) {
          if (g.chaos && Math.random() < 0.3) t = ITEM_KEYS[Math.floor(Math.random() * ITEM_KEYS.length)];
          else if (g.gadRun >= 2 || Math.random() < 0.55) t = 'wapen';
          else t = GADGET_KEYS[Math.floor(Math.random() * GADGET_KEYS.length)];
        }
        if (GADGETS[t]) g.gadRun++; else if (t === 'wapen') g.gadRun = 0;
        if (x == null) { const p = g.plats[Math.floor(Math.random() * g.plats.length)]; x = p.x + 30 + Math.random() * Math.max(1, p.w - 60); }
        g.items.push({ id: (g.itemN++) + ':' + Math.floor(Math.random() * 1e6), t, x, y: -900 - Math.random() * 200, vy: 0, ground: false, life: 60 * (t === 'wapen' ? 30 : GADGETS[t] ? 15 : 20) });
      }
      const keyed = (it) => it.t === 'wapen' || !!GADGETS[it.t];
      const canTake = (f, it) => it.t === 'wapen' ? !f.wpn : GADGETS[it.t] ? !f.gadget : true;
      const dropBox = (it) => ({ x: it.x - 34, y: it.y - 50, w: 68, h: 50 });
      function nearDrop(g, f) {
        if (!g) return false;
        const hb = hurt(f);
        for (const it of itemAuth(g) ? g.items : g.ritems) if (keyed(it) && canTake(f, it) && !g.pending.has(it.id) && overlap(hb, dropBox(it))) return true;
        return false;
      }
      function stepItems(g) {
        if (itemAuth(g)) {
          if (--g.itemT <= 0) {
            if (g.itemN === 0) { const sp = g.st.spawn; spawnItem(g, 'wapen', sp[0] * 0.6); spawnItem(g, 'wapen', sp[1] * 0.6); spawnItem(g, 'wapen'); g.itemT = 60 * 6; }
            else { g.itemT = Math.round(60 * (5 + Math.random() * 3)); if (g.items.length < 5) spawnItem(g); }
          }
          for (const it of g.items) {
            it.life--;
            if (!it.ground) {
              const py = it.y; it.vy = Math.min(it.vy + 0.3, keyed(it) ? 10 : 6); it.y += it.vy;
              for (const p of g.plats) if (it.x >= p.x && it.x <= p.x + p.w && py <= p.y && it.y >= p.y) { it.y = p.y; it.vy = 0; it.ground = true; it.pl = p; it.ox = it.x - p.x; }
            } else if (it.pl) { it.x = it.pl.x + it.ox; it.y = it.pl.y; }
          }
          g.items = g.items.filter((it) => it.life > 0 && it.y < g.st.blast.b);
        }
        const list = itemAuth(g) ? g.items : g.ritems;
        for (const f of g.fighters) {
          if (!f.local || f.dead || f.out || f.gone) continue;
          const hb = hurt(f);
          for (const it of list) {
            if (g.pending.has(it.id)) continue;
            if (keyed(it) && (f.wantPick <= 0 || !canTake(f, it))) continue;
            if (!overlap(hb, dropBox(it))) continue;
            f.wantPick = 0;
            if (itemAuth(g)) { g.items = g.items.filter((x) => x !== it); gotItem(g, { i: it.id, t: it.t, f: f.id }); if (room && !g.offline) room.send('got', { i: it.id, t: it.t, f: f.id }); }
            else { g.pending.add(it.id); room && room.send('pick', { i: it.id, f: f.id }, { to: hostOf() && hostOf().id }); }
            break;
          }
        }
      }
      function gotItem(g, d) {
        g.ritems = g.ritems.filter((x) => x.id !== d.i);
        g.pending.delete(d.i);
        const f = g.fighters.find((x) => x.id === d.f);
        const def = DROPS[d.t];
        if (!f || !def) return;
        if (keyed(d)) {
          SND.pick();
          for (let i = 0; i < 10; i++) fx.push({ k: 'p', x: f.x, y: f.y - 60, vx: (Math.random() - 0.5) * 10, vy: (Math.random() - 0.5) * 10, life: 20, col: '#fff', r: 4 });
          if (!f.local) return;
          if (d.t === 'wapen') {
            if (f.wpn) return;
            const kit = KITS[f.ch] || ['paraplu', 'bezem'];
            f.wpn = f.lastW === kit[0] ? kit[1] : kit[0];
            f.lastW = f.wpn;
            banner(f.x, f.y - 160, WEAPONS[f.wpn].name + '!', WEAPONS[f.wpn].col);
          } else { if (f.gadget) return; f.gadget = d.t; banner(f.x, f.y - 160, GADGETS[d.t].name + '!', GADGETS[d.t].col); }
          return;
        }
        banner(f.x, f.y - 160, def.txt, def.col);
        for (let i = 0; i < 16; i++) fx.push({ k: 'p', x: f.x, y: f.y - 60, vx: (Math.random() - 0.5) * 12, vy: (Math.random() - 0.5) * 12, life: 26, col: def.col, r: 5 });
        SND.pick();
        if (!f.local) return;
        if (d.t === 'espresso' || d.t === 'kracht') { f.buff = d.t; f.buffT = 60 * 9; f.shield = false; }
        else if (d.t === 'schild') { f.buff = 'schild'; f.buffT = 60 * 15; f.shield = true; }
        else if (d.t === 'herstel') f.dmg = Math.max(0, f.dmg - 40);
        else if (d.t === 'energie') f.meter = Math.min(100, f.meter + 60);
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
            if (b.wallT > 0) inp.jump = true;
            else if (b.air > 1 && Math.random() < 0.75) inp.jump = true;
            else if (!b.upUsed && b.air > 0 && (b.y > main.y - 60 || Math.random() < 0.3)) inp.heavy = true;
            else if (b.air > 0) inp.jump = true;
          }
          b.bot_t = 2;
          b.bot_inp = inp;
          return inp;
        }
        if (g.chaos && b.meter >= 100 && Math.random() < 0.25 * lv) {
          const t = nearestFoe(g, b);
          if (t && (b.ch === 'daniel' || b.ch === 'niru' || b.ch === 'kyaro' || (b.ch === 'roderick' && Math.abs(t.y - b.y) < 80 && Math.abs(t.x - b.x) < 700) || Math.hypot(t.x - b.x, t.y - b.y) < 260)) {
            b.face = t.x >= b.x ? 1 : -1; inp[b.face > 0 ? 'r' : 'l'] = true; inp.ult = true; b.bot_inp = {}; return inp;
          }
        }
        let tgt = null, bd = 1e9;
        for (const f of g.fighters) {
          if (f === b || f.dead || f.out || f.gone || mates(b, f)) continue;
          const d = Math.hypot(f.x - b.x, (f.y - b.y) * 1.4) - (f.bot ? 0 : 120);
          if (d < bd) { bd = d; tgt = f; }
        }
        // grab a weapon or gadget nearby
        const items = itemAuth(g) ? g.items : g.ritems;
        const want = (x) => x.ground && (DROPS[x.t] && (keyed(x) ? canTake(b, x) : true)) && Math.abs(x.x - b.x) < (b.wpn ? 260 : 620) && Math.abs(x.y - b.y) < 160;
        const it = items.filter(want).sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x))[0];
        if (it && (bd > 200 || !b.wpn)) {
          if (Math.abs(it.x - b.x) < 26 && Math.abs(it.y - b.y) < 60) { inp.throw = true; b.bot_inp = {}; return inp; }
          inp[it.x > b.x ? 'r' : 'l'] = true; if (it.y < b.y - 60 && Math.random() < 0.3) inp.jump = true;
          b.bot_inp = { l: inp.l, r: inp.r }; return inp;
        }
        if (!tgt) { b.bot_inp = inp; return inp; }
        const dx = tgt.x - b.x, dy = tgt.y - b.y, adx = Math.abs(dx);
        const aggr = lv === 1 ? 0.35 : lv === 2 ? 0.6 : 0.85;
        const edgeL = main.x + 40, edgeR = main.x + main.w - 40;
        const side = dx > 0 ? 'r' : 'l';
        if (b.gadget && adx < 460 && adx > 90 && Math.random() < 0.08 * lv) { b.face = dx >= 0 ? 1 : -1; inp[side] = true; if (dy < -120) inp.u = true; inp.throw = true; b.bot_inp = {}; return inp; }
        if (adx > 70) { if (!((dx < 0 && b.x < edgeL) || (dx > 0 && b.x > edgeR)) || tgt.y < main.y - 40) inp[side] = true; }
        else if (b.face !== Math.sign(dx) && Math.random() < 0.5) inp[side] = true;
        if (dy < -110 && adx < 220 && Math.random() < 0.25) inp.jump = true;
        if (b.ground && b.ground.soft && dy > 80 && Math.random() < 0.3) inp.down = true;
        const reach = chr(b).reach * (b.wpn ? WEAPONS[b.wpn].reach : 1);
        const close = adx < 95 * reach && Math.abs(dy) < 90;
        if (tgt.code === 3 && adx < 120 && Math.random() < lv * 0.08) { inp.dodge = true; inp[dx > 0 ? 'l' : 'r'] = Math.random() < 0.5; }
        else if (close && Math.random() < aggr) {
          b.face = dx >= 0 ? 1 : -1;
          if (dy < -60) { inp.u = true; inp.light = true; }
          else if (!b.ground && dy > 60) { inp.d = true; inp.heavy = Math.random() < 0.5; inp.light = !inp.heavy; }
          else if (b.ground && tgt.dmg > 85 && Math.random() < 0.55) { inp.heavy = true; inp.heavyHeld = Math.random() < 0.5; inp[side] = Math.random() < 0.6; }
          else if (b.ground && b.wpn && Math.random() < 0.15) { inp.heavy = true; inp[side] = true; }
          else inp.light = true;
        } else if (adx < 460 && adx > 160 && Math.abs(dy) < 60 && b.ground && b.wpn && Math.random() < 0.05 * lv && (b.wpn === 'niet' || b.ch === 'daniel' || b.ch === 'chris')) {
          b.face = dx >= 0 ? 1 : -1; inp[side] = true;
          if (b.wpn === 'niet') inp.light = true; else inp.heavy = true;
        } else if (b.wpn && adx > 260 && adx < 520 && Math.abs(dy) < 50 && Math.random() < 0.01 * lv) { b.face = dx >= 0 ? 1 : -1; inp[side] = true; inp.throw = true; }
        b.bot_inp = { l: inp.l, r: inp.r, u: inp.u, d: inp.d, heavyHeld: inp.heavyHeld };
        return inp;
      }

      /* ---------- remote fighters (network) ---------- */
      function packFighter(f) {
        return [f.id, f.name, f.ch, f.ph ? 1 : 0, f.uid || '', Math.round(f.x), Math.round(f.y), Math.round(f.vx * 10), Math.round(f.vy * 10), f.face, f.code, f.mvKey ? MOVE_IX[f.mvKey] : -1, f.mvT, Math.round(f.dmg), f.stocks, f.inv > 0 ? 1 : 0, f.dead ? 1 : 0, f.out ? 1 : 0, f.flash, f.bot ? 1 : 0, Math.round(f.meter), f.team | 0, f.buff === 'espresso' ? 1 : f.buff === 'kracht' ? 2 : 0, f.shield ? 1 : 0, f.wpn ? WEAPON_KEYS.indexOf(f.wpn) : -1, f.gadget ? GADGET_KEYS.indexOf(f.gadget) : -1];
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
          f.meter = +a[20] || 0; f.team = a[21] | 0; f.buff = a[22] === 1 ? 'espresso' : a[22] === 2 ? 'kracht' : null; f.shield = !!a[23];
          f.wpn = WEAPON_KEYS[a[24]] || null; f.gadget = GADGET_KEYS[a[25]] || null;
          f.age = 0;
        }
        if (Array.isArray(d.pr)) g.rprojs.set(from, d.pr.slice(0, 30).map((p) => ({ x: +p[0] || 0, y: +p[1] || 0, vx: +p[2] || 0, vy: +p[3] || 0, big: !!p[4], kind: PKIND[p[5] | 0] || 'mug', stuck: !!p[6], w: WEAPON_KEYS[p[7]] || null })));
        if (Array.isArray(d.it)) { const h = hostOf(); if (h && h.id === from) g.ritems = d.it.slice(0, 6).filter((x) => Array.isArray(x) && DROPS[x[1]] && !g.pending.has(x[0])).map((x) => ({ id: String(x[0]), t: x[1], x: +x[2] || 0, y: +x[3] || 0, ground: !!x[4] })); }
      }
      function stepRemote(f) {
        if (f.age++ < 10) { f.tx += f.vx; f.ty += f.vy; }
        f.x += (f.tx - f.x) * 0.4; f.y += (f.ty - f.y) * 0.4;
        if (f.mvKey) f.mvT++;
        if (f.flash > 0) f.flash--;
      }

      /* ---------- effects ---------- */
      function spark(x, y, d) {
        fx.push({ k: 'hit', x, y, s: 24 + d * 2.4, a: Math.random() * TAU, n: d >= 14 ? 10 : 8, life: 11, max: 11 });
        const n = 5 + Math.min(10, d);
        for (let i = 0; i < n; i++) { const a = Math.random() * TAU, sp = 7 + Math.random() * (6 + d * 0.7); fx.push({ k: 'ln', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 10, max: 10 }); }
        fx.push({ k: 'ring', x, y, life: 12, r: 12 + d * 2 });
      }
      function puff(x, y, n) {
        const col = (G && G.st.dust) || '#ffffff';
        for (let i = 0; i < n; i++) fx.push({ k: 'dust', x: x + (Math.random() - 0.5) * 36, y: y - 4 - Math.random() * 8, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 1.6, r: 6 + Math.random() * 7, life: 24, max: 24, col });
      }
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
        else if (e === 'hit') { if (G && !G.offline && d) { const t = G.fighters.find((x) => x.id === d.t && x.local); const a = G.fighters.find((x) => x.id === d.a); if (t && typeof d.d === 'number') { applyHit(G, t, { t: d.t, a: d.a, d: Math.max(0, Math.min(40, d.d)), kb: +d.kb || 0, kg: +d.kg || 0, an: +d.an || 0, dir: d.dir === -1 ? -1 : 1, cm: Math.min(1.6, +d.cm || 1) }); if (a) spark(t.x, t.y - 60, d.d); SND.hit(d.d); fx.push({ k: 'num', x: t.x, y: t.y - 120, s: '+' + Math.round(d.d) + '%', life: 42, col: d.d >= 18 ? '#ff7a2f' : '#fff' }); } } }
        else if (e === 'ko') { if (G && !G.offline && d) handleKo(G, d); }
        else if (e === 'fx') {
          if (G && d && d.k === 'txt') banner(+d.x || 0, +d.y || 0, String(d.s).slice(0, 20), '#fff');
          if (G && d && d.k === 'ult') { const f = G.fighters.find((x) => x.id === d.id); if (f) startCine(f); }
          if (G && d && d.k === 'boom') boomFx(+d.x || 0, +d.y || 0, Math.min(200, +d.r || 100));
        }
        else if (e === 'pick') { if (G && !G.offline && isHost() && d) { const it = G.items.find((x) => x.id === d.i); if (it) { G.items = G.items.filter((x) => x !== it); const msg = { i: it.id, t: it.t, f: String(d.f) }; room.send('got', msg); gotItem(G, msg); } } }
        else if (e === 'got') { if (G && !G.offline && d && DROPS[d.t]) { G.pending.delete(d.i); gotItem(G, d); } }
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
        const teams = hostCfg.teams && roster.length >= 3 ? 1 : 0;
        roster.forEach((r, i) => { r.team = teams ? i % 2 : 0; });
        const stage = hostCfg.stage === 'random' ? STAGE_KEYS[Math.floor(Math.random() * STAGE_KEYS.length)] : hostCfg.stage;
        const d = { stage, stocks: hostCfg.stocks, roster, teams, rules: hostCfg.rules === 'chaos' ? 'chaos' : 'klassiek' };
        room.send('start', d);
        netStart(d);
      }
      function netStart(d) {
        G = makeMatch({ stage: STAGES[d.stage] ? d.stage : 'zaal', stocks: Math.max(1, Math.min(5, d.stocks | 0 || 3)), roster: d.roster.slice(0, MAX_FIGHTERS), offline: false, teams: !!d.teams, rules: d.rules === 'chaos' ? 'chaos' : 'klassiek' });
        G.spectator = !G.fighters.some((f) => f.id === me.id);
        beginMatch();
      }

      /* ---------- match flow ---------- */
      function checkEnd(g) {
        if (g.ended || g.frame < g.start + 30) return;
        if (!g.offline && !isHost()) return;
        const alive = g.fighters.filter((f) => !f.out && !f.gone && f.stocks > 0);
        const timeUp = g.frame - g.start >= g.limit;
        const aliveTeams = new Set(alive.map((f) => f.team));
        if ((g.teams ? aliveTeams.size <= 1 : alive.length <= 1) || timeUp) {
          let winTeam = -1;
          if (g.teams) {
            const score = [0, 1].map((t) => g.fighters.filter((f) => f.team === t && !f.gone).reduce((s, f) => s + Math.max(0, f.stocks), 0));
            winTeam = score[0] === score[1] ? -1 : score[0] > score[1] ? 0 : 1;
          }
          const order = g.fighters.slice().sort((a, b) => (g.teams ? (b.team === winTeam) - (a.team === winTeam) : 0) || (b.out || b.gone ? 0 : 1) - (a.out || a.gone ? 0 : 1) || b.stocks - a.stocks || (b.outAt || 0) - (a.outAt || 0) || a.dmg - b.dmg);
          const res = { rank: order.map((f) => f.id), kos: Object.fromEntries(g.fighters.map((f) => [f.id, f.kos])), falls: Object.fromEntries(g.fighters.map((f) => [f.id, f.falls])), dmg: Object.fromEntries(g.fighters.map((f) => [f.id, Math.round(f.dmgDone)])), time: timeUp, team: winTeam };
          if (room && !g.offline) room.send('end', res);
          finishMatch(res);
        }
      }
      function finishMatch(res) {
        if (!G || G.ended) return;
        G.ended = true;
        G.result = res;
        endCine = { t: 150, x: lastKo ? lastKo.x : 0, y: lastKo ? lastKo.y : -100 };
        slowT = 90;
        SND.win();
        const mine = G.fighters.find((f) => f.id === me.id);
        let score = 0, outcome = null;
        if (mine && res && Array.isArray(res.rank)) {
          const place = res.rank.indexOf(me.id) + 1;
          const kos = (res.kos && res.kos[me.id]) | 0, dmg = (res.dmg && res.dmg[me.id]) | 0;
          const won = G.teams ? res.team === mine.team : place === 1;
          score = kos * 100 + dmg + (won ? 300 : 0) + Math.max(0, (G.fighters.length - place)) * 25;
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
        if (slowT > 0) slowT--;
        if (endCine && endCine.t > 0) endCine.t--;
        if (cine && --cine.t <= 0) cine = null;
        if (combo && --combo.t <= 0) combo = null;
        flashA *= 0.9; punch *= 0.9; if (streak > 0) streak--;
        acc += dt * (slowT > 0 ? 0.3 : 1);
        let n = 0;
        while (acc >= 1 / 60 && n < 5) { acc -= 1 / 60; n++; step(); }
        if (n === 5) acc = 0;
        draw();
      }
      function step() {
        tick++;
        for (const e of fx) {
          e.life--;
          if (e.k === 'p') { e.x += e.vx; e.y += e.vy; e.vx *= 0.92; e.vy = e.vy * 0.92 + 0.2; }
          else if (e.k === 'ln' || e.k === 'dust' || e.k === 'smoke') { e.x += e.vx; e.y += e.vy; e.vx *= 0.86; e.vy *= 0.86; }
        }
        for (let i = fx.length - 1; i >= 0; i--) if (fx[i].life <= 0) fx.splice(i, 1);
        if (shake > 0) shake *= 0.85;
        const g = G;
        if (!g || screen !== 'match' && screen !== 'results' || paused) return;
        g.frame++;
        platsUpdate(g);
        const go = g.frame >= g.start;
        if (g.frame < g.start && (g.start - g.frame) % 60 === 0) SND.beep(false);
        if (g.frame === g.start) SND.beep(true);
        for (const f of g.fighters) {
          if (f.dead || f.out || f.gone) continue;
          const sp = Math.hypot(f.vx, f.vy);
          if (f.code === 4 && sp > 11 && tick % 2 === 0) fx.push({ k: 'smoke', x: f.x + (Math.random() - 0.5) * 12, y: f.y - 60 + (Math.random() - 0.5) * 16, vx: -f.vx * 0.05, vy: -f.vy * 0.05, r: 9 + Math.min(16, sp * 0.45), life: 30, max: 30, col: sp > 21 ? dmgCol(Math.max(80, f.dmg)) : '#ffffff' });
          if (f.buff === 'kracht' && tick % 3 === 0) fx.push({ k: 'p', x: f.x + (Math.random() - 0.5) * 40, y: f.y - Math.random() * 100, vx: 0, vy: -2, life: 16, col: 'rgba(255,70,60,.7)', r: 5 });
        }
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
        if (go && !g.ended) stepItems(g);
        if (room && !g.offline && g.frame - g.lastSend >= 3) {
          g.lastSend = g.frame;
          const mine = g.fighters.filter((f) => f.local);
          const msg = { fs: mine.map(packFighter), pr: g.projs.slice(0, 30).map((p) => [Math.round(p.x), Math.round(p.y), +p.vx.toFixed(1), +p.vy.toFixed(1), p.big ? 1 : 0, Math.max(0, PKIND.indexOf(p.kind || 'mug')), p.stuck ? 1 : 0, p.w ? WEAPON_KEYS.indexOf(p.w) : -1]) };
          if (isHost() && g.useItems) msg.it = g.items.map((it) => [it.id, it.t, Math.round(it.x), Math.round(it.y), it.ground ? 1 : 0]);
          if (mine.length || msg.it) room.send('st', msg, { fast: true });
        }
        if (!g.offline) for (const [, list] of g.rprojs) for (const p of list) { if (p.stuck) continue; if (p.kind === 'mug' || p.kind === 'wpn') p.vy += p.kind === 'wpn' ? 0.25 : 0.4; else if (p.kind !== 'niet') { p.vx *= 0.9; p.vy *= 0.9; } p.x += p.vx; p.y += p.vy; }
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
        let z = Math.max(W / 2600, Math.min(W / 1150, W / (x1 - x0 + 520), H / (y1 - y0 + 420)));
        let tx = (x0 + x1) / 2, ty = (y0 + y1) / 2 - 20;
        const foc = cine && cine.t > 45 ? g.fighters.find((f) => f.id === cine.id) : null;
        if (foc) { z = Math.min(W / 700, z * 1.7); tx = foc.x; ty = foc.y - 80; }
        else if (endCine && endCine.t > 40) { const b = g.st.blast; z = Math.min(W / 900, z * 1.4); tx = Math.max(b.l + 400, Math.min(b.r - 400, endCine.x)); ty = Math.max(b.t + 300, Math.min(b.b - 250, endCine.y)) - 60; }
        z *= 1 + punch;
        cam.z += (z - cam.z) * 0.06; cam.x += (tx - cam.x) * 0.08; cam.y += (ty - cam.y) * 0.08;
      }
      /* ---------- stage art: parallax layers, platforms, light and foreground ---------- */
      const tiles = new Map();
      function tile(key, tw, th, paint) {
        let t = tiles.get(key);
        if (!t) { t = document.createElement('canvas'); t.width = tw; t.height = th; paint(t.getContext('2d'), tw, th, seeded(tw * 7 + th * 13 + key.length * 101)); tiles.set(key, t); }
        return t;
      }
      const ls = (pf) => cam.z * (0.4 + 0.6 * pf);
      function lp(wx, wy, pf) { const s = ls(pf); return [W / 2 + (wx - cam.x * pf) * s, H / 2 + (wy - cam.y * pf) * s, s]; }
      function layer(t, pf, baseY, below) {
        const s = ls(pf), tw = t.width * s, th = t.height * s;
        const ox = W / 2 - cam.x * pf * s, oy = H / 2 + (baseY - cam.y * pf) * s;
        if (oy > 0 && oy - th < H) for (let x = ox + Math.floor(-ox / tw) * tw; x < W; x += tw) c.drawImage(t, x, oy - th, tw + 0.6, th);
        if (below && oy < H) { c.fillStyle = below; c.fillRect(0, Math.max(0, oy - 1), W, H); }
      }
      function glow(x, y, r, col) { const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); }
      const stageKey = (st) => STAGE_KEYS.find((k) => STAGES[k] === st) || 'zaal';
      function skyGrad(stops) { const gr = c.createLinearGradient(0, 0, 0, H); stops.forEach((s, i) => gr.addColorStop(s[0], s[1])); c.fillStyle = gr; c.fillRect(0, 0, W, H); }
      function bgZaal() {
        skyGrad([[0, '#060a22'], [0.55, '#151f4e'], [1, '#2e2f70']]);
        layer(tile('z-stars', 1100, 900, paintStars), 0.03, -150);
        const [mx, my, ms] = lp(620, -860, 0.05);
        glow(mx, my, 300 * ms, 'rgba(150,180,255,.25)');
        c.fillStyle = '#e8edff'; c.beginPath(); c.arc(mx, my, 66 * ms, 0, TAU); c.fill();
        c.fillStyle = 'rgba(160,170,220,.35)'; c.beginPath(); c.arc(mx - 18 * ms, my - 10 * ms, 14 * ms, 0, TAU); c.arc(mx + 20 * ms, my + 18 * ms, 9 * ms, 0, TAU); c.fill();
        layer(tile('z-far', 1500, 620, skyline({ col: '#1b2456', w: [50, 140], h: [140, 560], win: 5, lit: 0.22, lit1: 'rgba(255,214,140,.45)', lit2: 'rgba(150,200,255,.5)', haze: 'rgba(60,70,150,.55)' })), 0.14, 330, '#252c66');
        layer(tile('z-mid', 1700, 820, skyline({ col: '#0e1436', edge: '#222c66', w: [90, 220], h: [260, 760], win: 7, lit: 0.3, lit1: 'rgba(255,205,120,.75)', lit2: 'rgba(130,220,255,.7)', haze: 'rgba(20,26,70,.6)' })), 0.33, 520, '#0f1538');
        layer(tile('z-win', 980, 1900, paintWindowFrame), 0.78, 640, '#090c22');
      }
      function bgDak() {
        skyGrad([[0, '#2a1b57'], [0.42, '#8a3278'], [0.66, '#ec5f6a'], [0.84, '#ffad6a'], [1, '#ffe0a4']]);
        const [sx, sy, ss] = lp(-300, 120, 0.04);
        glow(sx, sy, 520 * ss, 'rgba(255,200,120,.55)');
        c.fillStyle = '#fff1c9'; c.beginPath(); c.arc(sx, sy, 150 * ss, 0, TAU); c.fill();
        layer(tile('d-clouds', 1400, 520, paintClouds), 0.07, 40);
        layer(tile('d-far', 1500, 560, skyline({ col: 'rgba(170,70,120,.55)', w: [60, 150], h: [120, 500], win: 5, lit: 0.06, lit1: 'rgba(255,210,150,.5)', lit2: 'rgba(255,240,200,.5)' })), 0.17, 420, 'rgba(150,60,110,.55)');
        layer(tile('d-mid', 1700, 760, skyline({ col: '#5a2457', edge: '#8a3a6e', w: [90, 220], h: [220, 680], win: 7, lit: 0.16, lit1: 'rgba(255,190,110,.75)', lit2: 'rgba(255,230,170,.8)', tower: 1, haze: 'rgba(90,30,80,.45)' })), 0.36, 600, '#4b1d4a');
        layer(tile('d-near', 1600, 520, skyline({ col: '#2c1231', edge: '#5e2551', w: [160, 320], h: [90, 360], win: 8, lit: 0.12, lit1: 'rgba(255,180,100,.8)', lit2: 'rgba(255,220,150,.8)', tower: 1 })), 0.62, 780, '#24102a');
      }
      function bgKantine() {
        skyGrad([[0, '#e7d2aa'], [1, '#c79e6e']]);
        const wall = tile('k-wall', 1000, 1250, paintCanteenWall);
        layer(wall, 0.22, 560, '#b88f63');
        layer(tile('k-mid', 1400, 900, paintCanteenMid), 0.5, 640, '#5e3a22');
        // light shafts from the windows
        const s = ls(0.22), tw = wall.width * s, ox = W / 2 - cam.x * 0.22 * s, top = H / 2 + (560 - cam.y * 0.22) * s - wall.height * s;
        c.save(); c.globalCompositeOperation = 'lighter';
        for (let x0 = ox + Math.floor(-ox / tw) * tw - tw; x0 < W + tw; x0 += tw) for (const wx of [90, 560]) {
          const ax = x0 + wx * s, ay = top + 140 * s, aw = 360 * s;
          const gr = c.createLinearGradient(ax, ay, ax + aw * 0.6, ay + H * 0.9); gr.addColorStop(0, 'rgba(255,236,190,.2)'); gr.addColorStop(1, 'rgba(255,236,190,0)');
          c.fillStyle = gr; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + aw, ay); c.lineTo(ax + aw + H * 0.75, ay + H * 1.3); c.lineTo(ax + H * 0.55, ay + H * 1.3); c.closePath(); c.fill();
        }
        c.restore();
        // pendant lamps
        for (let i = -3; i <= 3; i++) {
          const [lx, ly, l] = lp(i * 420 + 210, -520, 0.82);
          if (lx < -100 || lx > W + 100) continue;
          c.strokeStyle = '#3a2a1e'; c.lineWidth = Math.max(1, 3 * l); c.beginPath(); c.moveTo(lx, 0); c.lineTo(lx, ly); c.stroke();
          c.save(); c.globalCompositeOperation = 'lighter'; glow(lx, ly + 30 * l, 260 * l, 'rgba(255,210,140,.28)'); c.restore();
          c.fillStyle = '#2f5d50'; c.beginPath(); c.moveTo(lx - 46 * l, ly + 34 * l); c.quadraticCurveTo(lx, ly - 34 * l, lx + 46 * l, ly + 34 * l); c.closePath(); c.fill();
          c.fillStyle = '#fff6d8'; c.beginPath(); c.ellipse(lx, ly + 34 * l, 30 * l, 9 * l, 0, 0, TAU); c.fill();
        }
      }
      function drawBackdrop(g) {
        const key = g ? stageKey(g.st) : 'zaal';
        if (key === 'dak') bgDak(); else if (key === 'kantine') bgKantine(); else bgZaal();
      }
      /* platforms per stage, drawn in world space */
      function outlined(fill, lw) { c.fillStyle = fill; c.fill(); c.strokeStyle = INK; c.lineWidth = lw || 4; c.stroke(); }
      function towerFloor(p) {
        const by = p.y + p.h;
        const ug = c.createLinearGradient(0, by, 0, by + 140); ug.addColorStop(0, '#1b2250'); ug.addColorStop(1, 'rgba(12,14,40,0)');
        c.fillStyle = ug; c.beginPath(); c.moveTo(p.x + 24, by - 4); c.lineTo(p.x + p.w - 24, by - 4); c.lineTo(p.x + p.w * 0.74, by + 130); c.lineTo(p.x + p.w * 0.26, by + 130); c.closePath(); c.fill();
        c.fillStyle = 'rgba(143,243,255,.7)'; for (let i = 0; i < 7; i++) c.fillRect(p.x + p.w * (0.3 + 0.4 * (i + 0.5) / 7) - 3, by + 18, 6, 6);
        const fg = c.createLinearGradient(0, p.y, 0, by); fg.addColorStop(0, '#4c5a9c'); fg.addColorStop(1, '#202857');
        rr(c, p.x, p.y + 4, p.w, p.h - 4, 12); outlined(fg);
        c.strokeStyle = 'rgba(10,14,40,.5)'; c.lineWidth = 3;
        for (let x = p.x + 130; x < p.x + p.w - 40; x += 130) { c.beginPath(); c.moveTo(x, p.y + 36); c.lineTo(x, by - 10); c.stroke(); }
        c.fillStyle = 'rgba(90,230,255,.22)'; c.fillRect(p.x + 16, p.y + 22, p.w - 32, 9); c.fillStyle = '#a5f7ff'; c.fillRect(p.x + 16, p.y + 25, p.w - 32, 3);
        rr(c, p.x - 10, p.y - 7, p.w + 20, 19, 8); outlined('#c3cdf0');
        c.fillStyle = '#f2f5ff'; c.fillRect(p.x, p.y - 4, p.w, 3);
        c.fillStyle = 'rgba(40,50,100,.35)'; c.fillRect(p.x - 6, p.y + 7, p.w + 12, 3);
      }
      function glassShelf(p) {
        c.strokeStyle = 'rgba(170,190,240,.35)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(p.x + 14, p.y); c.lineTo(p.x + 14, p.y - 1600); c.moveTo(p.x + p.w - 14, p.y); c.lineTo(p.x + p.w - 14, p.y - 1600); c.stroke();
        c.save(); c.globalCompositeOperation = 'lighter';
        const lg = c.createLinearGradient(0, p.y, 0, p.y + 160); lg.addColorStop(0, 'rgba(110,220,255,.2)'); lg.addColorStop(1, 'rgba(110,220,255,0)');
        c.fillStyle = lg; c.beginPath(); c.moveTo(p.x + 10, p.y + 10); c.lineTo(p.x + p.w - 10, p.y + 10); c.lineTo(p.x + p.w + 40, p.y + 160); c.lineTo(p.x - 40, p.y + 160); c.closePath(); c.fill();
        c.restore();
        rr(c, p.x, p.y - 3, p.w, 13, 4); c.fillStyle = 'rgba(150,220,255,.38)'; c.fill(); c.strokeStyle = 'rgba(20,16,40,.85)'; c.lineWidth = 3; c.stroke();
        c.fillStyle = '#eafcff'; c.fillRect(p.x + 4, p.y - 2, p.w - 8, 3);
        for (const ex of [p.x + 6, p.x + p.w - 22]) { rr(c, ex, p.y - 7, 16, 20, 4); outlined('#39427a', 3); }
      }
      function neon(x, y, txt) {
        c.save(); c.font = '900 46px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        const w = c.measureText(txt).width + 40;
        rr(c, x - w / 2, y - 34, w, 68, 10); outlined('rgba(24,8,28,.92)');
        const on = tick % 280 > 10 && tick % 280 !== 20;
        c.globalCompositeOperation = 'lighter';
        if (on) glow(x, y, w * 0.7, 'rgba(255,60,170,.22)');
        c.lineWidth = 10; c.strokeStyle = on ? 'rgba(255,70,170,.45)' : 'rgba(255,70,170,.1)'; c.strokeText(txt, x, y + 2);
        c.fillStyle = on ? '#ffd6ef' : '#6a2e4e'; c.fillText(txt, x, y + 2);
        c.restore();
      }
      function rooftop(p) {
        const bot = p.y + 1150;
        const fg = c.createLinearGradient(0, p.y, 0, p.y + 760); fg.addColorStop(0, '#743355'); fg.addColorStop(1, '#1e0d1c');
        c.beginPath(); c.rect(p.x, p.y, p.w, bot - p.y); outlined(fg);
        c.strokeStyle = 'rgba(30,10,25,.3)'; c.lineWidth = 2;
        for (let y = p.y + 40; y < p.y + 760; y += 22) { c.beginPath(); c.moveTo(p.x + 3, y); c.lineTo(p.x + p.w - 3, y); c.stroke(); }
        const inner = p.x < 0 ? p.x + p.w : p.x;
        const rim = c.createLinearGradient(inner, 0, inner + (p.x < 0 ? -90 : 90), 0); rim.addColorStop(0, 'rgba(255,170,120,.35)'); rim.addColorStop(1, 'rgba(255,170,120,0)');
        c.fillStyle = rim; c.fillRect(p.x < 0 ? inner - 90 : inner, p.y, 90, 760);
        for (let y = p.y + 120; y < p.y + 1000; y += 130) for (let x = p.x + 46; x < p.x + p.w - 80; x += 110) {
          const lit = ((x * 13 + y * 7) | 0) % 3 === 0;
          c.beginPath(); c.rect(x, y, 52, 72); outlined(lit ? '#ffc46b' : '#2c1530', 3);
          if (lit) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 5, y + 5, 10, 62); }
        }
        rr(c, p.x - 10, p.y - 8, p.w + 20, 26, 5); outlined('#e8a58b');
        c.fillStyle = '#ffd9b8'; c.fillRect(p.x - 4, p.y - 5, p.w + 8, 3);
        c.fillStyle = 'rgba(80,30,50,.4)'; c.fillRect(p.x - 6, p.y + 10, p.w + 12, 4);
        if (p.x < 0) neon(p.x + p.w * 0.55, p.y + 64, 'PAUZE');
        else {
          const ax = p.x + p.w - 150;
          rr(c, ax, p.y + 40, 110, 64, 6); outlined('#9aa0b4');
          c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(ax + 36, p.y + 72, 20, 0, TAU); c.stroke();
          const a = tick * 0.3; c.beginPath(); c.moveTo(ax + 36 + Math.cos(a) * 18, p.y + 72 + Math.sin(a) * 18); c.lineTo(ax + 36 - Math.cos(a) * 18, p.y + 72 - Math.sin(a) * 18); c.stroke();
          c.fillStyle = INK; for (let i = 0; i < 4; i++) c.fillRect(ax + 70, p.y + 52 + i * 11, 30, 4);
        }
      }
      function gondola(p) {
        c.strokeStyle = 'rgba(40,20,50,.85)'; c.lineWidth = 3; c.beginPath(); c.moveTo(p.x + 14, p.y); c.lineTo(p.x + 14, p.y - 1600); c.moveTo(p.x + p.w - 14, p.y); c.lineTo(p.x + p.w - 14, p.y - 1600); c.stroke();
        rr(c, p.x + 6, p.y + 8, p.w - 12, 36, 4); c.fillStyle = 'rgba(40,24,52,.6)'; c.fill(); c.strokeStyle = INK; c.lineWidth = 8; c.stroke(); c.strokeStyle = '#a3aabb'; c.lineWidth = 4; c.stroke();
        c.beginPath(); for (let x = p.x + 6; x < p.x + p.w - 30; x += 40) { c.moveTo(x, p.y + 44); c.lineTo(x + 40, p.y + 8); } c.stroke();
        rr(c, p.x, p.y - 3, p.w, 14, 4); outlined('#d5dae4', 3);
        c.save(); rr(c, p.x, p.y + 4, p.w, 7, 2); c.clip(); c.fillStyle = '#ffc928'; c.fillRect(p.x, p.y + 4, p.w, 7); c.fillStyle = INK; for (let x = p.x - 10; x < p.x + p.w; x += 18) { c.beginPath(); c.moveTo(x, p.y + 11); c.lineTo(x + 7, p.y + 4); c.lineTo(x + 13, p.y + 4); c.lineTo(x + 6, p.y + 11); c.fill(); } c.restore();
      }
      function plank(p) {
        for (const px of [p.x + 16, p.x + p.w - 16]) { c.beginPath(); c.moveTo(px, p.y + 8); c.lineTo(px, p.y + 900); c.strokeStyle = INK; c.lineWidth = 10; c.stroke(); c.strokeStyle = '#7d6a85'; c.lineWidth = 5; c.stroke(); }
        c.beginPath(); c.moveTo(p.x + 16, p.y + 40); c.lineTo(p.x + p.w - 16, p.y + 220); c.moveTo(p.x + p.w - 16, p.y + 40); c.lineTo(p.x + 16, p.y + 220); c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#6a5872'; c.lineWidth = 3; c.stroke();
        rr(c, p.x, p.y - 3, p.w, 15, 3); outlined('#c98a52', 3);
        c.fillStyle = '#f4ba82'; c.fillRect(p.x + 3, p.y - 1, p.w - 6, 3);
        c.strokeStyle = 'rgba(120,60,30,.45)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(p.x + 20, p.y + 5); c.lineTo(p.x + p.w * 0.45, p.y + 5); c.moveTo(p.x + p.w * 0.55, p.y + 8); c.lineTo(p.x + p.w - 20, p.y + 8); c.stroke();
      }
      function counter(p) {
        const by = p.y + p.h;
        const ug = c.createLinearGradient(0, by, 0, by + 130); ug.addColorStop(0, '#4a2a16'); ug.addColorStop(1, 'rgba(74,42,22,0)');
        c.fillStyle = ug; c.beginPath(); c.moveTo(p.x + 26, by - 4); c.lineTo(p.x + p.w - 26, by - 4); c.lineTo(p.x + p.w * 0.72, by + 120); c.lineTo(p.x + p.w * 0.28, by + 120); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,214,140,.55)'; for (let i = 0; i < 5; i++) { const lx = p.x + p.w * (0.34 + 0.32 * (i + 0.5) / 5); c.beginPath(); c.arc(lx, by + 16, 4, 0, TAU); c.fill(); }
        const fg = c.createLinearGradient(0, p.y, 0, by); fg.addColorStop(0, '#ad6f40'); fg.addColorStop(1, '#6a3d21');
        rr(c, p.x, p.y + 4, p.w, p.h - 4, 10); outlined(fg);
        c.strokeStyle = 'rgba(60,30,12,.45)'; c.lineWidth = 3; for (let x = p.x + 110; x < p.x + p.w - 30; x += 110) { c.beginPath(); c.moveTo(x, p.y + 24); c.lineTo(x, by - 8); c.stroke(); }
        c.fillStyle = '#3f8a7a'; c.fillRect(p.x + 12, p.y + 22, p.w - 24, 8);
        rr(c, p.x - 12, p.y - 8, p.w + 24, 21, 6); outlined('#ebb677');
        c.fillStyle = '#ffe2b4'; c.fillRect(p.x - 4, p.y - 5, p.w + 8, 3);
      }
      function shelf(p) {
        for (const bx of [p.x + 20, p.x + p.w - 20]) { c.beginPath(); c.moveTo(bx - 7, p.y + 10); c.lineTo(bx + 7, p.y + 10); c.lineTo(bx, p.y + 48); c.closePath(); outlined('#5a3a22', 3); }
        rr(c, p.x, p.y - 3, p.w, 15, 3); outlined('#c98a4e', 3);
        c.fillStyle = '#f3bd84'; c.fillRect(p.x + 3, p.y - 1, p.w - 6, 3);
      }
      function drawPlats(g) {
        const key = stageKey(g.st);
        for (const p of g.plats) {
          if (key === 'zaal') { if (p.soft) glassShelf(p); else towerFloor(p); }
          else if (key === 'dak') { if (!p.soft) rooftop(p); else if (p.mv) gondola(p); else plank(p); }
          else { if (p.soft) shelf(p); else counter(p); }
        }
      }
      /* drifting dust or petals */
      const amb = [];
      function ambient(key) {
        if (P.reducedMotion()) return;
        const vw = W / cam.z, vh = H / cam.z;
        while (amb.length < 34) amb.push({ x: cam.x + (Math.random() - 0.5) * vw * 1.2, y: cam.y + (Math.random() - 0.5) * vh * 1.2, s: Math.random(), a: Math.random() * TAU });
        const leaf = key === 'dak';
        for (const q of amb) {
          if (leaf) { q.x += 0.7 + q.s * 0.9; q.y += 0.35 + Math.sin(tick * 0.03 + q.a) * 0.45; q.a += 0.05; }
          else { q.x += Math.sin(tick * 0.012 + q.a) * 0.18; q.y -= 0.1 + q.s * 0.15; }
          if (Math.abs(q.x - cam.x) > vw * 0.62 || Math.abs(q.y - cam.y) > vh * 0.62) { q.x = leaf ? cam.x - vw * 0.6 : cam.x + (Math.random() - 0.5) * vw * 1.2; q.y = cam.y + (Math.random() - 0.5) * vh * 1.2; }
          if (leaf) { c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.fillStyle = q.s > 0.5 ? 'rgba(255,150,120,.75)' : 'rgba(255,210,150,.7)'; c.beginPath(); c.ellipse(0, 0, 6, 2.6, 0, 0, TAU); c.fill(); c.restore(); }
          else { c.fillStyle = key === 'kantine' ? 'rgba(255,240,200,.35)' : 'rgba(200,220,255,.22)'; c.beginPath(); c.arc(q.x, q.y, 1.4 + q.s * 2.4, 0, TAU); c.fill(); }
        }
      }
      /* dark silhouettes pinned to the bottom of the screen, moving faster than the world */
      function foreground(key) {
        const pf = 1.4, s = ls(pf), X = (wx) => W / 2 + (wx - cam.x * pf) * s, B = H + 4;
        c.save(); c.globalAlpha = 0.93;
        c.fillStyle = key === 'dak' ? '#1a0a1d' : key === 'kantine' ? '#2a170c' : '#04061a';
        const plant = (x, k) => {
          c.beginPath(); c.moveTo(x - 46 * k, B); c.lineTo(x - 36 * k, B - 70 * k); c.lineTo(x + 36 * k, B - 70 * k); c.lineTo(x + 46 * k, B); c.fill();
          for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.32; c.save(); c.translate(x, B - 70 * k); c.rotate(a + Math.PI / 2); c.beginPath(); c.ellipse(0, -90 * k, 20 * k, 92 * k, (i - 3) * 0.08, 0, TAU); c.fill(); c.restore(); }
        };
        const chair = (x, k) => { rr(c, x - 60 * k, B - 150 * k, 120 * k, 110 * k, 26 * k); c.fill(); c.fillRect(x - 8 * k, B - 50 * k, 16 * k, 50 * k); };
        if (key === 'zaal') { plant(X(-1150), s * 1.15); plant(X(1220), s); chair(X(560), s); }
        else if (key === 'kantine') { plant(X(-1150), s * 1.05); plant(X(1180), s * 0.95); }
        else {
          const vent = (x, k) => { c.fillRect(x - 22 * k, B - 170 * k, 44 * k, 170 * k); rr(c, x - 42 * k, B - 200 * k, 84 * k, 36 * k, 10 * k); c.fill(); };
          vent(X(-1180), s); vent(X(-1060), s * 0.75);
          c.fillRect(X(1150) - 4 * s, B - 260 * s, 8 * s, 260 * s); c.beginPath(); c.ellipse(X(1150) - 30 * s, B - 250 * s, 58 * s, 30 * s, -0.5, 0, TAU); c.fill();
        }
        c.restore();
      }
      function vignette() {
        const gr = c.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.32, W / 2, H * 0.5, Math.max(W, H) * 0.78);
        gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(6,3,22,.45)');
        c.fillStyle = gr; c.fillRect(0, 0, W, H);
      }
      function headIcon(f, x, y, r) { drawHead(c, chr(f), x, y, r, 1, fighterPhoto(f), f.dead || f.out ? 'hurt' : ''); }
      function drawHud(g) {
        const list = g.fighters;
        const n = list.length, bw = Math.min(190, (W - 20) / n - 8), bh = 54, y = H - bh - 8;
        let x = (W - n * (bw + 8) + 8) / 2;
        for (const f of list) {
          const ch = chr(f);
          c.globalAlpha = f.out || f.gone || (f.dead && f.stocks <= 0) ? 0.45 : 1;
          const sk = 9;
          c.beginPath(); c.moveTo(x + sk, y); c.lineTo(x + bw, y); c.lineTo(x + bw - sk, y + bh); c.lineTo(x, y + bh); c.closePath();
          const cg = c.createLinearGradient(0, y, 0, y + bh); cg.addColorStop(0, 'rgba(44,36,78,.94)'); cg.addColorStop(1, 'rgba(14,10,30,.94)');
          c.fillStyle = cg; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
          c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(x + sk, y + 2, bw - sk - 2, 2);
          c.fillStyle = g.teams ? TEAM_COL[f.team] : ch.body; c.beginPath(); c.moveTo(x + sk, y); c.lineTo(x + sk + 7, y); c.lineTo(x + 7, y + bh); c.lineTo(x, y + bh); c.closePath(); c.fill();
          // ultimate meter (chaos rules only)
          if (g.chaos) {
            const mw = bw - 60, full = f.meter >= 100;
            c.fillStyle = 'rgba(255,255,255,.15)'; rr(c, x + 50, y + bh - 8, mw, 4, 2); c.fill();
            c.fillStyle = full ? (tick % 20 < 10 ? '#ffd23f' : '#fff') : '#ffb400'; rr(c, x + 50, y + bh - 8, mw * Math.min(1, f.meter / 100), 4, 2); c.fill();
          }
          const isOut = f.out || f.gone || (f.dead && f.stocks <= 0);
          if (f.buff || f.shield) { const it = ITEMS[f.shield ? 'schild' : f.buff]; if (it) { c.fillStyle = it.col; c.beginPath(); c.arc(x + bw - 14, y + 14, 6, 0, TAU); c.fill(); } }
          if (!g.chaos && !isOut) {
            // damage shown as a colour ring: white → yellow → orange → red → dark red
            const pulse = f.dmg >= 165 ? 0.55 + 0.45 * Math.sin(tick * 0.3) : 1;
            c.globalAlpha = pulse; c.fillStyle = dmgCol(f.dmg); c.beginPath(); c.arc(x + 28, y + bh / 2, 23, 0, TAU); c.fill(); c.globalAlpha = 1;
          }
          headIcon(f, x + 28, y + bh / 2, 17);
          c.fillStyle = '#fff'; c.font = '600 12px system-ui,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top';
          const nm = f.id === me.id ? f.name + ' (jij)' : f.name;
          c.fillText(nm.length > 16 ? nm.slice(0, 15) + '…' : nm, x + 50, y + 6);
          const d = Math.round(f.dmg), hot = Math.min(1, d / 150);
          c.fillStyle = 'rgb(255,' + Math.round(255 - hot * 190) + ',' + Math.round(255 - hot * 230) + ')';
          if (g.chaos || isOut) {
            c.font = '800 22px system-ui,sans-serif';
            c.fillText(f.out || (f.dead && f.stocks <= 0) ? 'uit' : f.gone ? 'weg' : d + '%', x + 50, y + 22);
          } else {
            c.font = '700 12px system-ui,sans-serif'; c.fillStyle = f.wpn ? WEAPONS[f.wpn].col === '#8a8fa3' ? '#c9cede' : WEAPONS[f.wpn].col : 'rgba(255,255,255,.55)';
            if (f.wpn === 'paraplu') c.fillStyle = '#7fa6ff';
            c.fillText(f.wpn ? WEAPONS[f.wpn].name : 'Geen wapen', x + 50, y + 25);
            if (f.gadget) { c.fillStyle = GADGETS[f.gadget].col; c.beginPath(); c.arc(x + 56, y + 45, 5, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '600 10px system-ui,sans-serif'; c.fillText(GADGETS[f.gadget].name, x + 65, y + 40); }
          }
          for (let i = 0; i < Math.max(0, f.stocks); i++) { c.fillStyle = ch.head; c.beginPath(); c.arc(x + bw - 12 - i * 12, y + 36, 4.5, 0, TAU); c.fill(); }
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
        const mineF = g.fighters.find((f) => f.id === me.id);
        if (g.chaos && mineF && mineF.meter >= 100 && !mineF.dead && g.frame > g.start) {
          c.font = '800 15px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          const s = 'ULTIMATE KLAAR · druk U';
          const w = c.measureText(s).width + 26;
          c.fillStyle = tick % 30 < 15 ? 'rgba(255,200,40,.95)' : 'rgba(255,240,180,.95)'; rr(c, W / 2 - w / 2, 44, w, 26, 13); c.fill();
          c.fillStyle = '#2a1600'; c.fillText(s, W / 2, 57);
        }
        if (combo && combo.n >= 2) {
          const k = Math.min(1, (80 - combo.t) / 8);
          c.save(); c.translate(24, H * 0.3); c.rotate(-0.08); c.scale(0.6 + k * 0.4, 0.6 + k * 0.4);
          c.font = '900 40px system-ui,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineWidth = 6; c.strokeStyle = '#1a1030';
          c.globalAlpha = Math.min(1, combo.t / 20);
          c.strokeText(combo.n + ' HITS', 0, 0); c.fillStyle = combo.n >= 5 ? '#ff7a2f' : '#ffd23f'; c.fillText(combo.n + ' HITS', 0, 0);
          c.font = '800 16px system-ui,sans-serif'; c.strokeText(combo.n >= 6 ? 'ONGENADIG!' : combo.n >= 4 ? 'COMBO!' : 'combo', 4, 30); c.fillStyle = '#fff'; c.fillText(combo.n >= 6 ? 'ONGENADIG!' : combo.n >= 4 ? 'COMBO!' : 'combo', 4, 30);
          c.restore();
        }
        for (const e of fx) if (e.k === 'sub') { c.globalAlpha = Math.min(1, e.life / 20); c.font = '700 14px system-ui,sans-serif'; c.textAlign = 'center'; c.fillStyle = 'rgba(10,12,24,.7)'; const w = c.measureText(e.s).width + 20; rr(c, W / 2 - w / 2, 78, w, 24, 12); c.fill(); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText(e.s, W / 2, 90); c.globalAlpha = 1; }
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
          const s = g.teams && g.result && g.result.team >= 0 ? TEAM_NAME[g.result.team] + ' wint!' : g.result && g.result.time && !win ? 'Tijd!' : win ? win.name.replace(' (bot)', '') + ' wint!' : 'Klaar!';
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
        const WOFF = { paraplu: -40, bezem: -58, ordner: -40, niet: -13 };
        const drawProj = (p) => {
          const kind = p.kind || 'mug';
          if (kind === 'mug') return drawMug2(p);
          c.save(); c.translate(p.x, p.y);
          if (kind === 'niet') { c.rotate(Math.atan2(p.vy, p.vx)); c.fillStyle = '#e3e7f2'; c.fillRect(-10, -2, 20, 4); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-26, -1, 16, 2); }
          else if (kind === 'wpn') { c.rotate(tick * 0.45); if (p.w === 'wanten') { c.fillStyle = '#ff7a2f'; c.beginPath(); c.arc(0, 0, 13, 0, TAU); c.fill(); } else drawWeapon(c, p.w || 'paraplu', WOFF[p.w] || -40, 0, 0); }
          else if (kind === 'bom') {
            c.fillStyle = '#2a2d3a'; c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.fill();
            c.fillStyle = '#ff4d3a'; c.beginPath(); c.arc(-4, -4, 5, 0, TAU); c.fill();
            c.strokeStyle = '#c8a46a'; c.lineWidth = 3; c.beginPath(); c.moveTo(6, -11); c.quadraticCurveTo(12, -20, 18, -18); c.stroke();
            if (tick % 6 < 3) { c.fillStyle = '#ffe45c'; c.beginPath(); c.arc(18, -18, 4, 0, TAU); c.fill(); }
          } else if (kind === 'mijn') {
            c.fillStyle = '#3a3f52'; c.beginPath(); c.ellipse(0, -2, 18, 9, 0, Math.PI, 0); c.fill(); c.fillRect(-20, -3, 40, 4);
            c.fillStyle = p.stuck ? (tick % 30 < 15 ? '#ff3b30' : '#ffb400') : '#8a8fa3'; c.beginPath(); c.arc(0, -8, 4, 0, TAU); c.fill();
          } else if (kind === 'prik') {
            c.rotate(p.x * 0.05); c.fillStyle = '#9aa0b4'; c.strokeStyle = '#9aa0b4'; c.lineWidth = 3;
            for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.beginPath(); c.moveTo(Math.cos(a) * 8, Math.sin(a) * 8); c.lineTo(Math.cos(a) * 18, Math.sin(a) * 18); c.stroke(); }
            c.fillStyle = '#6b7186'; c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill();
          }
          c.restore();
        };
        const drawMug2 = (p) => { if (p.big) { c.save(); c.translate(p.x, p.y); c.scale(1.6, 1.6); c.translate(-p.x, -p.y); drawMug(p); c.restore(); c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 1; i < 4; i++) { c.beginPath(); c.arc(p.x - p.vx * i * 2, p.y - p.vy * i * 2, 6 - i, 0, TAU); c.fill(); } } else drawMug(p); };
        g.projs.forEach(drawProj);
        if (!g.offline) for (const [, list] of g.rprojs) list.forEach(drawProj);
        // items
        for (const it of (itemAuth(g) ? g.items : g.ritems)) {
          if (g.pending.has(it.id)) continue;
          const def = DROPS[it.t]; if (!def) continue;
          const bob = it.ground ? Math.sin(tick * 0.1 + it.x) * 4 : 0;
          c.save(); c.translate(it.x, it.y - 22 + bob);
          if (!it.ground) { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-18, -8); c.lineTo(-30, -60); c.moveTo(18, -8); c.lineTo(30, -60); c.stroke(); c.fillStyle = def.col; c.beginPath(); c.arc(0, -60, 34, Math.PI, 0); c.fill(); }
          c.shadowColor = def.col; c.shadowBlur = 18;
          c.fillStyle = '#fff'; rr(c, -20, -20, 40, 40, 9); c.fill();
          c.shadowBlur = 0;
          c.fillStyle = def.col; rr(c, -16, -16, 32, 32, 7); c.fill();
          c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineWidth = 3;
          if (it.t === 'espresso') { rr(c, -8, -6, 14, 14, 3); c.fill(); c.beginPath(); c.arc(8, 1, 4, -1.3, 1.3); c.stroke(); c.beginPath(); c.moveTo(-4, -9); c.quadraticCurveTo(-1, -13, -4, -16); c.stroke(); }
          else if (it.t === 'kracht') { c.beginPath(); c.moveTo(-3, -12); c.lineTo(5, -12); c.lineTo(2, 2); c.lineTo(-1, 2); c.closePath(); c.fill(); c.beginPath(); c.arc(1, 8, 3, 0, TAU); c.fill(); }
          else if (it.t === 'schild') { c.beginPath(); c.moveTo(0, -12); c.lineTo(10, -8); c.quadraticCurveTo(10, 6, 0, 12); c.quadraticCurveTo(-10, 6, -10, -8); c.closePath(); c.fill(); }
          else if (it.t === 'herstel') { c.fillRect(-3, -11, 6, 22); c.fillRect(-11, -3, 22, 6); }
          else if (it.t === 'wapen') { c.lineCap = 'round'; c.strokeStyle = '#2a1600'; c.lineWidth = 4; c.beginPath(); c.moveTo(-10, 10); c.lineTo(10, -10); c.moveTo(-10, -10); c.lineTo(10, 10); c.stroke(); c.fillStyle = '#2a1600'; c.beginPath(); c.arc(10, -10, 4, 0, TAU); c.arc(-10, -10, 4, 0, TAU); c.fill(); }
          else if (it.t === 'bom') { c.beginPath(); c.arc(0, 3, 9, 0, TAU); c.fill(); c.beginPath(); c.moveTo(4, -5); c.quadraticCurveTo(8, -12, 12, -11); c.stroke(); }
          else if (it.t === 'mijn') { c.beginPath(); c.ellipse(0, 6, 12, 7, 0, Math.PI, 0); c.fill(); c.fillRect(-13, 5, 26, 4); c.beginPath(); c.arc(0, -4, 3, 0, TAU); c.fill(); }
          else if (it.t === 'prik') { for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); c.stroke(); } c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.fill(); }
          else { c.beginPath(); c.moveTo(3, -13); c.lineTo(-7, 2); c.lineTo(0, 2); c.lineTo(-3, 13); c.lineTo(8, -3); c.lineTo(1, -3); c.closePath(); c.fill(); }
          c.restore();
        }
        // shadows
        for (const f of g.fighters) {
          if (f.dead || f.out || f.gone) continue;
          let gy = null;
          for (const p of g.plats) if (f.x >= p.x && f.x <= p.x + p.w && p.y >= f.y - 2 && (gy === null || p.y < gy)) gy = p.y;
          if (gy === null) continue;
          const d = Math.min(1, (gy - f.y) / 400);
          c.fillStyle = 'rgba(0,0,0,' + (0.28 * (1 - d)) + ')';
          c.beginPath(); c.ellipse(f.x, gy + 2, 30 * (1 - d * 0.5), 7 * (1 - d * 0.5), 0, 0, TAU); c.fill();
          if (g.teams) { c.strokeStyle = TEAM_COL[f.team]; c.globalAlpha = 0.8 * (1 - d); c.lineWidth = 3; c.beginPath(); c.ellipse(f.x, gy + 2, 32, 8, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; }
        }
        // ghosts / afterimages
        for (const e of fx) if (e.k === 'ghost') { c.save(); c.globalAlpha = Math.min(0.55, e.life / 24); drawFighter(c, e.f, tick, null, { ghost: (CHARS[e.f.ch] || CHARS.daniel).head }); c.restore(); }
        // ultimate beams
        for (const f of g.fighters) {
          if (f.dead || f.out || f.gone || f.mvKey !== 'u_roderick') continue;
          const m = MOVES.u_roderick, t = f.mvT;
          if (t <= m.s) { const k = t / m.s; c.fillStyle = 'rgba(160,210,255,' + (0.3 + k * 0.5) + ')'; c.beginPath(); c.arc(f.x + f.face * 40, f.y - 95, 10 + k * 26, 0, TAU); c.fill(); continue; }
          if (t > m.s + m.a + 6) continue;
          const bx = moveBox(f, m), fade = t > m.s + m.a ? (m.s + m.a + 6 - t) / 6 : 1;
          const gr = c.createLinearGradient(0, bx.y, 0, bx.y + bx.h);
          gr.addColorStop(0, 'rgba(120,180,255,0)'); gr.addColorStop(0.3, 'rgba(150,200,255,.85)'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(0.7, 'rgba(150,200,255,.85)'); gr.addColorStop(1, 'rgba(120,180,255,0)');
          c.globalAlpha = fade * (0.85 + Math.random() * 0.15); c.fillStyle = gr; c.fillRect(bx.x, bx.y + Math.random() * 6, bx.w, bx.h); c.globalAlpha = 1;
        }
        // fighters
        for (const f of g.fighters) {
          if (f.dead || f.out || f.gone) continue;
          if (f.ground || f.local) { /* shadow */ }
          if (f.mvKey && MOVES[f.mvKey] && MOVES[f.mvKey].ult && f.mvT <= MOVES[f.mvKey].s + MOVES[f.mvKey].a) { c.save(); c.globalAlpha = 0.5 + Math.sin(tick * 0.5) * 0.2; c.fillStyle = chr(f).head; c.beginPath(); c.ellipse(f.x, f.y - 60, 60, 80, 0, 0, TAU); c.fill(); c.restore(); }
          if (f.buff === 'kracht') { c.save(); c.globalAlpha = 0.25; c.fillStyle = '#ff3a2f'; c.beginPath(); c.ellipse(f.x, f.y - 60, 46, 70, 0, 0, TAU); c.fill(); c.restore(); }
          drawFighter(c, f, tick, fighterPhoto(f));
          if (f.shield) { c.save(); c.strokeStyle = 'rgba(80,170,255,.9)'; c.fillStyle = 'rgba(80,170,255,.15)'; c.lineWidth = 4; c.beginPath(); c.arc(f.x, f.y - 62, 70 + Math.sin(tick * 0.15) * 3, 0, TAU); c.fill(); c.stroke(); c.restore(); }
          if (f.mvKey === 'taunt') {
            const txt = TAUNTS[f.ch] || 'Hé!';
            c.save(); c.font = '800 20px system-ui,sans-serif'; const w = c.measureText(txt).width + 24;
            const bx = f.x - w / 2, by = f.y - 215;
            c.fillStyle = '#fff'; rr(c, bx, by, w, 36, 14); c.fill(); c.beginPath(); c.moveTo(f.x - 8, by + 36); c.lineTo(f.x, by + 50); c.lineTo(f.x + 8, by + 36); c.fill();
            c.fillStyle = '#1a1030'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, f.x, by + 18); c.restore();
          }
          // name tag
          c.font = '700 ' + Math.round(Math.max(15, 12 / cam.z)) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom';
          const nm = f.id === me.id ? 'Jij' : f.name.replace(' (bot)', '');
          c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText(nm, f.x, f.y - 156); c.fillStyle = g.teams ? TEAM_COL[f.team] : chr(f).head; c.fillText(nm, f.x, f.y - 156);
          if (f.code === 8) { c.strokeStyle = '#ffc928'; c.lineWidth = 3; c.beginPath(); c.arc(f.x, f.y - 60, 50 + Math.sin(tick) * 4, 0, TAU); c.stroke(); }
        }
        // effects
        const star = (x, y, ro, ri, n, a) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? ri : ro, an = a + i * Math.PI / n; c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); } c.closePath(); };
        for (const e of fx) {
          if (e.k === 'hit') { const k = e.life / e.max, r = e.s * (0.55 + (1 - k) * 0.6); c.globalAlpha = Math.min(1, k * 2); star(e.x, e.y, r, r * 0.42, e.n, e.a); c.fillStyle = '#ffd23f'; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); star(e.x, e.y, r * 0.6, r * 0.26, e.n, e.a + 0.25); c.fillStyle = '#fff'; c.fill(); }
          else if (e.k === 'ln') { c.globalAlpha = e.life / e.max; c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.x - e.vx * 2.6, e.y - e.vy * 2.6); c.stroke(); }
          else if (e.k === 'dust' || e.k === 'smoke') { const k = e.life / e.max, r = e.r * (1.7 - k * 0.7); c.globalAlpha = k * (e.k === 'smoke' ? 0.7 : 0.6); c.fillStyle = e.col; c.beginPath(); c.arc(e.x, e.y, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(21,16,32,.35)'; c.lineWidth = 2; c.stroke(); }
          else if (e.k === 'shock') { const k = e.life / e.max; c.globalAlpha = k; c.strokeStyle = e.col; c.lineWidth = 26 * k + 2; c.beginPath(); c.arc(e.x, e.y, e.r * (1 - k * 0.85), 0, TAU); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 6 * k + 1; c.stroke(); }
          else if (e.k === 'p') { c.globalAlpha = Math.min(1, e.life / 15); c.fillStyle = e.col; c.beginPath(); c.arc(e.x, e.y, e.r, 0, TAU); c.fill(); }
          else if (e.k === 'boom') { const k = 1 - e.life / 22; c.globalAlpha = Math.max(0, e.life / 22); c.fillStyle = 'rgba(255,170,40,.55)'; c.beginPath(); c.arc(e.x, e.y, e.r * (0.35 + 0.65 * k), 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke(); }
          else if (e.k === 'ring') { c.globalAlpha = e.life / 12; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(e.x, e.y, e.r + (12 - e.life) * 4, 0, TAU); c.stroke(); }
          else if (e.k === 'blast') {
            const k = e.life / 50;
            c.save(); c.translate(e.x, e.y); c.rotate(e.a); c.globalCompositeOperation = 'lighter'; c.globalAlpha = k;
            let gr = c.createLinearGradient(0, 0, 1500, 0); gr.addColorStop(0, e.col); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr;
            c.beginPath(); c.moveTo(-60, 0); c.lineTo(1500, -280 * k); c.lineTo(1500, 280 * k); c.closePath(); c.fill();
            gr = c.createLinearGradient(0, 0, 1500, 0); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr;
            c.beginPath(); c.moveTo(-30, 0); c.lineTo(1500, -70 * k); c.lineTo(1500, 70 * k); c.closePath(); c.fill();
            const rg = c.createRadialGradient(0, 0, 0, 0, 0, 260); rg.addColorStop(0, 'rgba(255,255,255,.9)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = rg; c.fillRect(-260, -260, 520, 520);
            c.restore();
          }
          else if (e.k === 'wave') { const k = 1 - e.life / 30; c.globalAlpha = e.life / 30; c.strokeStyle = e.col; c.lineWidth = 14 * (1 - k) + 2; c.beginPath(); c.ellipse(e.x, e.y, 40 + e.r * k * 1.3, 12 + e.r * k * 0.25, 0, 0, TAU); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); }
          else if (e.k === 'num') { c.globalAlpha = Math.min(1, e.life / 15); c.font = '900 26px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 5; c.strokeStyle = '#1a1030'; const yy = e.y - (42 - e.life) * 1.6; c.strokeText(e.s, e.x, yy); c.fillStyle = e.col; c.fillText(e.s, e.x, yy); }
          else if (e.k === 'txt') { c.globalAlpha = Math.min(1, e.life / 20); c.font = '900 46px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 6; c.strokeStyle = '#1a1030'; c.strokeText(e.s, e.x, e.y - (60 - e.life)); c.fillStyle = e.col || '#fff'; c.fillText(e.s, e.x, e.y - (60 - e.life)); }
        }
        c.globalAlpha = 1;
        ambient(stageKey(g.st));
        c.restore();
        foreground(stageKey(g.st));
        vignette();
        if (streak > 0) {
          c.save(); c.globalAlpha = streak / 14 * 0.5; c.strokeStyle = '#fff'; c.lineCap = 'round';
          const R0 = Math.max(W, H);
          for (let i = 0; i < 44; i++) { const a = Math.random() * TAU, r0 = R0 * (0.34 + Math.random() * 0.14); c.lineWidth = 1 + Math.random() * 3.5; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0 * 0.65); c.lineTo(W / 2 + Math.cos(a) * R0, H / 2 + Math.sin(a) * R0 * 0.65); c.stroke(); }
          c.restore();
        }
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
        // cinematic ultimate banner
        if (cine && cine.t > 0) {
          const k = Math.min(1, (75 - cine.t) / 10), out = cine.t < 15 ? cine.t / 15 : 1;
          c.save(); c.globalAlpha = 0.55 * out; c.fillStyle = '#000'; c.fillRect(0, 0, W, H * 0.12 * k); c.fillRect(0, H - H * 0.12 * k, W, H * 0.12 * k);
          c.globalAlpha = out;
          const by = H * 0.3;
          c.translate(W / 2, by); c.rotate(-0.06);
          c.fillStyle = cine.col; c.fillRect(-W * k, -38, W * 2 * k, 76);
          c.fillStyle = cine.acc; c.fillRect(-W * k, 30, W * 2 * k, 8);
          c.font = '900 ' + Math.round(Math.min(46, W / 20)) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.lineWidth = 6; c.strokeStyle = '#120a20';
          const txt = cine.name.toUpperCase() + ' · ' + cine.ult.toUpperCase() + '!';
          const xoff = (1 - k) * W;
          c.strokeText(txt, xoff, 0); c.fillStyle = '#fff'; c.fillText(txt, xoff, 0);
          c.restore();
        }
        if (flashA > 0.02) { c.fillStyle = 'rgba(255,255,255,' + flashA + ')'; c.fillRect(0, 0, W, H); }
        drawHud(g);
      }

      /* ---------- DOM screens ---------- */
      function portrait(key, size, photo) {
        const cnv = document.createElement('canvas');
        const r = Math.min(2, window.devicePixelRatio || 1);
        cnv.width = size * r; cnv.height = size * r;
        const x = cnv.getContext('2d'); x.scale(r, r);
        const f = newFighter({ id: 'p', ch: key, owner: 'x' });
        f.x = 82; f.y = 158; f.face = 1; f.inv = 0; f.code = 0;
        x.scale(size / 164, size / 164);
        drawFighter(x, f, 0, photo || null, { still: true });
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
          '<label>Levens<select id="kkSk">' + [1, 2, 3, 4, 5].map((n) => opt(n, offline.stocks, n)).join('') + '</select></label>' +
          '<label>Modus<select id="kkTm">' + opt(0, offline.teams, 'Ieder voor zich') + opt(1, offline.teams, 'Teams (rood/blauw)') + '</select></label>' +
          '<label>Regels<select id="kkRu">' + opt('klassiek', offline.rules, 'Klassiek: wapens + gadgets') + opt('chaos', offline.rules, 'Chaos: + ultimates & power-ups') + '</select></label></div>' +
          '<button class="btn primary" id="kkOff">Vechten!</button></section>' +
          '<section class="kk-box"><h3>Online met collega’s</h3>' +
          (canOnline ? '<div class="kk-form"><label class="kk-wide">Kamernaam<input id="kkRoom" maxlength="16" value="' + P.esc(lastRoom) + '" autocomplete="off"></label></div>' +
            '<button class="btn primary" id="kkOn">Kamer in</button><p class="kk-mut">Iedereen met dezelfde kamernaam komt bij elkaar.' + (me.loggedIn ? '' : ' Tip: <a href="#" id="kkLogin">log in</a> zodat je naam en foto meedoen.') + '</p>'
            : '<p class="kk-mut">Online spelen werkt op de bedrijfssite met de online ranglijst.</p>') +
          '</section></div>' +
          '<p class="kk-keys"><b>Toetsen</b>: A/D lopen · W/spatie springen (3 luchtacties, muren resetten) · J of linkermuisknop licht · K of rechtermuisknop zwaar (in de lucht: ↓ grondstamp, anders herstel) · L/Shift ontwijken (op de grond met richting: dash) · H of middelste muisknop oppakken/gooien · S zakken/snel vallen · T plagen · Chaos: U ultimate · Esc menu</p>' +
          '</div>';
        fillPortraits(84);
        const desc = () => { const ch = CHARS[myChar], u = ULTS[myChar]; ov.querySelector('#kkDesc').innerHTML = '<b>' + ch.name + ' – ' + ch.title + '.</b> ' + P.esc(ch.desc) + ' <b>Wapens:</b> ' + KITS[myChar].map((w) => WEAPONS[w].name).join(' en ') + '. <b>Ultimate (chaos):</b> ' + u[0] + ', ' + P.esc(u[1]) + '.'; };
        desc();
        bindChars(() => { desc(); fillPortraits(84); });
        const ph = ov.querySelector('#kkPh');
        if (ph) ph.onchange = () => { usePhoto = ph.checked; localStorage.setItem('pz:knok:photo', usePhoto ? '1' : '0'); fillPortraits(84); };
        const saveOff = () => { offline.bots = +ov.querySelector('#kkBots').value; offline.lv = +ov.querySelector('#kkLv').value; offline.stage = ov.querySelector('#kkSt').value; offline.stocks = +ov.querySelector('#kkSk').value; offline.teams = +ov.querySelector('#kkTm').value; offline.rules = ov.querySelector('#kkRu').value; localStorage.setItem('pz:knok:off', JSON.stringify(offline)); };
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
            '<label>Levens<select id="kkHK">' + [1, 2, 3, 4, 5].map((n) => opt(n, hostCfg.stocks, n)).join('') + '</select></label>' +
            '<label>Modus<select id="kkHT">' + opt(0, hostCfg.teams, 'Ieder voor zich') + opt(1, hostCfg.teams, 'Teams (rood/blauw)') + '</select></label>' +
            '<label>Regels<select id="kkHR">' + opt('klassiek', hostCfg.rules, 'Klassiek: wapens + gadgets') + opt('chaos', hostCfg.rules, 'Chaos: + ultimates & power-ups') + '</select></label></div>' +
            '<div class="kk-row"><button class="btn primary" id="kkStart"' + (total < 2 ? ' disabled' : '') + '>Start potje (' + Math.min(MAX_FIGHTERS, total) + ' vechters)</button><button class="btn" id="kkLeave">Kamer uit</button></div>' +
            (total < 2 ? '<p class="kk-mut">Wacht op collega’s of zet een bot erbij.</p>' : '') + (total > MAX_FIGHTERS ? '<p class="kk-mut">Maximaal ' + MAX_FIGHTERS + ' vechters per potje.</p>' : '')
            : '<p class="kk-mut">' + (busy ? 'Er loopt nog een potje. Je doet mee met het volgende.' : 'Wachten tot ' + P.esc(host ? host.n : 'de host') + ' het potje start… (arena: ' + (hostCfg.stage === 'random' ? 'willekeurig' : (STAGES[hostCfg.stage] || STAGES.zaal).name) + ', ' + hostCfg.stocks + ' levens' + (hostCfg.teams ? ', teams' : '') + (hostCfg.rules === 'chaos' ? ', chaos' : ', klassiek') + (hostCfg.bots ? ', ' + hostCfg.bots + ' bot' + (hostCfg.bots > 1 ? 's' : '') : '') + ')') + '</p><div class="kk-row"><button class="btn" id="kkLeave">Kamer uit</button></div>') +
          '</div><div><h3>Jouw vechter</h3>' + charGrid(true) + (me.photo ? '<label class="kk-check"><input type="checkbox" id="kkPh"' + (usePhoto ? ' checked' : '') + '> Mijn profielfoto als hoofd</label>' : '') + '</div></div></div>';
        fillPortraits(60);
        bindChars(() => { room && room.setMeta(metaNow()); renderLobby(); });
        const ph = ov.querySelector('#kkPh');
        if (ph) ph.onchange = () => { usePhoto = ph.checked; localStorage.setItem('pz:knok:photo', usePhoto ? '1' : '0'); room && room.setMeta(metaNow()); };
        ov.querySelector('#kkLeave').onclick = () => { leaveRoom(); renderMenu(); };
        if (amHost) {
          const upd = () => { hostCfg = { bots: +ov.querySelector('#kkHB').value, lv: +ov.querySelector('#kkHL').value, stage: ov.querySelector('#kkHS').value, stocks: +ov.querySelector('#kkHK').value, teams: +ov.querySelector('#kkHT').value, rules: ov.querySelector('#kkHR').value }; room.setMeta(metaNow()); renderLobby(); };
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
        ov.innerHTML = '<div class="kk-panel kk-small"><h2>' + (g.teams && res.team >= 0 ? TEAM_NAME[res.team] + ' wint!' : g.teams ? 'Gelijkspel!' : order[0] ? P.esc(order[0].name) + ' wint!' : 'Uitslag') + '</h2><table class="kk-res"><thead><tr><th>#</th><th>Speler</th><th>KO’s</th><th>Gevallen</th><th>Schade</th></tr></thead><tbody>' +
          order.map((f, i) => '<tr' + (f.id === me.id ? ' class="me"' : '') + '><td>' + (i + 1) + '</td><td><span class="kk-dot" style="background:' + (g.teams ? TEAM_COL[f.team] : chr(f).body) + '"></span>' + P.esc(f.name) + '</td><td>' + ((res.kos && res.kos[f.id]) | 0) + '</td><td>' + ((res.falls && res.falls[f.id]) | 0) + '</td><td>' + ((res.dmg && res.dmg[f.id]) | 0) + '</td></tr>').join('') + '</tbody></table>' +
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
          root.removeEventListener('pointerdown', unlock);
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
.pz-knok .kk-mute{position:absolute;left:10px;top:8px;z-index:3;width:34px;height:34px;border-radius:50%;border:0;background:rgba(10,12,24,.55);color:#fff;font-size:16px;cursor:pointer;line-height:34px;padding:0}
.pz-knok .kk-mute:hover{background:rgba(10,12,24,.8)}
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
.pz-knok .kk-pt canvas{display:block;width:96px;height:96px}
.pz-knok .kk-ch .kk-pt{border-radius:50%;background:radial-gradient(circle at 50% 62%,color-mix(in srgb,var(--cc) 50%,transparent) 0 42%,transparent 70%)}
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
