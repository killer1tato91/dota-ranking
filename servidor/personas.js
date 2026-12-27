// Quién es quién: se entra con Steam (OpenID 2.0) y el servidor recuerda la cuenta.
// Cada ID de Dota tiene un solo nombre, que no cambia, y una llave para firmar en el chat.
// GET  /api/entrar → manda a Steam.   GET /api/steam → vuelta de Steam, abre la sesión.
// GET  /api/yo → {id, nombre, llave, entrada}.   POST /api/nombre {nombre}.   POST /api/salir
import {DurableObject} from "cloudflare:workers";

const CASA = "https://miescuadra.com", STEAM = "https://steamcommunity.com/openid/login", BASE = 76561197960265728n, ANO = 31536000;
const ALG = {name: "ECDSA", namedCurve: "P-256"}, FIR = {name: "ECDSA", hash: "SHA-256"}, enc = new TextEncoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const des = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
export const norma = s => s.normalize("NFKD").replace(/[\u0300-\u036f\u200b-\u200f\u2060\ufeff\s]/g, "").toLowerCase();
const limpia = t => typeof t === "string" ? t.normalize("NFC").replace(/[\p{C}\p{Zl}\p{Zp}]/gu, "").replace(/\s+/g, " ").trim() : "";

export class Personas extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const q = ctx.storage.sql;
    q.exec("CREATE TABLE IF NOT EXISTS personas (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, norma TEXT NOT NULL UNIQUE, llave TEXT NOT NULL, entrada TEXT NOT NULL)");
    q.exec("CREATE TABLE IF NOT EXISTS cosas (k TEXT PRIMARY KEY, v TEXT NOT NULL)");
    q.exec("CREATE TABLE IF NOT EXISTS golpes (quien TEXT PRIMARY KEY, dia INTEGER NOT NULL, n INTEGER NOT NULL)");
  }
  secreto() {
    const q = this.ctx.storage.sql;
    q.exec("INSERT INTO cosas VALUES ('sesion', ?) ON CONFLICT(k) DO NOTHING", b64(crypto.getRandomValues(new Uint8Array(32))));
    return q.exec("SELECT v FROM cosas WHERE k = 'sesion'").one().v;
  }
  golpe(quien, max) {
    const q = this.ctx.storage.sql, dia = Math.floor(Date.now() / 864e5);
    q.exec("DELETE FROM golpes WHERE dia < ?", dia);
    q.exec("INSERT INTO golpes VALUES (?, ?, 1) ON CONFLICT(quien) DO UPDATE SET n = n + 1", quien, dia);
    return q.exec("SELECT n FROM golpes WHERE quien = ?", quien).one().n <= max;
  }
  persona(id) {
    const p = this.ctx.storage.sql.exec("SELECT nombre, llave, entrada FROM personas WHERE id = ?", id).toArray()[0];
    return p ? {id, nombre: p.nombre, llave: JSON.parse(p.llave), entrada: JSON.parse(p.entrada)} : null;
  }
  nombres(ids) { return ids.flatMap(id => this.ctx.storage.sql.exec("SELECT entrada FROM personas WHERE id = ?", id).toArray().map(x => [id, JSON.parse(x.entrada)])); }
  // El nombre se pone una vez. Si dos piden el mismo a la vez, se queda el primero.
  async registra(id, nombre) {
    const ya = this.persona(id); if (ya) return ya;
    const par = await crypto.subtle.generateKey(ALG, true, ["sign", "verify"]), j = await crypto.subtle.exportKey("jwk", par.privateKey);
    const at = Date.now(), s = b64(await crypto.subtle.sign(FIR, par.privateKey, enc.encode(JSON.stringify(["soy", id, nombre, at, at]))));
    try { this.ctx.storage.sql.exec("INSERT INTO personas VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING", id, nombre, norma(nombre), JSON.stringify({x: j.x, y: j.y, d: j.d}), JSON.stringify({v: {k: j.x + "." + j.y, n: nombre, c: at, s}, at})); }
    catch (e) { return null; }
    return this.persona(id);
  }
}

const galleta = (req, n) => (req.headers.get("Cookie") || "").split(/;\s*/).find(x => x.startsWith(n + "="))?.slice(n.length + 1) || "";
const clave = async lista => crypto.subtle.importKey("raw", des(await lista.secreto()), {name: "HMAC", hash: "SHA-256"}, false, ["sign", "verify"]);
export async function abre(lista, id) {
  const t = `${id}.${Math.floor(Date.now() / 1000) + ANO}`;
  return `${t}.${b64(await crypto.subtle.sign("HMAC", await clave(lista), enc.encode("sesion:" + t)))}`;
}
export async function sesion(req, lista) {
  const m = /^(\d{1,10})\.(\d{10})\.([\w-]{43})$/.exec(galleta(req, "__Host-escuadra"));
  if (!m || +m[2] < Date.now() / 1000) return 0;
  return await crypto.subtle.verify("HMAC", await clave(lista), des(m[3]), enc.encode(`sesion:${m[1]}.${m[2]}`)) ? +m[1] : 0;
}
export const ANO1 = ANO, pone = (n, v, s) => `${n}=${v}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${s}`;
let fijos1 = null;
export async function fijos(env) { if (!fijos1 || Date.now() - fijos1.at > 6e4) fijos1 = {at: Date.now(), m: await fijos0(env)}; return new Map(fijos1.m); }
async function fijos0(env) {
  const r = await env.ASSETS.fetch(CASA + "/jugadores.txt");
  return new Map(r.ok ? (await r.text()).split("\n").map(l => /^\s*(\d{1,10})\s+(\S.{0,19}?)\s*$/.exec(l)).filter(Boolean).map(m => [+m[1], m[2]]) : []);
}

export async function personas(req, env, u, lista, da) {
  const op = env.STEAM || STEAM;
  if (u.pathname === "/api/entrar" && req.method === "GET") {
    const n = b64(crypto.getRandomValues(new Uint8Array(18))), sel = "http://specs.openid.net/auth/2.0/identifier_select";
    const p = new URLSearchParams({"openid.ns": "http://specs.openid.net/auth/2.0", "openid.mode": "checkid_setup", "openid.return_to": `${CASA}/api/steam?n=${n}`, "openid.realm": CASA + "/", "openid.identity": sel, "openid.claimed_id": sel});
    return new Response(null, {status: 302, headers: {Location: op + "?" + p, "Cache-Control": "no-store", "Set-Cookie": pone("__Host-paso", n, 900)}});
  }
  if (u.pathname === "/api/steam" && req.method === "GET") {
    const vuelve = (que, ses) => { const h = new Headers({Location: CASA + "/#" + que, "Cache-Control": "no-store"}); h.append("Set-Cookie", pone("__Host-paso", "", 0)); if (ses) h.append("Set-Cookie", pone("__Host-escuadra", ses, ANO)); return new Response(null, {status: 302, headers: h}); };
    const g = k => u.searchParams.getAll("openid." + k), uno = k => g(k).length === 1 ? g(k)[0] : "", n = u.searchParams.get("n") || "";
    if (uno("mode") === "cancel") return vuelve("steam-cancelado");
    const id64 = /^https:\/\/steamcommunity\.com\/openid\/id\/(7656119\d{10})$/.exec(uno("claimed_id"))?.[1], firmado = uno("signed").split(",");
    const bien = id64 && n.length === 24 && n === galleta(req, "__Host-paso") && uno("mode") === "id_res" && uno("ns") === "http://specs.openid.net/auth/2.0" && uno("op_endpoint") === op && uno("identity") === uno("claimed_id") &&
      uno("return_to") === `${CASA}/api/steam?n=${n}` && ["op_endpoint", "claimed_id", "identity", "return_to", "response_nonce", "assoc_handle"].every(k => firmado.includes(k));
    if (!bien) return vuelve("steam-no-valido");
    const h = await crypto.subtle.digest("SHA-256", enc.encode("escuadra:" + (req.headers.get("CF-Connecting-IP") || "")));
    if (!await lista.golpe("steam:" + b64(h).slice(0, 16), 40)) return vuelve("steam-muchos");
    // Steam confirma que esa respuesta la dio él, y solo una vez.
    const p = new URLSearchParams([...u.searchParams].filter(([k]) => k.startsWith("openid."))); p.set("openid.mode", "check_authentication");
    let t = "";
    try { const r = await fetch(op, {method: "POST", body: p, redirect: "manual", signal: AbortSignal.timeout(15000)}); if (r.ok) t = await r.text(); else console.log("Steam contestó", r.status); } catch (e) { console.log("Steam:", e.message); }
    if (!/^is_valid:/m.test(t)) return vuelve("steam-no-responde");
    if (!/^is_valid:true\s*$/m.test(t)) return vuelve("steam-no-valido");
    const id = Number(BigInt(id64) - BASE);
    if (!(id > 0 && id <= 4294967295)) return vuelve("steam-no-valido");
    const fijo = (await fijos(env)).get(id);
    if (fijo) await lista.registra(id, fijo);
    return vuelve("entraste", await abre(lista, id));
  }
  if (u.pathname === "/api/yo" && req.method === "GET") {
    const id = await sesion(req, lista); if (!id) return da({id: 0});
    await lista.vio(id);
    return da(await lista.persona(id) || {id, nombre: ""});
  }
  if (req.method !== "POST" || !["/api/nombre", "/api/salir"].includes(u.pathname)) return null;
  if (req.headers.get("Origin") !== CASA) return da({error: "origen"}, 403);
  if (u.pathname === "/api/salir") { const r = da({id: 0}); r.headers.append("Set-Cookie", pone("__Host-escuadra", "", 0)); return r; }
  const id = await sesion(req, lista); if (!id) return da({error: "sesion"}, 401);
  if (+(req.headers.get("Content-Length") || 1e9) > 300) return da({error: "datos"}, 400);
  let d; try { d = await req.json(); } catch (e) { return da({error: "datos"}, 400); }
  const nombre = limpia(d?.nombre);
  if (!nombre || nombre.length > 20 || !norma(nombre)) return da({error: "datos"}, 400);
  for (const [i, n] of await fijos(env)) if (i !== id && norma(n) === norma(nombre)) return da({error: "ocupado"}, 409);
  const p = await lista.registra(id, nombre);
  return p ? da(p) : da({error: "ocupado"}, 409);
}
