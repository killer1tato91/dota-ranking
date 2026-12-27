// Mi perfil, la tienda y ESCUDO, la moneda de prueba en Solana (devnet). No vale dinero. Se puede enviar entre jugadores.
document.head.insertAdjacentHTML("beforeend", `<style>
.pf{display:grid;grid-template-columns:200px minmax(0,1fr);gap:24px;align-items:start}
.pf .deck{grid-template-columns:1fr}.pf .c [data-card]{display:none}
.pf form,.pf label{display:grid;gap:6px;max-width:420px}.pf form{gap:12px}.pf input,.pf select{margin:0}
.pasos{list-style:none;margin:0;padding:0;display:grid;gap:14px;max-width:62ch}
.pasos p{margin:0 0 8px}.pasos b{display:block}.pasos .ya{color:#8fd6b4}
#emov{background:var(--panel);border-radius:14px;padding:14px;margin:0 0 16px;max-width:560px}#emov form{padding:0;border:0;background:none}#emov [hidden]{display:none}#emov>:last-child{margin-bottom:0}[data-emov][aria-expanded=true]{outline:2px solid var(--gold);outline-offset:2px}
.cod{display:inline-block;font:700 20px/1.3 ui-monospace,Consolas,monospace;padding:4px 12px;border:1px dashed var(--gold);border-radius:8px;user-select:all}
.mon{font-size:34px;color:var(--gold)}
.tien{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px;margin:0 0 20px;padding:0;list-style:none}
.tien li{background:var(--panel);border-radius:14px;padding:12px;display:grid;gap:8px;align-content:start}
.tien h3{margin:0;font:700 19px/1.2 Grenze,Georgia,serif;display:flex;align-items:center;gap:10px}.tien h3 svg{width:42px;height:42px;flex:none}
.tien p{margin:0}.tien select{margin:0;width:100%}
.tien .pre{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:auto}
.aviso{border:1px solid var(--gold);border-radius:12px;padding:8px 12px;margin:0 0 16px;max-width:70ch}
#pfmsg:not(:empty){margin:0 0 14px;padding:8px 12px;border-radius:10px;background:var(--panel);max-width:70ch}
.tit{display:inline-block;margin-left:8px;padding:1px 8px;border-radius:20px;border:1px solid var(--gold);color:var(--gold);font-size:13px;font-weight:700;text-shadow:none}
.c .tit{color:#6b4200;border-color:#9a6a10;margin:3px 0 0;align-self:flex-start}
details.rap,.c.rap{outline:2px solid #ffd76a;outline-offset:-2px;box-shadow:0 0 14px #ffc93c88!important}
details.aeg,.c.aeg{outline:3px double #f3b83f;outline-offset:-3px;box-shadow:0 0 20px #f3b83f!important}
.cou{position:absolute!important;left:0;bottom:0;width:34px;height:24px;z-index:2!important;pointer-events:none;animation:paseo 16s linear infinite}
details.p summary{position:relative}.hexed .cou{display:none}
body:has(#fondo.quieto) .cou{animation-play-state:paused}
@keyframes paseo{0%{left:0;transform:none}48%{left:calc(100% - 34px);transform:none}50%{left:calc(100% - 34px);transform:scaleX(-1)}98%{left:0;transform:scaleX(-1)}100%{left:0;transform:none}}

@media(max-width:700px){.pf{grid-template-columns:1fr}.pf .deck{max-width:200px}}
</style>`);
const ESC_URL = "https://killer1tato91.github.io/jj-opciones/escudo.json", ESC_RED = "https://api.devnet.solana.com";
{
  // Los mismos precios están en tienda.mjs del servidor. Si no coinciden, el servidor devuelve las monedas.
  const FR = ["Se le cayó el internet y el orgullo.", "Prometió no volver a pedir mid.", "Su courier pidió el traslado.", "Hasta la gallina del Hex juega mejor."];
  const TI = ["Rey del mid", "Soporte sufrido", "El que nunca wardea", "Cazador de couriers", "Dueño de Roshan", "Feeder honorífico"];
  const pollo = '<path d="M30 7Q39 7 39 16L45 19L39 21Q39 29 35 33Q31 40 21 40Q8 40 5 25L2 15L12 21Q20 23 24 19Q23 7 30 7Z" fill="#fff6e0"/><path d="M27 8Q26 2 30 4Q32 0 34 4Q38 3 36 8Z" fill="#e0402f"/><path d="M39 15L46 18L39 21Z" fill="#f39a1f"/><circle cx="34" cy="14" r="2" fill="#331a3c"/><path d="M12 26Q20 34 27 25Q24 37 15 33Z" fill="#e6cf9f"/><path d="M18 39V46M26 38V46M14 46H21M23 46H30" stroke="#f39a1f" stroke-width="2.5" fill="none"/>';
  const burro = '<path d="M5 20Q5 14 12 14H29L34 6L36 11L39 5L40 12L46 18L43 23L37 21L34 26V40H29V30H15V40H10V27Q6 26 5 20Z" fill="#a98a6b"/><path d="M12 12H27V22H12Z" fill="#c4472f"/><path d="M16 9H23V14H16Z" fill="#f3b83f"/><circle cx="39" cy="15" r="1.7" fill="#331a3c"/><path d="M5 18L2 27" stroke="#331a3c" stroke-width="2.5"/>';
  const TD = {
    hex: ["Hex", 300, "Tu rival sale convertido en gallina durante 24 horas.", pollo, 1],
    silencio: ["Silencio", 250, "Cambia el texto de su última noticia en el diario durante 24 horas.", '<path d="M5 9H43V32H24L14 42V32H5Z" fill="#7ec8ff"/><path d="M15 14L33 27M33 14L15 27" stroke="#331a3c" stroke-width="4.5"/>', 1, FR],
    linken: ["Linken", 300, "Bloquea el próximo Hex o Silencio. Dura hasta 7 días.", '<circle cx="24" cy="24" r="19" fill="#2f7f7a"/><circle cx="24" cy="24" r="12" fill="#8fe3d8"/><path d="M24 5Q34 24 24 43Q14 24 24 5Z" fill="#f3b83f"/>', 0],
    smoke: ["Smoke", 200, "Tus derrotas de las próximas 24 horas no salen en el diario.", '<path d="M12 40Q2 40 4 31Q6 24 13 25Q12 12 24 11Q35 11 36 22Q45 21 45 30Q45 40 35 40Z" fill="#a99bb8"/><path d="M17 30Q22 24 28 29T38 29" stroke="#efe4f4" stroke-width="3" fill="none"/>', 0],
    courier: ["Courier", 600, "Un burrito con tus compras camina por tu carta durante 30 días.", burro, 0],
    rapier: ["Rapier", 800, "Borde dorado con brillo durante 30 días.", '<path d="M42 4L45 7L22 32L16 27Z" fill="#fff0b8"/><path d="M42 4L45 7L22 32L19 29.500Z" fill="#f3b83f"/><path d="M10 24L25 38L21 41L7 28Z" fill="#c4472f"/><path d="M13 33L17 37L8 46L3 41Z" fill="#8a5a2b"/>', 0],
    titulo: ["Título", 500, "Un título junto a tu nombre durante 30 días.", '<path d="M4 14H44V34H4Z" fill="#f3b83f"/><path d="M4 14L10 24L4 34ZM44 14L38 24L44 34Z" fill="#c4472f"/><path d="M14 21H34M17 27H31" stroke="#331a3c" stroke-width="3"/>', 0, TI],
    aegis: ["Aegis", 1500, "Un marco único. Solo lo tiene uno: quien lo compre después te lo quita, y cada vez cuesta 250 más.", '<path d="M24 3L43 11Q43 35 24 46Q5 35 5 11Z" fill="#f3b83f"/><path d="M24 9L37 15Q36 32 24 40Q12 32 11 15Z" fill="#c4472f"/><path d="M24 15L28 22L35 24L28 27L24 35L20 27L13 24L20 22Z" fill="#fff0b8"/>', 0],
    pase: ["Pase", 500, "Con él un jugador entra a un campeonato. Cómpralo para ti o regálalo. No se revende.", '<path d="M4 13H44V20A4 4 0 0 0 44 28V35H4V28A4 4 0 0 0 4 20Z" fill="#f3b83f"/><path d="M31 14V34" stroke="#8a5a2b" stroke-width="2" stroke-dasharray="3 3"/><path d="M18 17L20.500 22L26 23L22 27L23 32L18 29.500L13 32L14 27L10 23L15.500 22Z" fill="#c4472f"/>', 2]
  };
  const PG = [["Heraldo", 15], ["Guardián", 20], ["Cruzado", 35], ["Arconte", 45], ["Leyenda", 55], ["Ancestro", 65], ["Divino", 80], ["Inmortal", 100]];
  const dib = (d, c = "") => `<svg class="${c}" viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
  VIEWS.perfil = "Mi perfil"; VIEWS.tienda = "Tienda";

  // ---------- lo que publica el servidor ----------
  const B = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/, num = x => Number.isFinite(x) && x >= 0;
  const sano = d => {
    if (d?.version !== 1 || !B.test(d.mint) || typeof d.jugadores !== "object") return null;
    const id = x => /^\d{1,10}$/.test(x); if (num(d.pase) && d.pase) TD.pase[1] = d.pase;   // el precio del pase lo pone el servidor
    return {mint: d.mint, caja: B.test(d.caja) ? d.caja : "", total: ['tope', 'reserva', 'juego'].every(k => num(d.total?.[k])) ? d.total : null, visto: num(d.visto) ? d.visto : 0, aegis: num(d.aegis) ? d.aegis : 1500, auto: d.auto === 1, pase: num(d.pase) ? d.pase : 0,
      jug: Object.fromEntries(Object.entries(d.jugadores).filter(([k, j]) => id(k) && B.test(j?.w) && num(j.saldo) && num(j.ganado))),
      lista: (Array.isArray(d.lista) ? d.lista : []).filter(id),
      ef: (Array.isArray(d.efectos) ? d.efectos : []).filter(e => TD[e?.item] && id(e.a) && id(e.de) && num(e.t) && num(e.hasta) && Number.isInteger(e.op)),
      hist: (Array.isArray(d.historial) ? d.historial : []).filter(h => h && (TD[h.item] || h.item === "gana" || h.item === "envio" || h.item === "copa" || h.item === "mision") && id(h.a) && id(h.de) && num(h.t) && /^\w{60,90}$/.test(h.sig))};
  };
  let E = sano(readJson("dota-escudo", null)), falta = "";
  async function trae() {
    try {
      const r = await fetch(`${ESC_URL}?t=${Math.floor(Date.now() / 6e4)}`, {cache: "no-store", signal: AbortSignal.timeout(15000)});
      if (r.status === 404) { falta = "La moneda todavía no está encendida en el servidor."; }
      else if (r.ok) { const d = await r.json(), s = sano(d); if (s) { falta = ""; const cambia = JSON.stringify(s) !== JSON.stringify(E); E = s; keep("dota-escudo", d); if (cambia && data) { drawList(); sig = ""; drawHero(); } } }
    } catch (e) { /* Se queda con lo último guardado. */ }
    pinta();
    if (W && tengo === null) mira().catch(() => {});
  }
  const ya = () => Date.now() / 1000;
  const efs = id => (E?.ef || []).filter(e => +e.a === id && e.hasta > ya());
  const nom = id => all().find(p => p[0] === +id)?.[1] || "Jugador " + id;

  // ---------- efectos ----------
  const lista0 = drawList;
  const decora = raiz => raiz.querySelectorAll("details[data-id], .c").forEach(el => {
    const id = +(el.dataset.id || el.querySelector("[data-card]")?.dataset.card), l = efs(id);
    if (!l.length || el.dataset.ef) return;
    el.dataset.ef = 1;
    const tiene = k => l.find(e => e.item === k), carta = !el.matches("details");
    if (tiene("rapier")) el.classList.add("rap");
    if (tiene("aegis")) el.classList.add("aeg");
    const t = tiene("titulo"), h = tiene("hex"), chip = x => (carta ? el.querySelector(".nm") : el.querySelector(".name")).insertAdjacentHTML("afterend", `<span class="tit">${esc(x)}</span>`);
    if (t && TI[t.op]) chip(TI[t.op]);
    if (tiene("aegis")) chip("Tiene el Aegis");
    if (h) { el.classList.add("hexed"); const s = el.querySelector(carta ? ".face>svg" : "svg.ico"); if (s) s.outerHTML = dib(pollo, carta ? "" : "ico"); chip("Gallina, gracias a " + nom(h.de)); }
    if (tiene("courier")) (carta ? el.querySelector(".face") : el.querySelector("summary")).insertAdjacentHTML("beforeend", dib(burro, "cou"));
  });
  drawList = function () { lista0(); decora($("list")); };
  const news0 = news;
  news = function () {
    const n = news0();
    if (!data) return n;
    data.players.forEach(p => {
      const l = efs(p.id), s = l.find(e => e.item === "smoke"), c = l.find(e => e.item === "silencio");
      if (s) for (let i = n.length; i--;) if (n[i].who === p.name && n[i].m && !won(n[i].m) && n[i].m.start_time >= s.t - 3600) n.splice(i, 1);
      if (c && FR[c.op]) { const x = n.find(x => x.who === p.name); if (x) x.text = `${FR[c.op]} Silenciado por ${nom(c.de)}.`; }
    });
    return n;
  };

  // ---------- wallet ----------
  const phantom = () => { const p = window.phantom?.solana || window.solana; return p?.isPhantom ? p : null; };
  let W = "", sol = 0, tengo = null, ocupa = false, L = null, con = null;
  // Wallet propia: la llave se crea y se queda en este navegador. Solo sirve para la moneda de prueba.
  // La copia lleva «ESCUDO-» delante, y solo se acepta así: nadie puede pegar aquí la llave de una wallet con dinero.
  const A58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  const a58 = b => { let n = 0n, t = ""; b.forEach(x => { n = n * 256n + BigInt(x); }); while (n) { t = A58[Number(n % 58n)] + t; n /= 58n; } for (const x of b) { if (x) break; t = "1" + t; } return t; };
  const de58 = t => { let n = 0n; for (const c of t) n = n * 58n + BigInt(A58.indexOf(c)); const b = []; while (n) { b.unshift(Number(n % 256n)); n /= 256n; } for (const c of t) { if (c !== "1") break; b.unshift(0); } return Uint8Array.from(b); };
  const copiaDe = () => { const c = readJson("dota-wallet", ""); return typeof c === "string" && /^ESCUDO-[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(c) ? c : ""; };
  const abre = async c => (await libreria()).Keypair.fromSecretKey(de58(c.slice(7)));
  const ponla = async (k, c) => { keep("dota-wallet", c); if (copiaDe() !== c) throw Error("Este navegador no deja guardar la wallet. Quita el modo incógnito."); W = k.publicKey.toString(); tengo = null; await mira().catch(() => {}); };
  const crea = () => haz(async () => {
    if (copiaDe()) return "Ya tienes una wallet aquí.";
    const k = (await libreria()).Keypair.generate();
    await ponla(k, "ESCUDO-" + a58(k.secretKey)); return "Tu wallet está lista. Guarda la copia antes de seguir.";
  }, "Creando tu wallet…");
  const recupera = async () => {
    const c = (await dialogo.pide("Pega la copia de tu wallet. Empieza por ESCUDO-") || "").trim();
    if (!c) return;
    haz(async () => {
      if (!/^ESCUDO-[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(c)) throw Error("Esa copia no es de aquí. Tiene que empezar por ESCUDO-. No pegues claves de otras wallets.");
      let k; try { k = await abre(c); } catch (e) { throw Error("La copia está incompleta."); }
      await ponla(k, c); return "Recuperaste tu wallet.";
    }, "Abriendo tu wallet…");
  };
  const guardaCopia = () => {
    const u = URL.createObjectURL(new Blob([`Wallet de ESCUDO, la moneda de prueba de La Escuadra\nJugador: ${cfg.name}\nDireccion: ${W}\n\nCopia para recuperarla. No se la mandes a nadie, quien la tenga puede usar tus monedas:\n${copiaDe()}\n`], {type: "text/plain"}));
    const a = document.createElement("a"); a.href = u; a.download = "mi-wallet-escudo.txt"; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
    keep("dota-copia", W); pinta(); dice("Copia guardada en tus descargas. No se la mandes a nadie.");
  };
  const enPhantom = t => copiaDe() ? t.replace("Confirma en Phantom: ", "Enviando a la red: ") : t;
  const libreria = () => L ||= new Promise((ok, mal) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/@solana/web3.js@1.99.0/lib/index.iife.min.js";
    s.integrity = "sha384-DjHoHg45N+L5RZPO5p+uK874TyHExfoonwFDUKKpozAERZGg+SY8y+ntxvWd672b"; s.crossOrigin = "anonymous";
    s.onload = () => { con = new solanaWeb3.Connection(ESC_RED, "confirmed"); ok(solanaWeb3); };
    s.onerror = () => { L = null; mal(Error("No se pudo cargar la conexión con Solana.")); };
    document.head.append(s);
  });
  const P22 = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb", ATA = "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL", MEM = "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr";
  const cuenta = (S, w) => S.PublicKey.findProgramAddressSync([new S.PublicKey(w).toBytes(), new S.PublicKey(P22).toBytes(), new S.PublicKey(E.mint).toBytes()], new S.PublicKey(ATA))[0];
  async function mira() {
    if (!W || !E) return;
    const S = await libreria(), [b, a] = await Promise.all([con.getBalance(new S.PublicKey(W)), con.getAccountInfo(cuenta(S, W))]);
    sol = b / 1e9;
    tengo = a ? Number(new DataView(a.data.buffer, a.data.byteOffset + 64, 8).getBigUint64(0, true)) : 0;
    pinta();
  }
  async function confirma(sig) {
    for (let i = 0; i < 30; i++) {
      const s = (await con.getSignatureStatuses([sig])).value[0];
      if (s?.err) throw Error("La red rechazó la operación.");
      if (s && s.confirmationStatus !== "processed") return true;
      await new Promise(r => setTimeout(r, 1500));
    }
    return false;
  }
  async function manda(arma, pregunta, firmada) {
    const mia = copiaDe();
    if (mia && !await dialogo.si(pregunta)) throw {code: 4001};
    const S = await libreria(), yoW = new S.PublicKey(W), tx = new S.Transaction().add(...arma(S, yoW));
    tx.feePayer = yoW; tx.recentBlockhash = (await con.getLatestBlockhash()).blockhash;
    if (mia) tx.sign(await abre(mia));
    const f = mia ? tx : await phantom().signTransaction(tx);
    const g = await con.sendRawTransaction(f.serialize()); firmada?.(g);
    return confirma(g);
  }
  // Lo que gastas vuelve a la caja del servidor. Si el servidor todavía es de los de antes y no publica su caja, se quema.
  const cobro = (S, n) => {
    const K = (k, s, e) => ({pubkey: new S.PublicKey(k), isSigner: s, isWritable: e}), d = new Uint8Array(10); d[0] = E.caja ? 12 : 15; new DataView(d.buffer).setBigUint64(1, BigInt(n), true);
    return new S.TransactionInstruction({programId: new S.PublicKey(P22), data: d, keys: E.caja ? [K(cuenta(S, W), false, true), K(E.mint, false, false), K(E.caja, false, true), K(W, true, false)] : [K(cuenta(S, W), false, true), K(E.mint, false, true), K(W, true, false)]});
  };
  const memo = (S, t) => new S.TransactionInstruction({programId: new S.PublicKey(MEM), keys: [], data: new TextEncoder().encode(t)});
  const dice = t => { if ($("pfmsg")) $("pfmsg").textContent = t; };
  async function haz(f, espera) {
    if (ocupa) return;
    ocupa = true; dice(enPhantom(espera)); pinta();
    try { dice(await f() || ""); }
    catch (e) { dice(e?.code === 4001 || /reject|rechaz/i.test(e?.message) ? "Cancelaste. No se gastó nada." : /insufficient|0x1\b|debit an account/i.test(e?.message) ? "No te alcanza. Revisa tus monedas y tu SOL de prueba." : "No se pudo. " + String(e?.message || e).slice(0, 140)); }
    finally { ocupa = false; pinta(); mira().catch(() => {}); }
  }
  const conecta = () => haz(async () => { W = (await phantom().connect()).publicKey.toString(); await mira(); }, "Abre Phantom y acepta la conexión…");
  const compra = (k, a, op) => haz(async () => {
    const n = k === "aegis" ? E.aegis : TD[k][1];
    const bien = await manda(S => [cobro(S, n), memo(S, `escuadra:compra:${k}:${a}:${op}`)], `¿Comprar ${TD[k][0]} por ${n} ESCUDO?`);
    return bien ? `Compraste ${TD[k][0]}. Se ve en la página en unos 15 minutos.` : "La red está lenta. Mira tus monedas en un minuto antes de volver a comprar.";
  }, `Confirma en Phantom: ${TD[k][0]}…`);

  const quien = a => E.jug[a] ? nom(a) : a.slice(0, 4) + "…" + a.slice(-4);
  const envia = (a, n) => haz(async () => {
    const para = E.jug[a]?.w || a, S = await libreria();
    if (para === W) throw Error("Esa es tu propia wallet.");
    if (!E.jug[a]) { let k; try { k = de58(para); } catch (e) {} if (k?.length !== 32 || !S.PublicKey.isOnCurve(k)) throw Error("Esa dirección no es de una wallet. Cópiala otra vez completa."); }
    const bien = await manda((S, w) => {
      const K = (k, s, e) => ({pubkey: new S.PublicKey(k), isSigner: s, isWritable: e}), d = new Uint8Array(10);
      d[0] = 12; new DataView(d.buffer).setBigUint64(1, BigInt(n), true);
      return [new S.TransactionInstruction({programId: new S.PublicKey(ATA), data: Uint8Array.of(1), keys: [K(W, true, true), K(cuenta(S, para), false, true), K(para, false, false), K(E.mint, false, false), K(S.SystemProgram.programId, false, false), K(P22, false, false)]}),
        new S.TransactionInstruction({programId: new S.PublicKey(P22), data: d, keys: [K(cuenta(S, W), false, true), K(E.mint, false, false), K(cuenta(S, para), false, true), K(W, true, false)]}), memo(S, "escuadra:envio")];
    }, `¿Enviar ${n} ESCUDO a ${quien(a)}? No se puede deshacer.`);
    if (bien) mov = "";
    return bien ? `Enviaste ${n.toLocaleString("es")} ESCUDO a ${quien(a)}.` : "La red está lenta. Mira tus monedas en un minuto antes de volver a enviar.";
  }, `Confirma en Phantom: ${n.toLocaleString("es")} ESCUDO para ${quien(a)}…`);

  // ---------- pantallas ----------
  const caja = document.createElement("div");
  let pintado = "";
  const saldo = () => { const j = window.perfil?.mio() && E?.jug[yo.id]; return !j ? 0 : j.w === W ? tengo ?? j.saldo : j.saldo; };
  // Firma para demostrar que la wallet es tuya. Es una operación que nunca se manda a la red.
  const b64 = b => btoa(String.fromCharCode(...b));
  const firma = async id => {
    const S = await libreria(), w = W, mia = copiaDe(), tx = new S.Transaction().add(memo(S, "escuadra:wallet:" + id));
    tx.feePayer = new S.PublicKey(w); tx.recentBlockhash = E.mint;
    if (mia) tx.sign(await abre(mia));
    const f = mia ? tx : await phantom().signTransaction(tx);
    return {w, m: b64(f.serializeMessage()), f: b64(f.signature)};
  };
  window.monedas = {firma, pinta: () => pinta(), get propia() { return !!copiaDe(); }, haz, manda, memo, cobro, efectos: efs, cuenta, dib, dice, saldo, TD, P22, ATA, get W() { return W; }, get E() { return E; }, get ocupa() { return ocupa; }};
  const contador = () => !E || E.jug[yo.id] ? "" : '<p><span class="mon num">0</span> ESCUDO. Para empezar a ganar, termina los pasos de aquí abajo.</p>';
  document.querySelector(".top h1").insertAdjacentHTML("afterend", '<button type="button" id="monedero" data-v="perfil" title="Ver mis monedas" style="border-radius:22px;border-color:var(--gold);display:inline-flex;align-items:center;gap:8px;flex:none"><svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#f3b83f"/><path d="M24 10L36 15Q36 31 24 38Q12 31 12 15Z" fill="#331a3c"/></svg><span></span></button>');
  const resta = s => { const h = Math.max(1, Math.round((s - ya()) / 3600)); return h < 48 ? `${h} h` : `${Math.round(h / 24)} días`; };
  const PRUEBA = '<p class="aviso">ESCUDO es una moneda de prueba. No vale dinero. Se gana jugando, se gasta aquí y se la puedes enviar a otros jugadores.</p>';
  // Enviar y Recibir están siempre a la vista. mov: qué panel está abierto; a quién: el jugador de un enlace «#enviar=ID».
  let mov = "", aQuien = "";
  const manos = () => {
    const l = Object.keys(E.jug).filter(id => +id !== yo.id), b = (k, t) => `<button type="button" class="go2" data-emov="${k}" aria-expanded="${mov === k}">${t}</button>`;
    const env = !W ? "<p>Primero crea tu wallet, aquí abajo.</p>" : `<form id="mandar"><label>Para<select id="mdq">${l.map(id => `<option value="${id}" ${id === aQuien ? "selected" : ""}>${esc(nom(id))}</option>`).join("")}<option value="">Otra dirección</option></select></label><label id="mdwl" ${l.length ? "hidden" : ""}>Dirección de la wallet<input id="mdw" maxlength="44" autocomplete="off" spellcheck="false"></label><label>Cuántas<input id="mdn" required inputmode="numeric" maxlength="7" autocomplete="off"></label><div class="bar" style="margin:0"><button class="go2" ${ocupa ? "disabled" : ""}>Enviar</button><button type="button" data-etodo="1">Poner todo mi saldo</button></div><p class="dim" style="margin:0">Un envío no se puede deshacer.${l.length ? "" : " Cuando otros jugadores unan su wallet, los verás aquí por su nombre."}</p></form>`;
    const rec = !W ? "<p>Primero crea tu wallet, aquí abajo.</p>" : `<p>Esta es tu dirección. Pásasela a quien te va a enviar ESCUDO.</p><p><span class="cod" style="font-size:14px;overflow-wrap:anywhere" data-es="1">${W}</span></p><div class="bar"><button data-edir="1">Copiar mi dirección</button>${E.jug[yo.id]?.w === W ? '<button data-eenl="1">Compartir un enlace para que me envíen</button>' : ""}</div><p class="dim">Solo sirve para ESCUDO, la moneda de prueba. No mandes aquí monedas con dinero de verdad.</p>`;
    return `<div class="bar">${b("env", "Enviar")}${b("rec", "Recibir")}</div>${mov ? `<div id="emov">${mov === "env" ? env : rec}</div>` : ""}`;
  };
  const pasos = () => { const h = pasos0(), t = "en total.</p>"; return !E ? h : h.includes(t) ? h.replace(t, () => t + (window.reparto?.(saldo()) || "") + manos()) : manos() + h; };
  function pasos0() {
    if (!E) return `<p>${falta || "Cargando la moneda…"}</p>`;
    const j = E.jug[yo.id];
    if (!W) return `${j ? `<p><span class="mon num">${j.saldo.toLocaleString("es")}</span> ESCUDO. Has ganado ${j.ganado.toLocaleString("es")} en total.</p>` : ""}<p><b>Necesitas una wallet.</b> Es donde se guardan tus monedas. Se crea aquí mismo, gratis y sin instalar nada.</p><div class="bar"><button class="go2" data-ecrea="1">Crear mi wallet</button><button data-erec="1">Ya tengo una copia</button>${phantom() ? '<button data-econ="1">Usar Phantom</button>' : ""}</div>`;
    const propia = !copiaDe() ? "" : `<div class="bar"><button data-ecopia="1">Guardar copia de mi wallet</button></div>${readJson("dota-copia", "") === W ? "" : '<p><b>Guarda la copia.</b> Tu wallet vive en este navegador: si borras sus datos o cambias de teléfono, sin la copia pierdes tus monedas.</p>'}`;
    const corta = `<span class="cod" style="font-size:14px;overflow-wrap:anywhere">${W}</span>`;
    if (j?.w === W) return `<p><span class="mon num">${(tengo ?? j.saldo).toLocaleString("es")}</span> ESCUDO. Has ganado ${j.ganado.toLocaleString("es")} en total.</p>${sol < .001 ? '<p>Te falta SOL de prueba para pagar las comisiones. El servidor te manda un poco gratis; puede tardar.</p>' : ""}<p class="dim">Wallet: ${corta}</p>${propia}`;
    const cambio = j ? "<p>Tu perfil usa otra wallet. Si pones este código, pasa a esta. Las monedas de la otra se quedan allá.</p>" : "";
    if (E.auto) return `${propia}${window.pases?.wallet === W ? "<p><b>Tu wallet ya está unida a tu cuenta.</b> En unos 15 minutos aparecen aquí tus monedas y el SOL de prueba para comprar.</p>" : j || window.pases?.wallet || !copiaDe() ? `${j ? "<p>Tu perfil usa otra wallet. Las monedas de la otra se quedan allá.</p>" : ""}<div class="bar"><button class="go2" data-eune="1">Usar esta wallet</button></div>` : "<p>Uniendo tu wallet a tu cuenta…</p>"}`;
    if (!E.lista.includes(String(yo.id))) return `<p>Tu ID, ${yo.id}, todavía no está en la lista de la moneda. Pídele a Killer que te agregue.</p>`;
    return `${propia}${cambio}<p><b>Falta un paso:</b> copia este código y pégalo en el resumen de tu perfil de Steam. Así sabemos que la cuenta es tuya.</p><p><span class="cod" style="font-size:14px;overflow-wrap:anywhere">ESC-${W}</span></p><div class="bar"><button data-ecod="1">Copiar código</button><a class="go2" href="https://steamcommunity.com/my/edit/info" target="_blank" rel="noopener">Abrir mi perfil de Steam</a></div><p>Tu perfil de Steam tiene que estar público. En unos 15 minutos aparecen aquí tus monedas y el SOL de prueba para comprar. Después ya puedes borrar el código.</p>`;
  }
  function perfilHtml() {
    if (!window.perfil?.mio()) return `<h2>Mi perfil</h2>${window.perfil?.ficha() || '<p>Entra con tu cuenta de Steam. La página sabrá tu ID de Dota y te reconocerá en cualquier teléfono o PC.</p><div class="bar"><button class="go2" data-steam="1">Entrar con Steam</button></div><p class="dim">La contraseña se la das solo a Steam, en steamcommunity.com. Esta página nunca la ve.</p>'}`;
    const s = data ? rankAll() : [], p = s.find(x => x.id === yo.id), l = efs(yo.id);
    return `<h2>Mi perfil</h2><div class="pf"><ul class="deck">${p ? deckCard(p) : ""}</ul><div>
<div class="bar" style="margin-top:0"><button data-salir="1">Salir</button></div>
<label>Mi rol<select id="pfrol">${POS.map((t, i) => `<option value="${i}" ${i === roleOf(yo.id) ? "selected" : ""}>${t}</option>`).join("")}</select></label>
<h2>Mis monedas</h2>${contador()}${PRUEBA}${pasos()}
<h2>Mis objetos activos</h2>${l.length ? `<ul>${l.map(e => `<li>${TD[e.item][0]}${+e.de !== yo.id ? `, de ${esc(nom(e.de))}` : ""}. Quedan ${resta(e.hasta)}.</li>`).join("")}</ul>` : "<p>No tienes ninguno. Míralos en la Tienda.</p>"}</div></div>`;
  }
  function tiendaHtml() {
    const j = window.perfil?.mio() && E?.jug[yo.id], puede = j && j.w === W && !ocupa, hay = tengo ?? j?.saldo ?? 0, rivales = all().filter(p => p[0] !== yo?.id);
    const por = !E ? falta || "Cargando…" : !window.perfil?.mio() ? "Para comprar, entra primero en Mi perfil." : !W || !j || j.w !== W ? "Para comprar, crea tu wallet en Mi perfil." : `Tienes ${hay.toLocaleString("es")} ESCUDO.`;
    return `<h2>Tienda</h2>${PRUEBA}${E?.total ? `<p>En juego hay ${E.total.juego.toLocaleString("es")} ESCUDO. El tope es de ${E.total.tope.toLocaleString("es")}, y ${E.total.reserva.toLocaleString("es")} están apartados como reserva de La Escuadra.</p>${num(E.total.caja) ? `<p data-es="1">${window.idioma?.en ? `What you spend is not destroyed: it goes back to the server and pays new rewards. It holds ${E.total.caja.toLocaleString("en")} now.` : `Lo que gastas no se destruye: vuelve al servidor y con eso se pagan nuevos premios. Ahora guarda ${E.total.caja.toLocaleString("es")}.`}</p>` : ""}` : ""}<p>${por}</p>${puede ? window.reparto?.(hay) || "" : ""}<ul class="tien">${Object.entries(TD).filter(([k]) => k !== "pase" || E?.pase).map(([k, [t, n, d, s, riv, ops]]) => {
      const pr = k === "aegis" ? E?.aegis || n : n, quienes = riv === 2 && yo ? [[yo.id, "Para mí"], ...rivales] : rivales, falt = puede && hay < pr;
      return `<li><h3 data-gr="${k}" role="button" tabindex="0">${dib(s)}${t}</h3><p>${d}</p>${riv ? `<select data-riv="${k}" aria-label="${riv === 2 ? "Para quién" : `Rival para ${t}`}">${quienes.map(p => `<option value="${p[0]}">${esc(p[1])}</option>`).join("")}</select>` : ""}${ops ? `<select data-ops="${k}" aria-label="Texto para ${t}">${ops.map((x, i) => `<option value="${i}">${x}</option>`).join("")}</select>` : ""}<div class="pre"><b>${pr.toLocaleString("es")} ESCUDO</b><button data-ecom="${k}" ${puede && !falt ? "" : "disabled"}>${falt ? `Faltan ${(pr - hay).toLocaleString("es")}` : "Comprar"}</button></div></li>`;
    }).join("")}</ul>
<h2>Cómo se gana</h2><p>Ganando partidas de Dota. Cada modo y cada medalla pagan distinto.</p><div class="bar"><button data-v="ganar">Ver cuánto se gana</button></div>
<h2>Últimos movimientos</h2>${E?.hist.length ? E.hist.slice(0, 15).map(h => `<div class="n"><p>${h.item === "envio" ? `<b>${esc(nom(h.de))} le envió ${+h.n || 0} ESCUDO a ${esc(nom(h.a))}</b>` : h.item === "mision" ? `<b>${esc(nom(h.a))} ganó ${+h.n || 0} ESCUDO con una misión</b>` : h.item === "copa" ? `<b>${esc(nom(h.a))} ganó ${+h.n || 0} ESCUDO</b> en un campeonato.` : h.item === "gana" ? `<b>${esc(nom(h.a))} ganó ${+h.n || 0} ESCUDO</b> por ${h.v > 1 ? `${+h.v} victorias` : "una victoria"}.` : `<b>${esc(nom(h.de))}: ${TD[h.item][0]}${h.a !== h.de ? ` a ${esc(nom(h.a))}` : ""}</b>${h.r === "bloqueado" ? "Lo bloqueó su Linken." : h.r === "devuelto" ? `Se le devolvieron las monedas. ${esc(h.por || "")}` : "Activado."}`}</p><span class="dim">${ago(h.t)}. <a class="dim" href="https://explorer.solana.com/tx/${h.sig}?cluster=devnet" target="_blank" rel="noopener">Ver en Solana</a></span></div>`).join("") : "<p>Todavía no hay movimientos.</p>"}`;
  }
  function pinta() {
    $("monedero").lastChild.textContent = saldo().toLocaleString("es") + " ESCUDO";
    if (view !== "perfil" && view !== "tienda") return;
    if (caja.parentNode !== $("view")) $("view").replaceChildren(caja);
    const h = view === "perfil" ? perfilHtml() : tiendaHtml(), k = view + h;
    if (k === pintado) return;
    const foco = caja.contains(document.activeElement) && document.activeElement.matches("input,select");
    if (foco && pintado.startsWith(view)) return;   // no se borra lo que estás escribiendo
    const m = $("pfmsg")?.textContent || "", v = {};
    caja.querySelectorAll("select[data-riv],select[data-ops]").forEach(s => { v[(s.dataset.riv ? "riv" : "ops") + (s.dataset.riv || s.dataset.ops)] = s.value; });
    const F = ["mdq", "mdw", "mdn"].map(i => $(i)?.value);
    caja.innerHTML = '<p id="pfmsg" role="status"></p>' + h; pintado = k;
    if (F[0] !== undefined && $("mdq")) { if ([...$("mdq").options].some(o => o.value === F[0])) $("mdq").value = F[0]; $("mdw").value = F[1]; $("mdn").value = F[2]; $("mdwl").hidden = !!$("mdq").value; }
    $("pfmsg").textContent = pintado.startsWith(view) ? m : "";
    caja.querySelectorAll("select[data-riv],select[data-ops]").forEach(s => { const x = v[(s.dataset.riv ? "riv" : "ops") + (s.dataset.riv || s.dataset.ops)]; if (x && [...s.options].some(o => o.value === x)) s.value = x; });
    decora(caja);
  }
  const dibuja0 = draw;
  draw = function () { dibuja0(); if (view === "perfil" || view === "tienda") $("range").hidden = true; pinta(); };
  document.addEventListener("focusout", () => setTimeout(pinta, 300));
  document.addEventListener("change", e => { if (e.target.id === "mdq") { $("mdwl").hidden = !!e.target.value; if (!e.target.value) $("mdw").focus(); }
    if (e.target.id === "pfrol") { edit("r:" + yo.id, +e.target.value); } });
  document.addEventListener("submit", async e => {
    if (e.target.id === "mandar") {
      e.preventDefault();
      const n = Number($("mdn").value.replace(/[.,\s]/g, "")), a = $("mdq").value || $("mdw").value.trim();
      if (!$("mdq").value && !B.test(a)) return dice("Escribe la dirección completa de la wallet.");
      if (!Number.isInteger(n) || n < 1) return dice("Escribe cuántas monedas quieres enviar.");
      if (n > saldo()) return dice(`Solo tienes ${saldo().toLocaleString("es")} ESCUDO.`);
      document.activeElement?.blur();
      return envia(a, n);
    }
  });
  document.addEventListener("click", e => {
    const d = e.target.closest("button")?.dataset;
    if (!d) return;
    if (d.emov) { mov = mov === d.emov ? "" : d.emov; pinta(); $("emov")?.scrollIntoView({block: "nearest"}); }
    if (d.etodo) $("mdn").value = saldo();
    const copia = (t, bien) => navigator.clipboard.writeText(t).then(() => dice(bien), () => dice("No se pudo copiar. Selecciónalo y cópialo a mano."));
    if (d.edir) copia(W, "Dirección copiada.");
    if (d.eenl) { const u = "https://miescuadra.com/#enviar=" + yo.id; navigator.share && matchMedia("(hover:none)").matches ? navigator.share({title: "La Escuadra", url: u}).catch(() => {}) : copia(u, "Enlace copiado. Quien lo abra ya te tiene elegido para enviarte."); }
    if (d.econ) conecta();
    if (d.ecrea) crea();
    if (d.erec) recupera();
    if (d.ecopia) guardaCopia();
    if (d.ecod) navigator.clipboard.writeText("ESC-" + W).then(() => dice("Código copiado. Pégalo en el resumen de tu perfil de Steam y guarda."), () => dice("No se pudo copiar. Selecciónalo y cópialo a mano."));
    if (d.ecom && E) {
      const k = d.ecom, a = TD[k][4] ? caja.querySelector(`[data-riv="${k}"]`)?.value : yo.id, op = caja.querySelector(`[data-ops="${k}"]`)?.value || 0;
      if (a) compra(k, a, op);
    }
  });
  // La wallet de aquí manda. Si no hay, y ya diste permiso antes, Phantom conecta solo.
  if (copiaDe()) abre(copiaDe()).then(k => { W = k.publicKey.toString(); pinta(); return mira(); }).catch(() => {});
  else setTimeout(() => { if (copiaDe()) return; const p = phantom(); p?.connect({onlyIfTrusted: true}).then(r => { W = r.publicKey.toString(); return mira(); }).catch(() => {}); p?.on?.("accountChanged", k => { if (copiaDe()) return; W = k ? k.toString() : ""; tengo = null; pinta(); mira().catch(() => {}); }); }, 800);
  { const m = /^#enviar=(\d{1,10})$/.exec(location.hash); if (m) { mov = "env"; aQuien = m[1]; history.replaceState(null, "", location.pathname); addEventListener("load", () => document.querySelector('#tabs [data-v="perfil"]')?.click()); } }
  trae(); setInterval(() => { if (!document.hidden) trae(); }, 120e3);
}
if (data) draw();
