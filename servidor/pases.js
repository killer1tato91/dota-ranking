// Inscripción a los campeonatos con pases, wallets unidas a la cuenta de Steam y premios. Va encima de sala.js.
// Los pases se compran con ESCUDO y los cuenta el servidor de la moneda (escudo.json). Aquí se lleva en qué campeonato se usó cada uno.
import {Sala, ACCIONES} from "./sala.js";

const ESCUDO = "https://killer1tato91.github.io/jj-opciones/escudo.json", MEMO = "escuadra:wallet:";
const limpia = (t, n) => typeof t === "string" ? t.normalize("NFC").replace(/[\p{C}\p{Zl}\p{Zp}]/gu, "").replace(/\s+/g, " ").trim().slice(0, n) : "";
const idBien = n => Number.isInteger(n) && n > 0 && n <= 4294967295, TOR = /^[\w-]{1,12}$/, POR_EQUIPO = 5;
const A58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const de58 = t => { let n = 0n; for (const c of t) n = n * 58n + BigInt(A58.indexOf(c)); const b = []; while (n) { b.unshift(Number(n % 256n)); n /= 256n; } for (const c of t) { if (c !== "1") break; b.unshift(0); } return Uint8Array.from(b); };
const de64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));

export class Pases extends Sala {
  constructor(ctx, env) {
    super(ctx, env);
    for (const t of ["equipos (id TEXT PRIMARY KEY, t TEXT NOT NULL, n TEXT NOT NULL, cap INTEGER NOT NULL, at INTEGER NOT NULL)", "miembros (t TEXT NOT NULL, id INTEGER NOT NULL, e TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (t, id))",
      "usos (t TEXT NOT NULL, id INTEGER NOT NULL, pago INTEGER NOT NULL, PRIMARY KEY (t, id))", "gratis (id INTEGER PRIMARY KEY, n INTEGER NOT NULL)", "wallets (id INTEGER PRIMARY KEY, w TEXT NOT NULL UNIQUE, at INTEGER NOT NULL)",
      "podios (t TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL)"]) ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS " + t);
    this.fuente = env.ESCUDO || ESCUDO; this.minimo = +env.ESCUDO_CADA || 6e4; this.leido = null; this.memo = new Map();
  }
  torneo(t) { const x = TOR.test(t) && this.q("SELECT v, at FROM torneos WHERE k = ?", "t:" + t)[0]; return x ? {...JSON.parse(x.v), cambio: x.at} : null; }
  // Lo que ve la página: equipos, quién está y si ya usó su pase (1 comprado, 2 regalado).
  inscritos(t) { if (!this.memo.has(t)) this.memo.set(t, this.arma(t)); return this.memo.get(t); }
  arma(t) {
    const usos = new Map(this.q("SELECT id, pago FROM usos WHERE t = ?", t).map(x => [x.id, x.pago ? 1 : 2])), m = this.q("SELECT id, e FROM miembros WHERE t = ? ORDER BY at, id", t);
    return {e: this.q("SELECT id, n, cap FROM equipos WHERE t = ? ORDER BY at, id", t).map(x => [x.id, x.n, x.cap, m.filter(y => y.e === x.id).map(y => [y.id, this.apodo(y.id), usos.get(y.id) || 0])]),
      n: this.q("SELECT COUNT(*) AS n FROM usos WHERE t = ? AND pago = 1", t)[0].n, pg: this.q("SELECT 1 FROM podios WHERE t = ?", t).length};
  }
  torneos() {
    const o = super.torneos();
    for (const [k, x] of Object.entries(o)) if (k.startsWith("t:") && (x.v.ins || x.v.pase)) o["i:" + k.slice(2)] = {v: this.inscritos(k.slice(2)), at: x.at};
    return o;
  }
  avisa(t) { this.memo.delete(t); const j = JSON.stringify({k: "tor", o: {["i:" + t]: {v: this.inscritos(t), at: Date.now()}}}); for (const x of this.todas()) this.da(x.w, j); }
  monedero() { return {wallets: this.q("SELECT id, w FROM wallets ORDER BY at LIMIT 5000").map(x => [x.id, x.w]), podios: Object.fromEntries(this.q("SELECT t, v FROM podios ORDER BY at DESC LIMIT 100").map(x => [x.t, JSON.parse(x.v)]))}; }

  // Pases comprados, según la moneda. Se guarda un minuto; si no se puede leer, vale lo último.
  async comprados(id) {
    if (!this.leido || Date.now() - this.leido.at > this.minimo) try {
      const r = await fetch(this.fuente + "?t=" + Math.floor(Date.now() / 6e4), {signal: AbortSignal.timeout(10000)}), d = r.ok && await r.json();
      if (d?.version === 1) { this.leido = {at: Date.now(), p: d.pases || {}}; this.pone("pases", this.leido.p); }
    } catch (e) { console.error(e); }
    return +(this.leido?.p || this.lee("pases", {}))[id] || 0;
  }
  // Primero se usan los comprados: esos son los que suman al premio.
  async libres(id) {
    const c = await this.comprados(id), u = this.q("SELECT pago, COUNT(*) AS n FROM usos WHERE id = ? GROUP BY pago", id), n = p => u.find(x => x.pago === p)?.n || 0;
    return {pago: Math.max(0, c - n(1)), gratis: Math.max(0, (this.q("SELECT n FROM gratis WHERE id = ?", id)[0]?.n || 0) - n(0))};
  }
  async misPases(w, id) { const l = await this.libres(id); this.da(w, {k: "pases", n: l.pago + l.gratis, w: this.q("SELECT w FROM wallets WHERE id = ?", id)[0]?.w || ""}); }
  sale(t, id) {
    const m = this.q("SELECT e FROM miembros WHERE t = ? AND id = ?", t, id)[0]; if (!m) return;
    this.q("DELETE FROM miembros WHERE t = ? AND id = ?", t, id); this.q("DELETE FROM usos WHERE t = ? AND id = ?", t, id);
    const o = this.q("SELECT id FROM miembros WHERE e = ? ORDER BY at, id LIMIT 1", m.e)[0];
    if (!o) this.q("DELETE FROM equipos WHERE id = ?", m.e); else this.q("UPDATE equipos SET cap = ? WHERE id = ? AND cap = ?", o.id, m.e, id);
  }
}

const torAntes = ACCIONES.tor;
Object.assign(ACCIONES, {
  tor(w, s, d) {
    const id = typeof d.c === "string" ? d.c.slice(2).split(".")[0] : "", es = this.nivel(s.id) && /^t:[\w-]{1,12}$/.test(d.c), antes = es && this.torneo(id), pagado = es && this.q("SELECT 1 FROM podios WHERE t = ?", id).length;
    // Con el sorteo ya hecho no se cambia quién juega: solo la fecha.
    if (antes?.pase && d.v && !d.v.ins && !antes.ins) d = {...d, v: {...antes, cambio: undefined, ini: Number.isFinite(d.v.ini) ? d.v.ini : antes.ini}};
    if (antes?.ins && d.v && !d.v.ins) {
      // El sorteo solo admite equipos inscritos completos y con sus cinco pases usados.
      const l = this.inscritos(id).e.filter(e => e[3].length === POR_EQUIPO && e[3].every(m => m[2])), P = Array.isArray(d.v.parts) ? d.v.parts : [];
      if (P.length < 2 || new Set(P.map(p => p?.n)).size !== P.length || !P.every(p => { const e = l.find(x => x[1] === p?.n); return e && Array.isArray(p.m) && p.m.length === POR_EQUIPO && e[3].every(m => p.m.includes(m[0])); })) return this.da(w, {k: "err", t: "sorteo"});
      d = {...d, v: {...antes, cambio: undefined, ins: undefined, pase: 1, parts: P}};
    }
    if (es) this.memo.delete(id);
    torAntes.call(this, w, s, d);
    if (!es || !antes || !(antes.ins || antes.pase)) return es && d.v?.ins ? this.avisa(id) : undefined;
    // Al borrar un campeonato sin premiar, o al sortear, los pases que no jugaron vuelven a su dueño.
    if (d.v === null) { if (!pagado) this.q("DELETE FROM usos WHERE t = ?", id); this.q("DELETE FROM miembros WHERE t = ?", id); this.q("DELETE FROM equipos WHERE t = ?", id); return; }
    if (antes.ins && !d.v.ins) { const van = new Set((d.v.parts || []).flatMap(p => p.m)); for (const x of this.q("SELECT id FROM miembros WHERE t = ?", id)) if (!van.has(x.id)) this.sale(id, x.id); }
    this.avisa(id);
  },
  async mp(w, s) { await this.misPases(w, s.id); },
  // Equipos: crear, entrar, salir, sacar, borrar y usar el pase. Solo mientras la inscripción está abierta.
  async eq(w, s, d) {
    const err = t => this.da(w, {k: "err", t}), t = String(d.t), abierto = () => this.torneo(t)?.ins || 0; if (!abierto()) return err("cerrada");
    const mio = () => this.q("SELECT e FROM miembros WHERE t = ? AND id = ?", t, s.id)[0]?.e, cap = e => this.q("SELECT cap FROM equipos WHERE id = ? AND t = ?", e, t)[0]?.cap;
    if (this.callado(s.id) && ["crea", "entra"].includes(d.q)) return err("callado");
    if (d.q === "crea") {
      const n = limpia(d.n, 24); if (n.length < 2) return; if (mio()) return err("ya-equipo");
      const l = this.q("SELECT n FROM equipos WHERE t = ?", t); if (l.length >= abierto()) return err("completo"); if (l.some(x => x.n.toLowerCase() === n.toLowerCase())) return err("nombre");
      const e = [...crypto.getRandomValues(new Uint8Array(5))].map(x => x.toString(16).padStart(2, "0")).join(""), a = Date.now();
      this.q("INSERT INTO equipos VALUES (?, ?, ?, ?, ?)", e, t, n, s.id, a); this.q("INSERT INTO miembros VALUES (?, ?, ?, ?)", t, s.id, e, a);
    } else if (d.q === "entra") {
      if (mio()) return err("ya-equipo"); if (!cap(String(d.e))) return err("no-equipo");
      if (this.q("SELECT COUNT(*) AS n FROM miembros WHERE e = ?", d.e)[0].n >= POR_EQUIPO) return err("equipo-lleno");
      this.q("INSERT INTO miembros VALUES (?, ?, ?, ?)", t, s.id, d.e, Date.now());
    } else if (d.q === "sale") this.sale(t, s.id);
    else if (d.q === "saca") { const e = idBien(d.id) && this.q("SELECT e FROM miembros WHERE t = ? AND id = ?", t, d.id)[0]?.e; if (!e || cap(e) !== s.id && !this.nivel(s.id)) return err("permiso"); this.sale(t, d.id); }
    else if (d.q === "borra") { if (!this.nivel(s.id)) return err("permiso"); for (const x of this.q("SELECT id FROM miembros WHERE t = ? AND e = ?", t, String(d.e))) this.sale(t, x.id); }
    else if (d.q === "pase") {
      const l = await this.libres(s.id); if (!abierto()) return err("cerrada"); if (!mio()) return err("sin-equipo");
      if (this.q("SELECT 1 FROM usos WHERE t = ? AND id = ?", t, s.id).length) return;
      // Entre la consulta y ahora pudo usarse en otro campeonato: se cuenta otra vez sin esperar a nadie.
      const u = p => this.q("SELECT COUNT(*) AS n FROM usos WHERE id = ? AND pago = ?", s.id, p)[0].n, c = +(this.leido?.p || this.lee("pases", {}))[s.id] || 0, g = this.q("SELECT n FROM gratis WHERE id = ?", s.id)[0]?.n || 0;
      const p = c > u(1) ? 1 : g > u(0) ? 0 : -1; if (p < 0 || !(l.pago + l.gratis)) return err("sin-pase");
      this.q("INSERT INTO usos VALUES (?, ?, ?)", t, s.id, p);
    } else return;
    this.avisa(t); await this.misPases(w, s.id);
  },
  // Pases de regalo: solo el dueño y los administradores.
  async pg(w, s, d) {
    if (this.nivel(s.id) < 2) return this.da(w, {k: "err", t: "permiso"}); if (!idBien(d.id) || ![1, 2, 3, 4, 5].includes(d.n)) return;
    this.q("INSERT INTO gratis VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET n = n + excluded.n", d.id, d.n);
    this.da(w, {k: "listo", t: "regalo"}); for (const x of this.todas()) if (x.s.id === d.id) await this.misPases(x.w, d.id);
  },
  // Los tres primeros, para que la moneda pague. Se manda una sola vez.
  podio(w, s, d) {
    const t = String(d.t), T = this.torneo(t); if (this.nivel(s.id) < 2) return this.da(w, {k: "err", t: "permiso"}); if (!T?.pase || T.ins || this.q("SELECT 1 FROM podios WHERE t = ?", t).length) return;
    const eq = i => Number.isInteger(i) && T.parts[i]?.m; if (!Array.isArray(d.v) || d.v.length !== 3 || new Set(d.v).size !== 3 || !d.v.every(i => i === null || eq(i)) || !eq(d.v[0])) return;
    this.q("INSERT INTO podios VALUES (?, ?, ?)", t, JSON.stringify({v: d.v.map(i => i === null ? [] : T.parts[i].m), n: this.inscritos(t).n, pct: T.pct ?? 10, rep: T.rep || [50, 30, 20]}), Date.now());
    this.avisa(t);
  },
  // Wallet unida a la cuenta: la firma demuestra que es suya. Lo que se firma es una operación con la nota «escuadra:wallet:ID» que nunca se envía a la red.
  async wal(w, s, d) {
    const no = () => this.da(w, {k: "err", t: "wallet"}); if (typeof d.w !== "string" || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(d.w) || typeof d.m !== "string" || d.m.length > 1200 || typeof d.f !== "string" || d.f.length > 100) return no();
    try {
      const k = de58(d.w), m = de64(d.m), f = de64(d.f); if (k.length !== 32 || f.length !== 64) return no();
      const nota = new TextDecoder().decode(m).match(/escuadra:wallet:(\d{1,10})(?!\d)/g); if (nota?.length !== 1 || nota[0] !== MEMO + s.id) return no();
      if (!await crypto.subtle.verify("Ed25519", await crypto.subtle.importKey("raw", k, "Ed25519", false, ["verify"]), f, m)) return no();
    } catch (e) { return no(); }
    if (this.q("SELECT 1 FROM wallets WHERE w = ? AND id <> ?", d.w, s.id).length) return this.da(w, {k: "err", t: "wallet-otro"});
    this.q("INSERT INTO wallets VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET w = excluded.w, at = excluded.at", s.id, d.w, Date.now());
    await this.misPases(w, s.id);
  }
});
