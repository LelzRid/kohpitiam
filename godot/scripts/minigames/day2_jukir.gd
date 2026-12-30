class_name MgDay2Jukir
extends MinigameShared.BaseMinigame
## HARI 2: SERBUAN ROMPI ORANYE — 3×3 Street Parking Canvas, 3-Tone Vehicles,
## Animated Pop-Up Jukir vs Engkong/Ojol, Bonk Smear, Exhaust Puffs & Combo Meter!

const STAGE_W: float = 820.0
const STAGE_H: float = 430.0

const VEH_PALETTES: Array = [
	{"hi": Color("#7DD3FC"), "mid": Color("#38BDF8"), "lo": Color("#1D6A96")},
	{"hi": Color("#FDE08D"), "mid": Color("#E6A938"), "lo": Color("#9A6316")},
	{"hi": Color("#D8B4FE"), "mid": Color("#9B6BD1"), "lo": Color("#5B348A")},
	{"hi": Color("#FCA5A5"), "mid": Color("#D44C4C"), "lo": Color("#842222")},
	{"hi": Color("#86EFAC"), "mid": Color("#2E8B6A"), "lo": Color("#1A523E")},
	{"hi": Color("#CBD5E1"), "mid": Color("#6E7F94"), "lo": Color("#3B4859")},
	{"hi": Color("#F9A8D4"), "mid": Color("#C94B82"), "lo": Color("#7E244D")},
	{"hi": Color("#FEF08A"), "mid": Color("#D4A024"), "lo": Color("#855D0D")},
	{"hi": Color("#99F6E4"), "mid": Color("#2BA393"), "lo": Color("#176258")},
]

var spots: Array = []
var score: int = 0
var target: int = 8
var _cfg: Dictionary = {}
var _elapsed: float = 0.0
var _spawn_timer: float = 0.25
var _exhaust_puffs: Array = []
var _stage_rig: MinigameVisualKit.NativeStageRig = null
var _score_lbl: Label = null
var _msg_lbl: Label = null

func get_stage_rig() -> MinigameVisualKit.NativeStageRig:
	return _stage_rig

func _ready() -> void:
	_cfg = BalanceConfig.MINIGAME_BALANCE["day2_jukir"]
	target = int(_cfg.get("target_hits", 8))
	setup_shell(
		"day2_jukir",
		"HARI 2 — TEPOK JUKIR PUNGLI ROMPI ORANYE!",
		"Tepok %d Jukir Rompi Oranye yang mengintip di balik kendaraan (klik atau tombol [1–9])! Jangan tepok Engkong / Ojol (-%d)!" % [target, int(_cfg.get("citizen_score_penalty", 1))],
		float(_cfg.get("duration_sec", 24.0)),
		float(_cfg.get("urgent_sec", 6.0)),
		"gold"
	)

	spots.clear()
	for r in range(3):
		for c in range(3):
			var idx: int = r * 3 + c
			spots.append({
				"idx": idx,
				"pos": Vector2(164.0 + float(c) * 246.0, 146.0 + float(r) * 120.0),
				"veh_type": "scooter" if idx % 2 == 0 else "car",
				"pal": VEH_PALETTES[idx],
				"entity": {},
			})

	var stage_card: PanelContainer = ThemeBuilder.make_card(Color("#1A110C"), ThemeBuilder.BRASS, 6)
	stage_card.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_stage_rig = MinigameVisualKit.NativeStageRig.new(Vector2(STAGE_W, STAGE_H), true, "gold")
	_stage_rig.custom_minimum_size = Vector2(760, 380)
	_stage_rig.stage_draw.connect(_draw_stage)
	_stage_rig.overlay_draw.connect(_draw_fx_overlay)
	_stage_rig.gui_input.connect(_on_stage_input)
	fx.attach_rig(_stage_rig)
	stage_card.add_child(_stage_rig)
	main_vb.add_child(stage_card)

	var foot: HBoxContainer = HBoxContainer.new()
	foot.add_theme_constant_override("separation", 10)
	foot.add_child(ThemeBuilder.make_portrait("awen", Vector2(36, 36)))
	_msg_lbl = ThemeBuilder.make_label("Awasi 9 petak parkiran! Tepok rompi oranye, lindungi Engkong & Ojol!", 12, ThemeBuilder.TEXT_LIGHT, true)
	_msg_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	foot.add_child(_msg_lbl)
	_score_lbl = ThemeBuilder.make_mono_label("TEPOKAN: 0 / %d" % target, 13, ThemeBuilder.GOLD_BRIGHT)
	foot.add_child(_score_lbl)
	main_vb.add_child(foot)

func whack_spot(idx: int, instant_finish: bool = false) -> bool:
	if not active or idx < 0 or idx >= spots.size():
		return false
	var sp: Dictionary = spots[idx]
	var ent: Dictionary = sp["entity"]
	if ent.is_empty() or str(ent.get("state", "")) != "up":
		return false
	var pos: Vector2 = sp["pos"] as Vector2
	var head_pos: Vector2 = Vector2(pos.x, pos.y - 16.0 - float(ent["pop"]) * 46.0)

	if str(ent["kind"]) == "jukir":
		ent["state"] = "hit"
		ent["hit_anim"] = 0.58
		score += 1
		add_combo(1)
		if _score_lbl != null:
			_score_lbl.text = "TEPOKAN: %d / %d" % [score, target]
		var big_hit: bool = combo >= 3 or score >= target
		SoundFX.mg_whoosh(1)
		SoundFX.hit()
		if big_hit:
			fx.trigger_impact_frame(0.065)
		fx.trigger_hitstop(68.0 if big_hit else 50.0)
		fx.trigger_shake(10.0 if big_hit else 7.0, 4.0, 0.20)
		fx.trigger_zoom_punch(0.055 if big_hit else 0.025)
		fx.trigger_flash(Color("#FFD166"), 0.09)
		fx.trigger_squash("veh_%d" % idx, 1.16, 0.86, 0.22)
		fx.spawn_smear(head_pos, -0.35, "bonk", Color("#FFD166"), 0.22)
		fx.spawn_particles(head_pos, "spark", 15)
		fx.spawn_particles(head_pos, "paper", 8)
		fx.spawn_float(head_pos + Vector2(0, -16), ("PLAK! x%d" % combo) if combo >= 3 else "PLAK!", Color("#FFD166"), 15)
		if _msg_lbl != null:
			_msg_lbl.text = "TELAK! Jukir pungli kocar-kacir! (%d/%d)" % [score, target]
		if score >= target:
			SoundFX.mg_success(2)
			finish_game(true, {}, "PARKIRAN BERSIH DARI PUNGLI!", "Pelanggan bebas parkir aman di depan Hok Seng!", instant_finish)
	else:
		ent["state"] = "hit"
		ent["hit_anim"] = 0.48
		var pen: int = int(_cfg.get("citizen_score_penalty", 1))
		score = maxi(0, score - pen)
		reset_combo()
		if _score_lbl != null:
			_score_lbl.text = "TEPOKAN: %d / %d" % [score, target]
		SoundFX.mg_buzz()
		fx.trigger_shake(9.0, 2.0, 0.22)
		fx.trigger_zoom_punch(0.02, -0.025)
		fx.trigger_flash(Color("#EF4444"), 0.16)
		fx.trigger_squash("veh_%d" % idx, 0.90, 1.12, 0.20)
		fx.spawn_smear(head_pos, 0.35, "bonk", Color("#EF4444"), 0.22)
		fx.spawn_particles(head_pos, "bad", 12)
		fx.spawn_float(head_pos + Vector2(0, -16), "MAAF PAK! -%d" % pen, Color("#FFB0B0"), 14)
		if _msg_lbl != null:
			_msg_lbl.text = "Aduh, itu warga/pelanggan setia! Fokus ke rompi oranye!"
	return true

func _to_logical(local_pos: Vector2) -> Vector2:
	if _stage_rig == null:
		return local_pos
	return _stage_rig.to_logical(local_pos)

func _on_stage_input(ev: InputEvent) -> void:
	if not active:
		return
	if ev is InputEventMouseButton and (ev as InputEventMouseButton).pressed and (ev as InputEventMouseButton).button_index == MOUSE_BUTTON_LEFT:
		var p: Vector2 = _to_logical((ev as InputEventMouseButton).position)
		for sp in spots:
			var ent: Dictionary = sp["entity"]
			if ent.is_empty() or str(ent.get("state", "")) != "up":
				continue
			var spos: Vector2 = sp["pos"] as Vector2
			var head_p: Vector2 = Vector2(spos.x, spos.y - 16.0 - float(ent["pop"]) * 46.0)
			if p.distance_to(head_p) < 62.0:
				whack_spot(int(sp["idx"]))
				return
		SoundFX.mg_whoosh(-1)
		fx.spawn_particles(p, "dust", 5)

func _unhandled_input(event: InputEvent) -> void:
	if not active or not visible:
		return
	if event is InputEventKey and (event as InputEventKey).pressed and not (event as InputEventKey).echo:
		var kc: Key = (event as InputEventKey).keycode
		if kc >= KEY_1 and kc <= KEY_9:
			whack_spot(int(kc) - int(KEY_1))
			get_viewport().set_input_as_handled()

func _on_game_tick(sim_dt: float, raw_dt: float) -> void:
	_elapsed += sim_dt
	_spawn_timer -= sim_dt
	if _spawn_timer <= 0.0 and active:
		_spawn_timer = float(_cfg.get("spawn_interval_sec", 0.65))
		var empty: Array = []
		for sp in spots:
			if (sp["entity"] as Dictionary).is_empty():
				empty.append(sp)
		if not empty.is_empty():
			var pick: Dictionary = empty[randi() % empty.size()]
			var is_jukir: bool = randf() < float(_cfg.get("jukir_chance", 0.72))
			pick["entity"] = {
				"kind": "jukir" if is_jukir else "citizen",
				"citizen_id": "engkong" if randf() < 0.5 else "ojol",
				"pop": 0.0,
				"state": "up",
				"timer": float(_cfg.get("jukir_stay_sec", 1.35)) if is_jukir else float(_cfg.get("citizen_stay_sec", 1.15)),
				"hit_anim": 0.0,
			}

	for sp in spots:
		var ent: Dictionary = sp["entity"]
		if not ent.is_empty():
			var st: String = str(ent["state"])
			if st == "up":
				ent["pop"] = minf(1.0, float(ent["pop"]) + sim_dt * 7.8)
				ent["timer"] = float(ent["timer"]) - sim_dt
				if float(ent["timer"]) <= 0.0:
					ent["state"] = "down"
			elif st == "down":
				ent["pop"] = maxf(0.0, float(ent["pop"]) - sim_dt * 7.8)
				if float(ent["pop"]) <= 0.0:
					sp["entity"] = {}
			elif st == "hit":
				ent["hit_anim"] = float(ent["hit_anim"]) - raw_dt
				if float(ent["hit_anim"]) <= 0.0:
					sp["entity"] = {}
		if str(sp["veh_type"]) == "scooter" and randf() < sim_dt * 1.8:
			var vp: Vector2 = sp["pos"] as Vector2
			_exhaust_puffs.append({"pos": vp + Vector2(28.0, 18.0), "life": 0.7})

	for i in range(_exhaust_puffs.size() - 1, -1, -1):
		var pf: Dictionary = _exhaust_puffs[i]
		pf["life"] = float(pf["life"]) - raw_dt
		var pp: Vector2 = pf["pos"] as Vector2
		pp.y -= 14.0 * raw_dt
		pf["pos"] = pp
		if float(pf["life"]) <= 0.0:
			_exhaust_puffs.remove_at(i)

	if _stage_rig != null:
		var ratio: float = clampf(time_left / maxf(1.0, max_duration), 0.0, 1.0)
		var is_urg: bool = time_left <= 6.0 and time_left > 0.0
		_stage_rig.sync_from_feel(fx, raw_dt, ratio, is_urg, "%.1fs" % time_left)

func _on_time_expired() -> void:
	finish_game(false, {}, "JUKIR PUNGLI MASIH BERCOKOL!", "Baru %d/%d jukir yang berhasil diusir." % [score, target])

func _draw_fx_overlay(canvas: Node2D) -> void:
	fx.render(canvas, STAGE_W, STAGE_H, true)
	if combo >= 2:
		MinigameVisualKit.draw_diegetic_combo_meter(canvas, Vector2(STAGE_W - 82, 24), combo)

func _draw_stage(canvas: Node2D) -> void:
	var mono: Font = ThemeBuilder.get_font_mono(700)
	var t: float = _elapsed

	# Background: Shophouse Facade Strip + Curb + Wet Dawn Asphalt Parking Lot
	canvas.draw_rect(Rect2(0, 0, STAGE_W, 62), Color("#3B2822"))
	canvas.draw_rect(Rect2(0, 0, STAGE_W, 18), Color("#B84A32"))
	canvas.draw_rect(Rect2(0, 18, STAGE_W, 38), Color("#E8D5AE"))
	for wx in range(40, int(STAGE_W) - 40, 116):
		canvas.draw_rect(Rect2(wx, 22, 64, 30), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(wx + 3, 25, 58, 24), Color("#FFCA5C"))
		canvas.draw_rect(Rect2(wx - 4, 22, 5, 30), Color("#246E54"))
		canvas.draw_rect(Rect2(wx + 63, 22, 5, 30), Color("#246E54"))
	canvas.draw_rect(Rect2(0, 56, STAGE_W, 16), Color("#7A6B62"))
	canvas.draw_rect(Rect2(0, 70, STAGE_W, 4), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(0, 74, STAGE_W, STAGE_H - 74), Color("#2D2534"))

	# Chalk parking bay dividers
	for ly in [186.0, 306.0]:
		for lx in range(36, int(STAGE_W) - 44, 28):
			canvas.draw_rect(Rect2(lx, ly, 16, 4), Color(0.96, 0.91, 0.80, 0.34))
	for lx2 in [286.0, 532.0]:
		for ly2 in range(96, int(STAGE_H) - 20, 22):
			canvas.draw_rect(Rect2(lx2, ly2, 3, 12), Color(0.96, 0.91, 0.80, 0.34))

	# Draw 3x3 Spots: Peeking Entity behind 3-Tone Vehicle
	for sp in spots:
		var ent: Dictionary = sp["entity"]
		if not ent.is_empty():
			_draw_peeking_char(canvas, sp, ent, t, mono)
		_draw_vehicle_3tone(canvas, sp, t, mono)

	# Exhaust Puffs
	for pf in _exhaust_puffs:
		var pp: Vector2 = pf["pos"] as Vector2
		canvas.draw_rect(Rect2(pp.x, pp.y, 4, 4), Color(0.85, 0.83, 0.80, clampf(float(pf["life"]) * 0.5, 0.0, 0.45)))

func _draw_peeking_char(canvas: Node2D, sp: Dictionary, ent: Dictionary, t: float, mono: Font) -> void:
	var pos: Vector2 = sp["pos"] as Vector2
	var is_hit: bool = str(ent["state"]) == "hit"
	var is_jukir: bool = str(ent["kind"]) == "jukir"
	var recoil_x: float = sin(float(ent["hit_anim"]) * 42.0) * 8.0 if is_hit else 0.0
	var pop_v: float = float(ent["pop"])
	var epop: float = sin(minf(1.0, pop_v) * PI * 0.5) if str(ent["state"]) == "up" else pop_v
	var cy: float = pos.y - 6.0 - epop * 42.0 + (10.0 if is_hit else 0.0)
	var cx: float = pos.x + recoil_x

	# 3-Tone Pixel Character Body
	canvas.draw_rect(Rect2(cx - 20, cy - 2, 40, 32), MinigameVisualKit.OUTLINE_PRIMARY)
	if is_jukir:
		canvas.draw_rect(Rect2(cx - 18, cy, 36, 28), Color("#D9531E"))
		canvas.draw_rect(Rect2(cx - 16, cy + 1, 32, 8), Color("#FF7E2E"))
		var stripe_c: Color = Color("#FFF9C4") if sin(t * 10.0 + float(sp["idx"])) > 0.0 else Color("#FFD166")
		canvas.draw_rect(Rect2(cx - 18, cy + 12, 36, 4), stripe_c)
		canvas.draw_rect(Rect2(cx - 12, cy, 4, 28), stripe_c)
		canvas.draw_rect(Rect2(cx + 8, cy, 4, 28), stripe_c)
	elif str(ent.get("citizen_id", "")) == "ojol":
		canvas.draw_rect(Rect2(cx - 18, cy, 36, 28), Color("#1E7A45"))
		canvas.draw_rect(Rect2(cx - 16, cy + 1, 32, 7), Color("#38B86A"))
		canvas.draw_rect(Rect2(cx - 2, cy, 4, 28), MinigameVisualKit.OUTLINE_PRIMARY)
	else:
		canvas.draw_rect(Rect2(cx - 18, cy, 36, 28), Color("#E8D5AE"))
		canvas.draw_rect(Rect2(cx - 14, cy + 6, 8, 4), Color("#A86E3E"))
		canvas.draw_rect(Rect2(cx + 4, cy + 14, 10, 4), Color("#A86E3E"))

	# Head
	canvas.draw_rect(Rect2(cx - 15, cy - 30, 30, 30), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(cx - 13, cy - 10, 26, 8), Color("#D9A179"))
	canvas.draw_rect(Rect2(cx - 13, cy - 26, 26, 18), Color("#F2C6A0"))
	canvas.draw_rect(Rect2(cx - 11, cy - 25, 20, 5), Color("#FBE0C4"))

	# Headgear
	if is_jukir:
		canvas.draw_rect(Rect2(cx - 17, cy - 34, 36, 11), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(cx - 15, cy - 32, 30, 7), Color("#C93B3B"))
		canvas.draw_rect(Rect2(cx + 6, cy - 26, 14, 4), Color("#FF7E2E"))
		canvas.draw_rect(Rect2(cx + 4, cy - 9, 10, 5), Color("#FFD166")) # Whistle
	elif str(ent.get("citizen_id", "")) == "ojol":
		canvas.draw_rect(Rect2(cx - 17, cy - 35, 34, 16), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(cx - 15, cy - 33, 30, 12), Color("#248F52"))
		canvas.draw_rect(Rect2(cx - 12, cy - 31, 20, 4), Color("#52D68A"))
		canvas.draw_rect(Rect2(cx - 12, cy - 23, 24, 5), Color("#1D1D2E"))
	else:
		canvas.draw_rect(Rect2(cx - 14, cy - 31, 28, 8), Color("#D8DEE3"))
		canvas.draw_rect(Rect2(cx - 11, cy - 18, 9, 6), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(cx + 2, cy - 18, 9, 6), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(cx - 9, cy - 17, 5, 4), Color("#BAE6FD"))
		canvas.draw_rect(Rect2(cx + 4, cy - 17, 5, 4), Color("#BAE6FD"))
		canvas.draw_rect(Rect2(cx - 7, cy - 9, 14, 4), Color("#E5E7EB"))

	# Eyes
	if is_hit:
		canvas.draw_rect(Rect2(cx - 8, cy - 18, 5, 2), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(cx + 3, cy - 18, 5, 2), MinigameVisualKit.OUTLINE_PRIMARY)
		MinigameVisualKit.draw_orbiting_stars(canvas, Vector2(cx, cy - 34), 22.0, 7.0, t, 3)
	else:
		canvas.draw_rect(Rect2(cx - 7, cy - 18, 3, 4), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(cx + 4, cy - 18, 3, 4), MinigameVisualKit.OUTLINE_PRIMARY)

	# Role Nameplate Tag
	var tag_r: Rect2 = Rect2(cx - 28, cy - 48, 56, 14)
	canvas.draw_rect(tag_r, Color("#C93B3B") if is_jukir else Color("#1E6B52"))
	canvas.draw_rect(tag_r, Color("#FFD166") if is_jukir else Color("#8BF5CB"), false, 1.4)
	var tag_s: String = "PUNGLI!" if is_jukir else "WARGA"
	var tw: float = mono.get_string_size(tag_s, HORIZONTAL_ALIGNMENT_LEFT, -1, 9).x
	canvas.draw_string(mono, Vector2(cx - tw * 0.5, cy - 38), tag_s, HORIZONTAL_ALIGNMENT_LEFT, -1, 9, Color("#FFFDF5"))

func _draw_vehicle_3tone(canvas: Node2D, sp: Dictionary, _t: float, mono: Font) -> void:
	var pos: Vector2 = sp["pos"] as Vector2
	var pal: Dictionary = sp["pal"]
	var sq: Vector2 = fx.sample_squash("veh_%d" % int(sp["idx"]))
	var cx: float = pos.x
	var cy: float = pos.y + (1.0 - sq.y) * 14.0

	if str(sp["veh_type"]) == "car":
		canvas.draw_rect(Rect2(cx - 56, cy - 4, 112, 32), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(cx - 38, cy - 22, 76, 22), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(cx - 54, cy + 12, 108, 14), pal["lo"] as Color)
		canvas.draw_rect(Rect2(cx - 54, cy - 2, 108, 16), pal["mid"] as Color)
		canvas.draw_rect(Rect2(cx - 52, cy - 1, 104, 4), pal["hi"] as Color)
		canvas.draw_rect(Rect2(cx - 36, cy - 20, 72, 18), pal["mid"] as Color)
		canvas.draw_rect(Rect2(cx - 34, cy - 19, 68, 5), pal["hi"] as Color)
		canvas.draw_rect(Rect2(cx - 29, cy - 15, 58, 12), Color("#7FB9DB"))
		canvas.draw_rect(Rect2(cx - 27, cy - 14, 18, 4), Color("#DDF4FF"))
		canvas.draw_rect(Rect2(cx - 16, cy + 12, 32, 10), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(cx - 12, cy + 14, 24, 6), Color("#FFF9EB"))
		canvas.draw_rect(Rect2(cx - 48, cy + 8, 14, 8), Color("#FFE08A"))
		canvas.draw_rect(Rect2(cx + 34, cy + 8, 14, 8), Color("#FFE08A"))
		canvas.draw_rect(Rect2(cx - 48, cy + 24, 16, 6), Color("#1D1D2E"))
		canvas.draw_rect(Rect2(cx + 32, cy + 24, 16, 6), Color("#1D1D2E"))
	else:
		canvas.draw_rect(Rect2(cx - 34, cy - 10, 68, 36), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(cx - 32, cy + 10, 64, 14), pal["lo"] as Color)
		canvas.draw_rect(Rect2(cx - 32, cy - 8, 64, 20), pal["mid"] as Color)
		canvas.draw_rect(Rect2(cx - 28, cy - 6, 56, 5), pal["hi"] as Color)
		canvas.draw_rect(Rect2(cx - 8, cy + 18, 16, 12), Color("#1D1D2E"))
		canvas.draw_rect(Rect2(cx - 40, cy - 17, 80, 8), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(cx - 38, cy - 15, 76, 4), Color("#53464E"))
		canvas.draw_rect(Rect2(cx - 32, cy - 26, 10, 6), Color("#CBD5E1"))
		canvas.draw_rect(Rect2(cx + 22, cy - 26, 10, 6), Color("#CBD5E1"))
		canvas.draw_circle(Vector2(cx, cy - 13), 10.0, MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_circle(Vector2(cx, cy - 13), 7.0, Color("#FFE680"))

	var bx: float = cx + (38.0 if str(sp["veh_type"]) == "car" else 20.0)
	canvas.draw_rect(Rect2(bx, cy + 14, 16, 14), Color(0.10, 0.065, 0.055, 0.80))
	canvas.draw_string(mono, Vector2(bx + 5, cy + 25), str(int(sp["idx"]) + 1), HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#FAD4A6"))
