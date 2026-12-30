class_name MgEndlessBpomInspect
extends MinigameShared.BaseMinigame
## ENDLESS HARDCORE MINIGAME 2: SIDAK KEBERSIHAN DAPUR BPOM — Native Godot 4.8 PointLight2D Magnifier Flashlight,
## Continuous GPUParticles2D Mold Spores & Clean Sparkles, ZERO Button Color Spoilers (Visual Mold/Spoiled vs Fresh),
## Live Hygiene Grade Plaque (D → A+) & Week Duration Scaling!

const STAGE_W: float = 820.0
const STAGE_H: float = 430.0
const COLS: int = 4
const ROWS: int = 3
const SHELF_START_X: float = 36.0
const SHELF_START_Y: float = 58.0
const SLOT_W: float = 178.0
const SLOT_H: float = 114.0
const SLOT_GAP_X: float = 12.0
const SLOT_GAP_Y: float = 10.0

var week: int = 1
var items: Array = []
var total_bad: int = 7
var cleaned: int = 0
var cursor_idx: int = 0

var _cfg: Dictionary = {}
var _elapsed: float = 0.0
var _mouse_pos: Vector2 = Vector2(STAGE_W * 0.5, STAGE_H * 0.5)
var _mouse_inside: bool = false
var _hover_idx: int = -1
var _atlas_tex: Dictionary = {}

var _stage_rig: MinigameVisualKit.NativeStageRig = null
var _magnifier_light: PointLight2D = null
var _plaque_light: PointLight2D = null
var _spore_particles: GPUParticles2D = null
var _sparkle_particles: GPUParticles2D = null
var _grade_lbl: Label = null
var _count_lbl: Label = null
var _note_lbl: Label = null

func get_stage_rig() -> MinigameVisualKit.NativeStageRig:
	return _stage_rig

func _ready() -> void:
	_cfg = BalanceConfig.MINIGAME_BALANCE["endless_bpom_inspect"]
	week = maxi(1, int(floor(float(maxi(1, GameState.day) - 1) / 7.0)) + 1)
	var dur: float = maxf(
		float(_cfg.get("min_duration_sec", 14.0)),
		float(_cfg.get("base_duration_sec", 20.0)) - float(int(floor(float(week) / float(_cfg.get("week_per_sec_reduction", 2)))))
	)

	var raw_items: Array = MinigameShared.shuffle_array([
		{"key": "cockroach", "name": "Kecoa di Kolong", "tag": "HAMA", "bad": true},
		{"key": "spoiled_milk", "name": "Susu Basi (Lewat)", "tag": "EXP 2024", "bad": true},
		{"key": "moldy_sponge", "name": "Spons Berjamur", "tag": "JAMUR", "bad": true},
		{"key": "moldy_bread", "name": "Roti Berbintik Hijau", "tag": "BASI", "bad": true},
		{"key": "unlabeled_syrup", "name": "Sirup Tanpa Label", "tag": "NO LABEL", "bad": true},
		{"key": "open_trash", "name": "Sampah Terbuka", "tag": "BAU", "bad": true},
		{"key": "rusty_pan", "name": "Wajan Berkarat", "tag": "KARAT", "bad": true},
		{"key": "kopi", "atlas_ing": "kopi", "name": "Biji Kopi Segar", "tag": "OK • 2027", "bad": false},
		{"key": "esgula", "atlas_ing": "esgula", "name": "Es Kristal Tertutup", "tag": "STERIL", "bad": false},
		{"key": "telur", "atlas_ing": "telur", "name": "Telur Berstempel", "tag": "SEGAR", "bad": false},
		{"key": "hand_soap", "name": "Sabun Cuci Tangan", "tag": "HIGIENIS", "bad": false},
		{"key": "sterile_cup", "name": "Cangkir Steril", "tag": "BERSIH", "bad": false},
	])
	items.clear()
	total_bad = 0
	for i in range(raw_items.size()):
		var it: Dictionary = raw_items[i]
		it["index"] = i
		it["cleaned"] = false
		it["wrong_flash_t"] = 0.0
		it["stamp_kind"] = ""
		it["stamp_t"] = 0.0
		if bool(it["bad"]):
			total_bad += 1
		items.append(it)

	for ing_id in ["kopi", "esgula", "telur"]:
		_atlas_tex[ing_id] = PixelAtlas.get_ingredient_icon(ing_id)

	setup_shell(
		"endless_bpom_inspect",
		"KRISIS ENDLESS (MINGGU %d) — SIDAK MENDADAK DINAS KESEHATAN!" % week,
		"Sorot rak dapur & klik HANYA %d item kotor/basi (tanpa bocoran warna)! Bahan bersih = penalti -%ds." % [total_bad, int(_cfg.get("wrong_click_time_penalty_sec", 3))],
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
		_stage_rig.diegetic_timer.offset_left = -164.0
		_stage_rig.diegetic_timer.offset_right = -10.0
		_stage_rig.diegetic_timer.offset_top = 10.0
		_stage_rig.diegetic_timer.offset_bottom = 26.0

	# Dim kitchen shelves + cursor-following brass magnifier PointLight2D + continuous spore & sparkle GPUParticles2D
	_stage_rig.set_ambient_modulate(Color("#B8AFA2"))
	_magnifier_light = _stage_rig.add_point_light("InspectorMagnifierLight", _mouse_pos, Color("#FFF3CC"), 1.32, 2.35, "radial")
	_plaque_light = _stage_rig.add_point_light("HygienePlaqueLight", Vector2(STAGE_W * 0.5, 26.0), Color("#FFD166"), 0.80, 2.6, "radial")
	_spore_particles = _stage_rig.add_ambient_particles("BpomSporeParticles", Vector2(STAGE_W * 0.5, STAGE_H * 0.5), "spore", 14, Vector2(56.0, 22.0))
	_sparkle_particles = _stage_rig.add_ambient_particles("BpomSparkleParticles", Vector2(STAGE_W * 0.5, 36.0), "sparkle", 12, Vector2(80.0, 14.0))

	_stage_rig.stage_draw.connect(_draw_stage)
	_stage_rig.overlay_draw.connect(_draw_fx_overlay)
	_stage_rig.gui_input.connect(_on_stage_input)
	_stage_rig.mouse_exited.connect(func():
		_mouse_inside = false
		_hover_idx = -1
	)
	fx.attach_rig(_stage_rig)
	stage_card.add_child(_stage_rig)
	main_vb.add_child(stage_card)

	var foot: HBoxContainer = HBoxContainer.new()
	foot.add_theme_constant_override("separation", 10)
	foot.add_child(ThemeBuilder.make_portrait("awen", Vector2(36, 36)))
	_note_lbl = ThemeBuilder.make_label("Periksa visual jamur/basi/karat pada 12 slot rak dengan kaca pembesar! Klik HANYA item kotor!", 11, ThemeBuilder.TEXT_LIGHT, true)
	_note_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	foot.add_child(_note_lbl)
	_grade_lbl = ThemeBuilder.make_mono_label("NILAI: D", 12, Color("#FF8585"))
	foot.add_child(_grade_lbl)
	_count_lbl = ThemeBuilder.make_mono_label("BERSIHKAN: 0 / %d" % total_bad, 12, ThemeBuilder.GOLD_BRIGHT)
	foot.add_child(_count_lbl)
	foot.add_child(ThemeBuilder.make_portrait("kaksiti", Vector2(36, 36)))
	main_vb.add_child(foot)

func get_hygiene_grade(cnt: int = -1) -> Dictionary:
	var c: int = cleaned if cnt < 0 else cnt
	var ratio: float = float(c) / maxf(1.0, float(total_bad))
	if ratio >= 1.0:
		return {"grade": "A+", "color": Color("#52B788")}
	if ratio >= 0.72:
		return {"grade": "A", "color": Color("#8BF5CB")}
	if ratio >= 0.50:
		return {"grade": "B", "color": Color("#FFD166")}
	if ratio >= 0.25:
		return {"grade": "C", "color": Color("#F2A65A")}
	return {"grade": "D", "color": Color("#FF8585")}

func slot_rect(idx: int) -> Rect2:
	var col: int = idx % COLS
	var row: int = int(floor(float(idx) / float(COLS)))
	return Rect2(
		SHELF_START_X + float(col) * (SLOT_W + SLOT_GAP_X),
		SHELF_START_Y + float(row) * (SLOT_H + SLOT_GAP_Y),
		SLOT_W,
		SLOT_H
	)

func inspect_slot(idx: int, instant_finish: bool = false) -> bool:
	if not active or idx < 0 or idx >= items.size():
		return false
	var it: Dictionary = items[idx]
	if bool(it["cleaned"]):
		return false
	cursor_idx = idx
	var c: Vector2 = slot_rect(idx).get_center()

	if bool(it["bad"]):
		it["cleaned"] = true
		it["stamp_kind"] = "tarik"
		it["stamp_t"] = 1.0
		cleaned += 1
		add_combo(1)
		SoundFX.stamp()
		fx.trigger_hitstop(55.0)
		fx.trigger_shake(0.0, 5.0, 0.18)
		fx.trigger_zoom_punch(0.03)
		fx.trigger_flash(Color("#8BF5CB"), 0.08)
		fx.spawn_particles(c + Vector2(0, -8), "spore", 12)
		fx.spawn_particles(c + Vector2(0, -10), "sparkle", 16)
		fx.spawn_float(c + Vector2(0, -18), "TARIK! (%d/%d)" % [cleaned, total_bad], Color("#8BF5CB"), 14)
		if _sparkle_particles != null:
			_sparkle_particles.position = c
		var g: Dictionary = get_hygiene_grade()
		if _count_lbl != null:
			_count_lbl.text = "BERSIHKAN: %d / %d" % [cleaned, total_bad]
		if _grade_lbl != null:
			_grade_lbl.text = "NILAI: %s" % str(g["grade"])
			_grade_lbl.add_theme_color_override("font_color", g["color"] as Color)
		if _note_lbl != null:
			_note_lbl.text = "[BERSIH] %s ditarik & dibersihkan! Sisa %d temuan kotor." % [str(it["name"]), total_bad - cleaned]
			_note_lbl.add_theme_color_override("font_color", Color("#8BF5CB"))
		if cleaned >= total_bad:
			SoundFX.mg_success(2)
			SoundFX.mg_whoosh(1)
			fx.trigger_impact_frame(0.065, Color("#52B788"))
			fx.spawn_particles(Vector2(STAGE_W * 0.5, 120.0), "sparkle", 28)
			finish_game(
				true,
				{"headline": "Dapur Lolos Sidak dengan Nilai A+!"},
				"SERTIFIKAT HIGIENIS A+!",
				"Seluruh pelanggaran dapur bersih tuntas!",
				instant_finish
			)
		return true

	# Clean item clicked -> penalty!
	reset_combo()
	it["wrong_flash_t"] = 0.55
	it["stamp_kind"] = "lulus"
	it["stamp_t"] = 1.0
	var pen: float = float(_cfg.get("wrong_click_time_penalty_sec", 3.0))
	var min_t: float = float(_cfg.get("min_time_after_penalty_sec", 1.0))
	time_left = maxf(min_t, time_left - pen)
	if hud != null:
		hud.update_timer(time_left, 0.0)
	SoundFX.mg_buzz()
	fx.trigger_shake(9.0, 3.0, 0.24)
	fx.trigger_zoom_punch(0.018, 0.024)
	fx.trigger_flash(Color("#EF4444"), 0.14)
	fx.spawn_particles(c + Vector2(0, -8), "bad", 12)
	fx.spawn_float(c + Vector2(0, -18), "-%.0f DETIK!" % pen, Color("#FFB0B0"), 15)
	if _note_lbl != null:
		_note_lbl.text = "[SALAH] %s itu bahan BERSIH (LULUS)! Waktu berkurang -%.0f detik!" % [str(it["name"]), pen]
		_note_lbl.add_theme_color_override("font_color", Color("#FFB0B0"))
	return false

func _find_slot_at(pt: Vector2) -> int:
	for i in range(items.size()):
		if slot_rect(i).has_point(pt):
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
		_mouse_pos = _to_stage(event.position)
		_mouse_inside = true
		_hover_idx = _find_slot_at(_mouse_pos)
		if _hover_idx >= 0:
			cursor_idx = _hover_idx
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		_mouse_pos = _to_stage(event.position)
		_mouse_inside = true
		var idx: int = _find_slot_at(_mouse_pos)
		if idx >= 0:
			inspect_slot(idx)

func _unhandled_input(event: InputEvent) -> void:
	if not active or not visible:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var kc: Key = event.keycode
		if kc == KEY_RIGHT or kc == KEY_D:
			cursor_idx = (cursor_idx + 1) % items.size()
		elif kc == KEY_LEFT or kc == KEY_A:
			cursor_idx = (cursor_idx + items.size() - 1) % items.size()
		elif kc == KEY_DOWN or kc == KEY_S:
			cursor_idx = (cursor_idx + COLS) % items.size()
		elif kc == KEY_UP or kc == KEY_W:
			cursor_idx = (cursor_idx + items.size() - COLS) % items.size()
		elif kc == KEY_SPACE or kc == KEY_ENTER:
			inspect_slot(cursor_idx)
		else:
			return
		_mouse_pos = slot_rect(cursor_idx).get_center()
		_mouse_inside = true
		get_viewport().set_input_as_handled()

func _on_time_expired() -> void:
	finish_game(
		false,
		{"headline": "Kena Denda Sidak Dinas Kesehatan!"},
		"WAKTU SIDAK HABIS!",
		"Masih tersisa %d pelanggaran kotor di dapur." % (total_bad - cleaned)
	)

func _on_game_tick(sim_dt: float, raw_dt: float) -> void:
	_elapsed += sim_dt
	for it in items:
		if float(it["wrong_flash_t"]) > 0.0:
			it["wrong_flash_t"] = maxf(0.0, float(it["wrong_flash_t"]) - raw_dt)
		if float(it["stamp_t"]) > 0.0 and str(it["stamp_kind"]) == "lulus":
			it["stamp_t"] = maxf(0.0, float(it["stamp_t"]) - raw_dt * 1.25)

	if _magnifier_light != null:
		_magnifier_light.position = _mouse_pos
		_magnifier_light.energy = 1.38 if _mouse_inside else 1.05
	if _plaque_light != null:
		var g: Dictionary = get_hygiene_grade()
		_plaque_light.color = g["color"] as Color
		_plaque_light.energy = 0.78 + 0.14 * sin(_elapsed * 4.0)

	# Keep native GPU spore emitter drifting over uncleaned contaminated items
	if _spore_particles != null:
		var bad_indices: Array = []
		for i in range(items.size()):
			var it_d: Dictionary = items[i]
			if bool(it_d["bad"]) and not bool(it_d["cleaned"]):
				bad_indices.append(i)
		if bad_indices.is_empty():
			_spore_particles.emitting = false
		else:
			_spore_particles.emitting = true
			var target_slot: int = int(bad_indices[int(floor(_elapsed * 0.9)) % bad_indices.size()])
			if _hover_idx >= 0 and bad_indices.has(_hover_idx):
				target_slot = _hover_idx
			_spore_particles.position = slot_rect(target_slot).get_center() + Vector2(0, -10)

	if _stage_rig != null:
		var t_ratio: float = clampf(time_left / maxf(1.0, max_duration), 0.0, 1.0)
		var is_urg: bool = time_left <= float(_cfg.get("urgent_sec", 6.0)) and time_left > 0.0
		_stage_rig.sync_from_feel(fx, raw_dt, t_ratio, is_urg, "%.0fs" % ceilf(time_left))

func _draw_stage(canvas: Node2D) -> void:
	var font_m: Font = ThemeBuilder.get_font_mono()
	var font_s: Font = ThemeBuilder.get_font_sans(700)

	# 1. Peranakan Kitchen Tile Backsplash + 3 Teak Wooden Shelves
	var ts: float = 28.0
	for r in range(int(ceil(STAGE_H / ts))):
		for c in range(int(ceil(STAGE_W / ts))):
			var tc: Color = Color("#E9D9BA") if (r + c) % 2 == 0 else Color("#2A6F58")
			canvas.draw_rect(Rect2(float(c) * ts, float(r) * ts, ts, ts), tc)
	canvas.draw_rect(Rect2(0, 0, STAGE_W, STAGE_H), Color(0.13, 0.08, 0.05, 0.54))

	for row in range(ROWS):
		var sy_ledge: float = SHELF_START_Y + float(row) * (SLOT_H + SLOT_GAP_Y) + SLOT_H - 18.0
		MinigameVisualKit.draw_wood_grain_rect(canvas, Rect2(20, sy_ledge, STAGE_W - 40, 22), Color("#7A4A28"), Color("#A86E3E"), 22.0)

	# 2. Top Wall Hygiene Certificate Plaque
	var g: Dictionary = get_hygiene_grade()
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(STAGE_W * 0.5 - 182, 8, 364, 36), Color("#2B1B12"), MinigameVisualKit.WOOD_FRAME, g["color"] as Color, true)
	canvas.draw_string(font_m, Vector2(STAGE_W * 0.5 - 178, 30), "SERTIFIKAT DAPUR: NILAI %s  •  TEMUAN %d/%d" % [str(g["grade"]), cleaned, total_bad], HORIZONTAL_ALIGNMENT_CENTER, 356, 11, Color("#F6ECD4"))

	# 3. 12 Kitchen Shelf Slots (ZERO Color Spoilers — Neutral Frame for All Uninspected Items!)
	for idx in range(items.size()):
		var it: Dictionary = items[idx]
		var sr: Rect2 = slot_rect(idx)
		var is_cl: bool = bool(it["cleaned"])
		var is_bad_fl: bool = float(it["wrong_flash_t"]) > 0.0
		var is_foc: bool = (_hover_idx == idx) or (not _mouse_inside and cursor_idx == idx)

		var bg: Color = Color(0.12, 0.35, 0.26, 0.72) if is_cl else (
			Color(0.60, 0.11, 0.11, 0.72) if is_bad_fl else (
				Color(0.29, 0.17, 0.09, 0.88) if is_foc else Color(0.13, 0.08, 0.05, 0.74)
			)
		)
		var bd: Color = Color("#52B788") if is_cl else (Color("#EF4444") if is_bad_fl else (Color("#FFD166") if is_foc else Color(0.66, 0.43, 0.24, 0.48)))
		canvas.draw_rect(Rect2(sr.position.x, sr.position.y, sr.size.x, sr.size.y - 14), bg)
		canvas.draw_rect(Rect2(sr.position.x + 1, sr.position.y + 1, sr.size.x - 2, sr.size.y - 16), bd, false, 2.4 if is_foc else 1.5)

		# Neutral tag sticker top-right
		canvas.draw_rect(Rect2(sr.end.x - 66, sr.position.y + 4, 62, 15), Color("#2A1A14"))
		canvas.draw_string(font_m, Vector2(sr.end.x - 66, sr.position.y + 15), "BERSIH" if is_cl else str(it["tag"]), HORIZONTAL_ALIGNMENT_CENTER, 62, 9, Color("#8BF5CB") if is_cl else Color("#E8D5AE"))

		# Visual Sprite
		_draw_item_sprite(canvas, it, Vector2(sr.get_center().x, sr.get_center().y - 12), font_m)

		# Wooden nameplate strip below item
		canvas.draw_rect(Rect2(sr.position.x + 6, sr.end.y - 22, sr.size.x - 12, 20), Color("#24140B"))
		canvas.draw_rect(Rect2(sr.position.x + 6, sr.end.y - 22, sr.size.x - 12, 20), Color("#FFD166") if is_foc else Color("#A86E3E"), false, 1.2)
		canvas.draw_string(font_s, Vector2(sr.position.x + 8, sr.end.y - 8), "DIBERSIHKAN" if is_cl else str(it["name"]), HORIZONTAL_ALIGNMENT_CENTER, sr.size.x - 16, 10, Color("#8BF5CB") if is_cl else Color("#FFF5DE"))

		# TARIK! / LULUS! Stamp Imprint
		var sk: String = str(it["stamp_kind"])
		if not sk.is_empty() and (is_cl or float(it["stamp_t"]) > 0.0):
			var is_t: bool = sk == "tarik"
			var st_r: Rect2 = Rect2(sr.get_center().x - 42, sr.get_center().y - 24, 84, 22)
			canvas.draw_rect(st_r, Color(0.12, 0.42, 0.32, 0.94) if is_t else Color(0.73, 0.11, 0.11, 0.92))
			canvas.draw_rect(st_r.grow(-2), Color("#A7F3D0") if is_t else Color("#FECACA"), false, 1.8)
			canvas.draw_string(font_m, Vector2(st_r.position.x, st_r.position.y + 15), "TARIK!" if is_t else "LULUS!", HORIZONTAL_ALIGNMENT_CENTER, 84, 11, Color("#FFFFFF"))

func _draw_fx_overlay(canvas: Node2D) -> void:
	# Unshaded Brass Magnifying Glass Cursor with Lens Reflection + Floating Score Pops
	if _mouse_inside and active:
		canvas.draw_circle(_mouse_pos, 32.0, Color(0.84, 0.96, 1.0, 0.12))
		canvas.draw_arc(_mouse_pos, 26.0, -PI * 0.78, -PI * 0.38, 12, Color(1.0, 1.0, 1.0, 0.65), 2.5, true)
		canvas.draw_line(_mouse_pos + Vector2(21, 21), _mouse_pos + Vector2(40, 40), MinigameVisualKit.OUTLINE_PRIMARY, 8.5)
		canvas.draw_line(_mouse_pos + Vector2(21, 21), _mouse_pos + Vector2(39, 39), Color("#9C5A2D"), 5.0)
		canvas.draw_arc(_mouse_pos, 30.0, 0.0, TAU, 28, MinigameVisualKit.OUTLINE_PRIMARY, 6.0)
		canvas.draw_arc(_mouse_pos, 30.0, 0.0, TAU, 28, Color("#FFD166"), 3.0)
		# Crisp optical focus tick marks
		canvas.draw_line(_mouse_pos + Vector2(-9, 0), _mouse_pos + Vector2(-4, 0), Color(1.0, 0.95, 0.70, 0.55), 1.5)
		canvas.draw_line(_mouse_pos + Vector2(4, 0), _mouse_pos + Vector2(9, 0), Color(1.0, 0.95, 0.70, 0.55), 1.5)
		canvas.draw_line(_mouse_pos + Vector2(0, -9), _mouse_pos + Vector2(0, -4), Color(1.0, 0.95, 0.70, 0.55), 1.5)
		canvas.draw_line(_mouse_pos + Vector2(0, 4), _mouse_pos + Vector2(0, 9), Color(1.0, 0.95, 0.70, 0.55), 1.5)

	fx.draw_all(canvas, Vector2(STAGE_W, STAGE_H), Color("#52B788"))

func _draw_item_sprite(canvas: Node2D, it: Dictionary, center: Vector2, font_m: Font) -> void:
	var ix: float = round(center.x)
	var iy: float = round(center.y)
	var idx_i: int = int(it["index"])
	if bool(it["cleaned"]):
		var pulse: float = 1.0 + 0.14 * sin(_elapsed * 7.0 + float(idx_i))
		MinigameVisualKit.draw_comic_starburst(canvas, Vector2(ix, iy - 2), 14.0 * pulse, 6.0 * pulse, 5, Color("#8BF5CB"), Color("#246E54"))
		MinigameVisualKit.draw_comic_starburst(canvas, Vector2(ix - 18, iy + 8), 7.0, 3.0, 4, Color("#FFD166"), Color("#246E54"))
		return

	var atlas_id: String = str(it.get("atlas_ing", ""))
	if not atlas_id.is_empty():
		canvas.draw_rect(Rect2(ix - 24, iy - 22, 48, 44), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(ix - 20, iy - 26, 40, 8), Color("#7A4A28"))
		canvas.draw_rect(Rect2(ix - 22, iy - 18, 44, 38), Color(0.85, 0.95, 0.97, 0.86))
		var tex: Texture2D = _atlas_tex.get(atlas_id, null) as Texture2D
		if tex != null:
			canvas.draw_texture_rect(tex, Rect2(ix - 16, iy - 16, 32, 32), false)
		canvas.draw_rect(Rect2(ix - 18, iy - 14, 4, 20), Color(1, 1, 1, 0.65))
		return

	var key: String = str(it["key"])
	var bob: float = round(sin(_elapsed * 5.0 + float(idx_i)) * 1.2)
	match key:
		"cockroach":
			var wig: float = round(sin(_elapsed * 16.0 + float(idx_i)) * 2.0)
			canvas.draw_rect(Rect2(ix - 14, iy - 12 + bob, 28, 26), MinigameVisualKit.OUTLINE_PRIMARY)
			canvas.draw_rect(Rect2(ix - 12, iy - 8 + bob, 24, 20), Color("#6B3418"))
			canvas.draw_rect(Rect2(ix - 8, iy - 15 + bob, 16, 8), Color("#4A210D"))
			canvas.draw_line(Vector2(ix - 5, iy - 15 + bob), Vector2(ix - 18, iy - 24 + wig), MinigameVisualKit.OUTLINE_PRIMARY, 2.0)
			canvas.draw_line(Vector2(ix + 5, iy - 15 + bob), Vector2(ix + 18, iy - 24 - wig), MinigameVisualKit.OUTLINE_PRIMARY, 2.0)
		"spoiled_milk":
			canvas.draw_rect(Rect2(ix - 16, iy - 20, 32, 42), MinigameVisualKit.OUTLINE_PRIMARY)
			canvas.draw_rect(Rect2(ix - 14, iy - 14, 28, 34), Color("#D9E4C7"))
			canvas.draw_rect(Rect2(ix - 14, iy - 4, 28, 14), Color("#84A955"))
			var sp: float = fposmod(_elapsed * 1.1 + float(idx_i), 1.0)
			canvas.draw_rect(Rect2(ix - 6, iy - 22 - sp * 12.0, 4, 4), Color(0.52, 0.80, 0.09, 1.0 - sp))
		"moldy_sponge":
			canvas.draw_rect(Rect2(ix - 22, iy - 10, 44, 26), MinigameVisualKit.OUTLINE_PRIMARY)
			canvas.draw_rect(Rect2(ix - 20, iy - 8, 40, 16), Color("#D9B44A"))
			canvas.draw_rect(Rect2(ix - 20, iy + 8, 40, 6), Color("#4D7C0F"))
			canvas.draw_rect(Rect2(ix - 14, iy - 4, 8, 6), Color("#365314"))
			canvas.draw_rect(Rect2(ix + 4, iy - 6, 9, 7), Color("#365314"))
		"moldy_bread":
			canvas.draw_rect(Rect2(ix - 20, iy - 16, 40, 36), MinigameVisualKit.OUTLINE_PRIMARY)
			canvas.draw_rect(Rect2(ix - 18, iy - 14, 36, 32), Color("#C99652"))
			canvas.draw_rect(Rect2(ix - 14, iy - 8, 28, 22), Color("#F2E5C8"))
			canvas.draw_rect(Rect2(ix - 9, iy - 4, 8, 8), Color("#3F6212"))
			canvas.draw_rect(Rect2(ix + 2, iy + 2, 9, 8), Color("#3F6212"))
		"unlabeled_syrup":
			canvas.draw_rect(Rect2(ix - 8, iy - 24, 16, 8), MinigameVisualKit.OUTLINE_PRIMARY)
			canvas.draw_rect(Rect2(ix - 16, iy - 16, 32, 38), MinigameVisualKit.OUTLINE_PRIMARY)
			canvas.draw_rect(Rect2(ix - 14, iy - 14, 28, 34), Color("#C084FC"))
			canvas.draw_rect(Rect2(ix - 11, iy - 4, 22, 16), Color("#FEF3C7"))
			canvas.draw_string(font_m, Vector2(ix - 11, iy + 9), "?", HORIZONTAL_ALIGNMENT_CENTER, 22, 13, Color("#991B1B"))
		"open_trash":
			canvas.draw_rect(Rect2(ix - 18, iy - 12, 36, 34), MinigameVisualKit.OUTLINE_PRIMARY)
			canvas.draw_rect(Rect2(ix - 16, iy - 8, 32, 28), Color("#64748B"))
			canvas.draw_rect(Rect2(ix - 20, iy - 14, 34, 5), Color("#94A3B8"))
			canvas.draw_rect(Rect2(ix + sin(_elapsed * 11.0) * 10.0, iy - 20, 3, 3), MinigameVisualKit.OUTLINE_PRIMARY)
		"rusty_pan":
			canvas.draw_circle(Vector2(ix - 4, iy + 2), 19.0, MinigameVisualKit.OUTLINE_PRIMARY)
			canvas.draw_circle(Vector2(ix - 4, iy + 2), 16.0, Color("#475569"))
			canvas.draw_rect(Rect2(ix - 13, iy - 6, 12, 10), Color("#9A3412"))
			canvas.draw_rect(Rect2(ix - 2, iy + 2, 10, 9), Color("#C2410C"))
			canvas.draw_rect(Rect2(ix + 12, iy - 6, 18, 6), Color("#7A4A28"))
		"hand_soap":
			canvas.draw_rect(Rect2(ix - 14, iy - 12, 28, 34), MinigameVisualKit.OUTLINE_PRIMARY)
			canvas.draw_rect(Rect2(ix - 5, iy - 22, 14, 10), MinigameVisualKit.OUTLINE_PRIMARY)
			canvas.draw_rect(Rect2(ix - 12, iy - 10, 24, 30), Color("#38BDF8"))
			canvas.draw_rect(Rect2(ix - 8, iy - 2, 16, 14), Color("#F0F9FF"))
			canvas.draw_rect(Rect2(ix - 2, iy, 4, 8), Color("#0284C7"))
		_:
			# Sterile porcelain kopitiam cup
			canvas.draw_rect(Rect2(ix - 18, iy + 12, 36, 8), MinigameVisualKit.OUTLINE_PRIMARY)
			canvas.draw_rect(Rect2(ix - 14, iy - 10, 26, 22), MinigameVisualKit.OUTLINE_PRIMARY)
			canvas.draw_rect(Rect2(ix - 12, iy - 8, 22, 18), Color("#F8FAFC"))
			canvas.draw_rect(Rect2(ix - 12, iy - 2, 22, 4), Color("#2E7D63"))

	# Subtle green spore motes over uncleaned bad items (visual cue instead of button spoiler!)
	if bool(it["bad"]):
		var p: float = fposmod(_elapsed * 0.75 + float(idx_i) * 0.21, 1.0)
		canvas.draw_rect(Rect2(ix - 12.0 + sin(_elapsed * 3.0 + float(idx_i)) * 8.0, iy - 14.0 - p * 14.0, 3, 3), Color(0.52, 0.80, 0.09, sin(p * PI) * 0.65))
