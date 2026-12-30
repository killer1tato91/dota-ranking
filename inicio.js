// La entrada: un menú corto con lo principal y «Más» para lo demás, y la bienvenida para quien llega por un enlace.
(() => {
  "use strict";
  const EN = !!window.idioma?.en, T = (es, en) => EN ? en : es, PRIN = ["rank", "jugadas", "retos", "estad", "eventos", "clanes", "mazm", "luces", "busca", "premios"], lee = k => { try { return localStorage[k]; } catch (e) {} };
  document.head.insertAdjacentHTML("beforeend", `<style>
#tabs #bmas[aria-pressed=true]{background:var(--gold);color:var(--ink)}
#masl{position:fixed;inset:auto;margin:0;border:1px solid var(--line);border-radius:12px;background:#22162c;color:var(--text);padding:8px;width:min(360px,calc(100vw - 24px));grid-template-columns:1fr 1fr;gap:2px;box-shadow:0 12px 40px #000b}#masl:popover-open{display:grid}
#tabs #masl button{text-align:left;font-size:17px;padding:9px 12px;border-radius:8px;border-color:transparent}#tabs button:hover:not([aria-pressed=true]),#tabs button:focus-visible:not([aria-pressed=true]){background:#f2b63c2e;color:#ffd873;box-shadow:inset 0 0 0 1px #f2b63c88}
#tabs #masl:has(button:hover) button:not(:hover){opacity:.55}#tabs #masl button:hover,#tabs #masl button:focus-visible{background:linear-gradient(90deg,#f2b63c66,#f2b63c1f);color:#fff;border-color:#f2b63c;box-shadow:0 0 18px #f2b63c55;outline:0}#tabs #masl button[aria-pressed=true]{background:var(--gold);color:var(--ink)}
#bien{max-width:1000px;background:linear-gradient(100deg,#4a2458,#22162c 75%);border-radius:4px 16px 16px 4px;border-left:6px solid var(--gold);padding:20px 22px;margin:0 0 20px}#bien h2{margin:0 0 6px;font-size:clamp(28px,4.4vw,42px);text-wrap:balance}#bien p{max-width:62ch}#bien .bot{display:flex;flex-wrap:wrap;gap:10px;margin:0}
main:has(#bien:not([hidden])) #nuevo{display:none}#bien .eje6 video{display:block;width:100%;max-width:640px;aspect-ratio:16/9;background:#000;border-radius:10px;margin:10px 0 14px}#bien .bot{margin:0 0 18px}#bien .bot .go2{font-size:20px;padding:11px 20px}
#ent6{position:fixed;left:12px;right:12px;bottom:66px;z-index:19;max-width:620px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;background:linear-gradient(100deg,#6a4313,#2a1430 75%);border:1px solid var(--gold);border-radius:14px;padding:10px 48px 10px 16px;box-shadow:0 10px 34px #000c}#ent6[hidden]{display:none}#ent6 span{flex:1 1 200px;font-size:18px;line-height:1.25}#ent6 .x7{position:absolute;right:4px;top:4px;min-width:42px;min-height:42px;font-size:22px;padding:0;border-color:transparent;background:none}
</style>`);
  // Los botones siguen dentro de #tabs, así que todo lo que los busca los encuentra igual.
  function menu() {
    const t = $("tabs"); if (!t || $("masl") || !HTMLElement.prototype.togglePopover) return;
    const b = document.createElement("button"), l = document.createElement("div"), otros = [...t.children].filter(x => !PRIN.includes(x.dataset.v)); b.id = "bmas"; b.dataset.es = "1"; l.id = "masl"; l.popover = "auto";
    const a = otros.find(x => x.dataset.v === view); b.textContent = a ? a.textContent : T("Más", "More"); b.setAttribute("aria-pressed", String(!!a)); b.setAttribute("popovertarget", "masl"); b.setAttribute("aria-haspopup", "true");
    for (const k of PRIN) { const x = t.querySelector(`[data-v="${k}"]`); if (x) t.append(x); } l.append(...otros); t.append(b, l);
    l.addEventListener("beforetoggle", e => { if (e.newState !== "open") return; const r = b.getBoundingClientRect(), w = Math.min(360, innerWidth - 24); l.style.top = r.bottom + 6 + "px"; l.style.left = Math.max(12, Math.min(r.left, innerWidth - w - 12)) + "px"; });
    l.addEventListener("click", e => { if (e.target.closest("button")) l.hidePopover?.(); });
  }
  // Qué ofrece la página, en cuatro cosas. Sale a quien todavía no entra.
  window.queHay = () => `<ul class="que6">${[[T("Compite con tus amigos", "Compete with your friends"), T("Un ranking que se actualiza solo con tus partidas.", "A ranking that updates itself from your matches.")], [T("Mejora de verdad", "Actually improve"), T("Qué te costó cada partida y una meta por semana.", "What cost you each match and one goal a week.")], [T("Presume tus jugadas", "Show off your plays"), T("Las mejores y las peores de cada partida, para verlas y compartirlas.", "The best and the worst of every match, to watch and share.")], [T("Gana jugando", "Earn by playing"), T("Contratos y misiones cada día, y ESCUDO para la tienda y los torneos.", "Daily contracts and missions, and ESCUDO for the shop and tournaments.")]].map(x => `<li><b>${x[0]}</b><span>${x[1]}</span></li>`).join("")}</ul>`;
  document.head.insertAdjacentHTML("beforeend", "<style>.que6{list-style:none;margin:0 0 18px;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:12px 26px}.que6 b{display:block;font-size:20px;color:#ffd97a;line-height:1.2}.que6 span{line-height:1.3}</style>");
  let cerrada = 0; const p = document.createElement("section"); p.id = "bien"; p.dataset.es = "1"; p.hidden = true;
  p.innerHTML = `<h2>${T("Tus jugadas de Dota 2, narradas como en un torneo", "Your Dota 2 plays, called like a pro match")}</h2><p>${T("Entra con Steam y no tienes que hacer nada más: buscamos tus mejores jugadas en tus partidas y dos comentaristas las narran. Es gratis y sin tarjeta, con 15 días de todo abierto.", "Sign in with Steam and that is all: we find the best plays in your matches and two casters call them. It is free, no card, with 15 days of everything open.")}</p><p class="bot"><button class="go2" data-steam="1">${T("Entrar con Steam", "Sign in with Steam")}</button><button data-bien="ver">${T("Cómo funciona", "How it works")}</button><button data-bien="no">${T("Solo estoy mirando", "Just looking")}</button></p><div class="eje6"></div>${queHay()}`;
  ($("nuevo") || $("hero")).before(p);
  p.addEventListener("click", e => { const q = e.target.dataset?.bien; if (q === "ver") location.href = "ayuda"; if (q === "no") { cerrada = 1; p.hidden = true; } });
  const draw0 = draw; draw = function () { const ab = $("masl")?.matches(":popover-open"); draw0(); menu(); if (ab) $("masl")?.showPopover(); p.hidden = view !== "rank" || !!window.perfil?.mio?.() || cerrada; const M = document.querySelector("main"); if (!p.hidden && M && M.firstElementChild !== p) M.prepend(p); ejemplo(); paso(); };
  // Un video de verdad en la bienvenida: la mejor jugada con las dos voces.
  let pidio = 0; async function ejemplo() {
    if (pidio || p.hidden) return; pidio = 1;
    try { const d = await (await fetch("/api/jugadas")).json(), l = d.l.filter(x => x.ve && x.es), x = l.find(y => "45".includes(y.c)) || l[0]; if (!x) return; p.querySelector(".eje6").innerHTML = `<video controls playsinline preload="metadata" src="/api/video/${EN ? x.ve : x.es}.mp4#t=12" aria-label="${T("Ejemplo de jugada narrada", "Example of a narrated play")}"></video>`; } catch (e) {}
  }
  // ---------- quien mira sin entrar ----------
  // Una barra que vuelve al cambiar de sección y una ventana cada media hora como mucho. Nunca encima de un video que se está viendo.
  const dentro = () => !!window.perfil?.mio?.(), LLEGO = Date.now(); let vistas = 0, ant = "", quito = 0, venta = +(lee("dota-ventana") || 0);
  const FR = [T("Tus jugadas también pueden salir narradas así.", "Your plays can be called like this too."), T("Mira en qué puesto quedas contra tus amigos.", "See where you rank against your friends."), T("Descubre qué te costó tu última partida.", "Find out what cost you your last match."), T("Tienes 15 días con todo abierto, gratis y sin tarjeta.", "You get 15 days of everything open, free and no card.")];
  const barra = document.createElement("div"); barra.id = "ent6"; barra.hidden = true; barra.dataset.es = "1"; document.body.append(barra);
  const viendo = () => !!document.fullscreenElement || !!document.querySelector("dialog[open]") || [...document.querySelectorAll("video")].some(v => !v.paused && !v.muted);
  function saca() { if (dentro() || !p.hidden || viendo()) return; barra.innerHTML = `<span>${FR[vistas % FR.length]}</span><button class="go2" data-steam="1">${T("Entrar con Steam", "Sign in with Steam")}</button><button class="x7" aria-label="${T("Quitar", "Close")}">×</button>`; barra.hidden = false; }
  async function ventana() {
    if (dentro() || viendo() || !window.dialogo || Date.now() - venta < 18e5) return; venta = Date.now(); try { localStorage["dota-ventana"] = venta; } catch (e) {} barra.hidden = true;
    if (await dialogo.si(T("¿Quieres tus jugadas narradas así? Entra con Steam: es gratis, sin tarjeta, y no vemos tu contraseña.", "Want your plays called like this? Sign in with Steam: it is free, no card, and we never see your password."), {malo: false, si: T("Entrar con Steam", "Sign in with Steam"), no: T("Seguir mirando", "Keep looking")})) { const b = document.querySelector("[data-steam]"); b?.click(); }
  }
  function paso() { if (dentro()) { barra.hidden = true; return; } if (view === ant) return; ant = view; vistas++; if (!p.hidden) barra.hidden = true; if (vistas > 1 && Date.now() - quito > 45e3) setTimeout(saca, 2500); if (vistas === 4) setTimeout(ventana, 6000); }
  barra.addEventListener("click", e => { if (e.target.closest(".x7")) { barra.hidden = true; quito = Date.now(); } });
  setInterval(() => { if (dentro()) barra.hidden = true; else if (!document.hidden) { if (barra.hidden && p.hidden && Date.now() - quito > 12e4 && Date.now() - LLEGO > 25e3) saca(); if (Date.now() - LLEGO > 15e4) ventana(); } }, 2e4);
  document.addEventListener("ended", e => { if (e.target?.tagName === "VIDEO" && !e.target.muted) setTimeout(ventana, 1200); }, true);
  // ---------- contador ----------
  // Una vez al día por navegador, y solo de quien no ha entrado. Ver servidor/visitas.js.
  const deTT = /tiktok/i.test(document.referrer) || /musical_ly|BytedanceWebview|trill/i.test(navigator.userAgent) || /^#tt$/.test(location.hash), avisa = o => { try { fetch("/api/visita", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({...o, d: deTT ? "tt" : "otro"}), keepalive: true}).catch(() => {}); } catch (e) {} };
  if (!navigator.webdriver) {
    setTimeout(() => { if (dentro()) return; const h = new Date().toDateString(), u = lee("dota-visita"); if (u === h) return; try { localStorage["dota-visita"] = h; } catch (e) {} avisa({k: "ve", n: u ? 0 : 1}); }, 4000);
    document.addEventListener("click", e => { if (!dentro() && e.target.closest?.("[data-steam]")) avisa({k: "pulsa"}); }, true);
  }
  menu(); if (data) draw();
})();
