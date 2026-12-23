// Ranking de todos, calculado en el servidor. Aguanta decenas de miles de jugadores.
// Cada minuto actualiza a unos pocos, del más atrasado al más reciente, sin pasar el cupo diario de OpenDota.
// Con OPENDOTA_KEY (secreto del Worker) y OPENDOTA_DIARIO (consultas por día) va más rápido.
import {Personas} from "./personas.js";

const DIA = 864e5, HORA = 36e5, MIN = {7: 5, 30: 10, 90: 20}, PAGINA = 50;
const VALE = {7: 3, 30: 14, 90: 21};   // días que sirve un dato: uno viejo contaría mal, así que mejor no sale
const hoy = () => Math.floor(Date.now() / DIA);
// Puntos: victorias entre partidas, sumando 20 partidas neutras. Así un 10 de 10 no le gana a quien lleva 200 partidas ganando.
export const puntos = (w, n) => Math.round(10000 * (w + 10) / (n + 20)) / 10;

export class Ranking extends Personas {
  constructor(ctx, env) {
    super(ctx, env);
    const q = ctx.storage.sql;
    q.exec("CREATE TABLE IF NOT EXISTS jugadores (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, cuando INTEGER NOT NULL)");
    q.exec("CREATE TABLE IF NOT EXISTS marcas (id INTEGER PRIMARY KEY, toca INTEGER NOT NULL, hecho INTEGER NOT NULL, visto INTEGER NOT NULL, datos TEXT NOT NULL)");
    q.exec("CREATE INDEX IF NOT EXISTS marcas_toca ON marcas (toca)");
    this.gente = null; this.listas = {}; this.espera = 0;
  }
  // Todo vive en memoria mientras el objeto está despierto; se lee del disco una sola vez.
  carga() {
    if (this.gente) return this.gente;
    const q = this.ctx.storage.sql;
    this.gente = new Map(q.exec("SELECT j.id, j.nombre, m.toca, m.hecho, m.visto, m.datos FROM jugadores j LEFT JOIN marcas m ON m.id = j.id").toArray()
      .map(x => [x.id, {n: x.nombre, toca: x.toca, hecho: x.hecho ?? 0, visto: x.visto ?? 0, d: x.datos ? JSON.parse(x.datos) : null}]));
    for (const [id, p] of this.gente) if (p.toca === null) { q.exec("INSERT INTO marcas VALUES (?, 0, 0, 0, 'null') ON CONFLICT(id) DO NOTHING", id); p.toca = 0; }
    return this.gente;
  }
  mete(id, nombre, manda) {
    const g = this.carga(), p = g.get(id), q = this.ctx.storage.sql;
    if (p && (!manda || p.n === nombre)) return p.n;
    q.exec("INSERT INTO jugadores VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET nombre = excluded.nombre", id, nombre, Date.now());
    if (p) p.n = nombre;
    else { q.exec("INSERT INTO marcas VALUES (?, 0, 0, 0, 'null') ON CONFLICT(id) DO NOTHING", id); g.set(id, {n: nombre, toca: 0, hecho: 0, visto: 0, d: null}); this.despierta(Date.now() + 1000); }
    this.listas = {};
    return nombre;
  }
  async registra(id, nombre) {
    const p = await super.registra(id, nombre);
    if (p) this.mete(id, p.nombre, true);
    return p;
  }
  // Los fijos de jugadores.txt también cuentan.
  siembra(fijos) { for (const [id, n] of fijos) this.mete(id, n, true); }
  // Quien abre la página se actualiza antes que quien no la usa.
  vio(id) {
    const p = this.carga().get(id), a = Date.now();
    if (!p || a - p.visto < 6 * HORA) return;
    p.visto = a; if (a - p.hecho > 2 * HORA) p.toca = 0;
    this.ctx.storage.sql.exec("UPDATE marcas SET visto = ?, toca = ? WHERE id = ?", p.visto, p.toca, id);
    if (!p.toca) this.despierta(a + 1000);
  }
  async despierta(t) {
    const x = await this.ctx.storage.getAlarm();
    t = Math.max(t, this.espera);
    if (x === null || x > t) await this.ctx.storage.setAlarm(t);
  }
  cupo() { return Math.max(1, +this.env.OPENDOTA_DIARIO || (this.env.OPENDOTA_KEY ? 20000 : 1700)); }
  gastado(n = 0) {
    const q = this.ctx.storage.sql, x = q.exec("SELECT v FROM cosas WHERE k = 'gasto'").toArray()[0]?.v.split(":") || [0, 0];
    const g = (+x[0] === hoy() ? +x[1] : 0) + n;
    if (n) q.exec("INSERT INTO cosas VALUES ('gasto', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", hoy() + ":" + g);
    return g;
  }
  // Cada cuánto se repite a alguien, según cuántos son. El 60% del cupo es para quien entró en los últimos 3 días.
  cada(p) {
    const a = Date.now(), act = x => a - x.visto < 3 * DIA;
    let n = 0; for (const x of this.carga().values()) if (act(x)) n++;
    const c = this.cupo();
    return Math.max(HORA, DIA * (act(p) ? n / (c * .6) : (this.gente.size - n) / (c * .4)));
  }
  async alarm() {
    const q = this.ctx.storage.sql, g = this.carga(), c = this.cupo();
    const lote = Math.min(this.env.OPENDOTA_KEY ? 40 : 8, c - this.gastado());
    if (lote <= 0) return this.ctx.storage.setAlarm((hoy() + 1) * DIA + 5000);
    const l = q.exec("SELECT id FROM marcas WHERE toca <= ? ORDER BY toca, id LIMIT ?", Date.now(), lote).toArray();
    for (const {id} of l) {
      const p = g.get(id); if (!p) { q.exec("DELETE FROM marcas WHERE id = ?", id); continue; }
      this.gastado(1);
      let r = null;
      try { r = await fetch((this.env.OPENDOTA || "https://api.opendota.com/api/") + `players/${id}/matches?date=90&significant=0` + ["start_time", "kills", "deaths", "assists", "lobby_type", "game_mode"].map(x => "&project=" + x).join("") + (this.env.OPENDOTA_KEY ? "&api_key=" + this.env.OPENDOTA_KEY : ""), {signal: AbortSignal.timeout(15000)}); } catch (e) {}
      let d = null;
      if (r?.ok) try { d = cuenta(await r.json()); } catch (e) {}
      if (!d && (!r || r.status === 429 || r.status >= 500)) {
        // OpenDota pide calma: se espera cada vez más, hasta una hora. Nadie pierde lo que ya tenía.
        this.fallos = Math.min((this.fallos || 0) + 1, 6); this.espera = Date.now() + 2 ** this.fallos * 6e4;
        console.log("OpenDota contestó", r?.status || "nada");
        return this.ctx.storage.setAlarm(this.espera);
      }
      this.fallos = 0; this.espera = 0;
      if (d) { p.d = d; p.hecho = Date.now(); }
      p.toca = Math.round(Date.now() + (d ? this.cada(p) : 7 * DIA));
      q.exec("UPDATE marcas SET toca = ?, hecho = ?, datos = ? WHERE id = ?", p.toca, p.hecho, JSON.stringify(p.d), id);
      this.listas = {};
    }
    const s = q.exec("SELECT MIN(toca) AS t FROM marcas").one().t;
    if (s !== null) await this.ctx.storage.setAlarm(Math.max(Date.now() + 6e4, s));
  }
  tabla(dias, fuera) {
    const k = dias + ":" + fuera.join();
    if (this.listas[k]) return this.listas[k];
    const no = new Set(fuera), l = [];
    for (const [id, p] of this.carga()) {
      const d = p.d?.[dias]; if (!d || d[0] < MIN[dias] || no.has(id) || Date.now() - p.hecho > VALE[dias] * DIA) continue;
      l.push([id, p.n, puntos(d[1], d[0]), d[0], d[1], d[2], p.hecho]);
    }
    l.sort((a, b) => b[2] - a[2] || b[3] - a[3] || b[5] - a[5] || a[0] - b[0]);
    const pos = new Map(l.map((x, i) => [x[0], i + 1]));
    if (Object.keys(this.listas).length > 12) this.listas = {};
    return this.listas[k] = {l, pos, total: [...this.gente.keys()].filter(i => !no.has(i)).length};
  }
  ranking(dias, desde, yo, fuera, fijos) {
    this.siembra(fijos); this.despierta(Date.now() + 1000 + (this.pendiente() ? 0 : HORA));
    const t = this.tabla(dias, fuera), p = this.gente.get(yo), i = t.pos.get(yo) || 0;
    return {dias, minimo: MIN[dias], total: t.total, conPuesto: t.l.length, desde, filas: t.l.slice(desde, desde + PAGINA),
      yo: p ? {puesto: i, fila: i ? t.l[i - 1] : null, partidas: p.d?.[dias]?.[0] ?? null, hecho: p.hecho} : null, sinRevisar: [...this.gente.values()].filter(x => !x.hecho).length};
  }
  pendiente() { return (this.ctx.storage.sql.exec("SELECT MIN(toca) AS t FROM marcas").one().t ?? Infinity) <= Date.now(); }
}

// Las mismas partidas que cuenta la página en las cartas.
export function cuenta(l) {
  if (!Array.isArray(l)) throw Error("forma");
  const a = Date.now() / 1000, o = {};
  for (const dias of [7, 30, 90]) {
    let n = 0, w = 0, k = 0, m = 0;
    for (const x of l) {
      if (typeof x.radiant_win !== "boolean" || x.game_mode === 19 || x.lobby_type === 4 || x.lobby_type === 12 || !(x.start_time > a - dias * 86400)) continue;
      n++; if ((x.player_slot < 128) === x.radiant_win) w++; k += (x.kills || 0) + (x.assists || 0); m += x.deaths || 0;
    }
    o[dias] = [n, w, Math.round(100 * k / Math.max(1, m)) / 100];
  }
  return o;
}
