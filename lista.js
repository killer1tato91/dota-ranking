// Lista central: quien se agrega una vez les sale a todos, en cualquier teléfono.
(() => {
  "use strict";
  const URL_L = "https://miescuadra.com/api/jugadores", CLA = "dota-central", OCU = "dota-ocultos", MIOS = "dota-mios";
  let central = new Map(), fuera = new Set(), sirve = false, ultimo = "", subiendo = new Set();
  const ids = k => { const v = readJson(k, []); return new Set(Array.isArray(v) ? v.filter(idOk) : []); };
  const ocultos = ids(OCU), mios = ids(MIOS);
  const pon = d => {
    if (!d || !Array.isArray(d.jugadores) || !Array.isArray(d.fuera)) return false;
    central = new Map(d.jugadores.filter(x => Array.isArray(x) && idOk(x[0]) && typeof x[1] === "string" && x[1].trim() && x[1].length <= 20).map(x => [x[0], [x[1], +x[2] || 0]]));
    fuera = new Set(d.fuera.filter(idOk));
    if (d.total > 0) hay = d.total;
    if (Array.isArray(d.copas)) window.copas = new Map(d.copas);   // semanas ganadas en la liga
    return true;
  };
  let hay = 0;
  const fijo = id => PLAYERS.some(p => p[0] === id);
  const nombre = (id, n) => { const c = shared["k:" + id]?.v; return c && !c.l && c.n ? c.n : n; };
  function mezcla() {
    const m = new Map();
    for (const [k, e] of Object.entries(shared)) if (k[0] === "p" && e.v !== null) m.set(+k.slice(2), [e.v, e.at]);
    for (const [id, x] of central) m.set(id, x);
    // Cada navegador baja las partidas de cada carta, así que hay un tope. Primero lo tuyo: tú, los que agregaste y tu grupo.
    const yo = window.perfil?.mio?.() ? readJson("dota-dueno", {}).id : 0, g = yo ? val("m:" + yo) : null;
    const cerca = id => id === yo ? 0 : mios.has(id) || window.sigue?.tiene(id) ? 1 : g && val("m:" + id) === g ? 2 : 3;
    const l = [...m].filter(([id]) => !fijo(id) && !fuera.has(id) && !ocultos.has(id)).sort((a, b) => cerca(a[0]) - cerca(b[0]) || a[1][1] - b[1][1] || a[0] - b[0]);
    added = l.slice(0, MAX - PLAYERS.length).map(([id, x]) => [id, nombre(id, x[0])]);
    ultimoTotal = Math.max(hay, l.length + PLAYERS.length);
  }
  let ultimoTotal = 0;
  const save0 = save;
  save = function () { save0(); mezcla(); };
  const clave = () => all().map(p => p.join(":")).join();

  async function sube(id, n) {
    if (fijo(id) || central.has(id) || fuera.has(id) || subiendo.has(id)) return "";
    subiendo.add(id);
    try {
      const r = await fetch(URL_L, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({id, nombre: n}), signal: AbortSignal.timeout(20000)});
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.id === id) { central.set(id, [d.nombre, Date.now()]); guarda(); return "ok"; }
      return d.error || "falla";
    } catch (e) { return "falla"; }
    finally { subiendo.delete(id); }
  }
  const guarda = () => keep(CLA, {jugadores: [...central].map(([id, x]) => [id, ...x]), fuera: [...fuera]});
  let sola = Promise.resolve("");
  const put0 = put;
  put = function (k, v) {
    const id = +k.slice(2);
    if (k[0] === "p" && v !== null) {
      ocultos.delete(id); keep(OCU, [...ocultos]);
      mios.add(id); keep(MIOS, [...mios].slice(-40));
      sola = sube(id, v);
    }
    return put0(k, v);
  };
  async function baja(primera) {
    const antes = clave();
    try {
      // Solo se piden los míos, los de mi grupo y los del chat; el servidor suma los primeros de la lista.
      const yo = window.perfil?.mio?.() ? readJson("dota-dueno", {}).id : 0, g = yo ? val("m:" + yo) : null, de = t => Object.entries(shared).filter(([k, e]) => k[0] === t && e.v !== null);
      const pido = [...new Set([yo, ...PLAYERS.map(p => p[0]), ...mios, ...(window.sigue?.lista() || []), ...de("m").filter(([k, e]) => g && e.v === g).map(([k]) => +k.slice(2)), ...chat.map(m => m.p), ...de("p").map(([k]) => +k.slice(2))])].filter(idOk).slice(0, 150);
      const r = await fetch(URL_L + "?ids=" + pido.join(), {cache: "no-store", signal: AbortSignal.timeout(12000)});
      const d = r.ok ? await r.json() : null;
      if (!pon(d)) return;
      window.perfil?.pon?.(d.nombres);
      sirve = true; guarda(); mezcla();
      if (clave() !== antes) await load();
      pinta();
    } catch (e) { return; }
    // Los que ya estaban guardados aquí, de antes de la lista central, suben una vez.
    if (primera) for (const [k, e] of Object.entries(shared).filter(([k, e]) => k[0] === "p" && e.v !== null && !fijo(+k.slice(2)) && !central.has(+k.slice(2))).slice(0, 10)) if (["cuota", "llena"].includes(await sube(+k.slice(2), e.v))) break;
  }
  function pinta() {
    let p = $("cuantos");
    if (!p) { p = document.createElement("p"); p.id = "cuantos"; p.className = "dim"; $("list").after(p); }
    p.textContent = ultimoTotal > all().length ? `Hay ${ultimoTotal.toLocaleString("es")} jugadores. Aquí salen ${all().length} cartas: primero tú, los que agregaste y tu grupo. El puesto de cada uno entre todos está en «Ranking».` : "";
    p.hidden = !p.textContent;
  }
  // «Quitar» ya no borra a nadie para los demás.
  document.addEventListener("click", e => {
    const b = e.target.closest?.("button[data-q]");
    if (!b) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (!confirm("Se quita solo de tu lista. Los demás lo siguen viendo. ¿Seguro?")) return;
    const id = +b.dataset.q;
    ocultos.add(id); keep(OCU, [...ocultos]); mios.delete(id); keep(MIOS, [...mios]);
    mezcla(); $("sheet").close(); load().then(pinta);
  }, true);

  window.lista = {
    mezcla: () => { const a = clave(); baja(false).then(() => { mezcla(); if (clave() !== a) load(); }); },
    nota: async () => {
      const r = await sola; pinta();
      return r === "cuota" ? "Hoy ya se agregaron muchos desde tu conexión; mañana se guarda para todos." : r === "ok" || r === "" ? "Ya les sale a todos." : r === "fuera" ? "Pero el administrador lo sacó de la lista." : "Por ahora sale solo aquí. La página lo vuelve a intentar cuando la abras.";
    }
  };
  const antes0 = clave();
  pon(readJson(CLA, null)); mezcla();
  if (clave() !== antes0) load();
  baja(true);
  setInterval(() => { if (!document.hidden) baja(false); }, 5 * 60e3);
})();
