class_name MgEndlessFakeQris
extends MinigameShared.BaseMinigame
## ENDLESS HARDCORE MINIGAME 3: AUDIT FORENSIK QRIS — Native Godot 4.8 qris_uv_glitch.gdshader
## Subtle RGB Glitch & UV Optical Scanner Line on Smartphone Screen, POS Terminal + Sliding Cash Drawer,
## Acrylic QRIS Stand & Interactive Counter Buttons!

const STAGE_W: float = 820.0
const STAGE_H: float = 430.0
const BTN_OK: Rect2 = Rect2(404.0, 356.0, 184.0, 52.0)
const BTN_FAKE: Rect2 = Rect2(604.0, 356.0, 184.0, 52.0)
const PHONE_RECT: Rect2 = Rect2(416.0, 26.0, 360.0, 314.0)
const PHONE_SCREEN: Rect2 = Rect2(432.0, 54.0, 328.0, 268.0)
const QRIS_GLITCH_SHADER_PATH: String = "res://assets/shaders/qris_uv_glitch.gdshader"

var cases: Array = []
var case_results: Array = []
var idx: int = 0
var score: int = 0
var min_correct_to_win: int = 4
var locked: bool = false

var _cfg: Dictionary = {}
var _elapsed: float = 0.0
var _advance_timer: float = -1.0
var _mouse_pos: Vector2 = Vector2(592.0, 174.0)
var _mouse_inside: bool = false
var _hover_btn: String = ""
var _drawer_open: float = 0.0
var _drawer_target: float = 0.0
var _phone_slide: float = 0.0
var _verdict: Dictionary = {}
var _flash_t: float = 0.0
var _flash_col: Color = Color("#52B788")

var _stage_rig: MinigameVisualKit.NativeStageRig = null
var _phone_light: PointLight2D = null
var _pos_light: PointLight2D = null
var _phone_glitch_rect: ColorRect = null
var _phone_glitch_mat: ShaderMaterial = null
var _score_lbl: Label = null
var _feedback_lbl: Label = null

func get_stage_rig() -> MinigameVisualKit.NativeStageRig:
	return _stage_rig

func get_phone_glitch_material() -> ShaderMaterial:
	return _phone_glitch_mat

func _ready() -> void:
	_cfg = BalanceConfig.MINIGAME_BALANCE["endless_fake_qris"]
	var total_cases: int = int(_cfg.get("total_cases", 5))
	min_correct_to_win = int(_cfg.get("min_correct_to_win", 4))
	var dur: float = float(_cfg.get("duration_sec", 24.0))

	var pool: Array = MinigameShared.shuffle_array([
		{"merchant": "KEDAI KOPI HOK SENG", "bill": "Rp54.000", "paid": "Rp54.000", "status": "BERHASIL", "is_ok_status": true, "ref": "QR-992841", "valid": true, "why": "Merchant, nominal, & status cocok 100%."},
		{"merchant": "KEDAI KOPI HOK SANG", "bill": "Rp68.000", "paid": "Rp68.000", "status": "BERHASIL", "is_ok_status": true, "ref": "QR-881204", "valid": false, "why": "Nama merchant salah eja (\"HOK SANG\" = rekening penipu!)."},
		{"merchant": "KEDAI KOPI HOK SENG", "bill": "Rp82.000", "paid": "Rp8.200", "status": "BERHASIL", "is_ok_status": true, "ref": "QR-773129", "valid": false, "why": "Nominal kurang satu nol (Rp8.200 bukan Rp82.000!)."},
		{"merchant": "KEDAI KOPI HOK SENG", "bill": "Rp45.000", "paid": "Rp45.000", "status": "MENUNGGU (PENDING)", "is_ok_status": false, "ref": "QR-000000", "valid": false, "why": "Status masih PENDING & belum masuk mutasi!"},
		{"merchant": "KEDAI KOPI HOK SENG", "bill": "Rp39.000", "paid": "Rp39.000", "status": "BERHASIL", "is_ok_status": true, "ref": "QR-541822", "valid": true, "why": "Struk resmi & terverifikasi masuk kas."},
		{"merchant": "BRYAN CAFE SEBERANG", "bill": "Rp75.000", "paid": "Rp75.000", "status": "BERHASIL", "is_ok_status": true, "ref": "QR-441092", "valid": false, "why": "Struk transfer milik toko seberang, bukan Hok Seng!"},
	])
	cases = pool.slice(0, mini(total_cases, pool.size()))
	case_results.clear()
	for _i in range(cases.size()):
		case_results.append(null)

	setup_shell(
		"endless_fake_qris",
		"KRISIS ENDLESS — AUDIT FORENSIK BUKTI TRANSFER QRIS!",
		"Cocokkan Nama Merchant, Nominal, & Status di layar HP pelanggan dengan POS kasir! [A/←] TERIMA • [D/→] TOLAK (min %d/%d benar)." % [min_correct_to_win, cases.size()],
		dur,
		float(_cfg.get("urgent_sec", 6.0)),
		"cyan"
	)

	var stage_card: PanelContainer = ThemeBuilder.make_card(Color("#1A110C"), ThemeBuilder.BRASS, 4)
	stage_card.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_stage_rig = MinigameVisualKit.NativeStageRig.new(Vector2(STAGE_W, STAGE_H), true, "cyan")
	_stage_rig.custom_minimum_size = Vector2(780, 382)
	if _stage_rig.diegetic_timer != null:
		_stage_rig.diegetic_timer.set_anchors_preset(Control.PRESET_TOP_LEFT)
		_stage_rig.diegetic_timer.offset_left = 144.0
		_stage_rig.diegetic_timer.offset_right = 330.0
		_stage_rig.diegetic_timer.offset_top = 8.0
		_stage_rig.diegetic_timer.offset_bottom = 24.0

	# Cashier ambient lighting + POS terminal glow + smartphone UV backlight
	_stage_rig.set_ambient_modulate(Color("#CFC4B6"))
	_pos_light = _stage_rig.add_point_light("PosTerminalGlow", Vector2(262.0, 112.0), Color("#6CE6B2"), 0.85, 2.35, "radial")
	_phone_light = _stage_rig.add_point_light("PhoneBacklight", PHONE_SCREEN.get_center(), Color("#A8E8FF"), 1.05, 2.95, "radial")

	# Native .gdshader subtle RGB glitch & UV optical scanner overlay strictly over PHONE_SCREEN
	_phone_glitch_rect = ColorRect.new()
	_phone_glitch_rect.name = "PhoneScreenGlitchOverlay"
	_phone_glitch_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_phone_glitch_rect.position = PHONE_SCREEN.position
	_phone_glitch_rect.size = PHONE_SCREEN.size
	_phone_glitch_rect.z_index = 12
	_phone_glitch_rect.light_mask = 0
	var sh: Shader = load(QRIS_GLITCH_SHADER_PATH) as Shader
	if sh != null:
		_phone_glitch_mat = ShaderMaterial.new()
		_phone_glitch_mat.shader = sh
		_phone_glitch_mat.set_shader_parameter("time_sec", 0.0)
		_phone_glitch_mat.set_shader_parameter("uv_scan_y", 0.45)
		_phone_glitch_mat.set_shader_parameter("glitch_amount", 0.14)
		_phone_glitch_mat.set_shader_parameter("verdict_flash", 0.0)
		_phone_glitch_mat.set_shader_parameter("verdict_color", Color("#52B788"))
		_phone_glitch_rect.material = _phone_glitch_mat
	_stage_rig.world_root.add_child(_phone_glitch_rect)

	_stage_rig.stage_draw.connect(_draw_stage)
	_stage_rig.overlay_draw.connect(_draw_fx_overlay)
	_stage_rig.gui_input.connect(_on_stage_input)
	_stage_rig.mouse_exited.connect(func():
		_mouse_inside = false
		_hover_btn = ""
	)
	fx.attach_rig(_stage_rig)
	stage_card.add_child(_stage_rig)
	main_vb.add_child(stage_card)

	var foot: HBoxContainer = HBoxContainer.new()
	foot.add_theme_constant_override("separation", 10)
	foot.add_child(ThemeBuilder.make_portrait("awen", Vector2(36, 36)))
	_feedback_lbl = ThemeBuilder.make_label("Sorot layar HP pelanggan dengan scanner UV — cek Merchant, Nominal, & Status!", 11, ThemeBuilder.TEXT_LIGHT, true)
	_feedback_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	foot.add_child(_feedback_lbl)
	_score_lbl = ThemeBuilder.make_mono_label("BENAR: 0 / %d" % min_correct_to_win, 12, ThemeBuilder.GOLD_BRIGHT)
	foot.add_child(_score_lbl)
	main_vb.add_child(foot)

func judge(said_valid: bool, instant_advance: bool = false) -> bool:
	if not active or locked or idx >= cases.size():
		return false
	locked = true
	var c: Dictionary = cases[idx]
	var is_correct: bool = (said_valid == bool(c["valid"]))
	case_results[idx] = is_correct
	_verdict = {
		"text": ("SAH! MASUK KAS" if bool(c["valid"]) else "PALSU TERBONGKAR!") if is_correct else "SALAH AUDIT!",
		"good": is_correct,
	}

	if is_correct:
		score += 1
		add_combo(1)
		if _score_lbl != null:
			_score_lbl.text = "BENAR: %d / %d" % [score, min_correct_to_win]
		SoundFX.stamp()
		fx.trigger_hitstop(60.0)
		fx.trigger_shake(0.0, 6.0, 0.18)
		fx.trigger_zoom_punch(0.032)
		fx.trigger_flash(Color("#52B788"), 0.10)
		_flash_t = 0.34
		_flash_col = Color("#52B788")
		if bool(c["valid"]):
			_drawer_target = 1.0
			SoundFX.coin(combo)
			fx.spawn_particles(Vector2(192, 344), "spark", 16)
			fx.spawn_float(Vector2(192, 304), "+%s" % str(c["bill"]), Color("#FFF1C9"), 15)
		else:
			fx.spawn_particles(PHONE_SCREEN.get_center(), "good", 16)
			fx.spawn_particles(PHONE_SCREEN.get_center(), "electric", 10)
			fx.spawn_float(PHONE_SCREEN.get_center() + Vector2(0, -30), "PENIPU GAGAL!", Color("#8BF5CB"), 15)
		if _feedback_lbl != null:
			_feedback_lbl.text = "[TEPAT] %s" % str(c["why"])
			_feedback_lbl.add_theme_color_override("font_color", Color("#8BF5CB"))
	else:
		reset_combo()
		SoundFX.mg_buzz()
		fx.trigger_shake(10.0, 3.0, 0.24)
		fx.trigger_zoom_punch(0.018, 0.025)
		fx.trigger_flash(Color("#E85D5D"), 0.16)
		_flash_t = 0.42
		_flash_col = Color("#E85D5D")
		fx.spawn_particles(PHONE_SCREEN.get_center(), "bad", 16)
		fx.spawn_float(PHONE_SCREEN.get_center() + Vector2(0, -30), "KECOLONGAN!", Color("#FFB0B0"), 15)
		if _feedback_lbl != null:
			_feedback_lbl.text = "[SALAH] %s" % str(c["why"])
			_feedback_lbl.add_theme_color_override("font_color", Color("#FFB0B0"))

	if instant_advance:
		idx += 1
		_advance_case(true)
	else:
		_advance_timer = 0.68
	return is_correct

func _advance_case(instant_finish: bool = false) -> void:
	if _done:
		return
	_advance_timer = -1.0
	if idx >= cases.size():
		var won: bool = score >= min_correct_to_win
		if won:
			SoundFX.mg_success(2)
			fx.trigger_impact_frame(0.068, Color("#38BDF8"))
			fx.spawn_particles(Vector2(210, 340), "spark", 24)
		else:
			SoundFX.mg_buzz()
		finish_game(
			won,
			{"headline": ("Audit QRIS Akurat (%d/%d)! Penipu Gagal!" % [score, cases.size()]) if won else ("Kebobolan QRIS Palsu (%d/%d)!" % [score, cases.size()])},
			("AUDIT QRIS AKURAT (%d/%d)!" % [score, cases.size()]) if won else ("KEBOBOLAN STRUK PALSU (%d/%d)!" % [score, cases.size()]),
			"Seluruh transaksi aman tanpa kebocoran kas!" if won else "Sebagian struk editan lolos di meja kasir.",
			instant_finish
		)
		return
	locked = false
	_verdict.clear()
	_drawer_target = 0.0
	_phone_slide = 0.0

func _on_time_expired() -> void:
	idx = cases.size()
	_advance_case(false)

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
		if BTN_OK.has_point(_mouse_pos):
			_hover_btn = "ok"
		elif BTN_FAKE.has_point(_mouse_pos):
			_hover_btn = "fake"
		else:
			_hover_btn = ""
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		if locked:
			return
		var pt: Vector2 = _to_stage(event.position)
		if BTN_OK.has_point(pt):
			judge(true)
		elif BTN_FAKE.has_point(pt):
			judge(false)

func _unhandled_input(event: InputEvent) -> void:
	if not active or locked or not visible:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var kc: Key = event.keycode
		if kc == KEY_A or kc == KEY_LEFT or kc == KEY_1:
			judge(true)
			get_viewport().set_input_as_handled()
		elif kc == KEY_D or kc == KEY_RIGHT or kc == KEY_2:
			judge(false)
			get_viewport().set_input_as_handled()

func _on_game_tick(sim_dt: float, raw_dt: float) -> void:
	_elapsed += sim_dt
	_phone_slide = minf(1.0, _phone_slide + raw_dt * 4.5)
	_drawer_open += (_drawer_target - _drawer_open) * minf(1.0, raw_dt * 11.0)
	if _flash_t > 0.0:
		_flash_t = maxf(0.0, _flash_t - raw_dt)
	if _advance_timer >= 0.0:
		_advance_timer -= raw_dt
		if _advance_timer <= 0.0:
			idx += 1
			_advance_case(false)

	var slide_x: float = round((1.0 - _phone_slide) * 48.0)
	var cur_sr: Rect2 = Rect2(PHONE_SCREEN.position + Vector2(slide_x, 0.0), PHONE_SCREEN.size)
	var cur_case: Dictionary = cases[mini(idx, cases.size() - 1)] if not cases.is_empty() else {}
	var is_fake_case: bool = not cur_case.is_empty() and not bool(cur_case.get("valid", true))

	if _phone_glitch_rect != null:
		_phone_glitch_rect.position = cur_sr.position
		_phone_glitch_rect.size = cur_sr.size
	if _phone_glitch_mat != null:
		var scan_y_norm: float = clampf((_mouse_pos.y - cur_sr.position.y) / maxf(1.0, cur_sr.size.y), 0.03, 0.97) if (_mouse_inside and cur_sr.has_point(_mouse_pos)) else fposmod(_elapsed * 0.42, 1.0)
		var g_amt: float = (0.48 + 0.16 * absf(sin(_elapsed * 5.2))) if is_fake_case else 0.10
		_phone_glitch_mat.set_shader_parameter("time_sec", _elapsed)
		_phone_glitch_mat.set_shader_parameter("uv_scan_y", scan_y_norm)
		_phone_glitch_mat.set_shader_parameter("glitch_amount", g_amt)
		_phone_glitch_mat.set_shader_parameter("verdict_flash", clampf(_flash_t / 0.35, 0.0, 1.0))
		_phone_glitch_mat.set_shader_parameter("verdict_color", _flash_col)

	if _phone_light != null:
		_phone_light.position = cur_sr.get_center()
		_phone_light.color = Color("#B4E4FF") if not is_fake_case else Color("#D0C8FF")
		_phone_light.energy = 1.02 + 0.08 * sin(_elapsed * 6.0)
	if _pos_light != null:
		_pos_light.energy = 0.82 + _drawer_open * 0.45

	if _stage_rig != null:
		var t_ratio: float = clampf(time_left / maxf(1.0, max_duration), 0.0, 1.0)
		var is_urg: bool = time_left <= float(_cfg.get("urgent_sec", 6.0)) and time_left > 0.0
		_stage_rig.sync_from_feel(fx, raw_dt, t_ratio, is_urg, "%.0fs" % ceilf(time_left))

func _draw_stage(canvas: Node2D) -> void:
	var font_m: Font = ThemeBuilder.get_font_mono()
	var font_s: Font = ThemeBuilder.get_font_sans(700)

	# 1. Upper Kopitiam Tile Wall + Lower Warm Teak Cashier Counter
	var ts: float = 28.0
	for r in range(6):
		for c in range(int(ceil(STAGE_W / ts))):
			canvas.draw_rect(Rect2(float(c) * ts, float(r) * ts, ts, ts), Color("#EBD9B7") if (r + c) % 2 == 0 else Color("#246E54"))
	canvas.draw_rect(Rect2(0, 0, STAGE_W, 168), Color(0.13, 0.08, 0.05, 0.56))
	MinigameVisualKit.draw_wood_grain_rect(canvas, Rect2(0, 168, STAGE_W, STAGE_H - 168), Color("#683C22"), Color("#8E5835"), 26.0)
	canvas.draw_rect(Rect2(0, 166, STAGE_W, 4), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(0, 170, STAGE_W, 2), Color("#D9A441"))

	var cur_case: Dictionary = cases[mini(idx, cases.size() - 1)] if not cases.is_empty() else {}

	# 2. Acrylic QRIS Stand (top-left)
	_draw_acrylic_stand(canvas, font_m)

	# 3. POS Terminal + Vintage Brass Cash Register + Animated Sliding Drawer
	_draw_pos_and_register(canvas, cur_case, font_s, font_m)

	# 4. Customer Smartphone Screen (Glitch & UV Scanner Shader runs cleanly over PHONE_SCREEN!)
	if not cur_case.is_empty():
		_draw_smartphone(canvas, cur_case, font_s, font_m)

	# 5. Interactive Counter Buttons on Canvas
	_draw_counter_btn(canvas, BTN_OK, "TERIMA (SAH)", "[A / <-] BUKA KASIR", Color("#1E6B52"), Color("#52B788"), _hover_btn == "ok" and not locked, font_s, font_m)
	_draw_counter_btn(canvas, BTN_FAKE, "TOLAK (PALSU!)", "[D / ->] TANGKAL", Color("#991B1B"), Color("#E85D5D"), _hover_btn == "fake" and not locked, font_s, font_m)

func _draw_fx_overlay(canvas: Node2D) -> void:
	# Unshaded verdict stamp cleanly above the phone glitch shader + floating score pops
	if not _verdict.is_empty():
		var font_m: Font = ThemeBuilder.get_font_mono()
		var slide_x: float = round((1.0 - _phone_slide) * 48.0)
		var sr: Rect2 = Rect2(PHONE_SCREEN.position + Vector2(slide_x, 0.0), PHONE_SCREEN.size)
		var vc: Vector2 = sr.get_center()
		var good: bool = bool(_verdict["good"])
		var vr: Rect2 = Rect2(vc.x - 116, vc.y - 24, 232, 48)
		canvas.draw_rect(vr, Color(0.09, 0.58, 0.36, 0.96) if good else Color(0.73, 0.11, 0.11, 0.96))
		canvas.draw_rect(vr.grow(-3), Color("#BBF7D0") if good else Color("#FECACA"), false, 2.5)
		canvas.draw_string(font_m, Vector2(vr.position.x, vc.y + 6), str(_verdict["text"]), HORIZONTAL_ALIGNMENT_CENTER, 232, 15, Color("#FFFFFF"))

	fx.draw_all(canvas, Vector2(STAGE_W, STAGE_H), Color("#52B788"))

func _draw_qr_matrix(canvas: Node2D, origin: Vector2, sz: float, seed_i: int) -> void:
	var cell: float = maxf(2.0, floor(sz / 11.0))
	canvas.draw_rect(Rect2(origin.x - 2, origin.y - 2, sz + 4, sz + 4), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(origin.x, origin.y, sz, sz), Color("#FFFDF6"))
	for fp in [Vector2(1, 1), Vector2(7, 1), Vector2(1, 7)]:
		var p: Vector2 = origin + (fp as Vector2) * cell
		canvas.draw_rect(Rect2(p.x, p.y, cell * 3.0, cell * 3.0), Color("#2A1A14"))
		canvas.draw_rect(Rect2(p.x + cell, p.y + cell, cell, cell), Color("#FFFDF6"))
	for r in range(1, 10):
		for c in range(1, 10):
			if (r <= 4 and c <= 4) or (r <= 4 and c >= 7) or (r >= 7 and c <= 4):
				continue
			if (r * 7 + c * 13 + seed_i * 5) % 3 != 0:
				canvas.draw_rect(Rect2(origin.x + float(c) * cell, origin.y + float(r) * cell, cell, cell), Color("#C93B3B") if (r == 5 and c == 5) else Color("#2A1A14"))

func _draw_acrylic_stand(canvas: Node2D, font_m: Font) -> void:
	var sx: float = 24.0
	var sy: float = 34.0
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(sx + 6, sy + 114, 96, 20), Color("#5C3A21"), MinigameVisualKit.WOOD_FRAME, Color("#D9A441"), false)
	canvas.draw_rect(Rect2(sx + 8, sy, 92, 116), Color(0.85, 0.94, 0.97, 0.24))
	canvas.draw_rect(Rect2(sx + 8, sy, 92, 116), Color(1.0, 0.97, 0.88, 0.72), false, 2.0)
	canvas.draw_rect(Rect2(sx + 14, sy + 8, 80, 100), Color("#FFF9EB"))
	canvas.draw_rect(Rect2(sx + 14, sy + 8, 80, 18), Color("#C93B3B"))
	canvas.draw_string(font_m, Vector2(sx + 14, sy + 20), "QRIS RESMI", HORIZONTAL_ALIGNMENT_CENTER, 80, 9, Color("#FFF9EB"))
	_draw_qr_matrix(canvas, Vector2(sx + 26, sy + 32), 56.0, 3)
	canvas.draw_string(font_m, Vector2(sx + 14, sy + 101), "HOK SENG 1998", HORIZONTAL_ALIGNMENT_CENTER, 80, 8, Color("#2A1A14"))

func _draw_pos_and_register(canvas: Node2D, cur_case: Dictionary, font_s: Font, font_m: Font) -> void:
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(144, 28, 238, 188), Color("#231A15"), MinigameVisualKit.WOOD_FRAME, Color("#D9A441"), true)
	canvas.draw_rect(Rect2(156, 42, 214, 134), Color("#13241D"))
	canvas.draw_rect(Rect2(156, 42, 214, 134), Color("#52B788"), false, 2.0)
	canvas.draw_rect(Rect2(354, 48, 8, 8), Color("#52B788") if sin(_elapsed * 5.0) > -0.3 else Color("#1E5C48"))

	canvas.draw_string(font_m, Vector2(164, 60), "TERMINAL POS • STRUK #%d" % mini(cases.size(), idx + 1), HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#8BF5CB"))
	canvas.draw_string(font_s, Vector2(164, 84), "MERCHANT RESMI:", HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#CBB79C"))
	canvas.draw_string(font_m, Vector2(164, 102), "KEDAI KOPI HOK SENG", HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color("#FFF1C9"))
	canvas.draw_string(font_s, Vector2(164, 124), "TOTAL TAGIHAN:", HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#CBB79C"))
	canvas.draw_string(font_m, Vector2(164, 150), str(cur_case.get("bill", "Rp0")), HORIZONTAL_ALIGNMENT_LEFT, -1, 20, Color("#FFD166"))
	canvas.draw_string(font_s, Vector2(164, 168), "Wajib cocok: Nama + Nominal + BERHASIL", HORIZONTAL_ALIGNMENT_LEFT, -1, 9, Color("#8BF5CB"))

	for i in range(cases.size()):
		var lx: float = 166.0 + float(i) * 24.0
		var res: Variant = case_results[i]
		var lcol: Color = Color("#52B788") if (res is bool and res) else (Color("#E85D5D") if (res is bool and not res) else (Color("#FFD166") if i == idx else Color("#3C2D24")))
		canvas.draw_rect(Rect2(lx - 2, 184, 18, 14), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(lx, 186, 14, 10), lcol)

	# Vintage Brass Cash Register + Animated Sliding Drawer
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(34, 236, 340, 100), Color("#4A2B18"), MinigameVisualKit.WOOD_FRAME, Color("#D9A441"), true)
	for r in range(2):
		for c in range(6):
			canvas.draw_rect(Rect2(54 + c * 46, 250 + r * 24, 34, 16), MinigameVisualKit.OUTLINE_PRIMARY)
			canvas.draw_rect(Rect2(56 + c * 46, 252 + r * 24, 30, 12), Color("#52B788") if (r == 0 and c == 5) else Color("#E8D5AE"))
	canvas.draw_string(font_m, Vector2(44, 322), "LACI KASIR TERBUKA! DANA AMAN!" if _drawer_open > 0.2 else "LACI KASIR • SIAP VERIFIKASI", HORIZONTAL_ALIGNMENT_CENTER, 320, 10, Color("#FAD4A6"))

	var slide_y: float = round(_drawer_open * 44.0)
	if _drawer_open > 0.05:
		canvas.draw_rect(Rect2(50, 336, 308, slide_y + 6), Color("#2A1A14"))
		canvas.draw_rect(Rect2(68, 342, 74, maxf(4.0, slide_y - 4.0)), Color("#2E8B6A"))
		canvas.draw_rect(Rect2(154, 342, 74, maxf(4.0, slide_y - 4.0)), Color("#4EA8DE"))
		for ci in range(4):
			canvas.draw_circle(Vector2(256.0 + float(ci) * 22.0, 344.0 + minf(14.0, slide_y * 0.45)), 7.0, Color("#FFD166"))
	var dy: float = minf(378.0, 336.0 + slide_y)
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(44, dy, 320, 34), Color("#5C3A21"), MinigameVisualKit.WOOD_FRAME, Color("#D9A441"), false)
	canvas.draw_rect(Rect2(172, dy + 13, 64, 8), Color("#FFD166"))

func _draw_smartphone(canvas: Node2D, cur_case: Dictionary, font_s: Font, font_m: Font) -> void:
	var slide_x: float = round((1.0 - _phone_slide) * 48.0)
	var pr: Rect2 = Rect2(PHONE_RECT.position + Vector2(slide_x, 0), PHONE_RECT.size)
	var sr: Rect2 = Rect2(PHONE_SCREEN.position + Vector2(slide_x, 0), PHONE_SCREEN.size)

	MinigameVisualKit.draw_warm_pixel_frame(canvas, pr, Color("#1D1D2E"), Color("#3A3A54"), Color("#6E7DA2"), true)
	canvas.draw_rect(Rect2(pr.get_center().x - 36, pr.position.y + 11, 72, 7), Color("#3A3A54"))
	canvas.draw_rect(sr, Color("#FFFDF6"))
	canvas.draw_rect(Rect2(sr.position.x, sr.position.y, sr.size.x, 56), Color("#F2EAD9"))

	canvas.draw_string(font_m, Vector2(sr.position.x + 16, sr.position.y + 22), "BUKTI BAYAR QRIS", HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#5C402B"))
	var st_ok: bool = bool(cur_case["is_ok_status"])
	var blink_p: bool = (not st_ok) and sin(_elapsed * 8.0) > 0.0
	canvas.draw_rect(Rect2(sr.position.x + 16, sr.position.y + 29, 186, 20), Color("#DCFCE7") if st_ok else (Color("#FEF3C7") if blink_p else Color("#FDE68A")))
	canvas.draw_string(font_m, Vector2(sr.position.x + 22, sr.position.y + 43), str(cur_case["status"]), HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#15803D") if st_ok else Color("#B45309"))
	_draw_qr_matrix(canvas, Vector2(sr.end.x - 54, sr.position.y + 8), 40.0, idx + 2)

	var jitter: float = 1.5 if (not bool(cur_case["valid"]) and sin(_elapsed * 19.0) > 0.72) else 0.0
	canvas.draw_string(font_s, Vector2(sr.position.x + 18, sr.position.y + 82), "Penerima:", HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#6B4E37"))
	canvas.draw_string(font_m, Vector2(sr.position.x + 18 + jitter, sr.position.y + 104), str(cur_case["merchant"]), HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color("#1E1410"))
	canvas.draw_string(font_s, Vector2(sr.position.x + 18, sr.position.y + 136), "Nominal Transfer:", HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#6B4E37"))
	canvas.draw_string(font_m, Vector2(sr.position.x + 18 - jitter, sr.position.y + 166), str(cur_case["paid"]), HORIZONTAL_ALIGNMENT_LEFT, -1, 22, Color("#1E1410"))
	canvas.draw_string(font_s, Vector2(sr.position.x + 18, sr.position.y + 198), "No. Referensi:", HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#6B4E37"))
	canvas.draw_string(font_m, Vector2(sr.position.x + 116, sr.position.y + 198), str(cur_case["ref"]), HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color("#2C1B12"))
	canvas.draw_string(font_m, Vector2(sr.position.x + 18, sr.end.y - 12), "UV SCANNER SHADER AKTIF • CEK EJAAN & NOL", HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#475569"))

func _draw_counter_btn(canvas: Node2D, rect: Rect2, label: String, sub: String, fill: Color, bevel: Color, hovered: bool, font_s: Font, font_m: Font) -> void:
	MinigameVisualKit.draw_warm_pixel_frame(canvas, rect, bevel if hovered else fill, MinigameVisualKit.OUTLINE_PRIMARY, Color("#FFF1C9") if hovered else bevel, true)
	canvas.draw_string(font_s, Vector2(rect.position.x + 14, rect.position.y + 24), label, HORIZONTAL_ALIGNMENT_LEFT, rect.size.x - 20, 13, Color("#FFFDF5"))
	canvas.draw_string(font_m, Vector2(rect.position.x + 14, rect.position.y + 41), sub, HORIZONTAL_ALIGNMENT_LEFT, rect.size.x - 20, 10, Color("#FAD4A6"))
