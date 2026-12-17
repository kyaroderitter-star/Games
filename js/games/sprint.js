/* Pauze — Sprint: Bakkie de koffiebeker rent door het kantoor. Springen, bukken, bonen pakken. */
(() => {
  const P = window.Pauze;
  const ID = 'sprint';

  /* ---------- tuning (world units, seconds) ---------- */
  const DT = 1 / 240;              // fixed physics step: identical at 60/120/144 Hz
  const GRAV = 2700, LOW_GRAV = 1080, JUMP_V = 640, HOLD_MAX = 0.18;
  const FALL_GRAV = 7600;          // fast-fall when ducking in the air
  const SPEED0 = 380, SPEED_MAX = 960, RAMP = 80;
  const UNITS_PER_POINT = 40;
  const HERO_W = 44, HERO_H = 52, DUCK_H = 30;
  const BEAN = 25;
  const CYCLE = 700, MILESTONE = 500;

  const CSS = `.ar-sprint{position:relative;width:100%;line-height:0;user-select:none;-webkit-user-select:none}
.ar-sprint canvas{display:block;width:100%;touch-action:none;outline:none;cursor:pointer;-webkit-tap-highlight-color:transparent;border-radius:inherit}
.ar-sprint canvas:focus-visible{box-shadow:inset 0 0 0 3px var(--sun)}`;
  function injectCss() {
    if (document.querySelector('style[data-game="' + ID + '"]')) return;
    const s = document.createElement('style');
    s.dataset.game = ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ---------- small helpers ---------- */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  function hash(n, s = 0) {
    let h = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(s + 0x632be5ab, 0xc2b2ae35);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const PAL_CACHE = new Map();
  function mix(a, b, t) {
    const A = PAL_CACHE.get(a) || (PAL_CACHE.set(a, hex(a)), PAL_CACHE.get(a));
    const B = PAL_CACHE.get(b) || (PAL_CACHE.set(b, hex(b)), PAL_CACHE.get(b));
    return 'rgb(' + Math.round(lerp(A[0], B[0], t)) + ',' + Math.round(lerp(A[1], B[1], t)) + ',' + Math.round(lerp(A[2], B[2], t)) + ')';
  }
  const pad5 = (n) => String(Math.max(0, Math.floor(n))).padStart(5, '0');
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
  const FONT = 'Fredoka, Inter, system-ui, sans-serif';
  const INK = '#16171c';

  /* =========================================================
     Obstacle catalogue. hit: [x, yFromBottom, w, h] (forgiving boxes)
     ========================================================= */
  const KINDS = {
    stapler: { w: 46, h: 22, hit: [[4, 0, 38, 13], [8, 13, 28, 7]] },
    stack1: { w: 32, h: 26, hit: [[4, 0, 24, 23]] },
    stack2: { w: 32, h: 40, hit: [[4, 0, 24, 37]] },
    stack3: { w: 34, h: 52, hit: [[4, 0, 26, 49]] },
    bin: { w: 34, h: 40, hit: [[5, 0, 24, 36]] },
    chair: { w: 48, h: 66, hit: [[6, 0, 34, 32], [28, 32, 14, 30]] },
    plane: { w: 44, h: 18, hit: [[8, 4, 30, 10]], fly: true },
    drone: { w: 48, h: 30, hit: [[9, 5, 30, 20]], fly: true },
  };
  const LIFT = { low: 6, mid: 32, high: 76 };

  function mount(el, ctx) {
    injectCss();
    el.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'ar-sprint';
    const cv = document.createElement('canvas');
    cv.tabIndex = 0;
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', 'Sprint: spring met spatie of pijltje omhoog, buk met pijltje omlaag. Tik om te springen, tik onderin of veeg omlaag om te bukken.');
    wrap.appendChild(cv);
    el.appendChild(wrap);
    const c = cv.getContext('2d');

    /* ---------- view ---------- */
    let W = 800, H = 300, GY = 254, HX = 74, scale = 1, dpr = 1, cssW = 0;
    function resize() {
      const w = Math.max(1, Math.round(el.clientWidth || wrap.clientWidth || 320));
      const wide = w >= 700;
      W = wide ? 800 : 600;
      H = wide ? W * 6 / 16 : W * 10 / 16;
      GY = H - 46;
      HX = wide ? 74 : 46;
      cssW = w;
      const cssH = Math.round(w * H / W);
      dpr = Math.min(3, window.devicePixelRatio || 1);
      scale = w / W;
      cv.style.height = cssH + 'px';
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(cssH * dpr);
      render(1);
    }

    /* ---------- state ---------- */
    let mode = 'ready'; // ready | play | pause | over
    let S = null;
    let result = null, officeBest = 0, hiAtStart = 0;
    let themeDark = false, themeT = 0;
    const reduced = P.reducedMotion();
    const input = { jump: false, duck: false, buffer: 0, touchDuck: null, touchJump: null };

    function fresh() {
      return {
        t: 0, cam: 0, camPrev: 0, speed: SPEED0, bonus: 0, score: 0,
        hero: { y: 0, yPrev: 0, vy: 0, ground: true, duck: false, hold: 0, holding: false, coyote: 0, run: 0, squash: 0, dead: false, rot: 0, deadVy: 0 },
        obs: [], beans: [], parts: [], nextX: 640, lastKind: '', streak: 0,
        night: themeDark ? 0.1 : 0, flash: 0, milestone: 0, shake: 0, overT: 0, idle: 0,
      };
    }
    S = fresh();

    function checkTheme() {
      const a = document.documentElement.getAttribute('data-theme');
      let d = a === 'dark';
      if (!a) { try { d = matchMedia('(prefers-color-scheme: dark)').matches; } catch {} }
      themeDark = d;
    }
    checkTheme();
    S.night = themeDark ? 0.1 : 0;

    /* ---------- spawning ---------- */
    const rnd = Math.random;
    const pickW = (list) => {
      let sum = 0;
      for (const [, w] of list) sum += w;
      let x = rnd() * sum;
      for (const [k, w] of list) if ((x -= w) <= 0) return k;
      return list[list.length - 1][0];
    };
    function addObs(kind, x, lift = 0, extra = {}) {
      const K = KINDS[kind];
      const o = { kind, x, w: K.w, h: K.h, lift, vx: 0, ph: rnd() * 6.28, xPrev: x, ...extra };
      S.obs.push(o);
      return o;
    }
    function spawnGroup() {
      const sc = S.score;
      const sp = Math.min(SPEED_MAX, S.speed * 1.06 + 10);
      const list = [['ground', 10]];
      if (sc > 140) list.push(['chair', 3.2], ['double', 2.6]);
      if (sc > 240) list.push(['planeLow', 2.2], ['planeHigh', 1.6]);
      if (sc > 380) list.push(['planeMid', 2.6], ['droneMid', 2], ['droneHigh', 1]);
      if (sc > 650) list.push(['triple', 1.8], ['combo', 1.8]);
      let g = pickW(list);
      if (g === S.lastKind && g !== 'ground') g = 'ground';
      S.lastKind = g;
      const x = S.nextX, rel = sp;
      let width = 0;
      if (g === 'ground') {
        const k = pickW([['stapler', 3], ['stack1', 3], ['stack2', sc > 60 ? 3 : 1], ['bin', 3], ['stack3', sc > 200 ? 2 : 0]]);
        width = addObs(k, x).w;
      } else if (g === 'chair') {
        width = addObs('chair', x).w;
      } else if (g === 'double' || g === 'triple') {
        const n = g === 'double' ? 2 : 3;
        for (let i = 0; i < n; i++) {
          const k = pickW([['stapler', 2], ['stack1', 3]]);
          const o = addObs(k, x + width);
          width += o.w + 2;
        }
      } else if (g === 'combo') {
        // small item, then a duck-under plane after a fair breath
        const a = addObs(pickW([['stapler', 1], ['stack1', 1], ['bin', 1]]), x);
        const gap = sp * 0.8 + 80;
        const px0 = x + a.w + gap;
        const pl = addObs('plane', px0 + 70 * (px0 - S.cam - HX) / sp, LIFT.mid, { vx: -70 });
        width = a.w + gap + pl.w;
      } else {
        const fly = g.startsWith('plane') ? 'plane' : 'drone';
        const lift = LIFT[g.endsWith('Low') ? 'low' : g.endsWith('Mid') ? 'mid' : 'high'];
        const vx = fly === 'plane' ? -(55 + rnd() * 60) : -25;
        // spawn further out so that it reaches the hero exactly at the planned spot
        const o = addObs(fly, x + -vx * (x - S.cam - HX) / sp, lift, { vx });
        width = o.w;
      }
      // fair gap: enough to land and react before the next pattern, scaled with speed
      const minGap = rel * 0.66 + 90;
      const gap = minGap * (1 + rnd() * (sc < 100 ? 1.1 : 0.85));
      // coffee beans in roomy gaps
      if (gap > 300 && rnd() < 0.42) {
        const bx = x + width + gap * 0.5;
        const pattern = rnd();
        if (pattern < 0.4) S.beans.push({ x: bx, lift: 14, got: 0 });
        else if (pattern < 0.75) for (let i = -1; i <= 1; i++) S.beans.push({ x: bx + i * 26, lift: 62 + (i ? 0 : 14), got: 0 });
        else S.beans.push({ x: bx, lift: 92, got: 0 });
      }
      S.nextX = x + width + gap;
    }

    /* ---------- particles ---------- */
    function puff(x, y, n, opts) {
      for (let i = 0; i < n && S.parts.length < 200; i++) {
        const a = opts.angle != null ? opts.angle + (rnd() - 0.5) * (opts.spread || 1) : rnd() * Math.PI * 2;
        const v = (opts.v || 60) * (0.4 + rnd() * 0.8);
        S.parts.push({
          x, y, vx: Math.cos(a) * v + (opts.vx || 0), vy: Math.sin(a) * v + (opts.vy || 0),
          life: 0, max: (opts.life || 0.5) * (0.6 + rnd() * 0.7), size: (opts.size || 3) * (0.6 + rnd() * 0.8),
          color: Array.isArray(opts.color) ? opts.color[(rnd() * opts.color.length) | 0] : opts.color, g: opts.g || 0, kind: opts.kind || 'dot', text: opts.text,
        });
      }
    }

    /* ---------- control ---------- */
    function start() {
      S = fresh();
      result = null;
      officeBest = ctx.officeBest ? +ctx.officeBest() || 0 : 0;
      hiAtStart = ctx.best || 0;
      mode = 'play';
      input.buffer = 0;
    }
    function jumpPress() {
      if (mode === 'ready') { start(); return; }
      if (mode === 'pause') { mode = 'play'; last = performance.now(); return; }
      if (mode === 'over') { if (S.overT > 0.45) start(); return; }
      input.jump = true;
      input.buffer = 0.12;
    }
    function jumpRelease() { input.jump = false; }
    function duckPress() {
      if (mode !== 'play') return;
      input.duck = true;
    }
    function duckRelease() { input.duck = false; }
    function pause() { if (mode === 'play') { mode = 'pause'; input.jump = input.duck = false; } }

    /* ---------- simulation ---------- */
    function crash() {
      const h = S.hero;
      h.dead = true;
      h.deadVy = -380;
      mode = 'over';
      S.overT = 0;
      if (!reduced) S.shake = 0.38;
      const hx = S.cam + HX + HERO_W / 2, hy = GY - h.y - 40;
      puff(hx, hy, 26, { v: 230, angle: -Math.PI / 2, spread: 2.4, g: 900, life: 0.8, size: 3.4, color: ['#6b3e1f', '#8a5a2b', '#a8743d', '#4a2a14'] });
      puff(hx, hy - 6, 6, { v: 40, vy: -40, life: 0.9, size: 7, color: 'rgba(255,255,255,.75)', kind: 'puff' });
      let score = Math.floor(S.score);
      try { result = ctx.finish({ score }) || null; } catch (e) { console.error(e); result = null; }
      if (!result) result = { best: Math.max(hiAtStart, score), record: score > hiAtStart };
    }
    function heroBox() {
      const h = S.hero;
      const duck = h.duck && h.ground;
      const ht = duck ? DUCK_H : HERO_H;
      const w = duck ? HERO_W + 8 : HERO_W;
      const x = S.cam + HX + (duck ? -2 : 0);
      // forgiving: shave the edges
      return { x: x + 9, y: GY - h.y - ht + 7, w: w - 17, h: ht - 9 };
    }
    function step(dt) {
      S.camPrev = S.cam;
      const h = S.hero;
      h.yPrev = h.y;
      for (const o of S.obs) o.xPrev = o.x;
      if (mode === 'over') {
        S.overT += dt;
        S.idle += dt;
        if (h.y > -30 || h.deadVy < 0) { h.deadVy += GRAV * dt; h.y -= h.deadVy * dt; if (h.y < 0 && h.deadVy > 0) { h.y = 0; h.deadVy = 0; } }
        h.rot = lerp(h.rot, -0.42, Math.min(1, dt * 10));
        stepParts(dt);
        S.shake = Math.max(0, S.shake - dt);
        return;
      }
      if (mode !== 'play') { S.idle += dt; if (mode === 'ready') S.night = lerp(S.night, themeDark ? 0.1 : 0, Math.min(1, dt * 2)); stepParts(dt); return; }

      S.t += dt; // game clock: only advances while playing, so pauses never ramp up the speed
      S.speed = SPEED0 + (SPEED_MAX - SPEED0) * (1 - Math.exp(-S.t / RAMP));
      S.cam += S.speed * dt;
      // hero physics
      input.buffer = Math.max(0, input.buffer - dt);
      if (h.ground) h.coyote = 0.07; else h.coyote = Math.max(0, h.coyote - dt);
      if (input.buffer > 0 && (h.ground || h.coyote > 0) && !h.holding) {
        h.vy = JUMP_V; h.ground = false; h.holding = true; h.hold = 0; h.coyote = 0; input.buffer = 0; h.squash = -0.12;
        puff(S.cam + HX + HERO_W / 2, GY - 2, 4, { v: 50, angle: Math.PI, spread: 1.2, life: 0.35, size: 3, color: dustCol(), kind: 'puff' });
      }
      if (!h.ground) {
        let g = GRAV;
        if (input.duck) { g = FALL_GRAV; h.holding = false; if (h.vy > -120) h.vy = Math.min(h.vy, -120); }
        else if (h.holding && input.jump && h.vy > 0 && h.hold < HOLD_MAX) { g = LOW_GRAV; h.hold += dt; }
        else h.holding = false;
        h.vy -= g * dt;
        h.y += h.vy * dt;
        if (h.y <= 0) {
          const impact = -h.vy;
          h.y = 0; h.vy = 0; h.ground = true; h.holding = false;
          h.squash = clamp(impact / 2600, 0.06, 0.24);
          puff(S.cam + HX + HERO_W / 2, GY - 1, impact > 700 ? 9 : 5, { v: 70, angle: Math.PI, spread: 0.9, vx: -40, life: 0.45, size: 3.6, color: dustCol(), kind: 'puff' });
          puff(S.cam + HX + HERO_W / 2, GY - 1, 3, { v: 60, angle: 0, spread: 0.6, life: 0.35, size: 3, color: dustCol(), kind: 'puff' });
        }
      }
      if (!input.jump) h.holding = false;
      h.duck = input.duck && h.ground;
      h.squash = lerp(h.squash, 0, Math.min(1, dt * 14));
      h.run += (S.speed * dt) / 30;

      // world
      while (S.nextX < S.cam + W + 160) spawnGroup();
      for (const o of S.obs) {
        o.x += o.vx * dt;
        o.ph += dt * (o.kind === 'drone' ? 40 : 5);
      }
      S.obs = S.obs.filter((o) => o.x + o.w > S.cam - 80);
      S.beans = S.beans.filter((b) => b.x > S.cam - 60 && (!b.got || b.got < 1));
      // collisions
      const hb = heroBox();
      for (const o of S.obs) {
        if (o.x > hb.x + hb.w + 10 || o.x + o.w < hb.x - 10) continue;
        const K = KINDS[o.kind];
        const bob = o.kind === 'drone' ? Math.sin(o.ph * 0.1) * 3 : o.kind === 'plane' ? Math.sin(o.ph) * 2 : 0;
        for (const [rx, ry, rw, rh] of K.hit) {
          const x = o.x + rx, y = GY - o.lift - bob - ry - rh;
          if (hb.x < x + rw && hb.x + hb.w > x && hb.y < y + rh && hb.y + hb.h > y) { crash(); return; }
        }
      }
      for (const b of S.beans) {
        if (b.got) { b.got += dt * 3; continue; }
        const by = GY - b.lift - 8;
        if (Math.abs(b.x - (hb.x + hb.w / 2)) < hb.w / 2 + 10 && by > hb.y - 10 && by < hb.y + hb.h + 10) {
          b.got = 0.001;
          S.bonus += BEAN;
          puff(b.x, by, 10, { v: 120, life: 0.5, size: 2.6, color: ['#ffc928', '#ffe27a', '#fff'], kind: 'spark' });
          puff(b.x, by - 10, 1, { v: 0, vy: -50, life: 0.9, size: 1, color: '#ffc928', kind: 'txt', text: '+' + BEAN });
        }
      }
      // score, milestones, day/evening
      S.score = Math.floor(S.cam / UNITS_PER_POINT) + S.bonus;
      const ms = Math.floor(S.score / MILESTONE);
      if (ms > S.milestone) { S.milestone = ms; S.flash = 0.9; }
      S.flash = Math.max(0, S.flash - dt);
      const base = themeDark ? 0.1 : 0;
      const target = Math.floor(S.score / CYCLE) % 2 ? 1 : base;
      S.night = lerp(S.night, target, Math.min(1, dt * 0.7));
      // running dust
      if (h.ground && rnd() < dt * (S.speed / 90)) puff(S.cam + HX + 10, GY - 1, 1, { v: 30, angle: Math.PI + 0.3, spread: 0.5, life: 0.35, size: 2.2, color: dustCol(), kind: 'puff' });
      stepParts(dt);
    }
    function stepParts(dt) {
      for (const p of S.parts) {
        p.life += dt;
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'puff') { p.vx *= 1 - dt * 3; p.vy *= 1 - dt * 3; }
      }
      S.parts = S.parts.filter((p) => p.life < p.max);
    }
    const dustCol = () => (S.night > 0.5 ? 'rgba(200,200,230,.5)' : 'rgba(150,130,100,.5)');

    /* =========================================================
       Drawing
       ========================================================= */
    // colour pairs: [day, evening]
    const COL = {
      wallT: ['#f6f0e3', '#262a46'], wallB: ['#ebe2cf', '#1d2036'], base: ['#d9ccb2', '#2c2f4a'],
      skyT: ['#8fc8ff', '#0b1030'], skyB: ['#d9efff', '#2b2a5c'], city: ['#b2c3d6', '#141936'], city2: ['#c8d5e3', '#1c2246'],
      frame: ['#cbbd9f', '#3a3d5c'], floor: ['#d8c8aa', '#2f3048'], floor2: ['#cdbb99', '#292a40'], edge: ['#a8946e', '#4a4b6e'],
      hud: ['#2b2635', '#f1eefb'], hudSub: ['#7d7466', '#a9a6c4'], steam: ['#9a8f80', '#f2f0ff'],
    };
    const col = (k, n) => mix(COL[k][0], COL[k][1], n);
    // background furniture is washed towards the wall colour so the foreground always pops
    const FADE = new Map();
    const F = (h) => { let v = FADE.get(h); if (!v) { v = mix(h, '#efe8d8', 0.42); FADE.set(h, v); } return v; };

    function drawWindows(cam, n, lights) {
      const par = 0.15, S0 = 300, wx0 = 40, ww = 196, top = 24, bot = GY - 108;
      const off = cam * par;
      const k0 = Math.floor((off - wx0 - ww) / S0), k1 = Math.ceil((off + W) / S0);
      for (let k = k0; k <= k1; k++) {
        const x = k * S0 - off + wx0;
        if (!lights) {
          c.fillStyle = col('frame', n);
          rr(c, x - 7, top - 7, ww + 14, bot - top + 16, 5); c.fill();
          const g = c.createLinearGradient(0, top, 0, bot);
          g.addColorStop(0, col('skyT', n)); g.addColorStop(1, col('skyB', n));
          c.fillStyle = g;
          c.fillRect(x, top, ww, bot - top);
        }
        c.save();
        c.beginPath(); c.rect(x, top, ww, bot - top); c.clip();
        if (!lights) {
          // clouds by day, stars by night
          if (n < 0.6) {
            c.fillStyle = 'rgba(255,255,255,' + (0.8 * (1 - n / 0.6)).toFixed(3) + ')';
            for (let i = 0; i < 2; i++) {
              const cx = x + hash(k, 50 + i) * ww, cy = top + 14 + hash(k, 60 + i) * 30;
              c.beginPath(); c.ellipse(cx, cy, 18, 6, 0, 0, 7); c.ellipse(cx + 10, cy - 4, 11, 6, 0, 0, 7); c.fill();
            }
          }
          if (n > 0.4) {
            c.fillStyle = 'rgba(255,255,240,' + ((n - 0.4) * 1.4).toFixed(3) + ')';
            for (let i = 0; i < 9; i++) c.fillRect(x + hash(k, 70 + i) * ww, top + hash(k, 80 + i) * (bot - top) * 0.5, 1.4, 1.4);
          }
        }
        // skyline: two depths
        for (let layer = 0; layer < 2; layer++) {
          let bx = x - 6 - hash(k, 90 + layer) * 20;
          let i = 0;
          while (bx < x + ww) {
            const bw = 18 + hash(k * 31 + i, 3 + layer) * 26;
            const bh = (layer ? 30 : 46) + hash(k * 31 + i, 7 + layer) * (layer ? 40 : 52);
            const by = bot - bh;
            if (!lights) {
              c.fillStyle = col(layer ? 'city' : 'city2', n);
              c.fillRect(bx, by, bw - 2, bh);
              if (hash(k * 31 + i, 11) < 0.25 && !layer) c.fillRect(bx + bw / 2 - 2, by - 8, 2, 8);
            } else if (layer === 1) {
              c.fillStyle = 'rgba(255,214,107,' + (0.85 * n).toFixed(3) + ')';
              for (let wy = by + 5; wy < bot - 4; wy += 7) for (let wx = bx + 3; wx < bx + bw - 5; wx += 6) {
                if (hash(Math.floor(wx * 7 + wy * 13), k) < 0.33) c.fillRect(wx, wy, 2.5, 3);
              }
            }
            bx += bw; i++;
          }
        }
        c.restore();
        if (!lights) {
          c.fillStyle = col('frame', n);
          c.fillRect(x + ww / 2 - 2.5, top, 5, bot - top);
          c.fillRect(x, top + (bot - top) * 0.42, ww, 4);
          c.fillStyle = mix('#efe4cc', '#4a4d6e', n);
          rr(c, x - 12, bot + 4, ww + 24, 7, 3); c.fill();
        }
      }
    }
    function drawLamps(cam, n, glow) {
      const par = 0.55, S0 = 270;
      const off = cam * par;
      const k0 = Math.floor((off - 200) / S0), k1 = Math.ceil((off + W + 60) / S0);
      for (let k = k0; k <= k1; k++) {
        const x = k * S0 - off + 120;
        if (glow) {
          if (n < 0.05) continue;
          const g = c.createRadialGradient(x, 24, 4, x, 70, GY * 0.75);
          g.addColorStop(0, 'rgba(255,214,140,' + (0.32 * n).toFixed(3) + ')');
          g.addColorStop(1, 'rgba(255,214,140,0)');
          c.fillStyle = g;
          c.beginPath(); c.moveTo(x - 12, 24); c.lineTo(x + 12, 24); c.lineTo(x + 95, GY); c.lineTo(x - 95, GY); c.closePath(); c.fill();
          c.fillStyle = 'rgba(255,236,180,' + n.toFixed(3) + ')';
          c.beginPath(); c.ellipse(x, 25, 8, 3, 0, 0, 7); c.fill();
          continue;
        }
        c.strokeStyle = mix('#8f8470', '#555872', n); c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 14); c.stroke();
        c.fillStyle = mix('#3c4152', '#2a2d40', n);
        c.beginPath(); c.moveTo(x - 6, 13); c.lineTo(x + 6, 13); c.lineTo(x + 15, 24); c.lineTo(x - 15, 24); c.closePath(); c.fill();
      }
    }
    function drawFurniture(cam, n, glow) {
      const par = 0.4, S0 = 230;
      const off = cam * par;
      const k0 = Math.floor((off - 260) / S0), k1 = Math.ceil((off + W + 40) / S0);
      const fy = GY - 3;
      for (let k = k0; k <= k1; k++) {
        const kind = Math.floor(hash(k, 1) * 7);
        const x = k * S0 - off + hash(k, 2) * 60;
        if (glow) {
          if (n < 0.05) continue;
          if (kind === 0 || kind === 5) {
            const mx = x + 34, my = fy - 92;
            c.fillStyle = 'rgba(120,180,255,' + (0.85 * n).toFixed(3) + ')';
            c.fillRect(mx + 3, my + 3, 40, 24);
            const g = c.createRadialGradient(mx + 23, my + 15, 2, mx + 23, my + 15, 50);
            g.addColorStop(0, 'rgba(110,170,255,' + (0.22 * n).toFixed(3) + ')');
            g.addColorStop(1, 'rgba(110,170,255,0)');
            c.fillStyle = g; c.fillRect(mx - 30, my - 35, 106, 100);
          }
          continue;
        }
        if (kind === 0 || kind === 5) {
          // desk with monitor (+ plant on 5)
          c.fillStyle = F('#b6a283'); c.fillRect(x, fy - 56, 128, 7);
          c.fillStyle = F('#8c7d66'); c.fillRect(x + 6, fy - 49, 5, 49); c.fillRect(x + 117, fy - 49, 5, 49);
          c.fillStyle = F('#a3917a'); c.fillRect(x + 80, fy - 49, 36, 30);
          c.fillStyle = F('#c3b294'); c.fillRect(x + 83, fy - 45, 30, 2); c.fillRect(x + 83, fy - 33, 30, 2);
          c.fillStyle = F('#454a5a'); rr(c, x + 34, fy - 92, 46, 30, 3); c.fill();
          c.fillStyle = F('#9cc3e6'); c.fillRect(x + 37, fy - 89, 40, 24);
          c.fillStyle = F('#454a5a'); c.fillRect(x + 54, fy - 62, 6, 6); c.fillRect(x + 46, fy - 57, 22, 2);
          c.fillStyle = F('#e8e2d6'); c.fillRect(x + 12, fy - 60, 16, 4);
          if (kind === 5) plant(x + 98, fy - 56, 0.6);
        } else if (kind === 1) plant(x + 30, fy, 1.15);
        else if (kind === 2) {
          // water cooler
          c.fillStyle = F('#d7dee6'); rr(c, x + 10, fy - 60, 30, 60, 4); c.fill();
          c.fillStyle = F('#b9c4cf'); c.fillRect(x + 14, fy - 40, 22, 3);
          c.fillStyle = F('#5aa0e6'); c.fillRect(x + 16, fy - 50, 3, 5); c.fillStyle = F('#e65a5a'); c.fillRect(x + 31, fy - 50, 3, 5);
          c.fillStyle = F('#86c3f5'); rr(c, x + 13, fy - 98, 24, 38, 8); c.fill();
          c.fillStyle = F('#d9eeff'); c.fillRect(x + 17, fy - 92, 3, 26);
        } else if (kind === 3) {
          // filing cabinet with desk lamp
          c.fillStyle = F('#b2aca0'); c.fillRect(x, fy - 70, 40, 70);
          c.fillStyle = F('#9d978b');
          for (let i = 0; i < 3; i++) { c.fillRect(x + 3, fy - 67 + i * 23, 34, 1.5); c.fillRect(x + 15, fy - 58 + i * 23, 10, 3); }
          c.strokeStyle = F('#5b5f6e'); c.lineWidth = 2.5; c.lineCap = 'round';
          c.beginPath(); c.moveTo(x + 10, fy - 72); c.lineTo(x + 18, fy - 92); c.lineTo(x + 30, fy - 86); c.stroke();
          c.fillStyle = F('#5b5f6e'); c.fillRect(x + 4, fy - 73, 14, 3);
        } else if (kind === 4) {
          // whiteboard on wheels
          c.fillStyle = F('#9aa0ae'); c.fillRect(x + 8, fy - 40, 3, 40); c.fillRect(x + 77, fy - 40, 3, 40);
          c.fillStyle = F('#f4f5f7'); rr(c, x, fy - 100, 88, 60, 3); c.fill();
          c.strokeStyle = F('#9aa0ae'); c.lineWidth = 2; c.stroke();
          c.strokeStyle = F('#4a7be0'); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + 10, fy - 60); c.lineTo(x + 28, fy - 75); c.lineTo(x + 44, fy - 66); c.lineTo(x + 70, fy - 88); c.stroke();
          c.strokeStyle = F('#e0573f'); c.beginPath(); c.moveTo(x + 10, fy - 90); c.lineTo(x + 36, fy - 90); c.moveTo(x + 10, fy - 84); c.lineTo(x + 28, fy - 84); c.stroke();
        }
        // kind 6: open floor space
      }
    }
    function plant(x, y, s) {
      c.save(); c.translate(x, y); c.scale(s, s);
      c.fillStyle = F('#6aa06a');
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + (i - 3) * 0.38;
        c.beginPath(); c.ellipse(Math.cos(a) * 15, -30 + Math.sin(a) * 15, 6, 15, a + Math.PI / 2, 0, 7); c.fill();
      }
      c.fillStyle = F('#4f8a55');
      c.beginPath(); c.ellipse(0, -40, 5, 14, 0, 0, 7); c.fill();
      c.fillStyle = F('#c96f4a'); c.beginPath(); c.moveTo(-12, -22); c.lineTo(12, -22); c.lineTo(9, 0); c.lineTo(-9, 0); c.closePath(); c.fill();
      c.fillStyle = F('#b45d3b'); c.fillRect(-13, -24, 26, 4);
      c.restore();
    }
    function drawFloor(cam, n) {
      c.fillStyle = col('floor', n);
      c.fillRect(0, GY, W, H - GY);
      // carpet tiles in perspective
      c.strokeStyle = col('floor2', n); c.lineWidth = 1.5;
      const S0 = 92, off = cam % S0;
      c.beginPath();
      for (let x = -off - S0; x < W + S0; x += S0) { c.moveTo(x, GY); c.lineTo(x - 26, H); }
      c.moveTo(0, GY + 17); c.lineTo(W, GY + 17);
      c.stroke();
      c.fillStyle = col('floor2', n);
      const off2 = cam % 37;
      for (let x = -off2; x < W; x += 37) c.fillRect(x + ((x + cam) * 0.37 % 11), GY + 26 + ((x + cam) * 0.91 % 14), 2, 2);
      c.fillStyle = col('edge', n); c.fillRect(0, GY, W, 2.5);
      c.fillStyle = 'rgba(255,255,255,' + (0.25 * (1 - n)).toFixed(3) + ')'; c.fillRect(0, GY + 2.5, W, 1.5);
    }
    function shadow(x, w, lift) {
      const s = clamp(1 - lift / 160, 0.35, 1);
      c.fillStyle = 'rgba(20,15,30,' + (0.18 * s).toFixed(3) + ')';
      c.beginPath(); c.ellipse(x + w / 2, GY + 1.5, (w / 2) * s, 3.2 * s, 0, 0, 7); c.fill();
    }

    /* ---------- sprites ---------- */
    function drawObstacle(o, x, n) {
      const by = GY - o.lift;
      c.save();
      c.lineJoin = 'round'; c.lineCap = 'round';
      const outline = n > 0.5 ? 'rgba(255,255,255,.22)' : 'rgba(22,23,28,.85)';
      switch (o.kind) {
        case 'stapler': {
          shadow(x, o.w, 0);
          c.fillStyle = '#2f3340'; rr(c, x + 2, by - 9, 42, 9, 3); c.fill();
          c.fillStyle = '#c9ced8'; c.fillRect(x + 4, by - 11, 30, 2.5);
          c.fillStyle = '#e8453c'; c.beginPath(); c.moveTo(x + 2, by - 11); c.lineTo(x + 36, by - 21); c.quadraticCurveTo(x + 45, by - 22, x + 44, by - 13); c.lineTo(x + 40, by - 10); c.closePath(); c.fill();
          c.strokeStyle = outline; c.lineWidth = 1.4; c.stroke();
          c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.moveTo(x + 8, by - 13); c.lineTo(x + 34, by - 19.5); c.lineTo(x + 34, by - 17.5); c.lineTo(x + 8, by - 11.5); c.fill();
          c.fillStyle = '#2f3340'; c.beginPath(); c.arc(x + 39, by - 12, 2.4, 0, 7); c.fill();
          break;
        }
        case 'stack1': case 'stack2': case 'stack3': {
          shadow(x, o.w, 0);
          const sheets = Math.round(o.h / 6.5);
          for (let i = 0; i < sheets; i++) {
            const sy = by - (i + 1) * (o.h / sheets);
            const dx = Math.sin(i * 2.3 + o.x) * 2.2;
            c.fillStyle = i % 3 === 2 ? '#fff7d1' : i % 4 === 1 ? '#e6f0ff' : '#fbfbf8';
            c.fillRect(x + 2 + dx, sy, o.w - 4, o.h / sheets - 0.6);
            c.fillStyle = 'rgba(40,40,60,.18)';
            c.fillRect(x + 2 + dx, sy + o.h / sheets - 1.4, o.w - 4, 0.9);
          }
          c.strokeStyle = outline; c.lineWidth = 1.2; c.strokeRect(x + 1.5, by - o.h, o.w - 3, o.h);
          // binder clip
          c.fillStyle = '#2f3340'; c.fillRect(x + o.w / 2 - 6, by - o.h - 1, 12, 5);
          c.strokeStyle = '#9aa1b0'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + o.w / 2 - 4, by - o.h); c.lineTo(x + o.w / 2 - 2, by - o.h - 7); c.lineTo(x + o.w / 2 + 2, by - o.h - 7); c.lineTo(x + o.w / 2 + 4, by - o.h); c.stroke();
          break;
        }
        case 'bin': {
          shadow(x, o.w, 0);
          // crumpled paper ball
          c.fillStyle = '#f4f4ef'; c.beginPath(); c.arc(x + 19, by - 38, 7, 0, 7); c.fill();
          c.strokeStyle = 'rgba(60,60,80,.45)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x + 14, by - 40); c.lineTo(x + 19, by - 37); c.lineTo(x + 23, by - 42); c.moveTo(x + 17, by - 34); c.lineTo(x + 22, by - 36); c.stroke();
          c.fillStyle = '#3d7bd9'; c.beginPath(); c.moveTo(x + 2, by - 36); c.lineTo(x + 32, by - 36); c.lineTo(x + 28, by); c.lineTo(x + 6, by); c.closePath(); c.fill();
          c.strokeStyle = outline; c.lineWidth = 1.4; c.stroke();
          c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1;
          c.beginPath();
          for (let i = 1; i < 6; i++) { const t = i / 6; c.moveTo(lerp(x + 2, x + 32, t), by - 36); c.lineTo(lerp(x + 6, x + 28, t), by); }
          c.stroke();
          c.fillStyle = '#2c5fb0'; rr(c, x, by - 39, 34, 5, 2); c.fill();
          break;
        }
        case 'chair': {
          shadow(x, o.w, 0);
          c.strokeStyle = '#8d93a3'; c.lineWidth = 3;
          c.beginPath(); c.moveTo(x + 4, by - 4); c.lineTo(x + 44, by - 4); c.moveTo(x + 24, by - 4); c.lineTo(x + 24, by - 26); c.stroke();
          c.fillStyle = '#2a2c36';
          for (const wx of [x + 5, x + 24, x + 43]) { c.beginPath(); c.arc(wx, by - 2.5, 2.8, 0, 7); c.fill(); }
          // seat
          c.fillStyle = '#33415e'; rr(c, x + 6, by - 34, 36, 9, 4); c.fill();
          c.strokeStyle = outline; c.lineWidth = 1.4; c.stroke();
          // backrest
          c.strokeStyle = '#8d93a3'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 36, by - 30); c.lineTo(x + 38, by - 40); c.stroke();
          c.fillStyle = '#33415e'; rr(c, x + 30, by - 66, 14, 28, 6); c.fill();
          c.strokeStyle = outline; c.lineWidth = 1.4; c.stroke();
          c.fillStyle = 'rgba(255,255,255,.18)'; rr(c, x + 33, by - 62, 4, 18, 2); c.fill();
          // armrest
          c.fillStyle = '#2a2c36'; rr(c, x + 10, by - 44, 18, 4, 2); c.fill(); c.fillRect(x + 22, by - 42, 3, 9);
          break;
        }
        case 'plane': {
          const bob = Math.sin(o.ph) * 2;
          const y = by - bob;
          if (o.lift < 30) shadow(x, o.w, o.lift);
          c.strokeStyle = n > 0.5 ? 'rgba(255,255,255,.25)' : 'rgba(60,60,90,.28)'; c.lineWidth = 1.2; c.setLineDash([3, 5]);
          c.beginPath(); c.moveTo(x + 44, y - 9); c.lineTo(x + 70, y - 10 + Math.sin(o.ph - 1) * 2); c.stroke(); c.setLineDash([]);
          c.fillStyle = '#ffffff';
          c.beginPath(); c.moveTo(x + 2, y - 10); c.lineTo(x + 44, y - 17); c.lineTo(x + 30, y - 9); c.closePath(); c.fill();
          c.strokeStyle = outline; c.lineWidth = 1.3; c.stroke();
          c.fillStyle = '#dfe5f1';
          c.beginPath(); c.moveTo(x + 2, y - 10); c.lineTo(x + 30, y - 9); c.lineTo(x + 40, y - 3); c.closePath(); c.fill();
          c.stroke();
          c.strokeStyle = 'rgba(60,70,110,.5)'; c.lineWidth = 1;
          c.beginPath(); c.moveTo(x + 4, y - 10); c.lineTo(x + 36, y - 13); c.stroke();
          break;
        }
        case 'drone': {
          const bob = Math.sin(o.ph * 0.1) * 3;
          const y = by - bob;
          if (o.lift < 50) shadow(x, o.w, o.lift);
          // rotors
          c.strokeStyle = '#2f3340'; c.lineWidth = 2;
          c.beginPath(); c.moveTo(x + 10, y - 26); c.lineTo(x + 10, y - 20); c.moveTo(x + 38, y - 26); c.lineTo(x + 38, y - 20); c.stroke();
          c.fillStyle = 'rgba(80,90,110,.55)';
          const sw = Math.abs(Math.sin(o.ph)) * 9 + 3;
          c.beginPath(); c.ellipse(x + 10, y - 27, sw, 1.6, 0, 0, 7); c.ellipse(x + 38, y - 27, 12 - sw + 3, 1.6, 0, 0, 7); c.fill();
          // body: a little desk fan head with a cage
          c.fillStyle = '#e9ecf2'; rr(c, x + 6, y - 21, 36, 6, 3); c.fill();
          c.strokeStyle = outline; c.lineWidth = 1.2; c.stroke();
          c.fillStyle = '#3fb5a3'; c.beginPath(); c.arc(x + 24, y - 10, 10, 0, 7); c.fill();
          c.stroke();
          c.save(); c.translate(x + 24, y - 10); c.rotate(o.ph * 0.6);
          c.fillStyle = 'rgba(255,255,255,.85)';
          for (let i = 0; i < 3; i++) { c.rotate(2.094); c.beginPath(); c.ellipse(0, -5, 2.4, 4.6, 0, 0, 7); c.fill(); }
          c.restore();
          c.strokeStyle = 'rgba(30,40,60,.6)'; c.lineWidth = 0.8;
          c.beginPath(); c.arc(x + 24, y - 10, 7, 0, 7); c.moveTo(x + 14, y - 10); c.lineTo(x + 34, y - 10); c.moveTo(x + 24, y - 20); c.lineTo(x + 24, y); c.stroke();
          c.fillStyle = '#2f3340'; c.beginPath(); c.arc(x + 24, y - 10, 2, 0, 7); c.fill();
          c.fillStyle = (Math.floor((S.t + S.idle) * 4) % 2) ? '#ff5b3a' : '#ffb3a3'; c.beginPath(); c.arc(x + 40, y - 18, 1.8, 0, 7); c.fill();
          break;
        }
      }
      c.restore();
    }
    function drawBean(b, x, t) {
      const y = GY - b.lift - 8 + Math.sin(t * 5 + b.x * 0.05) * 2;
      const a = b.got ? Math.max(0, 1 - b.got) : 1;
      if (a <= 0) return;
      c.save();
      c.globalAlpha = a;
      c.translate(x, y - (b.got ? b.got * 30 : 0));
      const g = c.createRadialGradient(0, 0, 2, 0, 0, 16);
      g.addColorStop(0, 'rgba(255,201,40,.45)'); g.addColorStop(1, 'rgba(255,201,40,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 16, 0, 7); c.fill();
      c.rotate(-0.5 + Math.sin(t * 3 + b.x) * 0.15);
      c.fillStyle = '#7a4520'; c.beginPath(); c.ellipse(0, 0, 6.5, 8.5, 0, 0, 7); c.fill();
      c.strokeStyle = '#3e200b'; c.lineWidth = 1.2; c.stroke();
      c.strokeStyle = '#f3c58a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -6.5); c.bezierCurveTo(-3, -2, 3, 2, 0, 6.5); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-2.6, -3.5, 1.4, 2.4, 0.3, 0, 7); c.fill();
      c.restore();
    }
    /** Bakkie: the Pauze coffee cup. (x, y) = feet centre on the floor line. */
    function drawHero(x, y, h, t, n) {
      const duck = h.duck && h.ground && !h.dead;
      const air = !h.ground && !h.dead;
      const sq = h.squash;
      let sx = 1 + sq * 0.9, sy = 1 - sq;
      if (duck) { sx *= 1.2; sy *= 0.62; }
      if (air) { sx *= 0.96; sy *= 1.04; }
      c.save();
      c.translate(x, y);
      c.lineCap = 'round'; c.lineJoin = 'round';
      // legs
      const legLen = duck ? 5 : 9;
      const ph = h.run * 1.0;
      const run = mode === 'play' && h.ground && !h.dead;
      const idle = mode === 'ready' || mode === 'pause';
      c.strokeStyle = INK; c.lineWidth = 3.2;
      for (let i = 0; i < 2; i++) {
        const side = i ? 1 : -1;
        let ang = 0;
        if (run) ang = Math.sin(ph + i * Math.PI) * 0.75;
        else if (air) ang = i ? -0.7 : 0.4;
        else if (h.dead) ang = i ? 0.9 : -0.5;
        const hx = side * 6 * (duck ? 1.2 : 1), hy = -legLen - 1;
        const lift = run ? Math.max(0, Math.cos(ph + i * Math.PI)) * 3 : air ? 3 : 0;
        const fx = hx + Math.sin(ang) * legLen, fy = hy + Math.cos(ang) * legLen - lift;
        c.beginPath(); c.moveTo(hx, hy); c.lineTo(fx, fy); c.stroke();
        c.fillStyle = INK;
        c.beginPath(); c.ellipse(fx + 1.6, fy - 0.3, 3.6, 2.1, 0, 0, 7); c.fill();
      }
      // body
      const bob = run ? Math.abs(Math.sin(ph)) * -2 : idle ? Math.sin(t * 3) * 1.2 : 0;
      c.translate(0, -legLen + bob);
      c.rotate(h.rot + (air ? -0.06 : 0) + (run ? Math.sin(ph * 2) * 0.03 : 0));
      c.scale(sx, sy);
      // steam (behind)
      if (!h.dead) {
        const lean = mode === 'play' ? -Math.min(10, S.speed / 70) : 0;
        c.strokeStyle = col('steam', n); c.lineWidth = 2.4; c.globalAlpha = 0.75;
        for (let i = -1; i <= 1; i++) {
          const sx0 = i * 8, wob = t * 6 + i * 2;
          c.beginPath();
          c.moveTo(sx0, -40);
          c.bezierCurveTo(sx0 + Math.sin(wob) * 4 + lean * 0.3, -46, sx0 - Math.sin(wob) * 4 + lean * 0.7, -51, sx0 + lean + Math.sin(wob + 1) * 2, -57);
          c.stroke();
        }
        c.globalAlpha = 1;
      }
      // handle
      c.strokeStyle = INK; c.lineWidth = 8.2;
      c.beginPath(); c.arc(18, -20, 7.5, -Math.PI / 2, Math.PI / 2); c.stroke();
      c.strokeStyle = '#ffc928'; c.lineWidth = 5;
      c.beginPath(); c.arc(18, -20, 7.5, -Math.PI / 2, Math.PI / 2); c.stroke();
      // cup
      c.beginPath();
      c.moveTo(-18, -34); c.lineTo(18, -34); c.lineTo(15.5, -6); c.quadraticCurveTo(15, 0, 9, 0); c.lineTo(-9, 0); c.quadraticCurveTo(-15, 0, -15.5, -6); c.closePath();
      c.fillStyle = '#ffc928'; c.fill();
      c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.35)';
      c.beginPath(); c.moveTo(-13, -30); c.lineTo(-9, -30); c.lineTo(-10.5, -9); c.lineTo(-12.5, -10); c.closePath(); c.fill();
      // rim
      rr(c, -20, -38, 40, 7, 3.5);
      c.fillStyle = '#ff5b3a'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke();
      // face (looking ahead)
      c.fillStyle = INK; c.strokeStyle = INK;
      if (h.dead) {
        c.lineWidth = 2;
        for (const ex of [-1, 9]) { c.beginPath(); c.moveTo(ex - 2.6, -24.6); c.lineTo(ex + 2.6, -19.4); c.moveTo(ex + 2.6, -24.6); c.lineTo(ex - 2.6, -19.4); c.stroke(); }
        c.beginPath(); c.ellipse(4, -12.5, 2.4, 3, 0, 0, 7); c.fill();
      } else {
        const blink = idle && (t % 3.2) < 0.12;
        for (const ex of [-1, 9]) {
          if (blink) { c.lineWidth = 2; c.beginPath(); c.moveTo(ex - 2.6, -22); c.lineTo(ex + 2.6, -22); c.stroke(); continue; }
          c.beginPath(); c.arc(ex, -22, duck ? 2.6 : 3, 0, 7); c.fill();
          c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + 1, -23.2, 1, 0, 7); c.fill(); c.fillStyle = INK;
        }
        c.lineWidth = 2.2;
        c.beginPath();
        if (air) { c.ellipse(4, -14.5, 2.8, 2.4, 0, 0, 7); c.fill(); }
        else { c.moveTo(0, -16); c.quadraticCurveTo(4, -12, 8.5, -16); c.stroke(); }
      }
      c.fillStyle = 'rgba(255,91,58,.55)';
      c.beginPath(); c.arc(-7, -15, 2.6, 0, 7); c.arc(14, -15, 2.6, 0, 7); c.fill();
      c.restore();
    }

    /* ---------- HUD & overlays ---------- */
    function text(str, x, y, size, color, align = 'center', weight = 700, shadowCol) {
      c.font = weight + ' ' + size + 'px ' + FONT;
      c.textAlign = align;
      c.textBaseline = 'alphabetic';
      if (shadowCol) { c.fillStyle = shadowCol; c.fillText(str, x, y + Math.max(1.5, size * 0.06)); }
      c.fillStyle = color;
      c.fillText(str, x, y);
    }
    const px = (p) => Math.max(p, (p * 0.86) / Math.max(0.5, scale)); // keep text readable when the canvas is small
    function drawHUD(n) {
      const fs = px(17);
      const y = 14 + fs;
      const blink = S.flash > 0 && Math.floor(S.flash * 8) % 2 === 0;
      c.font = '700 ' + fs + 'px ' + FONT;
      const best = Math.max(ctx.best || 0, hiAtStart);
      const shadowC = n > 0.5 ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.7)';
      if (!blink) text(pad5(S.score), W - 16, y, fs, col('hud', n), 'right', 700, shadowC);
      const sw = c.measureText('00000').width;
      if (best > 0) text('REC ' + pad5(best), W - 30 - sw, y, fs * 0.8, col('hudSub', n), 'right', 600, shadowC);
      if (officeBest > 0 && officeBest > best && mode === 'play') text('Kantoor ' + P.fmtNum(officeBest), W - 16, y + fs * 1.05, fs * 0.66, col('hudSub', n), 'right', 600);
    }
    function fit(str, size, maxW, weight) {
      c.font = weight + ' ' + size + 'px ' + FONT;
      const w = c.measureText(str).width;
      return w > maxW ? size * maxW / w : size;
    }
    function panel(x, y, w, h) {
      c.save();
      c.shadowColor = 'rgba(10,10,30,.35)'; c.shadowBlur = 24; c.shadowOffsetY = 8;
      rr(c, x, y, w, h, 18);
      c.fillStyle = 'rgba(255,253,247,.96)';
      c.fill();
      c.restore();
    }
    function drawOverlay(n) {
      if (mode === 'ready') {
        const dark = n > 0.5;
        const tfs = px(46), sub = px(15.5);
        const best = ctx.best || 0;
        const pw = Math.min(W - 24 - (W > 700 ? 150 : 0), Math.max(tfs * 6.6, 330));
        const ph = tfs * 1.05 + sub * (best > 0 ? 5.6 : 4.2);
        const cx = W > 700 ? W / 2 + 60 : W / 2, x0 = cx - pw / 2;
        const y0 = Math.max(10, (GY - ph) / 2 - 6) + Math.sin(S.idle * 2) * 1.5;
        c.save();
        c.shadowColor = 'rgba(10,10,30,.25)'; c.shadowBlur = 20; c.shadowOffsetY = 6;
        rr(c, x0, y0, pw, ph, 18);
        c.fillStyle = dark ? 'rgba(24,24,46,.9)' : 'rgba(255,253,247,.93)'; c.fill();
        c.restore();
        let y = y0 + tfs * 0.98;
        text('Sprint', cx, y, tfs, '#ff5b3a', 'center', 700, dark ? '#000' : 'rgba(22,23,28,.85)');
        y += sub * 1.75;
        c.globalAlpha = 0.72 + Math.sin(S.idle * 4) * 0.28;
        const l1 = 'Tik of druk op spatie om te starten';
        text(l1, cx, y, fit(l1, sub, pw - 24, 700), dark ? '#fff' : INK, 'center', 700);
        c.globalAlpha = 1;
        y += sub * 1.45;
        const l2 = W > 700 ? 'Springen: spatie, \u2191 of klik (langer = hoger) \u00b7 Bukken: \u2193 of S' : 'Tik = springen \u00b7 tik onderin of veeg omlaag = bukken';
        text(l2, cx, y, fit(l2, sub * 0.8, pw - 24, 600), dark ? '#c9c6e0' : '#5b5e69', 'center', 600);
        if (best > 0) { y += sub * 1.45; text('Jouw record ' + pad5(best), cx, y, sub * 0.86, dark ? '#ffc928' : '#b0451f', 'center', 700); }
      } else if (mode === 'pause') {
        c.fillStyle = 'rgba(15,12,30,.45)'; c.fillRect(0, 0, W, H);
        text('Gepauzeerd', W / 2, H * 0.45, px(36), '#fff', 'center', 700, 'rgba(0,0,0,.4)');
        text('Tik of druk op spatie om verder te gaan', W / 2, H * 0.45 + px(30), px(15), '#fff', 'center', 600);
      } else if (mode === 'over') {
        const a = clamp((S.overT - 0.25) / 0.25, 0, 1);
        if (a <= 0) return;
        c.save();
        c.globalAlpha = a;
        c.fillStyle = 'rgba(15,12,30,.28)'; c.fillRect(0, 0, W, H);
        const big = px(40), fs = px(15);
        const rec = result && result.record && S.score > 0;
        const pw = Math.min(W - 30, Math.max(300, big * 7.4)), ph = big * 1.12 + fs * (rec ? 11.8 : 10.1);
        const x0 = (W - pw) / 2, y0 = (H - ph) / 2 + (1 - a) * 10;
        panel(x0, y0, pw, ph);
        let y = y0 + fs * 2;
        text('Au, gemorst!', W / 2, y, fs * 1.15, '#ff5b3a', 'center', 700);
        y += big * 1.12;
        text(pad5(S.score), W / 2, y, big, INK, 'center', 700);
        y += fs * 1.6;
        const best = result ? result.best : Math.max(hiAtStart, S.score);
        const rl = 'Record ' + pad5(best) + (officeBest > 0 ? '  \u00b7  Kantoor ' + P.fmtNum(Math.max(officeBest, S.score)) : '');
        text(rl, W / 2, y, fit(rl, fs * 0.92, pw - 24, 600), '#5b5e69', 'center', 600);
        if (rec) {
          y += fs * 1.7;
          const tw = fs * 8.4;
          const pulse = 1 + Math.sin(S.overT * 6) * 0.03;
          c.save(); c.translate(W / 2, y - fs * 0.35); c.scale(pulse, pulse);
          rr(c, -tw / 2, -fs * 0.95, tw, fs * 1.9, fs * 0.95); c.fillStyle = '#ffc928'; c.fill();
          text('Nieuw record!', 0, fs * 0.38, fs, INK, 'center', 700);
          c.restore();
        }
        y += fs * 1.6;
        const bw = Math.min(pw - 40, fs * 11), bh = fs * 2.7;
        overBtn = { x: W / 2 - bw / 2, y, w: bw, h: bh };
        rr(c, overBtn.x, y, bw, bh, 12); c.fillStyle = S.overT > 0.45 ? '#ff5b3a' : '#ffb2a3'; c.fill();
        text('Opnieuw', W / 2, y + bh * 0.64, fs * 1.15, '#fff', 'center', 700);
        text(touchy ? 'of tik op het spel' : 'of druk op spatie of Enter', W / 2, y + bh + fs * 1.3, fs * 0.8, '#7a7d88', 'center', 500);
        c.restore();
      }
    }
    let overBtn = null;

    function render(alpha) {
      const n = S.night;
      const cam = lerp(S.camPrev, S.cam, alpha);
      let sx = 0, sy = 0;
      if (S.shake > 0 && !reduced) { const k = (S.shake / 0.38) * 7; sx = (rnd() - 0.5) * k; sy = (rnd() - 0.5) * k; }
      c.setTransform(dpr * scale, 0, 0, dpr * scale, sx * dpr * scale, sy * dpr * scale);
      // back wall
      const g = c.createLinearGradient(0, 0, 0, GY);
      g.addColorStop(0, col('wallT', n)); g.addColorStop(1, col('wallB', n));
      c.fillStyle = g;
      c.fillRect(-10, -10, W + 20, GY + 10);
      drawWindows(cam, n, false);
      drawLamps(cam, n, false);
      drawFurniture(cam, n, false);
      c.fillStyle = col('base', n); c.fillRect(-10, GY - 8, W + 20, 8);
      // evening: dim the office, then add the things that glow
      if (n > 0.01) {
        c.fillStyle = 'rgba(16,18,46,' + (0.5 * n).toFixed(3) + ')';
        c.fillRect(-10, -10, W + 20, GY + 10);
        const e = clamp((n - 0.25) / 0.75, 0, 1);
        if (e > 0) { drawWindows(cam, e, true); drawFurniture(cam, e, true); drawLamps(cam, e, true); }
      }
      drawFloor(cam, n);
      // world
      for (const b of S.beans) { const x = b.x - cam; if (x > -20 && x < W + 20) drawBean(b, x, S.t + S.idle); }
      for (const o of S.obs) {
        const ox = lerp(o.xPrev, o.x, alpha) - cam;
        if (ox > W + 10 || ox + o.w < -10) continue;
        drawObstacle(o, ox, n);
      }
      const h = S.hero;
      const hy = lerp(h.yPrev, h.y, alpha);
      shadow(HX + 2, HERO_W - 4, Math.max(0, hy));
      drawHero(HX + HERO_W / 2, GY - hy, h, S.t + S.idle, n);
      // particles
      for (const p of S.parts) {
        const a = 1 - p.life / p.max;
        const x = p.x - cam, y = p.y;
        if (p.kind === 'txt') {
          c.globalAlpha = Math.min(1, a * 1.6);
          text(p.text, x, y, px(16), '#ffc928', 'center', 700, INK);
        } else if (p.kind === 'puff') {
          c.globalAlpha = a * 0.9;
          c.fillStyle = p.color;
          c.beginPath(); c.arc(x, y, p.size * (1.4 - a * 0.6), 0, 7); c.fill();
        } else if (p.kind === 'spark') {
          c.globalAlpha = a;
          c.fillStyle = p.color;
          c.save(); c.translate(x, y); c.rotate(p.life * 8);
          c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
          c.restore();
        } else {
          c.globalAlpha = a;
          c.fillStyle = p.color;
          c.beginPath(); c.arc(x, y, p.size, 0, 7); c.fill();
        }
      }
      c.globalAlpha = 1;
      // milestone flash
      if (S.flash > 0.6 && !reduced) {
        c.fillStyle = 'rgba(255,240,200,' + ((S.flash - 0.6) * 0.5).toFixed(3) + ')';
        c.fillRect(-10, -10, W + 20, H + 20);
      }
      if (mode !== 'ready' && !(mode === 'over' && S.overT > 0.25)) drawHUD(n);
      drawOverlay(n);
    }

    /* ---------- loop ---------- */
    let raf = 0, last = performance.now(), acc = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      let dt = (now - last) / 1000;
      last = now;
      if (!(dt > 0)) dt = 0;
      if (dt > 0.1) dt = 0.1; // tab switches / hiccups
      if (mode === 'play' && P.isModalOpen()) pause();
      themeT += dt;
      if (themeT > 1) { themeT = 0; checkTheme(); }
      acc += dt;
      let steps = 0;
      while (acc >= DT && steps < 40) { step(DT); acc -= DT; steps++; }
      if (steps >= 40) acc = 0;
      render(clamp(acc / DT, 0, 1));
    }

    /* ---------- input ---------- */
    const formTarget = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    const live = () => cv.isConnected && !P.isModalOpen();
    function onKey(e) {
      if (!live() || formTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      touchy = false;
      const k = e.key, code = e.code;
      const isJump = k === ' ' || k === 'ArrowUp' || code === 'KeyW' || k === 'w' || k === 'W' || code === 'Space';
      const isDuck = k === 'ArrowDown' || code === 'KeyS' || k === 's' || k === 'S';
      const onPage = e.target === document.body || e.target === cv || e.target === document.documentElement;
      if (isJump) {
        e.preventDefault();
        if (mode !== 'play' && document.activeElement !== cv) cv.focus({ preventScroll: true });
        if (!e.repeat) jumpPress();
      } else if (isDuck) {
        e.preventDefault();
        duckPress();
      } else if (k === 'Enter' && onPage && mode !== 'play' && !e.repeat) {
        e.preventDefault();
        jumpPress();
      } else if ((k === 'p' || k === 'P') && (mode === 'play' || mode === 'pause')) {
        if (mode === 'play') pause(); else { mode = 'play'; }
      }
    }
    function onKeyUp(e) {
      const k = e.key, code = e.code;
      if (k === ' ' || k === 'ArrowUp' || code === 'KeyW' || code === 'Space' || k === 'w' || k === 'W') jumpRelease();
      if (k === 'ArrowDown' || code === 'KeyS' || k === 's' || k === 'S') duckRelease();
    }
    const ptrs = new Map();
    let touchy = false; // last input was touch: show touch wording on the game-over screen
    function onDown(e) {
      if (P.isModalOpen()) return;
      touchy = e.pointerType === 'touch';
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      cv.focus({ preventScroll: true });
      try { cv.setPointerCapture(e.pointerId); } catch {}
      if (mode === 'over') {
        if (S.overT > 0.45) start();
        return;
      }
      if (mode !== 'play') { jumpPress(); return; }
      const r = cv.getBoundingClientRect();
      const lower = e.clientY - r.top > r.height * 0.58;
      if (e.pointerType !== 'mouse' && lower) {
        ptrs.set(e.pointerId, { kind: 'duck', y: e.clientY, t: performance.now() });
        duckPress();
      } else {
        ptrs.set(e.pointerId, { kind: 'jump', y: e.clientY, t: performance.now() });
        jumpPress();
      }
    }
    function onMove(e) {
      const p = ptrs.get(e.pointerId);
      if (!p || p.kind !== 'jump') return;
      // swipe down: duck / fast-fall
      if (e.clientY - p.y > 28 && performance.now() - p.t < 400) {
        p.kind = 'duck';
        jumpRelease();
        duckPress();
      }
    }
    function onUp(e) {
      const p = ptrs.get(e.pointerId);
      if (!p) return;
      ptrs.delete(e.pointerId);
      if (p.kind === 'jump') { if (![...ptrs.values()].some((q) => q.kind === 'jump')) jumpRelease(); }
      else if (![...ptrs.values()].some((q) => q.kind === 'duck')) duckRelease();
    }
    function onVis() { if (document.hidden) pause(); last = performance.now(); }
    function onBlur() { pause(); input.jump = input.duck = false; }

    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    const ro = new ResizeObserver(function sprintResize() { if (Math.round(el.clientWidth) !== cssW) resize(); });
    ro.observe(el);
    resize();
    raf = requestAnimationFrame(frame);

    // test hook (not used by the hub)
    wrap._sprint = { get state() { return { mode, score: S.score, speed: S.speed, cam: S.cam, t: S.t, hero: S.hero, obs: S.obs.length, night: S.night, W, H }; }, step: (n) => { for (let i = 0; i < n; i++) step(DT); }, clear() { S.obs = []; S.nextX = S.cam + 1e9; }, spawn(kind, dx, lift = 0, vx = 0) { return addObs(kind, S.cam + HX + dx, lift, { vx }); }, set(k, v) { S[k] = v; }, crash, get obsList() { return S.obs; }, get HX() { return HX; }, get GY() { return GY; }, input: { jumpPress, jumpRelease, duckPress, duckRelease }, stop() { cancelAnimationFrame(raf); raf = 0; }, render };

    return {
      destroy() {
        cancelAnimationFrame(raf);
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
        document.removeEventListener('visibilitychange', onVis);
        ro.disconnect();
      },
    };
  }

  const ICON = '<svg viewBox="0 0 64 64"><path d="M23 12c-2.5 3 2.5 5 0 8M31 10c-2.5 3 2.5 5 0 8M39 12c-2.5 3 2.5 5 0 8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>' +
    '<path d="M15 25h32l-2.6 22a5 5 0 0 1-5 4.4H22.6a5 5 0 0 1-5-4.4z" fill="#fff"/><path d="M47 30h2.5a6 6 0 0 1 0 12H46" fill="none" stroke="#fff" stroke-width="4.4"/>' +
    '<rect x="13" y="22" width="36" height="6" rx="3" fill="#ffc928"/><circle cx="29" cy="37" r="2.6" fill="#ff5b3a"/><circle cx="38" cy="37" r="2.6" fill="#ff5b3a"/>' +
    '<path d="M29.5 43q4 3 8 0" fill="none" stroke="#ff5b3a" stroke-width="2.4" stroke-linecap="round"/>' +
    '<path d="M24 52l-5 6M38 52l5 5" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><path d="M5 56h9M3 46h7M6 36h6" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".7"/></svg>';

  P.register({
    id: ID,
    name: 'Sprint',
    kind: 'arcade',
    tagline: 'Ren met Bakkie door kantoor en ontwijk alles.',
    color: '#ff5b3a',
    icon: ICON,
    howTo: '<p>Bakkie de koffiebeker sprint door het kantoor. Spring over nietmachines, papierstapels, prullenbakken en bureaustoelen, en buk voor laag overvliegende papieren vliegtuigjes en ventilator-drones.</p>' +
      '<ul><li><b>Springen:</b> spatie, pijltje omhoog of W, of tik/klik op het spel. Houd langer vast voor een hogere sprong.</li>' +
      '<li><b>Bukken:</b> pijltje omlaag of S, of tik onderin het spel / veeg omlaag. In de lucht val je dan sneller.</li>' +
      '<li>Pak koffiebonen voor <b>+25</b> punten. Het tempo loopt steeds verder op.</li>' +
      '<li>Je score is de afstand die je aflegt. Wie zet het kantoorrecord neer?</li></ul>',
    mount,
  });
})();
