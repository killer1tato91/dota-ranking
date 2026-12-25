// Torneos: por jugadores o por grupos, con eliminación directa, fase de grupos o liga. Simulados o jugados de verdad.
document.head.insertAdjacentHTML("beforeend", `<style>
@media(min-width:1240px){main{margin:0;align-self:start}}
#view{margin-top:18px}
#nt{display:grid;gap:14px}
#nt .two{align-items:end}#nt label{margin:0}
.quien{display:flex;flex-wrap:wrap;gap:8px}
.quien label{display:flex;align-items:center;gap:8px;background:var(--bg);border-radius:10px;padding:8px 12px;margin:0;cursor:pointer}
.quien input{width:20px;height:20px;min-height:0;margin:0;accent-color:var(--gold)}
.tor{background:var(--panel);border-radius:18px;padding:16px;margin:0 0 18px}
.tor h2{margin:0;overflow-wrap:anywhere}
.tor h3{font:900 26px/1.1 "Grenze Gotisch",serif;margin:18px 0 8px}
.cab{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center}.cab div{flex:1 1 240px;min-width:0}
.gan{color:var(--gold);font-size:34px;margin:12px 0 0}
.llave{display:flex;gap:18px;overflow-x:auto;padding-bottom:8px}
.llave section{flex:0 0 232px;display:flex;flex-direction:column;justify-content:space-around;gap:12px}
.llave h3{margin:0}
.jue{background:var(--bg);border-radius:10px;padding:8px 10px}
.jue div{display:flex;justify-content:space-between;gap:10px}
.jue span{overflow-wrap:anywhere}.jue .g{color:var(--rad);font-weight:700}.jue .p0{color:var(--dim)}
.jue select{min-height:44px;font-size:16px;margin-top:6px;padding:6px}
.gru{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:18px}
.gru .jue{margin-top:8px}
.pasa td:first-child{color:var(--rad);font-weight:700}
.jue time{display:block;color:var(--dim);font-size:14px;margin-bottom:2px}
.prem{display:grid;grid-template-columns:repeat(3,auto);justify-content:start;gap:6px 24px;list-style:none;margin:14px 0 6px;padding:0}.prem b{display:block;font-size:26px;color:var(--gold)}.prem li:first-child b{font-size:34px}.prem li{display:flex;flex-direction:column;justify-content:flex-end}
</style>`);
const FORMATO = {ko: "Eliminación directa", gr: "Fase de grupos y eliminación", li: "Liga, todos contra todos"};
const MINIMO = {ko: 2, gr: 4, li: 2}, TKEY2 = "dota-torneos";

// Los torneos viajan por el chat igual que los grupos. Solo se acepta lo que tiene esta forma.
function torneoOk(v) {
  return v && typeof v === "object" && typeof v.n === "string" && v.n.trim() && v.n.length <= 24 && ["j", "g"].includes(v.u) && !!FORMATO[v.f] && [1, 3, 5].includes(v.b) && typeof v.real === "boolean" && Number.isFinite(v.at) &&
    Array.isArray(v.parts) && v.parts.length >= MINIMO[v.f] && v.parts.length <= 32 && v.parts.every(p => p && typeof p.n === "string" && p.n.trim() && p.n.length <= 24 && Number.isFinite(p.p) && p.p >= 0 && p.p <= 100 && Array.isArray(p.m) && p.m.length > 0 && p.m.length <= 5 && p.m.every(idOk)) &&
    [v.ini, v.cada, v.cuota, v.pct].every(n => n === undefined || Number.isFinite(n) && n >= 0) && (v.rep === undefined || Array.isArray(v.rep) && v.rep.length === 3 && v.rep.every(n => n >= 0 && n <= 100));
}
// Premios: lo que pagan todos, menos la parte del servidor, repartido entre los tres primeros.
function premios(t) {
  if (!t.cuota) return null;
  const x = t.u === "g" ? 5 : 1, total = t.cuota * x * t.parts.length, queda = total * (100 - (t.pct ?? 10)) / 100;
  return {x, total, queda, l: (t.rep || [50, 30, 20]).map(p => queda * p / 100)};
}
const dolar = n => "$" + (Math.floor(n * 100 + 1e-6) / 100).toFixed(2).replace(/\.00$/, "");
const cuandoT = n => new Date(n).toLocaleString("es", {weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit"});
const validaAntes = validEntry, guardaAntes = save;
validEntry = function (k, e) {
  const t = k.slice(0, 2);
  if (t !== "t:" && t !== "x:") return validaAntes(k, e);
  if (!e || !Number.isFinite(e.at) || e.at > Date.now() + 3e5) return false;
  if (t === "t:") return /^t:[\w-]{1,12}$/.test(k) && (e.v === null || torneoOk(e.v));
  return /^x:[\w-]{1,12}\.\w{1,12}$/.test(k) && (e.v === null || (Array.isArray(e.v) && e.v.length === 2 && e.v.every(n => [0, 1, 2, 3].includes(n))));
};
save = function () { guardaAntes(); keep(TKEY2, Object.fromEntries(Object.entries(shared).filter(([k]) => /^[tx]:/.test(k)))); };
take(readJson(TKEY2, {}));

// Partidas en las que jugaron unos contra otros
const uno = m => m.lobby_type === 8 || m.game_mode === 21;
function cruces() {
  const all = new Map();
  data.players.forEach(p => p.m.forEach(m => {
    const c = all.get(m.match_id) || {id: m.match_id, at: m.start_time, m, a: [], b: []};
    (m.player_slot < 128 ? c.a : c.b).push(p.id);
    all.set(m.match_id, c);
  }));
  return [...all.values()].filter(c => c.a.length && c.b.length).sort((x, y) => x.at - y.at);
}
const junta = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " y " + l.at(-1);
function crucesHtml() {
  const nom = id => data.players.find(p => p.id === id)?.name || "?", l = cruces().reverse().slice(0, 10);
  return `<h2>Cuando jugaron entre ustedes</h2>${l.map(c => {
    const n1 = c.a.length, n2 = c.b.length, solo = uno(c.m) || (c.m.lobby_type === 1 && n1 + n2 === 2);
    const tipo = solo ? "1 contra 1" : n1 === 5 && n2 === 5 ? "5 contra 5 en equipo" : `${n1} contra ${n2} de los nuestros, ${kindOf(c.m)}`;
    return `<div class="n"><b>${esc(junta(c.a.map(nom)))} contra ${esc(junta(c.b.map(nom)))}</b><p>Ganó ${esc(junta((c.m.radiant_win ? c.a : c.b).map(nom)))}. ${tipo}.</p><span class="dim">${ago(c.at)}. </span><a class="dim" href="https://www.opendota.com/matches/${c.id}" target="_blank" rel="noopener">Ver partida</a></div>`;
  }).join("") || "<p>En los últimos 90 días no hay partidas visibles de unos contra otros.</p>"}<p class="dim">Solo se detectan partidas que OpenDota tenga y de jugadores con los datos públicos activados.</p>`;
}

// Cálculo de un torneo. Todo sale de los datos guardados, así que a todos les da lo mismo.
function azar(s) { let a = mix(s); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const siembra = n => { let s = [0]; while (s.length < n) { const l = s.length * 2 - 1; s = s.flatMap(i => [i, l - i]); } return s; };
function calcula(id, t) {
  const usados = new Set(), reales = t.real ? cruces().filter(c => c.at * 1000 >= t.at) : [];
  const juego = (mk, a, b, bo) => {
    const g = {mk, a, b, bo, x: 0, y: 0, fin: false}, hace = (bo + 1) / 2;
    if (a === null || b === null) { g.pasa = true; g.gana = a === null ? b : a; return g; }
    if (a === undefined || b === undefined) return g;
    const A = t.parts[a], B = t.parts[b];
    if (!t.real) { const r = azar(id + mk), pa = 1 / (1 + 10 ** ((B.p - A.p) / 40)); while (g.x < hace && g.y < hace) r() < pa ? g.x++ : g.y++; }
    else {
      const man = val(`x:${id}.${mk}`);
      if (man) { [g.x, g.y] = man; g.mano = true; }
      else for (const c of reales) {
        if (g.x === hace || g.y === hace) break;
        if (usados.has(c.id)) continue;
        const en = (l, q) => q.m.filter(i => l.includes(i)).length, min = q => Math.max(1, Math.ceil(q.m.length / 2));
        const dir = en(c.a, A) >= min(A) && en(c.b, B) >= min(B), rev = en(c.b, A) >= min(A) && en(c.a, B) >= min(B);
        if (!(dir || rev) || (t.u === "j" && !uno(c.m) && c.m.lobby_type !== 1)) continue;
        usados.add(c.id); g.auto = true;
        c.m.radiant_win === dir ? g.x++ : g.y++;
      }
    }
    g.fin = g.x === hace || g.y === hace;
    if (g.fin) g.gana = g.x > g.y ? a : b;
    return g;
  };
  const tabla = (l, js) => l.map(i => {
    const f = {i, pj: 0, v: 0, d: 0, dif: 0};
    js.filter(g => g.fin && (g.a === i || g.b === i)).forEach(g => { const s = g.a === i ? 1 : -1; f.pj++; g.gana === i ? f.v++ : f.d++; f.dif += s * (g.x - g.y); });
    return f;
  }).sort((p, q) => q.v - p.v || q.dif - p.dif || p.i - q.i);
  const liga = (l, pre, bo) => { const js = []; l.forEach((a, i) => l.slice(i + 1).forEach((b, j) => js.push(juego(`${pre}${i}_${i + 1 + j}`, a, b, bo))));
    const dias = []; js.forEach(g => { let d = 0; while (dias[d]?.has(g.a) || dias[d]?.has(g.b)) d++; (dias[d] ||= new Set()).add(g.a).add(g.b); g.dia = d; });
    return {js, tabla: tabla(l, js), fin: js.every(g => g.fin), dias: dias.length}; };
  const llave = pares => {
    const rondas = [pares.map(([a, b], i) => juego("r0_" + i, a, b, t.b))];
    while (rondas.at(-1).length > 1) { const u = rondas.at(-1), k = rondas.length; rondas.push(Array.from({length: u.length / 2}, (_, i) => juego(`r${k}_${i}`, u[2 * i].gana, u[2 * i + 1].gana, t.b))); }
    return rondas;
  };
  // Quien pierde en semifinales juega por el tercer lugar.
  const pierde = g => g.pasa ? null : g.fin ? g.gana === g.a ? g.b : g.a : undefined;
  const cierra = (o, desde) => {
    const R = o.rondas; R.forEach((l, k) => l.forEach(g => g.dia = desde + k));
    if (R.length > 1) { o.tercero = juego("r3p", ...R.at(-2).map(pierde), t.b); o.tercero.dia = desde + R.length - 1; }
    const f = R.at(-1)[0]; o.campeon = f.gana; o.podio = [f.gana, pierde(f), o.tercero?.gana]; return o;
  };
  const n = t.parts.length, idx = t.parts.map((_, i) => i);
  if (t.f === "li") { const l = liga(idx, "l", t.b); return {grupos: [l], campeon: l.fin ? l.tabla[0].i : undefined, podio: l.fin ? l.tabla.slice(0, 3).map(f => f.i) : []}; }
  if (t.f === "ko") {
    let s = 2; while (s < n) s *= 2;
    const o = siembra(s).map(i => i < n ? i : null), rondas = llave(Array.from({length: s / 2}, (_, i) => [o[2 * i], o[2 * i + 1]]));
    return cierra({rondas}, 0);
  }
  const G = n >= 24 ? 8 : n >= 12 ? 4 : 2, gs = Array.from({length: G}, () => []);
  idx.forEach(i => { const f = Math.floor(i / G), c = i % G; gs[f % 2 ? G - 1 - c : c].push(i); });
  const grupos = gs.map((l, i) => liga(l, "g" + i + "_", 1)), listo = grupos.every(g => g.fin);
  const rondas = llave(siembra(G).map(i => [listo ? grupos[i].tabla[0].i : undefined, listo ? grupos[G - 1 - i].tabla[1].i : undefined]));
  return cierra({grupos, rondas}, Math.max(...grupos.map(g => g.dias)));
}

const LUGAR = ["1er lugar", "2do lugar", "3er lugar"];
function premiosHtml(t, r) {
  const P = premios(t), nom = i => esc(t.parts[i].n), hay = i => i !== undefined && i !== null;
  const cab = t.ini && !hay(r.campeon) ? `<p style="margin:12px 0 0"><b>Empieza el ${cuandoT(t.ini)}</b> <span class="dim">en tu hora.</span></p>` : "";
  if (!P) return cab + (hay(r.campeon) ? `<p class="num gan">Campeón: ${nom(r.campeon)}</p>` : "");
  return `${cab}<ul class="prem">${P.l.map((n, i) => `<li><span>${LUGAR[i]}</span><b class="num">${dolar(n)}</b><span class="dim">${P.x > 1 ? `${dolar(n / P.x)} por jugador` : ""}</span>${hay(r.podio?.[i]) ? `<span class="g">${nom(r.podio[i])}</span>` : ""}</li>`).join("")}</ul>
<p class="dim">${P.x > 1 ? `Inscripción: ${dolar(t.cuota)} por jugador, ${dolar(t.cuota * 5)} por equipo.` : `Inscripción: ${dolar(t.cuota)} por jugador.`} Con todos inscritos se juntan ${dolar(P.total)}: ${dolar(P.queda)} van a premios y el ${t.pct ?? 10}% queda para el servidor.</p>`;
}
let abierto = "";
const listaTorneos = () => Object.entries(shared).filter(([k, e]) => k.startsWith("t:") && e.v).map(([k, e]) => ({id: k.slice(2), ...e.v})).sort((a, b) => b.at - a.at);
function torneoHtml(t) {
  const r = calcula(t.id, t), nom = i => i === undefined ? "Por definir" : i === null ? "" : esc(t.parts[i].n);
  const juego = g => {
    if (g.pasa) return `<div class="jue"><div><span class="g">${nom(g.gana)}</span><span class="dim">Pasa directo</span></div></div>`;
    const lado = (i, n) => `<div><span class="${g.fin ? g.gana === i ? "g" : "p0" : ""}">${nom(i)}</span><b>${g.a === undefined || g.b === undefined ? "" : n}</b></div>`, h = (g.bo + 1) / 2;
    const op = [...Array(h).keys()].flatMap(k => [[h, k], [k, h]]);
    return `<div class="jue">${t.ini && !g.fin ? `<time>${cuandoT(t.ini + (g.dia || 0) * (t.cada || 3) * 36e5)}</time>` : ""}${lado(g.a, g.x)}${lado(g.b, g.y)}${t.real && g.a !== undefined && g.b !== undefined ? `<select data-res="${t.id}.${g.mk}" aria-label="Resultado de ${nom(g.a)} contra ${nom(g.b)}"><option value="">${g.auto ? "Detectado solo" : "Esperando la partida"}</option>${op.map(([x, y]) => `<option value="${x},${y}" ${g.mano && g.x === x && g.y === y ? "selected" : ""}>Gana ${nom(x > y ? g.a : g.b)}, ${Math.max(x, y)} a ${Math.min(x, y)}</option>`).join("")}</select>` : ""}</div>`;
  };
  const ronda = n => n === 1 ? "Final" : n === 2 ? "Semifinales" : n === 4 ? "Cuartos" : n === 8 ? "Octavos" : "Primera ronda";
  const grupos = r.grupos ? `<div class="gru">${r.grupos.map((g, k) => `<div><h3>${t.f === "li" ? "Clasificación" : "Grupo " + "ABCDEFGH"[k]}</h3><table><tr><th>Equipo</th><th>Jugó</th><th>Ganó</th><th>Dif.</th></tr>${g.tabla.map((f, i) => `<tr class="${t.f === "gr" ? i < 2 ? "pasa" : "" : i === 0 ? "pasa" : ""}"><td>${nom(f.i)}</td><td>${f.pj}</td><td>${f.v}</td><td>${f.dif > 0 ? "+" : ""}${f.dif}</td></tr>`).join("")}</table><details><summary style="display:block;padding:10px 0">Ver partidas</summary>${g.js.map(juego).join("")}</details></div>`).join("")}</div>${t.f === "gr" ? '<p class="dim">Pasan los dos primeros de cada grupo.</p>' : ""}` : "";
  const eq = t.u === "g" ? `<p class="dim">${t.parts.map(p => [p.n, p.m.map(i => all().find(x => x[0] === i)?.[1]).filter(Boolean)]).filter(x => x[1].length).map(([n, l]) => `${esc(n)}: ${esc(junta(l))}`).join(". ")}</p>` : "";
  return `<section class="tor"><div class="cab"><div><h2>${esc(t.n)}</h2><span class="dim">${FORMATO[t.f]}. ${t.u === "g" ? "Por grupos" : "Por jugadores"}. Mejor de ${t.b}. ${t.real ? "Jugado de verdad" : "Simulado"}.</span></div><button data-tver="">Volver</button><button data-tfec="${t.id}">Cambiar fecha</button><button data-tdel="${t.id}">Borrar</button></div>
${premiosHtml(t, r)}${eq}${grupos}${r.rondas ? `<h3>Eliminatoria</h3><div class="llave">${r.rondas.map(l => `<section><h3>${ronda(l.length)}</h3>${l.map(juego).join("")}</section>`).join("")}</div>${r.tercero && !r.tercero.pasa ? `<h3>Tercer lugar</h3><div style="max-width:232px">${juego(r.tercero)}</div>` : ""}` : ""}
${t.real ? '<p class="dim" style="margin-top:12px">Las partidas entre ustedes desde que se creó el torneo se cuentan solas. Si una no aparece, marca el resultado a mano.</p>' : ""}</section>`;
}
drawCup = function (s) {
  const l = listaTorneos(), t = l.find(x => x.id === abierto), copas = {};
  l.forEach(x => { const c = calcula(x.id, x).campeon; if (c !== undefined && c !== null) x.parts[c].m.forEach(i => copas[i] = (copas[i] || 0) + 1); });
  if (t) return torneoHtml(t);
  return `<div class="bar"><button data-tnew="1" aria-expanded="${!!formulario}">Crear torneo</button></div><div id="nthueco"></div>
<h2>Torneos</h2>${l.map(x => { const c = calcula(x.id, x).campeon; return `<div class="tor"><div class="cab"><div><b style="font-size:22px">${esc(x.n)}</b><br><span class="dim">${FORMATO[x.f]}. ${window.pases?.linea(x) ?? `${x.parts.length} ${x.u === "g" ? "grupos" : "jugadores"}. ${c !== undefined && c !== null ? "Campeón: " + esc(x.parts[c].n) : "En juego"}`}.${x.ini && (c === undefined || c === null) ? ` Empieza el ${cuandoT(x.ini)}.` : ""}${premios(x) ? ` Premios: ${premios(x).l.map(dolar).join(", ")}.` : ""}</span></div><button data-tver="${x.id}">Ver torneo</button></div></div>`; }).join("") || "<p>Todavía no hay torneos. Crea el primero.</p>"}${!VIEWS.admin ? "" : `
<h2>Favoritos</h2><table><tr><th>Jugador</th><th>Nivel</th><th>Copas</th></tr>${[...s].sort((a, b) => b.power - a.power).map(p => `<tr><td>${esc(p.name)}</td><td>${p.power}</td><td>${(titles[p.id] || 0) + (copas[p.id] || 0)}</td></tr>`).join("")}</table>
<p class="dim" style="margin-top:12px">El nivel va de 0 a 100: victorias, KDA, oro y medalla. En los torneos simulados decide quién sale favorito.</p>${crucesHtml()}`}`;
};

// Formulario para crear
let formulario = null;
// Fecha, inscripción y reparto que hay escritos en el formulario
function extras() {
  const x = formulario.elements, rep = (x.rep.value.match(/\d+/g) || []).map(Number), o = {}, ini = Date.parse(x.ini.value);
  if (ini) Object.assign(o, {ini, cada: Math.min(168, Math.max(1, +x.cada.value || 3))});
  if (+x.cuota.value > 0) Object.assign(o, {cuota: Math.min(1000, +x.cuota.value), pct: Math.min(50, Math.max(0, +x.pct.value || 0)), rep});
  return o;
}
function cuenta() {
  const o = extras(), parts = [...formulario.querySelectorAll("[name=q]:checked")], P = premios({...o, u: formulario.elements.u.value, parts});
  formulario.querySelector("#cuenta").textContent = !P || P.l.length !== 3 ? "" : `Se juntan ${dolar(P.total)}. Servidor: ${dolar(P.total - P.queda)}. Premios: ${P.l.map(dolar).join(", ")}.`;
}
document.addEventListener("input", e => { if (formulario?.contains(e.target)) cuenta(); });
function candidatos(u) {
  const s = rankAll().sort((a, b) => b.power - a.power), corto = p => ({n: p.name, m: [p.id], p: p.power});
  if (u === "j") return s.map(corto);
  const g = teams(s), media = l => Math.round(l.reduce((a, p) => a + p.power, 0) / l.length);
  return [...g.own.filter(x => x.list.length).map(x => ({n: x.name, m: x.list.map(p => p.id), p: media(x.list)})), ...g.auto.map((x, i) => ({n: "Escuadra " + (i + 1), m: x.map(p => p.id), p: media(x)}))].sort((a, b) => b.p - a.p);
}
let opciones = [];
function pintaQuien() {
  opciones = candidatos(formulario.elements.u.value);
  formulario.querySelector(".quien").innerHTML = opciones.map((c, i) => `<label><input type="checkbox" name="q" value="${i}" ${i < 32 ? "checked" : ""}>${esc(c.n)}${c.m.length > 1 ? ` (${c.m.length} jugadores)` : ""}</label>`).join("");
  formulario.querySelector("[role=status]").textContent = formulario.elements.u.value === "g" && opciones.length < 2 ? "Hacen falta dos grupos. Créalos en El mazo con «Crear grupo»." : "";
}
function abreForm() {
  formulario = document.createElement("form");
  formulario.id = "nt";
  formulario.innerHTML = `<div class="two"><label>Nombre del torneo<input name="n" required maxlength="24" autocomplete="off"></label>
<label>Quién compite<select name="u"><option value="j">Jugadores sueltos</option><option value="g">Grupos</option></select></label>
<label>Tipo de torneo<select name="f">${Object.entries(FORMATO).map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select></label>
<label>Cada cruce<select name="b"><option value="1">A una partida</option><option value="3" selected>Al mejor de 3</option><option value="5">Al mejor de 5</option></select></label>
<label>Cómo se juega<select name="real"><option value="">Simulado, sale al momento</option><option value="1">De verdad, en Dota 2</option></select></label>
<label>Fecha y hora<input name="ini" type="datetime-local"></label><label>Horas entre rondas<input name="cada" type="number" min="1" max="168" value="3"></label>
<label>Inscripción por jugador, en dólares<input name="cuota" type="number" min="0" max="1000" step="any" value="0"></label><label>Parte del servidor, %<input name="pct" type="number" min="0" max="50" value="10"></label>
<label>Reparto 1º / 2º / 3º, %<input name="rep" value="50 / 30 / 20" autocomplete="off"></label></div><p id="cuenta" class="dim" style="margin:0" aria-live="polite"></p>
<fieldset style="margin:0"><legend>Participantes</legend><div class="quien"></div></fieldset><p role="status" style="margin:0"></p><div class="bar" style="margin:0"><button>Crear torneo</button><button type="button" data-tnew="0">Cancelar</button></div>`;
  pintaQuien();
}
const dibujaTor = draw;
draw = function () {
  const f = document.activeElement;
  dibujaTor();
  if (view === "cup" && formulario && $("nthueco")) { $("nthueco").replaceWith(formulario); if (formulario.contains(f)) f.focus(); }
};
document.addEventListener("click", async e => {
  const d = e.target.closest("button")?.dataset;
  if (!d) return;
  if (d.tnew) { d.tnew === "1" && !formulario ? abreForm() : formulario = null; draw(); formulario?.elements.n.focus(); if (formulario) cuenta(); }
  if (d.tver !== undefined) { abierto = d.tver; draw(); }
  if (d.tfec) {
    const t = listaTorneos().find(x => x.id === d.tfec), z = n => String(n).padStart(2, "0"), f = new Date(t.ini || Date.now() + 864e5);
    const s = await dialogo.pide("Fecha y hora del campeonato", {campo: "datetime-local", valor: `${f.getFullYear()}-${z(f.getMonth() + 1)}-${z(f.getDate())}T${z(f.getHours())}:${z(f.getMinutes())}`});
    if (s !== null) { const n = Date.parse(s.trim().replace(" ", "T")); if (n) { const {id, ...v} = t; put("t:" + id, {...v, ini: n, cada: v.cada || 3}); draw(); } else dialogo.di("No entendí esa fecha."); }
  }
  if (d.tdel) dialogo.si("El torneo se borra para todos. ¿Seguro?").then(v => { if (v) { put("t:" + d.tdel, null); abierto = ""; draw(); } });
});
document.addEventListener("change", e => {
  if (formulario && e.target === formulario.elements.u) { pintaQuien(); cuenta(); }
  const r = e.target.dataset.res;
  if (r) { put("x:" + r, e.target.value ? e.target.value.split(",").map(Number) : null); draw(); }
});
document.addEventListener("submit", e => {
  if (e.target !== formulario) return;
  e.preventDefault();
  const x = formulario.elements, parts = [...formulario.querySelectorAll("[name=q]:checked")].map(c => opciones[+c.value]), f = x.f.value, di = t => { formulario.querySelector("[role=status]").textContent = t; };
  if (parts.length < MINIMO[f]) return di(f === "gr" ? "La fase de grupos necesita al menos 4 participantes." : "Elige al menos 2 participantes.");
  if (parts.length > 32) return di("Como máximo 32 participantes.");
  if (f === "li" && parts.length > 16) return di("La liga admite 16 como máximo, porque todos juegan contra todos.");
  const id = crypto.randomUUID().slice(0, 8), v = {n: censor(x.n.value.trim()), u: x.u.value, f, b: +x.b.value, real: !!x.real.value, at: Date.now(), parts, ...extras()};
  if (v.rep && (v.rep.length !== 3 || v.rep[0] + v.rep[1] + v.rep[2] !== 100)) return di("El reparto lleva tres números que sumen 100.");
  if (v.cuota && !v.real) return di("Un torneo con inscripción se juega de verdad, en Dota 2.");
  if (!torneoOk(v)) return di("Escribe un nombre para el torneo.");
  put("t:" + id, v);
  formulario = null; abierto = id; draw();
});
if (data) draw();
