// Loose Bolt: game rules. No drawing in this file, so it can be tested on its own.
// Distances are in metres-ish units. D is how far the runner has travelled; an
// obstacle at s is (s - D) ahead of the runner.
const LW = 2.3;            // lane width
const TOP = 3;             // tram roof height
const GRAV = 48, JUMP = 14.9;
const ROLL = 0.55, SWITCH = 0.14;
const V0 = 20, V1 = 43;    // start and top speed: tuned for people who want a challenge
const VIEW = 160;

const speedAt = t => V1 - (V1 - V0) * Math.exp(-t / 70);
const heat = t => 1 - Math.exp(-t / 55);      // 0 at the start, near 1 after two or three minutes

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const shuffle = a => { for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

function newPlayer() {
  return { D: 0, t: 0, lane: 0, from: 0, x: 0, y: 0, vy: 0, air: false, roll: 0, buf: 0, bufRoll: false,
    stumble: 0, slow: 0, ignore: 0, along: new Set(), swapT: 9, swapFrom: 9, onRoof: false, dead: false };
}

function newWorld(tutorial) {
  const w = { obs: [], coins: [], next: 60, id: 1, last: null, hints: [] };
  if (tutorial) {
    row(w, 62, 'b', 'b', 'b'); w.hints.push({ s: 62, text: 'Swipe up to jump' });
    row(w, 108, 'g', 'g', 'g'); w.hints.push({ s: 108, text: 'Swipe down to roll' });
    row(w, 154, 'f', 'f', null); w.hints.push({ s: 154, text: 'Swipe sideways to change lane' });
    coinLine(w, 1, 146, 6);
    w.next = 190;
  }
  return w;
}

// ---- obstacles ---------------------------------------------------------------
// b: low barrier, jump it   g: hanging gate, roll under it   f: crate stack, go round it
// t: tram   r: ramp up to a tram roof
function add(w, type, lane, s, len, k) {
  const o = { id: w.id++, type, lane, x: lane * LW, s, len: len || { b: .6, g: .6, f: 1.8, t: 13, r: 5 }[type], k: k || 0, passed: false };
  w.obs.push(o); return o;
}
function row(w, s, a, b, c) { [a, b, c].forEach((t, i) => t && add(w, t, i - 1, s)); }
function coin(w, lane, s, y) { w.coins.push({ x: lane * LW, s, y: y || .75, got: false }); }
function coinLine(w, lane, s, n, y) { for (let i = 0; i < n; i++) coin(w, lane, s + i * 2.6, y); }
function coinArc(w, lane, s, v) { for (let i = -3; i <= 3; i++) { const t = i / 3 * .24; coin(w, lane, s + .3 + t * v, .75 + 2.1 * (1 - (i / 3) ** 2)); } }

// How far ahead of the runner the front of an obstacle is. Oncoming trams close faster.
const ahead = (o, D) => { const d = o.s - D; return o.k ? d + o.k * Math.min(d, 70) : d; };
const lenOf = o => o.len;

const PATTERNS = {
  mix(w, s, v, h) {
    const n = Math.random() < .25 + h * .6 ? 3 : 2;
    const a = [pick(['b', 'g']), pick(['f', 'b', 'g', 'f']), n > 2 ? pick(['f', 'b', 'g']) : null];
    const l = shuffle([-1, 0, 1]);
    a.forEach((t, i) => t && add(w, t, l[i], s));
    if (a[0] === 'b') coinArc(w, l[0], s, v); else coinLine(w, l[0], s - 5, 5);
    return 1;
  },
  jumpAll(w, s, v) { row(w, s, 'b', 'b', 'b'); coinArc(w, pick([-1, 0, 1]), s, v); return 1; },
  rollAll(w, s) { row(w, s, 'g', 'g', 'g'); coinLine(w, pick([-1, 0, 1]), s - 5, 5); return 1; },
  combo(w, s, v, h) {
    let p = s, t = Math.random() < .5 ? 'b' : 'g';
    const n = 2 + (Math.random() < h ? 1 : 0), open = pick([-1, 0, 1]);
    for (let i = 0; i < n; i++) {
      for (const l of [-1, 0, 1]) add(w, l === open || Math.random() < .6 ? t : 'f', l, p);
      if (t === 'b') coinArc(w, open, p, v);
      if (i < n - 1) p += v * (.86 - .1 * h);
      t = t === 'b' ? 'g' : 'b';
    }
    return p - s + 1;
  },
  zigzag(w, s, v, h) {
    let open = pick([-1, 0, 1]), p = s;
    const n = 3 + Math.round(h * 2), gap = v * (.72 - .16 * h);
    for (let i = 0; i < n; i++) {
      for (const l of [-1, 0, 1]) if (l !== open) add(w, 'f', l, p);
      coinLine(w, open, p - 2.6, 3);
      if (i < n - 1) p += gap;
      open = open ? 0 : pick([-1, 1]);
    }
    return p - s + 2;
  },
  tramWall(w, s, v, h) {
    const open = pick([-1, 0, 1]), n = 2 + (Math.random() < h ? 1 : 0), len = n * 13.4;
    for (const l of [-1, 0, 1]) if (l !== open) for (let i = 0; i < n; i++) add(w, 't', l, s + i * 13.4);
    const mid = s + len * .5;
    const t = pick(['b', 'g']);
    add(w, t, open, mid);
    if (t === 'b') coinArc(w, open, mid, v); else coinLine(w, open, mid - 5, 5);
    if (h > .45 && n > 2) add(w, t === 'b' ? 'g' : 'b', open, s + len - 1);
    return len;
  },
  roofRun(w, s, v, h) {
    const r = pick([-1, 0, 1]), n = 3 + (Math.random() < h ? 1 : 0);
    add(w, 'r', r, s);
    let p = s + 5;
    for (let i = 0; i < n; i++) {
      add(w, 't', r, p);
      coinLine(w, r, p + 2, 4, TOP + .75);
      p += 13 + (i && i < n - 1 && Math.random() < .3 + h * .5 ? v * .22 : .4);
    }
    const [a, b] = shuffle([-1, 0, 1].filter(l => l !== r));
    add(w, 't', a, s + 3); add(w, 't', a, s + 16.4); coinLine(w, a, s + 19, 3, TOP + .75);
    add(w, pick(['b', 'g']), b, s + 6);
    add(w, pick(['b', 'g']), b, s + 6 + v * .9);
    return p - s + v * .3;
  },
  oncoming(w, s, v, h) {
    const l = shuffle([-1, 0, 1]);
    const two = Math.random() < h * .8;
    add(w, 't', l[0], s, 13, .5);
    if (two) add(w, 't', l[1], s + v * .15, 13, .5);
    else add(w, pick(['b', 'g', 'f']), l[1], s + 3);
    const t = pick(['b', 'g']);
    add(w, t, l[2], s + 3 + v * .1);
    if (t === 'b') coinArc(w, l[2], s + 3 + v * .1, v); else coinLine(w, l[2], s - 3, 5);
    return 48;
  }
};

function generate(w, D, t) {
  while (w.next < D + VIEW) {
    const v = speedAt(t + 3), h = heat(t);
    const bag = ['mix', 'mix', 'jumpAll', 'rollAll', 'zigzag', 'tramWall', 'tramWall', 'roofRun', 'oncoming'];
    if (h > .15) bag.push('combo', 'oncoming', 'zigzag');
    if (h > .5) bag.push('combo', 'mix');
    let name; do name = pick(bag); while (name === w.last);
    w.last = name;
    w.next += PATTERNS[name](w, w.next, v, h) + v * (1 - .3 * h);
  }
  const cut = o => ahead(o, D) + (o.len || 0) > -12;
  if (w.obs.length && !cut(w.obs[0])) w.obs = w.obs.filter(cut);
  if (w.coins.length && w.coins[0].s < D - 8) w.coins = w.coins.filter(c => c.s > D - 8);
}

// ---- the runner ----------------------------------------------------------------
function act(p, a, ev) {
  if (p.dead) return;
  if (a === 'left' || a === 'right') {
    const n = p.lane + (a === 'left' ? -1 : 1);
    if (n < -1 || n > 1) { ev('edge', a); return; }
    p.swapFrom = p.from = p.lane; p.lane = n; p.swapT = 0; ev('swap', a);
  } else if (a === 'up') {
    if (!p.air) jump(p, ev); else { p.buf = .16; p.bufRoll = false; }
  } else if (a === 'down') {
    if (p.air) { p.vy = -34; p.buf = .4; p.bufRoll = true; }
    else { p.roll = ROLL; ev('roll'); }
  }
}
function jump(p, ev) { p.vy = JUMP; p.air = true; p.roll = 0; p.buf = 0; ev('jump'); }

const rampY = (o, a) => TOP * Math.min(1, Math.max(0, (.2 - a) / o.len));

function floorAt(p, w) {
  let g = 0;
  for (const o of w.obs) {
    if (o.type !== 't' && o.type !== 'r') continue;
    const a = ahead(o, p.D);
    if (a > .4 || a + o.len < -.3 || Math.abs(p.x - o.x) > 1.25) continue;
    const h = o.type === 't' ? TOP : rampY(o, a);
    if (p.y >= h - .75 && h > g) g = h;
  }
  return g;
}

function hits(o, p, a) {
  const tall = p.roll > 0 ? .8 : 1.65;
  switch (o.type) {
    case 'b': return p.y < .82;
    case 'g': return p.y + tall > 1.2 && p.y < 2.8;
    case 'f': return p.y < 2.9;
    case 't': return p.y < TOP - .75;
    case 'r': return p.y < rampY(o, a) - .75;
  }
}

function stumble(p, ev) {
  if (p.stumble > 0) { p.dead = true; ev('crash'); return; }
  p.stumble = 4.5; p.slow = .5; ev('stumble');
}

function step(p, w, dt, ev) {
  if (p.dead) return;
  p.t += dt; p.swapT += dt;
  p.stumble = Math.max(0, p.stumble - dt); p.slow = Math.max(0, p.slow - dt); p.buf = Math.max(0, p.buf - dt);
  if (p.roll > 0) p.roll = Math.max(0, p.roll - dt);
  p.speed = speedAt(p.t) * (1 - .22 * p.slow / .5);
  p.D += p.speed * dt;

  const dx = p.lane * LW - p.x, m = LW / SWITCH * dt;
  p.x += Math.abs(dx) <= m ? dx : Math.sign(dx) * m;

  const g = floorAt(p, w);
  if (p.air || p.y > g + .02) {
    if (!p.air) { p.air = true; p.vy = 0; }
    p.vy -= GRAV * dt; p.y += p.vy * dt;
    if (p.y <= g && p.vy <= 0) {
      p.y = g; p.vy = 0; p.air = false;
      if (p.buf > 0) { if (p.bufRoll) { p.roll = ROLL; p.buf = 0; ev('roll'); } else jump(p, ev); }
      else ev('land');
    }
  } else p.y = g;
  p.onRoof = !p.air && p.y > TOP - .3;

  for (const o of w.obs) {
    const a = ahead(o, p.D);
    if (a > .4) continue;
    if (a + o.len < -.3) {
      if (!o.passed) { o.passed = true; ev('pass', o); }
      p.along.delete(o.id); continue;
    }
    const off = Math.abs(p.x - o.x);
    if (off > 1.2) {
      if (!p.along.has(o.id)) {
        p.along.add(o.id);
        if (p.swapFrom === o.lane && p.swapT < .3 && (o.type === 't' || o.type === 'f') && hits(o, p, a)) ev('close');
      }
      continue;
    }
    if (o.id === p.ignore || !hits(o, p, a)) continue;
    const moving = Math.abs(p.lane * LW - p.x) > .05;
    const entering = p.lane === o.lane;
    if (moving && entering && (p.along.has(o.id) || off > .6)) {
      p.lane = p.from; p.swapFrom = 9;         // bounced off the side: back where you came from
      stumble(p, ev);
    } else if (!entering && off > .55) {
      p.ignore = o.id; stumble(p, ev);         // clipped a corner on the way out
    } else { p.dead = true; ev('crash'); }
    if (p.dead) return;
  }

  for (const c of w.coins) {
    if (c.got || c.s - p.D > 1.1) continue;
    if (c.s - p.D > -1.1 && Math.abs(c.x - p.x) < 1.05 && Math.abs(c.y - p.y - .75) < 1.25) { c.got = true; ev('coin', c); }
  }
}

// ---- missions ------------------------------------------------------------------
const GOALS = {
  coins: ['Collect # bolts', L => 40 + 20 * L],
  jumps: ['Jump # times', L => 12 + 5 * L],
  rolls: ['Roll # times', L => 10 + 4 * L],
  dist: ['Run # m', L => 700 + 300 * L],
  score: ['Score #', L => 2000 * (L + 1) * (1 + L * .5)],
  close: ['Make # close calls', L => 2 + L],
  roof: ['Run # m along tram roofs', L => 40 + 30 * L],
  clean: ['Run # m without a stumble', L => 600 + 200 * L],
  dodge: ['Get past # oncoming trams', L => 3 + 2 * L]
};
const SETS = [['jumps', 'coins', 'dist'], ['rolls', 'close', 'score'], ['roof', 'clean', 'coins'],
  ['dodge', 'jumps', 'dist'], ['close', 'score', 'rolls'], ['clean', 'roof', 'dodge']];
function missions(set) {
  const L = Math.floor(set / 2);
  return SETS[set % SETS.length].map(id => {
    const n = Math.round(GOALS[id][1](Math.min(L, 14)));
    return { id, goal: n, text: GOALS[id][0].replace('#', n.toLocaleString('en')) };
  });
}
const multOf = set => Math.min(30, 1 + set);

if (typeof module !== 'undefined') module.exports = { newPlayer, newWorld, generate, act, step, missions, speedAt, ahead, PATTERNS };
