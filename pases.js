// Campeonatos con pase: los equipos se inscriben solos, cada jugador usa su pase y el premio sale de los pases comprados.
// Las reglas las cumple el servidor (servidor/pases.js); aquí solo se dibuja y se pide.
(() => {
  "use strict";
  if (!window.lobby?.LLEGA) return;
  document.head.insertAdjacentHTML("beforeend", `<style>
.eqs{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;margin:14px 0 0;padding:0;list-style:none}
.eqs>li{background:var(--bg);border-radius:12px;padding:12px}.eqs>li.yo{box-shadow:inset 0 0 0 2px var(--gold)}.eqs .cab{margin-bottom:6px}.eqs .cab b{flex:1;min-width:0;overflow-wrap:anywhere;font-size:18px}
.eqs ul{list-style:none;margin:0;padding:0}.eqs ul li{display:flex;align-items:center;gap:8px;padding:3px 0}.eqs ul li span:first-child{flex:1;min-width:0;overflow-wrap:anywhere}.eqs .si{color:var(--rad)}.eqs button{min-height:32px;padding:3px 10px;font-size:14px}
#eqnuevo{display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin:12px 0 0;background:none;padding:0}#eqnuevo label{margin:0;flex:1 1 200px;max-width:320px}.insme{margin:14px 0 0}
</style>`);
  const L = window.lobby, M = window.monedas, staff = () => !!VIEWS.admin, miId = () => window.perfil?.mio?.() ? yo.id : 0, precio = () => M?.E?.pase || 500;
  const mon = n => Math.floor(n).toLocaleString("es") + " ESCUDO";
  let mios = null, wallet = null, uniendo = "";
  Object.assign(L.AVISO, {cerrada: "La inscripción de ese campeonato ya cerró.", "ya-equipo": "Ya estás en un equipo de este campeonato.", completo: "Ya están todos los equipos.", nombre: "Ya hay un equipo con ese nombre.", "no-equipo": "Ese equipo ya no existe.", "equipo-lleno": "Ese equipo ya tiene cinco jugadores.", "sin-equipo": "Primero entra a un equipo.", "sin-pase": "No tienes ningún pase libre. Cómpralo en la Tienda; tarda unos 15 minutos en llegar.", sorteo: "No se pudo sortear: algún equipo cambió. Inténtalo otra vez.", wallet: "No se pudo comprobar tu wallet.", "wallet-otro": "Esa wallet ya está unida a otra cuenta."});

  // ---------- datos ----------
  const okT = torneoOk, okE = validEntry, idT = /^i:[\w-]{1,12}$/;
  torneoOk = v => !v?.ins ? okT(v) : typeof v.n === "string" && !!v.n.trim() && v.n.length <= 24 && v.u === "g" && !!FORMATO[v.f] && [1, 3, 5].includes(v.b) && Number.isInteger(v.ins) && v.ins >= 2 && v.ins <= 32 && Number.isFinite(v.at) && (v.ini === undefined || Number.isFinite(v.ini));
  validEntry = (k, e) => k[0] !== "i" ? okE(k, e) : idT.test(k) && Array.isArray(e?.v?.e) && Number.isFinite(e.v.n) && e.v.e.every(x => Array.isArray(x) && /^\w{1,12}$/.test(x[0]) && typeof x[1] === "string" && Array.isArray(x[3]) && x[3].every(m => idOk(m[0]) && typeof m[1] === "string"));
  const de = id => shared["i:" + id]?.v || {e: [], n: 0, pg: 0};
  const listos = id => de(id).e.filter(e => e[3].length === 5 && e[3].every(m => m[2]));
  const minimo = t => Math.max(3, MINIMO[t.f]);   // tres premios, tres equipos
  const calc0 = calcula, prem0 = premios, ph0 = premiosHtml, th0 = torneoHtml;
  calcula = (id, t) => t.ins ? {} : calc0(id, t);
  premios = t => t.ins || t.pase ? null : prem0(t);
  const bolsa = (t, n) => { const q = Math.floor(n * precio() * (100 - (t.pct ?? 10)) / 100); return (t.rep || [50, 30, 20]).map(p => Math.floor(q * p / 100)); };

  // ---------- pantallas ----------
  function premioPase(t, r) {
    const d = de(t.id), l = bolsa(t, d.n), lleno = t.ins ? bolsa(t, t.ins * 5) : null, hay = i => i !== undefined && i !== null, fin = r && hay(r.campeon) && (!r.tercero || r.tercero.pasa || r.tercero.fin);
    const cab = t.ini && !(r && hay(r.campeon)) ? `<p style="margin:12px 0 0"><b>Empieza el ${cuandoT(t.ini)}</b> <span class="dim">en tu hora.</span></p>` : "";
    return `${cab}<ul class="prem">${l.map((n, i) => `<li><span>${LUGAR[i]}</span><b class="num">${(lleno ? lleno[i] : n).toLocaleString("es")}</b><span class="dim">${mon((lleno ? lleno[i] : n) / 5)} por jugador</span>${r && hay(r.podio?.[i]) ? `<span class="g">${esc(t.parts[r.podio[i]].n)}</span>` : ""}</li>`).join("")}</ul>
<p class="dim">${lleno ? `Eso es con los ${t.ins} equipos completos. Van ${d.n} pases comprados: por ahora ${l.map(n => n.toLocaleString("es")).join(", ")}.` : `Se juntaron ${d.n} pases comprados.`} Cada pase cuesta ${mon(precio())}. El ${t.pct ?? 10}% queda para el servidor. ESCUDO es una moneda de prueba y no vale dinero.</p>
${d.pg ? "<p><b>Los premios ya se mandaron.</b> Llegan en unos 15 minutos a la wallet de cada ganador.</p>" : fin && L.nivel() > 1 ? `<div class="bar"><button class="go2" data-pagar="${t.id}">Pagar los premios</button></div>` : ""}`;
  }
  premiosHtml = (t, r) => t.pase || t.ins ? premioPase(t, r) : ph0(t, r);
  function inscHtml(t) {
    const d = de(t.id), id = miId(), mio = d.e.find(e => e[3].some(m => m[0] === id)), yoM = mio?.[3].find(m => m[0] === id), ya = listos(t.id).length;
    const equipo = e => { const es = e === mio, cap = e[2] === id;
      return `<li class="${es ? "yo" : ""}"><div class="cab"><b>${esc(censor(e[1]))}</b><span class="dim">${e[3].length} de 5</span>${!id || mio || e[3].length > 4 ? "" : `<button data-eqe="${e[0]}">Entrar</button>`}${es ? '<button data-eqs="1">Salir</button>' : ""}${staff() && !es ? `<button data-eqb="${e[0]}">Borrar</button>` : ""}</div>
<ul>${e[3].map(m => `<li><span>${esc(censor(m[1]))}${m[0] === e[2] ? " 👑" : ""}</span>${m[2] ? '<span class="si">Pase listo</span>' : '<span class="dim">Falta el pase</span>'}${(cap || staff()) && m[0] !== id ? `<button data-eqx="${m[0]}" aria-label="Sacar a ${esc(m[1])}">Sacar</button>` : ""}</li>`).join("")}</ul></li>`; };
    const yoTxt = !id ? '<p>Entra con Steam para inscribirte.</p><div class="bar"><button class="go2" data-steam="1">Entrar con Steam</button></div>'
      : !mio ? d.e.length >= t.ins ? "<p>Ya están todos los equipos. Entra a uno que tenga sitio.</p>" : '<p>Entra a un equipo con sitio o crea el tuyo.</p><form id="eqnuevo"><label>Nombre de tu equipo<input name="n" required minlength="2" maxlength="24" autocomplete="off"></label><button>Crear equipo</button></form>'
      : yoM[2] ? "<p><b>Ya estás inscrito.</b> Si sales del equipo, tu pase vuelve a ti.</p>"
      : mios ? `<p>Tienes ${mios === 1 ? "1 pase" : `${mios} pases`}.</p><div class="bar"><button class="go2" data-eqp="1">Usar mi pase</button></div>`
      : `<p>Te falta el pase. Cuesta ${mon(precio())} y tarda unos 15 minutos en llegar.</p><div class="bar"><button class="go2" data-v="tienda" data-irpase="1">Comprar mi pase</button></div>`;
    return `<section class="tor" data-ins="${t.id}"><div class="cab"><div><h2>${esc(t.n)}</h2><span class="dim">${FORMATO[t.f]}. Mejor de ${t.b}. ${linea(t)}.</span></div><button data-tver="">Volver</button><button data-tfec="${t.id}">Cambiar fecha</button><button data-tdel="${t.id}">Borrar</button></div>
${premioPase(t)}<div class="insme">${yoTxt}</div><p id="insmsg" role="status"></p>
${staff() ? `<div class="bar"><button data-sortear="${t.id}" ${ya < minimo(t) ? "disabled" : ""}>Cerrar inscripción y sortear</button></div><p class="dim">Hay ${ya} equipos completos con sus cinco pases. Hacen falta ${minimo(t)}. Los demás no entran al sorteo y recuperan sus pases.</p>` : ""}
<h3>Equipos</h3>${d.e.length ? `<ul class="eqs">${d.e.map(equipo).join("")}</ul>` : "<p>Todavía no hay equipos. Crea el primero.</p>"}</section>`;
  }
  torneoHtml = t => t.ins ? inscHtml(t) : th0(t);
  const linea = t => t.ins ? `Inscripción abierta: ${de(t.id).e.length} de ${t.ins} equipos` : null;
  const regalo = id => `<h2>Regalar un pase</h2><p class="dim">El jugador entra gratis a un campeonato. Estos pases no suman al premio.</p><form class="admf" id="fpase">${id}<label>Cuántos<select name="n">${[1, 2, 3, 4, 5].map(n => `<option>${n}</option>`).join("")}</select></label><button>Regalar</button></form>`;

  // Lo que estás escribiendo no se borra cuando otro equipo cambia.
  const draw0 = draw;
  draw = function () {
    const i = document.querySelector("#eqnuevo [name=n]"), v = i?.value, f = i && document.activeElement === i, m = $("insmsg")?.textContent;
    draw0();
    const j = document.querySelector("#eqnuevo [name=n]"); if (j && v) j.value = v; if (j && f) j.focus(); if (m && $("insmsg")) $("insmsg").textContent = m;
  };
  const say0 = say;
  say = t => { say0(t); if ($("insmsg")) $("insmsg").textContent = t; };

  // ---------- crear ----------
  const abre0 = abreForm, quien0 = pintaQuien, cuenta0 = cuenta, conPase = () => formulario?.elements.u.value === "i";
  abreForm = function () {
    abre0();
    formulario.elements.u.insertAdjacentHTML("beforeend", '<option value="i">Equipos que se inscriben con pase</option>');
    formulario.elements.u.closest("label").insertAdjacentHTML("afterend", '<label hidden>Máximo de equipos<select name="max"><option>4</option><option>8</option><option selected>16</option><option>32</option></select></label>');
  };
  pintaQuien = function () {
    const x = formulario.elements, p = conPase(); if (!p) quien0();
    for (const k of ["real", "cuota", "s"]) if (x[k]) x[k].closest("label").hidden = p; if (x.max) x.max.closest("label").hidden = !p;
    formulario.querySelector("fieldset").hidden = p; if (p) formulario.querySelector("[role=status]").textContent = "";
  };
  cuenta = function () {
    if (!conPase()) return cuenta0();
    const x = formulario.elements, t = {pct: Math.min(50, Math.max(0, +x.pct.value || 0)), rep: (x.rep.value.match(/\d+/g) || []).map(Number)};
    formulario.querySelector("#cuenta").textContent = t.rep.length !== 3 ? "" : `Cada jugador entra con un pase de ${mon(precio())}. Con ${x.max.value} equipos completos, los premios son ${bolsa(t, x.max.value * 5).map(n => n.toLocaleString("es")).join(", ")}.`;
  };
  document.addEventListener("submit", e => {
    if (e.target === formulario && conPase()) {
      e.preventDefault(); e.stopImmediatePropagation();
      const x = formulario.elements, di = t => { formulario.querySelector("[role=status]").textContent = t; }, rep = (x.rep.value.match(/\d+/g) || []).map(Number), ini = Date.parse(x.ini.value);
      if (rep.length !== 3 || rep[0] + rep[1] + rep[2] !== 100) return di("El reparto lleva tres números que sumen 100.");
      if (!ini) return di("Pon la fecha y la hora del campeonato.");
      if (x.f.value === "li" && +x.max.value > 16) return di("La liga admite 16 como máximo, porque todos juegan contra todos.");
      const id = crypto.randomUUID().slice(0, 8), v = {n: censor(x.n.value.trim()), u: "g", f: x.f.value, b: +x.b.value, real: true, at: Date.now(), parts: [], ins: +x.max.value, ini, cada: Math.min(168, Math.max(1, +x.cada.value || 3)), pct: Math.min(50, Math.max(0, +x.pct.value || 0)), rep};
      if (!torneoOk(v)) return di("Escribe un nombre para el torneo.");
      L.manda({k: "tor", c: "t:" + id, v}); formulario = null; abierto = id; draw();
    }
    if (e.target.id === "eqnuevo") { e.preventDefault(); const n = censor(e.target.elements.n.value.trim()); if (n.length > 1) { say(""); L.manda({k: "eq", t: abierto, q: "crea", n}); } }
    if (e.target.id === "fpase") { e.preventDefault(); const id = parseId(e.target.elements.id.value); if (!idOk(id)) return say("Ese ID no es válido. Copia el número de su perfil de Dota."); document.activeElement?.blur(); L.manda({k: "pg", id, n: +e.target.elements.n.value}); }
  }, true);
  document.addEventListener("click", async e => {
    const d = e.target.closest?.("button")?.dataset; if (!d) return;
    const eq = o => { say(""); L.manda({k: "eq", t: abierto, ...o}); };
    if (d.eqe) eq({q: "entra", e: d.eqe});
    if (d.eqs) dialogo.si("¿Salir de tu equipo? Si usaste tu pase, vuelve a ti.").then(v => { if (v) eq({q: "sale"}); });
    if (d.eqx) eq({q: "saca", id: +d.eqx});
    if (d.eqb) dialogo.si("¿Borrar este equipo? Sus jugadores recuperan los pases.").then(v => { if (v) eq({q: "borra", e: d.eqb}); });
    if (d.eqp) eq({q: "pase"});
    if (d.sortear) {
      const t = listaTorneos().find(x => x.id === d.sortear), l = t ? listos(t.id) : [];
      if (!t || l.length < minimo(t) || !await dialogo.si(`¿Cerrar la inscripción y sortear ${l.length} equipos? No se puede abrir otra vez.`)) return;
      const niv = new Map(rankAll().map(p => [p.id, p.power])), {id, ins, ...v} = t;
      const parts = l.map(x => ({n: x[1], p: Math.round(x[3].reduce((a, m) => a + (niv.get(m[0]) ?? 50), 0) / 5), m: x[3].map(m => m[0])}));
      say(""); L.manda({k: "tor", c: "t:" + id, v: {...v, pase: 1, parts: sortea(parts, v.f, true)}});
    }
    if (d.pagar) {
      const t = listaTorneos().find(x => x.id === d.pagar), p = t && calcula(t.id, t).podio; if (!p) return;
      dialogo.si(`¿Pagar los premios? ${p.map((i, n) => i === undefined || i === null ? "" : `${LUGAR[n]}: ${t.parts[i].n}. `).join("")}No se puede deshacer.`).then(v => { if (v) L.manda({k: "podio", t: t.id, v: p.map(i => i ?? null)}); });
    }
    if (d.irpase) setTimeout(() => document.querySelector('[data-ecom="pase"]')?.closest("li").scrollIntoView({block: "center"}), 60);
    if (d.eune) uneWallet();
  });
  document.addEventListener("change", e => { if (formulario?.contains(e.target)) cuenta(); });

  // ---------- pases y wallet ----------
  Object.assign(L.LLEGA, {
    pases(d) { mios = d.n || 0; wallet = d.w || ""; if (view === "cup" && data) draw(); M?.pinta?.(); une(); },
    listo() { say("Listo. El pase ya es suyo."); }
  });
  const hola0 = L.LLEGA.hola;
  L.LLEGA.hola = d => { hola0(d); L.manda({k: "mp"}); };
  async function uneWallet() {
    const W = M?.W, id = miId(); if (!W || !id || uniendo === W) return; uniendo = W;
    try { L.manda({k: "wal", ...await M.firma(id)}); } catch (e) { uniendo = ""; }
  }
  // La primera wallet se une sola. Para cambiar de wallet hay que pedirlo, porque las monedas de la otra se quedan allá.
  const une = () => { if (M?.E?.auto && sala && wallet === "" && M.W && M.propia && miId() && !M.E.jug[miId()]) uneWallet(); };
  setInterval(une, 4000);
  window.pases = {linea, regalo, get wallet() { return wallet; }, get n() { return mios; }};
  if (sala) L.manda({k: "mp"});
  L.trae(); if (data) draw();
})();
