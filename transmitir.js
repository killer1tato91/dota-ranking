// Transmitir la partida: de navegador a navegador para pocos, o con un canal de Twitch para muchos.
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
#tabs #ttr{border:1px solid #ff7a86;color:#ffb3ba}
</style>`);
const MAX_VER = 5;
{
  // Va justo encima de la noticia: es lo primero que se ve cuando alguien transmite.
  document.querySelector("main").insertAdjacentHTML("afterbegin", '<section id="envivo" aria-label="Transmisiones en vivo"><div id="tvmia"></div><div id="tvpan"></div><div id="tvlis"></div><div id="tvcin"></div><p id="tvmsg" role="status" style="margin:0"></p></section>');
  const puedo = !!navigator.mediaDevices?.getDisplayMedia && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  const canalDe = t => { const m = /^(?:https?:\/\/)?(?:www\.|m\.)?(?:twitch\.tv\/)?@?([a-z0-9_]{3,25})\/?(?:\?.*)?$/i.exec(t.trim()); return m ? m[1].toLowerCase() : ""; };
  // Lo que anuncian los demás llega de otros navegadores: solo se acepta con esta forma exacta.
  const limpia = v => v && v.k === "p" && /^[0-9a-f-]{36}$/.test(v.r) ? {k: "p", r: v.r} : v && v.k === "t" && /^[a-z0-9_]{3,25}$/.test(v.c) ? {k: "t", c: v.c} : null;
  let mia = null, viendo = null, abierto = false, entrando = false;
  const aviso = t => { $("tvmsg").textContent = t; };

  const presencia0 = presence;
  presence = () => ({...presencia0(), tv: mia ? mia.tv : null});
  const anuncia = async () => { if (sala) await mine.set(presence()); };
  const lista = () => {
    if (!sala) return [];
    return Object.entries(mine.getAll()).filter(([id, p]) => id !== salaUser && people[id] && limpia(p?.tv)).map(([id, p]) => ({id, n: people[id].name, tv: limpia(p.tv)}));
  };
  const misma = (a, b) => a.id === b.id && (a.tv.r || a.tv.c) === (b.tv.r || b.tv.c);

  const pintaMia = () => {
    $("tvmia").innerHTML = !mia ? "" : `<div class="fila"><span class="luz"></span><p><b>Estás transmitiendo.</b> ${mia.tv.k === "t" ? "Se ve tu canal de Twitch." : mia.ven.size ? `Te ${mia.ven.size === 1 ? "ve 1 persona" : `ven ${mia.ven.size} personas`} de ${MAX_VER} posibles.` : "Todavía no te ve nadie."}</p><button data-tvfin="1">Dejar de transmitir</button></div>`;
  };
  const pintaPanel = () => {
    $("ttr")?.setAttribute("aria-expanded", abierto);
    $("tvpan").innerHTML = !abierto || mia ? "" : `<div class="panel"><h2>Transmitir mi partida</h2>
${puedo ? `<p>Pon Dota 2 en «Ventana sin bordes» y elige solo la ventana de Dota 2. Si eliges toda la pantalla, verán también tus mensajes y lo que abras. Pueden verte hasta ${MAX_VER} personas a la vez.</p><button data-tvpc="1">Compartir la ventana de Dota 2</button>` : "<p>Desde el teléfono no se puede compartir la pantalla. Hazlo desde la PC, o pon tu canal de Twitch.</p>"}
<form id="tvtw"><input id="tvcan" maxlength="80" autocomplete="off" autocapitalize="off" aria-label="Canal de Twitch" placeholder="Tu canal de Twitch"><button>Mostrar mi canal</button></form>
<p class="dim" style="margin:8px 0 0">Con Twitch pueden verte todos los que quieran. Transmites con OBS o Steam, como siempre, y aquí sale el canal.</p>
<p class="dim" style="margin:8px 0 0">Tus rivales también pueden mirar esta página y ver dónde estás.</p></div>`;
  };
  let listaAntes = "";
  const pintaLista = () => {
    const l = lista();
    if (viendo && !l.some(x => misma(x, viendo))) { const n = viendo.n; cierra(); aviso(`${n} dejó de transmitir.`); }
    const h = l.map(x => `<div class="fila"><span class="luz"></span><p><b>${esc(x.n)}</b> está transmitiendo${x.tv.k === "t" ? " en Twitch" : ""}.</p>${viendo && misma(x, viendo) ? '<button data-tvgrande="1">Pantalla completa</button><button data-tvcierra="1">Cerrar</button>' : `<button data-tvver="${esc(x.id)}">Ver partida</button>`}</div>`).join("");
    if (h !== listaAntes) $("tvlis").innerHTML = listaAntes = h;
  };
  const gente0 = drawPeople;
  drawPeople = function () { gente0(); pintaLista(); };

  // Cada transmisión tiene su propia sala: solo recibe el video quien toca «Ver partida».
  const salaDe = async r => { const lib = await import(LIB); return lib.joinRoom({appId: "killer1tato91-dota-ranking", password: cfg.key || OPEN}, "tv-" + r); };
  const listo = () => {
    if (!sala) return aviso(cfg.name ? "Todavía se está conectando. Prueba en unos segundos." : "Primero elige tu nombre en el chat."), false;
    if (!presence().name) return aviso("Primero elige tu nombre en el chat."), false;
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
  async function mira(id) {
    const x = lista().find(y => y.id === id);
    if (!x) return;
    cierra(); aviso("");
    const v = viendo = x;
    if (x.tv.k === "t") {
      $("tvcin").innerHTML = `<div class="cine"><iframe title="Canal de ${esc(x.n)}" allow="autoplay; fullscreen" allowfullscreen src="https://player.twitch.tv/?channel=${x.tv.c}&parent=${encodeURIComponent(location.hostname)}&autoplay=true"></iframe></div>`;
      return pintaLista();
    }
    $("tvcin").innerHTML = '<div class="cine"><video playsinline autoplay controls></video><p>Conectando…</p></div>';
    pintaLista();
    const dice = t => { if (viendo === v) $("tvcin").querySelector("p").textContent = t; };
    v.t = setTimeout(() => dice("No se pudo conectar. Puede que el internet de uno de los dos bloquee la conexión directa. Con un canal de Twitch sí funcionaría."), 30000);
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
    if (d.tvver) mira(d.tvver);
    if (d.tvcierra) { cierra(); pintaLista(); }
    if (d.tvgrande) { const v = $("tvcin").querySelector("video"), c = $("tvcin").firstElementChild; if (c?.requestFullscreen) c.requestFullscreen().catch(() => {}); else v?.webkitEnterFullscreen?.(); }
    if (d.name) { termina(); cierra(); }
  }, true);
  document.addEventListener("submit", async e => {
    if (e.target.id !== "tvtw") return;
    e.preventDefault();
    const c = canalDe($("tvcan").value);
    if (!c) return aviso("Escribe el nombre de tu canal, por ejemplo «kendry» o twitch.tv/kendry.");
    if (mia || !listo()) return;
    mia = {tv: {k: "t", c}, ven: new Set()}; abierto = false; aviso(""); pintaPanel(); pintaMia(); await anuncia();
  });
  addEventListener("pagehide", () => { mia?.s?.getTracks().forEach(t => t.stop()); });
  boton();
}
if (data) draw();
