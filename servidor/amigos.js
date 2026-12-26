// Amigos. Uno lo pide y el otro acepta; al aceptar, los dos se siguen. En Steam lo mandan sus propios programas: cada quien, con su toque (ver amigos.js de la página).
import {Jugadas} from "./jugadas.js";
import {ACCIONES} from "./sala.js";

const TOPE = 200, idBien = n => Number.isInteger(n) && n > 0 && n <= 4294967295;

export class Amigos extends Jugadas {
  constructor(ctx, env) { super(ctx, env); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS amigos (de INTEGER NOT NULL, a INTEGER NOT NULL, si INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (de, a))"); ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS amigos_a ON amigos (a)"); }
  amigosDe(id) { return this.q("SELECT CASE WHEN de = ? THEN a ELSE de END AS o FROM amigos WHERE si = 1 AND (de = ? OR a = ?)", id, id, id).map(x => x.o); }
  misAmigos(id) {
    const on = new Map(); for (const x of this.todas()) if (!x.s.mz && !on.has(x.s.id)) on.set(x.s.id, x.s.c); const f = o => [o, this.apodo(o)];
    return {k: "ams", l: this.amigosDe(id).map(o => [...f(o), on.has(o) ? 1 : 0]).sort((a, b) => b[2] - a[2] || a[1].localeCompare(b[1])), me: this.q("SELECT de FROM amigos WHERE a = ? AND si = 0 ORDER BY at DESC LIMIT 30", id).map(x => f(x.de)), yo: this.q("SELECT a FROM amigos WHERE de = ? AND si = 0 LIMIT 100", id).map(x => x.a)};
  }
}

Object.assign(ACCIONES, {
  ams(w, s) { this.da(w, this.misAmigos(s.id)); },
  // q: pide, si, no, quita.
  am(w, s, d) {
    const e = t => this.da(w, {k: "err", t}), id = d.id, a = Date.now(); if (!idBien(id) || id === s.id) return; const mia = this.q("SELECT si FROM amigos WHERE de = ? AND a = ?", s.id, id)[0], suya = this.q("SELECT si FROM amigos WHERE de = ? AND a = ?", id, s.id)[0], ya = mia?.si || suya?.si;
    const cierra = () => { this.da(w, this.misAmigos(s.id)); this.aUno(id, {k: "amr"}); };
    if (d.q === "quita") { this.q("DELETE FROM amigos WHERE (de = ? AND a = ?) OR (de = ? AND a = ?)", s.id, id, id, s.id); return cierra(); }
    if (d.q === "no") { this.q("DELETE FROM amigos WHERE de = ? AND a = ? AND si = 0", id, s.id); return this.da(w, this.misAmigos(s.id)); }
    if (ya) return this.da(w, this.misAmigos(s.id));
    if (suya && (d.q === "si" || d.q === "pide")) {
      if (this.amigosDe(s.id).length >= TOPE) return e("am-tope"); this.q("UPDATE amigos SET si = 1, at = ? WHERE de = ? AND a = ?", a, id, s.id); this.q("DELETE FROM amigos WHERE de = ? AND a = ?", s.id, id);
      for (const [x, y] of [[s.id, id], [id, s.id]]) if (this.sigo(x).length < 480) this.q("INSERT INTO sigue (quien, a) VALUES (?, ?) ON CONFLICT DO NOTHING", x, y);
      this.aUno(id, {k: "ams1", id: s.id, n: s.n}); this.manda([id], [`${s.n} aceptó tu solicitud`, "Ya son amigos en La Escuadra."], [`${s.n} accepted your request`, "You are now friends on La Escuadra."], "busca"); ACCIONES.sgs.call(this, w, s); return cierra();
    }
    if (d.q !== "pide" || mia) return this.da(w, this.misAmigos(s.id)); if (this.callado(s.id)) return e("callado"); if (!this.persona(id)) return e("am-no"); if (this.bloqueo(id, s.id)) return e("pm-bloq"); if (this.amigosDe(s.id).length >= TOPE) return e("am-tope");
    if (this.puedeInv && !this.puedeInv(s, "a" + id, 6e4, 40)) return e("am-muchas");
    this.q("INSERT INTO amigos (de, a, si, at) VALUES (?, ?, 0, ?)", s.id, id, a); this.aUno(id, {k: "amp", id: s.id, n: s.n}); this.manda([id], [`${s.n} quiere ser tu amigo`, "Toca para aceptar."], [`${s.n} wants to be your friend`, "Tap to accept."], "busca"); cierra();
  }
});
