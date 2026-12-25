// Buscador de jugadores con filtros, invitaciones al clan e invitaciones para jugar Dota en grupo.
// GET /api/buscar?q=&rol=&med=&min=&orden=&linea=1&sinclan=1&desde= → {l: [filas], hay}
// Las fichas salen de las mismas partidas que revisa el recolector (30 días, con Turbo, sin eventos ni bots).
// Dota no dice qué rol jugaste, así que se calcula: con pocos últimos golpes por minuto y más asistencias que asesinatos, cuenta como partida de support.
import {Privado} from "./privado.js";
import {ACCIONES} from "./sala.js";

const DIA = 864e5, PAG = 30, PARTY = 5, MODOS = ["ranked", "normal", "turbo"], idBien = n => Number.isInteger(n) && n > 0 && n <= 4294967295;
const llano = t => String(t).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
// Suma de unas partidas: [partidas, victorias, asesinatos, muertes, asistencias, oro/min, últimos golpes, daño, curación, torres], ya en promedio salvo las dos primeras.
const suma = l => { const n = l.length, m = k => n ? Math.round(l.reduce((a, x) => a + (+x[k] || 0), 0) / n * 10) / 10 : 0; return [n, l.filter(x => (x.player_slot < 128) === x.radiant_win).length, m("kills"), m("deaths"), m("assists"), Math.round(m("gold_per_min")), Math.round(m("last_hits")), Math.round(m("hero_damage")), Math.round(m("hero_healing")), Math.round(m("tower_damage"))]; };
export const esSupport = m => (m.last_hits || 0) / Math.max(1, m.duration / 60) < 3.2 && (m.assists || 0) >= (m.kills || 0);
export function ficha(l) {
  const de = Date.now() / 1000 - 30 * 86400, v = l.filter(m => typeof m.radiant_win === "boolean" && m.duration >= 600 && m.game_mode !== 19 && ![4, 12].includes(m.lobby_type) && m.start_time > de && Number.isFinite(m.last_hits)), h = new Map(); if (!v.length) return null;
  for (const m of v) if (m.hero_id) { const x = h.get(m.hero_id) || [m.hero_id, 0, 0]; x[1]++; if ((m.player_slot < 128) === m.radiant_win) x[2]++; h.set(m.hero_id, x); }
  return {t: suma(v), s: suma(v.filter(esSupport)), c: suma(v.filter(m => !esSupport(m))), h: [...h.values()].sort((a, b) => b[1] - a[1]).slice(0, 3), u: Math.max(...v.map(m => m.start_time + m.duration))};
}
// Lo que se puede ordenar. El porcentaje lleva partidas neutras para que un 3 de 3 no le gane a un 60 de 90.
const kda = x => (x[2] + x[4]) / Math.max(1, x[3]), VE = {pct: x => (x[1] + 5) / (x[0] + 10), kda, kills: x => x[2], asis: x => x[4], muertes: x => -x[3], oro: x => x[5], golpes: x => x[6], dano: x => x[7], cura: x => x[8], torres: x => x[9], partidas: x => x[0]};

export class Buscar extends Privado {
  constructor(ctx, env) {
    super(ctx, env); const q = ctx.storage.sql;
    q.exec("CREATE TABLE IF NOT EXISTS fichas (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, v TEXT NOT NULL)");
    q.exec("CREATE TABLE IF NOT EXISTS clani (id INTEGER NOT NULL, clan TEXT NOT NULL, de INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (id, clan))");
    this.fic = null; this.llame = new Map();
  }
  fichas() { return this.fic ||= new Map(this.q("SELECT id, v FROM fichas").map(x => [x.id, JSON.parse(x.v)])); }
  // La llaman el recolector y la alarma cuando traen los 90 días enteros.
  anotaFicha(id, l) { try { const f = ficha(l); if (!f) return; this.fichas().set(id, f); this.q("INSERT INTO fichas VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET at = excluded.at, v = excluded.v", id, Date.now(), JSON.stringify(f)); } catch (e) { console.error(e); } }
  busca2(o, yo, fuera) {
    const no = new Set(fuera), g = this.carga(), f = this.fichas(), q = llano(o.q || "").slice(0, 40), n = /(\d{4,17})\D*$/.exec(q)?.[1], id0 = n ? n.length === 17 ? Number(BigInt(n) - 76561197960265728n) : +n : 0;
    const on = new Map(); for (const {s} of this.todas()) if (!s.mz) on.set(s.id, Math.max(on.get(s.id) || 0, s.c === "lobby" ? 1 : 2));
    const rol = new Map(this.q("SELECT k, v FROM estado WHERE k LIKE 'r:%'").map(x => [+x.k.slice(2), +JSON.parse(x.v) || 0])), cl = new Map(this.q("SELECT m.id, c.tag FROM clanm m JOIN clanes c ON c.id = m.clan").map(x => [x.id, x.tag])), med = new Map(this.q("SELECT id, tier FROM liga WHERE tier > 0").map(x => [x.id, x.tier]));
    const que = o.rol === "s" ? "s" : o.rol === "c" ? "c" : "t", R = +o.rol || 0, ve = VE[o.orden] || VE.pct, min = Math.max(1, Math.min(200, +o.min || 0)), l = [];
    for (const [id, p] of g) {
      if (no.has(id)) continue; const x = f.get(id), d = x?.[que], r = rol.get(id) || 0; if (q && id !== id0 && !llano(p.n).includes(q)) continue;
      if (o.linea && !on.has(id) || o.sinclan && cl.has(id)) continue;
      // Con un nombre escrito, los filtros de juego no esconden a nadie: se busca a esa persona.
      if (!q && (R && r !== R || o.med && (med.get(id) || 0) < +o.med * 10 || !(d?.[0] >= min))) continue;
      l.push([id, p.n, med.get(id) || 0, r, cl.get(id) || "", on.get(id) || 0, d || null, x ? Math.round(100 * x.s[0] / Math.max(1, x.t[0])) : -1, x?.h || [], x?.u || 0]);
    }
    l.sort((a, b) => (b[6] ? ve(b[6]) : -1e9) - (a[6] ? ve(a[6]) : -1e9) || a[0] - b[0]); const de = Math.max(0, +o.desde || 0); return {hay: l.length, desde: de, l: l.slice(de, de + PAG)};
  }
  // Las invitaciones a clanes que tengo, mientras no esté en ninguno.
  miClan(id) { const x = super.miClan(id); if (!x.mio) x.inv = this.q("SELECT i.clan, i.de, c.nombre, c.tag FROM clani i JOIN clanes c ON c.id = i.clan WHERE i.id = ? AND i.at > ? ORDER BY i.at DESC LIMIT 10", id, Date.now() - 14 * DIA).map(y => [y.clan, y.nombre, y.tag, this.apodo(y.de)]); return x; }
  mete2(id, c) { super.mete2(id, c); this.q("DELETE FROM clani WHERE id = ?", id); }
  // Tope de invitaciones, para que nadie moleste. k: a quién y para qué.
  puedeInv(s, k, cada, tope) { const a = Date.now(), m = this.llame, y = m.get(s.id) || []; const l = y.filter(x => a - x[1] < 36e5); if (l.length >= tope || l.some(x => x[0] === k && a - x[1] < cada)) return false; l.push([k, a]); if (m.size > 4000) m.clear(); m.set(s.id, l); return true; }
  // El canal donde se junta el grupo: el que tiene abierto; si no hay, se abre uno.
  grupoDe(w, s, modo, roles) { const c0 = this.q("SELECT c, modo FROM busca WHERE id = ?", s.id)[0]; if (c0 && s.c === c0.c) return c0; ACCIONES.busco.call(this, w, s, {m: MODOS.includes(modo) ? modo : "ranked", r: roles || [], t: this.q("SELECT tier FROM liga WHERE id = ?", s.id)[0]?.tier || 0}); return this.q("SELECT c, modo FROM busca WHERE id = ?", s.id)[0]; }
  cuantosEn(c) { return new Set(this.todas().filter(x => x.s.c === c).map(x => x.s.id)).size; }
}

Object.assign(ACCIONES, {
  // Invitar a alguien a mi clan. Si el clan pide permiso, solo invita el jefe.
  clinv(w, s, d) {
    const e = t => this.da(w, {k: "err", t}), c = this.clanDe(s.id), x = c && this.clan(c), id = d.id; if (!x) return e("ci-sin"); if (this.callado(s.id)) return e("callado"); if (!x.abierto && x.jefe !== s.id) return e("ci-jefe");
    if (!idBien(id) || !this.persona(id)) return e("ci-steam"); if (this.clanDe(id)) return e("ci-ya"); if (this.bloqueo(id, s.id)) return e("pm-bloq"); if (this.genteDe(c).length >= 30) return e("cl-lleno");
    if (this.q("SELECT 1 FROM clani WHERE id = ? AND clan = ? AND at > ?", id, c, Date.now() - 3 * DIA).length) return e("ci-dos"); if (!this.puedeInv(s, "c" + id, 36e5, 30)) return e("jug-muchas");
    this.q("INSERT INTO clani VALUES (?, ?, ?, ?) ON CONFLICT(id, clan) DO UPDATE SET de = excluded.de, at = excluded.at", id, c, s.id, Date.now()); this.aEl(id); this.aUno(id, {k: "clinv", c, n: x.nombre, t: x.tag, de: s.n});
    this.manda([id], [`${s.n} te invita a ${x.nombre}`, "Acepta o rechaza en Clanes."], [`${s.n} invites you to ${x.nombre}`, "Accept or decline in Clans."], "clanes"); this.da(w, {k: "listo", t: "clinv", id});
  },
  clinvr(w, s, d) {
    const e = t => this.da(w, {k: "err", t}), i = this.q("SELECT clan FROM clani WHERE id = ? AND clan = ?", s.id, String(d.c))[0]; if (!i) return e("cl-no"); this.q("DELETE FROM clani WHERE id = ? AND clan = ?", s.id, i.clan);
    if (d.si) { if (!this.clan(i.clan)) return e("cl-no"); if (this.clanDe(s.id)) return e("cl-ya"); if (this.genteDe(i.clan).length >= 30) return e("cl-lleno"); this.mete2(s.id, i.clan); this.dice(i.clan); } else this.da(w, this.miClan(s.id));
  },
  // Invitar a jugar. Con id, a una persona; sin id, a todos los que están en línea y sueltos.
  jug(w, s, d) {
    const e = t => this.da(w, {k: "err", t}); if (this.callado(s.id)) return e("callado"); const uno = d.id !== undefined; if (uno && (!idBien(d.id) || d.id === s.id)) return;
    if (uno && !this.persona(d.id)) return e("ci-steam"); if (uno && this.bloqueo(d.id, s.id)) return e("pm-bloq"); if (!this.puedeInv(s, uno ? "j" + d.id : "todos", uno ? 3e5 : 9e5, 40)) return e(uno ? "jug-dos" : "jug-topeT");
    const g = this.grupoDe(w, s, d.m, Array.isArray(d.r) ? d.r : []); if (!g) return; const n = this.cuantosEn(g.c); if (n >= PARTY) return e("lleno"); const o = {k: "jinv", c: g.c, de: s.id, n: s.n, m: g.modo, van: n, t: this.q("SELECT tier FROM liga WHERE id = ?", s.id)[0]?.tier || 0, g: uno ? 0 : 1};
    if (uno) { const on = this.aUno(d.id, o); this.manda([d.id], [`${s.n} te invita a jugar Dota`, "Toca para entrar a su grupo."], [`${s.n} invites you to play Dota`, "Tap to join the group."], "equipo"); return this.da(w, {k: "listo", t: on ? "jug" : "jug-off", id: d.id}); }
    const v = new Set(); for (const x of this.todas()) if (!x.s.mz && x.s.id !== s.id && x.s.c !== g.c && (x.s.c === "lobby" || x.s.c.startsWith("c-")) && !(x.s.f & 4) && !this.bloqueo(x.s.id, s.id)) { v.add(x.s.id); this.da(x.w, o); } this.da(w, {k: "listo", t: "jug-todos", n: v.size});
  },
  // Aceptar: entra al canal del grupo y se le avisa a quien invitó, para que lo meta en el grupo de Dota.
  jugs(w, s, d) {
    const b = this.q("SELECT c, id FROM busca WHERE c = ?", String(d.c))[0]; if (!b) return this.da(w, {k: "err", t: "jug-fin"}); if (s.c !== b.c && this.cuantosEn(b.c) >= PARTY) return this.da(w, {k: "err", t: "lleno"});
    if (s.c !== b.c) ACCIONES.ir.call(this, w, s, {c: b.c}); if (s.c !== b.c) return; this.aUno(b.id, {k: "jok", id: s.id, n: s.n, van: this.cuantosEn(b.c)}); this.da(w, {k: "jva", id: b.id, n: this.apodo(b.id)});
  }
});
