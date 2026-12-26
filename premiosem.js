// Premios del periodo, en tarjetas con el héroe de cada ganador, y los premios de la semana en el Diario: salen el domingo y siguen el lunes.
// Cuentan los que sigues y tú; quien no sigue a nadie, o no ha entrado, ve los de todos.
(() => {
  "use strict";
  const EN = !!window.idioma?.en, T = (es, en) => EN ? en : es, miId = () => window.perfil?.mio?.() ? yo.id : 0, SEM = 7 * 864e5, INI = Date.UTC(2024, 0, 1, 5);   // lunes, 12 de la noche en Nueva York
  const med = (l, f) => l.reduce((a, m) => a + f(m), 0) / Math.max(1, l.length), kda = l => (med(l, m => m.kills) + med(l, m => m.assists)) / Math.max(1 / Math.max(1, l.length), med(l, m => m.deaths));
  const PR = [
    {k: "kda", c: "#ffc94d", art: "trofeo", min: 3, n: T("Mejor KDA", "Best KDA"), v: kda, t: v => v.toFixed(2), uno: (a, v) => [T(`${a} fue el mejor KDA de la semana`, `${a} had the best KDA of the week`), T(`KDA de ${v}. Mata, asiste y casi no muere.`, `KDA of ${v}. Kills, assists and barely dies.`)], r: (a, n) => T(`${a} lleva ${n} semanas con el mejor KDA`, `${a} has had the best KDA for ${n} weeks`)},
    {k: "asi", c: "#93e066", art: "espada", min: 3, n: T("Mejor asistente", "Best assister"), v: l => med(l, m => m.assists), t: v => v.toFixed(1), u: T("asistencias por partida", "assists per match"), uno: (a, v) => [T(`${a} fue el mejor asistente de la semana`, `${a} was the best assister of the week`), T(`${v} asistencias por partida. Sin él no hay pelea.`, `${v} assists per match. No fight without this one.`)], r: (a, n) => T(`${a} lleva ${n} semanas siendo el mejor asistente`, `${a} has been the best assister for ${n} weeks`)},
    {k: "win", c: "#ff8a3c", art: "trofeo", min: 5, n: T("El que más gana", "Top winner"), v: l => 100 * l.filter(won).length / l.length, t: v => Math.round(v) + "%", u: T("de victorias", "win rate"), uno: (a, v) => [T(`${a} fue el que más ganó esta semana`, `${a} won the most this week`), T(`Ganó el ${v} de sus partidas.`, `Won ${v} of the matches.`)], r: (a, n) => T(`${a} lleva ${n} semanas ganando más que nadie`, `${a} has out-won everyone for ${n} weeks`)},
    {k: "man", c: "#ff5442", art: "cabeza", min: 3, n: T("El manco", "The feeder"), v: l => med(l, m => m.deaths), t: v => v.toFixed(1), u: T("muertes por partida", "deaths per match"), uno: (a, v) => [T(`${a} fue el manco de la semana`, `${a} was the feeder of the week`), T(`${v} muertes por partida. El rival le manda saludos.`, `${v} deaths per match. The enemy team says hi.`)], r: (a, n) => T(`${a} lleva ${n} semanas siendo el manco`, `${a} has been the feeder for ${n} weeks`)},
    {k: "vic", c: "#b48cff", art: "desvelado", min: 1, n: T("El viciado", "The addict"), v: l => l.length, t: v => String(v), u: T("partidas", "matches"), uno: (a, v) => [T(`${a} fue el viciado de la semana`, `${a} was the addict of the week`), T(`${v} partidas en siete días. Que alguien le abra la ventana.`, `${v} matches in seven days. Somebody open a window.`)], r: (a, n) => T(`${a} lleva ${n} semanas siendo el viciado`, `${a} has been the addict for ${n} weeks`)}];
  const grupo = () => { const l = data?.players || [], y = miId(), s = y ? l.filter(p => p.id === y || window.siguiendo?.(p.id)) : []; return s.some(p => p.id !== y) ? s : l; };
  // Si empatan, manda quien jugó más; si siguen iguales, no hay ganador.
  const gana = (p, ls) => { const w = ls.filter(x => x[1].length >= p.min).map(([q, l]) => ({q, l, v: p.v(l)})).filter(x => x.v > 0).sort((a, b) => b.v - a.v || b.l.length - a.l.length); return !w[0] || w[1] && w[1].v === w[0].v && w[1].l.length === w[0].l.length ? null : w[0]; };
  const heroe = l => { const c = {}; for (const m of l) c[m.hero_id] = (c[m.hero_id] || 0) + 1; return +Object.keys(c).sort((a, b) => c[b] - c[a])[0] || 0; };
  document.head.insertAdjacentHTML("beforeend", `<style>
.pmo{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr));gap:12px;margin:0 0 28px;padding:0;list-style:none}.pmo .pm{position:relative;isolation:isolate;overflow:hidden;min-height:176px;padding:16px;display:flex;flex-direction:column;justify-content:flex-end;border-radius:6px 20px 6px 20px;background:linear-gradient(115deg,#140b20 25%,color-mix(in srgb,var(--c) 42%,#140b20));box-shadow:0 8px 24px #0008,inset 0 0 0 1px color-mix(in srgb,var(--c) 50%,transparent);transition:transform .25s,box-shadow .25s}.pmo .pm:hover{transform:translateY(-3px);box-shadow:0 16px 38px #000b,inset 0 0 0 2px var(--c),0 0 30px color-mix(in srgb,var(--c) 38%,transparent)}
.pmo .pm>:is(img,canvas.hvv){position:absolute;right:-7%;top:0;width:74%;height:100%;z-index:-2;object-fit:cover;object-position:50% 16%;mask:linear-gradient(90deg,transparent 4%,#000 55%)}.pmo .pm>canvas.hvv{height:135%;top:-4%}.pmo .pm::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(0deg,#140b20e6 6%,transparent 80%)}.pmo .pm>canvas.chi{z-index:-1}
.pmo strong{font:900 46px/.9 "Grenze Gotisch",Grenze,serif;color:var(--c);font-variant-numeric:lining-nums tabular-nums;text-shadow:0 0 24px color-mix(in srgb,var(--c) 60%,transparent),0 2px 8px #000}.pmo i{font:500 17px/1 Grenze,serif;color:#fff;text-shadow:0 1px 5px #000}.pmo b{font:900 25px/1.1 "Grenze Gotisch",Grenze,serif;text-shadow:0 2px 8px #000;overflow-wrap:anywhere}.pmo span{text-shadow:0 1px 5px #000;font-size:17px}.pmo .ra{align-self:flex-start;margin-top:8px;padding:2px 11px;border-radius:99px;background:var(--c);color:#1a0f24;font-weight:700;font-size:15px;text-shadow:none}
@media(min-width:860px){.pmo{grid-template-columns:repeat(6,1fr)}.pmo .pm{grid-column:span 2}.pmo .pm:nth-child(-n+2){grid-column:span 3}}
</style>`);
  const lunes = (t = Date.now()) => Math.floor((t - INI) / SEM), dia = () => Math.floor((Date.now() - INI) / 864e5) % 7;
  // Semana s (lunes a domingo): las partidas de cada quien. Hacia atrás se cuenta cuántas seguidas lleva el mismo ganador.
  const enSem = (l, s) => l.map(p => [p, (p.m || []).filter(m => lunes(m.start_time * 1000) === s)]);
  const racha = (p, l, s, id) => { let n = 1; while (n < 12 && gana(p, enSem(l, s - n))?.q.id === id) n++; return n; };
  const TONO = {trofeo: "oro", espada: "fuego", cabeza: "sangre", desvelado: "luna"};
  let vieja = null, clave = "";
  const extra0 = extra; extra = function (s) {
    extra0(s); const e = $("extra"), h2 = [...e.querySelectorAll("h2")].find(x => x.textContent === "Premios del periodo"), tb = h2?.nextElementSibling; if (tb?.tagName !== "TABLE") return;
    const g = grupo(), ids = new Set(g.map(p => p.id)), l = s.filter(p => p.ok && ids.has(p.id)).map(p => [p, p.m]); if (l.length < 2) { h2.remove(); tb.remove(); return; }
    const s0 = lunes() - (dia() === 6 ? 0 : 1);
    const c = PR.map(p => { const w = gana(p, l); if (!w) return ""; const id = heroe(w.l), he = window.epico?.slug(id) || "", ya = gana(p, enSem(g, s0))?.q.id === w.q.id, r = ya ? racha(p, g, s0, w.q.id) : 1; return `<li class="pm" style="--c:${p.c}" data-hf="${TONO[p.art]}" data-hfn=".7">${he ? `<img alt="" loading="lazy" data-hv="${esc(he)}" src="${epico.cara(id)}" onerror="this.remove()">` : ""}<strong>${p.t(w.v)}${p.u ? ` <i>${p.u}</i>` : ""}</strong><b>${esc(w.q.name)}</b><span>${p.n}</span>${r > 1 ? `<span class="ra">${T(`${r} semanas seguidas`, `${r} weeks in a row`)}</span>` : ""}</li>`; }).join("");
    if (!c) { h2.remove(); tb.remove(); return; }
    // Al refrescar sin cambios se deja la misma lista, para no cortar el movimiento.
    if (!vieja || c !== clave) { vieja = document.createElement("ul"); vieja.className = "pmo"; vieja.dataset.es = "1"; vieja.innerHTML = c; clave = c; } tb.replaceWith(vieja);
  };
  const news0 = news; news = function () {
    const l = news0(), d = dia(), dom = d === 6; if (!dom && d !== 0 || !data) return l; const s = lunes() - (dom ? 0 : 1), g = grupo(); if (g.length < 2) return l; const ls = enSem(g, s), at = Math.floor((dom ? Date.now() : INI + (s + 1) * SEM) / 1000) - 60;
    const mias = PR.map((p, i) => { const w = gana(p, ls); if (!w) return null; const n = racha(p, g, s, w.q.id), [t, x] = p.uno(w.q.name, p.t(w.v)); return {at: at - i, kind: p.art === "cabeza" ? "bad" : "good", title: n > 1 ? p.r(w.q.name, n) : t, text: x + (dom ? T(" La semana cierra esta noche.", " The week closes tonight.") : ""), art: p.art, who: w.q.name, premio: 1}; }).filter(Boolean);
    return [...mias, ...l];
  };
  window.premiosem = {grupo, PR, racha, lunes, dia}; if (data) draw();
})();
