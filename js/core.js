/* Pauze — core utilities shared by the hub and every game.
   Games call Pauze.register({...}) — see GAME_API.md. */
(() => {
  const P = (window.Pauze = { games: [], byId: {} });

  P.register = (g) => {
    if (!g || !g.id || P.byId[g.id]) return;
    P.games.push(g);
    P.byId[g.id] = g;
  };

  /* ---------- Seeded randomness ---------- */
  function xmur3(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return () => {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return (h ^= h >>> 16) >>> 0;
    };
  }
  function sfc32(a, b, c, d) {
    return () => {
      a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
      let t = (a + b) | 0;
      a = b ^ (b >>> 9);
      b = (c + (c << 3)) | 0;
      c = (c << 21) | (c >>> 11);
      d = (d + 1) | 0;
      t = (t + d) | 0;
      c = (c + t) | 0;
      return (t >>> 0) / 4294967296;
    };
  }
  /** Deterministic PRNG from any string: returns () => float in [0,1). */
  P.rng = (seed) => {
    const s = xmur3(String(seed));
    const r = sfc32(s(), s(), s(), s());
    for (let i = 0; i < 12; i++) r();
    return r;
  };
  P.randInt = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  P.pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  P.shuffle = (r, arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  /** A fresh unpredictable seed string (for practice puzzles). */
  P.randomSeed = () => {
    try {
      const b = new Uint32Array(2);
      crypto.getRandomValues(b);
      return b[0].toString(36) + b[1].toString(36);
    } catch {
      return Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
  };

  /* ---------- Dates (local time) ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  P.dateStr = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  /* Everyone plays the same puzzle: the day follows Dutch time (Europe/Amsterdam),
     whatever the clock or time zone of the computer. */
  const TZ = 'Europe/Amsterdam';
  let nlFmt = null;
  try { nlFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); } catch {}
  const nlParts = () => {
    const o = {};
    for (const x of nlFmt.formatToParts(new Date())) o[x.type] = x.value;
    return o;
  };
  P.today = () => {
    if (!nlFmt) return P.dateStr(new Date());
    const o = nlParts();
    return o.year + '-' + o.month + '-' + o.day;
  };
  /** Minutes until the next Dutch midnight (when new puzzles appear). */
  P.minutesToNewDay = () => {
    if (!nlFmt) { const n = new Date(); return 1440 - (n.getHours() * 60 + n.getMinutes()); }
    const o = nlParts();
    return 1440 - (+o.hour * 60 + +o.minute);
  };
  P.parseDate = (s) => {
    const [y, m, d] = String(s).split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  P.addDays = (s, n) => {
    const d = P.parseDate(s);
    d.setDate(d.getDate() + n);
    return P.dateStr(d);
  };
  P.EPOCH = '2026-12-01';
  /** Puzzle number for a date: #1 on the epoch. */
  P.puzzleNo = (s) => Math.round((P.parseDate(s) - P.parseDate(P.EPOCH)) / 864e5) + 1;
  /** 1 easy (ma/di), 2 medium (wo/do), 3 hard (vr/za/zo). */
  P.difficulty = (s) => [3, 1, 1, 2, 2, 3, 3][P.parseDate(s).getDay()];
  /** ISO week key like "2026-W51". */
  P.week = (s) => {
    const d = P.parseDate(s);
    const day = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - day + 3);
    const jan4 = new Date(d.getFullYear(), 0, 4);
    const wk = 1 + Math.round(((d - jan4) / 864e5 - 3 + ((jan4.getDay() + 6) % 7)) / 7);
    return d.getFullYear() + '-W' + pad(wk);
  };
  /** Monday..Sunday date strings of the ISO week containing s. */
  P.weekDays = (s) => {
    const d = P.parseDate(s);
    const day = (d.getDay() + 6) % 7;
    const mon = P.addDays(s, -day);
    return Array.from({ length: 7 }, (_, i) => P.addDays(mon, i));
  };

  /* ---------- Formatting ---------- */
  P.fmtTime = (ms) => {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h ? h + ':' + pad(m) + ':' + pad(sec) : m + ':' + pad(sec);
  };
  P.fmtNum = (n) => Math.round(n).toLocaleString('nl-NL');
  P.esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** True when reduced motion is requested. */
  P.reducedMotion = () => {
    try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
  };
  /** Read a CSS custom property from an element (default: root). */
  P.cssVar = (name, el = document.documentElement) => getComputedStyle(el).getPropertyValue(name).trim();
})();
