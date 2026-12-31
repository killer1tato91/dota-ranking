// Lee el archivo .meta de una partida (Valve, dota_match_metadata.proto) y saca el MVP y las menciones. Lo usan mvp.js y mvps.mjs.
import {decompress} from "./fzstd.js";

function campos(b) {
  let i = 0; const o = [], D = new DataView(b.buffer, b.byteOffset, b.byteLength), v = () => { let r = 0, m = 1, c; do { if (i >= b.length) throw Error("corto"); c = b[i++]; r += (c & 127) * m; m *= 128; } while (c > 127); return r; };
  while (i < b.length) {
    const t = v(), n = Math.floor(t / 8), w = t & 7; let x = 0;
    if (w === 0) x = v(); else if (w === 1) i += 8; else if (w === 5) { x = D.getFloat32(i, true); i += 4; } else if (w === 2) { const l = v(); if (i + l > b.length) throw Error("largo"); x = b.subarray(i, i += l); } else throw Error("tipo");
    o.push([n, x]);
  } return o;
}
const los = (b, n) => b ? campos(b).filter(x => x[0] === n).map(x => x[1]) : [];
export function leeMvp(z, m) {
  const b = decompress(z); if (los(b, 2)[0] !== m) throw Error("otra partida");
  return los(los(los(b, 3)[0], 9)[0], 1).slice(0, 5).map(d => [los(d, 1)[0] ?? 0, los(d, 2).slice(0, 6).map(a => [los(a, 1)[0] ?? 1, Math.round(los(a, 2)[0] ?? 0)])]);
}
