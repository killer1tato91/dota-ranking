// La tienda de Gemas: piezas de adorno que se ven en vivo, puestas en ti, antes de conseguirlas. También los nombres con efecto y las entradas al canal.
// Las reglas y los precios los pone servidor/gemas.js; el arte está en gemas-arte.js.
(() => {
  "use strict";
  const L = window.lobby, P = window.perfilado, B = window.fondos; if (!L?.LLEGA || !P?.F || !B?.entrada) return;
  const EN = !!window.idioma?.en, T = (es, en) => EN ? en : es, num = n => (+n).toLocaleString(EN ? "en" : "es"), GEM = '<svg class="gm" viewBox="0 0 32 32" aria-hidden="true"><path fill="#0b7f78" d="M9 4H23L31 13L16 30L1 13Z"/><path fill="#2ff0d0" d="M9 4H23L20 13H12Z"/><path fill="#8ffff0" d="M9 4L12 13H1ZM12 13H20L16 30Z"/><path fill="#17b8a6" d="M23 4L31 13H20ZM20 13H31L16 30Z"/><path fill="#fff" opacity=".8" d="M10 5.500H17L15 9H9.500Z"/></svg>';
  // nombre, frase
  const N = {
    "f-dragon": [T("Luna del dragón", "Dragon moon"), T("Un dragón da vueltas frente a la luna de sangre y escupe fuego.", "A dragon circles the blood moon and breathes fire.")],
    "f-neon": [T("Ciudad de neón", "Neon city"), T("Lluvia, letreros encendidos y la ciudad reflejada en el agua.", "Rain, lit signs and the city mirrored in the water.")],
    "f-cristal": [T("Caverna de cristal", "Crystal cavern"), T("Cristales que laten sobre un lago quieto.", "Crystals pulse above a still lake.")],
    "f-hondo": [T("Mar hondo", "Deep sea"), T("Rayos de luz, medusas y un leviatán que pasa despacio.", "Shafts of light, jellyfish and a leviathan gliding by.")],
    "m-liche": [T("Rey liche", "Lich king"), T("Huesos helados y una calavera con corona que te vigila.", "Frozen bones and a crowned skull that watches you.")],
    "m-fenix": [T("Fénix", "Phoenix"), T("Plumas de fuego en cada esquina y brasas que suben.", "Feathers of fire in every corner and rising embers.")],
    "m-cromo": [T("Cromo", "Chrome"), T("Metal pulido con corriente que corre por los bordes.", "Polished metal with current running along the edges.")],
    "m-titan": [T("Titán", "Titan"), T("Roca partida con magma vivo adentro.", "Cracked rock with living magma inside.")],
    "n-lava": [T("Nombre de lava", "Lava name"), T("Tu nombre arde en el ranking, en el chat y en tu perfil.", "Your name burns in the ranking, the chat and your profile.")],
    "n-holo": [T("Nombre holográfico", "Holographic name"), T("Cambia de color sin parar, como una carta rara.", "Keeps shifting color, like a rare card.")],
    "n-oro": [T("Nombre de oro", "Gold name"), T("Oro macizo con un destello que lo cruza.", "Solid gold with a gleam sweeping across.")],
    "e-rayo": [T("Entrada con rayo", "Lightning entrance"), T("Cae un rayo en el canal y aparece tu nombre.", "Lightning strikes the channel and your name appears.")],
    "e-portal": [T("Entrada por portal", "Portal entrance"), T("Se abre un portal en el canal y sales de él.", "A portal opens in the channel and you step out.")],
    "w-fenix": [T("Alas de fénix", "Phoenix wings"), T("Fuego vivo que bate en tu espalda en la Mazmorra.", "Living fire beating on your back in the Dungeon.")],
    "w-vacio": [T("Alas del vacío", "Void wings"), T("Cristal oscuro con estrellas adentro, para la Mazmorra.", "Dark crystal with stars inside, for the Dungeon.")],
    "p-magma": [T("Piel de magma", "Magma skin"), T("Tu héroe es roca y fuego de pies a cabeza.", "Your hero is rock and fire from head to toe.")],
    "p-galaxia": [T("Piel de galaxia", "Galaxy skin"), T("Nebulosas y estrellas que se mueven por tu héroe.", "Nebulae and stars drifting across your hero.")]
  }, GR = [["w", T("Alas para la Mazmorra", "Dungeon wings")], ["p", T("Pieles para la Mazmorra", "Dungeon skins")], ["m", T("Marcos de perfil", "Profile frames")], ["f", T("Fondos de perfil", "Profile backgrounds")], ["n", T("Nombres con efecto", "Name effects")], ["e", T("Entradas al canal", "Channel entrances")]];
  const EXTRA = {f: "noche", m: "", x: ""}, FO = {"m-liche": "cristal", "m-fenix": "dragon", "m-cromo": "neon", "m-titan": "hondo", "n-lava": "dragon", "n-holo": "neon", "n-oro": "hondo"};
  for (const [k, c] of Object.entries({dragon: "#2a0609,#c02c18 90%", neon: "#0b0720,#8a1f7c 90%", cristal: "#070a20,#1c6f96 90%", hondo: "#04263a,#0b7f92 90%"})) P.F[k] = [N["f-" + k][0], 2, c, ""];
  Object.assign(L.AVISO, {"gem-faltan": T("Te faltan Gemas para esa pieza.", "You need more Gems for that piece."), "gem-quien": T("Esa persona todavía no ha entrado con Steam.", "That person hasn't signed in with Steam yet.")});
  document.head.insertAdjacentHTML("beforeend", `<style>
.gm{width:1.15em;height:1.15em;vertical-align:-.2em;flex:none;filter:drop-shadow(0 0 5px #2ff0d088)}
#gema{--v:#2ff0d0;max-width:1000px}#gema .cab{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 20px;margin:0 0 16px}#gema .cab h2{margin:0;font-size:clamp(38px,6vw,58px)}#gema .sal{display:flex;align-items:center;gap:10px;font:900 34px/1 "Grenze Gotisch",Grenze,serif;color:#c9fff6}
#gema .esc1{position:relative;isolation:isolate;display:grid;grid-template-columns:minmax(0,1fr) 300px;background:#0f0818;border-radius:6px 26px 6px 26px;overflow:hidden;box-shadow:0 20px 60px #000a}#gema .ver1{position:relative;min-height:380px;display:grid;align-items:center;padding:22px;background:radial-gradient(circle at 50% 60%,color-mix(in srgb,var(--k) 38%,#160c22),#0a0511 74%);overflow:hidden}#gema .ver1 .ban{margin:0;width:100%;min-height:300px}#gema .ver1 .ban.pre{min-height:320px}
#gema .ver1 video,#gema .ver1 .vid{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}#gema .ver1.v3{background:#0a0511}#gema .ver1.v3::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 90px 30px #0a0511;pointer-events:none}
#gema .fic{padding:26px 24px;display:flex;flex-direction:column;gap:10px;background:linear-gradient(180deg,color-mix(in srgb,var(--k) 22%,#1b1027),#130b1d)}#gema .fic h3{margin:0;font:900 clamp(32px,4vw,44px)/.98 "Grenze Gotisch",Grenze,serif;text-wrap:balance}#gema .fic p{margin:0}#gema .pre1{display:flex;align-items:center;gap:8px;font:900 32px/1 "Grenze Gotisch",Grenze,serif;color:#c9fff6;margin-top:auto!important}#gema .fic button,#gema .fic a.b2{width:100%;text-align:center}
#gema .com{background:linear-gradient(180deg,#5ffbe2,#12b7a3);border-color:#8ffff0;color:#05231f;font-size:20px;min-height:52px}#gema .com:not(:disabled):hover{box-shadow:0 0 26px #2ff0d099}#gema .com:disabled{background:#24303a;border-color:#3c5560;color:#cfe6e2;opacity:1}#gema a.b2{color:var(--text);border:1px solid var(--line);border-radius:10px;padding:10px 14px;font-weight:700;text-decoration:none;background:#0004}
#gema h4{font:900 28px/1 "Grenze Gotisch",Grenze,serif;margin:30px 0 12px}#gema .est{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(212px,46%),1fr));gap:12px}
#gema .pz{position:relative;isolation:isolate;overflow:hidden;padding:0;border:0;border-radius:14px;min-height:150px;background:#150c20;display:flex;align-items:flex-end;text-align:left;transition:transform .18s}#gema .pz:hover{transform:translateY(-4px)}#gema .pz[aria-pressed=true]{outline:3px solid var(--v);outline-offset:3px;background:#150c20;color:var(--text)}
#gema .pz img,#gema .pz>canvas[data-fdo]{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 24%;z-index:-1}#gema .pz::after{content:"";position:absolute;inset:40% 0 0;z-index:-1;background:linear-gradient(0deg,#0a0511f2,transparent)}#gema .pz .mpr+.pie3{padding:0 20px 18px}#gema .pie3{width:100%;padding:0 14px 11px;line-height:1.15}#gema .pie3 b{display:block;font-size:19px}#gema .pie3 span{color:#c9fff6;font-weight:700;font-size:16px}#gema .pie3 .mi{color:var(--gold)}
#gema .mu{position:absolute;inset:0 0 44px;display:grid;place-items:center;font:900 clamp(26px,5vw,36px)/1.1 "Grenze Gotisch",Grenze,serif;padding:0 10px;overflow:hidden;text-align:center}#gema .mu.en{z-index:-1}.ico2{width:74px;height:74px}
#gema .cgan{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px 26px;background:linear-gradient(100deg,#123c42,#1b1027 70%);border-radius:4px 18px 18px 4px;border-left:6px solid var(--v);padding:18px 20px;margin:28px 0 0}#gema .cgan>*{margin:0}#gema .cgan h4{grid-column:1/-1}#gema .cgan .fil2{display:grid;gap:5px}#gema .cgan .fil2 div{display:flex;justify-content:space-between;gap:12px}#gema .cgan i{display:block;height:7px;border-radius:9px;background:#0006;overflow:hidden}#gema .cgan i::before{content:"";display:block;height:100%;width:var(--w);background:linear-gradient(90deg,#12b7a3,#8ffff0)}#gema .cgan .dim{grid-column:1/-1}
#gema .due{border:1px dashed var(--gold);border-radius:12px;padding:14px 16px;margin:0 0 18px}#gema .due form{display:flex;flex-wrap:wrap;gap:8px;background:none;padding:0;margin:10px 0 0;align-items:end}#gema .due label{margin:0;flex:1 1 150px}#gema .due p{margin:0 0 8px}
#gema .nueva .ver1::before{content:"";position:absolute;inset:0;z-index:9;pointer-events:none;background:radial-gradient(circle,#fff,#8ffff0 18%,transparent 62%);animation:gnue 1.1s ease-out both}@keyframes gnue{0%{opacity:1;transform:scale(.2)}100%{opacity:0;transform:scale(2.6)}}html.quieto #gema *{animation:none!important}
@media(max-width:760px){#gema .esc1{grid-template-columns:1fr}#gema .ver1{min-height:300px;padding:12px}#gema .ver1.v3{min-height:330px}#gema .fic{padding:18px}#gema .pz{min-height:132px}}
.qnom .gn,#log .gn{padding:0 1px}
</style>`);
  let D = null, sel = "w-fenix", pend = "", nueva = "", dado = "", reg = null;
  const COLR = {"f-dragon": "#c02c18", "f-neon": "#b0269a", "f-cristal": "#1c8fc0", "f-hondo": "#0b8f9e", "m-liche": "#2aa89a", "m-fenix": "#e0641a", "m-cromo": "#6a56d8", "m-titan": "#b8551a", "n-lava": "#d8481a", "n-holo": "#7a5cff", "n-oro": "#c98a1e", "e-rayo": "#3f7bff", "e-portal": "#8a35e0", "w-fenix": "#d8641a", "w-vacio": "#7a2ce0", "p-magma": "#c8481a", "p-galaxia": "#5a4be0"};
  const nombre = () => window.yo?.nombre || (typeof yo !== "undefined" && yo?.name) || rankAll().find(x => x.id === P.id())?.name || all().find(x => x[0] === P.id())?.[1] || T("Tu nombre", "Your name");
  const tiene = o => !!D?.l?.includes(o), puesta = o => !!D?.pone?.includes(o), ve = () => !!D?.on;
  const pide = () => L.manda({k: "gem"});
  // Lo que se ve grande: la pieza puesta en tu perfil, o tu héroe dando la vuelta.
  function escena(o) {
    const t = o[0], x = o.slice(2); if (t === "w" || t === "p") return `<div class="ver1 v3"><video src="arte/gemas/${o}.webm" poster="arte/gemas/${o}.jpg" autoplay muted loop playsinline aria-label="${N[o][0]}"></video></div>`;
    if (t === "e") return `<div class="ver1" data-ent="${x}"></div>`;
    const v = P.actual(), q = {...v, ...(t === "f" ? {f: x} : t === "m" ? {m: x, f: B.S[v.f] ? v.f : FO[o]} : {x, f: B.S[v.f] ? v.f : FO[o]})}; return `<div class="ver1">${P.banner(q)}</div>`;
  }
  function mini(o) {
    const t = o[0], x = o.slice(2); if (t === "w" || t === "p") return `<img src="arte/gemas/${o}.jpg" alt="" loading="lazy">`; if (t === "f") return B.lienzo(x); if (t === "m") return B.lienzo(FO[o]) + B.marco(x, 1);
    if (t === "n") return `<span class="mu"><span class="gn gn-${x}">${esc(nombre())}</span></span>`;
    return `<span class="mu en">${x === "rayo" ? '<svg class="ico2" viewBox="0 0 48 48"><path fill="#3f7bff" opacity=".5" d="M28 1L8 27H21L15 47L41 18H27Z"/><path fill="#cfe6ff" d="M27 4L12 25H24L19 41L37 20H25Z"/></svg>' : '<svg class="ico2" viewBox="0 0 48 48" fill="none" stroke-width="3" stroke-linecap="round"><ellipse cx="24" cy="24" rx="21" ry="21" stroke="#7a2cff"/><path stroke="#ff8af0" d="M24 8C36 8 40 20 34 28C29 35 16 33 16 24C16 18 24 15 28 20C30 23 27 27 24 25"/></svg>'}</span>`;
  }
  const seguro = o => { sel = o; nueva = ""; };
  function ficha() {
    const o = sel, p = D.cat[o], ti = tiene(o), falta = p - D.saldo, moz = o[0] === "w" || o[0] === "p";
    return `<div class="fic"><h3>${N[o][0]}</h3><p>${N[o][1]}</p>${ti ? `<p class="pre1" style="color:var(--gold)">${T("Es tuya para siempre", "Yours forever")}</p><button class="com" data-gpo="${o}">${puesta(o) ? T("Quitármela", "Take it off") : T("Ponérmela", "Wear it")}</button>` : `<p class="pre1">${GEM}${num(p)}</p><button class="com" data-gco="${o}" ${falta > 0 ? "disabled" : ""}>${falta > 0 ? T(`Te faltan ${num(falta)} Gemas`, `You need ${num(falta)} more Gems`) : T("Conseguirla", "Get it")}</button>`}${moz ? `<a class="b2" href="/mazmorra/#probar=${o}">${T("Probármela en la Mazmorra", "Try it in the Dungeon")}</a>` : o[0] === "e" ? `<button data-gen="1">${T("Verla otra vez", "Play again")}</button>` : ""}</div>`;
  }
  function html() {
    if (!P.id()) return `<div id="gema" data-es="1"><h2>${T("Tienda de Gemas", "Gem shop")}</h2><p>${T("Entra con Steam para ver la tienda.", "Sign in with Steam to see the shop.")}</p><p><button class="go2" data-steam="1">${T("Entrar con Steam", "Sign in with Steam")}</button></p></div>`;
    if (!D) return `<div id="gema" data-es="1"><h2>${T("Tienda de Gemas", "Gem shop")}</h2><p>${T("Abriendo la tienda…", "Opening the shop…")}</p></div>`;
    if (!D.on) return `<div id="gema" data-es="1"><h2>${T("Tienda de Gemas", "Gem shop")}</h2><p>${T("La tienda abre muy pronto.", "The shop opens very soon.")}</p></div>`;
    return `<div id="gema" data-es="1"><div class="cab"><h2>${T("Tienda de Gemas", "Gem shop")}</h2><div class="sal" aria-label="${T("Tus Gemas", "Your Gems")}">${GEM}<span>${num(D.saldo)}</span></div></div>
${D.jefe ? `<div class="due"><p><b>${D.on === 1 ? T("La tienda está abierta para todos.", "The shop is open to everyone.") : T("Por ahora solo la ves tú y los administradores.", "Only you and the admins can see it for now.")}</b> ${T("Las recargas con tarjeta todavía no están conectadas.", "Card top-ups are not connected yet.")}</p><button data-gab="${D.on === 1 ? 0 : 1}">${D.on === 1 ? T("Cerrar la tienda", "Close the shop") : T("Abrirla para todos", "Open it to everyone")}</button><form id="gdar"><label>${T("Regalar Gemas a (Friend ID)", "Give Gems to (Friend ID)")}<input name="id" inputmode="numeric" required value="${P.id()}"></label><label>${T("Cuántas", "How many")}<input name="n" type="number" min="1" max="5000" required value="500"></label><button>${T("Regalar", "Give")}</button></form><p role="status" style="margin:8px 0 0">${esc(dado)}</p></div>` : ""}
<div class="esc1 ${nueva === sel ? "nueva" : ""}" style="--k:${COLR[sel]}">${escena(sel)}${ficha()}</div>
${GR.filter(([t]) => !["w", "p"].includes(t) || VIEWS.mazm).map(([t, n]) => `<h4>${n}</h4><div class="est">${Object.keys(N).filter(o => o[0] === t && D.cat[o]).map(o => `<button class="pz" data-gse="${o}" aria-pressed="${o === sel}">${mini(o)}<span class="pie3"><b>${N[o][0]}</b><span class="${tiene(o) ? "mi" : ""}">${tiene(o) ? puesta(o) ? T("Puesta", "Wearing") : T("Tuya", "Yours") : GEM + " " + num(D.cat[o])}</span></span></button>`).join("")}</div>`).join("")}
<section class="cgan"><h4>${T("Cómo consigues Gemas", "How you get Gems")}</h4>${D.sem.map(x => `<div class="fil2"><div><b>${x.t[EN ? 1 : 0]}</b><span>${GEM} ${x.n}</span></div><i style="--w:${Math.round(Math.min(1, x.va / x.x) * 100)}%"></i><span>${x.va >= x.x ? T("Cumplida", "Done") : T(`${num(x.va)} de ${num(x.x)} esta semana`, `${num(x.va)} of ${num(x.x)} this week`)}</span></div>`).join("")}<div class="fil2"><div><b>${T("Con la suscripción", "With the subscription")}</b><span>${GEM} ${D.mes}</span></div><span>${D.sus ? T("Las recibes cada mes que sigas suscrito.", "You get them every month you stay subscribed.") : T("Cada mes, mientras esté activa.", "Every month while it is active.")}</span>${D.sus ? "" : `<button data-v="premios">${T("Ver la suscripción", "See the subscription")}</button>`}</div><p class="dim">${T("Las Gemas solo sirven para estas piezas. No se envían, no se cambian por dinero ni por ESCUDO y no dan ventaja en ninguna pelea.", "Gems only buy these pieces. They can't be sent or exchanged for money or ESCUDO, and they give no advantage in any fight.")}</p></section></div>`;
  }
  let puesto = "", rep = 0;
  function juega() { const c = document.querySelector("#gema [data-ent]"); clearInterval(rep); if (!c) return; const va = () => { const d = document.querySelector("#gema [data-ent]"); if (!d) return clearInterval(rep); if (!document.hidden && !d.querySelector(".gent")) B.entrada(d, d.dataset.ent, nombre(), P.actual().x || "", T("entró al canal", "joined the channel")); }; va(); rep = setInterval(va, 4600); }
  // Solo se cambia lo que cambió: así los fondos y videos no parpadean al tocar otra pieza.
  function pinta() { if (view !== "gemas") { puesto = ""; clearInterval(rep); return; } const g = $("view"), h = html(); if (h === puesto && g.querySelector("#gema")) return; const v = g.querySelector("#gema"), y = scrollY; if (v?.contains(document.activeElement) && document.activeElement.matches("input")) return;
    if (v && puesto && v.querySelector(".est")) { const n = document.createElement("div"); n.innerHTML = h; for (const s of [".sal", ".due", ".esc1", ".cgan"]) { const a = v.querySelector(s), b = n.querySelector(s); if (a && b && (s === ".sal" || a.dataset.h !== b.innerHTML)) { b.dataset.h = b.innerHTML; a.replaceWith(b); } } const nb = [...n.querySelectorAll(".pz")]; v.querySelectorAll(".pz").forEach((b, i) => { b.setAttribute("aria-pressed", nb[i]?.getAttribute("aria-pressed")); const x = nb[i]?.querySelector(".pie3"); if (x) b.querySelector(".pie3").innerHTML = x.innerHTML; }); }
    else g.innerHTML = h; puesto = h; juega(); scrollTo(0, y); }
  // La sección solo aparece cuando puedes verla.
  const orden = () => { const o = Object.entries(VIEWS); if (ve() === !!VIEWS.gemas) return; o.forEach(([k]) => delete VIEWS[k]); let si = 0; for (const [k, t] of o) { if (k === "gemas") continue; VIEWS[k] = t; if (k === "premios" && ve()) { VIEWS.gemas = T("Gemas", "Gems"); si = 1; } } if (ve() && !si) VIEWS.gemas = T("Gemas", "Gems"); if (!ve() && view === "gemas") view = "rank"; if (data) draw(); };
  const draw0 = draw; draw = function () { draw0(); if (view === "gemas") { $("vrank")?.setAttribute("hidden", ""); puesto = ""; $("view").innerHTML = ""; } pinta(); viste(); };
  document.addEventListener("click", async e => {
    const b = e.target.closest?.("#gema button"), d = b?.dataset; if (!d) return;
    if (d.gse) { seguro(d.gse); pinta(); const s = document.querySelector("#gema .esc1"); if (s.getBoundingClientRect().top < 0 || s.getBoundingClientRect().bottom > innerHeight) s.scrollIntoView({behavior: "smooth", block: "start"}); }
    if (d.gco && await dialogo.si(T(`¿Conseguir ${N[d.gco][0]} por ${num(D.cat[d.gco])} Gemas? Es para siempre.`, `Get ${N[d.gco][0]} for ${num(D.cat[d.gco])} Gems? It is yours forever.`))) L.manda({k: "gemc", o: d.gco});
    if (d.gpo) L.manda({k: "gemp", o: d.gpo});
    if (d.gen) juega();
    if (d.gab !== undefined && await dialogo.si(+d.gab ? T("¿Abrir la tienda de Gemas para todos?", "Open the Gem shop to everyone?") : T("¿Cerrar la tienda? Nadie pierde lo que ya tiene.", "Close the shop? Nobody loses what they own."))) L.manda({k: "gemo", on: +d.gab});
  });
  document.addEventListener("submit", e => { if (e.target.getAttribute("id") !== "gdar") return; e.preventDefault(); const f = e.target.elements; dado = ""; document.activeElement?.blur(); L.manda({k: "gemd", id: +f.id.value, n: +f.n.value}); });
  let D0 = 0;   // al conectar todos piden lo suyo a la vez: se espera un poco y se insiste
  L.LLEGA.gem = d => { D0 = 1; D = d.on ? d : {on: 0, l: []}; if (d.nueva) { nueva = sel = d.nueva; } orden(); pinta(); if (pend && ve()) { const o = pend; pend = ""; if (N[o]) sel = o; view = "gemas"; draw(); scrollTo(0, 0); } };
  L.LLEGA.gemon = pide; L.LLEGA.gemdi = d => { dado = T(`Listo: ${num(d.n)} Gemas para ${d.nom}.`, `Done: ${num(d.n)} Gems for ${d.nom}.`); pinta(); };
  L.LLEGA.ent = d => { const s = $("sala")?.querySelector(".wa"); est.set(d.id, {x: d.x, at: Date.now()}); if (s && !$("sala").classList.contains("min")) B.entrada(s, d.y, censor(d.n), d.x, T("entró al canal", "joined the channel")); viste(); };
  { const insiste = () => { D0 = 0; for (const t of [1500, 5000, 12000]) setTimeout(() => { if (!D0 && P.id() && sala) pide(); }, t); }, h0 = L.LLEGA.hola; L.LLEGA.hola = function (d) { h0(d); insiste(); }; insiste(); const a0 = L.LLEGA.adr; L.LLEGA.adr = d => { a0?.(d); est.set(d.id, {x: d.v?.x || "", at: Date.now()}); viste(); if (view === "gemas") { puesto = ""; pinta(); } }; }
  // ---------- nombres con efecto en el ranking, el chat y los canales ----------
  const est = new Map(); let pid = 0, tv = 0; const DON = "#list details[data-id] .name,#list .c .nm,#log b[data-uid],.qnom[data-uid]", quien = e => +(e.dataset.uid || e.closest("[data-id]")?.dataset.id || e.closest(".c")?.querySelector("[data-card]")?.dataset.card) || 0;
  function viste() { clearTimeout(tv); tv = setTimeout(async () => {
    const l = [...document.querySelectorAll(DON)], f = new Set(); for (const e of l) { const id = quien(e), s = est.get(id); if (id && (!s || Date.now() - s.at > 3e5)) f.add(id); const t = e.querySelector(":scope>.gn"), x = s?.x || ""; if (t && !t.classList.contains("gn-" + x)) t.replaceWith(...t.childNodes); if (x && !e.querySelector(":scope>.gn")) { const w = document.createElement("span"); w.className = "gn gn-" + x; w.append(...e.childNodes); e.append(w); } }
    if (!f.size || pid) return; pid = 1; const q = [...f].slice(0, 20); try { const r = await fetch("/api/adornos?ids=" + q, {signal: AbortSignal.timeout(12000)}).then(z => z.ok ? z.json() : {}); for (const id of q) est.set(id, {x: r[id]?.x || "", at: Date.now()}); } catch (e) { for (const id of q) est.set(id, {x: "", at: Date.now() - 24e4}); } pid = 0; viste();
  }, 60); }
  new MutationObserver(m => { if (m.some(x => x.addedNodes.length && !x.target.closest?.(".gn"))) viste(); }).observe($("sala") || document.body, {childList: true, subtree: true});
  const l0 = drawList; drawList = function () { l0(); viste(); };
  window.gemas = {GEM, N, tiene, saldo: () => D?.saldo || 0, mias: t => Object.keys(N).filter(o => o[0] === t && tiene(o)).map(o => [o.slice(2), N[o][0]]), pide, ve};
  { const m = /^#gemas(?:=([\w-]{3,20}))?$/.exec(location.hash); if (m) { pend = m[1] || sel; history.replaceState(null, "", location.pathname); } }
  if (data) viste();
})();
