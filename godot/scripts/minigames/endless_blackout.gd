class_name MgEndlessBlackout
extends MinigameShared.BaseMinigame
## ENDLESS HARDCORE MINIGAME 4: MATI LAMPU TOTAL — Native Godot 4.8 Darkness CanvasModulate,
## Real Cursor-Following PointLight2D Flashlight, White Lightning Flashes, 6 Interactive Tripped MCB Breakers [1-6],
## Periodic Random Breaker Trips, Analog 220V Voltmeter + Spinning Flywheel & Crank [SPASI]!

const STAGE_W: float = 820.0
const STAGE_H: float = 430.0
const MCB_BOX: Rect2 = Rect2(266.0, 126.0, 332.0, 214.0)
const CRANK_BTN: Rect2 = Rect2(30.0, 298.0, 214.0, 102.0)

var power: float = 20.0
var display_power: float = 20.0
var target_power: float = 100.0
var breakers: Array = [true, false, true, false, true, false]

var _cfg: Dictionary = {}
var _elapsed: float = 0.0
var _rotor_angle: float = 0.0
var _trip_acc: float = 0.0
var _lightning_cd: float = 3.2
var _crank_kick: float = 0.0
var _white_flash: float = 0.0
var _lightning_bolt_t: float = 0.0
var _lightning_bolt_pts: PackedVector2Array = PackedVector2Array()
var _smoke_puffs: Array = []
var _mouse_pos: Vector2 = Vector2(432.0, 246.0)
var _mouse_inside: bool = false
var _hover_mcb: int = -1
var _hover_crank: bool = false

var _stage_rig: MinigameVisualKit.NativeStageRig = null
var _flashlight: PointLight2D = null
var _mcb_light: PointLight2D = null
var _gen_light: PointLight2D = null
var _lightning_light: PointLight2D = null
var _pwr_lbl: Label = null
var _msg_lbl: Label = null

func get_stage_rig() -> MinigameVisualKit.NativeStageRig:
	return _stage_rig

func _ready() -> void:
	_cfg = BalanceConfig.MINIGAME_BALANCE["endless_blackout"]
	power = float(_cfg.get("initial_power", 20))
	display_power = power
	target_power = float(_cfg.get("target_power", 100))
	breakers = [true, false, true, false, true, false]

	setup_shell(
		"endless_blackout",
		"KRISIS ENDLESS — NYALAKAN PANEL MCB & POMPA GENSET %d%%!" % int(target_power),
		"1) Klik semua MCB MERAH (ANJLOK) [1–6] agar HIJAU, lalu 2) Pompa TUAS GENSET [KLIK / SPASI] sampai %d%% sebelum freezer mencair!" % int(target_power),
		float(_cfg.get("duration_sec", 20.0)),
		float(_cfg.get("urgent_sec", 6.0)),
		"gold"
	)

	var stage_card: PanelContainer = ThemeBuilder.make_card(Color("#0E1424"), ThemeBuilder.BRASS, 4)
	stage_card.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_stage_rig = MinigameVisualKit.NativeStageRig.new(Vector2(STAGE_W, STAGE_H), true, "gold")
	_stage_rig.custom_minimum_size = Vector2(780, 382)
	if _stage_rig.diegetic_timer != null:
		_stage_rig.diegetic_timer.set_anchors_preset(Control.PRESET_TOP_LEFT)
		_stage_rig.diegetic_timer.offset_left = 266.0
		_stage_rig.diegetic_timer.offset_right = 456.0
		_stage_rig.diegetic_timer.offset_top = 10.0
		_stage_rig.diegetic_timer.offset_bottom = 26.0

	# Near-total blackout darkness + real cursor-following PointLight2D flashlight + white lightning flash
	_stage_rig.set_ambient_modulate(Color("#121726"))
	_flashlight = _stage_rig.add_point_light("CursorFlashlight", _mouse_pos, Color("#FFF4D4"), 1.72, 3.15, "radial")
	_mcb_light = _stage_rig.add_point_light("McbEmergencyGlow", MCB_BOX.get_center(), Color("#FF5252"), 0.62, 2.35, "radial")
	_gen_light = _stage_rig.add_point_light("GeneratorSparkLight", Vector2(136.0, 190.0), Color("#FFD166"), 0.45, 2.1, "radial")
	_lightning_light = _stage_rig.add_point_light("LightningFlashLight", Vector2(STAGE_W * 0.5, 96.0), Color("#F2F9FF"), 0.0, 7.5, "radial")

	_stage_rig.stage_draw.connect(_draw_stage)
	_stage_rig.overlay_draw.connect(_draw_fx_overlay)
	_stage_rig.gui_input.connect(_on_stage_input)
	_stage_rig.mouse_exited.connect(func():
		_mouse_inside = false
		_hover_mcb = -1
		_hover_crank = false
	)
	fx.attach_rig(_stage_rig)
	stage_card.add_child(_stage_rig)
	main_vb.add_child(stage_card)

	var foot: HBoxContainer = HBoxContainer.new()
	foot.add_theme_constant_override("separation", 10)
	foot.add_child(ThemeBuilder.make_portrait("awen", Vector2(36, 36)))
	_msg_lbl = ThemeBuilder.make_label("Arahkan senter, naikkan semua MCB MERAH [1–6], lalu pompa Tuas Genset [SPASI] sampai 100%!", 11, ThemeBuilder.TEXT_LIGHT, true)
	_msg_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	foot.add_child(_msg_lbl)
	_pwr_lbl = ThemeBuilder.make_mono_label("DAYA: %d%%" % int(power), 13, ThemeBuilder.GOLD_BRIGHT)
	foot.add_child(_pwr_lbl)
	main_vb.add_child(foot)

func mcb_slot_rect(i: int) -> Rect2:
	return Rect2(MCB_BOX.position.x + 16.0 + float(i) * 50.0, MCB_BOX.position.y + 68.0, 44.0, 112.0)

func all_breakers_on() -> bool:
	for b in breakers:
		if not bool(b):
			return false
	return true

func trigger_lightning_flash(intensity: float = 0.82, bolt_x: float = -1.0) -> void:
	_white_flash = maxf(_white_flash, clampf(intensity, 0.25, 1.0))
	_lightning_bolt_t = 0.26
	var start_x: float = clampf(bolt_x if bolt_x >= 0.0 else (120.0 + randf() * (STAGE_W - 240.0)), 60.0, STAGE_W - 60.0)
	_lightning_bolt_pts = PackedVector2Array()
	var cur: Vector2 = Vector2(start_x, 0.0)
	_lightning_bolt_pts.append(cur)
	for seg in range(1, 7):
		cur = Vector2(cur.x + (randf() - 0.5) * 46.0, (float(seg) / 6.0) * 210.0)
		_lightning_bolt_pts.append(cur)
	if _lightning_light != null:
		_lightning_light.position = Vector2(start_x, 110.0)
		_lightning_light.energy = 2.6 * _white_flash
	fx.trigger_flash(Color("#F0F8FF"), 0.14)
	fx.trigger_shake(4.0, 3.0, 0.14)

func flip_breaker(i: int) -> bool:
	if not active or i < 0 or i >= breakers.size():
		return false
	if bool(breakers[i]):
		return false
	breakers[i] = true
	add_combo(1)
	var sr: Rect2 = mcb_slot_rect(i)
	SoundFX.click()
	fx.trigger_zoom_punch(0.018)
	fx.spawn_particles(sr.get_center() + Vector2(0, -12), "electric", 12)
	fx.spawn_particles(sr.get_center() + Vector2(0, -12), "spark", 8)
	fx.spawn_float(Vector2(sr.get_center().x, sr.position.y - 6), "MCB #%d ON" % (i + 1), Color("#8BF5CB"), 12)

	var tripped: int = 0
	for b in breakers:
		if not bool(b):
			tripped += 1
	if _msg_lbl != null:
		if tripped == 0:
			_msg_lbl.text = "[SIAP] Semua MCB HIJAU! Cepat pompa Tuas Genset [SPASI / KLIK] sekarang!"
			_msg_lbl.add_theme_color_override("font_color", Color("#8BF5CB"))
		else:
			_msg_lbl.text = "MCB #%d menyala! Sisa %d MCB merah masih anjlok." % [i + 1, tripped]
			_msg_lbl.add_theme_color_override("font_color", ThemeBuilder.TEXT_LIGHT)
	return true

func trigger_crank(instant_finish: bool = false) -> bool:
	if not active:
		return false
	var c: Vector2 = CRANK_BTN.get_center()
	if not all_breakers_on():
		reset_combo()
		SoundFX.mg_buzz()
		fx.trigger_shake(9.0, 3.0, 0.24)
		fx.trigger_zoom_punch(0.016, 0.025)
		fx.spawn_particles(c + Vector2(0, -12), "bad", 12)
		_spawn_smoke(Vector2(136, 172), 6)
		fx.spawn_float(Vector2(c.x, CRANK_BTN.position.y - 8), "MCB MASIH ANJLOK!", Color("#FFB0B0"), 13)
		if _msg_lbl != null:
			_msg_lbl.text = "[TERTAHAN] Genset tertahan! Naikkan dulu semua MCB MERAH yang anjlok!"
			_msg_lbl.add_theme_color_override("font_color", Color("#FFB0B0"))
		return false

	var gain: float = float(_cfg.get("crank_gain", 7))
	power = clampf(power + gain, 0.0, target_power)
	add_combo(1)
	_crank_kick = 1.0
	SoundFX.coin(combo)
	fx.trigger_hitstop(42.0)
	fx.trigger_shake(0.0, 5.0, 0.14)
	fx.trigger_zoom_punch(0.026)
	fx.spawn_particles(Vector2(136, 172), "electric", 10)
	fx.spawn_particles(Vector2(136, 172), "spark", 12)
	fx.spawn_float(Vector2(136, 114), "+%d%% DAYA!" % int(gain), Color("#FFD166"), 14)
	if _pwr_lbl != null:
		_pwr_lbl.text = "DAYA: %d%%" % int(round(power))
	if power >= target_power:
		trigger_lightning_flash(1.0, STAGE_W * 0.5)
		SoundFX.mg_success(2)
		SoundFX.mg_whoosh(1)
		fx.trigger_hitstop(75.0)
		fx.trigger_impact_frame(0.07, Color("#FFFFFF"))
		fx.spawn_particles(Vector2(STAGE_W * 0.5, STAGE_H * 0.4), "electric", 24)
		fx.spawn_particles(Vector2(STAGE_W * 0.5, STAGE_H * 0.4), "spark", 22)
		if _msg_lbl != null:
			_msg_lbl.text = "BYAR! Lampu dapur & freezer es kembali menyala terang 220V!"
			_msg_lbl.add_theme_color_override("font_color", Color("#8BF5CB"))
		finish_game(
			true,
			{"headline": "Genset %d%% Stabil! Freezer & Kedai Selamat!" % int(target_power)},
			"GENSET %d%% STABIL!" % int(target_power),
			"Lampu kedai & freezer es menyala normal!",
			instant_finish
		)
	return true

func trip_breaker(i: int = -1) -> int:
	if not active:
		return -1
	var idx: int = (randi() % breakers.size()) if i < 0 else clampi(i, 0, breakers.size() - 1)
	breakers[idx] = false
	var loss: float = float(_cfg.get("trip_power_loss", 4))
	var min_p: float = float(_cfg.get("min_power_after_trip", 5))
	power = maxf(min_p, power - loss)
	reset_combo()
	var sr: Rect2 = mcb_slot_rect(idx)
	SoundFX.mg_buzz()
	trigger_lightning_flash(0.62, sr.get_center().x)
	fx.trigger_shake(7.0, 4.0, 0.22)
	fx.spawn_particles(Vector2(sr.get_center().x, sr.position.y + 44), "electric", 12)
	fx.spawn_particles(Vector2(sr.get_center().x, sr.position.y + 44), "bad", 10)
	_spawn_smoke(Vector2(sr.get_center().x, sr.position.y + 38), 7)
	fx.spawn_float(Vector2(sr.get_center().x, sr.position.y - 6), "MCB #%d TRIP!" % (idx + 1), Color("#FF9C9C"), 13)
	if _pwr_lbl != null:
		_pwr_lbl.text = "DAYA: %d%%" % int(round(power))
	if _msg_lbl != null:
		_msg_lbl.text = "[PERINGATAN] Beban melonjak! MCB #%d anjlok & berasap — klik [%d] untuk menyalakan kembali!" % [idx + 1, idx + 1]
		_msg_lbl.add_theme_color_override("font_color", Color("#FFB0B0"))
	return idx

func _spawn_smoke(origin: Vector2, count: int) -> void:
	for _i in range(count):
		_smoke_puffs.append({
			"pos": origin + Vector2((randf() - 0.5) * 18.0, (randf() - 0.5) * 10.0),
			"vel": Vector2((randf() - 0.5) * 16.0, -24.0 - randf() * 26.0),
			"sz": 6.0 + randf() * 6.0,
			"life": 0.75 + randf() * 0.45,
		})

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
		_hover_crank = CRANK_BTN.has_point(_mouse_pos)
		_hover_mcb = -1
		for i in range(breakers.size()):
			if mcb_slot_rect(i).has_point(_mouse_pos):
				_hover_mcb = i
				break
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		var pt: Vector2 = _to_stage(event.position)
		_mouse_pos = pt
		_mouse_inside = true
		if CRANK_BTN.has_point(pt):
			trigger_crank()
			return
		for i in range(breakers.size()):
			if mcb_slot_rect(i).has_point(pt):
				flip_breaker(i)
				return

func _unhandled_input(event: InputEvent) -> void:
	if not active or not visible:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var kc: Key = event.keycode
		if kc == KEY_SPACE or kc == KEY_ENTER:
			trigger_crank()
			get_viewport().set_input_as_handled()
		elif kc >= KEY_1 and kc <= KEY_6:
			flip_breaker(int(kc) - int(KEY_1))
			get_viewport().set_input_as_handled()

func _on_time_expired() -> void:
	finish_game(
		false,
		{"headline": "Gagal Nyalakan Genset — Es & Susu Mencair!"},
		"LISTRIK PADAM TOTAL!",
		"Genset gagal stabil tepat waktu."
	)

func _on_game_tick(sim_dt: float, raw_dt: float) -> void:
	_elapsed += sim_dt
	display_power += (power - display_power) * minf(1.0, raw_dt * 8.0)
	var p_ratio: float = clampf(display_power / maxf(1.0, target_power), 0.0, 1.0)
	_rotor_angle += sim_dt * ((2.6 + p_ratio * 15.0) if all_breakers_on() else 0.7)
	if _crank_kick > 0.0:
		_crank_kick = maxf(0.0, _crank_kick - raw_dt * 5.5)
	if _white_flash > 0.0:
		_white_flash = maxf(0.0, _white_flash - raw_dt * 2.5)
	if _lightning_bolt_t > 0.0:
		_lightning_bolt_t = maxf(0.0, _lightning_bolt_t - raw_dt)

	_lightning_cd -= sim_dt
	if _lightning_cd <= 0.0 and active and p_ratio < 0.92:
		_lightning_cd = 4.2 + randf() * 3.5
		trigger_lightning_flash(0.55)

	_trip_acc += sim_dt
	var trip_int: float = float(_cfg.get("trip_interval_sec", 2.8))
	if _trip_acc >= trip_int:
		_trip_acc = 0.0
		trip_breaker(-1)

	for i in range(_smoke_puffs.size() - 1, -1, -1):
		var s: Dictionary = _smoke_puffs[i]
		s["life"] = float(s["life"]) - raw_dt
		s["pos"] = (s["pos"] as Vector2) + (s["vel"] as Vector2) * raw_dt
		s["sz"] = float(s["sz"]) + raw_dt * 8.0
		if float(s["life"]) <= 0.0:
			_smoke_puffs.remove_at(i)

	# Sync native Godot 2D darkness, cursor PointLight2D flashlight & white lightning flash
	if _stage_rig != null:
		var base_amb: Color = Color("#121726").lerp(Color("#EDE8DC"), pow(p_ratio, 1.45))
		var final_amb: Color = base_amb.lerp(Color("#FFFFFF"), clampf(_white_flash * 0.92, 0.0, 1.0))
		_stage_rig.set_ambient_modulate(final_amb)

		if _flashlight != null:
			var target_fl: Vector2 = _mouse_pos if _mouse_inside else Vector2(MCB_BOX.get_center().x + sin(_elapsed * 1.4) * 58.0, MCB_BOX.get_center().y + cos(_elapsed * 1.1) * 28.0)
			_flashlight.position = target_fl
			var flicker: float = 0.06 * sin(_elapsed * 29.0) * (1.0 - p_ratio)
			_flashlight.energy = lerpf(1.78, 0.72, p_ratio) + flicker
			_flashlight.texture_scale = lerpf(3.15, 4.1, p_ratio)
		if _mcb_light != null:
			var all_on: bool = all_breakers_on()
			_mcb_light.color = Color("#52B788") if all_on else Color("#EF4444")
			_mcb_light.energy = (0.78 if all_on else (0.55 + 0.25 * absf(sin(_elapsed * 6.5)))) * (1.0 - p_ratio * 0.35)
		if _gen_light != null:
			_gen_light.energy = 0.38 + p_ratio * 0.65 + _crank_kick * 1.15
		if _lightning_light != null:
			_lightning_light.energy = _white_flash * 2.65

		var t_ratio: float = clampf(time_left / maxf(1.0, max_duration), 0.0, 1.0)
		var is_urg: bool = time_left <= float(_cfg.get("urgent_sec", 6.0)) and time_left > 0.0
		_stage_rig.sync_from_feel(fx, raw_dt, t_ratio, is_urg, "%.0fs" % ceilf(time_left))

func _draw_stage(canvas: Node2D) -> void:
	var font_m: Font = ThemeBuilder.get_font_mono()
	var font_s: Font = ThemeBuilder.get_font_sans(700)

	var p_ratio: float = clampf(display_power / maxf(1.0, target_power), 0.0, 1.0)
	var all_on: bool = all_breakers_on()

	# 1. Dark Kitchen Tiled Generator Room Wall (lit genuinely by CanvasModulate + PointLight2D!)
	var ts: float = 28.0
	for r in range(int(ceil(STAGE_H / ts))):
		for c in range(int(ceil(STAGE_W / ts))):
			canvas.draw_rect(Rect2(float(c) * ts, float(r) * ts, ts, ts), Color("#465970") if (r + c) % 2 == 0 else Color("#2E3E52"))
	canvas.draw_rect(Rect2(0, 0, STAGE_W, STAGE_H), Color(0.08, 0.12, 0.18, 0.30))

	# 2. Left Industrial Generator + Analog Voltmeter + Spinning Brass Flywheel
	_draw_generator(canvas, p_ratio, all_on, font_m)

	# 3. Center Metal MCB Panel + 6 Colored Cables + 6 Interactive Toggle Breakers
	_draw_mcb_panel(canvas, font_m)

	# 4. Right Freezer Cold-Chain Panel + Segmented Power Gauge
	_draw_freezer_and_gauge(canvas, p_ratio, all_on, font_s, font_m)

	# 5. Crank Lever Button on Canvas
	_draw_crank_btn(canvas, all_on, font_s, font_m)

	# 6. Rising Smoke Puffs
	for s in _smoke_puffs:
		var p: Vector2 = s["pos"] as Vector2
		var sz: float = float(s["sz"])
		canvas.draw_rect(Rect2(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz), Color(0.76, 0.82, 0.88, clampf(float(s["life"]) * 0.55, 0.0, 0.55)))

func _draw_fx_overlay(canvas: Node2D) -> void:
	# Unshaded flashlight rim indicator, storm lightning bolt & white flash wash + floating text
	var fl_pos: Vector2 = _flashlight.position if _flashlight != null else _mouse_pos
	canvas.draw_arc(fl_pos, 42.0, 0.0, TAU, 28, Color(1.0, 0.96, 0.82, 0.24), 1.6, true)

	if _lightning_bolt_t > 0.0 and _lightning_bolt_pts.size() >= 2:
		var ba: float = clampf(_lightning_bolt_t / 0.26, 0.0, 1.0)
		canvas.draw_polyline(_lightning_bolt_pts, Color(0.68, 0.88, 1.0, ba * 0.55), 8.0, true)
		canvas.draw_polyline(_lightning_bolt_pts, Color(1.0, 1.0, 1.0, ba * 0.95), 3.0, true)

	if _white_flash > 0.01:
		canvas.draw_rect(Rect2(0, 0, STAGE_W, STAGE_H), Color(0.98, 0.99, 1.0, minf(0.86, _white_flash * 0.72)))

	fx.draw_all(canvas, Vector2(STAGE_W, STAGE_H), Color("#FFD166"))

func _draw_generator(canvas: Node2D, p_ratio: float, all_on: bool, font_m: Font) -> void:
	var rx: float = 136.0
	var ry: float = 190.0
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(28, 36, 216, 238), Color("#263445"), Color("#5B6B82"), Color("#52B788") if all_on else Color("#9C6438"), true)
	# Analog Voltmeter Dial
	var vc: Vector2 = Vector2(rx, 98.0)
	canvas.draw_arc(vc, 36.0, PI, PI * 1.45, 14, Color("#DC2626"), 6.0)
	canvas.draw_arc(vc, 36.0, PI * 1.45, PI * 1.78, 12, Color("#F5B841"), 6.0)
	canvas.draw_arc(vc, 36.0, PI * 1.78, TAU, 10, Color("#52B788"), 6.0)
	var nang: float = PI + p_ratio * PI
	canvas.draw_line(vc, vc + Vector2(cos(nang), sin(nang)) * 30.0, Color("#FFF9EB"), 2.5)
	canvas.draw_string(font_m, Vector2(rx - 60, 116), "%dV / 220V" % int(round(p_ratio * 220.0)), HORIZONTAL_ALIGNMENT_CENTER, 120, 11, Color("#8BF5CB") if all_on else Color("#FCA5A5"))

	# Spinning Brass Flywheel
	var fc: Vector2 = Vector2(rx, ry)
	canvas.draw_circle(fc, 46.0, Color("#1D1D2E"))
	canvas.draw_circle(fc, 42.0, Color("#35475E"))
	canvas.draw_arc(fc, 42.0, 0.0, TAU, 24, Color("#52B788") if all_on else Color("#E85D5D"), 3.0)
	for k in range(6):
		var a: float = _rotor_angle + float(k) * (PI / 3.0)
		canvas.draw_line(fc, fc + Vector2(cos(a), sin(a)) * 36.0, Color("#E5B64F") if k % 2 == 0 else Color("#CBD5E1"), 5.0)
	canvas.draw_circle(fc, 11.0, Color("#182238"))
	canvas.draw_arc(fc, 11.0, 0.0, TAU, 16, Color("#FFD166"), 2.0)
	canvas.draw_string(font_m, Vector2(rx - 60, 260), "ROTOR GENSET", HORIZONTAL_ALIGNMENT_CENTER, 120, 10, Color("#F4E7CB"))

func _draw_mcb_panel(canvas: Node2D, font_m: Font) -> void:
	var b: Rect2 = MCB_BOX
	var wcols: Array = [Color("#F87171"), Color("#38BDF8"), Color("#FACC15"), Color("#4ADE80"), Color("#C084FC"), Color("#FB923C")]
	canvas.draw_rect(Rect2(b.position.x + 20, 0, b.size.x - 40, 26), Color("#475569"))
	for i in range(6):
		var sr: Rect2 = mcb_slot_rect(i)
		var wx: float = round(sr.get_center().x)
		canvas.draw_rect(Rect2(wx - 2, 24, 4, b.position.y - 16), wcols[i] as Color)
		canvas.draw_rect(Rect2(wx - 1, b.end.y, 2, STAGE_H - b.end.y), (wcols[i] as Color) if bool(breakers[i]) else Color("#64748B"))

	MinigameVisualKit.draw_warm_pixel_frame(canvas, b, Color("#334458"), Color("#64748B"), Color("#CBD5E1"), true)
	canvas.draw_rect(Rect2(b.position.x + 14, b.position.y + 14, b.size.x - 28, 36), Color("#1E293B"))
	canvas.draw_rect(Rect2(b.position.x + 14, b.position.y + 14, b.size.x - 28, 36), Color("#FFD166"), false, 1.6)
	canvas.draw_string(font_m, Vector2(b.position.x + 14, b.position.y + 36), "PANEL MCB UTAMA • 220V AC", HORIZONTAL_ALIGNMENT_CENTER, b.size.x - 28, 11, Color("#FFD166"))
	canvas.draw_rect(Rect2(b.position.x + 16, b.position.y + 56, b.size.x - 32, 6), Color("#D98C4A"))

	for i in range(breakers.size()):
		var on: bool = bool(breakers[i])
		var sr: Rect2 = mcb_slot_rect(i)
		var is_hov: bool = _hover_mcb == i
		var blink: bool = (not on) and sin(_elapsed * 11.0 + float(i)) > 0.0
		canvas.draw_rect(sr, Color("#1D1D2E"))
		canvas.draw_rect(sr.grow(-2), Color("#1B4332") if on else (Color("#7F1D1D") if blink else Color("#4C1418")))
		canvas.draw_rect(sr.grow(-2), Color("#FFD166") if is_hov else (Color("#52B788") if on else Color("#F87171")), false, 2.2 if is_hov else 1.5)
		canvas.draw_rect(Rect2(sr.get_center().x - 5, sr.position.y + 8, 10, 8), Color("#4ADE80") if on else (Color("#FF6B6B") if blink else Color("#B91C1C")))
		canvas.draw_rect(Rect2(sr.position.x + 9, sr.position.y + 22, sr.size.x - 18, 52), Color("#0F1722"))
		var ly: float = sr.position.y + (25.0 if on else 49.0)
		canvas.draw_rect(Rect2(sr.position.x + 11, ly, sr.size.x - 22, 22), Color("#2E8B6A") if on else Color("#EF4444"))
		canvas.draw_rect(Rect2(sr.position.x + 12, ly + 2, sr.size.x - 24, 4), Color("#A7F3D0") if on else Color("#FECACA"))
		canvas.draw_string(font_m, Vector2(sr.position.x, sr.position.y + 90), "ON" if on else "TRIP", HORIZONTAL_ALIGNMENT_CENTER, sr.size.x, 9, Color("#8BF5CB") if on else Color("#FCA5A5"))
		canvas.draw_string(font_m, Vector2(sr.position.x, sr.position.y + 104), "[%d]" % (i + 1), HORIZONTAL_ALIGNMENT_CENTER, sr.size.x, 9, Color("#F4E7CB"))

func _draw_freezer_and_gauge(canvas: Node2D, p_ratio: float, all_on: bool, font_s: Font, font_m: Font) -> void:
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(618, 36, 174, 172), Color("#223244"), Color("#4B647F"), Color("#7DD3FC") if p_ratio > 0.55 else Color("#F87171"), true)
	var temp_c: int = int(round(4.0 - p_ratio * 22.0))
	canvas.draw_string(font_m, Vector2(624, 62), "FREEZER ES & SUSU", HORIZONTAL_ALIGNMENT_CENTER, 162, 10, Color("#BAE6FD"))
	canvas.draw_string(font_m, Vector2(624, 128), "%d°C" % temp_c, HORIZONTAL_ALIGNMENT_CENTER, 162, 26, Color("#7DD3FC") if temp_c <= -8 else (Color("#FFD166") if temp_c <= -2 else Color("#FF8585")))
	canvas.draw_string(font_s, Vector2(624, 162), "SUHU AMAN!" if temp_c <= -8 else "ES MULAI MENCAIR!", HORIZONTAL_ALIGNMENT_CENTER, 162, 11, Color("#8BF5CB") if temp_c <= -8 else Color("#FCA5A5"))

	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(618, 224, 174, 176), Color("#282133"), Color("#6B3F24"), Color("#F5B841"), true)
	canvas.draw_string(font_m, Vector2(624, 248), "DAYA GENSET", HORIZONTAL_ALIGNMENT_CENTER, 162, 10, Color("#FAD4A6"))
	canvas.draw_string(font_m, Vector2(624, 278), "%d%%" % int(round(display_power)), HORIZONTAL_ALIGNMENT_CENTER, 162, 22, Color("#FFFDF5"))
	canvas.draw_rect(Rect2(640, 294, 130, 22), Color("#120D14"))
	var fw: float = maxf(0.0, round(126.0 * p_ratio))
	canvas.draw_rect(Rect2(642, 296, fw, 18), Color("#52B788") if p_ratio >= 0.8 else (Color("#F5B841") if p_ratio >= 0.45 else Color("#E85D5D")))
	for s in range(1, 10):
		canvas.draw_rect(Rect2(640.0 + (130.0 * float(s)) / 10.0, 294, 2, 22), Color("#1D1824"))
	canvas.draw_string(font_s, Vector2(624, 344), "Target Stabil: %d%%" % int(target_power), HORIZONTAL_ALIGNMENT_CENTER, 162, 10, Color("#F4E7CB"))
	canvas.draw_string(font_s, Vector2(624, 366), "SIAP DIPOMPA!" if all_on else "MCB ADA YANG ANJLOK!", HORIZONTAL_ALIGNMENT_CENTER, 162, 10, Color("#8BF5CB") if all_on else Color("#FF9C9C"))

func _draw_crank_btn(canvas: Node2D, all_on: bool, font_s: Font, font_m: Font) -> void:
	var cr: Rect2 = CRANK_BTN
	var bg: Color = (Color("#E5A336") if _hover_crank else Color("#C8841E")) if all_on else Color("#662626")
	MinigameVisualKit.draw_warm_pixel_frame(canvas, cr, bg, Color("#7A4A12") if all_on else Color("#991B1B"), Color("#FFF1C9") if all_on else Color("#FCA5A5"), true)
	var drop: float = round(_crank_kick * 18.0)
	canvas.draw_rect(Rect2(cr.position.x + 16, cr.position.y + 18, 12, 64), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(cr.position.x + 10, cr.position.y + 22 + drop, 24, 14), Color("#FFD166"))
	canvas.draw_string(font_s, Vector2(cr.position.x + 44, cr.position.y + 38), "POMPA GENSET", HORIZONTAL_ALIGNMENT_LEFT, 160, 14, Color("#1E1108") if all_on else Color("#FFD6D6"))
	canvas.draw_string(font_m, Vector2(cr.position.x + 44, cr.position.y + 60), "+%d%% • [SPASI]" % int(_cfg.get("crank_gain", 7)), HORIZONTAL_ALIGNMENT_LEFT, 160, 12, Color("#2C1B12") if all_on else Color("#FCA5A5"))
	canvas.draw_string(font_s, Vector2(cr.position.x + 44, cr.position.y + 82), "KLIK / SPASI!" if all_on else "NAIKKAN MCB DULU", HORIZONTAL_ALIGNMENT_LEFT, 160, 10, Color("#FFF8E4") if all_on else Color("#FFB0B0"))
