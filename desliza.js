// En el teléfono el menú de arriba no cabe entero: se desvanece por el lado donde sigue y una flecha avisa que hay más. Tocarla también lo mueve. En PC no sale.
(() => {
  "use strict";
  const t = document.getElementById("tabs"); if (!t) return;
  const EN = !!window.idioma?.en, K = "dota-desliza", tel = matchMedia("(max-width:760px) and (pointer:coarse)"), quieto = matchMedia("(prefers-reduced-motion:reduce)"), lee = () => { try { return localStorage[K]; } catch (e) { return "1"; } };
  document.head.insertAdjacentHTML("beforeend", `<style>
.dsl{display:none}@media(max-width:760px) and (pointer:coarse){
#tabs{--mi:0px;--md:0px;-webkit-mask:linear-gradient(90deg,transparent calc(var(--mi)*.45),#000 var(--mi),#000 calc(100% - var(--md)),transparent calc(100% - var(--md)*.45));mask:linear-gradient(90deg,transparent calc(var(--mi)*.45),#000 var(--mi),#000 calc(100% - var(--md)),transparent calc(100% - var(--md)*.45))}#tabs.masi{--mi:64px}#tabs.masd{--md:64px}
.dsl{position:absolute;z-index:3;display:grid;place-items:center;width:44px;min-height:44px;height:44px;margin:0;padding:0;border:0;background:none;opacity:0;visibility:hidden;transition:opacity .2s,visibility .2s}.dsl.va{opacity:1;visibility:visible}.dsl i{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--gold);box-shadow:0 2px 10px #000a}.dsl svg{display:block;width:16px;height:16px}
.dsl.nuevo i{animation:dsl 1.3s ease-in-out infinite}}
@keyframes dsl{50%{transform:translateX(5px)}}@media(prefers-reduced-motion:reduce){.dsl.nuevo i{animation:none}}
</style>`);
  const hace = d => { const b = document.createElement("button"); b.type = "button"; b.className = "dsl" + (d > 0 && !lee() ? " nuevo" : ""); b.dataset.es = "1"; b.setAttribute("aria-label", d > 0 ? EN ? "See more sections" : "Ver más secciones" : EN ? "Previous sections" : "Secciones anteriores"); b.innerHTML = `<i><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d > 0 ? "M6 3l5 5-5 5" : "M10 3L5 8l5 5"}" fill="none" stroke="#331a3c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></i>`; b.addEventListener("click", () => { sabe(); t.scrollBy({left: d * t.clientWidth * .7, behavior: quieto.matches ? "auto" : "smooth"}); }); return b; };
  const iz = hace(-1), de = hace(1); t.after(iz, de);
  const sabe = () => { if (!de.classList.contains("nuevo")) return; de.classList.remove("nuevo"); try { localStorage[K] = "1"; } catch (e) {} };
  let cuadro = 0; const mide = () => { cuadro ||= requestAnimationFrame(() => {
    cuadro = 0; if (!tel.matches) return; const x = t.scrollLeft, f = t.scrollWidth - t.clientWidth, i = x > 6, d = x < f - 6; t.classList.toggle("masi", i); t.classList.toggle("masd", d); iz.classList.toggle("va", i); de.classList.toggle("va", d);
    const y = t.offsetTop + (t.offsetHeight - 44) / 2 + "px"; iz.style.top = de.style.top = y; iz.style.left = t.offsetLeft - 9 + "px"; de.style.left = t.offsetLeft + t.offsetWidth - 35 + "px";
  }); };
  t.addEventListener("scroll", mide, {passive: true}); t.addEventListener("touchmove", sabe, {passive: true}); addEventListener("resize", mide); new ResizeObserver(mide).observe(t);
  // Si la sección abierta quedó fuera de la vista, se trae.
  let antes = ""; const draw0 = draw; draw = function () { draw0(); mide(); if (tel.matches && antes !== view) { antes = view; const b = t.querySelector(':scope>[aria-pressed="true"]'); if (b) { const l = b.offsetLeft - t.offsetLeft, r = l + b.offsetWidth; if (l < t.scrollLeft + 50 || r > t.scrollLeft + t.clientWidth - 50) t.scrollLeft = l - (t.clientWidth - b.offsetWidth) / 2; } } };
  mide(); document.fonts?.ready.then(mide);
})();
