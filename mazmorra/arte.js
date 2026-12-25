// Modelos, piezas de la mazmorra y brillo. Personajes y piezas: KayKit, de Kay Lousberg (CC0).
const ARTE = (() => {
  const L = new THREE.GLTFLoader(), CLIP = {}, SUP = {}, MOL = {}, PZ = {}; let atlas;
  const abre = n => new Promise((si, no) => { const b = atob(MODELOS[n]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); MODELOS[n] = null; L.parse(u.buffer, "", si, no); });
  // Copia limpia de una geometría en flotantes, con la matriz ya aplicada.
  const llana = (g, m4) => { const o = new THREE.BufferGeometry(); for (const [k, n] of [["position", 3], ["normal", 3], ["uv", 2], ["skinIndex", 4], ["skinWeight", 4]]) { const a = g.attributes[k]; if (!a) continue; const f = k === "skinIndex" ? new Uint16Array(a.count * n) : new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) { f[i * n] = a.getX(i); f[i * n + 1] = a.getY(i); if (n > 2) f[i * n + 2] = a.getZ(i); if (n > 3) f[i * n + 3] = a.getW(i); } o.setAttribute(k, new THREE.BufferAttribute(f, n)); } o.setIndex([...g.index.array]); if (m4) o.applyMatrix4(m4); return o; };
  async function carga(avisa) {
    const c = await abre("clips"); for (const a of c.animations) { CLIP[a.name] = a; SUP[a.name] = new THREE.AnimationClip(a.name + "+", a.duration, a.tracks.filter(t => /^(spine|chest|head|upperarm|lowerarm|wrist|hand)/.test(t.name))); }
    for (const n of ["piezas", "armas"]) { const g = await abre(n); g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; PZ[o.name] = {geo: llana(o.geometry, o.matrixWorld), map: o.material.map}; if (n === "piezas") atlas = o.material.map; }); }
    PZ.wall_half.geo.translate(-1, 0, 0);
    let i = 0; for (const n of ["barbaro", "cazador", "maga", "caballero", "picaro", "jefe", "esbirro", "guerrero", "tirador", "brujo"]) { avisa(++i / 10); const g = await abre(n), s = g.scene, por = new Map(); s.updateMatrixWorld(true); const v = []; s.traverse(o => o.isSkinnedMesh && v.push(o)); let map;
      for (const o of v) { const k = o.material.name; if (!por.has(k)) por.set(k, []); por.get(k).push(o); } for (const o of v) if (o.material.map) map = o.material.map;
      for (const [, l] of por) { const a = l[0], m = new THREE.SkinnedMesh(THREE.BufferGeometryUtils.mergeBufferGeometries(l.map(o => llana(o.geometry))), a.material); m.name = a.material.map ? "cuerpo" : "ojos"; m.bind(a.skeleton, a.bindMatrix); m.position.copy(a.position); a.parent.add(m); l.forEach(o => o.parent.remove(o)); }
      MOL[n] = {s, map}; }
  }
  const matP = c => new THREE.MeshLambertMaterial({map: atlas, color: c || 0xffffff});
  const pieza = (n, m, e = .5) => { const o = new THREE.Mesh(PZ[n].geo, m || matP()); o.scale.setScalar(e); o.castShadow = o.receiveShadow = true; return o; };
  // Un filo de luz en el contorno: separa a los personajes del fondo oscuro.
  const borde = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <output_fragment>", "float filo=pow(1.-saturate(dot(normalize(vNormal),normalize(vViewPosition))),2.6);outgoingLight+=diffuseColor.rgb*filo*vec3(.75,.85,1.25);\n#include <output_fragment>"); }; return m; };
  const ESC = .74;
  function muneco(n, o = {}) {
    const g = new THREE.Group(), s = THREE.SkeletonUtils.clone(MOL[n].s), prin = new THREE.MeshLambertMaterial({map: MOL[n].map, color: o.c || 0xffffff}), m = {g, prin: borde(prin), ac: {}, base: null, ges: null}; s.scale.setScalar(ESC * (o.e || 1)); g.add(s);
    s.traverse(q => { if (!q.isMesh) return; q.frustumCulled = false; if (q.name === "ojos") { q.material = new THREE.MeshBasicMaterial({color: o.oj || 0xff5a30}); return; } q.castShadow = true; q.material = prin; });
    for (const [h, w, e = 1] of o.armas || []) s.getObjectByName("handslot" + h).add(pieza(w, new THREE.MeshLambertMaterial({map: PZ[w].map}), e));
    const mx = m.mx = new THREE.AnimationMixer(s), act = (n, sup) => m.ac[n + (sup || "")] ||= mx.clipAction((sup ? SUP : CLIP)[n]);
    m.pon = (n, v = 1, f = .16) => { const a = act(n); a.timeScale = v; if (m.base === a) return; a.reset().setEffectiveWeight(1).fadeIn(m.base ? f : 0).play(); m.base?.fadeOut(f); m.base = a; };
    // Un gesto va encima del caminar: pesa 40 veces más que la capa base.
    m.gesto = (n, dur, {sup = 0, ini = 0, bucle = 0} = {}) => { const a = act(n, sup), D = a.getClip().duration; if (m.ges && m.ges !== a) m.ges.fadeOut(.08); a.reset(); a.setLoop(bucle ? THREE.LoopRepeat : THREE.LoopOnce); a.clampWhenFinished = true; a.time = D * ini; a.timeScale = bucle ? bucle : D * (1 - ini) / dur; a.enabled = true; a.setEffectiveWeight(40).fadeIn(.05).play(); m.ges = a; m.gt = dur; };
    m.muere = (n, v = 1.2) => { mx.stopAllAction(); const a = act(n); a.reset().setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.timeScale = v; a.setEffectiveWeight(1).play(); m.fin = 1; };
    m.vuelve = () => { mx.stopAllAction(); m.fin = 0; m.base = m.ges = null; };
    m.paso = dt => { if (m.ges && !m.fin && (m.gt -= dt) < .1) { m.ges.fadeOut(.1); m.ges = null; } mx.update(dt); }; return m;
  }
  // Muchas piezas iguales en una sola orden, por trozos, para no dibujar lo que no se ve.
  function siembra(grupo, l) { const T = new Map(), C = new THREE.Color(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), mt = matP(); for (const p of l) { const k = p.n + "|" + (p.x / 10 | 0) + "|" + (p.z / 10 | 0) + "|" + (p.s ? 1 : 0); if (!T.has(k)) T.set(k, []); T.get(k).push(p); }
    for (const v of T.values()) { const b = PZ[v[0].n].geo, g = new THREE.BufferGeometry(); g.index = b.index; g.attributes = b.attributes; const o = new THREE.InstancedMesh(g, mt, v.length); let cx = 0, cz = 0; v.forEach((p, i) => { cx += p.x; cz += p.z; M4.compose(new THREE.Vector3(p.x, p.y || 0, p.z), Q.setFromAxisAngle(Y, p.r || 0), new THREE.Vector3(...(p.e || [.5, .5, .5]))); o.setMatrixAt(i, M4); o.setColorAt(i, C.setHex(p.c || 0xffffff).multiplyScalar(p.k || 1)); }); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx / v.length, .5, cz / v.length), 9); o.castShadow = !!v[0].s; o.receiveShadow = true; grupo.add(o); } }
  // Brillo: la escena va a un lienzo aparte, lo más claro se difumina y se suma.
  function brillo(ren) {
    const tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const cam = new THREE.Camera(), es = new THREE.Scene(), q = new THREE.Mesh(tri); q.frustumCulled = false; es.add(q);
    const op = {type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter}, A = new THREE.WebGLRenderTarget(4, 4, {...op, samples: 4}), B = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, {...op, depthBuffer: false}));
    const vs = "varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}", mk = (fs, un) => new THREE.ShaderMaterial({vertexShader: vs, fragmentShader: "varying vec2 u;uniform sampler2D a;" + fs, uniforms: {a: {value: null}, ...un}, depthTest: false, depthWrite: false, toneMapped: false});
    const f1 = mk("void main(){vec3 c=min(texture2D(a,u).rgb,vec3(6.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.75,1.6,l),1.);}"), f2 = mk("uniform vec2 d;void main(){vec3 c=texture2D(a,u).rgb*.227;c+=(texture2D(a,u+d*1.385).rgb+texture2D(a,u-d*1.385).rgb)*.316;c+=(texture2D(a,u+d*3.231).rgb+texture2D(a,u-d*3.231).rgb)*.0702;gl_FragColor=vec4(c,1.);}", {d: {value: new THREE.Vector2()}});
    const f3 = mk("uniform sampler2D b;uniform sampler2D c;uniform float e;vec3 T(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}void main(){vec3 k=texture2D(a,u).rgb+texture2D(b,u).rgb*.55+texture2D(c,u).rgb*.6;k*=e;vec2 p=u-.5;k*=1.-dot(p,p)*1.05;k=T(k);gl_FragColor=vec4(pow(k,vec3(1./2.2)),1.);}", {b: {value: null}, c: {value: null}, e: {value: .95}});
    const pasa = (m, a, r) => { m.uniforms.a.value = a; q.material = m; ren.setRenderTarget(r); ren.render(es, cam); };
    return {mide(w, h) { A.setSize(w, h); B[0].setSize(w >> 2, h >> 2); B[1].setSize(w >> 2, h >> 2); B[2].setSize(w >> 4, h >> 4); B[3].setSize(w >> 4, h >> 4); }, pinta(s, c) { const t = ren.toneMapping; ren.toneMapping = THREE.NoToneMapping; ren.setRenderTarget(A); ren.render(s, c); const au = ren.shadowMap.autoUpdate; ren.shadowMap.autoUpdate = false; pasa(f1, A.texture, B[0]); for (let i = 0; i < 2; i++) { f2.uniforms.d.value.set((1 + i) / B[0].width, 0); pasa(f2, B[0].texture, B[1]); f2.uniforms.d.value.set(0, (1 + i) / B[0].height); pasa(f2, B[1].texture, B[0]); } f2.uniforms.d.value.set(1 / B[2].width, 0); pasa(f2, B[0].texture, B[3]); f2.uniforms.d.value.set(0, 1 / B[2].height); pasa(f2, B[3].texture, B[2]); f3.uniforms.b.value = B[0].texture; f3.uniforms.c.value = B[2].texture; pasa(f3, A.texture, null); ren.toneMapping = t; ren.shadowMap.autoUpdate = au; }};
  }
  return {carga, muneco, pieza, siembra, brillo, PZ, matP, CLIP};
})();
