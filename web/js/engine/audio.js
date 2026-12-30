// KOHPITIAM — Multi-OST Procedural Web Audio Soundtrack Engine (17 Distinct Tracks!)
// Features: Polyphonic Rhodes/Pad Chords, Filtered Synth Leads, Groovy Basslines, Synthesized Drum Kit,
// Per-Phase OSTs, Per-Cutscene Mood OSTs, Per-Minigame OSTs, and 6 Signature Gaming YouTuber BGMs!

const N = {
  _: 0,
  C2: 65.41, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, Fs2: 92.5, G2: 98.0, Ab2: 103.83, A2: 110.0, Bb2: 116.54, B2: 123.47,
  C3: 130.81, Cs3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.0, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, Cs4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Cs5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51
};

export const TRACK_LIBRARY = {
  // 1. HOME / TITLE SCREEN — Nostalgic Golden Dawn Kopitiam Ballad
  title: {
    name: 'Fajar di Pecinan',
    stepMs: 260,
    leadType: 'triangle', leadVol: 0.036, leadCut: 2400,
    bassType: 'sine', bassVol: 0.042,
    padVol: 0.018, drumStyle: 'soft_shaker',
    lead: [
      N.D5, N._, N.B4, N.A4, N.G4, N._, N.A4, N.B4,
      N.D5, N._, N.E5, N.D5, N.B4, N._, N._, N._,
      N.E5, N._, N.D5, N.B4, N.C5, N._, N.B4, N.A4,
      N.G4, N.A4, N.B4, N._, N.G4, N._, N._, N._
    ],
    bass: [
      N.G2, N._, N.D3, N._, N.E2, N._, N.B2, N._,
      N.C3, N._, N.G2, N._, N.D3, N._, N.A2, N._,
      N.E2, N._, N.B2, N._, N.C3, N._, N.G2, N._,
      N.A2, N._, N.D3, N._, N.G2, N._, N.D3, N._
    ],
    chords: {
      0: [N.G3, N.B3, N.D4], 8: [N.C4, N.E4, N.G4], 16: [N.E3, N.G3, N.B3], 24: [N.A3, N.C4, N.E4], 28: [N.G3, N.B3, N.D4]
    }
  },

  // 2. PREP PHASE — Cozy Big Ambitions × Stardew Jazz-Bossa Management Groove
  prep: {
    name: 'Buku Kas & Kopi Pagi',
    stepMs: 225,
    leadType: 'triangle', leadVol: 0.032, leadCut: 2200,
    bassType: 'triangle', bassVol: 0.042,
    padVol: 0.016, drumStyle: 'bossa',
    lead: [
      N.E5, N._, N.D5, N.C5, N._, N.A4, N.C5, N._,
      N.D5, N._, N.B4, N.G4, N._, N._, N.A4, N.B4,
      N.C5, N._, N.E5, N.G5, N._, N.E5, N.D5, N.C5,
      N.D5, N._, N.C5, N.A4, N.G4, N._, N._, N._
    ],
    bass: [
      N.C3, N._, N.G2, N.C3, N.A2, N._, N.E2, N.A2,
      N.F2, N._, N.C3, N.F2, N.G2, N._, N.D3, N.G2,
      N.C3, N._, N.G2, N.C3, N.E2, N._, N.B2, N.E2,
      N.D2, N._, N.A2, N.D3, N.G2, N._, N.D3, N._
    ],
    chords: {
      0: [N.C4, N.E4, N.G4, N.B4], 8: [N.F3, N.A3, N.C4, N.E4], 16: [N.A3, N.C4, N.E4, N.G4], 24: [N.D3, N.F3, N.A3, N.C4]
    }
  },

  // 3. OPERATIONS — Upbeat Lively Daytime Kopitiam Swing
  ops: {
    name: 'Kopitiam Berdenyut',
    stepMs: 185,
    leadType: 'triangle', leadVol: 0.036, leadCut: 2800,
    bassType: 'triangle', bassVol: 0.044,
    padVol: 0.015, drumStyle: 'cafe_swing',
    lead: [
      N.G4, N.B4, N.D5, N._, N.E5, N.D5, N.B4, N._,
      N.C5, N.E5, N.G5, N._, N.E5, N._, N.D5, N._,
      N.A4, N.C5, N.E5, N._, N.D5, N.C5, N.B4, N.A4,
      N.G4, N.A4, N.B4, N.D5, N.G5, N._, N._, N._
    ],
    bass: [
      N.G2, N._, N.D3, N.G2, N.B2, N._, N.D3, N.B2,
      N.C3, N._, N.G2, N.C3, N.D3, N._, N.A2, N.D3,
      N.A2, N._, N.E3, N.A2, N.D3, N._, N.Fs3, N.D3,
      N.G2, N._, N.B2, N.D3, N.G2, N._, N.D3, N._
    ],
    chords: {
      0: [N.G3, N.B3, N.D4], 8: [N.C4, N.E4, N.G4], 16: [N.A3, N.C4, N.E4], 24: [N.D4, N.Fs4, N.A4]
    }
  },

  // 4. OPERATIONS RUSH HOUR — High-Energy Fever Hustle!
  ops_rush: {
    name: 'Jam Sibuk Fever!',
    stepMs: 145,
    leadType: 'sawtooth', leadVol: 0.028, leadCut: 2100,
    bassType: 'square', bassVol: 0.032,
    padVol: 0.014, drumStyle: 'action_pop',
    lead: [
      N.A4, N.C5, N.E5, N.A5, N.G5, N.E5, N.D5, N.C5,
      N.D5, N.F5, N.A5, N.G5, N.E5, N._, N.C5, N._,
      N.F5, N.E5, N.D5, N.C5, N.B4, N.D5, N.G5, N.F5,
      N.E5, N.G5, N.A5, N._, N.E5, N._, N._, N._
    ],
    bass: [
      N.A2, N.A2, N.E3, N.A2, N.G2, N.G2, N.D3, N.G2,
      N.F2, N.F2, N.C3, N.F2, N.E2, N.E2, N.B2, N.E2,
      N.D2, N.D2, N.A2, N.D2, N.G2, N.G2, N.D3, N.G2,
      N.A2, N.C3, N.E3, N.G3, N.A2, N._, N.E2, N._
    ],
    chords: {
      0: [N.A3, N.C4, N.E4], 8: [N.F3, N.A3, N.C4], 16: [N.D3, N.F3, N.A3], 24: [N.E3, N.G3, N.B3]
    }
  },

  // 5. CUTSCENE WARM / EMOTIONAL — A Space for the Unbound Nostalgic Piano Ballad
  cutscene_warm: {
    name: 'Kenangan 1998',
    stepMs: 310,
    leadType: 'sine', leadVol: 0.04, leadCut: 2000,
    bassType: 'sine', bassVol: 0.038,
    padVol: 0.022, drumStyle: 'none',
    lead: [
      N.E5, N._, N.B4, N._, N.C5, N.D5, N.E5, N._,
      N.G5, N._, N.Fs5, N._, N.D5, N._, N._, N._,
      N.C5, N._, N.B4, N.A4, N.B4, N._, N.G4, N._,
      N.A4, N._, N.B4, N.C5, N.B4, N._, N._, N._
    ],
    bass: [
      N.C3, N._, N._, N._, N.G2, N._, N._, N._,
      N.D3, N._, N._, N._, N.B2, N._, N._, N._,
      N.A2, N._, N._, N._, N.E2, N._, N._, N._,
      N.F2, N._, N.G2, N._, N.C3, N._, N._, N._
    ],
    chords: {
      0: [N.C4, N.E4, N.G4], 8: [N.G3, N.B3, N.D4], 16: [N.A3, N.C4, N.E4], 24: [N.F3, N.A3, N.C4]
    }
  },

  // 6. CUTSCENE TENSION / RIVAL — Dramatic Minor Anime Suspense
  cutscene_tension: {
    name: 'Bayangan Neon & Krisis',
    stepMs: 195,
    leadType: 'sawtooth', leadVol: 0.025, leadCut: 1500,
    bassType: 'sawtooth', bassVol: 0.036,
    padVol: 0.018, drumStyle: 'tension_pulse',
    lead: [
      N.D5, N._, N.F5, N.E5, N.D5, N._, N.Cs5, N._,
      N.D5, N._, N.A4, N._, N.Bb4, N.A4, N.G4, N._,
      N.F4, N._, N.A4, N.G4, N.F4, N._, N.E4, N._,
      N.A4, N._, N.Cs5, N._, N.D5, N._, N._, N._
    ],
    bass: [
      N.D2, N._, N.D2, N.D2, N.D2, N._, N.A2, N._,
      N.Bb2, N._, N.Bb2, N.Bb2, N.G2, N._, N.A2, N._,
      N.F2, N._, N.F2, N.F2, N.G2, N._, N.A2, N._,
      N.A2, N._, N.Cs3, N._, N.D2, N._, N._, N._
    ],
    chords: {
      0: [N.D3, N.F3, N.A3], 8: [N.Bb3, N.D4, N.F4], 16: [N.G3, N.Bb3, N.D4], 24: [N.A3, N.Cs4, N.E4]
    }
  },

  // 7. CUTSCENE COURTROOM — Ace Attorney Bank Evaluation Tension!
  cutscene_court: {
    name: 'Sidang Meja Bank',
    stepMs: 165,
    leadType: 'square', leadVol: 0.024, leadCut: 1900,
    bassType: 'sawtooth', bassVol: 0.035,
    padVol: 0.016, drumStyle: 'court_drive',
    lead: [
      N.E5, N.B4, N.E5, N.Fs5, N.G5, N._, N.Fs5, N.E5,
      N.D5, N.A4, N.D5, N.E5, N.Fs5, N._, N.D5, N._,
      N.C5, N.G4, N.C5, N.D5, N.E5, N._, N.D5, N.C5,
      N.B4, N._, N.Eb5, N.Fs5, N.B5, N._, N._, N._
    ],
    bass: [
      N.E2, N.E3, N.E2, N.E3, N.E2, N.E3, N.G2, N.B2,
      N.D2, N.D3, N.D2, N.D3, N.D2, N.D3, N.Fs2, N.A2,
      N.C2, N.C3, N.C2, N.C3, N.C2, N.C3, N.E2, N.G2,
      N.B2, N.B2, N.Fs2, N.B2, N.E2, N._, N.B2, N._
    ],
    chords: {
      0: [N.E3, N.G3, N.B3], 8: [N.D3, N.Fs3, N.A3], 16: [N.C3, N.E3, N.G3], 24: [N.B3, N.Eb4, N.Fs4]
    }
  },

  // 8. MINIGAME ACTION — Shonen Street Chase & Reflex Beat (Day 1, 2, 4, 5)
  mg_action: {
    name: 'Aksi Lapangan!',
    stepMs: 138,
    leadType: 'square', leadVol: 0.028, leadCut: 2500,
    bassType: 'sawtooth', bassVol: 0.036,
    padVol: 0.012, drumStyle: 'arcade_fast',
    lead: [
      N.E5, N._, N.G5, N.A5, N.B5, N._, N.A5, N.G5,
      N.Fs5, N.G5, N.A5, N._, N.D5, N._, N._, N._,
      N.E5, N._, N.G5, N.B5, N.C6, N._, N.B5, N.A5,
      N.G5, N.Fs5, N.E5, N.D5, N.E5, N._, N._, N._
    ],
    bass: [
      N.E2, N.E2, N.B2, N.E2, N.G2, N.G2, N.D3, N.G2,
      N.D2, N.D2, N.A2, N.D2, N.Fs2, N.Fs2, N.A2, N.D2,
      N.C2, N.C2, N.G2, N.C2, N.A2, N.A2, N.E3, N.A2,
      N.B2, N.B2, N.Fs2, N.B2, N.E2, N._, N.B2, N._
    ],
    chords: {
      0: [N.E3, N.G3, N.B3], 8: [N.D3, N.Fs3, N.A3], 16: [N.C3, N.E3, N.G3], 24: [N.B3, N.Eb4, N.Fs4]
    }
  },

  // 9. MINIGAME DEBATE / AUDIT — Ace Attorney Cross-Examination! (Day 3, 6, 7, Fake QRIS)
  mg_debate: {
    name: 'Objection! Audit Data!',
    stepMs: 148,
    leadType: 'sawtooth', leadVol: 0.028, leadCut: 2300,
    bassType: 'square', bassVol: 0.034,
    padVol: 0.014, drumStyle: 'court_drive',
    lead: [
      N.C5, N.Eb5, N.G5, N._, N.F5, N.Eb5, N.D5, N.C5,
      N.Bb4, N.D5, N.F5, N._, N.Eb5, N.D5, N.C5, N._,
      N.Ab4, N.C5, N.Eb5, N.G5, N.F5, N._, N.Eb5, N.D5,
      N.G5, N._, N.F5, N.Eb5, N.D5, N._, N.G4, N._
    ],
    bass: [
      N.C2, N.C3, N.C2, N.C3, N.C2, N.C3, N.G2, N.C3,
      N.Bb2, N.Bb2, N.F2, N.Bb2, N.Bb2, N.Bb2, N.F2, N.Bb2,
      N.Ab2, N.Ab2, N.Eb2, N.Ab2, N.F2, N.F2, N.C3, N.F2,
      N.G2, N.G2, N.D3, N.G2, N.G2, N.B2, N.D3, N.G2
    ],
    chords: {
      0: [N.C4, N.Eb4, N.G4], 8: [N.Bb3, N.D4, N.F4], 16: [N.Ab3, N.C4, N.Eb4], 24: [N.G3, N.B3, N.D4]
    }
  },

  // 10. MINIGAME ENDLESS CRISIS — High-Adrenaline Emergency Synth! (Espresso, BPOM, Blackout, Viral)
  mg_crisis: {
    name: 'Krisis Endless Darurat!',
    stepMs: 130,
    leadType: 'sawtooth', leadVol: 0.03, leadCut: 2800,
    bassType: 'sawtooth', bassVol: 0.038,
    padVol: 0.014, drumStyle: 'trap_hype',
    lead: [
      N.A5, N._, N.E5, N.A5, N.Bb5, N._, N.A5, N.G5,
      N.F5, N.E5, N.D5, N.E5, N.F5, N._, N.E5, N._,
      N.A5, N._, N.C6, N.A5, N.G5, N._, N.F5, N.E5,
      N.D5, N.F5, N.E5, N.Cs5, N.A4, N._, N._, N._
    ],
    bass: [
      N.A2, N.A2, N.A2, N.E2, N.A2, N.A2, N.G2, N.E2,
      N.F2, N.F2, N.F2, N.C3, N.D2, N.D2, N.E2, N.E2,
      N.A2, N.A2, N.C3, N.A2, N.G2, N.G2, N.F2, N.E2,
      N.D2, N.D2, N.E2, N.E2, N.A2, N._, N.E2, N._
    ],
    chords: {
      0: [N.A3, N.C4, N.E4], 8: [N.F3, N.A3, N.C4], 16: [N.A3, N.C4, N.E4], 24: [N.D3, N.F3, N.A3]
    }
  },

  // 11. EOD REPORT & GAME OVER — Mellow Late-Night Lo-Fi Piano
  report: {
    name: 'Tutup Buku Malam',
    stepMs: 280,
    leadType: 'sine', leadVol: 0.036, leadCut: 1800,
    bassType: 'sine', bassVol: 0.04,
    padVol: 0.02, drumStyle: 'lofi_chill',
    lead: [
      N.G4, N._, N.B4, N.D5, N.Fs5, N._, N.E5, N._,
      N.D5, N._, N.B4, N.A4, N.G4, N._, N._, N._,
      N.E4, N._, N.G4, N.B4, N.D5, N._, N.C5, N._,
      N.B4, N._, N.A4, N.G4, N.A4, N._, N._, N._
    ],
    bass: [
      N.G2, N._, N._, N.D3, N.E2, N._, N._, N.B2,
      N.C3, N._, N._, N.G2, N.D3, N._, N._, N.A2,
      N.E2, N._, N._, N.B2, N.A2, N._, N._, N.E3,
      N.D3, N._, N._, N.A2, N.G2, N._, N._, N._
    ],
    chords: {
      0: [N.G3, N.B3, N.D4, N.Fs4], 8: [N.C4, N.E4, N.G4, N.B4], 16: [N.E3, N.G3, N.B3, N.D4], 24: [N.D3, N.Fs3, N.A3, N.C4]
    }
  },

  // ============================================================
  // 6 SIGNATURE GAMING YOUTUBER / STREAMER BACKSOUNDS!
  // ============================================================

  // 12. WINDAH BASUDARA — Energetic Retro PS1 / Nintendo Adventure Chiptune! (148 BPM)
  vip_windah: {
    name: 'Windah — Retro PS1 Adventure',
    stepMs: 136,
    leadType: 'square', leadVol: 0.03, leadCut: 3000,
    bassType: 'triangle', bassVol: 0.044,
    padVol: 0.012, drumStyle: 'arcade_fast',
    lead: [
      N.C5, N.E5, N.G5, N._, N.C6, N._, N.G5, N.E5,
      N.F5, N.A5, N.G5, N.F5, N.E5, N._, N.C5, N._,
      N.D5, N.F5, N.A5, N._, N.B5, N.A5, N.G5, N.F5,
      N.E5, N.G5, N.C6, N._, N.D6, N._, N.C6, N._
    ],
    bass: [
      N.C3, N.G2, N.C3, N.G2, N.E3, N.C3, N.G2, N.C3,
      N.F2, N.C3, N.F2, N.C3, N.C3, N.G2, N.C3, N.G2,
      N.D3, N.A2, N.D3, N.A2, N.G2, N.D3, N.G2, N.D3,
      N.C3, N.E3, N.G3, N.E3, N.G2, N.B2, N.C3, N._
    ],
    chords: {
      0: [N.C4, N.E4, N.G4], 8: [N.F4, N.A4, N.C5], 16: [N.D4, N.F4, N.A4], 24: [N.G3, N.B3, N.D4]
    }
  },

  // 13. MIAWAUG — Cheerful Wholesome Cozy Indie Bell-Pop! (122 BPM)
  vip_miawaug: {
    name: 'MiawAug — Cozy Indie Pop',
    stepMs: 168,
    leadType: 'triangle', leadVol: 0.04, leadCut: 3200,
    bassType: 'sine', bassVol: 0.044,
    padVol: 0.018, drumStyle: 'bossa',
    lead: [
      N.A5, N._, N.Fs5, N.D5, N.E5, N.Fs5, N.A5, N._,
      N.B5, N._, N.A5, N.Fs5, N.E5, N._, N._, N._,
      N.G5, N._, N.Fs5, N.E5, N.D5, N.E5, N.Fs5, N.A5,
      N.E5, N._, N.Fs5, N.E5, N.D5, N._, N._, N._
    ],
    bass: [
      N.D3, N._, N.A2, N.D3, N.B2, N._, N.Fs2, N.B2,
      N.G2, N._, N.D3, N.G2, N.A2, N._, N.E3, N.A2,
      N.G2, N._, N.D3, N.G2, N.Fs2, N._, N.B2, N.Fs2,
      N.E2, N._, N.A2, N.E3, N.D3, N._, N.A2, N._
    ],
    chords: {
      0: [N.D4, N.Fs4, N.A4], 8: [N.G3, N.B3, N.D4], 16: [N.G3, N.B3, N.D4], 24: [N.A3, N.Cs4, N.E4]
    }
  },

  // 14. DEANKT — Chill Balatentara Lo-Fi Esports Boom-Bap Podcast! (96 BPM)
  vip_deankt: {
    name: 'DeanKT — Lo-Fi Podcast Groove',
    stepMs: 210,
    leadType: 'sine', leadVol: 0.036, leadCut: 1600,
    bassType: 'triangle', bassVol: 0.048,
    padVol: 0.022, drumStyle: 'lofi_chill',
    lead: [
      N.G4, N._, N.Bb4, N.C5, N._, N.D5, N.C5, N.Bb4,
      N.G4, N._, N.F4, N._, N.G4, N._, N._, N._,
      N.Bb4, N._, N.D5, N.F5, N._, N.Eb5, N.D5, N.C5,
      N.Bb4, N._, N.A4, N._, N.G4, N._, N._, N._
    ],
    bass: [
      N.G2, N._, N._, N.G2, N.F2, N._, N._, N.F2,
      N.Eb2, N._, N._, N.Eb2, N.D2, N._, N.F2, N._,
      N.G2, N._, N._, N.G2, N.C3, N._, N._, N.C3,
      N.D3, N._, N.C3, N.A2, N.G2, N._, N._, N._
    ],
    chords: {
      0: [N.G3, N.Bb3, N.D4, N.F4], 8: [N.Eb3, N.G3, N.Bb3, N.D4], 16: [N.C4, N.Eb4, N.G4, N.Bb4], 24: [N.D3, N.F3, N.A3, N.C4]
    }
  },

  // 15. LUTHFI HALIMAWAN — Quirky Shibuya-Kei / Anime Unboxing Vlog Funk! (128 BPM)
  vip_luthfi: {
    name: 'Luthfi — Shibuya-Kei Vlog Funk',
    stepMs: 158,
    leadType: 'triangle', leadVol: 0.036, leadCut: 2900,
    bassType: 'sawtooth', bassVol: 0.035,
    padVol: 0.016, drumStyle: 'cafe_swing',
    lead: [
      N.E5, N.G5, N._, N.A5, N._, N.G5, N.E5, N.D5,
      N.C5, N._, N.E5, N.G5, N.A5, N._, N._, N._,
      N.B5, N.A5, N.G5, N.E5, N.Fs5, N._, N.D5, N.E5,
      N.G5, N._, N.A5, N.B5, N.E5, N._, N._, N._
    ],
    bass: [
      N.A2, N._, N.A2, N.C3, N.E3, N._, N.D3, N.C3,
      N.F2, N._, N.F2, N.A2, N.C3, N._, N.B2, N.A2,
      N.D3, N._, N.D3, N.Fs3, N.G2, N._, N.G2, N.B2,
      N.E2, N.G2, N.B2, N.D3, N.E3, N._, N._, N._
    ],
    chords: {
      0: [N.A3, N.C4, N.E4, N.G4], 8: [N.F3, N.A3, N.C4, N.E4], 16: [N.D4, N.Fs4, N.A4, N.C5], 24: [N.E3, N.G3, N.B3, N.D4]
    }
  },

  // 16. TARA ARTS — Driving Retro PS1 Arcade Synth-Rock! (136 BPM)
  vip_tara: {
    name: 'Tara Arts — Retro Arcade Rock',
    stepMs: 146,
    leadType: 'sawtooth', leadVol: 0.028, leadCut: 2500,
    bassType: 'sawtooth', bassVol: 0.036,
    padVol: 0.014, drumStyle: 'arcade_fast',
    lead: [
      N.D5, N._, N.F5, N.G5, N.A5, N._, N.G5, N.F5,
      N.C5, N._, N.E5, N.F5, N.G5, N._, N._, N._,
      N.Bb4, N._, N.D5, N.F5, N.A5, N._, N.G5, N.F5,
      N.E5, N.F5, N.G5, N.A5, N.D5, N._, N._, N._
    ],
    bass: [
      N.D2, N.D2, N.A2, N.D2, N.D2, N.D2, N.C3, N.A2,
      N.C2, N.C2, N.G2, N.C2, N.C2, N.C2, N.Bb2, N.G2,
      N.Bb2, N.Bb2, N.F2, N.Bb2, N.G2, N.G2, N.D3, N.G2,
      N.A2, N.A2, N.E3, N.A2, N.D2, N._, N.A2, N._
    ],
    chords: {
      0: [N.D3, N.F3, N.A3], 8: [N.C3, N.E3, N.G3], 16: [N.Bb3, N.D4, N.F4], 24: [N.A3, N.Cs4, N.E4]
    }
  },

  // 17. REZA ARAP — Hype Marapthon EDM Trap Synth! (132 BPM)
  vip_arap: {
    name: 'Reza Arap — Marapthon EDM Trap',
    stepMs: 142,
    leadType: 'sawtooth', leadVol: 0.028, leadCut: 3100,
    bassType: 'sine', bassVol: 0.056,
    padVol: 0.016, drumStyle: 'trap_hype',
    lead: [
      N.E5, N._, N.E5, N.G5, N.B5, N._, N.G5, N._,
      N.Fs5, N._, N.E5, N.D5, N.E5, N._, N._, N._,
      N.C6, N._, N.B5, N.A5, N.G5, N._, N.Fs5, N.E5,
      N.B5, N._, N.A5, N.G5, N.E5, N._, N._, N._
    ],
    bass: [
      N.E2, N._, N._, N.E2, N._, N._, N.E2, N._,
      N.C2, N._, N._, N.C2, N._, N._, N.D2, N._,
      N.C2, N._, N._, N.C2, N._, N._, N.B2, N._,
      N.E2, N._, N.E2, N._, N.E2, N._, N._, N._
    ],
    chords: {
      0: [N.E3, N.G3, N.B3], 8: [N.C3, N.E3, N.G3], 16: [N.A3, N.C4, N.E4], 24: [N.B3, N.D4, N.Fs4]
    }
  }
};

export const TRACK_AUDIO_FILES = {
  vip_windah: './assets/audio/Windah Basudara.mp3',
  vip_miawaug: './assets/audio/Miawaug.mp3',
  vip_luthfi: './assets/audio/Luthfi Halimawan.mp3',
  vip_tara: './assets/audio/Tara Arts.mp3',
  vip_arap: './assets/audio/Reza Arap.mp3'
  // vip_deankt sengaja tanpa MP3 khusus -> otomatis memakai procedural Lo-Fi Podcast Groove
};

const FILE_BGM_TARGET_VOL = 0.42;

const COIN_PITCH_LADDER = [1.0, 1.0595, 1.1225, 1.1892, 1.2599, 1.3348, 1.4142, 1.4983];
const COMBO_SCALE = [
  N.C5, N.D5, N.E5, N.G5, N.A5,
  N.C6, N.D6, N.E6, 1567.98, 1760.0
];

function safeSetParam(param, value, atTime) {
  if (!param) return;
  if (typeof param.setValueAtTime === 'function') {
    param.setValueAtTime(value, atTime);
  } else {
    param.value = value;
  }
}

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.muted = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.currentTrack = 'title';
    this.crossfadeSec = 0.55;
    this.activeDeck = null;
    this.fadingDecks = [];
    this.graph = null;
    this._coinStreak = 0;
    this._lastCoinAt = -99;
    this._lastHeartbeatAt = -99;
    this._lastSfxPitch = 1;
    this._unlockBound = false;
    this.bindAutoUnlock();
  }

  bindAutoUnlock() {
    if (this._unlockBound || typeof window === 'undefined' || !window.addEventListener) return;
    this._unlockBound = true;
    const unlock = () => {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (this.activeDeck?.isFileDeck && this.activeDeck.audioEl) {
        if (this.activeDeck.audioEl.paused && typeof this.activeDeck.audioEl.play === 'function') {
          this.activeDeck.audioEl.play().catch(() => {});
        }
        return;
      }
      if (ctx && (!this.activeDeck || !this.activeDeck.dryGain) && this.currentTrack) {
        this.playTrack(this.currentTrack, true, { fadeSec: 0.14 });
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  initAudioGraph(ctx) {
    if (!ctx) return null;
    if (this.graph && this.graph.ctx === ctx) return this.graph;

    const now = ctx.currentTime || 0;
    const masterGain = ctx.createGain();
    safeSetParam(masterGain.gain, 0.92, now);
    masterGain.connect(ctx.destination);

    // Master dynamics compressor (smooth glue & clipping guard when chords + drums + VIP SFX stack)
    let masterHead = masterGain;
    let compressor = null;
    if (typeof ctx.createDynamicsCompressor === 'function') {
      compressor = ctx.createDynamicsCompressor();
      safeSetParam(compressor.threshold, -16, now);
      safeSetParam(compressor.knee, 18, now);
      safeSetParam(compressor.ratio, 4, now);
      safeSetParam(compressor.attack, 0.008, now);
      safeSetParam(compressor.release, 0.16, now);
      compressor.connect(masterGain);
      masterHead = compressor;
    }

    // Master warmth filters: gentle low-shelf body (+2.4 dB @ 220 Hz) + silk high-frequency smoothing (11.5 kHz)
    let warmthShelf = null;
    let warmthLowpass = null;
    if (typeof ctx.createBiquadFilter === 'function') {
      warmthLowpass = ctx.createBiquadFilter();
      warmthLowpass.type = 'lowpass';
      safeSetParam(warmthLowpass.frequency, 11500, now);
      safeSetParam(warmthLowpass.Q, 0.55, now);
      warmthLowpass.connect(masterHead);

      warmthShelf = ctx.createBiquadFilter();
      warmthShelf.type = 'lowshelf';
      safeSetParam(warmthShelf.frequency, 220, now);
      safeSetParam(warmthShelf.gain, 2.4, now);
      warmthShelf.connect(warmthLowpass);

      masterHead = warmthShelf;
    }

    const bgmBus = ctx.createGain();
    safeSetParam(bgmBus.gain, 0.92, now);
    bgmBus.connect(masterHead);

    const sfxBus = ctx.createGain();
    safeSetParam(sfxBus.gain, 1.0, now);
    sfxBus.connect(masterHead);

    // Subtle dual-tap damped delay / warm room reverb send (kept clean & strictly <0.30 feedback)
    let wetSend = null;
    let wetReturn = null;
    let delayA = null;
    let delayB = null;
    if (typeof ctx.createDelay === 'function') {
      wetSend = ctx.createGain();
      safeSetParam(wetSend.gain, 1.0, now);

      wetReturn = ctx.createGain();
      safeSetParam(wetReturn.gain, 0.18, now);
      wetReturn.connect(masterHead);

      const buildTap = (delaySec, fbAmt, dampHz) => {
        const dNode = ctx.createDelay(1.0);
        safeSetParam(dNode.delayTime, delaySec, now);
        const fbGain = ctx.createGain();
        safeSetParam(fbGain.gain, fbAmt, now);
        wetSend.connect(dNode);
        if (typeof ctx.createBiquadFilter === 'function') {
          const damp = ctx.createBiquadFilter();
          damp.type = 'lowpass';
          safeSetParam(damp.frequency, dampHz, now);
          dNode.connect(damp);
          damp.connect(fbGain);
          damp.connect(wetReturn);
        } else {
          dNode.connect(fbGain);
          dNode.connect(wetReturn);
        }
        fbGain.connect(dNode);
        return dNode;
      };

      delayA = buildTap(0.135, 0.22, 2600);
      delayB = buildTap(0.245, 0.26, 1750);
    }

    this.graph = {
      ctx,
      masterGain,
      compressor,
      warmthShelf,
      warmthLowpass,
      bgmBus,
      sfxBus,
      wetSend,
      wetReturn,
      delayA,
      delayB
    };
    return this.graph;
  }

  getPipelineInfo() {
    const g = this.graph;
    return {
      initialized: Boolean(g),
      hasCompressor: Boolean(g?.compressor),
      hasWarmthFilter: Boolean(g?.warmthShelf && g?.warmthLowpass),
      hasDelayReverb: Boolean(g?.wetSend && g?.delayA && g?.delayB),
      currentTrack: this.currentTrack,
      activeDeckId: this.activeDeck?.id || null,
      fadingDeckCount: this.fadingDecks.length,
      crossfadeSec: this.crossfadeSec
    };
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (!this.ctx) return null;
    if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      this.ctx.resume().catch(() => {});
    }
    this.initAudioGraph(this.ctx);
    return this.ctx;
  }

  getNoiseBuffer(ctx) {
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
    return buf;
  }

  toggleMute() {
    this.muted = !this.muted;
    const g = this.graph;
    if (g?.masterGain && this.ctx) {
      const now = this.ctx.currentTime || 0;
      const p = g.masterGain.gain;
      if (typeof p.cancelScheduledValues === 'function') p.cancelScheduledValues(now);
      safeSetParam(p, typeof p.value === 'number' ? Math.max(0.0001, p.value) : 0.92, now);
      if (typeof p.linearRampToValueAtTime === 'function') {
        p.linearRampToValueAtTime(this.muted ? 0.0001 : 0.92, now + 0.05);
      } else {
        p.value = this.muted ? 0.0001 : 0.92;
      }
    }
    if (this.muted) {
      this.stopBgm();
    } else {
      this.playTrack(this.currentTrack || 'title', true, { fadeSec: 0.16 });
    }
    this.updateAudioBadge();
    return this.muted;
  }

  playTone(freq, duration = 0.1, type = 'triangle', volume = 0.12, delay = 0, cutoff = 0, opts = null) {
    const ctx = this.ensureContext();
    if (!ctx || !freq || freq <= 0) return;
    const g = this.graph;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    if (cutoff > 0 && typeof ctx.createBiquadFilter === 'function') {
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(cutoff, now);
      osc.connect(flt);
      flt.connect(gain);
    } else {
      osc.connect(gain);
    }

    const targetNode = opts?.targetNode || g?.sfxBus || ctx.destination;
    gain.connect(targetNode);

    // Optional subtle wet delay/reverb send for melodic SFX (BGM melodies tap via deck.wetTap)
    const wetAmt = opts?.wet || 0;
    if (wetAmt > 0 && g?.wetSend && !opts?.targetNode) {
      const sendGain = ctx.createGain();
      safeSetParam(sendGain.gain, wetAmt, now);
      gain.connect(sendGain);
      sendGain.connect(g.wetSend);
    }

    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  playKick(volume = 0.08, targetNode = null) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const g = this.graph;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(138, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(targetNode || g?.sfxBus || ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playNoiseDrum(duration = 0.06, highpass = 1800, volume = 0.03, targetNode = null) {
    const ctx = this.ensureContext();
    if (!ctx || typeof ctx.createBufferSource !== 'function') return;
    const g = this.graph;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const flt = ctx.createBiquadFilter();
    flt.type = 'highpass';
    flt.frequency.setValueAtTime(highpass, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(flt);
    flt.connect(gain);
    gain.connect(targetNode || g?.sfxBus || ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playDrumStep(style, step, targetNode = null) {
    const s = step % 8;
    if (style === 'none') return;
    if (style === 'soft_shaker') {
      if (s % 2 === 0) this.playNoiseDrum(0.035, 5500, 0.011, targetNode);
    } else if (style === 'bossa') {
      if (s === 0 || s === 3 || s === 6) this.playKick(0.045, targetNode);
      if (s === 2 || s === 5) this.playNoiseDrum(0.04, 3200, 0.014, targetNode);
      if (s % 2 === 1) this.playNoiseDrum(0.025, 6500, 0.009, targetNode);
    } else if (style === 'cafe_swing') {
      if (s === 0 || s === 4) this.playKick(0.052, targetNode);
      if (s === 2 || s === 6) this.playNoiseDrum(0.055, 2200, 0.018, targetNode);
      if (s % 2 === 1) this.playNoiseDrum(0.028, 6000, 0.01, targetNode);
    } else if (style === 'lofi_chill') {
      if (s === 0 || s === 5) this.playKick(0.062, targetNode);
      if (s === 2 || s === 6) this.playNoiseDrum(0.08, 1400, 0.022, targetNode);
      if (s % 2 === 0) this.playNoiseDrum(0.025, 5200, 0.009, targetNode);
    } else if (style === 'tension_pulse') {
      if (s === 0 || s === 4) this.playKick(0.06, targetNode);
      if (s === 6) this.playNoiseDrum(0.07, 1500, 0.018, targetNode);
    } else if (style === 'court_drive') {
      if (s === 0 || s === 3 || s === 4) this.playKick(0.065, targetNode);
      if (s === 2 || s === 6) this.playNoiseDrum(0.075, 1900, 0.024, targetNode);
      this.playNoiseDrum(0.022, 6200, 0.01, targetNode);
    } else if (style === 'action_pop' || style === 'arcade_fast') {
      if (s === 0 || s === 4 || (style === 'arcade_fast' && s === 5)) this.playKick(0.07, targetNode);
      if (s === 2 || s === 6) this.playNoiseDrum(0.075, 1800, 0.026, targetNode);
      if (s % 2 === 1) this.playNoiseDrum(0.024, 6500, 0.012, targetNode);
    } else if (style === 'trap_hype') {
      if (s === 0 || s === 3 || s === 6) this.playKick(0.082, targetNode);
      if (s === 4) this.playNoiseDrum(0.095, 1600, 0.03, targetNode);
      this.playNoiseDrum(0.02, 7200, s % 2 === 0 ? 0.014 : 0.009, targetNode);
    }
  }

  // ---- SFX SUITE (with dynamic pitch variation & warm spatial send) ----
  voiceBlip(basePitch = 420) {
    const jitter = (Math.random() - 0.5) * 45;
    this.playTone(basePitch + jitter, 0.042, 'triangle', 0.045);
  }

  click() {
    const micro = 1 + (Math.random() - 0.5) * 0.04;
    this._lastSfxPitch = micro;
    this.playTone(560 * micro, 0.048, 'triangle', 0.058);
  }

  coin(streakHint = 0) {
    const nowSec = this.ctx ? this.ctx.currentTime : Date.now() / 1000;
    if (nowSec - this._lastCoinAt <= 1.8) {
      this._coinStreak = Math.min(COIN_PITCH_LADDER.length - 1, this._coinStreak + 1);
    } else {
      this._coinStreak = 0;
    }
    this._lastCoinAt = nowSec;

    const ladderIdx = Math.max(
      this._coinStreak,
      Math.max(0, Math.min(COIN_PITCH_LADDER.length - 1, Math.floor(Number(streakHint) || 0)))
    );
    const organic = 1 + (Math.random() - 0.5) * 0.022;
    const mult = COIN_PITCH_LADDER[ladderIdx] * organic;
    this._lastSfxPitch = mult;

    this.playTone(987.77 * mult, 0.075, 'triangle', 0.088, 0, 0, { wet: 0.16 });
    this.playTone(1318.51 * mult, 0.155, 'triangle', 0.09, 0.058, 0, { wet: 0.2 });
    if (ladderIdx >= 3) {
      this.playTone(1975.53 * mult, 0.14, 'sine', 0.046, 0.105, 0, { wet: 0.26 });
    }
  }

  serve(comboHint = 0) {
    const lift = 1 + Math.min(4, Math.max(0, Number(comboHint) || 0)) * 0.028 + (Math.random() - 0.5) * 0.02;
    this._lastSfxPitch = lift;
    this.playTone(523.25 * lift, 0.07, 'triangle', 0.088, 0, 0, { wet: 0.14 });
    this.playTone(659.25 * lift, 0.085, 'triangle', 0.088, 0.058, 0, { wet: 0.16 });
    this.playTone(783.99 * lift, 0.13, 'triangle', 0.09, 0.116, 0, { wet: 0.18 });
  }

  hit() {
    const micro = 1 + (Math.random() - 0.5) * 0.05;
    this.playTone(220 * micro, 0.07, 'sawtooth', 0.088, 0, 1400);
    this.playTone(330 * micro, 0.06, 'square', 0.068, 0.04, 1800);
  }

  error() {
    this.playTone(210, 0.12, 'sawtooth', 0.088, 0, 1100);
    this.playTone(155, 0.16, 'sawtooth', 0.088, 0.1, 900);
  }

  stamp() {
    this.playKick(0.11);
    this.playTone(145, 0.08, 'square', 0.095, 0, 1000);
    this.playTone(95, 0.11, 'triangle', 0.095, 0.04);
  }

  dramatic() {
    this.playTone(196, 0.25, 'sawtooth', 0.08, 0, 1200, { wet: 0.22 });
    this.playTone(185, 0.35, 'sawtooth', 0.08, 0.15, 1100, { wet: 0.26 });
  }

  win() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.playTone(n, 0.19, 'triangle', 0.095, i * 0.085, 0, { wet: 0.22 }));
  }

  lose() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => this.playTone(n, 0.22, 'sawtooth', 0.07, i * 0.12, 1200, { wet: 0.18 }));
  }

  combo(streak = 2) {
    const idx = Math.min(COMBO_SCALE.length - 1, Math.max(0, Math.floor(streak) - 2));
    const micro = 1 + (Math.random() - 0.5) * 0.016;
    const freq = COMBO_SCALE[idx] * micro;
    this._lastSfxPitch = freq / COMBO_SCALE[0];

    const harmonicMult = streak >= 6 ? 1.5 : 1.25;
    this.playTone(freq, 0.095, 'triangle', 0.085, 0, 0, { wet: 0.2 });
    this.playTone(freq * harmonicMult, 0.135, 'sine', 0.072, 0.05, 0, { wet: 0.24 });
    if (streak >= 5) {
      this.playTone(freq * 2.0, 0.16, 'sine', 0.048, 0.095, 0, { wet: 0.3 });
    }
  }

  vip() {
    const notes = [659.25, 783.99, 987.77, 1318.51];
    notes.forEach((n, i) => this.playTone(n, 0.16, 'sine', 0.085, i * 0.065, 0, { wet: 0.26 }));
  }

  purr() {
    this.playTone(190, 0.14, 'triangle', 0.06, 0);
    this.playTone(230, 0.14, 'triangle', 0.055, 0.09);
    this.playTone(540, 0.09, 'sine', 0.05, 0.17, 0, { wet: 0.16 });
  }

  achievement() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((n, i) => this.playTone(n, 0.28, 'triangle', 0.092, i * 0.07, 0, { wet: 0.26 }));
  }

  animeCutIn() {
    this.playTone(220, 0.08, 'sawtooth', 0.1, 0, 1600);
    this.playTone(880, 0.09, 'triangle', 0.1, 0.03, 0, { wet: 0.18 });
    this.playTone(1760, 0.18, 'sine', 0.095, 0.06, 0, { wet: 0.24 });
  }

  animeTwinkle() {
    this.playTone(1567.98, 0.11, 'sine', 0.088, 0, 0, { wet: 0.24 });
    this.playTone(2093.0, 0.24, 'sine', 0.095, 0.07, 0, { wet: 0.28 });
  }

  animeShock() {
    this.playKick(0.11);
    this.playTone(130.81, 0.34, 'sawtooth', 0.092, 0, 1000, { wet: 0.2 });
    this.playTone(138.59, 0.34, 'sawtooth', 0.082, 0.02, 1000, { wet: 0.2 });
    this.playTone(98.0, 0.42, 'triangle', 0.095, 0.05, 0, { wet: 0.22 });
  }

  // ---- CINEMATIC CUTSCENE SFX & SMOOTH BGM DUCKING ----
  duckBgm(targetLevel = 0.36, holdSec = 0.55, releaseSec = 0.45) {
    if (this.muted) return;
    const floor = Math.max(0.08, Math.min(0.92, Number(targetLevel) || 0.36));
    const hold = Math.max(0.08, Number(holdSec) || 0.55);
    const rel = Math.max(0.1, Number(releaseSec) || 0.45);

    if (this.activeDeck?.isFileDeck && this.activeDeck.audioEl) {
      const deck = this.activeDeck;
      const duckedVol = Math.max(0.02, FILE_BGM_TARGET_VOL * floor);
      this._rampFileDeckVolume(deck, duckedVol, 0.08);
      if (deck.duckTimeout) clearTimeout(deck.duckTimeout);
      deck.duckTimeout = setTimeout(() => {
        if (!deck.disposed && deck === this.activeDeck && !this.muted) {
          this._rampFileDeckVolume(deck, FILE_BGM_TARGET_VOL, rel);
        }
      }, Math.round((0.08 + hold) * 1000));
    }

    const ctx = this.ctx;
    const bgmBus = this.graph?.bgmBus;
    if (!ctx || !bgmBus) return;
    const now = ctx.currentTime || 0;
    const param = bgmBus.gain;
    const cur = typeof param.value === 'number' ? Math.max(0.0001, param.value) : 0.92;
    if (typeof param.cancelScheduledValues === 'function') param.cancelScheduledValues(now);
    safeSetParam(param, cur, now);
    if (typeof param.linearRampToValueAtTime === 'function') {
      param.linearRampToValueAtTime(floor, now + 0.08);
      param.linearRampToValueAtTime(floor, now + 0.08 + hold);
      param.linearRampToValueAtTime(0.92, now + 0.08 + hold + rel);
    } else {
      param.value = 0.92;
    }
  }

  cutsceneTransition(type = 'cross_dissolve') {
    if (type === 'slash_wipe') {
      this.playNoiseDrum(0.11, 2400, 0.048);
      this.playTone(620, 0.09, 'triangle', 0.068, 0, 2600, { wet: 0.2 });
      this.playTone(987.77, 0.14, 'sine', 0.055, 0.04, 0, { wet: 0.26 });
    } else if (type === 'dip_to_black') {
      this.duckBgm(0.42, 0.42, 0.38);
      this.playTone(196.0, 0.28, 'sine', 0.058, 0, 900, { wet: 0.28 });
      this.playTone(293.66, 0.34, 'triangle', 0.045, 0.08, 1200, { wet: 0.3 });
    } else {
      // Gentle cross-dissolve nostalgic shimmer
      this.playTone(440.0, 0.22, 'sine', 0.038, 0, 1800, { wet: 0.26 });
      this.playTone(659.25, 0.28, 'sine', 0.034, 0.06, 2000, { wet: 0.28 });
    }
  }

  beatPauseSting(mood = 'dramatic') {
    this.duckBgm(0.32, 0.55, 0.4);
    if (mood === 'warm') {
      this.playTone(523.25, 0.32, 'sine', 0.042, 0, 1800, { wet: 0.3 });
    } else {
      this.playTone(146.83, 0.32, 'triangle', 0.055, 0, 750, { wet: 0.24 });
      this.playTone(220.0, 0.28, 'sine', 0.034, 0.04, 1100, { wet: 0.26 });
    }
  }

  gavelSlam() {
    // Crisp wooden courtroom gavel double-knock for Day 7 Bank Nusantara Hearing!
    this.duckBgm(0.28, 0.65, 0.45);
    const knock = (delaySec, volMul = 1) => {
      this.playTone(155, 0.09, 'triangle', 0.11 * volMul, delaySec, 900, { wet: 0.2 });
      this.playTone(92, 0.13, 'sine', 0.12 * volMul, delaySec, 550, { wet: 0.16 });
      this.playTone(410, 0.045, 'square', 0.05 * volMul, delaySec, 1500);
    };
    this.playKick(0.11);
    knock(0, 1.0);
    knock(0.16, 0.88);
  }

  impactHit() {
    this.duckBgm(0.35, 0.32, 0.32);
    this.playKick(0.12);
    this.playNoiseDrum(0.08, 1600, 0.045);
    this.playTone(185, 0.12, 'sawtooth', 0.082, 0, 1150, { wet: 0.16 });
    this.playTone(293.66, 0.08, 'triangle', 0.068, 0.03, 1800, { wet: 0.18 });
  }

  cgReveal() {
    this.duckBgm(0.5, 0.7, 0.6);
    const notes = [261.63, 329.63, 392.0, 493.88, 587.33];
    notes.forEach((n, i) => {
      this.playTone(n, 0.48, 'sine', 0.048, i * 0.075, 2200, { wet: 0.32 });
    });
  }

  animeVictoryFanfare() {
    // Warm golden shonen victory synth fanfare synced to the hit-freeze impact frame!
    this.duckBgm(0.32, 0.85, 0.55);
    this.playKick(0.12);
    const motif = [
      { f: 523.25, d: 0.14, t: 0.0 },
      { f: 659.25, d: 0.14, t: 0.09 },
      { f: 783.99, d: 0.16, t: 0.18 },
      { f: 1046.5, d: 0.42, t: 0.28 },
      { f: 783.99, d: 0.36, t: 0.28 }
    ];
    motif.forEach((n) => {
      this.playTone(n.f, n.d, 'triangle', 0.088, n.t, 2600, { wet: 0.28 });
    });
    this.playTone(1318.51, 0.38, 'sine', 0.055, 0.32, 0, { wet: 0.32 });
  }

  animeRecordScratch() {
    // Crisp comedy vinyl record-scratch pitch sweep for sudden anime defeat!
    this.duckBgm(0.22, 0.8, 0.5);
    this.playNoiseDrum(0.14, 1800, 0.065);
    this.playTone(740, 0.06, 'sawtooth', 0.085, 0.0, 2200);
    this.playTone(390, 0.07, 'sawtooth', 0.082, 0.05, 1400);
    this.playTone(180, 0.11, 'sawtooth', 0.078, 0.11, 900);
  }

  animeBassDrop() {
    // Dramatic anime despair bass drop + cold minor chord
    this.duckBgm(0.24, 0.9, 0.6);
    this.playKick(0.14);
    this.playTone(98.0, 0.46, 'sine', 0.12, 0.0, 240, { wet: 0.2 });
    this.playTone(65.41, 0.58, 'triangle', 0.1, 0.06, 200, { wet: 0.24 });
    this.playTone(233.08, 0.42, 'sine', 0.045, 0.1, 900, { wet: 0.28 });
    this.playTone(277.18, 0.42, 'sine', 0.04, 0.14, 900, { wet: 0.28 });
  }

  // ---- MINIGAME TACTILE SFX HOOKS (COMBO PITCH, SUCCESS CHIME, BUZZ, HEARTBEAT, WHOOSH) ----
  mgCombo(streak = 1) {
    const s = Math.max(1, Math.min(10, Math.floor(Number(streak) || 1)));
    const idx = Math.min(COMBO_SCALE.length - 1, s - 1);
    const micro = 1 + (Math.random() - 0.5) * 0.015;
    const base = COMBO_SCALE[idx] * micro;
    this._lastSfxPitch = base / COMBO_SCALE[0];

    this.playTone(base, 0.085, 'triangle', 0.088, 0, 0, { wet: 0.18 });
    this.playTone(base * 1.25, 0.125, 'sine', 0.076, 0.045, 0, { wet: 0.22 });
    if (s >= 4) {
      this.playTone(base * 1.5, 0.14, 'sine', 0.058, 0.085, 0, { wet: 0.26 });
    }
    if (s >= 6) {
      this.playTone(base * 2.0, 0.17, 'triangle', 0.046, 0.115, 0, { wet: 0.3 });
    }
  }

  mgSuccess(accent = 1) {
    const lift = 1 + Math.min(4, Math.max(0, (Number(accent) || 1) - 1)) * 0.045;
    this._lastSfxPitch = lift;
    this.playTone(783.99 * lift, 0.08, 'triangle', 0.085, 0, 0, { wet: 0.16 });
    this.playTone(1046.5 * lift, 0.14, 'sine', 0.09, 0.055, 0, { wet: 0.24 });
    this.playTone(1567.98 * lift, 0.16, 'sine', 0.052, 0.105, 0, { wet: 0.28 });
  }

  mgBuzz() {
    this._lastSfxPitch = 0.72;
    this.playTone(172, 0.1, 'square', 0.078, 0, 820);
    this.playTone(126, 0.15, 'sawtooth', 0.085, 0.075, 680);
  }

  mgHeartbeat(urgency = 0.6) {
    if (this.muted) return false;
    const nowSec = this.ctx ? this.ctx.currentTime : Date.now() / 1000;
    const u = Math.max(0, Math.min(1, Number(urgency) || 0.5));
    const minInterval = 0.68 - u * 0.24; // Faster beat as timer approaches 0 (0.68s -> 0.44s)
    if (nowSec - this._lastHeartbeatAt < minInterval) return false;
    this._lastHeartbeatAt = nowSec;
    const vol = 0.075 + u * 0.05;
    this.playTone(74, 0.09, 'sine', vol, 0, 220);
    this.playTone(62, 0.12, 'sine', vol * 0.85, 0.145, 200);
    return true;
  }

  mgWhoosh(direction = 1) {
    if (this.muted) return;
    const dir = Number(direction) >= 0 ? 1 : -1;
    this.playNoiseDrum(0.11, dir > 0 ? 1400 : 950, 0.042);
    const startF = dir > 0 ? 320 : 620;
    const endF = dir > 0 ? 680 : 280;
    this.playTone(startF, 0.07, 'triangle', 0.055, 0, 1800, { wet: 0.16 });
    this.playTone(endF, 0.09, 'sine', 0.05, 0.045, 2200, { wet: 0.2 });
  }

  // ---- DUAL-DECK CROSSFADE MULTI-OST TRACK PLAYER ----
  getCurrentTrackName() {
    return TRACK_LIBRARY[this.currentTrack]?.name || 'Fajar di Pecinan';
  }

  _rampFileDeckVolume(deck, targetVol, durationSec) {
    if (!deck || deck.disposed || !deck.audioEl) return;
    if (deck.volTimer) {
      clearInterval(deck.volTimer);
      deck.volTimer = null;
    }
    const clampedTarget = Math.max(0, Math.min(1, Number(targetVol) || 0));
    const durMs = Math.max(30, Math.round((Number(durationSec) || 0.1) * 1000));
    const startVol = typeof deck.audioEl.volume === 'number' ? deck.audioEl.volume : clampedTarget;
    if (Math.abs(clampedTarget - startVol) < 0.005) {
      deck.audioEl.volume = clampedTarget;
      return;
    }
    const startAt = Date.now();
    deck.volTimer = setInterval(() => {
      if (deck.disposed || !deck.audioEl) {
        clearInterval(deck.volTimer);
        deck.volTimer = null;
        return;
      }
      const p = Math.min(1, (Date.now() - startAt) / durMs);
      deck.audioEl.volume = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * p));
      if (p >= 1) {
        clearInterval(deck.volTimer);
        deck.volTimer = null;
      }
    }, 25);
  }

  _disposeDeck(deck) {
    if (!deck || deck.disposed) return;
    deck.disposed = true;
    if (deck.timer) {
      clearInterval(deck.timer);
      deck.timer = null;
    }
    if (deck.volTimer) {
      clearInterval(deck.volTimer);
      deck.volTimer = null;
    }
    if (deck.duckTimeout) {
      clearTimeout(deck.duckTimeout);
      deck.duckTimeout = null;
    }
    if (deck.fadeTimeout) {
      clearTimeout(deck.fadeTimeout);
      deck.fadeTimeout = null;
    }
    if (deck.audioEl) {
      try {
        deck.audioEl.volume = 0;
        if (typeof deck.audioEl.pause === 'function') deck.audioEl.pause();
        deck.audioEl.currentTime = 0;
      } catch {
        // ignore audio element teardown error
      }
      deck.audioEl = null;
    }
    for (const node of [deck.dryGain, deck.melodyGain, deck.wetTap]) {
      if (node && typeof node.disconnect === 'function') {
        try {
          node.disconnect();
        } catch {
          // ignore already-disconnected node
        }
      }
    }
    this.fadingDecks = this.fadingDecks.filter((d) => d !== deck);
  }

  _fadeOutDeck(deck, fadeSec) {
    if (!deck || deck.disposed) return;
    if (!this.fadingDecks.includes(deck)) this.fadingDecks.push(deck);
    const ctx = this.ctx;
    const dur = Math.max(0.05, fadeSec);
    if (deck.isFileDeck && deck.audioEl) {
      this._rampFileDeckVolume(deck, 0, dur);
    } else if (ctx && deck.dryGain && deck.melodyGain) {
      const now = ctx.currentTime || 0;
      for (const gNode of [deck.dryGain, deck.melodyGain]) {
        const param = gNode.gain;
        const cur = typeof param.value === 'number' ? Math.max(0.0001, param.value) : 1.0;
        if (typeof param.cancelAndHoldAtTime === 'function') {
          param.cancelAndHoldAtTime(now);
        } else {
          if (typeof param.cancelScheduledValues === 'function') param.cancelScheduledValues(now);
          if (typeof param.setValueAtTime === 'function') param.setValueAtTime(cur, now);
        }
        if (typeof param.linearRampToValueAtTime === 'function') param.linearRampToValueAtTime(0.0001, now + dur);
        else param.value = 0.0001;
      }
    }
    if (deck.fadeTimeout) clearTimeout(deck.fadeTimeout);
    deck.fadeTimeout = setTimeout(() => {
      this._disposeDeck(deck);
    }, Math.round((dur + 0.08) * 1000));
  }

  _createFileDeck(trackId, audioSrc, fadeInSec) {
    const track = TRACK_LIBRARY[trackId];
    const encodedSrc = encodeURI(audioSrc);
    const audioEl = new Audio(encodedSrc);
    audioEl.loop = true;
    audioEl.preload = 'auto';
    audioEl.volume = 0;

    const deck = {
      id: trackId,
      track,
      isFileDeck: true,
      audioSrc: encodedSrc,
      audioEl,
      step: 0,
      timer: null,
      volTimer: null,
      duckTimeout: null,
      fadeTimeout: null,
      dryGain: null,
      melodyGain: null,
      wetTap: null,
      disposed: false
    };

    // Graceful automatic fallback to procedural synth track if MP3 fails to load!
    if (typeof audioEl.addEventListener === 'function') {
      audioEl.addEventListener('error', () => {
        if (deck.disposed || this.activeDeck !== deck || this.muted) return;
        this._disposeDeck(deck);
        this.activeDeck = this._createSynthDeck(trackId, 0.16);
        this.bgmTimer = this.activeDeck.timer;
      }, { once: true });
    }

    if (typeof audioEl.play === 'function') {
      const playPromise = audioEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Will resume automatically on next user gesture via bindAutoUnlock()
        });
      }
    }

    this._rampFileDeckVolume(deck, FILE_BGM_TARGET_VOL, Math.max(0.06, fadeInSec));
    return deck;
  }

  _createDeck(trackId, fadeInSec) {
    const audioFile = TRACK_AUDIO_FILES[trackId] || TRACK_LIBRARY[trackId]?.audioFile;
    if (audioFile && typeof Audio === 'function') {
      return this._createFileDeck(trackId, audioFile, fadeInSec);
    }
    return this._createSynthDeck(trackId, fadeInSec);
  }

  _createSynthDeck(trackId, fadeInSec) {
    const track = TRACK_LIBRARY[trackId];
    const ctx = this.ensureContext();
    const g = this.graph;

    let dryGain = null;
    let melodyGain = null;
    let wetTap = null;

    if (ctx && g) {
      const now = ctx.currentTime || 0;
      const startVal = 0.0001;
      const rampDur = Math.max(0.04, fadeInSec);

      dryGain = ctx.createGain();
      safeSetParam(dryGain.gain, startVal, now);
      if (typeof dryGain.gain.linearRampToValueAtTime === 'function') {
        dryGain.gain.linearRampToValueAtTime(1.0, now + rampDur);
      } else {
        dryGain.gain.value = 1.0;
      }
      dryGain.connect(g.bgmBus);

      melodyGain = ctx.createGain();
      safeSetParam(melodyGain.gain, startVal, now);
      if (typeof melodyGain.gain.linearRampToValueAtTime === 'function') {
        melodyGain.gain.linearRampToValueAtTime(1.0, now + rampDur);
      } else {
        melodyGain.gain.value = 1.0;
      }
      melodyGain.connect(g.bgmBus);

      if (g.wetSend) {
        wetTap = ctx.createGain();
        safeSetParam(wetTap.gain, 0.24, now);
        melodyGain.connect(wetTap);
        wetTap.connect(g.wetSend);
      }
    }

    const deck = {
      id: trackId,
      track,
      step: 0,
      timer: null,
      fadeTimeout: null,
      dryGain,
      melodyGain,
      wetTap,
      disposed: false
    };

    deck.timer = setInterval(() => {
      if (deck.disposed || this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const step = deck.step % 32;
      const leadFreq = track.lead[step];
      const bassFreq = track.bass[step];
      const chord = track.chords?.[step];
      const dur = (track.stepMs / 1000) * 1.15;

      const melTarget = deck.melodyGain || this.graph?.bgmBus || this.ctx.destination;
      const dryTarget = deck.dryGain || this.graph?.bgmBus || this.ctx.destination;

      if (leadFreq > 0) {
        this.playTone(leadFreq, dur * 1.12, track.leadType || 'triangle', track.leadVol || 0.032, 0, track.leadCut || 2400, {
          targetNode: melTarget
        });
      }
      if (bassFreq > 0) {
        this.playTone(bassFreq, dur * 1.25, track.bassType || 'triangle', track.bassVol || 0.04, 0, 950, {
          targetNode: dryTarget
        });
      }
      if (chord && track.padVol) {
        for (const cf of chord) {
          this.playTone(cf, dur * 3.6, 'sine', track.padVol, 0, 2200, { targetNode: melTarget });
        }
      }
      this.playDrumStep(track.drumStyle || 'none', step, dryTarget);
      deck.step++;
      if (deck === this.activeDeck) this.bgmStep = deck.step;
    }, track.stepMs);

    return deck;
  }

  playTrack(trackId = 'title', forceRestart = false, opts = {}) {
    const nextId = TRACK_LIBRARY[trackId] ? trackId : 'title';
    if (!forceRestart && this.currentTrack === nextId && this.activeDeck && !this.activeDeck.disposed) return;

    this.currentTrack = nextId;
    this.updateAudioBadge();
    if (this.muted) return;

    const fadeSec = Number.isFinite(opts.fadeSec) ? Math.max(0.05, opts.fadeSec) : this.crossfadeSec;
    const prevDeck = this.activeDeck;

    // Limit concurrent fading decks cleanly if tracks flip rapidly
    while (this.fadingDecks.length >= 2) {
      this._disposeDeck(this.fadingDecks[0]);
    }

    if (prevDeck && !prevDeck.disposed) {
      this._fadeOutDeck(prevDeck, fadeSec);
    }

    const fadeInSec = prevDeck ? fadeSec : Math.min(0.12, fadeSec);
    this.bgmStep = 0;
    this.activeDeck = this._createDeck(nextId, fadeInSec);
    this.bgmTimer = this.activeDeck.timer;
  }

  updateAudioBadge() {
    if (typeof document === 'undefined') return;
    const btn = document.getElementById('btn-audio');
    if (btn) {
      btn.title = this.muted ? 'Musik Dimatikan (Klik untuk Aktifkan)' : `♪ Sedang diputar: ${this.getCurrentTrackName()}`;
    }
  }

  startBgm(trackId = null) {
    this.playTrack(trackId || this.currentTrack || 'title');
  }

  stopBgm() {
    if (this.activeDeck) {
      this._disposeDeck(this.activeDeck);
      this.activeDeck = null;
    }
    for (const d of [...this.fadingDecks]) {
      this._disposeDeck(d);
    }
    this.fadingDecks = [];
    this.bgmTimer = null;
  }
}

export const sfx = new SoundEngine();
