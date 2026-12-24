// Buscar equipo: alguien pide gente y se abre su canal. Los demás entran con un toque. A quienes lo siguen les llega un aviso.
import {Liga} from "./liga.js";
import {ACCIONES} from "./sala.js";

const DURA = 2 * 36e5, EQUIPO = 5, MODOS = {ranked: ["Ranked", "Ranked"], normal: ["Normal", "Normal"], turbo: ["Turbo", "Turbo"]};

export class Equipo extends Liga {
  constructor(ctx, env) { super(ctx, env); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS busca (c TEXT PRIMARY KEY, id INTEGER NOT NULL, modo TEXT NOT NULL, roles TEXT NOT NULL, tier INTEGER NOT NULL, at INTEGER NOT NULL)"); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS llamo (id INTEGER PRIMARY KEY, at INTEGER NOT NULL)"); }
  // Va junto con la lista de canales. n: cuántos hay en cada canal.
  buscan(n) {
    const a = Date.now(); this.q("DELETE FROM busca WHERE at < ? OR c NOT IN (SELECT id FROM canales)", a - DURA);
    for (const x of this.q("SELECT c FROM busca WHERE at < ?", a - 9e4)) if (!n[x.c]) this.q("DELETE FROM busca WHERE c = ?", x.c);
    return this.q("SELECT c, id, modo, roles, tier, at FROM busca ORDER BY at DESC LIMIT 100").filter(x => (n[x.c] || 0) < EQUIPO).map(x => [x.c, x.id, this.apodo(x.id), x.modo, JSON.parse(x.roles), x.tier, x.at]);
  }
}

Object.assign(ACCIONES, {
  busco(w, s, d) {
    const err = t => this.da(w, {k: "err", t}); if (this.callado(s.id)) return err("callado");
    if (!Object.hasOwn(MODOS, d.m) || !Array.isArray(d.r)) return;
    const r = [...new Set(d.r)].filter(x => [1, 2, 3, 4, 5].includes(x)).sort(), t = Number.isInteger(d.t) && d.t >= 0 && d.t <= 85 ? d.t : 0;
    // Sirve el canal donde ya está; si no, el suyo; si no tiene, uno nuevo.
    let c = this.q("SELECT id FROM canales WHERE id = ? AND tipo = 'user'", s.c)[0]?.id || this.q("SELECT id FROM canales WHERE dueno = ? AND tipo = 'user'", s.id)[0]?.id;
    if (!c) { ACCIONES.crea.call(this, w, s, {n: ("Equipo de " + s.n).slice(0, 24)}); c = this.q("SELECT id FROM canales WHERE dueno = ? AND tipo = 'user'", s.id)[0]?.id; if (!c) return; }
    else if (s.c !== c) ACCIONES.ir.call(this, w, s, {c});
    if (s.c !== c) return;
    this.q("DELETE FROM busca WHERE id = ?", s.id);
    this.q("INSERT INTO busca VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(c) DO UPDATE SET id = excluded.id, modo = excluded.modo, roles = excluded.roles, tier = excluded.tier, at = excluded.at", c, s.id, d.m, JSON.stringify(r), t, Date.now());
    const u = this.q("SELECT at FROM llamo WHERE id = ?", s.id)[0]?.at || 0;
    if (Date.now() - u > DURA) {
      this.q("INSERT INTO llamo VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET at = excluded.at", s.id, Date.now());
      const [es, en] = MODOS[d.m]; this.manda(this.q("SELECT quien FROM sigue WHERE a = ?", s.id).map(x => x.quien), [`${s.n} busca equipo`, `${es}. Toca para entrar a su canal.`], [`${s.n} is looking for a team`, `${en}. Tap to join the channel.`], "equipo");
    }
    this.cambia();
  },
  nobusco(w, s, d) {
    const x = this.q("SELECT id FROM busca WHERE c = ?", String(d.c))[0]; if (!x) return;
    if (x.id !== s.id && !this.nivel(s.id) && this.q("SELECT dueno FROM canales WHERE id = ?", d.c)[0]?.dueno !== s.id) return this.da(w, {k: "err", t: "permiso"});
    this.q("DELETE FROM busca WHERE c = ?", d.c); this.cambia();
  }
});
