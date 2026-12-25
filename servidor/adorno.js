// Cómo decora cada uno su perfil: fondo, héroe favorito y cartel. Los marcos y títulos son objetos y van con la moneda (ver mercado.js).
// GET /api/adornos?ids=1,2 → {id: {f, h, t, v}}. Se cambia por la sala, cada quien lo suyo. Un moderador puede quitar un cartel.
import {App} from "./app.js";
import {ACCIONES} from "./sala.js";

const GRATIS = ["noche", "bosque", "brasa", "rio"], PAGO = ["aurora", "tormenta", "oro", "abismo", "infierno", "galaxia"], MARCOS = ["real", "dragon", "vacio", "rayo"];
const limpia = t => typeof t === "string" ? t.normalize("NFC").replace(/[\p{C}\p{Zl}\p{Zp}]/gu, "").replace(/\s+/g, " ").trim().slice(0, 80) : "";

export class Adorno extends App {
  constructor(ctx, env) { super(ctx, env); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS adornos (id INTEGER PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL)"); }
  // Un fondo de suscriptor vuelve al normal cuando la suscripción termina, y regresa si la renueva.
  adorno(id) { const v = this.adorno0(id), z = this.tituloMaz?.(id); return z ? {...v || {f: "noche", h: 0, t: "", v: []}, z} : v; }
  adorno0(id) { const x = this.q("SELECT v FROM adornos WHERE id = ?", id)[0]; const s = this.susc(id); if (!x) return s ? {f: "noche", h: 0, t: "", v: [], m: "real", s: 1} : null; const v = JSON.parse(x.v); return s ? {...v, m: v.m || "real", s: 1} : {...v, m: "", f: PAGO.includes(v.f) ? "noche" : v.f}; }
  adornos(ids) { return Object.fromEntries(ids.map(id => [id, this.adorno(id)]).filter(x => x[1])); }
}

Object.assign(ACCIONES, {
  ad(w, s, d) {
    if (this.callado(s.id)) return this.da(w, {k: "err", t: "callado"});
    if (PAGO.includes(d.f) && !this.susc(s.id)) return this.da(w, {k: "err", t: "ad-sus"});
    const antes = JSON.parse(this.q("SELECT v FROM adornos WHERE id = ?", s.id)[0]?.v || "{}"), mia = (t, x) => typeof x === "string" && this.tieneG?.(s.id, t + "-" + x);   // las piezas de Gemas, en gemas.js
    const v = {x: antes.x || "", y: antes.y || "", f: [...GRATIS, ...PAGO].includes(d.f) || mia("f", d.f) ? d.f : "noche", h: Number.isInteger(d.h) && d.h > 0 && d.h < 1000 ? d.h : 0, t: limpia(d.t), m: MARCOS.includes(d.m) || mia("m", d.m) ? d.m : "", v: (Array.isArray(d.v) ? d.v : []).filter(n => Number.isInteger(n) && n > 0 && n < 1e9).slice(0, 3)};
    this.q("INSERT INTO adornos VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET v = excluded.v, at = excluded.at", s.id, JSON.stringify(v), Date.now());
    this.da(w, {k: "adr", id: s.id, v: this.adorno(s.id)});
  },
  adq(w, s, d) {
    const x = Number.isInteger(d.id) && this.q("SELECT v FROM adornos WHERE id = ?", d.id)[0]; if (!x) return;
    if (!this.nivel(s.id) || this.nivel(d.id) >= this.nivel(s.id)) return this.da(w, {k: "err", t: "permiso"});
    this.q("UPDATE adornos SET v = ? WHERE id = ?", JSON.stringify({...JSON.parse(x.v), t: ""}), d.id); this.da(w, {k: "adr", id: d.id, v: this.adorno(d.id)});
  }
});
