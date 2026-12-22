// Loose Bolt: drawing, input, menus and saving. Rules are in sim.js.
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fmt = n => Math.floor(n).toLocaleString('en');

// ---- saved progress --------------------------------------------------------------
const KEY = 'loose-bolt-v1';
let save = { coins: 0, best: 0, set: 0, done: [0, 0, 0], metres: 0, runs: 0, music: 1, sfx: 1 };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }

// ---- scene -------------------------------------------------------------------------
let gl;
try { gl = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('fail').hidden = false; throw e; }
gl.autoClear = false; gl.setClearColor(C.fog); $('stage').appendChild(gl.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .1, 400), world = new THREE.Group(), floor = new THREE.Group(); scene.add(world, floor);
const mesh = (g, p, m) => { const o = new THREE.Mesh(g, m || MAT); o.frustumCulled = false; (p || world).add(o); return o; };
const paint = (W, H, f) => { const c = document.createElement('canvas'); c.width = W; c.height = H; f(c.getContext('2d')); return new THREE.CanvasTexture(c); };

// backdrop: night sky, a big soft moon and a hazy skyline, a little out of focus like a film background
const sky = (() => {
  const g = new THREE.Group(); world.add(g);
  const layer = (W, H, w_, h_, y, z, f, order, blend) => { const m = mesh(new THREE.PlaneGeometry(w_, h_), g, new THREE.MeshBasicMaterial({ map: paint(W, H, f), fog: false, depthWrite: false, transparent: order > -10, blending: blend || THREE.NormalBlending })); m.position.set(0, y, z); m.renderOrder = order; };
  layer(256, 1024, 440, 440, 0, 0, x => {
    const im = x.createImageData(256, 1024), at = [[0, 4, 18, 26], [.28, 6, 34, 44], [.44, 20, 78, 86], [.5, 58, 104, 104], [.52, 27, 82, 90], [1, 27, 82, 90]];
    for (let j = 0; j < 1024; j++) { const v = j / 1024, k = Math.max(1, at.findIndex(q => q[0] >= v)), A = at[k - 1], B = at[k], f = (v - A[0]) / (B[0] - A[0] || 1); for (let i = 0; i < 256; i++) { const o = (j * 256 + i) * 4; for (let c = 0; c < 3; c++) im.data[o + c] = A[c + 1] + (B[c + 1] - A[c + 1]) * f + rnd(-1, 1); im.data[o + 3] = 255; } }
    x.putImageData(im, 0, 0);
  }, -10);
  layer(256, 256, 170, 170, 27, .5, x => { const r = x.createRadialGradient(128, 128, 30, 128, 128, 128); r.addColorStop(0, 'rgba(255,110,75,.62)'); r.addColorStop(.4, 'rgba(255,96,70,.24)'); r.addColorStop(1, 'rgba(255,90,70,0)'); x.fillStyle = r; x.fillRect(0, 0, 256, 256); }, -9, THREE.AdditiveBlending);
  layer(512, 512, 54, 54, 28, 1, x => {
    const r = x.createLinearGradient(0, 10, 0, 500); r.addColorStop(0, '#ffe0b0'); r.addColorStop(.5, '#ff9468'); r.addColorStop(1, '#ff4c38'); x.beginPath(); x.arc(256, 256, 246, 0, 7); x.fillStyle = r; x.fill(); x.clip();
    x.filter = 'blur(7px)'; x.fillStyle = 'rgba(190,60,40,.2)'; for (const [a, b, c] of [[150, 170, 44], [330, 110, 28], [350, 260, 40], [100, 300, 26], [230, 330, 34], [260, 200, 16]]) { x.beginPath(); x.arc(a, b, c, 0, 7); x.fill(); }
  }, -8);
  layer(2048, 512, 420, 105, 30, 2, x => {
    for (const [c, lo, hi, bl] of [['#2b6a70', 120, 330, 3], ['#1d5058', 50, 220, 2]]) { x.filter = `blur(${bl}px)`; for (let a = -20; a < 2060;) { const W = rnd(34, 92), mid = Math.abs(a + W / 2 - 1024) < 190 ? .5 : 1, H = rnd(lo, hi) * mid; x.fillStyle = c; x.beginPath(); x.roundRect ? x.roundRect(a, 412 - H, W, H + 100, 8) : x.rect(a, 412 - H, W, H + 100); x.fill();
      for (let k = 0; k < H * W / 900; k++) { x.fillStyle = pick(['#ffd08a', '#bff7f0', '#ff9d7a']); x.globalAlpha = rnd(.25, .8); x.beginPath(); x.arc(a + rnd(6, W - 6), 412 - rnd(4, H - 6), rnd(1.5, 3.4), 0, 7); x.fill(); x.globalAlpha = 1; } a += W + rnd(-4, 10); } }
    x.filter = 'none'; x.globalCompositeOperation = 'destination-out'; const f = x.createLinearGradient(0, 380, 0, 470); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, '#000'); x.fillStyle = f; x.fillRect(0, 380, 2048, 140);
  }, -7);
  return g;
})();

// The street is first drawn upside down at low resolution; the wet road shader blurs and ripples that picture.
const wet = new THREE.WebGLRenderTarget(16, 16, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); U.tWet.value = wet.texture;
mesh(new THREE.PlaneGeometry(130, 200, 1, 50).rotateX(-Math.PI / 2).translate(0, 0, -86), floor, ROAD);
const track = new Kit(), rails = new Kit();
for (let i = 0; i < 64; i++) for (const l of [-1, 0, 1]) track.box(l * LW, -.08, 10 - i * 2.6, 1.7, .11, .42, .03, '#1b2f35', { g: .55, skip: 'yzxX' });
for (const l of [-1, 0, 1]) for (const s of [-.62, .62]) for (let i = 0; i < 22; i++) rails.box(l * LW + s, .04, 12 - i * 8 - 4, .11, .12, 8, .05, '#b9d4d4', { s: 1, ...METAL, skip: 'yzZ' });
const tieM = mesh(track.done()); mesh(rails.done());

const BLOCK = 24, sides = [-1, 1].map(s => ({ s, geo: [...Array(6)].map((_, k) => block(s, k)), m: [], h: [] }));
for (const e of sides) for (let i = 0; i < 8; i++) { e.m.push(mesh(e.geo[0].solid)); const h = mesh(e.geo[0].glow, world, GLOW); h.renderOrder = 5; e.h.push(h); }
const arches = [0, 1, 2].map(() => mesh(MODEL.arch));
function halo(parent, ...a) { const h = mesh(new Halos().add(...a).done(), parent, GLOW); h.renderOrder = 6; return h; }

// rain
const rain = (() => {
  const p = [], N = 240; for (let i = 0; i < N; i++) { const x = rnd(-13, 13), y = rnd(0, 14), z = rnd(-46, 3); for (const o of [0, 14]) p.push(x, y + o, z, x + .02, y + o + .8, z - .28); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#cfeeea', transparent: true, opacity: .2 })); m.frustumCulled = false; m.visible = !calm; m.renderOrder = 7; world.add(m); return m;
})();

// soft contact shadows under the robot and whatever is in its way
const shades = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), SHADE, 64); shades.frustumCulled = false; shades.renderOrder = 2; floor.add(shades);

// ---- robot -----------------------------------------------------------------------------
const rob = new THREE.Group(), body = new THREE.Group(); world.add(rob); rob.add(body);
const part = (g, x, y, z) => { const m = mesh(g, body); m.position.set(x, y, z); m.userData.home = [x, y, z]; m.userData.v = new THREE.Vector3(); return m; };
const legL = part(MODEL.leg, -.2, .56, 0), legR = part(MODEL.leg, .2, .56, 0), armL = part(MODEL.arm, -.5, 1.0, 0), armR = part(MODEL.arm, .5, 1.0, 0), torso = part(MODEL.torso, 0, .52, 0), head = part(MODEL.head, 0, 1.22, 0);
const onHead = (g, x, y, z) => { const m = mesh(g, head); m.position.set(x, y, z); return m; };
const eyes = onHead(MODEL.eyes, 0, .44, -.5), smile = onHead(MODEL.smile, 0, .22, -.5), ant = onHead(MODEL.ant, .21, .9, 0), bolt = onHead(MODEL.bolt, -.18, .9, -.06); bolt.rotation.z = .22;
halo(ant, 0, .37, 0, .9, .9, C.lime, .4);
const parts = [legL, legR, armL, armR, torso, head];
const drone = new THREE.Group(); world.add(drone); mesh(MODEL.drone, drone);
const rot = [-1, 1].map(s => { const r = mesh(MODEL.rotor, drone); r.position.set(s * 1.35, .42, 0); return r; });
halo(drone, 0, .34, .7, 3.4, 3.4, '#ff3a2a', .6);

// sparks and debris
const col = c => new THREE.Color(c);
const BITS = 150, bitM = new THREE.MeshBasicMaterial(); bitM.onBeforeCompile = s => { s.uniforms.uBend = U.uBend; s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 mv = mvPosition; ' + BEND_GL); };
const bits = new THREE.InstancedMesh(new THREE.SphereGeometry(.6, 10, 8), bitM, BITS), bit = [...Array(BITS)].map(() => ({ life: 0 })); let bitN = 0;
bits.frustumCulled = false; world.add(bits); for (let i = 0; i < BITS; i++) bits.setColorAt(i, col('#fff'));
function burst(n, x, y, z, c, pw, size, up = 1) { for (let i = 0; i < n; i++) { const b = bit[bitN]; Object.assign(b, { life: rnd(.25, .6) * (pw > 6 ? 2 : 1), x, y, z, vx: rnd(-pw, pw), vy: rnd(0, pw) * up, vz: rnd(-pw, pw), s: size * rnd(.6, 1.3) }); bits.setColorAt(bitN, col(Array.isArray(c) ? pick(c) : c)); bitN = (bitN + 1) % BITS; } bits.instanceColor.needsUpdate = true; }

const nuts = new THREE.InstancedMesh(MODEL.nut, MAT, 170); nuts.frustumCulled = false; world.add(nuts);

const pool = {}; let live = [];
function getMesh(o) {
  const k = o.type === 't' ? (o.k ? 'express' : 't' + o.id % 3) : o.type, m = (pool[k] = pool[k] || []).pop();
  if (m) { m.visible = true; return m; }
  const n = mesh(o.type !== 't' ? MODEL[o.type] : o.k ? MODEL.express : MODEL.trams[o.id % 3]); n.userData.k = k;
  if (k === 'express') for (const s of [-1, 1]) halo(n, s * .7, .98, .3, 3.6, 3.6, '#ffe6b8', .8);
  if (k === 'b') halo(n, 0, .9, .1, 3.4, 1.5, C.lime, .3); if (k === 'g') halo(n, 0, 1.9, .3, 3.6, 3.4, C.pink, .28);
  return n;
}

// ---- state ---------------------------------------------------------------------------------
let state = 'menu', p = newPlayer(), w = { obs: [], coins: [] }, run = null, ms = missions(save.set);
let clock = 0, phase = 0, shake = 0, crashT = 0, countT = 0, toastT = 0, droneZ = 14, droneX = 1.75, spin = Math.PI, demoD = 0, freeze = 0, tilt = 0;
const camP = new THREE.Vector3(0, 1.7, 6), camL = new THREE.Vector3(0, 1.6, 0); let fov = 50, shift = 0, lift = 0, wide = 1, kick = 0;

function vals() { return { coins: run.coins, jumps: run.jumps, rolls: run.rolls, dist: p.D, score: run.score, close: run.close, roof: run.roof, clean: Math.max(run.clean, p.D - run.cleanFrom), dodge: run.dodge }; }

function ev(name, a) {
  switch (name) {
    case 'coin': run.coins++; run.score += 5 * run.mult; burst(4, a.x, a.y, -(a.s - p.D), [C.gold, '#fff3b0'], 3.5, .1); Sound.play('coin'); break;
    case 'jump': run.jumps++; sqV = 5.5; burst(8, p.x, p.y + .1, .1, [C.lime, C.white], 2.6, .13, .3); Sound.play('jump'); break;
    case 'roll': run.rolls++; Sound.play('roll'); break;
    case 'swap': sqV = 1.8; Sound.play('swap'); break;
    case 'edge': kick = a === 'left' ? -.25 : .25; break;
    case 'land': sqV = -7; burst(5, p.x, p.y + .05, 0, '#6fb7b2', 2, .1, .5); Sound.play('land'); break;
    case 'close': run.close++; run.score += 50 * run.mult; toast('Close call! +' + 50 * run.mult); Sound.play('close'); break;
    case 'pass': if (a.k) run.dodge++; break;
    case 'stumble': run.clean = Math.max(run.clean, p.D - run.cleanFrom); run.cleanFrom = p.D; shake = .35; toast("The drone's on you. Don't clip anything!", 'warn', 2.2); burst(14, p.x, p.y + 1, 0, [C.gold, C.coral], 5, .12); Sound.play('stumble'); buzz(60); break;
    case 'crash': crash(); break;
  }
}
function buzz(n) { try { navigator.vibrate && navigator.vibrate(n); } catch (e) {} }

function show(id) { for (const s of ['menu', 'hud', 'pause', 'over']) $(s).hidden = s !== id && !(s === 'hud' && id === 'pause'); }
function toast(t, kind, secs) { const e = $('toast'); e.textContent = t; e.className = 'on ' + (kind || ''); toastT = secs || 1.3; }

function drawMissions(ul, live, skip) {
  const v = live && run ? vals() : null; ul.textContent = '';
  ms.forEach((m, i) => {
    const li = document.createElement('li'), t = document.createElement('span'); t.textContent = m.text; li.append(t);
    if (save.done[i]) { li.className = 'done'; const d = document.createElement('small'); d.textContent = 'Done'; li.append(d); }
    else {
      if (skip) {
        const b = document.createElement('button'); b.textContent = 'Skip for 300'; b.disabled = save.coins < 300; b.setAttribute('aria-label', 'Skip this mission for 300 bolts: ' + m.text);
        b.onclick = () => { if (save.coins < 300) return; save.coins -= 300; save.done[i] = 1; Sound.init(); Sound.play('mission'); const up = finishSet(); store(); refresh(); if (up && state === 'over') announceSet(); }; li.append(b);
      } else { const s = document.createElement('small'); s.textContent = v ? fmt(Math.min(v[m.id], m.goal)) + ' / ' + fmt(m.goal) : ''; li.append(s); }
      if (v) { const b = document.createElement('b'), f = document.createElement('i'); f.style.width = Math.min(100, v[m.id] / m.goal * 100) + '%'; b.append(f); li.append(b); }
    }
    ul.append(li);
  });
}
function finishSet() { if (!save.done.every(Boolean)) return false; save.set++; save.done = [0, 0, 0]; ms = missions(save.set); return true; }
function announceSet() { $('setUp').hidden = false; $('setUp').textContent = `Set complete. Every point now counts ×${multOf(save.set)}.`; Sound.play('set'); }
const headText = () => `×${multOf(save.set)} score, ${fmt(save.coins)} bolts`;
function refresh() { if (state === 'menu') { drawMissions($('msMenu'), false, true); $('mHead').textContent = headText(); } if (state === 'over') { drawMissions($('msOver'), false, true); $('oHead').textContent = headText(); } }

function showMenu() { state = 'menu'; ms = missions(save.set); resetRobot(); clearRun(); show('menu'); refresh(); Sound.mode('menu'); }
function clearRun() { for (const o of live) release(o); live = []; w = { obs: [], coins: [], next: 1e9 }; demoD += p.D; p = newPlayer(); run = null; $('hint').hidden = true; $('alarm').style.opacity = 0; }
function release(o) { if (o.mesh) { o.mesh.visible = false; pool[o.mesh.userData.k].push(o.mesh); o.mesh = null; } }
function resetRobot() { for (const m of parts) { m.position.set(...m.userData.home); m.rotation.set(0, 0, 0); m.visible = true; } rob.visible = true; body.scale.setScalar(1); body.rotation.set(0, 0, 0); body.position.set(0, 0, 0); }

function start() {
  Sound.init(); Sound.play('tap'); clearRun(); resetRobot(); demoD = 0;
  ms = missions(save.set); w = newWorld(save.runs < 1); run = { score: 0, coins: 0, jumps: 0, rolls: 0, close: 0, roof: 0, clean: 0, cleanFrom: 0, dodge: 0, lives: LIVES, mult: multOf(save.set) }; pauseNext = false; drawLives();
  state = 'run'; droneZ = 2.4; show('hud'); shown = {}; $('toast').className = ''; Sound.mode('run'); $('stage').focus({ preventScroll: true });
}
function pause() { if (state === 'crash' && run.lives > 0) pauseNext = true; if (state !== 'run' && state !== 'count') return; state = 'pause'; $('count').hidden = true; show('pause'); drawMissions($('msPause'), true, false); Sound.mode('menu'); }
function resume() { Sound.init(); if (state !== 'pause') return; state = 'count'; countT = 1.8; show('hud'); $('stage').focus({ preventScroll: true }); }
// Three lives a run. A crash costs one; the robot is put back together where it fell, with a clear stretch ahead.
const LIVES = 3; let pauseNext = false, blinkT = 0;
function drawLives() { const e = $('lives'); [...e.children].forEach((h, i) => h.classList.toggle('lost', i >= run.lives)); e.setAttribute('aria-label', run.lives + ' of ' + LIVES + ' lives left'); }
function revive() {
  const clear = speedAt(p.t) * 1.6; w.obs = w.obs.filter(o => ahead(o, p.D) > clear);
  Object.assign(p, { dead: false, x: p.lane * LW, from: p.lane, y: 0, vy: 0, air: false, roll: 0, buf: 0, stumble: 0, slow: 0, ignore: 0, swapFrom: 9, swapT: 9, onRoof: false }); p.along.clear();
  resetRobot(); tilt = 0; sw = null; blinkT = 1.3; droneZ = 2.4; state = 'run'; Sound.mode('run'); Sound.play('mission'); burst(18, p.x, 1, 0, [C.lime, C.white], 4, .13);
  toast(run.lives === 1 ? 'Last life!' : run.lives + ' lives left', run.lives === 1 ? 'warn' : 'win', 1.6);
  if (pauseNext) { pauseNext = false; pause(); }
}
function crash() {
  run.lives--; drawLives(); run.clean = Math.max(run.clean, p.D - run.cleanFrom); run.cleanFrom = p.D;
  state = 'crash'; crashT = 0; shake = .9; freeze = calm ? 0 : .07; Sound.play('crash'); Sound.mode('off'); buzz([90, 40, 160]); $('hint').hidden = true; $('toast').className = '';
  body.rotation.set(0, 0, 0); body.scale.setScalar(1); body.position.set(0, 0, 0);
  burst(46, p.x, p.y + 1, 0, [C.white, C.coral, C.lime, C.gold, C.steel], 9, .2);
  for (const m of parts) { m.position.set(...m.userData.home); m.userData.v.set(rnd(-4, 4), rnd(5, 11), rnd(1, 6)); }
}
function finish() {
  state = 'over'; const s = Math.floor(run.score), best = s > save.best;
  save.runs++; save.metres += p.D; save.coins += run.coins; if (best) save.best = s;
  const up = finishSet(); store();
  $('newBest').textContent = best && save.runs > 1 ? 'New best score' : 'Score'; $('oScore').textContent = fmt(s); $('oDist').textContent = fmt(p.D) + ' m'; $('oNuts').textContent = fmt(run.coins); $('oBest').textContent = fmt(save.best);
  $('setUp').hidden = true; show('over'); refresh(); if (up) announceSet(); Sound.mode('menu'); $('alarm').style.opacity = 0;
}

// ---- input: swipes fire as soon as they are clear, without waiting for the finger to lift ----------
let sw = null; const stage = $('stage');
stage.addEventListener('pointerdown', e => { if (sw) return; sw = { id: e.pointerId, x: e.clientX, y: e.clientY, last: '' }; try { stage.setPointerCapture(e.pointerId); } catch (_) {} });
stage.addEventListener('pointermove', e => {
  if (!sw || e.pointerId !== sw.id) return;
  const dx = e.clientX - sw.x, dy = e.clientY - sw.y, need = sw.last ? 34 : 22;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < need) return;
  const a = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
  sw.x = e.clientX; sw.y = e.clientY;
  if (a !== sw.last) { sw.last = a; move(a); }          // one long drag is one move; change direction to chain moves
});
const lift_ = e => { if (sw && e.pointerId === sw.id) sw = null; };
stage.addEventListener('pointerup', lift_); stage.addEventListener('pointercancel', lift_); stage.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest('.foot')) e.preventDefault(); }, { passive: false });
function move(a) { if (state === 'run') act(p, a, ev); }
const KEYS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ' ': 'up', ArrowDown: 'down', s: 'down' };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === 'p' || k === 'Escape') { state === 'pause' ? resume() : pause(); return; }
  if (KEYS[k] && state === 'run') { e.preventDefault(); if (!e.repeat) move(KEYS[k]); return; }
  if ((k === 'Enter' || k === ' ') && !e.repeat && !e.target.closest('button')) { if (state === 'menu' || state === 'over') { e.preventDefault(); start(); } else if (state === 'pause') resume(); }
});
$('goB').onclick = start; $('againB').onclick = start; $('pauseB').onclick = pause; $('resumeB').onclick = resume;
$('menuB').onclick = () => { Sound.play('tap'); showMenu(); };
$('quitB').onclick = () => { if (state === 'pause') finish(); };
function toggles() { Sound.set(!!save.music, !!save.sfx); for (const b of document.querySelectorAll('.tog')) b.setAttribute('aria-pressed', !!save[b.dataset.s]); }
for (const b of document.querySelectorAll('.tog')) b.onclick = () => { save[b.dataset.s] = save[b.dataset.s] ? 0 : 1; Sound.init(); toggles(); Sound.play('tap'); store(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); Sound.sleep(document.hidden); });
if (matchMedia('(pointer:fine)').matches) addEventListener('blur', pause);

// ---- drawing -------------------------------------------------------------------------------------------
let ratio = Math.min(devicePixelRatio || 1, 2), mirror = true;
function size() { const W = stage.clientWidth || 1, H = stage.clientHeight || 1; gl.setPixelRatio(ratio); gl.setSize(W, H, false); wide = W / H; wet.setSize(Math.max(16, W * ratio * .45 | 0), Math.max(16, H * ratio * .45 | 0)); }
new ResizeObserver(size).observe(stage); size();

let shown = {}; const put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S3 = new THREE.Vector3();
// squash and stretch: a jump stretches the robot, a landing squashes it, then it springs back
let sq = 0, sqV = 0; const wob = { x: 0, v: 0 }; function spring(dt) { sqV += (-sq * 420 - sqV * 20) * dt; sq = Math.max(-.32, Math.min(.3, sq + sqV * dt)); }
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

function update(dt) {
  clock += dt;
  if (state === 'run') {
    const h = Math.ceil(dt / (1 / 120)), d = dt / h;
    generate(w, p.D, p.t);
    for (let i = 0; i < h && state === 'run'; i++) { const D0 = p.D; step(p, w, d, ev); run.score += (p.D - D0) * run.mult; if (p.onRoof) run.roof += p.D - D0; }
    const v = vals();
    ms.forEach((m, i) => { if (!save.done[i] && v[m.id] >= m.goal) { save.done[i] = 1; store(); const all = save.done.every(Boolean); toast(all ? 'Mission set complete!' : 'Mission done: ' + m.text, 'win', 2.4); Sound.play(all ? 'set' : 'mission'); } });
    Sound.pace((speedAt(p.t) - V0) / (V1 - V0));
    put('score', fmt(run.score)); put('nuts', fmt(run.coins)); put('mult', '×' + run.mult);
    const hn = (w.hints || []).find(x => x.s > p.D && x.s - p.D < 42); $('hint').hidden = !hn; if (hn) put('hint', hn.text);
    for (const o of w.obs) if (o.k && !o.horn && ahead(o, p.D) < 75) { o.horn = 1; Sound.play('horn'); }
    $('alarm').style.opacity = p.stumble > 0 ? .55 : 0;
  } else if (state === 'count') {
    const a = Math.ceil(countT / .6); countT -= dt; const n = Math.ceil(countT / .6); $('count').hidden = false; put('count', String(Math.max(1, n)));
    if (a !== n && n > 0) Sound.play('count'); if (countT <= 0) { $('count').hidden = true; state = 'run'; Sound.mode('run'); }
  } else if (state === 'crash') { crashT += dt; if (run.lives > 0) { if (crashT > 1.1) revive(); } else if (crashT > 1.35) finish(); }
    if (toastT > 0 && state === 'run' && (toastT -= dt) <= 0) $('toast').className = '';
}

function pose(dt) {
  const D = p.D + demoD, moving = state === 'run', t = clock;
  // street
  tieM.position.z = D % 2.6; U.uScroll.value = D % 2328;
  const b0 = Math.floor(D / BLOCK);
  for (const e of sides) e.m.forEach((m, j) => { const i = b0 + j - 1; const g = e.geo[(i * 5 + 600 + (e.s > 0 ? 2 : 0)) % 6], h = e.h[j]; m.geometry = g.solid; h.geometry = g.glow; m.position.z = h.position.z = D - i * BLOCK; });
  arches.forEach((m, j) => { m.position.z = D - (Math.floor(D / 72) + j) * 72 - 40; });
  rain.position.y = -(t * 22 % 14);
  // obstacles
  for (const o of live) if (!w.obs.includes(o)) release(o);
  live = w.obs;
  for (const o of live) { if (!o.mesh) { o.mesh = getMesh(o); o.mesh.position.x = o.x; } o.mesh.position.z = -ahead(o, p.D) ; if (o.k && moving) o.mesh.position.y = Math.abs(Math.sin(t * 18)) * .03; }
  let n = 0; Q.setFromEuler(E.set(0, t * 3.4, 0)); S3.setScalar(1);
  for (const c of w.coins) { if (c.got || n >= 170) continue; nuts.setMatrixAt(n++, M4.compose(V.set(c.x, c.y, -(c.s - p.D)), Q, S3)); }
  nuts.count = n; nuts.instanceMatrix.needsUpdate = true;
  // robot
  spin = damp(spin, state === 'menu' ? Math.PI : 0, 9, dt); rob.rotation.y = spin; rob.position.set(p.x, p.y, 0); rob.scale.setScalar(damp(rob.scale.x, state === 'menu' ? 1 : .9, 6, dt));
  const blink = t % 3.7 < .12 ? .1 : 1; eyes.scale.y = blink;
  if (state === 'menu') {
    const b = Math.sin(t * 2.4); body.position.y = 0; torso.position.y = .52 + b * .015; head.position.y = 1.22 + b * .03; head.rotation.set(0, Math.sin(t * .8) * .25, Math.sin(t * 1.1) * .06);
    const wave = Math.sin(t * .7) > .2; armL.rotation.set(0, 0, damp(armL.rotation.z, wave ? -2.5 + Math.sin(t * 9) * .3 : -.12, 10, dt)); armR.rotation.set(0, 0, .12 + b * .04); legL.rotation.x = legR.rotation.x = 0;
  } else if (state === 'crash' || state === 'over') {
    if (state === 'crash') for (const m of parts) { const v = m.userData.v; v.y -= 24 * dt; m.position.addScaledVector(v, dt); m.rotation.x += v.z * dt * 1.6; m.rotation.z += v.x * dt * 1.6; if (m.position.y + p.y < .3 && v.y < 0) { m.position.y = .3 - p.y; v.y *= -.4; v.x *= .6; v.z *= .5; } }
  } else if (moving) {
    phase += p.speed * dt * .42; const s = Math.sin(phase), c = Math.cos(phase);
    tilt = damp(tilt, (p.lane * LW - p.x) * -.16, 16, dt); torso.position.y = .52; head.position.y = 1.22 + Math.abs(Math.cos(phase - .6)) * .05; head.rotation.set(p.air ? p.vy * .012 : Math.sin(phase * 2) * .04, 0, -tilt * .6);
    if (p.roll > 0) { body.scale.setScalar(.6); body.rotation.x -= dt * 21; const a = body.rotation.x; body.position.set(0, .5 - Math.cos(a) * .55, -Math.sin(a) * .55); legL.rotation.x = legR.rotation.x = 1.9; armL.rotation.set(1.2, 0, 0); armR.rotation.set(1.2, 0, 0); }
    else {
      spring(dt); body.scale.set(1 - sq * .5, 1 + sq, 1 - sq * .5); body.position.set(0, p.air ? 0 : Math.abs(c) * .13, 0); body.rotation.set(p.air ? -.08 : -.2, tilt * .8, tilt + (p.slow > 0 ? Math.sin(t * 30) * .14 : 0));
      if (p.air) { const u = p.vy > 0 ? 1 : .5; legL.rotation.x = damp(legL.rotation.x, 1.1 * u, 18, dt); legR.rotation.x = damp(legR.rotation.x, -.5, 18, dt); armL.rotation.set(-.4, 0, damp(armL.rotation.z, -1.9 * u, 18, dt)); armR.rotation.set(-.4, 0, damp(armR.rotation.z, 1.9 * u, 18, dt)); }
      else { legL.rotation.x = s * 1.15; legR.rotation.x = -s * 1.15; armL.rotation.set(-s * 1.1, 0, -.18); armR.rotation.set(s * 1.1, 0, .18); }
    }
  }
  if (blinkT > 0) { blinkT -= dt; rob.visible = blinkT <= 0 || t * 9 % 1 > .35; }
  // antenna and loose bolt lag behind the head
  const push = moving ? (p.air ? -p.vy * .02 : Math.sin(phase * 2) * .16) + p.slow : Math.sin(t * 2.4) * .06; wob.v += ((push - wob.x) * 160 - wob.v * 7) * dt; wob.x += wob.v * dt; wob.x = Math.max(-.7, Math.min(.7, wob.x)); ant.rotation.set(wob.x, 0, -tilt * .8); bolt.rotation.set(wob.x * .3, moving ? phase * .5 : t * .6, .22 + wob.x * .3);
  // shadows
  n = 0; const shade = (x, z, sx, sz) => { if (n < 64) shades.setMatrixAt(n++, M4.makeScale(sx, 1, sz).setPosition(x, .012 + n * .0004, z)); };
  if (state !== 'crash' && state !== 'over' && rob.visible && !p.onRoof) { const q = 1.75 / (1 + p.y * .35); shade(p.x, .05, q, q); }
  for (const o of live) { const z = o.mesh.position.z; if (z < -110 || z > 14) continue; if (o.type === 't') shade(o.x, z - 6.5, 3, 14.6); else if (o.type === 'f') shade(o.x, z, 3.1, 2.9); else if (o.type === 'r') shade(o.x, z - 2.5, 2.8, 6); else shade(o.x, z, 2.9, 1.5); }
  shades.count = n; shades.instanceMatrix.needsUpdate = true;
  // drone hangs back, and closes in after a stumble
  const near = state === 'crash' || state === 'over' ? .4 : state === 'menu' ? 14 : p.stumble > 0 ? .9 : p.t < 1.2 ? 1.6 : 14;
  droneZ = damp(droneZ, near, near < 5 ? 4 : 1.6, dt); droneX = damp(droneX, state === 'crash' || state === 'over' ? p.x : p.x > .5 ? p.x - 1.75 : p.x + 1.75, 6, dt); drone.scale.setScalar(.62); drone.position.set(droneX + Math.sin(t * 2.1) * .2, p.y + 2.9 + Math.sin(t * 3.3) * .14, droneZ); drone.rotation.set(-.12, 0, Math.sin(t * 2.1) * .12); drone.visible = droneZ < 7; for (const r of rot) r.rotation.y = t * 40;
  // bits
  for (let i = 0; i < BITS; i++) { const b = bit[i]; if (b.life > 0) { b.life -= dt; b.vy -= 18 * dt; b.x += b.vx * dt; b.y = Math.max(.05, b.y + b.vy * dt); b.z += (b.vz + (moving ? p.speed * .6 : 0)) * dt; } const s = b.life > 0 ? b.s : 0; bits.setMatrixAt(i, M4.makeScale(s, s, s).setPosition(b.x || 0, b.y || -9, b.z || 0)); } bits.instanceMatrix.needsUpdate = true;
  // camera
  const tall = wide < 1, menu = state === 'menu'; shake = Math.max(0, shake - dt * 1.6); kick = damp(kick, 0, 12, dt); lift = damp(lift, p.y, p.y > lift ? 7 : 5, dt);
  const fast = calm || !p.speed ? 0 : (p.speed - V0) / (V1 - V0), k = menu ? 4 : 7;
  const want = menu ? [tall ? 58 : 38, 0, 1.75, tall ? 7 : 7.4, 0, tall ? 1.35 : 1.5, 0] : [tall ? 70 + fast * 7 : 52 + fast * 8, p.x * .72, (tall ? 4.9 : 4.1) + lift * .72, tall ? 6.4 : 6.8, p.x * .8, 1.5 + lift * .62, -8];
  fov = damp(fov, want[0], k, dt); camP.x = damp(camP.x, want[1], 14, dt); camP.y = damp(camP.y, want[2], k + 3, dt); camP.z = damp(camP.z, want[3], k, dt); camL.x = damp(camL.x, want[4], 14, dt); camL.y = damp(camL.y, want[5], k + 3, dt); camL.z = damp(camL.z, want[6], k, dt);
  shift = damp(shift, menu && !tall ? .2 : 0, k, dt);
  const j = calm ? 0 : shake * .28; cam.fov = fov; cam.aspect = wide; cam.position.set(camP.x + kick + rnd(-j, j), camP.y + rnd(-j, j), camP.z); cam.lookAt(camL);
  const W = stage.clientWidth || 1, H = stage.clientHeight || 1; if (shift > .002) cam.setViewOffset(W, H, -W * shift, 0, W, H); else if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix();
  sky.position.set(cam.position.x * .9, menu ? -6 : -15, -186);
}
function draw() {
  gl.getDrawingBufferSize(U.uRes.value);
  if (mirror) {
    floor.visible = tieM.visible = false; for (const e of sides) for (const a of [e.m, e.h]) for (let j = 5; j < 8; j++) a[j].visible = false; world.scale.y = -1; U.uMir.value = -1; gl.setRenderTarget(wet); gl.clear(); gl.render(scene, cam);
    gl.setRenderTarget(null); floor.visible = tieM.visible = true; for (const e of sides) for (const a of [e.m, e.h]) for (let j = 5; j < 8; j++) a[j].visible = true; world.scale.y = 1; U.uMir.value = 1;
  }
  gl.clear(); gl.render(scene, cam);
}

// Slow phones: draw fewer pixels first, then drop the reflections.
let slowN = 0, frames = 0, sum = 0;
function watch(ms_) { if (state !== 'run') return; sum += ms_; if (++frames < 45) return; const a = sum / frames; frames = sum = 0; if (a < 21) { slowN = 0; return; } if (++slowN < 2) return; slowN = 0;
  if (ratio > 1.3) { ratio = Math.max(1.2, ratio - .4); size(); } else if (mirror) { mirror = false; U.uWet.value = 0; } else if (ratio > .8) { ratio = .8; size(); } }

let last = 0;
function loop(now) {
  requestAnimationFrame(loop); const raw = now - last; last = now; if (raw > 0 && raw < 250) watch(raw);
  let dt = Math.min(.05, Math.max(0, raw / 1000)); if (freeze > 0) { freeze -= dt; dt = 0; }
  if (state === 'pause') return draw();
  update(dt); pose(dt); draw();
}
toggles(); showMenu(); requestAnimationFrame(t => { last = t; loop(t); });
