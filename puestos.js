// Flechas de tendencia, distancia al siguiente puesto y noticias de quién le quitó el puesto a quién.
document.head.insertAdjacentHTML("beforeend", `<style>
.mov{display:block;font-size:17px;line-height:1.3;font-weight:700}
.mov svg{width:18px;height:18px;vertical-align:-3px;margin-right:5px}
.mov.sube{color:#8fd6b4}.mov.baja{color:#ff9d80}
.c .mov.sube{color:#1c5a57}.c .mov.baja{color:#a8321d}
.mov.ya svg{animation:salta 1s ease-in-out infinite}
.mov.baja.ya svg{animation-name:cae}
@keyframes salta{50%{transform:translateY(-4px)}}
@keyframes cae{50%{transform:translateY(4px)}}
details.p.sube{box-shadow:inset 5px 0 0 #8fd6b4}
details.p.baja{box-shadow:inset 5px 0 0 #ff9d80}
</style>`);
const LEJOS = 15;
// Cuántas victorias o derrotas seguidas hacen falta para cambiar de puesto. Es una cuenta, no una predicción.
const pasar = (a, b) => { for (let k = 1; k <= LEJOS; k++) if ((a.w + k) / (a.n + k) > b.wr) return k; return 0; };
const caer = (a, b) => { for (let k = 1; k <= LEJOS; k++) if (a.w / (a.n + k) < b.wr) return k; return 0; };
function movimiento(r, p) {
  const i = r.findIndex(x => x.id === p.id);
  if (i < 0) return {tend: 0};
  const arriba = r[i - 1], abajo = r[i + 1], ult = p.m.slice(0, 10), f = ult.filter(won).length / ult.length - p.wr;
  return {tend: f >= .05 ? 1 : f <= -.05 ? -1 : 0, arriba, abajo, sube: arriba ? pasar(p, arriba) : 0, baja: abajo ? caer(p, abajo) : 0, acoso: abajo ? pasar(abajo, p) : 0};
}
const veces = (k, a, b) => k === 1 ? `1 ${a}` : `${k} ${b}`;
const flecha = up => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${up ? "M12 3L22 14H16V21H8V14H2Z" : "M12 21L2 10H8V3H16V10H22Z"}"/></svg>`;
function movHtml(m) {
  const out = [];
  if (m.tend) out.push(`<span class="mov ${m.tend > 0 ? "sube" : "baja"}">${flecha(m.tend > 0)}${m.tend > 0 ? m.arriba ? "Viene subiendo" : "Firme en la cima" : "Viene bajando"}</span>`);
  if (m.sube) out.push(`<span class="mov sube ${m.sube < 4 ? "ya" : ""}">${flecha(true)}${m.sube === 1 ? "A 1 victoria" : `A ${m.sube} victorias seguidas`} de pasar a ${esc(m.arriba.name)}</span>`);
  if (m.acoso) out.push(`<span class="mov baja ${m.acoso < 4 ? "ya" : ""}">${flecha(false)}${esc(m.abajo.name)} lo pasa con ${m.acoso === 1 ? "1 victoria" : `${m.acoso} victorias seguidas`}</span>`);
  else if (m.baja) out.push(`<span class="mov baja ${m.baja < 4 ? "ya" : ""}">${flecha(false)}A ${veces(m.baja, "derrota", "derrotas")} de caer ante ${esc(m.abajo.name)}</span>`);
  return out.join("");
}
const listaAntes = drawList;
drawList = function () {
  listaAntes();
  const r = rankAll().filter(p => p.ok);
  document.querySelectorAll("#list details[data-id], #list .c").forEach(el => {
    const id = +(el.dataset.id || el.querySelector("[data-card]")?.dataset.card), p = r.find(x => x.id === id);
    if (!p) return;
    const m = movimiento(r, p), h = movHtml(m);
    if (el.matches("details")) {
      el.classList.toggle("sube", m.tend > 0); el.classList.toggle("baja", m.tend < 0);
      el.querySelector("summary > span:nth-of-type(2)").insertAdjacentHTML("beforeend", h);
    } else el.querySelector("p").insertAdjacentHTML("afterend", h);
  });
};

// Cambios de puesto en los últimos 30 días, vistos desde este navegador.
const PKEY = "dota-puestos";
let puestos = readJson(PKEY, {pos: {}, hechos: []});
function revisa() {
  if (days !== 30 || data.players.some(p => p.error)) return;
  const r = rankAll().filter(p => p.ok), antes = puestos.pos, ahora = Object.fromEntries(r.map(p => [p.id, p.pos]));
  r.forEach(p => {
    const q = r.filter(x => antes[p.id] && antes[x.id] && antes[x.id] < antes[p.id] && x.pos > p.pos).sort((a, b) => antes[a.id] - antes[b.id])[0];
    if (q) puestos.hechos.push({at: Date.now() / 1000, a: p.id, b: q.id, pos: p.pos});
  });
  if (JSON.stringify(antes) === JSON.stringify(ahora)) return;
  puestos = {pos: ahora, hechos: puestos.hechos.filter(h => Date.now() / 1000 - h.at < 7 * 86400).slice(-12)};
  keep(PKEY, puestos);
}
const ROBO = ["Que alguien le avise.", "Sin anestesia.", "Y todavía le dijo «gracias».", "Se aceptan reclamos en la taberna.", "El trono estaba calentito.", "Fue con permiso y todo."];
const noticiasAntes = news;
news = function () {
  const l = noticiasAntes(), nombre = id => data.players.find(p => p.id === id)?.name;
  const vivos = l.filter(x => x.live), r = vivos.length ? rankAll().filter(p => p.ok) : [];
  vivos.forEach(x => {
    const p = r.find(y => same(y.name, x.who));
    if (!p) return;
    const m = movimiento(r, p);
    if (m.sube === 1) x.text += ` Si gana, le quita el puesto ${m.arriba.pos} a ${m.arriba.name}.`;
    if (m.baja === 1) x.text += ` Si pierde, cae al puesto ${m.abajo.pos}.`;
  });
  const robos = puestos.hechos.filter(h => nombre(h.a) && nombre(h.b)).map(h => ({at: h.at, kind: "good", title: `${nombre(h.a)} le quitó el puesto ${h.pos} a ${nombre(h.b)}`, text: ROBO[mix(h.a + "" + h.at) % ROBO.length], art: "trofeo", who: nombre(h.a)}));
  return [...vivos, ...[...l.filter(x => !x.live), ...robos].sort((a, b) => b.at - a.at)];
};
const dibujaAntes = draw;
draw = function () { revisa(); dibujaAntes(); };
if (data) draw();
