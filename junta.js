// Menos llamadas al servidor: lo que la página pide casi a la vez sale en una sola llamada (/api/junta, ver servidor/lista.js), y lo que se repite solo no se pide si nadie está mirando.
(() => {
  "use strict";
  if (location.origin !== "https://miescuadra.com" || !window.fetch) return;
  const pide = window.fetch.bind(window), SI = new Set(["yo", "jugadores", "torneos", "adornos", "clanes", "jugadas", "ranking", "ahora", "international", "medallas", "premios", "partidas"]);
  // Segundos que vale la misma respuesta cuando la pide otra parte de la página.
  const VALE = {torneos: 15, adornos: 20, clanes: 20, jugadas: 20, ranking: 15, ahora: 20, international: 60, medallas: 600}, CADA = new Set(["ahora", "clanes", "torneos", "jugadas", "ranking", "jugadores"]), QUIETO = 24e4;
  const visto = new Map(); let cola = new Map(), reloj = 0, toque = Date.now(), escribio = 0;
  for (const e of ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"]) addEventListener(e, () => { toque = Date.now(); }, {passive: true, capture: true});
  const quieto = () => document.hidden || Date.now() - toque > QUIETO, hace = (t, s) => new Response(t, {status: s, headers: {"Content-Type": "application/json; charset=utf-8"}});
  // Respaldo: si el servidor no contesta o se acabaron las consultas del día, lo público sale de copia.json, un archivo que no gasta consultas (lo renueva contras.yml).
  let copia = null, malo = 0, aviso = 0; const RESP = new Set(["jugadores", "torneos", "adornos", "clanes", "jugadas", "ranking", "ahora", "international", "medallas", "premios"]);
  async function deCopia(k) {
    const u = new URL(k, location.origin), n = u.pathname.slice(5); if (!RESP.has(n) || u.searchParams.has("c") || u.searchParams.has("j")) return null;
    copia ||= pide("/copia.json").then(r => r.ok ? r.json() : null).catch(() => null); const c = await copia; if (!c?.d) { copia = null; return null; }
    malo = Date.now(); const d = u.searchParams.get("dias"), x = n === "ranking" ? c.d["ranking" + (d || 30)] : n === "ahora" ? {l: []} : n === "adornos" ? Object.fromEntries((u.searchParams.get("ids") || "").split(",").filter(i => c.d.adornos?.[i]).map(i => [i, c.d.adornos[i]])) : c.d[n];
    if (!x) return null; if (!aviso) { aviso = 1; dile(c.at); } return JSON.stringify(x);
  }
  function dile(at) {
    if (!document.body) return void addEventListener("DOMContentLoaded", () => dile(at), {once: true}); const en = !!window.idioma?.en, h = Math.max(1, Math.round((Date.now() - at) / 36e5)), d = document.createElement("div"); d.setAttribute("role", "status"); d.dataset.es = "1";
    d.style.cssText = "position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9999;max-width:min(92vw,520px);background:#2a1734;color:#fff;border:1px solid #f3b83f;border-radius:12px;padding:12px 44px 12px 16px;font-size:16px;line-height:1.4;box-shadow:0 8px 30px #0009";
    d.textContent = en ? `The server is resting. You are seeing a copy from ${h} h ago. Chat and signing in come back in a while.` : `El servidor está descansando. Ves una copia de hace ${h} h. El chat y entrar con Steam vuelven en un rato.`; const b = document.createElement("button"); b.textContent = "✕"; b.setAttribute("aria-label", en ? "Close" : "Cerrar"); b.style.cssText = "position:absolute;right:6px;top:6px;background:none;border:0;color:#fff;font-size:18px;padding:6px 10px;cursor:pointer"; b.onclick = () => d.remove(); d.append(b); document.body.append(d);
  }
  async function sale() {
    reloj = 0; const todo = [...cola]; cola = new Map();
    for (let i = 0; i < todo.length; i += 8) {
      const g = todo.slice(i, i + 8), solo = () => g.forEach(([k, x]) => pide(k).then(async r => x.bien([await r.text(), r.status]), x.mal));
      const f = Date.now() - escribio < 6e4; if (g.length < 2 && !f) { solo(); continue; }
      const q = "/api/junta?" + (f ? "f=1&" : "") + "q=" + encodeURIComponent(g.map(x => x[0].slice(5)).join("\n")); if (q.length > 6000) { solo(); continue; }
      pide(q).then(async r => { if (r.status === 429 || r.status >= 500) return g.forEach(([, x]) => x.bien(["", r.status])); if (!r.ok) throw 0; const l = await r.json(); if (l.length !== g.length) throw 0; g.forEach(([, x], n) => x.bien([l[n][1], l[n][0]])); }).catch(solo);
    }
  }
  function uno(k) { let x = cola.get(k); if (!x) { x = {}; x.p = new Promise((b, m) => { x.bien = b; x.mal = m; }); cola.set(k, x); if (!reloj) reloj = document.readyState === "loading" ? (addEventListener("DOMContentLoaded", () => setTimeout(sale, 30), {once: true}), 1) : setTimeout(sale, 40); } return x.p; }
  window.fetch = function (a, o) {
    let u; try { u = new URL(typeof a === "string" ? a : a.url || a, location.href); } catch (e) { return pide(a, o); }
    if (u.origin !== location.origin || !u.pathname.startsWith("/api/")) return pide(a, o);
    const me = (o?.method || (typeof a === "object" && a.method) || "GET").toUpperCase(), n = u.pathname.slice(5);
    if (me !== "GET") { if (n !== "tarea") { escribio = Date.now(); visto.clear(); } return pide(a, o); }
    if (!SI.has(n) || typeof a !== "string") return pide(a, o);
    const k = u.pathname + u.search, v = visto.get(k), edad = v ? Date.now() - v.at : 1 / 0;
    if (v && (edad < (VALE[n] || 0) * 1000 || CADA.has(n) && quieto())) return Promise.resolve(hace(v.t, 200));
    const p = (malo && Date.now() - malo < 12e4 && RESP.has(n) ? Promise.resolve(["", 503]) : uno(k)).catch(e => ["", 0, e]).then(async ([t, s, e]) => {
      if (!s || s === 429 || s >= 500) { const c = await deCopia(k); if (c) return hace(c, 200); if (!s) throw e; } else if (malo && s === 200) malo = 0;
      if (s === 200 && (VALE[n] || CADA.has(n))) { if (visto.size > 60) visto.delete(visto.keys().next().value); visto.set(k, {t, at: Date.now()}); } return hace(t, s); }), s = o?.signal;
    return s ? new Promise((b, m) => { if (s.aborted) return m(s.reason); s.addEventListener("abort", () => m(s.reason), {once: true}); p.then(b, m); }) : p;
  };
  window.ahorro = {quieto, olvida: () => { visto.clear(); escribio = Date.now(); }};
})();
