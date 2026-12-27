// Ver la partida de un amigo desde la página, también en el teléfono y sin abrir Dota. El video sale de su app de Windows con 80 segundos de retraso (servidor/emision.js).
(() => {
  "use strict";
  const L = window.lobby; if (!L?.LLEGA) return;
  const EN = !!window.idioma?.en, T = (es, en) => EN ? en : es, miId = () => window.perfil?.mio?.() ? yo.id : 0, nom = t => esc(censor(String(t))), MS = window.ManagedMediaSource || window.MediaSource;
  let viv = [], v = null; const PIDO = T("Quiero ver tu partida. En la app de PC, en Ajustes, activa «Dejar que mis amigos vean mis partidas».", "I want to watch your match. In the PC app, in Settings, turn on “Let my friends watch my matches”.");
  document.head.insertAdjacentHTML("beforeend", `<style>
#enviv{display:grid;gap:8px;margin:0 0 14px}#enviv:empty{display:none}#enviv .ev{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:12px 16px;border-radius:6px 20px 6px 20px;background:linear-gradient(100deg,#6d1420,#2a1030 70%);box-shadow:inset 0 0 0 1px #ff6a5c66}#enviv .ev b{font:900 24px/1.1 "Grenze Gotisch",Grenze,serif;flex:1 1 170px;min-width:0;overflow-wrap:anywhere}
.lucv{width:11px;height:11px;border-radius:50%;background:#ff4d45;flex:none;animation:lucv 1.6s ease-in-out infinite}@keyframes lucv{50%{opacity:.35}}html.quieto .lucv{animation:none}
.vbt{display:inline-flex;align-items:center;gap:7px;min-height:30px!important;margin-left:8px;padding:3px 12px!important;border-radius:99px!important;border:0!important;background:#b3202a!important;color:#fff!important;font-weight:700;font-size:14px!important;vertical-align:2px}
#pver{outline:0;border:0;padding:0;margin:auto;width:min(1280px,100vw);max-width:100vw;max-height:100dvh;overflow:hidden;background:#07030c;color:var(--text);border-radius:12px;box-shadow:0 30px 90px #000}#pver::backdrop{background:#050208ee}#pver .pan{position:relative;background:#000;aspect-ratio:16/9;max-height:calc(100dvh - 64px);width:100%;margin:auto}#pver video{display:block;width:100%;height:100%;object-fit:contain}#pver .dice{position:absolute;inset:0;margin:0;display:grid;place-items:center;text-align:center;padding:20px;font:900 clamp(24px,5vw,40px)/1.15 "Grenze Gotisch",Grenze,serif;color:#ffd97a;background:#07030ccc}#pver .dice:empty{display:none}
#pver .baj{display:flex;align-items:center;gap:8px 12px;padding:9px 14px}#pver .baj p{flex:1;min-width:0;margin:0;line-height:1.2}#pver .baj b{overflow-wrap:anywhere}#pver .baj small{display:block;color:var(--dim);font-size:14px}#pver .baj button{min-height:44px;flex:none}#pver:fullscreen{width:100vw;height:100dvh;border-radius:0}
@media(max-width:700px){#pver{border-radius:0}#pver .baj{padding:8px 10px}#pver .baj button{padding:6px 12px;font-size:15px}}@media(max-height:480px) and (orientation:landscape){#pver .baj{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(0deg,#000c,#0000);transition:opacity .3s}#pver .pan{max-height:100dvh;height:100dvh;aspect-ratio:auto}#pver.solo .baj{opacity:0;pointer-events:none}}
</style>`);
  // ---- quién se puede ver ----
  const vive = id => viv.find(x => x[0] === id);
  function pinta() {
    let c = $("enviv"); if (!c) { c = document.createElement("div"); c.id = "enviv"; c.dataset.es = "1"; const a = $("envivo") || document.querySelector("main").firstChild; a.after ? a.after(c) : a.before(c); }
    const y = miId(), l = viv.filter(x => x[0] !== y && !window.ahora?.tiene?.(x[0])), h = l.slice(0, 6).map(x => `<div class="ev"><i class="lucv"></i><b>${T(`${nom(x[1])} está jugando`, `${nom(x[1])} is playing`)}</b><button class="go2" data-vver="${x[0]}">${T("Ver la partida", "Watch the match")}</button></div>`).join(""); if (c.dataset.h !== h) { c.dataset.h = h; c.innerHTML = h; } marca();
  }
  function marca() {
    const y = miId(); document.querySelectorAll("#list details[data-id]").forEach(e => { const id = +e.dataset.id, n = e.querySelector(".name"), b = e.querySelector(".vbt"), si = id !== y && vive(id); if (!si || !n) return b?.remove(); if (!b) (n.parentNode.querySelector("br") || n).insertAdjacentHTML("beforebegin", `<button class="vbt" data-vver="${id}" data-es="1"><i class="lucv" style="background:#fff"></i>${T("Ver partida", "Watch")}</button>`); });
  }
  const lista0 = drawList; drawList = function () { lista0(); marca(); };
  // El letrero de «está en partida» de la portada. Si transmite, abre el video. En el teléfono no hay Dota que abrir: se dice qué falta y se le puede pedir.
  const TEL = matchMedia("(pointer:coarse)").matches || !/Windows|Macintosh|X11/.test(navigator.userAgent), pedi = new Set();
  function letrero(who) {
    const id = all().find(p => p[1] === who)?.[0], n = nom(who); if (!id || id === miId()) return "";
    if (vive(id)) return `<div class="tv" data-es="1"><button class="go2" data-vver="${id}">${T("Ver la partida", "Watch the match")}</button><p>${T("Se ve aquí mismo, con 80 segundos de retraso.", "It plays right here, 80 seconds behind.")}</p></div>`;
    if (!TEL) return "";
    return `<div class="tv" data-es="1">${miId() ? pedi.has(id) ? `<button disabled>${T("Ya se lo pediste", "You already asked")}</button>` : `<button class="go2" data-vpide="${id}" data-vn="${esc(who)}">${T("Pedirle que la transmita", "Ask them to stream it")}</button>` : `<button class="go2" data-steam="1">${T("Entrar con Steam para verla", "Sign in with Steam to watch")}</button>`}<p>${T(`${n} no está transmitiendo esta partida, o no puedes verla. Para que salga aquí tiene que activar en su app de PC «Dejar que mis amigos vean mis partidas» y tenerte de amigo, seguirte o ser de tu clan.`, `${n} is not streaming this match, or you can't watch it. For it to show here they need to turn on "Let my friends watch my matches" in their PC app, and be your friend, follow you or share your clan.`)}</p></div>`;
  }
  L.LLEGA.viv = d => { const a = viv.map(x => x[0]).join(); viv = Array.isArray(d.l) ? d.l.filter(x => idOk(x?.[0])) : []; pinta(); if (a !== viv.map(x => x[0]).join() && data) window.tvPon?.(); }; { const h0 = L.LLEGA.hola; L.LLEGA.hola = d => { h0(d); if (miId()) L.manda({k: "viv"}); }; }
  if (L.listo?.() && miId()) L.manda({k: "viv"});
  // ---- el reproductor ----
  const dice = t => { const p = $("pver")?.querySelector(".dice"); if (p) p.textContent = t; }, num = s => s > 59 ? T("1 minuto y ", "1 minute ") + (s - 60) + " s" : s + " s";
  function abre(id) {
    cierra(); const x = vive(id), n = x?.[1] || all().find(p => p[0] === id)?.[1] || ""; if (!MS) return dialogo.di(T("Este navegador no puede mostrar el video. En iPhone hace falta iOS 17.1 o más nuevo.", "This browser can't show the video. On iPhone you need iOS 17.1 or newer."));
    const d = document.createElement("dialog"); d.id = "pver"; d.dataset.es = "1"; d.tabIndex = -1; d.innerHTML = `<div class="pan"><video playsinline autoplay></video><p class="dice" role="status">${T("Conectando…", "Connecting…")}</p></div><div class="baj"><i class="lucv"></i><p><b>${nom(n)}</b><small data-vinf="1">${T("80 segundos de retraso", "80 seconds behind")}</small></p><button data-vq="son" hidden>${T("Activar sonido", "Turn sound on")}</button><button data-vq="gra">${T("Pantalla completa", "Full screen")}</button><button data-vq="x">${T("Cerrar", "Close")}</button></div>`;
    document.body.append(d); d.addEventListener("close", () => { if (v?.d === d) cierra(); }); d.showModal(); d.focus({preventScroll: true}); v = {id, d, e: d.querySelector("video"), q: [], sb: null, n: 0, van: 0, int: 0, t: 0}; const e = v.e; if (window.ManagedMediaSource) e.disableRemotePlayback = true;
    let to = 0; const ve = () => { d.classList.remove("solo"); clearTimeout(to); to = setTimeout(() => d.classList.add("solo"), 3000); }; d.addEventListener("pointermove", ve); d.addEventListener("pointerdown", ve); ve(); une(); v.t = setInterval(vigila, 1000);
  }
  // La app puede anunciar sonido y mandar solo imagen (Windows viejo, o el sonido apagado). Se abre con las pistas que de verdad trae la cabecera: si no cuadran, el navegador corta el video.
  function real(mime, b) {
    const hay = q => { for (let i = 0, z = Math.min(b.length, 8192) - 3; i < z; i++) if (b[i] === q.charCodeAt(0) && b[i + 1] === q.charCodeAt(1) && b[i + 2] === q.charCodeAt(2) && b[i + 3] === q.charCodeAt(3)) return true; return false; };
    const v = /codecs=([^,]+)/.exec(mime)?.[1], a = hay("mp4a") ? "mp4a.40.2" : hay("Opus") ? "opus" : ""; return v ? "video/mp4;codecs=" + v + (a ? "," + a : "") : mime;
  }
  function monta(mime) {
    const m = v; m.sb = null; m.q = []; m.ini = false; m.puesto = false; if (m.url) URL.revokeObjectURL(m.url); const ms = m.ms = new MS(); m.e.src = m.url = URL.createObjectURL(ms); if (!MS.isTypeSupported(mime)) { mime = mime.replace("opus", "mp4a.40.2"); }
    ms.addEventListener("sourceopen", () => { if (v !== m || m.ms !== ms || m.sb) return; try { m.sb = ms.addSourceBuffer(mime); } catch (e) { return dice(T("Tu navegador no puede con este video. Prueba con Chrome.", "Your browser can't play this video. Try Chrome.")); } m.sb.addEventListener("updateend", echa); m.sb.addEventListener("error", () => { m.roto = true; }); echa(); }, {once: true});
  }
  function echa() { const m = v; if (!m?.sb || m.sb.updating || !m.q.length || m.ms.readyState !== "open") return; const b = m.q[0]; try { m.sb.appendBuffer(b); m.q.shift(); } catch (e) { if (e.name === "QuotaExceededError") { const a = m.e.currentTime - 8; if (a > m.sb.buffered.start(0)) m.sb.remove(0, a); } else m.roto = true; } }
  function une() {
    const m = v; if (!m) return; const w = m.w = new WebSocket(`${location.protocol === "http:" ? "ws" : "wss"}://${location.host}/api/ver?id=${m.id}`); w.binaryType = "arraybuffer"; m.abrio = false;
    w.onopen = () => { m.abrio = true; dice(T("Esperando el video…", "Waiting for the video…")); };
    w.onmessage = x => {
      if (v !== m || m.w !== w) return;
      if (typeof x.data === "string") { let d; try { d = JSON.parse(x.data); } catch (e) { return; } if (d.k === "mime") { m.mime = String(d.m); m.ms = null; m.sb = null; m.q = []; } if (d.k === "falta") dice(T(`Empieza en ${num(+d.s || 1)}`, `Starts in ${num(+d.s || 1)}`)); if (d.k === "ven") { const i = m.d.querySelector("[data-vinf]"); i.textContent = T(`80 segundos de retraso. ${d.n === 1 ? "Solo miras tú" : `Miran ${d.n}`}`, `80 seconds behind. ${d.n === 1 ? "Only you are watching" : `${d.n} watching`}`); } if (d.k === "fin" || d.k === "tope") m.fin = true; if (d.k === "tope") { m.e.pause(); m.pau = true; m.puesto = false; clearInterval(m.t); dice(T("Por hoy se acabaron las horas de ver partidas. Vuelven mañana.", "Match watching has used up its hours for today. It is back tomorrow.")); } return; }
      const t = new DataView(x.data).getUint8(0), b = new Uint8Array(x.data, 9); if (t === 0 && m.mime) monta(real(m.mime, b)); if (!m.ms) return; m.q.push(b); m.ult = Date.now(); if (t === 1 && ++m.van % 10 === 0) try { w.send("a"); } catch (e) {} if (m.q.length > 60) m.roto = true; echa();
    };
    w.onclose = async () => {
      if (v !== m || m.w !== w || m.fin) return; if (!m.abrio) { let q = ""; try { const r = await fetch(`/api/ver?id=${m.id}`, {cache: "no-store"}); q = (await r.json()).error; } catch (e) {} if (v !== m) return; if (q === "sesion") return dice(T("Entra con Steam para ver partidas.", "Sign in with Steam to watch matches.")); if (q === "tope") return dice(T("Por hoy se acabaron las horas de ver partidas. Vuelven mañana.", "Match watching has used up its hours for today. It is back tomorrow.")); if (q === "no") return dice(T("Solo la ven sus amigos, los que sigue y su clan.", "Only their friends, people they follow and their clan can watch.")); if (q === "fin" || m.int > 3) return dice(T("Esta partida ya no se puede ver.", "This match can't be watched any more.")); }
      if (m.int > 7) return dice(T("No se pudo abrir el video. Cierra y prueba otra vez en un rato.", "The video could not be opened. Close this and try again in a while."));
      dice(T("Reconectando…", "Reconnecting…")); m.int++; m.ms = null; setTimeout(() => { if (v === m) une(); }, Math.min(12000, 1500 * m.int));
    };
  }
  function vigila() {
    const m = v; if (!m) return; const e = m.e, b = e.buffered, k = b.length; if (m.roto) { m.roto = false; m.ms = null; try { m.w.close(); } catch (x) {} return; } if (!k) { if (m.fin) dice(T("La partida terminó.", "The match is over.")); return; }
    const a = b.start(k - 1), z = b.end(k - 1); if (!m.puesto && z - a > 2) { m.puesto = true; e.currentTime = a + .05; toca(); }
    if (!m.puesto) return; if (e.currentTime < a - .2 && k) e.currentTime = a + .05; const falta = z - e.currentTime;
    if (falta > 14) e.currentTime = z - 5; e.playbackRate = falta > 9 && !m.fin ? 1.06 : 1;
    if (falta < .3) { if (m.fin && !m.q.length) { dice(T("La partida terminó.", "The match is over.")); } else if (Date.now() - (m.ult || 0) > 4000) dice(T("Esperando el video…", "Waiting for the video…")); } else { dice(""); m.int = 0; if (e.paused && !m.pau) toca(); }
    if (m.sb && !m.sb.updating && m.q.length === 0 && e.currentTime - b.start(0) > 40) try { m.sb.remove(0, e.currentTime - 12); } catch (x) {}
  }
  // Los navegadores no dejan sonar un video sin que toques algo: si pasa, sale sin sonido y con el botón para activarlo.
  function toca() { const m = v, e = m.e, s = m.d.querySelector('[data-vq="son"]'); e.play().then(() => { s.hidden = !e.muted; }).catch(() => { e.muted = true; s.hidden = false; e.play().catch(() => {}); }); }
  function cierra() { const m = v; if (!m) return; v = null; clearInterval(m.t); try { m.w?.close(); } catch (e) {} m.e.pause(); m.e.removeAttribute("src"); m.e.load(); if (m.url) URL.revokeObjectURL(m.url); if (m.d.open) m.d.close(); m.d.remove(); try { screen.orientation?.unlock?.(); } catch (e) {} }
  document.addEventListener("click", async x => {
    const b = x.target.closest?.("button"), d = b?.dataset; if (!d) return; if (d.vpide) { pedi.add(+d.vpide); L.manda({k: "pm", a: +d.vpide, t: PIDO}); b.disabled = true; b.textContent = T("Pedido", "Asked"); return; } if (d.vver) { x.preventDefault(); x.stopPropagation(); return abre(+d.vver); } if (!v || !d.vq) return;
    if (d.vq === "x") cierra(); if (d.vq === "son") { v.e.muted = false; b.hidden = true; v.e.play().catch(() => {}); }
    if (d.vq === "gra") { if (document.fullscreenElement) return document.exitFullscreen(); if (v.d.requestFullscreen) { try { await v.d.requestFullscreen(); await screen.orientation?.lock?.("landscape"); } catch (e) {} } else v.e.webkitEnterFullscreen?.(); }
  }, true);
  document.addEventListener("fullscreenchange", () => { const b = v?.d.querySelector('[data-vq="gra"]'); if (b) b.textContent = document.fullscreenElement ? T("Salir de pantalla completa", "Exit full screen") : T("Pantalla completa", "Full screen"); });
  window.ver = {vive, pinta, pedir(id, who) { if (pedi.has(id)) return dialogo.di(T("Ya se lo pediste.", "You already asked.")); pedi.add(id); L.manda({k: "pm", a: id, t: PIDO}); dialogo.di(T(`Listo. Le mandamos un mensaje a ${censor(String(who))}.`, `Done. We sent ${censor(String(who))} a message.`)); }, letrero, abre, cierra, get estado() { return v && {t: v.e.currentTime, k: v.e.buffered.length, a: v.e.buffered.length && v.e.buffered.start(0), z: v.e.buffered.length && v.e.buffered.end(v.e.buffered.length - 1), n: v.van, q: v.q.length, w: v.e.videoWidth, dice: v.d.querySelector(".dice").textContent, inf: v.d.querySelector("[data-vinf]").textContent, fin: !!v.fin, m: v.e.muted, r: v.e.readyState}; }}; pinta();
})();
