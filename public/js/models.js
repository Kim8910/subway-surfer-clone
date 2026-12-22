// Loose Bolt: every model is a list of boxes, merged into one mesh with its light painted on.
const C = {
  ink: '#06181a', slate: '#16393d', steel: '#2b5a5f', teal: '#12787a', ice: '#c9fff6', white: '#eef6ee',
  coral: '#ff5b45', brick: '#a83226', lime: '#d6ff3f', pink: '#ff3d8b', warm: '#ffd08a', gold: '#ffd93b', dark: '#0a2225', fog: '#173f44'
};
const BEND = { value: new THREE.Vector2(0, -.0006) };
// Bends the far end of the street away, so the city rolls up over the horizon.
function bendy(m) {
  m.onBeforeCompile = s => {
    s.uniforms.uBend = BEND;
    s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nfloat bz = min(0., mvPosition.z + 8.); gl_Position = projectionMatrix * (mvPosition + vec4(uBend * bz * bz, 0., 0.));');
  };
  return m;
}
const MAT = bendy(new THREE.MeshBasicMaterial({ vertexColors: true }));

const col = c => new THREE.Color(c);
// box: [centre x, bottom y, centre z, width, height, depth, colour, glows?, faces?]
const FACES = {
  Y: [1.12, [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], y: [.35, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  Z: [.88, [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], z: [.7, [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
  X: [.62, [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]], x: [.62, [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]]
};
function vox(list, street) {
  const pos = [], cl = [], idx = [];
  const glowA = col(C.coral), glowB = col(C.teal);
  for (const [x, y, z, w, h, d, c, glow, only] of list) {
    const base = col(c);
    for (const f of only || 'YZzXx') {
      const [sh, pts] = FACES[f], n = pos.length / 3;
      for (const [a, b, e] of pts) {
        const py = y + b * h; pos.push(x + (a - .5) * w, py, z + (e - .5) * d);
        const k = glow ? 1 : sh; let r = base.r * k, g = base.g * k, bl = base.b * k;
        if (street && !glow) {                       // light spilling up from the street
          const s = Math.exp(-py / 5) * .3, q = z % 12 > 6 ? glowA : glowB;
          r += q.r * s; g += q.g * s; bl += q.b * s;
        }
        cl.push(Math.min(1, r), Math.min(1, g), Math.min(1, bl));
      }
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
  g.setIndex(idx); return g;
}

const FONT = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '111101101101111', P: '111101111100100', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', Y: '101101010010010', 2: '110001010100111', 4: '101101111001001', 7: '111001010010010', 8: '111101111101111' };
// letters built from cubes, facing the runner; down = stacked like a shop sign
function words(t, x, y, z, u, c, down) {
  const out = []; [...t].forEach((ch, i) => [...(FONT[ch] || '')].forEach((b, j) => {
    if (b === '1') out.push([x + (j % 3 - 1) * u + (down ? 0 : (i - (t.length - 1) / 2) * 4 * u), y - (j / 3 | 0) * u - (down ? i * 6 * u : 0), z, u * .92, u * .92, u * .7, c, 1, 'ZXxYy']);
  })); return out;
}

const MODEL = {};
{
  const hz = (y, a, b, w = 2.1) => [...Array(6)].map((_, i) => [(i - 2.5) * w / 6, y, .26, w / 6, .3, .06, i % 2 ? a : b, 1, 'ZYXx']);
  // jump: low, lime
  MODEL.b = vox([[-.9, 0, 0, .28, .95, .5, C.steel], [.9, 0, 0, .28, .95, .5, C.steel], [0, .3, 0, 2.1, .5, .44, C.slate], [0, .8, 0, 2.2, .16, .54, C.lime, 1],
    ...hz(.4, C.ink, C.lime), [-.9, .96, 0, .2, .2, .2, C.white, 1], [.9, .96, 0, .2, .2, .2, C.white, 1]]);
  // roll: hangs, pink
  const chev = [0, 1, 2].flatMap(i => [-1, 1].map(s => [s * (.2 + i * .24), 1.62 + i * .24, .3, .26, .26, .08, C.white, 1, 'Z']));
  MODEL.g = vox([[-1.02, 0, 0, .18, 3.3, .4, C.steel], [1.02, 0, 0, .18, 3.3, .4, C.steel], [0, 1.2, 0, 1.9, 1.75, .5, '#7d1c4b'], [0, 1.2, .02, 2, .14, .56, C.pink, 1, 'YyZzXx'], [0, 2.85, .02, 2.2, .14, .56, C.pink, 1],
    [-.9, 1.3, .04, .1, 1.6, .5, C.pink, 1], [.9, 1.3, .04, .1, 1.6, .5, C.pink, 1], ...chev, [0, 3, 0, 2.3, .3, .5, C.steel]]);
  // go round: crates with a cross
  const cross = [-2, -1, 0, 1, 2].flatMap(i => (i ? [[i, i], [i, -i]] : [[0, 0]]).map(([a, b]) => [a * .24, .95 + b * .24, .93, .25, .25, .06, C.coral, 1, 'Z']));
  MODEL.f = vox([[0, 0, 0, 2.1, 1.85, 1.8, '#1f5257'], [0, 0, 0, 2.2, .18, 1.9, C.ink], [0, 1.7, 0, 2.2, .2, 1.9, C.steel], [-1, 0, .02, .16, 1.85, 1.86, C.steel], [1, 0, .02, .16, 1.85, 1.86, C.steel],
    ...cross, [-.35, 1.9, -.1, 1.3, 1.2, 1.4, C.brick], [-.35, 2.98, -.1, 1.4, .14, 1.5, C.coral], [-.35, 2.35, .62, .7, .2, .06, C.warm, 1, 'Z'], [.68, 1.9, .2, .6, .65, .7, '#2f7f7d'], [.68, 2.05, .56, .3, .2, .05, C.lime, 1, 'Z']]);
  const tram = (body, dark, sign, on) => {
    const b = [[0, .35, -6.5, 2.06, 2.4, 13, body], [0, .1, -6.5, 1.8, .3, 12.4, C.ink], [0, 2.75, -6.5, 1.9, .22, 12.8, dark], [0, .85, -6.5, 2.1, .16, 13.04, on ? C.white : C.ice, 1],
      [0, 1.35, .02, 1.7, .95, .1, '#0b2b30', 0, 'Z'], [-.35, 1.7, .08, .5, .45, .02, on ? C.warm : '#2f7f86', 1, 'Z'], [0, 2.38, .06, 1.3, .34, .06, C.ink],
      ...words(sign, 0, 2.6, .1, .055, on ? C.white : C.lime), [0, .2, .1, 1.7, .25, .2, dark]];
    for (const s of [-1, 1]) {
      b.push([s * .72, 1, .06, .36, .24, .1, on ? '#ffffff' : C.coral, 1]);
      for (let i = 0; i < 6; i++) b.push([s * 1.04, 1.3, -1.6 - i * 2, .04, .95, 1.5, i % 3 === 1 ? '#0f3a40' : on ? C.warm : '#8fe5dc', 1, 'Xx']);
    }
    for (let i = 0; i < 4; i++) b.push([0, 2.97, -2 - i * 3.1, 1.3, .06, 1.6, C.steel]);
    for (const s of [-1, 1]) b.push([s * .93, 2.92, -6.5, .07, .1, 12.8, on ? C.coral : C.lime, 1]);
    return vox(b);
  };
  MODEL.trams = [tram(C.teal, '#0c4f52', 'DEPOT', 0), tram('#cfe3dc', '#5b8285', 'OFF', 0), tram('#2a4f73', '#17304a', 'NIGHT', 0)];
  MODEL.express = tram(C.coral, C.brick, 'FAST', 1);
  const rb = [];
  for (let i = 0; i < 10; i++) { rb.push([0, 0, -.25 - i * .5, 2.05, TOP * (i + 1) / 10 - .06, .5, i % 2 ? '#1f5257' : C.slate]); rb.push([0, TOP * (i + 1) / 10 - .1, -.05 - i * .5, i % 2 ? 1.1 : 2.05, .12, .12, C.lime, 1]); }
  MODEL.r = vox(rb);
  // bolts to collect are chunky hex nuts
  MODEL.nut = vox([[0, .24, 0, .52, .2, .2, C.gold, 1], [0, -.44, 0, .52, .2, .2, C.gold, 1], [-.33, -.24, 0, .2, .48, .2, '#ffb52b', 1], [.33, -.24, 0, .2, .48, .2, '#ffe98a', 1], [-.24, .12, 0, .2, .2, .2, C.gold, 1], [.24, .12, 0, .2, .2, .2, '#ffe98a', 1], [-.24, -.32, 0, .2, .2, .2, '#ffb52b', 1], [.24, -.32, 0, .2, .2, .2, C.gold, 1]].map(b => { b[8] = 'YyZzXx'; return b; }));
  MODEL.arch = vox([[-5.2, 0, 0, .5, 8.4, .5, C.slate], [5.2, 0, 0, .5, 8.4, .5, C.slate], [0, 8.2, 0, 11, .4, .5, C.slate], [0, 8.05, .1, 10.4, .14, .4, C.coral, 1, 'YyZzXx'], [-4.9, 0, .1, .1, 8, .2, C.coral, 1], [4.9, 0, .1, .1, 8, .2, C.coral, 1]]);

  // robot, front faces -z
  const L = .27;
  MODEL.leg = vox([[0, -.42, 0, L, .42, .3, '#35686b'], [0, -.52, -.05, .34, .16, .46, C.coral], [0, -.3, 0, .3, .1, .33, C.ink]].map(b => { b[8] = 'YyZzXx'; return b; }));
  MODEL.arm = vox([[0, -.4, 0, .2, .42, .22, '#35686b'], [0, -.56, 0, .26, .2, .28, C.coral], [0, -.02, 0, .26, .14, .28, C.white]].map(b => { b[8] = 'YyZzXx'; return b; }));
  MODEL.torso = vox([[0, 0, 0, .82, .6, .52, C.white, 0, 'YyZzXx'], [0, 0, 0, .86, .12, .56, C.coral, 0, 'YyZzXx'], [0, .22, -.27, .34, .22, .04, C.lime, 1, 'z'],
    [0, .06, .36, .56, .5, .22, '#35686b'], [-.13, .14, .48, .14, .34, .04, C.lime, 1, 'ZXx'], [.13, .14, .48, .14, .34, .04, C.lime, 1, 'ZXx']]);
  MODEL.head = vox([[0, 0, 0, 1, .7, .8, C.white, 0, 'YyZzXx'], [0, .08, -.41, .84, .52, .04, C.ink, 1, 'z'], [0, .7, 0, .7, .08, .56, C.coral], [-.55, .18, 0, .14, .32, .34, C.coral], [.55, .18, 0, .14, .32, .34, C.coral],
    [.28, .78, .1, .08, .34, .08, '#35686b'], [.28, 1.1, .1, .2, .2, .2, C.lime, 1], [-.22, .78, -.05, .2, .1, .2, C.gold], [-.22, .86, -.05, .1, .12, .1, C.gold], [0, .14, .41, .5, .1, .03, '#b9cfc8'], [0, .32, .41, .5, .1, .03, '#b9cfc8']]);
  MODEL.eyes = vox([[-.2, -.13, 0, .16, .26, .03, C.lime, 1, 'z'], [.2, -.13, 0, .16, .26, .03, C.lime, 1, 'z']]);
  MODEL.smile = vox([[0, 0, 0, .2, .05, .03, C.lime, 1, 'z'], [-.12, .05, 0, .05, .05, .03, C.lime, 1, 'z'], [.12, .05, 0, .05, .05, .03, C.lime, 1, 'z']]);
  MODEL.drone = vox([[0, 0, 0, 1.3, .5, 1, '#20353b', 0, 'YyZzXx'], [0, .5, 0, .8, .2, .6, C.brick], [0, .1, -.52, .5, .32, .08, '#ff2a2a', 1, 'z'], [0, .15, .52, .7, .16, .06, C.coral, 1, 'Z'], [-1, .2, 0, .8, .1, .16, C.steel, 0, 'YyZzXx'], [1, .2, 0, .8, .1, .16, C.steel, 0, 'YyZzXx']]);
  MODEL.rotor = vox([[0, 0, 0, 1.1, .05, .14, C.ice], [0, 0, 0, .14, .05, 1.1, C.ice]]);
}

// One 24-long stretch of street. side is -1 (left) or 1 (right).
const SIGNS = [['RAMEN', C.coral], ['PARTS', C.lime], ['HOTEL', C.ice], ['OIL', C.warm], ['REPAIR', C.pink], ['ARCADE', C.ice], ['FUSE', C.lime], ['CAFE', C.coral], ['SCRAP', C.warm], ['24H', C.pink], ['VOLT', C.lime], ['CLUB', C.coral]];
function block(side, k) {
  const b = [], X = x => side * x, wall = side > 0 ? 'x' : 'X';
  b.push([X(4.95), 0, -12, 1.5, .3, 24, '#1a454a'], [X(4.2), 0, -12, .12, .34, 24, k % 2 ? C.teal : C.coral, 1]);
  for (let n = 0; n < 2; n++) {
    const z0 = -n * 12 - 6, h = pick([11, 15, 19, 24, 31]) + rnd(-2, 2), d = 11.2, w = 8, set = rnd(0, 1.2), x = 5.8 + set;
    const body = pick(['#17454a', '#1c3d52', '#123a3b', '#2b3f4c', '#3a3a45']);
    b.push([X(x + w / 2), 0, z0, w, h, d, body, 0, 'YZ' + wall]);
    b.push([X(x + w / 2 - .1), h, z0, w + .3, .4, d + .3, C.slate, 0, 'YZ' + wall]);
    const lit = pick([[C.warm, C.warm, '#ff9d6b'], [C.ice, '#7fe0d6', C.warm], [C.warm, C.ice, C.pink]]);
    // windows on the street wall and on the wall that faces you
    for (let y = 4.4; y < h - 1.2; y += 1.9) {
      for (let i = 0; i < 5; i++) { const on = Math.random() < .42; b.push([X(x - .03), y, z0 - 4.2 + i * 2.1, .06, 1.05, 1.2, on ? pick(lit) : '#0c2b30', on, wall]); }
      for (let i = 0; i < 4; i++) { const on = Math.random() < .42; b.push([X(x + 1 + i * 1.9), y, z0 + d / 2 + .03, 1.1, 1.05, .06, on ? pick(lit) : '#0c2b30', on, 'Z']); }
    }
    // shop front
    const s = pick([C.warm, C.coral, C.ice, '#7fe0d6']);
    b.push([X(x - .05), .5, z0, .1, 2.1, 8.6, s, 1, wall], [X(x - .5), 2.9, z0, 1.2, .3, 9.4, pick([C.brick, C.teal, '#8f8a3a']), 0, 'YyZ' + wall]);
    for (let i = 0; i < 5; i++) b.push([X(x - .12), .3, z0 - 3.8 + i * 1.9, .14, 2.5, .24, C.dark, 0, 'Z' + wall]);
    // hanging sign, readable as you run at it
    const [t, c] = SIGNS[(k * 2 + n * 5 + (side > 0 ? 3 : 0)) % SIGNS.length], u = .27, sh = t.length * 6 * u + .3, sy = Math.min(h - 1, 5 + sh + rnd(0, 1.5)), sx = x - .62;
    b.push([X(sx), sy - sh, z0 + 4.6, 1.25, sh, .3, C.dark, 0, 'YyZXx'], [X(sx), sy, z0 + 4.6, 1.35, .1, .36, c, 1], [X(sx), sy - sh - .1, z0 + 4.6, 1.35, .1, .36, c, 1, 'YyZXx']);
    b.push(...words(t, X(sx), sy - .5, z0 + 4.8, u, c, true));
    // neon edges and roof clutter
    if (Math.random() < .6) b.push([X(x - .06), 3.4, z0 + d / 2, .14, h - 3.6, .14, pick([C.coral, C.teal, C.pink]), 1, 'YZXx']);
    if (Math.random() < .6) b.push([X(x + 2.5), h + .4, z0, 2.4, 2.2, 2.4, '#3a2a30', 0, 'YZXx'], [X(x + 2.5), h + 2.6, z0, 1.6, .4, 1.6, C.steel, 0, 'YZXx']);
    b.push([X(x + 1), h, z0 + 2, .16, rnd(2, 5), .16, C.steel, 0, 'ZXx'], [X(x + 1), h + 5, z0 + 2, .3, .3, .3, C.coral, 1]);
    if (Math.random() < .5) b.push([X(4.9), .3, z0 - 1, .9, 1.7, .8, pick([C.brick, C.teal])], [X(4.9), .9, z0 - .58, .66, .8, .04, C.ice, 1, 'Z']);
  }
  b.push([X(4.5), .3, -1, .16, 5.2, .16, C.steel], [X(3.9), 5.4, -1, 1.4, .14, .2, C.steel], [X(3.4), 5.26, -1, .6, .14, .24, C.warm, 1, 'YyZXx']);
  return vox(b, true);
}
