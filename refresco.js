// La página se pone al día sola: partidas nuevas, quién está en Steam y versiones nuevas de la página.
document.head.insertAdjacentHTML("beforeend", `<style>
#nueva{position:fixed;left:16px;bottom:16px;z-index:30;display:flex;gap:10px;align-items:center;background:var(--gold);color:var(--ink);font-weight:700;border-radius:12px;padding:10px 14px;max-width:calc(100vw - 32px)}
#nueva button{background:var(--ink);color:#fff;border-color:var(--ink)}
@media(max-width:700px){#nueva{bottom:76px}}
details.ensteam summary .ico,.ensteam .face img{border-radius:50%;box-shadow:0 0 0 2px #26142e,0 0 0 4px #2fe07f88}
.ocul{border:1px solid var(--line);border-radius:12px;padding:10px 14px;margin:0 0 14px}.ocul p{margin:0}
</style>`);
{
  // ---------- partidas nuevas ----------
  // Un jugador por minuto: OpenDota gratis no admite más pedidos al día.
  const CAMPOS = ["hero_id", "start_time", "duration", "kills", "deaths", "assists", "gold_per_min", "hero_damage", "tower_damage", "lobby_type", "game_mode"];
  const visto = {};
  let ocupado = false, ultimo = 0;
  const hora = () => { if (ultimo && $("when")) $("when").textContent = "Al día a las " + new Date(ultimo).toLocaleTimeString("es", {hour: "2-digit", minute: "2-digit"}) + (data?.players.some(p => p.copia) ? ". OpenDota no responde ahora: algunos datos son la copia que guardamos." : ". Se actualiza sola."); };
  async function pone(id) {
    visto[id] = Date.now();
    const l = await get(`players/${id}/recentMatches`), p = data?.players.find(x => x.id === id);
    if (!p || p.error || !Array.isArray(l)) return false;
    const ya = new Set([...p.rec, ...p.m].map(m => m.match_id));
    const n = l.filter(m => m && Number.isInteger(m.match_id) && !ya.has(m.match_id) && typeof m.radiant_win === "boolean" && m.start_time > (p.rec[0]?.start_time || 0))
      .map(m => Object.fromEntries(["match_id", "player_slot", "radiant_win", ...CAMPOS].map(k => [k, m[k]])));
    if (!n.length) return false;
    const orden = (a, b) => b.start_time - a.start_time;
    p.rec = [...n, ...p.rec].sort(orden).slice(0, 20);
    p.m = [...n.filter(x => x.game_mode !== 19 && ![4, 12].includes(x.lobby_type)), ...p.m].sort(orden);
    try { const x = await get("players/" + id); if (x.rank_tier) { p.tier = x.rank_tier; p.lb = x.leaderboard_rank || 0; } } catch (e) { /* La medalla se actualiza a la próxima. */ }
    return true;
  }
  async function turno(cuantos) {
    if (ocupado || document.hidden && !window.retos?.vivo() || !data) return;
    ocupado = true;
    try {
      // Primero quien está jugando o jugó hace poco; después, el que lleva más tiempo sin mirarse.
      const pesa = p => (Date.now() - (visto[p.id] || data.at)) * (enDota(p.id) || Date.now() / 1000 - (p.rec[0]?.start_time || 0) < 3 * 3600 ? 3 : 1);
      const l = data.players.filter(p => !p.hidden && !p.error && Date.now() - (visto[p.id] || data.at) > 3 * 6e4).sort((a, b) => pesa(b) - pesa(a)).slice(0, cuantos);
      let hay = false;
      for (const p of l) try { hay = await pone(p.id) || hay; } catch (e) { break; }
      if (hay) { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} draw(); }
      if (l.length) { ultimo = Date.now(); hora(); }
    } finally { ocupado = false; }
  }
  setInterval(() => turno(1), 60e3);
  document.addEventListener("visibilitychange", () => turno(5));
  setTimeout(() => turno(5), 8000);

  // ---------- Steam: conectado, y si oculta a qué juega ----------
  const SV = {};
  const jugoHace = (p, d) => p?.rec?.[0] && Date.now() / 1000 - p.rec[0].start_time < d * 86400;
  async function perfilSteam(id) {
    try {
      const r = await fetch(`https://r.jina.ai/https://steamcommunity.com/profiles/${76561197960265728n + BigInt(id)}/?xml=1&m=${Math.floor(Date.now() / 6e4)}`, {signal: AbortSignal.timeout(15000)});
      if (!r.ok) return;
      const t = await r.text(), e = /<onlineState>([a-z-]+)</.exec(t)?.[1];
      if (e) SV[id] = {at: Date.now(), on: e !== "offline", juegos: /<mostPlayedGame>/.test(t)};
    } catch (e) { /* Se queda con lo último. */ }
  }
  const movil = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  const oculta = p => SV[p.id] && !SV[p.id].juegos && jugoHace(p, 10) && !enDota(p.id);
  const html0 = onlineHtml;
  onlineHtml = function (id) {
    const h = html0(id), s = SV[id], p = data?.players.find(x => x.id === id);
    if (!s || !s.on || Date.now() - s.at > 15 * 6e4 || enDota(id) || !h.includes("<span>Desconectado</span>")) return h;
    return h.replace(/<span>.*<\/span>$/, `<span>Conectado en Steam${p && oculta(p) ? ", no deja ver a qué juega" : ""}</span>`).replace('fill="none"', 'fill="currentColor"');
  };
  // Solo se lo decimos al dueño de la cuenta, en un cartel, y si no lo arregla otra vez a los 10 días. A los demás no se les cuenta nada.
  const EN = !!window.idioma?.en, T = (es, en) => EN ? en : es;
  const aviso = () => {
    const p = window.perfil?.mio?.() && data?.players.find(x => x.id === yo?.id); if (!p || !oculta(p)) return $("cpriv")?.close();
    const k = "dota-reco-priv-" + p.id; let v = 0; try { v = +localStorage[k] || 0; } catch (e) {}
    if (Date.now() - v < 864e6 || document.hidden || document.querySelector("dialog[open]")) return;
    try { localStorage[k] = Date.now(); } catch (e) { return; }
    const d = document.createElement("dialog"); d.id = "cpriv"; d.dataset.es = "1"; d.tabIndex = -1;
    d.innerHTML = `<button class="cruz" data-pv="x" aria-label="${T("Cerrar", "Close")}">×</button><h2>${T("Tus amigos no ven cuándo juegas", "Your friends can't see when you play")}</h2><p>${T("Tu Steam oculta tus juegos. Cámbialo una vez y tus amigos sabrán cuándo estás en Dota, para jugar contigo o ver tu partida.", "Your Steam hides your games. Change it once and your friends will know when you are in Dota, to play with you or watch your match.")}</p><ol><li><div>${T("Abre tu privacidad en Steam.", "Open your privacy settings on Steam.")}</div></li><li><div>${T("En «Detalles de los juegos», elige «Público».", "Under \"Game details\", choose \"Public\".")}</div></li><li><div>${T("Si está marcada la casilla de mantener en privado tu tiempo de juego, quítala.", "If the box to keep your playtime private is checked, uncheck it.")}</div></li></ol><div class="bar"><a class="go2" ${movil ? 'href="https://steamcommunity.com/my/edit/settings" target="_blank" rel="noopener"' : 'href="steam://openurl/https://steamcommunity.com/my/edit/settings"'}>${T("Abrir mi privacidad", "Open my privacy settings")}</a><button data-pv="x">${T("Ahora no", "Not now")}</button></div>`;
    d.addEventListener("close", () => d.remove()); d.addEventListener("click", e => { if (e.target.closest("[data-pv]")) d.close(); }); document.body.append(d); d.showModal(); d.focus({preventScroll: true});
  };
  document.head.insertAdjacentHTML("beforeend", `<style>#cpriv{border:0;padding:24px 26px 26px;margin:auto;width:min(540px,calc(100vw - 28px));max-height:calc(100dvh - 28px);overflow:auto;color:var(--text);background:linear-gradient(170deg,#3a2150,#1b0e28 60%);border-radius:8px 28px 8px 28px;box-shadow:0 24px 70px #000c,inset 0 0 0 1px #f3b83f66;font:500 18px/1.4 Grenze,Georgia,serif}#cpriv:focus{outline:none}#cpriv::backdrop{background:radial-gradient(circle at 50% 45%,#2b1038b8,#0c0412ec);backdrop-filter:blur(5px)}#cpriv h2{margin:0 48px 10px 0;font:900 34px/1.05 "Grenze Gotisch",Grenze,serif;color:#ffd97a}#cpriv p{margin:0 0 14px}#cpriv .cruz{position:absolute;right:12px;top:12px;width:42px;height:42px;min-height:0;padding:0;border-radius:50%;font-size:25px;line-height:1}#cpriv ol{margin:0 0 18px;padding:0;list-style:none;counter-reset:p;display:grid;gap:12px}#cpriv li{counter-increment:p;display:grid;grid-template-columns:38px 1fr;gap:12px}#cpriv li::before{content:counter(p);display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#f3b83f;color:#331a3c;font:900 23px/1 "Grenze Gotisch",Grenze,serif}#cpriv li div{padding-top:5px}#cpriv .bar{display:flex;flex-wrap:wrap;gap:10px;margin:0}</style>`);
  // Aro verde fino: conectado en Steam. El aro grueso sigue siendo «dentro de Dota 2».
  const puntos = () => document.querySelectorAll("#list details[data-id], #list .c").forEach(el => {
    const id = +(el.dataset.id || el.querySelector("[data-card]")?.dataset.card), s = SV[id];
    el.classList.toggle("ensteam", !!s?.on && Date.now() - s.at < 15 * 6e4 && !enDota(id));
  });
  const lista0 = drawList;
  drawList = function () { lista0(); puntos(); };
  let vuelta = 0;
  async function steam() {
    if (document.hidden || !data) return;
    const l = data.players.map(p => p.id).sort((a, b) => (SV[a]?.at || 0) - (SV[b]?.at || 0)).slice(0, vuelta++ ? 2 : 5);
    for (const id of l) await perfilSteam(id);
    showOnline(); puntos(); aviso();
  }
  setTimeout(steam, 12000); setInterval(steam, 60e3);
  const dibuja0 = draw;
  draw = function () { dibuja0(); hora(); aviso(); nota(); };

  // ---------- datos públicos de Dota ----------
  // Dota no deja que una página cambie el ajuste. Se abre el juego, se enseña dónde está y se vigila hasta que quede.
  let guia = 0, buscando = 0;
  const nota = () => {
    const l = data && window.perfil?.mio?.() ? data.players.filter(p => p.hidden && p.id === yo.id) : [], n = $("note");   // solo a su dueño
    if (!l.length || !n) return;
    const h = `<div class="note" data-mia="1"><b>Falta activar tus datos de Dota 2</b>${guia ? `<ol style="margin:8px 0;padding-left:22px"><li>En Dota 2, toca el engranaje de arriba a la izquierda.</li><li>Entra en Opciones y busca la parte Social.</li><li>Marca «Exponer datos públicos de partidas».</li><li>Juega una partida.</li></ol><p role="status">Déjala abierta. La página revisa sola cada minuto y te avisa cuando quede.</p>` : `<p>Es una casilla dentro de Dota 2. ${movil ? "Se activa en la PC." : "El botón abre Steam y Dota 2 aunque estén cerrados, y aquí te dice dónde está."}</p>`}<div class="bar" style="margin:0">${movil ? "" : `<a class="go2" data-guia="1" href="steam://run/570">${guia ? "Abrir Dota 2 otra vez" : "Abrir Dota 2 y activarlo"}</a>`}<button data-f="1">Ya está, buscar ahora</button></div></div>`;
    if (n.dataset.h !== h || !n.querySelector("[data-mia]")) { n.dataset.h = h; n.innerHTML = h; }
  };
  async function vigila() {
    if (!guia || Date.now() - guia > 2 * 3600e3 || document.hidden || !data || buscando) return;
    buscando = 1;
    try {
      for (const p of data.players.filter(p => p.hidden).slice(0, 3)) {
        await fetch(`${API}players/${p.id}/refresh`, {method: "POST"}).catch(() => {});
        const x = await get("players/" + p.id);
        if (x.profile && !x.profile.fh_unavailable) { guia = 0; $("msg").textContent = `Listo. Ya se ven las partidas de ${p.name}.`; await load(true); break; }
      }
    } catch (e) { /* Se prueba en el próximo minuto. */ } finally { buscando = 0; }
  }
  setInterval(vigila, 60e3);
  document.addEventListener("click", e => { if (e.target.closest("[data-guia]")) { guia = Date.now(); setTimeout(nota, 300); } });

  // ---------- versión nueva ----------
  // Las dos listas se filtran igual. Antes un archivo con guion en el nombre faltaba en una y el aviso salía siempre.
  const suyo = s => /^[\w-]+\.js\?v=/.test(s), guiones = t => [...t.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(suyo).join();
  const mia = [...document.querySelectorAll("script[src]")].map(s => s.getAttribute("src")).filter(suyo).join();
  async function version() {
    try {
      const r = await fetch("index.html?z=" + Date.now(), {cache: "no-store"});
      if (!r.ok) return;
      const g = guiones(await r.text());
      if (!g || g === mia || $("nueva")) return;
      // Si nadie la está mirando ni usando, se recarga sola.
      if (document.hidden && !voice && !/Estás transmitiendo/.test($("tvmia")?.textContent || "") && !$("envivo")?.querySelector(".cine") && !$("txt")?.value) return location.reload();
      document.body.insertAdjacentHTML("beforeend", '<div id="nueva" role="status">Hay una versión nueva de la página. <button data-nueva="1">Actualizar</button></div>');
    } catch (e) { /* Sin internet: se mira después. */ }
  }
  let visto2 = Date.now(); const mirav = () => { visto2 = Date.now(); version(); };
  setInterval(mirav, 10 * 60e3); document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - visto2 > 6e4) mirav(); });
  document.addEventListener("click", e => { if (e.target.closest("[data-nueva]")) location.reload(); });
}
if (data) draw();
