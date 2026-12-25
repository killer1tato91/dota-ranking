// Conecta la app de Windows con tu cuenta (enlace #app=) y la ofrece en Misiones. La app está en la carpeta windows/ del repositorio.
(() => {
  "use strict";
  const EN = !!window.idioma?.en, T = (es, en) => EN ? en : es, BAJA = "/api/app/exe", PC = /Windows/.test(navigator.userAgent);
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
  // Versión nueva de la app: se avisa dentro. Desde la 8 pide permiso, baja con su barra y espera a que pulses Reiniciar. La 5, la 6 y la 7 se cambian solas; la 4 la descarga y hay que abrirla.
  if (W) {
    const mia = +(/LaEscuadraApp\/(\d+)/.exec(navigator.userAgent)?.[1] || 0), sola = mia >= 5; let caja = null, luego = 0;
    document.head.insertAdjacentHTML("beforeend", `<style>#actu{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:80;width:min(620px,calc(100vw - 28px));background:linear-gradient(100deg,#6a4410,#2a1430 75%);border-left:7px solid var(--gold);border-radius:4px 16px 16px 4px;padding:14px 18px;box-shadow:0 18px 60px #000d;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;animation:acae .5s cubic-bezier(.2,1.3,.4,1)}#actu div{flex:1 1 280px}#actu b{display:block;font:700 23px/1.1 Grenze,Georgia,serif}#actu p{margin:4px 0 0}#actu progress{width:calc(100% - 64px);height:14px;vertical-align:middle;accent-color:var(--gold)}@keyframes acae{from{transform:translate(-50%,-130%)}}</style>`);
    const pinta = (t, p, b) => { if (!caja) { caja = document.createElement("div"); caja.id = "actu"; caja.dataset.es = "1"; caja.setAttribute("role", "status"); document.body.append(caja); } caja.innerHTML = `<div><b>${t}</b><p>${p}</p></div>${b ? `<span class="bar" style="margin:0">${b}</span>` : ""}`; };
    const mira = async () => {
      if (caja || Date.now() < luego) return; const r = await fetch("/api/app?v=1", {cache: "no-store"}).then(x => x.ok ? x.json() : null).catch(() => null); if (!r || !(r.ver > mia)) return;
      const n = document.createElement("i"); n.textContent = r.nuevo?.[EN ? 1 : 0] || ""; pinta(T("Hay una actualización de la app", "There is an app update"), n.innerHTML, `<button class="go2" data-act="si">${T("Descargar", "Download")}</button><button data-act="no">${T("Luego", "Later")}</button>`);
    };
    document.addEventListener("click", e => {
      const q = e.target.dataset?.act; if (!q) return; if (q === "ya") { pinta(T("Reiniciando…", "Restarting…"), T("Se cierra y vuelve a abrirse sola.", "It closes and opens again by itself.")); return W.postMessage("reinicia"); } if (q === "no") { luego = Date.now() + 6 * 36e5; caja.remove(); caja = null; return; }
      if (sola) { pinta(T("Descargando la actualización", "Downloading the update"), '<progress max="100" value="0"></progress> <span id="actp">0 %</span>'); W.postMessage("actualiza"); } else { location.href = BAJA; pinta(T("Descargando", "Downloading"), T("Cuando termine, abre LaEscuadra.exe. Cierra esta versión y ocupa su lugar.", "When it finishes, open LaEscuadra.exe. It closes this version and takes its place."), `<button data-act="no">${T("Entendido", "Got it")}</button>`); }
    });
    W.addEventListener("message", e => {
      const m = /^act:(\d{1,3}|no|listo)$/.exec(String(e.data))?.[1]; if (!m || !caja) return;
      if (m === "listo") return pinta(T("Actualización lista", "Update ready"), T("Reinicia la app para usarla. Tarda unos segundos.", "Restart the app to use it. It takes a few seconds."), `<button class="go2" data-act="ya">${T("Reiniciar", "Restart")}</button><button data-act="no">${T("Luego", "Later")}</button>`);
      if (m === "no") return pinta(T("No se pudo actualizar sola", "It could not update by itself"), T("Descárgala y ábrela: ocupa el lugar de esta.", "Download it and open it: it takes the place of this one."), `<a class="go2" style="text-decoration:none" href="${BAJA}">${T("Descargar", "Download")}</a><button data-act="no">${T("Luego", "Later")}</button>`);
      const p = caja.querySelector("progress"); if (p) { p.value = +m; $("actp").textContent = m + " %"; } if (+m === 100 && mia < 8) caja.querySelector("b").textContent = T("Lista. Se abre en un momento…", "Ready. Opening in a moment…");
    });
    setTimeout(mira, 5e3); setInterval(mira, 30 * 6e4); document.addEventListener("visibilitychange", () => { if (!document.hidden) mira(); });
  }
  const aj = () => `<button class="go2" data-ajap="1">${T("Tarjetas encima de Dota 2: tamaño y transparencia", "Cards over Dota 2: size and see-through")}</button>`;
  window.appwin = {BAJA, dentro: !!W, aj, html: () => W ? `<p>${aj()}</p>` : PC ? `<div class="bajapp"><p><b>${T("App para Windows", "Windows app")}</b></p><p>${T("Es esta misma página en su propia ventana, sin abrir el navegador. Arranca con tu PC, te avisa y enseña esto en la esquina, encima de Dota 2.", "This same page in its own window, no browser needed. Starts with your PC, notifies you and shows this in the corner, on top of Dota 2.")}</p><p><a class="go2" href="${BAJA}">${T("Descargar la app", "Download the app")}</a></p><p class="dim">${T("Pesa alrededor de 1 MB. Como es nueva, Windows puede decir «protegió su PC»: pulsa «Más información» y «Ejecutar de todas formas».", "About 1 MB. Since it is new, Windows may say it “protected your PC”: press “More info” and “Run anyway”.")}</p></div>` : ""};
})();
