// Diario y récords de la escuadra. Usa las funciones de index.html.
const TKEY = "dota-medallas";
let recent = {}, medals = {};
VIEWS.news = "Diario";
VIEWS.rec = "Récords";

document.head.insertAdjacentHTML("beforeend", `<style>
.n{border-top:1px solid var(--line);padding:12px 0}
.n b{display:block;font-size:20px;line-height:1.2;margin-bottom:4px}
.n.good b{color:var(--rad)}.n.bad b{color:var(--dire)}
.n p{margin:0 0 4px}
</style>`);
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
const mix = s => { let h = 7; for (const c of String(s)) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h; };
// Frases de risa. Para agregar otra, ponla entre comillas dentro de su lista.
const FRASES = {
  gana: [
    "Está intratable. Métanlo en el equipo ya.",
    "Alguien revise si es él quien juega.",
    "Aprovechen antes de que se le pase.",
    "Valve ya le pidió un análisis de orina.",
    "Hoy hasta los creeps le piden autógrafo.",
    "Se cree profesional. Déjenlo soñar.",
    "Su mouse pidió vacaciones.",
    "No le hablen, que se desconcentra.",
    "Que compre lotería hoy mismo.",
    "Sospechamos que juega el primo.",
    "Ya anda buscando patrocinador.",
    "Los rivales ponen pausa para llorar."
  ],
  pierde: [
    "Se le recomienda descansar y tomar agua.",
    "Dice que es culpa del equipo.",
    "Los rivales ya lo tienen en favoritos.",
    "El botón de buscar partida le tiene miedo.",
    "Que alguien le esconda el mouse.",
    "Su medalla está haciendo las maletas.",
    "Hasta los bots piden no jugar con él.",
    "Prueba el buscaminas, ahí no hay equipo.",
    "Ya lo contrataron como creep.",
    "Hoy tampoco era el día.",
    "La próxima sí, dijo hace tres partidas.",
    "El enemigo le mandó flores."
  ],
  manco: [
    "Es un manco.",
    "Manco certificado.",
    "El monitor estaba apagado.",
    "Jugó con los codos.",
    "La fuente ya le cobra alquiler.",
    "El cementerio le hizo descuento por volumen.",
    "Los rivales lo tenían en la lista de compras.",
    "Repartió más oro que Santa Claus.",
    "Creyó que ganaba el que más moría.",
    "Se compró una tumba con vista al río.",
    "Jugó con el mando de la tele.",
    "Conoce la pantalla gris de memoria.",
    "Su mapa solo tenía una salida: el más allá.",
    "El teclado declaró en su contra.",
    "Ni el buyback lo quería de vuelta.",
    "Le pusieron su nombre a un campo de neutrales."
  ],
  peleo: [
    "Entró a todas.",
    "Primero entraba y después preguntaba.",
    "Murió por la patria.",
    "Fue el escudo humano del equipo.",
    "Kamikaze profesional.",
    "No conoce el botón de retirada.",
    "Mucho corazón y poca vida.",
    "Si había pelea, ahí estaba el cadáver.",
    "Se fue con honores.",
    "Pagó cada kill en cuotas."
  ],
  lucio: [
    "Cargó al equipo.",
    "Pide aumento.",
    "Hoy no se le puede decir nada.",
    "Le duele la espalda de tanto cargar.",
    "Va a hablar de esto un mes entero.",
    "Guarden la repetición, no pasa seguido.",
    "Los rivales lo reportaron por abuso.",
    "Ya mandó la captura al grupo de la familia.",
    "Que alguien le baje el ego.",
    "Se desayunó al mid.",
    "Hizo ver fácil lo que nunca le sale.",
    "Hasta el Ancestro enemigo aplaudió."
  ],
  gano: [
    "Puntos son puntos.",
    "Ganó, pero no pregunten cómo.",
    "El equipo hizo su trabajo. Él también estaba.",
    "Sin brillo, pero con victoria.",
    "Un día normal en la oficina.",
    "Victoria de las que no se enseñan.",
    "Se subió al bus y llegó a destino.",
    "Hoy se cena tranquilo.",
    "El Ancestro enemigo ya no está entre nosotros.",
    "Ganó y no lo presumió. Raro."
  ],
  perdio: [
    "Dice que fue el lag.",
    "El equipo tenía la culpa, según él.",
    "Pidió revancha y nadie contestó.",
    "Iban ganando hasta que empezó.",
    "El Ancestro no lo perdona.",
    "Faltó suerte, wards y habilidad.",
    "El árbitro estaba comprado.",
    "Jugó bien en su cabeza.",
    "Se le olvidó comprar botas.",
    "La culpa es del soporte. Siempre.",
    "Prometió dejar el Dota. Otra vez.",
    "Perdió, pero con estilo. Bueno, sin estilo."
  ],
  sube: [
    "Que invite.",
    "Ya no saluda a los de abajo.",
    "Cambió la foto de perfil en tres segundos.",
    "El sistema se equivocó, pero nadie diga nada.",
    "Hoy paga él la cena.",
    "Avísenle a su mamá.",
    "Ya se siente comentarista."
  ],
  baja: [
    "Minuto de silencio.",
    "La gravedad funciona.",
    "El ascensor solo tenía un botón.",
    "Dice que está probando héroes.",
    "Excavando se llega a Heraldo.",
    "Sus amigos fingen no conocerlo.",
    "Se aceptan abrazos y coaching."
  ],
  oculta: [
    "Algo no quiere que veamos.",
    "Más escondido que un Riki.",
    "Dicen que juega. Nadie tiene pruebas.",
    "Su historial es secreto de estado.",
    "Si no lo vemos, seguro perdió.",
    "Ni con Dust lo encontramos.",
    "Compró Smoke y no ha salido.",
    "Sus derrotas piden ser liberadas."
  ],
  camino: [
    "Que nadie lo toque.",
    "Va lanzado, no le hablen de turbo.",
    "Ya está probándose el marco nuevo.",
    "Una racha más y se pone insoportable.",
    "Prendan una vela."
  ],
  peligro: [
    "Agárrenlo entre todos.",
    "Que alguien le apague la PC.",
    "Su medalla ya firmó la renuncia.",
    "Un pie en el hoyo y el otro también.",
    "Se busca coach, urge."
  ],
  vicio: [
    "Que alguien le abra la ventana.",
    "La silla ya tiene su forma.",
    "Su familia puso un cartel de desaparecido.",
    "El sol pregunta por él.",
    "Comió frente al monitor, si es que comió.",
    "Su cama lo extraña.",
    "El dedo del clic pidió sindicato."
  ],
  busca: [
    "Se ofrece recompensa: un Tango.",
    "Dicen que tiene novia. Sin confirmar.",
    "Lo vieron tocando pasto.",
    "El equipo sigue esperando los wards.",
    "Quizás consiguió trabajo.",
    "Su courier lo espera en la fuente."
  ],
  evento: [
    "Practicando donde no duele.",
    "Andaba de paseo.",
    "Se fue de recreo.",
    "Calentando para perder en ranked.",
    "Fue por la diversión, dice."
  ]
};
for (const [k, l] of Object.entries(window.FRASES_MAS || {})) (FRASES[k] ||= []).push(...l);   // ver apodos.js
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
  const add = (at, kind, title, text, art, m) => out.push({at, kind, title, text, art, m, who});
  let who = "";
  // Cada noticia elige frase por la partida; si ya salió en esta tanda, pasa a la siguiente.
  const used = new Set();
  const one = (list, seed) => {
    let i = mix(seed) % list.length, n = 0;
    while (used.has(list[i]) && n++ < list.length) i = (i + 1) % list.length;
    used.add(list[i]);
    return list[i];
  };
  const tit = (k, seed, d) => titular(one, k, seed, d), joke = (k, seed) => one(FRASES[k], k + seed), today = new Date().toDateString();
  data.players.forEach(p => {
    who = p.name;
    const every = recent[p.id] || [], r = every.filter(m => !isEvent(m)), N = p.name, md = medals[p.id];
    if (md?.old && now - md.at < 7 * 86400) {
      const g = p.tier > md.old;
      add(md.at, g ? "good" : "bad", tit(g ? "sube" : "baja", p.id + p.tier, {N, m: medal(p.tier)}), g ? `Deja atrás ${medal(md.old)}. ${joke("sube", p.id + p.tier)}` : `Se despide de ${medal(md.old)}. ${joke("baja", p.id + p.tier)}`, g ? "trofeo" : "escudo");
    }
    const ev = every[0];
    if (ev && isEvent(ev)) add(ev.start_time + 1, "", `${N} jugó ${kindOf(ev)}`, `${kdaText(ev)} con ${heroName(ev.hero_id)}, ${won(ev) ? "victoria" : "derrota"}. ${joke("evento", ev.match_id)} No cuenta para el ranking.`, "desvelado", ev);
    if (!r.length) {
      if (p.hidden && !ev && window.perfil?.mio?.() && p.id === yo.id) add(0, "", `${N} esconde sus partidas`, `${joke("oculta", p.id + today)} Que active los datos públicos.`, "fantasma");
      return;
    }
    const m = r[0], id = m.match_id, hero = heroName(m.hero_id), type = kindOf(m);
    let k = 1;
    while (k < r.length && won(r[k]) === won(m)) k++;
    if (k >= 3) won(m)
      ? add(m.start_time + 2, "good", k === r.length ? `${N} lleva ${k} o más victorias seguidas` : tit("gana", id, {N, k}), joke("gana", id), "espada", m)
      : add(m.start_time + 2, "bad", k === r.length ? `${N} lleva ${k} o más derrotas seguidas` : tit("pierde", id, {N, k}), joke("pierde", id), "escudo", m);
    const ratio = (m.kills + m.assists) / Math.max(1, m.deaths);
    if (m.deaths >= 10 && ratio < 1.5) add(m.start_time + 1, "bad", tit("manco", id, {N, k: m.deaths, h: hero}), `${kdaText(m)} con ${hero} en ${type}. Jugabilidad pobre. ${joke("manco", id)}`, "cabeza", m);
    else if (m.deaths >= 10) add(m.start_time + 1, "", tit("peleo", id, {N, k: m.deaths, h: hero}), `${kdaText(m)} con ${hero} en ${type}. ${joke("peleo", id)}`, "lapida", m);
    else if (won(m) && ratio >= 5) add(m.start_time + 1, "good", tit("lucio", id, {N, h: hero}), `${kdaText(m)} y victoria en ${type}. ${joke("lucio", id)}`, "trofeo", m);
    else add(m.start_time + 1, won(m) ? "good" : "bad", tit(won(m) ? "gano" : "perdio", id, {N, h: hero}), `${kdaText(m)} en ${type}, ${Math.round(m.duration / 60)} minutos. ${joke(won(m) ? "gano" : "perdio", id)}`, won(m) ? "trofeo" : "lapida", m);
    const cu = curiosa(r, m, k); if (cu) out.push({at: m.start_time + .5, kind: cu.kind, title: tit(cu.tit, id, {N, k: cu.k, h: hero}), text: `${kdaText(m)} con ${hero} en ${type}. ${joke(cu.fr, id + "c")}`, art: cu.kind === "bad" ? "lapida" : "trofeo", tema: cu.tema, m, who});
    const rk = r.filter(x => x.lobby_type === 7 && now - x.start_time < 14 * 86400), w = rk.filter(won).length, net = 2 * w - rk.length;
    if (p.tier && p.tier < 80 && net >= 3) add(rk[0].start_time, "good", `${N} va camino de ${medal(up(p.tier))}`, `${w} ganadas y ${rk.length - w} perdidas en sus últimas ranked. ${joke("camino", p.id + today)} Cálculo aproximado.`, "espada");
    if (p.tier > 11 && net <= -3) add(rk[0].start_time, "bad", `${N} está en peligro de bajar a ${medal(down(p.tier))}`, `${w} ganadas y ${rk.length - w} perdidas en sus últimas ranked. ${joke("peligro", p.id + today)} Cálculo aproximado.`, "escudo");
    const day = r.filter(x => now - x.start_time < 86400).length;
    if (day >= 5) add(m.start_time, "", day === r.length ? `${N} jugó ${day} o más partidas en 24 horas` : tit("vicio", id, {N, k: day}), joke("vicio", id), "desvelado");
    if (now - m.start_time > 5 * 86400) add(m.start_time, "", tit("busca", p.id + today, {N}), `Su última partida fue ${ago(m.start_time)}. ${joke("busca", p.id + today)}`, "busca");
  });
  return out.sort((a, b) => b.at - a.at);
}
let newsHtml = n => n.length ? n.map(x => `<div class="n ${x.kind}"><b>${esc(x.title)}</b><p>${esc(x.text)}</p>${x.at ? `<span class="dim">${ago(x.at)}</span>` : ""}</div>`).join("") : "<p>Todavía no hay noticias.</p>";
function lastHtml() {
  const r = data.players.filter(p => recent[p.id]?.length).sort((a, b) => recent[b.id][0].start_time - recent[a.id][0].start_time).slice(0, 8);
  return "<h2>Última partida</h2>" + (r.map(p => {
    const m = recent[p.id][0];
    const c = window.epico?.cara(m.hero_id); return `<div class="n u ${won(m) ? "good" : "bad"}"${c ? ` style="--h:url(${c})"` : ""}><b>${esc(p.name)}: ${won(m) ? "victoria" : "derrota"}</b><p>${esc(heroName(m.hero_id))}, ${kdaText(m)}</p><span class="dim">Tipo: ${kindOf(m)}. ${Math.round(m.duration / 60)} min, ${ago(m.start_time)}. </span><a class="dim" href="https://www.opendota.com/matches/${m.match_id}" target="_blank" rel="noopener">Ver partida</a>${window.tarjeta?.boton(p.id, m.match_id) || ""}</div>`;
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
  const u = lastHtml(); if (paint.u !== u) { paint.u = u; $("right").innerHTML = u; }
  if (view === "news") $("view").innerHTML = "<h2>El diario</h2>" + newsHtml(n) + lastHtml();
  if (view === "rec") $("view").innerHTML = records();
}
const drawBase = draw;
draw = function () {
  drawBase();
  recent = Object.fromEntries(data.players.map(p => [p.id, p.rec || []]));
  trackMedals();
  paint();
};
if (data) draw();
