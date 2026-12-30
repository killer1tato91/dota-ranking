// La PC que graba las jugadas desde las repeticiones de Dota. Pregunta qué falta, lo graba y lo sube.
// Se conecta una vez: su programa abre /#pc=<huella de su llave> y el dueño acepta. Aquí solo se guarda la huella, no la llave.
// GET /api/pc con X-PC → {l: [{m, id, n, t, c, h, g, k, z, q, at}]}, lo que falta por grabar. POST /api/pc {m, id, t} → esa no se pudo. Los videos entran por clips.js.
import {Repe} from "./repe.js";
import {ACCIONES} from "./sala.js";
import {semanaDe} from "./ranking.js";

const NOM = {5: ["Rampage", "Rampage"], 4: ["Ultra kill", "Ultra kill"], 3: ["Triple baja", "Triple kill"], su: ["Ángel guardián", "Guardian angel"], mb: ["Vida mal gastada", "Wasted buyback"], mf: ["Otra vez muerto", "Dead again"]};
const DIA = 86400, SIRVE = ["5", "4", "3", "su", "mb", "mf"], seg = () => Math.floor(Date.now() / 1000), huella = async t => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, "0")).join("");

export class Grabadora extends Repe {
  constructor(ctx, env) { super(ctx, env); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS pcno (m INTEGER NOT NULL, id INTEGER NOT NULL, t INTEGER NOT NULL, van INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (m, id, t))"); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS pcsub (k INTEGER PRIMARY KEY)"); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS pcpend (k INTEGER PRIMARY KEY, id INTEGER NOT NULL, at INTEGER NOT NULL)"); }
  // 1: la que graba. 2: la anterior, que solo puede terminar de subir lo que ya tenía.
  async pcVale(k) { if (!/^[0-9a-f]{48}$/.test(k)) return 0; const h = await huella(k); return h === this.lee("grabadora", "") ? 1 : h === this.lee("grabadora2", "") ? 2 : 0; }
  // Quien se ocultó o no quiere salir en las jugadas no se graba.
  pcPuede(id, fuera) { return !!this.persona(id) && !fuera.includes(id) && !this.ocultos().includes(id) && !this.sinPeor(id); }
  // Con la suscripción, o en los días de prueba, se graban todas. Gratis, una por semana: la mejor de las buenas que haya.
  pcToca(id, fila = x => this.fila(x)) {
    if (this.conTodo(id) || this.nivel(id) > 1) return null; const S = new Map(), G = {5: 5e3, 4: 4e3, 3: 3e3, su: 2500};
    for (const x of this.q("SELECT * FROM jugadas WHERE id = ? AND at > ?", id, seg() - 16 * DIA)) {
      if (!G[x.c]) continue; const s = semanaDe(x.at), a = S.get(s); if (a?.ya) continue; if (fila(x).ve) { S.set(s, {ya: 1}); continue; }
      if (x.at < seg() - 9 * DIA || (this.q("SELECT van FROM pcno WHERE m = ? AND id = ? AND t = ?", x.m, x.id, x.t)[0]?.van || 0) >= 2) continue; const v = G[x.c] + (x.v || 0); if (!a || v > a.v) S.set(s, {v, j: `${x.m}.${x.t}`});
    }
    return new Set([...S.values()].map(x => x.j).filter(Boolean));
  }
  // Primero las que están en «Mejores jugadas»; después las de las últimas partidas de cada uno, de la mejor a la peor.
  // con: también las que ya tienen video (para leer su pelea en la repetición, ver repe.js).
  pcFalta(fuera, con) {
    this.q("DELETE FROM pcno WHERE at < ?", seg() - 30 * DIA); const J = this.jugadas("", fuera, 1), arriba = new Set([J.s, J.sp, ...J.l, ...J.p].filter(Boolean).map(x => x.j)), van = new Map(), o = [], pasa = new Map(), toca = new Map();
    const l = this.q("SELECT * FROM jugadas WHERE at > ? ORDER BY at DESC LIMIT 3000", seg() - 9 * DIA).filter(x => SIRVE.includes(x.c)).map(x => [arriba.has(`${x.m}.${x.id}.${x.t}`) ? 1 : 0, x]).sort((a, b) => b[0] - a[0] || b[1].at - a[1].at || b[1].v - a[1].v);
    for (const [p, x] of l) {
      if (o.length >= 80) break; if (!pasa.has(x.id)) pasa.set(x.id, this.pcPuede(x.id, fuera)); if (!pasa.get(x.id)) continue;
      if (!con) { if (!toca.has(x.id)) toca.set(x.id, this.pcToca(x.id)); if (toca.get(x.id) && !toca.get(x.id).has(`${x.m}.${x.t}`)) continue; }
      const mala = x.c[0] === "m", q = `${x.m}.${x.id}.${mala}`, n = van.get(q) || 0; if (!p && n >= (mala ? 1 : 3)) continue; van.set(q, n + 1);   // por partida y persona, 3 buenas y 1 mala
      if ((this.q("SELECT van FROM pcno WHERE m = ? AND id = ? AND t = ?", x.m, x.id, x.t)[0]?.van || 0) >= 2 && !con) continue; const f = this.fila(x); if (f.ve && !con) continue;
      o.push({m: x.m, id: x.id, n: f.n, t: x.t, c: x.c, h: x.h, g: x.g, at: x.at, k: f.x.k, z: f.x.z || 0, q: f.x.q || 0, y: f.x.y || 0});
    }
    return {l: o};
  }
  pcMio(k, id) { this.q("INSERT OR IGNORE INTO pcsub VALUES (?)", k); if (id) this.q("INSERT OR IGNORE INTO pcpend VALUES (?, ?, ?)", k, id, seg()); }
  // Los avisos de los videos nuevos: uno por persona, de 9 de la mañana a 11 de la noche en Nueva York, cuando ya llevan media hora sin subir más de los suyos.
  pcAvisa(hora = this.env.HORA_PRUEBA ? +this.env.HORA_PRUEBA : +new Date().toLocaleString("en-US", {timeZone: "America/New_York", hour: "numeric", hourCycle: "h23"})) {
    if (hora < 9 || hora > 22) return; const sem = this.semanaReal(), pos = new Map(sem.map((x, i) => [x.j, i + 1]));
    for (const {id} of this.q("SELECT id FROM pcpend GROUP BY id HAVING MAX(at) < ?", seg() - 1800)) {
      const ks = this.q("SELECT k FROM pcpend WHERE id = ?", id).map(x => x.k); this.q("DELETE FROM pcpend WHERE id = ?", id);
      const f = ks.map(k => this.q("SELECT m FROM videos WHERE k = ? AND ok = 1", k)[0]?.m).filter(Boolean), l = [...new Set(f)].flatMap(m => this.q("SELECT * FROM jugadas WHERE m = ? AND id = ?", m, id)).filter(x => x.at > seg() - 9 * DIA).map(x => this.fila(x)).filter(x => ks.includes(x.ve)); if (!l.length) continue;
      const b = l.filter(x => x.c[0] !== "m").sort((x, y) => (pos.get(x.j) || 999) - (pos.get(y.j) || 999) || y.at - x.at), y = b[0] || l[0], p = pos.get(y.j), n = l.length, u = Math.max(...l.map(x => x.at)) > seg() - 2 * DIA;
      const es = [u ? "Ya están las jugadas de tu última partida" : "Ya están tus mejores jugadas en video", !b.length ? "Esta vez salió tu peor momento, narrado y todo." : p && p <= 10 ? `Tu ${NOM[y.c][0]} va en el puesto ${p} de la semana.` : n > 1 ? `${n} videos narrados, listos para compartir.` : "Tu video narrado está listo para compartir."];
      const en = [u ? "Your last match's plays are ready" : "Your best plays are now on video", !b.length ? "This time it was your worst moment, casters included." : p && p <= 10 ? `Your ${NOM[y.c][1]} is number ${p} this week.` : n > 1 ? `${n} casted videos, ready to share.` : "Your casted video is ready to share."];
      this.manda([id], es, en, "jugadas", y.j);
    }
    // Quién tiene el primer puesto de la semana, y a quién se lo quitaron.
    const r = sem[0], a = this.lee("reyj", null); if (!r || a?.j === r.j) return; this.pone("reyj", {j: r.j, id: r.id}); this.manda([r.id], ["¡Tu jugada es la número 1 de la semana!", `${NOM[r.c][0]}. A ver quién te la quita.`], ["Your play is number 1 this week!", `${NOM[r.c][1]}. Let's see who takes it from you.`], "jugadas", r.j);
    if (a && a.id !== r.id && this.persona(a.id)) this.manda([a.id], [`${r.n} te quitó el primer puesto de la semana`, `Con: ${NOM[r.c][0]}. Mira la jugada.`], [`${r.n} took your number 1 spot this week`, `With: ${NOM[r.c][1]}. Watch the play.`], "jugadas", r.j);
  }
  // Las de los últimos 7 días con video, en el orden de la página.
  semanaReal() { const no = new Set(this.ocultos()); return this.q("SELECT j.* FROM jugadas j JOIN marcas k ON k.id = j.id WHERE j.at > ? AND substr(j.c, 1, 1) <> 'm'", seg() - 7 * DIA).filter(x => !no.has(x.id) && !this.sinPeor(x.id)).map(x => ({...this.fila(x), v: x.v})).filter(x => x.ve).sort((a, b) => b.v + Math.min(60, b.f * 4) - a.v - Math.min(60, a.f * 4) || b.at - a.at); }
  async alarm() { try { this.pcAvisa(); } catch (e) { console.error(e); } return super.alarm(); }
  // Los 10 a 26 los subió la PC la primera noche, antes de llevar esta cuenta.
  pcQuita(k, id) { if (!Number.isInteger(k) || !(k >= 10 && k <= 26 || this.q("SELECT 1 FROM pcsub WHERE k = ?", k).length)) return null; this.q("DELETE FROM pcsub WHERE k = ?", k); return this.videoQuita(id, k); }
  pcNo(m, id, t) { if (![m, id, t].every(Number.isInteger)) return 0; this.q("INSERT INTO pcno VALUES (?, ?, ?, 1, ?) ON CONFLICT(m, id, t) DO UPDATE SET van = van + 1, at = excluded.at", m, id, t, seg()); return 1; }
}
Object.assign(ACCIONES, {
  // Solo el dueño conecta la PC. Al conectar otra, la anterior deja de grabar y solo termina de subir.
  pcv(w, s, d) { if (this.nivel(s.id) < 3) return this.da(w, {k: "err", t: "permiso"}); if (!/^[0-9a-f]{64}$/.test(d.p)) return; const v = this.lee("grabadora", ""); if (v && v !== d.p) this.pone("grabadora2", v); this.pone("grabadora", d.p); this.da(w, {k: "pcok"}); }
});

export async function grabadora(req, lista, da, afuera) {
  const es = await lista.pcVale(req.headers.get("X-PC") || ""); if (!es) return da({error: "llave"}, 403);
  if (req.method === "GET" && es === 2) return da({l: []});
  if (req.method === "GET") { await lista.pcAvisa(); return da(await lista.pcFalta(await afuera())); }
  if (req.method !== "POST" || +(req.headers.get("Content-Length") || 1e9) > 500) return da({error: "datos"}, 400);
  const d = await req.json().catch(() => null); return da({vale: d ? await lista.pcNo(d.m, d.id, d.t) : 0});
}
