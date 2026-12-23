// Filtro de malas palabras, chat pegado a la derecha y tele con jugadas de The International.
document.head.insertAdjacentHTML("beforeend", `<style>
.cabeza{display:flex;flex-wrap:wrap;gap:0 32px;align-items:center;margin-bottom:10px}
.cabeza #hero{flex:1 1 560px;min-width:0;margin-bottom:16px}
#tele{flex:0 1 480px;min-width:0;margin-bottom:16px}
#tele h2{font-size:28px;margin:0 0 8px}
#tele iframe{display:block;width:100%;aspect-ratio:16/9;border:0;border-radius:14px;background:#000}
#tele .bar{margin:10px 0 0;align-items:center}
@media(min-width:1240px){
body{max-width:none;grid-template-columns:minmax(0,1fr) 380px;gap:0 24px;padding:0 0 0 24px}
#col{padding:14px 10px 28px 0}
.deck{grid-template-columns:repeat(5,minmax(0,1fr))}
}
@media(max-width:700px){.cabeza #hero,#tele{flex:1 1 100%}}
</style>`);

// Malas palabras. «Exactas» tapa solo esa palabra; «raíces» tapa todo lo que empiece así.
const EXACTAS = "puta puto putas putos putita putito putazo culo culos culito verga vergas coño coños mierda mierdas carajo joder jodete jodido jodida pija pijas marica maricas maricon maricona maricones hdp ptm ctm csm singa singar singao singado singada pinga pingas huevon huevona guevon guevona cagada cagon cagona zorra zorras perra perras fuck shit bitch bitches dick dicks pussy cunt cunts ass asses whore whores slut sluts fag fags stfu fuk reputa reputo".split(" ");
const RAICES = "pingon pinguer empinga comepinga chinga chingu chingo chingad pendej cabron culer culiad mamaguev mamahuev mamabicho mamapinga malparid gonorrea hijueput hijoeput hijoput hijaput jueput conchatumadre conchetumare conchadetumadre cojon encojon encabron putamadre pajer fuck motherfuck shitt bullshit asshole nigger nigga faggot".split(" ");
const llano = s => s.toLowerCase().replace(/ñ/g, "\u0001").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\u0001/g, "ñ")
  .replace(/0/g, "o").replace(/[1!|]/g, "i").replace(/3/g, "e").replace(/[4@]/g, "a").replace(/[5$]/g, "s").replace(/7/g, "t").replace(/[^a-zñ]/g, "").replace(/(.)\1+/g, "$1");
const exactas = new Set(EXACTAS.map(llano).filter(x => x !== "as")), raices = RAICES.map(llano);
const mala = w => { const x = llano(w); return x.length > 2 && (exactas.has(x) || raices.some(r => x.startsWith(r))); };
function censor(t) {
  return String(t).split(/(https?:\/\/\S+)/).map((p, i) => i % 2 ? p : p
    .replace(/(?<![\p{L}\p{N}])[\p{L}\p{N}@$!](?:[ ._*-]{1,2}[\p{L}\p{N}@$!]){2,}(?![\p{L}\p{N}])/gu, w => mala(w) ? w.replace(/\S/g, "*") : w)
    .replace(/[\p{L}\p{N}@$!|][\p{L}\p{M}\p{N}@$!|]*(?:[._*-]+[\p{L}\p{N}@$!|]+)*/gu, w => mala(w) ? w.replace(/[^!]+|!(?!$)/g, x => "*".repeat([...x].length)) : w.replace(/[^._*-]+/g, x => mala(x) ? "*".repeat([...x].length) : x))).join("");
}
{
  const limpia = cleanMsg, entra = enter, toma = take;
  cleanMsg = function (m) { const r = limpia(m); return r && {...r, t: censor(r.t), n: censor(r.n)}; };
  enter = function (n) { return entra(censor(n)); };
  take = function (o) {
    if (!o || typeof o !== "object") return 0;
    return toma(Object.fromEntries(Object.entries(o).map(([k, e]) => [k, e && typeof e.v === "string" && /^[pg]:/.test(k) ? {...e, v: censor(e.v)} : e])));
  };
  // Antes de enviar, para que ya salga tapada hacia los demás.
  document.addEventListener("submit", e => { if (e.target.id === "say") $("txt").value = censor($("txt").value); }, true);
  chat = chat.map(m => ({...m, t: censor(m.t), n: censor(m.n)}));
  keep(HKEY, {key: cfg.key || OPEN, chat});
  drawLog();
}

// Tele: videos de YouTube con su reproductor normal, sin sonido hasta que se active.
const VIDEOS = ["oTQeAywg_3I", "90atFXMqUB4", "dh1-sCIzFCc"];
{
  const caja = document.createElement("div"), hero = $("hero");
  caja.className = "cabeza";
  hero.replaceWith(caja);
  caja.append(hero);
  caja.insertAdjacentHTML("beforeend", '<section id="tele" aria-label="Jugadas de The International"></section>');
  let on = innerWidth >= 1240;
  try { const v = localStorage.getItem("dota-tele"); if (v) on = v === "si"; } catch (e) {}
  const pinta = () => {
    $("tele").innerHTML = on ? `<h2>Jugadas de The International</h2><iframe title="Jugadas épicas de The International" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube-nocookie.com/embed/${VIDEOS[0]}?autoplay=1&mute=1&loop=1&playsinline=1&rel=0&enablejsapi=1&playlist=${VIDEOS.slice(1).concat(VIDEOS[0]).join(",")}"></iframe><div class="bar"><button data-tele="no">Apagar la tele</button><span class="dim">El sonido se activa en el video.</span></div>`
      : '<button data-tele="si">Ver jugadas de The International</button>';
  };
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-tele]");
    if (!b) return;
    on = b.dataset.tele === "si";
    try { localStorage.setItem("dota-tele", b.dataset.tele); } catch (x) {}
    pinta();
  });
  pinta();
  const pintaTodo = draw;
  draw = function () {
    pintaTodo();
    const fuera = view !== "rank", f = $("tele").querySelector("iframe");
    if (caja.hidden !== fuera) { caja.hidden = fuera; f?.contentWindow?.postMessage(JSON.stringify({event: "command", func: fuera ? "pauseVideo" : "playVideo", args: []}), "*"); }
  };
}
if (data) draw();
