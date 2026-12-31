// Tu perfil decorado: fondo, marco, cartel, título y héroe favorito. Se edita en Mi perfil y lo ve cualquiera que abra tu carta.
(() => {
  "use strict";
  if (!window.lobby?.LLEGA || !window.monedas) return;
  const L = window.lobby, EN = !!window.idioma?.en, T = (es, en) => EN ? en : es, miId = () => window.perfil?.mio?.() ? yo.id : 0;
  const cerro = (y, c) => `<path fill="${c}" d="M0 ${y + 40}L70 ${y - 8}L130 ${y + 26}L215 ${y - 46}L290 ${y + 18}L360 ${y - 20}L455 ${y + 34}L540 ${y - 58}L625 ${y + 14}L700 ${y - 26}L800 ${y + 30}V240H0Z"/>`;
  const pinos = (y, c) => `<path fill="${c}" d="${Array.from({length: 17}, (_, i) => { const x = i * 50 + (i % 3) * 7 - 10, h = 46 + (i * 37) % 40; return `M${x - 20} ${y + 40}L${x} ${y - h}L${x + 20} ${y + 40}Z`; }).join("")}M0 ${y + 36}H800V240H0Z"/>`;
  const olas = (y, c) => `<path fill="${c}" d="M0 ${y}${Array.from({length: 8}, (_, i) => `Q${i * 100 + 25} ${y - 16} ${i * 100 + 50} ${y}T${i * 100 + 100} ${y}`).join("")}V240H0Z"/>`;
  const puntos = (n, c, a = 150) => Array.from({length: n}, (_, i) => `<circle cx="${(i * 197 + 40) % 800}" cy="${(i * 83 + 18) % a}" r="${1 + i % 3 * .7}" fill="${c}"/>`).join("");
  const rayos = c => Array.from({length: 12}, (_, i) => `<path fill="${c}" d="M400 250L${i * 80 - 60} -20H${i * 80 - 26}Z"/>`).join("");
  // nombre, solo suscriptores, cielo, dibujo
  const F = {
    noche: [T("Noche", "Night"), 0, "#241338,#4b2a63 70%", puntos(26, "#e9dcff") + '<circle cx="640" cy="62" r="32" fill="#f0e2ae"/><circle cx="626" cy="54" r="30" fill="#2f1a47"/>' + cerro(150, "#3a2250") + cerro(196, "#1f1030")],
    bosque: [T("Bosque", "Forest"), 0, "#123c34,#3f8a5c 80%", '<circle cx="150" cy="70" r="40" fill="#f3d98a"/>' + pinos(150, "#1f5a45") + pinos(196, "#0e332a")],
    brasa: [T("Brasa", "Ember"), 0, "#3a0f16,#c4472f 85%", '<circle cx="400" cy="150" r="70" fill="#ff9a4a"/>' + cerro(150, "#6a1a1c") + cerro(200, "#2c0a10") + `<g class="chis">${puntos(22, "#ffc27a", 220)}</g>`],
    rio: [T("Río", "River"), 0, "#0f3a4a,#5fb0a8 75%", '<circle cx="600" cy="70" r="36" fill="#fdf0c4"/>' + pinos(118, "#1d5560") + olas(160, "#2f7f8a") + olas(186, "#1f6272") + olas(212, "#124555")],
    aurora: [T("Aurora", "Aurora"), 1, "#07142e,#123a4a 90%", puntos(30, "#d9f6ff") + '<g class="aur"><path fill="#4be3a8" opacity=".45" d="M-60 90Q120 10 300 80T660 50T900 90V130Q700 90 520 140T140 130T-60 160Z"/><path fill="#8a7bff" opacity=".4" d="M-60 60Q160 -10 340 50T700 20T900 60V90Q680 60 500 100T120 90T-60 120Z"/></g>' + cerro(170, "#12324a") + cerro(206, "#071a2a")],
    tormenta: [T("Tormenta", "Storm"), 1, "#141a33,#46548a 85%", '<path fill="#0f1428" d="M0 0H800V46Q740 74 660 52T500 60T330 48T150 62T0 44Z"/><g class="ray"><path fill="#cfe4ff" d="M560 40L520 116H548L512 186L604 96H572L606 40Z"/><path fill="#cfe4ff" d="M220 44L196 98H216L190 150L254 82H232L250 44Z"/></g>' + cerro(176, "#2a3460") + cerro(210, "#0f1430")],
    oro: [T("Oro", "Gold"), 1, "#6a3a08,#e2a02c 85%", `<g class="gira" opacity=".35">${rayos("#fff0b8")}</g>` + puntos(20, "#fff6d8", 220) + cerro(186, "#a4650f") + cerro(214, "#5a3206")],
    abismo: [T("Abismo", "Abyss"), 1, "#0c0418,#3b0f5a 90%", puntos(30, "#d7b6ff", 220) + '<g class="gira2"><ellipse cx="560" cy="110" rx="120" ry="42" fill="none" stroke="#a24bff" stroke-width="12"/><ellipse cx="560" cy="110" rx="84" ry="27" fill="none" stroke="#ff6ad5" stroke-width="7"/></g><circle cx="560" cy="110" r="30" fill="#05010a"/>' + cerro(204, "#1a0730")],
    infierno: [T("Infierno", "Inferno"), 1, "#2a0508,#d8481a 90%", '<circle cx="500" cy="110" r="60" fill="#ffb04a"/>' + cerro(160, "#4a0d0c") + cerro(206, "#1c0406")],
    galaxia: [T("Galaxia", "Galaxy"), 1, "#050b22,#1c4a66 90%", puntos(40, "#dff0ff", 220) + '<ellipse cx="500" cy="110" rx="130" ry="48" fill="#7fa8ff" opacity=".35"/>' + cerro(204, "#06122a")]
  };
  document.head.insertAdjacentHTML("beforeend", `<style>
.ban{position:relative;overflow:hidden;border-radius:14px;margin:0 0 14px;min-height:190px;display:flex;flex-direction:column;justify-content:flex-end;gap:10px;padding:16px;isolation:isolate;color:#fff}
.ban>svg.fd{position:absolute;inset:0;width:100%;height:100%;z-index:-1}.ban::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,transparent 30%,#10061acc)}
.ban .id{display:flex;align-items:center;gap:12px}.ban .id>svg{flex:none}.ban .nb{font:900 clamp(28px,6vw,40px)/1 "Grenze Gotisch",Grenze,serif;overflow-wrap:anywhere;text-shadow:0 2px 6px #000}.ban .hr{display:flex;align-items:center;gap:6px;font-weight:600;text-shadow:0 1px 3px #000;margin-top:4px}
.ban .tits{display:flex;flex-wrap:wrap;gap:6px}.ban .tits span{background:#10061ab8;border:1px solid var(--gold);color:var(--gold);border-radius:999px;padding:2px 12px;font-weight:600;font-size:15px}
.car{position:relative;align-self:flex-start;max-width:100%;background:repeating-linear-gradient(2deg,#7a4b2a 0 9px,#6f4325 9px 18px);border:3px solid #3e2412;border-radius:6px;padding:9px 16px;font:600 19px/1.25 Grenze,Georgia,serif;color:#fff1d6;overflow-wrap:anywhere;box-shadow:0 5px 12px #0008;margin-top:18px;transform:rotate(-1deg)}
.car::before,.car::after{content:"";position:absolute;top:-19px;height:18px;width:3px;background:repeating-linear-gradient(#d8c08a 0 4px,#7a6234 4px 6px)}.car::before{left:22px}.car::after{right:22px}
.ban .mrc{position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:3}.ban.mhielo .mrc{box-shadow:inset 0 0 0 5px #9fdcff,inset 0 0 26px #6cc6ff}.ban.mfuego .mrc{box-shadow:inset 0 0 0 5px #ff8a4c,inset 0 0 28px #ff5a1f}.ban.marcana .mrc{box-shadow:inset 0 0 0 3px #c58bff,inset 0 0 0 7px #2a1238,inset 0 0 0 10px #c58bff,inset 0 0 34px #a24bff}.ban.aeg:not([class*=" m"]) .mrc{box-shadow:inset 0 0 0 5px var(--gold),inset 0 0 26px #ffcf5a}.ban.rap::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 42%,#fff3 50%,transparent 58%)}
.ban.pre{min-height:260px;padding:30px 34px 26px;border-radius:16px}.ban.pre .id,.ban.pre .tits{padding-left:clamp(20px,7vw,74px)}.fds button[aria-pressed=true] small{color:var(--ink)}.ban .som{position:absolute;inset:0;z-index:-1;background:linear-gradient(0deg,#07030ce0,#07030c55 42%,transparent 68%)}.ban.pre .cou{right:46px;bottom:40px}.ban>canvas.chi{z-index:2}
.fds button{position:relative;isolation:isolate}.fds canvas[data-fdo]{z-index:0;height:56px;inset:0 0 auto 0}.fds .ll{position:absolute;right:6px;top:5px;z-index:1;width:20px;height:20px;background:#120a1acc;border-radius:50%;padding:3px;color:var(--gold)}.fds small{color:var(--gold);font-size:14px}
.comos{margin:10px 0 0!important;font-size:17px;color:var(--dim)}.comos button{margin-left:6px}.mcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.mcs button{position:relative;min-height:92px;border:0;border-radius:12px;background:#1a0f24;font-weight:700;display:grid;place-items:center}.mcs button[aria-pressed=true]{outline:3px solid var(--gold);outline-offset:3px;color:var(--gold);background:#1a0f24}
.conm{position:relative}.conm summary{position:relative}.c.conm{border-color:transparent}
.ban .cou{position:absolute!important;left:auto;animation:none;right:14px;bottom:12px;width:44px;height:44px}
#ador{max-width:760px;margin:0 0 26px}#ador form{display:grid;gap:14px}#ador label{display:grid;gap:6px}#ador fieldset{border:0;padding:0;margin:0}#ador legend{padding:0;margin-bottom:8px}
.fds{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}.fds button{padding:0;overflow:hidden;border-radius:10px;display:block;text-align:left;min-height:0}.fds button[aria-pressed=true]{outline:3px solid var(--gold);outline-offset:1px}.fds svg{display:block;width:100%;height:56px}.fds span{display:block;padding:4px 8px 6px;font-size:15px}.fds button:disabled{opacity:.55}
#ador .obj{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0;margin:0}#ador .obj li{display:flex;align-items:center;gap:8px;background:var(--panel);border-radius:10px;padding:8px 12px}#ador .obj svg{width:28px;height:28px}
@media all{.ban .chis{animation:sube 7s linear infinite}.ban .aur{animation:aur 9s ease-in-out infinite alternate}.ban .ray{animation:ray 6s linear infinite}.ban .gira{transform-origin:400px 250px;animation:gir 14s ease-in-out infinite alternate}.ban .gira2{transform-origin:560px 110px;animation:aur 8s ease-in-out infinite alternate}}
@keyframes sube{to{transform:translateY(-60px)}}@keyframes aur{to{transform:translateX(34px) skewX(-6deg)}}@keyframes ray{0%,60%,64%,68%,100%{opacity:.18}62%,66%{opacity:1}}@keyframes gir{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}
</style>`);
  Object.assign(L.AVISO, {"ad-sus": T("Eso es para suscriptores.", "That is for subscribers.")});
  let gn = 0;
  const cielo = k => { const f = F[k] || F.noche, i = "cl" + ++gn, [a, b] = f[2].split(","), [c, p] = b.split(" "); return `<svg class="fd" viewBox="0 0 800 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><linearGradient id="${i}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="${p}" stop-color="${c}"/></linearGradient><path fill="url(#${i})" d="M0 0H800V240H0Z"/>${f[3]}</svg>`; };
  // ---------- lo que se ve ----------
  const V = new Map(), NADA = {f: "noche", h: 0, t: "", v: []};
  const CDN = "https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/heroes/icons/";
  let H = null; const heroes = async () => H ||= fetch(API + "heroes").then(r => r.ok ? r.json() : Promise.reject()).then(l => new Map(l.map(h => [h.id, [h.localized_name, String(h.name).replace("npc_dota_hero_", "")]]))).catch(() => { H = null; return new Map(); });
  let HM = new Map();
  const marcoDe = id => window.objetos?.marco?.(id) || "";
  function banner(id, v, mas) {
    const p = rankAll().find(x => x.id === id), n = p?.name || all().find(x => x[0] === id)?.[1] || "Jugador " + id, l = [...window.monedas.efectos(id), ...(mas?.item ? [mas] : [])], ti = e => e.item === "titulo" ? window.monedas.TD.titulo[5][e.op] : e.item === "aegis" ? T("Tiene el Aegis", "Holds the Aegis") : "";
    const h = v.h && (HM.get(v.h) || (data?.heroes?.[v.h] ? [data.heroes[v.h][0], ""] : null)), m = mas?.marco || marcoDe(id), hay = k => l.some(e => e.item === k), chips = l.map(ti).filter(Boolean), GM = window.fondos?.M[v.m] && !MARC[v.m];   // GM: marco de la tienda de Gemas, lo lleva cualquiera
    return `<div class="ban ${v.s || GM ? "pre" : ""} ${m && !v.s && !GM ? "m" + m : ""} ${hay("aegis") ? "aeg" : ""} ${hay("rapier") ? "rap" : ""}" data-es="1">${cielo(v.f)}${window.fondos?.lienzo(v.f) || ""}${(() => { const s = v.hb && window.compras?.POR?.get(v.h || +p?.heroes?.[0]?.[0])?.s; return s ? `<img class="hbk" src="/api/heroe/${esc(s)}" alt="">` : ""; })()}<i class="som"></i>${(v.s || GM) && window.fondos ? fondos.marco(v.m) : `<i class="mrc" ${m ? `data-chi="${{hielo: "hielo", fuego: "fuego", arcana: "vacio"}[m]}"` : ""}></i>`}${v.t ? `<div class="car">${esc(censor(v.t))}</div>` : ""}<div class="id">${p ? `<svg viewBox="0 0 48 48" width="56" height="56" aria-hidden="true"><path d="${ICON[p.badge]}" fill="${BADGE[p.badge][1]}" fill-rule="evenodd"/></svg>` : ""}<div><div class="nb"><span class="${v.x ? "gn gn-" + esc(v.x) : ""}">${esc(n)}</span></div>${h ? `<div class="hr">${h[1] ? `<img src="${CDN}${esc(h[1])}.png" width="28" height="28" alt="">` : ""}${T("Su héroe:", "Main hero:")} ${esc(h[0])}</div>` : ""}</div></div>${v.z && chips.push(v.z[EN ? 1 : 0]), chips.length ? `<div class="tits">${chips.map(x => `<span>${esc(x)}</span>`).join("")}</div>` : ""}${hay("courier") ? window.monedas.dib(window.monedas.TD.courier[3], "cou") : ""}</div>`;
  }
  window.perfilado = {F, get caja() { return caja; }, de: id => V.get(id)?.v || NADA, pon(id, o) { const x = V.get(id) || {at: Date.now()}; x.v = {...x.v || NADA, ...o}; V.set(id, x); if (borr) Object.assign(borr, o); ver(); if ($("sheet").open && +sheetId === id) viste(); }, id: miId, actual: () => ({...NADA, ...V.get(miId())?.v}), banner: (v, mas) => banner(miId() || rankAll()[0]?.id, {...(miId() ? actual() : NADA), ...v}, mas), prueba(o) { prueba = {...prueba, ...o}; view = "perfil"; draw(); scrollTo(0, 0); }};
  // Hasta tres cartas de su colección. Si ya no las tiene, no salen.
  const vitrina = (id, v) => { const K = window.cartas, l = K ? (v.v || []).map(n => K.mias(id).find(o => o.n === n)).filter(Boolean).slice(0, 3) : []; return l.length ? `<div class="vit" data-es="1">${l.map(o => `<button data-kab="${K.es(o.t)}" data-kde="1" data-ked="${o.ed}" aria-label="${window.objetos.nomO(o.t)}">${K.carta(K.es(o.t), {ed: o.ed})}</button>`).join("")}</div>` : ""; };
  async function pide(id) {
    const x = V.get(id); if (x && Date.now() - x.at < 6e4) return; V.set(id, {v: x?.v || null, at: Date.now()});
    try { const r = await fetch("/api/adornos?ids=" + id, {signal: AbortSignal.timeout(12000)}); if (!r.ok) return; V.set(id, {v: (await r.json())[id] || null, at: Date.now()}); HM = await heroes(); llego(id); } catch (e) {}
  }
  function llego(id) { if ($("sheet").open && +sheetId === id) viste(); if (id === miId()) { if (!toca) borr = null; pinta(); } }
  // ---------- la carta abierta ----------
  function viste() {
    const s = $("sheet"), id = +sheetId, hd = s.querySelector(".hd"); if (!hd) return;
    s.querySelector(".ban")?.remove(); s.querySelector(".vit")?.remove(); s.querySelector("[data-adq]")?.remove(); s.querySelector("[data-aded]")?.remove();
    const v = V.get(id)?.v || NADA; hd.querySelector("svg")?.setAttribute("hidden", ""); hd.querySelector("svg")?.style.setProperty("display", "none"); const t = hd.querySelector("h2"); t.textContent = T("Perfil", "Profile"); t.dataset.es = "1";
    hd.insertAdjacentHTML("afterend", banner(id, v) + vitrina(id, v) + (id === miId() ? `<p><button data-aded="1" class="go2" data-es="1">${T("Editar mi perfil", "Edit my profile")}</button></p>` : v.t && L.nivel() ? `<p><button data-adq="${id}" data-es="1">${T("Quitar este cartel", "Remove this sign")}</button></p>` : "")); pide(id);
  }
  const hoja0 = drawSheet; drawSheet = function () { hoja0(); if ($("sheet").querySelector(".hd")) viste(); };
  // En la lista, al abrir una fila hay un botón para ver el perfil entero.
  const boton = d => { if (!d.open || d.querySelector("[data-adver]")) return; d.querySelector("summary").insertAdjacentHTML("afterend", `<p style="margin:10px 0"><button class="go2" data-adver="1" data-card="${d.dataset.id}" data-es="1">${T("Ver su perfil", "View profile")}</button></p>`); };
  document.addEventListener("toggle", e => { if (e.target.matches?.("#list details[data-id]")) boton(e.target); }, true);
  const lista0 = drawList; drawList = function () { lista0(); document.querySelectorAll("#list details[data-id][open]").forEach(boton); };
  // ---------- editar, en Mi perfil ----------
  const caja = document.createElement("div"); caja.id = "ador"; caja.dataset.es = "1";
  let prueba = {}, borr = null, toca = false, pintado = "", aviso = "";
  const sus = () => !!window.suscrito?.();
  const actual = () => borr ||= {...NADA, ...V.get(miId())?.v}, visto = () => ({...actual(), s: sus() || prueba.f || prueba.m ? 1 : 0, ...prueba});
  const candado = '<svg class="ll" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 10V7a5 5 0 0 1 10 0v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Zm3 0h4V7a2 2 0 0 0-4 0Z"/></svg>', MARC = {real: T("Real", "Royal"), dragon: T("Dragón", "Dragon"), vacio: T("Vacío", "Void"), rayo: T("Tormenta", "Storm")};
  // Los marcos comprados con Gemas valen con o sin suscripción.
  const gemm = () => { const l = window.gemas?.mias("m") || []; return l.length ? `<fieldset><legend>${T("Tus marcos de la tienda de Gemas", "Your Gem shop frames")}</legend><div class="mcs">${l.map(([k, n]) => `<button type="button" data-adm="${k}" aria-pressed="${k === actual().m}">${fondos.marco(k, 1)}<span>${n}</span></button>`).join("")}</div></fieldset>` : ""; };
  // Los marcos que se consiguen gratis, con lo que hay que hacer para cada uno.
  const gratis = () => {
    const O = window.objetos, D = O?.datos?.()?.m; if (!O || !D) return ""; const l = (O.mios(miId()) || []), pct = k => { const p = (D.cofre?.[k] || 0) / 10; return p ? p.toLocaleString(EN ? "en" : "es", {maximumFractionDigits: 1}) : ""; };
    return `<fieldset><legend>${T("Marcos gratis", "Free frames")}</legend><ul class="obj">${["hielo", "fuego", "arcana"].map(k => { const o = l.find(x => x.t === k && !x.v); return `<li>${O.dibO(k)}<b>${O.nomO(k)}</b><span class="dim">${o ? T("Ya lo tienes. Póntelo abajo, en «Marcos y adornos».", "You have it. Wear it below, in \"Frames and items\".") : pct(k) ? T(`Sale en ${pct(k)} de cada 100 cofres.`, `In ${pct(k)} of every 100 chests.`) : T("Sale en los cofres.", "Comes from chests.")}</span></li>`; }).join("")}</ul><p class="comos">${T(`Cómo ganar cofres: uno cada ${+D.victorias || 10} victorias, uno por jugar ${+D.semana || 3} partidas en la semana y otro por cumplir 5 contratos en la semana. También puedes comprarle el marco a otro jugador con ESCUDO, en el Mercado.`, `How to get chests: one every ${+D.victorias || 10} wins, one for playing ${+D.semana || 3} matches in the week and one for completing 5 contracts in the week. You can also buy a frame from another player with ESCUDO, in the Market.`)} <button type="button" data-v="mercado">${T("Ir al Mercado", "Go to the Market")}</button></p></fieldset>`;
  };
  function html() {
    const id = miId(), v = actual(), S = sus(), O = window.objetos, mios = (O?.mios?.(id) || []).filter(o => ["hielo", "fuego", "arcana", "titulo", "courier", "rapier"].includes(o.t) && !o.v);
    const p = rankAll().find(x => x.id === id), top = (p?.heroes || []).map(x => +x[0]), lh = [...HM].sort((a, b) => (top.includes(b[0]) - top.includes(a[0])) || a[1][0].localeCompare(b[1][0]));
    return `<h2>${T("Tu perfil, como lo ven los demás", "Your profile, as others see it")}</h2><div id="adv">${banner(id, visto())}${vitrina(id, v)}</div>${prueba.f || prueba.m ? `<p class="bar"><b>${T("Así se vería el tuyo.", "This is how yours would look.")}</b> <button class="go2" data-v="premios">${T("Ver la suscripción", "See the subscription")}</button><button type="button" data-adx="1">${T("Volver al mío", "Back to mine")}</button></p>` : ""}
<form><label>${T("Tu cartel", "Your sign")}<input name="t" maxlength="80" autocomplete="off" value="${esc(v.t)}" placeholder="${T("Escribe algo para quien te visite", "Write something for your visitors")}"></label>
<fieldset><legend>${T("Fondo", "Background")}</legend><div class="fds">${Object.entries(F).filter(([k, f]) => f[1] !== 2 || window.gemas?.tiene("f-" + k)).map(([k, f]) => `<button type="button" data-adf="${k}" aria-pressed="${k === (prueba.f || v.f)}">${cielo(k)}${window.fondos?.lienzo(k) || ""}${f[1] === 1 && !S ? candado : ""}<span>${f[0]}${f[1] === 1 && !S ? `<br><small>${T("Con suscripción", "Subscription")}</small>` : ""}</span></button>`).join("")}</div>${S ? "" : `<p class="comos">${T("Los que tienen candado se abren con la suscripción. Tócalos para ver cómo quedan en tu perfil.", "The locked ones open with the subscription. Press one to see it on your profile.")}</p>`}</fieldset>${gratis()}
${gemm()}${window.fondos ? `<fieldset><legend>${T("Marco de suscriptor", "Subscriber frame")}</legend><div class="mcs">${Object.keys(MARC).map(k => `<button type="button" data-adm="${k}" aria-pressed="${k === (prueba.m || (S ? v.m || "real" : ""))}">${fondos.marco(k, 1)}<span>${MARC[k]}${S ? "" : `<br><small style="color:var(--gold)">${T("Con suscripción", "Subscription")}</small>`}</span></button>`).join("")}</div>${S ? "" : `<p class="comos">${T("Estos cuatro vienen con la suscripción. Tócalos para probarlos.", "These four come with the subscription. Press one to try it.")} <button type="button" data-v="premios">${T("Ver la suscripción", "See the subscription")}</button></p>`}</fieldset>` : ""}
<label>${T("Tu héroe favorito", "Your favorite hero")}<select name="h"><option value="0">${T("Ninguno", "None")}</option>${lh.map(([k, h]) => `<option value="${k}" ${k === v.h ? "selected" : ""}>${esc(h[0])}</option>`).join("")}</select></label>
${(() => { const l = window.cartas?.mias(id) || []; return l.length ? `<fieldset><legend>${T("Tu vitrina: hasta 3 cartas", "Your showcase: up to 3 cards")}</legend><div class="bar" style="margin:0">${l.slice(0, 60).map(o => `<button type="button" data-advi="${o.n}" aria-pressed="${v.v?.includes(o.n) || false}">${O.nomO(o.t)} ${o.ed}</button>`).join("")}</div></fieldset>` : ""; })()}
<div class="bar" style="margin:0"><button class="go2">${T("Guardar mi perfil", "Save my profile")}</button></div><p role="status" style="margin:0">${aviso}</p></form>
<h2>${T("Marcos y adornos", "Frames and items")}</h2>${mios.length ? `<ul class="obj">${mios.map(o => `<li>${O.dibO(o.t)}<b>${O.nomO(o.t)}</b>${O.camino(o) ? `<span class="dim">${T("En camino", "On its way")}</span>` : `${o.t === "titulo" ? `<select data-adop="${o.n}" aria-label="${T("Qué título", "Which title")}">${window.monedas.TD.titulo[5].map((x, i) => `<option value="${i}">${x}</option>`).join("")}</select>` : ""}<button data-adusa="${o.n}">${o.p ? T("Quitar", "Take off") : T("Ponerme", "Wear")}</button>`}</li>`).join("")}</ul><p class="dim">${T("Los marcos se ponen y se quitan cuando quieras. El título, el Courier y la Rapier se gastan y duran 30 días. Tarda unos 15 minutos en verse.", "Frames go on and off whenever you want. The title, Courier and Rapier are used up and last 30 days. It shows in about 15 minutes.")}</p>` : `<p>${T("Todavía no tienes. Los marcos salen en los cofres y en el Mercado; los títulos, el Courier y la Rapier están en la Tienda.", "None yet. Frames come from chests and the Market; titles, Courier and Rapier are in the Shop.")}</p>`}<div class="bar"><button data-v="tienda">${T("Ir a la Tienda", "Go to the Shop")}</button><button data-v="mercado">${T("Ir al Mercado", "Go to the Market")}</button></div>`;
  }
  function pinta() {
    if (view !== "perfil" || !miId() || !data) return caja.remove();
    if (caja.parentNode !== $("view")) { $("view").prepend(caja); pintado = ""; }
    pide(miId()); if (caja.contains(document.activeElement) && document.activeElement.matches("input,select") && pintado) return;
    gn = 0; const h = html(); if (h === pintado) return; const f = document.activeElement?.dataset?.adf; caja.innerHTML = pintado = h; if (f) caja.querySelector(`[data-adf="${f}"]`)?.focus();
  }
  const ver = () => { const a = $("adv"); if (a) a.innerHTML = banner(miId(), visto()) + vitrina(miId(), actual()); };
  const draw0 = draw; draw = function () { draw0(); pinta(); };
  setInterval(() => { if (!document.hidden && view === "perfil") pinta(); }, 5e3);
  caja.addEventListener("input", e => { if (!["t", "h"].includes(e.target.name)) return; actual()[e.target.name] = e.target.name === "h" ? +e.target.value : e.target.value; toca = true; aviso = ""; ver(); });
  caja.addEventListener("submit", e => {
    e.preventDefault(); document.activeElement?.blur(); const v = actual(); v.t = v.t.trim().slice(0, 80); aviso = T("Guardando…", "Saving…"); pinta();
    if (!sala) { aviso = T("No hay conexión. Inténtalo otra vez.", "No connection. Try again."); return pinta(); } L.manda({k: "ad", ...v});
  });
  caja.addEventListener("click", e => {
    const d = e.target.closest("button")?.dataset; if (!d) return;
    if (d.adx) { prueba = {}; pinta(); }
    if (d.adf && F[d.adf][1] === 1 && !sus()) { prueba.f = d.adf; pinta(); caja.scrollIntoView({block: "start"}); return; }
    if (d.adm && !MARC[d.adm]) { actual().m = actual().m === d.adm ? "" : d.adm; toca = true; aviso = T("Pulsa Guardar para que lo vean los demás.", "Press Save so others can see it."); pinta(); return; }
    if (d.adm) { if (!sus()) { prueba.m = d.adm; pinta(); caja.scrollIntoView({block: "start"}); return; } actual().m = d.adm; toca = true; aviso = T("Pulsa Guardar para que lo vean los demás.", "Press Save so others can see it."); pinta(); }
    if (d.adf) { delete prueba.f; actual().f = d.adf; toca = true; aviso = T("Pulsa Guardar para que lo vean los demás.", "Press Save so others can see it."); pinta(); }
    if (d.advi) { const v = actual(), n = +d.advi; v.v = v.v?.includes(n) ? v.v.filter(x => x !== n) : [...(v.v || []), n].slice(-3); toca = true; aviso = T("Pulsa Guardar para que lo vean los demás.", "Press Save so others can see it."); pinta(); }
    if (d.adusa) { window.objetos.usa(+d.adusa, caja.querySelector(`[data-adop="${d.adusa}"]`)?.value || 0); document.querySelector("#pfmsg")?.scrollIntoView({block: "center"}); }
  });
  document.addEventListener("click", e => {
    const d = e.target.closest?.("#sheet button")?.dataset; if (!d) return;
    if (d.aded) { $("sheet").close(); view = "perfil"; draw(); scrollTo(0, 0); }
    if (d.adq) dialogo.si(T("¿Quitar el cartel de este jugador?", "Remove this player's sign?")).then(v => { if (v) L.manda({k: "adq", id: +d.adq}); });
  });
  L.LLEGA.adr = d => { V.set(d.id, {v: d.v, at: Date.now()}); if (d.id === miId()) { borr = null; toca = false; aviso = T("Guardado. Así te ven los demás.", "Saved. This is how others see you."); } llego(d.id); };
  // En el mazo y la lista, los suscriptores llevan su marco. Se pregunta por todos juntos.
  const S2 = new Map(); let pidiendo = 0;
  function enmarca() { if (!window.fondos) return; document.querySelectorAll("#list .c, #list details[data-id]").forEach(e => { const k = S2.get(+(e.dataset.id || e.querySelector("[data-card]")?.dataset.card))?.m, d = e.matches("details") ? e.querySelector("summary") : e; if (!k || d.querySelector(":scope>.mpr")) return; e.classList.add("conm"); d.insertAdjacentHTML("beforeend", fondos.marco(k, d === e ? 1 : 2)); }); }
  async function quienes() {
    if (pidiendo) return; const l = [...document.querySelectorAll("#list .c [data-card], #list details[data-id]")].map(e => +(e.dataset.id || e.dataset.card)).filter(i => i > 0 && !(Date.now() - S2.get(i)?.at < 3e5)); if (!l.length) return; pidiendo = 1;
    try { for (let i = 0; i < Math.min(l.length, 100); i += 20) { const q = l.slice(i, i + 20), r = await fetch("/api/adornos?ids=" + q, {signal: AbortSignal.timeout(12000)}).then(x => x.ok ? x.json() : {}); for (const id of q) S2.set(id, {m: r[id]?.s ? r[id].m || "real" : r[id]?.m || "", at: Date.now()}); } enmarca(); } catch (e) {} pidiendo = 0;
  }
  const lista1 = drawList; drawList = function () { lista1(); enmarca(); quienes(); };
  heroes().then(m => { HM = m; pinta(); });
  if (data) draw();
})();
