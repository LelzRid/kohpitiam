class_name MgDay5Rats
extends MinigameShared.BaseMinigame
## HARI 5: SERANGAN TIKUS GUDANG — Night Pantry 04:30 Canvas, Animated 3-Tone Scurrying Rats,
## Broom Cursor + Bonk Smear + Lose Dilemma Choice (Discard 50% vs Serve Contaminated Ending Flag)!

const STAGE_W: float = 820.0
const STAGE_H: float = 430.0
const CENTER: Vector2 = Vector2(410.0, 218.0)

var pantry_hp: int = 100
var swatted: int = 0
var rats: Array = []    # [{ pos: Vector2, speed: float, phase: float, variant: int }]
var ko_rats: Array = [] # [{ pos: Vector2, vel: Vector2, spin: float, life: float }]
var dilemma_open: bool = false

var _cfg: Dictionary = {}
var _elapsed: float = 0.0
var _spawn_acc: float = 0.0
var _mouse_pos: Vector2 = Vector2(500.0, 188.0)
var _mouse_inside: bool = false
var _broom_swing_t: float = 0.0
var _pallet_hit_t: float = 0.0
var _thermos_steam: Array = []
var _kopi_tex: Texture2D = null
var _roti_tex: Texture2D = null

var _stage_rig: MinigameVisualKit.NativeStageRig = null
var _overhead_light: PointLight2D = null
var _flashlight: PointLight2D = null
var _hp_lbl: Label = null
var _msg_lbl: Label = null
var _dilemma_overlay: Control = null

func get_stage_rig() -> MinigameVisualKit.NativeStageRig:
	return _stage_rig

func _ready() -> void:
	_cfg = BalanceConfig.MINIGAME_BALANCE["day5_rats"]
	pantry_hp = int(_cfg.get("initial_hp", 100))
	setup_shell(
		"day5_rats",
		"HARI 5 — PUKUL MUNDUR SERANGAN TIKUS GUDANG!",
		"Klik tikus (atau tekan [SPASI] di posisi kursor) untuk mengayunkan sapu lidi! Lindungi palet kopi & roti selama %ds!" % int(_cfg.get("duration_sec", 20)),
		float(_cfg.get("duration_sec", 20.0)),
		float(_cfg.get("urgent_sec", 6.0)),
		"cyan"
	)

	_kopi_tex = PixelAtlas.get_ingredient_icon("kopi")
	_roti_tex = PixelAtlas.get_ingredient_icon("roti")

	var stage_card: PanelContainer = ThemeBuilder.make_card(Color("#141826"), ThemeBuilder.BRASS, 4)
	stage_card.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_stage_rig = MinigameVisualKit.NativeStageRig.new(Vector2(STAGE_W, STAGE_H), true, "cyan")
	_stage_rig.custom_minimum_size = Vector2(780, 382)
	# Dim 04:30 night pantry atmosphere with warm overhead bulb + cursor flashlight + moonlight vents
	_stage_rig.set_ambient_modulate(Color("#5C6782"))
	_overhead_light = _stage_rig.add_point_light("OverheadPantryBulb", CENTER, Color("#FFB952"), 1.18, 3.3, "radial")
	_flashlight = _stage_rig.add_point_light("BroomFlashlight", _mouse_pos, Color("#FFF0C4"), 1.38, 2.35, "radial")
	_stage_rig.add_point_light("MoonlightVentL", Vector2(162.0, 56.0), Color("#7CB4EC"), 0.58, 1.85, "radial")
	_stage_rig.add_point_light("MoonlightVentR", Vector2(662.0, 56.0), Color("#7CB4EC"), 0.58, 1.85, "radial")
	_stage_rig.stage_draw.connect(_draw_stage)
	_stage_rig.overlay_draw.connect(_draw_fx_overlay)
	_stage_rig.gui_input.connect(_on_stage_input)
	_stage_rig.mouse_exited.connect(func(): _mouse_inside = false)
	fx.attach_rig(_stage_rig)
	stage_card.add_child(_stage_rig)
	main_vb.add_child(stage_card)

	var foot: HBoxContainer = HBoxContainer.new()
	foot.add_theme_constant_override("separation", 10)
	foot.add_child(ThemeBuilder.make_portrait("awen", Vector2(36, 36)))
	_msg_lbl = ThemeBuilder.make_label("Klik tikus atau tekan [SPASI] untuk mengayunkan sapu lidi! Jaga palet stok tengah!", 11, ThemeBuilder.TEXT_LIGHT, true)
	_msg_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	foot.add_child(_msg_lbl)
	_hp_lbl = ThemeBuilder.make_mono_label("STOK AMAN: %d%%" % pantry_hp, 13, Color("#52B788"))
	foot.add_child(_hp_lbl)
	main_vb.add_child(foot)

func spawn_rat() -> Dictionary:
	var edge: int = randi() % 4
	var p: Vector2 = Vector2.ZERO
	if edge == 0:
		p = Vector2(44.0 + randf() * (STAGE_W - 88.0), 26.0)
	elif edge == 1:
		p = Vector2(STAGE_W - 24.0, 36.0 + randf() * (STAGE_H - 72.0))
	elif edge == 2:
		p = Vector2(44.0 + randf() * (STAGE_W - 88.0), STAGE_H - 24.0)
	else:
		p = Vector2(24.0, 36.0 + randf() * (STAGE_H - 72.0))
	var r: Dictionary = {
		"pos": p,
		"speed": float(_cfg.get("rat_speed_min", 52.0)) + randf() * float(_cfg.get("rat_speed_range", 34.0)),
		"phase": randf() * 6.0,
		"variant": randi() % 2,
	}
	rats.append(r)
	return r

func swat_at(pt: Vector2) -> int:
	if not active or dilemma_open:
		return 0
	_broom_swing_t = 0.20
	var swing_ang: float = (pt - CENTER).angle()
	var hits_now: int = 0
	for i in range(rats.size() - 1, -1, -1):
		var r: Dictionary = rats[i]
		var rp: Vector2 = r["pos"] as Vector2
		if rp.distance_to(pt) < 62.0:
			var ang: float = (rp - CENTER).angle()
			ko_rats.append({
				"pos": rp,
				"vel": Vector2(cos(ang) * 340.0, sin(ang) * 340.0 - 90.0),
				"spin": 0.0,
				"life": 0.62,
			})
			rats.remove_at(i)
			swatted += 1
			hits_now += 1

	fx.spawn_smear(pt, swing_ang, "bonk", Color("#FFD166") if hits_now > 0 else Color("#F4E7CB"), 0.22)
	if hits_now > 0:
		add_combo(hits_now)
		SoundFX.hit()
		var is_multi: bool = hits_now >= 2
		fx.trigger_hitstop(72.0 if is_multi else 50.0)
		fx.trigger_shake(11.0 if is_multi else 7.0, -3.0, 0.24 if is_multi else 0.16)
		fx.trigger_zoom_punch(0.05 if is_multi else 0.022)
		fx.trigger_flash(Color("#FFD166"), 0.09)
		fx.trigger_squash("pallet", 1.08, 0.94, 0.16)
		fx.spawn_particles(pt, "spark", 18 if is_multi else 11)
		fx.spawn_particles(pt, "dust", 9)
		var pop_txt: String = ("DOUBLE PLAK! x%d" % hits_now) if is_multi else (("PLAK! x%d" % combo) if combo >= 3 else "PLAK!")
		fx.spawn_float(pt + Vector2(0, -20), pop_txt, Color("#FFF1C9") if is_multi else Color("#FFD166"), 16 if is_multi else 14)
		if is_multi or (combo > 0 and combo % 5 == 0):
			fx.trigger_impact_frame(0.068 if is_multi else 0.054)
		if _msg_lbl != null:
			_msg_lbl.text = "Tersapu bersih! %d tikus sudah K.O. — jaga terus palet tengah!" % swatted
			_msg_lbl.add_theme_color_override("font_color", Color("#8BF5CB"))
	else:
		SoundFX.mg_whoosh(-1)
		fx.spawn_particles(pt, "dust", 5)
	return hits_now

func apply_pallet_damage(dmg: int) -> void:
	if not active or dilemma_open:
		return
	pantry_hp = maxi(0, pantry_hp - dmg)
	_pallet_hit_t = 0.35
	reset_combo()
	if _hp_lbl != null:
		_hp_lbl.text = "STOK AMAN: %d%%" % pantry_hp
		_hp_lbl.add_theme_color_override("font_color", Color("#FF6B6B") if pantry_hp <= 40 else Color("#52B788"))
	SoundFX.mg_buzz()
	fx.trigger_shake(9.0, 4.0, 0.24)
	fx.trigger_zoom_punch(0.02, 0.028)
	fx.trigger_flash(Color("#EF4444"), 0.18)
	fx.trigger_squash("pallet", 1.18, 0.82, 0.24)
	fx.spawn_particles(CENTER, "bad", 12)
	fx.spawn_float(CENTER + Vector2(0, -34), "-%d%% STOK!" % dmg, Color("#FFB0B0"), 15)
	if _msg_lbl != null:
		_msg_lbl.text = "AWAS! Tikus menggerogoti karung bahan! Sisa stok aman %d%%!" % pantry_hp
		_msg_lbl.add_theme_color_override("font_color", Color("#FFB0B0"))
	if pantry_hp <= 0:
		trigger_defeat()

func trigger_victory(instant_finish: bool = false) -> void:
	if _done or dilemma_open:
		return
	SoundFX.mg_success(2)
	SoundFX.mg_whoosh(1)
	fx.trigger_impact_frame(0.068)
	fx.spawn_particles(CENTER, "spark", 28)
	finish_game(
		true,
		{"headline": "%d Tikus K.O. Terpental! Gudang Aman!" % swatted},
		"GUDANG AMAN TERKENDALI!",
		"%d tikus K.O. terpental! Stok aman %d%%!" % [swatted, pantry_hp],
		instant_finish
	)

func trigger_defeat() -> void:
	if _done or dilemma_open:
		return
	active = false
	dilemma_open = true
	SoundFX.mg_buzz()
	fx.trigger_shake(12.0, 5.0, 0.32)
	_show_lose_dilemma()

func choose_lose_dilemma(choice: String) -> bool:
	if _done:
		return false
	var clean_choice: String = "serve" if choice == "serve" else "discard"
	dilemma_open = false
	if _dilemma_overlay != null and is_instance_valid(_dilemma_overlay):
		_dilemma_overlay.queue_free()
		_dilemma_overlay = null
	SoundFX.click()
	finish_game(false, {"rat_choice": clean_choice}, "", "", true)
	return true

func _show_lose_dilemma() -> void:
	if _dilemma_overlay != null and is_instance_valid(_dilemma_overlay):
		_dilemma_overlay.queue_free()
	var mc: Dictionary = BalanceConfig.MINIGAME_CONSEQUENCES["day5_rats"]
	var loss_pct: int = int(round((1.0 - float(mc["lose_discard"]["stock_keep_ratio"])) * 100.0))
	var perc_pen: int = int(mc["lose_serve"]["percaya"])
	var data_gain: int = int(mc["lose_discard"]["data"])

	var ov: ColorRect = ColorRect.new()
	ov.color = Color(0.05, 0.03, 0.02, 0.85)
	ov.set_anchors_preset(Control.PRESET_FULL_RECT)
	var cen: CenterContainer = CenterContainer.new()
	cen.set_anchors_preset(Control.PRESET_FULL_RECT)
	ov.add_child(cen)

	var card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_PANEL, Color("#E85D5D"), 18)
	card.custom_minimum_size = Vector2(580, 0)
	var vb: VBoxContainer = VBoxContainer.new()
	vb.add_theme_constant_override("separation", 10)

	var head: Label = ThemeBuilder.make_mono_label("STOK GUDANG JEBOL — WAJIB PILIH 1 KEPUTUSAN", 13, Color("#FF9C9C"))
	head.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(head)

	var sub: Label = ThemeBuilder.make_label(
		"%d%% stok Kopi & Roti sisa terkontaminasi tikus sebelum subuh! Keputusan ini memengaruhi reputasi & jalur Ending!" % loss_pct,
		12, ThemeBuilder.TEXT_LIGHT, true
	)
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(sub)

	var row: HBoxContainer = HBoxContainer.new()
	row.add_theme_constant_override("separation", 12)

	var btn_dis: Button = Button.new()
	btn_dis.text = "1) Buang Bahan Kotor\nStok Kopi & Roti -%d%% • Percaya Aman • Data +%d" % [loss_pct, data_gain]
	btn_dis.icon = PixelAtlas.get_icon("box")
	ThemeBuilder.style_button(btn_dis, "primary")
	btn_dis.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	btn_dis.custom_minimum_size = Vector2(0, 76)
	btn_dis.pressed.connect(func(): choose_lose_dilemma("discard"))
	row.add_child(btn_dis)

	var btn_srv: Button = Button.new()
	btn_srv.text = "2) Tetap Sajikan Stok\nStok Utuh • Percaya %d • Kepuasan Jatuh & Flag Ending!" % perc_pen
	btn_srv.icon = PixelAtlas.get_icon("warning")
	ThemeBuilder.style_button(btn_srv, "danger")
	btn_srv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	btn_srv.custom_minimum_size = Vector2(0, 76)
	btn_srv.pressed.connect(func(): choose_lose_dilemma("serve"))
	row.add_child(btn_srv)

	vb.add_child(row)
	card.add_child(vb)
	cen.add_child(card)
	add_child(ov)
	_dilemma_overlay = ov

func _on_time_expired() -> void:
	if pantry_hp > 0:
		trigger_victory(false)
	else:
		trigger_defeat()

func _to_stage(local_pos: Vector2) -> Vector2:
	if _stage_rig == null:
		return local_pos
	return _stage_rig.to_logical(local_pos)

func _on_stage_input(event: InputEvent) -> void:
	if not active or dilemma_open:
		return
	if event is InputEventMouseMotion:
		_mouse_pos = _to_stage(event.position)
		_mouse_inside = true
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		_mouse_pos = _to_stage(event.position)
		_mouse_inside = true
		swat_at(_mouse_pos)

func _unhandled_input(event: InputEvent) -> void:
	if not active or dilemma_open or not visible:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_SPACE or event.keycode == KEY_ENTER:
			swat_at(_mouse_pos)
			get_viewport().set_input_as_handled()

func _on_game_tick(sim_dt: float, raw_dt: float) -> void:
	_elapsed += sim_dt
	if _broom_swing_t > 0.0:
		_broom_swing_t = maxf(0.0, _broom_swing_t - raw_dt)
	if _pallet_hit_t > 0.0:
		_pallet_hit_t = maxf(0.0, _pallet_hit_t - raw_dt)

	_spawn_acc += sim_dt
	var spawn_int: float = float(_cfg.get("spawn_interval_sec", 0.92))
	if _spawn_acc >= spawn_int:
		_spawn_acc = 0.0
		spawn_rat()

	var rat_dmg: int = int(_cfg.get("rat_damage", 12))
	for i in range(rats.size() - 1, -1, -1):
		var r: Dictionary = rats[i]
		var rp: Vector2 = r["pos"] as Vector2
		var dir: Vector2 = (CENTER - rp).normalized()
		rp += dir * float(r["speed"]) * sim_dt
		r["pos"] = rp
		if rp.distance_to(CENTER) < 64.0:
			rats.remove_at(i)
			apply_pallet_damage(rat_dmg)
			if not active:
				break

	for i in range(ko_rats.size() - 1, -1, -1):
		var kr: Dictionary = ko_rats[i]
		kr["pos"] = (kr["pos"] as Vector2) + (kr["vel"] as Vector2) * raw_dt
		kr["spin"] = float(kr["spin"]) + raw_dt * 18.0
		kr["life"] = float(kr["life"]) - raw_dt
		if float(kr["life"]) <= 0.0:
			ko_rats.remove_at(i)

	if randf() < sim_dt * 4.0:
		_thermos_steam.append({
			"pos": Vector2(88.0 + randf() * 6.0, 44.0),
			"vel": Vector2(2.0 + randf() * 4.0, -12.0 - randf() * 6.0),
			"life": 1.0,
		})
	for i in range(_thermos_steam.size() - 1, -1, -1):
		var sp: Dictionary = _thermos_steam[i]
		sp["life"] = float(sp["life"]) - sim_dt * 1.1
		sp["pos"] = (sp["pos"] as Vector2) + (sp["vel"] as Vector2) * sim_dt
		if float(sp["life"]) <= 0.0:
			_thermos_steam.remove_at(i)

	if _overhead_light != null:
		var sway_l: float = sin(_elapsed * 1.8) * 6.0
		_overhead_light.position = CENTER + Vector2(sway_l, 0.0)
		_overhead_light.energy = 1.14 + sin(_elapsed * 7.5) * 0.06 + (0.25 if _pallet_hit_t > 0.0 else 0.0)
		_overhead_light.color = Color("#FF8066") if _pallet_hit_t > 0.0 else Color("#FFB952")
	if _flashlight != null:
		_flashlight.position = _mouse_pos
		_flashlight.energy = 1.65 if _broom_swing_t > 0.0 else 1.35

	if _stage_rig != null:
		var ratio: float = clampf(time_left / maxf(1.0, max_duration), 0.0, 1.0)
		var is_urg: bool = time_left <= 6.0 and time_left > 0.0
		_stage_rig.sync_from_feel(fx, raw_dt, ratio, is_urg, "%.1fs" % time_left)

func _draw_fx_overlay(canvas: Node2D) -> void:
	if _mouse_inside and active:
		_draw_broom_cursor(canvas, _mouse_pos)
	fx.render(canvas, STAGE_W, STAGE_H, true)
	if combo >= 2:
		MinigameVisualKit.draw_diegetic_combo_meter(canvas, Vector2(STAGE_W - 82, 24), combo)

func _draw_stage(canvas: Node2D) -> void:
	# 1. Night Wooden Pantry Floorboards + Brick Ledge + Moonlight Grills
	MinigameVisualKit.draw_wood_grain_rect(canvas, Rect2(0, 0, STAGE_W, STAGE_H), Color("#2D2126"), Color("#3E2D2C"), 28.0)
	canvas.draw_rect(Rect2(0, 0, STAGE_W, 22), Color("#1D1D2E"))
	canvas.draw_rect(Rect2(0, 0, STAGE_W, 18), Color("#243452"))
	for vx in [120.0, 620.0]:
		canvas.draw_rect(Rect2(vx, 3, 84, 14), Color("#182238"))
		canvas.draw_rect(Rect2(vx + 4, 5, 76, 10), Color("#8CB8DE"))
		for gx in range(int(vx) + 16, int(vx) + 78, 16):
			canvas.draw_rect(Rect2(float(gx), 5, 3, 10), Color("#243452"))
		var beam: PackedVector2Array = PackedVector2Array([
			Vector2(vx + 4, 17), Vector2(vx + 80, 17), Vector2(vx + 114, 128), Vector2(vx - 18, 128)
		])
		canvas.draw_colored_polygon(beam, Color(0.55, 0.72, 0.87, 0.09))

	# 2. Corner Wooden Crates & Steaming Night-Watch Thermos
	for cr in [Rect2(18, 36, 56, 44), Rect2(746, 36, 56, 44), Rect2(18, 344, 62, 48), Rect2(740, 344, 62, 48)]:
		var c2: Rect2 = cr as Rect2
		canvas.draw_rect(Rect2(c2.position.x + 4, c2.position.y + 5, c2.size.x, c2.size.y), Color(0.06, 0.08, 0.14, 0.45))
		canvas.draw_rect(c2, MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(c2.grow(-2), Color("#5C3A21"))
		canvas.draw_rect(Rect2(c2.position.x + 4, c2.position.y + 4, c2.size.x - 8, 5), Color("#7A4A28"))
	canvas.draw_rect(Rect2(82, 46, 16, 26), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(84, 52, 12, 18), Color("#B84A32"))
	canvas.draw_rect(Rect2(84, 48, 12, 4), Color("#D9A441"))
	for sp in _thermos_steam:
		var p: Vector2 = sp["pos"] as Vector2
		canvas.draw_rect(Rect2(p.x, p.y, 3, 3), Color(0.91, 0.94, 1.0, float(sp["life"]) * 0.45))

	# Subtle warm floor halo under hanging bulb (enhanced by native PointLight2D!)
	canvas.draw_circle(CENTER, 138.0, Color(1.0, 0.79, 0.36, 0.08))

	# 3. Center Protected Supply Pallet
	_draw_center_pallet(canvas)

	# 4. Scurrying 3-Tone Rats & Flying KO Rats
	for r in rats:
		var rp: Vector2 = r["pos"] as Vector2
		var ang: float = (CENTER - rp).angle()
		_draw_pixel_rat(canvas, rp, ang, false, float(r["phase"]), int(r["variant"]))

	for kr in ko_rats:
		var kp: Vector2 = kr["pos"] as Vector2
		_draw_pixel_rat(canvas, kp, 0.0, true, 0.0, 0)
		MinigameVisualKit.draw_orbiting_stars(canvas, kp + Vector2(0, -16), 16.0, 6.0, _elapsed, 2)

	# 5. Overhead Dark Teak Pantry Rafters & Swaying Hanging Bulb
	canvas.draw_rect(Rect2(0, 0, 14, STAGE_H), Color(0.08, 0.06, 0.10, 0.82))
	canvas.draw_rect(Rect2(STAGE_W - 14, 0, 14, STAGE_H), Color(0.08, 0.06, 0.10, 0.82))
	var sway: float = sin(_elapsed * 1.8) * 3.0
	canvas.draw_rect(Rect2(CENTER.x - 2.0 + sway * 0.5, 0, 4, 24), Color("#1D1D2E"))
	canvas.draw_rect(Rect2(CENTER.x - 12.0 + sway * 0.5, 22, 24, 8), Color("#4A2B18"))
	canvas.draw_rect(Rect2(CENTER.x - 6.0 + sway * 0.5, 30, 12, 6), Color("#FFCA5C"))

func _draw_center_pallet(canvas: Node2D) -> void:
	var pw: float = 168.0
	var ph: float = 98.0
	var rect: Rect2 = Rect2(CENTER.x - pw * 0.5, CENTER.y - ph * 0.5, pw, ph)
	MinigameVisualKit.draw_warm_pixel_frame(
		canvas, rect, Color("#5C3A21"), MinigameVisualKit.OUTLINE_PRIMARY,
		Color("#D9A441") if pantry_hp > 40 else Color("#E85D5D"), true
	)
	for sy in range(int(rect.position.y) + 12, int(rect.end.y) - 10, 18):
		canvas.draw_rect(Rect2(rect.position.x + 6, float(sy), pw - 12, 12), Color("#7A4A28"))
		canvas.draw_rect(Rect2(rect.position.x + 6, float(sy), pw - 12, 2), Color("#A86E3E"))

	if _kopi_tex != null:
		canvas.draw_texture_rect(_kopi_tex, Rect2(CENTER.x - 66, CENTER.y - 32, 56, 56), false)
	if _roti_tex != null:
		canvas.draw_texture_rect(_roti_tex, Rect2(CENTER.x + 10, CENTER.y - 32, 56, 56), false)

	if pantry_hp <= 50:
		canvas.draw_line(CENTER + Vector2(-64, -34), CENTER + Vector2(-48, -14), MinigameVisualKit.OUTLINE_PRIMARY, 2.5)
		canvas.draw_line(CENTER + Vector2(58, 26), CENTER + Vector2(42, 10), MinigameVisualKit.OUTLINE_PRIMARY, 2.5)

	if _pallet_hit_t > 0.0:
		canvas.draw_rect(rect.grow(-4), Color(0.79, 0.23, 0.23, _pallet_hit_t))

	var bw: float = 128.0
	canvas.draw_rect(Rect2(CENTER.x - bw * 0.5 - 2, rect.end.y - 14, bw + 4, 10), MinigameVisualKit.OUTLINE_PRIMARY)
	var fill_w: float = round(bw * clampf(float(pantry_hp) / 100.0, 0.0, 1.0))
	canvas.draw_rect(Rect2(CENTER.x - bw * 0.5, rect.end.y - 12, fill_w, 6), Color("#52B788") if pantry_hp > 40 else Color("#E85D5D"))

func _draw_pixel_rat(canvas: Node2D, pos: Vector2, ang: float, is_ko: bool, phase: float, variant: int) -> void:
	var flip: float = -1.0 if (not is_ko and cos(ang) < 0.0) else 1.0
	var bob: float = 0.0 if (is_ko or int(floor(_elapsed * 14.0 + phase)) % 2 == 0) else -2.0
	var p: Vector2 = Vector2(round(pos.x), round(pos.y + bob))
	if not is_ko:
		canvas.draw_rect(Rect2(p.x - 14, p.y + 8, 28, 5), Color(0.06, 0.08, 0.14, 0.45))

	var base_col: Color = Color("#E06D6D") if is_ko else (Color("#6E697A") if variant == 0 else Color("#7A6358"))
	var hi_col: Color = Color("#FFA8A8") if is_ko else (Color("#A29BB2") if variant == 0 else Color("#A88D7D"))
	var tail_y: float = -3.0 if int(floor(_elapsed * 16.0 + phase)) % 2 == 0 else 3.0
	canvas.draw_rect(Rect2(p.x - 25.0 * flip if flip > 0 else p.x + 11.0, p.y + tail_y - 1, 14, 4), Color("#E8889F"))
	canvas.draw_rect(Rect2(p.x - 15, p.y - 10, 30, 18), Color("#1D1D2E"))
	canvas.draw_rect(Rect2(p.x - 13, p.y - 8, 26, 14), base_col)
	canvas.draw_rect(Rect2(p.x - 11, p.y - 8, 20, 4), hi_col)
	canvas.draw_rect(Rect2(p.x + (2.0 if flip > 0 else -11.0), p.y - 14, 9, 8), Color("#1D1D2E"))
	canvas.draw_rect(Rect2(p.x + (4.0 if flip > 0 else -9.0), p.y - 12, 5, 4), Color("#F7A8BA"))
	canvas.draw_rect(Rect2(p.x + (14.0 if flip > 0 else -19.0), p.y - 3, 5, 5), Color("#FB7185"))
	var ex: float = p.x + (9.0 if flip > 0 else -12.0)
	canvas.draw_rect(Rect2(ex, p.y - 5, 3, 3), Color("#C93B3B") if is_ko else Color("#1D1D2E"))

func _draw_broom_cursor(canvas: Node2D, pt: Vector2) -> void:
	canvas.draw_arc(pt, 48.0, 0.0, TAU, 24, Color(1.0, 0.82, 0.40, 0.56), 2.0)
	var swing_off: float = 12.0 if _broom_swing_t > 0.0 else 0.0
	var bx: float = round(pt.x + swing_off)
	var by: float = round(pt.y)
	canvas.draw_rect(Rect2(bx + 2, by - 46, 8, 42), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(bx + 4, by - 44, 4, 38), Color("#A86E3E"))
	canvas.draw_rect(Rect2(bx - 10, by - 8, 28, 6), Color("#C93B3B"))
	canvas.draw_rect(Rect2(bx - 16, by - 2, 40, 22), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(bx - 14, by, 36, 18), Color("#D9A441"))
	canvas.draw_rect(Rect2(bx - 12, by, 14, 16), Color("#F7D788"))
