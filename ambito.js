// En la página principal, dos rankings: «Amigos», el de siempre, y «Global», todos los jugadores (servidor/ranking.js).
// En Global sale tu puesto, a cuántos superas y quién tienes delante. En Amigos, cada uno lleva también su puesto global.
(() => {
  "use strict";
  const EN = !!window.idioma?.en, T = (es, en) => EN ? en : es, K = "dota-ambito", U = "https://miescuadra.com/api/ranking", miId = () => window.perfil?.mio?.() ? yo.id : 0, num = (n, d = 0) => Number(n).toLocaleString(EN ? "en" : "es", {maximumFractionDigits: d}), med = t => t ? medal(t) : T("Sin medalla", "No medal");
  let amb = readJson(K, "a") === "g" ? "g" : "a", r = null, cerca = [], clave = "", est = "", no = 0, at = 0;
  document.head.insertAdjacentHTML("beforeend", `<style>
#amb{display:flex;gap:4px;width:fit-content;max-width:100%;margin:0 0 14px;padding:4px;border-radius:999px;background:#120918;box-shadow:inset 0 0 0 1px var(--line)}#amb button{border:0;border-radius:999px;background:none;padding:8px 22px;font:700 19px/1.1 Grenze,serif;color:var(--text)}#amb [aria-pressed=true]{background:var(--gold);color:var(--ink)}
#vrank.glob>*:not(#amb):not(#glo){display:none!important}#vrank:not(.glob)>#glo{display:none}.tools:has(~#vrank.glob:not([hidden])) #modes{display:none}
#glo .tu{position:relative;overflow:hidden;display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 26px;align-items:center;margin:0 0 16px;padding:20px 24px;border-radius:8px 28px 8px 28px;background:linear-gradient(115deg,#4a2a63,#1c1028 75%);box-shadow:inset 0 0 0 1px #f3b83f66}#glo .tu strong{font:900 clamp(46px,9vw,74px)/.9 "Grenze Gotisch",Grenze,serif;color:var(--gold);font-variant-numeric:lining-nums;text-shadow:0 0 28px #f3b83f77}#glo .tu p{margin:0 0 5px}#glo .tu .ti{font:900 27px/1.1 "Grenze Gotisch",Grenze,serif}
#glo .medi{grid-column:1/-1;height:10px;margin-top:6px;border-radius:9px;background:#120918;overflow:hidden}#glo .medi i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#b6472c,#f3b83f)}
#glo ol{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:5px}#glo li{display:grid;grid-template-columns:64px minmax(0,1fr) auto auto;gap:4px 14px;align-items:center;padding:9px 16px;border-radius:9px;background:var(--panel)}#glo li>b{font:900 25px/1 "Grenze Gotisch",Grenze,serif;font-variant-numeric:lining-nums}#glo li .n1{font-weight:700;font-size:18px;overflow-wrap:anywhere}#glo li .pt{text-align:right;font:900 25px/1 "Grenze Gotisch",Grenze,serif;font-variant-numeric:lining-nums tabular-nums}#glo li .pt small{display:block;font:500 13px/1.2 Grenze,serif;color:var(--dim)}
#glo .ac{display:flex;flex-wrap:wrap;gap:6px}#glo .ac:empty{display:none}#glo .ac button{margin:0}#glo li.t1{background:linear-gradient(90deg,#8a5a10,#3a2150 60%)}#glo li.t1>b{color:#ffd97a}#glo li.t2{background:linear-gradient(90deg,#5f6b80,#33204a 60%)}#glo li.t2>b{color:#e3ecfa}#glo li.t3{background:linear-gradient(90deg,#7a4326,#33204a 60%)}#glo li.t3>b{color:#f3b48c}#glo li.yo{box-shadow:inset 0 0 0 2px var(--gold)}
.pgl{display:inline-block;margin-left:8px;padding:0 9px;border-radius:99px;background:#120918;color:var(--gold);font-weight:700;font-size:14px;white-space:nowrap}
@media(max-width:600px){#amb{width:100%}#amb button{flex:1;padding:8px 10px}#glo .tu{padding:16px;gap:6px 16px}#glo li{grid-template-columns:44px minmax(0,1fr) auto;padding:9px 12px}#glo li .ac{grid-column:2/4}.pgl{margin-left:0;display:table}}
</style>`);
  const barra = document.createElement("div"), glo = document.createElement("div"); barra.id = "amb"; barra.dataset.es = "1"; barra.setAttribute("role", "group"); barra.setAttribute("aria-label", T("Contra quién", "Against whom")); glo.id = "glo"; glo.dataset.es = "1"; $("vrank").prepend(barra, glo);
  async function trae(mas) {
    const n = ++no, k = days + ":" + miId(); est = "carga"; if (k !== clave) { r = null; cerca = []; clave = k; } pinta();
    const pide = async (d, ids) => { const x = await fetch(`${U}?dias=${days}&desde=${d}&id=${miId()}${ids ? "&ids=" + all().map(p => p[0]).slice(0, 60).join() : ""}`, {cache: "no-store", signal: AbortSignal.timeout(15000)}), j = await x.json(); if (!x.ok || !Array.isArray(j.filas)) throw 0; return j; };
    try {
      const d = await pide(mas ? r.filas.length : 0, !mas); if (n !== no) return; const ya = new Set(mas ? r.filas.map(f => f[0]) : []);
      r = {...d, pos: mas ? r.pos : new Map(d.pos || []), filas: [...(mas ? r.filas : []), ...d.filas.filter(f => !ya.has(f[0]))]}; r.fin = d.desde + d.filas.length >= d.conPuesto;
      const p = r.yo?.puesto || 0; if (!mas) cerca = []; if (p > r.filas.length && !mas) { const de = Math.max(0, p - 4), c = await pide(de); if (n !== no) return; cerca = c.filas.slice(0, 7).map((f, i) => [de + i + 1, f]); }
      est = ""; at = Date.now();
    } catch (e) { if (n !== no) return; est = "falla"; at = Date.now(); }
    pinta(); marca();
  }
  function tuyo() {
    if (!miId()) return `<div class="tu" style="display:block"><p class="ti">${T("¿En qué puesto estás entre todos?", "Where do you rank among everyone?")}</p><p>${T("Entra con Steam y sale aquí.", "Sign in with Steam and it shows here.")}</p><p style="margin-top:10px"><button class="go2" data-steam="1">${T("Entrar con Steam", "Sign in with Steam")}</button></p></div>`;
    const y = r.yo, f = y?.fila; if (!f) return `<div class="tu" style="display:block"><p class="ti">${T("Todavía no tienes puesto", "You have no rank yet")}</p><p>${!y?.hecho ? T("Estamos contando tus partidas. Suele tardar unos minutos.", "We are counting your matches. It usually takes a few minutes.") : T(`Llevas ${y.partidas} de las ${r.minimo} partidas que hacen falta en ${r.dias} días.`, `You have ${y.partidas} of the ${r.minimo} matches needed in ${r.dias} days.`)}</p></div>`;
    const p = y.puesto, sup = r.conPuesto > 1 ? (r.conPuesto - p) / (r.conPuesto - 1) * 100 : 100, l = cerca.length ? cerca : r.filas.map((x, i) => [i + 1, x]), a = l.find(x => x[0] === p - 1)?.[1], dif = a ? Math.max(0, Math.round((a[2] - f[2]) * 10) / 10) : 0;
    return `<div class="tu"><strong>${num(p)}</strong><div><p class="ti">${T(`Tu puesto entre ${num(r.conPuesto)} jugadores`, `Your rank among ${num(r.conPuesto)} players`)}</p><p>${p === 1 ? T("Nadie te gana ahora mismo.", "Nobody beats you right now.") : p === r.conPuesto ? T("Desde aquí solo queda subir.", "The only way from here is up.") : T(`Superas al ${Math.floor(sup)}% de los jugadores.`, `You beat ${Math.floor(sup)}% of players.`)}</p><p class="dim">${esc(med(f[7]))}. ${num(f[2], 1)} ${T("puntos", "points")}.${a ? " " + (dif ? T(`Te faltan ${num(dif, 1)} para alcanzar a ${esc(censor(a[1]))}.`, `${num(dif, 1)} more to catch ${esc(censor(a[1]))}.`) : T(`Empatas en puntos con ${esc(censor(a[1]))}.`, `Tied on points with ${esc(censor(a[1]))}.`)) : ""}</p></div><div class="medi"><i style="width:${Math.max(2, Math.min(100, sup))}%"></i></div></div>`;
  }
  const fila = (p, f, y) => `<li class="${p < 4 ? "t" + p : ""} ${f[0] === y ? "yo" : ""} ${f[7] ? "cmed" : ""}"><b>${num(p)}</b><div><span class="n1" data-uid="${f[0]}">${esc(censor(f[1]))}</span>${f[0] === y ? ` ${T("(tú)", "(you)")}` : ""}<br><span class="dim">${esc(med(f[7]))}. ${T(`${f[4]} ganadas, ${f[3] - f[4]} perdidas`, `${f[4]} won, ${f[3] - f[4]} lost`)}</span></div>${window.medallas?.chica(f[7]) || ""}<span class="pt">${num(f[2], 1)}<small>${T("puntos", "points")}</small></span><div class="ac">${window.sigue?.boton(f[0]) || ""}</div></li>`;
  let antes = "";
  function pinta() {
    const h0 = `<button data-amb="a" aria-pressed="${amb === "a"}">${T("Amigos", "Friends")}</button><button data-amb="g" aria-pressed="${amb === "g"}">${T("Global", "Global")}</button>`; if (barra.dataset.h !== h0) { barra.dataset.h = h0; barra.innerHTML = h0; }
    $("vrank").classList.toggle("glob", amb === "g"); if (amb !== "g") return; const y = miId();
    const h = !r ? est === "falla" ? `<p>${T("No se pudo cargar el ranking.", "Could not load the ranking.")}</p><p><button data-agr="1">${T("Intentar otra vez", "Try again")}</button></p>` : `<p>${T("Cargando…", "Loading…")}</p>` :
      tuyo() + (cerca.length ? `<h2>${T("Los que tienes cerca", "Players near you")}</h2><ol>${cerca.map(x => fila(x[0], x[1], y)).join("")}</ol><h2>${T("Los mejores", "The best")}</h2>` : "") + (r.filas.length ? `<ol>${r.filas.map((f, i) => fila(i + 1, f, y)).join("")}</ol>` : `<p>${T("Aún no hay nadie con suficientes partidas en este periodo.", "Nobody has enough matches in this period yet.")}</p>`) +
      (r.fin || !r.filas.length ? "" : `<p><button data-agr="2" ${est === "carga" ? "disabled" : ""}>${est === "carga" ? T("Cargando…", "Loading…") : T("Ver más puestos", "Show more")}</button></p>`) + (est === "falla" ? `<p>${T("No se pudo actualizar. Inténtalo otra vez.", "Could not refresh. Try again.")}</p>` : "") +
      `<p class="dim">${T(`Cuentan las partidas de los últimos ${r.dias} días, con un mínimo de ${r.minimo}. Los puntos salen del porcentaje de victorias, y con pocas partidas valen menos.`, `Matches from the last ${r.dias} days count, with a minimum of ${r.minimo}. Points come from the win rate, and few matches are worth less.`)}</p>`;
    if (h !== antes) { antes = h; glo.innerHTML = h; }
  }
  // En la lista de amigos, el puesto de cada uno entre todos.
  function marca() {
    if (!r?.pos || clave !== days + ":" + miId()) return;
    document.querySelectorAll("#list details[data-id]").forEach(e => { const p = r.pos.get(+e.dataset.id), n = e.querySelector(".name"); let s = e.querySelector(".pgl"); if (!p || !n) return s?.remove(); if (!s) { s = document.createElement("span"); s.className = "pgl"; s.dataset.es = "1"; (n.parentNode.querySelector("br") || n).before(s); } const t = T(`Global: ${num(p)}`, `Global: ${num(p)}`); if (s.textContent !== t) s.textContent = t; });
  }
  const pon = v => { amb = v; keep(K, v); pinta(); if (v === "g" && (!r || clave !== days + ":" + miId())) trae(); };
  // La pestaña «Ranking» de antes ahora es «Global».
  delete VIEWS.todos;
  const lista0 = drawList; drawList = function () { lista0(); marca(); };
  const draw0 = draw; draw = function () { if (view === "todos") { view = "rank"; amb = "g"; keep(K, "g"); } draw0(); if (view !== "rank") return; pinta(); if (est !== "carga" && data && (clave !== days + ":" + miId() || Date.now() - at > (est === "falla" ? 3e4 : 12e4))) trae(); };
  document.addEventListener("click", e => { const d = e.target.closest?.("button")?.dataset; if (!d) return; if (d.amb) pon(d.amb); if (d.agr) trae(d.agr === "2"); });
  pinta(); window.ambito = {pon, get estado() { return {amb, est, puesto: r?.yo?.puesto, cerca: cerca.length}; }}; if (data) draw();
})();
