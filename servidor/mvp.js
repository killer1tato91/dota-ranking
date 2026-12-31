// El MVP y los destacados de una partida, los mismos que enseña Dota al terminar. Salen del archivo .meta de Valve (dota_match_metadata.proto, campo mvp_data).
// GET /api/mvp?m=partida&c=cluster&s=sal → {l: [[puesto del jugador, [[medalla, cantidad], …]], …]}, el MVP primero. {} si todavía no está. El cluster y la sal los da OpenDota.
import {leeMvp} from "./leemvp.js";
import {Visitas} from "./visitas.js";
const seg = () => Math.floor(Date.now() / 1000);

export class Mvp extends Visitas {
  constructor(ctx, env) { super(ctx, env); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS mvp (m INTEGER PRIMARY KEY, d TEXT NOT NULL, at INTEGER NOT NULL)"); this.mvpNo = new Map(); this.mvpVa = new Map(); this.mvpN = [0, 0]; }
  async mvp(m, c, s) {
    const ent = (x, a) => Number.isInteger(x) && x > 0 && x < a; if (!ent(m, 1e12)) return {}; const ya = this.q("SELECT d FROM mvp WHERE m = ?", m)[0]; if (ya) return {l: JSON.parse(ya.d)};
    if (!ent(c, 1000) || !ent(s, 4294967296)) return {}; const k = `${c}/${m}_${s}`; if (this.mvpNo.get(k) > seg()) return {}; if (this.mvpVa.has(k)) return this.mvpVa.get(k);
    const h = Math.floor(seg() / 3600); if (this.mvpN[0] !== h) this.mvpN = [h, 0]; if (++this.mvpN[1] > 600) return {};   // tope por hora
    const p = (async () => {
      try {
        const r = await fetch(`http://replay${c}.valve.net/570/${m}_${s}.meta.bz2`, {signal: AbortSignal.timeout(12000)}); if (!r.ok) throw Error("valve " + r.status); const z = new Uint8Array(await r.arrayBuffer()); if (z.length > 8e5) throw Error("peso");
        const l = leeMvp(z, m); this.q("INSERT OR REPLACE INTO mvp VALUES (?, ?, ?)", m, JSON.stringify(l), seg()); this.cuentaMvp?.(m, l); if (Math.random() < .02) this.q("DELETE FROM mvp WHERE at < (SELECT at FROM mvp ORDER BY at DESC LIMIT 1 OFFSET 20000)"); return {l};
      } catch (e) { console.error("mvp", k, e.message); if (this.mvpNo.size > 2000) this.mvpNo.clear(); this.mvpNo.set(k, seg() + 120); return {}; } finally { this.mvpVa.delete(k); }
    })(); this.mvpVa.set(k, p); return p;
  }
}
