// La voz de los avisos: frases grabadas de antemano (voz/es, voz/en). Se oyen seguidas y no dependen de las voces de la PC.
// Voz hecha con Supertonic 3 (licencia MIT). Si falta una frase, la dice la voz del navegador.
(() => {
  "use strict";
  const L = window.idioma?.en ? "en" : "es", V = 1; let mapa = null, pide = null, ctx = null, fin = 0, cola = Promise.resolve(); const buf = new Map();
  const trae = () => pide ||= fetch(`voz/${L}.json?v=${V}`).then(r => r.ok ? r.json() : Promise.reject()).then(m => mapa = m).catch(() => { pide = null; });
  const abre = () => { try { ctx ||= new AudioContext(); } catch (e) {} return ctx; };
  function pieza(t) { const id = mapa?.[t]; if (!id) return Promise.reject(); if (!buf.has(id)) { const p = fetch(`voz/${L}/${id}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => abre().decodeAudioData(b)); p.catch(() => buf.delete(id)); buf.set(id, p); } return buf.get(id); }
  function navegador(t) {
    if (!window.speechSynthesis) return; const l = speechSynthesis.getVoices().filter(x => x.lang.startsWith(L)), v = l.find(x => /natural|online/i.test(x.name)) || l.find(x => /google/i.test(x.name)) || l[0], u = new SpeechSynthesisUtterance(t);
    if (v) u.voice = v; u.lang = v?.lang || (L === "en" ? "en-US" : "es-MX"); u.rate = 1.05; speechSynthesis.speak(u);
  }
  // l: los pedazos, en orden. otro: cómo decirlo si no está grabado.
  function di(l, otro) {
    cola = cola.then(async () => {
      const t = otro || l.join(" ");
      try {
        await trae(); const b = await Promise.all(l.map(pieza)), c = abre(); if (c.state !== "running") { await Promise.race([c.resume(), new Promise(r => setTimeout(r, 400))]); if (c.state !== "running") throw 0; }
        let a = Math.max(c.currentTime + .03, fin); for (const x of b) { const s = c.createBufferSource(); s.buffer = x; s.connect(c.destination); s.start(a); a += x.duration + .05; } fin = a + .2;
        // Al terminar se apaga, para no gastar.
        setTimeout(() => { if (c.currentTime >= fin - .1) c.suspend(); }, (fin - c.currentTime) * 1000 + 300);
      } catch (e) { navegador(t); }
    });
  }
  // Las deja bajadas antes de que hagan falta.
  const prepara = l => trae().then(() => l.forEach(t => pieza(t).catch(() => {})));
  const suelta = () => !!navigator.userActivation?.hasBeenActive || abre()?.state === "running";
  window.voz = {di, prepara, suelta, hay: t => !!mapa?.[t], trae};
})();
