// Lista central de jugadores de miescuadra.com (Cloudflare Worker + Durable Object).
// GET  /api/jugadores?ids=1,2    → {jugadores: [[id, nombre, cuándo]], fuera: [id], nombres: [[id, entrada]], total}
//      Van los primeros 40 y los que se piden, no todos: así pesa lo mismo con 10 jugadores que con 50.000.
// GET  /api/ranking?dias=30&desde=0&id=ID → ver ranking.js. GET y POST /api/tarea → lo mismo. GET /api/international → ver internacional.js
// GET  /api/sala (WebSocket) y /api/torneos → ver sala.js
// POST /api/jugadores {id, nombre} → agrega. El primer nombre que llega se queda.
// Para sacar a alguien de la lista de todos: poner su ID en fuera.txt.
import {personas, fijos, sesion} from "./personas.js";
import {recoge} from "./recoge.js";
import {gsi} from "./juego.js";
import {app, exe} from "./app.js";
import {Vivo, emision} from "./emision.js";
import {Clips, videos} from "./clips.js";
import {grabadora} from "./grabadora.js";
import {Visitas} from "./visitas.js";
import {stripe} from "./stripe.js";
import {Luces} from "./luces.js";
import {cartel} from "./anuncia.js";   // va después de Repe: envuelve lo que ya hicieron los demás

const ORIGENES = ["https://miescuadra.com", "https://killer1tato91.github.io"];
const TOPE = 50000, POR_DIA = 15;

const idBien = n => Number.isInteger(n) && n > 0 && n <= 4294967295;
const limpia = t => typeof t === "string" ? t.normalize("NFC").replace(/[\p{C}\p{Zl}\p{Zp}]/gu, "").replace(/\s+/g, " ").trim() : "";

export {Vivo, Clips, Luces};
export class Lista extends Visitas {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec("CREATE INDEX IF NOT EXISTS jugadores_cuando ON jugadores (cuando, id)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS cuota (quien TEXT PRIMARY KEY, dia INTEGER NOT NULL, n INTEGER NOT NULL)");
  }
  lista(ids, solo) {
    const f = x => [x.id, x.nombre, x.cuando], j = new Map();
    if (!solo) {
      for (const x of this.sql.exec("SELECT id, nombre, cuando FROM jugadores ORDER BY cuando, id LIMIT 40")) j.set(x.id, f(x));
      for (const id of ids) for (const x of this.sql.exec("SELECT id, nombre, cuando FROM jugadores WHERE id = ?", id)) j.set(id, f(x));
    }
    return {jugadores: [...j.values()], nombres: this.nombres([...new Set([...ids, ...j.keys()])]), total: solo ? 0 : this.carga().size, copas: this.q("SELECT id, copas FROM liga WHERE copas > 0 ORDER BY copas DESC LIMIT 500").map(x => [x.id, x.copas])};
  }
  async fijos() { return fijos(this.env); }
  busca(id) { return this.sql.exec("SELECT nombre FROM jugadores WHERE id = ?", id).toArray()[0]?.nombre ?? null; }
  // Cuenta el intento antes de preguntarle a OpenDota, para que nadie nos use para bombardearlo.
  permiso(quien) {
    const dia = Math.floor(Date.now() / 864e5);
    this.sql.exec("DELETE FROM cuota WHERE dia < ?", dia);
    const n = this.sql.exec("SELECT n FROM cuota WHERE quien = ?", quien).toArray()[0]?.n ?? 0;
    if (n >= POR_DIA) return "cuota";
    if (this.carga().size >= TOPE) return "llena";
    this.sql.exec("INSERT INTO cuota VALUES (?, ?, 1) ON CONFLICT(quien) DO UPDATE SET n = n + 1", quien, dia);
    return "";
  }
  agrega(id, nombre) {
    return this.mete(id, nombre);
  }
}

let fuera1 = null;
async function fuera(env) { if (!fuera1 || Date.now() - fuera1.at > 6e4) fuera1 = {at: Date.now(), l: await fuera0(env)}; return fuera1.l; }
async function fuera0(env) {
  const r = await env.ASSETS.fetch("https://miescuadra.com/fuera.txt");
  if (!r.ok) return [];
  return (await r.text()).split("\n").map(l => +(l.match(/^\s*(\d{1,10})\b/)?.[1] || 0)).filter(idBien);
}

// Menos peticiones al servidor de datos. La clave de las sesiones nunca cambia y la lista de escondidos se vuelve a pedir cada minuto.
let clave1 = null, esc1 = null; const FIJO = {"/api/international": 300, "/api/medallas": 1800, "/api/clanes": 60, "/api/ranking": 45, "/api/adornos": 45, "/api/jugadas": 45, "/api/ahora": 20};
const JUNTA = /^(yo|jugadores|torneos|adornos|clanes|jugadas|ranking|ahora|international|medallas|premios|partidas)(\?[^\n#]{0,2000})?$/;
const ahorra = L => new Proxy({}, {get: (t, k) => {
  if (k === "then") return undefined;
  if (k === "secreto") return async () => clave1 ||= await L.secreto();
  if (k === "ocultos") return async () => { if (!esc1 || Date.now() - esc1.at > 6e4) esc1 = {at: Date.now(), l: await L.ocultos()}; return esc1.l; };
  return (...x) => L[k](...x);
}});
// Copia de lo público: si el servidor de datos no contesta, la página enseña lo último que hubo en vez de caerse. Aquí no entra nada con sesión.
const COPIA = new Set(["/api/clanes", "/api/torneos", "/api/ranking", "/api/jugadores", "/api/jugadas", "/api/adornos", "/api/liga", "/api/premios", "/api/medallas", "/api/international", "/api/partidas", "/api/ahora"]), puesta = new Map();

// Una partida de OpenDota para quien llegó a su límite de consultas. Se guarda: seis horas si ya está leída entera, cinco minutos si no.
async function unaPartida(u, env, ctx) {
  const m = u.searchParams.get("m") || "", no = (t, s) => Response.json({error: t}, {status: s, headers: {"Cache-Control": "no-store"}}); if (!/^\d{6,12}$/.test(m)) return no("datos", 400);
  const c = globalThis.caches?.default, k = `https://miescuadra.com/copia/partida/${m}`, x = await c?.match(k); if (x) return x;
  const r = await fetch((env.OPENDOTA || "https://api.opendota.com/api/") + "matches/" + m + (env.OPENDOTA_KEY ? "?api_key=" + env.OPENDOTA_KEY : ""), {signal: AbortSignal.timeout(15000)}).catch(() => null); if (!r?.ok) return no("opendota", r?.status === 404 ? 404 : 503);
  const t = await r.text(), o = new Response(t, {headers: {"Content-Type": "application/json", "Cache-Control": `public, max-age=${/"version":\d/.test(t) ? 21600 : 300}`}}); if (c) ctx.waitUntil(c.put(k, o.clone())); return o;
}
const puerta = {
  async fetch(req, env, ctx, fresco) {
    const u = new URL(req.url); if (u.pathname === "/api/partida" && req.method === "GET") return unaPartida(u, env, ctx); if (u.pathname === "/api/junta" && req.method === "GET") return junta(req, u, env, ctx); const c = globalThis.caches?.default; if (!c || req.method !== "GET" || !COPIA.has(u.pathname) || u.searchParams.has("c")) return atiende.fetch(req, env);
    const k = `https://miescuadra.com/copia${u.pathname}?${u.searchParams}`, cors = r => { const o = req.headers.get("Origin") || "", h = new Headers(r.headers); h.delete("Access-Control-Allow-Origin"); if (ORIGENES.includes(o)) h.set("Access-Control-Allow-Origin", o); h.set("Cache-Control", "no-store"); h.delete("X-De"); return new Response(r.body, {status: 200, headers: h}); };
    const f = FIJO[u.pathname]; if (f && !fresco) { const x = await c.match(k); if (x && Date.now() - +x.headers.get("X-De") < f * 1000) return cors(x); }
    const r = await atiende.fetch(req, env);
    if (r.status >= 500) { const x = await c.match(k); return x ? cors(x) : r; }
    if (r.status === 200 && Date.now() - (puesta.get(k) || 0) > (f || fresco ? 0 : 3e5)) { if (puesta.size > 3000) puesta.clear(); puesta.set(k, Date.now()); const h = new Headers(r.headers); h.set("Cache-Control", "public, max-age=43200"); h.set("X-De", String(Date.now())); h.delete("Vary"); h.delete("Set-Cookie"); ctx.waitUntil(c.put(k, new Response(r.clone().body, {status: 200, headers: h}))); }
    return r;
  }
};
export default {fetch: (req, env, ctx) => puerta.fetch(req, env, ctx)};
// Varias preguntas de la página en una sola llamada: ?q= una por línea. Responde [[código, texto], …] en el mismo orden. Solo desde la página, y solo lectura.
async function junta(req, u, env, ctx) {
  const l = (u.searchParams.get("q") || "").split("\n"), h = {"Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"}, sitio = req.headers.get("Sec-Fetch-Site");
  if (l.length > 8 || !l.every(x => JUNTA.test(x)) || sitio && sitio !== "same-origin") return new Response('{"error":"datos"}', {status: 400, headers: h});
  const o = await Promise.all(l.map(async x => { try { const r = await puerta.fetch(new Request(u.origin + "/api/" + x, {headers: req.headers}), env, ctx, u.searchParams.has("f")); return [r.status, await r.text()]; } catch (e) { return [500, '{"error":"falla"}']; } }));
  return new Response(JSON.stringify(o), {headers: h});
}
const atiende = {
  async fetch(req, env) {
    const u = new URL(req.url), de = req.headers.get("Origin") || "";
    const cab = {"Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Vary": "Origin"};
    if (ORIGENES.includes(de)) cab["Access-Control-Allow-Origin"] = de;
    const da = (o, s = 200) => new Response(JSON.stringify(o), {status: s, headers: cab});
    if (req.method === "OPTIONS") return new Response(null, {status: 204, headers: {...cab, "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400"}});
    const lista = ahorra(env.LISTA.get(env.LISTA.idFromName("escuadra")));
    const afuera = async () => [...await fuera(env), ...await lista.ocultos()];
    try {
      if (u.pathname === "/api/sala" || u.pathname === "/api/mazmorra") {
        const yo = de === ORIGENES[0] && req.headers.get("Upgrade") === "websocket" ? await sesion(req, lista) : 0, p = yo && await lista.persona(yo);
        if (!p) return da({error: "sesion"}, 401);
        return lista.fetch("https://sala/", {headers: {Upgrade: "websocket", "X-Id": String(yo), "X-Nombre": encodeURIComponent(p.nombre), "X-Dif": u.searchParams.has("dif") ? "1" : "0", "X-Maz": u.pathname === "/api/mazmorra" ? "1" : "0"}});
      }
      if (u.pathname === "/api/luces") {   // el juego Cinco Luces con amigos, ver luces.js
        const c = u.searchParams.get("s") || "", yo = /^[a-z0-9]{6}$/.test(c) && de === ORIGENES[0] && req.headers.get("Upgrade") === "websocket" ? await sesion(req, lista) : 0, p = yo && (await lista.persona(yo) || {nombre: "Invitado " + String(yo).slice(-4)});   // el que entra por primera vez todavía no eligió nombre
        return p ? env.LUCES.get(env.LUCES.idFromName(c)).fetch("https://luces/", {headers: {Upgrade: "websocket", "X-Id": String(yo), "X-Nombre": encodeURIComponent(p.nombre), "X-Nueva": u.searchParams.has("n") ? "1" : "0"}}) : da({error: "sesion"}, 401);
      }
      if (u.pathname === "/api/partidas" && req.method === "GET") { const id = Math.floor(+u.searchParams.get("id")) || 0, x = idBien(id) && !(await afuera()).includes(id) && await lista.partidas(id); return x ? da(x) : da({error: "no existe"}, 404); }   // copia propia, ver limpio.js
      // Los dibujos de Steam desde nuestro sitio, solo para poder hacer el video de una pelea en el navegador.
      { const f = /^\/api\/foto\/((?:heroes|abilities|items)\/[a-z0-9_]{1,60}\.png)$/.exec(u.pathname); if (f && req.method === "GET") { const r = await fetch("https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/" + f[1], {cf: {cacheTtl: 604800, cacheEverything: true}, signal: AbortSignal.timeout(8000)}); return r.ok ? new Response(r.body, {headers: {"Content-Type": "image/png", "Cache-Control": "public, max-age=2592000", "X-Content-Type-Options": "nosniff"}}) : da({error: "no existe"}, 404); } }
      // La pelea de una jugada, sacada de la repetición. Se guarda comprimida y así viaja; ver repe.js.
      if (u.pathname === "/api/escena" && req.method === "GET") { const d = await lista.escena((u.searchParams.get("j") || "").slice(0, 40)); if (!d) return da({error: "no existe"}, 404); const z = Uint8Array.from(atob(d), c => c.charCodeAt(0)); return new Response(new Response(z).body.pipeThrough(new DecompressionStream("gzip")), {headers: {...cab, "Cache-Control": "public, max-age=86400"}}); }
      if (u.pathname === "/api/leccion" && req.method === "GET") { const yo = await sesion(req, lista); return yo ? da(await lista.leccion(Math.floor(+u.searchParams.get("m")) || 0, yo)) : da({error: "sesion"}, 401); }
      if (u.pathname === "/api/medallas" && req.method === "GET") { cab["Cache-Control"] = "public, max-age=1800"; return da(await lista.medallas()); }   // lo normal en cada medalla, ver normal.js
      if (u.pathname === "/api/jugadas" && req.method === "GET" && u.searchParams.has("c")) return da({l: await lista.comenta(u.searchParams.get("c").slice(0, 40))});
      if (u.pathname === "/api/jugadas" && req.method === "GET") { cab["Cache-Control"] = "public, max-age=60"; return da(await lista.jugadas((u.searchParams.get("j") || "").slice(0, 40), await afuera())); }   // ver jugadas.js
      if (u.pathname === "/api/buscar" && req.method === "GET") { const s = u.searchParams, g = k => (s.get(k) || "").slice(0, 60); return da(await lista.busca2({q: g("q"), rol: g("rol"), med: g("med"), min: g("min"), orden: g("orden"), linea: g("linea"), sinclan: g("sinclan"), desde: g("desde")}, 0, await afuera())); }   // ver buscar.js
      if (u.pathname === "/api/ahora" && req.method === "GET") { cab["Cache-Control"] = "public, max-age=20"; return da(await lista.ahora(await afuera())); }   // quién está en partida, ver app.js
      if (u.pathname === "/api/torneos" && req.method === "GET") return da(await lista.torneos());
      if (u.pathname === "/api/visita" && req.method === "POST") {   // contador de visitas, ver visitas.js
        if (de !== ORIGENES[0] || +(req.headers.get("Content-Length") || 1e9) > 200) return da({error: "origen"}, 403); const d = await req.json().catch(() => null); if (d) await lista.visita(d, req.headers.get("CF-Connecting-IP") || "", req.cf?.country || ""); return da({vale: 1});
      }
      if (u.pathname === "/api/monedero" && req.method === "GET") return da(await lista.monedero());   // wallets unidas y premios, ver pases.js
      if (u.pathname === "/api/ranking" && req.method === "GET") {
        const n = k => Math.floor(+u.searchParams.get(k)) || 0, dias = [7, 30, 90].includes(n("dias")) ? n("dias") : 30;
        return da(await lista.ranking(dias, Math.min(Math.max(0, n("desde")), TOPE), idBien(n("id")) ? n("id") : 0, await afuera(), [...await fijos(env)], [...new Set((u.searchParams.get("ids") || "").split(",").map(Number).filter(idBien))].slice(0, 60)));
      }
      if (u.pathname === "/api/premios" && req.method === "GET") return da(await lista.premios());   // recompensas, ver canje.js
      if (u.pathname === "/api/adornos" && req.method === "GET") return da(await lista.adornos([...new Set((u.searchParams.get("ids") || "").split(",").map(Number).filter(idBien))].slice(0, 20)));   // ver adorno.js
      if (u.pathname === "/api/stripe") return await stripe(req, env, lista, da);   // cobros de la suscripción, ver stripe.js
      if (u.pathname === "/api/clanes" && req.method === "GET") return da(await lista.clanes());   // ver clan.js
      // El dibujo de un héroe, para la tarjeta que se comparte: desde aquí, porque el navegador no deja guardar una imagen de otro sitio.
      { const h = /^\/api\/heroe\/([a-z_]{2,40})$/.exec(u.pathname)?.[1]; if (h && req.method === "GET") {
        for (const v of [`videos/dota_react/heroes/renders/${h}.png`, `images/dota_react/heroes/crops/${h}.png`, `images/dota_react/heroes/${h}.png`]) { const r = await fetch("https://cdn.cloudflare.steamstatic.com/apps/dota2/" + v, {cf: {cacheTtl: 604800, cacheEverything: true}, signal: AbortSignal.timeout(8000)}).catch(() => null); if (r?.ok && /^image\//.test(r.headers.get("Content-Type") || "")) return new Response(r.body, {headers: {"Content-Type": r.headers.get("Content-Type"), "Cache-Control": "public, max-age=604800", "X-Content-Type-Options": "nosniff"}}); }
        return da({error: "no existe"}, 404); } }
      if (u.pathname === "/api/liga" && req.method === "GET") { const id = Math.floor(+u.searchParams.get("id")) || 0; return da(await lista.liga(idBien(id) ? id : 0, await afuera(), [...await fijos(env)])); }   // ver liga.js
      if (u.pathname === "/api/tarea") {
        const yo = await sesion(req, lista); if (!yo) return da({error: "sesion"}, 401);
        if (req.method === "GET") return da(await lista.tarea(yo));
        if (req.method !== "POST" || de !== ORIGENES[0] || +(req.headers.get("Content-Length") || 1e9) > 2000) return da({error: "datos"}, 400);
        const d = await req.json().catch(() => null);
        if (!Number.isInteger(d?.t) || !Array.isArray(d.l)) return da({error: "datos"}, 400);
        return da({vale: await lista.recibe(yo, d.t, d.l.slice(0, 5), (await fijos(env)).has(yo))});
      }
      if (u.pathname === "/api/cartel") return await cartel(req, u, lista, da, de === ORIGENES[0]);   // la imagen de un torneo nuevo, ver anuncia.js
      if (u.pathname === "/api/gsi") return await gsi(req, u, lista, da, de === ORIGENES[0]);   // Dota 2 en vivo, ver juego.js
      if (["/api/vivo", "/api/vivo/pase", "/api/ver"].includes(u.pathname)) return await emision(req, u, env, lista, da, de === ORIGENES[0]);   // ver partidas en vivo, ver emision.js
      if (/^\/api\/videos?(\/|$)/.test(u.pathname)) return await videos(req, u, env, lista, da, de === ORIGENES[0], afuera);   // videos de las jugadas, ver clips.js
      if (u.pathname === "/api/aviso") return req.headers.get("Upgrade") === "websocket" && req.headers.get("X-Llave") ? lista.fetch("https://sala/", {headers: {Upgrade: "websocket", "X-Aviso": req.headers.get("X-Llave").slice(0, 60)}}) : da({error: "llave"}, 403);   // la app espera avisos, ver app.js
      if (u.pathname === "/api/app/exe" && req.method === "GET") return await exe();
      if (["/api/app", "/api/app/pase", "/api/app/entra", "/api/app/heroe"].includes(u.pathname)) return await app(req, u, lista, da, de === ORIGENES[0], afuera);   // app de Windows, ver app.js
      if (u.pathname === "/api/pc") return await grabadora(req, lista, da, afuera);   // la PC que graba jugadas, ver grabadora.js
      if (u.pathname === "/api/recoge") return await recoge(req, env, lista, da, afuera, fijos);   // ver recoge.js
      if (u.pathname === "/api/international" && req.method === "GET") return da(await lista.international());
      if (u.pathname !== "/api/jugadores") return await personas(req, env, u, lista, da) || da({error: "no existe"}, 404);
      if (req.method === "GET") {
        const ids = [...new Set((u.searchParams.get("ids") || "").split(",").map(Number).filter(idBien))].slice(0, 150), solo = u.searchParams.has("solo");
        const f = solo ? [] : await afuera(), no = new Set(f), l = await lista.lista(ids, solo);
        return da({...l, jugadores: l.jugadores.filter(x => !no.has(x[0])), fuera: f});
      }
      if (req.method !== "POST") return da({error: "metodo"}, 405);
      if (!ORIGENES.includes(de)) return da({error: "origen"}, 403);
      if (!(req.headers.get("Content-Type") || "").startsWith("application/json") || +(req.headers.get("Content-Length") || 1e9) > 500) return da({error: "datos"}, 400);
      let d; try { d = await req.json(); } catch (e) { return da({error: "datos"}, 400); }
      const id = d?.id, nombre = limpia(d?.nombre);
      if (!idBien(id) || !nombre || nombre.length > 20) return da({error: "datos"}, 400);
      if ((await afuera()).includes(id)) return da({error: "fuera"}, 403);
      const ya = await lista.busca(id);
      if (ya) return da({id, nombre: ya, nuevo: false});
      const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("escuadra:" + (req.headers.get("CF-Connecting-IP") || "")));
      const no = await lista.permiso([...new Uint8Array(h).slice(0, 12)].map(x => x.toString(16).padStart(2, "0")).join(""));
      if (no) return da({error: no}, 429);
      // Tiene que ser una cuenta de Dota de verdad. Si OpenDota está caído no se guarda: la página lo intenta otra vez después.
      const r = await fetch((env.OPENDOTA || "https://api.opendota.com/api/") + "players/" + id, {signal: AbortSignal.timeout(12000)}).catch(() => null);
      if (r && r.status === 404) return da({error: "no es de dota"}, 404);
      // Cuando OpenDota no deja preguntar, vale la palabra de quien entró con Steam (su navegador ya comprobó la cuenta).
      if ((!r || !r.ok) && !await sesion(req, lista)) return da({error: "opendota", codigo: r?.status || 0}, 503);
      if (r?.ok && !(await r.json())?.profile) return da({error: "no es de dota"}, 404);
      return da({id, nombre: await lista.agrega(id, nombre), nuevo: true}, 201);
    } catch (e) {
      console.error(e);
      if (req.method === "GET" && ["/api/entrar", "/api/steam"].includes(u.pathname)) return new Response(null, {status: 302, headers: {Location: "https://miescuadra.com/#servidor-descansa", "Cache-Control": "no-store"}});   // quien entra ve un aviso, no un error
      return da({error: "falla"}, 500);
    }
  }
};
