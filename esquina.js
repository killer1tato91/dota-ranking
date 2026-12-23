// Chat en la esquina: una barra que se abre y se cierra, con aviso de mensajes sin leer.
delete VIEWS.chat;
document.head.insertAdjacentHTML("beforeend", `<style>
body{padding-bottom:70px}
body #col #sala.esq{display:block;position:fixed;right:0;bottom:0;z-index:20;width:min(380px,100vw);max-width:none;margin:0;padding:0;background:#331a3c;border:1px solid var(--line);border-right:0;border-bottom:0;border-radius:16px 0 0 0;box-shadow:0 0 30px rgba(0,0,0,.55)}
#sala.esq .wa{height:min(68vh,560px);border:0;border-radius:15px 0 0 0}
#sala.esq .wa header{cursor:pointer}
#sala.esq>p{margin:0;padding:6px 12px}
#sala.esq #smsg:empty{display:none}
#sala.min{width:min(290px,100vw)!important}
#sala.min .wa{height:auto}
#sala.min .av{width:34px;height:34px;font-size:17px}
#sala.min #log,#sala.min #emo,#sala.min .send,#sala.min #enter,#sala.min>p,#sala.min [data-von]:not(#vox *),#sala.min [data-inv]{display:none}
.sinleer{background:var(--gold);color:var(--ink);font-weight:700;border-radius:14px;min-width:28px;padding:2px 8px;text-align:center}
#abre svg{width:22px;height:22px;transition:transform .2s;display:block;margin:auto}
#sala:not(.min) #abre svg{transform:rotate(180deg)}
@media(min-width:1240px){body{grid-template-columns:minmax(0,1fr) 320px}}
</style>`);
{
  const s = $("sala");
  let visto = readJson("dota-visto", 0), min = readJson("dota-chat-abierto", 0) !== 1;
  s.classList.add("esq");
  const cuenta = () => {
    if (!min) { visto = Math.max(visto, chat.at(-1)?.at || 0); keep("dota-visto", visto); }
    const n = chat.filter(m => m.at > visto && m.n !== cfg.name).length, c = s.querySelector(".sinleer");
    if (c) { c.hidden = !n; c.textContent = n > 99 ? "99+" : n; c.setAttribute("aria-label", n + " mensajes sin leer"); }
  };
  const pon = () => {
    s.classList.toggle("min", min);
    const b = $("abre");
    if (b) { b.setAttribute("aria-expanded", !min); b.setAttribute("aria-label", min ? "Abrir el chat" : "Minimizar el chat"); }
    cuenta();
  };
  const salaAntes = drawSala, logAntes = drawLog;
  drawSala = function () {
    salaAntes();
    s.querySelector(".wa header").insertAdjacentHTML("beforeend", '<span class="sinleer" hidden></span><button class="ic" id="abre"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15L12 8L19 15" fill="none" stroke="currentColor" stroke-width="3"/></svg></button>');
    pon();
  };
  drawLog = function () { logAntes(); cuenta(); };
  document.addEventListener("click", e => {
    const h = e.target.closest("#sala .wa header"), b = e.target.closest("button");
    if (!h || (b && b.id !== "abre")) return;
    min = !min; keep("dota-chat-abierto", min ? 0 : 1); pon();
    if (!min) { $("log").scrollTop = $("log").scrollHeight; if (matchMedia("(hover:hover)").matches) $("txt")?.focus(); } else $("abre").focus();
  });
  drawSala();
}
if (data) draw();
