// La app de Windows de La Escuadra: arranca con Windows, avisa y enseña las tarjetas encima de Dota 2.
// La app abre miescuadra.com/#app=<huella>; el dueño de la sesión pulsa Conectar y la app recoge su llave una sola vez con el secreto de esa huella.
// La llave es la misma que usa Dota (ver juego.js): solo sirve para leer sus avisos y mandar el estado de su partida.
import {leeIds} from "./ids.js";
import {ACCIONES} from "./sala.js";
import {Evento} from "./evento.js";
import {resume} from "./juego.js";
import {sesion, abre, pone, ANO1} from "./personas.js";

export const VERSION = 24, NUEVO = ["Mientras juegas ya no sale nada encima de Dota: ni avisos de actualización, ni el de jugada grabada, ni el cartel de Windows al grabar. Todo espera a que termines, para que la pantalla no parpadee.", "Nothing pops up over Dota while you play anymore: no update notices, no saved-play notice, no Windows banner when recording. It all waits until you are done, so the screen does not flicker."];
const PAGO = [20, 22, 24, 26, 28, 30, 32, 35], LEJOS = 15, dif = 6e5, huella = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 40);
const pasar = (a, b) => { for (let k = 1; k <= LEJOS; k++) if ((a.w + k) / (a.m + k) > b.w / b.m) return k; return 0; }, caer = (a, b) => { for (let k = 1; k <= LEJOS; k++) if (a.w / (a.m + k) < b.w / b.m) return k; return 0; };

export class App extends Evento {
  constructor(ctx, env) { super(ctx, env); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS appav (i INTEGER PRIMARY KEY AUTOINCREMENT, id INTEGER NOT NULL, at INTEGER NOT NULL, v TEXT NOT NULL)"); ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS appav_id ON appav (id, i)"); ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS appav_at ON appav (at)"); this.pares = new Map(); this.viva = new Map(); }
  une(h, id) { const a = Date.now(); for (const [k, x] of this.pares) if (a - x.at > dif) this.pares.delete(k); if (this.pares.size > 2000) return 0; this.pares.set(h, {id, at: a}); return 1; }
  // Pase de un solo uso para entrar en la app con la cuenta que ya está abierta en el navegador. Dura un minuto y solo sirve con el secreto de esa app.
  pase(h, id) { this.pases1 ||= new Map(); const a = Date.now(); for (const [k, x] of this.pases1) if (a - x.at > 6e4) this.pases1.delete(k); if (this.pases1.size > 2000) return ""; const t = [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, "0")).join(""); this.pases1.set(t, {h, id, at: a}); return t; }
  usaPase(t, h) { const x = this.pases1?.get(t); if (!x) return 0; this.pases1.delete(t); return x.h === h && Date.now() - x.at < 6e4 ? x.id : 0; }
  recoge1(h) { const x = this.pares.get(h); if (!x || Date.now() - x.at > dif) return null; this.pares.delete(h); this.pone("app-" + x.id, Date.now()); this.regala(x.id); return this.gsi(x.id); }
  // 10 ESCUDO por instalar la app, una sola vez por cuenta. No suma puntos para la Arcana.
  regala(id) { const k = `s-0-${id}-app`; if (this.q("SELECT 1 FROM pagosm WHERE k = ?", k).length) return; this.paga(k, id, 10, ["App instalada", "Conectaste la app de Windows"], ["App installed", "You connected the Windows app"]); this.q("UPDATE pagosm SET s = 0 WHERE k = ?", k); }
  // Todo aviso que va al teléfono va también a la app de quien la tiene.
  manda(ids, es, en, donde, ref = "") {
    super.manda(ids, es, en, donde, ref); this.soloApp(ids, es, en, donde, ref);
  }
  // A la campana de la página y a la app. La app tiene una conexión abierta y se le toca para que lo pida en ese momento. ref: la jugada que se abre al tocarlo.
  soloApp(ids, es, en, donde, ref = "") {
    const a = Date.now();
    for (const id of ids.slice(0, 500)) { const ap = a - this.lee("app-" + id, 0) < 12096e5; if (!ap && !this.persona(id)) continue; const i = this.q("INSERT INTO appav (id, at, v) VALUES (?, ?, ?) RETURNING i", id, a, JSON.stringify([es, en, donde, ref]))[0].i; if (ap) this.toca(id); this.aUno?.(id, {k: "avn", x: [i, a, es, en, donde, ref]}); }
  }
  // Lo que le pasó mientras no estaba va solo al entrar.
  alEntrar(w, id) { ACCIONES.avis.call(this, w, {id}); }
  toca(id) { for (const w of this.ctx.getWebSockets("ap" + id)) try { w.send("1"); } catch (e) {} }
  async fetch(req) {
    const k = /^([1-9]\d{0,9})\.([0-9a-f]{40})$/.exec(req.headers.get("X-Aviso") || ""); if (!k) return super.fetch(req); const id = +k[1]; if (this.lee("gsi-" + id, null)?.t !== k[2] || req.headers.get("Upgrade") !== "websocket") return new Response(null, {status: 403});
    const l = this.ctx.getWebSockets("ap" + id); for (const w of l.slice(0, Math.max(0, l.length - 2))) try { w.close(4000, "otra"); } catch (e) {}
    const [c, w] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(w, ["ap" + id]); w.serializeAttachment({mz: 1, ap: id}); return new Response(null, {status: 101, webSocket: c});
  }
  // Desde la app 18, Dota habla solo con la app (en la misma PC) y la app manda aquí lo justo por esta conexión: no gasta llamadas.
  webSocketMessage(w, m) {
    const s = w.deserializeAttachment(); if (!s?.ap) return super.webSocketMessage(w, m); if (typeof m !== "string" || m.length > 3e4) return;
    const a = Date.now(); this.ulapp ||= new Map(); if (a - (this.ulapp.get(s.ap) || 0) < 3000) return; if (this.ulapp.size > 5000) this.ulapp.clear(); this.ulapp.set(s.ap, a);
    let d; try { d = JSON.parse(m); } catch (e) { return; } const t = this.lee("gsi-" + s.ap, null)?.t; if (t && d && typeof d === "object") this.juega(s.ap, t, resume(d, s.ap));
  }
  // Mientras se eligen los héroes las tarjetas se quitan: tapan los nombres de arriba. Al cambiar de fase se le toca a la app para que lo sepa ya.
  juega(id, t, d) { const r = super.juega(id, t, d); if (r) { const an = this.jugando(id)?.e || 0, ah = d.s === 1 ? 1 : 0; if (d.s === 2 || d.s === 1) this.viva.set(id, {at: Date.now(), n: d.s === 2 ? d.n : null, e: ah, c: d.c, p: d.p, h: d.h, r: d.r, q: d.q}); else this.viva.delete(id); if (an !== ah) this.toca(id); if (this.viva.size > 5000) this.viva.clear(); } return r; }
  // Para la portada: quién está en partida, el minuto y el marcador. No sale quien lo quitó ni quien tiene sus datos cerrados.
  ahora(fuera) { const no = new Set(fuera), a = Date.now(), tr = new Set(this.q("SELECT id FROM vivos WHERE at > ?", a - 18e6).map(x => x.id)); return {l: [...this.viva].filter(([i, x]) => a - x.at < 9e4 && !no.has(i) && !this.lee("sinahora-" + i, 0)).slice(0, 30).map(([i, x]) => [i, this.apodo(i), x.e ? null : x.c || 0, Math.round((a - x.at) / 1000), x.p ? 1 : 0, x.h || 0, x.r?.[0] || 0, x.r?.[1] || 0, x.q || 0, tr.has(i) ? 1 : 0])}; }
  jugando(id) { const x = this.viva.get(id); return x && Date.now() - x.at < 9e4 ? x : null; }
  lineas(id, en, fuera) {
    const o = [], T = (a, b) => en ? b : a, pon = (p, c, x) => o.push([p, c, x]), no = new Set(fuera);
    const r = [...this.carga()].filter(([i, p]) => p.d?.[30]?.[0] >= 10 && !no.has(i)).map(([i, p]) => ({i, n: p.n, m: p.d[30][0], w: p.d[30][1], k: p.d[30][2]})).sort((a, b) => b.w / b.m - a.w / a.m || b.k - a.k), y = r.findIndex(x => x.i === id), p = r[y];
    if (p) {
      const A = r[y - 1], B = r[y + 1], s = A && pasar(p, A), c = B && pasar(B, p);
      if (s === 1) pon(0, 0, T(`Si ganas, pasas a ${A.n} y quedas en el puesto ${y}`, `Win and you pass ${A.n} to place ${y}`)); else if (s) pon(s < 4 ? 3 : 7, 0, T(`A ${s} victorias de pasar a ${A.n}`, `${s} wins away from passing ${A.n}`));
      if (A && this.jugando(A.i) && caer(A, p) === 1) pon(1, 0, T(`${A.n} está jugando: si pierde, lo pasas tú`, `${A.n} is playing: if they lose, you pass them`));
      if (c === 1) { const j = this.jugando(B.i); pon(j ? 0 : 4, 1, j ? T(`${B.n} está jugando: si gana, te quita el puesto ${y + 1}`, `${B.n} is playing: a win takes your place ${y + 1}`) : T(`${B.n} te quita el puesto ${y + 1} con 1 victoria`, `${B.n} takes your place ${y + 1} with 1 win`)); }
      if (B && caer(p, B) === 1) pon(2, 1, T(`Si pierdes, caes ante ${B.n}`, `Lose and you drop behind ${B.n}`));
    }
    const g = PAGO[Math.min(8, Math.max(1, Math.floor((this.q("SELECT tier FROM liga WHERE id = ?", id)[0]?.tier || 10) / 10))) - 1]; pon(2, 2, T(`Si ganas: unos ${g} ESCUDO, y ${Math.round(g * 1.5)} si eres el mejor de tu equipo`, `Win for about ${g} ESCUDO, or ${Math.round(g * 1.5)} as your team's best`));
    const M = this.mision(id), v = this.jugando(id)?.n, a = Date.now() / 1000;
    for (const x of M.mios) if (x.est === "activo" && x.vence > a) pon(1, 2, `${x.t[en ? 1 : 0]}: +${x.n} ESCUDO${v ? falta(x.q, v, T) : ""}`);
    for (const s of M.sem) if (s.va < s.x && s.va / s.x >= .7) pon(3, 2, T(`Misión de la semana: ${s.t[0]}. Llevas ${s.va}. +${s.n} ESCUDO`, `Weekly mission: ${s.t[1]}. You have ${s.va}. +${s.n} ESCUDO`));
    return {puesto: p ? y + 1 : 0, de: r.length, libres: Math.max(0, M.max - M.mios.filter(x => x.dia === M.dia).length), l: o.sort((x, z) => x[0] - z[0]).map(x => x.slice(1))};
  }
  // desde: el último aviso que la app ya enseñó. La primera vez (-1) no se repite nada viejo.
  async app(id, t, desde, en, fuera) {
    if (this.lee("gsi-" + id, null)?.t !== t) return null; await this.moneda(); const a = Date.now(); if (a - this.lee("app-" + id, 0) > 864e5) this.pone("app-" + id, a);
    this.q("DELETE FROM appav WHERE at < ?", a - 12096e5); const u = this.q("SELECT COALESCE(MAX(i), 0) AS i FROM appav WHERE id = ?", id)[0].i, l = desde < 0 ? [] : this.q("SELECT v FROM appav WHERE id = ? AND i > ? ORDER BY i DESC LIMIT 4", id, desde).reverse().map(x => JSON.parse(x.v));
    const j = !!this.jugando(id); this.nace ||= Date.now(); return {ver: j || Date.now() - this.nace < 12e4 ? 0 : VERSION, nombre: this.carga().get(id)?.n || String(id), juega: j ? 1 : 0, dota: this.vistosJ?.get(id) ? 1 : 0, cada: j ? 45 : 900, ult: u, av: l.map(x => [...x[en ? 1 : 0], x[2]]), ...this.lineas(id, en, fuera), ...(this.jugando(id)?.e ? {l: []} : {})};
  }
}
function falta(q, [k, d, a, u, o], T) {
  const f = []; if (q.k > k) f.push(T(`faltan ${q.k - k} asesinatos`, `${q.k - k} more kills`)); if (q.a > a) f.push(T(`faltan ${q.a - a} asistencias`, `${q.a - a} more assists`)); if (q.u > u) f.push(T(`faltan ${q.u - u} últimos golpes`, `${q.u - u} more last hits`)); if (q.o > o) f.push(T(`vas a ${o} de oro por minuto`, `you are at ${o} gold per minute`));
  if (q.d !== undefined) f.push(d > q.d ? T("ya no se cumple en esta", "no longer possible this match") : T(`puedes morir ${q.d - d === 1 ? "1 vez" : `${q.d - d} veces`} más`, `${q.d - d === 1 ? "1 death" : `${q.d - d} deaths`} left`));
  if (q.r && (k + a) / Math.max(1, d) < q.r) f.push(T(`tu KDA va en ${((k + a) / Math.max(1, d)).toFixed(1)}`, `your KDA is ${((k + a) / Math.max(1, d)).toFixed(1)}`));
  const x = f.join(", ") || (q.w ? T("solo falta ganar", "just win it") : T("ya lo tienes", "you have it")); return ". " + x[0].toUpperCase() + x.slice(1);
}

// GET /api/app con X-Codigo → la llave, si el dueño ya pulsó Conectar. GET con X-Llave → sus avisos. POST {h} con sesión → conecta esa app.
// GET /api/app/exe → el programa, bajado de Releases. Así la descarga sale de esta misma página y no abre GitHub.
export async function exe() {
  const r = await fetch("https://github.com/killer1tato91/dota-ranking/releases/latest/download/LaEscuadra.exe", {headers: {"User-Agent": "miescuadra.com"}, cf: {cacheTtl: 120}}); if (!r.ok) return new Response("", {status: 502});
  const h = {"Content-Type": "application/octet-stream", "Content-Disposition": 'attachment; filename="LaEscuadra.exe"', "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"}, n = r.headers.get("Content-Length"); if (n) h["Content-Length"] = n; return new Response(r.body, {headers: h});
}
export async function app(req, u, lista, da, propio, fuera) {
  if (req.method === "POST" && u.pathname !== "/api/app") {
    if (!propio || +(req.headers.get("Content-Length") || 1e9) > 300) return da({error: "origen"}, 403); const d = await req.json().catch(() => null);
    if (u.pathname === "/api/app/pase") { const yo = await sesion(req, lista); if (!yo) return da({error: "sesion"}, 401); if (!/^[0-9a-f]{40}$/.test(d?.h || "")) return da({error: "datos"}, 400); const t = await lista.pase(d.h, yo); return t ? da({t}) : da({error: "muchos"}, 429); }
    if (u.pathname !== "/api/app/entra" || !/^[0-9a-f]{48}$/.test(d?.t || "") || !/^[0-9a-f]{40}$/.test(d?.s || "")) return da({error: "datos"}, 400);
    const id = await lista.usaPase(d.t, await huella(d.s)); if (!id) return da({error: "pase"}, 403); const r = da({id}); r.headers.append("Set-Cookie", pone("__Host-escuadra", await abre(lista, id), ANO1)); return r;
  }
  if (req.method === "POST") {
    const yo = await sesion(req, lista); if (!yo) return da({error: "sesion"}, 401); const d = propio && +(req.headers.get("Content-Length") || 1e9) < 200 ? await req.json().catch(() => null) : null;
    return /^[0-9a-f]{40}$/.test(d?.h || "") ? da({vale: await lista.une(d.h, yo)}) : da({error: "datos"}, 400);
  }
  if (u.searchParams.has("v")) return da({ver: VERSION, nuevo: NUEVO});   // para avisar dentro de la app
  const c = req.headers.get("X-Codigo"), k = /^([1-9]\d{0,9})\.([0-9a-f]{40})$/.exec(req.headers.get("X-Llave") || "");
  if (/^[0-9a-f]{40}$/.test(c || "")) return da(await lista.recoge1(await huella(c)) || {espera: 1});
  if (!k) return da({error: "llave"}, 403); const n = Math.floor(+(u.searchParams.get("n") ?? -1));
  if (u.pathname === "/api/app/heroe") { const g = x => u.searchParams.get(x), r = await lista.heroe(+k[1], k[2], {e: leeIds(g("e")), a: leeIds(g("a")), y: Math.floor(+g("y")) || 0, r: [1, 2, 3, 4, 5].includes(+g("r")) ? +g("r") : 0, en: u.searchParams.has("en")}); return r ? da(r) : da({error: "llave"}, 403); }   // al elegir héroe, ver contra.js
  const r = await lista.app(+k[1], k[2], Number.isFinite(n) ? n : -1, u.searchParams.has("en"), await fuera()); return r ? da(r) : da({error: "llave"}, 403);
}

Object.assign(ACCIONES, {
  // Que tu partida salga o no en la portada mientras juegas.
  ahno(w, s, d) { if ("no" in d) this.pone("sinahora-" + s.id, d.no ? 1 : 0); this.da(w, {k: "ahno", no: this.lee("sinahora-" + s.id, 0) ? 1 : 0}); }
});

// La campana (campana.js): los últimos 60 de los 14 días que se guardan, y hasta cuál vio.
Object.assign(ACCIONES, {
  avis(w, s) { this.q("DELETE FROM appav WHERE at < ?", Date.now() - 12096e5); this.da(w, {k: "avis", v: this.lee("avi-" + s.id, 0), l: this.q("SELECT i, at, v FROM appav WHERE id = ? ORDER BY i DESC LIMIT 60", s.id).map(x => { const [es, en, d, r] = JSON.parse(x.v); return [x.i, x.at, es, en, d, r || ""]; })}); },
  avv(w, s, d) { const i = Math.floor(+d.i) || 0, m = this.q("SELECT COALESCE(MAX(i), 0) AS i FROM appav WHERE id = ?", s.id)[0].i; if (i > this.lee("avi-" + s.id, 0)) this.pone("avi-" + s.id, Math.min(i, m)); }
});
