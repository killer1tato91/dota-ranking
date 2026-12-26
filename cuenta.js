// Tu cuenta arriba a la derecha, con tu foto de Steam. Abre «Mi perfil», que ya no va en la fila del menú.
(() => {
  "use strict";
  const EN = !!window.idioma?.en, T = (es, en) => EN ? en : es, top = document.querySelector("header.top"); if (!top) return;
  document.head.insertAdjacentHTML("beforeend", `<style>
#tabs>[data-v="perfil"]{display:none}
#micuenta{display:inline-flex;align-items:center;gap:9px;max-width:210px;min-height:0;padding:3px 14px 3px 3px;border-radius:999px;border:1px solid #f2b63c88;background:#22162ccc;font-weight:700;font-size:16px;white-space:nowrap}#micuenta .fot{width:36px;height:36px;border-radius:50%;flex:none;object-fit:cover;background:#4a2458;box-shadow:0 0 0 2px #f2b63c}#micuenta span{overflow:hidden;text-overflow:ellipsis}#micuenta:hover,#micuenta:focus-visible{border-color:#f2b63c;box-shadow:0 0 18px #f2b63c66;color:#ffd873}#micuenta[aria-pressed=true]{background:var(--gold);color:var(--ink)}
.top:not(:has(#appfija)) #micuenta{margin-left:auto}#micuenta~#idioma{margin-left:0!important}
@media(max-width:700px){#micuenta{padding:2px}#micuenta span{display:none}#micuenta.sin span{display:inline}#micuenta.sin{padding-right:12px}#micuenta .fot{width:34px;height:34px}}
</style>`);
  const STEAM = '<svg class="fot" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="13.500" r="6" fill="#f3eaf6"/><path fill="#f3eaf6" d="M6.500 30Q8 21.500 18 21.500T29.500 30Q24.500 35 18 35T6.500 30Z"/></svg>';
  const b = document.createElement("button"); b.type = "button"; b.id = "micuenta"; b.dataset.v = "perfil"; b.dataset.es = "1"; const i = $("idioma"); i ? i.before(b) : top.append(b);
  // La suscripción, siempre a la vista para quien no la tiene. Lleva a los tres planes.
  { const EN = !!window.idioma?.en, t = EN ? "Subscribe" : "Suscribirme", q = document.createElement("button"); q.type = "button"; q.id = "bsusc"; q.dataset.es = "1"; q.hidden = true; q.setAttribute("aria-label", t); q.innerHTML = `<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="currentColor" d="M3 7l5 4 4-7 4 7 5-4-2 11H5L3 7Zm2 13h14v2H5v-2Z"/></svg><span>${t}</span>`; b.before(q);
    document.head.insertAdjacentHTML("beforeend", "<style>#bsusc{display:inline-flex;align-items:center;gap:7px;min-height:0;padding:7px 15px;border-radius:999px;border:0;background:linear-gradient(180deg,#ffe08a,#f0a92e);color:#331a3c;font-weight:700;font-size:16px;white-space:nowrap}#bsusc:hover{background:#ffe9a8}#bsusc[hidden]{display:none}.top:not(:has(#appfija)) #bsusc:not([hidden]){margin-left:auto}.top:has(#bsusc:not([hidden])) #micuenta{margin-left:0!important}@media(max-width:700px){#bsusc{padding:8px 10px}#bsusc span{display:none}}</style>");
    q.onclick = () => { view = "premios"; draw(); scrollTo(0, 0); }; const mira = () => { q.hidden = !!window.suscrito?.(); }; setTimeout(mira, 3500); setInterval(mira, 4000); }
  let hecho = "";
  function pinta() {
    const mio = window.perfil?.mio?.() ? yo.id : 0, p = mio && data?.players.find(x => x.id === mio), img = p?.img || (mio && readJson("dota-foto", {})[mio]) || "", n = mio ? censor(p?.name || cfg.name || "") : "", k = [mio, img, n].join("|");
    if (p?.img) { const g = readJson("dota-foto", {}); if (g[mio] !== p.img) keep("dota-foto", {[mio]: p.img}); }
    b.setAttribute("aria-pressed", String(view === "perfil")); if (k === hecho) return; hecho = k;
    b.className = mio ? "" : "sin"; b.title = T("Mi perfil", "My profile"); b.setAttribute("aria-label", mio ? T(`Mi perfil: ${n}`, `My profile: ${n}`) : T("Entrar", "Sign in"));
    b.innerHTML = `${/^https:\/\//.test(img) ? `<img class="fot" src="${esc(img)}" alt="" referrerpolicy="no-referrer">` : STEAM}<span>${mio ? esc(n || T("Mi perfil", "My profile")) : T("Entrar", "Sign in")}</span>`; const f = b.querySelector("img"); if (f) f.onerror = () => { f.outerHTML = STEAM; };
  }
  const draw0 = draw; draw = function () { draw0(); pinta(); }; pinta(); setInterval(pinta, 5000);
})();
