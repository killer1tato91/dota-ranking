// La liga de la semana: tu grupo, cuánto te falta para subir y quién ganó la anterior. La lleva el servidor (servidor/liga.js).
(() => {
  "use strict";
  document.head.insertAdjacentHTML("beforeend", `<style>
#lg td:nth-child(2){text-align:left;font-weight:700;overflow-wrap:anywhere}#lg th:nth-child(2){text-align:left}#lg td:first-child{width:52px;color:var(--dim)}#lg td,#lg th{padding:9px 6px}
#lg tr.yo td{background:var(--gold);color:var(--ink)}#lg .zona td{text-align:left;font-size:14px;font-weight:700;padding:5px 6px;border:0}#lg .zona.s td{color:#8fd6b4}#lg .zona.b td{color:#ff9d80}
#lgyo{background:var(--panel);border-radius:12px;padding:14px;margin:0 0 16px}#lgyo p:last-child{margin:0}#lgyo .num{font-size:34px;margin-bottom:6px}
.copa{display:inline-flex;align-items:center;gap:3px;margin-left:7px;color:var(--gold);font-size:14px;font-weight:700;vertical-align:1px}.copa svg{width:16px;height:16px}#lg .yo .copa{color:var(--ink)}.c .copa{color:#7a4a08}
</style>`);
  const orden = Object.entries(VIEWS); orden.forEach(([k]) => delete VIEWS[k]);
  orden.forEach(([k, t]) => { VIEWS[k] = t; if (k === "todos") { VIEWS.liga = "Liga"; VIEWS.equipo = "Buscar equipo"; } });
  let r = null, de = -1, estado = "", cuando = 0;
  const miId = () => window.perfil?.mio?.() ? yo.id : 0, num = n => Number(n).toLocaleString("es");
  const copa = n => n > 0 ? `<span class="copa" title="Semanas ganadas en la liga"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2 6L7 11L12 3L17 11L22 6L20 20H4Z"/></svg>${n > 1 ? n : ""}</span>` : "";
  async function trae() {
    const id = miId(); estado = "carga"; if (de !== id) { r = null; de = id; } pinta();
    try {
      const x = await fetch(`https://miescuadra.com/api/liga?id=${id}`, {cache: "no-store", signal: AbortSignal.timeout(15000)}), d = await x.json();
      if (id !== miId()) return; if (!x.ok || !Array.isArray(d.filas)) throw 0; r = d; estado = "";
    } catch (e) { estado = "falla"; }
    cuando = Date.now(); pinta();
  }
  const pts = n => n === 1 ? "1 punto" : `${num(n)} puntos`;
  function mio() {
    if (!miId()) return '<p>Entra con Steam para competir esta semana.</p><p><button data-steam="1">Entrar con Steam</button></p>';
    const i = r.filas.findIndex(f => f[0] === miId()), f = r.filas[i]; if (!f) return "<p>Todavía no estás en un grupo. Vuelve en unos minutos.</p>";
    const a = r.filas[i - 1], p = data?.players.find(x => x.id === f[0]), s = p && deLiga(p.m, Date.now() / 1000), faltan = s && s[0] === r.sem ? s[1] - f[3] : 0;
    return `<p class="num">${f[2] ? `Vas en el puesto ${i + 1} con ${pts(f[2])}` : "Todavía no tienes puntos"}</p>${f[2] && a ? `<p>Te ${a[2] - f[2] + 1 === 1 ? "falta 1 punto" : `faltan ${a[2] - f[2] + 1} puntos`} para pasar a ${esc(censor(a[1]))}.</p>` : ""}<p class="dim">Llevas ${f[3]} de 20 partidas contadas.${faltan > 0 ? ` ${faltan === 1 ? "Falta contar 1 partida" : `Faltan por contar ${faltan} partidas`}. Se cuentan cada hora.` : ""}</p>`;
  }
  function pasada() {
    const u = r.ult?.[0] === r.sem - 1 ? r.ult : null, m = u && (u[3] > 0 ? " Subiste de grupo." : u[3] < 0 ? " Bajaste de grupo." : "");
    return !u && !r.antes.length ? "" : `<h2>La semana pasada</h2>${u ? `<p>Quedaste en el puesto ${u[1]} de ${u[4]} con ${pts(u[2])}.${m}</p>` : ""}${r.antes.length ? `<table>${r.antes.map((x, i) => `<tr><td>${["1er lugar", "2do lugar", "3er lugar"][i]}: ${esc(censor(x[1]))}</td><td>${pts(x[2])}</td></tr>`).join("")}</table>` : ""}`;
  }
  function pinta() {
    if (view !== "liga") return; const v = $("view");
    if (!r) { v.innerHTML = `<h2>Liga de la semana</h2><p>${estado === "falla" ? 'No se pudo cargar la liga.</p><p><button data-lg="1">Intentar otra vez</button>' : "Cargando…"}</p>`; return; }
    const n = r.filas.length, id = miId(), fin = new Date(r.fin).toLocaleString("es", {weekday: "long", hour: "numeric", minute: "2-digit"});
    v.innerHTML = `<h2>Liga de la semana</h2><p>${r.cierra ? "La semana cerró. Se están contando las últimas partidas y pronto salen los grupos nuevos." : `Cierra el ${fin}. Después todos empiezan de cero.`}${r.grupos > 1 ? ` ${r.estoy ? "Estás en el" : "Este es el"} grupo ${r.grupo} de ${r.grupos}.` : ""}</p><div id="lgyo">${mio()}</div>
<table id="lg"><tr><th>Puesto</th><th>Jugador</th><th>Puntos</th><th>Victorias</th></tr>${r.filas.map((f, i) => `${r.sube && !i ? `<tr class="zona s"><td colspan="4">Los ${r.sube} primeros suben de grupo</td></tr>` : ""}${r.baja && i === n - r.baja ? `<tr class="zona b"><td colspan="4">Los ${r.baja} últimos bajan de grupo</td></tr>` : ""}<tr class="${f[0] === id ? "yo" : ""}"><td>${i + 1}</td><td><span>${esc(censor(f[1]))}</span>${copa(f[5])}</td><td>${num(f[2])}</td><td>${f[3] ? `${f[4]} de ${f[3]}` : "–"}</td></tr>`).join("")}</table>
<h2>Cómo se gana</h2><table><tr><td>Victoria</td><td>3 puntos</td></tr><tr><td>Victoria en Turbo</td><td>2 puntos</td></tr><tr><td>KDA de 3 o mejor, ganes o pierdas</td><td>1 punto más</td></tr></table>
<p class="dim" style="margin-top:10px">Cuentan tus primeras 20 partidas de la semana, si duran más de 15 minutos. Así no gana quien más juega. ${r.grupos > 1 ? "Cada grupo tiene jugadores de nivel parecido." : "Cuando haya más de 30 jugadores se abren más grupos, y los primeros suben."} Quien gana su grupo lleva una corona junto a su nombre.</p>${pasada()}`;
  }
  const lista0 = drawList;
  drawList = function () {
    lista0(); if (!window.copas?.size) return;
    document.querySelectorAll("#list details[data-id] .name, #list .c .nm").forEach(e => { const c = e.closest("[data-id]")?.dataset.id || e.closest(".c")?.querySelector("[data-card]")?.dataset.card, n = copas.get(+c); if (n) e.insertAdjacentHTML("beforeend", copa(n)); });
  };
  const draw0 = draw;
  draw = function () {
    draw0(); if (view !== "liga") return;
    $("range").hidden = true; $("note").innerHTML = ""; pinta();
    if (estado !== "carga" && (de !== miId() || Date.now() - cuando > 6e4)) trae();
  };
  document.addEventListener("click", e => { if (e.target.closest?.("[data-lg]")) trae(); });
  if (data) draw();
})();
