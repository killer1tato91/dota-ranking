// Juego limpio, copia propia de las partidas y retos entre amigos.
// 1. Antes de contar una partida para contratos, misiones, eventos o clanes se revisa: las que no se jugaron de verdad no cuentan.
//    Lo raro que se repite queda en una lista que solo ve el equipo; el dueño decide si se perdona o si esa cuenta deja de ganar.
// 2. Se guarda lo último que contestó OpenDota de cada jugador, para que la página siga mostrando datos si OpenDota falla. GET /api/partidas?id=
// 3. Quien entra por el enlace de reto de un amigo lo sigue y los dos reciben 7 días de análisis completos.
import {Buscar} from "./buscar.js";
import {ACCIONES} from "./sala.js";

const DIA = 86400, seg = () => Math.floor(Date.now() / 1000), CAM = ["match_id", "player_slot", "radiant_win", "hero_id", "start_time", "duration", "kills", "deaths", "assists", "gold_per_min", "hero_damage", "tower_damage", "lobby_type", "game_mode"], PASE = 7 * DIA, idBien = n => Number.isInteger(n) && n > 0 && n <= 4294967295;
export const MOTIVO = {parado: ["Partidas sin jugar", "Matches not played"], trato: ["Se turna las victorias con otra cuenta", "Trades wins with another account"], raro: ["Números muy fuera de lo normal", "Numbers far out of the ordinary"], mucho: ["Demasiadas partidas en un día", "Too many matches in a day"], junta: ["ESCUDO que le mandó a una sola cuenta, casi todo lo que ganó", "ESCUDO sent to a single account, nearly all it earned"], recibe: ["ESCUDO que recibió de cuentas que le mandan casi todo", "ESCUDO received from accounts that send nearly all of it"]};
// Se quedó parado: 15 minutos o más con oro casi solo del reloj, sin daño y sin participar.
export const parado = m => m.duration >= 900 && Number.isFinite(m.gold_per_min) && m.gold_per_min < 170 && Number.isFinite(m.hero_damage) && m.hero_damage < 1500 && (m.kills || 0) + (m.assists || 0) <= 2;

export class Limpio extends Buscar {
  constructor(ctx, env) {
    super(ctx, env); const q = ctx.storage.sql;
    q.exec("CREATE TABLE IF NOT EXISTS copia (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, v TEXT NOT NULL)");
    q.exec("CREATE TABLE IF NOT EXISTS jugo (m INTEGER NOT NULL, quien INTEGER NOT NULL, lado INTEGER NOT NULL, g INTEGER NOT NULL, tipo INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (m, quien))"); q.exec("CREATE INDEX IF NOT EXISTS jugo_quien ON jugo (quien, at)");
    q.exec("CREATE TABLE IF NOT EXISTS sosp (id INTEGER NOT NULL, mot TEXT NOT NULL, n INTEGER NOT NULL, at INTEGER NOT NULL, est TEXT NOT NULL DEFAULT 'nuevo', PRIMARY KEY (id, mot))");
    q.exec("CREATE TABLE IF NOT EXISTS retos (nuevo INTEGER PRIMARY KEY, de INTEGER NOT NULL, at INTEGER NOT NULL, ok INTEGER NOT NULL DEFAULT 0)");
  }
  // ---------- juego limpio ----------
  malo(id) { return this.q("SELECT 1 FROM sosp WHERE id = ? AND est = 'malo'", id).length > 0; }
  apunta(id, mot, n) { this.q("INSERT INTO sosp (id, mot, n, at) VALUES (?, ?, ?, ?) ON CONFLICT(id, mot) DO UPDATE SET at = excluded.at, est = CASE WHEN est = 'ok' AND excluded.n > n + 3 THEN 'nuevo' ELSE est END, n = excluded.n", id, mot, n, seg()); }
  limpias(id, l) {
    if (this.malo(id)) return []; const a = seg(), de = a - 14 * DIA, r = [], no = new Set(); let fin = 0;
    // Nadie juega dos a la vez: si una empieza antes de que acabe la anterior, la anterior la abandonó y no cuenta.
    for (const m of [...l].sort((x, y) => x.start_time - y.start_time)) { if (m.start_time < de) { r.push(m); continue; } if (parado(m)) { no.add(m.match_id); continue; } if (m.start_time < fin - 60 && r.length) no.add(r[r.length - 1].match_id); fin = m.start_time + (m.duration || 0); r.push(m); }
    const nue = r.filter(m => m.start_time >= de && typeof m.radiant_win === "boolean" && m.duration >= 600 && [0, 7].includes(m.lobby_type)); if (a - (this.podo || 0) > 3600) { this.podo = a; this.q("DELETE FROM jugo WHERE at < ?", de); }
    for (const m of nue) this.q("INSERT INTO jugo VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING", m.match_id, id, m.player_slot < 128 ? 1 : 0, (m.player_slot < 128) === m.radiant_win ? 1 : 0, m.lobby_type, m.start_time);
    const par = l.filter(m => m.start_time > a - 7 * DIA && parado(m)).length; if (par >= 3) this.apunta(id, "parado", par);
    const dia = nue.filter(m => m.start_time > a - DIA).length; if (dia > 18) this.apunta(id, "mucho", dia);
    const raro = nue.filter(m => m.start_time > a - 7 * DIA && m.lobby_type === 0 && m.kills >= 35 && m.deaths <= 2).length; if (raro >= 3) this.apunta(id, "raro", raro);
    // Dos cuentas de aquí que se enfrentan muchas veces en normales y casi siempre gana la misma.
    for (const x of this.q("SELECT o.quien AS con, COUNT(*) AS n, SUM(y.g) AS g FROM jugo y JOIN jugo o ON o.m = y.m AND o.lado <> y.lado WHERE y.quien = ? AND y.tipo = 0 AND y.at > ? GROUP BY o.quien HAVING n >= 4", id, a - 7 * DIA)) if (x.g / x.n >= .75 || x.g / x.n <= .25) { this.apunta(id, "trato", x.n); this.apunta(x.con, "trato", x.n); for (const y of this.q("SELECT y.m FROM jugo y JOIN jugo o ON o.m = y.m AND o.lado <> y.lado WHERE y.quien = ? AND o.quien = ? AND y.tipo = 0", id, x.con)) no.add(y.m); }
    return r.filter(m => !no.has(m.match_id));
  }
  async termino(id, l) { let v = l; try { v = this.limpias(id, l); this.cumpleReto(id); } catch (e) { console.error(e); } await super.termino(id, v); }
  sospechas() { return this.q("SELECT id, mot, n, at, est FROM sosp WHERE est <> 'ok' ORDER BY est = 'malo', at DESC LIMIT 100").map(x => [x.id, this.apodo(x.id), x.mot, x.n, x.at, x.est]); }
  // ---------- copia ----------
  anotaFicha(id, l) {
    super.anotaFicha(id, l);
    try { const de = seg() - 90 * DIA, v = l.filter(m => m.start_time > de).sort((a, b) => b.start_time - a.start_time).slice(0, 600).map(m => CAM.map(k => m[k] === true ? 1 : m[k] === false ? 0 : m[k] ?? null)); this.q("INSERT INTO copia VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET at = excluded.at, v = excluded.v", id, Date.now(), JSON.stringify(v)); } catch (e) { console.error(e); }
    try { this.cumpleReto(id); } catch (e) { console.error(e); }
  }
  partidas(id) { const x = this.q("SELECT at, v FROM copia WHERE id = ?", id)[0]; return x ? {id, nombre: this.apodo(id), tier: this.q("SELECT tier FROM liga WHERE id = ?", id)[0]?.tier || 0, at: x.at, c: CAM, l: JSON.parse(x.v)} : null; }
  // ---------- retos ----------
  hastaAna(id) { return this.lee("ana-" + id, 0); }
  regalaAna(id) { const h = Math.min(Math.max(this.hastaAna(id), seg()) + PASE, seg() + 60 * DIA); this.pone("ana-" + id, h); this.aUno(id, {k: "ana", h, nuevo: 1}); }
  // El que invitó recibe lo suyo cuando su amigo jugó 5 partidas de verdad en 3 días distintos después de entrar: así no sirve crear cuentas vacías ni traer una vieja.
  jugoReto(id, de) { const x = this.q("SELECT COUNT(*) AS n, COUNT(DISTINCT (at - 18000) / 86400) AS d FROM jugo WHERE quien = ? AND at >= ?", id, de)[0]; return x.n >= 5 && x.d >= 3; }
  cumpleReto(id) {
    const x = this.q("SELECT de, at FROM retos WHERE nuevo = ? AND ok = 0", id)[0]; if (!x || this.malo(id) || this.malo(x.de) || !this.jugoReto(id, x.at)) return; this.q("UPDATE retos SET ok = 1 WHERE nuevo = ?", id); this.regalaAna(id); this.regalaAna(x.de);
    this.manda([x.de], [`${this.apodo(id)} aceptó tu reto`, "Los dos tienen 7 días de análisis completos."], [`${this.apodo(id)} took your challenge`, "You both get 7 days of full analysis."], "rank");
  }
}

Object.assign(ACCIONES, {
  ana(w, s) { this.da(w, {k: "ana", h: this.hastaAna(s.id), n: this.q("SELECT COUNT(*) AS n FROM retos WHERE de = ?", s.id)[0].n}); },
  // Solo cuenta quien es nuevo en la página: entró por primera vez hace menos de un día.
  reto(w, s, d) {
    const de = Math.floor(+d.de), p = this.persona(s.id); if (!idBien(de) || de === s.id || !this.persona(de) || Date.now() - (p?.entrada?.at || 0) > 864e5 || this.q("SELECT 1 FROM retos WHERE nuevo = ?", s.id).length || this.q("SELECT COUNT(*) AS n FROM retos WHERE de = ? AND at > ?", de, seg() - DIA)[0].n >= 20) return;
    this.q("INSERT INTO retos (nuevo, de, at) VALUES (?, ?, ?)", s.id, de, seg()); for (const [a, b] of [[s.id, de], [de, s.id]]) if (!this.bloqueo(a, b)) this.q("INSERT INTO sigue VALUES (?, ?) ON CONFLICT DO NOTHING", a, b);
    ACCIONES.sgs.call(this, w, s); this.aUno(de, {k: "retado", id: s.id, n: s.n}); this.manda([de], [`${s.n} entró por tu reto`, "Mira quién va ganando."], [`${s.n} joined from your challenge`, "See who is ahead."], "rank"); this.cumpleReto(s.id); this.da(w, {k: "retook", id: de, n: this.apodo(de)});
  },
  sos(w, s) { if (this.nivel(s.id) < 2) return this.da(w, {k: "err", t: "permiso"}); this.da(w, {k: "sos", l: this.sospechas(), t: MOTIVO, jefe: this.nivel(s.id) >= 3 ? 1 : 0}); },
  sosd(w, s, d) { if (this.nivel(s.id) < 3) return this.da(w, {k: "err", t: "permiso"}); if (["ok", "malo"].includes(d.e)) this.q("UPDATE sosp SET est = ? WHERE id = ?", d.e, Math.floor(+d.id) || 0); ACCIONES.sos.call(this, w, s); }
});
