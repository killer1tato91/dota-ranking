// Mensajes de persona a persona. Se guardan 90 días y hasta 200 por conversación. Quien bloquea a otro no recibe nada suyo.
import {Mazmorra} from "./mazmorra.js";
import {ACCIONES} from "./sala.js";

const DIA = 864e5, GUARDA = 200, NUEVOS = 20, MAX = 500;
const limpia = t => typeof t === "string" ? t.normalize("NFC").replace(/[\p{C}\p{Zl}\p{Zp}]/gu, "").replace(/\s+/g, " ").trim().slice(0, MAX) : "", par = (a, b) => a < b ? a + "." + b : b + "." + a, idBien = n => Number.isInteger(n) && n > 0 && n <= 4294967295;

export class Privado extends Mazmorra {
  constructor(ctx, env) {
    super(ctx, env); const q = ctx.storage.sql;
    q.exec("CREATE TABLE IF NOT EXISTS privados (n INTEGER PRIMARY KEY AUTOINCREMENT, par TEXT NOT NULL, de INTEGER NOT NULL, a INTEGER NOT NULL, t TEXT NOT NULL, at INTEGER NOT NULL)"); q.exec("CREATE INDEX IF NOT EXISTS privados_par ON privados (par, n)");
    q.exec("CREATE TABLE IF NOT EXISTS charlas (quien INTEGER NOT NULL, con INTEGER NOT NULL, visto INTEGER NOT NULL DEFAULT 0, ult INTEGER NOT NULL DEFAULT 0, abrio INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (quien, con))");
    q.exec("CREATE TABLE IF NOT EXISTS bloqueos (quien INTEGER NOT NULL, a INTEGER NOT NULL, PRIMARY KEY (quien, a))");
  }
  bloqueo(q, a) { return this.q("SELECT 1 FROM bloqueos WHERE quien = ? AND a = ?", q, a).length > 0; }
  aUno(id, o) { const j = JSON.stringify(o); let n = 0; for (const x of this.todas()) if (x.s.id === id) { this.da(x.w, j); n++; } return n; }
  charlasDe(id) {
    const on = new Set(this.todas().map(x => x.s.id));
    return {k: "pms", l: this.q("SELECT con, visto, ult FROM charlas WHERE quien = ? AND ult > 0 ORDER BY ult DESC LIMIT 50", id).map(x => { const m = this.q("SELECT de, t, at FROM privados WHERE n = ?", x.ult)[0]; return m && [x.con, this.apodo(x.con), m.de === id ? 1 : 0, m.t.slice(0, 80), m.at, this.q("SELECT COUNT(*) AS n FROM privados WHERE par = ? AND n > ? AND a = ?", par(id, x.con), x.visto, id)[0].n, on.has(x.con) ? 1 : 0]; }).filter(Boolean), b: this.q("SELECT a FROM bloqueos WHERE quien = ?", id).map(x => [x.a, this.apodo(x.a)])};
  }
  lei(id, con) { this.q("UPDATE charlas SET visto = ult WHERE quien = ? AND con = ?", id, con); }
}

Object.assign(ACCIONES, {
  pms(w, s) { const a = Date.now(); if (a - (this.limpioP || 0) > DIA) { this.limpioP = a; this.q("DELETE FROM privados WHERE at < ?", a - 90 * DIA); this.q("DELETE FROM charlas WHERE ult > 0 AND ult NOT IN (SELECT n FROM privados)"); } this.da(w, this.charlasDe(s.id)); },
  pmh(w, s, d) { if (!idBien(d.a)) return; this.lei(s.id, d.a); this.da(w, {k: "pmh", a: d.a, n: this.apodo(d.a), l: this.q("SELECT n, de, t, at FROM privados WHERE par = ? ORDER BY n DESC LIMIT 80", par(s.id, d.a)).reverse().map(x => [x.n, x.de, x.t, x.at])}); this.da(w, this.charlasDe(s.id)); },
  pmv(w, s, d) { if (idBien(d.a)) { this.lei(s.id, d.a); this.da(w, this.charlasDe(s.id)); } },
  pm(w, s, d) {
    const e = t => this.da(w, {k: "err", t}), t = limpia(d.t), a = Date.now(); if (!idBien(d.a) || d.a === s.id || !t) return; if (this.callado(s.id)) return e("callado");
    if (!this.persona(d.a)) return e("pm-no"); if (this.bloqueo(s.id, d.a)) return e("pm-tu"); if (this.bloqueo(d.a, s.id)) return e("pm-bloq");
    // Escribir a gente nueva tiene un tope por día, para que nadie mande publicidad.
    const ya = this.q("SELECT ult FROM charlas WHERE quien = ? AND con = ?", s.id, d.a)[0]; if (!ya && this.q("SELECT COUNT(*) AS n FROM charlas WHERE quien = ? AND abrio > ?", s.id, a - DIA)[0].n >= NUEVOS) return e("pm-tope");
    const p = par(s.id, d.a); this.q("INSERT INTO privados (par, de, a, t, at) VALUES (?, ?, ?, ?, ?)", p, s.id, d.a, t, a); const n = this.q("SELECT MAX(n) AS n FROM privados WHERE par = ?", p)[0].n;
    this.q("INSERT INTO charlas (quien, con, visto, ult, abrio) VALUES (?, ?, ?, ?, ?) ON CONFLICT(quien, con) DO UPDATE SET ult = excluded.ult, visto = excluded.visto", s.id, d.a, n, n, ya ? 0 : a); this.q("INSERT INTO charlas (quien, con, ult) VALUES (?, ?, ?) ON CONFLICT(quien, con) DO UPDATE SET ult = excluded.ult", d.a, s.id, n);
    this.q("DELETE FROM privados WHERE par = ? AND n NOT IN (SELECT n FROM privados WHERE par = ? ORDER BY n DESC LIMIT ?)", p, p, GUARDA);
    const o = {k: "pm", de: s.id, a: d.a, m: [n, s.id, t, a]}; this.aUno(s.id, {...o, n: this.apodo(d.a)}); const on = this.aUno(d.a, {...o, n: s.n}), av = [[d.a], [`Mensaje de ${s.n}`, t.slice(0, 140)], [`Message from ${s.n}`, t.slice(0, 140)], "pm" + s.id]; if (on) this.soloApp(...av); else this.manda(...av);   // la app decide si lo enseña: no, si ya tienes la página delante
  },
  bloq(w, s, d) { if (!idBien(d.a) || d.a === s.id) return; if (d.si && this.q("SELECT COUNT(*) AS n FROM bloqueos WHERE quien = ?", s.id)[0].n < 500) this.q("INSERT INTO bloqueos VALUES (?, ?) ON CONFLICT DO NOTHING", s.id, d.a); else this.q("DELETE FROM bloqueos WHERE quien = ? AND a = ?", s.id, d.a); this.da(w, this.charlasDe(s.id)); },
  // Invitar a alguien al canal donde estoy.
  invi(w, s, d) { const c = this.q("SELECT id, nombre, tipo FROM canales WHERE id = ?", s.c)[0]; if (!idBien(d.a) || !c || c.tipo === "clan" && this.clanDe(d.a) !== s.c.slice(2)) return this.da(w, {k: "err", t: "inv-no"}); if (this.callado(s.id) || this.bloqueo(d.a, s.id)) return this.da(w, {k: "err", t: "pm-bloq"}); this.da(w, {k: "err", t: this.aUno(d.a, {k: "invi", n: s.n, de: s.id, c: c.id, cn: c.nombre}) ? "inv-si" : "inv-off"}); }
});
