// Cada nombre tiene dueño: queda ligado a un jugador y a una llave guardada en su navegador.
// Los mensajes van firmados con esa llave. Lo que llega sin firma válida no se muestra.
document.head.insertAdjacentHTML("beforeend", `<style>
#enter .bar{margin:0 0 8px}#enter p{margin:0 0 8px}
#enter button:disabled{opacity:.55}
#yo{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 12px 10px}#yo p{margin:0;flex-basis:100%;font-size:14px}
#yo button{min-height:32px;padding:4px 10px;font-size:14px}#sala.min #yo{display:none}
#soyyo{display:flex;gap:8px;align-items:center;margin:10px 0}#soyyo input{width:20px;height:20px;min-height:0;margin:0;flex:none}
</style>`);
const DKEY = "dota-dueno", CKEY = "dota-nombres";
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
  let cola = Promise.resolve(), avisa = () => {};
  const enFila = f => cola = cola.then(f).catch(e => console.warn(e));
  const forma = (k, e) => /^k:\d{1,10}$/.test(k) && idOk(+k.slice(2)) && e && Number.isFinite(e.at) && e.at < Date.now() + 3e5 && e.v && /^[\w-]{43}\.[\w-]{43}$/.test(e.v.k) &&
    typeof e.v.n === "string" && e.v.n.trim() === e.v.n && e.v.n && e.v.n.length <= 20 && censor(e.v.n) === e.v.n && Number.isFinite(e.v.c) && e.v.c <= e.at && typeof e.v.s === "string";
  async function revisa(k, e) {
    if (!forma(k, e)) return false;
    const id = +k.slice(2), v = e.v, c = shared[k];
    if (c && c.v.k === v.k && c.at >= e.at) return false;
    // Desde esta fecha el nombre es fijo: ni se cambia ni se suelta.
    if (e.at >= Date.UTC(2026, 11, 23, 22, 30) && (v.l || (c && c.v.k === v.k && !c.v.l && c.v.n !== v.n))) return false;
    if (!await vale(v.k, v.s, ["soy", id, v.n, v.c, e.at])) return false;
    if (v.l && !await vale(v.k, v.l, ["suelto", id, e.at])) return false;
    if (c && c.v.k !== v.k) {
      const cedido = v.a && v.a.k === c.v.k && v.a.t >= c.at && await vale(v.a.k, v.a.s, ["suelto", id, v.a.t]);
      // Si dos lo reservaron a la vez sin verse, se queda el primero.
      if (!cedido && (c.v.a?.k === v.k || v.c >= c.v.c)) return false;
    }
    if (!v.l && Object.entries(shared).some(([q, x]) => q[0] === "k" && q !== k && !x.v.l && (x.v.k === v.k || (norm(x.v.n) === norm(v.n) && x.v.c <= v.c)))) return false;
    shared[k] = {v: {k: v.k, n: v.n, c: v.c, s: v.s, ...(v.l ? {l: v.l} : {}), ...(v.a ? {a: {k: v.a.k, t: v.a.t, s: v.a.s}} : {})}, at: e.at};
    save();
    return true;
  }
  const toma0 = take;
  take = function (o) {
    if (!o || typeof o !== "object") return 0;
    const l = Object.entries(o).slice(0, 600), ks = l.filter(([k]) => k[0] === "k");
    enFila(async () => {
      let n = 0;
      for (const [k, e] of ks) if (await revisa(k, e)) n++;
      avisa();
      if (!n) return;
      if (yo?.id && !mio() && cfg.name) { fuera("Ese nombre ya lo había reservado otra persona antes. Elige otro."); }
      else if (mio() && cfg.name !== dueno(yo.id).n) { cfg.name = dueno(yo.id).n; keep(SKEY, cfg); drawSala(); }
      keep(HKEY, {key: cfg.key, chat});
      drawLog(); sharedChanged();
    });
    // Una carta con dueño no la puede quitar ni renombrar otro.
    return toma0(Object.fromEntries(l.filter(([k]) => k[0] !== "k" && !(k[0] === "p" && dueno(+k.slice(2)) && shared[k]))));
  };

  // Mensajes
  const suma0 = addMsgs;
  addMsgs = function (lista) {
    const l = Array.isArray(lista) ? lista.slice(-200) : [];
    enFila(async () => {
      const ya = new Set(chat.map(m => m.id)), ok = [];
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
      return reclama(paso, $("sname").value);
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

  // Reservar, cambiar, soltar
  let paso = 0, ocupado = false;
  async function publica(id, n, extra = {}, c) {
    const at = Math.max(Date.now(), (shared["k:" + id]?.at || 0) + 1);
    const v = {k: pub(), n, c: c || at, ...extra};
    v.s = await firma(["soy", id, n, v.c, at]);
    const e = {v, at}, k = "k:" + id;
    let bien = false;
    await enFila(async () => { bien = await revisa(k, e); });
    if (bien) sendShared({[k]: shared[k]});
    return bien;
  }
  async function reclama(id, nombre) {
    nombre = nombre.trim().replace(/\s+/g, " ").slice(0, 20);
    if (ocupado || !id || !nombre) return;
    if (censor(nombre) !== nombre) return say("Ese nombre no se puede usar. Prueba con otro.");
    ocupado = true;
    try {
      if (!sala) {
        say("Revisando que nadie tenga ese nombre…");
        const listo = new Promise(r => { avisa = r; });
        await enter("");
        if (!sala) return say("No hay conexión con el chat. Inténtalo otra vez en un momento.");
        await Promise.race([listo, new Promise(r => setTimeout(r, 7000))]);
        avisa = () => {};
        await cola;
      }
      const c = shared["k:" + id];
      if (dueno(id) && !(yo && dueno(id).k === pub())) { paso = 0; drawSala(); return say(`${dueno(id).n} ya tiene dueño. Si eres tú, abre la página donde lo reservaste y pulsa «Usar en otro dispositivo».`); }
      if (otroConNombre(id, nombre)) { say("Otro jugador ya usa ese nombre. Prueba con otro."); return; }
      if (!yo?.d) { const j = await crypto.subtle.exportKey("jwk", (await crypto.subtle.generateKey(ALG, true, ["sign", "verify"])).privateKey); yo = {x: j.x, y: j.y, d: j.d}; }
      const cede = c?.v.l && c.v.k !== pub() ? {a: {k: c.v.k, t: c.at, s: c.v.l}} : c?.v.a ? {a: c.v.a} : {};
      if (!await publica(id, nombre, cede, mio() && yo.id === id ? c.v.c : 0)) return say("No se pudo reservar ese nombre. Prueba con otro.");
      yo.id = id; keep(DKEY, yo); paso = 0;
      cfg.name = nombre; keep(SKEY, cfg);
      drawSala(); say("Listo. Solo tú puedes escribir con ese nombre.");
      await presentate(); sharedChanged();
    } finally { ocupado = false; }
  }
  async function fuera(aviso) {
    await voiceOff();
    if (yo) { delete yo.id; keep(DKEY, yo); }
    cfg.name = ""; keep(SKEY, cfg); playing = false; paso = 0;
    drawSala(); say(aviso); presentate();
  }
  async function suelta() {
    const id = yo.id, c = dueno(id), at = Math.max(Date.now(), shared["k:" + id].at + 1);
    const v = {k: c.k, n: c.n, c: c.c, ...(c.a ? {a: c.a} : {}), s: await firma(["soy", id, c.n, c.c, at]), l: await firma(["suelto", id, at])};
    await enFila(() => revisa("k:" + id, {v, at}));
    sendShared({["k:" + id]: shared["k:" + id]});
    fuera("Soltaste el nombre. Ahora otra persona puede reservarlo."); sharedChanged();
  }

  const sala0 = drawSala;
  drawSala = function () {
    sala0();
    const s = $("sala"), f = $("enter");
    s.querySelector("[data-name]")?.closest("p").remove();
    if (f && paso) f.outerHTML = `<form id="reserva" class="res0" style="padding:12px"><label>Tu nombre en la página y en el chat<input id="sname" required maxlength="20" autocomplete="off" value="${esc(all().find(p => p[0] === paso)?.[1])}"></label><p class="dim" style="margin:6px 0 10px">Queda guardado en este navegador. Nadie más podrá escribir con él, y <b>no se puede cambiar después</b>.</p><div class="bar" style="margin:0"><button>${mio() ? "Guardar nombre" : "Soy yo, reservar"}</button><button type="button" data-volver="1">Volver</button></div></form>`;
    else if (f) f.innerHTML = `<p>¿Quién eres? Toca tu nombre para reservarlo. Cada nombre tiene un solo dueño.</p><div class="bar">${all().map(p => dueno(p[0]) ? `<button type="button" disabled>${esc(p[1])}, con dueño</button>` : `<button type="button" data-soy="${p[0]}">${esc(p[1])}</button>`).join("")}</div><button type="button" data-alta="1">No estoy, agregarme</button>`;
    if (mio()) {
      const d = document.createElement("div");
      d.id = "yo";
      d.innerHTML = `<p class="dim">Escribes como ${esc(cfg.name)}. <button data-aj="1">Opciones</button></p><button data-otro="1">Usar en otro dispositivo</button>`;
      s.append(d);
    }
  };
  document.addEventListener("click", async e => {
    const b = e.target.closest("button"), d = b?.dataset;
    if (!d) return;
    if (d.von && !mio()) { e.stopImmediatePropagation(); return say("Primero reserva tu nombre."); }
    if (d.soy) { paso = +d.soy; drawSala(); say(""); $("sname").focus(); $("sname").select(); }
    if (d.volver) { paso = 0; drawSala(); say(""); }
    if (d.alta) { if (view !== "rank") document.querySelector('[data-v="rank"]')?.click(); if ($("add").hidden) $("open").click(); $("add").scrollIntoView({block: "center"}); $("fid").focus(); }
    if (d.ren) {
      const n = prompt("Nombre nuevo en la página y en el chat:", cfg.name);
      if (n && n.trim() && n.trim() !== cfg.name) reclama(yo.id, n);
    }
    if (d.suelta && confirm("Otra persona podrá reservar este nombre. ¿Soltarlo?")) suelta();
    if (d.otro) {
      const url = location.origin + location.pathname + "#llave=" + b64(bytes({...yo, c: shared["k:" + yo.id]}));
      try { await navigator.clipboard.writeText(url); say("Enlace copiado. Ábrelo en tu otro teléfono o PC. No se lo mandes a nadie: quien lo tenga escribe como tú."); }
      catch (x) { prompt("Ábrelo solo en tus dispositivos:", url); }
    }
  }, true);

  // Al agregar un jugador
  $("add").querySelector("button").insertAdjacentHTML("beforebegin", '<label id="soyyo"><input type="checkbox" id="esmio" checked><span>Soy yo. Reservar este nombre para mí en el chat</span></label>');
  $("fname").closest("label").firstChild.data = "Nombre en la página y en el chat";
  const ajusta = () => { $("soyyo").hidden = mio(); $("soyyo").style.display = mio() ? "none" : ""; };
  document.addEventListener("click", ajusta);
  let alta = null;
  document.addEventListener("submit", e => {
    if (e.target.id !== "add") return;
    const id = parseId($("fid").value), n = $("fname").value.trim();
    alta = null;
    if (n && (censor(n) !== n || otroConNombre(id, n))) {
      e.preventDefault(); e.stopImmediatePropagation();
      return $("msg").textContent = censor(n) !== n ? "Ese nombre no se puede usar. Prueba con otro." : "Otro jugador ya usa ese nombre. Prueba con otro.";
    }
    if (!mio() && $("esmio").checked) alta = {id, n};
  }, true);
  const pon0 = put;
  put = function (k, v) {
    pon0(k, v);
    if (alta && k === "p:" + alta.id && v) { const a = alta; alta = null; reclama(a.id, a.n).then(ajusta); }
  };
  // El botón de quitar no sale en las cartas que tienen dueño.
  const hoja0 = drawSheet;
  drawSheet = function () { hoja0(); if (dueno(sheetId)) $("sheet").querySelector("[data-q]")?.remove(); };

  // Arranque
  Object.entries(readJson(CKEY, {})).forEach(([k, e]) => { if (forma(k, e)) shared[k] = e; });
  const h = location.hash;
  if (h.startsWith("#llave=")) {
    history.replaceState(null, "", location.pathname);
    try {
      const o = JSON.parse(new TextDecoder().decode(des(h.slice(7))));
      if ([o.x, o.y, o.d].every(t => /^[\w-]{43}$/.test(t)) && idOk(o.id) && forma("k:" + o.id, o.c)) {
        yo = {x: o.x, y: o.y, d: o.d, id: o.id}; keep(DKEY, yo);
        const c = shared["k:" + o.id];
        if (!c || c.v.k !== o.c.v.k || c.at < o.c.at) shared["k:" + o.id] = o.c;
      }
    } catch (e) {}
  }
  addEventListener("hashchange", () => { if (location.hash.startsWith("#llave=")) location.reload(); });
  save();
  const antes = cfg.name;
  cfg.name = mio() ? dueno(yo.id).n : ""; keep(SKEY, cfg);
  window.perfil = {mio, reclama}; ajusta(); drawSala();
  if (cfg.name && !antes) enter(cfg.name);
  else if (sala || antes) { const t = setInterval(() => { if (sala && salaUser) { clearInterval(t); presentate(); } }, 500); }
}
if (data) draw();
