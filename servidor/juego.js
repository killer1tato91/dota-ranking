// Dota 2 manda aquí el estado de la partida de cada jugador (Game State Integration, función oficial de Valve) y se pasa a su propia página abierta.
// Solo se usan los datos del jugador: reloj, héroe, oro, objetos y sus números (asesinatos, muertes, asistencias, últimos golpes y oro por minuto), y el marcador de bajas de los dos equipos. Lo que mande de los demás se descarta aquí mismo y nada queda guardado.
// GET /api/gsi (con sesión) → {token, visto}. POST /api/gsi?nuevo=1 (con sesión) → otra llave, la anterior deja de servir. POST /api/gsi → lo que manda Dota.
import {Recoge} from "./recoge.js";
import {sesion} from "./personas.js";

const BASE = 76561197960265728n, ESTADO = {DOTA_GAMERULES_STATE_HERO_SELECTION: 1, DOTA_GAMERULES_STATE_STRATEGY_TIME: 1, DOTA_GAMERULES_STATE_TEAM_SHOWCASE: 1, DOTA_GAMERULES_STATE_WAIT_FOR_MAP_TO_LOAD: 1, DOTA_GAMERULES_STATE_PRE_GAME: 2, DOTA_GAMERULES_STATE_GAME_IN_PROGRESS: 2, DOTA_GAMERULES_STATE_POST_GAME: 3};
const llave = () => [...crypto.getRandomValues(new Uint8Array(20))].map(x => x.toString(16).padStart(2, "0")).join(""), ent = (n, a, b) => Number.isFinite(n) ? Math.min(b, Math.max(a, Math.floor(n))) : 0;

export class Juego extends Recoge {
  gsi(id, otra) { let x = this.lee("gsi-" + id, null); if (!x || otra) { x = {t: llave()}; this.pone("gsi-" + id, x); } return {token: `${id}.${x.t}`, visto: this.vistosJ?.get(id) || 0}; }
  // Devuelve 1 si la llave es buena.
  juega(id, t, d) {
    if (this.lee("gsi-" + id, null)?.t !== t) return 0;
    this.vistosJ ||= new Map(); const a = Date.now(); if (a - (this.vistosJ.get(id) || 0) < 900) return 1;
    if (this.vistosJ.size > 5000) this.vistosJ.clear(); this.vistosJ.set(id, a);
    const m = JSON.stringify({k: "dota", ...d}); for (const w of this.ctx.getWebSockets(String(id))) this.da(w, m); return 1;
  }
}

// De todo lo que manda Dota se queda con esto.
export function resume(d, id) {
  const m = d.map, p = d.player, e = ESTADO[m?.game_state] || 0;
  if (typeof p?.steamid === "string" && /^\d{17}$/.test(p.steamid) && p.steamid !== String(BASE + BigInt(id))) return {s: 0, otra: 1};
  if (!e || typeof p?.steamid !== "string") return {s: 0};   // en el menú, o mirando la partida de otro
  // Eventos, arcade y prueba de héroe no llevan las runas ni los tiempos de una partida normal: sin reloj ni voz. En una normal «customgamename» viene vacío.
  if (typeof m.customgamename === "string" && m.customgamename.trim() || /^hero_demo/.test(m.name || "")) return {s: 0};
  const it = [], v = d.items && typeof d.items === "object" ? Object.entries(d.items) : [];
  for (const [k, x] of v) if (/^(slot|stash|neutral)\d$/.test(k) && typeof x?.name === "string" && /^item_[a-z0-9_]{2,40}$/.test(x.name) && it.length < 20) it.push(x.name.slice(5));
  return {s: e, m: String(m.matchid || "").slice(0, 20).replace(/\D/g, ""), c: ent(m.clock_time, -600, 36000), p: m.paused ? 1 : 0, h: ent(d.hero?.id, 0, 999), r: [ent(m.radiant_score, 0, 999), ent(m.dire_score, 0, 999)], q: p.team_name === "radiant" ? 1 : p.team_name === "dire" ? 2 : 0, g: ent(p.gold, 0, 199999), i: it, n: [p.kills, p.deaths, p.assists, p.last_hits, p.gpm].map(x => ent(x, 0, 9999))};
}

export async function gsi(req, u, lista, da, propio) {
  if (req.method === "GET" || u.searchParams.has("nuevo")) {
    const yo = await sesion(req, lista); if (!yo) return da({error: "sesion"}, 401);
    if (req.method !== "GET" && !propio) return da({error: "datos"}, 400);
    return da(await lista.gsi(yo, req.method !== "GET"));
  }
  if (req.method !== "POST" || +(req.headers.get("Content-Length") || 0) > 3e5) return da({error: "datos"}, 400);
  const t = await req.text(); if (t.length > 3e5) return da({error: "datos"}, 400);
  let d; try { d = JSON.parse(t); } catch (e) { return da({error: "datos"}, 400); }
  const k = /^([1-9]\d{0,9})\.([0-9a-f]{40})$/.exec(d?.auth?.token || ""); if (!k) return da({error: "llave"}, 403);
  // Dota no siempre respeta los 8 segundos del archivo y puede llamar varias veces por segundo, hasta en el menú. Aquí se frena antes de molestar al servidor de datos:
  // en partida pasa uno cada 15 segundos y en el menú uno cada 5 minutos. Dota recibe siempre un 200, porque ante un error insiste sin parar.
  const r = resume(d, +k[1]), q = k[0], a = Date.now(), x = ULT.get(q), dura = r.s ? 15e3 : 3e5, bien = () => new Response("ok", {status: 200, headers: {"Content-Type": "text/plain", "Cache-Control": "no-store"}});
  if (x && a < x.hasta && (x.mal || x.s === r.s)) return bien();
  if (ULT.size > 5000) ULT.clear(); ULT.set(q, {hasta: a + dura, s: r.s});
  const c = globalThis.caches?.default, h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("gsi:" + q)))].slice(0, 16).map(y => y.toString(16).padStart(2, "0")).join(""), donde = `https://miescuadra.com/freno/${h}/${r.s}`;
  if (c) { if (await c.match(donde)) return bien(); await c.put(donde, new Response("1", {headers: {"Cache-Control": "public, max-age=" + dura / 1000}})); }
  try { if (!await lista.juega(+k[1], k[2], r)) ULT.set(q, {hasta: a + 3e5, mal: 1}); } catch (e) { console.error(e); ULT.set(q, {hasta: a + 6e4, mal: 1}); }
  return bien();
}
const ULT = new Map();
