// El cartel de un torneo: una imagen ancha con el nombre, la fecha y los premios. Al crear el torneo se manda al servidor y sale en los anuncios de Discord (servidor/anuncia.js).
// Cualquiera puede verlo y guardarlo desde la página del torneo.
(() => {
  "use strict";
  const L = window.lobby; if (!L?.manda) return;
  const EN = !!window.idioma?.en, T = (es, en) => EN ? en : es, W = 1600, H = 900, F = "Grenze, Georgia, serif", G = '"Grenze Gotisch", Grenze, serif';
  document.head.insertAdjacentHTML("beforeend", `<style>#cart{border:0;border-radius:16px;background:var(--panel);color:var(--text);padding:14px;width:min(1000px,calc(100vw - 20px));max-height:calc(100dvh - 20px);overflow:auto}#cart::backdrop{background:#0b0412dd}#cart img{display:block;width:100%;height:auto;border-radius:8px;aspect-ratio:16/9;background:#160d18}#cart .bar{margin:12px 0 0}</style>`);
  // Cada torneo lleva un número que da el servidor y no se repite. De ahí salen los dos héroes, los colores y el fondo: 400 parejas, y los héroes tardan unos 20 torneos en volver a salir.
  const IZQ = ["juggernaut", "phantom_assassin", "crystal_maiden", "windrunner", "ember_spirit", "drow_ranger", "invoker", "sniper", "mirana", "monkey_king", "templar_assassin", "legion_commander", "storm_spirit", "luna", "lina", "void_spirit", "hoodwink", "vengefulspirit", "marci", "pudge"];
  const DER = ["axe", "sven", "queenofpain", "antimage", "dragon_knight", "nevermore", "skeleton_king", "earthshaker", "rubick", "terrorblade", "mars", "tiny", "slark", "omniknight", "spectre", "huskar", "medusa", "kunkka", "ursa", "troll_warlord"];
  const COL = [["#ff7a3c", "#8a1f14"], ["#5fb8ff", "#173a80"], ["#ffc94d", "#7a3a0c"], ["#b07aff", "#3d1a80"], ["#6fe0a8", "#0f4a4a"], ["#ff6a8c", "#6d1440"], ["#ffb347", "#5a1660"], ["#7fe3f0", "#134a6b"], ["#ff8a4a", "#1d3c86"], ["#d6e86a", "#3f4d10"], ["#f08cff", "#5b1470"]];
  const reparte = n => { const q = Math.floor(n / 20) % 20, v = Math.floor(n / 400); return [IZQ[n % 20], DER[(n + q) % 20], ...COL[(n + q + v) % COL.length], (n + q + v) % 4]; };
  const foto = s => new Promise(si => { const i = new Image(), t = setTimeout(() => si(null), 7000); i.onload = () => { clearTimeout(t); si(i); }; i.onerror = () => { clearTimeout(t); si(null); }; i.src = "/api/heroe/" + s; });
  const premios5 = v => { if (!v.ins && !v.pase) return null; const n = v.ins || v.parts.length, q = Math.floor(n * 5 * (window.monedas?.E?.pase || 100) * (100 - (v.pct ?? 10)) / 100); return (v.rep || [50, 30, 20]).map(p => Math.floor(Math.floor(q * p / 100) / 5)); };

  async function dibuja(id, v) {
    await Promise.all([`900 100px ${G}`, `700 40px ${F}`, `500 40px ${F}`].map(f => document.fonts.load(f, "Copa á 0"))).catch(() => {});
    const num = Number.isInteger(v.car) && v.car >= 0 ? v.car : Math.abs(mix("cartel" + id)) % 400, [h1, h2, a, b, tipo] = reparte(num); let az = (num + 1) * 48271 % 2147483646 + 1; const R = () => (az = az * 16807 % 2147483647) / 2147483647, [f1, f2] = await Promise.all([foto(h1), foto(h2)]);
    const c = document.createElement("canvas"), x = c.getContext("2d"); c.width = W; c.height = H;
    const lin = (x0, y0, x1, y1, ...p) => { const q = x.createLinearGradient(x0, y0, x1, y1); p.forEach(([t, k]) => q.addColorStop(t, k)); return q; }, rad = (X, Y, r, ...p) => { const q = x.createRadialGradient(X, Y, 0, X, Y, r); p.forEach(([t, k]) => q.addColorStop(t, k)); return q; };
    x.fillStyle = lin(0, 0, W, H, [0, "#160a1e"], [.5, b], [1, "#160a1e"]); x.fillRect(0, 0, W, H);
    // Cuatro fondos: rayos, luna, haces de luz y escudos.
    x.save(); if (tipo === 0) { x.translate(W / 2, 380); x.globalAlpha = .13; x.fillStyle = a; for (let i = 0; i < 26; i++) { const t = i / 26 * Math.PI * 2, w = .04 + R() * .06; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(t - w) * 1400, Math.sin(t - w) * 1400); x.lineTo(Math.cos(t + w) * 1400, Math.sin(t + w) * 1400); x.fill(); } }
    if (tipo === 1) { x.globalAlpha = .5; x.fillStyle = rad(W / 2, 330, 420, [0, a], [.93, a + "66"], [1, a + "00"]); x.beginPath(); x.arc(W / 2, 330, 420, 0, 7); x.fill(); x.globalAlpha = .7; x.fillStyle = "#160a1e"; for (const [y0, h] of [[560, 190], [640, 130]]) { x.beginPath(); x.moveTo(0, H); for (let X = 0; X <= W; X += 80) x.lineTo(X, y0 + 90 - R() * h); x.lineTo(W, H); x.fill(); } }
    if (tipo === 2) for (let i = 0; i < 11; i++) { const X = R() * W * 1.2 - 100, w = 30 + R() * 120; x.globalAlpha = .1 + R() * .16; x.fillStyle = lin(0, 0, 0, H, [0, a], [1, a + "00"]); x.beginPath(); x.moveTo(X, 0); x.lineTo(X + w, 0); x.lineTo(X + w - 260, H); x.lineTo(X - 340, H); x.fill(); }
    if (tipo === 3) { x.strokeStyle = a; const e = new Path2D("M0 -70L62 -48Q62 34 0 72Q-62 34 -62 -48Z"); for (let i = 7; i > 0; i--) { x.save(); x.translate(W / 2, 400); x.scale(i * 1.9, i * 1.9); x.lineWidth = 3 / i; x.globalAlpha = .5 - i * .05; x.stroke(e); x.restore(); } }
    x.restore();
    x.fillStyle = rad(W / 2, 380, 700, [0, a + "aa"], [.4, a + "44"], [1, a + "00"]); x.fillRect(0, 0, W, H);
    // Cada héroe a su lado y mirando al centro. Se quita el borde vacío para que todos salgan igual de grandes.
    const pon = (f, izq) => {
      if (!f) return; const q = 120, z = document.createElement("canvas"), y = z.getContext("2d", {willReadFrequently: true}); z.width = z.height = q; y.drawImage(f, 0, 0, q, q); const d = y.getImageData(0, 0, q, q).data; let x0 = q, y0 = q, x1 = 0, y1 = 0;
      for (let i = 0; i < q * q; i++) if (d[i * 4 + 3] > 40) { const X = i % q, Y = i / q | 0; x0 = Math.min(x0, X); x1 = Math.max(x1, X + 1); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y + 1); } if (x1 <= x0) { x0 = y0 = 0; x1 = y1 = q; }
      const fx = x0 / q * f.width, fy = y0 / q * f.height, fw = (x1 - x0) / q * f.width, fh = (y1 - y0) / q * f.height, e = Math.min(840 / fh, 960 / fw), w = fw * e, h = fh * e, cx = izq ? 265 : W - 265;
      x.save(); x.shadowColor = "#000d"; x.shadowBlur = 50; x.shadowOffsetY = 20; x.drawImage(f, fx, fy, fw, fh, cx - w / 2, 890 - h, w, h); x.restore();
    }; pon(f1, true); pon(f2, false);
    // Sombra en el centro y abajo, para que las letras se lean en un teléfono.
    x.fillStyle = lin(250, 0, W - 250, 0, [0, "#12081a00"], [.24, "#12081ad0"], [.76, "#12081ad0"], [1, "#12081a00"]); x.fillRect(250, 0, W - 500, H); x.fillStyle = lin(0, 560, 0, H, [0, "#12081a00"], [.5, "#12081ae0"], [1, "#12081a"]); x.fillRect(0, 560, W, H - 560);
    x.save(); x.globalCompositeOperation = "lighter"; for (let i = 0; i < 120; i++) { const X = R() * W, Y = R() * H, r = 1.5 + R() ** 4 * 10; x.globalAlpha = (.2 + R() * .55) * (X > 380 && X < W - 380 ? .35 : 1); x.fillStyle = rad(X, Y, r * 2.6, [0, "#fff"], [.3, a], [1, a + "00"]); x.fillRect(X - r * 3, Y - r * 3, r * 6, r * 6); } x.restore();
    const di = (t, X, Y, tam, col, fam = G, peso = 900, max = 860) => { do x.font = `${peso} ${tam}px ${fam}`; while (x.measureText(t).width > max && (tam -= 2) > 24); x.textAlign = "center"; x.save(); x.shadowColor = "#000"; x.shadowBlur = 16; x.shadowOffsetY = 4; x.fillStyle = col; x.fillText(t, X, Y); x.fillText(t, X, Y); x.restore(); return tam; };
    // El escudo y de quién es.
    x.save(); x.translate(W / 2 - 36, 34); x.scale(.375, .375); x.fillStyle = "#f3b83f"; x.fill(new Path2D("M96 26L158 48Q158 130 96 168Q34 130 34 48Z")); x.fillStyle = "#331a3c"; x.fill(new Path2D("M96 48L140 64Q138 122 96 148Q54 122 52 64Z")); x.restore();
    di("La Escuadra", W / 2, 152, 58, "#ffc94d");
    // El nombre: en una línea si cabe grande; si no, en dos.
    const n = censor(v.n), pal = n.split(" "); x.font = `900 100px ${G}`; let li = [n]; if (x.measureText(n).width > 800 && pal.length > 1) { let m = 1, best = 1e9; for (let i = 1; i < pal.length; i++) { const d = Math.max(x.measureText(pal.slice(0, i).join(" ")).width, x.measureText(pal.slice(i).join(" ")).width); if (d < best) { best = d; m = i; } } li = [pal.slice(0, m).join(" "), pal.slice(m).join(" ")]; }
    const oro = lin(0, 200, 0, 440, [0, "#fff"], [.5, "#ffe9ad"], [1, a]); if (li.length > 1) { di(li[0], W / 2, 290, 142, oro); di(li[1], W / 2, 424, 142, oro); } else di(li[0], W / 2, 366, 190, oro);
    const f = Number.isFinite(v.ini) && v.ini > 0 ? new Date(v.ini) : null, loc = (l, o) => f.toLocaleString(l, {timeZone: "America/New_York", ...o});
    if (f) { const dia = loc("es", {weekday: "long", day: "numeric", month: "long"}); di(dia[0].toUpperCase() + dia.slice(1), W / 2, 512, 62, "#fff", F, 700); di(loc("en-US", {hour: "numeric", minute: "2-digit"}) + ", hora de Nueva York / New York time", W / 2, 562, 36, "#eadff0", F, 500); }
    const P = premios5(v), eq = v.ins || (v.u === "g" ? v.parts.length : 0);
    if (P) {
      di(`Premio por jugador con ${eq} equipos / Prize per player with ${eq} teams`, W / 2, 622, 34, a, F, 700, 1100);
      [["2", P[1], W / 2 - 400, "#dfe6f2"], ["1", P[0], W / 2, "#ffd257"], ["3", P[2], W / 2 + 400, "#f0a878"]].forEach(([p, num, X, col]) => { const g = p === "1"; di({1: "1er lugar", 2: "2do lugar", 3: "3er lugar"}[p], X, 672, g ? 42 : 36, "#eadff0", F, 700); di(num.toLocaleString("es"), X, g ? 762 : 748, g ? 106 : 84, col); di("ESCUDO", X, g ? 812 : 794, 30, "#eadff0", F, 700); });
    } else di({ko: "Eliminación directa / Single elimination", gr: "Grupos y eliminación / Groups and knockout", li: "Liga / League"}[v.f] || "", W / 2, 700, 46, "#eadff0", F, 700, 1200);
    di("miescuadra.com", W / 2, 860, 42, "#ffc94d");
    x.lineJoin = "miter"; x.strokeStyle = lin(0, 0, W, H, [0, "#fff3c4"], [.3, a], [.6, b], [1, "#fff3c4"]); const mar = (o, q) => { x.beginPath(); x.moveTo(o + q, o); x.lineTo(W - o, o); x.lineTo(W - o, H - o - q); x.lineTo(W - o - q, H - o); x.lineTo(o, H - o); x.lineTo(o, o + q); x.closePath(); x.stroke(); }; x.lineWidth = 9; mar(14, 50); x.lineWidth = 2; mar(28, 46);
    return new Promise(si => c.toBlob(si, "image/jpeg", .9));
  }

  // Un torneo recién creado espera a su cartel, como mucho 12 segundos. Si algo falla se crea igual, y el anuncio sale sin él.
  const nuevo = (k, v) => /^t:[\w-]{1,12}$/.test(k) && v && !v.pase && (v.ins || v.real) && Date.now() - v.at < 8000, van = new Set();
  const sube = (id, v) => Promise.race([dibuja(id, v).then(b => b && fetch("/api/cartel?t=" + id, {method: "POST", headers: {"Content-Type": "image/jpeg"}, body: b, signal: AbortSignal.timeout(9000)})), new Promise(f => setTimeout(f, 12000))]).catch(() => {});
  const numero = () => fetch("/api/cartel?n=1", {cache: "no-store", signal: AbortSignal.timeout(5000)}).then(r => r.ok ? r.json() : {}).then(d => Number.isInteger(d.n) ? d.n : undefined).catch(() => undefined);
  const con = async (k, v, sigue) => { const id = k.slice(2); if (!nuevo(k, v) || van.has(id)) return sigue(v); van.add(id); const n = await numero(), w = n === undefined ? v : {...v, car: n}; await sube(id, w); sigue(w); };
  const manda0 = L.manda, put0 = put; L.manda = o => o?.k === "tor" ? con(String(o.c), o.v, v => manda0({...o, v})) : manda0(o); put = function (k, v) {
    if (nuevo(k, v) && !van.has(k.slice(2)) && !shared[k] && formulario) v = {...v, parts: sortea(v.parts, v.f, !!formulario.elements.s?.value)};   // el sorteo mira el formulario, que ya no estará cuando llegue el cartel
    con(k, v, w => { put0(k, w); if (van.has(k.slice(2)) && w) draw(); }); };

  // ---- verlo en la página ----
  let url = ""; const d = document.createElement("dialog"); d.id = "cart"; d.dataset.es = "1"; d.setAttribute("aria-label", T("Cartel del torneo", "Tournament poster")); document.body.append(d); d.addEventListener("close", () => { URL.revokeObjectURL(url); url = ""; d.textContent = ""; }); d.addEventListener("click", e => { if (e.target === d) d.close(); });
  async function abre(id, v) { const b = await dibuja(id, v); if (!b) return; url = URL.createObjectURL(b); d.innerHTML = `<img src="${url}" alt="${T("Cartel de", "Poster for")} ${esc(censor(v.n))}"><div class="bar"><a class="go2" download="torneo-${id}.jpg" href="${url}" style="text-decoration:none">${T("Guardar la imagen", "Save the image")}</a><button data-cartx="1">${T("Cerrar", "Close")}</button></div>`; if (!d.open) d.showModal(); }
  const draw0 = draw; draw = function () { draw0(); if (view !== "cup" || !abierto) return; const t = listaTorneos().find(x => x.id === abierto), c = t && (t.ins || t.real) && document.querySelector("#view .tor .cab"); if (c && !c.querySelector("[data-cartel]")) c.insertAdjacentHTML("beforeend", `<button data-cartel="${t.id}" data-es="1">${T("Ver el cartel", "See the poster")}</button>`); };
  document.addEventListener("click", e => { const b = e.target.closest?.("button")?.dataset; if (b?.cartx) d.close(); if (b?.cartel) { const t = listaTorneos().find(x => x.id === b.cartel); if (t) abre(t.id, t); } });
  window.cartel = {dibuja, abre, reparte};
})();
