// El chat por canales, los permisos y los torneos. Todo pasa por aquí: el servidor sabe quién es cada uno por su sesión de Steam.
// Se entra al lobby, donde no se habla. Cada quien crea su canal debajo. La voz va de navegador a navegador dentro del canal,
// en una sala cuya clave solo reciben los que están dentro.
import {Internacional} from "./internacional.js";

const DUENO = 1103884583, NIVEL = {dueno: 3, admin: 2, mod: 1}, HISTORIA = 60, CUPO = {user: 12, torneo: 30, clan: 40}, CANALES = 300, SEMANA = 6048e5;
const limpia = (t, n) => typeof t === "string" ? t.normalize("NFC").replace(/[\p{C}\p{Zl}\p{Zp}]/gu, "").replace(/\s+/g, " ").trim().slice(0, n) : "";
const azar = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, "0")).join("");
const idBien = n => Number.isInteger(n) && n > 0 && n <= 4294967295;

// Lo que va de una lista a la siguiente: g y ca, los que entran o cambian; x y cx, los que se van. null si todo sigue igual.
function cambios(a, b) {
  const d = {k: "sd"}, par = (x, y, si, no) => { const m = new Map(x.map(e => [e[0], JSON.stringify(e)])), f = y.filter(e => m.get(e[0]) !== JSON.stringify(e)), q = new Set(y.map(e => e[0])), z = x.filter(e => !q.has(e[0])).map(e => e[0]); if (f.length) d[si] = f; if (z.length) d[no] = z; };
  par(a.gente, b.gente, "g", "x"); par(a.canales, b.canales, "ca", "cx");
  if (a.total !== b.total) d.t = b.total;
  const n = {}; for (const k of new Set([...Object.keys(a.n), ...Object.keys(b.n)])) if (a.n[k] !== b.n[k]) n[k] = b.n[k] || 0; if (Object.keys(n).length) d.n = n;
  if (JSON.stringify(a.busca) !== JSON.stringify(b.busca)) d.b = b.busca;
  return Object.keys(d).length > 1 ? d : null;
}

export class Sala extends Internacional {
  constructor(ctx, env) {
    super(ctx, env);
    const q = ctx.storage.sql;
    for (const t of ["roles (id INTEGER PRIMARY KEY, rol TEXT NOT NULL)", "canales (id TEXT PRIMARY KEY, nombre TEXT NOT NULL, dueno INTEGER NOT NULL, tipo TEXT NOT NULL, clave TEXT NOT NULL, visto INTEGER NOT NULL)",
      "textos (id TEXT PRIMARY KEY, canal TEXT NOT NULL, at INTEGER NOT NULL, m TEXT NOT NULL)", "torneos (k TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL)",
      "callados (id INTEGER PRIMARY KEY, hasta INTEGER NOT NULL)", "ocultos (id INTEGER PRIMARY KEY)", "estado (k TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL, quien INTEGER NOT NULL)"]) q.exec("CREATE TABLE IF NOT EXISTS " + t);
    q.exec("CREATE INDEX IF NOT EXISTS textos_canal ON textos (canal, at)");
    if (!this.lee("roles-1", 0)) { q.exec("INSERT INTO roles VALUES (1138273802, 'admin') ON CONFLICT(id) DO NOTHING"); this.pone("roles-1", 1); }
    // El canal Soporte está siempre.
    q.exec("INSERT INTO canales VALUES ('soporte', 'Soporte', 0, 'torneo', ?, ?) ON CONFLICT(id) DO NOTHING", azar(16), Date.now());
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    this.ritmo = new WeakMap(); this.reloj = null;
  }
  q(s, ...a) { return this.ctx.storage.sql.exec(s, ...a).toArray(); }
  rol(id) { return id === DUENO ? "dueno" : this.q("SELECT rol FROM roles WHERE id = ?", id)[0]?.rol || ""; }
  nivel(id) { return NIVEL[this.rol(id)] || 0; }
  ocultos() { return this.q("SELECT id FROM ocultos").map(x => x.id); }
  torneos() { return Object.fromEntries(this.q("SELECT k, v, at FROM torneos").map(x => [x.k, {v: JSON.parse(x.v), at: x.at}])); }
  apodo(id) { return this.persona(id)?.nombre || this.busca(id) || String(id); }
  todas() { return this.ctx.getWebSockets().filter(w => w.readyState === 1).map(w => ({w, s: w.deserializeAttachment()})).filter(x => x.s); }
  da(w, o) { try { w.send(typeof o === "string" ? o : JSON.stringify(o)); } catch (e) {} }

  async fetch(req) {
    const id = +req.headers.get("X-Id"), n = decodeURIComponent(req.headers.get("X-Nombre") || "");
    if (!idBien(id) || !n || req.headers.get("Upgrade") !== "websocket") return new Response(null, {status: 400});
    const mias = this.ctx.getWebSockets(String(id));
    if (this.ctx.getWebSockets().length > 8000) return new Response(null, {status: 503});
    if (mias.length > 4) try { mias[0].close(4001, "otra pestaña"); } catch (e) {}
    const [c, w] = Object.values(new WebSocketPair()), u = azar(8);
    this.ctx.acceptWebSocket(w, [String(id)]);
    w.serializeAttachment({u, id, n, c: "lobby", f: 0, tv: null, at: Date.now(), df: +req.headers.get("X-Dif") ? 1 : 0});
    this.da(w, {k: "hola", u, rol: this.rol(id), callado: this.callado(id), est: Object.fromEntries(this.q("SELECT k, v, at FROM estado ORDER BY at DESC LIMIT 500").map(x => [x.k, {v: JSON.parse(x.v), at: x.at}]))}); this.alEntrar?.(w, id);
    if (this.nivel(id)) this.da(w, this.admin());
    this.llega(w); this.cambia();
    return new Response(null, {status: 101, webSocket: c});
  }
  llega() {}   // ver clan.js
  callado(id) { const h = this.q("SELECT hasta FROM callados WHERE id = ?", id)[0]?.hasta || 0; return h > Date.now() ? h : 0; }
  admin() {
    return {k: "admin", roles: [[DUENO, this.apodo(DUENO), "dueno"], ...this.q("SELECT id, rol FROM roles ORDER BY rol, id").map(x => [x.id, this.apodo(x.id), x.rol])],
      callados: this.q("SELECT id, hasta FROM callados WHERE hasta > ?", Date.now()).map(x => [x.id, this.apodo(x.id), x.hasta]), ocultos: this.ocultos().map(i => [i, this.apodo(i)])};
  }
  avisaAdmin() { const m = JSON.stringify(this.admin()); for (const {w, s} of this.todas()) if (this.nivel(s.id)) this.da(w, m); }

  // La lista de quién está dónde sale junta, no una vez por cada cambio.
  cambia() { this.reloj ||= setTimeout(() => { this.reloj = null; this.reparte(); }, Math.min(3000, 150 + this.ctx.getWebSockets().length * 3)); }
  reparte() {
    // Una persona sale una sola vez, aunque tenga la página abierta en varios sitios: manda donde habla, donde transmite, donde está en un canal o lo último que abrió.
    const todo = this.todas(), mejor = new Map(), n = {}, vale = s => (s.f & 1 ? 8 : 0) + (s.tv ? 4 : 0) + (s.c !== "lobby" ? 2 : 0), dos = new Set();
    for (const x of todo) { const y = mejor.get(x.s.id); if (y) dos.add(x.s.id); if (!y || vale(x.s) > vale(y.s) || vale(x.s) === vale(y.s) && (x.s.at || 0) > (y.s.at || 0)) mejor.set(x.s.id, x); }
    const t = [...mejor.values()]; for (const {s} of t) n[s.c] = (n[s.c] || 0) + 1;
    const viejos = this.q("SELECT id FROM canales WHERE tipo = 'user' AND visto < ?", Date.now() - SEMANA).filter(x => !n[x.id]);
    viejos.forEach(x => this.quita(x.id));
    const gente = [...t.filter(x => x.s.c !== "lobby").slice(0, 1000), ...t.filter(x => x.s.c === "lobby").sort((x, y) => (x.s.at || 0) - (y.s.at || 0)).slice(0, 200)].map(({s}) => [s.u, s.id, s.n, s.c, s.f, s.tv]);
    const canales = this.q("SELECT id, nombre, tipo, dueno FROM canales WHERE tipo <> 'clan' ORDER BY tipo DESC, visto DESC").map(x => [x.id, x.nombre, x.tipo, x.dueno]), o = {k: "sala", total: t.length, n, gente, canales, busca: this.buscan(n)};
    // El canal de cada clan solo lo ven los suyos.
    const cc = new Map(this.q("SELECT id, nombre, tipo, dueno FROM canales WHERE tipo = 'clan'").map(x => [x.id, [x.id, x.nombre, x.tipo, x.dueno]])), cm = new Map(), de = cc.size ? this.memoD ||= new Map(this.q("SELECT id, clan FROM clanm").map(x => [x.id, "c-" + x.clan])) : new Map();
    // A quien ya tiene la lista (df 2) le llega solo lo que cambió. La lista completa va una vez, al entrar; df 0 son páginas viejas, que la piden siempre entera.
    const antes = this.ult ||= this.lee("lista-ult", null), c = antes && cambios(antes, o), dif = c && JSON.stringify(c); let m = "";
    for (const {w, s} of todo) {
      const k = cc.get(de.get(s.id));
      if (s.df === 2 && antes) {
        const cl = k ? JSON.stringify(k) : "";
        if (cl !== (s.cl || "")) { s.cl = cl; w.serializeAttachment(s); this.da(w, {...c || {k: "sd"}, cl: k || 0}); } else if (dif) this.da(w, dif);
        continue;
      }
      if (s.df) { s.df = 2; s.cl = k ? JSON.stringify(k) : ""; w.serializeAttachment(s); }
      // En una página vieja con varias pestañas, cada una se ve a sí misma, no a la otra. Las nuevas lo hacen solas.
      else if (dos.has(s.id) && mejor.get(s.id).s.u !== s.u) { this.da(w, {...o, canales: k ? [k, ...canales] : canales, gente: [[s.u, s.id, s.n, s.c, s.f, s.tv], ...gente.filter(g => g[1] !== s.id)]}); continue; }
      if (!k) { this.da(w, m ||= JSON.stringify(o)); continue; }
      if (!cm.has(k[0])) cm.set(k[0], JSON.stringify({...o, canales: [k, ...canales]})); this.da(w, cm.get(k[0]));
    }
    this.ult = o;
    // Se guarda cuando hay calma, antes de que el servidor se duerma, para no volver a mandarla entera al despertar.
    if (c || !antes) { clearTimeout(this.calma); this.calma = setTimeout(() => this.pone("lista-ult", this.ult), 4000); }
  }
  buscan() { return []; }   // ver equipo.js
  quita(c) { this.q("DELETE FROM canales WHERE id = ?", c); this.q("DELETE FROM textos WHERE canal = ?", c); }
  mueve(w, s, c, aviso) {
    s.c = c; s.f &= 4; w.serializeAttachment(s);
    const x = c === "lobby" ? null : this.q("SELECT clave FROM canales WHERE id = ?", c)[0];
    if (x) this.q("UPDATE canales SET visto = ? WHERE id = ?", Date.now(), c);
    this.da(w, {k: "canal", c, clave: x?.clave || "", hist: x ? this.q("SELECT m FROM textos WHERE canal = ? ORDER BY at", c).map(y => JSON.parse(y.m)) : [], aviso: aviso || ""});
    this.cambia();
  }
  crea(id, n, tipo, dueno) { this.q("INSERT INTO canales VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET nombre = excluded.nombre", id, n, dueno, tipo, azar(16), Date.now()); }
  cierra(c, aviso) { for (const {w, s} of this.todas()) if (s.c === c) this.mueve(w, s, "lobby", aviso); this.quita(c); this.cambia(); }

  webSocketMessage(w, t) {
    const s = w.deserializeAttachment(); if (!s || typeof t !== "string" || t.length > 70000) return;
    // Cuarenta acciones de golpe, que al entrar cada parte de la página pide lo suyo, y luego dos por segundo.
    const a = Date.now(), r = this.ritmo.get(w) || {t: a, n: 40}; r.n = Math.min(40, r.n + (a - r.t) / 500); r.t = a; this.ritmo.set(w, r);
    let l; try { l = JSON.parse(t); } catch (e) { return; }
    // Lo que la página pide junto llega en un solo mensaje. Cada cosa cuenta igual.
    const e = []; for (const d of Array.isArray(l) ? l.slice(0, 60) : [l]) {
      if (r.n < 1) { this.da(w, {k: "err", t: "rapido"}); break; } r.n--;
      const f = d && typeof d === "object" && Object.hasOwn(ACCIONES, d.k) && ACCIONES[d.k]; if (f) e.push(f.call(this, w, e.length ? w.deserializeAttachment() || s : s, d));
    }
    if (e.length) return e.length > 1 ? Promise.all(e) : e[0];
  }
  webSocketClose(w) { try { w.close(); } catch (e) {} this.cambia(); }
  webSocketError() { this.cambia(); }
}

export const ACCIONES = {
  // Voz encendida, silenciado, jugando y dónde transmite.
  yo(w, s, d) { s.f = (d.voice && s.c !== "lobby" && !this.callado(s.id) ? 1 : 0) | (d.muted ? 2 : 0) | (d.playing ? 4 : 0); s.tv = d.tv && JSON.stringify(d.tv).length < 900 ? d.tv : null; w.serializeAttachment(s); this.cambia(); },
  ir(w, s, d) {
    if (d.c === s.c) return;
    if (d.c === "lobby") return this.mueve(w, s, "lobby");
    const c = typeof d.c === "string" && this.q("SELECT tipo FROM canales WHERE id = ?", d.c)[0]; if (!c) return this.da(w, {k: "err", t: "no-canal"});
    if (c.tipo === "clan" && "c-" + this.clanDe(s.id) !== d.c) return this.da(w, {k: "err", t: "clan-no"});
    if (this.todas().filter(x => x.s.c === d.c).length >= CUPO[c.tipo] && !this.nivel(s.id)) return this.da(w, {k: "err", t: "lleno"});
    this.mueve(w, s, d.c);
  },
  crea(w, s, d) {
    const n = limpia(d.n, 24), tipo = d.tipo === "torneo" ? "torneo" : "user"; if (!n) return;
    if (this.callado(s.id)) return this.da(w, {k: "err", t: "callado"});
    if (tipo === "torneo" && !this.nivel(s.id)) return this.da(w, {k: "err", t: "permiso"});
    if (tipo === "user" && this.q("SELECT 1 FROM canales WHERE dueno = ? AND tipo = 'user'", s.id).length) return this.da(w, {k: "err", t: "ya-tienes"});
    if (this.q("SELECT COUNT(*) AS n FROM canales WHERE tipo <> 'clan'")[0].n >= CANALES) return this.da(w, {k: "err", t: "muchos"});
    const c = azar(5); this.crea(c, n, tipo, s.id); this.mueve(w, s, c);
  },
  borra(w, s, d) { if (d.c === "soporte" || /^c-/.test(d.c)) return; const c = this.q("SELECT id, dueno, tipo FROM canales WHERE id = ?", String(d.c))[0]; if (c && (this.nivel(s.id) || c.tipo === "user" && c.dueno === s.id)) this.cierra(c.id, "cerrado"); },
  saca(w, s, d) {
    const x = this.todas().find(y => y.s.u === d.u); if (!x || x.s.c === "lobby") return;
    const c = this.q("SELECT dueno FROM canales WHERE id = ?", x.s.c)[0], m = this.nivel(s.id), o = this.nivel(x.s.id);
    if (!(m > o || c?.dueno === s.id && !o) || x.s.id === s.id) return;
    const donde = x.s.c, clave = azar(16); this.mueve(x.w, x.s, "lobby", "sacado");
    // Clave nueva, para que no siga oyendo la voz.
    this.q("UPDATE canales SET clave = ? WHERE id = ?", clave, donde);
    for (const y of this.todas()) if (y.s.c === donde) this.da(y.w, {k: "clave", c: donde, clave});
  },
  msg(w, s, d) {
    const m = d.m, h = this.callado(s.id); if (h) return this.da(w, {k: "callado", hasta: h});
    if (s.c === "lobby" || !m || typeof m.id !== "string" || !/^[\w-]{8,59}$/.test(m.id) || !Number.isFinite(m.at) || Math.abs(m.at - Date.now()) > 3e5) return;
    const t = limpia(m.t, 500); if (!t || m.p !== s.id) return;
    const o = {id: m.id, n: s.n, p: s.id, t, at: Math.round(m.at), s: String(m.s || "").slice(0, 120)};
    this.q("INSERT INTO textos VALUES (?, ?, ?, ?) ON CONFLICT(id) DO NOTHING", o.id, s.c, o.at, JSON.stringify(o));
    this.q("DELETE FROM textos WHERE canal = ? AND id NOT IN (SELECT id FROM textos WHERE canal = ? ORDER BY at DESC LIMIT ?)", s.c, s.c, HISTORIA);
    const j = JSON.stringify({k: "msg", m: o}); for (const x of this.todas()) if (x.s.c === s.c && x.w !== w) this.da(x.w, j);
  },
  // Grupos (g), en qué grupo está cada uno (m), rol en el juego (r) y contratos (c). Cada quien cambia lo suyo; el equipo, todo.
  est(w, s, d) {
    if (!d.o || typeof d.o !== "object") return;
    const o = {}, m = this.nivel(s.id), a = Date.now();
    for (const [k, e] of Object.entries(d.o).slice(0, 60)) {
      const x = /^([gmrc]):([\w-]{1,36})$/.exec(k); if (!x || !e || !Number.isFinite(e.at) || e.at > a + 3e5) continue;
      const v = JSON.stringify(e.v ?? null), ya = this.q("SELECT at, quien FROM estado WHERE k = ?", k)[0];
      if (v.length > 200 || ya && ya.at >= e.at || !m && (x[1] === "g" ? ya && ya.quien !== s.id : +x[2] !== s.id)) continue;
      this.q("INSERT INTO estado VALUES (?, ?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", k, v, Math.round(e.at), s.id); o[k] = {v: e.v ?? null, at: Math.round(e.at)};
    }
    if (Object.keys(o).length) { const j = JSON.stringify({k: "est", o}); for (const x of this.todas()) if (x.w !== w) this.da(x.w, j); }
  },
  // Torneos: solo el equipo. Cada torneo trae su canal.
  tor(w, s, d) {
    if (!this.nivel(s.id)) return this.da(w, {k: "err", t: "permiso"});
    if (typeof d.c !== "string" || !/^(t:[\w-]{1,12}|x:[\w-]{1,12}\.\w{1,12})$/.test(d.c)) return;
    const v = JSON.stringify(d.v ?? null), at = Date.now(), id = d.c.slice(2).split(".")[0]; if (v.length > 9000) return;
    if (d.c[0] === "t" && d.v === null) { this.q("DELETE FROM torneos WHERE k = ? OR k LIKE ?", d.c, `x:${id}.%`); this.cierra("t-" + id, "cerrado"); }
    else {
      if (d.c[0] === "t" && this.q("SELECT COUNT(*) AS n FROM torneos WHERE k LIKE 't:%'")[0].n >= 100) return this.da(w, {k: "err", t: "muchos"});
      this.q("INSERT INTO torneos VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", d.c, v, at);
      if (d.c[0] === "t") { this.crea("t-" + id, limpia(d.v?.n, 24) || "Torneo", "torneo", s.id); this.cambia(); }
    }
    const j = JSON.stringify({k: "tor", o: {[d.c]: {v: d.v ?? null, at}}}); for (const x of this.todas()) this.da(x.w, j);
  },
  // Permisos: el dueño pone administradores y moderadores; un administrador, solo moderadores.
  rol(w, s, d) {
    const m = this.nivel(s.id), n = NIVEL[d.rol] || 0; if (!idBien(d.id) || d.id === DUENO || !["admin", "mod", ""].includes(d.rol) || m < 2 || m <= n || m <= this.nivel(d.id)) return this.da(w, {k: "err", t: "permiso"});
    if (n) this.q("INSERT INTO roles VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET rol = excluded.rol", d.id, d.rol); else this.q("DELETE FROM roles WHERE id = ?", d.id);
    for (const x of this.todas()) if (x.s.id === d.id) this.da(x.w, {k: "rol", rol: this.rol(d.id)});
    this.avisaAdmin();
  },
  calla(w, s, d) {
    const m = this.nivel(s.id); if (!idBien(d.id) || !m || m <= this.nivel(d.id)) return this.da(w, {k: "err", t: "permiso"});
    const h = Date.now() + Math.min(525600, Math.max(0, +d.min || 0)) * 6e4; this.q("DELETE FROM callados WHERE id = ? OR hasta < ?", d.id, Date.now());
    if (+d.min > 0) this.q("INSERT INTO callados VALUES (?, ?)", d.id, h);
    for (const x of this.todas()) if (x.s.id === d.id) { if (+d.min > 0) { x.s.f &= 6; x.w.serializeAttachment(x.s); } this.da(x.w, {k: "callado", hasta: this.callado(d.id)}); }
    this.cambia(); this.avisaAdmin();
  },
  oculta(w, s, d) {
    if (!idBien(d.id) || this.nivel(s.id) < 2 || this.nivel(d.id)) return this.da(w, {k: "err", t: "permiso"});
    if (d.si) this.q("INSERT INTO ocultos VALUES (?) ON CONFLICT(id) DO NOTHING", d.id); else this.q("DELETE FROM ocultos WHERE id = ?", d.id);
    this.avisaAdmin();
  }
};
