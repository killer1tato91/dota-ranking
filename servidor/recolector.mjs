// Corre en GitHub cada 10 minutos: pregunta a miescuadra.com a quién revisar, busca sus partidas en OpenDota y las entrega.
const WEB = process.env.WEB || "https://miescuadra.com", DOTA = process.env.OPENDOTA || "https://api.opendota.com/api/", PAUSA = +(process.env.PAUSA || 1100);
const CAMPOS = ["start_time", "duration", "kills", "deaths", "assists", "lobby_type", "game_mode"], duerme = t => new Promise(r => setTimeout(r, t));
async function firma() {
  if (process.env.FIRMA) return process.env.FIRMA;
  const r = await fetch(process.env.ACTIONS_ID_TOKEN_REQUEST_URL + "&audience=" + encodeURIComponent("https://miescuadra.com"), {headers: {Authorization: "Bearer " + process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}});
  if (!r.ok) throw Error("GitHub no dio la firma: " + r.status); return (await r.json()).value;
}
const F = await firma();
const web = async (o = {}) => { const r = await fetch(WEB + "/api/recoge", {...o, headers: {Authorization: "Bearer " + F, "Content-Type": "application/json", "User-Agent": "miescuadra-recolector"}, signal: AbortSignal.timeout(20000)}); if (!r.ok) throw Error("miescuadra.com contestó " + r.status); return r.json(); };
let fallos = 0;
async function dota(p) {
  for (let i = 0; i < 2; i++) {
    await duerme(PAUSA); const r = await fetch(DOTA + p, {headers: {"User-Agent": "miescuadra.com"}, signal: AbortSignal.timeout(20000)}).catch(() => null);
    if (r?.ok) { fallos = 0; return r.json(); }
    console.log("OpenDota contestó", r?.status || "nada"); if (r?.status === 404) return null; await duerme(PAUSA * 8);
  }
  fallos++; return null;
}
const {ids, med} = await web(); if (!ids) throw Error("La página no aceptó la firma."); console.log("Por revisar:", ids.length);
let n = 0;
for (const id of ids) {
  if (fallos > 2) { console.log("OpenDota pide calma. Se sigue en la próxima vuelta."); break; }
  const l = await dota(`players/${id}/matches?date=90&significant=0` + CAMPOS.map(x => "&project=" + x).join("")); if (!Array.isArray(l)) continue;
  const t = med.includes(id) ? await dota("players/" + id) : null;
  const o = l.filter(m => m && Number.isInteger(m.match_id) && Number.isInteger(m.start_time) && Number.isInteger(m.player_slot)).map(m => Object.fromEntries(["match_id", "player_slot", "radiant_win", ...CAMPOS].map(k => [k, m[k]])));
  try { n += (await web({method: "POST", body: JSON.stringify({id, l: o, med: t?.profile ? t.rank_tier ?? 0 : null})})).vale; } catch (e) { console.log(e.message); }
}
console.log("Al día:", n); if (ids.length && !n) process.exitCode = 1;
