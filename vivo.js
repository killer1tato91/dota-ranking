// Partidas en vivo y repeticiones: abren Dota 2 en la PC por Steam.
document.head.insertAdjacentHTML("beforeend", `<style>
:root{color-scheme:dark}
.tv{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:12px}
.slide .tv p{font-size:17px;margin:0;flex-basis:100%;color:var(--dim)}
.enviv{display:inline-block;background:#c4472f;color:#fff;font-weight:700;border-radius:6px;padding:2px 10px;margin-bottom:10px}
</style>`);
const VIVO = ["Vayan a verlo, que el show es gratis.", "Traigan palomitas.", "Prohibido darle consejos por el chat.", "Si pierde, fue culpa de los espectadores.", "Está sudando frío en este momento.", "Se aceptan apuestas de cuántas veces muere.", "Dice que esta sí la gana.", "Prendan una vela por su equipo."];
function livePlayers() {
  const l = Object.entries(people).filter(([k, p]) => k !== salaUser && p.playing).map(x => x[1].name);
  if (sala && cfg.name && playing) l.push(cfg.name);
  return [...new Set(l)];
}
// La partida se ve en Dota 2: el botón lo abre en la PC. En el teléfono no hay Dota que abrir y se dice.
const enPC = /Windows|Macintosh|X11/.test(navigator.userAgent) && !matchMedia("(pointer:coarse)").matches;
const tvDe = who => `<div class="tv" data-tw="${esc(who)}">${enPC ? `<a class="go2" href="steam://run/570">Ver en Dota 2</a><p>${same(who, cfg.name) ? "Tus amigos ven este botón. " : ""}Se abre Dota 2. En tu lista de amigos, clic derecho en ${esc(who)} y «Ver partida». Va con unos minutos de retraso.</p>` : "<p>Esta partida se ve en Dota 2, desde una PC.</p>"}</div>`;
window.tvPon = () => document.querySelectorAll("#hero .tv[data-tw]").forEach(e => { e.outerHTML = tvDe(e.dataset.tw); });
const newsAll = news;
news = () => [...livePlayers().map(who => ({at: 0, kind: "good", title: `${who} está en partida ahora mismo`, text: VIVO[mix(who + new Date().toDateString()) % VIVO.length], art: "desvelado", who, live: true})), ...newsAll()];
const heroAll = drawHero;
drawHero = function () {
  heroAll();
  const n = news().slice(0, 8);
  document.querySelectorAll("#hero .slide").forEach((s, i) => {
    const x = n[i], box = s.lastElementChild;
    if (!x || s.querySelector(".tv") || !(x.live || x.m)) return;
    if (x.live) {
      box.insertAdjacentHTML("afterbegin", '<span class="enviv">En vivo</span>');
      box.insertAdjacentHTML("beforeend", tvDe(x.who));
    } else box.insertAdjacentHTML("beforeend", `<div class="tv"><button data-rep="${x.m.match_id}">Repetición en Dota 2</button><p role="status" hidden></p></div>`);
  });
};
const onlineAll = showOnline;
showOnline = () => { onlineAll(); if (data) drawHero(); };
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-rep]");
  if (!b) return;
  const id = b.dataset.rep, p = b.parentElement.querySelector("p");
  let ok = true;
  try { await navigator.clipboard.writeText(id); } catch (x) { ok = false; }
  p.hidden = false;
  p.textContent = `${ok ? "Número de partida copiado" : "Número de partida: " + id}. En Dota 2 entra a Ver, Repeticiones, ${ok ? "pégalo" : "escríbelo"} en el buscador y descárgala. Las viejas ya no están.`;
  location.href = "steam://run/570";
});
if (data) draw();
