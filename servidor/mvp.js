// El MVP y los destacados de una partida, los mismos que enseña Dota al terminar. Salen del archivo .meta de Valve (dota_match_metadata.proto, campo mvp_data).
// GET /api/mvp?m=partida&c=cluster&s=sal → {l: [[puesto del jugador, [[medalla, cantidad], …]], …]}, el MVP primero. {} si todavía no está. El cluster y la sal los da OpenDota.
import {decompress} from "./fzstd.js";
import {Visitas} from "./visitas.js";
const seg = () => Math.floor(Date.now() / 1000);

function campos(b) {
  let i = 0; const o = [], D = new DataView(b.buffer, b.byteOffset, b.byteLength), v = () => { let r = 0, m = 1, c; do { if (i >= b.length) throw Error("corto"); c = b[i++]; r += (c & 127) * m; m *= 128; } while (c > 127); return r; };
  while (i < b.length) {
    const t = v(), n = Math.floor(t / 8), w = t & 7; let x = 0;
    if (w === 0) x = v(); else if (w === 1) i += 8; else if (w === 5) { x = D.getFloat32(i, true); i += 4; } else if (w === 2) { const l = v(); if (i + l > b.length) throw Error("largo"); x = b.subarray(i, i += l); } else throw Error("tipo");
    o.push([n, x]);
  } return o;
}
const los = (b, n) => b ? campos(b).filter(x => x[0] === n).map(x => x[1]) : [];
export function leeMvp(z, m) {
  const b = decompress(z); if (los(b, 2)[0] !== m) throw Error("otra partida");
  return los(los(los(b, 3)[0], 9)[0], 1).slice(0, 5).map(d => [los(d, 1)[0] ?? 0, los(d, 2).slice(0, 6).map(a => [los(a, 1)[0] ?? 1, Math.round(los(a, 2)[0] ?? 0)])]);
}

export class Mvp extends Visitas {
  constructor(ctx, env) { super(ctx, env); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS mvp (m INTEGER PRIMARY KEY, d TEXT NOT NULL, at INTEGER NOT NULL)"); this.mvpNo = new Map(); this.mvpVa = new Map(); this.mvpN = [0, 0]; }
  async mvp(m, c, s) {
    const ent = (x, a) => Number.isInteger(x) && x > 0 && x < a; if (!ent(m, 1e12)) return {}; const ya = this.q("SELECT d FROM mvp WHERE m = ?", m)[0]; if (ya) return {l: JSON.parse(ya.d)};
    if (!ent(c, 1000) || !ent(s, 4294967296)) return {}; const k = `${c}/${m}_${s}`; if (this.mvpNo.get(k) > seg()) return {}; if (this.mvpVa.has(k)) return this.mvpVa.get(k);
    const h = Math.floor(seg() / 3600); if (this.mvpN[0] !== h) this.mvpN = [h, 0]; if (++this.mvpN[1] > 600) return {};   // tope por hora
    const p = (async () => {
      try {
        const r = await fetch(`http://replay${c}.valve.net/570/${m}_${s}.meta.bz2`, {signal: AbortSignal.timeout(12000)}); if (!r.ok) throw Error("valve " + r.status); const z = new Uint8Array(await r.arrayBuffer()); if (z.length > 8e5) throw Error("peso");
        const l = leeMvp(z, m); this.q("INSERT OR REPLACE INTO mvp VALUES (?, ?, ?)", m, JSON.stringify(l), seg()); if (Math.random() < .02) this.q("DELETE FROM mvp WHERE at < (SELECT at FROM mvp ORDER BY at DESC LIMIT 1 OFFSET 20000)"); return {l};
      } catch (e) { console.error("mvp", k, e.message); if (this.mvpNo.size > 2000) this.mvpNo.clear(); this.mvpNo.set(k, seg() + 120); return {}; } finally { this.mvpVa.delete(k); }
    })(); this.mvpVa.set(k, p); return p;
  }
}
