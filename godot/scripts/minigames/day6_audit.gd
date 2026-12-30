class_name MgDay6Audit
extends MinigameShared.BaseMinigame
## HARI 6: AUDIT FORENSIK MEJA PEMBUKUAN — Teak Wood Desk Canvas, 2 Side-by-Side Aged Ledger Docs,
## Interactive Magnifying Glass, 8 Clickable Forensic Zones (5 Frauds + 3 Decoys), Rubber Stamp Slam & Hint!

const STAGE_W: float = 820.0
const STAGE_H: float = 430.0
const DOC_LEFT: Rect2 = Rect2(28.0, 46.0, 360.0, 356.0)
const DOC_RIGHT: Rect2 = Rect2(432.0, 46.0, 360.0, 356.0)

const MAFIA_REACTIONS: Array = [
	"\"Cuma salah ketik dikit!\"",
	"\"Eh, itu typo staf kami...\"",
	"\"T-tunggu dulu, jangan buru-buru...\"",
	"\"WADUH KETAHUAN SEMUA!\"",
	"\"KABURRR!!\"",
]

var zones: Array = []
var found_ids: Dictionary = {}
var total_spots: int = 5
var hint_spot_id: String = ""
var focus_idx: int = 0

var _elapsed: float = 0.0
var _mouse_pos: Vector2 = Vector2(572.0, 156.0)
var _mouse_inside: bool = false
var _hover_zone_id: String = ""
var _decoy_flash_id: String = ""
var _decoy_flash_t: float = 0.0
var _stamp_active: bool = false
var _stamp_pos: Vector2 = Vector2(612.0, 206.0)
var _stamp_phase: float = 0.0
var _stamp_valid: bool = true
var _mug_steam: Array = []

var _stage_rig: MinigameVisualKit.NativeStageRig = null
var _desk_lamp_light: PointLight2D = null
var _magnifier_light: PointLight2D = null
var _found_lbl: Label = null
var _note_lbl: Label = null
var _mafia_lbl: Label = null

func get_stage_rig() -> MinigameVisualKit.NativeStageRig:
	return _stage_rig

func _ready() -> void:
	var cfg: Dictionary = BalanceConfig.MINIGAME_BALANCE["day6_audit"]
	total_spots = int(cfg.get("target_spots", 5))
	setup_shell(
		"day6_audit",
		"HARI 6 — STEMPEL %d PEMALSUAN MAFIA TANAH!" % total_spots,
		"Bandingkan Akta Asli 1998 (kiri) dengan Surat Somasi (kanan)! Arahkan kaca pembesar & klik %d kejanggalan fatal (atau [↑↓ + SPASI], [H] Sorot Petunjuk)." % total_spots,
		float(cfg.get("duration_sec", 65.0)),
		float(cfg.get("urgent_sec", 8.0)),
		"gold"
	)

	zones = [
		{
			"id": "stempel", "is_fraud": true,
			"rect": Rect2(DOC_RIGHT.position.x + 18, DOC_RIGHT.position.y + 18, 266, 36),
			"kind": "heading", "heading": "BADAN PERTANAHAN NASIONEL", "sub": "SURAT SOMASI PENGOSONGAN RUKO",
			"explain": "Stempel instansi salah eja (\"NASIONEL\")!",
		},
		{
			"id": "reg", "is_fraud": true,
			"rect": Rect2(DOC_RIGHT.position.x + 16, DOC_RIGHT.position.y + 82, 332, 32),
			"kind": "row", "label": "No. Registrasi:", "val": "REG-0000-XXX",
			"explain": "Nomor registrasi fiktif (REG-0000-XXX)!",
		},
		{
			"id": "decoy_claim", "is_fraud": false,
			"rect": Rect2(DOC_RIGHT.position.x + 16, DOC_RIGHT.position.y + 122, 332, 32),
			"kind": "row", "label": "Pengklaim:", "val": "PT. Lelang Kilat Sejahtera",
		},
		{
			"id": "decoy_addr", "is_fraud": false,
			"rect": Rect2(DOC_RIGHT.position.x + 16, DOC_RIGHT.position.y + 162, 332, 32),
			"kind": "row", "label": "Alamat:", "val": "Jl. Pecinan Raya No. 18, Blok B",
		},
		{
			"id": "tgl", "is_fraud": true,
			"rect": Rect2(DOC_RIGHT.position.x + 16, DOC_RIGHT.position.y + 202, 332, 32),
			"kind": "row", "label": "Jatuh Tempo:", "val": "31 Februari 2026",
			"explain": "Tanggal mustahil (31 Februari tidak ada di kalender)!",
		},
		{
			"id": "decoy_cmd", "is_fraud": false,
			"rect": Rect2(DOC_RIGHT.position.x + 16, DOC_RIGHT.position.y + 242, 332, 32),
			"kind": "row", "label": "Perintah:", "val": "Kosongkan ruko hari ini juga.",
		},
		{
			"id": "meterai", "is_fraud": true,
			"rect": Rect2(DOC_RIGHT.position.x + 18, DOC_RIGHT.position.y + 286, 162, 50),
			"kind": "box", "val": "MATERAI 10000\n(TH. 1995)",
			"explain": "Meterai palsu (Nominal 10000 tahun 1995 tidak ada)!",
		},
		{
			"id": "ttd", "is_fraud": true,
			"rect": Rect2(DOC_RIGHT.position.x + 196, DOC_RIGHT.position.y + 286, 146, 50),
			"kind": "sign", "label": "Tanda Tangan:", "val": "B. Santoso",
			"explain": "Tanda tangan bukan milik Pak Hok (B. Santoso)!",
		},
	]

	var stage_card: PanelContainer = ThemeBuilder.make_card(Color("#1A110C"), ThemeBuilder.BRASS, 4)
	stage_card.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_stage_rig = MinigameVisualKit.NativeStageRig.new(Vector2(STAGE_W, STAGE_H), true, "gold")
	_stage_rig.custom_minimum_size = Vector2(780, 382)
	if _stage_rig.diegetic_timer != null:
		_stage_rig.diegetic_timer.set_anchors_preset(Control.PRESET_TOP_RIGHT)
		_stage_rig.diegetic_timer.offset_left = -164.0
		_stage_rig.diegetic_timer.offset_right = -10.0
		_stage_rig.diegetic_timer.offset_top = 8.0
		_stage_rig.diegetic_timer.offset_bottom = 24.0
	# Warm yellow banker desk lamp + magnifier focus spotlight inside isolated SubViewport
	_stage_rig.set_ambient_modulate(Color("#8E8072"))
	_desk_lamp_light = _stage_rig.add_point_light("DeskLampWarmLight", Vector2(410.0, 142.0), Color("#FFCF68"), 1.32, 4.8, "radial")
	_magnifier_light = _stage_rig.add_point_light("MagnifierFocusLight", _mouse_pos, Color("#FFF4C8"), 0.80, 1.45, "radial")

	_stage_rig.stage_draw.connect(_draw_stage)
	_stage_rig.overlay_draw.connect(_draw_fx_overlay)
	_stage_rig.gui_input.connect(_on_stage_input)
	_stage_rig.mouse_exited.connect(func():
		_mouse_inside = false
		_hover_zone_id = ""
	)
	fx.attach_rig(_stage_rig)
	stage_card.add_child(_stage_rig)
	main_vb.add_child(stage_card)

	var foot: HBoxContainer = HBoxContainer.new()
	foot.add_theme_constant_override("separation", 10)
	foot.add_child(ThemeBuilder.make_portrait("awen", Vector2(36, 36)))
	_note_lbl = ThemeBuilder.make_label("Gerakkan kaca pembesar di surat kanan, lalu klik untuk mencap merah %d kejanggalan fatal!" % total_spots, 11, ThemeBuilder.TEXT_LIGHT, true)
	_note_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	foot.add_child(_note_lbl)

	foot.add_child(ThemeBuilder.make_portrait("mafia", Vector2(34, 34)))
	_mafia_lbl = ThemeBuilder.make_label("\"Sah nih, tenang aja!\"", 11, Color("#FFB0B0"), false)
	foot.add_child(_mafia_lbl)

	_found_lbl = ThemeBuilder.make_mono_label("TEMUAN: 0 / %d" % total_spots, 12, ThemeBuilder.GOLD_BRIGHT)
	foot.add_child(_found_lbl)

	var hint_btn: Button = Button.new()
	hint_btn.text = "Petunjuk [H]"
	hint_btn.icon = PixelAtlas.get_icon("bulb")
	ThemeBuilder.style_button(hint_btn, "gold")
	hint_btn.pressed.connect(func(): trigger_hint())
	foot.add_child(hint_btn)
	main_vb.add_child(foot)

func trigger_hint() -> String:
	if not active:
		return ""
	for i in range(zones.size()):
		var z: Dictionary = zones[i]
		var zid: String = str(z["id"])
		if bool(z["is_fraud"]) and not found_ids.has(zid):
			hint_spot_id = zid
			focus_idx = i
			var c: Vector2 = (z["rect"] as Rect2).get_center()
			SoundFX.click()
			SoundFX.mg_whoosh(1)
			fx.spawn_particles(c, "spark", 10)
			if _note_lbl != null:
				_note_lbl.text = "Stabilo kuning menyorot 1 kejanggalan di surat kanan — klik untuk mencap!"
				_note_lbl.add_theme_color_override("font_color", Color("#FFD166"))
			return zid
	return ""

func inspect_zone_by_id(zone_id: String, instant_finish: bool = false) -> bool:
	for z in zones:
		if str(z["id"]) == zone_id:
			return inspect_zone(z, instant_finish)
	return false

func inspect_zone(z: Dictionary, instant_finish: bool = false) -> bool:
	if not active or z.is_empty():
		return false
	var zid: String = str(z["id"])
	var c: Vector2 = (z["rect"] as Rect2).get_center()

	if not bool(z["is_fraud"]):
		reset_combo()
		_decoy_flash_id = zid
		_decoy_flash_t = 0.42
		_stamp_active = true
		_stamp_pos = c
		_stamp_phase = 0.0
		_stamp_valid = false
		SoundFX.mg_buzz()
		fx.trigger_shake(8.0, 2.0, 0.20)
		fx.spawn_particles(c, "bad", 8)
		fx.spawn_float(c + Vector2(0, -12), "BARIS NORMAL!", Color("#FFB0B0"), 13)
		if _mafia_lbl != null:
			_mafia_lbl.text = "\"Haha! Salah tunjuk, tuh!\""
		if _note_lbl != null:
			_note_lbl.text = "Baris itu normal! Bandingkan ejaan instansi, nomor registrasi, tanggal, meterai, dan tanda tangan."
			_note_lbl.add_theme_color_override("font_color", Color("#FFB0B0"))
		return false

	if found_ids.has(zid):
		return false

	found_ids[zid] = true
	if hint_spot_id == zid:
		hint_spot_id = ""
	add_combo(1)

	_stamp_active = true
	_stamp_pos = c
	_stamp_phase = 0.25
	_stamp_valid = true

	SoundFX.stamp()
	fx.trigger_hitstop(72.0)
	fx.trigger_shake(0.0, 8.0, 0.24)
	fx.trigger_zoom_punch(0.045)
	fx.trigger_flash(Color("#E85D5D"), 0.12)
	fx.trigger_squash("stamp_%s" % zid, 1.30, 0.72, 0.26)
	fx.spawn_smear(c, 0.0, "bonk", Color("#C93B3B"), 0.24)
	if combo >= 3 or found_ids.size() >= total_spots:
		fx.trigger_impact_frame(0.068 if found_ids.size() >= total_spots else 0.050, Color("#E85D5D"))
	fx.spawn_particles(c, "ink", 20)
	fx.spawn_particles(c, "paper", 10)
	fx.spawn_float(c + Vector2(0, -14), "PALSU! (%d/%d)" % [found_ids.size(), total_spots], Color("#FFF1C9"), 15)

	if _found_lbl != null:
		_found_lbl.text = "TEMUAN: %d / %d" % [found_ids.size(), total_spots]
	if _note_lbl != null:
		_note_lbl.text = "[SAH] TERCAP PALSU! %s" % str(z.get("explain", ""))
		_note_lbl.add_theme_color_override("font_color", Color("#8BF5CB"))
	if _mafia_lbl != null:
		_mafia_lbl.text = str(MAFIA_REACTIONS[mini(found_ids.size() - 1, MAFIA_REACTIONS.size() - 1)])

	if found_ids.size() >= total_spots:
		SoundFX.mg_success(2)
		SoundFX.mg_whoosh(1)
		fx.spawn_particles(DOC_RIGHT.get_center(), "spark", 24)
		finish_game(
			true,
			{},
			"%d/%d PEMALSUAN TERBONGKAR!" % [total_spots, total_spots],
			"Mafia Tanah panik dan bukti lengkap diserahkan!",
			instant_finish
		)
	return true

func _find_zone_at(pt: Vector2) -> Dictionary:
	for z in zones:
		if (z["rect"] as Rect2).has_point(pt):
			return z
	return {}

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
		var z: Dictionary = _find_zone_at(_mouse_pos)
		_hover_zone_id = str(z.get("id", ""))
		if not z.is_empty():
			focus_idx = zones.find(z)
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		_mouse_pos = _to_stage(event.position)
		_mouse_inside = true
		var z: Dictionary = _find_zone_at(_mouse_pos)
		if not z.is_empty():
			inspect_zone(z)

func _unhandled_input(event: InputEvent) -> void:
	if not active or not visible:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var kc: Key = event.keycode
		if kc == KEY_DOWN or kc == KEY_RIGHT or kc == KEY_TAB:
			focus_idx = (focus_idx + 1) % zones.size()
			var z: Dictionary = zones[focus_idx]
			_mouse_pos = (z["rect"] as Rect2).get_center()
			_mouse_inside = true
			_hover_zone_id = str(z["id"])
			get_viewport().set_input_as_handled()
		elif kc == KEY_UP or kc == KEY_LEFT:
			focus_idx = (focus_idx + zones.size() - 1) % zones.size()
			var z: Dictionary = zones[focus_idx]
			_mouse_pos = (z["rect"] as Rect2).get_center()
			_mouse_inside = true
			_hover_zone_id = str(z["id"])
			get_viewport().set_input_as_handled()
		elif kc == KEY_SPACE or kc == KEY_ENTER:
			inspect_zone(zones[focus_idx])
			get_viewport().set_input_as_handled()
		elif kc == KEY_H:
			trigger_hint()
			get_viewport().set_input_as_handled()

func _on_time_expired() -> void:
	finish_game(false, {}, "AUDIT TERLAMBAT!", "Mafia Tanah keburu memblokade ruko!")

func _on_game_tick(sim_dt: float, raw_dt: float) -> void:
	_elapsed += sim_dt
	if _decoy_flash_t > 0.0:
		_decoy_flash_t = maxf(0.0, _decoy_flash_t - raw_dt)
	if _stamp_active:
		_stamp_phase += raw_dt * 2.1
		if _stamp_phase >= 1.0:
			_stamp_active = false

	if randf() < sim_dt * 5.0:
		_mug_steam.append({
			"pos": Vector2(14.0 + randf() * 8.0, 10.0),
			"vel": Vector2(2.0 + randf() * 4.0, -14.0 - randf() * 6.0),
			"life": 1.0,
		})
	for i in range(_mug_steam.size() - 1, -1, -1):
		var sp: Dictionary = _mug_steam[i]
		sp["life"] = float(sp["life"]) - sim_dt * 1.1
		sp["pos"] = (sp["pos"] as Vector2) + (sp["vel"] as Vector2) * sim_dt
		if float(sp["life"]) <= 0.0:
			_mug_steam.remove_at(i)

	if _desk_lamp_light != null:
		_desk_lamp_light.energy = 1.28 + sin(_elapsed * 3.4) * 0.06
	if _magnifier_light != null:
		_magnifier_light.position = _mouse_pos
		_magnifier_light.energy = 0.85 if _mouse_inside else 0.35

	if _stage_rig != null:
		var ratio: float = clampf(time_left / maxf(1.0, max_duration), 0.0, 1.0)
		var is_urg: bool = time_left <= 8.0 and time_left > 0.0
		_stage_rig.sync_from_feel(fx, raw_dt, ratio, is_urg, "%.1fs" % time_left)

func _draw_fx_overlay(canvas: Node2D) -> void:
	if _stamp_active:
		_draw_physical_stamp(canvas)
	if _mouse_inside and active:
		_draw_magnifier(canvas, _mouse_pos)
	fx.render(canvas, STAGE_W, STAGE_H, true)
	if combo >= 2:
		MinigameVisualKit.draw_diegetic_combo_meter(canvas, Vector2(STAGE_W * 0.5, 410.0), combo)

func _draw_stage(canvas: Node2D) -> void:
	var font_m: Font = ThemeBuilder.get_font_mono()
	var font_s: Font = ThemeBuilder.get_font_sans(700)

	# 1. Teak Wood Desk Surface + Desk Props
	MinigameVisualKit.draw_wood_grain_rect(canvas, Rect2(0, 0, STAGE_W, STAGE_H), Color("#5E361E"), Color("#7D4C2C"), 26.0)
	_draw_desk_props(canvas)

	# 2. Left Authentic 1998 Document & Right Somasi Forgery Document
	_draw_left_authentic_doc(canvas, font_s, font_m)
	_draw_right_somasi_doc(canvas, font_s, font_m)

	# 3. Lazy Orbiting Desk Flies
	for fi in range(2):
		var fcx: float = 410.0 if fi == 0 else 520.0
		var fcy: float = 52.0 if fi == 0 else 76.0
		var fspd: float = 2.1 if fi == 0 else -1.7
		var fx_p: float = round(fcx + cos(_elapsed * fspd + float(fi) * 2.0) * 38.0)
		var fy_p: float = round(fcy + sin(_elapsed * fspd * 1.6 + float(fi)) * 16.0)
		canvas.draw_rect(Rect2(fx_p, fy_p, 3, 2), MinigameVisualKit.OUTLINE_PRIMARY)

func _draw_desk_props(canvas: Node2D) -> void:
	canvas.draw_rect(Rect2(358, 0, 104, 28), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(362, 2, 96, 20), Color("#184A39"))
	canvas.draw_rect(Rect2(364, 3, 92, 12), Color("#246E54"))
	canvas.draw_rect(Rect2(374, 21, 72, 5), Color("#FFF1A6"))
	var csway: float = round(sin(_elapsed * 2.2) * 1.5)
	canvas.draw_rect(Rect2(452 + csway, 22, 2, 14), Color("#D9A441"))
	canvas.draw_rect(Rect2(451 + csway, 34, 4, 4), Color("#D9A441"))

	canvas.draw_rect(Rect2(2, 18, 34, 14), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(4, 20, 30, 10), Color("#E8D5AE"))
	canvas.draw_rect(Rect2(6, 6, 22, 22), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(8, 8, 18, 18), Color("#F6EBD2"))
	canvas.draw_rect(Rect2(10, 10, 14, 9), Color("#3B1E10"))
	for sp in _mug_steam:
		var p: Vector2 = sp["pos"] as Vector2
		canvas.draw_rect(Rect2(p.x, p.y, 3, 3), Color(1.0, 0.97, 0.91, float(sp["life"]) * 0.55))

	canvas.draw_rect(Rect2(407, 174, 8, 82), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(409, 178, 4, 62), Color("#1E3A5F"))
	canvas.draw_rect(Rect2(408, 204, 6, 4), Color("#D9A441"))
	canvas.draw_rect(Rect2(409, 240, 4, 12), Color("#D9A441"))
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(392, 386, 36, 28), Color("#7E1D1D"), MinigameVisualKit.WOOD_FRAME, Color("#D9A441"), false)
	canvas.draw_rect(Rect2(398, 392, 24, 16), Color("#B91C1C"))

func _draw_wax_seal(canvas: Node2D, center: Vector2, valid: bool) -> void:
	canvas.draw_rect(Rect2(center.x - 8, center.y + 11, 5, 11), Color("#1A5A43") if valid else Color("#7E1D1D"))
	canvas.draw_rect(Rect2(center.x + 3, center.y + 11, 5, 11), Color("#1A5A43") if valid else Color("#7E1D1D"))
	canvas.draw_circle(center, 16.0, MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_circle(center, 14.0, Color("#246E54") if valid else Color("#B91C1C"))
	canvas.draw_arc(center, 10.0, 0.0, TAU, 18, Color("#F5B841") if valid else Color("#FCA5A5"), 1.6)

func _draw_left_authentic_doc(canvas: Node2D, font_s: Font, font_m: Font) -> void:
	var d: Rect2 = DOC_LEFT
	canvas.draw_rect(Rect2(d.position.x + 5, d.position.y + 6, d.size.x, d.size.y), MinigameVisualKit.SHADOW_WARM)
	canvas.draw_rect(d.grow(2), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(d, Color("#F6EBD2"))
	canvas.draw_rect(d.grow(-4), Color("#2E7D63"), false, 2.0)

	canvas.draw_rect(Rect2(d.position.x + 12, d.position.y - 12, 166, 20), Color("#246E54"))
	canvas.draw_rect(Rect2(d.position.x + 12, d.position.y - 12, 166, 20), Color("#52B788"), false, 1.5)
	canvas.draw_string(font_m, Vector2(d.position.x + 20, d.position.y + 2), "AKTA ASLI (1998)", HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#FFF9EB"))
	_draw_wax_seal(canvas, Vector2(d.end.x - 30, d.position.y + 30), true)

	canvas.draw_string(font_s, Vector2(d.position.x + 20, d.position.y + 34), "BADAN PERTANAHAN NASIONAL", HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color("#24140B"))
	canvas.draw_string(font_m, Vector2(d.position.x + 20, d.position.y + 52), "SERTIFIKAT HAK SEWA RUKO SAH", HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#5C3A21"))
	canvas.draw_rect(Rect2(d.position.x + 18, d.position.y + 62, d.size.x - 36, 2), Color(0.36, 0.23, 0.13, 0.35))

	var rows: Array = [
		["No. Registrasi:", "REG-1998-HS04"],
		["Pemilik Sah:", "Tuan Hok Seng (Kopitiam)"],
		["Alamat:", "Jl. Pecinan Raya No. 18, Blok B"],
		["Berlaku Hingga:", "28 Februari 2030"],
		["Status Hukum:", "NIHIL / SAH SECARA HUKUM"],
	]
	for i in range(rows.size()):
		var ry: float = d.position.y + 98.0 + float(i) * 38.0
		canvas.draw_string(font_s, Vector2(d.position.x + 20, ry), str(rows[i][0]), HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#6B4E37"))
		canvas.draw_string(font_m, Vector2(d.position.x + 124, ry), str(rows[i][1]), HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#24140B"))

	canvas.draw_rect(Rect2(d.position.x + 20, d.position.y + 286, 152, 48), Color("#E4F2E9"))
	canvas.draw_rect(Rect2(d.position.x + 20, d.position.y + 286, 152, 48), Color("#1E6B52"), false, 2.0)
	canvas.draw_string(font_m, Vector2(d.position.x + 20, d.position.y + 306), "METERAI 6000", HORIZONTAL_ALIGNMENT_CENTER, 152, 11, Color("#1E5C48"))
	canvas.draw_string(font_m, Vector2(d.position.x + 20, d.position.y + 324), "(TH. 1998)", HORIZONTAL_ALIGNMENT_CENTER, 152, 11, Color("#1E5C48"))

	canvas.draw_string(font_s, Vector2(d.position.x + 190, d.position.y + 300), "Tanda Tangan Pemilik:", HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#6B4E37"))
	canvas.draw_string(font_s, Vector2(d.position.x + 224, d.position.y + 328), "Hok Seng", HORIZONTAL_ALIGNMENT_LEFT, -1, 17, Color("#1E3A5F"))

func _draw_right_somasi_doc(canvas: Node2D, font_s: Font, font_m: Font) -> void:
	var d: Rect2 = DOC_RIGHT
	canvas.draw_rect(Rect2(d.position.x + 6, d.position.y + 7, d.size.x, d.size.y), MinigameVisualKit.SHADOW_WARM)
	canvas.draw_rect(d.grow(2), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(d, Color("#F1E2C0"))
	canvas.draw_line(Vector2(d.position.x + 4, d.position.y + 115), Vector2(d.position.x + 128, d.position.y + 4), Color(0.48, 0.29, 0.16, 0.22), 1.5)
	canvas.draw_rect(d.grow(-4), Color("#B91C1C"), false, 2.0)

	canvas.draw_rect(Rect2(d.position.x + 12, d.position.y - 12, 206, 20), Color("#8C2323"))
	canvas.draw_rect(Rect2(d.position.x + 12, d.position.y - 12, 206, 20), Color("#F29494"), false, 1.5)
	canvas.draw_string(font_m, Vector2(d.position.x + 20, d.position.y + 2), "SURAT SOMASI (KLIK CAP!)", HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#FFF5F5"))
	_draw_wax_seal(canvas, Vector2(d.end.x - 30, d.position.y + 30), false)

	for i in range(zones.size()):
		var z: Dictionary = zones[i]
		var zid: String = str(z["id"])
		var zr: Rect2 = z["rect"] as Rect2
		var is_found: bool = found_ids.has(zid)
		var is_hov: bool = (_hover_zone_id == zid) or (not _mouse_inside and focus_idx == i)
		var is_hint: bool = (hint_spot_id == zid) and not is_found
		var is_decoy_bad: bool = (_decoy_flash_id == zid) and _decoy_flash_t > 0.0

		if is_hov and not is_found:
			canvas.draw_rect(zr, Color(1.0, 0.88, 0.40, 0.42))
			canvas.draw_rect(zr, Color("#D9A441"), false, 1.6)
		elif is_hint:
			var pulse: float = 0.28 + abs(sin(_elapsed * 7.0)) * 0.35
			canvas.draw_rect(zr, Color(1.0, 0.84, 0.27, pulse))
			canvas.draw_rect(zr, Color("#F5B841"), false, 2.2)
		if is_decoy_bad:
			canvas.draw_rect(zr, Color(0.86, 0.15, 0.15, _decoy_flash_t * 0.7))
		if is_found:
			canvas.draw_rect(zr, Color(0.79, 0.23, 0.23, 0.14))

		var kind: String = str(z["kind"])
		if kind == "heading":
			canvas.draw_string(font_s, Vector2(zr.position.x + 4, zr.position.y + 16), str(z["heading"]), HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color("#24140B"))
			canvas.draw_string(font_m, Vector2(zr.position.x + 4, zr.position.y + 32), str(z["sub"]), HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#7A2E1B"))
		elif kind == "box":
			canvas.draw_rect(zr, Color("#FDECEC"))
			canvas.draw_rect(zr, Color("#A81C1C"), false, 2.0)
			canvas.draw_string(font_m, Vector2(zr.position.x, zr.position.y + 20), "MATERAI 10000", HORIZONTAL_ALIGNMENT_CENTER, zr.size.x, 11, Color("#8C1D1D"))
			canvas.draw_string(font_m, Vector2(zr.position.x, zr.position.y + 38), "(TH. 1995)", HORIZONTAL_ALIGNMENT_CENTER, zr.size.x, 11, Color("#8C1D1D"))
		elif kind == "sign":
			canvas.draw_string(font_s, Vector2(zr.position.x + 8, zr.position.y + 15), str(z["label"]), HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#6B4E37"))
			canvas.draw_string(font_s, Vector2(zr.position.x + 20, zr.position.y + 42), str(z["val"]), HORIZONTAL_ALIGNMENT_LEFT, -1, 17, Color("#3B1E1E"))
		else:
			canvas.draw_string(font_s, Vector2(zr.position.x + 4, zr.position.y + 20), str(z["label"]), HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#6B4E37"))
			canvas.draw_string(font_m, Vector2(zr.position.x + 102, zr.position.y + 20), str(z["val"]), HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#24140B"))

		if is_found:
			var sc: Vector2 = Vector2(zr.end.x - 42, zr.get_center().y)
			var sr: Rect2 = Rect2(sc.x - 32, sc.y - 11, 64, 22)
			canvas.draw_rect(sr, Color(0.73, 0.11, 0.11, 0.92))
			canvas.draw_rect(sr.grow(-2), Color("#FECACA"), false, 1.8)
			canvas.draw_string(font_m, Vector2(sr.position.x, sc.y + 4), "PALSU!", HORIZONTAL_ALIGNMENT_CENTER, 64, 11, Color("#FFF5F5"))

func _draw_physical_stamp(canvas: Node2D) -> void:
	var lift_y: float = 0.0
	var alpha: float = 1.0
	if _stamp_phase < 0.25:
		lift_y = -44.0 + (_stamp_phase / 0.25) * 8.0
	elif _stamp_phase < 0.58:
		lift_y = 0.0 if _stamp_valid else -12.0
	else:
		var p: float = (_stamp_phase - 0.58) / 0.42
		lift_y = -p * 52.0
		alpha = 1.0 - p
	var sx: float = round(_stamp_pos.x)
	var sy: float = round(_stamp_pos.y + lift_y)
	canvas.draw_rect(Rect2(sx - 10, sy - 48, 20, 20), Color(0.66, 0.43, 0.24, alpha))
	canvas.draw_rect(Rect2(sx - 4, sy - 28, 8, 14), Color(0.48, 0.29, 0.16, alpha))
	canvas.draw_rect(Rect2(sx - 24, sy - 14, 48, 10), Color(0.42, 0.25, 0.14, alpha))
	canvas.draw_rect(Rect2(sx - 24, sy - 4, 48, 4), Color(0.79, 0.23, 0.23, alpha))

func _draw_magnifier(canvas: Node2D, pt: Vector2) -> void:
	var ix: float = round(pt.x)
	var iy: float = round(pt.y)
	canvas.draw_line(Vector2(ix + 16, iy + 16), Vector2(ix + 34, iy + 34), MinigameVisualKit.OUTLINE_PRIMARY, 10.0)
	canvas.draw_line(Vector2(ix + 16, iy + 16), Vector2(ix + 34, iy + 34), Color("#8C5128"), 6.0)
	canvas.draw_circle(Vector2(ix, iy), 22.0, Color(1.0, 0.97, 0.84, 0.16))
	canvas.draw_arc(Vector2(ix, iy), 22.0, 0.0, TAU, 24, MinigameVisualKit.OUTLINE_PRIMARY, 6.0)
	canvas.draw_arc(Vector2(ix, iy), 22.0, 0.0, TAU, 24, Color("#E6B245"), 3.0)
	canvas.draw_rect(Rect2(ix - 12, iy - 12, 6, 3), Color(1.0, 1.0, 1.0, 0.72))
