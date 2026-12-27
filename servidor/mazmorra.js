// La Mazmorra en grupo: arma las salas de hasta 5 héroes y presenta a los jugadores entre sí. La partida va de navegador a navegador; si dos no logran conectarse, sus mensajes pasan por aquí.
// Quien es de un clan entra solo a la sala de su clan. Si está llena, abre otra del mismo clan. Puede irse a jugar con otros cuando quiera.
import {Clan} from "./clan.js";
import {GOBJ} from "./gemas.js";
import {conBotin, OBJ, FASES, PRECIO, RAREZA, GRATIS, SUSC} from "./botin.js";

// Además hay dos modos contra otros: todos contra todos (hasta 10; lo que falte lo llenan bots) y grupo contra grupo (dos salas bajan a la vez y gana la que venza primero al jefe del piso 3).
const CUPO = 5, ARENA = 10, ESPERA = 25e3, SALAS = 500, MIN = 15e4, SALA = ["rc", "re", "rt", "rj", "rd", "ra", "rm", "rz", "rn", "rq", "rv", "rs"];
const azar = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, "0")).join("");

export class Mazmorra extends conBotin(Clan) {
  constructor(ctx, env) { super(ctx, env); this.salasZ = null; }
  todas() { return super.todas().filter(x => !x.s.mz); }
  mz() { return this.ctx.getWebSockets("mz").filter(w => w.readyState === 1).map(w => ({w, s: w.deserializeAttachment()})).filter(x => x.s); }
  // Cada conexión guarda en qué sala está y los datos de esa sala, así sobrevive aunque el servidor se duerma.
  en(r) { return this.mz().filter(x => x.s.r === r).sort((a, b) => a.s.at - b.s.at); }
  salas() { const m = new Map(); for (const x of this.mz()) { if (!x.s.r) continue; const y = m.get(x.s.r) || {id: x.s.r, clan: x.s.rc, est: x.s.re || 0, n: 0, de: "", h: []}; y.n++; y.m = x.s.rm || 0; y.q = x.s.rq || 0; y.z = x.s.rz || 0; y.de ||= x.s.n; y.h.push(x.s.h); y.abierta = y.abierta || x.s.ra; m.set(x.s.r, y); } return [...m.values()]; }
  async fetch(req) {
    if (req.headers.get("X-Maz") !== "1") return super.fetch(req);
    const id = +req.headers.get("X-Id"), n = decodeURIComponent(req.headers.get("X-Nombre") || ""); if (!id || !n || req.headers.get("Upgrade") !== "websocket") return new Response(null, {status: 400});
    // Una sola partida por persona.
    for (const x of this.mz()) if (x.s.id === id) { this.deja(x.w, x.s); try { x.w.close(4001, "otra ventana"); } catch (e) {} }
    const [c, w] = Object.values(new WebSocketPair()), u = azar(6), cl = this.clanDe(id), k = cl && this.clan(cl); this.ctx.acceptWebSocket(w, ["mz"]); const s = {mz: 1, u, id, n, r: "", h: -1, at: Date.now(), cl, ct: k?.tag || "", eq: this.mazg(id).eq}; w.serializeAttachment(s);
    this.da(w, {k: "hola", u, id, n, clan: k ? [cl, k.nombre, k.tag] : null, salas: this.salasLibres(), cat: {...OBJ, ...GOBJ}, rar: RAREZA, precio: PRECIO, pos: [GRATIS, SUSC], mio: this.mio(id), top: this.mejores(), dar: this.duelistas(1), dgr: this.duelistas(2), cu: this.cuantos()});
    if (cl) this.alClan(w, s); return new Response(null, {status: 101, webSocket: c});
  }
  salasLibres() { return this.salas().filter(x => x.n < CUPO && x.abierta && !x.m).slice(0, 40).map(x => [x.id, x.de, x.n, x.est, x.clan ? this.clan(x.clan)?.tag || "" : ""]); }
  alClan(w, s) { const x = this.salas().filter(y => y.clan === s.cl && y.n < CUPO && !y.m).sort((a, b) => b.n - a.n)[0]; if (x) return this.entra(w, s, x.id); this.abre(w, s, s.cl); this.llamaClan(s); }
  // A los del clan que tienen la página abierta les sale el aviso con el botón para entrar.
  llamaClan(s) { const g = new Set(this.genteDe(s.cl).map(x => x.id)); for (const x of this.todas()) if (g.has(x.s.id) && x.s.id !== s.id) this.da(x.w, {k: "mazm", n: s.n}); }
  // Cuánta gente hay esperando o jugando contra otros.
  cuantos() { let a = 0, j = 0, g = 0; for (const x of this.salas()) { if (x.m) x.est ? j += x.n : a += x.n; else if (x.q) g++; } return {k: "cu", a, j, g}; }
  // A una sala de todos contra todos que esté esperando, o una nueva.
  arena(w, s) {
    const x = this.salas().filter(y => y.m && !y.est && y.n < ARENA && y.id !== s.r).sort((a, b) => b.n - a.n)[0]; if (s.r && s.rm && !s.re) return this.dicesala(s.r);
    if (x) { this.entra(w, s, x.id); const l = this.en(x.id), z = Math.max(s.rz, Date.now() + 8e3); if (z !== s.rz) this.todaSala(x.id, y => { y.rz = z; }); return l; }
    this.abre(w, s, "", 1);
  }
  // Dos grupos que buscan rival bajan a la vez, con el mismo piso.
  empareja(r) {
    const l = this.salas().filter(x => x.q && !x.est && !x.m && x.id !== r), yo = this.salas().find(x => x.id === r); if (!yo || !l.length) return; const o = l.sort((a, b) => Math.abs(a.n - yo.n) - Math.abs(b.n - yo.n) || a.q - b.q)[0], a = Date.now(), sem = Math.floor(Math.random() * 1e9);
    const nom = x => x.clan ? this.clan(x.clan)?.nombre || x.de : x.n > 1 ? `El grupo de ${x.de}` : x.de;
    for (const [x, y] of [[yo, o], [o, yo]]) { const g = this.en(x.id); this.reparteH(g); for (const p of g) { Object.assign(p.s, {re: a, rt: a, rj: 0, rd: 0, rq: 0, ra: 0, rv: y.id, rs: sem, rn: g.length}); p.w.serializeAttachment(p.s); } this.dicesala(x.id); for (const p of g) this.da(p.w, {k: "va", sem, riv: nom(y)}); }
  }
  reparteH(l) { const m = l[0]?.s.rm, no = [0, 1, 2, 3, 4].filter(h => !l.some(x => x.s.h === h)); for (const x of l) if (x.s.h < 0) x.s.h = m ? Math.floor(Math.random() * 5) : no.shift(); }
  // Si una sala que competía se queda vacía, la otra sigue por su cuenta.
  seFue(r) { if (this.en(r).length) return; for (const x of this.mz()) if (x.s.rv === r) { x.s.rv = ""; x.w.serializeAttachment(x.s); this.da(x.w, {k: "ven", g: 2}); } }
  abre(w, s, clan, m) { if (this.salas().length >= SALAS) return this.da(w, {k: "err", t: "muchos"}); this.deja(w, s); Object.assign(s, {r: azar(5), rc: clan || "", re: 0, rt: 0, rj: 0, rd: 0, ra: 0, rm: m ? 1 : 0, rz: m ? Date.now() + ESPERA : 0, rn: 0, rq: 0, rv: "", rs: 0, h: -1, at: Date.now()}); w.serializeAttachment(s); this.dicesala(s.r); }
  entra(w, s, r) { const l = this.en(r); if (!l.length) return this.da(w, {k: "err", t: "no-sala"}); if (l.length >= (l[0].s.rm ? ARENA : CUPO) || l[0].s.rm && l[0].s.re) return this.da(w, {k: "err", t: "lleno"}); this.deja(w, s); const a = l[0].s; for (const k of SALA) s[k] = a[k]; Object.assign(s, {r, h: -1, at: Date.now()}); w.serializeAttachment(s); this.dicesala(r); }
  deja(w, s) { if (!s.r) return; const r = s.r; s.r = ""; s.h = -1; s.rm = s.re = s.rq = 0; s.rv = ""; try { w.serializeAttachment(s); } catch (e) {} this.dicesala(r); this.seFue(r); }
  // El primero de la lista es el que lleva la partida. Si se va, sigue el siguiente.
  dicesala(r) { const l = this.en(r); if (!l.length) return; const a = l[0].s, m = JSON.stringify({k: "sala", r, clan: a.rc ? this.clan(a.rc)?.nombre || "" : "", est: a.re || 0, dif: a.rd || 0, abierta: a.ra || 0, m: a.rm || 0, z: a.rm && !a.re ? Math.max(0, a.rz - Date.now()) : 0, q: a.rq ? 1 : 0, cu: this.cuantos(), gente: l.map(x => [x.s.u, x.s.id, x.s.n, x.s.h, x.s.ct, x.s.li ? 1 : 0, x.s.eq || {}])}); for (const x of l) this.da(x.w, m); }
  todaSala(r, f) { for (const x of this.en(r)) { f(x.s); x.w.serializeAttachment(x.s); } this.dicesala(r); }
  webSocketMessage(w, t) {
    const s = w.deserializeAttachment(); if (!s?.mz || s.ap) return super.webSocketMessage(w, t); if (typeof t !== "string" || t.length > 90000) return;
    const a = Date.now(), r = this.ritmo.get(w) || {t: a, n: 220}; r.n = Math.min(220, r.n + (a - r.t) / 1000 * 25); r.t = a; this.ritmo.set(w, r); if (r.n < 1) return; r.n--;
    let d; try { d = JSON.parse(t); } catch (e) { return; } const f = d && Object.hasOwn(HACE, d.k) && HACE[d.k]; if (f) return f.call(this, w, s, d);
  }
  webSocketClose(w) { const s = w.deserializeAttachment(); if (!s?.mz) return super.webSocketClose(w); try { w.close(); } catch (e) {} if (s.r) { this.dicesala(s.r); this.seFue(s.r); } }
  webSocketError(w) { const s = w?.deserializeAttachment?.(); if (s?.mz) { if (s.r) this.dicesala(s.r); } else super.webSocketError(); }
}

const HACE = {
  // Mensajes entre dos de la misma sala: para conectarse, o la partida entera si no pueden verse directo.
  a(w, s, d) { if (!s.r) return; const j = JSON.stringify({k: "de", u: s.u, d: d.d}); for (const x of this.en(s.r)) if (x.s.u !== s.u && (d.u === "*" || x.s.u === d.u)) this.da(x.w, j); },
  // Lo mismo, pero juntando lo de varios en un solo envío: [[para quién, [mensajes]]].
  ab(w, s, d) { if (!s.r || !Array.isArray(d.l)) return; const m = new Map(this.en(s.r).map(x => [x.s.u, x.w])); for (const x of d.l.slice(0, 9)) if (Array.isArray(x) && x[0] !== s.u && m.has(x[0]) && Array.isArray(x[1])) this.da(m.get(x[0]), {k: "de", u: s.u, d: {gg: x[1]}}); },
  // Cada héroe, una sola vez por grupo.
  h(w, s, d) { if (!s.r || !Number.isInteger(d.h) || d.h < -1 || d.h > 4) return; if (d.h >= 0 && !s.rm && this.en(s.r).some(x => x.s.u !== s.u && x.s.h === d.h)) return this.da(w, {k: "err", t: "heroe"}); s.h = d.h; w.serializeAttachment(s); this.dicesala(s.r); },
  va(w, s) { const l = s.r && this.en(s.r); if (!l || l[0].s.u !== s.u || s.rm && s.re) return; this.reparteH(l); for (const x of l) { x.s.re = x.s.rt = Date.now(); x.s.rj = 0; x.s.rq = 0; x.s.rn = l.length; x.w.serializeAttachment(x.s); } this.dicesala(s.r); for (const x of l) this.da(x.w, {k: "va"}); },
  fin(w, s, d) {
    const l = s.r && this.en(s.r); if (!l || !s.re) return; for (const x of l) { x.s.re = 0; x.s.rv = ""; x.w.serializeAttachment(x.s); } this.dicesala(s.r); },
  arena(w, s) { this.arena(w, s); },
  cu(w) { this.da(w, this.cuantos()); },
  // El que lleva la partida cuenta cómo quedó: g quién ganó, l [[quién, bajas]]. El cofre es solo si jugaron dos personas o más.
  fina(w, s, d) {
    const l = s.r && s.rm && this.en(s.r); if (!l || !s.re || l[0].s.u !== s.u && !d.x || !Array.isArray(d.l)) return; const b = new Map(d.l.slice(0, ARENA).filter(Array.isArray)), t = Date.now() - s.re;
    for (const x of l) { x.s.re = 0; x.s.rz = Date.now() + 9e5; x.w.serializeAttachment(x.s); if (s.rn < 2 || t < (+this.env.ARENA_MIN || 4e4)) continue; const g = x.s.u === d.g; this.duelo(x.s.id, 1, g, Math.min(9, Math.max(0, b.get(x.s.u) | 0))); if (g) { this.da(x.w, this.cofre(x.s.id, 1, 0)); this.da(x.w, this.mio(x.s.id)); } }
  },
  // Grupo contra grupo: buscar rival, dejar de buscar y contar por dónde van.
  bus(w, s, d) { const l = s.r && !s.rm && this.en(s.r); if (!l || s.re || l[0].s.u !== s.u) return; this.todaSala(s.r, x => { x.rq = d.a ? Date.now() : 0; }); if (d.a) this.empareja(s.r); },
  av(w, s, d) { if (!s.r || !s.rv || this.en(s.r)[0].s.u !== s.u) return; const m = {k: "riv", p: Math.min(3, Math.max(1, d.p | 0)), b: Math.min(100, Math.max(0, d.b | 0))}; for (const x of this.en(s.rv)) this.da(x.w, m); },
  // Cayó un jefe: un cofre para cada uno, la marca de cada quien y, si van dos o más del mismo clan, el punto del clan. Entre jefe y jefe tiene que pasar un tiempo creíble.
  jefe(w, s, d) {
    const l = s.r && this.en(s.r), fase = FASES.indexOf(d.p); if (!l || !s.re || l[0].s.u !== s.u || fase < 0 || (s.rj || 0) > fase || Date.now() - s.rt < (+this.env.MAZ_MIN || MIN)) return;
    const riv = s.rv && fase === 0 ? this.en(s.rv) : null, dif = Math.min(2, Math.max(0, s.rd | 0)), t = Math.round((Date.now() - s.re) / 1000); for (const x of l) { x.s.rj = fase + 1; x.s.rt = Date.now(); x.w.serializeAttachment(x.s); if (!d.g) this.marca(x.s.id, dif, d.p, t); if (riv) { x.s.rv = ""; x.w.serializeAttachment(x.s); this.duelo(x.s.id, 2, 1, 0); this.da(x.w, {k: "ven", g: 1}); } this.da(x.w, this.cofre(x.s.id, riv ? 2 : fase, dif)); this.da(x.w, this.mio(x.s.id)); }
    if (riv) for (const x of riv) { x.s.rv = ""; x.s.re = 0; x.w.serializeAttachment(x.s); this.duelo(x.s.id, 2, 0, 0); this.da(x.w, {k: "ven", g: 0}); }
    if (riv?.length) this.dicesala(riv[0].s.r);
    if (fase === 0) { const c = new Map(); for (const x of l) { const k = this.clanDe(x.s.id); if (k) c.set(k, (c.get(k) || 0) + 1); } for (const [k, n] of c) if (n > 1) this.limpio(k); }
  },
  top(w) { this.da(w, {k: "top", l: this.mejores(), ar: this.duelistas(1), gr: this.duelistas(2)}); },
  dif(w, s, d) { const l = s.r && this.en(s.r); if (l?.[0].s.u === s.u && !s.re && [0, 1, 2].includes(d.d)) this.todaSala(s.r, x => { x.rd = d.d; }); },
  // Ponerse o quitarse un objeto, o comprar con polvo uno que falta.
  pon(w, s, d) {
    const x = OBJ[d.o] || GOBJ[d.o], tengo = x && (x.g ? this.tieneG(s.id, d.o) : this.q("SELECT 1 FROM botin WHERE quien = ? AND o = ?", s.id, d.o).length), g = this.mazg(s.id); if (!x) return;
    if (d.c) { if (x.g || tengo || g.polvo < PRECIO[x.r]) return; this.q("UPDATE mazg SET polvo = polvo - ? WHERE quien = ?", PRECIO[x.r], s.id); this.q("INSERT INTO botin VALUES (?, ?, ?)", s.id, d.o, Math.floor(Date.now() / 1000)); return this.da(w, this.mio(s.id)); }
    if (!tengo) return; if (g.eq[x.t] === d.o) delete g.eq[x.t]; else g.eq[x.t] = d.o; this.q("INSERT INTO mazg (quien, eq) VALUES (?, ?) ON CONFLICT(quien) DO UPDATE SET eq = excluded.eq", s.id, JSON.stringify(g.eq)); s.eq = g.eq; w.serializeAttachment(s); this.da(w, this.mio(s.id)); if (s.r) this.dicesala(s.r);
  },
  // Abrir la sala para que entre cualquiera.
  pub(w, s, d) { const l = s.r && this.en(s.r); if (l?.[0].s.u === s.u) this.todaSala(s.r, x => { x.ra = d.a ? 1 : 0; }); },
  otra(w, s) { this.abre(w, s, ""); },
  // Salir del todos contra todos y volver con los suyos.
  casa(w, s) { if (s.cl) this.alClan(w, s); else this.abre(w, s, ""); },
  clan(w, s) { if (s.cl) this.alClan(w, s); },
  ir(w, s, d) { const x = this.salas().find(y => y.id === d.r); if (x?.abierta && !x.m) this.entra(w, s, d.r); else this.da(w, {k: "err", t: "no-sala"}); },
  salas(w) { this.da(w, {k: "salas", l: this.salasLibres()}); }
};
