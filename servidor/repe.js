// Las peleas y las lecciones que salen de las repeticiones. Las lee servidor/repe (en GitHub, cada 3 horas) y aquí se decide cuáles, se guardan y se sirven.
// GET /api/recoge?r=1 (firmado) → {repes: [{m, pel: [[m, jugador, desde, hasta]], gente: [jugador]}]}. POST /api/recoge {repe} (firmado).
// GET /api/escena?j=partida.jugador.segundo → la pelea, en el formato de escena.js. GET /api/leccion?m=&id= → lo que se le puede enseñar.
import {Contra} from "./contra.js";

const DIA = 86400, seg = () => Math.floor(Date.now() / 1000), POR_VUELTA = 30, GUARDA = 400, DUENO = 1103884583;

export class Repe extends Contra {
  constructor(ctx, env) {
    super(ctx, env); const q = ctx.storage.sql;
    q.exec("CREATE TABLE IF NOT EXISTS escenas (m INTEGER NOT NULL, id INTEGER NOT NULL, t INTEGER NOT NULL, at INTEGER NOT NULL, d TEXT NOT NULL, PRIMARY KEY (m, id, t))");
    q.exec("CREATE TABLE IF NOT EXISTS lecciones (m INTEGER NOT NULL, id INTEGER NOT NULL, at INTEGER NOT NULL, d TEXT NOT NULL, PRIMARY KEY (m, id))");
    q.exec("CREATE TABLE IF NOT EXISTS repeva (m INTEGER PRIMARY KEY, van INTEGER NOT NULL, toca INTEGER NOT NULL)");
    q.exec("CREATE TABLE IF NOT EXISTS nojug (m INTEGER NOT NULL, id INTEGER NOT NULL, t INTEGER NOT NULL, k INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (m, id, t))");
  }
  // Primero las jugadas de la semana, después las últimas partidas de quien tiene el análisis completo. Valve borra las repeticiones a los pocos días.
  pideRepes() {
    const a = seg(), M = new Map(), pon = (m, f) => { const x = M.get(m) || {m, pel: [], gente: []}; M.set(m, x); f(x); }, no = new Set(this.ocultos());
    // Una vez: las lecciones de los últimos 3 días se leen de nuevo, porque la versión 1 no miraba si el jugador estaba aturdido.
    if (!this.lee("lec2", 0)) { this.pone("lec2", 1); const v = `SELECT m FROM lecciones WHERE at > ${a - 3 * DIA} AND d NOT LIKE '%"v":2%'`; this.q(`DELETE FROM repeva WHERE m IN (${v})`); this.q(`DELETE FROM lecciones WHERE m IN (${v})`); }
    this.q("DELETE FROM repeva WHERE toca < ?", a - 20 * DIA);
    const listo = m => { const x = this.q("SELECT van, toca FROM repeva WHERE m = ?", m)[0]; return !x || x.van < 3 && x.toca <= a; };
    const J = this.jugadas("", [], 1), l = [J.s, J.sp, ...J.l, ...J.p, ...(this.pcFalta?.([...no], 1).l.map(x => ({...x, x: {k: x.k}})) || [])].filter(x => x && x.at > a - 9 * DIA && x.t > 0 && x.x?.k?.length && x.x.k.every(k => k[1] > 0));
    for (const x of l) if (M.size < POR_VUELTA && listo(x.m) && !this.q("SELECT 1 FROM escenas WHERE m = ? AND id = ? AND t = ?", x.m, x.id, x.t).length) pon(x.m, y => { if (y.pel.length < 8 && !y.pel.some(z => z[1] === x.id && z[2] === x.t)) y.pel.push([x.m, x.id, x.t, Math.max(x.t, x.x.k.at(-1)[1])]); });
    for (const x of this.q("SELECT n.m, n.id, n.at FROM notas n WHERE n.at > ? AND NOT EXISTS (SELECT 1 FROM lecciones l WHERE l.m = n.m AND l.id = n.id) ORDER BY n.at DESC LIMIT 400", a - 3 * DIA)) { if (M.size >= POR_VUELTA && !M.has(x.m)) continue; if (!no.has(x.id) && this.conTodo(x.id) && listo(x.m)) pon(x.m, y => y.gente.push(x.id)); }
    const rev = this.q("SELECT j.m, j.id, j.t, j.x FROM jugadas j JOIN escenas e ON e.m = j.m AND e.id = j.id AND e.t = j.t WHERE j.c = 'su' ORDER BY j.at DESC LIMIT 400").filter(x => !JSON.parse(x.x).ok && !no.has(x.id) && !this.sinPeor(x.id)).slice(0, 40).map(x => [x.m, x.id, x.t]);
    this.pulsoRepe({at: a}); return {repes: [...M.values()], ...rev.length ? {rev} : {}};
  }
  // El lector pasa cada 3 horas, y GitHub a veces se atrasa. Si lleva 9 horas sin pasar, o 5 repeticiones seguidas que no se pudieron leer, se le avisa al dueño: Valve las borra a los pocos días.
  pulsoRepe(o) { const x = {...this.lee("repep", {}), ...o}; this.pone("repep", x); return x; }
  avisaRepe() {
    const a = seg(), x = this.lee("repep", {}); if (!x.at) return; const h = Math.floor((a - x.at) / 3600), mal = h >= 9 || x.mal >= 5;
    if (!mal) { if (x.av) { this.pulsoRepe({av: 0}); this.manda([DUENO], ["Ya se leen las repeticiones otra vez", "No tienes que hacer nada."], ["Replays are being read again", "Nothing to do."], "jugadas"); } return; }
    if (x.av && a - x.av < 20 * 3600) return; this.pulsoRepe({av: a});
    this.manda([DUENO], ["No se están leyendo las repeticiones", h >= 9 ? `Llevan ${h} horas paradas. Avísale a Claude hoy: Valve las borra en pocos días.` : `Las últimas ${x.mal} fallaron. Avísale a Claude hoy: Valve las borra en pocos días.`], ["Replays are not being read", h >= 9 ? `Stopped for ${h} hours. Valve deletes them within days.` : `The last ${x.mal} failed. Valve deletes them within days.`], "jugadas");
  }
  // Apretar un objeto no es salvar. z: cuántas veces salvó de verdad (lo cuenta repe.py). Si no salvó a nadie ni curó 1.200, no es una jugada: sale de todas partes y no vuelve, y el video no se borra.
  salvo(m, id, t, z) {
    const r = this.q("SELECT * FROM jugadas WHERE m = ? AND id = ? AND t = ? AND c = 'su'", m, id, t)[0]; if (!r || !Number.isInteger(z) || z < 0 || z > 20) return 0; const x = JSON.parse(r.x); if (x.ok) return 0;
    if (!z && (x.y || 0) < 1200) { const k = this.fila(r).ve || 0; this.q("INSERT OR REPLACE INTO nojug VALUES (?, ?, ?, ?, ?)", m, id, t, k, seg()); this.q("DELETE FROM jugadas WHERE m = ? AND id = ? AND t = ?", m, id, t); this.jugC = null; return 1; }
    this.q("UPDATE jugadas SET v = ?, x = ? WHERE m = ? AND id = ? AND t = ?", Math.max(1, r.v - Math.min(18, (x.z || 0) * 6) + Math.min(24, z * 10)), JSON.stringify({...x, z, ok: 1}), m, id, t); this.jugC = null; return 1;
  }
  // Ya revisada: que no la pise lo que manda el recolector, que no sabe de salvadas.
  yaVista(m, id, t) { return this.q("SELECT 1 FROM nojug WHERE m = ? AND id = ? AND t = ?", m, id, t).length > 0 || !!JSON.parse(this.q("SELECT x FROM jugadas WHERE m = ? AND id = ? AND t = ? AND c = 'su'", m, id, t)[0]?.x || "{}").ok; }
  // Al revisar las viejas, el primer puesto puede cambiar de dueño sin que nadie se lo haya quitado: no se avisa.
  revisa(l) { let n = 0; for (const x of l.slice(0, 60)) if (Array.isArray(x)) n += this.salvo(...x.slice(0, 4)); const r = n && this.semanaReal?.()[0]; if (r) this.pone("reyj", {j: r.j, id: r.id}); return n; }
  entregaRepe(o) {
    if (Array.isArray(o?.rev)) return this.revisa(o.rev);
    const a = seg(), m = o?.m; if (!Number.isInteger(m)) return 0; const ent = (x, y, z) => Number.isInteger(x) && x >= y && x <= z; let n = 0;
    this.pulsoRepe({mal: o.no ? (this.lee("repep", {}).mal || 0) + 1 : 0}); if (o.no) { this.q("INSERT INTO repeva VALUES (?, 1, ?) ON CONFLICT(m) DO UPDATE SET van = van + 1, toca = excluded.toca", m, a + 5 * 3600); return 0; }
    for (const [id, t, d, z] of (Array.isArray(o.esc) ? o.esc : []).slice(0, 10)) if (ent(id, 1, 4294967295) && ent(t, 0, 20000) && typeof d === "string" && d.length < 4e5 && /^[A-Za-z0-9+/=]+$/.test(d) && this.q("SELECT 1 FROM jugadas WHERE m = ? AND id = ? AND t = ?", m, id, t).length) { this.q("INSERT OR REPLACE INTO escenas VALUES (?, ?, ?, ?, ?)", m, id, t, a, d); this.salvo(m, id, t, z); n++; }
    for (const [id, d] of (Array.isArray(o.lec) ? o.lec : []).slice(0, 10)) { const s = JSON.stringify(d); if (ent(id, 1, 4294967295) && s.length < 6000 && this.persona(id)) { this.q("INSERT OR REPLACE INTO lecciones VALUES (?, ?, ?, ?)", m, id, a, s); n++; } }
    this.q("INSERT INTO repeva VALUES (?, 1, ?) ON CONFLICT(m) DO UPDATE SET van = van + 1, toca = excluded.toca", m, a);
    this.q("DELETE FROM escenas WHERE at < (SELECT at FROM escenas ORDER BY at DESC LIMIT 1 OFFSET ?)", GUARDA); this.q("DELETE FROM lecciones WHERE at < ?", a - 60 * DIA); return n;
  }
  escena(j) { const k = /^(\d{1,12})\.(\d{1,10})\.(\d{1,5})$/.exec(j); if (!k || this.sinPeor?.(+k[2]) || this.ocultos().includes(+k[2])) return null; return this.q("SELECT d FROM escenas WHERE m = ? AND id = ? AND t = ?", +k[1], +k[2], +k[3])[0]?.d || null; }
  // La lección es de cada quien: solo la ve su dueño, con el análisis completo.
  leccion(m, id) { if (!this.conTodo(id)) return {ab: 0}; const x = this.q("SELECT d FROM lecciones WHERE m = ? AND id = ?", m, id)[0]; return {ab: 1, d: x ? JSON.parse(x.d) : null}; }
}
