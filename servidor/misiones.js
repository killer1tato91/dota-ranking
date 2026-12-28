// Contratos y misiones. Cada día salen 6 contratos distintos para cada jugador: quien tiene la suscripción elige 3, y los demás 1 que no sea difícil; cada semana hay 3 misiones iguales para todos.
// Se cumplen con partidas de verdad: las trae el servidor desde OpenDota (ver recoge.js y ranking.js), nunca lo que diga el navegador.
// El pago lo hace el servidor de la moneda, que lee la lista en /api/monedero.
import {Canje} from "./canje.js";
import {ACCIONES} from "./sala.js";
import {semanaDe, empieza} from "./ranking.js";

const DIA = 86400, TOMA = 3, GRATIS = 1, DURA = 86400, ESPERA = 6 * 3600, PAGO = [10, 20, 30], ESC = "https://api.opendota.com/api/";
export const CAMPOS = ["hero_id", "gold_per_min", "last_hits", "hero_damage", "tower_damage", "hero_healing"];
// n: nivel (0 fácil, 1 media, 2 difícil). g: a qué rol le va mejor (c carry, s soporte, x cualquiera). q: lo que pide.
// En q: w ganar, k asesinatos, a asistencias, d muertes como máximo, r KDA, o oro por minuto, u últimos golpes, h daño a héroes, t daño a torres, s curación, v minutos como máximo, m hay que jugar ranked.
const C = {
  gana: {n: 0, g: "x", q: {w: 1}, t: ["Gana una partida", "Win a match"]},
  a15: {n: 0, g: "s", q: {a: 15}, t: ["Da 15 asistencias", "Get 15 assists"]},
  k8: {n: 0, g: "c", q: {k: 8}, t: ["Consigue 8 asesinatos", "Get 8 kills"]},
  d5: {n: 0, g: "x", q: {d: 5}, t: ["Muere 5 veces o menos", "Die 5 times or fewer"]},
  r3: {n: 0, g: "x", q: {r: 3}, t: ["Termina con KDA de 3 o mejor", "Finish with a KDA of 3 or better"]},
  t2: {n: 0, g: "c", q: {t: 2000}, t: ["Haz 2,000 de daño a torres", "Deal 2,000 tower damage"]},
  s2: {n: 0, g: "s", q: {s: 1500}, t: ["Cura 1,500 a tu equipo", "Heal your team for 1,500"]},
  wa18: {n: 1, g: "s", q: {w: 1, a: 18}, t: ["Gana con 18 asistencias", "Win with 18 assists"]},
  wk11: {n: 1, g: "c", q: {w: 1, k: 11}, t: ["Gana con 11 asesinatos", "Win with 11 kills"]},
  wd4: {n: 1, g: "x", q: {w: 1, d: 4}, t: ["Gana muriendo 4 veces o menos", "Win with 4 deaths or fewer"]},
  wr4: {n: 1, g: "x", q: {w: 1, r: 4}, t: ["Gana con KDA de 4 o mejor", "Win with a KDA of 4 or better"]},
  wo5: {n: 1, g: "c", q: {w: 1, o: 520}, t: ["Gana con 520 de oro por minuto", "Win with 520 gold per minute"]},
  wu2: {n: 1, g: "c", q: {w: 1, u: 200}, t: ["Gana con 200 últimos golpes", "Win with 200 last hits"]},
  wh2: {n: 1, g: "x", q: {w: 1, h: 22000}, t: ["Gana con 22,000 de daño a héroes", "Win with 22,000 hero damage"]},
  ws4: {n: 1, g: "s", q: {w: 1, s: 4000}, t: ["Gana curando 4,000 a tu equipo", "Win healing your team for 4,000"]},
  xd2: {n: 2, g: "x", q: {w: 1, d: 2}, t: ["Gana muriendo 2 veces o menos", "Win with 2 deaths or fewer"]},
  xa28: {n: 2, g: "s", q: {w: 1, a: 28}, t: ["Gana con 28 asistencias", "Win with 28 assists"]},
  xk17: {n: 2, g: "c", q: {w: 1, k: 17}, t: ["Gana con 17 asesinatos", "Win with 17 kills"]},
  xr8: {n: 2, g: "x", q: {w: 1, r: 8}, t: ["Gana con KDA de 8 o mejor", "Win with a KDA of 8 or better"]},
  xo6: {n: 2, g: "c", q: {w: 1, o: 650}, t: ["Gana con 650 de oro por minuto", "Win with 650 gold per minute"]},
  xh4: {n: 2, g: "x", q: {w: 1, h: 38000}, t: ["Gana con 38,000 de daño a héroes", "Win with 38,000 hero damage"]},
  xt9: {n: 2, g: "c", q: {w: 1, t: 9000}, t: ["Gana con 9,000 de daño a torres", "Win with 9,000 tower damage"]},
  xv28: {n: 2, g: "x", q: {w: 1, v: 28, m: 1}, t: ["Gana una ranked en menos de 28 minutos", "Win a ranked match in under 28 minutes"]},
  a13: {n: 0, g: "s", q: {a: 13}, t: ["Da 13 asistencias", "Get 13 assists"]},
  a17: {n: 0, g: "s", q: {a: 17}, t: ["Da 17 asistencias", "Get 17 assists"]},
  k7: {n: 0, g: "c", q: {k: 7}, t: ["Consigue 7 asesinatos", "Get 7 kills"]},
  k9: {n: 0, g: "c", q: {k: 9}, t: ["Consigue 9 asesinatos", "Get 9 kills"]},
  d4: {n: 0, g: "x", q: {d: 4}, t: ["Muere 4 veces o menos", "Die 4 times or fewer"]},
  d6: {n: 0, g: "s", q: {d: 6, a: 8}, t: ["Da 8 asistencias y muere 6 veces o menos", "Get 8 assists with 6 deaths or fewer"]},
  r35: {n: 0, g: "x", q: {r: 3.5}, t: ["Termina con KDA de 3.5 o mejor", "Finish with a KDA of 3.5 or better"]},
  t25: {n: 0, g: "c", q: {t: 2500}, t: ["Haz 2,500 de daño a torres", "Deal 2,500 tower damage"]},
  t3: {n: 0, g: "c", q: {t: 3000}, t: ["Haz 3,000 de daño a torres", "Deal 3,000 tower damage"]},
  s25: {n: 0, g: "s", q: {s: 2000}, t: ["Cura 2,000 a tu equipo", "Heal your team for 2,000"]},
  u15: {n: 0, g: "c", q: {u: 150}, t: ["Consigue 150 últimos golpes", "Get 150 last hits"]},
  u18: {n: 0, g: "c", q: {u: 180}, t: ["Consigue 180 últimos golpes", "Get 180 last hits"]},
  h15: {n: 0, g: "x", q: {h: 15000}, t: ["Haz 15,000 de daño a héroes", "Deal 15,000 hero damage"]},
  h18: {n: 0, g: "x", q: {h: 18000}, t: ["Haz 18,000 de daño a héroes", "Deal 18,000 hero damage"]},
  o45: {n: 0, g: "c", q: {o: 450}, t: ["Llega a 450 de oro por minuto", "Reach 450 gold per minute"]},
  ka: {n: 0, g: "x", q: {k: 5, a: 10}, t: ["Consigue 5 asesinatos y 10 asistencias", "Get 5 kills and 10 assists"]},
  wa16: {n: 1, g: "s", q: {w: 1, a: 16, d: 7}, t: ["Gana con 16 asistencias y 7 muertes o menos", "Win with 16 assists and 7 deaths or fewer"]},
  wa20: {n: 1, g: "s", q: {w: 1, a: 20}, t: ["Gana con 20 asistencias", "Win with 20 assists"]},
  wk10: {n: 1, g: "c", q: {w: 1, k: 10}, t: ["Gana con 10 asesinatos", "Win with 10 kills"]},
  wk12: {n: 1, g: "c", q: {w: 1, k: 12}, t: ["Gana con 12 asesinatos", "Win with 12 kills"]},
  wd3: {n: 1, g: "x", q: {w: 1, d: 3}, t: ["Gana muriendo 3 veces o menos", "Win with 3 deaths or fewer"]},
  wr5: {n: 1, g: "x", q: {w: 1, r: 5}, t: ["Gana con KDA de 5 o mejor", "Win with a KDA of 5 or better"]},
  wo55: {n: 1, g: "c", q: {w: 1, o: 550}, t: ["Gana con 550 de oro por minuto", "Win with 550 gold per minute"]},
  wu25: {n: 1, g: "c", q: {w: 1, u: 250}, t: ["Gana con 250 últimos golpes", "Win with 250 last hits"]},
  wh25: {n: 1, g: "x", q: {w: 1, h: 25000}, t: ["Gana con 25,000 de daño a héroes", "Win with 25,000 hero damage"]},
  ws5: {n: 1, g: "s", q: {w: 1, s: 5000}, t: ["Gana curando 5,000 a tu equipo", "Win healing your team for 5,000"]},
  wt4: {n: 1, g: "c", q: {w: 1, t: 4000}, t: ["Gana con 4,000 de daño a torres", "Win with 4,000 tower damage"]},
  wt6: {n: 1, g: "c", q: {w: 1, t: 6000}, t: ["Gana con 6,000 de daño a torres", "Win with 6,000 tower damage"]},
  wv35: {n: 1, g: "x", q: {w: 1, v: 35, m: 1}, t: ["Gana una ranked en menos de 35 minutos", "Win a ranked match in under 35 minutes"]},
  wka: {n: 1, g: "x", q: {w: 1, k: 8, a: 12}, t: ["Gana con 8 asesinatos y 12 asistencias", "Win with 8 kills and 12 assists"]},
  xd1: {n: 2, g: "x", q: {w: 1, d: 1}, t: ["Gana muriendo 1 vez o menos", "Win with 1 death or fewer"]},
  xa32: {n: 2, g: "s", q: {w: 1, a: 32}, t: ["Gana con 32 asistencias", "Win with 32 assists"]},
  xk20: {n: 2, g: "c", q: {w: 1, k: 20}, t: ["Gana con 20 asesinatos", "Win with 20 kills"]},
  xr10: {n: 2, g: "x", q: {w: 1, r: 10}, t: ["Gana con KDA de 10 o mejor", "Win with a KDA of 10 or better"]},
  xo7: {n: 2, g: "c", q: {w: 1, o: 700}, t: ["Gana con 700 de oro por minuto", "Win with 700 gold per minute"]},
  xh45: {n: 2, g: "x", q: {w: 1, h: 45000}, t: ["Gana con 45,000 de daño a héroes", "Win with 45,000 hero damage"]},
  xt11: {n: 2, g: "c", q: {w: 1, t: 11000}, t: ["Gana con 11,000 de daño a torres", "Win with 11,000 tower damage"]},
  xs8: {n: 2, g: "s", q: {w: 1, s: 8000}, t: ["Gana curando 8,000 a tu equipo", "Win healing your team for 8,000"]}
};
// Todos los contratos piden ganar la partida. Los que se eligieron antes del cambio se cumplen como decían entonces.
const CAMBIO = 1798486150, VIEJO = {}, baja = t => t[0].toLowerCase() + t.slice(1);
for (const [k, x] of Object.entries(C)) if (!x.q.w) { VIEJO[k] = {...x}; x.q = {w: 1, ...x.q}; x.t = ["Gana y " + baja(x.t[0]), "Win and " + baja(x.t[1])]; }
const como = (c, at) => at && at < CAMBIO && VIEJO[c] || C[c];
// Misiones de la semana: una de cada fila. f cuenta lo que llevas con las partidas de la semana.
export const gano = m => (m.player_slot < 128) === m.radiant_win;
const suma = k => l => l.reduce((a, m) => a + (m[k] || 0), 0);
const S = [
  [{c: "w7", n: 50, x: 7, t: ["Gana 7 partidas", "Win 7 matches"], f: l => l.filter(gano).length}, {c: "wr4", n: 50, x: 4, t: ["Gana 4 rankeds", "Win 4 ranked matches"], f: l => l.filter(m => m.lobby_type === 7 && gano(m)).length}],
  [{c: "a120", n: 40, x: 120, t: ["Suma 120 asistencias", "Get 120 assists in total"], f: suma("assists")}, {c: "k70", n: 40, x: 70, t: ["Suma 70 asesinatos", "Get 70 kills in total"], f: suma("kills")}, {c: "h5", n: 40, x: 5, t: ["Juega con 5 héroes distintos", "Play 5 different heroes"], f: l => new Set(l.map(m => m.hero_id).filter(Boolean)).size}],
  [{c: "c5", n: 60, x: 5, cof: 1, t: ["Cumple 5 contratos", "Complete 5 contracts"], f: null}]
];
export const mezcla = s => { let a = 2166136261; for (const c of s) a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0; a ^= a >>> 13; a = Math.imul(a, 0x5bd1e995) >>> 0; return (a ^ a >>> 15) >>> 0; };
const seg = () => Math.floor(Date.now() / 1000);
// El día cambia a las 5:00 UTC, medianoche en Nueva York en invierno, igual que la liga.
export const diaDe = t => Math.floor((t - 18000) / DIA);
export function oferta(id, dia) {
  return [0, 1, 2].flatMap(n => { const l = Object.keys(C).filter(k => C[k].n === n).sort((a, b) => mezcla(`${id}.${dia}.${a}`) - mezcla(`${id}.${dia}.${b}`)), a = l[0]; return [a, l.find(k => k !== a && C[k].g !== C[a].g) || l[1]]; });
}
// El tablero de un clan: el mismo para todos sus miembros. Los tomados se quedan, y se van sumando otros para que siempre haya libres de cada nivel.
const LIBRES = [3, 3, 2];
export function tablero(clan, dia, tomados) {
  return LIBRES.flatMap((q, n) => { const o = []; let l = 0; for (const c of Object.keys(C).filter(k => C[k].n === n).sort((a, b) => mezcla(`${clan}.${dia}.${a}`) - mezcla(`${clan}.${dia}.${b}`))) { o.push(c); if (!tomados.has(c) && ++l >= q) break; } return o; });
}
export const nivelDe = c => C[c] ? C[c].n : 0;
export const semanales = s => S.map((l, i) => l[(s + i) % l.length]);
// Partidas que cuentan: ranked o normales, de 15 minutos o más, sin Turbo, bots ni eventos.
export const sirve = m => typeof m.radiant_win === "boolean" && m.duration >= 900 && [0, 7].includes(m.lobby_type) && ![19, 23].includes(m.game_mode);
export function pasa(q, m) {
  const mas = (k, v) => q[k] === undefined || Number.isFinite(v) && v >= q[k];
  return (!q.w || gano(m)) && (!q.m || m.lobby_type === 7) && mas("k", m.kills) && mas("a", m.assists) && mas("o", m.gold_per_min) && mas("u", m.last_hits) && mas("h", m.hero_damage) && mas("t", m.tower_damage) && mas("s", m.hero_healing) &&
    (q.d === undefined || Number.isFinite(m.deaths) && m.deaths <= q.d) && (q.v === undefined || m.duration <= q.v * 60) && mas("r", ((m.kills || 0) + (m.assists || 0)) / Math.max(1, m.deaths || 0));
}

export class Misiones extends Canje {
  constructor(ctx, env) {
    super(ctx, env); const q = ctx.storage.sql;
    q.exec("CREATE TABLE IF NOT EXISTS contratos (quien INTEGER NOT NULL, dia INTEGER NOT NULL, c TEXT NOT NULL, at INTEGER NOT NULL, est TEXT NOT NULL, m INTEGER NOT NULL DEFAULT 0, fin INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (quien, dia, c))");
    q.exec("CREATE TABLE IF NOT EXISTS semana (quien INTEGER NOT NULL, s INTEGER NOT NULL, c TEXT NOT NULL, va INTEGER NOT NULL, PRIMARY KEY (quien, s, c))");
    q.exec("CREATE TABLE IF NOT EXISTS pagosm (k TEXT PRIMARY KEY, quien INTEGER NOT NULL, n INTEGER NOT NULL, at INTEGER NOT NULL)"); q.exec("CREATE INDEX IF NOT EXISTS pagosm_at ON pagosm (at)"); try { q.exec("ALTER TABLE pagosm ADD COLUMN s INTEGER NOT NULL DEFAULT 0"); } catch (e) {}   // s: 1 si tenía la suscripción
    if (!this.lee("mis-desde", 0)) this.pone("mis-desde", seg());
    this.prisa = new Map();
  }
  paga(k, id, n, es, en) {
    if (this.q("SELECT 1 FROM pagosm WHERE k = ?", k).length) return;
    this.q("INSERT INTO pagosm (k, quien, n, at, s) VALUES (?, ?, ?, ?, ?)", k, id, n, seg(), this.susc(id) ? 1 : 0);
    this.manda([id], [es[0], `${es[1]}. Ganaste ${n} ESCUDO.`], [en[0], `${en[1]}. You earned ${n} ESCUDO.`], "retos");
    for (const w of this.ctx.getWebSockets(String(id))) this.da(w, {k: "misok", t: [es[1], en[1]], n, s: k[0] === "s" ? 1 : 0});
  }
  // l: las partidas de OpenDota de ese jugador. Se puede llamar muchas veces con lo mismo.
  evalua(id, l) {
    const a = seg(), v = l.filter(sirve).sort((x, y) => x.start_time - y.start_time);
    for (const x of this.q("SELECT dia, c, at FROM contratos WHERE quien = ? AND est = 'activo'", id)) {
      const c = como(x.c, x.at), m = c && v.find(y => y.start_time >= x.at && y.start_time <= x.at + DURA && pasa(c.q, y));
      if (m) { this.q("UPDATE contratos SET est = 'cumplido', m = ?, fin = ? WHERE quien = ? AND dia = ? AND c = ?", m.match_id, a, id, x.dia, x.c); this.paga(`c-${x.dia}-${id}-${x.c}`, id, PAGO[c.n], ["Contrato cumplido", c.t[0]], ["Contract completed", c.t[1]]); }
      else if (!c || a > x.at + DURA + ESPERA) this.q("UPDATE contratos SET est = 'vencido', fin = ? WHERE quien = ? AND dia = ? AND c = ?", a, id, x.dia, x.c);
    }
    const s = semanaDe(a), d = Math.max(empieza(s), this.lee("mis-desde", 0)), w = v.filter(y => y.start_time >= d);
    for (const x of semanales(s)) {
      const n = x.f ? x.f(w) : this.q("SELECT COUNT(*) AS n FROM contratos WHERE quien = ? AND est = 'cumplido' AND at >= ?", id, d)[0].n; if (!n) continue;
      this.q("INSERT INTO semana VALUES (?, ?, ?, ?) ON CONFLICT(quien, s, c) DO UPDATE SET va = MAX(va, excluded.va)", id, s, x.c, Math.min(n, x.x));
      if (n >= x.x) this.paga(`s-${s}-${id}-${x.c}`, id, x.n, ["Misión de la semana cumplida", x.t[0] + (x.cof ? ". También te toca un cofre" : "")], ["Weekly mission completed", x.t[1] + (x.cof ? ". You also get a chest" : "")]);
    }
  }
  async termino(id, l) { try { this.evalua(id, l); } catch (e) { console.error(e); } await super.termino(id, l); }
  // Lo que eligieron hoy los demás de su clan. Un contrato es de uno solo dentro del clan, como en los gremios de Dota.
  delClan(id, dia) { const c = this.clanDe?.(id); return c ? this.q("SELECT t.quien, t.c, t.est FROM contratos t JOIN clanm m ON m.id = t.quien WHERE m.clan = ? AND t.dia = ? AND t.quien <> ? ORDER BY t.at", c, dia, id).filter(x => C[x.c]) : []; }
  ofertaDe(id, dia) {
    const m = this.q("SELECT c FROM contratos WHERE quien = ? AND dia = ?", id, dia).map(x => x.c).filter(c => C[c]), cl = this.clanDe?.(id), o = cl ? tablero(cl, dia, new Set([...m, ...this.delClan(id, dia).map(x => x.c)])) : oferta(id, dia);
    for (const c of m) if (!o.includes(c)) { const i = cl ? -1 : o.findIndex(k => C[k].n === C[c].n && !m.includes(k)); if (i < 0) o.unshift(c); else o[i] = c; }   // los que ya elegiste siempre se ven
    return o;
  }
  mision(id) {
    const sus = this.susc(id);
    const a = seg(), d = diaDe(a), s = semanaDe(a), va = new Map(this.q("SELECT c, va FROM semana WHERE quien = ? AND s = ?", id, s).map(x => [x.c, x.va]));
    this.q("UPDATE contratos SET est = 'vencido', fin = ? WHERE quien = ? AND est = 'activo' AND at < ?", a, id, a - DURA - ESPERA);
    const f = (c, at) => { const x = como(c, at); return {c, n: PAGO[x.n], v: x.n, g: x.g, q: x.q, t: x.t}; }, hoy = new Map(this.q("SELECT c, at FROM contratos WHERE quien = ? AND dia = ?", id, d).map(x => [x.c, x.at]));
    return {k: "mis", max: sus ? TOMA : GRATIS, sus: sus ? 1 : 0, sin: TOMA, dia: d, cierra: (d + 1) * DIA + 18000, of: this.ofertaDe(id, d).map(c => f(c, hoy.get(c))), clan: this.clanDe?.(id) ? this.delClan(id, d).map(x => [x.c, this.apodo(x.quien), x.est]) : 0, mios: this.q("SELECT dia, c, at, est, fin FROM contratos WHERE quien = ? AND (est = 'activo' OR dia >= ?) ORDER BY at", id, d - 2).filter(x => C[x.c]).map(x => ({...f(x.c, x.at), dia: x.dia, at: x.at, vence: x.at + DURA, est: x.est})),
      sem: semanales(s).map(x => ({c: x.c, n: x.n, x: x.x, t: x.t, cof: x.cof || 0, va: va.get(x.c) || 0})), semfin: empieza(s + 1), tot: this.q("SELECT COALESCE(SUM(n), 0) AS n FROM pagosm WHERE quien = ?", id)[0].n};
  }
  monedero() { return {...super.monedero(), misiones: this.q("SELECT k, quien, n FROM pagosm WHERE at > ? ORDER BY at LIMIT 5000", seg() - 45 * DIA).map(x => [x.k, x.quien, x.n]), suscriptores: this.q("SELECT id, hasta FROM suscr WHERE hasta > ?", Date.now()).map(x => [x.id, Math.floor(x.hasta / 1000)])}; }
  // Quien acaba de jugar va primero en la próxima vuelta, y se intenta preguntar ya mismo.
  async apura(id) {
    const a = Date.now(), x = this.prisa.get(id); if (x && a - x.at < 12e4) return; if (this.prisa.size > 5000) this.prisa.clear(); this.prisa.set(id, {at: a, pide: 0});
    if (!this.carga().has(id) || this.gastado() >= this.cupo()) return; this.gastado(1);
    const r = await fetch((this.env.OPENDOTA || ESC) + `players/${id}/matches?date=9&significant=0` + ["start_time", "duration", "kills", "deaths", "assists", "lobby_type", "game_mode", ...CAMPOS].map(y => "&project=" + y).join("") + (this.env.OPENDOTA_KEY ? "&api_key=" + this.env.OPENDOTA_KEY : ""), {signal: AbortSignal.timeout(12000)}).catch(() => null);
    const l = r?.ok && await r.json().catch(() => null); if (Array.isArray(l)) await this.termino(id, l);
  }
  pendientes(fuera, fijos) {
    const o = super.pendientes(fuera, fijos), a = Date.now(), p = [...this.prisa].filter(([id, x]) => a - x.at < 45 * 6e4 && a - x.pide > 6 * 6e4 && !o.ids.includes(id) && !fuera.includes(id)).slice(0, 10).map(x => x[0]);
    for (const id of p) this.prisa.get(id).pide = a; if (p.length) this.gastoRecoge(p.length); return {...o, ids: [...p, ...o.ids]};
  }
  // Dota avisa que la partida terminó (ver juego.js).
  juega(id, t, d) { const r = super.juega(id, t, d); if (r && d.s === 3 && !(Date.now() - this.prisa.get(id)?.at < 6e5)) this.ctx.waitUntil(this.apura(id)); return r; }
}

Object.assign(ACCIONES, {
  async mis(w, s) { await this.moneda(); this.da(w, this.mision(s.id)); },
  async mist(w, s, d) {
    await this.moneda(); const sus = this.susc(s.id), a = seg(), dia = diaDe(a), c = String(d.c); if (this.callado(s.id)) return this.da(w, {k: "err", t: "callado"});
    if (this.delClan(s.id, dia).some(x => x.c === c)) { this.da(w, {k: "err", t: "mis-clan"}); return this.da(w, this.mision(s.id)); }
    if (!this.ofertaDe(s.id, dia).includes(c)) return this.da(w, {k: "err", t: "mis-otro"});
    if (!sus && C[c].n === 2) return this.da(w, {k: "err", t: "mis-sus"});
    if (this.q("SELECT COUNT(*) AS n FROM contratos WHERE quien = ? AND dia = ?", s.id, dia)[0].n >= (sus ? TOMA : GRATIS)) return this.da(w, {k: "err", t: "mis-tope"});
    this.q("INSERT INTO contratos (quien, dia, c, at, est) VALUES (?, ?, ?, ?, 'activo') ON CONFLICT DO NOTHING", s.id, dia, c, a); this.da(w, this.mision(s.id));
    const cl = this.clanDe?.(s.id); if (cl) { const g = new Set(this.genteDe(cl).map(x => x.id)); g.delete(s.id); for (const x of this.todas()) if (g.has(x.s.id)) this.da(x.w, this.mision(x.s.id)); }   // a los demás del clan les cambia al momento
  },
  async misr(w, s) { await this.apura(s.id); this.da(w, this.mision(s.id)); }
});
