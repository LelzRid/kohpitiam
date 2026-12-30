class_name BgmSynth
extends RefCounted
## KOHPITIAM — 17-Track Procedural Polyphonic BGM Synthesizer (1:1 Port of Web audio.js)
## Generates seamless looping 16-bit PCM AudioStreamWAV buffers with Lead, Bass, Polyphonic Pad Chords,
## Low-Pass Filter, Drum Kit (Kick + High-Passed Noise Snare/HiHat/Shaker) & Warm Soft-Clipping.

const MIX_RATE: int = 16000

const N: Dictionary = {
	"_": 0.0,
	"C2": 65.41, "D2": 73.42, "Eb2": 77.78, "E2": 82.41, "F2": 87.31, "Fs2": 92.5, "G2": 98.0, "Ab2": 103.83, "A2": 110.0, "Bb2": 116.54, "B2": 123.47,
	"C3": 130.81, "Cs3": 138.59, "D3": 146.83, "Eb3": 155.56, "E3": 164.81, "F3": 174.61, "Fs3": 185.0, "G3": 196.0, "Ab3": 207.65, "A3": 220.0, "Bb3": 233.08, "B3": 246.94,
	"C4": 261.63, "Cs4": 277.18, "D4": 293.66, "Eb4": 311.13, "E4": 329.63, "F4": 349.23, "Fs4": 369.99, "G4": 392.0, "Ab4": 415.3, "A4": 440.0, "Bb4": 466.16, "B4": 493.88,
	"C5": 523.25, "Cs5": 554.37, "D5": 587.33, "Eb5": 622.25, "E5": 659.25, "F5": 698.46, "Fs5": 739.99, "G5": 783.99, "Ab5": 830.61, "A5": 880.0, "Bb5": 932.33, "B5": 987.77,
	"C6": 1046.5, "D6": 1174.66, "E6": 1318.51,
}

const TRACK_AUDIO_FILES: Dictionary = {
	"vip_windah": "res://assets/audio/Windah Basudara.mp3",
	"vip_miawaug": "res://assets/audio/Miawaug.mp3",
	"vip_luthfi": "res://assets/audio/Luthfi Halimawan.mp3",
	"vip_tara": "res://assets/audio/Tara Arts.mp3",
	"vip_arap": "res://assets/audio/Reza Arap.mp3",
}

static var _library_cache: Dictionary = {}

static func get_track_library() -> Dictionary:
	if not _library_cache.is_empty():
		return _library_cache
	_library_cache = {
		# 1. HOME / TITLE SCREEN — Nostalgic Golden Dawn Kopitiam Ballad
		"title": {
			"name": "Fajar di Pecinan",
			"step_ms": 260,
			"lead_type": "triangle", "lead_vol": 0.036, "lead_cut": 2400.0,
			"bass_type": "sine", "bass_vol": 0.042,
			"pad_vol": 0.018, "drum_style": "soft_shaker",
			"lead": [
				"D5", "_", "B4", "A4", "G4", "_", "A4", "B4",
				"D5", "_", "E5", "D5", "B4", "_", "_", "_",
				"E5", "_", "D5", "B4", "C5", "_", "B4", "A4",
				"G4", "A4", "B4", "_", "G4", "_", "_", "_",
			],
			"bass": [
				"G2", "_", "D3", "_", "E2", "_", "B2", "_",
				"C3", "_", "G2", "_", "D3", "_", "A2", "_",
				"E2", "_", "B2", "_", "C3", "_", "G2", "_",
				"A2", "_", "D3", "_", "G2", "_", "D3", "_",
			],
			"chords": {
				0: ["G3", "B3", "D4"], 8: ["C4", "E4", "G4"], 16: ["E3", "G3", "B3"], 24: ["A3", "C4", "E4"], 28: ["G3", "B3", "D4"],
			},
		},
		# 2. PREP PHASE — Cozy Jazz-Bossa Management Groove
		"prep": {
			"name": "Buku Kas & Kopi Pagi",
			"step_ms": 225,
			"lead_type": "triangle", "lead_vol": 0.032, "lead_cut": 2200.0,
			"bass_type": "triangle", "bass_vol": 0.042,
			"pad_vol": 0.016, "drum_style": "bossa",
			"lead": [
				"E5", "_", "D5", "C5", "_", "A4", "C5", "_",
				"D5", "_", "B4", "G4", "_", "_", "A4", "B4",
				"C5", "_", "E5", "G5", "_", "E5", "D5", "C5",
				"D5", "_", "C5", "A4", "G4", "_", "_", "_",
			],
			"bass": [
				"C3", "_", "G2", "C3", "A2", "_", "E2", "A2",
				"F2", "_", "C3", "F2", "G2", "_", "D3", "G2",
				"C3", "_", "G2", "C3", "E2", "_", "B2", "E2",
				"D2", "_", "A2", "D3", "G2", "_", "D3", "_",
			],
			"chords": {
				0: ["C4", "E4", "G4", "B4"], 8: ["F3", "A3", "C4", "E4"], 16: ["A3", "C4", "E4", "G4"], 24: ["D3", "F3", "A3", "C4"],
			},
		},
		# 3. OPERATIONS — Upbeat Lively Daytime Kopitiam Swing
		"ops": {
			"name": "Kopitiam Berdenyut",
			"step_ms": 185,
			"lead_type": "triangle", "lead_vol": 0.036, "lead_cut": 2800.0,
			"bass_type": "triangle", "bass_vol": 0.044,
			"pad_vol": 0.015, "drum_style": "cafe_swing",
			"lead": [
				"G4", "B4", "D5", "_", "E5", "D5", "B4", "_",
				"C5", "E5", "G5", "_", "E5", "_", "D5", "_",
				"A4", "C5", "E5", "_", "D5", "C5", "B4", "A4",
				"G4", "A4", "B4", "D5", "G5", "_", "_", "_",
			],
			"bass": [
				"G2", "_", "D3", "G2", "B2", "_", "D3", "B2",
				"C3", "_", "G2", "C3", "D3", "_", "A2", "D3",
				"A2", "_", "E3", "A2", "D3", "_", "Fs3", "D3",
				"G2", "_", "B2", "D3", "G2", "_", "D3", "_",
			],
			"chords": {
				0: ["G3", "B3", "D4"], 8: ["C4", "E4", "G4"], 16: ["A3", "C4", "E4"], 24: ["D4", "Fs4", "A4"],
			},
		},
		# 4. OPERATIONS RUSH HOUR — High-Energy Fever Hustle!
		"ops_rush": {
			"name": "Jam Sibuk Fever!",
			"step_ms": 145,
			"lead_type": "sawtooth", "lead_vol": 0.028, "lead_cut": 2100.0,
			"bass_type": "square", "bass_vol": 0.032,
			"pad_vol": 0.014, "drum_style": "action_pop",
			"lead": [
				"A4", "C5", "E5", "A5", "G5", "E5", "D5", "C5",
				"D5", "F5", "A5", "G5", "E5", "_", "C5", "_",
				"F5", "E5", "D5", "C5", "B4", "D5", "G5", "F5",
				"E5", "G5", "A5", "_", "E5", "_", "_", "_",
			],
			"bass": [
				"A2", "A2", "E3", "A2", "G2", "G2", "D3", "G2",
				"F2", "F2", "C3", "F2", "E2", "E2", "B2", "E2",
				"D2", "D2", "A2", "D2", "G2", "G2", "D3", "G2",
				"A2", "C3", "E3", "G3", "A2", "_", "E2", "_",
			],
			"chords": {
				0: ["A3", "C4", "E4"], 8: ["F3", "A3", "C4"], 16: ["D3", "F3", "A3"], 24: ["E3", "G3", "B3"],
			},
		},
		# 5. CUTSCENE WARM / EMOTIONAL — Nostalgic Piano Ballad
		"cutscene_warm": {
			"name": "Kenangan 1998",
			"step_ms": 310,
			"lead_type": "sine", "lead_vol": 0.04, "lead_cut": 2000.0,
			"bass_type": "sine", "bass_vol": 0.038,
			"pad_vol": 0.022, "drum_style": "none",
			"lead": [
				"E5", "_", "B4", "_", "C5", "D5", "E5", "_",
				"G5", "_", "Fs5", "_", "D5", "_", "_", "_",
				"C5", "_", "B4", "A4", "B4", "_", "G4", "_",
				"A4", "_", "B4", "C5", "B4", "_", "_", "_",
			],
			"bass": [
				"C3", "_", "_", "_", "G2", "_", "_", "_",
				"D3", "_", "_", "_", "B2", "_", "_", "_",
				"A2", "_", "_", "_", "E2", "_", "_", "_",
				"F2", "_", "G2", "_", "C3", "_", "_", "_",
			],
			"chords": {
				0: ["C4", "E4", "G4"], 8: ["G3", "B3", "D4"], 16: ["A3", "C4", "E4"], 24: ["F3", "A3", "C4"],
			},
		},
		# 6. CUTSCENE TENSION / RIVAL — Dramatic Minor Anime Suspense
		"cutscene_tension": {
			"name": "Bayangan Neon & Krisis",
			"step_ms": 195,
			"lead_type": "sawtooth", "lead_vol": 0.025, "lead_cut": 1500.0,
			"bass_type": "sawtooth", "bass_vol": 0.036,
			"pad_vol": 0.018, "drum_style": "tension_pulse",
			"lead": [
				"D5", "_", "F5", "E5", "D5", "_", "Cs5", "_",
				"D5", "_", "A4", "_", "Bb4", "A4", "G4", "_",
				"F4", "_", "A4", "G4", "F4", "_", "E4", "_",
				"A4", "_", "Cs5", "_", "D5", "_", "_", "_",
			],
			"bass": [
				"D2", "_", "D2", "D2", "D2", "_", "A2", "_",
				"Bb2", "_", "Bb2", "Bb2", "G2", "_", "A2", "_",
				"F2", "_", "F2", "F2", "G2", "_", "A2", "_",
				"A2", "_", "Cs3", "_", "D2", "_", "_", "_",
			],
			"chords": {
				0: ["D3", "F3", "A3"], 8: ["Bb3", "D4", "F4"], 16: ["G3", "Bb3", "D4"], 24: ["A3", "Cs4", "E4"],
			},
		},
		# 7. CUTSCENE COURTROOM — Bank Evaluation Tension
		"cutscene_court": {
			"name": "Sidang Meja Bank",
			"step_ms": 165,
			"lead_type": "square", "lead_vol": 0.024, "lead_cut": 1900.0,
			"bass_type": "sawtooth", "bass_vol": 0.035,
			"pad_vol": 0.016, "drum_style": "court_drive",
			"lead": [
				"E5", "B4", "E5", "Fs5", "G5", "_", "Fs5", "E5",
				"D5", "A4", "D5", "E5", "Fs5", "_", "D5", "_",
				"C5", "G4", "C5", "D5", "E5", "_", "D5", "C5",
				"B4", "_", "Eb5", "Fs5", "B5", "_", "_", "_",
			],
			"bass": [
				"E2", "E3", "E2", "E3", "E2", "E3", "G2", "B2",
				"D2", "D3", "D2", "D3", "D2", "D3", "Fs2", "A2",
				"C2", "C3", "C2", "C3", "C2", "C3", "E2", "G2",
				"B2", "B2", "Fs2", "B2", "E2", "_", "B2", "_",
			],
			"chords": {
				0: ["E3", "G3", "B3"], 8: ["D3", "Fs3", "A3"], 16: ["C3", "E3", "G3"], 24: ["B3", "Eb4", "Fs4"],
			},
		},
		# 8. MINIGAME ACTION — Shonen Street Chase & Reflex Beat
		"mg_action": {
			"name": "Aksi Lapangan!",
			"step_ms": 138,
			"lead_type": "square", "lead_vol": 0.028, "lead_cut": 2500.0,
			"bass_type": "sawtooth", "bass_vol": 0.036,
			"pad_vol": 0.012, "drum_style": "arcade_fast",
			"lead": [
				"E5", "_", "G5", "A5", "B5", "_", "A5", "G5",
				"Fs5", "G5", "A5", "_", "D5", "_", "_", "_",
				"E5", "_", "G5", "B5", "C6", "_", "B5", "A5",
				"G5", "Fs5", "E5", "D5", "E5", "_", "_", "_",
			],
			"bass": [
				"E2", "E2", "B2", "E2", "G2", "G2", "D3", "G2",
				"D2", "D2", "A2", "D2", "Fs2", "Fs2", "A2", "D2",
				"C2", "C2", "G2", "C2", "A2", "A2", "E3", "A2",
				"B2", "B2", "Fs2", "B2", "E2", "_", "B2", "_",
			],
			"chords": {
				0: ["E3", "G3", "B3"], 8: ["D3", "Fs3", "A3"], 16: ["C3", "E3", "G3"], 24: ["B3", "Eb4", "Fs4"],
			},
		},
		# 9. MINIGAME DEBATE / AUDIT — Cross-Examination!
		"mg_debate": {
			"name": "Objection! Audit Data!",
			"step_ms": 148,
			"lead_type": "sawtooth", "lead_vol": 0.028, "lead_cut": 2300.0,
			"bass_type": "square", "bass_vol": 0.034,
			"pad_vol": 0.014, "drum_style": "court_drive",
			"lead": [
				"C5", "Eb5", "G5", "_", "F5", "Eb5", "D5", "C5",
				"Bb4", "D5", "F5", "_", "Eb5", "D5", "C5", "_",
				"Ab4", "C5", "Eb5", "G5", "F5", "_", "Eb5", "D5",
				"G5", "_", "F5", "Eb5", "D5", "_", "G4", "_",
			],
			"bass": [
				"C2", "C3", "C2", "C3", "C2", "C3", "G2", "C3",
				"Bb2", "Bb2", "F2", "Bb2", "Bb2", "Bb2", "F2", "Bb2",
				"Ab2", "Ab2", "Eb2", "Ab2", "F2", "F2", "C3", "F2",
				"G2", "G2", "D3", "G2", "G2", "B2", "D3", "G2",
			],
			"chords": {
				0: ["C4", "Eb4", "G4"], 8: ["Bb3", "D4", "F4"], 16: ["Ab3", "C4", "Eb4"], 24: ["G3", "B3", "D4"],
			},
		},
		# 10. MINIGAME ENDLESS CRISIS — High-Adrenaline Emergency Synth
		"mg_crisis": {
			"name": "Krisis Endless Darurat!",
			"step_ms": 130,
			"lead_type": "sawtooth", "lead_vol": 0.03, "lead_cut": 2800.0,
			"bass_type": "sawtooth", "bass_vol": 0.038,
			"pad_vol": 0.014, "drum_style": "trap_hype",
			"lead": [
				"A5", "_", "E5", "A5", "Bb5", "_", "A5", "G5",
				"F5", "E5", "D5", "E5", "F5", "_", "E5", "_",
				"A5", "_", "C6", "A5", "G5", "_", "F5", "E5",
				"D5", "F5", "E5", "Cs5", "A4", "_", "_", "_",
			],
			"bass": [
				"A2", "A2", "A2", "E2", "A2", "A2", "G2", "E2",
				"F2", "F2", "F2", "C3", "D2", "D2", "E2", "E2",
				"A2", "A2", "C3", "A2", "G2", "G2", "F2", "E2",
				"D2", "D2", "E2", "E2", "A2", "_", "E2", "_",
			],
			"chords": {
				0: ["A3", "C4", "E4"], 8: ["F3", "A3", "C4"], 16: ["A3", "C4", "E4"], 24: ["D3", "F3", "A3"],
			},
		},
		# 11. EOD REPORT & GAME OVER — Mellow Late-Night Lo-Fi Piano
		"report": {
			"name": "Tutup Buku Malam",
			"step_ms": 280,
			"lead_type": "sine", "lead_vol": 0.036, "lead_cut": 1800.0,
			"bass_type": "sine", "bass_vol": 0.04,
			"pad_vol": 0.02, "drum_style": "lofi_chill",
			"lead": [
				"G4", "_", "B4", "D5", "Fs5", "_", "E5", "_",
				"D5", "_", "B4", "A4", "G4", "_", "_", "_",
				"E4", "_", "G4", "B4", "D5", "_", "C5", "_",
				"B4", "_", "A4", "G4", "A4", "_", "_", "_",
			],
			"bass": [
				"G2", "_", "_", "D3", "E2", "_", "_", "B2",
				"C3", "_", "_", "G2", "D3", "_", "_", "A2",
				"E2", "_", "_", "B2", "A2", "_", "_", "E3",
				"D3", "_", "_", "A2", "G2", "_", "_", "_",
			],
			"chords": {
				0: ["G3", "B3", "D4", "Fs4"], 8: ["C4", "E4", "G4", "B4"], 16: ["E3", "G3", "B3", "D4"], 24: ["D3", "Fs3", "A3", "C4"],
			},
		},
		# 12. WINDAH BASUDARA — Retro PS1 Adventure (procedural fallback when MP3 missing)
		"vip_windah": {
			"name": "Windah — Retro PS1 Adventure",
			"step_ms": 136,
			"lead_type": "square", "lead_vol": 0.03, "lead_cut": 3000.0,
			"bass_type": "triangle", "bass_vol": 0.044,
			"pad_vol": 0.012, "drum_style": "arcade_fast",
			"lead": [
				"C5", "E5", "G5", "_", "C6", "_", "G5", "E5",
				"F5", "A5", "G5", "F5", "E5", "_", "C5", "_",
				"D5", "F5", "A5", "_", "B5", "A5", "G5", "F5",
				"E5", "G5", "C6", "_", "D6", "_", "C6", "_",
			],
			"bass": [
				"C3", "G2", "C3", "G2", "E3", "C3", "G2", "C3",
				"F2", "C3", "F2", "C3", "C3", "G2", "C3", "G2",
				"D3", "A2", "D3", "A2", "G2", "D3", "G2", "D3",
				"C3", "E3", "G3", "E3", "G2", "B2", "C3", "_",
			],
			"chords": {
				0: ["C4", "E4", "G4"], 8: ["F4", "A4", "C5"], 16: ["D4", "F4", "A4"], 24: ["G3", "B3", "D4"],
			},
		},
		# 13. MIAWAUG — Cozy Indie Bell-Pop (procedural fallback)
		"vip_miawaug": {
			"name": "MiawAug — Cozy Indie Pop",
			"step_ms": 168,
			"lead_type": "triangle", "lead_vol": 0.04, "lead_cut": 3200.0,
			"bass_type": "sine", "bass_vol": 0.044,
			"pad_vol": 0.018, "drum_style": "bossa",
			"lead": [
				"A5", "_", "Fs5", "D5", "E5", "Fs5", "A5", "_",
				"B5", "_", "A5", "Fs5", "E5", "_", "_", "_",
				"G5", "_", "Fs5", "E5", "D5", "E5", "Fs5", "A5",
				"E5", "_", "Fs5", "E5", "D5", "_", "_", "_",
			],
			"bass": [
				"D3", "_", "A2", "D3", "B2", "_", "Fs2", "B2",
				"G2", "_", "D3", "G2", "A2", "_", "E3", "A2",
				"G2", "_", "D3", "G2", "Fs2", "_", "B2", "Fs2",
				"E2", "_", "A2", "E3", "D3", "_", "A2", "_",
			],
			"chords": {
				0: ["D4", "Fs4", "A4"], 8: ["G3", "B3", "D4"], 16: ["G3", "B3", "D4"], 24: ["A3", "Cs4", "E4"],
			},
		},
		# 14. DEANKT — Chill Lo-Fi Esports Boom-Bap Podcast! (Pure Procedural)
		"vip_deankt": {
			"name": "DeanKT — Lo-Fi Podcast Groove",
			"step_ms": 210,
			"lead_type": "sine", "lead_vol": 0.036, "lead_cut": 1600.0,
			"bass_type": "triangle", "bass_vol": 0.048,
			"pad_vol": 0.022, "drum_style": "lofi_chill",
			"lead": [
				"G4", "_", "Bb4", "C5", "_", "D5", "C5", "Bb4",
				"G4", "_", "F4", "_", "G4", "_", "_", "_",
				"Bb4", "_", "D5", "F5", "_", "Eb5", "D5", "C5",
				"Bb4", "_", "A4", "_", "G4", "_", "_", "_",
			],
			"bass": [
				"G2", "_", "_", "G2", "F2", "_", "_", "F2",
				"Eb2", "_", "_", "Eb2", "D2", "_", "F2", "_",
				"G2", "_", "_", "G2", "C3", "_", "_", "C3",
				"D3", "_", "C3", "A2", "G2", "_", "_", "_",
			],
			"chords": {
				0: ["G3", "Bb3", "D4", "F4"], 8: ["Eb3", "G3", "Bb3", "D4"], 16: ["C4", "Eb4", "G4", "Bb4"], 24: ["D3", "F3", "A3", "C4"],
			},
		},
		# 15. LUTHFI HALIMAWAN — Shibuya-Kei Vlog Funk (procedural fallback)
		"vip_luthfi": {
			"name": "Luthfi — Shibuya-Kei Vlog Funk",
			"step_ms": 158,
			"lead_type": "triangle", "lead_vol": 0.036, "lead_cut": 2900.0,
			"bass_type": "sawtooth", "bass_vol": 0.035,
			"pad_vol": 0.016, "drum_style": "cafe_swing",
			"lead": [
				"E5", "G5", "_", "A5", "_", "G5", "E5", "D5",
				"C5", "_", "E5", "G5", "A5", "_", "_", "_",
				"B5", "A5", "G5", "E5", "Fs5", "_", "D5", "E5",
				"G5", "_", "A5", "B5", "E5", "_", "_", "_",
			],
			"bass": [
				"A2", "_", "A2", "C3", "E3", "_", "D3", "C3",
				"F2", "_", "F2", "A2", "C3", "_", "B2", "A2",
				"D3", "_", "D3", "Fs3", "G2", "_", "G2", "B2",
				"E2", "G2", "B2", "D3", "E3", "_", "_", "_",
			],
			"chords": {
				0: ["A3", "C4", "E4", "G4"], 8: ["F3", "A3", "C4", "E4"], 16: ["D4", "Fs4", "A4", "C5"], 24: ["E3", "G3", "B3", "D4"],
			},
		},
		# 16. TARA ARTS — Retro Arcade Synth-Rock (procedural fallback)
		"vip_tara": {
			"name": "Tara Arts — Retro Arcade Rock",
			"step_ms": 146,
			"lead_type": "sawtooth", "lead_vol": 0.028, "lead_cut": 2500.0,
			"bass_type": "sawtooth", "bass_vol": 0.036,
			"pad_vol": 0.014, "drum_style": "arcade_fast",
			"lead": [
				"D5", "_", "F5", "G5", "A5", "_", "G5", "F5",
				"C5", "_", "E5", "F5", "G5", "_", "_", "_",
				"Bb4", "_", "D5", "F5", "A5", "_", "G5", "F5",
				"E5", "F5", "G5", "A5", "D5", "_", "_", "_",
			],
			"bass": [
				"D2", "D2", "A2", "D2", "D2", "D2", "C3", "A2",
				"C2", "C2", "G2", "C2", "C2", "C2", "Bb2", "G2",
				"Bb2", "Bb2", "F2", "Bb2", "G2", "G2", "D3", "G2",
				"A2", "A2", "E3", "A2", "D2", "_", "A2", "_",
			],
			"chords": {
				0: ["D3", "F3", "A3"], 8: ["C3", "E3", "G3"], 16: ["Bb3", "D4", "F4"], 24: ["A3", "Cs4", "E4"],
			},
		},
		# 17. REZA ARAP — Marapthon EDM Trap Synth (procedural fallback)
		"vip_arap": {
			"name": "Reza Arap — Marapthon EDM Trap",
			"step_ms": 142,
			"lead_type": "sawtooth", "lead_vol": 0.028, "lead_cut": 3100.0,
			"bass_type": "sine", "bass_vol": 0.056,
			"pad_vol": 0.016, "drum_style": "trap_hype",
			"lead": [
				"E5", "_", "E5", "G5", "B5", "_", "G5", "_",
				"Fs5", "_", "E5", "D5", "E5", "_", "_", "_",
				"C6", "_", "B5", "A5", "G5", "_", "Fs5", "E5",
				"B5", "_", "A5", "G5", "E5", "_", "_", "_",
			],
			"bass": [
				"E2", "_", "_", "E2", "_", "_", "E2", "_",
				"C2", "_", "_", "C2", "_", "_", "D2", "_",
				"C2", "_", "_", "C2", "_", "_", "B2", "_",
				"E2", "_", "E2", "_", "E2", "_", "_", "_",
			],
			"chords": {
				0: ["E3", "G3", "B3"], 8: ["C3", "E3", "G3"], 16: ["A3", "C4", "E4"], 24: ["B3", "D4", "Fs4"],
			},
		},
	}
	return _library_cache

static func bake_track_wav(track_id: String) -> AudioStreamWAV:
	var lib: Dictionary = get_track_library()
	var tr: Dictionary = lib.get(track_id, lib["title"])
	var step_sec: float = float(tr.get("step_ms", 220)) / 1000.0
	var step_frames: int = maxi(1, int(round(step_sec * float(MIX_RATE))))
	var total_frames: int = step_frames * 32

	var mix: PackedFloat32Array = PackedFloat32Array()
	mix.resize(total_frames)
	mix.fill(0.0)

	var lead_arr: Array = tr["lead"]
	var bass_arr: Array = tr["bass"]
	var chords_map: Dictionary = tr.get("chords", {})
	var lead_type: String = str(tr.get("lead_type", "triangle"))
	var bass_type: String = str(tr.get("bass_type", "triangle"))
	var lead_vol: float = float(tr.get("lead_vol", 0.035)) * 4.2
	var bass_vol: float = float(tr.get("bass_vol", 0.042)) * 4.4
	var pad_vol: float = float(tr.get("pad_vol", 0.016)) * 3.6
	var lead_cut: float = float(tr.get("lead_cut", 2400.0))
	var drum_style: String = str(tr.get("drum_style", "none"))
	var dur: float = step_sec * 1.15

	var rng: RandomNumberGenerator = RandomNumberGenerator.new()
	rng.seed = hash(track_id)

	for step in range(32):
		var start_f: int = step * step_frames
		var lf: float = float(N.get(str(lead_arr[step]), 0.0))
		if lf > 0.0:
			_mix_voice(mix, total_frames, start_f, lf, dur * 1.12, lead_type, lead_vol, lead_cut)

		var bf: float = float(N.get(str(bass_arr[step]), 0.0))
		if bf > 0.0:
			_mix_voice(mix, total_frames, start_f, bf, dur * 1.25, bass_type, bass_vol, 950.0)

		if chords_map.has(step) and pad_vol > 0.0:
			var chord: Array = chords_map[step]
			for cn in chord:
				var cf: float = float(N.get(str(cn), 0.0))
				if cf > 0.0:
					_mix_voice(mix, total_frames, start_f, cf, dur * 3.6, "sine", pad_vol, 2200.0)

		_mix_drum_step(mix, total_frames, start_f, drum_style, step, rng)

	# Encode seamless 16-bit signed mono PCM with gentle warm soft-clipping
	var pcm: PackedByteArray = PackedByteArray()
	pcm.resize(total_frames * 2)
	for i in range(total_frames):
		var s: float = tanh(mix[i] * 1.25) * 0.88
		var iv: int = clampi(int(round(s * 32767.0)), -32768, 32767)
		pcm.encode_s16(i * 2, iv)

	var wav: AudioStreamWAV = AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = MIX_RATE
	wav.stereo = false
	wav.data = pcm
	wav.loop_mode = AudioStreamWAV.LOOP_FORWARD
	wav.loop_begin = 0
	wav.loop_end = total_frames
	return wav

static func _mix_voice(mix: PackedFloat32Array, total_frames: int, start_f: int, freq: float, dur_sec: float, wave: String, vol: float, cutoff_hz: float) -> void:
	var n_frames: int = maxi(1, int(round(dur_sec * float(MIX_RATE))))
	var att_frames: int = maxi(1, int(round(0.012 * float(MIX_RATE))))
	var phase: float = 0.0
	var inc: float = freq / float(MIX_RATE)
	var lp_alpha: float = clampf((TAU * cutoff_hz) / (TAU * cutoff_hz + float(MIX_RATE)), 0.05, 1.0) if cutoff_hz > 0.0 else 1.0
	var lp_state: float = 0.0
	var decay_k: float = 4.6 / float(maxi(1, n_frames))

	for i in range(n_frames):
		var raw: float = 0.0
		if wave == "sine":
			raw = sin(phase * TAU)
		elif wave == "triangle":
			raw = 4.0 * absf(phase - 0.5) - 1.0
		elif wave == "square":
			raw = 1.0 if phase < 0.5 else -1.0
		else: # sawtooth
			raw = 2.0 * phase - 1.0

		lp_state += lp_alpha * (raw - lp_state)
		var env: float = (float(i) / float(att_frames)) if i < att_frames else exp(-float(i - att_frames) * decay_k)
		var idx: int = (start_f + i) % total_frames
		mix[idx] += lp_state * vol * env
		phase += inc
		if phase >= 1.0:
			phase -= 1.0

static func _mix_kick(mix: PackedFloat32Array, total_frames: int, start_f: int, vol: float) -> void:
	var n_frames: int = int(round(0.14 * float(MIX_RATE)))
	var phase: float = 0.0
	var gain_scale: float = vol * 4.5
	for i in range(n_frames):
		var t: float = float(i) / float(maxi(1, n_frames))
		var freq: float = 138.0 * pow(42.0 / 138.0, minf(1.0, t / 0.85))
		var env: float = exp(-t * 5.2)
		var idx: int = (start_f + i) % total_frames
		mix[idx] += sin(phase * TAU) * gain_scale * env
		phase += freq / float(MIX_RATE)
		if phase >= 1.0:
			phase -= 1.0

static func _mix_noise(mix: PackedFloat32Array, total_frames: int, start_f: int, dur_sec: float, highpass_hz: float, vol: float, rng: RandomNumberGenerator) -> void:
	var n_frames: int = maxi(1, int(round(dur_sec * float(MIX_RATE))))
	var hp_rc: float = 1.0 / (TAU * maxf(100.0, highpass_hz))
	var dt: float = 1.0 / float(MIX_RATE)
	var hp_a: float = hp_rc / (hp_rc + dt)
	var prev_in: float = 0.0
	var prev_out: float = 0.0
	var gain_scale: float = vol * 4.0
	for i in range(n_frames):
		var x: float = rng.randf_range(-1.0, 1.0)
		var y: float = hp_a * (prev_out + x - prev_in)
		prev_in = x
		prev_out = y
		var t: float = float(i) / float(maxi(1, n_frames))
		var env: float = exp(-t * 5.5)
		var idx: int = (start_f + i) % total_frames
		mix[idx] += y * gain_scale * env

static func _mix_drum_step(mix: PackedFloat32Array, total_frames: int, start_f: int, style: String, step: int, rng: RandomNumberGenerator) -> void:
	if style == "none":
		return
	var s: int = step % 8
	match style:
		"soft_shaker":
			if s % 2 == 0: _mix_noise(mix, total_frames, start_f, 0.035, 5500.0, 0.011, rng)
		"bossa":
			if s == 0 or s == 3 or s == 6: _mix_kick(mix, total_frames, start_f, 0.045)
			if s == 2 or s == 5: _mix_noise(mix, total_frames, start_f, 0.04, 3200.0, 0.014, rng)
			if s % 2 == 1: _mix_noise(mix, total_frames, start_f, 0.025, 6500.0, 0.009, rng)
		"cafe_swing":
			if s == 0 or s == 4: _mix_kick(mix, total_frames, start_f, 0.052)
			if s == 2 or s == 6: _mix_noise(mix, total_frames, start_f, 0.055, 2200.0, 0.018, rng)
			if s % 2 == 1: _mix_noise(mix, total_frames, start_f, 0.028, 6000.0, 0.010, rng)
		"lofi_chill":
			if s == 0 or s == 5: _mix_kick(mix, total_frames, start_f, 0.062)
			if s == 2 or s == 6: _mix_noise(mix, total_frames, start_f, 0.08, 1400.0, 0.022, rng)
			if s % 2 == 0: _mix_noise(mix, total_frames, start_f, 0.025, 5200.0, 0.009, rng)
		"tension_pulse":
			if s == 0 or s == 4: _mix_kick(mix, total_frames, start_f, 0.06)
			if s == 6: _mix_noise(mix, total_frames, start_f, 0.07, 1500.0, 0.018, rng)
		"court_drive":
			if s == 0 or s == 3 or s == 4: _mix_kick(mix, total_frames, start_f, 0.065)
			if s == 2 or s == 6: _mix_noise(mix, total_frames, start_f, 0.075, 1900.0, 0.024, rng)
			_mix_noise(mix, total_frames, start_f, 0.022, 6200.0, 0.010, rng)
		"action_pop", "arcade_fast":
			if s == 0 or s == 4 or (style == "arcade_fast" and s == 5): _mix_kick(mix, total_frames, start_f, 0.07)
			if s == 2 or s == 6: _mix_noise(mix, total_frames, start_f, 0.075, 1800.0, 0.026, rng)
			if s % 2 == 1: _mix_noise(mix, total_frames, start_f, 0.024, 6500.0, 0.012, rng)
		"trap_hype":
			if s == 0 or s == 3 or s == 6: _mix_kick(mix, total_frames, start_f, 0.082)
			if s == 4: _mix_noise(mix, total_frames, start_f, 0.095, 1600.0, 0.030, rng)
			_mix_noise(mix, total_frames, start_f, 0.020, 7200.0, 0.014 if s % 2 == 0 else 0.009, rng)
