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
const web = async (o = {}) => { const r = await fetch(WEB + "/api/recoge?n=1&j=1", {...o, headers: {...quien(o), "Content-Type": "application/json", "User-Agent": "miescuadra-recolector"}, signal: AbortSignal.timeout(20000)}); if (!r.ok) throw Error("miescuadra.com contestó " + r.status); return r.json(); };
const EMPIEZA = Date.now(), TIEMPO = +(process.env.TIEMPO || (LL ? 200 : 390)) * 1000, queda = () => Date.now() - EMPIEZA < TIEMPO;
let fallos = 0;
async function dota(p, post) {
  for (let i = 0; i < 2; i++) {
    await duerme(PAUSA); const r = await fetch(DOTA + p, {method: post ? "POST" : "GET", headers: {"User-Agent": "miescuadra.com"}, signal: AbortSignal.timeout(20000)}).catch(() => null);
    if (r?.ok) { fallos = 0; return r.json(); }
    console.log("OpenDota contestó", r?.status || "nada"); if (r?.status === 404) return null; await duerme(PAUSA * 8);
  }
  fallos++; return null;
}
const {ids, med, notas = [], mu = [], cada = 0, b = null} = await web(); if (!ids) { console.log(LL ? "Falta conectar este servidor: abre el enlace que dio el instalador." : "La página no aceptó la firma."); process.exit(3); } console.log("Por revisar:", ids.length);
let n = 0;
for (const id of ids) {
  if (fallos > 2) { console.log("OpenDota pide calma. Se sigue en la próxima vuelta."); break; }
  const l = await dota(`players/${id}/matches?date=90&significant=0` + CAMPOS.map(x => "&project=" + x).join("")); if (!Array.isArray(l)) continue;
  const t = med.includes(id) ? await dota("players/" + id) : null;
  const o = l.filter(m => m && Number.isInteger(m.match_id) && Number.isInteger(m.start_time) && Number.isInteger(m.player_slot)).map(m => Object.fromEntries(["match_id", "player_slot", "radiant_win", ...CAMPOS].map(k => [k, m[k]])));
  try { n += (await web({method: "POST", body: JSON.stringify({id, l: o, med: t?.profile ? t.rank_tier ?? 0 : null})})).vale; } catch (e) { console.log(e.message); }
}
console.log("Al día:", n); if (ids.length && !n) process.exitCode = 1;

// ---------- notas y lo normal en cada medalla (servidor/normal.js) ----------
// De cada partida solo viaja lo que hace falta para la nota. Va en grupos de 10.
const PC = ["gold_per_min", "xp_per_min", "last_hits_per_min", "kills_per_min", "hero_damage_per_min", "tower_damage", "hero_healing_per_min"];
const corta = (m, media = 0) => ({match_id: m.match_id, start_time: m.start_time, duration: m.duration, radiant_win: m.radiant_win, version: m.version || 0, media, players: m.players.map(p => ({...Object.fromEntries(["player_slot", "hero_id", "kills", "deaths", "assists", "last_hits", "gold_per_min", "rank_tier"].map(k => [k, p[k] ?? 0])), ...(media ? {} : {account_id: p.account_id || 0, lh10: p.lh_t?.length > 10 ? p.lh_t[10] : null, obs_placed: p.obs_placed ?? null, camps_stacked: p.camps_stacked ?? null}), benchmarks: Object.fromEntries(PC.map(k => [k, {pct: p.benchmarks?.[k]?.pct ?? null}]))}))});
// Las jugadas: 3, 4 o 5 bajas seguidas, 10 sin morir, Aegis robada y remontadas. Es igual a la de jugadas.js de la página.
function sacaJugadas(m, de) {
  const P = m.players || [], rad = p => p.player_slot < 128, out = [], num = (a, b) => a - b; if (!m.version) return out;
  const kl = P.map(p => (p.kills_log || []).map(x => [de(x.key), x.time]).filter(x => x[0]).sort((a, b) => a[1] - b[1])), cae = P.map(p => kl.flatMap((l, i) => rad(P[i]) === rad(p) ? [] : l.filter(x => x[0] === p.hero_id).map(x => x[1])).sort(num)), adv = m.radiant_gold_adv || [];
  P.forEach((p, i) => {
    if (!p.account_id) return; const l = kl[i], s = rad(p) ? 1 : -1, g = rad(p) === m.radiant_win ? 1 : 0;
    const pon = (c, v, k) => {
      const t0 = k[0][1], t1 = k.at(-1)[1], usa = new Map(), pel = (m.teamfights || []).filter(f => f.start - 3 <= t1 && f.end + 5 >= t0); let d = 0, o = 0; for (const f of pel) { d += f.players?.[i]?.damage || 0; o += f.players?.[i]?.gold_delta || 0; }
      const K = k.map(([h, t]) => { const q = P.findIndex(x => x.hero_id === h && rad(x) !== rad(p)), f = pel.find(f => f.start - 3 <= t && f.end + 5 >= t), l = Object.entries(f?.players?.[q]?.deaths_pos || {}).flatMap(([x, y]) => Object.keys(y).map(z => [+x, +z])), n = usa.get(h) || 0; usa.set(h, n + 1); return l[n] ? [h, t, ...l[n]] : [h, t]; });
      const vive = cae[i].some(t => t >= t0 && t <= t1 + 5) ? 0 : 1, q = Math.round((adv[Math.floor(Math.max(0, t0) / 60)] || 0) * s); out.push({id: p.account_id, h: p.hero_id, t: t0, c, v: Math.round(v + (c !== "ra" && vive ? 8 : 0) + (q < -5000 ? 8 : 0)), g, x: {k: K, d, o, s: vive, q}});
    };
    let a = []; const cierra = () => { if (a.length > 2) pon(a.length > 4 ? "5" : String(a.length), {3: 40, 4: 65, 5: 100}[a.length] || 100 + a.length * 2, a); a = []; }; for (const x of l) { if (a.length && x[1] - a.at(-1)[1] > 18) cierra(); a.push(x); } cierra();
    // Diez o más bajas sin morir.
    let r = [], mejor = []; for (const x of l) { if (r.length && cae[i].some(t => t > r.at(-1)[1] && t <= x[1])) r = []; r.push(x); if (r.length > mejor.length) mejor = [...r]; } if (mejor.length > 9) { pon("ra", Math.min(90, 46 + mejor.length * 2), mejor.slice(-5)); out.at(-1).x.n = mejor.length; }
  });
  for (const o of m.objectives || []) if (o.type === "CHAT_MESSAGE_AEGIS_STOLEN") { const p = P.find(x => x.player_slot === o.player_slot); if (p?.account_id) out.push({id: p.account_id, h: p.hero_id, t: o.time, c: "ro", v: 62, g: rad(p) === m.radiant_win ? 1 : 0, x: {k: [], q: Math.round((adv[Math.floor(o.time / 60)] || 0) * (rad(p) ? 1 : -1))}}); }
  // Remontada: el equipo que ganó llegó a estar 10 mil de oro abajo. Sale una sola, para el primero que esté en la página.
  const w = m.radiant_win ? 1 : -1, pe = Math.min(...adv.map(x => x * w), 0); if (pe <= -10000) { const t = adv.findIndex(x => x * w === pe) * 60; for (const p of P.filter(p => p.account_id && rad(p) === m.radiant_win).sort((a, b) => (b.kills + b.assists) / Math.max(1, b.deaths) - (a.kills + a.assists) / Math.max(1, a.deaths))) out.push({id: p.account_id, h: p.hero_id, t, c: "re", v: Math.round(Math.min(98, 50 + (-pe - 10000) / 500)), g: 1, x: {k: [], q: pe, a: adv.slice(0, 120).map(x => Math.round(x * w / 100))}}); }
  // Las de support no se miden en bajas: una pelea ganada en la que curó o salvó a los suyos, y una partida en la que estuvo en casi todo.
  P.forEach((p, i) => {
    if (!p.account_id) return; const eq = P.filter(x => rad(x) === rad(p)); if (![...eq].sort((a, b) => (a.last_hits || 0) - (b.last_hits || 0)).slice(0, 2).includes(p)) return; const g = rad(p) === m.radiant_win ? 1 : 0, s = rad(p) ? 1 : -1; let y = null;
    for (const f of m.teamfights || []) {
      const l = P.flatMap((q, n) => rad(q) === rad(p) ? kl[n].filter(x => x[1] >= f.start - 3 && x[1] <= f.end + 3) : []).sort((a, b) => a[1] - b[1]), mu = P.reduce((a, q, n) => a + (rad(q) === rad(p) ? cae[n].filter(t => t >= f.start - 3 && t <= f.end + 3).length : 0), 0), pr = kl[i].filter(x => x[1] >= f.start - 3 && x[1] <= f.end + 3).length, z = f.players?.[i] || {}, cu = z.healing || 0, sv = ["glimmer_cape", "force_staff", "hurricane_pike", "lotus_orb", "guardian_greaves", "mekansm", "pavise", "solar_crest", "wind_waker"].reduce((a, k) => a + (z.item_uses?.[k] || 0), 0);
      if (l.length < 3 || l.length - mu < 2 || pr > 1 || cu < 1200 && !sv) continue; const vi = cae[i].some(t => t >= f.start && t <= f.end + 5) ? 0 : 1, v = 44 + (l.length - 3) * 9 + Math.min(22, cu / 250) + Math.min(18, sv * 6) + vi * 6; if (y && y.v >= v) continue; const us = new Map();
      y = {id: p.account_id, h: p.hero_id, t: l[0][1], c: "su", v: Math.round(Math.min(118, v)), g, x: {k: l.slice(0, 8).map(([h, t]) => { const q = P.findIndex(x => x.hero_id === h && rad(x) !== rad(p)), o = Object.entries(f.players?.[q]?.deaths_pos || {}).flatMap(([a, b]) => Object.keys(b).map(c => [+a, +c])), n = us.get(h) || 0; us.set(h, n + 1); return o[n] ? [h, t, ...o[n]] : [h, t]; }), d: z.damage || 0, y: cu, z: sv, s: vi, q: Math.round((adv[Math.floor(Math.max(0, f.start) / 60)] || 0) * s)}};
    }
    if (y) out.push(y); const kt = eq.reduce((a, x) => a + (x.kills || 0), 0), pa = kt ? ((p.kills || 0) + (p.assists || 0)) / kt : 0; if (p.assists > 21 && pa >= .65) out.push({id: p.account_id, h: p.hero_id, t: -40 - i, c: "as", v: Math.round(Math.min(105, 42 + (p.assists - 22) * 1.6 + (pa - .65) * 60)), g, x: {k: [], n: p.assists, b: Math.round(pa * 100), y: p.hero_healing || 0, r: [p.kills || 0, p.deaths || 0, p.assists || 0]}});
  });
  // Las peores, para reírse: morir tres veces seguidas, pagar para revivir y caer enseguida, que te mate un creep, irse con cero bajas y perder una partida ganada.
  P.forEach((p, i) => {
    if (!p.account_id) return; const g = rad(p) === m.radiant_win ? 1 : 0, mu = kl.flatMap((l, q) => rad(P[q]) === rad(p) ? [] : l.filter(x => x[0] === p.hero_id).map(x => [P[q].hero_id, x[1]])).sort((a, b) => a[1] - b[1]), pon = (c, v, t, x) => out.push({id: p.account_id, h: p.hero_id, t, c, v: Math.round(Math.min(150, v)), g, x: {k: [], ...x, r: [p.kills || 0, p.deaths || 0, p.assists || 0]}});
    let b = []; for (let a = 0; a < mu.length; a++) { const l = mu.filter((x, q) => q >= a && x[1] - mu[a][1] <= 150); if (l.length > b.length) b = l; } if (b.length > 2) pon("mf", 44 + (b.length - 3) * 22 + (150 - b.at(-1)[1] + b[0][1]) / 5, b[0][1], {k: b.slice(0, 8)});
    let y = null; for (const x of p.buyback_log || []) { const q = mu.find(z => z[1] > x.time && z[1] - x.time <= 45); if (q && (!y || q[1] - x.time < y.z)) y = {t: x.time, z: q[1] - x.time, k: [q]}; } if (y) pon("mb", 58 + 45 - y.z, y.t, {k: y.k, z: y.z});
    const kb = Object.entries(p.killed_by || {}), su = r => kb.filter(x => r.test(x[0])).reduce((a, x) => a + x[1], 0), ne = su(/neutral/), ro = su(/roshan/), cr = su(/creep_(good|bad)guys/); if (ne || ro || cr) pon("mc", ne ? 54 + ne * 10 : ro ? 50 : 44 + cr * 10, -1 - i, {b: ne ? 1 : ro ? 2 : 3, n: ne || ro || cr});
    if (!p.kills && p.deaths > 8) pon("m0", 34 + p.deaths * 3, -20 - i, {n: p.deaths});
  });
  const pg = Math.max(...adv.map(x => -x * w), 0); if (pg >= 10000) { const t = adv.findIndex(x => -x * w === pg) * 60; for (const p of P.filter(p => p.account_id && rad(p) !== m.radiant_win).sort((a, b) => (a.kills + a.assists) / Math.max(1, a.deaths) - (b.kills + b.assists) / Math.max(1, b.deaths))) out.push({id: p.account_id, h: p.hero_id, t, c: "mt", v: Math.round(Math.min(110, 52 + (pg - 10000) / 400)), g: 0, x: {k: [], q: pg, a: adv.slice(0, 120).map(x => Math.round(-x * w / 100)), r: [p.kills || 0, p.deaths || 0, p.assists || 0]}}); }
  return out;
}
let heroes = null; const jug = async m => { if (!m.version) return []; if (!heroes) { const l = await dota("heroes"); if (!Array.isArray(l)) return undefined; heroes = new Map(l.map(h => [h.name, h.id])); } try { return sacaJugadas(m, k => heroes.get(k)); } catch (e) { console.log("jugadas", e.message); return []; } };
const sirve = m => m?.players?.length === 10 && typeof m.radiant_win === "boolean"; let bolsa = {notas: [], no: [], muestra: []}, dadas = 0, leer = 0;
async function manda(ya) { const k = bolsa.notas.length + bolsa.muestra.length + bolsa.no.length; if (!k || !ya && k < 10) return; const o = bolsa; bolsa = {notas: [], no: [], muestra: []}; try { dadas += (await web({method: "POST", body: JSON.stringify(o)})).vale; } catch (e) { console.log(e.message); } }
for (const id of notas) {
  if (fallos > 2 || !queda()) break; const m = await dota("matches/" + id); if (!sirve(m)) { if (!fallos) bolsa.no.push(id); await manda(); continue; } bolsa.notas.push({...corta(m), ju: await jug(m)}); await manda();
  // Sin leer la repetición faltan los wards y el minuto 10. Se pide y se mira en otra vuelta.
  if (!m.version && Date.now() / 1000 - m.start_time < 7 * 86400 && leer < (LL ? 2 : 25)) { leer++; await dota("request/" + id, 1); }
}
// Las más nuevas de la lista son casi todas de evento: se piden las de hace 3 a 20 horas. Los números de partida avanzan unos 16 por segundo.
for (const k of mu) {
  if (fallos > 2 || !queda() || !b) break; const l = await dota(`publicMatches?min_rank=${k * 10}&max_rank=${k * 10 + (k === 8 ? 9 : 5)}&less_than_match_id=${Math.round(b[0] + (Date.now() / 1000 - (3 + Math.random() * 17) * 3600 - b[1]) * 15.8)}`); if (!Array.isArray(l)) continue;
  for (const x of l.filter(q => q.lobby_type === 7 && q.game_mode === 22 && q.duration > 1200).slice(0, cada)) { if (fallos > 2 || !queda()) break; const m = await dota("matches/" + x.match_id); if (sirve(m) && !m.players.some(p => p.leaver_status > 1)) bolsa.muestra.push(corta(m, x.avg_rank_tier || k * 10)); await manda(); }
}
await manda(1); if (notas.length || mu.length) console.log("Notas:", notas.length, "encargadas. Entregadas:", dadas);
