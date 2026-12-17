/* Pauze — Zweef: glide a paper airplane through gaps between filing-cabinet towers. */
(() => {
  const P = window.Pauze;
  const ID = 'zweef';

  /* ---------- tuning (world units; world height is always 360) ---------- */
  const H = 360, FLOOR = H - 38, TW = 58;
  const GRAV = 1250, FLAP = -372, VMAX = 540;
  const STEP = 1 / 120;
  const gapSize = (s) => Math.max(98, 132 - s * 1.05);
  const spacing = (s) => Math.max(172, 214 - s * 1.3);
  const speedAt = (s) => Math.min(178, 134 + s * 1.15);
  const MAX_UP = 88, MAX_DOWN = 118;
  const PS = 1.2; // plane drawing scale (hitbox uses a slightly smaller, forgiving scale)

  const ICON = '<svg viewBox="0 0 64 64"><path d="M8 24c10-2 16 6 24 4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1 6" opacity=".8"/>' +
    '<path d="M18 36 58 18 30 50z" fill="#fff"/><path d="M18 36 58 18 34 38z" fill="#e2f1ff"/><path d="M34 38 58 18 30 50z" fill="#cfe6fb"/>' +
    '<path d="M18 36 58 18 30 50 34 38z" fill="none" stroke="#1d4f7a" stroke-width="1.8" stroke-linejoin="round" opacity=".55"/>' +
    '<circle cx="40" cy="31" r="1.9" fill="#1d4f7a"/><path d="M37 35.5q3 2 6-.8" fill="none" stroke="#1d4f7a" stroke-width="1.5" stroke-linecap="round"/>' +
    '<rect x="6" y="44" width="10" height="16" rx="1.5" fill="#fff" opacity=".85"/><rect x="48" y="46" width="10" height="14" rx="1.5" fill="#fff" opacity=".85"/></svg>';

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const FONT = 'Fredoka, Inter, system-ui, sans-serif';

  function palette(dark) {
    return dark ? {
      dark: true,
      sky0: '#0d1633', sky1: '#2b2f62', sky2: '#5a4a7a',
      city: '#1a2246', cityLit: 'rgba(255,210,120,.55)',
      cloud: 'rgba(170,180,230,.16)', star: 'rgba(255,255,255,.8)',
      frame: '#2a3149', frameHi: '#39425e', wall: '#1d2335', wallLine: '#262d44',
      desk: '#2c3550', deskTop: '#3a4566', screen: '#6fb6ff', lamp: '#4a5578', glow: 'rgba(255,214,130,.20)',
      floor: '#252c40', floorLine: '#2f3750',
      cab: '#56627e', cabFront: '#65728f', cabEdge: '#3e4862', handle: '#c7cfe0', label: '#e9e3cf',
      ink: '#eef0f6', hudStroke: 'rgba(10,12,30,.85)', panel: '#1b1f2c', panelInk: '#eef0f6', muted: '#9ca2b2',
    } : {
      dark: false,
      sky0: '#79c4ff', sky1: '#bfe5ff', sky2: '#f0f9ff',
      city: '#a9cbe6', cityLit: 'rgba(255,255,255,.55)',
      cloud: 'rgba(255,255,255,.92)', star: 'rgba(255,255,255,0)',
      frame: '#f2f5f9', frameHi: '#ffffff', wall: '#e2e8f0', wallLine: '#d3dbe6',
      desk: '#a8b6c9', deskTop: '#c3cfde', screen: '#3a6fb0', lamp: '#8796ad', glow: 'rgba(255,214,130,0)',
      floor: '#64748d', floorLine: '#71819b',
      cab: '#7f8ca3', cabFront: '#97a4ba', cabEdge: '#66728a', handle: '#e8edf5', label: '#fffdf2',
      ink: '#ffffff', hudStroke: 'rgba(20,30,60,.55)', panel: '#ffffff', panelInk: '#15161b', muted: '#5b5e69',
    };
  }
  const BINDERS = ['#ff5b3a', '#ffc928', '#2fb5a3', '#3a7bff', '#b25bff', '#ff8a3d'];
  const CONFETTI = ['#ff5b3a', '#ffc928', '#3ab0ff', '#2fd197', '#b25bff', '#ffffff'];

  function mount(el, ctx) {
    const canvas = document.createElement('canvas');
    canvas.className = 'zw-canvas';
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Zweef: tik, klik of druk op spatie om omhoog te zweven.');
    canvas.style.cssText = 'display:block;width:100%;touch-action:none;outline:none;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none';
    el.appendChild(canvas);
    const g = canvas.getContext('2d');

    let cssW = 0, cssH = 0, dpr = 1, W = 640, scale = 1;
    let pal = palette(false), palCheck = 0;
    const reduced = P.reducedMotion();

    /* ---------- state ---------- */
    let state = 'ready'; // ready | play | pause | dying | over
    let t = 0, dist = 0, score = 0, best = ctx.best || 0, officeBest = 0;
    let towers = [], clips = [], parts = [], floats = [], trail = [];
    let plane, nextGapY = 0, overAt = 0, overInfo = null, shake = 0, flash = 0, deadAt = 0, finished = false;
    let raf = 0, last = 0, acc = 0, prevModal = false;
    try { officeBest = ctx.officeBest() || 0; } catch { officeBest = 0; }

    const clouds = Array.from({ length: 6 }, (_, i) => ({ x: i * 130 + rnd(0, 80), y: rnd(20, 150), s: rnd(0.6, 1.25), v: rnd(4, 10) }));
    const stars = Array.from({ length: 40 }, () => ({ x: rnd(0, 1000), y: rnd(0, 200), r: rnd(0.5, 1.4), p: rnd(0, 6) }));
    const skyline = []; for (let x = 0; x < 1200;) { const w = rnd(26, 60); skyline.push({ x, w, h: rnd(40, 130), lit: Math.random() }); x += w + rnd(2, 10); }
    // pencil jitter for the plane outline
    const jit = Array.from({ length: 12 }, () => rnd(-0.45, 0.45));

    function planeX() { return Math.round(W * (W < 400 ? 0.3 : 0.27)); }
    function resetWorld() {
      t = 0; dist = 0; score = 0; towers = []; clips = []; parts = []; floats = []; trail = [];
      plane = { x: planeX(), y: H * 0.42, vy: 0, a: 0, spin: 0, sq: 0 };
      nextGapY = H * 0.45;
      overInfo = null; finished = false; shake = 0; flash = 0;
      spawnTower(plane.x + 330);
    }

    function spawnTower(x) {
      const s = score + towers.length * 0; // difficulty follows the live score
      const gap = gapSize(s);
      const moving = score >= 15 && Math.random() < Math.min(0.55, 0.25 + (score - 15) * 0.012);
      const amp = moving ? rnd(14, 26) : 0;
      const lo = 34 + gap / 2 + amp, hi = FLOOR - 34 - gap / 2 - amp;
      const prev = nextGapY;
      let y = rnd(lo, hi);
      y = clamp(y, prev - MAX_UP, prev + MAX_DOWN);
      y = clamp(y, lo, hi);
      nextGapY = y;
      const seed = Math.random() * 1e6 | 0;
      const tw = { x, base: y, y, gap, amp, w: rnd(1.6, 2.4), ph: rnd(0, 6.28), passed: false, seed, top: buildStack(seed, true), bot: buildStack(seed + 7, false) };
      towers.push(tw);
      if (Math.random() < 0.32) clips.push({ tw, dx: TW / 2, dy: rnd(-gap * 0.18, gap * 0.18), got: false, r: rnd(0, 6.28) });
    }
    // a tower is a list of segments from the gap outward: cabinet drawers and binder rows
    function buildStack(seed, top) {
      let r = seed;
      const rr = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      const segs = [];
      let y = 0;
      // the end piece near the gap
      segs.push({ kind: top ? 'drawerOpen' : (rr() < 0.5 ? 'papers' : 'plant'), h: top ? 30 : 22 });
      y += segs[0].h;
      while (y < H) {
        const k = rr();
        if (k < 0.62) { segs.push({ kind: 'drawer', h: 34 }); y += 34; }
        else { const cols = []; for (let i = 0; i < 6; i++) cols.push(BINDERS[(rr() * BINDERS.length) | 0]); segs.push({ kind: 'binders', h: 30, cols }); y += 30; }
      }
      return segs;
    }

    /* ---------- sizing ---------- */
    function resize() {
      const w = Math.max(200, el.clientWidth || 640);
      const aspect = w < 560 ? 3 / 4 : 16 / 9;
      cssW = w; cssH = Math.round(w / aspect);
      dpr = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
      canvas.style.height = cssH + 'px';
      scale = cssH / H;
      const nW = Math.round(cssW / scale);
      if (plane && nW !== W) { W = nW; plane.x = planeX(); }
      W = nW;
      draw();
    }
    const ro = new ResizeObserver(() => resize());

    function checkTheme() {
      let dark = false;
      try {
        const m = getComputedStyle(el).backgroundColor.match(/\d+(\.\d+)?/g);
        if (m) dark = (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) < 110;
      } catch {}
      if (dark !== pal.dark) pal = palette(dark);
    }

    /* ---------- input ---------- */
    function flap() {
      plane.vy = FLAP;
      plane.sq = 1;
      for (let i = 0; i < 4; i++) parts.push({ x: plane.x - 20, y: plane.y + rnd(-3, 5), vx: rnd(-90, -40), vy: rnd(-30, 30), life: 0.35, max: 0.35, kind: 'puff', c: 0 });
    }
    function action() {
      if (state === 'ready') { state = 'play'; flap(); return; }
      if (state === 'play') { flap(); return; }
      if (state === 'pause') { state = 'play'; last = performance.now(); flap(); return; }
      if (state === 'over' && performance.now() - overAt > 400) { resetWorld(); state = 'ready'; }
    }
    function inGame() { return canvas.isConnected && !(P.isModalOpen && P.isModalOpen()); }
    function onKey(e) {
      if (!inGame() || e.ctrlKey || e.metaKey || e.altKey) return;
      const a = document.activeElement;
      const typing = a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable);
      if (typing) return;
      const onControl = a && a !== canvas && /^(BUTTON|A|SUMMARY)$/.test(a.tagName);
      const k = e.key;
      if (k === ' ' || k === 'Spacebar' || k === 'ArrowUp' || k === 'w' || k === 'W' || (k === 'Enter' && !onControl)) {
        if (onControl && k === ' ') return; // let the focused button work
        e.preventDefault();
        if (e.repeat && state !== 'play') return;
        action();
      } else if ((k === 'p' || k === 'P' || k === 'Escape') && state === 'play') {
        state = 'pause';
      }
    }
    function onPointer(e) {
      if (!inGame()) return;
      if (e.button) return;
      e.preventDefault();
      try { canvas.focus({ preventScroll: true }); } catch {}
      action();
    }
    function onBlur() { if (state === 'play') state = 'pause'; }
    function onVis() { if (document.hidden) onBlur(); }

    /* ---------- simulation ---------- */
    function hitRect(cx, cy, r, x0, y0, x1, y1) {
      const nx = clamp(cx, x0, x1), ny = clamp(cy, y0, y1);
      const dx = cx - nx, dy = cy - ny;
      return dx * dx + dy * dy < r * r;
    }
    function planeCircles() {
      const c = Math.cos(plane.a), s = Math.sin(plane.a);
      return [[12, 0, 6.5], [-5, 1, 9.5]].map(([x, y, r]) => [plane.x + x * c - y * s, plane.y + x * s + y * c, r]);
    }
    function die() {
      if (state !== 'play') return;
      state = 'dying'; deadAt = t;
      if (!reduced) { shake = 9; flash = 1; }
      plane.vy = Math.min(plane.vy, -120);
      plane.spin = 7;
      for (let i = 0; i < 18; i++) parts.push({ x: plane.x, y: plane.y, vx: rnd(-160, 160), vy: rnd(-220, 60), life: rnd(0.5, 0.9), max: 0.9, kind: 'scrap', c: i % 2 ? '#ffffff' : '#dfe8f3', r: rnd(0, 6), vr: rnd(-10, 10) });
    }
    function gameOver() {
      state = 'over'; overAt = performance.now();
      if (!finished) {
        finished = true;
        let res = null;
        try { res = ctx.finish({ score }); } catch (e) { console.error(e); }
        const prevBest = best;
        best = Math.max(best, score, (res && res.best) || 0);
        overInfo = { score, best, record: res ? !!res.record && score > 0 : score > prevBest && score > 0 };
        try { officeBest = Math.max(ctx.officeBest() || 0, officeBest); } catch {}
      }
    }
    function confetti(x, y, n) {
      if (reduced) n = Math.min(n, 8);
      for (let i = 0; i < n; i++) parts.push({ x, y, vx: rnd(-140, 140), vy: rnd(-260, -60), life: rnd(1, 1.8), max: 1.8, kind: 'conf', c: CONFETTI[i % CONFETTI.length], r: rnd(0, 6), vr: rnd(-12, 12), w: rnd(3, 6), h: rnd(2, 3.5) });
    }

    function update(dt) {
      t += dt;
      for (const c of clouds) { c.x -= c.v * dt; }
      if (state === 'ready') {
        plane.y = H * 0.42 + Math.sin(t * 3) * 9;
        plane.a = Math.cos(t * 3) * -0.12;
      } else if (state === 'play' || state === 'dying') {
        const sp = state === 'play' ? speedAt(score) : 0;
        dist += sp * dt;
        plane.vy = Math.min(VMAX, plane.vy + GRAV * dt);
        plane.y += plane.vy * dt;
        if (state === 'play') {
          const target = clamp(plane.vy / 560, -0.45, 1.05);
          plane.a = lerp(plane.a, target, Math.min(1, dt * 12));
          if (plane.y < 8) { plane.y = 8; plane.vy = Math.max(plane.vy, 0); }
          for (const tw of towers) {
            tw.x -= sp * dt;
            if (tw.amp) tw.y = tw.base + Math.sin(t * tw.w + tw.ph) * tw.amp;
          }
          while (towers.length && towers[0].x < -TW - 20) towers.shift();
          const lastT = towers[towers.length - 1];
          if (!lastT || lastT.x < W + 40) spawnTower((lastT ? lastT.x : W) + spacing(score));
          // pass + collide
          const cs = planeCircles();
          for (const tw of towers) {
            if (!tw.passed && tw.x + TW < plane.x - 4) {
              tw.passed = true; score++;
              if (score % 10 === 0) { confetti(plane.x + 10, plane.y, 46); floats.push({ x: plane.x, y: plane.y - 28, txt: score + '!', life: 1.1, big: true }); }
            }
            if (tw.x > plane.x + 30 || tw.x + TW < plane.x - 30) continue;
            const top = tw.y - tw.gap / 2, bot = tw.y + tw.gap / 2;
            for (const [cx, cy, r] of cs) {
              if (hitRect(cx, cy, r, tw.x, -50, tw.x + TW, top) || hitRect(cx, cy, r, tw.x, bot, tw.x + TW, FLOOR)) { die(); break; }
            }
            if (state !== 'play') break;
          }
          for (const c of clips) {
            if (c.got) continue;
            const cx = c.tw.x + c.dx, cy = c.tw.y + c.dy;
            const dx = cx - plane.x, dy = cy - plane.y;
            if (dx * dx + dy * dy < 20 * 20) {
              c.got = true; score++;
              floats.push({ x: cx, y: cy - 6, txt: '+1', life: 0.9 });
              for (let i = 0; i < 8; i++) parts.push({ x: cx, y: cy, vx: rnd(-80, 80), vy: rnd(-80, 80), life: 0.4, max: 0.4, kind: 'spark', c: '#ffc928' });
            }
          }
          clips = clips.filter((c) => c.tw.x > -TW - 20 && !(c.got && c.tw.x < -TW));
          if (plane.y > FLOOR - 7) { plane.y = FLOOR - 7; die(); }
          trail.push({ x: plane.x - 20, y: plane.y + 1 });
          if (trail.length > 26) trail.shift();
          for (const p of trail) p.x -= sp * dt;
        } else {
          plane.a += plane.spin * dt;
          plane.spin *= 0.985;
          if (plane.y > FLOOR - 7) { plane.y = FLOOR - 7; plane.vy = 0; plane.spin = 0; plane.a = lerp(plane.a, 0.35, 0.2); }
          if (t - deadAt > 0.75) gameOver();
        }
      } else if (state === 'over') {
        // keep the confetti and particles alive
      }
      for (const p of parts) {
        p.life -= dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.kind === 'conf' || p.kind === 'scrap') { p.vy += 420 * dt; p.vx *= 0.99; p.r += p.vr * dt; }
        else { p.vx *= 0.9; p.vy *= 0.9; }
      }
      parts = parts.filter((p) => p.life > 0 && p.y < H + 20);
      for (const f of floats) { f.life -= dt; f.y -= 26 * dt; }
      floats = floats.filter((f) => f.life > 0);
      if (plane) plane.sq = Math.max(0, plane.sq - dt * 6);
      shake = Math.max(0, shake - dt * 30);
      flash = Math.max(0, flash - dt * 4);
    }

    /* ---------- drawing ---------- */
    function rr(x, y, w, h, r) {
      g.beginPath();
      g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
      g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
      g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
    }
    function cloud(x, y, s) {
      g.beginPath();
      g.arc(x, y, 16 * s, Math.PI * 0.5, Math.PI * 1.5);
      g.arc(x + 18 * s, y - 14 * s, 18 * s, Math.PI, Math.PI * 1.85);
      g.arc(x + 42 * s, y - 8 * s, 15 * s, Math.PI * 1.2, Math.PI * 1.95);
      g.arc(x + 54 * s, y + 2 * s, 14 * s, Math.PI * 1.5, Math.PI * 0.5);
      g.closePath();
      g.fill();
    }
    function drawBackdrop() {
      const sky = g.createLinearGradient(0, 0, 0, FLOOR);
      sky.addColorStop(0, pal.sky0); sky.addColorStop(0.55, pal.sky1); sky.addColorStop(1, pal.sky2);
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      if (pal.dark) {
        for (const s of stars) {
          const x = ((s.x - dist * 0.03) % W + W) % W;
          g.globalAlpha = 0.45 + 0.4 * Math.sin(t * 1.5 + s.p);
          g.fillStyle = pal.star; g.fillRect(x, s.y, s.r, s.r);
        }
        g.globalAlpha = 1;
      }
      // skyline far away
      const sw = 1200, off = (dist * 0.08) % sw;
      g.fillStyle = pal.city;
      for (let rep = 0; rep < 2 + W / sw; rep++) {
        for (const b of skyline) {
          const x = b.x - off + rep * sw;
          if (x > W || x + b.w < 0) continue;
          g.fillRect(x, FLOOR - 70 - b.h, b.w, b.h + 70);
        }
      }
      g.fillStyle = pal.cityLit;
      for (let rep = 0; rep < 2 + W / sw; rep++) {
        for (const b of skyline) {
          const x = b.x - off + rep * sw;
          if (x > W || x + b.w < 0 || b.lit < 0.45) continue;
          for (let wy = FLOOR - 64 - b.h; wy < FLOOR - 90; wy += 12) for (let wx = x + 5; wx < x + b.w - 6; wx += 9) if (((wx * 7 + wy * 3 + b.lit * 100) | 0) % 3) g.fillRect(wx, wy, 3, 5);
        }
      }
      // clouds
      g.fillStyle = pal.cloud;
      for (const c of clouds) {
        const span = W + 160;
        const x = (((c.x - dist * 0.18) % span) + span) % span - 80;
        cloud(x, c.y, c.s);
      }
      // window frame (mullions + transom) with slow parallax
      const mw = 168, moff = (dist * 0.32) % mw;
      g.fillStyle = pal.frame;
      for (let x = -moff - 10; x < W + mw; x += mw) {
        g.fillRect(x, 0, 12, FLOOR);
        g.fillStyle = pal.frameHi; g.fillRect(x + 2, 0, 3, FLOOR); g.fillStyle = pal.frame;
      }
      g.fillRect(0, 0, W, 10);
      g.fillRect(0, 104, W, 7);
      // window reflections
      g.fillStyle = pal.dark ? 'rgba(255,255,255,.03)' : 'rgba(255,255,255,.22)';
      for (let x = -moff - 10; x < W + mw; x += mw) {
        g.beginPath(); g.moveTo(x + 40, 111); g.lineTo(x + 70, 111); g.lineTo(x + 30, 230); g.lineTo(x + 0 + 12, 230); g.closePath(); g.fill();
      }
      // interior wall under the window sill
      const sill = FLOOR - 58;
      g.fillStyle = pal.wall; g.fillRect(0, sill, W, FLOOR - sill);
      g.fillStyle = pal.frameHi; g.fillRect(0, sill - 4, W, 5);
      g.fillStyle = pal.wallLine; g.fillRect(0, sill + 1, W, 2);
      // desks + lamps + monitors (parallax)
      const dw = 230, doff = (dist * 0.55) % (dw * 3);
      for (let i = -1; i < W / dw + 3; i++) {
        const x = i * dw - doff;
        const kind = ((i + Math.floor(dist * 0.55 / (dw * 3)) * 3) % 3 + 3) % 3;
        drawDesk(x, kind);
      }
      // floor
      g.fillStyle = pal.floor; g.fillRect(0, FLOOR, W, H - FLOOR);
      g.fillStyle = pal.floorLine;
      const fo = dist % 40;
      for (let x = -fo; x < W + 40; x += 40) { g.fillRect(x, FLOOR, 2, H - FLOOR); }
      g.fillRect(0, FLOOR, W, 3);
      g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, FLOOR + 3, W, 4);
    }
    function drawDesk(x, kind) {
      const top = FLOOR - 28;
      if (pal.dark && kind !== 1) {
        const gr = g.createRadialGradient(x + 52, top - 40, 2, x + 52, top - 10, 70);
        gr.addColorStop(0, 'rgba(255,214,130,.30)'); gr.addColorStop(1, 'rgba(255,214,130,0)');
        g.fillStyle = gr; g.fillRect(x - 20, top - 90, 150, 120);
      }
      g.fillStyle = pal.desk;
      g.fillRect(x + 6, top + 4, 5, 24); g.fillRect(x + 118, top + 4, 5, 24);
      g.fillStyle = pal.deskTop; rr(x, top, 130, 6, 2); g.fill();
      if (kind === 0 || kind === 2) {
        // monitor
        g.fillStyle = pal.desk; rr(x + 70, top - 34, 46, 30, 3); g.fill();
        g.fillStyle = pal.screen; g.globalAlpha = pal.dark ? 0.55 : 0.35; rr(x + 73, top - 31, 40, 23, 2); g.fill(); g.globalAlpha = 1;
        g.fillStyle = pal.desk; g.fillRect(x + 90, top - 5, 6, 5);
        // lamp
        g.strokeStyle = pal.lamp; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x + 30, top); g.lineTo(x + 36, top - 30); g.lineTo(x + 52, top - 42); g.stroke();
        g.fillStyle = pal.lamp; g.beginPath(); g.moveTo(x + 46, top - 48); g.lineTo(x + 62, top - 40); g.lineTo(x + 54, top - 33); g.closePath(); g.fill();
        if (pal.dark) { g.fillStyle = 'rgba(255,220,150,.9)'; g.beginPath(); g.arc(x + 57, top - 36, 2.4, 0, 7); g.fill(); }
      } else {
        // plant + mug
        g.fillStyle = pal.desk; rr(x + 20, top - 14, 16, 14, 2); g.fill();
        g.fillStyle = pal.dark ? '#2f5a4e' : '#7fb89a';
        for (let k = -2; k <= 2; k++) { g.beginPath(); g.ellipse(x + 28 + k * 5, top - 24 + Math.abs(k) * 3, 4, 10, k * 0.35, 0, 7); g.fill(); }
        g.fillStyle = pal.desk; rr(x + 90, top - 12, 11, 12, 2); g.fill();
        g.strokeStyle = pal.desk; g.lineWidth = 2; g.beginPath(); g.arc(x + 102, top - 6, 3.5, -1.4, 1.4); g.stroke();
      }
    }

    function drawTower(tw) {
      const top = tw.y - tw.gap / 2, bot = tw.y + tw.gap / 2;
      // hanging stack (drawn from gap upward)
      let y = top;
      for (const s of tw.top) { drawSeg(tw.x, y - s.h, s, true); y -= s.h; if (y < -10) break; }
      y = bot;
      for (const s of tw.bot) { if (y > FLOOR) break; drawSeg(tw.x, y, s, false); y += s.h; }
      // soft shadow on the side
      g.fillStyle = 'rgba(0,0,0,.10)';
      g.fillRect(tw.x + TW - 5, -5, 5, top + 5);
      g.fillRect(tw.x + TW - 5, bot, 5, FLOOR - bot);
    }
    function drawSeg(x, y, s, hanging) {
      const h = s.h;
      if (s.kind === 'drawer' || s.kind === 'drawerOpen') {
        g.fillStyle = pal.cabEdge; g.fillRect(x, y, TW, h);
        g.fillStyle = pal.cab; g.fillRect(x + 1.5, y + 1.5, TW - 3, h - 3);
        g.fillStyle = pal.cabFront; rr(x + 4, y + 4, TW - 8, h - 8, 2); g.fill();
        // label + handle
        g.fillStyle = pal.label; g.fillRect(x + TW / 2 - 9, y + 8, 18, 6);
        g.fillStyle = pal.cabEdge; g.fillRect(x + TW / 2 - 6, y + 10, 12, 1);
        g.fillStyle = pal.handle; rr(x + TW / 2 - 8, y + h - 14, 16, 4, 2); g.fill();
        if (s.kind === 'drawerOpen') {
          // a drawer sticking out with papers peeking
          const dy = hanging ? y + h - 9 : y;
          g.fillStyle = '#fffdf5'; g.fillRect(x + 8, dy - 4, 14, 6); g.fillRect(x + 26, dy - 6, 12, 8);
          g.fillStyle = pal.cabEdge; g.fillRect(x - 3, dy, TW + 6, 9);
          g.fillStyle = pal.cabFront; g.fillRect(x - 1.5, dy + 1.5, TW + 3, 6);
          g.fillStyle = pal.handle; g.fillRect(x + TW / 2 - 7, dy + 3, 14, 2.5);
        }
      } else if (s.kind === 'binders') {
        g.fillStyle = pal.cabEdge; g.fillRect(x, y, TW, h);
        const bw = (TW - 4) / 6;
        for (let i = 0; i < 6; i++) {
          g.fillStyle = s.cols[i]; g.fillRect(x + 2 + i * bw, y + 2, bw - 1, h - 4);
          g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x + 2 + i * bw + 1.5, y + 8, bw - 4, 5);
          g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.arc(x + 2 + i * bw + bw / 2 - 0.5, y + h - 8, 1.6, 0, 7); g.fill();
        }
        g.fillStyle = pal.cab; g.fillRect(x, y, TW, 2); g.fillRect(x, y + h - 2, TW, 2);
      } else if (s.kind === 'papers') {
        g.fillStyle = pal.cabEdge; g.fillRect(x, y + 10, TW, h - 10);
        g.fillStyle = pal.cab; g.fillRect(x + 1.5, y + 11.5, TW - 3, h - 13);
        for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#f4f1e6' : '#ffffff'; g.fillRect(x + 6 + (i % 2) * 2, y + 1 + i * 2.6, TW - 14, 2.6); }
        g.fillStyle = '#ffc928'; g.fillRect(x + TW - 20, y + 1, 9, 9);
      } else if (s.kind === 'plant') {
        g.fillStyle = pal.cabEdge; g.fillRect(x, y + 10, TW, h - 10);
        g.fillStyle = pal.cab; g.fillRect(x + 1.5, y + 11.5, TW - 3, h - 13);
        g.fillStyle = '#d9824a'; rr(x + TW / 2 - 7, y + 3, 14, 8, 2); g.fill();
        g.fillStyle = '#3fae7a';
        for (let k = -1; k <= 1; k++) { g.beginPath(); g.ellipse(x + TW / 2 + k * 5, y + 1 - Math.abs(k) * -1, 3, 6, k * 0.5, 0, 7); g.fill(); }
      }
    }
    function drawClip(c) {
      if (c.got) return;
      const x = c.tw.x + c.dx, y = c.tw.y + c.dy + Math.sin(t * 4 + c.r) * 2.5;
      g.save();
      g.translate(x, y); g.rotate(0.5 + Math.sin(t * 2 + c.r) * 0.15);
      const pulse = 1 + Math.sin(t * 5 + c.r) * 0.08;
      g.fillStyle = pal.dark ? 'rgba(255,214,90,.22)' : 'rgba(255,201,40,.30)'; g.beginPath(); g.arc(0, 0, 15 * pulse, 0, 7); g.fill();
      g.fillStyle = pal.dark ? 'rgba(255,226,130,.30)' : 'rgba(255,236,160,.55)'; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill();
      g.scale(1.3, 1.3);
      g.strokeStyle = pal.dark ? '#eef3fb' : '#3f4a5e'; g.lineWidth = 1.9; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(-3, 7); g.lineTo(-3, -6); g.arc(0, -6, 3, Math.PI, 0); g.lineTo(3, 9); g.arc(-0.5, 9, 3.5, 0, Math.PI); g.lineTo(-4, -3);
      g.stroke();
      g.restore();
    }
    function drawPlane() {
      const p = plane;
      // pencil trail
      if (trail.length > 2 && state === 'play') {
        g.strokeStyle = pal.dark ? 'rgba(255,255,255,.35)' : 'rgba(40,60,90,.28)';
        g.lineWidth = 1.4; g.setLineDash([2, 5]);
        g.beginPath(); g.moveTo(trail[0].x, trail[0].y);
        for (const q of trail) g.lineTo(q.x, q.y);
        g.stroke(); g.setLineDash([]);
      }
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.a);
      const sq = reduced ? 0 : p.sq * p.sq;
      g.scale(PS * (1 + 0.14 * sq), PS * (1 - 0.16 * sq));
      // soft shadow
      g.fillStyle = 'rgba(0,0,0,.12)';
      g.beginPath(); g.moveTo(21, 2); g.lineTo(-16, -5); g.lineTo(-11, 16); g.closePath(); g.fill();
      // far wing peeking above
      g.fillStyle = '#cddbea';
      g.beginPath(); g.moveTo(20, -1); g.lineTo(-14, -15); g.lineTo(-11, -7); g.closePath(); g.fill();
      // near wing
      g.fillStyle = '#ffffff';
      g.beginPath(); g.moveTo(20, -1); g.lineTo(-18, -9); g.lineTo(-10, 1); g.closePath(); g.fill();
      // keel (the side with the face)
      g.fillStyle = '#eef4fb';
      g.beginPath(); g.moveTo(20, -1); g.lineTo(-10, 1); g.lineTo(-13, 14); g.closePath(); g.fill();
      g.fillStyle = 'rgba(120,150,190,.16)';
      g.beginPath(); g.moveTo(20, -1); g.lineTo(-13, 14); g.lineTo(-6, 6); g.closePath(); g.fill();
      // pencil outline: two slightly offset passes
      const ink = '#2f3644';
      g.lineJoin = 'round'; g.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        const j = (k) => jit[(k + pass * 5) % jit.length];
        g.strokeStyle = ink; g.globalAlpha = pass ? 0.35 : 0.85; g.lineWidth = pass ? 0.7 : 1.15;
        g.beginPath();
        g.moveTo(20 + j(0), -1 + j(1)); g.lineTo(-14 + j(2), -15 + j(3)); g.lineTo(-11 + j(4), -7 + j(5));
        g.moveTo(20 + j(6), -1 + j(7)); g.lineTo(-18 + j(8), -9 + j(9)); g.lineTo(-10 + j(10), 1 + j(11)); g.lineTo(-13 + j(1), 14 + j(2)); g.lineTo(20 + j(3), -1 + j(4));
        g.moveTo(19 + j(5), -0.6); g.lineTo(-10 + j(6), 1 + j(7));
        g.stroke();
      }
      g.globalAlpha = 1;
      // face on the keel
      const dead = state === 'dying' || state === 'over';
      g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 1;
      if (dead) {
        g.beginPath(); g.moveTo(2.6, 1.8); g.lineTo(5.4, 4.6); g.moveTo(5.4, 1.8); g.lineTo(2.6, 4.6); g.stroke();
        g.beginPath(); g.ellipse(0.5, 7.2, 1.3, 1.6, 0, 0, 7); g.stroke();
      } else {
        const blink = (t % 3.2) < 0.12;
        if (blink) { g.beginPath(); g.moveTo(2.6, 3.3); g.lineTo(5.4, 3.3); g.stroke(); }
        else {
          g.beginPath(); g.ellipse(4, 3.2, 1.25, 1.65, 0, 0, 7); g.fill();
          g.fillStyle = '#ffffff'; g.beginPath(); g.arc(4.45, 2.6, 0.45, 0, 7); g.fill(); g.fillStyle = ink;
        }
        const happy = p.vy < 80 || state === 'ready';
        g.beginPath();
        if (happy) g.arc(1.2, 5, 2.2, 0.35, Math.PI - 0.45);
        else { g.moveTo(-0.6, 7.2); g.quadraticCurveTo(1.2, 6.2, 3, 7.2); }
        g.stroke();
        g.fillStyle = 'rgba(255,120,120,.6)'; g.beginPath(); g.ellipse(-2.6, 5.4, 1.6, 1, 0, 0, 7); g.fill();
      }
      g.restore();
    }
    function drawParts() {
      for (const p of parts) {
        const a = clamp(p.life / p.max, 0, 1);
        if (p.kind === 'puff') {
          g.fillStyle = pal.dark ? `rgba(220,230,255,${a * 0.5})` : `rgba(255,255,255,${a * 0.9})`;
          g.beginPath(); g.arc(p.x, p.y, 2 + (1 - a) * 4, 0, 7); g.fill();
        } else if (p.kind === 'spark') {
          g.fillStyle = p.c; g.globalAlpha = a; g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); g.globalAlpha = 1;
        } else {
          g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.min(1, a * 1.5);
          g.fillStyle = p.c;
          if (p.kind === 'conf') { g.scale(1, Math.cos(p.r * 1.7)); g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
          else { g.beginPath(); g.moveTo(-4, -3); g.lineTo(4, -2); g.lineTo(2, 3); g.closePath(); g.fill(); }
          g.restore();
        }
      }
      g.globalAlpha = 1;
    }
    function text(str, x, y, size, opts = {}) {
      g.font = (opts.weight || 700) + ' ' + size + 'px ' + FONT;
      g.textAlign = opts.align || 'center';
      g.textBaseline = opts.base || 'middle';
      if (opts.stroke) { g.lineJoin = 'round'; g.lineWidth = opts.lw || size / 6; g.strokeStyle = opts.stroke; g.strokeText(str, x, y); }
      g.fillStyle = opts.fill || pal.ink;
      g.fillText(str, x, y);
    }
    function ribbon(x, y, tier) {
      const cols = [['#d58a4c', '#a5612c', '#f4c193'], ['#c9d1de', '#8d98aa', '#f3f6fa'], ['#ffc928', '#d39a00', '#fff0b3']][tier];
      const label = ['10+', '25+', '50+'][tier];
      g.save(); g.translate(x, y);
      // tails
      g.fillStyle = tier === 2 ? '#ff5b3a' : tier === 1 ? '#3a7bff' : '#2fb5a3';
      g.beginPath(); g.moveTo(-10, 6); g.lineTo(-18, 34); g.lineTo(-11, 30); g.lineTo(-6, 36); g.lineTo(-1, 10); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(10, 6); g.lineTo(18, 34); g.lineTo(11, 30); g.lineTo(6, 36); g.lineTo(1, 10); g.closePath(); g.fill();
      // rosette
      g.fillStyle = cols[1];
      g.beginPath();
      for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, r = i % 2 ? 19 : 22; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.closePath(); g.fill();
      g.fillStyle = cols[0]; g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill();
      g.strokeStyle = cols[2]; g.lineWidth = 1.5; g.setLineDash([2, 2.5]); g.beginPath(); g.arc(0, 0, 13, 0, 7); g.stroke(); g.setLineDash([]);
      text(label, 0, 1, 11, { fill: '#2b2112' });
      g.restore();
    }
    function drawHud() {
      if (state === 'play' || state === 'dying' || state === 'pause') {
        text(String(score), W / 2, 34, 38, { stroke: pal.hudStroke, lw: 6 });
      }
      const bx = W - 10;
      if (state !== 'over') text('Record ' + best, bx, 18, 13, { align: 'right', stroke: pal.hudStroke, lw: 3.5, weight: 600 });
      for (const f of floats) {
        g.globalAlpha = clamp(f.life * 2, 0, 1);
        text(f.txt, f.x, f.y, f.big ? 26 : 16, { fill: f.big ? '#ffc928' : '#ffffff', stroke: pal.hudStroke, lw: 4 });
        g.globalAlpha = 1;
      }
    }
    function panel(cx, cy, w, h) {
      g.save();
      g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 24; g.shadowOffsetY = 8;
      g.fillStyle = pal.panel; rr(cx - w / 2, cy - h / 2, w, h, 16); g.fill();
      g.restore();
    }
    function drawOverlay() {
      const narrow = W < 400;
      if (state === 'ready') {
        const cy = narrow ? H * 0.7 : H * 0.68;
        text('Zweef', W / 2, narrow ? 64 : 70, narrow ? 44 : 52, { stroke: pal.hudStroke, lw: 8 });
        const msg = 'Tik of druk op spatie om te starten';
        const fs = narrow ? 13.5 : 17;
        g.font = '600 ' + fs + 'px ' + FONT;
        const tw = g.measureText(msg).width + 30;
        g.globalAlpha = 0.85 + Math.sin(t * 4) * 0.15;
        g.fillStyle = 'rgba(20,30,60,.55)'; rr(W / 2 - tw / 2, cy - 17, tw, 34, 17); g.fill();
        text(msg, W / 2, cy + 1, fs, { weight: 600, fill: '#ffffff' });
        g.globalAlpha = 1;
        const sub = [];
        if (best) sub.push('Jouw record ' + best);
        if (officeBest) sub.push('Kantoorrecord ' + officeBest);
        if (sub.length) text(sub.join('  ·  '), W / 2, cy + 34, narrow ? 12 : 13.5, { weight: 600, stroke: pal.hudStroke, lw: 3.5 });
      } else if (state === 'pause') {
        g.fillStyle = 'rgba(10,15,35,.35)'; g.fillRect(0, 0, W, H);
        text('Pauze', W / 2, H / 2 - 16, 40, { stroke: pal.hudStroke, lw: 7 });
        text('Tik of druk op spatie om verder te gaan', W / 2, H / 2 + 22, narrow ? 12.5 : 15, { weight: 600, stroke: pal.hudStroke, lw: 3.5 });
      } else if (state === 'over' && overInfo) {
        const since = (performance.now() - overAt) / 1000;
        const k = reduced ? 1 : clamp(since / 0.28, 0, 1);
        const ease = 1 - Math.pow(1 - k, 3);
        const tier = overInfo.score >= 50 ? 2 : overInfo.score >= 25 ? 1 : overInfo.score >= 10 ? 0 : -1;
        const pw = Math.min(W - 24, 300), ph = 214;
        const cy = H / 2 + (1 - ease) * 40;
        g.globalAlpha = ease;
        g.fillStyle = 'rgba(10,15,35,.25)'; g.fillRect(0, 0, W, H);
        panel(W / 2, cy, pw, ph);
        const top = cy - ph / 2;
        text('Botsing!', W / 2, top + 30, 26, { fill: pal.panelInk });
        // score + best
        const colL = tier >= 0 ? W / 2 - pw / 2 + pw * 0.3 : W / 2 - pw * 0.2, colR = tier >= 0 ? W / 2 + pw * 0.27 : W / 2 + pw * 0.2;
        text('Score', colL, top + 64, 12.5, { fill: pal.muted, weight: 600 });
        text(String(overInfo.score), colL, top + 92, 34, { fill: pal.panelInk });
        text('Record', colR, top + 64, 12.5, { fill: pal.muted, weight: 600 });
        text(String(overInfo.best), colR, top + 92, 34, { fill: pal.panelInk });
        if (tier >= 0) ribbon(W / 2 + 2, top + 78, tier);
        if (overInfo.record) {
          const pulse = 1 + Math.sin(since * 6) * 0.04;
          g.save(); g.translate(W / 2, top + 128); g.scale(pulse, pulse);
          g.fillStyle = '#ffc928'; rr(-62, -12, 124, 24, 12); g.fill();
          text('Nieuw record!', 0, 1, 14, { fill: '#2b2112' });
          g.restore();
        } else if (tier < 0) {
          text('Haal 10 voor je eerste lint', W / 2, top + 128, 12.5, { fill: pal.muted, weight: 600 });
        } else {
          text(['Brons lint', 'Zilver lint', 'Goud lint'][tier], W / 2, top + 128, 13, { fill: pal.muted, weight: 600 });
        }
        // button
        const ready = performance.now() - overAt > 400;
        g.globalAlpha = ease * (ready ? 1 : 0.5);
        g.fillStyle = '#3ab0ff'; rr(W / 2 - 74, top + 152, 148, 42, 12); g.fill();
        text('Opnieuw', W / 2, top + 174, 17, { fill: '#ffffff' });
        g.globalAlpha = 1;
      }
    }

    function draw() {
      if (!cssW || !plane) return;
      g.setTransform(1, 0, 0, 1, 0, 0);
      const sx = shake ? rnd(-shake, shake) : 0, sy = shake ? rnd(-shake, shake) : 0;
      g.setTransform(dpr * scale, 0, 0, dpr * scale, sx * dpr * scale, sy * dpr * scale);
      drawBackdrop();
      for (const tw of towers) if (tw.x < W + 10 && tw.x > -TW - 10) drawTower(tw);
      for (const c of clips) drawClip(c);
      drawPlane();
      drawParts();
      drawHud();
      drawOverlay();
      if (flash > 0) { g.fillStyle = `rgba(255,255,255,${flash * 0.6})`; g.fillRect(-20, -20, W + 40, H + 40); }
    }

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
    resize();
    resetWorld();
    ro.observe(el);
    draw();
    window.addEventListener('keydown', onKey);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);
    canvas.addEventListener('pointerdown', onPointer);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    raf = requestAnimationFrame(frame);
    // test hook on the element itself (no globals)
    canvas.__zweef = {
      info: () => ({ state, score, t, plane: { x: plane.x, y: plane.y, vy: plane.vy, a: plane.a }, towers: towers.map((w) => ({ x: w.x, y: w.y, gap: w.gap, amp: w.amp, base: w.base, w: w.w, ph: w.ph })), speed: speedAt(score), clips: clips.filter((c) => !c.got).map((c) => c.tw.x + c.dx), W, best, dpr, cssW, cssH }),
      setScore: (v) => { score = v; },
      kill: () => die(),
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
    name: 'Zweef',
    kind: 'arcade',
    color: '#3ab0ff',
    tagline: 'Vouw, gooi en zweef langs de archiefkasten.',
    icon: ICON,
    howTo:
      '<p>Je papieren vliegtuigje zweeft door het kantoor. Vlieg door de openingen tussen de torens van archiefkasten en ordners.</p><ul>' +
      '<li>Elke opening die je haalt is <b>1 punt</b>. Een paperclip pakken geeft <b>+1</b> extra.</li>' +
      '<li>Raak geen kast en niet de vloer.</li>' +
      '<li>Het tempo gaat langzaam omhoog, en vanaf 15 punten gaan sommige openingen op en neer.</li>' +
      '<li>Linten bij 10, 25 en 50 punten.</li></ul>' +
      '<p><b>Bediening:</b> tik of klik op het spel, of druk op <b>spatie</b>, <b>pijltje omhoog</b> of <b>W</b> om omhoog te zweven. <b>P</b> pauzeert.</p>',
    mount,
  });
})();
