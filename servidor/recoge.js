// Las partidas se juntan aunque nadie tenga la página abierta: recolector.mjs le pregunta a OpenDota y las trae aquí.
// Corre en el servidor de La Escuadra cada 10 minutos y, de repuesto, en GitHub (.github/workflows/partidas.yml), que se salta muchas vueltas.
// No viajan claves: cada uno firma lo que manda, y aquí se comprueba la firma. La llave pública del servidor la conecta el dueño (rec, en canje.js).
import {Equipo} from "./equipo.js";
import {ACCIONES} from "./sala.js";
import {cuenta} from "./ranking.js";

const REPO = "killer1tato91/dota-ranking", EMISOR = "https://token.actions.githubusercontent.com", PARA = "https://miescuadra.com", DIA = 864e5, MINUTO = 6e4, POR_VIAJE = 60;
const des = t => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)), json = t => JSON.parse(new TextDecoder().decode(des(t)));
let llaves = null;

// Solo pasa el programa de este repositorio, desde la rama main.
export async function esGithub(req, env) {
  try {
    const [h, c, f] = (req.headers.get("Authorization") || "").replace(/^Bearer /, "").split("."), H = json(h), C = json(c), a = Date.now() / 1000;
    if (H.alg !== "RS256" || C.iss !== EMISOR || C.aud !== PARA || C.repository !== REPO || C.ref !== "refs/heads/main" || !["schedule", "workflow_dispatch", "workflow_run", "push"].includes(C.event_name) || !(C.exp > a) || !(C.nbf < a + 60)) return false;
    if (!llaves || Date.now() - llaves.at > 6 * 36e5 || !llaves.l.some(k => k.kid === H.kid) && Date.now() - llaves.at > MINUTO) {
      const r = await fetch((env.GITHUB_LLAVES || EMISOR) + "/.well-known/jwks", {signal: AbortSignal.timeout(8000)}); llaves = {at: Date.now(), l: (await r.json()).keys};
    }
    const k = llaves.l.find(x => x.kid === H.kid && x.kty === "RSA"); if (!k) return false;
    const p = {name: "RSASSA-PKCS1-v1_5", hash: "SHA-256"}, q = await crypto.subtle.importKey("jwk", {kty: "RSA", n: k.n, e: k.e}, p, false, ["verify"]);
    return await crypto.subtle.verify(p, q, des(f), new TextEncoder().encode(h + "." + c));
  } catch (e) { return false; }
}

// Firma del servidor: hora.firma sobre «método.hora.lo que manda». Vale 5 minutos.
export async function esServidor(req, lista, cuerpo) {
  try {
    const [t, f] = (req.headers.get("X-Firma") || "").split("."), k = f && Math.abs(Date.now() - +t) < 3e5 && await lista.recolector(); if (!k) return false;
    const p = Uint8Array.from(k.match(/../g), x => parseInt(x, 16));
    return await crypto.subtle.verify("Ed25519", await crypto.subtle.importKey("raw", p, "Ed25519", false, ["verify"]), des(f), new TextEncoder().encode(`${req.method}.${t}.${cuerpo}`));
  } catch (e) { return false; }
}

export class Recoge extends Equipo {
  recolector() { return this.lee("recolector", ""); }
  // El cupo gratis de OpenDota es de 3000 consultas al día y ESCUDO sale del mismo servidor; aquí se usan 1500. Si son muchos jugadores, cada uno se revisa con menos frecuencia.
  cupoRecoge() { return Math.max(1, +this.env.RECOGE_DIARIO || 1500); }
  gastoRecoge(n = 0) { const d = Math.floor(Date.now() / DIA), x = this.lee("recoge", {}), g = (x.d === d ? x.n : 0) + n; if (n) this.pone("recoge", {d, n: g, at: Date.now()}); return g; }
  pendientes(fuera, fijos) {
    this.siembra(fijos); const a = Date.now(), no = new Set(fuera), c = this.cupoRecoge(), g = [...this.carga()].filter(([id]) => !no.has(id)), act = p => a - p.visto < 3 * DIA, n = g.filter(([, p]) => act(p)).length;
    // Quien entró en los últimos 3 días va primero y se lleva el 70% del cupo.
    const cada = p => Math.max(9 * MINUTO, DIA * (act(p) ? n / (c * .7) : (g.length - n) / (c * .3)));
    const l = g.map(([id, p]) => [id, a - p.hecho - cada(p), this.vistosR?.get(id) || 0]).filter(x => x[1] >= 0 && a - x[2] > 8 * MINUTO).sort((x, y) => y[1] - x[1]).slice(0, Math.max(0, Math.min(POR_VIAJE, c - this.gastoRecoge()))).map(x => x[0]);
    this.vistosR ||= new Map(); if (this.vistosR.size > 5000) this.vistosR.clear(); for (const id of l) this.vistosR.set(id, a);
    this.gastoRecoge(l.length); return {ids: l, med: this.sinMedalla(l)};
  }
  async guarda(id, l, med) {
    const p = this.carga().get(id); if (!p) return 0;
    const d = cuenta(l), a = Date.now(); p.d = d; p.hecho = a; p.toca = Math.round(a + this.cada(p));
    this.q("UPDATE marcas SET toca = ?, hecho = ?, datos = ? WHERE id = ?", p.toca, a, JSON.stringify(d), id); this.q("DELETE FROM votos WHERE id = ?", id); this.listas = {};
    if (Number.isInteger(med) && med >= 0 && med <= 85) this.medalla(id, med);
    this.anotaFicha?.(id, l); await this.termino(id, l);
    return 1;
  }
  // La última partida, para los avisos al teléfono de quienes lo siguen. También la llama ranking.js.
  async termino(id, l) {
    const a = Date.now(), m = l.reduce((x, y) => y.start_time > (x?.start_time || 0) ? y : x, null), fin = m ? m.start_time + (m.duration || 0) : 0, quien = [...(await this.fijos()).keys()][0];
    if (quien && typeof m?.radiant_win === "boolean" && fin > a / 1000 - 10800) await ACCIONES.part.call(this, null, {id: quien}, {l: [[id, m.match_id, (m.player_slot < 128) === m.radiant_win ? 1 : 0, m.kills || 0, m.deaths || 0, m.assists || 0, fin]]});
  }
  // Cuándo pasó por última vez, para saber si está vivo.
  pulso() { const x = this.lee("recoge", {}); return {ultima: x.at || 0, hoy: x.d === Math.floor(Date.now() / DIA) ? x.n : 0}; }
}

// GET /api/recoge → a quién revisar. POST {id, l: [partidas], med} → lo que contestó OpenDota. Sin firma solo se ve cuándo pasó.
export async function recoge(req, env, lista, da, fuera, fijos) {
  const t = req.method === "POST" && +(req.headers.get("Content-Length") || 1e9) <= 2e6 ? await req.text() : "";
  if (!await esGithub(req, env) && !await esServidor(req, lista, t)) return req.method === "GET" ? da(await lista.pulso()) : da({error: "firma"}, 401);
  if (req.method === "GET" && new URL(req.url).searchParams.get("r")) return da(await lista.pideRepes());   // qué repeticiones leer, ver repe.js
  if (req.method === "GET" && new URL(req.url).searchParams.get("v")) return da({ids: await lista.pideMvps(await fuera())});   // de quién contar los MVP, ver vitrina.js y mvps.mjs
  if (req.method === "GET") { const p = await lista.pendientes(await fuera(), [...await fijos(env)]); return da(new URL(req.url).searchParams.get("n") ? {...p, ...await lista.encargo(!!req.headers.get("X-Firma"), !!new URL(req.url).searchParams.get("j"))} : p); }   // n=1: el recolector que también trae notas, ver normal.js
  if (!t) return da({error: "datos"}, 400);
  let d = null; try { d = JSON.parse(t); } catch (e) {}
  if (d?.mvps) return da(await lista.entregaMvps(d.mvps));
  if (d?.repe) return da({vale: await lista.entregaRepe(d.repe)});
  if (Array.isArray(d?.notas) || Array.isArray(d?.muestra)) return da({vale: await lista.entrega(d)});
  if (!Number.isInteger(d?.id) || !Array.isArray(d.l) || d.l.length > 5000 || !d.l.every(x => x && Number.isInteger(x.match_id) && Number.isInteger(x.start_time) && Number.isInteger(x.player_slot))) return da({error: "datos"}, 400);
  return da({vale: await lista.guarda(d.id, d.l, d.med)});
}
