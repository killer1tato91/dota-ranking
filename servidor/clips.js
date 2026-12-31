// Los videos de las jugadas. Se graban en la PC de cada quien y solo llegan aquí si los publica o si dejó puesto que se publiquen solos.
// POST /api/video?f=archivo (con sesión, cuerpo mp4) → {k}. POST /api/video?x=k → lo quita. GET /api/video/k.mp4 → el video.
// GET /api/videos?m=partida → los de esa partida. GET /api/videos?mios=1 → los míos.
// Se reparten entre los sitios que haya (ver sitios.js): cada uno va al que tenga más hueco. Con todos llenos se borran los más viejos.
import {DurableObject} from "cloudflare:workers";
import {Emision} from "./emision.js";
import {sesion} from "./personas.js";
import {sitios, s3} from "./sitios.js";

const UNO = 25e6, AL_DIA = 15, CADA_UNO = 60, TROZO = 19e5, F = /^(\d{8})-(\d{6})_(3|4|5|as|mf)_(\d{1,3})_(\d{1,12})(?:_(\d{1,5}))?\.mp4$/, seg = () => Math.floor(Date.now() / 1000);

// Qué video es el de una jugada. Con el segundo de la partida en el nombre (app 16) no hay duda. Sin él, el de la misma clase más cercano: del inicio de la partida al 0:00 del reloj pasan unos 4 minutos.
const elige = (j, l) => {
  if (j.c === "as") return l.filter(v => v.c === "as").at(-1)?.k || 0; if (!["3", "4", "5", "su", "mf", "mb"].includes(j.c)) return 0; const fin = Math.max(j.t, ...j.x.k.map(q => q[1])), cl = j.c === "su" ? "as" : j.c === "mb" ? "mf" : j.c;
  return l.map(v => { const s = /_\d+_\d+_(\d+)\.mp4$/.exec(v.f); return s ? [+s[1] >= j.t - 8 && +s[1] <= fin + 25 ? Math.abs(s[1] - fin) : 1e9, v.k] : [v.c === cl && j.at ? Math.abs(v.cu - j.at - fin - 250) : 1e9, v.k]; }).filter(q => q[0] < 200).sort((a, b) => a[0] - b[0])[0]?.[1] || 0;
};

export class Videos extends Emision {
  constructor(ctx, env) { super(ctx, env); const q = ctx.storage.sql; q.exec("CREATE TABLE IF NOT EXISTS videos (k INTEGER PRIMARY KEY AUTOINCREMENT, m INTEGER NOT NULL, id INTEGER NOT NULL, c TEXT NOT NULL, h INTEGER NOT NULL, f TEXT NOT NULL, cu INTEGER NOT NULL, tam INTEGER NOT NULL, at INTEGER NOT NULL, ok INTEGER NOT NULL DEFAULT 0, UNIQUE (id, f))"); q.exec("CREATE INDEX IF NOT EXISTS videos_m ON videos (m, id)"); for (const c of ["s", "ver"]) if (!q.exec("PRAGMA table_info(videos)").toArray().some(x => x.name === c)) q.exec(`ALTER TABLE videos ADD COLUMN ${c} TEXT NOT NULL DEFAULT ''`); q.exec("CREATE TABLE IF NOT EXISTS porborrar (k INTEGER NOT NULL, s TEXT NOT NULL, ver TEXT NOT NULL, van INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (k, s))"); q.exec("CREATE TABLE IF NOT EXISTS pares (k INTEGER PRIMARY KEY, es INTEGER NOT NULL)"); q.exec("CREATE TABLE IF NOT EXISTS vistas (k INTEGER PRIMARY KEY, n INTEGER NOT NULL)"); this.viz = new Map(); }
  // Vistas de un video: las de español e inglés se suman en la de inglés. No cuentan las del dueño, y cada conexión cuenta una vez al día por video. La conexión solo se mira en memoria: no se guarda.
  vistas(k) { return this.q("SELECT n FROM vistas WHERE k = ?", k)[0]?.n || 0; }
  vista(k, ip, yo) {
    if (!Number.isInteger(k)) return null; k = this.q("SELECT k FROM pares WHERE es = ?", k)[0]?.k || k; const x = this.q("SELECT id FROM videos WHERE k = ? AND ok = 1", k)[0]; if (!x) return null;
    const d = Math.floor(Date.now() / 864e5); if (this.vizD !== d) { this.vizD = d; this.viz.clear(); } const s = this.viz.get(ip) || new Set();
    if (x.id !== yo && ip && !s.has(k) && s.size < 80 && this.viz.size < 20000) { s.add(k); this.viz.set(ip, s); this.q("INSERT INTO vistas VALUES (?, 1) ON CONFLICT(k) DO UPDATE SET n = n + 1", k); this.jugC = null; }
    return {k, n: this.vistas(k)};
  }
  // La misma jugada narrada en español va en otra fila, con ok = 2, atada a la de inglés en «pares».
  par(k) { return this.q("SELECT es FROM pares WHERE k = ?", k)[0]?.es || 0; }
  fv(x) { return {k: x.k, es: this.par(x.k), m: x.m, id: x.id, n: this.apodo(x.id), c: x.c, h: x.h, cu: x.cu, tam: x.tam, f: x.f, vi: this.vistas(x.k)}; }
  // Aparta el sitio. Devuelve {k, fuera: [los que hay que borrar]} o {error}.
  videoAbre(id, f, cu, tam, no, solo, pc, de) {   // solo: el dueño elige el sitio, para probarlo
    const x = F.exec(f); if (de) { if (!this.q("SELECT 1 FROM videos WHERE k = ? AND id = ? AND ok = 1", de, id).length) return {error: "datos"}; f += "~es"; } if (!x || !+x[5] || !this.persona(id)) return {error: "datos"}; if (this.callado(id)) return {error: "callado"};
    const ya = this.q("SELECT k, ok FROM videos WHERE id = ? AND f = ?", id, f)[0]; if (ya?.ok) return {k: ya.k, ya: 1};
    if (!pc && this.q("SELECT COUNT(*) AS n FROM videos WHERE id = ? AND at > ? AND ok = 1", id, seg() - 86400)[0].n >= AL_DIA) return {error: "muchos"};
    const fuera = [], echa = l => { for (const y of l) fuera.push(...this.saca(y)); };
    if (!pc && !this.conTodo?.(id)) echa(this.q("SELECT k, s, ver FROM videos WHERE id = ? AND ok = 1 ORDER BY k DESC LIMIT -1 OFFSET ?", id, CADA_UNO - 1)); echa(this.q("SELECT k, s, ver FROM videos WHERE ok = 0 AND at < ?", seg() - 3600));
    const L = sitios(this.env).filter(x => x[0] !== no && (!solo || this.nivel(id) < 2 || x[0] === solo)), usa = new Map(this.q("SELECT s, SUM(tam) AS n FROM videos GROUP BY s").map(y => [y.s, y.n])), queda = x => x[1] - (usa.get(x[0]) || 0) - tam; let S = L.filter(x => queda(x) >= 0).sort((a, b) => queda(b) - queda(a))[0];
    // Todo lleno: se hace sitio donde esté el video más viejo. Primero salen los de quien está gratis; los de suscriptores, solo si no queda otra cosa.
    if (!S) { const v = this.q("SELECT s FROM videos ORDER BY k").find(y => L.some(x => x[0] === y.s)); S = L.find(x => x[0] === v?.s); if (!S) return {error: "peso"}; let q = queda(S); const con = new Map(), paga = i => { if (!con.has(i)) con.set(i, this.conTodo?.(i) ? 1 : 0); return con.get(i); }; for (const y of this.q("SELECT k, s, ver, tam, id FROM videos WHERE s = ? ORDER BY k LIMIT 3000", S[0]).sort((a, b) => paga(a.id) - paga(b.id) || a.k - b.k)) { if (q >= 0) break; if (y.k === de) continue; q += y.tam; echa([y]); } if (q < 0) return {error: "peso"}; }
    const a = seg(), t = Number.isInteger(cu) && Math.abs(a - cu) < 90 * 86400 ? cu : a; echa(this.q("SELECT k, s, ver FROM videos WHERE id = ? AND f = ?", id, f));
    this.q("INSERT INTO videos (m, id, c, h, f, cu, tam, at, s) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", +x[5], id, x[3], +x[4], f, t, tam, a, S[0]);
    return {k: this.q("SELECT k FROM videos WHERE id = ? AND f = ?", id, f)[0].k, s: S[0], fuera};
  }
  // Lo que no se pudo borrar fuera se guarda y se intenta otra vez con la siguiente subida.
  videoPend(l) { for (const [k, s, ver] of l) this.q("INSERT INTO porborrar (k, s, ver) VALUES (?, ?, ?) ON CONFLICT(k, s) DO UPDATE SET van = van + 1", k, s, ver); this.q("DELETE FROM porborrar WHERE van > 30"); }
  videoPorBorrar() { const l = this.q("SELECT k, s, ver, van FROM porborrar ORDER BY van LIMIT 5"); return l.map(x => [x.k, x.s, x.ver]); }
  videoBorrado(l) { for (const [k, s] of l) this.q("DELETE FROM porborrar WHERE k = ? AND s = ?", k, s); }
  videoListo(k, ver, de) { this.q("UPDATE videos SET ok = ?, ver = ? WHERE k = ?", de ? 2 : 1, ver || "", k); if (de) this.q("INSERT INTO pares VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET es = excluded.es", de, k); this.jugC = null; }
  // Borra un video de la lista, con su pareja en español. Devuelve [k, sitio, versión] de cada uno.
  saca(x) { const o = [], e = this.par(x.k); for (const y of [x, ...(e ? this.q("SELECT k, s, ver FROM videos WHERE k = ?", e) : [])]) { this.q("DELETE FROM videos WHERE k = ?", y.k); this.q("DELETE FROM pares WHERE k = ? OR es = ?", y.k, y.k); this.q("DELETE FROM vistas WHERE k = ?", y.k); o.push([y.k, y.s, y.ver]); } return o; }
  videoDonde(k) { return this.q("SELECT s FROM videos WHERE k = ? AND ok >= 1", k)[0]?.s ?? null; }
  videoQuita(yo, k) { const x = this.q("SELECT k, id, s, ver FROM videos WHERE k = ?", k)[0]; if (!x || x.id !== yo && !this.nivel(yo)) return null; this.jugC = null; return this.saca(x); }
  nojugK() { return new Set(this.q("SELECT k FROM nojug WHERE k > 0").map(x => x.k)); }
  videosDe(m, no) { const s = new Set(no), N = this.nojugK(); return this.q("SELECT * FROM videos WHERE m = ? AND ok = 1 ORDER BY cu LIMIT 60", m).filter(x => !s.has(x.id) && !N.has(x.k)).map(x => this.fv(x)); }
  videosMios(id) { return this.q("SELECT * FROM videos WHERE id = ? AND ok = 1 ORDER BY k DESC LIMIT 400", id).map(x => this.fv(x)); }
  // «Mis grabaciones»: todos mis videos, del último que se subió al primero, cada uno con los datos de su jugada (la misma forma que en las listas).
  misJugadas(id) {
    const J = new Map(); for (const x of this.q("SELECT j.* FROM jugadas j WHERE j.id = ? AND j.m IN (SELECT m FROM videos WHERE id = ? AND ok = 1) ORDER BY j.v", id, id)) { const f = this.fila(x); if (f.ve) J.set(f.ve, f); }
    const N = this.nojugK(); return this.q("SELECT * FROM videos WHERE id = ? AND ok = 1 ORDER BY k DESC LIMIT 400", id).filter(x => !N.has(x.k)).map(x => ({...J.get(x.k) || {j: "", m: x.m, id, n: this.apodo(id), t: 0, c: x.c, at: x.cu, h: x.h, g: 0, x: {k: []}, f: 0, co: 0, ve: x.k, es: this.par(x.k), vi: this.vistas(x.k)}, su: x.at}));
  }
  // Cada jugada lleva su video, si lo hay (ver elige).
  fila(x) { const r = super.fila(x), k = elige(r, this.q("SELECT k, c, cu, f FROM videos WHERE m = ? AND id = ? AND ok = 1 AND k NOT IN (SELECT k FROM nojug)", x.m, x.id)); return k ? {...r, ve: k, es: this.par(k), vi: this.vistas(k)} : r; }
}

export class Clips extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS trozos (k INTEGER NOT NULL, i INTEGER NOT NULL, b BLOB NOT NULL, PRIMARY KEY (k, i))"); }
  pon(k, b) { const q = this.ctx.storage.sql; this.ctx.storage.transactionSync(() => { q.exec("DELETE FROM trozos WHERE k = ?", k); for (let i = 0, d = 0; d < b.byteLength; i++, d += TROZO) q.exec("INSERT INTO trozos VALUES (?, ?, ?)", k, i, b.slice(d, d + TROZO)); }); }
  da(k) { const l = this.ctx.storage.sql.exec("SELECT b FROM trozos WHERE k = ? ORDER BY i", k).toArray().map(x => new Uint8Array(x.b)); if (!l.length) return null; const o = new Uint8Array(l.reduce((a, x) => a + x.length, 0)); let d = 0; for (const x of l) { o.set(x, d); d += x.length; } return o.buffer; }
  quita(l) { for (const k of l) this.ctx.storage.sql.exec("DELETE FROM trozos WHERE k = ?", k); }
}

const cajon = (env, k) => env.CLIPS.get(env.CLIPS.idFromName("v" + k % 16));
const borra = async (env, lista, l) => { const mal = [], bien = [], c = globalThis.caches?.default, g = new Map(); for (const [k, s, ver] of l) { await c?.delete(`https://miescuadra.com/api/video/${k}.mp4`); if (s) { const r = await s3(env, s, "DELETE", k, null, ver).catch(e => console.error(e)); (r?.ok || r?.status === 404 ? bien : mal).push([k, s, ver]); } else g.set(k % 16, [...(g.get(k % 16) || []), k]); } for (const [i, x] of g) await env.CLIPS.get(env.CLIPS.idFromName("v" + i)).quita(x); if (mal.length) await lista.videoPend(mal); if (bien.length) await lista.videoBorrado(bien); };
const lee = async (env, lista, k) => { const s = await lista.videoDonde(k); if (s === null) return null; if (!s) return cajon(env, k).da(k); const r = await s3(env, s, "GET", k); if (r.status === 404) return null; if (!r.ok) throw Error(`video ${s} ${r.status}`); return r.arrayBuffer(); };
const pon = async (env, s, k, b) => { if (!s) { await cajon(env, k).pon(k, b); return ""; } const r = await s3(env, s, "PUT", k, b); if (!r.ok) throw Error(`subir ${s} ${r.status} ${(await r.text()).slice(0, 200)}`); return r.headers.get("x-amz-version-id") || ""; };
export async function videos(req, u, env, lista, da, propio, afuera) {
  const s = u.searchParams;
  if (u.pathname === "/api/videos") { if (s.has("mios")) { const yo = await sesion(req, lista); return yo ? da({l: s.get("mios") === "2" ? await lista.misJugadas(yo) : await lista.videosMios(yo)}) : da({error: "sesion"}, 401); } const m = +s.get("m"); return Number.isInteger(m) && m > 0 && m < 1e12 ? da({l: await lista.videosDe(m, await afuera())}) : da({error: "datos"}, 400); }
  const v = /^\/api\/video\/([1-9]\d{0,9})\.mp4$/.exec(u.pathname);
  if (v) {
    // Del cajón se lee una sola vez; después sale de la copia más cercana a quien mira. La copia dura una hora.
    if (req.method !== "GET" && req.method !== "HEAD") return da({error: "metodo"}, 405); const k = +v[1], c = globalThis.caches?.default, url = `https://miescuadra.com/api/video/${k}.mp4`, ran = req.headers.get("Range"), ped = new Request(url, ran ? {headers: {Range: ran}} : {}); const ya = await c?.match(ped); if (ya) return ya;
    const b = await lee(env, lista, k); if (!b) return da({error: "no existe"}, 404); const h = {"Content-Type": "video/mp4", "Content-Length": String(b.byteLength), "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff"}; await c?.put(url, new Response(b, {headers: h}));
    const r = /^bytes=(\d*)-(\d*)$/.exec(ran || ""); if (!r || !r[1] && !r[2]) return new Response(b, {headers: h}); const n = b.byteLength, a = r[1] ? +r[1] : Math.max(0, n - +r[2]), z = r[1] && r[2] ? Math.min(+r[2], n - 1) : n - 1; if (a > z) return new Response(null, {status: 416, headers: {"Content-Range": `bytes */${n}`}});
    return new Response(b.slice(a, z + 1), {status: 206, headers: {...h, "Content-Length": String(z - a + 1), "Content-Range": `bytes ${a}-${z}/${n}`}});
  }
  // La PC que graba las repeticiones (ver grabadora.js) sube con su propia llave, en nombre de quien hizo la jugada.
  const pc = s.has("pc") ? Math.floor(+s.get("pc")) : 0; if (pc ? req.method !== "POST" || !await lista.pcVale(req.headers.get("X-PC") || "") : req.method !== "POST" || !propio) return da({error: "origen"}, 403); if (pc && !await lista.pcPuede(pc, await afuera())) return da({error: "permiso"}, 403);
  if (pc && s.has("x")) { const x = await lista.pcQuita(Math.floor(+s.get("x")), pc); if (!x) return da({error: "permiso"}, 403); await borra(env, lista, x); return da({vale: 1}); }   // para hacer uno de nuevo, solo los suyos
  const yo = pc || await sesion(req, lista); if (!yo) return da({error: "sesion"}, 401);
  if (s.has("x") && !pc) { const k = +s.get("x"), x = Number.isInteger(k) && await lista.videoQuita(yo, k); if (!x) return da({error: "permiso"}, 403); await borra(env, lista, x); return da({vale: 1}); }
  const t = +(req.headers.get("Content-Length") || 0); if (!(t > 2e4 && t <= UNO)) return da({error: "peso"}, 413); if (!F.test(s.get("f") || "")) return da({error: "datos"}, 400);
  const b = await req.arrayBuffer(), y = new Uint8Array(b, 0, 12); if (b.byteLength > UNO || String.fromCharCode(...y.slice(4, 8)) !== "ftyp") return da({error: "datos"}, 400);
  // Si el sitio de fuera falla, se prueba una vez en otro.
  let no, mal = ""; const de = pc ? Math.floor(+s.get("de")) || 0 : 0, solo = s.get("sitio") || ""; for (let i = 0; i < 2; i++) {
    const r = await lista.videoAbre(yo, s.get("f"), Math.floor(+s.get("cu")), b.byteLength, no, solo, !!pc, de); if (r.error) return da(mal ? {...r, mal} : r, 409); if (r.ya) return da({k: r.k}); if (r.fuera.length) await borra(env, lista, r.fuera);
    try { await lista.videoListo(r.k, await pon(env, r.s, r.k, b), de); const p = r.s && await lista.videoPorBorrar(); if (p?.length) await borra(env, lista, p); if (pc) await lista.pcMio(r.k, de || s.has("re") ? 0 : pc); return da({k: r.k}, 201); } catch (e) { console.error(e); no = r.s; if (solo && await lista.nivel(yo) > 1) mal = String(e.message).slice(0, 300); }
  }
  return da({error: "sitio"}, 503);
}
