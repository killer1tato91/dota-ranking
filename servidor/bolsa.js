// La suscripción (5 dólares por 6 meses), la bolsa de premios que se llena con ella y las Arcanas de la temporada: tantas como pague la bolsa al cerrar, para los que tienen más puntos.
// Se paga en Stripe con el enlace del dueño; el dueño mira el pago y activa aquí. Esta página nunca ve tarjetas.
// Cada pago pone en la bolsa el 90% de lo que queda después de Stripe (el 70% desde 100 suscriptores), a los 30 días por si hay devolución. Mitad premios, mitad Arcana.
import {Juego} from "./juego.js";
import {ACCIONES} from "./sala.js";

const DIA = 864e5, NETO = 455, MUCHOS = 100, ESPERA = 30 * DIA, MES = 500, H = 18e6;
export const ARCANA = 3500;
// Temporadas de tres meses. La primera empieza el 25 de diciembre de 2026.
export function temporada(t) {
  const d = new Date(t - H), uno = t < Date.UTC(2027, 0, 1, 5), y = uno ? 2027 : d.getUTCFullYear(), q = uno ? 0 : Math.floor(d.getUTCMonth() / 3);
  return {k: `${y}-${q + 1}`, de: y === 2027 && !q ? Date.UTC(2026, 11, 25, 5) : Date.UTC(y, q * 3, 1, 5), a: Date.UTC(y, q * 3 + 3, 1, 5)};
}

export class Bolsa extends Juego {
  constructor(ctx, env) {
    super(ctx, env); const q = ctx.storage.sql;
    // base: lo que ya había ganado al suscribirse. ult: lo ganado la última vez que se miró con la suscripción activa. alta: cuándo entró, para contar lo gastado.
    q.exec("CREATE TABLE IF NOT EXISTS suscr (id INTEGER PRIMARY KEY, hasta INTEGER NOT NULL, alta INTEGER NOT NULL, base INTEGER NOT NULL, ult INTEGER NOT NULL)");
    q.exec("CREATE TABLE IF NOT EXISTS pagossus (i INTEGER PRIMARY KEY AUTOINCREMENT, quien INTEGER NOT NULL, at INTEGER NOT NULL, b INTEGER NOT NULL)");
    q.exec("CREATE TABLE IF NOT EXISTS arcanas (t TEXT NOT NULL, quien INTEGER NOT NULL, c INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (t, quien))");
  }
  hasta(id) { return Math.max(this.q("SELECT hasta FROM suscr WHERE id = ?", id)[0]?.hasta || 0, (+this.lee("sus", {})[id] || 0) * 1000); }
  susc(id) { return this.hasta(id) > Date.now(); }
  activos() { return this.q("SELECT COUNT(*) AS n FROM suscr WHERE hasta > ?", Date.now())[0].n; }
  // Lo ganado con la suscripción activa. Lo de antes, o lo de una pausa, no cuenta para premios de suscriptor.
  minado(id, ganado) { const x = this.q("SELECT base, ult, hasta FROM suscr WHERE id = ?", id)[0]; return x ? Math.max(0, (x.hasta > Date.now() ? ganado : x.ult) - x.base) : 0; }
  mira(j) { for (const x of this.q("SELECT id, ult FROM suscr WHERE hasta > ?", Date.now())) { const g = +j[x.id]?.ganado || 0; if (g > x.ult) this.q("UPDATE suscr SET ult = ? WHERE id = ?", g, x.id); } }
  async activa(id) {
    const g = +(await this.moneda()).j[id]?.ganado || 0, a = Date.now(), x = this.q("SELECT * FROM suscr WHERE id = ?", id)[0], d = new Date(Math.max(a, x?.hasta || 0)), dia = d.getUTCDate(); d.setUTCMonth(d.getUTCMonth() + 6); if (d.getUTCDate() !== dia) d.setUTCDate(0);
    const b = Math.floor(NETO * (this.activos() < MUCHOS ? .9 : .7));
    if (!x) this.q("INSERT INTO suscr VALUES (?, ?, ?, ?, ?)", id, +d, a, g, g); else this.q("UPDATE suscr SET hasta = ?, base = base + ?, ult = ? WHERE id = ?", +d, x.hasta > a ? 0 : Math.max(0, g - x.ult), g, id);
    this.q("INSERT INTO pagossus (quien, at, b) VALUES (?, ?, ?)", id, a, b); return +d;
  }
  // Devolución: se quita el último pago y sus 6 meses.
  retira(id) {
    const x = this.q("SELECT hasta FROM suscr WHERE id = ?", id)[0], p = this.q("SELECT i FROM pagossus WHERE quien = ? ORDER BY i DESC LIMIT 1", id)[0]; if (!x || !p) return;
    this.q("DELETE FROM pagossus WHERE i = ?", p.i); const d = new Date(x.hasta); d.setUTCMonth(d.getUTCMonth() - 6); this.q("UPDATE suscr SET hasta = ? WHERE id = ?", Math.min(+d, this.q("SELECT 1 FROM pagossus WHERE quien = ?", id).length ? +d : Date.now()), id);
  }
  entrado(t = Date.now()) { return this.q("SELECT COALESCE(SUM(b), 0) AS n FROM pagossus WHERE at < ?", t - ESPERA)[0].n; }
  enPremios() { return Math.floor(this.entrado() / 2) - ARCANA; }   // la primera Arcana sale del fondo
  // Lo que había para Arcanas al cerrar una temporada, sin lo repartido en las anteriores.
  enArcana(t) { return ARCANA + Math.ceil(this.entrado(Math.min(Date.now(), t.a)) / 2) - this.q("SELECT COALESCE(SUM(c), 0) AS n FROM arcanas WHERE t < ?", t.k)[0].n; }
  ganan(t) { const n = Math.max(0, Math.floor(this.enArcana(t) / ARCANA)); return n ? this.puntos(t).slice(0, n) : []; }
  // Lo que queda este mes para los objetos que puede pedir cualquiera.
  delMes() { const d = new Date(Date.now() - H); return Math.max(0, MES - this.q("SELECT COALESCE(SUM(c), 0) AS n FROM canjes WHERE g = 1 AND at >= ? AND est IN ('pedido', 'aprobado', 'pagado', 'entregado')", Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1, 5))[0].n); }
  // Un punto por cada ESCUDO de contratos y misiones cumplidos con la suscripción activa. En empate, quien llegó antes. Los administradores no compiten.
  puntos(t) {
    return this.q("SELECT p.quien AS id, SUM(p.n) AS n, MAX(p.at) AS u FROM pagosm p JOIN suscr s ON s.id = p.quien WHERE p.s = 1 AND p.at >= ? AND p.at < ? AND s.hasta > ? GROUP BY p.quien ORDER BY n DESC, u", t.de / 1000, t.a / 1000, Math.min(Date.now(), t.a)).filter(x => this.nivel(x.id) < 2);
  }
  anterior() { const t = temporada(temporada(Date.now()).de - DIA); return temporada(Date.now()).k === t.k ? null : t; }
  bolsa(id) {
    const t = temporada(Date.now()), l = this.puntos(t), v = this.anterior(), i = l.findIndex(x => x.id === id);
    return {arc: Math.max(0, this.enArcana(t) - (v ? ARCANA * this.ganan(v).filter(x => !this.q("SELECT 1 FROM arcanas WHERE t = ? AND quien = ?", v.k, x.id).length).length : 0)), meta: ARCANA, t: {k: t.k, a: t.a}, top: l.slice(0, 10).map(x => [this.apodo(x.id), x.n]), yo: i < 0 ? 0 : [i + 1, l[i].n], gano: v ? this.ganan(v).map(x => this.apodo(x.id)) : [], subs: this.activos(),
      viene: this.q("SELECT COALESCE(SUM(b), 0) AS n FROM pagossus WHERE at >= ?", Date.now() - ESPERA)[0].n, mes: this.delMes(), pago: this.lee("stripe", ""), hasta: id ? this.hasta(id) : 0, dijo: id && this.lee("dijo", {})[id] ? 1 : 0};
  }
  bolsaAdm() {
    const v = this.anterior(), n = i => [+i, this.apodo(+i)];
    return {dijo: Object.keys(this.lee("dijo", {})).map(n), subs: this.q("SELECT id, hasta FROM suscr WHERE hasta > ? ORDER BY hasta LIMIT 500", Date.now()).map(x => [...n(x.id), x.hasta]), gana: v ? this.ganan(v).filter(x => !this.q("SELECT 1 FROM arcanas WHERE t = ? AND quien = ?", v.k, x.id).length).map(x => [...n(x.id), x.n]) : []};
  }
}

Object.assign(ACCIONES, {
  // El jugador dice que ya pagó; el dueño lo comprueba en Stripe.
  sudijo(w, s) {
    const d = this.lee("dijo", {}); if (this.callado(s.id) || d[s.id] || Object.keys(d).length >= 500) return; d[s.id] = Date.now(); this.pone("dijo", d);
    this.manda([1103884583], ["Nueva suscripción", `${this.apodo(s.id)} dice que pagó. Compruébalo en Stripe y actívala.`], ["New subscription", `${this.apodo(s.id)} says they paid. Check Stripe and activate it.`], "premios"); this.refresca(s.id);
  },
  // Solo el dueño: enlace de Stripe, activar o quitar suscripciones y entregar la Arcana.
  async suadm(w, s, d) {
    if (this.nivel(s.id) < 3) return this.da(w, {k: "err", t: "permiso"}); const id = d.id, vale = Number.isInteger(id) && id > 0 && id < 4294967296, no = () => { const l = this.lee("dijo", {}); delete l[id]; this.pone("dijo", l); };
    if (d.q === "enlace") { if (d.v !== "" && !/^https:\/\/buy\.stripe\.com\/[A-Za-z0-9_]{6,80}$/.test(d.v)) return this.da(w, {k: "err", t: "su-enlace"}); this.pone("stripe", d.v); }
    if (d.q === "si" && vale) { if (!this.carga().has(id)) return this.da(w, {k: "err", t: "su-nadie"}); await this.activa(id); no(); this.manda([id], ["Suscripción activa", "Ya puedes elegir 3 contratos al día, pedir tarjetas de Steam y competir por la Arcana."], ["Subscription active", "You can now pick 3 contracts a day, request Steam cards and compete for the Arcana."], "premios"); }
    if (d.q === "no" && vale) no(); if (d.q === "quita" && vale) this.retira(id);
    if (d.q === "arcana") { const v = this.anterior(), g = v && this.ganan(v).find(x => x.id === id); if (!g || this.q("SELECT 1 FROM arcanas WHERE t = ? AND quien = ?", v.k, id).length) return this.da(w, {k: "err", t: "su-arcana"}); this.q("INSERT INTO arcanas VALUES (?, ?, ?, ?)", v.k, g.id, ARCANA, Date.now()); this.manda([g.id], ["Ganaste la Arcana", "Tu Arcana de la temporada va en camino."], ["You won the Arcana", "Your season Arcana is on its way."], "premios"); }
    this.refresca(s.id, id);
  }
});
