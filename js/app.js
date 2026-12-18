/* Pauze — hub shell: storage, leaderboards, routing, game frames. */
{
  const P = window.Pauze;
  const esc = P.esc;
  const view = document.getElementById('view');
  const modal = document.getElementById('modal');
  const mBody = document.getElementById('mBody');
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const DIFF = ['', 'Makkelijk', 'Gemiddeld', 'Pittig', 'Expert'];
  // Games with `expert: true` get a level 4: every Sunday's daily, and selectable in practice.
  const gameDiff = (g, date) => { const d = P.difficulty(date); return d === 3 && g.expert && P.parseDate(date).getDay() === 0 ? 4 : d; };
  const fmtDate = (s) => { const d = P.parseDate(s); return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; };
  const shortDate = (s) => { const d = P.parseDate(s); return d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3); };
  const dailies = () => P.games.filter((g) => g.kind === 'daily');
  const arcades = () => P.games.filter((g) => g.kind === 'arcade');
  const dailySeed = (g, date) => 'pauze:' + g.id + ':' + date;
  const progKey = (g, seed) => 'pz:prog:' + g.id + ':' + seed;

  /* =========================================================
     Player data: one document per person, merged across devices
     ========================================================= */
  const KEEP_DAYS = 120;
  const blank = () => ({ v: 1, days: {}, arcade: {}, totals: { solved: 0, points: 0, practice: 0, plays: 0 }, streak: { cur: 0, best: 0, last: null } });
  const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
  function canon(o) {
    if (Array.isArray(o)) return '[' + o.map(canon).join(',') + ']';
    if (isObj(o)) return '{' + Object.keys(o).sort().map((k) => JSON.stringify(k) + ':' + canon(o[k])).join(',') + '}';
    return JSON.stringify(o);
  }
  function streakOf(p, today = P.today()) {
    let d = p.days[today] && Object.keys(p.days[today]).length ? today : P.addDays(today, -1);
    let n = 0;
    while (p.days[d] && Object.keys(p.days[d]).length) { n++; d = P.addDays(d, -1); }
    return n;
  }
  function merge(a, b) {
    const o = blank();
    const srcs = [a, b].filter(isObj);
    for (const s of srcs) {
      if (isObj(s.days)) for (const d in s.days) {
        if (!/^\d{4}-\d\d-\d\d$/.test(d) || !isObj(s.days[d])) continue;
        for (const g in s.days[d]) {
          const e = s.days[d][g];
          if (!isObj(e) || typeof e.t !== 'number') continue;
          o.days[d] = o.days[d] || {};
          const cur = o.days[d][g];
          if (!cur || (e.at || 0) < (cur.at || 0)) { o.days[d][g] = { t: e.t, h: e.h | 0, m: e.m | 0, p: e.p | 0, at: e.at || 0 }; if (e.f) o.days[d][g].f = 1; }
        }
      }
      if (isObj(s.arcade)) for (const g in s.arcade) {
        const e = s.arcade[g];
        if (!isObj(e)) continue;
        const cur = o.arcade[g];
        if (!cur) { o.arcade[g] = { best: e.best | 0, plays: e.plays | 0, wk: String(e.wk || ''), wkBest: e.wkBest | 0 }; continue; }
        cur.best = Math.max(cur.best, e.best | 0);
        cur.plays = Math.max(cur.plays, e.plays | 0);
        if ((e.wk || '') === cur.wk) cur.wkBest = Math.max(cur.wkBest, e.wkBest | 0);
        else if ((e.wk || '') > cur.wk) { cur.wk = String(e.wk); cur.wkBest = e.wkBest | 0; }
      }
      if (isObj(s.totals)) for (const k in o.totals) o.totals[k] = Math.max(o.totals[k], +s.totals[k] || 0);
      if (isObj(s.streak)) o.streak.best = Math.max(o.streak.best, s.streak.best | 0);
    }
    const cutoff = P.addDays(P.today(), -KEEP_DAYS);
    for (const d of Object.keys(o.days)) if (d < cutoff) delete o.days[d];
    o.streak.cur = streakOf(o);
    o.streak.best = Math.max(o.streak.best, o.streak.cur);
    const ds = Object.keys(o.days).sort();
    o.streak.last = ds.length ? ds[ds.length - 1] : null;
    return o;
  }

  /* =========================================================
     Online store: Supabase (Postgres) via plain REST calls.
     Configure in js/config.js. Without config: local-only mode.
     ========================================================= */
  const CFG = window.PAUZE_CONFIG || {};
  const API = CFG.supabaseUrl && CFG.supabaseKey ? String(CFG.supabaseUrl).replace(/\/+$/, '') : null;
  const sess = LS.get('pz:session', null);
  const S = {
    mode: API ? 'cloud' : 'local',
    uid: sess && sess.id, name: sess && sess.name, token: sess && sess.token,
    loaded: false, players: new Map(), names: new Map(), status: '',
  };
  let me = merge(LS.get('pz:player', null), null);
  const myId = () => S.uid || 'me';
  let guestTab = null;
  const guestId = () => guestTab || (guestTab = 'g' + Math.random().toString(36).slice(2, 10));
  let refresh = null; // current view's refresher for live data

  function hdrs() {
    const h = { apikey: CFG.supabaseKey, 'Content-Type': 'application/json' };
    if (/^eyJ/.test(CFG.supabaseKey)) h.Authorization = 'Bearer ' + CFG.supabaseKey;
    return h;
  }
  async function rpc(fn, args) {
    const r = await fetch(API + '/rest/v1/rpc/' + fn, { method: 'POST', headers: hdrs(), body: JSON.stringify(args) });
    if (!r.ok) throw new Error('http ' + r.status);
    return r.json();
  }

  function saveLocal() { LS.set('pz:player', me); }
  function changed() { saveLocal(); updateStreak(); flush(); refresh && refresh(); }

  let busy = false, again = false;
  async function flush() {
    if (!API || !S.token || !S.loaded) return;
    if (busy) { again = true; return; }
    busy = true;
    try {
      const res = await rpc('pz_save', { p_id: S.uid, p_token: S.token, p_data: me });
      if (res && res.error === 'sessie') { signedOut('Je sessie is verlopen. Log opnieuw in.'); }
      else if (res && res.error) { S.status = 'Je scores konden niet worden opgeslagen.'; setSync(); }
      else { if (S.status) { S.status = ''; setSync(); } setTimeout(poll, 400); }
    } catch {
      S.status = 'Geen verbinding met de ranglijst, probeert het zo opnieuw…'; setSync();
      setTimeout(flush, 8000);
    }
    busy = false;
    if (again) { again = false; flush(); }
  }

  function setSync() {
    const el = document.getElementById('sync');
    let t;
    if (!API) t = 'Nog niet gekoppeld aan een database: scores blijven in deze browser.';
    else if (S.status) t = S.status;
    else if (!S.token) t = 'Je speelt als gast. Kies een naam om op de ranglijst te komen.';
    else t = 'Ingelogd als ' + S.name + '. Je scores staan op de ranglijst.';
    el.textContent = t;
    const who = document.getElementById('who');
    if (who) {
      who.hidden = !API;
      who.innerHTML = S.token ? (photoOf(myId()) ? '<img alt="" src="' + esc(photoOf(myId())) + '">' : '') + '<span>' + esc(S.name) + '</span>' : 'Inloggen';
      who.classList.toggle('in', !!S.token);
    }
  }
  function updateStreak() {
    const n = streakOf(me);
    document.getElementById('streakN').textContent = n;
    document.getElementById('streak').classList.toggle('off', !(me.days[P.today()] && Object.keys(me.days[P.today()]).length));
  }

  // Leaderboard rows hold only recent days; keep the streak the player saved.
  function other(d) {
    const o = merge(d, null);
    const s = d && isObj(d.streak) ? d.streak : {};
    o.streak = { cur: s.cur | 0, best: Math.max(s.best | 0, s.cur | 0), last: typeof s.last === 'string' ? s.last : null };
    return o;
  }
  function streakShown(id, d) {
    if (id === myId()) return streakOf(me);
    return d.streak.last && d.streak.last >= P.addDays(P.today(), -1) ? d.streak.cur : 0;
  }

  /* ---------- profile photos (small square data URLs, cached per version) ---------- */
  S.av = new Map();
  const photoCache = LS.get('pz:photos', {});
  const isPhoto = (u) => typeof u === 'string' && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/]+=*$/.test(u);
  const photoOf = (id) => { const c = photoCache[id]; return c && isPhoto(c.u) ? c.u : null; };
  function setPhoto(id, url, v) {
    if (!id) return;
    if (url) photoCache[id] = { v, u: url }; else delete photoCache[id];
    LS.set('pz:photos', photoCache);
  }
  let photosBusy = false;
  async function loadPhotos() {
    if (!API || photosBusy) return;
    for (const id of Object.keys(photoCache)) if (id !== S.uid && S.av.has(id) && !S.av.get(id)) delete photoCache[id];
    const need = [...S.av].filter(([id, v]) => v > 0 && (!photoCache[id] || photoCache[id].v !== v)).map(([id]) => id);
    if (!need.length) return;
    photosBusy = true;
    try {
      const rows = await rpc('pz_avatars', { p_ids: need.slice(0, 200) });
      if (Array.isArray(rows)) for (const r of rows) if (r && isPhoto(r.avatar)) photoCache[r.id] = { v: r.av | 0, u: r.avatar };
      LS.set('pz:photos', photoCache);
      setSync();
      refresh && refresh();
    } catch {}
    photosBusy = false;
  }
  // Square-crop and shrink a picked image to a small WebP/JPEG data URL.
  function shrinkImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        if (!side) return reject(new Error('leeg'));
        const c = document.createElement('canvas');
        c.width = c.height = 160;
        const x = c.getContext('2d');
        x.imageSmoothingQuality = 'high';
        x.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 160, 160);
        for (const q of [0.85, 0.7, 0.55, 0.4]) {
          let d = c.toDataURL('image/webp', q);
          if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/jpeg', q);
          if (d.length <= 60000) return resolve(d);
        }
        reject(new Error('te groot'));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('geen afbeelding')); };
      img.src = url;
    });
  }
  async function uploadPhoto(file) {
    if (!S.token) return showLogin();
    if (!file || !/^image\//.test(file.type)) return toast('Kies een afbeelding (jpg, png of webp).');
    if (file.size > 15e6) return toast('Die foto is te groot (max. 15 MB).');
    let d;
    try { d = await shrinkImage(file); } catch { return toast('Deze foto kon niet worden gelezen.'); }
    try {
      const res = await rpc('pz_set_avatar', { p_id: S.uid, p_token: S.token, p_avatar: d });
      if (res && res.error === 'sessie') return signedOut('Je sessie is verlopen. Log opnieuw in.');
      if (!res || res.error) return toast('Je foto kon niet worden opgeslagen.');
      setPhoto(S.uid, d, res.av | 0);
      S.av.set(S.uid, res.av | 0);
      toast('Profielfoto opgeslagen!');
    } catch { return toast('Geen verbinding. Probeer het zo opnieuw.'); }
    setSync();
    refresh && refresh();
  }
  async function removePhoto() {
    if (!S.token) return;
    try {
      const res = await rpc('pz_set_avatar', { p_id: S.uid, p_token: S.token, p_avatar: null });
      if (!res || res.error) return toast('Dat lukte niet.');
      setPhoto(S.uid, null); S.av.set(S.uid, 0);
      toast('Profielfoto verwijderd.');
    } catch { return toast('Geen verbinding. Probeer het zo opnieuw.'); }
    setSync();
    refresh && refresh();
  }

  let polling = false, lastPoll = 0;
  async function poll() {
    if (!API || polling) return;
    polling = true;
    lastPoll = Date.now();
    try {
      const rows = await rpc('pz_list', {});
      if (!Array.isArray(rows)) throw new Error('bad');
      const m = new Map();
      for (const row of rows) {
        if (!row || typeof row.id !== 'string') continue;
        S.names.set(row.id, String(row.name || ''));
        S.av.set(row.id, row.av | 0);
        if (row.id !== S.uid) m.set(row.id, other(row.data));
      }
      S.players = m;
      loadPhotos();
      if (S.status.startsWith('Geen verbinding')) { S.status = ''; setSync(); }
      refresh && refresh();
    } catch {
      S.status = 'Geen verbinding met de ranglijst.'; setSync();
    }
    polling = false;
  }
  async function syncMe() {
    if (!API || !S.token) return;
    try {
      const res = await rpc('pz_me', { p_id: S.uid, p_token: S.token });
      if (res && res.error === 'sessie') return signedOut('Je sessie is verlopen. Log opnieuw in.');
      if (res && res.name) { S.name = String(res.name); LS.set('pz:session', { id: S.uid, name: S.name, token: S.token }); }
      S.admin = !!(res && res.admin === true);
      if (res && 'avatar' in res) setPhoto(S.uid, res.avatar && isPhoto(res.avatar) ? res.avatar : null, res.av | 0);
      const remote = res && isObj(res.data) ? res.data : null;
      const merged = merge(me, remote);
      if (canon(merged) !== canon(me)) { me = merged; saveLocal(); updateStreak(); }
      S.loaded = true;
      setSync();
      if (!remote || canon(merge(remote, null)) !== canon(me)) flush();
      refresh && refresh();
    } catch {
      S.status = 'Geen verbinding met de ranglijst.'; setSync();
      setTimeout(syncMe, 15000);
    }
  }
  function signedOut(msg) {
    S.uid = S.name = S.token = null; S.loaded = false; S.admin = false;
    LS.set('pz:session', null);
    setSync();
    if (msg) toast(msg);
    refresh && refresh();
  }
  function initCloud() {
    setSync();
    if (!API) return;
    poll();
    syncMe();
    setInterval(() => { if (!document.hidden) poll(); }, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { poll(); syncMe(); } });
  }

  const ERR = {
    naam_ongeldig: 'Kies een naam van 2 tot 24 tekens.',
    pin_ongeldig: 'De pincode moet uit 4 tot 6 cijfers bestaan.',
    naam_bezet: 'Die naam is al in gebruik. Kies een andere, of log in via \u201cIk speel al\u201d.',
    onbekend: 'Deze naam kennen we nog niet. Kies \u201cNieuwe speler\u201d om hem aan te maken.',
    pin_fout: 'Onjuiste pincode.',
    geblokkeerd: 'Te vaak een foute pincode. Probeer het over 15 minuten opnieuw.',
  };
  function showLogin(startTab) {
    if (!API) return;
    let tab = startTab || 'nieuw';
    const draw = (b) => {
      b.innerHTML = '<h2 id="mTitle">Doe mee met de ranglijst</h2><p>Kies een naam die collega\u2019s herkennen. Met je naam en pincode log je ook in op een andere computer of je telefoon.</p>' +
        '<div class="tabs"><button class="tab" data-lt="nieuw" aria-pressed="' + (tab === 'nieuw') + '">Nieuwe speler</button><button class="tab" data-lt="login" aria-pressed="' + (tab === 'login') + '">Ik speel al</button></div>' +
        '<form id="lgForm" class="lg" novalidate><label for="lgName">Naam</label><input id="lgName" data-autofocus name="nickname" autocomplete="username" maxlength="24" required placeholder="Bijv. Sanne of Team Sales Sanne">' +
        '<label for="lgPin">Pincode (4 tot 6 cijfers)</label><input id="lgPin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="' + (tab === 'nieuw' ? 'new-password' : 'current-password') + '" required>' +
        '<p class="err" id="lgErr" role="alert"></p><button class="btn primary" id="lgGo" type="submit">' + (tab === 'nieuw' ? 'Naam vastleggen' : 'Inloggen') + '</button></form>' +
        '<p class="empty" style="font-size:14px">Je naam, scores en speeldagen zijn zichtbaar voor iedereen met de link van deze site. Hoe lang je speelt wordt bijgehouden; dat ziet alleen de beheerder.</p>';
      b.querySelectorAll('[data-lt]').forEach((x) => (x.onclick = () => { tab = x.dataset.lt; draw(b); }));
      const f = b.querySelector('#lgForm');
      b.querySelector('#lgName').focus();
      f.onsubmit = async (e) => {
        e.preventDefault();
        const name = b.querySelector('#lgName').value.trim();
        const pin = b.querySelector('#lgPin').value.trim();
        const err = b.querySelector('#lgErr');
        const go = b.querySelector('#lgGo');
        if (name.length < 2 || name.length > 24) { err.textContent = ERR.naam_ongeldig; return; }
        if (!/^[0-9]{4,6}$/.test(pin)) { err.textContent = ERR.pin_ongeldig; return; }
        go.disabled = true; err.textContent = '';
        try {
          const res = await rpc(tab === 'nieuw' ? 'pz_register' : 'pz_login', { p_name: name, p_pin: pin });
          if (!res || res.error || !res.token) { err.textContent = ERR[res && res.error] || 'Dat lukte niet. Probeer het opnieuw.'; go.disabled = false; return; }
          S.uid = res.id; S.name = res.name; S.token = res.token; S.loaded = false; S.status = '';
          LS.set('pz:session', { id: S.uid, name: S.name, token: S.token });
          closeModal();
          toast('Welkom, ' + S.name + '!');
          setSync();
          await syncMe();
          poll();
        } catch {
          err.textContent = 'Geen verbinding met de ranglijst. Probeer het zo opnieuw.';
          go.disabled = false;
        }
      };
    };
    openModal('', draw);
  }
  function showAccount() {
    if (!S.token) return showLogin();
    openModal('<img class="acc-av" alt="" src="' + esc(avatarOf(myId())) + '"><h2 id="mTitle">' + esc(S.name) + '</h2><p>Je bent ingelogd. Op een andere computer log je in met dezelfde naam en pincode.</p><div class="row"><a class="btn" href="#profiel" id="accP">Mijn profiel</a><button class="btn" id="accOut">Uitloggen</button></div>', (b) => {
      b.querySelector('#accP').onclick = closeModal;
      b.querySelector('#accOut').onclick = async () => {
        const t = S.token;
        closeModal();
        try { await rpc('pz_logout', { p_token: t }); } catch {}
        me = merge(null, null); saveLocal(); updateStreak();
        signedOut('Je bent uitgelogd.');
        route();
      };
    });
  }
  document.getElementById('who').addEventListener('click', showAccount);

  /* =========================================================
     Playtime: active time per game per day (tab visible and
     some input in the last 90 s). Sent in small batches.
     ========================================================= */
  const PT = { game: null, tick: 0, last: 0, newSession: false, pend: {}, sending: false };
  const IDLE_MS = 90000;
  const ptMine = () => LS.get('pz:playtime', {});
  function ptAdd(game, ms, s) {
    const day = P.today();
    const k = day + '|' + game;
    const e = PT.pend[k] || (PT.pend[k] = { day, game, ms: 0, s: 0 });
    e.ms += ms; e.s += s;
    if (ms > 0) { const m = ptMine(); m[game] = (m[game] || 0) + ms; LS.set('pz:playtime', m); }
  }
  function ptAccrue() {
    if (!PT.game) return;
    const now = performance.now();
    const dt = Math.min(now - PT.tick, 15000);
    PT.tick = now;
    if (!document.hidden && now - PT.last < IDLE_MS && dt > 0) ptAdd(PT.game, Math.round(dt), 0);
  }
  function ptStart(game) {
    ptStop();
    PT.game = game; PT.tick = PT.last = performance.now();
    ptAdd(game, 0, 1);
  }
  function ptStop() { ptAccrue(); PT.game = null; }
  function ptBatch() {
    const list = Object.values(PT.pend).filter((e) => e.ms >= 1000 || e.s > 0);
    PT.pend = {};
    return list.map((e) => ({ day: e.day, game: e.game, ms: e.ms, s: e.s }));
  }
  async function ptFlush() {
    ptAccrue();
    if (!API || PT.sending) return;
    const batch = ptBatch();
    if (!batch.length) return;
    PT.sending = true;
    try { await rpc('pz_log', { p_id: S.uid || null, p_token: S.token || null, p_entries: batch }); }
    catch { for (const e of batch) { const k = e.day + '|' + e.game; const x = PT.pend[k] || (PT.pend[k] = { day: e.day, game: e.game, ms: 0, s: 0 }); x.ms += e.ms; x.s += e.s; } }
    PT.sending = false;
  }
  for (const ev of ['pointerdown', 'keydown', 'touchstart', 'wheel']) addEventListener(ev, () => { PT.last = performance.now(); }, { capture: true, passive: true });
  let ptMove = 0;
  addEventListener('pointermove', () => { const n = performance.now(); if (n - ptMove > 1000) { ptMove = n; PT.last = n; } }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { ptAccrue(); ptFlush(); } else PT.tick = performance.now(); });
  setInterval(ptAccrue, 5000);
  setInterval(() => { if (!document.hidden) ptFlush(); }, 30000);
  addEventListener('pagehide', () => {
    ptAccrue();
    if (!API) return;
    const batch = ptBatch();
    if (!batch.length) return;
    try { fetch(API + '/rest/v1/rpc/pz_log', { method: 'POST', headers: hdrs(), keepalive: true, body: JSON.stringify({ p_id: S.uid || null, p_token: S.token || null, p_entries: batch }) }); } catch {}
  });
  const statsCache = {};
  async function getStats(days) {
    const c = statsCache[days];
    if (c && Date.now() - c.at < 60000) return c.data;
    await ptFlush();
    const data = await rpc('pz_stats', { p_days: days, p_id: S.uid || null, p_token: S.token || null });
    statsCache[days] = { at: Date.now(), data };
    return data;
  }
  const fmtDur = (ms) => {
    const m = Math.round(ms / 60000);
    if (m < 1) return '< 1 min';
    if (m < 60) return m + ' min';
    return Math.floor(m / 60) + ' u ' + String(m % 60).padStart(2, '0') + ' min';
  };

  /* =========================================================
     Scoring & leaderboards
     ========================================================= */
  function dailyPoints(g, diff, r) {
    const pars = g.par || [90, 180, 300];
    const par = pars[diff - 1] || pars[pars.length - 1] * 1.6 || 180;
    if (r.f) return 0;
    const s = Math.max(1, r.t / 1000);
    return Math.max(10, Math.round(40 + 60 * Math.min(1, par / s)) - 10 * (r.h | 0) - 2 * (r.m | 0));
  }
  function recordDaily(g, date, diff, r) {
    const pts = dailyPoints(g, diff, r);
    if (date === P.today()) {
      me.days[date] = me.days[date] || {};
      if (me.days[date][g.id]) return { p: me.days[date][g.id].p, counted: false };
      me.days[date][g.id] = { t: Math.round(r.t), h: r.h | 0, m: r.m | 0, p: pts, at: Date.now() };
      if (r.f) me.days[date][g.id].f = 1;
      me.totals.solved++;
      me.totals.points += pts;
      me.streak.cur = streakOf(me);
      me.streak.best = Math.max(me.streak.best, me.streak.cur);
      me.streak.last = date;
      changed();
      return { p: pts, counted: true };
    }
    me.totals.practice++;
    changed();
    return { p: pts, counted: false };
  }
  function recordArcade(g, score) {
    const wk = P.week(P.today());
    const a = me.arcade[g.id] || { best: 0, plays: 0, wk, wkBest: 0 };
    if (a.wk !== wk) { a.wk = wk; a.wkBest = 0; }
    const record = score > a.best;
    a.plays++;
    a.best = Math.max(a.best, score);
    a.wkBest = Math.max(a.wkBest, score);
    me.arcade[g.id] = a;
    me.totals.plays++;
    changed();
    return { best: a.best, record, weekBest: a.wkBest };
  }
  function everyone() { const m = new Map(S.players); m.set(myId(), me); return [...m]; }
  function boardDaily(gid, date) {
    return everyone().map(([id, d]) => ({ id, e: d.days[date] && d.days[date][gid] }))
      .filter((x) => x.e).sort((a, b) => (a.e.f | 0) - (b.e.f | 0) || a.e.t - b.e.t || a.e.h - b.e.h || a.e.at - b.e.at);
  }
  function boardPoints(dates) {
    return everyone().map(([id, d]) => {
      let p = 0, n = 0;
      for (const dt of dates) if (d.days[dt]) for (const g in d.days[dt]) { p += d.days[dt][g].p | 0; n++; }
      return { id, p, n };
    }).filter((x) => x.n).sort((a, b) => b.p - a.p || b.n - a.n);
  }
  function boardArcade(gid, scope) {
    const wk = P.week(P.today());
    return everyone().map(([id, d]) => {
      const a = d.arcade[gid];
      const v = !a ? 0 : scope === 'week' ? (a.wk === wk ? a.wkBest : 0) : a.best;
      return { id, v };
    }).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  }
  function boardStreak() {
    return everyone().map(([id, d]) => ({ id, v: streakShown(id, d), b: d.streak.best | 0 }))
      .filter((x) => x.v > 0 || x.b > 0).sort((a, b) => b.v - a.v || b.b - a.b);
  }
  const nameOf = (id) => {
    if (id === myId()) return S.name ? S.name + ' (jij)' : 'Jij';
    return S.names.get(id) || 'Collega';
  };
  const AV = ['#2340ff', '#ff5b3a', '#13a88a', '#7b5cff', '#d99a00', '#e0457b', '#2a7df4', '#ff8a3d'];
  const avatarOf = (id) => {
    const ph = photoOf(id === myId() ? S.uid : id);
    if (ph) return ph;
    const n = id === myId() ? S.name : S.names.get(id);
    if (!n) return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#9aa0b0"/><circle cx="16" cy="13" r="6" fill="#fff"/><path d="M5 30c2-7 7-9 11-9s9 2 11 9" fill="#fff"/></svg>');
    let h = 0;
    for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const ini = n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase().replace(/[<>&"']/g, '');
    return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="' + AV[h % AV.length] + '"/><text x="16" y="21" font-family="Arial,sans-serif" font-size="13" font-weight="700" fill="#fff" text-anchor="middle">' + ini + '</text></svg>');
  };
  function boardHTML(rows, val, { limit = 10, empty = 'Nog niemand op de lijst. Wees de eerste!', sub } = {}) {
    if (!rows.length) return '<p class="empty">' + esc(empty) + '</p>';
    const mine = rows.findIndex((r) => r.id === myId());
    const li = (r, i) => '<li class="' + (r.id === myId() ? 'me' : '') + '"><span class="rk">' + (i + 1) + '</span><img class="av" alt="" src="' + esc(avatarOf(r.id)) + '"><span class="nm">' + esc(nameOf(r.id)) + (sub ? '<span class="sub">' + esc(sub(r)) + '</span>' : '') + '</span><span class="val">' + esc(val(r)) + '</span></li>';
    let h = '<ol class="board">' + rows.slice(0, limit).map(li).join('');
    if (mine >= limit) h += '<li class="gap">⋯</li>' + li(rows[mine], mine);
    return h + '</ol>';
  }
  function rankText(rows) {
    const i = rows.findIndex((r) => r.id === myId());
    if (i < 0) return '';
    if (rows.length === 1) return 'Je bent de eerste vandaag';
    return 'Plek ' + (i + 1) + ' van ' + rows.length;
  }

  /* =========================================================
     UI helpers
     ========================================================= */
  let toastT;
  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('on'), 2600);
  }
  let lastFocus = null;
  function openModal(html, bind) {
    lastFocus = document.activeElement;
    mBody.innerHTML = html;
    modal.hidden = false;
    bind && bind(mBody);
    const f = mBody.querySelector('[data-autofocus]') || document.getElementById('mClose');
    f && f.focus();
  }
  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    mBody.innerHTML = '';
    lastFocus && lastFocus.focus && lastFocus.focus();
  }
  document.getElementById('mClose').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) { e.stopPropagation(); closeModal(); } }, true);
  window.addEventListener('keydown', (e) => {
    if (modal.hidden) return;
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && !/INPUT|TEXTAREA|BUTTON|A/.test(e.target.tagName)) e.stopPropagation();
  }, true);
  P.isModalOpen = () => !modal.hidden;

  async function copyText(text, btn) {
    try { await navigator.clipboard.writeText(text); toast('Gekopieerd! Plak het in de teamchat.'); }
    catch {
      const pre = btn && btn.closest('.sheet') && btn.closest('.sheet').querySelector('.share');
      if (pre) { const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      toast('Tekst geselecteerd: kopieer met Ctrl/Cmd + C');
    }
  }
  function showHow(g) {
    openModal('<div class="res-ic" style="--g:' + esc(g.color) + '">' + (g.icon || '') + '</div><h2 id="mTitle">' + esc(g.name) + '</h2><div class="how">' + (g.howTo || '') + '</div><div class="row"><button class="btn primary" data-autofocus id="howOk">Begrijp ik, spelen!</button></div>',
      (b) => b.querySelector('#howOk').addEventListener('click', closeModal));
  }
  function maybeHow(g) {
    if (LS.get('pz:seen:' + g.id, false)) return;
    LS.set('pz:seen:' + g.id, true);
    showHow(g);
  }
  function icon(g, cls = 'gi') { return '<span class="' + cls + '" style="--g:' + esc(g.color) + '">' + (g.icon || '') + '</span>'; }

  function makeTimer(startMs, el) {
    let base = startMs || 0, t0 = null, iv = null;
    const ms = () => base + (t0 == null ? 0 : performance.now() - t0);
    const paint = () => { if (el) el.textContent = P.fmtTime(ms()); };
    const run = () => { if (t0 == null) { t0 = performance.now(); iv = setInterval(paint, 250); } paint(); };
    const halt = () => { if (t0 != null) { base = ms(); t0 = null; clearInterval(iv); } paint(); };
    let active = false;
    const vis = () => { if (!active) return; document.hidden ? halt() : run(); };
    document.addEventListener('visibilitychange', vis);
    paint();
    return {
      ms, start() { active = true; if (!document.hidden) run(); },
      stop() { active = false; halt(); },
      dispose() { active = false; halt(); document.removeEventListener('visibilitychange', vis); },
    };
  }

  /* =========================================================
     Views
     ========================================================= */
  let cur = null; // mounted game frame
  function teardown() {
    refresh = null;
    ptStop();
    if (cur) { try { cur.destroy(); } catch (e) { console.error(e); } cur = null; }
    closeModal();
  }
  function setNav(name) {
    document.querySelectorAll('[data-nav]').forEach((a) => {
      if (a.dataset.nav === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  function dailyStatus(g, date) {
    const e = me.days[date] && me.days[date][g.id];
    const pr = LS.get(progKey(g, dailySeed(g, date)), null);
    if (e) return { done: true, t: e.t, p: e.p, f: e.f };
    if (pr && pr.done) return { done: true, t: pr.elapsed, f: pr.failed };
    if (pr && pr.elapsed > 1500) return { busy: true, t: pr.elapsed };
    return {};
  }

  function viewHome() {
    setNav('home');
    const today = P.today();
    const ds = dailies();
    const diff = P.difficulty(today);
    view.innerHTML =
      '<section class="hero"><div class="wrap">' + (API && !S.token ? '<div class="join"><span>Doe mee met de ranglijst en vergelijk je tijden met collega\u2019s.</span><button class="btn" id="joinBtn">Kies je naam</button></div>' : '') + '<div class="hero-head"><div><div class="kicker">Puzzel #' + P.puzzleNo(today) + ' · ' + esc(fmtDate(today)) + ' · ' + DIFF[diff] + '</div><h1 id="heroT"></h1><div class="dots" id="dots"></div></div><span class="next" id="next"></span></div><div class="grid" id="dailyGrid"></div></div></section>' +
      '<section class="sec"><div class="wrap"><div class="sec-h"><div><h2>Arcade</h2><p>Geen tijdslimiet, wel een kantoorrecord om te verbreken.</p></div></div><div class="grid" id="arcGrid"></div></div></section>' +
      '<section class="sec"><div class="wrap cols"><div class="panel"><h3>Top van vandaag</h3><div id="bToday"></div></div><div class="panel"><h3>Deze week</h3><div id="bWeek"></div></div><div class="panel"><h3>Langste reeksen</h3><div id="bStreak"></div></div></div></section>';
    const paint = () => {
      const st = ds.map((g) => dailyStatus(g, today));
      const n = st.filter((s) => s.done).length;
      document.getElementById('heroT').textContent = n === ds.length && ds.length ? 'Alles gespeeld. Knap werk!' : n ? 'Nog ' + (ds.length - n) + ' puzzel' + (ds.length - n > 1 ? 's' : '') + ' te gaan' : ds.length === 1 ? 'Een nieuwe puzzel staat klaar' : ds.length + ' nieuwe puzzels staan klaar';
      document.getElementById('dots').innerHTML = st.map((s) => '<i class="' + (s.done ? 'on' : '') + '"></i>').join('');
      document.getElementById('dailyGrid').innerHTML = ds.map((g, i) => {
        const s = st[i];
        const rows = boardDaily(g.id, today);
        const r = rows.findIndex((x) => x.id === myId());
        const pill = s.done ? '<span class="pill done">' + (s.f ? '✗ ' : '✓ ') + P.fmtTime(s.t) + (r >= 0 ? ' · #' + (r + 1) : '') + '</span>' : s.busy ? '<span class="pill busy">Verder · ' + P.fmtTime(s.t) + '</span>' : '<span class="pill go">Speel</span>';
        return '<a class="card" style="--g:' + esc(g.color) + '" href="#spel-' + esc(g.id) + '"><span class="ic">' + (g.icon || '') + '</span><h3>' + esc(g.name) + '</h3><p>' + esc(g.tagline || '') + '</p><div class="meta">' + pill + '<small>' + (rows.length ? rows.length + ' opgelost' : '') + '</small></div></a>';
      }).join('');
      document.getElementById('arcGrid').innerHTML = arcades().map((g) => {
        const a = me.arcade[g.id];
        const top = boardArcade(g.id, 'all')[0];
        return '<a class="card" style="--g:' + esc(g.color) + '" href="#spel-' + esc(g.id) + '"><span class="ic">' + (g.icon || '') + '</span><h3>' + esc(g.name) + '</h3><p>' + esc(g.tagline || '') + '</p><div class="meta"><span class="pill">' + (a && a.best ? 'Jouw record ' + P.fmtNum(a.best) : 'Nog niet gespeeld') + '</span><small>' + (top ? 'Top ' + P.fmtNum(top.v) : '') + '</small></div></a>';
      }).join('');
      document.getElementById('bToday').innerHTML = boardHTML(boardPoints([today]), (r) => r.p + ' pt', { sub: (r) => r.n + ' van ' + ds.length + ' puzzels', empty: 'Nog niemand heeft vandaag gespeeld.' });
      document.getElementById('bWeek').innerHTML = boardHTML(boardPoints(P.weekDays(today)), (r) => r.p + ' pt', { sub: (r) => r.n + ' puzzels', empty: 'Deze week nog geen scores.' });
      document.getElementById('bStreak').innerHTML = boardHTML(boardStreak(), (r) => r.v + (r.v === 1 ? ' dag' : ' dagen'), { sub: (r) => 'record ' + r.b, empty: 'Speel een puzzel om een reeks te starten.' });
      const mins = Math.max(1, P.minutesToNewDay());
      document.getElementById('next').textContent = 'Nieuwe puzzels over ' + (mins >= 60 ? Math.floor(mins / 60) + 'u ' : '') + (mins % 60) + 'm';
    };
    paint();
    refresh = paint;
    const jb = document.getElementById('joinBtn');
    if (jb) jb.onclick = () => showLogin();
  }

  let rankTab = LS.get('pz:rankTab', 'dag'), rankGame = null, rankScope = 'all', statDays = 7;
  const gName = (id) => (P.byId[id] ? P.byId[id].name : id);
  const bars = (rows, label, val, sub) => {
    const max = Math.max(1, ...rows.map(val));
    return '<div class="bars">' + rows.map((r) => '<div class="bar"><span class="bl">' + esc(label(r)) + '</span><span class="bt"><i style="width:' + (100 * val(r) / max).toFixed(1) + '%"></i></span><span class="bv">' + esc(sub(r)) + '</span></div>').join('') + '</div>';
  };
  async function paintStats(rb) {
    if (!API) { rb.innerHTML = '<p class="empty">Speeltijd wordt bijgehouden zodra de site aan de database gekoppeld is.</p>'; return; }
    if (!rb.dataset.loaded) rb.innerHTML = '<p class="empty">Speeltijd laden…</p>';
    const days = statDays;
    let st;
    try { st = await getStats(days); } catch { rb.innerHTML = '<p class="empty">Speeltijd is nu niet bereikbaar.</p>'; return; }
    if (!st || st.error) { rb.innerHTML = '<p class="empty">Alleen de beheerder kan de speeltijd zien.</p>'; return; }
    if (rankTab !== 'tijd' || days !== statDays || !document.body.contains(rb)) return;
    rb.dataset.loaded = '1';
    const games = (st.per_game || []).filter((g) => P.byId[g.game]);
    const perDay = st.per_day || [];
    const dayRows = [];
    for (let i = days - 1; i >= 0; i--) { const d = P.addDays(P.today(), -i); const x = perDay.find((r) => String(r.day).slice(0, 10) === d); dayRows.push({ d, ms: x ? +x.ms : 0, players: x ? +x.players : 0 }); }
    rb.innerHTML = '<h3>Speeltijd van het hele kantoor</h3>' +
      '<div class="tiles" style="margin-bottom:18px"><div class="tile"><b>' + esc(fmtDur(+st.total_ms || 0)) + '</b><span>samen gespeeld</span></div><div class="tile"><b>' + (+st.players || 0) + '</b><span>collega\u2019s actief</span></div><div class="tile"><b>' + (+st.sessions || 0) + '</b><span>keer een spel geopend</span></div></div>' +
      '<div class="cols"><div><h3>Per spel</h3>' + (games.length ? bars(games, (r) => gName(r.game), (r) => +r.ms, (r) => fmtDur(+r.ms)) : '<p class="empty">Nog geen speeltijd.</p>') + '</div>' +
      '<div><h3>Per dag</h3>' + bars(days > 14 ? dayRows.slice(-14) : dayRows, (r) => shortDate(r.d), (r) => r.ms, (r) => (r.ms ? fmtDur(r.ms) : '–')) + '</div></div>' +
      '<h3 style="margin-top:22px">Per persoon</h3>' + ((st.per_player || []).length ? '<div class="scroll"><table class="t"><thead><tr><th>Speler</th><th class="n">Speeltijd</th><th class="n">Dagen</th><th class="n">Spellen</th><th class="n">Keer geopend</th></tr></thead><tbody>' + st.per_player.map((r) => '<tr><td>' + esc(r.name) + '</td><td class="n">' + esc(fmtDur(+r.ms)) + '</td><td class="n">' + (+r.days || 0) + '</td><td class="n">' + (+r.games || 0) + '</td><td class="n">' + (+r.sessions || 0) + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="empty">Nog niemand gemeten.</p>') +
      '<p class="empty" style="font-size:14px">Alleen jij ziet dit. Alleen actieve tijd telt: het tabblad is open en er is in de laatste anderhalve minuut iets gedaan.</p>';
  }
  function viewRanking() {
    setNav('ranglijst');
    const today = P.today();
    view.innerHTML = '<div class="wrap sec"><div class="sec-h"><div><h1>Ranglijst</h1><p>Wie heeft de snelste pauze van het kantoor?</p></div></div><div class="tabs" id="rt"></div><div id="rsub" class="tabs"></div><div class="panel" id="rb"></div></div>';
    const tabs = [['dag', 'Vandaag'], ['week', 'Deze week'], ['puzzel', 'Per puzzel'], ['arcade', 'Arcade'], ['reeks', 'Reeksen'], ['totaal', 'Aller tijden']];
      if (S.admin) tabs.push(['tijd', 'Speeltijd']);
      else if (rankTab === 'tijd') rankTab = 'dag';
    const paint = () => {
      document.getElementById('rt').innerHTML = tabs.map(([k, l]) => '<button class="tab" data-t="' + k + '" aria-pressed="' + (rankTab === k) + '">' + l + '</button>').join('');
      const sub = document.getElementById('rsub');
      const rb = document.getElementById('rb');
      sub.innerHTML = '';
      const ds = dailies(), as = arcades();
      if (rankTab === 'dag') rb.innerHTML = '<h3>Punten vandaag</h3>' + boardHTML(boardPoints([today]), (r) => r.p + ' pt', { limit: 50, sub: (r) => r.n + ' van ' + ds.length + ' puzzels' });
      else if (rankTab === 'week') rb.innerHTML = '<h3>Punten in week ' + P.week(today).split('W')[1] + '</h3>' + boardHTML(boardPoints(P.weekDays(today)), (r) => r.p + ' pt', { limit: 50, sub: (r) => r.n + ' puzzels' });
      else if (rankTab === 'puzzel') {
        if (!rankGame || !P.byId[rankGame] || P.byId[rankGame].kind !== 'daily') rankGame = ds[0] && ds[0].id;
        sub.innerHTML = ds.map((g) => '<button class="tab" data-g="' + esc(g.id) + '" aria-pressed="' + (rankGame === g.id) + '">' + esc(g.name) + '</button>').join('');
        rb.innerHTML = rankGame ? '<h3>' + esc(P.byId[rankGame].name) + ' #' + P.puzzleNo(today) + ', snelste tijden</h3>' + boardHTML(boardDaily(rankGame, today), (r) => P.fmtTime(r.e.t), { limit: 50, sub: (r) => r.e.p + ' pt' + (r.e.h ? ' · ' + r.e.h + ' hint' + (r.e.h > 1 ? 's' : '') : '') }) : '';
      } else if (rankTab === 'arcade') {
        if (!rankGame || !P.byId[rankGame] || P.byId[rankGame].kind !== 'arcade') rankGame = as[0] && as[0].id;
        sub.innerHTML = as.map((g) => '<button class="tab" data-g="' + esc(g.id) + '" aria-pressed="' + (rankGame === g.id) + '">' + esc(g.name) + '</button>').join('') +
          '<span style="flex-basis:100%"></span><button class="tab" data-s="all" aria-pressed="' + (rankScope === 'all') + '">Aller tijden</button><button class="tab" data-s="week" aria-pressed="' + (rankScope === 'week') + '">Deze week</button>';
        rb.innerHTML = rankGame ? '<h3>' + esc(P.byId[rankGame].name) + ', hoogste scores</h3>' + boardHTML(boardArcade(rankGame, rankScope), (r) => P.fmtNum(r.v), { limit: 50 }) : '';
      } else if (rankTab === 'reeks') rb.innerHTML = '<h3>Dagen op rij gespeeld</h3>' + boardHTML(boardStreak(), (r) => r.v + (r.v === 1 ? ' dag' : ' dagen'), { limit: 50, sub: (r) => 'record ' + r.b + ' dagen' });
      else if (rankTab === 'tijd') {
        sub.innerHTML = [7, 30].map((d) => '<button class="tab" data-days="' + d + '" aria-pressed="' + (statDays === d) + '">Laatste ' + d + ' dagen</button>').join('');
        paintStats(rb);
      } else {
        const rows = everyone().map(([id, d]) => ({ id, v: d.totals.points | 0, n: d.totals.solved | 0 })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
        rb.innerHTML = '<h3>Totaal aantal punten</h3>' + boardHTML(rows, (r) => P.fmtNum(r.v) + ' pt', { limit: 50, sub: (r) => r.n + ' puzzels opgelost' });
      }
    };
    view.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.t) { rankTab = b.dataset.t; LS.set('pz:rankTab', rankTab); rankGame = null; }
      if (b.dataset.g) rankGame = b.dataset.g;
      if (b.dataset.s) rankScope = b.dataset.s;
      if (b.dataset.days) statDays = +b.dataset.days;
      paint();
    };
    paint();
    refresh = paint;
  }

  function viewProfile() {
    setNav('profiel');
    const today = P.today();
    view.innerHTML = '<div class="wrap sec" id="prof"></div>';
    const paint = () => {
      const name = S.name || 'Jouw profiel';
      const cells = [];
      const start = P.addDays(P.weekDays(today)[0], -7 * 11);
      for (let i = 0; i < 84; i++) {
        const d = P.addDays(start, i);
        const n = d > today ? -1 : me.days[d] ? Object.keys(me.days[d]).length : 0;
        cells.push('<i title="' + esc(shortDate(d)) + (n > 0 ? ': ' + n + ' opgelost' : '') + '" data-l="' + Math.min(5, Math.max(0, n)) + '"' + (d === today ? ' class="today"' : '') + (n < 0 ? ' style="opacity:.3"' : '') + '></i>');
      }
      const rows = dailies().map((g) => {
        const ts = Object.keys(me.days).map((d) => me.days[d][g.id]).filter(Boolean);
        const best = ts.length ? Math.min(...ts.map((e) => e.t)) : null;
        const avg = ts.length ? ts.reduce((a, e) => a + e.t, 0) / ts.length : null;
        return '<tr><td>' + esc(g.name) + '</td><td class="n">' + ts.length + '</td><td class="n">' + (best == null ? '–' : P.fmtTime(best)) + '</td><td class="n">' + (avg == null ? '–' : P.fmtTime(avg)) + '</td></tr>';
      }).join('');
      const arc = arcades().map((g) => { const a = me.arcade[g.id]; return '<tr><td>' + esc(g.name) + '</td><td class="n">' + (a ? a.plays : 0) + '</td><td class="n">' + (a ? P.fmtNum(a.best) : '–') + '</td><td class="n">' + (a && a.wk === P.week(today) ? P.fmtNum(a.wkBest) : '–') + '</td></tr>'; }).join('');
      document.getElementById('prof').innerHTML =
        '<div class="me-head"><div class="me-av">' + (S.token ? '<label for="phFile" title="Profielfoto kiezen"><img alt="Profielfoto" src="' + esc(avatarOf(myId())) + '"><span class="ph-edit" aria-hidden="true">✎</span></label>' : '<img alt="" src="' + esc(avatarOf(myId())) + '">') + '</div><div><h1>' + esc(name) + '</h1><span style="color:var(--muted)">' + (S.token ? 'Je scores staan op de ranglijst.' : API ? 'Je speelt als gast. Kies een naam om op de ranglijst te komen.' : 'Je speelt lokaal; scores blijven in deze browser.') + '</span>' +
        (S.token ? '<div class="row ph-row"><label class="btn" for="phFile">' + (photoOf(S.uid) ? 'Andere foto' : 'Profielfoto toevoegen') + '</label>' + (photoOf(S.uid) ? '<button class="btn" id="phDel">Foto verwijderen</button>' : '') + '<input type="file" id="phFile" accept="image/jpeg,image/png,image/webp,image/*" hidden></div>' : API ? '<div class="row ph-row"><button class="btn primary" id="phLogin">Kies een naam en foto</button></div>' : '') +
        '</div></div>' +
        '<div class="tiles"><div class="tile"><b>' + streakOf(me) + '</b><span>dagen op rij</span></div><div class="tile"><b>' + me.streak.best + '</b><span>langste reeks</span></div><div class="tile"><b>' + me.totals.solved + '</b><span>dagpuzzels opgelost</span></div><div class="tile"><b>' + P.fmtNum(me.totals.points) + '</b><span>punten totaal</span></div><div class="tile"><b>' + me.totals.practice + '</b><span>oefen- en archiefpuzzels</span></div></div>' +
        '<div class="cols" style="margin-top:18px"><div class="panel"><h3>Laatste 12 weken</h3><div class="heat">' + cells.join('') + '</div></div>' +
        '<div class="panel"><h3>Dagpuzzels</h3><div class="scroll"><table class="t"><thead><tr><th>Puzzel</th><th class="n">Opgelost</th><th class="n">Snelst</th><th class="n">Gemiddeld</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
        '<div class="panel"><h3>Arcade</h3><div class="scroll"><table class="t"><thead><tr><th>Spel</th><th class="n">Potjes</th><th class="n">Record</th><th class="n">Deze week</th></tr></thead><tbody>' + arc + '</tbody></table></div></div></div>' +
        '<div class="sec"><div class="sec-h"><div><h2>Archief & oefenen</h2><p>Speel eerdere dagpuzzels of oneindig veel nieuwe oefenpuzzels. Die tellen niet mee voor de dagranglijst.</p></div></div><div class="grid">' +
        dailies().map((g) => '<div class="card" style="--g:' + esc(g.color) + '"><span class="ic">' + (g.icon || '') + '</span><h3>' + esc(g.name) + '</h3><div class="row"><a class="btn" href="#archief-' + esc(g.id) + '">Archief</a><a class="btn primary" href="#oefen-' + esc(g.id) + '">Oefenen</a></div></div>').join('') + '</div></div>';
      const f = document.getElementById('phFile');
      if (f) f.onchange = () => { const file = f.files && f.files[0]; f.value = ''; if (file) uploadPhoto(file); };
      const del = document.getElementById('phDel');
      if (del) del.onclick = removePhoto;
      const lg = document.getElementById('phLogin');
      if (lg) lg.onclick = () => showLogin();
    };
    paint();
    refresh = paint;
  }

  function viewArchive(g) {
    setNav('profiel');
    const today = P.today();
    const days = [];
    for (let d = today, i = 0; d >= P.EPOCH && i < 90; d = P.addDays(d, -1), i++) days.push(d);
    view.innerHTML = '<div class="wrap"><div class="gtop"><a class="back" href="#profiel" aria-label="Terug">←</a><div class="gname">' + icon(g) + '<div><h1>' + esc(g.name) + '</h1><small>Archief</small></div></div><a class="btn primary" href="#oefen-' + esc(g.id) + '">Oneindig oefenen</a></div><div class="arch" style="padding-bottom:40px">' +
      days.map((d) => { const s = dailyStatus(g, d); return '<a href="#dag-' + esc(g.id) + '-' + d + '" class="' + (s.done ? 'done' : '') + '"><b>#' + P.puzzleNo(d) + ' · ' + esc(shortDate(d)) + '</b><small>' + (s.done ? '✓ ' + P.fmtTime(s.t) : s.busy ? 'Bezig' : DIFF[gameDiff(g, d)]) + (d === today ? ' · vandaag' : '') + '</small></a>'; }).join('') + '</div></div>';
  }

  /* ---------- daily puzzle frame ---------- */
  function playDaily(g, mode, date, opts = {}) {
    const today = P.today();
    const isPractice = mode === 'practice';
    let seed, diff;
    if (isPractice) {
      let pr = LS.get('pz:practice:' + g.id, null);
      if (!pr || opts.fresh || (opts.diff && pr.diff !== opts.diff)) {
        pr = { seed: 'oefen:' + g.id + ':' + P.randomSeed(), diff: opts.diff || (pr && pr.diff) || 2 };
        LS.set('pz:practice:' + g.id, pr);
      }
      seed = pr.seed; diff = pr.diff;
    } else { seed = dailySeed(g, date); diff = gameDiff(g, date); }
    const key = progKey(g, seed);
    const prog = LS.get(key, null) || { elapsed: 0, data: null, done: false, hints: 0, mistakes: 0 };
    const label = isPractice ? 'Oefenpuzzel · ' + DIFF[diff] : '#' + P.puzzleNo(date) + ' · ' + (date === today ? 'vandaag' : shortDate(date)) + ' · ' + DIFF[diff];
    view.innerHTML = '<div class="wrap" style="--g:' + esc(g.color) + '"><div class="gtop"><a class="back" href="' + (mode === 'daily' ? '#' : isPractice ? '#profiel' : '#archief-' + esc(g.id)) + '" aria-label="Terug">←</a><div class="gname">' + icon(g) + '<div><h1>' + esc(g.name) + '</h1><small>' + esc(label) + '</small></div></div><div class="timer" id="tm" aria-label="Tijd">0:00</div><div class="tools"><button class="btn" id="bHow">Uitleg</button><button class="btn" id="bUndo" hidden>Ongedaan</button><button class="btn" id="bHint" hidden>Hint</button><button class="btn" id="bReset">Opnieuw</button></div></div>' +
      '<div class="gbody"><div class="stage" id="stage"></div><aside class="side" id="side"></aside></div></div>';
    const stage = document.getElementById('stage');
    const timer = makeTimer(prog.elapsed, document.getElementById('tm'));
    const persist = () => { prog.elapsed = timer.ms(); LS.set(key, prog); };
    let saveT = null;
    let inst = {};
    const ctx = {
      mode, seed, date: isPractice ? today : date, number: isPractice ? null : P.puzzleNo(date), difficulty: diff,
      rng: P.rng(seed), saved: prog.data, done: prog.done,
      save(d) { prog.data = d; clearTimeout(saveT); saveT = setTimeout(persist, 150); },
      mistake() { prog.mistakes++; persist(); },
      finish(r = {}) {
        if (prog.done) return;
        timer.stop();
        prog.done = true;
        prog.mistakes += r.mistakes | 0;
        persist();
        if (r.failed) prog.failed = true;
        if (typeof r.share === 'string') prog.share = r.share.slice(0, 400);
        persist();
        const res = { t: prog.elapsed, h: prog.hints, m: prog.mistakes, f: prog.failed ? 1 : 0, share: prog.share };
        const out = recordDaily(g, isPractice ? 'practice' : date, diff, res);
        paintSide();
        setTimeout(() => { if (cur && cur.key === key) showResult(g, mode, date, res, out); }, P.reducedMotion() ? 50 : 900);
      },
    };
    try { inst = g.mount(stage, ctx) || {}; }
    catch (e) { console.error(e); stage.innerHTML = '<p class="empty">Deze puzzel kon niet laden. Probeer het later opnieuw.</p>'; }
    const bHint = document.getElementById('bHint'), bUndo = document.getElementById('bUndo');
    bHint.hidden = typeof inst.hint !== 'function';
    bUndo.hidden = typeof inst.undo !== 'function';
    document.getElementById('bReset').hidden = typeof inst.reset !== 'function';
    const lockBtns = () => { bHint.disabled = prog.done; bUndo.disabled = prog.done; document.getElementById('bReset').disabled = prog.done; };
    lockBtns();
    document.getElementById('bHow').onclick = () => showHow(g);
    bHint.onclick = () => {
      if (prog.done) return;
      let ok = false;
      try { ok = inst.hint() !== false; } catch (e) { console.error(e); }
      if (ok) { prog.hints++; persist(); toast(isPractice ? 'Hint gebruikt' : 'Hint gebruikt: dat kost 10 punten'); }
      else toast('Geen hint beschikbaar');
    };
    bUndo.onclick = () => { if (!prog.done) try { inst.undo(); } catch (e) { console.error(e); } };
    document.getElementById('bReset').onclick = () => {
      if (prog.done) return;
      openModal('<h2 id="mTitle">Opnieuw beginnen?</h2><p>Je bord wordt leeggemaakt. De klok loopt gewoon door.</p><div class="row"><button class="btn" id="no">Annuleren</button><button class="btn primary" id="yes" data-autofocus>Leegmaken</button></div>', (b) => {
        b.querySelector('#no').onclick = closeModal;
        b.querySelector('#yes').onclick = () => { closeModal(); try { inst.reset && inst.reset(); } catch (e) { console.error(e); } };
      });
    };
    function paintSide() {
      lockBtns();
      const side = document.getElementById('side');
      if (!side) return;
      let h = '';
      if (prog.done) h += '<div class="banner"><span><b>' + (prog.failed ? 'Niet gelukt' : 'Opgelost in ' + P.fmtTime(prog.elapsed)) + '</b>' + (isPractice ? '' : '<br><small>' + esc(rankText(boardDaily(g.id, date))) + '</small>') + '</span><button class="btn" id="bRes">Resultaat</button></div>';
      if (isPractice) {
        h += '<div class="panel"><h3>Oefenen</h3><p class="empty">Elke oefenpuzzel is nieuw en willekeurig. Kies een niveau:</p><div class="diffs">' + (g.expert ? [1, 2, 3, 4] : [1, 2, 3]).map((d) => '<button class="tab" data-d="' + d + '" aria-pressed="' + (d === diff) + '">' + DIFF[d] + '</button>').join('') + '</div><div class="row"><button class="btn primary" id="bNew">Nieuwe puzzel</button></div></div>';
      } else {
        h += '<div class="panel"><h3>Snelste collega\u2019s ' + (date === today ? 'vandaag' : 'op ' + esc(shortDate(date))) + '</h3>' + boardHTML(boardDaily(g.id, date), (r) => P.fmtTime(r.e.t), { sub: (r) => r.e.p + ' pt', empty: date === today ? 'Nog niemand opgelost. Pak de eerste plek!' : 'Geen tijden voor deze dag.' }) + '</div>';
        if (date !== today) h += '<p class="empty">Archiefpuzzels tellen niet mee voor de ranglijst.</p>';
        h += '<div class="panel"><h3>Meer puzzels</h3><div class="row"><a class="btn" href="#archief-' + esc(g.id) + '">Archief</a><a class="btn" href="#oefen-' + esc(g.id) + '">Oefenen</a></div></div>';
      }
      side.innerHTML = h;
      const r = side.querySelector('#bRes');
      if (r) r.onclick = () => showResult(g, mode, date, { t: prog.elapsed, h: prog.hints, m: prog.mistakes, f: prog.failed ? 1 : 0, share: prog.share }, { p: dailyPoints(g, diff, { t: prog.elapsed, h: prog.hints, m: prog.mistakes, f: prog.failed ? 1 : 0 }), counted: false, review: true });
      side.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { teardown(); playDaily(g, 'practice', today, { fresh: true, diff: +b.dataset.d }); }));
      const n = side.querySelector('#bNew');
      if (n) n.onclick = () => { teardown(); playDaily(g, 'practice', today, { fresh: true, diff }); };
    }
    paintSide();
    if (!prog.done) timer.start();
    cur = {
      key,
      destroy() { clearTimeout(saveT); if (!prog.done) persist(); timer.dispose(); try { inst.destroy && inst.destroy(); } catch (e) { console.error(e); } },
    };
    refresh = paintSide;
    ptStart(g.id);
    maybeHow(g);
  }

  function showResult(g, mode, date, res, out) {
    const today = P.today();
    const isPractice = mode === 'practice';
    const rows = isPractice ? [] : boardDaily(g.id, date);
    const next = dailies().find((x) => x.id !== g.id && !dailyStatus(x, today).done);
    const share = 'Pauze · ' + g.name + (isPractice ? ' (oefenen)' : ' #' + P.puzzleNo(date)) + '\n' + (res.f ? 'Niet gelukt na ' + P.fmtTime(res.t) : 'Opgelost in ' + P.fmtTime(res.t) + (res.h ? ' met ' + res.h + ' hint' + (res.h > 1 ? 's' : '') : ' zonder hints') + (isPractice ? '' : ' · ' + out.p + ' punten')) + (res.share ? '\n' + res.share : '') + '\n' + (res.f ? 'Lukt het jou wel?' : 'Kun jij het sneller?');
    const rank = rows.findIndex((r) => r.id === myId());
    openModal('<div class="res-ic" style="--g:' + esc(g.color) + '">' + (g.icon || '') + '</div><h2 id="mTitle">' + (out.review ? 'Je resultaat' : res.f ? 'Helaas, niet gelukt' : 'Opgelost!') + '</h2>' +
      '<div class="big">' + P.fmtTime(res.t) + '</div>' +
      '<div class="stats"><div class="stat"><b>' + (isPractice ? '–' : out.p) + '</b><span>punten</span></div><div class="stat"><b>' + (rank >= 0 ? '#' + (rank + 1) : '–') + '</b><span>' + (rows.length ? 'van ' + rows.length : 'plek') + '</span></div><div class="stat"><b>' + streakOf(me) + '</b><span>reeks</span></div></div>' +
      (mode === 'archive' ? '<p class="empty">Archiefpuzzels tellen niet mee voor de ranglijst.</p>' : '') +
      (API && !S.token && mode === 'daily' ? '<div class="join"><span>Zet deze tijd op de ranglijst.</span><button class="btn" id="resJoin">Kies je naam</button></div>' : '') +
      '<div class="share" id="shareTxt"></div><div class="row"><button class="btn sun" id="cp">Kopieer resultaat</button></div>' +
      '<div class="row">' + (isPractice ? '<button class="btn primary" id="again" data-autofocus>Nog een oefenpuzzel</button>' : next ? '<a class="btn primary" data-autofocus href="#spel-' + esc(next.id) + '">Volgende: ' + esc(next.name) + '</a>' : '<a class="btn primary" data-autofocus href="#oefen-' + esc(g.id) + '">Oefenpuzzel spelen</a>') + '<a class="btn" href="#ranglijst">Ranglijst</a></div>',
      (b) => {
        b.querySelector('#shareTxt').textContent = share;
        b.querySelector('#cp').onclick = (e) => copyText(share, e.currentTarget);
        const j = b.querySelector('#resJoin');
        if (j) j.onclick = () => showLogin();
        const a = b.querySelector('#again');
        if (a) a.onclick = () => { teardown(); playDaily(g, 'practice', today, { fresh: true }); };
        b.querySelectorAll('a[href]').forEach((x) => x.addEventListener('click', closeModal));
      });
  }

  /* ---------- arcade frame ---------- */
  function playArcade(g) {
    setNav('');
    view.innerHTML = '<div class="wrap" style="--g:' + esc(g.color) + '"><div class="gtop"><a class="back" href="#" aria-label="Terug">←</a><div class="gname">' + icon(g) + '<div><h1>' + esc(g.name) + '</h1><small id="aBest"></small></div></div><div class="tools"><button class="btn" id="bHow">Uitleg</button></div></div>' +
      '<div class="gbody' + (g.wide ? ' wide' : '') + '"><div class="stage arcade" id="stage"></div><aside class="side"><div class="panel"><h3>Kantoorrecords</h3><div class="tabs"><button class="tab" data-s="all">Aller tijden</button><button class="tab" data-s="week">Deze week</button></div><div id="aBoard"></div></div></aside></div></div>';
    let scope = 'all';
    const paint = () => {
      const a = me.arcade[g.id];
      document.getElementById('aBest').textContent = 'Jouw record: ' + (a ? P.fmtNum(a.best) : '0') + (a && a.wk === P.week(P.today()) ? ' · deze week ' + P.fmtNum(a.wkBest) : '');
      document.querySelectorAll('[data-s]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.s === scope));
      document.getElementById('aBoard').innerHTML = boardHTML(boardArcade(g.id, scope), (r) => P.fmtNum(r.v), { empty: 'Nog geen scores. Zet de eerste neer!' });
    };
    document.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => { scope = b.dataset.s; paint(); }));
    document.getElementById('bHow').onclick = () => showHow(g);
    const stage = document.getElementById('stage');
    let inst = {};
    const ctx = {
      get best() { return (me.arcade[g.id] && me.arcade[g.id].best) || 0; },
      officeBest() { const r = boardArcade(g.id, 'all')[0]; return r ? r.v : 0; },
      // multiplayer helpers
      player() { return { id: S.token ? S.uid : guestId(), uid: S.token ? S.uid : null, name: S.token ? S.name : 'Gast ' + guestId().slice(-3).toUpperCase(), photo: S.token ? photoOf(S.uid) : null, loggedIn: !!S.token }; },
      photoOf(uid) { return uid ? photoOf(uid) : null; },
      online: !!API,
      room(o) { return API && P.net ? P.net.room(Object.assign({ url: API, key: CFG.supabaseKey }, o)) : null; },
      login() { showLogin(); },
      finish({ score } = {}) {
        const s = Math.max(0, Math.floor(+score || 0));
        const r = recordArcade(g, s);
        if (r.record && s > 0) toast('Nieuw persoonlijk record: ' + P.fmtNum(s) + '!');
        return r;
      },
    };
    try { inst = g.mount(stage, ctx) || {}; }
    catch (e) { console.error(e); stage.innerHTML = '<p class="empty" style="padding:20px">Dit spel kon niet laden.</p>'; }
    cur = { key: 'arcade:' + g.id, destroy() { try { inst.destroy && inst.destroy(); } catch (e) { console.error(e); } } };
    paint();
    refresh = paint;
    ptStart(g.id);
    maybeHow(g);
  }

  /* =========================================================
     Router
     ========================================================= */
  function route() {
    teardown();
    if (API && Date.now() - lastPoll > 4000) poll();
    view.onclick = null;
    const h = location.hash.replace(/^#/, '');
    let m;
    window.scrollTo(0, 0);
    if (!h) return viewHome();
    if (h === 'ranglijst') return viewRanking();
    if (h === 'profiel') return viewProfile();
    if ((m = h.match(/^spel-([a-z0-9]+)$/)) && P.byId[m[1]]) {
      const g = P.byId[m[1]];
      if (g.kind === 'arcade') return playArcade(g);
      setNav('home');
      return playDaily(g, 'daily', P.today());
    }
    if ((m = h.match(/^oefen-([a-z0-9]+)$/)) && P.byId[m[1]] && P.byId[m[1]].kind === 'daily') { setNav('profiel'); return playDaily(P.byId[m[1]], 'practice', P.today()); }
    if ((m = h.match(/^archief-([a-z0-9]+)$/)) && P.byId[m[1]] && P.byId[m[1]].kind === 'daily') return viewArchive(P.byId[m[1]]);
    if ((m = h.match(/^dag-([a-z0-9]+)-(\d{4}-\d\d-\d\d)$/)) && P.byId[m[1]] && P.byId[m[1]].kind === 'daily') {
      const d = m[2];
      if (d > P.today() || d < P.EPOCH) { location.hash = '#archief-' + m[1]; return; }
      setNav('profiel');
      return playDaily(P.byId[m[1]], d === P.today() ? 'daily' : 'archive', d);
    }
    viewHome();
  }
  window.addEventListener('hashchange', route);

  // A new day: refresh the start page so new puzzles appear.
  let day = P.today();
  setInterval(() => {
    if (P.today() !== day) { day = P.today(); updateStreak(); if (!cur) route(); }
    else if (!cur && refresh && !location.hash) refresh();
  }, 30000);

  updateStreak();
  route();
  initCloud();

  // For automated tests only.
  P._app = { me: () => me, S, merge, dailyPoints, route };
}
