import fs from "node:fs";
import path from "node:path";

const SR = 44100;
const OUT_DIR = path.resolve("video-studio/public/audio");
fs.mkdirSync(OUT_DIR, { recursive: true });

function writeWav(filename, samples) {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(SR, 24);
  buffer.writeUInt32LE(SR * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  fs.writeFileSync(path.join(OUT_DIR, filename), buffer);
  console.log(`Generated ${filename} (${(numSamples / SR).toFixed(2)}s)`);
}

function makeSamples(durationSec, fn) {
  const n = Math.floor(SR * durationSec);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = fn(i / SR, i, n);
  }
  return out;
}

// 1. chime_soft.wav — Papaya-inspired clean harmonic glass chime (C5 + G5 + B5 + E6)
writeWav(
  "chime_soft.wav",
  makeSamples(1.4, (t) => {
    const attack = Math.min(1, t / 0.012);
    const n1 = Math.sin(2 * Math.PI * 523.25 * t) * Math.exp(-t * 3.2) * 0.35;
    const n2 = Math.sin(2 * Math.PI * 783.99 * t) * Math.exp(-t * 3.8) * 0.25;
    const n3 = Math.sin(2 * Math.PI * 1046.5 * t) * Math.exp(-t * 4.5) * 0.16;
    const t2 = Math.max(0, t - 0.11);
    const n4 =
      t >= 0.11
        ? Math.sin(2 * Math.PI * 1318.51 * t2) * Math.exp(-t2 * 4.2) * 0.18
        : 0;
    return attack * (n1 + n2 + n3 + n4) * 0.55;
  })
);

// 2. pop_crisp.wav — Mark & Gary clean woody card-pop (85ms)
writeWav(
  "pop_crisp.wav",
  makeSamples(0.09, (t) => {
    const freq = 320 + 480 * Math.exp(-t * 55);
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 48);
    return Math.sin(2 * Math.PI * freq * t) * env * 0.48;
  })
);

// 3. focus_tick.wav — Ultra-subtle crisp UI highlight tick (50ms)
writeWav(
  "focus_tick.wav",
  makeSamples(0.055, (t) => {
    const freq = 980 + 420 * Math.exp(-t * 90);
    const env = Math.min(1, t / 0.002) * Math.exp(-t * 75);
    return Math.sin(2 * Math.PI * freq * t) * env * 0.32;
  })
);

// 4. whoosh_air.wav — Soft breathy camera-push air whoosh (420ms, low-pass filtered noise)
{
  const dur = 0.42;
  const n = Math.floor(SR * dur);
  const out = new Float32Array(n);
  let prev = 0;
  let prev2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const p = t / dur;
    const env = Math.sin(Math.PI * p) ** 1.8;
    const white = Math.random() * 2 - 1;
    // Dynamic 2-pole gentle lowpass sweep
    const alpha = 0.03 + 0.11 * Math.sin(Math.PI * p);
    prev = prev + alpha * (white - prev);
    prev2 = prev2 + alpha * (prev - prev2);
    out[i] = prev2 * env * 0.42;
  }
  writeWav("whoosh_air.wav", out);
}

// 5. alert_low.wav — Restrained muted marimba low thud (240ms)
writeWav(
  "alert_low.wav",
  makeSamples(0.24, (t) => {
    const f1 = 196 * Math.exp(-t * 2.5);
    const e1 = Math.min(1, t / 0.006) * Math.exp(-t * 16);
    const t2 = Math.max(0, t - 0.085);
    const e2 = t >= 0.085 ? Math.min(1, t2 / 0.006) * Math.exp(-t2 * 18) : 0;
    return (
      (Math.sin(2 * Math.PI * f1 * t) * e1 +
        Math.sin(2 * Math.PI * 164.81 * t2) * e2 * 0.85) *
      0.42
    );
  })
);

// 6. bgm_full_45s.wav — 45s continuous subtle (-24dB) warm ambient electric-piano loop
{
  const dur = 45.0;
  const chords = [
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [164.81, 196.0, 246.94, 293.66], // Em7
    [146.83, 174.61, 220.0, 261.63], // Dm7
    [130.81, 164.81, 196.0, 246.94], // Cmaj7
  ];
  writeWav(
    "bgm_full_45s.wav",
    makeSamples(dur, (t) => {
      const chordLen = 3.75;
      const idx = Math.floor(t / chordLen) % chords.length;
      const lt = t % chordLen;
      const notes = chords[idx];
      let sum = 0;
      for (let k = 0; k < notes.length; k++) {
        const delay = k * 0.055;
        if (lt >= delay) {
          const nt = lt - delay;
          const env = Math.min(1, nt / 0.16) * Math.exp(-nt * 0.48);
          sum +=
            (Math.sin(2 * Math.PI * notes[k] * nt) * 0.72 +
              Math.sin(2 * Math.PI * notes[k] * 2 * nt) * 0.1) *
            env;
        }
      }
      const pulse = Math.sin(2 * Math.PI * (t / 0.75)) * 0.03 + 0.97;
      const fadeIn = Math.min(1, t / 0.8);
      const fadeOut = t > dur - 2.2 ? Math.max(0, (dur - t) / 2.2) : 1;
      // Gentle ~-24dB background bed tailored for AI narration
      return (sum / notes.length) * pulse * fadeIn * fadeOut * 0.11;
    })
  );
}
