class_name CityMapView
extends Control
## KOHPITIAM — Living Interactive Nusantara City Map (1:1 Parity with cityMapCanvas.js)
## Features:
## - 14 smoothly animated traffic vehicles across 3 arterial road lanes
## - 4 interactive district nodes (pusat_pecinan + 3 expansion branches)
## - Winding Kali Nusantara river with animated ripples, 4 district blocks, miniature 3D pixel buildings
## - Crisp Wood & Parchment badges clamped strictly inside map bounds (zero clipped/broken text)
## - Native gl_compatibility additive glow layer (MapGlowLayer) for soft city lights & active pin halos

signal location_selected(loc_id: String)

const MAP_W: float = 820.0
const MAP_H: float = 380.0
const PIN_HIT_RADIUS: float = 42.0
const OUTLINE: Color = Color("#2A1A14")

const MAP_LOCATIONS: Array = [
	{
		"id": "pusat_pecinan",
		"is_main": true,
		"name": "Cabang 1: Kedai Hok Seng Pusat",
		"district": "Jl. Pecinan Raya",
		"pos": Vector2(195.0, 235.0),
		"color": Color("#F5B841"),
		"icon": "lantern",
		"demographics": "Engkong 35% • Pekerja 35% • Mahasiswa 30%",
	},
	{
		"id": "cabang_kampus",
		"is_main": false,
		"name": "Cabang 2: Kios Kopi Kampus",
		"district": "Koridor Universitas",
		"pos": Vector2(395.0, 120.0),
		"color": Color("#8CB8DE"),
		"icon": "campus",
		"demographics": "Mahasiswa 72% • Ojol 20% • Pekerja 8%",
	},
	{
		"id": "cabang_cbd",
		"is_main": false,
		"name": "Cabang 3: Booth CBD Sudirman",
		"district": "Distrik Perkantoran",
		"pos": Vector2(645.0, 150.0),
		"color": Color("#52B788"),
		"icon": "building",
		"demographics": "Pekerja Kantoran 78% • Eksekutif 22%",
	},
	{
		"id": "cabang_cloud",
		"is_main": false,
		"name": "Cabang 4: Cloud Kitchen Ojol",
		"district": "Hub Logistik Kota",
		"pos": Vector2(590.0, 305.0),
		"color": Color("#45D19E"),
		"icon": "scooter",
		"demographics": "Take-out & Ojol 95% • Volume Masif",
	},
]

const CITY_LAMP_SPOTS: Array = [
	{"pos": Vector2(158.0, 224.0), "col": Color("#FFB957"), "r": 26.0, "ph": 0.2},
	{"pos": Vector2(248.0, 220.0), "col": Color("#FF6BA8"), "r": 24.0, "ph": 1.1},
	{"pos": Vector2(376.0, 102.0), "col": Color("#8CCBFF"), "r": 28.0, "ph": 2.0},
	{"pos": Vector2(704.0, 110.0), "col": Color("#7DD3FC"), "r": 36.0, "ph": 2.8},
	{"pos": Vector2(554.0, 296.0), "col": Color("#6EE7B7"), "r": 26.0, "ph": 3.7},
	{"pos": Vector2(395.0, 235.0), "col": Color("#FFD166"), "r": 22.0, "ph": 4.4},
]

var selected_id: String = "cabang_kampus"
var hover_id: String = ""
var _anim_t: float = 0.0
var _cars: Array = []
var _river_pts: PackedVector2Array = PackedVector2Array()
var _glow_layer: Control
var _glow_tex: GradientTexture2D

static func get_location_def(loc_id: String) -> Dictionary:
	for loc in MAP_LOCATIONS:
		if str(loc["id"]) == loc_id:
			return loc
	return {}

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP
	custom_minimum_size = Vector2(460, 270)
	clip_contents = true
	_init_traffic_cars()
	_river_pts = _sample_river_curve()
	_build_glow_layer()

func _init_traffic_cars() -> void:
	_cars.clear()
	for i in range(14):
		var col: Color = Color("#2DC653") if (i % 3 == 0) else (Color("#FFD166") if (i % 3 == 1) else Color("#F4F1EA"))
		_cars.append({
			"lane": i % 3,
			"t": fposmod(float(i) * 0.173 + 0.07, 1.0),
			"spd": 0.045 + float((i * 37) % 100) / 100.0 * 0.045,
			"dir": 1.0 if (i % 2 == 0) else -1.0,
			"col": col,
		})

func _build_glow_layer() -> void:
	if _glow_layer != null:
		return
	var grad: Gradient = Gradient.new()
	grad.offsets = PackedFloat32Array([0.0, 0.42, 1.0])
	grad.colors = PackedColorArray([
		Color(1.0, 1.0, 1.0, 1.0),
		Color(1.0, 1.0, 1.0, 0.35),
		Color(1.0, 1.0, 1.0, 0.0),
	])
	_glow_tex = GradientTexture2D.new()
	_glow_tex.gradient = grad
	_glow_tex.width = 96
	_glow_tex.height = 96
	_glow_tex.fill = GradientTexture2D.FILL_RADIAL
	_glow_tex.fill_from = Vector2(0.5, 0.5)
	_glow_tex.fill_to = Vector2(0.5, 0.0)

	var mat: CanvasItemMaterial = CanvasItemMaterial.new()
	mat.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	mat.light_mode = CanvasItemMaterial.LIGHT_MODE_UNSHADED

	_glow_layer = Control.new()
	_glow_layer.name = "MapGlowLayer"
	_glow_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	_glow_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_glow_layer.material = mat
	_glow_layer.draw.connect(_draw_glow_layer)
	add_child(_glow_layer)

func _process(delta: float) -> void:
	if visible:
		_anim_t += delta
		queue_redraw()
		if _glow_layer != null:
			_glow_layer.queue_redraw()

func _to_logical(local_pos: Vector2) -> Vector2:
	var sx: float = maxf(0.01, size.x / MAP_W)
	var sy: float = maxf(0.01, size.y / MAP_H)
	return Vector2(local_pos.x / sx, local_pos.y / sy)

func _to_screen(lpos: Vector2) -> Vector2:
	var sx: float = size.x / MAP_W
	var sy: float = size.y / MAP_H
	return Vector2(lpos.x * sx, lpos.y * sy)

func get_location_screen_pos(loc_id: String) -> Vector2:
	var def: Dictionary = get_location_def(loc_id)
	if def.is_empty():
		return Vector2.ZERO
	return _to_screen(def["pos"] as Vector2)

func hit_test_logical(lpos: Vector2) -> String:
	for loc in MAP_LOCATIONS:
		if lpos.distance_to(loc["pos"] as Vector2) < PIN_HIT_RADIUS:
			return str(loc["id"])
	return ""

func hit_test_local(local_pos: Vector2) -> String:
	return hit_test_logical(_to_logical(local_pos))

func get_car_position(car: Dictionary, t_sec: float) -> Vector2:
	var p: float = fposmod(float(car["t"]) + t_sec * float(car["spd"]) * float(car["dir"]) + 10.0, 1.0)
	var lane: int = int(car["lane"])
	var vx: float = 0.0
	var vy: float = 0.0
	if lane == 0:
		vx = 50.0 + p * 720.0
		vy = 235.0 + (((vx - 395.0) / 195.0) * 70.0 if vx > 395.0 else 0.0)
		if vx > 590.0:
			vy = 305.0
	elif lane == 1:
		vx = 195.0 + p * 450.0
		vy = (235.0 - ((vx - 195.0) / 200.0) * 115.0) if vx < 395.0 else (120.0 + ((vx - 395.0) / 250.0) * 30.0)
	else:
		vx = 645.0 - p * 55.0
		vy = 150.0 + p * 155.0
	return Vector2(vx, vy)

func get_car_positions() -> Array:
	var out: Array = []
	for car in _cars:
		out.append(get_car_position(car as Dictionary, _anim_t))
	return out

func get_map_fx_summary() -> Dictionary:
	return {
		"car_count": _cars.size(),
		"location_count": MAP_LOCATIONS.size(),
		"glow_layer": _glow_layer,
		"glow_tex": _glow_tex,
		"selected_id": selected_id,
		"anim_t": _anim_t,
	}

func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion:
		var found_h: String = hit_test_local((event as InputEventMouseMotion).position)
		if found_h != hover_id:
			hover_id = found_h
			mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND if not hover_id.is_empty() else Control.CURSOR_ARROW
			queue_redraw()
			if _glow_layer != null:
				_glow_layer.queue_redraw()
		return
	if event is InputEventMouseButton and (event as InputEventMouseButton).pressed and (event as InputEventMouseButton).button_index == MOUSE_BUTTON_LEFT:
		var hit: String = hit_test_local((event as InputEventMouseButton).position)
		if not hit.is_empty():
			selected_id = hit
			SoundFX.click()
			location_selected.emit(selected_id)
			queue_redraw()
			if _glow_layer != null:
				_glow_layer.queue_redraw()

# ==============================================================================
# CURVE & DASHED-LINE HELPERS
# ==============================================================================

func _cubic_bezier(p0: Vector2, p1: Vector2, p2: Vector2, p3: Vector2, t: float) -> Vector2:
	var u: float = 1.0 - t
	return (u * u * u) * p0 + (3.0 * u * u * t) * p1 + (3.0 * u * t * t) * p2 + (t * t * t) * p3

func _sample_river_curve() -> PackedVector2Array:
	var pts: PackedVector2Array = PackedVector2Array()
	var steps: int = 18
	for i in range(steps + 1):
		pts.append(_cubic_bezier(Vector2(-20, 355), Vector2(180, 315), Vector2(290, 365), Vector2(455, 255), float(i) / float(steps)))
	for j in range(1, steps + 1):
		pts.append(_cubic_bezier(Vector2(455, 255), Vector2(560, 185), Vector2(670, 240), Vector2(845, 210), float(j) / float(steps)))
	return pts

func _scale_poly(pts: PackedVector2Array, sx: float, sy: float) -> PackedVector2Array:
	var out: PackedVector2Array = PackedVector2Array()
	out.resize(pts.size())
	for i in range(pts.size()):
		out[i] = Vector2(pts[i].x * sx, pts[i].y * sy)
	return out

func _draw_dashed_polyline(pts: PackedVector2Array, col: Color, width: float, dash_len: float, gap_len: float, phase_offset: float) -> void:
	if pts.size() < 2:
		return
	var cycle: float = dash_len + gap_len
	var dist_accum: float = fposmod(phase_offset, cycle)
	for i in range(pts.size() - 1):
		var a: Vector2 = pts[i]
		var b: Vector2 = pts[i + 1]
		var seg_v: Vector2 = b - a
		var seg_len: float = seg_v.length()
		if seg_len < 0.001:
			continue
		var dir: Vector2 = seg_v / seg_len
		var pos: float = 0.0
		while pos < seg_len:
			var in_cycle: float = fposmod(dist_accum, cycle)
			if in_cycle < dash_len:
				var take: float = minf(dash_len - in_cycle, seg_len - pos)
				draw_line(a + dir * pos, a + dir * (pos + take), col, width, true)
				pos += take
				dist_accum += take
			else:
				var skip: float = minf(cycle - in_cycle, seg_len - pos)
				pos += skip
				dist_accum += skip

func _draw_ellipse_filled(center: Vector2, rx: float, ry: float, col: Color) -> void:
	var pts: PackedVector2Array = PackedVector2Array()
	for i in range(16):
		var a: float = float(i) * TAU / 16.0
		pts.append(center + Vector2(cos(a) * rx, sin(a) * ry))
	draw_colored_polygon(pts, col)

# ==============================================================================
# MAIN CITY MAP RENDER (1:1 WITH cityMapCanvas.js)
# ==============================================================================

func _draw() -> void:
	var w: float = size.x
	var h: float = size.y
	if w < 10.0 or h < 10.0:
		return
	var sx: float = w / MAP_W
	var sy: float = h / MAP_H
	var smin: float = minf(sx, sy)
	var font: Font = ThemeBuilder.get_font_sans(700)
	var mono: Font = ThemeBuilder.get_font_mono(700)

	# 1. Warm Nostalgic Tropical Urban Base Terrain (Stardew Olive-Moss diagonal gradient)
	draw_polygon(
		PackedVector2Array([Vector2(0, 0), Vector2(w, 0), Vector2(w, h), Vector2(0, h)]),
		PackedColorArray([Color("#2A3F2E"), Color("#243528"), Color("#1E2A21"), Color("#243528")])
	)

	# Crisp 32px topographic grid lines
	var gx: float = 0.0
	while gx < MAP_W:
		draw_line(Vector2(gx * sx, 0.0), Vector2(gx * sx, h), Color(0.957, 0.906, 0.796, 0.05), 1.0)
		gx += 32.0
	var gy: float = 0.0
	while gy < MAP_H:
		draw_line(Vector2(0.0, gy * sy), Vector2(w, gy * sy), Color(0.957, 0.906, 0.796, 0.05), 1.0)
		gy += 32.0

	# 2. Winding Shimmering City River (Kali Nusantara) + Animated Ripples
	var scaled_river: PackedVector2Array = _scale_poly(_river_pts, sx, sy)
	draw_polyline(scaled_river, Color("#1B4965"), maxf(8.0, 34.0 * smin), true)
	draw_polyline(scaled_river, Color("#2C7DA0"), maxf(5.0, 22.0 * smin), true)
	_draw_dashed_polyline(scaled_river, Color(0.73, 0.90, 0.99, 0.36), maxf(1.2, 2.0 * smin), 12.0 * smin, 20.0 * smin, _anim_t * 18.0 * smin)

	# 3. 4 District Zones
	_draw_district_block(90.0, 170.0, 200.0, 125.0, Color(0.90, 0.66, 0.22, 0.11), Color("#E6A938"), "KAWASAN PECINAN", sx, sy, mono)
	_draw_district_block(310.0, 56.0, 175.0, 118.0, Color(0.31, 0.66, 0.87, 0.12), Color("#4EA8DE"), "ZONA KAMPUS", sx, sy, mono)
	_draw_district_block(540.0, 62.0, 220.0, 132.0, Color(0.27, 0.82, 0.62, 0.12), Color("#45D19E"), "DISTRIK CBD", sx, sy, mono)
	_draw_district_block(495.0, 248.0, 210.0, 112.0, Color(0.18, 0.78, 0.33, 0.12), Color("#2DC653"), "HUB LOGISTIK", sx, sy, mono)

	# 4. Main Arterial Roads connecting all 4 Districts
	var road_ew: PackedVector2Array = _scale_poly(PackedVector2Array([
		Vector2(40, 235), Vector2(395, 235), Vector2(590, 305), Vector2(790, 305),
	]), sx, sy)
	var road_north: PackedVector2Array = _scale_poly(PackedVector2Array([
		Vector2(195, 235), Vector2(395, 120), Vector2(645, 150), Vector2(590, 305),
	]), sx, sy)
	var road_w: float = maxf(7.0, 18.0 * smin)
	draw_polyline(road_ew, Color("#2D373B"), road_w, true)
	draw_polyline(road_north, Color("#2D373B"), road_w, true)
	_draw_dashed_polyline(road_ew, Color(1.0, 0.82, 0.40, 0.55), maxf(1.2, 2.0 * smin), 8.0 * smin, 10.0 * smin, 0.0)
	_draw_dashed_polyline(road_north, Color(1.0, 0.82, 0.40, 0.55), maxf(1.2, 2.0 * smin), 8.0 * smin, 10.0 * smin, 0.0)

	# 5. Stylized Miniature 3D Pixel Buildings in each District
	_draw_mini_shophouse(145.0, 215.0, Color("#C84B31"), Color("#E8DCC0"), sx, sy)
	_draw_mini_shophouse(235.0, 210.0, Color("#FF499E"), Color("#232436"), sx, sy) # Rival Bryan Cafe
	_draw_mini_campus(355.0, 92.0, sx, sy)
	_draw_mini_skyscrapers(680.0, 95.0, sx, sy)
	_draw_mini_warehouse(535.0, 286.0, sx, sy)

	# 6. 14 Animated Traffic Vehicles cruising smoothly along main boulevards
	var car_sz_out: float = maxf(5.0, 7.0 * smin)
	var car_sz_in: float = maxf(3.0, 5.0 * smin)
	for car in _cars:
		var cpos: Vector2 = _to_screen(get_car_position(car as Dictionary, _anim_t))
		var rx: float = round(cpos.x)
		var ry: float = round(cpos.y)
		draw_rect(Rect2(rx - car_sz_out * 0.5, ry - car_sz_out * 0.5, car_sz_out, car_sz_out), OUTLINE)
		draw_rect(Rect2(rx - car_sz_in * 0.5, ry - car_sz_in * 0.5, car_sz_in, car_sz_in), car["col"] as Color)

	# 7. Connected Animated Supply Lines from Pusat (Cabang 1) to every Opened Branch
	var owned_map: Dictionary = {}
	for ob in GameState.branches:
		owned_map[str(ob["id"])] = ob
	var pusat_screen: Vector2 = _to_screen(Vector2(195.0, 235.0))
	for loc in MAP_LOCATIONS:
		var lid: String = str(loc["id"])
		if not bool(loc["is_main"]) and owned_map.has(lid):
			var bp: Vector2 = _to_screen(loc["pos"] as Vector2)
			_draw_dashed_polyline(
				PackedVector2Array([pusat_screen, bp]),
				Color("#FFD166"),
				maxf(2.0, 3.0 * smin),
				6.0 * smin,
				6.0 * smin,
				-_anim_t * 24.0 * smin
			)

	# 8. Interactive Glowing District Pins (pusat_pecinan + 3 expansion branches)
	var f_dist: int = maxi(9, int(round(10.0 * clampf(smin * 1.15, 0.85, 1.2))))
	var f_sub: int = maxi(8, int(round(9.0 * clampf(smin * 1.15, 0.85, 1.2))))
	for loc in MAP_LOCATIONS:
		var lid: String = str(loc["id"])
		var is_main: bool = bool(loc["is_main"])
		var is_owned: bool = is_main or owned_map.has(lid)
		var is_sel: bool = (lid == selected_id)
		var is_hov: bool = (lid == hover_id)
		var p: Vector2 = _to_screen(loc["pos"] as Vector2)

		# Radar pulse ring on owned or selected nodes
		if is_owned or is_sel:
			var pr: float = fposmod(_anim_t * 0.9, 1.0)
			var ring_c: Color = Color(1.0, 0.82, 0.40, 1.0 - pr) if is_sel else Color(0.27, 0.82, 0.62, (1.0 - pr) * 0.72)
			draw_arc(p, (18.0 + pr * 24.0) * smin, 0.0, TAU, 24, ring_c, maxf(1.6, 2.5 * smin))

		# Espresso drop shadow
		_draw_ellipse_filled(p + Vector2(0.0, 17.0 * smin), 16.0 * smin, 6.0 * smin, Color(0.165, 0.102, 0.078, 0.48))

		# Warm Teak & Jade Emblem Pin
		var r: float = (22.0 if (is_sel or is_hov) else 18.0) * smin
		draw_circle(p, r, Color("#244A39") if is_owned else Color("#342218"))
		var stroke_c: Color = Color("#F5B841") if is_sel else (Color("#52B788") if is_owned else Color("#A86E3E"))
		draw_arc(p, r, 0.0, TAU, 22, stroke_c, (3.2 if is_sel else 2.2) * maxf(0.85, smin))

		var ic_sz: float = (20.0 if is_sel else 16.0) * maxf(0.85, smin)
		var ic_tex: Texture2D = PixelAtlas.get_icon(str(loc["icon"]))
		if ic_tex != null:
			draw_texture_rect(ic_tex, Rect2(p.x - ic_sz * 0.5, p.y - ic_sz * 0.5, ic_sz, ic_sz), false)

		# Clean Wood & Parchment Label Badge (clamped inside map bounds so text never breaks!)
		var sub_txt: String = "PUSAT AKTIF"
		if not is_main:
			if owned_map.has(lid):
				var proj: Dictionary = GameState.get_branch_daily_projection(owned_map[lid] as Dictionary)
				var net_k: int = int(round(float(proj.get("net", 0)) / 1000.0))
				sub_txt = "AKTIF (%s%drb/hr)" % ["+" if net_k >= 0 else "", net_k]
			else:
				var bdef: Dictionary = GameData.get_branch(lid)
				var open_c: int = int(bdef.get("open_cost", 0))
				sub_txt = ("TERSEDIA • %s" % GameState.format_short_rp(open_c)) if open_c > 0 else "TERSEDIA"

		var dist_txt: String = str(loc["district"])
		var w1: float = font.get_string_size(dist_txt, HORIZONTAL_ALIGNMENT_LEFT, -1, f_dist).x
		var w2: float = mono.get_string_size(sub_txt, HORIZONTAL_ALIGNMENT_LEFT, -1, f_sub).x
		var badge_w: float = maxf(w1, w2) + 18.0
		var badge_h: float = 28.0
		var lx: float = round(clampf(p.x - badge_w * 0.5, 6.0, maxf(6.0, w - badge_w - 6.0)))
		var ly: float = round(clampf(p.y + r + 4.0, 38.0, maxf(38.0, h - badge_h - 6.0)))
		var brect: Rect2 = Rect2(lx, ly, badge_w, badge_h)

		draw_rect(brect, Color("#4A2B18") if is_sel else Color(0.165, 0.102, 0.078, 0.94))
		draw_rect(brect, stroke_c, false, 1.6)
		var d_x: float = lx + (badge_w - w1) * 0.5
		var s_x: float = lx + (badge_w - w2) * 0.5
		draw_string(font, Vector2(d_x, ly + 12.0), dist_txt, HORIZONTAL_ALIGNMENT_LEFT, -1, f_dist, Color("#F4E7CB"))
		draw_string(mono, Vector2(s_x, ly + 24.0), sub_txt, HORIZONTAL_ALIGNMENT_LEFT, -1, f_sub, Color("#7BE3B3") if is_owned else Color("#FAD4A6"))

	# 9. Map Compass & Legend Tag Top-Left
	var leg_txt: String = "PETA KOTA NUSANTARA — KLIK LOKASI"
	var f_leg: int = maxi(9, int(round(10.5 * clampf(smin * 1.15, 0.85, 1.15))))
	var leg_w: float = minf(w - 20.0, font.get_string_size(leg_txt, HORIZONTAL_ALIGNMENT_LEFT, -1, f_leg).x + 38.0)
	var leg_r: Rect2 = Rect2(10.0, 10.0, leg_w, 26.0)
	draw_rect(leg_r, Color(0.165, 0.102, 0.078, 0.94))
	draw_rect(leg_r, Color("#D9A441"), false, 2.0)
	var comp_tex: Texture2D = PixelAtlas.get_icon("compass")
	if comp_tex != null:
		draw_texture_rect(comp_tex, Rect2(17.0, 15.0, 16.0, 16.0), false)
	draw_string(font, Vector2(38.0, 27.0), leg_txt, HORIZONTAL_ALIGNMENT_LEFT, int(leg_w - 42.0), f_leg, Color("#FAD4A6"))

# ==============================================================================
# ADDITIVE CITY LIGHTS & ACTIVE PIN HALO LAYER (gl_compatibility SAFE)
# ==============================================================================

func _draw_glow_layer() -> void:
	if _glow_layer == null or _glow_tex == null or size.x < 10.0 or size.y < 10.0:
		return
	var smin: float = minf(size.x / MAP_W, size.y / MAP_H)

	# 1. Subtle breathing warm city & district window glows
	for lamp in CITY_LAMP_SPOTS:
		var lp: Vector2 = _to_screen(lamp["pos"] as Vector2)
		var lcol: Color = lamp["col"] as Color
		var rad: float = float(lamp["r"]) * maxf(0.8, smin)
		var twinkle: float = 0.20 + sin(_anim_t * 2.1 + float(lamp["ph"])) * 0.06
		_glow_layer.draw_texture_rect(
			_glow_tex,
			Rect2(lp - Vector2(rad, rad), Vector2(rad * 2.0, rad * 2.0)),
			false,
			Color(lcol.r, lcol.g, lcol.b, twinkle)
		)

	# 2. Tiny warm headlights on the 14 moving traffic cars
	for car in _cars:
		var cp: Vector2 = _to_screen(get_car_position(car as Dictionary, _anim_t))
		var hrad: float = maxf(6.0, 9.0 * smin)
		var ccol: Color = car["col"] as Color
		_glow_layer.draw_texture_rect(
			_glow_tex,
			Rect2(cp - Vector2(hrad, hrad), Vector2(hrad * 2.0, hrad * 2.0)),
			false,
			Color(ccol.r, ccol.g, ccol.b, 0.20)
		)

	# 3. Soft pulsing halo on active/owned pins & prominent golden glow on selected pin
	var owned_ids: Dictionary = {}
	for ob in GameState.branches:
		owned_ids[str(ob["id"])] = true
	for loc in MAP_LOCATIONS:
		var lid: String = str(loc["id"])
		var is_owned: bool = bool(loc["is_main"]) or owned_ids.has(lid)
		var is_sel: bool = (lid == selected_id)
		var is_hov: bool = (lid == hover_id)
		if not (is_owned or is_sel or is_hov):
			continue
		var p: Vector2 = _to_screen(loc["pos"] as Vector2)
		var pulse: float = 1.0 + sin(_anim_t * 3.4 + (0.0 if is_sel else 1.5)) * 0.12
		var rad2: float = (44.0 if is_sel else (34.0 if is_hov else 30.0)) * maxf(0.85, smin) * pulse
		var gcol: Color = Color("#FFD166") if is_sel else (Color("#52B788") if is_owned else Color("#8CB8DE"))
		var ga: float = 0.42 if is_sel else (0.28 if is_hov else 0.22)
		_glow_layer.draw_texture_rect(
			_glow_tex,
			Rect2(p - Vector2(rad2, rad2), Vector2(rad2 * 2.0, rad2 * 2.0)),
			false,
			Color(gcol.r, gcol.g, gcol.b, ga)
		)

# ==============================================================================
# MINIATURE 3D PIXEL DISTRICT BUILDINGS
# ==============================================================================

func _draw_district_block(x: float, y: float, bw: float, bh: float, fill: Color, stroke: Color, label: String, sx: float, sy: float, mono: Font) -> void:
	var r: Rect2 = Rect2(x * sx, y * sy, bw * sx, bh * sy)
	draw_rect(r, fill)
	draw_rect(r, Color(stroke.r, stroke.g, stroke.b, 0.36), false, 1.5)
	var fsz: int = maxi(8, int(round(9.0 * clampf(minf(sx, sy) * 1.15, 0.85, 1.15))))
	draw_string(mono, Vector2(r.position.x + 8.0 * sx, r.position.y + 14.0 * sy), label, HORIZONTAL_ALIGNMENT_LEFT, int(r.size.x - 12.0), fsz, Color(0.957, 0.937, 0.902, 0.42))

func _draw_mini_shophouse(x: float, y: float, roof_col: Color, wall_col: Color, sx: float, sy: float) -> void:
	draw_rect(Rect2((x - 1.0) * sx, (y - 1.0) * sy, 28.0 * sx, 20.0 * sy), OUTLINE)
	draw_rect(Rect2(x * sx, y * sy, 26.0 * sx, 18.0 * sy), wall_col)
	draw_rect(Rect2((x - 3.0) * sx, (y - 7.0) * sy, 32.0 * sx, 10.0 * sy), OUTLINE)
	draw_rect(Rect2((x - 2.0) * sx, (y - 6.0) * sy, 30.0 * sx, 8.0 * sy), roof_col)
	draw_rect(Rect2((x + 5.0) * sx, (y + 5.0) * sy, 6.0 * sx, 6.0 * sy), Color("#FFD166"))
	draw_rect(Rect2((x + 15.0) * sx, (y + 5.0) * sy, 6.0 * sx, 6.0 * sy), Color("#FFD166"))

func _draw_mini_campus(x: float, y: float, sx: float, sy: float) -> void:
	draw_rect(Rect2((x - 1.0) * sx, (y - 1.0) * sy, 44.0 * sx, 22.0 * sy), OUTLINE)
	draw_rect(Rect2(x * sx, y * sy, 42.0 * sx, 20.0 * sy), Color("#CBD5E1"))
	draw_rect(Rect2((x - 4.0) * sx, (y - 7.0) * sy, 50.0 * sx, 10.0 * sy), OUTLINE)
	draw_rect(Rect2((x - 3.0) * sx, (y - 6.0) * sy, 48.0 * sx, 8.0 * sy), Color("#1D4E89"))
	for i in range(4):
		draw_rect(Rect2((x + 4.0 + float(i) * 9.0) * sx, (y + 6.0) * sy, 5.0 * sx, 8.0 * sy), Color("#93C5FD"))

func _draw_mini_skyscrapers(x: float, y: float, sx: float, sy: float) -> void:
	var towers: Array = [
		[0.0, -18.0, 18.0, 48.0, Color("#334155")],
		[20.0, -28.0, 22.0, 58.0, Color("#1E293B")],
		[44.0, -10.0, 16.0, 40.0, Color("#475569")],
	]
	for t in towers:
		var tx: float = x + float(t[0])
		var ty: float = y + float(t[1])
		var tw: float = float(t[2])
		var th: float = float(t[3])
		draw_rect(Rect2((tx - 1.0) * sx, (ty - 1.0) * sy, (tw + 2.0) * sx, (th + 2.0) * sy), OUTLINE)
		draw_rect(Rect2(tx * sx, ty * sy, tw * sx, th * sy), t[4] as Color)
		var wy: float = ty + 5.0
		while wy < ty + th - 6.0:
			draw_rect(Rect2((tx + 3.0) * sx, wy * sy, (tw - 6.0) * sx, 3.0 * sy), Color(0.49, 0.78, 0.97, 0.56))
			wy += 8.0

func _draw_mini_warehouse(x: float, y: float, sx: float, sy: float) -> void:
	draw_rect(Rect2((x - 1.0) * sx, (y - 1.0) * sy, 40.0 * sx, 22.0 * sy), OUTLINE)
	draw_rect(Rect2(x * sx, y * sy, 38.0 * sx, 20.0 * sy), Color("#3F4F47"))
	draw_rect(Rect2((x - 3.0) * sx, (y - 6.0) * sy, 44.0 * sx, 8.0 * sy), OUTLINE)
	draw_rect(Rect2((x - 2.0) * sx, (y - 5.0) * sy, 42.0 * sx, 6.0 * sy), Color("#2DC653"))
	draw_rect(Rect2((x + 6.0) * sx, (y + 8.0) * sy, 10.0 * sx, 12.0 * sy), Color("#FFD166"))
	draw_rect(Rect2((x + 22.0) * sx, (y + 8.0) * sy, 10.0 * sx, 12.0 * sy), Color("#FFD166"))
