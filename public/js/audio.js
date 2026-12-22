// Loose Bolt: all sound is made live with Web Audio, no files.
const Sound = (() => {
  let ac, master, musicBus, fxBus, noise, timer, nextT = 0, stepN = 0;
  let mode = 'menu', pace = 0, musicOn = true, fxOn = true;
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  // four chords, two bars each: A minor, F, C, G
  const CH = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]];
  const LEAD = [76, 0, 0, 74, 0, 0, 72, 0, 71, 0, 72, 0, 69, 0, 0, 0, 72, 0, 0, 74, 0, 0, 76, 0, 79, 0, 76, 0, 74, 0, 0, 0];

  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createDynamicsCompressor(); master.threshold.value = -14; master.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.connect(master); fxBus = ac.createGain(); fxBus.connect(master);
    levels();
    const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noise = b;
    // a short echo for the arpeggio
    const dl = ac.createDelay(1), fb = ac.createGain(); dl.delayTime.value = .33; fb.gain.value = .35;
    dl.connect(fb); fb.connect(dl); dl.connect(musicBus); Sound.echo = dl;
    ac.resume().catch(() => {});
    nextT = ac.currentTime + .08; timer = setInterval(tick, 30);
  }
  function levels() {
    if (!ac) return;
    musicBus.gain.setTargetAtTime(musicOn ? .5 : 0, ac.currentTime, .05);
    fxBus.gain.setTargetAtTime(fxOn ? .8 : 0, ac.currentTime, .02);
  }
  function tone(bus, type, f, t, len, vol, o = {}) {
    const os = ac.createOscillator(), g = ac.createGain();
    os.type = type; os.frequency.setValueAtTime(f, t);
    if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + len);
    if (o.det) os.detune.value = o.det;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + (o.att || .004));
    g.gain.exponentialRampToValueAtTime(.0001, t + len);
    let n = os;
    if (o.lp) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = o.q || 1; l.frequency.setValueAtTime(o.lp, t); l.frequency.exponentialRampToValueAtTime(o.lpTo || o.lp, t + len); n.connect(l); n = l; }
    n.connect(g); g.connect(bus); if (o.echo) g.connect(Sound.echo);
    os.start(t); os.stop(t + len + .02);
  }
  function hiss(bus, t, len, vol, type, f, to) {
    const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; s.loop = true; l.type = type; l.frequency.setValueAtTime(f, t); if (to) l.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    s.connect(l); l.connect(g); g.connect(bus); s.start(t, Math.random() * .5); s.stop(t + len + .02);
  }
  function tick() {
    if (!ac || ac.state !== 'running') return;
    if (nextT < ac.currentTime - .2) nextT = ac.currentTime + .05;      // the tab was asleep
    while (nextT < ac.currentTime + .14) {
      const len = 60 / (mode === 'run' ? 116 + 34 * pace : 100) / 4;     // tempo follows running speed
      if (musicOn && mode !== 'off') note(stepN, nextT, len);
      nextT += len; stepN++;
    }
  }
  function note(i, t, L) {
    const s = i % 16, bar = (i / 32 | 0) % 4, c = CH[bar], run = mode === 'run', B = musicBus;
    if (i % 32 === 0) for (const n of c.slice(1)) for (const d of [-8, 8]) tone(B, 'sawtooth', hz(n), t, L * 31, .05, { det: d, att: .3, lp: 500, lpTo: 1300 });
    const a = c[1 + [0, 1, 2, 1][i % 4]] + (i % 8 > 3 ? 12 : 0);
    if (i % 2 === 0 || pace > .45) tone(B, 'square', hz(a + 12), t, L * 1.5, run ? .035 : .028, { lp: run ? 2600 : 1400, echo: 1 });
    if (!run) { if (s === 0) tone(B, 'triangle', hz(c[0]), t, L * 14, .22); return; }
    if (i % 2 === 0) tone(B, 'sawtooth', hz(c[0] - (s % 4 === 2 ? 0 : 12)), t, L * 1.7, .26, { lp: 900 + 900 * pace, lpTo: 160, q: 6 });
    if (s % 4 === 0) { tone(B, 'sine', 150, t, .2, .8, { to: 42 }); }
    if (s % 8 === 4) { hiss(B, t, .2, .32, 'bandpass', 1700); tone(B, 'triangle', 210, t, .1, .25, { to: 130 }); }
    if (s % 4 === 2 || pace > .3 && i % 2) hiss(B, t, .045, .13, 'highpass', 8000);
    const ld = LEAD[i % 32]; if (ld && (i / 128 | 0) % 2) tone(B, 'sawtooth', hz(ld), t, L * 3, .07, { lp: 3000, lpTo: 900, echo: 1 });
  }
  let coinN = 0, coinAt = 0;
  const FX = {
    jump(t) { tone(fxBus, 'square', 260, t, .16, .14, { to: 620, lp: 2500 }); },
    roll(t) { hiss(fxBus, t, .24, .3, 'bandpass', 500, 1600); },
    swap(t) { hiss(fxBus, t, .1, .16, 'bandpass', 1400, 2600); },
    land(t) { tone(fxBus, 'sine', 120, t, .08, .28, { to: 60 }); },
    coin(t) { coinN = t - coinAt < .35 ? Math.min(coinN + 1, 12) : 0; coinAt = t; const f = hz(81 + [0, 2, 4, 7, 9][coinN % 5] + 12 * (coinN / 5 | 0)); tone(fxBus, 'square', f, t, .09, .07); tone(fxBus, 'square', f * 1.5, t + .045, .1, .06); },
    close(t) { hiss(fxBus, t, .3, .3, 'bandpass', 3000, 400); tone(fxBus, 'triangle', 880, t, .16, .16, { to: 1320 }); },
    stumble(t) { hiss(fxBus, t, .16, .6, 'lowpass', 900); tone(fxBus, 'sawtooth', 190, t, .22, .3, { to: 70, lp: 1000 }); for (let i = 0; i < 4; i++) tone(fxBus, 'square', i % 2 ? 620 : 470, t + .25 + i * .16, .15, .09, { lp: 1800 }); },
    crash(t) { hiss(fxBus, t, .7, .9, 'lowpass', 2600, 120); tone(fxBus, 'sawtooth', 240, t, .6, .45, { to: 34, lp: 1400 }); for (let i = 0; i < 5; i++) tone(fxBus, 'square', rnd(900, 2400), t + .12 + i * rnd(.05, .1), .06, .08); },
    horn(t) { for (const f of [311, 370]) tone(fxBus, 'sawtooth', f, t, .4, .1, { lp: 1500, att: .03 }); },
    mission(t) { [69, 73, 76, 81].forEach((n, i) => tone(fxBus, 'square', hz(n + 3), t + i * .08, .2, .12, { lp: 4000 })); },
    set(t) { [69, 73, 76, 81, 85, 88].forEach((n, i) => tone(fxBus, 'sawtooth', hz(n), t + i * .09, .4, .12, { lp: 3500 })); },
    tap(t) { tone(fxBus, 'square', 520, t, .05, .09, { to: 780 }); },
    count(t) { tone(fxBus, 'square', 440, t, .1, .12); }
  };
  return {
    init, play(n) { if (ac && fxOn && ac.state === 'running') FX[n](ac.currentTime); },
    mode(m) { if (m === 'run' && mode !== 'run') stepN = 0; mode = m; }, pace(v) { pace = v; },
    set(m, f) { musicOn = m; fxOn = f; levels(); },
    sleep(on) { if (ac) (on ? ac.suspend() : ac.resume()).catch(() => {}); }
  };
})();
