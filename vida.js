// Da vida a las cartas: cada dibujo respira y suelta lo suyo (brasas, rayos, burbujas, humo, estrellas). La que tocas se mueve de verdad, en 3D (arte.js).
(() => {
  "use strict";
  if (!window.arte) return; const quieta = () => /quieto|pausa/.test(document.documentElement.className);
  const R = Math.random, TAU = Math.PI * 2, W = 150, H = 200, T0 = performance.now();
  document.head.insertAdjacentHTML("beforeend", `<style>
.vv{overflow:hidden}.vv>img[data-arte]{animation:respira 7s ease-in-out infinite alternate;animation-delay:var(--d,0s);will-change:transform}@keyframes respira{from{transform:scale(1.02)}to{transform:scale(1.1) translateY(-1.2%)}}
.vv>canvas.fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:screen;z-index:0}.vv>canvas.r3{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;opacity:0;transition:opacity .35s;z-index:0}.vv>canvas.r3.on{opacity:1}
:is(#mis,#cond) .con>.vv{position:absolute;inset:0;z-index:-2}:is(#mis,#cond) .con>.vv>.cim{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 38%}:is(#mis,#cond) .con.ido>.vv{filter:grayscale(.7)}
.tcg{transition:transform .25s}.alb button:hover .tcg,.vit button:hover .tcg{transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) scale(1.03)}.alb li,.vit{perspective:900px}
#kdg[open] .tcg{animation:entra .7s cubic-bezier(.2,.9,.25,1.15) backwards}@keyframes entra{from{transform:rotateY(-160deg) scale(.55);filter:brightness(3)}60%{filter:brightness(1.5)}to{transform:none;filter:none}}
html.quieto .vv>img[data-arte],html.quieto #kdg[open] .tcg{animation:none}</style>`);
  // Cada efecto: cuántas partículas, cómo nacen y cómo se pintan. x e y van de 0 a 1.
  const sube = (c, v = .16, r = 1.6) => ({n: 20, nace: () => ({x: R(), y: 1.05, v: v * (.5 + R()), w: (R() - .5) * .05, r: r * (.5 + R()), f: R() * TAU, c: c[R() * c.length | 0]}), paso(p, d, t) { p.y -= p.v * d; p.x += (p.w + Math.sin(t * 2 + p.f) * .03) * d; return p.y > -.05; }, pinta(g, p, t) { luz(g, p.x * W, p.y * H, p.r * 3, p.c, Math.min(1, p.y * 2.4) * (.55 + .45 * Math.sin(t * 9 + p.f))); }});
  const cache = {}; function luz(g, x, y, r, c, a) { let k = cache[c]; if (!k) { k = cache[c] = document.createElement("canvas"); k.width = k.height = 32; const q = k.getContext("2d"), z = q.createRadialGradient(16, 16, 0, 16, 16, 16); z.addColorStop(0, "#fff"); z.addColorStop(.25, c); z.addColorStop(1, "transparent"); q.fillStyle = z; q.fillRect(0, 0, 32, 32); } g.globalAlpha = Math.max(0, Math.min(1, a)); g.drawImage(k, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; }
  const rayo = (g, x, y, X, Y, c, w) => { const n = 7; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let i = 1; i < n; i++) g.lineTo(x + (X - x) * i / n + (R() - .5) * 16, y + (Y - y) * i / n + (R() - .5) * 16); g.lineTo(X, Y); g.stroke(); };
  const brillo = (g, x, y, r, c, a) => { luz(g, x, y, r, c, a); g.globalAlpha = Math.max(0, a); g.strokeStyle = "#fff"; g.lineWidth = .8; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke(); g.globalAlpha = 1; };
  const guino = (c, pts) => (g, t) => pts.forEach(([x, y], i) => { const a = Math.max(0, Math.sin(t * 1.3 + i * 2.1)) ** 14; if (a > .02) brillo(g, x * W, y * H, 13 * a + 2, c, a); });
  const barre = (g, t) => { const k = (t * .28) % 1 * 2.4 - .7, z = g.createLinearGradient(k * W, 0, k * W + 50, 40); z.addColorStop(0, "transparent"); z.addColorStop(.5, "#ffffff55"); z.addColorStop(1, "transparent"); g.fillStyle = z; g.fillRect(0, 0, W, H); };
  const FX = {
    espada: {...sube(["#ff8a3c", "#ffb04a", "#ff5a2c"]), mas(g, t) { luz(g, W * .5, H * .62, 60 + Math.sin(t * 3) * 10, "#ff6a1f", .2); barre(g, t * .8); }},
    fenix: {...sube(["#ffd24a", "#ff8a3c", "#fff0b0"], .26, 2), n: 34, mas(g, t) { luz(g, W * .5, H * .45, 85 + Math.sin(t * 4) * 14, "#ffb02e", .3 + .12 * Math.sin(t * 4)); }},
    volcan: {...sube(["#ff6a1f", "#ffb04a", "#ff3c1a"], .2), n: 26, mas(g, t) { luz(g, W * .5, H * .42, 50 + Math.sin(t * 5) * 12, "#ff5a1f", .34 + .14 * Math.sin(t * 7)); }},
    martillo: {n: 16, nace: () => ({x: .42, y: .3, vx: (R() - .5) * 1.1, vy: -R() * .6, t: 0, d: .5 + R() * .8, z: R() * 2.5}), paso(p, d) { if (p.z > 0) { p.z -= d; return true; } p.t += d; p.vy += 1.3 * d; p.x += p.vx * d; p.y += p.vy * d; return p.t < p.d; }, pinta(g, p) { if (p.z <= 0) luz(g, p.x * W, p.y * H, 4, "#ffd24a", 1 - p.t / p.d); }, mas: guino("#ffd24a", [[.36, .3], [.6, .34]])},
    pocion: {n: 16, nace: () => ({x: .3 + R() * .4, y: .72, v: .06 + R() * .12, r: 1.5 + R() * 3, f: R() * TAU, a: .42 + R() * .1}), paso(p, d, t) { p.y -= p.v * d; p.x += Math.sin(t * 3 + p.f) * .02 * d; return p.y > p.a - .2; }, pinta(g, p) { g.globalAlpha = Math.min(1, (p.y - p.a + .2) * 5); g.strokeStyle = "#b8ffb0"; g.lineWidth = 1; g.beginPath(); g.arc(p.x * W, p.y * H, p.r, 0, TAU); g.stroke(); g.globalAlpha = 1; luz(g, p.x * W - p.r * .3, p.y * H - p.r * .3, p.r, "#8fff8a", .7); }, mas(g, t) { luz(g, W * .5, H * .6, 55 + Math.sin(t * 2) * 8, "#4fe06a", .22); }},
    cristal: {...sube(["#e0a8ff", "#ffffff", "#b06cff"], .07, 1.2), mas: guino("#e0a8ff", [[.5, .36], [.4, .58], [.62, .55], [.33, .7], [.55, .72]])},
    calavera: {n: 14, nace: () => ({x: .2 + R() * .6, y: 1, v: .08 + R() * .08, r: 16 + R() * 16, f: R() * TAU}), paso(p, d, t) { p.y -= p.v * d; p.x += Math.sin(t + p.f) * .05 * d; return p.y > .1; }, pinta(g, p) { luz(g, p.x * W, p.y * H, p.r, "#2f8f4a", .28 * Math.min(1, p.y * 1.6)); }, mas(g, t) { const a = .4 + .35 * Math.sin(t * 3) * Math.sin(t * 7.3); luz(g, W * .41, H * .42, 13, "#8fff6a", a); luz(g, W * .6, H * .42, 13, "#8fff6a", a); }},
    torre: {n: 22, nace: () => ({x: R(), y: R() * .4, f: R() * TAU, v: 1 + R() * 3, r: 1.5 + R() * 2.5}), paso: () => true, pinta(g, p, t) { luz(g, p.x * W, p.y * H, p.r, "#fff0c0", Math.max(0, Math.sin(t * p.v + p.f)) ** 3); }, mas(g, t) { const k = (t * .13) % 1; if (k < .16) { const x = (.95 - k * 5) * W, y = (.05 + k * 1.6) * H, z = g.createLinearGradient(x, y, x + 34, y - 12); z.addColorStop(0, "#fff"); z.addColorStop(1, "transparent"); g.strokeStyle = z; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 34, y - 12); g.stroke(); } }},
    ojo: {...sube(["#ff7a2f", "#ffd24a"], .08, 1.1), n: 10, mas(g, t) { luz(g, W * .5, H * .5, 42 + Math.sin(t * 2.4) * 8, "#ff9a2e", .3 + .12 * Math.sin(t * 2.4)); }, tapa(g, t) { const k = t % 5.2, a = k < .34 ? Math.sin(k / .34 * Math.PI) : 0; if (a > .02) { g.fillStyle = "#10261d"; const h = H * .16 * a; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, H * .5 + s * H * .02); g.quadraticCurveTo(W / 2, H * .5 + s * H * .32, W, H * .5 + s * H * .02); g.quadraticCurveTo(W / 2, H * .5 + s * (H * .32 - h * 2.05), 0, H * .5 + s * H * .02); g.fill(); } } }},
    orbe: {n: 12, nace: () => ({f: R() * TAU, v: .5 + R(), r: .2 + R() * .2, y: (R() - .5) * .2}), paso(p, d) { p.f += p.v * d * 1.6; return true; }, pinta(g, p) { luz(g, (.5 + Math.cos(p.f) * p.r * 1.5) * W, (.46 + p.y + Math.sin(p.f) * p.r * .35) * H, 3.4, "#8fd0ff", .6 + .4 * Math.sin(p.f)); }, mas(g, t, m) { luz(g, W * .5, H * .46, 46 + Math.sin(t * 5) * 6, "#6f8fff", .3); if (R() < .09) m.z = 3; if (m.z > 0) { m.z--; const a = R() * TAU; rayo(g, W * .5, H * .46, W * .5 + Math.cos(a) * 62, H * .46 + Math.sin(a) * 62, "#9fc8ff", 3); rayo(g, W * .5, H * .46, W * .5 + Math.cos(a) * 60, H * .46 + Math.sin(a) * 60, "#fff", 1); } }},
    corona: {...sube(["#ffd24a", "#fff0b0"], .07, 1.1), mas(g, t) { barre(g, t); guino("#ffe08a", [[.3, .34], [.5, .28], [.7, .34], [.42, .48], [.6, .5]])(g, t); }},
    escudo: {...sube(["#6fb4ff", "#cfe8ff"], .06, 1), n: 12, mas(g, t) { barre(g, t); guino("#9fd0ff", [[.5, .45], [.3, .36], [.7, .36]])(g, t); }},
    yelmo: {...sube(["#ff5a4a", "#ff9a6a"], .12, 1.2), n: 14, mas(g, t) { const a = .5 + .4 * Math.sin(t * 2.2); luz(g, W * .4, H * .44, 12, "#ff5030", a); luz(g, W * .6, H * .44, 12, "#ff5030", a); barre(g, t * .7); }},
    runa: {n: 9, nace: () => ({x: .15 + R() * .7, y: 1.05, v: .06 + R() * .07, s: "ᚠᚱᚦᛟᛞᛉᛏ"[R() * 7 | 0], f: R() * TAU, r: 9 + R() * 8}), paso(p, d, t) { p.y -= p.v * d; p.x += Math.sin(t + p.f) * .02 * d; return p.y > -.05; }, pinta(g, p, t) { g.globalAlpha = Math.min(1, p.y * 1.5) * (.4 + .4 * Math.sin(t * 3 + p.f)); g.fillStyle = "#8ff0e0"; g.font = `${p.r}px serif`; g.fillText(p.s, p.x * W, p.y * H); g.globalAlpha = 1; }, mas(g, t) { luz(g, W * .5, H * .48, 48, "#4fe0d0", .18 + .14 * Math.sin(t * 2)); }},
    abismo: {n: 40, nace: () => ({f: R() * TAU, r: .55 + R() * .35, v: .5 + R() * .5}), paso(p, d) { p.f += p.v * d / Math.max(.12, p.r); p.r -= .06 * d / Math.max(.2, p.r); return p.r > .16; }, pinta(g, p) { luz(g, (.5 + Math.cos(p.f) * p.r) * W, (.46 + Math.sin(p.f) * p.r * .55) * H, 2.6, p.r < .3 ? "#ffd9a0" : "#b48cff", Math.min(1, (p.r - .14) * 5) * .9); }, mas(g, t) { luz(g, W * .5, H * .46, 70, "#7a4cff", .12 + .07 * Math.sin(t * 1.7)); }}
  };
  const vivas = new Map(), ojo = new IntersectionObserver(l => l.forEach(x => { const m = vivas.get(x.target); if (m) m.ve = x.isIntersecting; }), {rootMargin: "40px"});
  function pon(img) {
    let c = img.parentNode; const k = img.dataset.arte, f = FX[k]; if (!f || !c || c.classList.contains("vv")) return; if (img.classList.contains("mina")) return;
    // En los contratos el dibujo va suelto: se le pone su propia caja.
    if (img.classList.contains("cim")) { const s = document.createElement("div"); img.replaceWith(s); s.append(img); c = s; }
    const cv = document.createElement("canvas"); cv.className = "fx"; cv.width = W; cv.height = H; c.classList.add("vv"); c.style.setProperty("--d", -R() * 7 + "s"); img.after(cv);
    vivas.set(c, {k, f, g: cv.getContext("2d"), p: [], ve: false, d: R() * 20, img}); ojo.observe(c);
  }
  const mira = () => document.querySelectorAll("img[data-arte][data-ya]").forEach(pon);
  let pide = 0; new MutationObserver(l => { if (l.some(m => m.addedNodes.length)) { clearTimeout(pide); pide = setTimeout(mira, 60); } }).observe(document.documentElement, {childList: true, subtree: true}); mira();
  let antes = 0, lento = 0, cada = 40, freno = 0;
  function ciclo(a) {
    requestAnimationFrame(ciclo); if (document.hidden || quieta() || a - antes < cada) return; const d = Math.min(.1, (a - antes) / 1000); antes = a; const t = (a - T0) / 1000, ini = performance.now(); let n = 0;
    for (const [c, m] of vivas) {
      if (!c.isConnected) { ojo.unobserve(c); vivas.delete(c); continue; } if (!m.ve || !m.img.src || ++n > 14) continue; const g = m.g, f = m.f; g.clearRect(0, 0, W, H); g.globalCompositeOperation = "lighter";
      f.mas?.(g, t + m.d, m); while (m.p.length < f.n) { const p = f.nace(); if (!m.ini && p.y > .9) p.y = R(); m.p.push(p); } m.ini = 1; m.p = m.p.filter(p => f.paso(p, d, t)); for (const p of m.p) f.pinta(g, p, t); if (f.tapa) { g.globalCompositeOperation = "source-over"; f.tapa(g, t + m.d); }
    }
    // En un equipo lento, menos cuadros por segundo.
    lento = performance.now() - ini > 14 ? lento + 1 : Math.max(0, lento - .2); if (lento > 12) { cada = Math.min(120, cada * 1.4); lento = 0; freno = a; } else if (cada > 40 && !lento && a - freno > 2e4) { cada = Math.max(40, cada / 1.4); freno = a; }
  }
  requestAnimationFrame(ciclo);

  // La carta bajo el mouse, o la del centro de la pantalla en el teléfono, se mueve en 3D.
  let act = null, para = null, punto = [0, 0], cv = null;
  function suelta() { if (!act) return; para?.(); para = null; const x = cv; x?.classList.remove("on"); setTimeout(() => x?.remove(), 400); act.style.removeProperty("--rx"); act.style.removeProperty("--ry"); act = cv = null; }
  function toma(c) {
    if (c === act) return; suelta(); if (!c || quieta() || document.querySelector("#kdg[open]")) return; const m = vivas.get(c.querySelector(".den.vv") || c); if (!m?.img.src) return; act = c; punto = [0, 0]; cv = document.createElement("canvas"); cv.className = "r3"; m.img.after(cv); const x = cv; para = window.arte.anima(m.k, x, () => punto); setTimeout(() => { if (x.width !== 300) x.classList.add("on"); }, 450);
  }
  const caja = e => e?.closest?.(".tcg:not(.falta):not(.mano),.pic.nue .ma,#mis .con");
  if (matchMedia("(hover:hover)").matches) {
    let esp = 0; document.addEventListener("pointerover", e => { const c = caja(e.target), v = c && (c.matches(".con") ? c.querySelector(":scope>.vv") : c); clearTimeout(esp); if (!v) return suelta(); esp = setTimeout(() => toma(v), 120); });
    document.addEventListener("pointermove", e => { if (!act) return; const r = act.getBoundingClientRect(), x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - .5) * 2)), y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - .5) * 2)); punto = [x, y]; if (act.classList.contains("tcg")) { act.style.setProperty("--ry", x * 14 + "deg"); act.style.setProperty("--rx", -y * 11 + "deg"); act.style.setProperty("--x", 50 + x * 50 + "%"); act.style.setProperty("--y", 50 + y * 50 + "%"); } }, {passive: true});
  } else {
    let esp = 0; addEventListener("scroll", () => { clearTimeout(esp); suelta(); esp = setTimeout(() => { const y = innerHeight / 2; let m = null, d = innerHeight * .3; for (const c of vivas.keys()) { const t = c.closest(".tcg"); if (!t || t.matches(".mano")) continue; const r = t.getBoundingClientRect(), q = Math.abs(r.top + r.height / 2 - y); if (q < d) { d = q; m = t; } } if (m) { toma(m); let k = 0; const b = setInterval(() => { if (act !== m) return clearInterval(b); k += .08; punto = [Math.sin(k), Math.cos(k * .7) * .6]; }, 60); } }, 500); }, {passive: true});
  }
  window.vida = {pon, toma};
})();
