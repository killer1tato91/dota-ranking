// Comparar dos jugadores desde la carta, con la gráfica de cinco puntas como en Dota 2. Reemplaza a «1 contra 1».
{
  delete VIEWS.duel;
  if (view === "duel") view = "rank";
  document.head.insertAdjacentHTML("beforeend", `<style>
.cmp{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:end;margin:12px 0}.cmp label{margin:0}.cmp .num{font-size:30px;padding-bottom:8px}
.cmp select{min-width:0}.radar{display:block;width:100%;max-width:400px;margin:0 auto}
.radar text{font:700 15px Grenze,serif;fill:var(--text)}
.ley{display:flex;justify-content:center;gap:20px;flex-wrap:wrap;margin:4px 0 14px}.ley span::before{content:"";display:inline-block;width:14px;height:14px;border-radius:3px;margin-right:7px;vertical-align:-1px;background:var(--gold)}.ley span+span::before{background:var(--rad)}
</style>`);
  let otro = 0, abierto = false;
  const prom = (p, k) => p.n ? p.m.reduce((a, x) => a + (x[k] || 0), 0) / p.n : 0, heroes = p => new Set(p.m.map(x => x.hero_id)).size;
  // De 0 a 1. Los topes son los de una partida muy buena.
  const EJES = [
    ["Pelea", p => cl((prom(p, "hero_damage") - 5000) / 30000)],
    ["Farmeo", p => cl((p.gpm - 200) / 500)],
    ["Apoyo", p => cl((prom(p, "assists") - 3) / 17)],
    ["Empuje", p => cl(prom(p, "tower_damage") / 6000)],
    ["Versatilidad", p => cl(heroes(p) / Math.max(10, Math.min(40, p.n)))]
  ];
  const punto = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [200 + r * Math.cos(a), 165 + r * Math.sin(a)]; };
  const forma = f => EJES.map((_, i) => punto(i, f(i)).map(n => n.toFixed(1)).join()).join(" ");
  function radar(a, b) {
    const v = [a, b].map(p => EJES.map(e => e[1](p)));
    const poli = (x, c, d) => `<polygon points="${forma(i => 12 + 108 * x[i])}" fill="${c}" fill-opacity=".28" stroke="${c}" stroke-width="3" stroke-linejoin="round" ${d}/>`;
    return `<svg class="radar" viewBox="-30 10 460 290" role="img" aria-label="${EJES.map((e, i) => `${e[0]}: ${esc(a.name)} ${Math.round(v[0][i] * 100)}, ${esc(b.name)} ${Math.round(v[1][i] * 100)}`).join(". ")}">
${[.25, .5, .75, 1].map(k => `<polygon points="${forma(() => 12 + 108 * k)}" fill="none" stroke="var(--line)"/>`).join("")}${EJES.map((_, i) => `<line x1="200" y1="165" x2="${punto(i, 120)[0]}" y2="${punto(i, 120)[1]}" stroke="var(--line)"/>`).join("")}
${poli(v[0], "#f3b83f", "")}${poli(v[1], "#8fd6b4", 'stroke-dasharray="7 4"')}${EJES.map((e, i) => { const [x, y] = punto(i, 136); return `<text x="${x}" y="${y + 5}" text-anchor="${Math.abs(x - 200) < 5 ? "middle" : x > 200 ? "start" : "end"}">${e[0]}</text>`; }).join("")}</svg>`;
  }
  const mil = x => (x / 1000).toFixed(1) + "k";
  function pinta() {
    const s = rankAll(), a = s.find(p => p.id === sheetId), d = $("sheet");
    if (!a) return;
    if (!otro || otro === a.id || !s.some(p => p.id === otro)) { const m = window.perfil?.mio?.() ? readJson("dota-dueno", {}).id : 0; otro = (m !== a.id && s.find(p => p.id === m) || s.find(p => p.id !== a.id && p.n) || s.find(p => p.id !== a.id))?.id || 0; }
    const b = s.find(p => p.id === otro);
    if (!b) { d.innerHTML = `<div class="hd"><h2>Comparar</h2><button data-close="1">Cerrar</button></div><p>Hacen falta dos jugadores.</p>`; return; }
    const elige = (p, q, k) => `<label>${k ? "Contra" : "Jugador"}<select data-cmp="${k}">${s.filter(x => x.id !== q.id).map(x => `<option value="${x.id}" ${x.id === p.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>`;
    let h = `<div class="hd"><h2>Comparar</h2><button data-cmpno="1">Ver carta</button><button data-close="1">Cerrar</button></div><div class="cmp">${elige(a, b, 0)}<span class="num">VS</span>${elige(b, a, 1)}</div>`;
    const lleno = a.n && b.n, filas = [["Medalla", a.tier, b.tier, medal, 1]];
    if (lleno) {
      const f = (t, g, fm, dir = 1) => filas.push([t, g(a), g(b), fm, dir]), uno = x => x.toFixed(1);
      h += `${radar(a, b)}<p class="ley"><span>${esc(a.name)}</span><span>${esc(b.name)}</span></p>`;
      f("Victorias", p => p.wr, pct); f("Partidas", p => p.n, x => x, 0); f("KDA", p => p.kda, x => x.toFixed(2)); f("Asesinatos", p => prom(p, "kills"), uno); f("Muertes", p => p.deaths, uno, -1); f("Asistencias", p => prom(p, "assists"), uno);
      f("Oro por minuto", p => p.gpm, x => x); f("Daño a héroes", p => p.hd, mil); f("Daño a torres", p => p.td, mil); f("Héroes distintos", heroes, x => x);
    }
    // Los MVP van por cada 100 partidas miradas: a unos se les han podido mirar más que a otros.
    const V = [a, b].map(p => window.vitrina?.mvp(p.id, () => { if (!abierto || !$("sheet").open || !$("sheet").querySelector(".cmp")) return; const k = document.activeElement?.dataset?.cmp; pinta(); if (k !== undefined) $("sheet").querySelector(`[data-cmp="${k}"]`)?.focus(); })), I = !!window.idioma?.en, de100 = (v, i) => v[i] / v[2] * 100;
    if (V.every(v => v?.[2] >= 20)) V.forEach((v, i) => { if (!i) filas.push([I ? "MVPs per 100 matches" : "MVP por cada 100 partidas", de100(v, 0), de100(V[1], 0), q => q.toFixed(1), 1], [I ? "Mentions per 100 matches" : "Menciones por cada 100", de100(v, 1), de100(V[1], 1), q => q.toFixed(1), 1], [I ? "Total MVPs" : "Veces MVP en total", v[0], V[1][0], q => q, 0]); });
    let x = 0, y = 0;
    h += `<table class="duel">${filas.map(([t, p, q, fm, dir]) => { const c = Math.sign((p - q) * dir); if (c > 0) x++; if (c < 0) y++; return `<tr><td style="text-align:left" class="${c > 0 ? "win" : ""}">${fm(p)}</td><td>${t}</td><td class="${c < 0 ? "win" : ""}">${fm(q)}</td></tr>`; }).join("")}</table>`;
    if (!lleno) h += `<p class="dim" style="margin-top:12px">Solo se compara la medalla. Faltan las partidas visibles de ${esc([a, b].filter(p => !p.n).map(p => p.name).join(" y "))}.</p>`;
    else {
      const m = new Map(b.m.map(z => [z.match_id, z])), lado = z => z.player_slot < 128, j = a.m.filter(z => m.has(z.match_id)), juntos = j.filter(z => lado(z) === lado(m.get(z.match_id))), contra = j.filter(z => lado(z) !== lado(m.get(z.match_id)));
      h += `<p class="num res">${x === y ? `Empate a ${x}` : `Gana ${esc(x > y ? a.name : b.name)}, ${Math.max(x, y)} a ${Math.min(x, y)}`}</p><p>${juntos.length ? `Jugando juntos: ${juntos.filter(won).length} victorias en ${juntos.length} partidas.` : "No han jugado juntos en este periodo."} ${contra.length ? `En contra: ${esc(a.name)} ${contra.filter(won).length}, ${esc(b.name)} ${contra.length - contra.filter(won).length}.` : ""}</p><p class="dim">Promedio por partida de los últimos ${days} días.</p>`;
    }
    d.innerHTML = h;
  }
  const hoja0 = drawSheet;
  drawSheet = function () {
    if (abierto) return pinta();
    hoja0();
    const c = $("sheet").querySelector("[data-close]");
    if (c && data.players.length > 1) c.insertAdjacentHTML("beforebegin", '<button data-cmpsi="1">Comparar</button>');
  };
  document.addEventListener("click", e => {
    const d = e.target.closest?.("button")?.dataset; if (!d) return;
    if (d.card) { abierto = false; otro = 0; }
    if (d.cmpsi || d.cmpno) { abierto = !!d.cmpsi; drawSheet(); $("sheet").scrollTop = 0; $("sheet").querySelector(abierto ? "[data-cmp='1']" : "[data-cmpsi]")?.focus(); }
  }, true);
  document.addEventListener("change", e => {
    const k = e.target.dataset?.cmp; if (k === undefined) return;
    if (k === "1") otro = +e.target.value; else sheetId = +e.target.value;
    pinta(); $("sheet").querySelector(`[data-cmp="${k}"]`)?.focus();
  });
}
if (data) draw();
