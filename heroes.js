// Los héroes se mueven en las tarjetas: la animación oficial de cada uno, con el fondo transparente, y partículas según la jugada.
// Solo se mueven los que se ven en pantalla, seis a la vez; con un cuadro abierto, solo los de ese cuadro; el resto, al pasar el ratón. Hace caso al botón «Dejar quieta la página», como todo lo demás, y no al ajuste de Windows. Con ese botón, ahorro de datos o sin soporte, queda la imagen.
// En el HTML: <img data-hv="muerta">. La caja puede llevar data-hf="fuego" para las partículas.
(() => {
  "use strict";
  const UA = navigator.userAgent, SAFARI = /Safari/.test(UA) && !/Chrome|Chromium|Android|Edg/.test(UA) || /iPhone|iPad/.test(UA), quieta = () => document.documentElement.classList.contains("quieto"), ahorra = () => !!navigator.connection?.saveData, MAX = 6, vistos = new Map(), malos = new Set();
  document.head.insertAdjacentHTML("beforeend", `<style>
video.hvv{pointer-events:none;opacity:0;transition:opacity .5s}video.hvv.ya{opacity:1}img[data-hv].tapa{visibility:hidden}.jcar .hj.hvv{transition:opacity .5s,transform .35s}#pri .ul3 video{position:absolute;right:0;top:0;height:100%;width:62%;object-fit:cover;object-position:50% 6%;z-index:-1;-webkit-mask:linear-gradient(90deg,transparent,#000 60%);mask:linear-gradient(90deg,transparent,#000 60%)}
.jcar .luzh{position:absolute;right:-6%;top:-20%;width:72%;height:140%;z-index:-2;background:radial-gradient(closest-side,color-mix(in srgb,var(--c) 75%,#fff0) 0,transparent);opacity:.55;animation:luzh 4.5s ease-in-out infinite}@keyframes luzh{50%{opacity:.95;transform:scale(1.12)}}
.jcar .hj{filter:drop-shadow(0 0 16px color-mix(in srgb,var(--c) 70%,transparent))}.jcar .bril{position:absolute;inset:0;z-index:0;pointer-events:none;background:linear-gradient(112deg,transparent 42%,#ffffff2e 50%,transparent 58%) 230% 0/250% 100% no-repeat;animation:brilh 6.5s ease-in-out infinite}@keyframes brilh{0%,55%{background-position:230% 0}100%{background-position:-130% 0}}.jcar canvas.chi{z-index:0}.jcar>b,.jcar>span{position:relative;z-index:1}
.ul3{isolation:isolate}.ul3 canvas.chi{z-index:0}.ul3>:not(img):not(video):not(canvas){position:relative;z-index:1}
html.quieto :is(.luzh,.bril){animation:none}</style>`);
  const quita = i => { const m = vistos.get(i); m?.v?.remove(); if (m) m.v = null; i.classList.remove("tapa"); };
  function mueve(i, m) {
    if (m.v) { m.v.play().catch(() => {}); return; } const h = i.dataset.hv; if (SAFARI || malos.has(h) || !/^[a-z_]{2,40}$/.test(h)) return; const v = m.v = document.createElement("video"); v.muted = v.loop = v.playsInline = true; v.preload = "auto"; v.disablePictureInPicture = true; v.className = i.className.replace("tapa", "") + " hvv"; v.setAttribute("aria-hidden", "true"); v.src = `https://cdn.cloudflare.steamstatic.com/apps/dota2/videos/dota_react/heroes/renders/${h}.webm`;
    v.addEventListener("playing", () => { v.classList.add("ya"); setTimeout(() => { if (m.v === v) i.classList.add("tapa"); }, 450); }, {once: true}); v.addEventListener("error", () => { malos.add(h); quita(i); }); i.after(v); v.play().catch(() => {});
  }
  function reparte() {
    if (document.hidden) { for (const m of vistos.values()) m.v?.pause(); return; } let n = 0; const cu = !!document.querySelector("dialog[open]"), tapa = i => cu && !i.closest("dialog[open]"), no = quieta() || ahorra(), l = [...vistos].filter(([i]) => i.isConnected);
    for (const [i, m] of vistos) if (!i.isConnected) { ojo.unobserve(i); m.v?.remove(); vistos.delete(i); }
    // Primero las más grandes.
    l.sort((a, b) => b[0].offsetWidth * b[0].offsetHeight - a[0].offsetWidth * a[0].offsetHeight); for (const [i, m] of l) { const va = !no && m.ve && !tapa(i) && (m.raton || n < MAX); if (va) { n++; mueve(i, m); } else if (m.v) m.v.pause(); }
  }
  const ojo = new IntersectionObserver(l => { for (const x of l) { const m = vistos.get(x.target); if (m) m.ve = x.isIntersecting; } reparte(); }, {rootMargin: "60px"});
  function mira() {
    for (const i of document.querySelectorAll("img[data-hv]")) if (!vistos.has(i)) { const m = {ve: false, v: null, raton: false}, c = i.closest("[data-hf]") || i.parentElement; vistos.set(i, m); c?.addEventListener("pointerenter", () => { m.raton = true; reparte(); }); c?.addEventListener("pointerleave", () => { m.raton = false; reparte(); }); ojo.observe(i); }
    for (const c of document.querySelectorAll("[data-hf]:not([data-hfy])")) { c.dataset.hfy = 1; window.chispas?.pon(c, c.dataset.hf, +c.dataset.hfn || .9); }
  }
  let t = 0; new MutationObserver(() => { if (!t) t = setTimeout(() => { t = 0; mira(); if ([...vistos.keys()].some(i => !i.isConnected)) reparte(); }, 120); }).observe(document.body, {childList: true, subtree: true}); mira();
  // Al abrir o cerrar un cuadro cambia lo que se ve.
  new MutationObserver(l => { if (l.some(x => x.target.tagName === "DIALOG")) reparte(); }).observe(document.body, {attributes: true, attributeFilter: ["open"], subtree: true});
  document.addEventListener("visibilitychange", reparte); new MutationObserver(reparte).observe(document.documentElement, {attributes: true, attributeFilter: ["class"]});
})();
