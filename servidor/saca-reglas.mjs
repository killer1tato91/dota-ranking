// Saca de compras.js los héroes, objetos y pesos, para que el servidor aconseje con las mismas reglas. Correr al cambiar compras.js:
//   node servidor/saca-reglas.mjs heroes.json   (heroes.json: el de github.com/odota/dotaconstants, para saber quién es support)
import {readFileSync, writeFileSync} from "node:fs"; import vm from "node:vm";
const s = readFileSync("compras.js", "utf8"), c = {window: {}, VIEWS: {}, readJson: (k, d) => d, keep() {}, data: null, draw() {}, view: "", matchMedia: () => ({}), localStorage: {}, setTimeout() {}, document: {head: {insertAdjacentHTML() {}}, addEventListener() {}, createElement: () => ({})}, console}; c.window.idioma = {en: 0}; vm.createContext(c); vm.runInContext(s, c); const C = c.window.compras, R = JSON.parse(readFileSync(process.argv[2], "utf8"));
const PAR = vm.runInNewContext(/const PAR = (\[.*?\]\]);/s.exec(s)[1]);
const o = {h: C.HE.map(h => [h.id, h.n, h.a, h.cerca ? 1 : 0, h.t, (R[h.id]?.roles || []).includes("Support") ? 1 : 0, (R[h.id]?.roles || []).includes("Carry") ? 1 : 0]), o: Object.entries(C.OB).filter(([k]) => C.PRE.get(k)).map(([k, x]) => [k, C.PRE.get(k).n, C.PRE.get(k).c, x[0], x[1], x[4] || ""]), par: PAR};
writeFileSync("servidor/reglas.json", JSON.stringify(o)); console.log(o.h.length, "heroes", o.o.length, "objetos", o.h.find(x => x[0] === 101));
