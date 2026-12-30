// Los cartelitos de ayuda al pasar el ratón, con los colores de La Escuadra en vez del cuadro blanco de Windows.
(() => {
  "use strict";
  document.head.insertAdjacentHTML("beforeend", `<style>#pista{position:fixed;inset:auto;margin:0;padding:6px 11px 7px;max-width:min(320px,calc(100vw - 16px));border:1px solid var(--gold,#f3b83f);border-radius:8px;background:#1f1230;color:#f3eaf6;font:500 15px/1.25 Grenze,serif;box-shadow:0 6px 18px #0009;pointer-events:none;overflow:visible;overflow-wrap:anywhere;z-index:2147483647}</style>`);
  const p = document.createElement("div"); p.id = "pista"; p.setAttribute("role", "tooltip"); if (p.showPopover) p.popover = "manual"; else p.hidden = true;
  let de = null, reloj = 0;
  const quita = () => { clearTimeout(reloj); de = null; try { p.showPopover ? p.matches(":popover-open") && p.hidePopover() : p.hidden = true; } catch (e) {} };
  function sale() {
    if (!de?.isConnected || !de.dataset.pista) return quita();
    if (!p.isConnected) document.body.append(p); p.textContent = de.dataset.pista; try { p.showPopover ? p.showPopover() : p.hidden = false; } catch (e) { return; }
    const r = de.getBoundingClientRect(), a = p.offsetWidth, h = p.offsetHeight, abajo = r.bottom + 8 + h < innerHeight;
    p.style.left = Math.max(8, Math.min(innerWidth - a - 8, r.left + r.width / 2 - a / 2)) + "px"; p.style.top = Math.max(8, abajo ? r.bottom + 8 : r.top - h - 8) + "px";
  }
  document.addEventListener("pointerover", e => {
    const x = e.target.closest?.("[title],[data-pista]"); if (x === de) return; quita(); if (!x || x.tagName === "IFRAME") return;
    // Se le quita el «title» para que el navegador no saque el suyo; el lector de pantalla lo sigue teniendo.
    const t = x.getAttribute("title"); if (t) { x.dataset.pista = t; x.removeAttribute("title"); if (!x.hasAttribute("aria-label") && !x.alt && !x.textContent.trim()) x.setAttribute("aria-label", t); }
    if (e.pointerType === "touch" || !x.dataset.pista) return; de = x; reloj = setTimeout(sale, 350);
  });
  for (const k of ["pointerdown", "keydown", "wheel", "blur"]) addEventListener(k, quita, {capture: true, passive: true});
  document.addEventListener("pointerleave", quita); addEventListener("scroll", quita, {capture: true, passive: true});
})();
