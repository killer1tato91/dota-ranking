// Dos personas en la misma computadora: cada cuenta de Steam guarda aquí lo suyo por separado (a quién sigue, su rival, su wallet, sus ajustes).
// Al entrar otra cuenta se aparta lo de la anterior y se trae lo de esta. Lo llama soy() en duenos.js, antes de pintar nada de la cuenta nueva.
window.cuentas = (() => {
  "use strict";
  const DE = "dota-de", MIAS = ["dota-sigo", "dota-diario", "dota-mios", "dota-ocultos", "dota-premios", "dota-pasos", "dota-pasos-ana", "dota-notas", "dota-notas-t", "dota-riv", "dota-fondo", "dota-wallet", "dota-copia", "dota-canje", "dota-compras", "dota-arma", "dota-busca", "dota-busco", "dota-noinv", "dota-vista", "dota-visto", "dota-evento", "dota-reto", "dota-reto-hecho", "dota-premio-mudo", "dota-relojes", "dota-pipch", "dota-viaja", "dota-canales", "dota-bienvenida", "dota-reco-graba", "dota-reco-ven", "dota-pub", "dota-pub-auto", "maz-sigue", "maz-mejor", "maz-abre", "maz-visto", "dota-ambito"];
  const S = localStorage, caja = (id, k) => `cta:${id}:${k}`;
  function cambia(id) {
    let de = 0; try { de = +S.getItem(DE) || +JSON.parse(S.getItem("dota-dueno") || "null")?.id || 0; if (!de || de === id) { if (S.getItem(DE) !== String(id)) S.setItem(DE, id); return false; } } catch (e) { return false; }
    const puse = [];
    try {
      // Primero se copia todo lo de la cuenta anterior; solo si cupo entero se toca lo que está a la vista.
      for (const k of MIAS) { const v = S.getItem(k), c = caja(de, k); if (v === null) S.removeItem(c); else { S.setItem(c, v); puse.push(c); if (S.getItem(c) !== v) throw Error("copia"); } }
      S.setItem(DE, id); if (S.getItem(DE) !== String(id)) throw Error("marca");
    } catch (e) { puse.forEach(c => { try { S.removeItem(c); } catch (x) {} }); return false; }
    for (const k of MIAS) { const v = S.getItem(caja(id, k)); if (v === null) S.removeItem(k); else S.setItem(k, v); }
    // Lo que esta página ya tenía en memoria es de la otra cuenta: que no lo vuelva a escribir antes de recargar.
    Storage.prototype.setItem = () => {}; location.reload(); return true;
  }
  return {cambia, MIAS};
})();
