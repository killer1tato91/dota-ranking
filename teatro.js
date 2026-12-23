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
#tabs #tti[aria-expanded=true]{background:var(--gold);color:var(--ink)}
</style>`);
const PELIS = ["oTQeAywg_3I", "3ElXGllTpp0", "90atFXMqUB4", "z_ft6E3zlDs", "bYa1b5PX7W4", "qazccDQdDig", "dh1-sCIzFCc"];
{
  $("tele").innerHTML = "";
  try { localStorage.setItem("dota-tele", "no"); } catch (e) {}
  document.querySelector(".top").insertAdjacentHTML("afterend", `<section id="teatro" aria-label="Jugadas de The International"><div inert><div class="esc"><div class="pan"><div id="peli" style="height:100%"></div><i class="tela i"></i><i class="tela d"></i></div><div class="pie"><button data-peli="1">Otro video</button><button data-telon="1">Cerrar el telón</button></div></div></div></section>`);
  const t = $("teatro");
  let abierta = false, reloj = 0;
  const espera = (f, ms) => { clearTimeout(reloj); reloj = setTimeout(f, ms); };
  const boton = () => {
    let b = $("tti");
    if (!b) { $("tabs").insertAdjacentHTML("beforeend", '<button id="tti" data-telon="1" aria-controls="teatro">The International</button>'); b = $("tti"); }
    b.setAttribute("aria-expanded", abierta);
  };
  // Va en orden y recuerda por dónde iba, así no repite hasta pasarlos todos.
  const pon = () => {
    const i = readJson("dota-peli", 0) % PELIS.length;
    keep("dota-peli", (i + 1) % PELIS.length);
    $("peli").innerHTML = `<iframe title="Jugadas de The International" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube-nocookie.com/embed/${PELIS[i]}?autoplay=1&mute=1&playsinline=1&rel=0"></iframe>`;
  };
  const cambia = () => {
    t.classList.remove("abre");
    if (!abierta) { t.firstElementChild.inert = false; abierta = true; scrollTo({top: 0}); t.classList.add("baja"); espera(() => { t.classList.add("abre"); espera(pon, 1300); }, 900); }
    else { abierta = false; $("peli").innerHTML = ""; t.firstElementChild.inert = true; espera(() => t.classList.remove("baja"), 1200); }
    boton();
  };
  document.addEventListener("click", e => {
    const d = e.target.closest("button")?.dataset;
    if (d?.telon) { const dentro = t.contains(e.target); cambia(); if (dentro) $("tti").focus(); }
    if (d?.peli) { t.classList.remove("abre"); $("peli").innerHTML = ""; espera(() => { t.classList.add("abre"); espera(pon, 1300); }, 1300); }
  });
  const dibujaTeatro = draw;
  draw = function () { dibujaTeatro(); boton(); };
}
if (data) draw();
