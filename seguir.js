// Seguir jugadores. El diario y los avisos al teléfono son solo de los que sigues y los tuyos.
(() => {
  "use strict";
  if (!window.lobby?.LLEGA) return;
  const L = window.lobby, K = "dota-sigo", miId = () => window.perfil?.mio?.() ? yo.id : 0;
  let sigo = new Set(readJson(K, []).filter(idOk)), llave = "", mio = false, dichas = new Set();
  Object.assign(L.AVISO, {aparato: "Este navegador no deja activar los avisos."});
  document.head.insertAdjacentHTML("beforeend", `<style>.sgb{min-height:32px;padding:3px 10px;font-size:14px}.sgb[aria-pressed=true]{background:none;color:var(--gold);border-color:var(--gold)}#rk .sgb{margin-left:10px}.sgl{list-style:none;margin:8px 0 0;padding:0;max-width:420px}.sgl li{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:5px 0}@media(max-width:600px){#sheet .hd{flex-wrap:wrap}#sheet .hd h2{flex:1 1 65%}}</style>`);
  const boton = id => !miId() || id === miId() || !idOk(id) ? "" : `<button class="sgb" data-sg="${id}" aria-pressed="${sigo.has(id)}">${sigo.has(id) ? "Siguiendo" : "Seguir"}</button>`;
  const vale = id => !miId() || id === miId() || sigo.has(id);
  const idDe = n => data?.players.find(p => p.name === n)?.id;

  // ---------- diario ----------
  const news0 = news, last0 = lastHtml;
  news = () => miId() ? news0().filter(n => vale(idDe(n.who))) : news0();
  lastHtml = () => { const p = data.players; try { data.players = p.filter(x => vale(x.id)); return last0(); } finally { data.players = p; } };
  const puedeAvisar = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const esIphone = /iPhone|iPad/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  function cabeza() {
    if (!miId()) return '<p class="dim">Entra con Steam para seguir jugadores y ver solo sus noticias.</p>';
    const nom = id => esc(all().find(p => p[0] === id)?.[1] || "Jugador " + id);
    const av = mio ? '<button data-av="0" aria-pressed="true">Quitar los avisos</button>' : puedeAvisar() ? '<button class="go2" data-av="1">Avisarme en este aparato</button>' : "";
    return `<div class="bar">${av}</div>${!puedeAvisar() && esIphone ? '<p class="dim">En iPhone, primero agrega la página a tu pantalla de inicio y ábrela desde ahí para activar los avisos.</p>' : ""}<p id="sgmsg" role="status"></p>${sigo.size ? `<details class="note"><summary style="display:block;cursor:pointer;padding:0">Sigues a ${sigo.size === 1 ? "1 jugador" : `${sigo.size} jugadores`}</summary><ul class="sgl">${[...sigo].map(id => `<li><span>${nom(id)}</span>${boton(id)}</li>`).join("")}</ul></details>` : "<p>Todavía no sigues a nadie. Toca «Seguir» en la carta de un jugador o en el Ranking.</p>"}`;
  }
  let abierta = false;
  const draw0 = draw;
  draw = function () {
    const m = $("sgmsg")?.textContent; draw0();
    if (view === "news") { $("view").insertAdjacentHTML("afterbegin", `<div id="sgc">${cabeza()}</div>`); if (abierta) document.querySelector("#sgc details")?.setAttribute("open", ""); if (m && $("sgmsg")) $("sgmsg").textContent = m; }
  };
  document.addEventListener("toggle", e => { if (e.target.closest?.("#sgc")) abierta = e.target.open; }, true);
  const hoja0 = drawSheet;
  drawSheet = function () { hoja0(); $("sheet").querySelector("[data-close]")?.insertAdjacentHTML("beforebegin", boton(+sheetId)); };
  const dice = t => { if ($("sgmsg")) $("sgmsg").textContent = t; };
  const pinta = () => { document.querySelectorAll("[data-sg]").forEach(b => { b.outerHTML = boton(+b.dataset.sg); }); if (data) draw(); };

  // ---------- seguir ----------
  const guarda = () => keep(K, [...sigo]);
  // La primera vez sigues a los que agregaste, a tu grupo y, si eres de la escuadra, a los demás de ella.
  function primeros() {
    const id = miId(), g = val("m:" + id), o = new Set([...sigo, ...readJson("dota-mios", []).filter(idOk)]);
    if (g) Object.entries(shared).forEach(([k, e]) => { if (k.startsWith("m:") && e.v === g) o.add(+k.slice(2)); });
    if (PLAYERS.some(p => p[0] === id)) PLAYERS.forEach(p => o.add(p[0]));
    o.delete(id); return [...o].slice(0, 100);
  }
  Object.assign(L.LLEGA, {
    sgs(d) {
      llave = d.v || "";
      if (d.ini) return L.manda({k: "sg", l: primeros(), si: true});
      sigo = new Set((d.l || []).filter(idOk)); guarda(); window.lista?.mezcla?.(); estado(); pinta();
    }
  });
  const hola0 = L.LLEGA.hola;
  L.LLEGA.hola = d => { hola0(d); L.manda({k: "sgs"}); };
  if (sala) L.manda({k: "sgs"});

  // ---------- avisos ----------
  const crudo = t => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)), b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const suscrito = async () => puedeAvisar() ? (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription() : null;
  const apunta = (s, hola) => L.manda({k: "ap", ep: s.endpoint, p: b64(s.getKey("p256dh")), a: b64(s.getKey("auth")), en: !!window.idioma?.en, hola});
  let visto = false;
  async function estado() { const s = await suscrito().catch(() => null); if (s && !visto) { visto = true; apunta(s); } if (mio !== !!s) { mio = !!s; if (view === "news" && data) draw(); } }
  async function activa() {
    try {
      dice("Pidiendo permiso para avisarte…");
      if (await Notification.requestPermission() !== "granted") return dice("El navegador no dio permiso. Actívalo en el candado de la barra de dirección.");
      await navigator.serviceWorker.register("/sw.js"); const r = await navigator.serviceWorker.ready;
      const s = await r.pushManager.getSubscription() || await r.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: crudo(llave)});
      visto = true; apunta(s, true); mio = true; draw(); dice("Listo. Te avisaremos aunque la página esté cerrada.");
    } catch (e) { dice("Este navegador no deja activar los avisos."); }
  }
  async function quita() { const s = await suscrito().catch(() => null); if (s) { L.manda({k: "ap", ep: s.endpoint, no: true}); await s.unsubscribe().catch(() => {}); } mio = false; draw(); dice("Avisos quitados."); }
  document.addEventListener("click", e => {
    const d = e.target.closest?.("button")?.dataset; if (!d) return;
    if (d.sg) { const id = +d.sg, si = !sigo.has(id); si ? sigo.add(id) : sigo.delete(id); guarda(); L.manda({k: "sg", l: [id], si}); pinta(); }
    if (d.av === "1") activa(); if (d.av === "0") quita();
  });
  const va = h => { if (VIEWS[h] && view !== h) document.querySelector(`#tabs [data-v="${h}"]`)?.click(); };
  navigator.serviceWorker?.addEventListener("message", e => va(e.data?.ve));
  if (/^#(news|cup|perfil|liga|equipo|premios)$/.test(location.hash)) { const h = location.hash.slice(1); addEventListener("load", () => va(h)); history.replaceState(null, "", location.pathname); }

  // Este navegador ya mira las partidas de sus cartas: si una acaba de terminar, se lo cuenta al servidor.
  function cuentaPartidas() {
    if (!sala || !data) return; const a = Date.now() / 1000, l = [];
    for (const p of data.players) {
      const m = p.rec?.[0], fin = m && m.start_time + (m.duration || 0); if (!m || !(fin > a - 10800) || dichas.has(p.id + ":" + m.match_id)) continue;
      dichas.add(p.id + ":" + m.match_id); l.push([p.id, m.match_id, won(m) ? 1 : 0, m.kills | 0, m.deaths | 0, m.assists | 0, Math.round(fin)]); if (l.length === 5) break;
    }
    if (l.length) L.manda({k: "part", l});
  }
  setInterval(cuentaPartidas, 30000); setTimeout(cuentaPartidas, 8000);
  window.sigue = {boton, tiene: id => sigo.has(id), lista: () => [...sigo]};
  if (data) draw();
})();
