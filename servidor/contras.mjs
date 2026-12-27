// Reúne partidas públicas de OpenDota y cuenta quién le gana a quién. Lo corre GitHub una vez al día (contras.yml) y guarda contras.json.
// contras.json: ids (los héroes), n (partidas de la fila contra la columna) y w (las que ganó la fila). Lo viejo va pesando menos, para seguir al parche.
import {readFileSync, writeFileSync} from "node:fs";
const VUELTAS = +(process.env.VUELTAS || 700), PAUSA = +(process.env.PAUSA || 1050), API = process.env.OPENDOTA || "https://api.opendota.com/api/", ARCH = "contras.json", duerme = t => new Promise(f => setTimeout(f, t));
const pide = async p => { for (let i = 0; i < 4; i++) { const r = await fetch(API + p, {signal: AbortSignal.timeout(20000)}).catch(() => null); if (r?.ok) return r.json(); console.log(p, r?.status || "nada"); await duerme(15000 * (i + 1)); } return null; };
const H = await pide("heroes"); if (!H?.length) process.exit(1); const ids = H.map(h => h.id).sort((a, b) => a - b), X = new Map(ids.map((h, i) => [h, i])), K = ids.length, n = Array(K * K).fill(0), w = Array(K * K).fill(0);
try { const v = JSON.parse(readFileSync(ARCH, "utf8")), k = v.ids.length; v.ids.forEach((a, i) => v.ids.forEach((b, j) => { const x = X.get(a), y = X.get(b); if (x === undefined || y === undefined) return; n[x * K + y] = v.n[i * k + j] * .9; w[x * K + y] = v.w[i * k + j] * .9; })); } catch (e) { console.log("sin datos de antes"); }
let ult = 0, van = 0, vistas = 0;
for (let i = 0; i < VUELTAS; i++) {
  const l = await pide("publicMatches" + (ult ? "?less_than_match_id=" + ult : "")); if (!Array.isArray(l) || !l.length) break; vistas += l.length; if (!i) console.log(JSON.stringify(l[0]));
  // Entre vuelta y vuelta se salta un poco: así salen partidas de varias horas y no solo de los últimos minutos.
  ult = Math.min(...l.map(m => m.match_id)) - 3000;
  for (const m of l) {
    if (![0, 7].includes(m.lobby_type) || m.game_mode !== 22 || !(m.duration > 1000) || typeof m.radiant_win !== "boolean") continue; const R = (m.radiant_team || []).map(h => X.get(h)), D = (m.dire_team || []).map(h => X.get(h)); if (R.length !== 5 || D.length !== 5 || [...R, ...D].includes(undefined)) continue; van++;
    for (const r of R) for (const d of D) { n[r * K + d]++; n[d * K + r]++; if (m.radiant_win) w[r * K + d]++; else w[d * K + r]++; }
  }
  if (i % 50 === 0) console.log(i, "vistas", vistas, "sirven", van); await duerme(PAUSA);
}
if (van < 200 && !process.env.PRUEBA) { console.log("muy pocas, no se guarda"); process.exit(1); }
writeFileSync(ARCH, JSON.stringify({at: Math.floor(Date.now() / 1000), ids, n: n.map(x => Math.round(x * 10) / 10), w: w.map(x => Math.round(x * 10) / 10)}) + "\n"); console.log("partidas", van, "media por pareja", Math.round(n.reduce((a, b) => a + b, 0) / K / (K - 1)));
