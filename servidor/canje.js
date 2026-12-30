// Recompensas: premios de verdad que se piden con ESCUDO ganado jugando. Los paga un fondo en dólares del dueño, con un tope al mes. Son iguales para todos, con o sin suscripción: lo que alguien gana de más por estar suscrito no cuenta para premios (ver cuentas).
// Pasos: el jugador pide → un administrador aprueba → el jugador paga (las monedas vuelven a la caja del servidor, con la nota «escuadra:canje:ID») → se entrega.
// Así nadie gasta monedas en algo que no se va a entregar. ESCUDO no se compra ni se cambia por dinero.
import {Bolsa} from "./bolsa.js";
import {ACCIONES} from "./sala.js";

const RED = "https://api.devnet.solana.com", DIA = 864e5, PLAZO = 3 * DIA, CADA = 30 * DIA, PARTIDAS = 20, FONDO = 10000, HORA = 36e5;
// Los premios de verdad, en pausa hasta que Stripe conteste por escrito si se admiten. Lo ya pedido se termina. Para volver a abrirlos: false.
export const PAUSA = true;
const VIVOS = "('pedido', 'aprobado', 'pagado', 'entregado')";
const limpia = (t, n) => typeof t === "string" ? t.normalize("NFC").replace(/[\p{C}\p{Zl}\p{Zp}]/gu, " ").replace(/\s+/g, " ").trim().slice(0, n) : "";
const azar = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, "0")).join(""), ent = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
// n: nombre. d: descripción. p: precio en ESCUDO. c: lo que cuesta, en centavos. u: unidades. f: qué datos hacen falta para enviarlo (0 nada, 1 dirección, 2 correo electrónico, 3 enlace de intercambio de Steam).
const PRIMEROS = [
  {n: "Tarjeta de Steam de $5", d: "Saldo para tu cuenta de Steam. Se envía como regalo digital.", p: 15000, c: 500, u: 8, f: 0},
  {n: "Tarjeta de Steam de $10", d: "Saldo para tu cuenta de Steam. Se envía como regalo digital.", p: 28000, c: 1000, u: 2, f: 0},
  {n: "Figura impresa en 3D", d: "El escudo de La Escuadra con tu nombre, hecho en nuestra impresora. Envío a Estados Unidos incluido.", p: 20000, c: 800, u: 2, f: 1},
  {n: "Camiseta de La Escuadra", d: "De algodón, en tu talla. Envío a Estados Unidos incluido.", p: 55000, c: 2200, u: 1, f: 1}
];

export class Canje extends Bolsa {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS premios (id TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL)");
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS canjes (id TEXT PRIMARY KEY, quien INTEGER NOT NULL, premio TEXT NOT NULL, n TEXT NOT NULL, p INTEGER NOT NULL, c INTEGER NOT NULL, f INTEGER NOT NULL, est TEXT NOT NULL, at INTEGER NOT NULL, cambio INTEGER NOT NULL, ver INTEGER NOT NULL, sig TEXT UNIQUE, falla INTEGER NOT NULL DEFAULT 0, dato TEXT NOT NULL DEFAULT '', nota TEXT NOT NULL DEFAULT '')");
    if (!this.lee("premios-1", 0)) { PRIMEROS.forEach((x, i) => this.q("INSERT INTO premios VALUES (?, ?, ?)", azar(4), JSON.stringify(x), Date.now() + i)); this.pone("fondo", FONDO); this.pone("premios-1", 1); }
    try { ctx.storage.sql.exec("ALTER TABLE canjes ADD COLUMN g INTEGER NOT NULL DEFAULT 0"); } catch (e) {}
    if (!this.lee("premios-2", 0)) {
      for (const x of this.q("SELECT id, v FROM premios")) { const v = JSON.parse(x.v); if (/^Tarjeta de Steam/.test(v.n)) this.q("UPDATE premios SET v = ? WHERE id = ?", JSON.stringify({...v, f: 2, d: "Saldo para tu cuenta de Steam. Te llega por correo electrónico."}), x.id); }
      this.q("INSERT INTO premios VALUES (?, ?, 1)", azar(4), JSON.stringify({n: "Objeto de Dota 2", d: "Un objeto sencillo del mercado de Steam, de unos 10 centavos. Lo elegimos nosotros y se envían todos juntos una vez al mes.", p: 1500, c: 10, u: 999, f: 3, g: 1})); this.pone("premios-2", 1);
    }
    // Precios nuevos: con los de antes, una racha de un solo día alcanzaba para una tarjeta. Si alguien ya cambió un precio a mano, se respeta.
    if (!this.lee("premios-3", 0)) {
      const N = {3000: 15000, 5500: 28000, 4500: 20000, 11000: 55000};
      for (const x of this.q("SELECT id, v FROM premios")) { const v = JSON.parse(x.v), y = PRIMEROS.find(z => z.n === v.n); if (y && N[v.p] === y.p) this.q("UPDATE premios SET v = ? WHERE id = ?", JSON.stringify({...v, p: y.p}), x.id); }
      this.pone("premios-3", 1);
    }
  }
  // Lo que se aprobó y no se pagó en 3 días vuelve a estar disponible.
  vence() { this.q("UPDATE canjes SET est = 'vencido', cambio = ? WHERE est = 'aprobado' AND sig IS NULL AND cambio < ?", Date.now(), Date.now() - PLAZO); }
  libre() { return this.lee("fondo", 0) + this.enPremios() - this.q(`SELECT COALESCE(SUM(c), 0) AS n FROM canjes WHERE est IN ${VIVOS}`)[0].n; }
  premio(id) { const x = this.q("SELECT v FROM premios WHERE id = ?", String(id))[0]; if (!x) return null; const v = JSON.parse(x.v); return {id, ...v, q: Math.max(0, v.u - this.q(`SELECT COUNT(*) AS n FROM canjes WHERE premio = ? AND est IN ${VIVOS}`, id)[0].n)}; }
  premios() {
    this.vence(); const l = this.libre(), mes = this.delMes();
    return {bol: this.bolsa(0), min: PARTIDAS, ...PAUSA ? {pausa: 1} : {}, l: this.q("SELECT id FROM premios ORDER BY at, id").map(x => this.premio(x.id)).map(({c, ...x}) => ({...x, q: c > l ? 0 : c ? Math.min(x.q, Math.floor(mes / c)) : x.q})),
      dados: this.q("SELECT quien, n, cambio, ver FROM canjes WHERE est = 'entregado' ORDER BY cambio DESC LIMIT 20").map(x => [x.ver ? this.apodo(x.quien) : "", x.n, x.cambio])};
  }
  // La moneda: quién tiene cuánto. Se guarda un minuto; si no se puede leer, vale lo último.
  async moneda() {
    if (!this.mon || Date.now() - this.mon.at > this.minimo) try {
      const r = await fetch(this.fuente + "?t=" + Math.floor(Date.now() / 6e4), {signal: AbortSignal.timeout(10000)}), d = r.ok && await r.json();
      if (d?.version === 1) { this.mon = {at: Date.now(), mint: String(d.mint), caja: typeof d.caja === "string" ? d.caja : "", j: d.jugadores || {}}; try { this.miraEnvios(this.mon.j); } catch (e) { console.error(e); } this.pone("sus", d.sus || {}); this.miraSus(this.mon.j); }
    } catch (e) { console.error(e); }
    return this.mon || {at: 0, mint: "", caja: "", j: {}};
  }
  // De lo ganado con la suscripción, lo que habría ganado sin ella: las victorias valen el doble, así que cuenta la mitad; de los contratos de cada día, uno, y como mucho lo que paga uno medio.
  base(id, ganado) {
    // Lo ganado en eventos con entrada tampoco cuenta (ver evento.js), ni lo ganado por invitar (ver grabadora.js): si no, se harían cuentas falsas para eso.
    const ev = this.q("SELECT COALESCE(SUM(n), 0) AS n, COALESCE(SUM(CASE WHEN s = 2 THEN n ELSE 0 END), 0) AS s FROM pagosm WHERE quien = ? AND (k LIKE 's-%-ev%' OR k LIKE ? OR k LIKE ?)", id, `s-0-${id}-i%`, `s-0-${id}-b%`)[0], S0 = Math.min(ganado, this.minado(id, ganado)); ganado = Math.max(0, ganado - ev.n);
    const S = Math.min(ganado, Math.max(0, S0 - ev.s)); if (!S) return ganado; const dia = new Map(); let c = 0, s = 0;
    for (const x of this.q("SELECT k, n FROM pagosm WHERE quien = ? AND s = 1", id)) { if (x.k[0] === "c") { const d = x.k.split("-")[1]; c += x.n; dia.set(d, Math.max(dia.get(d) || 0, Math.min(x.n, 20))); } else s += x.n; }
    return ganado - S + Math.floor(Math.max(0, S - c - s) / 2) + Math.min(S, [...dia.values()].reduce((a, b) => a + b, 0) + s);
  }
  // Quién le manda monedas a quién. La lista solo trae saldos: si entre una y otra a uno le bajan N y a otro le suben los mismos N sin ganarlos, fue un envío. Con dos parejas posibles no se anota ninguna.
  // Quien le mandó a una sola cuenta el 60% o más de lo que ganó (30 ESCUDO o más) sale con ella en la lista de sospechosos. Decide el dueño: aquí no se castiga a nadie solo.
  miraEnvios(j) {
    this.ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS envios (de INTEGER NOT NULL, a INTEGER NOT NULL, n INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (de, a))");
    const an = this.lee("monant", null), ya = Object.fromEntries(Object.entries(j).map(([k, x]) => [k, (+x.saldo || 0) - (+x.ganado || 0)])), baja = new Map(), sube = new Map(); if (JSON.stringify(an) === JSON.stringify(ya)) return; this.pone("monant", ya); if (!an) return;
    for (const [k, v] of Object.entries(ya)) { if (!(k in an) || !/^\d{1,10}$/.test(k)) continue; const d = v - an[k]; if (Math.abs(d) < 3) continue; const M = d < 0 ? baja : sube, n = Math.abs(d); M.set(n, [...(M.get(n) || []), +k]); }
    for (const [n, l] of baja) { const s = sube.get(n); if (l.length !== 1 || s?.length !== 1) continue; this.q("INSERT INTO envios VALUES (?, ?, ?, ?) ON CONFLICT(de, a) DO UPDATE SET n = n + excluded.n, at = excluded.at", l[0], s[0], n, Math.floor(Date.now() / 1000));
      const t = this.q("SELECT n FROM envios WHERE de = ? AND a = ?", l[0], s[0])[0].n; if (t < 30 || t < .6 * (+j[l[0]].ganado || 0)) continue; this.apunta(l[0], "junta", t); let r = 0; for (const x of this.q("SELECT de, n FROM envios WHERE a = ?", s[0])) if (x.n >= 30 && x.n >= .6 * (+j[x.de]?.ganado || 0)) r += x.n; this.apunta(s[0], "recibe", r); }
  }
  // Solo cuentan las monedas ganadas jugando, no las que te enviaron: así no sirve juntar varias cuentas.
  cuentas(id, m) {
    const j = m.j[id] || {}, uso = this.q("SELECT COALESCE(SUM(p), 0) AS n FROM canjes WHERE quien = ? AND est IN ('aprobado', 'pagado', 'entregado')", id)[0].n, puede = Math.max(0, this.base(id, +j.ganado || 0) - uso);
    return {saldo: +j.saldo || 0, puede, w: typeof j.w === "string" ? j.w : "", partidas: this.carga().get(id)?.d?.[90]?.[0] ?? 0};
  }
  async misPremios(w, id) {
    const m = await this.moneda(), x = this.cuentas(id, m), adm = this.nivel(id) > 1, C = "id, premio, n, p, f, est, at, cambio, sig, falla, nota";
    this.da(w, {k: "prs", ...this.premios(), bol: this.bolsa(id), yo: {saldo: x.saldo, puede: x.puede, sus: this.susc(id) ? 1 : 0, partidas: x.partidas, w: x.w, app: this.lee("app-" + id, 0) ? 1 : 0}, m: this.q(`SELECT ${C} FROM canjes WHERE quien = ? ORDER BY at DESC LIMIT 20`, id),
      ...adm ? {fondo: this.lee("fondo", 0), libre: Math.max(0, this.libre()), mes: Math.min(this.delMes(), Math.max(0, this.libre())), adm: this.q(`SELECT ${C}, quien, c, dato FROM canjes WHERE est IN ('pedido', 'aprobado', 'pagado') ORDER BY at LIMIT 100`).map(y => ({...y, quien: [y.quien, this.apodo(y.quien)]})), costos: Object.fromEntries(this.q("SELECT id FROM premios").map(y => [y.id, this.premio(y.id).c])), ...this.nivel(id) > 2 ? {badm: this.bolsaAdm()} : {}} : {}});
  }
  refresca(...ids) { for (const x of this.todas()) if (ids.includes(x.s.id) || this.nivel(x.s.id) > 1) this.misPremios(x.w, x.s.id); }
  jefes() { return [...new Set([1103884583, ...this.q("SELECT id FROM roles WHERE rol = 'admin'").map(x => x.id)])]; }
  // Mira en la red si esa operación mandó las monedas justas a la caja del servidor (o las quemó, si el servidor es de los de antes), desde la wallet del jugador y con la nota de este canje.
  // Devuelve "si", "no", "espera" (la red todavía no la muestra) o "red" (no se pudo preguntar).
  async quemo(sig, c, w, mint, caja) {
    if (!w || !mint) return "red"; let t;
    try {
      const r = await fetch(this.env.SOLANA || RED, {method: "POST", headers: {"Content-Type": "application/json"}, signal: AbortSignal.timeout(10000), body: JSON.stringify({jsonrpc: "2.0", id: 1, method: "getTransaction", params: [sig, {encoding: "jsonParsed", commitment: "confirmed", maxSupportedTransactionVersion: 0}]})});
      const d = await r.json(); if (!r.ok || d.error) return "red"; t = d.result;
    } catch (e) { return "red"; }
    if (!t) return "espera"; if (t.meta?.err) return "no";
    const l = t.transaction?.message?.instructions || [], notas = l.filter(i => i.program === "spl-memo").map(i => i.parsed), q = l.filter(i => i.programId === "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb" && (caja ? i.parsed?.type === "transferChecked" && i.parsed.info?.destination === caja : /^burn/.test(i.parsed?.type))).map(i => i.parsed.info);
    return notas.length === 1 && notas[0] === "escuadra:canje:" + c.id && q.length === 1 && q[0].mint === mint && q[0].authority === w && (q[0].tokenAmount?.amount ?? q[0].amount) === String(c.p) ? "si" : "no";
  }
}

Object.assign(ACCIONES, {
  async prs(w, s) { await this.misPremios(w, s.id); },
  async pr(w, s, d) {
    const err = t => this.da(w, {k: "err", t});
    if (d.q === "pide") {
      if (PAUSA) return err("pr-pausa");
      if (this.callado(s.id)) return err("callado"); if (!d.mayor) return err("pr-edad");
      const m = await this.moneda(); this.vence();
      const x = this.premio(String(d.id)), y = this.cuentas(s.id, m); if (!x || !x.q || x.c > this.libre()) return err("pr-agotado");
      if (x.c > this.delMes()) return err("pr-agotado");
      if (this.q("SELECT 1 FROM canjes WHERE quien = ? AND est IN ('pedido', 'aprobado', 'pagado')", s.id).length) return err("pr-ya");
      if (this.q("SELECT 1 FROM canjes WHERE quien = ? AND est = 'entregado' AND at > ?", s.id, Date.now() - CADA).length) return err("pr-mes");
      if (y.partidas < PARTIDAS) return err("pr-partidas"); if (y.saldo < x.p || y.puede < x.p) return err("pr-monedas");
      const a = Date.now(); this.q("INSERT INTO canjes (id, quien, premio, n, p, c, f, est, at, cambio, ver, g) VALUES (?, ?, ?, ?, ?, ?, ?, 'pedido', ?, ?, ?, ?)", azar(6), s.id, x.id, x.n, x.p, x.c, x.f, a, a, d.ver ? 1 : 0, x.g ? 1 : 0);
      this.manda(this.jefes(), ["Piden un premio", `${this.apodo(s.id)} pide: ${x.n}.`], ["Prize request", `${this.apodo(s.id)} asks for: ${x.n}.`], "premios");
      return this.refresca(s.id);
    }
    const c = this.q("SELECT * FROM canjes WHERE id = ? AND quien = ?", String(d.c), s.id)[0]; if (!c) return;
    if (d.q === "anula") { if (c.est === "pedido" || c.est === "aprobado" && !c.sig) this.q("UPDATE canjes SET est = 'anulado', cambio = ? WHERE id = ?", Date.now(), c.id); return this.refresca(s.id); }
    if (d.q === "dato") { if (["aprobado", "pagado"].includes(c.est) && c.f) this.q("UPDATE canjes SET dato = ? WHERE id = ?", limpia(d.t, 240), c.id); return this.refresca(s.id); }
    if (d.q === "firma") {
      if (!["aprobado", "vencido"].includes(c.est) || typeof d.sig !== "string" || !/^[1-9A-HJ-NP-Za-km-z]{60,90}$/.test(d.sig)) return;
      if (this.q("SELECT 1 FROM canjes WHERE sig = ? AND id <> ?", d.sig, c.id).length) return err("pr-pago");
      const m = await this.moneda(), wal = this.q("SELECT w FROM wallets WHERE id = ?", s.id)[0]?.w || this.cuentas(s.id, m).w, r = await this.quemo(d.sig, c, wal, m.mint, m.caja);
      if (r === "no") return err("pr-pago");
      if (r === "si") {
        const antes = this.q("SELECT est FROM canjes WHERE id = ?", c.id)[0]?.est; if (!["aprobado", "vencido"].includes(antes)) return;
        this.q("UPDATE canjes SET est = 'pagado', sig = ?, falla = 0, cambio = ? WHERE id = ?", d.sig, Date.now(), c.id);
        this.manda(this.jefes(), ["Premio por entregar", `${this.apodo(s.id)} ya pagó: ${c.n}.`], ["Prize to deliver", `${this.apodo(s.id)} has paid: ${c.n}.`], "premios");
      } else if (r === "red") this.q("UPDATE canjes SET sig = ?, falla = 1 WHERE id = ? AND est IN ('aprobado', 'vencido')", d.sig, c.id);   // la revisa un administrador
      this.da(w, {k: "prf", c: c.id, r}); return this.refresca(s.id);
    }
  },
  // Administradores: aprobar, rechazar, entregar, precios y fondo. Nadie aprueba lo suyo.
  pa(w, s, d) {
    if (this.nivel(s.id) < 2) return this.da(w, {k: "err", t: "permiso"}); const a = Date.now();
    if (d.q === "fondo") { if (this.nivel(s.id) < 3) return this.da(w, {k: "err", t: "permiso"}); if (ent(d.v, 0, 1e6)) this.pone("fondo", d.v); return this.refresca(s.id); }
    if (d.q === "premio") {
      const x = d.v, v = x && {n: limpia(x.n, 40), d: limpia(x.d, 160), p: x.p, c: x.c, u: x.u, f: ent(x.f, 0, 3) ? x.f : 0, g: x.g ? 1 : 0}, id = String(d.id || "");
      if (d.v === null) this.q("DELETE FROM premios WHERE id = ?", id);
      else if (!v || v.n.length < 3 || !ent(v.p, 1, 1e6) || !ent(v.c, 0, 1e5) || !ent(v.u, 0, 999)) return this.da(w, {k: "err", t: "pr-datos"});
      else if (id) this.q("UPDATE premios SET v = ? WHERE id = ?", JSON.stringify(v), id);
      else if (this.q("SELECT COUNT(*) AS n FROM premios")[0].n < 30) this.q("INSERT INTO premios VALUES (?, ?, ?)", azar(4), JSON.stringify(v), a);
      return this.refresca(s.id);
    }
    const c = this.q("SELECT * FROM canjes WHERE id = ?", String(d.c))[0]; if (!c) return; if (c.quien === s.id) return this.da(w, {k: "err", t: "pr-tuyo"});
    const pon = (est, es, en) => { this.q("UPDATE canjes SET est = ?, cambio = ?, nota = ? WHERE id = ?", est, a, limpia(d.t, 160), c.id); if (es) this.manda([c.quien], es, en, "premios"); };
    if (d.q === "si" && c.est === "pedido") pon("aprobado", ["Premio aprobado", `${c.n}. Tienes 3 días para pagarlo con tus ESCUDO.`], ["Prize approved", `${c.n}. You have 3 days to pay for it with your ESCUDO.`]);
    if (d.q === "no" && c.est === "pedido") pon("no", ["Premio no aprobado", `${c.n}. No se gastó ninguna moneda.`], ["Prize not approved", `${c.n}. No coins were spent.`]);
    if (d.q === "mano" && c.falla && ["aprobado", "vencido"].includes(c.est)) { this.q("UPDATE canjes SET falla = 0 WHERE id = ?", c.id); pon("pagado"); }
    if (d.q === "ya" && c.est === "pagado") { pon("entregado", ["Tu premio va en camino", `${c.n}. Gracias por jugar.`], ["Your prize is on its way", `${c.n}. Thanks for playing.`]); this.q("UPDATE canjes SET dato = '' WHERE id = ?", c.id); }
    if (d.q === "devuelve" && c.est === "pagado") { pon("devuelto", ["Premio cancelado", `${c.n}. Te devuelven tus ${c.p} ESCUDO.`], ["Prize cancelled", `${c.n}. You get your ${c.p} ESCUDO back.`]); this.q("UPDATE canjes SET dato = '' WHERE id = ?", c.id); }
    this.refresca(c.quien, s.id);
  },
  // El dueño conecta el programa de su servidor: aquí solo se guarda la llave pública, que no es secreta.
  rec(w, s, d) { if (this.nivel(s.id) < 3) return this.da(w, {k: "err", t: "permiso"}); if (!/^[0-9a-f]{64}$/.test(d.p)) return; this.pone("recolector", d.p); this.da(w, {k: "recok"}); }
});
