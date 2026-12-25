// La Mazmorra en grupo: la sala (servidor/mazmorra.js), la conexión directa entre los jugadores y la pantalla para juntarse.
(() => {
  "use strict";
  const $ = i => document.getElementById(i), CASA = "miescuadra.com", esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), ICE = [{urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"]}];
  const ERR = {lleno: "Esa sala está llena.", "no-sala": "Esa sala ya no existe.", heroe: "Ese héroe ya lo tiene otro. Escoge uno libre.", muchos: "Hay demasiadas salas abiertas. Prueba en un rato."};
  let ws = null, yo = "", clan = null, S = null, libres = [], pares = new Map(), N = null, msg = "", ver = 0, espera = 2000, sinSesion = false, jugando = 0, antes = null; const enJ = new Set();   // enJ: quiénes están dentro de la partida
  const recibe = (u, t) => { try { const m = JSON.parse(t); if (m[0] === "hola") { const g = S?.gente.find(x => x[0] === u); if (!jugando || !g) return; enJ.add(u); pon(g); if (N.host) a(u, ["quien", [...enJ, yo]]); } if (m[0] === "quien") { for (const x of m[1]) if (x !== yo) { enJ.add(x); const g = S?.gente.find(y => y[0] === x); if (g) pon(g); } return; } if (m[0] === "pi") { msg = ""; } window.mz.llega(u, m); } catch (x) { console.error(x); } };
  const manda = o => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); }, soy = () => S?.gente.find(g => g[0] === yo), otros = () => (S?.gente || []).filter(g => g[0] !== yo), nombre = g => esc(g[2]);

  // ---------- conexión directa. Si no se logra en 9 segundos, pasa por el servidor ----------
  function par(u) {
    const p = {u, pc: null, r: null, q: null, ok: 0, cola: [], hie: [], rel: 0, ult: 0}; pares.set(u, p); if (!window.RTCPeerConnection) { p.rel = 1; return p; }
    const pc = p.pc = new RTCPeerConnection({iceServers: ICE}); pc.onicecandidate = e => { if (e.candidate) manda({k: "a", u, d: {c: e.candidate.toJSON()}}); };
    const canal = c => { c.onmessage = e => recibe(u, e.data); if (c.label === "r") { p.r = c; const va = () => { p.ok = 1; p.rel = 0; p.cola.splice(0).forEach(m => c.send(m)); }; c.readyState === "open" ? va() : c.onopen = va; c.onclose = () => { if (pares.get(u) === p) { p.ok = 0; p.rel = 1; } }; } else p.q = c; };
    if (yo < u) { canal(pc.createDataChannel("r")); canal(pc.createDataChannel("q", {ordered: false, maxRetransmits: 0})); pc.createOffer().then(o => pc.setLocalDescription(o)).then(() => manda({k: "a", u, d: {o: pc.localDescription}})).catch(console.error); } else pc.ondatachannel = e => canal(e.channel);
    pc.onconnectionstatechange = () => { if (pc.connectionState === "failed") { p.ok = 0; p.rel = 1; suelta(p); } }; setTimeout(() => { if (!p.ok) { p.rel = 1; suelta(p); } }, 9000); return p;
  }
  // Por el servidor sale todo junto, siete veces por segundo. De lo que se repite solo va lo último.
  const suelta = p => { (p.sal ||= []).push(...p.cola.splice(0)); };
  setInterval(() => { const l = []; for (const p of pares.values()) { if (!p.rel) continue; const m = [...(p.sal || []), ...Object.values(p.rap || {})]; p.sal = []; p.rap = {}; if (m.length) l.push([p.u, m]); } if (l.length) manda({k: "ab", l}); }, 140);
  async function senal(u, d) {
    let p = pares.get(u); if (d.gg) { if (p) for (const t of d.gg) recibe(u, t); return; } if (!S?.gente.some(g => g[0] === u)) return; p ||= par(u); const pc = p.pc; if (!pc) return;
    try { if (d.o) { await pc.setRemoteDescription(d.o); await pc.setLocalDescription(await pc.createAnswer()); manda({k: "a", u, d: {a: pc.localDescription}}); } if (d.a) await pc.setRemoteDescription(d.a); if (d.o || d.a) for (const c of p.hie.splice(0)) await pc.addIceCandidate(c); if (d.c) pc.remoteDescription ? await pc.addIceCandidate(d.c) : p.hie.push(d.c); } catch (e) { console.warn(e); }
  }
  const quita = u => { const p = pares.get(u); pares.delete(u); try { p?.pc?.close(); } catch (e) {} };
  function a(u, m) { const p = pares.get(u); if (!p) return; const t = JSON.stringify(m); if (p.ok && p.r?.readyState === "open") p.r.send(t); else if (p.rel) (p.sal ||= []).push(t); else p.cola.push(t); }
  const red = {
    a, todos(m) { for (const u of N.h.keys()) a(u, m); },
    // Lo que se repite muchas veces por segundo: si uno se pierde no importa.
    rapido(m) { const t = JSON.stringify(m); for (const u of N.h.keys()) { const p = pares.get(u); if (!p) continue; if (p.ok && p.q?.readyState === "open") { if (p.q.bufferedAmount < 60000) p.q.send(t); } else if (p.rel) (p.rap ||= {})[m[0]] = t; } },
    lugar: () => Math.max(0, S ? S.gente.findIndex(g => g[0] === yo) : 0), arma() { for (const g of otros()) if (enJ.has(g[0])) pon(g); }, escoge(i) { if (soy()?.[3] !== i) manda({k: "h", h: i}); }, pinta: () => { if (window.mz.est === "menu") { jugando = 0; enJ.clear(); } if (S) LLEGA.sala(S); else pinta(); },
    empieza() { if (!S || S.gente.length < 2 && !S.est) { jugando = 1; manda({k: "va"}); return window.mz.empieza(window.mz.clase); } if (S.est) { jugando = 1; enJ.clear(); mira(); for (const g of otros()) a(g[0], ["hola"]); msg = "Entrando a la partida…"; setTimeout(() => { if (window.mz.est === "menu") { jugando = 0; msg = "No contestó nadie. Prueba otra vez."; pinta(); } }, 14000); return pinta(); } if (N.host) manda({k: "va"}); },
    acaba(g) { manda({k: "fin", g: g ? 1 : 0}); }, sale() { jugando = 0; enJ.clear(); manda({k: "otra"}); }
  };
  // Los héroes de los demás entran al juego cuando ya escogieron.
  function pon(g) { const h = N.h.get(g[0]); if (g[3] < 0) return; if (h && h.i === g[3]) { h.nom = g[2]; return; } if (h) window.mz.quitaOtro(g[0]); if (!pares.has(g[0])) par(g[0]); N.h.set(g[0], window.mz.otro(g[0], g[2], g[3])); }
  // Quién lleva la partida y quién está, según la sala.
  function mira() {
    if (!N || !S) return; const l = S.gente; N.yo = yo; N.lider = (jugando && window.mz.est !== "menu" ? l.find(g => g[0] === yo || enJ.has(g[0])) : l[0])?.[0] || yo; const antesH = N.host; N.host = N.lider === yo; const est = window.mz.est;
    for (const u of [...pares.keys()]) if (!l.some(g => g[0] === u)) quita(u); for (const u of [...N.h.keys()]) if (!l.some(g => g[0] === u)) window.mz.quitaOtro(u); for (const g of otros()) if (!pares.has(g[0])) par(g[0]);
    // En plena partida solo cuentan los que están jugando.
    if (est !== "menu" && jugando) for (const g of otros()) if (enJ.has(g[0])) pon(g); if (N.host && !antesH && est !== "menu" && antes) window.mz.avisa("Ahora la partida la llevas tú", "#ffd24a"); antes = 1;
  }
  const LLEGA = {
    hola(d) { yo = d.u; clan = d.clan; libres = d.salas || []; espera = 2000; N ||= window.mz.red(red); N.yo = yo; pinta(); },
    sala(d) { const c = !S || S.r !== d.r; if (c) { for (const u of [...pares.keys()]) quita(u); msg = ""; } S = d; if (soy()?.[3] < 0 && window.mz.listo) { const oc = new Set(S.gente.map(g => g[3])), k = oc.has(window.mz.clase) ? [0, 1, 2, 3, 4].find(i => !oc.has(i)) : window.mz.clase; if (k !== undefined) { manda({k: "h", h: k}); if (window.mz.est === "menu") window.mz.escoge(k, 1); } } mira(); pinta(); },
    // Empieza: cada uno arma a los demás y el que lleva la partida reparte el piso.
    va() { jugando = 1; const h = soy()?.[3]; if (h >= 0) window.mz.escoge(h, 1); antes = null; enJ.clear(); for (const g of otros()) enJ.add(g[0]); mira(); for (const g of otros()) pon(g); if (N.host) { msg = ""; const t0 = Date.now(), va = () => { if (window.mz.est !== "menu") return; if (Date.now() - t0 < 9500 && otros().some(g => { const p = pares.get(g[0]); return p && !p.ok && !p.rel; })) return setTimeout(va, 200); window.mz.empieza(window.mz.clase); }; va(); } else { msg = "Conectando con el grupo…"; pinta(); } },
    de(d) { senal(d.u, d.d); }, salas(d) { libres = d.l || []; pinta(); }, err(d) { msg = ERR[d.t] || "No se pudo."; if (d.t === "heroe" && soy()?.[3] >= 0) window.mz.escoge(soy()[3], 1); pinta(); }
  };
  function conecta() {
    if (location.hostname !== CASA) return pinta(); const w = ws = new WebSocket(`wss://${CASA}/api/mazmorra`); let abrio = 0; const late = setInterval(() => { if (w.readyState === 1) w.send("ping"); }, 40000);
    w.onopen = () => { abrio = 1; }; w.onmessage = e => { if (e.data === "pong" || w !== ws) return; let d; try { d = JSON.parse(e.data); } catch (x) { return; } LLEGA[d.k]?.(d); };
    w.onclose = async e => { clearInterval(late); if (w !== ws) return; if (e.code === 4001) { S = null; msg = "Abriste la mazmorra en otra ventana. Aquí solo puedes jugar por tu cuenta."; return pinta(); } if (!abrio) { const p = await fetch("/api/yo").then(r => r.json()).catch(() => null); if (!p?.id) { sinSesion = true; return pinta(); } } setTimeout(conecta, espera); espera = Math.min(30000, espera * 1.7); };
  }
  function pinta() {
    if (!window.mz) return; const b = $("va"), l = S?.gente || [], CL = window.mz.CLASES, m = soy(), oc = new Map(l.filter(g => g[0] !== yo && g[3] >= 0).map(g => [g[3], g[2]]));
    document.querySelectorAll(".tres [data-c]").forEach(x => { const q = oc.get(+x.dataset.c); x.disabled = !!q; x.title = q ? `Lo lleva ${q}` : ""; });
    if (!S) { $("sala").innerHTML = sinSesion ? `<div class="cab"><span>Para jugar en grupo entra con Steam en La Escuadra. Aquí puedes jugar por tu cuenta.</span><div><a href="/">Entrar con Steam</a></div></div>` : msg ? `<p>${esc(msg)}</p>` : ""; return; }
    const tit = S.clan ? `Grupo de ${esc(S.clan)}` : l.length > 1 || S.abierta ? `Sala de ${nombre(l[0])}` : "Tu sala", host = l[0]?.[0] === yo;
    $("sala").innerHTML = `<div class="cab"><b>${tit}</b><div>${ver ? '<button data-z="cer">Cerrar la lista</button>' : `<button data-z="ver">Jugar con otros</button>`}${clan && !S.clan ? `<button data-z="clan">Volver con mi clan</button>` : ""}${host ? `<button data-z="pub">${S.abierta ? "Sala abierta a todos" : "Abrir a cualquiera"}</button>` : ""}</div></div>
${ver ? `<div class="lis"><div><span>Sala nueva, solo tuya</span><button data-z="otra">Crear</button></div>${libres.filter(x => x[0] !== S.r).map(x => `<div><span>Sala de <b>${esc(x[1])}</b>${x[4] ? ` [${esc(x[4])}]` : ""}, ${x[2]} de 5${x[3] ? ", jugando" : ""}</span><button data-ir="${esc(x[0])}">Entrar</button></div>`).join("") || "<div><span>No hay salas abiertas ahora. Abre la tuya para que entren otros.</span></div>"}</div>` : `<div class="pue">${[0, 1, 2, 3, 4].map(i => { const g = l[i]; return g ? `<div style="border-top-color:#${g[3] >= 0 ? CL[g[3]].c.toString(16).padStart(6, "0") : "7d5c8a"}"><b>${nombre(g)}</b><small>${g[3] >= 0 ? CL[g[3]].n : "Escogiendo"}${i ? "" : ", lleva la partida"}</small></div>` : '<div class="no"><small>Libre</small></div>'; }).join("")}</div>`}<p role="status">${esc(msg)}</p>`;
    if (!window.mz.listo) return; b.disabled = false; if (S.est && !host) b.textContent = "Unirme a la partida"; else if (host) b.textContent = l.length > 1 ? `Empezar con ${l.length} héroes` : "Entrar a la mazmorra"; else { b.textContent = `Esperando a que ${l[0][2]} empiece`; b.disabled = true; } if (jugando && msg) b.disabled = true;
  }
  $("sala").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; msg = ""; const z = b.dataset.z; if (b.dataset.ir) { ver = 0; manda({k: "ir", r: b.dataset.ir}); } if (z === "ver") { ver = 1; manda({k: "salas"}); } if (z === "cer") ver = 0; if (z === "otra") { ver = 0; manda({k: "otra"}); } if (z === "clan") manda({k: "clan"}); if (z === "pub") manda({k: "pub", a: S.abierta ? 0 : 1}); pinta(); });
  $("gra").onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); };
  if (!document.fullscreenEnabled) $("gra").hidden = true;
  window.sala = {pinta: () => { if (S) LLEGA.sala(S); else pinta(); }, get S() { return S; }, get pares() { return [...pares.values()].map(p => [p.u, p.ok, p.rel]); }, manda, sinDirecto() { window.RTCPeerConnection = undefined; }}; conecta();
})();
