// Cinco Luces con amigos: una sala por código, de hasta 5. Presenta a los jugadores entre sí; la partida va de navegador a navegador, y si dos no logran verse, sus mensajes pasan por aquí.
import {DurableObject} from "cloudflare:workers";
const CUPO = 5, azar = () => [...crypto.getRandomValues(new Uint8Array(6))].map(x => x.toString(16).padStart(2, "0")).join("");

export class Luces extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.ritmo = new WeakMap(); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong")); }
  todos(no) { return this.ctx.getWebSockets().filter(w => w !== no && w.readyState === 1).map(w => ({w, s: w.deserializeAttachment()})).filter(x => x.s?.u).sort((a, b) => a.s.at - b.s.at || (a.s.u < b.s.u ? -1 : 1)); }
  da(w, o) { try { w.send(typeof o === "string" ? o : JSON.stringify(o)); } catch (e) {} }
  dice(no) { const l = this.todos(no), m = JSON.stringify({k: "sala", g: l.map(x => [x.s.u, x.s.id, x.s.n, x.s.h, x.s.j])}); for (const x of l) this.da(x.w, m); }
  async fetch(req) {
    const id = +req.headers.get("X-Id"), n = decodeURIComponent(req.headers.get("X-Nombre") || "").slice(0, 24); if (!id || !n || req.headers.get("Upgrade") !== "websocket") return new Response(null, {status: 400});
    const [c, w] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(w); let l = this.todos(w); const mia = l.filter(x => x.s.id === id); l = l.filter(x => x.s.id !== id);
    const no = l.length >= CUPO ? "lleno" : !l.length && !mia.length && req.headers.get("X-Nueva") !== "1" ? "no-sala" : ""; if (no) { w.close(4004, no); return new Response(null, {status: 101, webSocket: c}); }
    for (const x of mia) { x.w.serializeAttachment(null); try { x.w.close(4001, "otra ventana"); } catch (e) {} }
    const u = azar(); w.serializeAttachment({u, id, n, h: -1, j: 0, at: Date.now()}); this.da(w, {k: "hola", u}); this.dice(); return new Response(null, {status: 101, webSocket: c});
  }
  webSocketMessage(w, t) {
    const s = w.deserializeAttachment(); if (!s?.u || typeof t !== "string" || t.length > 60000) return;
    const a = Date.now(), r = this.ritmo.get(w) || {t: a, n: 200}; r.n = Math.min(200, r.n + (a - r.t) / 1000 * 25); r.t = a; this.ritmo.set(w, r); if (r.n < 1) return; r.n--;
    let d; try { d = JSON.parse(t); } catch (e) { return; } if (!d || typeof d !== "object") return; const l = this.todos();
    if (d.k === "a") { const j = JSON.stringify({k: "de", u: s.u, d: d.d}); for (const x of l) if (x.s.u === d.u && x.w !== w) this.da(x.w, j); }
    if (d.k === "ab" && Array.isArray(d.l)) { const m = new Map(l.map(x => [x.s.u, x.w])); for (const x of d.l.slice(0, 4)) if (Array.isArray(x) && x[0] !== s.u && m.has(x[0]) && Array.isArray(x[1])) this.da(m.get(x[0]), {k: "de", u: s.u, d: {gg: x[1]}}); }
    // El guardián que pide, o el primero libre si ya lo tiene otro al entrar.
    if (d.k === "h" && Number.isInteger(d.h) && d.h >= 0 && d.h < 5) { const oc = new Set(l.filter(x => x.s.u !== s.u).map(x => x.s.h)); if (oc.has(d.h)) { if (s.h >= 0) return this.da(w, {k: "err", t: "guardian"}); s.h = [0, 1, 2, 3, 4].find(i => !oc.has(i)); } else s.h = d.h; w.serializeAttachment(s); this.dice(); }
    if (d.k === "j") { s.j = d.j ? 1 : 0; w.serializeAttachment(s); this.dice(); }
    // Empieza el primero de la sala. La partida lleva un número para que nadie mezcle dos.
    if (d.k === "va" && l[0]?.s.u === s.u && Number.isInteger(d.cp) && d.cp >= 0 && d.cp < 60 && !l.some(x => x.s.j)) { const m = JSON.stringify({k: "va", cp: d.cp, gen: Math.floor(a / 1000) % 1e8 * 10, rec: Array.isArray(d.rec) ? d.rec.filter(x => Number.isInteger(x) && x >= 0 && x < 60).slice(0, 60) : []}); for (const x of l) this.da(x.w, m); }
  }
  webSocketClose(w) { const s = w.deserializeAttachment(); try { w.close(); } catch (e) {} if (s?.u) this.dice(w); }
  webSocketError(w) { this.dice(w); }
}
