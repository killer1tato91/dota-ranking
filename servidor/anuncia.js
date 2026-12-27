// Cuando el equipo crea un torneo, sale solo en el canal de anuncios de Discord.
// Hace falta el secreto DISCORD_ANUNCIOS en Cloudflare: la dirección del webhook de ese canal. Sin él no pasa nada. Quien tenga esa dirección puede escribir en el canal, por eso nunca va en el código.
import {ACCIONES} from "./sala.js";

const OK = /^(https:\/\/(ptb\.|canary\.)?discord(app)?\.com\/api\/webhooks\/\d{5,25}\/[\w-]{20,120}|http:\/\/127\.0\.0\.1:\d+\/\w+)$/;
const F = {ko: ["Eliminación directa", "Single elimination"], gr: ["Grupos y eliminación", "Groups, then knockout"], li: ["Liga, todos contra todos", "League, everyone plays everyone"]};
const llano = t => String(t).replace(/[\\*_~`|<>[\]]/g, "\\$&");   // el nombre lo escribe una persona: que no pueda poner enlaces

export function mensaje(T) {
  const f = F[T.f] || F.ko, h = Number.isFinite(T.ini) && T.ini > 0 ? `<t:${Math.floor(T.ini / 1000)}:F>` : "", c = T.ins ? 1 : 0, campos = [];
  if (h) campos.push({name: "Empieza / Starts", value: `${h}\nEn tu hora / In your local time`});
  campos.push({name: "Formato / Format", value: `${f[0]}, mejor de ${T.b}\n${f[1]}, best of ${T.b}`});
  campos.push(c ? {name: "Equipos / Teams", value: `Hasta ${T.ins} equipos de 5. Cada jugador usa su pase.\nUp to ${T.ins} teams of 5. Each player uses their pass.`} : {name: "Participan / Playing", value: String(T.parts?.length || 0)});
  return {
    username: "La Escuadra", allowed_mentions: {parse: []},
    embeds: [{title: `🏆 ${llano(T.n)}`.slice(0, 250), url: "https://miescuadra.com/#cup", color: 0xf3b83f,
      description: c ? "**Inscripción abierta.** Entra a la página, crea tu equipo o únete a uno.\n**Sign-ups are open.** Go to the site, create your team or join one." : "**Torneo nuevo.** Míralo en la página.\n**New tournament.** See it on the site.",
      fields: campos}]
  };
}
async function publica(u, m) {
  for (let i = 0; i < 2; i++) {
    const r = await fetch(u, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(m), signal: AbortSignal.timeout(10000)}); if (r.ok) return;
    if (r.status !== 429 && r.status < 500) return console.error("discord", r.status);
    await new Promise(f => setTimeout(f, Math.min(5000, (+r.headers.get("retry-after") || 1) * 1000)));
  }
}
const antes = ACCIONES.tor;
ACCIONES.tor = function (w, s, d) {
  const id = typeof d.c === "string" && d.c[0] === "t" ? d.c.slice(2) : "", nuevo = id && !this.torneo(id), r = antes.call(this, w, s, d), T = nuevo && this.torneo(id), u = this.env.DISCORD_ANUNCIOS;
  // Los simulados no se anuncian: solo los que se juegan de verdad.
  if (T && (T.ins || T.real) && OK.test(u || "")) this.ctx.waitUntil(publica(u, mensaje(T)).catch(e => console.error("discord", e.message)));
  return r;
};
