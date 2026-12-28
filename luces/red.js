// Cinco Luces con amigos: la sala (servidor/luces.js), la conexión directa entre los navegadores y lo que se dicen durante el juego.
// Cada quien mueve a su guardián. Uno de la sala lleva el mundo (bestia, agua, pisos) y se lo cuenta a los demás; si se va, sigue el siguiente.
(() => {
  "use strict";
  const CASA = "miescuadra.com", esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), ICE = [{urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"]}], R = Math.round, r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
  const ERR = {lleno: "Esa sala ya está llena. Caben cinco.", "no-sala": "Esa sala ya se cerró. Crea otra y manda el enlace.", guardian: "Ese guardián ya lo tiene otro. Elige uno libre."};
  let ws = null, yoU = "", cod = "", gente = [], msg = "", sinSesion = false, espera = 1500, copiado = 0; const pares = new Map();
  let dentro = 0, listo = 0, oculto = 0, tP = 0, tW = 0, tC = 0, tv = 0, nada = 0, ult = [];
  const manda = o => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); }, soyG = () => gente.find(g => g[0] === yoU), otro = u => OT.find(o => o.u === u);

  // ---------- conexión directa. Si no se logra en 9 segundos, pasa por el servidor ----------
  function par(u) {
    const p = {u, pc: null, r: null, q: null, ok: 0, cola: [], hie: [], rel: 0}; pares.set(u, p); if (!window.RTCPeerConnection) { p.rel = 1; return p; }
    const pc = p.pc = new RTCPeerConnection({iceServers: ICE}); pc.onicecandidate = e => { if (e.candidate) manda({k: "a", u, d: {c: e.candidate.toJSON()}}); };
    const canal = c => { c.onmessage = e => recibe(u, e.data); if (c.label === "r") { p.r = c; const va = () => { p.ok = 1; p.rel = 0; [...(p.sal || []), ...p.cola].forEach(m => c.send(m)); p.sal = []; p.cola = []; }; c.readyState === "open" ? va() : c.onopen = va; c.onclose = () => { if (pares.get(u) === p) { p.ok = 0; p.rel = 1; } }; } else p.q = c; };
    if (yoU < u) { canal(pc.createDataChannel("r")); canal(pc.createDataChannel("q", {ordered: false, maxRetransmits: 0})); pc.createOffer().then(o => pc.setLocalDescription(o)).then(() => manda({k: "a", u, d: {o: pc.localDescription}})).catch(console.error); } else pc.ondatachannel = e => canal(e.channel);
    pc.onconnectionstatechange = () => { if (pc.connectionState === "failed") { p.ok = 0; p.rel = 1; suelta(p); } }; setTimeout(() => { if (!p.ok) { p.rel = 1; suelta(p); } }, 9000); return p;
  }
  const suelta = p => { (p.sal ||= []).push(...p.cola.splice(0)); };
  setInterval(() => { const l = []; for (const p of pares.values()) { if (!p.rel) continue; const m = [...(p.sal || []), ...Object.values(p.rap || {})]; p.sal = []; p.rap = {}; if (m.length) l.push([p.u, m]); } if (l.length) manda({k: "ab", l}); }, 120);
  async function senal(u, d) {
    let p = pares.get(u); if (d?.gg) { if (p) for (const t of d.gg) recibe(u, t); return; } if (!d || !gente.some(g => g[0] === u)) return; p ||= par(u); let pc = p.pc; if (!pc) return;
    try { if (d.o) { await pc.setRemoteDescription(d.o); await pc.setLocalDescription(await pc.createAnswer()); manda({k: "a", u, d: {a: pc.localDescription}}); } if (d.a) await pc.setRemoteDescription(d.a); if (d.o || d.a) for (const c of p.hie.splice(0)) await pc.addIceCandidate(c); if (d.c) pc.remoteDescription ? await pc.addIceCandidate(d.c) : p.hie.push(d.c); } catch (e) { console.warn(e); }
  }
  const quita = u => { const p = pares.get(u); pares.delete(u); try { p?.pc?.close(); } catch (e) {} };
  function a(u, m) { const p = pares.get(u); if (!p) return; const t = JSON.stringify(m); if (p.ok && p.r?.readyState === "open") p.r.send(t); else if (p.rel) (p.sal ||= []).push(t); else p.cola.push(t); }
  const todos = m => { for (const g of gente) if (g[0] !== yoU) a(g[0], m); };
  function rapido(m) { const t = JSON.stringify(m); for (const g of gente) { const p = g[0] !== yoU && pares.get(g[0]); if (!p) continue; if (p.ok && p.q?.readyState === "open") { if (p.q.bufferedAmount < 60000) p.q.send(t); } else if (p.rel) (p.rap ||= {})[m[0]] = t; } }

  // ---------- lo que cuenta el que lleva el mundo ----------
  function foto() {
    const m = S.m, u = S.gu, f = S.pu, z = S.pz, s = S.sal;
    return {t: r2(S.t), m: m ? [R(m.x), R(m.y), r2(m.ph), m.cae || 0, m.dos || 0] : 0, b: [S.puente.ok ? 1 : 0, S.puente.roto ? 1 : 0, S.log.roto ? 1 : 0, S.mh ? 1 : 0, S.mh2 ? 1 : 0], ag: S.ag ? [r1(S.ag.y), R(S.ag.fx)] : 0, so: S.som ? [R(S.som.x), r2(S.som.q)] : 0,
      gu: [u.st, r2(u.t), R(u.x), r2(u.h)], pu: [f.st, r2(f.t), R(f.x), r2(f.h)], pz: [R(z.x), R(z.y), R(z.vx), R(z.vy)], sa: [s.st, r2(s.t), R(s.x)], bi: S.bichos.map(b => [R(b.x), r2(b.h), r2(b.s), b.d]), pl: S.pla.map(o => [r2(o.k * 10) / 10, o.d, o.act]), re: r2(S.reja), cr: S.cri.map(c => Math.min(99, r1(c))), cx: S.cx.map(c => Math.min(99, r1(c))), h: S.hab, cp, fi: S.fina ? 1 : 0, ti: R(tiempo)};
  }
  function aplica(w) {
    const d = w.t + .05 - S.t; S.t += Math.abs(d) > .4 ? d : d * .15; tiempo = Math.max(tiempo, w.ti);
    if (w.m) { if (!S.m && !S.tronco && !(w.m[3] === 1)) { HAZ.bes(w.m[0], w.m[1], w.m[4]); if (S.m) S.m.na = S.t; } const m = S.m; if (m) { const k = Math.abs(w.m[0] - m.x) > 220 ? 1 : .3; m.x += (w.m[0] + (m.cae ? 0 : 14) - m.x) * k; if (!m.cae) m.y += (w.m[1] - m.y) * k; if (w.m[3] && !m.cae) m.cae = w.m[3]; } } else if (S.m && !S.tronco) { S.m.nn = (S.m.nn || 0) + 1; if (S.m.nn > 12) S.m = null; }
    if (w.b[0] && !S.puente.ok) HAZ.puente(); if (w.b[1] && !S.puente.roto) HAZ.roto(); if (w.b[2] && !S.log.roto) { S.log.roto = true; quiebra(S.log, 22); } if (w.b[3]) S.mh = true; if (w.b[4]) S.mh2 = true;
    if (w.ag) { if (!S.ag) { if (S.p.x < 11600) S.ag = {y: w.ag[0], fx: w.ag[1]}; } else { S.ag.y += (w.ag[0] - S.ag.y) * .3; S.ag.fx = w.ag[1]; } }
    if (w.so && !S.fina) { if (!S.som) HAZ.som(w.so[0]); else { const k = Math.abs(w.so[0] - S.som.x) > 260 ? 1 : .3; S.som.x += (w.so[0] + 14 - S.som.x) * k; S.som.q = Math.max(S.som.q, w.so[1]); } }
    const g = S.gu; if (w.gu[0] !== g.st || w.gu[0] === 1) { if (w.gu[0] === 1 && g.st === 0) { A.r(70, .9, .6); if (!S.v9) { S.v9 = 1; di("Algo se mueve bajo la tierra", 2.6); } } if (!(g.st > w.gu[0] && w.gu[0] && w.gu[1] < .15)) [g.st, g.t, g.x, g.h] = w.gu; }
    const f = S.pu; if (w.pu[0] !== f.st || f.st === 1) { if (!(w.pu[0] === f.st - 1 && w.pu[1] < .15)) { [f.st, f.t, , f.h] = w.pu; f.x += (w.pu[2] - f.x) * (f.st === 1 && Math.abs(f.x - w.pu[2]) < 200 ? .5 : 1); } }
    const z = S.pz; if (Math.hypot(w.pz[0] - z.x, w.pz[1] - z.y) > 160) { z.x = w.pz[0]; z.y = w.pz[1]; } else { z.x += (w.pz[0] - z.x) * .3; z.y += (w.pz[1] - z.y) * .3; } z.vx = w.pz[2]; z.vy = w.pz[3];
    const s = S.sal; if (w.sa[0] !== s.st && !(w.sa[0] === s.st - 1 && w.sa[1] < .15)) [s.st, s.t, s.x] = w.sa;
    w.bi.forEach((q, i) => { const b = S.bichos[i]; if (!b) return; b.x += (q[0] - b.x) * (Math.abs(q[0] - b.x) > 120 ? 1 : .3); b.h = Math.max(b.h, q[1]); if (q[1] <= 0 && b.h < 2.2) b.h = 0; b.s = q[2]; b.d = q[3]; });
    w.pl.forEach((q, i) => { const o = S.pla[i]; if (!o) return; o.k += (q[0] - o.k) * (Math.abs(q[0] - o.k) > .15 ? 1 : .25); o.d = q[1]; if (o.barca) o.act = q[2]; });
    if (w.re > 0 && S.reja <= 0) { S.reja = .01; S.cri = S.cri.map(() => 1e9); } if (!S.lib && w.h > S.hab) { S.hab = w.h; if (w.h > 3) S.pu.st = 5; } if (w.cp > cp) HAZ.cp(w.cp); if (w.fi && !S.fina) HAZ.fina();
  }
  const cajas = () => S.cajas.map(c => [R(c.x), R(c.y)]);
  const LLEGAJ = {
    p(u, m) { const o = otro(u); if (!o) return; const [, gen, x, y, vx, vy, f, fl, luz] = m, era = o.down, n = !o.vis || o.gen !== gen; Object.assign(o, {gen, tx: x, ty: y, vx, vy, f, g: !!(fl & 1), tira: !!(fl & 2), push: !!(fl & 4), rope: !!(fl & 8), down: !!(fl & 16), agua: !!(fl & 32), edad: 0, ul: performance.now(), vis: !o.lejos}); if (luz >= .8 && !(o.flare > .3) && Math.abs(x - S.p.x) < 900) A.n(520, 1040, .5, .1); o.flare = luz; if (n) { o.x = x; o.y = y; } if (era !== o.down || n) luces(); },
    w(u, m) { if (!dentro || RED.lider() !== u) return; if (m[1] > RED.gen) { if (performance.now() - tP > 1500) { tP = performance.now(); a(u, ["hola"]); listo = 0; tEst = performance.now(); } return; } if (m[1] === RED.gen && listo) aplica(m[2]); },
    e(u, m) { if (dentro && listo && m[1] === RED.gen && Object.hasOwn(HAZ, m[2])) HAZ[m[2]](...m.slice(3)); },
    mt(u, m) { if (dentro && Number.isInteger(m[2]) && CPS[m[2]] !== undefined && m[1] > RED.gen) montar(m[1], m[2], m[3]); },
    c(u, m) { if (!dentro || m[1] !== RED.gen) return; const c = S.cajas[m[2]]; if (!c || S.t - (c.mt ?? -9) < .3 && yoU < u) return; c.x = m[3]; if (Math.abs(c.y - m[4]) > 8) { c.y = m[4]; c.vy = 0; } },
    cs(u, m) { if (dentro && listo && m[1] === RED.gen && RED.lider() === u) ponCajas(m[2], 14); },
    hola(u) { if (RED.soy()) a(u, ["est", RED.gen, cp, [...rec], foto(), cajas(), S.pal.map(q => [q.on, r1(q.q)]), S.on]); },
    est(u, m) { if (!dentro || listo) return; if (CPS[m[2]] === undefined) return; if (m[1] !== RED.gen || m[2] !== cp || tardo) montar(m[1], m[2]); rec = new Set(m[3]); ponCajas(m[5], 0); m[6].forEach((q, i) => { if (S.pal[i]) [S.pal[i].on, S.pal[i].q] = q; }); S.on = {...m[7]}; aplica(m[4]); listo = 1; tardo = 0; junto = 90; },
    up(u, m) { if (dentro && S.muerto) { revive(m[1], m[2]); const o = otro(u); di((o ? o.n : "Un amigo") + " te encendió", 1.8); } },
    zz(u, m) { const o = otro(u); if (o) { o.lejos = m[1]; o.vis = !m[1] && performance.now() - o.ul < 3500; luces(); } }
  };
  let tEst = 0, tardo = 0, junto = 0;
  const ponCajas = (l, d) => l.forEach((q, i) => { const c = S.cajas[i]; if (c && S.t - (c.mt ?? -9) > 1 && Math.hypot(c.x - q[0], c.y - q[1]) > d) { c.x = q[0]; c.y = q[1]; c.vy = 0; } });
  const recibe = (u, t) => { let m; try { m = JSON.parse(t); } catch (e) { return; } if (Array.isArray(m) && Object.hasOwn(LLEGAJ, m[0])) try { LLEGAJ[m[0]](u, m); } catch (e) { console.error(e); } };
  function montar(gen, n, tit) { RED.gen = gen; tv = 0; monta(n); for (const o of OT) { o.gen = -1; o.down = false; } luces(); if (tit) { mejor(); rotulo(mu(CPS[n])); dice(n === I3 ? "El sol no se apagó. Se quedó dormido." : "El agua subió la noche en que se fue el sol.", 7); } }

  let lid = "", tL = 0;
  window.RED_ = RED = {
    gen: 0, a, get gente() { return gente; }, get pares() { return [...pares.values()].map(p => [p.u, p.ok, p.rel]); }, get dentroYa() { return dentro; }, get listo() { return listo; }, get yo() { return yoU; }, get cod() { return cod; },
    lider() { const n = performance.now(); if (n - tL > 90) { tL = n; const q = gente.find(g => g[0] === yoU ? dentro && listo && !oculto : otro(g[0])?.vis); lid = q ? q[0] : ""; } return lid; },
    soy() { return !!dentro && !!listo && !oculto && (gente.length < 2 || RED.lider() === yoU); },
    lugar: () => Math.max(0, gente.findIndex(g => g[0] === yoU)),
    ev(m) { if (m[0] === "roca") { if (OT.some(o => o.vis && Math.abs(o.x - S.p.x) < 1500)) todos(["e", RED.gen, ...m]); } else todos(["e", RED.gen, ...m]); },
    monta(n, tit) { if (!RED.soy()) return; todos(["mt", RED.gen + 1, n, tit || 0]); montar(RED.gen + 1, n, tit); },
    pos() { const p = S.p; if (!dentro || !listo || oculto) return; rapido(["p", RED.gen, R(p.x), R(p.y), R(p.vx), R(p.vy), p.f, (p.g ? 1 : 0) | (p.tira ? 2 : 0) | (p.push > 0 ? 4 : 0) | (p.rope ? 8 : 0) | (S.muerto ? 16 : 0) | (p.agua ? 32 : 0), r2(p.flare)]); },
    paso(dt) {
      const n = performance.now();
      if (!listo && n - tEst > 1500) { listo = 1; tardo = 0; tL = 0; }
      for (const o of OT) {
        if (o.vis && n - o.ul > 3500) { o.vis = false; luces(); } if (!o.vis) continue; o.edad += dt; const e = Math.min(o.edad, .25), ex = o.tx + (o.down ? 0 : o.vx * e), ey = o.ty + (o.g || o.down ? 0 : o.vy * e);
        if (Math.hypot(ex - o.x, ey - o.y) > 260) { o.x = ex; o.y = ey; } else { o.x += (ex - o.x) * Math.min(1, dt * 14); o.y += (ey - o.y) * Math.min(1, dt * 16); } if (o.g) o.ph += Math.abs(o.vx) * dt * .062; o.flare = Math.max(0, o.flare - dt);
        if (o.rope) { const q = RAMAS.reduce((a, b) => Math.abs(b[0] - o.x) < Math.abs(a[0] - o.x) ? b : a), l = S["r" + q[0]]; if (l && S.p.rope !== l) { l.a = cl(Math.atan2(o.x - q[0], o.y - 58 - q[1]), -1.25, 1.25); l.w = 0; } }
        if (o.tira && !S.puente.ok && Math.abs(o.x - 640) < 80) S.puente.a = Math.max(.03, S.puente.a - dt / 2.4);
      }
      if ((ult[0] = (ult[0] || 0) + dt) > .048) { ult[0] = 0; RED.pos(); }
      // cajas que estoy moviendo
      S.cajas.forEach((c, i) => { const mio = S.t - (c.mt ?? -9) < .12; if (mio && (tC += dt) > .06) { tC = 0; rapido(["c", RED.gen, i, R(c.x), R(c.y)]); } if (c.era && !mio) todos(["c", RED.gen, i, R(c.x), R(c.y)]); c.era = mio; });
      if (RED.soy()) {
        if ((tW += dt) > .1) { tW = 0; rapido(["w", RED.gen, foto()]); } if ((ult[1] = (ult[1] || 0) + dt) > 1) { ult[1] = 0; rapido(["cs", RED.gen, cajas()]); }
        const v = !!S.muerto && !OT.some(vivo); tv = v && !S.pasa && !S.fina ? tv + dt : 0; if (tv > 1.8) { tv = 0; RED.monta(cp); return; }
      }
      // al que se queda muy atrás lo traemos con los demás
      const c = CPS[cp], l = OT.filter(o => vivo(o) && o.g && !o.agua); junto = Math.max(0, junto - 1);
      if (!S.muerto && !S.pasa && l.length && (S.p.x < c - 1900 || junto && l.some(o => Math.abs(o.x - S.p.x) > 700))) { junto = 0; const q = l.reduce((a, b) => Math.abs(b.x - c) < Math.abs(a.x - c) ? b : a); revive(q.x, q.y); di("Te trajimos con tu grupo", 2); }
    },
    visible(v) { oculto = v ? 0 : 1; tL = 0; if (!dentro) return; todos(["zz", oculto]); if (v) { listo = 0; tardo = 1; tEst = performance.now(); todos(["hola"]); } },
    luces: () => gente.filter(g => g[3] >= 0).map(g => { const o = otro(g[0]), off = g[0] === yoU ? S?.muerto : !o?.vis || o.down; return `<i style="--c:${CH[g[3]].c}" class="${off ? "off" : ""}"></i>`; }).join(""),
    ocupado: i => { const g = gente.find(g => g[0] !== yoU && g[3] === i); return g ? "Lo lleva " + esc(g[2]) : ""; },
    escoge(i) { if (RED.ocupado(i)) return false; if (cod) manda({k: "h", h: i}); return true; },
    // Entra al juego de la sala. Si ya había gente jugando, pide cómo va todo.
    dentro(i) { dentro = 1; listo = 0; tEst = performance.now(); enM = 0; tL = 0; manda({k: "j", j: 1}); arranca(i); tiempo = 0; caidas = 0; todos(["hola"]); luces(); },
    acaba() { dentro = 0; manda({k: "j", j: 0}); }, sale() { if (dentro) todos(["zz", 1]); dentro = 0; ini = 0; manda({k: "j", j: 0}); },
    modo() { msg = ""; if (modo !== "red") { if (cod) cierra(); } else if (!ws && !sinSesion) sesion(); }, pinta, visto: () => ({foto: foto(), listo, dentro})
  };

  // ---------- la sala ----------
  const cierra = () => { const w = ws; ws = null; cod = ""; gente = []; for (const u of [...pares.keys()]) quita(u); OT.length = 0; history.replaceState(null, "", location.pathname); try { w?.close(); } catch (e) {} };
  async function sesion() { const p = await fetch("/api/yo").then(r => r.json()).catch(() => null); if (p) { sinSesion = !p.id; pinta(); } return p?.id; }
  const nuevo = () => [...crypto.getRandomValues(new Uint8Array(6))].map(x => "abcdefghjkmnpqrstuvwxyz23456789"[x % 31]).join("");
  function conecta(c, crea) {
    if (location.hostname !== CASA) { msg = "Las salas solo funcionan en miescuadra.com."; return pinta(); }
    cod = c; msg = ""; const w = ws = new WebSocket(`wss://${CASA}/api/luces?s=${c}${crea ? "&n=1" : ""}`); let abrio = 0; const late = setInterval(() => { if (w.readyState === 1) w.send("ping"); }, 40000);
    w.onopen = () => { abrio = 1; }; w.onmessage = e => { if (e.data === "pong" || w !== ws) return; let d; try { d = JSON.parse(e.data); } catch (x) { return; } if (Object.hasOwn(LLEGA, d.k)) LLEGA[d.k](d); };
    w.onclose = async e => { clearInterval(late); if (w !== ws) return; if (e.code === 4001 || e.code === 4004) { cierra(); msg = e.code === 4001 ? "Abriste la sala en otra ventana." : ERR[e.reason] || "No se pudo entrar."; if (dentro) { dentro = 0; jugando = false; cuerpo.remove("jugando"); $("#inicio").hidden = false; } menu(); return; } if (!abrio && !await sesion()) { ws = null; if (sinSesion) return pinta(); } setTimeout(() => { if (cod === c && (w === ws || !ws)) conecta(c, 1); }, espera); espera = Math.min(20000, espera * 1.6); }; pinta();
  }
  const LLEGA = {
    hola(d) { const v = yoU; yoU = d.u; espera = 1500; if (v && v !== yoU) for (const u of [...pares.keys()]) quita(u); history.replaceState(null, "", "?s=" + cod); try { sessionStorage.setItem("luces-mia", cod); } catch (e) {} manda({k: "h", h: yo}); if (dentro) manda({k: "j", j: 1}); },
    sala(d) {
      gente = d.g; tL = 0; for (const u of [...pares.keys()]) if (!gente.some(g => g[0] === u)) quita(u);
      for (let i = OT.length - 1; i >= 0; i--) if (!gente.some(g => g[0] === OT[i].u && g[3] >= 0)) OT.splice(i, 1);
      for (const g of gente) { if (g[0] === yoU) { if (g[3] >= 0 && g[3] !== yo) { yo = g[3]; } continue; } if (!pares.has(g[0])) par(g[0]); if (g[3] < 0) continue; let o = otro(g[0]); if (!o) OT.push(o = {u: g[0], x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, f: 1, g: true, ph: 0, flare: 0, edad: 9, ul: -1e9, vis: false, gen: -1}); o.c = g[3]; o.n = g[2]; }
      if (!dentro && !ini) { elige(); pinta(); } luces();
    },
    va(d) { if (dentro || !Number.isInteger(d.cp) || CPS[d.cp] === undefined) return; RED.gen = d.gen; rec = new Set(d.rec || []); C.ro = [...rec]; $("#inicio").hidden = $("#final").hidden = true; A.abre(); if (d.cp) RED.dentro(d.cp); else { monta(0); entrada(); } },
    de(d) { senal(d.u, d.d); }, err(d) { msg = ERR[d.t] || "No se pudo."; pinta(); }
  };
  const enlace = () => `https://${CASA}/luces/?s=${cod}`;
  function pinta() {
    const e = $("#ami"); if (!e || modo === "solo") return;
    if (sinSesion) { e.innerHTML = `<p>Para jugar con amigos entra con tu cuenta de Steam. Es para que sepan quién es quién.</p><div class="fila"><button class="ir" data-z="steam" type="button">Entrar con Steam</button><button class="gris" data-z="ens" type="button">Ensayar con cuatro automáticos</button></div>`; return; }
    if (!cod) { const v = e.querySelector("input")?.value || ""; e.innerHTML = `<p>Crea una sala y manda el enlace. Caben cinco.</p><div class="fila"><button class="ir" data-z="crea" type="button">Crear sala</button><input maxlength="60" placeholder="Código de la sala" aria-label="Código de la sala" autocapitalize="none" autocomplete="off" value="${esc(v)}"><button class="gris" data-z="entra" type="button">Entrar</button></div><p role="status">${esc(msg)}</p><div class="fila"><button class="gris" data-z="ens" type="button">Ensayar con cuatro automáticos</button></div>`; return; }
    const h = gente[0]?.[0] === yoU, jug = gente.filter(g => g[4] && g[0] !== yoU).length, m = C.mx || 0, W = ["El bosque", "La ciudad hundida", "El gigante"], po = C.po > 0 && C.po < CPS.length;
    e.innerHTML = `<ul>${gente.map((g, i) => `<li style="--c:${CH[g[3]]?.c || "#888"}"><b>${esc(g[2])}</b>${g[0] === yoU ? " (tú)" : ""}${g[4] ? ", jugando" : i ? "" : ", empieza la partida"}</li>`).join("") || "<li>Conectando…</li>"}</ul>
<div class="fila">${!gente.length ? "" : jug ? '<button class="ir" data-z="une" type="button">Entrar a la partida</button>' : h ? `<button class="ir" data-va="${po ? C.po : 0}" type="button">${po ? "Continuar" : "Empezar"}${gente.length > 1 ? ` con ${gente.length}` : ""}</button>${po ? '<button class="gris" data-va="0" type="button">Desde el principio</button>' : ""}${m ? W.map((n, i) => i && i <= m ? `<button class="gris" data-va="${[0, I2, I3][i]}" type="button">${n}</button>` : "").join("") : ""}` : `<p>Esperando a que ${esc(gente[0][2])} empiece.</p>`}</div>
<div class="fila"><button class="gris" data-z="copia" type="button">${copiado ? "Enlace copiado" : "Invitar"}</button><span>Código <b>${cod}</b></span><button class="gris" data-z="sale" type="button">Salir de la sala</button></div><p role="status">${esc(msg)}</p>`;
  }
  $("#ami").addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return; const z = b.dataset.z;
    if (b.dataset.va) { const n = +b.dataset.va; manda({k: "va", cp: n, rec: n ? C.ro || [] : []}); return; }
    if (z === "steam") { try { sessionStorage.setItem("luces-volver", location.pathname + location.search); } catch (x) {} location.href = "/api/entrar"; }
    if (z === "crea") conecta(nuevo(), 1); if (z === "entra") { const c = (/(?:[?&]s=|^)([a-z0-9]{6})\s*$/i.exec($("#ami input").value.trim()) || [])[1]; if (c) conecta(c.toLowerCase()); else { msg = "El código tiene seis letras o números."; pinta(); } }
    if (z === "sale") { cierra(); elige(); menu(); }
    if (z === "ens") { if (cod) cierra(); modo = "amigos"; empieza(); }
    if (z === "une") { tardo = 1; RED.gen = -1; A.abre(); $("#inicio").hidden = $("#final").hidden = true; RED.dentro(0); }
    if (z === "copia") { const u = enlace(); if (toca() && navigator.share) { navigator.share({title: "Cinco Luces", text: "Entra a mi sala de Cinco Luces", url: u}).catch(() => {}); return; } try { await navigator.clipboard.writeText(u); copiado = 1; setTimeout(() => { copiado = 0; pinta(); }, 2500); } catch (x) { msg = u; } pinta(); }
  });
  $("#ami").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.tagName === "INPUT") $("#ami [data-z=entra]").click(); });
  // Con el enlace de un amigo se entra directo a su sala.
  const s0 = /[?&]s=([a-z0-9]{6})(?:&|$)/i.exec(location.search)?.[1]?.toLowerCase();
  if (s0) { modo = "red"; sesion().then(id => { if (id) conecta(s0, sessionStorage.getItem("luces-mia") === s0 ? 1 : 0); }); }
  addEventListener("pagehide", () => { if (dentro) todos(["zz", 1]); });
})();
