// La entrada: un menú corto con lo principal y «Más» para lo demás, y la bienvenida para quien llega por un enlace.
(() => {
  "use strict";
  const EN = !!window.idioma?.en, T = (es, en) => EN ? en : es, SK = "dota-bienvenida", PRIN = ["rank", "retos", "eventos", "todos", "liga", "premios", "gemas", "cartas", "clanes", "mazm", "equipo", "busca", "news", "cup", "perfil"], lee = k => { try { return localStorage[k]; } catch (e) {} };
  document.head.insertAdjacentHTML("beforeend", `<style>
#tabs #bmas[aria-pressed=true]{background:var(--gold);color:var(--ink)}
#masl{position:fixed;inset:auto;margin:0;border:1px solid var(--line);border-radius:12px;background:#22162c;color:var(--text);padding:8px;width:min(360px,calc(100vw - 24px));grid-template-columns:1fr 1fr;gap:2px;box-shadow:0 12px 40px #000b}#masl:popover-open{display:grid}
#tabs #masl button{text-align:left;font-size:17px;padding:9px 12px;border-radius:8px;border-color:transparent}#tabs button:hover:not([aria-pressed=true]),#tabs button:focus-visible:not([aria-pressed=true]){background:#f2b63c2e;color:#ffd873;box-shadow:inset 0 0 0 1px #f2b63c88}
#tabs #masl:has(button:hover) button:not(:hover){opacity:.55}#tabs #masl button:hover,#tabs #masl button:focus-visible{background:linear-gradient(90deg,#f2b63c66,#f2b63c1f);color:#fff;border-color:#f2b63c;box-shadow:0 0 18px #f2b63c55;outline:0}#tabs #masl button[aria-pressed=true]{background:var(--gold);color:var(--ink)}
#bien{max-width:1000px;background:linear-gradient(100deg,#4a2458,#22162c 75%);border-radius:4px 16px 16px 4px;border-left:6px solid var(--gold);padding:20px 22px;margin:0 0 20px}#bien h2{margin:0 0 6px;font-size:clamp(28px,4.4vw,42px);text-wrap:balance}#bien p{max-width:62ch}#bien .bot{display:flex;flex-wrap:wrap;gap:10px;margin:0}
main:has(#bien:not([hidden])) #nuevo{display:none}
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
  const p = document.createElement("section"); p.id = "bien"; p.dataset.es = "1"; p.hidden = true;
  p.innerHTML = `<h2>${T("El ranking de Dota 2 de tu grupo", "Your group's Dota 2 ranking")}</h2><p>${T("Entra con Steam y tus partidas se cuentan solas. Mira a quién estás por pasar, cumple contratos cada día y gana ESCUDO para pedir premios. Es gratis.", "Sign in with Steam and your matches are counted automatically. See who you are about to pass, complete daily contracts and earn ESCUDO to request prizes. It is free.")}</p><p class="bot"><button class="go2" data-steam="1">${T("Entrar con Steam", "Sign in with Steam")}</button><button data-bien="ver">${T("Cómo funciona", "How it works")}</button><button data-bien="no">${T("Solo estoy mirando", "Just looking")}</button></p>`;
  ($("nuevo") || $("hero")).before(p);
  p.addEventListener("click", e => { const q = e.target.dataset?.bien; if (q === "ver") location.href = "ayuda"; if (q === "no") { try { localStorage[SK] = "1"; } catch (x) {} p.hidden = true; } });
  const draw0 = draw; draw = function () { const ab = $("masl")?.matches(":popover-open"); draw0(); menu(); if (ab) $("masl")?.showPopover(); p.hidden = view !== "rank" || !!window.perfil?.mio?.() || lee(SK) === "1"; };
  menu(); if (data) draw();
})();
