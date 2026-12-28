// Para gastar poco: todas las animaciones van juntas, a 30 cuadros por segundo, y se detienen cuando nadie está mirando.
// «Nadie mira»: la ventana no es la activa y el ratón no pasa por ella (8 s), o dos minutos sin tocar nada. Al volver, siguen donde estaban.
(() => {
  "use strict";
  const raf = requestAnimationFrame.bind(window), D = document, H = D.documentElement, CADA = 33; let fila = new Map(), num = 0, turno = 0, ult = 0, toque = performance.now(), pausa = false, hojas = -1, hoja = null;
  const cuadro = () => !!D.querySelector("dialog[open]");
  function corre(t) { const l = fila; fila = new Map(); ult = t; for (const f of l.values()) try { f(t); } catch (e) { setTimeout(() => { throw e; }); } }
  // En pausa se corre una vez por segundo, para que nada quede a medias.
  function pide() {
    const v = ++turno, ya = t => { if (v === turno) { turno = 0; corre(t); if (fila.size && !turno) pide(); } }; if (pausa) return setTimeout(() => ya(performance.now()), 1000);
    const falta = cuadro() ? 0 : CADA - 6 - (performance.now() - ult); if (falta > 4) setTimeout(() => { if (v === turno) raf(ya); }, falta); else raf(ya);
  }
  window.requestAnimationFrame = f => { fila.set(++num, f); if (!turno) pide(); return num; };
  window.cancelAnimationFrame = n => { fila.delete(n); };
  // Las animaciones sin fin de los estilos también se detienen; las que terminan (entradas, premios) no se tocan.
  function reglas() {
    if (hojas === D.styleSheets.length) return; const s = new Set(), ve = l => { for (const r of l) { if (r.style && /infinite/.test(r.style.animationIterationCount || r.style.animation) && r.selectorText) s.add(r.selectorText); else if (r.cssRules && r.media) ve(r.cssRules); } };
    for (const h of D.styleSheets) if (h.ownerNode !== hoja) try { ve(h.cssRules); } catch (e) {}
    if (!hoja) { hoja = D.createElement("style"); D.head.append(hoja); } hoja.textContent = [...s].filter(x => !/^\s*(html|:root)/.test(x)).map(x => `html.pausa{${x}{animation-play-state:paused!important}}`).join("\n"); hojas = D.styleSheets.length;
  }
  function pon(si) { if (si === pausa) return; pausa = si; if (si) reglas(); H.classList.toggle("pausa", si); if (!si && fila.size) pide(); }
  const viva = () => { toque = performance.now(); if (pausa) pon(false); };
  for (const e of ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"]) addEventListener(e, viva, {passive: true, capture: true}); addEventListener("focus", viva);
  setInterval(() => { if (D.hidden) return; const q = performance.now() - toque; pon(q > (cuadro() ? 18e4 : D.hasFocus() ? 12e4 : 8e3)); }, 2000);
  window.suave = {get pausa() { return pausa; }, viva};
})();
