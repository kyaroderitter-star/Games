/* Knokken — platform fighter for the office. Online via Pauze.net, or offline against bots. */
(function () {
  'use strict';
  const P = window.Pauze;
  const TAU = Math.PI * 2;

  /* =========================================================
     Fighters
     ========================================================= */
  const CHARS = {
    damien: { name: 'Damien', title: 'De Muur', body: '#34466e', head: '#ffb84d', acc: '#e23b3b', hair: 'flat', weight: 1.22, spd: 5.3, air: 4.6, jump: 13.2, jumps: 1, grav: 0.66, fall: 12, reach: 1, power: 1.18, special: 'stamp',
      desc: 'Zwaar en moeilijk weg te slaan. Signature: Grondstamp, een schokgolf naar twee kanten.' },
    chris: { name: 'Chris', title: 'De Sprinter', body: '#14916a', head: '#7fe3b8', acc: '#ffd23f', hair: 'spike', weight: 0.97, spd: 7.9, air: 6.3, jump: 13.4, jumps: 2, grav: 0.62, fall: 11, reach: 1, power: 1.15, special: 'dash',
      desc: 'Razendsnel en licht. Signature: Sprintstoot, een stormloop dwars door je collega heen.' },
    daniel: { name: 'Daniel', title: 'De Werper', body: '#b8432a', head: '#ffc9a8', acc: '#5a3a1a', hair: 'curly', weight: 1.0, spd: 6.4, air: 5.4, jump: 13.4, jumps: 1, grav: 0.62, fall: 11, reach: 1, power: 0.94, special: 'beker',
      desc: 'Allrounder. Signature: Koffiebeker, gooi een hete beker in een boog.' },
    roderick: { name: 'Roderick', title: 'De Lange Arm', body: '#5b3aa8', head: '#c9b6ff', acc: '#2b2b33', hair: 'part', weight: 1.09, spd: 5.9, air: 5.0, jump: 13.0, jumps: 1, grav: 0.64, fall: 11.5, reach: 1.2, power: 1, special: 'laptop',
      desc: 'Het grootste bereik. Signature: Laptopmep, traag maar keihard.' },
    kyaro: { name: 'Kyaro', title: 'De Vlieger', body: '#1d6fd8', head: '#9fd0ff', acc: '#ff7a2f', hair: 'cap', weight: 1, spd: 6.8, air: 6.0, jump: 13.6, jumps: 2, grav: 0.5, fall: 9.5, reach: 1, power: 1.05, special: 'duik',
      desc: 'Zweeft lang en valt langzaam. Signature: Duikvlucht, een schuine trap vanuit de lucht.' },
    niru: { name: 'Niru', title: 'De Spiegel', body: '#c2307a', head: '#ffb3d6', acc: '#1e1e28', hair: 'bun', weight: 0.94, spd: 6.6, air: 5.5, jump: 13.4, jumps: 1, grav: 0.62, fall: 11, reach: 1, power: 0.97, special: 'tegen',
      desc: 'Technisch. Signature: Tegenzet, word je op het juiste moment geraakt dan sla je harder terug.' },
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
    paraplu: { name: 'Paraplu', reach: 1.3, dmg: 1.18, spd: 1, col: '#2b6cff' },
    bezem: { name: 'Bezem', reach: 1.45, dmg: 1, spd: 0.92, col: '#c8902f' },
    ordner: { name: 'Ordnerhamer', reach: 1.3, dmg: 1.32, spd: 0.88, col: '#22a06b' },
    niet: { name: 'Nietpistolen', reach: 1, dmg: 0.72, spd: 1.15, col: '#8a8fa3', ranged: 1 },
    wanten: { name: 'Ovenwanten', reach: 1.05, dmg: 1, spd: 1.2, col: '#ff7a2f' },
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
  // damage shown as a colour, like classic platform fighters; from DANGER on most strong hits KO
  const DANGER = 125;
  const KG_MUL = 1.25; // global knockback growth: sets where KOs start (median around 140%)
  function dmgCol(d) { return d < 35 ? '#ffffff' : d < 70 ? '#ffe45c' : d < 100 ? '#ff9a2e' : d < DANGER ? '#ff3b30' : '#b0001e'; }
  // air actions (jumps + recovery) per fighter: everyone 3, the light flyers (2 jumps) 4
  const AIRN = (f) => 2 + ((CHARS[f.ch] || CHARS.daniel).jumps || 1);
  const wmCache = new Map();
  function wmove(w, key) {
    const base = MOVES[key], W_ = WEAPONS[w];
    if (!W_ || !base || base.ult || !base.b || SIG_NAMES[key] || key === 'taunt') return base;
    const id = w + ':' + key;
    let m = wmCache.get(id);
    if (m) return m;
    let [bx, by, bw, bh] = base.b;
    if (bx >= 0) bw *= W_.reach; else { const cx = bx + bw / 2; bw *= W_.reach; bx = cx - bw / 2; }
    const s = Math.max(2, Math.round(base.s / W_.spd));
    m = Object.assign({}, base, { b: [bx, by, bw, bh], s, r: Math.max(4, Math.round(base.r / W_.spd)), d: Math.round(base.d * W_.dmg), kb: base.kb * (0.85 + 0.15 * W_.dmg), wpn: w });
    if (base.ac) m.ac = base.ac - base.s + s; // auto-cancel moves along with the faster or slower start-up
    wmCache.set(id, m);
    return m;
  }
  const TEAM_COL = ['#ff4d5e', '#3d8bff'];
  const TEAM_NAME = ['Team Rood', 'Team Blauw'];
  /* Bot levels for the 'brein' (see the bots section). track: frames before a bot sees where you are · react: frames
     before it sees an attack coming · think + jit: frames between decisions · predict: how far it leads a moving target ·
     di / tech: chance to DI / tech · crowd / humanBias: targeting (cost per bot already on you / bonus for humans) ·
     the rest are chances (0-1) or weights. */
  const BOT = {
    1: { track: 14, react: 24, think: 9, jit: 8, predict: 0, aggr: 0.9, defend: 0.06, punish: 0.12, trade: 0, counter: 0.05, edge: 0, edgeOff: 0, ko: 0.3, recMix: 0, di: 0, tech: 0, ff: 0, dash: 0.05, footsies: 0, combo: 0.1, noise: 0.55, wpn: 0.35, wait: 10, platNav: 0.6, humanBias: 0, crowd: 140, aim: 0.65 },
    2: { track: 8, react: 16, think: 7, jit: 5, predict: 0.4, aggr: 0.65, defend: 0.25, punish: 0.4, trade: 0.15, counter: 0.25, edge: 0.3, edgeOff: 0, ko: 0.65, recMix: 0.3, di: 0.35, tech: 0.2, ff: 0, dash: 0.2, footsies: 0.2, combo: 0.35, noise: 0.35, wpn: 0.6, wait: 4, platNav: 0.9, humanBias: 20, crowd: 110, aim: 0.85 },
    3: { track: 4, react: 11, think: 4, jit: 3, predict: 0.8, aggr: 0.85, defend: 0.72, punish: 0.75, trade: 0.35, counter: 0.5, edge: 0.65, edgeOff: 0.25, ko: 0.9, recMix: 0.7, di: 0.75, tech: 0.5, ff: 1, dash: 0.4, footsies: 0.45, combo: 0.85, noise: 0.18, wpn: 0.85, wait: 0, platNav: 1, humanBias: 30, crowd: 80, aim: 0.95 },
    4: { track: 2, react: 7, think: 2, jit: 2, predict: 1, aggr: 0.95, defend: 0.88, punish: 0.92, trade: 0.5, counter: 0.7, edge: 0.85, edgeOff: 0.4, ko: 1, recMix: 1, di: 1, tech: 0.7, ff: 1, dash: 0.55, footsies: 0.6, combo: 1, noise: 0.08, wpn: 1, wait: 0, platNav: 1, humanBias: 40, crowd: 40, aim: 1 },
  };
  const LV_NAME = { 1: 'Makkelijk', 2: 'Normaal', 3: 'Lastig', 4: 'Baas' };
  const LV_HINT = { 1: 'Makkelijk: traag en slordig, maar maakt het potje wel af.', 2: 'Normaal: speelt netjes en straft grote fouten af.', 3: 'Lastig: ontwijkt, maakt combo’s en houdt je van de rand.', 4: 'Baas: leest je aanvallen en straft alles af.' };

  /* Tiny synthesiser: no audio files, starts only after a key press or click. */
  const SND = (() => {
    let ac = null, master = null, nb = null, muted = localStorage.getItem('pz:knok:mute') === '1', vol = 70;
    const gainOf = () => 0.3 * Math.pow(vol / 100, 2);
    function A() {
      if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = gainOf(); master.connect(ac.destination); } catch { ac = null; } }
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
      // mine: you are the attacker or the target; hits between others are quieter
      hit(d, mine) { const k = Math.min(1, d / 22), v = mine === false ? 0.35 : 1; noise(0.06 + k * 0.14, (0.45 + k * 0.5) * v, 1600 + k * 2400); tone(190 - k * 100, 45, 0.1 + k * 0.18, 'sine', (0.55 + k * 0.4) * v); },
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
      lose() { [392, 330, 262].forEach((f, i) => tone(f, f * 0.97, 0.2, 'square', 0.05, i * 0.16)); },
      knok() { [523, 659, 784].forEach((f) => tone(f, f, 0.38, 'triangle', 0.12)); tone(1046, 1046, 0.3, 'square', 0.04); },
      sd() { [784, 784, 1175].forEach((f, i) => tone(f, f, i === 2 ? 0.32 : 0.12, 'square', 0.1, i * 0.22)); }, // sudden death: 3 beeps
      krak() { noise(0.25, 0.85, 2600); tone(90, 40, 0.4, 'sine', 0.9); },
      tick() { tone(1700, 1300, 0.03, 'square', 0.035); },
      ready() { tone(2100, 2500, 0.04, 'sine', 0.03); },
      get muted() { return muted; },
      // volume 0-100 (squared, so the low end is fine-grained); the context itself is only made after a click or key
      setVol(v) { vol = Math.max(0, Math.min(100, +v || 0)); if (master) master.gain.value = gainOf(); },
      get gain() { return master ? master.gain.value : gainOf(); },
      get ctx() { return ac; },
      toggle() { muted = !muted; localStorage.setItem('pz:knok:mute', muted ? '1' : '0'); if (!muted) this.unlock(); return muted; },
    };
  })();

  /* Moves: s startup, a active, r recovery (frames @60Hz); b hitbox [x,y,w,h] relative to feet, facing right;
     d damage, kb base knockback, kg growth per damage %, an launch angle (deg, 90 = up, negative = down);
     hs extra hitstun (combo starters), ll landing lag for aerials, ac first frame that lands with only 4 lag
     (default: right after the hit frames), back: hits behind you. */
  const MOVES = {
    jab: { s: 3, a: 3, r: 8, b: [12, -80, 48, 26], d: 4, kb: 5, kg: 0.09, an: 35, pose: 'f', hs: 2 },
    ftilt: { s: 6, a: 4, r: 12, b: [14, -70, 62, 30], d: 7, kb: 6, kg: 0.15, an: 32, pose: 'f' },
    utilt: { s: 4, a: 5, r: 10, b: [-46, -150, 92, 96], d: 6, kb: 5.2, kg: 0.11, an: 92, pose: 'u', hs: 11 },
    dtilt: { s: 5, a: 4, r: 10, b: [8, -30, 66, 30], d: 6, kb: 4.6, kg: 0.09, an: 78, pose: 'd', hs: 9 },
    nair: { s: 4, a: 9, r: 10, b: [-44, -100, 88, 86], d: 6, kb: 5, kg: 0.12, an: 42, pose: 'n', air: 1, ll: 6 },
    fair: { s: 6, a: 5, r: 14, b: [12, -84, 60, 44], d: 8, kb: 6, kg: 0.16, an: 36, pose: 'f', air: 1, ll: 8 },
    uair: { s: 5, a: 5, r: 10, b: [-34, -150, 68, 58], d: 7, kb: 6, kg: 0.15, an: 86, pose: 'u', air: 1, ll: 7 },
    dair: { s: 8, a: 6, r: 16, b: [-24, -16, 48, 42], d: 9, kb: 5, kg: 0.15, an: -72, pose: 'dk', air: 1, ll: 13, ac: 28 },
    fsmash: { s: 12, a: 5, r: 24, b: [14, -82, 80, 44], d: 13, kb: 8, kg: 0.315, an: 36, ch: 1, pose: 'F' },
    usmash: { s: 10, a: 6, r: 24, b: [-38, -166, 76, 78], d: 12, kb: 8, kg: 0.25, an: 86, ch: 1, pose: 'U' },
    dsmash: { s: 10, a: 5, r: 24, b: [-84, -32, 168, 32], d: 11, kb: 7, kg: 0.27, an: 22, ch: 1, two: 1, pose: 'D' },
    fheavy: { s: 10, a: 5, r: 20, b: [12, -88, 72, 52], d: 11, kb: 7, kg: 0.255, an: 40, pose: 'F', air: 1 },
    uheavy: { s: 9, a: 6, r: 18, b: [-40, -160, 80, 72], d: 11, kb: 7, kg: 0.245, an: 84, pose: 'U', air: 1 },
    dheavy: { s: 10, a: 10, r: 18, b: [-26, -14, 52, 52], d: 12, kb: 6, kg: 0.2, an: -68, pose: 'dk', air: 1, ll: 14, ac: 34 },
    recover: { s: 3, a: 13, r: 2, b: [-34, -120, 68, 118], d: 5, kb: 6, kg: 0.07, an: 82, pose: 'u' },
    stamp: { s: 14, a: 6, r: 18, b: [-125, -46, 250, 46], d: 13, kb: 9, kg: 0.24, an: 62, two: 1, pose: 'S', cd: 80 },
    dash: { s: 4, a: 13, r: 14, b: [6, -88, 54, 70], d: 9, kb: 7, kg: 0.18, an: 30, pose: 'R', cd: 60 },
    beker: { s: 8, a: 1, r: 16, b: null, d: 8, kb: 6, kg: 0.15, an: 40, pose: 'T', cd: 45 },
    laptop: { s: 16, a: 6, r: 20, b: [10, -122, 128, 100], d: 16, kb: 10, kg: 0.29, an: 40, pose: 'L', cd: 80 },
    duik: { s: 6, a: 40, r: 10, b: [-6, -48, 58, 48], d: 11, kb: 8, kg: 0.2, an: 30, pose: 'K', cd: 70 },
    tegen: { s: 3, a: 14, r: 22, b: null, d: 0, kb: 0, kg: 0, an: 0, pose: 'C', cd: 70 },
    taunt: { s: 0, a: 0, r: 70, b: null, d: 0, kb: 0, kg: 0, an: 0, pose: 'E' },
    gooi: { s: 2, a: 1, r: 10, b: null, d: 0, kb: 0, kg: 0, an: 0, pose: 'T' },
    // ultimates
    u_damien: { s: 22, a: 8, r: 26, b: [-430, -100, 860, 100], d: 24, kb: 12, kg: 0.32, an: 74, two: 1, pose: 'S', ult: 1 },
    u_chris: { s: 12, a: 26, r: 18, b: [-10, -104, 84, 100], d: 21, kb: 12, kg: 0.31, an: 34, pose: 'R', ult: 1 },
    u_daniel: { s: 16, a: 1, r: 22, b: null, d: 11, kb: 8, kg: 0.22, an: 70, pose: 'T', ult: 1 },
    u_roderick: { s: 26, a: 16, r: 22, b: [24, -160, 780, 130], d: 22, kb: 12, kg: 0.31, an: 32, pose: 'L', ult: 1 },
    u_kyaro: { s: 20, a: 60, r: 14, b: [-34, -90, 112, 96], d: 18, kb: 11, kg: 0.28, an: 45, pose: 'K', ult: 1 },
    u_niru: { s: 16, a: 7, r: 18, b: [-40, -140, 150, 140], d: 23, kb: 12.5, kg: 0.32, an: 42, pose: 'F', ult: 1 },
    // new moves are only ever appended here (their index goes over the network)
    bair: { s: 7, a: 4, r: 13, b: [14, -88, 62, 42], d: 10, kb: 7.5, kg: 0.21, an: 40, pose: 'B', air: 1, back: 1, ll: 9 },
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
    else if (s === 5 || s === 9) p = P2(1.2, 2.6, 0.8, 2.4, 1.45, -0.35, 1.0, -0.85, 0.5);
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
        case 'B': set(wind ? { fl: [0.9, 0.2], bl: [-0.3, -0.9], fa: [1.2, 2.3], ba: [0.6, 2.0], lean: 0.15 } : act ? { bl: [-1.6, -1.5], fl: [0.7, 0.3], fa: [1.5, 2.4], ba: [0.9, 1.9], lean: 0.4, ext: 1.1 } : { bl: [-0.8, -1.0], fl: [0.6, 0.1], lean: 0.18 }); break;
        case 'C': set({ fa: [1.85, 3.0], ba: [1.45, 2.85], lean: -0.05 }); p.item = act ? 'glow' : null; break;
        case 'E': { const w = Math.sin(t * 0.35); set({ fa: [2.7 + w * 0.4, 3.0 + w * 0.5], ba: [-2.7 - w * 0.3, -3.0], fl: [0.3 + Math.abs(Math.sin(t * 0.2)) * 0.3, 0], lean: w * 0.06 }); break; }
      }
      p.strike = pz === 'd' || pz === 'D' || pz === 'K' || pz === 'dk' ? 'foot' : pz === 'B' ? 'bfoot' : pz === 'n' || pz === 'C' || pz === 'E' || pz === 'T' ? null : 'hand';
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
        const fast = f.code === 3 || f.code === 8 || f.code === 4 || f.code === 5 || f.code === 9;
        lerpPose(rs.p, tp, fast ? 0.5 : 0.3);
        rs.p.strike = tp.strike; rs.p.hot = tp.hot;
        const wasAir = rs.pc === 2 || rs.pc === 6, nowGround = f.code === 0 || f.code === 1;
        if (wasAir && nowGround) rs.sq = 1;
        else if ((rs.pc === 0 || rs.pc === 1) && f.code === 2 && (f.vy || 0) < -4) rs.sq = -1;
        if (f.jsq > 0) rs.sq = Math.max(rs.sq, 0.6); // jump squat: a short crouch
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
    const grounded = f.code === 0 || f.code === 1 || f.code === 9 || ((f.code === 3 || f.code === 8 || f.code === 5) && (f.ground || (f.local === false && Math.abs(f.vy || 0) < 0.6) || o.still));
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
        if (p.strike === 'foot' || p.strike === 'bfoot') { const L = p.strike === 'bfoot' ? p.bl : p.fl, hx = p.strike === 'bfoot' ? -4 : 5, hy = -hip; tip = bodyToW(hx + Math.sin(L[0]) * LT + Math.sin(L[1]) * (LS + 10), hy + Math.cos(L[0]) * LT + Math.cos(L[1]) * (LS + 10)); }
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
    howTo: '<p>Een platformvechtspel voor 2 tot 6 spelers. Hoe meer schade iemand heeft, hoe verder hij wegvliegt. Sla iedereen buiten beeld; wie als laatste nog levens heeft, wint. Druk in het menu op <b>Enter</b> voor een snel spel tegen een makkelijke bot.</p>' +
      '<p><b>Snel beginnen</b></p>' +
      '<ul><li><b>A/D</b> of <b>←/→</b> lopen · <b>W</b>, <b>↑</b> of <b>spatie</b> springen, ook nog een keer in de lucht.</li>' +
      '<li><b>J</b> licht slaan · <b>K</b> zwaar slaan (vasthouden laadt op). In de lucht is <b>K</b> je herstel omhoog.</li>' +
      '<li><b>L</b> of <b>Shift</b> ontwijken · <b>H</b> een wapen oppakken, nog een keer <b>H</b> gooit het weg.</li>' +
      '<li>De kleur rond je portret is je schade: wit, geel, oranje, rood, donkerrood. Donkerrood = gevaar. <b>Esc</b> pauzeert.</li></ul>' +
      '<p><b>Voor gevorderden</b></p>' +
      '<ul><li><b>Kleine sprong</b>: tik springen kort aan. Vasthouden = hoge sprong.</li>' +
      '<li><b>W + J</b> = aanval omhoog, ook vlak na het afzetten. Hij en de lage veeg (↓ + J) zetten je tegenstander klaar voor een vervolgklap.</li>' +
      '<li><b>Trap naar achteren</b>: in de lucht achteruit + J. Sterk, en je blijft de goede kant op kijken.</li>' +
      '<li><b>Bijsturen</b>: geraakt? Houd een richting vast. Haaks op je vlucht werkt het best.</li>' +
      '<li><b>Opvangen</b>: druk ontwijken vlak voor je de grond of een muur raakt. Blijf je drukken, dan lukt het niet.</li>' +
      '<li><b>Grondaanval in de lucht</b>: ontwijk op de plek in de lucht en druk meteen een aanval.</li>' +
      '<li><b>Achtervolgen</b>: raak je iemand, dan mag je meteen nog een keer ontwijken.</li>' +
      '<li><b>Luchtacties</b>: 3 (Chris en Kyaro 4), sprongen en herstel samen. Een muur geeft ze terug; tegen een muur springen is gratis. ↓ in de lucht = snel vallen. Net van de rand gelopen? Dan kun je nog heel even springen.</li>' +
      '<li>Steeds dezelfde aanval raken maakt hem zwakker. Wissel af.</li></ul>' +
      '<p><b>Trainen</b>: in de Trainingsruimte (toets <b>T</b> in het menu) oefen je op een oefenpop zonder tijd en levens. <b>1-6</b> kiest wat de pop doet: stil, lopen, springen, ontwijken, bijsturen of vechten. <b>R</b> zet de schade op 0, <b>P</b> geeft de pop 0, 50, 100 of 150%, <b>G</b> laat een wapen vallen en <b>F</b> toont hitboxes en frame data (opstart, actief, herstel, en vanaf welk percentage de klap iemand eruit slaat). Het Leerpad leert je de basis in 2 minuten.</p>' +
      '<p><b>Alle aanvallen</b></p>' +
      '<ul><li><b>Licht</b> (J, Z of linkermuisknop): neutraal, zijwaarts, ↑ of ↓ geeft elk een andere aanval, op de grond en in de lucht.</li>' +
      '<li><b>Zwaar</b> (K, X of rechtermuisknop): op de grond veegt ↓, slaat neutraal omhoog en is zijwaarts een smash, of je <b>signature</b> als je een wapen hebt. In de lucht: ↓ is een grondstamp, anders je herstel (1× per sprong, kost een luchtactie).</li>' +
      '<li><b>Ontwijken</b> (L, C of Shift): op de grond met een richting is het een dash, zonder richting ontwijk je op de plek (met een korte uitloop waarin je te raken bent). In de lucht kan het in 8 richtingen.</li>' +
      '<li><b>Wapens</b> vallen uit de lucht: Paraplu, Bezem, Ordnerhamer, Nietpistolen of Ovenwanten. Elke vechter heeft er 2 en pakt steeds het andere. Gooien: H, met ↑ in een boog, met ↓ naar beneden.</li>' +
      '<li><b>Gadgets</b>: Stuiterbom (ontploft bij contact), Drukmijn (gaat af als iemand erop stapt, ook jijzelf) en Prikbal (stuitert rond). Pak op en gooi met H.</li>' +
      '<li>↓ op een dun platform: erdoorheen zakken. T: plagen. Middelste muisknop: oppakken/gooien.</li>' +
      '<li>Controller: A springen (kort = kleine sprong), X licht, B zwaar, Y oppakken/gooien, RB of triggers ontwijken, LB ultimate.</li></ul>' +
      '<p><b>Modi</b>: <b>Klassiek</b> met wapens en gadgets, of <b>Chaos</b> met ook ultimates (U of B als je meter vol is) en power-ups: Espresso, Krachtvoer, Schild, Pleister en Energie. Bij <b>Teams</b> speel je rood tegen blauw en kun je je teamgenoten niet raken.</p>' +
      '<p><b>Bots</b>: vier niveaus. <b>Makkelijk</b> is traag en slordig, <b>Normaal</b> speelt netjes, <b>Lastig</b> ontwijkt, maakt combo’s en houdt je van de rand, en <b>Baas</b> leest je aanvallen en straft alles af. Bots reageren met een menselijke vertraging en kiezen niet allemaal tegelijk jou uit.</p>' +
      '<p><b>Opdracht van vandaag</b> (toets <b>V</b> in het menu): elke dag een nieuwe uitdaging, voor iedereen dezelfde: een vaste vechter, arena en 2 of 3 bots, plus een twist zoals Maanzwaartekracht, Twee levens, Bommenregen, Kloonleger of Chaos. Je eerste winst van de dag geeft <b>+250</b> en houdt je reeks vast. Bij elke vechter zie je je eigen potjes, winst en KO’s; bij 10, 50 en 150 KO’s krijg je Brons, Zilver en Goud.</p>' +
      '<p><b>Score</b>: je krijgt punten voor wie je verslaat (een sterkere bot of een collega die echt meedeed telt zwaarder), je KO’s, je schade en bij winst je levens over. Bij de uitslag zie je precies hoe je score is opgebouwd. Is je tegenstander vertrokken, dan krijg je geen winstbonus. Staat het gelijk als de tijd op is? Dan volgt de <b>beslissende klap</b>: 1 leven en 300% schade, wie eraf vliegt verliest.</p>' +
      '<p><b>Online:</b> kies dezelfde kamernaam als je collega’s. De eerste in de kamer is de host en start het potje (en kan bots toevoegen). Na het potje druk je op <b>Revanche!</b> (spatie): zijn alle spelers klaar, dan begint het meteen, anders na 10 tellen zodra er minstens 2 klaar zijn. Met Esc kies je <b>Naar de kamer</b> of <b>Kamer uit</b>. Gaat de host weg, dan neemt iemand anders de bots over en speel je gewoon door.</p>',

    mount(el, ctx) {
      injectCss();
      const me = ctx.player();
      let myChar = localStorage.getItem('pz:knok:char');
      if (!CHARS[myChar]) myChar = CHAR_KEYS[Math.floor(Math.random() * CHAR_KEYS.length)];
      let usePhoto = localStorage.getItem('pz:knok:photo') !== '0';
      const myPhoto = () => (usePhoto && me.photo ? me.photo : null);
      // nothing saved yet = first time: one easy bot
      const offRaw = localStorage.getItem('pz:knok:off');
      const offline = { bots: offRaw ? 2 : 1, lv: offRaw ? 2 : 1, stage: 'zaal', stocks: 3, teams: 0, rules: 'klassiek' };
      try { Object.assign(offline, JSON.parse(offRaw || '{}')); } catch {}
      if (!BOT[offline.lv]) offline.lv = 2;
      if (!(offline.bots >= 1 && offline.bots <= 5)) offline.bots = 2;
      const lvOpts = (cur) => [1, 2, 3, 4].map((n) => opt(n, cur, LV_NAME[n])).join('');
      // settings (Instellingen): effects volume, damage as a number, screen shake + flashes, control hints
      const set = { vol: 70, num: 0, fx: 1, hints: 1 };
      try { Object.assign(set, JSON.parse(localStorage.getItem('pz:knok:set') || '{}')); } catch {}
      const saveSet = () => { localStorage.setItem('pz:knok:set', JSON.stringify(set)); SND.setVol(set.vol); };
      SND.setVol(set.vol);
      const fxOn = () => !P.reducedMotion() && !!set.fx; // shakes, flashes, zoom punches, slow motion
      const lsNum = (k) => +localStorage.getItem(k) || 0;
      const KEY_LBL = { Space: 'Spatie', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', ShiftLeft: 'Shift', ShiftRight: 'Shift', Escape: 'Esc', Enter: 'Enter' };
      const keyLabel = (code) => KEY_LBL[code] || (/^Key[A-Z]$/.test(code) ? code.slice(3) : /^(Digit|Numpad)\d$/.test(code) ? code.slice(-1) : code);
      const GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7 7 0 0 0-1.7 1l-2.4-1-2 3.4L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.4 2.4-1a7 7 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7 7 0 0 0 1.7-1l2.4 1 2-3.4zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)"/></svg>';

      el.innerHTML = '<div class="pz-knok"><canvas></canvas><div class="kk-ov"></div><div class="kk-tools"><button type="button" class="kk-mute" aria-label="Geluid aan of uit"></button><button type="button" class="kk-gear" aria-label="Instellingen" title="Instellingen">' + GEAR + '</button></div></div>';
      const root = el.firstChild, cv = root.querySelector('canvas'), ov = root.querySelector('.kk-ov'), muteB = root.querySelector('.kk-mute'), gearB = root.querySelector('.kk-gear');
      const paintMute = () => { muteB.textContent = SND.muted ? '🔇' : '🔊'; muteB.title = SND.muted ? 'Geluid aanzetten' : 'Geluid uitzetten'; };
      paintMute();
      muteB.onclick = () => { SND.toggle(); paintMute(); muteB.blur(); };
      gearB.onclick = () => { gearB.blur(); if (ovMode === 'settings') settingsBack(); else openSettings(); };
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
      let ovMode = 'menu', lastRes = null, lastScore = null, resAt = 0; // what the overlay shows: menu | lobby | pause | settings | results | null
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
      const onOvButton = () => { const a = document.activeElement; return !!a && ov.contains(a) && /^(BUTTON|A|SUMMARY)$/.test(a.tagName); };
      const blurOv = () => { const a = document.activeElement; if (a && ov.contains(a) && a.blur) a.blur(); };
      const resetInput = () => { keys.clear(); pressed.clear(); buffer = {}; };
      function onKey(e) {
        if (!root.isConnected || P.isModalOpen() || typing()) return;
        const down = e.type === 'keydown';
        if (down) SND.unlock();
        if (screen !== 'match') { if (down) screenKey(e); return; }
        // Esc: pause menu on/off; in the settings it goes back to the pause menu
        if (e.key === 'Escape') { if (down && !e.repeat) { if (ovMode === 'settings') settingsBack(); else togglePause(); } e.preventDefault(); return; }
        if (!ov.hidden) {
          // pause menu or settings: game keys do nothing (and are not replayed later); Enter = Verder
          if (down && e.key === 'Enter' && ovMode === 'pause' && !onOvButton()) { togglePause(false); e.preventDefault(); }
          else if ((e.code === 'Space' || e.code.startsWith('Arrow')) && !onOvButton()) e.preventDefault();
          return;
        }
        if (down && G && G.training && !e.repeat && trainKey(e.code)) { e.preventDefault(); return; }
        const a = KEYMAP[e.code];
        if (!a) return;
        e.preventDefault();
        if (e.type === 'keydown') { if (!e.repeat) { pressed.add(a); if (a === 'u') pressed.add('jumpU'); if (a === 'd') pressed.add('down'); } keys.add(a); }
        else keys.delete(a);
      }
      // keys on the menu and results screens (only while nobody is typing in a field)
      function screenKey(e) {
        const k = e.code;
        if (ovMode === 'settings') { if (e.key === 'Escape') { e.preventDefault(); settingsBack(); } return; }
        if (screen === 'results') {
          // a held jump key (auto-repeat) or a press right as the results appear must not start the next match
          if ((k === 'Space' || k === 'Enter') && (e.repeat || performance.now() - resAt < 600)) { e.preventDefault(); return; }
          if ((k === 'Space' || k === 'Enter') && !onOvButton()) { e.preventDefault(); const b = ov.querySelector('[data-primary]'); if (b) b.click(); }
          else if (k === 'KeyM') { const b = ov.querySelector('[data-a=menu]'); if (b) { e.preventDefault(); b.click(); } }
          else if (k.startsWith('Arrow') && !onOvButton()) e.preventDefault();
          return;
        }
        if (screen !== 'menu' || ovMode !== 'menu') return;
        const onCh = !!(document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('kk-ch'));
        if (k === 'Enter' || k === 'Space') { if (!onOvButton() || onCh) { e.preventDefault(); quickPlay(); } }
        else if (k === 'KeyT') { e.preventDefault(); startTraining(); }
        else if (k === 'KeyV') { e.preventDefault(); startDaily(); }
        else if (k === 'KeyO') { const r = ov.querySelector('#kkRoom'); if (r) { e.preventDefault(); r.focus({ preventScroll: true }); r.select(); } }
        else if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); pickChar(k === 'ArrowLeft' ? -1 : 1); }
        else if (k === 'ArrowUp' || k === 'ArrowDown' || k === 'PageUp' || k === 'PageDown') e.preventDefault();
      }
      const onBlur = () => { resetInput(); if (screen === 'match' && G && G.offline && !paused && !G.ended) togglePause(true); };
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
        if (b(0)) inp.jumpHeld = true;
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
        const inp = { l: keys.has('l'), r: keys.has('r'), u: keys.has('u'), d: keys.has('d'), heavyHeld: keys.has('heavy'), jumpHeld: keys.has('jump') || keys.has('u') };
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
          x: o.x || 0, y: o.y || -40, vx: 0, vy: 0, face: (o.x || 0) > 0 ? -1 : 1, ground: null, air: AIRN({ ch: CHARS[o.ch] ? o.ch : 'daniel' }), dash: 0, gc: 0, chase: 0, spotAir: false, wpn: null, gadget: null, lastW: null, wantPick: 0, upUsed: false, helpless: false,
          dmg: 0, stocks: o.stocks || 3, dead: false, out: false, gone: false, respawn: 0, inv: 90, stun: 0, freeze: 0, lag: 0, dodge: 0, dodgeKind: null, dodgeVul: 0, dcd: 0, dashCd: 0, cdFb: 0, cd: 0, drop: 0, ff: false, flash: 0,
          jsq: 0, jFull: false, hopT: 0, hopY: 0, coy: 0, chain: 0, recent: [], hx: 0, hy: 0, diK: 0, koConf: 0, techT: 0, techLock: 0,
          atk: null, code: 0, mvKey: null, mvT: 0, kos: 0, falls: 0, dmgDone: 0, lastHit: null, outAt: 0, seed: Math.random() * 100,
          tx: o.x || 0, ty: o.y || -40, age: 0, bot_t: 0, bot_inp: {},
          meter: 0, team: o.team | 0, buff: null, buffT: 0, shield: false, wallT: 0, wallDir: 0, combo: 0, comboT: 0, lastTarget: null, maxCombo: 0, maxKb: 0, dummy: o.dummy || null };
      }
      const myId = () => me.id;
      function fighterPhoto(f) {
        if (f.bot || !f.ph) return null;
        if (f.id === me.id) return myPhoto();
        return ctx.photoOf(f.uid);
      }
      const chr = (f) => (G && G.chars ? G.chars[f.ch] : null) || CHARS[f.ch];

      /* ---------- match setup ---------- */
      function makeMatch(cfg) {
        const st = STAGES[cfg.stage] || STAGES.zaal;
        const plats = st.plats.map((p) => Object.assign({ x0: p.x, dx: 0 }, p));
        const g = { cfg, st, plats, fighters: [], frame: 0, start: 180, limit: 60 * 60 * 4, ended: false, offline: !!cfg.offline, projs: [], rprojs: new Map(), result: null, outCount: 0, lastSend: 0, items: [], ritems: [], pending: new Set(), itemT: 60 * 7, itemN: 0, teams: !!cfg.teams, useItems: true, chaos: cfg.rules === 'chaos', gadRun: 0, training: !!cfg.training, clk: new Map(), seenIn: new Set(), mid: null, sudden: false };
        g.itemT = 1;
        // daily modifiers: lower gravity for everyone, or only gadgets dropping
        if (cfg.grav) g.chars = Object.fromEntries(CHAR_KEYS.map((k) => [k, Object.assign({}, CHARS[k], { grav: CHARS[k].grav * cfg.grav })]));
        if (cfg.drops) g.drops = cfg.drops;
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
      function quickPlay() { if (screen !== 'menu') return; saveOff(); startOffline(); }
      /* ---------- Knokopdracht van de dag + carrière (alles lokaal, geen netwerk) ---------- */
      const DAILY_MODS = { maan: 'Maanzwaartekracht', twee: 'Twee levens', bom: 'Bommenregen', kloon: 'Kloonleger', chaos: 'Chaos' };
      // the same challenge for every colleague on the same (Dutch) day
      function dailyCfg(date) {
        const r = P.rng('knok:' + date);
        const ch = P.pick(r, CHAR_KEYS), stage = P.pick(r, STAGE_KEYS), n = P.randInt(r, 2, 3), mod = P.pick(r, Object.keys(DAILY_MODS));
        const pool = P.shuffle(r, CHAR_KEYS.filter((k) => k !== ch)), bots = [];
        for (let i = 0; i < n; i++) bots.push({ ch: mod === 'kloon' ? pool[0] : pool[i], lv: P.randInt(r, 2, 3) });
        return { date, ch, stage, bots, stocks: mod === 'twee' ? 2 : 3, rules: mod === 'chaos' ? 'chaos' : 'klassiek', mod };
      }
      function dailyDesc(d) { return CHARS[d.ch].name + ' · ' + STAGES[d.stage].name + ' · ' + d.bots.length + ' bots · ' + DAILY_MODS[d.mod]; }
      function dagGet() { let s = null; try { s = JSON.parse(localStorage.getItem('pz:knok:dag') || 'null'); } catch {} return s && typeof s === 'object' ? s : { last: '', reeks: 0 }; }
      function dagStatus() { const s = dagGet(), t = P.today(); return { done: s.last === t, reeks: s.last === t || s.last === P.addDays(t, -1) ? s.reeks | 0 : 0 }; }
      // the first win of the day: +250 and the streak goes up (once per day)
      function dailyWin(d) {
        const t = P.today(), s = dagGet();
        if (d.date !== t || s.last === t) return 0;
        s.reeks = s.last === P.addDays(t, -1) ? (s.reeks | 0) + 1 : 1; s.last = t;
        localStorage.setItem('pz:knok:dag', JSON.stringify(s));
        return 250;
      }
      function startDaily(again) {
        if (screen !== 'menu' && !(again && G && G.daily)) return;
        const d = dailyCfg(P.today());
        const roster = [{ id: me.id, name: me.name, ch: d.ch, uid: me.uid, ph: !!myPhoto(), owner: me.id, team: 0 }];
        d.bots.forEach((b, i) => roster.push({ id: 'bot' + i, name: CHARS[b.ch].name + (d.mod === 'kloon' ? ' ' + (i + 1) : '') + ' (bot)', ch: b.ch, bot: 1, lv: b.lv, owner: me.id, team: 1 }));
        G = makeMatch({ stage: d.stage, stocks: d.stocks, roster, offline: true, rules: d.rules, grav: d.mod === 'maan' ? 0.7 : 0, drops: d.mod === 'bom' ? 'gad' : null });
        G.daily = d;
        beginMatch();
      }
      // career per fighter: matches, wins, KOs and damage (pz:knok:stats)
      function statsAll() { let s = null; try { s = JSON.parse(localStorage.getItem('pz:knok:stats') || 'null'); } catch {} return s && typeof s === 'object' ? s : {}; }
      function addStats(ch, won, kos, dmg) {
        if (!CHARS[ch]) return;
        const all = statsAll(), s = all[ch] || (all[ch] = { potjes: 0, winst: 0, kos: 0, schade: 0 });
        s.potjes++; if (won) s.winst++; s.kos += kos | 0; s.schade += dmg | 0;
        localStorage.setItem('pz:knok:stats', JSON.stringify(all));
      }
      const BADGES = [[150, 'Goud', 'goud'], [50, 'Zilver', 'zilver'], [10, 'Brons', 'brons']];
      function careerHtml(k) {
        const s = statsAll()[k], nm = CHARS[k].name;
        if (!s || !s.potjes) return '<p class="kk-car">Jouw ' + nm + ': nog geen potjes</p>';
        const b = BADGES.find(([n]) => s.kos >= n);
        return '<p class="kk-car">Jouw ' + nm + ': ' + s.potjes + ' potje' + (s.potjes > 1 ? 's' : '') + ' · ' + Math.round((100 * s.winst) / s.potjes) + '% winst · ' + s.kos + ' KO’s' +
          (b ? ' <span class="kk-bdg ' + b[2] + '" title="' + b[0] + '+ KO’s met ' + nm + '">' + b[1] + '</span>' : '') + '</p>';
      }
      function beginMatch() {
        screen = 'match'; paused = false; resetInput(); fx.length = 0;
        slowT = 0; flashA = 0; punch = 0; cine = null; endCine = null; combo = null; lastKo = null; tCombo = null; fd = null; tMsg = null;
        blurOv(); ov.innerHTML = ''; ov.hidden = true; ov.onclick = null; ovMode = null;
        cam.x = 0; cam.y = -150;
        if (room) room.setMeta(metaNow());
        // a strip with the basic keys in your first 3 matches
        if (!G.training) { const n = lsNum('pz:knok:hints'); G.hintStrip = n < 3 && !!set.hints; localStorage.setItem('pz:knok:hints', n + 1); }
        const r = root.getBoundingClientRect();
        if (r.top < 64 || r.bottom > innerHeight) root.scrollIntoView({ block: 'end' });
      }

      /* ---------- training room (Trainingsruimte) + Leerpad ---------- */
      const DUMMY_MODES = ['stil', 'lopen', 'springen', 'ontwijken', 'DI', 'vechten'];
      const DUMMY_NL = { stil: 'stil', lopen: 'lopen', springen: 'springen', ontwijken: 'ontwijken', DI: 'bijsturen', vechten: 'vechten' };
      let showBoxes = false, trainCh = null, fd = null, tCombo = null, tMsg = null;
      const fdCache = new Map();
      function startTraining() {
        if (screen !== 'menu' && !(G && G.training && screen === 'match')) return;
        const pool = CHAR_KEYS.filter((k) => k !== myChar);
        if (!CHARS[trainCh] || trainCh === myChar) trainCh = pool[Math.floor(Math.random() * pool.length)];
        const roster = [{ id: me.id, name: me.name, ch: myChar, uid: me.uid, ph: !!myPhoto(), owner: me.id, team: 0 },
          { id: 'pop', name: 'Oefenpop', ch: trainCh, bot: 1, lv: 1, owner: me.id, team: 1, dummy: 'stil' }];
        G = makeMatch({ stage: STAGES[offline.stage] ? offline.stage : 'zaal', stocks: 99, roster, offline: true, training: true, rules: 'klassiek' });
        G.limit = Infinity; G.start = 20;
        leer.walkL = leer.walkR = leer.jumps = leer.airJ = leer.rec = 0;
        beginMatch();
      }
      const popOf = (g) => g.fighters.find((f) => f.dummy) || null;
      function trainMsg(s) { tMsg = { s, t: 100 }; }
      // training-only keys: 1-6 dummy mode, R damage to 0, P dummy damage 0/50/100/150, G drop a weapon, F hitboxes + frame data
      function trainKey(code) {
        const g = G, pop = popOf(g), mine = g.fighters.find((f) => f.id === me.id);
        const n = /^(Digit|Numpad)[1-6]$/.test(code) ? +code.slice(-1) : 0;
        if (n) { if (pop) { pop.dummy = DUMMY_MODES[n - 1]; pop.ai = null; pop.bot_t = 0; trainMsg('Oefenpop: ' + DUMMY_NL[pop.dummy]); } return true; }
        if (code === 'KeyR') { for (const f of g.fighters) f.dmg = 0; tCombo = null; trainMsg('Schade op 0'); return true; }
        if (code === 'KeyP') { if (pop) { pop.dmg = pop.dmg < 50 ? 50 : pop.dmg < 100 ? 100 : pop.dmg < 150 ? 150 : 0; trainMsg('Oefenpop op ' + pop.dmg + '%'); } return true; }
        if (code === 'KeyG') { if (mine && !mine.dead) { spawnItem(g, 'wapen', mine.x); const it = g.items[g.items.length - 1]; it.y = mine.y - 240; trainMsg('Wapen!'); } return true; }
        if (code === 'KeyF') { showBoxes = !showBoxes; trainMsg(showBoxes ? 'Hitboxes en frame data aan' : 'Hitboxes uit'); return true; }
        return false;
      }
      // what the dummy does; null = let the normal brain handle it (recovering, tech, or 'vechten')
      function dummyInput(g, b) {
        const m = b.dummy, inp = { l: false, r: false, u: false, d: false };
        if (m === 'vechten') return null;
        if (m === 'DI' && b.freeze > 0 && b.diK && b.stun > 0) {
          // hold a random direction at right angles to the launch
          const at = b.lastHit ? b.lastHit.at : 0;
          if (b.diAt !== at) { b.diAt = at; b.diS = Math.random() < 0.5 ? 1 : -1; }
          const sp = Math.hypot(b.vx, b.vy) || 1, px = (b.vy / sp) * b.diS, py = (b.vx / sp) * b.diS;
          if (Math.abs(px) > 0.38) inp[px > 0 ? 'r' : 'l'] = true;
          if (Math.abs(py) > 0.38) inp[py > 0 ? 'u' : 'd'] = true;
          return inp;
        }
        if (b.stun > 0 || b.freeze > 0 || isOff(g, b, b.ground)) return null;
        if (m === 'lopen') {
          let d = b.walkD || 1;
          if (g.frame % 90 === 0) d = -d;
          if (b.ground && overEdge(g, b, d, 60)) d = -d;
          b.walkD = d; inp[d > 0 ? 'r' : 'l'] = true;
        } else if (m === 'springen') {
          inp.jumpHeld = true;
          if (b.ground && botAct(b) && g.frame - (b.jAt || -99) >= 60) { inp.jump = true; b.jAt = g.frame; }
        } else if (m === 'ontwijken') {
          for (const t of g.fighters) if (t !== b && !t.dead && !t.out && t.code === 3 && Math.abs(t.x - b.x) < 140 && Math.abs(t.y - b.y) < 140) { inp.dodge = true; break; }
        }
        return inp;
      }
      // Leerpad: 8 basic steps (detected automatically), then 5 optional advanced ones
      const LEER = ['Loop heen en weer', 'Spring 3× (ook in de lucht)', 'Licht slaan (' + keyLabel('KeyJ') + ')', 'Houd ' + keyLabel('KeyK') + ' vast: opladen', 'Ontwijk (' + keyLabel('KeyL') + ')',
        'Pak een wapen op (' + keyLabel('KeyH') + ')', 'Val van het podium en kom terug met ' + keyLabel('KeyK') + ' in de lucht', 'Sla de oefenpop van het podium'];
      const LEER_ADV = ['Kleine sprong: tik springen kort', keyLabel('KeyW') + ' + ' + keyLabel('KeyJ') + ': aanval omhoog', 'Trap naar achteren in de lucht', 'Bijsturen als je geraakt wordt (pop op 6)', 'Opvangen: ' + keyLabel('KeyL') + ' vlak voor de grond'];
      const LIGHT = { jab: 1, ftilt: 1, utilt: 1, dtilt: 1, nair: 1, fair: 1, uair: 1, dair: 1, bair: 1 };
      const leer = { bits: lsNum('pz:knok:leer'), walkL: 0, walkR: 0, jumps: 0, airJ: 0, rec: 0, flash: {}, doneT: 0 };
      const leerHas = (i) => !!(leer.bits & (1 << i));
      const leerBasic = () => (leer.bits & 255) === 255;
      function leerDone(i) {
        if (leerHas(i) || !G || !G.training) return;
        leer.bits |= 1 << i; leer.flash[i] = 40;
        localStorage.setItem('pz:knok:leer', String(leer.bits));
        SND.pick();
        if (i < 8 && leerBasic()) { localStorage.setItem('pz:knok:train', '1'); leer.doneT = 200; trainMsg('Leerpad klaar! Probeer nu de gevorderde stappen.'); }
      }
      function onJump(f, air, short) {
        if (!G || !G.training || f.id !== me.id) return;
        leer.jumps++; if (air) leer.airJ++;
        if (short) leerDone(8);
      }
      function leerStep(g) {
        for (const k in leer.flash) if (leer.flash[k] > 0) leer.flash[k]--;
        if (leer.doneT > 0) leer.doneT--;
        const f = g.fighters.find((x) => x.id === me.id);
        if (!f || f.dead) { leer.rec = 0; return; }
        if (f.ground && f.stun <= 0 && Math.abs(f.vx) > 2.5) { if (f.vx < 0) leer.walkL = 1; else leer.walkR = 1; }
        if (leer.walkL && leer.walkR) leerDone(0);
        if (leer.jumps >= 3 && leer.airJ >= 1) leerDone(1);
        if (f.atk && f.atk.cf >= 15) leerDone(3);
        if (f.dodge > 0 || f.dash > 0) leerDone(4);
        if (f.wpn || f.gadget) leerDone(5);
        if (f.atk && f.atk.k === 'recover' && isOff(g, f, f.ground)) leer.rec = 1;
        if (f.ground) { if (leer.rec) leerDone(6); leer.rec = 0; }
      }
      // frame data for the move you just started (training room)
      const MOVE_NL = { jab: 'Jab', ftilt: 'Zijwaarts licht', utilt: 'Omhoog licht', dtilt: 'Lage veeg', nair: 'Lucht neutraal', fair: 'Lucht vooruit', uair: 'Lucht omhoog', dair: 'Lucht omlaag', bair: 'Trap naar achteren',
        fsmash: 'Zijwaarts zwaar', usmash: 'Omhoog zwaar', dsmash: 'Omlaag zwaar', fheavy: 'Zwaar vooruit', uheavy: 'Zwaar omhoog', dheavy: 'Stamp (lucht)', recover: 'Herstel', stamp: 'Grondstamp', dash: 'Sprintstoot', beker: 'Koffiebeker', laptop: 'Laptopmep', duik: 'Duikvlucht', tegen: 'Tegenzet' };
      // frames after the hitstun that still count as a KO: matched to measured KOs against recovering bots
      // (sideways a few frames; straight up longer, because jumping does not help much against an upward launch)
      const koGrace = (m) => (Math.abs(m.an) >= 60 ? 20 : 6);
      function fdOf(f, key) {
        const g = G, m = f.wpn ? wmove(f.wpn, key) : MOVES[key];
        if (!m || !MOVE_NL[key]) return null;
        const pop = popOf(g), tch = pop ? pop.ch : 'daniel';
        const d = Math.round(m.d * chr(f).power);
        const o = { key, name: MOVE_NL[key] + (m.wpn ? ' (' + WEAPONS[m.wpn].name + ')' : ''), s: m.s, a: m.a, r: m.r, d, kb85: 0, ko: 0, adv: null, ch: !!m.ch, cd: m.cd || 0 };
        if (!(m.d > 0 && m.kb > 0)) return o;
        const h = { d, kb: m.kb, kg: m.kg, an: m.an, dir: 1, cm: 1, hs: m.hs || 0 };
        // the target stands in the middle of the solid platform the dummy is nearest to
        const p = nearestSolid(g, pop ? pop.x : 0);
        const T = { ch: tch, dmg: 85, x: p.x + p.w / 2, y: p.y, ground: p, stun: 0, freeze: 0, chain: 0 };
        o.kb85 = launchOf(T, h).kb;
        const ck = [key, m.wpn || '', f.ch, tch, stageKey(g.st)].join(':');
        if (!fdCache.has(ck)) {
          let ko = -1;
          for (let pct = 0; pct <= 300; pct += 2) { T.dmg = pct; const L = launchOf(T, h); if (simLaunch(g, T, L.vx, L.vy, L.stun, L.stun + koGrace(m)).ko) { ko = pct; break; } }
          fdCache.set(ck, ko);
        }
        o.ko = fdCache.get(ck);
        return o;
      }
      function trainMove(f, key) {
        if (LIGHT[key]) leerDone(2);
        if (key === 'utilt') leerDone(9);
        if (key === 'bair') leerDone(10);
        const o = fdOf(f, key);
        if (o) fd = o;
      }
      // a hit by you on the dummy: combo counter ('vast' = it could not act between the hits) and frame advantage
      function trainHit(f, t, h) {
        const g = G, chained = (t.chain || 0) > 0;
        if (tCombo && (chained || g.frame - tCombo.last < 45)) { tCombo.n++; tCombo.d += h.d; tCombo.vast = tCombo.vast && chained; tCombo.last = g.frame; }
        else tCombo = { n: 1, d: h.d, vast: true, last: g.frame };
        if (!h.pr && f.atk && fd && fd.key === f.atk.k) { const m = f.atk.m; fd.adv = t.stun - (m.s + m.a + m.r - f.atk.t); }
      }

      /* ---------- simulation ---------- */
      function platsUpdate(g) {
        for (const p of g.plats) if (p.mv) { const nx = p.x0 + Math.sin(g.frame * TAU / p.mv.per) * p.mv.ax; p.dx = nx - p.x; p.x = nx; }
      }
      function startMove(f, key) {
        const m = f.wpn ? wmove(f.wpn, key) : MOVES[key];
        f.atk = { k: key, m, t: 0, hit: new Set(), chg: 1, cf: 0, charging: !!m.ch, landed: false };
        if (G && G.training && f.id === me.id) trainMove(f, key);
        if (m.cd) f.cd = m.cd;
        if (key === 'recover') { f.upUsed = true; f.vy = Math.min(f.vy, -2); }
        if (key === 'recover' || m.ult) f.hopT = 0;
        if (key === 'duik' && f.ground) { f.vy = -11; f.ground = null; }
        if (f.ground && key !== 'dash') f.vx *= 0.3;
      }
      // a dodge/dash pressed during its cooldown: a grey puff and a soft click (local human only, rate-limited).
      // If the cooldown is nearly over the press stays buffered and fires as soon as it is ready.
      function cdNope(f, left) {
        if (left <= 6) return;
        consume('dodge');
        if (f.id !== me.id || f.cdFb > 0) return;
        f.cdFb = 20;
        for (let i = 0; i < 3; i++) fx.push({ k: 'dust', x: f.x + (Math.random() - 0.5) * 30, y: f.y - 8 - Math.random() * 10, vx: (Math.random() - 0.5) * 2, vy: -0.6, r: 5 + Math.random() * 4, life: 16, max: 16, col: '#9aa0b4' });
        SND.tick();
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
        // ground dash: its own short cooldown, so a dodge cooldown never eats it
        if (inp.dodge && gnd && dirX && f.wallT <= 0) {
          if (f.dashCd <= 0) {
            consume('dodge');
            if (f.id === me.id) SND.dodge();
            f.dash = 18; f.vx = dirX * 15 * sp; f.face = dirX; f.inv = Math.max(f.inv, 8); f.dashCd = 24; f.jsq = 0; puff(f.x - dirX * 20, f.y, 5);
            return;
          }
          cdNope(f, f.dashCd);
        } else if (inp.dodge && f.wallT <= 0) {
          // dodge: on the spot on the ground (punishable at the end), 8 directions in the air
          if (f.dcd <= 0 || f.chase > 0) {
            consume('dodge');
            const chase = f.dcd > 0;
            f.chase = 0; f.hopT = 0;
            if (f.id === me.id) SND.dodge();
            if (gnd) { f.dodge = chase ? 16 : 22; f.dodgeKind = 'spot'; f.dodgeVul = chase ? 4 : 6; f.vx = 0; f.dcd = 60; }
            else {
              f.dodge = chase ? 14 : 20; f.dodgeKind = 'air'; f.dodgeVul = 0;
              const dy = inp.u ? -1 : inp.d ? 1 : 0;
              const n = Math.hypot(dirX, dy) || 1;
              f.spotAir = !dirX && !dy;
              f.vx = f.spotAir ? f.vx * 0.3 : dirX / n * 11; f.vy = f.spotAir ? 0 : dy / n * 11;
              f.dcd = chase ? 75 : 163;
            }
            return;
          }
          cdNope(f, f.dcd);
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
          startMove(f, grounded ? (inp.d ? 'dtilt' : dirX ? 'ftilt' : inp.u ? 'utilt' : 'jab') : (inp.d ? 'dair' : dirX && dirX === -f.face ? 'bair' : dirX ? 'fair' : inp.u ? 'uair' : 'nair'));
          f.gc = 0;
          return;
        }
        if (inp.jump) {
          // ground jump: a 4-frame squat first (tap = short hop, hold = full jump, W/↑ + J in the squat = up-tilt)
          if (gnd) { consume('jump'); f.jsq = 4; f.jFull = true; return; }
          else if (f.coy > 0) { consume('jump'); f.coy = 0; f.vy = -c.jump * (sp > 1 ? 1.08 : 1); f.hopT = 4; f.hopY = f.y; f.ff = false; puff(f.x, f.y, 5); if (f.id === me.id) { SND.jump(); onJump(f, false, false); } }
          else if (f.wallT > 0) { consume('jump'); f.hopT = 0; f.vy = -c.jump * 0.98; f.vx = -f.wallDir * 9; f.face = -f.wallDir; f.wallT = 0; f.ff = false; puff(f.x + f.wallDir * 20, f.y - 50, 6); if (f.id === me.id) { SND.jump(); onJump(f, false, false); } }
          else if (f.air > 0) { consume('jump'); f.hopT = 0; f.air--; f.vy = -c.jump * 0.94; f.ff = false; if (dirX) { f.vx = dirX * c.air; f.face = dirX; } puff(f.x, f.y, 4); if (f.id === me.id) { SND.jump(); onJump(f, true, false); } }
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
          // fast fall: snaps straight to falling speed, with a small ring as feedback
          if (inp.d && f.vy > -1 && !f.ff) { f.ff = true; f.vy = Math.max(f.vy, c.fall * 1.3); fx.push({ k: 'ring', x: f.x, y: f.y - 60, life: 8, r: 8 }); }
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
        const face = m.back ? -f.face : f.face;
        const x = face > 0 ? f.x + bx : f.x - bx - bw;
        return { x, y: f.y + by, w: bw, h: bh };
      }
      function hurt(f) { return { x: f.x - HURT_W, y: f.y - HURT_H, w: HURT_W * 2, h: HURT_H }; }
      const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
      function canBeHit(t) { return !t.dead && !t.out && !t.gone && t.inv <= 0 && t.code !== 5; }
      /* ---------- shared launch maths (also used by bots, the training room and net prediction) ---------- */
      // hitstop: same for attacker and target, so frame advantage does not change
      const hitstop = (h) => Math.min(16, Math.round(4 + h.d * 0.45 * ((h.cm || 1) > 1 ? 1.2 : 1)));
      // the launch a hit h would give fighter t right now: { vx, vy, kb, stun, chain, dmg }; rotDeg turns the launch (DI)
      function launchOf(t, h, rotDeg) {
        const c = CHARS[t.ch] || CHARS.daniel;
        const dmg = Math.min(999, t.dmg + h.d);
        const kb = (h.kb + dmg * h.kg * KG_MUL) * (1 + ((h.cm || 1) - 1) * 0.6) / c.weight;
        const rad = h.an * Math.PI / 180;
        let vx = Math.cos(rad) * kb * (h.dir === -1 ? -1 : 1), vy = -Math.sin(rad) * kb;
        if (t.ground && vy > 0) vy = -vy * 0.4;
        if (rotDeg) { const sp = Math.hypot(vx, vy), a = Math.atan2(-vy, vx) + rotDeg * Math.PI / 180; vx = Math.cos(a) * sp; vy = -Math.sin(a) * sp; }
        const chain = t.stun > 0 || t.freeze > 0 ? (t.chain || 0) + 1 : 0;
        const stun = Math.min(60, Math.round((kb * 0.5 + 9 + (h.hs || 0)) * Math.max(0.55, 1 - 0.12 * chain)));
        return { vx, vy, kb, stun, chain, dmg };
      }
      // steps a passive launch (hitstun decay, gravity, fall cap after hitstun); a platform in the way means no KO
      function simLaunch(g, t, vx, vy, stun, maxF = 90) {
        const c = (g.chars && g.chars[t.ch]) || CHARS[t.ch] || CHARS.daniel, b = g.st.blast;
        let x = t.x, y = t.y, s = stun;
        for (let i = 1; i <= maxF; i++) {
          if (s > 0) { s--; vx -= Math.sign(vx) * Math.min(Math.abs(vx), 0.5); if (vy < 0) vy = Math.min(0, vy + 0.22); }
          else vx *= 0.985;
          vy += c.grav;
          if (s <= 0 && vy > c.fall) vy = Math.max(c.fall, vy - 1.2);
          const py = y;
          x += vx; y += vy;
          if (x < b.l || x > b.r || y > b.b || y < b.t) return { ko: true, side: x < b.l ? 'l' : x > b.r ? 'r' : y > b.b ? 'b' : 't', frames: i };
          for (const p of g.plats) {
            if (vy >= 0 && py <= p.y + 1 && y >= p.y && x >= p.x - 8 && x <= p.x + p.w + 8) return { ko: false, side: null, frames: i };
            if (!p.soft && x + HURT_W > p.x && x - HURT_W < p.x + p.w && y > p.y + 1 && y - 90 < p.y + p.h) return { ko: false, side: null, frames: i };
          }
        }
        return { ko: false, side: null, frames: maxF };
      }
      // a sure KO: out of the blast zone before the hitstun ends (after that a jump or air dodge can still save you)
      function willKO(g, t, h, rotDeg) { const L = launchOf(t, h, rotDeg); return simLaunch(g, t, L.vx, L.vy, L.stun, L.stun).ko; }
      function tryHits(g, f, box, m, mult) {
        const atk = f.atk;
        for (const t of g.fighters) {
          if (f.atk !== atk) return; // got countered mid-swing
          if (t === f || atk.hit.has(t.id) || !canBeHit(t) || mates(f, t)) continue;
          if (!overlap(box, hurt(t))) continue;
          atk.hit.add(t.id);
          const dir = m.two ? (t.x >= f.x ? 1 : -1) : m.back ? -f.face : f.face;
          // stale moves: the same move landing again and again gets weaker (computed by the attacker)
          const st = Math.max(0.6, 1 - 0.08 * f.recent.filter((k) => k === atk.k).length);
          const h = { t: t.id, a: f.id, d: Math.round(m.d * chr(f).power * mult * (f.buff === 'kracht' ? 1.4 : 1) * st), kb: m.kb * st, kg: m.kg, an: m.an, dir, cm: mult, hs: m.hs || 0 };
          if (t.shield) { blocked(t); deliverHit(g, h, t); continue; }
          if (deliverHit(g, h, t) === false) continue; // countered: no spark, no score
          scored(f, t, h, m, atk.k, st);
          spark((box.x + box.w / 2 + t.x) / 2, Math.max(box.y, t.y - HURT_H) + Math.min(box.h, 60) / 2, h.d);
        }
      }
      function mates(a, b) { return !!(G && G.teams && a.team === b.team); }
      function scored(f, t, h, m, key, st) {
        f.dmgDone += h.d;
        if (!h.pr) f.freeze = Math.max(f.freeze, hitstop(h)); // a projectile hit does not freeze the thrower
        if (key && MOVES[key] && !MOVES[key].ult) { f.recent.push(key); if (f.recent.length > 6) f.recent.shift(); }
        if (!m || !m.ult) f.meter = Math.min(100, f.meter + h.d * 1.25);
        if (f.lastTarget === t.id && f.comboT > 0 && (t.stun > 0 || t.code === 4)) f.combo++; else f.combo = 1;
        if (f.combo > f.maxCombo) f.maxCombo = f.combo;
        f.lastTarget = t.id; f.comboT = 70;
        f.chase = 40;
        if (G && G.training && f.id === me.id && t.dummy) trainHit(f, t, h);
        else if (f.id === me.id && f.combo >= 2) combo = { n: f.combo, t: 80 };
        SND.hit(h.d, f.id === me.id || t.id === me.id);
        if (G && G.chaos) fx.push({ k: 'num', x: t.x + (Math.random() - 0.5) * 30, y: t.y - 130, s: '+' + h.d + '%', life: 42, col: st < 0.8 ? '#a9adbd' : h.d >= 18 ? '#ff7a2f' : '#fff' });
        if (h.d >= 15 && fxOn()) streak = 14;
        if (fxOn()) punch = Math.max(punch, Math.min(0.14, h.d / 120));
        if (m && m.ult && fxOn()) shake = Math.max(shake, 18);
      }
      function blocked(t) { spark(t.x, t.y - 60, 6); banner(t.x, t.y - 150, 'Geblokt!', '#7fc2ff'); SND.block(); }
      // returns false when a local target took no damage (dodge, shield, counter); a remote target decides itself
      function deliverHit(g, h, t) {
        if (t.local) return applyHit(g, t, h);
        if (room) { send('hit', h, { to: t.owner }); predictHit(g, t, h); }
        return true;
      }
      function applyHit(g, t, h) {
        if (!canBeHit(t) || t.code === 5) return false;
        if (t.shield) { t.shield = false; if (t.buff === 'schild') { t.buff = null; t.buffT = 0; } t.inv = Math.max(t.inv, 30); { const at = G.fighters.find((x) => x.id === h.a); if (!at || !at.local) blocked(t); } return false; }
        if (t.atk && t.atk.k === 'tegen' && t.atk.t > MOVES.tegen.s && t.atk.t <= MOVES.tegen.s + MOVES.tegen.a) {
          // counter! Only strikes back at someone close by; projectiles and far attackers are just stopped
          const a = g.fighters.find((x) => x.id === h.a);
          t.inv = 24;
          if (!h.pr && a && Math.abs(a.x - t.x) < 200 && Math.abs(a.y - t.y) < 170) {
            t.atk = { k: 'ftilt', m: MOVES.ftilt, t: MOVES.ftilt.s + 1, hit: new Set([h.a]), chg: 1, cf: 0, charging: false };
            t.face = a.x >= t.x ? 1 : -1;
            const back = { t: h.a, a: t.id, d: Math.max(8, Math.round(h.d * 1.25)), kb: 8, kg: 0.24, an: 40, dir: t.face, cm: 1 };
            t.ctr = (t.ctr || 0) + 1; t.ctrKb = (t.ctrKb || 0) + launchOf(a, back).kb; if (willKO(g, a, back, 0)) t.ctrKo = (t.ctrKo || 0) + 1; // stats (tests)
            deliverHit(g, back, a); t.dmgDone += back.d;
            banner(t.x, t.y - 150, 'Tegenzet!', '#fff');
            sendFx({ k: 'txt', x: t.x, y: t.y - 150, s: 'Tegenzet!' });
          } else {
            spark(t.x + (a ? Math.sign(a.x - t.x) * 30 : 0), t.y - 70, 6); SND.block();
            banner(t.x, t.y - 150, 'Afgeweerd!', '#7fc2ff');
            sendFx({ k: 'txt', x: t.x, y: t.y - 150, s: 'Afgeweerd!' });
          }
          return false;
        }
        const L = launchOf(t, h);
        const by = g.fighters.find((x) => x.id === h.a);
        if (by && L.kb > by.maxKb) by.maxKb = L.kb; // results screen: 'Verste klap'
        t.dmg = L.dmg;
        t.meter = Math.min(100, t.meter + h.d * 0.8);
        t.combo = 0;
        t.vx = L.vx; t.vy = L.vy;
        if (t.vy < 0) t.ground = null;
        t.chain = L.chain; t.stun = L.stun;
        t.atk = null; t.dodge = 0; t.dodgeVul = 0; t.helpless = false; t.upUsed = false; t.ff = false;
        if (t.air <= 0) t.air = 1; // hit while out of jumps: one extra jump
        t.dash = 0; t.gc = 0; t.lag = 0; t.jsq = 0; t.hopT = 0; t.coy = 0; t.techT = 0; t.koConf = 0;
        t.lastHit = { by: h.a, at: g.frame };
        t.freeze = hitstop(h); t.diK = 1; // DI and the KO check happen when the hitstop ends
        t.flash = 8;
        if (L.kb > 18 && fxOn()) shake = Math.max(shake, Math.min(16, L.kb * 0.4));
        return true;
      }
      // DI: at the end of hitstop the held direction turns the launch by up to 12 degrees (only the sideways part counts)
      const DI_MAX = 12 * Math.PI / 180;
      function applyDI(f) {
        const n = Math.hypot(f.hx, f.hy), sp = Math.hypot(f.vx, f.vy);
        if (!n || sp < 0.5) return;
        const lx = f.vx / sp, ly = -f.vy / sp, cr = (lx * f.hy - ly * f.hx) / n;
        const da = cr * DI_MAX;
        if (Math.abs(da) < 0.001) return;
        const a = Math.atan2(ly, lx) + da;
        f.vx = Math.cos(a) * sp; f.vy = -Math.sin(a) * sp;
        if (Math.abs(da) > 4 * Math.PI / 180 && f.id === me.id) leerDone(11);
        if (Math.abs(da) > 4 * Math.PI / 180) for (let i = 0; i < 3; i++) fx.push({ k: 'ln', x: f.x + (Math.random() - 0.5) * 34, y: f.y - 60 + (Math.random() - 0.5) * 40, vx: Math.cos(a) * 13, vy: -Math.sin(a) * 13, life: 10, max: 10 });
      }
      // KO confirm: when the launch is going to KO, hold the frame a little longer with a big star (runs on the target's owner)
      function koCheck(g, f) {
        if (f.koConf || !(f.stun > 0) || !simLaunch(g, f, f.vx, f.vy, f.stun, f.stun).ko) return;
        f.koConf = 1; f.freeze = 8;
        const e = { k: 'koh', x: Math.round(f.x), y: Math.round(f.y - 60) };
        kohFx(e.x, e.y); sendFx(e);
        if (fxOn()) { punch = Math.max(punch, 0.3); if (g.offline) slowT = Math.max(slowT, 14); }
      }
      function kohFx(x, y) { fx.push({ k: 'koh', x, y, life: 24, max: 24, a: Math.random() * TAU }); SND.krak(); }
      function groundBelow(g, x, y, range) {
        for (const p of g.plats) if (x >= p.x - 8 && x <= p.x + p.w + 8 && p.y >= y - 1 && p.y - y <= range) return true;
        return false;
      }
      function solidSpan(g) { let l = 1e9, r = -1e9; for (const p of g.plats) if (!p.soft) { l = Math.min(l, p.x); r = Math.max(r, p.x + p.w); } return { l, r }; }
      function nearestSolid(g, x) { let best = null, bd = 1e9; for (const p of g.plats) { if (p.soft) continue; const d = x < p.x ? p.x - x : x > p.x + p.w ? x - p.x - p.w : 0; if (d < bd) { bd = d; best = p; } } return best; }
      function stepLocal(g, f, inp) {
        const c = chr(f);
        if (f.out || f.gone) return;
        if (f.dead) {
          if (--f.respawn <= 0) {
            if (f.stocks > 0) {
              const sx = g.st.spawn[Math.floor(Math.random() * 2)] * 0.6;
              Object.assign(f, { dead: false, x: sx, y: -430, vx: 0, vy: 0, dmg: g.sudden ? 300 : 0, inv: 120, stun: 0, freeze: 0, lag: 0, atk: null, helpless: false, upUsed: false, air: AIRN(f), dash: 0, gc: 0, wpn: null, gadget: null, ground: null, lastHit: null, dodge: 0, buff: null, buffT: 0, shield: false, wallT: 0, ff: false,
                jsq: 0, hopT: 0, coy: 0, chain: 0, recent: [], diK: 0, koConf: 0, techT: 0, techLock: 0, dcd: 0, dashCd: 0, dodgeVul: 0 });
            } else { f.out = true; }
          }
          f.code = 7;
          return;
        }
        // held direction, read for DI and tech rolls
        f.hx = (inp.r ? 1 : 0) - (inp.l ? 1 : 0); f.hy = (inp.u ? 1 : 0) - (inp.d ? 1 : 0);
        if (f.flash > 0) f.flash--;
        if (f.freeze > 0) { f.freeze--; if (!f.freeze && f.diK) { f.diK = 0; applyDI(f); koCheck(g, f); } return; }
        if (f.inv > 0) f.inv--;
        if (f.cd > 0) f.cd--;
        if (f.dcd > 0) f.dcd--;
        if (f.dashCd > 0) f.dashCd--;
        if (f.cdFb > 0) f.cdFb--;
        if (f.techT > 0) f.techT--;
        if (f.techLock > 0) f.techLock--;
        if (f.drop > 0) f.drop--;
        if (f.wallT > 0) f.wallT--;
        if (f.gc > 0) f.gc--;
        if (f.chase > 0) f.chase--;
        if (f.wantPick > 0) f.wantPick--;
        if (f.comboT > 0) f.comboT--;
        if (f.buffT > 0 && --f.buffT === 0) { if (f.buff === 'schild') f.shield = false; f.buff = null; }
        if (f.shield && !f.buff) f.shield = false;
        // short hop for keyboard taps: let go of jump within 4 frames after take-off and the jump is cut to short-hop height
        if (f.hopT > 0) {
          f.hopT--;
          if (!f.bot && !inp.jumpHeld && f.vy < 0 && !f.ground) {
            const v = c.jump * (f.buff === 'espresso' ? 1.08 : 1) * 0.62, left = v * v / (2 * c.grav) - v / 2 - Math.max(0, f.hopY - f.y);
            f.vy = Math.max(f.vy, -Math.sqrt(2 * c.grav * Math.max(0, left)));
            f.hopT = 0;
          }
        }
        // state machine
        if (f.stun > 0) {
          f.stun--;
          f.vx -= Math.sign(f.vx) * Math.min(Math.abs(f.vx), 0.5); if (f.vy < 0) f.vy = Math.min(0, f.vy + 0.22);
          // tech: press dodge just before you hit the floor or a wall (one try per 40 frames, so mashing does not work)
          if (inp.dodge) { consume('dodge'); if (!(f.techLock > 0)) { f.techT = 10; f.techLock = 40; } }
        } else if (f.lag > 0) {
          f.lag--; f.vx *= 0.8;
        } else if (f.dash > 0) {
          f.dash--;
          if (f.dash < 12 && (inp.jump || inp.light || inp.heavy || inp.throw)) { f.dash = 0; control(f, inp); }
          else { f.vx *= 0.94; if (!f.ground) f.dash = 0; }
        } else if (f.dodge > 0) {
          if (f.spotAir && !f.ground && (inp.light || inp.heavy) && f.dodge < 18) { f.dodge = 0; f.spotAir = false; f.gc = 8; control(f, inp); }
          else { f.dodge--; if (f.ground) f.vx *= 0.9; else { f.vx *= 0.93; f.vy *= 0.93; } if (!f.dodge) f.spotAir = false; }
        } else if (f.jsq > 0) {
          // jump squat: W/↑ + attack here is an up-tilt / up-smash instead of a jump
          if ((inp.light || inp.heavy) && inp.u && f.ground) { f.jsq = 0; control(f, Object.assign({}, inp, { jump: false })); }
          else {
            const dirX = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
            if (f.ground) f.vx += (dirX * c.spd * (f.buff === 'espresso' ? 1.35 : 1) - f.vx) * 0.3;
            if ((!f.bot || inp.hop) && !inp.jumpHeld) f.jFull = false;
            if (--f.jsq === 0) {
              f.vy = -c.jump * (f.buff === 'espresso' ? 1.08 : 1) * (f.jFull ? 1 : 0.62);
              f.ground = null; f.hopT = f.jFull ? 4 : 0; f.hopY = f.y;
              puff(f.x, f.y, f.jFull ? 6 : 4);
              if (f.id === me.id) { SND.jump(); onJump(f, false, !f.jFull); }
            }
          }
        } else if (f.atk) {
          stepAtk(g, f, inp);
        } else {
          control(f, inp);
        }
        if (f.coy > 0) f.coy--;
        physics(g, f);
        // code for rendering / network (9 = the hittable end of a spot dodge)
        if (f.dash > 0 && tick % 3 === 0) fx.push({ k: 'ghost', f: snapshot(f), life: 10 });
        f.code = f.stun > 0 ? 4 : f.dodge > 0 ? (f.dodge <= f.dodgeVul ? 9 : 5) : f.dash > 0 ? 1 : f.atk ? (f.atk.charging && f.atk.t >= f.atk.m.s - 1 ? 8 : 3) : f.helpless ? 6 : f.ground ? (Math.abs(f.vx) > 1 ? 1 : 0) : 2;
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
            if (!f.ground && a.t === m.s - 1 && !a.landed) {
              // plunge, but never into a pit or off the stage: then the stamp is called off and you keep your air actions
              a.airT = (a.airT || 0) + 1;
              if (a.airT > 40 || !groundBelow(g, f.x, f.y, 600)) { f.atk = null; f.helpless = false; return; }
              f.vy = 18; f.vx *= 0.5; a.t--; return;
            }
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
            if (a.t === m.s - 1 && !a.landed && !f.ground) {
              a.airT = (a.airT || 0) + 1;
              if (a.airT > 40 || !groundBelow(g, f.x, f.y, 600)) { f.atk = null; f.helpless = false; f.air = Math.max(f.air, 1); return; }
              if (f.vy > -2) f.vy = 26; f.vx *= 0.8; a.t--; return;
            }
            if (a.t === m.s + 1) { ultBoom(f.x, f.y, 430, chr(f).acc); }
            break;
          case 'u_chris':
            if (act) {
              // the sprint stops at the outer edge of the stage instead of running you off it
              // (also at a pit between two platforms: no ground ahead means stop)
              const sp = solidSpan(g), ahead = f.x + f.face * 76;
              if ((f.face > 0 && f.x + 30 > sp.r - 40) || (f.face < 0 && f.x - 30 < sp.l + 40) || !groundBelow(g, ahead, f.y, 420)) { a.t = m.s + m.a; f.vx = f.face * 3; }
              else { f.vx = f.face * 30; f.vy = Math.min(f.vy, 0.4); if (tick % 2 === 0) fx.push({ k: 'ghost', f: snapshot(f), life: 14 }); }
            }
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
            if (act && tick % 2 === 0 && fxOn()) shake = Math.max(shake, 5);
            break;
          case 'u_kyaro':
            if (a.t === 1) { f.vy = -22; f.ground = null; }
            if (a.t === m.s) {
              // aim at the nearest foe, but only at a spot above the stage (never into a pit or past the edge)
              const t = nearestFoe(g, f), sp = solidSpan(g);
              let tx = Math.max(sp.l + 60, Math.min(sp.r - 60, t ? t.x : f.x + f.face * 300)), ty = t ? t.y - 40 : f.y + 400;
              if (!groundBelow(g, tx, ty, 2000)) { const p = nearestSolid(g, tx); tx = Math.max(p.x + 60, Math.min(p.x + p.w - 60, tx)); ty = p.y - 40; }
              let dx = tx - f.x, dy = ty - f.y;
              if (dy < 120) dy = 120;
              const n = Math.hypot(dx, dy) || 1;
              a.ax = dx / n * 25; a.ay = dy / n * 25; f.face = dx >= 0 ? 1 : -1;
            }
            if (a.t > m.s && !a.landed) {
              // about to leave the ground below you: drop straight down instead
              if (groundBelow(g, f.x, f.y, 2000) && !groundBelow(g, f.x + a.ax, f.y + a.ay, 2000)) { a.ax = 0; a.ay = Math.max(a.ay, 20); }
              f.vx = a.ax; f.vy = a.ay;
              if (tick % 2 === 0) fx.push({ k: 'p', x: f.x, y: f.y - 50, vx: -a.ax * 0.2, vy: -a.ay * 0.2, life: 22, col: tick % 4 ? '#ff7a2f' : '#ffd23f', r: 12 });
            }
            if (a.t > m.s + m.a + m.r - 20 && !f.ground && !groundBelow(g, f.x, f.y, 2000)) { const p = nearestSolid(g, f.x); if (p) f.vx += Math.sign(p.x + p.w / 2 - f.x) * 1.2; }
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
              // only teleport to a spot with ground under it
              if (t && groundBelow(g, t.x - (t.face || 1) * 70, t.y, 900)) {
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
        if (a.t >= m.s + m.a + m.r) {
          f.atk = null;
          if (m.helpless && !f.ground) f.helpless = true;
          if (a.k === 'u_chris' || a.k === 'u_kyaro' || a.k === 'u_niru') { f.air = Math.max(f.air, AIRN(f)); f.upUsed = false; }
        }
      }
      // tech: caught yourself on the floor or a wall while flying in hitstun
      function techFx(f, x, y) { if (f.id === me.id) leerDone(12); f.techs = (f.techs || 0) + 1; f.techT = 0; f.inv = Math.max(f.inv, 14); puff(x, y, 6); fx.push({ k: 'ring', x, y: y - 30, life: 12, r: 18 }); banner(f.x, f.y - 150, 'Opgevangen!', '#9ff0c8'); sendFx({ k: 'txt', x: Math.round(f.x), y: Math.round(f.y - 150), s: 'Opgevangen!' }); if (f.id === me.id) SND.land(); }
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
            if (f.stun > 0 && f.vy > 8) {
              if (f.techT > 0) { f.y = p.y; f.vy = 0; f.ground = p; f.stun = 0; f.vx = f.hx * 9; techFx(f, f.x, p.y); continue; }
              f.y = p.y; f.vy = -f.vy * 0.45; f.vx *= 0.8; puff(f.x, f.y, 8); continue;
            }
            if (!wasG && f.vy > 10) { puff(f.x, f.y, 7); if (f.id === me.id) SND.land(); }
            f.y = p.y; f.vy = 0; f.ground = p;
            continue;
          }
          if (!p.soft && f.x + HURT_W > p.x && f.x - HURT_W < p.x + p.w && f.y > p.y + 1 && f.y - 90 < p.y + p.h) {
            if (py - 90 >= p.y + p.h - 2) { f.y = p.y + p.h + 90; if (f.vy < 0) f.vy = f.stun > 0 ? -f.vy * 0.4 : 0; }
            else {
              const side = px <= p.x + p.w / 2 ? 1 : -1;
              f.x = side > 0 ? p.x - HURT_W : p.x + p.w + HURT_W;
              if (f.stun > 0 && f.techT > 0) { f.stun = 0; f.vx = 0; f.vy = Math.min(f.vy, 0) * 0.2; techFx(f, f.x + side * HURT_W, f.y - 40); }
              f.vx = f.stun > 0 ? -f.vx * 0.5 : side > 0 ? Math.min(0, f.vx) : Math.max(0, f.vx);
              if (f.stun <= 0 && !f.ground) { f.wallT = 8; f.wallDir = side; f.air = AIRN(f); f.upUsed = false; }
            }
          }
        }
        if (f.ground) {
          if (!wasG) {
            f.air = AIRN(f); f.upUsed = false; f.helpless = false; f.ff = false; f.spotAir = false; f.wallT = 0;
            if (f.dcd > 75) f.dcd = 75;
            if (!f.atk && f.stun <= 0 && f.dodge <= 0) f.lag = Math.max(f.lag, 4);
            if (f.atk) {
              const k = f.atk.k;
              if (k === 'stamp' && !f.atk.landed) { f.atk.landed = true; f.atk.t = MOVES.stamp.s - 4; }
              else if (k === 'u_damien') { if (!f.atk.landed && f.atk.t >= MOVES.u_damien.s - 2) { f.atk.landed = true; f.atk.t = MOVES.u_damien.s - 1; } }
              else if (k === 'u_kyaro') { if (f.atk.t > MOVES.u_kyaro.s && !f.atk.landed) { f.atk.landed = true; f.atk.boom = true; } }
              else if (f.atk.m.ult || k === 'taunt') { /* keep going */ }
              else if (k === 'duik') { f.atk.landed = true; f.atk.t = Math.max(f.atk.t, MOVES.duik.s + MOVES.duik.a); }
              // aerial landing lag per move; landing after the hit frames is a short auto-cancel
              else if (f.atk.m.air) { f.lag = f.atk.t >= (f.atk.m.ac || f.atk.m.s + f.atk.m.a + 1) ? 4 : (f.atk.m.ll || 6); f.atk = null; }
              else if (k === 'recover') { f.atk = null; f.lag = 4; }
            }
          }
          if (f.stun > 0) f.vx *= 0.85;
        } else if (wasG && f.vy >= 0 && !(f.jsq > 0)) f.coy = 5; // walked off an edge: a few frames of coyote time
      }
      function ko(g, f) {
        // training room: lives never run out and you are back fast
        f.dead = true; f.respawn = g.training ? 40 : 110; if (!g.training) f.stocks--; f.falls++;
        const by = f.lastHit && g.frame - f.lastHit.at < 60 * 8 ? f.lastHit.by : null;
        if (g.training && f.dummy && by === me.id) leerDone(7);
        if (f.stocks <= 0) f.outAt = g.frame;
        const ev = { id: f.id, by, x: f.x, y: f.y, st: f.stocks };
        handleKo(g, ev);
        if (room) send('ko', ev);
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
        else if (f && !g.training) fx.push({ k: 'sub', s: f.name.replace(' (bot)', '') + ' viel eraf', life: 120 });
        if (fxOn()) flashA = 0.55;
        SND.ko();
        lastKo = { x: ev.x, y: ev.y };
        if (fxOn()) shake = Math.max(shake, 14);
      }
      function boomFx(x, y, r) {
        fx.push({ k: 'boom', x, y, r, life: 22 });
        for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, sp = 4 + Math.random() * 12; fx.push({ k: 'p', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, life: 22 + Math.random() * 14, col: i % 3 ? '#ff9a2e' : '#ffe45c', r: 6 + Math.random() * 6 }); }
        SND.boom();
        if (fxOn()) shake = Math.max(shake, 12);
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
          const h = { t: t.id, a: p.o, d: pm.d, kb: pm.kb, kg: pm.kg, an: pm.an, dir: t.x >= p.x ? 1 : -1, cm: 1, pr: 1 };
          if (t.shield) { blocked(t); deliverHit(g, h, t); continue; }
          if (deliverHit(g, h, t) === false) continue;
          if (o && o !== t) scored(o, t, h, pm, null, 1);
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
              const h = { t: t.id, a: p.o, d: Math.round(pm.d * (o && o.buff === 'kracht' ? 1.4 : 1)), kb: pm.kb, kg: pm.kg, an: pm.an, dir: p.vx >= 0 ? 1 : -1, cm: 1, pr: 1 };
              if (kind === 'prik') h.dir = t.x >= p.x ? 1 : -1;
              if (t.shield) { blocked(t); deliverHit(g, h, t); continue; }
              if (deliverHit(g, h, t) === false) continue;
              if (o) scored(o, t, h, pm, pm === MOVES.beker ? 'beker' : null, 1);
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
        if (fxOn()) { shake = Math.max(shake, 22); flashA = Math.max(flashA, 0.35); }
      }
      function startCine(f) {
        const u = ULTS[f.ch] || ['Ultimate', ''];
        cine = { id: f.id, name: f.name.replace(' (bot)', ''), ult: u[0], col: chr(f).body, acc: chr(f).head, t: 75, x: f.x, y: f.y };
        SND.ult();
        if (G && G.offline) slowT = Math.max(slowT, 26);
        if (fxOn()) punch = Math.max(punch, 0.25);
      }
      /* items (power-ups) — spawned and owned by the host, picked up by whoever touches them */
      const itemAuth = (g) => g.offline || isHost();
      function spawnItem(g, t, x) {
        if (!t && g.drops === 'gad') { const r = Math.random(); t = r < 0.6 ? 'bom' : r < 0.8 ? 'mijn' : 'prik'; } // daily 'Bommenregen'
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
          if (g.useItems && --g.itemT <= 0) {
            const gad = g.drops === 'gad', w0 = gad ? null : 'wapen';
            if (g.itemN === 0) { const sp = g.st.spawn; spawnItem(g, w0, sp[0] * 0.6); spawnItem(g, w0, sp[1] * 0.6); spawnItem(g, w0); g.itemT = 60 * (gad ? 2 : 6); }
            else { g.itemT = Math.round(60 * (gad ? 1.6 + Math.random() * 1.4 : 5 + Math.random() * 3)); if (g.items.length < (gad ? 7 : 5)) spawnItem(g); }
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
            if (itemAuth(g)) { g.items = g.items.filter((x) => x !== it); gotItem(g, { i: it.id, t: it.t, f: f.id }); if (room && !g.offline) send('got', { i: it.id, t: it.t, f: f.id }); }
            else { const h = matchHostOf(); g.pending.add(it.id); room && send('pick', { i: it.id, f: f.id }, { to: h && h.id }); }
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

      /* ---------- bots: the 'brein' ----------
         A utility AI with a human reaction time. A bot sees the others through a short history (seen), thinks every
         few frames and picks the move with the best expected value. It plays the same game as you: DI, tech, combos,
         short hops, back-air, edgeguards and a recovery that counts its air actions. All bot state lives on the
         fighter (b.ai), so another host can take a bot over. */
      const HIST = 40;
      let botHook = null, botProf = null; // test hooks: replace a bot's input, time the brain
      const rnd = Math.random, sgn = (v) => (v >= 0 ? 1 : -1);
      // what a bot can know about a fighter at one moment (also works for remote fighters: the attack comes from mvKey/mvT)
      function snapInto(o, g, f) {
        let k = null, m = null, t = 0;
        if (f.atk) { k = f.atk.k; m = f.atk.m; t = f.atk.t; }
        else if (!f.local && f.mvKey) { k = f.mvKey; m = (f.wpn ? wmove(f.wpn, k) : MOVES[k]) || null; t = f.mvT; }
        const c = f.code;
        o.f = g.frame; o.x = f.x; o.y = f.y; o.vx = f.vx; o.vy = f.vy; o.face = f.face; o.code = c; o.dmg = f.dmg; o.ch = f.ch;
        o.k = k; o.m = m; o.t = t; o.at = g.frame - t; o.chg = c === 8;
        o.dead = !!(f.dead || f.out || f.gone);
        o.ground = f.local ? !!f.ground : (c === 0 || c === 1 || c === 3 || c === 8 || c === 9) && Math.abs(f.vy) < 0.6;
        o.stun = f.local ? f.stun + f.freeze : c === 4 ? 8 : 0;
        o.lag = f.local ? f.lag : 0;
        o.dodge = f.local ? f.dodge : c === 5 ? 12 : c === 9 ? 4 : 0;
        o.vul = f.local ? f.dodgeVul : 6;
        return o;
      }
      // one ring of 40 snapshots per fighter, filled once per frame
      function perceive(g) {
        if (g.histF === g.frame) return;
        g.histF = g.frame;
        if (!g.hist) g.hist = new Map();
        for (const f of g.fighters) {
          let r = g.hist.get(f.id);
          if (!r) { r = { a: [], n: 0 }; g.hist.set(f.id, r); }
          const i = r.n % HIST;
          r.a[i] = snapInto(r.a[i] || {}, g, f);
          r.n++;
        }
      }
      function seen(g, f, delay) {
        const r = g.hist && g.hist.get(f.id);
        if (!r || !r.n) return snapInto({}, g, f);
        const d = Math.max(0, Math.min(delay | 0, r.n - 1, HIST - 1));
        return r.a[(r.n - 1 - d) % HIST];
      }
      /* stage geometry */
      const solidsOf = (g) => g.solids || (g.solids = g.plats.filter((p) => !p.soft));
      function overSolid(g, x) { for (const p of solidsOf(g)) if (x >= p.x - 8 && x <= p.x + p.w + 8) return p; return null; }
      function platBelow(g, x, y, range) { let best = null; for (const p of g.plats) if (x >= p.x - 4 && x <= p.x + p.w + 4 && p.y >= y - 2 && p.y - y < range && (!best || p.y < best.y)) best = p; return best; }
      // off the stage: below the floor, or over a pit (hovering over the moving platform counts as on the stage)
      function isOff(g, f, gnd) {
        if (gnd) return false;
        const s = overSolid(g, f.x);
        if (s) return f.y > s.y + 4;
        const p = platBelow(g, f.x, f.y, 420);
        return !p || !p.mv;
      }
      const edgeDist = (g, x) => { const s = overSolid(g, x); return s ? Math.min(x - s.x, s.x + s.w - x) : 0; };
      const movingPlat = (g) => g.plats.find((p) => p.mv) || null;
      const platX = (g, p, k) => p.mv ? p.x0 + Math.sin((g.frame + k) * TAU / p.mv.per) * p.mv.ax : p.x;
      const botAct = (b) => !b.atk && b.lag <= 0 && b.dodge <= 0 && !(b.jsq > 0) && b.stun <= 0 && b.freeze <= 0 && (b.dash <= 0 || b.dash < 12);
      function hitOf(b, key, m, dir) {
        let n = 0; for (const k of b.recent) if (k === key) n++;
        const st = Math.max(0.6, 1 - 0.08 * n);
        return { d: Math.round(m.d * chr(b).power * (b.buff === 'kracht' ? 1.4 : 1) * st), kb: m.kb * st, kg: m.kg, an: m.an, dir, cm: 1, hs: m.hs || 0 };
      }
      // a sure KO even when the target DIs as well as it can (both turns and none)
      function sureKO(g, t, h) {
        if (launchOf(t, h).kb < 15) return false;
        return willKO(g, t, h, 0) && willKO(g, t, h, 12) && willKO(g, t, h, -12);
      }
      /* DI and tech (defence) */
      const DIRS9 = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      // how close a launch flies to a blast line (bigger = safer; a KO is very negative)
      function diMargin(g, f, vx, vy, stun) {
        const c = chr(f), bl = g.st.blast;
        let x = f.x, y = f.y, s = stun, m = 1e9;
        for (let i = 1; i <= stun + 14; i++) {
          if (s > 0) { s--; vx -= Math.sign(vx) * Math.min(Math.abs(vx), 0.5); if (vy < 0) vy = Math.min(0, vy + 0.22); } else vx *= 0.985;
          vy += c.grav; if (s <= 0 && vy > c.fall) vy = Math.max(c.fall, vy - 1.2);
          const py = y; x += vx; y += vy;
          const d = Math.min(x - bl.l, bl.r - x, y - bl.t, bl.b - y);
          if (d < 0) return d - 2000 + i;
          if (d < m) m = d;
          if (vy >= 0) for (const p of g.plats) if (py <= p.y + 1 && y >= p.y && x >= p.x - 8 && x <= p.x + p.w + 8) return m + 300;
        }
        return m;
      }
      // the hold that turns this launch furthest away from the blast lines (same maths as applyDI)
      function bestDI(g, b) {
        const sp = Math.hypot(b.vx, b.vy);
        let best = null, bm = -1e9;
        for (const d of DIRS9) {
          let vx = b.vx, vy = b.vy;
          const n = Math.hypot(d[0], d[1]);
          if (n && sp > 0.5) { const lx = vx / sp, ly = -vy / sp, a = Math.atan2(ly, lx) + (lx * d[1] - ly * d[0]) / n * DI_MAX; vx = Math.cos(a) * sp; vy = -Math.sin(a) * sp; }
          const mg = diMargin(g, b, vx, vy, b.stun);
          if (mg > bm + 0.5) { bm = mg; best = d; }
        }
        return best && (best[0] || best[1]) ? best : null;
      }
      // will this flight hit a floor (fast) or a wall within 6 frames? Then a dodge press techs it
      function techSoon(g, f) {
        const c = chr(f);
        let x = f.x, y = f.y, vx = f.vx, vy = f.vy, s = f.stun;
        for (let i = 0; i < 6; i++) {
          if (s > 0) { s--; vx -= Math.sign(vx) * Math.min(Math.abs(vx), 0.5); if (vy < 0) vy = Math.min(0, vy + 0.22); }
          vy += c.grav;
          const py = y; x += vx; y += vy;
          for (const p of g.plats) {
            if (vy >= 0 && py <= p.y + 1 && y >= p.y && x >= p.x - 8 && x <= p.x + p.w + 8 && !(p.soft && f.drop > 0)) return s > 0 && vy > 8;
            if (!p.soft && x + HURT_W > p.x && x - HURT_W < p.x + p.w && y > p.y + 1 && y - 90 < p.y + p.h && py - 90 < p.y + p.h - 2) return s > 0;
          }
        }
        return false;
      }
      /* recovery: can this fall reach the stage? (kind 0 = do nothing, 1 = air jump, 2 = recover; delay in frames) */
      function reachSim(g, b, hp, kind, delay, toX) {
        const c = chr(b), bl = g.st.blast;
        let x = b.x, y = b.y, vx = b.vx, vy = b.vy, at = -1;
        for (let i = 0; i < 90; i++) {
          const dir = toX > x + 6 ? 1 : toX < x - 6 ? -1 : 0;
          if (i === delay) {
            if (kind === 1) { vy = -c.jump * 0.94; if (dir) vx = dir * c.air; }
            else if (kind === 2) { at = 0; vy = Math.min(vy, -2); }
          }
          if (at >= 0 && at < 16) {
            at++;
            if (at === MOVES.recover.s) { vy = -15.5; vx = (dir || sgn(toX - x)) * 3 + dir * 2; }
            if (dir) vx += dir * 0.25; if (Math.abs(vx) > c.air) vx *= 0.96;
          } else if (dir) { vx += dir * 0.6; if (Math.abs(vx) > c.air) vx = Math.sign(vx) * Math.max(c.air, Math.abs(vx) * 0.96); } else vx *= 0.985;
          vy += c.grav; if (vy > c.fall) vy = Math.max(c.fall, vy - 1.2);
          const px = x, py = y; x += vx; y += vy;
          if (y > bl.b - 20 || x < bl.l + 20 || x > bl.r - 20) return false;
          for (const p of g.plats) {
            const pxx = platX(g, p, i);
            if (vy >= 0 && py <= p.y + 1 && y >= p.y && x >= pxx - 8 && x <= pxx + p.w + 8) return true;
          }
          // touching the wall: the cling gives every air action back
          if (x + HURT_W > hp.x && x - HURT_W < hp.x + hp.w && y > hp.y + 1 && y - 90 < hp.y + hp.h) return !(py - 90 >= hp.y + hp.h - 2) && !(px >= hp.x && px <= hp.x + hp.w);
          if (vy > 0 && y > hp.y + hp.h + 260 && hp.y + hp.h < bl.b) return false;
        }
        return false;
      }
      function botRecover(g, b, P, ai, inp) {
        const hp = nearestSolid(g, b.x), bl = g.st.blast;
        const left = b.x < hp.x + hp.w / 2, edgeX = left ? hp.x : hp.x + hp.w, out = left ? -1 : 1;
        const deep = hp.y + hp.h > bl.b; // dak: the wall goes on below the blast line
        if (ai.mixAt !== ai.offAt) { ai.mixAt = ai.offAt; ai.mix = rnd() < P.recMix ? ['high', 'wall', 'late'][Math.floor(rnd() * 3)] : 'std'; }
        const mix = ai.mix;
        // where to: round the block when below it, hug the wall when beside it, otherwise land inside the edge
        let toX;
        if (!deep && b.y - 90 > hp.y + hp.h) toX = edgeX + out * 70;
        else if (b.y > hp.y + 2) toX = edgeX + out * 16;
        else toX = edgeX - out * 70;
        const hx = toX - b.x;
        if (Math.abs(hx) > 6) inp[hx > 0 ? 'r' : 'l'] = true;
        // on the wall: jump off (free), then jump back in
        if (b.wallT > 0) { inp.l = inp.r = false; inp.jump = true; inp[out > 0 ? 'l' : 'r'] = true; ai.afterWall = 16; ai.st.wallJ++; return; }
        if (ai.afterWall > 0) {
          ai.afterWall--; inp.l = inp.r = false; inp[out > 0 ? 'l' : 'r'] = true;
          if (ai.afterWall < 9 && b.vy > -4 && b.air > (b.upUsed ? 0 : 1) && !reachSim(g, b, hp, 0, 0, edgeX - out * 60)) { inp.jump = true; ai.afterWall = 0; }
          return;
        }
        const danger = b.y > bl.b - 230, spare = b.air - (b.upUsed ? 0 : 1); // spare: air jumps we can spend and still keep the recover
        // under the block: drift out first; jump only where it cannot bonk (it buys time), never recover here
        if (!deep && b.x > hp.x - HURT_W && b.x < hp.x + hp.w + HURT_W && b.y - 90 > hp.y + hp.h - 2) {
          if (b.vy > 1 && (spare > 0 || (danger && b.air > 0)) && (b.y - 150 - 90 > hp.y + hp.h || danger)) { inp.jump = true; ai.st.recJump++; }
          return;
        }
        if (b.vy < (mix === 'late' ? 4 : 1) && !danger) return; // still going up: wait
        if (mix === 'high' && b.air > (b.upUsed ? 0 : 1) && b.y > hp.y - 200 && b.y < hp.y + 40) { inp.jump = true; ai.st.recJump++; return; }
        if (reachSim(g, b, hp, 0, 0, toX)) return; // makes it without help
        // keep one air action for the recover: jump only while there is a spare one
        if (spare > 0) {
          if (mix === 'wall' && b.y < hp.y + 10 && !danger) return;
          if (mix === 'late' && !danger && reachSim(g, b, hp, 1, 5, toX)) return;
          inp.jump = true; ai.st.recJump++;
          return;
        }
        if (!b.upUsed && b.air > 0) {
          const now = reachSim(g, b, hp, 2, 0, toX);
          if (now && mix === 'late' && !danger && reachSim(g, b, hp, 2, 4, toX)) return; // wait for the last moment
          if (now || b.y > hp.y + 50 || danger) { inp.l = inp.r = false; inp.heavy = true; if (Math.abs(hx) > 6) inp[hx > 0 ? 'r' : 'l'] = true; ai.st.recUp++; }
          return;
        }
        // nothing left: an air dodge towards the stage, as a last resort
        if (b.dcd <= 0 && b.dodge <= 0 && !reachSim(g, b, hp, 0, 0, toX)) { inp.dodge = true; inp.u = true; inp.l = inp.r = false; inp[edgeX > b.x ? 'r' : 'l'] = true; ai.st.airDodge++; }
      }
      /* attacks: every move the bot can do right now, scored by expected value */
      const GROUND_MV = [['jab', 'light', 0], ['ftilt', 'light', 'side'], ['utilt', 'light', 'u'], ['dtilt', 'light', 'd'], ['side', 'heavy', 'side'], ['usmash', 'heavy', 0], ['dsmash', 'heavy', 'd']];
      const AIR_MV = [['nair', 'light', 0], ['fair', 'light', 'side'], ['bair', 'light', 'back'], ['uair', 'light', 'u'], ['dair', 'light', 'd'], ['dheavy', 'heavy', 'd']];
      const PLUNGE = { dair: 1, dheavy: 1, stamp: 1, duik: 1, u_damien: 1 };
      const STRONG = { fsmash: 1, usmash: 1, dsmash: 1, laptop: 1, stamp: 1, dheavy: 1 };
      function evalMove(g, b, P, ai, key, btn, dir, t, tp, gnd) {
        const c = chr(b);
        const face = gnd && dir === 'side' ? sgn(tp.x - b.x) : b.face;
        const mk = key === 'side' ? (b.wpn ? c.special : 'fsmash') : key;
        if (mk === 'tegen') return null; // the counter is only a reaction
        const m = b.wpn ? wmove(b.wpn, mk) : MOVES[mk];
        if (!m) return null;
        if (PLUNGE[mk] && !(groundBelow(g, b.x, b.y, 600) && edgeDist(g, b.x) >= 70)) return null; // never plunge without ground under you
        if (ai.run >= 5 && ai.last === mk) return null;
        // moves that travel far: only where they end above the stage
        if (mk === 'dash' && overEdge(g, b, face, 270)) return null;
        if (mk === 'duik') { const sol = overSolid(g, b.x), drop = (sol ? sol.y : b.y + 240) - b.y + (gnd ? 60 : 0), lx = b.x + face * (Math.max(0, drop) + 50); if (!groundBelow(g, lx, b.y, 600) || edgeDist(g, lx) < 40) return null; }
        // where is the target when the move comes out?
        const s = m.s + 1, L = s + P.track * P.predict;
        const tx = tp.x + tp.vx * L * (tp.ground ? 0.6 : 1), ty = tp.ground ? tp.y : tp.y + Math.max(-200, Math.min(200, tp.vy * L * 0.6));
        const me = { x: b.x + (gnd ? 0 : b.vx * s), y: b.y + (gnd ? 0 : Math.max(-160, Math.min(160, b.vy * s + 0.3 * s * s))), face, ch: b.ch };
        const dx = (tx - b.x) * face, dy = ty - b.y;
        let hit = false;
        if (mk === 'beker') hit = dx > 110 && dx < 430 && dy > -90 && dy < 160;
        else if (b.wpn === 'niet' && (mk === 'jab' || mk === 'ftilt' || mk === 'fair' || mk === 'nair')) hit = (mk === 'nair' || dx > 0) && Math.abs(tx - b.x) < 560 && dy > -40 && dy < 70;
        else if (mk === 'dash') hit = dx > 0 && dx < 230 && Math.abs(dy) < 60;
        else if (mk === 'duik') hit = dx > 40 && dx < 260 && dy > -60 && dy < 80;
        else if (m.b) {
          const tb = hurt({ x: tx, y: ty }), sl = P.track > 6 ? 6 : -4;
          tb.x -= sl; tb.w += sl * 2;
          hit = overlap(moveBox(me, m), tb);
          if (!hit && m.a > 3) { const me2 = Object.assign({}, me, { x: me.x + (gnd ? 0 : b.vx * m.a * 0.5) }), tb2 = hurt({ x: tx + tp.vx * m.a * 0.5, y: ty }); hit = overlap(moveBox(me2, m), tb2); }
        }
        if (!hit) return null;
        // a dodging target can only be hit in the last frames of its dodge
        if (tp.code === 5) { const left = tp.dodge - (g.frame - tp.f); if (s + m.a < left - tp.vul || s > left + 3) return null; }
        const hdir = m.two ? sgn(tx - b.x) : m.back ? -face : face;
        const h = hitOf(b, mk, m, hdir);
        const tt = { ch: t.ch, dmg: tp.dmg, x: tx, y: ty, ground: tp.ground ? 1 : null, stun: tp.stun, freeze: 0, chain: t.chain || 0 };
        let val = h.d, ko = false;
        if (m.kb && rnd() < P.ko) { ko = sureKO(g, tt, h); val += ko ? 70 : launchOf(tt, h).kb * 0.2; }
        else val += (m.kb + tp.dmg * m.kg) * 0.12;
        if (b.lv >= 2 && m.hs >= 9 && !ko && tp.dmg < 100) val += 7 * P.combo; // a combo starter: worth more than its damage
        // KO moves only with a sure KO, otherwise now and then (a beginner throws them out more often)
        if (STRONG[mk] && !ko && rnd() > (b.lv === 1 ? 0.45 : 0.15)) return null;
        const stuck = tp.stun > 0 || tp.code === 9 || tp.lag > s || (tp.m && tp.t > tp.m.s + tp.m.a && tp.m.s + tp.m.a + tp.m.r - tp.t > s);
        const pHit = stuck ? 0.95 : Math.exp(-s / 11);
        let u = pHit * val - (1 - pHit) * (s + m.r) * 0.22;
        let rep = 0; for (const k of ai.recent) if (k === mk) rep++;
        u = u > 0 ? u * Math.pow(0.85, rep) : u - rep;
        u += (rnd() - 0.5) * P.noise * 8;
        return { key: mk, btn, dir, face, u, m, ko };
      }
      function bestMove(g, b, P, ai, t, tp, gnd, maxS, minS, only) {
        let best = null;
        for (const [key, btn, dir] of gnd ? GROUND_MV : AIR_MV) {
          if (only && !only[key]) continue;
          const e = evalMove(g, b, P, ai, key, btn, dir, t, tp, gnd);
          if (!e || (maxS != null && e.m.s + 1 > maxS) || (minS != null && e.m.s + e.m.a < minS)) continue;
          if (!best || e.u > best.u) best = e;
        }
        return best;
      }
      function press(inp, b, e, ai) {
        inp[e.btn] = true;
        if (e.dir === 'u') inp.u = true;
        else if (e.dir === 'd') inp.d = true;
        else if (e.dir === 'side') inp[e.face > 0 ? 'r' : 'l'] = true;
        else if (e.dir === 'back') inp[b.face > 0 ? 'l' : 'r'] = true;
        if (ai) track(ai, e.key);
      }
      function track(ai, key) { ai.recent.push(key); if (ai.recent.length > 6) ai.recent.shift(); ai.run = ai.last === key ? ai.run + 1 : 1; ai.last = key; }
      // a reaction (dodge, counter, trade, back off): counted, with the frames since the attack started
      function reacted(ai, g, sf) { ai.st.reacts++; ai.st.minLat = Math.min(ai.st.minLat, g.frame - sf.at); }
      // read the attacks around you (only through seen(f, react)): back off, counter, trade or dodge
      function threat(g, b, P, ai, inp, act, foes, gnd) {
        const hb = hurt(b); hb.x -= 14; hb.w += 28; hb.y -= 10; hb.h += 20;
        for (const f of foes) {
          const sf = seen(g, f, P.react);
          if (sf.dead || !sf.m || !sf.m.b || sf.m.ult || sf.t > sf.m.s + sf.m.a || Math.abs(sf.x - b.x) > 340) continue;
          const m = sf.m, box = moveBox({ x: sf.x, y: sf.y, face: sf.face, ch: sf.ch }, m);
          const big = sf.k === 'dash' || sf.k === 'duik' ? { x: box.x - 140, y: box.y, w: box.w + 280, h: box.h } : box;
          if (!overlap(big, hb)) continue;
          // one roll per attack instance (a charge keeps the same instance while its frame counter stands still)
          const th = ai.th || (ai.th = {}), pi = th[f.id];
          if (pi && pi.k === sf.k && g.frame - pi.seen < 16 && sf.t >= pi.t) { pi.t = sf.t; pi.seen = g.frame; }
          else { th[f.id] = { k: sf.k, t: sf.t, seen: g.frame, roll: rnd() < P.defend }; ai.st.threats++; }
          if (!th[f.id].roll || !act) return false;
          const left = sf.chg ? 99 : m.s - sf.t - P.react; // frames until it comes out (estimate)
          const away = sf.x > b.x ? 'l' : 'r', to = away === 'l' ? 'r' : 'l';
          // Niru with a weapon sometimes gambles on a counter against a charging smash
          if (sf.chg && b.ch === 'niru' && b.wpn && gnd && b.cd <= 0 && rnd() < P.counter * 0.3) { inp.heavy = true; inp[to] = true; reacted(ai, g, sf); ai.st.counter++; return true; }
          if (sf.chg) { // a charged smash: hit the charger before it lets go, or back off out of its reach
            const e = rnd() < P.punish * 0.5 ? bestMove(g, b, P, ai, f, seen(g, f, P.track), gnd, 7) : null;
            if (e) { press(inp, b, e, ai); ai.st.punish++; } else { inp[away] = true; ai.hold = { [away]: true }; }
            reacted(ai, g, sf); return true;
          }
          if (b.ch === 'niru' && b.wpn && gnd && b.cd <= 0 && left >= MOVES.tegen.s + 2 && left <= MOVES.tegen.s + MOVES.tegen.a - 2 && rnd() < P.counter) { inp.heavy = true; inp[to] = true; reacted(ai, g, sf); ai.st.counter++; return true; }
          if (left > 2 && rnd() < P.trade) { const e = bestMove(g, b, P, ai, f, seen(g, f, P.track), gnd, left - 1); if (e) { press(inp, b, e, ai); reacted(ai, g, sf); ai.st.trade++; return true; } }
          if (left > 16 - Math.min(10, m.a)) { ai.hold = {}; return true; } // too early: wait for it
          if (gnd && left >= 7 && box.y > b.y - 50 && rnd() < 0.5) { inp.jump = true; reacted(ai, g, sf); ai.st.dodge++; return true; } // a low swipe: hop over it
          if (b.dcd <= 0) { inp.dodge = true; if (!gnd) inp[away] = true; reacted(ai, g, sf); ai.st.dodge++; ai.wait = 2; return true; }
          return false;
        }
        return false;
      }
      // fair targeting: distance, plus a cost for every bot already on that fighter (at most 2 bots on a human)
      function pickTarget(g, b, P, ai, foes) {
        const on = (f) => { let n = 0; for (const o of g.fighters) if (o !== b && o.bot && o.local && o.ai && o.ai.tgt === f.id && !o.dead) n++; return n; };
        let cur = ai.tgtT > g.frame ? foes.find((f) => f.id === ai.tgt) : null;
        if (cur && !cur.bot && foes.length > 1 && on(cur) >= 2) cur = null;
        if (cur) return cur;
        let tgt = null, bs = 1e9;
        for (const f of foes) {
          const n = on(f);
          if (!f.bot && n >= 2 && foes.length > 1) continue;
          let s = Math.hypot(f.x - b.x, (f.y - b.y) * 1.4) + n * P.crowd;
          if (!f.bot) s -= P.humanBias;
          if (f.dmg > 100) s -= 60;
          if (f.id === ai.tgt) s -= 80;
          if (isOff(g, f, f.ground) && !P.edge) s += 200;
          if (s < bs) { bs = s; tgt = f; }
        }
        tgt = tgt || foes[0];
        ai.tgt = tgt.id; ai.tgtT = g.frame + 90 + Math.floor(rnd() * 90);
        return tgt;
      }
      // the ultimate only when it will hit (and never ends off the stage)
      function ultHits(g, b, t) {
        const dx = t.x - b.x, dy = t.y - b.y, adx = Math.abs(dx), face = sgn(dx);
        switch (b.ch) {
          case 'damien': return !!b.ground && adx < 400 && Math.abs(dy) < 90 && groundBelow(g, b.x, b.y, 600) && edgeDist(g, b.x) >= 70;
          case 'chris': {
            if (!b.ground || Math.abs(dy) > 80 || adx > 760) return false;
            const sp = solidSpan(g); let x = b.x;
            for (let i = 0; i < 26; i++) {
              if ((face > 0 && x + 30 > sp.r - 40) || (face < 0 && x - 30 < sp.l + 40) || !groundBelow(g, x + face * 76, b.y, 420)) return false;
              x += face * 30;
              if ((t.x - x) * face < 30) return edgeDist(g, x) > 40;
            }
            return false;
          }
          case 'roderick': return overlap(moveBox({ x: b.x, y: b.y, face, ch: b.ch }, MOVES.u_roderick), hurt(t));
          case 'kyaro': { const n = nearestFoe(g, b); return !!n && !isOff(g, n, n.ground) && edgeDist(g, n.x) > 60; }
          case 'niru': { const n = nearestFoe(g, b); return !!n && !isOff(g, n, n.ground) && groundBelow(g, n.x - (n.face || 1) * 70, n.y, 900); }
          case 'daniel': return !isOff(g, t, t.ground) && t.y > -300;
        }
        return false;
      }
      // is a weapon worth the walk? best move with it against best move without, at the target's damage
      function wpnGain(g, b, t, w) {
        const score = (wp) => {
          let best = -1e9;
          for (const [key] of GROUND_MV) {
            const mk = key === 'side' ? (wp ? chr(b).special : 'fsmash') : key;
            if (mk === 'tegen') { if (wp) best = Math.max(best, 6); continue; }
            const m = wp ? wmove(wp, mk) : MOVES[mk];
            const s = m.s + 1, p = Math.exp(-s / 11);
            const h = hitOf(b, mk, m, sgn(t.x - b.x));
            const v = p * (h.d + (launchOf(t, h).kb >= 15 && sureKO(g, t, h) ? 70 : 0)) - (1 - p) * (s + m.r) * 0.22;
            best = Math.max(best, v);
          }
          return best + (wp ? (WEAPONS[wp].reach - 1) * 12 + (WEAPONS[wp].ranged ? 6 : 0) + (SIG_NAMES[chr(b).special] ? 2 : 0) : 0);
        };
        return score(w) - score(null);
      }
      /* dak: cross the gap by hopping onto the moving platform and off again on the target's side */
      // a ground jump now (plus one air jump at the top when dj), steering at a spot on platform p (mp: offset from its middle)
      function hopSim(g, b, p, off, dj) {
        const c = chr(b), bl = g.st.blast;
        let x = b.x, y = b.y, vx = b.vx, vy = 0, sq = 4, air = b.air;
        for (let i = 1; i <= 110; i++) {
          const tx = p.mv ? platX(g, p, i) + p.w / 2 + off : off, dir = tx > x + 6 ? 1 : tx < x - 6 ? -1 : 0;
          if (sq > 0) { vx += (dir * c.spd - vx) * 0.3; x += vx; if (--sq === 0) vy = -c.jump; continue; }
          if (dj && air > 1 && vy > -1 && y > p.y - 30) { vy = -c.jump * 0.94; if (dir) vx = dir * c.air; dj = false; }
          if (dir) { vx += dir * 0.6; if (Math.abs(vx) > c.air) vx = Math.sign(vx) * Math.max(c.air, Math.abs(vx) * 0.96); }
          vx *= 0.985; vy += c.grav; if (vy > c.fall) vy = Math.max(c.fall, vy - 1.2);
          const py = y; x += vx; y += vy;
          if (y > bl.b - 20) return null;
          for (const q of g.plats) { const qx = platX(g, q, i); if (vy >= 0 && py <= q.y + 1 && y >= q.y && x >= qx - 4 && x <= qx + q.w + 4) return q === p && x >= qx + 14 && x <= qx + q.w - 14 ? q : null; }
          if (vy > 0 && y > p.y + 160) return null;
        }
        return null;
      }
      function dakCross(g, b, P, ai, inp, tp) {
        const mp = movingPlat(g);
        if (!mp) return false;
        const tSide = sgn(tp.x), roof = nearestSolid(g, tSide * 700);
        const go = (p, off) => { inp.jump = true; const tx = p.mv ? platX(g, p, 0) + p.w / 2 + off : off; inp[tx > b.x ? 'r' : 'l'] = true; ai.cross = { ph: 'up', t0: g.frame, p, off, dj: true }; ai.hold = {}; return true; };
        if (b.ground === mp) {
          const edge = tSide > 0 ? roof.x : roof.x + roof.w, mx = platX(g, mp, 0);
          if ((b.x - edge) * tSide > 10) { inp.down = true; inp[tSide > 0 ? 'r' : 'l'] = true; ai.cross = null; ai.st.cross++; return true; } // over the roof: drop
          for (const lx of [edge + tSide * 90, edge + tSide * 40]) if (hopSim(g, b, roof, lx, true) === roof) { ai.st.cross++; return go(roof, lx); }
          const want = mx + mp.w / 2 + tSide * (mp.w / 2 - 36);
          if (Math.abs(want - b.x) > 10) inp[want > b.x ? 'r' : 'l'] = true;
          ai.hold = { l: inp.l, r: inp.r }; ai.cross = { ph: 'ride', t0: g.frame };
          return true;
        }
        if (!b.ground || b.ground.soft) return false;
        const home = b.ground, me = sgn(b.x), edge = me > 0 ? home.x : home.x + home.w, standX = edge + me * 34;
        if (Math.abs(b.x - edge) < 150) for (const off of [0, -me * 60, me * 60]) if (hopSim(g, b, mp, off, true) === mp) return go(mp, off);
        if (Math.abs(b.x - standX) > 12) { inp[standX > b.x ? 'r' : 'l'] = true; ai.hold = { l: inp.l, r: inp.r }; return true; }
        ai.hold = {}; ai.wait = Math.min(ai.wait, 3);
        return true;
      }
      // climb towards a target high above: hop onto the platform in reach that is closest to it (one jump plus one air jump)
      function navUp(g, b, ai, inp, tp) {
        let best = null, bs = 1e9;
        for (const p of g.plats) {
          if (p.mv || p === b.ground || p.y >= b.y - 40 || p.y < b.y - 230 || p.y < tp.y - 20) continue;
          const gx = Math.max(p.x + 24, Math.min(p.x + p.w - 24, tp.x)), sc = Math.abs(gx - tp.x) + Math.abs(p.y - tp.y) * 0.6 + Math.abs(gx - b.x) * 0.3;
          if (sc < bs) { bs = sc; best = { p, gx }; }
        }
        if (!best) return false;
        const { p, gx } = best;
        if (Math.abs(gx - b.x) < 200 && hopSim(g, b, p, gx, true) === p) { inp.jump = true; inp[gx > b.x ? 'r' : 'l'] = gx !== b.x; ai.cross = { ph: 'up', t0: g.frame, p, off: gx, dj: true }; ai.hold = {}; return true; }
        inp[gx > b.x ? 'r' : 'l'] = true; ai.hold = { l: inp.l, r: inp.r };
        return true;
      }
      /* the main decision, every few frames */
      function think(g, b, P, ai, inp, act) {
        const c = chr(b), gnd = !!b.ground;
        const foes = [];
        for (const f of g.fighters) if (f !== b && !f.dead && !f.out && !f.gone && !mates(b, f)) foes.push(f);
        if (!foes.length) return;
        // chaos: the ultimate, when it will hit
        if (g.chaos && b.meter >= 100 && act) {
          const t = nearestFoe(g, b);
          if (t && ultHits(g, b, t)) { inp[t.x >= b.x ? 'r' : 'l'] = true; inp.ult = true; ai.st.ult++; return; }
        }
        const tgt = pickTarget(g, b, P, ai, foes);
        const tp = seen(g, tgt, P.track), tr = seen(g, tgt, P.react);
        const dx = tp.x - b.x, dy = tp.y - b.y, adx = Math.abs(dx), side = dx > 0 ? 'r' : 'l';
        if (threat(g, b, P, ai, inp, act, foes, gnd)) return;
        // a beginner freezes in front of a charging smash
        if (b.lv === 1 && foes.some((f) => { const s = seen(g, f, P.react); return s.chg && Math.abs(s.x - b.x) < 220 && Math.abs(s.y - b.y) < 120; })) { ai.wait = P.wait; ai.hold = {}; return; }
        // combo: follow up our own hit while the target is still in hitstun (our own hit needs no reaction time).
        // Level 2 and up; the up-tilt and the low sweep are the planned starters, other hits only now and then.
        const ts = tgt.local ? tgt.stun + tgt.freeze : 0;
        if (b.lv === 1 && ts > 0 && tgt.lastHit && tgt.lastHit.by === b.id && ai.l1Hit !== tgt.lastHit.at && (ai.l1Hit = tgt.lastHit.at, true)) { ai.wait = ts + 4; ai.hold = {}; ai.once = null; return; } // a beginner watches the hit land
        if (b.lv >= 2 && b.comboT > 0 && b.lastTarget === tgt.id && ts > 0 && tgt.lastHit && tgt.lastHit.by === b.id) {
          const hk = tgt.lastHit.at, lk = b.recent[b.recent.length - 1];
          if (ai.coKey !== hk) { ai.coKey = hk; ai.coRoll = rnd() < P.combo * (lk === 'utilt' || lk === 'dtilt' ? 1 : 0.6); }
          if (ai.coRoll) {
            const am = b.atk && b.atk.m, busy = am ? Math.max(0, am.s + am.a + (am.r || 0) - b.atk.t) : Math.max(0, b.lag || 0);
            if (!act && busy > 1) { ai.wait = busy - 1; ai.hold = gnd ? {} : { [side]: true }; return; } // think again the moment we can act
            const now = snapInto(ai.cs || (ai.cs = {}), g, tgt), ndy = now.y - b.y, ndx = Math.abs(now.x - b.x);
            if (gnd && ndy < -70 && ndx < 160 && now.vy < 2) { inp.jump = true; inp[side] = ndx > 30; ai.hold = { hop: ndy > -130, [side]: ndx > 30 }; ai.plan = { k: 'air', until: g.frame + 45 }; ai.st.comboTry++; return; }
            const e = bestMove(g, b, P, ai, tgt, now, gnd, ts - busy, null, gnd ? { jab: 1, ftilt: 1, utilt: 1, dtilt: 1, side: 1, usmash: 1, dsmash: 1 } : null);
            if (e) { press(inp, b, e, ai); ai.st.comboTry++; ai.wait = Math.min(ai.wait, 2); return; }
          }
        }
        if (ai.plan && ai.plan.k === 'air') {
          if (gnd || g.frame > ai.plan.until) ai.plan = null;
          else {
            if (act) { const e = bestMove(g, b, P, ai, tgt, tp, false, null, null, { uair: 1, nair: 1, fair: 1, bair: 1 }); if (e) { press(inp, b, e, ai); ai.plan = null; return; } }
            inp[side] = adx > 20; if (b.vy > -2 && dy < -60 && b.air > 1 && act) inp.jump = true;
            ai.hold = { l: inp.l, r: inp.r }; ai.wait = 1;
            return;
          }
        }
        // punish: the target is stuck in end lag, at the end of a spot dodge, or landing
        let lagLeft = 0, minS = null, pk = '';
        if (tr.m && !tr.m.ult && tr.t > tr.m.s + tr.m.a) { lagLeft = tr.m.s + tr.m.a + tr.m.r - tr.t - P.react; pk = tr.k + tr.at; }
        else if ((tr.code === 5 || tr.code === 9) && tr.dodge > 0 && tr.ground) { lagLeft = tr.dodge + 2 - P.react; minS = tr.dodge - tr.vul - P.react; pk = 'd' + (tr.f + tr.dodge); }
        else if (tr.lag > 0) { lagLeft = tr.lag - P.react; pk = 'l' + (tr.f + tr.lag); }
        if (lagLeft > 0) {
          if (ai.puKey !== pk) { ai.puKey = pk; ai.puRoll = rnd() < P.punish; }
          if (ai.puRoll && act) {
            const e = bestMove(g, b, P, ai, tgt, tp, gnd, lagLeft, minS);
            if (e) { press(inp, b, e, ai); ai.st.punish++; return; }
            if (gnd && lagLeft > 10 && adx > 70 && adx < 300 && Math.abs(dy) < 40 && b.dashCd <= 0) { inp.dodge = true; inp[side] = true; ai.wait = Math.min(ai.wait, 6); return; } // dash in, then the best move
          }
        }
        // weapons and gadgets lying around (same part of the stage only)
        const items = itemAuth(g) ? g.items : g.ritems, home = nearestSolid(g, b.x);
        if (gnd && rnd() < P.wpn) {
          let it = null, bd = 1e9;
          for (const x of items) {
            if (!x.ground || !DROPS[x.t] || g.pending.has(x.id) || (keyed(x) && !canTake(b, x)) || nearestSolid(g, x.x) !== home) continue;
            const d = Math.abs(x.x - b.x);
            if (d > (b.wpn ? 240 : 700) || Math.abs(x.y - b.y) > 170 || d >= bd) continue;
            if (x.t === 'wapen') { const kit = KITS[b.ch] || ['paraplu', 'bezem'], w = b.lastW === kit[0] ? kit[1] : kit[0]; if (wpnGain(g, b, tgt, w) <= 5) continue; }
            it = x; bd = d;
          }
          if (it && (adx > 200 || !b.wpn)) {
            if (Math.abs(it.x - b.x) < 24 && Math.abs(it.y - b.y) < 60) { inp.throw = true; ai.st.picks++; return; }
            inp[it.x > b.x ? 'r' : 'l'] = true;
            if (it.y < b.y - 60 && Math.abs(it.x - b.x) < 160) inp.jump = true;
            if (it.y > b.y + 60 && b.ground.soft) inp.down = true;
            ai.hold = { l: inp.l, r: inp.r }; return;
          }
        }
        // edgeguard: the target is off the stage on our side
        const tOff = isOff(g, tgt, tp.ground) && tp.code !== 7;
        // one roll per trip off the stage: guard the edge (P.edge) and maybe jump out after it (P.edgeOff)
        if (tOff && ai.egT !== tgt.id) { ai.egT = tgt.id; ai.egRoll = rnd() < P.edge; ai.egExc = rnd() < P.edgeOff; } else if (!tOff && ai.egT === tgt.id) ai.egT = null;
        if (tOff && gnd && !b.ground.mv && ai.egRoll) {
          const hp = nearestSolid(g, tp.x);
          if (hp === home) {
            const edgeX = tp.x < hp.x + hp.w / 2 ? hp.x : hp.x + hp.w, inward = edgeX === hp.x ? 1 : -1, standX = edgeX + inward * 50;
            const ex = edgeX - inward * 40, ey = hp.y - 60; // where it will come up
            if (act && Math.abs(tp.x - b.x) < 450) {
              const fc = sgn(ex - b.x);
              if (b.gadget) { inp[fc > 0 ? 'r' : 'l'] = true; inp.d = tp.y > b.y + 60; inp.throw = true; ai.st.edge++, ai.egK = g.frame; return; }
              const sk = b.wpn === 'niet' ? 'ftilt' : 'beker';
              if (!(ai.run >= 4 && ai.last === sk) && ((b.wpn === 'niet' && Math.abs(tp.y - b.y) < 60) || (b.ch === 'daniel' && b.wpn && tp.y < b.y + 40))) { inp[fc > 0 ? 'r' : 'l'] = true; inp[b.wpn === 'niet' ? 'light' : 'heavy'] = true; track(ai, sk); ai.st.edge++, ai.egK = g.frame; return; }
            }
            if (ai.egExc && b.air >= AIRN(b) && act && tp.stun <= 0 && tp.y < hp.y + 120 && Math.abs(tp.x - edgeX) < 220 && Math.abs(b.x - standX) < 60) {
              ai.egExc = false;
              inp.jump = true; inp[sgn(tp.x - b.x) > 0 ? 'r' : 'l'] = true; ai.exc = { t0: g.frame, until: g.frame + 45, home: hp, edgeX, inward }; ai.st.exc++; return;
            }
            if (Math.abs(b.x - standX) > 18) { inp[standX > b.x ? 'r' : 'l'] = true; ai.hold = { l: inp.l, r: inp.r }; }
            if (act && Math.abs(tp.y - hp.y) < 60) { const e = bestMove(g, b, P, ai, tgt, tp, true, null, null, { side: 1, ftilt: 1, dtilt: 1, dsmash: 1 }); if (e) { press(inp, b, e, ai); ai.st.edge++, ai.egK = g.frame; return; } }
            return;
          }
        }
        // attack: the best move that hits now
        if (act && (rnd() < P.aggr || tp.stun > 0 || lagLeft > 0)) {
          const e = bestMove(g, b, P, ai, tgt, tp, gnd);
          if (e && rnd() < P.aim) {
            press(inp, b, e, ai);
            if (e.m.ch && (tp.stun > 4 || lagLeft > 12) && rnd() < P.ko) { inp.heavyHeld = true; ai.chgUntil = g.frame + Math.max(0, Math.min(30, Math.max(tp.stun, lagLeft) - e.m.s - 4)); }
            return;
          }
          if (b.gadget && adx > 100 && adx < 450 && Math.abs(dy) < 160 && rnd() < 0.15 * P.aim) { inp[side] = true; if (dy < -100) inp.u = true; inp.throw = true; return; }
        }
        // dak: the target is on the other building (or we are riding the moving platform over to it)
        const farSide = !tOff && Math.abs(tp.x) > 260 && sgn(tp.x) !== sgn(b.x) && movingPlat(g);
        if (gnd && Math.abs(tp.x) > 260 && ((b.ground.mv && !tOff) || (farSide && (ai.crossOn || rnd() < P.platNav)))) {
          ai.crossOn = true;
          if (dakCross(g, b, P, ai, inp, tp)) return;
        } else if (!farSide) ai.crossOn = false;
        // the target stands high above: climb there over the platforms
        if (gnd && !b.ground.mv && dy < -110 && adx < 320 && tp.ground && navUp(g, b, ai, inp, tp)) return;
        // spacing: walk into range (or just outside the target's range: footsies)
        const reachOf = (f) => { const cc = chr(f), wr = f.wpn ? WEAPONS[f.wpn].reach : 1; return Math.max((MOVES.ftilt.b[0] + MOVES.ftilt.b[2] * wr) * cc.reach, (MOVES.fsmash.b[0] + MOVES.fsmash.b[2] * wr) * cc.reach * 0.8) + HURT_W; };
        const myReach = reachOf(b), theirReach = reachOf(tgt);
        let want = myReach - 10;
        if (rnd() < P.footsies && myReach > theirReach + 10 && tp.stun <= 0) want = theirReach + 14;
        if (b.wpn === 'niet' && adx > 160 && Math.abs(dy) < 50) want = Math.min(adx, 400);
        if (adx > want) {
          inp[side] = true;
          if (gnd && adx > 340 && b.dashCd <= 0 && rnd() < P.dash && !overEdge(g, b, sgn(dx), 160)) inp.dodge = true;
        } else if (adx < want - 40 && rnd() < 0.5) {
          inp[dx > 0 ? 'l' : 'r'] = true;
          if (gnd && edgeDist(g, b.x) < 90) inp.l = inp.r = false;
        } else if (b.face !== sgn(dx) && gnd) inp[side] = true;
        // up and down
        if (gnd && dy < -100 && adx < 200) inp.jump = true;
        else if (!gnd && dy < -60 && b.vy > -2 && b.air > 1 && adx < 160 && rnd() < 0.5) inp.jump = true;
        if (gnd && b.ground.soft && dy > 70) inp.down = true;
        if (!gnd && P.ff && dy > 80 && b.vy > -3 && !b.ff && overSolid(g, b.x) && groundBelow(g, b.x, b.y, 600)) inp.d = true; // fast fall onto the target
        // short hop into an aerial
        if (gnd && adx < 190 && adx > 70 && Math.abs(dy) < 40 && rnd() < P.aggr * 0.25 && edgeDist(g, b.x) > 80) { inp.jump = true; ai.hold.hop = b.lv >= 3; }
        // never walk off an edge (wait 50 px inside it), unless the target is right above
        if (gnd && !b.ground.soft) {
          const s = overSolid(g, b.x);
          if (s && ((inp.l && b.x - s.x < 50) || (inp.r && s.x + s.w - b.x < 50)) && !(dy < -60 && adx < 200)) { inp.l = inp.r = false; inp.dodge = false; }
        } else if (gnd && b.ground.mv && ((inp.l && b.x - b.ground.x < 30) || (inp.r && b.ground.x + b.ground.w - b.x < 30)) && !(dy < -60 && adx < 200)) inp.l = inp.r = false;
        // level 1 stops to think now and then
        if (P.wait && rnd() < 0.06) { ai.wait = P.wait + Math.floor(rnd() * P.wait); ai.hold = {}; inp.l = inp.r = inp.jump = inp.d = inp.dodge = false; return; }
        ai.hold = Object.assign({ l: inp.l, r: inp.r, d: inp.d && !gnd }, ai.hold.hop ? { hop: true } : {});
      }
      // a dash this way would end past the edge
      function overEdge(g, b, dir, dist) { return !groundBelow(g, b.x + dir * dist, b.y, 30); }
      // a short edgeguard trip off the stage: fair, bair or nair only, and back while one air action still does it
      function excursion(g, b, P, ai, inp) {
        const e = ai.exc, t = g.fighters.find((x) => x.id === ai.tgt);
        if ((b.ground && g.frame - e.t0 > 8) || g.frame > e.until || !t || t.dead || b.stun > 0) { ai.exc = null; return false; }
        if (b.ground) { const t0 = seen(g, t, P.track); inp[t0.x > b.x ? 'r' : 'l'] = true; return true; }
        const back = e.edgeX + e.inward * 60;
        if (!reachSim(g, b, e.home, 1, 0, back) || b.air < AIRN(b) - 1) { ai.exc = null; return false; } // the way back would need more: go home now
        const tp = seen(g, t, P.track);
        inp[tp.x > b.x ? 'r' : 'l'] = Math.abs(tp.x - b.x) > 20;
        if (botAct(b)) { const m = bestMove(g, b, P, ai, t, tp, false, null, null, { nair: 1, fair: 1, bair: 1 }); if (m && reachSim(g, b, e.home, 1, m.m.s + m.m.a + m.m.r, back)) { press(inp, b, m, ai); ai.st.edge++, ai.egK = g.frame; ai.exc.until = Math.min(e.until, g.frame + 18); } }
        return true;
      }
      function botInput(g, b) {
        if (b.bot_t > 0) { b.bot_t--; const k = b.bot_inp || {}; return { l: !!k.l, r: !!k.r, u: !!k.u, d: !!k.d, heavyHeld: !!k.heavyHeld }; } // frozen (tests, training room)
        if (botHook) { const r = botHook(g, b); if (r) return r; }
        if (b.dead) { if (b.ai) { b.ai.exc = b.ai.cross = b.ai.plan = b.ai.once = null; b.ai.wait = 0; b.ai.crossOn = false; } return {}; }
        if (b.dummy) { const r = dummyInput(g, b); if (r) return r; } // training room dummy
        const t0 = botProf ? performance.now() : 0;
        perceive(g);
        const P = BOT[b.lv] || BOT[2];
        const ai = b.ai || (b.ai = { wait: 0, hold: {}, once: null, recent: [], run: 0, last: null, tgt: null, tgtT: 0, offAt: null, mixAt: -1, mix: 'std', afterWall: 0, exc: null, cross: null, plan: null, chgUntil: 0,
          st: { di: 0, techTry: 0, threats: 0, reacts: 0, minLat: 1e9, dodge: 0, counter: 0, trade: 0, punish: 0, comboTry: 0, edge: 0, exc: 0, ult: 0, recJump: 0, recUp: 0, airDodge: 0, wallJ: 0, picks: 0, cross: 0 } });
        const inp = brain(g, b, P, ai);
        if (botProf) botProf.push(performance.now() - t0);
        return inp;
      }
      function brain(g, b, P, ai) {
        const inp = { l: false, r: false, u: false, d: false };
        const hitAt = b.lastHit ? b.lastHit.at : -1;
        // hit: hold the survival DI through the hitstop, then try to tech the landing
        if (b.freeze > 0 || b.stun > 0) {
          ai.once = null; ai.wait = 0; ai.cross = null; ai.exc = null; ai.plan = null; ai.afterWall = 0;
          if (b.freeze > 0 && b.diK && b.stun > 0) {
            if (ai.diAt !== hitAt) { ai.diAt = hitAt; ai.di = rnd() < P.di ? bestDI(g, b) : null; if (ai.di) ai.st.di++; }
            if (ai.di) { if (ai.di[0]) inp[ai.di[0] > 0 ? 'r' : 'l'] = true; if (ai.di[1]) inp[ai.di[1] > 0 ? 'u' : 'd'] = true; }
          } else if (b.stun > 0 && b.freeze <= 0 && ai.techAt !== hitAt && techSoon(g, b)) {
            ai.techAt = hitAt;
            if (rnd() < P.tech) { inp.dodge = true; ai.st.techTry++; const hp = nearestSolid(g, b.x); inp[hp.x + hp.w / 2 > b.x ? 'r' : 'l'] = true; }
          }
          return inp;
        }
        // keep charging a smash as long as planned
        if (b.atk && b.atk.charging) return { l: false, r: false, u: false, d: false, heavyHeld: g.frame < ai.chgUntil };
        if (ai.cross && ai.cross.ph === 'up') {
          const cr = ai.cross, p = cr.p, tx = p.mv ? platX(g, p, 0) + p.w / 2 + cr.off : cr.off;
          if ((b.ground && g.frame - cr.t0 > 6) || g.frame - cr.t0 > 110 || b.wallT > 0 || (!b.ground && b.vy > 0 && b.y > p.y + 12)) ai.cross = b.ground && b.ground.mv ? { ph: 'ride', t0: g.frame } : null;
          else {
            if (Math.abs(tx - b.x) > 6) inp[tx > b.x ? 'r' : 'l'] = true;
            if (!b.ground && cr.dj && b.vy > -1 && b.y > p.y - 30 && b.air > 1) { inp.jump = true; cr.dj = false; }
            return inp;
          }
        }
        if (ai.exc && excursion(g, b, P, ai, inp)) return inp;
        if (isOff(g, b, b.ground)) {
          if (ai.offAt == null) ai.offAt = g.frame;
          ai.once = null; ai.wait = 0; ai.plan = null;
          botRecover(g, b, P, ai, inp);
          return inp;
        }
        ai.offAt = null; ai.afterWall = 0;
        const act = botAct(b);
        // between thinks: hold the movement, fire a buffered one-shot once
        if (ai.wait > 0) {
          ai.wait--;
          if (ai.once && act) { const o = ai.once; ai.once = null; return o; }
          const h = ai.hold;
          return { l: !!h.l, r: !!h.r, u: false, d: !!h.d && !b.ground, hop: !!h.hop };
        }
        ai.wait = P.think + Math.floor(rnd() * P.jit);
        ai.hold = {}; ai.once = null;
        think(g, b, P, ai, inp, act);
        if (ai.hold.hop) inp.hop = true;
        if (!act && (inp.light || inp.heavy || inp.jump || inp.dodge || inp.throw || inp.ult || inp.down)) {
          ai.once = Object.assign({}, inp);
          return { l: inp.l, r: inp.r, u: false, d: inp.d && !b.ground && !inp.light && !inp.heavy };
        }
        return inp;
      }

      /* ---------- remote fighters (network) ---------- */
      function packFighter(f) {
        return [f.id, f.name, f.ch, f.ph ? 1 : 0, f.uid || '', Math.round(f.x), Math.round(f.y), Math.round(f.vx * 10), Math.round(f.vy * 10), f.face, f.code, f.mvKey ? MOVE_IX[f.mvKey] : -1, f.mvT, Math.round(f.dmg), f.stocks, f.inv > 0 ? 1 : 0, f.dead ? 1 : 0, f.out ? 1 : 0, f.flash, f.bot ? 1 : 0, Math.round(f.meter), f.team | 0, f.buff === 'espresso' ? 1 : f.buff === 'kracht' ? 2 : 0, f.shield ? 1 : 0, f.wpn ? WEAPON_KEYS.indexOf(f.wpn) : -1, f.gadget ? GADGET_KEYS.indexOf(f.gadget) : -1,
          Math.round(f.dmgDone), f.maxCombo | 0]; // 26 damage dealt, 27 longest combo (P4; read only when present)
      }
      // remote fighters: snapshot interpolation. Every 'st' carries the sender's frame; each remote fighter keeps its last
      // 8 snapshots and is drawn a little in the past, on a smooth curve through them (with their speeds). Old clients
      // send no frame: then the old 'chase the last position' smoothing is used.
      const NET_SMOOTH = true;
      const FMS = 1000 / 60;
      const net = { base: 40, smooth: NET_SMOOTH }; // render delay = base + jitter estimate (ms), clamped to 60-140; tests can change both
      function netClock(g, from, sf, now) {
        let c = g.clk.get(from);
        const d0 = now - sf * FMS;
        if (!c) { c = { off: d0, jit: 15 }; g.clk.set(from, c); return c; }
        if (Math.abs(d0 - c.off) > 2000) { c.off = d0; return c; } // the sender restarted or hung: start over
        c.jit += (Math.min(120, Math.abs(d0 - c.off)) - c.jit) * 0.08;
        c.off += (d0 - c.off) * (d0 < c.off ? 0.3 : 0.015); // follows the fastest packets, drifts up slowly
        return c;
      }
      function herm(p0, p1, m0, m1, u) {
        const dp = p1 - p0, lim = 3 * Math.abs(dp);
        if (m0 * dp > 0 && Math.abs(m0) > lim) m0 = Math.sign(m0) * lim; // no overshoot (landing on a floor)
        if (m1 * dp > 0 && Math.abs(m1) > lim) m1 = Math.sign(m1) * lim;
        const u2 = u * u, u3 = u2 * u;
        return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * p1 + (u3 - u2) * m1;
      }
      // where the snapshots put fighter f at render time R (ms, local clock)
      function netPos(g, f, R) {
        const s = f.nb.s, c = g.clk.get(f.nb.from);
        if (!c) return null;
        const rf = (R - c.off) / FMS;
        let i = s.length - 1;
        const L = s[i];
        if (rf >= L[1]) { const dt = Math.min(rf - L[1], 6); return [L[2] + L[4] * dt, L[3] + L[5] * dt]; } // at most 100 ms ahead, then hold
        while (i > 0 && s[i - 1][1] > rf) i--;
        if (i === 0) return [s[0][2], s[0][3]];
        const A = s[i - 1], B = s[i], h = B[1] - A[1], u = (rf - A[1]) / h;
        return [herm(A[2], B[2], A[4] * h, B[4] * h, u), herm(A[3], B[3], A[5] * h, B[5] * h, u)];
      }
      const netDelay = (g, f) => { const c = g.clk.get(f.nb.from); return Math.max(60, Math.min(140, net.base + (c ? c.jit : 20))); };
      function onState(g, d, from) {
        if (!d || !Array.isArray(d.fs)) return;
        const now = performance.now(), sf = net.smooth && typeof d.f === 'number' && isFinite(d.f) ? d.f : null;
        if (sf != null) netClock(g, from, sf, now);
        for (const a of d.fs) {
          if (!Array.isArray(a) || typeof a[0] !== 'string') continue;
          let f = g.fighters.find((x) => x.id === a[0]);
          if (f && f.local) {
            // a bot two computers think they run (the match host came back after a short drop-out): the match host keeps it
            if (f.bot && !isHost()) { const h = matchHostOf(); if (h && h.id === from) { f.local = false; f.ai = null; f.nb = null; } }
            if (f.local) continue;
          }
          if (f && f.left) continue; // left the match: a late packet does not bring it back
          if (!f) {
            if (g.fighters.length >= 12) continue;
            f = newFighter({ id: a[0], name: String(a[1]).slice(0, 24), ch: a[2], ph: a[3], uid: a[4] || null, owner: from, bot: a[19], x: a[5], y: a[6], stocks: a[14] });
            f.local = false;
            g.fighters.push(f);
          }
          f.owner = from; f.gone = false;
          const nx = +a[5] || 0, ny = +a[6] || 0, dead = !!a[16], code = a[10] | 0, dmg = a[13] | 0;
          f.tx = nx; f.ty = ny; f.vx = (+a[7] || 0) / 10; f.vy = (+a[8] || 0) / 10;
          // the hit we predicted has landed over there (flying now): back to the real position
          if ((f.pv || f.holdR > 0) && code === 4 && dmg > f.pvDmg) endPredict(f);
          const snap = dead || f.dead || Math.abs(nx - f.x) > 260 || Math.abs(ny - f.y) > 260;
          if (snap) { f.pv = null; f.holdR = 0; f.ex = f.ey = 0; }
          if (sf != null) {
            if (!f.nb || f.nb.from !== from || snap) f.nb = { from, s: [] };
            const q = f.nb.s, row = [now, sf, nx, ny, f.vx, f.vy];
            let i = q.length;
            while (i > 0 && q[i - 1][1] >= sf) i--;
            if (i === q.length || q[i][1] !== sf) { if (!(i === 0 && q.length >= 8)) q.splice(i, 0, row); }
            if (q.length > 8) q.shift();
            if (snap) { f.x = nx; f.y = ny; }
            else if (!f.pv && !(f.holdR > 0) && !f.blend && f.nbR) { const p = netPos(g, f, f.nbR); if (p) { f.ex = f.x - p[0]; f.ey = f.y - p[1]; } } // absorb the jump, then let it fade
          } else {
            f.nb = null;
            if (snap) { f.x = nx; f.y = ny; }
          }
          f.face = a[9] === -1 ? -1 : 1; f.code = f.pv || f.holdR > 0 ? 4 : code;
          const mk = MOVE_KEYS[a[11]] || null;
          f.mvKey = f.pv || f.holdR > 0 ? null : mk; f.mvT = a[12] | 0;
          f.dmg = dmg; f.stocks = a[14] | 0; f.inv = a[15] ? 1 : 0; f.dead = dead; f.out = !!a[17];
          if (a[18] > f.flash) f.flash = a[18];
          f.meter = +a[20] || 0; f.team = a[21] | 0; f.buff = a[22] === 1 ? 'espresso' : a[22] === 2 ? 'kracht' : null; f.shield = !!a[23];
          f.wpn = WEAPON_KEYS[a[24]] || null; f.gadget = GADGET_KEYS[a[25]] || null;
          f.dd26 = a.length > 26;
          if (a.length > 26) f.dmgDone = +a[26] || 0;
          if (a.length > 27) f.maxCombo = a[27] | 0;
          f.age = 0;
        }
        if (Array.isArray(d.pr)) g.rprojs.set(from, d.pr.slice(0, 30).map((p) => ({ x: +p[0] || 0, y: +p[1] || 0, vx: +p[2] || 0, vy: +p[3] || 0, big: !!p[4], kind: PKIND[p[5] | 0] || 'mug', stuck: !!p[6], w: WEAPON_KEYS[p[7]] || null })));
        if (Array.isArray(d.it)) { const h = matchHostOf(); if (h && h.id === from) g.ritems = d.it.slice(0, 6).filter((x) => Array.isArray(x) && DROPS[x[1]] && !g.pending.has(x[0])).map((x) => ({ id: String(x[0]), t: x[1], x: +x[2] || 0, y: +x[3] || 0, ground: !!x[4] })); }
      }
      // display-only hit prediction: a hit on someone else's fighter shows at once on your screen (freeze, white flash,
      // then the launch it will get without DI). Their computer still decides; after 14 frames, or when the real launch
      // comes in, the fighter slides back to where it really is.
      function predictHit(g, t, h) {
        if (t.dead || t.out || t.gone || t.inv > 0 || t.code === 5 || t.shield) return;
        const gnd = (t.code === 0 || t.code === 1 || t.code === 3 || t.code === 8 || t.code === 9) && Math.abs(t.vy) < 0.6;
        const L = launchOf({ ch: t.ch, dmg: t.dmg, ground: gnd, stun: 0, freeze: 0, chain: 0 }, h);
        t.pv = { vx: L.vx, vy: L.vy, n: 14 }; t.pvDmg = t.dmg; t.flash = 8; t.holdR = hitstop(h); t.ex = t.ey = 0;
        t.code = 4; t.mvKey = null; // shown as hit (and counts for your combo) until the real state comes in
      }
      function endPredict(f) {
        f.pv = null; f.holdR = 0;
        f.blend = f.nb ? 1 : 20; // ease back (lerp 0.25 a frame)
      }
      function stepRemote(f) {
        if (f.mvKey) f.mvT++;
        if (f.flash > 0) f.flash--;
        const g = G;
        if (f.holdR > 0) { f.holdR--; f.age++; return; } // frozen in the predicted hitstop
        if (f.pv) {
          const v = f.pv, c = chr(f);
          v.vx -= Math.sign(v.vx) * Math.min(Math.abs(v.vx), 0.5); if (v.vy < 0) v.vy = Math.min(0, v.vy + 0.22);
          v.vy += c.grav;
          const py = f.y;
          f.x += v.vx; f.y += v.vy;
          for (const p of g.plats) if (v.vy >= 0 && py <= p.y + 1 && f.y >= p.y && f.x >= p.x - 8 && f.x <= p.x + p.w + 8) { f.y = p.y; v.vy = 0; break; }
          f.tx = f.x; f.ty = f.y;
          if (--v.n <= 0) endPredict(f);
          f.age++;
          return;
        }
        if (f.nb && f.nb.s.length) {
          const R = performance.now() - netDelay(g, f), p = netPos(g, f, R);
          if (p) {
            f.nbR = R;
            if (f.blend) { f.ex = f.x - p[0]; f.ey = f.y - p[1]; f.blend = 0; f.dec = 0.75; } // after a prediction: slide back (lerp 0.25)
            const k = f.dec || 0.82;
            f.ex = (f.ex || 0) * k; f.ey = (f.ey || 0) * k;
            if (Math.abs(f.ex) < 0.05 && Math.abs(f.ey) < 0.05) { f.ex = f.ey = 0; f.dec = 0; }
            f.x = p[0] + f.ex; f.y = p[1] + f.ey;
            f.age++;
            return;
          }
        }
        if (f.age++ < 10) { f.tx += f.vx; f.ty += f.vy; }
        const k = f.blend > 0 ? 0.25 : 0.4;
        if (f.blend > 0) f.blend--;
        f.x += (f.tx - f.x) * k; f.y += (f.ty - f.y) * k;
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
      function sendFx(e) { if (room) send('fx', e); }

      /* ---------- networking ---------- */
      // room host: the first one in the room (settings, starting a match). Match host: runs the bots, the drops and the end
      // of a match; that is the room host, unless that one left the match (back to the room or out of it): then the next
      // player in the match takes over, bots and all.
      const isHost = () => { const h = G && !G.offline ? matchHostOf() : hostOf(); return !!h && h.id === me.id; };
      const isRoomHost = () => { const h = hostOf(); return !!h && h.id === me.id; };
      function hostOf() { const l = peers.filter((p) => p.n); l.sort((a, b) => (a.t || 0) - (b.t || 0) || (a.id < b.id ? -1 : 1)); return l[0] || null; }
      // a player we saw in this match (presence said match/results) and who is back in the room's lobby now
      const leftMatch = (g, p) => p.s === 'lobby' && g.seenIn.has(p.id);
      function matchHostOf() {
        const g = G;
        if (!g || g.offline) return hostOf();
        const l = peers.filter((p) => p.n && g.fighters.some((f) => f.id === p.id && !f.bot) && (p.self || !leftMatch(g, p)));
        l.sort((a, b) => (a.t || 0) - (b.t || 0) || (a.id < b.id ? -1 : 1));
        return l[0] || hostOf();
      }
      function metaNow() {
        const m = { n: me.name, c: myChar, u: me.uid || '', ph: myPhoto() ? 1 : 0, t: joinT, s: screen === 'match' ? 'match' : screen === 'results' ? 'results' : 'lobby' };
        m.r = screen === 'results' && rm.me ? 1 : 0; // always sent: setMeta merges, so an old 1 would stick
        if (isRoomHost()) m.cfg = hostCfg;
        return m;
      }
      // send with the match id, so messages of another match in the same room are ignored (old clients send none)
      function send(e, d, x) { if (room) room.send(e, G && G.mid && !G.offline ? Object.assign({ m: G.mid }, d) : d, x); }
      // the match host takes over the bots of someone who left (and the drops, the first time)
      function takeOver(g) {
        for (const f of g.fighters) {
          if (!f.bot || f.local) continue;
          const p = peers.find((q) => q.id === f.owner);
          if (p && !leftMatch(g, p)) continue;
          f.owner = me.id; f.local = true; f.gone = false; f.x = f.tx; f.y = f.ty;
          f.atk = null; f.stun = 0; f.freeze = 0; f.bot_t = 0; f.ai = null; f.lag = 0; f.dodge = 0; f.dash = 0; f.ground = null; f.nb = null; f.pv = null; f.holdR = 0;
          if (f.dead) f.respawn = 30;
        }
        if (!g.items.length && g.ritems.length) g.items = g.ritems.map((it) => ({ id: it.id, t: it.t, x: it.x, y: it.y - 2, vy: 0, ground: false, life: 60 * 12 }));
        g.ritems = [];
        if (g.itemN === 0 && g.frame > g.start) { g.itemN = 1; g.itemT = 60 * 3; }
      }
      // a human left the match (out of the room, or back to the lobby): never comes back in this match
      function markGone(g, f) {
        if (f.gone && f.left) return;
        f.gone = true;
        if (f.bot) return;
        f.left = true; f.leftAt = g.frame;
        const s = f.name + ' heeft het potje verlaten';
        if (!g.ended) {
          fx.push({ k: 'sub', s, life: 160 });
          if (isHost()) sendFx({ k: 'txt', x: Math.round(f.x), y: Math.round(f.y - 150), s, lv: 1 }); // old clients show a short banner
        }
      }
      function joinRoom(code) {
        leaveRoom();
        roomCode = code;
        joinT = Date.now();
        peers = [{ id: me.id, self: true, n: me.name, c: myChar, t: joinT }];
        lobbyKey = null;
        room = ctx.room({ topic: 'pauze-knok-' + code, id: me.id, meta: metaNow(), on: {
          peers(list) {
            peers = list;
            const h = hostOf();
            if (h && !h.self && h.cfg) hostCfg = Object.assign(hostCfg, h.cfg);
            const g = G;
            if (g && !g.offline) {
              for (const p of peers) if (p.s === 'match' || p.s === 'results') g.seenIn.add(p.id);
              if (isHost()) takeOver(g);
              for (const f of g.fighters) {
                if (f.local) continue;
                const p = peers.find((q) => q.id === f.owner);
                if (!p || leftMatch(g, p)) markGone(g, f);
                else if (f.left && p.s === 'match' && !g.ended) { f.left = false; f.gone = false; } // a short drop-out: welcome back
              }
              if (isRoomHost()) room.setMeta(metaNow());
            }
            if (screen === 'lobby') renderLobby();
            else if (screen === 'results') rmTick();
          },
          status(s) { roomStatus = s; if (screen === 'lobby') renderLobby(); },
          msg: onMsg,
        } });
        if (!room) { ctx.login(); return; }
        screen = 'lobby';
        renderLobby();
      }
      function leaveRoom() { if (room) { room.leave(); room = null; } peers = []; rm.me = false; rm.set.clear(); }
      function onMsg(e, d, from) {
        const g = G, net = !!g && !g.offline;
        if (net && d && d.m && g.mid && d.m !== g.mid && e !== 'start') return; // a message from another match in this room
        if (e === 'st') { if (net) onState(g, d, from); }
        else if (e === 'hit') {
          if (net && d) {
            const t = g.fighters.find((x) => x.id === d.t && x.local);
            // only real damage gives a spark and a sound: a dodge, shield or counter that got there first shows nothing
            if (t && typeof d.d === 'number' && applyHit(g, t, { t: d.t, a: d.a, d: Math.max(0, Math.min(40, d.d)), kb: +d.kb || 0, kg: +d.kg || 0, an: +d.an || 0, dir: d.dir === -1 ? -1 : 1, cm: Math.min(1.6, +d.cm || 1), hs: Math.max(0, Math.min(12, +d.hs || 0)), pr: d.pr ? 1 : 0 })) {
              spark(t.x, t.y - 60, d.d); SND.hit(d.d, t.id === me.id || d.a === me.id);
              if (g.chaos) fx.push({ k: 'num', x: t.x, y: t.y - 120, s: '+' + Math.round(d.d) + '%', life: 42, col: d.d >= 18 ? '#ff7a2f' : '#fff' });
            }
          }
        }
        else if (e === 'ko') { if (net && d) handleKo(g, d); }
        else if (e === 'fx') {
          if (g && d && d.k === 'txt' && !d.lv) banner(+d.x || 0, +d.y || 0, String(d.s).slice(0, 20), '#fff');
          if (g && d && d.k === 'ult') { const f = g.fighters.find((x) => x.id === d.id); if (f) startCine(f); }
          if (g && d && d.k === 'boom') boomFx(+d.x || 0, +d.y || 0, Math.min(200, +d.r || 100));
          if (g && d && d.k === 'koh') kohFx(+d.x || 0, +d.y || 0);
        }
        else if (e === 'pick') { if (net && isHost() && d) { const it = g.items.find((x) => x.id === d.i); if (it) { g.items = g.items.filter((x) => x !== it); const msg = { i: it.id, t: it.t, f: String(d.f) }; send('got', msg); gotItem(g, msg); } } }
        else if (e === 'got') { if (net && d && DROPS[d.t]) { g.pending.delete(d.i); gotItem(g, d); } }
        else if (e === 'sd') { if (net && d && Array.isArray(d.ids) && !g.ended) { const h = matchHostOf(); if (!h || h.id === from) startSudden(g, d.ids.map(String)); } }
        else if (e === 'start') { const h = hostOf(); if (h && h.id === from && d && Array.isArray(d.roster)) { if (d.roster.some((r) => r.owner === me.id) || screen === 'lobby') netStart(d); } }
        else if (e === 'end') { const h = matchHostOf(); if (net && (!h || h.id === from)) finishMatch(d); }
        else if (e === 'back') { if (screen === 'results' && room) toLobby(); }
        else if (e === 'rm') { rm.set.add(from); if (screen === 'results') rmTick(); else if (screen === 'lobby') renderLobby(); }
      }
      function hostStart() {
        // everyone in the lobby or on the results screen plays (and whoever asked for a rematch); old clients only from the lobby
        const players = peers.filter((p) => p.n && (p.self || p.s !== 'match' || rm.set.has(p.id))).slice(0, MAX_FIGHTERS);
        const roster = players.map((p) => ({ id: p.id, name: String(p.n).slice(0, 24), ch: CHARS[p.c] ? p.c : 'daniel', uid: p.u || null, ph: p.ph ? 1 : 0, owner: p.id }));
        const used = new Set(roster.map((r) => r.ch));
        for (let i = 0; i < hostCfg.bots && roster.length < MAX_FIGHTERS; i++) {
          const free = CHAR_KEYS.filter((k) => !used.has(k));
          const ch = (free.length ? free : CHAR_KEYS)[Math.floor(Math.random() * (free.length || CHAR_KEYS.length))];
          used.add(ch);
          roster.push({ id: me.id + ':bot' + i, name: CHARS[ch].name + ' (bot)', ch, bot: 1, lv: hostCfg.lv, owner: me.id });
        }
        if (roster.length < 2) return false;
        const teams = hostCfg.teams && roster.length >= 3 ? 1 : 0;
        roster.forEach((r, i) => { r.team = teams ? i % 2 : 0; });
        const stage = hostCfg.stage === 'random' ? STAGE_KEYS[Math.floor(Math.random() * STAGE_KEYS.length)] : hostCfg.stage;
        const d = { stage, stocks: hostCfg.stocks, roster, teams, rules: hostCfg.rules === 'chaos' ? 'chaos' : 'klassiek', mid: Math.random().toString(36).slice(2, 10) };
        room.send('start', d);
        netStart(d);
        return true;
      }
      function netStart(d) {
        G = makeMatch({ stage: STAGES[d.stage] ? d.stage : 'zaal', stocks: Math.max(1, Math.min(5, d.stocks | 0 || 3)), roster: d.roster.slice(0, MAX_FIGHTERS), offline: false, teams: !!d.teams, rules: d.rules === 'chaos' ? 'chaos' : 'klassiek' });
        G.mid = typeof d.mid === 'string' ? d.mid.slice(0, 16) : null;
        G.spectator = !G.fighters.some((f) => f.id === me.id);
        rm.me = false; rm.set.clear(); rm.t0 = 0;
        beginMatch();
      }
      // back to the room's lobby (mid-match from the pause menu, or from the results); the others see you leave the match
      function toLobby() {
        G = null; paused = false; screen = 'lobby'; rm.me = false; rm.set.clear(); rm.t0 = 0; lobbyKey = null;
        if (room) room.setMeta(metaNow());
        renderLobby();
      }
      /* ---------- rematch ('Revanche!') ---------- */
      const rm = { me: false, set: new Set(), t0: 0, at: 0, res: null };
      // who is here for a rematch (lobby or results) and who is ready; the room host counts as ready while on the results
      function rmState() {
        const here = peers.filter((p) => p.n && (p.self ? screen === 'results' || screen === 'lobby' : p.s === 'results' || p.s === 'lobby' || rm.set.has(p.id)));
        const hid = (hostOf() || {}).id;
        const ready = here.filter((p) => (p.self ? rm.me || (isRoomHost() && screen === 'results') : rm.set.has(p.id) || (p.r === 1 && p.s === 'results') || (p.id === hid && p.s === 'results')));
        return { n: ready.length, of: Math.max(here.length, ready.length) };
      }
      function rmTick() {
        if (screen !== 'results' || !room || !G || G.offline) return;
        const s = rmState(), now = performance.now();
        if (s.n >= 2) { if (!rm.t0) rm.t0 = now; } else rm.t0 = 0;
        const left = rm.t0 ? Math.max(0, Math.ceil((10000 - (now - rm.t0)) / 1000)) : null;
        const b = ov.querySelector('[data-a=rm]'), info = ov.querySelector('#kkRmI');
        if (b) b.firstChild.textContent = isRoomHost() ? 'Revanche starten (' + s.n + '/' + s.of + ' klaar) ' : rm.me ? 'Wachten op de rest… (' + s.n + '/' + s.of + ') ' : 'Revanche! ';
        if (info) info.textContent = left != null && s.n < s.of ? 'Start over ' + left + '…' : s.n >= s.of && s.n >= 2 ? 'Iedereen is klaar!' : '';
        // the room host starts: at once when everyone is ready, or 10 s after the second one (never in the first 3 s of the results)
        if (isRoomHost() && now - rm.at > 3000 && s.n >= 2 && (s.n >= s.of || now - rm.t0 >= 10000)) hostStart();
      }

      /* ---------- match flow ---------- */
      // who shares the most lives when time is up (fighters, or in teams: the fighters of both teams when the teams tie)
      function tiedAtTime(g, alive) {
        if (!alive.length) return [];
        if (g.teams) {
          const sc = [0, 1].map((t) => alive.filter((f) => f.team === t).reduce((s, f) => s + f.stocks, 0));
          return sc[0] === sc[1] && sc[0] > 0 ? alive : [];
        }
        const top = Math.max(...alive.map((f) => f.stocks));
        return alive.filter((f) => f.stocks === top);
      }
      // sudden death: the tied fighters go on with 1 life at 300% for one more minute, the rest is out, no more drops
      function startSudden(g, ids) {
        if (g.sudden || g.ended) return;
        g.sudden = true; g.limit += 3600; g.sdT = 190; g.useItems = false; g.items = []; g.ritems = [];
        SND.sd();
        for (const f of g.fighters) {
          if (!f.local) continue; // every computer does its own fighters
          if (ids.includes(f.id)) { f.stocks = 1; f.dmg = 300; f.inv = Math.max(f.inv, 90); if (f.dead) f.respawn = Math.min(f.respawn, 20); } // a short safe start: no KO by a hit already on its way
          else if (!f.out && !f.gone) { f.preSd = Math.max(0, f.stocks); f.stocks = 0; f.out = true; f.dead = true; f.outAt = g.frame; puff(f.x, f.y, 10); }
        }
        if (!g.offline && isHost()) send('sd', { ids });
      }
      function checkEnd(g) {
        if (g.training || g.ended || g.frame < g.start + 30) return; // the training room never ends (and never reaches the leaderboard)
        if (!g.offline && !isHost()) return;
        const alive = g.fighters.filter((f) => !f.out && !f.gone && f.stocks > 0);
        const timeUp = g.frame - g.start >= g.limit;
        const aliveTeams = new Set(alive.map((f) => f.team));
        const over = g.teams ? aliveTeams.size <= 1 : alive.length <= 1;
        if (!over && !timeUp) return;
        if (!over && !g.sudden) {
          const tied = tiedAtTime(g, alive);
          if (tied.length > 1) { startSudden(g, tied.map((f) => f.id)); return; }
        }
        let winTeam = -1, draw = false, tied = [];
        const dmgR = (f) => Math.round(f.dmg);
        if (g.teams) {
          const score = [0, 1].map((t) => g.fighters.filter((f) => f.team === t && !f.gone).reduce((s, f) => s + Math.max(0, f.stocks), 0));
          winTeam = score[0] === score[1] ? -1 : score[0] > score[1] ? 0 : 1;
          if (winTeam < 0 && timeUp) {
            // after sudden death: the team with the least damage wins
            const dm = [0, 1].map((t) => alive.filter((f) => f.team === t).reduce((s, f) => s + dmgR(f), 0));
            winTeam = dm[0] === dm[1] ? -1 : dm[0] < dm[1] ? 0 : 1;
          }
          draw = winTeam < 0;
        }
        const order = g.fighters.slice().sort((a, b) => (g.teams ? (b.team === winTeam) - (a.team === winTeam) : 0) || (b.out || b.gone ? 0 : 1) - (a.out || a.gone ? 0 : 1) || b.stocks - a.stocks || (b.preSd || 0) - (a.preSd || 0) || (b.outAt || 0) - (a.outAt || 0) || a.dmg - b.dmg);
        if (!g.teams && timeUp && !over) {
          // time is up after sudden death: least damage wins; exactly the same = a draw
          const top = alive.filter((f) => f.stocks === order[0].stocks && dmgR(f) === dmgR(order[0]));
          if (top.length > 1) { draw = true; tied = top.map((f) => f.id); }
        }
        // the match only ended because people left (not knocked out): a forfeit, no win bonus
        const goneAlive = g.fighters.filter((f) => f.gone && !f.out && f.stocks > 0 && !f.bot);
        const lastOut = Math.max(0, ...g.fighters.filter((f) => f.out).map((f) => f.outAt || 0));
        const forfeit = over && !timeUp && goneAlive.length > 0 && Math.max(...goneAlive.map((f) => f.leftAt || 0)) >= lastOut;
        const res = { rank: order.map((f) => f.id), kos: Object.fromEntries(g.fighters.map((f) => [f.id, f.kos])), falls: Object.fromEntries(g.fighters.map((f) => [f.id, f.falls])), dmg: Object.fromEntries(g.fighters.map((f) => [f.id, Math.round(f.dmgDone)])),
          combo: Object.fromEntries(g.fighters.map((f) => [f.id, f.maxCombo | 0])), time: timeUp, team: winTeam, left: goneAlive.map((f) => f.id) };
        if (draw) { res.draw = true; if (tied.length) res.tied = tied; }
        if (forfeit) res.forfeit = true;
        if (room && !g.offline) send('end', res);
        finishMatch(res);
      }
      /* ---------- leaderboard score ---------- */
      // what an opponent is worth: bots by level, a colleague like a boss (if they really played: 20% damage or more)
      const STR = (f) => (f.bot ? [0, 1, 2, 4, 6][f.lv] || 2 : 6);
      function scoreOf(g, res, mine) {
        const rank = res.rank, mi = rank.indexOf(me.id);
        const left = new Set(Array.isArray(res.left) ? res.left : []);
        for (const f of g.fighters) if (f.gone && !f.out && f.stocks > 0 && !f.bot) left.add(f.id);
        const tied = new Set(res.draw && Array.isArray(res.tied) ? res.tied : []);
        const won = !res.draw && (g.teams ? res.team === mine.team : mi === 0);
        const played = (o) => o.bot || o.dd26 === false || Math.max((res.dmg && res.dmg[o.id]) | 0, Math.round(o.dmgDone || 0)) >= 20;
        const beaten = g.fighters.filter((o) => o.id !== me.id && !(g.teams && o.team === mine.team) && !left.has(o.id) && !tied.has(o.id) &&
          (g.teams ? won : mi >= 0 && rank.indexOf(o.id) > mi) && played(o));
        const groups = new Map();
        for (const o of beaten) { const k = o.bot ? o.lv | 0 : 9; groups.set(k, (groups.get(k) || 0) + 1); }
        const who = [...groups].sort((x, y) => x[0] - y[0]).map(([k, n]) => k === 9 ? n + (n > 1 ? ' collega’s' : ' collega') : n + (n > 1 ? ' bots' : ' bot') + ' (' + (LV_NAME[k] || LV_NAME[2]) + ')');
        const kos = (res.kos && res.kos[me.id]) | 0, dmg = Math.round(mine.dmgDone), lives = Math.max(0, mine.stocks | 0);
        const terms = [['Verslagen: ' + (who.join(', ') || 'niemand'), 100 * beaten.reduce((s, o) => s + STR(o), 0)], ['KO’s ' + kos + ' × 10', kos * 10], ['Schade ' + dmg + '%', Math.round(dmg / 10)]];
        if (won && !res.forfeit) terms.push(['Levens over ' + lives + ' × 50', 50 * lives]);
        if (won && g.daily) { const b = dailyWin(g.daily); if (b) terms.push(['Opdracht van vandaag', b]); }
        return { score: terms.reduce((s, t) => s + t[1], 0), terms, won, forfeit: !!res.forfeit && won, draw: !!res.draw };
      }
      function finishMatch(res) {
        if (!G || G.ended) return;
        const g = G;
        g.ended = true;
        g.result = res;
        endCine = { t: 150, x: lastKo ? lastKo.x : 0, y: lastKo ? lastKo.y : -100 };
        slowT = 90;
        rm.me = false; rm.set.clear(); rm.t0 = 0;
        const mine = g.fighters.find((f) => f.id === me.id);
        let sc = null, outcome = null, won = null;
        if (mine && res && Array.isArray(res.rank)) {
          if (res.dmg) res.dmg[me.id] = Math.round(mine.dmgDone); // your own damage: what you dealt here
          sc = scoreOf(g, res, mine);
          won = sc.won;
          outcome = ctx.finish({ score: sc.score });
          addStats(mine.ch, won, (res.kos && res.kos[me.id]) | 0, Math.round(mine.dmgDone));
        }
        lastScore = sc;
        // the winning tune only when you won; otherwise three quiet notes going down
        if (won === true) SND.win(); else if (won === false) SND.lose();
        setTimeout(() => { if (G && G.result === res) showResults(sc, outcome); }, res.time ? 2600 : 1600); // time up: 'Tijd!' first
      }
      // open (true), close (false) or toggle the pause menu; keys held or pressed around it are dropped, never replayed
      function togglePause(open) {
        if (!G) return;
        resetInput();
        if (open == null) open = ov.hidden;
        if (open) { paused = !!G.offline; showPause(); }
        else { blurOv(); ov.hidden = true; ov.innerHTML = ''; ov.onclick = null; ovMode = null; paused = false; }
      }
      // the controls, built from the key map
      const CTL = [['Lopen', ['l', 'r']], ['Springen', ['jump', 'u']], ['Licht', ['light']], ['Zwaar / opladen', ['heavy']], ['Ontwijken / dash', ['dodge']], ['Oppakken / gooien', ['throw']], ['Zakken / snel vallen', ['d']], ['Plagen', ['taunt']], ['Ultimate (chaos)', ['ult']]];
      function ctlHtml() {
        return '<div class="kk-ctl">' + CTL.map(([n, acts]) => { const ks = [...new Set(Object.keys(KEYMAP).filter((k) => acts.includes(KEYMAP[k])).map(keyLabel))]; return '<span>' + ks.map((k) => '<kbd>' + k + '</kbd>').join('') + '</span><span>' + n + '</span>'; }).join('') + '</div>';
      }
      const volHtml = (id) => '<label class="kk-range">Volume effecten <input type="range" id="' + id + '" min="0" max="100" step="5" value="' + set.vol + '"><output>' + set.vol + '</output></label>';
      function bindVol(id) {
        const v = ov.querySelector('#' + id);
        if (v) v.oninput = () => { set.vol = +v.value; v.nextElementSibling.textContent = set.vol; saveSet(); };
        if (v) v.onchange = () => { v.blur(); SND.tick(); };
      }
      function showPause() {
        const g = G;
        ov.hidden = false; ovMode = 'pause';
        ov.innerHTML = '<div class="kk-panel kk-small kk-pause"><h2>' + (g.training ? 'Trainingsruimte' : g.offline ? 'Gepauzeerd' : 'Menu') + '</h2>' + (g.offline ? '' : '<p class="kk-mut">Online loopt het potje gewoon door.</p>') +
          '<div class="kk-row"><button class="btn primary" data-a="resume">Verder <kbd>Enter</kbd></button>' + (g.offline ? '<button class="btn" data-a="again">Opnieuw</button>' : '') + '<button class="btn" data-a="set">Instellingen</button>' +
          (g.offline ? '<button class="btn" data-a="quit">Naar menu</button>' : '<button class="btn" data-a="room">Naar de kamer</button><button class="btn" data-a="quit">Kamer uit</button>') + '</div>' +
          ctlHtml() + volHtml('kkVol2') + '</div>';
        bindVol('kkVol2');
        ov.onclick = (e) => {
          const a = e.target.closest('[data-a]'); if (!a) return;
          const k = a.dataset.a;
          if (k === 'resume') togglePause(false);
          else if (k === 'again') { if (screen !== 'match' || !G) return; if (G.training) startTraining(); else if (G.daily) startDaily(true); else startOffline(); }
          else if (k === 'set') openSettings();
          else if (k === 'room') { if (room && G && !G.offline) toLobby(); } // leave the match, stay in the room
          else if (k === 'quit') { G = null; paused = false; if (room) { leaveRoom(); } renderMenu(); }
        };
        const b = ov.querySelector('[data-a=resume]');
        if (b && !P.isModalOpen()) b.focus({ preventScroll: true });
      }
      /* ---------- settings (Instellingen) ---------- */
      let setFrom = null;
      function openSettings() {
        setFrom = screen === 'match' ? 'pause' : screen === 'results' ? 'results' : screen === 'lobby' ? 'lobby' : 'menu';
        if (screen === 'match' && G && G.offline) paused = true;
        resetInput();
        ov.hidden = false; ovMode = 'settings'; ov.onclick = null;
        const rm = P.reducedMotion();
        ov.innerHTML = '<div class="kk-panel kk-small kk-set"><h2>Instellingen</h2>' + volHtml('kkVol') +
          '<label class="kk-check"><input type="checkbox" id="kkNum"' + (set.num ? ' checked' : '') + '> Schade ook als getal tonen (bij Klassiek)</label>' +
          '<label class="kk-check"><input type="checkbox" id="kkFx"' + (set.fx ? ' checked' : '') + (rm ? ' disabled' : '') + '> Schermschudden en flitsen' + (rm ? ' <small class="kk-mut">(uit: je systeem vraagt om minder beweging)</small>' : '') + '</label>' +
          '<label class="kk-check"><input type="checkbox" id="kkHints"' + (set.hints ? ' checked' : '') + '> Besturingshints tonen</label>' +
          '<p class="kk-mut">Wordt op deze computer bewaard. Toetsen aanpassen kan niet.</p>' +
          '<div class="kk-row"><button class="btn primary" data-a="done">Klaar</button></div></div>';
        bindVol('kkVol');
        for (const [id, key] of [['kkNum', 'num'], ['kkFx', 'fx'], ['kkHints', 'hints']]) { const i = ov.querySelector('#' + id); i.onchange = () => { set[key] = i.checked ? 1 : 0; saveSet(); i.blur(); SND.tick(); }; }
        const d = ov.querySelector('[data-a=done]');
        d.onclick = settingsBack;
        if (!P.isModalOpen()) d.focus({ preventScroll: true });
      }
      function settingsBack() {
        resetInput();
        const from = setFrom; setFrom = null;
        if (from === 'pause' && G && screen === 'match') showPause();
        else if (from === 'results' && G && screen === 'results' && lastRes) showResults(lastRes[0], lastRes[1]);
        else if (from === 'lobby' && screen === 'lobby') { ovMode = 'lobby'; renderLobby(); }
        else if (screen === 'menu') renderMenu();
        else { blurOv(); ov.hidden = true; ovMode = null; paused = false; }
      }

      /* ---------- own-fighter HUD state: air pips refill flash, dodge-ready tick, pick-up hint ---------- */
      let pipFlash = 0, airWas = 0, dcdWas = 0, hintIt = null, hintSeen = null, hintShown = lsNum('pz:knok:hintH');
      function nearItem(g, f) {
        const hb = hurt(f);
        for (const it of itemAuth(g) ? g.items : g.ritems) if (keyed(it) && canTake(f, it) && !g.pending.has(it.id) && overlap(hb, dropBox(it))) return it;
        return null;
      }
      function hudStep(g) {
        if (pipFlash > 0) pipFlash--;
        const f = g.fighters.find((x) => x.id === me.id);
        if (!f || f.dead || f.out) { hintIt = hintSeen = null; airWas = 0; dcdWas = 0; return; }
        if (f.air > airWas && !f.ground && f.wallT > 0) pipFlash = 16; // wall cling gave the air actions back
        airWas = f.air;
        if (dcdWas > 0 && f.dcd <= 0 && g.frame > g.start) SND.ready();
        dcdWas = f.dcd;
        // 'H pakken' above a drop you stand on: only the first 5 times (ever)
        const it = set.hints ? nearItem(g, f) : null;
        if (!it) hintIt = hintSeen = null;
        else if (it.id !== hintSeen) { hintSeen = it.id; hintIt = null; if (hintShown < 5) { hintShown++; localStorage.setItem('pz:knok:hintH', String(hintShown)); hintIt = it.id; } }
      }

      /* ---------- main loop ---------- */
      let raf = 0, last = performance.now(), acc = 0;
      function frame(now) {
        raf = requestAnimationFrame(frame);
        // the hub's Uitleg (or any dialog) opened mid-match: pause an offline match
        if (G && G.offline && screen === 'match' && !paused && !G.ended && P.isModalOpen()) togglePause(true);
        const dt = Math.min(0.1, (now - last) / 1000); last = now;
        // presentation timers run on the wall clock (in 60 Hz frames), so they last as long at 60, 120 or 144 Hz
        const slow = slowT > 0;
        presTimers(dt * 60);
        acc += dt * (slow ? 0.3 : 1);
        let n = 0;
        while (acc >= 1 / 60 && n < 5) { acc -= 1 / 60; n++; step(); }
        if (n === 5) acc = 0;
        draw(dt);
      }
      function presTimers(df) {
        const decay = Math.pow(0.9, df);
        if (slowT > 0) slowT = Math.max(0, slowT - df);
        if (endCine && endCine.t > 0) endCine.t = Math.max(0, endCine.t - df);
        if (cine && (cine.t -= df) <= 0) cine = null;
        if (combo && (combo.t -= df) <= 0) combo = null;
        if (tMsg && (tMsg.t -= df) <= 0) tMsg = null;
        flashA *= decay; punch *= decay; if (streak > 0) streak = Math.max(0, streak - df);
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
        if (!g.training) {
          if (g.frame < g.start && (g.start - g.frame) % 60 === 0) SND.beep(false);
          if (g.frame === g.start) SND.knok();
          // the last 10 seconds tick away
          const left = g.limit - (g.frame - g.start);
          if (go && !g.ended && left > 0 && left <= 600 && left % 60 === 0) SND.beep(false);
        }
        for (const f of g.fighters) {
          if (f.dead || f.out || f.gone) continue;
          // in danger: a little grey steam from the head
          if (f.dmg >= DANGER && tick % 6 === 0) fx.push({ k: 'smoke', x: f.x + (Math.random() - 0.5) * 16, y: f.y - 138, vx: (Math.random() - 0.5) * 1.2, vy: -2.2, r: 5 + Math.random() * 4, life: 26, max: 26, col: '#b9bccb' });
          const sp = Math.hypot(f.vx, f.vy);
          if (f.code === 4 && sp > 11 && tick % 2 === 0) fx.push({ k: 'smoke', x: f.x + (Math.random() - 0.5) * 12, y: f.y - 60 + (Math.random() - 0.5) * 16, vx: -f.vx * 0.05, vy: -f.vy * 0.05, r: 9 + Math.min(16, sp * 0.45), life: 30, max: 30, col: sp > 21 ? dmgCol(Math.max(80, f.dmg)) : '#ffffff' });
          if (f.buff === 'kracht' && tick % 3 === 0) fx.push({ k: 'p', x: f.x + (Math.random() - 0.5) * 40, y: f.y - Math.random() * 100, vx: 0, vy: -2, life: 16, col: 'rgba(255,70,60,.7)', r: 5 });
        }
        const human = humanInput();
        if (g.fighters.some((f) => f.bot && f.local)) perceive(g); // bots see everyone as they were at the start of the frame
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
        if (g.sdT > 0) g.sdT--;
        if (!g.offline && room && g.frame % 30 === 0) {
          // a player whose state stopped coming in and who is back in the lobby (or gone from the room) left the match
          for (const f of g.fighters) if (!f.local && !f.bot && !f.gone && f.age > 180) { const p = peers.find((q) => q.id === f.owner); if (!p || p.s === 'lobby') markGone(g, f); }
          if (screen === 'results') rmTick();
        }
        hudStep(g);
        if (g.training) leerStep(g);
        if (room && !g.offline && g.frame - g.lastSend >= 3) {
          g.lastSend = g.frame;
          const mine = g.fighters.filter((f) => f.local);
          const msg = { f: g.frame, fs: mine.map(packFighter), pr: g.projs.slice(0, 30).map((p) => [Math.round(p.x), Math.round(p.y), +p.vx.toFixed(1), +p.vy.toFixed(1), p.big ? 1 : 0, Math.max(0, PKIND.indexOf(p.kind || 'mug')), p.stuck ? 1 : 0, p.w ? WEAPON_KEYS.indexOf(p.w) : -1]) };
          if (isHost()) msg.it = !g.useItems ? [] : g.items.map((it) => [it.id, it.t, Math.round(it.x), Math.round(it.y), it.ground ? 1 : 0]);
          if (mine.length || msg.it) send('st', msg, { fast: true });
        }
        if (!g.offline) for (const [, list] of g.rprojs) for (const p of list) { if (p.stuck) continue; if (p.kind === 'mug' || p.kind === 'wpn') p.vy += p.kind === 'wpn' ? 0.25 : 0.4; else if (p.kind !== 'niet') { p.vx *= 0.9; p.vy *= 0.9; } p.x += p.vx; p.y += p.vy; }
        if (go) checkEnd(g);
      }

      /* ---------- rendering ---------- */
      function updateCam(g, dt) {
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
        const df = (dt == null ? 1 / 60 : dt) * 60, kz = 1 - Math.pow(1 - 0.06, df), k = 1 - Math.pow(1 - 0.08, df);
        cam.z += (z - cam.z) * kz; cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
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
        if (!fxOn()) return;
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
      /* ---------- HUD helpers ---------- */
      const fitCache = new Map();
      // cut a name with an ellipsis so it fits w pixels in the current font (measured, cached)
      function fitText(t, w) {
        const ck = c.font + '|' + w + '|' + t;
        let r = fitCache.get(ck);
        if (r == null) {
          r = t;
          if (c.measureText(t).width > w) { while (r.length > 1 && c.measureText(r + '…').width > w) r = r.slice(0, -1); r += '…'; }
          if (fitCache.size > 400) fitCache.clear();
          fitCache.set(ck, r);
        }
        return r;
      }
      // a key chip (screen space): left edge x, centre y; returns its width
      function chip(x, y, k, sz) {
        sz = sz || 11;
        c.font = '800 ' + sz + 'px system-ui,sans-serif'; const w = Math.max(sz + 5, c.measureText(k).width + 8), h = sz + 5;
        c.fillStyle = '#fff'; rr(c, x, y - h / 2, w, h, 4); c.fill(); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x + 2, y + h / 2 - 1.5, w - 4, 1.5);
        c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k, x + w / 2, y + 0.5);
        return w;
      }
      function hudCard(x, y, w, h) { c.fillStyle = 'rgba(14,10,30,.84)'; rr(c, x, y, w, h, 10); c.fill(); c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 1; c.stroke(); }
      // a row of key chips and text pieces: [{k}, {t, col, b}]; measure (draw = false) or draw; returns the width
      function segRow(x, y, segs, draw, sz) {
        sz = sz || 12;
        let cx = x;
        for (const s of segs) {
          if (s.k) { if (draw) cx += chip(cx, y, s.k, sz - 1) + 5; else { c.font = '800 ' + (sz - 1) + 'px system-ui,sans-serif'; cx += Math.max(sz + 4, c.measureText(s.k).width + 8) + 5; } }
          else {
            c.font = (s.b ? '800 ' : '600 ') + sz + 'px system-ui,sans-serif';
            if (draw) { c.fillStyle = s.col || '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(s.t, cx, y + 0.5); }
            cx += c.measureText(s.t).width + 8;
          }
        }
        return cx - x - 8;
      }
      function segCard(x, y, rows, sz, alignRight) {
        sz = sz || 12;
        const lh = sz + 7, w = Math.max(...rows.map((r) => segRow(0, 0, r, false, sz))) + 20, h = rows.length * lh + 12;
        if (alignRight) x -= w;
        hudCard(x, y, w, h);
        rows.forEach((r, i) => segRow(x + 10, y + 6 + lh * i + lh / 2, r, true, sz));
        return { x, y, w, h };
      }
      // 12 px icons for the compact HUD cards
      function wIcon(w, x, y) {
        c.save(); c.translate(x, y); c.lineCap = 'round'; c.lineJoin = 'round';
        c.fillStyle = 'rgba(255,255,255,.16)'; rr(c, -8, -8, 16, 16, 4); c.fill();
        if (w === 'paraplu') { c.fillStyle = '#4d86ff'; c.beginPath(); c.arc(0, -1, 6, Math.PI, 0); c.closePath(); c.fill(); c.strokeStyle = '#e9ecf5'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -1); c.lineTo(0, 4); c.arc(-1.6, 4, 1.6, 0, Math.PI); c.stroke(); }
        else if (w === 'bezem') { c.strokeStyle = '#c8902f'; c.lineWidth = 2; c.beginPath(); c.moveTo(-5, -5); c.lineTo(1, 1); c.stroke(); c.fillStyle = '#f0c95e'; c.beginPath(); c.moveTo(0, -1); c.lineTo(6, 3); c.lineTo(3, 6); c.lineTo(-1, 0); c.closePath(); c.fill(); }
        else if (w === 'ordner') { c.strokeStyle = '#c9cede'; c.lineWidth = 2; c.beginPath(); c.moveTo(-5, 5); c.lineTo(1, -1); c.stroke(); c.fillStyle = '#22a06b'; c.save(); c.rotate(-Math.PI / 4); rr(c, -3, -9, 7, 10, 1.5); c.fill(); c.restore(); }
        else if (w === 'niet') { c.fillStyle = '#9aa0b4'; rr(c, -6, -4, 11, 5, 2); c.fill(); c.fillStyle = '#5d6275'; rr(c, -6, 0, 6, 5, 1.5); c.fill(); c.fillStyle = '#ff4d3a'; c.fillRect(-4, -3, 3, 2); }
        else if (w === 'wanten') { c.fillStyle = '#ff7a2f'; rr(c, -4, -4, 8, 10, 3.5); c.fill(); c.beginPath(); c.arc(-4, -1, 2.2, 0, TAU); c.fill(); }
        c.restore();
      }
      function gIcon(gd, x, y) {
        c.save(); c.translate(x, y);
        c.fillStyle = 'rgba(255,255,255,.16)'; rr(c, -8, -8, 16, 16, 4); c.fill();
        if (gd === 'bom') { c.fillStyle = '#2a2d3a'; c.beginPath(); c.arc(-1, 1, 5, 0, TAU); c.fill(); c.fillStyle = '#ff4d3a'; c.beginPath(); c.arc(-2.5, -0.5, 1.6, 0, TAU); c.fill(); c.strokeStyle = '#ffe45c'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(2, -3); c.lineTo(5, -6); c.stroke(); }
        else if (gd === 'mijn') { c.fillStyle = '#ffb400'; c.beginPath(); c.ellipse(0, 3, 6, 4, 0, Math.PI, 0); c.fill(); c.fillRect(-6, 3, 12, 2); c.fillStyle = '#ff3b30'; c.beginPath(); c.arc(0, -2, 1.6, 0, TAU); c.fill(); }
        else { c.strokeStyle = '#c9cede'; c.lineWidth = 1.5; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.beginPath(); c.moveTo(Math.cos(a) * 3, Math.sin(a) * 3); c.lineTo(Math.cos(a) * 6.5, Math.sin(a) * 6.5); c.stroke(); } c.fillStyle = '#9aa0b4'; c.beginPath(); c.arc(0, 0, 3.4, 0, TAU); c.fill(); }
        c.restore();
      }
      // a key badge in the world (constant size on screen), pointing down at (x, y)
      function keyBadge(x, y, k, t) {
        const u = 1 / cam.z;
        c.save(); c.translate(x, y); c.scale(u, u);
        c.font = '700 13px system-ui,sans-serif'; const tw = c.measureText(t).width;
        c.font = '800 12px system-ui,sans-serif'; const kw = Math.max(18, c.measureText(k).width + 10), w = kw + tw + 18, h = 26;
        c.fillStyle = 'rgba(14,10,30,.9)'; rr(c, -w / 2, -h - 6, w, h, 13); c.fill(); c.beginPath(); c.moveTo(-6, -6); c.lineTo(0, 1); c.lineTo(6, -6); c.fill();
        chip(-w / 2 + 5, -6 - h / 2, k, 12);
        c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = '700 13px system-ui,sans-serif'; c.fillText(t, -w / 2 + kw + 11, -6 - h / 2 + 0.5);
        c.restore();
      }
      // under your 'Jij' tag: air actions (pips) and the dodge ring (world space, constant size on screen)
      function ownPips(f, y, u) {
        const n = AIRN(f), gap = 10 * u, r = 3.4 * u;
        let x = f.x - (n * gap + 9 * u) / 2 + gap / 2;
        c.lineWidth = 1.6 * u;
        for (let i = 0; i < n; i++, x += gap) {
          c.beginPath(); c.arc(x, y, r, 0, TAU);
          c.fillStyle = i < f.air ? (pipFlash > 0 && pipFlash % 6 < 3 ? '#ffffff' : '#ffd23f') : 'rgba(20,16,40,.55)'; c.fill();
          c.strokeStyle = INK; c.stroke();
        }
        const k = Math.max(0, Math.min(1, 1 - f.dcd / 163)), cx = x + 1.5 * u;
        c.beginPath(); c.arc(cx, y, 4 * u, 0, TAU); c.strokeStyle = 'rgba(20,16,40,.65)'; c.lineWidth = 3.6 * u; c.stroke();
        c.beginPath(); c.arc(cx, y, 4 * u, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.strokeStyle = k >= 1 ? '#ffffff' : '#8f95a8'; c.lineWidth = 2.2 * u; c.stroke();
      }
      // training room: hurtboxes (cyan), hitboxes (red when active, yellow outline in start-up), projectiles and blast radii
      function drawBoxes(g) {
        const u = 1 / cam.z;
        c.save(); c.lineWidth = 2 * u;
        for (const f of g.fighters) {
          if (f.dead || f.out || f.gone) continue;
          const hb = hurt(f);
          c.strokeStyle = f.inv > 0 || f.code === 5 ? 'rgba(0,229,255,.35)' : '#00e5ff'; c.strokeRect(hb.x, hb.y, hb.w, hb.h);
          const a = f.atk;
          if (a && a.m && a.m.b) {
            const bx = moveBox(f, a.m);
            if (a.t > a.m.s && a.t <= a.m.s + a.m.a) { c.fillStyle = 'rgba(255,40,40,.35)'; c.fillRect(bx.x, bx.y, bx.w, bx.h); c.strokeStyle = '#ff2a2a'; c.strokeRect(bx.x, bx.y, bx.w, bx.h); }
            else if (a.t <= a.m.s) { c.setLineDash([7 * u, 5 * u]); c.strokeStyle = '#ffd23f'; c.strokeRect(bx.x, bx.y, bx.w, bx.h); c.setLineDash([]); }
          }
        }
        for (const p of g.projs) {
          const kind = p.kind || 'mug';
          if (kind === 'bom' || kind === 'mijn') { c.setLineDash([7 * u, 5 * u]); c.strokeStyle = 'rgba(255,120,40,.9)'; c.beginPath(); c.arc(p.x, p.y, kind === 'bom' ? BOMB.r : MINE.r, 0, TAU); c.stroke(); c.setLineDash([]); }
          else { c.fillStyle = 'rgba(255,40,40,.3)'; c.fillRect(p.x - 13, p.y - 13, 26, 26); c.strokeStyle = '#ff2a2a'; c.strokeRect(p.x - 13, p.y - 13, 26, 26); }
        }
        c.restore();
      }
      const n1 = (v) => v.toFixed(1).replace('.', ',');
      function drawTraining(g, hudTop) {
        const pop = popOf(g), narrow = W < 640;
        const cur = pop ? pop.dummy : 'stil';
        const rows = narrow
          ? [[{ t: 'TRAINING', b: 1, col: '#ffd23f' }, { k: '1-6' }, { t: 'pop: ' + DUMMY_NL[cur] }], [{ k: 'R' }, { t: '0%' }, { k: 'P' }, { t: 'pop %' }, { k: 'G' }, { t: 'wapen' }, { k: 'F' }, { t: 'boxes' }]]
          : [[{ t: 'TRAININGSRUIMTE', b: 1, col: '#ffd23f' }].concat(W >= 1000 ? [{ t: 'geen tijd, geen levens', col: 'rgba(255,255,255,.6)' }] : []),
            [{ k: '1-6' }, { t: 'pop:' }].concat(DUMMY_MODES.map((m) => ({ t: DUMMY_NL[m], b: m === cur, col: m === cur ? '#ffd23f' : 'rgba(255,255,255,.55)' }))),
            [{ k: 'R' }, { t: 'schade 0' }, { k: 'P' }, { t: 'pop 0/50/100/150%' }, { k: 'G' }, { t: 'wapen' }],
            [{ k: 'F' }, { t: 'hitboxes + frame data' + (showBoxes ? ' (aan)' : ''), col: showBoxes ? '#ffd23f' : '#fff' }, { k: keyLabel('Escape') }, { t: 'menu' }]];
        const sz = narrow ? 11 : 12;
        const kc = segCard(10, 10, rows, sz);
        let bottom = kc.y + kc.h;
        // frame data of your last move
        if (showBoxes && fd) {
          const L = [[{ t: fd.name, b: 1, col: '#ffd23f' }], [{ t: 'opstart ' + fd.s + ' · actief ' + fd.a + ' · herstel ' + fd.r + ' · ' + fd.d + '%' + (fd.cd ? ' · wachttijd ' + fd.cd : '') }]];
          if (fd.kb85) L.push([{ t: 'lanceerkracht bij 85%: ' + n1(fd.kb85) + ' · ' + (fd.ko > 0 ? 'KO vanaf ±' + fd.ko + '%' : fd.ko === 0 ? 'KO vanaf 0%' : 'KO: boven 300%') }]);
          if (fd.adv != null) L.push([{ t: (fd.adv >= 0 ? 'voordeel bij raak: +' : 'nadeel bij raak: −') + Math.abs(fd.adv) + ' frames', col: fd.adv >= 0 ? '#9ff0c8' : '#ff9a8a' }]);
          if (fd.ch) L.push([{ t: 'zonder opladen; vasthouden = tot 60% harder', col: 'rgba(255,255,255,.6)' }]);
          const fc = segCard(10, bottom + 8, L, sz);
          bottom = fc.y + fc.h;
        }
        // Leerpad checklist
        const basic = leerBasic(), list = basic ? LEER_ADV : LEER, off = basic ? 8 : 0;
        const nDone = list.filter((_, i) => leerHas(off + i)).length;
        if (!(basic && nDone === list.length && leer.doneT <= 0)) {
          const curI = list.findIndex((_, i) => !leerHas(off + i));
          const head = [{ t: basic ? 'GEVORDERD ' + nDone + '/' + list.length : 'LEERPAD ' + nDone + '/' + list.length, b: 1, col: '#9ff0c8' }];
          let L;
          const ticks = list.map((_, i) => ({ t: leerHas(off + i) ? '●' : i === curI ? '◉' : '○', col: leerHas(off + i) ? (leer.flash[off + i] > 0 ? '#ffffff' : '#5be39a') : 'rgba(255,255,255,.55)' }));
          const now = curI >= 0 ? [{ t: '▸', b: 1 }, { t: list[curI], b: 1 }] : [{ t: '✓ alles gehaald!', b: 1, col: '#5be39a' }];
          const fl = list.findIndex((_, i) => leer.flash[off + i] > 0);
          const just = fl >= 0 ? [[{ t: '✓', b: 1, col: '#5be39a' }, { t: list[fl], col: 'rgba(159,240,200,.9)' }]] : [];
          if (narrow) L = [head.concat(curI >= 0 ? [{ t: list[curI] }] : [{ t: 'klaar!' }])];
          else if (W < 1000) L = [head.concat(ticks)].concat(just, [now]); // compact: a row of ticks, the step you just did and the next one
          else L = [head].concat(list.map((s, i) => { const done = leerHas(off + i), f = leer.flash[off + i] > 0; return [{ t: done ? '✓' : i === curI ? '▸' : '·', b: 1, col: done ? '#5be39a' : '#fff' }, { t: s, b: i === curI || f, col: f ? '#ffffff' : done ? 'rgba(159,240,200,.75)' : i === curI ? '#fff' : 'rgba(255,255,255,.5)' }]; }));
          const lw = Math.max(...L.map((r) => segRow(0, 0, r, false, sz))) + 20;
          let ly = 50;
          if (W - 10 - lw < 10 + kc.w + 10) ly = bottom + 8;
          segCard(W - 10, ly, L, sz, true);
        }
        // combo counter: hits, damage, and 'vast' when the dummy could not act between the hits
        if (tCombo && tCombo.n >= 2 && g.frame - tCombo.last < 110) {
          const al = Math.min(1, (110 - (g.frame - tCombo.last)) / 25);
          c.save(); c.globalAlpha = al; c.font = '900 30px system-ui,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineWidth = 6; c.strokeStyle = '#1a1030';
          const s1 = tCombo.n + ' HITS · ' + tCombo.d + '%', yy = hudTop - 44;
          c.strokeText(s1, 14, yy); c.fillStyle = '#ffd23f'; c.fillText(s1, 14, yy);
          c.font = '800 15px system-ui,sans-serif'; const s2 = tCombo.vast ? 'vast: kon er niet tussenuit' : 'niet vast: er zat ruimte tussen';
          c.lineWidth = 4; c.strokeText(s2, 16, yy + 20); c.fillStyle = tCombo.vast ? '#9ff0c8' : '#c9cede'; c.fillText(s2, 16, yy + 20);
          c.restore();
        }
      }
      function drawHud(g) {
        const list = g.fighters;
        // cards: full (≥150 px), compact (icons, ×N, measured names) or mini (just the ring) with 5-6 fighters on a small screen
        const n = list.length, bw = Math.min(190, (W - 20) / n - 8), mode = bw >= 150 ? 2 : bw >= 92 ? 1 : 0;
        const bh = mode ? 54 : 50, y = H - bh - 8;
        let x = (W - n * (bw + 8) + 8) / 2;
        for (const f of list) {
          const ch = chr(f), mine = f.id === me.id;
          const isOut = f.out || f.gone || (f.dead && f.stocks <= 0);
          let livesX = false;
          c.globalAlpha = isOut ? 0.45 : 1;
          const sk = mode ? 9 : 6;
          c.beginPath(); c.moveTo(x + sk, y); c.lineTo(x + bw, y); c.lineTo(x + bw - sk, y + bh); c.lineTo(x, y + bh); c.closePath();
          const cg = c.createLinearGradient(0, y, 0, y + bh); cg.addColorStop(0, 'rgba(44,36,78,.94)'); cg.addColorStop(1, 'rgba(14,10,30,.94)');
          c.fillStyle = cg; c.fill(); c.strokeStyle = mine ? '#ffffff' : INK; c.lineWidth = mine ? 2 : 3; c.stroke();
          c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(x + sk, y + 2, bw - sk - 2, 2);
          c.fillStyle = g.teams ? TEAM_COL[f.team] : ch.body; c.beginPath(); c.moveTo(x + sk, y); c.lineTo(x + sk + 7, y); c.lineTo(x + 7, y + bh); c.lineTo(x, y + bh); c.closePath(); c.fill();
          const R = mode ? 23 : Math.max(12, Math.min(18, bw / 2 - 7)), cx = mode ? x + 28 : x + bw / 2 + 2, cy = mode ? y + bh / 2 : y + R + 5;
          const tx = x + 50, tw = bw - 50 - 10;
          // ultimate meter (chaos rules only)
          if (g.chaos) {
            const mx = mode ? tx : x + 10, mw = mode ? bw - 60 : bw - 20, my = y + bh - (mode ? 8 : 6), full = f.meter >= 100;
            c.fillStyle = 'rgba(255,255,255,.15)'; rr(c, mx, my, mw, 4, 2); c.fill();
            c.fillStyle = full ? (tick % 20 < 10 ? '#ffd23f' : '#fff') : '#ffb400'; rr(c, mx, my, mw * Math.min(1, f.meter / 100), 4, 2); c.fill();
          }
          // your signature move recharging: a thin bar
          if (mine && mode && !isOut && f.cd > 0) {
            const sm = MOVES[ch.special], k = Math.min(1, f.cd / ((sm && sm.cd) || 60));
            c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(tx, y + bh - (g.chaos ? 13 : 6), bw - 62, 2);
            c.fillStyle = 'rgba(160,200,255,.9)'; c.fillRect(tx, y + bh - (g.chaos ? 13 : 6), (bw - 62) * k, 2);
          }
          if (f.buff || f.shield) { const it = ITEMS[f.shield ? 'schild' : f.buff]; if (it) { c.fillStyle = it.col; c.beginPath(); c.arc(x + bw - (mode ? 14 : 9), y + (mode ? 14 : 9), mode ? 6 : 4, 0, TAU); c.fill(); } }
          if (!g.chaos && !isOut) {
            // damage shown as a colour ring: white → yellow → orange → red → dark red. Dark red on the dark card is hard
            // to see, so in danger the ring stays solid and gets a bright rim that pulses
            c.fillStyle = dmgCol(f.dmg); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
            if (f.dmg >= DANGER) {
              c.globalAlpha = fxOn() ? 0.5 + 0.5 * Math.sin(tick * 0.3) : 1;
              c.strokeStyle = '#ff5a47'; c.lineWidth = mode ? 3 : 2.5; c.beginPath(); c.arc(cx, cy, R - 1.5, 0, TAU); c.stroke(); c.globalAlpha = 1;
            }
          }
          headIcon(f, cx, cy, mode ? 17 : R * 0.74);
          const d = Math.round(f.dmg);
          // damage as a number: on the ring (setting, Klassiek) or in the mini cards in chaos
          if (!isOut && ((set.num && !g.chaos) || (g.chaos && !mode))) {
            c.font = '900 ' + (mode ? 12 : 11) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            const s = d + '%', w = c.measureText(s).width + 8, py = cy + R - 3;
            c.fillStyle = 'rgba(14,10,30,.9)'; rr(c, cx - w / 2, py - 7, w, 14, 7); c.fill();
            c.fillStyle = '#fff'; c.fillText(s, cx, py + 0.5);
          }
          c.textAlign = 'left'; c.textBaseline = 'top';
          if (mode) {
            c.fillStyle = '#fff'; c.font = '600 12px system-ui,sans-serif';
            const nm = mode === 2 ? (mine ? f.name + ' (jij)' : f.name) : mine ? 'Jij' : f.name.replace(' (bot)', '');
            c.fillText(fitText(nm, tw - (f.buff || f.shield ? 14 : 0)), tx, y + 6);
            if (g.chaos || isOut) {
              const hot = Math.min(1, d / 150);
              c.fillStyle = isOut ? '#fff' : 'rgb(255,' + Math.round(255 - hot * 190) + ',' + Math.round(255 - hot * 230) + ')';
              const s = f.out || (f.dead && f.stocks <= 0) ? 'uit' : f.gone ? 'weg' : d + '%';
              let fsz = mode === 2 ? 22 : 18;
              if (mode === 1 && !isOut) {
                // compact card: lives as ×N, and the number may not run into them (smaller font for 3 digits)
                livesX = true;
                c.font = '800 13px system-ui,sans-serif'; const L = x + bw - 12 - c.measureText('×' + Math.max(0, f.stocks)).width - 4;
                c.font = '800 ' + fsz + 'px system-ui,sans-serif';
                const w = () => Math.max(c.measureText(s).width, c.measureText('88%').width); // 0-99% all the same size
                while (fsz > 11 && tx + w() > L) { fsz--; c.font = '800 ' + fsz + 'px system-ui,sans-serif'; }
              }
              c.font = '800 ' + fsz + 'px system-ui,sans-serif';
              c.fillText(s, tx, y + 22 + (mode === 2 ? 0 : (18 - fsz) * 0.6));
            } else if (mode === 2) {
              if (f.wpn) {
                // your own card: '[H] gooien' after the weapon name, or after a weapon icon when the name does not fit
                const wn = WEAPONS[f.wpn].name;
                let hx = null;
                if (mine && set.hints) {
                  const nl = g.training || f.stocks > 3 ? 1.6 : Math.max(0, f.stocks), room = x + bw - 12 - (nl - 1) * 12 - 12;
                  c.font = '600 10px system-ui,sans-serif'; const hw = 19 + c.measureText('gooien').width;
                  c.font = '700 12px system-ui,sans-serif'; const nw = c.measureText(wn).width;
                  hx = tx + nw + 6 + hw < room ? tx + nw + 6 : tx + 22 + hw < room ? -1 : null;
                }
                if (hx === -1) { wIcon(f.wpn, tx + 8, y + 31); hx = tx + 22; }
                else { c.font = '700 12px system-ui,sans-serif'; c.fillStyle = f.wpn === 'paraplu' ? '#7fa6ff' : WEAPONS[f.wpn].col === '#8a8fa3' ? '#c9cede' : WEAPONS[f.wpn].col; c.textAlign = 'left'; c.fillText(wn, tx, y + 25); }
                if (hx !== null) { c.globalAlpha = 0.85; const cw = chip(hx, y + 31, keyLabel('KeyH'), 10); c.font = '600 10px system-ui,sans-serif'; c.fillStyle = 'rgba(255,255,255,.75)'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('gooien', hx + cw + 4, y + 31); c.textBaseline = 'top'; c.globalAlpha = 1; }
              }
              if (f.gadget) { c.fillStyle = GADGETS[f.gadget].col; c.beginPath(); c.arc(tx + 6, y + 45, 5, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '600 10px system-ui,sans-serif'; c.fillText(GADGETS[f.gadget].name, tx + 15, y + 40); }
            } else {
              if (f.wpn) wIcon(f.wpn, tx + 8, y + 32);
              if (f.gadget) gIcon(f.gadget, tx + (f.wpn ? 28 : 8), y + 32);
            }
          } else {
            if (isOut) { c.font = '800 12px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(f.gone ? 'weg' : 'uit', cx, cy); }
            if (f.wpn && !isOut) wIcon(f.wpn, x + 12, y + bh - 11);
          }
          // lives: dots, or ×N with more than 3 (or in a small card); ∞ in the training room
          if (!isOut) {
            if (g.training || f.stocks > 3 || !mode || livesX) {
              c.font = '800 ' + (mode ? 13 : 11) + 'px system-ui,sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = ch.head;
              c.fillText(g.training ? '∞' : '×' + Math.max(0, f.stocks), x + bw - (mode ? 12 : 8), mode ? y + 36 : y + bh - 11);
            } else for (let i = 0; i < Math.max(0, f.stocks); i++) { c.fillStyle = ch.head; c.beginPath(); c.arc(x + bw - 12 - i * 12, y + 36, 4.5, 0, TAU); c.fill(); }
          }
          x += bw + 8;
        }
        c.globalAlpha = 1;
        // timer: amber in the last 30 s, red and pulsing (with a beep each second) in the last 10 s
        if (!g.training) {
          const left = Math.max(0, g.limit - Math.max(0, g.frame - g.start)), sec = left / 60, live = g.frame >= g.start && !g.ended;
          const red = live && sec <= 10, amber = live && sec <= 30;
          const pul = red && fxOn() ? 0.5 + 0.5 * Math.sin(tick * 0.35) : 0;
          c.fillStyle = red ? 'rgba(150,12,28,' + (0.72 + pul * 0.2) + ')' : 'rgba(10,12,24,.6)'; rr(c, W / 2 - 40 - pul * 3, 8 - pul, 80 + pul * 6, 28 + pul * 2, 8); c.fill();
          c.fillStyle = red ? '#fff' : amber ? '#ffb53a' : '#fff'; c.font = '700 ' + (16 + Math.round(pul * 2)) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(P.fmtTime(left / 60 * 1000), W / 2, 22);
          const tag = g.sudden ? 'Beslissende klap' : g.daily && g.frame < g.start + 600 ? 'Opdracht: ' + DAILY_MODS[g.daily.mod] : '';
          if (tag) { c.font = '700 11px system-ui,sans-serif'; const w = c.measureText(tag).width + 16; c.fillStyle = g.sudden ? 'rgba(150,12,28,.8)' : 'rgba(10,12,24,.6)'; rr(c, W / 2 - w / 2, 40, w, 18, 9); c.fill(); c.fillStyle = '#fff'; c.fillText(tag, W / 2, 49.5); }
        }
        if (!g.offline && room) {
          const pp = peers.filter((p) => !p.self);
          const direct = pp.filter((p) => p.p2p).length;
          c.font = '500 11px system-ui,sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(255,255,255,.75)';
          c.fillText('Kamer ' + roomCode + ' · ' + (pp.length ? direct + '/' + pp.length + ' direct' : 'alleen jij') + (roomStatus !== 'online' ? ' · ' + roomStatus : ''), W - 92, 24);
        }
        const mineF = g.fighters.find((f) => f.id === me.id);
        if (g.chaos && mineF && mineF.meter >= 100 && !mineF.dead && g.frame > g.start) {
          c.font = '800 15px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          const s = 'ULTIMATE KLAAR · druk ' + keyLabel('KeyU');
          const w = c.measureText(s).width + 26;
          c.fillStyle = tick % 30 < 15 ? 'rgba(255,200,40,.95)' : 'rgba(255,240,180,.95)'; rr(c, W / 2 - w / 2, 44, w, 26, 13); c.fill();
          c.fillStyle = '#2a1600'; c.fillText(s, W / 2, 57);
        }
        if (combo && combo.n >= 2 && !g.training) {
          const k = Math.min(1, (80 - combo.t) / 8);
          c.save(); c.translate(24, H * 0.3 + (cine && cine.t > 0 ? 80 : 0)); c.rotate(-0.08); c.scale(0.6 + k * 0.4, 0.6 + k * 0.4); // below an ultimate banner
          c.font = '900 40px system-ui,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineWidth = 6; c.strokeStyle = '#1a1030';
          c.globalAlpha = Math.min(1, combo.t / 20);
          c.strokeText(combo.n + ' HITS', 0, 0); c.fillStyle = combo.n >= 5 ? '#ff7a2f' : '#ffd23f'; c.fillText(combo.n + ' HITS', 0, 0);
          c.font = '800 16px system-ui,sans-serif'; c.strokeText(combo.n >= 6 ? 'ONGENADIG!' : combo.n >= 4 ? 'COMBO!' : 'combo', 4, 30); c.fillStyle = '#fff'; c.fillText(combo.n >= 6 ? 'ONGENADIG!' : combo.n >= 4 ? 'COMBO!' : 'combo', 4, 30);
          c.restore();
        }
        // KO lines (who knocked out whom): stacked, at most 3
        const subs = [];
        for (const e of fx) if (e.k === 'sub') subs.push(e);
        subs.slice(-3).forEach((e, i) => {
          c.globalAlpha = Math.min(1, e.life / 20); c.font = '700 14px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          const s = fitText(e.s, W - 60), w = c.measureText(s).width + 20, sy = 78 + i * 28;
          c.fillStyle = 'rgba(10,12,24,.72)'; rr(c, W / 2 - w / 2, sy, w, 24, 12); c.fill(); c.fillStyle = '#fff'; c.fillText(s, W / 2, sy + 12.5); c.globalAlpha = 1;
        });
        if (g.spectator) { c.font = '600 14px system-ui,sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('Je kijkt mee. Bij het volgende potje doe je mee.', W / 2, 54); }
        if (g.training) drawTraining(g, y);
        if (tMsg && tMsg.t > 0) {
          c.globalAlpha = Math.min(1, tMsg.t / 20); c.font = '800 14px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          const w = c.measureText(tMsg.s).width + 26, ty = g.training ? y - 26 : 22;
          c.fillStyle = 'rgba(255,210,63,.95)'; rr(c, W / 2 - w / 2, ty - 14, w, 28, 14); c.fill(); c.fillStyle = '#2a1600'; c.fillText(tMsg.s, W / 2, ty + 0.5); c.globalAlpha = 1;
        }
        // the basic keys in your first 3 matches, fading after 6 seconds of play
        if (g.hintStrip && set.hints && !g.ended && g.frame < g.start + 420) {
          const al = g.frame < g.start + 360 ? 1 : (g.start + 420 - g.frame) / 60;
          const segs = [[{ k: keyLabel('KeyJ') }, { t: 'licht' }], [{ k: keyLabel('KeyK') }, { t: 'zwaar' }], [{ k: keyLabel('KeyL') }, { t: 'ontwijken' }], [{ k: keyLabel('KeyH') }, { t: 'oppakken' }], [{ k: keyLabel('Escape') }, { t: 'menu' }]].flat();
          let sz = 13, w = segRow(0, 0, segs, false, sz);
          while (w + 30 > W && sz > 9) { sz--; w = segRow(0, 0, segs, false, sz); }
          c.globalAlpha = al; hudCard(W / 2 - w / 2 - 12, y - 40, w + 24, 30); segRow(W / 2 - w / 2, y - 25, segs, true, sz); c.globalAlpha = 1;
        }
        // countdown
        if (!g.training && g.frame < g.start + 40) {
          const s = g.frame < g.start ? String(Math.ceil((g.start - g.frame) / 60)) : 'KNOK!';
          const k = g.frame < g.start ? 1 - ((g.start - g.frame) % 60) / 60 : (g.frame - g.start) / 40;
          c.save(); c.globalAlpha = g.frame < g.start ? 1 : 1 - k;
          c.font = '900 ' + Math.round(H * 0.18 * (1 + k * 0.2)) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.lineWidth = 8; c.strokeStyle = '#1a1030'; c.strokeText(s, W / 2, H * 0.42); c.fillStyle = '#ffc928'; c.fillText(s, W / 2, H * 0.42);
          c.restore();
        }
        // sudden death: first 'Tijd!' for 1 s, then a big banner for 2 s
        if (g.sdT > 130 && !g.ended) {
          c.save(); c.font = '900 ' + Math.round(H * 0.1) + 'px system-ui,sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 7; c.strokeStyle = '#1a1030';
          c.strokeText('Tijd!', W / 2, H * 0.4); c.fillStyle = '#fff'; c.fillText('Tijd!', W / 2, H * 0.4); c.restore();
        } else if (g.sdT > 0 && !g.ended) {
          const k = Math.min(1, (130 - g.sdT) / 10), al = Math.min(1, g.sdT / 25);
          c.save(); c.globalAlpha = al;
          let fsz = Math.round(H * 0.11 * (0.8 + 0.2 * k)); c.font = '900 ' + fsz + 'px system-ui,sans-serif';
          while (fsz > 14 && c.measureText('BESLISSENDE KLAP!').width > W * 0.9) { fsz -= 2; c.font = '900 ' + fsz + 'px system-ui,sans-serif'; }
          c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 8; c.strokeStyle = '#1a1030';
          c.strokeText('BESLISSENDE KLAP!', W / 2, H * 0.36); c.fillStyle = '#ff4d3a'; c.fillText('BESLISSENDE KLAP!', W / 2, H * 0.36);
          c.font = '800 ' + Math.max(12, Math.round(fsz * 0.3)) + 'px system-ui,sans-serif'; c.lineWidth = 5;
          const sub = '1 leven, 300% schade. Wie eraf vliegt, verliest.';
          c.strokeText(sub, W / 2, H * 0.36 + fsz * 0.72); c.fillStyle = '#fff'; c.fillText(sub, W / 2, H * 0.36 + fsz * 0.72);
          c.restore();
        }
        if (g.ended) {
          const r = g.result || {}, win = !r.draw && r.rank && g.fighters.find((f) => f.id === r.rank[0]);
          // time up: first 'Tijd!' for 60 frames, then who won
          const timeT = r.time && endCine && endCine.t > 90;
          const s = timeT ? 'Tijd!' : g.teams && r.team >= 0 ? TEAM_NAME[r.team] + ' wint!' : r.draw || (g.teams && r.rank) ? 'Gelijkspel!' : win ? win.name.replace(' (bot)', '') + ' wint!' : 'Klaar!';
          c.save(); let fsz = Math.round(H * 0.1); c.font = '900 ' + fsz + 'px system-ui,sans-serif';
          while (fsz > 14 && c.measureText(s).width > W * 0.9) { fsz -= 2; c.font = '900 ' + fsz + 'px system-ui,sans-serif'; }
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.lineWidth = 7; c.strokeStyle = '#1a1030'; c.strokeText(s, W / 2, H * 0.4); c.fillStyle = '#fff'; c.fillText(s, W / 2, H * 0.4); c.restore();
        }
      }
      function draw(dt) {
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        const g = G;
        if (!g || screen === 'menu' || screen === 'lobby') {
          drawBackdrop(null);
          c.fillStyle = 'rgba(8,10,20,.35)'; c.fillRect(0, 0, W, H);
          return;
        }
        updateCam(g, dt);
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
          if (it.id === hintIt) keyBadge(it.x, it.y - 52 + bob, keyLabel('KeyH'), 'pakken');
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
          // hit and frozen in hitstop (also a predicted hit on someone else's fighter): a short shake, so the hit reads at once
          const hitT = f.local ? (f.freeze > 0 && f.stun > 0 && f.flash > 0) : f.holdR > 0;
          if (hitT && fxOn()) { c.save(); c.translate((tick & 2 ? 1 : -1) * 3, 0); drawFighter(c, f, tick, fighterPhoto(f)); c.restore(); }
          else drawFighter(c, f, tick, fighterPhoto(f));
          if (f.shield) { c.save(); c.strokeStyle = 'rgba(80,170,255,.9)'; c.fillStyle = 'rgba(80,170,255,.15)'; c.lineWidth = 4; c.beginPath(); c.arc(f.x, f.y - 62, 70 + Math.sin(tick * 0.15) * 3, 0, TAU); c.fill(); c.stroke(); c.restore(); }
          if (f.mvKey === 'taunt') {
            const txt = TAUNTS[f.ch] || 'Hé!';
            c.save(); c.font = '800 20px system-ui,sans-serif'; const w = c.measureText(txt).width + 24;
            const bx = f.x - w / 2, by = f.y - 215;
            c.fillStyle = '#fff'; rr(c, bx, by, w, 36, 14); c.fill(); c.beginPath(); c.moveTo(f.x - 8, by + 36); c.lineTo(f.x, by + 50); c.lineTo(f.x + 8, by + 36); c.fill();
            c.fillStyle = '#1a1030'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, f.x, by + 18); c.restore();
          }
          // name tag (in danger: a pulsing damage-colour outline); yours has your air actions and dodge under it
          const u = 1 / cam.z, mine = f.id === me.id, tagY = f.y - 156 - (mine ? 12 * u : 0);
          c.font = '700 ' + Math.round(Math.max(15, 12 * u)) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom';
          const nm = mine ? 'Jij' : f.name.replace(' (bot)', '');
          if (f.dmg >= DANGER) { c.globalAlpha = fxOn() ? 0.55 + 0.45 * Math.sin(tick * 0.25) : 1; c.lineWidth = 9 * Math.max(1, u * 0.8); c.strokeStyle = dmgCol(f.dmg); c.lineJoin = 'round'; c.strokeText(nm, f.x, tagY); c.globalAlpha = 1; }
          c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText(nm, f.x, tagY); c.fillStyle = g.teams ? TEAM_COL[f.team] : chr(f).head; c.fillText(nm, f.x, tagY);
          if (mine && !g.ended) ownPips(f, tagY + 6 * u, u);
          if (f.code === 8) { c.strokeStyle = '#ffc928'; c.lineWidth = 3; c.beginPath(); c.arc(f.x, f.y - 60, 50 + Math.sin(tick) * 4, 0, TAU); c.stroke(); }
        }
        if (g.training && showBoxes) drawBoxes(g);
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
            c.save(); c.translate(e.x, e.y); c.rotate(e.a); c.globalCompositeOperation = 'lighter'; c.globalAlpha = k * (fxOn() ? 1 : 0.4);
            let gr = c.createLinearGradient(0, 0, 1500, 0); gr.addColorStop(0, e.col); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr;
            c.beginPath(); c.moveTo(-60, 0); c.lineTo(1500, -280 * k); c.lineTo(1500, 280 * k); c.closePath(); c.fill();
            gr = c.createLinearGradient(0, 0, 1500, 0); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr;
            c.beginPath(); c.moveTo(-30, 0); c.lineTo(1500, -70 * k); c.lineTo(1500, 70 * k); c.closePath(); c.fill();
            const rg = c.createRadialGradient(0, 0, 0, 0, 0, 260); rg.addColorStop(0, 'rgba(255,255,255,.9)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = rg; c.fillRect(-260, -260, 520, 520);
            c.restore();
          }
          else if (e.k === 'wave') { const k = 1 - e.life / 30; c.globalAlpha = e.life / 30; c.strokeStyle = e.col; c.lineWidth = 14 * (1 - k) + 2; c.beginPath(); c.ellipse(e.x, e.y, 40 + e.r * k * 1.3, 12 + e.r * k * 0.25, 0, 0, TAU); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); }
          else if (e.k === 'koh') {
            // KO confirm: big white star with radial ink lines
            const k = e.life / e.max, r = 70 + (1 - k) * 60;
            c.globalAlpha = Math.min(1, k * 1.6); c.strokeStyle = INK; c.lineCap = 'round';
            for (let i = 0; i < 14; i++) { const an = e.a + i * TAU / 14, r0 = r * 0.75, r1 = r * (1.5 + (i % 2) * 0.35); c.lineWidth = 7 - (i % 2) * 3; c.beginPath(); c.moveTo(e.x + Math.cos(an) * r0, e.y + Math.sin(an) * r0); c.lineTo(e.x + Math.cos(an) * r1, e.y + Math.sin(an) * r1); c.stroke(); }
            star(e.x, e.y, r, r * 0.38, 8, e.a); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 5; c.stroke();
            star(e.x, e.y, r * 0.5, r * 0.2, 8, e.a + 0.2); c.fillStyle = '#ffe45c'; c.fill();
          }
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
        // off-screen bubbles: damage-colour ring, an arrow towards the fighter, a red pulse near a blast line
        for (const f of g.fighters) {
          if (f.dead || f.out || f.gone) continue;
          const sx = (f.x - cam.x) * cam.z + W / 2, sy = (f.y - 60 - cam.y) * cam.z + H / 2;
          if (sx > 0 && sx < W && sy > 0 && sy < H) continue;
          const R = 30, px = Math.max(R + 14, Math.min(W - R - 14, sx)), py = Math.max(R + 14, Math.min(H - 104, sy));
          const b = g.st.blast, near = Math.min(f.x - b.l, b.r - f.x, f.y - b.t, b.b - f.y) < 250;
          if (near) {
            const k = fxOn() ? (tick % 40) / 40 : 0.35;
            c.globalAlpha = fxOn() ? 0.85 * (1 - k) : 0.7; c.strokeStyle = '#ff2a2a'; c.lineWidth = 5; c.beginPath(); c.arc(px, py, R + 5 + k * 16, 0, TAU); c.stroke(); c.globalAlpha = 1;
          }
          const an = Math.atan2(sy - py, sx - px);
          c.save(); c.translate(px, py); c.rotate(an);
          c.beginPath(); c.moveTo(R + 13, 0); c.lineTo(R - 1, -9); c.lineTo(R - 1, 9); c.closePath(); c.fillStyle = dmgCol(f.dmg); c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
          c.restore();
          c.fillStyle = 'rgba(10,12,24,.78)'; c.beginPath(); c.arc(px, py, R, 0, TAU); c.fill();
          c.strokeStyle = dmgCol(f.dmg); c.lineWidth = 4; c.stroke();
          headIcon(f, px, py, 20);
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
          const txt = cine.name.toUpperCase() + ' · ' + cine.ult.toUpperCase() + '!';
          let fsz = Math.round(Math.min(46, W / 16));
          c.font = '900 ' + fsz + 'px system-ui,sans-serif';
          while (fsz > 12 && c.measureText(txt).width + 12 > W * 0.9) { fsz -= 2; c.font = '900 ' + fsz + 'px system-ui,sans-serif'; }
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.lineWidth = Math.max(3, fsz / 7); c.strokeStyle = '#120a20';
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
      function fillPortraits(size, inside) {
        (inside || ov).querySelectorAll('[data-pt]').forEach((s) => {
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
      // stat bars for the fighter card (0-1, derived from CHARS and the weapon kit)
      const STATS = [
        ['Snelheid', (c) => (c.spd - 4) / 4.2],
        ['Gewicht', (c) => (c.weight - 0.8) / 0.5],
        ['Bereik', (c, k) => (c.reach * (WEAPONS[KITS[k][0]].reach + WEAPONS[KITS[k][1]].reach) / 2 - 0.9) / 0.6],
        ['Kracht', (c) => (c.power - 0.8) / 0.45],
        ['Luchtacties', (c) => c.jumps / 2.2 + (0.66 - c.grav) * 1.2],
      ];
      function charCard(k) {
        const ch = CHARS[k], d = ch.desc, i = d.indexOf('Signature: '), sig = (i >= 0 ? d.slice(i + 11) : d).replace(/^[^,]*,\s*/, '');
        return '<div class="kk-card-h"><b>' + ch.name + '</b><span>' + ch.title + '</span></div><div class="kk-stats">' +
          STATS.map(([n, fn]) => '<span>' + n + '</span><i><s style="width:' + Math.round(Math.max(0.08, Math.min(1, fn(ch, k))) * 100) + '%"></s></i>').join('') + '</div>' +
          '<p class="kk-sig"><b>' + SIG_NAMES[ch.special] + '</b>: ' + P.esc(sig) + '</p>' + careerHtml(k);
      }
      function offSummary() {
        const st = offline.stage === 'random' ? 'Willekeurige arena' : (STAGES[offline.stage] || STAGES.zaal).name;
        return offline.bots + ' bot' + (offline.bots > 1 ? 's' : '') + ' · ' + LV_NAME[offline.lv] + ' · ' + st + (offline.rules === 'chaos' ? ' · Chaos' : '') + (offline.teams && offline.bots >= 2 ? ' · Teams' : '');
      }
      function saveOff() {
        const v = (id) => { const e = ov.querySelector('#' + id); return e ? e.value : null; };
        if (v('kkBots') == null) return;
        offline.bots = +v('kkBots'); offline.lv = +v('kkLv'); offline.stage = v('kkSt'); offline.stocks = +v('kkSk'); offline.teams = +v('kkTm'); offline.rules = v('kkRu');
        localStorage.setItem('pz:knok:off', JSON.stringify(offline));
        const h = ov.querySelector('#kkLvH'); if (h) h.textContent = LV_HINT[offline.lv] || '';
        const sm = ov.querySelector('#kkSum'); if (sm) sm.textContent = offSummary();
      }
      function pickChar(dir) {
        const k = CHAR_KEYS[(CHAR_KEYS.indexOf(myChar) + dir + CHAR_KEYS.length) % CHAR_KEYS.length];
        const b = ov.querySelector('[data-ch="' + k + '"]');
        if (b) b.click();
      }
      function renderMenu() {
        screen = 'menu'; G = null; ov.hidden = false; ovMode = 'menu'; paused = false;
        const canOnline = !!(ctx.online && P.net && P.net.available());
        const lastRoom = localStorage.getItem('pz:knok:room') || 'kantoor';
        const kc = (codes, t) => '<span>' + codes.map((k) => '<kbd>' + keyLabel(k) + '</kbd>').join('') + ' ' + t + '</span>';
        const daily = dailyCfg(P.today()), dag = dagStatus();
        ov.innerHTML = '<div class="kk-panel kk-menu">' +
          '<div class="kk-head"><h2>Kies je vechter</h2><span class="kk-mut">Spelen als <b>' + P.esc(me.name) + '</b>' + (canOnline && !me.loggedIn ? ' · <a href="#" id="kkLogin">log in</a>' : '') + '</span></div>' +
          (localStorage.getItem('pz:knok:train') ? '' : '<div class="kk-ban"><span><b>Nieuw?</b> Doe eerst de training (2 minuten).</span><button type="button" id="kkBan">Start training <kbd>T</kbd></button></div>') +
          '<div class="kk-pick"><div><div class="kk-strip" aria-label="Kies je vechter met ← en →">' + CHAR_KEYS.map((k) => '<button type="button" class="kk-ch" data-ch="' + k + '" aria-pressed="' + (k === myChar) + '" title="' + CHARS[k].name + ', ' + CHARS[k].title + '. Wapens: ' + KITS[k].map((w) => WEAPONS[w].name).join(' en ') + '" style="--cc:' + CHARS[k].body + '"><span class="kk-pt" data-pt="' + k + '" data-me="1"></span><b>' + CHARS[k].name + '</b></button>').join('') + '</div>' +
          '<p class="kk-mut kk-pickh"><kbd>←</kbd><kbd>→</kbd> kies je vechter' + (me.photo ? ' · <label class="kk-check"><input type="checkbox" id="kkPh"' + (usePhoto ? ' checked' : '') + '> mijn foto als hoofd</label>' : '') + '</p></div>' +
          '<div class="kk-card" id="kkCard">' + charCard(myChar) + '</div></div>' +
          '<div class="kk-tiles">' +
          '<button type="button" class="kk-tile go" id="kkOff"><b>Snel spel</b><small id="kkSum">' + offSummary() + '</small><kbd>Enter</kbd></button>' +
          '<button type="button" class="kk-tile dag' + (dag.done ? ' done' : '') + '" id="kkDag" title="' + P.esc(dailyDesc(daily)) + '"><b>Opdracht van vandaag</b><small>' + (dag.done ? 'Opdracht voltooid · ' + dag.reeks + (dag.reeks === 1 ? ' dag' : ' dagen') + ' op rij' : P.esc(dailyDesc(daily)) + (dag.reeks ? ' · reeks ' + dag.reeks : '')) + '</small><kbd>V</kbd></button>' +
          '<button type="button" class="kk-tile" id="kkTrain"><b>Trainen</b><small>Oefenpop en frame data</small><kbd>T</kbd></button>' +
          (canOnline ? '<div class="kk-tile kk-on"><b>Online met collega’s</b><span class="kk-onr"><kbd>O</kbd><input id="kkRoom" maxlength="16" value="' + P.esc(lastRoom) + '" autocomplete="off" aria-label="Kamernaam"><button type="button" class="btn primary" id="kkOn">Kamer in</button></span></div>'
            : '<div class="kk-tile kk-on off"><b>Online met collega’s</b><small>Werkt op de bedrijfssite met de online ranglijst.</small></div>') +
          '<button type="button" class="kk-tile" id="kkSet"><b>Instellingen</b><small>Geluid en effecten</small></button>' +
          '</div>' +
          '<details class="kk-more"' + (localStorage.getItem('pz:knok:more') === '1' ? ' open' : '') + '><summary>Potje aanpassen</summary><div class="kk-form kk-form3">' +
          '<label>Bots<select id="kkBots">' + [1, 2, 3, 4, 5].map((n) => opt(n, offline.bots, n)).join('') + '</select></label>' +
          '<label>Niveau<select id="kkLv">' + lvOpts(offline.lv) + '</select></label>' +
          '<label>Arena<select id="kkSt">' + stageOpts(offline.stage) + '</select></label>' +
          '<label>Levens<select id="kkSk">' + [1, 2, 3, 4, 5].map((n) => opt(n, offline.stocks, n)).join('') + '</select></label>' +
          '<label>Modus<select id="kkTm">' + opt(0, offline.teams, 'Ieder voor zich') + opt(1, offline.teams, 'Teams (rood/blauw)') + '</select></label>' +
          '<label>Regels<select id="kkRu">' + opt('klassiek', offline.rules, 'Klassiek: wapens + gadgets') + opt('chaos', offline.rules, 'Chaos: + ultimates & power-ups') + '</select></label></div>' +
          '<p class="kk-mut" id="kkLvH">' + LV_HINT[offline.lv] + '</p></details>' +
          '<div class="kk-kc">' + kc(['KeyA', 'KeyD'], 'lopen') + kc(['KeyW', 'Space'], 'springen') + kc(['KeyJ'], 'licht') + kc(['KeyK'], 'zwaar, vasthouden') +
          kc(['KeyL'], 'ontwijken') + kc(['KeyH'], 'pak / gooi') + kc(['KeyS'], 'snel vallen') + kc(['Escape'], 'pauze') + '</div>' +
          '</div>';
        fillPortraits(64);
        bindChars(() => { ov.querySelector('#kkCard').innerHTML = charCard(myChar); fillPortraits(64); });
        // a control used with the mouse gives Enter / arrows back to the menu (keyboard users keep the focus)
        let ptrT = -1e9;
        const release = (el) => { if (performance.now() - ptrT < 8000) setTimeout(() => { if (document.activeElement === el) el.blur(); }, 0); };
        ov.onpointerdown = () => { ptrT = performance.now(); };
        ov.onclick = (e) => { const b = e.target.closest('button, summary'); if (b) SND.tick(); if (b && b.tagName === 'SUMMARY' && e.detail > 0) release(b); };
        const ph = ov.querySelector('#kkPh');
        if (ph) ph.onchange = () => { usePhoto = ph.checked; localStorage.setItem('pz:knok:photo', usePhoto ? '1' : '0'); fillPortraits(64); release(ph); };
        ov.querySelectorAll('select').forEach((s) => (s.onchange = () => { saveOff(); release(s); }));
        ov.querySelector('.kk-more').ontoggle = (e) => localStorage.setItem('pz:knok:more', e.target.open ? '1' : '0');
        ov.querySelector('#kkOff').onclick = quickPlay;
        ov.querySelector('#kkTrain').onclick = startTraining;
        ov.querySelector('#kkDag').onclick = () => startDaily();
        ov.querySelector('#kkSet').onclick = openSettings;
        const ban = ov.querySelector('#kkBan');
        if (ban) ban.onclick = startTraining;
        const on = ov.querySelector('#kkOn');
        if (on) {
          const go = () => { if (screen !== 'menu') return; const code = (ov.querySelector('#kkRoom').value || 'kantoor').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16) || 'kantoor'; localStorage.setItem('pz:knok:room', code); joinRoom(code); };
          on.onclick = go;
          ov.querySelector('#kkRoom').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } else if (e.key === 'Escape') e.target.blur(); };
        }
        const lg = ov.querySelector('#kkLogin');
        if (lg) lg.onclick = (e) => { e.preventDefault(); ctx.login(); };
      }
      // the lobby: the layout (selects, fighter grid) is only rebuilt when the settings change, so an open dropdown stays
      // open when someone joins or picks another fighter; the player list and the start button update on their own
      let lobbyKey = null;
      function lobbyState(p) {
        if (p.s === 'match') return ['in potje', ''];
        if (p.s === 'results') return p.r === 1 || rm.set.has(p.id) ? ['wil revanche', 'ok'] : ['bij de uitslag', ''];
        return ['klaar', 'ok'];
      }
      function renderPlayers() {
        const ul = ov.querySelector('.kk-pl');
        if (!ul) return;
        const host = hostOf(), players = peers.filter((p) => p.n);
        const rows = players.map((p) => {
          const ch = CHARS[p.c] || CHARS.daniel, [st, cls] = lobbyState(p.self ? Object.assign({}, p, { s: 'lobby' }) : p);
          return '<li style="--cc:' + ch.body + '"><span class="kk-pt" data-pt="' + (CHARS[p.c] ? p.c : 'daniel') + '" data-uid="' + (p.ph ? (p.self ? 'me' : P.esc(p.u || '')) : '') + '"></span><span><b>' + P.esc(p.n) + (p.self ? ' (jij)' : '') + '</b><small>' + ch.name + (p.id === (host && host.id) ? ' · host' : '') + (!p.self ? ' · ' + (p.p2p ? 'direct verbonden' : 'via server') : '') + '</small></span><em class="kk-st ' + cls + '">' + st + '</em></li>';
        }).join('') + (hostCfg.bots ? '<li class="kk-botrow"><span><b>+ ' + hostCfg.bots + ' bot' + (hostCfg.bots > 1 ? 's' : '') + '</b><small>Niveau: ' + (LV_NAME[hostCfg.lv] || LV_NAME[2]) + '</small></span></li>' : '');
        ul.innerHTML = rows;
        fillPortraits(60, ul);
        const total = players.filter((p) => p.self || p.s !== 'match').length + hostCfg.bots;
        const lc = ov.querySelector('#kkLc');
        if (lc) lc.textContent = roomStatus === 'online' ? players.length + ' in de kamer' : roomStatus === 'fout' ? 'Kan de kamer niet openen' : 'Verbinden…';
        const sb = ov.querySelector('#kkStart');
        if (sb) { sb.disabled = total < 2; sb.textContent = 'Start potje (' + Math.min(MAX_FIGHTERS, total) + ' vechters)'; }
        const lh = ov.querySelector('#kkLh');
        if (lh) lh.textContent = total < 2 ? 'Wacht op collega’s of zet een bot erbij.' : total > MAX_FIGHTERS ? 'Maximaal ' + MAX_FIGHTERS + ' vechters per potje.' : '';
      }
      function renderLobby() {
        if (screen !== 'lobby') return;
        if (ovMode === 'settings') return; // repainted when the settings close
        const host = hostOf(), amHost = isRoomHost();
        const busy = peers.some((p) => p.s === 'match' && p.cfg);
        const key = JSON.stringify([amHost, hostCfg, amHost ? 0 : [busy, host && host.n], myChar, usePhoto, roomCode]);
        if (key === lobbyKey && ovMode === 'lobby' && !ov.hidden && ov.querySelector('.kk-pl')) { renderPlayers(); return; }
        const foc = document.activeElement && ov.contains(document.activeElement) && document.activeElement.id;
        lobbyKey = key;
        ov.hidden = false; ovMode = 'lobby'; ov.onclick = null;
        ov.innerHTML = '<div class="kk-panel">' +
          '<div class="kk-head"><h2>Kamer “' + P.esc(roomCode) + '”</h2><span class="kk-mut" id="kkLc"></span></div>' +
          '<div class="kk-lobby"><div><h3>Spelers</h3><ul class="kk-pl"></ul>' +
          (amHost ? '<div class="kk-form">' +
            '<label>Bots erbij<select id="kkHB">' + [0, 1, 2, 3, 4, 5].map((n) => opt(n, hostCfg.bots, n)).join('') + '</select></label>' +
            '<label>Niveau<select id="kkHL">' + lvOpts(hostCfg.lv) + '</select></label>' +
            '<label>Arena<select id="kkHS">' + stageOpts(hostCfg.stage) + '</select></label>' +
            '<label>Levens<select id="kkHK">' + [1, 2, 3, 4, 5].map((n) => opt(n, hostCfg.stocks, n)).join('') + '</select></label>' +
            '<label>Modus<select id="kkHT">' + opt(0, hostCfg.teams, 'Ieder voor zich') + opt(1, hostCfg.teams, 'Teams (rood/blauw)') + '</select></label>' +
            '<label>Regels<select id="kkHR">' + opt('klassiek', hostCfg.rules, 'Klassiek: wapens + gadgets') + opt('chaos', hostCfg.rules, 'Chaos: + ultimates & power-ups') + '</select></label></div>' +
            (hostCfg.bots ? '<p class="kk-mut">' + (LV_HINT[hostCfg.lv] || '') + '</p>' : '') +
            '<div class="kk-row"><button class="btn primary" id="kkStart">Start potje</button><button class="btn" id="kkLeave">Kamer uit</button></div>' +
            '<p class="kk-mut" id="kkLh"></p>'
            : '<p class="kk-mut">' + (busy ? 'Er loopt nog een potje. Je doet mee met het volgende.' : 'Wachten tot ' + P.esc(host ? host.n : 'de host') + ' het potje start… (arena: ' + (hostCfg.stage === 'random' ? 'willekeurig' : (STAGES[hostCfg.stage] || STAGES.zaal).name) + ', ' + hostCfg.stocks + ' levens' + (hostCfg.teams ? ', teams' : '') + (hostCfg.rules === 'chaos' ? ', chaos' : ', klassiek') + (hostCfg.bots ? ', ' + hostCfg.bots + ' bot' + (hostCfg.bots > 1 ? 's' : '') + ' (' + (LV_NAME[hostCfg.lv] || LV_NAME[2]).toLowerCase() + ')' : '') + ')') + '</p><div class="kk-row"><button class="btn" id="kkLeave">Kamer uit</button></div>') +
          '</div><div><h3>Jouw vechter</h3>' + charGrid(true) + (me.photo ? '<label class="kk-check"><input type="checkbox" id="kkPh"' + (usePhoto ? ' checked' : '') + '> Mijn profielfoto als hoofd</label>' : '') + '</div></div></div>';
        fillPortraits(60);
        renderPlayers();
        bindChars(() => { room && room.setMeta(metaNow()); renderLobby(); });
        const ph = ov.querySelector('#kkPh');
        if (ph) ph.onchange = () => { usePhoto = ph.checked; localStorage.setItem('pz:knok:photo', usePhoto ? '1' : '0'); room && room.setMeta(metaNow()); renderLobby(); };
        ov.querySelector('#kkLeave').onclick = () => { leaveRoom(); renderMenu(); };
        if (amHost) {
          const upd = () => { hostCfg = { bots: +ov.querySelector('#kkHB').value, lv: +ov.querySelector('#kkHL').value, stage: ov.querySelector('#kkHS').value, stocks: +ov.querySelector('#kkHK').value, teams: +ov.querySelector('#kkHT').value, rules: ov.querySelector('#kkHR').value }; room.setMeta(metaNow()); renderLobby(); };
          ov.querySelectorAll('select').forEach((s) => (s.onchange = upd));
          ov.querySelector('#kkStart').onclick = hostStart;
        }
        if (foc) { const e = ov.querySelector('#' + foc); if (e && !P.isModalOpen()) e.focus({ preventScroll: true }); } // keep the focus on the same control
      }
      // awards for the results screen (computed locally; online the host's numbers where it has them)
      function awards(g, res, order) {
        const out = [], val = (m, f) => m(f) || 0;
        const best = (m, low) => { let b = null; for (const f of order) { const v = val(m, f); if (b === null || (low ? v < val(m, b) : v > val(m, b))) b = f; } return b; };
        const nm = (f) => P.esc(f.id === me.id ? 'Jij' : f.name.replace(' (bot)', ''));
        const dmgOf = (f) => (res.dmg ? res.dmg[f.id] | 0 : Math.round(f.dmgDone));
        const fallsOf = (f) => (res.falls ? res.falls[f.id] | 0 : f.falls);
        const comboOf = (f) => Math.max(f.maxCombo | 0, res.combo ? res.combo[f.id] | 0 : 0);
        let f = best(dmgOf); if (f && dmgOf(f) > 0) out.push(['Sloopkogel', nm(f), dmgOf(f) + '% schade uitgedeeld']);
        f = best(fallsOf, true); if (f) out.push(['Taai', nm(f), fallsOf(f) ? fallsOf(f) + '× gevallen' : 'nooit gevallen']);
        f = best(comboOf); if (f && comboOf(f) >= 2) out.push(['Combokoning', nm(f), comboOf(f) + ' hits achter elkaar']);
        f = best((x) => x.maxKb); if (f && f.maxKb > 0) out.push(['Verste klap', nm(f), 'lanceerkracht ' + Math.round(f.maxKb)]);
        return out;
      }
      function showResults(sc, outcome) {
        if (!G) return;
        screen = 'results'; ovMode = 'results'; lastRes = [sc, outcome]; resAt = performance.now(); paused = false;
        const g = G, res = g.result || {};
        const score = sc ? sc.score : 0;
        const order = (res.rank || []).map((id) => g.fighters.find((f) => f.id === id)).filter(Boolean);
        const win = res.draw ? null : order[0];
        ov.hidden = false;
        const title = g.teams && res.team >= 0 ? TEAM_NAME[res.team] + ' wint!' : g.teams || res.draw ? 'Gelijkspel!' : win ? P.esc(win.id === me.id ? 'Jij wint!' : win.name.replace(' (bot)', '') + ' wint!') : 'Uitslag';
        const uidOf = (f) => (f.bot || !f.ph ? '' : f.id === me.id ? 'me' : P.esc(f.uid || ''));
        const pod = [[order[1], 2], [order[0], 1], [order[2], 3]].map(([f, n]) => f
          ? '<div class="kk-pod p' + n + '" style="--cc:' + (g.teams ? TEAM_COL[f.team] : chr(f).body) + '">' + (n === 1 && !g.teams && !res.draw ? '<div class="kk-bub">' + P.esc(TAUNTS[f.ch] || 'Hé!') + '</div>' : '') +
            '<span class="kk-pt" data-pt="' + f.ch + '" data-uid="' + uidOf(f) + '"></span><b>' + P.esc(f.id === me.id ? 'Jij' : f.name.replace(' (bot)', '')) + '</b><i>' + n + '</i></div>'
          : '<div class="kk-pod empty"></div>').join('');
        const aw = awards(g, res, order);
        const off = g.offline;
        // the score and how it was made (the terms add up to it)
        const brk = sc ? '<p class="kk-brk">' + sc.terms.map(([t, v]) => P.esc(t) + ' <b>+' + P.fmtNum(v) + '</b>').join(' · ') + ' = <b>' + P.fmtNum(score) + '</b></p>' +
          (sc.forfeit ? '<p class="kk-mut kk-ff">Je tegenstander is vertrokken: geen winstbonus.</p>' : sc.draw ? '<p class="kk-mut kk-ff">Gelijkspel: geen winstbonus.</p>' : '') : '';
        const amRoomHost = isRoomHost();
        ov.innerHTML = '<div class="kk-panel kk-results"><h2>' + title + '</h2><div class="kk-rgrid"><div><div class="kk-podium">' + pod + '</div>' +
          (aw.length ? '<div class="kk-aw">' + aw.map(([t, who, v]) => '<div><b>' + t + '</b><span>' + who + '</span><small>' + v + '</small></div>').join('') + '</div>' : '') + '</div><div>' +
          '<table class="kk-res"><thead><tr><th>#</th><th>Speler</th><th>KO’s</th><th>Gevallen</th><th>Schade</th></tr></thead><tbody>' +
          order.map((f, i) => '<tr' + (f.id === me.id ? ' class="me"' : '') + '><td>' + (i + 1) + '</td><td><span class="kk-dot" style="background:' + (g.teams ? TEAM_COL[f.team] : chr(f).body) + '"></span>' + P.esc(f.name) + '</td><td>' + ((res.kos && res.kos[f.id]) | 0) + '</td><td>' + ((res.falls && res.falls[f.id]) | 0) + '</td><td>' + ((res.dmg && res.dmg[f.id]) | 0) + '</td></tr>').join('') + '</tbody></table>' +
          (sc ? '<p class="kk-score">Score: <b>' + P.fmtNum(score) + '</b>' + (outcome && outcome.record && score > 0 ? ' · <span class="kk-rec">Nieuw record!</span>' : outcome ? ' · record ' + P.fmtNum(outcome.best) : '') + '</p>' + brk : '') +
          '<p class="kk-mut">Kantoorrecord: ' + P.fmtNum(ctx.officeBest()) + '</p>' +
          '<div class="kk-row">' + (off ? '<button class="btn primary" data-a="again" data-primary>' + (g.daily ? 'Opdracht opnieuw' : 'Nog een keer') + ' <kbd>spatie</kbd></button><button class="btn" data-a="menu">Menu <kbd>M</kbd></button>'
            : '<button class="btn primary" data-a="rm" data-primary>' + (amRoomHost ? 'Revanche starten ' : 'Revanche! ') + '<kbd>spatie</kbd></button><button class="btn" data-a="lobby">Naar de kamer</button><button class="btn" data-a="quit">Kamer uit</button>') + '</div>' +
          (off ? '' : '<p class="kk-mut kk-rmi" id="kkRmI"></p>') + '</div></div></div>';
        fillPortraits(72);
        ov.onclick = (e) => {
          const a = e.target.closest('[data-a]'); if (!a || screen !== 'results') return;
          const k = a.dataset.a;
          SND.tick();
          if (k === 'again') { if (g.daily) startDaily(true); else startOffline(); }
          else if (k === 'menu') renderMenu();
          else if (k === 'rm') {
            if (isRoomHost()) { if (!hostStart()) rmTick(); }
            else if (!rm.me && room) { rm.me = true; send('rm', {}); room.setMeta(metaNow()); rmTick(); }
          }
          else if (k === 'lobby') { if (isRoomHost() && room) send('back', {}); toLobby(); } // the host takes everyone back
          else if (k === 'quit') { leaveRoom(); renderMenu(); }
        };
        const pb = ov.querySelector('[data-primary]');
        if (pb && !P.isModalOpen()) pb.focus({ preventScroll: true });
        if (room) { if (rm.res !== g.result) { rm.res = g.result; rm.at = performance.now(); } room.setMeta(metaNow()); rmTick(); }
      }

      renderMenu();
      raf = requestAnimationFrame(frame);
      // test hook
      cv.__knok = { get G() { return G; }, get screen() { return screen; }, step: (n) => { for (let i = 0; i < n; i++) step(); }, keys, pressed, peers: () => peers, room: () => room,
        get flashA() { return flashA; }, get punch() { return punch; }, get slowT() { return slowT; }, get cine() { return cine; },
        // P3: training room, settings, sound and hints (tests)
        get training() { const g = G; if (!g || !g.training) return null; const pop = popOf(g); return { pop, get mode() { return pop && pop.dummy; }, set mode(m) { if (pop && DUMMY_MODES.includes(m)) { pop.dummy = m; pop.ai = null; } }, boxes: showBoxes, fd, combo: tCombo, leer: leer.bits, key: (code) => trainKey(code), fdOf: (key) => fdOf(g.fighters.find((f) => f.id === me.id), key) }; },
        // P4: online, score, sudden death, daily challenge (tests)
        get lastScore() { return lastScore; }, get fx() { return fx; }, daily: (date) => dailyCfg(date || P.today()), startDaily: () => startDaily(), dag: () => dagStatus(), stats: () => statsAll(),
        net, rm, matchHost: () => matchHostOf(), isHost: () => isHost(), sudden: (ids) => G && startSudden(G, ids || G.fighters.map((f) => f.id)),
        get paused() { return paused; }, get ovMode() { return ovMode; }, render(n) { for (let i = 0; i < (n || 1); i++) { presTimers(1); draw(1 / 60); } }, get hintShown() { return hintShown; }, get hintIt() { return hintIt; }, get pipFlash() { return pipFlash; }, cineFor: (f) => startCine(f), set: () => Object.assign({}, set), snd: SND, keyLabel, startTraining: () => startTraining(),
        // shared helpers for the bots (P2), the training room (P3) and net prediction (P4)
        dbg: { MOVES, MOVE_KEYS, CHARS, STAGES, WEAPONS, BOT, LV_NAME, launchOf, simLaunch, willKO, AIRN, DANGER, hitstop, groundBelow,
          newMatch(cfg) { cfg.roster.forEach((r) => { r.owner = me.id; }); cfg.offline = true; G = makeMatch(cfg); beginMatch(); return G; },
          // bot brain: perception, move choice and DI, for tests
          seen: (f, d) => seen(G, f, d), perceive: () => perceive(G), isOff: (f) => isOff(G, f, f.ground), bestDI: (b) => bestDI(G, b), sureKO: (t, h) => sureKO(G, t, h),
          botPick(b, t, full) { perceive(G); const P = BOT[b.lv] || BOT[2]; const ai = b.ai || (botInput(G, b), b.ai); const e = bestMove(G, b, P, ai, t, seen(G, t, P.track), !!b.ground); return e ? (full ? { key: e.key, ko: e.ko } : e.key) : null; },
          setBotHook(fn) { botHook = fn || null; }, setBotProf(arr) { botProf = arr || null; } } };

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
.pz-knok .kk-tools{position:absolute;right:8px;top:8px;z-index:3;display:flex;gap:6px}
.pz-knok .kk-tools button{width:32px;height:32px;border-radius:50%;border:0;background:rgba(10,12,24,.62);color:#fff;font-size:15px;cursor:pointer;line-height:32px;padding:0;display:grid;place-items:center}
.pz-knok .kk-tools button:hover{background:rgba(10,12,24,.86)}
.pz-knok .kk-tools svg{width:19px;height:19px}
.pz-knok .kk-ov{position:absolute;inset:0;overflow:auto;display:flex;align-items:flex-start;justify-content:center;padding:clamp(8px,2vw,22px);background:rgba(8,10,22,.35);container-type:inline-size}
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
.pz-knok .kk-panel>h2{padding-right:64px}
.pz-knok kbd{display:inline-block;min-width:1.5em;padding:0 5px;margin:0 2px;border:1px solid var(--line);border-bottom-width:2px;border-radius:5px;background:var(--card);color:var(--ink);font:700 .7rem/1.45 system-ui,sans-serif;text-align:center;vertical-align:1px}
.pz-knok .btn kbd{background:rgba(255,255,255,.2);border-color:rgba(255,255,255,.35);color:inherit;margin-left:6px}
.pz-knok .kk-menu{padding:10px 14px;width:min(100%,940px);display:flex;flex-direction:column}
.pz-knok .kk-menu .kk-head{margin-bottom:5px;padding-right:80px;align-items:center}
.pz-knok .kk-menu .kk-head h2{font-size:.95rem;padding:0}
.pz-knok .kk-menu .kk-head .kk-mut{font-size:.78rem}
.pz-knok .kk-menu .kk-mut{margin:0}
.pz-knok .kk-ban{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:3px 4px 3px 12px;margin:0 0 7px;border-radius:10px;background:color-mix(in srgb,var(--sun,#ffd23f) 26%,var(--card2));border:1px solid color-mix(in srgb,var(--sun,#ffd23f) 55%,var(--line));font-size:.82rem}
.pz-knok .kk-ban button{font:700 .78rem system-ui,sans-serif;padding:3px 6px 3px 10px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer;white-space:nowrap}
.pz-knok .kk-ban button:hover{border-color:var(--ink)}
.pz-knok .kk-pick{display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px;align-items:start}
.pz-knok .kk-strip{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}
.pz-knok .kk-strip .kk-ch{padding:3px 2px 4px;border-radius:10px;gap:0}
.pz-knok .kk-strip .kk-pt canvas{width:64px;height:64px;max-width:100%}
.pz-knok .kk-strip .kk-ch b{font-size:.74rem}
.pz-knok .kk-pickh{font-size:.76rem;margin:5px 0 0;display:flex;align-items:center;gap:3px;flex-wrap:wrap}
.pz-knok .kk-pickh .kk-check{margin:0 0 0 4px;font-size:.76rem;gap:4px}
.pz-knok .kk-card{border:1px solid var(--line);border-radius:12px;background:var(--card2);padding:6px 10px;font-size:.74rem;min-width:0}
.pz-knok .kk-card-h{display:flex;gap:6px;align-items:baseline}.pz-knok .kk-card-h b{font-size:.92rem}.pz-knok .kk-card-h span{color:var(--muted)}
.pz-knok .kk-stats{display:grid;grid-template-columns:auto 1fr;gap:1px 8px;align-items:center;margin:3px 0 4px}
.pz-knok .kk-stats span{color:var(--muted);font-size:.68rem;line-height:1.2}
.pz-knok .kk-stats i{display:block;height:6px;border-radius:3px;background:color-mix(in srgb,var(--ink) 12%,transparent);overflow:hidden}
.pz-knok .kk-stats s{display:block;height:100%;border-radius:3px;background:var(--g,#e0435c)}
.pz-knok .kk-sig{margin:0;line-height:1.3}.pz-knok .kk-sig span{color:var(--muted)}
.pz-knok .kk-tiles{display:grid;grid-template-columns:minmax(min-content,1fr) minmax(min-content,1.35fr) minmax(min-content,.9fr) minmax(min-content,1.25fr) minmax(min-content,.85fr);gap:8px;margin-top:8px}
.pz-knok .kk-tile.dag{border-color:color-mix(in srgb,var(--sun,#ffd23f) 70%,var(--line));background:color-mix(in srgb,var(--sun,#ffd23f) 16%,var(--card2))}
.pz-knok .kk-tile.dag.done{border-color:color-mix(in srgb,var(--good,#2fb36d) 70%,var(--line));background:color-mix(in srgb,var(--good,#2fb36d) 14%,var(--card2))}
.pz-knok .kk-tile.dag.done small{color:var(--ink);font-weight:600}
.pz-knok .kk-car{margin:4px 0 0;font-size:.72rem;color:var(--muted)}
.pz-knok .kk-bdg{display:inline-block;padding:0 6px;border-radius:8px;font-weight:800;font-size:.66rem;color:#2a1600;vertical-align:1px}
.pz-knok .kk-bdg.brons{background:#e0a36a}.pz-knok .kk-bdg.zilver{background:#d5dae6}.pz-knok .kk-bdg.goud{background:#ffd23f}
.pz-knok .kk-brk{margin:2px 0 0;font-size:.74rem;color:var(--muted);line-height:1.35}.pz-knok .kk-brk b{color:var(--ink)}
.pz-knok .kk-ff{margin:2px 0 0;font-size:.78rem;color:var(--hot)}
.pz-knok .kk-rmi{margin:4px 0 0;min-height:1em;font-size:.8rem}
.pz-knok .kk-pl li .kk-st{margin-left:auto;font-style:normal;font-size:.7rem;font-weight:700;padding:1px 7px;border-radius:9px;background:var(--card);color:var(--muted);white-space:nowrap}
.pz-knok .kk-pl li .kk-st.ok{color:#fff;background:var(--good,#2fb36d)}
.pz-knok .kk-pl li.kk-botrow{border-left-style:dashed;border-left-color:var(--muted);padding:6px 10px}
.pz-knok .kk-tile{position:relative;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:1px;min-height:58px;padding:7px 10px;border:1px solid var(--line);border-radius:12px;background:var(--card2);color:var(--ink);font:inherit;text-align:left;cursor:pointer;min-width:0}
.pz-knok button.kk-tile:hover{border-color:color-mix(in srgb,var(--g,#e0435c) 60%,var(--line))}
.pz-knok .kk-tile b{font-size:.88rem;max-width:100%;line-height:1.2}
.pz-knok button.kk-tile b{padding-right:30px}.pz-knok .kk-tile.go b{padding-right:48px}.pz-knok #kkSet b{padding-right:0}
.pz-knok .kk-tile small{color:var(--muted);font-size:.7rem;line-height:1.25}
.pz-knok .kk-tile>kbd{position:absolute;right:8px;top:8px}
.pz-knok .kk-tile.go{background:var(--g,#e0435c);border-color:transparent;color:#fff;box-shadow:0 4px 14px color-mix(in srgb,var(--g,#e0435c) 40%,transparent)}
.pz-knok .kk-tile.go small{color:rgba(255,255,255,.88)}
.pz-knok .kk-tile.go kbd{background:rgba(255,255,255,.22);border-color:rgba(255,255,255,.45);color:#fff}
.pz-knok .kk-tile.go:hover{filter:brightness(1.07)}
.pz-knok .kk-on{cursor:default}.pz-knok .kk-on.off{opacity:.7}
.pz-knok .kk-onr{display:flex;gap:4px;width:100%;margin-top:4px;align-items:center}
.pz-knok .kk-onr kbd{margin:0}
.pz-knok .kk-onr input{flex:1;width:0;min-width:54px;padding:3px 6px!important;font-size:.8rem!important}
.pz-knok .kk-onr .btn{padding:3px 8px;font-size:.78rem;white-space:nowrap}
.pz-knok .kk-more{margin-top:6px;font-size:.82rem}
.pz-knok .kk-more summary{cursor:pointer;color:var(--muted);font-weight:600;list-style:none;display:inline-flex;gap:6px;align-items:center}
.pz-knok .kk-more summary::-webkit-details-marker{display:none}
.pz-knok .kk-more summary::after{content:'▾';transition:transform .15s}
.pz-knok .kk-more[open] summary::after{transform:rotate(180deg)}
.pz-knok .kk-more .kk-form{margin:8px 0 0}
.pz-knok .kk-form3{grid-template-columns:repeat(3,minmax(0,1fr))}
.pz-knok .kk-kc{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px 10px;margin-top:6px;font-size:.74rem;color:var(--muted)}
.pz-knok .kk-kc span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pz-knok .kk-kc kbd{margin:0 2px 0 0}
@container (max-width:640px){
.pz-knok .kk-pick{grid-template-columns:1fr}
.pz-knok .kk-menu .kk-head{order:-3}.pz-knok .kk-ban{order:-2}.pz-knok .kk-menu .kk-tiles{order:-1;margin:0 0 8px}
.pz-knok .kk-tile b{white-space:normal}
.pz-knok .kk-tiles{grid-template-columns:1fr 1fr}
.pz-knok .kk-tiles #kkSet{grid-column:span 2;min-height:0}
.pz-knok .kk-kc{grid-template-columns:1fr 1fr}
.pz-knok .kk-form3{grid-template-columns:1fr 1fr}
.pz-knok .kk-ban{flex-wrap:wrap}
.pz-knok .kk-rgrid{grid-template-columns:1fr!important}
}
.pz-knok .kk-ctl{display:grid;grid-template-columns:auto 1fr auto 1fr;gap:5px 10px;align-items:center;margin:12px 0 4px;font-size:.82rem}
.pz-knok .kk-ctl span:nth-child(odd){text-align:right;white-space:nowrap}
@container (max-width:520px){.pz-knok .kk-ctl{grid-template-columns:auto 1fr}}
.pz-knok .kk-range{display:flex;align-items:center;gap:10px;margin:10px 0 4px;font-size:.88rem}
.pz-knok .kk-range input{flex:1;max-width:220px}
.pz-knok .kk-range output{min-width:2.2em;text-align:right;font-variant-numeric:tabular-nums}
.pz-knok .kk-set .kk-check{display:flex;margin:8px 0}
.pz-knok .kk-results{width:min(100%,860px);padding:12px 16px}
.pz-knok .kk-rgrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:16px;align-items:start;margin-top:6px}
.pz-knok .kk-podium{display:grid;grid-template-columns:repeat(3,1fr);align-items:end;gap:6px;padding-top:30px}
.pz-knok .kk-pod{position:relative;display:flex;flex-direction:column;align-items:center;min-width:0}
.pz-knok .kk-pod .kk-pt canvas{width:72px;height:72px}
.pz-knok .kk-pod b{font-size:.8rem;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pz-knok .kk-pod i{display:grid;place-items:center;width:100%;border-radius:8px 8px 0 0;background:color-mix(in srgb,var(--cc) 70%,var(--card2));color:#fff;font:900 1.1rem system-ui,sans-serif;font-style:normal;margin-top:2px}
.pz-knok .kk-pod.p1 i{height:46px}.pz-knok .kk-pod.p2 i{height:32px}.pz-knok .kk-pod.p3 i{height:22px}
.pz-knok .kk-bub{position:absolute;bottom:100%;left:50%;transform:translateX(-50%);margin-bottom:-4px;background:#fff;color:#1a1030;border:2px solid #1a1030;border-radius:12px;padding:2px 8px;font-size:.75rem;font-weight:800;white-space:nowrap}
.pz-knok .kk-bub::after{content:'';position:absolute;left:50%;top:100%;margin-left:-5px;border:5px solid transparent;border-top-color:#1a1030}
.pz-knok .kk-aw{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px}
.pz-knok .kk-aw div{border:1px solid var(--line);border-radius:10px;background:var(--card2);padding:4px 8px;display:flex;flex-direction:column;min-width:0}
.pz-knok .kk-aw b{font-size:.78rem}.pz-knok .kk-aw span{font-size:.82rem;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pz-knok .kk-aw small{color:var(--muted);font-size:.7rem}
.pz-knok .kk-results .kk-res{margin:0 0 6px;font-size:.8rem}
.pz-knok .kk-results .kk-res th,.pz-knok .kk-results .kk-res td{padding:3px 6px}
.pz-knok .kk-results .kk-score{margin:4px 0 0}
`;
    document.head.appendChild(s);
  }
})();
