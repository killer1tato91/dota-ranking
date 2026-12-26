// Las notas de cada partida y lo normal en cada medalla.
// 1. De cada partida de alguien de la página se guarda su nota y sus números para siempre, para que vea si mejora. WS prog.
// 2. Cada hora se miran unas pocas partidas clasificatorias públicas de todas las medallas y solo se suman a un reparto: no se guarda quién las jugó.
//    GET /api/medallas → {c: [números], n: {"4s": cuántas}, q: {"4s": [[20 casillas]…]}}. La clave es medalla + s (support) o c (core).
// Sin OPENDOTA_KEY, OpenDota le contesta 429 a Cloudflare. Entonces las trae el recolector (recolector.mjs, en GitHub y en el servidor), sin que nadie tenga nada abierto.
// La página abierta de cada quien solo lo adelanta: trae sus propias partidas y, si es del equipo, algunas de la muestra.
// La fórmula de la nota es la misma de analisis.js. Se comprobó el 25 de diciembre de 2026 con 745 partidas de profesionales.
import {Limpio} from "./limpio.js";
import {ACCIONES} from "./sala.js";

const DIA = 86400, seg = () => Math.floor(Date.now() / 1000), hoy = () => Math.floor(Date.now() / 864e5), CAS = 20, TOPE = 4000, AL_DIA = 500, LEER = 40, tope = (x, a, b) => Math.min(b, Math.max(a, x));
export const MET = ["gold_per_min", "xp_per_min", "last_hits_per_min", "kills_per_min", "hero_damage_per_min", "tower_damage", "hero_healing_per_min"], CAM = [...MET, "part", "muertes", "nota"];
export function nota(p, m) {
  const r = p.player_slot < 128, eq = m.players.filter(x => (x.player_slot < 128) === r), kt = Math.max(1, eq.reduce((a, x) => a + (x.kills || 0), 0)), sup = [...eq].sort((a, b) => (a.last_hits || 0) - (b.last_hits || 0)).slice(0, 2).includes(p), b = k => p.benchmarks?.[k]?.pct, par = tope(((p.kills || 0) + (p.assists || 0)) / kt, 0, 1), mu = tope(1 - (p.deaths || 0) / (m.duration / 60) / .32, 0, 1);
  const w = sup ? [["xp_per_min", .2], ["hero_damage_per_min", .16], ["hero_healing_per_min", .1], ["gold_per_min", .14]] : [["gold_per_min", .2], ["xp_per_min", .13], ["last_hits_per_min", .08], ["hero_damage_per_min", .17], ["tower_damage", .16]]; let s = par * (sup ? .18 : .1) + mu * (sup ? .22 : .16), t = sup ? .4 : .26; for (const [k, q] of w) if (Number.isFinite(b(k))) { s += b(k) * q; t += q; }
  const z = s / t * 100; return {n: Math.round(tope(sup ? (z - 49) * 1.25 + 54.5 : z, 0, 100)), sup, par};
}

export class Normal extends Limpio {
  constructor(ctx, env) {
    super(ctx, env); const q = ctx.storage.sql;
    q.exec("CREATE TABLE IF NOT EXISTS vistos (id INTEGER PRIMARY KEY, v TEXT NOT NULL)"); q.exec("CREATE TABLE IF NOT EXISTS notas (id INTEGER NOT NULL, m INTEGER NOT NULL, at INTEGER NOT NULL, h INTEGER NOT NULL, g INTEGER NOT NULL, s INTEGER NOT NULL, n INTEGER NOT NULL, med INTEGER NOT NULL, k INTEGER NOT NULL, d INTEGER NOT NULL, a INTEGER NOT NULL, lh INTEGER, w INTEGER, ap INTEGER, du INTEGER NOT NULL, oro INTEGER NOT NULL, PRIMARY KEY (id, m))"); q.exec("CREATE INDEX IF NOT EXISTS notas_cuando ON notas (id, at)");
    q.exec("CREATE TABLE IF NOT EXISTS porver (m INTEGER PRIMARY KEY, at INTEGER NOT NULL, toca INTEGER NOT NULL, van INTEGER NOT NULL DEFAULT 0)"); try { q.exec("ALTER TABLE porver ADD COLUMN j INTEGER NOT NULL DEFAULT 0"); } catch (e) {}   // j: solo le falta sacar las jugadas
  }
  anotaFicha(id, l) {
    super.anotaFicha(id, l);
    try {
      const a = seg(), ya = new Set(this.q("SELECT m FROM notas WHERE id = ? AND at > ?", id, a - 31 * DIA).map(x => x.m)); let nuevas = 0;
      for (const m of l) if (m.start_time > a - 30 * DIA && [0, 7].includes(m.lobby_type) && m.game_mode !== 19 && m.game_mode !== 23 && m.duration >= 900 && typeof m.radiant_win === "boolean" && !ya.has(m.match_id)) { const n = this.q("INSERT INTO porver (m, at, toca) VALUES (?, ?, ?) ON CONFLICT DO NOTHING RETURNING m", m.match_id, m.start_time, a).length; nuevas += n; }
      if (nuevas && this.env.OPENDOTA_KEY) this.despierta(Date.now() + 4000).catch(() => {});
    } catch (e) { console.error(e); }
  }
  async alarm() {
    if (!this.env.OPENDOTA_KEY) return super.alarm();
    try { await this.revisaNotas(); } catch (e) { console.error(e); } await super.alarm();
    // La alarma de abajo se pone para dentro de una hora; si quedan partidas sin nota se vuelve antes.
    const x = this.q("SELECT MIN(toca) AS t FROM porver")[0]?.t; if (x && this.gastoNotas() < AL_DIA) await this.despierta(Math.max(Date.now() + 5000, x * 1000));
  }
  gastoNotas(n = 0, c = "n") { const d = hoy(), x = this.lee("gnotas", {}), y = x.d === d ? x : {d, n: 0, l: 0}; if (n) { y[c] += n; this.pone("gnotas", y); } return y[c]; }
  async dota(p, post) {
    if (Date.now() < (this.calma || 0)) return null; this.gastado(1); this.gastoNotas(1);
    const r = await fetch((this.env.OPENDOTA || "https://api.opendota.com/api/") + p + (this.env.OPENDOTA_KEY ? (p.includes("?") ? "&" : "?") + "api_key=" + this.env.OPENDOTA_KEY : ""), {method: post ? "POST" : "GET", signal: AbortSignal.timeout(12000)}).catch(() => null);
    if (!r || r.status === 429 || r.status >= 500) { this.calma = Date.now() + 10 * 6e4; return null; } if (!r.ok) return 0; return r.json().catch(() => 0);
  }
  async revisaNotas() {
    if (this.revisando || this.gastoNotas() >= AL_DIA || this.cupo() - this.gastado() < 200) return; this.revisando = 1;
    try {
      const a = seg(); this.q("DELETE FROM notas WHERE id NOT IN (SELECT id FROM marcas)"); for (const id of await this.ocultos()) this.q("DELETE FROM notas WHERE id = ?", id); this.q("DELETE FROM porver WHERE van > 3 OR at < ?", a - 31 * DIA);
      for (const x of this.q("SELECT m, at, van FROM porver WHERE toca <= ? ORDER BY at DESC LIMIT 10", a)) {
        const m = await this.dota("matches/" + x.m); if (m === null) break; if (!m || m.players?.length !== 10) { this.q("UPDATE porver SET van = van + 1, toca = ? WHERE m = ?", a + 1800, x.m); continue; }
        this.anotaNotas(m); if (m.version || x.van || x.at < a - 2 * DIA || this.gastoNotas(0, "l") >= LEER) { this.q("DELETE FROM porver WHERE m = ?", x.m); continue; }
        // Sin leer la repetición faltan los wards y el minuto 10. Se pide una vez y se mira de nuevo en 20 minutos.
        this.gastoNotas(1, "l"); await this.dota("request/" + x.m, 1); this.q("UPDATE porver SET van = 1, toca = ? WHERE m = ?", a + 1200, x.m);
      }
      if (a - this.lee("mnormal", 0) > 1500) { this.pone("mnormal", a); await this.sumaMedallas(); }
    } finally { this.revisando = 0; }
  }
  anotaNotas(m) {
    for (const p of m.players) {
      if (!p.account_id || !this.carga().has(p.account_id)) continue; const z = nota(p, m), i = Array.isArray(p.lh_t) && p.lh_t.length > 10 ? p.lh_t[10] : Number.isFinite(p.lh10) ? p.lh10 : null;
      this.q("INSERT INTO notas VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id, m) DO UPDATE SET n = excluded.n, lh = COALESCE(excluded.lh, lh), w = COALESCE(excluded.w, w), ap = COALESCE(excluded.ap, ap)", p.account_id, m.match_id, m.start_time, p.hero_id || 0, (p.player_slot < 128) === m.radiant_win ? 1 : 0, z.sup ? 1 : 0, z.n, p.rank_tier || 0, p.kills || 0, p.deaths || 0, p.assists || 0, i, m.version ? p.obs_placed ?? null : null, m.version ? p.camps_stacked ?? null : null, m.duration, p.gold_per_min || 0);
    }
  }
  // Las dos medallas con menos partidas reciben 8 más cada vez.
  async sumaMedallas() {
    const N = this.lee("normal", {n: {}, q: {}, p: [0, 0], ids: []}), cu = k => Math.min(N.n[k + "s"] || 0, N.n[k + "c"] || 0), ya = new Set(N.ids);
    for (const k of [1, 2, 3, 4, 5, 6, 7, 8].sort((a, b) => cu(a) - cu(b)).slice(0, 2)) {
      const l = await this.dota(`publicMatches?min_rank=${k * 10}&max_rank=${k * 10 + (k === 8 ? 9 : 5)}`); if (!Array.isArray(l)) break;
      for (const x of l.filter(x => x.lobby_type === 7 && x.duration > 1200 && !ya.has(x.match_id)).slice(0, 8)) {
        const m = await this.dota("matches/" + x.match_id); if (m === null) break; ya.add(x.match_id); N.ids.push(x.match_id); if (!m || m.players?.length !== 10 || typeof m.radiant_win !== "boolean" || m.players.some(p => p.leaver_status > 1)) continue; this.sumaUna(N, m);
      }
    }
    N.ids = N.ids.slice(-400); this.pone("normal", N);
  }
  sumaUna(N, m) { this.sumaFilas(N, m.players.map(p => { const z = nota(p, m); return [Math.floor((p.rank_tier || m.media || 0) / 10), z.sup ? 1 : 0, (p.player_slot < 128) === m.radiant_win ? 1 : 0, ...MET.map(k => p.benchmarks?.[k]?.pct ?? null), z.par, tope((p.deaths || 0) / (m.duration / 60) / .5, 0, 1), z.n / 100]; })); }
  sumaFilas(N, l) {
    const eq = [0, 0];
    for (const [me, sup, g, ...v] of l) {
      eq[g ? 1 : 0] += v[CAM.indexOf("nota")] || 0; if (!(Number.isInteger(me) && me >= 1 && me <= 8)) continue; const c = me + (sup ? "s" : "c"), q = N.q[c] ||= CAM.map(() => Array(CAS).fill(0)); v.forEach((x, i) => { if (Number.isFinite(x)) q[i][tope(Math.floor(x * CAS), 0, CAS - 1)]++; });
      N.n[c] = (N.n[c] || 0) + 1; if (N.n[c] > TOPE) { N.n[c] = Math.round(N.n[c] / 2); for (const h of q) h.forEach((x, i) => { h[i] = x / 2; }); }   // lo viejo va pesando menos
    }
    N.p[1]++; if (eq[1] > eq[0]) N.p[0]++;
  }
  // Las partidas mías que faltan. Salen de la copia que ya trajo el recolector; de ahí se toma casi todo, así el navegador solo pone la nota, el puesto y lo que sale de la repetición.
  mias30(id) { const c = this.partidas(id), a = seg(); if (!c) return new Map(); return new Map(c.l.map(x => [x[0], Object.fromEntries(c.c.map((k, i) => [k, x[i]]))]).filter(([, m]) => m.start_time > a - 30 * DIA && [0, 7].includes(m.lobby_type) && m.game_mode !== 19 && m.game_mode !== 23 && m.duration >= 900 && m.radiant_win !== null)); }
  confia(id) { return this.nivel(id) >= 1; }
  flojas() { const N = this.lee("normal", {n: {}}), cu = k => Math.min(N.n[k + "s"] || 0, N.n[k + "c"] || 0); const hay = new Set(this.q("SELECT DISTINCT tier / 10 AS k FROM liga WHERE tier > 0").map(x => x.k)), va = k => cu(k) + (hay.has(k) ? 0 : 300); return [1, 2, 3, 4, 5, 6, 7, 8].sort((a, b) => va(a) - va(b)).filter(k => cu(k) < 2000).slice(0, 2); }   // primero las medallas de la gente de la página
  // Lo que se le encarga al recolector. En GitHub, muchas por vuelta; en el servidor, pocas, porque comparte el cupo de OpenDota con ESCUDO.
  encargo(poco, j) {
    const a = seg(); this.q("DELETE FROM porver WHERE van > 3 OR at < ?", a - 31 * DIA); this.q("DELETE FROM notas WHERE id NOT IN (SELECT id FROM marcas)"); for (const id of this.ocultos()) this.q("DELETE FROM notas WHERE id = ?", id);
    const u = this.q("SELECT m, at FROM porver ORDER BY at DESC LIMIT 1")[0];
    return {notas: this.q(`SELECT m FROM porver WHERE toca <= ?${j ? "" : " AND j = 0"} ORDER BY van, at DESC LIMIT ?`, a, poco ? 8 : 160).map(x => x.m), mu: this.flojas(), cada: poco ? 2 : 24, b: u ? [u.m, u.at] : null};
  }
  // Partidas recortadas que manda el recolector, ya con la firma comprobada. La nota se calcula aquí.
  entrega(d) {
    const bien = m => m && Number.isInteger(m.match_id) && Number.isInteger(m.start_time) && m.duration > 300 && typeof m.radiant_win === "boolean" && Array.isArray(m.players) && m.players.length === 10 && m.players.every(p => p && Number.isInteger(p.player_slot)); let n = 0; const a = seg();
    for (const m of (d.notas || []).slice(0, 40)) { if (!bien(m)) continue; this.anotaNotas(m); n++; if (m.ju) this.anotaJugadas?.(m); else if (m.version && m.start_time > a - 14 * DIA) { this.q("UPDATE porver SET j = 1, van = 0, toca = ? WHERE m = ?", a, m.match_id); continue; } if (m.version || m.start_time < a - (m.ju ? 7 : 2) * DIA) this.q("DELETE FROM porver WHERE m = ?", m.match_id); else this.q("UPDATE porver SET van = van + 1, toca = ? WHERE m = ?", a + 3600, m.match_id); }
    for (const m of (d.no || []).slice(0, 200)) if (Number.isInteger(m)) this.q("UPDATE porver SET van = van + 1, toca = ? WHERE m = ?", a + 3600, m);
    if (d.muestra?.length) { const N = this.lee("normal", {n: {}, q: {}, p: [0, 0], ids: []}); for (const m of d.muestra.slice(0, 40)) if (bien(m) && !N.ids.includes(m.match_id)) { N.ids.push(m.match_id); this.sumaUna(N, m); n++; } N.ids = N.ids.slice(-400); this.pone("normal", N); }
    return n;
  }
  medallas() { const N = this.lee("normal", {n: {}, q: {}, p: [0, 0]}); return {c: CAM, n: N.n, q: N.q, prueba: N.p, notas: this.q("SELECT COUNT(*) AS n FROM notas")[0].n}; }
}

Object.assign(ACCIONES, {
  // Los premios que esta persona ya vio, en cualquier aparato. Contesta con lo que había (a) y lo que queda (v).
  vp(w, s, d) {
    const n = x => Number.isInteger(x) && x > 0 && x < 1e12 ? x : 0, x = this.q("SELECT v FROM vistos WHERE id = ?", s.id)[0], a = x ? JSON.parse(x.v) : {m: 0, c: 0, h: 0}, v = {m: Math.max(a.m, n(d.m)), c: Math.max(a.c, n(d.c)), h: Math.max(a.h, n(d.h))};
    if (v.m !== a.m || v.c !== a.c || v.h !== a.h) this.q("INSERT INTO vistos VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET v = excluded.v", s.id, JSON.stringify(v));
    this.da(w, {k: "vp", a, v});
  },
  // ¿Qué partidas mías faltan? r: las que ya tienen nota pero todavía sin leer la repetición.
  nt(w, s) {
    const M = this.mias30(s.id), ya = new Map(this.q("SELECT m, lh FROM notas WHERE id = ? AND at > ?", s.id, seg() - 31 * DIA).map(x => [x.m, x.lh])), l = [...M.values()].sort((a, b) => b.start_time - a.start_time);
    this.da(w, {k: "nt", l: l.filter(m => !ya.has(m.match_id)).slice(0, 12).map(m => m.match_id), r: l.filter(m => ya.get(m.match_id) === null && m.start_time > seg() - 2 * DIA).slice(0, 4).map(m => m.match_id), mu: this.confia(s.id) ? this.flojas() : [], b: l[0] ? [l[0].match_id, l[0].start_time] : null});
  },
  ntd(w, s, d) {
    if (!Array.isArray(d.l) || d.l.length > 12) return; const M = this.mias30(s.id), ent = (x, a, b) => Number.isFinite(x) ? tope(Math.round(x), a, b) : null; let n = 0;
    for (const x of d.l) { const m = Array.isArray(x) && M.get(x[0]), no = m && ent(x[2], 0, 100); if (!m || no === null) continue; n++;
      this.q("INSERT INTO notas VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id, m) DO UPDATE SET n = excluded.n, lh = COALESCE(excluded.lh, lh), w = COALESCE(excluded.w, w), ap = COALESCE(excluded.ap, ap)", s.id, m.match_id, m.start_time, m.hero_id || 0, (m.player_slot < 128) === !!m.radiant_win ? 1 : 0, x[1] ? 1 : 0, no, this.q("SELECT tier FROM liga WHERE id = ?", s.id)[0]?.tier || 0, m.kills || 0, m.deaths || 0, m.assists || 0, ent(x[3], 0, 200), ent(x[4], 0, 100), ent(x[5], 0, 100), m.duration, m.gold_per_min || 0); }
    if (n) ACCIONES.prog.call(this, w, s);
  },
  // Muestra de las medallas, solo del equipo. x: [medalla, support, ganó, los 10 números de 0 a 1].
  nmu(w, s, d) {
    if (!this.confia(s.id) || !Number.isInteger(d.m) || !Array.isArray(d.l) || d.l.length !== 10 || !d.l.every(x => Array.isArray(x) && x.length === 3 + CAM.length && x.slice(3).every(y => y === null || y >= 0 && y <= 1))) return;
    const N = this.lee("normal", {n: {}, q: {}, p: [0, 0], ids: []}); if (N.ids.includes(d.m)) return; N.ids.push(d.m); N.ids = N.ids.slice(-400); this.sumaFilas(N, d.l); this.pone("normal", N);
  },
  // Gratis, los últimos 7 días. Con la suscripción (o el regalo de un reto), todo lo guardado.
  prog(w, s) {
    const todo = this.susc(s.id) || this.hastaAna(s.id) > seg(), l = this.q("SELECT m, at, h, g, s, n, k, d, a, lh, w, ap, du, oro, med FROM notas WHERE id = ? AND at > ? ORDER BY at DESC LIMIT 1500", s.id, todo ? 0 : seg() - 7 * DIA);
    this.da(w, {k: "prog", todo: todo ? 1 : 0, hay: this.q("SELECT COUNT(*) AS n FROM notas WHERE id = ?", s.id)[0].n, faltan: this.mias30(s.id).size, l: l.map(x => [x.m, x.at, x.h, x.g, x.s, x.n, x.k, x.d, x.a, x.lh, x.w, x.ap, x.du, x.oro, x.med])});
  }
});
