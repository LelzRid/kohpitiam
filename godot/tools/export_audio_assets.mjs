#!/usr/bin/env node
/**
 * KOHPITIAM — Offline Audio Synthesizer & Exporter (Web audio.js -> Godot .wav)
 *
 * STRICTLY READ-ONLY on ../kohpitiam/js/engine/audio.js
 * Pre-renders:
 *   - 12 procedural looping BGM tracks -> kohpitiam_godot/assets/audio/bgm/bgm_<id>.wav (22050 Hz 16-bit PCM)
 *   - 27 SFX assets -> kohpitiam_godot/assets/audio/sfx/sfx_<id>.wav (22050 Hz 16-bit PCM)
 *   - Audio manifest with SHA-256 hashes -> kohpitiam_godot/assets/audio/_audio_manifest.json
 * Paired with the 5 original VIP .mp3 files = complete 17-track BGM + 30+ SFX parity with zero runtime CPU stutter!
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const GODOT_ROOT = path.resolve(__dirname, '..');
const WEB_ROOT = path.resolve(GODOT_ROOT, '..', 'kohpitiam');
const AUDIO_DIR = path.join(GODOT_ROOT, 'assets', 'audio');
const BGM_DIR = path.join(AUDIO_DIR, 'bgm');
const SFX_DIR = path.join(AUDIO_DIR, 'sfx');

const SAMPLE_RATE = 22050;
const TAU = Math.PI * 2;

const MP3_TRACK_FILES = {
  vip_windah: 'res://assets/audio/Windah Basudara.mp3',
  vip_miawaug: 'res://assets/audio/Miawaug.mp3',
  vip_luthfi: 'res://assets/audio/Luthfi Halimawan.mp3',
  vip_tara: 'res://assets/audio/Tara Arts.mp3',
  vip_arap: 'res://assets/audio/Reza Arap.mp3',
};

// Minimal browser globals so audio.js imports cleanly read-only in Node
globalThis.window = {
  addEventListener: () => {},
  removeEventListener: () => {},
};
globalThis.document = {
  getElementById: () => null,
};

function createRng(seed = 19980514) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function oscSample(type, phase) {
  const p = ((phase % 1) + 1) % 1;
  switch (type) {
    case 'triangle':
      return 4 * Math.abs(p - 0.5) - 1;
    case 'sawtooth':
      return 2 * p - 1;
    case 'square':
      return p < 0.5 ? 1 : -1;
    default:
      return Math.sin(p * TAU);
  }
}

function mixTone(buf, startSec, freq, durSec, type, volume, cutoffHz = 0, wrapLoop = false, pitchEndFreq = 0) {
  if (!freq || freq <= 0 || durSec <= 0 || volume <= 0) return;
  const totalSamples = buf.length;
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const count = Math.max(1, Math.floor(durSec * SAMPLE_RATE));
  const atk = Math.max(1, Math.floor(0.012 * SAMPLE_RATE));
  const rel = Math.max(1, Math.floor(Math.min(durSec * 0.45, 0.08) * SAMPLE_RATE));

  let phase = 0;
  let lpState = 0;
  const useLp = cutoffHz > 0 && cutoffHz < SAMPLE_RATE * 0.45;
  const alpha = useLp ? (TAU * cutoffHz) / (TAU * cutoffHz + SAMPLE_RATE) : 1.0;

  for (let i = 0; i < count; i++) {
    const tNorm = i / count;
    const f = pitchEndFreq > 0 ? freq + (pitchEndFreq - freq) * tNorm : freq;
    phase += f / SAMPLE_RATE;
    let s = oscSample(type, phase);
    if (useLp) {
      lpState += alpha * (s - lpState);
      s = lpState;
    }
    let env = 1.0;
    if (i < atk) {
      env = i / atk;
    } else if (i > count - rel) {
      env = Math.max(0, (count - i) / rel);
    } else {
      env = Math.exp(-tNorm * 2.1);
    }
    const idx = startIdx + i;
    if (wrapLoop) {
      buf[((idx % totalSamples) + totalSamples) % totalSamples] += s * env * volume;
    } else if (idx >= 0 && idx < totalSamples) {
      buf[idx] += s * env * volume;
    }
  }
}

function mixKick(buf, startSec, volume, wrapLoop = false) {
  const totalSamples = buf.length;
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const durSec = 0.14;
  const count = Math.floor(durSec * SAMPLE_RATE);
  let phase = 0;
  for (let i = 0; i < count; i++) {
    const t = i / SAMPLE_RATE;
    const f = 38 + 102 * Math.exp(-t * 36);
    phase += f / SAMPLE_RATE;
    const env = Math.exp(-t * 24);
    const s = Math.sin(phase * TAU) * env * volume;
    const idx = startIdx + i;
    if (wrapLoop) {
      buf[((idx % totalSamples) + totalSamples) % totalSamples] += s;
    } else if (idx >= 0 && idx < totalSamples) {
      buf[idx] += s;
    }
  }
}

function mixNoiseDrum(buf, startSec, durSec, highpassHz, volume, rng, wrapLoop = false) {
  const totalSamples = buf.length;
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const count = Math.max(1, Math.floor(durSec * SAMPLE_RATE));
  const rc = 1 / (TAU * Math.max(200, highpassHz));
  const dt = 1 / SAMPLE_RATE;
  const hpAlpha = rc / (rc + dt);
  let prevIn = 0;
  let prevOut = 0;
  for (let i = 0; i < count; i++) {
    const x = rng() * 2 - 1;
    const y = hpAlpha * (prevOut + x - prevIn);
    prevIn = x;
    prevOut = y;
    const env = Math.exp(-(i / count) * 4.8);
    const s = y * env * volume * 1.45;
    const idx = startIdx + i;
    if (wrapLoop) {
      buf[((idx % totalSamples) + totalSamples) % totalSamples] += s;
    } else if (idx >= 0 && idx < totalSamples) {
      buf[idx] += s;
    }
  }
}

function mixDrumStep(buf, style, step, stepStartSec, rng) {
  const s = step % 8;
  if (!style || style === 'none') return;
  if (style === 'soft_shaker') {
    if (s % 2 === 0) mixNoiseDrum(buf, stepStartSec, 0.035, 5500, 0.014, rng, true);
  } else if (style === 'bossa') {
    if (s === 0 || s === 3 || s === 6) mixKick(buf, stepStartSec, 0.06, true);
    if (s === 2 || s === 5) mixNoiseDrum(buf, stepStartSec, 0.04, 3200, 0.018, rng, true);
    if (s % 2 === 1) mixNoiseDrum(buf, stepStartSec, 0.025, 6500, 0.012, rng, true);
  } else if (style === 'cafe_swing') {
    if (s === 0 || s === 4) mixKick(buf, stepStartSec, 0.07, true);
    if (s === 2 || s === 6) mixNoiseDrum(buf, stepStartSec, 0.055, 2200, 0.022, rng, true);
    if (s % 2 === 1) mixNoiseDrum(buf, stepStartSec, 0.028, 6000, 0.013, rng, true);
  } else if (style === 'lofi_chill') {
    if (s === 0 || s === 5) mixKick(buf, stepStartSec, 0.085, true);
    if (s === 2 || s === 6) mixNoiseDrum(buf, stepStartSec, 0.08, 1400, 0.028, rng, true);
    if (s % 2 === 0) mixNoiseDrum(buf, stepStartSec, 0.025, 5200, 0.012, rng, true);
  } else if (style === 'tension_pulse') {
    if (s === 0 || s === 4) mixKick(buf, stepStartSec, 0.08, true);
    if (s === 6) mixNoiseDrum(buf, stepStartSec, 0.07, 1500, 0.023, rng, true);
  } else if (style === 'court_drive') {
    if (s === 0 || s === 3 || s === 4) mixKick(buf, stepStartSec, 0.085, true);
    if (s === 2 || s === 6) mixNoiseDrum(buf, stepStartSec, 0.075, 1900, 0.03, rng, true);
    mixNoiseDrum(buf, stepStartSec, 0.022, 6200, 0.013, rng, true);
  } else if (style === 'action_pop' || style === 'arcade_fast') {
    if (s === 0 || s === 4 || (style === 'arcade_fast' && s === 5)) mixKick(buf, stepStartSec, 0.09, true);
    if (s === 2 || s === 6) mixNoiseDrum(buf, stepStartSec, 0.075, 1800, 0.032, rng, true);
    if (s % 2 === 1) mixNoiseDrum(buf, stepStartSec, 0.024, 6500, 0.015, rng, true);
  } else if (style === 'trap_hype') {
    if (s === 0 || s === 3 || s === 6) mixKick(buf, stepStartSec, 0.105, true);
    if (s === 4) mixNoiseDrum(buf, stepStartSec, 0.095, 1600, 0.038, rng, true);
    mixNoiseDrum(buf, stepStartSec, 0.02, 7200, s % 2 === 0 ? 0.018 : 0.011, rng, true);
  }
}

function encodeWav16Mono(floatBuf, targetPeak = 0.78) {
  // Normalize with warm tanh soft-clipping so every track/SFX has clean headroom & zero digital clipping
  let peak = 0;
  for (let i = 0; i < floatBuf.length; i++) {
    const a = Math.abs(floatBuf[i]);
    if (a > peak) peak = a;
  }
  const gain = peak > 0.0001 ? Math.min(4.2, targetPeak / peak) : 1.0;

  const numSamples = floatBuf.length;
  const dataBytes = numSamples * 2;
  const buf = Buffer.alloc(44 + dataBytes);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20); // PCM format
  buf.writeUInt16LE(1, 22); // Mono
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);

  for (let i = 0; i < numSamples; i++) {
    const shaped = Math.tanh(floatBuf[i] * gain * 1.15) * 0.92;
    const clamped = Math.max(-1, Math.min(1, shaped));
    buf.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  return buf;
}

function renderBgmTrack(trackId, track) {
  const stepSec = (track.stepMs || 200) / 1000;
  const steps = Math.max(track.lead?.length || 32, track.bass?.length || 32, 32);
  const totalSec = steps * stepSec;
  const totalSamples = Math.max(1, Math.round(totalSec * SAMPLE_RATE));
  const buf = new Float32Array(totalSamples);
  const rng = createRng(trackId.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 1998));

  const leadScale = 4.2;
  const bassScale = 4.5;
  const padScale = 2.8;

  for (let step = 0; step < steps; step++) {
    const t0 = step * stepSec;

    // Lead melody
    const lFreq = track.lead?.[step % track.lead.length] || 0;
    if (lFreq > 0) {
      mixTone(
        buf,
        t0,
        lFreq,
        stepSec * 0.92,
        track.leadType || 'triangle',
        (track.leadVol || 0.032) * leadScale,
        track.leadCut || 2400,
        true
      );
    }

    // Bassline
    const bFreq = track.bass?.[step % track.bass.length] || 0;
    if (bFreq > 0) {
      mixTone(
        buf,
        t0,
        bFreq,
        stepSec * 0.95,
        track.bassType || 'sine',
        (track.bassVol || 0.04) * bassScale,
        720,
        true
      );
    }

    // Polyphonic Rhodes/Pad Chords
    const chord = track.chords?.[step];
    if (Array.isArray(chord) && chord.length > 0) {
      const chordDur = stepSec * 7.6;
      const perVoice = ((track.padVol || 0.016) * padScale) / Math.sqrt(chord.length);
      for (const cf of chord) {
        if (cf > 0) {
          mixTone(buf, t0, cf, chordDur, 'sine', perVoice, 1600, true);
          mixTone(buf, t0, cf * 2.0, chordDur * 0.45, 'triangle', perVoice * 0.18, 1200, true);
        }
      }
    }

    // Drum kit
    mixDrumStep(buf, track.drumStyle || 'none', step, t0, rng);
  }

  return {
    wav: encodeWav16Mono(buf, 0.72),
    durationSec: Number(totalSec.toFixed(3)),
    samples: totalSamples,
  };
}

function buildSfxWav(durationSec, renderFn, targetPeak = 0.80) {
  const buf = new Float32Array(Math.max(1, Math.ceil(durationSec * SAMPLE_RATE)));
  renderFn(buf);
  return encodeWav16Mono(buf, targetPeak);
}

function renderAllSfx() {
  const rng = createRng(20261229);
  const out = {};

  out.voice_blip = buildSfxWav(0.06, (b) => {
    mixTone(b, 0.0, 420, 0.045, 'triangle', 0.5);
  });
  out.click = buildSfxWav(0.065, (b) => {
    mixTone(b, 0.0, 560, 0.048, 'triangle', 0.55);
  });
  out.coin = buildSfxWav(0.26, (b) => {
    mixTone(b, 0.0, 987.77, 0.075, 'triangle', 0.55);
    mixTone(b, 0.058, 1318.51, 0.155, 'triangle', 0.6);
  });
  out.coin_sparkle = buildSfxWav(0.28, (b) => {
    mixTone(b, 0.0, 987.77, 0.075, 'triangle', 0.52);
    mixTone(b, 0.058, 1318.51, 0.155, 'triangle', 0.58);
    mixTone(b, 0.105, 1975.53, 0.14, 'sine', 0.32);
  });
  out.serve = buildSfxWav(0.27, (b) => {
    mixTone(b, 0.0, 523.25, 0.07, 'triangle', 0.52);
    mixTone(b, 0.058, 659.25, 0.085, 'triangle', 0.52);
    mixTone(b, 0.116, 783.99, 0.13, 'triangle', 0.55);
  });
  out.hit = buildSfxWav(0.14, (b) => {
    mixTone(b, 0.0, 220, 0.07, 'sawtooth', 0.55, 1400);
    mixTone(b, 0.04, 330, 0.06, 'square', 0.42, 1800);
  });
  out.error = buildSfxWav(0.28, (b) => {
    mixTone(b, 0.0, 210, 0.12, 'sawtooth', 0.52, 1100);
    mixTone(b, 0.1, 155, 0.16, 'sawtooth', 0.52, 900);
  });
  out.stamp = buildSfxWav(0.20, (b) => {
    mixKick(b, 0.0, 0.75);
    mixTone(b, 0.0, 145, 0.08, 'square', 0.5, 1000);
    mixTone(b, 0.04, 95, 0.11, 'triangle', 0.5);
  });
  out.dramatic = buildSfxWav(0.55, (b) => {
    mixTone(b, 0.0, 196, 0.25, 'sawtooth', 0.48, 1200);
    mixTone(b, 0.15, 185, 0.35, 'sawtooth', 0.48, 1100);
  });
  out.win = buildSfxWav(0.52, (b) => {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => mixTone(b, i * 0.085, n, 0.19, 'triangle', 0.55));
  });
  out.lose = buildSfxWav(0.65, (b) => {
    [392, 349.23, 311.13, 261.63].forEach((n, i) => mixTone(b, i * 0.12, n, 0.22, 'sawtooth', 0.45, 1200));
  });
  out.combo = buildSfxWav(0.27, (b) => {
    mixTone(b, 0.0, 523.25, 0.095, 'triangle', 0.52);
    mixTone(b, 0.05, 654.06, 0.135, 'sine', 0.44);
  });
  out.vip = buildSfxWav(0.42, (b) => {
    [587.33, 880, 1174.66, 1318.51].forEach((n, i) => mixTone(b, i * 0.06, n, 0.16, 'triangle', 0.52));
  });
  out.purr = buildSfxWav(0.28, (b) => {
    mixTone(b, 0.0, 440, 0.08, 'sine', 0.42);
    mixTone(b, 0.06, 554.37, 0.09, 'sine', 0.42);
    mixTone(b, 0.13, 659.25, 0.11, 'sine', 0.4);
  });
  out.achievement = buildSfxWav(0.55, (b) => {
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((n, i) => mixTone(b, i * 0.065, n, 0.2, 'triangle', 0.52));
  });
  out.anime_cut_in = buildSfxWav(0.32, (b) => {
    mixKick(b, 0.0, 0.7);
    mixTone(b, 0.0, 293.66, 0.08, 'sawtooth', 0.45, 2200);
    mixTone(b, 0.045, 587.33, 0.1, 'sawtooth', 0.48, 2800);
    mixTone(b, 0.095, 880, 0.18, 'triangle', 0.52);
  });
  out.anime_twinkle = buildSfxWav(0.38, (b) => {
    [1046.5, 1318.51, 1567.98, 2093.0].forEach((n, i) => mixTone(b, i * 0.048, n, 0.14, 'sine', 0.42));
  });
  out.anime_shock = buildSfxWav(0.36, (b) => {
    mixKick(b, 0.0, 0.72);
    mixTone(b, 0.0, 466.16, 0.11, 'sawtooth', 0.48, 1600);
    mixTone(b, 0.06, 233.08, 0.16, 'sawtooth', 0.52, 1100);
    mixTone(b, 0.12, 138.59, 0.2, 'square', 0.42, 850);
  });
  out.gavel_slam = buildSfxWav(0.34, (b) => {
    mixKick(b, 0.0, 0.85);
    mixNoiseDrum(b, 0.0, 0.09, 1200, 0.35, rng);
    mixTone(b, 0.0, 118, 0.15, 'square', 0.55, 700);
    mixTone(b, 0.06, 82.41, 0.22, 'triangle', 0.55);
  });
  out.impact_hit = buildSfxWav(0.24, (b) => {
    mixKick(b, 0.0, 0.82);
    mixNoiseDrum(b, 0.0, 0.075, 1800, 0.32, rng);
    mixTone(b, 0.0, 165, 0.12, 'sawtooth', 0.52, 1300);
  });
  out.cg_reveal = buildSfxWav(0.60, (b) => {
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((n, i) => mixTone(b, i * 0.055, n, 0.28, 'sine', 0.44));
  });
  out.anime_victory_fanfare = buildSfxWav(0.76, (b) => {
    mixKick(b, 0.0, 0.65);
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((n, i) => mixTone(b, i * 0.07, n, 0.26, 'triangle', 0.54));
    mixTone(b, 0.28, 1567.98, 0.4, 'sine', 0.38);
  });
  out.anime_record_scratch = buildSfxWav(0.32, (b) => {
    mixNoiseDrum(b, 0.0, 0.14, 2400, 0.34, rng);
    mixTone(b, 0.0, 740, 0.14, 'sawtooth', 0.45, 2200, false, 175);
    mixTone(b, 0.14, 155, 0.15, 'sawtooth', 0.42, 900, false, 98);
  });
  out.anime_bass_drop = buildSfxWav(0.46, (b) => {
    mixKick(b, 0.0, 0.9);
    mixTone(b, 0.0, 130, 0.42, 'sine', 0.68, 0, false, 44);
  });
  out.mg_success = buildSfxWav(0.28, (b) => {
    mixTone(b, 0.0, 659.25, 0.08, 'triangle', 0.5);
    mixTone(b, 0.06, 987.77, 0.14, 'triangle', 0.54);
  });
  out.mg_buzz = buildSfxWav(0.22, (b) => {
    mixTone(b, 0.0, 145, 0.18, 'sawtooth', 0.55, 950);
    mixTone(b, 0.02, 138, 0.16, 'square', 0.35, 800);
  });
  out.mg_whoosh_in = buildSfxWav(0.20, (b) => {
    mixNoiseDrum(b, 0.0, 0.16, 1600, 0.28, rng);
    mixTone(b, 0.0, 260, 0.16, 'sine', 0.3, 0, false, 680);
  });
  out.mg_whoosh_out = buildSfxWav(0.20, (b) => {
    mixNoiseDrum(b, 0.0, 0.16, 1600, 0.28, rng);
    mixTone(b, 0.0, 680, 0.16, 'sine', 0.3, 0, false, 220);
  });
  out.mg_heartbeat = buildSfxWav(0.24, (b) => {
    mixKick(b, 0.0, 0.72);
    mixKick(b, 0.11, 0.52);
  });

  return out;
}

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

async function main() {
  const audioMod = await import(pathToFileURL(path.join(WEB_ROOT, 'js', 'engine', 'audio.js')).href);
  const trackLib = audioMod.TRACK_LIBRARY;
  if (!trackLib || typeof trackLib !== 'object') {
    throw new Error('Could not import TRACK_LIBRARY from kohpitiam/js/engine/audio.js');
  }

  fs.mkdirSync(BGM_DIR, { recursive: true });
  fs.mkdirSync(SFX_DIR, { recursive: true });

  const bgmManifest = {};
  let totalBgmBytes = 0;

  for (const [trackId, track] of Object.entries(trackLib)) {
    if (MP3_TRACK_FILES[trackId]) {
      const mp3Rel = MP3_TRACK_FILES[trackId].replace('res://assets/audio/', '');
      const mp3Full = path.join(AUDIO_DIR, mp3Rel);
      const exists = fs.existsSync(mp3Full);
      bgmManifest[trackId] = {
        name: track.name,
        kind: 'mp3',
        path: MP3_TRACK_FILES[trackId],
        exists,
        bytes: exists ? fs.statSync(mp3Full).size : 0,
      };
      continue;
    }

    const rendered = renderBgmTrack(trackId, track);
    const outFile = path.join(BGM_DIR, `bgm_${trackId}.wav`);
    fs.writeFileSync(outFile, rendered.wav);
    totalBgmBytes += rendered.wav.length;
    bgmManifest[trackId] = {
      name: track.name,
      kind: 'wav',
      path: `res://assets/audio/bgm/bgm_${trackId}.wav`,
      sample_rate: SAMPLE_RATE,
      duration_sec: rendered.durationSec,
      samples: rendered.samples,
      bytes: rendered.wav.length,
      sha256: sha256(rendered.wav),
    };
  }

  const sfxMap = renderAllSfx();
  const sfxManifest = {};
  let totalSfxBytes = 0;
  for (const [sfxId, wavBuf] of Object.entries(sfxMap)) {
    const outFile = path.join(SFX_DIR, `sfx_${sfxId}.wav`);
    fs.writeFileSync(outFile, wavBuf);
    totalSfxBytes += wavBuf.length;
    sfxManifest[sfxId] = {
      path: `res://assets/audio/sfx/sfx_${sfxId}.wav`,
      bytes: wavBuf.length,
      sha256: sha256(wavBuf),
    };
  }

  const manifest = {
    schema_version: 1,
    source: 'kohpitiam/js/engine/audio.js',
    sample_rate: SAMPLE_RATE,
    total_bgm_tracks: Object.keys(bgmManifest).length,
    offline_wav_bgm_count: Object.values(bgmManifest).filter((x) => x.kind === 'wav').length,
    mp3_bgm_count: Object.values(bgmManifest).filter((x) => x.kind === 'mp3').length,
    sfx_wav_count: Object.keys(sfxManifest).length,
    total_bgm_wav_bytes: totalBgmBytes,
    total_sfx_wav_bytes: totalSfxBytes,
    bgm: bgmManifest,
    sfx: sfxManifest,
  };

  fs.writeFileSync(path.join(AUDIO_DIR, '_audio_manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(`[AUDIO EXPORT OK] 17 BGM tracks (${manifest.offline_wav_bgm_count} offline WAV + ${manifest.mp3_bgm_count} VIP MP3), ${manifest.sfx_wav_count} SFX WAVs`);
  console.log(`  Total BGM WAV size: ${(totalBgmBytes / 1024 / 1024).toFixed(2)} MB | SFX WAV size: ${(totalSfxBytes / 1024).toFixed(1)} KB`);
}

main().catch((err) => {
  console.error('[FATAL]', err);
  process.exit(1);
});
