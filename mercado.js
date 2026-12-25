// Mercado: objetos que salen en cofres, y cómo se venden y se usan. Todo se firma con la wallet del dueño.
{
  const M = window.monedas, num = x => Number.isFinite(x) && x >= 0, id10 = x => /^\d{1,10}$/.test(x);
  const MAR = {hielo: ["Marco de hielo", "#9fdcff", "Raro"], fuego: ["Marco de fuego", "#ff8a4c", "Muy raro"], arcana: ["Marco Arcana", "#c58bff", "El más raro"]};
  const marco = c => `<path d="M6 6H42V42H6Z" fill="none" stroke="${c}" stroke-width="6"/><path d="M24 12L31 24L24 36L17 24Z" fill="${c}"/>`;
  let nomO = t => MAR[t]?.[0] || M.TD[t]?.[0], dibO = t => M.dib(MAR[t] ? marco(MAR[t][1]) : M.TD[t][3]);
  let desc = t => MAR[t] ? "Para siempre. Lo ven todos en tu carta. Solo sale en cofres." : M.TD[t][2];
  const f = n => (+n).toLocaleString("es"), T2 = (es, en) => window.idioma?.en ? en : es;
  // Cada objeto tiene su precio máximo, y lo comprado no se revende hasta pasados unos días.
  const tope = (D, t) => num(D.m.maximo?.[t]) ? D.m.maximo[t] : D.m.max, libre = (D, o) => o.mk ? (o.mk + (num(D.m.espera) ? D.m.espera : 0)) * 1000 : 0;
  // Las cartas (cartas.js) se suman aquí: pon() cambia cómo se nombran y se dibujan los objetos en toda la página.
  window.objetos = {pon(o) { ({nomO, dibO, desc} = o); Object.assign(window.objetos, o); }, nomO, dibO, desc, raro: t => MAR[t] ? ["", "Raro", "Muy raro", "El más raro"][["", "hielo", "fuego", "arcana"].indexOf(t)] : ["courier", "rapier", "titulo"].includes(t) ? "Poco común" : "Común"};
  VIEWS.mercado = "Mercado";
  document.head.insertAdjacentHTML("beforeend", `<style>
details.mhielo,.c.mhielo{outline:3px solid #9fdcff;outline-offset:-3px;box-shadow:0 0 16px #6cc6ff!important}
details.mfuego,.c.mfuego{outline:3px solid #ff8a4c;outline-offset:-3px;box-shadow:0 0 18px #ff5a1f!important}
details.marcana,.c.marcana{outline:4px double #c58bff;outline-offset:-4px;box-shadow:0 0 22px #a24bff!important}
#merc .tien form{margin:0;padding:0;border:0;background:none;display:flex;gap:8px;align-items:center}#merc .tien input{margin:0;min-width:0;width:100%}#merc .tien .pre{flex-wrap:wrap}
#merc .barra{height:10px;border-radius:6px;background:var(--panel);max-width:420px;overflow:hidden;margin:0 0 12px}#merc .barra i{display:block;height:100%;background:var(--gold)}
#merc .cuad{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:0 24px;max-width:760px}
#merc table{max-width:420px}#merc td{font:500 18px/1.3 Grenze,Georgia,serif;color:var(--text);padding:6px 0}#merc td:last-child{text-align:right}
</style>`);
  // ---------- datos ----------
  const lee = () => {
    const d = readJson("dota-escudo", {}), m = d.mercado;
    const vale = m && num(m.comision?.gratis) && num(m.comision?.sus) && num(m.min) && num(m.max) && num(m.victorias) && num(m.semana) && m.cofre && typeof m.cofre === "object";
    if (!vale) return null;
    return {m, jug: d.jugadores || {}, sus: d.sus || {},
      inv: (Array.isArray(d.inv) ? d.inv : []).filter(o => Array.isArray(o) && Number.isInteger(o[0]) && nomO(o[1]) && id10(o[2]) && num(o[3])).map(([n, t, de, v, p, c, por, mk, ed]) => ({n, t, de: +de, v, p: !!p, c: +c || 0, por, mk: +mk || 0, ed: +ed || 0})),
      ventas: (Array.isArray(d.historial) ? d.historial : []).filter(h => h?.item === "venta" && h.r === "hecho" && nomO(h.o) && id10(h.de) && id10(h.a) && num(h.n) && num(h.t)).slice(0, 10)};
  };
  const nom = id => all().find(p => p[0] === +id)?.[1] || "Jugador " + id;
  const yoId = () => window.perfil?.mio?.() ? readJson("dota-dueno", {}).id : 0;
  // Lo que ya firmaste y el servidor todavía no ha leído.
  const viaja = new Map(readJson("dota-viaja", []).filter(x => Array.isArray(x) && Date.now() - x[1]?.t < 18e5));
  const firma = o => o ? [o.de, o.v, o.p ? 1 : 0].join() : "";
  const marca = (n, o) => { viaja.set(n, {t: Date.now(), f: firma(o)}); keep("dota-viaja", [...viaja]); };
  const enCamino = o => { const x = viaja.get(o.n); if (!x) return false; if (x.f !== firma(o) || Date.now() - x.t > 18e5) { viaja.delete(o.n); keep("dota-viaja", [...viaja]); return false; } return true; };

  // ---------- firmar ----------
  const orden = (n, texto, pregunta, listo) => {
    const o = lee()?.inv.find(x => x.n === n); if (!o) return;
    return M.haz(async () => {
      const bien = await M.manda((S, w) => {
        const K = (k, s, e) => ({pubkey: new S.PublicKey(k), isSigner: s, isWritable: e}), d = new Uint8Array(10); d[0] = 15;
        return [new S.TransactionInstruction({programId: new S.PublicKey(M.ATA), data: Uint8Array.of(1), keys: [K(M.W, true, true), K(M.cuenta(S, M.W), false, true), K(M.W, false, false), K(M.E.mint, false, false), K(S.SystemProgram.programId, false, false), K(M.P22, false, false)]}),
          new S.TransactionInstruction({programId: new S.PublicKey(M.P22), data: d, keys: [K(M.cuenta(S, M.W), false, true), K(M.E.mint, false, true), K(M.W, true, false)]}), M.memo(S, "escuadra:" + texto)];
      }, pregunta);
      marca(n, o); return bien ? listo + " Se ve en unos 15 minutos." : "La red está lenta. Espera unos minutos antes de repetirlo.";
    }, "Confirma en Phantom: " + nomO(o.t) + "…").then(pinta);
  };
  const compra = n => {
    const o = lee()?.inv.find(x => x.n === n); if (!o?.v) return;
    return M.haz(async () => {
      const bien = await M.manda(S => [M.cobro(S, o.v), M.memo(S, `escuadra:mercado:${n}:${o.v}`)], `¿Comprar ${nomO(o.t)} por ${f(o.v)} ESCUDO?`);
      marca(n, o); return bien ? `Compraste ${nomO(o.t)}. Llega en unos 15 minutos. Si otro se adelantó, se te devuelven las monedas.` : "La red está lenta. Mira tus monedas en un minuto antes de volver a comprar.";
    }, `Confirma en Phantom: ${nomO(o.t)}…`).then(pinta);
  };

  // ---------- pantalla ----------
  const caja = document.createElement("div"); caja.id = "merc";
  let pintado = "", filtro = "";
  function html() {
    const D = lee(), A = '<p class="aviso">Todo es con ESCUDO de prueba. No vale dinero.</p>';
    if (!D) return `<h2>Mercado</h2>${A}<p>El mercado se abre cuando el servidor se actualice.</p>`;
    const yo = yoId(), j = yo && D.jug[yo], puede = !!(j && j.w === M.W && !M.ocupa), hay = M.saldo(), sus = num(D.sus[yo]) && D.sus[yo] * 1000 > Date.now(), com = sus ? D.m.comision.sus : D.m.comision.gratis;
    const falta = !yo ? "Para comprar y vender, entra primero en Mi perfil." : !j || j.w !== M.W ? "Para comprar y vender, termina los pasos de tu wallet en Mi perfil." : "";
    const mios = D.inv.filter(o => o.de === yo).sort((a, b) => b.n - a.n), venta = D.inv.filter(o => o.v && (!filtro || o.t === filtro)).sort((a, b) => a.v - b.v), tipos = [...new Set(D.inv.filter(o => o.v).map(o => o.t))];
    const rivales = all().filter(p => p[0] !== yo).map(p => `<option value="${p[0]}">${esc(p[1])}</option>`).join(""), dis = puede ? "" : "disabled";
    const mio = o => {
      const T = M.TD[o.t], cam = enCamino(o);
      return `<li><h3 data-gr="${o.t}" data-gn="${o.n}" role="button" tabindex="0">${dibO(o.t)}${nomO(o.t)}</h3><p>${desc(o.t)}</p>${cam ? "<p><b>En camino.</b> Falta que el servidor lo lea.</p>" : o.v ? `<div class="pre"><b>En venta por ${f(o.v)}</b><button data-mret="${o.n}" ${dis}>Retirar</button></div>` : `
${T?.[4] ? `<select data-mriv="${o.n}" aria-label="Rival para ${nomO(o.t)}">${rivales}</select>` : ""}${T?.[5] ? `<select data-mop="${o.n}" aria-label="Texto para ${nomO(o.t)}">${T[5].map((x, i) => `<option value="${i}">${x}</option>`).join("")}</select>` : ""}
${window.cartas?.es(o.t) ? `<p class="dim" data-es="1">${T2("Edición", "Edition")} ${f(o.ed)}</p>` : `<button class="go2" data-musa="${o.n}" ${dis}>${MAR[o.t] ? o.p ? "Quitar el marco" : "Ponerme el marco" : "Usar"}</button>`}
${libre(D, o) > Date.now() ? `<p class="dim" data-es="1">${T2("Lo compraste. Puedes revenderlo desde el", "You bought it. You can resell it from")} ${new Date(libre(D, o)).toLocaleDateString(window.idioma?.en ? "en" : "es", {day: "numeric", month: "long"})}.</p>` : `<form data-mven="${o.n}"><input inputmode="numeric" maxlength="9" placeholder="Precio" aria-label="Precio de ${nomO(o.t)}" required ${dis}><button ${dis}>Vender</button></form><p class="dim" data-es="1">${T2("Precio máximo:", "Highest price:")} ${f(tope(D, o.t))}</p>`}`}</li>`;
    };
    const total = Object.values(D.m.cofre).reduce((a, x) => a + (num(x) ? x : 0), 0) || 1, v = j ? (j.vic || 0) % D.m.victorias : 0, s = j ? Math.min(D.m.semana, j.sem || 0) : 0;
    return `<h2>Mercado</h2>${A}<p>${falta || `Tienes ${f(hay)} ESCUDO.`}</p>${falta ? "" : window.reparto?.(hay) || ""}
<h2>En venta</h2>${tipos.length > 1 ? `<label style="display:inline-grid;gap:6px;margin-bottom:12px">Ver<select id="mfil"><option value="">Todo</option>${tipos.map(t => `<option value="${t}" ${t === filtro ? "selected" : ""}>${nomO(t)}</option>`).join("")}</select></label>` : ""}
${venta.length ? `<ul class="tien">${venta.map(o => `<li><h3 data-gr="${o.t}" data-gn="${o.n}" role="button" tabindex="0">${dibO(o.t)}${nomO(o.t)}</h3><p>${desc(o.t)}</p><p class="dim">Lo vende ${esc(nom(o.de))}</p><div class="pre"><b>${f(o.v)} ESCUDO</b>${o.de === yo ? "<span class=\"dim\">Es tuyo</span>" : enCamino(o) ? "<span class=\"dim\">En camino</span>" : `<button data-mcom="${o.n}" ${puede && hay >= o.v ? "" : "disabled"}>${puede && hay < o.v ? `Faltan ${f(o.v - hay)}` : "Comprar"}</button>`}</div></li>`).join("")}</ul>` : "<p>Todavía nadie vende nada. Los objetos salen en los cofres.</p>"}
<h2>Mis objetos</h2>${mios.length ? `<p>Los objetos se venden solo aquí. La comisión es de ${com}%: si vendes en 500, recibes ${f(500 - Math.ceil(500 * com / 100))}.${sus ? "" : ` Con la suscripción es de ${D.m.comision.sus}%.`}</p><p data-es="1">${D.m.maximo ? T2("Cada objeto tiene un precio máximo, y lo que compras no se puede revender hasta pasados 7 días. Lo que ganas vendiendo no cuenta para los premios de Recompensas: solo cuenta lo que ganas jugando.", "Every item has a highest price, and what you buy cannot be resold for 7 days. What you make by selling does not count for Rewards prizes: only what you earn by playing does.") : ""}</p><ul class="tien">${mios.map(mio).join("")}</ul>` : "<p>No tienes ninguno todavía.</p>"}
<h2>Cofres gratis</h2><p>Cuando te toca uno, sale en grande para que lo abras, y el objeto queda en Mis objetos. Nunca se pagan.</p>${window.premio ? '<p><button data-prm="1">Ver cómo se abre un cofre</button></p>' : ""}
<div class="cuad"><div><p><b>Cada ${D.m.victorias} victorias</b>${j ? `. Llevas ${v}` : ""}</p>${j ? `<div class="barra"><i style="width:${v / D.m.victorias * 100}%"></i></div>` : ""}</div><div><p><b>Cada semana, al jugar ${D.m.semana} partidas</b>, ganes o pierdas${j ? `. Llevas ${s}` : ""}</p>${j ? `<div class="barra"><i style="width:${s / D.m.semana * 100}%"></i></div>` : ""}</div></div>
<p class="dim">Con la suscripción, el cofre de la semana es doble.</p>
<details class="note"><summary style="display:block;cursor:pointer;padding:0">Qué puede salir y con qué probabilidad</summary><table>${Object.entries(D.m.cofre).filter(([t]) => nomO(t)).map(([t, p]) => `<tr><td>${nomO(t)}</td><td>${(p / total * 100).toLocaleString("es", {maximumFractionDigits: 1})}%</td></tr>`).join("")}</table></details>
<h2>Últimas ventas</h2>${D.ventas.length ? D.ventas.map(h => `<div class="n"><p><b>${esc(nom(h.de))} compró ${nomO(h.o)}</b> a ${esc(nom(h.a))} por ${f(h.n)} ESCUDO.</p><span class="dim">${ago(h.t)}</span></div>`).join("") : "<p>Todavía no hay ventas.</p>"}`;
  }
  function pinta() {
    if (view !== "mercado") return;
    if (caja.parentNode !== $("view")) $("view").replaceChildren(caja);
    const h = html(); if (h === pintado) return;
    const foco = caja.contains(document.activeElement) && document.activeElement.matches("input,select"); if (foco && pintado) return;
    const m = caja.querySelector("#pfmsg")?.textContent || "", ab = caja.querySelector("details")?.open;
    caja.innerHTML = '<p id="pfmsg" role="status"></p>' + h; pintado = h;
    caja.querySelector("#pfmsg").textContent = m; if (ab) caja.querySelector("details").open = true;
  }
  // ---------- marcos en las cartas ----------
  const usa = (x, a, op) => MAR[x.t] ? orden(x.n, `usar:${x.n}`, x.p ? "¿Quitarte el marco?" : `¿Ponerte el ${nomO(x.t).toLowerCase()}?`, x.p ? "Te quitaste el marco." : "Marco puesto.") : a && orden(x.n, `usar:${x.n}:${a}:${op}`, `¿Usar ${nomO(x.t)}${M.TD[x.t][4] ? " contra " + nom(a) : ""}? Se gasta.`, `Usaste ${nomO(x.t)}.`);
  // Para el perfil decorado (adorno.js).
  Object.assign(window.objetos, {mios: id => lee()?.inv.filter(o => o.de === id) || [], marco: id => lee()?.inv.find(o => o.de === id && o.p && MAR[o.t])?.t || "", camino: enCamino, datos: () => lee(), libre: o => { const D = lee(); return D ? libre(D, o) : 0; },
    // Devuelven un texto si algo no está bien, o la promesa de la firma.
    vende(n, v) { const D = lee(), x = D?.inv.find(o => o.n === n && o.de === yoId()), j = D?.jug[yoId()]; if (!x) return ""; if (!j || j.w !== M.W) return "Para vender, termina los pasos de tu wallet en Mi perfil."; if (!Number.isInteger(v) || v < D.m.min || v > tope(D, x.t)) return `El precio va de ${f(D.m.min)} a ${f(tope(D, x.t))}.`; return orden(n, `vender:${n}:${v}`, `¿Poner ${nomO(x.t)} en venta por ${f(v)} ESCUDO?`, `${nomO(x.t)} está en venta por ${f(v)}.`); },
    retira(n) { return M.W ? orden(n, `retirar:${n}`, "¿Retirar este objeto de la venta?", "Lo retiraste de la venta.") : ""; },
    usa(n, op) { const x = lee()?.inv.find(o => o.n === n && o.de === yoId()), j = lee()?.jug[yoId()]; if (!x) return; if (!j || j.w !== M.W) return M.dice("Termina antes los pasos de tu wallet, aquí abajo."); usa(x, yoId(), op); }});
  const marcos = raiz => {
    const D = lee(); if (!D || !raiz) return;
    const p = new Map(D.inv.filter(o => o.p && MAR[o.t]).map(o => [o.de, o.t])); if (!p.size) return;
    raiz.querySelectorAll("details[data-id], .c").forEach(el => { const t = p.get(+(el.dataset.id || el.querySelector("[data-card]")?.dataset.card)); if (t) el.classList.add("m" + t); });
  };
  const lista0 = drawList; drawList = function () { lista0(); marcos($("list")); };
  const dibuja0 = draw;
  draw = function () { dibuja0(); if (view === "mercado") $("range").hidden = true; pinta(); if (view === "perfil") marcos($("view")); };
  document.addEventListener("focusout", () => setTimeout(pinta, 300));
  setInterval(() => { if (!document.hidden) pinta(); }, 5e3);
  document.addEventListener("change", e => { if (e.target.id === "mfil") { filtro = e.target.value; e.target.blur(); pinta(); } });
  document.addEventListener("submit", e => {
    const n = +e.target.dataset?.mven; if (!n) return;
    e.preventDefault();
    const D = lee(), o = D?.inv.find(x => x.n === n), v = Number(e.target.querySelector("input").value.replace(/[.,\s]/g, ""));
    if (!o) return;
    if (!Number.isInteger(v) || v < D.m.min || v > tope(D, o.t)) return M.dice(`El precio va de ${f(D.m.min)} a ${f(tope(D, o.t))}.`), scrollTo(0, 0);
    document.activeElement?.blur(); scrollTo(0, 0);
    orden(n, `vender:${n}:${v}`, `¿Poner ${nomO(o.t)} en venta por ${f(v)} ESCUDO?`, `${nomO(o.t)} está en venta por ${f(v)}.`);
  });
  document.addEventListener("click", e => {
    const d = e.target.closest?.("#merc button")?.dataset; if (!d) return;
    const o = n => lee()?.inv.find(x => x.n === +n);
    if (d.mcom) { scrollTo(0, 0); compra(+d.mcom); }
    if (d.mret) { scrollTo(0, 0); orden(+d.mret, `retirar:${d.mret}`, "¿Retirar este objeto de la venta?", "Lo retiraste de la venta."); }
    if (d.musa) {
      const x = o(d.musa); if (!x) return; scrollTo(0, 0);
      const a = M.TD[x.t]?.[4] ? caja.querySelector(`[data-mriv="${x.n}"]`)?.value : yoId(), op = caja.querySelector(`[data-mop="${x.n}"]`)?.value || 0;
      usa(x, a, op);
    }
  });
}
if (data) draw();
