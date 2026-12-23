// Transmitir la partida: de navegador a navegador para pocos, o con tus canales (Twitch, YouTube, Kick…) para muchos.
document.head.insertAdjacentHTML("beforeend", `<style>
#envivo{margin:0 0 12px}
#envivo:empty{display:none}
#envivo .fila{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;padding:8px 12px;border:1px solid var(--gold);border-radius:12px;margin-bottom:8px}
#envivo .fila p{margin:0;flex:1 1 180px}
#envivo .luz{width:11px;height:11px;border-radius:50%;background:#ff4d5e;flex:none}
#envivo .cine{position:relative;background:#000;border-radius:12px;overflow:hidden;margin-bottom:8px;aspect-ratio:16/9;max-height:74vh;width:100%}
#envivo .cine video,#envivo .cine iframe{display:block;width:100%;height:100%;border:0;object-fit:contain}
#envivo .cine p{position:absolute;inset:0;margin:0;display:grid;place-items:center;text-align:center;padding:16px;color:#fff}
#envivo .cine p:empty{display:none}
#envivo .panel{border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:8px}
#envivo .panel h2{margin:0 0 8px}
#envivo .panel p{margin:0 0 10px;max-width:70ch}
#envivo .panel form{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px}
#envivo .panel input{margin:0;flex:1 1 180px;min-width:0}
#tvtw .can{flex:1 1 100%;display:grid;grid-template-columns:92px minmax(0,1fr) auto;gap:8px;align-items:center;margin:0}
#tvtw .can a{white-space:nowrap}
#envivo .panel h3{font:700 22px/1.2 Grenze,serif;margin:18px 0 8px}
#envivo a.ir{display:inline-flex;align-items:center;min-height:44px;padding:8px 14px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--text);font-weight:700;text-decoration:none}
@media(max-width:480px){#tvtw .can{grid-template-columns:minmax(0,1fr) auto}#tvtw .can label{grid-column:1/-1;margin:0}}
#tabs #ttr{border:1px solid #ff7a86;color:#ffb3ba}
</style>`);
const MAX_VER = 5;
{
  // Va justo encima de la noticia: es lo primero que se ve cuando alguien transmite.
  document.querySelector("main").insertAdjacentHTML("afterbegin", '<section id="envivo" aria-label="Transmisiones en vivo"><div id="tvmia"></div><div id="tvpan"></div><div id="tvlis"></div><div id="tvcin"></div><p id="tvmsg" role="status" style="margin:0"></p></section>');
  const puedo = !!navigator.mediaDevices?.getDisplayMedia && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  // Cada plataforma: nombre, qué se acepta, dónde se ve, dónde se transmite y, si deja, cómo se ve dentro de la página.
  const PLAT = {
    tw: ["Twitch", /^[a-z0-9_]{3,25}$/i, c => "https://www.twitch.tv/" + c, "https://dashboard.twitch.tv/stream-manager", c => `https://player.twitch.tv/?channel=${c}&parent=${encodeURIComponent(location.hostname)}&autoplay=true`],
    yt: ["YouTube", /^(v=[\w-]{11}|[\w.-]{3,30})$/, c => c.startsWith("v=") ? "https://www.youtube.com/watch?" + c : `https://www.youtube.com/@${c}/live`, "https://www.youtube.com/livestreaming", c => c.startsWith("v=") ? `https://www.youtube-nocookie.com/embed/${c.slice(2)}?autoplay=1&playsinline=1` : ""],
    ki: ["Kick", /^[a-z0-9_-]{3,30}$/i, c => "https://kick.com/" + c, "https://dashboard.kick.com/stream", c => `https://player.kick.com/${c}?autoplay=true`],
    fb: ["Facebook", /^[a-z0-9.]{3,60}$/i, c => `https://www.facebook.com/${c}/live`, "https://www.facebook.com/live/producer"],
    tt: ["TikTok", /^[\w.]{2,24}$/, c => `https://www.tiktok.com/@${c}/live`, "https://www.tiktok.com/studio/download"],
    ig: ["Instagram", /^[\w.]{1,30}$/, c => `https://www.instagram.com/${c}/live/`, "https://www.instagram.com/"],
    x: ["X", /^\w{1,15}$/, c => "https://x.com/" + c, "https://studio.x.com/"],
    tr: ["Trovo", /^\w{3,30}$/, c => "https://trovo.live/s/" + c, "https://studio.trovo.live/"],
    ru: ["Rumble", /^[\w-]{3,40}$/, c => "https://rumble.com/c/" + c, "https://studio.rumble.com/"]
  };
  // Vale el nombre, @nombre o el enlace del canal copiado del navegador.
  const canalDe = (k, t) => {
    t = t.trim(); if (!t) return "";
    const v = k === "yt" && /(?:[?&]v=|youtu\.be\/|\/live\/)([\w-]{11})(?![\w-])/.exec(t);
    let c = v ? "v=" + v[1] : t.replace(/^(https?:\/\/)?([\w-]+\.)*(twitch|youtube|kick|facebook|tiktok|instagram|x|twitter|trovo|rumble)\.(tv|com|live)\//i, "").replace(/^(c|s|user)\//, "").replace(/^@/, "").split(/[/?#]/)[0];
    if (k === "tw" || k === "ki") c = c.toLowerCase();
    return PLAT[k][1].test(c) ? c : null;
  };
  // Lo que anuncian los demás llega de otros navegadores: solo se acepta con esta forma exacta.
  const limpia = v => {
    if (v?.k === "p") return /^[0-9a-f-]{36}$/.test(v.r) ? {k: "p", r: v.r} : null;
    const l = v?.k === "t" ? [["tw", v.c]] : v?.k === "c" && Array.isArray(v.l) ? v.l : [], ok = [], ya = new Set();
    for (const x of l.slice(0, 9)) if (Array.isArray(x) && Object.hasOwn(PLAT, x[0]) && !ya.has(x[0]) && typeof x[1] === "string" && PLAT[x[0]][1].test(x[1])) { ya.add(x[0]); ok.push([x[0], x[1]]); }
    return ok.length ? {k: "c", l: ok} : null;
  };
  const guardados = () => { const o = readJson("dota-canales", {}); return Object.fromEntries(Object.keys(PLAT).filter(k => typeof o?.[k] === "string" && PLAT[k][1].test(o[k])).map(k => [k, o[k]])); };
  const juntos = l => { const n = l.map(x => PLAT[x[0]][0]); return n.length < 2 ? n[0] : n.slice(0, -1).join(", ") + " y " + n.at(-1); };
  let mia = null, viendo = null, abierto = false, entrando = false;
  const aviso = t => { $("tvmsg").textContent = t; };

  const presencia0 = presence;
  presence = () => ({...presencia0(), tv: mia ? mia.tv : null});
  const anuncia = async () => { if (sala) await mine.set(presence()); };
  const lista = () => {
    if (!sala) return [];
    return Object.entries(mine.getAll()).filter(([id, p]) => id !== salaUser && people[id] && limpia(p?.tv)).map(([id, p]) => ({id, n: people[id].name, tv: limpia(p.tv)}));
  };
  const misma = (a, b) => a.id === b.id && JSON.stringify(a.tv) === JSON.stringify(b.tv);

  const pintaMia = () => {
    $("tvmia").innerHTML = !mia ? "" : `<div class="fila"><span class="luz"></span><p><b>${mia.tv.k === "c" ? "Sales en vivo en la página." : "Estás transmitiendo."}</b> ${mia.tv.k === "c" ? `Tus amigos ven aquí tus canales: ${juntos(mia.tv.l)}.` : mia.ven.size ? `Te ${mia.ven.size === 1 ? "ve 1 persona" : `ven ${mia.ven.size} personas`} de ${MAX_VER} posibles.` : "Todavía no te ve nadie."}</p><button data-tvfin="1">${mia.tv.k === "c" ? "Quitar el aviso" : "Dejar de transmitir"}</button></div>`;
  };
  const pintaPanel = () => {
    const g = guardados();
    $("ttr")?.setAttribute("aria-expanded", abierto);
    $("tvpan").innerHTML = !abierto || mia ? "" : `<div class="panel"><h2>Transmitir mi partida</h2>
<h3>Solo para tus amigos, aquí mismo</h3>
${puedo ? `<p>Pon Dota 2 en «Ventana sin bordes» y elige solo la ventana de Dota 2. Si eliges toda la pantalla, verán también tus mensajes y lo que abras. Pueden verte hasta ${MAX_VER} personas a la vez.</p><button data-tvpc="1">Compartir la ventana de Dota 2</button>` : "<p>Desde el teléfono no se puede compartir la pantalla. Hazlo desde la PC, o pon tus canales abajo.</p>"}
<h3>En tus canales, para todo el mundo</h3>
<p>Escribe tu nombre en las plataformas que uses. «Transmitir» abre la página de esa plataforma para empezar. Cuando estés en vivo, muéstralo aquí.</p>
<form id="tvtw">${Object.entries(PLAT).map(([k, p]) => `<div class="can"><label for="can-${k}">${p[0]}</label><input id="can-${k}" name="${k}" maxlength="200" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${k === "yt" ? "Canal o enlace del directo" : "Tu nombre o enlace"}" value="${esc(g[k]?.replace(/^v=.*/, "") || "")}"><a class="ir" href="${p[3]}" target="_blank" rel="noopener">Transmitir</a></div>`).join("")}<button>Ya estoy en vivo, mostrar mis canales</button></form>
<h3>En varias a la vez</h3>
<p>La página no puede enviar tu video a esas plataformas; eso lo hace un programa en tu PC. Con uno de estos transmites una vez y sales en todas:</p>
<p><a class="ir" href="https://obsproject.com/download" target="_blank" rel="noopener">OBS Studio</a> <a class="ir" href="https://obsproject.com/forum/resources/aitum-multistream.1991/" target="_blank" rel="noopener">Aitum Multistream</a> <a class="ir" href="https://restream.io/" target="_blank" rel="noopener">Restream</a></p>
<p class="dim">OBS con Aitum es gratis y sin límite de canales, pero tu internet sube un video por cada plataforma. Restream sube uno solo; gratis llega a 2 canales. La clave de transmisión va solo en esos programas: nunca la pongas aquí ni se la des a nadie.</p>
<p class="dim" style="margin:8px 0 0">Tus rivales también pueden mirar y ver dónde estás. Pon retraso en OBS si juegas en serio.</p></div>`;
  };
  let listaAntes = "";
  const pintaLista = () => {
    const l = lista();
    if (viendo && !l.some(x => misma(x, viendo))) { const n = viendo.n; cierra(); aviso(`${n} dejó de transmitir.`); }
    const h = l.map(x => `<div class="fila"><span class="luz"></span><p><b>${esc(x.n)}</b> está transmitiendo${x.tv.k === "c" ? " en " + juntos(x.tv.l) : ""}.</p>${viendo && misma(x, viendo) ? '<button data-tvgrande="1">Pantalla completa</button><button data-tvcierra="1">Cerrar</button>' : x.tv.k === "p" ? `<button data-tvver="${esc(x.id)}">Ver partida</button>` : ""}${x.tv.k !== "c" ? "" : x.tv.l.map(([k, c]) => PLAT[k][4]?.(c) ? viendo && misma(x, viendo) && viendo.p === k ? "" : `<button data-tvver="${esc(x.id)}" data-tvp="${k}">Ver en ${PLAT[k][0]}</button>` : `<a class="ir" href="${esc(PLAT[k][2](c))}" target="_blank" rel="noopener">Abrir ${PLAT[k][0]}</a>`).join("")}</div>`).join("");
    if (h !== listaAntes) $("tvlis").innerHTML = listaAntes = h;
  };
  const gente0 = drawPeople;
  drawPeople = function () { gente0(); pintaLista(); };

  // Cada transmisión tiene su propia sala: solo recibe el video quien toca «Ver partida».
  const salaDe = async r => { const lib = await import(LIB); return lib.joinRoom({appId: "killer1tato91-dota-ranking", password: cfg.key || OPEN}, "tv-" + r); };
  const listo = () => {
    if (!sala) return aviso(cfg.name ? "Todavía se está conectando. Prueba en unos segundos." : "Primero entra con Steam."), false;
    if (!presence().name) return aviso("Primero entra con Steam."), false;
    return true;
  };
  async function comparte() {
    if (mia || entrando || !listo()) return;
    entrando = true; aviso("Elige la ventana de Dota 2…");
    let s, r;
    try { s = await navigator.mediaDevices.getDisplayMedia({video: {width: {max: 1280}, height: {max: 720}, frameRate: {ideal: 30, max: 30}}, audio: true, selfBrowserSurface: "exclude"}); }
    catch (e) { entrando = false; return aviso("No se compartió nada. Vuelve a intentarlo y elige la ventana de Dota 2."); }
    try {
      s.getVideoTracks()[0].contentHint = "motion";
      const id = crypto.randomUUID();
      r = await salaDe(id);
      const m = mia = {tv: {k: "p", r: id}, s, r, ven: new Set()}, dice = r.makeAction("tv");
      r.onUserJoin(({userId}) => {
        if (mia !== m) return;
        if (m.ven.size >= MAX_VER) return dice.send({llena: true}, {target: userId}).catch(() => {});
        m.ven.add(userId); pintaMia();
        r.addStream(s, {target: userId}).catch(() => { m.ven.delete(userId); pintaMia(); });
      });
      r.onUserLeave(({userId}) => { m.ven.delete(userId); if (mia === m) pintaMia(); });
      s.getVideoTracks()[0].addEventListener("ended", termina);
      abierto = false; aviso(s.getAudioTracks().length ? "" : "Transmites sin sonido. Al elegir la ventana, activa el audio si el navegador te lo ofrece.");
      pintaPanel(); pintaMia(); await anuncia();
    } catch (e) { s.getTracks().forEach(t => t.stop()); r?.leave(); mia = null; pintaMia(); aviso("No se pudo empezar. Prueba otra vez en unos segundos."); }
    finally { entrando = false; }
  }
  async function termina() {
    const m = mia;
    if (!m) return;
    mia = null; pintaMia(); aviso("Terminó tu transmisión.");
    m.s?.getTracks().forEach(t => t.stop());
    await anuncia().catch(() => {});
    m.r?.leave();
  }
  function cierra() {
    const v = viendo;
    if (!v) return;
    viendo = null; clearTimeout(v.t); $("tvcin").innerHTML = "";
    v.r?.leave();
  }
  async function mira(id, plat) {
    const x = lista().find(y => y.id === id);
    if (!x) return;
    cierra(); aviso("");
    const v = viendo = x;
    if (x.tv.k === "c") {
      const y = x.tv.l.find(z => z[0] === plat), u = y && PLAT[y[0]][4]?.(y[1]);
      if (!u) { viendo = null; return pintaLista(); }
      v.p = plat;
      $("tvcin").innerHTML = `<div class="cine"><iframe title="Canal de ${esc(x.n)} en ${PLAT[plat][0]}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="${esc(u)}"></iframe></div>`;
      return pintaLista();
    }
    $("tvcin").innerHTML = '<div class="cine"><video playsinline autoplay controls></video><p>Conectando…</p></div>';
    pintaLista();
    const dice = t => { if (viendo === v) $("tvcin").querySelector("p").textContent = t; };
    v.t = setTimeout(() => dice("No se pudo conectar. Puede que el internet de uno de los dos bloquee la conexión directa. Con un canal de Twitch o Kick sí funcionaría."), 30000);
    try {
      const r = await salaDe(x.tv.r);
      if (viendo !== v) return r.leave();
      v.r = r;
      r.makeAction("tv").onMessage((m, c) => { if (c?.userId === x.id && m?.llena) { clearTimeout(v.t); dice(`Ya hay ${MAX_VER} personas viendo. Prueba en un rato.`); } });
      r.onPeerStream((s, {userId}) => {
        if (userId !== x.id || viendo !== v) return;   // solo vale el video de quien la anunció
        clearTimeout(v.t); dice("");
        const e = $("tvcin").querySelector("video");
        e.srcObject = s; e.play().catch(() => { e.muted = true; e.play().catch(() => {}); });
      });
    } catch (e) { clearTimeout(v.t); dice("No se pudo conectar. Ciérrala y prueba otra vez."); }
  }

  const boton = () => {
    if ($("ttr")) return;
    $("tabs").insertAdjacentHTML("beforeend", '<button id="ttr" data-tvabre="1" aria-controls="tvpan">Transmitir</button>');
    $("ttr").setAttribute("aria-expanded", abierto);
  };
  const dibuja0 = draw;
  draw = function () { dibuja0(); boton(); };
  document.addEventListener("click", e => {
    const d = e.target.closest("button")?.dataset;
    if (!d) return;
    if (d.tvabre) { if (mia) return $("tvmia").scrollIntoView({block: "center"}); abierto = !abierto; aviso(""); pintaPanel(); if (abierto) $("tvpan").scrollIntoView({block: "center"}); }
    if (d.tvpc) comparte();
    if (d.tvfin) termina();
    if (d.tvver) mira(d.tvver, d.tvp);
    if (d.tvcierra) { cierra(); pintaLista(); }
    if (d.tvgrande) { const v = $("tvcin").querySelector("video"), c = $("tvcin").firstElementChild; if (c?.requestFullscreen) c.requestFullscreen().catch(() => {}); else v?.webkitEnterFullscreen?.(); }
    if (d.name) { termina(); cierra(); }
  }, true);
  document.addEventListener("submit", async e => {
    if (e.target.id !== "tvtw") return;
    e.preventDefault();
    const l = [], o = {};
    for (const k of Object.keys(PLAT)) {
      const c = canalDe(k, e.target.elements[k].value);
      if (c === null) { aviso(`Revisa ${PLAT[k][0]}: pon solo tu nombre de usuario o el enlace de tu canal.`); return e.target.elements[k].focus(); }
      if (c) { l.push([k, c]); o[k] = c; }
    }
    if (!l.length) return aviso("Escribe al menos un canal.");
    keep("dota-canales", o);
    if (mia || !listo()) return;
    mia = {tv: {k: "c", l}, ven: new Set()}; abierto = false; aviso(""); pintaPanel(); pintaMia(); await anuncia();
  });
  addEventListener("pagehide", () => { mia?.s?.getTracks().forEach(t => t.stop()); });
  boton();
}
if (data) draw();
