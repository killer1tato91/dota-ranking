// Cuenta los MVP de cada jugador, partida por partida, de la más nueva a la más vieja. Corre en GitHub (.github/workflows/mvp.yml). Ver vitrina.js.
import {leeMvp} from "./leemvp.js";
const WEB = process.env.WEB || "https://miescuadra.com", DOTA = "https://api.opendota.com/api/", T0 = Date.now(), TIEMPO = +(process.env.TIEMPO || 1500) * 1000, duerme = t => new Promise(r => setTimeout(r, t));
let F = "", FA = 0; async function firma() {   // la firma de GitHub dura poco: se pide otra cada 4 minutos
  if (F && Date.now() - FA < 24e4) return F; const r = await fetch(process.env.ACTIONS_ID_TOKEN_REQUEST_URL + "&audience=" + encodeURIComponent("https://miescuadra.com"), {headers: {Authorization: "Bearer " + process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}}); F = (await r.json()).value; FA = Date.now(); return F;
}
const web = async (o = {}) => { const r = await fetch(WEB + "/api/recoge?v=1", {...o, headers: {Authorization: "Bearer " + await firma(), "Content-Type": "application/json", "User-Agent": "miescuadra-recolector"}, signal: AbortSignal.timeout(30000)}); if (!r.ok) throw Error("miescuadra.com contestó " + r.status); return r.json(); }, manda = mvps => web({method: "POST", body: JSON.stringify({mvps})});
let malo = 0; async function dota(p) { for (const e of [1100, 9000, 30000]) { await duerme(e); const r = await fetch(DOTA + p, {headers: {"User-Agent": "miescuadra.com"}, signal: AbortSignal.timeout(20000)}).catch(() => null); if (r?.ok) { malo = 0; return r.json(); } if (r?.status === 404) return null; } malo++; return undefined; }
const {ids} = await web(), falta = new Set(); console.log("Jugadores:", ids.length);
for (const id of ids) { if (malo > 1) break; const l = await dota(`players/${id}/matches?significant=0&project=player_slot`); if (Array.isArray(l) && l.length) for (const m of (await manda({id, l: l.map(x => [x.match_id, x.player_slot])})).faltan) falta.add(m); }
const L = [...falta].sort((a, b) => b - a); console.log("Partidas por mirar:", L.length); let h = [], n = 0, no = 0; const suelta = async () => { if (h.length) { await manda({h}); h = []; } };
for (const m of L) {
  if (Date.now() - T0 > TIEMPO || malo > 1) break; const x = await dota("matches/" + m); if (x === undefined) continue; const vieja = !x || Date.now() / 1000 - x.start_time > 3 * 86400;
  if (!x?.replay_salt) { if (vieja) { h.push({m, no: 1}); no++; } } else {
    const r = await fetch(`http://replay${x.cluster}.valve.net/570/${m}_${x.replay_salt}.meta.bz2`, {signal: AbortSignal.timeout(20000)}).catch(() => null);
    if (r?.ok) try { h.push({m, l: leeMvp(new Uint8Array(await r.arrayBuffer()), m)}); n++; } catch (e) { console.log(m, e.message); if (vieja) { h.push({m, no: 1}); no++; } } else if (r?.status === 404 && vieja) { h.push({m, no: 1}); no++; } else console.log(m, "Valve", r?.status || "nada");
  } if (h.length >= 20) await suelta();
} await suelta(); console.log("Leídas:", n, "sin archivo:", no, "quedan:", L.length - n - no);
