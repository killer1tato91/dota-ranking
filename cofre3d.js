// El cofre de los premios en 3D: madera, herrajes, tapa con bisagra, tesoro dentro y rayos de luz. Usa el mismo motor de la Mazmorra y solo se carga cuando sale un cofre.
// Si el equipo no puede con 3D, premio.js se queda con el cofre dibujado.
(() => {
  "use strict";
  let M = null, carga = null, raf = 0, ant = 0, t = 0, viva = 0;
  const motor = () => window.THREE ? Promise.resolve() : carga ||= new Promise((s, n) => { const j = document.createElement("script"); j.src = "mazmorra/motor.js?v=1"; j.onload = s; j.onerror = () => { carga = null; n(); }; document.head.append(j); });
  const TIN = {semana: ["#4b2c63", "#d9a441"], suscripcion: ["#7a1f3c", "#ffd36b"], mision: ["#1f5a4a", "#e0b050"], victorias: ["#2a3f78", "#dfe4ee"]};
  function hace(lien) {
    const T = THREE, R = new T.WebGLRenderer({canvas: lien, alpha: true, antialias: true, powerPreference: "high-performance"}); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.setClearColor(0, 0);
    const S = new T.Scene(), C = new T.PerspectiveCamera(26, 1, .1, 60); C.position.set(0, 3.1, 11); C.lookAt(0, 1.05, 0);
    // Un cuarto con luces para que el metal tenga qué reflejar.
    const q = new T.Scene(), pan = (c, i, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(c).multiplyScalar(i), side: 2})); m.position.set(x, y, z); m.lookAt(0, 0, 0); q.add(m); };
    q.add(new T.Mesh(new T.BoxGeometry(24, 24, 24), new T.MeshBasicMaterial({color: 0x1a1024, side: 1}))); pan("#ffe2b0", 9, -5, 7, 6, 5, 3); pan("#a070ff", 6, 9, 3, -2, 3, 7); pan("#ffffff", 5, 3, 9, 3, 6, 1); pan("#6a4a90", 3, -9, 0, 0, 3, 8); pan("#ffcf80", 2.5, 0, -2, 11, 9, 1);
    const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(q, .03).texture;
    // Madera: vetas y nudos pintados una sola vez.
    const lam = document.createElement("canvas"); lam.width = 512; lam.height = 128; const g = lam.getContext("2d"); g.fillStyle = "#c4c4c4"; g.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 150; i++) { const y = Math.random() * 128, a = Math.random() * 5, k = Math.random() * 6; g.strokeStyle = Math.random() < .6 ? `rgba(20,14,20,${.06 + Math.random() * .22})` : `rgba(255,255,255,${.05 + Math.random() * .16})`; g.lineWidth = .5 + Math.random() * 1.8; g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin(x / 60 + k) * a); g.stroke(); }
    const mad = new T.CanvasTexture(lam); mad.wrapS = mad.wrapT = T.RepeatWrapping; mad.repeat.set(.35, .8); mad.encoding = T.sRGBEncoding; mad.anisotropy = 8;
    const W = new T.MeshStandardMaterial({map: mad, bumpMap: mad, bumpScale: .009, roughness: .46, metalness: .05, envMapIntensity: .55}), G = new T.MeshStandardMaterial({metalness: 1, roughness: .24, envMapIntensity: 1.5}), K = new T.MeshStandardMaterial({color: 0x06030a, metalness: .7, roughness: .45}), J = new T.MeshStandardMaterial({metalness: .1, roughness: .08, emissiveIntensity: .8});
    const N = new T.Group(), L = new T.Group(); S.add(N); N.add(L);
    const pone = (p, geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
    const forma = (w, h, r) => { const s = new T.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
    const caja = (w, h, d, r = .035) => { const e = new T.ExtrudeGeometry(forma(w - r * 2, h - r * 2, r), {depth: d - r * 2, bevelSize: r, bevelThickness: r, bevelSegments: 3, curveSegments: 4}); e.translate(0, 0, -(d - r * 2) / 2); return e; };
    const A = 3.3, H = 1.5, D = 2.1, E = .16;
    // El cuerpo, de tablas.
    for (let i = 0; i < 3; i++) { const y = .3 + i * .47; pone(N, caja(A - .1, .45, E), W, 0, y, D / 2 - E / 2); pone(N, caja(A - .1, .45, E), W, 0, y, -D / 2 + E / 2); for (const s of [-1, 1]) pone(N, caja(D - .1, .45, E), W, s * (A / 2 - E / 2), y, 0).rotation.y = Math.PI / 2; }
    pone(N, caja(A, .16, D), W, 0, .1, 0); for (const s of [-1, 1]) { pone(N, caja(A + .1, .17, .14), G, 0, .12, s * (D / 2 + .02)); pone(N, caja(A + .1, .13, .2), G, 0, H, s * (D / 2 - .06)); pone(N, caja(.14, .17, D + .1), G, s * (A / 2 + .02), .12, 0); pone(N, caja(.2, .13, D + .1), G, s * (A / 2 - .06), H, 0); for (const z of [-1, 1]) { pone(N, caja(.24, H, .24, .06), G, s * (A / 2 - .06), .78, z * (D / 2 - .06)); const p = pone(N, new T.SphereGeometry(.21, 20, 14), G, s * (A / 2 - .12), -.02, z * (D / 2 - .12)); p.scale.y = .75; } }
    const FX = [-.92, .92]; for (const x of FX) pone(N, caja(.32, H, .08), G, x, .78, D / 2 + .03);
    // Asas de los lados.
    for (const s of [-1, 1]) { const a = pone(N, new T.TorusGeometry(.26, .05, 10, 26, Math.PI), G, s * (A / 2 + .07), .92, 0); a.rotation.set(Math.PI, Math.PI / 2, 0); for (const z of [-.26, .26]) pone(N, new T.SphereGeometry(.09, 12, 10), G, s * (A / 2 + .04), .92, z); }
    // La tapa gira por detrás. Es media bóveda hueca, también de tablas.
    L.position.set(0, H + .06, -D / 2); const B = 1.02, Z = D / 2, n = 8;
    for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI, m = pone(L, caja(A - .1, Math.PI * Z / n * 1.03, E), W, 0, Math.sin(a) * (B - E / 2), Z + Math.cos(a) * (Z - E / 2)); m.rotation.x = -Math.atan2(Math.sin(a) / B, Math.cos(a) / Z); }
    const arco = (r, gr, an) => { const s = new T.Shape(); s.absellipse(0, 0, Z + r, B + r, 0, Math.PI, false); if (gr) { const h = []; for (let i = 24; i >= 0; i--) { const a = i / 24 * Math.PI; h.push(new T.Vector2(Math.cos(a) * (Z + r - gr), Math.sin(a) * (B + r - gr))); } h.forEach(p => s.lineTo(p.x, p.y)); } else s.lineTo(Z + r, 0); const e = new T.ExtrudeGeometry(s, {depth: an, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 30}); e.translate(0, 0, -an / 2); e.rotateY(-Math.PI / 2); return e; };
    for (const s of [-1, 1]) { pone(L, arco(-.05, 0, .12), W, s * (A / 2 - .1), 0, Z); pone(L, arco(.045, .16, .2), G, s * (A / 2 - .06), 0, Z); pone(L, caja(A + .1, .13, .2), G, 0, .02, Z + s * (Z - .06)); pone(L, caja(.2, .13, D + .1), G, s * (A / 2 - .06), .02, Z); } for (const x of FX) pone(L, arco(.055, .12, .28), G, x, 0, Z);
    // Remaches.
    const pr = []; for (const x of FX) { for (let i = 0; i < 4; i++) pr.push([N, x, .3 + i * .33, D / 2 + .08]); for (let i = 1; i < 9; i++) { const a = i / 9 * Math.PI; pr.push([L, x, Math.sin(a) * (B + .07), Z + Math.cos(a) * (Z + .07)]); } } for (const s of [-1, 1]) for (let i = 0; i < 4; i++) pr.push([N, s * (A / 2 - .06), .3 + i * .33, D / 2 + .07]);
    const esf = new T.SphereGeometry(.055, 12, 10); pr.forEach(([p, x, y, z]) => pone(p, esf, G, x, y, z));
    // El escudo de la cerradura.
    const es = k => { const s = new T.Shape(); s.moveTo(0, .46 * k); s.quadraticCurveTo(.2 * k, .36 * k, .42 * k, .36 * k); s.quadraticCurveTo(.44 * k, -.2 * k, 0, -.52 * k); s.quadraticCurveTo(-.44 * k, -.2 * k, -.42 * k, .36 * k); s.quadraticCurveTo(-.2 * k, .36 * k, 0, .46 * k); return s; }, plac = (k, d) => new T.ExtrudeGeometry(es(k), {depth: d, bevelSize: .035, bevelThickness: .035, bevelSegments: 4, curveSegments: 14});
    const V = new T.Group(); V.position.set(0, -.12, D + .06); L.add(V); pone(V, plac(1, .08), G, 0, 0, 0); pone(V, plac(.76, .06), K, 0, 0, .07); const gema = pone(V, new T.OctahedronGeometry(.19, 0), J, 0, .02, .2); gema.scale.set(.85, 1.25, .5);
    for (const [x, y] of [[-.27, .24], [.27, .24], [0, -.36]]) pone(V, esf, G, x, y, .13).scale.setScalar(.8);
    // El tesoro.
    const mon = new T.CylinderGeometry(.17, .17, .045, 22), O = new T.MeshStandardMaterial({color: new T.Color(0xffc24a).convertSRGBToLinear(), metalness: 1, roughness: .2, envMapIntensity: 1.7}), mont = new T.InstancedMesh(mon, O, 150), o = new T.Object3D(); for (let i = 0; i < 150; i++) { const x = (Math.random() - .5) * 2.7, z = (Math.random() - .5) * 1.5, c = 1 - Math.hypot(x / 1.6, z / 1); o.position.set(x, .95 + c * .42 + Math.random() * .08, z); o.rotation.set(Math.random() * 1.1 - .5, Math.random() * 6, Math.random() * 1.1 - .5); o.updateMatrix(); mont.setMatrixAt(i, o.matrix); } mont.receiveShadow = true; N.add(mont);
    pone(N, new T.BoxGeometry(A - .3, .1, D - .3), K, 0, .92, 0);
    const NV = 70, vue = new T.InstancedMesh(mon, O, NV), vu = []; vue.frustumCulled = false; vue.visible = false; vue.castShadow = true; S.add(vue);
    // Luz.
    const sol = new T.DirectionalLight(0xffd9a0, 2.3); sol.position.set(-3.5, 7, 5.5); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, {left: -4, right: 4, top: 4, bottom: -4}); sol.shadow.bias = -.0006; sol.shadow.normalBias = .03; S.add(sol); const az = new T.DirectionalLight(0x6a3bff, .9); az.position.set(5, 3, -4); S.add(az);
    const den = new T.PointLight(0xffffff, 0, 9, 1.6); den.position.set(0, 1.9, 0); S.add(den);
    const piso = new T.Mesh(new T.PlaneGeometry(16, 16), new T.ShadowMaterial({opacity: .4})); piso.rotation.x = -Math.PI / 2; piso.position.y = -.17; piso.receiveShadow = true; S.add(piso);
    const lz = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")); return new T.CanvasTexture(c); };
    const tr = lz(64, 256, c => { const im = c.createImageData(64, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) { const u = 1 - Math.abs(x / 31.5 - 1), v = y / 255, k = (y * 64 + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = 255 * u * u * (3 - 2 * u) * Math.pow(v, 1.7) * Math.min(1, (1 - v) * 9); } c.putImageData(im, 0, 0); }), th = lz(256, 256, c => { const r = c.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, "#ffff"); r.addColorStop(.25, "#fff7"); r.addColorStop(1, "#fff0"); c.fillStyle = r; c.fillRect(0, 0, 256, 256); });
    const ad = (m, k) => new T.MeshBasicMaterial({map: m, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: 2, opacity: 0, toneMapped: false, ...k}), RY = []; for (let i = 0; i < 13; i++) { const ge = new T.PlaneGeometry(.7 + Math.random() * 1.1, 8.5); ge.translate(0, 4.2, 0); const m = new T.Mesh(ge, ad(tr)); m.position.set((i - 6) * .13, 1.35, -.25 - (i % 3) * .2); m.userData = {b: (i - 6) * .155, f: Math.random() * 6, v: .3 + Math.random() * .5}; S.add(m); RY.push(m); }
    const halo = new T.Mesh(new T.PlaneGeometry(9, 9), ad(th)); halo.position.set(0, 1.7, -1.6); S.add(halo); const boca = new T.Mesh(new T.PlaneGeometry(4.6, 2), ad(th)); boca.position.set(0, 1.62, .75); S.add(boca);
    return {R, S, C, N, L, W, G, J, gema, den, RY, halo, boca, vue, vu, NV, o, es: null, cx: 0, cy: 0, an: 0, z: 1, fase: "", f0: 0, luz: 0, ap: 0, vap: 0, rat: [0, 0]};
  }
  const mide = (ya, dt = .016) => {
    const w = innerWidth, h = innerHeight; if (M.w !== w || M.h !== h) { M.w = w; M.h = h; M.R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); M.R.setSize(w, h, false); }
    const r = M.es?.getBoundingClientRect(); if (r?.width) { const k = ya ? 1 : 1 - Math.exp(-9 * dt), a = r.width, x = r.left + a / 2, y = r.top + r.height * .56; M.cx += (x - M.cx) * k; M.cy += (y - M.cy) * k; M.an += (a - M.an) * k; }
    const D = 11, alto = 2 * D * Math.tan(13 * Math.PI / 180); M.C.aspect = w / h; M.C.zoom = alto / (h * (4.15 / M.an)); M.C.setViewOffset(w, h, w / 2 - M.cx, h / 2 - M.cy, w, h);
  };
  function cuadro(a) {
    raf = 0; if (!viva) return; const dt = Math.min(.04, (a - ant) / 1000 || .016); ant = a; paso(dt); raf = requestAnimationFrame(cuadro);
  }
  function paso(dt) {
    t += dt; mide(0, dt); const e = t - M.f0, N = M.N, tiem = M.fase === "tiembla", ab = M.fase === "abre";
    M.vap += ((ab ? 1.95 : tiem ? .05 + .05 * Math.abs(Math.sin(t * 31)) : 0) - M.ap) * (ab ? 60 : 300) * dt; M.vap *= Math.exp(-(ab ? 7 : 22) * dt); M.ap = Math.max(0, M.ap + M.vap * dt); M.L.rotation.x = -M.ap;
    const f = tiem ? Math.min(1, .25 + e * 1.1) : 0; N.rotation.y = -.32 + Math.sin(t * .7) * .07 + M.rat[0] * .35 + (tiem ? Math.sin(t * 47) * .03 * f : 0); N.rotation.z = tiem ? Math.sin(t * 53) * .022 * f : 0; N.position.y = (tiem ? Math.abs(Math.sin(t * 24)) * .09 * f : 0); N.rotation.x = M.rat[1] * .1;
    const salto = M.fase === "quieto" && t % 3.4 < .5 ? Math.sin(t % 3.4 / .5 * Math.PI) : 0; N.position.y += salto * .13; N.scale.set(1 + (ab ? Math.exp(-e * 7) * .09 : 0) - salto * .015, 1 - (ab ? Math.exp(-e * 7) * .14 * Math.cos(e * 18) : 0) + salto * .02, 1);
    M.luz += ((ab ? 1 : tiem ? .55 : .1) - M.luz) * Math.min(1, dt * (ab ? 9 : 4)); const des = ab ? Math.exp(-e * 3.2) : 0; M.den.intensity = M.luz * 2.6 + des * 9; M.J.emissiveIntensity = .35 + M.luz * .9 + .3 * Math.sin(t * 2.4);
    const ra = ab ? Math.min(1, e * 3) : 0; for (const m of M.RY) { const u = m.userData; m.rotation.z = -u.b * (1 + .12 * Math.sin(t * .4)) + Math.sin(t * u.v + u.f) * .05; m.material.opacity = ra * (.13 + .1 * Math.sin(t * u.v * 2.2 + u.f)) + des * .2; m.scale.y = .25 + ra * .75; }
    M.halo.material.opacity = M.luz * .22 + des * .5; M.boca.material.opacity = (tiem ? .35 + .3 * Math.sin(t * 31) : ab ? .42 : 0) + des * .5; M.gema.rotation.y = t * .9;
    if (M.vue.visible) { let q = 0; M.vu.forEach((p, i) => { p.v[1] -= 13 * dt; for (let k = 0; k < 3; k++) p.p[k] += p.v[k] * dt; if (p.p[1] < -.12 && p.v[1] < 0) { p.p[1] = -.12; p.v[1] *= -.38; p.v[0] *= .6; p.v[2] *= .6; p.g *= .5; if (p.v[1] < .6) { p.v = [0, 0, 0]; p.r[0] = 0; p.r[2] = 0; p.g = 0; } } p.r[0] += p.g * dt; p.r[2] += p.g * .7 * dt; const s = Math.max(0, 1 - Math.max(0, e - 3 - i * .03) * 2); q += s; M.o.position.set(...p.p); M.o.rotation.set(...p.r); M.o.scale.setScalar(s || .0001); M.o.updateMatrix(); M.vue.setMatrixAt(i, M.o.matrix); }); M.vue.instanceMatrix.needsUpdate = true; if (!q) M.vue.visible = false; }
    M.R.render(M.S, M.C);
  }
  const color = c => { const k = new THREE.Color(c).convertSRGBToLinear(); M.J.color.copy(k); M.J.emissive.copy(k); M.den.color.copy(k).lerp(new THREE.Color("#ffe9b8"), .35); for (const m of M.RY) m.material.color.copy(k).lerp(new THREE.Color("#fff"), .25); M.halo.material.color.copy(k); M.boca.material.color.copy(k).lerp(new THREE.Color("#fff"), .4); };
  addEventListener("pointermove", e => { if (viva) M.rat = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, {passive: true});
  window.cofre3d = {
    // lien: el lienzo. es: el hueco donde va el cofre. por: de dónde salió (cambia la madera).
    async pon(lien, es, por, c) {
      await motor(); M ||= hace(lien); const [m, g] = TIN[por] || TIN.semana; M.W.color.set(m).convertSRGBToLinear().multiplyScalar(1.9); M.G.color.set(g).convertSRGBToLinear(); M.es = es; M.vue.visible = false; M.ap = M.vap = M.luz = 0; M.fase = "quieto"; M.f0 = t; color(c); mide(1); viva = 1; if (!raf) { ant = performance.now(); raf = requestAnimationFrame(cuadro); }
    },
    tiembla(c) { color(c); M.fase = "tiembla"; M.f0 = t; },
    abre(es, n) { M.es = es; M.fase = "abre"; M.f0 = t; M.vu.length = 0; const q = Math.min(M.NV, 16 + n * 13); for (let i = 0; i < M.NV; i++) { const a = Math.random() * 6.28, r = .5 + Math.random() * 2.3; M.vu.push(i < q ? {p: [(Math.random() - .5) * 2, 1.5, (Math.random() - .5)], v: [Math.cos(a) * r * 1.3, 4.5 + Math.random() * 4.2, Math.sin(a) * r * .8 + .9], r: [Math.random() * 6, Math.random() * 6, 0], g: 6 + Math.random() * 14} : {p: [0, -50, 0], v: [0, 0, 0], r: [0, 0, 0], g: 0}); } M.vue.visible = true; },
    para() { viva = 0; if (raf) cancelAnimationFrame(raf); raf = 0; M?.R.clear(); },
    prueba: k => { for (let i = 0; i < k; i++) paso(.02); }
  };
})();
