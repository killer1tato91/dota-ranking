// Los mensajes de la página: preguntas, avisos y datos cortos, siempre en el centro y con el mismo estilo. Se usan en lugar de los cuadros del navegador.
// dialogo.si(texto) → true o false. dialogo.di(texto) → cuando lo cierra. dialogo.pide(texto, {valor, tipo, opciones}) → lo que escribe, o null.
(() => {
  "use strict";
  const T = t => window.idioma?.di?.(t) ?? t, E = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  document.head.insertAdjacentHTML("beforeend", `<style>
dialog.dlg{border:0;padding:0;margin:auto;width:min(460px,calc(100vw - 28px));max-height:calc(100dvh - 28px);overflow:visible;background:none;color:#f3eaf6;font:500 18px/1.4 Grenze,Georgia,serif}
dialog.dlg::backdrop{background:radial-gradient(circle at 50% 45%,#2b1038b8,#0c0412ec);backdrop-filter:blur(5px)}
.dlg form{position:relative;margin:0;padding:44px 26px 24px;text-align:center;border-radius:8px 28px 8px 28px;background:linear-gradient(170deg,#3a2150,#1d0f2b 62%);box-shadow:0 24px 70px #000c,inset 0 0 0 1px #f3b83f66,0 0 60px #7a3fb055;animation:dlgin .26s cubic-bezier(.2,.9,.3,1.2)}
.dlg.malo form{box-shadow:0 24px 70px #000c,inset 0 0 0 1px #ff7a5a88,0 0 60px #b02a2a55}
.dlg .dlgs{position:absolute;left:50%;top:-34px;width:68px;height:74px;transform:translateX(-50%);filter:drop-shadow(0 8px 14px #000b)}
.dlg h2{margin:0 0 8px;font:900 32px/1.05 "Grenze Gotisch",Grenze,serif;color:#ffd97a;text-wrap:balance}.dlg.malo h2{color:#ff9d80}.dlg p{margin:0 auto 20px;max-width:36ch;overflow-wrap:anywhere;text-wrap:pretty}
.dlg input,.dlg textarea{display:block;width:100%;margin:0 0 18px;padding:12px 14px;font:500 18px/1.3 Grenze,Georgia,serif;color:#fff;background:#120918;border:1px solid #7d5c8a;border-radius:10px}.dlg textarea{min-height:90px;resize:vertical}
.dlg .ops2{display:grid;gap:8px;margin:0 0 18px}.dlg .ops2 label{display:flex;gap:10px;align-items:center;margin:0;padding:11px 14px;background:#12091899;border-radius:10px;cursor:pointer;text-align:left}.dlg .ops2 input{width:20px;height:20px;margin:0;flex:none}
.dlg .bt{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}.dlg .bt button{min-width:128px;min-height:48px}.dlg .bt .dsi{background:#f3b83f;color:#331a3c;border-color:#f3b83f}.dlg.malo .bt .dsi{background:#d8452f;color:#fff;border-color:#d8452f}
@keyframes dlgin{from{opacity:0;transform:translateY(18px) scale(.94)}}html.quieto .dlg form{animation:none}
</style>`);
  const ESC = `<svg class="dlgs" viewBox="0 0 68 74" aria-hidden="true"><defs><linearGradient id="dlg-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".5" stop-color="#e2a02c"/><stop offset="1" stop-color="#8a5310"/></linearGradient><linearGradient id="dlg-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--dl,#6a3a92)"/><stop offset="1" stop-color="#1d0f2b"/></linearGradient></defs><path fill="url(#dlg-a)" d="M34 1L64 11V37Q64 60 34 73Q4 60 4 37V11Z"/><path fill="url(#dlg-b)" d="M34 8L58 16V37Q58 55 34 66Q10 55 10 37V16Z"/>`;
  const SIG = {p: '<path fill="#ffe9a8" d="M25 29Q25 19 34.500 19Q44 19 44 28Q44 33 38.500 36.500Q37 37.500 37 42H31.500Q31.500 35 35 32.500Q38 30.500 38 28Q38 24.500 34.500 24.500Q31 24.500 31 29ZM31 46H37.500V52.500H31Z"/>', a: '<path fill="#ffe9a8" d="M30.500 18H38L36.700 40H31.800ZM31 45H37.500V51.500H31Z"/>'};
  // Uno a la vez: si llega otro, espera su turno.
  let cola = Promise.resolve();
  const abre = (texto, o) => { const f = () => new Promise(listo => {
    const m = String(T(texto)), k = m.search(/[?!.](\s|$)/), tit = o.titulo ? T(o.titulo) : k > 0 && k < 64 ? m.slice(0, k + 1) : "", res = o.titulo ? m : tit ? m.slice(k + 1).trim() : m, malo = o.malo ?? /quit|borr|salir|elimin|deshacer|remove|delete|leave/i.test(m), d = document.createElement("dialog");
    d.className = "dlg" + (malo ? " malo" : ""); d.dataset.es = "1"; d.setAttribute("aria-label", m); if (malo) d.style.setProperty("--dl", "#a02a2a");
    d.innerHTML = `<form method="dialog">${ESC}${o.tipo === "di" ? SIG.a : SIG.p}</svg><h2>${E(tit || (o.tipo === "di" ? T("Aviso") : T("Confirma")))}</h2>${res ? `<p>${E(res)}</p>` : ""}${o.opciones ? `<div class="ops2">${o.opciones.map(([v, t], i) => `<label><input type="radio" name="v" value="${E(v)}" ${i ? "" : "checked"}><span>${E(T(t))}</span></label>`).join("")}</div>` : o.tipo === "pide" ? o.largo ? `<textarea name="v" maxlength="160" aria-label="${E(m)}">${E(o.valor || "")}</textarea>` : `<input name="v" type="${o.campo || "text"}" value="${E(o.valor || "")}" autocomplete="off" aria-label="${E(m)}">` : ""}<div class="bt">${o.tipo === "di" ? "" : `<button type="button" data-no="1">${E(T(o.no || "Cancelar"))}</button>`}<button class="dsi" value="si">${E(T(o.si || (o.tipo === "di" ? "Entendido" : o.tipo === "pide" ? "Aceptar" : malo ? "Sí, seguro" : "Sí")))}</button></div></form>`;
    let r = o.tipo === "si" ? false : null; const cierra = () => { if (d.open) d.close(); };
    d.addEventListener("submit", e => { e.preventDefault(); const v = d.querySelector("form").elements.v; r = o.tipo === "pide" ? v.value : true; cierra(); });
    d.addEventListener("click", e => { e.stopPropagation(); if (e.target === d || e.target.closest("[data-no]")) cierra(); });
    d.addEventListener("close", () => { d.remove(); listo(r); }); document.body.append(d); d.showModal(); const c = d.querySelector("input,textarea") || d.querySelector(malo ? "[data-no]" : ".dsi"); c?.focus(); c?.select?.();
  }); const p = cola.then(f, f); cola = p.catch(() => {}); return p; };
  window.dialogo = {si: (t, o = {}) => abre(t, {...o, tipo: "si"}), di: (t, o = {}) => abre(t, {malo: false, ...o, tipo: "di"}), pide: (t, o = {}) => abre(t, {malo: false, ...o, tipo: "pide"})};
})();
