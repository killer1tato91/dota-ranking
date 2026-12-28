// Se entra con Steam: el servidor (servidor/personas.js) sabe qué ID de Dota eres y guarda tu nombre, que no cambia.
// Los mensajes van firmados con la llave que da el servidor. Lo que llega sin firma válida no se muestra.
document.head.insertAdjacentHTML("beforeend", `<style>
#enter .bar{margin:0 0 8px}#enter p{margin:0 0 8px}
#enter button:disabled{opacity:.55}
#yo{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 12px 10px}#yo p{margin:0;flex-basis:100%;font-size:14px}
#yo button{min-height:32px;padding:4px 10px;font-size:14px}#sala.min #yo{display:none}
</style>`);
const DKEY = "dota-dueno", CKEY = "dota-nombres-2";
let yo = readJson(DKEY, null);
{
  const ALG = {name: "ECDSA", namedCurve: "P-256"}, FIR = {name: "ECDSA", hash: "SHA-256"};
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const des = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  const bytes = a => new TextEncoder().encode(JSON.stringify(a));
  const firma = async a => b64(await crypto.subtle.sign(FIR, await crypto.subtle.importKey("jwk", {kty: "EC", crv: "P-256", x: yo.x, y: yo.y, d: yo.d}, ALG, false, ["sign"]), bytes(a)));
  async function vale(k, s, a) {
    try {
      const [x, y] = k.split(".");
      return await crypto.subtle.verify(FIR, await crypto.subtle.importKey("jwk", {kty: "EC", crv: "P-256", x, y}, ALG, false, ["verify"]), des(s), bytes(a));
    } catch (e) { return false; }
  }
  const pub = () => yo.x + "." + yo.y;
  const norm = s => s.normalize("NFKD").replace(/[\u0300-\u036f\u200b-\u200f\u2060\ufeff\s]/g, "").toLowerCase();
  const dueno = id => { const c = shared["k:" + id]?.v; return c && !c.l ? c : null; };
  const mio = () => !!(yo?.id && dueno(yo.id)?.k === pub());
  const otroConNombre = (id, n) => all().some(p => p[0] !== id && norm(p[1]) === norm(n));

  // Los nombres reservados mandan sobre los que puso quien agregó la carta.
  function nombres() {
    [...PLAYERS, ...added].forEach(p => { const c = dueno(p[0]); if (c) p[1] = c.n; });
    chat.forEach(m => { const c = m.p && dueno(m.p); if (c) m.n = c.n; });
  }
  const guarda0 = save;
  save = function () { guarda0(); nombres(); keep(CKEY, Object.fromEntries(Object.entries(shared).filter(([k]) => k[0] === "k"))); };

  // Todo lo que hay que comprobar pasa por una sola fila, en orden.
  let cola = Promise.resolve();
  const CASA = "https://miescuadra.com", AQUI = location.origin === CASA || /^(localhost|127\.)/.test(location.hostname);
  const enFila = f => cola = cola.then(f).catch(e => console.warn(e));
  const forma = (k, e) => /^k:\d{1,10}$/.test(k) && idOk(+k.slice(2)) && e && Number.isFinite(e.at) && e.at < Date.now() + 3e5 && e.v && /^[\w-]{43}\.[\w-]{43}$/.test(e.v.k) &&
    typeof e.v.n === "string" && e.v.n.trim() === e.v.n && e.v.n && e.v.n.length <= 20 && censor(e.v.n) === e.v.n && Number.isFinite(e.v.c) && e.v.c <= e.at && typeof e.v.s === "string";
  // Los nombres vienen solo del servidor. Lo que diga otro navegador sobre quién es quién no cuenta.
  function pon(l) {
    if (!Array.isArray(l)) return;
    const antes = JSON.stringify(Object.entries(shared).filter(([k]) => k[0] === "k"));
    l.forEach(x => { if (Array.isArray(x) && forma("k:" + x[0], x[1])) shared["k:" + x[0]] = x[1]; });
    if (!AQUI && yo && !mio()) fuera("");
    if (JSON.stringify(Object.entries(shared).filter(([k]) => k[0] === "k")) === antes) return;
    save(); keep(HKEY, {key: cfg.key, chat}); drawLog(); sharedChanged(); sync();
  }
  // Si escribe alguien que no conozco, puede ser que acaba de entrar: se pregunta otra vez, como mucho cada 15 segundos.
  let pedido = 0;
  async function pregunta(ids) {
    if (Date.now() - pedido < 15e3) return;
    pedido = Date.now();
    try { const r = await fetch(CASA + "/api/jugadores?solo=1&ids=" + [...new Set(ids)].filter(idOk).slice(0, 100).join(), {cache: "no-store", signal: AbortSignal.timeout(12000)}); if (r.ok) pon((await r.json()).nombres); } catch (e) {}
  }
  const toma0 = take;
  take = function (o) {
    if (!o || typeof o !== "object") return 0;
    // Una carta con dueño no la puede quitar ni renombrar otro.
    return toma0(Object.fromEntries(Object.entries(o).slice(0, 600).filter(([k]) => k[0] !== "k" && !(k[0] === "p" && dueno(+k.slice(2)) && shared[k]))));
  };

  // Mensajes
  const suma0 = addMsgs;
  addMsgs = function (lista) {
    const l = Array.isArray(lista) ? lista.slice(-200) : [];
    enFila(async () => {
      const ya = new Set(chat.map(m => m.id)), ok = [];
      const nuevos = l.filter(x => x?.p && !dueno(x.p)).map(x => x.p);
      if (nuevos.length) await pregunta(nuevos);
      for (const x of l) {
        const m = cleanMsg(x), c = m?.p && dueno(m.p);
        if (c && !ya.has(m.id) && await vale(c.k, m.s, ["msg", m.id, m.p, m.t, m.at])) ok.push({...m, n: c.n});
      }
      if (suma0(ok) && document.hidden && ok.some(m => m.at > Date.now() - 6e4)) document.title = `(${++unread}) La Escuadra`;
    });
    return 0;
  };
  document.addEventListener("submit", async e => {
    if (e.target.id === "reserva") {
      e.preventDefault(); e.stopImmediatePropagation();
      return bautiza(e.target.querySelector("input").value);
    }
    if (e.target.id !== "say") return;
    e.preventDefault(); e.stopImmediatePropagation();
    const t = $("txt").value.trim().slice(0, 500);
    if (!t || !mio()) return;
    $("txt").value = "";
    const m = {id: crypto.randomUUID(), n: cfg.name, p: yo.id, t, at: Date.now()};
    m.s = await firma(["msg", m.id, m.p, m.t, m.at]);
    suma0([m]);
    if (sala) act.send(m).catch(() => {});
    $("log").scrollTop = $("log").scrollHeight;
  }, true);

  // Quién está en línea: también con firma, atada a esta conexión.
  let sello = "";
  const vistos = new Map();
  presence = () => ({name: mio() ? cfg.name : "", id: mio() ? yo.id : 0, f: sello, voice: !!voice, muted, playing});
  quien = (p, uid) => {
    const c = p?.id && dueno(p.id);
    if (!c && p?.id) pregunta([p.id]);
    if (!c || typeof p.f !== "string") return "";
    const q = [uid, p.id, c.k, p.f].join();
    if (!vistos.has(q)) { vistos.set(q, false); vale(c.k, p.f, ["aqui", p.id, uid]).then(v => { if (v) { vistos.set(q, true); sync(); } }); }
    return vistos.get(q) ? c.n : "";
  };
  async function presentate() {
    if (!sala) return;
    sello = mio() ? await firma(["aqui", yo.id, salaUser]) : "";
    await mine.set(presence());
    sync();
  }
  const entra0 = enter;
  enter = async function (n) { await entra0(mio() ? dueno(yo.id).n : ""); await presentate(); };

  // Entrar con Steam
  let falta = 0;
  const di = t => { say(t); if ($("pfmsg")) $("pfmsg").textContent = t; };
  const entrar = () => { if (AQUI) keep("dota-volver", view); location.href = CASA + "/api/entrar"; };
  async function soy(p) {
    if (!p || !idOk(p.id)) return yo || cfg.name ? fuera("Ahora se entra con Steam.") : undefined;
    if (!p.nombre) { falta = p.id; yo = null; if (await solo(p.id)) return; drawSala(); view = "perfil"; if (data) draw(); return; }
    if (![p.llave?.x, p.llave?.y, p.llave?.d].every(t => /^[\w-]{43}$/.test(t)) || !forma("k:" + p.id, p.entrada)) return;
    if (window.cuentas?.cambia(p.id)) return new Promise(() => {});
    const nuevo = !mio() || yo.id !== p.id || cfg.name !== p.nombre;
    falta = 0; yo = {x: p.llave.x, y: p.llave.y, d: p.llave.d, id: p.id}; keep(DKEY, yo); shared["k:" + p.id] = p.entrada;
    if (!all().some(x => x[0] === p.id)) put("p:" + p.id, p.nombre);
    save();
    if (!nuevo) return;
    cfg.name = p.nombre; keep(SKEY, cfg); drawSala(); sharedChanged();
    if (sala) await presentate(); else enter(cfg.name);
    if (data) load();
  }
  // Se queda con su nombre de Steam sin preguntar nada. Si no se puede usar, entonces sí lo elige.
  async function solo(id) {
    try {
      const n = ((await get("players/" + id, 0).catch(() => ({}))).profile?.personaname || all().find(p => p[0] === id)?.[1] || "").normalize("NFC").replace(/[\p{C}\p{Zl}\p{Zp}]/gu, "").replace(/\s+/g, " ").trim().slice(0, 20).trim(), c = n.slice(0, 16).trim();
      if (!n || censor(n) !== n) return false;
      for (const x of [n, c + " 2", c + " 3", c + " " + id % 1000]) {
        const r = await fetch(CASA + "/api/nombre", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({nombre: x}), signal: AbortSignal.timeout(15000)});
        if (r.ok) { await soy(await r.json()); return true; }
        if (r.status !== 409) return false;
      }
    } catch (e) {}
    return false;
  }
  async function bautiza(nombre) {
    nombre = nombre.trim().replace(/\s+/g, " ").slice(0, 20);
    if (!nombre) return;
    if (censor(nombre) !== nombre) return di("Ese nombre no se puede usar. Prueba con otro.");
    if (otroConNombre(falta, nombre)) return di("Otro jugador ya usa ese nombre. Prueba con otro.");
    di("Guardando…");
    try {
      const r = await fetch(CASA + "/api/nombre", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({nombre}), signal: AbortSignal.timeout(15000)}), p = await r.json();
      if (r.ok) { await soy(p); return di("Listo. Ya puedes escribir."); }
      di(r.status === 409 ? "Otro jugador ya usa ese nombre. Prueba con otro." : r.status === 401 ? "Tu sesión se cerró. Entra con Steam otra vez." : "Ese nombre no se puede usar. Prueba con otro.");
    } catch (e) { di("No hay conexión. Inténtalo otra vez."); }
  }
  async function fuera(aviso) {
    await voiceOff();
    yo = null; falta = 0; try { localStorage.removeItem(DKEY); } catch (e) {}
    cfg.name = ""; keep(SKEY, cfg); playing = false;
    drawSala(); if (data) draw(); say(aviso); presentate();
  }
  async function salir() {
    if (!await dialogo.si("¿Salir de tu cuenta en este navegador? Tu nombre sigue siendo tuyo. Si tienes una wallet aquí, guarda antes su copia.")) return;
    try { const r = await fetch(CASA + "/api/salir", {method: "POST"}); if (!r.ok) throw 0; } catch (e) { return say("No hay conexión. Inténtalo otra vez."); }
    fuera("Saliste.");
  }

  const ficha = () => !falta ? "" : `<form id="reserva"><p style="margin:0 0 8px">Steam confirmó que eres el jugador ${falta}.</p><label>Elige tu nombre en la página y en el chat<input id="sname" required maxlength="20" autocomplete="off" value="${esc(all().find(p => p[0] === falta)?.[1])}"></label><p class="dim" style="margin:6px 0 10px"><b>No se puede cambiar después</b>, y nadie más podrá usarlo.</p><div class="bar" style="margin:0"><button>Guardar nombre</button></div></form>`;

  const sala0 = drawSala;
  drawSala = function () {
    sala0();
    const s = $("sala"), f = $("enter");
    s.querySelector("[data-name]")?.closest("p").remove();
    if (f && falta) f.outerHTML = '<p style="padding:12px;margin:0">Steam ya confirmó quién eres. Elige tu nombre en <b>Mi perfil</b> para escribir.</p>';
    else if (f) f.innerHTML = `<p>Para escribir, entra con tu cuenta de Steam. Así la página sabe quién eres y nadie puede hacerse pasar por ti.</p><div class="bar"><button type="button" class="go2" data-steam="1">Entrar con Steam</button></div><p class="dim">La contraseña se la das solo a Steam, en steamcommunity.com. Esta página nunca la ve.</p>`;
    if (mio()) {
      const d = document.createElement("div");
      d.id = "yo";
      d.innerHTML = `<p class="dim">Escribes como ${esc(cfg.name)}. <button data-aj="1">Opciones</button></p><button data-salir="1">Salir</button>`;
      s.append(d);
    }
  };
  document.addEventListener("click", async e => {
    const b = e.target.closest("button"), d = b?.dataset;
    if (!d) return;
    if (d.von && !mio()) { e.stopImmediatePropagation(); return say("Primero entra con Steam."); }
    if (d.steam) entrar();
    if (d.salir) salir();
  }, true);

  // Al agregar un jugador
  document.addEventListener("submit", e => {
    if (e.target.id !== "add") return;
    const id = parseId($("fid").value), n = $("fname").value.trim();
    if (n && (censor(n) !== n || otroConNombre(id, n))) {
      e.preventDefault(); e.stopImmediatePropagation();
      $("msg").textContent = censor(n) !== n ? "Ese nombre no se puede usar. Prueba con otro." : "Otro jugador ya usa ese nombre. Prueba con otro.";
    }
  }, true);
  // El botón de quitar no sale en las cartas que tienen dueño.
  const hoja0 = drawSheet;
  drawSheet = function () { hoja0(); if (dueno(sheetId)) $("sheet").querySelector("[data-q]")?.remove(); };

  // Arranque
  Object.keys(shared).forEach(k => { if (k[0] === "k") delete shared[k]; });
  Object.entries(readJson(CKEY, {})).forEach(([k, e]) => { if (forma(k, e)) shared[k] = e; });
  if (location.hash === "#entraste") try { const v = sessionStorage.getItem("luces-volver"); sessionStorage.removeItem("luces-volver"); if (v && v.startsWith("/luces/")) location.replace(v); } catch (e) {}   // quien entró desde el juego vuelve a su sala
  const h = location.hash, AVISOS = {"entraste": "Entraste con Steam.", "steam-cancelado": "No entraste. Puedes intentarlo cuando quieras.", "steam-no-valido": "Steam no confirmó la entrada. Inténtalo otra vez.", "steam-no-responde": "Steam no contestó. Inténtalo en unos minutos.", "servidor-descansa": "Ahora mismo no se puede entrar. No es tu cuenta: es la página. Vuelve a intentarlo en un rato.", "steam-muchos": "Demasiados intentos hoy desde tu conexión. Prueba mañana."};
  const llega = AVISOS[h.slice(1)];
  if (llega || h.startsWith("#llave=")) history.replaceState(null, "", location.pathname);
  save();
  const antes = cfg.name;
  cfg.name = mio() ? dueno(yo.id).n : ""; keep(SKEY, cfg);
  window.perfil = {mio, pon, ficha}; drawSala();
  if (llega) { const v = readJson("dota-volver", ""); setTimeout(() => { if (VIEWS[v] && view !== "perfil") { view = v; if (data) draw(); } if (h !== "#entraste" || !mio()) say(llega); if ($("pfmsg")) $("pfmsg").textContent = llega; }, 300); }
  // El servidor dice quién soy. Sin conexión se queda lo último que se supo.
  const quienSoy = async () => {
    if (!AQUI) return mio() ? undefined : fuera("");
    try { const r = await fetch(CASA + "/api/yo", {cache: "no-store", signal: AbortSignal.timeout(12000)}); if (r.ok) await soy(await r.json()); } catch (e) {}
  };
  quienSoy();
  if (cfg.name && !antes) enter(cfg.name);
  else if (sala || antes) { const t = setInterval(() => { if (sala && salaUser) { clearInterval(t); presentate(); } }, 500); }
}
if (data) draw();
