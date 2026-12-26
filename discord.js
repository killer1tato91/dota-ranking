// El enlace a la comunidad en Discord: arriba en PC y en el pie en todas partes.
(() => {
  "use strict";
  const U = "https://discord.gg/S7hmdB3u88", EN = !!window.idioma?.en, g = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="currentColor" d="M3 3h14v10H9l-4 4v-4H3Zm16 5h2v10h-2v3l-3-3H9v-2l1-1h9Z"/></svg>';
  document.head.insertAdjacentHTML("beforeend", "<style>#dscb{display:none;align-items:center;gap:6px;padding:4px 12px;font-size:15px;line-height:1.5;white-space:nowrap;border:1px solid #7d5c8a;border-radius:10px;color:inherit;text-decoration:none}#dscb:hover,#dscb:focus-visible{border-color:var(--gold);color:var(--gold)}@media(min-width:1000px){#dscb{display:inline-flex;margin-left:auto}#dscb~#appfija,#dscb~#bsusc,#dscb~#idioma{margin-left:0}}</style>");
  const a = document.createElement("a"); Object.assign(a, {id: "dscb", href: U, target: "_blank", rel: "noopener", innerHTML: g + "Discord", title: EN ? "Join our Discord community" : "Entra a nuestra comunidad en Discord"}); const b = document.getElementById("appfija") || document.getElementById("bsusc") || document.getElementById("idioma"); b ? b.before(a) : document.querySelector("header.top")?.append(a);
})();
