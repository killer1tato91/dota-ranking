// «Ganar»: cuánto paga cada modo, por victoria y por hora de juego, y la suscripción opcional.
{
  // Los pagos de verdad los decide el servidor (tienda.mjs) y los publica en escudo.json. Esto es lo de reserva.
  const PR = [15, 20, 35, 45, 55, 65, 80, 100], NOM = {ranked: "Ranked", normal: "Normal", turbo: "Turbo"}, MIN = {ranked: 38, normal: 36, turbo: 22};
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
    const bien = m && Object.keys(NOM).every(k => num(m[k]) && m[k] <= 100);
    return {modos: bien ? m : {ranked: 100, normal: 100, turbo: 100}, veces: bien && num(d.pagos.veces) ? d.pagos.veces : 0, tope: num(d.pagos?.tope) ? d.pagos.tope : 10, sus: d.sus && typeof d.sus === "object" ? d.sus : {}};
  };
  const modo = m => m.game_mode === 23 ? "turbo" : m.lobby_type === 7 ? "ranked" : m.lobby_type === 0 ? "normal" : "";
  let elegida = 0;
  const caja = document.createElement("div"); caja.id = "ganar";
  let pintado = "";
  function html() {
    const D = datos(), yo = window.perfil?.mio?.() ? readJson("dota-dueno", {}).id : 0, p = yo && data?.players.find(x => x.id === yo);
    const mia = p ? Math.min(8, Math.max(1, Math.floor((p.tier || 10) / 10))) : 0, med = elegida || mia || 1, ks = Object.keys(NOM);
    const paga = (n, k) => Math.round(PR[n - 1] * D.modos[k] / 100), f = x => Math.round(x).toLocaleString("es"), x2 = D.veces > 1;
    const filas = ks.map(k => {
      const l = p && med === mia ? p.m.filter(m => modo(m) === k && m.duration >= 900) : [], suyo = l.length >= 10;
      const min = suyo ? l.reduce((a, m) => a + m.duration, 0) / l.length / 60 : MIN[k], g = suyo ? l.filter(won).length / l.length : .5;
      const h = 60 / min * g * paga(med, k);
      return {k, suyo, n: l.length, min, g, h, v: paga(med, k)};
    });
    const hasta = yo && num(D.sus[yo]) && D.sus[yo] * 1000 > Date.now() ? D.sus[yo] : 0;
    const alguno = filas.some(x => x.suyo);
    return `<h2>Cuánto se gana</h2><p class="aviso">ESCUDO es una moneda de prueba. No vale dinero.</p>
<p>Se gana por cada victoria de más de 15 minutos, hasta ${D.tope} al día. Si pierdes, no ganas ni pagas nada.</p>
<label>Medalla<select id="gmed">${PR.map((_, i) => `<option value="${i + 1}" ${i + 1 === med ? "selected" : ""}>${MEDALS[i + 1]}${i + 1 === mia ? " (la tuya)" : ""}</option>`).join("")}</select></label>
<div class="rueda"><table class="gan"><tr><th>Modo</th><th>Por victoria</th>${x2 ? "<th>Con suscripción</th>" : ""}<th>Por hora</th>${x2 ? "<th>Por hora con suscripción</th>" : ""}</tr>
${filas.map(x => `<tr><td>${NOM[x.k]}</td><td><b>${f(x.v)}</b></td>${x2 ? `<td>${f(x.v * D.veces)}</td>` : ""}<td><b>${f(x.h)}</b></td>${x2 ? `<td>${f(x.h * D.veces)}</td>` : ""}</tr>`).join("")}</table></div>
<p class="dim">${filas.map(x => `${NOM[x.k]}: ${Math.round(x.min)} minutos por partida y ${pct(x.g)} de victorias${x.suyo ? `, según tus últimas ${x.n}` : alguno ? ", un ejemplo" : ""}.`).join(" ")} ${alguno ? "" : p && med === mia ? "Son ejemplos: te faltan partidas para calcularlo con las tuyas. " : "Son ejemplos. "}Por hora cuenta solo el tiempo dentro de la partida, no la espera.</p>
${x2 ? `<section class="susc"><h2>Suscripción opcional</h2><p>1 dólar al mes. Ganas el doble de ESCUDO en cada victoria, en todos los modos. Sin ella puedes hacer todo lo demás igual.</p>${hasta ? `<p><b>La tienes activa hasta el ${new Date(hasta * 1000).toLocaleDateString("es", {day: "numeric", month: "long", year: "numeric", timeZone: "UTC"})}.</b></p>` : '<p>Todavía no se puede pagar en la página. Pídesela a Killer en la taberna.</p>'}</section>` : ""}
<h2>Todas las medallas, por victoria</h2><div class="rueda"><table class="gan"><tr><th>Medalla</th>${ks.map(k => `<th>${NOM[k]}</th>`).join("")}</tr>${PR.map((_, i) => `<tr class="${i + 1 === mia ? "mio" : ""}"><td>${MEDALS[i + 1]}</td>${ks.map(k => `<td>${paga(i + 1, k)}</td>`).join("")}</tr>`).join("")}</table></div>`;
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
