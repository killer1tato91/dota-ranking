// La página en dos idiomas. Está escrita en español; en inglés, cada texto se cambia al aparecer con las listas de ingles-a.js e ingles-b.js.
(() => {
  const guardado = (() => { try { return localStorage.getItem("dota-idioma"); } catch {} })();
  const en = (guardado || (/^(es|ca|gl|eu)/i.test(navigator.language || "es") ? "es" : "en")) === "en";
  const exacto = new Map(), moldes = [], hecho = new Map();
  const codigo = s => { let a = 2166136261; for (const c of s) a = Math.imul(a ^ c.codePointAt(0), 16777619) >>> 0; return (a % 1679616).toString(36).padStart(4, "0"); };
  const ATR = ["placeholder", "aria-label", "title", "alt", "aria-roledescription", "label"];
  const AJENO = "#log .b,[data-es],script,style,textarea";   // lo que escribe la gente no se traduce

  function frase(s) {
    const x = exacto.get(codigo(s)); if (x !== undefined) return x;
    for (const [r, t] of moldes) {
      const m = r.exec(s); if (!m) continue;
      let i = 0; return t.replace(/~/g, () => di(m[++i] ?? ""));
    }
    const c = s.split(", ").map(x => exacto.get(codigo(x))); if (c.length > 1 && c.every(Boolean)) return c.join(", ");
    const p = /^(.{3,}?)([.…:]+)$/.exec(s);   // «hace 3 días.» usa la misma línea que «hace 3 días»
    return p ? frase(p[1]) + p[2] : s;
  }
  function di(s) {
    if (!en || !s || !/\p{L}{2}|\by\b/u.test(s)) return s;
    if (hecho.has(s)) return hecho.get(s);
    const [, a, t, z] = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), limpio = t.replace(/\s+/g, " ");
    // Primero frase por frase; si ninguna está en la lista, el texto entero.
    const partes = limpio.split(/(?<=[.!?…])\s+(?=[\p{Lu}¿¡«\d~])/u);
    let r = exacto.get(codigo(limpio)) ?? partes.map(frase).join(" ");
    if (r === limpio && partes.length > 1) r = frase(limpio);
    r = r === limpio ? s : a + r + z;
    if (hecho.size > 5000) hecho.clear();
    hecho.set(s, r); return r;
  }
  function pasa(n) {
    if (n.nodeType === 3) { if (n.parentElement?.closest(AJENO)) return; const r = di(n.data); if (r !== n.data) n.data = r; return; }
    if (n.nodeType !== 1 && n.nodeType !== 9) return;
    if (n.nodeType === 1) { if (n.closest("[data-es],script,style")) return; atributos(n); }
    const w = (n.ownerDocument || n).createTreeWalker(n, 5); let x; const l = [];
    while ((x = w.nextNode())) l.push(x);
    for (const x of l) if (x.nodeType === 1) { if (!x.closest("[data-es]")) atributos(x); } else pasa(x);
  }
  function atributos(e) { for (const k of ATR) { const v = e.getAttribute(k); if (v) { const r = di(v); if (r !== v) e.setAttribute(k, r); } } }
  function mira(doc) {
    if (!en) return;
    pasa(doc.body);
    new MutationObserver(ms => { for (const m of ms) if (m.type === "childList") m.addedNodes.forEach(pasa); else if (m.type === "attributes") { if (!m.target.closest("[data-es]")) atributos(m.target); } else pasa(m.target); })
      .observe(doc.body, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR});
  }
  function boton() {
    const b = document.createElement("div"); b.id = "idioma"; b.dataset.es = "1"; b.setAttribute("role", "group"); b.setAttribute("aria-label", en ? "Language" : "Idioma");
    b.innerHTML = [["es", "Español"], ["en", "English"]].map(([k, n]) => `<button lang="${k}" aria-label="${n}" title="${n}" aria-pressed="${(k === "en") === en}" data-idi="${k}">${k.toUpperCase()}</button>`).join("");
    b.addEventListener("click", e => {
      const k = e.target.closest("[data-idi]")?.dataset.idi; if (!k || (k === "en") === en) return;
      try { localStorage.setItem("dota-idioma", k); } catch {}
      location.reload();
    });
    document.querySelector("header.top").append(b);
  }
  function empieza() {
    for (const parte of [...window.INGLES || []].reverse()) for (const l of parte.split("\n")) {
      const k = l.indexOf("|");
      if (k < 0) { if (l[4] === " ") exacto.set(l.slice(0, 4), l.slice(5)); continue; }
      const es = l.slice(0, k), hueco = es === "~ de ~" ? "([\\d.,]+)" : "(.+?)";
      moldes.push([new RegExp("^" + es.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/~/g, hueco) + "$", "u"), l.slice(k + 1), es.replace(/~/g, "").length]);
    }
    moldes.sort((a, b) => b[2] - a[2]);
    mira(document);
  }
  window.idioma = {en, di, mira, empieza};
  const est = document.createElement("style"); est.textContent = "#idioma{display:flex;margin-left:auto}#idioma button{padding:4px 9px;font-size:14px;min-width:0;border-radius:0}#idioma button:first-child{border-radius:6px 0 0 6px}#idioma button:last-child{border-radius:0 6px 6px 0;border-left:0}html[lang=en] .big:not(:empty)::after{content:\"win rate\"}@media(max-width:760px){.top nav{order:3}.top{column-gap:8px}.top h1{font-size:27px}#monedero{padding:4px 9px;gap:6px!important;font-size:14px}#idioma button{padding:4px 8px;border-radius:6px!important;border-left:1px solid var(--line)!important}#idioma button[aria-pressed=true]{display:none}}";
  document.head.append(est); boton();
  if (!en) return;
  document.documentElement.lang = "en";
  for (const k of ["confirm", "alert", "prompt"]) { const f = window[k].bind(window); window[k] = (t, ...r) => f(di(String(t ?? "")), ...r); }
  for (const [P, l] of [[Date.prototype, ["toLocaleString", "toLocaleDateString", "toLocaleTimeString"]], [Number.prototype, ["toLocaleString"]]])
    for (const k of l) { const f = P[k]; P[k] = function (loc, o) { return f.call(this, loc === "es" ? "en" : loc, o); }; }
  document.write('<script src="ingles-a.js?v=1"><\/script><script src="ingles-b.js?v=1"><\/script><script src="ingles-c.js?v=1"><\/script><script src="ingles-e.js?v=4"><\/script><script src="ingles-f.js?v=2"><\/script><script src="ingles-d.js?v=3"><\/script><script>idioma.empieza()<\/script>');
})();
