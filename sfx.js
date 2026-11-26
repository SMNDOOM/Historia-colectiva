// Efectos de sonido generados en el navegador (sin archivos de audio).
const Sfx = (() => {
  let ctx = null, on = true;
  try { on = localStorage.getItem('sfx-sonido') !== '0'; } catch (_) {}
  function ac() {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  addEventListener('pointerdown', ac, { once: true });
  addEventListener('keydown', ac, { once: true });
  function tone(f, t0, dur, type, vol, f2) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + t0, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol || .1, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + .03);
  }
  function noise(t0, dur, vol, ftype, f, f2) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + t0, n = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; fl.type = ftype || 'bandpass';
    fl.frequency.setValueAtTime(f || 1500, t);
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol || .2, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(fl).connect(g).connect(c.destination);
    s.start(t); s.stop(t + dur + .03);
  }
  function guitarra(freqs, t0, dur) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + t0, sh = c.createWaveShaper(), g = c.createGain(), curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 6); }
    sh.curve = curve;
    g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    sh.connect(g).connect(c.destination);
    for (const f of freqs) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(sh); o.start(t); o.stop(t + dur + .03); }
  }
  const S = {
    tic() { tone(1400, 0, .04, 'square', .05); },
    pista() { tone(660, 0, .08, 'square', .06); tone(990, .07, .12, 'square', .06); },
    sello() { noise(0, .12, .35, 'lowpass', 500); tone(110, 0, .3, 'sine', .45, 45); tone(523, .16, .12, 'triangle', .12); tone(784, .26, .3, 'triangle', .12); },
    si() { tone(880, 0, .12, 'triangle', .16); tone(1320, .1, .3, 'triangle', .16); },
    no() { tone(150, 0, .4, 'sawtooth', .1, 90); },
    acorde() { guitarra([110, 165, 220], 0, .45); guitarra([147, 220, 294], .45, .7); },
    cinta() { noise(0, .2, .22, 'bandpass', 3500, 700); },
    pega() { noise(0, .18, .2, 'bandpass', 3500, 700); tone(170, .17, .14, 'sine', .4, 70); },
    tecla() { noise(0, .03, .3, 'highpass', 2500); tone(1800, 0, .012, 'square', .04); },
    campana() { tone(1568, 0, .7, 'sine', .12); tone(2093, .01, .5, 'sine', .05); },
    quitar() { tone(420, 0, .14, 'square', .05, 180); },
    enviar() { noise(0, .2, .22, 'bandpass', 3500, 700); tone(1568, .2, .7, 'sine', .12); tone(2093, .21, .5, 'sine', .05); }
  };
  return {
    play(nombre) { if (!on || !S[nombre]) return; try { S[nombre](); } catch (_) {} },
    get on() { return on; },
    set(v) { on = v; try { localStorage.setItem('sfx-sonido', v ? '1' : '0'); } catch (_) {} if (v) ac(); }
  };
})();
