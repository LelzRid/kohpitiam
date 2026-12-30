class_name MgDay4Traffic
extends MinigameShared.BaseMinigame
## HARI 4: EKSPEDISI LOGISTIK SUBUH — Authentic 5×5 Road-Tile Rotation Puzzle,
## Breakable Traffic Jam Barricades, BFS Emerald Route, Right-Side Kopitiam Diorama & Pickup Glide!

const STAGE_W: float = 820.0
const STAGE_H: float = 430.0
const BOARD_X: float = 24.0
const BOARD_Y: float = 22.0
const TILE_W: float = 98.0
const TILE_H: float = 76.0
const TILE_GAP: float = 3.0
const DIORAMA_X: float = 544.0
const DIORAMA_Y: float = 22.0
const DIORAMA_W: float = 256.0
const DIORAMA_H: float = 386.0
const TRAFFIC_LIGHT_RECT: Rect2 = Rect2(DIORAMA_X + 18.0, DIORAMA_Y + 94.0, 34.0, 82.0)

const BASE_OPEN: Dictionary = {
	"straight": [0, 1, 0, 1],
	"corner": [0, 1, 1, 0],
	"tee": [0, 1, 1, 1],
	"cross": [1, 1, 1, 1],
	"block": [0, 0, 0, 0],
}

const SOLUTION_PATH: Array = [
	[0, 1, 1], [1, 1, 3], [1, 2, 1], [2, 2, 3], [2, 3, 1], [3, 3, 3], [3, 4, 1],
]

var grid_data: Array = [] # 5x5 Array of tile dicts
var cursor: Vector2i = Vector2i(0, 1)
var solved_route: Array = []
var solved_anim_p: float = 0.0
var prev_connected_count: int = 1

var _elapsed: float = 0.0
var _hover_tile: Vector2i = Vector2i(-1, -1)
var _hover_light: bool = false
var _street_cars: Array = []
var _exhaust_puffs: Array = []
var _shop_steam: Array = []
var _happy_customers: Array = []
var _stage_rig: MinigameVisualKit.NativeStageRig = null
var _pickup_light: PointLight2D = null
var _car_lights: Array = []
var _shop_light: PointLight2D = null
var _traffic_light: PointLight2D = null
var _gps_lbl: Label = null
var _status_lbl: Label = null

func get_stage_rig() -> MinigameVisualKit.NativeStageRig:
	return _stage_rig

func _ready() -> void:
	var cfg: Dictionary = BalanceConfig.MINIGAME_BALANCE["day4_traffic"]
	setup_shell(
		"day4_traffic",
		"HARI 4 — SAMBUNG GANG TIKUS PIKAP PASOKAN SUBUH!",
		"Klik barikade macet lalu putar ubin aspal 90° [KLIK / WASD + SPASI] sampai jalur hijau menyambung ke Kedai Hok Seng! [H] / Rambu = Bantu.",
		float(cfg.get("duration_sec", 60.0)),
		float(cfg.get("urgent_sec", 8.0)),
		"cyan"
	)

	grid_data = [
		[_mk("corner", 0, true, false, true, false), _mk("corner", 0), _mk("straight", 1), _mk("block", 0, true), _mk("corner", 1)],
		[_mk("corner", 2), _mk("corner", 1), _mk("corner", 3), _mk("straight", 0, false, true), _mk("straight", 1)],
		[_mk("block", 0, true), _mk("straight", 1), _mk("corner", 2, false, true), _mk("corner", 0), _mk("corner", 3)],
		[_mk("straight", 0), _mk("corner", 0), _mk("straight", 0), _mk("corner", 3), _mk("corner", 0)],
		[_mk("corner", 1), _mk("straight", 0), _mk("block", 0, true), _mk("straight", 0), _mk("corner", 2, true, false, false, true)],
	]

	_street_cars = [
		{"x": DIORAMA_X + 46.0, "y": DIORAMA_Y + 266.0, "col": Color("#C84B31"), "hi": Color("#E8745B"), "sh": Color("#872C1A"), "spd": 26.0, "dir": 1.0},
		{"x": DIORAMA_X + 188.0, "y": DIORAMA_Y + 292.0, "col": Color("#2E8B6A"), "hi": Color("#52B788"), "sh": Color("#1C5943"), "spd": 22.0, "dir": -1.0},
	]

	# Main Interactive Stage Canvas (NativeStageRig + Wet Dawn Asphalt PointLight2D Headlights)
	var stage_card: PanelContainer = ThemeBuilder.make_card(Color("#1A110C"), ThemeBuilder.BRASS, 4)
	stage_card.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_stage_rig = MinigameVisualKit.NativeStageRig.new(Vector2(STAGE_W, STAGE_H), true, "cyan")
	_stage_rig.custom_minimum_size = Vector2(780, 382)
	if _stage_rig.diegetic_timer != null:
		_stage_rig.diegetic_timer.set_anchors_preset(Control.PRESET_TOP_LEFT)
		_stage_rig.diegetic_timer.offset_left = DIORAMA_X + 10.0
		_stage_rig.diegetic_timer.offset_top = DIORAMA_Y + 8.0
		_stage_rig.diegetic_timer.offset_right = DIORAMA_X + 168.0
		_stage_rig.diegetic_timer.offset_bottom = DIORAMA_Y + 24.0
	_stage_rig.set_ambient_modulate(Color("#B6C2DC"))
	_pickup_light = _stage_rig.add_point_light("PickupHeadlight", tile_center(0, 0) + Vector2(18, 0), Color("#FFE28A"), 1.35, 2.25, "cone")
	_car_lights.clear()
	for ci in range(_street_cars.size()):
		var car_d: Dictionary = _street_cars[ci] as Dictionary
		var pl: PointLight2D = _stage_rig.add_point_light(
			"StreetCarHeadlight%d" % ci,
			Vector2(float(car_d["x"]), float(car_d["y"])),
			Color("#FFE89C"),
			1.10,
			1.55,
			"cone"
		)
		pl.rotation = 0.0 if float(car_d["dir"]) > 0.0 else PI
		_car_lights.append(pl)
	_shop_light = _stage_rig.add_point_light("ShopWarmGlow", Vector2(DIORAMA_X + 180.0, DIORAMA_Y + 216.0), Color("#FFBE55"), 1.05, 2.5, "radial")
	_traffic_light = _stage_rig.add_point_light("TrafficLightGlow", TRAFFIC_LIGHT_RECT.get_center(), Color("#E85D5D"), 0.85, 1.25, "radial")

	_stage_rig.stage_draw.connect(_draw_stage)
	_stage_rig.overlay_draw.connect(_draw_fx_overlay)
	_stage_rig.gui_input.connect(_on_stage_input)
	_stage_rig.mouse_exited.connect(func():
		_hover_tile = Vector2i(-1, -1)
		_hover_light = false
	)
	fx.attach_rig(_stage_rig)
	stage_card.add_child(_stage_rig)
	main_vb.add_child(stage_card)

	# Bottom Footer Bar + Hint Button
	var foot: HBoxContainer = HBoxContainer.new()
	foot.add_theme_constant_override("separation", 10)
	foot.add_child(ThemeBuilder.make_portrait("ojol", Vector2(36, 36)))
	_status_lbl = ThemeBuilder.make_label("Klik barikade macet lalu putar ubin aspal sampai jalur hijau menyambung ke Kedai Hok Seng!", 11, ThemeBuilder.TEXT_LIGHT, true)
	_status_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	foot.add_child(_status_lbl)

	_gps_lbl = ThemeBuilder.make_mono_label("RUTE: 1 • MACET: 2", 11, ThemeBuilder.GOLD_BRIGHT)
	foot.add_child(_gps_lbl)

	var hint_btn: Button = Button.new()
	hint_btn.text = "Bantuan Rute [H]"
	hint_btn.icon = PixelAtlas.get_icon("compass")
	ThemeBuilder.style_button(hint_btn, "gold")
	hint_btn.pressed.connect(func(): apply_hint_step())
	foot.add_child(hint_btn)
	main_vb.add_child(foot)

	_sync_hud_and_check_win(Vector2i(-1, -1), false)

func _mk(t_type: String, rot: int, fixed: bool = false, jammed: bool = false, is_start: bool = false, is_end: bool = false) -> Dictionary:
	return {
		"type": t_type,
		"rot": rot,
		"fixed": fixed,
		"jammed": jammed,
		"is_start": is_start,
		"is_end": is_end,
		"flash_t": 0.0,
	}

func get_openings(tile: Dictionary) -> Array:
	if bool(tile.get("jammed", false)) or str(tile.get("type", "block")) == "block":
		return [0, 0, 0, 0]
	var b: Array = BASE_OPEN.get(str(tile["type"]), [0, 0, 0, 0])
	var r: int = ((int(tile["rot"]) % 4) + 4) % 4
	return [int(b[(4 - r) % 4]), int(b[(5 - r) % 4]), int(b[(6 - r) % 4]), int(b[(7 - r) % 4])]

func find_connected() -> Dictionary:
	var visited: Dictionary = {"0,0": true}
	var parent: Dictionary = {}
	var queue: Array = [Vector2i(0, 0)]
	var dirs: Array = [
		[-1, 0, 0, 2], # N
		[0, 1, 1, 3],  # E
		[1, 0, 2, 0],  # S
		[0, -1, 3, 1], # W
	]
	while not queue.is_empty():
		var cur: Vector2i = queue.pop_front() as Vector2i
		var op: Array = get_openings(grid_data[cur.x][cur.y])
		for d in dirs:
			var nr: int = cur.x + int(d[0])
			var nc: int = cur.y + int(d[1])
			if nr < 0 or nr >= 5 or nc < 0 or nc >= 5:
				continue
			var key: String = "%d,%d" % [nr, nc]
			if visited.has(key):
				continue
			var nop: Array = get_openings(grid_data[nr][nc])
			if int(op[int(d[2])]) == 1 and int(nop[int(d[3])]) == 1:
				visited[key] = true
				parent[key] = "%d,%d" % [cur.x, cur.y]
				queue.append(Vector2i(nr, nc))

	var route: Array = []
	if visited.has("4,4"):
		var cur_k: String = "4,4"
		while not cur_k.is_empty():
			var parts: PackedStringArray = cur_k.split(",")
			route.push_front(Vector2i(int(parts[0]), int(parts[1])))
			cur_k = str(parent.get(cur_k, ""))
	return {"visited": visited, "route": route}

func get_jams_left() -> int:
	var cnt: int = 0
	for r in range(5):
		for c in range(5):
			if bool(grid_data[r][c]["jammed"]):
				cnt += 1
	return cnt

func tile_rect(r: int, c: int) -> Rect2:
	return Rect2(
		BOARD_X + float(c) * (TILE_W + TILE_GAP),
		BOARD_Y + float(r) * (TILE_H + TILE_GAP),
		TILE_W,
		TILE_H
	)

func tile_center(r: int, c: int) -> Vector2:
	return tile_rect(r, c).get_center()

func act_on_tile(r: int, c: int, instant_finish: bool = false) -> bool:
	if not active or r < 0 or r >= 5 or c < 0 or c >= 5:
		return false
	cursor = Vector2i(r, c)
	var tile: Dictionary = grid_data[r][c]
	var pt: Vector2 = tile_center(r, c)

	if bool(tile["fixed"]):
		reset_combo()
		SoundFX.mg_buzz()
		fx.trigger_shake(6.0, 0.0, 0.16)
		fx.spawn_particles(pt, "dust", 7)
		fx.spawn_float(pt + Vector2(0, -12), "RUKO!" if str(tile["type"]) == "block" else "TERKUNCI", Color("#FFB0B0"), 12)
		_set_status("Petak ruko atau titik start/tujuan tidak bisa diputar!", Color("#FFB0B0"))
		return false

	if bool(tile["jammed"]):
		tile["jammed"] = false
		tile["flash_t"] = 0.35
		add_combo(1)
		SoundFX.hit()
		SoundFX.mg_whoosh(1)
		fx.trigger_hitstop(55.0)
		fx.trigger_shake(7.0, -3.0, 0.20)
		fx.trigger_zoom_punch(0.035)
		fx.trigger_flash(Color("#FFD166"), 0.10)
		fx.trigger_impact_frame(0.055)
		fx.spawn_smear(pt, 0.0, "bonk", Color("#FFD166"), 0.22)
		fx.spawn_particles(pt, "spark", 14)
		fx.spawn_particles(pt, "dust", 10)
		fx.spawn_float(pt + Vector2(0, -14), "MACET BERSIH!", Color("#FAD4A6"), 14)
		_set_status("Barikade macet dibubarkan! Putar ubin aspal untuk menyambung rute hijau!", Color("#8BF5CB"))
		_sync_hud_and_check_win(Vector2i(r, c), instant_finish)
		return true

	tile["rot"] = (int(tile["rot"]) + 1) % 4
	tile["flash_t"] = 0.25
	SoundFX.click()
	fx.spawn_smear(pt, 0.4, "scissor", Color("#8BF5CB"), 0.16)
	fx.spawn_particles(pt, "dust", 5)
	_set_status("Ubin jalan diputar 90° — arahkan jalur hijau menuju Kedai Hok Seng!", ThemeBuilder.TEXT_LIGHT)
	_sync_hud_and_check_win(Vector2i(r, c), instant_finish)
	return true

func apply_hint_step(instant_finish: bool = false) -> bool:
	if not active:
		return false
	for step in SOLUTION_PATH:
		var r: int = int(step[0])
		var c: int = int(step[1])
		var target_rot: int = int(step[2])
		var tile: Dictionary = grid_data[r][c]
		var pt: Vector2 = tile_center(r, c)
		cursor = Vector2i(r, c)
		if bool(tile["jammed"]):
			tile["jammed"] = false
			tile["flash_t"] = 0.40
			SoundFX.hit()
			SoundFX.mg_whoosh(1)
			fx.trigger_hitstop(50.0)
			fx.trigger_shake(6.0, -2.0, 0.18)
			fx.trigger_impact_frame(0.05)
			fx.spawn_particles(pt, "spark", 12)
			fx.spawn_float(pt + Vector2(0, -14), "RAMBU BUKA!", Color("#FAD4A6"), 13)
			_set_status("Rambu bantu menyingkirkan 1 barikade macet!", Color("#FFD166"))
			_sync_hud_and_check_win(Vector2i(r, c), instant_finish)
			return true
		if int(tile["rot"]) != target_rot:
			tile["rot"] = target_rot
			tile["flash_t"] = 0.35
			SoundFX.click()
			fx.spawn_particles(pt, "good", 8)
			fx.spawn_float(pt + Vector2(0, -14), "ARAH PAS!", Color("#8BF5CB"), 13)
			_set_status("1 ubin aspal diputar otomatis sesuai rute terbaik!", Color("#FFD166"))
			_sync_hud_and_check_win(Vector2i(r, c), instant_finish)
			return true
	return false

func _sync_hud_and_check_win(action_coord: Vector2i, instant_finish: bool) -> void:
	var res: Dictionary = find_connected()
	var visited: Dictionary = res["visited"]
	var route: Array = res["route"]
	var jams: int = get_jams_left()
	if _gps_lbl != null:
		_gps_lbl.text = ("RUTE: %d • MACET: %d" % [visited.size(), jams]) if jams > 0 else ("RUTE: %d PETAK" % visited.size())

	if visited.size() > prev_connected_count:
		var gained: int = visited.size() - prev_connected_count
		add_combo(1)
		_spawn_waving_customer(1)
		if action_coord.x >= 0:
			var pt: Vector2 = tile_center(action_coord.x, action_coord.y)
			fx.spawn_particles(pt, "good", 12)
			fx.spawn_float(pt + Vector2(0, -16), "JALUR +%d!" % gained, Color("#8BF5CB"), 14)
	prev_connected_count = visited.size()

	if visited.has("4,4") and active:
		solved_route = route
		solved_anim_p = 0.0
		SoundFX.mg_success(2)
		SoundFX.mg_whoosh(1)
		fx.trigger_hitstop(70.0)
		fx.trigger_shake(0.0, 5.0, 0.22)
		fx.trigger_impact_frame(0.07)
		_spawn_waving_customer(3)
		var goal_pt: Vector2 = tile_center(4, 4)
		fx.spawn_particles(goal_pt, "spark", 22)
		fx.spawn_float(goal_pt + Vector2(0, -20), "JALUR LANCAR!", Color("#FFF1C9"), 16)
		_set_status("LAMPU HIJAU! Pikap pasokan meluncur mulus & pelanggan menyelinap masuk kedai!", Color("#8BF5CB"))
		finish_game(
			true,
			{},
			"RUTE LOGISTIK TERSAMBUNG!",
			"Pikap bahan segar tiba 100% tepat waktu!",
			instant_finish
		)

func _spawn_waving_customer(burst: int = 1) -> void:
	var colors: Array = [Color("#4EA8DE"), Color("#F2A65A"), Color("#52B788"), Color("#D94E8A"), Color("#E6A938")]
	for i in range(burst):
		_happy_customers.append({
			"x": DIORAMA_X + 16.0 - float(i) * 24.0,
			"y": DIORAMA_Y + 236.0 + float(i % 2) * 8.0,
			"target_x": DIORAMA_X + 186.0,
			"shirt": colors[(_happy_customers.size() + i) % colors.size()],
			"wave_phase": float(i) * 1.4,
		})

func _set_status(msg: String, col: Color) -> void:
	if _status_lbl != null:
		_status_lbl.text = msg
		_status_lbl.add_theme_color_override("font_color", col)

func _to_stage(local_pos: Vector2) -> Vector2:
	if _stage_rig == null:
		return local_pos
	return _stage_rig.to_logical(local_pos)

func _find_tile_at(pt: Vector2) -> Vector2i:
	for r in range(5):
		for c in range(5):
			if tile_rect(r, c).has_point(pt):
				return Vector2i(r, c)
	return Vector2i(-1, -1)

func _on_stage_input(event: InputEvent) -> void:
	if not active:
		return
	if event is InputEventMouseMotion:
		var pt: Vector2 = _to_stage(event.position)
		_hover_tile = _find_tile_at(pt)
		_hover_light = TRAFFIC_LIGHT_RECT.has_point(pt)
		if _hover_tile.x >= 0:
			cursor = _hover_tile
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		var pt: Vector2 = _to_stage(event.position)
		if TRAFFIC_LIGHT_RECT.has_point(pt):
			apply_hint_step()
			return
		var hit: Vector2i = _find_tile_at(pt)
		if hit.x >= 0:
			act_on_tile(hit.x, hit.y)

func _unhandled_input(event: InputEvent) -> void:
	if not active or not visible:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var kc: Key = event.keycode
		if kc == KEY_RIGHT or kc == KEY_D:
			cursor.y = (cursor.y + 1) % 5
			get_viewport().set_input_as_handled()
		elif kc == KEY_LEFT or kc == KEY_A:
			cursor.y = (cursor.y + 4) % 5
			get_viewport().set_input_as_handled()
		elif kc == KEY_DOWN or kc == KEY_S:
			cursor.x = (cursor.x + 1) % 5
			get_viewport().set_input_as_handled()
		elif kc == KEY_UP or kc == KEY_W:
			cursor.x = (cursor.x + 4) % 5
			get_viewport().set_input_as_handled()
		elif kc == KEY_SPACE or kc == KEY_ENTER:
			act_on_tile(cursor.x, cursor.y)
			get_viewport().set_input_as_handled()
		elif kc == KEY_H:
			apply_hint_step()
			get_viewport().set_input_as_handled()

func _on_time_expired() -> void:
	finish_game(false, {}, "WAKTU HABIS!", "Pikap pasokan terjebak macet subuh!")

func _on_game_tick(sim_dt: float, raw_dt: float) -> void:
	_elapsed += sim_dt
	for r in range(5):
		for c in range(5):
			var ft: float = float(grid_data[r][c]["flash_t"])
			if ft > 0.0:
				grid_data[r][c]["flash_t"] = maxf(0.0, ft - raw_dt)

	if randf() < sim_dt * 5.0:
		_shop_steam.append({
			"pos": Vector2(DIORAMA_X + 132.0 + randf() * 68.0, DIORAMA_Y + 172.0),
			"vel": Vector2(3.0 + randf() * 5.0, -15.0 - randf() * 8.0),
			"life": 1.0,
		})
	for i in range(_shop_steam.size() - 1, -1, -1):
		var sp: Dictionary = _shop_steam[i]
		sp["life"] = float(sp["life"]) - sim_dt * 1.1
		sp["pos"] = (sp["pos"] as Vector2) + (sp["vel"] as Vector2) * sim_dt
		if float(sp["life"]) <= 0.0:
			_shop_steam.remove_at(i)

	var jams: int = get_jams_left()
	var spd_mult: float = 1.55 if jams == 0 else 0.60
	for car in _street_cars:
		var d: float = float(car["dir"])
		car["x"] = float(car["x"]) + d * float(car["spd"]) * spd_mult * sim_dt
		if d > 0.0 and float(car["x"]) > DIORAMA_X + DIORAMA_W + 24.0:
			car["x"] = DIORAMA_X - 24.0
		elif d < 0.0 and float(car["x"]) < DIORAMA_X - 24.0:
			car["x"] = DIORAMA_X + DIORAMA_W + 24.0
		if randf() < sim_dt * 4.0:
			_exhaust_puffs.append({
				"pos": Vector2(float(car["x"]) - d * 16.0, float(car["y"]) + 4.0),
				"vel": Vector2(-d * 12.0, -16.0 - randf() * 10.0),
				"life": 1.0,
			})
	for i in range(_exhaust_puffs.size() - 1, -1, -1):
		var pf: Dictionary = _exhaust_puffs[i]
		pf["life"] = float(pf["life"]) - sim_dt * 1.4
		pf["pos"] = (pf["pos"] as Vector2) + (pf["vel"] as Vector2) * sim_dt
		if float(pf["life"]) <= 0.0:
			_exhaust_puffs.remove_at(i)

	for i in range(_happy_customers.size() - 1, -1, -1):
		var cu: Dictionary = _happy_customers[i]
		cu["x"] = float(cu["x"]) + 58.0 * sim_dt
		if float(cu["x"]) >= float(cu["target_x"]):
			_happy_customers.remove_at(i)

	if solved_route.size() >= 2:
		solved_anim_p = minf(1.0, solved_anim_p + raw_dt * 1.15)

	_update_traffic_lights()
	if _stage_rig != null:
		var ratio: float = clampf(time_left / maxf(1.0, max_duration), 0.0, 1.0)
		var is_urg: bool = time_left <= 8.0 and time_left > 0.0
		_stage_rig.sync_from_feel(fx, raw_dt, ratio, is_urg, "%.1fs" % time_left)

func _update_traffic_lights() -> void:
	if _pickup_light != null:
		if solved_route.size() >= 2:
			var pts: PackedVector2Array = PackedVector2Array()
			for rc in solved_route:
				var v: Vector2i = rc as Vector2i
				pts.append(tile_center(v.x, v.y))
			var seg_f: float = solved_anim_p * float(pts.size() - 1)
			var seg_i: int = mini(pts.size() - 2, int(floor(seg_f)))
			var lp: float = seg_f - float(seg_i)
			var p_now: Vector2 = pts[seg_i].lerp(pts[seg_i + 1], lp)
			var seg_dir: Vector2 = pts[seg_i + 1] - pts[seg_i]
			_pickup_light.position = p_now + seg_dir.normalized() * 14.0
			_pickup_light.rotation = seg_dir.angle()
			_pickup_light.energy = 1.50
		else:
			_pickup_light.position = tile_center(0, 0) + Vector2(18.0, -2.0)
			_pickup_light.rotation = 0.0
			_pickup_light.energy = 1.25 + sin(_elapsed * 6.0) * 0.12

	for ci in range(mini(_street_cars.size(), _car_lights.size())):
		var car: Dictionary = _street_cars[ci] as Dictionary
		var cl: PointLight2D = _car_lights[ci] as PointLight2D
		if cl != null:
			var d: float = float(car["dir"])
			var cx: float = clampf(float(car["x"]), DIORAMA_X + 20.0, DIORAMA_X + DIORAMA_W - 20.0)
			cl.position = Vector2(cx + d * 14.0, float(car["y"]))
			cl.rotation = 0.0 if d > 0.0 else PI

	if _shop_light != null:
		_shop_light.energy = 1.02 + sin(_elapsed * 3.1) * 0.08

	if _traffic_light != null:
		var jams_l: int = get_jams_left()
		var conn_sz: int = (find_connected()["visited"] as Dictionary).size()
		var is_green: bool = (not solved_route.is_empty()) or (jams_l == 0 and conn_sz >= 7)
		var is_amber: bool = (not is_green) and (jams_l == 0 or conn_sz >= 4)
		_traffic_light.color = Color("#52B788") if is_green else (Color("#F5B841") if is_amber else Color("#E85D5D"))
		_traffic_light.position = Vector2(
			TRAFFIC_LIGHT_RECT.position.x + 17.0,
			TRAFFIC_LIGHT_RECT.position.y + (50.0 if is_green else (32.0 if is_amber else 14.0))
		)

func _process(delta: float) -> void:
	super._process(delta)
	# Keep pickup driving smoothly along solved polyline during win banner!
	if solved_route.size() >= 2 and _banner_timer >= 0.0:
		solved_anim_p = minf(1.0, solved_anim_p + delta * 1.15)
		_elapsed += delta
		_update_traffic_lights()
		if _stage_rig != null:
			_stage_rig.sync_from_feel(fx, delta, clampf(time_left / maxf(1.0, max_duration), 0.0, 1.0), false, "%.1fs" % time_left)

func _draw_fx_overlay(canvas: Node2D) -> void:
	fx.render(canvas, STAGE_W, STAGE_H, true)
	if combo >= 2:
		MinigameVisualKit.draw_diegetic_combo_meter(canvas, Vector2(STAGE_W - 82, 24), combo)

func _draw_stage(canvas: Node2D) -> void:
	# 1. Dawn Asphalt Backdrop + Outer Teak Puzzle Board Frame
	canvas.draw_rect(Rect2(0, 0, STAGE_W, STAGE_H), Color("#2B2433"))
	MinigameVisualKit.draw_warm_pixel_frame(
		canvas,
		Rect2(BOARD_X - 8.0, BOARD_Y - 8.0, 5.0 * TILE_W + 4.0 * TILE_GAP + 16.0, 5.0 * TILE_H + 4.0 * TILE_GAP + 16.0),
		Color("#1E1824"), MinigameVisualKit.WOOD_FRAME, MinigameVisualKit.WOOD_HI, true
	)

	var conn_res: Dictionary = find_connected()
	var visited: Dictionary = conn_res["visited"]
	var jams_left: int = get_jams_left()

	# 2. 5x5 Road Tiles
	for r in range(5):
		for c in range(5):
			var is_conn: bool = visited.has("%d,%d" % [r, c])
			_draw_road_tile(canvas, r, c, grid_data[r][c], is_conn)

	# 3. Animated Solved Pickup Cruising Along Emerald Route
	if solved_route.size() >= 2:
		var pts: PackedVector2Array = PackedVector2Array()
		for rc in solved_route:
			var v: Vector2i = rc as Vector2i
			pts.append(tile_center(v.x, v.y))
		canvas.draw_polyline(pts, Color(0.32, 0.72, 0.53, 0.88), 5.0)
		var seg_f: float = solved_anim_p * float(pts.size() - 1)
		var seg_i: int = mini(pts.size() - 2, int(floor(seg_f)))
		var lp: float = seg_f - float(seg_i)
		var p_now: Vector2 = pts[seg_i].lerp(pts[seg_i + 1], lp)
		var face_r: bool = pts[seg_i + 1].x >= pts[seg_i].x
		_draw_pickup(canvas, p_now + Vector2(0, -4), face_r, true)

	# 4. Right-Side Live Kopitiam Street Diorama
	_draw_diorama(canvas, visited.size(), jams_left)

	# 5. Foreground Utility Poles + Cables
	canvas.draw_rect(Rect2(0, 0, 10, STAGE_H), Color(0.11, 0.07, 0.09, 0.82))
	canvas.draw_rect(Rect2(STAGE_W - 10, 0, 10, STAGE_H), Color(0.11, 0.07, 0.09, 0.82))
	canvas.draw_line(Vector2(6, 20), Vector2(STAGE_W - 6, 28), Color(0.12, 0.08, 0.10, 0.65), 2.0)

func _draw_road_tile(canvas: Node2D, r: int, c: int, tile: Dictionary, is_conn: bool) -> void:
	var tr: Rect2 = tile_rect(r, c)
	var x: float = tr.position.x
	var y: float = tr.position.y
	var w: float = tr.size.x
	var h: float = tr.size.y
	var font: Font = ThemeBuilder.get_font_mono()

	canvas.draw_rect(tr, MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(x + 2, y + 2, w - 4, h - 4), Color("#2A4A3B") if is_conn else Color("#3C3238"))
	canvas.draw_rect(Rect2(x + 3, y + 3, w - 6, 3), Color("#3F6F58") if is_conn else Color("#53464E"))

	if str(tile["type"]) == "block":
		_draw_shophouse_block(canvas, tr, r * 5 + c)
	elif bool(tile["jammed"]):
		_draw_jam_barricade(canvas, tr, font)
	else:
		var op: Array = get_openings(tile)
		var curb_col: Color = Color("#52B788") if is_conn else Color("#7A6A62")
		var road_col: Color = Color("#1D3B2E") if is_conn else Color("#2C2532")
		var dash_col: Color = Color("#8BF5CB") if is_conn else Color("#F2C15A")
		var mx: float = x + round(w * 0.5)
		var my: float = y + round(h * 0.5)

		for d in range(4):
			if int(op[d]) == 1:
				_draw_arm(canvas, x, y, w, h, mx, my, d, 36.0, curb_col)
		canvas.draw_rect(Rect2(mx - 18, my - 18, 36, 36), curb_col)
		for d in range(4):
			if int(op[d]) == 1:
				_draw_arm(canvas, x, y, w, h, mx, my, d, 30.0, road_col)
		canvas.draw_rect(Rect2(mx - 15, my - 15, 30, 30), road_col)
		canvas.draw_rect(Rect2(mx - 18, my - 18, 36, 2), Color("#8BF5CB") if is_conn else Color("#A69083"))

		var pulse: float = round(fposmod(_elapsed * 18.0, 8.0)) if is_conn else 0.0
		if int(op[0]) == 1:
			canvas.draw_rect(Rect2(mx - 2, y + 6 + fposmod(pulse, 4.0), 4, 8), dash_col)
			canvas.draw_rect(Rect2(mx - 2, y + 20 + fposmod(pulse, 4.0), 4, 8), dash_col)
		if int(op[2]) == 1:
			canvas.draw_rect(Rect2(mx - 2, my + 4 + fposmod(pulse, 4.0), 4, 8), dash_col)
			canvas.draw_rect(Rect2(mx - 2, my + 18 + fposmod(pulse, 4.0), 4, 8), dash_col)
		if int(op[3]) == 1:
			canvas.draw_rect(Rect2(x + 6 + fposmod(pulse, 4.0), my - 2, 10, 4), dash_col)
			canvas.draw_rect(Rect2(x + 24 + fposmod(pulse, 4.0), my - 2, 10, 4), dash_col)
		if int(op[1]) == 1:
			canvas.draw_rect(Rect2(mx + 6 + fposmod(pulse, 4.0), my - 2, 10, 4), dash_col)
			canvas.draw_rect(Rect2(mx + 24 + fposmod(pulse, 4.0), my - 2, 10, 4), dash_col)
		canvas.draw_rect(Rect2(mx - 3, my - 3, 6, 6), dash_col)

		if bool(tile["is_start"]) and solved_route.is_empty():
			_draw_pickup(canvas, Vector2(mx, my - 2), true, false)
		elif bool(tile["is_end"]):
			_draw_kopitiam_goal(canvas, Vector2(mx, my - 1), font)

	var ft: float = float(tile["flash_t"])
	if ft > 0.0:
		canvas.draw_rect(Rect2(x + 2, y + 2, w - 4, h - 4), Color(1.0, 0.95, 0.79, ft * 0.65))

	var is_focused: bool = (_hover_tile == Vector2i(r, c)) or (cursor == Vector2i(r, c))
	if is_focused and active:
		var rcol: Color = Color("#F29494") if bool(tile["fixed"]) else Color("#FFD166")
		canvas.draw_rect(Rect2(x + 2, y + 2, w - 4, h - 4), rcol, false, 2.5)
		canvas.draw_rect(Rect2(x + 1, y + 1, 7, 3), Color("#FFF1C9"))
		canvas.draw_rect(Rect2(x + w - 8, y + 1, 7, 3), Color("#FFF1C9"))
		canvas.draw_rect(Rect2(x + 1, y + h - 4, 7, 3), Color("#FFF1C9"))
		canvas.draw_rect(Rect2(x + w - 8, y + h - 4, 7, 3), Color("#FFF1C9"))

func _draw_arm(canvas: Node2D, x: float, y: float, w: float, h: float, mx: float, my: float, dir: int, thick: float, col: Color) -> void:
	var half: float = round(thick * 0.5)
	if dir == 0:
		canvas.draw_rect(Rect2(mx - half, y + 2, thick, my - (y + 2)), col)
	elif dir == 1:
		canvas.draw_rect(Rect2(mx, my - half, (x + w - 2) - mx, thick), col)
	elif dir == 2:
		canvas.draw_rect(Rect2(mx - half, my, thick, (y + h - 2) - my), col)
	elif dir == 3:
		canvas.draw_rect(Rect2(x + 2, my - half, mx - (x + 2), thick), col)

func _draw_shophouse_block(canvas: Node2D, tr: Rect2, seed_i: int) -> void:
	var x: float = tr.position.x
	var y: float = tr.position.y
	var w: float = tr.size.x
	var h: float = tr.size.y
	canvas.draw_rect(Rect2(x + 5, y + 7, w - 6, h - 6), MinigameVisualKit.SHADOW_WARM)
	canvas.draw_rect(Rect2(x + 4, y + 6, w - 8, h - 10), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(x + 6, y + 26, w - 12, h - 32), Color("#E8D5AE") if seed_i % 2 == 0 else Color("#DFC79D"))
	canvas.draw_rect(Rect2(x + 6, y + 8, w - 12, 18), Color("#9E3A26"))
	canvas.draw_rect(Rect2(x + 8, y + 10, w - 16, 5), Color("#D46648"))
	canvas.draw_rect(Rect2(x + 14, y + 32, 18, 16), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(x + w - 32, y + 32, 18, 16), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(x + 16, y + 34, 14, 12), Color("#FFCA5C"))
	canvas.draw_rect(Rect2(x + w - 30, y + 34, 14, 12), Color("#FFCA5C"))
	canvas.draw_rect(Rect2(x + round(w * 0.5) - 8, y + 48, 16, h - 54), Color("#5C3A21"))
	canvas.draw_rect(Rect2(x + 16, y + 24, w - 32, 4), Color("#D9A441"))

func _draw_jam_barricade(canvas: Node2D, tr: Rect2, font: Font) -> void:
	var blink: bool = sin(_elapsed * 9.0) > 0.0
	var cx: float = round(tr.get_center().x)
	var cy: float = round(tr.get_center().y)
	var vx: float = cx - 26.0
	var vy: float = cy - 18.0 + (0.0 if blink else 1.0)
	canvas.draw_rect(Rect2(vx - 2, vy - 2, 54, 26), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(vx, vy, 50, 22), Color("#C93B3B"))
	canvas.draw_rect(Rect2(vx + 2, vy + 1, 46, 5), Color("#EB7060"))
	canvas.draw_rect(Rect2(vx + 8, vy + 6, 14, 7), Color("#5FA3C8"))
	canvas.draw_rect(Rect2(vx + 26, vy + 6, 16, 7), Color("#5FA3C8"))
	canvas.draw_rect(Rect2(vx + 6, vy + 20, 10, 6), Color("#2A1A14"))
	canvas.draw_rect(Rect2(vx + 34, vy + 20, 10, 6), Color("#2A1A14"))
	canvas.draw_rect(Rect2(vx, vy + 14, 5, 4), Color("#FFD166") if blink else Color("#7A4A28"))
	canvas.draw_rect(Rect2(vx + 45, vy + 14, 5, 4), Color("#FFD166") if blink else Color("#7A4A28"))
	canvas.draw_rect(Rect2(tr.position.x + 8, tr.end.y - 22, tr.size.x - 16, 12), MinigameVisualKit.OUTLINE_PRIMARY)
	for i in range(8):
		var sx: float = tr.position.x + 10.0 + float(i) * 10.0
		canvas.draw_rect(Rect2(sx, tr.end.y - 20, 9.0, 8.0), Color("#D9433B") if i % 2 == 0 else Color("#FFF1C9"))
	canvas.draw_string(font, Vector2(tr.position.x + 4, tr.position.y + 14), "MACET • KLIK", HORIZONTAL_ALIGNMENT_CENTER, tr.size.x - 8, 9, Color("#FFD166") if blink else Color("#FF9C9C"))

func _draw_pickup(canvas: Node2D, center: Vector2, facing_right: bool, moving: bool) -> void:
	var bob: float = round(sin(_elapsed * 22.0) * 1.5) if moving else round(sin(_elapsed * 9.0) * 0.8)
	var ix: float = round(center.x)
	var iy: float = round(center.y + bob)
	var dir: float = 1.0 if facing_right else -1.0
	canvas.draw_rect(Rect2(ix - 22, center.y + 11, 44, 6), MinigameVisualKit.SHADOW_WARM)
	var b_pts: PackedVector2Array = PackedVector2Array([
		Vector2(ix + 20.0 * dir, iy),
		Vector2(ix + 54.0 * dir, iy - 12.0),
		Vector2(ix + 54.0 * dir, iy + 14.0),
	])
	canvas.draw_colored_polygon(b_pts, Color(1.0, 0.88, 0.51, 0.24))
	canvas.draw_rect(Rect2(ix - 24, iy - 15, 24, 12), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(ix - 22, iy - 13, 10, 9), Color("#C89B63"))
	canvas.draw_rect(Rect2(ix - 11, iy - 12, 9, 8), Color("#BAE6FD"))
	canvas.draw_rect(Rect2(ix - 25, iy - 6, 48, 18), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(ix - 23, iy - 4, 24, 14), Color("#2E8B6A"))
	canvas.draw_rect(Rect2(ix + 1, iy - 10, 20, 20), Color("#F5B841"))
	canvas.draw_rect(Rect2(ix + 8, iy - 5, 10, 7), Color("#BAE6FD"))
	canvas.draw_rect(Rect2(ix - 17, iy + 10, 9, 6), Color("#2A1A14"))
	canvas.draw_rect(Rect2(ix + 7, iy + 10, 9, 6), Color("#2A1A14"))

func _draw_kopitiam_goal(canvas: Node2D, center: Vector2, font: Font) -> void:
	var ix: float = round(center.x)
	var iy: float = round(center.y)
	canvas.draw_rect(Rect2(ix - 22, iy - 18, 44, 34), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(ix - 20, iy - 4, 40, 18), Color("#F4E7CB"))
	for i in range(5):
		canvas.draw_rect(Rect2(ix - 20 + i * 8, iy - 16, 8, 12), Color("#246E54") if i % 2 == 0 else Color("#F5B841"))
	canvas.draw_rect(Rect2(ix - 8, iy, 16, 14), Color(1.0, 0.79, 0.36, 0.75 + sin(_elapsed * 4.0) * 0.2))
	canvas.draw_string(font, Vector2(ix - 24, iy - 20), "KEDAI", HORIZONTAL_ALIGNMENT_CENTER, 48, 9, Color("#FFF1C9"))

func _draw_diorama(canvas: Node2D, conn_count: int, jams_left: int) -> void:
	var x: float = DIORAMA_X
	var y: float = DIORAMA_Y
	var w: float = DIORAMA_W
	var h: float = DIORAMA_H
	var font: Font = ThemeBuilder.get_font_mono()

	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(x, y, w, h), Color("#221C2A"), MinigameVisualKit.WOOD_FRAME, MinigameVisualKit.BRASS, true)
	canvas.draw_rect(Rect2(x + 4, y + 4, w - 8, 56), Color("#2B3E63"))
	canvas.draw_rect(Rect2(x + 4, y + 60, w - 8, 48), Color("#6E7DA2"))
	canvas.draw_rect(Rect2(x + 4, y + 108, w - 8, 44), Color("#E89B6C"))
	canvas.draw_rect(Rect2(x + 4, y + 98, 66, 52), Color("#2A2538"))
	canvas.draw_rect(Rect2(x + 70, y + 84, 54, 66), Color("#2A2538"))
	canvas.draw_rect(Rect2(x + 124, y + 104, 124, 46), Color("#2A2538"))

	var sx: float = x + 114.0
	var sy: float = y + 96.0
	canvas.draw_rect(Rect2(sx - 2, sy - 2, 134, 152), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(sx, sy + 26, 130, 122), Color("#EBD9B7"))
	canvas.draw_rect(Rect2(sx - 4, sy, 138, 26), Color("#B84A32"))
	for i in range(8):
		canvas.draw_rect(Rect2(sx + 2 + i * 16, sy + 56, 16, 14), Color("#246E54") if i % 2 == 0 else Color("#F5B841"))
	canvas.draw_rect(Rect2(sx + 12, sy + 78, 38, 34), Color("#FFCA5C"))
	canvas.draw_rect(Rect2(sx + 62, sy + 78, 42, 68), Color("#FFCA5C"))
	canvas.draw_rect(Rect2(sx + 12, sy + 32, 106, 18), Color("#4A2B18"))
	canvas.draw_rect(Rect2(sx + 12, sy + 32, 106, 18), Color("#D9A441"), false, 1.5)
	canvas.draw_string(font, Vector2(sx + 14, sy + 45), "KEDAI HOK SENG", HORIZONTAL_ALIGNMENT_CENTER, 102, 9, Color("#FFF1C9"))

	for lx in [sx + 18.0, sx + 66.0, sx + 112.0]:
		canvas.draw_rect(Rect2(lx - 4, sy + 70, 8, 10), Color("#C93B3B"))
		canvas.draw_rect(Rect2(lx - 3, sy + 72, 6, 6), Color("#FFCA5C"))

	for sp in _shop_steam:
		var pos: Vector2 = sp["pos"] as Vector2
		var lf: float = float(sp["life"])
		canvas.draw_rect(Rect2(pos.x, pos.y, 4, 4), Color(1.0, 0.96, 0.85, lf * 0.45))

	canvas.draw_rect(Rect2(x + 4, y + 226, w - 8, 26), Color("#53464E"))
	canvas.draw_rect(Rect2(x + 4, y + 252, w - 8, 72), Color("#2B2433"))
	var shim: float = round(sin(_elapsed * 5.0) * 3.0)
	canvas.draw_rect(Rect2(sx + 14 + shim, y + 266, 36, 4), Color(1.0, 0.79, 0.36, 0.36))
	canvas.draw_rect(Rect2(sx + 60 - shim, y + 278, 44, 5), Color(1.0, 0.79, 0.36, 0.36))

	var tl: Rect2 = TRAFFIC_LIGHT_RECT
	canvas.draw_rect(Rect2(tl.position.x + 14, tl.position.y + 62, 6, 86), MinigameVisualKit.OUTLINE_PRIMARY)
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(tl.position.x, tl.position.y, tl.size.x, 64), Color("#231A22"), MinigameVisualKit.WOOD_FRAME, Color("#FFD166") if _hover_light else MinigameVisualKit.WOOD_HI, false)
	var is_green: bool = (not solved_route.is_empty()) or (jams_left == 0 and conn_count >= 7)
	var is_amber: bool = (not is_green) and (jams_left == 0 or conn_count >= 4)
	var is_red: bool = (not is_green) and (not is_amber)
	canvas.draw_rect(Rect2(tl.position.x + 10, tl.position.y + 7, 14, 14), Color("#E85D5D") if is_red else Color("#382B32"))
	canvas.draw_rect(Rect2(tl.position.x + 10, tl.position.y + 25, 14, 14), Color("#F5B841") if is_amber else Color("#382B32"))
	canvas.draw_rect(Rect2(tl.position.x + 10, tl.position.y + 43, 14, 14), Color("#52B788") if is_green else Color("#382B32"))
	canvas.draw_string(font, Vector2(tl.position.x - 4, tl.position.y - 6), "RAMBU", HORIZONTAL_ALIGNMENT_CENTER, 42, 9, Color("#FFD166") if _hover_light else Color("#E2D2B8"))

	for car in _street_cars:
		var cx: float = clampf(float(car["x"]), x + 22.0, x + w - 22.0)
		var cy: float = float(car["y"])
		canvas.draw_rect(Rect2(cx - 18, cy - 10, 36, 18), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(cx - 16, cy - 6, 32, 12), car["col"] as Color)
		canvas.draw_rect(Rect2(cx - 11, cy - 9, 22, 5), car["hi"] as Color)
		canvas.draw_rect(Rect2(cx - 8, cy - 7, 16, 5), Color("#89CBEB"))
		canvas.draw_rect(Rect2(cx - 13, cy + 5, 7, 5), Color("#2A1A14"))
		canvas.draw_rect(Rect2(cx + 6, cy + 5, 7, 5), Color("#2A1A14"))

	for pf in _exhaust_puffs:
		var p: Vector2 = pf["pos"] as Vector2
		if p.x >= x + 6 and p.x <= x + w - 10:
			canvas.draw_rect(Rect2(p.x, p.y, 4, 4), Color(0.86, 0.84, 0.81, float(pf["life"]) * 0.55))

	for cu in _happy_customers:
		var cx: float = clampf(float(cu["x"]), x + 10.0, x + w - 16.0)
		var cy: float = float(cu["y"])
		var sb: float = 0.0 if int(floor(_elapsed * 8.0 + float(cu["wave_phase"]))) % 2 == 0 else 2.0
		canvas.draw_rect(Rect2(cx - 6, cy - 16 - sb, 12, 26), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(cx - 4, cy - 14 - sb, 8, 8), Color("#F2C6A0"))
		canvas.draw_rect(Rect2(cx - 4, cy - 6 - sb, 8, 10), cu["shirt"] as Color)

	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(x + 10, y + 328, w - 20, 48), Color("#2C1E16"), MinigameVisualKit.WOOD_FRAME, Color("#52B788") if is_green else Color("#D9A441"), false)
	var st_line: String = "STATUS: JALAN LANCAR!" if is_green else (("MACET TERSISA: %d" % jams_left) if jams_left > 0 else "SAMBUNG JALUR HIJAU")
	canvas.draw_string(font, Vector2(x + 20, y + 349), st_line, HORIZONTAL_ALIGNMENT_LEFT, w - 36, 11, Color("#8BF5CB") if is_green else Color("#FAD4A6"))
	canvas.draw_string(font, Vector2(x + 20, y + 366), "Terhubung: %d petak • Klik Rambu = Bantu" % conn_count, HORIZONTAL_ALIGNMENT_LEFT, w - 36, 10, Color("#E2D2B8"))
