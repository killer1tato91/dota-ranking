// Diario y récords de la escuadra. Usa las funciones de index.html.
const DKEY = "dota-diario-2", TKEY = "dota-medallas";
let recent = {}, recentAt = 0, medals = {};
VIEWS.news = "Diario";
VIEWS.rec = "Récords";

document.head.insertAdjacentHTML("beforeend", `<style>
aside{display:none}
.n{border-top:1px solid var(--line);padding:12px 0}
.n b{display:block;font-size:17px;line-height:1.25;margin-bottom:4px}
.n.good b{color:var(--rad)}.n.bad b{color:#ec7a63}
.n p{margin:0 0 4px}
@media(min-width:1240px){
body{display:grid;grid-template-columns:1fr minmax(0,720px) 1fr;gap:12px}
main{width:100%}
aside{display:block;width:100%;max-width:310px;padding:28px 16px}
#left{justify-self:end}
aside h2{margin-top:0}
}
</style>`);
document.querySelector("main").insertAdjacentHTML("beforebegin", '<aside id="left" aria-label="Diario"></aside>');
document.querySelector("main").insertAdjacentHTML("afterend", '<aside id="right" aria-label="Última partida"></aside>');
try { medals = JSON.parse(localStorage.getItem(TKEY)) || {}; } catch (e) {}

const ago = t => {
  const h = (Date.now() - t * 1000) / 36e5;
  return h < 1 ? "hace menos de 1 hora" : h < 24 ? `hace ${Math.floor(h)} h` : h < 48 ? "ayer" : `hace ${Math.floor(h / 24)} días`;
};
const isEvent = m => m.game_mode === 19 || m.lobby_type === 12 || m.lobby_type === 4;
const LOBBY = {1: "sala privada", 2: "campeonato", 4: "contra bots", 5: "ranked", 6: "ranked", 7: "ranked", 8: "1 contra 1", 9: "Copa de batalla", 12: "modo evento"};
const MODE = {2: "modo capitanes", 3: "Random Draft", 4: "Single Draft", 5: "All Random", 18: "Ability Draft", 19: "modo evento", 21: "1 contra 1", 23: "Turbo"};
const kindOf = m => LOBBY[m.lobby_type] || MODE[m.game_mode] || "normal";
const kdaText = m => `${m.kills}/${m.deaths}/${m.assists}`;
const one = (list, seed) => list[seed % list.length];
const up = t => t >= 75 ? 80 : t % 10 >= 5 ? t + 6 : t + 1;
const down = t => t >= 80 ? 75 : t % 10 <= 1 ? t - 6 : t - 1;

function trackMedals() {
  data.players.forEach(p => {
    const o = medals[p.id];
    if (!p.tier) return;
    if (!o) medals[p.id] = {t: p.tier};
    else if (o.t !== p.tier) medals[p.id] = {t: p.tier, old: o.t, at: Date.now() / 1000};
  });
  try { localStorage.setItem(TKEY, JSON.stringify(medals)); } catch (e) {}
}

function news() {
  const out = [], now = Date.now() / 1000;
  const add = (at, kind, title, text) => out.push({at, kind, title, text});
  data.players.forEach(p => {
    const every = recent[p.id] || [], r = every.filter(m => !isEvent(m)), N = p.name, md = medals[p.id];
    if (md?.old && now - md.at < 7 * 86400) {
      const g = p.tier > md.old;
      add(md.at, g ? "good" : "bad", g ? `${N} subió a ${medal(p.tier)}` : `${N} bajó a ${medal(p.tier)}`, g ? `Deja atrás ${medal(md.old)}. Que invite.` : `Se despide de ${medal(md.old)}. Minuto de silencio.`);
    }
    const ev = every[0];
    if (ev && isEvent(ev)) add(ev.start_time + 1, "", `${N} jugó ${kindOf(ev)}`, `${kdaText(ev)} con ${heroName(ev.hero_id)}, ${won(ev) ? "victoria" : "derrota"}. No cuenta para el ranking.`);
    if (!r.length) {
      if (p.hidden && !ev) add(0, "", `${N} esconde sus partidas`, "Algo no quiere que veamos. Que active los datos públicos.");
      return;
    }
    const m = r[0], id = m.match_id, hero = heroName(m.hero_id), type = kindOf(m);
    let k = 1;
    while (k < r.length && won(r[k]) === won(m)) k++;
    if (k >= 3) won(m)
      ? add(m.start_time + 2, "good", `${N} lleva ${k}${k === r.length ? " o más" : ""} victorias seguidas`, one(["Está intratable. Métanlo en el equipo ya.", "Alguien revise si es él quien juega.", "Aprovechen antes de que se le pase."], id))
      : add(m.start_time + 2, "bad", `${N} lleva ${k}${k === r.length ? " o más" : ""} derrotas seguidas`, one(["Se le recomienda descansar y tomar agua.", "Dice que es culpa del equipo.", "Los rivales ya lo tienen en favoritos."], id));
    const ratio = (m.kills + m.assists) / Math.max(1, m.deaths);
    if (m.deaths >= 10 && ratio < 1.5) add(m.start_time + 1, "bad", `${N} terminó con ${m.deaths} muertes`, `${kdaText(m)} con ${hero} en ${type}. Jugabilidad pobre. ${one(["Es un manco.", "Manco certificado.", "El monitor estaba apagado."], id)}`);
    else if (m.deaths >= 10) add(m.start_time + 1, "", `${N} murió ${m.deaths} veces, pero peleó`, `${kdaText(m)} con ${hero} en ${type}. Entró a todas.`);
    else if (won(m) && ratio >= 5) add(m.start_time + 1, "good", `${N} se lució con ${hero}`, `${kdaText(m)} y victoria en ${type}. ${one(["Cargó al equipo.", "Pide aumento.", "Hoy no se le puede decir nada."], id)}`);
    else add(m.start_time + 1, won(m) ? "good" : "bad", `${N} ${won(m) ? "ganó" : "perdió"} con ${hero}`, `${kdaText(m)} en ${type}, ${Math.round(m.duration / 60)} minutos.`);
    const rk = r.filter(x => x.lobby_type === 7 && now - x.start_time < 14 * 86400), w = rk.filter(won).length, net = 2 * w - rk.length;
    if (p.tier && p.tier < 80 && net >= 3) add(rk[0].start_time, "good", `${N} va camino de ${medal(up(p.tier))}`, `${w} ganadas y ${rk.length - w} perdidas en sus últimas ranked. Cálculo aproximado.`);
    if (p.tier > 11 && net <= -3) add(rk[0].start_time, "bad", `${N} está en peligro de bajar a ${medal(down(p.tier))}`, `${w} ganadas y ${rk.length - w} perdidas en sus últimas ranked. Cálculo aproximado.`);
    const day = r.filter(x => now - x.start_time < 86400).length;
    if (day >= 5) add(m.start_time, "", `${N} jugó ${day}${day === r.length ? " o más" : ""} partidas en 24 horas`, "Que alguien le abra la ventana.");
    if (now - m.start_time > 5 * 86400) add(m.start_time, "", `Se busca a ${N}`, `Su última partida fue ${ago(m.start_time)}.`);
  });
  return out.sort((a, b) => b.at - a.at);
}
const newsHtml = n => n.length ? n.map(x => `<div class="n ${x.kind}"><b>${esc(x.title)}</b><p>${esc(x.text)}</p>${x.at ? `<span class="dim">${ago(x.at)}</span>` : ""}</div>`).join("") : "<p>Todavía no hay noticias.</p>";
function lastHtml() {
  const r = data.players.filter(p => recent[p.id]?.length).sort((a, b) => recent[b.id][0].start_time - recent[a.id][0].start_time);
  return "<h2>Última partida</h2>" + (r.map(p => {
    const m = recent[p.id][0];
    return `<div class="n ${won(m) ? "good" : "bad"}"><b>${esc(p.name)}: ${won(m) ? "victoria" : "derrota"}</b><p>${esc(heroName(m.hero_id))}, ${kdaText(m)}</p><span class="dim">Tipo: ${kindOf(m)}. ${Math.round(m.duration / 60)} min, ${ago(m.start_time)}. </span><a class="dim" href="https://www.opendota.com/matches/${m.match_id}" target="_blank" rel="noopener">Ver partida</a></div>`;
  }).join("") || "<p>Nadie tiene partidas visibles todavía.</p>");
}

function records() {
  const s = data.players.map(stats).filter(p => p.n), all = s.flatMap(p => p.m.map(m => ({p, m})));
  if (!all.length) return "<p>Nadie tiene partidas visibles en este periodo.</p>";
  const row = (t, f, show) => {
    const x = all.reduce((a, b) => f(b.m) > f(a.m) ? b : a);
    return f(x.m) > 0 ? `<tr><td>${t}</td><td><a style="color:var(--gold)" href="https://www.opendota.com/matches/${x.m.match_id}" target="_blank" rel="noopener">${show(f(x.m))}</a><br><span class="dim">${esc(x.p.name)}, ${esc(heroName(x.m.hero_id))}</span></td></tr>` : "";
  };
  const num = x => Math.round(x).toLocaleString("es"), min = x => Math.round(x / 60) + " min";
  const run = (p, v) => { let a = 0, b = 0; p.m.forEach(m => { a = won(m) === v ? a + 1 : 0; b = Math.max(b, a); }); return b; };
  const pick1 = f => [...s].sort((a, b) => f(b) - f(a))[0], g = pick1(p => run(p, true)), l = pick1(p => run(p, false));
  return `<h2>En una sola partida</h2><table>
${row("Más asesinatos", m => m.kills, num)}${row("Más muertes", m => m.deaths, num)}${row("Más asistencias", m => m.assists, num)}
${row("Más oro por minuto", m => m.gold_per_min || 0, num)}${row("Más daño a héroes", m => m.hero_damage || 0, num)}${row("Más daño a torres", m => m.tower_damage || 0, num)}
${row("Partida más larga", m => m.duration, min)}</table>
<h2>Rachas</h2><table><tr><td>Más victorias seguidas</td><td>${esc(g.name)}, ${run(g, true)}</td></tr><tr><td>Más derrotas seguidas</td><td>${esc(l.name)}, ${run(l, false)}</td></tr></table>
<h2>Totales</h2><table><tr><th>Jugador</th><th>Horas</th><th>Asesinatos</th><th>Muertes</th></tr>${s.map(p => {
    const t = k => p.m.reduce((a, m) => a + (m[k] || 0), 0);
    return `<tr><td>${esc(p.name)}</td><td>${Math.round(t("duration") / 3600)}</td><td>${num(t("kills"))}</td><td>${num(t("deaths"))}</td></tr>`;
  }).join("")}</table>`;
}

function paint() {
  const n = news();
  $("left").innerHTML = "<h2>El diario</h2>" + newsHtml(n.slice(0, 8));
  $("right").innerHTML = lastHtml();
  if (view === "news") $("view").innerHTML = "<h2>El diario</h2>" + newsHtml(n) + lastHtml();
  if (view === "rec") $("view").innerHTML = records();
}
async function loadRecent() {
  const at = data.at;
  recentAt = at;
  try {
    const c = JSON.parse(localStorage.getItem(DKEY));
    if (c?.at === at) { recent = c.r; return paint(); }
  } catch (e) {}
  const r = {};
  let ok = true;
  await Promise.all(data.players.filter(p => p.m.length || !p.hidden).slice(0, 12).map(async p => {
    try { r[p.id] = (await get(`players/${p.id}/recentMatches`)).filter(m => m.radiant_win !== null).sort((a, b) => b.start_time - a.start_time); }
    catch (e) { ok = false; }
  }));
  if (data.at !== at) return;
  recent = r;
  try { if (ok) localStorage.setItem(DKEY, JSON.stringify({at, r})); } catch (e) {}
  paint();
}
const drawBase = draw;
draw = function () {
  drawBase();
  if (recentAt !== data.at) { trackMedals(); loadRecent(); }
  paint();
};
if (data) draw();
