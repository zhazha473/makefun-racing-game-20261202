// audio.js — every sound is procedural WebAudio: an engine hum whose pitch
// follows speed, filtered noise for skids, beeps for the countdown and a
// little arpeggio at the finish. No audio files, no network.

export function makeAudioEngine() {
  return {
    ctx: null,
    master: null,
    engineOsc: null,
    engineOsc2: null,
    engineGain: null,
    skidNoise: null,
    skidGain: null,
    muted: false,
    started: false,
  };
}

export function ensureAudio(engine) {
  if (engine.started) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    engine.ctx = ctx;
    engine.master = ctx.createGain();
    engine.master.gain.value = 0.5;
    engine.master.connect(ctx.destination);
    // Engine: two detuned sawtooths through a low-pass filter.
    engine.engineOsc = ctx.createOscillator();
    engine.engineOsc.type = 'sawtooth';
    engine.engineOsc.frequency.value = 70;
    engine.engineOsc2 = ctx.createOscillator();
    engine.engineOsc2.type = 'square';
    engine.engineOsc2.frequency.value = 35;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    engine.engineGain = ctx.createGain();
    engine.engineGain.gain.value = 0;
    engine.engineOsc.connect(filter);
    engine.engineOsc2.connect(filter);
    filter.connect(engine.engineGain);
    engine.engineGain.connect(engine.master);
    engine.engineOsc.start();
    engine.engineOsc2.start();
    // Skid: looped white noise through a band-pass filter.
    const noiseLength = ctx.sampleRate * 1;
    const buffer = ctx.createBuffer(1, noiseLength, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < noiseLength; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 900;
    band.Q.value = 0.8;
    engine.skidGain = ctx.createGain();
    engine.skidGain.gain.value = 0;
    noise.connect(band);
    band.connect(engine.skidGain);
    engine.skidGain.connect(engine.master);
    noise.start();
    engine.started = true;
  } catch (err) {
    engine.started = false;
  }
}

export function setEngineSound(engine, speedKmh, drifting, racing) {
  if (!engine.started || !engine.ctx) return;
  const t = engine.ctx.currentTime;
  const rpm = 55 + (speedKmh / 180) * 165;
  engine.engineOsc.frequency.setTargetAtTime(rpm, t, 0.05);
  engine.engineOsc2.frequency.setTargetAtTime(rpm * 0.5, t, 0.05);
  engine.engineGain.gain.setTargetAtTime(racing && !engine.muted ? 0.055 + (speedKmh / 180) * 0.05 : 0, t, 0.08);
  engine.skidGain.gain.setTargetAtTime(drifting && !engine.muted ? 0.09 : 0, t, 0.05);
}

export function playBeep(engine, frequency, durationMs, whenMs) {
  if (!engine.started || !engine.ctx || engine.muted) return;
  const ctx = engine.ctx;
  const startAt = ctx.currentTime + (whenMs || 0) / 1000;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = frequency;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.22, startAt);
  gain.gain.exponentialRampToValueAtTime(0.001, startAt + durationMs / 1000);
  osc.connect(gain);
  gain.connect(engine.master);
  osc.start(startAt);
  osc.stop(startAt + durationMs / 1000 + 0.02);
}

export function playCountdownBeeps(engine, lightsOn) {
  if (lightsOn <= 0) return;
  playBeep(engine, lightsOn >= 3 ? 880 : 440, 140, 0);
}

export function playGoBeep(engine) {
  playBeep(engine, 880, 320, 0);
  playBeep(engine, 1320, 200, 90);
}

export function playLapBeep(engine) {
  playBeep(engine, 660, 120, 0);
  playBeep(engine, 990, 180, 110);
}

export function playFinishFanfare(engine) {
  const notes = [523, 659, 784, 1046, 784, 1046];
  notes.forEach((note, i) => playBeep(engine, note, 220, i * 130));
}

export function playScrape(engine) {
  playBeep(engine, 180, 90, 0);
}

export function setMuted(engine, muted) {
  engine.muted = muted;
  if (engine.master && engine.ctx) {
    engine.master.gain.setTargetAtTime(muted ? 0 : 0.5, engine.ctx.currentTime, 0.02);
  }
}
