// =========================================================
// THE NIGHT SURVIVES — LIGHTWEIGHT PROCEDURAL WEB AUDIO ENGINE
// Zero external MP3s, instant load on mobile, ON/OFF toggle!
// =========================================================
window.TNS_AUDIO = (() => {
  let ctx = null;
  let enabled = (localStorage.getItem('tns_sound') || 'on') !== 'off';
  let ambTimer = null;
  let ambMode = 'day';

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch { return null; }
    }
    if (ctx && ctx.state === 'suspended') {
      try { ctx.resume(); } catch {}
    }
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.08, delay = 0, slideTo = null) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol = 0.05, filterFreq = 800, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = c.createGain();
    const t0 = c.currentTime + delay;
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t0);
  }

  const sfx = {
    click() { tone(540, 0.055, 'triangle', 0.05, 0, 680); },
    place() { tone(240, 0.09, 'triangle', 0.08, 0, 360); tone(420, 0.07, 'sine', 0.05, 0.04); },
    buildDone() {
      tone(392, 0.14, 'triangle', 0.08, 0);
      tone(523.25, 0.16, 'triangle', 0.08, 0.09);
      tone(659.25, 0.28, 'sine', 0.09, 0.18);
    },
    chop() { noise(0.07, 0.06, 700); tone(150, 0.06, 'square', 0.025, 0, 85); },
    hit() { noise(0.06, 0.07, 900); tone(170, 0.09, 'sawtooth', 0.045, 0, 75); },
    arrow() { noise(0.08, 0.04, 2400); tone(760, 0.07, 'sine', 0.025, 0, 260); },
    coin() { tone(987, 0.09, 'sine', 0.06, 0); tone(1318, 0.16, 'sine', 0.06, 0.07); },
    rally() {
      tone(293.66, 0.22, 'sawtooth', 0.045, 0);
      tone(440, 0.34, 'sawtooth', 0.05, 0.14);
    },
    alert() {
      tone(330, 0.18, 'sawtooth', 0.055, 0, 440);
      tone(440, 0.24, 'sawtooth', 0.06, 0.19, 330);
    },
    nightStart() {
      tone(196, 0.7, 'triangle', 0.05, 0, 140);
      tone(130.81, 0.9, 'sine', 0.06, 0.25, 98);
    },
    levelUp() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, i * 0.08));
    },
    cheer() {
      [440, 554.37, 659.25, 880].forEach((f, i) => tone(f, 0.26, 'sine', 0.07, i * 0.09));
    },
    boss() {
      tone(110, 0.5, 'sawtooth', 0.06, 0, 65);
      tone(146.83, 0.65, 'sawtooth', 0.055, 0.22, 82);
    }
  };

  function tickAmbience() {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    if (ambMode === 'night') {
      noise(1.4, 0.014, 340);
      if (Math.random() < 0.35) tone(110, 1.2, 'sine', 0.016, 0, 92);
    } else if (ambMode === 'day') {
      const notes = [261.63, 293.66, 329.63, 392, 440];
      const f = notes[Math.floor(Math.random() * notes.length)];
      tone(f, 0.95, 'sine', 0.015, 0);
      if (Math.random() < 0.4) noise(0.9, 0.008, 1100, 0.3);
    }
  }

  function startAmbience(mode = 'day') {
    ambMode = mode;
    if (ambTimer) return;
    ambTimer = setInterval(tickAmbience, 3200);
  }
  function setMode(mode) { ambMode = mode; }

  function toggle() {
    enabled = !enabled;
    localStorage.setItem('tns_sound', enabled ? 'on' : 'off');
    if (enabled) { ensureCtx(); sfx.click(); }
    return enabled;
  }

  // Unlock AudioContext on first touch/click anywhere (mobile browser requirement)
  ['pointerdown', 'touchstart', 'keydown'].forEach(ev => {
    window.addEventListener(ev, () => {
      if (enabled) { ensureCtx(); startAmbience(ambMode); }
    }, { once: true, passive: true });
  });

  return {
    play(name) { if (enabled && sfx[name]) { try { sfx[name](); } catch {} } },
    setMode,
    startAmbience,
    toggle,
    isEnabled() { return enabled; }
  };
})();
