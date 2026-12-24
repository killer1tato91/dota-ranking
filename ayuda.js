// La pestaña «Ayuda» y el aviso para quien entra por primera vez.
(() => {
  "use strict";
  VIEWS.ayuda = "Ayuda";
  document.addEventListener("click", e => { if (e.target.closest?.('[data-v="ayuda"]')) { e.stopImmediatePropagation(); e.preventDefault(); location.href = "ayuda"; } }, true);
  const p = document.createElement("p"); p.id = "nuevo"; p.innerHTML = '¿Primera vez aquí? <a href="ayuda" style="color:var(--gold)">Mira cómo funciona</a>';
  $("hero").before(p);
  const draw0 = draw;
  draw = function () { draw0(); p.hidden = !!window.perfil?.mio?.(); };
  if (data) draw();
})();
