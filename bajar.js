// Descargar la app de Windows: su sección, el aviso de arriba, la noticia fija del Diario y el botón de la esquina.
// Quien ya la conectó no vuelve a ver nada de eso; la sección queda en «Más».
(() => {
  "use strict";
  if (!window.appwin) return;
  VIEWS.app = window.idioma?.en ? "PC app" : "App para PC";
  const EN = !!window.idioma?.en, T = (es, en) => EN ? en : es, PC = /Windows/.test(navigator.userAgent), BAJA = window.appwin.BAJA, K = "dota-appno", MIA = "dota-app", DIA = 864e5;
  const lee = k => { try { return localStorage[k] || ""; } catch (e) { return ""; } }, deja = (k, v) => { try { localStorage[k] = v; } catch (e) {} };
  document.head.insertAdjacentHTML("beforeend", `<style>
.avapp{border-radius:4px 14px 14px 4px;border-left:7px solid #ff5a3c;background:linear-gradient(100deg,#6a1f22,#2a1430 78%);padding:14px 18px;margin:0 0 18px;max-width:1000px;display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px}.avapp div{flex:1 1 300px}.avapp b{display:block;font:700 24px/1.15 Grenze,Georgia,serif}.avapp p{margin:4px 0 0}.avapp a.go2,#papp a.go2,#appe a{text-decoration:none}.avapp .bar{margin:0}
#appe{position:fixed;left:14px;bottom:14px;z-index:24;display:flex;align-items:stretch;border-radius:12px;overflow:hidden;box-shadow:0 8px 26px #000a;background:var(--gold)}#appe[hidden]{display:none}#appe a{color:var(--ink);font-weight:700;padding:10px 14px;display:flex;align-items:center;gap:8px}#appe button{border:0;border-radius:0;background:#0002;color:var(--ink);min-height:0;padding:0 12px;font-size:20px}
body:has(#appe:not([hidden])) #avi{bottom:74px}body:has(#nueva) #appe{bottom:84px}
#papp{max-width:760px}#papp ol{padding-left:22px}#papp li{margin:0 0 8px}
</style>`);
  const tiene = () => window.appwin.dentro || !!window.canjes?.app?.() || lee(MIA) === String(window.perfil?.mio?.() ? yo.id : "x"), callado = () => Date.now() - +lee(K) < 7 * DIA;
  const boton = t => `<a class="go2" data-bajapp="1" href="${BAJA}">${t}</a>`;
  const nota = cierra => `<div class="avapp" data-es="1"><div><b>${T("Aviso: instala la app y gana 10 ESCUDO", "Notice: install the app and earn 10 ESCUDO")}</b><p>${PC ? T("Descárgala, ábrela y conéctala con tu cuenta. Se paga una vez.", "Download it, open it and connect it to your account. Paid once.") : T("Es para PC con Windows. Abre miescuadra.com en tu PC para descargarla.", "It is for Windows PCs. Open miescuadra.com on your PC to download it.")}</p></div><div class="bar" style="flex:0 0 auto">${PC ? boton(T("Descargar la app", "Download the app")) : ""}<button data-v="app">${T("Qué hace", "What it does")}</button>${cierra ? `<button data-appno="1">${T("Ahora no", "Not now")}</button>` : ""}</div></div>`;
  const esq = document.createElement("div"); esq.id = "appe"; esq.dataset.es = "1"; esq.hidden = true;
  esq.innerHTML = `<a data-bajapp="1" href="${BAJA}">${T("Descargar la app, +10 ESCUDO", "Get the app, +10 ESCUDO")}</a><button data-appno="1" aria-label="${T("Quitar este botón", "Hide this button")}">×</button>`; document.body.append(esq);
  const arriba = document.createElement("div"); arriba.hidden = true; arriba.innerHTML = nota(1); ($("nuevo") || $("hero")).before(arriba);
  function seccion() {
    const si = tiene(); return `<div id="papp" data-es="1"><h2>${T("La Escuadra en tu PC", "La Escuadra on your PC")}</h2>${si ? `<p><b>${T("Ya la tienes conectada a tu cuenta.", "It is already connected to your account.")}</b></p>` : `<p>${T("La primera vez que la conectas ganas 10 ESCUDO. Se pagan en la próxima vuelta del servidor.", "The first time you connect it you earn 10 ESCUDO, paid in the server's next round.")}</p>`}<ul><li>${T("Es esta misma página, completa, en su propia ventana. No hace falta abrir el navegador.", "It is this same page, complete, in its own window. No need to open the browser.")}</li><li>${T("Arranca con Windows y te avisa aunque la cierres.", "Starts with Windows and notifies you even if you close it.")}</li><li>${T("Mientras juegas, enseña en la esquina a cuántas victorias estás de pasar a alguien y cómo van tus contratos.", "While you play, the corner shows how many wins you need to pass someone and how your contracts are going.")}</li><li>${T("Avisa de runas, loto y recomienda objetos si lo activas.", "Reminds you of runes and lotus, and suggests items if you turn it on.")}</li></ul>
${window.appwin.dentro ? `<p>${window.appwin.aj()}</p><p class="dim">${T("Con los relojes en marcha, la próxima runa también sale encima del juego.", "With the timers running, the next rune also shows over the game.")}</p></div>` : `<div class="bar">${boton(si ? T("Descargarla otra vez", "Download it again") : T("Descargar para Windows", "Download for Windows"))}</div><h2>${T("Cómo se instala", "How to install it")}</h2><ol><li>${T("Abre el archivo LaEscuadra.exe que se descargó. Pesa alrededor de 1 MB.", "Open the downloaded LaEscuadra.exe file. It is about 1 MB.")}</li><li>${T("Como es nueva, Windows puede mostrar un aviso azul. Si la bajaste de aquí, pulsa «Más información» y «Ejecutar de todas formas».", "Because it is new, Windows may show a blue notice. If you got it from here, press “More info” and “Run anyway”.")}</li><li>${T("La app abre esta página. Entra con Steam ahí dentro y se conecta sola.", "The app opens this page. Sign in with Steam there and it connects by itself.")}</li><li>${T("En Dota 2, pon la pantalla en «Ventana sin bordes» para ver los avisos encima del juego.", "In Dota 2, set the display to “Borderless Window” to see the notices over the game.")}</li></ol><p class="dim">${T("Nunca pide tu contraseña y no toca los archivos del juego. Para quitarla, usa «Quitar» en su menú.", "It never asks for your password and does not touch the game files. To remove it, use “Remove” in its menu.")}</p></div>`}`;
  }
  function pinta() {
    const si = tiene(); esq.hidden = si || !PC || callado(); arriba.hidden = si || view !== "rank" || callado() || !window.perfil?.mio?.();
    if (view === "news" && !si && !$("view").querySelector(".avapp")) $("view").insertAdjacentHTML("afterbegin", nota(0)); if (si) $("view").querySelector(".avapp")?.remove();
    if (view === "app") { $("range").hidden = true; const h = seccion(); if ($("view").dataset.app !== h || !$("papp")) { $("view").innerHTML = h; $("view").dataset.app = h; } }
  }
  const draw0 = draw; draw = function () { draw0(); pinta(); };
  document.addEventListener("click", e => { if (e.target.closest?.("[data-appno]")) { deja(K, Date.now()); pinta(); } });
  window.bajar = {pinta, ya: id => { deja(MIA, String(id)); pinta(); }};
  setInterval(pinta, 8e3); if (data) draw();
})();
