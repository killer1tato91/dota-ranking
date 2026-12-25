// POST /api/stripe: los avisos de cobro que manda Stripe. Se comprueba su firma con STRIPE_FIRMA, un secreto que el dueño pega en Cloudflare. Sin él, no se acepta nada.
export async function stripe(req, env, lista, da) {
  if (req.method !== "POST" || !env.STRIPE_FIRMA) return da({error: "apagado"}, 503);
  if (+(req.headers.get("Content-Length") || 0) > 3e5) return da({error: "datos"}, 400);
  const t = await req.text(), cab = (req.headers.get("Stripe-Signature") || "").split(",").map(x => x.trim().split("=")), h = cab.find(x => x[0] === "t")?.[1] || "", f = cab.filter(x => x[0] === "v1").map(x => x[1]);
  if (t.length > 3e5 || !/^\d{9,11}$/.test(h) || Math.abs(Date.now() / 1000 - +h) > 300) return da({error: "firma"}, 400);
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.STRIPE_FIRMA.trim()), {name: "HMAC", hash: "SHA-256"}, false, ["verify"]), m = new TextEncoder().encode(h + "." + t);
  let si = false; for (const x of f) if (/^[0-9a-f]{64}$/.test(x) && await crypto.subtle.verify("HMAC", k, Uint8Array.from(x.match(/../g), y => parseInt(y, 16)), m)) si = true; if (!si) return da({error: "firma"}, 400);
  let e; try { e = JSON.parse(t); } catch (x) { return da({error: "datos"}, 400); }
  if (e.livemode === false && !env.STRIPE_PRUEBA) return da({vale: 0});   // los cobros de prueba no activan nada
  await lista.stripe(e); return da({vale: 1});
}
