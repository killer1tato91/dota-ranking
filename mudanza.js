// Dirección nueva: miescuadra.com. Aquí se pasa a la gente desde la vieja sin perder su perfil ni su wallet.
(() => {
  "use strict";
  const NUEVA = "https://miescuadra.com", VIEJA = "https://killer1tato91.github.io", h = location.hostname;
  if (h === "www.miescuadra.com" || (h === "miescuadra.com" && location.protocol === "http:")) return location.replace(NUEVA + location.pathname + location.search + location.hash);
  if (location.origin !== VIEJA) return;
  const lee = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  // Se mira al empezar: la página gasta el enlace (#mazo=…) en cuanto carga.
  const hash = location.hash, nuevo = !["dota-dueno", "dota-wallet", "dota-mazo-1", "dota-sala-2"].some(lee);
  const vete = () => location.replace(NUEVA + "/" + hash);
  const mio = () => {
    const o = {};
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^dota-[a-z0-9-]{1,30}$/.test(k) && k !== "dota-mudado") o[k] = localStorage.getItem(k); } } catch (e) {}
    return o;
  };
  const cartel = () => {
    const d = document.createElement("div");
    d.id = "mudanza"; d.setAttribute("role", "status");
    d.style.cssText = "background:#f3b83f;color:#331a3c;padding:12px 16px;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:center;font-size:19px";
    d.innerHTML = '<span><b>La Escuadra ahora está en miescuadra.com.</b> Pásate con tu perfil, tus grupos y tu wallet.</span><button type="button" style="background:#331a3c;color:#fff;border:0;border-radius:22px;padding:10px 18px;font:inherit;font-weight:700;cursor:pointer">Pasarme ahora</button>';
    document.body.prepend(d);
    const dice = t => { d.firstChild.textContent = t; };
    let w = null, reloj = 0;
    addEventListener("message", e => {
      if (e.origin !== NUEVA || !w || e.source !== w || !e.data) return;
      if (e.data.mudanza === "listo") w.postMessage({mudanza: "datos", datos: mio()}, NUEVA);
      if (e.data.mudanza === "hecho") {
        clearTimeout(reloj);
        try { localStorage.setItem("dota-mudado", "1"); } catch (x) {}
        location.replace("mudanza.html#hecho");
      }
      if (e.data.mudanza === "choca") { clearTimeout(reloj); dice("En miescuadra.com ya tienes otro perfil u otra wallet. No se cambió nada en ninguno de los dos sitios."); }
      if (e.data.mudanza === "falla") { clearTimeout(reloj); dice("Ese navegador no dejó guardar tus datos. Quita el modo incógnito e inténtalo otra vez."); }
    });
    d.querySelector("button").addEventListener("click", () => {
      w = window.open(NUEVA + "/mudanza", "_blank");
      if (!w) return dice("El navegador bloqueó la pestaña nueva. Permite las ventanas de esta página o ábrela en Chrome.");
      clearTimeout(reloj);
      reloj = setTimeout(() => dice("No se pudieron pasar los datos. Aquí siguen completos; toca el botón otra vez."), 25e3);
    });
  };
  // Nada cambia hasta que la dirección nueva responde de verdad.
  fetch(NUEVA + "/listo.json", {cache: "no-store"}).then(r => r.ok ? r.json() : null).then(j => {
    if (!j || j.sitio !== "miescuadra") return;
    if (lee("dota-mudado") || nuevo) return vete();
    if (document.body) cartel(); else addEventListener("DOMContentLoaded", cartel);
  }).catch(() => {});
})();
