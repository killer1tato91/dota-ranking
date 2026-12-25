// Rachas: fuego en quien lleva victorias seguidas, hielo en quien lleva derrotas seguidas.
{
  document.head.insertAdjacentHTML("beforeend", `<style>
.fuego,.hielo{position:relative}
.fuego summary,.hielo summary{position:relative;border-radius:inherit}
.efx{position:absolute;inset:0;pointer-events:none;overflow:hidden;border-radius:inherit;z-index:0;mix-blend-mode:screen}
.fuego summary>*:not(.efx),.hielo summary>*:not(.efx){position:relative;z-index:1}
.fuego summary,.hielo summary{text-shadow:0 1px 3px #1a0a20,0 0 2px #1a0a20}.fuego summary .dim,.hielo summary .dim{color:#efe4f4}.fuego summary .mov.sube,.hielo summary .mov.sube{color:#b4f0d2}.fuego summary .mov.baja,.hielo summary .mov.baja{color:#ffc9b8}.rch{text-shadow:none}
@media(max-width:700px){summary .rch{margin-left:0}}
.rch{display:inline-flex;align-items:center;gap:4px;margin-left:8px;padding:1px 8px;border-radius:20px;font-size:13px;font-weight:700;white-space:nowrap;vertical-align:1px}
.rch svg{width:13px;height:13px;flex:none}
.fuego .rch{background:#ffb02e;color:#3a1206}.hielo .rch{background:#bfe9ff;color:#0f2e45}
.c .rch{margin:3px 0 0;align-self:flex-start}
.c .face .efx{border-radius:8px}.c.fuego{box-shadow:0 0 14px #ff7a2f}.c.hielo{box-shadow:0 0 14px #8fd8ff}
.c .face>*:not(.efx){z-index:1}.c .face{isolation:isolate}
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
      el.classList.add(k, n >= 7 ? "r7" : n >= 5 ? "r5" : n >= 3 ? "r3" : "r2"); el.dataset.racha = r;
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
