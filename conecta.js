// Conectar Dota 2 con la página: da el archivo que se pone en la carpeta del juego. Desde ahí Dota manda tu reloj, tu oro y tus objetos.
(() => {
  "use strict";
  if (!window.lobby?.LLEGA || !window.arma) return;
  const EN = !!window.idioma?.en, T = (es, en) => EN ? en : es, mio = () => window.perfil?.mio?.() ? yo?.id || 0 : 0; let ult = null, otra = 0, abierto = false, error = "", bajado = false;
  const cfg = t => `"La Escuadra"\n{\n    "uri"           "https://miescuadra.com/api/gsi"\n    "timeout"       "5.0"\n    "buffer"        "0.5"\n    "throttle"      "8.0"\n    "heartbeat"     "30.0"\n    "data"\n    {\n        "provider"      "1"\n        "map"           "1"\n        "player"        "1"\n        "hero"          "1"\n        "items"         "1"\n    }\n    "auth"\n    {\n        "token"         "${t}"\n    }\n}\n`;
  lobby.LLEGA.dota = d => { ult = Date.now(); otra = d.otra || 0; window.relojes?.dota(d); if (arma.activo()) arma.llega(d); pinta(); };
  const APP = window.chrome?.webview && /LaEscuadraApp/.test(navigator.userAgent) ? window.chrome.webview : null;
  // Con Dota abierto (en el menú avisa cada 5 minutos) la app no debe dormir esta página: si no, no se entera de que empezó la partida. «reloj:» vacío la mantiene despierta dos minutos y no enseña nada.
  if (APP) setInterval(() => { if (ult && Date.now() - ult < 4e5 && !window.relojes?.linea()) APP.postMessage("reloj:"); }, 45e3);
  async function baja(nuevo) {
    error = "";
    try {
      const r = await fetch("/api/gsi" + (nuevo ? "?nuevo=1" : ""), {method: nuevo ? "POST" : "GET"}); if (!r.ok) throw 0; const {token} = await r.json(), a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([cfg(token)], {type: "application/octet-stream"})); a.download = "gamestate_integration_escuadra.cfg"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); bajado = true;
    } catch (x) { error = T("No se pudo crear el archivo. Prueba otra vez en un momento.", "The file could not be created. Try again in a moment."); }
    pinta();
  }
  document.head.insertAdjacentHTML("beforeend", `<style>#gsi{background:var(--panel);border-radius:12px;padding:10px 14px;margin:0 0 16px;max-width:1000px}#gsi summary{all:unset;display:block;cursor:pointer;font-weight:700}#gsi summary:focus-visible{outline:2px solid var(--gold);outline-offset:3px;border-radius:4px}#gsi summary::after{content:"▾";margin-left:8px}#gsi[open] summary::after{content:"▴"}#gsi summary span{font-weight:500;color:var(--dim,#b9a9c4)}#gsi .si{color:#8fdc8a}#gsi ol{margin:10px 0;padding-left:22px;max-width:75ch}#gsi li{margin:0 0 10px}#gsi code{background:#0005;padding:2px 7px;border-radius:5px;overflow-wrap:anywhere}#gsi p{margin:8px 0 0;max-width:75ch}</style>`);
  let html = "";
  function pinta() {
    const a = document.getElementById("rjd") || document.getElementById("arma"); if (!a?.isConnected) return;
    let c = document.getElementById("gsi"); if (!arma.activo() && a.id === "arma") { c?.remove(); return; } if (!c || !c.isConnected) { c = document.createElement("details"); c.id = "gsi"; c.dataset.es = "1"; c.open = abierto; c.addEventListener("toggle", () => { abierto = c.open; }); html = ""; } if (a.nextElementSibling !== c) a.after(c);
    const va = ult && Date.now() - ult < 330000, est = va ? otra ? T("Dota está abierto con otra cuenta de Steam", "Dota is open with another Steam account") : arma.vivo() || window.relojes?.solo() ? T("leyendo tu partida", "reading your match") : T("Dota conectado, esperando partida", "Dota connected, waiting for a match") : T("sin conectar", "not connected");
    const h = `<summary>${T("Conectar con Dota 2", "Connect to Dota 2")}: <span class="${va && !otra ? "si" : ""}">${est}</span></summary>` + (!mio() ? `<p>${T("Primero entra con Steam en Mi perfil.", "First sign in with Steam in My profile.")}</p>` : `
<p>${T("Así la página sabe tu reloj, tu héroe, tu oro y tus objetos. Se hace una sola vez, en la PC donde juegas.", "This way the page knows your clock, hero, gold and items. You do it once, on the PC you play on.")}</p>
${APP ? `<p><button data-gsi="4" class="go2">${T("Conectar Dota 2", "Connect Dota 2")}</button></p>` : `<ol><li><button data-gsi="1" class="go2">${T("Descargar mi archivo", "Download my file")}</button>${bajado ? ` ${T("Descargado.", "Downloaded.")}` : ""}</li>
<li>${T("En Steam: clic derecho en Dota 2, Administrar, Ver archivos locales. Entra en", "In Steam: right-click Dota 2, Manage, Browse local files. Open")} <code>game</code>, <code>dota</code>, <code>cfg</code>.</li>
<li>${T("Ahí crea una carpeta llamada", "There, create a folder named")} <code>gamestate_integration</code> ${T("(si ya existe, usa esa) y pon dentro el archivo, sin cambiarle el nombre.", "(if it already exists, use it) and put the file inside without renaming it.")}</li>
<li>${T("En Steam: clic derecho en Dota 2, Propiedades. En Opciones de lanzamiento agrega", "In Steam: right-click Dota 2, Properties. In Launch options add")} <code>-gamestateintegration</code> <button data-gsi="3">${T("Copiar", "Copy")}</button></li>
<li>${T("Cierra Dota y ábrelo de nuevo, con esta página abierta. Arriba dirá «Dota conectado».", "Close Dota and open it again, with this page open. The line above will say “Dota connected”.")}</li></ol>`}
${error ? `<p role="alert">${error}</p>` : ""}<p class="dim">${T("Es una función oficial de Dota 2. Los rivales los sigues poniendo tú. El archivo es personal: no lo compartas. Si notas que el juego baja de cuadros, quita la opción de lanzamiento.", "It is an official Dota 2 feature. You still enter the enemies yourself. The file is personal: do not share it. If your frame rate drops, remove the launch option.")} <button data-gsi="2">${T("Anular el archivo y bajar otro", "Cancel the file and get a new one")}</button></p>`);
    if (h !== html) c.innerHTML = html = h;
  }
  document.addEventListener("click", ev => { const k = ev.target.closest?.("#gsi button")?.dataset.gsi; if (k === "4") APP?.postMessage("dota"); if (k === "1") baja(); if (k === "2") baja(1); if (k === "3") navigator.clipboard?.writeText("-gamestateintegration").then(() => { ev.target.textContent = T("Copiado", "Copied"); }, () => {}); });
  const draw8 = draw; draw = function () { draw8(); pinta(); }; setInterval(() => { if (!document.hidden) pinta(); }, 1500); if (data) draw();
})();
