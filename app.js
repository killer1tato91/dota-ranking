// Conecta la app de Windows con tu cuenta (enlace #app=) y la ofrece en Misiones. La app está en la carpeta windows/ del repositorio.
(() => {
  "use strict";
  const EN = !!window.idioma?.en, T = (es, en) => EN ? en : es, BAJA = "https://github.com/killer1tato91/dota-ranking/releases/latest/download/LaEscuadra.exe", PC = /Windows/.test(navigator.userAgent);
  // Dentro de la app de Windows la página es la misma. Solo sobra ofrecer la descarga, y los relojes salen en las tarjetas de la app.
  const W = window.chrome?.webview && /LaEscuadraApp/.test(navigator.userAgent) ? window.chrome.webview : null;
  if (W) try { Object.defineProperty(window, "documentPictureInPicture", {value: undefined, configurable: true}); } catch (e) {}
  // Todos los carteles se cierran con un clic fuera, menos el del cofre, que se abre primero.
  const fuera = (d, e) => { const q = d.getBoundingClientRect(); return e.clientX < q.left || e.clientX > q.right || e.clientY < q.top || e.clientY > q.bottom; }; let bajo = null;
  document.addEventListener("pointerdown", e => { const d = e.target; bajo = d.tagName === "DIALOG" && d.id !== "prm" && fuera(d, e) ? d : null; }, true);
  document.addEventListener("click", e => { const d = e.target; if (d === bajo && d.open && fuera(d, e)) d.close(); });
  let h = /^#app=([0-9a-f]{40})$/.exec(location.hash)?.[1] || ""; if (h) { try { sessionStorage.app = h; } catch (e) {} history.replaceState(null, "", location.pathname); } else try { h = sessionStorage.app || ""; } catch (e) {}
  document.head.insertAdjacentHTML("beforeend", `<style>html{scrollbar-color:#75528c #150d1e}*{scrollbar-width:thin}html{scrollbar-width:auto}#appd{max-width:460px;border:0;border-radius:14px;background:#22162c;color:inherit;padding:22px}#appd::backdrop{background:#000a}#appd h2{margin:0 0 8px;padding-right:44px}#appd .cruz{position:absolute;right:10px;top:10px;width:40px;height:40px;min-height:0;padding:0;border-radius:50%;font-size:24px;line-height:1}#appd code{font:700 26px/1 monospace;letter-spacing:3px;color:var(--gold)}#appd p{margin:0 0 14px}.bajapp{background:var(--panel);border-radius:14px;padding:14px;margin:0 0 20px;max-width:760px}.bajapp p{margin:0 0 10px}.bajapp a.go2{display:inline-block;text-decoration:none}</style>`);
  const fin = () => { h = ""; try { delete sessionStorage.app; } catch (e) {} };
  function pide() {
    const d = document.createElement("dialog"); d.id = "appd"; d.dataset.es = "1"; const yoSi = window.perfil?.mio?.();
    d.innerHTML = `<button class="cruz" data-app="x" aria-label="${T("Cerrar", "Close")}">×</button><h2>${T("Conectar la app de Windows", "Connect the Windows app")}</h2>` + (yoSi ? `<p>${T("La app muestra este código. Conéctala solo si es el mismo:", "The app shows this code. Connect it only if it matches:")}</p><p><code>${h.slice(0, 6).toUpperCase()}</code></p><p><button class="go2" data-app="si">${T("Conectar", "Connect")}</button> <button data-app="no">${T("No fui yo", "It wasn't me")}</button></p>` : `<p>${T("Entra con Steam y vuelves aquí para conectarla.", "Sign in with Steam and you will come back here to connect it.")}</p><p><button class="go2" data-steam="1">${T("Entrar con Steam", "Sign in with Steam")}</button></p>`) + '<p role="status"></p>'; d.addEventListener("close", () => { fin(); d.remove(); });
    document.body.append(d); d.showModal(); const di = x => { d.lastChild.textContent = x; };
    d.addEventListener("click", async e => {
      const q = e.target.dataset?.app; if (q === "x") d.close(); if (q === "no") { fin(); d.close(); } if (q !== "si") return; e.target.disabled = true;
      const r = await fetch("/api/app", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({h})}).catch(() => null); if (!r?.ok) { e.target.disabled = false; return di(T("No se pudo. Prueba otra vez.", "It did not work. Try again.")); }
      fin(); window.bajar?.ya(yo.id); d.querySelector("p:nth-of-type(3)")?.remove(); di(T("Conectada. Ya puedes volver a la app.", "Connected. You can go back to the app.")); setTimeout(() => d.close(), 4000);
    });
  }
  if (h) addEventListener("load", () => setTimeout(pide, 600));
  if (W) {
    // La app se conecta sola con la cuenta que entró aquí.
    W.addEventListener("message", async e => { const x = /^h:([0-9a-f]{40})$/.exec(String(e.data))?.[1]; if (!x) return; const r = await fetch("/api/app", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({h: x})}).catch(() => null); if (r?.ok) window.bajar?.ya(yo.id); });
    setInterval(() => { if (window.perfil?.mio?.()) W.postMessage("enlaza:" + yo.id); }, 6e3);
    setInterval(() => { const l = window.relojes?.linea?.(); if (l) W.postMessage("reloj:" + l); }, 1e3);
    document.addEventListener("click", e => { if (e.target.closest?.("[data-ajap]")) W.postMessage("ajustes"); });
  }
  const aj = () => `<button class="go2" data-ajap="1">${T("Tarjetas encima de Dota 2: tamaño y transparencia", "Cards over Dota 2: size and see-through")}</button>`;
  window.appwin = {BAJA, dentro: !!W, aj, html: () => W ? `<p>${aj()}</p>` : PC ? `<div class="bajapp"><p><b>${T("App para Windows", "Windows app")}</b></p><p>${T("Es esta misma página en su propia ventana, sin abrir el navegador. Arranca con tu PC, te avisa y enseña esto en la esquina, encima de Dota 2.", "This same page in its own window, no browser needed. Starts with your PC, notifies you and shows this in the corner, on top of Dota 2.")}</p><p><a class="go2" href="${BAJA}">${T("Descargar la app", "Download the app")}</a></p><p class="dim">${T("Pesa alrededor de 1 MB. Como es nueva, Windows puede decir «protegió su PC»: pulsa «Más información» y «Ejecutar de todas formas». El código está a la vista en", "About 1 MB. Since it is new, Windows may say it “protected your PC”: press “More info” and “Run anyway”. The code is public on")} <a href="https://github.com/killer1tato91/dota-ranking/tree/main/windows">GitHub</a>.</p></div>` : ""};
})();
