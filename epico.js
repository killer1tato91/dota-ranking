// El Diario, en grande: una noticia de portada con el héroe en movimiento y las demás con su escena. El texto lo escribe diario.js.
(() => {
  "use strict";
  const T = (es, en) => window.idioma?.en ? en : es, CDN = "https://cdn.cloudflare.steamstatic.com/apps/dota2/", slug = h => window.compras?.POR?.get(h)?.s || slugs[h] || "", cara = h => slug(h) ? `${CDN}images/dota_react/heroes/crops/${esc(slug(h))}.png` : "";
  document.head.insertAdjacentHTML("beforeend", `<style>
.npe{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr));gap:14px;margin:0 0 30px}.npe>h2{grid-column:1/-1;margin:14px 0 0}
.npe .n{--a:#b48cff;--b:#35225f;--c:#120b20;position:relative;isolation:isolate;overflow:hidden;border:0;border-radius:6px 20px 6px 20px;min-height:216px;padding:18px;display:flex;flex-direction:column;justify-content:flex-end;background:linear-gradient(115deg,var(--c) 20%,var(--b));box-shadow:0 10px 30px #0009,inset 0 0 0 1px color-mix(in srgb,var(--a) 45%,transparent);transition:transform .25s,box-shadow .25s}
.npe .n:hover{transform:translateY(-4px);box-shadow:0 18px 44px #000c,inset 0 0 0 2px var(--a),0 0 34px color-mix(in srgb,var(--a) 40%,transparent)}
.npe .fuego{--a:#ff8a3c;--b:#a53a12;--c:#1d0a10}.npe .oro{--a:#ffc94d;--b:#8a5a10;--c:#1c1020}.npe .sangre{--a:#ff5442;--b:#7a1318;--c:#15070d}.npe .ceniza{--a:#a9bcd6;--b:#3c4a63;--c:#0f111c}.npe .veneno{--a:#93e066;--b:#2c5c25;--c:#0b1210}
.npe .fo{position:absolute;inset:0;z-index:-2;overflow:hidden}.npe .fo::before{content:"";position:absolute;inset:-60% -20%;background:repeating-conic-gradient(from 0deg at 72% 46%,color-mix(in srgb,var(--a) 34%,transparent) 0 5deg,transparent 9deg 20deg);animation:rueda 70s linear infinite;mask:radial-gradient(circle at 72% 46%,#000 8%,transparent 52%)}@keyframes rueda{to{transform:rotate(360deg)}}
.npe .fo img,.npe .fo video{position:absolute;right:-6%;top:0;height:100%;width:78%;object-fit:cover;object-position:50% 16%;mask:linear-gradient(90deg,transparent 4%,#000 52%);animation:vive 9s ease-in-out infinite alternate;transform-origin:70% 40%}@keyframes vive{from{transform:scale(1.02)}to{transform:scale(1.12) translate(-1.5%,-1.5%)}}
.npe .ceniza .fo img,.npe .ceniza .fo video{filter:grayscale(.75) brightness(.8)}.npe .sangre .fo img,.npe .sangre .fo video{filter:saturate(.7) sepia(.35) hue-rotate(-32deg) brightness(.85)}.npe .veneno .fo img,.npe .veneno .fo video{filter:grayscale(.45) sepia(.3) hue-rotate(45deg) brightness(.85)}
.npe .fo::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,var(--c) 4%,transparent 78%),linear-gradient(90deg,var(--c),transparent 62%)}
.npe .n>canvas.chi{z-index:-1}
.npe .n b{font:900 27px/1.06 "Grenze Gotisch",Grenze,serif;color:#fff;text-shadow:0 2px 12px #000,0 0 26px color-mix(in srgb,var(--a) 65%,transparent);margin:0 0 7px;text-wrap:balance;overflow-wrap:anywhere;max-width:15em}.npe .n p{margin:0 0 6px;max-width:34em;text-shadow:0 1px 5px #000;font-size:18px}.npe .n .dim{color:color-mix(in srgb,var(--a) 70%,#fff);text-shadow:0 1px 4px #000}
.npe .pie2{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px}.npe .pie2 .tjb{display:inline-block;margin:0;background:#0007;border-color:color-mix(in srgb,var(--a) 60%,transparent)}.npe .pie2 .tjb:hover{background:var(--a);color:#160b1c}
.npe .n.port{grid-column:1/-1;min-height:clamp(380px,46vw,500px);padding:clamp(20px,3.4vw,40px);border-radius:8px 34px 8px 34px}.npe .port b{font-size:clamp(38px,6.2vw,76px);line-height:.96;max-width:10em}.npe .port p{font-size:clamp(18px,2vw,23px);max-width:26em}
.npe .port .fo img,.npe .port .fo video{right:-3%;width:64%;object-position:50% 20%}.npe .port .fo video{object-fit:contain;object-position:60% 100%;height:118%;top:-6%;mask:linear-gradient(90deg,transparent,#000 22%);opacity:0;transition:opacity .8s;animation:none}.npe .port .fo.vid video{opacity:1}.npe .port .fo.vid img{opacity:.0;transition:opacity .8s}
.npe .kda{display:flex;gap:clamp(16px,3vw,34px);margin:4px 0 12px}.npe .kda div{display:grid}.npe .kda strong{font:900 clamp(36px,5vw,60px)/.9 "Grenze Gotisch",Grenze,serif;color:var(--a);font-variant-numeric:lining-nums tabular-nums;text-shadow:0 0 24px color-mix(in srgb,var(--a) 55%,transparent)}.npe .kda span{font-size:15px;color:#e6dcef}
.npe .port.nace b{animation:cae .7s cubic-bezier(.15,.9,.3,1.1) backwards}.npe .port.nace .fo{animation:entraf 1s ease-out backwards}.npe .port.nace::after{content:"";position:absolute;inset:0;z-index:5;pointer-events:none;background:linear-gradient(100deg,transparent 35%,#ffffffcc 50%,transparent 65%);animation:tajo .75s .1s ease-in both}@keyframes cae{from{opacity:0;transform:scale(1.7);filter:blur(6px)}}@keyframes entraf{from{transform:translateX(9%) scale(1.12);filter:brightness(2.6)}}@keyframes tajo{from{transform:translateX(-110%)}to{transform:translateX(110%)}}
html.quieto .npe *,html.quieto .npe .n::after{animation:none!important}
.n.u{position:relative;isolation:isolate;overflow:hidden;border:0;border-radius:4px 14px 14px 4px;margin:0 0 10px;padding:12px 14px;border-left:5px solid var(--rad);background:#20122c}.n.u.bad{border-left-color:var(--dire)}.n.u::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#20122c 34%,#20122c66),var(--h,none) 100% 18%/72% auto no-repeat;transition:transform .5s}.n.u:hover::before{transform:scale(1.07)}
@media(max-width:700px){.npe .n.port{min-height:430px}.npe .port .fo img{width:100%;right:0;height:72%;mask:linear-gradient(0deg,transparent,#000 45%)}}
</style>`);
  const TONO = {espada: "fuego", escudo: "veneno", trofeo: "oro", cabeza: "sangre", lapida: "ceniza"}, tono = x => TONO[x.art] || "luna";
  const ratio = m => (m.kills + m.assists) / Math.max(1, m.deaths), peso = x => !x.m && x.art === "trofeo" ? 100 : !x.m && x.art === "escudo" ? 60 : x.art === "espada" ? 85 : x.art === "escudo" ? 80 : x.art === "cabeza" ? 78 : x.art === "trofeo" ? ratio(x.m) >= 5 ? 82 : 45 : x.art === "lapida" ? 40 : 10;
  const quien = x => data?.players.find(p => p.name === x.who), hero = x => x.m?.hero_id || recent[quien(x)?.id]?.[0]?.hero_id;
  function uno(x, port) {
    const s = slug(hero(x)), p = quien(x), m = x.m;
    return `<article class="n ${x.kind} ${tono(x)} ${port ? "port" : ""}" data-fx="${tono(x)}" ${port && s ? `data-vid="${esc(s)}"` : ""}><div class="fo">${s ? `<img alt="" loading="lazy" src="${cara(hero(x))}" onerror="this.remove()">` : ""}</div><b>${esc(x.title)}</b><p>${esc(x.text)}</p>${port && m ? `<div class="kda" data-es="1">${[[m.kills, T("asesinatos", "kills")], [m.deaths, T("muertes", "deaths")], [m.assists, T("asistencias", "assists")]].map(k => `<div><strong data-n="${+k[0]}">${+k[0]}</strong><span>${k[1]}</span></div>`).join("")}</div>` : ""}<div class="pie2">${x.at ? `<span class="dim">${ago(x.at)}</span>` : ""}${m && p ? window.tarjeta?.boton(p.id, m.match_id) || "" : ""}</div></article>`;
  }
  const antes = newsHtml; let vieja = null, clave = "", nacio = 0;
  newsHtml = n => {
    if (!n.length) return antes(n); const l = [...n], tope = Math.min(6, window.siguiendo?.mias?.() || l.length); let k = 0; for (let i = 1; i < tope; i++) if (peso(l[i]) > peso(l[k])) k = i; l.unshift(l.splice(k, 1)[0]);
    return `<div class="npe">${l.slice(0, 40).map((x, i) => uno(x, !i)).join("")}</div>`;
  };
  function vive(g) {
    g.querySelectorAll(".n[data-fx]").forEach(e => window.chispas?.pon(e, e.dataset.fx, e.classList.contains("port") ? 1.5 : .8));
    const p = g.querySelector(".port"), f = p?.querySelector(".fo"), s = p?.dataset.vid; if (!p) return;
    // El héroe se mueve de verdad en la portada; en teléfonos o con ahorro de datos se queda la imagen.
    if (s && !f.querySelector("video") && matchMedia("(min-width:900px)").matches && !navigator.connection?.saveData && !document.documentElement.classList.contains("quieto") && !(/Safari/.test(navigator.userAgent) && !/Chrome|Edg/.test(navigator.userAgent))) { const v = document.createElement("video"); Object.assign(v, {muted: true, loop: true, playsInline: true, src: `${CDN}videos/dota_react/heroes/renders/${s}.webm`}); v.addEventListener("canplay", () => { f.classList.add("vid"); v.play().catch(() => {}); }, {once: true}); v.addEventListener("error", () => v.remove()); f.append(v); }
    if (nacio || document.documentElement.classList.contains("quieto")) return; nacio = 1; p.classList.add("nace"); setTimeout(() => p.classList.remove("nace"), 1400);
    p.querySelectorAll("[data-n]").forEach((e, i) => { const n = +e.dataset.n, t0 = performance.now() + 450 + i * 160, c = t => { const k = Math.min(1, Math.max(0, (t - t0) / 700)); e.textContent = Math.round(n * (1 - (1 - k) ** 3)); if (k < 1 && e.isConnected) requestAnimationFrame(c); else e.textContent = n; }; requestAnimationFrame(c); });
  }
  // Al refrescar, si no cambió nada se deja lo que ya estaba, para no cortar el movimiento.
  const draw0 = draw; draw = function () {
    draw0(); const g = view === "news" && $("view").querySelector(".npe"); if (!g) { if (view !== "news") vieja = null; return; }
    if (g === vieja) return; const c = g.innerHTML; if (vieja && c === clave) { g.replaceWith(vieja); vieja.querySelectorAll("video").forEach(v => v.play().catch(() => {})); return; } clave = c; vieja = g; vive(g);
  };
  addEventListener("calma", () => document.querySelectorAll(".npe video").forEach(v => document.documentElement.classList.contains("quieto") ? v.pause() : v.play().catch(() => {})));
  window.epico = {cara}; if (data) draw();
})();
