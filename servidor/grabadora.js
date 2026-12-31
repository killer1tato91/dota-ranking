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
  async pcVale(k, solo) { if (!/^[0-9a-f]{48}$/.test(k)) return 0; const h = await huella(k); const l = this.pcLlaves(); if (!l.includes(h)) return 0; const a = seg(), d = this.lee("grabasolo", null);
    if (solo) { if (d?.h !== h || a - d.at > 3600) this.pone("grabasolo", {h, at: a}); return 1; } return d && l.includes(d.h) && a - d.at < 3 * DIA ? 2 : h === l[0] ? 1 : 2; }
  // Las computadoras que el dueño conectó, hasta cuatro. Reciben jugadas la dedicada o, si lleva tres días sin aparecer, la última conectada; las demás solo terminan lo suyo.
  pcLlaves() { return this.lee("grabadoras", null) || [this.lee("grabadora", ""), this.lee("grabadora2", "")].filter(Boolean); }
  // Quien se ocultó o no quiere salir en las jugadas no se graba.
  pcPuede(id, fuera) { return !!this.persona(id) && !fuera.includes(id) && !this.ocultos().includes(id) && !this.sinPeor(id); }
  horaNY() { return this.env.HORA_PRUEBA ? +this.env.HORA_PRUEBA : +new Date().toLocaleString("en-US", {timeZone: "America/New_York", hour: "numeric", hourCycle: "h23"}); }
  amigosDe(id) { return this.q("SELECT COUNT(*) AS n FROM retos WHERE de = ? AND ok = 1", id)[0].n; }
  // Invitar da ESCUDO: 10 por cada amigo que ya juega aquí y 10 más en cada quinto (cinco amigos, 60). Hasta 30 amigos al mes. No suma para la Arcana ni para los premios de verdad (ver base en canje.js).
  cumpleReto(id) {
    const x = this.q("SELECT de FROM retos WHERE nuevo = ? AND ok = 0", id)[0]; super.cumpleReto(id); if (!x || !this.q("SELECT 1 FROM retos WHERE nuevo = ? AND ok = 1", id).length) return;
    const de = x.de; if (this.q("SELECT 1 FROM sosp WHERE id IN (?, ?) AND est = 'malo'", id, de).length || this.q("SELECT COUNT(*) AS n FROM pagosm WHERE quien = ? AND k LIKE ? AND at > ?", de, `s-0-${de}-i%`, seg() - 30 * DIA)[0].n >= 30) return;
    const n = this.amigosDe(de), k = `s-0-${de}-`; this.paga(k + "i" + id.toString(36), de, 10, ["Trajiste a un amigo", `${this.apodo(id)} ya juega aquí`], ["You brought a friend", `${this.apodo(id)} is playing here now`]);
    if (n % 5 === 0) this.paga(k + "b" + n / 5, de, 10, [`Ya son ${n} amigos`, "Premio extra por traer a cinco"], [`That makes ${n} friends`, "Extra reward for bringing five"]); this.q("UPDATE pagosm SET s = 0 WHERE quien = ? AND (k LIKE ? OR k LIKE ?)", de, k + "i%", k + "b%");
  }
  // Los videos que grabó la PC a quien está gratis duran 30 días, contados desde que se subieron o desde que se acabó su prueba o su suscripción.
  // Quien trajo a un amigo los conserva. Nadie los pierde sin que se le avise una semana antes.
  venceVideos() {
    const a = seg(), S = 7 * DIA, P = new Map(); for (const v of this.q("SELECT v.k, v.id, v.at, v.s, v.ver FROM videos v JOIN pcsub p ON p.k = v.k WHERE v.ok = 1 AND v.at < ? ORDER BY v.k", a - 23 * DIA)) P.set(v.id, [...(P.get(v.id) || []), v]);
    for (const [id, l] of P) {
      const m = "vbor-" + id, av = this.lee(m, 0); if (this.conTodo(id) || this.nivel(id) > 1 || this.amigosDe(id)) { if (av) this.pone(m, 0); continue; }
      const fin = v => Math.max(v.at, this.hastaAna(id), Math.floor(this.hasta(id) / 1000)) + 30 * DIA, c = l.filter(v => fin(v) <= a + S); if (!c.length) { if (av) this.pone(m, 0); continue; }
      if (!av) { this.pone(m, a); const n = c.length; this.manda([id], [n > 1 ? `${n} de tus videos se borran en una semana` : "Uno de tus videos se borra en una semana", "Trae a un amigo a la página y los conservas."], [n > 1 ? `${n} of your videos will be deleted in a week` : "One of your videos will be deleted in a week", "Bring a friend to the page and you keep them."], "jugadas"); continue; }
      if (a - av < S) continue; const o = []; for (const v of c) if (fin(v) <= a) { o.push(...this.saca(v)); this.q("DELETE FROM pcsub WHERE k = ?", v.k); } if (o.length) { this.videoPend(o); this.jugC = null; } this.pone(m, 0);
    }
  }
  // A quien está gratis y se le quedó una buena jugada sin video: un aviso por semana como mucho.
  avisaSinVideo() {
    const a = seg(), sem = semanaDe(a); for (const {id} of this.q("SELECT DISTINCT id FROM jugadas WHERE at > ? AND c IN ('5', '4', '3', 'su')", a - 2 * DIA)) {
      if (this.lee("vsin-" + id, 0) === sem || !this.persona(id) || !this.pcPuede(id, [])) continue; const t = this.pcToca(id); if (!t) continue;
      const x = this.q("SELECT * FROM jugadas WHERE id = ? AND at > ? AND c IN ('5', '4', '3', 'su')", id, a - 2 * DIA).filter(x => !t.has(`${x.m}.${x.t}`) && !this.fila(x).ve).sort((x, y) => "s345".indexOf(y.c[0]) - "s345".indexOf(x.c[0]) || y.v - x.v)[0]; if (!x) continue;
      this.pone("vsin-" + id, sem); this.manda([id], [`Tu ${NOM[x.c][0]} se quedó sin video`, "Gratis sale narrada una por semana. Con la suscripción salen todas."], [`Your ${NOM[x.c][1]} didn't get a video`, "For free, one per week gets casted. With the subscription, all of them do."], "premios");
    }
  }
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
    // Por turnos: primero la mejor jugada sin video de cada persona, luego la segunda de cada una, y así. Con mucha gente, nadie espera detrás de todas las de otro.
    const gen = new Map(), tur = new Map(); for (const [, x] of l) if (x.c[0] !== "m" || !gen.has(x.id)) gen.set(x.id, [...(gen.get(x.id) || []), x]);
    for (const y of gen.values()) y.filter(x => !this.fila(x).ve).sort((a, b) => (a.c[0] === "m") - (b.c[0] === "m") || b.v - a.v).forEach((x, i) => tur.set(`${x.m}.${x.id}.${x.t}`, i));
    const T9 = x => tur.get(`${x.m}.${x.id}.${x.t}`) ?? 99; l.sort((a, b) => T9(a[1]) - T9(b[1]) || b[0] - a[0] || b[1].at - a[1].at);
    for (const [p, x] of l) {
      if (o.length >= 80) break; if (!pasa.has(x.id)) pasa.set(x.id, this.pcPuede(x.id, fuera)); if (!pasa.get(x.id)) continue;
      if (!con) { if (!toca.has(x.id)) toca.set(x.id, this.pcToca(x.id)); if (toca.get(x.id) && !toca.get(x.id).has(`${x.m}.${x.t}`)) continue; }
      const mala = x.c[0] === "m", q = `${x.m}.${x.id}.${mala}`, n = van.get(q) || 0; if (!p && n >= (mala ? 1 : 3)) continue; van.set(q, n + 1);   // por partida y persona, 3 buenas y 1 mala
      if ((this.q("SELECT van FROM pcno WHERE m = ? AND id = ? AND t = ?", x.m, x.id, x.t)[0]?.van || 0) >= 2 && !con) continue; const f = this.fila(x); if (f.ve && !con) continue; if (!con && x.c === "su" && !f.x.ok && (f.x.y || 0) < 1200) continue;   // sin comprobar que salvó a alguien no se graba
      o.push({m: x.m, id: x.id, n: f.n, t: x.t, c: x.c, h: x.h, g: x.g, at: x.at, k: f.x.k, z: x.c === "su" && !f.x.ok ? 0 : f.x.z || 0, q: f.x.q || 0, y: f.x.y || 0});
    }
    return {l: o};
  }
  pcMio(k, id) { this.q("INSERT OR IGNORE INTO pcsub VALUES (?)", k); if (id) this.q("INSERT OR IGNORE INTO pcpend VALUES (?, ?, ?)", k, id, seg()); }
  // Los avisos de los videos nuevos: uno por persona, de 9 de la mañana a 11 de la noche en Nueva York, cuando ya llevan media hora sin subir más de los suyos.
  // Cuándo pidió trabajo la que graba por última vez (lo hace cada diez minutos, si no opera el bot ni la está usando nadie), cuántas le faltan y cuándo subió la última. Sin nombres.
  pcVista() { this.pone("pcvisto", seg()); }
  pcEstado(fuera) { const l = this.pcFalta(fuera).l; return {visto: this.lee("pcvisto", 0), quedan: l.length, ultima: Math.max(0, ...l.map(x => x.at)), subio: this.q("SELECT MAX(v.at) AS a FROM videos v JOIN pcsub p ON p.k = v.k WHERE v.ok = 1")[0].a || 0, fallaron: this.q("SELECT COUNT(*) AS n FROM pcno WHERE at > ?", seg() - DIA)[0].n, hoy: this.q("SELECT COUNT(*) AS n FROM jugadas WHERE at > ?", seg() - DIA)[0].n}; }
  pcAvisa(hora = this.horaNY()) {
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
  async alarm() {
    try { this.pcAvisa(); } catch (e) { console.error(e); } const h = this.horaNY(); if (h >= 9 && h <= 22 && Date.now() - (this.ultV || 0) > 36e5) { this.ultV = Date.now(); for (const f of ["venceVideos", "avisaSinVideo", "avisaRepe"]) try { this[f](); } catch (e) { console.error(e); } } if (Date.now() - (this.ultM || 0) > 6e5) { this.ultM = Date.now(); try { await this.moneda(); } catch (e) { console.error(e); } } return super.alarm();
  }
  // Los 10 a 26 los subió la PC la primera noche, antes de llevar esta cuenta.
  pcQuita(k, id) { if (!Number.isInteger(k) || !(k >= 10 && k <= 26 || this.q("SELECT 1 FROM pcsub WHERE k = ?", k).length)) return null; this.q("DELETE FROM pcsub WHERE k = ?", k); return this.videoQuita(id, k); }
  pcNo(m, id, t) { if (![m, id, t].every(Number.isInteger)) return 0; this.q("INSERT INTO pcno VALUES (?, ?, ?, 1, ?) ON CONFLICT(m, id, t) DO UPDATE SET van = van + 1, at = excluded.at", m, id, t, seg()); return 1; }
}
Object.assign(ACCIONES, {
  // Solo el dueño conecta la PC. Al conectar otra, la anterior deja de grabar y solo termina de subir.
  pcv(w, s, d) { if (this.nivel(s.id) < 3) return this.da(w, {k: "err", t: "permiso"}); if (!/^[0-9a-f]{64}$/.test(d.p)) return; this.pone("grabadoras", [d.p, ...this.pcLlaves().filter(x => x !== d.p)].slice(0, 4)); this.da(w, {k: "pcok"}); }
});

export async function grabadora(req, lista, da, afuera) {
  if (req.method === "GET" && new URL(req.url).searchParams.has("estado")) return da(await lista.pcEstado(await afuera()));
  const es = await lista.pcVale(req.headers.get("X-PC") || "", req.headers.get("X-SOLO") === "1"); if (!es) return da({error: "llave"}, 403);
  if (req.method === "GET" && es === 2) return da({l: []});
  if (req.method === "GET") { await lista.pcVista(); await lista.pcAvisa(); return da(await lista.pcFalta(await afuera())); }
  if (req.method !== "POST" || +(req.headers.get("Content-Length") || 1e9) > 500) return da({error: "datos"}, 400);
  const d = await req.json().catch(() => null); return da({vale: d ? await lista.pcNo(d.m, d.id, d.t) : 0});
}
