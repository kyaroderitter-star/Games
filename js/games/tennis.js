/* Pauze — Bureautennis: ping-pong on your desk against a ladder of ever tougher colleagues. */
(() => {
  const P = window.Pauze;
  const ID = 'tennis';

  /* =========================================================
     Constants & helpers
     ========================================================= */
  const A = 100;          // court width across (units); the length along depends on the canvas aspect
  const SIDE = 11;        // plant strip + ruler on both long sides
  const PL = 19;          // clipboard length (across)
  const PT = 4.4;         // clipboard thickness (along)
  const BR = 1.9;         // ball radius
  const WIN = 5;          // first to 5
  const LO = SIDE + BR, HI = A - SIDE - BR;
  const FONT = 'Fredoka, Inter, system-ui, sans-serif';

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  const CPUS = [
    { name: 'Sem', role: 'Stagiair', col: '#3f8ee8', hair: '#4a3020', skin: '#f1c7a1', style: 0, quote: 'Mijn eerste week. Doe je een beetje rustig?' },
    { name: 'Lotte', role: 'Receptioniste', col: '#e2609c', hair: '#d9a441', skin: '#f6d2b8', style: 1, quote: 'Ik neem elke bal aan. Nou ja, bijna elke bal.' },
    { name: 'Bram', role: 'Boekhouder', col: '#4fa865', hair: '#7a5230', skin: '#eac09a', style: 2, glasses: true, quote: 'Jouw slagen staan al in mijn spreadsheet.' },
    { name: 'Mila', role: 'Designer', col: '#8c5ce8', hair: '#1d1d24', skin: '#c98d63', style: 3, quote: 'Mijn effectballen zijn pixel-perfect.' },
    { name: 'Ayoub', role: 'Developer', col: '#21a8a3', hair: '#14110f', skin: '#b97a52', style: 0, beard: true, glasses: true, quote: 'Ik heb je backhand al gedebugd.' },
    { name: 'Sanne', role: 'Salesmanager', col: '#ef8132', hair: '#b5562b', skin: '#f3cfb0', style: 1, quote: 'Ik sluit deals én rally\u2019s. Snel.' },
    { name: 'Fatima', role: 'Teamlead', col: '#dc4036', hair: '#2b3a67', skin: '#a8704a', style: 4, quote: 'Even sparren? Je krijgt vijf punten feedback.' },
    { name: 'Joris', role: 'HR-directeur', col: '#3a64c8', hair: '#c9c3b8', skin: '#efc6a6', style: 2, tie: '#c83a3a', quote: 'Dit gesprek komt in je dossier.' },
    { name: 'Ingrid', role: 'CFO', col: '#34405e', hair: '#ece6da', skin: '#f0cfb4', style: 1, glasses: true, quote: 'Elke gemiste bal gaat van je budget af.' },
    { name: 'Henk', role: 'CEO', col: '#b8901d', hair: '#9a9a9a', skin: '#f2c9a8', style: 5, tie: '#1f2b4d', quote: 'Ik heb dit bureau zelf betaald. Hier verlies ik niet.' },
  ];
  const LADDER = CPUS.length;
  function cpuFor(level) {
    if (level < LADDER) return CPUS[level];
    const h = CPUS[LADDER - 1];
    return Object.assign({}, h, { name: 'Henk', role: 'CEO \u2605' + (level - LADDER + 2), quote: 'Nog een potje? Nu speel ik echt serieus.' });
  }

  /** CPU skill per ladder level (0-based). Beatable early, sharp at the top, endless beyond. */
  function lvlParams(i) {
    const t = Math.min(1, i / (LADDER - 1)), x = Math.max(0, i - (LADDER - 1));
    return {
      react: lerp(0.3, 0.1, t),                 // s before the CPU starts reading a shot
      speed: lerp(78, 128, t) * (1 + 0.03 * x), // max clipboard speed (units/s)
      err: lerp(12, 7, t) / (1 + 0.05 * x),   // read error (units, 1 sigma) at full distance
      floor: lerp(0.8, 0.6, t),                // share of that error left when the ball is close
      think: lerp(0.34, 0.14, t),               // s between re-reads
      aim: lerp(0.05, 0.6, t),                  // chance to deliberately angle the return
      T0: lerp(1.25, 0.95, t) / (1 + 0.03 * x), // first crossing time (s)
      Tmin: lerp(0.62, 0.43, t) / (1 + 0.02 * x), // fastest crossing time
    };
  }
  const gauss = (rand) => {
    let u = 0, v = 0;
    while (!u) u = rand();
    while (!v) v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  /* =========================================================
     Match simulation (pure: no DOM). Court: u along (0 = your side), v across.
     ========================================================= */
  function createMatch(Lu, level, opts = {}) {
    const rand = opts.rand || Math.random;
    let fc = opts.fc || 0.1, fp = opts.fp || 0.09;
    const prm = lvlParams(level);
    const m = {
      Lu, level, prm,
      score: [0, 0],                // [you, cpu]
      phase: 'serve',               // serve | play | point | done
      wait: 1.0,                    // time left in serve/point phase
      server: 0,
      rally: 0,
      speed: 0,
      ball: { u: 0, v: A / 2, vu: 0, vv: 0, spin: 0, from: 0 },
      you: { v: A / 2, vel: 0 },
      cpu: { v: A / 2, vel: 0, goal: A / 2, plan: 0, errS: 0, aimOff: 0, tracking: false },
      winner: -1,
    };
    const faceP = () => m.Lu * fp + PT;     // front face of your clipboard
    const faceC = () => m.Lu * (1 - fc) - PT;
    const dist = () => faceC() - faceP();
    const base = () => dist() / prm.T0, top = () => dist() / prm.Tmin;
    const pmin = SIDE + PL / 2 - 3, pmax = A - SIDE - PL / 2 + 3;
    m.faceP = faceP; m.faceC = faceC;

    function setLu(nl) {
      const k = nl / m.Lu;
      m.ball.u *= k; m.ball.vu *= k; m.ball.from *= k;
      m.speed *= k;
      m.Lu = nl;
    }
    m.setLu = setLu;
    m.setFaces = (a, b) => { fc = a; fp = b; };

    function placeOnServer() {
      const b = m.ball, p = m.server === 0 ? m.you : m.cpu;
      b.u = m.server === 0 ? faceP() + BR + 0.6 : faceC() - BR - 0.6;
      b.v = clamp(p.v + (m.server === 0 ? 0 : 0), LO, HI);
      b.vu = b.vv = b.spin = 0;
    }
    function launch(ev) {
      const b = m.ball, p = m.server === 0 ? m.you : m.cpu;
      m.speed = base() * 0.92;
      const dir = m.server === 0 ? 1 : -1;
      let ang = rnd(0.12, 0.42) * (rand() < 0.5 ? -1 : 1);
      if (m.server === 1) ang = (m.you.v < A / 2 ? 1 : -1) * rnd(0.15, 0.45) * (rand() < prm.aim ? 1 : -0.6);
      ang += clamp(p.vel / 600, -0.25, 0.25);
      b.vu = dir * m.speed * Math.cos(ang);
      b.vv = m.speed * Math.sin(ang);
      b.spin = clamp(p.vel * 0.6, -200, 200);
      b.from = b.u;
      m.phase = 'play';
      m.rally = 0;
      ev.push({ type: 'serve', who: m.server, u: b.u, v: b.v });
      if (m.server === 0) cpuStartTracking();
    }
    function predict() {
      const b = m.ball;
      const t = (faceC() - BR - b.u) / b.vu;
      const raw = b.v + b.vv * t + 0.5 * b.spin * 0.6 * t * t * 0.35; // only partially reads spin
      const w = HI - LO;
      let x = raw - LO;
      const bounces = Math.floor(Math.abs(x < 0 ? x - w : x) / w);
      x = ((x % (2 * w)) + 2 * w) % (2 * w);
      if (x > w) x = 2 * w - x;
      return { v: LO + x, bounces, t };
    }
    function cpuStartTracking() {
      const c = m.cpu;
      c.tracking = true;
      c.plan = prm.react;
      c.errS = gauss(rand);
      c.aimOff = rand() < prm.aim ? rnd(0.3, 0.75) * (PL / 2) * (m.you.v < A / 2 ? -1 : 1) : rnd(-0.15, 0.15) * PL;
    }
    function cpuThink(dt) {
      const c = m.cpu, b = m.ball;
      if (m.phase === 'play' && b.vu > 0 && c.tracking) {
        c.plan -= dt;
        if (c.plan <= 0) {
          c.plan = prm.think;
          const pr = predict();
          const left = clamp((faceC() - b.u) / dist(), 0, 1);
          const sp = Math.sqrt(Math.max(0.3, m.speed / base()));
          const err = c.errS * prm.err * (prm.floor + (1 - prm.floor) * left) * (1 + 0.45 * pr.bounces) * sp;
          // aim: hit the ball with the paddle edge (off > 0 sends the ball to larger v)
          c.goal = clamp(pr.v + err - c.aimOff * (0.4 + 0.6 * (1 - left)), pmin, pmax);
        }
      } else if (m.phase === 'serve' && m.server === 1) {
        c.goal = clamp(A / 2 + Math.sin(m.wait * 3) * 6, pmin, pmax);
      } else if (m.phase === 'play' && b.vu < 0) {
        // drift back toward the middle while you play the ball, loosely following it
        c.goal = lerp(A / 2, b.v, 0.35);
      }
      const want = clamp((c.goal - c.v) * 9, -prm.speed, prm.speed);
      const acc = prm.speed * 9;
      c.vel += clamp(want - c.vel, -acc * dt, acc * dt);
      c.v += c.vel * dt;
      if (c.v < pmin) { c.v = pmin; c.vel = 0; } else if (c.v > pmax) { c.v = pmax; c.vel = 0; }
    }
    function movePlayer(dt, inp) {
      const y = m.you;
      let want;
      if (inp && inp.target != null) want = clamp((inp.target - y.v) * 16, -280, 280);
      else want = (inp && inp.dir ? inp.dir : 0) * 160;
      const reversing = want * y.vel < 0;
      const acc = inp && inp.target != null ? 4200 : reversing ? 3200 : inp && inp.dir ? 1500 : 2600;
      y.vel += clamp(want - y.vel, -acc * dt, acc * dt);
      y.v += y.vel * dt;
      if (y.v < pmin) { y.v = pmin; y.vel = Math.max(0, y.vel); } else if (y.v > pmax) { y.v = pmax; y.vel = Math.min(0, y.vel); }
    }
    function hit(who, vAt, ev) {
      const b = m.ball, p = who === 0 ? m.you : m.cpu;
      const off = clamp((vAt - p.v) / (PL / 2), -1, 1);
      m.rally++;
      m.speed = Math.min(top(), m.speed * 1.07);
      const ang = off * 1.0 + rnd(-0.03, 0.03);
      const dir = who === 0 ? 1 : -1;
      let vu = dir * m.speed * Math.cos(ang), vv = m.speed * Math.sin(ang) + p.vel * 0.16;
      const mag = Math.hypot(vu, vv);
      vu *= m.speed / mag; vv *= m.speed / mag;
      if (Math.abs(vu) < 0.55 * m.speed) {
        vu = dir * 0.55 * m.speed;
        vv = Math.sign(vv || 1) * Math.sqrt(m.speed * m.speed - vu * vu);
      }
      b.vu = vu; b.vv = vv;
      b.spin = clamp(p.vel * 0.9, -260, 260);
      b.from = b.u;
      ev.push({ type: 'hit', who, u: b.u, v: b.v, off, power: (m.speed - base()) / Math.max(1, top() - base()) });
      if (who === 0) cpuStartTracking();
      else m.cpu.tracking = false;
    }
    function stepBall(dt, ev) {
      const b = m.ball;
      const n = Math.max(1, Math.ceil((Math.hypot(b.vu, b.vv) * dt) / (BR * 0.7)));
      const h = dt / n;
      for (let i = 0; i < n; i++) {
        b.vv += b.spin * h;
        b.spin *= 1 - 1.3 * h;
        let nu = b.u + b.vu * h, nv = b.v + b.vv * h;
        if (nv < LO) { nv = 2 * LO - nv; b.vv = Math.abs(b.vv) * 0.98; b.spin *= -0.4; ev.push({ type: 'wall', u: nu, v: LO - BR }); }
        else if (nv > HI) { nv = 2 * HI - nv; b.vv = -Math.abs(b.vv) * 0.98; b.spin *= -0.4; ev.push({ type: 'wall', u: nu, v: HI + BR }); }
        const fP = faceP() + BR, fC = faceC() - BR;
        if (b.vu < 0 && b.u >= fP && nu < fP) {
          const f = (b.u - fP) / (b.u - nu), vAt = b.v + (nv - b.v) * f;
          if (Math.abs(vAt - m.you.v) <= PL / 2 + BR * 0.9) { b.u = fP; b.v = vAt; hit(0, vAt, ev); continue; }
        } else if (b.vu > 0 && b.u <= fC && nu > fC) {
          const f = (fC - b.u) / (nu - b.u), vAt = b.v + (nv - b.v) * f;
          if (Math.abs(vAt - m.cpu.v) <= PL / 2 + BR * 0.9) { b.u = fC; b.v = vAt; hit(1, vAt, ev); continue; }
        }
        b.u = nu; b.v = nv;
        if (b.u < -BR * 2 || b.u > m.Lu + BR * 2) {
          const w = b.u < 0 ? 1 : 0;
          m.score[w]++;
          m.phase = 'point';
          m.wait = 1.05;
          m.cpu.tracking = false;
          ev.push({ type: 'point', who: w, u: clamp(b.u, 0, m.Lu), v: b.v, rally: m.rally });
          if (m.score[w] >= WIN) { m.winner = w; m.phase = 'done'; ev.push({ type: 'match', who: w }); }
          else m.server = w;
          return;
        }
      }
    }
    /** Advance the match by dt seconds. inp: {target: v|null, dir: -1|0|1, serve: bool}. Returns events. */
    m.step = (dt, inp) => {
      const ev = [];
      movePlayer(dt, inp);
      cpuThink(dt);
      if (m.phase === 'serve') {
        placeOnServer();
        m.wait -= dt;
        if (m.wait <= 0 || (m.server === 0 && inp && inp.serve && m.wait < 0.75)) launch(ev);
      } else if (m.phase === 'play') stepBall(dt, ev);
      else if (m.phase === 'point') {
        m.wait -= dt;
        if (m.wait <= 0) { m.phase = 'serve'; m.wait = 0.9; placeOnServer(); }
      }
      return ev;
    };
    placeOnServer();
    return m;
  }

  /* =========================================================
     Art
     ========================================================= */
  const ICON = '<svg viewBox="0 0 64 64">' +
    '<rect x="10" y="12" width="44" height="40" rx="5" fill="#fff" opacity=".22"/>' +
    '<path d="M32 12v40" stroke="#fff" stroke-width="2.5" stroke-dasharray="4 3.5" opacity=".8"/>' +
    '<rect x="13" y="21" width="7" height="20" rx="2" fill="#fff"/><rect x="14.5" y="28" width="4" height="6" rx="1" fill="#1f9d55" opacity=".5"/>' +
    '<rect x="44" y="25" width="7" height="20" rx="2" fill="#fff"/><rect x="45.5" y="32" width="4" height="6" rx="1" fill="#1f9d55" opacity=".5"/>' +
    '<circle cx="36" cy="22" r="7" fill="#1a6b3d" opacity=".35"/><circle cx="35" cy="20" r="5.2" fill="#fff"/>' +
    '<path d="M29 23l-6 3M28.5 19.5l-7 .5" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>' +
    '</svg>';

  function palette(dark) {
    return dark ? {
      dark: true, desk: '#5a3f2a', desk2: '#4c3523', grain: 'rgba(0,0,0,.16)', grainL: 'rgba(255,220,170,.05)',
      mat: '#1d4a40', mat2: '#173d35', matLine: 'rgba(255,255,255,.55)', matEdge: '#2b6a5b',
      ruler: '#d9b54a', rulerD: '#9f7f22', shadow: 'rgba(0,0,0,.42)', hudBg: 'rgba(10,12,18,.62)', hudInk: '#fff',
      card: '#1b1f29', cardInk: '#eef0f6', cardMuted: '#9ca2b2', veil: 'rgba(8,10,16,.55)',
    } : {
      dark: false, desk: '#d9b78a', desk2: '#cfa977', grain: 'rgba(120,70,20,.13)', grainL: 'rgba(255,255,255,.12)',
      mat: '#2f7d63', mat2: '#27705a', matLine: 'rgba(255,255,255,.75)', matEdge: '#4a9a7c',
      ruler: '#f2cf5b', rulerD: '#b8922a', shadow: 'rgba(60,35,10,.28)', hudBg: 'rgba(20,24,34,.55)', hudInk: '#fff',
      card: '#ffffff', cardInk: '#15161b', cardMuted: '#5b5e69', veil: 'rgba(20,16,10,.35)',
    };
  }

  /* =========================================================
     Mount
     ========================================================= */
  function mount(el, ctx) {
    el.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Bureautennis: speel pingpong op je bureau tegen collega\u2019s. Beweeg je klembord met muis, vinger of pijltjestoetsen.');
    canvas.style.cssText = 'display:block;width:100%;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;outline:none;cursor:pointer';
    el.appendChild(canvas);
    const g = canvas.getContext('2d');
    const reduced = P.reducedMotion();

    let cssW = 0, cssH = 0, dpr = 1, vertical = false, lastVertical = null, k = 4, Lu = 160;
    let pal = palette(false);
    let bg = null; // offscreen desk
    let raf = 0, last = 0, acc = 0, palCheck = 0, prevModal = false;
    const STEP = 1 / 120;

    // game state
    let state = 'ready'; // ready | card | match | won | lost | over
    let paused = false;
    let level = 0, total = 0, stateT = 0;
    let match = null;
    let best = ctx.best || 0, officeBest = 0, overInfo = null, finished = false;
    try { officeBest = ctx.officeBest() || 0; } catch {}
    const input = { target: null, dir: 0, serve: false };
    const keys = { neg: false, pos: false };
    let ptrId = null;
    let parts = [], pops = [], trail = [];
    let shake = 0, flashYou = 0, flashCpu = 0, cheer = 0, droop = 0, bounceMark = false;
    let lastBallU = 0, ballH = 0;
    let plants = [];
    let time = 0;

    /* ---------- sizing ---------- */
    function layoutPlants() {
      plants = [];
      const n = Math.max(3, Math.round(Lu / 30));
      for (const side of [0, 1]) for (let i = 0; i < n; i++) {
        const u = Lu * (0.16 + (0.68 * (i + 0.5)) / n) + rnd(-3, 3);
        if (Math.abs(u - Lu / 2) < 7) continue;
        if (!vertical && side === 0 && (Math.abs(u - Lu / 2) < 46 || u < 27 || u > Lu - 27)) continue; // keep the HUD clear
        plants.push({ u, v: side ? A - SIDE / 2 - 1.2 : SIDE / 2 + 1.2, kind: (i * 3 + side * 2 + ((Math.random() * 4) | 0)) % 4, ph: rnd(0, 6.28), size: rnd(0.9, 1.1), hop: 0, pot: ['#c8643b', '#e8e1d4', '#5b7fa6', '#d4a23a'][(i + side) % 4] });
      }
    }
    function resize() {
      const w = Math.max(240, el.clientWidth || 640);
      const vh = window.innerHeight || 800;
      vertical = w < 600 || vh > window.innerWidth * 1.15;
      cssW = w;
      if (vertical) cssH = Math.round(Math.min(w * 4 / 3, Math.max(380, vh - 150), w * 1.6));
      else cssH = Math.round(w * 9 / 16);
      dpr = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.height = cssH + 'px';
      const across = vertical ? cssW : cssH, along = vertical ? cssH : cssW;
      k = across / A;
      const nl = along / k;
      if (match) { if (Math.abs(nl - match.Lu) > 0.01) match.setLu(nl); match.setFaces(vertical ? 0.13 : 0.08, vertical ? 0.06 : 0.08); }
      if (Math.abs(nl - Lu) > 0.5 || !plants.length || vertical !== lastVertical) { Lu = nl; lastVertical = vertical; layoutPlants(); }
      Lu = nl;
      buildBg();
      draw();
    }
    const resizeObs = new ResizeObserver(() => resize());

    function checkTheme() {
      let dark = false;
      const t = document.documentElement.getAttribute('data-theme');
      if (t === 'dark') dark = true;
      else if (t !== 'light') { try { dark = matchMedia('(prefers-color-scheme: dark)').matches; } catch {} }
      if (dark !== pal.dark) { pal = palette(dark); buildBg(); }
    }

    /* ---------- court transform ---------- */
    // court (u along, v across) -> screen css px
    function court(c) {
      if (vertical) c.setTransform(0, -k * dpr, k * dpr, 0, 0, cssH * dpr);
      else c.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
    }
    // a screen-space offset (dx right, dy down, in px) expressed in court units
    const sOff = (dx, dy) => (vertical ? { u: -dy / k, v: dx / k } : { u: dx / k, v: dy / k });
    const toScreen = (u, v) => (vertical ? { x: v * k, y: cssH - u * k } : { x: u * k, y: v * k });

    /* ---------- static desk ---------- */
    function rr(c, x, y, w, h, r) {
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    }
    function buildBg() {
      if (!cssW) return;
      bg = bg || document.createElement('canvas');
      bg.width = canvas.width; bg.height = canvas.height;
      const c = bg.getContext('2d');
      // wood, in screen space
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const grd = c.createLinearGradient(0, 0, cssW, cssH);
      grd.addColorStop(0, pal.desk); grd.addColorStop(1, pal.desk2);
      c.fillStyle = grd;
      c.fillRect(0, 0, cssW, cssH);
      let s = 7;
      const sr = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < Math.round(cssH / 7); i++) {
        const y = sr() * cssH, amp = 2 + sr() * 5, f = 0.004 + sr() * 0.01, ph = sr() * 6;
        c.strokeStyle = sr() < 0.7 ? pal.grain : pal.grainL;
        c.lineWidth = 0.6 + sr() * 1.6;
        c.beginPath();
        for (let x = -10; x <= cssW + 10; x += 14) { const yy = y + Math.sin(x * f + ph) * amp; x < 0 ? c.moveTo(x, yy) : c.lineTo(x, yy); }
        c.stroke();
      }
      for (let i = 0; i < 3; i++) { // knots
        const x = sr() * cssW, y = sr() * cssH;
        c.strokeStyle = pal.grain; c.lineWidth = 1.2;
        for (let r = 3; r < 12; r += 3) { c.beginPath(); c.ellipse(x, y, r * 1.8, r * 0.7, 0, 0, Math.PI * 2); c.stroke(); }
      }
      // court items in court space
      court(c);
      const ms = sOff(0, 3);
      // desk mat (the table)
      const mu0 = 2.5, mu1 = Lu - 2.5, mv0 = SIDE - 1.5, mv1 = A - SIDE + 1.5;
      c.fillStyle = pal.shadow;
      rr(c, mu0 + ms.u, mv0 + ms.v, mu1 - mu0, mv1 - mv0, 3); c.fill();
      c.fillStyle = pal.matEdge;
      rr(c, mu0, mv0, mu1 - mu0, mv1 - mv0, 3); c.fill();
      c.fillStyle = pal.mat;
      rr(c, mu0 + 1.2, mv0 + 1.2, mu1 - mu0 - 2.4, mv1 - mv0 - 2.4, 2.2); c.fill();
      // subtle mat texture
      c.globalAlpha = 0.18;
      c.strokeStyle = pal.mat2; c.lineWidth = 0.35;
      for (let u = mu0 + 4; u < mu1 - 2; u += 4) { c.beginPath(); c.moveTo(u, mv0 + 1.5); c.lineTo(u, mv1 - 1.5); c.stroke(); }
      c.globalAlpha = 1;
      // lines: border + centre line (along) like a table
      c.strokeStyle = pal.matLine; c.lineWidth = 0.7;
      c.strokeRect(mu0 + 3, mv0 + 3, mu1 - mu0 - 6, mv1 - mv0 - 6);
      c.setLineDash([2.2, 2]);
      c.beginPath(); c.moveTo(mu0 + 3, A / 2); c.lineTo(mu1 - 3, A / 2); c.stroke();
      c.setLineDash([]);
      // rulers along both sides (the rails the ball bounces off)
      for (const v0 of [SIDE - 3.4, A - SIDE]) {
        c.fillStyle = pal.shadow;
        rr(c, 3 + ms.u, v0 + ms.v, Lu - 6, 3.4, 0.8); c.fill();
        c.fillStyle = pal.ruler;
        rr(c, 3, v0, Lu - 6, 3.4, 0.8); c.fill();
        c.strokeStyle = pal.rulerD; c.lineWidth = 0.3;
        const inner = v0 < A / 2 ? v0 + 3.4 : v0;
        const dir = v0 < A / 2 ? -1 : 1;
        for (let u = 5, i = 0; u < Lu - 4; u += 1.6, i++) {
          const len = i % 10 === 0 ? 1.8 : i % 5 === 0 ? 1.2 : 0.7;
          c.beginPath(); c.moveTo(u, inner); c.lineTo(u, inner + dir * len); c.stroke();
        }
      }
      // the "net": staplers and little book stacks across the middle
      const nu = Lu / 2;
      c.fillStyle = 'rgba(255,255,255,.35)';
      c.fillRect(nu - 0.35, mv0 + 1.2, 0.7, mv1 - mv0 - 2.4);
      const items = [];
      for (let v = SIDE + 4; v < A - SIDE - 3; v += 9.5) items.push(v);
      items.forEach((v, i) => {
        if (i % 2 === 0) drawStapler(c, nu, v + 4, i);
        else drawBooks(c, nu, v + 4, i);
      });
      // decor in the corners behind the clipboards
      drawMug(c, Math.min(Lu * 0.045, 6.5), SIDE + 6.5);
      if (!vertical) {
        drawNote(c, Lu - Math.min(Lu * 0.05, 6.5), A - SIDE - 7, '#ffe36e', -0.15);
        drawNote(c, Lu - Math.min(Lu * 0.05, 6.5) - 1, SIDE + 6, '#9be3c9', 0.2);
        drawPen(c, Math.min(Lu * 0.04, 5), A - SIDE - 9);
      } else {
        drawNote(c, 5.5, A - SIDE - 6.5, '#ffe36e', -0.12);
      }
    }
    function drawStapler(c, u, v, i) {
      const so = sOff(1.2, 2);
      c.save();
      c.translate(u, v);
      c.fillStyle = pal.shadow;
      rr(c, -1.6 + so.u, -3.6 + so.v, 3.2, 7.2, 1.4); c.fill();
      c.fillStyle = '#2a2d34';
      rr(c, -1.6, -3.6, 3.2, 7.2, 1.4); c.fill();
      c.fillStyle = i % 4 === 0 ? '#e0453a' : '#3d7be0';
      rr(c, -1.2, -3.3, 2.4, 5.6, 1.1); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)';
      rr(c, -0.7, -3, 0.6, 4.6, 0.3); c.fill();
      c.restore();
    }
    function drawBooks(c, u, v, i) {
      const so = sOff(1.2, 2);
      const cols = [['#4c6fd1', '#e9a23b'], ['#d1495b', '#3aa17e'], ['#7a5bd1', '#f2c14e']][i % 3];
      c.save();
      c.translate(u, v);
      c.fillStyle = pal.shadow;
      rr(c, -2.4 + so.u, -3.2 + so.v, 4.8, 6.4, 0.5); c.fill();
      c.fillStyle = cols[0];
      rr(c, -2.4, -3.2, 4.8, 6.4, 0.5); c.fill();
      c.fillStyle = '#f4efe2';
      c.fillRect(-2.4, -3.2, 0.6, 6.4);
      c.rotate(0.18);
      c.fillStyle = cols[1];
      rr(c, -1.9, -2.6, 3.8, 5.2, 0.4); c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)';
      c.fillRect(-0.9, -1.4, 1.8, 0.5);
      c.restore();
    }
    function drawMug(c, u, v) {
      const so = sOff(1, 2);
      c.fillStyle = pal.shadow;
      c.beginPath(); c.arc(u + so.u, v + so.v, 3.4, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#f4f1ea'; c.lineWidth = 1.3;
      const hand = sOff(4, 0);
      c.beginPath(); c.arc(u + hand.u * 0.9, v + hand.v * 0.9, 1.3, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#f4f1ea';
      c.beginPath(); c.arc(u, v, 3.4, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#6b3f22';
      c.beginPath(); c.arc(u, v, 2.6, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.25)';
      c.beginPath(); c.ellipse(u - 0.6, v - 0.6, 1, 0.5, 0.6, 0, Math.PI * 2); c.fill();
    }
    function drawNote(c, u, v, col, rot) {
      const so = sOff(1, 1.6);
      c.save(); c.translate(u, v); c.rotate(rot);
      c.fillStyle = pal.shadow; c.fillRect(-3 + so.u, -3 + so.v, 6, 6);
      c.fillStyle = col; c.fillRect(-3, -3, 6, 6);
      c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(-3, -3, 6, 1.2);
      c.strokeStyle = 'rgba(40,40,60,.35)'; c.lineWidth = 0.3;
      for (let y = -0.8; y < 2.5; y += 1.1) { c.beginPath(); c.moveTo(-2.2, y); c.lineTo(1.8, y); c.stroke(); }
      c.restore();
    }
    function drawPen(c, u, v) {
      c.save(); c.translate(u, v); c.rotate(0.5);
      c.fillStyle = pal.shadow; c.fillRect(-0.4 + 0.5, -4 + 0.8, 1, 8);
      c.fillStyle = '#2f5fd0'; c.fillRect(-0.5, -4, 1, 7);
      c.fillStyle = '#e8e8e8'; c.fillRect(-0.5, 3, 1, 1);
      c.restore();
    }

    /* ---------- sprites ---------- */
    function drawClipboard(u, v, who, flash) {
      const col = who === 0 ? '#a8733f' : cpuFor(level).col;
      const dirOut = who === 0 ? -1 : 1; // the back side (away from the court)
      const so = sOff(2, 3.4);
      const t = PT * (1 - flash * 0.18);
      const uFace = who === 0 ? u : u; // u is the centre
      g.save();
      g.translate(uFace, v);
      g.fillStyle = pal.shadow;
      rr(g, -t / 2 + so.u, -PL / 2 + so.v, t, PL, 1); g.fill();
      // board
      g.fillStyle = col;
      rr(g, -t / 2, -PL / 2, t, PL, 1); g.fill();
      g.fillStyle = 'rgba(255,255,255,.18)';
      rr(g, -t / 2, -PL / 2, t, PL * 0.3, 1); g.fill();
      // paper
      g.fillStyle = '#fbfaf6';
      g.fillRect(-t / 2 + 0.6, -PL / 2 + 1.4, t - 1.2, PL - 2.6);
      g.strokeStyle = 'rgba(70,110,200,.45)'; g.lineWidth = 0.25;
      for (let y = -PL / 2 + 3; y < PL / 2 - 1.5; y += 1.4) { g.beginPath(); g.moveTo(-t / 2 + 1, y); g.lineTo(t / 2 - 1, y); g.stroke(); }
      // metal clip on the back side
      g.fillStyle = '#c9ced8';
      rr(g, dirOut > 0 ? t / 2 - 1.2 : -t / 2 - 0.9, -3.2, 2.1, 6.4, 0.8); g.fill();
      g.fillStyle = '#8b93a3';
      rr(g, dirOut > 0 ? t / 2 + 0.2 : -t / 2 - 0.5, -1.6, 0.6, 3.2, 0.3); g.fill();
      if (flash > 0) {
        g.fillStyle = 'rgba(255,255,255,' + (flash * 0.7).toFixed(3) + ')';
        rr(g, -t / 2, -PL / 2, t, PL, 1); g.fill();
      }
      g.restore();
    }
    function drawPlant(p) {
      const sway = Math.sin(time * 1.6 + p.ph) * 0.06;
      const hop = p.hop;
      const s = p.size * (1 + hop * 0.35) * (1 - droop * 0.06);
      const so = sOff(1 + hop * 3, 1.6 + hop * 4);
      g.save();
      g.translate(p.u, p.v);
      g.fillStyle = pal.shadow;
      g.beginPath(); g.arc(so.u, so.v, 3.3 * s, 0, Math.PI * 2); g.fill();
      g.scale(s, s);
      g.rotate(sway + Math.sin(time * 14 + p.ph) * 0.25 * hop);
      // pot rim
      g.fillStyle = p.pot;
      g.beginPath(); g.arc(0, 0, 3.2, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#5a3b22';
      g.beginPath(); g.arc(0, 0, 2.5, 0, Math.PI * 2); g.fill();
      const leaf = droop > 0.3 ? '#7a9a52' : '#3f9b4c', leaf2 = droop > 0.3 ? '#93b066' : '#5cbf63';
      if (p.kind === 0) { // succulent rosette
        for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2 + ring * 0.45;
          g.fillStyle = ring ? leaf2 : leaf;
          g.beginPath(); g.ellipse(Math.cos(a) * (2.2 - ring), Math.sin(a) * (2.2 - ring), 1.6 - ring * 0.5, 0.8, a, 0, Math.PI * 2); g.fill();
        }
      } else if (p.kind === 1) { // round cactus
        g.fillStyle = '#4a9a55';
        g.beginPath(); g.arc(0, 0, 2.6, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#2f7a3d'; g.lineWidth = 0.25;
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 2.6, Math.sin(a) * 2.6); g.stroke(); }
        g.fillStyle = '#ff7aa8';
        g.beginPath(); g.arc(0.4, -0.3, 0.8, 0, Math.PI * 2); g.fill();
      } else if (p.kind === 2) { // leafy plant
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + 0.3;
          g.fillStyle = i % 2 ? leaf : leaf2;
          g.beginPath(); g.ellipse(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 2.4, 1.2, a, 0, Math.PI * 2); g.fill();
        }
      } else { // little flower
        g.fillStyle = leaf;
        g.beginPath(); g.arc(0, 0, 2.3, 0, Math.PI * 2); g.fill();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          g.fillStyle = '#fff3a8';
          g.beginPath(); g.arc(Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0.85, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = '#f0a01e';
        g.beginPath(); g.arc(0, 0, 0.8, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }
    function drawBall() {
      const m = match;
      if (!m || m.phase === 'point' || m.phase === 'done') return;
      const b = m.ball;
      const h = ballH;
      // trail
      for (let i = 0; i < trail.length; i++) {
        const t = trail[i], a = (i + 1) / trail.length;
        g.fillStyle = 'rgba(255,250,235,' + (a * 0.32).toFixed(3) + ')';
        g.beginPath(); g.arc(t.u, t.v, BR * (0.45 + 0.5 * a) * (1 + t.h * 0.3), 0, Math.PI * 2); g.fill();
      }
      const so = sOff(1.5 + h * 9, 2.2 + h * 12);
      g.fillStyle = 'rgba(0,0,0,' + (0.3 - h * 0.12).toFixed(3) + ')';
      g.beginPath(); g.arc(b.u + so.u, b.v + so.v, BR * (1 - h * 0.15), 0, Math.PI * 2); g.fill();
      const r = BR * (1 + h * 0.32);
      const hl = sOff(-r * 0.35 * k, -r * 0.35 * k);
      const grad = g.createRadialGradient(b.u + hl.u, b.v + hl.v, r * 0.1, b.u, b.v, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.7, '#fbf3e4');
      grad.addColorStop(1, '#e2d3b8');
      g.fillStyle = grad;
      g.beginPath(); g.arc(b.u, b.v, r, 0, Math.PI * 2); g.fill();
      // seam turning with spin
      const rot = time * (6 + Math.abs(b.spin) * 0.08) * (b.spin < 0 ? -1 : 1);
      g.strokeStyle = 'rgba(255,140,60,.55)'; g.lineWidth = 0.35;
      g.beginPath(); g.arc(b.u, b.v, r * 0.62, rot, rot + 1.8); g.stroke();
    }

    /* ---------- particles ---------- */
    function burst(u, v, n, kind, cols, power = 1) {
      if (reduced) n = Math.ceil(n / 2);
      for (let i = 0; i < n; i++) {
        const a = rnd(0, Math.PI * 2), sp = rnd(15, 55) * power;
        parts.push({ u, v, vu: Math.cos(a) * sp, vv: Math.sin(a) * sp, life: rnd(0.35, 0.7), max: 0.7, kind, col: cols[i % cols.length], rot: rnd(0, 6), vr: rnd(-12, 12), s: rnd(0.6, 1.3) });
      }
    }
    function pop(text, u, v, col, big) { pops.push({ text, u, v, col, t: 0, big: !!big }); }
    function handle(ev) {
      for (const e of ev) {
        if (e.type === 'hit') {
          const dir = e.who === 0 ? 1 : -1;
          for (let i = 0; i < (reduced ? 4 : 8); i++) {
            const a = rnd(-1.1, 1.1);
            const sp = rnd(30, 80) * (0.7 + e.power * 0.8);
            parts.push({ u: e.u, v: e.v, vu: dir * Math.cos(a) * sp, vv: Math.sin(a) * sp, life: rnd(0.18, 0.38), max: 0.38, kind: 'spark', col: e.power > 0.6 ? '#ffd23f' : '#fff6d6', s: 1 });
          }
          if (e.who === 0) flashYou = 1; else flashCpu = 1;
          bounceMark = false;
          if (match.rally === 10) pop('Lange rally!', Lu / 2, A / 2, '#ffd23f');
          if (match.rally === 20) pop('Wat een rally!', Lu / 2, A / 2, '#ffd23f', true);
        } else if (e.type === 'wall') {
          burst(e.u, e.v, 4, 'puff', ['#fff6d6', pal.ruler], 0.6);
        } else if (e.type === 'serve') {
          trail = [];
          bounceMark = false;
        } else if (e.type === 'point') {
          if (e.who === 0) {
            total++;
            cheer = 1.6;
            droop = 0;
            plants.forEach((p, i) => (p.hop = 1 + (i % 3) * 0.12));
            pop('+1', Lu * 0.7, clamp(e.v, 28, A - 28), '#ffd23f', true);
            burst(clamp(e.u, 2, Lu - 2), clamp(e.v, LO, HI), 16, 'paper', ['#ffffff', '#ffd23f', '#5cbf63', '#ff8a3d']);
            for (const p of plants) if (!reduced && Math.random() < 0.6) parts.push({ u: p.u, v: p.v, vu: rnd(-12, 12), vv: (p.v < A / 2 ? 1 : -1) * rnd(8, 22), life: 0.9, max: 0.9, kind: 'heart', col: Math.random() < 0.5 ? '#ff5b7a' : '#ffd23f', rot: 0, vr: 0, s: rnd(0.8, 1.2) });
          } else {
            droop = 1.2;
            pop('Punt voor ' + cpuFor(level).name, Lu * 0.3, clamp(e.v, 30, A - 30), '#ff9d8f');
            burst(clamp(e.u, 2, Lu - 2), clamp(e.v, LO, HI), 10, 'paper', ['#ffffff', '#c9ced8']);
          }
          if (!reduced) shake = e.who === 0 ? 7 : 5;
        } else if (e.type === 'match') {
          state = e.who === 0 ? 'won' : 'lost';
          stateT = 0;
          if (e.who === 0) {
            for (const p of plants) p.hop = 1.3;
            cheer = 2.4;
          }
        }
      }
    }

    /* ---------- flow ---------- */
    const fc = () => (vertical ? 0.13 : 0.08), fp = () => (vertical ? 0.06 : 0.08);
    function startMatch() {
      match = createMatch(Lu, level, { fc: fc(), fp: fp() });
      trail = []; parts = []; pops = [];
      state = 'match';
      stateT = 0;
    }
    function newRun() {
      level = 0; total = 0; finished = false; overInfo = null;
      match = null;
      state = 'card'; stateT = 0;
      droop = 0;
    }
    function gameOver() {
      state = 'over'; stateT = 0;
      if (finished) return;
      finished = true;
      let res = null;
      try { res = ctx.finish({ score: total }); } catch (e) { console.error(e); }
      const prev = best;
      best = Math.max(best, total, (res && res.best) || 0);
      overInfo = { score: total, best, record: res ? !!res.record && total > 0 : total > prev && total > 0, level };
      try { officeBest = Math.max(ctx.officeBest() || 0, officeBest); } catch {}
    }
    function action() {
      if (paused) { paused = false; last = performance.now(); return; }
      if (state === 'ready') { newRun(); return; }
      if (state === 'card' && stateT > 0.35) { startMatch(); return; }
      if (state === 'match') { input.serve = true; return; }
      if (state === 'won' && stateT > 0.8) { level++; state = 'card'; stateT = 0; match = null; return; }
      if (state === 'over' && stateT > 0.6) { newRun(); return; }
    }
    function inGame() { return canvas.isConnected && !(P.isModalOpen && P.isModalOpen()); }
    const NEG = { ArrowUp: 1, ArrowLeft: 1, w: 1, W: 1, a: 1, A: 1 };
    const POS = { ArrowDown: 1, ArrowRight: 1, s: 1, S: 1, d: 1, D: 1 };
    function onKey(e) {
      if (!inGame() || e.ctrlKey || e.metaKey || e.altKey) return;
      const a = document.activeElement;
      if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
      const onControl = a && a !== canvas && /^(BUTTON|A|SUMMARY)$/.test(a.tagName);
      const kk = e.key;
      if (NEG[kk] || POS[kk]) {
        if (onControl && !/^Arrow/.test(kk) && state !== 'match') return;
        e.preventDefault();
        if (NEG[kk]) keys.neg = true; else keys.pos = true;
        input.target = null;
      } else if (kk === ' ' || kk === 'Spacebar' || (kk === 'Enter' && !onControl)) {
        if (onControl && kk === ' ') return;
        e.preventDefault();
        if (e.repeat && state !== 'match') return;
        action();
      } else if ((kk === 'p' || kk === 'P' || kk === 'Escape') && (state === 'match' || state === 'won' || state === 'lost')) {
        e.preventDefault();
        paused = !paused;
        last = performance.now();
      }
    }
    function onKeyUp(e) {
      if (NEG[e.key]) keys.neg = false;
      if (POS[e.key]) keys.pos = false;
    }
    function acrossOf(e) {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      return vertical ? x / k : y / k;
    }
    function onDown(e) {
      if (!inGame() || (e.button !== undefined && e.button > 0)) return;
      e.preventDefault();
      try { canvas.focus({ preventScroll: true }); } catch {}
      if (paused || state !== 'match') { action(); return; }
      ptrId = e.pointerId;
      try { canvas.setPointerCapture(ptrId); } catch {}
      input.target = acrossOf(e);
      input.serve = true;
    }
    function onMove(e) {
      if (!inGame() || state !== 'match' || paused) return;
      if (e.pointerType !== 'mouse' && e.pointerId !== ptrId) return;
      input.target = acrossOf(e);
    }
    function onUp(e) { if (e.pointerId === ptrId) ptrId = null; }
    function onBlur() { if (state === 'match' || state === 'won' || state === 'lost') paused = true; keys.neg = keys.pos = false; }
    function onVis() { if (document.hidden) onBlur(); }

    /* ---------- update ---------- */
    function update(dt) {
      time += dt;
      stateT += dt;
      if (state === 'match' && match) {
        input.dir = (keys.pos ? 1 : 0) - (keys.neg ? 1 : 0);
        if (input.dir) input.target = null;
        const m = match;
        const ev = m.step(dt, input);
        input.serve = false;
        if (ev.length) handle(ev);
        // visual ball height: one bounce on the receiver's half
        const b = m.ball;
        if (m.phase === 'play') {
          const toward = b.vu > 0 ? m.faceC() : m.faceP();
          const p = clamp((b.u - b.from) / (toward - b.from || 1), 0, 1);
          const at = 0.6;
          ballH = p < at ? Math.sin((Math.PI * p) / at) : 0.36 * Math.sin((Math.PI * (p - at)) / (1 - at));
          if (p >= at && !bounceMark) {
            bounceMark = true;
            parts.push({ u: b.u, v: b.v, vu: 0, vv: 0, life: 0.35, max: 0.35, kind: 'ring', col: 'rgba(255,255,255,.7)', s: 1 });
          }
          trail.push({ u: b.u, v: b.v, h: ballH });
          if (trail.length > 12) trail.shift();
        } else if (m.phase === 'serve') {
          ballH = 0.25 + 0.25 * Math.abs(Math.sin(time * 5));
          trail = [];
        }
      } else if (state === 'won' && stateT > 2.4) { level++; state = 'card'; stateT = 0; match = null; }
      else if (state === 'lost' && stateT > 1.7) gameOver();
      else if (state === 'card' && stateT > 3.2) startMatch();
      // keep the ball still on the frozen court during banners
      for (const p of parts) {
        p.life -= dt;
        p.u += p.vu * dt; p.v += p.vv * dt;
        if (p.kind === 'paper' || p.kind === 'heart') { p.vu *= 1 - 2.2 * dt; p.vv *= 1 - 2.2 * dt; }
        else { p.vu *= 1 - 4 * dt; p.vv *= 1 - 4 * dt; }
        p.rot += (p.vr || 0) * dt;
      }
      parts = parts.filter((p) => p.life > 0);
      for (const p of pops) p.t += dt;
      pops = pops.filter((p) => p.t < 1.1);
      for (const p of plants) p.hop = Math.max(0, p.hop - dt * 1.6);
      shake = Math.max(0, shake - dt * 30);
      flashYou = Math.max(0, flashYou - dt * 6);
      flashCpu = Math.max(0, flashCpu - dt * 6);
      cheer = Math.max(0, cheer - dt);
      droop = Math.max(0, droop - dt * 0.8);
    }

    /* ---------- draw ---------- */
    function drawParts() {
      for (const p of parts) {
        const a = clamp(p.life / p.max, 0, 1);
        g.globalAlpha = a;
        if (p.kind === 'spark') {
          g.strokeStyle = p.col; g.lineWidth = 0.55; g.lineCap = 'round';
          g.beginPath(); g.moveTo(p.u, p.v); g.lineTo(p.u - p.vu * 0.03, p.v - p.vv * 0.03); g.stroke();
        } else if (p.kind === 'paper') {
          g.save(); g.translate(p.u, p.v); g.rotate(p.rot);
          g.fillStyle = p.col; g.fillRect(-0.9 * p.s, -0.6 * p.s, 1.8 * p.s, 1.2 * p.s);
          g.restore();
        } else if (p.kind === 'puff') {
          g.fillStyle = p.col;
          g.beginPath(); g.arc(p.u, p.v, 0.5 + (1 - a) * 1.2, 0, Math.PI * 2); g.fill();
        } else if (p.kind === 'ring') {
          g.strokeStyle = p.col; g.lineWidth = 0.4;
          g.beginPath(); g.arc(p.u, p.v, BR * (1 + (1 - a) * 2.2), 0, Math.PI * 2); g.stroke();
        } else if (p.kind === 'heart') {
          g.save(); g.translate(p.u, p.v);
          const s = 0.9 * p.s;
          g.fillStyle = p.col;
          g.beginPath();
          g.arc(-0.5 * s, 0, 0.6 * s, 0, Math.PI * 2);
          g.arc(0.5 * s, 0, 0.6 * s, 0, Math.PI * 2);
          g.fill();
          g.beginPath(); g.moveTo(-1.05 * s, 0.2 * s); g.lineTo(1.05 * s, 0.2 * s); g.lineTo(0, 1.4 * s); g.closePath(); g.fill();
          g.restore();
        }
      }
      g.globalAlpha = 1;
    }
    function pill(x, y, text, opts = {}) {
      const size = opts.size || 15;
      g.font = (opts.weight || 700) + ' ' + size + 'px ' + FONT;
      const w = g.measureText(text).width + size * 1.2, h = size * 1.75;
      const x0 = opts.align === 'right' ? x - w : opts.align === 'center' ? x - w / 2 : x;
      g.fillStyle = opts.bg || pal.hudBg;
      rr(g, x0, y, w, h, h / 2); g.fill();
      g.fillStyle = opts.ink || pal.hudInk;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, x0 + w / 2, y + h / 2 + 1);
      return w;
    }
    function drawHud() {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!(state === 'match' || state === 'won' || state === 'lost') || !match) return;
      const m = match, opp = cpuFor(level);
      const small = cssW < 430;
      const fs = small ? 12 : 14;
      const top = 8;
      const txt = m.score[0] + ' : ' + m.score[1];
      g.font = '700 ' + (small ? 22 : 28) + 'px ' + FONT;
      const sw = g.measureText(txt).width + 26, sh = small ? 34 : 40;
      const cx = cssW / 2;
      // measure the side labels so everything fits on one row
      const measure = (t, size) => { g.font = '700 ' + size + 'px ' + FONT; return g.measureText(t).width + size * 1.2; };
      let oppLabel = vertical ? opp.name : opp.role + ' ' + opp.name;
      let left = 'Ronde ' + (level + 1), right = 'Score ' + total;
      const need = () => sw + 2 * (Math.max(measure('Jij', fs), measure(oppLabel, fs)) + 8) + measure(left, fs - 1) + measure(right, fs - 1) + 28;
      if (need() > cssW) oppLabel = opp.name;
      if (need() > cssW) { left = 'R' + (level + 1); right = String(total); }
      g.fillStyle = pal.hudBg;
      rr(g, cx - sw / 2, top, sw, sh, 12); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '700 ' + (small ? 22 : 28) + 'px ' + FONT;
      g.fillText(txt, cx, top + sh / 2 + 1);
      const py = top + (sh - fs * 1.75) / 2;
      pill(cx - sw / 2 - 6, py, 'Jij', { align: 'right', size: fs, bg: 'rgba(150,100,52,.95)' });
      pill(cx + sw / 2 + 6, py, oppLabel, { size: fs, bg: opp.col });
      pill(8, py + 1, left, { size: fs - 1, weight: 600 });
      pill(cssW - 8, py + 1, right, { size: fs - 1, weight: 600, align: 'right' });
      if (m.phase === 'serve' && m.server === 0 && m.wait > 0.2) {
        const p = toScreen(m.faceP() + 10, m.you.v);
        g.globalAlpha = 0.65 + 0.35 * Math.sin(time * 6);
        pill(clamp(p.x, 60, cssW - 60), clamp(p.y - (vertical ? 20 : 12), 50, cssH - 40), 'Jouw opslag', { size: 12, align: 'center', weight: 600 });
        g.globalAlpha = 1;
      }
    }
    function drawPops() {
      for (const p of pops) {
        const s = toScreen(p.u, p.v);
        const t = p.t / 1.1;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.globalAlpha = 1 - Math.pow(t, 3);
        const size = (p.big ? 34 : 20) * (0.7 + 0.3 * ease(Math.min(1, p.t * 4)));
        g.font = '700 ' + size + 'px ' + FONT;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 4; g.strokeStyle = 'rgba(20,20,30,.55)';
        g.strokeText(p.text, s.x, s.y - t * 30);
        g.fillStyle = p.col;
        g.fillText(p.text, s.x, s.y - t * 30);
      }
      g.globalAlpha = 1;
    }
    function drawAvatar(x, y, R, c) {
      g.save();
      g.translate(x, y);
      // shoulders
      g.fillStyle = c.col;
      g.beginPath(); g.ellipse(0, R * 1.05, R * 1.05, R * 0.62, 0, Math.PI, 0); g.fill();
      if (c.tie) {
        g.fillStyle = '#fff';
        g.beginPath(); g.moveTo(-R * 0.22, R * 0.5); g.lineTo(R * 0.22, R * 0.5); g.lineTo(0, R * 0.85); g.closePath(); g.fill();
        g.fillStyle = c.tie;
        g.beginPath(); g.moveTo(-R * 0.08, R * 0.55); g.lineTo(R * 0.08, R * 0.55); g.lineTo(R * 0.12, R * 1.0); g.lineTo(0, R * 1.08); g.lineTo(-R * 0.12, R * 1.0); g.closePath(); g.fill();
      }
      // headscarf behind the head
      if (c.style === 4) {
        g.fillStyle = c.hair;
        g.beginPath(); g.ellipse(0, R * 0.05, R * 0.72, R * 0.82, 0, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(0, R * 0.62, R * 0.62, R * 0.3, 0, 0, Math.PI * 2); g.fill();
      }
      if (c.style === 1) { // long hair behind
        g.fillStyle = c.hair;
        rr(g, -R * 0.62, -R * 0.4, R * 1.24, R * 1.1, R * 0.5); g.fill();
      }
      // head
      g.fillStyle = c.skin;
      g.beginPath(); g.ellipse(0, 0, R * 0.5, R * 0.58, 0, 0, Math.PI * 2); g.fill();
      // hair on top
      g.fillStyle = c.hair;
      if (c.style === 0) { g.beginPath(); g.ellipse(0, -R * 0.36, R * 0.52, R * 0.3, 0, Math.PI, 0); g.fill(); g.fillRect(-R * 0.52, -R * 0.38, R * 1.04, R * 0.12); }
      else if (c.style === 1) { g.beginPath(); g.ellipse(-R * 0.05, -R * 0.36, R * 0.56, R * 0.32, -0.15, Math.PI, 0); g.fill(); }
      else if (c.style === 2) { g.beginPath(); g.ellipse(0, -R * 0.4, R * 0.5, R * 0.24, 0, Math.PI, 0); g.fill(); g.beginPath(); g.ellipse(R * 0.15, -R * 0.5, R * 0.35, R * 0.12, 0.2, 0, Math.PI * 2); g.fill(); }
      else if (c.style === 3) { g.beginPath(); g.ellipse(0, -R * 0.34, R * 0.55, R * 0.32, 0, Math.PI, 0); g.fill(); g.beginPath(); g.arc(0, -R * 0.78, R * 0.22, 0, Math.PI * 2); g.fill(); }
      else if (c.style === 4) { g.beginPath(); g.ellipse(0, -R * 0.3, R * 0.56, R * 0.4, 0, Math.PI, 0); g.fill(); }
      else if (c.style === 5) { g.beginPath(); g.ellipse(-R * 0.46, -R * 0.05, R * 0.1, R * 0.2, 0, 0, Math.PI * 2); g.ellipse(R * 0.46, -R * 0.05, R * 0.1, R * 0.2, 0, 0, Math.PI * 2); g.fill(); }
      if (c.beard) { g.fillStyle = c.hair; g.beginPath(); g.ellipse(0, R * 0.32, R * 0.42, R * 0.28, 0, 0, Math.PI); g.fill(); }
      // face
      g.fillStyle = '#2a2320';
      g.beginPath(); g.arc(-R * 0.18, -R * 0.02, R * 0.055, 0, Math.PI * 2); g.arc(R * 0.18, -R * 0.02, R * 0.055, 0, Math.PI * 2); g.fill();
      if (c.style === 5) { g.fillStyle = c.hair; rr(g, -R * 0.2, R * 0.13, R * 0.4, R * 0.08, R * 0.04); g.fill(); }
      g.strokeStyle = '#2a2320'; g.lineWidth = Math.max(1.2, R * 0.05); g.lineCap = 'round';
      g.beginPath(); g.arc(0, R * 0.16, R * 0.16, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
      if (c.glasses) {
        g.strokeStyle = '#2a2320'; g.lineWidth = Math.max(1, R * 0.04);
        g.beginPath(); g.arc(-R * 0.18, -R * 0.02, R * 0.13, 0, Math.PI * 2); g.moveTo(R * 0.31, -R * 0.02); g.arc(R * 0.18, -R * 0.02, R * 0.13, 0, Math.PI * 2);
        g.moveTo(-R * 0.05, -R * 0.02); g.lineTo(R * 0.05, -R * 0.02); g.stroke();
      }
      g.fillStyle = 'rgba(255,110,110,.25)';
      g.beginPath(); g.arc(-R * 0.3, R * 0.14, R * 0.08, 0, Math.PI * 2); g.arc(R * 0.3, R * 0.14, R * 0.08, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    function wrapText(text, x, y, maxW, lh) {
      const words = text.split(' ');
      let line = '', yy = y;
      for (const w of words) {
        const t = line ? line + ' ' + w : w;
        if (g.measureText(t).width > maxW && line) { g.fillText(line, x, yy); line = w; yy += lh; }
        else line = t;
      }
      if (line) g.fillText(line, x, yy);
      return yy;
    }
    function panel(w, h) {
      const x = (cssW - w) / 2, y = (cssH - h) / 2;
      g.fillStyle = 'rgba(0,0,0,.25)';
      rr(g, x, y + 6, w, h, 20); g.fill();
      g.fillStyle = pal.card;
      rr(g, x, y, w, h, 20); g.fill();
      return { x, y };
    }
    function blink() { return 0.7 + 0.3 * Math.sin(time * 4.5); }
    function drawOverlay() {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const small = cssW < 430;
      const show = state === 'ready' || state === 'card' || state === 'over' || paused || state === 'won' || state === 'lost';
      if (!show) return;
      if (state === 'won' || state === 'lost') {
        if (paused) { /* fall through to pause veil below */ } else {
          const won = state === 'won';
          const t = Math.min(1, stateT * 3);
          g.globalAlpha = t;
          g.fillStyle = pal.veil; g.fillRect(0, 0, cssW, cssH);
          g.font = '700 ' + (small ? 40 : 56) + 'px ' + FONT;
          g.textAlign = 'center'; g.textBaseline = 'middle';
          const y = cssH / 2 - 10 + (1 - ease(t)) * 20;
          g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.35)';
          const head = won ? 'Gewonnen!' : 'Verloren\u2026';
          g.strokeText(head, cssW / 2, y);
          g.fillStyle = won ? '#ffd23f' : '#ffffff';
          g.fillText(head, cssW / 2, y);
          g.font = '600 ' + (small ? 16 : 19) + 'px ' + FONT;
          g.fillStyle = '#fff';
          g.fillText(match.score[0] + ' \u2013 ' + match.score[1] + ' tegen ' + cpuFor(level).role + ' ' + cpuFor(level).name, cssW / 2, y + (small ? 38 : 48));
          if (won && stateT > 0.8) { g.globalAlpha = t * blink(); g.font = '600 14px ' + FONT; g.fillText('Tik of druk op spatie', cssW / 2, y + (small ? 66 : 80)); }
          g.globalAlpha = 1;
          return;
        }
      }
      g.fillStyle = pal.veil; g.fillRect(0, 0, cssW, cssH);
      if (paused) {
        const { x, y } = panel(Math.min(cssW - 32, 340), 150);
        g.fillStyle = pal.cardInk; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '700 28px ' + FONT; g.fillText('Gepauzeerd', cssW / 2, y + 48);
        g.font = '500 15px ' + FONT; g.fillStyle = pal.cardMuted;
        g.fillText('Tik of druk op spatie', cssW / 2, y + 88);
        g.fillText('om verder te spelen', cssW / 2, y + 110);
        return;
      }
      if (state === 'ready') {
        const w = Math.min(cssW - 32, 420), h = Math.min(cssH - 32, small ? 300 : 300);
        const { x, y } = panel(w, h);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = pal.cardInk; g.font = '700 ' + (small ? 30 : 36) + 'px ' + FONT;
        g.fillText('Bureautennis', cssW / 2, y + 46);
        g.font = '500 ' + (small ? 14 : 15) + 'px ' + FONT; g.fillStyle = pal.cardMuted;
        wrapText('Versla je collega\u2019s een voor een. Wie eerst 5 punten heeft, wint. Elk punt dat jij maakt telt voor je score.', cssW / 2, y + 86, w - 48, 20);
        // mini preview: three avatars
        [0, 6, 9].forEach((i, j) => drawAvatar(cssW / 2 + (j - 1) * 64, y + 178, 22, CPUS[i]));
        g.globalAlpha = blink();
        g.fillStyle = '#1f9d55'; g.font = '700 ' + (small ? 15 : 16) + 'px ' + FONT;
        g.fillText('Tik of druk op spatie om te starten', cssW / 2, y + h - 52);
        g.globalAlpha = 1;
        g.font = '500 13px ' + FONT; g.fillStyle = pal.cardMuted;
        g.fillText('Jouw record ' + P.fmtNum(best) + (officeBest ? ' \u00b7 kantoorrecord ' + P.fmtNum(officeBest) : ''), cssW / 2, y + h - 24);
        return;
      }
      if (state === 'card') {
        const c = cpuFor(level);
        const w = Math.min(cssW - 28, 420), h = Math.min(cssH - 28, 350);
        const { y } = panel(w, h);
        const t = ease(Math.min(1, stateT * 2.5));
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = pal.cardInk; g.font = '700 15px ' + FONT;
        g.fillText(level === 0 ? 'Eerste tegenstander' : 'Volgende tegenstander', cssW / 2, y + 24);
        g.fillStyle = pal.cardMuted; g.font = '600 12px ' + FONT;
        g.fillText((level < LADDER ? 'Ronde ' + (level + 1) + ' van ' + LADDER : 'Bonusronde ' + (level - LADDER + 1)) + (total ? ' \u00b7 score ' + total : ''), cssW / 2, y + 44);
        // ladder dots
        const n = LADDER, dw = Math.min(16, (w - 60) / n);
        for (let i = 0; i < n; i++) {
          const dx = cssW / 2 + (i - (n - 1) / 2) * dw;
          const cur = i === Math.min(level, n - 1);
          g.fillStyle = i < level ? '#1f9d55' : cur ? CPUS[i].col : 'rgba(128,128,128,.3)';
          g.beginPath(); g.arc(dx, y + 64, cur ? 4.5 : 3, 0, Math.PI * 2); g.fill();
        }
        const ay = y + 124;
        g.fillStyle = c.col; g.globalAlpha = 0.16;
        g.beginPath(); g.arc(cssW / 2, ay, 46 * t, 0, Math.PI * 2); g.fill();
        g.globalAlpha = 1;
        drawAvatar(cssW / 2, ay, 38 * (0.6 + 0.4 * t), c);
        g.fillStyle = pal.cardInk; g.font = '700 ' + (small ? 24 : 28) + 'px ' + FONT;
        g.fillText(c.role + ' ' + c.name, cssW / 2, y + 194);
        g.font = 'italic 500 ' + (small ? 14 : 15) + 'px ' + FONT; g.fillStyle = pal.cardMuted;
        const ly = wrapText('\u201c' + c.quote + '\u201d', cssW / 2, y + 226, w - 50, 19);
        // skill meter
        const sk = Math.min(1, (level + 1) / LADDER);
        const mw = Math.min(180, w - 90), mx = cssW / 2 - mw / 2 + 14, my = Math.min(ly + 26, y + h - 62);
        g.fillStyle = 'rgba(128,128,128,.22)'; rr(g, mx, my, mw, 8, 4); g.fill();
        g.fillStyle = c.col; rr(g, mx, my, Math.max(8, mw * sk * t), 8, 4); g.fill();
        g.font = '600 11px ' + FONT; g.fillStyle = pal.cardMuted; g.textAlign = 'right'; g.fillText('niveau', mx - 8, my + 4);
        g.textAlign = 'center';
        g.globalAlpha = blink();
        g.fillStyle = '#1f9d55'; g.font = '700 15px ' + FONT;
        g.fillText('Tik of druk op spatie', cssW / 2, y + h - 26);
        g.globalAlpha = 1;
        return;
      }
      if (state === 'over' && overInfo) {
        const c = cpuFor(overInfo.level);
        const w = Math.min(cssW - 28, 400), h = Math.min(cssH - 28, overInfo.record ? 320 : 300);
        const { x, y } = panel(w, h);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = pal.cardMuted; g.font = '600 14px ' + FONT;
        g.fillText('Uitgeschakeld door ' + c.role + ' ' + c.name, cssW / 2, y + 30);
        g.fillStyle = pal.cardInk; g.font = '700 64px ' + FONT;
        g.fillText(String(overInfo.score), cssW / 2, y + 92);
        g.font = '600 14px ' + FONT; g.fillStyle = pal.cardMuted;
        g.fillText(overInfo.score === 1 ? 'punt gescoord' : 'punten gescoord', cssW / 2, y + 132);
        let yy = y + 166;
        if (overInfo.record) {
          g.fillStyle = '#ffc928';
          rr(g, cssW / 2 - 82, yy - 16, 164, 32, 16); g.fill();
          g.fillStyle = '#15161b'; g.font = '700 16px ' + FONT;
          g.fillText('Nieuw record!', cssW / 2, yy + 1);
          yy += 40;
        }
        g.fillStyle = pal.cardInk; g.font = '600 15px ' + FONT;
        g.fillText('Record ' + P.fmtNum(overInfo.best) + '  \u00b7  ronde ' + (overInfo.level + 1) + (officeBest ? '  \u00b7  kantoor ' + P.fmtNum(officeBest) : ''), cssW / 2, yy + 6);
        g.globalAlpha = stateT > 0.6 ? blink() : 0.3;
        g.fillStyle = '#1f9d55';
        rr(g, cssW / 2 - 90, y + h - 62, 180, 40, 12); g.fill();
        g.fillStyle = '#fff'; g.font = '700 16px ' + FONT;
        g.fillText('Opnieuw', cssW / 2, y + h - 41);
        g.globalAlpha = 1;
        g.font = '500 12px ' + FONT; g.fillStyle = pal.cardMuted;
        g.fillText('tik, spatie of Enter', cssW / 2, y + h - 10);
      }
    }
    function draw() {
      if (!cssW || !bg) return;
      const sx = shake ? rnd(-shake, shake) : 0, sy = shake ? rnd(-shake, shake) : 0;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.drawImage(bg, sx * dpr, sy * dpr);
      court(g);
      if (shake) { const o = sOff(sx, sy); g.translate(o.u, o.v); }
      for (const p of plants) drawPlant(p);
      // clipboards
      const m = match;
      const fcv = fc(), fpv = fp();
      const youU = (m ? m.faceP() : Lu * fpv + PT) - PT / 2, cpuU = (m ? m.faceC() : Lu * (1 - fcv) - PT) + PT / 2;
      drawClipboard(youU, m ? m.you.v : A / 2, 0, flashYou);
      drawClipboard(cpuU, m ? m.cpu.v : A / 2, 1, flashCpu);
      if (state === 'match' || state === 'won' || state === 'lost') drawBall();
      drawParts();
      drawPops();
      drawHud();
      drawOverlay();
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!canvas.isConnected) return;
      const modal = !!(P.isModalOpen && P.isModalOpen());
      if (modal && (state === 'match' || state === 'won' || state === 'lost')) paused = true;
      if (prevModal && !modal) {
        const a = document.activeElement;
        if (!a || a === document.body || a.id === 'bHow') { try { canvas.focus({ preventScroll: true }); } catch {} }
      }
      prevModal = modal;
      let dt = (now - (last || now)) / 1000;
      last = now;
      if (dt > 0.1) dt = 0.1;
      if (++palCheck % 30 === 1) checkTheme();
      if (!paused && !modal) {
        acc += dt;
        let n = 0;
        while (acc >= STEP && n++ < 24) { update(STEP); acc -= STEP; }
        if (n >= 24) acc = 0;
      } else { acc = 0; time += dt; }
      draw();
    }

    /* ---------- boot ---------- */
    checkTheme();
    resize();
    resizeObs.observe(el);
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    raf = requestAnimationFrame(frame);
    // test hook on the element itself (no globals)
    canvas.__tennis = {
      info: () => ({ state, paused, level, total, vertical, cssW, cssH, Lu, score: match ? match.score.slice() : null, phase: match && match.phase, ball: match && { ...match.ball }, you: match && match.you.v, cpu: match && match.cpu.v, best }),
      winPoint: () => { if (match && match.phase === 'play') { match.ball.u = match.Lu + 10; match.ball.vu = 50; } },
      losePoint: () => { if (match && match.phase === 'play') { match.ball.u = -10; match.ball.vu = -50; } },
    };

    return {
      destroy() {
        cancelAnimationFrame(raf);
        resizeObs.disconnect();
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
        document.removeEventListener('visibilitychange', onVis);
      },
    };
  }

  P.register({
    id: ID,
    name: 'Bureautennis',
    kind: 'arcade',
    color: '#1f9d55',
    tagline: 'Pingpong op je bureau. Versla de hele afdeling.',
    icon: ICON,
    howTo: '<p>Speel pingpong over je bureau met een <b>klembord</b> als batje. Elke wedstrijd gaat tot <b>5 punten</b>. Win je, dan wacht een sterkere collega, tot en met de CEO.</p>' +
      '<ul><li>Je <b>score</b> is het totaal aantal punten dat jij maakt. Verlies je een wedstrijd, dan is het spel voorbij.</li>' +
      '<li>Raak je de bal met de <b>rand</b> van je klembord, dan schiet hij schuin weg. Beweeg je tijdens de slag, dan geef je hem <b>effect</b>.</li>' +
      '<li>Elke slag gaat de bal iets sneller. De linialen aan de zijkant kaatsen hem terug.</li>' +
      '<li><b>Muis of touch:</b> beweeg of sleep om je klembord te verschuiven (links op een breed scherm, onderaan op je telefoon).</li>' +
      '<li><b>Toetsenbord:</b> pijltjes of W/S (A/D op je telefoon-indeling). <b>Spatie</b> start en slaat op, <b>P</b> of <b>Esc</b> pauzeert.</li></ul>',
    mount,
    _sim: { createMatch, lvlParams, cpus: CPUS },
  });
})();
