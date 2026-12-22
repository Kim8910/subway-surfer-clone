// Loose Bolt: the models, built from smooth shapes. Sizes match the collision rules in sim.js.
const MODEL = {}, METAL = { m: 1, g: .85 }, SHINY = { g: .95 }, SOFT = { g: .35 }, LIT = { e: 1, g: .4 };
{
  // jump: a low striped barrier with lamps
  let k = new Kit();
  for (const s of [-1, 1]) k.box(s * .86, 0, 0, .42, .16, .8, .07, C.rubber, SOFT).tube([s * .86, .1, 0], [s * .86, .82, 0], .09, C.steel, METAL);
  k.box(0, .34, 0, 2.16, .48, .3, .14, C.white, { s: 3, ...SHINY });
  for (let i = -2; i <= 2; i++) k.geo(new THREE.CapsuleGeometry(.075, .24, 3, 8), C.coral, { at: [i * .4, .58, .13], rot: [0, 0, -.6], ...SHINY });
  k.tube([-1.02, .9, 0], [1.02, .9, 0], .075, C.lime, { ...LIT, n: 12 });
  for (const s of [-1, 1]) k.ball(s * .86, 1.0, 0, .12, C.warm, { ...LIT, n: 14 });
  MODEL.b = k.done(.5);

  // roll under: a hanging pink sign with arrows pointing down
  k = new Kit();
  for (const s of [-1, 1]) k.cyl(s * 1.05, 1.6, 0, .1, 3.2, C.steel, METAL).cyl(s * 1.05, .08, 0, .22, .16, C.rubber, SOFT);
  k.box(0, 3.02, 0, 2.5, .3, .42, .14, C.iron, { s: 3, g: .8 }).box(0, 1.26, 0, 1.84, 1.66, .42, .2, '#8e1a52', { s: 4, ...SHINY });
  for (const s of [-1, 1]) k.tube([s * .5, 2.9, 0], [s * .5, 3.1, 0], .06, C.steel, METAL);
  k.tube([-.84, 1.24, .1], [.84, 1.24, .1], .075, C.pink, { ...LIT, n: 12 }); for (const s of [-1, 1]) k.tube([s * .88, 1.4, .16], [s * .88, 2.78, .16], .05, C.pink, LIT);
  for (const y of [1.62, 2.12]) for (const s of [-1, 1]) k.tube([0, y, .24], [s * .5, y + .42, .24], .085, C.cream, { ...LIT, n: 10 });
  MODEL.g = k.done(.8);

  // go round: crates, a drum and a red cross
  k = new Kit();
  k.box(0, 0, 0, 2.1, 1.84, 1.8, .16, C.teal, { s: 3, g: .7 }); for (const y of [.12, 1.52]) k.box(0, y, 0, 2.18, .2, 1.88, .09, C.iron, { g: .7, m: .6 });
  k.pane('Z', 0, .92, .915, 1.5, 1.04, '#0b2a30'); for (const s of [-1, 1]) k.tube([-.36, .92 - s * .36, .96], [.36, .92 + s * .36, .96], .09, C.coral, { ...LIT, n: 10 });
  k.cyl(-.42, 2.42, -.05, .56, 1.14, C.coral, { b: .08, n: 28, ...SHINY }); for (const y of [2.12, 2.7]) k.ring(-.42, y, -.05, .565, .045, C.cream, { ...SHINY }); k.cyl(-.42, 3, -.05, .44, .06, C.steel, METAL);
  k.box(.56, 1.86, .1, .84, .74, .9, .13, C.plum, { s: 3, g: .8 }).pane('Z', .56, 2.24, .556, .5, .34, C.lime, 1);
  MODEL.f = k.done(.7);

  const tram = (body, dark, sign, on) => {
    const k = new Kit(), g = { s: 4, ...SHINY };
    k.box(0, .34, -6.5, 2.08, 2.54, 13, .34, body, g).box(0, .1, -6.5, 1.8, .34, 12.3, .12, C.rubber, SOFT).box(0, .62, -6.5, 2.13, .22, 13.05, .1, dark, SHINY);
    k.box(0, 2.72, -6.5, 1.72, .26, 12.5, .12, dark, { g: .7 });
    k.slab(0, 1.72, .0, 1.74, 1.02, .24, .04, C.rubber, { g: .6 }).pane('Z', 0, 1.72, .056, 1.62, .9, on ? '#ffd9a0' : '#123c45', on ? .55 : 0);
    k.slab(0, 2.5, .02, 1.36, .4, .16, .06, C.ink, { g: .7 }).text('Z', 0, 2.5, .085, 1.24, .31, sign, on ? C.cream : C.lime);
    k.box(0, .3, .06, 1.8, .28, .24, .11, dark, SHINY);
    for (const s of [-1, 1]) {
      k.cyl(s * .7, .98, .02, .2, .12, C.steel, { axis: 'z', ...METAL }).ball(s * .7, .98, .04, .145, on ? '#fff3d6' : C.coral, { ...LIT, n: 14 });
      const d = s > 0 ? 'X' : 'x'; for (let i = 0; i < 6; i++) k.pane(d, s * 1.043, 1.78, -1.55 - i * 1.98, 1.66, .98, on ? C.warm : i % 3 === 1 ? '#0f3a42' : pick(['#8fe9e0', C.warm, '#8fe9e0']), on || i % 3 !== 1 ? .9 : 0);
      k.tube([s * .9, 2.93, -.4], [s * .9, 2.93, -12.6], .05, on ? C.coral : C.lime, LIT);
    }
    for (let i = 0; i < 4; i++) k.box(0, 2.9, -2 - i * 3.1, 1.2, .1, 1.7, .05, C.steel, { g: .7, m: .7 });
    return k.done(.9);
  };
  MODEL.trams = [tram(C.teal, C.deep, 'DEPOT', 0), tram(C.white, C.coral, 'OFF', 0), tram('#2c5a94', '#1b3560', 'NIGHT', 0)];
  MODEL.express = tram(C.coral, C.brick, 'FAST', 1);

  // ramp to the roofs
  k = new Kit();
  { const a = Math.atan2(TOP, 5), L = Math.hypot(TOP, 5), sl = (z, up) => [0, TOP * -z / 5 + up, z];
    k.geo(new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [5, 0], [5, TOP - .1], [0, .02]].map(q => new THREE.Vector2(...q))), { depth: 1.9, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2 }).translate(0, 0, -.95).rotateY(Math.PI / 2), C.deep, { g: .7 });
    for (const s of [-1, 1]) k.tube([s * .98, .1, 0], [s * .98, TOP, -5], .1, C.steel, { ...METAL, n: 10 });
    for (let i = 0; i < 5; i++) { const z = -.75 - i * .92, m = sl(z - .3, .03), b = sl(z, .03); for (const s of [-1, 1]) k.tube([s * .62, b[1], b[2]], [0, m[1], m[2]], .07, C.lime, LIT); } }
  MODEL.r = k.done(.6);

  // bolts to collect: gold hex nuts
  const hexagon = r => { const s = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; };
  const hx = hexagon(.4), hole = new THREE.Path(); hole.absarc(0, 0, .17, 0, Math.PI * 2, true); hx.holes.push(hole);
  MODEL.nut = new Kit().geo(new THREE.ExtrudeGeometry(hx, { depth: .12, bevelEnabled: true, bevelSize: .05, bevelThickness: .06, bevelSegments: 2, curveSegments: 9 }).translate(0, 0, -.06), '#ffb81f', { m: .35, g: .9, e: .42 }).done();

  k = new Kit(); // gantry over the street
  for (const s of [-1, 1]) { k.box(s * 5.2, 0, 0, .5, 8.3, .5, .16, C.iron, { g: .7, m: .5 }); k.tube([s * 4.88, .6, .1], [s * 4.88, 7.9, .1], .06, C.coral, LIT); }
  k.box(0, 8.1, 0, 11, .5, .5, .18, C.iron, { g: .7, m: .5 }).tube([-4.7, 8.02, .12], [4.7, 8.02, .12], .07, C.coral, LIT); for (const x of [-LW, 0, LW]) k.box(x, 7.55, .1, .7, .5, .3, .12, C.rubber, SOFT).ball(x, 7.8, .24, .13, C.lime, LIT);
  MODEL.arch = k.done();

  // ---- the robot, front faces -z. Same character as the app icon --------------------------
  k = new Kit(); k.tube([0, .02, 0], [0, -.34, 0], .1, C.iron, { ...METAL, g: .6, n: 14 }).ball(0, -.12, 0, .125, C.steel, METAL).box(0, -.46, -.03, .32, .24, .46, .11, C.coral, { s: 4, ...SHINY }).box(0, -.52, -.03, .35, .09, .5, .045, C.white, { s: 3, g: .6 }); MODEL.leg = k.done();
  k = new Kit(); k.ball(0, 0, 0, .165, C.coral, SHINY).tube([0, -.05, 0], [0, -.36, 0], .075, C.iron, { ...METAL, g: .6, n: 14 }).cyl(0, -.34, 0, .13, .12, C.coral, { b: .04, ...SHINY }).ball(0, -.47, 0, .145, C.white, SHINY); MODEL.arm = k.done();
  k = new Kit();
  k.box(0, .02, 0, .76, .56, .54, .2, C.white, { s: 5, ...SHINY }).ring(0, .06, 0, .26, .05, C.iron, SOFT).cyl(0, .6, 0, .24, .1, C.coral, { b: .045, n: 28, ...SHINY }); for (let i = 0; i < 2; i++) k.ring(0, .64 + i * .05, 0, .15, .03, C.rubber, { ...SOFT, n: 24 });
  k.slab(0, .33, -.27, .3, .18, .07, .02, C.rubber, { back: 1, ...SHINY }).tube([-.07, .33, -.31], [.07, .33, -.31], .035, C.lime, LIT);
  k.box(0, .08, .34, .56, .46, .24, .1, C.iron, { s: 4, g: .8, m: .4 }).box(0, .48, .34, .4, .08, .16, .04, C.coral, SHINY); for (const s of [-1, 1]) k.tube([s * .13, .17, .45], [s * .13, .45, .45], .062, C.lime, { ...LIT, n: 14, k: 5 });
  MODEL.torso = k.done();
  k = new Kit();
  k.box(0, 0, 0, 1.06, .82, .88, .21, C.white, { s: 7, ...SHINY });
  k.slab(0, .4, -.42, .9, .63, .17, .06, C.iron, { back: 1, g: .7, b: .025, n: 12 }).slab(0, .4, -.45, .82, .55, .14, .05, '#04100f', { back: 1, g: 1, b: .02, n: 12 });
  k.box(0, .79, 0, .72, .12, .58, .055, C.coral, { s: 4, ...SHINY });
  for (const s of [-1, 1]) k.cyl(s * .54, .38, 0, .235, .08, C.rubber, { axis: 'x', b: .02, n: 32, g: .6 }).cyl(s * .59, .38, 0, .21, .13, C.coral, { axis: 'x', b: .045, n: 32, ...SHINY }).ring(s * .655, .38, 0, .11, .016, C.steel, { rot: [0, Math.PI / 2, 0], ...METAL }).cyl(s * .65, .38, 0, .085, .03, C.rubber, { axis: 'x', b: .01, g: .7 });
  for (let i = 0; i < 3; i++) k.tube([-.2, .24 + i * .12, .44], [.2, .24 + i * .12, .44], .026, C.iron, { ...SOFT, n: 10 });
  MODEL.head = k.done();
  MODEL.ant = new Kit().cyl(0, .01, 0, .085, .05, C.rubber, { b: .02 }).tube([0, 0, 0], [0, .32, 0], .025, C.steel, { ...METAL, n: 10 }).ball(0, .37, 0, .105, C.lime, { e: .85, g: 1, n: 24 }).done();
  k = new Kit(); k.cyl(0, .01, 0, .125, .025, C.steel, { ...METAL, b: .01 }).cyl(0, .08, 0, .058, .16, C.gold, METAL); for (let i = 0; i < 4; i++) k.ring(0, .03 + i * .032, 0, .06, .012, C.gold, { ...METAL, rot: [Math.PI / 2 + .1, 0, 0], n: 18, k: 6 });
  k.cyl(0, .165, 0, .135, .025, C.gold, { ...METAL, b: .01 }).geo(new THREE.ExtrudeGeometry(hexagon(.105), { depth: .08, bevelEnabled: true, bevelSize: .018, bevelThickness: .018, bevelSegments: 3 }).rotateX(-Math.PI / 2), C.gold, { ...METAL, at: [0, .19, 0] }); MODEL.bolt = k.done();
  k = new Kit(); for (const s of [-1, 1]) k.slab(s * .2, 0, 0, .165, .25, .08, .01, C.lime, { back: 1, ...LIT, b: .004, n: 10, bs: 1 }); MODEL.eyes = k.done();
  k = new Kit(); k.geo(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V3(-.125, .05, 0), V3(0, -.065, 0), V3(.125, .05, 0)), 16, .018, 8), C.lime, LIT); for (const s of [-1, 1]) k.ball(s * .125, .05, 0, .018, C.lime, { ...LIT, n: 10 }); MODEL.smile = k.done();

  k = new Kit(); // security drone
  k.box(0, 0, 0, 1.3, .62, 1.1, .29, '#20333b', { s: 5, ...SHINY }).box(0, .5, 0, .8, .22, .66, .1, C.coral, { s: 3, ...SHINY }).cyl(0, .3, -.52, .24, .14, C.steel, { axis: 'z', ...METAL }).ball(0, .3, -.54, .18, '#ff2222', LIT);
  k.tube([-.32, .34, .55], [.32, .34, .55], .07, '#ff3a2a', { ...LIT, n: 12 }); for (const s of [-1, 1]) k.tube([s * .5, .32, 0], [s * 1.35, .32, 0], .09, C.steel, METAL).ring(s * 1.35, .36, 0, .56, .07, C.iron, { ...SHINY, n: 36 }).cyl(s * 1.35, .34, 0, .13, .2, C.coral, { ...SHINY, b: .05 });
  MODEL.drone = k.done(); MODEL.rotor = new Kit().box(0, 0, 0, 1, .03, .12, .015, C.steel, METAL).box(0, 0, 0, .12, .03, 1, .015, C.steel, METAL).done();
}

// One 24-long stretch of street, with its lights. side is -1 (left) or 1 (right).
const SIGN_COL = [C.coral, C.lime, C.ice, C.warm, C.pink, C.ice, C.lime, C.coral, C.warm, C.pink, C.lime, C.coral];
function block(side, no) {
  const k = new Kit(), hl = new Halos(), X = x => side * x, wall = side > 0 ? 'x' : 'X', away = side > 0 ? 'X' : 'x', neon = no % 2 ? '#22d3c5' : C.coral;
  k.box(X(5.0), 0, -12, 1.6, .3, 24, .1, '#2c5157', { g: .6, skip: 'yzZ' }).tube([X(4.17), .2, 0], [X(4.17), .2, -24], .055, neon, { ...LIT, butt: 1 });
  for (let n = 0; n < 2; n++) {
    const z0 = -n * 12 - 6, h = pick([11, 15, 19, 24, 31]) + rnd(-2, 2), d = 11.1, x = 5.8 + rnd(0, 1.1), zf = z0 + d / 2, sk = 'yz' + away;
    const [body, trim] = pick([['#1d5a62', '#2f8088'], ['#274a72', '#3c6b9b'], ['#6b3340', '#a34c50'], ['#2b4a50', '#4b787c'], ['#54365e', '#7f5086'], ['#7a4a35', '#b77250']]);
    k.box(X(x + 4), 0, z0, 8, h, d, .3, body, { g: .4, skip: sk }).box(X(x + 3.9), h - .15, z0, 8.4, .5, d + .4, .22, trim, { g: .5, skip: sk }).box(X(x + 3.9), 3.35, z0, 8.3, .32, d + .3, .15, trim, { g: .5, skip: sk });
    const lit = pick([[C.warm, C.warm, '#ff9d6b'], [C.ice, '#7fe0d6', C.warm], [C.warm, C.ice, '#ff86b0']]);
    for (let y = 5, r = 0; y < h - 1.2; y += 2, r++) {
      for (let i = 0; i < 5; i++) { const on = Math.random() < .46; k.pane(wall, X(x - .02), y, z0 - 4.2 + i * 2.1, 1.3, 1.25, on ? pick(lit) : '#123740', on ? rnd(.6, 1) : 0); }
      for (let i = 0; i < 4; i++) { const on = Math.random() < .46; k.pane('Z', X(x + 1.05 + i * 1.8), y, zf + .02, 1.2, 1.25, on ? pick(lit) : '#123740', on ? rnd(.6, 1) : 0); }
      if (r % 3 === 1) { const i = Math.random() * 4 | 0; k.box(X(x - .22), y - 1.15, z0 - 4.2 + i * 2.1, .5, .5, .8, .1, C.steel, { g: .5, skip: away }); }
    }
    // shop: glowing glass, posts and a striped awning
    const s = pick([C.warm, '#ff8a66', C.ice, '#ffd9a0']), aw = pick([C.coral, C.teal, C.plum, '#d98a2b']);
    for (let i = 0; i < 4; i++) k.pane(wall, X(x - .03), 1.6, z0 - 3.6 + i * 2.4, 2.15, 2.2, s, .95);
    k.box(X(x - .08), .25, z0, .3, .32, 9.9, .08, trim, { g: .5, skip: away });
    for (let i = 0; i < 8; i++) k.box(X(x - .5), 2.86, z0 - 4.2 + i * 1.2, 1.35, .2, 1.2, .1, i % 2 ? C.cream : aw, { g: .5, skip: away, rot: [0, 0, side * .3] });
    hl.add(X(x - .9), 1.5, z0 + 1, 5, 4.4, s, .16);
    // neon sign, readable as you run at it
    const q = (no * 2 + n * 5 + (side > 0 ? 3 : 0)) % TALL.length, t = TALL[q], c = SIGN_COL[q], w = 1.25, sh = t.length * w * 84 / 128, sy = Math.min(h - .8, 5.2 + sh + rnd(0, 1.5)), sx = X(x - .66), sz = z0 + 4.7;
    k.box(sx, sy - sh - .14, sz, w + .2, sh + .28, .34, .15, '#0c2026', { s: 3, g: .8 }).text('Z', sx, sy - sh / 2, sz + .176, w, sh, t, c);
    for (const u of [-1, 1]) k.tube([sx + u * (w / 2 + .1), sy - sh + .06, sz + .12], [sx + u * (w / 2 + .1), sy - .06, sz + .12], .04, c, LIT); hl.add(sx, sy - sh / 2, sz + .3, w * 3.2, sh * 1.7, c, .3);
    if (Math.random() < .7) { const e = pick([C.coral, '#22d3c5', C.pink]); k.tube([X(x - .04), 3.9, zf + .02], [X(x - .04), h - .6, zf + .02], .06, e, LIT); hl.add(X(x - .04), h / 2 + 2, zf + .1, 1.6, h, e, .22); }
    // roofs
    if (Math.random() < .6) { k.cyl(X(x + 2.4), h + 1.7, z0, 1.1, 1.9, '#8a4a3a', { b: .1, g: .4 }).cyl(X(x + 2.4), h + 2.9, z0, 1.2, .6, C.iron, { r2: .2, b: .05 }); for (const u of [-1, 1]) k.tube([X(x + 2.4) + u * .7, h, z0 + .6], [X(x + 2.4) + u * .7, h + .9, z0 + .6], .07, C.iron, SOFT); }
    k.tube([X(x + 1), h, z0 + 2], [X(x + 1), h + 3.6, z0 + 2], .06, C.steel, METAL).ball(X(x + 1), h + 3.7, z0 + 2, .16, '#ff4a3a', { ...LIT, n: 10 }); hl.add(X(x + 1), h + 3.7, z0 + 2.1, 2, 2, '#ff4a3a', .5);
    if (Math.random() < .55) k.box(X(4.95), .3, z0 - 1, .85, 1.75, .8, .13, pick([C.coral, C.teal, '#2c5a94']), { s: 2, ...SHINY }).pane('Z', X(4.95), 1.42, z0 - .59, .62, .78, C.ice, .95);
    else k.cyl(X(4.95), .6, z0 + 1, .3, .62, '#b5593f', { r2: .38, b: .05, g: .5 }).ball(X(4.95), 1.2, z0 + 1, .5, '#2f8a52', { g: .3, n: 12 }).ball(X(4.85), 1.55, z0 + .9, .34, '#3fa862', { g: .3, n: 10 });
  }
  // street lamp with a curved arm
  k.tube([X(4.5), .3, -1], [X(4.5), 4.9, -1], .08, C.iron, { ...METAL, g: .6 }).cyl(X(4.5), .45, -1, .17, .4, C.iron, { g: .6 }).geo(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V3(X(4.5), 4.85, -1), V3(X(4.5), 5.7, -1), V3(X(3.55), 5.7, -1)), 10, .075, 8), C.iron, { ...METAL, g: .6 });
  k.box(X(3.35), 5.52, -1, .8, .2, .38, .09, C.iron, { g: .7 }).box(X(3.33), 5.46, -1, .62, .1, .28, .05, '#ffe2b0', LIT); hl.add(X(3.33), 5.4, -.9, 3.4, 3.4, C.warm, .5).add(X(3.33), 3.2, -1, 3, 6, C.warm, .1);
  return { solid: k.done(5), glow: hl.done() };
}
