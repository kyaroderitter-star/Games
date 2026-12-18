// Knokken bot + balance regression harness. Runs the real js/games/knokken.js offline in Chromium (config stubbed,
// no network), drives cv.__knok.dbg.newMatch and steps the simulation with k.step(n).
// Usage: node tests/knokken-bots.js [plan,plan,...]   plans: smoke ladder dummy react mash pick ult perf (default: all)
// Exit code 1 when an assertion fails. As a module it exports { boot, runPlan, PLANS } for measurement scripts.
const { chromium } = require('playwright');

const CH = ['damien', 'chris', 'daniel', 'roderick', 'kyaro', 'niru'];
const ST = ['zaal', 'dak', 'kantine'];
const roster = (list) => list.map((x, i) => Object.assign({ id: x.id || 'b' + i, name: x.ch + i, ch: x.ch, bot: x.human ? 0 : 1, lv: x.lv || 3, team: x.team || 0 }, x.dummy ? { dummy: 1 } : {}, x.mash ? { mash: 1 } : {}, x.role ? { role: x.role } : {}));

/* ---------------- in-page runner ---------------- */
function PAGE() {
  const K = () => document.querySelector('.pz-knok canvas').__knok;
  const sgn = (v) => (v >= 0 ? 1 : -1);
  // novice-human proxy: walks about, mashes light/heavy when close, recovers clumsily
  function mash(g, b) {
    const m = b.__m || (b.__m = { t: 0, dir: 0 });
    const inp = { l: false, r: false, u: false, d: false };
    const foes = g.fighters.filter((f) => f !== b && !f.dead && !f.out);
    const t = foes.sort((a, c) => Math.abs(a.x - b.x) - Math.abs(c.x - b.x))[0];
    const solid = g.plats.filter((p) => !p.soft);
    const hp = solid.reduce((a, p) => (!a || Math.abs(p.x + p.w / 2 - b.x) < Math.abs(a.x + a.w / 2 - b.x) ? p : a), null);
    const off = !b.ground && (b.x < hp.x - 4 || b.x > hp.x + hp.w + 4 || b.y > hp.y + 4);
    if (off) { inp[b.x < hp.x + hp.w / 2 ? 'r' : 'l'] = true; if (b.vy > 2) { if (b.air > 1) inp.jump = true; else if (!b.upUsed) inp.heavy = true; } return inp; }
    if (--m.t <= 0) { m.t = 15 + Math.floor(Math.random() * 30); m.dir = t && Math.random() < 0.7 ? sgn(t.x - b.x) : Math.random() < 0.5 ? -1 : 1; if (Math.random() < 0.15) m.dir = 0; }
    if (m.dir) inp[m.dir > 0 ? 'r' : 'l'] = true;
    const near = t && Math.abs(t.x - b.x) < 130 && Math.abs(t.y - b.y) < 120;
    if (Math.random() < (near ? 0.07 : 0.015)) inp.light = true;
    if (Math.random() < (near ? 0.025 : 0.004)) inp.heavy = true;
    if (Math.random() < 0.012) inp.jump = true;
    if (Math.random() < 0.004) inp.dodge = true;
    if (t && t.y < b.y - 120 && Math.abs(t.x - b.x) < 200 && Math.random() < 0.05) inp.jump = true;
    if (Math.random() < 0.02) inp.throw = true;
    return inp;
  }
  // human-like smasher: walks up and fsmashes with a random charge (0-40 frames), so a smash can be read from its charge
  function smasher(g, b) {
    const m = b.__s || (b.__s = { t: 0, ch: 0, cool: 0 });
    const t = g.fighters.find((f) => f !== b && !f.dead && !f.out);
    if (!t || b.stun > 0) return {};
    if (m.ch > 0) { m.ch--; return { heavyHeld: true }; }
    if (m.cool > 0) { m.cool--; return {}; }
    const dx = t.x - b.x, inp = {};
    if (Math.abs(dx) > 75) { inp[dx > 0 ? 'r' : 'l'] = true; return inp; }
    if (b.atk || !b.ground) return {};
    m.ch = Math.floor(Math.random() * 41); m.cool = 30 + Math.floor(Math.random() * 30);
    return { heavy: true, heavyHeld: true, [dx > 0 ? 'r' : 'l']: true };
  }
  // spot-dodger: stays close and spot-dodges now and then (each dodge logged for the punish check)
  function dodger(g, b) {
    const m = b.__d || (b.__d = { t: 60, log: [] });
    const t = g.fighters.find((f) => f !== b && !f.dead && !f.out);
    if (!t || b.stun > 0 || !b.ground) return {};
    const dx = t.x - b.x;
    if (Math.abs(dx) > 70) return { [dx > 0 ? 'r' : 'l']: true };
    if (--m.t <= 0 && !b.atk && !(b.dodge > 0) && b.dcd <= 0) { m.t = 50 + Math.floor(Math.random() * 40); m.log.push(g.frame); return { dodge: true }; }
    return {};
  }
  function boxOf(f, m, CHARS) {
    const c = CHARS[f.ch]; let [bx, by, bw, bh] = m.b;
    if (bx >= 0) { bx *= c.reach; bw *= c.reach; }
    const face = m.back ? -f.face : f.face;
    return { x: face > 0 ? f.x + bx : f.x - bx - bw, y: f.y + by, w: bw, h: bh };
  }
  const ov = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  window.__KB = {
    run(cfg, opt) {
      opt = opt || {};
      const k = K(), D = k.dbg;
      const dummies = new Set(cfg.roster.filter((r) => r.dummy).map((r) => r.id)), mashers = new Set(cfg.roster.filter((r) => r.mash).map((r) => r.id));
      const role = {}; for (const r of cfg.roster) if (r.role) role[r.id] = r.role;
      D.setBotHook((g, b) => (role[b.id] === 'smasher' ? smasher(g, b) : role[b.id] === 'dodger' ? dodger(g, b) : dummies.has(b.id) ? {} : mashers.has(b.id) ? mash(g, b) : null));
      const hitAt = {};
      const g = D.newMatch(JSON.parse(JSON.stringify(cfg)));
      if (opt.limit) g.limit = opt.limit;
      if (opt.noItems) g.itemT = 1e12;
      const S = {}, byId = {};
      for (const f of g.fighters) { byId[f.id] = f; S[f.id] = { id: f.id, ch: f.ch, lv: f.lv, bot: f.bot, dummy: dummies.has(f.id), mash: mashers.has(f.id), deaths: [], hits: 0, hitsTaken: 0, edgeHits: 0, starts: {}, run: 0, maxRun: 0, last: null, prevAtk: null, seqs: [], seq: null, wasDead: false, prevStun: false, prevOff: false, lastHitObj: null, smashIn: 0, smashAvoid: 0, smashMiss: 0, killPct: [], wpnFr: {}, wpnKos: {}, alive: 0, pitFr: 0, edgeFr: 0 }; }
      const smash = []; // open smash attacks: { a, atk, v: Set }
      const SM = { fsmash: 1, usmash: 1, dsmash: 1 };
      const isOff = (f) => D.isOff(f);
      const lim = g.start + g.limit + 10, solid = g.plats.filter((q) => !q.soft);
      let firstKoAt = -1;
      while (!g.ended && g.frame < lim) {
        k.step(1);
        if (g.frame < g.start) continue;
        if (opt.wpn) for (const f of g.fighters) if (opt.wpn[f.id] && !f.wpn && !f.dead) f.wpn = opt.wpn[f.id]; // keep a weapon in hand (counter test)
        for (const f of g.fighters) {
          const s = S[f.id];
          if (f.dead) {
            if (!s.wasDead) {
              const bl = g.st.blast, lh = f.lastHit, since = lh ? g.frame - lh.at : 1e9;
              const side = f.x < bl.l ? 'L' : f.x > bl.r ? 'R' : f.y > bl.b ? 'B' : 'T';
              const cls = !lh || since >= 480 ? 'sd' : f.stun > 0 ? 'launched' : 'failrec';
              const atkK = f.atk ? f.atk.k : null;
              s.deaths.push({ side, cls, dmg: Math.round(f.dmg), since: since > 1e8 ? -1 : since, atk: atkK, exc: !!(f.ai && f.ai.exc), x: Math.round(f.x), pit: g.cfg.stage === 'dak' && Math.abs(f.x) < 262 && side === 'B' });
              if (lh && since < 480 && S[lh.by]) { S[lh.by].killPct.push(Math.round(f.dmg)); const a = byId[lh.by]; if (a) { const w = a.wpn || 'geen'; S[lh.by].wpnKos[w] = (S[lh.by].wpnKos[w] || 0) + 1; } }
              if (firstKoAt < 0) firstKoAt = g.frame;
              if (s.seq) { s.seqs.push(s.seq.n); s.seq = null; }
            }
            s.wasDead = true; s.prevAtk = null; s.prevStun = false; continue;
          }
          s.wasDead = false;
          s.alive++;
          s.wpnFr[f.wpn || 'geen'] = (s.wpnFr[f.wpn || 'geen'] || 0) + 1;
          if (g.cfg.stage === 'dak' && Math.abs(f.x) < 262 && f.y > 20) s.pitFr++;
          if (f.ground && !f.ground.soft && f.code === 0 && solid.some((q) => f.x - q.x < 70 && f.x - q.x >= -8 || q.x + q.w - f.x < 70 && q.x + q.w - f.x >= -8)) s.edgeFr++;
          // a hit landed on f this frame
          if (f.lastHit && f.lastHit !== s.lastHitObj) {
            s.lastHitObj = f.lastHit;
            if (f.lastHit.at === g.frame) {
              const a = byId[f.lastHit.by], sa = S[f.lastHit.by];
              s.hitsTaken++; (hitAt[f.id] = hitAt[f.id] || []).push({ at: g.frame, by: f.lastHit.by });
              if (sa) { sa.hits++; if (s.prevOff && !s.prevStun && a && a.ai && g.frame - (a.ai.egK || -1e9) < 45) sa.edgeHits++; } // edgeguard hit: a recovering victim, hit by an edgeguard action
              if (s.seq && s.seq.by === f.lastHit.by && s.prevStun) s.seq.n++; else { if (s.seq) s.seqs.push(s.seq.n); s.seq = { by: f.lastHit.by, n: 1, lv: a ? a.lv : 0 }; }
            }
          }
          if (s.seq && !(f.stun > 0 || f.freeze > 0) && !s.prevStun) { s.seqs.push(s.seq.n); s.seq = null; }
          s.prevStun = f.stun > 0 || f.freeze > 0;
          s.prevOff = isOff(f);
          // moves started
          if (f.atk && f.atk !== s.prevAtk) {
            const key = f.atk.k;
            s.starts[key] = (s.starts[key] || 0) + 1;
            if (key !== 'recover' && key !== 'gooi') { if (key === s.last) s.run++; else s.run = 1; s.last = key; s.maxRun = Math.max(s.maxRun, s.run); }
            if (SM[key] && f.atk.m.b) {
              // a smash counts for a bot once that bot can have seen it (start + its reaction time) while it is still coming
              // and the bot stands in its box then; avoided = the smash never hits it (moved away, dodged or hit the charger)
              smash.push({ a: f, atk: f.atk, v: new Set(), t0: g.frame });
            }
          }
          s.prevAtk = f.atk;
        }
        for (let i = smash.length - 1; i >= 0; i--) {
          const A = smash[i], live = A.a.atk === A.atk && !A.a.dead;
          if (live && !A.atk.hit.size) {
            const bx = boxOf(A.a, A.atk.m, D.CHARS);
            for (const v of g.fighters) if (v !== A.a && v.bot && !v.dead && !dummies.has(v.id) && !role[v.id] && !(g.teams && v.team === A.a.team) && g.frame === A.t0 + D.BOT[v.lv].react && !(v.stun > 0) && ov(bx, { x: v.x - 20, y: v.y - 112, w: 40, h: 112 })) { A.v.add(v.id); (A.r0 = A.r0 || {})[v.id] = v.ai ? v.ai.st.reacts : 0; }
          }
          if (live) continue;
          const cut = A.atk.t <= A.atk.m.s; // the smash never came out (the smasher was hit or grabbed first): neither avoided nor landed
          for (const id of A.v) { if (cut) continue; S[id].smashIn++; if (!A.atk.hit.has(id)) { S[id].smashMiss++; if (byId[id].ai && byId[id].ai.st.reacts > A.r0[id]) S[id].smashAvoid++; } if (opt.log) (window.__KBlog = window.__KBlog || []).push({ lv: byId[id].lv, hit: A.atk.hit.has(id), cf: A.atk.cf, int: A.a.stun > 0 || A.a.lastHit && A.a.lastHit.at >= A.t0, dx: Math.round(byId[id].x - A.a.x), code: byId[id].code, ex: A.atk.t }); }
          smash.splice(i, 1);
        }
      }
      D.setBotHook(null);
      // spot dodges that were punished: a hit on the dodger from its dodge until 20 frames after it ends
      let dodges = 0, punished = 0;
      for (const f of g.fighters) if (f.__d) for (const t of f.__d.log) { dodges++; if ((hitAt[f.id] || []).some((h) => h.at > t && h.at <= t + 22 + 20)) punished++; }
      const F = g.fighters.map((f) => { const s = S[f.id]; if (s.seq) s.seqs.push(s.seq.n); return { id: f.id, ch: f.ch, lv: f.lv, bot: s.bot, dummy: s.dummy, mash: s.mash, kos: f.kos, falls: f.falls, stocks: f.stocks, out: f.out, deaths: s.deaths, hits: s.hits, hitsTaken: s.hitsTaken, edgeHits: s.edgeHits, starts: s.starts, maxRun: s.maxRun, seqs: s.seqs, smashIn: s.smashIn, smashAvoid: s.smashAvoid, smashMiss: s.smashMiss, killPct: s.killPct, techs: f.techs || 0, ctr: f.ctr || 0, ctrKb: f.ctrKb || 0, ctrKo: f.ctrKo || 0, alive: s.alive, pitFr: s.pitFr, edgeFr: s.edgeFr, st: f.ai ? f.ai.st : null, wpnFr: s.wpnFr, wpnKos: s.wpnKos }; });
      return { dodges, punished, stage: g.cfg.stage, rules: g.cfg.rules, frames: g.frame - g.start, timeUp: !!(g.result && g.result.time) || !g.ended, winner: g.result ? g.result.rank[0] : null, rank: g.result ? g.result.rank : null, firstKo: firstKoAt < 0 ? -1 : firstKoAt - g.start, F };
    },
    // one ultimate from a spot, the victim far away; did the owner survive?
    ult(ch, stage, x, face) {
      const k = K(), D = k.dbg;
      // keep pressing until the ultimate is out (a landing lag can swallow the first press), then let go
      D.setBotHook((g, b) => (b.id === 'U' ? (b.__u || (b.atk && b.atk.k === 'u_' + ch && (b.__u = 1)) ? {} : { ult: true, l: face < 0, r: face > 0, u: false, d: false }) : {}));
      const g = D.newMatch({ stage, stocks: 3, rules: 'chaos', roster: [{ id: 'U', name: 'U', ch, bot: 1, lv: 3 }, { id: 'V', name: 'V', ch: 'daniel', bot: 1, lv: 3 }] });
      g.itemT = 1e12;
      k.step(g.start - g.frame - 1); // the hook fires from the first live frame on: set up before it
      const u = g.fighters[0], v = g.fighters[1];
      const fl = g.plats.filter((p) => !p.soft);
      const p = fl.find((q) => x >= q.x && x <= q.x + q.w) || fl[0];
      u.x = x; u.y = p.y; u.ground = p; u.vx = 0; u.vy = 0; u.face = face; u.meter = 100; u.inv = 0; u.lag = 0;
      v.x = x < 0 ? Math.max(...fl.map((q) => q.x + q.w)) - 60 : Math.min(...fl.map((q) => q.x)) + 60; v.y = 0;
      let started = false, ended = false;
      for (let i = 0; i < 360; i++) {
        k.step(1);
        if (u.atk && u.atk.k === 'u_' + ch) started = true;
        if (started && !u.atk) ended = true;
        if (u.dead) break;
        if (ended && i > 200) break;
      }
      D.setBotHook(null);
      return { ch, stage, x, face, started, died: u.falls > 0, endX: Math.round(u.x) };
    },
    // move choice: the bot stands next to a target at dmg %; n fresh picks (KO moves at high %, quick hits at low %)
    pick(lv, dmg, n) {
      const k = K(), D = k.dbg, out = { n: 0, ko: 0, quick: 0, keys: {} };
      D.setBotHook((g, b) => ({}));
      for (let i = 0; i < n; i++) {
        const g = D.newMatch({ stage: 'zaal', stocks: 3, rules: 'klassiek', roster: [{ id: 'B', name: 'B', ch: ['damien', 'chris', 'daniel', 'roderick', 'kyaro', 'niru'][i % 6], bot: 1, lv }, { id: 'T', name: 'T', ch: 'daniel', bot: 1, lv: 1 }] });
        g.itemT = 1e12; k.step(g.start - g.frame + 2);
        const [b, t] = g.fighters; b.x = 0; t.x = 62 + (i % 3) * 14; b.face = 1; t.face = -1; t.dmg = dmg; b.lag = t.lag = 0; b.vx = t.vx = 0;
        for (let j = 0; j < 45; j++) k.step(1); // let the snapshots settle on the new spot
        b.x = 0; t.x = 62 + (i % 3) * 14; b.face = 1; t.dmg = dmg; b.atk = null; b.lag = 0; b.ai = null;
        D.setBotHook(null); const e = D.botPick(b, t, true); D.setBotHook(() => ({}));
        if (!e) continue;
        out.n++; out.keys[e.key] = (out.keys[e.key] || 0) + 1;
        if (e.ko) out.ko++;
        if (/^(jab|ftilt|utilt|dtilt)$/.test(e.key)) out.quick++;
      }
      D.setBotHook(null);
      return out;
    },
    // brain cost: p95 of single bot steps with n bots
    perf(n, stage, frames) {
      const k = K(), D = k.dbg, CH = ['damien', 'chris', 'daniel', 'roderick', 'kyaro', 'niru'];
      const prof = []; D.setBotProf(prof);
      const g = D.newMatch({ stage, stocks: 9, rules: 'klassiek', roster: Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'p' + i, ch: CH[i % 6], bot: 1, lv: 1 + (i % 4) })) });
      const steps = [];
      for (let i = 0; i < frames && !g.ended; i++) { const t0 = performance.now(); k.step(1); steps.push(performance.now() - t0); }
      D.setBotProf(null);
      prof.sort((a, b) => a - b); steps.sort((a, b) => a - b);
      const q = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))];
      return { n, stage, calls: prof.length, mean: prof.reduce((a, b) => a + b, 0) / Math.max(1, prof.length), med: q(prof, 0.5), p95: q(prof, 0.95), p99: q(prof, 0.99), stepMed: q(steps, 0.5), stepP95: q(steps, 0.95) };
    },
  };
}

/* ---------------- plans ---------------- */
const PLANS = {
  smoke: () => { const out = []; for (const st of ST) for (let i = 0; i < 6; i++) out.push({ cfg: { stage: st, stocks: 3, rules: 'klassiek', roster: roster([{ ch: CH[i], lv: 3 }, { ch: CH[(i + 1 + (st === 'dak' ? 2 : 0)) % 6], lv: 3 }]) } }); return out; },
  ladder: () => { const out = []; for (const lo of [1, 2, 3]) for (let r = 0; r < 6; r++) { const ch = CH[(r * 5 + lo) % 6], st = ST[r % 3]; const a = { ch, lv: lo + 1, id: 'hi' }, b = { ch, lv: lo, id: 'lo' }; out.push({ tag: (lo + 1) + 'v' + lo, cfg: { stage: st, stocks: 3, rules: 'klassiek', roster: roster(r % 2 ? [a, b] : [b, a]) } }); } return out; },
  // reactions: a human-like smasher (random charge) and a spot-dodger, against level 1, 3 and 4
  react: () => { const out = []; for (const lv of [1, 3, 4]) for (let r = 0; r < 36; r++) { const st = r % 2 ? 'kantine' : 'zaal'; out.push({ tag: 'sm' + lv, opt: { limit: 60 * 60, noItems: 1 }, cfg: { stage: st, stocks: 99, rules: 'klassiek', roster: roster([{ ch: CH[r % 6], lv, id: 'bot' }, { ch: CH[(r + 2) % 6], role: 'smasher', id: 'sm' }]) } }); if (r < 18) out.push({ tag: 'dg' + lv, opt: { limit: 45 * 60, noItems: 1 }, cfg: { stage: st, stocks: 99, rules: 'klassiek', roster: roster([{ ch: CH[r % 6], lv, id: 'bot' }, { ch: CH[(r + 4) % 6], role: 'dodger', id: 'dg' }]) } }); } return out; },
  // a novice human proxy (walks about, mashes buttons) against level 1
  mash: () => { const out = []; for (let r = 0; r < 6; r++) out.push({ tag: 'mash', cfg: { stage: ST[r % 3], stocks: 3, rules: 'klassiek', roster: roster([{ ch: CH[r], lv: 1, id: 'bot' }, { ch: CH[(r + 3) % 6], mash: 1, id: 'mash' }]) } }); return out; },
  dummy: () => { const out = []; for (const lv of [1, 2, 3, 4]) for (const st of ST) out.push({ tag: 'lv' + lv, opt: { limit: 90 * 60, noItems: 1 }, cfg: { stage: st, stocks: 3, rules: 'klassiek', roster: roster([{ ch: CH[(lv + ST.indexOf(st)) % 6], lv, id: 'bot' }, { ch: CH[(lv + 3) % 6], dummy: 1, id: 'dummy' }]) } }); return out; },
};

/* ---------------- runner ---------------- */
async function boot(workers) {
  const b = await chromium.launch();
  const pages = [], errs = [];
  for (let i = 0; i < workers; i++) {
    const c = await b.newContext({ viewport: { width: 900, height: 600 } });
    await c.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.PAUZE_CONFIG={}' }));
    await c.route(/^https?:\/\//, (r) => r.abort()); // no network
    const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
    await p.addInitScript(() => { localStorage.setItem('pz:seen:knokken', '1'); localStorage.setItem('pz:knok:mute', '1'); });
    await p.addInitScript(PAGE);
    await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html') + '#spel-knokken');
    await p.waitForFunction(() => document.querySelector('.pz-knok canvas') && document.querySelector('.pz-knok canvas').__knok);
    await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
    pages.push(p);
  }
  return { b, pages, errs };
}
async function runPlan(env, plan) {
  const res = new Array(plan.length); let next = 0;
  await Promise.all(env.pages.map(async (p) => { while (next < plan.length) { const i = next++; res[i] = Object.assign({ tag: plan[i].tag || null }, await p.evaluate(([c, o]) => window.__KB.run(c, o), [plan[i].cfg, plan[i].opt || {}])); } }));
  return res;
}
const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '-');
function deathStats(R, filter) {
  const d = [].concat(...R.map((m) => [].concat(...m.F.filter(filter || (() => true)).map((f) => f.deaths))));
  return { n: d.length, sd: d.filter((x) => x.cls === 'sd').length, botNoStun: d.filter((x) => x.side === 'B' && x.cls !== 'launched').length, plunge: d.filter((x) => /^(dair|dheavy|stamp|duik|u_damien)$/.test(x.atk || '')).length, exc: d.filter((x) => x.exc).length };
}

if (require.main === module) {
  (async () => {
    const t0 = Date.now();
    const want = (process.argv[2] || 'smoke,ladder,dummy,react,mash,pick,ult,perf').split(',');
    const env = await boot(+(process.env.WORKERS || 4));
    const fails = [];
    const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };
    const info = {};
    if (want.includes('smoke')) {
      const R = await runPlan(env, PLANS.smoke());
      const ds = deathStats(R);
      const dakTo = R.filter((m) => m.stage === 'dak' && m.timeUp).length;
      console.log('[smoke] 18 lv3 1v1 matches, avg', Math.round(R.reduce((s, m) => s + m.frames, 0) / R.length / 60), 's, deaths', ds.n, 'timeouts', R.filter((m) => m.timeUp).length);
      check(ds.sd === 0, 'self-destructs = 0 (got ' + ds.sd + ')');
      check(dakTo <= 4, 'dak timeouts <= 4/6 (got ' + dakTo + ')');
      check(ds.botNoStun / Math.max(1, ds.n) < 0.08, 'bottom deaths without hitstun < 8% (got ' + pct(ds.botNoStun, ds.n) + ')');
      info.smoke = R;
    }
    if (want.includes('ladder')) {
      const R = await runPlan(env, PLANS.ladder());
      for (const tag of ['2v1', '3v2', '4v3']) {
        const ms = R.filter((m) => m.tag === tag), w = ms.filter((m) => !m.timeUp && m.winner === 'hi').length;
        check(w >= ms.length - 1, 'ladder ' + tag + ': higher level wins (max 1 upset) ' + w + '/' + ms.length + ' (timeouts ' + ms.filter((m) => m.timeUp).length + ')');
      }
      info.ladder = R;
    }
    if (want.includes('dummy')) {
      const R = await runPlan(env, PLANS.dummy());
      for (const lv of [1, 2, 3, 4]) {
        const ms = R.filter((m) => m.tag === 'lv' + lv), ok = ms.filter((m) => !m.timeUp && m.winner === 'bot');
        check(ok.length === ms.length, 'lv' + lv + ' finishes a passive dummy (3 stocks) within 90 s: ' + ok.length + '/' + ms.length + ' (slowest ' + Math.round(Math.max(...ms.map((m) => m.frames)) / 60) + ' s)');
      }
    }
    if (want.includes('react')) {
      const R = await runPlan(env, PLANS.react());
      const BOT = await env.pages[0].evaluate(() => document.querySelector('.pz-knok canvas').__knok.dbg.BOT);
      for (const lv of [1, 3, 4]) {
        const sm = R.filter((m) => m.tag === 'sm' + lv).map((m) => m.F.find((f) => f.id === 'bot')), dg = R.filter((m) => m.tag === 'dg' + lv);
        const inn = sm.reduce((a, f) => a + f.smashIn, 0), av = sm.reduce((a, f) => a + f.smashAvoid, 0), miss = sm.reduce((a, f) => a + f.smashMiss, 0), lat = Math.min(...sm.concat(dg.map((m) => m.F.find((f) => f.id === 'bot'))).map((f) => f.st.minLat));
        const dd = dg.reduce((a, m) => a + m.dodges, 0), dp = dg.reduce((a, m) => a + m.punished, 0);
        console.log('[react] lv' + lv + ' smashes avoided by a reaction ' + av + '/' + inn + ' (' + pct(av, inn) + '; missed for any reason ' + pct(miss, inn) + '), fastest reaction ' + lat + ' frames, spot dodges punished ' + dp + '/' + dd + ' (' + pct(dp, dd) + ')');
        check(lat >= BOT[lv].react, 'lv' + lv + ' never reacts sooner than ' + BOT[lv].react + ' frames (fastest ' + lat + ')');
        if (lv === 1) check(av / Math.max(1, inn) <= 0.1, 'lv1 avoids <= 10% of smashes');
        else if (lv === 3) check(av / Math.max(1, inn) >= 0.25, 'lv3 avoids >= 25% of smashes');
        if (lv >= 3) check(dp / Math.max(1, dd) >= 0.5, 'lv' + lv + ' punishes >= 50% of spot dodges in front of it');
      }
    }
    if (want.includes('mash')) {
      const R = await runPlan(env, PLANS.mash());
      const ok = R.filter((m) => m.timeUp || m.winner === 'mash').length;
      console.log('[mash] lv1 vs button masher: masher wins ' + R.filter((m) => !m.timeUp && m.winner === 'mash').length + ', timeouts ' + R.filter((m) => m.timeUp).length + ', lv1 wins ' + R.filter((m) => !m.timeUp && m.winner === 'bot').length);
      check(ok * 2 >= R.length, 'lv1 is beatable: masher wins or time runs out in >= 50% (' + ok + '/' + R.length + ')');
    }
    if (want.includes('pick')) {
      const [hi, lo] = await env.pages[0].evaluate(() => [window.__KB.pick(3, 160, 50), window.__KB.pick(3, 20, 50)]);
      console.log('[pick] lv3 at 160%: KO move ' + hi.ko + '/' + hi.n + ' ' + JSON.stringify(hi.keys) + ' · at 20%: jab/tilt ' + lo.quick + '/' + lo.n + ' ' + JSON.stringify(lo.keys));
      check(hi.ko >= 0.8 * hi.n && hi.n >= 40, 'lv3 picks a KO move at 160% in >= 80% (' + hi.ko + '/' + hi.n + ')');
      check(lo.quick >= 0.7 * lo.n && lo.n >= 40, 'lv3 picks a jab or tilt at 20% in >= 70% (' + lo.quick + '/' + lo.n + ')');
    }
    if (want.includes('ult')) {
      const jobs = [];
      for (const ch of CH) for (const st of ST) for (const pos of ['mid', 'edge']) jobs.push([ch, st, pos]);
      const out = [];
      let next = 0;
      await Promise.all(env.pages.map(async (p) => { while (next < jobs.length) { const [ch, st, pos] = jobs[next++]; const x = st === 'dak' ? (pos === 'mid' ? 520 : 700) : pos === 'mid' ? 0 : (st === 'zaal' ? 460 : 600); for (const face of [1, -1]) out.push(await p.evaluate(([a, b, c, d]) => window.__KB.ult(a, b, c, d), [ch, st, x, face])); } }));
      const died = out.filter((r) => r.died);
      check(out.every((r) => r.started), 'every ultimate starts (' + out.filter((r) => r.started).length + '/' + out.length + ')');
      check(!died.length, 'the owner survives every ultimate from the centre and the edge (' + (out.length - died.length) + '/' + out.length + ')' + (died.length ? ' died: ' + died.map((r) => r.ch + '@' + r.stage + ':' + r.x + '/' + r.face).join(' ') : ''));
    }
    if (want.includes('perf')) {
      const r = await env.pages[0].evaluate(() => [window.__KB.perf(7, 'zaal', 2400), window.__KB.perf(7, 'dak', 2400)]);
      for (const x of r) console.log('  perf', x.stage, 'bots', x.n, 'brain calls', x.calls, 'mean', x.mean.toFixed(4), 'med', x.med.toFixed(3), 'p95', x.p95.toFixed(3), 'p99', x.p99.toFixed(3), 'ms · whole step med', x.stepMed.toFixed(3), 'p95', x.stepP95.toFixed(3), 'ms');
      check(r.every((x) => x.p95 < 0.5 && x.mean < 0.5), 'brain p95 and mean per bot step < 0.5 ms (timer resolution is about 0.1 ms)');
    }
    // information: per-character win% and median KO% over everything that ran
    const all = [].concat(info.smoke || [], info.ladder || []);
    if (all.length) {
      const cw = {};
      for (const m of all) { if (m.timeUp) continue; for (const f of m.F) { const c = cw[f.ch] = cw[f.ch] || { g: 0, w: 0 }; c.g++; if (m.winner === f.id) c.w++; } }
      console.log('  info: win% per character', Object.entries(cw).map(([c, v]) => c + ' ' + pct(v.w, v.g) + ' (' + v.g + ')').join(', '));
      console.log('  info: median KO%', med([].concat(...all.map((m) => [].concat(...m.F.map((f) => f.killPct))))));
    }
    check(!env.errs.length, 'no page errors' + (env.errs.length ? ': ' + env.errs.slice(0, 3).join(' | ') : ''));
    await env.b.close();
    console.log((fails.length ? 'FAILED ' + fails.length : 'ALL OK') + ' in ' + Math.round((Date.now() - t0) / 1000) + ' s');
    process.exit(fails.length ? 1 : 0);
  })().catch((e) => { console.error(e); process.exit(1); });
}
module.exports = { boot, runPlan, PLANS, roster, deathStats, CH, ST, med, pct };
