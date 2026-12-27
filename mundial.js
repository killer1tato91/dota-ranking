// Ranking de todos los jugadores. Lo calcula el servidor (servidor/ranking.js), no este navegador.
(() => {
  "use strict";
  document.head.insertAdjacentHTML("beforeend", `<style>
#rk td:nth-child(2){text-align:left;max-width:0;width:50%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}
#rk th:nth-child(2){text-align:left}#rk td:first-child{width:56px;color:var(--dim)}#rk tr.yo td{background:var(--gold);color:var(--ink)}
#rk td,#rk th{padding:9px 6px}#rkyo{background:var(--panel);border-radius:12px;padding:14px;margin:0 0 16px}#rkyo p:last-child{margin:0}
</style>`);
  const orden = Object.entries(VIEWS);
  orden.forEach(([k]) => delete VIEWS[k]);
  orden.forEach(([k, t], i) => { VIEWS[k] = t; if (!i) VIEWS.todos = "Ranking"; });
  const URL_R = "https://miescuadra.com/api/ranking";
  let r = null, clave = "", estado = "", pide = 0, cuando = 0;
  const miId = () => window.perfil?.mio?.() ? readJson("dota-dueno", {}).id : 0;
  async function trae(mas) {
    const no = ++pide, k = days + ":" + miId();
    estado = "carga"; if (k !== clave) { r = null; clave = k; } pinta();
    try {
      const x = await fetch(`${URL_R}?dias=${days}&desde=${mas ? r.filas.length : 0}&id=${miId()}`, {cache: "no-store", signal: AbortSignal.timeout(15000)}), d = await x.json();
      if (no !== pide) return;
      if (!x.ok || !Array.isArray(d.filas)) throw 0;
      const ya = new Set(mas ? r.filas.map(f => f[0]) : []);
      r = {...d, filas: [...(mas ? r.filas : []), ...d.filas.filter(f => !ya.has(f[0]))], fin: d.desde + d.filas.length >= d.conPuesto}; estado = ""; cuando = Date.now();
    } catch (e) { if (no !== pide) return; estado = "falla"; }
    pinta();
  }
  const num = n => Number(n).toLocaleString("es");
  const hace = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 60 ? `hace ${Math.max(1, m)} min` : m < 2880 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} días`; };
  function mio() {
    if (!miId()) return `<p>Entra con Steam para ver tu puesto entre todos.</p><p><button data-steam="1">Entrar con Steam</button></p>`;
    const y = r.yo, f = y?.fila;
    if (f) return `<p class="num" style="font-size:34px;margin-bottom:6px">Vas en el puesto ${num(y.puesto)} de ${num(r.conPuesto)}</p><p class="dim">${f[2].toLocaleString("es")} puntos, ${f[4]} victorias en ${f[3]} partidas. Revisado ${hace(f[6])}.</p>`;
    if (!y || !y.hecho) return "<p>Todavía no se han contado tus partidas. Suele tardar unos minutos.</p>";
    return `<p>Todavía no tienes puesto: llevas ${y.partidas} de las ${r.minimo} partidas que hacen falta.</p><p class="dim">Si jugaste más, activa en Dota 2 «Exponer datos públicos de partidas».</p>`;
  }
  function pinta() {
    if (view !== "todos") return;
    const v = $("view");
    if (!r) { v.innerHTML = `<h2>Ranking de todos</h2><p>${estado === "falla" ? 'No se pudo cargar el ranking.</p><p><button data-rk="1">Intentar otra vez</button>' : "Cargando…"}</p>`; return; }
    const yo = miId();
    v.innerHTML = `<h2>Ranking de todos</h2><div id="rkyo">${mio()}</div>` + (r.filas.length ? `<table id="rk"><tr><th>Puesto</th><th>Jugador</th><th>Puntos</th><th>Victorias</th></tr>${r.filas.map((f, i) => `<tr class="${f[0] === yo ? "yo" : ""}"><td>${num(i + 1)}</td><td>${esc(censor(f[1]))}${window.sigue?.boton(f[0]) || ""}</td><td>${f[2].toLocaleString("es")}</td><td>${f[4]} de ${f[3]}</td></tr>`).join("")}</table>` : "<p>Aún no hay nadie con suficientes partidas en este periodo.</p>") +
      (r.fin || !r.filas.length ? "" : `<div class="bar"><button data-rk="2" ${estado === "carga" ? "disabled" : ""}>${estado === "carga" ? "Cargando…" : "Ver más puestos"}</button></div>`) + (estado === "falla" ? "<p>No se pudo actualizar. Inténtalo otra vez.</p>" : "") +
      `<p class="dim" style="margin-top:14px">Hay ${num(r.total)} jugadores y ${num(r.conPuesto)} tienen puesto (mínimo ${r.minimo} partidas en ${r.dias} días).${r.sinRevisar ? ` Faltan ${num(r.sinRevisar)} por revisar.` : ""} Los puntos salen del porcentaje de victorias, pero con pocas partidas cuentan menos: ganar 10 de 10 vale menos que ganar 150 de 200.</p>`;
  }
  // El servidor casi nunca puede preguntarle a OpenDota, así que ayudan los navegadores: cada uno cuenta a unos pocos.
  const cuenta = (l, t) => {
    const o = {};
    for (const dias of [7, 30, 90]) {
      let n = 0, w = 0, k = 0, m = 0;
      for (const x of l) {
        if (typeof x.radiant_win !== "boolean" || x.game_mode === 19 || x.lobby_type === 4 || x.lobby_type === 12 || !(x.start_time > t - dias * 86400) || x.start_time + (x.duration || 0) > t) continue;
        n++; if ((x.player_slot < 128) === x.radiant_win) w++; k += (x.kills || 0) + (x.assists || 0); m += x.deaths || 0;
      }
      o[dias] = [n, w, Math.round(100 * k / Math.max(1, m)) / 100];
    }
    return o;
  };
  // Los puntos de la liga: la misma cuenta que deLiga en servidor/ranking.js.
  const SEMANA = 604800, LUNES = 363600, empieza = s => LUNES + s * SEMANA;
  window.deLiga = (l, t) => {
    const S = Math.floor((t - LUNES) / SEMANA), o = [S];
    for (const s of [S, S - 1]) {
      const m = l.filter(x => typeof x.radiant_win === "boolean" && x.game_mode !== 19 && x.lobby_type !== 4 && x.lobby_type !== 12 && x.duration >= 900 && x.start_time >= empieza(s) && x.start_time < empieza(s + 1) && x.start_time + x.duration <= t).sort((a, b) => a.start_time - b.start_time).slice(0, 20);
      let w = 0, p = 0; for (const x of m) { const g = (x.player_slot < 128) === x.radiant_win; if (g) { w++; p += x.game_mode === 23 ? 2 : 3; } if ((x.kills || 0) + (x.assists || 0) >= 3 * Math.max(1, x.deaths || 0)) p++; }
      o.push(m.length, w, p);
    }
    return o;
  };
  let ayudando = false;
  async function ayuda() {
    const hoy = new Date().toDateString(), g = readJson("dota-ayuda", {}), van = g.d === hoy ? g.n : 0;
    if (ayudando || (window.ahorro ? ahorro.quieto() : document.hidden) || !miId() || location.hostname !== "miescuadra.com" || van >= 300) return;
    ayudando = true;
    try {
      const x = await fetch("/api/tarea", {cache: "no-store", signal: AbortSignal.timeout(12000)}); if (!x.ok) return;
      const {t, ids, med} = await x.json(), l = [];
      for (const id of (Array.isArray(ids) ? ids.filter(idOk) : []).slice(0, 5)) {
        const y = await fetch(`${API}players/${id}/matches?date=92&significant=0` + ["start_time", "duration", "kills", "deaths", "assists", "lobby_type", "game_mode"].map(k => "&project=" + k).join(""), {signal: AbortSignal.timeout(20000)});
        if (!y.ok) break;
        const m = await y.json(); if (!Array.isArray(m)) continue;
        const e = [id, {...cuenta(m, t), s: deLiga(m, t)}];
        if (Array.isArray(med) && med.includes(id)) { const z = await fetch(`${API}players/${id}`, {signal: AbortSignal.timeout(20000)}).catch(() => null); if (!z?.ok) break; e.push((await z.json()).rank_tier || 0); }
        l.push(e);
      }
      if (!l.length) return;
      keep("dota-ayuda", {d: hoy, n: van + l.length});
      const z = await fetch("/api/tarea", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({t, l}), signal: AbortSignal.timeout(12000)});
      if (z.ok && (await z.json()).vale && view === "todos") trae();
    } catch (e) {} finally { ayudando = false; }
  }
  setTimeout(ayuda, 8000); setInterval(ayuda, 18e4);
  const dibuja0 = draw;
  draw = function () {
    dibuja0();
    if (view !== "todos") return;
    $("note").innerHTML = "";
    pinta();
    if (estado !== "carga" && (clave !== days + ":" + miId() || Date.now() - cuando > 6e4 && estado !== "falla")) trae();
  };
  document.addEventListener("click", e => { const b = e.target.closest?.("button[data-rk]"); if (b) trae(b.dataset.rk === "2"); });
  if (data) draw();
})();
