// El mazo: noticia en carrusel, cartas de 5 en 5, lista, grupos, roles y contratos.
const POS = ["Sin rol", "Carry", "Mid", "Offlane", "Soporte", "Soporte duro"];
{
  const names = {rank: "El mazo", news: "Diario", duel: "1 contra 1", cup: "Campeonato", lab: "Analizador", rec: "Récords", jug: "Jugadas", chat: "Chat y voz"};
  Object.keys(VIEWS).forEach(k => delete VIEWS[k]);
  Object.assign(VIEWS, names);
}
const MODES = {cartas: "Cartas", lista: "Lista", grupos: "Grupos"};
try { const m = localStorage.getItem("dota-vista"); if (MODES[m]) mode = m; } catch (e) {}

document.head.insertAdjacentHTML("beforeend", `<style>
.tools{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 24px}.tools .bar{margin:18px 0 0}
#hero{margin-bottom:26px}
.slides{display:grid}
.slide{grid-area:1/1;visibility:hidden;display:grid;grid-template-columns:minmax(0,320px) minmax(0,1fr);gap:32px;align-items:center}
.slide.on{visibility:visible}
.pic{background:var(--paper);color:var(--ink);border-radius:18px;padding:12px;transform:rotate(-2.5deg);text-align:center;margin:10px 6px}
.pic svg{display:block;width:100%;height:auto;border-radius:8px}
.pic b{display:block;font-size:34px;margin-top:8px;zoom:var(--y,1)}@media(max-width:760px){.pic b{zoom:var(--z,1)}}
.slide h2{font-size:clamp(38px,5vw,70px);line-height:.95;margin:0 0 14px;color:#fff;overflow-wrap:anywhere}
.slide p{font-size:22px;max-width:32em}
.go2{display:inline-block;background:var(--gold);color:var(--ink);font-weight:700;padding:10px 20px;border-radius:22px;text-decoration:none}
.ctl{display:flex;align-items:center;gap:8px;margin-top:16px}
.ctl span{min-width:60px;text-align:center}
@media all{.slide.on .pic{animation:deal .45s ease-out}@keyframes deal{from{transform:translateX(-40px) rotate(-12deg);opacity:0}}}
@media(max-width:700px){.slide{grid-template-columns:1fr;gap:12px;align-items:start;align-content:start}.pic{max-width:230px;margin:10px auto}.slide h2{margin-bottom:8px}.slide p{font-size:20px}}
.deck{display:grid;grid-template-columns:repeat(auto-fill,minmax(164px,1fr));gap:14px;list-style:none;margin:0;padding:0}
.c{background:var(--paper);color:var(--ink);border-radius:14px;padding:8px;display:flex;flex-direction:column;min-width:0}
.face{position:relative;height:138px;border-radius:8px;display:grid;place-items:center}
.face svg{width:88px;height:88px}
.face .num{position:absolute;left:10px;top:4px;font-size:34px}
.face img{position:absolute;right:8px;top:8px;width:36px;height:36px;border-radius:50%}
.c .nm{font-size:30px;margin-top:8px;overflow-wrap:anywhere}
.c .wr{font-size:32px;font-weight:700;line-height:1.1}
.c p{margin:4px 0 8px;flex:1;font-size:17px;line-height:1.25}
.meta{display:flex;align-items:center;gap:6px;font-size:17px;line-height:1.25;padding-top:4px}
.meta svg{flex:none;width:20px;height:20px}
.c button{background:var(--ink);border-color:var(--ink);margin-top:10px;color:#fff}
summary .ico{width:40px;height:40px}
.team{background:var(--panel);border-radius:18px;padding:16px;margin-bottom:18px}
.team header{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;margin-bottom:12px}
.team h3{font:900 32px/1 "Grenze Gotisch",serif;margin:0;overflow-wrap:anywhere}
.team header span{flex:1;min-width:140px;color:var(--dim)}
.empty{border:2px dashed var(--line);border-radius:14px;min-height:120px;display:grid;place-items:center;text-align:center;padding:10px;color:var(--dim)}
#sheet{width:min(560px,calc(100vw - 24px));max-height:88vh;border:0;border-radius:18px;background:var(--panel);color:var(--text);padding:18px}
#sheet::backdrop{background:rgba(30,12,36,.75)}
#sheet .hd{display:flex;align-items:center;gap:12px;margin-bottom:14px}#sheet .hd h2{margin:0;flex:1;overflow-wrap:anywhere}
.two{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}
fieldset{border:0;padding:0;margin:0 0 16px}legend{font-weight:700;padding:0;margin-bottom:6px}fieldset .bar{margin:0}
@media(max-width:420px){.deck{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.c .nm{font-size:26px}}
</style>`);

// Iconos según el puesto
const ICON = {
  corona: "M5 14L14 23L24 7L34 23L43 14L39 36H9ZM9 39H39V44H9Z",
  manco: "M14 4H26V9H30V14H26V18H34Q42 19 42 28V34Q41 41 33 41H29V46H11V26Q6 24 6 18V12H11V17Q12 20 14 20ZM14 28V32H29V28ZM14 36V40H29V36Z",
  roto: "M6 6H22L18 16L26 23L20 32L23 44Q7 37 6 22ZM28 6H42V22Q41 36 29 43L26 33L32 23L24 16Z",
  fantasma: "M24 3Q41 3 41 22V45L35 39L29.5 45L24 39L18.5 45L13 39L7 45V22Q7 3 24 3ZM14 18V26H21V18ZM27 18V26H34V18Z",
  espada: "M21 9L24 3L27 9L28 29H37V35H28V41L30 45H18L20 41V35H11V29H20Z",
  escudo: "M6 6H42V22Q41 37 24 45Q7 37 6 22ZM21 12V20H13V26H21V36H27V26H35V20H27V12Z",
  casco: "M8 22Q9 5 24 5Q39 5 40 22V41L28 45V30H36V24H12V30H20V45L8 41Z",
  maleta: "M17 12V5H31V12H43V42H5V12ZM21 12H27V9H21ZM11 18V36H15V18ZM33 18V36H37V18Z",
  huevo: "M24 4Q38 14 39 29Q38 44 24 44Q10 44 9 29Q10 14 24 4ZM12 27V32L18 37L24 31L30 37L36 32V27L30 32L24 26L18 32Z"
};
const BADGE = {corona: ["El mejor", "#f3b83f"], espada: ["El retador", "#e79a52"], escudo: ["El duro", "#8fc4bd"], casco: ["El relleno", "#c3cf8a"], maleta: ["El turista", "#8fb7dd"], roto: ["El caído", "#d79ab8"], manco: ["El manco", "#e0805f"], fantasma: ["El fantasma", "#b8addb"], huevo: ["El nuevo", "#ddd0a8"]};
function rankAll() {
  const s = data.players.map(stats).sort(order), n = s.filter(p => p.ok).length;
  s.forEach((p, i) => {
    p.pos = p.ok ? i + 1 : 0;
    p.badge = !p.ok ? (p.n || !p.hidden ? "huevo" : "fantasma") : i === 0 ? "corona" : i === n - 1 ? "manco" : i === 1 ? "espada" : i === n - 2 ? "roto" : i === 2 ? "escudo" : i % 2 ? "casco" : "maleta";
  });
  window.ponApodos(s);   // ver apodos.js
  return s;
}
const icon = (k, cls = "") => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true"><path d="${ICON[k]}" fill="${cls ? BADGE[k][1] : "#331a3c"}" fill-rule="evenodd"/></svg>`;

// Contratos: se marcan a mano y empiezan de cero cada lunes.
const week = () => Math.floor((Date.now() / 864e5 + 3) / 7);
const contracts = id => { const c = val("c:" + id); return c && c.w === week() ? c.n : null; };
const mark = (d, c) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="${c}" stroke-width="4"/></svg>`;
function contractRow(id, dark) {
  const n = contracts(id);
  return `<div class="meta">${n === null ? mark("M5 12H19", dark ? "#d6c3de" : "#6f5a79") : n === 3 ? mark("M4 12L10 18L20 6", dark ? "#8fd6b4" : "#22625f") : mark("M6 6L18 18M18 6L6 18", dark ? "#ff9d80" : "#b23a24")}<span>Contratos: ${n === null ? "sin marcar" : n + " de 3"}</span></div>`;
}
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const myId = () => cfg.name ? all().find(p => same(p[1], cfg.name))?.[0] : 0;
function onlineHtml(id) {
  const name = all().find(p => p[0] === id)?.[1] || "";
  const list = Object.entries(people).filter(([k]) => k !== salaUser).map(x => x[1]);
  if (sala && cfg.name) list.push({name: cfg.name, voice: !!voice, playing});
  const me = list.filter(p => same(p.name, name)), on = me.length > 0, play = me.some(p => p.playing), v = me.some(p => p.voice);
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${play ? '<path fill="currentColor" fill-rule="evenodd" d="M7 6H17Q22 6 23 15Q23 19 20 19Q18 19 16 16H8Q6 19 4 19Q1 19 1 15Q2 6 7 6ZM7 9V11H5V13H7V15H9V13H11V11H9V9ZM16 10V13H19V10Z"/>' : `<circle cx="12" cy="12" r="6" fill="${on ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.5"/>`}</svg><span>${play ? "Jugando Dota 2" : v ? "En la página, en voz" : on ? "En la página" : "Desconectado"}</span>`;
}
const online = id => `<div class="meta" data-on="${id}">${onlineHtml(id)}</div>`;
showOnline = () => document.querySelectorAll("[data-on]").forEach(x => { x.innerHTML = onlineHtml(+x.dataset.on); });

const line = p => p.error ? "No se pudo cargar" : p.n ? `${p.w} ganadas, ${p.n - p.w} perdidas${p.ok ? "" : `. Le faltan ${MIN[days] - p.n} para clasificar`}` : p.hidden ? "Partidas ocultas" : "Sin partidas en este periodo";
const roleOf = id => val("r:" + id) || 0;
function deckCard(p) {
  const t = p.apo.t, color = BADGE[p.badge][1];
  return `<li class="c"><div class="face" style="background:${color}">${icon(p.badge)}<span class="num">${p.pos || "–"}</span>${/^https:/.test(p.img || "") ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : ""}</div>
<span class="nm num">${esc(p.name)}</span><b>${t}</b>${p.n ? `<span><span class="wr">${pct(p.wr)}</span> de victorias</span>` : ""}
<p>${line(p)}. ${medal(p.tier)}.</p><div class="meta"><b>${POS[roleOf(p.id)]}</b></div>${contractRow(p.id)}${online(p.id)}
<button data-card="${p.id}" aria-label="Ver carta de ${esc(p.name)}">Ver carta</button></li>`;
}
function detail(p) {
  return `${p.n ? `<div class="stats"><div><span class="num">${p.kda.toFixed(2)}</span><span class="dim">KDA</span></div><div><span class="num">${p.gpm || "–"}</span><span class="dim">Oro por minuto</span></div><div><span class="num">${p.streak} ${won(p.m[0]) ? "ganadas" : "perdidas"}</span><span class="dim">Racha actual</span></div></div>
<span class="dim">Últimas partidas, la más reciente primero</span><div class="form">${p.m.slice(0, 20).map(x => `<button data-avg="${+x.match_id}" class="${won(x) ? "" : "l"}" title="${esc(heroName(x.hero_id))}, ${kdaText(x)}, ${ago(x.start_time)}">${won(x) ? "G" : "P"}</button>`).join("")}</div><p style="margin:0 0 14px" data-es="1"><button class="go2" data-avl="${p.id}">${window.idioma?.en ? "See all matches" : "Ver todas sus partidas"}</button></p>
<table><tr><th>Héroe</th><th>Partidas</th><th>Victorias</th></tr>${p.heroes.map(([h, o]) => `<tr><td>${esc(heroName(h))}</td><td>${o.n}</td><td>${pct(o.w / o.n)}</td></tr>`).join("")}</table>` : `<p>En Steam: ${esc(p.nick || "sin nombre")}</p>`}
<p style="margin-top:12px"><button data-avz="${p.id}" data-es="1">${window.idioma?.en ? "Advanced statistics" : "Estadísticas avanzadas"}</button></p>`;
}
const row = (p, open) => `<details class="p ${p.badge === "corona" ? "first" : ""}" data-id="${p.id}" ${open ? "open" : ""}><summary><span class="pos num">${p.pos || "–"}</span>${icon(p.badge, "ico")}<span><span class="name">${esc(p.name)}</span>, ${p.apo.t.toLowerCase()}<br><span class="dim">${POS[roleOf(p.id)]}. ${medal(p.tier)}. ${line(p)}</span></span><span class="big num">${p.n ? pct(p.wr) : ""}</span></summary>
<div class="more">${contractRow(p.id, 1)}${online(p.id)}<p style="margin-top:10px"><button data-card="${p.id}">Rol y grupo</button></p>${detail(p)}</div></details>`;

// Grupos propios de hasta 5. Quien no tiene grupo cae en uno automático, por orden del ranking.
function teams(s) {
  const own = Object.entries(shared).filter(([k, e]) => k[0] === "g" && e.v !== null).map(([k, e]) => {
    const id = k.slice(2);
    return {id, name: e.v, list: s.filter(p => val("m:" + p.id) === id).sort((a, b) => shared["m:" + a.id].at - shared["m:" + b.id].at).slice(0, 5)};
  });
  const used = new Set(own.flatMap(g => g.list.map(p => p.id))), free = s.filter(p => !used.has(p.id));
  own.forEach(g => { const r = g.list.filter(p => p.n); g.wr = r.length ? r.reduce((a, p) => a + p.wr, 0) / r.length : -1; });
  own.sort((a, b) => b.wr - a.wr);
  return {own, auto: five(free)};
}
const five = l => Array.from({length: Math.ceil(l.length / 5)}, (_, i) => l.slice(i * 5, i * 5 + 5));
function teamHtml(g, i, auto) {
  const by = [], rest = [];
  g.list.forEach(p => { const r = roleOf(p.id); r && !by[r] ? by[r] = p : rest.push(p); });
  const miss = [1, 2, 3, 4, 5].filter(r => !by[r]).slice(0, 5 - g.list.length), r = g.list.filter(p => p.n);
  const avg = r.length ? pct(r.reduce((a, p) => a + p.wr, 0) / r.length) + " de victorias en promedio" : "Sin partidas visibles";
  const me = myId(), mineIn = g.list.some(p => p.id === me);
  return `<section class="team"><header><h3>${auto ? "Escuadra " + (i + 1) : esc(g.name)}</h3><span>${avg}, ${g.list.length} de 5</span>${auto ? "" : `${mineIn ? `<button data-leave="1">Salir</button>` : me && g.list.length < 5 ? `<button data-join="${g.id}">Unirme</button>` : ""}<button data-delg="${g.id}">Borrar grupo</button>`}</header>
<ul class="deck">${[...[1, 2, 3, 4, 5].filter(r => by[r]).map(r => by[r]), ...rest].map(deckCard).join("")}${auto ? "" : miss.map(r => `<li class="empty">Falta ${POS[r]}</li>`).join("")}</ul></section>`;
}
function drawList() {
  const s = rankAll(), open = new Set([...document.querySelectorAll("#list details[open]")].map(x => +x.dataset.id));
  const act = document.activeElement?.dataset?.card;
  let h;
  if (mode === "lista") h = s.map(p => row(p, open.has(p.id))).join("");
  else if (mode === "grupos") {
    const t = teams(s);
    h = (t.own.length ? "" : "<p>Todavía no hay grupos propios. Pulsa «Crear grupo» y ponle nombre. Mientras tanto, el mazo se reparte solo de 5 en 5.</p>") + t.own.map(g => teamHtml(g)).join("") + (t.auto.length && t.own.length ? "<h2>Sin grupo propio</h2>" : "") + t.auto.map((l, i) => teamHtml({list: l}, i, true)).join("");
  } else h = five(s).map((l, i) => `${s.length > 5 ? `<h2>${l.length > 1 ? `Del ${i * 5 + 1} al ${i * 5 + l.length}` : `Puesto ${i * 5 + 1}`}</h2>` : ""}<ul class="deck">${l.map(deckCard).join("")}</ul>`).join("");
  $("list").innerHTML = h;
  if (act) document.querySelector(`#list [data-card="${act}"]`)?.focus();
  $("modes").innerHTML = Object.entries(MODES).map(([k, t]) => `<button data-mode="${k}" aria-pressed="${k === mode}">${t}</button>`).join("");
}

// Carta abierta: rol, grupo y contratos
let sheetId = 0;
function drawSheet() {
  const s = rankAll(), p = s.find(x => x.id === sheetId), d = $("sheet");
  if (!p) return d.close();
  const own = teams(s).own, g = own.find(x => x.list.some(q => q.id === p.id))?.id || "", c = contracts(p.id);
  d.innerHTML = `<div class="hd"><svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><path d="${ICON[p.badge]}" fill="${BADGE[p.badge][1]}" fill-rule="evenodd"/></svg><h2>${esc(p.name)}</h2><button data-close="1">Cerrar</button></div>
<div class="two"><label>Rol<select data-set="r">${POS.map((t, i) => `<option value="${i}" ${i === roleOf(p.id) ? "selected" : ""}>${t}</option>`).join("")}</select></label>
<label>Grupo<select data-set="m"><option value="">Sin grupo propio</option>${own.map(x => `<option value="${x.id}" ${x.id === g ? "selected" : ""} ${x.list.length > 4 && x.id !== g ? "disabled" : ""}>${esc(x.name)}, ${x.list.length} de 5</option>`).join("")}</select></label></div>
<fieldset><legend>Contratos del clan cumplidos esta semana</legend><div class="bar">${[0, 1, 2, 3].map(n => `<button data-con="${n}" aria-pressed="${n === c}">${n}</button>`).join("")}</div></fieldset>
<p class="dim">${sala ? "Los demás ven los cambios al momento." : "Entra al chat con tu nombre para que los demás vean los cambios."}</p>
${detail(p)}${added.some(x => x[0] === p.id) ? `<button data-q="${p.id}">Quitar del mazo</button>` : ""}`;
}

// Dibujos propios, uno por tipo de noticia
const K = "#331a3c";
const scene = (a, b, sun, body) => `<svg viewBox="0 0 350 400" aria-hidden="true"><path fill="${a}" d="M0 0H350V400H0Z"/><path fill="${b}" d="M175 170L-20-30H60ZM175 170L140-30H210ZM175 170L290-30H370ZM175 170L380 90V160ZM175 170L-20 90V160ZM175 170L380 260V330ZM175 170L-20 260V330Z"/><circle cx="175" cy="150" r="96" fill="${sun}"/><path d="M0 340Q90 312 180 334T350 326V400H0Z" fill="${K}"/>${body}</svg>`;
const ART = {
  cabeza: ["El Descabezado", () => scene("#c4472f", "#e0663f", "#f3b83f", `<path d="M112 160Q60 260 74 368L132 352L175 372L220 352L276 368Q290 260 238 160Z" fill="#2f7f7a"/><path d="M112 160Q84 250 92 340L118 330L130 170Z" fill="#22625f"/><path d="M136 280H168V372H128ZM182 280H214L222 372H182Z" fill="${K}"/><path d="M142 290H162V352H138ZM188 290H208L212 352H188Z" fill="#a9a0c8"/><path d="M112 160Q175 136 238 160L230 246Q222 292 175 298Q128 292 120 246Z" fill="${K}"/><path d="M124 168Q175 148 226 168L219 244Q212 280 175 286Q138 280 131 244Z" fill="#d8d2ea"/><path d="M175 156Q202 158 226 168L219 244Q212 280 175 286Z" fill="#a9a0c8"/><path d="M175 156V286M136 206Q175 222 214 206M134 236Q175 252 216 236" stroke="${K}" stroke-width="5" fill="none"/><ellipse cx="175" cy="153" rx="38" ry="14" fill="${K}"/><ellipse cx="175" cy="152" rx="26" ry="8" fill="#c4472f"/><path d="M165 136Q150 114 166 96T160 58M186 134Q204 110 188 90T196 48" stroke="${K}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M66 206Q62 150 104 146Q136 146 138 176L130 200Q98 190 66 206ZM284 206Q288 150 246 146Q214 146 212 176L220 200Q252 190 284 206Z" fill="${K}"/><path d="M77 190Q78 158 105 156Q126 156 128 174L123 187Q100 181 77 190Z" fill="#d8d2ea"/><path d="M273 190Q272 158 245 156Q224 156 222 174L227 187Q250 181 273 190Z" fill="#a9a0c8"/><path d="M78 196L66 246L112 282L128 258L98 234L110 188ZM272 196L286 240L262 282L240 268L254 238L240 190Z" fill="${K}"/><g transform="translate(246 292) rotate(10)"><path d="M-44 36V-8Q-40-52 0-56Q40-52 44-8V36L0 50Z" fill="${K}"/><path d="M-34 28V-6Q-30-42 0-46Q30-42 34-6V28L0 40Z" fill="#f3b83f"/><path d="M-27-10H-7V4H-27ZM7-10H27V4H7Z" fill="${K}"/><path d="M0-46V40M-14 18V28M14 18V28" stroke="${K}" stroke-width="5"/><path d="M-6-56Q-2-86 34-84Q18-74 22-60Z" fill="#2f7f7a" stroke="${K}" stroke-width="5"/></g>`)],
  lapida: ["La Lápida", x => scene("#23504e", "#2f6a66", "#f0e2ae", `<path d="M84 352V170Q88 84 175 80Q262 84 266 170V352Z" fill="${K}"/><path d="M96 344V172Q100 96 175 92Q250 96 254 172V344Z" fill="#d8d2ea"/><path d="M226 112Q253 130 254 172V344H226Z" fill="#a9a0c8"/><path d="M112 130L128 146L118 158L132 172" stroke="${K}" stroke-width="5" fill="none"/><text x="172" y="226" text-anchor="middle" font-family="Grenze Gotisch,serif" font-weight="900" font-size="${Math.min(40, 190 / Math.max(4, x.who.length) * 1.5).toFixed(0)}" fill="${K}">${esc(x.who)}</text><text x="172" y="272" text-anchor="middle" font-family="Grenze,serif" font-weight="700" font-size="36" fill="${K}">${x.m ? kdaText(x.m) : ""}</text><path d="M40 372V306Q40 296 48 296T56 306V328V284Q57 274 65 274T74 284V326V290Q75 281 82 281T90 290V334L102 318Q111 314 113 324L96 356V372Z" fill="#c3cf8a" stroke="${K}" stroke-width="6"/><path d="M286 360Q290 332 280 316M298 360Q300 338 314 324" stroke="#c3cf8a" stroke-width="6" fill="none"/>`)],
  trofeo: ["La Corona", () => scene("#d98a2b", "#eba445", "#f6e7b8", `<path d="M128 352H222V326H128Z" fill="#c4472f" stroke="${K}" stroke-width="9"/><path d="M104 118Q56 116 62 164Q70 208 122 214M246 118Q294 116 288 164Q280 208 228 214" stroke="${K}" stroke-width="26" fill="none"/><path d="M104 118Q56 116 62 164Q70 208 122 214M246 118Q294 116 288 164Q280 208 228 214" stroke="#f3b83f" stroke-width="10" fill="none"/><path d="M100 96H250Q254 220 192 244V290L214 326H136L158 290V244Q96 220 100 96Z" fill="#f3b83f" stroke="${K}" stroke-width="9"/><path d="M206 101H245Q246 206 196 236Q216 180 206 101Z" fill="#d98a2b"/><path d="M132 74L140 26L160 48L175 14L190 48L210 26L218 74Z" fill="#c4472f" stroke="${K}" stroke-width="9"/><path d="M175 128L185 152L211 153L191 169L198 194L175 180L152 194L159 169L139 153L165 152Z" fill="${K}"/>`)],
  espada: ["La Espada Ardiente", () => scene("#2f7f7a", "#3f9a92", "#f3b83f", `<path d="M175 14Q202 60 226 74Q216 100 246 126Q234 150 252 186Q240 236 214 262H136Q106 236 98 186Q116 150 104 126Q134 100 124 74Q152 58 175 14Z" fill="#c4472f" stroke="${K}" stroke-width="8"/><path d="M175 60Q192 96 208 112Q202 136 222 160Q214 220 200 250H150Q134 220 128 160Q148 136 142 112Q160 94 175 60Z" fill="#f3b83f"/><path d="M160 104L175 72L190 104L194 262H156Z" fill="#f1e8f5" stroke="${K}" stroke-width="8"/><path d="M175 84V258" stroke="${K}" stroke-width="5"/><path d="M106 262H244V286H106Z" fill="#a9a0c8" stroke="${K}" stroke-width="8"/><path d="M162 286H188V336H162Z" fill="#7a3f8c" stroke="${K}" stroke-width="8"/><circle cx="175" cy="350" r="17" fill="#f3b83f" stroke="${K}" stroke-width="8"/>`)],
  escudo: ["El Escudo Roto", () => scene("#7a3f63", "#93537a", "#e79a7c", `<g stroke="${K}" stroke-width="9"><path d="M78 92H166L148 146L180 182L152 230L168 316Q88 284 78 176Z" fill="#8fc4bd" transform="rotate(-6 120 200)"/><path d="M190 92H276V176Q264 280 188 318L172 234L204 184L170 146Z" fill="#5f9f97" transform="rotate(8 230 200)"/></g><path d="M98 116H130L124 146H100Z" fill="#c9e4df" transform="rotate(-6 120 200)"/><path d="M60 358L84 330L104 356ZM230 366L252 340L282 362ZM152 372L166 350L186 370Z" fill="#8fc4bd"/><path d="M170 60L180 30M140 66L128 40M204 66L222 42" stroke="${K}" stroke-width="7" stroke-linecap="round"/>`)],
  fantasma: ["El Fantasma", () => scene("#4d4a8a", "#5f5ca3", "#b8addb", `<path d="M175 62Q262 66 262 180V344L232 318L204 344L175 318L146 344L118 318L88 344V180Q88 66 175 62Z" fill="#f1e8f5" stroke="${K}" stroke-width="9"/><path d="M212 74Q257 96 257 180V332L232 311L216 326Q232 200 212 74Z" fill="#cfc3e2"/><path d="M126 150H160V190H126ZM190 150H224V190H190Z" fill="${K}"/><path d="M134 158H146V170H134ZM198 158H210V170H198Z" fill="#fff"/><path d="M158 218Q175 206 192 218V240H158Z" fill="${K}"/><path d="M88 214Q50 214 48 252Q72 246 90 258M262 214Q300 214 302 252Q278 246 260 258" fill="#f1e8f5" stroke="${K}" stroke-width="9"/>`)],
  desvelado: ["El Desvelado", () => scene("#2c3566", "#36407a", "#f0e2ae", `<circle cx="214" cy="122" r="80" fill="#2c3566"/><path d="M60 60V84M48 72H72M290 206V226M280 216H300M54 206V222M46 214H62" stroke="#f0e2ae" stroke-width="5"/><path d="M102 206H248Q292 210 304 306Q306 352 270 352Q246 350 226 312H124Q104 350 80 352Q44 352 46 306Q58 210 102 206Z" fill="#c4472f" stroke="${K}" stroke-width="9"/><path d="M112 232H134V250H152V272H134V290H112V272H94V250H112Z" fill="#f1e8f5" stroke="${K}" stroke-width="6"/><circle cx="238" cy="244" r="12" fill="#f3b83f" stroke="${K}" stroke-width="6"/><circle cx="238" cy="284" r="12" fill="#8fd6b4" stroke="${K}" stroke-width="6"/><circle cx="214" cy="264" r="12" fill="#8fc4bd" stroke="${K}" stroke-width="6"/><circle cx="264" cy="264" r="12" fill="#e79a7c" stroke="${K}" stroke-width="6"/><path d="M174 206Q176 170 206 172T234 138" stroke="${K}" stroke-width="8" fill="none"/>`)],
  busca: ["Se Busca", () => scene("#6f7d3a", "#82914a", "#ddd0a8", `<path d="M166 40H184V372H166Z" fill="#7a4a34" stroke="${K}" stroke-width="7"/><path d="M78 86L268 74L276 306L212 298L190 314L84 308Z" fill="#f1e8f5" stroke="${K}" stroke-width="9"/><text x="176" y="126" text-anchor="middle" transform="rotate(-3 176 126)" font-family="Grenze Gotisch,serif" font-weight="900" font-size="36" fill="${K}">Se busca</text><path d="M112 280Q116 232 152 226Q128 200 136 174Q148 146 176 146Q206 146 216 174Q222 202 200 226Q236 232 240 280Z" fill="${K}"/><text x="176" y="208" text-anchor="middle" font-family="Grenze Gotisch,serif" font-weight="900" font-size="58" fill="#f3b83f">?</text><circle cx="175" cy="88" r="8" fill="#c4472f"/>`)]
};
let slide = 0, stopped = false, sig = "", total = 0, lastMove = Date.now();
function drawHero() {
  $("hero").hidden = view !== "rank";
  const n = news().slice(0, 8), k = JSON.stringify(n.map(x => [x.title, x.text]));
  if (k === sig) return;
  sig = k; const cs = eligeCartas(n); total = n.length; slide = 0; lastMove = Date.now();
  $("hero").innerHTML = !total ? "" : `<div class="slides">${n.map((x, i) => {
    const f = (ART[x.art] || ART.busca)[1], t = cs[i].t, who = x.who;
    return `<article class="slide"><div class="pic">${f(x)}<b class="num"${(l => l > 5 ? ` style="--z:${(4.8 / l).toFixed(2)};--y:${Math.min(1, 7.4 / l).toFixed(2)}"` : "")(Math.max(...String(t).replace(/<[^>]*>/g, "").split(/\s+/).map(w => w.length)))}>${t}</b>${esc(who)}</div><div><h2>${esc(x.title)}</h2><p>${esc(x.text)}${x.at ? ` <span class="dim">${ago(x.at)}.</span>` : ""}</p>${x.m ? `<a class="go2" href="https://www.opendota.com/matches/${x.m.match_id}" target="_blank" rel="noopener">Ver partida</a>` : ""}</div></article>`;
  }).join("")}</div>${total > 1 ? `<div class="ctl"><button data-go="-1" aria-label="Noticia anterior">Anterior</button><span id="cnt"></span><button data-go="1" aria-label="Noticia siguiente">Siguiente</button><button data-stop="1">${stopped ? "Reanudar" : "Pausar"}</button></div>` : ""}`;
  show(0);
}
function show(i) {
  if (!total) return;
  slide = (i + total) % total; lastMove = Date.now();
  document.querySelectorAll(".slide").forEach((x, j) => x.classList.toggle("on", j === slide));
  if ($("cnt")) $("cnt").textContent = `${slide + 1} de ${total}`;
}
setInterval(() => {
  if (stopped || total < 2 || view !== "rank" || document.hidden || $("sheet").open || $("hero").matches(":hover") || $("hero").querySelector(":focus-visible")) { lastMove = Math.max(lastMove, Date.now() - 4000); return; }
  if (Date.now() - lastMove >= 7000) show(slide + 1);
}, 500);

const drawAll = draw;
draw = function () {
  drawAll();
  $("modes").hidden = view !== "rank";
  $("range").hidden = view === "news" || view === "chat";
  drawHero(); drawList();
};
sharedChanged = () => {
  const a = document.activeElement;
  if (!cfg.name && a?.id !== "sname") drawSala();
  if (!data) return;
  const ids = data.players.map(p => p.id + p.name).join();
  if (ids !== all().map(p => p[0] + p[1]).join()) load(); else draw();
  if ($("sheet").open && !$("sheet").contains(a?.closest("select"))) drawSheet();
};
const edit = (k, v) => { put(k, v); draw(); };
document.addEventListener("click", e => {
  if (e.target === $("sheet")) return $("sheet").close();
  const b = e.target.closest("button"), d = b?.dataset;
  if (!d) return;
  if (d.mode) { mode = d.mode; try { localStorage.setItem("dota-vista", mode); } catch (x) {} drawList(); }
  if (d.go) show(slide + +d.go);
  if (d.stop) { stopped = !stopped; b.textContent = stopped ? "Reanudar" : "Pausar"; b.blur(); }
  if (d.card) { sheetId = +d.card; drawSheet(); $("sheet").showModal(); }
  if (d.close) $("sheet").close();
  if (d.con) { edit("c:" + sheetId, {w: week(), n: +d.con}); drawSheet(); document.querySelector(`[data-con="${d.con}"]`)?.focus(); }
  if (d.join) edit("m:" + myId(), d.join);
  if (d.leave) edit("m:" + myId(), null);
  if (d.delg) dialogo.si("El grupo se borra para todos. ¿Seguro?").then(v => { if (v) edit("g:" + d.delg, null); });
});
document.addEventListener("change", e => {
  const k = e.target.dataset.set;
  if (k) edit(k + ":" + sheetId, k === "r" ? +e.target.value : e.target.value || null);
});
$("addg").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("gname").value.trim();
  if (!name) return;
  const id = crypto.randomUUID().slice(0, 8), me = myId();
  put("g:" + id, name);
  if (me) put("m:" + me, id);
  e.target.reset(); e.target.hidden = true; $("openg").setAttribute("aria-expanded", "false");
  mode = "grupos"; draw();
  $("msg").textContent = `El grupo ${name} ya está creado${me ? " y estás dentro" : ". Abre una carta para meter a alguien"}. ${sharedNote()}`;
});
drawSala();
if (data) draw();
