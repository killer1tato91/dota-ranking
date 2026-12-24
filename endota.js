// Quién está dentro de Dota 2, según su perfil público de Steam.
document.head.insertAdjacentHTML("beforeend", `<style>
.endota .face img,details.endota summary .ico{border-radius:50%;box-shadow:0 0 0 2px #26142e,0 0 0 5px #2fe07f,0 0 12px 5px #2fe07f99}
.c.endota [data-on]{color:#17603f;font-weight:700}details.endota [data-on]{color:#8fd6b4;font-weight:700}
</style>`);
const STEAM = {};
const enDota = id => STEAM[id] && Date.now() - STEAM[id].at < 5 * 60e3 ? STEAM[id] : null;
// Lo que escribe Steam: menú, buscando partida o la partida con el héroe.
const enPartida = s => !!s && !/menu|menú|finding|buscando|watch|viendo|spectat/i.test(s.txt) && /lvl|level|niv|ranked|turbo|match|partida|selection|selecci/i.test(s.txt);
const estadoDota = s => enPartida(s) ? "En partida de Dota 2" : /finding|buscando/i.test(s.txt) ? "En Dota 2, buscando partida" : /menu|menú/i.test(s.txt) ? "En Dota 2, en el menú" : "En Dota 2";
{
  const html0 = onlineHtml;
  onlineHtml = function (id) {
    const s = enDota(id), h = html0(id);
    return s ? h.replace(/<span>.*<\/span>$/, `<span>${estadoDota(s)}</span>`) : h;
  };
  const vivos0 = livePlayers;
  livePlayers = function () { return [...new Set([...vivos0(), ...all().filter(p => enPartida(enDota(p[0]))).map(p => p[1])])]; };
  const aros = () => document.querySelectorAll("#list [data-on]").forEach(x => {
    x.closest(".c, details.p")?.classList.toggle("endota", !!enDota(+x.dataset.on) || ["Jugando Dota 2", "Playing Dota 2"].includes(x.textContent));
  });
  const online0 = showOnline;
  showOnline = () => { online0(); aros(); };
  const lista0 = drawList;
  drawList = function () { lista0(); aros(); };

  async function mirar(id) {
    try {
      const r = await fetch(`https://r.jina.ai/https://steamcommunity.com/miniprofile/${id}/json?m=${Math.floor(Date.now() / 60e3)}`, {signal: AbortSignal.timeout(15000)});
      if (!r.ok) return;
      const t = await r.text(), g = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)).in_game;
      if (g?.name === "Dota 2") STEAM[id] = {at: Date.now(), txt: String(g.rich_presence || "")}; else delete STEAM[id];
    } catch (e) { /* Se queda con lo último, que caduca a los 5 minutos. */ }
  }
  let turno = 0, antes = "";
  // Diez jugadores por minuto, por turnos: el puente gratis no admite muchos más.
  async function ronda() {
    if (document.hidden && !window.retos?.vivo()) return;   // jugando, la página sigue despierta detrás de Dota
    const ids = all().map(p => p[0]), n = Math.min(10, ids.length);
    await Promise.all(Array.from({length: n}, (_, i) => mirar(ids[(turno + i) % ids.length])));
    turno = ids.length ? (turno + n) % ids.length : 0;
    const ahora = JSON.stringify(ids.map(i => { const s = enDota(i); return s ? estadoDota(s) : 0; }));
    if (ahora !== antes) { antes = ahora; showOnline(); }
  }
  ronda(); setInterval(ronda, 60e3);
  document.addEventListener("visibilitychange", ronda);
}
