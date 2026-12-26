// La tarjeta de una partida: una imagen para mandar por WhatsApp o donde sea. Se dibuja en este navegador y no se sube a ninguna parte.
(() => {
  "use strict";
  document.head.insertAdjacentHTML("beforeend", `<style>
#tj{border:0;border-radius:16px;background:var(--panel);color:var(--text);padding:14px;width:min(440px,calc(100vw - 20px));max-height:calc(100dvh - 20px);overflow:auto}#tj::backdrop{background:#1a0a20cc}#tj .cv{position:relative;isolation:isolate;overflow:hidden;aspect-ratio:4/5;width:min(100%,calc((100dvh - 190px)*.8));margin:0 auto;border-radius:10px}#tj .cv>.ca{position:absolute;inset:0;width:100%;height:100%}#tj .cv>.fr{z-index:3}#tj .cv>.chi{z-index:2}
#tj .cv>.th{position:absolute;left:var(--x);top:var(--y);width:var(--w);height:var(--h);max-width:none;object-fit:contain;z-index:1;filter:var(--f) drop-shadow(-6px 9px 12px #000b);-webkit-mask:linear-gradient(90deg,transparent,#000 5% 95%,transparent);mask:linear-gradient(90deg,transparent,#000 5% 95%,transparent)}#tj .bar{margin:12px 0 0}#tj p{margin:10px 0 0}
.tjb{min-height:32px;padding:3px 10px;font-size:14px;margin-left:8px}.n .tjb{display:block;margin:6px 0 0}
@media(min-width:1000px){.top{row-gap:4px}.top #tabs{order:5;flex:1 1 100%;gap:2px}#tabs button{padding:6px clamp(5px,.56vw,11px);font-size:clamp(14px,1.02vw,15.5px)}.top #idioma{margin-left:auto}}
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
  // El héroe se pide a este mismo sitio (ver /api/heroe en servidor/lista.js) y se guarda por si se hace otra tarjeta.
  const fotos = new Map(), slug = h => window.compras?.POR?.get(h)?.s || slugs[h] || "", heroe = h => { const g = slug(h); if (!g) return Promise.resolve(null); if (!fotos.has(h)) fotos.set(h, new Promise(si => { const i = new Image(), t = setTimeout(() => si(null), 9000); i.onload = () => { clearTimeout(t); si(i); }; i.onerror = () => { clearTimeout(t); fotos.delete(h); si(null); }; i.src = "/api/heroe/" + encodeURIComponent(g); })); return fotos.get(h); };
  // Con «capas» no devuelve la imagen, sino el fondo y el frente por separado y el sitio del héroe, para que se mueva en medio.
  async function dibuja(p, m, capas) {
    await Promise.all([`900 100px ${G}`, `700 40px ${F}`, `500 40px ${F}`].map(f => document.fonts.load(f, "Victoria á 0"))).catch(() => {});
    const c = document.createElement("canvas"), x = c.getContext("2d"), g = won(m); c.width = W; c.height = H;
    const cabe = (t, f, max, tam) => { do x.font = f.replace("#", tam); while (x.measureText(t).width > max && (tam -= 2) > 20); return tam; };
    const di = (t, X, Y, f, col, al = "left") => { x.font = f; x.fillStyle = col; x.textAlign = al; x.fillText(t, X, Y); };
    // Colores según cómo le fue: oro si ganó, fuego si arrasó, sangre si perdió, veneno si murió demasiado.
    const r = (m.kills + m.assists) / Math.max(1, m.deaths), [a, b, k] = g ? r >= 5 ? ["#ff9a3c", "#8f3410", "#170810"] : ["#ffc94d", "#7a4d0c", "#160d18"] : m.deaths >= 10 ? ["#a4e070", "#2c5c25", "#0a100f"] : ["#ff5f4a", "#7a1318", "#14060c"], az = (n => () => (n = n * 16807 % 2147483647) / 2147483647)(m.match_id % 2147483646 + 1);
    const lin = (x0, y0, x1, y1, ...p) => { const q = x.createLinearGradient(x0, y0, x1, y1); p.forEach(([t, col]) => q.addColorStop(t, col)); return q; }, rad = (X, Y, R, ...p) => { const q = x.createRadialGradient(X, Y, 0, X, Y, R); p.forEach(([t, col]) => q.addColorStop(t, col)); return q; };
    x.fillStyle = lin(0, 0, W, H, [0, k], [.55, b], [1, k]); x.fillRect(0, 0, W, H);
    // Rayos detrás del héroe y una luz grande.
    x.save(); x.translate(690, 470); x.globalAlpha = .2; x.fillStyle = a; for (let i = 0; i < 22; i++) { const t = i / 22 * Math.PI * 2, w = .05 + az() * .07; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(t - w) * 1500, Math.sin(t - w) * 1500); x.lineTo(Math.cos(t + w) * 1500, Math.sin(t + w) * 1500); x.fill(); } x.restore();
    x.fillStyle = rad(690, 470, 620, [0, a + "cc"], [.35, a + "55"], [1, a + "00"]); x.fillRect(0, 0, W, H);
    // El héroe, tal como sale en Dota.
    const foto = await heroe(m.hero_id); let fondo = null, caja = null; if (capas) { fondo = document.createElement("canvas"); fondo.width = W; fondo.height = H; fondo.getContext("2d").drawImage(c, 0, 0); x.clearRect(0, 0, W, H); } if (foto) {
      // Se quita el borde vacío de la imagen, para que la cabeza siempre quede dentro.
      const q = 120, z = document.createElement("canvas"), y = z.getContext("2d", {willReadFrequently: true}); z.width = z.height = q; y.drawImage(foto, 0, 0, q, q); const d = y.getImageData(0, 0, q, q).data; let x0 = q, y0 = q, x1 = 0, y1 = 0; for (let i = 0; i < q * q; i++) if (d[i * 4 + 3] > 40) { const X = i % q, Y = i / q | 0; x0 = Math.min(x0, X); x1 = Math.max(x1, X + 1); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y + 1); } if (x1 <= x0) { x0 = y0 = 0; x1 = y1 = q; }
      const fx = x0 / q * foto.width, fy = y0 / q * foto.height, fw = (x1 - x0) / q * foto.width, fh = (y1 - y0) / q * foto.height, e = Math.min(860 / fh, 900 / fw), w = fw * e, h = fh * e, px = Math.min(W + 40 - w, 740 - w / 2), py = Math.max(70, 900 - h);
      if (capas) caja = [(px - fx * e) / W, (py - fy * e) / H, foto.width * e / W, foto.height * e / H]; else {
      x.save(); x.shadowColor = "#000c"; x.shadowBlur = 60; x.shadowOffsetX = -18; x.shadowOffsetY = 26; if (!g) x.filter = "saturate(.72) brightness(.9)"; x.drawImage(foto, fx, fy, fw, fh, px, py, w, h); x.restore(); } }
    // Sombras para que se lea y brasas que suben.
    x.fillStyle = lin(0, 520, 0, H, [0, k + "00"], [.36, k + "e6"], [.6, k], [1, k]); x.fillRect(0, 500, W, H - 500); x.fillStyle = lin(0, 0, 620, 0, [0, k + "f2"], [1, k + "00"]); x.fillRect(0, 0, 620, H); x.fillStyle = lin(0, 0, 0, 160, [0, k + "88"], [1, k + "00"]); x.fillRect(0, 0, W, 160);
    if (!capas) { x.save(); x.globalCompositeOperation = "lighter"; for (let i = 0; i < 130; i++) { const X = az() * W, Y = az() * H, bajo = Y > 860, R = 1.5 + az() ** 4 * (bajo ? 3 : 11); x.globalAlpha = (.25 + az() * .6) * (bajo ? .5 : 1); x.fillStyle = rad(X, Y, R * 2.6, [0, "#fff"], [.3, a], [1, a + "00"]); x.fillRect(X - R * 3, Y - R * 3, R * 6, R * 6); } x.restore(); }
    // Un tajo de luz cruza la tarjeta.
    x.save(); x.globalCompositeOperation = "lighter"; x.globalAlpha = .5; x.fillStyle = lin(0, 905, W, 800, [0, a + "00"], [.4, a], [.62, "#fff"], [1, a + "00"]); x.beginPath(); x.moveTo(0, 915); x.quadraticCurveTo(W * .6, 868, W, 792); x.quadraticCurveTo(W * .6, 874, 0, 919); x.fill(); x.restore();
    const brillo = (t, X, Y, f, col, al, luz = a) => { x.save(); x.shadowColor = luz; x.shadowBlur = 38; di(t, X, Y, f, col, al); x.shadowColor = "#000"; x.shadowBlur = 8; x.shadowOffsetY = 4; di(t, X, Y, f, col, al); x.restore(); };
    // Arriba: el resultado, quién y con qué héroe.
    const n = censor(p.name), res = T(g ? "Victoria" : "Derrota"); let tm = cabe(res, `900 #px ${G}`, 760, 150); const oro = lin(0, 60, 0, 190, [0, "#fff"], [.45, a], [1, a]); brillo(res, 70, 182, `900 ${tm}px ${G}`, oro);
    tm = cabe(n, `900 #px ${G}`, 640, 96); brillo(n, 74, 286, `900 ${tm}px ${G}`, "#fff", "left", "#000"); const con = T("con") + " " + heroName(m.hero_id); tm = cabe(con, `500 #px ${F}`, 560, 46); brillo(con, 76, 344, `500 ${tm}px ${F}`, "#eadff0", "left", "#000");
    // Los números, grandes.
    [[m.kills, T("Asesinatos")], [m.deaths, T("Muertes")], [m.assists, T("Asistencias")]].forEach(([v, t], i) => { const X = 76 + i * 318; brillo(String(v), X, 1000, `900 150px ${G}`, i === 1 && m.deaths >= 10 ? "#ff7a5a" : "#fff"); di(t, X + 4, 1046, `500 38px ${F}`, "#d9cbe2"); if (i) { x.fillStyle = a + "66"; x.fillRect(X - 34, 900, 2, 140); } });
    const e = premio(p, m), l = [T(kindOf(m).replace(/^./, a => a.toUpperCase())), `${Math.round(m.duration / 60)} min`, m.gold_per_min ? `${m.gold_per_min} ${T("Oro por minuto").toLowerCase()}` : "", e?.n > 0 ? `+${e.n} ESCUDO` : ""].filter(Boolean).join(",  ");
    tm = cabe(l, `700 #px ${F}`, 930, 38); di(l, 76, 1112, `700 ${tm}px ${F}`, a);
    let tam = 56, fr; const f0 = T(frase(m)); for (;; tam -= 3) { x.font = `700 ${tam}px ${F}`; fr = [""]; for (const w of f0.split(" ")) { const y = (fr.at(-1) + " " + w).trim(); if (x.measureText(y).width > 920) fr.push(w); else fr[fr.length - 1] = y; } if (fr.length < 3 || tam < 30) break; }
    fr.forEach((t, i) => di(t, 76, 1186 + i * tam * 1.1 - (fr.length - 1) * 12, `700 ${tam}px ${F}`, "#fff"));
    di("miescuadra.com", 76, 1302, `900 48px ${G}`, "#ffc94d"); di(T("Tu ranking de Dota 2"), W - 76, 1300, `500 32px ${F}`, "#d9cbe2", "right");
    // El marco: dos líneas de metal con las esquinas marcadas.
    x.lineJoin = "miter"; x.strokeStyle = lin(0, 0, W, H, [0, "#fff3c4"], [.3, a], [.6, b], [1, "#fff3c4"]); x.lineWidth = 10; const mar = (o, q) => { x.beginPath(); x.moveTo(o + q, o); x.lineTo(W - o, o); x.lineTo(W - o, H - o - q); x.lineTo(W - o - q, H - o); x.lineTo(o, H - o); x.lineTo(o, o + q); x.closePath(); x.stroke(); }; mar(16, 60); x.lineWidth = 2; mar(34, 56);
    if (capas) return {fondo, frente: c, caja, foto, tono: g ? r >= 5 ? "fuego" : "oro" : m.deaths >= 10 ? "veneno" : "sangre", filtro: g ? "saturate(1)" : "saturate(.72) brightness(.9)"};
    return new Promise(si => c.toBlob(si, "image/png"));
  }
  const botones = () => { const f = hecha && new File([hecha.b], "partida.png", {type: "image/png"}), si = f && navigator.canShare?.({files: [f]}); return `<div class="bar">${si ? '<button class="go2" data-tjs="1">Compartir</button>' : ""}<button ${si ? "" : 'class="go2"'} data-tjd="1">Descargar imagen</button>${!si && window.ClipboardItem ? '<button data-tjc="1">Copiar imagen</button>' : ""}<button data-tjx="1">Cerrar</button></div><p id="tjmsg" role="status"></p>`; };
  async function abre(id, mid) {
    const q = busca(id, mid); if (!q) return; hecha = null;
    d.innerHTML = '<p>Haciendo la tarjeta…</p><div class="bar"><button data-tjx="1">Cerrar</button></div>'; if (!d.open) d.showModal();
    try {
      const [b, v] = await Promise.all([dibuja(...q), dibuja(...q, true)]); if (!b || !d.open) return; URL.revokeObjectURL(url); url = URL.createObjectURL(b); hecha = {b};
      const alt = `${censor(q[0].name)}: ${won(q[1]) ? "victoria" : "derrota"}, ${kdaText(q[1])}`; d.innerHTML = `<div class="cv" role="img" aria-label="${esc(alt)}" data-hf="${v.tono}" data-hfn="1.6"${v.caja ? ` style="--f:${v.filtro};${["x", "y", "w", "h"].map((k, i) => `--${k}:${(v.caja[i] * 100).toFixed(2)}%`).join(";")}"` : ""}>${v.caja ? `<img class="th" data-hv="${esc(slug(q[1].hero_id))}" src="${esc(v.foto.src)}" alt="">` : ""}</div>${botones()}`;
      const cv = d.querySelector(".cv"); v.fondo.className = "ca"; v.frente.className = "ca fr"; cv.prepend(v.fondo); cv.append(v.frente); d.querySelector(".go2")?.focus();
    } catch (e) { d.innerHTML = '<p>No se pudo hacer la tarjeta.</p><div class="bar"><button data-tjx="1">Cerrar</button></div>'; }
  }
  const boton = (id, m, t = "Tarjeta") => `<button class="tjb" data-tj="${id}:${m}">${t}</button>`;
  const hoja0 = drawSheet;
  drawSheet = function () { hoja0(); const m = data?.players.find(p => p.id === +sheetId)?.rec?.[0]; if (m) $("sheet").insertAdjacentHTML("beforeend", `<p style="margin-top:12px">${boton(sheetId, m.match_id, "Tarjeta de su última partida").replace("tjb", "")}</p>`); };
  document.addEventListener("click", async e => {
    if (e.target === d) return d.close();
    const b = e.target.closest?.("button")?.dataset; if (!b) return; const di = t => { if ($("tjmsg")) $("tjmsg").textContent = t; };
    if (b.tj) { const [i, m] = b.tj.split(":"); abre(i, m); }
    if (b.tjx) d.close();
    if (b.tjd && hecha) { const a = document.createElement("a"); a.href = url; a.download = "partida.png"; a.click(); di("Imagen descargada."); }
    if (b.tjs && hecha) navigator.share({files: [new File([hecha.b], "partida.png", {type: "image/png"})], text: "https://miescuadra.com"}).catch(x => { if (x.name !== "AbortError") di("No se pudo compartir. Descarga la imagen y mándala tú."); });
    if (b.tjc && hecha) navigator.clipboard.write([new ClipboardItem({"image/png": hecha.b})]).then(() => di("Imagen copiada. Pégala en el chat."), () => di("No se pudo copiar. Descárgala."));
  });
  window.tarjeta = {boton, abre, dibuja};
  if (data) draw();
})();
