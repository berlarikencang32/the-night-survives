// =========================================================
// THE NIGHT SURVIVES — PROCEDURAL WEB AUDIO ENGINE v2.1.0
// Zero external MP3s, instant load on mobile!
// Features: 18 SFX, 4-mood procedural BGM (title/day/night/boss),
// day/night ambience, and separate Music & SFX volume sliders.
// =========================================================
window.TNS_AUDIO = (() => {
  let ctx = null;
  let enabled = (localStorage.getItem('tns_sound') || 'on') !== 'off';
  let musicVol = Math.max(0, Math.min(1, parseFloat(localStorage.getItem('tns_music_vol') ?? '0.65')));
  let sfxVol = Math.max(0, Math.min(1, parseFloat(localStorage.getItem('tns_sfx_vol') ?? '0.85')));
  if (Number.isNaN(musicVol)) musicVol = 0.65;
  if (Number.isNaN(sfxVol)) sfxVol = 0.85;

  let ambTimer = null;
  let bgmTimer = null;
  let bgmStep = 0;
  let ambMode = 'title';
  let weatherMode = 'clear';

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

  function tone(freq, dur, type = 'sine', vol = 0.08, delay = 0, slideTo = null, channel = 'sfx') {
    const chVol = channel === 'music' ? musicVol : sfxVol;
    if (!enabled || chVol <= 0.001) return;
    const c = ensureCtx();
    if (!c) return;
    const finalVol = Math.max(0.0001, vol * chVol);
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(finalVol, t0 + (channel === 'music' ? 0.035 : 0.015));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function noise(dur, vol = 0.05, filterFreq = 800, delay = 0, channel = 'sfx') {
    const chVol = channel === 'music' ? musicVol : sfxVol;
    if (!enabled || chVol <= 0.001) return;
    const c = ensureCtx();
    if (!c) return;
    const finalVol = Math.max(0.0001, vol * chVol);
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
    gain.gain.setValueAtTime(finalVol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t0);
  }

  const sfx = {
    click() { tone(540, 0.055, 'triangle', 0.042, 0, 680); },
    place() { tone(240, 0.09, 'triangle', 0.068, 0, 360); tone(420, 0.07, 'sine', 0.045, 0.04); },
    buildDone() {
      tone(392, 0.14, 'triangle', 0.065, 0);
      tone(523.25, 0.16, 'triangle', 0.065, 0.09);
      tone(659.25, 0.28, 'sine', 0.072, 0.18);
    },
    upgrade() {
      tone(440, 0.10, 'triangle', 0.06, 0);
      tone(554.37, 0.12, 'triangle', 0.06, 0.07);
      tone(659.25, 0.16, 'triangle', 0.065, 0.14);
      tone(880, 0.28, 'sine', 0.065, 0.22);
    },
    craft() {
      noise(0.05, 0.055, 2200, 0);
      tone(620, 0.08, 'square', 0.032, 0, 440);
      noise(0.06, 0.05, 1800, 0.11);
      tone(740, 0.14, 'triangle', 0.055, 0.11, 560);
    },
    error() {
      tone(210, 0.11, 'sawtooth', 0.042, 0, 155);
      tone(165, 0.16, 'sawtooth', 0.045, 0.09, 120);
    },
    unlock() {
      [392, 493.88, 587.33, 783.99].forEach((f, i) => tone(f, 0.24, 'triangle', 0.062, i * 0.08));
      tone(1046.5, 0.40, 'sine', 0.055, 0.34);
    },
    death() {
      tone(261.63, 0.22, 'triangle', 0.06, 0, 196);
      tone(196, 0.38, 'sine', 0.065, 0.18, 123.47);
    },
    chop() { noise(0.08, 0.072, 720); tone(150, 0.07, 'square', 0.038, 0, 85); },
    hit() { noise(0.06, 0.068, 900); tone(170, 0.09, 'sawtooth', 0.046, 0, 75); },
    arrow() { noise(0.09, 0.062, 2400); tone(760, 0.08, 'sine', 0.038, 0, 260); },
    coin() { tone(987, 0.085, 'sine', 0.046, 0); tone(1318, 0.15, 'sine', 0.046, 0.07); },
    rally() {
      tone(293.66, 0.24, 'sawtooth', 0.052, 0);
      tone(440, 0.36, 'sawtooth', 0.058, 0.14);
    },
    alert() {
      tone(330, 0.18, 'sawtooth', 0.058, 0, 440);
      tone(440, 0.24, 'sawtooth', 0.062, 0.19, 330);
    },
    nightStart() {
      tone(196, 0.72, 'triangle', 0.068, 0, 140);
      tone(130.81, 0.92, 'sine', 0.078, 0.25, 98);
    },
    levelUp() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.062, i * 0.08));
    },
    cheer() {
      [440, 554.37, 659.25, 880].forEach((f, i) => tone(f, 0.24, 'sine', 0.058, i * 0.09));
    },
    boss() {
      tone(110, 0.52, 'sawtooth', 0.072, 0, 65);
      tone(146.83, 0.68, 'sawtooth', 0.066, 0.22, 82);
    },
    thunder() {
      noise(1.10, 0.068, 220, 0);
      noise(0.80, 0.042, 480, 0.06);
      tone(58, 0.85, 'sawtooth', 0.028, 0, 42);
    }
  };

  // Gentle procedural BGM patterns (stepped every 620ms)
  const BGM = {
    title: {
      bass: [130.81, 0, 0, 0, 146.83, 0, 0, 0, 164.81, 0, 0, 0, 146.83, 0, 0, 0],
      lead: [261.63, 0, 329.63, 0, 392, 0, 329.63, 293.66, 261.63, 0, 392, 0, 440, 0, 392, 0],
      type: 'sine', vol: 0.032
    },
    day: {
      bass: [196, 0, 0, 0, 174.61, 0, 0, 0, 146.83, 0, 0, 0, 164.81, 0, 0, 0],
      lead: [392, 0, 440, 0, 523.25, 0, 440, 0, 392, 329.63, 293.66, 0, 329.63, 0, 392, 0],
      type: 'triangle', vol: 0.020
    },
    night: {
      bass: [110, 0, 110, 0, 98, 0, 98, 0, 87.31, 0, 87.31, 0, 98, 0, 82.41, 0],
      lead: [220, 0, 0, 261.63, 246.94, 0, 196, 0, 174.61, 0, 0, 220, 196, 0, 164.81, 0],
      type: 'triangle', vol: 0.022
    },
    boss: {
      bass: [82.41, 82.41, 0, 98, 82.41, 82.41, 0, 110, 73.42, 73.42, 0, 98, 82.41, 0, 65.41, 0],
      lead: [164.81, 0, 196, 185, 164.81, 0, 246.94, 0, 220, 0, 196, 0, 164.81, 146.83, 130.81, 0],
      type: 'sawtooth', vol: 0.018
    }
  };

  function tickBgm() {
    if (!enabled || musicVol <= 0.001 || !ctx || ctx.state !== 'running') return;
    const pat = BGM[ambMode] || BGM.day;
    const idx = bgmStep % pat.bass.length;
    bgmStep++;
    const b = pat.bass[idx];
    const l = pat.lead[idx];
    if (b) tone(b, ambMode === 'boss' ? 0.38 : 1.15, 'sine', ambMode === 'boss' ? 0.042 : 0.026, 0, null, 'music');
    if (l) tone(l, ambMode === 'title' ? 0.9 : 0.52, pat.type, pat.vol, 0.02, null, 'music');
    if (ambMode === 'boss' && idx % 4 === 0) noise(0.11, 0.025, 220, 0, 'music');
  }

  function tickAmbience() {
    if (!enabled || musicVol <= 0.001 || !ctx || ctx.state !== 'running') return;
    if (weatherMode === 'storm') {
      noise(2.8, 0.036, 1350, 0, 'music');
      noise(2.0, 0.020, 420, 0.5, 'music');
    } else if (weatherMode === 'rain') {
      noise(2.8, 0.022, 1650, 0, 'music');
    } else if (ambMode === 'night' || ambMode === 'boss') {
      noise(1.5, 0.014, 320, 0, 'music');
    } else {
      if (Math.random() < 0.45) noise(1.1, 0.009, 1050, 0.2, 'music');
    }
  }

  function startAmbience(mode = ambMode) {
    ambMode = mode;
    if (!ambTimer) ambTimer = setInterval(tickAmbience, 3100);
    if (!bgmTimer) bgmTimer = setInterval(tickBgm, 620);
  }
  function setMode(mode) { ambMode = mode; }
  function setWeather(w) { weatherMode = w || 'clear'; }

  function toggle() {
    enabled = !enabled;
    localStorage.setItem('tns_sound', enabled ? 'on' : 'off');
    if (enabled) { ensureCtx(); startAmbience(ambMode); sfx.click(); }
    return enabled;
  }

  function setMusicVol(v) {
    musicVol = Math.max(0, Math.min(1, Number(v)));
    localStorage.setItem('tns_music_vol', String(musicVol));
  }
  function setSfxVol(v) {
    sfxVol = Math.max(0, Math.min(1, Number(v)));
    localStorage.setItem('tns_sfx_vol', String(sfxVol));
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
    setWeather,
    startAmbience,
    toggle,
    isEnabled() { return enabled; },
    getMusicVol() { return musicVol; },
    setMusicVol,
    getSfxVol() { return sfxVol; },
    setSfxVol
  };
})();
