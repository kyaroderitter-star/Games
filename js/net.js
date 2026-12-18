/* Pauze.net — small realtime room client for multiplayer games.
   Uses Supabase Realtime (Phoenix websocket protocol) for presence, signalling and as a relay,
   and tries direct WebRTC data channels between every pair of players for low latency. */
(function () {
  'use strict';
  const P = window.Pauze;
  const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
  const HAS_RTC = typeof RTCPeerConnection === 'function';

  function room(opts) {
    const wsUrl = String(opts.url).replace(/^http/, 'ws').replace(/\/+$/, '') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(opts.key) + '&vsn=1.0.0';
    const topic = 'realtime:' + opts.topic;
    const me = String(opts.id);
    const on = opts.on || {};
    let ws = null, ref = 0, joinRef = '0', joined = false, closed = false, hb = null, retry = 0, retryT = null;
    let meta = Object.assign({}, opts.meta);
    let seq = 0, lastRelay = 0, relayBudget = 0, status = 'verbinden';
    const presence = new Map(); // id -> meta (incl. self)
    const rtc = new Map(); // id -> {pc, u, r, cands, made}

    function setStatus(s) { if (s !== status) { status = s; on.status && on.status(s); } }
    function raw(event, payload, t) {
      if (!ws || ws.readyState !== 1) return false;
      ws.send(JSON.stringify({ topic: t || topic, event, payload, ref: String(++ref), join_ref: joinRef }));
      return true;
    }
    function bcast(event, payload) { return joined && raw('broadcast', { type: 'broadcast', event, payload }); }
    function track() { if (joined) raw('presence', { type: 'presence', event: 'track', payload: meta }); }

    function connect() {
      if (closed) return;
      setStatus('verbinden');
      try { ws = new WebSocket(wsUrl); } catch (e) { return later(); }
      ws.onopen = () => {
        joinRef = String(++ref);
        ws.send(JSON.stringify({ topic, event: 'phx_join', ref: joinRef, join_ref: joinRef,
          payload: { config: { broadcast: { self: false, ack: false }, presence: { key: me }, private: false } } }));
        clearInterval(hb);
        hb = setInterval(() => raw('heartbeat', {}, 'phoenix'), 25000);
      };
      ws.onmessage = (m) => {
        let d; try { d = JSON.parse(m.data); } catch { return; }
        if (d.topic !== topic) return;
        if (d.event === 'phx_reply' && d.ref === joinRef) {
          if (d.payload && d.payload.status === 'ok') { joined = true; retry = 0; setStatus('online'); track(); }
          else { setStatus('fout'); }
        } else if (d.event === 'presence_state') {
          presence.clear();
          for (const [k, v] of Object.entries(d.payload || {})) presence.set(k, pickMeta(v));
          peersChanged();
        } else if (d.event === 'presence_diff') {
          for (const k of Object.keys((d.payload && d.payload.leaves) || {})) if (!(d.payload.joins || {})[k]) presence.delete(k);
          for (const [k, v] of Object.entries((d.payload && d.payload.joins) || {})) presence.set(k, pickMeta(v));
          peersChanged();
        } else if (d.event === 'broadcast' && d.payload) {
          const ev = d.payload.event, p = d.payload.payload;
          if (!p || typeof p !== 'object') return;
          if (ev === 'sig') { if (p.to === me) signal(p); return; }
          if (ev !== 'm') return;
          if (p.to && (Array.isArray(p.to) ? !p.to.includes(me) : p.to !== me)) return;
          if (p.x) { const c = rtc.get(p.f); if (c && c.u && c.u.readyState === 'open') return; } // have a direct line
          deliver(p);
        } else if (d.event === 'phx_error' || d.event === 'phx_close') {
          joined = false; try { ws.close(); } catch {}
        }
      };
      ws.onclose = () => { joined = false; clearInterval(hb); if (!closed) later(); };
      ws.onerror = () => {};
    }
    function later() {
      setStatus('offline');
      clearTimeout(retryT);
      retryT = setTimeout(connect, Math.min(8000, 600 * Math.pow(1.7, retry++)));
    }
    function pickMeta(v) {
      const m = (v && v.metas && v.metas[v.metas.length - 1]) || {};
      const o = Object.assign({}, m); delete o.phx_ref; delete o.phx_ref_prev; return o;
    }
    function peerIds() { return [...presence.keys()].filter((k) => k !== me); }
    function peersChanged() {
      if (HAS_RTC) {
        for (const id of peerIds()) if (!rtc.has(id) && me < id) makePc(id, true);
        for (const id of [...rtc.keys()]) if (!presence.has(id)) dropPc(id);
      }
      on.peers && on.peers(list());
    }
    function list() { return [...presence].map(([id, m]) => Object.assign({ id, self: id === me, p2p: p2p(id) }, m)); }

    /* ---------- WebRTC mesh ---------- */
    function makePc(id, initiator) {
      dropPc(id);
      const pc = new RTCPeerConnection({ iceServers: ICE });
      const c = { pc, u: null, r: null, cands: [], remote: false, t: Date.now(), init: initiator };
      rtc.set(id, c);
      pc.onicecandidate = (e) => { if (e.candidate) bcast('sig', { f: me, to: id, c: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate }); };
      pc.onconnectionstatechange = () => {
        const s = pc.connectionState;
        if (s === 'failed' || s === 'closed') {
          if (rtc.get(id) === c) { dropPc(id); if (initiator && presence.has(id) && !closed) setTimeout(() => { if (!rtc.has(id) && presence.has(id) && !closed) makePc(id, true); }, 4000); }
          on.peers && on.peers(list());
        }
      };
      const wire = (ch) => {
        ch.onopen = () => on.peers && on.peers(list());
        ch.onclose = () => on.peers && on.peers(list());
        ch.onmessage = (e) => { let p; try { p = JSON.parse(e.data); } catch { return; } if (p && typeof p === 'object') { p.f = id; deliver(p); } };
        if (ch.label === 'u') c.u = ch; else c.r = ch;
      };
      if (initiator) {
        wire(pc.createDataChannel('u', { ordered: false, maxRetransmits: 0 }));
        wire(pc.createDataChannel('r'));
        pc.createOffer().then((o) => pc.setLocalDescription(o)).then(() => bcast('sig', { f: me, to: id, sdp: pc.localDescription && pc.localDescription.toJSON ? pc.localDescription.toJSON() : pc.localDescription })).catch(() => {});
      } else {
        pc.ondatachannel = (e) => wire(e.channel);
      }
      return c;
    }
    function dropPc(id) {
      const c = rtc.get(id);
      if (!c) return;
      rtc.delete(id);
      try { c.pc.close(); } catch {}
    }
    async function signal(p) {
      if (!HAS_RTC || typeof p.f !== 'string') return;
      try {
        if (p.sdp && p.sdp.type === 'offer') {
          const c = makePc(p.f, false);
          await c.pc.setRemoteDescription(p.sdp);
          c.remote = true;
          for (const x of c.cands.splice(0)) c.pc.addIceCandidate(x).catch(() => {});
          const a = await c.pc.createAnswer();
          await c.pc.setLocalDescription(a);
          bcast('sig', { f: me, to: p.f, sdp: c.pc.localDescription.toJSON ? c.pc.localDescription.toJSON() : c.pc.localDescription });
        } else if (p.sdp && p.sdp.type === 'answer') {
          const c = rtc.get(p.f);
          if (c && !c.remote) { await c.pc.setRemoteDescription(p.sdp); c.remote = true; for (const x of c.cands.splice(0)) c.pc.addIceCandidate(x).catch(() => {}); }
        } else if (p.c) {
          const c = rtc.get(p.f);
          if (!c) return;
          if (c.remote) c.pc.addIceCandidate(p.c).catch(() => {}); else c.cands.push(p.c);
        }
      } catch (e) { /* signalling glitch: relay keeps working */ }
    }
    function p2p(id) { const c = rtc.get(id); return !!(c && c.r && c.r.readyState === 'open'); }

    /* ---------- messaging ---------- */
    function deliver(p) { if (typeof p.e === 'string' && typeof p.f === 'string') on.msg && on.msg(p.e, p.d, p.f); }
    // send(event, data, {to, fast}) — fast: unreliable, may be dropped (state updates); relay is rate limited.
    function send(e, d, o) {
      o = o || {};
      const targets = o.to ? [].concat(o.to) : peerIds();
      const missing = [];
      const body = { e, d };
      const s = JSON.stringify(body);
      for (const id of targets) {
        const c = rtc.get(id);
        const ch = c && (o.fast ? c.u : c.r);
        if (ch && ch.readyState === 'open') { try { ch.send(s); continue; } catch {} }
        missing.push(id);
      }
      if (!missing.length || !joined) return;
      const now = Date.now();
      if (o.fast) {
        // keep relayed state updates to about 12 per second per client
        relayBudget = Math.min(3, relayBudget + (now - lastRelay) / 83);
        lastRelay = now;
        if (relayBudget < 1) return;
        relayBudget -= 1;
        bcast('m', { e, d, f: me, x: 1 });
      } else {
        bcast('m', { e, d, f: me, n: ++seq, to: o.to || missing.length < targets.length ? (missing.length === 1 ? missing[0] : missing) : undefined });
      }
    }
    function setMeta(m) { meta = Object.assign({}, meta, m); track(); }
    function leave() {
      closed = true;
      clearInterval(hb); clearTimeout(retryT);
      for (const id of [...rtc.keys()]) dropPc(id);
      try { if (joined) raw('phx_leave', {}); } catch {}
      try { ws && ws.close(); } catch {}
      joined = false;
    }
    connect();
    return { send, setMeta, leave, list, p2p, get status() { return status; }, get id() { return me; } };
  }

  P.net = { room, available: () => typeof WebSocket === 'function' };
})();
