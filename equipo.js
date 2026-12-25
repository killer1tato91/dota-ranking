// Buscar equipo: pides gente, se abre tu canal y los demás entran con un toque. Lo reparte el servidor (servidor/equipo.js).
(() => {
  "use strict";
  if (!window.lobby?.LLEGA) return;
  const L = window.lobby, MODO = {ranked: "Ranked", normal: "Normal", turbo: "Turbo"}, miId = () => window.perfil?.mio?.() ? yo.id : 0;
  document.head.insertAdjacentHTML("beforeend", `<style>
.bus{list-style:none;margin:0;padding:0;display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr))}.bus li{background:var(--panel);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:4px}.bus li.yo{box-shadow:inset 0 0 0 2px var(--gold)}
.bus b{font-size:19px;overflow-wrap:anywhere}.bus .bar{margin:8px 0 0}#fbus fieldset{border:0;padding:0;margin:0 0 12px}#fbus legend{font-weight:700;margin-bottom:6px;padding:0}#fbus .bar{margin:0}
</style>`);
  let busca = [], gente = [], cuantos = {}, modo = readJson("dota-busco", {}).m || "ranked", roles = new Set(), pintado = "";
  const L5 = [1, 2, 3, 4, 5], mia = () => busca.find(b => b[1] === miId()), estoy = c => gente.some(g => g[0] === salaUser && g[3] === c);
  const vivas = () => busca.filter(b => Date.now() - b[6] < 72e5 && (cuantos[b[0]] || 0) < 5);
  const carta = b => {
    const l = gente.filter(g => g[3] === b[0]), aqui = estoy(b[0]), n = cuantos[b[0]] || 0;
    return `<li class="${aqui ? "yo" : ""}"><b>${esc(censor(b[2]))}</b><span>${MODO[b[3]]}</span>${b[5] ? `<span>${medal(b[5])}</span>` : ""}<span>${n} de 5</span>${b[4].length ? `<span>Busca: ${b[4].map(r => POS[r]).join(", ")}</span>` : ""}${l.length > 1 ? `<span class="dim">${l.map(g => esc(censor(g[2]))).join(", ")}</span>` : ""}<span class="dim">${ago(b[6] / 1000)}</span>
<div class="bar">${aqui ? '<button data-bab="1" class="go2">Abrir el canal</button>' : `<button data-bun="${esc(b[0])}" class="go2">Unirme</button>`}${b[1] === miId() || L.nivel() ? `<button data-bno="${esc(b[0])}">Dejar de buscar</button>` : ""}</div></li>`;
  };
  function html() {
    const cab = "<h2>Buscar equipo</h2>";
    if (!miId()) return `${cab}<p>Entra con Steam para ver quién busca gente y para pedirla tú.</p><p><button class="go2" data-steam="1">Entrar con Steam</button></p>`;
    if (!sala) return `${cab}<p>Conectando…</p>`;
    const v = vivas();
    return `${cab}<p>No juegues solo. Pide gente, se abre tu canal con voz y los demás entran con un toque.</p><div class="bar"><button class="go2" data-jtodos="1" data-es="1">${window.idioma?.en ? "Invite everyone online" : "Invitar a todos los que están en línea"}</button>${readJson("dota-noinv", 0) ? `<button data-jmut="0" data-es="1">${window.idioma?.en ? "Receive invites again" : "Volver a recibir invitaciones"}</button>` : ""}</div>${mia() ? "" : `<form id="fbus"><fieldset><legend>Qué quieres jugar</legend><div class="bar">${Object.entries(MODO).map(([k, t]) => `<button type="button" data-bm="${k}" aria-pressed="${k === modo}">${t}</button>`).join("")}</div></fieldset>
<fieldset><legend>Qué rol te falta (opcional)</legend><div class="bar">${L5.map(r => `<button type="button" data-br="${r}" aria-pressed="${roles.has(r)}">${POS[r]}</button>`).join("")}</div></fieldset><button class="go2">Buscar gente</button><p class="dim" style="margin:10px 0 0">Les llega un aviso a los que te siguen. La búsqueda dura 2 horas o hasta que sean 5.</p></form>`}
<h2>Buscando ahora</h2>${v.length ? `<ul class="bus">${v.map(carta).join("")}</ul>` : "<p>Nadie está buscando en este momento. Sé el primero.</p>"}<p id="busmsg" role="status"></p>`;
  }
  function pinta() {
    if (view !== "equipo") { pintado = ""; return; }
    const h = html(); if (h === pintado && $("view").querySelector("h2")) return;
    const a = document.activeElement?.dataset, f = a?.bm ? `[data-bm="${a.bm}"]` : a?.br ? `[data-br="${a.br}"]` : "";
    $("view").innerHTML = pintado = h; if (f) $("view").querySelector(f)?.focus();
  }
  // En la pestaña sale cuántos hay buscando.
  function titulo() { const n = miId() ? vivas().length : 0, t = n ? `Buscar equipo (${n})` : "Buscar equipo"; if (VIEWS.equipo !== t) { VIEWS.equipo = t; const b = document.querySelector('#tabs [data-v="equipo"]'); if (b) b.textContent = t; } }
  const abre = () => { if ($("sala")?.classList.contains("min")) $("abre")?.click(); };
  const sala0 = L.LLEGA.sala;
  L.LLEGA.sala = d => { sala0(d); busca = Array.isArray(d.busca) ? d.busca : []; gente = d.gente || []; cuantos = d.n || {}; titulo(); pinta(); };
  const di0 = say; say = t => { di0(t); if (view === "equipo" && $("busmsg")) $("busmsg").textContent = t; };
  const draw0 = draw;
  draw = function () { titulo(); pintado = view === "equipo" ? "" : pintado; draw0(); if (view === "equipo") { $("range").hidden = true; $("note").innerHTML = ""; } pinta(); };
  document.addEventListener("click", e => {
    const d = e.target.closest?.("button")?.dataset; if (!d) return;
    if (d.bm) { modo = d.bm; pinta(); }
    if (d.br) { const r = +d.br; roles.has(r) ? roles.delete(r) : roles.add(r); pinta(); }
    if (d.bun) { L.manda({k: "ir", c: d.bun}); abre(); }
    if (d.bab) abre();
    if (d.bno) L.manda({k: "nobusco", c: d.bno});
  });
  document.addEventListener("submit", e => {
    if (e.target.id !== "fbus") return; e.preventDefault(); keep("dota-busco", {m: modo});
    L.manda({k: "busco", m: modo, r: [...roles], t: data?.players.find(p => p.id === miId())?.tier || 0}); abre();
  });
  setInterval(() => { titulo(); if (!$("view").contains(document.activeElement)) pinta(); }, 6e4);
  if (data) draw();
})();
