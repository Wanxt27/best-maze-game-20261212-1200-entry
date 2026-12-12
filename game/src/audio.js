// Procedural sound: soft wooden steps, a firefly chime, a key's bright
// ping, the guardian's low wobble and a little gate-opening arpeggio.
// No audio files — every note is synthesized, and M silences the lot.

let ctx = null;
let muted = false;

function ensureContext() {
  if (ctx === null) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, seconds, type, volume, slideTo) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const t = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + seconds);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + seconds + 0.02);
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function soundStep(alt) {
  tone(alt ? 196 : 174, 0.07, 'triangle', 0.05);
}

export function soundBump() {
  tone(110, 0.1, 'sine', 0.09, 82);
}

export function soundFirefly(combo) {
  const base = 880 * Math.pow(1.0595, Math.min(combo, 8));
  tone(base, 0.22, 'sine', 0.11);
  tone(base * 1.5, 0.3, 'sine', 0.05);
}

export function soundKey() {
  tone(1318, 0.16, 'triangle', 0.12);
  setTimeout(() => tone(1760, 0.3, 'triangle', 0.12), 110);
}

export function soundGuardian() {
  tone(233, 0.5, 'sawtooth', 0.05, 116);
  tone(117, 0.55, 'sine', 0.12, 73);
}

export function soundLocked() {
  tone(392, 0.12, 'square', 0.04);
  setTimeout(() => tone(330, 0.18, 'square', 0.04), 120);
}

export function soundWin() {
  const notes = [523, 659, 784, 1047, 1319];
  notes.forEach((freq, i) => {
    setTimeout(() => tone(freq, 0.42, 'triangle', 0.13), i * 130);
  });
}

export function soundClick() {
  tone(740, 0.06, 'sine', 0.06);
}
