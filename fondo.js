// Fondo oscuro animado con el escudo de La Escuadra (dibujo propio).
document.head.insertAdjacentHTML("beforeend", `<style>
:root{--bg:#120b18;--panel:#24162d;--line:#57406a}
#fondo{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none;background:radial-gradient(circle at 50% 45%,#3a1c3f 0,#1d1026 42%,#0d0812 78%)}
#fondo .fesc{position:absolute;left:50%;top:50%;width:min(118vmin,1100px);height:min(118vmin,1100px);margin:calc(min(118vmin,1100px)/-2) 0 0 calc(min(118vmin,1100px)/-2);opacity:.28}#fondo svg{position:absolute;inset:0;width:100%;height:100%;will-change:transform}#fondo .ojo{will-change:opacity}
#fondo canvas{position:absolute;inset:0;width:100%;height:100%}
#fondo .r1{animation:gira 90s steps(1800) infinite}
#fondo .r2{animation:gira 60s steps(1200) infinite reverse}
#fondo .cr,#fondo .ojo{animation:late 6s ease-in-out infinite}
#fondo .ojo{animation:late 6s ease-in-out infinite,brilla 3.5s ease-in-out infinite}
#fondo.quieto *{animation-play-state:paused}
@keyframes gira{to{transform:rotate(360deg)}}
@keyframes late{50%{transform:scale(1.035)}}
@keyframes brilla{0%,100%{opacity:.45}50%{opacity:1}}
</style>`);
{
  const spin = (n, f) => Array.from({length: n}, (_, i) => `<g transform="rotate(${i * 360 / n} 300 300)">${f(i)}</g>`).join("");
  const sword = `<path d="M292 96L300 70L308 96V392H292Z" fill="#8d7aa6"/><path d="M300 70L308 96V392H300Z" fill="#6a5884"/><path d="M256 392H344V408H256Z" fill="#c98f2c"/><path d="M293 408H307V462H293Z" fill="#5a2f4c"/><circle cx="300" cy="472" r="12" fill="#c98f2c"/>`;
  document.body.insertAdjacentHTML("afterbegin", `<div id="fondo" aria-hidden="true"><div class="fesc"><svg viewBox="0 0 600 600" class="r1"><g><circle cx="300" cy="300" r="284" fill="none" stroke="#7d5c8a" stroke-width="3"/>${spin(36, i => `<path d="M300 ${i % 3 ? 20 : 12}V34" stroke="#c98f2c" stroke-width="${i % 3 ? 3 : 6}"/>`)}</g></svg>
<svg viewBox="0 0 600 600" class="r2"><g><circle cx="300" cy="300" r="246" fill="none" stroke="#57406a" stroke-width="2"/>${spin(8, () => `<path d="M300 40L312 54L300 68L288 54Z" fill="#7a3f8c" stroke="#b884c9" stroke-width="3"/>`)}</g></svg>
<svg viewBox="0 0 600 600" class="cr"><g><g transform="rotate(45 300 300) translate(0 28)">${sword}</g><g transform="rotate(-45 300 300) translate(0 28)">${sword}</g>
<path d="M300 150Q360 178 424 180V300Q418 400 300 462Q182 400 176 300V180Q240 178 300 150Z" fill="#c98f2c"/>
<path d="M300 168Q358 194 410 196V300Q402 388 300 444Q198 388 190 300V196Q242 194 300 168Z" fill="#3b1f49"/><path d="M300 168Q358 194 410 196V300Q402 388 300 444Z" fill="#2c1638"/>
<path d="M232 286Q236 214 300 212Q364 214 368 286V366L324 390V324H276V390L232 366Z" fill="#a897bf"/><path d="M300 212Q364 214 368 286V366L324 390V324H300Z" fill="#7f6d99"/>
<path d="M300 212V324" stroke="#3b1f49" stroke-width="6"/><path d="M246 284H292V308H258ZM354 284H308V308H342Z" fill="#160b1e"/>
<path d="M294 212Q292 176 336 168Q322 184 340 196Q318 196 308 212Z" fill="#2f8f83"/></g></svg><svg viewBox="0 0 600 600" class="ojo"><path d="M256 290H286V302H262ZM344 290H314V302H338Z" fill="#ffb52e"/></svg></div><canvas></canvas></div>`);
  const box = $("fondo"), cv = box.querySelector("canvas"), c = cv.getContext("2d");
  let w = 0, h = 0, last = 0, still = false;
  // Llave nueva: quien la tenía quieta de antes empieza otra vez con movimiento, y si la vuelve a dejar quieta se le avisa arriba cómo encenderla.
  const KF = "dota-calma"; try { still = localStorage.getItem(KF) === "1"; localStorage.removeItem("dota-fondo"); } catch (e) {}
  const size = () => { w = cv.width = innerWidth; h = cv.height = innerHeight; };
  size(); addEventListener("resize", size);
  const fresh = y => ({x: Math.random(), y, s: 1 + Math.random() * 2.4, v: .03 + Math.random() * .06, f: Math.random() * 7});
  const sparks = Array.from({length: 46}, () => fresh(Math.random()));
  function frame(t) {
    requestAnimationFrame(frame);
    if (still || document.hidden || window.suave?.pausa || t - last < 32) return;
    const dt = Math.min(.1, (t - last) / 1000);
    last = t;
    c.clearRect(0, 0, w, h);
    sparks.forEach((p, i) => {
      p.y -= p.v * dt;
      if (p.y < -.02) p = sparks[i] = fresh(1.02);
      c.globalAlpha = Math.min(1, p.y * 1.3) * (.45 + .35 * Math.sin(t / 400 + p.f));
      c.fillStyle = i % 4 ? "#ff9a3d" : "#d08cff";
      c.beginPath();
      c.arc((p.x + Math.sin(t / 2600 + p.f) * .015) * w, p.y * h, p.s, 0, 7);
      c.fill();
    });
  }
  requestAnimationFrame(frame);
  $("when").insertAdjacentHTML("afterend", '<p><button id="mueve"></button></p>');
  document.head.insertAdjacentHTML("beforeend", "<style>#calmo{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;margin:0 0 16px;padding:10px 16px;border-radius:4px 14px 14px 4px;border-left:5px solid var(--gold);background:var(--panel)}#calmo[hidden]{display:none}</style>");
  const EN = !!window.idioma?.en, av = document.createElement("div"); av.id = "calmo"; av.dataset.es = "1"; av.setAttribute("role", "status"); av.innerHTML = `<span>${EN ? "The fire and motion are off on this device." : "El fuego y el movimiento están apagados en este equipo."}</span><button>${EN ? "Turn them on" : "Encenderlos"}</button>`; document.querySelector("main").prepend(av); av.querySelector("button").addEventListener("click", () => $("mueve").click());
  const set = () => { av.hidden = !still; box.classList.toggle("quieto", still); document.documentElement.classList.toggle("quieto", still); dispatchEvent(new Event("calma")); $("mueve").textContent = still ? "Animar la página" : "Dejar quieta la página"; };
  $("mueve").addEventListener("click", () => { still = !still; try { still ? localStorage.setItem(KF, "1") : localStorage.removeItem(KF); } catch (e) {} set(); });
  set();
}
