// Tamaños compactos y listas largas por partes.
document.head.insertAdjacentHTML("beforeend", `<style>
body{font-size:16px}
h1{font-size:30px}h2{font-size:24px;margin:22px 0 8px}
.dim,th{font-size:14px}
.top{padding-top:8px}
main{padding-top:10px;padding-bottom:30px}
button,input,select{font-size:15px}
button{padding:6px 12px;border-radius:9px}
#tabs button{padding:6px 11px}
.bar{gap:6px;margin:10px 0}.tools .bar{margin:8px 0 0}
#hero{margin-bottom:6px}.cabeza{margin-bottom:0}.cabeza #hero{margin-bottom:6px}
.slide{grid-template-columns:168px minmax(0,1fr);gap:22px}
.pic{padding:7px;border-radius:12px;margin:8px 4px;font-size:14px}.pic b{font-size:20px;margin-top:5px}
.slide h2{font-size:clamp(24px,2.7vw,40px);margin-bottom:8px}
.slide p{font-size:17px;margin-bottom:8px}
.go2{padding:6px 14px}.tv{margin-top:8px;gap:6px}.slide .tv p{font-size:14px}
.ctl{margin-top:4px}
.n{padding:7px 0}.n b{font-size:16px;margin-bottom:2px}
.deck{gap:10px}
.c{padding:6px;border-radius:11px}
.face{height:74px}.face svg{width:50px;height:50px}.face .num{font-size:24px;left:7px;top:3px}.face img{width:28px;height:28px;right:5px;top:5px}
.c .nm{font-size:21px;margin-top:5px}.c .wr{font-size:22px}.c b{font-size:15px}
.c p,.meta,.mov{font-size:14px}.c p{margin:2px 0 4px}
.meta{padding-top:2px}.meta svg{width:16px;height:16px}
.mov svg{width:14px;height:14px;vertical-align:-2px}
.c button{margin-top:6px}
.p{margin-bottom:5px;border-radius:9px}
summary{padding:5px 12px;gap:10px;grid-template-columns:26px 28px 1fr auto}summary .ico{width:28px;height:28px}
.pos{font-size:22px}.name{font-size:17px}.big{font-size:22px}.big:not(:empty)::after{font-size:12px;margin-top:0}
summary .mov{display:inline-block;margin:0 6px 0 10px}
.more{padding:10px 14px}.stats .num{font-size:21px}
.team{padding:11px;border-radius:13px;margin-bottom:12px}.team h3{font-size:23px}.team header{margin-bottom:8px}.empty{min-height:80px;font-size:14px}
.tor{padding:12px;border-radius:13px;margin-bottom:12px}.tor h3{font-size:20px;margin:12px 0 6px}.gan,.res{font-size:25px}
.llave section{flex-basis:190px;gap:8px}.jue{padding:5px 9px}
td,th{padding:5px 0}
.esc{--w:min(760px,calc(100vw - 72px),calc(52vh*16/9))}
#mas{display:block;margin:12px auto}
#sala.esq:not(.min) .wa{height:min(62vh,470px)}
#sala .wa header{padding:6px 10px}#sala .wa header b{font-size:19px!important}#who{font-size:14px}
@media(min-width:1240px){body{grid-template-columns:minmax(0,1fr) 270px}.deck{grid-template-columns:repeat(auto-fill,minmax(168px,1fr))}}
@media(max-width:700px){.slide{grid-template-columns:118px minmax(0,1fr);gap:14px}.pic{margin:6px 0;max-width:none}.pic b{font-size:15px}.slide h2{font-size:23px}.slide p{font-size:15px}.pic{font-size:12px}summary .mov{display:block;margin:0}}
@media(max-width:420px){.c .nm{font-size:19px}}@media(min-width:701px){body #col #sala.esq,#sala.esq.min{width:270px!important}#sala.esq:not(.min) .wa{height:min(48vh,380px)}#sala .av{width:32px;height:32px;font-size:16px}#sala .b{font-size:15px}#sala .huge{font-size:26px}#sala .wa header{gap:6px}#sala .ic{width:32px;min-height:32px;font-size:17px}#txt{min-width:0}}#sala .wa header b{white-space:nowrap}#sala:not(.ajustes) #yo>button,#sala:not(.ajustes)>p:has([data-play]){display:none}
@media(pointer:fine){button,input,select{min-height:36px}.ic{width:38px;min-height:38px}}
</style>`);
{
  if (!localStorage.getItem("dota-vista")) mode = "lista"; const CADA = 20;
  let ver = CADA, modoAntes = mode;
  const listaLarga = drawList;
  drawList = function () {
    if (mode !== modoAntes) { modoAntes = mode; ver = CADA; }
    listaLarga();
    // En las cartas, lo que está vacío no ocupa sitio. Se llena en «Ver carta».
    document.querySelectorAll("#list .c .meta").forEach(x => { if (["Sin rol", "Contratos: sin marcar"].includes(x.textContent.trim())) x.hidden = true; });
    if (mode === "grupos") {
      const g = [...document.querySelectorAll("#list .team")], n = ver / 5;
      g.slice(n).forEach(x => { x.hidden = true; });
      return pie(g.length - n, "grupos");
    }
    const l = [...document.querySelectorAll(mode === "lista" ? "#list details.p" : "#list .c")];
    l.slice(ver).forEach(x => { x.hidden = true; });
    if (mode === "cartas") document.querySelectorAll("#list ul.deck").forEach(u => {
      const vacio = [...u.children].every(x => x.hidden);
      u.hidden = vacio;
      if (u.previousElementSibling?.matches("h2")) u.previousElementSibling.hidden = vacio;
    });
    pie(l.length - ver, "jugadores");
  };
  const pie = (faltan, que) => { if (faltan > 0) $("list").insertAdjacentHTML("beforeend", `<button id="mas">Ver más, quedan ${faltan} ${que}</button>`); };
  document.addEventListener("click", e => { if (e.target.dataset?.aj) $("sala").classList.toggle("ajustes"); if (e.target.id === "mas") { ver += CADA; drawList(); } });
}
if (data) draw();
