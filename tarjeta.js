// La tarjeta de una partida: una imagen para mandar por WhatsApp o donde sea. Se dibuja en este navegador y no se sube a ninguna parte.
(() => {
  "use strict";
  document.head.insertAdjacentHTML("beforeend", `<style>
#tj{border:0;border-radius:16px;background:var(--panel);color:var(--text);padding:14px;width:min(440px,calc(100vw - 20px));max-height:calc(100dvh - 20px);overflow:auto}#tj::backdrop{background:#1a0a20cc}#tj img{display:block;width:100%;max-height:calc(100dvh - 190px);object-fit:contain;border-radius:10px}#tj .bar{margin:12px 0 0}#tj p{margin:10px 0 0}
#fintj{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;background:var(--panel);border-radius:12px;padding:10px 14px;margin:0 0 12px}#fintj span{flex:1 1 200px}#fintj .tjb{margin:0}.tjb{min-height:32px;padding:3px 10px;font-size:14px;margin-left:8px}
</style>`);
  const d = document.createElement("dialog"); d.id = "tj"; d.setAttribute("aria-label", "Tarjeta de la partida"); document.body.append(d);
  const T = t => window.idioma?.di(t) ?? t, W = 1080, H = 1350, F = "Grenze, Georgia, serif", G = '"Grenze Gotisch", Grenze, serif';
  let hecha = null, url = "";
  const busca = (id, m) => { const p = data?.players.find(x => x.id === +id), x = p && [...(p.rec || []), ...p.m].find(y => y.match_id === +m); return x ? [p, x] : null; };
  const premio = (p, m) => { const u = readJson("dota-escudo", {}).jugadores?.[p.id]?.ult; return Array.isArray(u) ? u.find(x => x?.id === m.match_id) : null; };
  function frase(m) {
    const r = (m.kills + m.assists) / Math.max(1, m.deaths), k = won(m) ? r >= 5 ? "lucio" : "gano" : m.deaths >= 10 ? r < 1.5 ? "manco" : "peleo" : "perdio", l = FRASES[k];
    return l[mix("tarjeta" + m.match_id) % l.length];
  }
  const imagen = s => new Promise((si, no) => { const i = new Image(); i.onload = () => si(i); i.onerror = no; i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="700" height="800" ')); });
  async function dibuja(p, m) {
    await Promise.all([`900 100px ${G}`, `700 40px ${F}`, `500 40px ${F}`].map(f => document.fonts.load(f, "Victoria á 0"))).catch(() => {});
    const c = document.createElement("canvas"), x = c.getContext("2d"), g = won(m); c.width = W; c.height = H;
    const cabe = (t, f, max, tam) => { do x.font = f.replace("#", tam); while (x.measureText(t).width > max && (tam -= 2) > 20); return tam; };
    const di = (t, X, Y, f, col, al = "left") => { x.font = f; x.fillStyle = col; x.textAlign = al; x.fillText(t, X, Y); };
    const caja = (X, Y, w, h, r, col) => { x.fillStyle = col; x.beginPath(); x.roundRect(X, Y, w, h, r); x.fill(); };
    x.fillStyle = g ? "#f3b83f" : "#8fb7dd"; x.fillRect(0, 0, W, H); caja(22, 22, W - 44, H - 44, 34, "#4a2a55");
    // Arriba: quién y cómo le fue.
    const n = censor(p.name), r = T(g ? "Victoria" : "Derrota"); cabe(n, `900 #px ${G}`, 930, 130); x.fillStyle = "#f3eaf6"; x.textAlign = "left"; x.fillText(n, 74, 168);
    const con = T("con") + " " + heroName(m.hero_id); cabe(con, `500 #px ${F}`, 930, 50); x.fillStyle = "#d6c3de"; x.fillText(con, 78, 236);
    // El dibujo, como una carta torcida.
    const arte = await imagen(ART[g ? (m.kills + m.assists) / Math.max(1, m.deaths) >= 5 ? "trofeo" : "espada" : m.deaths >= 10 ? "cabeza" : "escudo"][1]({who: "", m}));
    x.save(); x.translate(296, 582); x.rotate(-.055); x.shadowColor = "#1a0a20aa"; x.shadowBlur = 34; x.shadowOffsetY = 12; caja(-222, -256, 444, 512, 22, "#f1e8f5"); x.shadowColor = "transparent"; x.beginPath(); x.roundRect(-204, -238, 408, 476, 10); x.clip(); x.drawImage(arte, -208, -238, 416, 476); x.restore();
    // A la derecha, el resultado y los números.
    cabe(r, `900 #px ${G}`, 440, 122); x.fillStyle = g ? "#f3b83f" : "#ff9d80"; x.textAlign = "left"; x.fillText(r, 566, 440);
    [[m.kills, T("Asesinatos")], [m.deaths, T("Muertes")], [m.assists, T("Asistencias")]].forEach(([v, t], i) => { const Y = 556 + i * 116; di(String(v), 676, Y, `900 104px ${G}`, "#f3eaf6", "right"); di(t, 700, Y - 6, `500 42px ${F}`, "#d6c3de"); });
    // Abajo, el tipo de partida, el premio y la frase.
    const e = premio(p, m), l = [T(kindOf(m).replace(/^./, a => a.toUpperCase())), `${Math.round(m.duration / 60)} min`, m.gold_per_min ? `${m.gold_per_min} ${T("Oro por minuto").toLowerCase()}` : ""].filter(Boolean).join(",  ");
    cabe(l, `700 #px ${F}`, 930, 42); x.fillStyle = "#f3eaf6"; x.textAlign = "left"; x.fillText(l, 74, 918);
    if (e?.n > 0) di(`+${e.n} ESCUDO${e.q === 1 ? ", " + T("el mejor de su equipo") : ""}`, 74, 976, `700 42px ${F}`, "#f3b83f");
    caja(56, 1010, W - 112, 168, 18, "#f1e8f5"); let tam = 54, fr; const f0 = T(frase(m));
    for (;; tam -= 3) { x.font = `700 ${tam}px ${F}`; fr = [""]; for (const w of f0.split(" ")) { const y = (fr.at(-1) + " " + w).trim(); if (x.measureText(y).width > 880) fr.push(w); else fr[fr.length - 1] = y; } if (fr.length < 3 || tam < 30) break; }
    fr.forEach((t, i) => di(t, W / 2, 1094 + tam * .34 + (i - (fr.length - 1) / 2) * tam * 1.12, `700 ${tam}px ${F}`, "#331a3c", "center"));
    di("miescuadra.com", 74, 1280, `900 66px ${G}`, "#f3b83f"); di(T("Tu ranking de Dota 2"), W - 74, 1276, `500 38px ${F}`, "#d6c3de", "right");
    return new Promise(si => c.toBlob(si, "image/png"));
  }
  const botones = () => { const f = hecha && new File([hecha.b], "partida.png", {type: "image/png"}), si = f && navigator.canShare?.({files: [f]}); return `<div class="bar">${si ? '<button class="go2" data-tjs="1">Compartir</button>' : ""}<button ${si ? "" : 'class="go2"'} data-tjd="1">Descargar imagen</button>${!si && window.ClipboardItem ? '<button data-tjc="1">Copiar imagen</button>' : ""}<button data-tjx="1">Cerrar</button></div><p id="tjmsg" role="status"></p>`; };
  async function abre(id, mid) {
    const q = busca(id, mid); if (!q) return; hecha = null;
    d.innerHTML = '<p>Haciendo la tarjeta…</p><div class="bar"><button data-tjx="1">Cerrar</button></div>'; if (!d.open) d.showModal();
    try {
      const b = await dibuja(...q); if (!b || !d.open) return; URL.revokeObjectURL(url); url = URL.createObjectURL(b); hecha = {b};
      const alt = `${censor(q[0].name)}: ${won(q[1]) ? "victoria" : "derrota"}, ${kdaText(q[1])}`; d.innerHTML = `<img src="${url}" alt="${esc(alt)}">${botones()}`; d.querySelector(".go2")?.focus();
    } catch (e) { d.innerHTML = '<p>No se pudo hacer la tarjeta.</p><div class="bar"><button data-tjx="1">Cerrar</button></div>'; }
  }
  const boton = (id, m, t = "Tarjeta") => `<button class="tjb" data-tj="${id}:${m}">${t}</button>`;
  // Al terminar una partida tuya, se ofrece aquí arriba.
  const aviso = document.createElement("div"); aviso.id = "fintj"; aviso.hidden = true; $("hero").before(aviso);
  function mira() {
    const id = window.perfil?.mio?.() ? yo.id : 0, m = id && data?.players.find(p => p.id === id)?.rec?.[0], a = Date.now() / 1000;
    const si = m && m.start_time + (m.duration || 0) > a - 10800 && readJson("dota-tarjeta", 0) !== m.match_id; aviso.hidden = !si; if (!si || aviso.dataset.m === String(m.match_id)) return;
    aviso.dataset.m = m.match_id; aviso.innerHTML = `<span>Terminó tu partida con ${esc(heroName(m.hero_id))}: ${won(m) ? "victoria" : "derrota"}.</span>${boton(id, m.match_id, "Ver mi tarjeta")}<button class="tjb" data-tjn="${m.match_id}">Ahora no</button>`;
  }
  const draw0 = draw; draw = function () { draw0(); mira(); };
  const hoja0 = drawSheet;
  drawSheet = function () { hoja0(); const m = data?.players.find(p => p.id === +sheetId)?.rec?.[0]; if (m) $("sheet").insertAdjacentHTML("beforeend", `<p style="margin-top:12px">${boton(sheetId, m.match_id, "Tarjeta de su última partida").replace("tjb", "")}</p>`); };
  document.addEventListener("click", async e => {
    if (e.target === d) return d.close();
    const b = e.target.closest?.("button")?.dataset; if (!b) return; const di = t => { if ($("tjmsg")) $("tjmsg").textContent = t; };
    if (b.tj) { const [i, m] = b.tj.split(":"); if (+i === yo?.id) keep("dota-tarjeta", +m); abre(i, m); mira(); }
    if (b.tjn) { keep("dota-tarjeta", +b.tjn); mira(); }
    if (b.tjx) d.close();
    if (b.tjd && hecha) { const a = document.createElement("a"); a.href = url; a.download = "partida.png"; a.click(); di("Imagen descargada."); }
    if (b.tjs && hecha) navigator.share({files: [new File([hecha.b], "partida.png", {type: "image/png"})], text: "https://miescuadra.com"}).catch(x => { if (x.name !== "AbortError") di("No se pudo compartir. Descarga la imagen y mándala tú."); });
    if (b.tjc && hecha) navigator.clipboard.write([new ClipboardItem({"image/png": hecha.b})]).then(() => di("Imagen copiada. Pégala en el chat."), () => di("No se pudo copiar. Descárgala."));
  });
  window.tarjeta = {boton, abre, dibuja};
  if (data) draw();
})();
