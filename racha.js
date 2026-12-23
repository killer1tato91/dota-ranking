// Rachas: fuego en quien lleva victorias seguidas, hielo en quien lleva derrotas seguidas.
{
  const url = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  const llama = (c, d) => url(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40" viewBox="0 0 120 40" preserveAspectRatio="none"><path fill="${c}" d="${d}"/></svg>`);
  const F1 = llama("#ff6a1f", "M0 40V26Q6 24 7 12Q15 18 15 27Q21 22 20 6Q33 17 32 28Q38 25 38 16Q46 22 47 29Q54 24 52 9Q66 18 66 29Q72 26 73 14Q81 21 81 28Q88 22 86 3Q101 16 100 28Q106 25 107 15Q114 20 120 26V40Z");
  const F2 = llama("#ffc93c", "M0 40V33Q8 31 9 22Q17 28 18 34Q25 30 25 19Q34 27 35 34Q43 31 44 24Q51 29 52 34Q60 30 59 18Q70 27 70 34Q78 31 79 23Q86 29 87 34Q94 30 94 20Q104 28 104 34Q112 32 120 33V40Z");
  const H1 = llama("#a9e2ff", "M0 0H120V7Q116 8 115 22Q111 9 106 9Q102 10 100 31Q96 11 90 9Q86 9 84 18Q81 8 74 8Q69 9 67 27Q63 10 57 9Q52 9 50 16Q47 8 40 8Q36 9 34 34Q29 11 23 9Q19 9 17 20Q13 8 8 8Q4 8 0 7Z");
  const N = url('<svg xmlns="http://www.w3.org/2000/svg" width="90" height="60"><g fill="#e8f7ff"><circle cx="12" cy="10" r="1.8"/><circle cx="40" cy="34" r="1.3"/><circle cx="66" cy="14" r="2"/><circle cx="82" cy="46" r="1.4"/><circle cx="24" cy="50" r="1.6"/></g></svg>');
  document.head.insertAdjacentHTML("beforeend", `<style>
.fuego,.hielo{position:relative}
.fuego summary,.hielo summary{position:relative;border-radius:inherit}
.efx{position:absolute;inset:0;pointer-events:none;overflow:hidden;border-radius:inherit;z-index:0}
.fuego summary>*:not(.efx),.hielo summary>*:not(.efx){position:relative;z-index:1}
body:has(#fondo.quieto) .efx::before,body:has(#fondo.quieto) .efx::after{animation-play-state:paused}
.fuego .efx{background:linear-gradient(0deg,#ff5a1f55,#ff5a1f18 60%,transparent)}
.fuego .efx::before,.fuego .efx::after{content:"";position:absolute;left:-120px;right:0;bottom:-2px;height:var(--h,20px);background:${F1} 0 100%/120px 100% repeat-x;transform-origin:50% 100%;opacity:.38;animation:flama 2.6s linear infinite,aviva .7s ease-in-out infinite alternate}
.fuego .efx::after{height:calc(var(--h,20px)*.62);background-image:${F2};opacity:.3;animation-duration:1.9s,.5s;animation-direction:reverse,alternate}
.hielo .efx{background:linear-gradient(180deg,#8fd8ff3d,#8fd8ff12 60%,transparent)}
.hielo .efx::before{content:"";position:absolute;left:0;right:0;top:-1px;height:var(--h,16px);background:${H1} 0 0/120px 100% repeat-x;opacity:.55}
.hielo .efx::after{content:"";position:absolute;left:0;right:0;top:-60px;bottom:0;background:${N};opacity:.32;animation:nieva 5s linear infinite}
.fuego summary,.hielo summary{text-shadow:0 1px 3px #1a0a20,0 0 2px #1a0a20}.fuego summary .dim,.hielo summary .dim{color:#efe4f4}.fuego summary .mov.sube,.hielo summary .mov.sube{color:#b4f0d2}.fuego summary .mov.baja,.hielo summary .mov.baja{color:#ffc9b8}.rch{text-shadow:none}
.c .face .efx::before{opacity:.8}.c .face .efx::after{opacity:.7}
@media(max-width:700px){summary .rch{margin-left:0}}
.r2{--h:13px}.r3{--h:20px}.r5{--h:30px}
.hielo.r2{--h:9px}.hielo.r3{--h:14px}.hielo.r5{--h:22px}
.fuego.r5{outline:1px solid #ff8a3c;outline-offset:-1px}.hielo.r5{outline:1px solid #9bdcff;outline-offset:-1px}
.rch{display:inline-flex;align-items:center;gap:4px;margin-left:8px;padding:1px 8px;border-radius:20px;font-size:13px;font-weight:700;white-space:nowrap;vertical-align:1px}
.rch svg{width:13px;height:13px;flex:none}
.fuego .rch{background:#ffb02e;color:#3a1206}.hielo .rch{background:#bfe9ff;color:#0f2e45}
.c .rch{margin:3px 0 0;align-self:flex-start}
.c .face .efx{border-radius:8px}.c.fuego{box-shadow:0 0 14px #ff7a2f}.c.hielo{box-shadow:0 0 14px #8fd8ff}
.c .face>*:not(.efx){z-index:1}.c .face{isolation:isolate}
@keyframes flama{to{transform:translateX(120px)}}
@keyframes aviva{to{height:calc(var(--h,20px)*1.18)}}
@keyframes nieva{to{transform:translateY(60px)}}
</style>`);
  const dib = {fuego: "M13 1Q14 7 18 10Q21 14 20 17Q18 23 12 23Q5 23 4 16Q4 11 8 8Q8 12 10 13Q13 8 13 1Z", hielo: "M11 1H13V7L17 4L18 6L13 9.5V11L19 8L20 10L15 12L20 14L19 16L13 13V14.5L18 18L17 20L13 17V23H11V17L7 20L6 18L11 14.5V13L5 16L4 14L9 12L4 10L5 8L11 11V9.5L6 6L7 4L11 7Z"};
  const racha = p => { const m = p.m; if (!m.length) return 0; const g = won(m[0]); let n = 1; while (n < m.length && won(m[n]) === g) n++; return g ? n : -n; };
  const lista0 = drawList;
  drawList = function () {
    lista0();
    const s = rankAll();
    document.querySelectorAll("#list details[data-id], #list .c").forEach(el => {
      const p = s.find(x => x.id === +(el.dataset.id || el.querySelector("[data-card]")?.dataset.card)), r = p ? racha(p) : 0, n = Math.abs(r);
      if (n < 2) return;
      const k = r > 0 ? "fuego" : "hielo", carta = !el.matches("details");
      el.classList.add(k, n >= 5 ? "r5" : n >= 3 ? "r3" : "r2");
      const txt = `<span class="rch"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${dib[k]}"/></svg>${n} ${r > 0 ? "victorias" : "derrotas"} seguidas</span>`;
      if (carta) { el.querySelector(".face").insertAdjacentHTML("afterbegin", '<span class="efx" aria-hidden="true"></span>'); el.querySelector(".nm").insertAdjacentHTML("afterend", txt); }
      else {
        el.querySelector("summary").insertAdjacentHTML("afterbegin", '<i class="efx" aria-hidden="true"></i>');
        el.querySelector("summary br").insertAdjacentHTML("beforebegin", txt);
      }
    });
  };
}
if (data) draw();
