extends Node
## KOHPITIAM — Multi-OST Procedural Synth (17 Tracks) + Dual-Deck Crossfade + Ducking + 30+ SFX Engine

signal track_changed(track_id: String, track_name: String)

const SYNTH_BASE_DB: float = -7.0
const FILE_BASE_DB: float = -10.5
const SFX_BASE_DB: float = -6.0
const AMBIENT_RAIN_DB: float = -15.0
const AMBIENT_CAFE_DB: float = -21.0
const SILENT_DB: float = -80.0
const SFX_MIX_RATE: int = 16000
const SFX_POOL_SIZE: int = 8

const BUS_MASTER: StringName = &"Master"
const BUS_BGM: StringName = &"BGM"
const BUS_SFX: StringName = &"SFX"
const BUS_AMBIENT: StringName = &"Ambient"

const BGM_LP_CLEAR_HZ: float = 20500.0
const BGM_LP_MUFFLED_HZ: float = 950.0

const COIN_PITCH_LADDER: Array = [1.0, 1.0595, 1.1225, 1.1892, 1.2599, 1.3348, 1.4142, 1.4983]
const COMBO_SCALE: Array = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0]

const CHARACTER_VOICE_PITCH: Dictionary = {
	"awen": 430.0,
	"pakhok": 290.0,
	"kaksiti": 540.0,
	"bryan": 365.0,
	"jukir": 310.0,
	"ormas": 250.0,
	"darto": 300.0,
	"engkong": 270.0,
	"ojol": 410.0,
	"mafia": 320.0,
	"ratna": 490.0,
}

var muted: bool = false
var current_track: String = "title"
var crossfade_sec: float = 0.55

# Dynamic SFX telemetry (matches Web audio.js)
var last_sfx_pitch: float = 1.0
var _coin_streak: int = 0
var _last_coin_at: float = -99.0
var _last_heartbeat_at: float = -99.0
var _audio_clock: float = 0.0

# Polyphonic SFX Player Pool
var _sfx_pool: Array = []
var _sfx_pool_idx: int = 0

# Dual-Deck BGM Crossfade Engine (Deck A & Deck B)
var _decks: Array = []
var _active_deck_idx: int = -1

# Ambient Layer Player (Rain / Cozy Kopitiam Atmosphere on Ambient Bus)
var _ambient_player: AudioStreamPlayer = null
var _ambient_cache: Dictionary = {}
var _ambient_mode: String = "" # "" | "rain" | "cafe"
var _ambient_gain: float = 0.0
var _ambient_target_gain: float = 0.0
var _ambient_base_db: float = AMBIENT_CAFE_DB

# BGM Low-Pass Filter Modal Muffle Engine (Dashboard / Jurnal / Tutorial)
var _bgm_bus_idx: int = -1
var _bgm_lowpass_effect: AudioEffectLowPassFilter = null
var _muffle_locks: Dictionary = {}
var _muffle_tween: Tween = null
var _muffle_target_hz: float = BGM_LP_CLEAR_HZ

# Smooth BGM Ducking Envelope
var _duck_gain: float = 1.0
var _duck_phase: String = "idle" # idle | attack | hold | release
var _duck_timer: float = 0.0
var _duck_floor: float = 0.36
var _duck_hold: float = 0.55
var _duck_release: float = 0.45
var _duck_start_gain: float = 1.0

const BGM_WAV_DIR: String = "res://assets/audio/bgm"
const SFX_WAV_DIR: String = "res://assets/audio/sfx"

var _mp3_cache: Dictionary = {}
var _wav_cache: Dictionary = {}
var _sfx_wav_cache: Dictionary = {}
var _offline_bgm_loaded_count: int = 0
var _current_bgm_path: String = ""

func _ready() -> void:
	_ensure_bus_layout()

	for _s in range(SFX_POOL_SIZE):
		var sp: AudioStreamPlayer = AudioStreamPlayer.new()
		sp.bus = BUS_SFX
		sp.volume_db = SFX_BASE_DB
		add_child(sp)
		_sfx_pool.append(sp)

	for _i in range(2):
		var p: AudioStreamPlayer = AudioStreamPlayer.new()
		p.bus = BUS_BGM
		p.volume_db = SILENT_DB
		add_child(p)
		_decks.append({
			"player": p,
			"track_id": "",
			"is_file": false,
			"base_db": SYNTH_BASE_DB,
			"gain": 0.0,
			"target_gain": 0.0,
			"fade_speed": 2.0,
		})

	_ambient_player = AudioStreamPlayer.new()
	_ambient_player.bus = BUS_AMBIENT
	_ambient_player.volume_db = SILENT_DB
	add_child(_ambient_player)

func _ensure_bus_layout() -> void:
	if AudioServer.get_bus_index(BUS_BGM) == -1 and ResourceLoader.exists("res://default_bus_layout.tres"):
		var layout_res: Resource = load("res://default_bus_layout.tres")
		if layout_res is AudioBusLayout:
			AudioServer.set_bus_layout(layout_res as AudioBusLayout)
	_bgm_bus_idx = AudioServer.get_bus_index(BUS_BGM)
	_bgm_lowpass_effect = null
	if _bgm_bus_idx >= 0:
		var eff_cnt: int = AudioServer.get_bus_effect_count(_bgm_bus_idx)
		for idx in range(eff_cnt):
			var eff: AudioEffect = AudioServer.get_bus_effect(_bgm_bus_idx, idx)
			if eff is AudioEffectLowPassFilter:
				_bgm_lowpass_effect = eff as AudioEffectLowPassFilter
				break
	if _bgm_lowpass_effect != null:
		_bgm_lowpass_effect.cutoff_hz = _muffle_target_hz

func _process(delta: float) -> void:
	_audio_clock += delta
	_update_ducking(delta)
	_update_decks(delta)
	_update_ambient(delta)

# ==============================================================================
# MODAL LOW-PASS MUFFLE & AMBIENT AUDIO ENGINE
# ==============================================================================

func set_modal_muffle(source: String, active: bool, duration: float = 0.28) -> void:
	var key: String = source.strip_edges().to_lower()
	if key.is_empty():
		key = "modal"
	if active:
		_muffle_locks[key] = true
	else:
		_muffle_locks.erase(key)

	if _bgm_lowpass_effect == null:
		_ensure_bus_layout()

	var target_hz: float = BGM_LP_MUFFLED_HZ if not _muffle_locks.is_empty() else BGM_LP_CLEAR_HZ
	_muffle_target_hz = target_hz
	if _bgm_lowpass_effect == null:
		return

	if _muffle_tween != null and _muffle_tween.is_valid():
		_muffle_tween.kill()
		_muffle_tween = null

	if duration <= 0.001 or not is_inside_tree():
		_bgm_lowpass_effect.cutoff_hz = target_hz
		return

	_muffle_tween = create_tween()
	_muffle_tween.set_trans(Tween.TRANS_SINE)
	_muffle_tween.set_ease(Tween.EASE_OUT)
	_muffle_tween.tween_property(_bgm_lowpass_effect, "cutoff_hz", target_hz, duration)

func clear_modal_muffles(instant: bool = false) -> void:
	_muffle_locks.clear()
	set_modal_muffle("_reset", false, 0.0 if instant else 0.22)

func is_modal_muffled() -> bool:
	return not _muffle_locks.is_empty()

func get_bgm_lowpass_cutoff() -> float:
	if _bgm_lowpass_effect != null:
		return _bgm_lowpass_effect.cutoff_hz
	return _muffle_target_hz

func get_bgm_lowpass_target() -> float:
	return _muffle_target_hz

func _bake_ambient_loop(mode: String) -> AudioStreamWAV:
	if _ambient_cache.has(mode):
		return _ambient_cache[mode] as AudioStreamWAV
	var dur_sec: float = 2.5
	var n_frames: int = int(round(dur_sec * float(SFX_MIX_RATE)))
	var mix: PackedFloat32Array = PackedFloat32Array()
	mix.resize(n_frames)
	var rng: RandomNumberGenerator = RandomNumberGenerator.new()
	rng.seed = 19980514 if mode == "rain" else 19981229

	var b0: float = 0.0
	var b1: float = 0.0
	var b2: float = 0.0
	for i in range(n_frames):
		var white: float = rng.randf_range(-1.0, 1.0)
		b0 = 0.997 * b0 + white * 0.029
		b1 = 0.985 * b1 + white * 0.032
		b2 = 0.950 * b2 + white * 0.048
		var pink: float = (b0 + b1 + b2 + white * 0.015) * 0.45
		if mode == "rain":
			var drop: float = 0.0
			if rng.randf() < 0.0022:
				drop = rng.randf_range(0.08, 0.18)
			mix[i] = pink * 0.65 + white * 0.045 + drop
		else:
			# Cozy low-level kopitiam warm room tone
			var t: float = float(i) / float(SFX_MIX_RATE)
			var warm_hum: float = sin(t * TAU * 110.0) * 0.012 + sin(t * TAU * 165.0) * 0.008
			mix[i] = (b0 * 0.75 + b1 * 0.35) * 0.55 + warm_hum

	# Seamless crossfade wrap on boundary (last 200ms -> first 200ms)
	var xf: int = mini(n_frames / 5, int(round(0.20 * float(SFX_MIX_RATE))))
	for j in range(xf):
		var w: float = float(j) / float(maxi(1, xf))
		var tail_i: int = n_frames - xf + j
		var blended: float = mix[j] * w + mix[tail_i] * (1.0 - w)
		mix[j] = blended
		mix[tail_i] = blended

	var pcm: PackedByteArray = PackedByteArray()
	pcm.resize(n_frames * 2)
	for i in range(n_frames):
		var s: float = clampf(tanh(mix[i] * 1.2) * 0.85, -1.0, 1.0)
		pcm.encode_s16(i * 2, clampi(int(round(s * 32767.0)), -32768, 32767))

	var wav: AudioStreamWAV = AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = SFX_MIX_RATE
	wav.stereo = false
	wav.data = pcm
	wav.loop_mode = AudioStreamWAV.LOOP_FORWARD
	wav.loop_begin = 0
	wav.loop_end = n_frames
	_ambient_cache[mode] = wav
	return wav

func set_ambient_weather(weather_id: String, active: bool = true) -> void:
	if _ambient_player == null:
		return
	if not active:
		stop_ambient()
		return
	var next_mode: String = "rain" if weather_id.to_lower() == "rain" else "cafe"
	_ambient_base_db = AMBIENT_RAIN_DB if next_mode == "rain" else AMBIENT_CAFE_DB
	_ambient_target_gain = 1.0
	if _ambient_mode != next_mode or not _ambient_player.playing:
		_ambient_mode = next_mode
		_ambient_player.stream = _bake_ambient_loop(next_mode)
		_ambient_player.bus = BUS_AMBIENT
		if not muted:
			_ambient_player.volume_db = _ambient_base_db + linear_to_db(maxf(0.02, _ambient_gain))
			_ambient_player.play()

func stop_ambient() -> void:
	_ambient_target_gain = 0.0
	_ambient_mode = ""
	if _ambient_player != null:
		if _ambient_player.playing:
			_ambient_player.stop()
		_ambient_player.volume_db = SILENT_DB
	_ambient_gain = 0.0

func is_ambient_playing() -> bool:
	return _ambient_player != null and _ambient_player.playing and not _ambient_mode.is_empty()

func _update_ambient(delta: float) -> void:
	if _ambient_player == null:
		return
	if absf(_ambient_gain - _ambient_target_gain) > 0.001:
		_ambient_gain = move_toward(_ambient_gain, _ambient_target_gain, 1.4 * delta)
	var eff_g: float = 0.0 if muted else _ambient_gain
	if eff_g <= 0.001:
		_ambient_player.volume_db = SILENT_DB
		if _ambient_target_gain <= 0.001 and _ambient_player.playing:
			_ambient_player.stop()
	else:
		if not _ambient_player.playing and not _ambient_mode.is_empty():
			_ambient_player.play()
		_ambient_player.volume_db = _ambient_base_db + linear_to_db(eff_g)

# ==============================================================================
# PHASE BGM ROUTING HELPERS (1:1 WITH WEB)
# ==============================================================================

func get_character_voice_pitch(char_id: String) -> float:
	return float(CHARACTER_VOICE_PITCH.get(char_id.to_lower(), 420.0))

func get_cutscene_bgm_track(mood: String) -> String:
	var m: String = mood.to_lower()
	if m == "court" or m == "bank" or m == "bank_office":
		return "cutscene_court"
	if m == "tension" or m == "night" or m == "rain" or m == "sunset" or m == "danger":
		return "cutscene_tension"
	return "cutscene_warm"

func get_minigame_bgm_track(mg_id: String) -> String:
	if ["day3_ormas", "day6_audit", "day7_duel", "endless_fake_qris"].has(mg_id):
		return "mg_debate"
	if mg_id.begins_with("endless_"):
		return "mg_crisis"
	return "mg_action"

# ==============================================================================
# DUAL-DECK CROSSFADE & DUCKING BGM ENGINE
# ==============================================================================

func _update_ducking(delta: float) -> void:
	if _duck_phase == "idle":
		_duck_gain = 1.0
		return
	_duck_timer += delta
	if _duck_phase == "attack":
		var t: float = clampf(_duck_timer / 0.08, 0.0, 1.0)
		_duck_gain = lerpf(_duck_start_gain, _duck_floor, t)
		if t >= 1.0:
			_duck_phase = "hold"
			_duck_timer = 0.0
	elif _duck_phase == "hold":
		_duck_gain = _duck_floor
		if _duck_timer >= _duck_hold:
			_duck_phase = "release"
			_duck_timer = 0.0
	elif _duck_phase == "release":
		var t2: float = clampf(_duck_timer / maxf(0.05, _duck_release), 0.0, 1.0)
		_duck_gain = lerpf(_duck_floor, 1.0, t2)
		if t2 >= 1.0:
			_duck_gain = 1.0
			_duck_phase = "idle"

func _update_decks(delta: float) -> void:
	for i in range(_decks.size()):
		var d: Dictionary = _decks[i]
		var p: AudioStreamPlayer = d["player"] as AudioStreamPlayer
		var g: float = float(d["gain"])
		var tg: float = float(d["target_gain"])
		var spd: float = float(d["fade_speed"])
		if absf(g - tg) > 0.001:
			g = move_toward(g, tg, spd * delta)
			d["gain"] = g
		var eff_gain: float = 0.0 if muted else (g * _duck_gain)
		if eff_gain <= 0.001:
			p.volume_db = SILENT_DB
			if tg <= 0.001 and i != _active_deck_idx:
				d["gain"] = 0.0
				if p.playing:
					p.stop()
				d["track_id"] = ""
		else:
			p.volume_db = float(d["base_db"]) + linear_to_db(eff_gain)

func toggle_mute() -> bool:
	muted = not muted
	if muted:
		for d in _decks:
			(d["player"] as AudioStreamPlayer).volume_db = SILENT_DB
		if _ambient_player != null:
			_ambient_player.volume_db = SILENT_DB
	else:
		if _active_deck_idx < 0 or not (_decks[_active_deck_idx]["player"] as AudioStreamPlayer).playing:
			play_track(current_track if not current_track.is_empty() else "title", true, 0.16)
		else:
			_update_decks(0.0)
		_update_ambient(0.0)
	return muted

func get_current_track_name() -> String:
	var lib: Dictionary = BgmSynth.get_track_library()
	var tr: Dictionary = lib.get(current_track, lib["title"])
	return str(tr.get("name", "Fajar di Pecinan"))

func get_pipeline_info() -> Dictionary:
	var active_id: String = ""
	var is_file: bool = false
	var fading_cnt: int = 0
	for i in range(_decks.size()):
		var d: Dictionary = _decks[i]
		if i == _active_deck_idx:
			active_id = str(d["track_id"])
			is_file = bool(d["is_file"])
		elif float(d["gain"]) > 0.0005:
			fading_cnt += 1
	return {
		"initialized": _decks.size() == 2,
		"current_track": current_track,
		"track_name": get_current_track_name(),
		"active_deck_id": active_id,
		"is_file_deck": is_file,
		"fading_deck_count": fading_cnt,
		"crossfade_sec": crossfade_sec,
		"duck_gain": _duck_gain,
		"duck_phase": _duck_phase,
		"total_tracks": BgmSynth.get_track_library().size(),
		"cached_procedural_count": _wav_cache.size(),
		"offline_wav_bgm_count": _offline_bgm_loaded_count,
		"offline_wav_sfx_count": _sfx_wav_cache.size(),
		"sfx_pool_size": _sfx_pool.size(),
		"bgm_bus_idx": _bgm_bus_idx,
		"bgm_lowpass_hz": get_bgm_lowpass_cutoff(),
		"bgm_muffled": is_modal_muffled(),
		"ambient_mode": _ambient_mode,
		"ambient_playing": is_ambient_playing(),
	}

func duck_bgm(target_level: float = 0.36, hold_sec: float = 0.55, release_sec: float = 0.45) -> void:
	if muted:
		return
	_duck_floor = clampf(target_level, 0.08, 0.92)
	_duck_hold = maxf(0.08, hold_sec)
	_duck_release = maxf(0.10, release_sec)
	_duck_start_gain = _duck_gain
	_duck_phase = "attack"
	_duck_timer = 0.0

func _compute_wav_sample_frames(wav: AudioStreamWAV) -> int:
	if wav == null:
		return 0
	if wav.format == AudioStreamWAV.FORMAT_16_BITS or wav.format == AudioStreamWAV.FORMAT_8_BITS:
		var bytes_per_sample: int = 2 if wav.format == AudioStreamWAV.FORMAT_16_BITS else 1
		var channels: int = 2 if wav.stereo else 1
		return wav.data.size() / maxi(1, bytes_per_sample * channels)
	return int(round(wav.get_length() * float(maxi(1, wav.mix_rate))))

func _load_wav_file(res_path: String, looping: bool = false) -> AudioStreamWAV:
	var wav: AudioStreamWAV = null
	# 1. Prefer ResourceLoader/load() first so exported .pck builds (where raw .wav is packed as .sample) work cleanly
	if ResourceLoader.exists(res_path):
		var res: Resource = load(res_path)
		if res is AudioStreamWAV:
			wav = res as AudioStreamWAV
	# 2. Safe raw-file fallback for unimported dev/headless runs
	if wav == null and FileAccess.file_exists(res_path):
		wav = AudioStreamWAV.load_from_file(ProjectSettings.globalize_path(res_path))
	if wav != null and looping:
		var total_frames: int = _compute_wav_sample_frames(wav)
		wav.loop_mode = AudioStreamWAV.LOOP_FORWARD
		wav.loop_begin = 0
		if total_frames > 0:
			wav.loop_end = total_frames
	return wav

func get_offline_bgm_path(track_id: String) -> String:
	return "%s/bgm_%s.wav" % [BGM_WAV_DIR, track_id]

func get_offline_sfx_path(sfx_id: String) -> String:
	return "%s/sfx_%s.wav" % [SFX_WAV_DIR, sfx_id]

func get_procedural_track_stream(track_id: String) -> AudioStreamWAV:
	var lib: Dictionary = BgmSynth.get_track_library()
	var tid: String = track_id if lib.has(track_id) else "title"
	if _wav_cache.has(tid):
		return _wav_cache[tid] as AudioStreamWAV
	# Prefer pre-rendered offline WAV (instant load, zero runtime CPU spike, 22.05 kHz seamless loop)
	var offline_path: String = get_offline_bgm_path(tid)
	var wav: AudioStreamWAV = _load_wav_file(offline_path, true)
	if wav != null:
		_wav_cache[tid] = wav
		_offline_bgm_loaded_count += 1
		return wav
	# Emergency runtime synth fallback if offline WAV is absent
	wav = BgmSynth.bake_track_wav(tid)
	_wav_cache[tid] = wav
	return wav

func _get_sfx_wav(sfx_id: String) -> AudioStreamWAV:
	if _sfx_wav_cache.has(sfx_id):
		return _sfx_wav_cache[sfx_id] as AudioStreamWAV
	var wav: AudioStreamWAV = _load_wav_file(get_offline_sfx_path(sfx_id), false)
	if wav != null:
		_sfx_wav_cache[sfx_id] = wav
	return wav

func _play_sfx_wav(sfx_id: String, pitch_scale: float = 1.0, vol_offset_db: float = 0.0) -> bool:
	if muted or _sfx_pool.is_empty():
		return true
	var wav: AudioStreamWAV = _get_sfx_wav(sfx_id)
	if wav == null:
		return false
	var sp: AudioStreamPlayer = _sfx_pool[_sfx_pool_idx] as AudioStreamPlayer
	_sfx_pool_idx = (_sfx_pool_idx + 1) % _sfx_pool.size()
	sp.stream = wav
	sp.pitch_scale = clampf(pitch_scale, 0.35, 2.8)
	sp.volume_db = SFX_BASE_DB + vol_offset_db
	sp.play()
	return true

func play_track(track_id: String = "title", force_restart: bool = false, fade_sec: float = -1.0) -> void:
	var lib: Dictionary = BgmSynth.get_track_library()
	var next_id: String = track_id if lib.has(track_id) else "title"

	if not force_restart and current_track == next_id and _active_deck_idx >= 0:
		var cur_d: Dictionary = _decks[_active_deck_idx]
		if str(cur_d["track_id"]) == next_id and (cur_d["player"] as AudioStreamPlayer).playing:
			return

	current_track = next_id
	track_changed.emit(next_id, get_current_track_name())
	if muted:
		return

	var dur: float = crossfade_sec if fade_sec < 0.0 else maxf(0.05, fade_sec)
	var prev_idx: int = _active_deck_idx
	if prev_idx >= 0:
		var pd: Dictionary = _decks[prev_idx]
		pd["target_gain"] = 0.0
		pd["fade_speed"] = 1.0 / dur

	var next_idx: int = 0 if prev_idx != 0 else 1
	var nd: Dictionary = _decks[next_idx]
	var np: AudioStreamPlayer = nd["player"] as AudioStreamPlayer

	var stream: AudioStream = null
	var is_file: bool = false
	var mp3_path: String = str(BgmSynth.TRACK_AUDIO_FILES.get(next_id, ""))
	if not mp3_path.is_empty():
		stream = _load_mp3_cached(mp3_path)
		if stream != null:
			is_file = true
	if stream == null:
		stream = get_procedural_track_stream(next_id)
		is_file = false

	var fade_in_dur: float = dur if prev_idx >= 0 else minf(0.12, dur)
	nd["track_id"] = next_id
	nd["is_file"] = is_file
	nd["base_db"] = FILE_BASE_DB if is_file else SYNTH_BASE_DB
	nd["gain"] = 0.01
	nd["target_gain"] = 1.0
	nd["fade_speed"] = 1.0 / maxf(0.04, fade_in_dur)
	_active_deck_idx = next_idx

	np.stream = stream
	np.volume_db = SILENT_DB
	np.play()

func start_bgm(track_id: String = "") -> void:
	play_track(track_id if not track_id.is_empty() else (current_track if not current_track.is_empty() else "title"))

func play_bgm_file(res_path: String) -> void:
	if res_path.is_empty():
		return
	for tid in BgmSynth.TRACK_AUDIO_FILES.keys():
		if str(BgmSynth.TRACK_AUDIO_FILES[tid]) == res_path:
			play_track(str(tid))
			return
	if _current_bgm_path == res_path and _active_deck_idx >= 0 and (_decks[_active_deck_idx]["player"] as AudioStreamPlayer).playing:
		return
	var stream: AudioStream = _load_mp3_cached(res_path)
	if stream == null:
		return
	_current_bgm_path = res_path
	var prev_idx: int = _active_deck_idx
	if prev_idx >= 0:
		_decks[prev_idx]["target_gain"] = 0.0
		_decks[prev_idx]["fade_speed"] = 1.0 / crossfade_sec
	var next_idx: int = 0 if prev_idx != 0 else 1
	var nd: Dictionary = _decks[next_idx]
	nd["track_id"] = res_path
	nd["is_file"] = true
	nd["base_db"] = FILE_BASE_DB
	nd["gain"] = 0.01
	nd["target_gain"] = 1.0
	nd["fade_speed"] = 1.0 / crossfade_sec
	_active_deck_idx = next_idx
	var np: AudioStreamPlayer = nd["player"] as AudioStreamPlayer
	np.stream = stream
	np.volume_db = SILENT_DB
	np.play()

func stop_bgm() -> void:
	_current_bgm_path = ""
	_active_deck_idx = -1
	_duck_phase = "idle"
	_duck_gain = 1.0
	for d in _decks:
		d["track_id"] = ""
		d["gain"] = 0.0
		d["target_gain"] = 0.0
		var p: AudioStreamPlayer = d["player"] as AudioStreamPlayer
		if p.playing:
			p.stop()
		p.volume_db = SILENT_DB

func _load_mp3_cached(res_path: String) -> AudioStream:
	if _mp3_cache.has(res_path):
		return _mp3_cache[res_path]
	if ResourceLoader.exists(res_path):
		var res: Resource = load(res_path)
		if res is AudioStream:
			if res is AudioStreamMP3:
				(res as AudioStreamMP3).loop = true
			_mp3_cache[res_path] = res
			return res
	if FileAccess.file_exists(res_path):
		var data: PackedByteArray = FileAccess.get_file_as_bytes(res_path)
		if data.size() > 0:
			var mp3: AudioStreamMP3 = AudioStreamMP3.new()
			mp3.data = data
			mp3.loop = true
			_mp3_cache[res_path] = mp3
			return mp3
	return null

# ==============================================================================
# POLYPHONIC PROCEDURAL SFX SYNTHESIZER (30+ SFX — 1:1 PORT OF WEB audio.js)
# ==============================================================================

func _play_sfx_events(events: Array) -> void:
	if muted or events.is_empty() or _sfx_pool.is_empty():
		return
	var max_end: float = 0.05
	for ev in events:
		var d_end: float = float(ev.get("delay", 0.0)) + float(ev.get("dur", 0.1)) + 0.02
		if d_end > max_end:
			max_end = d_end
	var total_frames: int = clampi(int(ceil(max_end * float(SFX_MIX_RATE))), 64, SFX_MIX_RATE * 2)
	var mix: PackedFloat32Array = PackedFloat32Array()
	mix.resize(total_frames)
	mix.fill(0.0)

	for ev in events:
		var kind: String = str(ev.get("kind", "tone"))
		var start_f: int = maxi(0, int(round(float(ev.get("delay", 0.0)) * float(SFX_MIX_RATE))))
		if kind == "kick":
			_mix_sfx_kick(mix, total_frames, start_f, float(ev.get("vol", 0.10)))
		elif kind == "noise":
			_mix_sfx_noise(mix, total_frames, start_f, float(ev.get("dur", 0.07)), float(ev.get("hp", 1800.0)), float(ev.get("vol", 0.045)))
		else:
			_mix_sfx_tone(
				mix, total_frames, start_f,
				float(ev.get("freq", 440.0)),
				float(ev.get("dur", 0.10)),
				str(ev.get("wave", "triangle")),
				float(ev.get("vol", 0.08)),
				float(ev.get("cut", 0.0))
			)

	var pcm: PackedByteArray = PackedByteArray()
	pcm.resize(total_frames * 2)
	for i in range(total_frames):
		var s: float = tanh(mix[i] * 1.4) * 0.90
		pcm.encode_s16(i * 2, clampi(int(round(s * 32767.0)), -32768, 32767))

	var wav: AudioStreamWAV = AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = SFX_MIX_RATE
	wav.stereo = false
	wav.data = pcm

	var sp: AudioStreamPlayer = _sfx_pool[_sfx_pool_idx] as AudioStreamPlayer
	_sfx_pool_idx = (_sfx_pool_idx + 1) % _sfx_pool.size()
	sp.stream = wav
	sp.pitch_scale = 1.0
	sp.volume_db = SFX_BASE_DB
	sp.play()

func _mix_sfx_tone(mix: PackedFloat32Array, total_frames: int, start_f: int, freq: float, dur_sec: float, wave: String, vol: float, cutoff_hz: float) -> void:
	if freq <= 0.0 or start_f >= total_frames:
		return
	var n_frames: int = mini(total_frames - start_f, maxi(1, int(round(dur_sec * float(SFX_MIX_RATE)))))
	var att_frames: int = maxi(1, int(round(0.010 * float(SFX_MIX_RATE))))
	var phase: float = 0.0
	var inc: float = freq / float(SFX_MIX_RATE)
	var lp_alpha: float = clampf((TAU * cutoff_hz) / (TAU * cutoff_hz + float(SFX_MIX_RATE)), 0.05, 1.0) if cutoff_hz > 0.0 else 1.0
	var lp_state: float = 0.0
	var decay_k: float = 4.8 / float(maxi(1, n_frames))
	var amp: float = vol * 3.8

	for i in range(n_frames):
		var raw: float = 0.0
		if wave == "sine": raw = sin(phase * TAU)
		elif wave == "triangle": raw = 4.0 * absf(phase - 0.5) - 1.0
		elif wave == "square": raw = 1.0 if phase < 0.5 else -1.0
		else: raw = 2.0 * phase - 1.0
		lp_state += lp_alpha * (raw - lp_state)
		var env: float = (float(i) / float(att_frames)) if i < att_frames else exp(-float(i - att_frames) * decay_k)
		mix[start_f + i] += lp_state * amp * env
		phase += inc
		if phase >= 1.0:
			phase -= 1.0

func _mix_sfx_kick(mix: PackedFloat32Array, total_frames: int, start_f: int, vol: float) -> void:
	if start_f >= total_frames:
		return
	var n_frames: int = mini(total_frames - start_f, int(round(0.14 * float(SFX_MIX_RATE))))
	var phase: float = 0.0
	var amp: float = vol * 4.5
	for i in range(n_frames):
		var t: float = float(i) / float(maxi(1, n_frames))
		var freq: float = 138.0 * pow(42.0 / 138.0, minf(1.0, t / 0.85))
		mix[start_f + i] += sin(phase * TAU) * amp * exp(-t * 5.2)
		phase += freq / float(SFX_MIX_RATE)
		if phase >= 1.0:
			phase -= 1.0

func _mix_sfx_noise(mix: PackedFloat32Array, total_frames: int, start_f: int, dur_sec: float, hp_hz: float, vol: float) -> void:
	if start_f >= total_frames:
		return
	var n_frames: int = mini(total_frames - start_f, maxi(1, int(round(dur_sec * float(SFX_MIX_RATE)))))
	var rc: float = 1.0 / (TAU * maxf(100.0, hp_hz))
	var dt: float = 1.0 / float(SFX_MIX_RATE)
	var a: float = rc / (rc + dt)
	var prev_in: float = 0.0
	var prev_out: float = 0.0
	var amp: float = vol * 4.0
	for i in range(n_frames):
		var x: float = randf_range(-1.0, 1.0)
		var y: float = a * (prev_out + x - prev_in)
		prev_in = x
		prev_out = y
		var t: float = float(i) / float(maxi(1, n_frames))
		mix[start_f + i] += y * amp * exp(-t * 5.5)

func play_tone(freq: float, duration: float = 0.09, wave: String = "triangle", amp: float = 0.10, delay: float = 0.0, cutoff: float = 0.0) -> void:
	_play_sfx_events([{"kind": "tone", "freq": freq, "dur": duration, "wave": wave, "vol": amp, "delay": delay, "cut": cutoff}])

# ---- CORE & GAMEPLAY SFX ----

func voice_blip(base_pitch: float = 420.0) -> void:
	var jitter: float = randf_range(-22.5, 22.5)
	if _play_sfx_wav("voice_blip", (base_pitch + jitter) / 420.0, -3.5):
		return
	_play_sfx_events([{"kind": "tone", "freq": base_pitch + jitter, "dur": 0.042, "wave": "triangle", "vol": 0.045}])

func click() -> void:
	var micro: float = 1.0 + randf_range(-0.02, 0.02)
	last_sfx_pitch = micro
	if _play_sfx_wav("click", micro, -2.0):
		return
	_play_sfx_events([{"kind": "tone", "freq": 560.0 * micro, "dur": 0.048, "wave": "triangle", "vol": 0.058}])

func coin(streak_hint: int = 0) -> void:
	if _audio_clock - _last_coin_at <= 1.8:
		_coin_streak = mini(COIN_PITCH_LADDER.size() - 1, _coin_streak + 1)
	else:
		_coin_streak = 0
	_last_coin_at = _audio_clock

	var ladder_idx: int = maxi(_coin_streak, clampi(streak_hint, 0, COIN_PITCH_LADDER.size() - 1))
	var organic: float = 1.0 + randf_range(-0.011, 0.011)
	var mult: float = float(COIN_PITCH_LADDER[ladder_idx]) * organic
	last_sfx_pitch = mult

	if _play_sfx_wav("coin_sparkle" if ladder_idx >= 3 else "coin", mult, 0.0):
		return
	var evs: Array = [
		{"kind": "tone", "freq": 987.77 * mult, "dur": 0.075, "wave": "triangle", "vol": 0.088, "delay": 0.0},
		{"kind": "tone", "freq": 1318.51 * mult, "dur": 0.155, "wave": "triangle", "vol": 0.090, "delay": 0.058},
	]
	if ladder_idx >= 3:
		evs.append({"kind": "tone", "freq": 1975.53 * mult, "dur": 0.14, "wave": "sine", "vol": 0.046, "delay": 0.105})
	_play_sfx_events(evs)

func serve(combo_hint: int = 0) -> void:
	var lift: float = 1.0 + float(clampi(combo_hint, 0, 4)) * 0.028 + randf_range(-0.01, 0.01)
	last_sfx_pitch = lift
	if _play_sfx_wav("serve", lift, 0.0):
		return
	_play_sfx_events([
		{"kind": "tone", "freq": 523.25 * lift, "dur": 0.07, "wave": "triangle", "vol": 0.088, "delay": 0.0},
		{"kind": "tone", "freq": 659.25 * lift, "dur": 0.085, "wave": "triangle", "vol": 0.088, "delay": 0.058},
		{"kind": "tone", "freq": 783.99 * lift, "dur": 0.13, "wave": "triangle", "vol": 0.090, "delay": 0.116},
	])

func hit() -> void:
	var micro: float = 1.0 + randf_range(-0.025, 0.025)
	if _play_sfx_wav("hit", micro, 0.0):
		return
	_play_sfx_events([
		{"kind": "tone", "freq": 220.0 * micro, "dur": 0.07, "wave": "sawtooth", "vol": 0.088, "delay": 0.0, "cut": 1400.0},
		{"kind": "tone", "freq": 330.0 * micro, "dur": 0.06, "wave": "square", "vol": 0.068, "delay": 0.04, "cut": 1800.0},
	])

func error() -> void:
	if _play_sfx_wav("error", 1.0, 0.0):
		return
	_play_sfx_events([
		{"kind": "tone", "freq": 210.0, "dur": 0.12, "wave": "sawtooth", "vol": 0.088, "delay": 0.0, "cut": 1100.0},
		{"kind": "tone", "freq": 155.0, "dur": 0.16, "wave": "sawtooth", "vol": 0.088, "delay": 0.10, "cut": 900.0},
	])

func stamp() -> void:
	if _play_sfx_wav("stamp", 1.0, 0.5):
		return
	_play_sfx_events([
		{"kind": "kick", "vol": 0.11, "delay": 0.0},
		{"kind": "tone", "freq": 145.0, "dur": 0.08, "wave": "square", "vol": 0.095, "delay": 0.0, "cut": 1000.0},
		{"kind": "tone", "freq": 95.0, "dur": 0.11, "wave": "triangle", "vol": 0.095, "delay": 0.04},
	])

func dramatic() -> void:
	if _play_sfx_wav("dramatic", 1.0, 0.0):
		return
	_play_sfx_events([
		{"kind": "tone", "freq": 196.0, "dur": 0.25, "wave": "sawtooth", "vol": 0.08, "delay": 0.0, "cut": 1200.0},
		{"kind": "tone", "freq": 185.0, "dur": 0.35, "wave": "sawtooth", "vol": 0.08, "delay": 0.15, "cut": 1100.0},
	])

func win() -> void:
	if _play_sfx_wav("win", 1.0, 0.5):
		return
	var notes: Array = [523.25, 659.25, 783.99, 1046.5]
	var evs: Array = []
	for i in range(notes.size()):
		evs.append({"kind": "tone", "freq": float(notes[i]), "dur": 0.19, "wave": "triangle", "vol": 0.095, "delay": float(i) * 0.085})
	_play_sfx_events(evs)

func lose() -> void:
	if _play_sfx_wav("lose", 1.0, 0.0):
		return
	var notes: Array = [392.0, 349.23, 311.13, 261.63]
	var evs: Array = []
	for i in range(notes.size()):
		evs.append({"kind": "tone", "freq": float(notes[i]), "dur": 0.22, "wave": "sawtooth", "vol": 0.07, "delay": float(i) * 0.12, "cut": 1200.0})
	_play_sfx_events(evs)

func combo(streak: int = 2) -> void:
	var idx: int = clampi(streak - 2, 0, COMBO_SCALE.size() - 1)
	var micro: float = 1.0 + randf_range(-0.018, 0.018)
	var freq: float = float(COMBO_SCALE[idx]) * micro
	last_sfx_pitch = freq / float(COMBO_SCALE[0])
	if _play_sfx_wav("combo", last_sfx_pitch, 0.0):
		return
	var harm: float = 1.5 if streak >= 6 else 1.25
	var evs: Array = [
		{"kind": "tone", "freq": freq, "dur": 0.095, "wave": "triangle", "vol": 0.085, "delay": 0.0},
		{"kind": "tone", "freq": freq * harm, "dur": 0.135, "wave": "sine", "vol": 0.072, "delay": 0.05},
	]
	if streak >= 5:
		evs.append({"kind": "tone", "freq": freq * 2.0, "dur": 0.16, "wave": "sine", "vol": 0.048, "delay": 0.095})
	_play_sfx_events(evs)

func vip() -> void:
	if _play_sfx_wav("vip", 1.0, 0.5):
		return
	var notes: Array = [659.25, 783.99, 987.77, 1318.51]
	var evs: Array = []
	for i in range(notes.size()):
		evs.append({"kind": "tone", "freq": float(notes[i]), "dur": 0.16, "wave": "sine", "vol": 0.085, "delay": float(i) * 0.065})
	_play_sfx_events(evs)

func purr() -> void:
	if _play_sfx_wav("purr", 1.0, -1.0):
		return
	_play_sfx_events([
		{"kind": "tone", "freq": 190.0, "dur": 0.14, "wave": "triangle", "vol": 0.060, "delay": 0.0},
		{"kind": "tone", "freq": 230.0, "dur": 0.14, "wave": "triangle", "vol": 0.055, "delay": 0.09},
		{"kind": "tone", "freq": 540.0, "dur": 0.09, "wave": "sine", "vol": 0.050, "delay": 0.17},
	])

func achievement() -> void:
	if _play_sfx_wav("achievement", 1.0, 0.5):
		return
	var chord: Array = [523.25, 659.25, 783.99, 1046.5, 1318.51]
	var evs: Array = []
	for i in range(chord.size()):
		evs.append({"kind": "tone", "freq": float(chord[i]), "dur": 0.28, "wave": "triangle", "vol": 0.092, "delay": float(i) * 0.07})
	_play_sfx_events(evs)

func anime_cut_in() -> void:
	if _play_sfx_wav("anime_cut_in", 1.0, 0.5):
		return
	_play_sfx_events([
		{"kind": "tone", "freq": 220.0, "dur": 0.08, "wave": "sawtooth", "vol": 0.10, "delay": 0.0, "cut": 1600.0},
		{"kind": "tone", "freq": 880.0, "dur": 0.09, "wave": "triangle", "vol": 0.10, "delay": 0.03},
		{"kind": "tone", "freq": 1760.0, "dur": 0.18, "wave": "sine", "vol": 0.095, "delay": 0.06},
	])

func anime_twinkle() -> void:
	if _play_sfx_wav("anime_twinkle", 1.0, 0.0):
		return
	_play_sfx_events([
		{"kind": "tone", "freq": 1567.98, "dur": 0.11, "wave": "sine", "vol": 0.088, "delay": 0.0},
		{"kind": "tone", "freq": 2093.0, "dur": 0.24, "wave": "sine", "vol": 0.095, "delay": 0.07},
	])

func anime_shock() -> void:
	if _play_sfx_wav("anime_shock", 1.0, 0.5):
		return
	_play_sfx_events([
		{"kind": "kick", "vol": 0.11, "delay": 0.0},
		{"kind": "tone", "freq": 130.81, "dur": 0.34, "wave": "sawtooth", "vol": 0.092, "delay": 0.0, "cut": 1000.0},
		{"kind": "tone", "freq": 138.59, "dur": 0.34, "wave": "sawtooth", "vol": 0.082, "delay": 0.02, "cut": 1000.0},
		{"kind": "tone", "freq": 98.0, "dur": 0.42, "wave": "triangle", "vol": 0.095, "delay": 0.05},
	])

# ---- CINEMATIC CUTSCENE SFX (WITH AUTOMATIC BGM DUCKING) ----

func cutscene_transition(type: String = "cross_dissolve") -> void:
	if type == "slash_wipe":
		_play_sfx_events([
			{"kind": "noise", "dur": 0.11, "hp": 2400.0, "vol": 0.048, "delay": 0.0},
			{"kind": "tone", "freq": 620.0, "dur": 0.09, "wave": "triangle", "vol": 0.068, "delay": 0.0, "cut": 2600.0},
			{"kind": "tone", "freq": 987.77, "dur": 0.14, "wave": "sine", "vol": 0.055, "delay": 0.04},
		])
	elif type == "dip_to_black":
		duck_bgm(0.42, 0.42, 0.38)
		_play_sfx_events([
			{"kind": "tone", "freq": 196.0, "dur": 0.28, "wave": "sine", "vol": 0.058, "delay": 0.0, "cut": 900.0},
			{"kind": "tone", "freq": 293.66, "dur": 0.34, "wave": "triangle", "vol": 0.045, "delay": 0.08, "cut": 1200.0},
		])
	else:
		_play_sfx_events([
			{"kind": "tone", "freq": 440.0, "dur": 0.22, "wave": "sine", "vol": 0.038, "delay": 0.0, "cut": 1800.0},
			{"kind": "tone", "freq": 659.25, "dur": 0.28, "wave": "sine", "vol": 0.034, "delay": 0.06, "cut": 2000.0},
		])

func beat_pause_sting(mood: String = "dramatic") -> void:
	duck_bgm(0.32, 0.55, 0.40)
	if mood == "warm":
		_play_sfx_events([{"kind": "tone", "freq": 523.25, "dur": 0.32, "wave": "sine", "vol": 0.042, "delay": 0.0, "cut": 1800.0}])
	else:
		_play_sfx_events([
			{"kind": "tone", "freq": 146.83, "dur": 0.32, "wave": "triangle", "vol": 0.055, "delay": 0.0, "cut": 750.0},
			{"kind": "tone", "freq": 220.0, "dur": 0.28, "wave": "sine", "vol": 0.034, "delay": 0.04, "cut": 1100.0},
		])

func gavel_slam() -> void:
	duck_bgm(0.28, 0.65, 0.45)
	if _play_sfx_wav("gavel_slam", 1.0, 1.0):
		return
	_play_sfx_events([
		{"kind": "kick", "vol": 0.11, "delay": 0.0},
		{"kind": "tone", "freq": 155.0, "dur": 0.09, "wave": "triangle", "vol": 0.11, "delay": 0.0, "cut": 900.0},
		{"kind": "tone", "freq": 92.0, "dur": 0.13, "wave": "sine", "vol": 0.12, "delay": 0.0, "cut": 550.0},
		{"kind": "tone", "freq": 410.0, "dur": 0.045, "wave": "square", "vol": 0.05, "delay": 0.0, "cut": 1500.0},
		{"kind": "tone", "freq": 155.0, "dur": 0.09, "wave": "triangle", "vol": 0.096, "delay": 0.16, "cut": 900.0},
		{"kind": "tone", "freq": 92.0, "dur": 0.13, "wave": "sine", "vol": 0.105, "delay": 0.16, "cut": 550.0},
		{"kind": "tone", "freq": 410.0, "dur": 0.045, "wave": "square", "vol": 0.044, "delay": 0.16, "cut": 1500.0},
	])

func impact_hit() -> void:
	duck_bgm(0.35, 0.32, 0.32)
	if _play_sfx_wav("impact_hit", 1.0, 0.8):
		return
	_play_sfx_events([
		{"kind": "kick", "vol": 0.12, "delay": 0.0},
		{"kind": "noise", "dur": 0.08, "hp": 1600.0, "vol": 0.045, "delay": 0.0},
		{"kind": "tone", "freq": 185.0, "dur": 0.12, "wave": "sawtooth", "vol": 0.082, "delay": 0.0, "cut": 1150.0},
		{"kind": "tone", "freq": 293.66, "dur": 0.08, "wave": "triangle", "vol": 0.068, "delay": 0.03, "cut": 1800.0},
	])

func cg_reveal() -> void:
	duck_bgm(0.50, 0.70, 0.60)
	if _play_sfx_wav("cg_reveal", 1.0, 0.0):
		return
	var notes: Array = [261.63, 329.63, 392.0, 493.88, 587.33]
	var evs: Array = []
	for i in range(notes.size()):
		evs.append({"kind": "tone", "freq": float(notes[i]), "dur": 0.48, "wave": "sine", "vol": 0.048, "delay": float(i) * 0.075, "cut": 2200.0})
	_play_sfx_events(evs)

func anime_victory_fanfare() -> void:
	duck_bgm(0.32, 0.85, 0.55)
	if _play_sfx_wav("anime_victory_fanfare", 1.0, 0.8):
		return
	_play_sfx_events([
		{"kind": "kick", "vol": 0.12, "delay": 0.0},
		{"kind": "tone", "freq": 523.25, "dur": 0.14, "wave": "triangle", "vol": 0.088, "delay": 0.0, "cut": 2600.0},
		{"kind": "tone", "freq": 659.25, "dur": 0.14, "wave": "triangle", "vol": 0.088, "delay": 0.09, "cut": 2600.0},
		{"kind": "tone", "freq": 783.99, "dur": 0.16, "wave": "triangle", "vol": 0.088, "delay": 0.18, "cut": 2600.0},
		{"kind": "tone", "freq": 1046.5, "dur": 0.42, "wave": "triangle", "vol": 0.088, "delay": 0.28, "cut": 2600.0},
		{"kind": "tone", "freq": 783.99, "dur": 0.36, "wave": "triangle", "vol": 0.088, "delay": 0.28, "cut": 2600.0},
		{"kind": "tone", "freq": 1318.51, "dur": 0.38, "wave": "sine", "vol": 0.055, "delay": 0.32},
	])

func anime_record_scratch() -> void:
	duck_bgm(0.22, 0.80, 0.50)
	if _play_sfx_wav("anime_record_scratch", 1.0, 0.5):
		return
	_play_sfx_events([
		{"kind": "noise", "dur": 0.14, "hp": 1800.0, "vol": 0.065, "delay": 0.0},
		{"kind": "tone", "freq": 740.0, "dur": 0.06, "wave": "sawtooth", "vol": 0.085, "delay": 0.0, "cut": 2200.0},
		{"kind": "tone", "freq": 390.0, "dur": 0.07, "wave": "sawtooth", "vol": 0.082, "delay": 0.05, "cut": 1400.0},
		{"kind": "tone", "freq": 180.0, "dur": 0.11, "wave": "sawtooth", "vol": 0.078, "delay": 0.11, "cut": 900.0},
	])

func anime_bass_drop() -> void:
	duck_bgm(0.24, 0.90, 0.60)
	if _play_sfx_wav("anime_bass_drop", 1.0, 1.0):
		return
	_play_sfx_events([
		{"kind": "kick", "vol": 0.14, "delay": 0.0},
		{"kind": "tone", "freq": 98.0, "dur": 0.46, "wave": "sine", "vol": 0.12, "delay": 0.0, "cut": 240.0},
		{"kind": "tone", "freq": 65.41, "dur": 0.58, "wave": "triangle", "vol": 0.10, "delay": 0.06, "cut": 200.0},
		{"kind": "tone", "freq": 233.08, "dur": 0.42, "wave": "sine", "vol": 0.045, "delay": 0.10, "cut": 900.0},
		{"kind": "tone", "freq": 277.18, "dur": 0.42, "wave": "sine", "vol": 0.040, "delay": 0.14, "cut": 900.0},
	])

# ---- MINIGAME TACTILE SFX ----

func mg_combo(streak: int = 1) -> void:
	var s: int = clampi(streak, 1, 10)
	var idx: int = mini(COMBO_SCALE.size() - 1, s - 1)
	var micro: float = 1.0 + randf_range(-0.018, 0.018)
	var base: float = float(COMBO_SCALE[idx]) * micro
	last_sfx_pitch = base / float(COMBO_SCALE[0])
	if _play_sfx_wav("combo", last_sfx_pitch, 0.0):
		return
	var evs: Array = [
		{"kind": "tone", "freq": base, "dur": 0.085, "wave": "triangle", "vol": 0.088, "delay": 0.0},
		{"kind": "tone", "freq": base * 1.25, "dur": 0.125, "wave": "sine", "vol": 0.076, "delay": 0.045},
	]
	if s >= 4:
		evs.append({"kind": "tone", "freq": base * 1.5, "dur": 0.14, "wave": "sine", "vol": 0.058, "delay": 0.085})
	if s >= 6:
		evs.append({"kind": "tone", "freq": base * 2.0, "dur": 0.17, "wave": "triangle", "vol": 0.046, "delay": 0.115})
	_play_sfx_events(evs)

func mg_success(accent: int = 1) -> void:
	var lift: float = 1.0 + float(clampi(accent - 1, 0, 4)) * 0.045
	last_sfx_pitch = lift
	if _play_sfx_wav("mg_success", lift, 0.0):
		return
	_play_sfx_events([
		{"kind": "tone", "freq": 783.99 * lift, "dur": 0.08, "wave": "triangle", "vol": 0.085, "delay": 0.0},
		{"kind": "tone", "freq": 1046.5 * lift, "dur": 0.14, "wave": "sine", "vol": 0.090, "delay": 0.055},
		{"kind": "tone", "freq": 1567.98 * lift, "dur": 0.16, "wave": "sine", "vol": 0.052, "delay": 0.105},
	])

func mg_buzz() -> void:
	last_sfx_pitch = 0.72
	if _play_sfx_wav("mg_buzz", 1.0, 0.0):
		return
	_play_sfx_events([
		{"kind": "tone", "freq": 172.0, "dur": 0.10, "wave": "square", "vol": 0.078, "delay": 0.0, "cut": 820.0},
		{"kind": "tone", "freq": 126.0, "dur": 0.15, "wave": "sawtooth", "vol": 0.085, "delay": 0.075, "cut": 680.0},
	])

func mg_heartbeat(urgency: float = 0.6) -> bool:
	if muted:
		return false
	var u: float = clampf(urgency, 0.0, 1.0)
	var min_interval: float = 0.68 - u * 0.24
	if _audio_clock - _last_heartbeat_at < min_interval:
		return false
	_last_heartbeat_at = _audio_clock
	if _play_sfx_wav("mg_heartbeat", 0.92 + u * 0.18, -2.0 + u * 2.5):
		return true
	var vol: float = 0.075 + u * 0.05
	_play_sfx_events([
		{"kind": "tone", "freq": 74.0, "dur": 0.09, "wave": "sine", "vol": vol, "delay": 0.0, "cut": 220.0},
		{"kind": "tone", "freq": 62.0, "dur": 0.12, "wave": "sine", "vol": vol * 0.85, "delay": 0.145, "cut": 200.0},
	])
	return true

func mg_whoosh(direction: int = 1) -> void:
	if muted:
		return
	var dir: int = 1 if direction >= 0 else -1
	if _play_sfx_wav("mg_whoosh_in" if dir > 0 else "mg_whoosh_out", 1.0, -1.0):
		return
	var start_f: float = 320.0 if dir > 0 else 620.0
	var end_f: float = 680.0 if dir > 0 else 280.0
	_play_sfx_events([
		{"kind": "noise", "dur": 0.11, "hp": 1400.0 if dir > 0 else 950.0, "vol": 0.042, "delay": 0.0},
		{"kind": "tone", "freq": start_f, "dur": 0.07, "wave": "triangle", "vol": 0.055, "delay": 0.0, "cut": 1800.0},
		{"kind": "tone", "freq": end_f, "dur": 0.09, "wave": "sine", "vol": 0.050, "delay": 0.045, "cut": 2200.0},
	])

# ---- BACKWARD-COMPATIBLE ALIASES USED ACROSS EXISTING SCREENS ----

func play_click() -> void: click()
func play_coin(streak_hint: int = 0) -> void: coin(streak_hint)
func play_error() -> void: error()
func play_success() -> void: win()
func play_boost() -> void: anime_cut_in()
func play_vip() -> void: vip()
func play_cat() -> void: purr()
