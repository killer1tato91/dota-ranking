// «Ganar»: cuánto paga cada modo, por victoria y por hora de juego, y la suscripción opcional.
{
  // Los pagos de verdad los decide el servidor (tienda.mjs) y los publica en escudo.json. Esto es lo de reserva.
  let PR = [15, 20, 35, 45, 55, 65, 80, 100], NOM = {ranked: "Ranked", normal: "Normal", turbo: "Turbo"}, MIN = {ranked: 38, normal: 36, turbo: 22};
  VIEWS.ganar = "Ganar";
  document.head.insertAdjacentHTML("beforeend", `<style>
.gan{width:100%;max-width:760px;margin:0 0 8px}.gan th,.gan td{text-align:right;font-variant-numeric:tabular-nums}.gan th:first-child,.gan td:first-child{text-align:left}
.gan .mio{background:color-mix(in srgb,var(--gold) 22%,transparent)}.gan b{color:var(--gold)}#ganar .gan td{font:500 18px/1.3 Grenze,Georgia,serif;color:var(--text);padding:7px 0 7px 10px}#ganar .gan td:first-child{padding-left:0}
#ganar .susc{border:1px solid var(--gold);border-radius:14px;padding:12px 16px;max-width:760px;margin:0 0 20px}#ganar .susc h2{margin:0 0 8px}#ganar label{display:inline-grid;gap:6px;margin:0 0 14px}
#ganar .rueda{overflow-x:auto}
</style>`);
  const num = x => Number.isFinite(x) && x >= 0;
  const datos = () => {
    const d = readJson("dota-escudo", {}), m = d.pagos?.modos;
    const g = d.pagos?.medallas; if (Array.isArray(g) && g.length === 8 && g.every(num)) PR = g;
    const bien = m && Object.keys(NOM).every(k => num(m[k]) && m[k] <= 100);
    return {modos: bien ? m : {ranked: 100, normal: 100, turbo: 100}, veces: bien && num(d.pagos.veces) ? d.pagos.veces : 0, tope: num(d.pagos?.tope) ? d.pagos.tope : 10, sus: d.sus && typeof d.sus === "object" ? d.sus : {},
      notas: bien && ["gana", "pierde"].every(k => Array.isArray(d.pagos.notas?.[k]) && d.pagos.notas[k].length === 5 && d.pagos.notas[k].every(Number.isFinite)) ? d.pagos.notas : null, com: num(d.mercado?.comision?.gratis) && num(d.mercado?.comision?.sus) ? d.mercado.comision : null, jug: d.jugadores || {}};
  };
  const modo = m => m.game_mode === 23 ? "turbo" : m.lobby_type === 7 ? "ranked" : m.lobby_type === 0 ? "normal" : "";
  let elegida = 0;
  const PUE = ["1º, el MVP", "2º", "3º", "4º", "5º"], sig = n => n > 0 ? "+" + n : n < 0 ? "−" + -n : "0";
  function mias(D, yo) {
    const j = D.notas && yo ? D.jug[yo] : null; if (!j || !num(j.pend)) return "";
    const l = (Array.isArray(j.ult) ? j.ult : []).filter(u => num(u?.t) && NOM[u.m] && Number.isInteger(u.n) && Number.isInteger(u.q) && u.q >= 0 && u.q < 6);
    return `<p><b>Hoy llevas ${j.pend.toLocaleString("es")} ESCUDO por cobrar.</b></p>${l.length ? `<h2>Tus últimas partidas</h2><div class="rueda"><table class="gan"><tr><th>Partida</th><th>Tu puesto</th><th>ESCUDO</th></tr>${l.map(u => `<tr><td>${u.g ? "Ganada" : "Perdida"}, ${NOM[u.m]}, ${ago(u.t)}</td><td>${u.q ? PUE[u.q - 1] : "Sin datos"}</td><td><b>${sig(u.n)}</b></td></tr>`).join("")}</table></div>` : ""}`;
  }
  // Cuánto deja una victoria con esa medalla: [lo normal, lo del MVP]. Lo usan los avisos de misiones.js.
  window.ganas = (tier, id, k = "ranked") => {
    const D = datos(), b = PR[Math.min(8, Math.max(1, Math.floor((tier || 10) / 10))) - 1] * D.modos[k] / 100 * (num(D.sus[id]) && D.sus[id] * 1000 > Date.now() ? D.veces || 1 : 1), N = D.notas?.gana || [100, 100, 100];
    return [Math.round(b * N[2] / 100), Math.round(b * N[0] / 100)];
  };
  const caja = document.createElement("div"); caja.id = "ganar";
  let pintado = "";
  function html() {
    const D = datos(), yo = window.perfil?.mio?.() ? readJson("dota-dueno", {}).id : 0, p = yo && data?.players.find(x => x.id === yo);
    const mia = p ? Math.min(8, Math.max(1, Math.floor((p.tier || 10) / 10))) : 0, med = elegida || mia || 1, ks = Object.keys(NOM).filter(k => D.modos[k]);
    const paga = (n, k) => Math.round(PR[n - 1] * D.modos[k] / 100), f = x => Math.round(x).toLocaleString("es"), x2 = D.veces > 1;
    const filas = ks.map(k => {
      const l = p && med === mia ? p.m.filter(m => modo(m) === k && m.duration >= 900) : [], suyo = l.length >= 10;
      const min = suyo ? l.reduce((a, m) => a + m.duration, 0) / l.length / 60 : MIN[k], g = suyo ? l.filter(won).length / l.length : .5;
      // Con notas, el promedio de los cinco puestos; la suscripción multiplica lo que suma, nunca lo que resta.
      const N = D.notas || {gana: [100], pierde: [0]}, med5 = (l, x) => l.reduce((a, y) => a + (y > 0 ? y * x : y), 0) / l.length / 100, hora = x => Math.max(0, 60 / min * paga(med, k) * (g * med5(N.gana, x) + (1 - g) * med5(N.pierde, x)));
      return {k, suyo, n: l.length, min, g, h: hora(1), h2: hora(D.veces || 1), v: paga(med, k)};
    });
    const hasta = yo && num(D.sus[yo]) && D.sus[yo] * 1000 > Date.now() ? D.sus[yo] : 0;
    const alguno = filas.some(x => x.suyo);
    return `<h2>Cuánto se gana</h2><p class="aviso">ESCUDO es una moneda de prueba. No vale dinero.</p>
${D.notas ? `<p>Cuenta cómo jugaste. En cada partida de más de 15 minutos se compara a los cinco de tu equipo, cada uno según su rol, y sale tu puesto. Cuentan hasta ${D.tope} victorias y ${D.tope} derrotas al día.</p>` : `<p>Se gana por cada victoria de más de 15 minutos, hasta ${D.tope} al día. Si pierdes, no ganas ni pagas nada.</p>`}${D.modos.turbo ? "" : `<p data-es="1">${window.idioma?.en ? "Turbo gives no ESCUDO, takes none away and does not count for contracts or chests." : "Turbo no da ESCUDO, no resta y no cuenta para contratos ni cofres."}</p>`}${mias(D, yo)}
<label>Medalla<select id="gmed">${PR.map((_, i) => `<option value="${i + 1}" ${i + 1 === med ? "selected" : ""}>${MEDALS[i + 1]}${i + 1 === mia ? " (la tuya)" : ""}</option>`).join("")}</select></label>
<div class="rueda"><table class="gan"><tr><th>Modo</th><th>Por victoria</th>${x2 ? "<th>Con suscripción</th>" : ""}<th>Por hora</th>${x2 ? "<th>Por hora con suscripción</th>" : ""}</tr>
${filas.map(x => `<tr><td>${NOM[x.k]}</td><td><b>${f(x.v)}</b></td>${x2 ? `<td>${f(x.v * D.veces)}</td>` : ""}<td><b>${f(x.h)}</b></td>${x2 ? `<td>${f(x.h2)}</td>` : ""}</tr>`).join("")}</table></div>
<p class="dim">${filas.map(x => `${NOM[x.k]}: ${Math.round(x.min)} minutos por partida y ${pct(x.g)} de victorias${x.suyo ? `, según tus últimas ${x.n}` : alguno ? ", un ejemplo" : ""}.`).join(" ")} ${alguno ? "" : p && med === mia ? "Son ejemplos: te faltan partidas para calcularlo con las tuyas. " : "Son ejemplos. "}Por hora cuenta solo el tiempo dentro de la partida, no la espera.</p>
${x2 ? `<section class="susc"><h2>Suscripción opcional</h2><p>Desde $1.50 al mes. ${D.notas ? "Todo lo que sumas vale el doble, en todos los modos; lo que se resta no cambia." : "Ganas el doble de ESCUDO en cada victoria, en todos los modos."}${D.com ? ` Además, al vender en el Mercado pagas ${D.com.sus}% en vez de ${D.com.gratis}%, y el cofre de la semana es doble.` : ""} También eliges 3 contratos al día en Misiones, incluidos los difíciles; sin ella, uno. Y ves tus estadísticas completas.</p>${hasta ? `<p><b>La tienes activa hasta el ${new Date(hasta * 1000).toLocaleDateString("es", {day: "numeric", month: "long", year: "numeric", timeZone: "UTC"})}.</b></p>` : '<p><button class="go2" data-v="premios">Ver la suscripción</button></p>'}</section>` : ""}
${D.notas ? `<h2>Según tu puesto</h2><div class="rueda"><table class="gan"><tr><th>Puesto en tu equipo</th><th>Si ganas</th><th>Si pierdes</th></tr>${PUE.map((t, i) => `<tr><td>${t}</td>${["gana", "pierde"].map(k => `<td>${sig(Math.round(PR[med - 1] * D.notas[k][i] / 100))}</td>`).join("")}</tr>`).join("")}</table></div>
<p class="dim">En ranked con medalla ${MEDALS[med]}. El puesto lo calcula La Escuadra con tu participación en las muertes, las veces que moriste, daño, curación, torres y oro. No es el MVP oficial de Dota.</p>
<p>Lo que se resta sale solo de lo que llevas ese día sin cobrar. Nunca baja de 0 ni toca las monedas que ya tienes. Se cobra cada día a las ${new Date(Date.UTC(2026, 0, 1)).toLocaleTimeString("es", {hour: "numeric", minute: "2-digit"})}.</p>` : ""}
<h2>Todas las medallas, por victoria</h2><p data-es="1">${window.idioma?.en ? "They are close on purpose: everyone plays against people of their own level." : "Van parejas a propósito: cada quien juega contra gente de su nivel."}</p><div class="rueda"><table class="gan"><tr><th>Medalla</th>${ks.map(k => `<th>${NOM[k]}</th>`).join("")}</tr>${PR.map((_, i) => `<tr class="${i + 1 === mia ? "mio" : ""}"><td>${MEDALS[i + 1]}</td>${ks.map(k => `<td>${paga(i + 1, k)}</td>`).join("")}</tr>`).join("")}</table></div>`;
  }
  function pinta() {
    if (view !== "ganar") return;
    if (caja.parentNode !== $("view")) $("view").replaceChildren(caja);
    const h = html();
    if (h !== pintado) { const foco = document.activeElement?.id === "gmed"; caja.innerHTML = pintado = h; if (foco) $("gmed").focus(); }
  }
  const dibuja0 = draw;
  draw = function () { dibuja0(); if (view === "ganar") $("range").hidden = true; pinta(); };
  document.addEventListener("click", e => { if (e.target.closest?.('#view [data-v="ganar"]')) scrollTo(0, 0); });
  document.addEventListener("change", e => { if (e.target.id === "gmed") { elegida = +e.target.value; pinta(); } });
}
if (data) draw();
