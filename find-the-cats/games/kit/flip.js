/* The flip: a world you run across flat, from the side, that turns 3D when a beam of light sweeps over it.
   const F = Flip(T, K, S, C, { lane: 0, avatar })   F.box(...), F.cyl(...), F.item(...), F.spot(...), await F.flip(true|false), F.step(dt, t)
   Solids are boxes and upright cylinders.  Anything you stand on is the top of one.  In 2D you live on the plane z = F.lane. */
(() => {
'use strict';
window.Flip = (T, K, S, C, o = {}) => {
  const V3 = (x, y, z) => new T.Vector3(x, y, z), { clamp, lerp } = K, PI = Math.PI, sn = Math.sin, cs = Math.cos, wrap = a => Math.atan2(sn(a), cs(a));
  const F = { lane: o.lane || 0, mode: '2d', k: 0, solids: [], items: [], spots: [], busy: false, R: .28, H: .62, kill: o.kill ?? -14, speed2: o.speed2 || 5.2, speed3: o.speed3 || 4.4, jumpV: o.jumpV || 8.6, grav: o.grav || 24, yaw: .55, pitch: .36, dist: o.dist || 6.4 };
  const P = F.P = { p: V3(...(o.start || [0, 2, 0])), v: V3(0, 0, 0), g: false, on: null, face: 0, ph: 0, safe: null, coyote: 0, buf: 0, air: 0, lock: 0 };
  // ---- solids
  F.box = (x0, x1, y0, y1, z0, z1, opt = {}) => { const s = Object.assign({ t: 'box', x0, x1, y0, y1, z0, z1, dx: 0, dy: 0, dz: 0 }, opt); F.solids.push(s); return s; };
  F.fromMesh = (m, opt = {}) => { m.updateMatrixWorld(true); const b = new T.Box3().setFromObject(m); return F.box(b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z, opt); };
  F.cyl = (x, z, r, y0, y1, opt = {}) => { const s = Object.assign({ t: 'cyl', x, z, r, y0, y1, dx: 0, dy: 0, dz: 0 }, opt); F.solids.push(s); return s; };
  F.move = (s, dx, dy, dz) => { s.dx += dx; s.dy += dy; s.dz += dz; if (s.t === 'box') { s.x0 += dx; s.x1 += dx; s.z0 += dz; s.z1 += dz; } else { s.x += dx; s.z += dz; } s.y0 += dy; s.y1 += dy; };
  const inside = (s, x, z, r) => s.t === 'box' ? x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r : Math.hypot(x - s.x, z - s.z) < s.r + r;
  const live = s => !s.off && (F.mode === '3d' || F.k > .5 || s.both || (s.t === 'box' ? F.lane >= s.z0 - .05 && F.lane <= s.z1 + .05 : Math.abs(F.lane - s.z) <= s.r));
  const floorAt = (x, z, y, r = F.R * .7) => { let best = null; for (const s of F.solids) { if (!live(s) || s.ghost) continue; if (s.y1 <= y + .36 && inside(s, x, z, r) && (!best || s.y1 > best.y1)) best = s; } return best; };
  const blocked = (x, z, y) => { for (const s of F.solids) { if (!live(s) || s.ghost || s.soft) continue; if (s.y1 > y + .36 && s.y0 < y + F.H && inside(s, x, z, F.R)) return s; } return null; };
  // ---- things to find, and places that do something when you stand near them
  F.item = (obj, x, y, z, opt = {}) => { const it = Object.assign({ obj, p: V3(x, y, z), r: .75, got: false, t: Math.random() * 6 }, opt); obj.position.copy(it.p); S.add(obj); F.items.push(it); return it; };
  F.spot = (x, y, z, label, act, opt = {}) => { const sp = Object.assign({ p: V3(x, y, z), label, act, r: 1.2, on: true }, opt); F.spots.push(sp); return sp; };
  // ---- the beam that sweeps the screen
  const beam = document.createElement('div'); beam.style.cssText = 'position:fixed;inset:0;z-index:4;pointer-events:none;overflow:hidden;opacity:0'; beam.innerHTML = '<i style="position:absolute;top:-20%;bottom:-20%;width:46vw;left:-50vw;transform:skewX(-14deg);background:linear-gradient(90deg,#fff0,#fff6d8cc 38%,#fff 50%,#fff6d8cc 62%,#fff0);mix-blend-mode:screen;filter:blur(2px)"></i><b style="position:absolute;inset:0;background:#fffbe8;opacity:0"></b>'; document.body.appendChild(beam); const bar = beam.firstElementChild, wash = beam.lastElementChild;
  const chime = up => { [0, 4, 7, 11, 14, 19].forEach((n, i) => K.tone(523 * 2 ** ((up ? n : 19 - n) / 12), .5, .07, 'sine', i * .07)); K.hiss(1.1, .05, 3600, .0, 5000); K.zz('magic', { p: up ? 1 : .8 }); K.zz('whoosh', { w: .2, v: .7 }); };
  let fl = null; F.flip = (to3, opt = {}) => new Promise(res => { if (F.busy) return res(); F.busy = true; K.act(''); chime(to3); const k0 = F.k, k1 = to3 ? 1 : 0, dur = K.fast ? .1 : opt.dur || 1.5; if (to3) { F.yaw = opt.yaw ?? .55; } beam.style.opacity = 1; fl = { t: 0, dur, k0, k1, res, to3 }; });
  const flipStep = dt => { if (!fl) return; fl.t += dt; const u = clamp(fl.t / fl.dur, 0, 1), e = u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2; F.k = lerp(fl.k0, fl.k1, e); bar.style.left = (-50 + u * 160) + 'vw'; wash.style.opacity = Math.max(0, .55 - Math.abs(u - .5) * 2.2); if (u >= 1) { const r = fl.res; F.mode = fl.to3 ? '3d' : '2d'; if (!fl.to3) P.p.z = F.lane; beam.style.opacity = 0; fl = null; F.busy = false; r(); } };
  // ---- the camera: a long lens from far away for 2D, a close one behind for 3D, and a dolly zoom between them
  const cam = { t: V3(), y2: 0 }; F.cam = cam; let drag = null; const cv = o.canvas; if (cv) { cv.addEventListener('pointerdown', e => { if (F.mode === '3d' && e.target === cv) drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; }); addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; F.yaw -= (e.clientX - drag.x) * .006; F.pitch = clamp(F.pitch + (e.clientY - drag.y) * .004, .08, 1.1); drag.x = e.clientX; drag.y = e.clientY; F.spun = 1.2; }); addEventListener('pointerup', () => { drag = null; }); }
  F.camera = (dt, snap) => { const a = C.aspect, hh2 = Math.max(o.view2 || 4.6, (o.wide2 || 7.6) / a), f2 = 9, f3 = 56, k = F.k;
    let tx = P.p.x, ty = P.p.y + .7, tz = k > .02 ? lerp(F.lane, P.p.z, Math.min(1, k * 1.6)) : F.lane; if (F.look) { tx = F.look.x; ty = F.look.y; tz = F.look.z; } if (snap) cam.t.set(tx, ty, tz); cam.y2 = snap ? ty : lerp(cam.y2, P.g ? ty : Math.min(cam.y2, ty) + Math.max(0, ty - cam.y2 - 1.6), 1 - Math.exp(-dt * 4)); const y2 = k < .5 ? cam.y2 + (o.lift2 ?? 1.1) : ty; cam.t.x = lerp(cam.t.x, tx + (k < .5 ? P.face * .9 : 0), snap ? 1 : 1 - Math.exp(-dt * 6)); cam.t.y = lerp(cam.t.y, lerp(y2, ty, k), snap ? 1 : 1 - Math.exp(-dt * 6)); cam.t.z = lerp(cam.t.z, tz, snap ? 1 : 1 - Math.exp(-dt * 6));
    const fov = Math.exp(lerp(Math.log(f2), Math.log(f3), k)), hh = lerp(hh2, F.dist * Math.tan(f3 * PI / 360), k * k * (3 - 2 * k)), d = hh / Math.tan(fov * PI / 360), yw = lerp(0, F.yaw, k), pt = lerp(.10, F.pitch, k);
    C.fov = fov; C.near = Math.max(.05, d * .02); C.far = d + 600; C.updateProjectionMatrix(); C.position.set(cam.t.x + sn(yw) * cs(pt) * d, cam.t.y + sn(pt) * d, cam.t.z + cs(yw) * cs(pt) * d); C.lookAt(cam.t); F.camD = d;
    if (S.fog) { S.fog.near = d + (o.fogNear ?? 30); S.fog.far = d + (o.fogFar ?? 220); } };
  // ---- the player
  K.onAct = () => { if (F.busy || K.cardOn || F.lockAct) return; const sp = F.near; if (sp) { sp.act(sp); return; } P.buf = .16; };
  F.near = null;
  F.step = (dt, t) => {
    flipStep(dt); for (const s of F.solids) if (s.tick) { const was = [s.dx, s.dy, s.dz]; s.tick(s, t, dt); if (P.on === s) { P.p.x += s.dx - was[0]; P.p.y += s.dy - was[1]; P.p.z += s.dz - was[2]; } }
    const I = K.in, d3 = F.mode === '3d' && !F.busy, d2 = F.mode === '2d' && !F.busy, frozen = F.busy || F.hold || K.cardOn;
    if (F.mode === '3d') { F.yaw -= (I.lx || 0) * dt * 2.2; if (K.keys.KeyQ) F.yaw += dt * 2; if (K.keys.KeyE) F.yaw -= dt * 2; F.spun = Math.max(0, (F.spun || 0) - dt); }
    let mx = 0, mz = 0; if (!frozen) { if (d2) mx = I.x; else if (d3) { const f = V3(-sn(F.yaw), 0, -cs(F.yaw)), r = V3(cs(F.yaw), 0, -sn(F.yaw)); mx = r.x * I.x + f.x * I.y; mz = r.z * I.x + f.z * I.y; const m = Math.hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; } } }
    if (d2 && (K.keys.ArrowUp || K.keys.KeyW) && !P.upWas) P.buf = .16; P.upWas = !!(K.keys.ArrowUp || K.keys.KeyW);
    const sp = F.mode === '3d' ? F.speed3 : F.speed2, acc = P.g ? 16 : 9; P.v.x = lerp(P.v.x, mx * sp, 1 - Math.exp(-dt * acc)); P.v.z = F.mode === '3d' ? lerp(P.v.z, mz * sp, 1 - Math.exp(-dt * acc)) : 0;
    if (Math.abs(mx) > .1 || Math.abs(mz) > .1) { P.face = Math.sign(mx) || P.face; P.yawT = Math.atan2(mx, mz); }
    if (d3 && !F.spun && Math.hypot(mx, mz) > .3 && I.y > -.3) { const want = Math.atan2(-mx, -mz); F.yaw += wrap(want - F.yaw) * Math.min(1, dt * .9) * Math.abs(I.x) * .8; }
    // jump
    P.buf -= dt; P.coyote = P.g ? .12 : P.coyote - dt; if (!frozen && P.buf > 0 && P.coyote > 0) { P.v.y = F.jumpV; P.g = false; P.coyote = 0; P.buf = 0; P.on = null; K.sfx.jump(); if (o.onJump) o.onJump(); }
    const held = K.in.hold || K.keys.ArrowUp && F.mode === '2d' || K.keys.KeyW && F.mode === '2d' || K.keys.Space; P.v.y -= F.grav * (P.v.y > 0 && !held ? 1.9 : 1) * dt; P.v.y = Math.max(P.v.y, -22);
    if (frozen && !F.busy) { P.v.x = P.v.z = 0; }
    if (F.busy) { P.v.set(0, 0, 0); }
    // move: across, then up and down
    const y = P.p.y; let nx = P.p.x + P.v.x * dt, nz = P.p.z + P.v.z * dt; if (F.mode === '2d' && !F.busy) nz = F.lane;
    if (blocked(nx, P.p.z, y)) { nx = P.p.x; P.v.x = 0; } if (blocked(nx, nz, y)) { nz = P.p.z; P.v.z = 0; } P.p.x = nx; P.p.z = nz;
    let ny = y + P.v.y * dt; const fl0 = floorAt(P.p.x, P.p.z, y); if (P.v.y > 0) { for (const s of F.solids) { if (!live(s) || s.ghost || s.soft) continue; if (s.y0 >= y + F.H - .05 && s.y0 < ny + F.H && inside(s, P.p.x, P.p.z, F.R * .6)) { ny = s.y0 - F.H; P.v.y = 0; K.tone(180, .08, .06, 'square', 0, 120); } } }
    if (fl0 && ny <= fl0.y1) { const was = P.g; ny = fl0.y1; if (fl0.bounce && P.v.y < -2) { P.v.y = fl0.bounce; P.g = false; if (fl0.onBounce) fl0.onBounce(fl0); K.sfx.boing(); } else { if (!was && P.v.y < -6) { K.zz('land', { v: Math.min(1.4, -P.v.y / 9) }); if (o.onLand) o.onLand(-P.v.y); } P.v.y = 0; P.g = true; P.on = fl0; if (fl0.onStand) fl0.onStand(fl0); } } else { P.g = false; P.on = null; }
    P.p.y = ny; P.air = P.g ? 0 : P.air + dt;
    if (P.g && P.on && !P.on.tick && !P.on.noSafe && !F.busy) { P.safeT = (P.safeT || 0) + dt; if (P.safeT > .5) { P.safe = { p: P.p.clone(), mode: F.mode }; P.safeT = 0; } }
    if (P.p.y < F.kill) { const s = P.safe || { p: V3(...(o.start || [0, 2, 0])) }; P.p.copy(s.p).add(V3(0, .4, 0)); if (F.mode === '2d') P.p.z = F.lane; P.v.set(0, 0, 0); K.zz('magic', { p: 1.3, v: .8 }); if (o.onFall) o.onFall(); }
    // the things to find
    for (const it of F.items) { if (it.got) continue; it.t += dt; if (it.spin !== false) { it.obj.rotation.y += dt * 1.6; it.obj.position.y = it.p.y + sn(it.t * 2.4) * .12; } if (it.need3 && F.mode !== '3d') continue; const dz = F.mode === '2d' ? Math.abs(it.p.z - F.lane) : Math.abs(it.p.z - P.p.z); if (Math.hypot(it.p.x - P.p.x, it.p.y + .1 - (P.p.y + .35)) < it.r && dz < it.r + .2) { it.got = true; K.zz(it.need3 ? 'star' : 'coin', { v: it.need3 ? 1 : .7 }); if (it.get) it.get(it); else it.obj.visible = false; } }
    F.near = null; if (!F.busy && !K.cardOn) { let bd = 1e9; for (const s of F.spots) { if (!s.on || (s.when && !s.when())) continue; const d = Math.hypot(s.p.x - P.p.x, (F.mode === '2d' ? 0 : s.p.z - P.p.z), (s.p.y - P.p.y) * .5); if (d < s.r && d < bd) { bd = d; F.near = s; } } } K.act(F.busy || K.cardOn || F.lockAct ? '' : F.near ? (typeof F.near.label === 'function' ? F.near.label() : F.near.label) : (o.jumpLabel ?? 'Jump'));
    if (o.avatar) o.avatar(dt, t, P, F);
    F.camera(dt, false);
  };
  F.snap = () => F.camera(0, true);
  return F; };
})();
