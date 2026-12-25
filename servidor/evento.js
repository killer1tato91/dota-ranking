// Eventos sorpresa: se abren solos, a una hora distinta cada día. Se entra pagando ESCUDO y gana quien haga la mejor partida de Dota.
// El bote son las entradas más un regalo de la casa. Cuentan solo partidas de verdad, igual que las misiones (ver misiones.js).
// Lo que se gana aquí es para gastar en la página: no cuenta para los premios de verdad (ver base en canje.js), así la entrada nunca es una apuesta por algo con valor en dinero.
import {Misiones, sirve, gano, mezcla, diaDe} from "./misiones.js";
import {ACCIONES} from "./sala.js";

const DIA = 86400, HORA = 3600, ESPERA = 3 * HORA, CIERRA = 1800, MINIMO = 4, seg = () => Math.floor(Date.now() / 1000);
// h: el héroe que sale de fondo. f: lo que vale una partida. todo: 1 si se suman todas en lugar de contar la mejor.
const kda = m => Math.round(((m.kills || 0) + (m.assists || 0)) / Math.max(1, m.deaths || 0) * 10) / 10, T = {
  k: {h: 44, n: ["La cacería", "The hunt"], t: ["Más asesinatos en una partida", "Most kills in one match"], u: ["asesinatos", "kills"], f: m => m.kills},
  a: {h: 5, n: ["Manos amigas", "Helping hands"], t: ["Más asistencias en una partida", "Most assists in one match"], u: ["asistencias", "assists"], f: m => m.assists},
  r: {h: 74, n: ["Sin un rasguño", "Untouched"], t: ["El mejor KDA en una partida ganada", "Best KDA in a won match"], u: ["de KDA", "KDA"], f: m => gano(m) ? kda(m) : 0},
  h: {h: 22, n: ["Tormenta de golpes", "Storm of blows"], t: ["Más daño a héroes en una partida", "Most hero damage in one match"], u: ["de daño", "damage"], f: m => m.hero_damage},
  t: {h: 53, n: ["Derriba torres", "Tower breaker"], t: ["Más daño a torres en una partida", "Most tower damage in one match"], u: ["de daño", "damage"], f: m => m.tower_damage},
  s: {h: 50, n: ["Manos que curan", "Healing hands"], t: ["Más curación en una partida", "Most healing in one match"], u: ["curados", "healed"], f: m => m.hero_healing},
  o: {h: 73, n: ["Fiebre del oro", "Gold rush"], t: ["Más oro por minuto en una partida ganada", "Most gold per minute in a won match"], u: ["de oro por minuto", "gold per minute"], f: m => gano(m) ? m.gold_per_min : 0},
  u: {h: 1, n: ["Dueño de la línea", "Lane owner"], t: ["Más últimos golpes en una partida", "Most last hits in one match"], u: ["últimos golpes", "last hits"], f: m => m.last_hits},
  w: {h: 49, n: ["Imparable", "Unstoppable"], t: ["Más victorias mientras dure", "Most wins while it lasts"], u: ["victorias", "wins"], todo: 1, f: m => gano(m) ? 1 : 0}
};
// Qué sale cada día: uno de 24 horas y, algunos días, uno relámpago de 5 horas.
export function delDia(dia) {
  const x = i => mezcla(`evento.${dia}.${i}`), c = Object.keys(T), a = dia * DIA + 18000, l = [{id: dia * 10, m: c[x(1) % c.length], p: [20, 30, 50][x(2) % 3], ini: a + x(3) % (14 * 60) * 60, dura: DIA}];
  if (x(4) % 10 < 4) l.push({id: dia * 10 + 1, m: ["k", "a", "h", "t"][x(5) % 4], p: 10, ini: a + 14 * HORA + x(6) % 300 * 60, dura: 5 * HORA}); return l;
}
const REPARTO = n => n < 4 ? [1] : n < 8 ? [.65, .35] : [.5, .3, .2];

export class Evento extends Misiones {
  constructor(ctx, env) {
    super(ctx, env); const q = ctx.storage.sql;
    q.exec("CREATE TABLE IF NOT EXISTS eventos (id INTEGER PRIMARY KEY, m TEXT NOT NULL, p INTEGER NOT NULL, ini INTEGER NOT NULL, fin INTEGER NOT NULL, est TEXT NOT NULL, res TEXT NOT NULL DEFAULT '[]')");
    q.exec("CREATE TABLE IF NOT EXISTS entradas (ev INTEGER NOT NULL, quien INTEGER NOT NULL, at INTEGER NOT NULL, sig TEXT NOT NULL UNIQUE, pun REAL NOT NULL DEFAULT 0, PRIMARY KEY (ev, quien))");
  }
  // Abre los que tocan y cierra los que acabaron.
  eventos() {
    const a = seg(), d = diaDe(a);
    for (const x of [...delDia(d - 1), ...delDia(d)]) if (a >= x.ini && a < x.ini + x.dura - CIERRA && !this.q("SELECT 1 FROM eventos WHERE id = ?", x.id).length) {
      this.q("INSERT INTO eventos (id, m, p, ini, fin, est) VALUES (?, ?, ?, ?, ?, 'abierto')", x.id, x.m, x.p, x.ini, x.ini + x.dura); const e = T[x.m];
      for (const y of this.todas()) this.da(y.w, {k: "evn", id: x.id, n: e.n, t: e.t, p: x.p});
      const antes = this.q("SELECT DISTINCT quien FROM entradas WHERE at > ?", a - 30 * DIA).map(y => y.quien); if (antes.length) this.manda(antes, ["Evento sorpresa: " + e.n[0], `${e.t[0]}. Entrada: ${x.p} ESCUDO.`], ["Surprise event: " + e.n[1], `${e.t[1]}. Entry: ${x.p} ESCUDO.`], "eventos");
    }
    for (const x of this.q("SELECT * FROM eventos WHERE est = 'abierto' AND fin < ?", a - ESPERA)) this.cierraEvento(x);
  }
  bote(x) { const n = this.q("SELECT COUNT(*) AS n FROM entradas WHERE ev = ?", x.id)[0].n; return {jug: n, bono: n >= MINIMO ? Math.min(100, n * 10) : 0, bote: n * x.p + (n >= MINIMO ? Math.min(100, n * 10) : 0)}; }
  cierraEvento(x) {
    const l = this.q("SELECT quien, pun, at FROM entradas WHERE ev = ? ORDER BY pun DESC, at", x.id), con = l.filter(y => y.pun > 0), {bote} = this.bote(x), e = T[x.m]; let res = [];
    if (l.length < 2 || !con.length) { for (const y of l) this.pagaEvento(x, y.quien, x.p); res = l.map(y => [y.quien, y.pun, x.p]); if (l.length) this.manda(l.map(y => y.quien), ["Evento anulado: " + e.n[0], `No hubo con quién competir. Te devolvemos tus ${x.p} ESCUDO.`], ["Event cancelled: " + e.n[1], `There was nobody to compete with. You get your ${x.p} ESCUDO back.`], "eventos"); }
    else {
      const r = REPARTO(l.length).slice(0, con.length).map(k => Math.floor(bote * k)); r[0] += bote - r.reduce((a, b) => a + b, 0);
      l.forEach((y, i) => { const n = y.pun > 0 && r[i] || 0; if (n) this.pagaEvento(x, y.quien, n); res.push([y.quien, y.pun, n]); this.manda([y.quien], n ? [`Quedaste ${i + 1}.º en ${e.n[0]}`, `Ganaste ${n} ESCUDO.`] : ["Terminó " + e.n[0], `Quedaste en el puesto ${i + 1} de ${l.length}.`], n ? [`You placed ${i + 1} in ${e.n[1]}`, `You won ${n} ESCUDO.`] : [e.n[1] + " is over", `You placed ${i + 1} of ${l.length}.`], "eventos"); });
    }
    this.q("UPDATE eventos SET est = 'cerrado', res = ? WHERE id = ?", JSON.stringify(res), x.id);
  }
  // El servidor de la moneda paga como mucho 100 por renglón. s = 2: pagado con suscripción, pero sin puntos.
  pagaEvento(x, id, n) { for (let i = 0; n > 0; i++, n -= 100) this.q("INSERT OR IGNORE INTO pagosm (k, quien, n, at, s) VALUES (?, ?, ?, ?, ?)", `s-${x.id}-${id}-ev${i.toString(36)}`, id, Math.min(100, n), seg(), this.susc(id) ? 2 : 0); }
  evalua(id, l) {
    super.evalua(id, l);
    for (const x of this.q("SELECT e.*, n.at FROM entradas n JOIN eventos e ON e.id = n.ev WHERE n.quien = ? AND e.est = 'abierto'", id)) {
      const e = T[x.m], v = l.filter(m => sirve(m) && m.start_time >= x.at && m.start_time + m.duration <= x.fin).map(e.f).filter(n => Number.isFinite(n) && n > 0); if (!v.length) continue;
      this.q("UPDATE entradas SET pun = MAX(pun, ?) WHERE ev = ? AND quien = ?", e.todo ? v.reduce((a, b) => a + b, 0) : Math.max(...v), x.id, id);
    }
  }
  verEventos(id) {
    this.eventos();
    return {k: "evs", ahora: seg(), l: this.q("SELECT * FROM eventos ORDER BY est, ini DESC LIMIT 6").map(x => {
      const e = T[x.m], mia = this.q("SELECT pun, at FROM entradas WHERE ev = ? AND quien = ?", x.id, id)[0], fin = x.est === "cerrado", top = fin ? JSON.parse(x.res) : this.q("SELECT quien, pun FROM entradas WHERE ev = ? ORDER BY pun DESC, at LIMIT 10", x.id).map(y => [y.quien, y.pun, 0]);
      return {id: x.id, h: e.h, n: e.n, t: e.t, u: e.u, p: x.p, ini: x.ini, fin: x.fin, cierra: x.fin - CIERRA, est: x.est, ...this.bote(x), min: MINIMO, rep: REPARTO(this.bote(x).jug), yo: mia ? {pun: mia.pun} : 0, top: top.slice(0, 10).map(y => [y[0], this.apodo(y[0]), y[1], y[2]])};
    })};
  }
  monedero() { this.eventos(); return super.monedero(); }
}

Object.assign(ACCIONES, {
  ev(w, s) { this.da(w, this.verEventos(s.id)); },
  // El navegador ya pagó la entrada: se comprueba en la red antes de apuntarlo.
  async evf(w, s, d) {
    const x = Number.isInteger(d.ev) && this.q("SELECT * FROM eventos WHERE id = ?", d.ev)[0]; if (!x || typeof d.sig !== "string" || !/^[1-9A-HJ-NP-Za-km-z]{60,90}$/.test(d.sig)) return;
    const ya = this.q("SELECT sig FROM entradas WHERE ev = ? AND quien = ?", x.id, s.id)[0]; if (ya) { this.da(w, {k: "evr", ev: x.id, r: "si"}); return this.da(w, this.verEventos(s.id)); }
    const m = await this.moneda(), wal = this.q("SELECT w FROM wallets WHERE id = ?", s.id)[0]?.w || this.cuentas(s.id, m).w, r = await this.quemo(d.sig, {id: `e${x.id}x${s.id}`, p: x.p}, wal, m.mint, m.caja);
    if (r === "si") {
      // Si la red tardó y el evento ya cerró, la entrada vuelve.
      const y = this.q("SELECT est, fin FROM eventos WHERE id = ?", x.id)[0]; if (y.est !== "abierto" || seg() > y.fin) { this.pagaEvento(x, s.id, x.p); this.da(w, {k: "evr", ev: x.id, r: "tarde"}); return; }
      this.q("INSERT OR IGNORE INTO entradas (ev, quien, at, sig) VALUES (?, ?, ?, ?)", x.id, s.id, seg(), d.sig);
    }
    this.da(w, {k: "evr", ev: x.id, r}); if (r === "si") for (const y of this.todas()) this.da(y.w, this.verEventos(y.s.id));
  }
});
