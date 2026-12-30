// Chat por canales: se entra solo al lobby, donde no se habla, y debajo cada quien crea su canal. También los permisos del equipo.
// El servidor (servidor/sala.js) reparte los mensajes. La voz va de navegador a navegador, solo entre los que están en el canal.
(() => {
  "use strict";
  document.head.insertAdjacentHTML("beforeend", `<style>
body #col #sala.esq:not(.min){width:min(350px,100vw)!important}#sala.esq:not(.min) .wa{height:min(72vh,600px)}
@media(min-width:1240px){body:has(#sala.esq:not(.min)){grid-template-columns:minmax(0,1fr) 352px}}
#arbol{overflow-y:auto;padding:10px 12px;flex:0 1 auto;font-size:15px}#sala.lob #arbol{flex:1}#sala.lob #log,#sala.lob #emo,#sala.lob .send,#sala.min #arbol,#sala .wa header [data-von],#vox{display:none!important}
#arbol h3{font:700 16px/1.2 Grenze,serif;margin:12px 0 6px;color:var(--dim)}#arbol p{margin:0 0 8px}#arbol ul{list-style:none;margin:0;padding:0}
#arbol .ca{background:#5d3a69;border-radius:10px;padding:7px 10px;margin-bottom:6px}#arbol .ca.yo{box-shadow:inset 0 0 0 2px var(--gold)}
#arbol .li{display:flex;align-items:center;gap:8px}#arbol .li b{flex:1;min-width:0;overflow-wrap:anywhere}#arbol .li span{color:var(--dim);font-size:14px}
#arbol button{min-height:32px;padding:3px 10px;font-size:14px}#arbol .ge{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:5px}#arbol .ge li{display:flex;align-items:center;gap:6px}
#arbol .ge button{min-height:26px;padding:0 7px;font-size:13px}#arbol form{display:flex;gap:6px;flex-wrap:wrap;background:none;padding:0;margin:8px 0}#arbol input{flex:1 1 130px;min-width:0;width:auto;margin:0;min-height:36px;padding:6px 10px}#arbol select{flex:1 1 130px;width:auto;margin:0;min-height:36px;padding:6px}
#arbol .bar{margin:8px 0 4px}#arbol summary{display:block;padding:6px 0;color:var(--gold);font-weight:700}.ins{background:var(--gold);color:var(--ink);border-radius:5px;padding:0 6px;font-size:12px;font-weight:700}
.adm li{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}.adm li b{flex:1;min-width:0;overflow-wrap:anywhere}.adm{list-style:none;padding:0;margin:0 0 14px}
.admf{display:flex;flex-wrap:wrap;gap:10px;align-items:end}.admf label{margin:0;flex:1 1 170px}
</style>`);
  const CASA = "miescuadra.com", ROL = {dueno: "Dueño", admin: "Administrador", mod: "Moderador"}, CUPO = {user: 12, torneo: 30, clan: 40};
  const AVISO = {rapido: "Vas muy rápido. Espera un momento.", "no-canal": "Ese canal ya no existe.", lleno: "Ese canal está lleno.", callado: "Un moderador te silenció. Por ahora no puedes escribir ni crear canales.", permiso: "No tienes permiso para eso.", "ya-tienes": "Ya tienes un canal. Bórralo para crear otro.", muchos: "Ya hay demasiados. Borra alguno primero.", cerrado: "Cerraron el canal.", sacado: "Te sacaron del canal."};
  let ws = null, listo = false, entro = 0, espera = 3000, rol = "", callado = 0, canal = "lobby", clave = "", canales = [], gente = [], cuantos = {}, total = 0, equipo = null, voz = null, vozNo = 0, abreCrear = false, clips = readJson("dota-clips", []);
  const nivel = () => ({dueno: 3, admin: 2, mod: 1})[rol] || 0, miId = () => yo?.id || 0;
  // Lo que se pide casi a la vez sale en un solo mensaje: al entrar son unas veinte cosas.
  let cola = [], sale = 0;
  const vacia = () => { clearTimeout(sale); sale = 0; const l = cola; cola = []; if (l.length && ws?.readyState === 1) ws.send(JSON.stringify(l.length > 1 ? l : l[0])); };
  const manda = o => { if (ws?.readyState !== 1) return say("Se está conectando. Prueba en unos segundos."); cola.push(o); if (cola.length > 29 || JSON.stringify(o).length > 4000) vacia(); else sale ||= setTimeout(vacia, listo && performance.now() - entro > 8000 ? 15 : 120); };
  const este = () => canales.find(c => c[0] === canal);

  // Conexión. Hace de «sala» para el resto de la página, que ya sabía hablar con una.
  function conecta() {
    if (location.hostname !== CASA || !window.perfil?.mio?.() || ws && ws.readyState < 2) return;
    const w = ws = new WebSocket(`wss://${CASA}/api/sala?dif=1`);
    const late = setInterval(() => { if (w.readyState === 1) w.send("ping"); }, 40000);
    w.onmessage = e => { if (w !== ws || e.data === "pong") return; let d; try { d = JSON.parse(e.data); } catch (x) { return; } LLEGA[d.k]?.(d); };
    w.onclose = e => {
      clearInterval(late); if (w !== ws) return; cola = [];
      const antes = canal; ws = null; listo = false; sala = null; people = {}; sendShared = () => {}; saleVoz(); canal = "lobby"; pinta();
      if (e.code === 4001 || !window.perfil?.mio?.()) return;
      vuelve = antes; setTimeout(conecta, espera); espera = Math.min(60000, espera * 1.7);
    };
  }
  let vuelve = "lobby", lista = null;
  // Con la página abierta en varios sitios, cada una se ve a sí misma y no a la otra.
  function propia(d) {
    const g = d.gente || [], i = g.findIndex(x => x[1] === miId()); if (i < 0 || g.some(x => x[0] === salaUser)) return;
    const p = presence(); d.gente = [[salaUser, miId(), g[i][2], canal, (voice ? 1 : 0) | (muted ? 2 : 0) | (playing ? 4 : 0), p?.tv || null], ...g.filter(x => x[1] !== miId())];
  }
  const LLEGA = {
    hola(d) {
      listo = true; entro = performance.now(); espera = 3000; salaUser = d.u; lista = null; rol = d.rol || ""; callado = d.callado || 0; chat = [];
      sala = {addStream: async () => {}, removeStream() {}, leave() { const w = ws; ws = null; w?.close(); }};
      act = {send: async m => manda({k: "msg", m})}; hist = {send: async () => {}};
      est = {send: async o => manda({k: "est", o})}; sendShared = o => { est.send(o); };
      mine = {set: async p => { if (ws?.readyState === 1) manda({k: "yo", voice: !!voice, muted, playing, tv: p?.tv || null}); }, getAll: () => Object.fromEntries(gente.map(g => [g[0], {id: g[1], name: g[2], voice: !!(g[4] & 1), muted: !!(g[4] & 2), playing: !!(g[4] & 4), tv: g[5]}]))};
      const mios = Object.fromEntries(Object.entries(shared).filter(([k, e]) => /^[gmrc]:/.test(k) && (k[0] === "g" || +k.slice(2) === miId()) && !(d.est?.[k]?.at >= e.at)).slice(0, 40));
      if (d.est && take(d.est)) sharedChanged();
      if (Object.keys(mios).length) est.send(mios);
      mine.set(presence()); drawSala(); vistas();
      if (vuelve !== "lobby") { manda({k: "ir", c: vuelve}); vuelve = "lobby"; }
    },
    // La lista llega entera una vez (sala) y después solo lo que cambia (sd).
    sd(d) {
      if (!lista) return; const l = lista, pon = (v, q, m, alante) => { const f = new Map((m || []).map(e => [e[0], e])), s = new Set(q || []), r = v.filter(e => !s.has(e[0])).map(e => { const y = f.get(e[0]); f.delete(e[0]); return y || e; }); return alante ? [...f.values(), ...r] : [...r, ...f.values()]; };
      const n = {...l.n, ...d.n}; for (const k in n) if (!n[k]) delete n[k];
      let ca = pon(l.canales, d.cx, d.ca, true); if ("cl" in d) ca = [...d.cl ? [d.cl] : [], ...ca.filter(c => c[2] !== "clan")];
      window.lobby.LLEGA.sala({k: "sala", total: d.t ?? l.total, n, gente: pon(l.gente, d.x, d.g), canales: ca, busca: d.b || l.busca});
    },
    sala(d) { lista = {...d}; propia(d); canales = d.canales || []; gente = (d.gente || []).filter(g => typeof g[2] === "string").map(g => [g[0], g[1], censor(g[2]), g[3], g[4], g[5]]); cuantos = d.n || {}; total = d.total || 0; sync(); },
    canal(d) { saleVoz(); canal = d.c; clave = d.clave || ""; chat = []; recibe(d.hist || []); drawSala(); entraVoz(); say(AVISO[d.aviso] || ""); sync(); if (canal !== "lobby" && d.aviso !== "clan" && matchMedia("(hover:hover)").matches) $("txt")?.focus(); $("log").scrollTop = $("log").scrollHeight; },
    clave(d) { if (d.c !== canal) return; const hablaba = voice; clave = d.clave; saleVoz(true); entraVoz(); if (hablaba && voz) voz.addStream?.(hablaba); },
    msg(d) { const n = chat.length; recibe([d.m]); if (chat.length > n && document.hidden) document.title = `(${++unread}) La Escuadra`; },
    est(d) { if (take(d.o)) sharedChanged(); },
    tor(d) { torneo(d.o); if (data) draw(); },
    admin(d) { equipo = d; if (view === "admin" && data) draw(); },
    rol(d) { rol = d.rol || ""; vistas(); pinta(); say(rol ? `Ahora eres ${ROL[rol].toLowerCase()}.` : "Ya no eres parte del equipo."); },
    callado(d) { callado = d.hasta || 0; if (callado) voiceOff(); drawSala(); say(callado ? AVISO.callado : "Ya puedes escribir otra vez."); },
    err(d) { say(AVISO[d.t] || "No se pudo."); }
  };
  function recibe(l) {
    const ya = new Set(chat.map(m => m.id)), f = l.map(cleanMsg).filter(m => m && !ya.has(m.id)); if (!f.length) return drawLog();
    chat = [...chat, ...f].sort((a, b) => a.at - b.at).slice(-200); guardaClips(f); drawLog();
  }
  const guardaClips = l => { const c = l.filter(m => isClip(m.t) && !clips.some(x => x.id === m.id)); if (c.length) { clips = [...clips, ...c].slice(-20); keep("dota-clips", clips); } };
  addMsgs = l => { recibe(Array.isArray(l) ? l : []); return 0; };
  const jugadas0 = plays;
  plays = function () { const c = chat; chat = clips; try { return jugadas0(); } finally { chat = c; } };
  // La conexión ya dice quién es cada uno.
  quien = p => p?.name || "";

  // Voz del canal
  async function entraVoz() {
    if (canal === "lobby" || !clave) return;
    const no = ++vozNo, c = canal, k = clave;
    try {
      const lib = await import(LIB); if (no !== vozNo) return;
      const r = lib.joinRoom({appId: "miescuadra-voz", password: k}, "voz-" + c), son = {};
      voz = {
        addStream(s) { r.addStream(s).catch?.(() => {}); }, removeStream(s) { try { r.removeStream(s); } catch (e) {} },
        sale() { Object.values(son).forEach(a => a.remove()); r.leave(); }
      };
      r.onUserJoin(({userId}) => { if (voice) r.addStream(voice, {target: userId}).catch(() => {}); });
      r.onUserLeave(({userId}) => { son[userId]?.remove(); delete son[userId]; });
      r.onPeerStream((s, {userId}) => { son[userId]?.remove(); const a = son[userId] = document.createElement("audio"); a.autoplay = true; a.srcObject = s; document.body.append(a); a.play().catch(() => say("Toca la página para oír el canal.")); });
      if (voice) voz.addStream(voice);
    } catch (e) { if (no === vozNo) say("La voz no conectó. Sal del canal y vuelve a entrar."); }
  }
  function saleVoz(sigue) { vozNo++; voz?.sale(); voz = null; if (!sigue && voice) { voice.getTracks().forEach(t => t.stop()); voice = null; muted = false; } }
  voiceOn = async function () {
    if (voice || canal === "lobby") return canal === "lobby" ? say("En el lobby no se habla. Entra a un canal.") : undefined;
    if (callado) return say(AVISO.callado);
    say("Pidiendo permiso para el micrófono…"); const c = canal; let s;
    try { s = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true}}); }
    catch (e) { return say("El navegador no dio permiso para el micrófono. Actívalo en el candado de la barra de dirección."); }
    if (c !== canal) return s.getTracks().forEach(t => t.stop());
    voice = s; muted = false; say(""); voz?.addStream(s); await mine?.set(presence()); pinta();
  };
  voiceOff = async function () { if (!voice) return; const s = voice; voice = null; muted = false; voz?.removeStream(s); s.getTracks().forEach(t => t.stop()); if (sala) await mine.set(presence()); pinta(); };

  // Dibujo
  const puedoSacar = g => g[0] !== salaUser && g[1] !== miId() && (nivel() || este()?.[3] === miId());
  const persona = (g, dentro) => `<li><button class="qnom" data-uid="${g[1]}" data-un="${esc(g[2])}">${esc(g[2])}</button><span>${g[4] & 1 ? g[4] & 2 ? " 🔇" : " 🎙️" : ""}${g[4] & 4 ? " 🎮" : ""}</span>${dentro && puedoSacar(g) ? `<button data-saca="${esc(g[0])}" aria-label="Sacar a ${esc(g[2])}">Sacar</button>` : ""}</li>`;
  const fila = c => { const l = gente.filter(g => g[3] === c[0]), n = cuantos[c[0]] || 0, tope = CUPO[c[2]], mio = c[0] === canal; return `<li class="ca ${mio ? "yo" : ""}"><div class="li"><b>${esc(censor(c[1]))}</b><span>${n} de ${tope}</span>${mio ? "" : `<button data-ir="${esc(c[0])}" ${n >= tope && !nivel() ? "disabled" : ""}>Entrar</button>`}${nivel() && !/^(t-|c-|soporte$)/.test(c[0]) || c[2] === "user" && c[3] === miId() ? `<button data-cierra="${esc(c[0])}">Borrar</button>` : ""}</div>${l.length ? `<ul class="ge">${l.map(g => persona(g, mio)).join("")}</ul>` : ""}</li>`; };
  function arbol() {
    if (!window.perfil?.mio?.()) return "";
    if (!listo) return "<p>Conectando…</p>";
    const t = canales.filter(c => c[2] === "torneo" && c[0] !== "soporte"), sop = canales.filter(c => c[0] === "soporte"), u = canales.filter(c => c[2] === "user"), cla = canales.filter(c => c[2] === "clan"), tengo = u.some(c => c[3] === miId()), lob = gente.filter(g => g[3] === "lobby"), c = este();
    const crear = callado || tengo && !nivel() ? "" : abreCrear ? `<form id="nuevocanal"><input name="n" maxlength="24" required autocomplete="off" aria-label="Nombre del canal" placeholder="Nombre del canal">${nivel() ? `<select name="tipo" aria-label="Tipo de canal"><option value="user">Canal para jugar</option><option value="torneo">Canal de torneo</option></select>` : ""}<button>Crear</button><button type="button" data-crea="0">Cancelar</button></form>` : '<div class="bar"><button data-crea="1">Crear canal</button></div>';
    const lista = `${cla.length ? `<h3>${window.idioma?.en ? "Your clan" : "Tu clan"}</h3><ul>${cla.map(fila).join("")}</ul>` : ""}${crear}${t.length ? `<h3>Torneos</h3><ul>${t.map(fila).join("")}</ul>` : ""}<h3>Canales</h3>${u.length ? `<ul>${u.map(fila).join("")}</ul>` : "<p>Todavía no hay canales. Crea el primero y júntense a jugar.</p>"}${sop.length ? `<h3>Ayuda</h3><ul>${sop.map(fila).join("")}</ul>` : ""}`;
    if (canal === "lobby" || !c) return `<p><b>Estás en el lobby.</b> Aquí no se habla: entra a un canal o crea el tuyo.</p>${lista}<h3>En el lobby: ${cuantos.lobby || 0}</h3><ul class="ge">${lob.slice(0, 60).map(g => persona(g)).join("")}</ul>${(cuantos.lobby || 0) > 60 ? `<p class="dim">y ${cuantos.lobby - 60} más.</p>` : ""}`;
    return `<div class="li"><b style="font-size:18px">${esc(censor(c[1]))}</b><button data-ir="lobby">Salir al lobby</button></div><ul class="ge">${gente.filter(g => g[3] === canal).map(g => persona(g, true)).join("")}</ul>
<div class="bar">${callado ? "" : voice ? `<button data-callo="1" aria-pressed="${muted}">${muted ? "Activar micrófono" : "Silenciarme"}</button><button data-voff="1">Dejar de hablar</button>` : '<button data-von="1" class="go2">Hablar</button>'}</div><details ${abiertos ? "open" : ""}><summary>Ver los demás canales</summary>${lista}</details>`;
  }
  let abiertos = false, dibujado = "";
  function pinta() {
    const s = $("sala"), a = $("arbol"); if (!s) return;
    s.classList.toggle("lob", canal === "lobby" || !listo);
    if ($("who")) $("who").textContent = !window.perfil?.mio?.() ? "Entra con Steam" : !listo ? "Conectando…" : canal === "lobby" ? `Lobby. ${total} en línea` : `En ${censor(este()?.[1] || "tu canal")}. ${total} en línea`;
    if (!a) return;
    const h = arbol(); if (h === dibujado && a.innerHTML) return;
    // Mientras alguien escribe el nombre de un canal no se le borra lo escrito.
    const i = a.querySelector("[name=n]"), v = i?.value, foco = i && document.activeElement === i;
    a.innerHTML = dibujado = h; const j = a.querySelector("[name=n]"); if (j && v) j.value = v; if (j && foco) j.focus();
  }
  const sala0 = drawSala;
  drawSala = function () {
    sala0(); const h = $("sala").querySelector(".wa header"); if (!h) return;
    if (!window.perfil?.mio?.() && ws) { const w = ws; ws = null; w.close(); listo = false; sala = null; people = {}; gente = []; rol = ""; canal = "lobby"; saleVoz(); setTimeout(vistas); }
    if (window.perfil?.mio?.()) h.insertAdjacentHTML("afterend", '<div id="arbol"></div>');
    if (callado) $("say")?.remove();
    dibujado = ""; pinta();
  };
  const gente0 = drawPeople;
  drawPeople = function () { gente0(); pinta(); };

  // Torneos: los guarda el servidor y solo los crea el equipo.
  const DELTOR = /^[tix]:/;
  function torneo(o) { for (const [k, e] of Object.entries(o || {})) { if (!DELTOR.test(k)) continue; if (e.v === null) { delete shared[k]; if (k[0] === "t") delete shared["i:" + k.slice(2)]; if (k[0] === "t") Object.keys(shared).forEach(x => { if (x.startsWith("x:" + k.slice(2) + ".")) delete shared[x]; }); } else if (validEntry(k, e)) shared[k] = {v: e.v, at: e.at}; } save(); }
  const toma0 = take, put0 = put;
  take = o => o && typeof o === "object" ? toma0(Object.fromEntries(Object.entries(o).filter(([k]) => !DELTOR.test(k)))) : 0;
  put = function (k, v) {
    if (!DELTOR.test(k)) return put0(k, v);
    if (!nivel()) return say(AVISO.permiso);
    if (k[0] === "t" && v && !shared[k] && formulario) v = {...v, parts: sortea(v.parts, v.f, !!formulario.elements.s?.value)};
    manda({k: "tor", c: k, v});
  };
  Object.keys(shared).forEach(k => { if (DELTOR.test(k)) delete shared[k]; });
  const traeTor = () => fetch(`https://${CASA}/api/torneos`, {cache: "no-store"}).then(r => r.ok ? r.json() : null).then(o => { if (!o) return; Object.keys(shared).forEach(k => { if (DELTOR.test(k)) delete shared[k]; }); torneo(o); if (view === "cup" && data) draw(); }).catch(() => {});
  traeTor(); setInterval(() => { if (!document.hidden && !listo) traeTor(); }, 3e5);
  // Cada quien cambia lo suyo en su carta; el equipo, lo de todos.
  const hoja0 = drawSheet;
  drawSheet = function () {
    hoja0(); const s = $("sheet"); if (nivel() || sheetId === miId() && window.perfil?.mio?.()) return;
    if (s.querySelector("[data-set]")) { s.querySelector(".two")?.remove(); s.querySelector("fieldset")?.nextElementSibling?.remove(); s.querySelector("fieldset")?.remove(); }
  };

  // Administrar
  const cuando = t => t - Date.now() > 3e10 ? "para siempre" : "hasta el " + new Date(t).toLocaleString("es", {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"});
  function vistas() {
    // La Mazmorra, oculta para los jugadores mientras se termina. Para abrirla a todos: volver a ponerla en clanes.js y quitar la guardia de combate/ y mazmorra/.
    if (nivel() > 2) VIEWS.mazm = window.idioma?.en ? "Dungeon" : "Mazmorra"; else delete VIEWS.mazm; try { nivel() > 2 ? localStorage.setItem("dota-jefe", "1") : localStorage.removeItem("dota-jefe"); } catch (e) {}
    if (nivel()) VIEWS.admin = "Administrar"; else { delete VIEWS.admin; if (view === "admin") view = "rank"; } if (data) draw(); }
  function administrar() {
    if (!equipo) return "<p>Cargando…</p>";
    const nom = (i, n) => esc(censor(all().find(p => p[0] === i)?.[1] || n));
    const id = '<label>Friend ID de Dota<input name="id" required inputmode="numeric" autocomplete="off" list="lideres"></label>';
    return `<h2>Administrar</h2><p>Eres ${ROL[rol].toLowerCase()}. Solo el equipo ve esta página y crea torneos.</p><datalist id="lideres">${all().map(p => `<option value="${p[0]}">${esc(p[1])}</option>`).join("")}</datalist>
<h2>Equipo</h2><ul class="adm">${equipo.roles.map(([i, n, r]) => `<li><b>${nom(i, n)}</b><span class="ins">${ROL[r]}</span>${r !== "dueno" && nivel() > ({admin: 2, mod: 1})[r] ? `<button data-norol="${i}">Quitar</button>` : ""}</li>`).join("")}</ul>
${nivel() > 1 ? `<form class="admf" id="frol">${id}<label>Permiso<select name="rol"><option value="mod">Moderador</option>${nivel() > 2 ? '<option value="admin">Administrador</option>' : ""}</select></label><button>Dar permiso</button></form><p class="dim">Un moderador crea torneos, borra canales, saca y silencia gente. Un administrador, además, nombra moderadores y oculta jugadores.</p>` : ""}
<h2>Silenciar a alguien</h2>${equipo.callados.length ? `<ul class="adm">${equipo.callados.map(([i, n, h]) => `<li><b>${nom(i, n)}</b><span class="dim">${cuando(h)}</span><button data-nocalla="${i}">Quitar</button></li>`).join("")}</ul>` : ""}<form class="admf" id="fcalla">${id}<label>Cuánto<select name="min"><option value="60">1 hora</option><option value="1440">1 día</option><option value="10080">1 semana</option><option value="525600">Para siempre</option></select></label><button>Silenciar</button></form>
${nivel() > 1 ? `<h2>Ocultar un jugador</h2><p class="dim">Deja de salir en la lista y en el ranking de todos.</p>${equipo.ocultos.length ? `<ul class="adm">${equipo.ocultos.map(([i, n]) => `<li><b>${nom(i, n)}</b><button data-nooculta="${i}">Mostrar</button></li>`).join("")}</ul>` : ""}<form class="admf" id="foculta">${id}<button>Ocultar</button></form>${window.pases?.regalo(id) || ""}` : ""}<p id="admsg" role="status"></p>`;
  }
  const dibuja0 = draw;
  draw = function () {
    const f = view === "admin" && $("view").contains(document.activeElement) && document.activeElement.matches("input,select");
    dibuja0();
    if (view === "admin") { $("range").hidden = true; $("note").innerHTML = ""; if (!f || !$("frol") && !$("fcalla")) $("view").innerHTML = administrar(); }
    if (view === "cup" && !nivel()) {
      const v = $("view"); v.querySelectorAll("[data-tnew],[data-tdel],[data-tfec]").forEach(b => (b.closest(".bar") && b.closest(".bar").children.length === 1 ? b.closest(".bar") : b).remove());
      v.querySelectorAll("select[data-res]").forEach(x => { const p = document.createElement("span"); p.className = "dim"; p.textContent = x.selectedOptions[0]?.textContent || ""; x.replaceWith(p); });
      v.querySelectorAll("p").forEach(p => { if (p.textContent.startsWith("Todavía no hay torneos")) p.textContent = "Todavía no hay torneos. Los crea el equipo de la página."; });
    }
  };
  document.addEventListener("click", e => {
    const d = e.target.closest?.("button")?.dataset; if (!d) return;
    if (d.ir) manda({k: "ir", c: d.ir});
    if (d.crea) { abreCrear = d.crea === "1"; pinta(); $("arbol")?.querySelector("[name=n]")?.focus(); }
    if (d.cierra) dialogo.si("El canal se borra para todos. ¿Seguro?").then(v => { if (v) manda({k: "borra", c: d.cierra}); });
    if (d.saca) manda({k: "saca", u: d.saca});
    if (d.callo && voice) { muted = !muted; voice.getAudioTracks().forEach(t => { t.enabled = !muted; }); mine.set(presence()); pinta(); }
    if (d.norol) manda({k: "rol", id: +d.norol, rol: ""});
    if (d.nocalla) manda({k: "calla", id: +d.nocalla, min: 0});
    if (d.nooculta) manda({k: "oculta", id: +d.nooculta, si: false});
  });
  document.addEventListener("toggle", e => { if (e.target.closest?.("#arbol")) abiertos = e.target.open; }, true);
  document.addEventListener("submit", e => {
    const f = e.target, cual = f.getAttribute("id"); if (!["nuevocanal", "frol", "fcalla", "foculta"].includes(cual)) return;
    e.preventDefault(); const x = f.elements;
    if (cual === "nuevocanal") { const n = censor(x.n.value.trim()); if (!n) return; manda({k: "crea", n, tipo: x.tipo?.value || "user"}); abreCrear = false; return pinta(); }
    const id = parseId(x.id.value); if (!idOk(id)) { $("admsg").textContent = "Ese ID no es válido. Copia el número de su perfil de Dota."; return; }
    document.activeElement?.blur();
    if (cual === "frol") manda({k: "rol", id, rol: x.rol.value});
    if (cual === "fcalla") manda({k: "calla", id, min: +x.min.value});
    if (cual === "foculta") manda({k: "oculta", id, si: true});
  });
  const di0 = say;
  say = t => { di0(t); if (view === "admin" && $("admsg")) $("admsg").textContent = t; };
  window.lobby = {conecta, manda, listo: () => listo && ws?.readyState === 1, nivel, LLEGA, AVISO, trae: traeTor}; drawSala();
  // Se conecta cuando ya cargaron todas las partes de la página: si no, las últimas se pierden el saludo del servidor.
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", conecta); else conecta();
  if (data) draw();
})();
