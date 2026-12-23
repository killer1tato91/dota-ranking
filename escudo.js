// Mi perfil, la tienda y ESCUDO, la moneda de prueba en Solana (devnet). No vale dinero. Se puede enviar entre jugadores.
document.head.insertAdjacentHTML("beforeend", `<style>
.pf{display:grid;grid-template-columns:200px minmax(0,1fr);gap:24px;align-items:start}
.pf .deck{grid-template-columns:1fr}.pf .c [data-card]{display:none}
.pf form,.pf label{display:grid;gap:6px;max-width:420px}.pf form{gap:12px}.pf input,.pf select{margin:0}
.pasos{list-style:none;margin:0;padding:0;display:grid;gap:14px;max-width:62ch}
.pasos p{margin:0 0 8px}.pasos b{display:block}.pasos .ya{color:#8fd6b4}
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
@media(prefers-reduced-motion:reduce){.cou{animation:none}}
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
    aegis: ["Aegis", 1500, "Un marco único. Solo lo tiene uno: quien lo compre después te lo quita, y cada vez cuesta 250 más.", '<path d="M24 3L43 11Q43 35 24 46Q5 35 5 11Z" fill="#f3b83f"/><path d="M24 9L37 15Q36 32 24 40Q12 32 11 15Z" fill="#c4472f"/><path d="M24 15L28 22L35 24L28 27L24 35L20 27L13 24L20 22Z" fill="#fff0b8"/>', 0]
  };
  const PG = [["Heraldo", 15], ["Guardián", 20], ["Cruzado", 35], ["Arconte", 45], ["Leyenda", 55], ["Ancestro", 65], ["Divino", 80], ["Inmortal", 100]];
  const dib = (d, c = "") => `<svg class="${c}" viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
  VIEWS.perfil = "Mi perfil"; VIEWS.tienda = "Tienda";

  // ---------- lo que publica el servidor ----------
  const B = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/, num = x => Number.isFinite(x) && x >= 0;
  const sano = d => {
    if (d?.version !== 1 || !B.test(d.mint) || typeof d.jugadores !== "object") return null;
    const id = x => /^\d{1,10}$/.test(x);
    return {mint: d.mint, visto: num(d.visto) ? d.visto : 0, aegis: num(d.aegis) ? d.aegis : 1500,
      jug: Object.fromEntries(Object.entries(d.jugadores).filter(([k, j]) => id(k) && B.test(j?.w) && num(j.saldo) && num(j.ganado))),
      espera: (Array.isArray(d.espera) ? d.espera : []).filter(e => id(e?.id) && B.test(e.w)),
      ef: (Array.isArray(d.efectos) ? d.efectos : []).filter(e => TD[e?.item] && id(e.a) && id(e.de) && num(e.t) && num(e.hasta) && Number.isInteger(e.op)),
      hist: (Array.isArray(d.historial) ? d.historial : []).filter(h => h && (TD[h.item] || h.item === "gana" || h.item === "envio") && id(h.a) && id(h.de) && num(h.t) && /^\w{60,90}$/.test(h.sig))};
  };
  let E = sano(readJson("dota-escudo", null)), falta = "";
  async function trae() {
    try {
      const r = await fetch(`${ESC_URL}?t=${Math.floor(Date.now() / 6e4)}`, {cache: "no-store", signal: AbortSignal.timeout(15000)});
      if (r.status === 404) { falta = "La moneda todavía no está encendida en el servidor."; }
      else if (r.ok) { const d = await r.json(), s = sano(d); if (s) { falta = ""; const cambia = JSON.stringify(s) !== JSON.stringify(E); E = s; keep("dota-escudo", d); if (cambia && data) { drawList(); sig = ""; drawHero(); } } }
    } catch (e) { /* Se queda con lo último guardado. */ }
    pinta();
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
  async function manda(arma) {
    const S = await libreria(), yoW = new S.PublicKey(W), tx = new S.Transaction().add(...arma(S, yoW));
    tx.feePayer = yoW; tx.recentBlockhash = (await con.getLatestBlockhash()).blockhash;
    const f = await phantom().signTransaction(tx);
    return confirma(await con.sendRawTransaction(f.serialize()));
  }
  const memo = (S, t) => new S.TransactionInstruction({programId: new S.PublicKey(MEM), keys: [], data: new TextEncoder().encode(t)});
  const dice = t => { if ($("pfmsg")) $("pfmsg").textContent = t; };
  async function haz(f, espera) {
    if (ocupa) return;
    ocupa = true; dice(espera); pinta();
    try { dice(await f() || ""); }
    catch (e) { dice(e?.code === 4001 || /reject|rechaz/i.test(e?.message) ? "Cancelaste en Phantom. No se gastó nada." : /insufficient|0x1\b|debit an account/i.test(e?.message) ? "No te alcanza. Revisa tus monedas y tu SOL de prueba." : "No se pudo. " + String(e?.message || e).slice(0, 140)); }
    finally { ocupa = false; pinta(); mira().catch(() => {}); }
  }
  const conecta = () => haz(async () => { W = (await phantom().connect()).publicKey.toString(); await mira(); }, "Abre Phantom y acepta la conexión…");
  const pideSol = () => haz(async () => {
    const S = await libreria();
    try { await confirma(await con.requestAirdrop(new S.PublicKey(W), 1e8)); return "Llegó tu SOL de prueba."; }
    catch (e) { return "La red de pruebas no dio SOL ahora. Copia tu dirección de abajo y pídelo gratis en faucet.solana.com, eligiendo devnet."; }
  }, "Pidiendo SOL de prueba…");
  const alta = () => haz(async () => {
    await manda((S, w) => [S.SystemProgram.transfer({fromPubkey: w, toPubkey: new S.PublicKey(E.mint), lamports: 0}), memo(S, "escuadra:alta:" + yo.id)]);
    keep("dota-alta", {id: yo.id, w: W}); return "Pedido enviado. Ahora pon el código en tu perfil de Steam.";
  }, "Confirma en Phantom. No cuesta monedas…");
  const compra = (k, a, op) => haz(async () => {
    const n = k === "aegis" ? E.aegis : TD[k][1];
    const bien = await manda((S, w) => {
      const d = new Uint8Array(10); d[0] = 15; new DataView(d.buffer).setBigUint64(1, BigInt(n), true);
      return [new S.TransactionInstruction({programId: new S.PublicKey(P22), data: d, keys: [{pubkey: cuenta(S, W), isSigner: false, isWritable: true}, {pubkey: new S.PublicKey(E.mint), isSigner: false, isWritable: true}, {pubkey: w, isSigner: true, isWritable: false}]}), memo(S, `escuadra:compra:${k}:${a}:${op}`)];
    });
    return bien ? `Compraste ${TD[k][0]}. Se ve en la página en unos 15 minutos.` : "La red está lenta. Mira tus monedas en un minuto antes de volver a comprar.";
  }, `Confirma en Phantom: ${TD[k][0]}…`);

  const envia = (a, n) => haz(async () => {
    const para = E.jug[a].w;
    const bien = await manda((S, w) => {
      const K = (k, s, e) => ({pubkey: new S.PublicKey(k), isSigner: s, isWritable: e}), d = new Uint8Array(10);
      d[0] = 12; new DataView(d.buffer).setBigUint64(1, BigInt(n), true);
      return [new S.TransactionInstruction({programId: new S.PublicKey(ATA), data: Uint8Array.of(1), keys: [K(W, true, true), K(cuenta(S, para), false, true), K(para, false, false), K(E.mint, false, false), K(S.SystemProgram.programId, false, false), K(P22, false, false)]}),
        new S.TransactionInstruction({programId: new S.PublicKey(P22), data: d, keys: [K(cuenta(S, W), false, true), K(E.mint, false, false), K(cuenta(S, para), false, true), K(W, true, false)]}), memo(S, "escuadra:envio")];
    });
    return bien ? `Enviaste ${n.toLocaleString("es")} ESCUDO a ${nom(a)}.` : "La red está lenta. Mira tus monedas en un minuto antes de volver a enviar.";
  }, `Confirma en Phantom: ${n.toLocaleString("es")} ESCUDO para ${nom(a)}…`);

  // ---------- pantallas ----------
  const caja = document.createElement("div");
  let pintado = "";
  const resta = s => { const h = Math.max(1, Math.round((s - ya()) / 3600)); return h < 48 ? `${h} h` : `${Math.round(h / 24)} días`; };
  const PRUEBA = '<p class="aviso">ESCUDO es una moneda de prueba. No vale dinero. Se gana jugando, se gasta aquí y se la puedes enviar a otros jugadores.</p>';
  const manos = () => {
    const l = Object.keys(E.jug).filter(id => +id !== yo.id);
    return l.length ? `<h2>Enviar monedas</h2><form id="mandar"><label>Para<select id="mdq">${l.map(id => `<option value="${id}">${esc(nom(id))}</option>`).join("")}</select></label><label>Cuántas<input id="mdn" required inputmode="numeric" maxlength="7" autocomplete="off"></label><div><button ${ocupa ? "disabled" : ""}>Enviar</button></div><p class="dim" style="margin:0">Un envío no se puede deshacer.</p></form>` : '<p class="dim">Cuando otro jugador tenga su wallet unida, aquí le podrás enviar monedas.</p>';
  };
  function pasos() {
    if (!E) return `<p>${falta || "Cargando la moneda…"}</p>`;
    const j = E.jug[yo.id], web = `https://phantom.app/ul/browse/${encodeURIComponent(location.origin + location.pathname)}?ref=${encodeURIComponent(location.origin)}`, movil = /Android|iPhone|iPad/i.test(navigator.userAgent);
    if (!W) return `${j ? `<p><span class="mon num">${j.saldo.toLocaleString("es")}</span> ESCUDO. Has ganado ${j.ganado.toLocaleString("es")} en total.</p>` : ""}<p>Tus monedas se guardan en Phantom, una wallet gratis. Antes de conectar, en Phantom abre Ajustes, Configuración de desarrollador y activa el modo Testnet con Solana Devnet.</p>${phantom() ? '<p><button data-econ="1">Conectar Phantom</button></p>' : movil ? `<p><a class="go2" href="${web}">Abrir La Escuadra en Phantom</a></p><p class="dim">Dentro de Phantom tendrás que entrar a tu perfil otra vez. Usa «Usar en otro dispositivo» para llevarlo.</p>` : '<p><a class="go2" href="https://phantom.com/download" target="_blank" rel="noopener">Instalar Phantom</a></p><p class="dim">Al terminar, recarga esta página.</p>'}`;
    const corta = `<span class="cod" style="font-size:14px;overflow-wrap:anywhere">${W}</span>`;
    if (j?.w === W) return `<p><span class="mon num">${(tengo ?? j.saldo).toLocaleString("es")}</span> ESCUDO. Has ganado ${j.ganado.toLocaleString("es")} en total.</p>${sol < .001 ? '<p>Te falta SOL de prueba para comprar. Es gratis. <button data-esol="1">Pedir SOL de prueba</button></p>' : ""}<p class="dim">Wallet: ${corta}</p>${manos()}`;
    const pedido = E.espera.some(e => +e.id === yo.id && e.w === W) || (x => x?.id === yo.id && x.w === W)(readJson("dota-alta", null));
    return `${j ? "<p>Tu perfil usa otra wallet. Si haces estos pasos, pasa a esta. Las monedas de la otra se quedan allá.</p>" : ""}<ol class="pasos">
<li><b class="${sol >= .001 ? "ya" : ""}">1. SOL de prueba${sol >= .001 ? ": listo" : ""}</b>${sol >= .001 ? "" : `<p>Paga las comisiones de la red. Es gratis y no vale dinero.</p><button data-esol="1">Pedir SOL de prueba</button><p style="margin-top:8px">${corta}</p>`}</li>
<li><b class="${pedido ? "ya" : ""}">2. Unir tu wallet a tu perfil${pedido ? ": listo" : ""}</b>${pedido ? "" : `<p>Phantom te pedirá confirmar. No cuesta monedas.</p><button data-ealta="1" ${sol >= .001 ? "" : "disabled"}>Unir mi wallet</button>`}</li>
<li><b>3. Demostrar que la cuenta es tuya</b><p>Copia este código y pégalo en tu perfil de Steam, en el resumen o al final de tu nombre:</p><p><span class="cod">ESC-${W.slice(0, 8)}</span></p><p>Tu perfil de Steam tiene que estar público. Cuando aquí salgan tus monedas, ya lo puedes borrar. Tarda unos 15 minutos.</p><p><a href="https://steamcommunity.com/my/edit/info" target="_blank" rel="noopener" style="color:var(--gold)">Editar mi perfil de Steam</a></p></li></ol>`;
  }
  function perfilHtml() {
    if (!window.perfil?.mio()) return `<h2>Mi perfil</h2><div class="pf" style="grid-template-columns:1fr"><form id="entrar"><p style="margin:0">Entra una vez con tu ID de Dota y la página te reconoce al volver en este navegador.</p><label>ID de Dota o enlace de tu perfil de Steam<input id="pfid" required autocomplete="off" inputmode="url"></label><label>Tu nombre en la página<input id="pfn" required maxlength="20" autocomplete="off"></label><div><button>Entrar</button></div></form><p class="dim">¿Ya entraste en otro teléfono o PC? Allí abre Mi perfil y pulsa «Usar en otro dispositivo».</p></div>`;
    const s = data ? rankAll() : [], p = s.find(x => x.id === yo.id), l = efs(yo.id);
    return `<h2>Mi perfil</h2><div class="pf"><ul class="deck">${p ? deckCard(p) : ""}</ul><div>
<div class="bar" style="margin-top:0"><button data-ren="1">Cambiar nombre</button><button data-otro="1">Usar en otro dispositivo</button><button data-suelta="1">Soltar mi perfil</button></div>
<label>Mi rol<select id="pfrol">${POS.map((t, i) => `<option value="${i}" ${i === roleOf(yo.id) ? "selected" : ""}>${t}</option>`).join("")}</select></label>
<h2>Mis monedas</h2>${PRUEBA}${pasos()}
<h2>Mis objetos activos</h2>${l.length ? `<ul>${l.map(e => `<li>${TD[e.item][0]}${+e.de !== yo.id ? `, de ${esc(nom(e.de))}` : ""}. Quedan ${resta(e.hasta)}.</li>`).join("")}</ul>` : "<p>No tienes ninguno. Míralos en la Tienda.</p>"}</div></div>`;
  }
  function tiendaHtml() {
    const j = window.perfil?.mio() && E?.jug[yo.id], puede = j && j.w === W && !ocupa, hay = tengo ?? j?.saldo ?? 0, rivales = all().filter(p => p[0] !== yo?.id);
    const por = !E ? falta || "Cargando…" : !window.perfil?.mio() ? "Para comprar, entra primero en Mi perfil." : !W || !j || j.w !== W ? "Para comprar, conecta tu wallet en Mi perfil." : `Tienes ${hay.toLocaleString("es")} ESCUDO.`;
    return `<h2>Tienda</h2>${PRUEBA}<p>${por}</p><ul class="tien">${Object.entries(TD).map(([k, [t, n, d, s, riv, ops]]) => {
      const pr = k === "aegis" ? E?.aegis || n : n, falt = puede && hay < pr;
      return `<li><h3>${dib(s)}${t}</h3><p>${d}</p>${riv ? `<select data-riv="${k}" aria-label="Rival para ${t}">${rivales.map(p => `<option value="${p[0]}">${esc(p[1])}</option>`).join("")}</select>` : ""}${ops ? `<select data-ops="${k}" aria-label="Texto para ${t}">${ops.map((x, i) => `<option value="${i}">${x}</option>`).join("")}</select>` : ""}<div class="pre"><b>${pr.toLocaleString("es")} ESCUDO</b><button data-ecom="${k}" ${puede && !falt ? "" : "disabled"}>${falt ? `Faltan ${(pr - hay).toLocaleString("es")}` : "Comprar"}</button></div></li>`;
    }).join("")}</ul>
<h2>Cuánto gana cada medalla</h2><p>Por cada victoria en ranked o normal, incluido Turbo, de más de 15 minutos. Hasta 10 victorias al día. Si pierdes, no pagas nada.</p><table>${PG.map(([m, n]) => `<tr><td>${m}</td><td>${n} ESCUDO</td></tr>`).join("")}</table>
<h2>Últimos movimientos</h2>${E?.hist.length ? E.hist.slice(0, 15).map(h => `<div class="n"><p>${h.item === "envio" ? `<b>${esc(nom(h.de))} le envió ${+h.n || 0} ESCUDO a ${esc(nom(h.a))}</b>` : h.item === "gana" ? `<b>${esc(nom(h.a))} ganó ${+h.n || 0} ESCUDO</b> por ${h.v > 1 ? `${+h.v} victorias` : "una victoria"}.` : `<b>${esc(nom(h.de))}: ${TD[h.item][0]}${h.a !== h.de ? ` a ${esc(nom(h.a))}` : ""}</b>${h.r === "bloqueado" ? "Lo bloqueó su Linken." : h.r === "devuelto" ? `Se le devolvieron las monedas. ${esc(h.por || "")}` : "Activado."}`}</p><span class="dim">${ago(h.t)}. <a class="dim" href="https://explorer.solana.com/tx/${h.sig}?cluster=devnet" target="_blank" rel="noopener">Ver en Solana</a></span></div>`).join("") : "<p>Todavía no hay movimientos.</p>"}`;
  }
  function pinta() {
    if (view !== "perfil" && view !== "tienda") return;
    if (caja.parentNode !== $("view")) $("view").replaceChildren(caja);
    const h = view === "perfil" ? perfilHtml() : tiendaHtml(), k = view + h;
    if (k === pintado) return;
    const foco = caja.contains(document.activeElement) && document.activeElement.matches("input,select");
    if (foco && pintado.startsWith(view)) return;   // no se borra lo que estás escribiendo
    const m = $("pfmsg")?.textContent || "", v = {};
    caja.querySelectorAll("select[data-riv],select[data-ops]").forEach(s => { v[(s.dataset.riv ? "riv" : "ops") + (s.dataset.riv || s.dataset.ops)] = s.value; });
    caja.innerHTML = '<p id="pfmsg" role="status"></p>' + h; pintado = k;
    $("pfmsg").textContent = pintado.startsWith(view) ? m : "";
    caja.querySelectorAll("select[data-riv],select[data-ops]").forEach(s => { const x = v[(s.dataset.riv ? "riv" : "ops") + (s.dataset.riv || s.dataset.ops)]; if (x && [...s.options].some(o => o.value === x)) s.value = x; });
    decora(caja);
  }
  const dibuja0 = draw;
  draw = function () { dibuja0(); if (view === "perfil" || view === "tienda") $("range").hidden = true; pinta(); };
  document.addEventListener("focusout", () => setTimeout(pinta, 300));
  document.addEventListener("change", e => { if (e.target.id === "pfrol") { edit("r:" + yo.id, +e.target.value); } });
  document.addEventListener("submit", async e => {
    if (e.target.id === "mandar") {
      e.preventDefault();
      const n = Number($("mdn").value.replace(/[.,\s]/g, "")), a = $("mdq").value;
      if (!Number.isInteger(n) || n < 1) return dice("Escribe cuántas monedas quieres enviar.");
      if (tengo !== null && n > tengo) return dice(`Solo tienes ${tengo.toLocaleString("es")} ESCUDO.`);
      document.activeElement?.blur();
      return envia(a, n);
    }
    if (e.target.id !== "entrar") return;
    e.preventDefault();
    const id = parseId($("pfid").value), n = $("pfn").value.trim(), b = e.target.querySelector("button");
    if (!idOk(id)) return dice("Ese ID no es válido. Copia el número de tu perfil de Dota o tu enlace de Steam que termina en números.");
    b.disabled = true; dice("Buscando tu cuenta…");
    try {
      if (all().some(p => p[0] === id)) { await window.perfil.reclama(id, n); }
      else {
        $("fid").value = id; $("fname").value = n; $("esmio").checked = true; $("msg").textContent = "";
        $("add").requestSubmit();
        for (let i = 0; i < 120 && !window.perfil.mio(); i++) { await new Promise(r => setTimeout(r, 250)); const t = $("msg").textContent; if (t && !/Buscando|ya tiene su carta/.test(t)) return dice(t); }
      }
      if (document.activeElement?.matches("#pfid,#pfn")) document.activeElement.blur();
      if (window.perfil.mio()) { draw(); dice("Listo. Esta página ya te reconoce."); } else dice($("smsg")?.textContent || "No se pudo. Inténtalo otra vez.");
    } finally { b.disabled = false; }
  });
  document.addEventListener("click", e => {
    const d = e.target.closest("button")?.dataset;
    if (!d) return;
    if (d.econ) conecta();
    if (d.esol) pideSol();
    if (d.ealta) alta();
    if (d.ecom && E) {
      const k = d.ecom, a = TD[k][4] ? caja.querySelector(`[data-riv="${k}"]`)?.value : yo.id, op = caja.querySelector(`[data-ops="${k}"]`)?.value || 0;
      if (a) compra(k, a, op);
    }
  });
  // Si ya diste permiso antes, Phantom conecta solo.
  setTimeout(() => { const p = phantom(); p?.connect({onlyIfTrusted: true}).then(r => { W = r.publicKey.toString(); return mira(); }).catch(() => {}); p?.on?.("accountChanged", k => { W = k ? k.toString() : ""; tengo = null; pinta(); mira().catch(() => {}); }); }, 800);
  trae(); setInterval(() => { if (!document.hidden) trae(); }, 120e3);
}
if (data) draw();
