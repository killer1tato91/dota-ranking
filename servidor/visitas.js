// Cuánta gente abre la página cada día. Solo números: el día, el país y si vino de TikTok. No se guarda la IP ni nada de quién es.
// POST /api/visita {k: "ve" | "pulsa", n: 1 si es la primera vez, d: "tt" | "otro"}. Lo ve solo el dueño, en Administración.
import {Grabadora} from "./grabadora.js";
import {ACCIONES} from "./sala.js";
const dia = (t = Date.now()) => new Date(t).toLocaleDateString("en-CA", {timeZone: "America/New_York"});

export class Visitas extends Grabadora {
  constructor(ctx, env) { super(ctx, env); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS visitas (d TEXT NOT NULL, p TEXT NOT NULL, o TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, nue INTEGER NOT NULL DEFAULT 0, pul INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (d, p, o))"); this.vip = new Map(); }
  visita(o, ip, pais) {
    // Tope por conexión y día, solo en memoria, para que nadie infle el número.
    const d = dia(); if (this.vipD !== d) { this.vipD = d; this.vip.clear(); } const v = (this.vip.get(ip) || 0) + 1; if (v > 12 || this.vip.size > 20000) return; this.vip.set(ip, v);
    const p = /^[A-Z]{2}$/.test(pais) ? pais : "??", de = o.d === "tt" ? "tt" : "otro", pul = o.k === "pulsa" ? 1 : 0;
    this.q("INSERT INTO visitas VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(d, p, o) DO UPDATE SET n = n + excluded.n, nue = nue + excluded.nue, pul = pul + excluded.pul", d, p, de, pul ? 0 : 1, !pul && o.n ? 1 : 0, pul);
    if (Math.random() < .01) this.q("DELETE FROM visitas WHERE d < ?", dia(Date.now() - 180 * 864e5));
  }
  cuentaVisitas() {
    const de = dia(Date.now() - 13 * 864e5), en = new Map(); for (const x of this.q("SELECT entrada FROM personas")) { const t = JSON.parse(x.entrada || "{}")?.at; if (t) { const k = dia(t); en.set(k, (en.get(k) || 0) + 1); } }
    const l = this.q("SELECT d, SUM(n) AS n, SUM(nue) AS nue, SUM(CASE WHEN o = 'tt' THEN n ELSE 0 END) AS tt, SUM(pul) AS pul FROM visitas WHERE d >= ? GROUP BY d", de), m = new Map(l.map(x => [x.d, x])); const r = [];
    for (let i = 0; i < 14; i++) { const k = dia(Date.now() - i * 864e5), x = m.get(k); if (x || en.get(k)) r.push([k, x?.n || 0, x?.nue || 0, x?.tt || 0, x?.pul || 0, en.get(k) || 0]); }
    return {l: r, p: this.q("SELECT p, SUM(n) AS n FROM visitas WHERE d >= ? GROUP BY p HAVING SUM(n) > 0 ORDER BY n DESC LIMIT 8", de).map(x => [x.p, x.n])};
  }
}
ACCIONES.vis = function (w, s) { if (this.nivel(s.id) < 3) return this.da(w, {k: "err", t: "permiso"}); this.da(w, {k: "vis", ...this.cuentaVisitas()}); };
