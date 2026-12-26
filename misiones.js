// Misiones: contratos del día que eliges tú, misiones de la semana y los avisos mientras juegas (puestos, ESCUDO y lo que te falta).
// Las reglas y los pagos los lleva servidor/misiones.js. Aquí se dibuja, y los avisos salen en la esquina de la página o en la ventana flotante sobre Dota 2.
(() => {
  "use strict";
  if (!window.lobby?.LLEGA) return;
  const L = window.lobby, EN = !!window.idioma?.en, T = (es, en) => EN ? en : es, miId = () => window.perfil?.mio?.() ? yo.id : 0, num = n => Math.round(n).toLocaleString(EN ? "en" : "es"), seg = () => Date.now() / 1000;
  const NIV = [T("Fácil", "Easy"), T("Media", "Medium"), T("Difícil", "Hard")], ROLG = {c: "Carry", s: T("Soporte", "Support"), x: T("Cualquier rol", "Any role")};
  Object.assign(L.AVISO, {"mis-tope": "Ya elegiste tus contratos de hoy.", "mis-sus": "Los contratos difíciles son para suscriptores.", "mis-otro": "Ese contrato ya cambió. Mira los de hoy.", "mis-clan": "Alguien de tu clan acaba de tomar ese contrato. Elige otro."});
  document.head.insertAdjacentHTML("beforeend", `<style>
#sheet fieldset:has([data-con]){display:none}
:is(#mis,#cond) .cons{list-style:none;margin:0 0 8px;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
:is(#mis,#cond) .con{--c:#8fd6b4;background:linear-gradient(180deg,color-mix(in srgb,var(--c) 20%,var(--panel)),var(--panel) 62%);border-top:4px solid var(--c);border-radius:4px 4px 14px 14px;padding:14px;display:flex;flex-direction:column;gap:6px;min-height:250px;margin:0;position:relative;overflow:hidden;isolation:isolate}:is(#mis,#cond) .con>.cim{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 38%;z-index:-2;transition:transform .5s}:is(#mis,#cond) .con:hover>.cim{transform:scale(1.06)}:is(#mis,#cond) .con::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,#0b0613d9,#0b061340 34%,#0b061326 48%,#0b0613e6 82%)}:is(#mis,#cond) .con b{margin-top:auto;text-shadow:0 2px 6px #000}:is(#mis,#cond) .con span{text-shadow:0 1px 4px #000}:is(#mis,#cond) .con.ido>.cim{filter:grayscale(.7)}
:is(#mis,#cond) .n1{--c:#7ec8ff}:is(#mis,#cond) .n2{--c:#c58bff}:is(#mis,#cond) .con.si{box-shadow:inset 0 0 0 2px var(--gold)}:is(#mis,#cond) .con.ya{--c:#f3b83f}:is(#mis,#cond) .con.ido{opacity:.55}
:is(#mis,#cond) .con b{font:700 22px/1.15 Grenze,Georgia,serif}:is(#mis,#cond) .con .niv{color:var(--c);font-weight:700}:is(#mis,#cond) .con .mpi{display:flex;justify-content:space-between;align-items:center;gap:8px}:is(#mis,#cond) .con .oro{font:900 26px/1 "Grenze Gotisch",Grenze,serif;color:var(--gold)}
:is(#mis,#cond) .con.tom{opacity:.8}:is(#mis,#cond) .con.tom>.vv,:is(#mis,#cond) .con.tom>.cim{filter:grayscale(1) brightness(.6)}:is(#mis,#cond) .con.tom::after{content:"";position:absolute;inset:0;background:linear-gradient(to top right,transparent calc(50% - 3px),#e0483d calc(50% - 2px),#e0483d calc(50% + 2px),transparent calc(50% + 3px));pointer-events:none}:is(#mis,#cond) .con.tom>b{text-decoration:line-through;text-decoration-thickness:2px;text-decoration-color:#e0483d}:is(#mis,#cond) .con .due{position:relative;z-index:1;font-weight:700;color:#ffb3a6;overflow-wrap:anywhere}
.clhoy{margin:20px 0 8px}.clhoy h3{margin:0 0 6px;font:700 24px/1.15 Grenze,Georgia,serif}.clhoy p{margin:0 0 10px}
#cond{width:min(1060px,calc(100vw - 24px));max-width:none;max-height:calc(100dvh - 40px);border:0;border-top:4px solid var(--gold);border-radius:4px 4px 18px 18px;background:#1c1126;color:inherit;padding:22px;overflow:auto;box-shadow:0 30px 90px #000}#cond::backdrop{background:#0a0410cc}#cond h2{margin:0 0 6px;padding-right:52px}#cond>div>p{margin:0 0 14px}#cond .cerr{position:absolute;right:12px;top:12px;width:42px;height:42px;min-height:0;padding:0;border-radius:50%;font-size:24px;line-height:1}#cond .cpie{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0 0}#cond .cons{grid-template-columns:repeat(3,minmax(0,1fr))}#cond .con{min-height:clamp(170px,28vh,240px)}@media(max-width:700px){#cond{padding:16px}#cond .cons{grid-template-columns:1fr;gap:10px}#cond .con{min-height:132px}#cond .con b{font-size:20px}}#cond .mal{color:#ff9d80}
#misbot{display:inline-flex;align-items:center;gap:8px;min-height:0;padding:9px 16px;border-radius:999px;white-space:nowrap}#misbot i{font:700 15px/22px Grenze,serif;min-width:22px;text-align:center;border-radius:11px;background:var(--gold);color:var(--ink)}#misbot[hidden]{display:none}@media(max-width:700px){#misbot{padding:8px 11px;font-size:15px}}
#mis .sem{max-width:640px;margin:0 0 14px}#mis .sem>div{display:flex;justify-content:space-between;gap:12px}#mis .ba{height:12px;border-radius:6px;background:var(--panel);overflow:hidden;margin:6px 0 0}#mis .ba i{display:block;height:100%;background:var(--gold)}
#mis .aho{background:var(--panel);border-radius:14px;padding:14px;margin:0 0 20px;max-width:760px}#mis .aho ul{list-style:none;margin:0 0 12px;padding:0}#mis .aho li{padding:7px 0 7px 14px;border-left:4px solid #8fd6b4;margin:0 0 8px}#mis .aho li.ojo{border-color:#ff9d80}#mis .aho li.oro{border-color:var(--gold)}#mis .aho p:last-child{margin:0}
#avi{position:fixed;left:16px;bottom:16px;z-index:29;width:min(340px,calc(100vw - 32px));display:grid;gap:8px;pointer-events:none}#avi>div{pointer-events:auto;background:#22162c;border-left:5px solid #8fd6b4;border-radius:10px;box-shadow:0 6px 26px #0009;padding:11px 44px 11px 14px;position:relative;font-size:18px;line-height:1.25;animation:avin .3s ease-out}
#avi .ojo{border-color:#ff9d80}#avi .oro{border-color:var(--gold)}#avi small{display:block;color:var(--dim);font-size:15px;margin-bottom:2px}#avi button{position:absolute;right:4px;top:4px;width:36px;min-height:36px;padding:0;background:none;border:0;font-size:20px;color:var(--dim)}
@keyframes avin{from{transform:translateX(-24px);opacity:0}}html.quieto #avi>div{animation:none}@media(max-width:700px){#avi{bottom:76px}}
body:has(#nueva) #avi{bottom:84px}@media(max-width:700px){body:has(#nueva) #avi{bottom:140px}}
</style>`);
  contractRow = () => "";   // los contratos viejos, que se marcaban a mano en la carta
  const orden = Object.entries(VIEWS); orden.forEach(([k]) => delete VIEWS[k]);
  let puesto = false; const mete = () => { VIEWS.retos = "Misiones"; puesto = true; }; orden.forEach(([k, t]) => { if (k === "premios") mete(); VIEWS[k] = t; }); if (!puesto) mete();

  let D = null, cuando = 0, vivo = null, msg = "", cerrado = 0;
  const t = x => x.t[EN ? 1 : 0], activos = () => (D?.mios || []).filter(x => x.est === "activo" && x.vence > seg());
  const pide = () => { if (miId() && sala) { cuando = Date.now(); L.manda({k: "mis"}); } };

  // ---------- en partida ----------
  const yoS = () => { const i = miId(); return i ? enDota(i) : null; };
  const enVivo = () => !!vivo && Date.now() - vivo.at < 75e3 && vivo.s === 2;
  const jugando = () => !!miId() && (enVivo() || enPartida(yoS()) || !!window.relojes?.hay());
  const cuantas = (k, a, b, c, d) => k === 1 ? T("falta 1 " + a, "1 more " + c) : T(`faltan ${k} ${b}`, `${k} more ${d}`);
  // Lo que falta de un contrato con los números de la partida, si Dota los manda.
  function falta(q) {
    if (!enVivo()) return ""; const [k, d, a, u, o] = vivo.n, f = [];
    if (q.k > k) f.push(cuantas(q.k - k, "asesinato", "asesinatos", "kill", "kills")); if (q.a > a) f.push(cuantas(q.a - a, "asistencia", "asistencias", "assist", "assists")); if (q.u > u) f.push(cuantas(q.u - u, "último golpe", "últimos golpes", "last hit", "last hits"));
    if (q.o && o < q.o) f.push(T(`vas a ${o} de oro por minuto`, `you are at ${o} gold per minute`));
    if (q.d !== undefined) f.push(d > q.d ? T("ya no se cumple en esta", "no longer possible this match") : T(`puedes morir ${q.d - d === 1 ? "1 vez" : `${q.d - d} veces`} más`, `${q.d - d === 1 ? "1 death" : `${q.d - d} deaths`} left`));
    if (q.r) { const r = (k + a) / Math.max(1, d); if (r < q.r) f.push(T(`tu KDA va en ${r.toFixed(1)}`, `your KDA is ${r.toFixed(1)}`)); }
    return f.length ? f.join(", ") : q.w ? T("solo falta ganar", "just win it") : T("ya lo tienes", "you have it");
  }
  // Todos los avisos que valen ahora, del más urgente al menos.
  function avisos() {
    const id = miId(); if (!id || !data) return []; const o = [], pon = (p, c, x) => o.push({p, c, x}), corre = new Set(livePlayers()), r = rankAll().filter(p => p.ok), i = r.findIndex(p => p.id === id), p = r[i];
    if (p) {
      const m = movimiento(r, p), A = m.arriba, B = m.abajo, nA = A && esc(censor(A.name)), nB = B && esc(censor(B.name));
      if (m.sube === 1) pon(0, "", T(`Si ganas, pasas a <b>${nA}</b> y quedas en el puesto ${i}`, `Win and you pass <b>${nA}</b> to place ${i}`)); else if (m.sube) pon(m.sube < 4 ? 3 : 7, "", T(`A ${m.sube} victorias de pasar a <b>${nA}</b>`, `${m.sube} wins away from passing <b>${nA}</b>`));
      if (A && corre.has(A.name) && caer(A, p) === 1) pon(1, "", T(`<b>${nA}</b> está jugando: si pierde, lo pasas tú`, `<b>${nA}</b> is playing: if they lose, you pass them`));
      if (m.acoso === 1) pon(corre.has(B.name) ? 0 : 4, "ojo", corre.has(B.name) ? T(`<b>${nB}</b> está jugando: si gana, te quita el puesto ${i + 1}`, `<b>${nB}</b> is playing: a win takes your place ${i + 1}`) : T(`<b>${nB}</b> te quita el puesto ${i + 1} con 1 victoria`, `<b>${nB}</b> takes your place ${i + 1} with 1 win`)); else if (m.acoso && m.acoso < 4) pon(6, "ojo", T(`<b>${nB}</b> te pasa con ${m.acoso} victorias`, `<b>${nB}</b> passes you with ${m.acoso} wins`));
      if (m.baja === 1) pon(2, "ojo", T(`Si pierdes, caes ante <b>${nB}</b>`, `Lose and you drop behind <b>${nB}</b>`));
    }
    const yoP = data.players.find(x => x.id === id), g = window.ganas?.(yoP?.tier, id, /turbo/i.test(yoS()?.txt || "") ? "turbo" : "ranked");
    if (g?.[0]) pon(2, "oro", T(`Si ganas: unos <b>${g[0]} ESCUDO</b>${g[1] > g[0] ? `, y ${g[1]} si eres el mejor de tu equipo` : ""}`, `Win for about <b>${g[0]} ESCUDO</b>${g[1] > g[0] ? `, or ${g[1]} as your team's best` : ""}`));
    for (const c of activos()) { const f = falta(c.q); pon(1, "oro", `${t(c)}: <b>+${c.n} ESCUDO</b>${f ? `. ${f[0].toUpperCase() + f.slice(1)}` : ""}`); }
    for (const s of D?.sem || []) if (s.va < s.x && (s.x - s.va <= 2 || s.va / s.x >= .8)) pon(3, "oro", T(`Misión de la semana: ${t(s)}. Llevas ${num(s.va)}`, `Weekly mission: ${t(s)}. You have ${num(s.va)}`) + `: <b>+${s.n} ESCUDO</b>`);
    return o.sort((a, b) => a.p - b.p);
  }
  // Cambian solos cada 7 segundos. Los dos primeros salen más seguido.
  const turno = (l, n) => { if (l.length <= n) return l; const k = Math.floor(Date.now() / 7000) % l.length; return Array.from({length: n}, (_, i) => l[(k + i) % l.length]); };
  const linea = n => turno(avisos(), n).map(a => `<div class="re ${a.c}">${a.x}</div>`).join("");

  // ---------- esquina de la página ----------
  const pila = document.createElement("div"); pila.id = "avi"; pila.dataset.es = "1"; pila.setAttribute("role", "status"); document.body.append(pila);
  let sueltos = [], pint = "";
  const suelta = (c, x, s = 12) => { sueltos = [...sueltos.filter(y => y.x !== x), {c, x, h: Date.now() + s * 1000}].slice(-3); esquina(); };
  function esquina() {
    sueltos = sueltos.filter(x => x.h > Date.now()); const l = sueltos.map((x, i) => `<div class="${x.c}">${x.x}<button type="button" data-avi="${i}" aria-label="${T("Cerrar", "Close")}">×</button></div>`);
    if (jugando() && Date.now() > cerrado && view !== "retos" && !window.relojes?.flotando()) { const a = turno(avisos(), 1)[0]; if (a) l.push(`<div class="${a.c}"><small>${T("Tu partida", "Your match")}</small>${a.x}<button type="button" data-avi="p" aria-label="${T("Ocultar por esta partida", "Hide for this match")}">×</button></div>`); }
    const h = l.join(""); if (h !== pint) { pila.innerHTML = h; pint = h; }
  }
  // Lo que cambia: tú empiezas, un rival cercano empieza, o cambia tu puesto.
  let antes = {j: false, corre: null, pos: 0}, saludo = false;
  function mira() {
    const id = miId(); if (!id || !data) return esquina(); const j = jugando(), corre = new Set(livePlayers()), r = rankAll().filter(p => p.ok), i = r.findIndex(p => p.id === id), p = r[i];
    if (j && !antes.j) { pide(); if (window.relojes?.flotando()) avisos().slice(0, 2).forEach(a => relojes.habla(a.x.replace(/<[^>]+>/g, ""))); }
    if (!j && antes.j) cerrado = 0;
    if (p && antes.corre) for (const x of [r[i - 1], r[i + 1]]) if (x && corre.has(x.name) && !antes.corre.has(x.name)) { const m = movimiento(r, p), n = esc(censor(x.name)); suelta(x === r[i + 1] && m.acoso === 1 ? "ojo" : "", `<b>${n}</b> ${T("empezó una partida", "started a match")}${x === r[i + 1] && m.acoso === 1 ? T(`. Si gana, te quita el puesto ${i + 1}`, `. A win takes your place ${i + 1}`) : ""}`); }
    if (p && antes.pos && antes.pos !== i + 1 && antes.n === r.length) { const sube = i + 1 < antes.pos, q = r[sube ? i + 1 : i - 1]; suelta(sube ? "" : "ojo", sube ? T(`Pasaste a <b>${esc(censor(q?.name || ""))}</b>. Ahora eres el ${i + 1}`, `You passed <b>${esc(censor(q?.name || ""))}</b>. You are now number ${i + 1}`) : T(`<b>${esc(censor(q?.name || ""))}</b> te pasó. Ahora eres el ${i + 1}`, `<b>${esc(censor(q?.name || ""))}</b> passed you. You are now number ${i + 1}`), 20); }
    antes = {j, corre, pos: p ? i + 1 : 0, n: r.length};
    if (!saludo && p && D) { saludo = true; const a = !j && avisos().find(x => x.p === 0 || x.p === 3); if (a) suelta(a.c, a.x, 14); else if (!D.mios.some(x => x.dia === D.dia)) suelta("oro", T('Hay contratos nuevos. Ábrelos en <b>Contratos</b>, arriba', "New contracts are here. Open <b>Contracts</b>, at the top"), 14); }
    acabo(); esquina();
  }
  // Esta página ya vio tu partida nueva: le pide al servidor que la cuente.
  let dicha = 0;
  function acabo() {
    const m = data.players.find(x => x.id === miId())?.rec?.[0]; if (!m || !sala || !D || m.match_id === dicha || seg() - m.start_time - m.duration > 7200) return;
    dicha = m.match_id; if (activos().some(c => m.start_time >= c.at) || D.sem.some(s => s.va < s.x)) L.manda({k: "misr"});
  }

  // ---------- pantalla ----------
  const caja = document.createElement("div"); caja.id = "mis"; caja.dataset.es = "1"; let pintado = "";
  const queda = s => { const h = Math.max(0, s - seg()) / 3600; return h < 1 ? T(`${Math.ceil(h * 60)} min`, `${Math.ceil(h * 60)} min`) : h < 48 ? `${Math.round(h)} h` : T(`${Math.round(h / 24)} días`, `${Math.round(h / 24)} days`); };
  // Cada contrato lleva el dibujo de lo que pide; los difíciles, uno más fiero.
  const DIB = {d: ["escudo", "yelmo", "abismo"], s: ["pocion", "cristal", "fenix"], t: ["martillo", "torre", "volcan"], k: ["espada", "espada", "calavera"], a: ["orbe", "orbe", "orbe"], u: ["martillo", "martillo", "volcan"], o: ["corona", "corona", "corona"], r: ["runa", "ojo", "ojo"], h: ["espada", "volcan", "fenix"], w: ["yelmo", "corona", "corona"]};
  const dibujo = x => (DIB[Object.keys(x.q || {}).find(k => k !== "w" && DIB[k]) || "w"])[x.v] || "espada";
  const cab = x => `${window.arte ? `<img class="cim" data-arte="${dibujo(x)}" alt="">` : ""}<span class="niv">${NIV[x.v]}, ${ROLG[x.g]}</span><b>${t(x)}</b>`, oro = x => `<span class="oro">+${x.n}</span>`;
  // Los contratos de hoy: la misma lista sirve para la pestaña y para la ventanita que se abre desde cualquier sitio.
  const deHoy = () => D.mios.filter(x => x.dia === D.dia), libre = () => Math.max(0, D.max - deHoy().length);
  const queDice = () => { const l = libre(), h = deHoy().length; return l > 0 ? T(`Elige ${l === 1 && h ? "1 más" : l}. Cuentan las partidas que empieces después de elegir, durante 24 horas.`, `Pick ${l === 1 && h ? "1 more" : l}. Matches you start after picking count, for 24 hours.`) : T(`Ya elegiste ${D.max === 1 ? "el tuyo" : `tus ${D.max}`}. Salen nuevos en ${queda(D.cierra)}.`, `You already picked ${D.max === 1 ? "yours" : `your ${D.max}`}. New ones in ${queda(D.cierra)}.`); };
  function lista() {
    const hoy = deHoy(), libres = libre();
    const tarj = x => { const m = hoy.find(y => y.c === x.c), o = !m && (D.clan || []).find(y => y[0] === x.c); if (o) return `<li class="con n${x.v} tom">${cab(x)}<span class="due">${o[2] === "cumplido" ? T("Lo cumplió", "Completed by") : T("Lo tiene", "Taken by")} ${esc(censor(o[1]))}</span><div class="mpi">${oro(x)}</div></li>`; const solo = !m && !D.sus && x.v === 2, f = m && falta(m.q); return `<li class="con n${x.v} ${m ? m.est === "cumplido" ? "ya" : m.est === "vencido" ? "ido" : "si" : libres && !solo ? "" : "ido"}">${!m && libres && !solo && window.primeros?.recom(x) ? `<span class="reco">${T("Te conviene", "Good for you")}</span>` : ""}${cab(x)}${m ? `<span>${m.est === "cumplido" ? T("Cumplido", "Completed") : m.est === "vencido" ? T("Se acabó el tiempo", "Time ran out") : f || T(`Te quedan ${queda(m.vence)}`, `${queda(m.vence)} left`)}</span>` : ""}<div class="mpi">${oro(x)}${solo ? `<span>${T("Suscriptores", "Subscribers")}</span>` : m || !libres ? "" : `<button class="go2" data-mist="${x.c}">${T("Elegir", "Choose")}</button>`}</div></li>`; };
    return `<ul class="cons">${D.of.map(tarj).join("")}</ul>${D.clan ? `<p class="dim">${T("Es el tablero de tu clan. Cada contrato es de una sola persona: si está tachado, ya lo tomaron.", "This is your clan's board. Each contract belongs to one person: a crossed-out one is taken.")}</p>` : ""}${(h => h ? `<div class="clhoy"><h3>${T("Misiones de hoy del clan", "Today's clan missions")}</h3><p>${h.donde}</p>${h.l}</div>` : "")(D.clan && window.clanes?.hoy?.())}`;
  }
  function html() {
    if (!miId()) return `<h2>${T("Misiones", "Missions")}</h2><p>${T("Cada día salen contratos nuevos. Eliges uno, o tres con la suscripción, los cumples jugando Dota y ganas ESCUDO.", "New contracts come out every day. Pick one, or three with the subscription, complete them by playing Dota and earn ESCUDO.")}</p><p><button class="go2" data-steam="1">${T("Entrar con Steam", "Sign in with Steam")}</button></p>`;
    if (!D) return `<h2>${T("Misiones", "Missions")}</h2><p>${T("Cargando…", "Loading…")}</p>`;
    const otros = D.mios.filter(x => x.dia !== D.dia), a = avisos().slice(0, 5), flota = window.relojes?.puede?.();
    return `<h2>${T("Tu próxima partida", "Your next match")}</h2><div class="aho">${a.length ? `<ul>${a.map(x => `<li class="${x.c}">${x.x}</li>`).join("")}</ul>` : `<p>${T("Juega unas partidas para ver aquí a quién puedes pasar.", "Play a few matches to see who you can pass.")}</p>`}${flota ? `<p><button class="go2" data-misf="1">${window.relojes.flotando() ? T("Cerrar la ventana flotante", "Close the floating window") : T("Verlo encima de Dota 2", "Show it over Dota 2")}</button></p><p class="dim">${T("Se abre una tira pequeña que queda encima del juego. Ponla en la esquina que quieras; si la estiras, enseña más cosas. El navegador no deja hacerla transparente: la app para Windows sí, y tapa menos. Dota tiene que estar en «Ventana sin bordes».", "Opens a small strip that stays on top of the game. Put it in any corner; stretch it to see more. Browsers cannot make it see-through, but the Windows app can, and it covers less. Dota must be in borderless window mode.")}</p>` : `<p class="dim">${T("En una PC con Chrome o Edge puedes ponerlo encima de Dota 2. En el teléfono sale aquí, en la esquina.", "On a PC with Chrome or Edge you can show it over Dota 2. On a phone it appears here, in the corner.")}</p>`}</div>
${window.appwin?.html() || ""}<h2>${T("Contratos de hoy", "Today's contracts")}</h2><p>${queDice()}</p>${D.sus ? "" : `<p>${T(`Con la suscripción eliges ${D.sin} al día, también los difíciles.`, `With the subscription you pick ${D.sin} a day, hard ones included.`)} <button data-misg="1">${T("Ver la suscripción", "See the subscription")}</button></p>`}${lista()}
${otros.length ? `<h2>${T("De días anteriores", "From previous days")}</h2><ul class="cons">${otros.slice(-6).map(x => `<li class="con n${x.v} ${x.est === "cumplido" ? "ya" : x.est === "vencido" ? "ido" : "si"}" style="min-height:190px">${cab(x)}<div class="mpi"><span>${x.est === "cumplido" ? T("Cumplido", "Completed") : x.est === "vencido" ? T("Se acabó el tiempo", "Time ran out") : T(`Te quedan ${queda(x.vence)}`, `${queda(x.vence)} left`)}</span>${oro(x)}</div></li>`).join("")}</ul>` : ""}
<h2>${T("Misiones de la semana", "Weekly missions")}</h2><p>${T(`Son iguales para todos y se cumplen solas. Cierran en ${queda(D.semfin)}.`, `The same for everyone, tracked automatically. They close in ${queda(D.semfin)}.`)}</p>${D.sem.map(s => `<div class="sem"><div><b>${t(s)}</b><span>${s.va >= s.x ? T("Cumplida", "Completed") : `${num(s.va)} / ${num(s.x)}`} <b style="color:var(--gold)">+${s.n}${s.cof ? T(" y un cofre", " and a chest") : ""}</b></span></div><div class="ba"><i style="width:${Math.min(100, s.va / s.x * 100)}%"></i></div></div>`).join("")}
<p>${T(`Has ganado <b>${num(D.tot)} ESCUDO</b> con misiones.`, `You have earned <b>${num(D.tot)} ESCUDO</b> from missions.`)}</p><p class="dim">${T("Cuentan ranked y normales de más de 15 minutos. Turbo no cuenta. El servidor revisa cada partida, así que puede tardar un rato en marcarse. Los ESCUDO llegan a tu wallet en la próxima vuelta de pagos.", "Ranked and normal matches of more than 15 minutes count, except Turbo. The server checks every match, so it can take a while to show. ESCUDO reaches your wallet in the next payment run.")}</p>`;
  }
  // Ventanita de contratos: se elige y se sigue donde estabas. La abren el botón de arriba y la barra de la app de Windows.
  let vent = null, vpint = "";
  function dentro() {
    const cab = `<button type="button" class="cerr" data-misx="1" aria-label="${T("Cerrar", "Close")}">×</button><h2>${T("Contratos de hoy", "Today's contracts")}</h2>`;
    if (!miId()) return cab + `<p>${T("Entra con Steam para elegir tus contratos.", "Sign in with Steam to choose your contracts.")}</p><p><button class="go2" data-steam="1">${T("Entrar con Steam", "Sign in with Steam")}</button></p>`;
    if (!D) return cab + `<p>${T("Cargando…", "Loading…")}</p>`;
    return cab + `<p>${queDice()}</p>${msg ? `<p class="mal" role="alert">${esc(msg)}</p>` : ""}${lista()}<div class="cpie"><button type="button" data-misx="1"${libre() ? "" : ' class="go2"'}>${T("Listo", "Done")}</button><button type="button" data-misv="1">${T("Ver todas las misiones", "See all missions")}</button></div>`;
  }
  function vpinta() { if (!vent) return; const h = dentro(); if (h === vpint) return; const f = document.activeElement?.dataset?.mist; vpint = h; vent.firstChild.innerHTML = h; if (f) vent.querySelector(`[data-mist="${f}"]`)?.focus(); }
  function abre() {
    if (vent) return; if (document.querySelector("dialog[open]")) return; vent = document.createElement("dialog"); vent.id = "cond"; vent.dataset.es = "1"; vent.append(document.createElement("div")); vpint = msg = ""; document.body.append(vent);
    vent.addEventListener("close", () => { vent.remove(); vent = null; msg = ""; }); vpinta(); vent.showModal(); pide();
  }
  // El botón de arriba, con cuántos te quedan por elegir. En la app nueva va en su propia barra.
  const bot = document.createElement("button"), app8 = +(/LaEscuadraApp\/(\d+)/.exec(navigator.userAgent)?.[1] || 0) >= 8; bot.type = "button"; bot.id = "misbot"; bot.hidden = true; bot.dataset.es = "1"; { const c = $("micuenta") || $("idioma"), h = document.querySelector("header.top"); c ? c.before(bot) : h?.append(bot); }
  let bpint = "";
  function boton() {
    const n = miId() && D ? libre() : 0, k = [!!miId(), n].join(); if (k === bpint) return; bpint = k; if (app8) chrome.webview?.postMessage("quedan:" + n); bot.hidden = !miId() || app8; bot.innerHTML = T("Contratos", "Contracts") + (n ? `<i>${n}</i>` : ""); bot.title = n ? T(`Te quedan ${n} por elegir hoy`, `${n} left to choose today`) : T("Tus contratos de hoy", "Today's contracts");
  }
  if (window.appwin?.dentro) chrome.webview.addEventListener("message", e => { if (e.data === "contratos") abre(); });
  function pinta() {
    boton(); vpinta(); if (view !== "retos") return; if (caja.parentNode !== $("view")) $("view").replaceChildren(caja);
    const h = html(); if (h === pintado) return; const f = document.activeElement?.dataset?.mist; pintado = h; caja.innerHTML = '<p id="pfmsg" role="status"></p>' + h; caja.firstChild.textContent = msg; if (f) caja.querySelector(`[data-mist="${f}"]`)?.focus();
  }
  Object.assign(L.LLEGA, {
    mis(d) { D = d; pinta(); mira(); },
    misok(d) { suelta("oro", `<small>${d.s ? T("Misión de la semana cumplida", "Weekly mission completed") : T("Contrato cumplido", "Contract completed")}</small>${esc(d.t[EN ? 1 : 0])}: <b>+${+d.n} ESCUDO</b>`, 25); pide(); }
  });
  // Los números de la partida, si conectaste Dota. Van aunque «Qué armar» esté apagado.
  const dota0 = L.LLEGA.dota; L.LLEGA.dota = d => { vivo = d.s ? {s: d.s, n: Array.isArray(d.n) && d.n.length === 5 ? d.n.map(x => +x || 0) : [0, 0, 0, 0, 0], at: Date.now()} : null; dota0?.(d); pinta(); mira(); };
  const err0 = L.LLEGA.err; L.LLEGA.err = d => { err0(d); if (vent && /^mis-/.test(d.t)) { msg = window.idioma?.di(L.AVISO[d.t]) ?? L.AVISO[d.t]; pide(); vpinta(); } else if (view === "retos") { msg = window.idioma?.di(L.AVISO[d.t] || "No se pudo.") ?? L.AVISO[d.t]; if (caja.firstChild) caja.firstChild.textContent = msg; if (/^mis-/.test(d.t)) pide(); } };
  const hola0 = L.LLEGA.hola; L.LLEGA.hola = d => { hola0(d); pide(); };
  const draw0 = draw; draw = function () { draw0(); if (view !== "retos") { if (!vent) msg = ""; boton(); return; } $("range").hidden = true; $("note").innerHTML = ""; pinta(); if (Date.now() - cuando > 6e4) pide(); };
  document.addEventListener("click", e => {
    const b = e.target.closest?.("button"), d = b?.dataset; if (!d) return;
    if (d.mist) { msg = ""; b.disabled = true; L.manda({k: "mist", c: d.mist}); }
    if (b === bot) abre(); if (d.misx) vent?.close(); if (d.misv) { vent?.close(); view = "retos"; draw(); scrollTo(0, 0); }
    if (d.misg) { view = "ganar"; draw(); }
    if (d.misf) relojes.flota().then(() => { pintado = ""; pinta(); });
    if (d.avi) { if (d.avi === "p") cerrado = Date.now() + 36e5; else sueltos.splice(+d.avi, 1); esquina(); }
  });
  // «vivo» mantiene la página despierta detrás del juego.
  window.retos = {elegido: () => !!D && deHoy().length > 0, abre, repinta: () => { if (vent || view === "retos") pinta(); }, suelta, linea, vivo: () => jugando() || !!window.relojes?.flotando()};
  let n = 0; const tic = () => { if (++n % 5 === 0) mira(); else esquina(); if (n % 7 === 0) pinta(); if (n % 300 === 0) pide(); };
  setInterval(tic, 1000); if (sala) pide(); if (data) draw();
})();
