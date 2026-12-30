class_name MgEndlessFlashViral
extends MinigameShared.BaseMinigame
## ENDLESS HARDCORE MINIGAME 5: ANTREAN VIRAL TIKTOK FYP — Native Godot 4.8 Anime Camera Flash PointLight2D,
## Influencer Ring Light, Livestream Comment Wave FX & GPUParticles2D Hype Sparkles,
## 11 Animated Crowd Customers, Layer-by-Layer Serving Tray & Visual Ingredient Stations [1-5]!

const STAGE_W: float = 820.0
const STAGE_H: float = 430.0

const LIVE_COMMENTS: Array = [
	"ENAK PARAH!!",
	"AUTO ANTRE!",
	"KOPI LEGENDA!",
	"GAS OTW!!",
	"VIRAL FYP!",
	"MANTAP KOKOH!",
	"SPLASHH!!",
]

const ING_LIST: Array = [
	{"key": "kopi", "atlas_id": "kopi", "name": "Kopi", "shortcut": "1", "col": Color("#6B3F24")},
	{"key": "susu", "atlas_id": "susu", "name": "Susu", "shortcut": "2", "col": Color("#F4E7CB")},
	{"key": "es", "atlas_id": "esgula", "name": "Es Batu", "shortcut": "3", "col": Color("#9BD4F5")},
	{"key": "roti", "atlas_id": "roti", "name": "Roti", "shortcut": "4", "col": Color("#E09F4B")},
	{"key": "telur", "atlas_id": "telur", "name": "Telur", "shortcut": "5", "col": Color("#F5B841")},
]

const RECIPES: Array = [
	{"title": "Es Kopi Susu Viral", "kind": "drink", "seq": ["kopi", "susu", "es"]},
	{"title": "Kopi Saring Klasik", "kind": "drink", "seq": ["kopi", "susu", "kopi"]},
	{"title": "Paket Roti Telur", "kind": "food", "seq": ["roti", "telur", "kopi"]},
	{"title": "Es Susu Creamy", "kind": "drink", "seq": ["susu", "es", "susu"]},
	{"title": "Toast Double Telur", "kind": "food", "seq": ["roti", "telur", "telur"]},
]

var target_orders: int = 5
var done_orders: int = 0
var viewers_k: float = 4.2
var cur_order: Dictionary = {}
var step_idx: int = 0
var focus_idx: int = 0

var _cfg: Dictionary = {}
var _ing_map: Dictionary = {}
var _atlas_tex: Dictionary = {}
var _elapsed: float = 0.0
var _hover_idx: int = -1
var _crowd_panic_t: float = 0.0
var _viral_aura_t: float = 0.0
var _flash_overlay: float = 0.0
var _crowd: Array = []
var _camera_flares: Array = []
var _live_bubbles: Array = []

var _stage_rig: MinigameVisualKit.NativeStageRig = null
var _ring_light: PointLight2D = null
var _crowd_flash_light: PointLight2D = null
var _hype_particles: GPUParticles2D = null
var _viewers_lbl: Label = null
var _done_lbl: Label = null
var _feedback_lbl: Label = null

func get_stage_rig() -> MinigameVisualKit.NativeStageRig:
	return _stage_rig

func _ready() -> void:
	_cfg = BalanceConfig.MINIGAME_BALANCE["endless_flash_viral"]
	target_orders = int(_cfg.get("target_orders", 5))
	var dur: float = float(_cfg.get("duration_sec", 23.0))

	for item in ING_LIST:
		var k: String = str(item["key"])
		_ing_map[k] = item
		_atlas_tex[k] = PixelAtlas.get_ingredient_icon(str(item["atlas_id"]))

	var shirts: Array = [Color("#E85D5D"), Color("#4EA8DE"), Color("#52B788"), Color("#F2A65A"), Color("#D94E8A"), Color("#F5B841")]
	var hairs: Array = [Color("#2A1A14"), Color("#4A2B18"), Color("#1D1D2E")]
	_crowd.clear()
	for i in range(11):
		_crowd.append({
			"x": 48.0 + float(i) * 72.0 + float(i % 2) * 8.0,
			"y": 118.0 + float(i % 3) * 8.0,
			"shirt": shirts[i % shirts.size()],
			"hair": hairs[i % hairs.size()],
			"has_phone": (i % 2 == 0),
			"phase": float(i) * 0.9,
			"look_dir": 1.0 if i < 5 else -1.0,
		})

	setup_shell(
		"endless_flash_viral",
		"KRISIS ENDLESS — RAKIT %d PESANAN VIRAL FYP TANPA SALAH!" % target_orders,
		"Klik wadah bahan di meja sesuai urutan bon [1–5]! Salah urutan mengulang langkah 1 & potong -%ds." % int(_cfg.get("wrong_step_time_penalty_sec", 2)),
		dur,
		float(_cfg.get("urgent_sec", 6.0)),
		"gold"
	)

	var stage_card: PanelContainer = ThemeBuilder.make_card(Color("#1A110C"), ThemeBuilder.BRASS, 4)
	stage_card.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_stage_rig = MinigameVisualKit.NativeStageRig.new(Vector2(STAGE_W, STAGE_H), true, "gold")
	_stage_rig.custom_minimum_size = Vector2(780, 382)
	if _stage_rig.diegetic_timer != null:
		_stage_rig.diegetic_timer.set_anchors_preset(Control.PRESET_TOP_RIGHT)
		_stage_rig.diegetic_timer.offset_left = -168.0
		_stage_rig.diegetic_timer.offset_right = -10.0
		_stage_rig.diegetic_timer.offset_top = 10.0
		_stage_rig.diegetic_timer.offset_bottom = 26.0

	# Influencer ring light + anime camera strobe PointLight2D + continuous hype sparkles
	_stage_rig.set_ambient_modulate(Color("#CFC2B6"))
	_ring_light = _stage_rig.add_point_light("RingLightSpot", Vector2(248.0, 224.0), Color("#FFE2A8"), 1.05, 3.0, "radial")
	_crowd_flash_light = _stage_rig.add_point_light("CrowdFlashLight", Vector2(410.0, 96.0), Color("#F4FAFF"), 0.0, 4.4, "radial")
	_hype_particles = _stage_rig.add_ambient_particles("ViralHypeSparkles", Vector2(695.0, 270.0), "sparkle", 12, Vector2(95.0, 18.0))

	_stage_rig.stage_draw.connect(_draw_stage)
	_stage_rig.overlay_draw.connect(_draw_fx_overlay)
	_stage_rig.gui_input.connect(_on_stage_input)
	_stage_rig.mouse_exited.connect(func(): _hover_idx = -1)
	fx.attach_rig(_stage_rig)
	stage_card.add_child(_stage_rig)
	main_vb.add_child(stage_card)

	var foot: HBoxContainer = HBoxContainer.new()
	foot.add_theme_constant_override("separation", 10)
	foot.add_child(ThemeBuilder.make_portrait("awen", Vector2(36, 36)))
	_feedback_lbl = ThemeBuilder.make_label("Klik wadah bahan sesuai urutan bon (atau tekan tombol 1–5)!", 11, ThemeBuilder.TEXT_LIGHT, true)
	_feedback_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	foot.add_child(_feedback_lbl)
	_viewers_lbl = ThemeBuilder.make_mono_label("LIVE 4.2K", 12, Color("#FF7EB6"))
	foot.add_child(_viewers_lbl)
	_done_lbl = ThemeBuilder.make_mono_label("SELESAI: 0 / %d" % target_orders, 12, ThemeBuilder.GOLD_BRIGHT)
	foot.add_child(_done_lbl)
	main_vb.add_child(foot)

	_pick_next()

func station_rect(i: int) -> Rect2:
	var gap: float = 12.0
	var w: float = 144.0
	var h: float = 88.0
	var total_w: float = 5.0 * w + 4.0 * gap
	var start_x: float = round((STAGE_W - total_w) * 0.5)
	return Rect2(start_x + float(i) * (w + gap), 326.0, w, h)

func _pick_next() -> void:
	var candidates: Array = []
	for r in RECIPES:
		if str(r["title"]) != str(cur_order.get("title", "")):
			candidates.append(r)
	cur_order = candidates[randi() % candidates.size()] if not candidates.is_empty() else RECIPES[0]
	step_idx = 0
	_sync_hud()

func _sync_hud() -> void:
	if _done_lbl != null:
		_done_lbl.text = "SELESAI: %d / %d" % [done_orders, target_orders]
	if _viewers_lbl != null:
		_viewers_lbl.text = "LIVE %.1fK" % viewers_k

func _spawn_live_wave(burst: int = 3, is_hype: bool = true) -> void:
	for i in range(burst):
		_live_bubbles.append({
			"pos": Vector2((520.0 if is_hype else 600.0) + randf() * 250.0, 312.0 - randf() * 68.0),
			"vel": Vector2((randf() - 0.5) * 38.0, -64.0 - randf() * 48.0),
			"text": str(LIVE_COMMENTS[randi() % LIVE_COMMENTS.size()]) if is_hype else "WADUH?!",
			"is_heart": is_hype and (i % 2 == 1),
			"col": (Color("#FFD166") if i % 2 == 0 else Color("#FF7EB6")) if is_hype else Color("#FF9C9C"),
			"life": 1.25 + randf() * 0.45,
		})

func _trigger_camera_flash(burst: int = 2, intensity: float = 0.34) -> void:
	_flash_overlay = maxf(_flash_overlay, intensity)
	var last_pos: Vector2 = Vector2(STAGE_W * 0.5, 96.0)
	for _i in range(burst):
		var c: Dictionary = _crowd[randi() % _crowd.size()]
		last_pos = Vector2(float(c["x"]) + (10.0 if float(c["look_dir"]) > 0.0 else -10.0), float(c["y"]) - 26.0)
		_camera_flares.append({
			"pos": last_pos,
			"life": 0.28,
			"max_life": 0.28,
		})
	if _crowd_flash_light != null:
		_crowd_flash_light.position = last_pos
		_crowd_flash_light.energy = maxf(_crowd_flash_light.energy, 1.55 + intensity * 1.8)

func handle_ingredient_pick(ing_key: String, instant_finish: bool = false) -> bool:
	if not active or cur_order.is_empty():
		return false
	var st_idx: int = -1
	for i in range(ING_LIST.size()):
		if str(ING_LIST[i]["key"]) == ing_key:
			st_idx = i
			break
	if st_idx < 0:
		return false
	var sr: Rect2 = station_rect(st_idx)
	var seq: Array = cur_order["seq"]

	if step_idx < seq.size() and ing_key == str(seq[step_idx]):
		step_idx += 1
		add_combo(1)
		_viral_aura_t = 0.72
		SoundFX.click()
		fx.trigger_hitstop(42.0)
		fx.trigger_zoom_punch(0.022)
		fx.spawn_particles(Vector2(248, 224), "good", 10)
		fx.spawn_particles(Vector2(248, 224), "sparkle", 8)
		fx.spawn_float(Vector2(sr.get_center().x, sr.position.y - 8), str(_ing_map[ing_key]["name"]).to_upper() + "!", Color("#8BF5CB"), 13)
		_spawn_live_wave(2, true)
		_trigger_camera_flash(1, 0.24)

		if step_idx >= seq.size():
			done_orders += 1
			viewers_k += 2.4
			_viral_aura_t = 1.25
			SoundFX.serve(combo)
			SoundFX.mg_whoosh(1)
			fx.trigger_hitstop(68.0)
			fx.trigger_shake(0.0, 6.0, 0.20)
			fx.trigger_zoom_punch(0.048)
			fx.trigger_flash(Color("#FFF8E6"), 0.14)
			fx.spawn_particles(Vector2(248, 210), "sparkle", 22)
			fx.spawn_particles(Vector2(248, 210), "spark", 14)
			fx.spawn_float(Vector2(248, 174), "ORDER #%d +2.4K LIVE!" % done_orders, Color("#FFF1C9"), 15)
			_trigger_camera_flash(4, 0.56)
			_spawn_live_wave(6, true)
			if _feedback_lbl != null:
				_feedback_lbl.text = "[SELESAI] Pesanan %s tersaji kilat! Penonton live membludak!" % str(cur_order["title"])
				_feedback_lbl.add_theme_color_override("font_color", Color("#8BF5CB"))
			_sync_hud()
			if done_orders >= target_orders:
				SoundFX.mg_success(2)
				fx.trigger_impact_frame(0.072, Color("#FF7EB6"))
				finish_game(
					true,
					{"headline": "%d Pesanan Viral Tersaji Sempurna! Kedai Trending!" % target_orders},
					"%d/%d PESANAN VIRAL SUKSES!" % [target_orders, target_orders],
					"Kedai Hok Seng trending #1 di kota!",
					instant_finish
				)
			else:
				_pick_next()
		else:
			if _feedback_lbl != null:
				var nxt_k: String = str(seq[step_idx])
				_feedback_lbl.text = "[TEPAT] Lanjut masukkan %s!" % str(_ing_map[nxt_k]["name"])
				_feedback_lbl.add_theme_color_override("font_color", Color("#8BF5CB"))
			_sync_hud()
		return true

	# Wrong ingredient order -> reset current order to step 0 & deduct time penalty!
	reset_combo()
	step_idx = 0
	_crowd_panic_t = 0.85
	var pen: float = float(_cfg.get("wrong_step_time_penalty_sec", 2.0))
	var min_t: float = float(_cfg.get("min_time_after_penalty_sec", 1.0))
	time_left = maxf(min_t, time_left - pen)
	if hud != null:
		hud.update_timer(time_left, 0.0)
	SoundFX.mg_buzz()
	fx.trigger_shake(9.0, 3.0, 0.24)
	fx.trigger_zoom_punch(0.018, 0.025)
	fx.trigger_flash(Color("#EF4444"), 0.14)
	fx.spawn_particles(sr.get_center() + Vector2(0, -10), "bad", 12)
	fx.spawn_float(Vector2(sr.get_center().x, sr.position.y - 10), "SALAH! -%.0fs" % pen, Color("#FFB0B0"), 14)
	_spawn_live_wave(2, false)
	if _feedback_lbl != null:
		_feedback_lbl.text = "[SALAH] Salah bahan! Urutan ulang dari langkah 1 & waktu -%.0f detik!" % pen
		_feedback_lbl.add_theme_color_override("font_color", Color("#FFB0B0"))
	_sync_hud()
	return false

func _find_station_at(pt: Vector2) -> int:
	for i in range(ING_LIST.size()):
		if station_rect(i).has_point(pt):
			return i
	return -1

func _to_stage(local_pos: Vector2) -> Vector2:
	if _stage_rig == null:
		return local_pos
	return _stage_rig.to_logical(local_pos)

func _on_stage_input(event: InputEvent) -> void:
	if not active:
		return
	if event is InputEventMouseMotion:
		var pt: Vector2 = _to_stage(event.position)
		_hover_idx = _find_station_at(pt)
		if _hover_idx >= 0:
			focus_idx = _hover_idx
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		var pt: Vector2 = _to_stage(event.position)
		var idx: int = _find_station_at(pt)
		if idx >= 0:
			handle_ingredient_pick(str(ING_LIST[idx]["key"]))

func _unhandled_input(event: InputEvent) -> void:
	if not active or not visible:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var kc: Key = event.keycode
		if kc >= KEY_1 and kc <= KEY_5:
			var idx: int = int(kc) - int(KEY_1)
			handle_ingredient_pick(str(ING_LIST[idx]["key"]))
			get_viewport().set_input_as_handled()
		elif kc == KEY_RIGHT:
			focus_idx = (focus_idx + 1) % ING_LIST.size()
			get_viewport().set_input_as_handled()
		elif kc == KEY_LEFT:
			focus_idx = (focus_idx + ING_LIST.size() - 1) % ING_LIST.size()
			get_viewport().set_input_as_handled()
		elif kc == KEY_SPACE or kc == KEY_ENTER:
			handle_ingredient_pick(str(ING_LIST[focus_idx]["key"]))
			get_viewport().set_input_as_handled()

func _on_time_expired() -> void:
	finish_game(
		false,
		{"headline": "Antrean Viral Kacau & Review Negatif!"},
		"WAKTU ANTREAN VIRAL HABIS!",
		"Tersaji %d/%d pesanan viral." % [done_orders, target_orders]
	)

func _on_game_tick(sim_dt: float, raw_dt: float) -> void:
	_elapsed += sim_dt
	if _crowd_panic_t > 0.0:
		_crowd_panic_t = maxf(0.0, _crowd_panic_t - raw_dt)
	if _viral_aura_t > 0.0:
		_viral_aura_t = maxf(0.0, _viral_aura_t - raw_dt)
	if _flash_overlay > 0.0:
		_flash_overlay = maxf(0.0, _flash_overlay - raw_dt * 3.0)

	if randf() < sim_dt * 1.4:
		_trigger_camera_flash(1, 0.18)
	if randf() < sim_dt * 2.1:
		_spawn_live_wave(1, true)

	for i in range(_camera_flares.size() - 1, -1, -1):
		_camera_flares[i]["life"] = float(_camera_flares[i]["life"]) - raw_dt
		if float(_camera_flares[i]["life"]) <= 0.0:
			_camera_flares.remove_at(i)
	for i in range(_live_bubbles.size() - 1, -1, -1):
		var b: Dictionary = _live_bubbles[i]
		b["life"] = float(b["life"]) - raw_dt
		b["pos"] = (b["pos"] as Vector2) + (b["vel"] as Vector2) * raw_dt
		if float(b["life"]) <= 0.0:
			_live_bubbles.remove_at(i)

	if _ring_light != null:
		var hype_boost: float = clampf(float(combo) * 0.10, 0.0, 0.55) + _viral_aura_t * 0.45
		_ring_light.color = Color("#FF94C8") if combo >= 4 else Color("#FFE2A8")
		_ring_light.energy = 1.0 + hype_boost
	if _crowd_flash_light != null:
		_crowd_flash_light.energy = maxf(0.0, _crowd_flash_light.energy - raw_dt * 6.5)

	if _stage_rig != null:
		var t_ratio: float = clampf(time_left / maxf(1.0, max_duration), 0.0, 1.0)
		var is_urg: bool = time_left <= float(_cfg.get("urgent_sec", 6.0)) and time_left > 0.0
		_stage_rig.sync_from_feel(fx, raw_dt, t_ratio, is_urg, "%.0fs" % ceilf(time_left))

func _draw_stage(canvas: Node2D) -> void:
	var font_m: Font = ThemeBuilder.get_font_mono()
	var font_s: Font = ThemeBuilder.get_font_sans(700)

	# 1. Bustling Kopitiam Wall Tiles + Teak Serving Counter
	var ts: float = 28.0
	for r in range(6):
		for c in range(int(ceil(STAGE_W / ts))):
			canvas.draw_rect(Rect2(float(c) * ts, float(r) * ts, ts, ts), Color("#E8D5AE") if (r + c) % 2 == 0 else Color("#246E54"))
	canvas.draw_rect(Rect2(0, 0, STAGE_W, 160), Color(0.15, 0.09, 0.06, 0.48))
	MinigameVisualKit.draw_wood_grain_rect(canvas, Rect2(0, 160, STAGE_W, STAGE_H - 160), Color("#6B3F24"), Color("#8E5835"), 28.0)
	canvas.draw_rect(Rect2(0, 158, STAGE_W, 4), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(0, 162, STAGE_W, 2), Color("#D9A441"))

	# 2. Packed Animated Crowd Holding Smartphones
	var panicked: bool = _crowd_panic_t > 0.0
	for c in _crowd:
		var ph: float = float(c["phase"])
		var bob: float = round(abs(sin(_elapsed * (14.0 if panicked else 6.5) + ph)) * (5.0 if panicked else 3.0))
		var turn_x: float = round(sin(_elapsed * (10.0 if panicked else 2.8) + ph) * 2.5)
		var cx: float = float(c["x"])
		var cy: float = float(c["y"]) - bob
		canvas.draw_rect(Rect2(cx - 14, cy - 26, 28, 44), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(cx - 12, cy - 6, 24, 22), c["shirt"] as Color)
		canvas.draw_rect(Rect2(cx - 9 + turn_x, cy - 24, 18, 17), Color("#F2C6A0"))
		canvas.draw_rect(Rect2(cx - 10 + turn_x, cy - 26, 20, 7), c["hair"] as Color)
		if bool(c["has_phone"]):
			var px: float = cx + (11.0 if float(c["look_dir"]) > 0.0 else -19.0)
			var py: float = cy - 30.0 + round(sin(_elapsed * 7.0 + ph) * 2.0)
			canvas.draw_rect(Rect2(px, py, 9, 14), MinigameVisualKit.OUTLINE_PRIMARY)
			canvas.draw_rect(Rect2(px + 2, py + 2, 5, 10), Color("#9BD4F5"))
		if panicked:
			canvas.draw_string(font_m, Vector2(cx - 10, cy - 30), "?!", HORIZONTAL_ALIGNMENT_CENTER, 20, 10, Color("#FF9C9C"))

	# 3. LIVE REC Badge + Serving Tray + Viral Order Ticket
	_draw_tray_and_ticket(canvas, font_s, font_m)

	# 4. 5 Interactive Visual Ingredient Stations [1-5]
	for i in range(ING_LIST.size()):
		var item: Dictionary = ING_LIST[i]
		var sr: Rect2 = station_rect(i)
		var is_hov: bool = (_hover_idx == i) or (focus_idx == i)
		MinigameVisualKit.draw_warm_pixel_frame(canvas, sr, Color("#4A2E1B") if is_hov else Color("#321E14"), MinigameVisualKit.WOOD_FRAME, Color("#FFD166") if is_hov else Color("#A86E3E"), true)
		var tex: Texture2D = _atlas_tex.get(str(item["key"]), null) as Texture2D
		if tex != null:
			canvas.draw_texture_rect(tex, Rect2(sr.get_center().x - 21, sr.position.y + 8, 42, 42), false)
		canvas.draw_string(font_s, Vector2(sr.position.x, sr.position.y + 66), str(item["name"]), HORIZONTAL_ALIGNMENT_CENTER, sr.size.x, 12, Color("#FFF5DE"))
		canvas.draw_string(font_m, Vector2(sr.position.x, sr.position.y + 81), "[%s]" % str(item["shortcut"]), HORIZONTAL_ALIGNMENT_CENTER, sr.size.x, 11, Color("#FFD166"))

func _draw_fx_overlay(canvas: Node2D) -> void:
	var font_m: Font = ThemeBuilder.get_font_mono()

	# 1. Flying Livestream Comment Wave + Floating Hearts
	for b in _live_bubbles:
		var p: Vector2 = b["pos"] as Vector2
		var col: Color = b["col"] as Color
		var al: float = clampf(float(b["life"]) / 0.4, 0.0, 1.0)
		if bool(b["is_heart"]):
			canvas.draw_circle(p, 7.5, Color(col.r, col.g, col.b, al))
			canvas.draw_circle(p + Vector2(-3, -3), 4.0, Color(1.0, 0.92, 0.96, al * 0.65))
		else:
			var br: Rect2 = Rect2(p.x - 54, p.y - 11, 108, 22)
			canvas.draw_rect(br, Color(0.11, 0.05, 0.09, 0.92 * al))
			canvas.draw_rect(br, Color(col.r, col.g, col.b, al), false, 1.6)
			canvas.draw_string(font_m, Vector2(br.position.x, p.y + 4), str(b["text"]), HORIZONTAL_ALIGNMENT_CENTER, 108, 10, Color(col.r, col.g, col.b, al))

	# 2. Anime Camera Lens Starburst Flares + Strobe Flash Wash
	for fl in _camera_flares:
		var pr: float = float(fl["life"]) / float(fl["max_life"])
		var fp: Vector2 = fl["pos"] as Vector2
		canvas.draw_circle(fp, 18.0 * pr, Color(1.0, 0.98, 0.92, pr * 0.45))
		MinigameVisualKit.draw_comic_starburst(canvas, fp, 12.0 + pr * 24.0, 4.0, 4, Color("#FFFFFF"), Color("#FFF1C9"))
		# Horizontal anime anamorphic streak
		canvas.draw_line(fp - Vector2(36.0 * pr, 0.0), fp + Vector2(36.0 * pr, 0.0), Color(1.0, 0.99, 0.92, pr * 0.85), 2.5)

	if _flash_overlay > 0.01:
		canvas.draw_rect(Rect2(0, 0, STAGE_W, 185), Color(1.0, 0.99, 0.95, minf(0.46, _flash_overlay * 0.85)))

	if combo >= 2:
		MinigameVisualKit.draw_diegetic_combo_meter(canvas, Vector2(248.0, 146.0), combo, Vector2.ONE, false)

	fx.draw_all(canvas, Vector2(STAGE_W, STAGE_H), Color("#FFD166"))

func _draw_tray_and_ticket(canvas: Node2D, font_s: Font, font_m: Font) -> void:
	# LIVE REC Badge
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(18, 14, 172, 32), Color("#221015"), Color("#8C2323"), Color("#EF4444"), false)
	canvas.draw_rect(Rect2(30, 26, 8, 8), Color("#EF4444") if sin(_elapsed * 7.0) > -0.2 else Color("#7F1D1D"))
	canvas.draw_string(font_m, Vector2(46, 34), "REC • %.1fK LIVE" % viewers_k, HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#FFF5F5"))

	# Serving Tray + Layer-by-Layer Cup & Plate
	var tc: Vector2 = Vector2(248.0, 236.0)
	var aura_scale: float = 1.0 + clampf(_viral_aura_t * 0.35, 0.0, 0.4)
	for i in range(4):
		var a: float = _elapsed * 2.4 + float(i) * PI * 0.5
		var sp: Vector2 = Vector2(tc.x + cos(a) * 114.0, tc.y - 18.0 + sin(a) * 42.0)
		MinigameVisualKit.draw_comic_starburst(canvas, sp, 7.0 * aura_scale, 3.0 * aura_scale, 4, Color("#FFF1C9"), Color("#F5B841"))
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(tc.x - 138, tc.y + 18, 276, 34), Color("#6B3F24"), MinigameVisualKit.WOOD_FRAME, Color("#D9A441"), true)

	var seq: Array = cur_order.get("seq", [])
	var done_steps: Array = seq.slice(0, step_idx)
	var has_drink: bool = str(cur_order.get("kind", "")) == "drink" or done_steps.has("kopi") or done_steps.has("susu") or done_steps.has("es")
	var has_food: bool = str(cur_order.get("kind", "")) == "food" or done_steps.has("roti") or done_steps.has("telur")
	var cup_x: float = tc.x + (54.0 if has_food else 0.0)
	var plate_x: float = tc.x + (-54.0 if has_drink else 0.0)

	if has_drink:
		canvas.draw_rect(Rect2(cup_x - 26, tc.y - 54, 52, 76), Color(0.97, 0.98, 0.99, 0.16))
		canvas.draw_rect(Rect2(cup_x - 26, tc.y - 54, 52, 76), Color("#FFF8E4"), false, 2.2)
		var ly: float = tc.y + 19.0
		for k in done_steps:
			var ks: String = str(k)
			if ks == "kopi":
				canvas.draw_rect(Rect2(cup_x - 22, ly - 23, 44, 23), Color("#5C2D16"))
				ly -= 22.0
			elif ks == "susu":
				canvas.draw_rect(Rect2(cup_x - 22, ly - 22, 44, 22), Color("#F8F0DC"))
				ly -= 21.0
			elif ks == "es":
				canvas.draw_rect(Rect2(cup_x - 14, maxf(tc.y - 48.0, ly - 15.0), 12, 12), Color("#BAE6FD"))
				canvas.draw_rect(Rect2(cup_x + 2, maxf(tc.y - 48.0, ly - 15.0), 12, 12), Color("#BAE6FD"))
				ly -= 15.0

	if has_food:
		canvas.draw_rect(Rect2(plate_x - 46, tc.y + 10, 92, 14), Color("#FFFDF6"))
		canvas.draw_rect(Rect2(plate_x - 46, tc.y + 10, 92, 14), Color("#2E7D63"), false, 2.0)
		var sy: float = tc.y + 10.0
		for k in done_steps:
			var ks: String = str(k)
			if ks == "roti":
				canvas.draw_rect(Rect2(plate_x - 32, sy - 16, 64, 16), Color("#D99B4B"))
				canvas.draw_rect(Rect2(plate_x - 32, sy - 16, 64, 16), MinigameVisualKit.OUTLINE_PRIMARY, false, 2.0)
				sy -= 15.0
			elif ks == "telur":
				canvas.draw_circle(Vector2(plate_x, sy - 8), 16.0, Color("#FFFFFF"))
				canvas.draw_circle(Vector2(plate_x, sy - 8), 7.0, Color("#F59E0B"))
				sy -= 13.0

	# Right-Center Kitchen Order Ticket
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(456, 156, 340, 152), Color("#F4E7CB"), MinigameVisualKit.WOOD_FRAME, Color("#D9A441"), true)
	canvas.draw_string(font_m, Vector2(462, 178), "BON PESANAN VIRAL #%d • STEP %d/%d" % [mini(target_orders, done_orders + 1), step_idx, seq.size()], HORIZONTAL_ALIGNMENT_CENTER, 328, 10, Color("#7A2E1B"))
	canvas.draw_string(font_s, Vector2(462, 200), str(cur_order.get("title", "")), HORIZONTAL_ALIGNMENT_CENTER, 328, 15, Color("#24140B"))

	for i in range(seq.size()):
		var k: String = str(seq[i])
		var ing: Dictionary = _ing_map[k]
		var is_done: bool = i < step_idx
		var is_act: bool = i == step_idx
		var bx: float = 474.0 + float(i) * 104.0
		var bob: float = round(sin(_elapsed * 10.0) * 3.0) if is_act else 0.0
		var card_r: Rect2 = Rect2(bx, 212.0 + bob, 96.0, 84.0)
		canvas.draw_rect(card_r, Color("#DCFCE7") if is_done else (Color("#FFF9DB") if is_act else Color("#E8D5AE")))
		canvas.draw_rect(card_r, Color("#2E8B6A") if is_done else (Color("#D9A441") if is_act else Color("#8C5834")), false, 2.4 if is_act else 1.5)
		if is_done:
			canvas.draw_string(font_m, Vector2(bx, card_r.position.y + 42), "OK", HORIZONTAL_ALIGNMENT_CENTER, 96, 15, Color("#166534"))
		else:
			var tex: Texture2D = _atlas_tex.get(k, null) as Texture2D
			if tex != null:
				canvas.draw_texture_rect(tex, Rect2(bx + 28, card_r.position.y + 10, 40, 40), false)
		canvas.draw_string(font_s, Vector2(bx, card_r.position.y + 67), "%d. %s" % [i + 1, str(ing["name"])], HORIZONTAL_ALIGNMENT_CENTER, 96, 10, Color("#166534") if is_done else Color("#24140B"))
		canvas.draw_string(font_m, Vector2(bx, card_r.position.y + 80), "[%s]" % str(ing["shortcut"]), HORIZONTAL_ALIGNMENT_CENTER, 96, 10, Color("#7A4A28"))
