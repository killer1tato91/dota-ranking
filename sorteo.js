// Sorteo de los torneos: al azar, pero emparejando niveles parecidos en la primera ronda.
const baraja = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
function sortea(parts, f, parejo) {
  if (!parejo) return baraja(parts);
  // Un poco de suerte mueve a cada uno hasta 5 niveles, así los cruces cambian de un torneo a otro.
  const l = parts.map(p => ({p, k: p.p + Math.random() * 10 - 5})).sort((a, b) => b.k - a.k).map(x => x.p), n = l.length;
  if (f === "gr") {
    // Grupos equilibrados: en cada uno entra uno de los fuertes, uno de los siguientes, etcétera.
    const G = n >= 24 ? 8 : n >= 12 ? 4 : 2;
    return Array.from({length: Math.ceil(n / G)}, (_, i) => baraja(l.slice(i * G, i * G + G))).flat();
  }
  if (f !== "ko") return l;
  // La llave enfrenta al puesto i con el s-1-i, y a los ganadores de dos cruces vecinos en la ronda siguiente.
  // Los de nivel parecido caen juntos en esos dos cruces, así las dos primeras rondas salen parejas.
  let s = 2, k = 0;
  while (s < n) s *= 2;
  const h = s / 2, libre = i => i < s - n, out = Array(n);
  const cruce = i => { if (libre(i)) out[i] = l[k++]; else [out[i], out[s - 1 - i]] = baraja([l[k++], l[k++]]); };
  for (let i = 0; i < Math.max(1, h / 2); i++) {
    const c = h > 1 ? [i, h - 1 - i] : [0];
    c.sort((a, b) => libre(b) - libre(a) || Math.random() - .5).forEach(cruce);
  }
  return out;
}
{
  const form0 = abreForm, quien0 = pintaQuien, pon0 = put;
  pintaQuien = function () {
    quien0();
    formulario.querySelectorAll(".quien label").forEach((x, i) => x.insertAdjacentHTML("beforeend", ` <span class="dim">nivel ${opciones[i].p}</span>`));
  };
  abreForm = function () {
    form0();
    formulario.querySelector(".two").insertAdjacentHTML("beforeend", '<label>Sorteo<select name="s"><option value="1">Al azar, con niveles parejos</option><option value="">Al azar del todo</option></select></label>');
    const p = formulario.querySelector("[role=status]");
    p.insertAdjacentHTML("beforebegin", '<p class="dim" style="margin:0 0 6px">Con niveles parejos, los fuertes empiezan contra fuertes y los más nuevos contra nuevos. En la fase de grupos, cada grupo queda con una mezcla parecida.</p>');
  };
  put = function (k, v) {
    if (k.startsWith("t:") && v && !shared[k] && formulario) v = {...v, parts: sortea(v.parts, v.f, !!formulario.elements.s?.value)};
    pon0(k, v);
  };
}
