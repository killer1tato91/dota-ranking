// Qué héroe sacar contra los que ya eligieron, y qué comprar después. Va encima de plan.js.
// contras.json: cuántas partidas públicas ganó cada héroe contra cada otro (lo junta contras.mjs una vez al día). reglas.json sale de compras.js.
import {Plan} from "./plan.js";
import {ACCIONES} from "./sala.js";
import D from "../contras.json";
import R from "./reglas.json";

const X = new Map(D.ids.map((h, i) => [h, i])), K = D.ids.length, H = new Map(R.h.map(x => [x[0], {id: x[0], n: x[1], a: x[2], cerca: x[3], t: x[4], sup: x[5], car: x[6]}])), PESO = 150, tope = (x, a, b) => Math.min(b, Math.max(a, x));
const FUE = D.ids.map((_, i) => { let n = 0, w = 0; for (let j = 0; j < K; j++) { n += D.n[i * K + j]; w += D.w[i * K + j]; } return (w + 100) / (n + 200); });
// Lo que gana un héroe contra otro: lo visto, tirando hacia lo que saldría por la fuerza general de los dos cuando hay pocas partidas.
export const contra1 = (a, b) => { const i = X.get(a), j = X.get(b); if (i === undefined || j === undefined) return .5; const es = tope(.5 + FUE[i] - FUE[j], .4, .6), n = D.n[i * K + j]; return (D.w[i * K + j] + es * PESO) / (n + PESO); };
const media = l => l.reduce((x, y) => x + y, 0) / l.length;

// La misma cuenta de compras.js, sin lo que se compra con cada héroe.
export function compra(rol, yo, ellos) {
  const q = {}, fuera = new Set(), sale = []; for (const h of ellos) for (const [k, v] of Object.entries(h.t)) q[k] = (q[k] || 0) + v;
  for (const [a, b, n] of [[1501, 3400, 2], [3401, 9999, 1], [0, 1500, 1]]) {
    const l = []; while (l.length < n) {
      let m = 0, e = null; for (const o of R.o) { const [k, , c, r, con, u] = o; if (c < a || c > b || !r[rol - 1] || fuera.has(k) || yo && u && !(u === "g" ? yo.a === "g" || yo.a === "u" : (u === "m") === !!yo.cerca)) continue; let p = 0; for (const [x, v] of Object.entries(con)) p += v * Math.min(q[x] || 0, 7); p *= r[rol - 1]; if (p > m) { m = p; e = o; } }
      if (!e || m < .9) break; l.push(e); fuera.add(e[0]); for (const g of R.par) if (g.includes(e[0])) g.forEach(x => fuera.add(x)); for (const x of Object.keys(e[4])) if (q[x]) q[x] *= 1 - Math.min(.6, e[4][x] * .55);
    } sale.push(...l);
  }
  return sale.map(o => ({k: o[0], n: o[1], c: o[2], con: ellos.map(h => [h.n, Math.max(0, ...Object.entries(o[4]).filter(([, v]) => v >= .3).map(([x, v]) => (h.t[x] || 0) * v))]).filter(x => x[1] >= .8).sort((x, y) => y[1] - x[1]).slice(0, 2).map(x => x[0])}));
}

export class Contra extends Plan {
  // Lo que cada quien juega: sus partidas de 90 días, de la copia que ya tiene la página.
  suyosH(id) { const c = this.partidas(id), o = new Map(); if (!c) return o; const h = c.c.indexOf("hero_id"), s = c.c.indexOf("player_slot"), r = c.c.indexOf("radiant_win"); for (const x of c.l) { if (!x[h] || x[r] === null) continue; const y = o.get(x[h]) || [0, 0]; y[0]++; if ((x[s] < 128) === !!x[r]) y[1]++; o.set(x[h], y); } return o; }
  deSupport(id) { const x = this.q("SELECT AVG(s) AS s, COUNT(*) AS n FROM (SELECT s FROM notas WHERE id = ? ORDER BY at DESC LIMIT 30)", id)[0]; return x?.n >= 5 ? x.s > .5 : null; }
  // Primero los que ya sabes jugar (4 partidas o más). Si no llegan a tres que valgan, se completa con otros de tu puesto.
  recomienda(id, e, a) {
    const ellos = e.filter(x => H.has(x)), no = new Set([...e, ...a]); if (!ellos.length) return []; const mios = this.suyosH(id), sup = this.deSupport(id), l = [];
    for (const h of H.values()) { if (no.has(h.id)) continue; const m = mios.get(h.id) || [0, 0], p = media(ellos.map(x => contra1(h.id, x))), se = m[0] >= 4; if (!se && sup !== null && !(sup ? h.sup : h.car || !h.sup)) continue; const d = ellos.map(x => [H.get(x).n, contra1(h.id, x)]).sort((x, y) => y[1] - x[1])[0]; l.push({h: h.id, n: h.n, p, m, se, d: d[0], v: p + (se ? .35 * ((m[1] + 5) / (m[0] + 10) - .5) : 0)}); }
    l.sort((x, y) => y.v - x.v); const s = l.filter(x => x.se && x.p >= .485).slice(0, 3); return [...s, ...l.filter(x => !x.se).slice(0, 3 - s.length)].slice(0, 3).map(({v, ...x}) => x);
  }
  // Para la tarjeta sobre Dota: líneas cortas. Sin héroe todavía, los tres que convienen; con héroe, qué comprar.
  async heroe(id, t, {e, a, y, r, en}) {
    if (this.lee("gsi-" + id, null)?.t !== t) return null; if (!this.conTodo(id)) return {ab: 0, l: []}; const T = (x, z) => en ? z : x, ellos = e.map(x => H.get(x)).filter(Boolean), nom = l => l.length > 1 ? l.slice(0, -1).join(", ") + T(" y ", " and ") + l.at(-1) : l.join(""); if (!ellos.length) return {ab: 1, l: []};
    const cab = ["2", T("Contra ", "Against ") + (ellos.length > 3 ? T("su equipo", "their team") : nom(ellos.map(x => x.n)))];
    if (y && H.has(y)) { const rol = r || (this.deSupport(id) ? 5 : 1); return {ab: 1, l: [cab, ...compra(rol, H.get(y), ellos).slice(0, 3).map(x => ["0", `${x.n}${x.con.length ? T(", por ", ", for ") + nom(x.con) : ""}`])]}; }
    return {ab: 1, l: [cab, ...this.recomienda(id, e, a).map((x, i) => ["0", `${i + 1}. ${x.n}: ${T("gana el", "wins")} ${Math.round(x.p * 100)}%${x.se ? T(`. Tú, ${x.m[1]} de ${x.m[0]}`, `. You, ${x.m[1]} of ${x.m[0]}`) : ""}`])]};
  }
}
const ids = (l, n) => (Array.isArray(l) ? l : []).filter(x => H.has(x)).slice(0, n);

Object.assign(ACCIONES, {
  // Desde «Qué comprar». Gratis, el primero; con la prueba o la suscripción, los tres.
  contra(w, s, d) { const e = ids(d.e, 5), todo = this.conTodo(s.id), l = this.recomienda(s.id, e, ids(d.a, 5)); this.da(w, {k: "contra", e, ab: todo ? 1 : 0, l: todo ? l : l.slice(0, 1), n: Math.round(media(D.n.filter(x => x > 0)) || 0)}); }
});
