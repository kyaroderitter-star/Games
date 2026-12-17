/* Pauze — Kabel: steer a hungry network cable across the desk, eat coffee beans, don't fall off. */
(() => {
  const P = window.Pauze;
  const ID = 'kabel';

  /* ---------- tuning ---------- */
  const WIDE = [20, 14], NARROW = [14, 18];
  const BEAN = 10, WAFFLE = 50, WAFFLE_LIFE = 6;
  const speedAt = (score) => Math.min(15, 7 + Math.floor(score / 50)); // moves per second
  const levelAt = (score) => 1 + Math.floor(score / 50);
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // right, down, left, up  (x, y)
  const FONT = 'Fredoka, Inter, system-ui, sans-serif';

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  function lerpAngle(a, b, t) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }

  const ICON = '<svg viewBox="0 0 64 64">' +
    '<path d="M8 50c8 0 10-10 18-10s8 10 16 10 6-14 6-20" fill="none" stroke="#155e3a" stroke-width="9" stroke-linecap="round" opacity=".35" transform="translate(1.5 2)"/>' +
    '<path d="M8 50c8 0 10-10 18-10s8 10 16 10 6-14 6-20" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>' +
    '<rect x="40" y="12" width="16" height="16" rx="3.5" fill="#fff"/>' +
    '<rect x="43" y="4" width="10" height="9" rx="1.5" fill="#dfe8e3"/><rect x="45" y="6.5" width="2" height="3" fill="#155e3a"/><rect x="49" y="6.5" width="2" height="3" fill="#155e3a"/>' +
    '<circle cx="45" cy="19" r="1.9" fill="#155e3a"/><circle cx="51" cy="19" r="1.9" fill="#155e3a"/>' +
    '<ellipse cx="17" cy="20" rx="7" ry="5" transform="rotate(-30 17 20)" fill="#fff"/><path d="M12.5 22.5q4.5-1 9-5" stroke="#2bb673" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>';

  function palette(dark) {
    return dark ? {
      dark: true,
      rim: '#20160f', rimHi: '#3a2a1e', hud: '#f3ece4', hudMuted: 'rgba(243,236,228,.62)',
      wood0: '#5a3c26', wood1: '#4b311f', grain: 'rgba(20,10,4,.35)', grainHi: 'rgba(255,220,180,.05)', seam: 'rgba(10,5,2,.5)',
      grid: 'rgba(255,230,200,.06)', shadow: 'rgba(0,0,0,.42)', ring: 'rgba(25,12,4,.28)', vignette: 'rgba(0,0,0,.35)',
      panel: 'rgba(24,26,34,.93)', panelInk: '#eef0f6', muted: '#9ca2b2', accent: '#3fd08a',
    } : {
      dark: false,
      rim: '#5b3b24', rimHi: '#7a5235', hud: '#fff8ef', hudMuted: 'rgba(255,248,239,.7)',
      wood0: '#d9ac78', wood1: '#c99863', grain: 'rgba(120,70,30,.22)', grainHi: 'rgba(255,240,215,.22)', seam: 'rgba(90,50,20,.35)',
      grid: 'rgba(90,50,15,.085)', shadow: 'rgba(60,30,5,.26)', ring: 'rgba(110,60,20,.16)', vignette: 'rgba(60,30,5,.16)',
      panel: 'rgba(255,255,255,.95)', panelInk: '#15161b', muted: '#5b5e69', accent: '#1f9d5e',
    };
  }
  const CABLE = { out: '#145c38', body: '#2bb673', mid: '#24a265', hi: 'rgba(200,255,225,.55)' };
  const MUGS = ['#ff5b3a', '#3a7bff', '#ffc928', '#7b5cff', '#f4f1ea'];

  function mount(el, ctx) {
    const reduced = P.reducedMotion();
    const wrap = document.createElement('div');
    wrap.className = 'kb-wrap';
    wrap.style.cssText = 'position:relative;user-select:none;-webkit-user-select:none';
    const canvas = document.createElement('canvas');
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Kabel: stuur met de pijltjestoetsen, WASD of door te vegen. Spatie pauzeert.');
    canvas.style.cssText = 'display:block;margin:0 auto;touch-action:none;outline:none;cursor:pointer;-webkit-tap-highlight-color:transparent';
    wrap.appendChild(canvas);

    // on-screen d-pad (touch / narrow)
    const pad = document.createElement('div');
    pad.className = 'kb-pad';
    pad.innerHTML = [['up', 3, 'Omhoog', 'M12 6l7 9H5z'], ['left', 2, 'Links', 'M6 12l9-7v14z'], ['down', 1, 'Omlaag', 'M12 18l7-9H5z'], ['right', 0, 'Rechts', 'M18 12L9 5v14z']]
      .map(([k, d, l, path]) => '<button type="button" tabindex="-1" class="kb-b kb-' + k + '" data-d="' + d + '" aria-label="' + l + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '" fill="currentColor" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg></button>').join('');
    wrap.appendChild(pad);
    if (!document.querySelector('style[data-game="' + ID + '"]')) {
      const st = document.createElement('style');
      st.dataset.game = ID;
      st.textContent = '.kb-wrap .kb-pad{display:none;grid-template-columns:repeat(3,64px);grid-template-rows:repeat(2,54px);gap:8px;justify-content:center;padding:12px 0 14px;background:var(--card2);border-top:1px solid var(--line)}' +
        '.kb-wrap.touch .kb-pad{display:grid}' +
        '.kb-wrap .kb-b{display:grid;place-items:center;border:0;border-radius:14px;background:var(--card);color:var(--ink);box-shadow:0 2px 0 var(--line),0 0 0 1px var(--line);touch-action:none;cursor:pointer;-webkit-tap-highlight-color:transparent;padding:0}' +
        '.kb-wrap .kb-b svg{width:22px;height:22px}' +
        '.kb-wrap .kb-b.on,.kb-wrap .kb-b:active{background:#2bb673;color:#fff;transform:translateY(1px);box-shadow:0 1px 0 var(--line)}' +
        '.kb-wrap .kb-up{grid-column:2;grid-row:1}.kb-wrap .kb-left{grid-column:1;grid-row:2}.kb-wrap .kb-down{grid-column:2;grid-row:2}.kb-wrap .kb-right{grid-column:3;grid-row:2}';
      document.head.appendChild(st);
    }
    el.appendChild(wrap);
    const g = canvas.getContext('2d');
    const bg = document.createElement('canvas');
    const bgc = bg.getContext('2d');

    /* ---------- layout ---------- */
    let cols = WIDE[0], rows = WIDE[1];
    let cssW = 0, cssH = 0, dpr = 1, cell = 20, bx = 0, by = 0, hud = 48;
    let pal = palette(false);

    /* ---------- state ---------- */
    let state = 'ready'; // ready | play | pause | dying | over
    let body = [], dir = 0, prevDir = 0, queue = [], grow = 0, prevTail = null, lastStepDir = 0;
    let food = null, waffle = null, obstacles = [], eaten = 0, gulp = null;
    let score = 0, best = ctx.best || 0, officeBest = 0;
    let acc = 0, t = 0, raf = 0, last = 0, overAt = 0, deadAt = 0, overInfo = null, finished = false;
    let parts = [], floats = [], pulses = [], shake = 0, flash = 0, banner = null, blinkAt = 2, deathCell = null;
    try { officeBest = ctx.officeBest() || 0; } catch { officeBest = 0; }

    function chooseDims() {
      const w = el.clientWidth || 640;
      [cols, rows] = w < 560 ? NARROW : WIDE;
    }
    function resetWorld() {
      chooseDims();
      const y = Math.floor(rows / 2), x = Math.floor(cols / 2) - 3;
      body = [[x, y], [x - 1, y], [x - 2, y], [x - 3, y], [x - 4, y]];
      dir = prevDir = lastStepDir = 0; queue = []; grow = 0; prevTail = [x - 5, y];
      score = 0; eaten = 0; obstacles = []; waffle = null; food = null; gulp = null;
      parts = []; floats = []; pulses = []; shake = 0; flash = 0; banner = null; overInfo = null; finished = false; deathCell = null;
      acc = 0;
      food = spawnFood();
      layout();
    }

    let layoutW = 0, prevLayoutW = 0, layoutAt = 0;
    function layout() {
      const w = Math.max(240, el.clientWidth || 640);
      if (w !== layoutW) { prevLayoutW = layoutW; layoutW = w; layoutAt = performance.now(); }
      const narrow = w < 560;
      const padX = narrow ? 8 : 14;
      hud = narrow ? 46 : 54;
      cell = Math.max(8, Math.floor((w - padX * 2) / cols));
      const bw = cell * cols;
      bx = Math.floor((w - bw) / 2);
      by = hud;
      cssW = w;
      cssH = by + cell * rows + bx;
      dpr = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.width = cssW + 'px'; // exact CSS size = backing store / dpr, so pixels stay crisp
      canvas.style.height = cssH + 'px';
      const touch = narrow || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
      wrap.classList.toggle('touch', !!touch);
      buildBg();
      draw();
    }
    function resize() {
      // A page scrollbar that appears/disappears because of our own height change makes the width
      // flip between two values forever. Detect the flip back to the width we just left and stay at
      // the smaller one (the canvas is centred, so the few spare pixels are invisible).
      const w = Math.max(240, el.clientWidth || 640);
      if (w === layoutW) return;
      if (w > layoutW && w === prevLayoutW && performance.now() - layoutAt < 800) return;
      if (state === 'ready' || state === 'over') {
        const before = cols;
        chooseDims();
        if (cols !== before) { resetWorld(); return; }
      }
      layout();
    }
    const ro = new ResizeObserver(() => resize());

    function checkTheme() {
      let dark = false;
      try {
        const m = getComputedStyle(el).backgroundColor.match(/\d+(\.\d+)?/g);
        if (m) dark = 0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2] < 110;
      } catch {}
      if (dark !== pal.dark) { pal = palette(dark); buildBg(); }
    }

    /* ---------- background (cached) ---------- */
    function buildBg() {
      bg.width = canvas.width; bg.height = canvas.height;
      const c = bgc;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      // desk edge / rim
      const rg = c.createLinearGradient(0, 0, 0, cssH);
      rg.addColorStop(0, pal.rimHi); rg.addColorStop(1, pal.rim);
      c.fillStyle = rg;
      c.fillRect(0, 0, cssW, cssH);
      // fine rim grain
      let seed = 7;
      const rr = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 1;
      for (let i = 0; i < 24; i++) { const y = rr() * cssH; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(cssW * 0.3, y + rr() * 6 - 3, cssW * 0.7, y + rr() * 6 - 3, cssW, y + rr() * 4 - 2); c.stroke(); }
      const bw = cell * cols, bh = cell * rows;
      // board drop shadow + bevel
      c.save();
      c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 10; c.shadowOffsetY = 3;
      c.fillStyle = pal.wood0;
      roundRect(c, bx, by, bw, bh, 6); c.fill();
      c.restore();
      c.save();
      roundRect(c, bx, by, bw, bh, 6); c.clip();
      const wg = c.createLinearGradient(bx, by, bx + bw, by + bh);
      wg.addColorStop(0, pal.wood0); wg.addColorStop(1, pal.wood1);
      c.fillStyle = wg; c.fillRect(bx, by, bw, bh);
      // planks
      seed = 12345;
      const plank = cell * 3.5;
      for (let py = by; py < by + bh; py += plank) {
        const tint = rr() * 0.08 - 0.04;
        c.fillStyle = tint > 0 ? 'rgba(255,240,220,' + tint + ')' : 'rgba(40,20,5,' + -tint + ')';
        c.fillRect(bx, py, bw, plank);
        // grain lines
        for (let i = 0; i < 9; i++) {
          const y0 = py + rr() * plank, amp = 1 + rr() * 3, ph = rr() * 6;
          c.strokeStyle = i % 3 ? pal.grain : pal.grainHi;
          c.lineWidth = 0.6 + rr() * 1.1;
          c.beginPath();
          for (let x = bx; x <= bx + bw + 8; x += 8) {
            const yy = y0 + Math.sin(x * 0.012 + ph) * amp + Math.sin(x * 0.045 + ph * 2) * 0.8;
            if (x === bx) c.moveTo(x, yy); else c.lineTo(x, yy);
          }
          c.stroke();
        }
        // a knot now and then
        if (rr() < 0.55) {
          const kx = bx + rr() * bw, ky = py + plank * (0.3 + rr() * 0.4), kr = cell * (0.25 + rr() * 0.25);
          for (let k = 3; k >= 1; k--) {
            c.strokeStyle = pal.grain; c.lineWidth = 1;
            c.beginPath(); c.ellipse(kx, ky, kr * k * 0.9, kr * k * 0.4, 0, 0, Math.PI * 2); c.stroke();
          }
          c.fillStyle = pal.grain; c.beginPath(); c.ellipse(kx, ky, kr * 0.6, kr * 0.28, 0, 0, Math.PI * 2); c.fill();
        }
        c.fillStyle = pal.seam; c.fillRect(bx, Math.round(py + plank) - 1, bw, 1.2);
      }
      // coffee ring stains
      seed = 99;
      for (let i = 0; i < 3; i++) {
        const x = bx + bw * (0.15 + rr() * 0.7), y = by + bh * (0.15 + rr() * 0.7), r = cell * (0.55 + rr() * 0.25);
        c.strokeStyle = pal.ring; c.lineWidth = cell * 0.08;
        c.beginPath(); c.arc(x, y, r, rr() * 2, rr() * 2 + Math.PI * 1.7); c.stroke();
        c.lineWidth = cell * 0.03; c.beginPath(); c.arc(x + 1, y, r * 0.9, 0, Math.PI * 2); c.stroke();
      }
      // faint grid
      c.strokeStyle = pal.grid; c.lineWidth = 1;
      c.beginPath();
      for (let x = 1; x < cols; x++) { const px = bx + x * cell + 0.5; c.moveTo(px, by); c.lineTo(px, by + bh); }
      for (let y = 1; y < rows; y++) { const py = by + y * cell + 0.5; c.moveTo(bx, py); c.lineTo(bx + bw, py); }
      c.stroke();
      // vignette + edge highlight
      const vg = c.createRadialGradient(bx + bw / 2, by + bh / 2, Math.min(bw, bh) * 0.35, bx + bw / 2, by + bh / 2, Math.max(bw, bh) * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, pal.vignette);
      c.fillStyle = vg; c.fillRect(bx, by, bw, bh);
      c.restore();
      c.strokeStyle = 'rgba(255,235,210,.28)'; c.lineWidth = 1.5;
      roundRect(c, bx - 0.75, by - 0.75, bw + 1.5, bh + 1.5, 7); c.stroke();
    }
    function roundRect(c, x, y, w, h, r) {
      c.beginPath();
      c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    }

    /* ---------- world helpers ---------- */
    const cx = (x) => bx + (x + 0.5) * cell, cy = (y) => by + (y + 0.5) * cell;
    const onBody = (x, y, skipTail) => { const L = body.length - (skipTail ? 1 : 0); for (let i = 0; i < L; i++) if (body[i][0] === x && body[i][1] === y) return true; return false; };
    const obstacleAt = (x, y) => obstacles.find((o) => o.cells.some(([a, b]) => a === x && b === y));
    function freeCell(x, y) {
      if (x < 0 || y < 0 || x >= cols || y >= rows) return false;
      if (onBody(x, y)) return false;
      if (obstacleAt(x, y)) return false;
      if (food && food.x === x && food.y === y) return false;
      if (waffle && waffle.x === x && waffle.y === y) return false;
      return true;
    }
    function randomFree(test) {
      const opts = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (freeCell(x, y) && (!test || test(x, y))) opts.push([x, y]);
      return opts.length ? opts[(Math.random() * opts.length) | 0] : null;
    }
    const headDist = (x, y) => Math.abs(x - body[0][0]) + Math.abs(y - body[0][1]);
    function spawnFood() {
      const c = randomFree((x, y) => headDist(x, y) > 2) || randomFree();
      return c ? { x: c[0], y: c[1], born: t, rot: rnd(-0.8, 0.8) } : null;
    }
    function spawnWaffle() {
      const c = randomFree((x, y) => headDist(x, y) > 3 && x > 0 && y > 0 && x < cols - 1 && y < rows - 1);
      if (c) waffle = { x: c[0], y: c[1], born: t };
    }
    function spawnObstacle() {
      const kinds = ['mug', 'stapler', 'notes'];
      const kind = kinds[(Math.random() * kinds.length) | 0];
      const [hx, hy] = body[0], [dx, dy] = DIRS[dir];
      const ok = (x, y) => {
        if (!freeCell(x, y) || x === 0 || y === 0 || x === cols - 1 || y === rows - 1) return false;
        if (headDist(x, y) < 4) return false;
        // not in the lane straight ahead of the head
        for (let k = 1; k <= 6; k++) if (hx + dx * k === x && hy + dy * k === y) return false;
        // keep obstacles apart so the desk never gets boxed in
        for (const o of obstacles) for (const [a, b] of o.cells) if (Math.abs(a - x) <= 1 && Math.abs(b - y) <= 1) return false;
        return true;
      };
      for (let tries = 0; tries < 60; tries++) {
        const c = randomFree(ok);
        if (!c) return;
        const cells = [c];
        let vertical = false;
        if (kind === 'stapler') {
          vertical = Math.random() < 0.5;
          const c2 = vertical ? [c[0], c[1] + 1] : [c[0] + 1, c[1]];
          if (!ok(c2[0], c2[1])) continue;
          cells.push(c2);
        }
        obstacles.push({ kind, cells, vertical, born: t, color: MUGS[(Math.random() * MUGS.length) | 0], rot: rnd(-0.25, 0.25) });
        return;
      }
    }

    /* ---------- input ---------- */
    function turn(d) {
      if (state === 'ready') { start(d); return; }
      if (state === 'pause') { resume(); }
      if (state !== 'play') return;
      const ref = queue.length ? queue[queue.length - 1] : dir;
      if (d === ref || (d + 2) % 4 === ref) return; // same or reverse
      if (queue.length < 2) queue.push(d);
    }
    function start(d) {
      if (state !== 'ready') return;
      state = 'play';
      acc = 0;
      last = performance.now();
      if (d !== undefined && d !== 2) { if (d !== dir) queue.push(d); }
      banner = { text: 'Daar gaan we!', at: t };
    }
    function pause() { if (state === 'play') state = 'pause'; }
    function resume() { if (state === 'pause') { state = 'play'; last = performance.now(); } }
    function action() {
      if (state === 'ready') start();
      else if (state === 'play') pause();
      else if (state === 'pause') resume();
      else if (state === 'over' && performance.now() - overAt > 450) { resetWorld(); state = 'ready'; }
    }
    function inGame() { return canvas.isConnected && !(P.isModalOpen && P.isModalOpen()); }
    const KEYMAP = { ArrowRight: 0, ArrowDown: 1, ArrowLeft: 2, ArrowUp: 3, d: 0, s: 1, a: 2, w: 3, D: 0, S: 1, A: 2, W: 3 };
    function onKey(e) {
      if (!inGame() || e.ctrlKey || e.metaKey || e.altKey) return;
      const a = document.activeElement;
      if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
      const onControl = a && a !== canvas && /^(BUTTON|A|SUMMARY)$/.test(a.tagName);
      const k = e.key;
      if (k in KEYMAP) {
        if (onControl && /^[wasdWASD]$/.test(k)) return;
        e.preventDefault();
        if (state === 'over') return;
        turn(KEYMAP[k]);
      } else if (k === ' ' || k === 'Spacebar' || (k === 'Enter' && !onControl)) {
        if (onControl && k === ' ') return;
        e.preventDefault();
        if (e.repeat) return;
        action();
      } else if ((k === 'p' || k === 'P' || k === 'Escape') && state === 'play') {
        pause();
      }
    }
    // swipe / tap on the canvas
    let sw = null;
    function onDown(e) {
      if (!inGame() || (e.pointerType === 'mouse' && e.button)) return;
      e.preventDefault();
      try { canvas.focus({ preventScroll: true }); } catch {}
      sw = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    }
    function onMove(e) {
      if (!sw || e.pointerId !== sw.id) return;
      const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      const th = Math.max(18, cell * 0.8);
      if (Math.abs(dx) < th && Math.abs(dy) < th) return;
      const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
      sw.x = e.clientX; sw.y = e.clientY; sw.moved = true;
      if (state === 'play' || state === 'ready' || state === 'pause') turn(d);
    }
    function onUp(e) {
      if (!sw || (e && e.pointerId !== sw.id)) return;
      const tap = !sw.moved;
      sw = null;
      if (tap && e && e.type === 'pointerup') {
        const r = canvas.getBoundingClientRect();
        const inHud = e.clientY - r.top < hud;
        if (state === 'play') { if (inHud) pause(); return; } // taps on the desk do nothing while playing (swipe to steer)
        action();
      }
    }
    function onPad(e) {
      const b = e.target.closest('[data-d]');
      if (!b || !inGame()) return;
      e.preventDefault();
      b.classList.add('on');
      setTimeout(() => b.classList.remove('on'), 120);
      if (state === 'over') { action(); return; }
      turn(+b.dataset.d);
    }
    function onBlur() { pause(); }
    function onVis() { if (document.hidden) pause(); }

    /* ---------- simulation ---------- */
    function step() {
      gulp = null;
      if (queue.length) dir = queue.shift();
      const [dx, dy] = DIRS[dir];
      const [hx, hy] = body[0];
      const nx = hx + dx, ny = hy + dy;
      const growing = grow > 0;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || onBody(nx, ny, !growing) || obstacleAt(nx, ny)) {
        die(nx, ny);
        return;
      }
      prevDir = lastStepDir;
      lastStepDir = dir;
      body.unshift([nx, ny]);
      if (growing) { grow--; prevTail = null; } else prevTail = body.pop();
      for (const p of pulses) p.i++;
      pulses = pulses.filter((p) => p.i < body.length);
      if (food && food.x === nx && food.y === ny) eat('bean');
      else if (waffle && waffle.x === nx && waffle.y === ny) eat('waffle');
    }
    function eat(kind) {
      const before = levelAt(score);
      const x = cx(body[0][0]), y = cy(body[0][1]);
      gulp = kind === 'bean' ? { kind, fd: food } : { kind, fd: waffle };
      if (kind === 'bean') {
        score += BEAN; grow += 1; eaten++;
        burst(x, y, ['#6b3d1e', '#a0622f', '#3e2210', '#d9a066'], 12);
        floats.push({ x, y, text: '+' + BEAN, life: 0.8, max: 0.8, big: false });
        food = spawnFood();
        if (eaten % 5 === 0 && !waffle) spawnWaffle();
      } else {
        score += WAFFLE; grow += 2;
        burst(x, y, ['#f5c04a', '#e09a2b', '#fff1b8', '#b86f1c'], 22);
        floats.push({ x, y, text: '+' + WAFFLE, life: 1.1, max: 1.1, big: true });
        waffle = null;
        if (!reduced) flash = 0.35;
      }
      pulses.push({ i: 0, gold: kind === 'waffle' });
      const lvl = levelAt(score);
      if (lvl > before) {
        banner = { text: 'Sneller! Niveau ' + lvl, at: t };
        const want = Math.min(7, lvl - 1);
        while (obstacles.length < want) { const n = obstacles.length; spawnObstacle(); if (obstacles.length === n) break; }
      }
      if (!food) die(body[0][0], body[0][1], true);
    }
    function burst(x, y, colors, n) {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, Math.PI * 2), v = rnd(40, 150) * (cell / 28);
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.35, 0.7), max: 0.7, r: rnd(1.2, 2.8) * (cell / 28), c: colors[(Math.random() * colors.length) | 0], kind: 'crumb' });
      }
    }
    function die(nx, ny, full) {
      if (state !== 'play') return;
      state = 'dying';
      deadAt = t;
      deathCell = [nx, ny];
      if (!reduced) { shake = 10; flash = 0.6; }
      const [hx, hy] = body[0];
      const ex = cx(hx) + (cx(nx) - cx(hx)) * 0.45, ey = cy(hy) + (cy(ny) - cy(hy)) * 0.45;
      for (let i = 0; i < 36; i++) {
        const a = rnd(0, Math.PI * 2), v = rnd(80, 320) * (cell / 28);
        parts.push({ x: ex, y: ey, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.25, 0.75), max: 0.75, r: rnd(1, 2.4) * (cell / 28), c: ['#fff6b0', '#ffd34d', '#ffffff', '#7fe8ff'][i % 4], kind: 'spark' });
      }
      for (let i = 0; i < 8; i++) parts.push({ x: ex, y: ey, vx: rnd(-30, 30), vy: rnd(-60, -20), life: rnd(0.8, 1.4), max: 1.4, r: rnd(4, 8) * (cell / 28), c: 'smoke', kind: 'smoke' });
      if (!finished) {
        finished = true;
        const prevBest = best;
        let res = null;
        try { res = ctx.finish({ score }); } catch (e) { console.error(e); }
        best = Math.max(best, score, res && res.best ? res.best : 0);
        overInfo = { score, best, record: res ? !!res.record && score > 0 : score > prevBest && score > 0, full: !!full };
      }
    }

    function update(dt) {
      t += dt;
      if (state === 'play') {
        const interval = 1 / speedAt(score);
        acc += dt;
        let guard = 0;
        while (acc >= interval && state === 'play' && guard++ < 4) { acc -= interval; step(); }
        if (waffle && t - waffle.born > WAFFLE_LIFE) {
          burst(cx(waffle.x), cy(waffle.y), ['#f5c04a', '#e09a2b'], 6);
          waffle = null;
        }
      } else if (state === 'dying') {
        if (t - deadAt > 0.95) { state = 'over'; overAt = performance.now(); }
      }
      for (const p of parts) {
        p.life -= dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.kind === 'crumb') { p.vx *= 0.9; p.vy *= 0.9; }
        else if (p.kind === 'spark') { p.vy += 380 * dt * (cell / 28); p.vx *= 0.97; }
        else { p.r += dt * 8; }
      }
      parts = parts.filter((p) => p.life > 0);
      if (parts.length > 260) parts.splice(0, parts.length - 260);
      for (const f of floats) { f.life -= dt; f.y -= dt * 34; }
      floats = floats.filter((f) => f.life > 0);
      shake = Math.max(0, shake - dt * 28);
      flash = Math.max(0, flash - dt * 1.6);
    }

    /* ---------- drawing ---------- */
    function cablePoints(f) {
      // interpolated centre-line from head to tail
      const pts = [];
      const moving = state === 'play' ? f : state === 'dying' || state === 'over' ? 1 : 1;
      const h = body[0], n1 = body[1] || body[0];
      pts.push([lerp(cx(n1[0]), cx(h[0]), moving), lerp(cy(n1[1]), cy(h[1]), moving)]);
      for (let i = 1; i < body.length; i++) pts.push([cx(body[i][0]), cy(body[i][1])]);
      if (prevTail && state === 'play') {
        const lt = body[body.length - 1];
        pts.push([lerp(cx(prevTail[0]), cx(lt[0]), moving), lerp(cy(prevTail[1]), cy(lt[1]), moving)]);
        // drop the duplicated last body point when fully arrived
      }
      // wobble
      const A = reduced ? 0 : cell * 0.035;
      for (let i = 1; i < pts.length - 1; i++) {
        pts[i][0] += A * Math.sin(t * 5 + i * 1.3);
        pts[i][1] += A * Math.cos(t * 4.3 + i * 1.1);
      }
      return pts;
    }
    function strokeCable(pts) {
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      if (pts.length === 2) { g.lineTo(pts[1][0], pts[1][1]); return; }
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
        g.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      const l = pts[pts.length - 1];
      g.lineTo(l[0], l[1]);
    }
    function drawCable(f) {
      const pts = cablePoints(f);
      g.lineCap = 'round'; g.lineJoin = 'round';
      const w = cell * 0.54;
      // shadow
      g.save();
      g.translate(cell * 0.06, cell * 0.12);
      g.strokeStyle = pal.shadow; g.lineWidth = w + 2;
      strokeCable(pts); g.stroke();
      g.restore();
      g.strokeStyle = CABLE.out; g.lineWidth = w + Math.max(2, cell * 0.08);
      strokeCable(pts); g.stroke();
      g.strokeStyle = CABLE.body; g.lineWidth = w;
      strokeCable(pts); g.stroke();
      // subtle ribbing every segment
      g.fillStyle = 'rgba(10,60,35,.25)';
      for (let i = 2; i < pts.length - 1; i++) { g.beginPath(); g.arc(pts[i][0], pts[i][1], w * 0.14, 0, Math.PI * 2); g.fill(); }
      // highlight
      g.save();
      g.translate(-cell * 0.06, -cell * 0.07);
      g.strokeStyle = CABLE.hi; g.lineWidth = Math.max(1.2, w * 0.22);
      strokeCable(pts); g.stroke();
      g.restore();
      // data pulses after eating
      for (const p of pulses) {
        const q = pts[Math.min(pts.length - 1, p.i + 1)];
        if (!q) continue;
        const gr = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], w * 0.75);
        gr.addColorStop(0, p.gold ? 'rgba(255,230,120,.95)' : 'rgba(220,255,235,.75)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(q[0], q[1], w * 0.75, 0, Math.PI * 2); g.fill();
      }
      // tail: cut end with copper strands
      const tl = pts[pts.length - 1], tp = pts[pts.length - 2] || tl;
      const ta = Math.atan2(tl[1] - tp[1], tl[0] - tp[0]);
      g.save();
      g.translate(tl[0], tl[1]); g.rotate(ta);
      g.strokeStyle = '#d98a3a'; g.lineWidth = Math.max(1, cell * 0.05);
      for (const s of [-0.1, 0, 0.1]) { g.beginPath(); g.moveTo(cell * 0.05, s * cell); g.lineTo(cell * (0.2 + Math.abs(s)), s * cell * 1.8); g.stroke(); }
      g.fillStyle = CABLE.out; g.beginPath(); g.arc(0, 0, w * 0.5, -Math.PI / 2, Math.PI / 2); g.fill();
      g.restore();
      // head
      const h = pts[0];
      const ang = state === 'play' ? lerpAngle(dirAngle(prevDir), dirAngle(lastStepDir), clamp(f * 1.6, 0, 1)) : dirAngle(lastStepDir);
      drawPlug(h[0], h[1], ang);
    }
    const dirAngle = (d) => [0, Math.PI / 2, Math.PI, -Math.PI / 2][d];
    function drawPlug(x, y, a) {
      const u = cell;
      g.save();
      g.translate(x, y); g.rotate(a); g.scale(1.18, 1.18);
      if (state === 'dying' && !reduced) g.translate(rnd(-1, 1) * u * 0.04, rnd(-1, 1) * u * 0.04);
      // shadow
      g.fillStyle = pal.shadow;
      roundRect(g, -u * 0.2 + u * 0.05, -u * 0.33 + u * 0.1, u * 0.76, u * 0.66, u * 0.12); g.fill();
      // strain relief
      g.fillStyle = CABLE.out;
      g.beginPath(); g.moveTo(-u * 0.42, -u * 0.2); g.lineTo(-u * 0.16, -u * 0.27); g.lineTo(-u * 0.16, u * 0.27); g.lineTo(-u * 0.42, u * 0.2); g.closePath(); g.fill();
      g.fillStyle = CABLE.mid;
      g.fillRect(-u * 0.36, -u * 0.17, u * 0.05, u * 0.34); g.fillRect(-u * 0.27, -u * 0.2, u * 0.05, u * 0.4);
      // metal connector
      const mg = g.createLinearGradient(0, -u * 0.2, 0, u * 0.2);
      mg.addColorStop(0, '#f4f6f8'); mg.addColorStop(0.5, '#b7bec8'); mg.addColorStop(1, '#8c95a2');
      g.fillStyle = mg;
      roundRect(g, u * 0.2, -u * 0.2, u * 0.34, u * 0.4, u * 0.04); g.fill();
      g.strokeStyle = 'rgba(40,50,60,.5)'; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#3b4350';
      g.fillRect(u * 0.3, -u * 0.12, u * 0.16, u * 0.07); g.fillRect(u * 0.3, u * 0.05, u * 0.16, u * 0.07);
      // housing
      const hg = g.createLinearGradient(0, -u * 0.3, 0, u * 0.3);
      hg.addColorStop(0, '#ffffff'); hg.addColorStop(1, '#d5dbe2');
      g.fillStyle = hg;
      roundRect(g, -u * 0.2, -u * 0.3, u * 0.44, u * 0.6, u * 0.12); g.fill();
      g.strokeStyle = CABLE.out; g.lineWidth = Math.max(1, u * 0.04); g.stroke();
      // face (eyes look forward)
      const dead = state === 'dying' || state === 'over';
      g.strokeStyle = '#1b2a22'; g.fillStyle = '#1b2a22'; g.lineWidth = Math.max(1, u * 0.045); g.lineCap = 'round';
      for (const s of [-1, 1]) {
        const ex = u * 0.07, ey = s * u * 0.12;
        if (dead) {
          const r = u * 0.05;
          g.beginPath(); g.moveTo(ex - r, ey - r); g.lineTo(ex + r, ey + r); g.moveTo(ex + r, ey - r); g.lineTo(ex - r, ey + r); g.stroke();
        } else if (t % blinkAt > blinkAt - 0.12) {
          g.beginPath(); g.moveTo(ex, ey - u * 0.05); g.lineTo(ex, ey + u * 0.05); g.stroke();
        } else {
          g.beginPath(); g.arc(ex, ey, u * 0.055, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + u * 0.02, ey - u * 0.02, u * 0.018, 0, Math.PI * 2); g.fill(); g.fillStyle = '#1b2a22';
        }
      }
      // little cheek
      g.fillStyle = 'rgba(43,182,115,.35)';
      g.beginPath(); g.arc(-u * 0.07, 0, u * 0.05, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    function drawBean(fd) {
      const x = cx(fd.x), y = cy(fd.y), u = cell;
      const age = t - fd.born;
      const pop = reduced ? 1 : ease(clamp(age / 0.3, 0, 1));
      const bob = reduced ? 0 : Math.sin(t * 3 + fd.x) * u * 0.03;
      g.save();
      g.fillStyle = pal.shadow;
      g.beginPath(); g.ellipse(x + u * 0.05, y + u * 0.16, u * 0.24 * pop, u * 0.1 * pop, 0, 0, Math.PI * 2); g.fill();
      g.translate(x, y + bob - u * 0.03); g.rotate(fd.rot); g.scale(pop, pop);
      const bgd = g.createRadialGradient(-u * 0.08, -u * 0.08, u * 0.02, 0, 0, u * 0.3);
      bgd.addColorStop(0, '#9a5a2c'); bgd.addColorStop(1, '#4a2812');
      g.fillStyle = bgd;
      g.beginPath(); g.ellipse(0, 0, u * 0.31, u * 0.23, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#2a1608'; g.lineWidth = Math.max(1, u * 0.05); g.lineCap = 'round';
      g.beginPath(); g.moveTo(-u * 0.23, u * 0.035); g.bezierCurveTo(-u * 0.08, -u * 0.09, u * 0.08, u * 0.09, u * 0.23, -u * 0.035); g.stroke();
      g.fillStyle = 'rgba(255,230,200,.35)';
      g.beginPath(); g.ellipse(-u * 0.09, -u * 0.1, u * 0.08, u * 0.035, -0.3, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    function drawWaffle(w) {
      const x = cx(w.x), y = cy(w.y), u = cell;
      const age = t - w.born, left = WAFFLE_LIFE - age;
      if (left < 1.5 && !reduced && Math.floor(age * 8) % 2) return drawRing(x, y, left);
      const pop = reduced ? 1 : ease(clamp(age / 0.35, 0, 1)) * (1 + 0.05 * Math.sin(t * 6));
      g.save();
      g.fillStyle = pal.shadow;
      g.beginPath(); g.ellipse(x + u * 0.05, y + u * 0.2, u * 0.36 * pop, u * 0.14 * pop, 0, 0, Math.PI * 2); g.fill();
      // glow
      const gl = g.createRadialGradient(x, y, u * 0.2, x, y, u * 0.75);
      gl.addColorStop(0, 'rgba(255,215,90,.45)'); gl.addColorStop(1, 'rgba(255,215,90,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(x, y, u * 0.75, 0, Math.PI * 2); g.fill();
      g.translate(x, y); g.scale(pop, pop); g.rotate(0.3);
      const r = u * 0.4;
      g.fillStyle = '#b8701f';
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
      const wg = g.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      wg.addColorStop(0, '#ffd77a'); wg.addColorStop(1, '#e09a2b');
      g.fillStyle = wg;
      g.beginPath(); g.arc(0, 0, r * 0.86, 0, Math.PI * 2); g.fill();
      g.save();
      g.beginPath(); g.arc(0, 0, r * 0.86, 0, Math.PI * 2); g.clip();
      g.strokeStyle = 'rgba(150,85,20,.75)'; g.lineWidth = Math.max(1, u * 0.04);
      for (let k = -3; k <= 3; k++) {
        g.beginPath(); g.moveTo(k * r * 0.32 - r, -r); g.lineTo(k * r * 0.32 + r, r); g.stroke();
        g.beginPath(); g.moveTo(k * r * 0.32 + r, -r); g.lineTo(k * r * 0.32 - r, r); g.stroke();
      }
      g.restore();
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.beginPath(); g.ellipse(-r * 0.35, -r * 0.4, r * 0.3, r * 0.12, -0.6, 0, Math.PI * 2); g.fill();
      g.restore();
      drawRing(x, y, left);
    }
    // the item just eaten shrinks into the plug while the head slides onto its cell
    function drawGulp(f) {
      const k = 1 - clamp(f * 1.25, 0, 1);
      if (k <= 0) return;
      const fd = gulp.fd, u = cell, x = cx(fd.x), y = cy(fd.y);
      g.save();
      g.translate(x, y); g.scale(k, k); g.translate(-x, -y);
      if (gulp.kind === 'bean') {
        g.translate(x, y); g.rotate(fd.rot || 0);
        g.fillStyle = '#6b3d1e';
        g.beginPath(); g.ellipse(0, 0, u * 0.31, u * 0.23, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#2a1608'; g.lineWidth = Math.max(1, u * 0.05);
        g.beginPath(); g.moveTo(-u * 0.23, u * 0.035); g.bezierCurveTo(-u * 0.08, -u * 0.09, u * 0.08, u * 0.09, u * 0.23, -u * 0.035); g.stroke();
      } else {
        g.fillStyle = '#e09a2b';
        g.beginPath(); g.arc(x, y, u * 0.38, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }
    function drawRing(x, y, left) {
      const u = cell, fr = clamp(left / WAFFLE_LIFE, 0, 1);
      g.save();
      g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = Math.max(2, u * 0.08);
      g.beginPath(); g.arc(x, y, u * (0.47 + 0.08 * fr), 0, Math.PI * 2); g.stroke();
      g.strokeStyle = fr < 0.25 ? '#ff6f5e' : '#ffd34d'; g.lineCap = 'round';
      g.beginPath(); g.arc(x, y, u * (0.47 + 0.08 * fr), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fr); g.stroke();
      g.restore();
    }
    function drawObstacle(o) {
      const u = cell;
      const age = t - o.born;
      const drop = reduced ? 1 : ease(clamp(age / 0.45, 0, 1));
      const xs = o.cells.map((c) => cx(c[0])), ys = o.cells.map((c) => cy(c[1]));
      const x = (Math.min(...xs) + Math.max(...xs)) / 2, y = (Math.min(...ys) + Math.max(...ys)) / 2;
      g.save();
      // warning ring while landing
      if (age < 0.9 && !reduced) {
        g.strokeStyle = 'rgba(255,90,60,' + (0.7 * (1 - age / 0.9)) + ')'; g.lineWidth = 2;
        g.beginPath(); g.arc(x, y, u * (0.6 + age), 0, Math.PI * 2); g.stroke();
      }
      const lift = (1 - drop) * u * 0.8;
      const sc = 1 + (1 - drop) * 0.35;
      // shadow
      g.fillStyle = pal.shadow;
      if (o.kind === 'stapler') {
        g.save(); g.translate(x + u * 0.08, y + u * 0.12); if (o.vertical) g.rotate(Math.PI / 2);
        roundRect(g, -u * 0.9, -u * 0.26, u * 1.8, u * 0.52, u * 0.2); g.fill(); g.restore();
      } else { g.beginPath(); g.ellipse(x + u * 0.08, y + u * 0.13, u * 0.4, u * 0.36, 0, 0, Math.PI * 2); g.fill(); }
      g.translate(x, y - lift); g.scale(sc * 1.12, sc * 1.12);
      if (o.kind === 'mug') {
        // handle
        g.fillStyle = o.color; g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1;
        roundRect(g, u * 0.22, -u * 0.09, u * 0.26, u * 0.18, u * 0.08); g.fill(); g.stroke();
        g.beginPath(); g.arc(0, 0, u * 0.38, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(0, 0, u * 0.38, Math.PI * 1.05, Math.PI * 1.6); g.arc(0, 0, u * 0.31, Math.PI * 1.6, Math.PI * 1.05, true); g.fill();
        g.fillStyle = '#4a2812'; g.beginPath(); g.arc(0, 0, u * 0.29, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#c98a55'; g.beginPath(); g.ellipse(-u * 0.04, -u * 0.03, u * 0.13, u * 0.08, 0.4, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(u * 0.08, -u * 0.12, u * 0.07, u * 0.03, -0.5, 0, Math.PI * 2); g.fill();
        // steam
        if (!reduced) {
          g.strokeStyle = pal.dark ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.6)'; g.lineWidth = Math.max(1, u * 0.05); g.lineCap = 'round';
          for (const s of [-1, 1]) {
            const ph = t * 2 + s;
            g.beginPath(); g.moveTo(s * u * 0.08, -u * 0.2);
            g.bezierCurveTo(s * u * 0.08 + Math.sin(ph) * u * 0.1, -u * 0.45, s * u * 0.08 - Math.sin(ph) * u * 0.1, -u * 0.55, s * u * 0.08, -u * 0.75);
            g.stroke();
          }
        }
      } else if (o.kind === 'stapler') {
        if (o.vertical) g.rotate(Math.PI / 2);
        g.fillStyle = '#2d3240'; roundRect(g, -u * 0.88, -u * 0.25, u * 1.76, u * 0.5, u * 0.2); g.fill();
        const sg = g.createLinearGradient(0, -u * 0.2, 0, u * 0.2);
        sg.addColorStop(0, '#ff7a5c'); sg.addColorStop(1, '#d4432c');
        g.fillStyle = sg; roundRect(g, -u * 0.8, -u * 0.18, u * 1.5, u * 0.36, u * 0.16); g.fill();
        g.fillStyle = '#c7ced8'; roundRect(g, u * 0.5, -u * 0.13, u * 0.32, u * 0.26, u * 0.07); g.fill();
        g.fillStyle = 'rgba(255,255,255,.35)'; roundRect(g, -u * 0.7, -u * 0.13, u * 1.1, u * 0.06, u * 0.03); g.fill();
        g.fillStyle = '#1c2029'; g.beginPath(); g.arc(-u * 0.62, 0, u * 0.06, 0, Math.PI * 2); g.fill();
      } else {
        // sticky-note pad
        g.rotate(o.rot);
        g.fillStyle = '#e0b92a'; g.fillRect(-u * 0.36, -u * 0.32, u * 0.72, u * 0.72);
        g.fillStyle = '#ffe066'; g.beginPath(); g.moveTo(-u * 0.38, -u * 0.38); g.lineTo(u * 0.38, -u * 0.38); g.lineTo(u * 0.38, u * 0.18); g.lineTo(u * 0.18, u * 0.38); g.lineTo(-u * 0.38, u * 0.38); g.closePath(); g.fill();
        g.fillStyle = '#f2c94c'; g.beginPath(); g.moveTo(u * 0.38, u * 0.18); g.lineTo(u * 0.18, u * 0.18); g.lineTo(u * 0.18, u * 0.38); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(120,90,20,.45)'; g.lineWidth = Math.max(1, u * 0.035); g.lineCap = 'round';
        for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-u * 0.24, -u * 0.18 + k * u * 0.16); g.lineTo(u * (k === 2 ? 0.02 : 0.22), -u * 0.18 + k * u * 0.16); g.stroke(); }
      }
      g.restore();
    }
    function drawParts() {
      for (const p of parts) {
        const a = clamp(p.life / p.max, 0, 1);
        if (p.kind === 'smoke') {
          g.fillStyle = 'rgba(120,120,130,' + 0.35 * a + ')';
          g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
        } else if (p.kind === 'spark') {
          g.strokeStyle = p.c; g.globalAlpha = a; g.lineWidth = p.r; g.lineCap = 'round';
          g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); g.stroke();
          g.globalAlpha = 1;
        } else {
          g.globalAlpha = a; g.fillStyle = p.c;
          g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
          g.globalAlpha = 1;
        }
      }
      for (const f of floats) {
        const a = clamp(f.life / f.max, 0, 1);
        g.globalAlpha = a;
        g.font = '700 ' + Math.round(cell * (f.big ? 0.8 : 0.55)) + 'px ' + FONT;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 3; g.strokeStyle = 'rgba(40,20,5,.6)'; g.strokeText(f.text, f.x, f.y - cell * 0.4);
        g.fillStyle = f.big ? '#ffd34d' : '#fff'; g.fillText(f.text, f.x, f.y - cell * 0.4);
        g.globalAlpha = 1;
      }
    }
    function drawSpark() {
      // crackling electric arc at the head while dying
      if (state !== 'dying' || reduced || !deathCell) return;
      const [hx, hy] = body[0];
      const x0 = cx(hx) + (cx(deathCell[0]) - cx(hx)) * 0.5, y0 = cy(hy) + (cy(deathCell[1]) - cy(hy)) * 0.5;
      g.save();
      g.strokeStyle = 'rgba(150,235,255,.9)'; g.lineWidth = 2; g.lineJoin = 'round';
      for (let k = 0; k < 3; k++) {
        g.beginPath(); g.moveTo(x0, y0);
        let x = x0, y = y0;
        const a = rnd(0, Math.PI * 2);
        for (let i = 0; i < 4; i++) { x += Math.cos(a) * cell * 0.25 + rnd(-1, 1) * cell * 0.15; y += Math.sin(a) * cell * 0.25 + rnd(-1, 1) * cell * 0.15; g.lineTo(x, y); }
        g.stroke();
      }
      const gl = g.createRadialGradient(x0, y0, 0, x0, y0, cell * 0.9);
      gl.addColorStop(0, 'rgba(255,255,220,.85)'); gl.addColorStop(1, 'rgba(255,255,220,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(x0, y0, cell * 0.9, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    function drawBeanIcon(x, y, s) {
      g.save(); g.translate(x, y); g.rotate(-0.5);
      g.fillStyle = '#7a4420'; g.beginPath(); g.ellipse(0, 0, s, s * 0.74, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#2a1608'; g.lineWidth = Math.max(1, s * 0.18); g.lineCap = 'round';
      g.beginPath(); g.moveTo(-s * 0.72, s * 0.1); g.bezierCurveTo(-s * 0.25, -s * 0.3, s * 0.25, s * 0.3, s * 0.72, -s * 0.1); g.stroke();
      g.restore();
    }
    function drawHud() {
      const narrow = cssW < 560;
      const y = hud / 2 + 1;
      g.textBaseline = 'middle';
      drawBeanIcon(bx + 12, y, narrow ? 8 : 9);
      g.fillStyle = pal.hud; g.textAlign = 'left';
      g.font = '700 ' + (narrow ? 24 : 28) + 'px ' + FONT;
      g.fillText(P.fmtNum(score), bx + 28, y);
      const sw = g.measureText(P.fmtNum(score)).width;
      g.font = '600 ' + (narrow ? 12 : 13) + 'px Inter, system-ui, sans-serif';
      g.fillStyle = pal.hudMuted;
      g.fillText('Niveau ' + levelAt(score), bx + 36 + sw, y + 2);
      g.textAlign = 'right';
      const touch = wrap.classList.contains('touch');
      let right = bx + cell * cols;
      if (touch) {
        // pause button for touch players
        const r = 15, px = right - r, py = y;
        g.fillStyle = 'rgba(255,248,239,.16)';
        g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fill();
        g.fillStyle = pal.hud;
        if (state === 'pause') { g.beginPath(); g.moveTo(px - 4, py - 6); g.lineTo(px + 6, py); g.lineTo(px - 4, py + 6); g.closePath(); g.fill(); }
        else { g.fillRect(px - 5, py - 6, 3.5, 12); g.fillRect(px + 1.5, py - 6, 3.5, 12); }
        right -= r * 2 + 10;
      }
      const ob = Math.max(officeBest, best);
      const two = ob > best;
      g.fillStyle = pal.hud;
      g.font = '700 ' + (narrow ? 15 : 17) + 'px ' + FONT;
      const bestTxt = 'Record ' + P.fmtNum(best);
      g.fillText(bestTxt, right, two ? y - 8 : y);
      const bw2 = g.measureText(bestTxt).width;
      if (two) {
        g.font = '600 ' + (narrow ? 11 : 12) + 'px Inter, system-ui, sans-serif'; g.fillStyle = pal.hudMuted;
        g.fillText('Kantoor ' + P.fmtNum(ob), right, y + 10);
      }
      // speed pips
      if (!narrow) {
        const sp = speedAt(score) - 7;
        for (let i = 0; i < 8; i++) {
          g.fillStyle = i < sp ? '#ffd34d' : 'rgba(255,248,239,.22)';
          roundRect(g, right - bw2 - 20 - (8 - i) * 9, y - 5, 6, 10, 2); g.fill();
        }
      }
    }
    function panel(lines, opts = {}) {
      const w = Math.min(cssW - 32, opts.w || 380);
      const lh = lines.reduce((s, l) => s + l.h, 0);
      const h = lh + 34;
      const x = (cssW - w) / 2, y = opts.top ? Math.max(by + 12, by + cell * rows * 0.3 - h / 2) : by + (cell * rows - h) / 2;
      g.save();
      g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 24; g.shadowOffsetY = 8;
      g.fillStyle = pal.panel;
      roundRect(g, x, y, w, h, 18); g.fill();
      g.restore();
      let yy = y + 17;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const l of lines) {
        if (l.pill) {
          g.font = l.font;
          const tw = g.measureText(l.text).width + 28;
          g.fillStyle = l.pill;
          roundRect(g, cssW / 2 - tw / 2, yy + l.h / 2 - 15, tw, 30, 15); g.fill();
          g.fillStyle = l.color; g.fillText(l.text, cssW / 2, yy + l.h / 2 + 1);
        } else {
          g.font = l.font; g.fillStyle = l.color;
          g.fillText(l.text, cssW / 2, yy + l.h / 2);
        }
        yy += l.h;
      }
    }
    function drawOverlay() {
      const narrow = cssW < 560;
      const touch = wrap.classList.contains('touch');
      if (state === 'ready') {
        panel([
          { text: 'Kabel', font: '700 ' + (narrow ? 30 : 36) + 'px ' + FONT, color: pal.panelInk, h: narrow ? 40 : 46 },
          { text: 'Eet koffiebonen, groei, en blijf op het bureau.', font: '500 ' + (narrow ? 13 : 15) + 'px Inter, system-ui, sans-serif', color: pal.muted, h: 26 },
          { text: touch ? 'Veeg of gebruik de pijltjes eronder' : 'Pijltjes of WASD · spatie = pauze', font: '500 ' + (narrow ? 13 : 14) + 'px Inter, system-ui, sans-serif', color: pal.muted, h: 26 },
          { text: 'Tik of druk op spatie om te starten', font: '700 ' + (narrow ? 14 : 15) + 'px Inter, system-ui, sans-serif', color: '#fff', pill: CABLE.body, h: 46 },
        ], { w: 420, top: true });
      } else if (state === 'pause') {
        panel([
          { text: 'Gepauzeerd', font: '700 ' + (narrow ? 28 : 32) + 'px ' + FONT, color: pal.panelInk, h: 44 },
          { text: 'Score ' + P.fmtNum(score), font: '600 15px Inter, system-ui, sans-serif', color: pal.muted, h: 26 },
          { text: 'Tik of druk op spatie om verder te gaan', font: '700 ' + (narrow ? 13 : 15) + 'px Inter, system-ui, sans-serif', color: '#fff', pill: CABLE.body, h: 46 },
        ]);
      } else if (state === 'over' && overInfo) {
        const lines = [
          { text: overInfo.full ? 'Bureau vol!' : 'Kortsluiting!', font: '700 ' + (narrow ? 26 : 30) + 'px ' + FONT, color: pal.panelInk, h: 40 },
          { text: P.fmtNum(overInfo.score), font: '700 ' + (narrow ? 46 : 54) + 'px ' + FONT, color: pal.accent, h: narrow ? 54 : 62 },
        ];
        if (overInfo.record) lines.push({ text: 'Nieuw record!', font: '700 14px Inter, system-ui, sans-serif', color: '#15161b', pill: '#ffc928', h: 38 });
        else lines.push({ text: 'Record ' + P.fmtNum(overInfo.best), font: '600 15px Inter, system-ui, sans-serif', color: pal.muted, h: 28 });
        lines.push({ text: 'Opnieuw', font: '700 15px Inter, system-ui, sans-serif', color: '#fff', pill: CABLE.body, h: 46 });
        lines.push({ text: 'tik, spatie of enter', font: '500 12px Inter, system-ui, sans-serif', color: pal.muted, h: 18 });
        panel(lines, { w: 320 });
      }
      if (banner && state === 'play') {
        const age = t - banner.at;
        if (age > 1.4) banner = null;
        else {
          const a = age < 0.2 ? age / 0.2 : age > 1.1 ? (1.4 - age) / 0.3 : 1;
          g.globalAlpha = clamp(a, 0, 1);
          g.font = '700 ' + (narrow ? 18 : 22) + 'px ' + FONT;
          g.textAlign = 'center'; g.textBaseline = 'middle';
          const tw = g.measureText(banner.text).width + 30;
          g.fillStyle = 'rgba(20,30,25,.72)';
          roundRect(g, cssW / 2 - tw / 2, by + 14, tw, 34, 17); g.fill();
          g.fillStyle = '#fff'; g.fillText(banner.text, cssW / 2, by + 31);
          g.globalAlpha = 1;
        }
      }
    }

    function draw() {
      if (!cssW) return;
      const f = state === 'play' ? clamp(acc * speedAt(score), 0, 1) : 1;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      let sx = 0, sy = 0;
      if (shake > 0 && !reduced) { sx = rnd(-shake, shake); sy = rnd(-shake, shake); }
      g.setTransform(1, 0, 0, 1, Math.round(sx * dpr), Math.round(sy * dpr));
      g.drawImage(bg, 0, 0);
      g.setTransform(dpr, 0, 0, dpr, sx * dpr, sy * dpr);
      for (const o of obstacles) drawObstacle(o);
      if (food) drawBean(food);
      if (waffle) drawWaffle(waffle);
      if (gulp && gulp.fd && state === 'play') drawGulp(f);
      if (body.length) drawCable(f);
      drawSpark();
      drawParts();
      if (flash > 0) {
        g.fillStyle = 'rgba(255,250,220,' + flash * 0.5 + ')';
        g.fillRect(bx, by, cell * cols, cell * rows);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawHud();
      if (state !== 'play' && state !== 'dying') {
        g.fillStyle = pal.dark ? 'rgba(10,8,6,.35)' : 'rgba(40,25,10,.18)';
        g.fillRect(bx, by, cell * cols, cell * rows);
      }
      drawOverlay();
    }

    let themeT = 0, modalWas = false;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      themeT += dt;
      if (themeT > 1) {
        themeT = 0;
        checkTheme();
        if (Math.min(3, window.devicePixelRatio || 1) !== dpr) layout(); // moved to a screen with another pixel density
        if (state !== 'play') { try { officeBest = ctx.officeBest() || 0; } catch {} }
      }
      // pause when the hub opens a dialog mid-game
      const modal = !!(P.isModalOpen && P.isModalOpen());
      if (state === 'play' && modal) pause();
      if (modalWas && !modal && canvas.isConnected) {
        const a = document.activeElement;
        if (!a || a === document.body || (a.tagName === 'BUTTON' && !a.closest('.kb-wrap'))) try { canvas.focus({ preventScroll: true }); } catch {}
      }
      modalWas = modal;
      update(state === 'pause' ? 0 : dt);
      draw();
    }

    /* ---------- go ---------- */
    checkTheme();
    resetWorld();
    ro.observe(el);
    window.addEventListener('keydown', onKey);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    pad.addEventListener('pointerdown', onPad);
    pad.addEventListener('contextmenu', (e) => e.preventDefault());
    last = performance.now();
    raf = requestAnimationFrame(frame);

    // test hooks (not used by the hub)
    wrap._kabel = {
      get state() { return state; }, get score() { return score; }, get body() { return body.map((c) => c.slice()); },
      get dir() { return dir; }, get queue() { return queue.slice(); }, get dims() { return [cols, rows]; }, get food() { return food && { x: food.x, y: food.y }; },
      get obstacles() { return obstacles.map((o) => o.cells); }, get waffle() { return waffle && { x: waffle.x, y: waffle.y }; },
      setScore(s) { score = s; }, placeFood(x, y) { if (food) { food.x = x; food.y = y; } }, spawnObstacle, speed: () => speedAt(score), cell: () => cell,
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

  P.register({
    id: ID,
    name: 'Kabel',
    kind: 'arcade',
    tagline: 'Stuur de kabel over je bureau en snoep koffiebonen.',
    color: '#2bb673',
    icon: ICON,
    howTo: '<p>Jij bent een hongerige <b>netwerkkabel</b> op je bureau. Eet <b>koffiebonen</b> (+10) om langer te worden. Elke vijfde boon verschijnt er even een gouden <b>stroopwafel</b> (+50): pak hem voor de ring om is!</p>' +
      '<ul><li><b>Toetsenbord:</b> pijltjes of WASD om te sturen, spatie om te pauzeren.</li>' +
      '<li><b>Touch:</b> veeg over het bureau of gebruik de pijltjes onder het spel.</li>' +
      '<li>Niet van de <b>bureaurand</b> af, niet in je eigen kabel en niet tegen mokken, nietmachines of memoblokjes (vanaf niveau 2).</li>' +
      '<li>Elke 50 punten ga je sneller.</li></ul>',
    mount,
  });
})();
