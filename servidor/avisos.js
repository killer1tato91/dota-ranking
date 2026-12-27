// A quién sigue cada uno y los avisos al teléfono. Va encima de pases.js.
// Un aviso sale cuando alguien a quien sigues termina una partida, cuando se sortea tu campeonato y cuando se pagan sus premios.
import {Pases} from "./pases.js";
import {ACCIONES} from "./sala.js";

const idBien = n => Number.isInteger(n) && n > 0 && n <= 4294967295, enc = new TextEncoder(), MAX = 100, APARATOS = 5;
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const des = t => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const junta = (...l) => { const o = new Uint8Array(l.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of l) { o.set(x, i); i += x.length; } return o; };
// Solo se le habla a los servicios de avisos de los navegadores.
const SITIO = /^https:\/\/(fcm\.googleapis\.com|[\w.-]+\.push\.services\.mozilla\.com|[\w.-]+\.notify\.windows\.com|web\.push\.apple\.com|[\w.-]+\.push\.apple\.com)\//;
const P256 = {name: "ECDH", namedCurve: "P-256"}, FIR = {name: "ECDSA", namedCurve: "P-256"};
const hkdf = async (sal, k, info, n) => new Uint8Array(await crypto.subtle.deriveBits({name: "HKDF", hash: "SHA-256", salt: sal, info}, await crypto.subtle.importKey("raw", k, "HKDF", false, ["deriveBits"]), n * 8));

// Cifrado de los avisos (RFC 8291): solo el navegador que se apuntó puede leerlos.
export async function cifra(texto, p, a) {
  const suya = des(p), par = await crypto.subtle.generateKey(P256, true, ["deriveBits"]), mia = new Uint8Array(await crypto.subtle.exportKey("raw", par.publicKey)), sal = crypto.getRandomValues(new Uint8Array(16));
  const s = new Uint8Array(await crypto.subtle.deriveBits({name: "ECDH", public: await crypto.subtle.importKey("raw", suya, P256, false, [])}, par.privateKey, 256));
  const k = await hkdf(des(a), s, junta(enc.encode("WebPush: info\0"), suya, mia), 32);
  const c = await crypto.subtle.importKey("raw", await hkdf(sal, k, enc.encode("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["encrypt"]);
  const x = await crypto.subtle.encrypt({name: "AES-GCM", iv: await hkdf(sal, k, enc.encode("Content-Encoding: nonce\0"), 12)}, c, junta(enc.encode(texto), Uint8Array.of(2)));
  return junta(sal, Uint8Array.of(0, 0, 16, 0, mia.length), mia, new Uint8Array(x));
}

export class Avisos extends Pases {
  constructor(ctx, env) {
    super(ctx, env);
    for (const t of ["sigue (quien INTEGER NOT NULL, a INTEGER NOT NULL, PRIMARY KEY (quien, a))", "aparatos (ep TEXT PRIMARY KEY, id INTEGER NOT NULL, p TEXT NOT NULL, a TEXT NOT NULL, en INTEGER NOT NULL, at INTEGER NOT NULL)",
      "ultimas (id INTEGER PRIMARY KEY, m INTEGER NOT NULL, voto TEXT NOT NULL)"]) ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS " + t);
    ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS sigue_a ON sigue (a)");
  }
  async llaves() {
    let v = this.lee("vapid", null);
    if (!v) { const k = await crypto.subtle.generateKey(FIR, true, ["sign", "verify"]); v = this.lee("vapid", null) || {j: await crypto.subtle.exportKey("jwk", k.privateKey), p: b64(await crypto.subtle.exportKey("raw", k.publicKey))}; if (!this.lee("vapid", null)) this.pone("vapid", v); v = this.lee("vapid", null); }
    return v;
  }
  async empuja(x, o) {
    const u = new URL(x.ep), v = await this.llaves(), t = b64(enc.encode('{"typ":"JWT","alg":"ES256"}')) + "." + b64(enc.encode(JSON.stringify({aud: u.origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: "https://miescuadra.com"})));
    const f = b64(await crypto.subtle.sign({name: "ECDSA", hash: "SHA-256"}, await crypto.subtle.importKey("jwk", v.j, FIR, false, ["sign"]), enc.encode(t)));
    const r = await fetch(x.ep, {method: "POST", headers: {Authorization: `vapid t=${t}.${f}, k=${v.p}`, "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "14400"}, body: await cifra(JSON.stringify(o), x.p, x.a), signal: AbortSignal.timeout(10000)});
    // Ese navegador ya no quiere avisos.
    if (r.status === 404 || r.status === 410) this.q("DELETE FROM aparatos WHERE ep = ?", x.ep);
  }
  // ids: a quiénes. es y en: [título, texto] en cada idioma.
  manda(ids, es, en, donde, ref = "") {
    const l = ids.slice(0, 500).flatMap(id => this.q("SELECT ep, p, a, en FROM aparatos WHERE id = ?", id));
    this.ctx.waitUntil(Promise.allSettled(l.map(x => { const [t, b] = x.en ? en : es; return this.empuja(x, {t, b, u: "/#" + (ref ? "jugada=" + ref : donde), k: donde}); })));
  }
  sigo(id) { return this.q("SELECT a FROM sigue WHERE quien = ?", id).map(x => x.a); }
}

const antes = {tor: ACCIONES.tor, podio: ACCIONES.podio};
const jugadores = T => (T?.parts || []).flatMap(p => p.m);
Object.assign(ACCIONES, {
  // Mi lista de seguidos y la llave para apuntarse a los avisos.
  async sgs(w, s) { this.da(w, {k: "sgs", l: this.sigo(s.id), ini: !this.lee("sigue-" + s.id, 0), v: (await this.llaves()).p, ap: this.q("SELECT 1 FROM aparatos WHERE id = ?", s.id).length}); },
  sg(w, s, d) {
    const l = Array.isArray(d.l) ? d.l.filter(idBien).slice(0, MAX) : []; if (!this.lee("sigue-" + s.id, 0)) this.pone("sigue-" + s.id, 1);
    for (const a of new Set(l)) {
      if (a === s.id) continue;
      if (!d.si) this.q("DELETE FROM sigue WHERE quien = ? AND a = ?", s.id, a);
      else if (this.q("SELECT COUNT(*) AS n FROM sigue WHERE quien = ?", s.id)[0].n < MAX) this.q("INSERT INTO sigue VALUES (?, ?) ON CONFLICT DO NOTHING", s.id, a);
    }
    return ACCIONES.sgs.call(this, w, s);
  },
  async ap(w, s, d) {
    if (typeof d.ep !== "string" || d.ep.length > 600 || !(SITIO.test(d.ep) || this.env.PUSH_PRUEBA && d.ep.startsWith(this.env.PUSH_PRUEBA))) return this.da(w, {k: "err", t: "aparato"});
    if (d.no) this.q("DELETE FROM aparatos WHERE ep = ? AND id = ?", d.ep, s.id);
    else {
      if (!/^[\w-]{87}$/.test(d.p) || !/^[\w-]{22}$/.test(d.a)) return this.da(w, {k: "err", t: "aparato"});
      this.q("INSERT INTO aparatos VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(ep) DO UPDATE SET id = excluded.id, p = excluded.p, a = excluded.a, en = excluded.en, at = excluded.at", d.ep, s.id, d.p, d.a, d.en ? 1 : 0, Date.now());
      this.q("DELETE FROM aparatos WHERE id = ? AND ep NOT IN (SELECT ep FROM aparatos WHERE id = ? ORDER BY at DESC LIMIT ?)", s.id, s.id, APARATOS);
      if (d.hola) this.manda([s.id], ["Avisos activados", "Aquí te avisamos cuando jueguen los que sigues."], ["Alerts are on", "You will hear here when the players you follow play."], "news");
    }
    await ACCIONES.sgs.call(this, w, s);
  },
  // Los navegadores cuentan qué partida acaba de terminar. Vale si lo dice el propio jugador o alguien de jugadores.txt; si no, dos cuentas distintas.
  async part(w, s, d) {
    const a = Date.now() / 1000, fijo = await this.fijos();
    for (const x of (Array.isArray(d.l) ? d.l : []).slice(0, 5)) {
      const [id, m, g, k, mu, as, fin] = Array.isArray(x) ? x : []; if (!idBien(id) || !Number.isInteger(m) || m < 1 || m > 1e12 || ![0, 1].includes(g) || ![k, mu, as].every(n => Number.isInteger(n) && n >= 0 && n < 200) || !(fin > a - 10800 && fin < a + 300)) continue;
      const y = this.q("SELECT m, voto FROM ultimas WHERE id = ?", id)[0]; if (y && y.m >= m) continue;
      const v = `${m}.${g}.${k}.${mu}.${as}`;
      if (id !== s.id) {
        if (!fijo.has(s.id)) { const [q, z] = (y?.voto || "").split(":"); if (z !== v || +q === s.id) { this.q("INSERT INTO ultimas VALUES (?, 0, ?) ON CONFLICT(id) DO UPDATE SET voto = excluded.voto", id, s.id + ":" + v); continue; } }
      }
      const ya = this.q("SELECT m FROM ultimas WHERE id = ?", id)[0]; if (ya && ya.m >= m) continue;
      this.q("INSERT INTO ultimas VALUES (?, ?, '') ON CONFLICT(id) DO UPDATE SET m = excluded.m, voto = ''", id, m);
      const n = this.persona(id)?.nombre || fijo.get(id) || this.apodo(id), kda = `${k}/${mu}/${as}`;
      this.manda(this.q("SELECT quien FROM sigue WHERE a = ?", id).map(z => z.quien), [`${n} ${g ? "ganó" : "perdió"}`, `Terminó su partida ${kda}.`], [`${n} ${g ? "won" : "lost"}`, `The match ended ${kda}.`], "news");
    }
  },
  tor(w, s, d) {
    const id = typeof d.c === "string" && d.c[0] === "t" ? d.c.slice(2) : "", a = id && this.torneo(id); antes.tor.call(this, w, s, d);
    const T = a?.ins && this.torneo(id); if (T && !T.ins) this.manda(jugadores(T), [T.n, "Ya salió el sorteo. Mira contra quién juegas."], [T.n, "The draw is out. See who you play against."], "cup");
  },
  podio(w, s, d) {
    const t = String(d.t), n = this.q("SELECT 1 FROM podios WHERE t = ?", t).length; antes.podio.call(this, w, s, d);
    const p = !n && this.q("SELECT v FROM podios WHERE t = ?", t)[0]; if (!p) return;
    const T = this.torneo(t), es = ["1er lugar", "2do lugar", "3er lugar"], en = ["1st place", "2nd place", "3rd place"];
    JSON.parse(p.v).v.forEach((l, i) => this.manda(l, [T.n, `Quedaste en el ${es[i]}. Tu premio está en camino.`], [T.n, `You got ${en[i]}. Your prize is on its way.`], "perfil"));
  }
});
