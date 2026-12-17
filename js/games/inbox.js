/* Pauze — Inbox Zero: kaats de proppen papier tegen je e-mails tot je inbox leeg is. */
(() => {
  const P = window.Pauze;
  const ID = 'inbox';

  /* ---------- tuning (world units, seconds) ---------- */
  const DT = 1 / 240;               // fixed physics step: same at 60/120/144 Hz
  const MAX_ANGLE = 62 * Math.PI / 180;
  const MIN_VY = 0.3;               // minimum |vy| as a fraction of speed (no endless horizontal loops)
  const PU_FALL = 150;
  const WIDE_T = 10, SLOW_T = 8, STICKY_T = 12, STICK_AUTO = 2.5;
  const LEVEL_BANNER = 1.9;

  const CSS = `.ar-inbox{position:relative;width:100%;line-height:0;user-select:none;-webkit-user-select:none}
.ar-inbox canvas{display:block;width:100%;touch-action:none;outline:none;cursor:none;-webkit-tap-highlight-color:transparent}
.ar-inbox canvas.idle{cursor:pointer}
.ar-inbox canvas.idle:focus-visible{box-shadow:inset 0 0 0 3px var(--sun)}`;
  function injectCss() {
    if (document.querySelector('style[data-game="' + ID + '"]')) return;
    const s = document.createElement('style');
    s.dataset.game = ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ---------- helpers ---------- */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const FONT = 'Fredoka, Inter, system-ui, sans-serif';
  function rr(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  /** Swept point vs. axis-aligned box (box already grown by the ball radius). Returns {t, nx, ny} for 0<=t<=1 or null. */
  function sweep(x, y, dx, dy, l, t, r, b) {
    let tmin = -Infinity, tmax = Infinity, nx = 0, ny = 0;
    if (dx === 0) { if (x < l || x > r) return null; }
    else {
      let t1 = (l - x) / dx, t2 = (r - x) / dx;
      const n = dx > 0 ? -1 : 1;
      if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
      if (t1 > tmin) { tmin = t1; nx = n; ny = 0; }
      if (t2 < tmax) tmax = t2;
    }
    if (dy === 0) { if (y < t || y > b) return null; }
    else {
      let t1 = (t - y) / dy, t2 = (b - y) / dy;
      const n = dy > 0 ? -1 : 1;
      if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
      if (t1 > tmin) { tmin = t1; nx = 0; ny = n; }
      if (t2 < tmax) tmax = t2;
    }
    if (tmax < tmin || tmin > 1 || tmin < 0) return null;
    return { t: tmin, nx, ny };
  }

  /* =========================================================
     Level layouts: pattern families → mask → brick types
     ========================================================= */
  const SHAPES = [
    ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'],                      // heart
    ['XXXXXXX', 'XX...XX', 'X.X.X.X', 'X..X..X', 'X.....X', 'XXXXXXX'],                      // envelope
    ['.XXXXX.', 'X.....X', 'X.XXX.X', 'X.X.X.X', 'X.XXXXX', 'X......', '.XXXXX.'],           // @
    ['..X.X..', '.X.X...', 'XXXXXX.', 'XXXXX.X', 'XXXXX.X', 'XXXXXX.', '.XXXX..'],           // coffee
    ['......X', '.....XX', 'X...XX.', 'XX.XX..', '.XXX...', '..X....'],                      // check
    ['...X...', '..XXX..', '.XXXXX.', 'XXXXXXX', '..XXX..', '..XXX..', '..XXX..'],           // arrow
    ['X.....X', '.X...X.', '..X.X..', '...X...', '..X.X..', '.X...X.', 'X.....X'],           // cross
    ['XXX.XXX', 'X.X.X.X', 'XXX.XXX', '.......', 'XXX.XXX', 'X.X.X.X', 'XXX.XXX'],           // windows
    ['..XXX..', '.X...X.', 'X.X.X.X', 'X.....X', 'X.XXX.X', '.X...X.', '..XXX..'],           // smiley
    ['X.X.X.X', '.X.X.X.', 'XXXXXXX', 'XXXXXXX', '.X.X.X.', 'X.X.X.X'],                      // zipper
  ];
  const FAMILIES = ['mosaic', 'pyramid', 'wave', 'shape', 'checker', 'noise', 'frames', 'diamond', 'columns', 'stairs'];

  function makeLayout(level, cols, maxRows, rnd, openSides) {
    const R = Math.min(maxRows, 4 + Math.ceil(level * 0.75));
    const C = cols;
    const m = Array.from({ length: R }, () => Array(C).fill(false));
    const set = (r, c, v = true) => { if (r >= 0 && r < R && c >= 0 && c < C) m[r][c] = v; };
    const mirror = () => { for (let r = 0; r < R; r++) for (let c = 0; c < C / 2; c++) m[r][C - 1 - c] = m[r][c]; };
    const fam = level === 1 ? 'mosaic' : FAMILIES[Math.floor(rnd() * FAMILIES.length)];
    if (fam === 'mosaic') {
      const p = 0.55 + rnd() * 0.3;
      for (let r = 0; r < R; r++) for (let c = 0; c < Math.ceil(C / 2); c++) set(r, c, rnd() < p || r === 0);
      mirror();
      if (level === 1) for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) set(r, c, true);
    } else if (fam === 'pyramid') {
      const inv = rnd() < 0.4;
      for (let r = 0; r < R; r++) {
        const k = inv ? r : R - 1 - r;
        const half = Math.round((C / 2) * (1 - k / (R + 0.6)));
        for (let c = 0; c < C; c++) set(r, c, Math.abs(c - (C - 1) / 2) < half + 0.01);
      }
    } else if (fam === 'wave') {
      const f = 0.5 + rnd() * 0.9, ph = rnd() * 6.28, thick = 2 + Math.floor(rnd() * 2);
      for (let c = 0; c < C; c++) {
        const mid = (R - 1) / 2 + Math.sin(c * f + ph) * (R - thick) / 2;
        for (let r = 0; r < R; r++) set(r, c, Math.abs(r - mid) <= thick / 2 + 0.2);
      }
      if (rnd() < 0.5) for (let c = 0; c < C; c++) set(0, c, true);
    } else if (fam === 'shape') {
      const sh = SHAPES[Math.floor(rnd() * SHAPES.length)];
      const sw = sh[0].length, shh = sh.length;
      const wC = Math.min(C, Math.max(sw, C - (rnd() < 0.5 ? 0 : 2)));
      const c0 = Math.floor((C - wC) / 2);
      for (let r = 0; r < R; r++) for (let c = 0; c < wC; c++) {
        const ch = sh[Math.min(shh - 1, Math.floor(r * shh / R))][Math.min(sw - 1, Math.floor(c * sw / wC))];
        set(r, c0 + c, ch === 'X');
      }
    } else if (fam === 'checker') {
      const s = rnd() < 0.5 ? 1 : 2, off = rnd() < 0.5 ? 0 : 1;
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) set(r, c, (Math.floor(r / s) + Math.floor(c / s) + off) % 2 === 0);
      if (C % 2 === 0) mirror();
    } else if (fam === 'noise') {
      const p = 0.5 + rnd() * 0.25, both = rnd() < 0.5;
      for (let r = 0; r < (both ? Math.ceil(R / 2) : R); r++) for (let c = 0; c < Math.ceil(C / 2); c++) set(r, c, rnd() < p);
      mirror();
      if (both) for (let r = 0; r < Math.floor(R / 2); r++) for (let c = 0; c < C; c++) m[R - 1 - r][c] = m[r][c];
    } else if (fam === 'frames') {
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const d = Math.min(r, c, R - 1 - r, C - 1 - c);
        set(r, c, d % 2 === 0);
      }
    } else if (fam === 'diamond') {
      const cy = (R - 1) / 2, cx = (C - 1) / 2, hollow = rnd() < 0.5;
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const d = Math.abs(r - cy) / (R / 2) + Math.abs(c - cx) / (C / 2);
        set(r, c, d <= 1.02 && (!hollow || d > 0.45));
      }
    } else if (fam === 'columns') {
      const w = 1 + Math.floor(rnd() * 2), gap = 1;
      for (let c = 0; c < C; c++) {
        const on = Math.floor(c / (w + gap)) * (w + gap) + w > c;
        for (let r = 0; r < R; r++) set(r, c, on);
      }
      mirror();
      for (let c = 0; c < C; c++) set(0, c, true);
    } else if (fam === 'stairs') {
      const steps = 2 + Math.floor(rnd() * 2);
      for (let r = 0; r < R; r++) for (let c = 0; c < Math.ceil(C / 2); c++) set(r, c, (Math.floor(c / steps) + r) % 3 !== 2);
      mirror();
    }
    // make sure there is enough to do
    let n = 0;
    for (const row of m) for (const v of row) if (v) n++;
    if (n < C * 2) for (let c = 0; c < C; c++) { set(0, c); set(1, c); }

    // brick types, symmetric left/right
    const pU = Math.min(0.36, 0.04 + 0.035 * (level - 1));
    const pS = level < 3 ? 0 : Math.min(0.16, 0.03 + 0.018 * (level - 3));
    const pL = 0.09;
    const types = Array.from({ length: R }, () => Array(C).fill(null));
    for (let r = 0; r < R; r++) for (let c = 0; c < Math.ceil(C / 2); c++) {
      if (!m[r][c]) continue;
      const x = rnd();
      let t = 'n';
      if (x < pS && r < R - 1) t = 's';
      else if (x < pS + pU) t = 'u';
      else if (x < pS + pU + pL) t = 'l';
      types[r][c] = t;
      if (m[r][C - 1 - c]) types[r][C - 1 - c] = t;
    }
    // no orthogonally adjacent spam blockers
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      if (types[r][c] !== 's') continue;
      if ((r > 0 && types[r - 1][c] === 's') || (c > 0 && types[r][c - 1] === 's')) types[r][c] = 'n';
    }
    // every breakable brick must be reachable through non-spam cells (breakables open up when hit).
    // The ball enters the grid from below; with wide side margins it can also go around (sides and top gap).
    const seen = Array.from({ length: R }, () => Array(C).fill(false));
    const q = [];
    const seed = (r, c) => { if (!seen[r][c] && types[r][c] !== 's') { seen[r][c] = true; q.push([r, c]); } };
    for (let c = 0; c < C; c++) seed(R - 1, c);
    if (openSides) { for (let r = 0; r < R; r++) { seed(r, 0); seed(r, C - 1); } for (let c = 0; c < C; c++) seed(0, c); }
    while (q.length) {
      const [r, c] = q.pop();
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = r + dr, b = c + dc;
        if (a >= 0 && b >= 0 && a < R && b < C) seed(a, b);
      }
    }
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (types[r][c] && types[r][c] !== 's' && !seen[r][c]) types[r][c] = null;
    // at least one breakable brick
    if (!types.some((row) => row.some((t) => t && t !== 's'))) types[R - 1][0] = 'n';
    return { rows: R, cols: C, types, family: fam };
  }

  /* =========================================================
     Palettes
     ========================================================= */
  const PAL = {
    light: {
      bg0: '#f3efe6', bg1: '#e9e3d6', line: 'rgba(60,50,30,.07)', far: 'rgba(224,69,123,.10)',
      paper: '#fffdf8', paperEdge: '#d8cfbf', flap: 'rgba(80,60,30,.22)', ink: '#2b2733',
      hud: '#2b2733', hudSub: '#7a7466', hudBar: 'rgba(255,255,255,.72)', hudLine: 'rgba(60,50,30,.12)',
      spam: '#b9b4aa', spamInk: '#6d685f', shadow: 'rgba(40,30,10,.16)',
      laptop: '#3a3d48', laptop2: '#2a2c35', key: '#cfd3dc', overlay: 'rgba(243,239,230,.86)', text: '#2b2733',
    },
    dark: {
      bg0: '#171a24', bg1: '#10121a', line: 'rgba(255,255,255,.05)', far: 'rgba(224,69,123,.16)',
      paper: '#f3efe6', paperEdge: '#9b9384', flap: 'rgba(60,45,20,.3)', ink: '#2b2733',
      hud: '#eef0f6', hudSub: '#9ca2b2', hudBar: 'rgba(25,28,38,.85)', hudLine: 'rgba(255,255,255,.08)',
      spam: '#5c6070', spamInk: '#c7cad3', shadow: 'rgba(0,0,0,.45)',
      laptop: '#c9ccd6', laptop2: '#9a9eab', key: '#3b3f4c', overlay: 'rgba(16,18,26,.84)', text: '#eef0f6',
    },
  };
  const LABELS = ['#2f80ed', '#13a88a', '#7b5cff', '#ff8a3d', '#1fb6c9', '#e0457b'];
  const URGENT = '#e5372b', NEWS = '#f2b705';

  /* =========================================================
     Mount
     ========================================================= */
  function mount(el, ctx) {
    injectCss();
    el.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'ar-inbox';
    const cv = document.createElement('canvas');
    cv.tabIndex = 0;
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', 'Inbox Zero: beweeg je laptop met muis, vinger of de pijltjestoetsen. Spatie of tik om de prop te lanceren, P of Escape om te pauzeren.');
    wrap.appendChild(cv);
    el.appendChild(wrap);
    const c = cv.getContext('2d');
    const reduced = P.reducedMotion();

    /* ---------- world / view ---------- */
    let W = 800, H = 600, narrow = false, scale = 1, dpr = 1, cssW = 0;
    let G = null; // geometry
    function geom() {
      return narrow
        ? { cols: 8, maxRows: 11, side: 12, gap: 4, bh: 24, top: 52, area: 52 + 26, padY: H - 50, padH: 15, padW: 100, ballR: 8, speed: 410 }
        : { cols: 12, maxRows: 9, side: 20, gap: 5, bh: 25, top: 48, area: 48 + 24, padY: H - 48, padH: 15, padW: 120, ballR: 8, speed: 385 };
    }
    function chooseWorld(force) {
      const w = Math.max(1, Math.round(el.clientWidth || wrap.clientWidth || 320));
      const nar = w < 560;
      if (force || (mode !== 'play' && mode !== 'pause') || nar === narrow) {
        if (nar !== narrow || !G || force) {
          narrow = nar;
          W = narrow ? 480 : 800;
          H = narrow ? 640 : 600;
          G = geom();
          if (S) { S.pad.x = W / 2; S.pad.y = G.padY; buildBricks(); }
        }
      }
    }
    function resize() {
      chooseWorld(false);
      const w = Math.max(1, Math.round(el.clientWidth || wrap.clientWidth || 320));
      cssW = w;
      const cssH = Math.round(w * H / W);
      dpr = Math.min(3, window.devicePixelRatio || 1);
      scale = w / W;
      cv.style.height = cssH + 'px';
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(cssH * dpr);
      render();
    }

    /* ---------- state ---------- */
    let mode = 'ready'; // ready | play | pause | over
    let S = null;
    let result = null, officeBest = 0, bestAtStart = 0;
    let themeDark = false, themeT = 0, time = 0;
    const keys = { left: false, right: false };

    function fresh(level = 1) {
      return {
        level, score: 0, lives: 3, combo: 0, comboT: 0,
        pad: { x: W / 2, y: G.padY, w: G.padW, vx: 0, prevX: W / 2, squash: 0, glow: 0 },
        balls: [], bricks: [], pus: [], parts: [], pops: [],
        wideT: 0, slowT: 0, stickyT: 0,
        serve: true, serveT: 0, banner: 0, bannerText: '', bannerSub: '', clearing: false,
        shake: 0, overT: 0, family: '', flash: 0, deadT: 0,
      };
    }
    function layoutRnd() { return Math.random; }
    function buildBricks() {
      const L = makeLayout(S.level, G.cols, G.maxRows, layoutRnd(), !narrow);
      S.family = L.family;
      const bw = (W - 2 * G.side - (G.cols - 1) * G.gap) / G.cols;
      S.bw = bw;
      S.bricks = [];
      for (let r = 0; r < L.rows; r++) for (let col = 0; col < L.cols; col++) {
        const t = L.types[r][col];
        if (!t) continue;
        S.bricks.push({
          x: G.side + col * (bw + G.gap), y: G.area + r * (G.bh + G.gap), w: bw, h: G.bh, type: t,
          hp: t === 'u' ? 2 : t === 's' ? Infinity : 1, label: LABELS[(r * 7 + Math.min(col, L.cols - 1 - col) * 3) % LABELS.length],
          flash: 0, wob: 0, appear: (r * 0.05 + Math.abs(col - (L.cols - 1) / 2) * 0.03), seed: (r * 31 + col * 17) % 97,
        });
      }
    }
    const breakableLeft = () => S.bricks.reduce((n, b) => n + (b.type !== 's' ? 1 : 0), 0);
    function speedFor() {
      const lv = Math.min(1.75, 1 + 0.065 * (S.level - 1));
      return G.speed * lv * (S.slowT > 0 ? 0.64 : 1);
    }
    function newServeBall() {
      S.balls = [{ x: S.pad.x, y: S.pad.y - G.padH / 2 - G.ballR - 0.5, vx: 0, vy: 0, stuck: 0, rot: Math.random() * 6, spin: 0, trail: [] }];
      S.serve = true;
      S.serveT = 0;
    }
    function launch(ball, off) {
      const a = (off == null ? (Math.random() * 2 - 1) * 0.35 : off * MAX_ANGLE * 0.85);
      const s = speedFor();
      ball.vx = Math.sin(a) * s;
      ball.vy = -Math.cos(a) * s;
      ball.stuck = null;
      ball.spin = (Math.random() * 2 - 1) * 4;
    }

    function checkTheme() {
      const a = document.documentElement.getAttribute('data-theme');
      let d = a === 'dark';
      if (a !== 'dark' && a !== 'light') { try { d = matchMedia('(prefers-color-scheme: dark)').matches; } catch {} }
      themeDark = d;
    }
    checkTheme();
    chooseWorld(true);
    S = fresh(1);
    buildBricks();
    newServeBall();

    /* ---------- game flow ---------- */
    function start() {
      officeBest = ctx.officeBest ? +ctx.officeBest() || 0 : 0;
      bestAtStart = ctx.best || 0;
      chooseWorld(true);
      S = fresh(1);
      buildBricks();
      newServeBall();
      result = null;
      mode = 'play';
      cv.classList.remove('idle');
      grabFocus();
      bannerShow('Level 1', 'Werk je inbox weg!', 1.3);
    }
    // Take focus away from hub buttons (e.g. "Uitleg" after its dialog closed) so Enter/Space keep driving the game.
    function grabFocus() {
      const a = document.activeElement;
      if (a !== cv && cv.isConnected && !P.isModalOpen() && !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) try { cv.focus({ preventScroll: true }); } catch {}
    }
    function pause() { if (mode === 'play') { mode = 'pause'; keys.left = keys.right = false; cv.classList.add('idle'); } }
    function resume() { if (mode === 'pause') { mode = 'play'; cv.classList.remove('idle'); last = performance.now(); grabFocus(); } }
    function gameOver() {
      mode = 'over';
      S.overT = 0;
      cv.classList.add('idle');
      grabFocus();
      try { result = ctx.finish({ score: Math.floor(S.score) }) || null; } catch (e) { console.error(e); result = null; }
    }
    function bannerShow(t, sub, dur) { S.bannerText = t; S.bannerSub = sub || ''; S.banner = dur; S.bannerDur = dur; }
    function addScore(base, x, y) {
      const mult = 1 + Math.min(6, Math.floor(S.combo / 4)) * 0.5;
      const pts = Math.round(base * mult);
      S.score += pts;
      if (x != null) S.pops.push({ x, y, t: 0, txt: '+' + pts, big: mult > 1 });
      return pts;
    }
    function action() {
      // Space / tap: start, restart, resume, launch or release
      if (mode === 'ready') { start(); return; }
      if (mode === 'over') { if (S.overT > 0.6) start(); return; }
      if (mode === 'pause') { resume(); return; }
      if (S.clearing) return;
      let did = false;
      for (const b of S.balls) {
        if (b.stuck != null) { launch(b, S.serve ? null : b.stuck / (S.pad.w / 2)); did = true; }
      }
      if (did) S.serve = false;
    }

    /* ---------- physics ---------- */
    function normalize(b) {
      const s = speedFor();
      let sp = Math.hypot(b.vx, b.vy) || 1;
      b.vx = b.vx / sp * s;
      b.vy = b.vy / sp * s;
      if (Math.abs(b.vy) < MIN_VY * s) {
        b.vy = (b.vy < 0 ? -1 : 1) * MIN_VY * s;
        b.vx = (b.vx < 0 ? -1 : 1) * Math.sqrt(Math.max(0, s * s - b.vy * b.vy));
      }
    }
    function hitBrick(br, b) {
      br.flash = 1;
      br.wob = 1;
      if (br.type === 's') { burst(br.x + br.w / 2, br.y + br.h / 2, 4, '#9a958c', 0.5); return; }
      br.hp--;
      S.combo++;
      S.comboT = 1.2;
      if (br.hp > 0) {
        addScore(5, br.x + br.w / 2, br.y);
        burst(b.x, b.y, 5, URGENT, 0.6);
        return;
      }
      S.bricks.splice(S.bricks.indexOf(br), 1);
      const base = br.type === 'u' ? 25 : 10;
      addScore(base, br.x + br.w / 2, br.y);
      burst(br.x + br.w / 2, br.y + br.h / 2, reduced ? 6 : 14, br.type === 'u' ? URGENT : br.type === 'l' ? NEWS : br.label, 1);
      if (br.type === 'l' || Math.random() < 0.035) dropPowerUp(br.x + br.w / 2, br.y + br.h / 2);
      if (!breakableLeft()) levelClear();
    }
    function dropPowerUp(x, y) {
      const opts = [['wide', 3], ['multi', 3], ['slow', 2.5], ['sticky', 2]];
      if (S.lives < 5) opts.push(['life', 0.55]);
      let sum = 0;
      for (const o of opts) sum += o[1];
      let v = Math.random() * sum, kind = opts[0][0];
      for (const o of opts) { if ((v -= o[1]) <= 0) { kind = o[0]; break; } }
      S.pus.push({ x, y, kind, vy: -60, t: 0 });
    }
    function applyPowerUp(kind, x, y) {
      const name = { wide: 'Breed scherm!', multi: '+2 proppen!', slow: 'Rustig aan…', sticky: 'Plakbriefje!', life: '+1 koffie!' }[kind];
      const stack = S.pops.filter((p) => p.pu && p.t < 0.9).length;
      S.pops.push({ x: clamp(x, 70, W - 70), y: y - 14 - stack * 20, t: 0, txt: name, big: true, pu: true });
      addScore(15, null, null);
      if (kind === 'wide') S.wideT = WIDE_T;
      else if (kind === 'slow') { S.slowT = SLOW_T; for (const b of S.balls) if (b.stuck == null) normalize(b); }
      else if (kind === 'sticky') S.stickyT = STICKY_T;
      else if (kind === 'life') S.lives = Math.min(6, S.lives + 1);
      else if (kind === 'multi') {
        const src = S.balls.find((b) => b.stuck == null) || S.balls[0];
        if (!src) return;
        const extra = [];
        for (const d of [-0.45, 0.45]) {
          const nb = { x: src.x, y: src.y, vx: 0, vy: 0, stuck: null, rot: Math.random() * 6, spin: 0, trail: [] };
          if (src.stuck != null) { nb.y = S.pad.y - G.padH / 2 - G.ballR - 1; nb.x = clamp(S.pad.x + d * S.pad.w * 0.4, G.ballR, W - G.ballR); launch(nb, d); }
          else {
            const a = Math.atan2(src.vx, -src.vy) + d;
            const s = speedFor();
            nb.vx = Math.sin(a) * s; nb.vy = -Math.cos(a) * s;
            if (nb.vy > -MIN_VY * s * 0.5) nb.vy = -Math.abs(nb.vy);
            normalize(nb);
          }
          extra.push(nb);
        }
        S.balls.push(...extra);
        if (S.serve) S.serve = false;
      }
    }
    function levelClear() {
      S.clearing = true;
      const bonus = 50 * S.level;
      S.score += bonus;
      bannerShow('Inbox leeg!', '+' + P.fmtNum(bonus) + ' bonus · op naar level ' + (S.level + 1), LEVEL_BANNER);
      S.flash = 1;
      for (let i = 0; i < (reduced ? 10 : 46); i++) {
        S.parts.push({ x: Math.random() * W, y: -10 - Math.random() * 60, vx: (Math.random() - 0.5) * 60, vy: 60 + Math.random() * 140, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 8, life: 2.4, max: 2.4, col: LABELS[i % LABELS.length], w: 5 + Math.random() * 5, h: 3 + Math.random() * 3 });
      }
      S.pus = [];
    }
    function nextLevel() {
      S.level++;
      S.clearing = false;
      S.wideT = Math.min(S.wideT, 0);
      S.slowT = 0;
      S.stickyT = 0;
      S.combo = 0;
      buildBricks();
      newServeBall();
      bannerShow('Level ' + S.level, levelHint(), 1.4);
    }
    function levelHint() {
      if (S.level === 3) return 'Pas op: spam is onverwoestbaar';
      if (S.level === 2) return 'Rood = urgent, twee keer raken';
      return ['Nieuwe mail binnen!', 'Je inbox loopt weer vol', 'Maandagochtend…', 'Na de vakantie…', 'Allemaal "even snel"'][S.level % 5];
    }
    function loseBall() {
      S.lives--;
      S.combo = 0;
      S.wideT = S.slowT = S.stickyT = 0;
      S.pus = [];
      if (!reduced) S.shake = 0.5;
      S.flash = 0.6;
      S.deadT = 0.9;
      if (S.lives <= 0) { S.lives = 0; gameOver(); return; }
      newServeBall();
    }
    function burst(x, y, n, col, power) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = (60 + Math.random() * 190) * power;
        const white = Math.random() < 0.5;
        S.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60 * power, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, life: 0.7 + Math.random() * 0.5, max: 1.2, col: white ? null : col, w: 3 + Math.random() * 5, h: 2 + Math.random() * 3 });
      }
    }

    function stepBall(b, dt) {
      if (b.stuck != null) {
        b.x = clamp(S.pad.x + b.stuck, G.ballR, W - G.ballR);
        b.y = S.pad.y - G.padH / 2 - G.ballR - 0.5;
        b.rot += S.pad.vx * dt * 0.02;
        return;
      }
      const R = G.ballR;
      // tiny curve from spin (visual paper-ball wobble), decays
      b.vx += b.spin * 6 * dt;
      b.spin *= Math.pow(0.35, dt);
      b.rot += (b.spin * 1.2 + b.vx * 0.012) * dt;
      let remaining = 1;
      for (let iter = 0; iter < 5 && remaining > 1e-6; iter++) {
        const dx = b.vx * dt * remaining, dy = b.vy * dt * remaining;
        let best = null;
        // walls
        if (dx < 0 && b.x + dx < R) { const t = (R - b.x) / dx; if (t >= 0 && t <= 1 && (!best || t < best.t)) best = { t, nx: 1, ny: 0, kind: 'wall' }; }
        if (dx > 0 && b.x + dx > W - R) { const t = (W - R - b.x) / dx; if (t >= 0 && t <= 1 && (!best || t < best.t)) best = { t, nx: -1, ny: 0, kind: 'wall' }; }
        if (dy < 0 && b.y + dy < G.top + R) { const t = (G.top + R - b.y) / dy; if (t >= 0 && t <= 1 && (!best || t < best.t)) best = { t, nx: 0, ny: 1, kind: 'wall' }; }
        // bricks (continuous sweep against the brick grown by the radius)
        const minX = Math.min(b.x, b.x + dx) - R, maxX = Math.max(b.x, b.x + dx) + R;
        const minY = Math.min(b.y, b.y + dy) - R, maxY = Math.max(b.y, b.y + dy) + R;
        for (const br of S.bricks) {
          if (br.x > maxX || br.x + br.w < minX || br.y > maxY || br.y + br.h < minY) continue;
          const h = sweep(b.x, b.y, dx, dy, br.x - R, br.y - R, br.x + br.w + R, br.y + br.h + R);
          if (h && (!best || h.t < best.t)) { best = h; best.kind = 'brick'; best.br = br; }
        }
        // paddle (only when coming down)
        if (dy > 0) {
          const pw = S.pad.w, ph = G.padH;
          const h = sweep(b.x, b.y, dx, dy, S.pad.x - pw / 2 - R, S.pad.y - ph / 2 - R, S.pad.x + pw / 2 + R, S.pad.y + ph / 2 + R);
          if (h && (!best || h.t < best.t)) { best = h; best.kind = 'pad'; }
        }
        if (!best) { b.x += dx; b.y += dy; break; }
        const tt = Math.max(0, best.t - 1e-4);
        b.x += dx * tt;
        b.y += dy * tt;
        remaining *= 1 - best.t;
        if (best.kind === 'pad') {
          if (best.ny === -1 || b.y < S.pad.y) { padBounce(b); if (b.stuck != null) return; }
          else { b.vx = -b.vx; }
        } else {
          if (best.nx) b.vx = Math.abs(b.vx) * best.nx;
          if (best.ny) b.vy = Math.abs(b.vy) * best.ny;
          if (best.kind === 'brick') hitBrick(best.br, b);
          normalize(b);
        }
      }
      // paddle pushed into the ball sideways: pop it out upwards
      const pw = S.pad.w, ph = G.padH;
      if (b.vy > 0 && Math.abs(b.x - S.pad.x) < pw / 2 + R && Math.abs(b.y - S.pad.y) < ph / 2 + R && b.y < S.pad.y) {
        b.y = S.pad.y - ph / 2 - R - 0.5;
        padBounce(b);
      }
      if (!reduced) { b.trail.push(b.x, b.y); if (b.trail.length > 16) b.trail.splice(0, 2); }
    }
    function padBounce(b) {
      const off = clamp((b.x - S.pad.x) / (S.pad.w / 2 + G.ballR * 0.5), -1, 1);
      S.combo = 0;
      S.pad.squash = 1;
      if (S.stickyT > 0 && !S.clearing) {
        b.stuck = clamp(b.x - S.pad.x, -S.pad.w / 2 + 4, S.pad.w / 2 - 4);
        b.stickT = STICK_AUTO;
        b.vx = b.vy = 0;
        b.y = S.pad.y - G.padH / 2 - G.ballR - 0.5;
        return;
      }
      let a = off * MAX_ANGLE;
      // never perfectly vertical: avoids endless straight up-and-down loops through a single gap
      const MIN_A = 0.07;
      if (Math.abs(a) < MIN_A) a = (a < 0 || (a === 0 && Math.random() < 0.5) ? -1 : 1) * (MIN_A + Math.abs(a) * 0.5);
      const s = speedFor();
      b.vx = Math.sin(a) * s;
      b.vy = -Math.cos(a) * s;
      b.spin = clamp(S.pad.vx / 120, -6, 6) + off * 2;
      b.y = Math.min(b.y, S.pad.y - G.padH / 2 - G.ballR - 0.5);
      normalize(b);
    }

    function step(dt) {
      time += dt;
      for (const p of S.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.vx *= Math.pow(0.4, dt); p.rot += p.vr * dt; }
      if (S.parts.length) S.parts = S.parts.filter((p) => p.life > 0 && p.y < H + 30);
      for (const p of S.pops) p.t += dt;
      if (S.pops.length) S.pops = S.pops.filter((p) => p.t < (p.pu ? 1.3 : 0.8));
      for (const br of S.bricks) { br.flash = Math.max(0, br.flash - dt * 5); br.wob = Math.max(0, br.wob - dt * 4); if (br.appear > -1) br.appear -= dt; }
      S.shake = Math.max(0, S.shake - dt);
      S.flash = Math.max(0, S.flash - dt * 1.6);
      S.deadT = Math.max(0, S.deadT - dt);
      S.pad.squash = Math.max(0, S.pad.squash - dt * 5);
      if (mode === 'over') { S.overT += dt; return; }
      if (mode !== 'play') return;
      if (S.banner > 0) {
        S.banner -= dt;
        if (S.banner <= 0 && S.clearing) nextLevel();
      }
      if (S.clearing) return;
      // timers
      if (S.wideT > 0) S.wideT = Math.max(0, S.wideT - dt);
      if (S.slowT > 0) { S.slowT = Math.max(0, S.slowT - dt); if (S.slowT === 0) for (const b of S.balls) if (b.stuck == null) normalize(b); }
      if (S.stickyT > 0) S.stickyT = Math.max(0, S.stickyT - dt);
      if (S.comboT > 0) S.comboT -= dt;
      // paddle
      const targetW = G.padW * (S.wideT > 0 ? 1.55 : 1);
      S.pad.w = lerp(S.pad.w, targetW, 1 - Math.pow(0.0005, dt));
      const kv = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (kv) { S.pad.x += kv * W * 1.15 * dt; pointerX = null; }
      else if (pointerX != null) S.pad.x = lerp(S.pad.x, pointerX, 1 - Math.pow(1e-9, dt));
      S.pad.x = clamp(S.pad.x, S.pad.w / 2, W - S.pad.w / 2);
      S.pad.vx = (S.pad.x - S.pad.prevX) / dt;
      S.pad.prevX = S.pad.x;
      if (pointerX != null && touchMode) pointerX = clamp(pointerX, S.pad.w / 2, W - S.pad.w / 2);
      // balls
      for (const b of S.balls) {
        if (b.stuck != null && !S.serve) { b.stickT -= dt; if (b.stickT <= 0) launch(b, b.stuck / (S.pad.w / 2)); }
        stepBall(b, dt);
        if (S.clearing) return;
      }
      if (S.serve) { S.serveT += dt; if (S.serveT > 6 && S.balls[0] && S.balls[0].stuck != null) { launch(S.balls[0]); S.serve = false; } }
      const before = S.balls.length;
      S.balls = S.balls.filter((b) => b.y - G.ballR < H + 4);
      if (before && !S.balls.length) { loseBall(); return; }
      // power-ups
      for (const p of S.pus) {
        p.t += dt;
        p.vy = Math.min(PU_FALL, p.vy + 400 * dt);
        p.y += p.vy * dt;
        if (Math.abs(p.y - S.pad.y) < G.padH / 2 + 12 && Math.abs(p.x - S.pad.x) < S.pad.w / 2 + 12) { p.got = true; applyPowerUp(p.kind, p.x, p.y); }
      }
      S.pus = S.pus.filter((p) => !p.got && p.y < H + 24);
    }

    /* ---------- drawing ---------- */
    let pal = PAL.light;
    function drawBackground() {
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, pal.bg0);
      g.addColorStop(1, pal.bg1);
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      // ruled mail-list lines (parallax with the paddle)
      const px = (S.pad.x - W / 2) * -0.03;
      c.strokeStyle = pal.line;
      c.lineWidth = 1;
      c.beginPath();
      for (let y = G.top + 34; y < H; y += 34) { c.moveTo(0, y + 0.5); c.lineTo(W, y + 0.5); }
      c.stroke();
      // far floating envelopes & paper planes
      c.save();
      c.translate(px, 0);
      for (let i = 0; i < 7; i++) {
        const sp = 6 + (i % 3) * 4;
        const x = ((i * 157 + time * sp) % (W + 120)) - 60;
        const y = G.top + 60 + ((i * 97) % (H - G.top - 160)) + Math.sin(time * 0.6 + i) * 6;
        c.save();
        c.translate(x, y);
        c.rotate(Math.sin(i * 3.1) * 0.25);
        c.globalAlpha = 1;
        c.strokeStyle = pal.far;
        c.fillStyle = pal.far;
        c.lineWidth = 2;
        if (i % 2) {
          rr(c, -16, -10, 32, 20, 3); c.stroke();
          c.beginPath(); c.moveTo(-16, -9); c.lineTo(0, 3); c.lineTo(16, -9); c.stroke();
        } else {
          c.beginPath(); c.moveTo(-16, 4); c.lineTo(16, -6); c.lineTo(-4, 10); c.closePath(); c.fill();
          c.beginPath(); c.moveTo(-4, 10); c.lineTo(-2, 2); c.lineTo(16, -6); c.stroke();
        }
        c.restore();
      }
      c.restore();
    }
    function drawBrick(br) {
      let { x, y, w, h } = br;
      const app = br.appear > 0 ? 0 : clamp(-br.appear / 0.25, 0, 1);
      if (app <= 0) return;
      c.save();
      const wob = br.wob ? Math.sin(br.wob * 20) * br.wob * 1.6 : 0;
      c.translate(x + w / 2, y + h / 2 + wob);
      const sc = app < 1 ? 0.6 + 0.4 * app : 1;
      c.scale(sc, sc);
      c.globalAlpha = app;
      x = -w / 2; y = -h / 2;
      // shadow
      c.fillStyle = pal.shadow;
      rr(c, x + 1, y + 2.5, w, h, 4);
      c.fill();
      const spam = br.type === 's';
      // paper body
      c.fillStyle = spam ? pal.spam : pal.paper;
      rr(c, x, y, w, h, 4);
      c.fill();
      c.strokeStyle = spam ? 'rgba(0,0,0,.15)' : pal.paperEdge;
      c.lineWidth = 1;
      c.stroke();
      // flap
      c.strokeStyle = spam ? 'rgba(0,0,0,.18)' : pal.flap;
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(x + 2, y + 2);
      c.lineTo(x + w / 2, y + h * 0.58);
      c.lineTo(x + w - 2, y + 2);
      c.stroke();
      if (spam) {
        // hatch + stamp
        c.save();
        rr(c, x, y, w, h, 4); c.clip();
        c.strokeStyle = 'rgba(0,0,0,.09)'; c.lineWidth = 3;
        c.beginPath();
        for (let k = -h; k < w; k += 8) { c.moveTo(x + k, y + h); c.lineTo(x + k + h, y); }
        c.stroke();
        c.restore();
        c.save();
        c.rotate(-0.12);
        c.strokeStyle = pal.spamInk; c.fillStyle = pal.spamInk;
        c.lineWidth = 1.4;
        const sw = Math.min(w - 10, 34);
        rr(c, -sw / 2, -6.5, sw, 13, 3); c.stroke();
        c.font = '700 8.5px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('SPAM', 0, 0.5);
        c.restore();
      } else {
        // label stripe
        const col = br.type === 'u' ? URGENT : br.type === 'l' ? NEWS : br.label;
        c.fillStyle = col;
        c.save();
        rr(c, x, y, w, h, 4); c.clip();
        c.fillRect(x, y, 6, h);
        c.restore();
        // stamp / marks
        if (br.type === 'u') {
          c.fillStyle = URGENT;
          c.beginPath(); c.arc(x + w - 9, y + h - 8, 5.5, 0, 7); c.fill();
          c.fillStyle = '#fff';
          c.font = '700 9px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('!', x + w - 9, y + h - 7.5);
          if (br.hp < 2) {
            c.strokeStyle = '#3a2a2a'; c.lineWidth = 1.4; c.lineJoin = 'round';
            c.beginPath();
            const s0 = br.seed;
            c.moveTo(x + w * 0.3, y);
            c.lineTo(x + w * 0.38 + (s0 % 5), y + h * 0.35);
            c.lineTo(x + w * 0.3 + (s0 % 3), y + h * 0.55);
            c.lineTo(x + w * 0.45, y + h);
            c.moveTo(x + w * 0.38 + (s0 % 5), y + h * 0.35);
            c.lineTo(x + w * 0.58, y + h * 0.3);
            c.stroke();
          }
        } else if (br.type === 'l') {
          c.strokeStyle = NEWS; c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(x + w - 18, y + h - 9); c.lineTo(x + w - 6, y + h - 9);
          c.moveTo(x + w - 18, y + h - 5.5); c.lineTo(x + w - 9, y + h - 5.5);
          c.stroke();
          // little star = goodie inside
          star(x + w - 11, y + 7, 3.6, NEWS);
        } else {
          // address scribble
          c.strokeStyle = 'rgba(60,60,80,.28)'; c.lineWidth = 1.4;
          c.beginPath();
          c.moveTo(x + 11, y + h - 7); c.lineTo(x + 11 + Math.min(18, w * 0.3), y + h - 7);
          c.stroke();
        }
      }
      if (br.flash > 0) {
        c.globalAlpha = br.flash * 0.7 * app;
        c.fillStyle = '#fff';
        rr(c, x, y, w, h, 4);
        c.fill();
      }
      c.restore();
    }
    function star(x, y, r, col) {
      c.fillStyle = col;
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
        c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
      }
      c.closePath();
      c.fill();
    }
    const CRUMPLE = [1, 0.86, 1.04, 0.9, 1.07, 0.84, 1, 0.93, 1.06, 0.88, 0.98, 0.92];
    function drawBall(b) {
      const R = G.ballR;
      if (b.trail.length > 2 && b.stuck == null) {
        for (let i = 0; i < b.trail.length; i += 2) {
          const k = i / b.trail.length;
          c.globalAlpha = k * 0.25;
          c.fillStyle = themeDark ? '#ffffff' : '#9c8f78';
          c.beginPath(); c.arc(b.trail[i], b.trail[i + 1], R * (0.35 + 0.5 * k), 0, 7); c.fill();
        }
        c.globalAlpha = 1;
      }
      c.save();
      c.translate(b.x, b.y);
      c.fillStyle = 'rgba(0,0,0,.18)';
      c.beginPath(); c.ellipse(1.5, 2.5, R, R * 0.9, 0, 0, 7); c.fill();
      c.rotate(b.rot);
      c.beginPath();
      for (let i = 0; i < CRUMPLE.length; i++) {
        const a = i / CRUMPLE.length * Math.PI * 2;
        const rad = R * CRUMPLE[i] * 1.05;
        if (i === 0) c.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); else c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      c.closePath();
      const g = c.createRadialGradient(-R * 0.4, -R * 0.4, 1, 0, 0, R * 1.2);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#d9d2c3');
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = 'rgba(90,80,60,.55)';
      c.lineWidth = 1;
      c.stroke();
      c.strokeStyle = 'rgba(90,80,60,.45)';
      c.beginPath();
      c.moveTo(-R * 0.6, -R * 0.2); c.lineTo(-R * 0.05, R * 0.1); c.lineTo(R * 0.5, -R * 0.45);
      c.moveTo(-R * 0.05, R * 0.1); c.lineTo(R * 0.1, R * 0.7);
      c.moveTo(R * 0.25, R * 0.25); c.lineTo(R * 0.7, R * 0.3);
      c.stroke();
      c.restore();
    }
    function drawPaddle() {
      const p = S.pad, h = G.padH;
      const sq = p.squash * 2;
      const w = p.w + sq * 2, x = p.x - w / 2, y = p.y - h / 2 + sq * 0.5, hh = h - sq * 0.5;
      // sticky glow
      if (S.stickyT > 0) {
        c.fillStyle = 'rgba(255,214,64,' + (0.35 + 0.15 * Math.sin(time * 8)).toFixed(3) + ')';
        rr(c, x - 3, y - 4, w + 6, hh + 6, 8); c.fill();
      }
      c.fillStyle = pal.shadow;
      rr(c, x + 2, y + 4, w, hh, 6); c.fill();
      // laptop base
      c.fillStyle = pal.laptop;
      rr(c, x, y, w, hh, 6); c.fill();
      c.fillStyle = pal.laptop2;
      rr(c, x, y + hh - 4, w, 4, 3); c.fill();
      // keys
      c.fillStyle = pal.key;
      const kw = 7, gap = 2.2;
      const n = Math.floor((w - 14) / (kw + gap));
      const kx0 = p.x - (n * (kw + gap) - gap) / 2;
      for (let row = 0; row < 2; row++) {
        for (let i = 0; i < n; i++) {
          if (row === 1 && i > n * 0.3 && i < n * 0.7) continue;
          rr(c, kx0 + i * (kw + gap) + (row ? 3 : 0), y + 2.5 + row * 5, kw - (row ? 1 : 0), 3.6, 1); c.fill();
        }
      }
      // space bar / trackpad
      rr(c, p.x - w * 0.18, y + 7.5, w * 0.36, 3.6, 1.5); c.fill();
      // led
      c.fillStyle = S.stickyT > 0 ? '#ffd640' : S.wideT > 0 ? '#2fd197' : '#e0457b';
      c.beginPath(); c.arc(x + 6, y + hh / 2 - 1, 1.6, 0, 7); c.fill();
      if (S.stickyT > 0) {
        // sticky note tabs on the corners
        c.fillStyle = '#ffd640';
        c.save(); c.translate(x + 8, y - 1); c.rotate(-0.2); c.fillRect(-6, -5, 12, 8); c.restore();
        c.save(); c.translate(x + w - 8, y - 1); c.rotate(0.2); c.fillRect(-6, -5, 12, 8); c.restore();
      }
    }
    function drawPU(p) {
      const r = 13;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(Math.sin(p.t * 4) * 0.15);
      c.fillStyle = 'rgba(0,0,0,.2)';
      c.beginPath(); c.arc(1.5, 3, r, 0, 7); c.fill();
      const col = { wide: '#2f80ed', multi: '#13a88a', slow: '#7b5cff', sticky: '#f2b705', life: '#e0457b' }[p.kind];
      c.fillStyle = col;
      c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.stroke();
      drawPUIcon(p.kind, 0, 0, 1);
      c.restore();
    }
    function drawPUIcon(kind, x, y, s) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 2; c.lineCap = 'round'; c.lineJoin = 'round';
      if (kind === 'wide') {
        c.beginPath(); c.moveTo(-7, 0); c.lineTo(7, 0);
        c.moveTo(-4, -3.5); c.lineTo(-7.5, 0); c.lineTo(-4, 3.5);
        c.moveTo(4, -3.5); c.lineTo(7.5, 0); c.lineTo(4, 3.5); c.stroke();
      } else if (kind === 'multi') {
        for (const [a, b] of [[-4.5, 2.5], [4.5, 2.5], [0, -4]]) { c.beginPath(); c.arc(a, b, 3, 0, 7); c.fill(); }
      } else if (kind === 'slow') {
        // hourglass
        c.beginPath(); c.moveTo(-5, -7); c.lineTo(5, -7); c.lineTo(-5, 7); c.lineTo(5, 7); c.closePath(); c.stroke();
        c.beginPath(); c.moveTo(-2.5, 5.5); c.lineTo(2.5, 5.5); c.lineTo(0, 2); c.closePath(); c.fill();
      } else if (kind === 'sticky') {
        c.beginPath(); c.moveTo(-6, -6); c.lineTo(6, -6); c.lineTo(6, 2); c.lineTo(2, 6); c.lineTo(-6, 6); c.closePath(); c.fill();
        c.fillStyle = '#c48f00'; c.beginPath(); c.moveTo(6, 2); c.lineTo(2, 2); c.lineTo(2, 6); c.closePath(); c.fill();
      } else if (kind === 'life') {
        cup(0, 1, 1, '#fff', true);
      }
      c.restore();
    }
    function cup(x, y, s, col, heart) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(-6, -4); c.lineTo(5, -4); c.lineTo(4, 5); c.quadraticCurveTo(-0.5, 7, -5, 5); c.closePath(); c.fill();
      c.beginPath(); c.arc(5.5, 0.2, 2.6, -1.4, 1.4); c.stroke();
      if (heart) {
        c.fillStyle = '#e0457b';
        c.beginPath(); c.moveTo(-0.5, 3); c.bezierCurveTo(-4, 0, -2.5, -2.5, -0.5, -1); c.bezierCurveTo(1.5, -2.5, 3, 0, -0.5, 3); c.fill();
      } else {
        c.strokeStyle = col; c.lineWidth = 1.2; c.globalAlpha *= 0.8;
        c.beginPath(); c.moveTo(-3, -6.5); c.quadraticCurveTo(-1.5, -8, -3, -9.5); c.moveTo(1, -6.5); c.quadraticCurveTo(2.5, -8, 1, -9.5); c.stroke();
      }
      c.restore();
    }
    function text(t, x, y, size, col, align = 'left', weight = 600) {
      c.font = weight + ' ' + size + 'px ' + FONT;
      c.fillStyle = col;
      c.textAlign = align;
      c.textBaseline = 'middle';
      c.fillText(t, x, y);
    }
    function drawHUD() {
      c.fillStyle = pal.hudBar;
      c.fillRect(0, 0, W, G.top);
      c.fillStyle = pal.hudLine;
      c.fillRect(0, G.top - 1, W, 1);
      const y = G.top / 2;
      const fs = narrow ? 17 : 18;
      // inbox counter
      const left = breakableLeft();
      c.fillStyle = '#e0457b';
      rr(c, 10, y - 12, narrow ? 46 : 54, 24, 12); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 1.6;
      rr(c, 17, y - 5, 13, 10, 2); c.stroke();
      c.beginPath(); c.moveTo(17.5, y - 4.5); c.lineTo(23.5, y + 0.5); c.lineTo(29.5, y - 4.5); c.stroke();
      text(String(left), narrow ? 43 : 47, y + 0.5, 13, '#fff', 'center', 700);
      text(P.fmtNum(S.score), narrow ? 64 : 76, y + 1, fs + 2, pal.hud, 'left', 700);
      const best = Math.max(ctx.best || 0, mode === 'over' ? 0 : 0);
      text((narrow ? 'Lvl ' : 'Level ') + S.level, W / 2 + (narrow ? 18 : 0), y + 1, fs - 2, pal.hudSub, 'center', 600);
      // lives as coffee cups
      const n = Math.min(6, S.lives);
      for (let i = 0; i < n; i++) cup(W - 16 - i * 21, y + 1, 1.1, '#e0457b', false);
      if (!narrow) text('Record ' + P.fmtNum(Math.max(best, bestAtStart)), W - 30 - n * 21, y + 1, 13, pal.hudSub, 'right', 600);
      // combo
      if (S.combo >= 4 && mode === 'play') {
        const mult = 1 + Math.min(6, Math.floor(S.combo / 4)) * 0.5;
        const t = 'combo \u00d7' + (mult % 1 ? mult.toFixed(1).replace('.', ',') : mult);
        c.globalAlpha = clamp(S.comboT + 0.4, 0.4, 1);
        c.fillStyle = '#e0457b';
        c.font = '700 13px ' + FONT;
        const tw = c.measureText(t).width + 16;
        rr(c, W / 2 - tw / 2, G.top + 6, tw, 20, 10); c.fill();
        text(t, W / 2, G.top + 16.5, 13, '#fff', 'center', 700);
        c.globalAlpha = 1;
      }
      // active power-up timers
      let px = 12;
      for (const [k, t, max] of [['wide', S.wideT, WIDE_T], ['slow', S.slowT, SLOW_T], ['sticky', S.stickyT, STICKY_T]]) {
        if (t <= 0) continue;
        const col = { wide: '#2f80ed', slow: '#7b5cff', sticky: '#f2b705' }[k];
        c.globalAlpha = t < 2 ? 0.5 + 0.5 * Math.abs(Math.sin(time * 8)) : 1;
        c.fillStyle = col;
        rr(c, px, H - 22, 52, 16, 8); c.fill();
        c.fillStyle = 'rgba(255,255,255,.35)';
        rr(c, px + 18, H - 16, 30 * (t / max), 4, 2); c.fill();
        drawPUIcon(k, px + 9, H - 14, 0.62);
        c.globalAlpha = 1;
        px += 58;
      }
    }
    function centerCard(lines, sub) {
      c.fillStyle = pal.overlay;
      c.fillRect(0, 0, W, H);
      return { lines, sub };
    }
    function drawOverlay() {
      const cx = W / 2;
      if (mode === 'ready') {
        c.fillStyle = pal.overlay;
        c.fillRect(0, G.top, W, H - G.top);
        // big envelope logo
        const y0 = H * 0.36;
        c.save();
        c.translate(cx, y0 + Math.sin(time * 2) * 3);
        c.rotate(-0.06);
        c.fillStyle = pal.shadow; rr(c, -58, -36, 120, 78, 10); c.fill();
        c.fillStyle = '#fffdf8'; rr(c, -60, -40, 120, 78, 10); c.fill();
        c.strokeStyle = '#e0457b'; c.lineWidth = 4; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(-54, -34); c.lineTo(0, 6); c.lineTo(54, -34); c.stroke();
        c.fillStyle = '#e0457b'; c.beginPath(); c.arc(50, -36, 16, 0, 7); c.fill();
        text('0', 50, -35, 18, '#fff', 'center', 700);
        c.restore();
        text('Inbox Zero', cx, H * 0.56, narrow ? 40 : 46, pal.text, 'center', 700);
        text('Kaats je proppen papier tegen de mail tot je inbox leeg is', cx, H * 0.56 + 36, narrow ? 13.5 : 16, pal.hudSub, 'center', 500);
        const pulse = 0.75 + 0.25 * Math.sin(time * 4);
        c.globalAlpha = pulse;
        text('Tik of druk op spatie om te starten', cx, H * 0.72, narrow ? 17 : 19, '#e0457b', 'center', 700);
        c.globalAlpha = 1;
        text(narrow ? 'Sleep om te bewegen · tik om te lanceren' : 'Muis of \u2190 \u2192 bewegen · spatie lanceren · P pauze', cx, H * 0.72 + 30, 13, pal.hudSub, 'center', 500);
        if (ctx.best) text('Jouw record: ' + P.fmtNum(ctx.best), cx, H * 0.86, 15, pal.text, 'center', 600);
        return;
      }
      if (mode === 'pause') {
        centerCard();
        text('Pauze', cx, H * 0.44, 44, pal.text, 'center', 700);
        text('Even koffie halen? Tik of druk op spatie om verder te gaan', cx, H * 0.44 + 40, narrow ? 13 : 16, pal.hudSub, 'center', 500);
        return;
      }
      if (mode === 'over') {
        const a = clamp(S.overT * 3, 0, 1);
        c.globalAlpha = a;
        centerCard();
        const y = H * 0.3;
        text('Inbox ontploft!', cx, y, narrow ? 34 : 40, pal.text, 'center', 700);
        text('Level ' + S.level + ' gehaald', cx, y + 34, 15, pal.hudSub, 'center', 600);
        text(P.fmtNum(S.score), cx, y + 92, narrow ? 56 : 64, '#e0457b', 'center', 700);
        const best = result ? result.best : Math.max(ctx.best || 0, S.score);
        text('Record ' + P.fmtNum(best) + (officeBest > 0 ? '  ·  Kantoor ' + P.fmtNum(Math.max(officeBest, S.score)) : ''), cx, y + 140, 15, pal.hudSub, 'center', 600);
        if (result && result.record && S.score > 0) {
          const s = 1 + 0.06 * Math.sin(time * 6);
          c.save(); c.translate(cx, y + 178); c.scale(s, s);
          c.fillStyle = '#ffc928'; rr(c, -84, -15, 168, 30, 15); c.fill();
          text('Nieuw record!', 0, 1, 16, '#15161b', 'center', 700);
          c.restore();
        }
        if (S.overT > 0.6) {
          c.fillStyle = '#e0457b';
          rr(c, cx - 80, y + 214, 160, 44, 14); c.fill();
          text('Opnieuw', cx, y + 237, 19, '#fff', 'center', 700);
          text('tik, spatie of enter', cx, y + 280, 13, pal.hudSub, 'center', 500);
        }
        c.globalAlpha = 1;
      }
    }
    function drawBanner() {
      if (S.banner <= 0 || mode === 'over') return;
      const d = S.bannerDur || 1;
      const t = 1 - S.banner / d;
      const a = t < 0.15 ? t / 0.15 : t > 0.8 ? (1 - t) / 0.2 : 1;
      const big = S.bannerText === 'Inbox leeg!';
      const y = H * (big ? 0.6 : 0.66);
      c.globalAlpha = clamp(a, 0, 1);
      const w = narrow ? W - 40 : 440;
      c.fillStyle = big ? '#e0457b' : pal.hudBar;
      rr(c, W / 2 - w / 2, y - 38, w, 76, 18); c.fill();
      const s = reduced ? 1 : 1 + Math.max(0, 0.15 - t) * 1.5;
      c.save(); c.translate(W / 2, y - 9); c.scale(s, s);
      text(S.bannerText, 0, 0, big ? 32 : 26, big ? '#fff' : pal.text, 'center', 700);
      c.restore();
      text(S.bannerSub, W / 2, y + 20, 14, big ? 'rgba(255,255,255,.9)' : pal.hudSub, 'center', 600);
      c.globalAlpha = 1;
    }

    function render() {
      if (!G) return;
      pal = themeDark ? PAL.dark : PAL.light;
      c.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
      let sx = 0, sy = 0;
      if (S.shake > 0 && !reduced) { const k = S.shake * 14; sx = (Math.random() - 0.5) * k; sy = (Math.random() - 0.5) * k; }
      c.save();
      c.translate(sx, sy);
      drawBackground();
      for (const br of S.bricks) drawBrick(br);
      for (const p of S.pus) drawPU(p);
      drawPaddle();
      if (mode !== 'ready') for (const b of S.balls) drawBall(b);
      // particles: paper bits
      for (const p of S.parts) {
        c.globalAlpha = clamp(p.life / 0.4, 0, 1);
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
        c.fillStyle = p.col || '#fffdf8';
        c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        if (!p.col) { c.strokeStyle = 'rgba(90,80,60,.35)'; c.lineWidth = 0.6; c.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h); }
        c.restore();
      }
      c.globalAlpha = 1;
      for (const p of S.pops) {
        const k = p.t / (p.pu ? 1.3 : 0.8);
        c.globalAlpha = 1 - k * k;
        text(p.txt, p.x, p.y - k * 26, p.pu ? 16 : p.big ? 15 : 13, p.pu ? (themeDark ? '#fff' : '#2b2733') : '#e0457b', 'center', 700);
      }
      c.globalAlpha = 1;
      if (S.serve && mode === 'play' && !S.clearing && S.banner <= 0.2) {
        c.globalAlpha = 0.6 + 0.4 * Math.sin(time * 5);
        text(narrow ? 'Tik om te lanceren' : 'Spatie of klik om te lanceren', W / 2, S.pad.y - 46, 14, pal.hudSub, 'center', 600);
        c.globalAlpha = 1;
      }
      if (S.flash > 0 && !reduced) {
        c.fillStyle = S.deadT > 0 ? 'rgba(229,55,43,' + (S.flash * 0.18).toFixed(3) + ')' : 'rgba(255,255,255,' + (S.flash * 0.25).toFixed(3) + ')';
        c.fillRect(-20, -20, W + 40, H + 40);
      }
      drawBanner();
      c.restore();
      drawHUD();
      drawOverlay();
    }

    /* ---------- loop ---------- */
    let raf = 0, last = performance.now(), acc = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      let dt = (now - last) / 1000;
      last = now;
      if (!(dt > 0)) dt = 0;
      if (dt > 0.1) dt = 0.1;
      if (mode === 'play' && P.isModalOpen()) pause();
      themeT += dt;
      if (themeT > 1) { themeT = 0; checkTheme(); }
      acc += dt;
      let steps = 0;
      while (acc >= DT && steps < 40) { step(DT); acc -= DT; steps++; }
      if (steps >= 40) acc = 0;
      render();
    }

    /* ---------- input ---------- */
    let pointerX = null, touchMode = false;
    const formTarget = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    const live = () => cv.isConnected && !P.isModalOpen();
    function onKey(e) {
      if (!live() || formTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key, code = e.code;
      const onPage = e.target === document.body || e.target === cv || e.target === document.documentElement;
      if (k === 'ArrowLeft' || code === 'KeyA') { e.preventDefault(); keys.left = true; }
      else if (k === 'ArrowRight' || code === 'KeyD') { e.preventDefault(); keys.right = true; }
      else if (k === ' ' || code === 'Space' || k === 'ArrowUp') { e.preventDefault(); if (!e.repeat) action(); }
      else if (k === 'Enter' && onPage && mode !== 'play') { e.preventDefault(); action(); }
      else if (k === 'p' || k === 'P' || k === 'Escape') {
        if (mode === 'play') { e.preventDefault(); pause(); }
        else if (mode === 'pause' && k !== 'Escape') { e.preventDefault(); resume(); }
      } else if (k === 'ArrowDown') { if (mode === 'play') e.preventDefault(); }
    }
    function onKeyUp(e) {
      const k = e.key, code = e.code;
      if (k === 'ArrowLeft' || code === 'KeyA') keys.left = false;
      if (k === 'ArrowRight' || code === 'KeyD') keys.right = false;
    }
    const toWorldX = (clientX) => { const r = cv.getBoundingClientRect(); return (clientX - r.left) / r.width * W; };
    const ptr = { id: null, x0: 0, y0: 0, t0: 0, lastX: 0, moved: 0 };
    function onDown(e) {
      if (P.isModalOpen()) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      cv.focus({ preventScroll: true });
      try { cv.setPointerCapture(e.pointerId); } catch {}
      touchMode = e.pointerType !== 'mouse';
      ptr.id = e.pointerId; ptr.x0 = e.clientX; ptr.y0 = e.clientY; ptr.t0 = performance.now(); ptr.lastX = e.clientX; ptr.moved = 0;
      if (mode !== 'play') { action(); ptr.id = null; return; }
      if (!touchMode) { pointerX = toWorldX(e.clientX); action(); }
    }
    function onMove(e) {
      if (e.pointerType === 'mouse') {
        touchMode = false;
        if (mode === 'play' && !keys.left && !keys.right) pointerX = toWorldX(e.clientX);
        return;
      }
      if (ptr.id !== e.pointerId || mode !== 'play') return;
      const r = cv.getBoundingClientRect();
      const dx = (e.clientX - ptr.lastX) / r.width * W * 1.25;
      ptr.lastX = e.clientX;
      ptr.moved += Math.abs(e.clientX - ptr.x0) + Math.abs(e.clientY - ptr.y0) > 0 ? Math.abs(dx) : 0;
      pointerX = clamp((pointerX == null ? S.pad.x : pointerX) + dx, S.pad.w / 2, W - S.pad.w / 2);
    }
    function onUp(e) {
      if (ptr.id !== e.pointerId) return;
      ptr.id = null;
      if (e.pointerType !== 'mouse' && mode === 'play') {
        const short = performance.now() - ptr.t0 < 350 && Math.abs(e.clientX - ptr.x0) < 12 && Math.abs(e.clientY - ptr.y0) < 12;
        if (short) action();
      }
    }
    function onVis() { if (document.hidden) pause(); last = performance.now(); }
    function onBlur() { pause(); keys.left = keys.right = false; }

    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
    const noCtx = (e) => e.preventDefault();
    cv.addEventListener('contextmenu', noCtx);
    const ro = new ResizeObserver(function inboxResize() { if (Math.round(el.clientWidth) !== cssW) resize(); });
    ro.observe(el);
    cv.classList.add('idle');
    resize();
    raf = requestAnimationFrame(frame);

    // test hook (not used by the hub)
    wrap._inbox = {
      get state() { return { mode, level: S.level, score: S.score, lives: S.lives, balls: S.balls.map((b) => ({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, stuck: b.stuck })), bricks: S.bricks.length, breakable: breakableLeft(), pad: { ...S.pad }, W, H, narrow, family: S.family, pus: S.pus.length, wideT: S.wideT, slowT: S.slowT, stickyT: S.stickyT, clearing: S.clearing, banner: S.banner, combo: S.combo, G }; },
      step(n) { for (let i = 0; i < n; i++) step(DT); },
      stop() { cancelAnimationFrame(raf); raf = 0; },
      run() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } },
      render,
      setBricks(list) { S.bricks = list.map((b) => ({ flash: 0, wob: 0, appear: -1, seed: 1, label: LABELS[0], hp: b.type === 'u' ? 2 : b.type === 's' ? Infinity : 1, h: G.bh, w: S.bw, ...b })); },
      setBall(o) { S.balls = [{ x: W / 2, y: H / 2, vx: 0, vy: 0, stuck: null, rot: 0, spin: 0, trail: [], ...o }]; S.serve = false; },
      set(k, v) { S[k] = v; },
      get S() { return S; },
      action, applyPowerUp: (k) => applyPowerUp(k, S.pad.x, S.pad.y), loseBall, speedFor, makeLayout, levelClear,
      padTo(x) { S.pad.x = x; S.pad.prevX = x; pointerX = x; },
    };

    return {
      destroy() {
        cancelAnimationFrame(raf);
        raf = 0;
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
        document.removeEventListener('visibilitychange', onVis);
        cv.removeEventListener('contextmenu', noCtx);
        ro.disconnect();
      },
    };
  }

  const ICON = '<svg viewBox="0 0 64 64">' +
    '<rect x="6" y="9" width="15" height="9" rx="2" fill="#fff"/><rect x="24.5" y="9" width="15" height="9" rx="2" fill="#fff" opacity=".7"/><rect x="43" y="9" width="15" height="9" rx="2" fill="#fff"/>' +
    '<path d="M6.8 9.8l7.2 4.6 7.2-4.6M43.8 9.8l7.2 4.6 7.2-4.6" fill="none" stroke="#e0457b" stroke-width="1.6"/>' +
    '<rect x="15" y="21" width="15" height="9" rx="2" fill="#fff" opacity=".85"/><path d="M15.8 21.8l7.2 4.6 7.2-4.6" fill="none" stroke="#e0457b" stroke-width="1.6"/>' +
    '<path d="M40 22l4 4M44 22l-4 4" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>' +
    '<path d="M37 30l-6 10" stroke="#fff" stroke-width="2" stroke-dasharray="2 3" stroke-linecap="round" opacity=".8"/>' +
    '<circle cx="29" cy="44" r="5.5" fill="#fff"/><path d="M26 43l3 1.5 3-3M29 44.5v3" stroke="#e0457b" stroke-width="1.1" fill="none" opacity=".6"/>' +
    '<rect x="10" y="51" width="38" height="8" rx="3" fill="#fff"/><path d="M14 54h2M18 54h2M22 54h2M26 54h2M30 54h2M34 54h2M38 54h2M42 54h2" stroke="#e0457b" stroke-width="1.6" stroke-linecap="round"/></svg>';

  P.register({
    id: ID,
    name: 'Inbox Zero',
    kind: 'arcade',
    tagline: 'Kaats je inbox leeg met een prop papier.',
    color: '#e0457b',
    icon: ICON,
    howTo:
      '<p>Je inbox loopt over! Kaats een prop papier met je laptop tegen de e-mails tot er niets meer over is. Elk level is een nieuwe stapel mail en de prop gaat steeds sneller.</p>' +
      '<ul><li><b>Gewone mail</b>: één keer raken (10 punten).</li>' +
      '<li><b>Urgent</b> (rood, met !): twee keer raken, eerst krijgt hij een barst (25 punten).</li>' +
      '<li><b>Nieuwsbrief</b> (geel, met ster): laat een extraatje vallen.</li>' +
      '<li><b>Spam</b> (grijs): onverwoestbaar, kaats eromheen.</li></ul>' +
      '<p><b>Extraatjes</b> om op te vangen: breed scherm, +2 proppen, zandloper (langzamer), plakbriefje (prop blijft plakken, lanceer opnieuw) en heel soms een extra koffie (leven). Je begint met drie koffies.</p>' +
      '<p>Raak je meerdere mails zonder dat de prop je laptop raakt, dan loopt je <b>combo</b> op en tellen punten dubbel of meer. Een lege inbox geeft 50 punten × het level.</p>' +
      '<p><b>Besturing</b>: muis bewegen of met je vinger slepen; \u2190 \u2192 of A/D op het toetsenbord. Spatie, klik of tik lanceert. P of Escape pauzeert.</p>',
    mount,
  });
})();
