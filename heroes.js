// Los héroes se mueven en las tarjetas: la animación oficial de cada uno, con el fondo transparente, y partículas según la jugada.
// En las listas (Jugadas y Diario) solo se mueve la portada, y las demás al pasar el ratón; en el resto, todos los que se ven; si el equipo no da para tanto, la cantidad baja sola. Con «Dejar quieta la página», ahorro de datos o sin soporte, queda la imagen.
// En el HTML: <img data-hv="muerta">. La caja puede llevar data-hf="fuego" para las partículas.
(() => {
  "use strict";
  const UA = navigator.userAgent, SAFARI = /Safari/.test(UA) && !/Chrome|Chromium|Android|Edg/.test(UA) || /iPhone|iPad/.test(UA), quieta = () => /quieto|pausa/.test(document.documentElement.className), ahorra = () => !!navigator.connection?.saveData, vistos = new Map(), malos = new Map();
  document.head.insertAdjacentHTML("beforeend", `<style>
canvas.hvv{pointer-events:none;opacity:0;transition:opacity .5s}canvas.hvv.ya{opacity:1}img[data-hv].tapa{visibility:hidden}.jcar .hj.hvv{transition:opacity .5s,transform .35s}#pri .ul3 canvas.hvv{position:absolute;right:0;top:0;height:100%;width:62%;object-fit:cover;object-position:50% 6%;z-index:-1;-webkit-mask:linear-gradient(90deg,transparent,#000 60%);mask:linear-gradient(90deg,transparent,#000 60%)}
.jcar .luzh{position:absolute;right:-6%;top:-20%;width:72%;height:140%;z-index:-2;background:radial-gradient(closest-side,color-mix(in srgb,var(--c) 75%,#fff0) 0,transparent);opacity:.55;animation:luzh 4.5s ease-in-out infinite}@keyframes luzh{50%{opacity:.95;transform:scale(1.12)}}
.jcar .hj:not(.hvv){filter:drop-shadow(0 0 16px color-mix(in srgb,var(--c) 70%,transparent))}.jcar .bril{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden}.jcar .bril::before{content:"";position:absolute;inset:0 -30%;background:linear-gradient(112deg,transparent 42%,#ffffff2e 50%,transparent 58%);transform:translateX(-100%);animation:brilh 6.5s ease-in-out infinite}@keyframes brilh{0%,55%{transform:translateX(-100%)}100%{transform:translateX(100%)}}.jcar canvas.chi{z-index:0}.jcar>b,.jcar>span{position:relative;z-index:1}
.ul3{isolation:isolate}.ul3 canvas.chi{z-index:0}.ul3>:not(img):not(video):not(canvas){position:relative;z-index:1}
#jug li:not(:first-child) .jcar:not(:hover) .luzh,#jug li:not(:first-child) .jcar:not(:hover) .bril::before,.npe .n:not(.port):not(:hover) .fo::before,.npe .n:not(.port):not(:hover) .fo img{animation-play-state:paused}html.quieto .luzh,html.quieto .bril::before{animation:none}</style>`);
  // Un video por héroe, sin mostrar, y cada tarjeta lo copia en su lienzo: cuatro tarjetas del mismo héroe cuestan como una.
  const fuentes = new Map(), quita = m => { m.c?.remove(); m.c = null; m.i.classList.remove("tapa"); };
  function fuente(h) {
    let f = fuentes.get(h); if (f) return f; const v = document.createElement("video"); v.muted = v.loop = v.playsInline = true; v.preload = "auto"; v.src = `https://cdn.cloudflare.steamstatic.com/apps/dota2/videos/dota_react/heroes/renders/${h}.webm`; f = {v, t: -1, u: 0};
    v.addEventListener("error", () => { malos.set(h, Date.now()); fuentes.delete(h); setTimeout(() => { malos.delete(h); reparte(); }, 2e4); for (const m of vistos.values()) if (m.i.dataset.hv === h) quita(m); }); fuentes.set(h, f); return f;
  }
  let andan = [], raf = 0, par = 0, ant = 0, lento = 0, MAX = matchMedia("(pointer:coarse)").matches ? 2 : 3, max = MAX, baja = 0, subio = 0, espera = 2e4;   // max: cuántos héroes distintos a la vez
  function cuadro(a) {
    raf = 0; if (!andan.length || document.hidden) return; raf = requestAnimationFrame(cuadro); const d = a - ant; ant = a;
    // Si va a menos de 30 cuadros por segundo un buen rato, se quitan de tres en tres.
    if (d < 400) { lento = d > 45 ? lento + 1 : Math.max(0, lento - .5); if (lento > 50 && max > 2) { max = Math.max(2, max - 1); lento = 0; if (subio && a - subio < 4e4) espera = Math.min(3e5, espera * 2); subio = 0; baja = a; reparte(); } }
    // Cuando el equipo se desahoga vuelven los que se quitaron. Si se traba otra vez enseguida, tarda más en probar.
    if (max < MAX && !lento && a - baja > espera) { max = Math.min(MAX, max + 1); baja = subio = a; reparte(); }
    par ^= 1; for (const [i, m] of andan.entries()) { if (i && par && !m.raton && m.c) continue; const f = fuentes.get(m.i.dataset.hv); if (!f || f.v.readyState < 2 || m.t === f.v.currentTime) continue; m.t = f.v.currentTime; if (!m.c) { m.c = document.createElement("canvas"); const n = Math.min(480, Math.max(240, Math.round(Math.max(m.i.offsetWidth, m.i.offsetHeight) * Math.min(1.5, devicePixelRatio || 1)))); m.c.width = m.c.height = n; m.c.className = m.i.className.replace("tapa", "") + " hvv"; m.c.setAttribute("aria-hidden", "true"); m.i.after(m.c); const c = m.c; if (f.ya) { c.style.transition = "none"; c.classList.add("ya"); m.i.classList.add("tapa"); } f.ya = 1; requestAnimationFrame(() => c.classList.add("ya")); setTimeout(() => { if (m.c === c) m.i.classList.add("tapa"); }, 450); }
      const g = m.g?.canvas === m.c ? m.g : m.g = m.c.getContext("2d"), n = m.c.width; g.clearRect(0, 0, n, n); g.drawImage(f.v, 0, 0, n, n); }
  }
  function reparte() {
    const cu = !!document.querySelector("dialog[open]"), no = document.hidden || quieta() || ahorra() || SAFARI, usa = new Set(); andan = [];
    for (const [i, m] of vistos) if (!i.isConnected) { ojo.unobserve(i); m.c?.remove(); vistos.delete(i); }
    // Con un cuadro abierto solo cuentan los de ese cuadro. Van primero el que tiene el ratón encima y las tarjetas más grandes.
    const l = no ? [] : [...vistos.values()].filter(m => m.ve && (!m.q || m.raton) && (!cu || m.i.closest("dialog[open]")) && !malos.has(m.i.dataset.hv) && /^[a-z_]{2,40}$/.test(m.i.dataset.hv)).sort((a, b) => b.raton - a.raton || b.i.offsetWidth * b.i.offsetHeight - a.i.offsetWidth * a.i.offsetHeight);
    for (const m of l) { const h = m.i.dataset.hv; if (!usa.has(h) && usa.size >= max) continue; usa.add(h); andan.push(m); }
    for (const h of usa) { const f = fuente(h); f.u = Date.now(); if (f.v.paused) f.v.play().catch(() => {}); }
    // Los que no se usan se paran; si pasan de 24, se sueltan los más viejos.
    const so = [...fuentes].filter(([h]) => !usa.has(h)); so.forEach(([, f]) => f.v.pause()); if (fuentes.size > 24) so.sort((a, b) => a[1].u - b[1].u).slice(0, fuentes.size - 24).forEach(([h, f]) => { fuentes.delete(h); f.v.removeAttribute("src"); f.v.load(); }); if (andan.length && !raf) { ant = performance.now(); raf = requestAnimationFrame(cuadro); }
  }
  const ojo = new IntersectionObserver(l => { for (const x of l) { const m = vistos.get(x.target); if (m) m.ve = x.isIntersecting; } reparte(); }, {rootMargin: "60px"});
  function mira() {
    for (const i of document.querySelectorAll("img[data-hv]")) if (!vistos.has(i)) { const m = {i, ve: false, c: null, t: -1, raton: false}, c = i.closest("[data-hf],.npe .n") || i.parentElement; m.q = !!window.chispas?.CALMA && c.matches(chispas.CALMA); vistos.set(i, m); c?.addEventListener("pointerenter", () => { m.raton = true; reparte(); }); c?.addEventListener("pointerleave", () => { m.raton = false; reparte(); }); ojo.observe(i); }
    for (const c of document.querySelectorAll("[data-hf]:not([data-hfy])")) { c.dataset.hfy = 1; window.chispas?.pon(c, c.dataset.hf, +c.dataset.hfn || .9); }
  }
  let t = 0; new MutationObserver(() => { if (!t) t = setTimeout(() => { t = 0; mira(); if ([...vistos.keys()].some(i => !i.isConnected)) reparte(); }, 16); }).observe(document.body, {childList: true, subtree: true}); mira();
  // Al abrir o cerrar un cuadro cambia lo que se ve.
  new MutationObserver(l => { if (l.some(x => x.target.tagName === "DIALOG")) reparte(); }).observe(document.body, {attributes: true, attributeFilter: ["open"], subtree: true});
  document.addEventListener("visibilitychange", reparte); new MutationObserver(reparte).observe(document.documentElement, {attributes: true, attributeFilter: ["class"]});
  window.heroes = {get estado() { return {max, distintos: new Set(andan.map(m => m.i.dataset.hv)).size, tarjetas: andan.length, pintadas: andan.filter(m => m.c).length}; }};
})();
