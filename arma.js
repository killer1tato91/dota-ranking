// Qué armar durante la partida: va con el cronómetro de los relojes y lo dice con la misma voz.
// No lee Dota 2. El minuto sale de una cuenta de cuánto oro lleva cada rol; tú marcas lo que ya compraste.
(() => {
  "use strict";
  const C = window.compras, R = window.relojes; if (!C || !R) return;
  const EN = !!window.idioma?.en, T = (es, en) => EN ? en : es, SK = "dota-arma", ORO = [0, 520, 520, 430, 320, 270], BOTAS = ["", "power_treads", "power_treads", "phase_boots", "arcane_boots", "arcane_boots"];
  const NOES = /boots|treads|dragon_lance|^sange$|^yasha$|^kaya$|lesser_crit|soul_booster|^pers$|oblivion|aghanims_shard|vanguard|mekansm/;
  let e = {id: 0, ya: [], turbo: 0, ...readJson(SK, {})}, dicho = new Map(), firma = "", ruta = [];
  if (!Array.isArray(e.ya)) e.ya = [];
  const guarda = () => keep(SK, e), pide = () => { const g = readJson("dota-compras", {}), l = (Array.isArray(g.e) ? g.e : []).map(x => C.POR.get(x)).filter(Boolean); return {rol: g.rol, yo: C.POR.get(g.yo), l}; };
  // El orden: lo barato, las botas, lo que más se compra con tu héroe si eres de los que cargan, lo que frena a los rivales y lo del final.
  function traza() {
    const {rol, yo, l} = pide(), pop = yo && readJson("dota-pop-" + yo.id, null)?.v || null, f = [rol, yo?.id, l.map(h => h.id), pop ? 1 : 0, e.turbo].join(); if (f === firma) return ruta; firma = f; ruta = [];
    if (!rol || !l.length) return ruta;
    const {sale} = C.plan(rol, yo, l, pop), k = x => (x || []).map(y => y.k), base = pop && rol < 4 ? Object.entries(pop).filter(([x]) => !NOES.test(x) && C.PRE.get(x)?.c >= 2000).sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 2) : [];
    const orden = [...new Set([...k(sale[0]).sort((a, b) => C.PRE.get(a).c - C.PRE.get(b).c), BOTAS[rol], ...base.slice(0, 1), ...k(sale[1]).slice(0, rol < 3 ? 1 : 3), ...k(sale[2]).slice(0, 1), ...base.slice(1), ...k(sale[1]), ...k(sale[2])])].slice(0, 9);
    let c = -600; ruta = orden.map(x => { const o = C.PRE.get(x); c += o.c; return {k: x, n: o.n, c: o.c, t: Math.max(0, c / (ORO[rol] * (e.turbo ? 2 : 1))) * 60, por: C.OB[x]?.[EN ? 3 : 2] || (x === BOTAS[rol] ? T("Te mueves más rápido.", "You move faster.") : T("Es de lo que más se compra con tu héroe.", "One of the most bought items on your hero."))}; });
    return ruta;
  }
  const nueva = () => { const i = R.id(); if (i && Math.abs(i - e.id) > 1) { e.id = i; e.ya = []; dicho.clear(); guarda(); } }, sigue = () => traza().find(x => !e.ya.includes(x.k));
  function tic(t, habla) {
    nueva(); const x = sigue(); if (!x) { if (!traza().length && t > 5 && t < 90 && !dicho.has("falta")) { dicho.set("falta", t); habla(T("Pon tu rol y los rivales en Qué comprar, y te digo qué armar", "Set your role and the enemies in What to buy, and I will tell you what to build")); } return pinta(); }
    // Lo dice medio minuto antes, y otra vez a los tres minutos si no lo marcaste.
    const u = dicho.get(x.k); if (t >= x.t - 30 && (u === undefined || u !== -1 && t - u > 180)) { habla(u === undefined ? `${T("Compra", "Buy")} ${x.n}. ${x.por}` : `${T("Te falta", "You still need")} ${x.n}`); dicho.set(x.k, u === undefined ? t : -1); }
    pinta();
  }
  function compro() { const x = sigue(); if (!x) return; e.ya.push(x.k); guarda(); pinta(true); }
  const linea = () => { const x = sigue(); return x ? `<div class="co"><span>${T("Compra", "Buy")} <b>${esc(x.n)}</b>, ${x.c}</span><br><button data-arma="1">${T("Ya lo compré", "Bought it")}</button></div>` : ""; };

  document.head.insertAdjacentHTML("beforeend", `<style>
.arma{background:var(--panel);border-radius:12px;padding:12px 14px;margin:0 0 16px;max-width:1000px}.arma h3{margin:0 0 8px;font:900 24px/1.1 "Grenze Gotisch",serif;color:var(--gold)}.arma .aho{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.arma .aho img{width:74px;height:54px;border-radius:6px}.arma .aho div{flex:1 1 220px}.arma .aho b{font-size:21px}.arma .aho p{margin:2px 0 0}
.arma ol{list-style:none;margin:12px 0 0;padding:0;display:flex;gap:6px;flex-wrap:wrap}.arma ol button{display:grid;justify-items:center;gap:3px;padding:6px;min-height:0;font-size:13px;font-weight:500}.arma ol img{width:46px;height:34px;border-radius:4px}.arma ol button[aria-pressed=true]{opacity:.35;background:none;color:inherit}.arma .bar{margin:0}.arma label{display:inline-flex;gap:8px;align-items:center;margin:10px 0 0;font-weight:500}.arma label input{width:18px;height:18px;min-height:0;margin:0;accent-color:var(--gold)}
</style>`);
  const im = k => `<img alt="" loading="lazy" src="https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/items/${k}.png">`;
  let ult = "";
  function pinta(ya) {
    const aqui = view === "items" ? document.querySelector("#qc .sit") : view === "relojes" ? document.querySelector("#rjf") : null; if (!aqui) return;
    let c = document.getElementById("arma"); if (!c || !c.isConnected) { c = document.createElement("section"); c.id = "arma"; c.className = "arma"; c.dataset.es = "1"; ult = ""; } if (c.nextElementSibling !== aqui && c.previousElementSibling !== aqui) view === "items" ? aqui.after(c) : aqui.before(c);
    const l = traza(), x = sigue(), hay = R.hay(), h = `<h3>${T("Qué armar en la partida", "What to build during the match")}</h3>` + (!l.length ? `<p style="margin:0">${view === "items" ? T("Pon tu rol y los rivales, y te lo digo con la voz de los relojes.", "Set your role and the enemies, and the timer voice will tell you.") : `<button data-armav="1" class="go2">${T("Poner mi rol y los rivales", "Set my role and the enemies")}</button>`}</p>`
      : `${x ? `<div class="aho">${im(x.k)}<div><b>${esc(x.n)}</b><p>${x.por}</p><p class="dim">${x.c} ${T("de oro, hacia el", "gold, around")} ${R.mmss(Math.round(x.t / 30) * 30)}</p></div><div class="bar" style="flex:0 1 auto">${hay ? `<button data-arma="1" class="go2">${T("Ya lo compré", "Bought it")}</button>` : `<button data-armae="1" class="go2">${T("Empezó la partida", "The match started")}</button>`}${hay && R.puede() ? `<button data-rj="flota">${T("Ventana flotante", "Floating window")}</button>` : ""}</div></div>` : `<p style="margin:0">${T("Ya tienes todo lo de la lista.", "You have everything on the list.")}</p>`}
<ol>${l.map(y => `<li><button data-armak="${y.k}" aria-pressed="${e.ya.includes(y.k)}" aria-label="${esc(y.n)}" title="${esc(y.n)}">${im(y.k)}${R.mmss(Math.round(y.t / 30) * 30)}</button></li>`).join("")}</ol><label><input type="checkbox" data-armat="1" ${e.turbo ? "checked" : ""}>${T("Es Turbo", "Turbo match")}</label><p class="dim" style="margin:6px 0 0">${T("Los minutos son aproximados. Toca un objeto para marcar que ya lo tienes. No lee tu partida.", "Times are estimates. Tap an item to mark it as bought. It does not read your match.")}</p>`);
    if (h !== ult) { const f = c.contains(document.activeElement) && document.activeElement.dataset.armak; c.innerHTML = ult = h; if (f) c.querySelector(`[data-armak="${f}"]`)?.focus(); }
  }
  document.addEventListener("click", ev => {
    const b = ev.target.closest?.("#arma button")?.dataset;
    if (b?.arma) compro();
    if (b?.armae) { R.empieza(); nueva(); pinta(); }
    if (b?.armav) document.querySelector('#tabs [data-v="items"]')?.click();
    if (b?.armak) { e.ya = e.ya.includes(b.armak) ? e.ya.filter(x => x !== b.armak) : [...e.ya, b.armak]; guarda(); pinta(); }
    if (ev.target.closest?.("#qc,#rjh,[data-rj]")) setTimeout(pinta, 30);
  });
  document.addEventListener("change", ev => { if (ev.target.dataset?.armat) { e.turbo = ev.target.checked ? 1 : 0; guarda(); pinta(); } });
  document.addEventListener("submit", ev => { if (ev.target.closest("#qc,#rjf")) setTimeout(pinta, 30); });
  const draw9 = draw; draw = function () { draw9(); pinta(); };
  window.arma = {tic, linea, compro, traza};
  setInterval(() => { if (!document.hidden) pinta(); }, 1500); if (data) draw();
})();
