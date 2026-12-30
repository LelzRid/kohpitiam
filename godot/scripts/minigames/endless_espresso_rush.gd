class_name MgEndlessEspressoRush
extends MinigameShared.BaseMinigame
## ENDLESS HARDCORE MINIGAME 1: LEDAKAN MESIN ESPRESSO — Native Godot 4.8 GPUParticles2D Espresso Steam Jets,
## Dynamic PointLight2D Boiler Heat & Combo Glow, Razor Needle Sweet-Spot Timing, Hitstop, Camera2D Shake & Flash!

const STAGE_W: float = 820.0
const STAGE_H: float = 310.0

var week: int = 1
var target_hits: int = 5
var hits: int = 0
var misses: int = 0
var max_misses: int = 4
var needle: float = 0.1
var needle_dir: float = 1.0
var speed: float = 1.35
var zone_center: float = 0.5
var zone_width: float = 0.24

var _cfg: Dictionary = {}
var _elapsed: float = 0.0
var _flash_t: float = 0.0
var _flash_col: Color = Color("#22C55E")
var _steam_puffs: Array = []

var _stage_rig: MinigameVisualKit.NativeStageRig = null
var _boiler_heat_light: PointLight2D = null
var _combo_glow_light: PointLight2D = null
var _steam_left_gpu: GPUParticles2D = null
var _steam_right_gpu: GPUParticles2D = null
var _score_lbl: Label = null
var _msg_lbl: Label = null

func get_stage_rig() -> MinigameVisualKit.NativeStageRig:
	return _stage_rig

func _ready() -> void:
	_cfg = BalanceConfig.MINIGAME_BALANCE["endless_espresso_rush"]
	week = maxi(1, int(floor(float(maxi(1, GameState.day) - 1) / 7.0)) + 1)
	target_hits = mini(
		int(_cfg.get("max_target_hits", 8)),
		int(_cfg.get("base_target_hits", 5)) + int(floor(float(week) / float(_cfg.get("week_per_extra_hit", 2))))
	)
	max_misses = int(_cfg.get("max_misses", 4))
	var dur: float = maxf(float(_cfg.get("min_duration_sec", 16.0)), float(_cfg.get("base_duration_sec", 23.0)) - float(week))
	speed = float(_cfg.get("base_needle_speed", 1.35)) + float(week) * float(_cfg.get("week_needle_speed_add", 0.16))
	zone_width = maxf(
		float(_cfg.get("min_initial_zone_width", 0.13)),
		float(_cfg.get("base_zone_width", 0.24)) - float(week) * float(_cfg.get("week_zone_shrink", 0.015))
	)

	setup_shell(
		"endless_espresso_rush",
		"KRISIS ENDLESS (MINGGU %d) — STABILKAN TEKANAN KETEL ESPRESSO!" % week,
		"Tekan KATUP UAP [SPASI / KLIK] tepat saat jarum di ZONA HIJAU! Salah tekan -%ds (maks %d kali meleset)." % [int(_cfg.get("miss_time_penalty_sec", 2)), max_misses],
		dur,
		float(_cfg.get("urgent_sec", 6.0)),
		"gold"
	)

	var stage_card: PanelContainer = ThemeBuilder.make_card(Color("#12191D"), ThemeBuilder.BRASS, 6)
	stage_card.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_stage_rig = MinigameVisualKit.NativeStageRig.new(Vector2(STAGE_W, STAGE_H), true, "gold")
	_stage_rig.custom_minimum_size = Vector2(780, 290)
	if _stage_rig.diegetic_timer != null:
		_stage_rig.diegetic_timer.set_anchors_preset(Control.PRESET_TOP_RIGHT)
		_stage_rig.diegetic_timer.offset_left = -168.0
		_stage_rig.diegetic_timer.offset_right = -12.0
		_stage_rig.diegetic_timer.offset_top = 10.0
		_stage_rig.diegetic_timer.offset_bottom = 26.0

	# Copper espresso boiler heat glow + dynamic Combo Glow PointLight2D + dual continuous GPUParticles2D steam jets
	_stage_rig.set_ambient_modulate(Color("#ACA49D"))
	_boiler_heat_light = _stage_rig.add_point_light("BoilerHeatLight", Vector2(410.0, 88.0), Color("#FF9E44"), 0.95, 3.3, "radial")
	_combo_glow_light = _stage_rig.add_point_light("ComboGlowLight", Vector2(410.0, 190.0), Color("#52B788"), 0.65, 2.5, "radial")
	_steam_left_gpu = _stage_rig.add_ambient_particles("EspressoSteamLeft", Vector2(160.0, 68.0), "steam", 18, Vector2(16.0, 6.0))
	_steam_right_gpu = _stage_rig.add_ambient_particles("EspressoSteamRight", Vector2(660.0, 68.0), "steam", 18, Vector2(16.0, 6.0))

	_stage_rig.stage_draw.connect(_draw_stage)
	_stage_rig.overlay_draw.connect(_draw_fx_overlay)
	_stage_rig.gui_input.connect(func(ev: InputEvent):
		if ev is InputEventMouseButton and ev.button_index == MOUSE_BUTTON_LEFT and ev.pressed:
			trigger_valve()
	)
	fx.attach_rig(_stage_rig)
	stage_card.add_child(_stage_rig)
	main_vb.add_child(stage_card)

	var foot: HBoxContainer = HBoxContainer.new()
	foot.add_theme_constant_override("separation", 12)
	var valve_btn: Button = Button.new()
	valve_btn.text = "BUKA KATUP UAP (SPASI / KLIK)"
	valve_btn.icon = PixelAtlas.get_icon("bolt")
	ThemeBuilder.style_button(valve_btn, "primary")
	valve_btn.custom_minimum_size = Vector2(280, 46)
	valve_btn.pressed.connect(func(): trigger_valve())
	foot.add_child(valve_btn)

	_msg_lbl = ThemeBuilder.make_label("Siap... tunggu jarum menyentuh zona hijau!", 12, ThemeBuilder.GOLD_BRIGHT, true)
	_msg_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	foot.add_child(_msg_lbl)

	_score_lbl = ThemeBuilder.make_mono_label("STABIL: 0 / %d" % target_hits, 14, Color("#52B788"))
	foot.add_child(_score_lbl)
	main_vb.add_child(foot)

func trigger_valve(instant_finish: bool = false) -> bool:
	if not active:
		return false
	var dist: float = absf(needle - zone_center)
	var hit_x: float = 85.0 + needle * 650.0
	if dist <= zone_width * 0.5:
		hits += 1
		add_combo(1)
		SoundFX.stamp()
		speed += float(_cfg.get("hit_needle_speed_add", 0.18))
		zone_center = 0.2 + randf() * 0.6
		zone_width = maxf(float(_cfg.get("min_hit_zone_width", 0.11)), zone_width * float(_cfg.get("hit_zone_shrink_mult", 0.92)))
		_flash_t = 0.28
		_flash_col = Color("#52B788")
		fx.trigger_hitstop(54.0)
		fx.trigger_shake(6.0, -3.0, 0.16)
		fx.trigger_zoom_punch(0.036 + clampf(float(combo) * 0.006, 0.0, 0.03))
		fx.trigger_flash(Color("#FFD166") if combo >= 3 else Color("#52B788"), 0.10)
		fx.spawn_particles(Vector2(hit_x, 185.0), "good", 16)
		fx.spawn_particles(Vector2(hit_x, 120.0), "steam", 18)
		fx.spawn_float(Vector2(hit_x, 150.0), ("PAS x%d! (%d/%d)" % [combo, hits, target_hits]) if combo >= 2 else ("PAS! (%d/%d)" % [hits, target_hits]), Color("#FFF1C9") if combo >= 3 else Color("#8BF5CB"), 15)
		_spawn_steam_burst(Vector2(hit_x, 110.0), 10)
		if combo >= 3 or hits >= target_hits:
			fx.trigger_impact_frame(0.062, Color("#FFD166"))
		if _score_lbl != null:
			_score_lbl.text = "STABIL: %d / %d" % [hits, target_hits]
		if _msg_lbl != null:
			_msg_lbl.text = "[PAS] Tekanan uap turun stabil! (%d/%d)" % [hits, target_hits]
			_msg_lbl.add_theme_color_override("font_color", Color("#8BF5CB"))
		if hits >= target_hits:
			SoundFX.mg_success(2)
			finish_game(
				true,
				{"headline": "Ketel Uap Stabil & Siap Seduh Kilat!"},
				"KETEL ESPRESSO STABIL!",
				"Tekanan terkendali sempurna! Seduh minuman +22% hari ini!",
				instant_finish
			)
		return true

	# Miss
	misses += 1
	reset_combo()
	var pen: float = float(_cfg.get("miss_time_penalty_sec", 2.0))
	var min_t: float = float(_cfg.get("min_time_after_penalty_sec", 1.0))
	time_left = maxf(min_t, time_left - pen)
	if hud != null:
		hud.update_timer(time_left, 0.0)
	_flash_t = 0.30
	_flash_col = Color("#E85D5D")
	SoundFX.mg_buzz()
	fx.trigger_shake(11.0, 4.0, 0.26)
	fx.trigger_zoom_punch(0.02, 0.026)
	fx.trigger_flash(Color("#EF4444"), 0.16)
	fx.spawn_particles(Vector2(hit_x, 185.0), "bad", 14)
	fx.spawn_particles(Vector2(410.0, 96.0), "steam", 20)
	fx.spawn_float(Vector2(hit_x, 150.0), "MELESET! -%.0fs" % pen, Color("#FFB0B0"), 15)
	_spawn_steam_burst(Vector2(410.0, 96.0), 12)
	if _msg_lbl != null:
		_msg_lbl.text = "[MELESET] Uap panas menyembur (-%.0f detik) • Kesalahan %d/%d" % [pen, misses, max_misses]
		_msg_lbl.add_theme_color_override("font_color", Color("#FFB0B0"))
	if misses >= max_misses:
		finish_game(
			false,
			{"headline": "Ketel Overheat & Harus Diservis!"},
			"KETEL OVERHEAT!",
			"Terlalu banyak katup meleset! Mesin espresso harus diservis darurat.",
			instant_finish
		)
	return false

func _spawn_steam_burst(origin: Vector2, count: int) -> void:
	for _i in range(count):
		_steam_puffs.append({
			"pos": origin + Vector2((randf() - 0.5) * 44.0, 0.0),
			"vel": Vector2((randf() - 0.5) * 60.0, -55.0 - randf() * 65.0),
			"life": 0.65 + randf() * 0.35,
			"sz": 6.0 + randf() * 8.0,
		})

func _unhandled_input(event: InputEvent) -> void:
	if not active or not visible:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_SPACE or event.keycode == KEY_ENTER:
			trigger_valve()
			get_viewport().set_input_as_handled()

func _on_time_expired() -> void:
	finish_game(false, {"headline": "Ketel Overheat & Harus Diservis!"}, "WAKTU HABIS!", "Tekanan ketel melewati batas aman!")

func _on_game_tick(sim_dt: float, raw_dt: float) -> void:
	_elapsed += sim_dt
	if _flash_t > 0.0:
		_flash_t = maxf(0.0, _flash_t - raw_dt)

	needle += needle_dir * speed * sim_dt
	if needle >= 1.0:
		needle = 1.0
		needle_dir = -1.0
	elif needle <= 0.0:
		needle = 0.0
		needle_dir = 1.0

	if randf() < sim_dt * (5.0 + needle * 6.0):
		var vx: float = 160.0 if randf() < 0.5 else 660.0
		_steam_puffs.append({
			"pos": Vector2(vx, 72.0),
			"vel": Vector2((randf() - 0.5) * 18.0, -32.0 - randf() * 24.0),
			"life": 0.85,
			"sz": 5.0 + randf() * 5.0,
		})
	for i in range(_steam_puffs.size() - 1, -1, -1):
		var sp: Dictionary = _steam_puffs[i]
		sp["life"] = float(sp["life"]) - sim_dt * 1.1
		sp["pos"] = (sp["pos"] as Vector2) + (sp["vel"] as Vector2) * sim_dt
		if float(sp["life"]) <= 0.0:
			_steam_puffs.remove_at(i)

	# Sync native Godot boiler heat, dynamic Combo Glow PointLight2D & dual GPUParticles2D steam jets
	var sweet_x: float = 85.0 + zone_center * 650.0
	if _boiler_heat_light != null:
		_boiler_heat_light.energy = 0.82 + needle * 0.62 + 0.10 * sin(_elapsed * 9.0)
		_boiler_heat_light.color = Color("#FF9E44").lerp(Color("#FF5252"), clampf(needle * 0.75, 0.0, 0.75))
	if _combo_glow_light != null:
		_combo_glow_light.position = Vector2(sweet_x, 190.0)
		var combo_boost: float = clampf(float(combo) * 0.28, 0.0, 1.35)
		_combo_glow_light.energy = 0.68 + combo_boost + 0.14 * sin(_elapsed * 7.5)
		_combo_glow_light.texture_scale = 2.4 + clampf(float(combo) * 0.45, 0.0, 2.0)
		_combo_glow_light.color = Color("#FFD166") if combo >= 3 else Color("#52B788")
	var steam_ratio: float = clampf(0.45 + needle * 0.55, 0.35, 1.0)
	if _steam_left_gpu != null:
		_steam_left_gpu.amount_ratio = steam_ratio
	if _steam_right_gpu != null:
		_steam_right_gpu.amount_ratio = steam_ratio

	if _stage_rig != null:
		var t_ratio: float = clampf(time_left / maxf(1.0, max_duration), 0.0, 1.0)
		var is_urg: bool = time_left <= float(_cfg.get("urgent_sec", 6.0)) and time_left > 0.0
		_stage_rig.sync_from_feel(fx, raw_dt, t_ratio, is_urg, "%.0fs" % ceilf(time_left))

func _draw_stage(canvas: Node2D) -> void:
	var font_m: Font = ThemeBuilder.get_font_mono()
	var font_s: Font = ThemeBuilder.get_font_sans(700)

	# 1. Brushed Espresso Boiler Backdrop & Copper Pipes
	canvas.draw_rect(Rect2(0, 0, STAGE_W, STAGE_H), Color("#151B1F"))
	canvas.draw_rect(Rect2(24, 16, STAGE_W - 48, STAGE_H - 32), Color("#252F36"))
	canvas.draw_rect(Rect2(24, 16, STAGE_W - 48, STAGE_H - 32), Color("#9C6236"), false, 3.0)
	# Copper boiler pipes left & right
	for px in [148.0, 648.0]:
		canvas.draw_rect(Rect2(px, 24, 24, 96), Color("#8C4A27"))
		canvas.draw_rect(Rect2(px + 4, 24, 6, 96), Color("#E69C5A"))
		canvas.draw_rect(Rect2(px - 6, 62, 36, 12), Color("#FFD166"))
	# Subtle layered steam puffs complementing dual GPUParticles2D jets
	for sp in _steam_puffs:
		var p: Vector2 = sp["pos"] as Vector2
		var sz: float = float(sp["sz"])
		canvas.draw_circle(p, sz, Color(0.92, 0.96, 1.0, clampf(float(sp["life"]) * 0.42, 0.0, 0.42)))

	# 2. Central Analog Boiler PSI Dial + Readout Header
	var psi: int = int(round(60.0 + needle * 90.0))
	var dial_c: Vector2 = Vector2(410.0, 74.0)
	canvas.draw_circle(dial_c, 42.0, MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_circle(dial_c, 38.0, Color("#F4E7CB"))
	canvas.draw_arc(dial_c, 38.0, 0.0, TAU, 28, Color("#FFD166") if combo >= 3 else Color("#D9A441"), 3.5 if combo >= 3 else 3.0)
	canvas.draw_arc(dial_c, 28.0, -PI * 0.85, -PI * 0.15, 18, Color("#C93B3B"), 4.0)
	var dial_ang: float = lerpf(-PI * 0.85, -PI * 0.15, needle)
	canvas.draw_line(dial_c, dial_c + Vector2(cos(dial_ang), sin(dial_ang)) * 30.0, Color("#C93B3B"), 3.0)
	canvas.draw_circle(dial_c, 5.0, Color("#2A1A14"))
	canvas.draw_string(font_m, Vector2(dial_c.x - 36, dial_c.y + 24), "%d PSI" % psi, HORIZONTAL_ALIGNMENT_CENTER, 72, 10, Color("#2A1A14"))

	canvas.draw_string(
		font_m,
		Vector2(40, 140),
		"TEKANAN KETEL: %d PSI  •  KESALAHAN: %d / %d  •  MINGGU %d" % [psi, misses, max_misses, week],
		HORIZONTAL_ALIGNMENT_CENTER,
		STAGE_W - 80,
		13,
		Color("#F8F5EC")
	)

	# 3. Precision Pressure Bar Track (Red-Amber-Red Danger + Emerald Sweet Spot + Razor Needle)
	var bx: float = 85.0
	var by: float = 162.0
	var bw: float = 650.0
	var bh: float = 58.0
	canvas.draw_rect(Rect2(bx - 3, by - 3, bw + 6, bh + 6), Color("#FFD166"))
	canvas.draw_rect(Rect2(bx, by, bw * 0.34, bh), Color("#7F1D1D"))
	canvas.draw_rect(Rect2(bx + bw * 0.34, by, bw * 0.32, bh), Color("#B45309"))
	canvas.draw_rect(Rect2(bx + bw * 0.66, by, bw * 0.34, bh), Color("#991B1B"))

	var zx: float = bx + (zone_center - zone_width * 0.5) * bw
	var zw: float = zone_width * bw
	canvas.draw_rect(Rect2(zx, by + 3, zw, bh - 6), Color("#22C55E"))
	canvas.draw_rect(Rect2(zx, by + 3, zw, bh - 6), Color("#FFFFFF"), false, 2.0)
	canvas.draw_string(font_s, Vector2(zx - 20, by + bh + 22), "ZONA AMAN HIJAU", HORIZONTAL_ALIGNMENT_CENTER, zw + 40, 11, Color("#8BF5CB"))

	# Razor White-Gold Moving Needle
	var nx: float = bx + needle * bw
	canvas.draw_rect(Rect2(nx - 7, by - 14, 14, bh + 28), Color(1.0, 0.88, 0.40, 0.30))
	canvas.draw_rect(Rect2(nx - 4, by - 14, 8, bh + 28), Color("#FFFFFF"))
	canvas.draw_rect(Rect2(nx - 4, by - 14, 8, bh + 28), Color("#2A1A14"), false, 1.5)

func _draw_fx_overlay(canvas: Node2D) -> void:
	# Unshaded Combo Glow Aura around sweet-spot & diegetic combo badge
	if combo >= 1:
		var bx: float = 85.0
		var by: float = 162.0
		var bw: float = 650.0
		var bh: float = 58.0
		var zx: float = bx + (zone_center - zone_width * 0.5) * bw
		var zw: float = zone_width * bw
		var glow_col: Color = Color("#FFD166") if combo >= 3 else Color("#52B788")
		var pulse_a: float = (0.20 + clampf(float(combo) * 0.08, 0.0, 0.32)) * (0.75 + 0.25 * sin(_elapsed * 10.0))
		canvas.draw_rect(Rect2(zx - 5, by - 2, zw + 10, bh + 4), Color(glow_col.r, glow_col.g, glow_col.b, pulse_a), false, 3.5)

	if combo >= 2:
		MinigameVisualKit.draw_diegetic_combo_meter(canvas, Vector2(675.0, 114.0), combo, Vector2.ONE, false)

	if _flash_t > 0.0:
		canvas.draw_rect(Rect2(0, 0, STAGE_W, STAGE_H), Color(_flash_col.r, _flash_col.g, _flash_col.b, _flash_t * 0.30))

	fx.draw_all(canvas, Vector2(STAGE_W, STAGE_H), Color("#FFD166"))
