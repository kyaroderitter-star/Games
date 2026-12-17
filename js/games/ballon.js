/* Pauze — Ballon: zweef met de verjaardagsballon omhoog door het kantoorgebouw. */
(() => {
  const P = window.Pauze;
  const ID = 'ballon';

  /* ---------- world (units; the view is always 300 x 400, portrait 3:4) ---------- */
  const W = 300, H = 400, WALL = 12, T = 16;           // T = slab thickness
  const BY = 268;                                       // balloon's screen y
  const BR = 12.5;                                      // balloon hit radius
  const UNIT_PER_M = 40;
  const STEP = 1 / 120;
  const ACC = 950, VMAX = 235, DRAG = 2.4;
  const speedAt = (t) => Math.min(150, 60 + t * 0.62);  // rise speed (units/s) after t seconds
  const diffAt = (alt) => Math.min(1, alt / 14000);
  const FONT = 'Fredoka, Inter, system-ui, sans-serif';

  const ICON = '<svg viewBox="0 0 64 64">' +
    '<path d="M32 44c-1 4 3 6 1 10s-4 5-2 8" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>' +
    '<ellipse cx="32" cy="24" rx="15" ry="17.5" fill="#fff"/>' +
    '<path d="M29 41h6l-3 4z" fill="#fff"/>' +
    '<ellipse cx="26" cy="16" rx="3.6" ry="5.5" fill="#ffd9d9" transform="rotate(-20 26 16)"/>' +
    '<circle cx="27" cy="25" r="2" fill="#ef4444"/><circle cx="37" cy="25" r="2" fill="#ef4444"/>' +
    '<path d="M28 30.5q4 3.4 8 0" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round"/>' +
    '<rect x="6" y="50" width="12" height="3" rx="1.5" fill="#fff" opacity=".7"/><rect x="46" y="50" width="12" height="3" rx="1.5" fill="#fff" opacity=".7"/>' +
    '<rect x="9" y="8" width="4" height="4" rx="1" fill="#fff" opacity=".8" transform="rotate(20 11 10)"/><rect x="50" y="12" width="4" height="4" rx="1" fill="#fff" opacity=".8" transform="rotate(-25 52 14)"/></svg>';

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const CONF = ['#ef4444', '#ffc928', '#3ab0ff', '#2fd197', '#b25bff', '#ff8a3d', '#ffffff'];

  function palette(dark) {
    return dark ? {
      dark: true,
      walls: ['#262c3d', '#212d36', '#2b2534', '#23302b'], wallLine: 'rgba(255,255,255,.04)',
      sky0: '#0b1230', sky1: '#28305e', city: '#151b3a', lit: 'rgba(255,214,120,.75)', frame: '#3b4358',
      slab: '#454d61', slabTop: '#566079', ceil: '#30374a', lamp: '#ffe7a3', lampGlow: 'rgba(255,220,140,.10)',
      deco: '#353c50', decoHi: '#4a5268', board: '#dfe5ef', ink: '#eef0f6', hud: 'rgba(8,10,25,.85)',
      panel: '#1b1f2c', panelInk: '#eef0f6', muted: '#9ca2b2', plant: '#3f8a63', metal: '#8a93a8',
    } : {
      dark: false,
      walls: ['#f6f0e4', '#e6eff5', '#f5e9ee', '#e9f3e6'], wallLine: 'rgba(0,0,0,.035)',
      sky0: '#7cc6ff', sky1: '#d8f0ff', city: '#a9c7df', lit: 'rgba(255,255,255,.6)', frame: '#c9d2de',
      slab: '#8a93a3', slabTop: '#6a778f', ceil: '#dde2e9', lamp: '#fffbe8', lampGlow: 'rgba(255,240,180,0)',
      deco: '#d5dbe4', decoHi: '#eef1f5', board: '#ffffff', ink: '#ffffff', hud: 'rgba(20,30,60,.6)',
      panel: '#ffffff', panelInk: '#15161b', muted: '#5b5e69', plant: '#3e9b67', metal: '#7d8799',
    };
  }

  function mount(el, ctx) {
    const canvas = document.createElement('canvas');
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Ballon: stuur de ballon met de pijltjestoetsen, A en D, of door links of rechts te tikken of te slepen.');
    canvas.style.cssText = 'display:block;margin:0 auto;touch-action:none;outline:none;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none';
    el.appendChild(canvas);
    const g = canvas.getContext('2d');
    const reduced = P.reducedMotion();

    let cssW = 0, cssH = 0, dpr = 1, scale = 1;
    let pal = palette(false), palCheck = 0;

    /* ---------- state ---------- */
    let state = 'ready'; // ready | play | pause | dying | over
    let t = 0, playT = 0, alt = 0, bonus = 0, best = ctx.best || 0, officeBest = 0;
    let floors = [], hazards = [], items = [], parts = [], floats = [], vents = [];
    let ball, shieldT = 0, ghostT = 0, shake = 0, flash = 0, deadAt = 0, overAt = 0, overInfo = null, finished = false;
    let raf = 0, last = 0, acc = 0, prevModal = false;
    const keys = { l: false, r: false };
    let ptr = null, god = false; // god: test hook only (no collisions) // {id, x0, mode:'hold'|'drag', side, tx}
    try { officeBest = ctx.officeBest() || 0; } catch { officeBest = 0; }

    const score = () => Math.floor(Math.max(0, alt) / UNIT_PER_M) + bonus;
    const sy = (wy) => BY - (wy - alt); // world y (up) -> screen y (down)

    /* ---------- world generation ---------- */
    function resetWorld() {
      t = 0; playT = 0; alt = 0; bonus = 0; shieldT = 0; ghostT = 0; shake = 0; flash = 0;
      floors = []; hazards = []; items = []; parts = []; floats = []; vents = [];
      overInfo = null; finished = false;
      ball = { x: W / 2, vx: 0, tilt: 0, wob: 0, popped: false, str: [] };
      floors.push({ n: 0, wy: -70, gx: null, gw: 0, deco: makeDeco(0) });
      ensureWorld();
    }
    function makeDeco(n) {
      const list = [];
      const kinds = ['board', 'clock', 'poster', 'window', 'shelf', 'cooler', 'window', 'corkboard'];
      const count = n === 0 ? 2 : 2 + (Math.random() < 0.5 ? 1 : 0); // lobby: desk + one more (max 4 slots)
      const slots = [40, 110, 185, 255];
      const used = new Set();
      for (let i = 0; i < count; i++) {
        let s, guard = 0; do { s = (Math.random() * slots.length) | 0; } while (used.has(s) && ++guard < 50);
        if (used.has(s)) break;
        used.add(s);
        const desk = n === 0 && i === 0;
        list.push({ k: desk ? 'desk' : kinds[(Math.random() * kinds.length) | 0], x: desk ? 72 : slots[s] + rnd(-8, 8), c: CONF[(Math.random() * 5) | 0], h: Math.random() });
        if (desk) used.add(0).add(1);
      }
      return list;
    }
    function addFloor() {
      const prev = floors[floors.length - 1];
      const n = prev.n + 1;
      const d = diffAt(prev.wy);
      const gw = Math.round(lerp(122, 66, d) + rnd(-6, 6));
      const sp = n === 1 ? 210 : lerp(212, 172, d) + rnd(-10, 10);
      const wy = prev.wy + (n === 1 ? 280 : sp);
      const lo = WALL + gw / 2 + 6, hi = W - WALL - gw / 2 - 6;
      let gx;
      if (n === 1) gx = W / 2 + rnd(-30, 30);
      else {
        // reachable: the rise time between floors limits sideways travel
        const time = sp / speedAt(playT + 6);
        const reach = Math.max(70, VMAX * time * 0.55);
        const pgx = prev.gx;
        gx = clamp(pgx + rnd(-1, 1) * reach, lo, hi);
        if (Math.abs(gx - pgx) < 30 && Math.random() < 0.6) gx = clamp(pgx + (gx < W / 2 ? 1 : -1) * rnd(50, reach), lo, hi);
      }
      const f = { n, wy, gx, gw, deco: makeDeco(n) };
      floors.push(f);
      if (prev.n >= 1) populate(prev, f, d);
      else if (n === 1) items.push({ k: 'conf', x: lerp(W / 2, gx, 0.5), wy: 120, got: false, ph: rnd(0, 6) });
    }
    function ensureWorld() {
      while (floors[floors.length - 1].wy < alt + H + 260) addFloor();
      const cut = alt - 320;
      while (floors.length > 2 && floors[1].wy + T < cut) floors.shift();
      hazards = hazards.filter((h) => h.top > cut);
      items = items.filter((it) => it.wy > cut);
      vents = vents.filter((v) => v.wy > cut);
    }
    /* Place hazards between floor a (below) and floor b (above) without blocking the
       straight corridor from gap a to gap b; moving pins may cross it only when alone. */
    function populate(a, b, d) {
      const y0 = a.wy + T, y1 = b.wy;
      const C = BR + 15;
      const px = (y) => lerp(a.gx, b.gx, clamp((y - y0) / (y1 - y0), 0, 1));
      const clear = (x0, x1, ya, yb) => {
        for (let y = ya; y <= yb; y += 6) { const p = px(y); if (!(x1 < p - C || x0 > p + C)) return false; }
        return true;
      };
      const placed = [];
      const free = (x0, x1, ya, yb) => placed.every((r) => x1 < r[0] - 6 || x0 > r[1] + 6 || yb < r[2] - 6 || ya > r[3] + 6);
      const solidA = (x0, x1) => x1 < a.gx - a.gw / 2 - 2 || x0 > a.gx + a.gw / 2 + 2;
      const solidB = (x0, x1) => x1 < b.gx - b.gw / 2 - 2 || x0 > b.gx + b.gw / 2 + 2;
      const n = a.n;
      const pool = ['cactus', 'shredder'];
      if (n >= 2) pool.push('fan');
      if (n >= 3) pool.push('cable', 'cactus');
      if (n >= 4) pool.push('pin');
      if (n >= 5) pool.push('cat', 'fan');
      if (n >= 8) pool.push('pin', 'cable');
      const want = clamp(1 + Math.floor(d * 2.6 + Math.random() * 1.3), 1, 3);
      let crossingPin = false;
      for (let k = 0, tries = 0; k < want && tries < 40; tries++) {
        const type = pool[(Math.random() * pool.length) | 0];
        let h = null;
        if (type === 'cactus' || type === 'shredder') {
          const hw = type === 'cactus' ? 12 : 18, hh = type === 'cactus' ? 38 : 26;
          const x = rnd(WALL + hw + 2, W - WALL - hw - 2);
          if (!solidA(x - hw, x + hw) || !clear(x - hw, x + hw, y0, y0 + hh) || !free(x - hw, x + hw, y0, y0 + hh)) continue;
          h = { type, x, wy: y0, hw, hh, ph: rnd(0, 6), top: y0 + hh };
          placed.push([x - hw, x + hw, y0, y0 + hh]);
        } else if (type === 'fan') {
          const x = rnd(WALL + 32, W - WALL - 32);
          const yb = y1 - 30, yt = y1;
          if (!solidB(x - 4, x + 4) || !clear(x - 31, x + 31, yb, yt) || !free(x - 31, x + 31, yb, yt)) continue;
          h = { type, x, wy: y1, spin: rnd(6, 9) + d * 6, ph: rnd(0, 6), top: y1 };
          placed.push([x - 31, x + 31, yb, yt]);
        } else if (type === 'cable') {
          const L = rnd(42, 46 + 40 * d), x = rnd(WALL + 26, W - WALL - 26);
          const amp = 0.32, reachX = Math.sin(amp) * L + 6;
          if (!solidB(x - 3, x + 3) || !clear(x - reachX, x + reachX, y1 - L - 6, y1) || !free(x - reachX, x + reachX, y1 - L - 6, y1)) continue;
          h = { type, x, wy: y1, L, amp, w: rnd(1.4, 2.2), ph: rnd(0, 6), top: y1, col: ['#2f3542', '#ef6c1a', '#2b6cb0', '#3b3b3b'][(Math.random() * 4) | 0] };
          placed.push([x - reachX, x + reachX, y1 - L - 6, y1]);
        } else if (type === 'pin') {
          const y = rnd(y0 + 50, y1 - 50);
          const amp = rnd(40, 70 + 30 * d), w = rnd(1.1, 1.6 + d);
          const cross = d > 0.25 && !crossingPin && want === 1 && Math.random() < 0.7;
          let cx;
          if (cross) {
            cx = clamp(px(y) + rnd(-20, 20), WALL + amp + 10, W - WALL - amp - 10);
            if (!free(cx - amp - 9, cx + amp + 9, y - 30, y + 30)) continue;
            crossingPin = true;
          } else {
            cx = rnd(WALL + amp + 10, W - WALL - amp - 10);
            if (!clear(cx - amp - 9, cx + amp + 9, y - 9, y + 9) || !free(cx - amp - 9, cx + amp + 9, y - 30, y + 30)) continue;
          }
          h = { type, cx, x: cx, wy: y, amp, w, ph: rnd(0, 6), top: y + 10, dir: 1 };
          placed.push([cx - amp - 9, cx + amp + 9, y - 30, y + 30]);
        } else if (type === 'cat') {
          const side = Math.random() < 0.5 ? -1 : 1; // -1: cat left of the gap
          const edge = a.gx + side * a.gw / 2;
          const x = edge + side * 20;
          if (x < WALL + 16 || x > W - WALL - 16) continue;
          if (!free(Math.min(x, edge) - 16, Math.max(x, edge) + 16, y0, y0 + 34)) continue;
          const reach = Math.max(6, Math.min(26, a.gw / 2 - BR - 8));
          h = { type, x, edge, side, wy: y0, reach, per: rnd(2.0, 2.8) - d * 0.4, ph: rnd(0, 3), top: y0 + 34 };
          placed.push([Math.min(x, edge) - 16, Math.max(x, edge) + 16, y0, y0 + 34]);
        }
        if (h) { hazards.push(h); k++; }
      }
      // air-conditioning wind
      if (n >= 6 && Math.random() < 0.25 + d * 0.3) {
        const side = Math.random() < 0.5 ? -1 : 1;
        vents.push({ side, wy: rnd(y0 + 50, y1 - 45), force: rnd(260, 360 + 120 * d), ph: rnd(0, 6) });
      }
      // collectibles on the corridor
      if (Math.random() < 0.55) {
        const y = rnd(y0 + 35, y1 - 35), x = clamp(px(y) + rnd(-26, 26), WALL + 14, W - WALL - 14);
        const k = n >= 3 && Math.random() < 0.13 ? 'can' : 'conf';
        if (free(x - 12, x + 12, y - 12, y + 12)) items.push({ k, x, wy: y, got: false, ph: rnd(0, 6) });
      }
    }

    /* ---------- sizing ---------- */
    function resize() {
      const w = Math.max(200, el.clientWidth || 400);
      const maxH = Math.max(320, (window.innerHeight || 800) * 0.78);
      cssH = Math.round(Math.min(w * 4 / 3, maxH));
      cssW = Math.round(cssH * 3 / 4);
      dpr = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
      canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
      scale = cssW / W;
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
    function action() {
      if (state === 'ready') { state = 'play'; return; }
      if (state === 'pause') { state = 'play'; last = performance.now(); return; }
      if (state === 'over' && performance.now() - overAt > 450) { resetWorld(); state = 'ready'; }
    }
    function inGame() { return canvas.isConnected && !(P.isModalOpen && P.isModalOpen()); }
    function typingTarget() {
      const a = document.activeElement;
      return a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable);
    }
    function onKey(e) {
      if (!inGame() || e.ctrlKey || e.metaKey || e.altKey || typingTarget()) return;
      const a = document.activeElement;
      const onControl = a && a !== canvas && /^(BUTTON|A|SUMMARY)$/.test(a.tagName);
      const k = e.key;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); keys.l = true; if (state === 'ready' || state === 'pause') action(); }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); keys.r = true; if (state === 'ready' || state === 'pause') action(); }
      else if (k === ' ' || k === 'Spacebar' || (k === 'Enter' && !onControl)) {
        if (onControl && k === ' ') return;
        e.preventDefault();
        if (!e.repeat) action();
      } else if ((k === 'p' || k === 'P' || k === 'Escape') && state === 'play') state = 'pause';
      else if (k === 'ArrowUp' || k === 'ArrowDown') { if (state === 'play') e.preventDefault(); }
    }
    function onKeyUp(e) {
      const k = e.key;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.l = false;
      if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.r = false;
    }
    function localX(e) { const r = canvas.getBoundingClientRect(); return (e.clientX - r.left) / (r.width || 1) * W; }
    function onDown(e) {
      if (!inGame() || (e.button != null && e.button > 0)) return;
      e.preventDefault();
      try { canvas.focus({ preventScroll: true }); } catch {}
      if (state !== 'play') { action(); if (state !== 'play') return; }
      const x = localX(e);
      ptr = { id: e.pointerId, x0: x, mode: 'hold', side: x < W / 2 ? -1 : 1, tx: x };
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    }
    function onMove(e) {
      if (!ptr || e.pointerId !== ptr.id) return;
      const x = localX(e);
      if (ptr.mode === 'hold' && Math.abs(x - ptr.x0) > 9) ptr.mode = 'drag';
      ptr.tx = x;
    }
    function onUp(e) { if (ptr && e.pointerId === ptr.id) ptr = null; }
    function onBlur() { keys.l = keys.r = false; ptr = null; if (state === 'play') state = 'pause'; }
    function onVis() { if (document.hidden) onBlur(); }

    /* ---------- collisions (world space, y up) ---------- */
    function circRect(cx, cy, r, x0, y0, x1, y1) {
      const nx = clamp(cx, x0, x1), ny = clamp(cy, y0, y1);
      const dx = cx - nx, dy = cy - ny;
      return dx * dx + dy * dy < r * r;
    }
    function circSeg(cx, cy, r, ax, ay, bx, by) {
      const vx = bx - ax, vy = by - ay;
      const k = clamp(((cx - ax) * vx + (cy - ay) * vy) / (vx * vx + vy * vy || 1), 0, 1);
      const dx = cx - (ax + vx * k), dy = cy - (ay + vy * k);
      return dx * dx + dy * dy < r * r;
    }
    function catPaw(h) {
      const c = ((t + h.ph) % h.per) / h.per; // 0..1
      // 0-.62 rest, .62-.8 crouch (warning), .8-.93 swipe out, .93-1 back
      let k = 0, warn = false;
      if (c > 0.62 && c < 0.8) warn = true;
      else if (c >= 0.8 && c < 0.88) k = (c - 0.8) / 0.08;
      else if (c >= 0.88 && c < 0.94) k = 1;
      else if (c >= 0.94) k = 1 - (c - 0.94) / 0.06;
      return { k, warn, x: h.edge - h.side * h.reach * k, y: h.wy + 17 };
    }
    function cableEnd(h) {
      const a = Math.sin(t * h.w + h.ph) * h.amp;
      return { x: h.x + Math.sin(a) * h.L, y: h.wy - Math.cos(a) * h.L, a };
    }
    function hits() {
      const bx = ball.x, by = alt + 1;
      for (const f of floors) {
        if (f.wy - BR > by || f.wy + T + BR < by) continue;
        if (f.gx == null) continue;
        const gl = f.gx - f.gw / 2, gr = f.gx + f.gw / 2;
        if (circRect(bx, by, BR, -50, f.wy, gl, f.wy + T) || circRect(bx, by, BR, gr, f.wy, W + 50, f.wy + T)) return 'slab';
      }
      for (const h of hazards) {
        if (h.top + 60 < by - 40 || h.wy - 80 > by + 40) continue;
        switch (h.type) {
          case 'cactus': if (circRect(bx, by, BR - 1.5, h.x - 9, h.wy, h.x + 9, h.wy + 36)) return h; break;
          case 'shredder': if (circRect(bx, by, BR - 1, h.x - h.hw + 1, h.wy, h.x + h.hw - 1, h.wy + h.hh)) return h; break;
          case 'fan':
            if (circRect(bx, by, BR - 1, h.x - 28, h.wy - 26, h.x + 28, h.wy - 19)) return h;
            if (circRect(bx, by, BR - 1, h.x - 2, h.wy - 22, h.x + 2, h.wy)) return h;
            break;
          case 'cable': { const e = cableEnd(h); if (circSeg(bx, by, BR - 1, h.x, h.wy, e.x, e.y) || circRect(bx, by, BR - 1, e.x - 5, e.y - 9, e.x + 5, e.y + 1)) return h; break; }
          case 'pin': { const dx = bx - h.x, dy = by - h.wy; if (dx * dx + dy * dy < (BR + 6) * (BR + 6)) return h; break; }
          case 'cat': {
            const dx = bx - h.x, dy = by - (h.wy + 13);
            if (dx * dx + dy * dy < (BR + 11) * (BR + 11)) return h;
            const p = catPaw(h);
            if (p.k > 0.15) { const ex = bx - p.x, ey = by - p.y; if (ex * ex + ey * ey < (BR + 6) * (BR + 6)) return h; }
            break;
          }
        }
      }
      return null;
    }

    /* ---------- game flow ---------- */
    function pop() {
      if (state !== 'play') return;
      state = 'dying'; deadAt = t;
      ball.popped = true;
      if (!reduced) { shake = 8; flash = 1; }
      const n = reduced ? 10 : 36;
      for (let i = 0; i < n; i++) {
        const a = rnd(0, Math.PI * 2), s = rnd(60, 230);
        parts.push({ k: 'conf', x: ball.x, wy: alt + 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s + 60, life: rnd(1.2, 2), max: 2, c: CONF[i % CONF.length], r: rnd(0, 6), vr: rnd(-12, 12), w: rnd(3, 6), h: rnd(2, 3.4) });
      }
      for (let i = 0; i < (reduced ? 4 : 9); i++) {
        const a = rnd(0, Math.PI * 2), s = rnd(90, 200);
        parts.push({ k: 'shard', x: ball.x, wy: alt + 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.7, 1.1), max: 1.1, r: rnd(0, 6), vr: rnd(-14, 14), w: rnd(5, 9) });
      }
      floats.push({ txt: 'PLOF!', x: ball.x, wy: alt + 26, life: 1, big: true });
    }
    function gameOver() {
      state = 'over'; overAt = performance.now();
      keys.l = keys.r = false; ptr = null;
      if (!finished) {
        finished = true;
        const s = score();
        let res = null;
        try { res = ctx.finish({ score: s }); } catch (e) { console.error(e); }
        const prevBest = best;
        best = Math.max(best, s, (res && res.best) || 0);
        overInfo = { score: s, m: Math.floor(alt / UNIT_PER_M), bonus, floor: floorNo(), best, record: res ? !!res.record && s > 0 : s > prevBest && s > 0 };
        try { officeBest = Math.max(ctx.officeBest() || 0, officeBest); } catch {}
      }
    }
    function floorNo() { let n = 0; for (const f of floors) if (f.wy + T < alt) n = Math.max(n, f.n); return n; }
    function burst(x, wy, n, cols) {
      if (reduced) n = Math.min(n, 6);
      for (let i = 0; i < n; i++) parts.push({ k: 'conf', x, wy, vx: rnd(-110, 110), vy: rnd(-40, 160), life: rnd(0.6, 1.1), max: 1.1, c: cols[i % cols.length], r: rnd(0, 6), vr: rnd(-12, 12), w: rnd(3, 5), h: rnd(2, 3) });
    }

    function update(dt) {
      t += dt;
      for (const p of parts) {
        p.x += p.vx * dt; p.wy += p.vy * dt; p.r += (p.vr || 0) * dt;
        if (p.k === 'conf') { p.vy -= 260 * dt; p.vx *= 1 - 1.6 * dt; p.vy = Math.max(p.vy, -90); }
        else { p.vy -= 520 * dt; }
        p.life -= dt;
      }
      parts = parts.filter((p) => p.life > 0);
      for (const f of floats) { f.wy += 30 * dt; f.life -= dt; }
      floats = floats.filter((f) => f.life > 0);
      if (shake > 0) shake = Math.max(0, shake - dt * 22);
      if (flash > 0) flash = Math.max(0, flash - dt * 3);

      if (state === 'ready') { ball.wob += dt; ball.x = lerp(ball.x, W / 2 + Math.sin(t * 1.3) * 14, dt * 2); ball.tilt = Math.sin(t * 1.3) * 0.08; return; }
      if (state === 'dying') { if (t - deadAt > 1.15) gameOver(); return; }
      if (state !== 'play') return;

      playT += dt;
      const v = speedAt(playT);
      alt += v * dt;
      // steering
      let ax = 0;
      let dir = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
      if (ptr && ptr.mode === 'hold') dir = ptr.side;
      if (ptr && ptr.mode === 'drag') {
        const want = clamp((ptr.tx - ball.x) * 7, -VMAX, VMAX);
        ax = (want - ball.vx) * 11;
      } else if (dir) ax = dir * ACC;
      else ax = -ball.vx * DRAG;
      // wind
      for (const w of vents) {
        const dy = Math.abs(alt - w.wy);
        if (dy < 36) ax += -w.side * w.force * (1 - dy / 36) * (0.75 + 0.25 * Math.sin(t * 5 + w.ph));
      }
      ball.vx = clamp(ball.vx + ax * dt, -VMAX, VMAX);
      ball.x += ball.vx * dt;
      const minX = WALL + BR, maxX = W - WALL - BR;
      if (ball.x < minX) { ball.x = minX; ball.vx = Math.abs(ball.vx) * 0.3; }
      if (ball.x > maxX) { ball.x = maxX; ball.vx = -Math.abs(ball.vx) * 0.3; }
      ball.tilt = lerp(ball.tilt, clamp(ball.vx / 600, -0.3, 0.3), Math.min(1, dt * 8));
      ball.wob += dt;
      if (shieldT > 0) shieldT = Math.max(0, shieldT - dt);
      if (ghostT > 0) ghostT = Math.max(0, ghostT - dt);
      for (const h of hazards) if (h.type === 'pin') { const nx = h.cx + Math.sin(t * h.w + h.ph) * h.amp; h.dir = nx >= h.x ? 1 : -1; h.x = nx; }
      // pick-ups
      for (const it of items) {
        if (it.got) continue;
        const dx = ball.x - it.x, dy = alt + 2 - it.wy;
        if (dx * dx + dy * dy < (BR + 11) * (BR + 11)) {
          it.got = true;
          if (it.k === 'conf') { bonus += 5; floats.push({ txt: '+5', x: it.x, wy: it.wy + 10, life: 0.9 }); burst(it.x, it.wy, 14, CONF); }
          else { shieldT = 6; floats.push({ txt: 'Schild!', x: it.x, wy: it.wy + 12, life: 1.1 }); burst(it.x, it.wy, 12, ['#9be7ff', '#ffffff', '#c7d2fe']); }
        }
      }
      ensureWorld();
      if (ghostT <= 0 && !god) {
        const hit = hits();
        if (hit) {
          if (shieldT > 0) {
            shieldT = 0; ghostT = 1.3;
            if (!reduced) shake = 4;
            burst(ball.x, alt + 2, 16, ['#9be7ff', '#ffffff', '#c7d2fe']);
            floats.push({ txt: 'Gered!', x: ball.x, wy: alt + 30, life: 0.9 });
          } else pop();
        }
      }
    }

    /* ---------- drawing helpers ---------- */
    function rr(x, y, w, h, r) {
      g.beginPath();
      g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
    }
    function text(str, x, y, size, o = {}) {
      g.font = (o.weight || 700) + ' ' + size + 'px ' + FONT;
      g.textAlign = o.align || 'center';
      g.textBaseline = o.base || 'middle';
      if (o.stroke) { g.lineJoin = 'round'; g.lineWidth = o.lw || size / 6; g.strokeStyle = o.stroke; g.strokeText(str, x, y); }
      g.fillStyle = o.fill || pal.ink;
      g.fillText(str, x, y);
    }

    /* ---------- backdrop: storeys, windows, decorations ---------- */
    function drawStorey(f, top, bottom) {
      // f is the floor below this storey; top/bottom are screen y
      const col = pal.walls[f.n % pal.walls.length];
      g.fillStyle = col; g.fillRect(0, top, W, bottom - top);
      // wallpaper stripes
      g.fillStyle = pal.wallLine;
      for (let x = 18 + (f.n % 2) * 10; x < W; x += 26) g.fillRect(x, top, 2, bottom - top);
      // skirting
      g.fillStyle = pal.dark ? 'rgba(0,0,0,.18)' : 'rgba(0,0,0,.06)'; g.fillRect(0, bottom - 7, W, 7);
      const base = bottom; // floor line (on screen)
      for (const d of f.deco) drawDeco(d, base, top, f);
      // floor number sign
      if (f.n > 0) {
        g.fillStyle = pal.dark ? '#3a4258' : '#2f3a4f'; rr(W - WALL - 40, top + 14, 28, 18, 4); g.fill();
        text(String(f.n), W - WALL - 26, top + 23.5, 11, { fill: '#ffffff' });
      }
    }
    function drawWindow(x, base, h) {
      const w = 56, wh = Math.min(64, h - 40), y = base - wh - 26;
      if (wh < 26) return;
      g.fillStyle = pal.frame; rr(x - w / 2 - 4, y - 4, w + 8, wh + 8, 5); g.fill();
      g.save(); rr(x - w / 2, y, w, wh, 3); g.clip();
      const sk = g.createLinearGradient(0, y, 0, y + wh); sk.addColorStop(0, pal.sky0); sk.addColorStop(1, pal.sky1);
      g.fillStyle = sk; g.fillRect(x - w / 2, y, w, wh);
      // far skyline with parallax (moves slower than the building)
      const off = (alt * 0.25) % 400;
      g.fillStyle = pal.city;
      for (let i = 0; i < 7; i++) {
        const bx = x - w / 2 + i * 10 - 4, bh = 18 + ((i * 37 + Math.floor(x)) % 23);
        const byy = y + wh - bh + off * 0.12 - 10;
        g.fillRect(bx, byy, 9, bh + 40);
        if (pal.dark) { g.fillStyle = pal.lit; for (let r = 0; r < 4; r++) if ((i + r) % 3) g.fillRect(bx + 2, byy + 4 + r * 6, 2, 2); g.fillStyle = pal.city; }
      }
      if (!pal.dark) { g.fillStyle = 'rgba(255,255,255,.85)'; const cx = x - 20 + ((alt * 0.04 + x) % 60); g.beginPath(); g.arc(cx, y + 14, 6, 0, 7); g.arc(cx + 8, y + 12, 7, 0, 7); g.arc(cx + 15, y + 15, 5, 0, 7); g.fill(); }
      else { g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(x + 14, y + 12, 5, 0, 7); g.fill(); }
      g.restore();
      g.fillStyle = pal.frame; g.fillRect(x - 1.5, y, 3, wh); g.fillRect(x - w / 2, y + wh / 2 - 1.5, w, 3);
    }
    function drawDeco(d, base, top, f) {
      const x = d.x, h = base - top;
      g.save();
      switch (d.k) {
        case 'window': drawWindow(x, base, h); break;
        case 'board': {
          const y = base - 92; if (y < top + 8) break;
          g.fillStyle = pal.metal; rr(x - 30, y - 3, 60, 42, 3); g.fill();
          g.fillStyle = pal.board; g.fillRect(x - 27, y, 54, 36);
          g.strokeStyle = d.c; g.lineWidth = 1.6; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x - 20, y + 26); g.lineTo(x - 10, y + 16); g.lineTo(x, y + 21); g.lineTo(x + 16, y + 7); g.stroke();
          g.strokeStyle = '#2b6cb0'; g.beginPath(); g.moveTo(x - 20, y + 8); g.lineTo(x - 6, y + 8); g.stroke();
          break;
        }
        case 'clock': {
          const y = base - 100; if (y < top + 14) break;
          g.fillStyle = pal.dark ? '#d9dee8' : '#ffffff'; g.strokeStyle = '#2f3a4f'; g.lineWidth = 2.5;
          g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.stroke();
          const tm = Date.now() / 1000;
          g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(tm / 600) * 5, y - Math.cos(tm / 600) * 5); g.stroke();
          g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(tm / 10) * 8, y - Math.cos(tm / 10) * 8); g.stroke();
          break;
        }
        case 'poster': {
          const y = base - 98; if (y < top + 8) break;
          g.fillStyle = d.c; rr(x - 16, y, 32, 44, 2); g.fill();
          g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x, y + 17, 8, 0, 7); g.fill();
          g.fillRect(x - 10, y + 31, 20, 3); g.fillRect(x - 7, y + 37, 14, 2);
          break;
        }
        case 'corkboard': {
          const y = base - 92; if (y < top + 8) break;
          g.fillStyle = '#b07a46'; rr(x - 24, y, 48, 34, 3); g.fill();
          g.fillStyle = '#d29a5e'; g.fillRect(x - 21, y + 3, 42, 28);
          const notes = ['#fff176', '#ffab91', '#80deea'];
          for (let i = 0; i < 3; i++) { g.fillStyle = notes[i]; g.fillRect(x - 17 + i * 13, y + 7 + (i % 2) * 6, 10, 10); g.fillStyle = '#e53935'; g.beginPath(); g.arc(x - 12 + i * 13, y + 8 + (i % 2) * 6, 1.6, 0, 7); g.fill(); }
          break;
        }
        case 'shelf': {
          const y = base - 70; if (y < top + 30) break;
          g.fillStyle = pal.deco; g.fillRect(x - 26, y, 52, 4);
          const cols = ['#ef4444', '#2b6cb0', '#ffc928', '#2fb5a3'];
          for (let i = 0; i < 4; i++) { g.fillStyle = cols[(i + Math.floor(d.h * 4)) % 4]; g.fillRect(x - 22 + i * 7, y - 18 + (i % 2) * 2, 6, 18 - (i % 2) * 2); }
          g.fillStyle = '#c96f3b'; g.fillRect(x + 8, y - 9, 12, 9);
          g.fillStyle = pal.plant; g.beginPath(); g.ellipse(x + 14, y - 13, 7, 6, 0, 0, 7); g.fill();
          break;
        }
        case 'cooler': {
          g.fillStyle = pal.dark ? '#5d6a82' : '#e9edf3'; rr(x - 11, base - 50, 22, 43, 3); g.fill();
          g.fillStyle = pal.dark ? 'rgba(120,190,255,.55)' : 'rgba(120,190,255,.75)'; rr(x - 9, base - 74, 18, 24, 6); g.fill();
          g.fillStyle = '#2b6cb0'; g.fillRect(x - 5, base - 40, 4, 4); g.fillStyle = '#ef4444'; g.fillRect(x + 1, base - 40, 4, 4);
          break;
        }
        case 'desk': {
          // reception desk in the lobby
          g.fillStyle = pal.dark ? '#5b4b3f' : '#b98a5e'; rr(x - 40, base - 34, 80, 34, 4); g.fill();
          g.fillStyle = pal.dark ? '#73604f' : '#d7a877'; g.fillRect(x - 44, base - 38, 88, 6);
          text('Receptie', x, base - 18, 10, { fill: pal.dark ? '#f3e7d8' : '#fff8ee', weight: 600 });
          break;
        }
      }
      g.restore();
    }
    function drawSlab(f) {
      const top = sy(f.wy + T), bot = sy(f.wy);
      if (bot < -20 || top > H + 20) return;
      const segs = f.gx == null ? [[0, W]] : [[0, f.gx - f.gw / 2], [f.gx + f.gw / 2, W]];
      for (const [x0, x1] of segs) {
        if (x1 - x0 <= 0) continue;
        g.fillStyle = pal.ceil; g.fillRect(x0, bot - 3, x1 - x0, 4);
        g.fillStyle = pal.slab; g.fillRect(x0, top + 3, x1 - x0, T - 3);
        g.fillStyle = pal.slabTop; g.fillRect(x0, top, x1 - x0, 4);
        // ceiling lamps under the slab
        for (let lx = x0 + 22; lx < x1 - 16; lx += 64) {
          g.fillStyle = pal.lampGlow; g.beginPath(); g.moveTo(lx - 8, bot); g.lineTo(lx + 22, bot); g.lineTo(lx + 36, bot + 36); g.lineTo(lx - 22, bot + 36); g.fill();
          g.fillStyle = pal.lamp; rr(lx - 4, bot, 22, 4, 2); g.fill();
        }
        // hazard stripes on the stairwell edges
        if (f.gx != null) {
          const ex = x0 === 0 ? x1 - 8 : x0;
          g.save(); g.beginPath(); g.rect(ex, top, 8, T); g.clip();
          g.fillStyle = '#ffc928'; g.fillRect(ex, top, 8, T);
          g.fillStyle = '#1f2430';
          for (let k = -2; k < 4; k++) { g.beginPath(); g.moveTo(ex, top + k * 8); g.lineTo(ex + 8, top + k * 8 - 8); g.lineTo(ex + 8, top + k * 8 - 4); g.lineTo(ex, top + k * 8 + 4); g.fill(); }
          g.restore();
        }
      }
    }
    function drawWalls() {
      g.fillStyle = pal.dark ? '#151925' : '#9aa5b6';
      g.fillRect(0, 0, WALL, H); g.fillRect(W - WALL, 0, WALL, H);
      g.fillStyle = pal.dark ? '#1f2434' : '#b5bfcd';
      g.fillRect(WALL - 3, 0, 3, H); g.fillRect(W - WALL, 0, 3, H);
    }
    function drawVent(v) {
      const y = sy(v.wy);
      if (y < -40 || y > H + 40) return;
      const wx = v.side < 0 ? WALL : W - WALL - 10;
      g.fillStyle = pal.dark ? '#5d6a82' : '#e3e8ef'; rr(wx, y - 16, 10, 32, 2); g.fill();
      g.fillStyle = pal.dark ? '#2a3142' : '#9aa5b6';
      for (let i = 0; i < 5; i++) g.fillRect(wx + 2, y - 12 + i * 6, 6, 2);
      // streaks + arrows showing the push direction
      const dir = -v.side;
      g.strokeStyle = pal.dark ? 'rgba(190,225,255,.35)' : 'rgba(80,140,200,.35)'; g.lineWidth = 2; g.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const p = ((t * 0.9 + i * 0.25 + v.ph) % 1);
        const sx = v.side < 0 ? WALL + 14 + p * (W - 2 * WALL - 40) : W - WALL - 14 - p * (W - 2 * WALL - 40);
        const yy = y - 18 + i * 12 + Math.sin(t * 4 + i) * 2;
        g.globalAlpha = Math.sin(p * Math.PI);
        g.beginPath(); g.moveTo(sx - dir * 16, yy); g.lineTo(sx, yy); g.stroke();
        g.beginPath(); g.moveTo(sx - dir * 5, yy - 4); g.lineTo(sx, yy); g.lineTo(sx - dir * 5, yy + 4); g.stroke();
      }
      g.globalAlpha = 1;
    }

    /* ---------- hazards ---------- */
    function drawHazard(h) {
      const base = sy(h.wy);
      if (base < -100 || base > H + 100) return;
      g.save();
      switch (h.type) {
        case 'cactus': {
          const x = h.x;
          g.fillStyle = '#c96f3b'; g.beginPath(); g.moveTo(x - 11, base - 14); g.lineTo(x + 11, base - 14); g.lineTo(x + 8, base); g.lineTo(x - 8, base); g.fill();
          g.fillStyle = '#a95a2c'; g.fillRect(x - 12, base - 16, 24, 4);
          g.fillStyle = '#3f9b5a'; rr(x - 6, base - 38, 12, 26, 6); g.fill();
          rr(x - 13, base - 31, 6, 12, 3); g.fill(); rr(x + 7, base - 34, 6, 13, 3); g.fill();
          g.fillStyle = '#5fbf78'; g.fillRect(x - 1, base - 35, 2, 20);
          g.strokeStyle = pal.dark ? '#e8f3e8' : '#244f30'; g.lineWidth = 1;
          for (let i = 0; i < 6; i++) { const yy = base - 34 + i * 4; g.beginPath(); g.moveTo(x - 6, yy); g.lineTo(x - 9, yy - 1); g.moveTo(x + 6, yy + 2); g.lineTo(x + 9, yy + 1); g.stroke(); }
          g.fillStyle = '#ff7eb6'; g.beginPath(); g.arc(x, base - 39, 3, 0, 7); g.fill();
          break;
        }
        case 'shredder': {
          const x = h.x, w = h.hw * 2;
          // paper strips coming out of the top, wiggling
          const cols = ['#ffffff', '#f3f6fa', '#e8eef6'];
          for (let i = 0; i < 6; i++) {
            const sx = x - w / 2 + 6 + i * ((w - 12) / 5);
            g.strokeStyle = cols[i % 3]; g.lineWidth = 2.4;
            g.beginPath(); g.moveTo(sx, base - h.hh + 2);
            g.quadraticCurveTo(sx + Math.sin(t * 7 + i + h.ph) * 3, base - h.hh - 6, sx + Math.sin(t * 5 + i) * 2, base - h.hh - 11 - (i % 2) * 3); g.stroke();
          }
          g.fillStyle = '#39404f'; rr(x - w / 2, base - h.hh, w, h.hh, 4); g.fill();
          g.fillStyle = '#525b6e'; g.fillRect(x - w / 2, base - h.hh, w, 6);
          g.fillStyle = '#1c2029'; g.fillRect(x - w / 2 + 5, base - h.hh + 2, w - 10, 2);
          g.fillStyle = '#ff5b3a'; g.beginPath(); g.arc(x + w / 2 - 7, base - h.hh + 12, 2, 0, 7); g.fill();
          g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x - w / 2 + 4, base - 10, w - 8, 3);
          break;
        }
        case 'fan': {
          const x = h.x, y = base + 22;
          g.fillStyle = '#4a5266'; g.fillRect(x - 1.5, base, 3, 18);
          g.fillStyle = '#5d667c'; g.beginPath(); g.ellipse(x, y, 7, 4, 0, 0, 7); g.fill();
          const a = (reduced ? 0.4 : 1) * t * h.spin + h.ph;
          g.fillStyle = pal.dark ? '#b8c0d4' : '#e6dccb';
          for (let i = 0; i < 4; i++) {
            const ang = a + i * Math.PI / 2;
            const ex = Math.cos(ang) * 28, ey = Math.sin(ang) * 5;
            g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + ex * 0.5 - ey, y + ey * 0.5 - 3, x + ex, y + ey); g.quadraticCurveTo(x + ex * 0.6 + 2, y + ey * 0.6 + 3, x, y); g.fill();
          }
          g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.ellipse(x, y + 2, 29, 4, 0, 0, 7); g.fill();
          g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(x, y + 4, 3.2, 0, 7); g.fill();
          break;
        }
        case 'cable': {
          const e = cableEnd(h);
          const top = base, ex = e.x, ey = sy(e.y);
          g.strokeStyle = h.col; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(h.x, top); g.quadraticCurveTo(h.x + (ex - h.x) * 0.3, (top + ey) / 2, ex, ey); g.stroke();
          g.save(); g.translate(ex, ey); g.rotate(-e.a);
          g.fillStyle = '#e9edf3'; rr(-5, 0, 10, 10, 2); g.fill();
          g.fillStyle = '#9aa5b6'; g.fillRect(-3, 10, 2, 5); g.fillRect(1, 10, 2, 5);
          g.restore();
          g.fillStyle = '#4a5266'; g.fillRect(h.x - 4, top, 8, 3);
          break;
        }
        case 'pin': {
          const x = h.x, y = base;
          g.translate(x, y); g.scale(h.dir, 1);
          g.strokeStyle = pal.dark ? 'rgba(255,255,255,.25)' : 'rgba(40,60,90,.2)'; g.lineWidth = 1.5;
          for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-14 - i * 2, -4 + i * 4); g.lineTo(-24 - i * 3, -4 + i * 4); g.stroke(); }
          g.fillStyle = '#c9d1de'; g.beginPath(); g.moveTo(4, -1.3); g.lineTo(15, 0); g.lineTo(4, 1.3); g.fill();
          g.fillStyle = '#e53935'; rr(-10, -6, 8, 12, 3); g.fill();
          g.fillStyle = '#ff6f60'; rr(-3, -3.5, 7, 7, 2); g.fill();
          g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(-8, -4, 2, 6);
          break;
        }
        case 'cat': drawCat(h, base); break;
      }
      g.restore();
    }
    function drawCat(h, base) {
      const p = catPaw(h);
      const x = h.x, s = -h.side; // s: direction the cat faces (towards the gap)
      const crouch = p.warn ? 2.5 : 0;
      g.save(); g.translate(x, base);
      // tail
      g.strokeStyle = '#f29d4b'; g.lineWidth = 4; g.lineCap = 'round';
      const tw = Math.sin(t * (p.warn ? 14 : 3) + h.ph) * 5;
      g.beginPath(); g.moveTo(-s * 10, -5); g.quadraticCurveTo(-s * 22, -10, -s * 18 + tw, -24); g.stroke();
      // body
      g.fillStyle = '#f29d4b'; g.beginPath(); g.ellipse(0, -10 + crouch, 13, 9 - crouch * 0.5, 0, 0, 7); g.fill();
      g.fillStyle = '#ffd4a3'; g.beginPath(); g.ellipse(s * 3, -7 + crouch, 7, 5, 0, 0, 7); g.fill();
      // head
      const hx = s * 9, hy = -22 + crouch * 1.4;
      g.fillStyle = '#f29d4b'; g.beginPath(); g.arc(hx, hy, 8.5, 0, 7); g.fill();
      g.beginPath(); g.moveTo(hx - 7, hy - 3); g.lineTo(hx - 5, hy - 12); g.lineTo(hx - 1, hy - 6); g.fill();
      g.beginPath(); g.moveTo(hx + 7, hy - 3); g.lineTo(hx + 5, hy - 12); g.lineTo(hx + 1, hy - 6); g.fill();
      g.fillStyle = '#d97a2b'; g.fillRect(hx - 2, hy - 8, 1.6, 4); g.fillRect(hx + 0.6, hy - 8, 1.6, 4);
      // eyes (narrow when about to swipe)
      g.fillStyle = '#1d2330';
      if (p.warn || p.k > 0) { g.fillRect(hx + s * 2 - 1, hy - 1, 3.4, 1.4); g.fillRect(hx + s * 2 - 6.5, hy - 1, 3.4, 1.4); }
      else { g.beginPath(); g.arc(hx + s * 3, hy - 1, 1.6, 0, 7); g.arc(hx + s * 3 - 5.5, hy - 1, 1.6, 0, 7); g.fill(); }
      g.fillStyle = '#ff8fab'; g.beginPath(); g.arc(hx + s * 1, hy + 3, 1.3, 0, 7); g.fill();
      g.strokeStyle = 'rgba(30,35,48,.5)'; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(hx + s * 3, hy + 3); g.lineTo(hx + s * 11, hy + 1); g.moveTo(hx + s * 3, hy + 4); g.lineTo(hx + s * 11, hy + 5); g.stroke();
      g.restore();
      // the swiping paw
      const px = p.x, py = sy(p.y);
      g.strokeStyle = '#f29d4b'; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x + s * 8, base - 12); g.lineTo(px, py); g.stroke();
      g.fillStyle = '#ffd4a3'; g.beginPath(); g.arc(px, py, 4.5, 0, 7); g.fill();
      if (p.k > 0.3) {
        g.strokeStyle = pal.dark ? 'rgba(255,255,255,.6)' : 'rgba(30,35,48,.45)'; g.lineWidth = 1.2;
        for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(px + s * 3, py + i * 3); g.lineTo(px + s * 9, py + i * 4); g.stroke(); }
      }
      if (p.warn && !reduced) text('!', x + s * 9, base - 40, 14, { fill: '#ffc928', stroke: pal.hud, lw: 3 });
    }
    function drawItem(it) {
      if (it.got) return;
      const y = sy(it.wy) + Math.sin(t * 3 + it.ph) * 2.5;
      if (y < -20 || y > H + 20) return;
      g.save(); g.translate(it.x, y);
      if (it.k === 'conf') {
        g.fillStyle = pal.dark ? 'rgba(255,214,90,.20)' : 'rgba(255,201,40,.28)'; g.beginPath(); g.arc(0, 0, 13 + Math.sin(t * 5 + it.ph), 0, 7); g.fill();
        g.rotate(Math.sin(t * 2 + it.ph) * 0.3);
        // a little party popper bursting confetti
        g.fillStyle = '#ffc928'; g.beginPath(); g.moveTo(-7, 8); g.lineTo(-1, -6); g.lineTo(7, 2); g.closePath(); g.fill();
        g.fillStyle = '#ef4444'; g.beginPath(); g.moveTo(-7, 8); g.lineTo(-3, -1.5); g.lineTo(2, 1); g.closePath(); g.fill();
        const cc = ['#3ab0ff', '#2fd197', '#b25bff', '#ef4444'];
        for (let i = 0; i < 4; i++) { g.fillStyle = cc[i]; g.save(); g.translate(2 + i * 2.6, -8 + (i % 2) * 3 - i); g.rotate(i + t * 2); g.fillRect(-1.6, -1, 3.2, 2); g.restore(); }
      } else {
        g.fillStyle = 'rgba(155,231,255,.28)'; g.beginPath(); g.arc(0, 0, 15 + Math.sin(t * 4) * 1.5, 0, 7); g.fill();
        g.fillStyle = '#d4dce8'; rr(-6, -10, 12, 20, 3); g.fill();
        g.fillStyle = '#3ab0ff'; g.fillRect(-6, -4, 12, 8);
        g.fillStyle = '#ffffff'; g.font = '700 6px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('He', 0, 0.5);
        g.fillStyle = '#8a93a8'; g.fillRect(-2.5, -13, 5, 3);
      }
      g.restore();
    }

    /* ---------- the balloon ---------- */
    function drawBalloon() {
      const x = ball.x, y = BY - 2;
      if (ball.popped) {
        // the limp string falls
        const k = Math.min(1, (t - deadAt) * 1.4);
        g.strokeStyle = pal.dark ? '#e6e9f2' : '#4a5266'; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(x, y + 14 + k * 60);
        for (let i = 1; i <= 6; i++) g.lineTo(x + Math.sin(i * 1.3 + t * 6) * 3 * k, y + 14 + k * 60 + i * 6);
        g.stroke();
        return;
      }
      const tilt = ball.tilt;
      // string
      g.strokeStyle = pal.dark ? '#e6e9f2' : '#4a5266'; g.lineWidth = 1.3;
      g.beginPath(); g.moveTo(x - Math.sin(tilt) * 16, y + 17);
      for (let i = 1; i <= 8; i++) g.lineTo(x - Math.sin(tilt) * 16 - ball.vx * 0.012 * i * i * 0.5 + Math.sin(ball.wob * 4 + i) * 1.6, y + 17 + i * 5.2);
      g.stroke();
      g.save(); g.translate(x, y); g.rotate(tilt);
      if (shieldT > 0 || ghostT > 0) {
        const blink = ghostT > 0 ? (Math.sin(t * 30) > 0 ? 0.55 : 0.2) : shieldT < 1.5 ? (Math.sin(t * 18) > 0 ? 0.5 : 0.2) : 0.45;
        g.fillStyle = `rgba(155,231,255,${blink * 0.5})`; g.strokeStyle = `rgba(155,231,255,${blink + 0.2})`; g.lineWidth = 2;
        g.beginPath(); g.arc(0, 0, 21, 0, 7); g.fill(); g.stroke();
      }
      // knot
      g.fillStyle = '#c81e1e'; g.beginPath(); g.moveTo(-3.5, 17); g.lineTo(3.5, 17); g.lineTo(0, 12.5); g.fill();
      // body
      const gr = g.createRadialGradient(-5, -7, 2, 0, 0, 18);
      gr.addColorStop(0, '#ff7a7a'); gr.addColorStop(0.55, '#ef4444'); gr.addColorStop(1, '#c81e1e');
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-17, 8, -15, -16, 0, -16); g.bezierCurveTo(15, -16, 17, 8, 0, 14); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-6, -8, 2.8, 5, -0.5, 0, 7); g.fill();
      // face
      const look = clamp(ball.vx / 120, -1.5, 1.5);
      g.fillStyle = '#3a0b0b';
      g.beginPath(); g.arc(-4.5 + look, -2, 1.9, 0, 7); g.arc(4.5 + look, -2, 1.9, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-4 + look, -2.6, 0.6, 0, 7); g.arc(5 + look, -2.6, 0.6, 0, 7); g.fill();
      g.strokeStyle = '#3a0b0b'; g.lineWidth = 1.4; g.lineCap = 'round';
      const near = state === 'play' && dangerNear();
      g.beginPath();
      if (near) g.arc(look, 4.5, 2.1, 0, 7);
      else g.arc(look, 2.5, 3.6, 0.2, Math.PI - 0.2);
      g.stroke();
      g.fillStyle = 'rgba(255,170,170,.55)'; g.beginPath(); g.arc(-8.5 + look, 2.5, 2.2, 0, 7); g.arc(8.5 + look, 2.5, 2.2, 0, 7); g.fill();
      g.restore();
    }
    function dangerNear() {
      for (const h of hazards) {
        const hx = h.type === 'pin' || h.type === 'cat' || h.type === 'cactus' || h.type === 'shredder' || h.type === 'fan' || h.type === 'cable' ? h.x : 0;
        const hy = h.type === 'fan' || h.type === 'cable' ? h.wy - 25 : h.wy + 15;
        if (Math.abs(hx - ball.x) < 44 && hy - alt > -10 && hy - alt < 55) return true;
      }
      return false;
    }
    function drawParts() {
      for (const p of parts) {
        const y = sy(p.wy);
        g.globalAlpha = clamp(p.life / p.max * 1.6, 0, 1);
        g.save(); g.translate(p.x, y); g.rotate(p.r);
        if (p.k === 'conf') { g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
        else { g.fillStyle = '#e03131'; g.beginPath(); g.moveTo(-p.w / 2, 0); g.quadraticCurveTo(0, -p.w / 2, p.w / 2, 0); g.quadraticCurveTo(0, p.w / 4, -p.w / 2, 0); g.fill(); }
        g.restore();
      }
      g.globalAlpha = 1;
    }

    /* ---------- HUD & overlays ---------- */
    function drawHud() {
      if (state === 'play' || state === 'dying' || state === 'pause') {
        const m = Math.floor(alt / UNIT_PER_M);
        text(m + ' m', W / 2, 26, 26, { stroke: pal.hud, lw: 5 });
        if (bonus) text('+' + bonus + ' confetti', W / 2, 47, 11, { stroke: pal.hud, lw: 3, weight: 600 });
        if (shieldT > 0) {
          g.strokeStyle = '#9be7ff'; g.lineWidth = 3.5; g.lineCap = 'round';
          g.beginPath(); g.arc(WALL + 20, 24, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (shieldT / 6)); g.stroke();
          text('He', WALL + 20, 24.5, 8, { fill: '#9be7ff', weight: 700 });
        }
      }
      if (state !== 'over') text('Record ' + P.fmtNum(best), W - WALL - 8, 52, 11, { align: 'right', stroke: pal.hud, lw: 3, weight: 600 });
      for (const f of floats) {
        g.globalAlpha = clamp(f.life * 2, 0, 1);
        text(f.txt, f.x, sy(f.wy), f.big ? 24 : 14, { fill: f.big ? '#ffc928' : '#ffffff', stroke: pal.hud, lw: 4 });
        g.globalAlpha = 1;
      }
    }
    function pill(msg, y, size) {
      g.font = '600 ' + size + 'px ' + FONT;
      const tw = g.measureText(msg).width + 26;
      g.fillStyle = 'rgba(20,30,60,.62)'; rr(W / 2 - tw / 2, y - size, tw, size * 2, size); g.fill();
      text(msg, W / 2, y + 1, size, { weight: 600, fill: '#ffffff' });
    }
    function drawOverlay() {
      if (state === 'ready') {
        text('Ballon', W / 2, 92, 46, { stroke: pal.hud, lw: 8 });
        text('Zweef zo hoog mogelijk door het kantoor', W / 2, 124, 12.5, { stroke: pal.hud, lw: 3.5, weight: 600 });
        g.globalAlpha = 0.85 + Math.sin(t * 4) * 0.15;
        pill('Tik of druk op spatie om te starten', 330, 12.5);
        g.globalAlpha = 1;
        text('\u2190 \u2192  of  A D  \u00b7  tik links/rechts of sleep', W / 2, 362, 10.5, { stroke: pal.hud, lw: 3, weight: 600 });
        const sub = [];
        if (best) sub.push('Jouw record ' + P.fmtNum(best));
        if (officeBest) sub.push('Kantoorrecord ' + P.fmtNum(officeBest));
        if (sub.length) text(sub.join('  \u00b7  '), W / 2, 146, 11, { stroke: pal.hud, lw: 3, weight: 600 });
      } else if (state === 'pause') {
        g.fillStyle = 'rgba(10,15,35,.4)'; g.fillRect(0, 0, W, H);
        text('Pauze', W / 2, H / 2 - 16, 36, { stroke: pal.hud, lw: 7 });
        pill('Tik of druk op spatie om verder te gaan', H / 2 + 24, 11.5);
      } else if (state === 'over' && overInfo) {
        const since = (performance.now() - overAt) / 1000;
        const k = reduced ? 1 : clamp(since / 0.28, 0, 1);
        const ease = 1 - Math.pow(1 - k, 3);
        g.globalAlpha = ease;
        g.fillStyle = 'rgba(10,15,35,.32)'; g.fillRect(0, 0, W, H);
        const pw = 236, ph = 236, cy = H / 2 + (1 - ease) * 30, top = cy - ph / 2;
        g.save(); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 22; g.shadowOffsetY = 8;
        g.fillStyle = pal.panel; rr(W / 2 - pw / 2, top, pw, ph, 16); g.fill(); g.restore();
        text('Plof!', W / 2, top + 30, 26, { fill: pal.panelInk });
        text((overInfo.floor ? 'Verdieping ' + overInfo.floor : 'Begane grond') + ' \u00b7 ' + overInfo.m + ' m' + (overInfo.bonus ? ' + ' + overInfo.bonus + ' bonus' : ''), W / 2, top + 54, 11, { fill: pal.muted, weight: 600 });
        text('Score', W / 2 - 52, top + 80, 11.5, { fill: pal.muted, weight: 600 });
        text(P.fmtNum(overInfo.score), W / 2 - 52, top + 106, 30, { fill: pal.panelInk });
        text('Record', W / 2 + 52, top + 80, 11.5, { fill: pal.muted, weight: 600 });
        text(P.fmtNum(overInfo.best), W / 2 + 52, top + 106, 30, { fill: pal.panelInk });
        if (overInfo.record) {
          const pulse = 1 + Math.sin(since * 6) * 0.04;
          g.save(); g.translate(W / 2, top + 142); g.scale(pulse, pulse);
          g.fillStyle = '#ffc928'; rr(-60, -12, 120, 24, 12); g.fill();
          text('Nieuw record!', 0, 1, 13, { fill: '#2b2112' });
          g.restore();
        } else if (officeBest > 0) {
          text('Kantoorrecord ' + P.fmtNum(officeBest), W / 2, top + 142, 11.5, { fill: pal.muted, weight: 600 });
        } else text('Pak de confetti voor +5 per stuk', W / 2, top + 142, 11.5, { fill: pal.muted, weight: 600 });
        const ready = performance.now() - overAt > 450;
        g.globalAlpha = ease * (ready ? 1 : 0.5);
        g.fillStyle = '#ef4444'; rr(W / 2 - 70, top + 166, 140, 40, 12); g.fill();
        text('Opnieuw', W / 2, top + 187, 16, { fill: '#ffffff' });
        g.globalAlpha = ease * 0.8;
        text('of druk op spatie', W / 2, top + 220, 10.5, { fill: pal.muted, weight: 600 });
        g.globalAlpha = 1;
      }
    }

    function draw() {
      if (!cssW || !ball) return;
      const sx = shake ? rnd(-shake, shake) : 0, syy = shake ? rnd(-shake, shake) : 0;
      g.setTransform(dpr * scale, 0, 0, dpr * scale, sx * dpr * scale, syy * dpr * scale);
      // storeys (from the floor below up to the next floor)
      g.fillStyle = pal.walls[0]; g.fillRect(-10, -10, W + 20, H + 20);
      for (let i = 0; i < floors.length; i++) {
        const f = floors[i], nx = floors[i + 1];
        const bottom = sy(f.wy + T), top = nx ? sy(nx.wy) : -20;
        if (bottom < -10 || top > H + 10) continue;
        drawStorey(f, top, bottom);
      }
      // below the lowest floor: basement colour
      const low = floors[0];
      if (low && sy(low.wy) < H) { g.fillStyle = pal.dark ? '#141824' : '#7b8494'; g.fillRect(0, sy(low.wy), W, H - sy(low.wy) + 10); }
      for (const v of vents) drawVent(v);
      for (const f of floors) drawSlab(f);
      for (const h of hazards) drawHazard(h);
      for (const it of items) drawItem(it);
      drawWalls();
      drawBalloon();
      drawParts();
      drawHud();
      drawOverlay();
      if (flash > 0) { g.fillStyle = `rgba(255,255,255,${flash * 0.5})`; g.fillRect(-20, -20, W + 40, H + 40); }
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!canvas.isConnected) return;
      const modal = !!(P.isModalOpen && P.isModalOpen());
      if (modal && state === 'play') { state = 'pause'; keys.l = keys.r = false; ptr = null; }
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
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVis);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    raf = requestAnimationFrame(frame);
    // test hook on the element itself (no globals)
    canvas.__ballon = {
      info: () => ({ state, alt, score: score(), x: ball.x, vx: ball.vx, floors: floors.map((f) => ({ n: f.n, wy: f.wy, gx: f.gx, gw: f.gw })), hazards: hazards.map((h) => ({ type: h.type, x: h.x, wy: h.wy })), items: items.length, vents: vents.length, cssW, cssH, best, shieldT }),
      kill: () => pop(),
      god: (v) => { god = !!v; },
      setAlt: (v) => { alt = v; ensureWorld(); },
    };

    return {
      destroy() {
        cancelAnimationFrame(raf);
        ro.disconnect();
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
        window.removeEventListener('resize', resize);
        document.removeEventListener('visibilitychange', onVis);
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerup', onUp);
        canvas.removeEventListener('pointercancel', onUp);
      },
    };
  }

  P.register({
    id: ID,
    name: 'Ballon',
    kind: 'arcade',
    color: '#ef4444',
    tagline: 'Zweef met de verjaardagsballon naar het dak.',
    icon: ICON,
    howTo:
      '<p>De heliumballon van de verjaardag op kantoor is losgeraakt! Stuur hem zo hoog mogelijk door het gebouw, verdieping na verdieping, via de trapgaten.</p><ul>' +
      '<li>Raak geen plafond, cactus, papierversnipperaar, ventilator, kabel of rondvliegende punaise. En pas op voor de kantoorkat: als ze haar ogen dichtknijpt, haalt ze uit.</li>' +
      '<li>De airco blaast je opzij: de pijltjes laten zien welke kant op.</li>' +
      '<li>Pak <b>confetti</b> voor <b>+5</b> en een <b>heliumbusje</b> voor een schild dat \u00e9\u00e9n botsing opvangt.</li>' +
      '<li>Je score is het aantal meters plus je bonus. Het gaat steeds sneller en de trapgaten worden smaller.</li></ul>' +
      '<p><b>Bediening:</b> pijltjes <b>\u2190 \u2192</b> of <b>A</b>/<b>D</b> ingedrukt houden. Op een touchscreen of met de muis: houd de linker- of rechterhelft ingedrukt, of sleep en de ballon volgt je vinger. <b>Spatie</b> start, <b>P</b> pauzeert.</p>',
    mount,
  });
})();
