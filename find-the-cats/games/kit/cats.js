/* The sculpted cats. makeBoots2(THREE, data) gives back the same named parts as the game's own cats (sit, loaf, runG, legs, heads, tails), so it can stand in for one. */
function makeBoots2(T, D, opt) {
  opt = Object.assign({ shells: 14 }, opt || {}); const OWN = 'gl_FragColor.rgb = pow(clamp(gl_FragColor.rgb * 1.12, 0., 1.), vec3(.4545));', own = m => { if (opt.own) { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <encodings_fragment>', OWN); }; m.customProgramCacheKey = () => 'ownstd'; } return m; };
  const raw = (s, A) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new A(u.buffer); };
  const K = D.look; const shared = { uS: { value: 0 }, uE: { value: 0 }, uB: { value: 0 }, uJ: { value: 0 }, uH: { value: new T.Vector2(D.hinge[1], D.hinge[2]) }, tick: { value: K.tick }, furOn: { value: 1 }, rimC: { value: new T.Color(.50, .62, .85) }, rimK: { value: .55 } };
  function attrs(g, d) {
    const p = raw(d.p, Int16Array), v = new Float32Array(p.length); for (let i = 0; i < p.length; i++) v[i] = p[i] / 32767 * d.s;
    const c8 = raw(d.c, Uint8Array), c = new Float32Array(c8.length); for (let i = 0; i < c.length; i++) c[i] = (c8[i] / 255) ** 2;
    g.setAttribute('position', new T.BufferAttribute(v, 3)); g.setAttribute('normal', new T.BufferAttribute(raw(d.N, Int8Array), 3, true)); g.setAttribute('color', new T.BufferAttribute(c, 3));
    g.setAttribute('aux', new T.BufferAttribute(raw(d.x, Uint8Array), 2, true)); g.setAttribute('comb', new T.BufferAttribute(raw(d.g, Int8Array), 3, true)); for (const k of ['m1', 'm2']) if (d[k]) g.setAttribute(k, new T.BufferAttribute(raw(d[k], Int16Array), 3, true)); for (const k of ['bw', 'jw']) if (d[k]) g.setAttribute(k, new T.BufferAttribute(raw(d[k], Uint8Array), 1, true));
    g.setIndex(new T.BufferAttribute(raw(d.i, Uint16Array), 1)); return g;
  }
  const MOVE = `attribute vec3 m1; attribute vec3 m2; attribute float bw; attribute float jw; uniform float uJ; uniform vec2 uH; uniform float uS; uniform float uE; uniform float uB;
    mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
    vec3 go(vec3 p) { if (jw > 0.) p.yz = uH + turn(uJ * jw) * (p.yz - uH); p += (m1 * uS + m2 * uE) * .12; if (bw > 0.) { vec2 v = p.yz - PIV; v = turn(uB * bw) * v; p.yz = PIV + v; } return p; }
    vec3 goN(vec3 n) { if (jw > 0.) n.yz = turn(uJ * jw) * n.yz; if (bw > 0.) n.yz = turn(uB * bw) * n.yz; return n; }`.replace(/PIV/g, 'vec2(.215, .010)');
  const uni = s => { s.uniforms.uS = shared.uS; s.uniforms.uE = shared.uE; s.uniforms.uB = shared.uB; s.uniforms.uJ = shared.uJ; s.uniforms.uH = shared.uH; };
  const depthM = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); depthM.onBeforeCompile = s => { uni(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + MOVE).replace('#include <begin_vertex>', 'vec3 transformed = go(position);'); };
  // one material for skin and fur: "h" is how far up the fur a layer is, 0 at the skin and 1 at the tips
  function furMat(shell, rough) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: rough || .82, metalness: 0 }); if (shell) { m.alphaToCoverage = true; } m.extensions = { derivatives: true };
    m.onBeforeCompile = s => {
      uni(s); s.uniforms.rimC = shared.rimC; s.uniforms.tick = shared.tick; s.uniforms.rimK = shared.rimK;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec2 aux; attribute vec3 comb; ${shell ? 'attribute float lay;' : ''} varying vec3 vB; varying vec3 vT; varying float vH; varying float vA; varying float vL; ${MOVE}`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = goN(normal);')
        .replace('#include <begin_vertex>', `float h = ${shell ? 'lay' : '0.'}; float len = aux.y * .025; vB = position; vH = h; vA = aux.x; vL = len; vec3 cb = goN(comb); vT = normalize(normalMatrix * (cb + objectNormal * .35));
        vec3 transformed = go(position) + objectNormal * len * h * (1. - .42 * h) + cb * len * h * h * .95;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform vec3 rimC; uniform float rimK; uniform float tick; varying vec3 vB; varying vec3 vT; varying float vH; varying float vA; varying float vL;
        float hs(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q = vB + .0022 * sin(vB.yzx * 210.) ; vec3 c = q * 640.; vec3 id = floor(c); float px = min(length(dFdx(c)), length(dFdy(c))); float det = clamp(2.3 - px, 0., 1.); float r = mix(.5, hs(id), det); float clump = mix(.5, hs(floor(q * 95.) + 7.), clamp(2. - .30 * px, 0., 1.));
        ${shell ? `if (vL < .0008) discard; float top = .30 + .70 * r; top *= .80 + .20 * clump; if (vH > top) discard; vec3 f = fract(c) - .5; float w = mix(.95, .62 * (1. - .80 * vH / top), det); float ed = length(f), aa = max(fwidth(ed), .02); float al = clamp((w - ed) / aa + .5, 0., 1.); if (al < .05) discard; diffuseColor.a = al;` : ''}
        float tone = mix(.55, 1.12, vH) * (1. - tick + 2. * tick * r) * (1. - tick * .5 + tick * clump); diffuseColor.rgb *= mix(1., tone, step(.0008, vL)) * mix(.36, 1., vA);${opt.tinsel ? ' if (vH > .25 && hs(id + 3.) > .87) { float tw = .5 + .5 * sin(hs(id) * 40. + vViewPosition.x * 9. + vViewPosition.y * 7.); diffuseColor.rgb = mix(vec3(.5, .56, .72), vec3(1., .9, .6), step(.96, hs(id + 3.))) * (.35 + 1.5 * tw); }' : ''}`)
        .replace('#include <output_fragment>', 'OUT').replace(/gl_FragColor = vec4\( outgoingLight, diffuseColor\.a \);|OUT/, `
        { vec3 V = normalize(vViewPosition), N = normalize(normal), T_ = normalize(vT); float ndv = clamp(dot(N, V), 0., 1.);
          float rim = pow(1. - ndv, 3.2); float up = .5 + .5 * N.y; float sheen = 0.;
          #if NUM_DIR_LIGHTS > 0
          vec3 H = normalize(directionalLights[0].direction + V); float th = dot(T_, H); sheen = pow(sqrt(max(0., 1. - th * th)), 34.) * clamp(dot(N, directionalLights[0].direction) + .25, 0., 1.);
          outgoingLight += directionalLights[0].color * sheen * (.0065 + .06 * diffuseColor.rgb) * (.35 + 1.3 * r * clump + .3 * r) * vA * (.45 + .8 * vH);
          #endif
          outgoingLight += rimC * rimK * rim * up * vA * (.35 + .65 * vH) * (.13 + .5 * dot(diffuseColor.rgb, vec3(.33))); }
        gl_FragColor = vec4( outgoingLight, diffuseColor.a );`); if (opt.own) s.fragmentShader = s.fragmentShader.replace('#include <encodings_fragment>', OWN);
    };
    m.customProgramCacheKey = () => 'boots' + (shell ? 1 : 0) + (opt.own ? 'o' : '') + (opt.tinsel ? 't' : ''); return m;
  }
  const skinM = furMat(false), furM = furMat(true), noseM = furMat(false, .28), meshes = [], furs = [];
  function part(d, parent, isNose) {
    const g = attrs(new T.BufferGeometry(), d), m = new T.Mesh(g, isNose ? noseM : skinM); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = depthM; parent.add(m); meshes.push(m);
    if (!isNose) { const f = attrs(new T.InstancedBufferGeometry(), d), n = opt.shells, lay = new Float32Array(n); for (let i = 0; i < n; i++) lay[i] = (i + 1) / n; f.setAttribute('lay', new T.InstancedBufferAttribute(lay, 1)); f.instanceCount = n;
      const s = new T.Mesh(f, furM); s.receiveShadow = true; f.computeBoundingSphere(); f.boundingSphere.radius *= 1.9; m.raycast = () => {}; s.renderOrder = 1; s.raycast = () => {}; parent.add(s); furs.push(s); }
    return m;
  }
  // ---- eyes: a painted iris, a wide pupil, a wet highlight, and lids that close
  const irisT = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#0b0a08'; g.fillRect(0, 0, 256, 256);
    const R = 112, gr = g.createRadialGradient(128, 128, 30, 128, 128, R); [0, .45, .82, 1].forEach((a, i) => gr.addColorStop(a, K.iris[i])); g.fillStyle = gr; g.beginPath(); g.arc(128, 128, R, 0, 7); g.fill();
    let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 220; i++) { const a = rn() * 6.283, r0 = 48 + rn() * 14, r1 = r0 + 18 + rn() * 40; g.strokeStyle = rn() > .5 ? 'rgba(255,245,200,.26)' : 'rgba(30,24,10,.28)'; g.lineWidth = 1 + rn() * 1.6; g.beginPath(); g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); g.lineTo(128 + Math.cos(a) * Math.min(R - 4, r1), 128 + Math.sin(a) * Math.min(R - 4, r1)); g.stroke(); }
    g.fillStyle = '#050404'; g.beginPath(); g.ellipse(128, 130, K.pupil[0], K.pupil[1], 0, 0, 7); g.fill(); const sh = g.createLinearGradient(0, 20, 0, 130); sh.addColorStop(0, 'rgba(0,0,0,.72)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.beginPath(); g.arc(128, 128, R + 4, 0, 7); g.fill();
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; })();
  const eyeG = new T.SphereGeometry(D.eye.r, 28, 20); { const p = eyeG.attributes.position, u = eyeG.attributes.uv; for (let i = 0; i < p.count; i++) { if (p.getZ(i) < 0) u.setXY(i, .01, .01); else u.setXY(i, .5 + p.getX(i) / D.eye.r * .60, .5 + p.getY(i) / D.eye.r * .60); } }
  const eyeM = own(new T.MeshStandardMaterial({ map: irisT, roughness: .08, emissive: 0xffffff, emissiveMap: irisT, emissiveIntensity: .16 }));
  const lidOf = front => { const g = new T.SphereGeometry(D.eye.r * 1.03, 30, 16, 0, Math.PI * 2, 0, Math.PI * .5), p = g.attributes.position, R = D.eye.r * 1.03; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), th = Math.acos(Math.max(-1, Math.min(1, y / R))), ph = Math.atan2(z, x), t2 = th * (1 + .24 * Math.max(0, front * Math.sin(ph)) ** 1.4); p.setXYZ(i, R * Math.sin(t2) * Math.cos(ph), R * Math.cos(t2), R * Math.sin(t2) * Math.sin(ph)); } g.computeVertexNormals(); return g; };
  const lidG = lidOf(1), lidL = lidOf(-1), lidM = own(new T.MeshStandardMaterial({ color: new T.Color(K.lid).convertSRGBToLinear(), roughness: 1 })), dotM = new T.MeshBasicMaterial({ color: 0xffffff });
  const whiskM = own(new T.MeshStandardMaterial({ color: 0xffffff, roughness: .4, emissive: 0xffffff, emissiveIntensity: .25 }));
  const hairM = own(new T.MeshStandardMaterial({ color: new T.Color(K.hair).convertSRGBToLinear(), roughness: .8, side: T.DoubleSide }));
  function whisker(parent, a, dir, len, droop, mat) {
    const b = a.clone().addScaledVector(dir, len * .5); b.y += len * .10; const e = a.clone().addScaledVector(dir, len); e.y -= len * droop; const c = new T.QuadraticBezierCurve3(a, b, e), n = 12, rs = 4, pos = [], idx = [];
    for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPoint(t), r = .00115 * (1 - t) ** .7 + .00012; for (let k = 0; k < rs; k++) { const w = k / rs * 6.283; pos.push(p.x, p.y + Math.cos(w) * r, p.z + Math.sin(w) * r); } if (i < n) for (let k = 0; k < rs; k++) { const q = i * rs + k, s = i * rs + (k + 1) % rs; idx.push(q, s, q + rs, s, s + rs, q + rs); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new T.Mesh(g, mat || whiskM); m.raycast = () => {}; whiskM.side = T.DoubleSide; parent.add(m);
  }
  function head(parent, x, y, z) {
    const h = new T.Group(); h.position.set(x, y, z); parent.add(h); part(D.head, h); part(D.nose, h, true); const fang = [part(D.teeth, h, true)]; const eyes = [], lids = [], wg = [];
    const H = D.hinge, jaw = new T.Group(), inJ = new T.Group(); jaw.position.set(H[0], H[1], H[2]); inJ.position.set(-H[0], -H[1], -H[2]); jaw.add(inJ); h.add(jaw); fang.push(part(D.teeth2, inJ, true));
    const tg = new T.Group(), tin = new T.Group(); tg.position.set(0, -.0665, .060); tin.position.set(0, .0665, -.060); tg.add(tin); inJ.add(tg); part(D.tongue, tin, true);
    for (const s of [-1, 1]) {
      const g = new T.Group(); g.position.set(s * D.eye.p[0], D.eye.p[1], D.eye.p[2]); g.rotation.y = s * .16; g.rotation.x = -.02; h.add(g); const look = new T.Group(); g.add(look); look.add(new T.Mesh(eyeG, eyeM)); look.rotation.y = -s * .07;
      const d = new T.Mesh(new T.SphereGeometry(.0042, 10, 8), dotM); d.position.set(-.0105, .0130, D.eye.r * .905); d.scale.z = .3; g.add(d); const d2 = new T.Mesh(new T.SphereGeometry(.0019, 8, 6), dotM); d2.position.set(.009, -.010, D.eye.r * .925); d2.scale.z = .3; g.add(d2);
      const lid = new T.Mesh(lidG, lidM); lid.rotation.x = -.42; g.add(lid); const low = new T.Mesh(lidL, lidM); low.rotation.x = Math.PI + .40; g.add(low); lid.visible = low.visible = false; lids.push([lid, low, d, d2]); eyes.push(look); const W = new T.Group(); W.position.set(s * .030, -.045, .12); h.add(W); const Wi = new T.Group(); Wi.position.set(-s * .030, .045, -.12); W.add(Wi); wg.push([W, s]);
      for (let k = 0; k < 9; k++) { const row = (k / 3) | 0, col = k % 3, a = new T.Vector3(s * (.030 + col * .010), -.040 - row * .0075, .138 - col * .011), dir = new T.Vector3(s * 1, .20 - row * .20 + (col - 1) * .05, .20 - col * .24).normalize(); whisker(Wi, a, dir, .150 + ((k * 37) % 5) * .011, .16 + row * .07); }
      for (let k = 0; k < K.hairs; k++) { const u = k / Math.max(1, K.hairs - 1), a = new T.Vector3(s * (.056 + u * .040), .070 + .012 * Math.sin(u * 3.1), .012 + ((k * 7) % 5) * .0015), dir = new T.Vector3(s * (.02 + u * .55), 1, .30 - u * .2).normalize(); whisker(h, a, dir, (.030 + ((k * 5) % 7) * .0032), .02, hairM); }
      for (let k = 0; k < 3; k++) whisker(h, new T.Vector3(s * (.050 + k * .007), .064, .090), new T.Vector3(s * (.25 + k * .24), 1, .28).normalize(), .105 - k * .012, .10);
    }
    h.userData.eyes = eyes;
    // the face takes blink, happy, jaw, tongue and smile, every one from 0 to 1.  blink shuts the eyes from the top, happy pushes the lower lids up into crescents
    h.userData.face = f => { const k = f.blink || 0, hp = (f.happy || 0) * (1 - k); lids.forEach(l => { const on = k > .03, lo = on || hp > .03; l[0].visible = on; l[1].visible = lo; l[2].visible = l[3].visible = k < .45; l[0].rotation.x = -1.30 + k * 2.0; l[1].rotation.x = Math.PI + 1.30 - k * .45 - hp * 1.02; l[1].rotation.z = 0; });
      fang.forEach(m => { m.visible = !(f.smile > .02) && (f.jaw || 0) > .02; }); jaw.rotation.x = shared.uJ.value = (f.jaw || 0) * .62; const t = f.tongue || 0; tg.scale.set(1, 1, 1 + t * .95); tg.rotation.x = t * .10 - (f.lick || 0) * .95; tg.position.y = -.0665 + (f.lick || 0) * .003; tg.position.z = .060 + t * .010; wg.forEach(([w, s]) => { w.rotation.z = s * ((f.smile || 0) * .16 - (f.jaw || 0) * .10); w.rotation.y = -s * (f.fwd || 0) * .2; }); };
    h.userData.shut = k => h.userData.face({ blink: k }); return h;
  }
  const root = new T.Group(), g = () => { const q = new T.Group(); root.add(q); return q; }, at = (p, x, y, z) => { const q = new T.Group(); q.position.set(x, y, z); p.add(q); return q; };
  const sit = g(), loaf = g(), run = g(), legs = []; part(D.sit, sit); part(D.loaf, loaf); part(D.run, run);
  for (const s of [-1, 1]) for (const f of [1, -1]) { const p = at(run, s * .062, .25, f > 0 ? .135 : -.205); p.userData.front = f; part(f > 0 ? D.legF : D.legB, p); legs.push(p); }
  const heads = [head(sit, 0, .572, .092), head(loaf, 0, .345, .255), head(run, 0, .455, .320)];
  const tails = [at(sit, .06, .035, -.185), at(loaf, .06, .035, -.255), at(run, 0, .335, -.285)]; [D.tailS, D.tailL, D.tailR].forEach((d, i) => part(d, tails[i])); loaf.visible = run.visible = false;
  // bend the neck down to a bowl: the head goes where the bent neck takes it
  const bend = a => { shared.uB.value = a; const y = .572 - .215, z = .092 - .010, c = Math.cos(a), s = Math.sin(a); heads[0].position.set(0, .215 + y * c - z * s, .010 + y * s + z * c); heads[0].userData.tip = a; };
  return { bend, smile: v => { shared.uS.value = v; }, ears: v => { shared.uE.value = v; }, root, sit, loaf, runG: run, legs, heads, tails, furs, meshes, shared, setShells: n => furs.forEach(f => { f.geometry.instanceCount = n; }), tris: () => { let n = 0; root.traverseVisible(o => { if (o.isMesh) { const q = o.geometry; n += (q.index ? q.index.count : q.attributes.position.count) / 3 * (q.instanceCount && isFinite(q.instanceCount) ? q.instanceCount : 1); } }); return n; } };
}
