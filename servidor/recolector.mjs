// Corre en el servidor de La Escuadra (y de repuesto en GitHub): pregunta a miescuadra.com a quién revisar, busca sus partidas en OpenDota y las entrega.
import crypto from "node:crypto";
import fs from "node:fs";

const WEB = process.env.WEB || "https://miescuadra.com", DOTA = process.env.OPENDOTA || "https://api.opendota.com/api/", PAUSA = +(process.env.PAUSA || 1100);
const CAMPOS = ["start_time", "duration", "kills", "deaths", "assists", "lobby_type", "game_mode", "hero_id", "gold_per_min", "last_hits", "hero_damage", "tower_damage", "hero_healing"], duerme = t => new Promise(r => setTimeout(r, t));
async function firma() {
  if (process.env.FIRMA) return process.env.FIRMA;
  const r = await fetch(process.env.ACTIONS_ID_TOKEN_REQUEST_URL + "&audience=" + encodeURIComponent("https://miescuadra.com"), {headers: {Authorization: "Bearer " + process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}});
  if (!r.ok) throw Error("GitHub no dio la firma: " + r.status); return (await r.json()).value;
}
// En el servidor hay una llave propia, creada allí. Solo sale la parte pública, que se conecta una vez desde la página.
const LL = process.env.LLAVE && crypto.createPrivateKey(fs.existsSync(process.env.LLAVE) ? fs.readFileSync(process.env.LLAVE) : (() => { const p = crypto.generateKeyPairSync("ed25519").privateKey.export({type: "pkcs8", format: "pem"}); fs.writeFileSync(process.env.LLAVE, p, {mode: 0o600}); return p; })());
if (process.argv[2] === "llave") { console.log(WEB + "/#servidor=" + Buffer.from(crypto.createPublicKey(LL).export({format: "jwk"}).x, "base64url").toString("hex")); process.exit(0); }
const F = LL ? "" : await firma();
const quien = o => { if (!LL) return {Authorization: "Bearer " + F}; const t = Date.now(); return {"X-Firma": t + "." + crypto.sign(null, Buffer.from(`${o.method || "GET"}.${t}.${o.body || ""}`), LL).toString("base64url")}; };
const web = async (o = {}) => { const r = await fetch(WEB + "/api/recoge", {...o, headers: {...quien(o), "Content-Type": "application/json", "User-Agent": "miescuadra-recolector"}, signal: AbortSignal.timeout(20000)}); if (!r.ok) throw Error("miescuadra.com contestó " + r.status); return r.json(); };
let fallos = 0;
async function dota(p) {
  for (let i = 0; i < 2; i++) {
    await duerme(PAUSA); const r = await fetch(DOTA + p, {headers: {"User-Agent": "miescuadra.com"}, signal: AbortSignal.timeout(20000)}).catch(() => null);
    if (r?.ok) { fallos = 0; return r.json(); }
    console.log("OpenDota contestó", r?.status || "nada"); if (r?.status === 404) return null; await duerme(PAUSA * 8);
  }
  fallos++; return null;
}
const {ids, med} = await web(); if (!ids) { console.log(LL ? "Falta conectar este servidor: abre el enlace que dio el instalador." : "La página no aceptó la firma."); process.exit(3); } console.log("Por revisar:", ids.length);
let n = 0;
for (const id of ids) {
  if (fallos > 2) { console.log("OpenDota pide calma. Se sigue en la próxima vuelta."); break; }
  const l = await dota(`players/${id}/matches?date=90&significant=0` + CAMPOS.map(x => "&project=" + x).join("")); if (!Array.isArray(l)) continue;
  const t = med.includes(id) ? await dota("players/" + id) : null;
  const o = l.filter(m => m && Number.isInteger(m.match_id) && Number.isInteger(m.start_time) && Number.isInteger(m.player_slot)).map(m => Object.fromEntries(["match_id", "player_slot", "radiant_win", ...CAMPOS].map(k => [k, m[k]])));
  try { n += (await web({method: "POST", body: JSON.stringify({id, l: o, med: t?.profile ? t.rank_tier ?? 0 : null})})).vale; } catch (e) { console.log(e.message); }
}
console.log("Al día:", n); if (ids.length && !n) process.exitCode = 1;
