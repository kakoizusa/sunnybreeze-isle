// 晴風嶼 — 程序化 Web Audio 音效與放鬆背景音樂系統（零外部檔案）
window.ISLAND_AUDIO = (() => {
  let ctx = null;
  let sfxEnabled = true;
  let bgmEnabled = true;
  let bgmTimer = null;
  let bgmStep = 0;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur = 0.12, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
    if (!sfxEnabled) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur = 0.08, vol = 0.08, freq = 900) {
    if (!sfxEnabled) return;
    const c = ensure();
    if (!c) return;
    const bufSize = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start();
  }

  const sfx = {
    step() { noise(0.04, 0.025, 500 + Math.random() * 250); },
    chop() { tone(160, 0.09, 'triangle', 0.16, 70); noise(0.07, 0.09, 650); },
    mine() { tone(520, 0.09, 'square', 0.07, 260); tone(980, 0.08, 'sine', 0.06, 600, 0.02); },
    hoe() { noise(0.08, 0.08, 420); tone(190, 0.07, 'sine', 0.09, 120); },
    water() { noise(0.16, 0.055, 1600); tone(460, 0.12, 'sine', 0.06, 690); },
    plant() { tone(360, 0.08, 'sine', 0.09, 520); },
    harvest() {
      tone(523, 0.08, 'triangle', 0.11);
      tone(659, 0.1, 'triangle', 0.11, null, 0.06);
      tone(784, 0.14, 'triangle', 0.11, null, 0.12);
    },
    pickup() { tone(580, 0.09, 'sine', 0.1, 860); },
    coin() {
      tone(988, 0.08, 'sine', 0.1);
      tone(1319, 0.18, 'sine', 0.11, null, 0.07);
    },
    cast() { noise(0.12, 0.05, 1200); tone(400, 0.18, 'sine', 0.06, 220); },
    splash() { noise(0.18, 0.09, 950); tone(280, 0.14, 'sine', 0.08, 130); },
    bite() {
      tone(784, 0.08, 'triangle', 0.15);
      tone(1046, 0.12, 'triangle', 0.16, null, 0.07);
    },
    catchFish() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.12, null, i * 0.075));
    },
    fail() { tone(310, 0.18, 'sawtooth', 0.07, 170); },
    talk() { tone(320 + Math.random() * 140, 0.05, 'triangle', 0.06, 390 + Math.random() * 80); },
    place() { tone(240, 0.09, 'triangle', 0.12, 180); },
    ui() { tone(620, 0.05, 'sine', 0.06, 700); },
    cook() {
      noise(0.15, 0.05, 2200);
      tone(587, 0.1, 'triangle', 0.1, null, 0.08);
      tone(880, 0.18, 'triangle', 0.11, null, 0.16);
    },
    achievement() {
      [523, 659, 784, 988, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, null, i * 0.09));
    },
    wish() {
      [880, 1175, 1319, 1760].forEach((f, i) => tone(f, 0.35, 'sine', 0.09, null, i * 0.08));
    },
    newDay() {
      [392, 523, 659, 784].forEach((f, i) => tone(f, 0.28, 'sine', 0.09, null, i * 0.14));
    },
    firework() {
      noise(0.28, 0.06, 700 + Math.random() * 600);
      tone(420 + Math.random() * 260, 0.18, 'sine', 0.05, 120);
    },
  };

  // 輕鬆五聲音階木琴 BGM
  const melody = [
    523, 0, 659, 587, 523, 0, 392, 0,
    440, 0, 523, 440, 392, 0, 330, 0,
    523, 0, 659, 784, 659, 0, 523, 0,
    587, 0, 440, 0, 392, 0, 0, 0,
  ];
  const bass = [262, 0, 0, 0, 196, 0, 0, 0, 220, 0, 0, 0, 196, 0, 0, 0];

  function playBgmNote(freq, dur, vol) {
    if (!ctx || !bgmEnabled || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  function startBgm() {
    if (bgmTimer) return;
    bgmTimer = setInterval(() => {
      if (!bgmEnabled || !ctx || ctx.state !== 'running') return;
      const m = melody[bgmStep % melody.length];
      const b = bass[bgmStep % bass.length];
      if (m) playBgmNote(m, 0.42, 0.028);
      if (b) playBgmNote(b, 0.78, 0.022);
      bgmStep++;
    }, 390);
  }

  function unlock() {
    ensure();
    startBgm();
  }

  function toggleBgm() {
    bgmEnabled = !bgmEnabled;
    if (bgmEnabled) unlock();
    return bgmEnabled;
  }

  function toggleSfx() {
    sfxEnabled = !sfxEnabled;
    return sfxEnabled;
  }

  return {
    sfx, unlock, toggleBgm, toggleSfx,
    isBgmOn: () => bgmEnabled,
    isSfxOn: () => sfxEnabled,
  };
})();
