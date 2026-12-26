// La suscripción (mensual, semestral o anual), la bolsa de premios que se llena con ella y las Arcanas de la temporada: tantas como pague la bolsa al cerrar, para los que tienen más puntos.
// Se paga en Stripe con los enlaces del dueño y se renueva sola. Stripe avisa de cada cobro (servidor/stripe.js) y con eso se activa. Esta página nunca ve tarjetas.
// PREMIOS_SUS está apagado: la suscripción solo da cosas de la página y los premios salen del fondo del dueño, iguales para todos. Stripe no admite cobrar por entrar a concursos con premios de valor, así que no se enciende sin su permiso por escrito.
// Encendido, cada pago pone en la bolsa el 90% de lo que queda después de Stripe (el 70% desde 100 suscriptores), a los 30 días por si hay devolución. Mitad premios, mitad Arcana.
import {Juego} from "./juego.js";
import {ACCIONES} from "./sala.js";

const DIA = 864e5, MUCHOS = 100, ESPERA = 30 * DIA, MES = 1000, H = 18e6;
export const PREMIOS_SUS = false;
export const ARCANA = 3500;
// [clave, centavos, meses]. Los mismos precios están en Stripe.
export const PLANES = [["m", 215, 1], ["s", 1099, 6], ["a", 1799, 12]], OFICINA = 1103884583;
// Lo que queda de un cobro: tarjeta 2.9% y 30 centavos, más 0.7% por ser recurrente.
const neto = c => Math.max(0, c - Math.ceil(c * .036) - 30);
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
    if (!this.q("SELECT 1 FROM pragma_table_info('pagossus') WHERE name = 'm'").length) q.exec("ALTER TABLE pagossus ADD COLUMN m INTEGER NOT NULL DEFAULT 6");
    q.exec("CREATE TABLE IF NOT EXISTS stripesub (sub TEXT PRIMARY KEY, id INTEGER NOT NULL)"); q.exec("CREATE TABLE IF NOT EXISTS stripefac (fac TEXT PRIMARY KEY, sub TEXT NOT NULL, c INTEGER NOT NULL, fin INTEGER NOT NULL, m INTEGER NOT NULL, at INTEGER NOT NULL, puesta INTEGER NOT NULL DEFAULT 0)");
    q.exec("CREATE TABLE IF NOT EXISTS arcanas (t TEXT NOT NULL, quien INTEGER NOT NULL, c INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (t, quien))");
  }
  hasta(id) { return Math.max(this.q("SELECT hasta FROM suscr WHERE id = ?", id)[0]?.hasta || 0, (+this.lee("sus", {})[id] || 0) * 1000); }
  susc(id) { return this.hasta(id) > Date.now(); }
  activos() { return this.q("SELECT COUNT(*) AS n FROM suscr WHERE hasta > ?", Date.now())[0].n; }
  // Lo ganado con la suscripción activa. Lo de antes, o lo de una pausa, no cuenta para premios de suscriptor.
  minado(id, ganado) { const x = this.q("SELECT base, ult, hasta FROM suscr WHERE id = ?", id)[0]; return x ? Math.max(0, (x.hasta > Date.now() ? ganado : x.ult) - x.base) : 0; }
  miraSus(j) { for (const x of this.q("SELECT id, ult FROM suscr WHERE hasta > ?", Date.now())) { const g = +j[x.id]?.ganado || 0; if (g > x.ult) this.q("UPDATE suscr SET ult = ? WHERE id = ?", g, x.id); } }
  // k: el plan, cuando el dueño activa a mano. Con Stripe viene lo cobrado, hasta cuándo cubre y los meses.
  async activa(id, k, st) {
    const pl = PLANES.find(p => p[0] === k) || PLANES[1], meses = st ? st.m : pl[2], g = +(await this.moneda()).j[id]?.ganado || 0, a = Date.now(), x = this.q("SELECT * FROM suscr WHERE id = ?", id)[0], d = new Date(Math.max(a, x?.hasta || 0)), dia = d.getUTCDate(); d.setUTCMonth(d.getUTCMonth() + meses); if (d.getUTCDate() !== dia) d.setUTCDate(0); if (st) d.setTime(Math.max(x?.hasta || 0, st.fin + 3 * DIA));   // tres días de margen por si la tarjeta falla y Stripe reintenta
    const b = !PREMIOS_SUS ? 0 : Math.floor(neto(st ? st.c : pl[1]) * (this.activos() < MUCHOS ? .9 : .7));
    if (!x) this.q("INSERT INTO suscr VALUES (?, ?, ?, ?, ?)", id, +d, a, g, g); else this.q("UPDATE suscr SET hasta = ?, base = base + ?, ult = ? WHERE id = ?", +d, x.hasta > a ? 0 : Math.max(0, g - x.ult), g, id);
    this.q("INSERT INTO pagossus (quien, at, b, m) VALUES (?, ?, ?, ?)", id, a, b, meses); return +d;
  }
  // Devolución: se quita el último pago y sus meses.
  retira(id) {
    const x = this.q("SELECT hasta FROM suscr WHERE id = ?", id)[0], p = this.q("SELECT i, m FROM pagossus WHERE quien = ? ORDER BY i DESC LIMIT 1", id)[0]; if (!x || !p) return;
    this.q("DELETE FROM pagossus WHERE i = ?", p.i); const d = new Date(x.hasta); d.setUTCMonth(d.getUTCMonth() - p.m); this.q("UPDATE suscr SET hasta = ? WHERE id = ?", Math.min(+d, this.q("SELECT 1 FROM pagossus WHERE quien = ?", id).length ? +d : Date.now()), id);
  }
  entrado(t = Date.now()) { return this.q("SELECT COALESCE(SUM(b), 0) AS n FROM pagossus WHERE at < ?", t - ESPERA)[0].n; }
  enPremios() { if (!PREMIOS_SUS) return 0; return Math.floor(this.entrado() / 2) - ARCANA; }   // la primera Arcana sale del fondo
  // Lo que había para Arcanas al cerrar una temporada, sin lo repartido en las anteriores.
  enArcana(t) { return ARCANA + Math.ceil(this.entrado(Math.min(Date.now(), t.a)) / 2) - this.q("SELECT COALESCE(SUM(c), 0) AS n FROM arcanas WHERE t < ?", t.k)[0].n; }
  ganan(t) { if (!PREMIOS_SUS) return []; const n = Math.max(0, Math.floor(this.enArcana(t) / ARCANA)); return n ? this.puntos(t).slice(0, n) : []; }
  // Lo que queda este mes para premios, entre todos.
  delMes() { const d = new Date(Date.now() - H); return Math.max(0, MES - this.q("SELECT COALESCE(SUM(c), 0) AS n FROM canjes WHERE at >= ? AND est IN ('pedido', 'aprobado', 'pagado', 'entregado')", Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1, 5))[0].n); }
  // Un punto por cada ESCUDO de contratos y misiones cumplidos con la suscripción activa. En empate, quien llegó antes. Los administradores no compiten.
  puntos(t) {
    return this.q("SELECT p.quien AS id, SUM(p.n) AS n, MAX(p.at) AS u FROM pagosm p JOIN suscr s ON s.id = p.quien WHERE p.s = 1 AND p.at >= ? AND p.at < ? AND s.hasta > ? GROUP BY p.quien ORDER BY n DESC, u", t.de / 1000, t.a / 1000, Math.min(Date.now(), t.a)).filter(x => this.nivel(x.id) < 2);
  }
  anterior() { const t = temporada(temporada(Date.now()).de - DIA); return temporada(Date.now()).k === t.k ? null : t; }
  bolsa(id) {
    const t = temporada(Date.now()), l = this.puntos(t), v = this.anterior(), i = l.findIndex(x => x.id === id);
    // Al público solo le llega lo que necesita: planes, enlaces y su propia suscripción. Las cuentas quedan en Administrar.
    if (!PREMIOS_SUS) return {arcana: 0, meta: 1, arc: 0, top: [], gano: [], yo: 0, pagos: this.pagos(), planes: PLANES, hasta: id ? this.hasta(id) : 0, dijo: id && this.lee("dijo", {})[id] ? 1 : 0};
    return {arcana: PREMIOS_SUS ? 1 : 0, arc: Math.max(0, this.enArcana(t) - (v ? ARCANA * this.ganan(v).filter(x => !this.q("SELECT 1 FROM arcanas WHERE t = ? AND quien = ?", v.k, x.id).length).length : 0)), meta: ARCANA, t: {k: t.k, a: t.a}, top: l.slice(0, 10).map(x => [this.apodo(x.id), x.n]), yo: i < 0 ? 0 : [i + 1, l[i].n], gano: v ? this.ganan(v).map(x => this.apodo(x.id)) : [], subs: this.activos(),
      viene: this.q("SELECT COALESCE(SUM(b), 0) AS n FROM pagossus WHERE at >= ?", Date.now() - ESPERA)[0].n, mes: this.delMes(), pagos: this.pagos(), planes: PLANES, hasta: id ? this.hasta(id) : 0, dijo: id && this.lee("dijo", {})[id] ? 1 : 0};
  }
  pagos() { const p = this.lee("stripe", {}); return typeof p === "object" && p ? p : {}; }
  avisaSus(id) { this.manda([id], ["Suscripción activa", "Ya tienes marcos y fondos animados, 3 contratos al día y el doble de ESCUDO."], ["Subscription active", "You now have animated frames and backgrounds, 3 contracts a day and double ESCUDO."], "premios"); }
  // Un aviso de Stripe ya comprobado. Pueden llegar repetidos y en cualquier orden: la factura puede llegar antes que la cuenta.
  async stripe(e) {
    const o = e?.data?.object; if (!o || typeof e.type !== "string") return; const t = v => typeof v === "string" ? v : v?.id || "";
    if (e.type === "checkout.session.completed") {
      const sub = t(o.subscription), id = +o.client_reference_id; if (!sub) return; if (!Number.isInteger(id) || id < 1 || id > 4294967295) return PLANES.some(p => p[1] === o.amount_subtotal) && this.manda([OFICINA], ["Pago sin jugador", "Alguien pagó sin pasar por la página. Búscalo en Stripe y actívalo por su ID."], ["Payment without a player", "Someone paid without using the page. Find them in Stripe and activate by ID."], "premios");
      this.q("INSERT INTO stripesub VALUES (?, ?) ON CONFLICT(sub) DO NOTHING", sub, id); return this.cobra(sub);
    }
    if (e.type === "invoice.paid" || e.type === "invoice.payment_succeeded") {
      const sub = t(o.subscription) || t(o.parent?.subscription_details?.subscription), l = o.lines?.data || [], ini = Math.min(...l.map(x => x.period?.start || Infinity)), fin = Math.max(...l.map(x => x.period?.end || 0)), c = Math.floor(+o.amount_paid || 0); // La misma cuenta de Stripe cobra otras cosas del dueño: aquí solo cuenta el producto de La Escuadra.
      if (!l.some(x => /la escuadra/i.test(x.description || ""))) return; if (!sub || !o.id || !(c > 0) || o.currency !== "usd" || !(fin > ini) || fin * 1000 > Date.now() + 400 * DIA) return;
      this.q("INSERT INTO stripefac (fac, sub, c, fin, m, at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(fac) DO NOTHING", String(o.id), sub, c, fin * 1000, Math.max(1, Math.round((fin - ini) / 2629800)), Date.now()); return this.cobra(sub);
    }
    if (e.type === "charge.refunded" || e.type === "charge.dispute.created") this.manda([OFICINA], [e.type === "charge.refunded" ? "Devolviste un pago" : "Un cliente reclamó un pago", "Míralo en Stripe y quita sus meses en Recompensas."], [e.type === "charge.refunded" ? "You refunded a payment" : "A customer disputed a payment", "Check Stripe and remove their months in Rewards."], "premios");
  }
  async cobra(sub) {
    const id = this.q("SELECT id FROM stripesub WHERE sub = ?", sub)[0]?.id; if (!id) return;
    for (const f of this.q("SELECT * FROM stripefac WHERE sub = ? AND puesta = 0 ORDER BY at", sub)) { this.q("UPDATE stripefac SET puesta = 1 WHERE fac = ?", f.fac); const nuevo = !this.susc(id); await this.activa(id, "", f); if (nuevo) this.avisaSus(id); }
    const l = this.lee("dijo", {}); if (l[id]) { delete l[id]; this.pone("dijo", l); } this.refresca(id, OFICINA);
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
    this.manda([OFICINA], ["Nueva suscripción", `${this.apodo(s.id)} dice que pagó. Compruébalo en Stripe y actívala.`], ["New subscription", `${this.apodo(s.id)} says they paid. Check Stripe and activate it.`], "premios"); this.refresca(s.id);
  },
  // Solo el dueño: enlace de Stripe, activar o quitar suscripciones y entregar la Arcana.
  async suadm(w, s, d) {
    if (this.nivel(s.id) < 3) return this.da(w, {k: "err", t: "permiso"}); const id = d.id, vale = Number.isInteger(id) && id > 0 && id < 4294967296, no = () => { const l = this.lee("dijo", {}); delete l[id]; this.pone("dijo", l); };
    if (d.q === "enlace") { const v = {}; for (const k of ["m", "s", "a", "p"]) { const x = String(d.v?.[k] || "").trim(); if (x && !(k === "p" ? /^https:\/\/billing\.stripe\.com\/p\/login\/[A-Za-z0-9_]{6,80}$/ : /^https:\/\/buy\.stripe\.com\/[A-Za-z0-9_]{6,80}$/).test(x)) return this.da(w, {k: "err", t: "su-enlace"}); if (x) v[k] = x; } this.pone("stripe", v); for (const x of this.todas()) this.misPremios(x.w, x.s.id); return; }   // los planes le cambian a todo el que tenga la página abierta
    if (d.q === "si" && vale) { if (!this.carga().has(id)) return this.da(w, {k: "err", t: "su-nadie"}); await this.activa(id, String(d.p || "s")); no(); this.avisaSus(id); }
    if (d.q === "no" && vale) no(); if (d.q === "quita" && vale) this.retira(id);
    if (d.q === "arcana") { const v = this.anterior(), g = v && this.ganan(v).find(x => x.id === id); if (!g || this.q("SELECT 1 FROM arcanas WHERE t = ? AND quien = ?", v.k, id).length) return this.da(w, {k: "err", t: "su-arcana"}); this.q("INSERT INTO arcanas VALUES (?, ?, ?, ?)", v.k, g.id, ARCANA, Date.now()); this.manda([g.id], ["Ganaste la Arcana", "Tu Arcana de la temporada va en camino."], ["You won the Arcana", "Your season Arcana is on its way."], "premios"); }
    this.refresca(s.id, id);
  }
});
