// The International: si se está jugando ahora y cuáles son los videos del más reciente.
// GET /api/international → {vivo, nombre, ano, videos: [[id, título]]}. Solo consulta cuando alguien entra, y como mucho cada 15 minutos.
import {Ranking} from "./ranking.js";

const TI = /^The International (20\d\d)$/, CANALES = ["UC1YCxISkweN5vLsOJ0zElZQ", "UC7VWLs_Ivccq22rM2_xo0Rg", "UCHAC5HnIwXrS2N3WCVQNTiA"];
const limpio = s => s.replace(/&(amp|quot|lt|gt|#39);/g, (_, x) => ({amp: "&", quot: '"', lt: "<", gt: ">", "#39": "'"})[x]);

export class Internacional extends Ranking {
  lee(k, d) { const x = this.ctx.storage.sql.exec("SELECT v FROM cosas WHERE k = ?", k).toArray()[0]; return x ? JSON.parse(x.v) : d; }
  pone(k, v) { this.ctx.storage.sql.exec("INSERT INTO cosas VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", k, JSON.stringify(v)); }
  async pide(p) {
    this.gastado(1);
    const r = await fetch((this.env.OPENDOTA || "https://api.opendota.com/api/") + p + (this.env.OPENDOTA_KEY ? "?api_key=" + this.env.OPENDOTA_KEY : ""), {signal: AbortSignal.timeout(12000)});
    if (!r.ok) throw Error(p + " " + r.status);
    return r.json();
  }
  // Se juega si hay una partida del torneo ahora, o si terminó una hace menos de 3 horas (descanso entre series).
  async mira(ti) {
    const a = Date.now() / 1000, ligas = this.lee("ligas", {});
    const [viva, hechas] = await Promise.all([this.pide("live"), this.pide("proMatches")]);
    const ids = [...new Set(viva.filter(m => m.league_id > 0 && m.last_update_time > a - 1800).map(m => m.league_id))];
    for (const id of ids.filter(i => !(i in ligas)).slice(0, 4)) try { ligas[id] = String((await this.pide("leagues/" + id)).name || "").slice(0, 80); } catch (e) {}
    this.pone("ligas", Object.fromEntries(Object.entries(ligas).slice(-200)));
    const n = ids.map(i => ligas[i]).find(x => TI.test(x)) || hechas.find(m => TI.test(m.league_name) && m.start_time + m.duration > a - 10800)?.league_name || "";
    ti.vivo = !!n; if (n) ti.nombre = n;
  }
  async videos(ti) {
    const l = new Map((ti.videos || []).map(v => [v[0], v]));
    for (const c of CANALES) {
      const r = await fetch((this.env.YOUTUBE || "https://www.youtube.com/") + "feeds/videos.xml?channel_id=" + c, {signal: AbortSignal.timeout(12000)}).catch(() => null);
      if (!r?.ok) continue;
      for (const m of (await r.text()).matchAll(/<entry>[\s\S]*?<yt:videoId>([\w-]{11})<\/yt:videoId>[\s\S]*?<title>([^<]{1,200})<\/title>/g)) {
        const t = limpio(m[2]), y = +(/The International (20\d\d)/i.exec(t)?.[1] || 0);
        if (y && !/qualif|clasificatori|road to/i.test(t) && /best|top[- ]?\d|highlight|mejores|gran final|jugadas/i.test(t)) l.set(m[1], [m[1], t, y]);
      }
    }
    const y = Math.max(0, ...[...l.values()].map(v => v[2]));
    ti.videos = [...l.values()].filter(v => v[2] === y).slice(-20); ti.ano = y;
  }
  async international() {
    const ti = this.ti ||= this.lee("ti", {vivo: false, nombre: "", ano: 0, videos: [], a: 0, b: 0}), a = Date.now();
    if (a - ti.a > 9e5 || a - ti.b > 432e5) await (this.mirando ||= (async () => {
      try {
        if (a - ti.a > 9e5) { ti.a = a; try { await this.mira(ti); } catch (e) { ti.vivo = false; console.log("international:", e.message); } }
        if (a - ti.b > 432e5) { ti.b = a; await this.videos(ti).catch(e => console.log("videos:", e.message)); }
        this.pone("ti", ti);
      } finally { this.mirando = null; }
    })());
    return {vivo: ti.vivo, nombre: ti.nombre, ano: ti.ano, videos: ti.videos.map(v => [v[0], v[1]])};
  }
}
