// Loose Bolt: the look. One lightweight shader gives every model soft studio light, glossy
// reflections and a coral rim from the moon, without the cost of a full film renderer.
const C = {
  ink: '#07161b', night: '#0f3f48', teal: '#14808a', deep: '#0d4c56', ice: '#bff7f0', white: '#f1f3ea', cream: '#ffe9cb',
  coral: '#f4452f', brick: '#a92e22', lime: '#b6ff1c', pink: '#ff2f86', plum: '#5b2a55', warm: '#ffc070', gold: '#ffb21c',
  steel: '#8ea6aa', iron: '#2a3f46', rubber: '#15262b', fog: '#1b525a'
};
const lin = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);

// Shared by every material: the street bends away over the horizon, and fog glows where the moon is.
const U = {
  uBend: { value: new THREE.Vector2(0, -.0006) }, uMir: { value: 1 }, uScroll: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
  uFog: { value: new THREE.Vector3(...[1, 3, 5].map(i => parseInt(C.fog.slice(i, i + 2), 16) / 255)) }, tText: { value: null }, tWet: { value: null }, uWet: { value: 1 }
};
const BEND_GL = 'float bz = min(0., mv.z + 8.); gl_Position = projectionMatrix * (mv + vec4(uBend * bz * bz, 0., 0.));';
const FOG_GL = `
vec3 haze(vec3 c, vec3 V, float d) {
  float f = smoothstep(26., 165., d), m = pow(max(dot(-V, normalize(vec3(0., .07, -1.))), 0.), 22.);
  return mix(c, mix(uFog, vec3(.72, .40, .34), m * .26), f * f * .35 + f * .6);
}
float lamp(float z) { float q = (mod(z - uScroll + 1. + 12., 24.) - 12.) / 4.6; return exp(-q * q); }
`;
const VERT = `
attribute vec3 aCol; attribute vec4 aMat; attribute vec2 uv2_;
uniform vec2 uBend; uniform float uMir;
varying vec3 vC, vN, vW, vE; varying vec4 vM; varying vec2 vU;
void main() {
  vec4 p = vec4(position, 1.); vec3 n = normal;
  #ifdef USE_INSTANCING
    p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
  #endif
  vec4 w = modelMatrix * p, mv = viewMatrix * w; n = mat3(modelMatrix) * n;
  // in the reflection pass the world is upside down, but it is still lit the right way up
  vW = vec3(w.x, w.y * uMir, w.z); vN = vec3(n.x, n.y * uMir, n.z); vE = vec3(cameraPosition.x, cameraPosition.y * uMir, cameraPosition.z);
  vC = aCol; vM = aMat; vU = uv2_; ${BEND_GL}
}`;
const FRAG = `
uniform float uScroll; uniform vec3 uFog; uniform sampler2D tText;
varying vec3 vC, vN, vW, vE; varying vec4 vM; varying vec2 vU;
${FOG_GL}
const vec3 K = vec3(-.457, .660, .596);                       // key light: high, left, behind the camera
const vec3 MOON = vec3(0., .22, -.975);
vec3 env(vec3 r, float g) {
  float s = mix(.55, .05, g);
  vec3 c = mix(vec3(.012, .045, .052), vec3(.07, .21, .23), smoothstep(-.35, .9, r.y));
  float d = dot(r, K); vec3 kx = normalize(cross(vec3(0., 1., 0.), K)), ky = cross(K, kx);
  vec2 q = abs(vec2(dot(r, kx), dot(r, ky)) / max(d, .05)) - vec2(.5, .24);
  c += vec3(1., .94, .84) * smoothstep(s, -s * .4, length(max(q, 0.)) + min(max(q.x, q.y), 0.)) * step(0., d) * mix(.35, 2.3, g);
  c += vec3(1., .27, .13) * pow(max(dot(r, MOON), 0.), mix(5., 26., g)) * 1.5 * g;
  float h = exp(-pow((r.y - .1) * 4.5, 2.)) * g;
  return c + h * (smoothstep(.25, 1., -r.x) * vec3(.04, .55, .52) + smoothstep(.25, 1., r.x) * vec3(.75, .13, .24));
}
void main() {
  vec3 N = normalize(vN), V = normalize(vE - vW), base = vC; float gl = vM.x, me = vM.y, em = vM.z;
  if (vM.w > .5 && vM.w < 1.5) {                              // rounded pane: window, screen or lamp. vU is in units of its short side
    vec2 h = vM.xy, q = abs(vU) - h + .2; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .2, a = max(fwidth(d), .001);
    float in_ = 1. - smoothstep(-a, a, d + .05), v = vU.y / h.y * .5 + .5;
    vec3 lit = base * mix(.72, 1.25, v) * (1. - .3 * smoothstep(-.22, 0., d));
    base = mix(vec3(.012, .035, .042), mix(base, lit, step(.01, em)), in_); em *= in_; gl = mix(.45, .72, in_); me = 0.;
  } else if (vM.w > 1.5) {                                    // neon lettering
    float t = texture2D(tText, vU).r; vec3 neon = base * smoothstep(.05, .7, t) * 1.7 + smoothstep(.75, 1., t) * vec3(.5, .45, .4);
    base = mix(vec3(.010, .026, .032), neon, smoothstep(.02, .3, t)); em = smoothstep(.02, .3, t); gl = .5; me = 0.;
  }
  float nv = max(dot(N, V), 0.), wrap = clamp((dot(N, K) + .3) / 1.3, 0., 1.);
  vec3 dif = mix(vec3(.035, .10, .12), vec3(.17, .33, .37), N.y * .5 + .5) + vec3(1.18, 1.1, .98) * wrap * sqrt(wrap);
  dif += vec3(1., .72, .42) * lamp(vW.z) * (.16 + .2 * N.y) * exp(-max(vW.y, 0.) * .16);
  float fr = 1. - nv, rim = fr * fr * clamp(dot(N, MOON) * .6 + .6, 0., 1.);
  vec3 sp = env(reflect(-V, N), gl); float F = .045 + .7 * fr * fr * fr * fr * fr * gl * gl;
  vec3 c = base * dif * (1. - me) + sp * mix(vec3(F) * (.4 + gl), base * 1.5, me) + vec3(1., .3, .17) * rim * gl * gl * gl * .8;
  c = mix(c, base * 1.75 + sp * .05, em);
  c = max(mix(vec3(dot(c, vec3(.3, .55, .15))), c, 1.18), 0.);
  c = pow(1. - exp(-1.4 * c), vec3(1. / 2.2));
  gl_FragColor = vec4(haze(c, V, distance(vE, vW)), 1.);
}`;
const MAT = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG });

// Soft additive light around neon, lamps and headlights. uv runs -1..1.
const GLOW = new THREE.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute vec3 aCol; attribute vec2 uv2_; uniform vec2 uBend; varying vec3 vC; varying vec2 vU; varying float vD;
    void main() { vec4 mv = modelViewMatrix * vec4(position, 1.); vC = aCol; vU = uv2_; vD = -mv.z; ${BEND_GL} }`,
  fragmentShader: `varying vec3 vC; varying vec2 vU; varying float vD;
    void main() { float a = max(0., 1. - length(vU)); gl_FragColor = vec4(vC * a * a * (1. - smoothstep(50., 165., vD)), 1.); }`
});
// Soft shadows on the ground.
const SHADE = new THREE.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false,
  vertexShader: `varying vec2 vU; uniform vec2 uBend; void main() { vU = uv * 2. - 1.; vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.); ${BEND_GL} }`,
  fragmentShader: `varying vec2 vU; void main() { vec2 q = max(abs(vU) - .35, 0.) / .65; float a = max(0., 1. - length(q)); gl_FragColor = vec4(.0, .02, .03, a * a * .62); }`
});
// Wet asphalt: a blurred, rippled mirror of the street, clearer where there are puddles.
const ROAD = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: `uniform vec2 uBend; varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.), mv = viewMatrix * w; vW = w.xyz; ${BEND_GL} }`,
  fragmentShader: `uniform float uScroll, uWet; uniform vec3 uFog; uniform vec2 uRes; uniform sampler2D tWet; varying vec3 vW; ${FOG_GL}
    float hash(vec2 p) { p = mod(p, 97.); return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); }
    float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
    void main() {
      vec2 p = vec2(vW.x, vW.z - uScroll); vec3 V = normalize(cameraPosition - vW); float dist = distance(cameraPosition, vW);
      float pud = smoothstep(.42, .62, ns(p * vec2(.55, .22)) * .7 + ns(p * vec2(1.7, .8)) * .3), g = ns(p * 9.) - .5, r = ns(p * vec2(3., 1.4)) - .5;
      vec3 c = vec3(.045, .115, .135) * (1. + g * .5 * exp(-dist * .05)) + vec3(.62, .42, .24) * lamp(vW.z) * (.32 + g * .12) * smoothstep(9., 2., abs(vW.x));
      float f = mix(.34, .62, pud) + .3 * pow(1. - max(V.y, 0.), 4.);
      vec2 uv = gl_FragCoord.xy / uRes + vec2(r, g * .5) * mix(.018, .005, pud) * exp(-dist * .02);
      vec3 m = mix(uFog * .8, texture2D(tWet, uv, mix(2.6, .4, pud)).rgb, uWet);
      gl_FragColor = vec4(haze(c * (1. - f * .5) + m * f, V, dist), 1.);
    }`
});

// ---- model building ------------------------------------------------------------------
// A Kit collects smooth shapes and merges them into one mesh. o: g gloss, m metal, e glow, at, rot.
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.u = []; this.i = []; }
  raw(p, n, idx, col, mat, uv) {
    const b = this.p.length / 3; for (const v of p) this.p.push(v); for (const v of n) this.n.push(v);
    for (let k = 0; k < p.length / 3; k++) { this.c.push(...col); this.m.push(...mat); this.u.push(uv ? uv[k * 2] : 0, uv ? uv[k * 2 + 1] : 0); }
    for (const v of idx) this.i.push(v + b); return this;
  }
  geo(g, col, o = {}) {
    const m = new THREE.Matrix4().compose(V3(...(o.at || [0, 0, 0])), o.q || new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot || [0, 0, 0]))), V3(1, 1, 1)); g.applyMatrix4(m);
    const P = g.attributes.position.array, idx = g.index ? g.index.array : [...Array(P.length / 3).keys()];
    return this.raw(P, g.attributes.normal.array, idx, lin(col), [o.g ?? .75, o.m || 0, o.e || 0, 0]);
  }
  // rounded box: x and z are its centre, y its underside. r corner radius, s smoothness
  box(x, y, z, w, h, d, r, col, o = {}) {
    const s = o.s || 1, H = [w / 2, h / 2, d / 2]; r = Math.min(r, ...H); const p = [], n = [], ix = [], L = [];
    for (let i = 0; i <= s; i++) L.push([-1, -Math.tan((1 - i / s) * Math.PI / 4)]); for (let i = 0; i <= s; i++) L.push([1, Math.tan(i / s * Math.PI / 4)]);
    const R = L.length, skip = o.skip || '';
    [[0, 1, 2, 1, 'Z'], [1, 0, 2, -1, 'z'], [1, 2, 0, 1, 'X'], [2, 1, 0, -1, 'x'], [2, 0, 1, 1, 'Y'], [0, 2, 1, -1, 'y']].forEach(([a, b, c, sg, nm]) => {
      if (skip.includes(nm)) return; const o0 = p.length / 3;
      for (const [sa, ta] of L) for (const [sb, tb] of L) {
        const v = [0, 0, 0]; v[a] = ta; v[b] = tb; v[c] = sg; const l = Math.hypot(...v); for (let k = 0; k < 3; k++) v[k] /= l;
        const q = [0, 0, 0]; q[a] = sa * (H[a] - r) + r * v[a]; q[b] = sb * (H[b] - r) + r * v[b]; q[c] = sg * (H[c] - r) + r * v[c]; p.push(...q); n.push(...v);
      }
      for (let i = 0; i < R - 1; i++) for (let j = 0; j < R - 1; j++) { const k = o0 + i * R + j; ix.push(k, k + R, k + R + 1, k, k + R + 1, k + 1); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix);
    return this.geo(g, col, { ...o, at: [x, y + h / 2, z] });
  }
  // cylinder with softened rims. axis x, y or z; centred on x, y, z
  cyl(x, y, z, r, h, col, o = {}) {
    const b = Math.min(o.b ?? .03, r * .9, h / 2), t = o.r2 ?? r, P = [[0, -h / 2]]; for (let i = 0; i <= 3; i++) { const a = i / 3 * Math.PI / 2; P.push([r - b + b * Math.sin(a), -h / 2 + b - b * Math.cos(a)]); }
    for (let i = 0; i <= 3; i++) { const a = i / 3 * Math.PI / 2; P.push([t - b + b * Math.cos(a), h / 2 - b + b * Math.sin(a)]); } P.push([0, h / 2]);
    return this.geo(new THREE.LatheGeometry(P.map(q => new THREE.Vector2(...q)), o.n || 16), col, { ...o, at: [x, y, z], rot: o.rot || { x: [0, 0, Math.PI / 2], z: [Math.PI / 2, 0, 0], y: [0, 0, 0] }[o.axis || 'y'] });
  }
  tube(a, b, r, col, o = {}) {
    const A = V3(...a), B = V3(...b), d = B.clone().sub(A), l = d.length();
    return this.geo(new THREE.CapsuleGeometry(r, Math.max(.001, l - (o.butt ? 0 : 2 * r)), o.k || 2, o.n || 7), col, { ...o, at: A.add(B).multiplyScalar(.5).toArray(), q: new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()) });
  }
  ball(x, y, z, r, col, o = {}) { return this.geo(new THREE.SphereGeometry(r, o.n || 20, (o.n || 16) * .6 | 0), col, { ...o, at: [x, y, z] }); }
  ring(x, y, z, R, r, col, o = {}) { return this.geo(new THREE.TorusGeometry(R, r, o.k || 7, o.n || 24), col, { ...o, at: [x, y, z], rot: o.rot || [Math.PI / 2, 0, 0] }); }
  // rounded slab standing up and facing +z (or -z with back)
  slab(x, y, z, w, h, rad, t, col, o = {}) {
    const s = new THREE.Shape(), a = w / 2 - rad, b = h / 2 - rad, bv = o.b ?? .03, k = rad - bv > .001 ? rad - bv : .001;
    s.absarc(a, b, k, 0, Math.PI / 2); s.absarc(-a, b, k, Math.PI / 2, Math.PI); s.absarc(-a, -b, k, Math.PI, Math.PI * 1.5); s.absarc(a, -b, k, Math.PI * 1.5, Math.PI * 2);
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelSegments: o.bs || 2, curveSegments: o.n || 6 }); g.translate(0, 0, -t / 2);
    return this.geo(g, col, { ...o, at: [x, y, z], rot: o.back ? [0, Math.PI, 0] : o.rot });
  }
  quad(dir, x, y, z, w, h, col, mat, uv) {
    const [a, b, n] = { Z: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], z: [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], X: [[0, 0, -1], [0, 1, 0], [1, 0, 0]], x: [[0, 0, 1], [0, 1, 0], [-1, 0, 0]] }[dir], p = [];
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(x + a[0] * i * w / 2 + b[0] * j * h / 2, y + a[1] * i * w / 2 + b[1] * j * h / 2, z + a[2] * i * w / 2 + b[2] * j * h / 2);
    return this.raw(p, [...n, ...n, ...n, ...n], [0, 1, 2, 0, 2, 3], col, mat, uv);
  }
  // glass pane with rounded corners, centred; e 0 dark glass, 1 lit
  pane(dir, x, y, z, w, h, col, e = 0) { const s = Math.min(w, h), a = w / s / 2, b = h / s / 2; return this.quad(dir, x, y, z, w, h, lin(col), [a, b, e, 1], [-a, -b, a, -b, a, b, -a, b]); }
  text(dir, x, y, z, w, h, word, col) { const [u0, v0, u1, v1] = CELL[word]; return this.quad(dir, x, y, z, w, h, lin(col), [0, 0, 1, 2], [u0, v0, u1, v0, u1, v1, u0, v1]); }
  done(ground) {                                             // ground: darken near the floor, as if light can't reach
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    if (ground) for (let k = 0; k < this.p.length / 3; k++) if (!this.m[k * 4 + 2]) { const q = .5 + .5 * Math.min(1, Math.max(0, this.p[k * 3 + 1] / ground)); for (let j = 0; j < 3; j++) this.c[k * 3 + j] *= q; }
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('aCol', F(this.c, 3)); g.setAttribute('aMat', F(this.m, 4)); g.setAttribute('uv2_', F(this.u, 2)); g.setIndex(this.i); return g;
  }
}
class Halos {
  constructor() { this.p = []; this.c = []; this.u = []; this.i = []; }
  add(x, y, z, w, h, col, k = .5) { const b = this.p.length / 3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.p.push(x + i * w / 2, y + j * h / 2, z); this.c.push(...lin(col).map(v => Math.sqrt(v) * k)); this.u.push(i, j); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); return this; }
  done() { const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', this.p, 3], ['aCol', this.c, 3], ['uv2_', this.u, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.i); return g; }
}

// ---- neon lettering, painted once into a texture ------------------------------------------
const TALL = ['RAMEN', 'PARTS', 'HOTEL', 'OIL', 'REPAIR', 'ARCADE', 'FUSE', 'CAFE', 'SCRAP', '24H', 'VOLT', 'CLUB'], WIDE = ['DEPOT', 'NIGHT', 'OFF', 'FAST'], CELL = {};
TALL.forEach((t, k) => { const x = k % 8 * 128, y = (k / 8 | 0) * 512; CELL[t] = [x / 1024, 1 - (y + t.length * 84) / 1024, (x + 128) / 1024, 1 - y / 1024]; });
WIDE.forEach((t, k) => { const y = 512 + k * 128; CELL[t] = [.5, 1 - (y + 128) / 1024, 1, 1 - y / 1024]; });
{
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 1024; const t = new THREE.CanvasTexture(c); t.anisotropy = 4; U.tText.value = t;
  const paint = () => {
    x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); x.textAlign = 'center'; x.textBaseline = 'middle';
    const put = (s, px, py, size) => { x.font = `${size}px "Tilt Neon", "Nunito", sans-serif`; x.shadowColor = '#fff'; x.shadowBlur = 16; x.fillStyle = 'rgba(255,255,255,.55)'; x.fillText(s, px, py); x.shadowBlur = 0; x.fillStyle = '#fff'; x.fillText(s, px, py); x.lineWidth = 2; x.strokeStyle = '#fff'; x.strokeText(s, px, py); };
    TALL.forEach((s, k) => [...s].forEach((ch, i) => put(ch, k % 8 * 128 + 64, (k / 8 | 0) * 512 + 45 + i * 84, 88)));
    WIDE.forEach((s, k) => put(s, 768, 512 + k * 128 + 66, 104)); t.needsUpdate = true;
  };
  paint(); if (document.fonts) document.fonts.load('88px "Tilt Neon"', 'RAMEN').then(paint).catch(() => {});
}
