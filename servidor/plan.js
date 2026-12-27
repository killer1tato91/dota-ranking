// El plan de la semana: una sola meta, sacada de las partidas de cada quien, con un número que ya alcanzó en 4 de cada 10. Va encima de clips.js.
// Las notas están en normal.js. Entra con la suscripción o con los días de prueba; sin eso se ve en qué fallas, no la meta.
import {Videos} from "./clips.js";
import {ACCIONES} from "./sala.js";

const DIA = 86400, SEM = 7 * DIA, PRU = 15 * DIA, seg = () => Math.floor(Date.now() / 1000), MIN = 5, tope = (x, a, b) => Math.min(b, Math.max(a, x));
// La semana cierra el lunes a la medianoche de Nueva York (en invierno), como la liga y los contratos.
const BASE = 4 * DIA + 18000, lunes = t => Math.floor((t - BASE) / SEM) * SEM + SEM + BASE;
const media = l => l.reduce((a, b) => a + b, 0) / l.length, corte = (l, q) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(q * l.length))];
// v: el número de cada partida (null: no hay dato o no toca). menos: gana el más bajo. norma: lo que hace alguien de ese puesto.
const METAS = {
  mu: {v: x => x.d, menos: 1, norma: x => (x.s ? .24 : .2) * x.du / 60, lim: [2, 12]},
  lh: {v: x => x.s ? null : x.lh, norma: () => 48, lim: [15, 95], core: 1},
  oro: {v: x => x.s ? null : x.oro, norma: () => 480, lim: [250, 900], core: 1, red: 10},
  wa: {v: x => x.s ? x.w : null, norma: x => x.du / 60 / 6, lim: [3, 20], sup: 1},
  nota: {v: x => x.n, norma: () => 55, lim: [30, 90]}
};
const TXT = {mu: ["morir menos", "dying less"], lh: ["farmear al empezar", "early farm"], oro: ["ganar más oro", "earning more gold"], wa: ["poner más wards", "placing more wards"], nota: ["subir tu nota", "raising your score"]};

export class Plan extends Videos {
  constructor(ctx, env) {
    super(ctx, env); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS planes (id INTEGER NOT NULL, de INTEGER NOT NULL, hasta INTEGER NOT NULL, met TEXT NOT NULL, obj REAL NOT NULL, n INTEGER NOT NULL, base REAL NOT NULL, av INTEGER NOT NULL DEFAULT 0, fin TEXT, PRIMARY KEY (id, de))"); ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS planes_hasta ON planes (hasta)");
  }
  conTodo(id) { return this.susc(id) || this.hastaAna(id) > seg(); }
  suyas(id, de, hasta = 9e9) { return this.q("SELECT m, at, h, g, s, n, d, lh, w, du, oro FROM notas WHERE id = ? AND at >= ? AND at < ? ORDER BY at DESC LIMIT 200", id, de, hasta); }
  // En qué se queda más corto contra lo normal de su puesto. Si ya cumplió la meta de la semana pasada, le toca otra.
  elige(id) {
    const l = this.suyas(id, seg() - 28 * DIA).slice(0, 40); if (l.length < MIN) return {faltan: MIN - l.length}; const sup = l.filter(x => x.s).length > l.length / 2, an = this.q("SELECT met, n, fin FROM planes WHERE id = ? AND fin IS NOT NULL ORDER BY de DESC LIMIT 1", id)[0], no = an && JSON.parse(an.fin).k >= an.n ? an.met : ""; let mejor = null, nota = null;
    for (const [k, M] of Object.entries(METAS)) {
      if (M.core && sup || M.sup && !sup) continue; const v = l.map(x => [M.v(x), M.norma(x)]).filter(x => Number.isFinite(x[0])); if (v.length < Math.max(MIN, l.length * .4)) continue;
      const a = media(v.map(x => x[0])), b = media(v.map(x => x[1])), falta = (M.menos ? a / b - 1 : 1 - a / b) - (k === no ? 9 : 0); if (k !== "nota" && mejor && mejor.falta >= falta) continue;
      const r = M.red || 1, o = corte(v.map(x => x[0]), M.menos ? .4 : .6), y = {met: k, falta, base: Math.round(a * 10) / 10, obj: tope(M.menos ? Math.floor(Math.min(o, a)) : Math.ceil(Math.max(o, a) / r) * r, ...M.lim)}; if (k === "nota") nota = y; else mejor = y;
    }
    // Si en nada se queda corto, la meta es subir la nota.
    if (!mejor || mejor.falta < .04) mejor = nota || mejor;
    return {...mejor, n: tope(Math.round(l.filter(x => x.at > seg() - 14 * DIA).length / 2 * .45), 3, 6)};
  }
  activo(id) { const a = seg(); return this.q("SELECT * FROM planes WHERE id = ? AND fin IS NULL AND hasta > ? ORDER BY de DESC LIMIT 1", id, a)[0]; }
  // Si la semana está por acabar, el plan llega hasta el lunes siguiente: nadie recibe una meta para un solo día.
  nuevo(id) { const a = seg(), e = this.elige(id); if (!e.met) return null; let h = lunes(a); if (h - a < 3 * DIA) h += SEM; this.q("INSERT INTO planes (id, de, hasta, met, obj, n, base) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING", id, a, h, e.met, e.obj, e.n, e.base); return this.activo(id); }
  planVa(x) { const M = METAS[x.met], v = this.suyas(x.id, x.de, x.hasta).map(M.v).filter(Number.isFinite); return {k: v.filter(y => M.menos ? y <= x.obj : y >= x.obj).length, j: v.length, m: v.length ? Math.round(media(v) * 10) / 10 : null}; }
  cierraPlan(x) { const f = this.planVa(x); this.q("UPDATE planes SET fin = ? WHERE id = ? AND de = ?", JSON.stringify(f), x.id, x.de); return f; }
  // El lunes: resultado de la semana que acaba y plan nuevo.
  cierraPlanes() {
    for (const x of this.q("SELECT * FROM planes WHERE fin IS NULL AND hasta <= ? LIMIT 200", seg())) {
      const f = this.cierraPlan(x); if (!this.conTodo(x.id) || !this.carga().has(x.id)) continue; const y = this.nuevo(x.id), t = y && TXT[y.met], si = f.k >= x.n; if (!f.j) continue;
      this.manda([x.id], [si ? "Cumpliste tu plan de la semana" : `Tu plan de la semana: ${f.k} de ${x.n}`, t ? `El de esta semana: ${t[0]}.` : "Mira cómo te fue."], [si ? "You completed your weekly plan" : `Your weekly plan: ${f.k} of ${x.n}`, t ? `This week: ${t[1]}.` : "See how you did."], "estad");
    }
    if (Math.random() < .02) this.q("DELETE FROM planes WHERE hasta < ?", seg() - 120 * DIA);
  }
  async alarm() { try { this.cierraPlanes(); } catch (e) { console.error(e); } return super.alarm(); }
  // Al llegar una partida recién jugada: su nota, y el plan si con ella lo cumplió. Una sola vez por partida.
  anotaNotas(m) {
    const a = seg(), re = m.start_time + (m.duration || 0) > a - 5 * 3600, ps = re ? m.players.filter(p => p.account_id && this.carga().has(p.account_id) && !this.q("SELECT 1 FROM notas WHERE id = ? AND m = ?", p.account_id, m.match_id).length) : [];
    super.anotaNotas(m); try { for (const p of ps) this.avisaNota(p.account_id, m.match_id); } catch (e) { console.error(e); }
  }
  avisaNota(id, m) {
    const x = this.q("SELECT n, g FROM notas WHERE id = ? AND m = ?", id, m)[0]; if (!x || !this.persona(id)) return; const p = this.conTodo(id) && this.activo(id), f = p && !p.av && this.planVa(p);
    if (f && f.k >= p.n) { this.q("UPDATE planes SET av = 1 WHERE id = ? AND de = ?", id, p.de); return this.manda([id], ["Cumpliste tu plan de la semana", `Lo lograste en ${f.k} partidas.`], ["You completed your weekly plan", `You did it in ${f.k} matches.`], "estad"); }
    this.soloApp([id], [`Tu partida ya tiene nota: ${x.n} de 100`, x.g ? "Mira qué hiciste bien." : "Mira qué te costó la partida."], [`Your match has a score: ${x.n} of 100`, x.g ? "See what you did well." : "See what cost you the match."], "rank");
  }
  planDe(id) {
    const a = seg(), ab = this.conTodo(id); for (const x of this.q("SELECT * FROM planes WHERE id = ? AND fin IS NULL AND hasta <= ?", id, a)) this.cierraPlan(x);
    if (!ab) { const e = this.elige(id); return e.met ? {ab: 0, p: {met: e.met, base: e.base}} : {ab: 0, faltan: e.faltan || 0}; }
    const x = this.activo(id) || this.nuevo(id); if (!x) return {ab: 1, faltan: this.elige(id).faltan || 0}; const an = this.q("SELECT met, obj, n, base, fin FROM planes WHERE id = ? AND fin IS NOT NULL AND hasta > ? ORDER BY de DESC LIMIT 1", id, a - 8 * DIA)[0];
    return {ab: 1, p: {met: x.met, obj: x.obj, n: x.n, base: x.base, hasta: x.hasta, ...this.planVa(x)}, ...(an ? {an: {met: an.met, obj: an.obj, n: an.n, base: an.base, ...JSON.parse(an.fin)}} : {})};
  }
}

Object.assign(ACCIONES, {
  plan(w, s) { this.da(w, {k: "plan", ...this.planDe(s.id)}); },
  // La prueba: 15 días completos la primera vez que alguien entra con Steam. Una por cuenta, sin tarjeta, y no se convierte en cobro.
  ana(w, s) {
    let nueva = 0; const k = "prueba-" + s.id; if (!this.lee(k, 0) && !this.susc(s.id) && !this.malo(s.id)) { this.pone(k, seg()); this.pone("ana-" + s.id, Math.max(this.hastaAna(s.id), seg()) + PRU); this.pone(k + "-15", 1); nueva = 1; }
    // A quien la empezó cuando eran 7 días se le suman los 8 que faltan, una vez.
    else if (this.lee(k, 0) && !this.lee(k + "-15", 0)) { this.pone(k + "-15", 1); if (!this.malo(s.id)) this.pone("ana-" + s.id, Math.max(this.hastaAna(s.id), seg()) + PRU - SEM); }
    this.da(w, {k: "ana", h: this.hastaAna(s.id), n: this.q("SELECT COUNT(*) AS n FROM retos WHERE de = ?", s.id)[0].n, pr: nueva});
  }
});
