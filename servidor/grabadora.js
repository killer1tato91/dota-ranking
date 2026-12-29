// La PC que graba las jugadas desde las repeticiones de Dota. Pregunta qué falta, lo graba y lo sube.
// Se conecta una vez: su programa abre /#pc=<huella de su llave> y el dueño acepta. Aquí solo se guarda la huella, no la llave.
// GET /api/pc con X-PC → {l: [{m, id, n, t, c, h, g, k, z, q, at}]}, lo que falta por grabar. POST /api/pc {m, id, t} → esa no se pudo. Los videos entran por clips.js.
import {Repe} from "./repe.js";
import {ACCIONES} from "./sala.js";

const DIA = 86400, SIRVE = ["5", "4", "3", "su", "mb", "mf"], seg = () => Math.floor(Date.now() / 1000), huella = async t => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, "0")).join("");

export class Grabadora extends Repe {
  constructor(ctx, env) { super(ctx, env); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS pcno (m INTEGER NOT NULL, id INTEGER NOT NULL, t INTEGER NOT NULL, van INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (m, id, t))"); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS pcsub (k INTEGER PRIMARY KEY)"); }
  async pcVale(k) { const h = this.lee("grabadora", ""); return /^[0-9a-f]{48}$/.test(k) && !!h && await huella(k) === h; }
  // Quien se ocultó o no quiere salir en las jugadas no se graba.
  pcPuede(id, fuera) { return !!this.persona(id) && !fuera.includes(id) && !this.ocultos().includes(id) && !this.sinPeor(id); }
  // Primero las que están en «Mejores jugadas»; después las de las últimas partidas de cada uno, de la mejor a la peor.
  // con: también las que ya tienen video (para leer su pelea en la repetición, ver repe.js).
  pcFalta(fuera, con) {
    this.q("DELETE FROM pcno WHERE at < ?", seg() - 30 * DIA); const J = this.jugadas("", fuera), arriba = new Set([J.s, J.sp, ...J.l, ...J.p].filter(Boolean).map(x => x.j)), van = new Map(), o = [], pasa = new Map();
    const l = this.q("SELECT * FROM jugadas WHERE at > ? ORDER BY at DESC LIMIT 3000", seg() - 9 * DIA).filter(x => SIRVE.includes(x.c)).map(x => [arriba.has(`${x.m}.${x.id}.${x.t}`) ? 1 : 0, x]).sort((a, b) => b[0] - a[0] || b[1].at - a[1].at || b[1].v - a[1].v);
    for (const [p, x] of l) {
      if (o.length >= 80) break; if (!pasa.has(x.id)) pasa.set(x.id, this.pcPuede(x.id, fuera)); if (!pasa.get(x.id)) continue;
      const mala = x.c[0] === "m", q = `${x.m}.${x.id}.${mala}`, n = van.get(q) || 0; if (!p && n >= (mala ? 1 : 3)) continue; van.set(q, n + 1);   // por partida y persona, 3 buenas y 1 mala
      if ((this.q("SELECT van FROM pcno WHERE m = ? AND id = ? AND t = ?", x.m, x.id, x.t)[0]?.van || 0) >= 2 && !con) continue; const f = this.fila(x); if (f.ve && !con) continue;
      o.push({m: x.m, id: x.id, n: f.n, t: x.t, c: x.c, h: x.h, g: x.g, at: x.at, k: f.x.k, z: f.x.z || 0, q: f.x.q || 0, y: f.x.y || 0});
    }
    return {l: o};
  }
  pcMio(k) { this.q("INSERT OR IGNORE INTO pcsub VALUES (?)", k); }
  // Los 10 a 26 los subió la PC la primera noche, antes de llevar esta cuenta.
  pcQuita(k, id) { if (!Number.isInteger(k) || !(k >= 10 && k <= 26 || this.q("SELECT 1 FROM pcsub WHERE k = ?", k).length)) return null; this.q("DELETE FROM pcsub WHERE k = ?", k); return this.videoQuita(id, k); }
  pcNo(m, id, t) { if (![m, id, t].every(Number.isInteger)) return 0; this.q("INSERT INTO pcno VALUES (?, ?, ?, 1, ?) ON CONFLICT(m, id, t) DO UPDATE SET van = van + 1, at = excluded.at", m, id, t, seg()); return 1; }
}
Object.assign(ACCIONES, {
  // Solo el dueño conecta la PC. Conectar otra desconecta la anterior.
  pcv(w, s, d) { if (this.nivel(s.id) < 3) return this.da(w, {k: "err", t: "permiso"}); if (!/^[0-9a-f]{64}$/.test(d.p)) return; this.pone("grabadora", d.p); this.da(w, {k: "pcok"}); }
});

export async function grabadora(req, lista, da, afuera) {
  if (!await lista.pcVale(req.headers.get("X-PC") || "")) return da({error: "llave"}, 403);
  if (req.method === "GET") return da(await lista.pcFalta(await afuera()));
  if (req.method !== "POST" || +(req.headers.get("Content-Length") || 1e9) > 500) return da({error: "datos"}, 400);
  const d = await req.json().catch(() => null); return da({vale: d ? await lista.pcNo(d.m, d.id, d.t) : 0});
}
