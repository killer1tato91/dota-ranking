// Las Gemas: saldo aparte del ESCUDO que solo compra piezas de adorno. No se envían, no se cambian por dinero ni por ESCUDO y no cuentan para premios ni eventos.
// Se ganan con las misiones de la semana y con la suscripción. Lo comprado es para siempre. Nada de esto da ventaja en una pelea.
// Mientras «gemas-on» esté apagado solo ven la tienda el dueño y los administradores.
import {Adorno} from "./adorno.js";
import {ACCIONES} from "./sala.js";
import {semanales} from "./misiones.js";
import {semanaDe, empieza} from "./ranking.js";

// Pieza → precio. f fondo, m marco, n nombre, e entrada, p piel y w alas de la Mazmorra.
export const CAT = {"f-dragon": 450, "f-neon": 400, "f-cristal": 400, "f-hondo": 450, "m-liche": 550, "m-fenix": 600, "m-cromo": 500, "m-titan": 500, "n-lava": 300, "n-holo": 350, "n-oro": 300, "e-rayo": 350, "e-portal": 350, "p-magma": 450, "p-galaxia": 500, "w-fenix": 900, "w-vacio": 800};
// Lo que se puede poner en la Mazmorra, con la misma forma que los objetos de botin.js. g: 1 porque no sale en cofres ni se hace con polvo.
export const GOBJ = {"p-magma": {t: "p", r: 3, g: 1, n: "Piel de magma", v: [0x8a6a62, 0, "magma"]}, "p-galaxia": {t: "p", r: 3, g: 1, n: "Piel de galaxia", v: [0x8a86c8, 0, "galaxia"]}, "w-fenix": {t: "w", r: 3, g: 1, n: "Alas de fénix", v: "fenix"}, "w-vacio": {t: "w", r: 3, g: 1, n: "Alas del vacío", v: "vacio"}};
const REGALO = 50, MES = 200, SEM = [15, 15, 20], CAMPO = {f: "f", m: "m", n: "x", e: "y"}, seg = () => Math.floor(Date.now() / 1000);

export class Gemas extends Adorno {
  constructor(ctx, env) {
    super(ctx, env); const q = ctx.storage.sql;
    // Cada movimiento tiene su clave, así nunca se paga ni se cobra dos veces lo mismo. El saldo es la suma.
    q.exec("CREATE TABLE IF NOT EXISTS gmov (k TEXT PRIMARY KEY, quien INTEGER NOT NULL, n INTEGER NOT NULL, at INTEGER NOT NULL)"); q.exec("CREATE INDEX IF NOT EXISTS gmov_quien ON gmov (quien)");
    q.exec("CREATE TABLE IF NOT EXISTS gtiene (quien INTEGER NOT NULL, o TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (quien, o))"); this.entro = new Map();
  }
  veGemas(id) { return !!this.lee("gemas-on", 0) || this.nivel(id) >= 2; }
  tieneG(id, o) { return !!CAT[o] && this.q("SELECT 1 FROM gtiene WHERE quien = ? AND o = ?", id, o).length > 0; }
  saldoG(id) { return this.q("SELECT COALESCE(SUM(n), 0) AS n FROM gmov WHERE quien = ?", id)[0].n; }
  daG(k, id, n) { this.q("INSERT INTO gmov VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING", k, id, n, seg()); }
  // Las misiones de la semana dan también Gemas.
  paga(k, id, n, es, en) { super.paga(k, id, n, es, en); const s = semanaDe(seg()), i = semanales(s).findIndex(x => k === `s-${s}-${id}-${x.c}`); if (i >= 0) this.daG(`g-${s}-${id}-${i}`, id, SEM[i]); }
  miGema(id) {
    if (!this.veGemas(id)) return {k: "gem", on: 0};
    const s = semanaDe(seg()), sus = this.susc(id), va = new Map(this.q("SELECT c, va FROM semana WHERE quien = ? AND s = ?", id, s).map(x => [x.c, x.va]));
    this.daG("hola-" + id, id, REGALO); if (sus) this.daG(`mes-${new Date().toISOString().slice(0, 7)}-${id}`, id, MES);
    const v = this.adorno0(id) || {}, eq = this.mazg?.(id).eq || {};
    return {k: "gem", on: this.lee("gemas-on", 0) ? 1 : 2, jefe: this.nivel(id) >= 3 ? 1 : 0, saldo: this.saldoG(id), cat: CAT, l: this.q("SELECT o FROM gtiene WHERE quien = ?", id).map(x => x.o).filter(o => CAT[o]), sus: sus ? 1 : 0, mes: MES,
      pone: ["f", "m", "n", "e"].map(t => t + "-" + v[CAMPO[t]]).concat(eq.p, eq.w).filter(o => CAT[o]), sem: semanales(s).map((x, i) => ({t: x.t, x: x.x, va: va.get(x.c) || 0, n: SEM[i]})), fin: empieza(s + 1)};
  }
  // Lo que se ve de cada quien. Si una pieza se devolvió, deja de verse.
  adorno0(id) {
    const v = super.adorno0(id), r = v && this.q("SELECT v FROM adornos WHERE id = ?", id)[0]; if (!r) return v; const c = JSON.parse(r.v), si = (t, x) => x && this.tieneG(id, t + "-" + x);
    if (CAT["f-" + c.f]) v.f = si("f", c.f) ? c.f : "noche"; if (CAT["m-" + c.m]) v.m = si("m", c.m) ? c.m : v.s ? "real" : ""; v.x = si("n", c.x) ? c.x : ""; v.y = si("e", c.y) ? c.y : ""; return v;
  }
  // Entrar a un canal con entrada propia: lo ven los que están dentro, como mucho una vez cada cinco minutos.
  mueve(w, s, c, aviso) {
    super.mueve(w, s, c, aviso); if (c === "lobby" || this.callado(s.id)) return; const a = Date.now(), k = s.id + c; if (a - (this.entro.get(k) || 0) < 3e5) return; const v = this.adorno0(s.id); if (!v?.y) return;
    if (this.entro.size > 3000) this.entro.clear(); this.entro.set(k, a); const m = JSON.stringify({k: "ent", id: s.id, n: s.n, y: v.y, x: v.x}); for (const x of this.todas()) if (x.s.c === c) this.da(x.w, m);
  }
}

Object.assign(ACCIONES, {
  gem(w, s) { this.da(w, this.miGema(s.id)); },
  gemc(w, s, d) {
    const p = Object.hasOwn(CAT, d.o) ? CAT[d.o] : 0; if (!p || !this.veGemas(s.id)) return; if (this.tieneG(s.id, d.o)) return this.da(w, this.miGema(s.id));
    if (this.saldoG(s.id) < p) return this.da(w, {k: "err", t: "gem-faltan"});
    this.q("INSERT INTO gtiene VALUES (?, ?, ?)", s.id, d.o, seg()); this.daG(`c-${s.id}-${d.o}-${seg()}`, s.id, -p); this.da(w, {...this.miGema(s.id), nueva: d.o});
  },
  // Ponerse o quitarse una pieza.
  gemp(w, s, d) {
    if (!this.tieneG(s.id, d.o)) return; const [t, x] = [d.o[0], d.o.slice(2)];
    if (CAMPO[t]) {
      const r = this.q("SELECT v FROM adornos WHERE id = ?", s.id)[0], v = r ? JSON.parse(r.v) : {f: "noche", h: 0, t: "", m: "", v: []}, c = CAMPO[t]; v[c] = v[c] === x ? (t === "f" ? "noche" : "") : x;
      this.q("INSERT INTO adornos VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET v = excluded.v, at = excluded.at", s.id, JSON.stringify(v), Date.now()); this.da(w, {k: "adr", id: s.id, v: this.adorno(s.id)});
    } else { const g = this.mazg(s.id); if (g.eq[t] === d.o) delete g.eq[t]; else g.eq[t] = d.o; this.q("INSERT INTO mazg (quien, eq) VALUES (?, ?) ON CONFLICT(quien) DO UPDATE SET eq = excluded.eq", s.id, JSON.stringify(g.eq)); }
    this.da(w, this.miGema(s.id));
  },
  // Solo el dueño: abrir o cerrar la tienda, y regalar Gemas.
  gemo(w, s, d) { if (this.nivel(s.id) < 3) return this.da(w, {k: "err", t: "permiso"}); this.pone("gemas-on", d.on ? 1 : 0); for (const x of this.todas()) if (!x.s.mz) this.da(x.w, {k: "gemon", on: d.on ? 1 : 0}); this.da(w, this.miGema(s.id)); },
  gemd(w, s, d) { const n = Math.floor(+d.n), id = Math.floor(+d.id); if (this.nivel(s.id) < 3 || !(n > 0 && n <= 5000) || !this.persona(id)) return this.da(w, {k: "err", t: this.nivel(s.id) < 3 ? "permiso" : "gem-quien"}); this.daG(`r-${id}-${Date.now()}`, id, n); for (const x of this.todas()) if (x.s.id === id && !x.s.mz) this.da(x.w, this.miGema(id)); this.da(w, {k: "gemdi", n, id, nom: this.apodo(id)}); }
});
