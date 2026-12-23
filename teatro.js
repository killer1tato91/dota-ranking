// Teatro: el botón de arriba baja el escenario, se abre la cortina y sale un video distinto cada vez.
document.head.insertAdjacentHTML("beforeend", `<style>
#tele{display:none!important}
#teatro{grid-column:1/-1;display:grid;grid-template-rows:0fr;transition:grid-template-rows .9s cubic-bezier(.3,.9,.4,1)}
#teatro.baja{grid-template-rows:1fr}
#teatro>div{overflow:hidden;min-height:0}
.esc{--w:min(960px,calc(100vw - 72px),calc(62vh*16/9));position:relative;width:calc(var(--w) + 56px);margin:12px auto 0;padding:40px 28px 0;background:#7c1622;border-radius:0 0 14px 14px;overflow:hidden}
.esc::before{content:"";position:absolute;inset:0 0 auto;height:40px;background:radial-gradient(circle at 50% -8px,#c22b3b 0 34px,#7c1622 35px 38px,transparent 39px) 50% 0/64px 40px repeat-x,#4d0c15;border-bottom:3px solid var(--gold)}
.pan{position:relative;aspect-ratio:16/9;background:#000;overflow:hidden}
.pan iframe{display:block;width:100%;height:100%;border:0}
.tela{position:absolute;top:0;bottom:0;width:51%;background:repeating-linear-gradient(90deg,#5f0f19 0 10px,#a32030 18px,#c22b3b 24px,#8a1826 34px,#5f0f19 42px);transition:transform 1.3s ease-in-out}
.tela.i{left:0}.tela.d{right:0}
#teatro.abre .tela.i{transform:translateX(-101%)}#teatro.abre .tela.d{transform:translateX(101%)}
.pie{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;padding:10px 0;background:#4d0c15;margin:0 -28px}
#tabs #tti{border:1px solid var(--gold);color:var(--gold)}
#tti.vivo::before{content:"";display:inline-block;width:10px;height:10px;border-radius:50%;background:#ff4d5e;margin-right:7px}
.pie .dim{margin:0}
#tabs #tti[aria-expanded=true]{background:var(--gold);color:var(--ink)}
</style>`);
// Del más reciente. Cuando el servidor encuentre videos de uno más nuevo, esos los reemplazan solos.
let PELIS = ["NVT-Iu8ZDxA", "KB5aa3yFa3g", "2eI6EBKD9sU", "qabEdFQPNSM", "Wb3mYdWY1N4", "jgEnTdpt5Bo", "KjE5NKmnWxk", "oWBt1Ygt-KM", "E9bJ07FdMio", "Gh8HoRr4Ml0"], ANO_TI = 2026;
{
  $("tele").innerHTML = "";
  try { localStorage.setItem("dota-tele", "no"); } catch (e) {}
  document.querySelector(".top").insertAdjacentHTML("afterend", `<section id="teatro" aria-label="Jugadas de The International"><div inert><div class="esc"><div class="pan"><div id="peli" style="height:100%"></div><i class="tela i"></i><i class="tela d"></i></div><div class="pie"><button data-peli="1">Otro video</button><button data-telon="1">Cerrar el telón</button></div></div></div></section>`);
  const t = $("teatro");
  let abierta = false, reloj = 0, vivo = false, modo = "", canal = readJson("dota-ti-canal", "dota2ti_es");
  const espera = (f, ms) => { clearTimeout(reloj); reloj = setTimeout(f, ms); };
  const boton = () => {
    let b = $("tti");
    if (!b) { $("tabs").insertAdjacentHTML("beforeend", '<button id="tti" data-telon="1" aria-controls="teatro">The International</button>'); b = $("tti"); }
    b.setAttribute("aria-expanded", abierta);
    b.classList.toggle("vivo", vivo);
    const n = vivo ? "The International en vivo" : "The International";
    if (b.textContent !== n) b.textContent = n;
    const p = vivo ? modo === "tv" ? `<button data-tic="${canal === "dota2ti" ? "dota2ti_es" : "dota2ti"}">${canal === "dota2ti" ? "Ver en español" : "Ver en inglés"}</button><button data-tim="pelis">Ver las jugadas</button>` : '<button data-tim="tv">Ver en vivo</button><button data-peli="1">Otro video</button>' : `<p class="dim">Jugadas de ${ANO_TI}</p><button data-peli="1">Otro video</button>`;
    const h = p + '<button data-telon="1">Cerrar el telón</button>', pie = t.querySelector(".pie");
    if (pie.dataset.h !== h) { pie.innerHTML = h; pie.dataset.h = h; }
  };
  // Va en orden y recuerda por dónde iba, así no repite hasta pasarlos todos.
  const pon = () => {
    if (modo === "tv") { $("peli").innerHTML = `<iframe title="The International en vivo" allow="autoplay; fullscreen" allowfullscreen src="https://player.twitch.tv/?channel=${canal}&parent=${encodeURIComponent(location.hostname)}&autoplay=true&muted=true"></iframe>`; return; }
    const i = readJson("dota-peli-" + ANO_TI, 0) % PELIS.length;
    keep("dota-peli-" + ANO_TI, (i + 1) % PELIS.length);
    $("peli").innerHTML = `<iframe title="Jugadas de The International" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube-nocookie.com/embed/${PELIS[i]}?autoplay=1&mute=1&playsinline=1&rel=0"></iframe>`;
  };
  const cambia = () => {
    t.classList.remove("abre");
    if (!abierta) { modo = vivo ? "tv" : "pelis"; t.firstElementChild.inert = false; abierta = true; scrollTo({top: 0}); t.classList.add("baja"); espera(() => { t.classList.add("abre"); espera(pon, 1300); }, 900); }
    else { abierta = false; $("peli").innerHTML = ""; t.firstElementChild.inert = true; espera(() => t.classList.remove("baja"), 1200); }
    boton();
  };
  document.addEventListener("click", e => {
    const d = e.target.closest("button")?.dataset;
    if (d?.telon) { const dentro = t.contains(e.target); cambia(); if (dentro) $("tti").focus(); }
    if (d?.tic) { canal = d.tic; keep("dota-ti-canal", canal); }
    if (d?.tim) modo = d.tim;
    if (d?.peli || d?.tic || d?.tim) { boton(); t.classList.remove("abre"); $("peli").innerHTML = ""; espera(() => { t.classList.add("abre"); espera(pon, 1300); }, 1300); }
  });
  // OpenDota no siempre le contesta al servidor. Entonces mira este navegador, como mucho cada 10 minutos.
  const TI = /^The International 20\d\d$/;
  const yoMiro = async () => {
    const g = readJson("dota-ti", {}), a = Date.now() / 1000;
    if (a - g.at < 600) return g.v === true;
    let v = false; const ligas = g.l || {};
    try {
      const [viva, hechas] = await Promise.all(["live", "proMatches"].map(p => get(p, 0)));
      const ids = [...new Set(viva.filter(m => m.league_id > 0 && m.last_update_time > a - 1800).map(m => m.league_id))];
      for (const id of ids.filter(i => !(i in ligas)).slice(0, 3)) ligas[id] = String((await get("leagues/" + id, 0)).name || "").slice(0, 80);
      v = ids.some(i => TI.test(ligas[i])) || hechas.some(m => TI.test(m.league_name) && m.start_time + m.duration > a - 10800);
    } catch (e) {}
    keep("dota-ti", {at: a, v, l: Object.fromEntries(Object.entries(ligas).slice(-60))});
    return v;
  };
  // El servidor avisa cuando hay partidas del torneo. Mientras tanto salen las jugadas del último.
  const consulta = async () => {
    if (document.hidden) return;
    try {
      const r = await fetch("https://miescuadra.com/api/international", {signal: AbortSignal.timeout(20000)}), d = await r.json();
      if (!r.ok) return;
      vivo = d.vivo === true || await yoMiro();
      const v = (Array.isArray(d.videos) ? d.videos : []).map(x => x?.[0]).filter(x => /^[\w-]{11}$/.test(x));
      if (Number.isInteger(d.ano) && d.ano > ANO_TI && v.length > 2) { ANO_TI = d.ano; PELIS = v; }
      boton();
    } catch (e) {}
  };
  consulta(); setInterval(consulta, 10 * 60e3);
  const dibujaTeatro = draw;
  draw = function () { dibujaTeatro(); boton(); };
}
if (data) draw();
