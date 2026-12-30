class_name StoryScreen
extends Control
## KOHPITIAM — Native Godot 4.8 (gl_compatibility) Anime Cinematography Cutscene Engine
## Batch A Native Upgrade + 100% Web Parity:
## - Isolated SubViewport (CinemaStageViewport) + native Camera2D (smooth pan, zoom, directional shake, Dutch angle)
## - Zero extra CanvasLayer on root viewport -> 100% immune to conflicts with HudBar, Modals, ToastPanel & DevLauncher
## - 3-Layer Parallax (Background 0.55x / Midground Actors 1.0x / Foreground Atmosphere 1.32x)
## - Lightweight GL-Compatibility Shaders: cinema_grade_impact.gdshader (Golden Hour / Cool Gloom + Vignette + Impact Frame)
##   & cinema_speedlines.gdshader (GPU Radial Anime Speedlines)
## - Native GPUParticles2D Suite: RainParticles, VictorySparkleParticles, FloatingDustParticles
## - Tween-Animated Cinematic Black Letterbox Bars (slide-in / slide-out)
## - Organic Eye Blink & 3-State Typewriter Lip-Sync on both Stage Actors and Dialogue Portrait
## - Full 9 Opening/Story/Climax Cutscenes + 24 Post-Minigame Win/Lose Storyboards + Dramatic Beat Pauses

signal proceed_requested
signal choice_feedback(msg: String)

const STORY_DATA_PATH: String = "res://data/story_cutscenes.json"
const STAGE_W: float = 1280.0
const STAGE_H: float = 720.0

static var _story_json_cache: Dictionary = {}

# Playback mode & script data
var _script: Dictionary = {}
var _lines: Array = []
var _line_idx: int = 0
var _is_post_minigame: bool = false
var _is_preview: bool = false
var _post_phase: String = "beat" # "impact" | "cutin" | "beat"
var _post_phase_t: float = 0.0
var _post_impact_sfx_fired: bool = false
var _post_cutin_sfx_fired: bool = false
var _summary_revealed: bool = false
var _post_headline: String = ""
var _post_summary_text: String = ""

# Title card & VN modes
var _show_chapter_card: bool = false
var _title_card_t: float = 0.0
var _auto_mode: bool = false
var _auto_wait_t: float = 0.0
var _log_open: bool = false
var _dialogue_log: Array = []

# Timers & animation state
var _anim_t: float = 0.0
var _scene_t: float = 0.0
var _line_t: float = 0.0
var _shake_t: float = 0.0
var _shake_dur: float = 0.34
var _shake_dir: Vector2 = Vector2(1.0, 0.25)
var _shake_strength: float = 10.0
var _beat_pause_t: float = 0.0
var _punct_pause_t: float = 0.0
var _speaker_slide: float = 0.0

# Effects state
var _impact_t: float = -1.0
var _impact_dur: float = 0.14
var _impact_word: String = ""
var _impact_accent: Color = Color("#F5B841")

var _sfx_callout_t: float = -1.0
var _sfx_callout_dur: float = 1.25
var _sfx_callout_text: String = ""
var _sfx_callout_color: Color = Color("#FAD4A6")
var _sfx_callout_norm_pos: Vector2 = Vector2(0.68, 0.25)
var _sfx_callout_rot: float = -0.11

var _cut_in_t: float = -1.0
var _cut_in_dur: float = 0.90
var _cut_in_label: String = ""
var _cut_in_actor: String = "awen"
var _cut_in_accent: Color = Color("#F5B841")
var _cut_in_from_right: bool = false

var _choice_fb_t: float = -1.0
var _choice_fb_dur: float = 1.70
var _choice_fb_text: String = ""

# Scene transitions (with true dip_to_black midpoint swap!)
var _trans_type: String = ""
var _trans_t: float = -1.0
var _trans_dur: float = 0.44
var _trans_swapped: bool = true
var _pending_line: Dictionary = {}

# Mood grading interpolation (mood_from -> mood_to)
var _current_scene: String = "kopitiam_dawn"
var _mood_from: String = "dawn"
var _mood_to: String = "dawn"
var _mood_blend: float = 1.0
var _mood_dur: float = 1.6

# Native Camera2D smooth targets
var _cam_zoom: float = 1.06
var _cam_pan_x: float = 0.0
var _cam_pan_y: float = 4.0
var _cam_rot: float = 0.0
var _cam_bar_h: float = 24.0
var _letterbox_target_h: float = -1.0
var _letterbox_tween: Tween = null
var _speedlines_intensity: float = 0.0

# Cast tracking (shot-reverse-shot matching cutsceneEngine.js)
var _left_actor: String = "awen"
var _right_actor: String = ""
var _active_portrait_id: String = "awen"

# Typewriter + lip-sync + organic eye blink
var _type_chars: float = 0.0
var _last_blip_idx: int = -1
var _full_text: String = ""
var _typing_done: bool = true
var _waiting_choice: bool = false
var _choice_pulse_t: float = 0.0
var _mouth_open: int = 0
var _blink_cooldown: float = 2.4
var _blink_t: float = 0.0
var _blink_dur: float = 0.13
var _blink_alpha: float = 0.0
var _bg_tex: Texture2D = null

# Native Godot 4.8 Isolated SubViewport Cinema Pipeline (ZERO root CanvasLayer!)
var _stage_viewport: SubViewport = null
var _stage_world: Node2D = null
var _bg_parallax: Node2D = null
var _mid_parallax: Node2D = null
var _fg_parallax: Node2D = null
var _stage_camera: Camera2D = null
var _particles_root: Node2D = null
var _rain_particles: GPUParticles2D = null
var _sparkle_particles: GPUParticles2D = null
var _dust_particles: GPUParticles2D = null

var _stage_display: TextureRect = null
var _grade_mat: ShaderMaterial = null
var _speedlines_overlay: ColorRect = null
var _speedlines_mat: ShaderMaterial = null
var _cinema_overlay: Control = null
var _letterbox_top: ColorRect = null
var _letterbox_bottom: ColorRect = null

# UI nodes
var _chapter_overlay: ColorRect = null
var _log_drawer: PanelContainer = null
var _log_vbox: VBoxContainer = null
var _log_scroll: ScrollContainer = null
var _dlg_panel: PanelContainer = null
var _speaker_lbl: Label = null
var _step_lbl: Label = null
var _auto_pill: PanelContainer = null
var _text_lbl: Label = null
var _portrait_holder: CenterContainer = null
var _portrait_anim_overlay: Control = null
var _choices_panel: PanelContainer = null
var _choices_vb: VBoxContainer = null
var _summary_panel: PanelContainer = null
var _summary_title_lbl: Label = null
var _summary_body_lbl: Label = null
var _summary_icon: TextureRect = null
var _summary_cont_btn: Button = null
var _next_btn: Button = null
var _header_badge_lbl: Label = null
var _header_loc_lbl: Label = null
var _header_icon: TextureRect = null
var _btn_auto: Button = null
var _btn_log: Button = null
var _btn_skip: Button = null

# ==============================================================================
# JSON DATA LOADER (SINGLE SOURCE OF TRUTH FROM res://data/story_cutscenes.json)
# ==============================================================================

static func _ensure_story_data() -> Dictionary:
	if not _story_json_cache.is_empty():
		return _story_json_cache
	if not FileAccess.file_exists(STORY_DATA_PATH):
		push_error("[StoryScreen] Missing exported JSON: %s" % STORY_DATA_PATH)
		return {}
	var f: FileAccess = FileAccess.open(STORY_DATA_PATH, FileAccess.READ)
	if f == null:
		return {}
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	if typeof(parsed) == TYPE_DICTIONARY:
		_story_json_cache = parsed as Dictionary
	return _story_json_cache

static func is_loaded_from_json() -> bool:
	var data: Dictionary = _ensure_story_data()
	return int(data.get("count", 0)) >= 9

static func get_story_cutscenes_data() -> Dictionary:
	return _ensure_story_data()

static func get_timing(key: String, fallback: float) -> float:
	var data: Dictionary = _ensure_story_data()
	var t_dict: Dictionary = data.get("timing", {}) as Dictionary
	return float(t_dict.get(key, fallback))

static func get_scene_bg_path(scene_id: String) -> String:
	var data: Dictionary = _ensure_story_data()
	var s_map: Dictionary = data.get("scene_bg_map", {}) as Dictionary
	if s_map.has(scene_id):
		return str(s_map[scene_id])
	if scene_id == "street_front":
		return "res://assets/art/bg_cutscene_street.webp"
	if scene_id == "bank_office":
		return "res://assets/art/bg_cutscene_bank.webp"
	return "res://assets/art/bg_cutscene_dawn.webp"

static func get_named_cutscene_script(script_key: String) -> Dictionary:
	var data: Dictionary = _ensure_story_data()
	var scripts: Dictionary = data.get("scripts", {}) as Dictionary
	if scripts.has(script_key):
		return (scripts[script_key] as Dictionary).duplicate(true)
	if scripts.has("day1"):
		return (scripts["day1"] as Dictionary).duplicate(true)
	return {}

static func get_cutscene_script(day_num: int, mode_str: String = "story") -> Dictionary:
	if mode_str == "sandbox":
		return get_named_cutscene_script("sandbox")
	var clamped_day: int = clampi(day_num, 1, 7)
	return get_named_cutscene_script("day%d" % clamped_day)

# ==============================================================================
# LIFECYCLE, NATIVE CINEMA PIPELINE & PUBLIC LAUNCH APIS
# ==============================================================================

func _ready() -> void:
	_build_cinema_stage_pipeline()
	_build_static_ui()

func _build_cinema_stage_pipeline() -> void:
	if _stage_viewport != null:
		return

	# 1. Isolated SubViewport: completely separates Camera2D transforms & particles from Main HUD / Modals
	_stage_viewport = SubViewport.new()
	_stage_viewport.name = "CinemaStageViewport"
	_stage_viewport.size = Vector2i(int(STAGE_W), int(STAGE_H))
	_stage_viewport.disable_3d = true
	_stage_viewport.world_2d = World2D.new()
	_stage_viewport.transparent_bg = false
	_stage_viewport.handle_input_locally = false
	_stage_viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(_stage_viewport)

	_stage_world = Node2D.new()
	_stage_world.name = "StageWorld"
	_stage_viewport.add_child(_stage_world)

	# 2. Three Parallax Depth Layers (Background 0.55x, Midground Actors 1.0x, Foreground 1.32x)
	_bg_parallax = Node2D.new()
	_bg_parallax.name = "BgParallaxLayer"
	_bg_parallax.z_index = 0
	_bg_parallax.draw.connect(_draw_bg_parallax)
	_stage_world.add_child(_bg_parallax)

	_mid_parallax = Node2D.new()
	_mid_parallax.name = "MidParallaxLayer"
	_mid_parallax.z_index = 10
	_mid_parallax.draw.connect(_draw_mid_parallax)
	_stage_world.add_child(_mid_parallax)

	# 3. Native GPUParticles2D Suite inside isolated SubViewport
	_particles_root = Node2D.new()
	_particles_root.name = "StageParticles"
	_particles_root.z_index = 18
	_stage_world.add_child(_particles_root)

	var st_sz: Vector2 = Vector2(STAGE_W, STAGE_H)
	_dust_particles = CinemaFx.create_dust_particles(st_sz)
	_particles_root.add_child(_dust_particles)
	_sparkle_particles = CinemaFx.create_victory_sparkle_particles(st_sz)
	_particles_root.add_child(_sparkle_particles)
	_rain_particles = CinemaFx.create_rain_particles(st_sz)
	_particles_root.add_child(_rain_particles)

	_fg_parallax = Node2D.new()
	_fg_parallax.name = "FgParallaxLayer"
	_fg_parallax.z_index = 24
	_fg_parallax.draw.connect(_draw_fg_parallax)
	_stage_world.add_child(_fg_parallax)

	# 4. Native Godot Camera2D (smooth pan, dramatic zoom, directional shake, Dutch angle)
	_stage_camera = Camera2D.new()
	_stage_camera.name = "StageCamera"
	_stage_camera.anchor_mode = Camera2D.ANCHOR_MODE_DRAG_CENTER
	_stage_camera.ignore_rotation = false
	_stage_camera.position = Vector2(STAGE_W * 0.5, STAGE_H * 0.5)
	_stage_camera.zoom = Vector2(1.06, 1.06)
	_stage_camera.enabled = true
	_stage_viewport.add_child(_stage_camera)
	_stage_camera.make_current()

	# 5. StageDisplay TextureRect with GL-Compatibility Grading + Vignette + Gloom + Impact Frame Shader
	_stage_display = TextureRect.new()
	_stage_display.name = "StageDisplay"
	_stage_display.set_anchors_preset(Control.PRESET_FULL_RECT)
	_stage_display.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_stage_display.stretch_mode = TextureRect.STRETCH_SCALE
	_stage_display.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_stage_display.texture = _stage_viewport.get_texture()
	_grade_mat = CinemaFx.create_grade_impact_material()
	_stage_display.material = _grade_mat
	add_child(_stage_display)

	# 6. GPU Radial Anime Speedlines Overlay
	_speedlines_overlay = ColorRect.new()
	_speedlines_overlay.name = "SpeedlinesOverlay"
	_speedlines_overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	_speedlines_overlay.color = Color.WHITE
	_speedlines_overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_speedlines_mat = CinemaFx.create_speedlines_material()
	_speedlines_overlay.material = _speedlines_mat
	add_child(_speedlines_overlay)

	# 7. Crisp Screen-Space Cinema Overlay (Cut-Ins, Callouts, Choice Pill, Scene Transitions)
	_cinema_overlay = Control.new()
	_cinema_overlay.name = "CinemaOverlayCanvas"
	_cinema_overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	_cinema_overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_cinema_overlay.draw.connect(_draw_cinema_overlay)
	add_child(_cinema_overlay)

	# 8. Cinematic Black Letterbox Bars (Tween Slide-In / Slide-Out)
	_letterbox_top = ColorRect.new()
	_letterbox_top.name = "LetterboxTop"
	_letterbox_top.color = Color(0.025, 0.018, 0.018, 0.96)
	_letterbox_top.set_anchors_preset(Control.PRESET_TOP_WIDE)
	_letterbox_top.offset_top = 0.0
	_letterbox_top.offset_bottom = 0.0
	_letterbox_top.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_letterbox_top)

	_letterbox_bottom = ColorRect.new()
	_letterbox_bottom.name = "LetterboxBottom"
	_letterbox_bottom.color = Color(0.025, 0.018, 0.018, 0.96)
	_letterbox_bottom.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	_letterbox_bottom.offset_top = 0.0
	_letterbox_bottom.offset_bottom = 0.0
	_letterbox_bottom.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_letterbox_bottom)

func get_cinema_pipeline_info() -> Dictionary:
	return {
		"subviewport": _stage_viewport,
		"camera": _stage_camera,
		"bg_parallax": _bg_parallax,
		"mid_parallax": _mid_parallax,
		"fg_parallax": _fg_parallax,
		"rain_particles": _rain_particles,
		"sparkle_particles": _sparkle_particles,
		"dust_particles": _dust_particles,
		"grade_material": _grade_mat,
		"speedlines_material": _speedlines_mat,
		"letterbox_top": _letterbox_top,
		"letterbox_bottom": _letterbox_bottom,
		"stage_display": _stage_display,
		"letterbox_target_h": _letterbox_target_h,
		"blink_alpha": _blink_alpha,
		"mouth_open": _mouth_open,
	}

func _animate_letterbox_to(target_h: float, duration: float = 0.36, force_snap: bool = false) -> void:
	if _letterbox_top == null or _letterbox_bottom == null:
		return
	var clamped_top: float = maxf(0.0, target_h)
	var clamped_bot: float = maxf(18.0, clamped_top * 0.68) if clamped_top > 1.0 else 0.0
	if not force_snap and absf(clamped_top - _letterbox_target_h) < 0.5:
		return
	_letterbox_target_h = clamped_top
	_cam_bar_h = clamped_top

	if _letterbox_tween != null and _letterbox_tween.is_valid():
		_letterbox_tween.kill()
		_letterbox_tween = null

	if force_snap or DisplayServer.get_name() == "headless" or not is_inside_tree():
		_letterbox_top.offset_bottom = clamped_top
		_letterbox_bottom.offset_top = -clamped_bot
		return

	_letterbox_tween = create_tween()
	_letterbox_tween.set_parallel(true)
	_letterbox_tween.set_ease(Tween.EASE_OUT)
	_letterbox_tween.set_trans(Tween.TRANS_CUBIC)
	_letterbox_tween.tween_property(_letterbox_top, "offset_bottom", clamped_top, maxf(0.08, duration))
	_letterbox_tween.tween_property(_letterbox_bottom, "offset_top", -clamped_bot, maxf(0.08, duration))

func _trigger_directional_shake(dir: Vector2, strength: float, duration: float) -> void:
	_shake_dir = dir.normalized() if dir.length_squared() > 0.0001 else Vector2(1.0, 0.25).normalized()
	_shake_strength = maxf(2.0, strength)
	_shake_dur = maxf(0.10, duration)
	_shake_t = _shake_dur

func show_script(script_dict: Dictionary) -> void:
	_script = script_dict.duplicate(true)
	_lines = (_script.get("lines", []) as Array).duplicate(true)
	_line_idx = 0
	_is_post_minigame = bool(_script.get("is_post_minigame", false))
	_is_preview = bool(_script.get("is_preview", false))
	_post_headline = str(_script.get("headline", "Krisis Lapangan Teratasi!" if bool(_script.get("won", true)) else "Dampak Operasional Berlaku Hari Ini"))
	_post_summary_text = str(_script.get("summary_text", ""))
	_summary_revealed = false
	_show_chapter_card = (not _is_post_minigame) and (not str(_script.get("chapter_title", "")).is_empty())
	_title_card_t = 0.0
	_auto_mode = false
	_auto_wait_t = 0.0
	_log_open = false
	_dialogue_log.clear()
	_waiting_choice = false
	_choice_pulse_t = 0.0
	_choice_fb_t = -1.0
	_impact_t = -1.0
	_sfx_callout_t = -1.0
	_cut_in_t = -1.0
	_trans_t = -1.0
	_trans_type = ""
	_trans_swapped = true
	_pending_line = {}
	_last_blip_idx = -1
	_anim_t = 0.0
	_scene_t = 0.0
	_line_t = 0.0
	_shake_t = 0.0
	_beat_pause_t = 0.0
	_punct_pause_t = 0.0
	_mouth_open = 0
	_blink_t = 0.0
	_blink_alpha = 0.0
	_speedlines_intensity = 0.0

	_current_scene = str(_script.get("scene", "kopitiam_dawn"))
	var start_mood: String = str(_script.get("mood", _script.get("time_of_day", "dawn")))
	_mood_from = start_mood
	_mood_to = start_mood
	_mood_blend = 1.0
	_mood_dur = 1.6

	var bg_path: String = str(_script.get("bg", get_scene_bg_path(_current_scene)))
	_bg_tex = GameData.get_texture_cached(bg_path)

	var cl: Array = _script.get("cast_left", ["awen"]) as Array
	var cr: Array = _script.get("cast_right", []) as Array
	_left_actor = str(cl[0]) if not cl.is_empty() else "awen"
	_right_actor = str(cr[0]) if not cr.is_empty() else ""

	var first_line: Dictionary = _lines[0] if not _lines.is_empty() else {}
	_cam_zoom = 1.06
	_cam_pan_x = 0.0
	_cam_pan_y = 4.0
	_cam_rot = 0.0

	# Slide letterbox cleanly from 0 -> target height
	_letterbox_target_h = -1.0
	if _letterbox_top != null and _letterbox_bottom != null:
		_letterbox_top.offset_bottom = 0.0
		_letterbox_bottom.offset_top = 0.0
	var init_bar_h: float = CinemaFx.resolve_letterbox_height(first_line, _script, _current_scene)
	_animate_letterbox_to(init_bar_h, 0.44)

	var bgm_track: String = str(_script.get("bgm_track", ""))
	if bgm_track.is_empty():
		bgm_track = SoundFX.get_cutscene_bgm_track(start_mood)
	SoundFX.play_track(bgm_track)

	_update_header_ui()
	_sync_control_buttons()
	if _log_drawer != null:
		_log_drawer.visible = false
	if _summary_panel != null:
		_summary_panel.visible = false
	if _choices_panel != null:
		_choices_panel.visible = false

	if _is_post_minigame:
		_post_phase = "impact"
		_post_phase_t = 0.0
		_post_impact_sfx_fired = false
		_post_cutin_sfx_fired = false
		var op_init: Dictionary = _script.get("opening_impact", {}) as Dictionary
		var ci_init: Dictionary = _script.get("cut_in", {}) as Dictionary
		_impact_word = str(op_init.get("word", ""))
		_cut_in_label = str(ci_init.get("label", ""))
		_cut_in_actor = str(ci_init.get("actor", "awen"))
		_trigger_directional_shake(Vector2(1.0, -0.4) if bool(_script.get("won", true)) else Vector2(-0.8, 0.6), 14.0, 0.30)
		_animate_letterbox_to(10.0, 0.16)
		_dlg_panel.visible = false
		_chapter_overlay.visible = false
		_prepare_post_summary_panel()
	elif _show_chapter_card:
		_show_title_card_ui()
	else:
		_chapter_overlay.visible = false
		if not _lines.is_empty():
			_start_transition_for_line(_lines[0], true)
		else:
			proceed_requested.emit()

	_sync_particles_and_shaders(0.016)
	_queue_stage_redraw()

func show_day_cutscene(day_num: int, mode_str: String = "story") -> void:
	show_script(get_cutscene_script(day_num, mode_str))

func show_named_cutscene(script_key: String) -> void:
	show_script(get_named_cutscene_script(script_key))

func show_day_briefing(day_cfg: Dictionary) -> void:
	show_day_cutscene(int(day_cfg.get("day", GameState.day)), GameState.mode)

func show_post_minigame_cutscene(mg_id: String, won: bool, summary_text: String = "", is_preview: bool = false, extra: Dictionary = {}) -> void:
	var post_script: Dictionary = MinigameCutsceneScripts.build_story_script(mg_id, won)
	if post_script.is_empty():
		proceed_requested.emit()
		return
	var sum_info: Dictionary = MinigameCutsceneScripts.build_consequence_summary(mg_id, won, extra)
	post_script["headline"] = str(sum_info.get("headline", ""))
	post_script["summary_text"] = summary_text if not summary_text.is_empty() else str(sum_info.get("summary", ""))
	post_script["is_preview"] = is_preview
	if is_preview:
		post_script["action_label"] = "Tutup Preview ->"
	show_script(post_script)

func show_custom_cutscene(title: String, bg_path: String, lines: Array, alert_text: String, btn_text: String) -> void:
	show_script({
		"episode_code": "KRISIS MENDADAK",
		"chapter_title": "",
		"chapter_tag": title,
		"location": alert_text,
		"bg": bg_path,
		"scene": "street_front",
		"mood": "sunset",
		"bgm_track": "cutscene_tension",
		"cinematic_letterbox": "cinema",
		"cast_left": ["awen"],
		"cast_right": [str(lines[0].get("portrait", "bryan")) if not lines.is_empty() else "bryan"],
		"alert_text": alert_text,
		"action_label": btn_text,
		"lines": lines,
	})

# ==============================================================================
# DETERMINISTIC STATE HOOKS & PUBLIC CONTROLS (MATCHES WEB TEST HOOKS)
# ==============================================================================

func get_cutscene_state() -> Dictionary:
	return {
		"is_post_minigame": _is_post_minigame,
		"phase": _post_phase if _is_post_minigame else ("title_card" if _show_chapter_card else "dialogue"),
		"line_idx": _line_idx,
		"total_lines": _lines.size(),
		"showing_title_card": _show_chapter_card,
		"waiting_choice": _waiting_choice,
		"auto_mode": _auto_mode,
		"log_open": _log_open,
		"log_count": _dialogue_log.size(),
		"summary_revealed": _summary_revealed,
		"beat_pause_t": _beat_pause_t,
		"typing_done": _typing_done,
		"trans_type": _trans_type,
		"trans_swapped": _trans_swapped,
		"mood_from": _mood_from,
		"mood_to": _mood_to,
		"mouth_open": _mouth_open,
		"blink_alpha": _blink_alpha,
		"cam_zoom": _cam_zoom,
		"cam_rot": _cam_rot,
		"letterbox_h": _letterbox_target_h,
		"pattern": str(_script.get("pattern", "")),
		"key_cg_id": str(_script.get("key_cg_id", "")),
		"script_id": str(_script.get("id", "")),
	}

func set_auto_mode(enabled: bool) -> void:
	if _is_post_minigame:
		return
	_auto_mode = enabled
	_auto_wait_t = 0.0
	_sync_control_buttons()

func toggle_auto_mode() -> void:
	set_auto_mode(not _auto_mode)

func set_log_open(open: bool) -> void:
	if _is_post_minigame:
		return
	_log_open = open
	if _log_drawer != null:
		_log_drawer.visible = _log_open
		if _log_open:
			_rebuild_log_drawer()
	_sync_control_buttons()

func toggle_log_drawer() -> void:
	set_log_open(not _log_open)

func select_choice(idx: int) -> bool:
	if not _waiting_choice or _line_idx >= _lines.size():
		return false
	var line: Dictionary = _lines[_line_idx]
	var choices: Array = line.get("choices", []) as Array
	if idx < 0 or idx >= choices.size():
		return false
	SoundFX.serve()
	_apply_choice(choices[idx] as Dictionary)
	return true

func skip_cutscene() -> void:
	SoundFX.play_click()
	if _is_post_minigame:
		if _lines.is_empty():
			proceed_requested.emit()
			return
		_post_phase = "beat"
		_line_idx = _lines.size() - 1
		_apply_line_effects(_lines[_line_idx])
		_beat_pause_t = 0.0
		_typing_done = true
		_type_chars = float(_full_text.length())
		_text_lbl.text = _full_text
		_reveal_post_summary()
		return
	_log_open = false
	if _log_drawer != null:
		_log_drawer.visible = false
	proceed_requested.emit()

func advance_action() -> void:
	_on_next_pressed()

func _refresh_view() -> void:
	_update_header_ui()
	if _show_chapter_card:
		_show_title_card_ui()
		return
	_chapter_overlay.visible = false
	_dlg_panel.visible = true
	if _line_idx >= _lines.size():
		proceed_requested.emit()
		return
	_apply_line_effects(_lines[_line_idx])

# ==============================================================================
# INPUT HANDLING (CLICK, SPACE, ENTER, A=AUTO, L=LOG, ESC=SKIP, 1/2=CHOICES)
# ==============================================================================

func _unhandled_input(event: InputEvent) -> void:
	if not visible:
		return
	if event is InputEventKey:
		var kev: InputEventKey = event as InputEventKey
		if not kev.pressed or kev.echo:
			return
		if kev.keycode == KEY_ESCAPE:
			if _log_open:
				SoundFX.play_click()
				set_log_open(false)
			else:
				skip_cutscene()
			get_viewport().set_input_as_handled()
			return
		if kev.keycode == KEY_L and not _show_chapter_card and not _is_post_minigame:
			SoundFX.play_click()
			toggle_log_drawer()
			get_viewport().set_input_as_handled()
			return
		if kev.keycode == KEY_A and not _show_chapter_card and not _log_open and not _is_post_minigame:
			SoundFX.play_click()
			toggle_auto_mode()
			get_viewport().set_input_as_handled()
			return
		if _waiting_choice and not _log_open:
			if kev.keycode == KEY_1 or kev.keycode == KEY_KP_1:
				if select_choice(0):
					get_viewport().set_input_as_handled()
				return
			if kev.keycode == KEY_2 or kev.keycode == KEY_KP_2:
				if select_choice(1):
					get_viewport().set_input_as_handled()
				return
		if kev.keycode == KEY_SPACE or kev.keycode == KEY_ENTER or kev.keycode == KEY_KP_ENTER:
			if _is_post_minigame and _summary_revealed:
				SoundFX.play_click()
				proceed_requested.emit()
			else:
				_on_next_pressed()
			get_viewport().set_input_as_handled()

func _gui_input(event: InputEvent) -> void:
	if not visible:
		return
	if event is InputEventMouseButton:
		var mb: InputEventMouseButton = event as InputEventMouseButton
		if mb.pressed and mb.button_index == MOUSE_BUTTON_LEFT:
			_on_next_pressed()

# ==============================================================================
# FRAME UPDATE LOOP (CAMERA2D, PARALLAX, SHADERS, PARTICLES, TYPEWRITER & BLINK)
# ==============================================================================

func _process(delta: float) -> void:
	if not visible:
		return
	var raw_dt: float = minf(0.05, maxf(0.001, delta))
	var is_victory: bool = bool(_script.get("won", true))

	# Defeat onset slow-motion time dilation (matches minigameCutscenes.js 0.38x!)
	var time_scale: float = 1.0
	if _is_post_minigame and not is_victory and _post_phase == "beat" and _line_idx == 0:
		var op: Dictionary = _script.get("opening_impact", {}) as Dictionary
		var slow_sec: float = float(op.get("slow_mo_sec", get_timing("post_mg_defeat_slowmo_default_sec", 0.55)))
		if _line_t < slow_sec:
			time_scale = get_timing("post_mg_defeat_slowmo_scale", 0.38)
	var dt: float = raw_dt * time_scale

	_anim_t += dt
	_scene_t += dt
	_line_t += dt
	if _shake_t > 0.0:
		_shake_t = maxf(0.0, _shake_t - raw_dt)
	if _speaker_slide > 0.0:
		_speaker_slide = maxf(0.0, _speaker_slide - raw_dt * 4.5)
	if _choice_pulse_t > 0.0:
		_choice_pulse_t = maxf(0.0, _choice_pulse_t - raw_dt)
	if _impact_t >= 0.0:
		_impact_t += raw_dt / maxf(0.05, _impact_dur)
		if _impact_t >= 1.0:
			_impact_t = -1.0
	if _sfx_callout_t >= 0.0:
		_sfx_callout_t += raw_dt / maxf(0.2, _sfx_callout_dur)
		if _sfx_callout_t >= 1.0:
			_sfx_callout_t = -1.0
	if _cut_in_t >= 0.0:
		_cut_in_t += raw_dt / maxf(0.2, _cut_in_dur)
		if _cut_in_t >= 1.0:
			_cut_in_t = -1.0
	if _choice_fb_t >= 0.0:
		_choice_fb_t += raw_dt / maxf(0.3, _choice_fb_dur)
		if _choice_fb_t >= 1.0:
			_choice_fb_t = -1.0

	# Organic random eye blink timer (every 2.4 - 4.4s, smooth 130ms blink curve)
	if _blink_t > 0.0:
		_blink_t = maxf(0.0, _blink_t - raw_dt)
		var bp: float = 1.0 - (_blink_t / maxf(0.01, _blink_dur))
		_blink_alpha = sin(clampf(bp, 0.0, 1.0) * PI)
	else:
		_blink_alpha = 0.0
		_blink_cooldown -= raw_dt
		if _blink_cooldown <= 0.0:
			_blink_t = _blink_dur
			_blink_cooldown = randf_range(2.4, 4.4)

	# Smooth mood grading blend
	if _mood_blend < 1.0:
		_mood_blend = minf(1.0, _mood_blend + raw_dt / maxf(0.25, _mood_dur))

	# Scene transition update + dip_to_black mid-swap (48%)
	if _trans_t >= 0.0 and not _trans_type.is_empty():
		_trans_t += raw_dt / maxf(0.12, _trans_dur)
		var swap_ratio: float = get_timing("dip_to_black_swap_ratio", 0.48)
		if _trans_type == "dip_to_black" and not _trans_swapped and _trans_t >= swap_ratio:
			_trans_swapped = true
			var pend: Dictionary = _pending_line
			_pending_line = {}
			if not pend.is_empty():
				_apply_line_effects(pend)
		if _trans_t >= 1.0:
			_trans_t = -1.0
			_trans_type = ""

	# Title card auto-dismiss (2.8s from web JSON)
	if _show_chapter_card:
		_title_card_t += raw_dt
		if _title_card_t >= get_timing("title_card_auto_dismiss_sec", 2.8):
			_dismiss_title_card()

	# Post-minigame opening impact -> cut-in -> beat state machine
	if _is_post_minigame and _post_phase != "beat":
		_post_phase_t += raw_dt
		var op2: Dictionary = _script.get("opening_impact", {}) as Dictionary
		var imp_dur_s: float = maxf(0.10, float(op2.get("duration_ms", get_timing("post_mg_impact_default_ms", 140.0))) / 1000.0)
		var ci_dict: Dictionary = _script.get("cut_in", {}) as Dictionary
		if _post_phase == "impact":
			if not _post_impact_sfx_fired:
				_post_impact_sfx_fired = true
				_trigger_named_sfx(str(op2.get("sfx", "victory_fanfare" if is_victory else "defeat_scratch")))
			if _post_phase_t >= imp_dur_s:
				if is_victory and not ci_dict.is_empty():
					_post_phase = "cutin"
					_post_phase_t = 0.0
					_animate_letterbox_to(22.0, 0.25)
				else:
					_enter_post_beat(0)
		elif _post_phase == "cutin":
			if not _post_cutin_sfx_fired:
				_post_cutin_sfx_fired = true
				SoundFX.anime_cut_in()
			var ci_dur: float = float(ci_dict.get("duration_sec", get_timing("post_mg_cut_in_default_sec", 0.78)))
			if _post_phase_t >= ci_dur:
				_enter_post_beat(0)
		_update_camera_and_parallax(raw_dt)
		_sync_particles_and_shaders(raw_dt)
		_queue_stage_redraw()
		return

	# Update native Camera2D, 3-layer parallax & Tween letterbox
	var cur_l: Dictionary = _lines[_line_idx] if _line_idx < _lines.size() else {}
	var target_bar: float = float(cur_l.get("letterbox_px", CinemaFx.resolve_letterbox_height(cur_l, _script, _current_scene)))
	_animate_letterbox_to(target_bar, 0.36)
	_update_camera_and_parallax(raw_dt)

	# Beat pause & typewriter with natural punctuation cadence + lip-sync + voice blips
	var waiting_swap: bool = (not _trans_swapped)
	if not _show_chapter_card and not _log_open and not waiting_swap:
		if _beat_pause_t > 0.0:
			_beat_pause_t = maxf(0.0, _beat_pause_t - raw_dt)
			_mouth_open = 0
			if _beat_pause_t <= 0.0 and _is_post_minigame and not _typing_done:
				_text_lbl.text = ""
				_next_btn.text = "MENGETIK..."
		elif not _typing_done and not _waiting_choice:
			if _punct_pause_t > 0.0:
				_punct_pause_t = maxf(0.0, _punct_pause_t - raw_dt)
				_mouth_open = 0
			else:
				var cps: float = get_timing("typewriter_cps", 44.0)
				var prev_cnt: int = int(_type_chars)
				_type_chars += raw_dt * cps
				var cnt: int = mini(_full_text.length(), int(_type_chars))
				if cnt > prev_cnt:
					var ch: String = _full_text.substr(cnt - 1, 1)
					_text_lbl.text = _full_text.substr(0, cnt)
					_mouth_open = CinemaFx.get_mouth_open_for_char(ch)

					if ch == "—" or (ch == "." and cnt >= 3 and _full_text.substr(cnt - 3, 3) == "..."):
						_punct_pause_t = get_timing("punct_pause_long_sec", 0.14)
					elif ch == "," or ch == ";":
						_punct_pause_t = get_timing("punct_pause_short_sec", 0.055)

					if _mouth_open > 0 and cnt - _last_blip_idx >= 3:
						_last_blip_idx = cnt
						var spk_id: String = str(cur_l.get("speaker_id", cur_l.get("portrait", "awen")))
						var vowel_lift: float = 1.04 if _mouth_open == 2 else 0.98
						SoundFX.voice_blip(SoundFX.get_character_voice_pitch(spk_id) * vowel_lift)

					if cnt >= _full_text.length():
						_typing_done = true
						_mouth_open = 0
						_on_line_typing_finished()
		else:
			_mouth_open = 0
			# Auto-advance mode (pauses on choices, log drawer, title card, or post-minigame)
			if _auto_mode and not _is_post_minigame and not _waiting_choice:
				_auto_wait_t += raw_dt
				var read_delay: float = minf(
					get_timing("auto_read_max_sec", 4.2),
					get_timing("auto_read_base_sec", 1.35) + float(_full_text.length()) * get_timing("auto_read_per_char_sec", 0.026)
				)
				if _auto_wait_t >= read_delay:
					_auto_wait_t = 0.0
					_on_next_pressed()
	else:
		_mouth_open = 0

	if _choices_panel != null and _choices_panel.visible:
		_choices_panel.modulate = Color(1.0, 1.0, 0.85, 1.0) if _choice_pulse_t > 0.0 else Color.WHITE

	_sync_particles_and_shaders(raw_dt)
	_queue_stage_redraw()

func _update_camera_and_parallax(raw_dt: float) -> void:
	if _stage_camera == null:
		return
	var cur_l: Dictionary = _lines[_line_idx] if _line_idx < _lines.size() else {}
	var is_victory: bool = bool(_script.get("won", true))
	var cam_anim: Dictionary = cur_l.get("camera_anim", {}) as Dictionary
	var cam_k: float = clampf(raw_dt * 4.8, 0.0, 1.0)
	var is_right: bool = str(cur_l.get("side", "left")) == "right"
	var eff_shot: String = "wide" if _show_chapter_card else ("key_cg" if not str(cur_l.get("key_cg", "")).is_empty() else str(cur_l.get("shot", "two_shot")))
	var is_crisis: bool = (_mood_to == "rain" or _mood_to == "night" or str(cur_l.get("emotion", "")) in ["shock", "angry", "sad"])

	if _is_post_minigame and _post_phase != "beat":
		_cam_zoom = lerpf(_cam_zoom, 1.18 if _post_phase == "impact" else 1.24, clampf(raw_dt * 8.0, 0.0, 1.0))
		_cam_pan_x = lerpf(_cam_pan_x, 0.0, cam_k)
		_cam_pan_y = lerpf(_cam_pan_y, -6.0, cam_k)
		var tgt_rot_p: float = 0.0 if is_victory else 0.042
		_cam_rot = lerpf(_cam_rot, tgt_rot_p, cam_k)
	elif not cam_anim.is_empty():
		var p_cam: float = CinemaFx.ease_in_out_quad(minf(1.0, _line_t / 3.8))
		_cam_zoom = lerpf(float(cam_anim.get("zoom_start", 1.10)), float(cam_anim.get("zoom_end", 1.16)), p_cam)
		_cam_pan_x = lerpf(float(cam_anim.get("pan_x_start", 0.0)), float(cam_anim.get("pan_x_end", 0.0)), p_cam)
		_cam_pan_y = lerpf(_cam_pan_y, 0.0, cam_k)
		var dutch_t: float = CinemaFx.get_dutch_angle_for_context(eff_shot, cam_anim, _is_post_minigame, is_victory, is_crisis)
		_cam_rot = lerpf(_cam_rot, dutch_t, cam_k)
	else:
		var tgt: Dictionary = CinemaFx.get_shot_targets(eff_shot, is_right, _cam_bar_h)
		var dutch_t2: float = float(tgt["rot"])
		if absf(dutch_t2) < 0.001 and (_is_post_minigame and not is_victory):
			dutch_t2 = CinemaFx.get_dutch_angle_for_context(eff_shot, {}, true, false, true)
		_cam_zoom = lerpf(_cam_zoom, float(tgt["zoom"]), cam_k)
		_cam_pan_x = lerpf(_cam_pan_x, float(tgt["pan_x"]), cam_k)
		_cam_pan_y = lerpf(_cam_pan_y, float(tgt["pan_y"]), cam_k)
		_cam_rot = lerpf(_cam_rot, dutch_t2, cam_k)

	# Handheld cinema breathing + directional screen shake
	var hand_sway: Vector2 = Vector2(sin(_anim_t * 0.85) * 4.0, cos(_anim_t * 0.62) * 2.4)
	var shake_off: Vector2 = CinemaFx.compute_directional_shake(_shake_t, _shake_dur, _shake_dir, _shake_strength, _anim_t)
	var rot_boost: float = 1.0 + absf(sin(_cam_rot)) * 1.45
	var live_zoom: float = clampf((_cam_zoom + minf(0.045, _line_t * 0.011) + sin(_scene_t * 0.34) * 0.01) * rot_boost, 1.0, 1.65)
	var cam_delta: Vector2 = Vector2(_cam_pan_x, _cam_pan_y) + hand_sway

	_stage_camera.position = Vector2(STAGE_W * 0.5, STAGE_H * 0.5) + cam_delta
	_stage_camera.zoom = Vector2(live_zoom, live_zoom)
	_stage_camera.rotation = _cam_rot
	_stage_camera.offset = shake_off

	# 3-Layer Depth Parallax synchronized cleanly with native Camera2D (safe under Dutch angle!)
	# Background moves 0.55x relative to camera; Midground 1.0x; Foreground 1.32x
	if _bg_parallax != null:
		_bg_parallax.position = cam_delta * 0.45
	if _mid_parallax != null:
		_mid_parallax.position = Vector2.ZERO
	if _fg_parallax != null:
		_fg_parallax.position = -cam_delta * 0.32

func _sync_particles_and_shaders(raw_dt: float) -> void:
	var line: Dictionary = _lines[_line_idx] if _line_idx < _lines.size() else {}
	var is_victory: bool = bool(_script.get("won", true))
	var is_right_spk: bool = str(line.get("side", "left")) == "right"
	var shot: String = "wide" if _show_chapter_card else ("key_cg" if not str(line.get("key_cg", "")).is_empty() else str(line.get("shot", "two_shot")))
	var aspect_val: float = (size.x / maxf(1.0, size.y)) if size.y > 10.0 else (STAGE_W / STAGE_H)

	# 1. GPUParticles2D emission states (Rain, Victory Sparkle, Floating Dust)
	var t_part: String = str(line.get("theme_particles", _script.get("theme_particles", "")))
	var want_rain: bool = (not _show_chapter_card) and (
		_mood_to == "rain"
		or (_is_post_minigame and not is_victory and (t_part == "rain_gloom" or _mood_to == "rain"))
	)
	var want_sparkle: bool = (not _show_chapter_card) and (
		(_is_post_minigame and is_victory and _post_phase != "impact" and (bool(line.get("celebration", false)) or not t_part.is_empty()))
		or (not _is_post_minigame and (str(line.get("manpu", "")) == "sparkle" or shot == "hero_rise"))
	)
	var want_dust: bool = (not want_rain) and (not (_is_post_minigame and _post_phase == "impact"))

	if _rain_particles != null:
		_rain_particles.emitting = want_rain
	if _sparkle_particles != null:
		if want_sparkle and not t_part.is_empty():
			CinemaFx.configure_victory_particles(_sparkle_particles, t_part)
		_sparkle_particles.emitting = want_sparkle
	if _dust_particles != null:
		_dust_particles.emitting = want_dust
		if _dust_particles.process_material is ParticleProcessMaterial:
			var pal: Dictionary = CinemaFx.MOOD_WASH_PALETTES.get(_mood_to, CinemaFx.MOOD_WASH_PALETTES["dawn"]) as Dictionary
			var mcol: Color = pal.get("mote", Color(1.0, 0.88, 0.58, 0.42)) as Color
			(_dust_particles.process_material as ParticleProcessMaterial).color = Color(mcol.r, mcol.g, mcol.b, 0.48)

	# 2. Color Grading, Vignette, Gloom Lines & Impact Frame Shader Uniforms
	if _grade_mat != null:
		var extra_desat: float = float(line.get("desaturate", 0.85 if (_is_post_minigame and not is_victory) else 0.0))
		var gp: Dictionary = CinemaFx.get_grading_params(_mood_from, _mood_to, _mood_blend, _is_post_minigame, is_victory, extra_desat, shot)
		_grade_mat.set_shader_parameter("time_sec", _anim_t)
		_grade_mat.set_shader_parameter("aspect", aspect_val)
		_grade_mat.set_shader_parameter("grade_tint", gp["grade_tint"])
		_grade_mat.set_shader_parameter("shadow_tint", gp["shadow_tint"])
		_grade_mat.set_shader_parameter("highlight_tint", gp["highlight_tint"])
		_grade_mat.set_shader_parameter("grade_strength", float(gp["grade_strength"]))
		_grade_mat.set_shader_parameter("desaturate", float(gp["desaturate"]))
		_grade_mat.set_shader_parameter("vignette_strength", float(gp["vignette_strength"]))
		_grade_mat.set_shader_parameter("vignette_softness", float(gp["vignette_softness"]))
		_grade_mat.set_shader_parameter("gloom_strength", float(gp["gloom_strength"]))

		# Activate monochrome+accent impact frame during Post-MG Phase 1 or Story 2-frame impact flash
		var imp_amt: float = 0.0
		var imp_inv: float = 0.0
		var imp_acc: Color = _impact_accent
		var imp_foc: Vector2 = Vector2(0.5, 0.46)
		if _is_post_minigame and _post_phase == "impact":
			var op: Dictionary = _script.get("opening_impact", {}) as Dictionary
			var imp_dur: float = maxf(0.10, float(op.get("duration_ms", 140.0)) / 1000.0)
			var p_imp: float = clampf(_post_phase_t / imp_dur, 0.0, 1.0)
			imp_amt = 1.0
			imp_inv = 0.0 if p_imp < 0.48 else 1.0
			imp_acc = Color(str(op.get("accent", "#FAD4A6" if is_victory else "#E85D5D")))
		elif _impact_t >= 0.0 and not _show_chapter_card and not _impact_word.is_empty():
			imp_amt = 1.0
			imp_inv = 0.0 if _impact_t < 0.48 else 1.0
			imp_acc = _impact_accent
			imp_foc = Vector2(0.64 if is_right_spk else 0.36, 0.46)
		_grade_mat.set_shader_parameter("impact_amount", imp_amt)
		_grade_mat.set_shader_parameter("impact_invert", imp_inv)
		_grade_mat.set_shader_parameter("impact_accent", imp_acc)
		_grade_mat.set_shader_parameter("impact_focus", imp_foc)

	# 3. Radial Speedlines Shader Uniforms
	if _speedlines_mat != null:
		var want_sl: bool = (not _show_chapter_card) and (
			(_is_post_minigame and _post_phase == "cutin")
			or shot == "clash"
			or shot == "hero_rise"
			or bool(line.get("speed_lines", false))
			or str(line.get("emotion", "")) == "angry"
		)
		var sl_target: float = 0.85 if (_is_post_minigame and _post_phase == "cutin") else (0.72 if shot == "clash" else (0.58 if want_sl else 0.0))
		_speedlines_intensity = lerpf(_speedlines_intensity, sl_target, clampf(raw_dt * 9.0, 0.0, 1.0))
		var sl_col: Color = Color("#FFD166")
		if _is_post_minigame and not is_victory:
			sl_col = Color("#8CB8DE")
		elif is_right_spk and str(line.get("speaker_id", "")) in ["bryan", "ormas", "jukir", "mafia"]:
			sl_col = Color("#FF6B9D")
		_speedlines_mat.set_shader_parameter("time_sec", _anim_t)
		_speedlines_mat.set_shader_parameter("intensity", _speedlines_intensity)
		_speedlines_mat.set_shader_parameter("focus_uv", Vector2(0.5 if shot == "clash" else (0.64 if is_right_spk else 0.36), 0.44))
		_speedlines_mat.set_shader_parameter("line_color", Color(sl_col.r, sl_col.g, sl_col.b, 0.82))
		_speedlines_mat.set_shader_parameter("aspect", aspect_val)

func _queue_stage_redraw() -> void:
	if _bg_parallax != null:
		_bg_parallax.queue_redraw()
	if _mid_parallax != null:
		_mid_parallax.queue_redraw()
	if _fg_parallax != null:
		_fg_parallax.queue_redraw()
	if _cinema_overlay != null:
		_cinema_overlay.queue_redraw()
	if _portrait_anim_overlay != null:
		_portrait_anim_overlay.queue_redraw()

# ==============================================================================
# SUBVIEWPORT 3-LAYER PARALLAX RENDERERS (BACKGROUND / MIDGROUND / FOREGROUND)
# ==============================================================================

func _draw_bg_parallax() -> void:
	var w: float = STAGE_W
	var h: float = STAGE_H
	var line: Dictionary = _lines[_line_idx] if _line_idx < _lines.size() else {}
	var cg_id: String = str(line.get("key_cg", ""))
	var use_cg: bool = (not _show_chapter_card) and (not cg_id.is_empty()) and ((not _is_post_minigame) or (GameData.get_key_cg_texture(cg_id) != null))

	# Overscan backdrop rect so Camera2D zoom/pan/Dutch angle never exposes empty borders
	var over_x: float = -w * 0.22
	var over_y: float = -h * 0.22
	var over_w: float = w * 1.44
	var over_h: float = h * 1.44

	if use_cg:
		var cg_p: float = minf(1.0, _line_t / 9.5)
		CinemaFx.draw_key_cg_frame(_bg_parallax, w, h, cg_id, _bg_tex, cg_p, _mood_to, _anim_t, Vector2.ZERO)
		return

	if _bg_tex != null:
		_bg_parallax.draw_texture_rect(_bg_tex, Rect2(over_x, over_y, over_w, over_h), false, Color(0.96, 0.93, 0.89, 1.0))
	else:
		_bg_parallax.draw_rect(Rect2(over_x, over_y, over_w, over_h), Color("#1E1410"))

	# Volumetric mood god-rays & subtle lightning flash during rain
	CinemaFx.draw_mood_grading(_bg_parallax, w, h, _mood_from, _mood_to, _mood_blend, _anim_t)
	if _mood_to == "rain" and sin(_anim_t * 1.7) > 0.968:
		_bg_parallax.draw_rect(Rect2(over_x, over_y, over_w, over_h), Color(0.84, 0.91, 0.98, 0.24))

	if not _show_chapter_card:
		var is_right_spk: bool = str(line.get("side", "left")) == "right"
		var is_victory: bool = bool(_script.get("won", true))
		var shot: String = str(line.get("shot", "two_shot"))
		var focus_x: float = w * (0.64 if is_right_spk else 0.36)
		if _is_post_minigame:
			if bool(line.get("celebration", false)) and is_victory:
				CinemaFx.draw_atmosphere_overlay(_bg_parallax, w, h, "hero_rise", w * 0.5, _anim_t, Color("#FAD4A6"))
			elif not is_victory:
				CinemaFx.draw_atmosphere_overlay(_bg_parallax, w, h, "dutch_villain", w * 0.58, _anim_t, Color("#8CB8DE"))
		else:
			if shot in ["spotlight", "hero_rise", "dutch_villain"]:
				CinemaFx.draw_atmosphere_overlay(_bg_parallax, w, h, shot, focus_x, _anim_t, ThemeBuilder.GOLD_BRIGHT)

func _draw_mid_parallax() -> void:
	if _show_chapter_card:
		return
	var w: float = STAGE_W
	var h: float = STAGE_H
	var line: Dictionary = _lines[_line_idx] if _line_idx < _lines.size() else {}
	var cg_id: String = str(line.get("key_cg", ""))
	var use_cg: bool = (not cg_id.is_empty()) and ((not _is_post_minigame) or (GameData.get_key_cg_texture(cg_id) != null))
	if use_cg:
		return

	var shot: String = str(line.get("shot", "two_shot"))
	if shot == "clash" and not _left_actor.is_empty() and not _right_actor.is_empty() and (line.get("actors", []) as Array).is_empty():
		var clash_p: float = minf(1.0, _line_t * 1.15)
		CinemaFx.draw_diagonal_showdown(_mid_parallax, w, h, _left_actor, _right_actor, clash_p, _anim_t, Color("#2E7D63"), Color("#D94E8A"))
		return

	var base_y: float = h - 142.0
	var custom_actors: Array = line.get("actors", []) as Array
	if not custom_actors.is_empty():
		var stand_h: float = h * 0.68
		var stand_w: float = stand_h * 0.68
		for ai in range(custom_actors.size()):
			var ad: Dictionary = custom_actors[ai] as Dictionary
			var aid: String = str(ad.get("id", "awen"))
			var tex_a: Texture2D = GameData.get_cutout_texture(aid)
			if tex_a == null:
				continue
			var is_act_a: bool = bool(ad.get("active", true))
			var face_a: float = float(ad.get("facing", 1.0))
			var act_a: String = str(ad.get("act", ad.get("act_type", "none")))
			var manpu_a: String = str(ad.get("manpu", ""))
			var a_off: Vector2 = _compute_act_offset(act_a, face_a)
			var talking_bob: float = sin(_anim_t * 14.0) * 2.2 if (is_act_a and not _typing_done and _mouth_open > 0) else 0.0
			var bob_a: float = sin(_anim_t * (4.4 if is_act_a else 2.2) + float(ai)) * (4.0 if is_act_a else 2.0) + talking_bob
			var ax: float = w * float(ad.get("x", 0.5)) - stand_w * 0.5 + a_off.x
			var ay: float = base_y - stand_h + bob_a + (-8.0 if is_act_a else 4.0) + a_off.y
			var col_a: Color = Color(1, 1, 1, 1) if is_act_a else Color(0.56, 0.52, 0.50, 0.90)
			var arect: Rect2 = Rect2(ax, ay, stand_w, stand_h)
			_mid_parallax.draw_texture_rect(tex_a, arect, false, col_a)

			# Facial animation: eye blink & typewriter lip-sync on stage cutout
			var actor_mouth: int = _mouth_open if (is_act_a and not _typing_done) else 0
			var actor_blink: float = _blink_alpha if (ai % 2 == 0 or is_act_a) else 0.0
			CinemaFx.draw_actor_facial_anim(_mid_parallax, aid, arect, actor_blink, actor_mouth, col_a)

			if not manpu_a.is_empty():
				var mpos_a: Vector2 = Vector2(ax + stand_w * 0.5, maxf(54.0, ay + 24.0)) if (manpu_a == "gloom_lines" or manpu_a == "cloud_gloom" or manpu_a == "head_steam") else Vector2(ax + stand_w * (0.76 if face_a > 0 else 0.24), maxf(58.0, ay + stand_h * 0.22))
				CinemaFx.draw_manpu(_mid_parallax, manpu_a, mpos_a, _anim_t, 1.05)
		return

	# Rule-of-thirds Shot-Reverse-Shot for Opening / Story / Climax scenes
	var active_spk: String = str(line.get("speaker_id", line.get("portrait", "awen")))
	var is_left_spk: bool = (active_spk == _left_actor) or (str(line.get("side", "left")) != "right")
	var is_closeup: bool = shot in ["closeup_left", "closeup_right", "dutch_villain", "dutch_hero", "spotlight", "hero_rise"]
	var slide_ease: float = CinemaFx.ease_out_cubic(_speaker_slide)
	var act_name: String = str(line.get("act", "none"))
	var manpu_type: String = str(line.get("manpu", ""))
	if manpu_type.is_empty() and _beat_pause_t > 0.0:
		manpu_type = "ellipsis"

	var draw_slot := func(actor_id: String, is_left: bool) -> void:
		if actor_id.is_empty():
			return
		var tex: Texture2D = GameData.get_cutout_texture(actor_id)
		if tex == null:
			return
		var is_act: bool = is_left if is_left_spk else (not is_left_spk)
		var target_x: float
		var target_h: float
		if is_closeup and is_act:
			target_x = w * (0.35 if is_left else 0.65)
			target_h = h * (0.72 if shot == "spotlight" else 0.76)
		elif is_closeup and not is_act:
			target_x = w * (0.14 if is_left else 0.86)
			target_h = h * 0.60
		elif shot == "wide":
			target_x = w * (0.27 if is_left else 0.73)
			target_h = h * 0.64
		else:
			target_x = w * (0.26 if is_left else 0.74)
			target_h = h * 0.68

		var target_w: float = target_h * 0.68
		var face: float = 1.0 if is_left else -1.0
		var act_off: Vector2 = _compute_act_offset(act_name, face) if is_act else Vector2.ZERO
		var talking_bob: float = sin(_anim_t * 14.0) * 2.2 if (is_act and not _typing_done and _mouth_open > 0) else 0.0
		var bob: float = sin(_anim_t * (4.6 if (is_act and not _typing_done) else 2.2) + (0.0 if is_left else 1.5)) * (4.0 if is_act else 2.0) + talking_bob
		var slide_dx: float = ((-slide_ease * 48.0) if is_left else (slide_ease * 48.0)) if is_act else 0.0
		var cx: float = target_x - target_w * 0.5 + slide_dx + act_off.x
		var cy: float = base_y - target_h + bob + (-8.0 if is_act else 6.0) + act_off.y
		var col: Color = Color(1, 1, 1, 1) if is_act else Color(0.52, 0.48, 0.46, 0.86)
		var slot_rect: Rect2 = Rect2(cx, cy, target_w, target_h)
		_mid_parallax.draw_texture_rect(tex, slot_rect, false, col)

		# Facial animation: eye blink & lip-sync mouth
		var slot_mouth: int = _mouth_open if (is_act and not _typing_done) else 0
		var slot_blink: float = _blink_alpha if is_act else (_blink_alpha * 0.5)
		CinemaFx.draw_actor_facial_anim(_mid_parallax, actor_id, slot_rect, slot_blink, slot_mouth, col)

		if is_act and not manpu_type.is_empty():
			var mpos: Vector2 = Vector2(cx + target_w * 0.5, maxf(54.0, cy + 28.0)) if manpu_type == "gloom_lines" else Vector2(cx + target_w * (0.78 if is_left else 0.22), maxf(58.0, cy + target_h * 0.22))
			CinemaFx.draw_manpu(_mid_parallax, manpu_type, mpos, _anim_t, 1.05)

	if is_left_spk:
		draw_slot.call(_right_actor, false)
		draw_slot.call(_left_actor, true)
	else:
		draw_slot.call(_left_actor, true)
		draw_slot.call(_right_actor, false)

func _draw_fg_parallax() -> void:
	if _show_chapter_card:
		return
	var w: float = STAGE_W
	var h: float = STAGE_H
	var line: Dictionary = _lines[_line_idx] if _line_idx < _lines.size() else {}
	var is_victory: bool = bool(_script.get("won", true))

	# Foreground Depth Bokeh & Edge Framing Pillars (moves 1.32x faster than midground for lush anime depth!)
	var pal: Dictionary = CinemaFx.MOOD_WASH_PALETTES.get(_mood_to, CinemaFx.MOOD_WASH_PALETTES["dawn"]) as Dictionary
	var bcol: Color = pal.get("mote", Color(1.0, 0.86, 0.56, 0.28)) as Color
	if _is_post_minigame and is_victory:
		bcol = Color(1.0, 0.88, 0.48, 0.30)
	elif _is_post_minigame and not is_victory:
		bcol = Color(0.45, 0.62, 0.88, 0.20)

	# Soft out-of-focus foreground bokeh orbs drifting near screen edges
	for bi in range(6):
		var bx: float = (w * (0.06 + float(bi % 3) * 0.08) if bi < 3 else w * (0.82 + float(bi % 3) * 0.07)) + sin(_anim_t * 0.7 + float(bi) * 1.9) * 18.0
		var by: float = h * (0.18 + float(bi) * 0.11) + cos(_anim_t * 0.55 + float(bi) * 1.3) * 14.0
		var br: float = 22.0 + float(bi % 3) * 14.0
		_fg_parallax.draw_circle(Vector2(bx, by), br, Color(bcol.r, bcol.g, bcol.b, 0.09))
		_fg_parallax.draw_circle(Vector2(bx, by), br * 0.55, Color(bcol.r, bcol.g, bcol.b, 0.12))

	# Subtle dark foreground parallax frame pillars (gives camera-through-doorway depth)
	_fg_parallax.draw_rect(Rect2(-90.0, -60.0, 96.0, h + 120.0), Color(0.06, 0.04, 0.03, 0.36))
	_fg_parallax.draw_rect(Rect2(w - 6.0, -60.0, 96.0, h + 120.0), Color(0.06, 0.04, 0.03, 0.36))

	# Post-minigame defeat corner lens cracks in foreground
	if _is_post_minigame and not is_victory and bool(line.get("cracks", false)):
		CinemaFx.draw_screen_cracks(_fg_parallax, w, h, minf(1.0, 0.45 + _line_t * 1.8))

# ==============================================================================
# CRISP SCREEN-SPACE CINEMA OVERLAY (UNAFFECTED BY CAMERA2D DUTCH ANGLE)
# ==============================================================================

func _draw_cinema_overlay() -> void:
	var w: float = _cinema_overlay.size.x
	var h: float = _cinema_overlay.size.y
	if w < 10.0 or h < 10.0:
		return
	var line: Dictionary = _lines[_line_idx] if _line_idx < _lines.size() else {}
	var is_victory: bool = bool(_script.get("won", true))
	var shake_off: Vector2 = CinemaFx.compute_directional_shake(_shake_t, _shake_dur, _shake_dir, _shake_strength * 0.5, _anim_t)

	# 1. Impact Frame Typography Overlay (shader handles monochrome+accent background burst)
	if _is_post_minigame and _post_phase == "impact":
		var op: Dictionary = _script.get("opening_impact", {}) as Dictionary
		var imp_dur: float = maxf(0.10, float(op.get("duration_ms", 140.0)) / 1000.0)
		var imp_word: String = str(op.get("word", "MENANG!!" if is_victory else "GAWAT!!"))
		var imp_acc: Color = Color(str(op.get("accent", "#FAD4A6" if is_victory else "#E85D5D")))
		_draw_impact_word_banner(_cinema_overlay, w, h, imp_word, imp_acc, _post_phase_t / imp_dur)
		return

	# 2. Post-Minigame Phase 2: Persona Eye Cut-In
	if _is_post_minigame and _post_phase == "cutin":
		var ci: Dictionary = _script.get("cut_in", {}) as Dictionary
		var ci_dur: float = float(ci.get("duration_sec", 0.78))
		CinemaFx.draw_persona_eye_cut_in(_cinema_overlay, w, h, clampf(_post_phase_t / maxf(0.1, ci_dur), 0.0, 1.0), {
			"portrait_key": str(ci.get("actor", "awen")),
			"label": str(ci.get("label", "SKAKMAT!!")),
			"accent": Color(str(ci.get("accent", "#52B788"))),
			"y_ratio": 0.45,
			"band_ratio": 0.34,
			"glint": true,
		})
		return

	# 3. Story 2-Frame Impact Word Banner
	if _impact_t >= 0.0 and not _show_chapter_card and not _impact_word.is_empty():
		_draw_impact_word_banner(_cinema_overlay, w, h, _impact_word, _impact_accent, _impact_t)
		return

	if not _show_chapter_card:
		# 4. Cel-Shaded Manga SFX Callout (`sfx_word` or post-minigame `callout`)
		if _sfx_callout_t >= 0.0 and not _sfx_callout_text.is_empty():
			var cpos: Vector2 = Vector2(w * _sfx_callout_norm_pos.x, h * _sfx_callout_norm_pos.y) + shake_off
			CinemaFx.draw_sfx_callout(_cinema_overlay, cpos, _sfx_callout_text, _sfx_callout_color, _sfx_callout_rot, _sfx_callout_t)

		# 5. Persona 5 Eye Cut-In Band
		if _cut_in_t >= 0.0 and not _cut_in_label.is_empty():
			CinemaFx.draw_persona_eye_cut_in(_cinema_overlay, w, h, _cut_in_t, {
				"portrait_key": _cut_in_actor,
				"label": _cut_in_label,
				"accent": _cut_in_accent,
				"from_right": _cut_in_from_right,
				"y_ratio": 0.40,
				"band_ratio": 0.28,
			})

		# 6. Floating Choice Stat Reward Pill
		if _choice_fb_t >= 0.0 and not _choice_fb_text.is_empty():
			CinemaFx.draw_choice_feedback_pill(_cinema_overlay, w, _choice_fb_text, _choice_fb_t)

	# 7. Scene Transition Overlay (dip_to_black / cross_dissolve / slash_wipe)
	if _trans_t >= 0.0 and not _trans_type.is_empty():
		CinemaFx.draw_transition(_cinema_overlay, w, h, _trans_type, _trans_t)

func _draw_impact_word_banner(canvas: CanvasItem, w: float, h: float, word: String, accent: Color, progress: float) -> void:
	if word.is_empty():
		return
	var p: float = clampf(progress, 0.0, 1.0)
	var is_light: bool = p < 0.48
	var ink_col: Color = Color("#24140E") if is_light else Color("#FFF5DC")
	var font: Font = ThemeBuilder.get_font_sans(700)
	var fsz: int = 48
	var tw: float = font.get_string_size(word, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz).x
	var pos: Vector2 = Vector2(w * 0.5 - tw * 0.5, h * 0.48)
	canvas.draw_string(font, pos + Vector2(5.0, 5.0), word, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, accent)
	canvas.draw_string(font, pos, word, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, ink_col)

func _compute_act_offset(act_name: String, facing: float) -> Vector2:
	var p: float = minf(1.0, _line_t * 3.5)
	match act_name:
		"hop", "celebrate_hop":
			return Vector2(0.0, -absf(sin(_anim_t * 5.0 if act_name == "celebrate_hop" else p * PI)) * 22.0)
		"lunge":
			return Vector2(facing * CinemaFx.ease_out_cubic(p) * 28.0, -sin(p * PI) * 8.0)
		"recoil":
			return Vector2(-facing * CinemaFx.ease_out_cubic(p) * 26.0, -sin(p * PI) * 10.0)
		"slump":
			return Vector2(0.0, CinemaFx.ease_out_cubic(p) * 16.0)
		"despair_shiver":
			return Vector2(sin(_anim_t * 28.0) * 2.5, 10.0)
		"smug_lean":
			return Vector2(-facing * 12.0 * CinemaFx.ease_out_cubic(p), -4.0)
		_:
			return Vector2.ZERO

# ==============================================================================
# UI CONSTRUCTION (ZERO RAW OS EMOJI — PIXEL ATLAS ICONS + WARM TEAK THEME)
# ==============================================================================

func _build_static_ui() -> void:
	# Top Bar: Chapter Tag + Location + AUTO / LOG / LEWATI controls
	var top_bar: HBoxContainer = HBoxContainer.new()
	top_bar.set_anchors_preset(Control.PRESET_TOP_WIDE)
	top_bar.offset_left = 18
	top_bar.offset_right = -18
	top_bar.offset_top = 6
	top_bar.offset_bottom = 38
	top_bar.add_theme_constant_override("separation", 10)
	add_child(top_bar)

	var left_hb: HBoxContainer = HBoxContainer.new()
	left_hb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_hb.add_theme_constant_override("separation", 8)
	top_bar.add_child(left_hb)

	var badge_panel: PanelContainer = ThemeBuilder.make_card(Color("#3B2214"), Color("#D9A441"), 6)
	left_hb.add_child(badge_panel)
	var badge_hb: HBoxContainer = HBoxContainer.new()
	badge_hb.add_theme_constant_override("separation", 6)
	badge_panel.add_child(badge_hb)

	_header_icon = TextureRect.new()
	_header_icon.custom_minimum_size = Vector2(16, 16)
	_header_icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_header_icon.texture = PixelAtlas.get_icon("star")
	badge_hb.add_child(_header_icon)

	_header_badge_lbl = ThemeBuilder.make_label("PROLOG • SUBUH 05:30", 12, Color("#FAD4A6"), false)
	badge_hb.add_child(_header_badge_lbl)

	_header_loc_lbl = ThemeBuilder.make_label("", 12, Color("#E8DAC0"), false)
	_header_loc_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_hb.add_child(_header_loc_lbl)

	var ctrl_hb: HBoxContainer = HBoxContainer.new()
	ctrl_hb.add_theme_constant_override("separation", 6)
	top_bar.add_child(ctrl_hb)

	_btn_auto = Button.new()
	_btn_auto.text = "AUTO [A]"
	_btn_auto.custom_minimum_size = Vector2(88, 28)
	ThemeBuilder.style_button(_btn_auto, "secondary")
	_btn_auto.pressed.connect(func():
		SoundFX.play_click()
		toggle_auto_mode()
	)
	ctrl_hb.add_child(_btn_auto)

	_btn_log = Button.new()
	_btn_log.text = "LOG [L]"
	_btn_log.icon = PixelAtlas.get_icon("journal")
	_btn_log.custom_minimum_size = Vector2(88, 28)
	ThemeBuilder.style_button(_btn_log, "secondary")
	_btn_log.pressed.connect(func():
		SoundFX.play_click()
		toggle_log_drawer()
	)
	ctrl_hb.add_child(_btn_log)

	_btn_skip = Button.new()
	_btn_skip.text = "LEWATI >>"
	_btn_skip.custom_minimum_size = Vector2(102, 28)
	ThemeBuilder.style_button(_btn_skip, "secondary")
	_btn_skip.pressed.connect(skip_cutscene)
	ctrl_hb.add_child(_btn_skip)

	# Bottom VN Dialogue Dock + Choices + Deferred Post-Minigame Summary
	var bottom_wrap: MarginContainer = MarginContainer.new()
	bottom_wrap.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	bottom_wrap.offset_top = -310
	bottom_wrap.offset_bottom = -22
	bottom_wrap.add_theme_constant_override("margin_left", 36)
	bottom_wrap.add_theme_constant_override("margin_right", 36)
	bottom_wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(bottom_wrap)

	var outer_vb: VBoxContainer = VBoxContainer.new()
	outer_vb.alignment = BoxContainer.ALIGNMENT_END
	outer_vb.add_theme_constant_override("separation", 8)
	outer_vb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bottom_wrap.add_child(outer_vb)

	# Choices Container (Banner + Numbered Cards with Stat Chips)
	_choices_panel = ThemeBuilder.make_card(Color(0.14, 0.09, 0.06, 0.96), Color("#D9A441"), 10)
	_choices_panel.visible = false
	outer_vb.add_child(_choices_panel)
	_choices_vb = VBoxContainer.new()
	_choices_vb.add_theme_constant_override("separation", 6)
	_choices_panel.add_child(_choices_vb)

	# Deferred Post-Minigame Consequence Summary Panel
	_summary_panel = ThemeBuilder.make_card(Color(0.12, 0.29, 0.22, 0.95), Color("#D9A441"), 12)
	_summary_panel.visible = false
	outer_vb.add_child(_summary_panel)
	var sum_hb: HBoxContainer = HBoxContainer.new()
	sum_hb.add_theme_constant_override("separation", 12)
	_summary_panel.add_child(sum_hb)

	var sum_txt_vb: VBoxContainer = VBoxContainer.new()
	sum_txt_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sum_txt_vb.add_theme_constant_override("separation", 4)
	sum_hb.add_child(sum_txt_vb)

	var sum_head_hb: HBoxContainer = HBoxContainer.new()
	sum_head_hb.add_theme_constant_override("separation", 6)
	sum_txt_vb.add_child(sum_head_hb)

	_summary_icon = TextureRect.new()
	_summary_icon.custom_minimum_size = Vector2(18, 18)
	_summary_icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	sum_head_hb.add_child(_summary_icon)

	_summary_title_lbl = ThemeBuilder.make_label("DAMPAK POSITIF HARI INI", 13, Color("#FAD4A6"), false)
	sum_head_hb.add_child(_summary_title_lbl)

	_summary_body_lbl = ThemeBuilder.make_label("", 13, Color("#FFF5E6"), true)
	sum_txt_vb.add_child(_summary_body_lbl)

	_summary_cont_btn = Button.new()
	_summary_cont_btn.text = "Lanjutkan ->"
	_summary_cont_btn.custom_minimum_size = Vector2(180, 44)
	ThemeBuilder.style_button(_summary_cont_btn, "gold")
	_summary_cont_btn.pressed.connect(func():
		SoundFX.play_click()
		proceed_requested.emit()
	)
	sum_hb.add_child(_summary_cont_btn)

	# Warm Teak & Brass VN Dialogue Box
	_dlg_panel = ThemeBuilder.make_card(Color(0.17, 0.11, 0.08, 0.96), Color("#D9A441"), 14)
	_dlg_panel.gui_input.connect(func(ev: InputEvent):
		if ev is InputEventMouseButton and (ev as InputEventMouseButton).pressed:
			_on_next_pressed()
	)
	outer_vb.add_child(_dlg_panel)

	var dlg_hb: HBoxContainer = HBoxContainer.new()
	dlg_hb.add_theme_constant_override("separation", 14)
	_dlg_panel.add_child(dlg_hb)

	_portrait_holder = CenterContainer.new()
	_portrait_holder.custom_minimum_size = Vector2(92, 92)
	dlg_hb.add_child(_portrait_holder)

	var txt_vb: VBoxContainer = VBoxContainer.new()
	txt_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	txt_vb.add_theme_constant_override("separation", 4)
	dlg_hb.add_child(txt_vb)

	var meta_hb: HBoxContainer = HBoxContainer.new()
	meta_hb.add_theme_constant_override("separation", 8)
	txt_vb.add_child(meta_hb)

	_speaker_lbl = ThemeBuilder.make_label("Awen", 15, Color("#FFD166"), false)
	meta_hb.add_child(_speaker_lbl)

	_step_lbl = ThemeBuilder.make_label("1 / 1", 12, Color("#E8DAC0"), false)
	ThemeBuilder.apply_mono_font(_step_lbl, 12, 700)
	meta_hb.add_child(_step_lbl)

	_auto_pill = ThemeBuilder.make_chip("AUTO AKTIF", "pos")
	_auto_pill.visible = false
	meta_hb.add_child(_auto_pill)

	_text_lbl = ThemeBuilder.make_label("", 15, Color("#F6ECD4"), true)
	_text_lbl.custom_minimum_size = Vector2(0, 62)
	txt_vb.add_child(_text_lbl)

	var act_vb: VBoxContainer = VBoxContainer.new()
	act_vb.alignment = BoxContainer.ALIGNMENT_END
	_next_btn = Button.new()
	_next_btn.custom_minimum_size = Vector2(198, 44)
	ThemeBuilder.style_button(_next_btn, "gold")
	_next_btn.pressed.connect(_on_next_pressed)
	act_vb.add_child(_next_btn)
	dlg_hb.add_child(act_vb)

	# Dialogue Backlog Drawer (Parchment Overlay)
	_log_drawer = ThemeBuilder.make_card(Color(0.15, 0.10, 0.07, 0.97), Color("#D9A441"), 16)
	_log_drawer.set_anchors_preset(Control.PRESET_FULL_RECT)
	_log_drawer.offset_left = 80
	_log_drawer.offset_right = -80
	_log_drawer.offset_top = 52
	_log_drawer.offset_bottom = -52
	_log_drawer.visible = false
	add_child(_log_drawer)

	var log_root: VBoxContainer = VBoxContainer.new()
	log_root.add_theme_constant_override("separation", 10)
	_log_drawer.add_child(log_root)

	var log_head: HBoxContainer = HBoxContainer.new()
	log_root.add_child(log_head)
	var log_title: Label = ThemeBuilder.make_label("RIWAYAT DIALOG", 16, Color("#FAD4A6"), false)
	log_title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	log_head.add_child(log_title)
	var log_close: Button = Button.new()
	log_close.text = "TUTUP [ESC]"
	ThemeBuilder.style_button(log_close, "secondary")
	log_close.pressed.connect(func():
		SoundFX.play_click()
		set_log_open(false)
	)
	log_head.add_child(log_close)

	_log_scroll = ScrollContainer.new()
	_log_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	log_root.add_child(_log_scroll)
	_log_vbox = VBoxContainer.new()
	_log_vbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_log_vbox.add_theme_constant_override("separation", 8)
	_log_scroll.add_child(_log_vbox)

	# Episode Eyecatch Chapter Title Card Overlay
	_chapter_overlay = ColorRect.new()
	_chapter_overlay.color = Color(0.04, 0.03, 0.02, 0.93)
	_chapter_overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	_chapter_overlay.visible = false
	_chapter_overlay.gui_input.connect(func(ev: InputEvent):
		if ev is InputEventMouseButton and (ev as InputEventMouseButton).pressed:
			SoundFX.play_click()
			_dismiss_title_card()
	)
	add_child(_chapter_overlay)

func _set_dialogue_portrait(spk_id: String) -> void:
	_active_portrait_id = spk_id
	for p in _portrait_holder.get_children():
		p.queue_free()
	var frame: PanelContainer = ThemeBuilder.make_portrait(spk_id, Vector2(86, 86))
	_portrait_anim_overlay = Control.new()
	_portrait_anim_overlay.name = "PortraitFacialOverlay"
	_portrait_anim_overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	_portrait_anim_overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_portrait_anim_overlay.draw.connect(func():
		if _portrait_anim_overlay == null:
			return
		var pm: int = _mouth_open if (not _typing_done and _beat_pause_t <= 0.0) else 0
		CinemaFx.draw_portrait_facial_anim(_portrait_anim_overlay, _active_portrait_id, _portrait_anim_overlay.size, _blink_alpha, pm)
	)
	frame.add_child(_portrait_anim_overlay)
	_portrait_holder.add_child(frame)

func _update_header_ui() -> void:
	if _header_badge_lbl == null:
		return
	var is_win: bool = bool(_script.get("won", true))
	_header_icon.texture = PixelAtlas.get_icon("warning" if (_is_post_minigame and not is_win) else "star")
	_header_badge_lbl.text = str(_script.get("chapter_tag", ""))
	_header_loc_lbl.text = str(_script.get("location", _script.get("location_title", "")))

func _sync_control_buttons() -> void:
	if _btn_auto == null:
		return
	_btn_auto.visible = not _is_post_minigame
	_btn_log.visible = not _is_post_minigame
	ThemeBuilder.style_button(_btn_auto, "primary" if _auto_mode else "secondary")
	ThemeBuilder.style_button(_btn_log, "primary" if _log_open else "secondary")
	if _auto_pill != null:
		_auto_pill.visible = _auto_mode and not _is_post_minigame

func _show_title_card_ui() -> void:
	_dlg_panel.visible = false
	_choices_panel.visible = false
	_summary_panel.visible = false
	_chapter_overlay.visible = true
	for c in _chapter_overlay.get_children():
		c.queue_free()

	var cen: CenterContainer = CenterContainer.new()
	cen.set_anchors_preset(Control.PRESET_FULL_RECT)
	_chapter_overlay.add_child(cen)

	var vb: VBoxContainer = VBoxContainer.new()
	vb.custom_minimum_size = Vector2(740, 0)
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.add_theme_constant_override("separation", 12)
	cen.add_child(vb)

	var ep: Label = ThemeBuilder.make_label(str(_script.get("episode_code", _script.get("chapter_num", ""))), 13, Color("#52B788"), false)
	ep.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var ttl: Label = ThemeBuilder.make_label("\"%s\"" % str(_script.get("chapter_title", "")), 30, Color("#FAD4A6"), true)
	ttl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var epi: Label = ThemeBuilder.make_label(str(_script.get("epigraph", "")), 15, Color("#E8DAC0"), true)
	epi.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var hint: Label = ThemeBuilder.make_label("Klik atau tekan SPASI untuk mulai...", 12, Color("#D9A441"), false)
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	var cont: Button = Button.new()
	cont.text = "MULAI BABAK INI ->"
	cont.custom_minimum_size = Vector2(240, 44)
	ThemeBuilder.style_button(cont, "gold")
	cont.pressed.connect(func():
		SoundFX.play_click()
		_dismiss_title_card()
	)
	var btn_c: CenterContainer = CenterContainer.new()
	btn_c.add_child(cont)

	vb.add_child(ep)
	vb.add_child(HSeparator.new())
	vb.add_child(ttl)
	vb.add_child(epi)
	vb.add_child(btn_c)
	vb.add_child(hint)

func _dismiss_title_card() -> void:
	if not _show_chapter_card:
		return
	_show_chapter_card = false
	_chapter_overlay.visible = false
	_dlg_panel.visible = true
	if not _lines.is_empty():
		_start_transition_for_line(_lines[0], true)
	else:
		proceed_requested.emit()

# ==============================================================================
# LINE TRANSITIONS, EFFECTS, POST-MINIGAME PHASES & CHOICES
# ==============================================================================

func _enter_post_beat(idx: int) -> void:
	_post_phase = "beat"
	_line_idx = clampi(idx, 0, maxi(0, _lines.size() - 1))
	_dlg_panel.visible = true
	_summary_panel.visible = false
	_apply_line_effects(_lines[_line_idx])

func _prepare_post_summary_panel() -> void:
	var is_win: bool = bool(_script.get("won", true))
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = Color(0.118, 0.290, 0.220, 0.94) if is_win else Color(0.251, 0.094, 0.110, 0.94)
	sb.border_color = Color("#D9A441") if is_win else Color("#E85D5D")
	sb.set_border_width_all(3)
	sb.set_corner_radius_all(6)
	sb.set_content_margin_all(12)
	_summary_panel.add_theme_stylebox_override("panel", sb)
	_summary_icon.texture = PixelAtlas.get_icon("star" if is_win else "warning")
	_summary_title_lbl.text = "%s — %s" % ["DAMPAK POSITIF HARI INI" if is_win else "KONSEKUENSI LAPANGAN HARI INI", _post_headline]
	_summary_title_lbl.add_theme_color_override("font_color", Color("#FAD4A6") if is_win else Color("#FCA5A5"))
	_summary_body_lbl.text = _post_summary_text
	_summary_cont_btn.text = "Tutup Preview ->" if _is_preview else str(_script.get("action_label", "Lanjutkan ->"))
	ThemeBuilder.style_button(_summary_cont_btn, "primary" if is_win else "gold")

func _reveal_post_summary() -> void:
	if _summary_revealed:
		return
	_summary_revealed = true
	_prepare_post_summary_panel()
	_summary_panel.visible = true
	_next_btn.text = "SELESAI"

func _start_transition_for_line(line: Dictionary, is_first_line: bool) -> void:
	var sc_switch: String = str(line.get("scene_switch", ""))
	var tr_type: String = str(line.get("transition", ""))
	if tr_type.is_empty():
		tr_type = "cross_dissolve" if (not sc_switch.is_empty() and sc_switch != _current_scene) else "cut"

	if is_first_line and tr_type == "dip_to_black":
		_apply_line_effects(line)
		_trans_type = "dip_to_black"
		_trans_dur = get_timing("dip_to_black_first_sec", 0.62)
		_trans_t = 0.28 / _trans_dur
		_trans_swapped = true
		_pending_line = {}
		SoundFX.cutscene_transition("dip_to_black")
		return

	if tr_type == "cut" or is_first_line:
		_apply_line_effects(line)
		return

	SoundFX.cutscene_transition(tr_type)
	if tr_type == "dip_to_black":
		_trans_type = "dip_to_black"
		_trans_dur = get_timing("dip_to_black_sec", 0.56)
		_trans_t = 0.0
		_trans_swapped = false
		_pending_line = line
	else:
		_apply_line_effects(line)
		_trans_type = tr_type
		_trans_dur = get_timing("slash_wipe_sec", 0.34) if tr_type == "slash_wipe" else get_timing("cross_dissolve_sec", 0.44)
		_trans_t = 0.0
		_trans_swapped = true
		_pending_line = {}

func _derive_mood_for_line(line: Dictionary, scene_id: String) -> String:
	var lm: String = str(line.get("mood", ""))
	if not lm.is_empty():
		return lm
	if scene_id == "kopitiam_rain":
		return "rain"
	if scene_id == "pantry_night":
		return "night"
	if scene_id == "bank_office":
		return "court"
	var tod: String = str(_script.get("time_of_day", _script.get("mood", "dawn")))
	if tod == "hot":
		return "hot"
	if tod == "morning" and scene_id == str(_script.get("scene", "")):
		return "morning"
	if scene_id == "street_front":
		return "sunset"
	return "dawn"

func _apply_line_effects(line: Dictionary) -> void:
	_waiting_choice = false
	_auto_wait_t = 0.0
	_choices_panel.visible = false
	for c in _choices_vb.get_children():
		c.queue_free()
	_line_t = 0.0
	_punct_pause_t = 0.0
	_last_blip_idx = -1
	_mouth_open = 0

	# Scene switch & background update
	var sc_sw: String = str(line.get("scene_switch", ""))
	if not sc_sw.is_empty() and sc_sw != _current_scene:
		_current_scene = sc_sw
		_scene_t = 0.0
		_bg_tex = GameData.get_texture_cached(get_scene_bg_path(_current_scene))
	var bg_sw: String = str(line.get("bg_switch", ""))
	if not bg_sw.is_empty():
		_bg_tex = GameData.get_texture_cached(bg_sw)

	# Smooth mood grading interpolation (mood_from -> mood_to)
	var next_mood: String = _derive_mood_for_line(line, _current_scene)
	var explicit_from: String = str(line.get("mood_from", ""))
	if not explicit_from.is_empty():
		_mood_from = explicit_from
		_mood_to = next_mood
		_mood_blend = 0.0
		_mood_dur = float(line.get("mood_duration_sec", 2.0))
	elif next_mood != _mood_to:
		_mood_from = _mood_to
		_mood_to = next_mood
		_mood_blend = 0.0
		_mood_dur = float(line.get("mood_duration_sec", 1.2))

	# Speaker side tracking (matches cutsceneEngine.js)
	var spk_id: String = str(line.get("speaker_id", line.get("portrait", "awen")))
	var spk_name: String = str(line.get("speaker_name", line.get("name", line.get("speaker", "Narator"))))
	var is_right: bool = str(line.get("side", "left")) == "right"
	if is_right:
		_right_actor = spk_id
	else:
		_left_actor = spk_id
	_speaker_slide = 1.0

	# Letterbox Tween update for this beat
	var lb_h: float = float(line.get("letterbox_px", CinemaFx.resolve_letterbox_height(line, _script, _current_scene)))
	_animate_letterbox_to(lb_h, 0.34)

	# Beat pause (clamped 0.28..0.85s for opening scenes, exact ms for post-minigame)
	var raw_bp: int = int(line.get("beat_pause_ms", 350 if _is_post_minigame else 0))
	if _is_post_minigame:
		_beat_pause_t = maxf(0.0, float(raw_bp) / 1000.0)
	else:
		_beat_pause_t = clampf(float(raw_bp) / 1000.0, 0.28, 0.85) if raw_bp > 0 else 0.0

	var imp_word: String = str(line.get("impact_word", line.get("impact", "")))
	var sfx_ev: String = str(line.get("sfx_event", ""))
	if not _is_post_minigame and _beat_pause_t > 0.0 and imp_word.is_empty() and sfx_ev.is_empty():
		var emo: String = str(line.get("emotion", "neutral"))
		SoundFX.beat_pause_sting("warm" if (emo == "happy" or emo == "sad") else "dramatic")

	# Key CG reveal chime
	if not str(line.get("key_cg", "")).is_empty():
		SoundFX.cg_reveal()

	# Dynamic BGM switching per scene/speaker (opening & climax scenes)
	if not _is_post_minigame:
		var shot_now: String = str(line.get("shot", "two_shot"))
		if _current_scene == "bank_office":
			SoundFX.play_track("cutscene_court")
		elif spk_id in ["bryan", "jukir", "ormas", "mafia"] or shot_now == "dutch_villain" or shot_now == "clash" or _current_scene == "pantry_night":
			SoundFX.play_track("cutscene_tension")
		else:
			SoundFX.play_track("cutscene_warm")

	# SFX Events
	if not sfx_ev.is_empty():
		_trigger_named_sfx(sfx_ev)

	# 2-Frame Warm Monochrome Impact Flash (`impact_word`) + Directional Camera2D Shake
	if not imp_word.is_empty():
		_impact_word = imp_word
		_impact_dur = get_timing("impact_flash_sec", 0.14)
		_impact_t = 0.0
		_impact_accent = Color("#D94E8A") if spk_id in ["bryan", "ormas", "jukir", "mafia"] else Color("#F5B841")
		var sh_dir: Vector2 = Vector2(0.0, 1.0) if (sfx_ev == "gavel" or sfx_ev == "gavelSlam") else (Vector2(-1.0, 0.25) if is_right else Vector2(1.0, -0.25))
		_trigger_directional_shake(sh_dir, 13.0, 0.34)
		if sfx_ev != "gavel" and sfx_ev != "gavelSlam":
			SoundFX.impact_hit()
	else:
		_impact_word = ""
		_impact_t = -1.0
		if bool(line.get("shake", false)) or str(line.get("emotion", "")) == "angry":
			var sh_dir2: Vector2 = Vector2(-1.0, 0.2) if is_right else Vector2(1.0, -0.2)
			_trigger_directional_shake(sh_dir2, 9.0, 0.24)

	# Cel-Shaded Manga Callout (`sfx_word` or post-minigame `callout` dict)
	var sfx_w: String = str(line.get("sfx_word", ""))
	var callout_d: Dictionary = line.get("callout", {}) as Dictionary
	if not sfx_w.is_empty():
		_sfx_callout_text = sfx_w
		_sfx_callout_dur = get_timing("sfx_callout_sec", 1.25)
		_sfx_callout_t = 0.0
		_sfx_callout_color = Color("#D94E8A") if spk_id in ["bryan", "ormas", "jukir", "mafia"] else Color("#FAD4A6")
		_sfx_callout_norm_pos = Vector2(0.31 if is_right else 0.69, 0.25)
		_sfx_callout_rot = 0.11 if is_right else -0.11
	elif not callout_d.is_empty() and not str(callout_d.get("text", "")).is_empty():
		_sfx_callout_text = str(callout_d.get("text", ""))
		_sfx_callout_dur = 1.15
		_sfx_callout_t = 0.0
		_sfx_callout_color = Color(str(callout_d.get("color", "#FAD4A6")))
		_sfx_callout_norm_pos = Vector2(float(callout_d.get("x", 0.5)), float(callout_d.get("y", 0.26)))
		_sfx_callout_rot = float(callout_d.get("rot", -0.12))
	else:
		_sfx_callout_text = ""
		_sfx_callout_t = -1.0

	# Persona Eye Cut-In Band (opening/story lines with `cut_in_label`)
	var ci_lbl: String = str(line.get("cut_in_label", ""))
	if not ci_lbl.is_empty():
		_cut_in_label = ci_lbl
		_cut_in_actor = str(line.get("cut_in_actor", spk_id))
		var is_hero: bool = _cut_in_actor in ["awen", "pakhok", "kaksiti", "engkong", "ratna"]
		var ci_acc_str: String = str(line.get("cut_in_accent", ""))
		_cut_in_accent = Color(ci_acc_str) if not ci_acc_str.is_empty() else (Color("#F5B841") if is_hero else Color("#D94E8A"))
		_cut_in_from_right = is_right
		_cut_in_dur = get_timing("cut_in_sec", 0.90)
		_cut_in_t = 0.0
		SoundFX.anime_cut_in()
	else:
		_cut_in_label = ""
		_cut_in_t = -1.0
		if str(line.get("emotion", "")) == "shock" and str(line.get("act", "")) == "recoil":
			SoundFX.anime_shock()

	# Post-minigame beat entry transition
	if _is_post_minigame:
		var b_tr: String = str(line.get("transition", ""))
		if not b_tr.is_empty():
			_trans_type = b_tr
			_trans_dur = 0.22
			_trans_t = 0.0
			_trans_swapped = true
			SoundFX.cutscene_transition(b_tr)

	# Portrait (with facial animation overlay), speaker nameplate, dialogue log & typewriter init
	_set_dialogue_portrait(spk_id)
	_speaker_lbl.text = spk_name
	_step_lbl.text = "%d / %d" % [_line_idx + 1, _lines.size()]
	_full_text = str(line.get("text", ""))
	_push_log_entry(spk_name, _full_text, false)

	_type_chars = 0.0
	_typing_done = false
	_text_lbl.text = "..." if (_is_post_minigame and _beat_pause_t > 0.0) else ""
	_next_btn.visible = true
	if _is_post_minigame:
		_next_btn.text = "JEDA DRAMATIS..." if _beat_pause_t > 0.0 else "LANJUT ->"
	else:
		var has_ch: bool = not (line.get("choices", []) as Array).is_empty()
		_next_btn.text = str(_script.get("action_label", "Lanjut ->")) if (_line_idx == _lines.size() - 1 and not has_ch) else "Lanjut ->"

	_sync_particles_and_shaders(0.016)
	_queue_stage_redraw()

func _trigger_named_sfx(sfx_name: String) -> void:
	match sfx_name:
		"victory_fanfare", "victory":
			SoundFX.impact_hit()
			SoundFX.anime_victory_fanfare()
		"defeat_scratch", "record_scratch":
			SoundFX.anime_record_scratch()
			SoundFX.anime_bass_drop()
		"gavel", "gavelSlam":
			SoundFX.gavel_slam()
		"bass_drop":
			SoundFX.anime_bass_drop()
		"animeShock":
			SoundFX.anime_shock()
		"animeTwinkle":
			SoundFX.anime_twinkle()
		"dramatic":
			SoundFX.dramatic()
		"beatPauseSting":
			SoundFX.beat_pause_sting("dramatic")
		"mgWhoosh":
			SoundFX.mg_whoosh(1)
		"mgSuccess":
			SoundFX.mg_success(1)
		"purr":
			SoundFX.purr()
		"stamp":
			SoundFX.stamp()
		"vip":
			SoundFX.vip()
		"impactHit":
			SoundFX.impact_hit()
		_:
			pass

func _on_line_typing_finished() -> void:
	if _is_post_minigame:
		if _line_idx >= _lines.size() - 1:
			_reveal_post_summary()
		else:
			_next_btn.text = "LANJUT ->"
		return
	var line: Dictionary = _lines[_line_idx] if _line_idx < _lines.size() else {}
	var choices: Array = line.get("choices", []) as Array
	if choices.is_empty():
		return
	_show_choices_for_line(choices)

func _show_choices_for_line(choices: Array) -> void:
	if _waiting_choice:
		return
	_waiting_choice = true
	_auto_wait_t = 0.0
	_next_btn.visible = false
	_choices_panel.visible = true
	for c in _choices_vb.get_children():
		c.queue_free()

	var banner_hb: HBoxContainer = HBoxContainer.new()
	var b_icon: TextureRect = TextureRect.new()
	b_icon.custom_minimum_size = Vector2(14, 14)
	b_icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	b_icon.texture = PixelAtlas.get_icon("star")
	banner_hb.add_child(b_icon)
	var b_lbl: Label = ThemeBuilder.make_label("WAJIB PILIH 1 JAWABAN  (KLIK ATAU TEKAN 1 / 2)", 12, Color("#FAD4A6"), false)
	b_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	banner_hb.add_child(b_lbl)
	_choices_vb.add_child(banner_hb)

	for ci in range(choices.size()):
		var ch: Dictionary = choices[ci] as Dictionary
		var fx: Dictionary = ch.get("effect", {}) as Dictionary
		var chips: Array = []
		if int(fx.get("percaya", 0)) != 0:
			chips.append("Percaya +%d" % int(fx["percaya"]))
		if int(fx.get("data", 0)) != 0:
			chips.append("Data +%d" % int(fx["data"]))
		if (fx.get("bond", []) as Array).size() == 2:
			chips.append("Ikatan +1")
		var suffix: String = ("   [" + " | ".join(chips) + "]") if not chips.is_empty() else ""

		var cb: Button = Button.new()
		cb.text = "%d. %s%s" % [ci + 1, str(ch.get("label", "")), suffix]
		cb.alignment = HORIZONTAL_ALIGNMENT_LEFT
		cb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		cb.custom_minimum_size = Vector2(0, 44)
		var lbl_s: String = str(ch.get("label", ""))
		var is_heart: bool = lbl_s.begins_with("[Hati]") or lbl_s.begins_with("[Warga]") or lbl_s.begins_with("[Pelanggan]") or lbl_s.begins_with("[Prinsip]")
		ThemeBuilder.style_button(cb, "primary" if is_heart else "info")
		cb.pressed.connect(func():
			SoundFX.serve()
			_apply_choice(ch)
		)
		_choices_vb.add_child(cb)

func _apply_choice(ch: Dictionary) -> void:
	_push_log_entry("Pilihan Awen", str(ch.get("label", "")), true)
	var fx: Dictionary = ch.get("effect", {}) as Dictionary
	var parts: Array = []
	if int(fx.get("percaya", 0)) != 0:
		GameState.percaya += int(fx["percaya"])
		parts.append("+%d PERCAYA" % int(fx["percaya"]))
	if int(fx.get("data", 0)) != 0:
		GameState.data_score += int(fx["data"])
		parts.append("+%d DATA" % int(fx["data"]))
	var b_arr: Array = fx.get("bond", []) as Array
	if b_arr.size() == 2:
		GameState.adjust_bond(str(b_arr[0]), int(b_arr[1]))
		parts.append("IKATAN %s +%d" % [str(b_arr[0]).to_upper(), int(b_arr[1])])
	var jrnl: Dictionary = ch.get("journal", {}) as Dictionary
	if not jrnl.is_empty():
		GameState.add_journal_entry(str(jrnl["title"]), str(jrnl["text"]))
	if not parts.is_empty():
		var joined: String = "  •  ".join(parts)
		_choice_fb_text = joined
		_choice_fb_dur = get_timing("choice_feedback_sec", 1.70)
		_choice_fb_t = 0.0
		choice_feedback.emit("Pilihan Dialog: " + joined)

	var reply: Dictionary = ch.get("reply", {}) as Dictionary
	if not reply.is_empty():
		_lines.insert(_line_idx + 1, reply)
	if _line_idx < _lines.size():
		(_lines[_line_idx] as Dictionary).erase("choices")
	_waiting_choice = false
	_choices_panel.visible = false
	_line_idx += 1
	if _line_idx < _lines.size():
		_start_transition_for_line(_lines[_line_idx], false)
	else:
		proceed_requested.emit()

func _on_next_pressed() -> void:
	if _log_open:
		SoundFX.play_click()
		set_log_open(false)
		return
	if _show_chapter_card:
		SoundFX.play_click()
		_dismiss_title_card()
		return
	if _is_post_minigame and _post_phase != "beat":
		SoundFX.play_click()
		_enter_post_beat(0)
		return
	if _waiting_choice:
		_choice_pulse_t = 0.35
		SoundFX.play_click()
		return

	# Snap dip_to_black mid-swap if player clicks eagerly
	if not _trans_swapped and not _pending_line.is_empty():
		var pend: Dictionary = _pending_line
		_pending_line = {}
		_trans_swapped = true
		_trans_t = -1.0
		_trans_type = ""
		_apply_line_effects(pend)
		return

	# Release beat pause immediately for snappy controls
	if _beat_pause_t > 0.0:
		_beat_pause_t = 0.0
		if _is_post_minigame:
			_type_chars = float(_full_text.length())
			_typing_done = true
			_text_lbl.text = _full_text
			_on_line_typing_finished()
			SoundFX.play_click()
		return

	if not _typing_done:
		_type_chars = float(_full_text.length())
		_text_lbl.text = _full_text
		_typing_done = true
		_mouth_open = 0
		SoundFX.play_click()
		_on_line_typing_finished()
		return

	if _is_post_minigame:
		if _line_idx < _lines.size() - 1:
			SoundFX.play_click()
			_enter_post_beat(_line_idx + 1)
		elif not _summary_revealed:
			SoundFX.play_click()
			_reveal_post_summary()
		else:
			SoundFX.play_click()
			proceed_requested.emit()
		return

	var line: Dictionary = _lines[_line_idx] if _line_idx < _lines.size() else {}
	if not (line.get("choices", []) as Array).is_empty():
		_show_choices_for_line(line.get("choices", []) as Array)
		return

	if _line_idx < _lines.size() - 1:
		SoundFX.play_click()
		_line_idx += 1
		_start_transition_for_line(_lines[_line_idx], false)
	else:
		SoundFX.serve()
		proceed_requested.emit()

# ==============================================================================
# DIALOGUE BACKLOG HELPERS
# ==============================================================================

func _push_log_entry(speaker_name: String, text: String, is_choice: bool) -> void:
	if text.is_empty():
		return
	if not _dialogue_log.is_empty():
		var prev: Dictionary = _dialogue_log[_dialogue_log.size() - 1] as Dictionary
		if str(prev["speaker"]) == speaker_name and str(prev["text"]) == text:
			return
	_dialogue_log.append({"speaker": speaker_name, "text": text, "is_choice": is_choice})

func _rebuild_log_drawer() -> void:
	if _log_vbox == null:
		return
	for c in _log_vbox.get_children():
		c.queue_free()
	if _dialogue_log.is_empty():
		_log_vbox.add_child(ThemeBuilder.make_label("Belum ada percakapan yang tercatat.", 13, Color("#E8DAC0"), true))
		return
	for item in _dialogue_log:
		var d: Dictionary = item as Dictionary
		var is_ch: bool = bool(d.get("is_choice", false))
		var card: PanelContainer = ThemeBuilder.make_card(Color(0.20, 0.28, 0.22, 0.92) if is_ch else Color(0.22, 0.15, 0.10, 0.92), Color("#52B788") if is_ch else Color("#7A4A28"), 8)
		var vb: VBoxContainer = VBoxContainer.new()
		vb.add_theme_constant_override("separation", 3)
		card.add_child(vb)
		vb.add_child(ThemeBuilder.make_label(str(d["speaker"]), 12, Color("#FAD4A6") if not is_ch else Color("#86EFAC"), false))
		vb.add_child(ThemeBuilder.make_label(str(d["text"]), 13, Color("#F6ECD4"), true))
		_log_vbox.add_child(card)
