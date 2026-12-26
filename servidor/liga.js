// La liga de la semana. Empieza el lunes a medianoche (hora de Cancún) y cuentan las primeras 20 partidas de cada uno.
// Los grupos son de unos 20 jugadores de nivel parecido. Al cerrar, los primeros suben de grupo y los últimos bajan.
// Los puntos salen de las mismas partidas que cuenta el ranking (ver ranking.js).
import {Avisos} from "./avisos.js";
import {semanaDe, empieza} from "./ranking.js";

const HORA = 36e5, DIA = 24 * HORA, GRUPO = 20, TOPE = 30, ESPERA = 6 * 3600, FUERA = 21 * DIA;

export class Liga extends Avisos {
  constructor(ctx, env) {
    super(ctx, env);
    for (const t of ["liga (id INTEGER PRIMARY KEY, g INTEGER NOT NULL, tier INTEGER, pide INTEGER NOT NULL DEFAULT 1, copas INTEGER NOT NULL DEFAULT 0, ult TEXT NOT NULL DEFAULT 'null')", "ligafin (g INTEGER PRIMARY KEY, sem INTEGER NOT NULL, v TEXT NOT NULL)"]) ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS " + t);
    ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS liga_g ON liga (g)");
  }
  // Los grupos nuevos salen a las 6 de la mañana, para que dé tiempo de contar las partidas del domingo.
  semana() { return semanaDe(Date.now() / 1000 - ESPERA); }
  deSemana(id, sem) { const s = this.carga().get(id)?.d?.s; return s && s[0] === sem ? s.slice(1, 4) : s && s[0] === sem + 1 ? s.slice(4, 7) : [0, 0, 0]; }
  tablaLiga(g, sem) {
    return this.q("SELECT id, tier, copas FROM liga WHERE g = ?", g).map(x => { const [n, w, p] = this.deSemana(x.id, sem); return {...x, n, w, p}; }).sort((a, b) => b.p - a.p || b.w - a.w || a.n - b.n || a.id - b.id);
  }
  grupos() { return this.q("SELECT g, COUNT(*) AS n, AVG(tier) AS t FROM liga GROUP BY g ORDER BY g"); }
  // Cuántos cambian entre un grupo y el de arriba.
  cambian(a, b) { return a && b ? Math.min(5, Math.floor(Math.min(a, b) / 4)) : 0; }
  // Quien llega a mitad de semana entra al grupo de nivel más parecido que tenga sitio.
  entraLiga(id, tier = null) {
    if (this.q("SELECT 1 FROM liga WHERE id = ?", id).length) return;
    const l = this.grupos(), con = l.filter(x => x.n < TOPE);
    const g = !con.length ? (l.at(-1)?.g || 0) + 1 : tier === null ? con.at(-1).g : con.sort((a, b) => Math.abs((a.t ?? 0) - tier) - Math.abs((b.t ?? 0) - tier))[0].g;
    this.q("INSERT INTO liga (id, g, tier) VALUES (?, ?, ?)", id, g, tier);
  }
  async registra(id, nombre) { const p = await super.registra(id, nombre); if (p) { this.turnoLiga(); this.entraLiga(id); } return p; }
  siembra(fijos) { super.siembra(fijos); this.turnoLiga(); for (const [id] of fijos) this.entraLiga(id); }
  turnoLiga() {
    const S = this.semana(), L = this.lee("liga", null); if (L && L.sem >= S) return;
    if (!L) { this.pone("liga", {sem: S}); for (const x of this.q("SELECT id FROM personas")) this.entraLiga(x.id); return; }
    this.pone("liga", {sem: S});
    const a = Date.now(), gs = this.grupos(), l = [], avisos = [];
    this.q("DELETE FROM ligafin");
    gs.forEach((G, i) => {
      const t = this.tablaLiga(G.g, L.sem), sube = this.cambian(gs[i - 1]?.n, G.n), baja = this.cambian(G.n, gs[i + 1]?.n), con = t.filter(x => x.p > 0);
      if (con.length) this.q("INSERT INTO ligafin VALUES (?, ?, ?)", G.g, L.sem, JSON.stringify(con.slice(0, 3).map(x => [x.id, this.apodo(x.id), x.p])));
      t.forEach((x, j) => {
        const m = j < sube && x.p > 0 ? 1 : j >= t.length - baja ? -1 : 0, copa = !j && con.length > 2;
        this.q("UPDATE liga SET ult = ?, copas = copas + ?, pide = 1 WHERE id = ?", JSON.stringify(x.n ? [L.sem, j + 1, x.p, m, t.length] : null), copa ? 1 : 0, x.id);
        if (x.p > 0 && j < 3 && avisos.length < 60) avisos.push([x.id, j + 1, m]);
        // Quien lleva tres semanas sin jugar ni entrar deja su sitio. Vuelve en cuanto entre.
        const g = this.carga().get(x.id); if (!x.n && !x.copas && a - (g?.visto || 0) > FUERA && !(g?.d?.[30]?.[0])) this.q("DELETE FROM liga WHERE id = ?", x.id); else l.push({id: x.id, k: G.g - m, t: x.tier ?? 0, p: x.p});
      });
    });
    l.sort((x, y) => x.k - y.k || y.t - x.t || y.p - x.p || x.id - y.id);
    const n = Math.max(1, Math.round(l.length / GRUPO)); l.forEach((x, i) => this.q("UPDATE liga SET g = ? WHERE id = ?", 1 + Math.floor(i * n / l.length), x.id));
    const ord = ["1st", "2nd", "3rd"];
    for (const [id, j, m] of avisos) this.manda([id], [`Quedaste ${j}º en la liga`, m > 0 ? "Subes de grupo. Ya empezó la semana nueva." : "Ya empezó la semana nueva."], [`You finished ${ord[j - 1]} in the league`, m > 0 ? "You move up a group. The new week has started." : "The new week has started."], "liga");
  }
  liga(yo, fuera, fijos) {
    this.siembra(fijos); const S = this.lee("liga").sem, no = new Set(fuera);
    if (yo && this.persona(yo)) this.entraLiga(yo);
    const mia = yo ? this.q("SELECT g, ult FROM liga WHERE id = ?", yo)[0] : null, gs = this.grupos(), i = Math.max(0, gs.findIndex(x => x.g === mia?.g)), G = gs[i];
    return {sem: S, fin: empieza(S + 1) * 1000, cierra: semanaDe(Date.now() / 1000) > S, grupo: i + 1, grupos: gs.length, estoy: !!mia, sube: this.cambian(gs[i - 1]?.n, G?.n), baja: this.cambian(G?.n, gs[i + 1]?.n),
      filas: G ? this.tablaLiga(G.g, S).filter(x => !no.has(x.id)).map(x => [x.id, this.apodo(x.id), x.p, x.n, x.w, x.copas]) : [], ult: mia ? JSON.parse(mia.ult) : null,
      antes: this.q("SELECT v FROM ligafin WHERE g = ? AND sem = ?", G?.g ?? 0, S - 1).map(x => JSON.parse(x.v).filter(y => !no.has(y[0])))[0] || []};
  }
  // Qué cuentas de Dota todavía no tienen la medalla anotada, para pedírsela al navegador que ayuda.
  sinMedalla(ids) { return ids.filter(id => this.q("SELECT 1 FROM liga WHERE id = ? AND pide = 1", id).length); }
  nivelDe(id) { return this.q("SELECT tier FROM liga WHERE id = ?", id)[0]?.tier || 0; }
  medalla(id, t) { this.q("UPDATE liga SET tier = ?, pide = 0 WHERE id = ?", t, id); }
  async alarm() { this.turnoLiga(); return super.alarm(); }
}
