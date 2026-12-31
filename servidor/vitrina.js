// El perfil por piezas: cada quien elige cuáles, en qué orden y de qué tamaño. Y cuántas veces ha sido MVP cada uno.
// GET /api/vitrina?id= → {p: piezas o null, b, hb, mvp: [veces, menciones, partidas miradas, partidas que faltan], tro, fue, v: [jugadas con video], jug}. GET /api/vitrina → {l: [[id, veces, menciones, miradas]]}
// Los MVP de las partidas viejas los trae mvps.mjs (.github/workflows/mvp.yml): pide de quién, manda sus partidas y recibe las que faltan.
import {Mvp} from "./mvp.js";
import {ACCIONES} from "./sala.js";
const PIEZAS = ["tot", "mvp", "med", "her", "hes", "tro", "jug", "ult", "num"], NUM = ["kills", "deaths", "assists", "horas", "last_hits", "denies", "hero_damage", "tower_damage", "hero_healing", "partidas", "ganadas", "pct"], seg = () => Math.floor(Date.now() / 1000);
const ent = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;

export class Vitrina extends Mvp {
  constructor(ctx, env) {
    super(ctx, env); const q = ctx.storage.sql;
    // v: 2 MVP, 1 mención, 0 nada, -1 Valve ya no la tiene, -2 falta mirarla. s: su puesto en la partida.
    q.exec("CREATE TABLE IF NOT EXISTS mvpde (id INTEGER NOT NULL, m INTEGER NOT NULL, s INTEGER NOT NULL, v INTEGER NOT NULL DEFAULT -2, PRIMARY KEY (id, m))"); q.exec("CREATE INDEX IF NOT EXISTS mvpde_m ON mvpde (m)");
    q.exec("CREATE TABLE IF NOT EXISTS vitrinas (id INTEGER PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL)");
  }
  // ---------- los MVP ----------
  cuentaMvp(m, l) { for (const x of this.q("SELECT id, s FROM mvpde WHERE m = ?", m)) { const i = l.findIndex(y => y[0] === x.s); this.q("UPDATE mvpde SET v = ? WHERE id = ? AND m = ?", i < 0 ? 0 : i ? 1 : 2, x.id, m); } }
  pideMvps(fuera) { const no = new Set([...fuera, ...this.ocultos()]); return [...this.carga()].filter(([id]) => !no.has(id)).sort((a, b) => b[1].visto - a[1].visto).slice(0, 200).map(x => x[0]); }
  entregaMvps(o) {
    if (Array.isArray(o.l) && ent(o.id, 1, 4294967295)) {   // las partidas de una persona: se devuelven las que faltan, de la más nueva a la más vieja
      if (!this.carga().has(o.id)) return {faltan: []}; const ya = new Set(this.q("SELECT m FROM mvpde WHERE id = ?", o.id).map(x => x.m));
      for (const [m, s] of o.l.slice(0, 12000)) if (ent(m, 1, 1e12) && ent(s, 0, 255) && !ya.has(m)) { this.q("INSERT OR IGNORE INTO mvpde (id, m, s) VALUES (?, ?, ?)", o.id, m, s); const d = this.q("SELECT d FROM mvp WHERE m = ?", m)[0]; if (d) this.cuentaMvp(m, JSON.parse(d.d)); }
      return {faltan: this.q("SELECT m FROM mvpde WHERE id = ? AND v = -2 ORDER BY m DESC LIMIT 1500", o.id).map(x => x.m)};
    }
    let n = 0; for (const x of (Array.isArray(o.h) ? o.h : []).slice(0, 100)) {
      if (!ent(x?.m, 1, 1e12)) continue; n++; if (x.no) { this.q("UPDATE mvpde SET v = -1 WHERE m = ? AND v = -2", x.m); continue; }
      const l = (Array.isArray(x.l) ? x.l : []).slice(0, 5).filter(y => ent(y?.[0], 0, 255) && Array.isArray(y[1])).map(([s, a]) => [s, a.slice(0, 6).filter(z => ent(z?.[0], 0, 9999) && Number.isFinite(z[1])).map(z => [z[0], Math.round(z[1])])]);
      this.q("INSERT OR REPLACE INTO mvp VALUES (?, ?, ?)", x.m, JSON.stringify(l), seg()); this.cuentaMvp(x.m, l);
    } this.masC = null; return {vale: n};
  }
  veces(id) { const x = this.q("SELECT SUM(v = 2) AS a, SUM(v = 1) AS b, SUM(v >= 0) AS c, SUM(v = -2) AS d FROM mvpde WHERE id = ?", id)[0]; return [x.a || 0, x.b || 0, x.c || 0, x.d || 0]; }
  masMvp(fuera) {
    if (this.masC && Date.now() - this.masC.at < 6e4) return this.masC.d; const no = new Set([...fuera, ...this.ocultos()]);
    const d = {l: this.q("SELECT id, SUM(v = 2) AS a, SUM(v = 1) AS b, SUM(v >= 0) AS c FROM mvpde GROUP BY id HAVING SUM(v = 2) > 0 ORDER BY a DESC, b DESC LIMIT 40").filter(x => !no.has(x.id) && this.carga().has(x.id)).slice(0, 10).map(x => [x.id, x.a, x.b, x.c])}; this.masC = {at: Date.now(), d}; return d;
  }
  // ---------- las piezas ----------
  gusto(id) { const x = this.q("SELECT v FROM vitrinas WHERE id = ?", id)[0]; return x ? JSON.parse(x.v) : null; }
  adorno(id) { const v = super.adorno(id), g = this.gusto(id); return g && (g.b || g.hb) ? {...v || {f: "noche", h: 0, t: "", v: []}, b: g.b, hb: g.hb} : v; }
  vitrina(id, fuera) {
    if (!this.carga().has(id) || fuera.includes(id) || this.ocultos().includes(id)) return {}; const g = this.gusto(id) || {p: null, b: 0, hb: 0}, r = {...g, mvp: this.veces(id), tro: {}, fue: 0, v: [], jug: null}; if (this.sinPeor(id)) return r;
    const J = this.q("SELECT * FROM jugadas WHERE id = ? AND substr(c, 1, 1) <> 'm' ORDER BY v DESC LIMIT 200", id); for (const x of J) if (x.c !== "su" || (y => y.ok || y.y >= 1200)(JSON.parse(x.x))) r.tro[x.c] = (r.tro[x.c] || 0) + 1;
    r.fue = this.q("SELECT COUNT(*) AS n FROM fuegos WHERE j LIKE ?", `%.${id}.%`)[0].n; const V = J.slice(0, 60).map(x => this.fila(x)).filter(x => x.ve); r.v = V.slice(0, 12);
    const k = g.p?.find(x => x.k === "jug")?.x; r.jug = k && V.find(x => x.j === k) || V[0] || null; return r;
  }
}

ACCIONES.vit = function (w, s, d) {
  if (d.p === null) { this.q("DELETE FROM vitrinas WHERE id = ?", s.id); return this.da(w, {k: "vitr", v: {p: null, b: 0, hb: 0}}); }
  const n = {}, p = (Array.isArray(d.p) ? d.p : []).slice(0, 16).filter(x => x && PIEZAS.includes(x.k) && (n[x.k] = (n[x.k] || 0) + 1) <= (x.k === "num" ? 6 : x.k === "her" ? 3 : 1)).map(x => {
    const y = {k: x.k, a: x.a === 2 ? 2 : 1}; if (x.k === "her") y.x = ent(x.x, 0, 999) ? x.x : 0; if (x.k === "num") y.x = NUM.includes(x.x) ? x.x : "kills"; if (x.k === "jug") y.x = typeof x.x === "string" && /^\d{1,12}\.\d{1,10}\.-?\d{1,5}$/.test(x.x) && +x.x.split(".")[1] === s.id ? x.x : ""; return y; });
  const v = {p, b: d.b ? 1 : 0, hb: d.hb ? 1 : 0}; this.q("INSERT INTO vitrinas VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET v = excluded.v, at = excluded.at", s.id, JSON.stringify(v), seg()); this.da(w, {k: "vitr", v});
};
