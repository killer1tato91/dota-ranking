// Dónde se guardan los videos. El primero es el nuestro; los demás son cubos S3 de fuera que se encienden solos al poner sus cuatro datos en Cloudflare:
// B2_URL, B2_CUBO, B2_ID y B2_CLAVE para Backblaze; TG_URL, TG_CUBO, TG_ID y TG_CLAVE para Tigris. El tope queda un poco por debajo de lo gratis para no pagar nunca.
const FUERA = [["b2", "B2", 9.4e9], ["tg", "TG", 4.6e9]], enc = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const sha = async t => hex(await crypto.subtle.digest("SHA-256", enc.encode(t))), hmac = async (k, t) => new Uint8Array(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", k, {name: "HMAC", hash: "SHA-256"}, false, ["sign"]), enc.encode(t)));
const datos = (env, s) => { const p = FUERA.find(x => x[0] === s)?.[1], g = k => String(env[p + k] || "").trim(); return p && g("_URL") && g("_CUBO") && g("_ID") && g("_CLAVE") ? {url: g("_URL").replace(/^(?!https?:)/, "https://").replace(/\/+$/, ""), cubo: g("_CUBO"), id: g("_ID"), clave: g("_CLAVE")} : null; };
export const sitios = env => { const n = +env.VID_TOPE || 0; return [["", n || 4e9], ...FUERA.filter(x => datos(env, x[0])).map(x => [x[0], n || x[2]])]; };
// Petición firmada, igual para todos los que hablan S3.
export async function s3(env, s, met, k, cuerpo, ver) {
  const c = datos(env, s); if (!c) throw Error("sitio " + s); const b = new URL(c.url), vh = s === "tg" && !/^[\d.]+$/.test(b.hostname), u = new URL(vh ? `${b.protocol}//${c.cubo}.${b.host}/v/${k}.mp4` : `${c.url}/${c.cubo}/v/${k}.mp4`);   // Tigris quiere el cubo delante del dominio
  if (ver) u.search = "versionId=" + encodeURIComponent(ver);
  const reg = /^s3\.([a-z0-9-]+)\.backblazeb2\.com$/.exec(u.hostname)?.[1] || "auto", f = new Date().toISOString().replace(/[-:]|\.\d{3}/g, ""), d = f.slice(0, 8), amb = `${d}/${reg}/s3/aws4_request`, H = {host: u.host, "x-amz-content-sha256": "UNSIGNED-PAYLOAD", "x-amz-date": f}, nom = Object.keys(H).join(";");
  const can = [met, u.pathname, u.search.slice(1), ...Object.entries(H).map(([a, b]) => `${a}:${b}`), "", nom, "UNSIGNED-PAYLOAD"].join("\n"); let q = enc.encode("AWS4" + c.clave); for (const x of [d, reg, "s3", "aws4_request"]) q = await hmac(q, x);
  const fir = hex(await hmac(q, ["AWS4-HMAC-SHA256", f, amb, await sha(can)].join("\n")));
  return fetch(u, {method: met, body: cuerpo, headers: {"x-amz-content-sha256": H["x-amz-content-sha256"], "x-amz-date": f, Authorization: `AWS4-HMAC-SHA256 Credential=${c.id}/${amb}, SignedHeaders=${nom}, Signature=${fir}`, ...(cuerpo ? {"Content-Type": "video/mp4"} : {})}, signal: AbortSignal.timeout(25000)});
}
