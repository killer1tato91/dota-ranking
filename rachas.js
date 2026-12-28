// Los efectos de las rachas: fuego que crece con las victorias; con las derrotas, hielo, grietas y, desde la séptima, la fila rota y las cucarachas.
(() => {
  "use strict";
  if (!window.fondos) return;
  const T = (es, en) => window.idioma?.en ? en : es, R = Math.random, TAU = Math.PI * 2, quieta = () => /quieto|pausa/.test(document.documentElement.className), azar = s => () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 1; s = Math.imul(s ^ s >>> 13, 3266489917); return ((s ^= s >>> 16) >>> 0) / 4294967296; };
  document.head.insertAdjacentHTML("beforeend", `<style>
.efx canvas[data-fdo]{z-index:0;opacity:1;transition:none}
.fuego>summary .efx,.fuego .face .efx{overflow:visible}.fuego .efx canvas{inset:auto 0 0 0;border-radius:0 0 12px 12px}.fuego.r5 .efx canvas{height:calc(100% + 18px)}.fuego.r7 .efx canvas{height:calc(100% + 34px)}
.fuego.r5:not(.c){box-shadow:0 0 0 1.5px #ff9a3c,0 0 24px #ff6a1f88}.fuego.r7:not(.c){margin-top:26px;box-shadow:0 0 0 1.5px #8fb4ff,0 0 30px #5a6bff99;background:linear-gradient(90deg,#1a1240,#2a1650)}.fuego.r7 .rch{background:linear-gradient(90deg,#7fb0ff,#d9c6ff);color:#120a33}.c.fuego.r7{box-shadow:0 0 26px #6f7bff}.c.fuego.r5{box-shadow:0 0 22px #ff8a2f}
.fuego summary,.hielo summary{text-shadow:0 1px 2px #000,0 0 7px #000,0 0 3px #000}
.c .face .efx{z-index:2}.plg{position:absolute!important;inset:0;pointer-events:none;z-index:3!important;border-radius:inherit}.plg canvas,.gri{position:absolute;inset:0;width:100%;height:100%}
.gri{pointer-events:none;border-radius:inherit}.hielo summary>.gri{position:absolute!important;z-index:0!important}.c .face>.gri{z-index:2;position:absolute}
.hielo.r7:not(.c){background:linear-gradient(90deg,#2a1d22,#1f1519 70%);transform-origin:12px 10px;animation:cuelga 3.4s ease-in-out infinite alternate;margin-bottom:28px;mask:radial-gradient(circle 13px at calc(100% - 3px) 72%,#0000 96%,#000) intersect,radial-gradient(circle 10px at calc(100% - 15px) 100%,#0000 96%,#000) intersect,radial-gradient(circle 15px at 83% calc(100% + 4px),#0000 96%,#000) intersect,radial-gradient(circle 9px at calc(83% + 19px) 100%,#0000 96%,#000) intersect,radial-gradient(circle 12px at 64% -3px,#0000 96%,#000) intersect,radial-gradient(circle 8px at calc(64% - 15px) 0,#0000 96%,#000)}
.hielo.r7[open]:not(.c){animation:none}@keyframes cuelga{from{transform:rotate(.35deg)}to{transform:rotate(.85deg)}}.c.hielo.r7{transform-origin:16% 0;animation:cuelgac 2.8s ease-in-out infinite alternate}@keyframes cuelgac{from{transform:rotate(2deg)}to{transform:rotate(6deg)}}.c.hielo.r7 .face{filter:sepia(.5) saturate(.7) brightness(.8)}
.hielo.r7 .rch{background:#c94a35;color:#fff}.hielo.r7 .rch svg{display:none}
.sello{position:absolute!important;right:clamp(84px,17%,330px);top:50%;z-index:4!important;pointer-events:none;font:900 clamp(20px,2.4vw,34px)/1 "Grenze Gotisch",Grenze,serif;color:#ff4a38;border:3px double #ff4a38;border-radius:6px;padding:3px 12px 5px;transform:translateY(-50%) rotate(-9deg);background:#1a0709b8;text-shadow:none!important;animation:sella .5s cubic-bezier(.2,1.6,.4,1) backwards;font-style:normal;white-space:nowrap}@keyframes sella{from{transform:translateY(-50%) rotate(14deg) scale(3);opacity:0}}
.c .sello{right:auto;left:50%;top:50%;font-size:22px;background:#1a0709d0;opacity:1;mix-blend-mode:normal;transform:translate(-50%,-50%) rotate(-14deg);animation:none}
@media(max-width:700px){summary .sello{right:64px;font-size:17px;padding:2px 7px;opacity:.6}.hielo.r7:not(.c){margin-bottom:12px}}
html.quieto .hielo.r7{animation:none!important}
</style>`);
  // ---------- grietas, moscas y cucarachas ----------
  const vivos = new Map(), ojo = new IntersectionObserver(l => l.forEach(x => { const m = vivos.get(x.target); if (m) m.ve = x.isIntersecting; }));
  function grieta(g, a, w, h, x, y, fu) {
    const n = 9 + (a() * 4 | 0), l = []; for (let i = 0; i < n; i++) { let an = i / n * TAU + a() * .5, X = x, Y = y; const p = [[X, Y]], lar = fu * (.5 + a()); for (let k = 0; k < 7; k++) { an += (a() - .5) * .8; X += Math.cos(an) * lar / 7; Y += Math.sin(an) * lar / 7 * .8; p.push([X, Y]); if (a() < .3) l.push([[X, Y], [X + Math.cos(an + 1) * lar * .16, Y + Math.sin(an + 1) * lar * .16]]); } l.push(p); }
    // Aros de vidrio roto alrededor del golpe
    for (const r of [.16, .34]) { const p = []; for (let i = 0; i <= n; i++) { const an = i / n * TAU, q = fu * r * (.7 + a() * .6); p.push([x + Math.cos(an) * q, y + Math.sin(an) * q * .8]); } l.push(p); }
    for (const [c, an, dx] of [["#000000c0", w < 260 ? 1.4 : 2.4, 0], ["#e8f6ffb0", w < 260 ? .5 : .9, 1]]) { g.strokeStyle = c; g.lineWidth = an; g.lineJoin = "round"; for (const p of l) { g.beginPath(); p.forEach(([X, Y], i) => i ? g.lineTo(X + dx, Y + dx) : g.moveTo(X + dx, Y + dx)); g.stroke(); } }
    g.fillStyle = "#07030b"; for (let i = 0; i < 3; i++) { const an = a() * TAU, q = fu * .1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * q, y + Math.sin(an) * q); g.lineTo(x + Math.cos(an + .7) * q * 1.3, y + Math.sin(an + .7) * q * 1.3); g.fill(); }
  }
  function cucaracha(g, b, t) {
    const z = b.z, v = b.q > 0 ? 0 : 1, m = t * (b.hu > 0 ? 34 : 17) * v; g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.scale(z, z);
    g.fillStyle = "#0007"; g.beginPath(); g.ellipse(-1, 3, 12, 5.4, 0, 0, TAU); g.fill();
    g.strokeStyle = "#3a1a0a"; g.lineWidth = 1.3; g.lineCap = "round"; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const k = Math.sin(m + i * 2.1 + (s > 0 ? Math.PI : 0)) * 2.8, x = 5 - i * 4.4; g.beginPath(); g.moveTo(x, s * 3); g.lineTo(x + (1 - i) * 3 + k * .5, s * 7.4); g.lineTo(x + (1 - i) * 5.4 + k, s * 11); g.stroke(); }
    g.lineWidth = .8; for (const s of [-1, 1]) { const k = Math.sin(t * 6 + s + b.f) * 3; g.beginPath(); g.moveTo(10, s * 1.4); g.quadraticCurveTo(16, s * 5 + k * .4, 22, s * 6 + k); g.stroke(); }
    const c = g.createLinearGradient(0, -6, 0, 6); c.addColorStop(0, "#c8793a"); c.addColorStop(.35, "#8a4216"); c.addColorStop(1, "#3c1706"); g.fillStyle = c; g.beginPath(); g.ellipse(-2, 0, 11, 5.4, 0, 0, TAU); g.fill(); g.strokeStyle = "#2a0f04"; g.lineWidth = .7; g.beginPath(); g.moveTo(5, 0); g.lineTo(-12, 0); g.stroke(); for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(-3 - i * 2.6, 0, 1.4, 4.6, 0, -1.4, 1.4); g.stroke(); }
    g.fillStyle = "#6a2e0e"; g.beginPath(); g.ellipse(7, 0, 3.6, 4.4, 0, 0, TAU); g.fill(); g.fillStyle = "#2a0f04"; g.beginPath(); g.ellipse(10, 0, 2.2, 2.8, 0, 0, TAU); g.fill(); g.fillStyle = "#ffffff70"; g.beginPath(); g.ellipse(-1, -2.4, 6, 1, 0, 0, TAU); g.fill(); g.restore();
  }
  function paso(m, d, t, w, h) {
    const g = m.g; g.clearRect(0, 0, w, h);
    for (const b of m.b) {
      if (b.hu > 0) b.hu -= d; if (m.raton && Math.hypot(b.x - m.raton[0], b.y - m.raton[1]) < 90) { b.hu = 1.1; b.q = 0; b.a = Math.atan2(b.y - m.raton[1], b.x - m.raton[0]) + (R() - .5); b.dx = b.x + Math.cos(b.a) * 260; b.dy = R() * h; }
      if (b.q > 0) { b.q -= d; if (b.co && R() < d * 9) m.mi.push({x: b.x + Math.cos(b.a) * 10 * b.z, y: b.y + Math.sin(b.a) * 10 * b.z, vx: (R() - .5) * 40, vy: -20 - R() * 30, l: .7}); if (b.q <= 0) { const ir = R() < .55 && m.co.length; const o = ir ? m.co[R() * m.co.length | 0] : [R() * w, 6 + R() * (h - 12)]; b.dx = o[0]; b.dy = o[1]; b.co = ir; } }
      else { const an = Math.atan2(b.dy - b.y, b.dx - b.x), di = Math.atan2(Math.sin(an - b.a), Math.cos(an - b.a)), ve = (b.hu > 0 ? 260 : b.v) * d; b.a += Math.max(-6 * d, Math.min(6 * d, di)) + Math.sin(t * 5 + b.f) * .5 * d; b.x += Math.cos(b.a) * ve; b.y += Math.sin(b.a) * ve; b.y = Math.max(4, Math.min(h - 4, b.y)); if (b.x < -30) b.x = w + 20; if (b.x > w + 30) b.x = -20; if (Math.hypot(b.dx - b.x, b.dy - b.y) < 12) b.q = b.co ? 2 + R() * 3 : .3 + R() * 1.4; }
      cucaracha(g, b, b.q > 0 && b.co ? t + Math.sin(t * 24) * .03 : t);
    }
    m.mi = m.mi.filter(p => { p.l -= d; p.vy += 190 * d; p.x += p.vx * d; p.y += p.vy * d; g.fillStyle = "#b98a5a"; g.globalAlpha = Math.max(0, p.l); g.fillRect(p.x, p.y, 2, 2); g.globalAlpha = 1; return p.l > 0; });
    for (const f of m.fl) { const x = w * f.x + Math.sin(t * f.a + f.f) * 60 + Math.sin(t * f.a * 2.7) * 18, y = h * .45 + Math.cos(t * f.a * 1.6 + f.f) * h * .34; g.fillStyle = "#dfeaf599"; const al = Math.abs(Math.sin(t * 60)) * 3 + 1.5; g.beginPath(); g.ellipse(x - 2.4, y - 2.4, 3, al * .6, -.6, 0, TAU); g.ellipse(x + 2.4, y - 2.4, 3, al * .6, .6, 0, TAU); g.fill(); g.fillStyle = "#0b0b0d"; g.beginPath(); g.ellipse(x, y, 2.6, 2.1, 0, 0, TAU); g.fill(); }
  }
  let antes = 0;
  (function ciclo(a) {
    requestAnimationFrame(ciclo); if (document.hidden || a - antes < 32) return; const d = Math.min(.08, (a - antes) / 1000), t = a / 1000; antes = a;
    for (const [c, m] of vivos) {
      if (!c.isConnected) { ojo.unobserve(c); vivos.delete(c); continue; } if (!m.ve) continue; const w = c.clientWidth, h = c.clientHeight; if (!w || !h || quieta() && m.w === w) continue;
      if (m.w !== w || m.h !== h) {
        c.width = m.w = w; c.height = m.h = h; const x = azar(m.id * 7 + m.n), f = m.fijo; f.width = w; f.height = h; const q = f.getContext("2d"), ch = w < 260;
        grieta(q, x, w, h, w * (ch ? .62 : .7), h * .45, ch ? 40 : 130); if (m.n >= 7) { grieta(q, x, w, h, w * (ch ? .25 : .38), h * .7, ch ? 34 : 105); if (!ch) grieta(q, x, w, h, w * .93, h * .3, 90); }
        m.co = [[w - 14, h * .72], [w * .83, h - 12], [w * .64, 12]]; m.fl = Array.from({length: m.n >= 7 ? 3 : 2}, (_, i) => ({x: .3 + i * .22, a: 1.3 + i * .37, f: i * 2})); const nb = m.n < 7 ? 0 : Math.min(ch ? 3 : 8, m.n - 3 + (ch ? -2 : 0)); m.mi = [];
        m.b = Array.from({length: nb}, (_, i) => { const o = m.co[i % 3], ir = i < 3; return {x: R() * w, y: R() * h, a: R() * TAU, z: (ch ? .75 : .95) + R() * .35, v: 34 + R() * 42, f: R() * 9, q: ir ? .1 : 0, dx: ir ? o[0] : R() * w, dy: ir ? o[1] : R() * h, co: ir, hu: 0}; });
      }
      paso(m, d, t, w, h);
    }
  })(0);
  document.addEventListener("pointermove", e => { for (const [c, m] of vivos) { if (!m.b?.length || !m.ve) continue; const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; m.raton = x > -40 && y > -40 && x < r.width + 40 && y < r.height + 40 ? [x, y] : null; } }, {passive: true});
  // ---------- en la lista y en las cartas ----------
  const lista0 = drawList; drawList = function () {
    lista0(); document.querySelectorAll("#list [data-racha]").forEach(el => {
      const r = +el.dataset.racha, n = Math.abs(r), carta = !el.matches("details"), don = el.querySelector(carta ? ".face" : "summary"), e = don?.querySelector(".efx"); if (!e || e.firstChild) return; const id = +(el.dataset.id || el.querySelector("[data-card]")?.dataset.card) || 1;
      if (r > 0) { e.innerHTML = `<canvas data-fdo="llamas" data-vi="${n >= 7 ? 2.95 : n >= 5 ? .92 : n >= 3 ? .62 : .4}"></canvas>`; return; }
      e.innerHTML = `<canvas data-fdo="helada" data-vi="${n >= 7 ? .5 : n >= 5 ? 1 : n >= 3 ? .72 : .45}"></canvas>`; if (n < 5) return;
      const p = document.createElement("span"); p.className = "plg"; p.setAttribute("aria-hidden", "true"); const c = document.createElement("canvas"), gr = document.createElement("canvas"); gr.className = "gri"; gr.setAttribute("aria-hidden", "true"); e.after(gr); p.append(c); don.append(p); vivos.set(c, {fijo: gr, g: c.getContext("2d"), n, id, ve: false, b: []}); ojo.observe(c);
      if (n >= 7) don.insertAdjacentHTML("beforeend", `<em class="sello" data-es="1" aria-hidden="true">${n >= 10 ? T("Manco legendario", "Legendary feeder") : n >= 8 ? T("Manco certificado", "Certified feeder") : T("Manco", "Feeder")}</em>`);
    });
  };
  if (data) draw();
})();
