// Recompensas: premios de verdad que se piden con ESCUDO ganado jugando. Las reglas las cumple servidor/canje.js; aquí se dibuja y se paga.
(() => {
  "use strict";
  if (!window.lobby?.LLEGA) return;
  const L = window.lobby, B = window.bolsa, T = B.T, M = window.monedas, CASA = "https://miescuadra.com", miId = () => window.perfil?.mio?.() ? yo.id : 0;
  const num = n => Number(n).toLocaleString("es"), usd = c => "$" + (c / 100).toLocaleString("en", {minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2}), dia = t => new Date(t).toLocaleDateString("es", {day: "numeric", month: "long"});
  document.head.insertAdjacentHTML("beforeend", `<style>
.rep{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;max-width:520px;margin:0 0 14px}.rep div{background:var(--panel);border-radius:12px;padding:10px 14px;border-left:4px solid var(--dim)}.rep div:first-child{border-color:var(--gold)}.rep b{display:block;font:700 28px/1.1 Grenze,Georgia,serif}.rep div:first-child b{color:var(--gold)}.rep span{display:block;font-weight:600}.rep small{color:var(--dim);font-size:14px}
#cnj .fon{background:var(--panel);border-radius:14px;padding:16px;margin:0 0 18px;max-width:640px}#cnj .fon .num{font-size:44px;color:var(--gold);margin:0 0 4px}#cnj .fon p{margin:0}#cnj .ba{height:12px;border-radius:6px;background:var(--bg);overflow:hidden;margin:12px 0 0}#cnj .ba i{display:block;height:100%;background:var(--gold)}
#cnj .mio{background:var(--panel);border-radius:14px;padding:14px;margin:0 0 12px;max-width:640px}#cnj .mio.ojo{box-shadow:inset 0 0 0 2px var(--gold)}#cnj .mio h3{margin:0 0 4px;font:700 20px/1.2 Grenze,Georgia,serif}#cnj .mio p{margin:0 0 8px}#cnj .mio .bar{margin:8px 0 0}#cnj .mio label{margin:0}#cnj .mio input{margin:4px 0 0;width:100%}
#cnj .ago{opacity:.6}#cnj ol{margin:0;padding-left:22px;max-width:62ch}#cnj li{margin:4px 0}#cnj .tien li{margin:0}#cnj .ch{display:flex;gap:10px;align-items:flex-start;margin:0 0 10px;max-width:62ch}#cnj .ch input{width:20px;height:20px;margin:3px 0 0;flex:none}
#cnj .ed{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;background:var(--panel);border-radius:14px;padding:14px;margin:0 0 10px;max-width:none}#cnj .ed label{margin:0;min-width:0}#cnj .ed input:not([type=checkbox]){width:100%;margin:4px 0 0;min-width:0}#cnj .ed .an{grid-column:1/-1}
</style>`);
  Object.assign(L.AVISO, {"pr-edad": "Los premios son para mayores de 18 años. Marca la casilla para pedirlo.", "pr-agotado": "Ese premio ya no está disponible.", "pr-ya": "Ya tienes un premio pedido. Termina ese primero.", "pr-mes": "Ya recibiste un premio. Puedes pedir otro 30 días después.", "pr-partidas": "Te faltan partidas. Hacen falta 20 en los últimos 90 días.", "pr-monedas": "No te alcanza con lo que has ganado jugando.", "pr-pago": "Ese pago no corresponde a este premio.", "pr-tuyo": "Tu propio premio lo tiene que revisar otro administrador.", "pr-datos": "Revisa los datos del premio."});
  const orden = Object.entries(VIEWS); orden.forEach(([k]) => delete VIEWS[k]);
  let puesto = false; const mete = () => { VIEWS.premios = "Recompensas"; puesto = true; };
  orden.forEach(([k, t]) => { VIEWS[k] = t; if (k === "liga") mete(); }); if (!puesto) mete();

  let D = null, falla = false, cuando = 0, de = -1, msg = "", edad = false, publica = true;
  const caja = document.createElement("div"); caja.id = "cnj"; let pintado = "";
  const dice = t => { msg = t; const e = caja.querySelector("#pfmsg"); if (e) { e.textContent = t; if (t && view === "premios") e.scrollIntoView({block: "nearest"}); } };
  async function trae() {
    cuando = Date.now(); de = miId();
    if (de && sala) return L.manda({k: "prs"});
    try { const r = await fetch(CASA + "/api/premios", {cache: "no-store", signal: AbortSignal.timeout(15000)}), d = await r.json(); if (!r.ok || !Array.isArray(d.l)) throw 0; if (!D?.yo || !de) D = d; falla = false; } catch (e) { falla = !D; }
    pinta();
  }
  // ---------- pagar ----------
  // La operación firmada se guarda hasta que el servidor la confirma, por si se cierra la página a mitad.
  let guardada = readJson("dota-canje", null), vez = 0;
  const avisaPago = () => { if (guardada?.c && guardada.sig) L.manda({k: "pr", q: "firma", c: guardada.c, sig: guardada.sig}); };
  const suelta = () => { guardada = null; vez = 0; keep("dota-canje", null); };
  const paga = c => {
    const x = D.m.find(y => y.id === c); if (!x || !M) return;
    if (guardada?.c === c) { dice("Comprobando tu pago…"); vez = 0; return avisaPago(); }
    const dir = caja.querySelector(`[data-dato="${c}"]`);
    if (dir) { const t = dir.value.trim(); if (!(B.DATO[x.f] || B.DATO[1]).v(t)) { dice(T("Revisa ese dato: así te enviamos el premio.", "Check that detail: we use it to send the prize.")); return dir.focus(); } L.manda({k: "pr", q: "dato", c, t}); }
    if (!M.W || M.W !== D.yo.w) return dice("Para pagar, usa en este aparato la wallet que está unida a tu cuenta. Está en Mi perfil.");
    if (M.saldo() < x.p) return dice("No te alcanza. Revisa tus monedas en Mi perfil.");
    document.activeElement?.blur();
    M.haz(async () => {
      await M.manda((S, w) => {
        const d = new Uint8Array(10); d[0] = 15; new DataView(d.buffer).setBigUint64(1, BigInt(x.p), true);
        return [new S.TransactionInstruction({programId: new S.PublicKey(M.P22), data: d, keys: [{pubkey: M.cuenta(S, M.W), isSigner: false, isWritable: true}, {pubkey: new S.PublicKey(M.E.mint), isSigner: false, isWritable: true}, {pubkey: w, isSigner: true, isWritable: false}]}), M.memo(S, "escuadra:canje:" + c)];
      }, `¿Pagar ${num(x.p)} ESCUDO por ${x.n}?`, sig => { guardada = {c, sig}; keep("dota-canje", guardada); });
      vez = 0; avisaPago(); return "Comprobando tu pago…";
    }, `Confirma en Phantom: ${x.n}…`);
  };
  Object.assign(L.LLEGA, {
    prs(d) { const antes = D?.yo; D = d; if (!antes && ["perfil", "tienda", "mercado"].includes(view) && !document.activeElement?.matches("input,select,textarea")) draw(); falla = false; const x = guardada && d.m.find(y => y.id === guardada.c); if (x && !["aprobado", "vencido"].includes(x.est)) suelta(); pinta(); },
    prf(d) {
      if (d.r === "si") { suelta(); dice("Pago recibido. Te avisamos cuando salga tu premio."); }
      if (d.r === "red") { suelta(); dice("La red no contesta. Un administrador va a revisar tu pago; no pagues otra vez."); }
      if (d.r === "espera") { if (vez++ < 12) setTimeout(avisaPago, 5000); else dice("La red está lenta. Tu pago quedó guardado: vuelve en unos minutos y toca «Comprobar mi pago»."); }
    },
    recok() { alert("Tu servidor quedó conectado. En unos minutos empieza a traer las partidas."); }
  });
  const err0 = L.LLEGA.err; L.LLEGA.err = d => { err0(d); if (view === "premios") dice(L.AVISO[d.t] || "No se pudo."); if (d.t === "pr-pago") suelta(); };
  const hola0 = L.LLEGA.hola; L.LLEGA.hola = d => { hola0(d); if (guardada) setTimeout(avisaPago, 1500); if (view === "premios" || miId()) trae(); servidor(d.rol); };

  // El dueño conecta el programa de su servidor con un enlace «#servidor=llave pública».
  let nuevo = /^#servidor=([0-9a-f]{64})$/.exec(location.hash)?.[1] || ""; if (nuevo) { history.replaceState(null, "", location.pathname); if (!miId()) setTimeout(() => { if (nuevo && !sala) alert("Entra con la cuenta de Steam del dueño y abre el enlace otra vez."); }, 6000); setTimeout(() => { if (sala) servidor(L.nivel() === 3 ? "dueno" : ""); }, 4000); }
  function servidor(rol) {
    if (!nuevo) return; const p = nuevo; nuevo = "";
    if (rol !== "dueno") return alert("Solo el dueño de la página puede conectar un servidor.");
    if (confirm("¿Conectar tu servidor para que traiga las partidas de todos? Hazlo solo si acabas de instalarlo tú.")) L.manda({k: "rec", p});
  }

  // Cuántos de tus ESCUDO sirven para premios de verdad y cuántos solo dentro de la página. Al gastar en la tienda o el mercado se van primero estos últimos.
  const premiables = hay => Math.min(hay, D.yo.sus ? D.yo.puedeS : D.yo.puede);
  window.reparto = hay => { if (!miId() || !D?.yo || !hay) return ""; const p = premiables(hay); return `<div class="rep" data-es="1"><div><b>${num(p)}</b><span>${T("Para premios", "For prizes")}</span><small>${D.yo.sus ? T("Ganados jugando con la suscripción", "Earned by playing while subscribed") : T("Ganados jugando", "Earned by playing")}</small></div><div><b>${num(hay - p)}</b><span>${T("Para la página", "For the page")}</span><small>${T("Tienda, Mercado y enviar. Se gastan primero.", "Shop, Market and sending. Spent first.")}</small></div></div>`; };
  // Si la sala saludó antes de que cargara este archivo, se pide después.
  [2500, 7000].forEach(t => setTimeout(() => { if (miId() && sala && !D?.yo) trae(); }, t));
  // ---------- pantalla ----------
  const EST = {pedido: "En revisión. Todavía no pagas nada.", pagado: "Pagado. Estamos preparando tu premio.", entregado: "Entregado.", no: "No se aprobó. No se gastó ninguna moneda.", vencido: "Se pasó el plazo de 3 días para pagarlo.", devuelto: "Se canceló. Te devuelven tus monedas.", anulado: "Lo cancelaste."};
  const ficha = x => `<div class="mio ${x.est === "aprobado" ? "ojo" : ""}"><h3>${esc(x.n)}</h3><p>${x.est === "aprobado" ? x.falla ? "Un administrador está revisando tu pago. No pagues otra vez." : `<b>Aprobado.</b> Págalo antes del ${dia(x.cambio + 2592e5)}.` : EST[x.est]}</p>${x.nota ? `<p data-es="1">«${esc(censor(x.nota))}»</p>` : ""}
${x.est === "aprobado" && !x.falla ? `${x.f && guardada?.c !== x.id ? `<label>${(B.DATO[x.f] || B.DATO[1]).l}<input data-dato="${x.id}" maxlength="240" autocomplete="${(B.DATO[x.f] || B.DATO[1]).a}" placeholder="${(B.DATO[x.f] || B.DATO[1]).p}"></label>${x.f === 3 ? `<p data-es="1"><a href="https://steamcommunity.com/my/tradeoffers/privacy" target="_blank" rel="noopener">${T("Copiar mi enlace en Steam", "Copy my link on Steam")}</a></p>` : ""}<p class="dim">Solo la ven los administradores y se borra al entregarlo.</p>` : ""}<div class="bar"><button class="go2" data-cpaga="${x.id}">${guardada?.c === x.id ? "Comprobar mi pago" : `Pagar ${num(x.p)} ESCUDO`}</button>${guardada?.c === x.id ? "" : `<button data-canula="${x.id}">Ya no lo quiero</button>`}</div>` : x.est === "pedido" ? `<div class="bar"><button data-canula="${x.id}">Cancelar</button></div>` : ""}</div>`;
  const STEAM64 = id => String(76561197960265728n + BigInt(id));
  function admin() {
    const sol = s => `<a href="https://explorer.solana.com/tx/${s}?cluster=devnet" target="_blank" rel="noopener">Ver el pago en Solana</a>`;
    return `<h2>Para administradores</h2>${D.adm.length ? D.adm.map(x => `<div class="mio ${x.est !== "aprobado" || x.falla ? "ojo" : ""}"><h3><span data-es="1">${esc(x.quien[1])}</span>: ${esc(x.n)}</h3><p>${{pedido: "Espera tu aprobación.", aprobado: x.falla ? "Dice que pagó y no se pudo comprobar solo. Míralo en Solana." : "Aprobado. Falta que pague.", pagado: "Pagó. Falta entregarlo."}[x.est]} ${num(x.p)} ESCUDO. Te cuesta ${usd(x.c)}.</p>${x.dato ? `<p data-es="1">${esc(x.dato)}</p>` : ""}<p><a href="https://steamcommunity.com/profiles/${STEAM64(x.quien[0])}" target="_blank" rel="noopener">Ver su perfil de Steam</a>${x.sig ? ` ${sol(x.sig)}` : ""}</p>${x.quien[0] === miId() ? '<p class="dim">Es tuyo: lo revisa otro administrador.</p>' : `<div class="bar">${x.est === "pedido" ? `<button class="go2" data-cadm="si" data-c="${x.id}">Aprobar</button><button data-cadm="no" data-c="${x.id}">No aprobar</button>` : x.est === "pagado" ? `<button class="go2" data-cadm="ya" data-c="${x.id}">Ya lo entregué</button><button data-cadm="devuelve" data-c="${x.id}">No lo puedo entregar</button>` : x.falla ? `<button class="go2" data-cadm="mano" data-c="${x.id}">El pago está bien</button>` : ""}</div>`}</div>`).join("") : "<p>No hay pedidos pendientes.</p>"}
<details class="note"><summary style="display:block;cursor:pointer;padding:0">Cambiar el fondo y los premios</summary>
<form class="ed" id="cfondo"><label>Fondo en dólares<input name="v" inputmode="decimal" value="${D.fondo / 100}" required></label><div class="bar" style="margin:0;align-self:end"><button>Guardar el fondo</button></div><p class="dim an" style="margin:0">Pon el total que has puesto desde el principio. Si agregas $50 a los $100, escribe 150.</p></form>
${[...D.l, {id: "", n: "", d: "", p: "", u: 1, f: 0, g: 0}].map(x => `<form class="ed" data-cpre="${x.id}"><label class="an">${x.id ? "Nombre" : "Premio nuevo"}<input name="n" maxlength="40" value="${esc(x.n)}" required></label><label class="an">Descripción<input name="d" maxlength="160" value="${esc(x.d)}"></label><label>Precio en ESCUDO<input name="p" inputmode="numeric" value="${x.p}" required></label><label>Te cuesta, en dólares<input name="c" inputmode="decimal" value="${x.id ? D.costos[x.id] / 100 : ""}" required></label><label>Unidades en total<input name="u" inputmode="numeric" value="${x.u}" required></label><label data-es="1">${T("Datos para enviarlo", "Delivery details")}<select name="f" style="width:100%;margin:4px 0 0">${[T("Ninguno", "None"), T("Dirección", "Address"), T("Correo electrónico", "Email"), T("Intercambio de Steam", "Steam trade")].map((t, i) => `<option value="${i}" ${i === x.f ? "selected" : ""}>${t}</option>`).join("")}</select></label><label data-es="1" style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="g" ${x.g ? "checked" : ""}>${T("También para gratis", "Also for free users")}</label><div class="bar an" style="margin:0"><button>${x.id ? "Guardar" : "Agregar premio"}</button>${x.id ? `<button type="button" data-cquita="${x.id}">Quitar</button>` : ""}</div></form>`).join("")}</details>`;
  }
  function html() {
    if (!D) return `<h2>Recompensas</h2><p>${falla ? 'No se pudieron cargar los premios.</p><p><button data-cotra="1">Intentar otra vez</button>' : "Cargando…"}</p>`;
    const y = miId() ? D.yo : null, vivo = D.m?.find(x => ["pedido", "aprobado", "pagado"].includes(x.est)), hayG = y ? Math.min(y.saldo, y.puede) : 0, hayS = y?.sus ? Math.min(y.saldo, y.puedeS) : 0;
    const boton = x => { const hay = x.g ? hayG : hayS; return !x.q ? '<span class="dim">Agotado</span>' : !miId() || !y ? "" : !x.g && !y.sus ? `<span class="solo" data-es="1">${T("Solo suscriptores", "Subscribers only")}</span>` : hay < x.p ? `<button disabled>Te faltan ${num(x.p - hay)}</button>` : `<button class="go2" data-cpide="${x.id}" ${vivo || y.partidas < D.min ? "disabled" : ""}>Pedir</button>`; };
    return `<h2>Recompensas</h2><div class="fon"><p class="num">${usd(D.libre)}</p><p>quedan en premios, de un fondo de ${usd(D.fondo)}.</p><p class="dim" data-es="1">${T("$35 están apartados para la primera Arcana.", "$35 are set aside for the first Arcana.")}</p><div class="ba"><i style="width:${D.fondo ? D.libre / D.fondo * 100 : 0}%"></i></div></div>
<p>Juega Dota, gana ESCUDO y cámbialo por premios de verdad.</p>${B.html(D)}${!miId() ? '<p><button class="go2" data-steam="1">Entrar con Steam</button></p>' : !y ? "<p>Conectando…</p>" : !y.w ? '<p>Para ganar ESCUDO, primero crea tu wallet.</p><p><button data-v="perfil">Ir a Mi perfil</button></p>' : `${window.reparto(y.saldo) || "<p>Todavía no tienes ESCUDO.</p>"}<p>Para premios cuentan solo los que ganaste jugando.${y.sus ? ` <span data-es="1">${T(`Para los premios de suscriptor tienes ${num(hayS)}: los que ganaste desde que te suscribiste.`, `For subscriber prizes you have ${num(hayS)}: what you earned since you subscribed.`)}</span>` : ""}${y.partidas < D.min ? ` Llevas ${y.partidas} de las ${D.min} partidas que hacen falta en los últimos 90 días.` : ""}</p>`}
${D.m?.length ? `<h2>Mis premios</h2>${D.m.filter((x, i) => i < 5 || x === vivo).map(ficha).join("")}` : ""}
<h2>Premios</h2><p data-es="1">${T("Los objetos de Dota los puede pedir cualquiera. Los demás premios son para suscriptores.", "Anyone can request the Dota items. The other prizes are for subscribers.")}</p>${y?.w && !vivo ? `<label class="ch"><input type="checkbox" id="cedad" ${edad ? "checked" : ""}><span>Tengo 18 años o más.</span></label><label class="ch"><input type="checkbox" id="cver" ${publica ? "checked" : ""}><span>Mi nombre puede salir en la lista de premios entregados.</span></label>` : ""}
${D.l.length ? `<ul class="tien">${[...D.l].sort((a, b) => (b.g || 0) - (a.g || 0)).map(x => `<li class="${x.q ? "" : "ago"}"><h3>${esc(x.n)}</h3><p>${esc(x.d)}</p><p class="dim">${x.q === 1 ? "Queda 1" : x.q ? `Quedan ${x.q}` : ""}${x.g && x.q ? ` <span data-es="1">${T("este mes, para todos", "this month, for everyone")}</span>` : ""}</p><div class="pre"><b>${num(x.p)} ESCUDO</b>${boton(x)}</div></li>`).join("")}</ul>` : "<p>Todavía no hay premios.</p>"}
<h2>Cómo funciona</h2><ol><li>Pides un premio. Todavía no gastas nada.</li><li>Un administrador revisa que tus partidas sean de verdad.</li><li>Si se aprueba, tienes 3 días para pagarlo con tus ESCUDO.</li><li>Te lo enviamos y sale en la lista de entregados.</li></ol>
<details class="note"><summary style="display:block;cursor:pointer;padding:0">Reglas</summary><ul><li data-es="1">${T("Los objetos de Dota son para todos, gratis, con un tope de $5 al mes entre todos. Las tarjetas, la Arcana y los demás premios son para suscriptores.", "Dota items are free for everyone, up to $5 a month in total. Cards, the Arcana and the other prizes are for subscribers.")}</li><li data-es="1">${T("Para los premios de suscriptor cuentan los ESCUDO ganados con la suscripción activa.", "Subscriber prizes count ESCUDO earned while subscribed.")}</li><li>No es un sorteo. El precio es fijo y se entrega mientras queden unidades y fondo.</li><li>Para mayores de 18 años, donde la ley lo permita.</li><li>Un premio por persona cada 30 días.</li><li>Hacen falta 20 partidas en los últimos 90 días.</li><li>Los ESCUDO que te envían otros no cuentan para premios.</li><li>ESCUDO no se vende ni se cambia por dinero.</li><li>Quien use varias cuentas, bots o partidas arregladas se queda sin premio.</li><li>Valve y Steam no patrocinan ni organizan estos premios.</li></ul></details>
<h2>Premios entregados</h2>${D.dados.length ? D.dados.map(x => `<div class="n"><p><b data-es="1">${x[0] ? esc(censor(x[0])) : "—"}</b> ${esc(x[1])}</p><span class="dim">${dia(x[2])}</span></div>`).join("") : "<p>Todavía ninguno. El primero puede ser el tuyo.</p>"}
${B.adm(D)}${D.adm ? admin() : ""}`;
  }
  function pinta(ya) {
    if (view !== "premios") return; if (caja.parentNode !== $("view")) $("view").replaceChildren(caja);
    const h = html(); if (h === pintado) return;
    if (!ya && pintado && caja.contains(document.activeElement) && document.activeElement.matches("input:not([type=checkbox])")) return;
    const ab = [...caja.querySelectorAll("details")].map(x => x.open), dir = Object.fromEntries([...caja.querySelectorAll("[data-dato]")].map(x => [x.dataset.dato, x.value]));
    caja.innerHTML = '<p id="pfmsg" role="status"></p>' + h; pintado = h; caja.querySelector("#pfmsg").textContent = msg;
    caja.querySelectorAll("details").forEach((x, i) => { if (ab[i]) x.open = true; }); caja.querySelectorAll("[data-dato]").forEach(x => { if (dir[x.dataset.dato]) x.value = dir[x.dataset.dato]; });
  }
  const draw0 = draw;
  draw = function () { draw0(); if (view !== "premios") { msg = ""; return; } $("range").hidden = true; $("note").innerHTML = ""; pinta(); if (de !== miId() || Date.now() - cuando > 6e4) trae(); };
  setInterval(() => { if (!document.hidden && view === "premios" && Date.now() - cuando > 6e4) trae(); }, 15e3);
  document.addEventListener("change", e => { if (e.target.id === "cedad") { edad = e.target.checked; if (edad) dice(""); } if (e.target.id === "cver") publica = e.target.checked; });
  const cent = t => Math.round(parseFloat(String(t).replace(",", ".").replace("$", "")) * 100), ent = t => +String(t).replace(/[.,\s]/g, "");
  document.addEventListener("submit", e => {
    const f = e.target; if (!caja.contains(f)) return; e.preventDefault(); document.activeElement?.blur(); const x = f.elements;
    if (f.id === "cfondo") L.manda({k: "pa", q: "fondo", v: cent(x.v.value)});
    else if ("cpre" in f.dataset) L.manda({k: "pa", q: "premio", id: f.dataset.cpre, v: {n: x.n.value, d: x.d.value, p: ent(x.p.value), c: cent(x.c.value), u: ent(x.u.value), f: +x.f.value, g: x.g.checked}});
  });
  document.addEventListener("click", e => {
    const b = e.target.closest?.("#cnj button"), d = b?.dataset; if (!d) return;
    if (d.cotra) trae();
    if (d.cpide) { if (!edad) return dice(L.AVISO["pr-edad"]); const x = D.l.find(y => y.id === d.cpide); if (x && confirm(`¿Pedir ${x.n}? Todavía no pagas nada.`)) { L.manda({k: "pr", q: "pide", id: x.id, mayor: true, ver: publica}); dice("Pedido enviado. Te avisamos cuando lo revisen."); } }
    if (d.cpaga) paga(d.cpaga);
    if (d.canula && confirm("¿Cancelar este pedido?")) L.manda({k: "pr", q: "anula", c: d.canula});
    if (d.cquita && confirm("¿Quitar este premio de la lista?")) L.manda({k: "pa", q: "premio", id: d.cquita, v: null});
    if (d.cadm) {
      const x = D.adm.find(y => y.id === d.c); if (!x) return; let t = "";
      if (d.cadm === "no" || d.cadm === "devuelve") { t = prompt(d.cadm === "no" ? "¿Por qué no se aprueba? Lo va a leer el jugador." : `¿Qué pasó? Lo va a leer el jugador. Después envíale sus ${num(x.p)} ESCUDO desde Mi perfil.`); if (t === null) return; }
      if (d.cadm === "ya" && !confirm("¿Ya se lo enviaste?") || d.cadm === "mano" && !confirm("¿Viste en Solana que quemó las monedas de este premio?")) return;
      L.manda({k: "pa", q: d.cadm, c: d.c, t});
    }
  });
  if (data) draw();
})();
