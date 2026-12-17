/* Pauze — Rekensprint: 60 seconden hoofdrekenen op het kantoorbord. */
(() => {
  const P = window.Pauze;
  const ID = 'reken';
  const ROUND = 60; // seconds

  /* =========================================================
     Sums (pure)
     ========================================================= */
  const MUL = '\u00d7', DIV = '\u00f7', MIN = '\u2212';
  /** A sum for a tier 0..8, using rnd() in [0,1). Returns { q, a }. Answers are whole and >= 0. */
  function makeSum(tier, rnd) {
    const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
    const add = (a, b) => ({ q: a + ' + ' + b, a: a + b });
    const sub = (a, b) => (a < b ? sub(b, a) : { q: a + ' ' + MIN + ' ' + b, a: a - b });
    const mul = (a, b) => (rnd() < 0.5 ? { q: a + ' ' + MUL + ' ' + b, a: a * b } : { q: b + ' ' + MUL + ' ' + a, a: a * b });
    const div = (d, q) => ({ q: d * q + ' ' + DIV + ' ' + d, a: q });
    const three = (a, b, c) => {
      const kind = ri(0, 2);
      if (kind === 0) return { q: a + ' + ' + b + ' + ' + c, a: a + b + c };
      if (kind === 1) { const s = a + b; c = Math.min(c, s); return { q: a + ' + ' + b + ' ' + MIN + ' ' + c, a: s - c }; }
      const hi = Math.max(a, b + c + ri(1, 9)); return { q: hi + ' ' + MIN + ' ' + b + ' ' + MIN + ' ' + c, a: hi - b - c };
    };
    const mulAdd = (a, b, c) => (rnd() < 0.5 || a * b < c ? { q: a + ' ' + MUL + ' ' + b + ' + ' + c, a: a * b + c } : { q: a + ' ' + MUL + ' ' + b + ' ' + MIN + ' ' + c, a: a * b - c });
    const t = Math.max(0, Math.min(8, tier | 0));
    const menu = [
      // 0: warming up, 2 + 5
      () => (rnd() < 0.7 ? add(ri(1, 9), ri(1, 9)) : sub(ri(3, 10), ri(1, 3))),
      // 1: within 20, tiny tables
      () => pick([() => add(ri(2, 12), ri(2, 8)), () => sub(ri(8, 20), ri(2, 9)), () => mul(ri(2, 5), ri(1, 5))])(),
      // 2: tables 2-5 & 10, two-digit plus one-digit
      () => pick([() => add(ri(11, 49), ri(2, 9)), () => sub(ri(12, 50), ri(2, 9)), () => mul(pick([2, 3, 4, 5, 10]), ri(2, 10))])(),
      // 3: all tables up to 9, easy division
      () => pick([() => add(ri(11, 59), ri(11, 39)), () => sub(ri(30, 99), ri(11, 29)), () => mul(ri(2, 9), ri(2, 9)), () => div(ri(2, 5), ri(2, 10))])(),
      // 4: tables to 10, division to 10, three small terms
      () => pick([() => mul(ri(3, 10), ri(3, 10)), () => div(ri(2, 10), ri(2, 10)), () => add(ri(24, 79), ri(17, 69)), () => sub(ri(50, 99), ri(13, 48)), () => three(ri(2, 9), ri(2, 9), ri(2, 9))])(),
      // 5: 11 and 12 tables, 144 ÷ 12
      () => pick([() => mul(ri(11, 12), ri(3, 12)), () => div(ri(6, 12), ri(6, 12)), () => three(ri(11, 39), ri(5, 19), ri(3, 15)), () => add(ri(48, 149), ri(26, 89))])(),
      // 6: 13 × 7, two-digit quotients, a × b + c
      () => pick([() => mul(ri(13, 19), ri(3, 9)), () => div(ri(3, 9), ri(11, 19)), () => mulAdd(ri(3, 9), ri(3, 9), ri(4, 25)), () => sub(ri(110, 199), ri(27, 89))])(),
      // 7: bigger mixes
      () => pick([() => mulAdd(ri(4, 12), ri(4, 12), ri(11, 40)), () => three(ri(21, 79), ri(12, 49), ri(11, 39)), () => add(ri(126, 389), ri(57, 199)), () => mul(ri(15, 25), ri(4, 9))])(),
      // 8: sprint finale
      () => pick([() => mul(ri(21, 39), ri(3, 9)), () => div(ri(4, 9), ri(14, 29)), () => mulAdd(ri(11, 19), ri(3, 9), ri(12, 60)), () => sub(ri(301, 799), ri(128, 299))])(),
    ];
    for (let k = 0; k < 20; k++) {
      const s = menu[t]();
      if (s.a >= 0 && Number.isInteger(s.a)) return { q: s.q, a: s.a };
    }
    return add(ri(1, 9), ri(1, 9));
  }
  const tierOf = (streak, correct) => Math.min(8, Math.floor(streak / 3) + Math.floor(correct / 10));
  const pointsFor = (tier, streak) => Math.round((10 + 6 * tier) * (1 + Math.min(4, Math.floor(streak / 5)) * 0.25));
  const multOf = (streak) => 1 + Math.min(4, Math.floor(streak / 5)) * 0.25;

  /* =========================================================
     Art & style
     ========================================================= */
  const ICON = '<svg viewBox="0 0 64 64">' +
    '<rect x="27" y="4" width="10" height="6" rx="2" fill="#fff"/><path d="M46 13l4-4" stroke="#fff" stroke-width="4" stroke-linecap="round"/>' +
    '<circle cx="32" cy="36" r="23" fill="#fff"/><circle cx="32" cy="36" r="18" fill="#00a389"/>' +
    '<path d="M22 31h9M26.5 26.5v9" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/>' +
    '<path d="M35 38l7 7M42 38l-7 7" stroke="#ffd84d" stroke-width="3.6" stroke-linecap="round"/>' +
    '<path d="M35 28h8" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/><circle cx="25" cy="42" r="2.2" fill="#fff"/><circle cx="25" cy="49" r="2.2" fill="#fff"/><path d="M20 45.5h10" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';

  const CSS = `
.pz-reken{--rk-board:light-dark(#fbfbf7,#203a31);--rk-board2:light-dark(#f1f2ec,#1a3029);--rk-frame:light-dark(#c9ced6,#6e4b2c);--rk-frame2:light-dark(#e6e9ee,#8a6038);--rk-ink:light-dark(#1d3c8f,#f4f1e6);--rk-ink2:light-dark(#5c6b8f,#b9c8bf);--rk-okc:light-dark(#0b8a55,#93f0b5);--rk-badc:light-dark(#d23b2b,#ff9f8f);--rk-accent:light-dark(#d1452f,#ffd166);
  position:relative;display:flex;flex-direction:column;gap:12px;padding:clamp(12px,2.4vw,20px);background:var(--card);color:var(--ink);-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;overflow:hidden;min-height:440px}
.pz-reken .rk-top{display:flex;align-items:center;gap:10px}
.pz-reken .rk-stat{display:flex;flex-direction:column;line-height:1.05;min-width:0}
.pz-reken .rk-stat small{font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}
.pz-reken .rk-stat b{font:700 clamp(22px,4vw,30px)/1.1 Fredoka,Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums}
.pz-reken .rk-score b{display:inline-block;transform-origin:left center}
.pz-reken .rk-score b.bump{animation:rk-bump .35s ease}
.pz-reken .rk-best{margin-left:auto;text-align:right}
.pz-reken .rk-best b{font-size:clamp(18px,3vw,22px);color:var(--muted)}
.pz-reken .rk-combo{display:flex;align-items:center;gap:6px;margin:0 auto;padding:6px 10px;border-radius:999px;background:var(--card2)}
.pz-reken .rk-pips{display:flex;gap:4px}
.pz-reken .rk-pips i{width:clamp(9px,2.6vw,14px);height:clamp(9px,2.6vw,14px);border-radius:50%;background:color-mix(in srgb,var(--muted) 28%,transparent);transition:background .2s,transform .2s}
.pz-reken .rk-pips i.on{background:var(--g,#00a389);transform:scale(1.12)}
.pz-reken .rk-combo.full .rk-pips i{animation:rk-pip .6s ease}
.pz-reken .rk-mult{font:700 16px/1 Fredoka,Inter,sans-serif;color:var(--g,#00a389);min-width:3.2em;text-align:center;font-variant-numeric:tabular-nums}
.pz-reken .rk-pause{width:44px;height:44px;border-radius:12px;border:1px solid var(--line);background:var(--card);display:grid;place-items:center;cursor:pointer;flex:none}
.pz-reken .rk-pause svg{width:18px;height:18px;fill:var(--ink)}
.pz-reken .rk-time{position:relative;height:14px;border-radius:999px;background:var(--card2);overflow:hidden}
.pz-reken .rk-time i{position:absolute;inset:0;transform-origin:left center;border-radius:999px;background:linear-gradient(90deg,var(--g,#00a389),color-mix(in srgb,var(--g,#00a389) 55%,#b6ff6a))}
.pz-reken .rk-time.low i{background:linear-gradient(90deg,var(--bad),var(--hot));animation:rk-blink .5s ease-in-out infinite alternate}
.pz-reken .rk-secs{position:absolute;right:0;top:-1px;transform:translateY(-100%);font:700 13px/1 Inter,sans-serif;color:var(--muted)}
.pz-reken .rk-main{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}
.pz-reken.wide .rk-main{grid-template-columns:minmax(0,1fr) minmax(250px,300px);align-items:stretch}
.pz-reken .rk-board{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:clamp(180px,34vw,320px);border-radius:16px;border:9px solid var(--rk-frame);background:radial-gradient(ellipse at 30% 25%,var(--rk-board) 0,var(--rk-board2) 85%);box-shadow:inset 0 0 0 2px var(--rk-frame2),inset 0 10px 30px -20px rgba(0,0,0,.6),0 8px 20px -14px rgba(0,0,0,.5);overflow:hidden}
.pz-reken .rk-board::before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.55;background:radial-gradient(ellipse 60% 22% at 72% 78%,light-dark(rgba(120,140,190,.08),rgba(255,255,255,.06)),transparent 70%),radial-gradient(ellipse 40% 16% at 20% 70%,light-dark(rgba(120,140,190,.06),rgba(255,255,255,.05)),transparent 70%)}
.pz-reken .rk-board::after{content:"";position:absolute;left:12%;right:12%;bottom:-9px;height:7px;border-radius:4px 4px 0 0;background:var(--rk-frame2);box-shadow:0 -1px 0 rgba(0,0,0,.15)}
.pz-reken .rk-board.shake{animation:rk-shake .42s cubic-bezier(.36,.07,.19,.97)}
.pz-reken .rk-board.good{box-shadow:inset 0 0 0 2px var(--rk-frame2),inset 0 0 50px -10px color-mix(in srgb,var(--rk-okc) 55%,transparent),0 8px 20px -14px rgba(0,0,0,.5)}
.pz-reken .rk-doodle{position:absolute;font:600 22px/1 Fredoka,sans-serif;color:var(--rk-ink2);opacity:.28;pointer-events:none;transform:rotate(var(--r))}
.pz-reken .rk-lvl{position:absolute;top:10px;left:14px;font:600 14px/1 Fredoka,Inter,sans-serif;color:var(--rk-ink2);letter-spacing:.02em}
.pz-reken .rk-sum{position:relative;display:flex;align-items:baseline;justify-content:center;flex-wrap:nowrap;white-space:nowrap;gap:.25em;padding:0 12px;font:600 56px/1.1 Fredoka,Inter,system-ui,sans-serif;color:var(--rk-ink);text-shadow:light-dark(0 1px 0 rgba(29,60,143,.15),0 0 6px rgba(255,255,255,.25));font-variant-numeric:tabular-nums;transform:rotate(-1.2deg)}
.pz-reken.small .rk-mult{min-width:2.6em;font-size:14px}
.pz-reken.small .rk-stat b{font-size:22px}
.pz-reken .rk-sum.in{animation:rk-in .28s cubic-bezier(.2,1.3,.4,1)}
.pz-reken .rk-q{white-space:nowrap}
.pz-reken .rk-eq{color:var(--rk-ink2)}
.pz-reken .rk-a{display:inline-block;min-width:1.6em;padding:0 .12em;text-align:center;border-bottom:.08em solid var(--rk-accent);color:var(--rk-accent);white-space:nowrap}
.pz-reken .rk-a:empty::after{content:"?";opacity:.35}
.pz-reken .rk-a.ok{color:var(--rk-okc);border-color:var(--rk-okc)}
.pz-reken .rk-a.bad{color:var(--rk-badc);border-color:var(--rk-badc)}
.pz-reken .rk-a s{text-decoration-thickness:.09em}
.pz-reken .rk-fix{position:absolute;left:0;right:0;bottom:9%;text-align:center;font:600 clamp(18px,3.4vw,26px)/1 Fredoka,Inter,sans-serif;color:var(--rk-okc);animation:rk-in .25s ease-out}
.pz-reken .rk-fix[hidden]{display:none}
.pz-reken .rk-time.hit{animation:rk-hit .4s ease}
.pz-reken .rk-fx{position:absolute;inset:0;pointer-events:none}
.pz-reken .rk-pop{position:absolute;left:50%;top:22%;font:700 clamp(20px,4vw,30px)/1 Fredoka,sans-serif;white-space:nowrap;animation:rk-float .9s ease-out forwards}
.pz-reken .rk-pop.ok{color:var(--rk-okc)}
.pz-reken .rk-pop.bad{color:var(--rk-badc)}
.pz-reken .rk-pop.bonus{color:var(--rk-accent);top:8%;left:auto;right:16px}
.pz-reken .rk-pad{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;touch-action:manipulation}
.pz-reken .rk-k{min-height:56px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:600 clamp(24px,5.5vw,30px)/1 Fredoka,Inter,sans-serif;cursor:pointer;box-shadow:0 3px 0 var(--line);transition:transform .06s,box-shadow .06s,background .15s;display:grid;place-items:center;padding:0}
.pz-reken.wide .rk-k{min-height:60px}
.pz-reken .rk-k:hover{background:var(--card2)}
.pz-reken .rk-k.down{transform:translateY(3px);box-shadow:0 0 0 var(--line);background:var(--card2)}
.pz-reken .rk-k.del{background:var(--card2)}
.pz-reken .rk-k.ok{background:var(--g,#00a389);border-color:var(--g,#00a389);color:#fff;box-shadow:0 3px 0 color-mix(in srgb,var(--g,#00a389) 60%,#000)}
.pz-reken .rk-k.ok.down{box-shadow:0 0 0 transparent;filter:brightness(.92)}
.pz-reken .rk-k svg{width:28px;height:28px}
.pz-reken .rk-ov{position:absolute;inset:0;z-index:5;display:grid;place-items:center;padding:18px;background:color-mix(in srgb,var(--card) 80%,transparent);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);cursor:pointer;text-align:center}
.pz-reken .rk-ov[hidden]{display:none}
.pz-reken .rk-card{max-width:440px;width:100%;display:flex;flex-direction:column;align-items:center;gap:10px}
.pz-reken .rk-card h2{font-size:clamp(28px,5vw,40px)}
.pz-reken .rk-card p{margin:0;color:var(--muted);font-size:15px;line-height:1.45}
.pz-reken .rk-chalk{font:600 clamp(34px,7vw,54px)/1 Fredoka,sans-serif;color:var(--rk-ink);background:radial-gradient(ellipse at 30% 25%,var(--rk-board),var(--rk-board2));border:7px solid var(--rk-frame);border-radius:14px;padding:12px 22px;transform:rotate(-2deg);box-shadow:0 10px 24px -16px rgba(0,0,0,.6)}
.pz-reken .rk-chalk em{font-style:normal;color:var(--rk-accent)}
.pz-reken .rk-go{min-height:52px;padding:0 34px;border-radius:14px;border:0;background:var(--g,#00a389);color:#fff;font:700 18px/1 Inter,sans-serif;cursor:pointer;box-shadow:0 4px 0 color-mix(in srgb,var(--g,#00a389) 60%,#000)}
.pz-reken .rk-go:active{transform:translateY(3px);box-shadow:none}
.pz-reken .rk-hint{font-size:13px;color:var(--muted);font-weight:600}
.pz-reken .rk-big{font:700 clamp(52px,11vw,80px)/1 Fredoka,sans-serif;font-variant-numeric:tabular-nums;color:var(--ink)}
.pz-reken .rk-rec{display:inline-block;padding:6px 14px;border-radius:999px;background:var(--sun);color:#15161b;font-weight:800;font-size:15px;animation:rk-rec 1s ease-in-out infinite alternate}
.pz-reken .rk-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:100%}
.pz-reken .rk-stats div{background:var(--card2);border-radius:14px;padding:10px 6px}
.pz-reken .rk-stats b{display:block;font:700 24px/1.1 Fredoka,sans-serif}
.pz-reken .rk-stats span{font-size:12px;color:var(--muted);font-weight:600}
.pz-reken .rk-sub{font-size:14px;color:var(--muted);font-weight:600}
.pz-reken .rk-count{font:700 clamp(90px,22vw,150px)/1 Fredoka,sans-serif;color:var(--g,#00a389);animation:rk-count .5s ease-out both}
.pz-reken .rk-conf{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:6}
@keyframes rk-hit{0%,100%{box-shadow:none}30%{box-shadow:0 0 0 3px var(--bad)}}
@keyframes rk-bump{0%{transform:scale(1)}40%{transform:scale(1.25)}100%{transform:scale(1)}}
@keyframes rk-pip{0%,100%{transform:scale(1.12)}50%{transform:scale(1.5)}}
@keyframes rk-blink{from{opacity:1}to{opacity:.55}}
@keyframes rk-shake{10%,90%{transform:translateX(-2px)}20%,80%{transform:translateX(5px)}30%,50%,70%{transform:translateX(-9px)}40%,60%{transform:translateX(9px)}}
@keyframes rk-in{from{opacity:0;transform:translateY(14px) rotate(-1.2deg) scale(.94)}to{opacity:1;transform:rotate(-1.2deg)}}
@keyframes rk-float{from{opacity:1;transform:translate(-50%,0) scale(.9)}20%{transform:translate(-50%,-6px) scale(1.12)}to{opacity:0;transform:translate(-50%,-46px) scale(1)}}
@keyframes rk-rec{from{transform:scale(1) rotate(-2deg)}to{transform:scale(1.07) rotate(2deg)}}
@keyframes rk-count{from{opacity:0;transform:scale(1.8)}30%{opacity:1}to{opacity:1;transform:scale(1)}}
`;
  function injectCSS() {
    if (document.querySelector('style[data-game="' + ID + '"]')) return;
    const s = document.createElement('style');
    s.dataset.game = ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  const DEL_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5H20a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 20 19H8.5L2.5 12z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M11.5 9.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const OK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const PAUSE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/></svg>';
  const DOODLES = ['\u03c0', '\u221a9', '%', '\u00bd', '\u221e', '2\u00b3', '+', '\u00d7'];

  /* =========================================================
     Game
     ========================================================= */
  function mount(el, ctx) {
    injectCSS();
    const fmt = (n) => P.fmtNum(n);
    const esc = P.esc;
    el.innerHTML = '';
    const root = document.createElement('div');
    root.className = 'pz-reken';
    const doodles = [[6, 12, -12], [88, 14, 8], [10, 78, 6], [84, 74, -8]]
      .map(([x, y, r], k) => '<span class="rk-doodle" style="left:' + x + '%;top:' + y + '%;--r:' + r + 'deg">' + DOODLES[(k * 3 + Math.floor(Math.random() * 8)) % DOODLES.length] + '</span>').join('');
    root.innerHTML =
      '<div class="rk-top">' +
        '<div class="rk-stat rk-score"><small>Score</small><b>0</b></div>' +
        '<div class="rk-combo" title="Vijf op rij: +1 seconde"><div class="rk-pips"><i></i><i></i><i></i><i></i><i></i></div><span class="rk-mult">x1</span></div>' +
        '<div class="rk-stat rk-best"><small>Record</small><b>0</b></div>' +
        '<button class="rk-pause" type="button" tabindex="-1" aria-label="Pauze">' + PAUSE_SVG + '</button>' +
      '</div>' +
      '<div class="rk-time" role="progressbar" aria-label="Resterende tijd" aria-valuemin="0" aria-valuemax="' + ROUND + '"><i></i></div>' +
      '<div class="rk-main">' +
        '<div class="rk-board">' + doodles + '<span class="rk-lvl"></span><div class="rk-sum" aria-live="polite"><span class="rk-q">7 ' + MUL + ' 8</span><span class="rk-eq">=</span><span class="rk-a"></span></div><div class="rk-fix" hidden></div><div class="rk-fx"></div></div>' +
        '<div class="rk-pad">' +
          ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => '<button type="button" tabindex="-1" class="rk-k" data-k="' + d + '">' + d + '</button>').join('') +
          '<button type="button" tabindex="-1" class="rk-k del" data-k="del" aria-label="Wissen">' + DEL_SVG + '</button>' +
          '<button type="button" tabindex="-1" class="rk-k" data-k="0">0</button>' +
          '<button type="button" tabindex="-1" class="rk-k ok" data-k="ok" aria-label="Controleren">' + OK_SVG + '</button>' +
        '</div>' +
      '</div>' +
      '<canvas class="rk-conf" aria-hidden="true"></canvas>' +
      '<div class="rk-ov"><div class="rk-card"></div></div>';
    el.appendChild(root);
    const $ = (s) => root.querySelector(s);
    const scoreEl = $('.rk-score b'), bestEl = $('.rk-best b'), combo = $('.rk-combo'), pips = [...root.querySelectorAll('.rk-pips i')], multEl = $('.rk-mult');
    const timeEl = $('.rk-time'), timeBar = $('.rk-time i');
    const board = $('.rk-board'), sumEl = $('.rk-sum'), qEl = $('.rk-q'), aEl = $('.rk-a'), fx = $('.rk-fx'), lvlEl = $('.rk-lvl'), fixEl = $('.rk-fix');
    const ov = $('.rk-ov'), card = $('.rk-card'), cv = $('.rk-conf'), pauseBtn = $('.rk-pause');
    const keys = {};
    root.querySelectorAll('.rk-k').forEach((b) => (keys[b.dataset.k] = b));

    const reduced = P.reducedMotion();
    const timers = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };

    // ---------- state ----------
    let state = 'ready'; // ready | count | play | pause | over
    let left = ROUND, score = 0, streak = 0, bestStreak = 0, correct = 0, wrong = 0;
    let sum = null, typed = '', busy = false, overAt = 0, lastQ = '';
    let raf = 0, last = 0, countT = 0;
    const rnd = Math.random;

    function retrigger(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }
    function paintHud() {
      scoreEl.textContent = fmt(score);
      bestEl.textContent = fmt(Math.max(ctx.best || 0, 0));
      const k = streak % 5;
      pips.forEach((p, i) => p.classList.toggle('on', i < k));
      multEl.textContent = 'x' + String(multOf(streak)).replace('.', ',');
      lvlEl.textContent = state === 'play' || state === 'pause' ? 'Niveau ' + (tierOf(streak, correct) + 1) : '';
    }
    function paintTime() {
      const f = Math.max(0, Math.min(1, left / ROUND));
      timeBar.style.transform = 'scaleX(' + f.toFixed(4) + ')';
      timeEl.classList.toggle('low', state === 'play' && left <= 10);
      timeEl.setAttribute('aria-valuenow', Math.ceil(left));
    }
    /** Size the sum so it always fits on one line of the board. */
    function fit() {
      if (!sum) return;
      const w = board.clientWidth - 40;
      const chars = sum.q.replace(/ /g, '').length + 1 + Math.max(2, String(sum.a).length, typed.length) + (sum.q.split(' ').length + 1) * 0.45;
      const max = root.classList.contains('wide') ? 76 : 64;
      let fs = Math.max(24, Math.min(max, w / (chars * 0.62)));
      sumEl.style.fontSize = fs.toFixed(1) + 'px';
      // the estimate is usually right; measure to be sure nothing spills over the frame
      const room = board.clientWidth - 16;
      if (room > 0 && sumEl.scrollWidth > room) {
        fs = Math.max(20, (fs * room) / sumEl.scrollWidth - 1);
        sumEl.style.fontSize = fs.toFixed(1) + 'px';
      }
    }
    function paintAnswer() { aEl.textContent = typed; if (typed.length > String(sum ? sum.a : '').length) fit(); }
    function nextSum() {
      let s;
      for (let k = 0; k < 6; k++) { s = makeSum(tierOf(streak, correct), rnd); if (s.q !== lastQ) break; }
      lastQ = s.q;
      sum = s;
      typed = '';
      qEl.textContent = s.q;
      fit();
      aEl.className = 'rk-a';
      fixEl.hidden = true;
      paintAnswer();
      if (!reduced) retrigger(sumEl, 'in');
      paintHud();
    }
    function pop(text, cls) {
      const s = document.createElement('span');
      s.className = 'rk-pop ' + cls;
      s.textContent = text;
      if (cls !== 'bonus') s.style.left = (50 + (Math.random() - 0.5) * 36).toFixed(1) + '%';
      fx.appendChild(s);
      later(() => s.remove(), 950);
    }

    // ---------- overlay screens ----------
    function showOverlay(html, bind) {
      card.innerHTML = html;
      ov.hidden = false;
      bind && bind();
    }
    function readyScreen() {
      state = 'ready';
      showOverlay('<div class="rk-chalk">13 ' + MUL + ' 7 = <em>?</em></div><h2>Rekensprint</h2>' +
        '<p>60 seconden hoofdrekenen. Hoe langer je reeks, hoe pittiger de sommen en hoe meer punten. Vijf goed op rij geeft <b>+1 s</b>, een fout kost <b>2 s</b>.</p>' +
        '<button class="rk-go" type="button" tabindex="-1">Start</button><div class="rk-hint">Tik of druk op spatie om te starten</div>');
      paintHud();
    }
    function startCountdown() {
      left = ROUND; score = 0; streak = 0; bestStreak = 0; correct = 0; wrong = 0; typed = ''; busy = false;
      qEl.textContent = '\u2026';
      aEl.className = 'rk-a';
      fixEl.hidden = true;
      paintAnswer();
      paintHud();
      paintTime();
      if (reduced) { beginPlay(); return; }
      state = 'count';
      let n = 3;
      const step = () => {
        if (state !== 'count') return;
        if (n === 0) { beginPlay(); return; }
        showOverlay('<div class="rk-count">' + n + '</div>');
        n--;
        countT = later(step, 520);
      };
      step();
    }
    function beginPlay() {
      ov.hidden = true;
      state = 'play';
      nextSum();
      kick();
    }
    function pause() {
      if (state === 'count') { clearTimeout(countT); timers.delete(countT); }
      if (state !== 'play' && state !== 'count') return;
      const wasCount = state === 'count';
      state = 'pause';
      paintTime();
      showOverlay('<h2>Gepauzeerd</h2><p>De klok staat stil.</p><button class="rk-go" type="button" tabindex="-1">Verder</button><div class="rk-hint">Tik of druk op spatie om verder te gaan</div>');
      card.dataset.count = wasCount ? '1' : '';
    }
    function resume() {
      if (state !== 'pause') return;
      if (card.dataset.count === '1' || !sum) { startCountdown(); return; }
      ov.hidden = true;
      state = 'play';
      last = 0;
      kick();
    }
    function gameOver() {
      state = 'over';
      overAt = performance.now();
      left = 0;
      paintTime();
      busy = false;
      let res = null;
      try { res = ctx.finish({ score }) || null; } catch (e) { console.error(e); }
      const record = !!(res && res.record && score > 0);
      const best = Math.max(res ? res.best | 0 : 0, ctx.best || 0, score);
      let office = 0;
      try { office = ctx.officeBest ? ctx.officeBest() | 0 : 0; } catch {}
      const acc = correct + wrong ? Math.round((correct / (correct + wrong)) * 100) : 0;
      showOverlay('<h2>Tijd!</h2><div class="rk-big">' + esc(fmt(score)) + '</div><div class="rk-sub">punten</div>' +
        (record ? '<div class="rk-rec">Nieuw record!</div>' : '') +
        '<div class="rk-stats"><div><b>' + correct + '</b><span>goed</span></div><div><b>' + acc + '%</b><span>nauwkeurig</span></div><div><b>' + bestStreak + '</b><span>beste reeks</span></div></div>' +
        '<div class="rk-sub">Jouw record ' + esc(fmt(best)) + (office ? ' · kantoorrecord ' + esc(fmt(Math.max(office, best))) : '') + '</div>' +
        '<button class="rk-go" type="button" tabindex="-1">Opnieuw</button><div class="rk-hint">Tik of druk op spatie om opnieuw te spelen</div>');
      paintHud();
      if (record) confetti(140);
    }

    // ---------- answering ----------
    function press(k) {
      if (state !== 'play' || busy) return;
      if (k === 'del') { typed = typed.slice(0, -1); paintAnswer(); return; }
      if (k === 'ok') { if (typed) submit(); return; }
      if (typed.length >= 4) return;
      if (typed === '0') typed = '';
      typed += k;
      paintAnswer();
      if (typed.length === String(sum.a).length && +typed === sum.a) submit();
    }
    function submit() {
      const tier = tierOf(streak, correct);
      if (+typed === sum.a) {
        correct++;
        streak++;
        bestStreak = Math.max(bestStreak, streak);
        const pts = pointsFor(tier, streak - 1);
        score += pts;
        aEl.className = 'rk-a ok';
        pop('+' + pts, 'ok');
        retrigger(scoreEl, 'bump');
        board.classList.add('good');
        later(() => board.classList.remove('good'), 220);
        if (streak % 5 === 0) {
          left += 1;
          pop('+1 s', 'bonus');
          retrigger(combo, 'full');
        }
        if (streak % 10 === 0 || correct === 25 || correct === 50 || correct === 75) confetti(streak >= 20 ? 110 : 70);
        busy = true;
        paintHud();
        later(() => { busy = false; if (state === 'play' || state === 'pause') nextSum(); }, 170);
      } else {
        wrong++;
        streak = 0;
        left = Math.max(0, left - 2);
        aEl.innerHTML = '<s>' + esc(typed) + '</s>';
        aEl.className = 'rk-a bad';
        fit();
        fixEl.textContent = 'het is ' + sum.a;
        fixEl.hidden = false;
        pop('\u22122 s', 'bad');
        retrigger(timeEl, 'hit');
        if (!reduced) retrigger(board, 'shake');
        busy = true;
        paintHud();
        paintTime();
        later(() => { busy = false; if (state === 'play' || state === 'pause') nextSum(); }, 650);
      }
    }

    // ---------- loop ----------
    function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }
    function tick(now) {
      raf = 0;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      if (state === 'play') {
        if (P.isModalOpen && P.isModalOpen()) { pause(); }
        else {
          left -= dt;
          if (left <= 0) gameOver();
          paintTime();
        }
      }
      const parts = stepConfetti(dt);
      if (state === 'play' || parts) raf = requestAnimationFrame(tick);
    }

    // ---------- confetti ----------
    let parts = [];
    let cw = 0, ch = 0, dpr = 1;
    const cctx = cv.getContext('2d');
    function sizeCanvas() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cw = root.clientWidth; ch = root.clientHeight;
      cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    }
    function confetti(n) {
      if (reduced) return;
      if (!cw) sizeCanvas();
      const cols = ['#00a389', '#ffc928', '#ff5b3a', '#2340ff', '#7b5cff', '#2fd197'];
      const br = board.getBoundingClientRect(), rr = root.getBoundingClientRect();
      const ox = br.left - rr.left + br.width / 2, oy = br.top - rr.top + br.height * 0.35;
      for (let k = 0; k < n; k++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 260 + Math.random() * 420;
        parts.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 14, w: 5 + Math.random() * 6, h: 3 + Math.random() * 4, c: cols[k % cols.length], life: 1.6 + Math.random() * 0.9 });
      }
      kick();
    }
    function stepConfetti(dt) {
      if (!parts.length) return 0;
      cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cctx.clearRect(0, 0, cw, ch);
      parts = parts.filter((p) => (p.life -= dt) > 0 && p.y < ch + 20);
      for (const p of parts) {
        p.vy += 760 * dt;
        p.vx *= 1 - 1.6 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        cctx.save();
        cctx.globalAlpha = Math.min(1, p.life * 2);
        cctx.translate(p.x, p.y);
        cctx.rotate(p.r);
        cctx.fillStyle = p.c;
        cctx.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.r * 1.7)), p.w, p.h * Math.abs(Math.cos(p.r * 1.7)) + 0.5);
        cctx.restore();
      }
      if (!parts.length) cctx.clearRect(0, 0, cw, ch);
      return parts.length;
    }

    // ---------- input ----------
    const live = () => root.isConnected && !(P.isModalOpen && P.isModalOpen());
    function flashKey(k) {
      const b = keys[k];
      if (!b) return;
      b.classList.add('down');
      later(() => b.classList.remove('down'), 110);
    }
    function primary() {
      if (state === 'ready') startCountdown();
      else if (state === 'pause') resume();
      else if (state === 'over' && performance.now() - overAt > 700) startCountdown();
    }
    function onKey(e) {
      if (!live()) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key;
      if (state === 'play') {
        if (/^[0-9]$/.test(k)) { e.preventDefault(); flashKey(k); press(k); }
        else if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); flashKey('del'); press('del'); }
        else if (k === 'Enter' || k === ' ' || k === '=') { e.preventDefault(); flashKey('ok'); press('ok'); }
        else if (k === 'p' || k === 'P') { e.preventDefault(); pause(); }
        return;
      }
      if (k === ' ' || k === 'Enter') { e.preventDefault(); if (!e.repeat) primary(); }
      else if ((k === 'p' || k === 'P') && state === 'pause') { e.preventDefault(); resume(); }
      else if ((k === 'p' || k === 'P') && state === 'count') { e.preventDefault(); pause(); }
    }
    function onPad(e) {
      const b = e.target.closest('.rk-k');
      if (!b) return;
      e.preventDefault();
      b.classList.add('down');
      later(() => b.classList.remove('down'), 120);
      press(b.dataset.k);
    }
    function onOv(e) { e.preventDefault(); primary(); }
    function onPauseBtn(e) { e.preventDefault(); if (state === 'play' || state === 'count') pause(); else if (state === 'pause') resume(); }
    const onBlur = () => pause();
    const onVis = () => { if (document.hidden) pause(); };
    const onCtx = (e) => e.preventDefault();

    const padEl = $('.rk-pad');
    padEl.addEventListener('pointerdown', onPad);
    padEl.addEventListener('contextmenu', onCtx);
    ov.addEventListener('pointerdown', onOv);
    pauseBtn.addEventListener('pointerdown', onPauseBtn);
    window.addEventListener('keydown', onKey);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);
    const ro = new ResizeObserver(function rekenResize() {
      const w = root.clientWidth;
      root.classList.toggle('wide', w >= 640);
      root.classList.toggle('small', w < 360);
      sizeCanvas();
      fit();
    });
    ro.observe(root);

    readyScreen();
    paintTime();

    return {
      destroy() {
        cancelAnimationFrame(raf);
        raf = 0;
        for (const t of timers) clearTimeout(t);
        timers.clear();
        state = 'over';
        padEl.removeEventListener('pointerdown', onPad);
        padEl.removeEventListener('contextmenu', onCtx);
        ov.removeEventListener('pointerdown', onOv);
        pauseBtn.removeEventListener('pointerdown', onPauseBtn);
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('blur', onBlur);
        document.removeEventListener('visibilitychange', onVis);
        ro.disconnect();
      },
    };
  }

  Pauze.register({
    id: ID,
    name: 'Rekensprint',
    kind: 'arcade',
    tagline: '60 seconden hoofdrekenen. Hoe ver kom jij?',
    color: '#00a389',
    icon: ICON,
    howTo: '<p>Los in <b>60 seconden</b> zoveel mogelijk sommen op.</p>' +
      '<ul><li>Typ het antwoord met de cijfertoetsen op het scherm of op je toetsenbord. Klopt het, dan gaat hij vanzelf door; anders bevestig je met ✓ of Enter.</li>' +
      '<li>Goed: punten. Hoe langer je reeks, hoe moeilijker de sommen en hoe hoger de vermenigvuldiger (tot x2).</li>' +
      '<li>Elke <b>5 op rij</b> levert <b>+1 seconde</b> op. Een fout kost <b>2 seconden</b> en je reeks.</li>' +
      '<li>Backspace of ⌫ wist een cijfer. Met <b>P</b> of de pauzeknop zet je de klok stil.</li></ul>' +
      '<p>Start met spatie, Enter of een tik op het bord.</p>',
    mount,
    _sum: { makeSum, tierOf, pointsFor },
  });
})();
