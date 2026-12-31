// Estadísticas avanzadas de un jugador y el detalle de cada partida, dentro de la página. Los datos son de OpenDota.
// Se guardan en este navegador y se actualizan solos cada 6 horas; así no se pregunta lo mismo dos veces.
(() => {
  "use strict";
  const EN = !!window.idioma?.en, T = (es, en) => EN ? en : es, K = "dota-avz", VIEJO = 6 * 36e5, D = [0, 90, 30], num = (n, d = 0) => Number(n || 0).toLocaleString(EN ? "en" : "es", {maximumFractionDigits: d, minimumFractionDigits: d});
  document.head.insertAdjacentHTML("beforeend", `<style>
#avz{width:min(920px,calc(100vw - 20px));max-height:92vh;border:0;border-radius:18px;background:#22162c;color:var(--text);padding:18px}#avz::backdrop{background:rgba(20,8,26,.82)}
#avz .hd{display:flex;align-items:center;gap:12px;margin-bottom:6px}#avz .hd h2{flex:1;margin:0;overflow-wrap:anywhere}#avz h3{margin:22px 0 8px;font:700 23px/1.15 Grenze,Georgia,serif}
.nums{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px}.nums div{background:var(--panel);border-radius:10px;padding:10px 12px}.nums b{display:block;font:700 27px/1.1 Grenze,Georgia,serif;color:var(--gold)}.nums span{font-size:15px;color:var(--dim)}
#avz .tb{overflow-x:auto}#avz table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}#avz th{text-align:left;font-weight:600;color:var(--dim);font-size:15px;padding:4px 10px 4px 0;white-space:nowrap}#avz td{padding:6px 10px 6px 0;border-top:1px solid var(--line)}#avz td.n,#avz th.n{text-align:right}#avz tr.yo td{color:var(--gold);font-weight:600}
#avz .hr2{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:0 28px}#avz .bw{height:7px;border-radius:9px;background:#0004;overflow:hidden;min-width:70px}#avz .bw i{display:block;height:100%;background:#5fbf8f}#avz .bw i.m{background:#d9694f}
#avz .lp{list-style:none;margin:14px 0;padding:0;display:grid;gap:7px}#avz .lp button{display:grid;grid-template-columns:86px minmax(0,1.5fr) minmax(0,1fr) 124px;align-items:center;gap:4px 16px;width:100%;min-height:0;padding:7px 16px 7px 7px;border:0;border-left:5px solid var(--dire);border-radius:4px 14px 14px 4px;background:var(--panel);color:var(--text);text-align:left;font:inherit;cursor:pointer}#avz .lp button.g{border-left-color:var(--rad)}#avz .lp button:hover,#avz .lp button:focus-visible{background:color-mix(in srgb,var(--panel) 80%,#fff)}#avz .lp img,#avz .lp i{width:86px;height:48px;object-fit:cover;border-radius:6px;background:#0004}#avz .lp b{display:block;font:700 21px/1.1 Grenze,Georgia,serif}#avz .lp small{display:block;font-size:15px;color:var(--dim)}#avz .lp em{font-style:normal;color:#f0a08c}#avz .lp .g em{color:#8fd6b4}#avz .lp .cu{text-align:right}#avz .lp .k{font:700 21px/1.1 Grenze,Georgia,serif;font-variant-numeric:lining-nums tabular-nums}#avz .lp .k small{font:400 15px/1.25 Grenze,Georgia,serif}@media(max-width:600px){#avz .lp button{grid-template-columns:64px minmax(0,1fr) auto;gap:2px 11px;padding-right:11px}#avz .lp img,#avz .lp i{width:64px;height:40px}#avz .lp .cu{grid-column:2/-1;text-align:left}#avz .lp .k small{display:none}#avz .lp .k{white-space:nowrap}}
#avz .gana{color:#8fd6b4}#avz .pierde{color:#f0a08c}
</style>`);
  const d = document.createElement("dialog"); d.id = "avz"; d.dataset.es = "1"; d.setAttribute("aria-label", T("Estadísticas", "Statistics")); document.body.append(d);
  let quien = 0, dias = 0, turno = 0;
  const lee = () => { const x = readJson(K, {}); return x && typeof x === "object" && !Array.isArray(x) ? x : {}; };
  const deja = (k, v) => { const c = lee(); c[k] = v; const l = Object.entries(c).sort((a, b) => b[1].at - a[1].at).slice(0, 16); keep(K, Object.fromEntries(l)); };
  // OpenDota deja unas 60 consultas por minuto desde cada casa. Si se llega, una partida se vuelve a pedir sola; y las que ya se abrieron se guardan aquí.
  async function pide(p, alEsperar) {
    const una = /^matches\/\d+$/.test(p), C = una && window.caches ? await caches.open("partidas").catch(() => null) : null, ya = await C?.match(API + p).catch(() => null); if (ya) return ya.json();
    for (const ms of una ? [4e3, 14e3, 30e3, 0] : [0]) {
      const r = await fetch(API + p, {signal: AbortSignal.timeout(20000)}).catch(() => null);
      if (r?.ok) { const t = await r.text(), x = JSON.parse(t); if (C && x.version) C.put(API + p, new Response(t)).then(async () => { const k = await C.keys(); for (const y of k.slice(0, -30)) C.delete(y); }).catch(() => {}); return x; }
      if (!ms || r && r.status !== 429 && r.status < 500) throw Error(r?.status || "red"); alEsperar?.(); await new Promise(f => setTimeout(f, ms));
    }
  }
  const H = async () => { if (Object.keys(data?.heroes || {}).length) return; const l = await pide("heroes").catch(() => []); if (data) l.forEach(h => { data.heroes[h.id] = [h.localized_name, h.roles || []]; }); };
  // Solo se guarda lo que se enseña, para que ocupe poco.
  async function baja(id, dd) {
    const q = dd ? "?date=" + dd : "", [wl, tot, cu, he, pe] = await Promise.all([pide(`players/${id}/wl${q}`), pide(`players/${id}/totals${q}`), pide(`players/${id}/counts${q}`), pide(`players/${id}/heroes${q}`), pide(`players/${id}/peers${q}`).catch(() => [])]);
    const m = {}; (Array.isArray(tot) ? tot : []).forEach(x => { if (x.n > 0) m[x.field] = x.sum / x.n; });
    const l = (Array.isArray(he) ? he : []).map(x => ({h: +x.hero_id, g: +x.games || 0, w: +x.win || 0, ag: +x.against_games || 0, aw: +x.against_win || 0})), par = o => Object.fromEntries(Object.entries(o || {}).map(([k, x]) => [k, [+x.games || 0, +x.win || 0]]));
    const v = {at: Date.now(), wl: [+wl.win || 0, +wl.lose || 0], m, rol: par(cu.lane_role), lado: par(cu.is_radiant), modo: par(cu.game_mode), sala: par(cu.lobby_type), he: l.filter(x => x.g).sort((a, b) => b.g - a.g).slice(0, 12), ri: l.filter(x => x.ag >= 5).map(x => [x.h, x.ag, x.aw]).sort((a, b) => a[2] / a[1] - b[2] / b[1]),
      am: (Array.isArray(pe) ? pe : []).filter(x => x.with_games >= 3).slice(0, 8).map(x => [String(x.personaname || x.account_id).slice(0, 30), +x.with_games, +x.with_win || 0, +x.account_id])};
    v.ri = v.ri.length > 10 ? [...v.ri.slice(0, 5), ...v.ri.slice(-5)] : v.ri; deja(id + ":" + dd, v); return v;
  }
  const hero = h => esc(heroName(h)), barra = p => `<div class="bw"><i class="${p < .5 ? "m" : ""}" style="width:${Math.round(p * 100)}%"></i></div>`, fila = (n, g, w) => `<tr><td>${n}</td><td class="n">${num(g)}</td><td class="n">${pct(w / g)}</td><td>${barra(w / g)}</td></tr>`;
  const tabla = (t, l) => !l.length ? "" : `<div><h3>${t}</h3><div class="tb"><table><tr><th></th><th class="n">${T("Partidas", "Matches")}</th><th class="n">${T("Ganadas", "Won")}</th><th></th></tr>${l.join("")}</table></div></div>`;
  const cabeza = (t, b = "") => `<div class="hd"><h2>${t}</h2>${b}<button data-avx="1">${T("Cerrar", "Close")}</button></div>`;
  function cuerpo(v) {
    const n = v.wl[0] + v.wl[1], m = v.m, kda = (m.kills + m.assists) / Math.max(1, m.deaths); if (!n) return `<p>${T("No hay partidas públicas en este periodo.", "No public matches in this period.")}</p>`;
    const N = [[num(n), T("partidas", "matches")], [pct(v.wl[0] / n), T("ganadas", "won")], [num(kda, 2), "KDA"], [`${num(m.kills, 1)} / ${num(m.deaths, 1)} / ${num(m.assists, 1)}`, T("asesinatos, muertes, asistencias", "kills, deaths, assists")], [num(m.gold_per_min), T("oro por minuto", "gold per minute")], [num(m.xp_per_min), T("experiencia por minuto", "XP per minute")], [num(m.last_hits), T("últimos golpes", "last hits")], [num(m.denies, 1), T("denegados", "denies")], [num(m.hero_damage), T("daño a héroes", "hero damage")], [num(m.tower_damage), T("daño a torres", "tower damage")], [num(m.hero_healing), T("curación", "healing")], [num(m.duration / 60) + " min", T("duración media", "average length")], ...m.lane_efficiency_pct ? [[num(m.lane_efficiency_pct) + "%", T("eficiencia en línea", "lane efficiency")]] : []];
    const LI = {1: T("Línea segura", "Safe lane"), 2: T("Medio", "Mid"), 3: T("Línea difícil", "Off lane"), 4: T("Jungla", "Jungle")}, S = {0: T("Normal", "Normal"), 7: "Ranked"}, par = (o, L) => Object.entries(L).filter(([k]) => o[k]?.[0]).map(([k, t]) => fila(t, ...o[k]));
    const peor = v.ri.slice(0, 5).filter(x => x[2] / x[1] < .5), mejor = v.ri.slice(-5).reverse().filter(x => x[2] / x[1] >= .5);
    return `<div class="nums">${N.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join("")}</div><div class="hr2">${tabla(T("Héroes que más juega", "Most played heroes"), v.he.map(x => fila(hero(x.h), x.g, x.w)))}<div>${tabla(T("Por línea", "By lane"), par(v.rol, LI))}${tabla(T("Por lado", "By side"), par(v.lado, {1: "Radiant", 0: "Dire"}))}${tabla(T("Por tipo de partida", "By match type"), [...par(v.sala, S), ...par(v.modo, {23: "Turbo"})])}</div>${tabla(T("Rivales que más le cuestan", "Hardest opponents"), peor.map(x => fila(hero(x[0]), x[1], x[2])))}${tabla(T("Rivales que mejor domina", "Favorite opponents"), mejor.map(x => fila(hero(x[0]), x[1], x[2])))}${tabla(T("Con quién juega más", "Plays most with"), v.am.map(x => fila(esc(censor(all().find(p => p[0] === x[3])?.[1] || x[0])), x[1], x[2])))}</div>`;
  }
  function pinta(v, pie) {
    const n = all().find(p => p[0] === quien)?.[1] || "Jugador " + quien, y = d.scrollTop;
    d.innerHTML = cabeza(esc(n)) + `<div class="bar" style="margin:0 0 14px"><button class="go2" data-avl="${quien}">${T("Ver todas sus partidas", "See all matches")}</button>${D.map(x => `<button data-avd="${x}" aria-pressed="${x === dias}">${x ? T(`Últimos ${x} días`, `Last ${x} days`) : T("Siempre", "All time")}</button>`).join("")}</div>${v ? cuerpo(v) : ""}<div id="hon"></div><p class="dim" role="status">${pie}</p>`; window.hondo?.($("hon"), quien, dias); d.scrollTop = y;
  }
  const hace = v => T(`Actualizado ${ago(v.at / 1000)}. Se actualiza solo cada 6 horas. Datos de OpenDota.`, `Updated ${ago(v.at / 1000)}. Refreshes every 6 hours. Data from OpenDota.`);
  async function abre(id, dd = 0) {
    quien = id; dias = dd; const yo_ = ++turno, v = lee()[id + ":" + dd]; pinta(v, v ? hace(v) : T("Cargando…", "Loading…")); if (!d.open) d.showModal(); d.scrollTop = 0;
    if (v && Date.now() - v.at < VIEJO) return H().then(() => yo_ === turno && pinta(v, hace(v))).catch(() => {});
    try { await H(); const x = await baja(id, dd); if (yo_ === turno) pinta(x, hace(x)); }
    catch (e) { if (yo_ === turno) pinta(v, String(e.message) === "429" ? T("OpenDota pide ir más despacio. Prueba en un minuto.", "OpenDota asks to slow down. Try in a minute.") : T("No se pudieron traer los datos ahora. Prueba en un minuto.", "Could not load the data right now. Try in a minute.")); }
  }
  // ---------- todas las partidas de un jugador, una por una ----------
  const CAMPOS = ["hero_id", "start_time", "duration", "game_mode", "lobby_type", "kills", "deaths", "assists", "gold_per_min", "last_hits"].map(x => "&project=" + x).join(""), HOJA = 20;
  let li = null, vuelve = false;
  const cual = h => { const s = window.epico?.slug?.(h); return s ? `<img src="https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/heroes/${esc(s)}.png" alt="" loading="lazy">` : "<i></i>"; };
  const cuando = t => new Date(t * 1000).toLocaleString(EN ? "en" : "es", {day: "numeric", month: "short", hour: "numeric", minute: "2-digit"});
  // Con el análisis completo, las partidas se pueden ver por héroe. Sin él, debajo de las tuyas se dice qué hay.
  const porHeroe = () => { if (!window.completo?.()) return ""; const l = Object.entries(data?.heroes || {}).map(([k, v]) => [+k, v[0]]).sort((a, b) => a[1].localeCompare(b[1])); return l.length ? `<select data-avh aria-label="${T("Héroe", "Hero")}" style="width:auto;max-width:220px"><option value="0">${T("Todos los héroes", "All heroes")}</option>${l.map(x => `<option value="${x[0]}" ${x[0] === li.h ? "selected" : ""}>${esc(x[1])}</option>`).join("")}</select>` : ""; };
  const oferta = () => window.completo?.() || !window.perfil?.mio?.() || li.id !== yo.id ? "" : `<div class="ofe6"><p><b>${T("¿Por qué ganas y por qué pierdes?", "Why do you win and why do you lose?")}</b><br>${T("El análisis de todas estas partidas, un plan cada semana y tus partidas por héroe.", "The analysis of all these matches, a plan every week and your matches by hero.")}</p><button class="go2" data-avsus="1">${T("Ver la suscripción", "See the subscription")}</button></div>`;
  document.head.insertAdjacentHTML("beforeend", "<style>.ofe6{position:sticky;bottom:0;z-index:2;display:flex;flex-wrap:wrap;align-items:center;gap:8px 18px;background:linear-gradient(100deg,#6a4313,#2a1430 72%);border-radius:12px;padding:12px 16px;margin:14px 0 0;box-shadow:0 -8px 24px #000a}.ofe6 p{margin:0;flex:1 1 280px;line-height:1.3}.ofe6 b{font-size:20px}</style>");
  function pintaLista(pie = "") {
    const n = all().find(p => p[0] === li.id)?.[1] || "Jugador " + li.id, y = d.scrollTop, F = [[0, T("Todas", "All")], [1, T("Ganadas", "Won")], [2, T("Perdidas", "Lost")]];
    d.innerHTML = cabeza(T(`Partidas de ${esc(censor(n))}`, `${esc(censor(n))}'s matches`)) + `<div class="bar" style="margin:0">${F.map(([k, t]) => `<button data-avf="${k}" aria-pressed="${k === li.f}">${t}</button>`).join("")}${porHeroe()}</div><ul class="lp">${li.l.map(m => { const g = won(m); return `<li><button class="${g ? "g" : ""}" data-avp="${+m.match_id}">${cual(m.hero_id)}<span><b>${hero(m.hero_id)}</b><small><em>${g ? T("Victoria", "Win") : T("Derrota", "Loss")}</em>, ${esc(kindOf(m))}, ${Math.round((m.duration || 0) / 60)} min</small></span><span class="k">${+m.kills || 0} / ${+m.deaths || 0} / ${+m.assists || 0}${m.gold_per_min ? `<small>${num(m.gold_per_min)} ${T("de oro por minuto", "gold per minute")}</small>` : ""}</span><small class="cu">${cuando(m.start_time)}</small></button></li>`; }).join("")}</ul><p class="dim" role="status">${pie}</p>${li.mas && li.l.length ? `<div class="bar"><button class="go2" data-avm="1">${T("Ver más partidas", "See more matches")}</button></div>` : ""}${oferta()}`; d.scrollTop = y;
  }
  async function trae() {
    const yo_ = ++turno, L = li; pintaLista(T("Cargando…", "Loading…"));
    try {
      const [x] = await Promise.all([pide(`players/${L.id}/matches?significant=0&limit=${HOJA}&offset=${L.de}${L.f ? "&win=" + (L.f === 1 ? 1 : 0) : ""}${L.h ? "&hero_id=" + L.h : ""}${CAMPOS}`), H()]); if (yo_ !== turno) return;
      const r = Array.isArray(x) ? x : [], ya = new Set((L.de ? L.l : []).map(m => +m.match_id)); L.l = [...L.de ? L.l : [], ...r.filter(m => !ya.has(+m.match_id))]; L.de += HOJA; L.mas = r.length >= HOJA;
      pintaLista(L.l.length ? L.mas ? "" : T("No hay más partidas.", "No more matches.") : L.h ? T("No tienes partidas con ese héroe.", "No matches with that hero.") : T("No hay partidas públicas. Se activan en Dota 2: Opciones, Social, «Exponer datos públicos de partidas».", "No public matches. Turn them on in Dota 2: Options, Social, “Expose Public Match Data”."));
    } catch (e) { if (yo_ !== turno) return; L.mas = true; pintaLista(T("No se pudieron traer más ahora. Prueba en un minuto.", "Could not load more right now. Try in a minute.")); }
  }
  // Mientras llega la lista completa se enseñan las que la página ya tiene.
  function lista(id, f = 0, h = 0) { const p = data?.players.find(x => x.id === id), t = new Map([...(p?.m || []), ...(p?.rec || [])].map(m => [+m.match_id, m])); li = {id, f, h, de: 0, mas: false, l: [...t.values()].filter(m => (!f || won(m) === (f === 1)) && (!h || m.hero_id === h)).sort((a, b) => b.start_time - a.start_time).slice(0, HOJA)}; if (!d.open) d.showModal(); d.scrollTop = 0; trae(); }
  const atras = () => vuelve ? `<button data-avb="1">${T("Volver a la lista", "Back to the list")}</button>` : "";
  async function partida(id, de) {
    vuelve = de === li && !!li; const cabezaP = t => cabeza(t, atras());
    const yo_ = ++turno, t = T("Partida", "Match"); d.innerHTML = cabezaP(t) + `<p>${T("Cargando…", "Loading…")}</p>`; if (!d.open) d.showModal(); d.scrollTop = 0;
    try {
      const [m] = await Promise.all([pide("matches/" + id, () => { if (yo_ === turno) d.innerHTML = cabezaP(t) + `<p>${T("Hay muchas consultas a la vez. Sale sola en unos segundos.", "Too many requests at once. It will open by itself in a few seconds.")}</p>`; }), H()]); if (yo_ !== turno) return; const gente = Array.isArray(m.players) ? m.players : [];
      const eq = r => `<h3>${r ? "Radiant" : "Dire"} <span class="${m.radiant_win === r ? "gana" : "pierde"}">${m.radiant_win === r ? T("ganó", "won") : T("perdió", "lost")}</span></h3><div class="tb"><table><tr><th>${T("Jugador", "Player")}</th><th>${T("Héroe", "Hero")}</th><th class="n">K / M / A</th><th class="n">${T("Oro/min", "GPM")}</th><th class="n">${T("Exp/min", "XPM")}</th><th class="n">${T("Golpes", "LH")}</th><th class="n">${T("Valor", "Net worth")}</th><th class="n">${T("Daño", "Damage")}</th><th class="n">${T("Torres", "Towers")}</th><th class="n">${T("Curación", "Healing")}</th></tr>${gente.filter(p => (p.player_slot < 128) === r).map(p => { const mio = p.account_id && all().find(x => x[0] === p.account_id); return `<tr class="${mio ? "yo" : ""}"><td>${esc(mio?.[1] || (p.personaname ? censor(String(p.personaname).slice(0, 24)) : T("Anónimo", "Anonymous")))}</td><td>${hero(p.hero_id)}${window.notas ? ` <i class="rol8">${notas.puesto(p, m)}</i>` : ""}</td><td class="n">${+p.kills || 0} / ${+p.deaths || 0} / ${+p.assists || 0}</td><td class="n">${num(p.gold_per_min)}</td><td class="n">${num(p.xp_per_min)}</td><td class="n">${num(p.last_hits)}</td><td class="n">${num(p.net_worth ?? p.total_gold)}</td><td class="n">${num(p.hero_damage)}</td><td class="n">${num(p.tower_damage)}</td><td class="n">${num(p.hero_healing)}</td></tr>`; }).join("")}</table></div>`;
      d.innerHTML = cabezaP(`${t} ${+m.match_id || id}`) + `<p>${T("Tipo:", "Type:")} ${esc(kindOf(m))}. ${Math.round((m.duration || 0) / 60)} min, ${ago(m.start_time)}. Radiant ${+m.radiant_score || 0}, Dire ${+m.dire_score || 0}.</p><div id="ana"></div>${eq(true)}${eq(false)}<p class="dim">${T("Datos de OpenDota.", "Data from OpenDota.")}</p>`; window.analiza?.($("ana"), m);
    } catch (e) { if (yo_ === turno) d.innerHTML = cabezaP(t) + `<p>${T("No se pudo traer esta partida ahora. Prueba en un minuto.", "Could not load this match right now. Try in a minute.")}</p>`; }
  }
  // Los enlaces a OpenDota de toda la página se abren aquí dentro.
  document.addEventListener("click", e => {
    const b = e.target.closest?.("[data-avz]"), a = e.target.closest?.('a[href^="https://www.opendota.com/"]'), m = a && /\/(matches|players)\/(\d+)/.exec(a.href);
    const l = e.target.closest?.("[data-avl]"), g = e.target.closest?.("[data-avg]"); if (l) return lista(+l.dataset.avl); if (g) return partida(g.dataset.avg);
    if (b) return abre(+b.dataset.avz);
    if (m && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); m[1] === "matches" ? partida(m[2]) : abre(+m[2]); }
  });
  d.addEventListener("click", e => { const x = e.target.closest("button")?.dataset; if (e.target === d || x?.avx) return d.close(); if (x?.avd) abre(quien, +x.avd); if (x?.avf) lista(li.id, +x.avf, li.h); if (x?.avsus) { d.close(); view = "premios"; draw(); scrollTo(0, 0); } if (x?.avm) trae(); if (x?.avp) { li.y = d.scrollTop; partida(x.avp, li); } if (x?.avb) { turno++; pintaLista(li.mas ? "" : T("No hay más partidas.", "No more matches.")); d.scrollTop = li.y || 0; } });
  d.addEventListener("change", e => { if (e.target.matches("[data-avh]")) lista(li.id, li.f, +e.target.value); });
  d.addEventListener("close", () => { turno++; });
  // Las tuyas se actualizan solas aunque no las abras.
  const mias = () => { const id = window.perfil?.mio?.() ? yo.id : 0, v = id && lee()[id + ":0"]; if (id && !document.hidden && (!v || Date.now() - v.at > VIEJO)) baja(id, 0).catch(() => {}); };
  setTimeout(mias, 25e3); setInterval(mias, 36e5);
  window.avanzado = {abre, partida, pide, lista};
})();
