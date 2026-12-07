// Every sound is synthesized with Web Audio, so there are no files to load. The context starts on
// the first key or click (browsers require a gesture), and Ctrl+M or the speaker button mutes.
export function createAudio(startMuted) {
  let ctx = null;
  let master = null;
  let muted = startMuted;
  let noise = null;

  function unlock() {
    if (ctx !== null) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    ctx = new Context();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }

  function tone(freq, start, length, type = 'square', volume = 0.15, slideTo = null) {
    if (ctx === null || muted) return;
    const t = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t + length);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }

  /** A burst of filtered noise: the hiss of the torch. */
  function hiss(start, length, volume, cutoff) {
    if (ctx === null || muted) return;
    const t = ctx.currentTime + start;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(filter).connect(gain).connect(master);
    src.start(t);
    src.stop(t + length + 0.02);
  }

  const cues = {
    type: () => tone(900 + Math.random() * 120, 0, 0.04, 'square', 0.05),
    erase: () => tone(420, 0, 0.05, 'square', 0.05),
    weld: (k) => {
      hiss(0, 0.35 + k * 0.08, 0.35, 2600);
      const notes = [392, 494, 587, 784, 988];
      for (let i = 0; i < Math.min(k + 1, notes.length); i += 1) tone(notes[i], i * 0.06, 0.18, 'triangle', 0.14);
    },
    miss: () => {
      tone(180, 0, 0.22, 'sawtooth', 0.12, 90);
      hiss(0, 0.12, 0.12, 400);
    },
    cut: () => {
      hiss(0, 0.18, 0.2, 5000);
      tone(300, 0, 0.12, 'square', 0.08, 200);
    },
    level: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.2, 'triangle', 0.14)),
    low: () => {
      tone(880, 0, 0.1, 'square', 0.1);
      tone(880, 0.16, 0.1, 'square', 0.1);
    },
    over: () => {
      tone(440, 0, 0.5, 'sawtooth', 0.12, 110);
      hiss(0, 0.6, 0.2, 800);
    },
    start: () => tone(660, 0, 0.12, 'triangle', 0.12, 990),
  };

  function play(name, arg) {
    const cue = cues[name];
    if (cue) cue(arg);
  }

  function toggleMute() {
    muted = !muted;
    if (master !== null) master.gain.value = muted ? 0 : 0.5;
    return muted;
  }

  return { unlock, play, toggleMute, isMuted: () => muted };
}
