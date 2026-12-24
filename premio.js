// Los premios salen en una ventana con efectos: las monedas de una victoria y los cofres. Aquí solo se muestran; quien los da es el servidor.
(() => {
  "use strict";
  const calma = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
  document.head.insertAdjacentHTML("beforeend", `<style>
#prm{border:0;padding:0;margin:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:radial-gradient(75% 65% at 50% 46%,#5d2f6df2 0,#2c1537f5 55%,#120918fa 100%);color:var(--text);overflow:hidden;--c:#f3b83f}
#prm::backdrop{background:#120918aa}#prm[open]{animation:prma .3s ease-out}@keyframes prma{from{opacity:0}}
#prm canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
#prm .ry{position:absolute;left:50%;top:42%;width:170vmax;height:170vmax;margin:-85vmax;border-radius:50%;opacity:0;transition:opacity .6s;background:repeating-conic-gradient(var(--c) 0 5deg,transparent 5deg 15deg);-webkit-mask:radial-gradient(#000 0,transparent 58%);mask:radial-gradient(#000 0,transparent 58%);animation:prmg 45s linear infinite}.prmb#prm .ry{opacity:.34}
#prm .ry+.ry{animation-direction:reverse;animation-duration:70s;scale:.8}.prmb#prm .ry+.ry{opacity:.2}@keyframes prmg{to{transform:rotate(1turn)}}
#prm .cu{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,2vh,18px);padding:16px;text-align:center;z-index:4}
#prm h2{font:900 clamp(44px,9vmin,92px)/1 "Grenze Gotisch",Grenze,serif;color:var(--gold);margin:0;text-shadow:0 4px 0 #1a0a20,0 0 40px #f3b83f88}#prm p{margin:0;font-size:20px;max-width:46ch}
#prm .bar{justify-content:center;margin:6px 0 0}#prm .bar button{font-size:18px;padding:10px 20px;min-height:48px}
#prm .so{position:absolute;right:14px;top:14px;z-index:5}
.prmb#prm .sal{animation:prms .55s cubic-bezier(.2,1.7,.4,1) both}@keyframes prms{from{opacity:0;transform:scale(.3)}}
#prm .mo{font:900 clamp(70px,17vmin,170px)/.95 "Grenze Gotisch",Grenze,serif;color:#ffe9a8;font-variant-numeric:tabular-nums;text-shadow:0 5px 0 #8a5a10,0 0 60px #ffb02e}#prm .mo small{display:block;font:700 24px/1.2 Grenze,serif;color:var(--gold);text-shadow:none}
#prm .es{position:relative;width:min(330px,74vw,46vh);aspect-ratio:320/270}#prm .es svg.co{width:100%;overflow:visible;display:block}#prm button.es{padding:0;border:0;background:none;min-height:0}
#prm .to{transform-origin:160px 250px}.prmq#prm .to{animation:prml 2.4s ease-in-out infinite}@keyframes prml{0%,60%,100%{transform:none}70%{transform:translateY(-16px) rotate(-3deg)}80%{transform:rotate(3deg)}90%{transform:rotate(-1.5deg)}}
.prmt#prm .to{animation:prmt .1s linear infinite}@keyframes prmt{25%{transform:translate(-5px,1px) rotate(-2deg)}75%{transform:translate(5px,-1px) rotate(2deg)}}
#prm .ta{transform-origin:160px 128px;transition:transform .42s cubic-bezier(.2,1.6,.4,1)}.prmb#prm .ta{transform:translateY(-34px) scaleY(.52)}
#prm .lu{opacity:0;transition:opacity .25s}.prmt#prm .lu{opacity:.6}.prmb#prm .lu{opacity:1}
#prm .ha{position:absolute;left:50%;bottom:44%;width:78%;height:120vh;margin-left:-39%;background:linear-gradient(0deg,var(--c),transparent 80%);clip-path:polygon(18% 100%,82% 100%,100% 0,0 0);opacity:0;transform-origin:50% 100%;transform:scaleY(0);transition:transform .35s,opacity .35s;pointer-events:none}.prmb#prm .ha{opacity:.42;transform:none}
#prm .ob{position:absolute;left:50%;bottom:62%;width:200px;height:272px;margin-left:-100px;perspective:900px;opacity:0;pointer-events:none}
.prmb#prm .ob{opacity:1;animation:prmo .8s cubic-bezier(.2,1.25,.4,1)}@keyframes prmo{from{opacity:0;transform:translateY(240px) scale(.2)}}
#prm .gi{position:absolute;inset:0;transform-style:preserve-3d}.prmb#prm .gi{animation:prmr 1.2s cubic-bezier(.2,.7,.2,1)}@keyframes prmr{from{transform:rotateY(-900deg)}}
#prm .fr{position:absolute;inset:0;border:7px solid #f1e8f5;border-radius:16px;background:#f1e8f5;color:#331a3c;display:grid;grid-template-rows:1fr auto;box-shadow:0 0 50px var(--c)}#prm .fr div{background:radial-gradient(circle,color-mix(in srgb,var(--c) 55%,#331a3c),#331a3c 72%);border-radius:9px;display:grid;place-items:center}#prm .fr svg{width:112px;height:112px}#prm .fr b{font:900 25px/1.1 "Grenze Gotisch",Grenze,serif;padding-top:6px}#prm .fr span{font-size:15px;padding-bottom:6px}
#prm .ab{padding-top:24vh}@media(max-height:640px){#prm .ob{transform-origin:50% 100%;scale:.72}#prm .ab{padding-top:27vh}#prm h2{font-size:38px}}
#prm .fl{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:6}
@media(prefers-reduced-motion:reduce){#prm,#prm *{animation:none!important;transition:none!important}}
</style>`);
  const d = document.createElement("dialog"); d.id = "prm"; d.setAttribute("aria-label", "Premio"); d.innerHTML = '<div class="ry"></div><div class="ry"></div><canvas aria-hidden="true"></canvas><button class="so" data-prs="1"></button><div class="cu"></div><div class="fl"></div>'; document.body.append(d);
  const cu = d.querySelector(".cu"), cv = d.querySelector("canvas"), x = cv.getContext("2d"), so = d.querySelector(".so"), azar = Math.random;

  // ---------- partículas ----------
  let P = [], rueda = 0, W = 0, H = 0, antes = 0, lluvia = 0, col = "#f3b83f";
  const luces = {}, luz = c => luces[c] ||= (() => { const k = document.createElement("canvas"); k.width = k.height = 64; const y = k.getContext("2d"), g = y.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "#fff"); g.addColorStop(.22, c); g.addColorStop(1, c + "00"); y.fillStyle = g; y.fillRect(0, 0, 64, 64); return k; })();
  const talla = () => { const e = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * e; cv.height = H * e; x.setTransform(e, 0, 0, e, 0, 0); };
  function estalla(n, tipo, px, py, f = 1, arriba = 0) { if (calma()) return; for (let i = 0; i < n; i++) { const a = arriba ? -Math.PI / 2 + (azar() - .5) * 1.5 : azar() * 6.283, v = (240 + azar() * 760) * f; P.push({tipo, x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: tipo === "m" ? 1.8 + azar() * 1.4 : .7 + azar() * 1.3, r: tipo === "m" ? 9 + azar() * 11 : 5 + azar() * 17, g: azar() * 6, w: 5 + azar() * 9, c: tipo === "m" ? "" : i % 3 ? col : "#ffffff"}); } gira(); }
  const gira = () => { if (!rueda) { antes = performance.now(); rueda = requestAnimationFrame(cuadro); } };
  function cuadro(t) {
    const dt = Math.min(.04, (t - antes) / 1000); antes = t; x.clearRect(0, 0, W, H);
    if (lluvia > 0) { lluvia -= dt; if (azar() < dt * 38) P.push({tipo: "m", x: azar() * W, y: -24, vx: (azar() - .5) * 60, vy: 120 + azar() * 160, t: 0, d: 4, r: 8 + azar() * 10, g: azar() * 6, w: 4 + azar() * 7}); }
    if (d.classList.contains("prmb") && azar() < dt * 30) P.push({tipo: "c", x: azar() * W, y: H + 10, vx: (azar() - .5) * 40, vy: -60 - azar() * 130, t: 0, d: 3 + azar() * 3, r: 3 + azar() * 7, g: 0, w: 0, c: col, sube: 1});
    P = P.filter(p => (p.t += dt) < p.d && p.y < H + 60);
    for (const p of P) {
      if (!p.sube) { p.vy += (p.tipo === "m" ? 980 : 520) * dt; const f = Math.exp(-dt * (p.tipo === "m" ? .5 : 1.7)); p.vx *= f; p.vy *= f; } p.x += p.vx * dt; p.y += p.vy * dt; p.g += p.w * dt; const q = Math.min(1, (p.d - p.t) * 2.2);
      if (p.tipo === "m") { const k = Math.cos(p.g), an = Math.max(1.5, Math.abs(k) * p.r); x.globalCompositeOperation = "source-over"; x.globalAlpha = q; x.fillStyle = "#8a5a10"; x.beginPath(); x.ellipse(p.x + 2, p.y + 2, an, p.r, 0, 0, 6.3); x.fill(); x.fillStyle = k > .85 ? "#fff0b8" : k > 0 ? "#f3b83f" : "#d99a24"; x.beginPath(); x.ellipse(p.x, p.y, an, p.r, 0, 0, 6.3); x.fill(); if (an > p.r * .5) { x.fillStyle = "#a86a10"; x.beginPath(); x.moveTo(p.x, p.y - p.r * .55); x.lineTo(p.x + an * .5, p.y - p.r * .3); x.quadraticCurveTo(p.x + an * .45, p.y + p.r * .35, p.x, p.y + p.r * .6); x.quadraticCurveTo(p.x - an * .45, p.y + p.r * .35, p.x - an * .5, p.y - p.r * .3); x.fill(); } }
      else { x.globalCompositeOperation = "lighter"; x.globalAlpha = q; const r = p.r * (p.sube ? 1 : 1.6); x.drawImage(luz(p.c), p.x - r, p.y - r, r * 2, r * 2); }
    }
    x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; rueda = d.open && !document.hidden ? requestAnimationFrame(cuadro) : 0; if (!rueda) { P = []; x.clearRect(0, 0, W, H); }
  }
  const fogonazo = (o = .75) => { if (!calma()) d.querySelector(".fl").animate([{opacity: o}, {opacity: 0}], {duration: 480, easing: "ease-out"}); };

  // ---------- sonido: solo suena después de que tocas algo ----------
  let ac = null, mudo = readJson("dota-premio-mudo", 0);
  const rotulo = () => { so.textContent = mudo ? "Sonido apagado" : "Sonido encendido"; so.setAttribute("aria-pressed", !mudo); };
  const nota = (f, t = 0, u = .3, v = .1, tipo = "triangle") => { if (mudo || !navigator.userActivation?.hasBeenActive) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + t; o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(.0008, a + u); o.connect(g).connect(ac.destination); o.start(a); o.stop(a + u); } catch (e) {} };

  // ---------- lo que se enseña ----------
  const COL = {"Común": "#8fc4bd", "Poco común": "#7fb2ec", "Raro": "#5cc0ff", "Muy raro": "#ff7a35", "El más raro": "#b06cff"}, NIV = Object.keys(COL);
  const pon = (c, h, cl) => { col = c; d.style.setProperty("--c", c); d.className = cl; cu.className = "cu"; cu.innerHTML = h; rotulo(); }, espera = t => new Promise(r => setTimeout(r, calma() ? 0 : t));
  const COFRE = '<svg class="co" viewBox="0 0 320 270" aria-hidden="true"><ellipse cx="160" cy="254" rx="142" ry="13" fill="#120918" opacity=".6"/><g class="to"><g class="lu"><path d="M34 132H286L262 88H58Z" fill="var(--c)"/><path d="M70 130H250L236 100H84Z" fill="#fff" opacity=".8"/></g><g stroke="#331a3c" stroke-width="7" stroke-linejoin="round"><path fill="#a8623a" d="M26 128H294L282 246H38Z"/><path fill="#844626" stroke="none" d="M222 128H294L282 246H214Z"/><path d="M26 128H294L282 246H38Z" fill="none"/><path d="M33 172H287M36 210H284" stroke-width="4" opacity=".55"/><path fill="#f3b83f" d="M66 128H98L102 246H74ZM222 128H254L246 246H218Z"/><path fill="#f3b83f" d="M26 128H294V146H28Z"/></g><g class="ta" stroke="#331a3c" stroke-width="7" stroke-linejoin="round"><path fill="#a8623a" d="M22 128Q24 34 100 28H220Q296 34 298 128Z"/><path fill="#cf8857" stroke="none" d="M44 78Q56 42 104 39H214Q240 41 256 54Q180 48 110 54Q66 58 44 78Z"/><path d="M22 128Q24 34 100 28H220Q296 34 298 128Z" fill="none"/><path fill="#f3b83f" d="M66 128Q64 58 88 30H116Q96 60 98 128ZM222 128Q224 60 204 30H232Q256 58 254 128Z"/><path fill="#f3b83f" d="M18 112H302V132H18Z"/></g><g stroke="#331a3c" stroke-width="6"><path fill="#f3b83f" d="M128 108H192V150Q190 178 160 190Q130 178 128 150Z"/><circle cx="160" cy="138" r="10" fill="#331a3c" stroke="none"/><path d="M155 142H165L169 164H151Z" fill="#331a3c" stroke="none"/></g></g></svg>';
  let cola = [], hoy = null, ocupa = 0;
  function abreV() { talla(); if (!d.open) d.showModal(); gira(); }
  function sigue() { hoy = null; ocupa = 0; lluvia = 0; if (cola.length) muestra(cola.shift()); else if (d.open) d.close(); }
  function muestra(p) { hoy = p; ocupa = 0; P = []; abreV(); if (p.k === "cofre") cofre(p); else monedas(p); cu.querySelector(".go2")?.focus(); }
  function cofre(p) {
    pon("#f3b83f", `<h2>${p.demo ? "Así se abre un cofre" : "¡Te ganaste un cofre!"}</h2><p>${p.demo ? "Es una muestra. No gastas ni ganas nada." : p.por}</p><button class="es" data-pra="1" aria-label="Abrir el cofre">${COFRE}</button><div class="bar"><button class="go2" data-pra="1">Abrir el cofre</button></div>`, "prmq");
    nota(392, 0, .3); nota(523, .12, .5); estalla(24, "c", W / 2, H * .52, .7);
  }
  async function destapa(p) {
    if (ocupa) return; ocupa = 1; const O = objetos, ra = O.raro(p.t), n = NIV.indexOf(ra), c = COL[ra]; col = c; d.style.setProperty("--c", c); d.className = "prmt"; cu.querySelector(".bar").style.visibility = "hidden";
    for (let i = 0; i < 6 + n * 2; i++) { nota(120 + i * 20, i * .12, .1, .09, "square"); setTimeout(() => d.className === "prmt" && estalla(5 + n * 2, "c", W / 2, H * .55, .45, 1), i * 120); }
    await espera(760 + n * 260); if (hoy !== p || !d.open) return;
    cu.classList.add("ab"); cu.innerHTML = `<div class="es"><div class="ha"></div>${COFRE}<div class="ob"><div class="gi"><div class="fr"><div>${O.dibO(p.t)}</div><b>${O.nomO(p.t)}</b><span>${ra}</span></div></div></div></div><p role="status">${O.desc(p.t)}</p><div class="bar">${p.demo ? '<button class="go2" data-pra="2">Ver otro</button>' : `<button class="go2" data-prv="1">Ver mis objetos</button>`}<button data-prx="1">${cola.length ? "Siguiente premio" : "Cerrar"}</button></div>`;
    d.className = "prmb"; fogonazo(.5 + n * .1); estalla(90 + n * 60, "c", W / 2, H * .5, 1.1, 1); estalla(18 + n * 14, "m", W / 2, H * .5, 1, 1); if (n > 1) setTimeout(() => hoy === p && estalla(120, "c", W / 2, H * .34, 1.2), 520); if (n > 2) lluvia = 3;
    [523, 659, 784, 1047, 1319, 1568].slice(0, 3 + n).forEach((f, i) => nota(f, .06 + i * .1, .6)); ocupa = 0; cu.querySelector(".go2")?.focus();
  }
  function monedas(p) {
    pon("#f3b83f", `<h2 class="sal">${p.copa ? "¡Premio del campeonato!" : p.g ? "¡Victoria!" : "Bien jugado"}</h2>${p.txt ? `<p class="sal">${p.txt}</p>` : ""}${p.n ? `<div class="mo sal"><span aria-hidden="true">+0</span><small>ESCUDO</small></div><p>${p.copa ? "Ya está en tu wallet." : "Se suma a lo que tienes por cobrar."}</p>` : ""}<div class="bar">${p.mid ? '<button class="go2" data-prt="1">Ver mi tarjeta</button>' : ""}<button ${p.mid ? "" : 'class="go2"'} data-prx="1">${cola.length ? "Siguiente premio" : "Cerrar"}</button></div>`, "prmb");
    fogonazo(p.g ? .55 : .25); estalla(p.g ? 140 : 50, "c", W / 2, H * .42, 1.2); if (p.n) { estalla(p.g ? 46 : 14, "m", W / 2, H * .6, 1.15, 1); if (p.g) lluvia = 2.6; }
    (p.g ? [392, 523, 659, 784, 1047] : [392, 494]).forEach((f, i) => nota(f, i * .11, .55));
    const s = cu.querySelector(".mo span"); if (!s) return; const t0 = performance.now(), dura = calma() ? 1 : 1300; let u = 0;
    const cuenta = t => { if (hoy !== p || !d.open) return; const k = Math.min(1, Math.max(0, (t - t0 - 350) / dura)), v = Math.round(p.n * (1 - (1 - k) ** 3)); if (v !== u) { u = v; s.textContent = "+" + v.toLocaleString("es"); if (v % 3 === 0) nota(1100 + k * 700, 0, .06, .03); } if (k < 1) requestAnimationFrame(cuenta); else { s.textContent = "+" + p.n.toLocaleString("es"); estalla(40, "c", W / 2, H * .5, .8); } };
    requestAnimationFrame(cuenta);
  }

  // ---------- cuándo sale ----------
  const V = "dota-premios", num = v => Number.isFinite(v);
  function busca() {
    const id = window.perfil?.mio?.() ? yo?.id : 0; if (!id || !data || !window.objetos) return [];
    const a = Date.now() / 1000, E = readJson("dota-escudo", {}), g = readJson(V, {}), v = g.id === id ? g : {id, m: 0, c: 0, h: 0}, l = [];
    const m = data.players.find(p => p.id === id)?.rec?.[0], fin = m ? m.start_time + (m.duration || 0) : 0;
    if (m && fin > a - 10800 && v.m !== m.match_id) {
      const j = E.jugadores?.[id], u = (Array.isArray(j?.ult) ? j.ult : []).find(u => u?.id === m.match_id), gana = won(m), n = Number.isInteger(u?.n) ? u.n : 0, cuenta = [0, 7].includes(m.lobby_type) && m.duration >= 900;
      // Si la moneda todavía no llegó, se espera hasta 40 minutos para enseñar todo junto.
      if (u || !j || !cuenta || fin < a - 2400) { v.m = m.match_id; if (gana || n > 0) l.push({k: "monedas", g: gana ? 1 : 0, n: Math.max(0, n), mid: m.match_id, id, txt: `${esc(heroName(m.hero_id))}, ${kdaText(m)}`}); }
    }
    let x0 = 0; const inv = (Array.isArray(E.inv) ? E.inv : []).filter(o => Array.isArray(o) && Number.isInteger(o[0]) && +o[2] === id && o[0] > v.c && objetos.nomO(o[1]) && num(o[5])).sort((p, q) => p[0] - q[0]), hist = Array.isArray(E.historial) ? E.historial : [];
    // Lo comprado en el Mercado no es un cofre.
    const cof = inv.filter(o => o[5] > a - 12096e2 && !hist.some(h => h?.item === "venta" && h.o === o[1] && +h.de === id && h.t > o[5]));
    if (inv.length) v.c = inv.at(-1)[0]; cof.slice(-3).forEach(o => l.push({k: "cofre", t: o[1], por: ({semana: "Por jugar tus partidas de la semana.", suscripcion: "Por tu suscripción."})[o[6]] || "Por tus victorias."}));
    for (const h of hist) if (h?.item === "copa" && +h.a === id && num(h.t) && h.t > (v.h || a - 6048e2) && h.n > 0) { l.unshift({k: "monedas", copa: 1, g: 1, n: h.n, txt: ""}); x0 = Math.max(x0, h.t); } if (x0) v.h = x0;
    if (l.length || v.m !== g.m || v.c !== g.c || g.id !== id) keep(V, v); return l;
  }
  const libre = () => !document.hidden && !document.querySelector("dialog[open]") && !document.fullscreenElement && !document.activeElement?.matches?.("input,select,textarea,[contenteditable]");
  function mira() { if (!libre()) return; const l = busca(); if (l.length) { cola.push(...l); muestra(cola.shift()); } }
  so.onclick = () => { mudo = mudo ? 0 : 1; keep("dota-premio-mudo", mudo); rotulo(); nota(784); };
  document.addEventListener("click", e => {
    const b = e.target.closest?.("button")?.dataset; if (!b) return;
    if (b.prm) { const t = Object.entries(readJson("dota-escudo", {}).mercado?.cofre || {}).filter(([k, p]) => objetos.nomO(k) && p > 0); let n = azar() * t.reduce((a, [, p]) => a + p, 0); muestra({k: "cofre", demo: 1, t: (t.find(([, p]) => (n -= p) < 0) || t[0] || ["hex"])[0]}); }
    if (!hoy) return; const p = hoy;
    if (b.pra === "1") destapa(p);
    if (b.pra === "2") { const t = Object.keys(readJson("dota-escudo", {}).mercado?.cofre || {}).filter(k => objetos.nomO(k) && k !== p.t); muestra({...p, t: t[Math.floor(azar() * t.length)] || p.t}); }
    if (b.prx) sigue();
    if (b.prv) { cola = []; sigue(); document.querySelector('#tabs [data-v="mercado"]')?.click(); }
    if (b.prt) { const c = cola; cola = []; sigue(); cola = c; tarjeta.abre(p.id, p.mid); }
  });
  d.addEventListener("close", () => { hoy = null; P = []; if (cola.length) setTimeout(() => { if (cola.length && libre()) muestra(cola.shift()); }, 600); });
  document.getElementById("tj")?.addEventListener("close", () => setTimeout(() => { if (cola.length && libre()) muestra(cola.shift()); }, 400));
  addEventListener("resize", () => d.open && talla()); document.addEventListener("visibilitychange", () => { if (!document.hidden && d.open) gira(); });
  window.premio = {muestra, mira}; setInterval(mira, 4000);
})();
