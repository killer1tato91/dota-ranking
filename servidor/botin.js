// El botín de La Mazmorra: objetos que solo sirven dentro del juego y en tu perfil. No se venden, no se cambian y no valen ESCUDO.
// Cada jefe vencido da un cofre a cada héroe del grupo: 1 al día gratis, 3 con la suscripción, y con mejores posibilidades. Lo que toca lo decide el servidor.
import {diaDe} from "./misiones.js";
import {GOBJ} from "./gemas.js";
export const RAREZA = ["Común", "Raro", "Épico", "Legendario"], POLVO = [5, 15, 40, 100], PRECIO = [25, 75, 200, 500];
// Posibilidades de cada rareza, en %. Los jefes más hondos y las dificultades suben lo épico y lo legendario (ver suerte).
export const GRATIS = [62, 28, 8.5, 1.5], SUSC = [45, 35, 16, 4];
// t: a aura, p piel, r reliquia, z título. v: lo que hace; el juego lo aplica (ver red.js).
export const OBJ = {
  "a-ceniza": {t: "a", r: 0, n: "Aura de ceniza", v: 0xb9c4d6}, "a-hoja": {t: "a", r: 0, n: "Aura del bosque", v: 0x7fe07a}, "a-brasa": {t: "a", r: 1, n: "Aura de brasas", v: 0xff8a3c}, "a-hielo": {t: "a", r: 1, n: "Aura de escarcha", v: 0x8fdcff}, "a-sangre": {t: "a", r: 2, n: "Aura de sangre", v: 0xff3a4a}, "a-vacio": {t: "a", r: 2, n: "Aura del vacío", v: 0xb05aff}, "a-sol": {t: "a", r: 3, n: "Aura del sol", v: 0xffe07a},
  "p-cobre": {t: "p", r: 0, n: "Piel de cobre", v: [0xe0a070, 0]}, "p-musgo": {t: "p", r: 0, n: "Piel de musgo", v: [0x9ac08a, 0]}, "p-hielo": {t: "p", r: 1, n: "Piel de hielo", v: [0x9fd8ff, 0]}, "p-rubi": {t: "p", r: 1, n: "Piel de rubí", v: [0xff8a8a, 0]}, "p-sombra": {t: "p", r: 2, n: "Piel de sombra", v: [0x6a5a8c, 0]}, "p-oro": {t: "p", r: 3, n: "Piel de oro", v: [0xffcf5a, 1]}, "p-espectro": {t: "p", r: 3, n: "Piel de espectro", v: [0x7fe8ff, 1]},
  "r-frasco": {t: "r", r: 0, n: "Frasco extra", d: "Empiezas con una poción más", v: {poc: 1}}, "r-monedero": {t: "r", r: 0, n: "Monedero gordo", d: "Empiezas con 60 de oro", v: {oro: 60}}, "r-corazon": {t: "r", r: 0, n: "Corazón de piedra", d: "+20 de vida", v: {hp: 20}}, "r-filo": {t: "r", r: 1, n: "Piedra de afilar", d: "+8% de daño", v: {dmg: 8}}, "r-ojo": {t: "r", r: 1, n: "Ojo de halcón", d: "+5% de crítico", v: {crit: 5}}, "r-botas": {t: "r", r: 1, n: "Botas de viento", d: "+7% de movimiento", v: {mov: 7}}, "r-reloj": {t: "r", r: 2, n: "Reloj de arena", d: "Tus habilidades vuelven 12% antes", v: {cd: 12}}, "r-colmillo": {t: "r", r: 2, n: "Colmillo", d: "Recuperas 2% del daño", v: {robo: 2}}, "r-rayo": {t: "r", r: 2, n: "Rayo en botella", d: "Tus golpes a veces saltan a otro", v: {cad: 1}}, "r-fenix": {t: "r", r: 3, n: "Pluma de fénix", d: "Te levantas una vez al caer", v: {vida: 1}}, "r-eco": {t: "r", r: 3, n: "Eco del pozo", d: "Un proyectil o alcance extra", v: {eco: 1}},
  "z-explora": {t: "z", r: 0, n: "Explorador", v: ["Explorador", "Explorer"]}, "z-rompe": {t: "z", r: 1, n: "Rompecriptas", v: ["Rompecriptas", "Cryptbreaker"]}, "z-caza": {t: "z", r: 2, n: "Cazajefes", v: ["Cazajefes", "Boss Hunter"]}, "z-senor": {t: "z", r: 3, n: "Señor de la Mazmorra", v: ["Señor de la Mazmorra", "Dungeon Lord"]}
};
export const FASES = [3, 6, 10];
export const suerte = (sus, fase, dif) => { const b = sus ? SUSC : GRATIS, m = 1 + .3 * fase + .35 * dif, a = [b[2] * m, b[3] * m], q = 100 - a[0] - a[1]; return [q * b[0] / (b[0] + b[1]), q * b[1] / (b[0] + b[1]), ...a]; };
const azar = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296, seg = () => Math.floor(Date.now() / 1000);

// Lo que se le agrega a la clase de la mazmorra.
export const conBotin = B => class extends B {
  constructor(ctx, env) {
    super(ctx, env); const q = ctx.storage.sql;
    q.exec("CREATE TABLE IF NOT EXISTS botin (quien INTEGER NOT NULL, o TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (quien, o))"); q.exec("CREATE TABLE IF NOT EXISTS cofresz (quien INTEGER NOT NULL, dia INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (quien, dia))");
    q.exec("CREATE TABLE IF NOT EXISTS mazg (quien INTEGER PRIMARY KEY, polvo INTEGER NOT NULL DEFAULT 0, eq TEXT NOT NULL DEFAULT '{}')"); q.exec("CREATE TABLE IF NOT EXISTS mazr (quien INTEGER NOT NULL, dif INTEGER NOT NULL, piso INTEGER NOT NULL, t INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (quien, dif))"); q.exec("CREATE TABLE IF NOT EXISTS duelos (quien INTEGER NOT NULL, modo INTEGER NOT NULL, g INTEGER NOT NULL DEFAULT 0, j INTEGER NOT NULL DEFAULT 0, b INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (quien, modo))");
  }
  mazg(id) { const x = this.q("SELECT polvo, eq FROM mazg WHERE quien = ?", id)[0]; return {polvo: x?.polvo || 0, eq: x ? JSON.parse(x.eq) : {}}; }
  cofresDe(id) { const max = this.susc(id) ? 3 : 1; return {max, van: Math.min(max, this.q("SELECT n FROM cofresz WHERE quien = ? AND dia = ?", id, diaDe(seg()))[0]?.n || 0)}; }
  mio(id) { const g = this.mazg(id), c = this.cofresDe(id); return {k: "bot", l: [...this.q("SELECT o FROM botin WHERE quien = ?", id).map(x => x.o).filter(o => OBJ[o]), ...Object.keys(GOBJ).filter(o => this.tieneG(id, o))], gv: this.veGemas(id) ? 1 : 0, ...g, ...c, sus: this.susc(id) ? 1 : 0}; }
  // El título que se ve en el perfil.
  tituloMaz(id) { const z = OBJ[this.mazg(id).eq.z]; return z?.v || null; }
  cofre(id, fase, dif) {
    const c = this.cofresDe(id); if (c.van >= c.max) return {k: "cof", tope: 1, sus: this.susc(id) ? 1 : 0};
    this.q("INSERT INTO cofresz VALUES (?, ?, 1) ON CONFLICT(quien, dia) DO UPDATE SET n = n + 1", id, diaDe(seg()));
    let u = azar() * 100, r = 0; for (const p of suerte(this.susc(id), fase, dif)) { if (u < p) break; u -= p; r++; } r = Math.min(3, r);
    const l = Object.keys(OBJ).filter(o => OBJ[o].r === r), o = l[Math.floor(azar() * l.length)], rep = this.q("SELECT 1 FROM botin WHERE quien = ? AND o = ?", id, o).length;
    if (rep) this.q("INSERT INTO mazg (quien, polvo) VALUES (?, ?) ON CONFLICT(quien) DO UPDATE SET polvo = polvo + excluded.polvo", id, POLVO[r]); else this.q("INSERT INTO botin VALUES (?, ?, ?)", id, o, seg());
    return {k: "cof", o, rep, polvo: rep ? POLVO[r] : 0, quedan: c.max - c.van - 1};
  }
  marca(id, dif, piso, t) { const x = this.q("SELECT piso, t FROM mazr WHERE quien = ? AND dif = ?", id, dif)[0]; if (!x || piso > x.piso || piso === x.piso && t < x.t) this.q("INSERT OR REPLACE INTO mazr VALUES (?, ?, ?, ?, ?)", id, dif, piso, t, seg()); }
  // Partidas contra otros. modo 1: todos contra todos, 2: grupo contra grupo. g ganadas, j jugadas, b bajas.
  duelo(id, modo, g, b) { this.q("INSERT INTO duelos VALUES (?, ?, ?, 1, ?) ON CONFLICT(quien, modo) DO UPDATE SET g = g + excluded.g, j = j + 1, b = b + excluded.b", id, modo, g ? 1 : 0, b | 0); }
  duelistas(modo) { return this.q("SELECT quien, g, j, b FROM duelos WHERE modo = ? AND g > 0 ORDER BY g DESC, b DESC, j LIMIT 10", modo).map(x => [this.apodo(x.quien), x.g, x.j, x.b]); }
  mejores() { return this.q("SELECT quien, dif, piso, t FROM mazr ORDER BY dif DESC, piso DESC, t LIMIT 60").filter((x, i, l) => l.findIndex(y => y.quien === x.quien) === i).slice(0, 10).map(x => [this.apodo(x.quien), x.dif, x.piso, x.t]); }
};
