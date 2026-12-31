// Las mejores jugadas. El recolector las saca de cada partida (ver recolector.mjs) y aquí se guardan, se ordenan y reciben fuegos.
// Quien no quiere salir en las peores tampoco sale en las mejores: las dos o ninguna. GET /api/jugadas?c=partida.jugador.segundo → sus comentarios.
// GET /api/jugadas → {l: [las mejores de la semana, o del mes si hay pocas], d: días}. Con ?j=partida.jugador.segundo, una sola.
import {Normal} from "./normal.js";
import {ACCIONES} from "./sala.js";

const DIA = 86400, TIPOS = ["3", "4", "5", "ra", "ro", "re", "su", "as", "mf", "mb", "mc", "m0", "mt"], MALA = /^m/, seg = () => Math.floor(Date.now() / 1000), ent = (n, a, b) => Number.isInteger(n) && n >= a && n <= b, limpia = t => typeof t === "string" ? t.normalize("NFC").replace(/[\p{C}\p{Zl}\p{Zp}]/gu, "").replace(/\s+/g, " ").trim().slice(0, 200) : "", CLAVE = /^(\d{1,12})\.(\d{1,10})\.(-?\d{1,5})$/;

export class Jugadas extends Normal {
  constructor(ctx, env) {
    super(ctx, env); const q = ctx.storage.sql;
    q.exec("CREATE TABLE IF NOT EXISTS jugadas (m INTEGER NOT NULL, id INTEGER NOT NULL, t INTEGER NOT NULL, c TEXT NOT NULL, v INTEGER NOT NULL, at INTEGER NOT NULL, h INTEGER NOT NULL, g INTEGER NOT NULL, x TEXT NOT NULL, PRIMARY KEY (m, id, t))"); q.exec("CREATE INDEX IF NOT EXISTS jugadas_at ON jugadas (at)");
    q.exec("CREATE TABLE IF NOT EXISTS fuegos (j TEXT NOT NULL, id INTEGER NOT NULL, PRIMARY KEY (j, id))");
    q.exec("CREATE TABLE IF NOT EXISTS jcom (n INTEGER PRIMARY KEY AUTOINCREMENT, j TEXT NOT NULL, id INTEGER NOT NULL, t TEXT NOT NULL, at INTEGER NOT NULL)"); q.exec("CREATE INDEX IF NOT EXISTS jcom_j ON jcom (j, n)");
    // La primera vez se vuelven a pedir las partidas de los últimos 14 días, que ya tenían nota pero no jugadas.
    if (!this.lee("jug3", 0)) { this.pone("jug3", 1); q.exec("INSERT INTO porver (m, at, toca, j) SELECT DISTINCT m, at, 0, 1 FROM notas WHERE at > ? ON CONFLICT (m) DO UPDATE SET j = 1, van = 0, toca = 0", seg() - 14 * DIA); }
  }
  anotaJugadas(m) {
    if (!Array.isArray(m.ju)) return; let re = 0, mt = 0;
    for (const j of m.ju.slice(0, 60)) {
      if (!j || !TIPOS.includes(j.c) || !ent(j.id, 1, 4294967295) || !this.carga().has(j.id) || !ent(j.t, -120, 20000) || !ent(j.v, 0, 200) || !ent(j.h, 1, 999)) continue; if (j.c === "re" && re++ || j.c === "mt" && mt++) continue; if (j.c === "su" && this.yaVista?.(m.match_id, j.id, j.t)) continue;
      const x = j.x || {}, n = (y, z = 1e6) => Number.isFinite(y) ? Math.max(-z, Math.min(z, Math.round(y))) : 0, k = (Array.isArray(x.k) ? x.k : []).slice(0, 8).filter(y => Array.isArray(y) && ent(y[0], 1, 999)).map(y => y.slice(0, 4).map(z => n(z)));
      const o = {k, d: n(x.d), o: n(x.o), s: x.s ? 1 : 0, q: n(x.q), ...(x.n ? {n: n(x.n)} : {}), ...(x.z ? {z: n(x.z)} : {}), ...(x.b ? {b: n(x.b)} : {}), ...(x.y ? {y: n(x.y)} : {}), ...(Array.isArray(x.r) ? {r: x.r.slice(0, 3).map(z => n(z, 999))} : {}), ...(Array.isArray(x.a) ? {a: x.a.slice(0, 120).map(z => n(z, 9999))} : {})};
      this.q("INSERT INTO jugadas VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(m, id, t) DO UPDATE SET c = excluded.c, v = excluded.v, x = excluded.x WHERE excluded.v >= v", m.match_id, j.id, j.t, j.c, j.v, m.start_time, j.h, j.g ? 1 : 0, JSON.stringify(o));
    }
    this.jugC = null; if (Math.random() < .02) { this.q("DELETE FROM jugadas WHERE at < ? AND v < 100", seg() - 120 * DIA); for (const t of ["fuegos", "jcom"]) this.q(`DELETE FROM ${t} WHERE CAST(j AS INTEGER) NOT IN (SELECT m FROM jugadas)`); }
  }
  // Quien no quiere salir en las peores, no sale. Lo decide cada uno.
  sinPeor(id) { return !!this.lee("sinpeor-" + id, 0); }
  fila(x) { const j = `${x.m}.${x.id}.${x.t}`; return {j, m: x.m, id: x.id, n: this.apodo(x.id), t: x.t, c: x.c, at: x.at, h: x.h, g: x.g, x: JSON.parse(x.x), f: this.q("SELECT COUNT(*) AS n FROM fuegos WHERE j = ?", j)[0].n, co: this.q("SELECT COUNT(*) AS n FROM jcom WHERE j = ?", j)[0].n}; }
  // Los últimos 100 comentarios, del más viejo al más nuevo.
  comenta(j) { return CLAVE.test(j) ? this.q("SELECT n, id, t, at FROM jcom WHERE j = ? ORDER BY n DESC LIMIT 100", j).reverse().map(x => [x.n, x.id, this.apodo(x.id), x.t, x.at]) : []; }
  // Aviso a quien hizo la jugada. Al principio, por cada uno; después, solo al llegar a 10, 25, 50, 100… Quitar y volver a dar no avisa otra vez.
  avisaFuego(s, j, id) {
    if (this.bloqueo?.(id, s.id) || !this.puedeInv(s, "f" + j, 36e5, 80)) return; const t = this.q("SELECT COUNT(*) AS n FROM fuegos WHERE j = ?", j)[0].n; if (t > 5 && ![10, 25, 50, 100, 250, 500, 1000].includes(t)) return; const [m, , g] = j.split("."), c = this.q("SELECT c FROM jugadas WHERE m = ? AND id = ? AND t = ?", +m, id, +g)[0]?.c;
    this.aUno(id, {k: "jfn", j, n: s.n, t, c}); this.manda([id], [`A ${s.n} le gustó tu jugada`, t === 1 ? "Es su primer fuego." : `Ya tiene ${t} fuegos.`], [`${s.n} liked your play`, t === 1 ? "Its first fire." : `It has ${t} fires.`], "jugadas", j);
  }
  // La de la semana: la mejor de los últimos 7 días. Una mejor la quita al momento. Si en 7 días no sale ninguna, se queda la última que hubo.
  reina(no, mal, todas) {
    let l = this.q(`SELECT j.* FROM jugadas j JOIN marcas k ON k.id = j.id WHERE substr(j.c, 1, 1) ${mal ? "=" : "<>"} 'm' ORDER BY j.at DESC LIMIT 300`).filter(x => !no.has(x.id) && !this.sinPeor(x.id)); if (!todas) l = this.soloReal(l); if (!l.length) return null;
    const de = Math.min(l[0].at, seg()) > seg() - 7 * DIA ? seg() - 7 * DIA : l[0].at - 7 * DIA, p = x => x.v + Math.min(60, this.q("SELECT COUNT(*) AS n FROM fuegos WHERE j = ?", `${x.m}.${x.id}.${x.t}`)[0].n * 4); let y = null, yp = -1; for (const x of l) { if (x.at < de) break; const q = p(x); if (q > yp) { y = x; yp = q; } } return this.fila(y);
  }
  // Desde que hay 12 videos, en las listas solo salen las jugadas con su video de verdad (servidor/grabadora.js).
  soloReal(l) { const v = new Set(this.q("SELECT DISTINCT m, id FROM videos WHERE ok = 1").map(x => x.m + "." + x.id)); return this.q("SELECT COUNT(*) AS n FROM videos WHERE ok = 1")[0].n < 12 ? l : l.filter(x => v.has(x.m + "." + x.id) && this.fila(x).ve); }
  jugadas(j, fuera = [], todas = 0) {
    const no = new Set([...fuera, ...this.ocultos()]), c = CLAVE.exec(j); if (c) { const x = this.q("SELECT * FROM jugadas WHERE m = ? AND id = ? AND t = ?", +c[1], +c[2], +c[3])[0]; return {l: x && !no.has(x.id) && !this.sinPeor(x.id) ? [this.fila(x)] : []}; }
    if (!todas && this.jugC && Date.now() - this.jugC.at < 6e4) return this.jugC.d;
    const de1 = (d, mal) => this.q(`SELECT j.* FROM jugadas j JOIN marcas k ON k.id = j.id WHERE j.at > ? AND substr(j.c, 1, 1) ${mal ? "=" : "<>"} 'm' ORDER BY j.v DESC, j.at DESC LIMIT ${todas ? 120 : 600}`, seg() - d * DIA).filter(x => !no.has(x.id) && !this.sinPeor(x.id)), de = (d, mal) => todas ? de1(d, mal) : this.soloReal(de1(d, mal)).slice(0, 120); let d = 7, l = de(7), p = de(7, 1); if (l.length < 6) { d = 30; l = de(30); } if (p.length < 6) p = de(30, 1);
    // Cada fuego suma 4 puntos, hasta 60. De la misma persona salen como mucho 4, para que no sea la página de uno solo.
    const elige = l => { const y = new Map(); return l.map(x => ({...this.fila(x), v: x.v})).sort((a, b) => b.v + Math.min(60, b.f * 4) - a.v - Math.min(60, a.f * 4)).filter((x, i, l) => { if (l.findIndex(z => z.m === x.m && z.id === x.id) !== i) return false; const n = y.get(x.id) || 0; y.set(x.id, n + 1); return n < 4; }).slice(0, 24); }; const r = {l: elige(l), p: elige(p), d, s: this.reina(no, 0, todas), sp: this.reina(no, 1, todas)}; if (!todas) this.jugC = {at: Date.now(), d: r}; return r;
  }
}

Object.assign(ACCIONES, {
  // Dar o quitar un fuego. Uno por persona, y no a la jugada propia.
  jf(w, s, d) {
    const c = CLAVE.exec(String(d.j)); if (!c || !this.q("SELECT 1 FROM jugadas WHERE m = ? AND id = ? AND t = ?", +c[1], +c[2], +c[3]).length) return; const j = c[0], ya = this.q("SELECT 1 FROM fuegos WHERE j = ? AND id = ?", j, s.id).length;
    if (+c[2] !== s.id) { if (ya) this.q("DELETE FROM fuegos WHERE j = ? AND id = ?", j, s.id); else { this.q("INSERT INTO fuegos VALUES (?, ?)", j, s.id); this.avisaFuego(s, j, +c[2]); } this.jugC = null; } this.da(w, {k: "jf", j, n: this.q("SELECT COUNT(*) AS n FROM fuegos WHERE j = ?", j)[0].n, yo: +c[2] !== s.id && !ya ? 1 : 0});
  },
  // Comentar una jugada. Lo borra quien lo escribió, el dueño de la jugada o un moderador.
  jc(w, s, d) {
    const e = t => this.da(w, {k: "err", t}), c = CLAVE.exec(String(d.j)), t = limpia(d.t), id = c && +c[2]; if (!c || !t) return; if (this.callado(s.id)) return e("callado"); const x = this.q("SELECT c FROM jugadas WHERE m = ? AND id = ? AND t = ?", +c[1], id, +c[3])[0]; if (!x) return;
    if (id !== s.id && this.bloqueo?.(id, s.id)) return e("pm-bloq"); if (!this.puedeInv(s, "jc" + Date.now(), 1, 60)) return e("rapido"); if (this.q("SELECT 1 FROM jcom WHERE j = ? AND id = ? AND t = ? AND at > ?", c[0], s.id, t, seg() - 600).length) return e("rapido");
    this.q("INSERT INTO jcom (j, id, t, at) VALUES (?, ?, ?, ?)", c[0], s.id, t, seg()); this.jugC = null; this.da(w, {k: "jcs", j: c[0], l: this.comenta(c[0])});
    if (id !== s.id) { this.aUno(id, {k: "jcn", j: c[0], n: s.n, t, c: x.c}); if (this.puedeInv(s, "jcn" + c[0], 6e5, 80)) this.manda([id], [`${s.n} comentó tu jugada`, t.slice(0, 90)], [`${s.n} commented on your play`, t.slice(0, 90)], "jugadas", c[0]); }
  },
  jcb(w, s, d) { const x = Number.isInteger(d.n) && this.q("SELECT j, id FROM jcom WHERE n = ?", d.n)[0]; if (!x) return; if (x.id !== s.id && +x.j.split(".")[1] !== s.id && !this.nivel(s.id)) return this.da(w, {k: "err", t: "permiso"}); this.q("DELETE FROM jcom WHERE n = ?", d.n); this.jugC = null; this.da(w, {k: "jcs", j: x.j, l: this.comenta(x.j)}); },
  // Salir o no en las jugadas: en las mejores y en las peores, o en ninguna.
  jmal(w, s, d) { this.pone("sinpeor-" + s.id, d.no ? 1 : 0); this.jugC = null; ACCIONES.jfs.call(this, w, s); },
  // A cuáles ya les di fuego.
  jfs(w, s) { this.da(w, {k: "jfs", l: this.q("SELECT j FROM fuegos WHERE id = ? ORDER BY rowid DESC LIMIT 300", s.id).map(x => x.j), no: this.sinPeor(s.id) ? 1 : 0}); }
});
