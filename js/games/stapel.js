/* Pauze — Stapel: drop sliding sticky-note pads and archive boxes to build the tallest tower in the office. */
(() => {
  const P = window.Pauze;
  const ID = 'stapel';

  /* ---------- world (units; the view is 400 x 500 at zoom 1) ---------- */
  const W = 400, H = 500;
  const LH = 24;             // layer height
  const BASE = 150;          // footprint of the first box
  const DX = 0.5, DY = 0.38; // oblique depth projection
  const R = 172;             // slide range from the tower axis
  const STEP = 1 / 120;
  const GRAV = 1500;
  const FLOOR_Y = -104, CEIL_Y = 18 * LH, ROOF_Y = CEIL_Y + 40;
  const DESK_Z = -100;      // front edge of the desk
  const CAM_MIN = 92;
  const MILESTONES = [
    { y: CEIL_Y, text: 'Door het plafond!' },
    { y: ROOF_Y + 30, text: 'Door het dak!' },
    { y: 900, text: 'Tussen de wolken!' },
    { y: 1500, text: 'Hoger dan de vliegtuigen!' },
    { y: 2200, text: 'Hallo ruimte!' },
  ];
  const speedFor = (n) => Math.min(440, 135 + n * 5.2);
  const FONT = 'Fredoka, Inter, system-ui, sans-serif';
  const NOTE_COLS = ['#ffd84d', '#ff8fb8', '#ffa94d', '#6fdcae', '#6cc7ff', '#b79cff'];
  const KRAFT = '#cf9f66';
  const CONFETTI = ['#ffd84d', '#ff8fb8', '#6fdcae', '#6cc7ff', '#b79cff', '#ffffff'];

  const ICON = '<svg viewBox="0 0 64 64">' +
    '<path d="M14 50h36l4 4H18z" fill="#fff" opacity=".45"/>' +
    '<path d="M16 40h28l6-5H22z" fill="#fff" opacity=".8"/><path d="M16 40h28v8H16z" fill="#fff"/><path d="M44 40l6-5v8l-6 5z" fill="#fff" opacity=".6"/>' +
    '<path d="M20 28h24l5-4H25z" fill="#fff" opacity=".8"/><path d="M20 28h24v8H20z" fill="#fff"/><path d="M44 28l5-4v8l-5 4z" fill="#fff" opacity=".6"/>' +
    '<path d="M27 32.5q2 1.6 4 0" fill="none" stroke="#ff9f1c" stroke-width="1.8" stroke-linecap="round"/><circle cx="27.5" cy="30.6" r="1" fill="#ff9f1c"/><circle cx="30.5" cy="30.6" r="1" fill="#ff9f1c"/>' +
    '<path d="M30 16h20l4-3.5H34z" fill="#fff" opacity=".8"/><path d="M30 16h20v8H30z" fill="#fff"/><path d="M50 16l4-3.5v8L50 24z" fill="#fff" opacity=".6"/>' +
    '<path d="M18 16h8v8h-8z" fill="#fff" opacity=".55" transform="rotate(-24 22 20)"/>' +
    '<path d="M44 42h4M22 44h14" stroke="#ff9f1c" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>' +
    '</svg>';

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rnd = (a, b) => a + Math.random() * (b - a);
  function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mix(h, to, t) {
    const a = hexRgb(h), b = to === 'w' ? [255, 255, 255] : to === 'k' ? [20, 16, 30] : hexRgb(to);
    return 'rgb(' + a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',') + ')';
  }
  const shadeCache = new Map();
  function shades(c) {
    let s = shadeCache.get(c);
    if (!s) { s = { top: mix(c, 'w', 0.28), front: c, side: mix(c, 'k', 0.2), line: mix(c, 'k', 0.42), ink: mix(c, 'k', 0.62), deep: mix(c, 'k', 0.32) }; shadeCache.set(c, s); }
    return s;
  }

  function palette(dark) {
    return dark ? {
      dark: true,
      wallTop: '#262c42', wallBot: '#1f2436', skirt: '#171b28', floor: '#2b2533', floorLine: '#352e3f',
      deskTop: '#7a5338', deskFront: '#5d3e2a', deskEdge: '#8c6244', leg: '#4a5064',
      glass0: '#0d1736', glass1: '#1c2a58', city: '#141d3c', cityLit: 'rgba(255,210,120,.75)', frame: '#3a4160',
      board: '#d9dde8', boardInk: '#4b6cc7', clock: '#e9ecf5', clockInk: '#22273a',
      ceil: '#2d3348', ceilLine: '#262b3e', lamp: '#fff2c2', cone: 'rgba(255,226,150,.13)',
      roof: '#3b404d', roofTop: '#4a505f', parapet: '#555c6c', metal: '#6c748a',
      sky: [[ROOF_Y, '#1c2752'], [900, '#141c44'], [1500, '#0d1336'], [2100, '#080a24'], [2800, '#020208']],
      cloud: 'rgba(160,170,220,.16)', starA: 0.9,
      ink: '#ffffff', stroke: 'rgba(8,10,24,.75)', panel: 'rgba(25,28,40,1)', panelInk: '#eef0f6', muted: '#9ca2b2', shadow: 'rgba(0,0,0,.35)',
    } : {
      dark: false,
      wallTop: '#f4efe4', wallBot: '#e9e1d1', skirt: '#d3c7b0', floor: '#b88a5e', floorLine: '#a67a50',
      deskTop: '#d29a66', deskFront: '#ad7646', deskEdge: '#e3b384', leg: '#7c828f',
      glass0: '#9fd4ff', glass1: '#dff1ff', city: '#a9c4dc', cityLit: 'rgba(255,255,255,.65)', frame: '#ffffff',
      board: '#ffffff', boardInk: '#3b6fd8', clock: '#ffffff', clockInk: '#2a2d38',
      ceil: '#f6f5f1', ceilLine: '#e2e0d8', lamp: '#fffdf0', cone: 'rgba(255,250,215,.35)',
      roof: '#8e939c', roofTop: '#a7acb5', parapet: '#c3c7ce', metal: '#9aa1ad',
      sky: [[ROOF_Y, '#a8dcff'], [900, '#6cb8f5'], [1500, '#4b7fdb'], [2100, '#3b3c9a'], [2800, '#0c0b26']],
      cloud: 'rgba(255,255,255,.92)', starA: 0,
      ink: '#ffffff', stroke: 'rgba(30,24,40,.55)', panel: 'rgba(255,255,255,1)', panelInk: '#15161b', muted: '#5b5e69', shadow: 'rgba(60,40,20,.18)',
    };
  }

  function mount(el, ctx) {
    /* ---------- DOM ---------- */
    const wrap = document.createElement('div');
    wrap.className = 'st-wrap';
    wrap.style.cssText = 'display:flex;justify-content:center;align-items:flex-start;width:100%;background:var(--card2);';
    const canvas = document.createElement('canvas');
    canvas.className = 'st-canvas';
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Stapel: tik, klik of druk op spatie om het blok te laten vallen.');
    canvas.style.cssText = 'display:block;touch-action:manipulation;-webkit-tap-highlight-color:transparent;outline:none;cursor:pointer;user-select:none;-webkit-user-select:none';
    wrap.appendChild(canvas);
    el.innerHTML = '';
    el.appendChild(wrap);
    const g = canvas.getContext('2d');

    let cssW = 400, cssH = 500, dpr = 1, k = 1;
    function resize() {
      const avail = Math.max(240, el.clientWidth || 400);
      const maxH = Math.max(320, (window.innerHeight || 800) * 0.78);
      cssW = Math.floor(Math.min(avail, maxH * 0.8));
      cssH = Math.round(cssW * 1.25);
      dpr = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.width = cssW + 'px';
      canvas.style.height = cssH + 'px';
      k = cssW / W;
      draw();
    }
    const ro = new ResizeObserver(() => resize());

    let pal = palette(false);
    function checkTheme() {
      let dark = false;
      try {
        const m = getComputedStyle(el).backgroundColor.match(/\d+(\.\d+)?/g);
        if (m) dark = 0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2] < 110;
      } catch {}
      if (dark !== pal.dark) { pal = palette(dark); skyGrad = null; }
    }
    const reduced = P.reducedMotion();

    /* ---------- scenery (random per mount) ---------- */
    const clouds = Array.from({ length: 16 }, () => ({ x: rnd(-320, 320), y: rnd(600, 1700), s: rnd(0.7, 1.5), v: rnd(4, 12) }));
    const stars = Array.from({ length: 70 }, () => ({ x: rnd(-360, 360), y: rnd(0, 700), r: rnd(0.7, 1.9), p: rnd(0, 6.28) }));
    const cityA = Array.from({ length: 7 }, (_, i) => ({ w: rnd(10, 18), h: rnd(40, 140), lit: Array.from({ length: 12 }, () => Math.random() < 0.45) }));

    /* ---------- state ---------- */
    let state = 'ready'; // ready | play | pause | dying | over
    let stack, moving, debris, parts, pops, rings;
    let score, placed, perfects, streak, colorIdx, nextMilestone;
    let camY = CAM_MIN, camT = CAM_MIN, zoom = 1, zoomT = 1, shake = 0, t = 0;
    let deathAt = 0, overAt = 0, result = null, finishedRun = false;
    let raf = 0, last = 0, acc = 0, prevModal = false, palCheck = 0;
    let skyGrad = null, skyFor = null;

    function makeBlock(lv, cx, cz, sx, sz) {
      const box = lv === 0 || lv % 5 === 4;
      const col = box ? KRAFT : NOTE_COLS[colorIdx++ % NOTE_COLS.length];
      return { lv, cx, cz, sx, sz, col, kind: box ? 'box' : 'note', doodle: Math.random() < 0.8 ? Math.floor(Math.random() * 8) : -1, seed: Math.random(), land: 0, grow: null };
    }
    function resetWorld() {
      colorIdx = Math.floor(Math.random() * NOTE_COLS.length);
      stack = [makeBlock(0, 0, 0, BASE, BASE)];
      debris = []; parts = []; pops = []; rings = [];
      score = 0; placed = 0; perfects = 0; streak = 0;
      nextMilestone = 0;
      camT = CAM_MIN; zoomT = 1;
      result = null; finishedRun = false;
      spawn(true);
    }
    function top() { return stack[stack.length - 1]; }
    function spawn(attract) {
      const tp = top();
      const lv = tp.lv + 1;
      const axis = lv % 2 ? 'x' : 'z';
      const b = makeBlock(lv, tp.cx, tp.cz, tp.sx, tp.sz);
      const side = Math.random() < 0.5 ? -1 : 1;
      const c = axis === 'x' ? 'cx' : 'cz';
      b[c] = tp[c] + side * R;
      moving = { b, axis, dir: -side, speed: attract ? 120 : speedFor(placed) * rnd(0.92, 1.08) };
    }

    /* ---------- core move ---------- */
    function drop() {
      if (!moving) return;
      const m = moving, b = m.b, tp = top();
      const c = m.axis === 'x' ? 'cx' : 'cz', s = m.axis === 'x' ? 'sx' : 'sz';
      const d = b[c] - tp[c];
      const size = b[s];
      const tol = Math.max(3, size * 0.04);
      moving = null;
      if (Math.abs(d) >= size) return miss(b, m);
      b.land = 1;
      if (Math.abs(d) <= tol) {
        b[c] = tp[c];
        streak++; perfects++;
        score += 2;
        if (streak >= 3 && (b.sx < BASE || b.sz < BASE)) {
          b.grow = { fx: b.sx, fz: b.sz, t: 0 };
          b.sx = Math.min(BASE, b.sx + 8);
          b.sz = Math.min(BASE, b.sz + 8);
        }
        stack.push(b);
        perfectFx(b, streak);
      } else {
        streak = 0;
        const over = Math.abs(d), keep = size - over, sg = Math.sign(d);
        b[c] = tp[c] + d / 2;
        b[s] = keep;
        const piece = Object.assign({}, b, { land: 0, grow: null });
        piece[s] = over;
        piece[c] = b[c] + sg * (keep / 2 + over / 2);
        debris.push({ b: piece, axis: c, v: sg * rnd(30, 70) + m.dir * m.speed * 0.15, dy: 0, vy: rnd(10, 60), rot: 0, vr: sg * rnd(1.6, 3.4) * (m.axis === 'z' ? -1 : 1), behind: m.axis === 'z' && sg > 0 });
        score += 1;
        stack.push(b);
        cutFx(b, c, sg);
      }
      placed++;
      const yTop = (b.lv + 1) * LH;
      while (nextMilestone < MILESTONES.length && yTop >= MILESTONES[nextMilestone].y) {
        pops.push({ text: MILESTONES[nextMilestone].text, x: 0, y: yTop + 70, t: 0, life: 2.2, size: 24, col: '#ffffff', banner: true });
        nextMilestone++;
      }
      spawn(false);
    }
    function miss(b, m) {
      const c = m.axis === 'x' ? 'cx' : 'cz';
      debris.push({ b, axis: c, v: m.dir * m.speed * 0.35, dy: 0, vy: 40, rot: 0, vr: (m.dir || 1) * rnd(2.5, 4), behind: m.axis === 'z' && b.cz > top().cz });
      streak = 0;
      state = 'dying';
      deathAt = t;
      if (!reduced) shake = 14;
      // reveal the whole tower
      const towerTop = (top().lv + 1) * LH;
      const lo = FLOOR_Y - 30, hi = towerTop + 70;
      zoomT = Math.min(1, (H * 0.9) / (hi - lo));
      camT = zoomT < 1 ? (lo + hi) / 2 : camT;
      if (!finishedRun) {
        finishedRun = true;
        try { result = ctx.finish({ score }) || null; } catch (e) { result = null; }
      }
    }

    /* ---------- effects ---------- */
    function perfectFx(b, n) {
      for (const p of pops) if (!p.banner && p.t < p.life * 0.7) p.t = p.life * 0.7; // older pops make way
      rings.push({ b: Object.assign({}, b), t: 0 });
      const y = (b.lv + 1) * LH;
      pops.push({ text: n >= 2 ? 'Perfect! ×' + n : 'Perfect!', x: b.cx + b.cz * DX, y: y + b.cz * DY + 26, t: 0, life: 1, size: n >= 3 ? 26 : 22, col: '#ffffff' });
      if (b.grow) pops.push({ text: 'Groter!', x: b.cx + b.cz * DX, y: y + b.cz * DY + 4, t: -0.12, life: 0.9, size: 16, col: '#fff6c4' });
      for (let i = 0; i < 16 + Math.min(n, 6) * 2; i++) {
        const a = rnd(0, Math.PI * 2);
        parts.push({ x: b.cx + Math.cos(a) * b.sx * 0.5, z: b.cz + Math.sin(a) * b.sz * 0.5, y, vx: Math.cos(a) * rnd(40, 120), vz: Math.sin(a) * rnd(40, 120), vy: rnd(80, 220), life: rnd(0.6, 1), max: 1, c: CONFETTI[i % CONFETTI.length], kind: 'conf', r: rnd(0, 6) });
      }
    }
    function cutFx(b, c, sg) {
      const y = (b.lv + 0.5) * LH;
      for (let i = 0; i < 9; i++) {
        const along = b[c] + sg * (c === 'cx' ? b.sx : b.sz) / 2;
        const x = c === 'cx' ? along : b.cx + rnd(-b.sx / 2, b.sx / 2);
        const z = c === 'cz' ? along : b.cz + rnd(-b.sz / 2, b.sz / 2);
        parts.push({ x, z, y: y + rnd(-8, 8), vx: c === 'cx' ? sg * rnd(20, 80) : rnd(-20, 20), vz: c === 'cz' ? sg * rnd(20, 80) : rnd(-20, 20), vy: rnd(20, 90), life: rnd(0.35, 0.6), max: 0.6, c: 'puff', kind: 'puff', r: rnd(2, 5) });
      }
    }

    /* ---------- update ---------- */
    function update(dt) {
      t += dt;
      if (moving && (state === 'play' || state === 'ready')) {
        const m = moving, c = m.axis === 'x' ? 'cx' : 'cz', tp = top();
        m.b[c] += m.dir * m.speed * dt;
        if (m.b[c] > tp[c] + R) { m.b[c] = tp[c] + R; m.dir = -1; }
        if (m.b[c] < tp[c] - R) { m.b[c] = tp[c] - R; m.dir = 1; }
      }
      for (const b of stack) {
        if (b.land > 0) b.land = Math.max(0, b.land - dt * 5);
        if (b.grow) { b.grow.t += dt / 0.25; if (b.grow.t >= 1) b.grow = null; }
      }
      const viewBottom = camY - H / 2 / zoom - 200;
      for (let i = debris.length - 1; i >= 0; i--) {
        const d = debris[i];
        d.vy += GRAV * dt;
        d.dy -= d.vy * dt;
        d.b[d.axis] += d.v * dt;
        d.rot += d.vr * dt;
        if (d.b.lv * LH + d.dy < Math.min(viewBottom, FLOOR_Y - 400)) debris.splice(i, 1);
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life -= dt;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt;
        if (p.kind === 'conf') { p.vy -= 520 * dt; p.vx *= 0.985; p.vz *= 0.985; p.r += dt * 8; }
        else { p.vy *= 0.96; p.vx *= 0.94; p.vz *= 0.94; }
      }
      for (let i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; if (pops[i].t > pops[i].life) pops.splice(i, 1); }
      for (let i = rings.length - 1; i >= 0; i--) { rings[i].t += dt; if (rings[i].t > 0.55) rings.splice(i, 1); }
      for (const c of clouds) { c.x += c.v * dt; if (c.x > 360) c.x = -360; }

      if (state === 'play' || state === 'ready') camT = Math.max(CAM_MIN, (top().lv + 1) * LH + 80);
      const f = 1 - Math.exp(-dt * (state === 'dying' || state === 'over' ? 2.6 : 5));
      camY += (camT - camY) * f;
      zoom += (zoomT - zoom) * f;
      if (shake > 0) shake = Math.max(0, shake - dt * 30);
      if (state === 'dying' && t - deathAt > 0.75) { state = 'over'; overAt = performance.now(); }
    }

    /* ---------- drawing helpers ---------- */
    const PX = (x, z) => x + z * DX;
    const PY = (y, z) => -(y + z * DY);
    function poly(pts) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); }
    function rr(x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }

    function drawBlock(b, yOff = 0, alpha = 1) {
      let sx = b.sx, sz = b.sz;
      if (b.grow) { const e = 1 - Math.pow(1 - b.grow.t, 3); sx = lerp(b.grow.fx, b.sx, e); sz = lerp(b.grow.fz, b.sz, e); }
      const x0 = b.cx - sx / 2, x1 = b.cx + sx / 2, z0 = b.cz - sz / 2, z1 = b.cz + sz / 2;
      const sq = b.land ? Math.sin(b.land * Math.PI) * 2.2 : 0;
      const yb = b.lv * LH + yOff, yt = yb + LH - sq;
      const S = shades(b.col);
      if (alpha < 1) g.globalAlpha = alpha;
      // side
      poly([PX(x1, z0), PY(yb, z0), PX(x1, z1), PY(yb, z1), PX(x1, z1), PY(yt, z1), PX(x1, z0), PY(yt, z0)]);
      g.fillStyle = S.side; g.fill();
      // front
      const fx = PX(x0, z0), fy = PY(yt, z0), fw = sx, fh = yt - yb;
      g.fillStyle = S.front; g.fillRect(fx, fy, fw, fh);
      // top
      poly([PX(x0, z0), PY(yt, z0), PX(x1, z0), PY(yt, z0), PX(x1, z1), PY(yt, z1), PX(x0, z1), PY(yt, z1)]);
      g.fillStyle = S.top; g.fill();
      // details
      g.save();
      g.beginPath(); g.rect(fx, fy, fw, fh); g.clip();
      if (b.kind === 'box') {
        g.fillStyle = S.deep; g.globalAlpha *= 0.35; g.fillRect(fx, fy, fw, fh * 0.26); g.globalAlpha = alpha;
        const lw = Math.min(46, fw * 0.4);
        if (fw > 30) {
          g.fillStyle = 'rgba(255,255,255,.92)';
          g.fillRect(fx + Math.min(14, fw * 0.12), fy + fh * 0.38, lw, fh * 0.46);
          g.strokeStyle = 'rgba(40,40,70,.55)'; g.lineWidth = 1.2;
          g.beginPath();
          const lx = fx + Math.min(14, fw * 0.12) + 4;
          g.moveTo(lx, fy + fh * 0.53); g.lineTo(lx + lw * (0.5 + b.seed * 0.4), fy + fh * 0.53);
          g.moveTo(lx, fy + fh * 0.7); g.lineTo(lx + lw * 0.45, fy + fh * 0.7);
          g.stroke();
        }
        if (fw > 70) { g.fillStyle = S.ink; g.globalAlpha *= 0.7; rr(fx + fw - 34, fy + fh * 0.45, 20, 6, 3); g.fill(); g.globalAlpha = alpha; }
      } else {
        g.strokeStyle = S.line; g.globalAlpha *= 0.28; g.lineWidth = 0.8;
        g.beginPath();
        for (let q = 1; q <= 3; q++) { const yy = fy + (fh * q) / 4; g.moveTo(fx, yy); g.lineTo(fx + fw, yy); }
        g.stroke(); g.globalAlpha = alpha;
        g.fillStyle = S.deep; g.globalAlpha *= 0.25; g.fillRect(fx, fy, fw, 3); g.globalAlpha = alpha;
      }
      g.restore();
      // doodle on top (sticky notes) or lid seam (boxes)
      if (b.kind === 'note' && b.doodle >= 0) {
        g.save();
        const ox = PX(x0, z0), oy = PY(yt, z0);
        g.transform(PX(x1, z0) - ox, PY(yt, z0) - oy, PX(x0, z1) - ox, PY(yt, z1) - oy, ox, oy);
        doodle(b.doodle, S.ink, b.seed);
        g.restore();
      } else if (b.kind === 'box') {
        g.strokeStyle = S.line; g.globalAlpha *= 0.35; g.lineWidth = 1;
        const zm = b.cz;
        g.beginPath(); g.moveTo(PX(x0, zm), PY(yt, zm)); g.lineTo(PX(x1, zm), PY(yt, zm)); g.stroke();
        g.globalAlpha = alpha;
      }
      // crisp edges
      g.strokeStyle = S.line; g.globalAlpha *= 0.55; g.lineWidth = 1; g.lineJoin = 'round';
      poly([PX(x0, z0), PY(yb, z0), PX(x1, z0), PY(yb, z0), PX(x1, z1), PY(yb, z1), PX(x1, z1), PY(yt, z1), PX(x0, z1), PY(yt, z1), PX(x0, z0), PY(yt, z0)]);
      g.stroke();
      g.beginPath(); g.moveTo(PX(x0, z0), PY(yt, z0)); g.lineTo(PX(x1, z0), PY(yt, z0)); g.lineTo(PX(x1, z1), PY(yt, z1)); g.moveTo(PX(x1, z0), PY(yt, z0)); g.lineTo(PX(x1, z0), PY(yb, z0)); g.stroke();
      g.globalAlpha = 1;
    }
    // Doodles in the unit square of a note's top face (u to the right, v to the back).
    function doodle(kind, ink, seed) {
      g.strokeStyle = ink; g.fillStyle = ink;
      g.globalAlpha *= 0.55;
      g.lineWidth = 0.035; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath();
      const cx = 0.5 + (seed - 0.5) * 0.15, cy = 0.5;
      switch (kind) {
        case 0: // smiley
          g.arc(cx, cy, 0.24, 0, Math.PI * 2);
          g.moveTo(cx - 0.12, cy - 0.04); g.quadraticCurveTo(cx, cy - 0.17, cx + 0.12, cy - 0.04);
          g.stroke(); g.beginPath(); g.arc(cx - 0.08, cy + 0.08, 0.03, 0, 7); g.arc(cx + 0.08, cy + 0.08, 0.03, 0, 7); g.fill();
          break;
        case 1: // heart
          g.moveTo(cx, cy - 0.2); g.bezierCurveTo(cx - 0.32, cy + 0.05, cx - 0.12, cy + 0.32, cx, cy + 0.12);
          g.bezierCurveTo(cx + 0.12, cy + 0.32, cx + 0.32, cy + 0.05, cx, cy - 0.2); g.stroke();
          break;
        case 2: // star
          for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + (i * 4 * Math.PI) / 5; const x = cx + Math.cos(a) * 0.25, y = cy + Math.sin(a) * 0.25; i ? g.lineTo(x, y) : g.moveTo(x, y); }
          g.closePath(); g.stroke();
          break;
        case 3: // to-do list
          for (let i = 0; i < 3; i++) {
            const y = 0.72 - i * 0.22;
            g.rect(0.2, y - 0.06, 0.1, 0.12);
            g.moveTo(0.38, y); g.lineTo(0.38 + 0.25 + ((seed * (i + 3)) % 0.2), y);
          }
          g.moveTo(0.2, 0.72); g.lineTo(0.25, 0.66); g.lineTo(0.33, 0.8);
          g.stroke();
          break;
        case 4: // arrow up
          g.moveTo(cx, 0.22); g.lineTo(cx, 0.8); g.moveTo(cx - 0.14, 0.62); g.lineTo(cx, 0.8); g.lineTo(cx + 0.14, 0.62); g.stroke();
          break;
        case 5: // coffee cup
          g.rect(cx - 0.14, cy - 0.18, 0.24, 0.26);
          g.moveTo(cx + 0.1, cy - 0.02); g.arc(cx + 0.14, cy - 0.04, 0.06, Math.PI, 0, true);
          g.moveTo(cx - 0.06, cy + 0.14); g.quadraticCurveTo(cx - 0.02, cy + 0.2, cx - 0.06, cy + 0.26);
          g.moveTo(cx + 0.03, cy + 0.14); g.quadraticCurveTo(cx + 0.07, cy + 0.2, cx + 0.03, cy + 0.26);
          g.stroke();
          break;
        case 6: // light bulb idea
          g.arc(cx, cy + 0.06, 0.16, -0.5, Math.PI + 0.5, true);
          g.moveTo(cx - 0.08, cy - 0.1); g.lineTo(cx - 0.07, cy - 0.2); g.lineTo(cx + 0.07, cy - 0.2); g.lineTo(cx + 0.08, cy - 0.1);
          g.moveTo(cx - 0.3, cy + 0.06); g.lineTo(cx - 0.22, cy + 0.06); g.moveTo(cx + 0.22, cy + 0.06); g.lineTo(cx + 0.3, cy + 0.06);
          g.moveTo(cx, cy + 0.3); g.lineTo(cx, cy + 0.38);
          g.stroke();
          break;
        default: // scribbled note
          for (let i = 0; i < 3; i++) {
            const y = 0.68 - i * 0.18;
            g.moveTo(0.18, y);
            for (let x = 0.18; x < 0.78 - i * 0.12; x += 0.08) g.quadraticCurveTo(x + 0.02, y + 0.05, x + 0.04, y), g.quadraticCurveTo(x + 0.06, y - 0.05, x + 0.08, y);
          }
          g.stroke();
      }
    }

    function getSkyGrad() {
      if (skyGrad && skyFor === pal) return skyGrad;
      skyGrad = g.createLinearGradient(0, -ROOF_Y, 0, -3000);
      for (const [y, c] of pal.sky) skyGrad.addColorStop(clamp((y - ROOF_Y) / (3000 - ROOF_Y), 0, 1), c);
      skyFor = pal;
      return skyGrad;
    }

    function drawBackdrop(vTop, vBot, xL, xR) {
      // sky everywhere above the roof (also seen through the window)
      g.fillStyle = getSkyGrad();
      g.fillRect(xL, -Math.max(vTop, ROOF_Y + 10), xR - xL, Math.max(0, Math.max(vTop, ROOF_Y + 10) - ROOF_Y));
      // stars (parallax)
      const starVis = pal.dark ? clamp((camY - 300) / 300, 0, 1) : clamp((camY - 1800) / 600, 0, 1);
      if (starVis > 0 && vTop > ROOF_Y) {
        g.fillStyle = '#ffffff';
        for (const s of stars) {
          const rel = ((((s.y - camY * 0.15) % 700) + 700) % 700) - 350;
          const y = camY + rel / zoom;
          if (y < ROOF_Y + 20 || y < vBot || y > vTop) continue;
          const tw = 0.55 + 0.45 * Math.sin(t * 2 + s.p);
          g.globalAlpha = starVis * tw * clamp((y - ROOF_Y) / 300, 0, 1);
          g.fillRect(s.x - s.r / 2, -y - s.r / 2, s.r, s.r);
        }
        g.globalAlpha = 1;
      }
      // far-away things (parallax)
      if (vTop > ROOF_Y) drawSkyThings(vTop, vBot);
      // clouds
      if (vTop > 560) {
        for (const c of clouds) {
          const y = c.y + camY * 0.45;
          if (y < ROOF_Y + 50 || y > 2100 || y - 40 > vTop || y + 40 < vBot) continue;
          g.globalAlpha = clamp((2100 - y) / 450, 0, 1);
          cloud(c.x, -y, c.s);
          g.globalAlpha = 1;
        }
      }
      if (vBot > ROOF_Y + 40) return;
      // roof slab + rooftop
      if (vTop > CEIL_Y - 40) drawRoof(xL, xR);
      if (vBot > CEIL_Y) return;
      // wall
      const wt = Math.min(vTop, CEIL_Y), wb = Math.max(vBot, FLOOR_Y);
      if (wt > wb) {
        const wg = g.createLinearGradient(0, -CEIL_Y, 0, -FLOOR_Y);
        wg.addColorStop(0, pal.wallTop); wg.addColorStop(1, pal.wallBot);
        g.fillStyle = wg;
        g.fillRect(xL, -wt, xR - xL, wt - wb);
      }
      drawWallStuff();
      drawCeiling(xL, xR);
      if (vBot < 30) drawDeskAndFloor(xL, xR);
    }
    function cloud(x, y, s) {
      g.fillStyle = pal.cloud;
      g.beginPath();
      g.ellipse(x, y, 34 * s, 13 * s, 0, 0, 7);
      g.ellipse(x - 18 * s, y + 2 * s, 18 * s, 10 * s, 0, 0, 7);
      g.ellipse(x + 10 * s, y - 9 * s, 20 * s, 14 * s, 0, 0, 7);
      g.ellipse(x + 26 * s, y + 1 * s, 16 * s, 9 * s, 0, 0, 7);
      g.fill();
    }
    function drawSkyThings(vTop, vBot) {
      // a coffee-cup hot-air balloon
      let y = 800 + camY * 0.2, x = 120 + Math.sin(t * 0.3) * 10;
      if (y < vTop + 80 && y > vBot - 80) {
        g.save(); g.translate(x, -y);
        g.fillStyle = pal.dark ? '#c9a27a' : '#f2c48f';
        g.beginPath(); g.moveTo(-22, -26); g.lineTo(22, -26); g.lineTo(16, 10); g.quadraticCurveTo(0, 16, -16, 10); g.closePath(); g.fill();
        g.strokeStyle = pal.dark ? '#c9a27a' : '#f2c48f'; g.lineWidth = 4; g.beginPath(); g.arc(23, -10, 8, -1.4, 1.4); g.stroke();
        g.fillStyle = '#ff5b3a'; g.fillRect(-21, -18, 41, 6);
        g.strokeStyle = 'rgba(80,60,40,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-12, 12); g.lineTo(-6, 28); g.moveTo(12, 12); g.lineTo(6, 28); g.stroke();
        g.fillStyle = '#8a5a3b'; g.fillRect(-7, 27, 14, 9);
        g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-8, -34); g.quadraticCurveTo(-3, -40, -8, -46); g.moveTo(4, -34); g.quadraticCurveTo(9, -40, 4, -46); g.stroke();
        g.restore();
      }
      // a giant paper airplane
      y = 1050 + camY * 0.3; x = ((t * 26) % 900) - 450;
      if (y < vTop + 60 && y > vBot - 60) {
        g.save(); g.translate(x, -y); g.rotate(-0.06);
        g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(34, 0); g.lineTo(-26, -14); g.lineTo(-14, 2); g.closePath(); g.fill();
        g.fillStyle = '#dbe7f7'; g.beginPath(); g.moveTo(34, 0); g.lineTo(-14, 2); g.lineTo(-22, 12); g.closePath(); g.fill();
        g.restore();
      }
      // ringed planet far away
      y = 2250 + camY * 0.1; x = -110;
      if (y < vTop + 80 && y > vBot - 80) {
        g.save(); g.translate(x, -y);
        g.fillStyle = '#ff9f6b'; g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(-8, -8, 14, 0, 7); g.fill();
        g.strokeStyle = '#ffd84d'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 44, 10, -0.35, 0, 7); g.stroke();
        g.restore();
      }
      // a passing satellite
      y = 2465 + camY * 0.15; x = ((t * 14) % 800) - 400;
      if (y < vTop + 40 && y > vBot - 40) {
        g.save(); g.translate(x, -y); g.rotate(0.5);
        g.fillStyle = '#c3c7ce'; g.fillRect(-5, -5, 10, 10);
        g.fillStyle = '#4b7fdb'; g.fillRect(-22, -3, 14, 6); g.fillRect(8, -3, 14, 6);
        g.fillStyle = (t * 2) % 2 < 1 ? '#ff5b3a' : '#ffd84d'; g.fillRect(-1, -9, 2, 4);
        g.restore();
      }
    }
    function drawRoof(xL, xR) {
      // ceiling slab (side view)
      g.fillStyle = pal.roof;
      g.fillRect(xL, -ROOF_Y, xR - xL, ROOF_Y - CEIL_Y);
      g.fillStyle = pal.roofTop;
      g.fillRect(xL, -ROOF_Y - 4, xR - xL, 8);
      g.fillStyle = 'rgba(0,0,0,.08)';
      for (let x = Math.floor(xL / 40) * 40; x < xR; x += 40) g.fillRect(x, -ROOF_Y + 10, 20, 3);
      // parapets at the far edges
      g.fillStyle = pal.parapet;
      g.fillRect(-640, -ROOF_Y - 22, 40, 22); g.fillRect(600, -ROOF_Y - 22, 40, 22);
      // AC unit
      g.save(); g.translate(-165, -ROOF_Y - 4);
      g.fillStyle = pal.metal; g.fillRect(-26, -32, 52, 32);
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-26, -32, 52, 4);
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5;
      g.beginPath(); g.arc(-6, -15, 10, 0, 7); g.stroke();
      g.save(); g.translate(-6, -15); g.rotate(t * 6);
      g.beginPath(); for (let i = 0; i < 3; i++) { g.rotate(Math.PI * 2 / 3); g.moveTo(0, 0); g.lineTo(8, 2); } g.stroke(); g.restore();
      g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 4; i++) g.fillRect(10, -26 + i * 6, 12, 2);
      g.restore();
      // antenna with blinking light
      g.save(); g.translate(168, -ROOF_Y - 4);
      g.strokeStyle = pal.metal; g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -150); g.moveTo(-14, -90); g.lineTo(14, -90); g.moveTo(-10, -120); g.lineTo(10, -120); g.stroke();
      g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -40); g.lineTo(-16, 0); g.moveTo(0, -40); g.lineTo(16, 0); g.stroke();
      const on = Math.sin(t * 4) > 0;
      g.fillStyle = on ? '#ff3b3b' : '#7a2020';
      g.beginPath(); g.arc(0, -153, 4, 0, 7); g.fill();
      if (on) { g.fillStyle = 'rgba(255,60,60,.25)'; g.beginPath(); g.arc(0, -153, 11, 0, 7); g.fill(); }
      g.restore();
      // a pigeon on the parapet of the AC unit
      g.save(); g.translate(-150, -ROOF_Y - 37);
      g.fillStyle = pal.dark ? '#8890a8' : '#7d8594';
      g.beginPath(); g.ellipse(0, 0, 7, 5, 0, 0, 7); g.fill();
      g.beginPath(); g.arc(6, -5, 3.5, 0, 7); g.fill();
      g.fillStyle = '#ffb347'; g.beginPath(); g.moveTo(9, -5); g.lineTo(12, -4); g.lineTo(9, -3); g.fill();
      g.restore();
    }
    function drawCeiling(xL, xR) {
      // ceiling tiles band (seen slightly from below) + lamps
      g.fillStyle = pal.ceil;
      g.fillRect(xL, -CEIL_Y - 2, xR - xL, 14);
      g.fillStyle = pal.ceilLine;
      for (let x = Math.floor(xL / 60) * 60; x < xR; x += 60) g.fillRect(x, -CEIL_Y, 2, 12);
      g.fillRect(xL, -CEIL_Y + 11, xR - xL, 1.5);
      for (const x of [-150, 0, 150]) {
        const cg = g.createLinearGradient(0, -CEIL_Y + 12, 0, -CEIL_Y + 150);
        cg.addColorStop(0, pal.cone); cg.addColorStop(1, 'rgba(255,240,200,0)');
        g.fillStyle = cg;
        g.beginPath(); g.moveTo(x - 32, -CEIL_Y + 14); g.lineTo(x + 32, -CEIL_Y + 14); g.lineTo(x + 70, -CEIL_Y + 150); g.lineTo(x - 70, -CEIL_Y + 150); g.closePath(); g.fill();
        g.fillStyle = pal.dark ? '#5a6078' : '#d9d7cf'; g.fillRect(x - 36, -CEIL_Y + 10, 72, 5);
        g.fillStyle = pal.lamp; g.fillRect(x - 32, -CEIL_Y + 14, 64, 3);
      }
    }
    function drawWallStuff() {
      // window on the left with a view
      const wx = -196, wy = 70, ww = 78, wh = 230;
      const sg = g.createLinearGradient(0, -(wy + wh), 0, -wy);
      sg.addColorStop(0, pal.glass0); sg.addColorStop(1, pal.glass1);
      g.fillStyle = sg; g.fillRect(wx, -(wy + wh), ww, wh);
      g.save(); g.beginPath(); g.rect(wx, -(wy + wh), ww, wh); g.clip();
      if (!pal.dark) { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(wx + 52, -(wy + 190), 18, 6, 0, 0, 7); g.ellipse(wx + 40, -(wy + 194), 10, 7, 0, 0, 7); g.fill(); }
      let bx = wx - 4;
      for (const b of cityA) {
        g.fillStyle = pal.city; g.fillRect(bx, -(wy + b.h), b.w, b.h);
        g.fillStyle = pal.cityLit;
        for (let i = 0; i < b.lit.length; i++) if (b.lit[i]) g.fillRect(bx + 3 + (i % 2) * (b.w / 2 - 2), -(wy + b.h) + 6 + Math.floor(i / 2) * 9, 3, 4);
        bx += b.w + 2;
      }
      g.restore();
      g.strokeStyle = pal.frame; g.lineWidth = 5; g.strokeRect(wx, -(wy + wh), ww, wh);
      g.lineWidth = 3; g.beginPath(); g.moveTo(wx + ww / 2, -(wy + wh)); g.lineTo(wx + ww / 2, -wy); g.moveTo(wx, -(wy + wh * 0.55)); g.lineTo(wx + ww, -(wy + wh * 0.55)); g.stroke();
      g.fillStyle = pal.frame; g.fillRect(wx - 6, -wy, ww + 12, 6);
      // whiteboard on the right
      const bx0 = 122, by0 = 110;
      g.fillStyle = pal.dark ? '#4a5068' : '#c4c8d0'; g.fillRect(bx0 - 3, -(by0 + 113), 84, 116);
      g.fillStyle = pal.board; g.fillRect(bx0, -(by0 + 110), 78, 110);
      g.strokeStyle = pal.boardInk; g.lineWidth = 2; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(bx0 + 10, -(by0 + 30)); g.lineTo(bx0 + 22, -(by0 + 52)); g.lineTo(bx0 + 34, -(by0 + 40)); g.lineTo(bx0 + 48, -(by0 + 76)); g.lineTo(bx0 + 64, -(by0 + 86));
      g.moveTo(bx0 + 58, -(by0 + 90)); g.lineTo(bx0 + 64, -(by0 + 86)); g.lineTo(bx0 + 60, -(by0 + 80));
      g.stroke();
      g.strokeStyle = '#ff5b3a'; g.beginPath();
      g.moveTo(bx0 + 10, -(by0 + 96)); g.lineTo(bx0 + 40, -(by0 + 96)); g.moveTo(bx0 + 10, -(by0 + 16)); g.lineTo(bx0 + 30, -(by0 + 16)); g.stroke();
      g.fillStyle = '#ffd84d'; g.fillRect(bx0 + 56, -(by0 + 30), 14, 14);
      // clock
      const cx = 160, cy = 330;
      g.fillStyle = pal.clock; g.beginPath(); g.arc(cx, -cy, 18, 0, 7); g.fill();
      g.strokeStyle = pal.clockInk; g.lineWidth = 2.5; g.stroke();
      const now = new Date(), hh = (now.getHours() % 12) + now.getMinutes() / 60, mm = now.getMinutes() + now.getSeconds() / 60;
      g.lineWidth = 2.4; g.beginPath(); g.moveTo(cx, -cy); g.lineTo(cx + Math.sin(hh / 6 * Math.PI) * 9, -cy - Math.cos(hh / 6 * Math.PI) * 9);
      g.moveTo(cx, -cy); g.lineTo(cx + Math.sin(mm / 30 * Math.PI) * 13, -cy - Math.cos(mm / 30 * Math.PI) * 13); g.stroke();
      g.fillStyle = '#ff5b3a'; g.beginPath(); g.arc(cx, -cy, 2, 0, 7); g.fill();
    }
    function drawDeskAndFloor(xL, xR) {
      const fy = PY(0, DESK_Z), fx = PX(0, DESK_Z); // desk front edge (screen y) and x shift
      const feet = fy + 120;
      // skirting + floor
      g.fillStyle = pal.skirt; g.fillRect(xL, -FLOOR_Y - 10, xR - xL, 10);
      g.fillStyle = pal.floor; g.fillRect(xL, -FLOOR_Y, xR - xL, 600);
      g.strokeStyle = pal.floorLine; g.lineWidth = 2;
      g.beginPath();
      for (let x = Math.floor(xL / 70) * 70 - 140; x < xR + 140; x += 70) { g.moveTo(x, -FLOOR_Y); g.lineTo(x - 60, -FLOOR_Y + 600 * 0.5); }
      g.stroke();
      // waste bin behind the desk legs
      g.fillStyle = pal.dark ? '#59607a' : '#9aa3b4';
      const by = feet - 8;
      g.beginPath(); g.moveTo(fx - 150, by); g.lineTo(fx - 146, by - 34); g.lineTo(fx - 112, by - 34); g.lineTo(fx - 108, by); g.closePath(); g.fill();
      g.fillStyle = '#ffffff'; g.globalAlpha = 0.9;
      g.beginPath(); g.arc(fx - 136, by - 36, 5, 0, 7); g.arc(fx - 124, by - 38, 6, 0, 7); g.fill(); g.globalAlpha = 1;
      // modesty panel + legs
      g.fillStyle = pal.dark ? 'rgba(0,0,0,.25)' : 'rgba(80,50,20,.16)';
      g.fillRect(fx - 230, fy + 13, 460, 40);
      g.fillStyle = pal.leg;
      g.fillRect(fx - 236, fy + 10, 9, feet - fy - 10); g.fillRect(fx + 227, fy + 10, 9, feet - fy - 10);
      g.fillRect(fx - 240, feet - 3, 17, 4); g.fillRect(fx + 223, feet - 3, 17, 4);
      // desk top surface (receding) + front edge
      g.fillStyle = pal.deskTop;
      poly([PX(-250, DESK_Z), PY(0, DESK_Z), PX(250, DESK_Z), PY(0, DESK_Z), PX(250, 150), PY(0, 150), PX(-250, 150), PY(0, 150)]);
      g.fill();
      g.fillStyle = pal.deskFront; g.fillRect(PX(-250, DESK_Z), fy, 500, 13);
      g.fillStyle = pal.deskEdge; g.fillRect(PX(-250, DESK_Z), fy, 500, 2);
      // mug
      g.save(); g.translate(PX(-150, -55), PY(0, -55));
      g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(2, 0, 15, 4, 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(-11, -24, 22, 24);
      g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.beginPath(); g.arc(12, -13, 6, -1.4, 1.4); g.stroke();
      g.fillStyle = '#2a7df4'; g.fillRect(-11, -16, 22, 5);
      g.strokeStyle = pal.dark ? 'rgba(255,255,255,.35)' : 'rgba(120,120,120,.45)'; g.lineWidth = 1.6;
      const st = Math.sin(t * 2) * 2;
      g.beginPath(); g.moveTo(-3, -28); g.quadraticCurveTo(-7 + st, -34, -3, -40); g.moveTo(4, -28); g.quadraticCurveTo(0 - st, -34, 4, -40); g.stroke();
      g.restore();
      // plant
      g.save(); g.translate(PX(178, -40), PY(0, -40));
      g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(2, 3, 14, 4, 0, 0, 7); g.fill();
      g.fillStyle = '#5fbf6a';
      for (let i = -2; i <= 2; i++) { g.beginPath(); g.ellipse(i * 5, -24 + Math.abs(i) * 3, 4, 13, i * 0.35, 0, 7); g.fill(); }
      g.fillStyle = '#e0744a'; g.beginPath(); g.moveTo(-11, -12); g.lineTo(11, -12); g.lineTo(8, 4); g.lineTo(-8, 4); g.closePath(); g.fill();
      g.restore();
      // pencil lying on the desk
      g.save(); g.translate(PX(-95, -88), PY(0, -88)); g.rotate(-0.12);
      g.fillStyle = '#ffc928'; g.fillRect(-18, -3, 30, 5); g.fillStyle = '#f4d7b0'; g.beginPath(); g.moveTo(12, -3); g.lineTo(19, -0.5); g.lineTo(12, 2); g.fill();
      g.fillStyle = '#ff8fb8'; g.fillRect(-22, -3, 4, 5);
      g.restore();
    }
    /* ---------- render ---------- */
    function draw() {
      if (!stack) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const a = k * zoom * dpr;
      let sx = 0, sy = 0;
      if (shake > 0) { sx = rnd(-shake, shake) * 0.5; sy = rnd(-shake, shake) * 0.5; }
      const e = canvas.width / 2 + sx * dpr, f = canvas.height / 2 + sy * dpr;
      g.setTransform(a, 0, 0, a, e, f + camY * a);
      const halfW = W / 2 / zoom + 30, halfH = H / 2 / zoom + 30;
      const vTop = camY + halfH, vBot = camY - halfH;
      drawBackdrop(vTop, vBot, -halfW, halfW);

      // tower shadow on the desk
      const b0 = stack[0];
      g.fillStyle = pal.shadow;
      { const x0 = b0.cx - b0.sx / 2 + 8, x1 = b0.cx + b0.sx / 2 + 16, z0 = b0.cz - b0.sz / 2 + 6, z1 = b0.cz + b0.sz / 2 + 14;
        poly([PX(x0, z0), PY(0, z0), PX(x1, z0), PY(0, z0), PX(x1, z1), PY(0, z1), PX(x0, z1), PY(0, z1)]); g.fill(); }

      for (const d of debris) if (d.behind) drawDebris(d);
      for (const b of stack) {
        const yb = b.lv * LH;
        if (yb > vTop + 40 || yb + LH < vBot - 80) continue;
        drawBlock(b);
      }
      // drop guide: faint outline of where the block would land
      if (moving && state === 'play') {
        const tp = top(), m = moving.b;
        const yt = (tp.lv + 1) * LH;
        g.strokeStyle = pal.dark ? 'rgba(255,255,255,.22)' : 'rgba(40,30,60,.18)';
        g.setLineDash([4, 4]); g.lineWidth = 1.2;
        const x0 = m.cx - m.sx / 2, x1 = m.cx + m.sx / 2, z0 = m.cz - m.sz / 2, z1 = m.cz + m.sz / 2;
        poly([PX(x0, z0), PY(yt, z0), PX(x1, z0), PY(yt, z0), PX(x1, z1), PY(yt, z1), PX(x0, z1), PY(yt, z1)]);
        g.stroke(); g.setLineDash([]);
      }
      if (moving && (state === 'play' || state === 'ready' || state === 'pause')) drawBlock(moving.b, 0, 1);
      for (const r of rings) {
        const b = r.b, p = r.t / 0.55, sc = 1 + p * 0.45;
        const yt = (b.lv + 1) * LH, hx = (b.sx / 2) * sc, hz = (b.sz / 2) * sc;
        g.strokeStyle = '#ffffff'; g.globalAlpha = (1 - p) * 0.9; g.lineWidth = 3 * (1 - p) + 1;
        poly([PX(b.cx - hx, b.cz - hz), PY(yt, b.cz - hz), PX(b.cx + hx, b.cz - hz), PY(yt, b.cz - hz), PX(b.cx + hx, b.cz + hz), PY(yt, b.cz + hz), PX(b.cx - hx, b.cz + hz), PY(yt, b.cz + hz)]);
        g.stroke(); g.globalAlpha = 1;
      }
      for (const d of debris) if (!d.behind) drawDebris(d);
      for (const p of parts) {
        const x = PX(p.x, p.z), y = PY(p.y, p.z), al = clamp(p.life / p.max, 0, 1);
        g.globalAlpha = al;
        if (p.kind === 'conf') { g.save(); g.translate(x, y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-3, -1.6, 6, 3.2); g.restore(); }
        else { g.fillStyle = pal.dark ? 'rgba(220,225,240,.5)' : 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x, y, p.r * (1.6 - al * 0.6), 0, 7); g.fill(); }
      }
      g.globalAlpha = 1;
      for (const p of pops) {
        if (p.t < 0 || p.banner) continue;
        const u = p.t / p.life;
        const s = u < 0.15 ? 0.6 + (u / 0.15) * 0.5 : 1.1 - Math.min(0.1, (u - 0.15) * 0.4);
        g.save(); g.translate(p.x, -(p.y + u * 28)); g.scale(s, s);
        g.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1;
        g.font = '700 ' + p.size + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 5; g.strokeStyle = pal.stroke; g.lineJoin = 'round'; g.strokeText(p.text, 0, 0);
        g.fillStyle = p.col; g.fillText(p.text, 0, 0);
        g.restore();
      }
      g.globalAlpha = 1;

      // ---------- screen space ----------
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const u = cssW / W;
      for (const p of pops) if (p.banner && p.t >= 0) banner(p, u);
      if (state === 'play' || state === 'pause' || state === 'dying') hud(u);
      if (state === 'ready') readyPanel(u);
      if (state === 'pause') pausePanel(u);
      if (state === 'over') overPanel(u);
    }
    function drawDebris(d) {
      const b = d.b;
      const cx = PX(b.cx, b.cz), cy = PY(b.lv * LH + LH / 2 + d.dy, b.cz);
      g.save();
      g.translate(cx, cy); g.rotate(d.rot); g.translate(-cx, -PY(b.lv * LH + LH / 2, b.cz));
      drawBlock(b, 0, 1);
      g.restore();
    }
    function txt(s, x, y, size, col, weight = 700, align = 'center', stroke = true) {
      g.font = weight + ' ' + size + 'px ' + FONT; g.textAlign = align; g.textBaseline = 'middle';
      if (stroke) { g.lineWidth = Math.max(3, size / 6); g.strokeStyle = pal.stroke; g.lineJoin = 'round'; g.strokeText(s, x, y); }
      g.fillStyle = col; g.fillText(s, x, y);
    }
    function hud(u) {
      txt(String(score), cssW / 2, 40 * u, Math.round(46 * u), '#ffffff');
      if (streak >= 2) txt('Perfect ×' + streak, cssW / 2, 72 * u, Math.round(15 * u), '#fff3b0', 700);
      const best = Math.max(ctx.best || 0, 0);
      txt('Record ' + P.fmtNum(best), cssW - 14 * u, 22 * u, Math.round(14 * u), '#ffffff', 600, 'right');
      // pause button
      if (state === 'play') {
        const r = 15 * u, x = 24 * u, y = 24 * u;
        g.fillStyle = 'rgba(20,16,40,.32)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        g.fillStyle = '#ffffff'; g.fillRect(x - 5 * u, y - 6 * u, 3.4 * u, 12 * u); g.fillRect(x + 1.6 * u, y - 6 * u, 3.4 * u, 12 * u);
      }
    }
    function banner(p, u) {
      const q = p.t / p.life;
      const al = q < 0.12 ? q / 0.12 : q > 0.8 ? (1 - q) / 0.2 : 1;
      const y = (118 - (q < 0.12 ? (1 - q / 0.12) * 16 : 0)) * u;
      g.globalAlpha = al;
      g.font = '700 ' + Math.round(20 * u) + 'px ' + FONT;
      const w = g.measureText(p.text).width + 34 * u;
      g.fillStyle = 'rgba(255,159,28,.94)';
      rr(cssW / 2 - w / 2, y - 18 * u, w, 36 * u, 18 * u); g.fill();
      txt(p.text, cssW / 2, y + 1, Math.round(20 * u), '#ffffff', 700, 'center', false);
      g.globalAlpha = 1;
    }
    function panel(u, h, yc = 0.5) {
      const w = Math.min(cssW - 36 * u, 320 * u);
      const x = (cssW - w) / 2, y = cssH * yc - h / 2;
      g.fillStyle = 'rgba(0,0,0,.18)'; rr(x, y + 6 * u, w, h, 22 * u); g.fill();
      g.fillStyle = pal.panel; rr(x, y, w, h, 22 * u); g.fill();
      return { x, y, w };
    }
    function readyPanel(u) {
      const h = 196 * u;
      const { y } = panel(u, h, 0.36);
      txt('Stapel', cssW / 2, y + 42 * u, Math.round(40 * u), '#ff9f1c', 700, 'center', false);
      txt('Bouw de hoogste toren van kantoor', cssW / 2, y + 80 * u, Math.round(15 * u), pal.panelInk, 600, 'center', false);
      const pulse = reduced ? 1 : 0.75 + 0.25 * Math.sin(t * 4);
      g.globalAlpha = pulse;
      txt('Tik of druk op spatie om te starten', cssW / 2, y + 118 * u, Math.round(14.5 * u), pal.panelInk, 700, 'center', false);
      g.globalAlpha = 1;
      const ob = ctx.officeBest ? ctx.officeBest() : 0;
      txt('Jouw record: ' + P.fmtNum(ctx.best || 0) + (ob ? '  ·  Kantoor: ' + P.fmtNum(ob) : ''), cssW / 2, y + 160 * u, Math.round(13 * u), pal.muted, 600, 'center', false);
    }
    function pausePanel(u) {
      g.fillStyle = 'rgba(10,10,25,.35)'; g.fillRect(0, 0, cssW, cssH);
      const { y } = panel(u, 120 * u, 0.42);
      txt('Gepauzeerd', cssW / 2, y + 44 * u, Math.round(30 * u), '#ff9f1c', 700, 'center', false);
      txt('Tik of druk op spatie om verder te gaan', cssW / 2, y + 84 * u, Math.round(14 * u), pal.panelInk, 600, 'center', false);
    }
    function heightText() {
      const n = top().lv;
      const m = (n * 0.1).toFixed(1).replace('.', ',');
      const y = (n + 1) * LH;
      const where = y >= 2200 ? 'tot in de ruimte!' : y >= 900 ? 'tot boven de wolken!' : y >= ROOF_Y + 30 ? 'dwars door het dak!' : y >= CEIL_Y ? 'door het plafond!' : n >= 10 ? 'hoger dan de printer!' : '';
      return 'Toren van ' + m + ' m' + (where ? ', ' + where : '');
    }
    function overPanel(u) {
      g.fillStyle = 'rgba(10,10,25,.28)'; g.fillRect(0, 0, cssW, cssH);
      const rec = !!(result && result.record && score > 0);
      const ob = ctx.officeBest ? ctx.officeBest() : 0;
      const showOb = ob > 0 && !(rec && ob <= score);
      const h = (178 + (showOb ? 26 : 0) + 30 + 38 + 18) * u;
      const { y, w } = panel(u, h, 0.5);
      txt('Mis!', cssW / 2, y + 34 * u, Math.round(26 * u), '#ff9f1c', 700, 'center', false);
      txt(String(score), cssW / 2, y + 82 * u, Math.round(54 * u), pal.panelInk, 700, 'center', false);
      txt(placed + (placed === 1 ? ' blok' : ' blokken') + ' · ' + perfects + '× perfect', cssW / 2, y + 120 * u, Math.round(14 * u), pal.muted, 600, 'center', false);
      txt(heightText(), cssW / 2, y + 142 * u, Math.round(13 * u), pal.muted, 600, 'center', false);
      let yy = y + 178 * u;
      if (rec) {
        g.font = '700 ' + Math.round(15 * u) + 'px ' + FONT;
        const bw = g.measureText('Nieuw record!').width + 28 * u;
        g.fillStyle = '#ffc928'; rr(cssW / 2 - bw / 2, yy - 14 * u, bw, 28 * u, 14 * u); g.fill();
        txt('Nieuw record!', cssW / 2, yy + 1, Math.round(15 * u), '#15161b', 700, 'center', false);
      } else {
        const best = result ? result.best : ctx.best || 0;
        txt('Jouw record: ' + P.fmtNum(best || 0), cssW / 2, yy, Math.round(14.5 * u), pal.panelInk, 700, 'center', false);
      }
      if (showOb) { yy += 26 * u; txt('Kantoorrecord: ' + P.fmtNum(ob), cssW / 2, yy, Math.round(13 * u), pal.muted, 600, 'center', false); }
      const ready = performance.now() - overAt > 400;
      g.globalAlpha = ready ? 1 : 0.35;
      g.fillStyle = '#ff9f1c';
      const bw = Math.min(w - 40 * u, 220 * u), by = y + h - 56 * u;
      rr(cssW / 2 - bw / 2, by, bw, 38 * u, 19 * u); g.fill();
      txt('Opnieuw', cssW / 2, by + 19 * u + 1, Math.round(16 * u), '#ffffff', 700, 'center', false);
      g.globalAlpha = 1;
    }

    /* ---------- input ---------- */
    function action() {
      if (state === 'ready') { resetWorld(); state = 'play'; return; }
      if (state === 'play') { drop(); return; }
      if (state === 'pause') { state = 'play'; last = performance.now(); return; }
      if (state === 'over' && performance.now() - overAt > 400) { resetWorld(); zoom = zoomT = 1; state = 'play'; }
    }
    function inGame() { return canvas.isConnected && !(P.isModalOpen && P.isModalOpen()); }
    function onPointer(e) {
      if (!inGame()) return;
      if (e.button != null && e.button > 0) return;
      e.preventDefault();
      try { canvas.focus({ preventScroll: true }); } catch {}
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top, u = cssW / W;
      if (state === 'play' && x < 48 * u && y < 48 * u) { state = 'pause'; return; }
      action();
    }
    function onKey(e) {
      if (!inGame()) return;
      const tg = e.target;
      if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === ' ' || e.key === 'Enter' || e.code === 'Space') {
        if (tg && tg !== canvas && /^(BUTTON|A)$/.test(tg.tagName)) { if (!wrap.contains(tg)) tg.blur(); }
        e.preventDefault();
        if (e.repeat) return;
        action();
      } else if (e.key === 'p' || e.key === 'P') {
        if (state === 'play') state = 'pause';
        else if (state === 'pause') { state = 'play'; last = performance.now(); }
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        if (state === 'play') e.preventDefault();
      }
    }
    function onBlur() { if (state === 'play') state = 'pause'; }
    function onVis() { if (document.hidden && state === 'play') state = 'pause'; }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!canvas.isConnected) return;
      const modal = !!(P.isModalOpen && P.isModalOpen());
      if (modal && state === 'play') state = 'pause';
      if (prevModal && !modal) {
        const a = document.activeElement;
        if (!a || a === document.body || a.id === 'bHow') { try { canvas.focus({ preventScroll: true }); } catch {} }
      }
      prevModal = modal;
      let dt = (now - (last || now)) / 1000;
      last = now;
      if (dt > 0.1) dt = 0.1;
      if (++palCheck % 30 === 1) checkTheme();
      if (state !== 'pause') {
        acc += dt;
        while (acc >= STEP) { update(STEP); acc -= STEP; }
      } else acc = 0;
      draw();
    }

    /* ---------- boot ---------- */
    checkTheme();
    resetWorld();
    resize();
    ro.observe(el);
    window.addEventListener('keydown', onKey);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);
    canvas.addEventListener('pointerdown', onPointer);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    raf = requestAnimationFrame(frame);
    // test hook on the element itself (no globals)
    canvas.__stapel = {
      info: () => {
        const tp = top(), m = moving;
        const c = m ? (m.axis === 'x' ? 'cx' : 'cz') : null;
        return { state, score, placed, perfects, streak, lv: tp.lv, top: { cx: tp.cx, cz: tp.cz, sx: tp.sx, sz: tp.sz }, moving: m ? { axis: m.axis, d: m.b[c] - tp[c], size: m.b[m.axis === 'x' ? 'sx' : 'sz'], speed: m.speed, dir: m.dir } : null, camY, zoom, debris: debris.length, cssW, cssH, dpr };
      },
      setLevel: (n) => { // jump ahead for screenshots: stack n perfect blocks
        for (let i = 0; i < n; i++) { const tp = top(); const b = makeBlock(tp.lv + 1, tp.cx, tp.cz, tp.sx, tp.sz); stack.push(b); placed++; score++; }
        while (nextMilestone < MILESTONES.length && (top().lv + 1) * LH >= MILESTONES[nextMilestone].y) nextMilestone++;
        spawn(false); camY = camT = Math.max(CAM_MIN, (top().lv + 1) * LH + 80);
      },
    };

    return {
      destroy() {
        cancelAnimationFrame(raf);
        ro.disconnect();
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('blur', onBlur);
        document.removeEventListener('visibilitychange', onVis);
        canvas.removeEventListener('pointerdown', onPointer);
      },
    };
  }

  P.register({
    id: ID,
    name: 'Stapel',
    kind: 'arcade',
    tagline: 'Stapel memoblokjes en archiefdozen tot aan de wolken.',
    color: '#ff9f1c',
    icon: ICON,
    howTo:
      '<p>Bouw de hoogste toren van het kantoor. Een blok schuift heen en weer boven je toren: laat het op het juiste moment vallen.</p>' +
      '<ul><li><b>Tik</b>, <b>klik</b> of druk op <b>spatie</b> of <b>Enter</b> om het blok te laten vallen.</li>' +
      '<li>Wat over de rand steekt, wordt eraf gesneden en valt naar beneden. Je toren wordt dus steeds smaller.</li>' +
      '<li>Precies goed (bijna geen overstek)? Dan krijg je een <b>Perfect!</b> en een bonuspunt. Na drie keer perfect op rij groeit je blok weer een stukje.</li>' +
      '<li>Elk blok is 1 punt. Het tempo gaat steeds iets omhoog en de blokken komen afwisselend van opzij en van voren of achteren.</li>' +
      '<li>Mis je de toren helemaal, dan is het afgelopen. Hoe hoog kom jij? Er valt boven het plafond nog van alles te ontdekken.</li>' +
      '<li>Pauzeren: tik op de pauzeknop linksboven of druk op P.</li></ul>',
    mount,
  });
})();
