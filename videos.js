// Los videos reales de las jugadas: se publican desde la app de Windows, salen dentro de su partida y ocupan el sitio de la escena dibujada (servidor/clips.js).
(() => {
  "use strict";
  const J = window.jugadas, G = window.grabados; if (!J || !window.analiza) return;
  const EN = !!window.idioma?.en, T = (es, en) => EN ? en : es, miId = () => window.perfil?.mio?.() ? yo.id : 0, nom = t => esc(censor(String(t)));
  const NOM = {3: T("Triple baja", "Triple kill"), 4: "Ultra kill", 5: "Rampage", as: T("Pelea de support", "Support fight"), mf: T("Dos muertes seguidas", "Two deaths in a row")};
  document.head.insertAdjacentHTML("beforeend", `<style>.vpar{margin:0 0 22px}.vpar .clp .bar{margin-top:0}.clps{list-style:none;margin:12px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr));gap:16px}.clp video{display:block;width:100%;aspect-ratio:16/9;background:#0b0612;border-radius:6px 18px 6px 18px}.clp>div:not(.bar){display:grid;margin:8px 0}.clp b{font:900 26px/1 "Grenze Gotisch",Grenze,serif;color:#ffd97a}.clp span{font-size:16px;color:var(--dim)}.clp .bar button{min-height:40px;padding:4px 14px;font-size:15px}.vsub{margin:12px 0 0}.vaut{display:flex;gap:10px;align-items:start;margin:14px 0 0;cursor:pointer}.vaut input{width:22px;height:22px;flex:none;margin-top:2px}</style>`);
  // ---- dentro de la partida ----
  const pide = m => fetch("/api/videos?m=" + m).then(r => r.ok ? r.json() : null).then(r => r?.l || []).catch(() => []);
  const an = window.analiza; window.analiza = (el, m) => {
    an(el, m); const caja = el?.parentNode; caja?.querySelector(".vpar")?.remove(); if (!el || !m?.match_id) return;
    pide(m.match_id).then(l => {
      if (!l.length || !el.isConnected) return; for (const x of l) J.vids.set(`${x.m}.${x.id}`, [...(J.vids.get(`${x.m}.${x.id}`) || []).filter(y => y.k !== x.k), x]); caja.querySelector(".vpar")?.remove(); J.marca?.(caja);
      const s = document.createElement("section"); s.className = "vpar"; s.dataset.es = "1"; s.innerHTML = `<h3>${T("Los videos de esta partida", "This match's videos")}</h3>${J.vozBot(l.some(x => x.es))}<ul class="clps">${l.map(x => `<li class="clp"><video controls preload="metadata" playsinline ${x.es ? `data-ven="${x.k}" data-ves="${x.es}"` : ""} src="/api/video/${J.cual(x.k, x.es)}.mp4"></video><div><b>${NOM[x.c] || ""}</b><span>${nom(x.n)}${x.h ? ", " + esc(heroName(x.h)) : ""}</span><span>${J.vistas(x.vi, x.k)}</span></div>${x.id === miId() || window.lobby?.nivel?.() ? `<div class="bar"><button data-vqui="${x.k}">${T("Quitar de la página", "Remove from the page")}</button></div>` : ""}</li>`).join("")}</ul>`;
      const suyos = new Set(l.filter(x => x.id === miId()).map(x => x.f)), c = caja.querySelector(".clmi"); c?.querySelectorAll(".clp").forEach(q => { if (suyos.has(q.querySelector("video")?.src.split("/").pop())) q.remove(); }); if (c && !c.querySelector(".clp")) c.remove(); (caja.querySelector(".clmi") || caja.querySelector(".jana") || el).before(s);
    });
  };
  document.addEventListener("click", async e => {
    const b = e.target.closest?.("button"), k = b?.dataset.vqui; if (!k) return; if (!await dialogo.si(T("¿Quitar este video de la página? El archivo de tu PC no se borra.", "Remove this video from the page? The file on your PC is not deleted."))) return;
    b.disabled = true; const r = await fetch("/api/video?x=" + k, {method: "POST"}).catch(() => null); if (r?.ok) { for (const [f, y] of Object.entries(P)) if (y === +k) { P[f] = -1; guarda(); } b.closest(".clp").remove(); } else { b.disabled = false; dialogo.di(T("No se pudo quitar. Prueba en un momento.", "Could not remove it. Try again in a moment.")); }
  });
  // ---- publicar, solo dentro de la app ----
  // P: archivo → número en la página. -1 es que lo quitó: ese no se vuelve a subir solo.
  const lee = k => { try { return JSON.parse(localStorage[k] || "null"); } catch (e) { return null; } }, pon = (k, v) => { try { localStorage[k] = JSON.stringify(v); } catch (e) {} }; let P = lee("dota-pub") || {}, subiendo = "", va = "", fallo = {}; const guarda = () => pon("dota-pub", Object.fromEntries(Object.entries(P).slice(-300)));
  if (!G) return; const auto = () => lee("dota-pub-auto");
  const MAL = {muchos: T("Ya publicaste 15 videos hoy. Mañana puedes publicar más.", "You already published 15 videos today. You can publish more tomorrow."), callado: T("Un moderador te silenció. No puedes publicar por ahora.", "A moderator muted you. You can't publish for now."), peso: T("Ese video pesa demasiado para la página.", "That video is too large for the page."), sesion: T("Entra con Steam para publicar.", "Sign in with Steam to publish.")};
  async function sube(x) {
    if (subiendo) return; subiendo = x.f; va = T("Subiendo…", "Uploading…"); G.repinta();
    try {
      const b = await (await fetch("https://clips.escuadra.local/" + x.f)).blob(); if (b.size > 25e6) throw Error("peso"); const r = await fetch(`/api/video?f=${x.f}&cu=${Math.floor(x.at / 1000)}`, {method: "POST", headers: {"Content-Type": "video/mp4"}, body: b}), d = await r.json().catch(() => ({})); if (!r.ok) throw Error(d.error || "x"); P[x.f] = d.k; delete fallo[x.f]; guarda();
    } catch (e) { fallo[x.f] = {t: MAL[e.message] || T("No se pudo subir. Prueba en un momento.", "Could not upload it. Try again in a moment."), at: Date.now(), n: (fallo[x.f]?.n || 0) + 1, ya: e.message in MAL}; }
    subiendo = ""; G.repinta();
  }
  G.boton = x => x.m === "0" ? "" : subiendo === x.f ? `<button disabled>${va}</button>` : P[x.f] > 0 ? `<button disabled>${T("Publicado", "Published")}</button>` : `<button class="go2" data-vpub="${x.f}">${T("Publicar", "Publish")}</button>${fallo[x.f] ? `<p class="dim" role="alert">${fallo[x.f].t}</p>` : ""}`;
  G.opcion = () => `<label class="vaut"><input type="checkbox" data-vaut="1" ${auto()?.si ? "checked" : ""}><span>${T("Publicar solos mis videos en su partida, los buenos y los malos. Se suben al terminar de jugar y los puedes quitar cuando quieras.", "Publish my videos in their match by themselves, good and bad ones. They upload once you finish playing and you can remove them any time.")}</span></label>`;
  document.addEventListener("click", e => { const f = e.target.closest?.("button")?.dataset.vpub; if (!f) return; if (!miId()) return dialogo.di(MAL.sesion); const x = G.todos().find(y => y.f === f); if (x) sube(x); });
  document.addEventListener("change", e => { if (e.target.dataset?.vaut) pon("dota-pub-auto", {si: e.target.checked, at: Date.now()}); });
  // Solos: de uno en uno, nunca en plena partida, y solo los grabados desde un día antes de activarlo.
  setInterval(() => { const a = auto(); if (!a?.si || subiendo || !miId() || window.arma?.vivo?.()) return; const x = G.todos().filter(y => y.m !== "0" && !P[y.f] && +y.at > a.at - 864e5 && Date.now() - y.at > 12e4 && !(fallo[y.f] && (fallo[y.f].n > 4 || Date.now() - fallo[y.f].at < 6e5))).pop(); if (x) sube(x); }, 20000);
  // La pregunta, una sola vez, cuando ya hay algo que enseñar.
  setInterval(() => { if (auto() || !miId() || document.hidden || document.querySelector("dialog[open]") || window.arma?.vivo?.() || !G.todos().some(y => y.m !== "0")) return; pon("dota-pub-auto", {si: false, at: Date.now()});
    dialogo.si(T("Tus videos están en tu PC y nadie más los ve. ¿Quieres que se publiquen solos dentro de su partida, los buenos y los malos? Puedes quitarlos cuando quieras.", "Your videos are on your PC and nobody else sees them. Do you want them published in their match by themselves, good and bad ones? You can remove them any time.")).then(v => { if (v) pon("dota-pub-auto", {si: true, at: Date.now()}); }); }, 13000);
  fetch("/api/videos?mios=1").then(r => r.ok ? r.json() : null).then(r => { if (!r) return; for (const x of r.l) P[x.f] = x.k; guarda(); }).catch(() => {});
})();
