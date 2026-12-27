// Cuando el equipo crea un torneo, sale solo en el canal de anuncios de Discord.
// Hace falta el secreto DISCORD_ANUNCIOS en Cloudflare: la dirección del webhook de ese canal. Sin él no pasa nada. Quien tenga esa dirección puede escribir en el canal, por eso nunca va en el código.
import {ACCIONES} from "./sala.js";
import {Repe} from "./repe.js";
import {sesion} from "./personas.js";

const OK = /^(https:\/\/(ptb\.|canary\.)?discord(app)?\.com\/api\/webhooks\/\d{5,25}\/[\w-]{20,120}|http:\/\/127\.0\.0\.1:\d+\/\w+)$/;
const F = {ko: ["Eliminación directa", "Single elimination"], gr: ["Grupos y eliminación", "Groups, then knockout"], li: ["Liga, todos contra todos", "League, everyone plays everyone"]};
const llano = t => String(t).replace(/[\\*_~`|<>[\]]/g, "\\$&");   // el nombre lo escribe una persona: que no pueda poner enlaces

export function mensaje(T, img) {
  const f = F[T.f] || F.ko, h = Number.isFinite(T.ini) && T.ini > 0 ? `<t:${Math.floor(T.ini / 1000)}:F>` : "", c = T.ins ? 1 : 0, campos = [];
  if (h) campos.push({name: "Empieza / Starts", value: `${h}\nEn tu hora / In your local time`});
  campos.push({name: "Formato / Format", value: `${f[0]}, mejor de ${T.b}\n${f[1]}, best of ${T.b}`});
  campos.push(c ? {name: "Equipos / Teams", value: `Hasta ${T.ins} equipos de 5. Cada jugador usa su pase.\nUp to ${T.ins} teams of 5. Each player uses their pass.`} : {name: "Participan / Playing", value: String(T.parts?.length || 0)});
  return {
    username: "La Escuadra", allowed_mentions: {parse: []},
    embeds: [{title: `🏆 ${llano(T.n)}`.slice(0, 250), url: "https://miescuadra.com/#cup", color: 0xf3b83f,
      description: c ? "**Inscripción abierta.** Entra a la página, crea tu equipo o únete a uno.\n**Sign-ups are open.** Go to the site, create your team or join one." : "**Torneo nuevo.** Míralo en la página.\n**New tournament.** See it on the site.",
      fields: campos, ...img ? {image: {url: "attachment://cartel.jpg"}} : {thumbnail: {url: "https://miescuadra.com/arte/corona.jpg"}}}]
  };
}
async function publica(u, m, img) {
  for (let i = 0; i < 2; i++) {
    const f = img && new FormData(); if (f) { f.append("payload_json", JSON.stringify(m)); f.append("files[0]", new Blob([img], {type: "image/jpeg"}), "cartel.jpg"); }
    const r = await fetch(u, {method: "POST", ...f ? {body: f} : {headers: {"Content-Type": "application/json"}, body: JSON.stringify(m)}, signal: AbortSignal.timeout(15000)}); if (r.ok) return;
    if (r.status !== 429 && r.status < 500) return console.error("discord", r.status);
    await new Promise(f => setTimeout(f, Math.min(5000, (+r.headers.get("retry-after") || 1) * 1000)));
  }
}
// El cartel lo dibuja la página del que crea el torneo y llega un momento antes. Solo se guarda en memoria, unos minutos, y solo del equipo.
Repe.prototype.cartelPon = function (yo, t, b) {
  if (!this.nivel(yo) || this.torneo(t)) return false; const a = Date.now(), m = this.carteles ||= new Map(); for (const [k, x] of m) if (a - x.at > 3e5) m.delete(k); if (m.size >= 5) m.delete(m.keys().next().value);
  m.set(yo + ":" + t, {b, at: a}); return true;
};
// El número del próximo cartel. Cada uno se da una sola vez, aunque después se borre el torneo.
Repe.prototype.cartelN = function (yo) { if (!this.nivel(yo)) return -1; const n = this.lee("cartelN", 0); this.pone("cartelN", n + 1); return n; };
export async function cartel(req, u, lista, da, propio) {
  if (req.method === "GET" && u.searchParams.has("n")) { const yo = await sesion(req, lista), n = yo ? await lista.cartelN(yo) : -1; return n < 0 ? da({error: "permiso"}, 403) : da({n}); }
  if (req.method !== "POST" || !propio) return da({error: "origen"}, 403); const yo = await sesion(req, lista), t = u.searchParams.get("t") || ""; if (!yo) return da({error: "sesion"}, 401);
  if (!/^[\w-]{1,12}$/.test(t) || +(req.headers.get("Content-Length") || 1e9) > 15e5) return da({error: "datos"}, 400);
  const b = await req.arrayBuffer(), c = new Uint8Array(b); if (c.length > 15e5 || c[0] !== 255 || c[1] !== 216 || c[2] !== 255) return da({error: "imagen"}, 400);
  return await lista.cartelPon(yo, t, b) ? da({vale: 1}) : da({error: "permiso"}, 403);
}
const antes = ACCIONES.tor;
ACCIONES.tor = function (w, s, d) {
  const id = typeof d.c === "string" && d.c[0] === "t" ? d.c.slice(2) : "", nuevo = id && !this.torneo(id), r = antes.call(this, w, s, d), T = nuevo && this.torneo(id), u = this.env.DISCORD_ANUNCIOS;
  // Los simulados no se anuncian: solo los que se juegan de verdad.
  const k = s.id + ":" + id, img = T ? this.carteles?.get(k)?.b : null; if (T) this.carteles?.delete(k);
  if (T && (T.ins || T.real) && OK.test(u || "")) this.ctx.waitUntil(publica(u, mensaje(T, !!img), img).catch(e => console.error("discord", e.message)));
  return r;
};
