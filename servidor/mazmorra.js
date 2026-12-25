// La Mazmorra en grupo: arma las salas de hasta 5 héroes y presenta a los jugadores entre sí. La partida va de navegador a navegador; si dos no logran conectarse, sus mensajes pasan por aquí.
// Quien es de un clan entra solo a la sala de su clan. Si está llena, abre otra del mismo clan. Puede irse a jugar con otros cuando quiera.
import {Clan} from "./clan.js";
import {conBotin, OBJ, FASES, PRECIO, RAREZA, GRATIS, SUSC} from "./botin.js";

const CUPO = 5, SALAS = 500, MIN = 15e4;
const azar = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, "0")).join("");

export class Mazmorra extends conBotin(Clan) {
  constructor(ctx, env) { super(ctx, env); this.salasZ = null; }
  todas() { return super.todas().filter(x => !x.s.mz); }
  mz() { return this.ctx.getWebSockets("mz").filter(w => w.readyState === 1).map(w => ({w, s: w.deserializeAttachment()})).filter(x => x.s); }
  // Cada conexión guarda en qué sala está y los datos de esa sala, así sobrevive aunque el servidor se duerma.
  en(r) { return this.mz().filter(x => x.s.r === r).sort((a, b) => a.s.at - b.s.at); }
  salas() { const m = new Map(); for (const x of this.mz()) { if (!x.s.r) continue; const y = m.get(x.s.r) || {id: x.s.r, clan: x.s.rc, est: x.s.re || 0, n: 0, de: "", h: []}; y.n++; y.de ||= x.s.n; y.h.push(x.s.h); y.abierta = y.abierta || x.s.ra; m.set(x.s.r, y); } return [...m.values()]; }
  async fetch(req) {
    if (req.headers.get("X-Maz") !== "1") return super.fetch(req);
    const id = +req.headers.get("X-Id"), n = decodeURIComponent(req.headers.get("X-Nombre") || ""); if (!id || !n || req.headers.get("Upgrade") !== "websocket") return new Response(null, {status: 400});
    // Una sola partida por persona.
    for (const x of this.mz()) if (x.s.id === id) { this.deja(x.w, x.s); try { x.w.close(4001, "otra ventana"); } catch (e) {} }
    const [c, w] = Object.values(new WebSocketPair()), u = azar(6), cl = this.clanDe(id), k = cl && this.clan(cl); this.ctx.acceptWebSocket(w, ["mz"]); const s = {mz: 1, u, id, n, r: "", h: -1, at: Date.now(), cl, ct: k?.tag || "", eq: this.mazg(id).eq}; w.serializeAttachment(s);
    this.da(w, {k: "hola", u, id, n, clan: k ? [cl, k.nombre, k.tag] : null, salas: this.salasLibres(), cat: OBJ, rar: RAREZA, precio: PRECIO, pos: [GRATIS, SUSC], mio: this.mio(id), top: this.mejores()});
    if (cl) this.alClan(w, s); return new Response(null, {status: 101, webSocket: c});
  }
  salasLibres() { return this.salas().filter(x => x.n < CUPO && x.abierta).slice(0, 40).map(x => [x.id, x.de, x.n, x.est, x.clan ? this.clan(x.clan)?.tag || "" : ""]); }
  alClan(w, s) { const x = this.salas().filter(y => y.clan === s.cl && y.n < CUPO).sort((a, b) => b.n - a.n)[0]; if (x) return this.entra(w, s, x.id); this.abre(w, s, s.cl); this.llamaClan(s); }
  // A los del clan que tienen la página abierta les sale el aviso con el botón para entrar.
  llamaClan(s) { const g = new Set(this.genteDe(s.cl).map(x => x.id)); for (const x of this.todas()) if (g.has(x.s.id) && x.s.id !== s.id) this.da(x.w, {k: "mazm", n: s.n}); }
  abre(w, s, clan) { if (this.salas().length >= SALAS) return this.da(w, {k: "err", t: "muchos"}); this.deja(w, s); Object.assign(s, {r: azar(5), rc: clan || "", re: 0, rd: 0, ra: 0, h: -1, at: Date.now()}); w.serializeAttachment(s); this.dicesala(s.r); }
  entra(w, s, r) { const l = this.en(r); if (!l.length) return this.da(w, {k: "err", t: "no-sala"}); if (l.length >= CUPO) return this.da(w, {k: "err", t: "lleno"}); this.deja(w, s); const a = l[0].s; Object.assign(s, {r, rc: a.rc, re: a.re, rt: a.rt, rj: a.rj, rd: a.rd, ra: a.ra, h: -1, at: Date.now()}); w.serializeAttachment(s); this.dicesala(r); }
  deja(w, s) { if (!s.r) return; const r = s.r; s.r = ""; s.h = -1; try { w.serializeAttachment(s); } catch (e) {} this.dicesala(r); }
  // El primero de la lista es el que lleva la partida. Si se va, sigue el siguiente.
  dicesala(r) { const l = this.en(r); if (!l.length) return; const a = l[0].s, m = JSON.stringify({k: "sala", r, clan: a.rc ? this.clan(a.rc)?.nombre || "" : "", est: a.re || 0, dif: a.rd || 0, abierta: a.ra || 0, gente: l.map(x => [x.s.u, x.s.id, x.s.n, x.s.h, x.s.ct, x.s.li ? 1 : 0, x.s.eq || {}])}); for (const x of l) this.da(x.w, m); }
  todaSala(r, f) { for (const x of this.en(r)) { f(x.s); x.w.serializeAttachment(x.s); } this.dicesala(r); }
  webSocketMessage(w, t) {
    const s = w.deserializeAttachment(); if (!s?.mz) return super.webSocketMessage(w, t); if (typeof t !== "string" || t.length > 90000) return;
    const a = Date.now(), r = this.ritmo.get(w) || {t: a, n: 80}; r.n = Math.min(80, r.n + (a - r.t) / 1000 * 20); r.t = a; this.ritmo.set(w, r); if (r.n < 1) return; r.n--;
    let d; try { d = JSON.parse(t); } catch (e) { return; } const f = d && Object.hasOwn(HACE, d.k) && HACE[d.k]; if (f) return f.call(this, w, s, d);
  }
  webSocketClose(w) { const s = w.deserializeAttachment(); if (!s?.mz) return super.webSocketClose(w); try { w.close(); } catch (e) {} if (s.r) this.dicesala(s.r); }
  webSocketError(w) { const s = w?.deserializeAttachment?.(); if (s?.mz) { if (s.r) this.dicesala(s.r); } else super.webSocketError(); }
}

const HACE = {
  // Mensajes entre dos de la misma sala: para conectarse, o la partida entera si no pueden verse directo.
  a(w, s, d) { if (!s.r) return; const j = JSON.stringify({k: "de", u: s.u, d: d.d}); for (const x of this.en(s.r)) if (x.s.u !== s.u && (d.u === "*" || x.s.u === d.u)) this.da(x.w, j); },
  // Lo mismo, pero juntando lo de varios en un solo envío: [[para quién, [mensajes]]].
  ab(w, s, d) { if (!s.r || !Array.isArray(d.l)) return; const m = new Map(this.en(s.r).map(x => [x.s.u, x.w])); for (const x of d.l.slice(0, 5)) if (Array.isArray(x) && x[0] !== s.u && m.has(x[0]) && Array.isArray(x[1])) this.da(m.get(x[0]), {k: "de", u: s.u, d: {gg: x[1]}}); },
  // Cada héroe, una sola vez por grupo.
  h(w, s, d) { if (!s.r || !Number.isInteger(d.h) || d.h < -1 || d.h > 4) return; if (d.h >= 0 && this.en(s.r).some(x => x.s.u !== s.u && x.s.h === d.h)) return this.da(w, {k: "err", t: "heroe"}); s.h = d.h; w.serializeAttachment(s); this.dicesala(s.r); },
  va(w, s) { const l = s.r && this.en(s.r); if (!l || l[0].s.u !== s.u) return; const no = [0, 1, 2, 3, 4].filter(h => !l.some(x => x.s.h === h)); for (const x of l) { if (x.s.h < 0) x.s.h = no.shift(); x.s.re = x.s.rt = Date.now(); x.s.rj = 0; x.w.serializeAttachment(x.s); } this.dicesala(s.r); for (const x of l) this.da(x.w, {k: "va"}); },
  fin(w, s, d) {
    const l = s.r && this.en(s.r); if (!l || !s.re) return; for (const x of l) { x.s.re = 0; x.w.serializeAttachment(x.s); } this.dicesala(s.r); },
  // Cayó un jefe: un cofre para cada uno, la marca de cada quien y, si van dos o más del mismo clan, el punto del clan. Entre jefe y jefe tiene que pasar un tiempo creíble.
  jefe(w, s, d) {
    const l = s.r && this.en(s.r), fase = FASES.indexOf(d.p); if (!l || !s.re || l[0].s.u !== s.u || fase < 0 || (s.rj || 0) > fase || Date.now() - s.rt < (+this.env.MAZ_MIN || MIN)) return;
    const dif = Math.min(2, Math.max(0, s.rd | 0)), t = Math.round((Date.now() - s.re) / 1000); for (const x of l) { x.s.rj = fase + 1; x.s.rt = Date.now(); x.w.serializeAttachment(x.s); if (!d.g) this.marca(x.s.id, dif, d.p, t); this.da(x.w, this.cofre(x.s.id, fase, dif)); this.da(x.w, this.mio(x.s.id)); }
    if (fase === 0) { const c = new Map(); for (const x of l) { const k = this.clanDe(x.s.id); if (k) c.set(k, (c.get(k) || 0) + 1); } for (const [k, n] of c) if (n > 1) this.limpio(k); }
  },
  top(w) { this.da(w, {k: "top", l: this.mejores()}); },
  dif(w, s, d) { const l = s.r && this.en(s.r); if (l?.[0].s.u === s.u && !s.re && [0, 1, 2].includes(d.d)) this.todaSala(s.r, x => { x.rd = d.d; }); },
  // Ponerse o quitarse un objeto, o comprar con polvo uno que falta.
  pon(w, s, d) {
    const x = OBJ[d.o], tengo = x && this.q("SELECT 1 FROM botin WHERE quien = ? AND o = ?", s.id, d.o).length, g = this.mazg(s.id); if (!x) return;
    if (d.c) { if (tengo || g.polvo < PRECIO[x.r]) return; this.q("UPDATE mazg SET polvo = polvo - ? WHERE quien = ?", PRECIO[x.r], s.id); this.q("INSERT INTO botin VALUES (?, ?, ?)", s.id, d.o, Math.floor(Date.now() / 1000)); return this.da(w, this.mio(s.id)); }
    if (!tengo) return; if (g.eq[x.t] === d.o) delete g.eq[x.t]; else g.eq[x.t] = d.o; this.q("INSERT INTO mazg (quien, eq) VALUES (?, ?) ON CONFLICT(quien) DO UPDATE SET eq = excluded.eq", s.id, JSON.stringify(g.eq)); s.eq = g.eq; w.serializeAttachment(s); this.da(w, this.mio(s.id)); if (s.r) this.dicesala(s.r);
  },
  // Abrir la sala para que entre cualquiera.
  pub(w, s, d) { const l = s.r && this.en(s.r); if (l?.[0].s.u === s.u) this.todaSala(s.r, x => { x.ra = d.a ? 1 : 0; }); },
  otra(w, s) { this.abre(w, s, ""); },
  clan(w, s) { if (s.cl) this.alClan(w, s); },
  ir(w, s, d) { const x = this.salas().find(y => y.id === d.r); if (x?.abierta) this.entra(w, s, d.r); else this.da(w, {k: "err", t: "no-sala"}); },
  salas(w) { this.da(w, {k: "salas", l: this.salasLibres()}); }
};
