// Los premios salen en una ventana con efectos: las monedas de una victoria y los cofres. Aquí solo se muestran; quien los da es el servidor.
(() => {
  "use strict";
  const calma = () => document.documentElement.classList.contains("quieto");
  document.head.insertAdjacentHTML("beforeend", `<style>
#prm{border:0;padding:0;margin:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:#08050cfa;color:var(--text);overflow:hidden;--c:#e0b050}
#prm::backdrop{background:#08050c99}#prm[open]{animation:prma .35s ease-out}@keyframes prma{from{opacity:0}}
#prm .fo{position:absolute;inset:-12%;background-size:cover;background-position:50% 25%;filter:blur(38px) saturate(.75);opacity:0;transition:opacity 1.4s;-webkit-mask:radial-gradient(60% 62% at 50% 46%,#000,transparent);mask:radial-gradient(60% 62% at 50% 46%,#000,transparent)}.prmb#prm .fo{opacity:.34;animation:prmd 14s ease-out both}@keyframes prmd{from{transform:scale(1.14)}}
#prm canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
#prm .cu{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(18px,3.4vh,34px);padding:16px;text-align:center;z-index:4}
#prm h2{font:900 clamp(52px,8.4vmin,98px)/1.12 "Grenze Gotisch",Grenze,serif;margin:0;padding:0 .06em;color:#e0b050;background:linear-gradient(100deg,transparent 42%,#fffbe8 50%,transparent 58%) 130% 0/260% 100% no-repeat,linear-gradient(180deg,#fff1c4 8%,#e0b050 48%,#94611c 92%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 2px 14px #000)}.prmb#prm h2{animation:prmh 1.5s .55s ease-in-out both}@keyframes prmh{from{background-position:130% 0,0 0}to{background-position:-60% 0,0 0}}#prm .tq{font-size:clamp(32px,5vmin,50px)}
#prm p{margin:0;font-size:19px;max-width:46ch;color:#cfc3d6}#prm .bar{justify-content:center;margin:0}#prm .bar button{font-size:17px;padding:9px 22px;min-height:46px}
#prm .so{position:absolute;right:16px;top:16px;z-index:5;background:none;border-color:#ffffff2e;color:#cfc3d6;font-weight:500;font-size:14px}
#prm .ba{position:relative;width:100vw;padding:clamp(22px,4vh,40px) 16px;display:flex;gap:clamp(20px,4vw,56px);align-items:center;justify-content:center;background:linear-gradient(90deg,transparent,#0b0710e6 22%,#0b0710e6 78%,transparent)}
#prm .ba::before,#prm .ba::after{content:"";position:absolute;left:0;right:0;height:1px;background:linear-gradient(90deg,transparent,var(--c) 30%,#fff3cf 50%,var(--c) 70%,transparent);animation:prml .9s cubic-bezier(.16,1,.3,1) both}#prm .ba::before{top:0}#prm .ba::after{bottom:0}@keyframes prml{from{transform:scaleX(0);opacity:0}}
#prm .re{width:clamp(150px,21vw,300px);aspect-ratio:8/5;object-fit:cover;border:1px solid #e0b05066;box-shadow:0 18px 50px #000;animation:prmi .8s .15s cubic-bezier(.16,1,.3,1) both}@keyframes prmi{from{opacity:0;transform:translateX(-46px)}}
#prm .tx{display:grid;gap:8px;justify-items:start;text-align:left;animation:prmj .8s .28s cubic-bezier(.16,1,.3,1) both}@keyframes prmj{from{opacity:0;transform:translateX(46px)}}
#prm .mo{display:flex;align-items:center;gap:14px;margin-top:8px;padding-top:14px;border-top:1px solid #ffffff1f;font:700 clamp(32px,4.6vmin,50px)/1 Grenze,serif;color:#fff1c4;font-variant-numeric:tabular-nums}#prm .mo svg{width:46px;height:46px}#prm .mo small{font:500 18px/1.2 Grenze,serif;color:#cfc3d6}
#prm .fi{animation:prma .5s 1s both}
#prm .es{position:relative;width:min(340px,70vw,42vh);aspect-ratio:320/250}#prm .es svg.co{width:100%;overflow:visible;display:block}#prm button.es{padding:0;border:0;background:none;min-height:0}#prm button.es:hover .lu{opacity:.9}
#prm .lu{opacity:.35;transition:opacity .4s}.prmq#prm .lu{animation:prmk 2.6s ease-in-out infinite}@keyframes prmk{50%{opacity:.95}}.prmt#prm .lu,.prmb#prm .lu{opacity:1}
.prmt#prm .to{animation:prmt .09s linear infinite}@keyframes prmt{25%{transform:translateX(-1.6px)}75%{transform:translateX(1.6px)}}
#prm .ta{transform-origin:160px 112px;transition:transform .7s cubic-bezier(.16,1,.3,1)}.prmb#prm .ta{transform:translateY(-20px) scaleY(.42)}
#prm .ha{position:absolute;left:50%;bottom:52%;width:96%;height:110vh;margin-left:-48%;background:linear-gradient(0deg,var(--c),transparent 72%);clip-path:polygon(24% 100%,76% 100%,100% 0,0 0);filter:blur(10px);opacity:0;transform-origin:50% 100%;transform:scaleX(.2);transition:transform .9s cubic-bezier(.16,1,.3,1),opacity .6s;pointer-events:none}.prmb#prm .ha{opacity:.3;transform:none}
#prm .ob{position:absolute;left:50%;bottom:58%;width:206px;margin-left:-103px;opacity:0;pointer-events:none}.prmb#prm .ob{opacity:1;perspective:1000px}.prmb#prm .fr{animation:prmo 1.35s .22s cubic-bezier(.16,1,.3,1) both}@keyframes prmo{from{opacity:0;transform:translateY(230px) rotateY(-540deg) scale(.4)}30%{opacity:1}}
#prm canvas.c3{z-index:2}#prm:has(.d3){background:radial-gradient(60% 46% at 50% 62%,color-mix(in srgb,var(--c) 20%,#2a1440) 0,#160a22 55%,#08050c 100%)}#prm .es.d3 svg.co{visibility:hidden}#prm .es.d3~.fi,#prm .d3 .ob{position:relative}#prm .es.d3 .ob{position:absolute;bottom:66%}#prm .es.d3 .ha{display:none}
#prm .fr{position:relative;border-radius:14px}#prm .fr::before{content:"";position:absolute;inset:0;border-radius:inherit;overflow:hidden;background:linear-gradient(115deg,transparent 40%,#ffffff4d 50%,transparent 60%) 220% 0/260% 100% no-repeat;animation:prmg 3.6s 1.5s ease-in-out infinite;pointer-events:none;z-index:2}@keyframes prmg{to{background-position:-120% 0}}#prm .fr em{position:absolute;right:-12px;top:-12px;z-index:3;min-width:42px;height:42px;padding:0 10px;display:grid;place-items:center;border-radius:21px;background:var(--c);color:#150c1c;font:900 22px/1 Grenze,serif;box-shadow:0 4px 12px #000a}
#prm .fr{background:linear-gradient(180deg,#1d1526,#0e0914);border:1px solid var(--c);box-shadow:0 0 0 4px #0e0914,0 0 0 5px color-mix(in srgb,var(--c) 45%,transparent),0 24px 60px #000,0 0 70px color-mix(in srgb,var(--c) 35%,transparent);display:grid;text-align:center;padding:10px 10px 14px}#prm .fr div{height:168px;display:grid;place-items:center;background:radial-gradient(closest-side,color-mix(in srgb,var(--c) 42%,transparent),transparent)}#prm .fr svg{width:112px;height:112px;filter:drop-shadow(0 8px 14px #000)}#prm .fr b{font:900 27px/1.1 "Grenze Gotisch",Grenze,serif;color:#fff1c4}#prm .fr span{font-size:16px;color:var(--c)}
#prm .ab{padding-top:26vh}
#prm .fl{position:absolute;left:0;right:0;top:50%;height:2px;margin-top:-1px;background:linear-gradient(90deg,transparent,#fff,transparent);box-shadow:0 0 60px 14px var(--c);opacity:0;pointer-events:none;z-index:6}
@media(max-width:700px){#prm .ba{flex-direction:column;gap:18px}#prm .re{width:min(260px,70vw)}#prm .tx{justify-items:center;text-align:center}}@media(max-height:640px){#prm .ob{transform-origin:50% 100%;scale:.72}#prm .ab{padding-top:30vh}}
html.quieto :is(#prm,#prm *,#prm *::before,#prm *::after){animation:none!important;transition:none!important}
</style>`);
  const d = document.createElement("dialog"); d.id = "prm"; d.setAttribute("aria-label", "Premio"); d.innerHTML = '<div class="fo"></div><canvas class="c3" aria-hidden="true"></canvas><canvas class="br" aria-hidden="true"></canvas><button class="so" data-prs="1"></button><div class="cu"></div><div class="fl"></div>'; document.body.append(d);
  const cu = d.querySelector(".cu"), cv = d.querySelector("canvas.br"), c3 = d.querySelector("canvas.c3"), x = cv.getContext("2d"), so = d.querySelector(".so"), azar = Math.random;

  // ---------- brasas: pocas, pequeñas y lentas ----------
  let P = [], rueda = 0, W = 0, H = 0, antes = 0, col = "#e0b050";
  const luces = {}, luz = c => luces[c] ||= (() => { const k = document.createElement("canvas"); k.width = k.height = 32; const y = k.getContext("2d"), g = y.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, "#fff"); g.addColorStop(.2, c); g.addColorStop(1, c + "00"); y.fillStyle = g; y.fillRect(0, 0, 32, 32); return k; })();
  const talla = () => { const e = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * e; cv.height = H * e; x.setTransform(e, 0, 0, e, 0, 0); };
  const brasa = (px, py, vx, vy, t) => P.push({x: px, y: py, vx, vy, t: 0, d: t, r: .8 + azar() ** 3 * 2.2, f: azar() * 6});
  function sube(n, ancho = .16, py = H * .5) { if (calma()) return; for (let i = 0; i < n; i++) brasa(W / 2 + (azar() - .5) * W * ancho, py, (azar() - .5) * 150, -50 - azar() * 250, 1.4 + azar() * 2.2); gira(); }
  const gira = () => { if (!rueda) { antes = performance.now(); rueda = requestAnimationFrame(cuadro); } };
  function cuadro(t) {
    const dt = Math.min(.04, (t - antes) / 1000); antes = t; x.clearRect(0, 0, W, H); x.globalCompositeOperation = "lighter";
    if (d.classList.contains("prmb") && !calma() && azar() < dt * 9) brasa(azar() * W, H + 6, (azar() - .5) * 24, -28 - azar() * 60, 6 + azar() * 6);
    P = P.filter(p => (p.t += dt) < p.d);
    for (const p of P) { p.vx += Math.sin(p.t * 2 + p.f) * 14 * dt; p.vx *= 1 - .5 * dt; p.vy *= 1 - .45 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const q = Math.min(1, p.t * 4, (p.d - p.t) * 1.2); x.globalAlpha = q * (.55 + .35 * Math.sin(p.t * 7 + p.f)); const r = p.r * 2.4; x.drawImage(luz(col), p.x - r, p.y - r, r * 2, r * 2); }
    x.globalAlpha = 1; rueda = d.open && !document.hidden ? requestAnimationFrame(cuadro) : 0; if (!rueda) { P = []; x.clearRect(0, 0, W, H); }
  }
  // Un destello fino que cruza la pantalla.
  const destello = () => { if (!calma()) d.querySelector(".fl").animate([{opacity: 0, transform: "scaleX(.05)"}, {opacity: .95, transform: "scaleX(.7)", offset: .25}, {opacity: 0, transform: "scaleX(1.2)"}], {duration: 900, easing: "cubic-bezier(.16,1,.3,1)"}); };

  // ---------- sonido: solo suena después de que tocas algo ----------
  let ac = null, mudo = readJson("dota-premio-mudo", 0);
  const rotulo = () => { so.textContent = mudo ? "Sonido apagado" : "Sonido encendido"; so.setAttribute("aria-pressed", !mudo); };
  const nota = (f, t = 0, u = .3, v = .1, tipo = "triangle") => { if (mudo || !navigator.userActivation?.hasBeenActive) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + t; o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(.0008, a + u); o.connect(g).connect(ac.destination); o.start(a); o.stop(a + u); } catch (e) {} };

  // ---------- lo que se enseña ----------
  const COL = {"Común": "#8fc4bd", "Poco común": "#7fb2ec", "Raro": "#5cc0ff", "Muy raro": "#ff7a35", "El más raro": "#b06cff", "Leyenda": "#ffb52e"}, NIV = Object.keys(COL);
  const pon = (c, h, cl) => { col = c; d.style.setProperty("--c", c); d.className = cl; cu.className = "cu"; cu.innerHTML = h; rotulo(); }, espera = t => new Promise(r => setTimeout(r, calma() ? 0 : t));
  const COFRE = '<svg class="co" viewBox="0 0 320 250" aria-hidden="true"><defs><linearGradient id="pm1" x2="0" y2="1"><stop stop-color="#4a3552"/><stop offset="1" stop-color="#1c1223"/></linearGradient><linearGradient id="pm2" x2="0" y2="1"><stop stop-color="#f6dc98"/><stop offset=".45" stop-color="#c08a36"/><stop offset="1" stop-color="#6b4416"/></linearGradient><linearGradient id="pm3" x2="0" y2="1"><stop stop-color="#6a4d74"/><stop offset="1" stop-color="#2a1b33"/></linearGradient><filter id="pmf" x="-40%" y="-200%" width="180%" height="500%"><feGaussianBlur stdDeviation="9"/></filter></defs><ellipse cx="160" cy="236" rx="150" ry="10" fill="#000" opacity=".55"/><g class="to"><path d="M34 118H286L276 230H44Z" fill="url(#pm1)"/><path d="M38 160H282M41 196H279" stroke="#000" stroke-opacity=".35" stroke-width="2"/><path d="M64 118H90L93 230H71ZM230 118H256L249 230H227Z" fill="url(#pm2)"/><path d="M34 118H286L285 131H35Z" fill="url(#pm2)"/><path d="M42 219H278L276 230H44Z" fill="url(#pm2)"/><g class="lu"><path d="M40 108H280V120H40Z" fill="var(--c)" filter="url(#pmf)"/><path d="M46 111H274V117H46Z" fill="#fff8e0"/></g><g class="ta"><path d="M30 112Q32 34 96 26H224Q288 34 290 112Z" fill="url(#pm3)"/><path d="M52 74Q66 44 104 40H216Q240 42 254 54Q180 50 112 56Q70 60 52 74Z" fill="#fff" opacity=".09"/><path d="M64 112Q62 52 84 28H108Q90 54 91 112ZM229 112Q230 54 212 28H236Q258 52 256 112Z" fill="url(#pm2)"/><path d="M27 99H293V114H27Z" fill="url(#pm2)"/></g><path d="M136 96H184V130Q182 152 160 162Q138 152 136 130Z" fill="url(#pm2)"/><path d="M142 102H178V129Q176 146 160 154Q144 146 142 129Z" fill="#1c1223"/><circle cx="160" cy="122" r="6" fill="var(--c)"/><path d="M157 124H163L165 140H155Z" fill="var(--c)"/></g></svg>';
  const MONEDA = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#c08a36"/><circle cx="24" cy="24" r="18.500" fill="#1c1223"/><path d="M24 11L36 16Q35 31 24 38Q13 31 12 16Z" fill="#f0cf82"/><path d="M24 11V38Q13 31 12 16Z" fill="#c08a36"/></svg>';
  let cola = [], hoy = null, ocupa = 0;
  // El cofre en 3D. Si no carga en 4 segundos, se queda el dibujado.
  let tres = 0, carga3 = null, no3 = 0; const quita3 = () => { tres = 0; window.cofre3d?.para(); };
  const trae3 = () => window.cofre3d ? Promise.resolve() : carga3 ||= new Promise((s, n) => { const j = document.createElement("script"); j.src = "cofre3d.js?v=1"; j.onload = s; j.onerror = n; document.head.append(j); });
  async function pon3(p) { quita3(); if (calma() || no3) return; try { await trae3(); if (hoy !== p || ocupa) return; const es = cu.querySelector(".es"); await cofre3d.pon(c3, es, p.de, "#e0b050"); if (hoy !== p || ocupa || !d.open) return quita3(); es.classList.add("d3"); tres = 1; } catch (e) { no3 = 1; quita3(); } }
  // Cuántos tienes ya de ese objeto. Un objeto de usar puede salir repetido y se suma.
  const tengo = p => p.demo ? 0 : (readJson("dota-escudo", {}).inv || []).filter(o => Array.isArray(o) && o[1] === p.t && +o[2] === yo?.id).length;
  function abreV() { talla(); if (!d.open) d.showModal(); gira(); }
  function sigue() { hoy = null; ocupa = 0; if (cola.length) muestra(cola.shift()); else if (d.open) d.close(); }
  function muestra(p) { hoy = p; ocupa = 0; P = []; quita3(); abreV(); if (p.k === "cofre") cofre(p); else monedas(p); cu.querySelector(".go2")?.focus(); }
  function cofre(p) {
    d.querySelector(".fo").style.backgroundImage = ""; pon("#e0b050", `<div style="display:grid;gap:8px;justify-items:center"><h2 class="tq">${p.demo ? "Así se abre un cofre" : "Te ganaste un cofre"}</h2><p>${p.demo ? "Es una muestra. No gastas ni ganas nada." : p.por}</p></div><button class="es" data-pra="1" aria-label="Abrir el cofre">${COFRE}</button><div class="bar"><button class="go2" data-pra="1">Abrir el cofre</button></div>`, "prmq"); pon3(p);
    nota(98, 0, 1.2, .1, "sine");
  }
  async function destapa(p) {
    if (ocupa) return; ocupa = 1; const O = objetos, ra = O.raro(p.t), n = NIV.indexOf(ra), c = COL[ra]; col = c; d.style.setProperty("--c", c); d.className = "prmt"; if (tres) cofre3d.tiembla(c); cu.querySelector(".bar").style.visibility = "hidden";
    nota(55, 0, 1.1 + n * .2, .22, "sine"); nota(82, .25, .9 + n * .2, .1, "sine"); sube(8 + n * 5, .12, H * .5);
    await espera((tres ? 900 : 620) + n * 190); if (hoy !== p || !d.open) return;
    cu.classList.add("ab"); const k = tengo(p); cu.innerHTML = `<div class="es${tres ? " d3" : ""}"><div class="ha"></div>${COFRE}<div class="ob"><div class="fr">${k > 1 ? `<em aria-label="Tienes ${k}">×${k}</em>` : ""}<div>${O.dibO(p.t)}</div><b>${O.nomO(p.t)}</b><span>${ra}</span></div></div></div><p class="fi" role="status">${O.desc(p.t)}${k > 1 ? ` <b>${window.idioma?.en ? `You now have ${k}.` : `Con este tienes ${k}.`}</b>` : ""}</p><div class="bar fi">${p.demo ? '<button class="go2" data-pra="2">Ver otro</button>' : `<button class="go2" data-prv="1">Ver mis objetos</button>`}<button data-prx="1">${cola.length ? "Siguiente premio" : "Cerrar"}</button></div>`;
    if (tres) cofre3d.abre(cu.querySelector(".es"), n); d.className = "prmb"; destello(); sube(26 + n * 16, .2, H * .56);
    nota(65, 0, 1.6, .28, "sine"); [523, 784, 1047, 1568].slice(0, 2 + Math.min(2, n)).forEach((f, i) => nota(f, .08 + i * .14, 1.5, .045, "sine")); ocupa = 0; cu.querySelector(".go2")?.focus();
  }
  function monedas(p) {
    const h = window.compras?.POR?.get(p.h), src = h ? `https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/heroes/crops/${h.s}.png` : ""; d.querySelector(".fo").style.backgroundImage = src ? `url("${src}")` : "";
    pon("#e0b050", `<div class="ba">${src ? `<img class="re" alt="" src="${src}">` : ""}<div class="tx"><h2>${p.copa ? "Premio del campeonato" : p.g ? "Victoria" : "Bien jugado"}</h2>${p.txt ? `<p>${p.txt}</p>` : ""}${p.n ? `<div class="mo">${MONEDA}<span aria-hidden="true">+0</span><small>${p.copa ? "ESCUDO en tu wallet" : "ESCUDO por cobrar"}</small></div>` : ""}</div></div><div class="bar fi">${p.mid ? '<button class="go2" data-prt="1">Ver mi tarjeta</button>' : ""}<button ${p.mid ? "" : 'class="go2"'} data-prx="1">${cola.length ? "Siguiente premio" : "Cerrar"}</button></div>`, "prmb");
    destello(); sube(p.g ? 34 : 12, .7, H * .62); nota(65, 0, 1.8, .28, "sine"); nota(98, .05, 1.4, .1, "sine"); if (p.g) [392, 587, 784].forEach((f, i) => nota(f, .18 + i * .16, 1.7, .045, "sine"));
    const s = cu.querySelector(".mo span"); if (!s) return; const t0 = performance.now(), dura = calma() ? 1 : 1100;
    const cuenta = t => { if (hoy !== p || !d.open) return; const k = Math.min(1, Math.max(0, (t - t0 - 650) / dura)); s.textContent = "+" + Math.round(p.n * (1 - (1 - k) ** 3)).toLocaleString("es"); if (k < 1) requestAnimationFrame(cuenta); };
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
      if (u || !j || !cuenta || fin < a - 2400) { v.m = m.match_id; if (gana || n > 0) l.push({k: "monedas", g: gana ? 1 : 0, n: Math.max(0, n), mid: m.match_id, h: m.hero_id, id, txt: `${esc(heroName(m.hero_id))}, ${kdaText(m)}`}); }
    }
    let x0 = 0; const inv = (Array.isArray(E.inv) ? E.inv : []).filter(o => Array.isArray(o) && Number.isInteger(o[0]) && +o[2] === id && o[0] > v.c && objetos.nomO(o[1]) && num(o[5])).sort((p, q) => p[0] - q[0]), hist = Array.isArray(E.historial) ? E.historial : [];
    // Lo comprado en el Mercado no es un cofre.
    const cof = inv.filter(o => o[5] > a - 12096e2 && !hist.some(h => h?.item === "venta" && h.o === o[1] && +h.de === id && h.t > o[5]));
    if (inv.length) v.c = inv.at(-1)[0]; cof.slice(-3).forEach(o => l.push({k: "cofre", t: o[1], i: o[0], de: o[6], por: ({semana: "Por jugar tus partidas de la semana.", suscripcion: "Por tu suscripción.", mision: "Por cumplir 5 contratos en la semana."})[o[6]] || "Por tus victorias."}));
    for (const h of hist) if (h?.item === "copa" && +h.a === id && num(h.t) && h.t > (v.h || a - 6048e2) && h.n > 0) { l.unshift({k: "monedas", copa: 1, ht: h.t, g: 1, n: h.n, txt: ""}); x0 = Math.max(x0, h.t); } if (x0) v.h = x0;
    if (l.length || v.m !== g.m || v.c !== g.c || g.id !== id) keep(V, v); return l;
  }
  const libre = () => !document.hidden && !document.querySelector("dialog[open]") && !document.fullscreenElement && !document.activeElement?.matches?.("input,select,textarea,[contenteditable]");
  // Lo ya visto se guarda en tu cuenta: si abriste el cofre en el navegador, no vuelve a salir en la app, ni al revés.
  let listo = 0, desde = 0, pide = 0; const queda = () => { const g = readJson(V, {}); return g.id === yo?.id ? {m: g.m || 0, c: g.c || 0, h: g.h || 0} : {m: 0, c: 0, h: 0}; };
  const ensena = l => { if (l.length) { cola.push(...l); if (!hoy && libre()) muestra(cola.shift()); } };
  const llega = r => {
    if (!window.perfil?.mio?.() || !r.v) return; const g = queda(), v = {id: yo.id, m: Math.max(g.m, r.v.m), c: Math.max(g.c, r.v.c), h: Math.max(g.h, r.v.h)}; keep(V, v); listo = yo.id;
    if (pide) { const l = pide.l; clearTimeout(pide.t); pide = 0; ensena(l.filter(p => p.k === "cofre" ? p.i > r.a.c : p.copa ? p.ht > r.a.h : p.mid !== r.a.m)); }
  };
  function mira() {
    if (window.lobby) lobby.LLEGA.vp ||= llega; if (!libre() || pide || hoy || !window.perfil?.mio?.() || !yo?.id) return;
    if (listo !== yo.id) { desde ||= Date.now(); if (window.lobby?.listo?.()) return lobby.manda({k: "vp", ...queda()}); if (Date.now() - desde < 45e3) return; }
    const l = busca(); if (!l.length) return; if (!window.lobby?.listo?.()) return ensena(l);
    pide = {l, t: setTimeout(() => { pide = 0; ensena(l); }, 6000)}; lobby.manda({k: "vp", ...queda()});
  }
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
  d.addEventListener("close", () => { quita3(); hoy = null; P = []; if (cola.length) setTimeout(() => { if (cola.length && libre()) muestra(cola.shift()); }, 600); });
  document.getElementById("tj")?.addEventListener("close", () => setTimeout(() => { if (cola.length && libre()) muestra(cola.shift()); }, 400));
  addEventListener("resize", () => d.open && talla()); document.addEventListener("visibilitychange", () => { if (!document.hidden && d.open) gira(); });
  window.premio = {muestra, mira}; setInterval(mira, 4000);
})();
