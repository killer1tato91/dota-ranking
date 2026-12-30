// Clanes: se crean, se entra (abierto o con permiso del jefe), se sale cuando se quiera. Al abrir la página cada uno cae en el canal de su clan.
// Los contratos de equipo y el ranking salen solos de las partidas de Dota de los miembros. Un clan sin nadie activo en 30 días se borra.
import {Gemas} from "./gemas.js";
import {ACCIONES} from "./sala.js";
import {semanaDe, empieza} from "./ranking.js";
import {diaDe, mezcla, nivelDe} from "./misiones.js";

const DIA = 864e5, TOPE = 30, FUERA = 30 * DIA, AVISO = 23 * DIA, PAGA = 30, MIN = 3, PUNTOS = 15, MAZ = 10, DIARIA = 10, PORC = [3, 5, 8], seg = () => Math.floor(Date.now() / 1000);
const limpia = (t, n) => typeof t === "string" ? t.normalize("NFC").replace(/[\p{C}\p{Zl}\p{Zp}]/gu, "").replace(/\s+/g, " ").trim().slice(0, n) : "";
const azar = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, "0")).join("");
// Mismas partidas que cuentan para los contratos: ranked o normales de 15 minutos o más, sin Turbo.
const sirve = m => typeof m.radiant_win === "boolean" && m.duration >= 900 && [0, 7].includes(m.lobby_type) && ![19, 23].includes(m.game_mode);
// Uno de cada fila por semana. s: da puntos, no ESCUDO. x: la meta según cuántos sean. e cuenta: f(filas, juntos). La mazmorra da puntos, no ESCUDO.
const C = [
  [{c: "gana", x: n => 4 * n, t: x => [`Ganen ${x} partidas entre todos`, `Win ${x} matches between everyone`], f: l => l.filter(m => m.g).length}, {c: "rank", x: n => 3 * n, t: x => [`Ganen ${x} rankeds entre todos`, `Win ${x} ranked matches between everyone`], f: l => l.filter(m => m.g && m.r).length}],
  [{c: "dos", x: () => 3, t: x => [`Ganen ${x} partidas jugando juntos 2 o más`, `Win ${x} matches with 2 or more together`], f: (l, j) => [...j.values()].filter(v => v.n > 1 && v.g).length}, {c: "par", x: () => 6, t: x => [`Jueguen ${x} partidas juntos, 2 o más del clan`, `Play ${x} matches together, 2 or more clan members`], f: (l, j) => [...j.values()].filter(v => v.n > 1).length}],
  [{c: "asis", x: n => 100 * n, t: x => [`Sumen ${x} asistencias`, `Get ${x} assists in total`], f: l => l.reduce((a, m) => a + m.a, 0)}, {c: "kill", x: n => 50 * n, t: x => [`Sumen ${x} asesinatos`, `Get ${x} kills in total`], f: l => l.reduce((a, m) => a + m.k, 0)}],
  // Aquí iba el de La Mazmorra, que está oculta: {c: "mazm", x: () => 1, m: 1, t: () => ["Venzan al primer jefe de La Mazmorra con 2 o más del clan", "Beat the first boss of The Dungeon with 2 or more clan members"]}
  [{c: "jrk", s: 1, x: n => 6 * n, t: x => [`Jueguen ${x} rankeds entre todos`, `Play ${x} ranked matches between everyone`], f: l => l.filter(m => m.r).length}]
];
// Misiones del día para subir en el ranking: dos por clan, distintas cada día. Dan puntos al clan, no ESCUDO. f(partidas de hoy, juntos, contratos cumplidos hoy).
const DD = [
  [{c: "g", x: n => Math.min(8, n + 1), t: x => [`Ganen ${x} partidas hoy entre todos`, `Win ${x} matches today between everyone`], f: l => l.filter(m => m.g).length}, {c: "a", x: n => 25 * Math.min(8, n), t: x => [`Sumen ${x} asistencias hoy`, `Get ${x} assists today in total`], f: l => l.reduce((a, m) => a + m.a, 0)}, {c: "k", x: n => 12 * Math.min(8, n), t: x => [`Sumen ${x} asesinatos hoy`, `Get ${x} kills today in total`], f: l => l.reduce((a, m) => a + m.k, 0)}],
  [{c: "c", x: n => Math.min(5, Math.max(1, Math.ceil(n / 2))), t: x => [x === 1 ? "Cumplan 1 contrato del tablero" : `Cumplan ${x} contratos del tablero`, x === 1 ? "Complete 1 contract from the board" : `Complete ${x} contracts from the board`], f: (l, j, c) => c}, {c: "j", x: () => 1, t: () => ["Ganen una partida jugando juntos 2 o más", "Win a match with 2 or more together"], f: (l, j) => [...j.values()].filter(v => v.n > 1 && v.g).length}]
];
const delDia = (c, d) => DD.map((l, i) => l[mezcla(`${c}.${d}.${i}`) % l.length]);
const deSemana = s => C.map((l, i) => l[(s + i) % l.length]);

export class Clan extends Gemas {
  constructor(ctx, env) {
    super(ctx, env); const q = ctx.storage.sql;
    for (const t of ["clanes (id TEXT PRIMARY KEY, nombre TEXT NOT NULL, tag TEXT NOT NULL, jefe INTEGER NOT NULL, abierto INTEGER NOT NULL, at INTEGER NOT NULL, visto INTEGER NOT NULL, aviso INTEGER NOT NULL DEFAULT 0, total INTEGER NOT NULL DEFAULT 0)",
      "clanm (id INTEGER PRIMARY KEY, clan TEXT NOT NULL, at INTEGER NOT NULL)", "clanp (id INTEGER NOT NULL, clan TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (id, clan))",
      "clanj (quien INTEGER NOT NULL, m INTEGER NOT NULL, clan TEXT NOT NULL, s INTEGER NOT NULL, g INTEGER NOT NULL, r INTEGER NOT NULL, k INTEGER NOT NULL, a INTEGER NOT NULL, lado INTEGER NOT NULL, PRIMARY KEY (quien, m))",
      "clanc (clan TEXT NOT NULL, s INTEGER NOT NULL, i INTEGER NOT NULL, x INTEGER NOT NULL, va INTEGER NOT NULL, fin INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (clan, s, i))",
      "cland (clan TEXT NOT NULL, dia INTEGER NOT NULL, i INTEGER NOT NULL, x INTEGER NOT NULL, va INTEGER NOT NULL, fin INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (clan, dia, i))",
      "clanz (clan TEXT NOT NULL, s INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (clan, s))"]) q.exec("CREATE TABLE IF NOT EXISTS " + t);
    try { q.exec("ALTER TABLE clanj ADD COLUMN dia INTEGER NOT NULL DEFAULT 0"); } catch (e) {}
    q.exec("CREATE INDEX IF NOT EXISTS clanm_clan ON clanm (clan)"); q.exec("CREATE INDEX IF NOT EXISTS clanj_clan ON clanj (clan, s)");
  }
  clanDe(id) { return this.q("SELECT clan FROM clanm WHERE id = ?", id)[0]?.clan || ""; }
  clan(c) { return this.q("SELECT * FROM clanes WHERE id = ?", String(c))[0]; }
  genteDe(c) { return this.q("SELECT id, at FROM clanm WHERE clan = ? ORDER BY at", c); }
  // Al conectarse, directo al canal de su clan. Después puede irse a otro cuando quiera.
  llega(w) {
    const s = w.deserializeAttachment(), c = this.clanDe(s.id); this.barre(); if (!c) return; const a = Date.now(); this.q("UPDATE clanes SET visto = ?, aviso = 0 WHERE id = ?", a, c);
    if (!this.q("SELECT 1 FROM canales WHERE id = ?", "c-" + c).length) { const x = this.clan(c); this.crea("c-" + c, x.nombre.slice(0, 24), "clan", x.jefe); }
    this.mueve(w, s, "c-" + c, "clan");
  }
  // Borra los clanes abandonados. Una semana antes avisa a sus miembros.
  barre() {
    const a = Date.now(), P = +this.env.CLAN_FUERA || 0, FU = P || FUERA; if (a - (this.barrio || 0) < (P ? 500 : 36e5)) return; this.barrio = a;
    for (const x of this.q("SELECT id, nombre FROM clanes WHERE visto < ? LIMIT 20", a - FU)) { const l = this.genteDe(x.id).map(y => y.id); this.borraClan(x.id); this.manda(l, ["Tu clan se cerró", `${x.nombre} llevaba 30 días sin actividad. Puedes crear otro cuando quieras.`], ["Your clan closed", `${x.nombre} had no activity for 30 days. You can create another any time.`], "clanes"); }
    for (const x of this.q("SELECT id, nombre FROM clanes WHERE visto < ? AND aviso = 0 LIMIT 20", a - AVISO)) { this.q("UPDATE clanes SET aviso = 1 WHERE id = ?", x.id); this.manda(this.genteDe(x.id).map(y => y.id), ["Tu clan se va a cerrar", `Nadie de ${x.nombre} ha entrado en semanas. Entra a la página para conservarlo.`], ["Your clan is about to close", `Nobody from ${x.nombre} has visited in weeks. Open the page to keep it.`], "clanes"); }
    this.q("DELETE FROM clanp WHERE at < ?", a - FUERA); this.q("DELETE FROM clanj WHERE s < ?", semanaDe(seg()) - 2);
  }
  borraClan(c) { for (const t of ["clanm", "clanp", "clanj", "clanc", "cland", "clanz"]) this.q(`DELETE FROM ${t} WHERE clan = ?`, c); this.q("DELETE FROM clanes WHERE id = ?", c); this.memoC = this.memoD = null; if (this.q("SELECT 1 FROM canales WHERE id = ?", "c-" + c).length) this.cierra("c-" + c, "cerrado"); }
  mete2(id, c) { this.q("DELETE FROM clanp WHERE id = ?", id); this.q("INSERT INTO clanm VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET clan = excluded.clan, at = excluded.at", id, c, Date.now()); this.memoC = this.memoD = null; for (const x of this.todas()) if (x.s.id === id && x.s.c === "lobby") this.llega(x.w); }
  // Al irse el jefe manda el más antiguo. Sin nadie, el clan se borra.
  sale2(id) {
    const c = this.clanDe(id); if (!c) return; this.q("DELETE FROM clanm WHERE id = ?", id); this.q("DELETE FROM clanj WHERE quien = ? AND clan = ?", id, c); this.memoC = this.memoD = null; const l = this.genteDe(c); if (!l.length) this.borraClan(c); else if (this.clan(c).jefe === id) { this.q("UPDATE clanes SET jefe = ? WHERE id = ?", l[0].id, c); this.q("UPDATE canales SET dueno = ? WHERE id = ?", l[0].id, "c-" + c); }
    for (const x of this.todas()) if (x.s.id === id && x.s.c === "c-" + c) this.mueve(x.w, x.s, "lobby"); this.cuenta(c); this.dice(c);
  }
  // Las partidas de un miembro, desde que entró al clan y dentro de esta semana.
  async termino(id, l) {
    try {
      const x = this.q("SELECT clan, at FROM clanm WHERE id = ?", id)[0], s = semanaDe(seg());
      if (x) { let n = 0; for (const m of l) if (sirve(m) && m.start_time >= Math.max(empieza(s), Math.floor(x.at / 1000)) && !this.q("SELECT 1 FROM clanj WHERE quien = ? AND m = ?", id, m.match_id).length) { const d = m.player_slot < 128; this.q("INSERT INTO clanj (quien, m, clan, s, g, r, k, a, lado, dia) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", id, m.match_id, x.clan, s, d === m.radiant_win ? 1 : 0, m.lobby_type === 7 ? 1 : 0, m.kills || 0, m.assists || 0, d ? 1 : 0, diaDe(m.start_time)); n++; } if (n) { this.q("UPDATE clanes SET visto = ?, aviso = 0 WHERE id = ?", Date.now(), x.clan); this.cuenta(x.clan); this.dice(x.clan); } }
    } catch (e) { console.error(e); }
    const n0 = this.cumplidos(id); await super.termino(id, l);
    try { const c = this.clanDe(id); if (c && this.cumplidos(id) !== n0) { this.cuenta(c); this.dice(c); } } catch (e) { console.error(e); }   // un contrato cumplido también suma al clan
  }
  cumplidos(id) { return this.q("SELECT COUNT(*) AS n FROM contratos WHERE quien = ? AND est = 'cumplido'", id)[0].n; }
  // Contratos cumplidos por los del clan desde que entraron. Por persona cuenta uno al día, el más difícil: así la suscripción no compra puestos.
  contratosClan(c, desde) {
    const v = new Map(); for (const x of this.q("SELECT t.quien, t.dia, t.c, t.fin FROM contratos t JOIN clanm m ON m.id = t.quien WHERE m.clan = ? AND t.est = 'cumplido' AND t.fin >= ? AND t.at * 1000 >= m.at", c, desde)) { const k = x.quien + "." + x.dia, y = {quien: x.quien, p: PORC[nivelDe(x.c)], d: diaDe(x.fin)}; if (!v.has(k) || v.get(k).p < y.p) v.set(k, y); } return [...v.values()];
  }
  juntos(l) { const j = new Map(); for (const m of l) { const k = m.m + "." + m.lado, v = j.get(k) || {n: 0, g: m.g}; v.n++; j.set(k, v); } return j; }
  // Puntos: 3 por ganada, 1 por perdida, 2 más si jugaron juntos, hasta 20 partidas cada uno. Suman los 5 mejores del clan, así uno chico compite igual que uno grande.
  puntosClan(c, s) {
    const l = this.q("SELECT quien, m, g, r, k, a, lado FROM clanj WHERE clan = ? AND s = ? ORDER BY m", c, s), j = this.juntos(l), p = new Map(), n = new Map();
    for (const m of l) { const v = (n.get(m.quien) || 0) + 1; n.set(m.quien, v); if (v <= 20) p.set(m.quien, (p.get(m.quien) || 0) + (m.g ? 3 : 1) + (j.get(m.m + "." + m.lado).n > 1 ? 2 : 0)); }
    for (const x of this.contratosClan(c, empieza(s))) p.set(x.quien, (p.get(x.quien) || 0) + x.p);
    const dia = this.q("SELECT COUNT(*) AS n FROM cland WHERE clan = ? AND fin >= ?", c, empieza(s))[0].n, con = this.q("SELECT COUNT(*) AS n FROM clanc WHERE clan = ? AND s = ? AND fin > 0", c, s)[0].n, z = this.q("SELECT n FROM clanz WHERE clan = ? AND s = ?", c, s)[0]?.n || 0;
    return {l, j, p, n, con, z, dia, t: [...p.values()].sort((a, b) => b - a).slice(0, 5).reduce((a, b) => a + b, 0) + con * PUNTOS + dia * DIARIA + Math.min(3, z) * MAZ};
  }
  cuenta(c) {
    if (!this.clan(c)) return; this.cuentaDia(c); const s = semanaDe(seg()), q = this.puntosClan(c, s), g = this.genteDe(c), n = Math.min(10, Math.max(2, g.length)); this.memoC = this.memoD = null;
    deSemana(s).forEach((k, i) => {
      let x = this.q("SELECT x, va, fin FROM clanc WHERE clan = ? AND s = ? AND i = ?", c, s, i)[0]; if (!x) { x = {x: k.x(n), va: 0, fin: 0}; this.q("INSERT INTO clanc VALUES (?, ?, ?, ?, 0, 0)", c, s, i, x.x); }
      if (k.s && !x.fin && x.x < 12) { x.x = k.x(n); this.q("UPDATE clanc SET x = ? WHERE clan = ? AND s = ? AND i = ?", x.x, c, s, i); }   // la semana en que reemplazó al de la mazmorra, cuya meta era 1
      if (x.fin) return; const va = Math.min(x.x, k.m ? q.z : k.f(q.l, q.j)); if (va !== x.va) this.q("UPDATE clanc SET va = ? WHERE clan = ? AND s = ? AND i = ?", va, c, s, i); if (va < x.x) return;
      // Cobra quien jugó al menos 3 partidas esa semana, y hacen falta 2 así: un clan de uno solo no paga.
      const l = g.filter(y => (q.n.get(y.id) || 0) >= MIN); if (!k.m && l.length < 2) return;
      this.q("UPDATE clanc SET fin = ? WHERE clan = ? AND s = ? AND i = ?", seg(), c, s, i); this.q("UPDATE clanes SET total = total + ? WHERE id = ?", PUNTOS, c); const t = k.t(x.x);
      if (k.m || k.s) this.manda(g.map(y => y.id), ["Contrato del clan cumplido", `${t[0]}. ${PUNTOS} puntos para el clan.`], ["Clan contract completed", `${t[1]}. ${PUNTOS} points for the clan.`], "clanes"); else for (const y of l) this.paga(`s-${s}-${y.id}-cl${i}`, y.id, PAGA, ["Contrato del clan cumplido", t[0]], ["Clan contract completed", t[1]]);
    });
  }
  cuentaDia(c) {
    if (!this.clan(c)) return; const d = diaDe(seg()), n = Math.max(1, this.genteDe(c).length), l = this.q("SELECT quien, m, g, r, k, a, lado FROM clanj WHERE clan = ? AND dia = ?", c, d), j = this.juntos(l), con = this.contratosClan(c, d * 86400 + 18000).length;
    delDia(c, d).forEach((k, i) => {
      let x = this.q("SELECT x, va, fin FROM cland WHERE clan = ? AND dia = ? AND i = ?", c, d, i)[0]; if (!x) { x = {x: k.x(n), va: 0, fin: 0}; this.q("INSERT INTO cland VALUES (?, ?, ?, ?, 0, 0)", c, d, i, x.x); }
      if (x.fin) return; const va = Math.min(x.x, k.f(l, j, con)); if (va === x.va) return; this.q("UPDATE cland SET va = ?, fin = ? WHERE clan = ? AND dia = ? AND i = ?", va, va >= x.x ? seg() : 0, c, d, i); if (va < x.x) return;
      this.memoC = this.memoD = null; const t = k.t(x.x); this.manda(this.genteDe(c).map(y => y.id), ["Misión del clan cumplida", `${t[0]}. ${DIARIA} puntos para el clan.`], ["Clan mission completed", `${t[1]}. ${DIARIA} points for the clan.`], "clanes");
    });
    this.q("DELETE FROM cland WHERE dia < ?", d - 21);
  }
  // Lo de todos: el ranking de la semana y quién es de cada clan.
  clanes() {
    const a = Date.now(); if (this.memoC && a - this.memoC.at < 60000) return this.memoC; const s = semanaDe(a / 1000);
    const l = this.q("SELECT id, nombre, tag, jefe, abierto, at, total FROM clanes").map(x => { const q = this.puntosClan(x.id, s); return {id: x.id, n: x.nombre, t: x.tag, a: x.abierto, j: x.jefe, p: q.t, c: q.con, z: q.z, m: this.genteDe(x.id).map(y => y.id), k: x.total}; }).sort((x, y) => y.p - x.p || y.k - x.k || y.m.length - x.m.length);
    return this.memoC = {at: a, fin: empieza(s + 1) * 1000, tope: TOPE, l: l.slice(0, 200)};
  }
  miClan(id) {
    const c = this.clanDe(id), x = c && this.clan(c), pido = this.q("SELECT clan FROM clanp WHERE id = ?", id).map(y => y.clan); if (!x) return {k: "clan", mio: null, pido}; const s = semanaDe(seg()); if (!this.q("SELECT 1 FROM clanc WHERE clan = ? AND s = ?", c, s).length || !this.q("SELECT 1 FROM cland WHERE clan = ? AND dia = ?", c, diaDe(seg())).length) this.cuenta(c); const q = this.puntosClan(c, s), d = diaDe(seg()), lu = this.clanes().l.findIndex(y => y.id === c), sig = lu > 0 ? this.clanes().l[lu - 1] : null, v = new Set(this.todas().map(y => y.s.id));
    return {k: "clan", pido: [], mio: {id: c, n: x.nombre, t: x.tag, jefe: x.jefe, abierto: x.abierto, p: q.t, lugar: lu + 1, sig: sig ? [sig.n, Math.max(1, sig.p - q.t + 1)] : 0, porc: PORC, diaria: DIARIA, cierrad: (d + 1) * 864e5 + 18e6, hoy: this.q("SELECT i, x, va, fin FROM cland WHERE clan = ? AND dia = ? ORDER BY i", c, d).map(y => ({t: delDia(c, d)[y.i].t(y.x), x: y.x, va: y.va, fin: y.fin})), paga: PAGA, min: MIN, pun: PUNTOS, fin: empieza(s + 1) * 1000, gente: this.genteDe(c).map(y => [y.id, this.apodo(y.id), q.p.get(y.id) || 0, q.n.get(y.id) || 0, v.has(y.id) ? 1 : 0]).sort((a, b) => b[2] - a[2]), con: this.q("SELECT i, x, va, fin FROM clanc WHERE clan = ? AND s = ? ORDER BY i", c, s).map(y => { const k = deSemana(s)[y.i]; return {t: k.t(y.x), x: y.x, va: y.va, fin: y.fin, m: k.m || k.s || 0}; }), piden: x.jefe === id ? this.q("SELECT id FROM clanp WHERE clan = ? LIMIT 30", c).map(y => [y.id, this.apodo(y.id)]) : []}};
  }
  dice(c) { const g = new Set(this.genteDe(c).map(x => x.id)); for (const x of this.todas()) if (g.has(x.s.id)) this.da(x.w, this.miClan(x.s.id)); }
  aEl(id) { for (const x of this.todas()) if (x.s.id === id) this.da(x.w, this.miClan(id)); }
  // La mazmorra terminada por 2 o más del clan (ver mazmorra.js).
  limpio(c) { const s = semanaDe(seg()); this.q("INSERT INTO clanz VALUES (?, ?, 1) ON CONFLICT(clan, s) DO UPDATE SET n = n + 1", c, s); this.q("UPDATE clanes SET visto = ?, aviso = 0 WHERE id = ?", Date.now(), c); this.cuenta(c); this.dice(c); }
}

const err = (o, w, t) => o.da(w, {k: "err", t});
Object.assign(ACCIONES, {
  cl(w, s) { this.da(w, this.miClan(s.id)); },
  clcrea(w, s, d) {
    const n = limpia(d.n, 20), t = limpia(d.t, 4).toUpperCase(); if (this.callado(s.id)) return err(this, w, "callado"); if (this.clanDe(s.id)) return err(this, w, "cl-ya"); if (n.length < 3 || !/^[\p{L}\p{N}]{2,4}$/u.test(t)) return err(this, w, "cl-nombre");
    if (this.q("SELECT 1 FROM clanes WHERE nombre = ? COLLATE NOCASE OR tag = ? COLLATE NOCASE", n, t).length) return err(this, w, "cl-usado"); if (this.q("SELECT COUNT(*) AS n FROM clanes")[0].n >= 2000) return err(this, w, "muchos");
    const c = azar(5), a = Date.now(); this.q("INSERT INTO clanes (id, nombre, tag, jefe, abierto, at, visto) VALUES (?, ?, ?, ?, ?, ?, ?)", c, n, t, s.id, d.a ? 1 : 0, a, a); this.crea("c-" + c, n, "clan", s.id); this.mete2(s.id, c); this.cuenta(c); this.dice(c);
  },
  clentra(w, s, d) {
    const x = this.clan(d.c); if (!x) return err(this, w, "cl-no"); if (this.clanDe(s.id)) return err(this, w, "cl-ya"); if (this.genteDe(x.id).length >= TOPE) return err(this, w, "cl-lleno");
    if (x.abierto) { this.mete2(s.id, x.id); this.dice(x.id); return; }
    if (this.q("SELECT COUNT(*) AS n FROM clanp WHERE id = ?", s.id)[0].n >= 5) return err(this, w, "muchos"); this.q("INSERT INTO clanp VALUES (?, ?, ?) ON CONFLICT DO NOTHING", s.id, x.id, Date.now()); this.aEl(s.id); this.aEl(x.jefe); this.manda([x.jefe], [`${s.n} quiere entrar a ${x.nombre}`, "Acéptalo o recházalo en Clanes."], [`${s.n} wants to join ${x.nombre}`, "Accept or decline in Clans."], "clanes");
  },
  clresp(w, s, d) {
    const c = this.clanDe(s.id), x = c && this.clan(c); if (!x || x.jefe !== s.id || !this.q("SELECT 1 FROM clanp WHERE id = ? AND clan = ?", +d.id, c).length) return err(this, w, "permiso"); if (d.si && !this.clanDe(+d.id)) { if (this.genteDe(c).length >= TOPE) return err(this, w, "cl-lleno"); this.mete2(+d.id, c); this.manda([+d.id], [`Ya eres de ${x.nombre}`, "Entra a ver los contratos del clan."], [`You are now in ${x.nombre}`, "See the clan contracts."], "clanes"); } else this.q("DELETE FROM clanp WHERE id = ? AND clan = ?", +d.id, c); this.dice(c); this.aEl(+d.id);
  },
  clsale(w, s) { this.sale2(s.id); this.aEl(s.id); },
  clsaca(w, s, d) { const c = this.clanDe(s.id), x = c && this.clan(c); if (!x || x.jefe !== s.id || +d.id === s.id || this.clanDe(+d.id) !== c) return err(this, w, "permiso"); this.sale2(+d.id); this.aEl(+d.id); },
  cljefe(w, s, d) { const c = this.clanDe(s.id), x = c && this.clan(c); if (!x || x.jefe !== s.id || this.clanDe(+d.id) !== c) return err(this, w, "permiso"); this.q("UPDATE clanes SET jefe = ? WHERE id = ?", +d.id, c); this.q("UPDATE canales SET dueno = ? WHERE id = ?", +d.id, "c-" + c); this.memoC = this.memoD = null; this.dice(c); },
  clabre(w, s, d) { const c = this.clanDe(s.id), x = c && this.clan(c); if (!x || x.jefe !== s.id) return err(this, w, "permiso"); this.q("UPDATE clanes SET abierto = ? WHERE id = ?", d.a ? 1 : 0, c); this.memoC = this.memoD = null; this.dice(c); },
  // Nombre ofensivo: el equipo de la página puede cerrarlo.
  clborra(w, s, d) { if (this.nivel(s.id) < 1 || !this.clan(d.c)) return err(this, w, "permiso"); const l = this.genteDe(d.c).map(x => x.id); this.borraClan(d.c); l.forEach(i => this.aEl(i)); this.aEl(s.id); }
});
