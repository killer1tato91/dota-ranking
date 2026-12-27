// Los videos de las jugadas. Se graban en la PC de cada quien y solo llegan aquí si los publica o si dejó puesto que se publiquen solos.
// POST /api/video?f=archivo (con sesión, cuerpo mp4) → {k}. POST /api/video?x=k → lo quita. GET /api/video/k.mp4 → el video.
// GET /api/videos?m=partida → los de esa partida. GET /api/videos?mios=1 → los míos.
// Se guardan en 16 cajones y, al pasar de 4 GB en total, se van borrando los más viejos.
import {DurableObject} from "cloudflare:workers";
import {Emision} from "./emision.js";
import {sesion} from "./personas.js";

const TOPE = 4e9, UNO = 25e6, AL_DIA = 15, CADA_UNO = 60, TROZO = 19e5, F = /^(\d{8})-(\d{6})_(3|4|5|as|mf)_(\d{1,3})_(\d{1,12})\.mp4$/, seg = () => Math.floor(Date.now() / 1000);

export class Videos extends Emision {
  constructor(ctx, env) { super(ctx, env); const q = ctx.storage.sql; q.exec("CREATE TABLE IF NOT EXISTS videos (k INTEGER PRIMARY KEY AUTOINCREMENT, m INTEGER NOT NULL, id INTEGER NOT NULL, c TEXT NOT NULL, h INTEGER NOT NULL, f TEXT NOT NULL, cu INTEGER NOT NULL, tam INTEGER NOT NULL, at INTEGER NOT NULL, ok INTEGER NOT NULL DEFAULT 0, UNIQUE (id, f))"); q.exec("CREATE INDEX IF NOT EXISTS videos_m ON videos (m, id)"); }
  fv(x) { return {k: x.k, m: x.m, id: x.id, n: this.apodo(x.id), c: x.c, h: x.h, cu: x.cu, tam: x.tam, f: x.f}; }
  // Aparta el sitio. Devuelve {k, fuera: [los que hay que borrar]} o {error}.
  videoAbre(id, f, cu, tam) {
    const x = F.exec(f); if (!x || !+x[5] || !this.persona(id)) return {error: "datos"}; if (this.callado(id)) return {error: "callado"};
    const ya = this.q("SELECT k, ok FROM videos WHERE id = ? AND f = ?", id, f)[0]; if (ya?.ok) return {k: ya.k, ya: 1};
    if (this.q("SELECT COUNT(*) AS n FROM videos WHERE id = ? AND at > ? AND ok = 1", id, seg() - 86400)[0].n >= AL_DIA) return {error: "muchos"};
    const fuera = this.q("SELECT k FROM videos WHERE id = ? AND ok = 1 ORDER BY k DESC LIMIT -1 OFFSET ?", id, CADA_UNO - 1).map(y => y.k); for (const y of this.q("SELECT k FROM videos WHERE ok = 0 AND at < ?", seg() - 3600)) fuera.push(y.k);
    let hay = this.q("SELECT COALESCE(SUM(tam), 0) AS n FROM videos")[0].n + tam; if (hay > TOPE) for (const y of this.q("SELECT k, tam FROM videos ORDER BY k LIMIT 200")) { if (hay <= TOPE) break; hay -= y.tam; if (!fuera.includes(y.k)) fuera.push(y.k); }
    for (const k of fuera) this.q("DELETE FROM videos WHERE k = ?", k); const a = seg(), t = Number.isInteger(cu) && Math.abs(a - cu) < 90 * 86400 ? cu : a;
    if (ya) this.q("UPDATE videos SET tam = ?, at = ? WHERE k = ?", tam, a, ya.k); else this.q("INSERT INTO videos (m, id, c, h, f, cu, tam, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", +x[5], id, x[3], +x[4], f, t, tam, a);
    return {k: this.q("SELECT k FROM videos WHERE id = ? AND f = ?", id, f)[0].k, fuera};
  }
  videoListo(k) { this.q("UPDATE videos SET ok = 1 WHERE k = ?", k); this.jugC = null; }
  videoQuita(yo, k) { const x = this.q("SELECT id FROM videos WHERE k = ?", k)[0]; if (!x || x.id !== yo && !this.nivel(yo)) return 0; this.q("DELETE FROM videos WHERE k = ?", k); this.jugC = null; return 1; }
  videosDe(m, no) { const s = new Set(no); return this.q("SELECT * FROM videos WHERE m = ? AND ok = 1 ORDER BY cu LIMIT 60", m).filter(x => !s.has(x.id)).map(x => this.fv(x)); }
  videosMios(id) { return this.q("SELECT * FROM videos WHERE id = ? AND ok = 1 ORDER BY k DESC LIMIT 60", id).map(x => this.fv(x)); }
  // Cada jugada lleva su video, si lo hay: el de la misma clase más cercano en el tiempo.
  fila(x) { const r = super.fila(x), l = this.q("SELECT k, cu FROM videos WHERE m = ? AND id = ? AND c = ? AND ok = 1", x.m, x.id, x.c).map(y => [Math.abs(y.cu - x.at - x.t - 90), y.k]).sort((a, b) => a[0] - b[0])[0]; return l && l[0] < 900 ? {...r, ve: l[1]} : r; }
}

export class Clips extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS trozos (k INTEGER NOT NULL, i INTEGER NOT NULL, b BLOB NOT NULL, PRIMARY KEY (k, i))"); }
  pon(k, b) { const q = this.ctx.storage.sql; this.ctx.storage.transactionSync(() => { q.exec("DELETE FROM trozos WHERE k = ?", k); for (let i = 0, d = 0; d < b.byteLength; i++, d += TROZO) q.exec("INSERT INTO trozos VALUES (?, ?, ?)", k, i, b.slice(d, d + TROZO)); }); }
  da(k) { const l = this.ctx.storage.sql.exec("SELECT b FROM trozos WHERE k = ? ORDER BY i", k).toArray().map(x => new Uint8Array(x.b)); if (!l.length) return null; const o = new Uint8Array(l.reduce((a, x) => a + x.length, 0)); let d = 0; for (const x of l) { o.set(x, d); d += x.length; } return o.buffer; }
  quita(l) { for (const k of l) this.ctx.storage.sql.exec("DELETE FROM trozos WHERE k = ?", k); }
}

const cajon = (env, k) => env.CLIPS.get(env.CLIPS.idFromName("v" + k % 16));
const borra = async (env, l) => { const c = globalThis.caches?.default, g = new Map(); for (const k of l) { g.set(k % 16, [...(g.get(k % 16) || []), k]); await c?.delete(`https://miescuadra.com/api/video/${k}.mp4`); } for (const [i, x] of g) await env.CLIPS.get(env.CLIPS.idFromName("v" + i)).quita(x); };
export async function videos(req, u, env, lista, da, propio, afuera) {
  const s = u.searchParams;
  if (u.pathname === "/api/videos") { if (s.has("mios")) { const yo = await sesion(req, lista); return yo ? da({l: await lista.videosMios(yo)}) : da({error: "sesion"}, 401); } const m = +s.get("m"); return Number.isInteger(m) && m > 0 && m < 1e12 ? da({l: await lista.videosDe(m, await afuera())}) : da({error: "datos"}, 400); }
  const v = /^\/api\/video\/([1-9]\d{0,9})\.mp4$/.exec(u.pathname);
  if (v) {
    // Del cajón se lee una sola vez; después sale de la copia más cercana a quien mira. La copia dura una hora.
    if (req.method !== "GET" && req.method !== "HEAD") return da({error: "metodo"}, 405); const k = +v[1], c = globalThis.caches?.default, url = `https://miescuadra.com/api/video/${k}.mp4`, ran = req.headers.get("Range"), ped = new Request(url, ran ? {headers: {Range: ran}} : {}); const ya = await c?.match(ped); if (ya) return ya;
    const b = await cajon(env, k).da(k); if (!b) return da({error: "no existe"}, 404); const h = {"Content-Type": "video/mp4", "Content-Length": String(b.byteLength), "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff"}; await c?.put(url, new Response(b, {headers: h}));
    const r = /^bytes=(\d*)-(\d*)$/.exec(ran || ""); if (!r || !r[1] && !r[2]) return new Response(b, {headers: h}); const n = b.byteLength, a = r[1] ? +r[1] : Math.max(0, n - +r[2]), z = r[1] && r[2] ? Math.min(+r[2], n - 1) : n - 1; if (a > z) return new Response(null, {status: 416, headers: {"Content-Range": `bytes */${n}`}});
    return new Response(b.slice(a, z + 1), {status: 206, headers: {...h, "Content-Length": String(z - a + 1), "Content-Range": `bytes ${a}-${z}/${n}`}});
  }
  if (req.method !== "POST" || !propio) return da({error: "origen"}, 403); const yo = await sesion(req, lista); if (!yo) return da({error: "sesion"}, 401);
  if (s.has("x")) { const k = +s.get("x"); if (!Number.isInteger(k) || !await lista.videoQuita(yo, k)) return da({error: "permiso"}, 403); await borra(env, [k]); return da({vale: 1}); }
  const t = +(req.headers.get("Content-Length") || 0); if (!(t > 2e4 && t <= UNO)) return da({error: "peso"}, 413); if (!F.test(s.get("f") || "")) return da({error: "datos"}, 400);
  const b = await req.arrayBuffer(), y = new Uint8Array(b, 0, 12); if (b.byteLength > UNO || String.fromCharCode(...y.slice(4, 8)) !== "ftyp") return da({error: "datos"}, 400);
  const r = await lista.videoAbre(yo, s.get("f"), Math.floor(+s.get("cu")), b.byteLength); if (r.error) return da(r, 409); if (r.ya) return da({k: r.k}); if (r.fuera.length) await borra(env, r.fuera);
  await cajon(env, r.k).pon(r.k, b); await lista.videoListo(r.k); return da({k: r.k}, 201);
}
