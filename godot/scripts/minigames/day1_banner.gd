class_name MgDay1Banner
extends MinigameShared.BaseMinigame
## HARI 1: SABOTASE SPANDUK RIVAL — 3-Layer Pixel Storefront, 4 Physical Ropes,
## Drag-and-Drop Wooden Chalkboard, Scissor Smear & Monochrome Impact Frame!

const STAGE_W: float = 820.0
const STAGE_H: float = 430.0

var knots: Array = []
var banner_fall: float = 0.0
var banner_tilt: float = 0.0
var board_rect: Rect2 = Rect2(86.0, 318.0, 146.0, 86.0)
var board_dragging: bool = false
var board_placed: bool = false
var target_zone: Rect2 = Rect2(544.0, 306.0, 174.0, 102.0)

var _elapsed: float = 0.0
var _mouse_pos: Vector2 = Vector2(STAGE_W * 0.5, STAGE_H * 0.5)
var _mouse_inside: bool = false
var _stage_rig: MinigameVisualKit.NativeStageRig = null
var _msg_lbl: Label = null
var _step_badge: Label = null

func get_stage_rig() -> MinigameVisualKit.NativeStageRig:
	return _stage_rig

func _ready() -> void:
	var cfg: Dictionary = BalanceConfig.MINIGAME_BALANCE["day1_banner"]
	setup_shell(
		"day1_banner",
		"HARI 1 — ROBEK SPANDUK RIVAL & PASANG PAPAN MENU",
		"1) Klik 4 simpul tali tambang [1–4] untuk jatuhkan spanduk Bryan, lalu 2) Seret papan chalkboard ke zona hijau (atau tekan SPASI)!",
		float(cfg.get("duration_sec", 25.0)),
		float(cfg.get("urgent_sec", 6.0)),
		"gold"
	)

	knots = [
		{"id": 0, "pos": Vector2(186, 122), "nail": Vector2(148, 102), "cut": false},
		{"id": 1, "pos": Vector2(634, 122), "nail": Vector2(672, 102), "cut": false},
		{"id": 2, "pos": Vector2(186, 244), "nail": Vector2(148, 258), "cut": false},
		{"id": 3, "pos": Vector2(634, 244), "nail": Vector2(672, 258), "cut": false},
	]

	var stage_card: PanelContainer = ThemeBuilder.make_card(Color("#1A110C"), ThemeBuilder.BRASS, 6)
	stage_card.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_stage_rig = MinigameVisualKit.NativeStageRig.new(Vector2(STAGE_W, STAGE_H), true, "gold")
	_stage_rig.custom_minimum_size = Vector2(760, 380)
	_stage_rig.stage_draw.connect(_draw_stage)
	_stage_rig.overlay_draw.connect(_draw_fx_overlay)
	_stage_rig.gui_input.connect(_on_stage_input)
	_stage_rig.mouse_exited.connect(func():
		_mouse_inside = false
		_release_drag()
	)
	fx.attach_rig(_stage_rig)
	stage_card.add_child(_stage_rig)
	main_vb.add_child(stage_card)

	var foot: HBoxContainer = HBoxContainer.new()
	foot.add_theme_constant_override("separation", 10)
	foot.add_child(ThemeBuilder.make_portrait("awen", Vector2(36, 36)))
	_msg_lbl = ThemeBuilder.make_label("Klik 4 simpul tali tambang untuk menjatuhkan spanduk Bryan!", 12, ThemeBuilder.TEXT_LIGHT, true)
	_msg_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	foot.add_child(_msg_lbl)
	_step_badge = ThemeBuilder.make_mono_label("POTONG 4 TALI", 12, ThemeBuilder.GOLD_BRIGHT)
	foot.add_child(_step_badge)
	main_vb.add_child(foot)

func all_cut() -> bool:
	for k in knots:
		if not bool(k["cut"]):
			return false
	return true

func cut_knot(idx: int) -> bool:
	if not active or idx < 0 or idx >= knots.size():
		return false
	var k: Dictionary = knots[idx]
	if bool(k["cut"]):
		return false
	k["cut"] = true
	var p: Vector2 = k["pos"] as Vector2
	add_combo(1)

	var final_cut: bool = all_cut()
	SoundFX.mg_whoosh(1)
	SoundFX.hit()
	fx.trigger_hitstop(75.0 if final_cut else 52.0)
	fx.trigger_shake(10.0 if final_cut else 7.0, 5.0 if final_cut else -3.0, 0.24 if final_cut else 0.16)
	fx.trigger_zoom_punch(0.06 if final_cut else 0.025, 0.015 if idx % 2 == 0 else -0.015)
	fx.trigger_flash(Color("#FFD166"), 0.10)
	fx.trigger_squash("banner", 1.16, 0.86, 0.24)
	fx.spawn_smear(p, -0.55 if idx % 2 == 0 else 0.55, "scissor", Color("#FFD166"), 0.22)
	fx.spawn_particles(p, "spark", 14)
	fx.spawn_particles(p, "paper", 10)
	fx.spawn_float(p + Vector2(0, -16), "KRAK!", Color("#FFD166"), 15)

	var rem: int = 0
	for it in knots:
		if not bool(it["cut"]):
			rem += 1
	if final_cut:
		fx.trigger_impact_frame(0.08)
		SoundFX.impact_hit()
		if _step_badge != null:
			_step_badge.text = "SERET PAPAN KE ZONA HIJAU!"
			_step_badge.add_theme_color_override("font_color", Color("#52B788"))
		if _msg_lbl != null:
			_msg_lbl.text = "SPANDUK ROBEK TOTAL! Seret Papan Menu kayu ke zona trotoar hijau (atau tekan SPASI)!"
		fx.spawn_particles(Vector2(410, 180), "good", 20)
		fx.spawn_float(Vector2(410, 160), "ROBEK TOTAL!", Color("#8BF5CB"), 18)
	elif _step_badge != null:
		_step_badge.text = "POTONG %d TALI" % rem
	return true

func complete_placement(instant: bool = false) -> bool:
	if not active or not all_cut() or board_placed:
		return false
	board_dragging = false
	board_placed = true
	board_rect.position = Vector2(target_zone.position.x + 14.0, target_zone.position.y + 8.0)
	var c: Vector2 = board_rect.get_center()

	SoundFX.stamp()
	SoundFX.mg_success(2)
	fx.trigger_impact_frame(0.07)
	fx.trigger_hitstop(65.0)
	fx.trigger_shake(0.0, 6.0, 0.22)
	fx.trigger_zoom_punch(0.05)
	fx.trigger_flash(Color("#8BF5CB"), 0.14)
	fx.trigger_squash("board", 1.26, 0.76, 0.26)
	fx.spawn_particles(c, "good", 22)
	fx.spawn_particles(c + Vector2(0, 28), "dust", 12)
	fx.spawn_float(c + Vector2(0, -22), "TERPASANG!", Color("#FFF1C9"), 16)
	finish_game(true, {}, "PAPAN HOK SENG BERDIRI KOKOH!", "Pelanggan pagi langsung melirik kedai!", instant)
	return true

func _release_drag() -> void:
	if not board_dragging or not active:
		return
	board_dragging = false
	var c: Vector2 = board_rect.get_center()
	if target_zone.has_point(c):
		complete_placement()
	else:
		SoundFX.mg_buzz()
		fx.trigger_squash("board", 1.15, 0.86, 0.2)
		fx.spawn_particles(c + Vector2(0, 30), "dust", 6)

func _to_logical(local_pos: Vector2) -> Vector2:
	if _stage_rig == null:
		return local_pos
	return _stage_rig.to_logical(local_pos)

func _on_stage_input(ev: InputEvent) -> void:
	if not active:
		return
	if ev is InputEventMouseMotion:
		var p: Vector2 = _to_logical((ev as InputEventMouseMotion).position)
		_mouse_pos = p
		_mouse_inside = true
		if board_dragging:
			board_rect.position.x = clampf(p.x - board_rect.size.x * 0.5, 12.0, STAGE_W - board_rect.size.x - 12.0)
			board_rect.position.y = clampf(p.y - board_rect.size.y * 0.5, 242.0, STAGE_H - board_rect.size.y - 10.0)
	elif ev is InputEventMouseButton:
		var mb: InputEventMouseButton = ev as InputEventMouseButton
		if mb.button_index != MOUSE_BUTTON_LEFT:
			return
		var p: Vector2 = _to_logical(mb.position)
		_mouse_pos = p
		_mouse_inside = true
		if mb.pressed:
			if not all_cut():
				for k in knots:
					if not bool(k["cut"]) and p.distance_to(k["pos"] as Vector2) < 52.0:
						cut_knot(int(k["id"]))
						return
				SoundFX.mg_buzz()
				fx.trigger_shake(4.0, 0.0, 0.12)
				fx.spawn_particles(p, "dust", 5)
			elif not board_placed:
				if board_rect.grow(10.0).has_point(p):
					board_dragging = true
					SoundFX.click()
					fx.trigger_squash("board", 0.92, 1.10, 0.18)
		else:
			_release_drag()

func _unhandled_input(event: InputEvent) -> void:
	if not active or not visible:
		return
	if event is InputEventKey and (event as InputEventKey).pressed and not (event as InputEventKey).echo:
		var kc: Key = (event as InputEventKey).keycode
		if kc >= KEY_1 and kc <= KEY_4:
			cut_knot(int(kc) - int(KEY_1))
			get_viewport().set_input_as_handled()
		elif (kc == KEY_SPACE or kc == KEY_ENTER) and all_cut() and not board_placed:
			complete_placement()
			get_viewport().set_input_as_handled()

func _on_game_tick(sim_dt: float, raw_dt: float) -> void:
	_elapsed += sim_dt
	if all_cut() and banner_fall < 305.0:
		banner_fall += sim_dt * 450.0
		banner_tilt += sim_dt * 0.58
	if _stage_rig != null:
		var ratio: float = clampf(time_left / maxf(1.0, max_duration), 0.0, 1.0)
		var is_urg: bool = time_left <= 6.0 and time_left > 0.0
		_stage_rig.sync_from_feel(fx, raw_dt, ratio, is_urg, "%.1fs" % time_left)

func _on_time_expired() -> void:
	finish_game(false, {}, "WAKTU SUBUH HABIS!", "Spanduk Bryan masih menutupi ruko Hok Seng!")

func _draw_fx_overlay(canvas: Node2D) -> void:
	fx.render(canvas, STAGE_W, STAGE_H, true)
	if combo >= 2:
		MinigameVisualKit.draw_diegetic_combo_meter(canvas, Vector2(STAGE_W - 82, 24), combo)

func _draw_stage(canvas: Node2D) -> void:
	var mono: Font = ThemeBuilder.get_font_mono(700)
	var sans: Font = ThemeBuilder.get_font_sans(700)
	var pix: Font = ThemeBuilder.get_font_pixel()
	var t: float = _elapsed

	# LAYER 0: Dawn Sky + Peranakan Hok Seng Shophouse Facade
	MinigameVisualKit.draw_mood_backdrop(canvas, STAGE_W, 130.0, "dawn", t)
	canvas.draw_rect(Rect2(0, 68, 92, 234), Color("#2A2538"))
	canvas.draw_rect(Rect2(STAGE_W - 92, 62, 92, 240), Color("#2A2538"))

	# Main Stucco Wall
	canvas.draw_rect(Rect2(72, 28, STAGE_W - 144, 278), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(76, 62, STAGE_W - 152, 240), Color("#E6D2AE"))
	canvas.draw_rect(Rect2(76, 62, STAGE_W - 152, 16), Color("#F5E7C9"))
	canvas.draw_rect(Rect2(76, 276, STAGE_W - 152, 26), Color("#C9B189"))

	# 3-Tone Terracotta Roof
	canvas.draw_rect(Rect2(66, 26, STAGE_W - 132, 38), Color("#8F311F"))
	canvas.draw_rect(Rect2(68, 28, STAGE_W - 136, 24), Color("#B84A32"))
	canvas.draw_rect(Rect2(70, 30, STAGE_W - 140, 6), Color("#D96B4B"))
	for tx in range(80, int(STAGE_W) - 80, 18):
		canvas.draw_rect(Rect2(tx, 34, 2, 28), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(tx + 2, 34, 3, 20), Color("#E68A66"))

	# Jade Louvered Windows
	for wx in [106.0, STAGE_W - 210.0]:
		MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(wx, 140, 104, 114), Color("#4A2B18"), Color("#246E54"), Color("#52B788"), false)
		canvas.draw_rect(Rect2(wx + 10, 150, 84, 72), Color("#FFCA5C"))
		canvas.draw_rect(Rect2(wx + 14, 154, 26, 24), Color("#FFF1C9"))
		canvas.draw_rect(Rect2(wx + 50, 150, 4, 72), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(wx + 10, 184, 84, 4), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(wx + 10, 224, 84, 24), Color("#5C3A21"))

	# Center Glowing Open Double Doors
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(316, 134, 188, 168), Color("#FFCA5C"), Color("#4A2B18"), Color("#A86E3E"), false)
	canvas.draw_rect(Rect2(322, 140, 176, 156), Color("#D9822B"))
	canvas.draw_rect(Rect2(346, 154, 128, 142), Color("#FFE08A"))
	canvas.draw_rect(Rect2(322, 140, 26, 156), Color("#5C3A21"))
	canvas.draw_rect(Rect2(472, 140, 26, 156), Color("#5C3A21"))
	canvas.draw_rect(Rect2(326, 148, 18, 60), Color("#246E54"))
	canvas.draw_rect(Rect2(476, 148, 18, 60), Color("#246E54"))

	# Sidewalk & Wet Dawn Asphalt
	canvas.draw_rect(Rect2(0, 302, STAGE_W, 52), Color("#7A6B62"))
	canvas.draw_rect(Rect2(0, 302, STAGE_W, 4), Color("#9C8C80"))
	for sx2 in range(0, int(STAGE_W), 44):
		canvas.draw_rect(Rect2(sx2, 302, 2, 52), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(0, 352, STAGE_W, 4), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(0, 356, STAGE_W, STAGE_H - 356), Color("#2D2434"))
	canvas.draw_rect(Rect2(140, 376, 220, 18), Color(0.12, 0.18, 0.28, 0.65))
	canvas.draw_rect(Rect2(480, 388, 240, 16), Color(0.12, 0.18, 0.28, 0.65))

	# LAYER 1A: Carved Teak Heritage Signboard & Swaying Lanterns
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(202, 62, 416, 62), Color("#3A2112"), Color("#4A2B18"), Color("#D9A441"), true)
	MinigameVisualKit.draw_wood_grain_rect(canvas, Rect2(208, 68, 404, 50), Color("#4E2D18"), Color("#6B3F24"), 17.0)
	canvas.draw_rect(Rect2(210, 70, 400, 46), Color("#E6B245"), false, 2.0)
	var s1: String = "KEDAI KOPI HOK SENG"
	var w1: float = pix.get_string_size(s1, HORIZONTAL_ALIGNMENT_LEFT, -1, 14).x
	canvas.draw_string(pix, Vector2(410 - w1 * 0.5 + 1, 96), s1, HORIZONTAL_ALIGNMENT_LEFT, -1, 14, MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_string(pix, Vector2(410 - w1 * 0.5, 95), s1, HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color("#FFF1C9"))
	var s2: String = "EST. 1998 • KOPI SARING & ROTI SRIKAYA"
	var w2: float = mono.get_string_size(s2, HORIZONTAL_ALIGNMENT_LEFT, -1, 11).x
	canvas.draw_string(mono, Vector2(410 - w2 * 0.5, 112), s2, HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#FAD4A6"))

	var sway: float = sin(t * 2.4) * 3.0
	for lx in [162.0, 658.0]:
		canvas.draw_rect(Rect2(lx - 1, 62, 2, 18), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(lx - 11 + sway, 78, 22, 26), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(lx - 9 + sway, 80, 18, 22), Color("#C93B3B"))
		canvas.draw_rect(Rect2(lx - 6 + sway, 84, 12, 14), Color("#FFCA5C"))
		canvas.draw_rect(Rect2(lx - 3 + sway, 86, 6, 8), Color("#FFF9D6"))

	# LAYER 1B: Sidewalk Target Drop Zone & Draggable Wooden Chalkboard
	var ready: bool = all_cut()
	var pulse: float = 0.5 + sin(t * 6.0) * 0.5
	canvas.draw_rect(target_zone, Color(0.27, 0.82, 0.62, 0.22 + pulse * 0.16) if ready else Color(0.12, 0.09, 0.07, 0.42))
	canvas.draw_rect(target_zone, Color(0.55, 0.96, 0.80, 0.75 + pulse * 0.25) if ready else Color(0.88, 0.82, 0.72, 0.35), false, 3.0 if ready else 2.0)
	var tz_cx: float = target_zone.position.x + target_zone.size.x * 0.5
	var tzl1: String = "TARUH PAPAN"
	var tzl2: String = "DI SINI"
	var twz1: float = mono.get_string_size(tzl1, HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x
	var twz2: float = mono.get_string_size(tzl2, HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x
	var zcol: Color = Color("#CCF5E4") if ready else Color("#CBB79C")
	canvas.draw_string(mono, Vector2(tz_cx - twz1 * 0.5, target_zone.position.y + 48), tzl1, HORIZONTAL_ALIGNMENT_LEFT, -1, 12, zcol)
	canvas.draw_string(mono, Vector2(tz_cx - twz2 * 0.5, target_zone.position.y + 66), tzl2, HORIZONTAL_ALIGNMENT_LEFT, -1, 12, zcol)

	var b_sq: Vector2 = fx.sample_squash("board")
	var lift_y: float = -8.0 if board_dragging else 0.0
	var b_draw: Rect2 = Rect2(
		board_rect.position.x + board_rect.size.x * (1.0 - b_sq.x) * 0.5,
		board_rect.position.y + lift_y + board_rect.size.y * (1.0 - b_sq.y) * 0.5,
		board_rect.size.x * b_sq.x,
		board_rect.size.y * b_sq.y
	)
	canvas.draw_rect(Rect2(b_draw.position.x + 10, b_draw.end.y - 4, 12, 12), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(b_draw.end.x - 22, b_draw.end.y - 4, 12, 12), MinigameVisualKit.OUTLINE_PRIMARY)
	MinigameVisualKit.draw_warm_pixel_frame(canvas, b_draw, Color("#1D3329"), Color("#5C3A21"), Color("#8BF5CB") if ready else Color("#A86E3E"), true)
	var c_tex: Texture2D = PixelAtlas.get_icon("coffee")
	if c_tex != null:
		canvas.draw_texture_rect(c_tex, Rect2(b_draw.position.x + 12, b_draw.position.y + 16, 14, 14), false)
	canvas.draw_string(mono, Vector2(b_draw.position.x + 30, b_draw.position.y + 28), "KOPI OTENTIK", HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#FFF9EB"))
	var t_tex: Texture2D = PixelAtlas.get_icon("toast")
	if t_tex != null:
		canvas.draw_texture_rect(t_tex, Rect2(b_draw.position.x + 12, b_draw.position.y + 36, 14, 14), false)
	canvas.draw_string(mono, Vector2(b_draw.position.x + 30, b_draw.position.y + 48), "ROTI SRIKAYA", HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#FFF9EB"))
	var bhint: String = "SERET KE KANAN!" if ready else "Potong 4 tali dulu"
	var bhw: float = sans.get_string_size(bhint, HORIZONTAL_ALIGNMENT_LEFT, -1, 10).x
	canvas.draw_string(sans, Vector2(b_draw.get_center().x - bhw * 0.5, b_draw.end.y - 12), bhint, HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#8BF5CB") if ready else Color("#CBB79C"))

	# LAYER 1C: Rival Banner & 4 Physical Rope Knots
	for k in knots:
		var nail: Vector2 = k["nail"] as Vector2
		canvas.draw_rect(Rect2(nail.x - 4, nail.y - 4, 8, 8), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(nail.x - 2, nail.y - 2, 4, 4), Color("#D9A441"))
		if bool(k["cut"]):
			var wag: float = sin(t * 6.0 + float(k["id"])) * 4.0
			canvas.draw_line(nail, nail + Vector2(wag, 26.0), MinigameVisualKit.OUTLINE_PRIMARY, 5.0)
			canvas.draw_line(nail, nail + Vector2(wag, 26.0), Color("#C89B63"), 2.5)

	if banner_fall < 300.0:
		var ban_a: float = clampf(1.0 - banner_fall / 290.0, 0.0, 1.0)
		var flutter: float = 0.0 if ready else sin(t * 4.2) * 2.5
		var ban_c: Vector2 = Vector2(410.0, 183.0 + banner_fall + flutter)
		var b_rect: Rect2 = Rect2(ban_c.x - 232.0, ban_c.y - 70.0, 464.0, 140.0)
		canvas.draw_rect(b_rect.grow(4.0), Color(0.165, 0.102, 0.078, ban_a))
		canvas.draw_rect(b_rect, Color(0.72, 0.18, 0.42, ban_a))
		canvas.draw_rect(Rect2(b_rect.position.x, b_rect.position.y, b_rect.size.x, 24.0), Color(0.85, 0.31, 0.54, ban_a))
		canvas.draw_rect(Rect2(b_rect.position.x, b_rect.end.y - 24.0, b_rect.size.x, 24.0), Color(0.54, 0.11, 0.31, ban_a))
		canvas.draw_rect(b_rect.grow(-6.0), Color(0.29, 0.78, 0.72, ban_a), false, 4.0)

		var bt1: String = "BRYAN CAFE"
		var btw1: float = pix.get_string_size(bt1, HORIZONTAL_ALIGNMENT_LEFT, -1, 18).x
		canvas.draw_string(pix, Vector2(ban_c.x - btw1 * 0.5 + 2, ban_c.y - 8), bt1, HORIZONTAL_ALIGNMENT_LEFT, -1, 18, Color(0.165, 0.102, 0.078, ban_a))
		canvas.draw_string(pix, Vector2(ban_c.x - btw1 * 0.5, ban_c.y - 10), bt1, HORIZONTAL_ALIGNMENT_LEFT, -1, 18, Color(1.0, 0.97, 0.94, ban_a))
		var bt2: String = "DISKON 50% SEBERANG JALAN!"
		var btw2: float = mono.get_string_size(bt2, HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x
		canvas.draw_string(mono, Vector2(ban_c.x - btw2 * 0.5, ban_c.y + 24), bt2, HORIZONTAL_ALIGNMENT_LEFT, -1, 13, Color(1.0, 0.82, 0.40, ban_a))

	if not ready:
		for k in knots:
			if bool(k["cut"]):
				continue
			var kp: Vector2 = k["pos"] as Vector2
			var nail: Vector2 = k["nail"] as Vector2
			canvas.draw_line(nail, kp, MinigameVisualKit.OUTLINE_PRIMARY, 6.0)
			canvas.draw_line(nail, kp, Color("#D9B174"), 3.0)
			var rad: float = 21.0 + sin(t * 7.0 + float(k["id"]) * 1.3) * 2.5
			canvas.draw_circle(kp, rad + 2.5, MinigameVisualKit.OUTLINE_PRIMARY)
			canvas.draw_circle(kp, rad, Color("#F5B841"))
			canvas.draw_arc(kp, rad, 0.0, TAU, 24, Color("#C93B3B"), 2.5)
			var cut_s: String = "X"
			var cw: float = mono.get_string_size(cut_s, HORIZONTAL_ALIGNMENT_LEFT, -1, 16).x
			canvas.draw_string(mono, Vector2(kp.x - cw * 0.5, kp.y + 6.0), cut_s, HORIZONTAL_ALIGNMENT_LEFT, -1, 16, MinigameVisualKit.OUTLINE_PRIMARY)
			canvas.draw_rect(Rect2(kp.x - 10, kp.y + 18, 20, 14), MinigameVisualKit.OUTLINE_PRIMARY)
			canvas.draw_string(mono, Vector2(kp.x - 4, kp.y + 29), str(int(k["id"]) + 1), HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#FFF1C9"))

	# LAYER 2: Rising Coffee Steam + Foreground Parallax
	for i in range(6):
		var sp: float = fposmod(t * 0.45 + float(i) * 0.17, 1.0)
		var st_x: float = 386.0 + float(i % 3) * 24.0 + sin(t * 2.5 + float(i)) * 7.0
		var st_y: float = 276.0 - sp * 68.0
		canvas.draw_rect(Rect2(st_x, st_y, 5, 5), Color(1.0, 0.97, 0.91, (1.0 - sp) * 0.34))

	var par_x: float = ((_mouse_pos.x / STAGE_W) - 0.5) * -14.0
	canvas.draw_rect(Rect2(-6 + par_x, 0, 16, STAGE_H), Color(0.10, 0.065, 0.06, 0.80))
	canvas.draw_rect(Rect2(STAGE_W - 10 + par_x, 0, 16, STAGE_H), Color(0.10, 0.065, 0.06, 0.80))
	canvas.draw_line(Vector2(8 + par_x, 22), Vector2(STAGE_W - 8 + par_x, 28), Color(0.12, 0.075, 0.07, 0.72), 2.0)
