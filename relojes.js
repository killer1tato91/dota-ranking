// Relojes de la partida: runas, lotos, Tormentor, Roshan… Tiempos del parche 7.42.
// La hora la manda Dota solo (función oficial, ver conecta.js); sin eso, se pone a mano.
(() => {
  "use strict";
  VIEWS.relojes = "Relojes";
  document.head.insertAdjacentHTML("beforeend", `<style>
.rjv{border:1px solid var(--line,#4a3a58);border-radius:12px;padding:8px 14px 12px;margin:0 0 16px;max-width:1000px}.rjv legend{font-weight:700;padding:0 6px}.rjv label{display:inline-flex;gap:8px;align-items:center;margin:0 18px 0 0;font-weight:500}.rjv input{width:18px;height:18px;min-height:0;margin:0;accent-color:var(--gold)}.rjv p{margin:8px 0 0}
@media(min-width:1000px){#tabs{flex-wrap:wrap}}
.rj{font:900 74px/1 "Grenze Gotisch",serif;margin:6px 0 14px;font-variant-numeric:tabular-nums}
.rjl{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px}
.rjl li{background:var(--panel);border-radius:12px;padding:10px 14px;display:grid;grid-template-columns:22px 1fr auto;gap:12px;align-items:center}
.rjl input{width:20px;height:20px;min-height:0;margin:0;accent-color:var(--gold)}.rjl b{display:block;line-height:1.2}.rjl .dim{font-size:15px}
.rjl .num{font-size:30px;font-variant-numeric:tabular-nums}.rjl li.ya{box-shadow:inset 0 0 0 3px var(--gold)}.rjl li.no{opacity:.6}
#rjf{display:flex;flex-wrap:wrap;gap:10px;align-items:end}#rjf label{margin:0;flex:0 1 150px}
</style>`);
  const SK = "dota-relojes", min = m => m * 60;
  // Cada uno: nombre, cómo se dice, cuándo toca (primera vez y cada cuánto, o una función).
  const cada = (p, c, fin = Infinity) => t => { const x = t <= p ? p : p + Math.ceil((t - p) / c) * c; return x > fin ? null : x; };
  const lista = l => t => l.find(x => x >= t) ?? null;
  const R = {
    poder: ["Runa de poder", "Río, cada 2 min desde 6:00", cada(min(6), min(2))],
    oro: ["Runas de recompensa", "Jungla, cada 4 min", cada(0, min(4))],
    agua: ["Runas de agua", "Río, a los 2:00 y 4:00", lista([min(2), min(4)])],
    saber: ["Santuarios de sabiduría", "Cada 7 min", cada(min(7), min(7))],
    loto: ["Lotos", "Uno por estanque cada 3 min", cada(min(3), min(3))],
    torm: ["Tormentor", "A los 15:00 y 10 min después de morir", t => e.torm ? e.torm + min(10) >= t ? e.torm + min(10) : null : t <= min(15) ? min(15) : null],
    rosh: ["Roshan", "Marca su muerte y te digo cuándo puede volver", t => { const v = roshan(); return v && v[1] >= t ? v[0] >= t ? v[0] : v[1] : null; }],
    aegis: ["Se acaba el Aegis", "5 min después de matar a Roshan", t => e.rosh.length && e.rosh.at(-1) + min(5) >= t ? e.rosh.at(-1) + min(5) : null],
    dia: ["Cambia día y noche", "Cada 5 min", cada(min(5), min(5))],
    cata: ["Catapulta en la oleada", "Cada 5 min; desde 30:00, cada 2:30", t => t <= min(30) ? cada(min(5), min(5))(t) : cada(min(30), 150)(t)],
    neu: ["Objetos neutrales nuevos", "15:00, 30:00 y 50:00", lista([min(15), min(30), min(50)])],
    stack: ["Apilar campamento", "Segundo 54 de cada minuto", cada(114, 60)]
  };
  const SI = ["poder", "oro", "agua", "saber", "loto", "torm", "rosh", "aegis"];
  let vino = 0, avis = 0, reg = 0, part = ""; const solo = () => Date.now() - vino < 45000;
  let e = {vh: 1, vr: 1, vc: 1, vm: 1, t0: 0, pausa: null, rosh: [], torm: 0, antes: 20, son: "voz", si: SI, ...readJson(SK, {})};
  if (!Array.isArray(e.rosh)) e.rosh = [];
  if (!Array.isArray(e.si)) e.si = SI;
  if (e.t0 && Date.now() - e.t0 > 3 * 36e5) Object.assign(e, {t0: 0, pausa: null, rosh: [], torm: 0});
  const APP = window.chrome?.webview && /LaEscuadraApp/.test(navigator.userAgent) ? window.chrome.webview : null; let enApp = 0;
  const guarda = () => { keep(SK, e); APP?.postMessage("voz:" + (e.son === "nada" ? 0 : 1)); };
  const ahora = () => !e.t0 ? 0 : ((e.pausa || Date.now()) - e.t0) / 1000;
  // La primera vez tarda de 8 a 11 minutos; con cada muerte, un minuto menos, hasta 5 a 8.
  function roshan() { const n = e.rosh.length; if (!n) return null; const b = Math.max(5, 9 - n); return [e.rosh.at(-1) + min(b), e.rosh.at(-1) + min(b + 3)]; }
  const mmss = s => { const x = Math.abs(s), m = Math.floor(x / 60); return (s < 0 ? "-" : "") + m + ":" + String(Math.floor(x % 60)).padStart(2, "0"); };
  let audio = null, dichos = new Set(), pip = null;
  const pita = () => { try { audio ||= new AudioContext(); audio.resume(); [0, .18].forEach((d, i) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = i ? 1175 : 880; g.gain.setValueAtTime(.25, audio.currentTime + d); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + d + .16); o.connect(g).connect(audio.destination); o.start(audio.currentTime + d); o.stop(audio.currentTime + d + .17); }); } catch (x) {} };
  const L = window.idioma?.en ? "en" : "es";
  // Un texto o varios pedazos: cada uno se traduce entero y suena con la voz grabada.
  const tra = t => window.idioma?.di(t) ?? t, habla = (t, otro) => { if (e.son === "nada") return; if (e.son !== "voz") return pita(); const l = [].concat(t).map(tra); window.voz ? voz.di(l, otro && tra(otro)) : pita(); };
  const SEG = [10, 15, 20, 30, 45], seg = r => SEG.reduce((a, b) => Math.abs(b - r) < Math.abs(a - r) ? b : a);
  // «Runa de poder, en 20 segundos» va en una sola frase; si caen varias juntas: «En 20 segundos:» y la lista.
  const enS = r => L === "en" ? `in ${seg(r)} seconds` : `en ${seg(r)} segundos`, frases = (n, r) => { n = n.map(tra); return r < 8 ? n : n.length > 1 ? [enS(r)[0].toUpperCase() + enS(r).slice(1) + ":", ...n] : [`${n[0]}, ${enS(r)}`]; };
  const di0 = habla;
  const proximos = t => Object.entries(R).map(([k, r]) => ({k, r, x: r[2](t)}));
  // Con la hora automática y varias pestañas abiertas habla una sola.
  const YO = Math.random(), toca = () => { if (!APP && Date.now() - enApp < 45000) return false; if (!solo()) return true; const x = readJson("dota-relv", {}), n = Date.now(); if (x.y && x.y !== YO && n - x.at < 3000) return false; if (x.y !== YO || n - x.at > 1000) keep("dota-relv", {y: YO, at: n}); return true; };
  function tic() {
    const t = ahora(), habla = toca() ? di0 : () => {};
    if (e.t0 && !e.pausa) {
      const l = proximos(t).filter(({k, x}) => e.si.includes(k) && x !== null && x - t <= e.antes && x - t > 0 && !dichos.has(k + x));
      l.forEach(({k, x}) => dichos.add(k + x));
      const g = new Map(); l.forEach(p => g.set(p.x, [...(g.get(p.x) || []), p.k === "rosh" ? p.x === roshan()[0] ? "Roshan puede volver" : "Roshan vuelve seguro" : p.r[0]]));
      g.forEach((n, x) => { const r = Math.max(1, Math.round(x - t)); habla(frases(n, r), `${n.join(", ")}, en ${r} segundos`); });
      window.arma?.tic(t, habla);
    }
    // Va con este reloj y no con uno normal: con la ventana cerrada, el navegador frena los otros a uno por minuto.
    if (APP) { const l = window.relojes.linea(); if (l) APP.postMessage("reloj:" + l); }
    pone();
  }
  function pone() {
    const t = ahora();
    const orden = proximos(t);
    if (view === "relojes" && $("rjh")) {
      $("rjh").textContent = mmss(t);
      orden.forEach(({k, x}) => {
        const li = $("rj-" + k); if (!li) return;
        li.querySelector(".num").textContent = x === null ? "" : e.t0 ? mmss(Math.ceil(x - t)) : mmss(x);
        li.classList.toggle("ya", !!e.t0 && x !== null && x - t <= e.antes); li.classList.toggle("no", !e.si.includes(k));
        const v = k === "rosh" && roshan();
        li.querySelector(".dim").textContent = v ? `Puede volver entre ${mmss(v[0])} y ${mmss(v[1])}` : R[k][1];
      });
    }
    if (pip) {
      const w = pip.innerWidth, al = pip.innerHeight, z = al < 90 ? Math.max(11, Math.min(15, w / 22)) : Math.max(11, Math.min(20, w / 22)), compra = e.vc ? window.arma?.linea(al < z * 9) || "" : "", mis = e.vm ? window.retos?.linea(al < z * 14 ? 1 : 2) || "" : "", b = pip.document.body;
      // Caben más o menos avisos según el tamaño que le des a la ventana.
      const n = !e.vr ? 0 : Math.max(e.vh || compra || mis ? 0 : 1, Math.min(8, Math.floor((al - z * 1.1 - (e.vh ? z * 2.6 : 0) - (compra ? z * (al < z * 9 ? 2.2 : 5.6) : 0) - (mis ? z * (al < z * 14 ? 3.4 : 6.8) : 0)) / (z * 1.75)))), l = orden.filter(p => e.si.includes(p.k) && p.x !== null).sort((a, b) => a.x - b.x).slice(0, n);
      b.style.fontSize = z + "px"; b.className = al < z * 6.5 ? "mini" : ""; const h = (e.vh ? `<h1>${mmss(t)}</h1>` : "") + l.map(p => `<p class="${e.t0 && p.x - t <= e.antes ? "ya" : ""}"><span>${p.r[0]}</span><b>${e.t0 ? mmss(Math.ceil(p.x - t)) : mmss(p.x)}</b></p>`).join("") + compra + mis; if (b.innerHTML !== h && b.dataset.h !== h) { b.innerHTML = h; b.dataset.h = h; }
    }
  }
  function pinta() {
    const v = $("view"), corre = e.t0 && !e.pausa;
    const EN = L === "en", T = (es, en) => EN ? en : es, au = solo();
    v.innerHTML = `<h2>Relojes de la partida</h2><p id="rjd" data-es="1">${au ? T("Leyendo tu partida. No tienes que tocar nada: la hora se pone sola y te aviso con la voz.", "Reading your match. Nothing to press: the clock sets itself and the voice tells you.") : T("Cuando empiece tu partida, la hora se pone sola y te aviso con la voz de las runas y lo demás. No tienes que activar nada ni salir del juego.", "When your match starts, the clock sets itself and the voice tells you about runes and the rest. Nothing to turn on, no need to leave the game.")}${APP && +(/LaEscuadraApp\/(\d+)/.exec(navigator.userAgent)?.[1] || 0) >= 28 ? T(" Sigue funcionando aunque cierres esta ventana con la X.", " It keeps working even if you close this window with the X.") : ""}${au || window.voz?.suelta() ? "" : T(" Toca «Probar la voz» una vez: sin un toque, el navegador no la deja sonar.", " Press “Test the voice” once: browsers keep it silent until you press something.")}</p>
<div class="rj" id="rjh" role="timer" aria-label="Tiempo de la partida">0:00</div>
<div class="bar">${au ? "" : e.t0 ? `<button data-rj="pausa" aria-pressed="${!!e.pausa}">${corre ? "Pausar" : "Seguir"}</button><button data-rj="-5">Atrasar 5 s</button><button data-rj="5">Adelantar 5 s</button><button data-rj="cero">Terminar</button>` : `<button data-rj="ya" data-es="1">${T("Ponerlo a mano", "Start by hand")}</button>`}<button data-rj="oye" data-es="1">${T("Probar la voz", "Test the voice")}</button>${window.documentPictureInPicture ? `<button data-rj="flota">${pip ? "Cerrar la ventana flotante" : "Ventana flotante sobre Dota 2"}</button>` : ""}</div>
<div class="bar"><button data-rj="rosh" ${e.t0 ? "" : "disabled"}>Murió Roshan</button><button data-rj="torm" ${e.t0 ? "" : "disabled"}>Murió Tormentor</button></div>
<form id="rjf"><label>El juego marca<input name="t" inputmode="numeric" autocomplete="off" placeholder="12:30" pattern="\\d{1,3}:[0-5]\\d"></label><label>Avisar antes<select name="antes">${[10, 15, 20, 30, 45].map(n => `<option value="${n}" ${n === e.antes ? "selected" : ""}>${n} segundos</option>`).join("")}</select></label><label>Aviso<select name="son">${[["voz", "Con voz"], ["pito", "Con un pitido"], ["nada", "Sin sonido"]].map(([k, t]) => `<option value="${k}" ${k === e.son ? "selected" : ""}>${t}</option>`).join("")}</select></label><button>Poner la hora</button></form>
<fieldset class="rjv"><legend>Qué enseña la ventana flotante</legend>${[["vh", "La hora"], ["vr", "Runas y avisos"], ["vc", "Qué comprar"], ["vm", "Puestos y misiones"]].map(([k, t]) => `<label><input type="checkbox" data-rjv="${k}" ${e[k] ? "checked" : ""}>${t}</label>`).join("")}<p class="dim">Arrástrala a donde no te estorbe y estira una esquina para el tamaño. El texto se ajusta solo.</p></fieldset>
<ul class="rjl">${Object.entries(R).map(([k, r]) => `<li id="rj-${k}"><input type="checkbox" data-rjs="${k}" id="c-${k}" ${e.si.includes(k) ? "checked" : ""}><label for="c-${k}" style="margin:0"><b>${r[0]}</b><span class="dim"></span></label><span class="num"></span></li>`).join("")}</ul>
<p class="dim" style="margin-top:14px">Tiempos del parche 7.42 en partidas normales y ranked. En turbo Roshan y Tormentor van más rápido. La hora la manda Dota 2 con su función oficial; no cambia nada del juego. Para ver la ventana flotante, pon el juego en «Ventana sin bordes».</p>`;
    pone();
  }
  async function flota() {
    if (pip) { pip.close(); return; }
    // Una vez se fuerza el tamaño chico; después el navegador recuerda cómo la dejaste.
    let chica = 0; try { chica = localStorage.getItem("dota-pipch"); localStorage.setItem("dota-pipch", 1); } catch (x) {}
    try {
      const w = await documentPictureInPicture.requestWindow({width: 300, height: 56, preferInitialWindowPlacement: !chica});
      w.document.head.insertAdjacentHTML("beforeend", "<title>Relojes</title><style>html,body{height:100%;overflow:hidden}body{margin:0;padding:.55em .8em;box-sizing:border-box;background:#1a1024;color:#f3eaf6;font:600 16px system-ui}h1{font-size:2em;line-height:1.1;margin:0 0 .2em;color:#f3b83f}p{display:flex;justify-content:space-between;gap:.6em;margin:0;padding:.22em 0;border-top:1px solid #4a3a58;white-space:nowrap}p span{overflow:hidden;text-overflow:ellipsis}b{font-variant-numeric:tabular-nums}.ya{color:#f3b83f}.re{background:#22372f;border-left:3px solid #8fd6b4;padding:.35em .6em;margin-top:.4em;line-height:1.25;white-space:normal}.re.ojo{background:#44241f;border-color:#ff9d80}.re.oro{background:#3a2c12;border-color:#f3b83f}.mini .re{margin:0;flex:1;min-width:0;font-size:.85em}.co{background:#33203f;border-left:3px solid #f3b83f;padding:.4em .6em;margin-top:.4em}.co.una{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}body.mini{display:flex;align-items:center;gap:.7em;padding:.2em .7em}.mini h1{font-size:1.35em;margin:0}.mini p{border:0;padding:0;flex:1;min-width:0}.mini .co{margin:0;flex:1;min-width:0;padding:.2em .5em}.mini p+.co,.mini p+p{display:none}.co button{font:600 .9em system-ui;margin-top:.4em;padding:.3em .8em;border:0;border-radius:.4em;background:#f3b83f;color:#1a1024;cursor:pointer}</style>");
      pip = w; w.document.addEventListener("pointerdown", x => { if (x.target.closest("[data-arma]")) window.arma?.compro(); }); w.addEventListener("resize", pone); window.idioma?.mira(w.document); w.addEventListener("pagehide", () => { pip = null; if (view === "relojes") pinta(); }); pone(); if (view === "relojes") pinta();
    } catch (x) { pip = null; }
  }
  document.addEventListener("click", ev => {
    const k = ev.target.closest?.("button[data-rj]")?.dataset.rj; if (!k) return;
    if (k === "ya") { Object.assign(e, {t0: Date.now(), pausa: null, rosh: [], torm: 0}); dichos.clear(); habla("Empezó la partida"); }
    if (k === "pausa") { if (e.pausa) { e.t0 += Date.now() - e.pausa; e.pausa = null; } else e.pausa = Date.now(); }
    if (k === "cero") Object.assign(e, {t0: 0, pausa: null, rosh: [], torm: 0});
    if (k === "5" || k === "-5") e.t0 = Math.min(e.t0 - k * 1000, e.pausa || Date.now());
    if (k === "rosh") e.rosh.push(ahora());
    if (k === "torm") e.torm = ahora();
    if (k === "oye") return habla(frases(["Runa de poder"], e.antes));
    if (k === "flota") return flota();
    guarda(); pinta(); $("view").querySelector(`[data-rj="${k === "ya" ? "pausa" : k === "cero" ? "ya" : k}"]`)?.focus();
  });
  document.addEventListener("change", ev => {
    const k = ev.target.dataset?.rjs, vv = ev.target.dataset?.rjv;
    if (vv) { e[vv] = ev.target.checked ? 1 : 0; guarda(); pone(); }
    if (k) { e.si = ev.target.checked ? [...e.si, k] : e.si.filter(x => x !== k); guarda(); pone(); }
    if (ev.target.form?.id === "rjf" && ev.target.name !== "t") { e.antes = +ev.target.form.elements.antes.value; e.son = ev.target.form.elements.son.value; guarda(); pone(); if (ev.target.name === "son") habla("Así suena el aviso"); }
  });
  document.addEventListener("submit", ev => {
    if (ev.target.id !== "rjf") return;
    ev.preventDefault();
    const m = /^(\d{1,3}):([0-5]\d)$/.exec(ev.target.elements.t.value.trim()); if (!m) return ev.target.elements.t.focus();
    const s = m[1] * 60 + +m[2]; e.t0 = Date.now() - s * 1000; e.pausa = null; e.rosh = e.rosh.filter(x => x <= s); if (e.torm > s) e.torm = 0;
    dichos.clear(); guarda(); pinta();
  });
  // La hora de verdad, cuando Dota la manda. «nueva» es que empezó otra partida.
  function pon(c, pausa, nueva) {
    const t0 = Date.now() - c * 1000 - 500, antes = !!e.t0;
    if (nueva) { e.rosh = []; e.torm = 0; dichos.clear(); }
    if (nueva || pausa || e.pausa || Math.abs(e.t0 - t0) > 1500) { e.t0 = t0; const p = pausa ? Date.now() : null, cambia = !!e.pausa !== !!p; e.pausa = p; guarda(); if (view === "relojes" && (nueva || cambia || !antes)) pinta(); }
  }
  // Lo que manda Dota en tu partida: s (1 eligiendo, 2 jugando, 3 terminó, 0 en el menú), m partida, c reloj, p pausa, i objetos.
  function dota(d) {
    if (d.otra) return; if (d.ap) enApp = Date.now(); if (d.s !== 2) { const x = vino; vino = 0; reg = 0; if (d.s === 3 || d.s === 1) fin(); else if (x) setTimeout(() => { if (!solo()) fin(); }, 9e4); if (view === "relojes" && x) pinta(); return; }
    const antes = solo(), nueva = !e.t0 || !!d.m && d.m !== part; vino = Date.now(); part = d.m || part; if (nueva && e.son === "voz") window.voz?.prepara([...e.si.filter(k => k !== "rosh").flatMap(k => frases([R[k][0]], e.antes)), ...frases(["Lotos", "Roshan puede volver"], e.antes), ...e.si.filter(k => k !== "rosh").map(k => tra(R[k][0]))]); pon(d.c, d.p, nueva);
    // Si el Aegis aparece en tus objetos, acaba de caer Roshan.
    const ae = Array.isArray(d.i) && d.i.includes("aegis"); if (ae && !reg && d.c - (e.rosh.at(-1) ?? -999) > 330) { e.rosh.push(d.c); guarda(); } reg = ae ? 1 : 0;
    if (nueva && avis !== part) { avis = part; const u = !e.ya1; e.ya1 = 1; guarda(); if (toca()) habla(u ? "Reloj listo. Te aviso las runas con la voz. Se apaga en Relojes" : "Reloj listo"); }
    if (view === "relojes" && !antes) pinta();
  }
  const fin = () => { if (!e.t0) return; Object.assign(e, {t0: 0, pausa: null, rosh: [], torm: 0}); guarda(); if (view === "relojes") pinta(); };
  window.relojes = {frases, nombres: () => Object.values(R).map(r => r[0]), tra, pon, fin, dota, solo, ahora, mmss, hay: () => !!e.t0, id: () => e.t0 ? Math.round(e.t0 / 6e5) : 0, empieza() { Object.assign(e, {t0: Date.now(), pausa: null, rosh: [], torm: 0}); dichos.clear(); habla("Empezó la partida"); guarda(); if (view === "relojes") pinta(); }, flota, habla, flotando: () => !!pip, puede: () => !!window.documentPictureInPicture,
    // Una línea para las tarjetas de la app: el tiempo y lo próximo que sale.
    linea() { if (!e.t0 || e.pausa) return ""; const t = ahora(), p = proximos(t).filter(p => e.si.includes(p.k) && p.x !== null).sort((a, b) => a.x - b.x)[0], n = p && (window.idioma?.di(p.r[0]) ?? p.r[0]); return mmss(t) + (p ? `   ${n} ${mmss(Math.ceil(p.x - t))}` : ""); }};
  const dibuja0 = draw;
  draw = function () {
    dibuja0();
    if (view !== "relojes") return;
    $("range").hidden = true; $("note").innerHTML = "";
    if (!$("rjh")) pinta();
  };
  // En un «worker» el reloj no se duerme aunque la pestaña quede detrás del juego.
  try { const w = new Worker(URL.createObjectURL(new Blob(["setInterval(()=>postMessage(0),500)"]))); w.onmessage = tic; } catch (x) { setInterval(tic, 500); }
  APP?.postMessage("voz:" + (e.son === "nada" ? 0 : 1));
  if (data) draw();
})();
