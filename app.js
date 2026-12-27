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
  // En la app el nombre ya sale en el marco de la ventana, y la barra de desplazamiento se esconde: se baja igual con la rueda, el teclado o el dedo.
  if (W) document.head.insertAdjacentHTML("beforeend", "<style>html{scrollbar-width:none!important}html::-webkit-scrollbar{display:none}header.top>h1{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}</style>");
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
  // La app pide entrar con la cuenta que ya está abierta aquí (#entra=puerto.huella). El pase vuelve solo a esta misma PC, nunca por internet.
  let en1 = /^#entra=(\d{4,5}\.[0-9a-f]{40})$/.exec(location.hash)?.[1] || ""; if (en1) { try { sessionStorage.entra1 = en1; } catch (e) {} history.replaceState(null, "", location.pathname); } else try { en1 = sessionStorage.entra1 || ""; } catch (e) {}
  const cuadro = (t, x) => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const d = document.createElement("dialog"); d.id = "appd"; d.dataset.es = "1"; d.innerHTML = `<button class="cruz" data-app="x" aria-label="${T("Cerrar", "Close")}">×</button><h2>${t}</h2>${x}<p role="status"></p>`; d.addEventListener("close", () => d.remove()); d.addEventListener("click", e => { if (e.target.dataset?.app === "x") d.close(); }); document.body.append(d); d.showModal(); return d; };
  function entraApp() {
    const olvida = () => { en1 = ""; try { delete sessionStorage.entra1; } catch (e) {} }, si = window.perfil?.mio?.(), n = si ? esc(censor(cfg.name || data?.players?.find(p => p.id === yo.id)?.name || String(yo.id))) : "";
    const d = cuadro(T("Entrar en la app", "Sign in to the app"), si ? `<p>${T(`¿Abrir tu cuenta <b>${n}</b> en la app de esta PC?`, `Open your account <b>${n}</b> in the app on this PC?`)}</p><p><button class="go2" data-entrap="1">${T("Sí, entrar", "Yes, sign in")}</button> <button data-app="x">${T("No", "No")}</button></p>` : `<p>${T("Entra con Steam y la app se abre con tu cuenta.", "Sign in with Steam and the app opens with your account.")}</p><p><button class="go2" data-steam="1">${T("Entrar con Steam", "Sign in with Steam")}</button></p>`);
    d.addEventListener("close", () => { if (si) olvida(); });
    d.addEventListener("click", async e => { if (!e.target.dataset?.entrap) return; e.target.disabled = true; const [p, hh] = en1.split("."), r = await fetch("/api/app/pase", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({h: hh})}).then(x => x.ok ? x.json() : null).catch(() => null); if (!r?.t) { e.target.disabled = false; d.lastChild.textContent = T("No se pudo. Prueba otra vez.", "It did not work. Try again."); return; } olvida(); location.href = `http://127.0.0.1:${+p}/?t=${r.t}`; });
  }
  if (!W) addEventListener("load", () => setTimeout(() => { if (en1) entraApp(); }, 900));
  if (location.hash === "#app-lista") { en1 = ""; try { delete sessionStorage.entra1; } catch (e) {} history.replaceState(null, "", location.pathname); addEventListener("load", () => setTimeout(() => cuadro(T("Listo", "Done"), `<p>${T("Ya estás dentro de la app con tu cuenta. Puedes cerrar esta pestaña.", "You are now signed in to the app. You can close this tab.")}</p>`), 500)); }
  // En la app nueva, «Entrar con Steam» usa la cuenta del navegador; quien prefiera, entra con Steam ahí mismo.
  if (W && +(/LaEscuadraApp\/(\d+)/.exec(navigator.userAgent)?.[1] || 0) >= 9) {
    let espera = null;
    window.addEventListener("click", e => {
      const b = e.target.closest?.("[data-steam]"); if (!b || b.dataset.steam === "aqui") return; e.preventDefault(); e.stopImmediatePropagation();
      W.postMessage("entrar"); espera = cuadro(T("Entrar con mi cuenta", "Sign in with my account"), `<p>${T("Se abrió tu navegador. Ahí pulsa «Sí, entrar» y la app se abre con la misma cuenta.", "Your browser opened. Press “Yes, sign in” there and the app opens with the same account.")}</p><p><button data-steam="aqui">${T("Prefiero entrar con Steam aquí", "I prefer to sign in with Steam here")}</button></p>`);
    }, true);
    W.addEventListener("message", async e => { const m = /^entra:([0-9a-f]{48}):([0-9a-f]{40})$/.exec(String(e.data)); if (!m) return; const r = await fetch("/api/app/entra", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({t: m[1], s: m[2]})}).catch(() => null); if (r?.ok) location.reload(); else if (espera?.isConnected) espera.lastChild.textContent = T("No se pudo. Pulsa Entrar otra vez.", "It did not work. Press Sign in again."); });
  }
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
    document.head.insertAdjacentHTML("beforeend", `<style>#actu{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:80;width:min(620px,calc(100vw - 28px));background:linear-gradient(100deg,#6a4410,#2a1430 75%);border-left:7px solid var(--gold);border-radius:4px 16px 16px 4px;padding:14px 18px;box-shadow:0 18px 60px #000d;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;animation:acae .5s cubic-bezier(.2,1.3,.4,1)}#actu div{flex:1 1 280px}#actu b{display:block;font:700 23px/1.1 Grenze,Georgia,serif}#actu p{margin:4px 0 0}#actu .bdes{position:relative;display:block;height:26px;margin-top:8px;border-radius:13px;background:#12091c;box-shadow:inset 0 0 0 2px #f3b83f66,inset 0 3px 8px #000;overflow:hidden}#actu .bdes i{position:absolute;inset:3px auto 3px 3px;width:0;max-width:calc(100% - 6px);min-width:18px;border-radius:10px;background:linear-gradient(180deg,#ffe49a,#f3b83f 45%,#b87a1c);box-shadow:0 0 16px #f3b83faa;transition:width .25s}#actu .bdes i::after{content:"";position:absolute;inset:0;border-radius:10px;background:linear-gradient(100deg,transparent 30%,#fff9 50%,transparent 70%) 0 0/200% 100%;animation:brib 1.4s linear infinite}@keyframes brib{from{background-position:150% 0}to{background-position:-50% 0}}#actu .bdes b{position:absolute;inset:0;font:700 16px/26px Grenze,Georgia,serif;text-align:center;color:#fff;text-shadow:0 1px 3px #000,0 0 6px #000}@keyframes acae{from{transform:translate(-50%,-130%)}}</style>`);
    const pinta = (t, p, b) => { if (!caja) { caja = document.createElement("div"); caja.id = "actu"; caja.dataset.es = "1"; caja.setAttribute("role", "status"); document.body.append(caja); } caja.innerHTML = `<div><b>${t}</b><p>${p}</p></div>${b ? `<span class="bar" style="margin:0">${b}</span>` : ""}`; };
    const mira = async () => {
      if (/LaEscuadraApp\/\d+ Tienda/.test(navigator.userAgent)) return;   // la de la tienda de Microsoft se actualiza por la tienda
      if (caja || Date.now() < luego) return; const r = await fetch("/api/app?v=1", {cache: "no-store"}).then(x => x.ok ? x.json() : null).catch(() => null); if (!r || !(r.ver > mia)) return;
      const n = document.createElement("i"); n.textContent = r.nuevo?.[EN ? 1 : 0] || ""; pinta(T("Hay una actualización de la app", "There is an app update"), n.innerHTML, `<button class="go2" data-act="si">${T("Descargar", "Download")}</button><button data-act="no">${T("Luego", "Later")}</button>`);
    };
    document.addEventListener("click", e => {
      const q = e.target.dataset?.act; if (!q) return; if (q === "ya") { pinta(T("Reiniciando…", "Restarting…"), T("Se cierra y vuelve a abrirse sola.", "It closes and opens again by itself.")); setTimeout(() => caja && pinta(T("No se cerró sola", "It did not close by itself"), T("Junto al reloj de Windows, clic derecho en el escudo de La Escuadra y «Salir». Después ábrela con su icono del escritorio.", "Next to the Windows clock, right-click the La Escuadra shield and choose \"Exit\". Then open it from its desktop icon."), `<button data-act="no">${T("Entendido", "Got it")}</button>`), 25000); return W.postMessage("reinicia"); } if (q === "no") { luego = Date.now() + 6 * 36e5; caja.remove(); caja = null; return; }
      if (sola) { pinta(T("Descargando la actualización", "Downloading the update"), '<span class="bdes"><i></i><b id="actp">0 %</b></span>'); W.postMessage("actualiza"); } else { location.href = BAJA; pinta(T("Descargando", "Downloading"), T("Cuando termine, abre LaEscuadra.exe. Cierra esta versión y ocupa su lugar.", "When it finishes, open LaEscuadra.exe. It closes this version and takes its place."), `<button data-act="no">${T("Entendido", "Got it")}</button>`); }
    });
    W.addEventListener("message", e => {
      const m = /^act:(\d{1,3}|no|listo)$/.exec(String(e.data))?.[1]; if (!m || !caja) return;
      if (m === "listo") return pinta(T("Actualización lista", "Update ready"), T("Reinicia la app para usarla. Tarda unos segundos.", "Restart the app to use it. It takes a few seconds."), `<button class="go2" data-act="ya">${T("Reiniciar", "Restart")}</button><button data-act="no">${T("Luego", "Later")}</button>`);
      if (m === "no") return pinta(T("No se pudo actualizar sola", "It could not update by itself"), T("Revisa tu conexión y prueba otra vez.", "Check your connection and try again."), `<button class="go2" data-act="si">${T("Intentar otra vez", "Try again")}</button><button data-act="no">${T("Luego", "Later")}</button>`);
      const p = caja.querySelector(".bdes i"); if (p) { p.style.width = m + "%"; $("actp").textContent = m + " %"; } if (+m === 100 && mia < 8) caja.querySelector("b").textContent = T("Lista. Se abre en un momento…", "Ready. Opening in a moment…");
    });
    setTimeout(mira, 5e3); setInterval(mira, 30 * 6e4); document.addEventListener("visibilitychange", () => { if (!document.hidden) mira(); });
  }
  const aj = () => `<button class="go2" data-ajap="1">${T("Tarjetas encima de Dota 2: tamaño y transparencia", "Cards over Dota 2: size and see-through")}</button>`;
  window.appwin = {BAJA, dentro: !!W, aj, html: () => W ? `<p>${aj()}</p>` : PC ? `<div class="bajapp"><p><b>${T("App para Windows", "Windows app")}</b></p><p>${T("Es esta misma página en su propia ventana, sin abrir el navegador. Arranca con tu PC, te avisa y enseña esto en la esquina, encima de Dota 2.", "This same page in its own window, no browser needed. Starts with your PC, notifies you and shows this in the corner, on top of Dota 2.")}</p><p><a class="go2" href="${BAJA}">${T("Descargar la app", "Download the app")}</a></p><p class="dim">${T("Pesa alrededor de 1 MB. Como es nueva, Windows puede decir «protegió su PC»: pulsa «Más información» y «Ejecutar de todas formas».", "About 1 MB. Since it is new, Windows may say it “protected your PC”: press “More info” and “Run anyway”.")}</p></div>` : ""};
})();
