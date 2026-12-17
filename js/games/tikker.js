/* Pauze — Tikker: typ de vallende woorden weg voordat ze in je inbox landen. */
(() => {
  const P = window.Pauze;
  const ID = 'tikker';

  /* ---------- words (lowercase, 3-10 letters, everyday & office Dutch) ---------- */
  const WORDS = `
    arm bad bak bal bed bel bes bij bos bot bus dag dak dal dam das dek dik dun duo elf fee gas gat gek gel gom
    gum hak hal ham hap hek hut ijs jam jas kam kan kar kas kat kei kin kip koe kok kom kop kus lak lam lap lat
    lef lek lip lus mal man map mat mes mis moe mok mol mos mug mus nat nek net nok nul oma oog oom oor opa oud
    pad pak pan pap pas pen pet pil pit pop pot rat rek rem rib rij rok rol rug ruw sap sla sok tak tap tas tel
    tik tip tol top uil uur vak vat vel vet vin vis vla vol vos wal wat web weg wel wet wig wil wit wol zak zee
    zes zin zit zon zus acht auto baan baas baby band bang bank been beer berg blad blij boek boer boom boos boot
    bord buik deur doel doen drie drop druk duif duim duin duur eend egel eten ezel fijn file film fles foto fout
    gaan gang gans gast geel geit glas goed goud gras haai haan haar hand hard hart heet hert hond hoog huid huis
    idee jaar jong juli juni kaas kans kast kers kind kiwi klok klus knap knie koek kool kort koud krab laag lade
    lamp lang leeg leuk lief lift lijn loon luid maan mail meer melk memo mens mier mist mond mooi muis muur neef
    neus noot ober olie open oven peer pijl plan plat prei punt raam raar rijk rond rood room roos rots roze saai
    saus slak slim slot smal snel soep spek spel spin step ster stil taak tand taxi team teen thee tien tijd tong
    tram trap tuin tulp twee uien vers vier vies vijf vlot voet vork vorm vrij vuur warm week werk wesp wiel wifi
    wind wolf wolk worm zalm zand zeep ziek zien zijn zoet zout zuur zwak aarde agent appel april avond azijn
    balie beker beleg beter bever bezem bezet blauw bloed bloem bonen bonus boter breed brief broer brood bruin
    deken delen dicht diner droog druif dweil emmer feest fiets fluit friet gapen gebak geven grijs groen groot
    hagel halen halte hemel hoofd horen ijsje inbox kaars kaart kabel kamer kassa ketel klaar klant klein kleur
    koken komen kopen kopie kopje kraai kraan krant krijt label laken lente lepel leren lezen licht lopen lucht
    lunch maand maart maken mango mapje meeuw meten metro mogen motor nacht negen nemen nicht nieuw omzet otter
    paard paars pasta patat pauze peper piano pinda pizza plant prijs pruim regel regen rijst ronde schip score
    snoep spits spoed staan steen sterk stift stipt stoel storm stuur taart tabel tafel tante teken tekst titel
    tosti trein trots typen uitje vader video visie vlees vlieg vloer vogel vraag vrouw wafel wagen water wegen
    weten winst woord worst zacht zadel zeven zomer zwaan zwaar zwart aardig actief agenda alinea ananas bakken
    bakker balkon ballon banaan belang beleid bellen bitter borrel bouwen budget bureau cadeau camera cirkel
    cursus dammen dansen dapper denken dertig docent dokter donder donker droger dromen eieren erwten etiket
    finale foutje garage gehakt gereed gewoon gezond gitaar gratis handig hangen haring hebben helpen herfst
    heuvel hockey honing huilen joggen jongen kachel kapper kelder kennen keuken keurig kiezen kijken kikker
    koekje koffie konijn kosten kreeft kroket kunnen kussen lachen laptop leggen leraar letter liedje liggen
    mailen meisje meloen middag minuut missie moeder moeten moment morgen mossel muziek netjes nietje niezen
    nuttig oester onweer openen oranje pagina pakket papier perron perzik piloot praten puzzel record rennen
    risico rivier roeien roepen ruiken rustig salade schaak schaap schaar scherm scherp schoon schuur server
    slager slapen sneeuw sparen spelen straat strand sturen succes suiker tanken tapijt tellen tennis tikken
    toetje tomaat tonijn twaalf vallen varken veilig verlof versie vinden vinger visser voelen vouwen vragen
    vreemd vriend waarde wakker walvis wassen wekker werken willen winnen winter worden wortel zeggen zeilen
    zetten zilver zingen zitten zoeken zolder zondag zuster aardbei amandel archief benzine bestand betalen
    bijlage blijven bliksem bloeien borstel brengen briefje brommer broodje buurman chocola cijfers citroen
    collega concept congres dertien dinsdag dolfijn dossier drinken duizend eerlijk envelop factuur fietsen
    fluiten fornuis functie garnaal gesprek gordijn grafiek grappig groeien honderd horloge hutspot januari
    juichen kaartje kantine kantoor klikken klimmen knikken knippen koekjes korfbal korting krijgen kruiden
    liniaal maandag mailtje manager miljoen monteur mosterd netwerk notaris noteren notitie notulen ochtend
    oefenen offerte oktober oliebol ontbijt oplader opslaan ordenen overleg paprika plafond plakken plannen
    poetsen postbus postvak potlood precies printen printer proeven project rapport regelen rekenen rooster
    rotonde salaris scannen scanner scooter seconde seizoen sleutel slinger slordig sluiten snelweg sociaal
    spiegel sporten starten station stekker stemmen stempel sticker stoppen tekenen trainen trommel twintig
    vandaag veertig verslag vijftig vlinder voetbal vriezer vrijdag vrolijk wachten winnaar yoghurt zwaaien
    zwembad zwemmen advocaat afdeling afspraak antwoord augustus badkamer batterij beginnen beschuit betaling
    bonnetje boterham broccoli computer contract creatief december directie document doelpunt driehoek eekhoorn
    eindigen elastiek ervaring februari flexplek framboos gezellig gisteren goedkoop handdoek inloggen invullen
    kalender koelkast koptekst kwartaal laadpaal langzaam leerling levering limonade magazijn medaille november
    opruimen overuren parkeren plakband planning postbode probleem receptie rekening scheuren schilder schouder
    sorteren spinazie sportief springen stagiair stamppot telefoon theedoek training vacature vakantie veerboot
    verkopen vierkant voorraad vriendin wandelen werkplek woensdag zaterdag aardappel afsluiten afspreken
    architect avondeten begroting beslissen bitterbal bloemkool brandweer buurvrouw directeur donderdag formulier
    frikandel hagelslag hoofdstuk ingenieur komkommer kruispunt kwaliteit magnetron oplossing pindakaas regenboog
    resultaat schaatsen schrijven september stoplicht strategie tandpasta teamuitje theezakje timmerman verhuizen
    verliezen vestiging vliegtuig voortgang wedstrijd appeltaart brievenbus fluisteren loodgieter lunchpauze
    overleggen pannenkoek perforator schilderen slaapkamer stofzuiger vergaderen verjaardag voorzitter wachtwoord
    wasmachine waterkoker zonnebloem
`.trim().split(/\s+/);
  const BYLEN = [];
  for (const w of WORDS) (BYLEN[w.length] = BYLEN[w.length] || []).push(w);

  /* ---------- tuning (world units: height is always 500) ---------- */
  const H = 500, DESK = H - 64, STEP = 1 / 120;
  const ACC = '#5b6cff';
  const FONT = 'Fredoka, Inter, system-ui, sans-serif';
  const WFONT = '600 21px Inter, system-ui, sans-serif';
  const speedAt = (t) => 36 + 48 * (1 - Math.exp(-t / 120)) + t * 0.07;
  const gapAt = (t) => Math.max(0.85, 2.7 * Math.exp(-t / 140) + 0.55);
  const lenRange = (t) => [Math.min(6, 3 + Math.floor(t / 70)), Math.min(10, 4 + Math.floor(t / 20))];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  const ICON = '<svg viewBox="0 0 64 64">' +
    '<g transform="rotate(-9 30 22)"><rect x="14" y="6" width="32" height="30" rx="3" fill="#fff"/><path d="M38 36l8-8v5a3 3 0 0 1-3 3z" fill="#dfe3ff"/>' +
    '<rect x="19" y="14" width="18" height="4" rx="2" fill="#5b6cff"/><rect x="19" y="22" width="12" height="4" rx="2" fill="#5b6cff" opacity=".45"/></g>' +
    '<path d="M48 8l3 5M54 16l5 1M50 22l4 3" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>' +
    '<rect x="8" y="44" width="48" height="14" rx="4" fill="#fff" opacity=".95"/>' +
    '<g fill="#5b6cff" opacity=".8"><rect x="12" y="48" width="6" height="6" rx="1.5"/><rect x="20" y="48" width="6" height="6" rx="1.5"/><rect x="28" y="48" width="14" height="6" rx="1.5"/><rect x="44" y="48" width="8" height="6" rx="1.5"/></g></svg>';

  const HOW = '<p>Woorden vallen als briefjes en mailtjes naar je inbox. <b>Typ ze weg</b> voordat ze landen!</p><ul>' +
    '<li>Typ de eerste letter om een woord vast te pakken, typ dan de rest. Een fout breekt je combo.</li>' +
    '<li>Elk woord dat in je inbox valt kost een kopje koffie. Na vijf kopjes is het over.</li>' +
    '<li><b>Gouden</b> woorden zetten alles 5 seconden in slow motion. <b>Rode spoedwoorden</b> vallen sneller.</li>' +
    '<li>Punten: 10 per letter plus een woordbonus die groeit met de lengte en je combo.</li></ul>' +
    '<p><b>Toetsenbord:</b> gewoon typen. Backspace laat een woord los, Esc of Shift+P pauzeert, spatie start.</p>' +
    '<p><b>Telefoon:</b> tik op het spel, dan opent je toetsenbord via het invoerveld onder het spel.</p>';

  function palette(dark) {
    return dark ? {
      dark, wall0: '#141a2e', wall1: '#1b2238', stripe: 'rgba(255,255,255,.025)',
      frame: '#2c3554', sky0: '#0b1430', sky1: '#26306a', star: 'rgba(255,255,255,.75)', cloud: 'rgba(160,175,235,.13)',
      city: '#10183a', cityLit: 'rgba(255,214,120,.55)',
      desk: '#4a3829', deskTop: '#634a35', deskEdge: '#2f2219', tray: '#8b95bd', trayIn: '#2a3150', trayInk: '#eef0f6',
      mail: '#283049', mailInk: '#eef0f6', mailMuted: '#8d96b5', note: '#f2d265', noteFold: '#d9b443', noteInk: '#2a2615',
      typedMail: '#a8b2ff', typedNote: '#3341d8', ink: '#eef0f6', muted: '#9ca2b2', panel: 'rgba(24,28,42,.95)', panelLine: '#353c55',
      shadow: 'rgba(0,0,0,.35)', danger: '#ff6f5e', cup: '#f1f2f6', cupIn: '#6b4630', cupEmpty: '#4b5270',
    } : {
      dark, wall0: '#eef1f8', wall1: '#e2e7f3', stripe: 'rgba(40,60,120,.035)',
      frame: '#cdd5ea', sky0: '#8fd0ff', sky1: '#e3f4ff', star: 'rgba(255,255,255,0)', cloud: 'rgba(255,255,255,.85)',
      city: '#b4c3df', cityLit: 'rgba(255,255,255,.6)',
      desk: '#c49064', deskTop: '#d9a878', deskEdge: '#9c6d46', tray: '#4b5578', trayIn: '#e8ecf6', trayInk: '#ffffff',
      mail: '#ffffff', mailInk: '#1b1d29', mailMuted: '#8a90a6', note: '#ffe27a', noteFold: '#f1c84b', noteInk: '#2a2615',
      typedMail: '#3f4fe6', typedNote: '#3341d8', ink: '#1b1d29', muted: '#5b6070', panel: 'rgba(255,255,255,.96)', panelLine: '#dde2ee',
      shadow: 'rgba(30,40,80,.18)', danger: '#e2412f', cup: '#ffffff', cupIn: '#7a4b2c', cupEmpty: '#c2c8d8',
    };
  }

  function injectCSS() {
    if (document.querySelector('style[data-game="' + ID + '"]')) return;
    const s = document.createElement('style');
    s.dataset.game = ID;
    s.textContent = `
.pz-tikker{position:relative;--tk:var(--g,${ACC})}
.pz-tikker canvas{display:block;width:100%;touch-action:manipulation;cursor:pointer;-webkit-tap-highlight-color:transparent}
.pz-tikker .tk-bar{display:none;padding:10px 12px 12px;background:var(--card);border-top:1px solid var(--line)}
.pz-tikker.touch .tk-bar{display:flex;gap:8px;align-items:center}
.pz-tikker .tk-in{flex:1;font:600 18px/1 Inter,system-ui,sans-serif;min-height:48px;padding:0 14px;border-radius:12px;border:2px solid var(--line);background:var(--bg,var(--card2));color:var(--ink);outline:none;caret-color:var(--tk)}
.pz-tikker .tk-in:focus{border-color:var(--tk)}
.pz-tikker .tk-in::placeholder{color:var(--muted);font-weight:500}
.pz-tikker .tk-k{font-size:13px;color:var(--muted);max-width:110px;line-height:1.25}
`;
    document.head.appendChild(s);
  }

  /* =========================================================
     Game
     ========================================================= */
  function mount(el, ctx) {
    injectCSS();
    const touch = (() => { try { return matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0; } catch (_) { return false; } })();
    el.innerHTML = '<div class="pz-tikker' + (touch ? ' touch' : '') + '"><canvas aria-label="Tikker speelveld"></canvas>' +
      '<div class="tk-bar"><input class="tk-in" type="text" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="go" aria-label="Typ hier de woorden" placeholder="Tik hier en typ…"><span class="tk-k">Wis-toets laat een woord los</span></div></div>';
    const wrap = el.querySelector('.pz-tikker');
    const cv = el.querySelector('canvas');
    const input = el.querySelector('.tk-in');
    const g = cv.getContext('2d');
    const reduced = P.reducedMotion();
    const darkMQ = (() => { try { return matchMedia('(prefers-color-scheme: dark)'); } catch (_) { return null; } })();
    const isDark = () => {
      const t = document.documentElement.getAttribute('data-theme');
      return t === 'dark' || (t !== 'light' && !!(darkMQ && darkMQ.matches));
    };

    /* ---------- sizing ---------- */
    let W = 800, cssW = 0, cssH = 0, dpr = 1, scale = 1;
    function resize() {
      const w = Math.max(280, Math.round(el.clientWidth || 600));
      const aspect = w >= 560 ? 1.6 : 0.8;
      const nW = Math.round(H * aspect);
      if (nW !== W) {
        const f = nW / W;
        for (const o of words) o.x = clamp(o.x * f, o.w / 2 + 6, nW - o.w / 2 - 6);
        for (const p of parts) p.x *= f;
        W = nW;
        buildScenery();
      }
      cssW = w; cssH = Math.round(w / aspect);
      dpr = Math.min(3, window.devicePixelRatio || 1);
      cv.style.height = cssH + 'px';
      cv.width = Math.round(cssW * dpr);
      cv.height = Math.round(cssH * dpr);
      scale = (cssW * dpr) / W;
      draw();
    }

    /* ---------- state ---------- */
    let state = 'ready', prevState = 'play';
    let words = [], parts = [], pops = [], beams = [];
    let score = 0, lives = 5, combo = 0, maxCombo = 0, mult = 1, typedOK = 0, mistakes = 0, done = 0;
    let tPlay = 0, spawnT = 0, slowT = 0, lock = null, shake = 0, errT = 0, now = 0, overAt = 0, banner = null;
    let cupAnim = [0, 0, 0, 0, 0], unread = 0, trayBump = 0, result = null, recent = [];
    let clouds = [], stars = [], city = [], forceType = null;

    function buildScenery() {
      clouds = []; stars = []; city = [];
      for (let i = 0; i < 7; i++) clouds.push({ x: rnd(0, W), y: rnd(60, 190), s: rnd(0.6, 1.3), v: rnd(4, 10) });
      for (let i = 0; i < 40; i++) stars.push({ x: rnd(0, W), y: rnd(40, 220), r: rnd(0.6, 1.6), p: rnd(0, 6) });
      let x = -10;
      while (x < W + 20) {
        const bw = rnd(26, 60), bh = rnd(50, 150);
        const lit = [];
        for (let yy = 8; yy < bh - 8; yy += 12) for (let xx = 6; xx < bw - 6; xx += 10) if (Math.random() < 0.35) lit.push([xx, yy]);
        city.push({ x, w: bw, h: bh, lit });
        x += bw + rnd(2, 10);
      }
    }
    buildScenery();

    function newGame() {
      words = []; parts = []; pops = []; beams = [];
      score = 0; lives = 5; combo = 0; maxCombo = 0; mult = 1; typedOK = 0; mistakes = 0; done = 0;
      tPlay = 0; spawnT = 0.6; slowT = 0; lock = null; shake = 0; errT = 0; banner = null;
      cupAnim = [0, 0, 0, 0, 0]; unread = 0; result = null; recent = [];
      state = 'play';
      focusInput();
    }
    function pause() { if (state === 'play') { state = 'pause'; draw(); } }
    function resume() { if (state === 'pause') { state = 'play'; focusInput(); } }
    function focusInput() {
      if (!touch) return;
      try { input.focus({ preventScroll: true }); } catch (_) {}
    }

    /* ---------- spawning ---------- */
    function pickWord(minL, maxL) {
      const active = new Set(words.map((w) => w.text[0]));
      let best = null;
      for (let k = 0; k < 40; k++) {
        const L = Math.floor(rnd(minL, maxL + 1));
        const list = BYLEN[L];
        if (!list) continue;
        const w = list[Math.floor(Math.random() * list.length)];
        if (recent.includes(w)) continue;
        best = best || w;
        if (!active.has(w[0])) { best = w; break; }
      }
      best = best || 'pauze';
      recent.push(best);
      if (recent.length > 60) recent.shift();
      return best;
    }
    function spawn() {
      const t = tPlay;
      let type = 'normal';
      if (forceType) { type = forceType; forceType = null; }
      else if (t > 18 && !words.some((w) => w.type === 'bonus') && slowT <= 0 && Math.random() < 0.07) type = 'bonus';
      else if (t > 35 && Math.random() < 0.11) type = 'spoed';
      let [mn, mx] = lenRange(t);
      if (type === 'bonus') { mn = Math.max(mn, 5); mx = Math.max(mx, 7); }
      if (type === 'spoed') mx = Math.min(mx, 7);
      const text = pickWord(mn, mx);
      g.font = WFONT;
      const tw = g.measureText(text).width;
      const style = type === 'normal' ? (Math.random() < 0.5 ? 'note' : 'mail') : type;
      const cw = Math.round(tw + (style === 'note' ? 34 : 58)), ch = style === 'note' ? 50 : 44;
      // choose a column that keeps away from cards near the top
      let bx = W / 2, bs = -1e9;
      for (let k = 0; k < 10; k++) {
        const x = rnd(cw / 2 + 10, W - cw / 2 - 10);
        let sc = 0;
        for (const o of words) {
          const dy = Math.max(0, o.y + 40);
          const overlap = Math.max(0, (o.w + cw) / 2 + 14 - Math.abs(o.x - x));
          sc -= overlap * Math.max(0, 260 - dy);
        }
        if (sc > bs) { bs = sc; bx = x; }
      }
      const tf = touch ? 0.82 : 1;
      words.push({
        text, type, style, x: bx, y: -ch, w: cw, h: ch, typed: 0, clean: true,
        v: speedAt(t) * tf * (type === 'spoed' ? 1.65 : 1) * rnd(0.9, 1.1),
        rot: rnd(-0.06, 0.06), ph: rnd(0, 6.28), hit: 0, err: 0, born: now,
      });
    }

    /* ---------- typing ---------- */
    function typeChar(ch) {
      if (state !== 'play') return;
      if (!lock) {
        let cand = null;
        for (const w of words) if (w.text[0] === ch && (!cand || w.y > cand.y)) cand = w;
        if (!cand) return mistype();
        lock = cand;
      } else if (lock.text[lock.typed] !== ch) return mistype();
      lock.typed++;
      typedOK++;
      score += 10;
      lock.hit = 1;
      beams.push({ x: lock.x + rnd(-lock.w * 0.3, lock.w * 0.3), y: lock.y + lock.h / 2, t: 0.14, gold: lock.type === 'bonus' });
      if (lock.typed >= lock.text.length) zap(lock);
    }
    function mistype() {
      mistakes++;
      combo = 0; mult = 1;
      errT = 0.3;
      if (lock) { lock.err = 0.35; lock.clean = false; }
    }
    function cancelLock() { if (lock) { lock.typed = 0; lock = null; } }

    function zap(w) {
      words.splice(words.indexOf(w), 1);
      lock = null;
      done++;
      if (w.clean) combo++;
      maxCombo = Math.max(maxCombo, combo);
      mult = 1 + Math.min(4, Math.floor(combo / 3));
      const L = w.text.length;
      const bonus = Math.round((L * L * 4 + 20) * mult * (w.type === 'spoed' ? 1.5 : w.type === 'bonus' ? 2 : 1));
      score += bonus;
      pops.push({ x: w.x, y: w.y - 34, t: 1, text: '+' + P.fmtNum(bonus + L * 10), sub: mult > 1 ? 'combo x' + mult : '', gold: w.type === 'bonus' });
      // burst: letters fly apart + confetti + ring
      const col = w.type === 'bonus' ? '#ffc928' : w.type === 'spoed' ? '#ff5b5b' : w.style === 'note' ? '#ffe27a' : ACC;
      g.font = WFONT;
      let lx = w.x - g.measureText(w.text).width / 2 + (w.style === 'note' ? 0 : 12);
      const lc = w.type === 'bonus' ? '#e0a400' : w.type === 'spoed' ? '#ff5b5b' : w.style === 'note' ? (pal.dark ? '#f2d265' : '#b8930f') : pal.mailMuted;
      for (const c of w.text) {
        const cw = g.measureText(c).width;
        parts.push({ k: 'ch', c, x: lx + cw / 2, y: w.y, vx: rnd(-140, 140), vy: rnd(-200, -40), r: 0, vr: rnd(-8, 8), t: 0.8, m: 0.8, col: lc });
        lx += cw;
      }
      const n = reduced ? 8 : 26;
      for (let i = 0; i < n; i++) {
        const a = rnd(0, 6.28), sp = rnd(80, 340);
        parts.push({ k: 'sq', x: w.x + rnd(-w.w / 3, w.w / 3), y: w.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, r: rnd(0, 6), vr: rnd(-10, 10), t: rnd(0.5, 0.9), m: 0.9, s: rnd(3, 6), col: i % 3 ? col : '#ffffff' });
      }
      parts.push({ k: 'ring', x: w.x, y: w.y, t: 0.4, m: 0.4, s: Math.max(40, w.w * 0.6), col });
      if (w.type === 'bonus') {
        slowT = 5;
        banner = { text: 'Slow motion!', sub: 'Alles 5 seconden trager', t: 2.2, col: '#ffc928' };
      }
    }

    function miss(w) {
      words.splice(words.indexOf(w), 1);
      if (lock === w) lock = null;
      lives--;
      combo = 0; mult = 1;
      unread++;
      trayBump = 1;
      if (lives >= 0 && lives < 5) cupAnim[lives] = 1;
      if (!reduced) shake = 0.35;
      for (let i = 0; i < 14; i++) parts.push({ k: 'sq', x: w.x + rnd(-w.w / 2, w.w / 2), y: DESK, vx: rnd(-120, 120), vy: rnd(-220, -60), r: rnd(0, 6), vr: rnd(-8, 8), t: 0.7, m: 0.7, s: rnd(3, 6), col: w.style === 'note' ? '#ffe27a' : '#ffffff' });
      if (lives <= 0) gameOver();
    }

    function gameOver() {
      state = 'over';
      overAt = now;
      const mins = Math.max(tPlay, 1) / 60;
      const r = ctx.finish({ score: Math.floor(score) }) || {};
      result = {
        score: Math.floor(score), best: r.best != null ? r.best : Math.max(ctx.best, score), record: !!r.record && score > 0,
        wpm: Math.round(typedOK / 5 / mins), acc: typedOK + mistakes ? Math.round((100 * typedOK) / (typedOK + mistakes)) : 100,
        words: done, combo: maxCombo, office: Math.max(ctx.officeBest() || 0, Math.floor(score)),
      };
      if (!reduced) shake = 0.5;
    }

    /* ---------- simulation ---------- */
    function step(dt) {
      now += dt;
      if (state === 'play' && P.isModalOpen()) pause();
      if (state === 'play') {
        tPlay += dt;
        const k = slowT > 0 ? 0.4 : 1;
        if (slowT > 0) slowT -= dt;
        spawnT -= dt * k;
        if (spawnT <= 0) { spawn(); spawnT = gapAt(tPlay) * (touch ? 1.15 : 1) * rnd(0.85, 1.15); }
        for (let i = words.length - 1; i >= 0; i--) {
          const w = words[i];
          w.y += w.v * k * dt;
          if (w.hit > 0) w.hit -= dt * 5;
          if (w.err > 0) w.err -= dt;
          if (w.y > DESK + 4) miss(w);
          if (state !== 'play') break;
        }
        if (errT > 0) errT -= dt;
        for (const c of clouds) { c.x += c.v * dt * 0.5; if (c.x > W + 80) c.x = -80; }
      }
      if (state === 'pause') return;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.t -= dt;
        if (p.t <= 0) { parts.splice(i, 1); continue; }
        if (p.k !== 'ring') { p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.vx *= 0.995; }
      }
      for (let i = pops.length - 1; i >= 0; i--) { pops[i].t -= dt * 0.9; pops[i].y -= 34 * dt; if (pops[i].t <= 0) pops.splice(i, 1); }
      for (let i = beams.length - 1; i >= 0; i--) { beams[i].t -= dt; if (beams[i].t <= 0) beams.splice(i, 1); }
      for (let i = 0; i < 5; i++) if (cupAnim[i] > 0) cupAnim[i] = Math.max(0, cupAnim[i] - dt * 1.6);
      if (trayBump > 0) trayBump = Math.max(0, trayBump - dt * 3);
      if (shake > 0) shake = Math.max(0, shake - dt);
      if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
    }

    /* ---------- drawing helpers ---------- */
    function rr(x, y, w, h, r) {
      g.beginPath();
      g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r);
      g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r);
      g.arcTo(x, y, x + w, y, r);
      g.closePath();
    }
    function text(s, x, y, size, col, weight = 600, align = 'center', font = FONT) {
      g.font = weight + ' ' + size + 'px ' + font;
      g.textAlign = align;
      g.textBaseline = 'middle';
      g.fillStyle = col;
      g.fillText(s, x, y);
    }

    function drawBackdrop(c) {
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, c.wall0); bg.addColorStop(1, c.wall1);
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      g.fillStyle = c.stripe;
      for (let x = 0; x < W; x += 36) g.fillRect(x, 0, 18, H);
      // windows
      const nWin = W > 600 ? 2 : 1, ww = W > 600 ? 270 : 250, wh = 230, wy = 40;
      for (let i = 0; i < nWin; i++) {
        const wx = nWin === 1 ? (W - ww) / 2 : W * (i ? 0.73 : 0.27) - ww / 2;
        g.save();
        rr(wx, wy, ww, wh, 10);
        g.clip();
        const sky = g.createLinearGradient(0, wy, 0, wy + wh);
        sky.addColorStop(0, c.sky0); sky.addColorStop(1, c.sky1);
        g.fillStyle = sky;
        g.fillRect(wx, wy, ww, wh);
        if (c.dark) for (const s of stars) { g.globalAlpha = 0.5 + 0.5 * Math.sin(now * 1.5 + s.p); g.fillStyle = c.star; g.fillRect(s.x, s.y, s.r, s.r); }
        g.globalAlpha = 1;
        g.fillStyle = c.cloud;
        for (const cl of clouds) {
          g.beginPath();
          g.ellipse(cl.x, cl.y, 34 * cl.s, 12 * cl.s, 0, 0, 7);
          g.ellipse(cl.x + 18 * cl.s, cl.y - 8 * cl.s, 20 * cl.s, 12 * cl.s, 0, 0, 7);
          g.fill();
        }
        for (const b of city) {
          const by = wy + wh - b.h;
          g.fillStyle = c.city;
          g.fillRect(b.x, by, b.w, b.h);
          g.fillStyle = c.cityLit;
          for (const [lx, ly] of b.lit) g.fillRect(b.x + lx, by + ly, 4, 5);
        }
        g.restore();
        g.strokeStyle = c.frame;
        g.lineWidth = 8;
        rr(wx, wy, ww, wh, 10);
        g.stroke();
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh);
        g.moveTo(wx, wy + wh * 0.42); g.lineTo(wx + ww, wy + wh * 0.42);
        g.stroke();
      }
      // danger line just above the desk
      g.strokeStyle = c.danger;
      g.globalAlpha = 0.28;
      g.lineWidth = 2;
      g.setLineDash([8, 8]);
      g.lineDashOffset = -now * 20;
      g.beginPath(); g.moveTo(0, DESK - 2); g.lineTo(W, DESK - 2); g.stroke();
      g.setLineDash([]);
      g.globalAlpha = 1;
    }

    function drawCup(x, y, full, a) {
      const c = pal;
      g.save();
      g.translate(x, y);
      if (a > 0) g.rotate(Math.sin(a * 12) * 0.25 * a);
      g.fillStyle = 'rgba(0,0,0,.18)';
      g.beginPath(); g.ellipse(0, 1, 10, 3, 0, 0, 7); g.fill();
      const body = full ? c.cup : c.cupEmpty;
      g.strokeStyle = body; g.lineWidth = 3;
      g.beginPath(); g.arc(9, -9, 5, -1.2, 1.2); g.stroke();
      g.fillStyle = body;
      g.beginPath(); g.moveTo(-9, -20); g.lineTo(9, -20); g.lineTo(7, 0); g.lineTo(-7, 0); g.closePath(); g.fill();
      if (full) {
        g.fillStyle = c.cupIn;
        g.beginPath(); g.ellipse(0, -19, 8, 2.4, 0, 0, 7); g.fill();
        g.fillStyle = ACC;
        g.fillRect(-8, -12, 16, 3);
        if (!reduced) {
          g.strokeStyle = c.dark ? 'rgba(255,255,255,.35)' : 'rgba(80,90,120,.3)';
          g.lineWidth = 1.6;
          for (let k = -1; k <= 1; k += 2) {
            g.beginPath();
            const o = Math.sin(now * 2 + x + k) * 2;
            g.moveTo(k * 3, -24); g.quadraticCurveTo(k * 3 + 4 + o, -30, k * 3 + o, -36); g.stroke();
          }
        }
      }
      g.restore();
    }

    function drawDesk(c) {
      g.fillStyle = c.deskEdge;
      g.fillRect(0, DESK, W, H - DESK);
      const dg = g.createLinearGradient(0, DESK, 0, DESK + 26);
      dg.addColorStop(0, c.deskTop); dg.addColorStop(1, c.desk);
      g.fillStyle = dg;
      g.fillRect(0, DESK, W, 26);
      g.fillStyle = c.desk;
      g.fillRect(0, DESK + 26, W, H - DESK - 26);
      g.fillStyle = 'rgba(0,0,0,.12)';
      g.fillRect(0, DESK + 26, W, 3);
      // inbox tray (center)
      const tw = W > 600 ? 190 : 118, tx = W / 2 - tw / 2, ty = DESK - 12 + Math.sin(trayBump * 9) * 3 * trayBump;
      g.fillStyle = c.tray;
      rr(tx - 6, ty + 4, tw + 12, 30, 7); g.fill();
      g.fillStyle = c.trayIn;
      rr(tx, ty, tw, 16, 4); g.fill();
      g.fillStyle = c.dark ? 'rgba(255,255,255,.06)' : 'rgba(40,50,90,.08)';
      g.fillRect(tx + 6, ty + 4, tw - 12, 4);
      text('INBOX', W / 2, ty + 25, 13, c.trayInk, 700, 'center', 'Inter, system-ui, sans-serif');
      if (unread) {
        const bx = tx + tw + 2, by = ty + 4;
        g.fillStyle = '#ff5b3a';
        g.beginPath(); g.arc(bx, by, 11, 0, 7); g.fill();
        text(String(unread), bx, by + 0.5, 12, '#fff', 700, 'center', 'Inter, system-ui, sans-serif');
      }
      // coffee cups = lives (left)
      for (let i = 0; i < 5; i++) drawCup(22 + i * (W > 600 ? 30 : 24), DESK + 24, i < lives, cupAnim[i]);
      // plant (right)
      const px = W - 34, py = DESK + 22;
      g.fillStyle = c.dark ? '#3fae7a' : '#3aa56f';
      for (let k = -2; k <= 2; k++) {
        g.save(); g.translate(px, py - 14); g.rotate(k * 0.42 + Math.sin(now * 1.3 + k) * 0.04);
        g.beginPath(); g.ellipse(0, -14, 5, 14, 0, 0, 7); g.fill(); g.restore();
      }
      g.fillStyle = c.dark ? '#c36a4c' : '#e07a55';
      g.beginPath(); g.moveTo(px - 13, py - 16); g.lineTo(px + 13, py - 16); g.lineTo(px + 10, py + 2); g.lineTo(px - 10, py + 2); g.closePath(); g.fill();
    }

    function drawWord(w, c) {
      const locked = w === lock;
      const danger = clamp((w.y - (DESK - 150)) / 150, 0, 1);
      g.save();
      let jx = 0;
      if (w.err > 0) jx = Math.sin(w.err * 70) * 4 * (w.err / 0.35);
      if (w.type === 'spoed' && !reduced) jx += Math.sin(now * 40 + w.ph) * 0.8;
      g.translate(w.x + jx, w.y);
      const sway = reduced ? 0 : Math.sin(now * 1.6 + w.ph) * 0.03;
      g.rotate((w.style === 'note' ? w.rot : w.rot * 0.25) + sway);
      const sc = 1 + (locked ? 0.07 : 0) + w.hit * 0.05;
      g.scale(sc, sc);
      const x = -w.w / 2, y = -w.h / 2;
      // shadow
      g.fillStyle = c.shadow;
      rr(x + 2, y + 5, w.w, w.h, w.style === 'note' ? 3 : 12); g.fill();
      let ink = c.mailInk, typedCol = c.typedMail, tx = 0;
      if (w.style === 'note') {
        g.fillStyle = c.note;
        g.beginPath();
        g.moveTo(x, y); g.lineTo(x + w.w, y); g.lineTo(x + w.w, y + w.h - 12); g.lineTo(x + w.w - 12, y + w.h); g.lineTo(x, y + w.h); g.closePath(); g.fill();
        g.fillStyle = c.noteFold;
        g.beginPath(); g.moveTo(x + w.w, y + w.h - 12); g.lineTo(x + w.w - 12, y + w.h - 12); g.lineTo(x + w.w - 12, y + w.h); g.closePath(); g.fill();
        g.fillStyle = 'rgba(0,0,0,.06)';
        g.fillRect(x, y, w.w, 7);
        ink = c.noteInk; typedCol = c.typedNote;
      } else {
        const base = w.style === 'bonus' ? null : w.style === 'spoed' ? '#ff5b5b' : c.mail;
        if (base) g.fillStyle = base;
        else {
          const gg = g.createLinearGradient(x, y, x + w.w, y + w.h);
          gg.addColorStop(0, '#ffe07a'); gg.addColorStop(0.5, '#ffc928'); gg.addColorStop(1, '#f5a623');
          g.fillStyle = gg;
        }
        rr(x, y, w.w, w.h, 12); g.fill();
        // left stripe + envelope icon
        const stripe = w.style === 'bonus' ? '#c47d00' : w.style === 'spoed' ? '#b31f1f' : ACC;
        g.save(); rr(x, y, w.w, w.h, 12); g.clip(); g.fillStyle = stripe; g.fillRect(x, y, 6, w.h); g.restore();
        const ix = x + 16, iy = -6;
        g.strokeStyle = w.style === 'normal' || w.style === 'mail' ? ACC : 'rgba(255,255,255,.95)';
        if (w.style === 'bonus') g.strokeStyle = '#7a4a00';
        g.lineWidth = 1.8;
        if (w.style === 'bonus') {
          g.fillStyle = '#7a4a00';
          g.beginPath();
          for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 3.2 : 7.5; g.lineTo(ix + 7 + Math.cos(a) * r, iy + 6 + Math.sin(a) * r); }
          g.closePath(); g.fill();
        } else {
          rr(ix, iy, 15, 11, 2); g.stroke();
          g.beginPath(); g.moveTo(ix + 1, iy + 1); g.lineTo(ix + 7.5, iy + 6.5); g.lineTo(ix + 14, iy + 1); g.stroke();
        }
        tx = 12;
        if (w.style === 'spoed') { ink = '#ffffff'; typedCol = '#ffe27a'; }
        else if (w.style === 'bonus') { ink = '#3a2600'; typedCol = '#ffffff'; }
      }
      if (danger > 0 && !locked) {
        g.globalAlpha = danger * (0.35 + 0.25 * Math.sin(now * 10));
        g.strokeStyle = c.danger; g.lineWidth = 3;
        rr(x - 2, y - 2, w.w + 4, w.h + 4, w.style === 'note' ? 4 : 13); g.stroke();
        g.globalAlpha = 1;
      }
      if (locked) {
        g.strokeStyle = w.err > 0 ? c.danger : w.type === 'bonus' ? '#ffffff' : ACC;
        g.lineWidth = 3;
        g.shadowColor = g.strokeStyle; g.shadowBlur = 12;
        rr(x - 3, y - 3, w.w + 6, w.h + 6, w.style === 'note' ? 5 : 14); g.stroke();
        g.shadowBlur = 0;
      }
      if (w.style === 'spoed') {
        g.fillStyle = '#ffffff';
        g.strokeStyle = '#d92b2b'; g.lineWidth = 1.5;
        rr(x + w.w - 46, y - 15, 48, 17, 8.5); g.fill(); g.stroke();
        text('SPOED', x + w.w - 22, y - 6, 10, '#d92b2b', 800, 'center', 'Inter, system-ui, sans-serif');
      }
      // word text with typed part highlighted
      g.font = WFONT;
      g.textBaseline = 'middle';
      g.textAlign = 'left';
      const full = g.measureText(w.text).width;
      let lx = tx - full / 2;
      const done2 = w.text.slice(0, w.typed), rest = w.text.slice(w.typed);
      if (done2) {
        g.fillStyle = typedCol;
        g.fillText(done2, lx, 1);
        const dw = g.measureText(done2).width;
        g.fillRect(lx, 13, dw, 2.5);
        lx += dw;
      }
      g.fillStyle = ink;
      g.fillText(rest, lx, 1);
      if (locked && rest) {
        // caret under the next letter
        const nw = g.measureText(rest[0]).width;
        g.globalAlpha = 0.5 + 0.5 * Math.sin(now * 12);
        g.fillStyle = typedCol;
        g.fillRect(lx, 13, nw, 2.5);
        g.globalAlpha = 1;
      }
      g.restore();
    }

    function drawHUD(c) {
      const pad = 16;
      g.fillStyle = c.dark ? 'rgba(14,16,26,.55)' : 'rgba(255,255,255,.7)';
      rr(pad - 8, 10, W > 600 ? 210 : 170, 54, 14); g.fill();
      text(P.fmtNum(score), pad, 30, 26, c.ink, 700, 'left');
      text('Record ' + P.fmtNum(Math.max(ctx.best, 0)), pad, 53, 12, c.muted, 600, 'left', 'Inter, system-ui, sans-serif');
      if (mult > 1 && state !== 'ready') {
        const bx = (W > 600 ? 210 : 170) + pad + 2;
        g.fillStyle = ACC;
        rr(bx, 20, 58, 26, 13); g.fill();
        text('x' + mult, bx + 29, 33.5, 16, '#fff', 700);
        text(combo + ' op rij', bx + 29, 56, 11, c.muted, 600, 'center', 'Inter, system-ui, sans-serif');
      }
      // pause button
      if (state === 'play') {
        const bx = W - 34, by = 34;
        g.fillStyle = c.dark ? 'rgba(14,16,26,.55)' : 'rgba(255,255,255,.75)';
        g.beginPath(); g.arc(bx, by, 18, 0, 7); g.fill();
        g.fillStyle = c.ink;
        g.fillRect(bx - 6, by - 7, 4, 14); g.fillRect(bx + 2, by - 7, 4, 14);
      }
      if (slowT > 0 && state === 'play') {
        const bw = Math.min(220, W * 0.4), sy = W > 600 ? 16 : 80;
        g.fillStyle = 'rgba(255,201,40,.25)';
        rr(W / 2 - bw / 2, sy, bw, 8, 4); g.fill();
        g.fillStyle = '#ffc928';
        rr(W / 2 - bw / 2, sy, (bw * clamp(slowT, 0, 5)) / 5, 8, 4); g.fill();
        text('slow motion', W / 2, sy + 20, 12, c.dark ? '#ffd65a' : '#a06a00', 700, 'center', 'Inter, system-ui, sans-serif');
      }
    }

    function panel(c, h) {
      const pw = Math.min(W - 40, 440), ph = h;
      const px = W / 2 - pw / 2, py = (DESK - ph) / 2 + 8;
      g.fillStyle = c.dark ? 'rgba(6,8,16,.45)' : 'rgba(230,235,248,.45)';
      g.fillRect(0, 0, W, H);
      g.fillStyle = c.shadow;
      rr(px + 2, py + 8, pw, ph, 22); g.fill();
      g.fillStyle = c.panel;
      rr(px, py, pw, ph, 22); g.fill();
      g.strokeStyle = c.panelLine; g.lineWidth = 1.5;
      rr(px, py, pw, ph, 22); g.stroke();
      return { px, py, pw, ph };
    }
    function button(label, cx, cy, c) {
      g.font = '700 17px Inter, system-ui, sans-serif';
      const bw = Math.max(150, g.measureText(label).width + 44);
      const pulse = reduced ? 0 : Math.sin(now * 3) * 1.5;
      g.fillStyle = ACC;
      rr(cx - bw / 2 - pulse, cy - 22 - pulse / 2, bw + pulse * 2, 44 + pulse, 14); g.fill();
      text(label, cx, cy + 0.5, 17, '#fff', 700, 'center', 'Inter, system-ui, sans-serif');
    }

    function drawScreens(c) {
      const narrow = W < 600;
      if (state === 'ready') {
        const { py } = panel(c, 268);
        text('Tikker', W / 2, py + 48, 44, c.ink, 700);
        text('Typ de woorden weg voordat', W / 2, py + 92, 17, c.muted, 500, 'center', 'Inter, system-ui, sans-serif');
        text('ze in je inbox vallen.', W / 2, py + 114, 17, c.muted, 500, 'center', 'Inter, system-ui, sans-serif');
        button(touch ? 'Tik om te starten' : 'Druk op spatie', W / 2, py + 166, c);
        text(touch ? 'Je toetsenbord opent onder het spel' : 'of klik om te starten', W / 2, py + 204, 13, c.muted, 600, 'center', 'Inter, system-ui, sans-serif');
        const ob = ctx.officeBest() || 0;
        text('Jouw record ' + P.fmtNum(ctx.best) + (ob ? '  ·  Kantoor ' + P.fmtNum(ob) : ''), W / 2, py + 238, 13, c.muted, 600, 'center', 'Inter, system-ui, sans-serif');
      } else if (state === 'pause') {
        const { py } = panel(c, 190);
        text('Pauze', W / 2, py + 50, 38, c.ink, 700);
        text('Even koffie halen?', W / 2, py + 88, 16, c.muted, 500, 'center', 'Inter, system-ui, sans-serif');
        button(touch ? 'Tik om verder te gaan' : 'Spatie: verder', W / 2, py + 140, c);
      } else if (state === 'over' && result) {
        const r = result;
        const { py } = panel(c, narrow ? 364 : 310);
        text('Inbox vol!', W / 2, py + 40, 34, c.ink, 700);
        text(P.fmtNum(r.score), W / 2, py + 92, 52, ACC, 700);
        if (r.record) {
          g.fillStyle = '#ffc928';
          rr(W / 2 - 74, py + 122, 148, 26, 13); g.fill();
          text('Nieuw record!', W / 2, py + 135.5, 14, '#15161b', 800, 'center', 'Inter, system-ui, sans-serif');
        } else text('Record ' + P.fmtNum(r.best) + '  ·  Kantoor ' + P.fmtNum(r.office), W / 2, py + 135, 14, c.muted, 600, 'center', 'Inter, system-ui, sans-serif');
        // stats
        const st = [[r.wpm, 'wpm'], [r.acc + '%', 'raak'], [r.words, 'woorden'], [r.combo, 'langste combo']];
        const cols = narrow ? 2 : 4, cw = narrow ? 150 : 96, rows = Math.ceil(st.length / cols), rh = narrow ? 54 : 48;
        st.forEach((s, i) => {
          const cx = W / 2 + ((i % cols) - (cols - 1) / 2) * cw, cy = py + 178 + Math.floor(i / cols) * rh;
          text(String(s[0]), cx, cy, 22, c.ink, 700);
          text(s[1], cx, cy + 20, 12, c.muted, 600, 'center', 'Inter, system-ui, sans-serif');
        });
        const by = py + 178 + rows * rh + 18;
        if (now - overAt > 0.9) button('Opnieuw', W / 2, by, c);
        text(touch ? 'tik om opnieuw te spelen' : 'spatie of Enter', W / 2, by + 36, 12, c.muted, 600, 'center', 'Inter, system-ui, sans-serif');
      }
      if (banner && state === 'play') {
        const a = clamp(banner.t / 0.4, 0, 1);
        g.globalAlpha = a;
        text(banner.text, W / 2, DESK / 2 - 20, 40, banner.col, 700);
        text(banner.sub, W / 2, DESK / 2 + 14, 15, pal.ink, 600, 'center', 'Inter, system-ui, sans-serif');
        g.globalAlpha = 1;
      }
    }

    let pal = palette(isDark());
    function draw() {
      if (!cssW) return;
      pal = palette(isDark());
      const c = pal;
      g.setTransform(1, 0, 0, 1, 0, 0);
      let sx = 0, sy = 0;
      if (shake > 0) { sx = rnd(-1, 1) * shake * 16 * dpr; sy = rnd(-1, 1) * shake * 12 * dpr; }
      g.setTransform(scale, 0, 0, scale, sx, sy);
      drawBackdrop(c);
      if (state !== 'ready') drawHUD(c);
      // words sorted so the locked one is on top
      for (const w of words) if (w !== lock) drawWord(w, c);
      if (lock) drawWord(lock, c);
      // beams from the inbox
      for (const b of beams) {
        g.globalAlpha = clamp(b.t / 0.14, 0, 1);
        g.strokeStyle = b.gold ? '#ffc928' : ACC;
        g.lineWidth = 3;
        g.shadowColor = g.strokeStyle; g.shadowBlur = 10;
        g.beginPath(); g.moveTo(W / 2, DESK - 10); g.lineTo(b.x, b.y); g.stroke();
        g.shadowBlur = 0;
        g.globalAlpha = 1;
      }
      drawDesk(c);
      // particles
      for (const p of parts) {
        const a = clamp(p.t / p.m, 0, 1);
        g.globalAlpha = a;
        if (p.k === 'ring') {
          g.strokeStyle = p.col; g.lineWidth = 4 * a;
          g.beginPath(); g.arc(p.x, p.y, p.s * (1.4 - a), 0, 7); g.stroke();
        } else if (p.k === 'ch') {
          g.save(); g.translate(p.x, p.y); g.rotate(p.r);
          text(p.c, 0, 0, 21, p.col, 700, 'center', 'Inter, system-ui, sans-serif');
          g.restore();
        } else {
          g.save(); g.translate(p.x, p.y); g.rotate(p.r);
          g.fillStyle = p.col; g.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.7);
          g.restore();
        }
      }
      g.globalAlpha = 1;
      for (const p of pops) {
        g.globalAlpha = clamp(p.t * 2, 0, 1);
        g.font = '700 24px ' + FONT;
        g.lineWidth = 5; g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.strokeStyle = c.dark ? '#141a2e' : '#ffffff';
        g.strokeText(p.text, p.x, p.y);
        text(p.text, p.x, p.y, 24, p.gold ? '#e0a400' : c.dark ? '#a8b2ff' : ACC, 700);
        if (p.sub) text(p.sub, p.x, p.y + 20, 12, c.muted, 700, 'center', 'Inter, system-ui, sans-serif');
      }
      g.globalAlpha = 1;
      if (slowT > 0 && state === 'play') {
        g.fillStyle = 'rgba(255,201,40,.06)';
        g.fillRect(0, 0, W, H);
      }
      if (errT > 0) {
        g.strokeStyle = c.danger;
        g.globalAlpha = errT / 0.3 * 0.6;
        g.lineWidth = 8;
        g.strokeRect(0, 0, W, H);
        g.globalAlpha = 1;
      }
      drawScreens(c);
    }

    /* ---------- loop ---------- */
    let raf = 0, last = performance.now(), acc = 0, dead = false;
    function frame(t) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, Math.max(0, (t - last) / 1000));
      last = t;
      acc += dt;
      let n = 0;
      while (acc >= STEP && n++ < 30) { step(STEP); acc -= STEP; }
      draw();
    }

    /* ---------- input ---------- */
    const inDom = () => cv.isConnected && !P.isModalOpen();
    function primary() {
      if (state === 'ready') newGame();
      else if (state === 'pause') resume();
      else if (state === 'over' && now - overAt > 0.9) newGame();
    }
    function letterOf(k) {
      if (typeof k !== 'string' || k.length !== 1) return null;
      const s = k.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      return /^[a-z]$/.test(s) ? s : null;
    }
    function onKey(e) {
      if (!inDom() || e.ctrlKey || e.metaKey || e.altKey) return;
      const tgt = e.target;
      const fromMine = tgt === input;
      if (!fromMine && tgt && (tgt.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tgt.tagName))) return;
      const k = e.key;
      if (k === 'Escape' || (k === 'P' && e.shiftKey)) {
        if (state === 'play') { pause(); e.preventDefault(); }
        else if (state === 'pause') { resume(); e.preventDefault(); }
        return;
      }
      if (k === ' ' || k === 'Enter' || k === 'Spacebar') {
        // keep the page from scrolling; space never belongs to a word
        if (state !== 'play' || !fromMine || k === ' ') e.preventDefault();
        if (!e.repeat) primary();
        return;
      }
      if (k === 'ArrowUp' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowRight' || k === 'PageUp' || k === 'PageDown') {
        if (state === 'play' || state === 'pause') e.preventDefault();
        return;
      }
      if (k === 'Backspace') {
        if (state === 'play') { cancelLock(); if (!fromMine) e.preventDefault(); }
        return;
      }
      if (fromMine) return; // letters from the on-screen keyboard arrive as input events
      const ch = letterOf(k);
      if (ch && state === 'play') {
        e.preventDefault();
        typeChar(ch);
      }
    }
    // touch: read the text field and clear it
    let prevVal = '';
    function onInput(e) {
      if (!inDom()) { input.value = ''; prevVal = ''; return; }
      const v = input.value;
      let i = 0;
      while (i < v.length && i < prevVal.length && v[i] === prevVal[i]) i++;
      if (v.length < prevVal.length && i >= v.length) { if (state === 'play') cancelLock(); }
      const add = v.slice(i);
      for (const c of add) {
        if (c === ' ' || c === '\n') { if (state !== 'play') primary(); continue; }
        const ch = letterOf(c);
        if (ch) { if (state === 'play') typeChar(ch); else if (state === 'pause') resume(); }
      }
      if (e && e.isComposing) prevVal = v;
      else { input.value = ''; prevVal = ''; }
    }
    function onCompEnd() { input.value = ''; prevVal = ''; }
    function onPointer(e) {
      if (!inDom()) return;
      const r = cv.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
      focusInput();
      if (state === 'play') {
        if (Math.hypot(x - (W - 34), y - 34) < 30) pause();
        return;
      }
      primary();
    }
    function onBlurInput() {
      // the phone keyboard was closed: give the player a break
      if (touch && state === 'play') setTimeout(() => { if (!dead && document.activeElement !== input) pause(); }, 120);
    }
    const onVis = () => { if (document.hidden) pause(); };
    const onBlurWin = () => pause();

    window.addEventListener('keydown', onKey);
    window.addEventListener('blur', onBlurWin);
    document.addEventListener('visibilitychange', onVis);
    cv.addEventListener('pointerdown', onPointer);
    // keep the text field focused (a tap on the canvas would otherwise move focus away)
    cv.addEventListener('mousedown', (e) => { if (touch) e.preventDefault(); });
    cv.addEventListener('click', () => { if (inDom()) focusInput(); });
    input.addEventListener('input', onInput);
    input.addEventListener('compositionend', onCompEnd);
    input.addEventListener('blur', onBlurInput);
    input.addEventListener('focus', () => { if (touch) setTimeout(() => { if (dead) return; try { wrap.scrollIntoView({ block: 'end', behavior: 'smooth' }); } catch (_) {} }, 300); });

    const ro = new ResizeObserver(() => resize());
    ro.observe(el);
    resize();
    raf = requestAnimationFrame(frame);

    // test hooks (not used by the game itself)
    wrap._tk = {
      get state() { return state; }, get words() { return words; }, get score() { return score; }, get lives() { return lives; },
      get lock() { return lock; }, get mult() { return mult; }, get slow() { return slowT; }, get t() { return tPlay; },
      typeChar, step(n) { for (let i = 0; i < n; i++) step(STEP); }, spawn(type) { forceType = type || null; spawn(); }, setT(v) { tPlay = v; }, kill() { lives = 1; if (words[0]) words[0].y = DESK + 10; },
    };

    return {
      destroy() {
        dead = true;
        cancelAnimationFrame(raf);
        ro.disconnect();
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('blur', onBlurWin);
        document.removeEventListener('visibilitychange', onVis);
      },
    };
  }

  P.register({
    id: ID,
    name: 'Tikker',
    kind: 'arcade',
    tagline: 'Typ de mailtjes weg voor ze je inbox vullen.',
    color: ACC,
    icon: ICON,
    howTo: HOW,
    mount,
    words: WORDS,
  });
})();
