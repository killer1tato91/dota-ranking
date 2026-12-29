// Ver la partida de un amigo desde la página, con retraso. La app de Windows de quien juega manda un solo video y aquí se reparte a los que miran.
// Solo se manda mientras alguien mira. El retraso lo pone la app (guarda el último minuto y medio) y aquí no se guarda nada.
// GET /api/vivo/pase con X-Llave → {t}, un pase de un solo uso. WS /api/vivo?t=… → la app. WS /api/ver?id=… con sesión → quien mira.
// Mensajes: texto JSON {k}, o binario: un byte de tipo (0 cabecera, 1 trozo), ocho con el segundo y el resto el video.
import {DurableObject} from "cloudflare:workers";
import {Amigos} from "./amigos.js";
import {ACCIONES} from "./sala.js";
import {sesion} from "./personas.js";

const TRANSMITE = false, MIRAN = 60, HORAS_DIA = 8, HORA = 36e5, idBien = n => Number.isInteger(n) && n > 0 && n <= 4294967295;
const da1 = (w, o) => { try { w.send(typeof o === "string" || o instanceof ArrayBuffer ? o : JSON.stringify(o)); return true; } catch (e) { return false; } };

export class Emision extends Amigos {
  constructor(ctx, env) { super(ctx, env); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS vivos (id INTEGER PRIMARY KEY, at INTEGER NOT NULL)"); this.pasesV = new Map(); }
  // Desde el 28 de diciembre de 2026 no se transmite desde la página: las partidas se ven en Dota 2. Las apps viejas piden su pase y no lo reciben.
  vivoPase(id, t) { if (!TRANSMITE) return ""; if (this.lee("gsi-" + id, null)?.t !== t) return ""; const a = Date.now(); for (const [k, x] of this.pasesV) if (a - x.at > 6e4) this.pasesV.delete(k); if (this.pasesV.size > 2000) return ""; const p = [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, "0")).join(""); this.pasesV.set(p, {id, at: a}); return p; }
  vivoUsa(p) { const x = this.pasesV.get(p); this.pasesV.delete(p); return x && Date.now() - x.at < 6e4 ? x.id : 0; }
  // Lo ven sus amigos, los que él sigue y los de su clan. Nadie más, ni quien esté bloqueado.
  puedeVer(yo, id) { if (yo === id) return true; if (this.bloqueo(id, yo)) return false; const c = this.clanDe(id); return this.sigo(id).includes(yo) || this.amigosDe(id).includes(yo) || !!c && this.clanDe(yo) === c; }
  vivosPara(yo) { if (!TRANSMITE) return {k: "viv", l: []}; return {k: "viv", l: this.q("SELECT id, at FROM vivos WHERE at > ? ORDER BY at DESC LIMIT 200", Date.now() - 5 * HORA).filter(x => this.puedeVer(yo, x.id)).map(x => [x.id, this.apodo(x.id), x.at])}; }
  vivoPon(id, si) { if (si) this.q("INSERT INTO vivos VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET at = excluded.at", id, Date.now()); else this.q("DELETE FROM vivos WHERE id = ?", id); for (const {w, s} of this.todas()) if (!s.mz && this.puedeVer(s.id, id)) this.da(w, this.vivosPara(s.id)); }
  // Tope diario, para que los videos nunca dejen sin servicio al resto de la página.
  vivoGasta(s) { const d = Math.floor(Date.now() / 864e5), g = this.lee("vivoGasto", null); this.pone("vivoGasto", {d, s: (g?.d === d ? g.s : 0) + Math.min(36000, Math.max(0, s))}); return this.lee("vivoGasto").s <= HORAS_DIA * 3600; }
  vivoEntra(yo, id) { if (!this.puedeVer(yo, id)) return "no"; if (!this.q("SELECT 1 FROM vivos WHERE id = ?", id).length) return "fin"; const g = this.lee("vivoGasto", null); return g?.d === Math.floor(Date.now() / 864e5) && g.s > HORAS_DIA * 3600 ? "tope" : ""; }
}
Object.assign(ACCIONES, {viv(w, s) { this.da(w, this.vivosPara(s.id)); }});

export class Vivo extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.ini = null; this.mime = ""; this.cola = []; this.ok = new Map(); this.desde = 0; ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("p", "p")); }
  lista() { return this.env.LISTA.get(this.env.LISTA.idFromName("escuadra")); }
  miran() { return this.ctx.getWebSockets("v"); }
  app() { return this.ctx.getWebSockets("e")[0]; }
  cuenta() { const l = this.miran(); for (const w of [...l, ...this.ctx.getWebSockets("e")]) da1(w, {k: "ven", n: l.length}); }
  async fetch(req) {
    const id = +req.headers.get("X-Id"), e = req.headers.get("X-Rol") === "e"; if (!idBien(id)) return new Response(null, {status: 400});
    if (!e && this.miran().length >= MIRAN) return new Response(null, {status: 503});
    if (e) for (const w of this.ctx.getWebSockets("e")) { w.serializeAttachment({e: 1, id, vieja: 1}); try { w.close(4000, "otra"); } catch (x) {} }
    const [c, w] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(w, [e ? "e" : "v"]); w.serializeAttachment(e ? {e: 1, id} : {v: 1, id});
    if (e) { this.ini = null; this.cola = []; this.ok.clear(); await this.lista().vivoPon(id, 1); if (this.miran().length) { this.desde ||= Date.now(); da1(w, {k: "manda"}); } }
    else { this.desde ||= Date.now(); da1(w, {k: "hola", m: this.mime}); if (this.ini) this.arranca(w); else if (this.app()) da1(this.app(), {k: "manda"}); this.cuenta(); }
    return new Response(null, {status: 101, webSocket: c});
  }
  arranca(w) { da1(w, {k: "mime", m: this.mime}); da1(w, this.ini); for (const x of this.cola) da1(w, x.b); this.ok.set(w, 0); }
  // Cada minuto se apunta lo gastado; al llegar al tope se despide a los que miran.
  async apunta() { const n = (Date.now() - this.desde) / 1000; this.desde = Date.now(); if (await this.lista().vivoGasta(n)) return; for (const x of this.miran()) { da1(x, {k: "tope"}); try { x.close(4009, "tope"); } catch (e) {} } }
  webSocketMessage(w, m) {
    const s = w.deserializeAttachment() || {};
    if (s.v) { if (m === "a" && this.ok.has(w)) this.ok.set(w, 0); return; } if (!s.e || s.vieja) return;
    if (typeof m === "string") { let d; try { d = JSON.parse(m); } catch (e) { return; } if (d.k === "mime" && typeof d.m === "string" && /^video\/mp4;codecs=[\w.,]{3,60}$/.test(d.m)) { this.mime = d.m; this.ini = null; this.cola = []; this.ok.clear(); } if (d.k === "falta") for (const v of this.miran()) da1(v, {k: "falta", s: Math.min(120, Math.max(1, +d.s || 1))}); return; }
    if (m.byteLength < 10 || m.byteLength > 12e6) return; const v = new DataView(m), t = v.getUint8(0), l = this.miran(); if (!l.length) { da1(w, {k: "para"}); return; }
    if (t === 0) { this.ini = m; this.cola = []; for (const x of l) this.arranca(x); return; } if (!this.ini) { da1(w, {k: "manda"}); return; }
    this.desde ||= Date.now(); if (Date.now() - this.desde > 6e4) this.ctx.waitUntil(this.apunta());
    const seg = v.getFloat64(1); this.cola.push({s: seg, b: m}); while (this.cola.length > 2 && this.cola[0].s < seg - 9) this.cola.shift();
    // Quien no alcanza a recibir se suelta: su teléfono vuelve a entrar solo.
    for (const x of l) { const n = this.ok.get(x); if (n === undefined) { this.arranca(x); continue; } if (n > 45) { this.ok.delete(x); try { x.close(4008, "lento"); } catch (e) {} continue; } da1(x, m); this.ok.set(x, n + 1); }
  }
  async webSocketClose(w) {
    const s = w.deserializeAttachment() || {}; try { w.close(); } catch (e) {} this.ok.delete(w); const l = this.miran().filter(x => x !== w);
    if (s.v) { if (!l.length) { this.ini = null; this.cola = []; const a = this.app(); if (a) da1(a, {k: "para"}); if (this.desde) { const n = (Date.now() - this.desde) / 1000; this.desde = 0; await this.lista().vivoGasta(n); } } for (const x of [...l, ...this.ctx.getWebSockets("e")]) da1(x, {k: "ven", n: l.length}); return; }
    if (s.e && !s.vieja) { this.ini = null; this.cola = []; for (const x of l) da1(x, {k: "fin"}); await this.lista().vivoPon(s.id, 0); }
  }
  async webSocketError(w) { return this.webSocketClose(w); }
}

export async function emision(req, u, env, lista, da, propio) {
  if (u.pathname === "/api/vivo/pase") { const k = /^([1-9]\d{0,9})\.([0-9a-f]{40})$/.exec(req.headers.get("X-Llave") || ""), t = k && await lista.vivoPase(+k[1], k[2]); return t ? da({t}) : da({error: "llave"}, 403); }
  const ws = req.headers.get("Upgrade") === "websocket"; let id = 0, yo = 0;   // sin conexión, /api/ver solo contesta por qué no se puede
  if (!ws && u.pathname === "/api/vivo") return da({error: "datos"}, 400);
  if (u.pathname === "/api/vivo") { const t = u.searchParams.get("t") || ""; id = /^[0-9a-f]{48}$/.test(t) ? await lista.vivoUsa(t) : 0; if (!id) return da({error: "pase"}, 403); }
  else { yo = propio || !ws ? await sesion(req, lista) : 0; id = Math.floor(+u.searchParams.get("id")) || 0; if (!yo) return da({error: "sesion"}, 401); if (!idBien(id)) return da({error: "datos"}, 400); const mal = await lista.vivoEntra(yo, id); if (mal) return da({error: mal}, 403); if (!ws) return da({error: ""}); }
  return env.VIVO.get(env.VIVO.idFromName(String(id))).fetch("https://vivo/", {headers: {Upgrade: "websocket", "X-Rol": yo ? "v" : "e", "X-Id": String(yo || id)}});
}
