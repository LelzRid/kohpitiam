class_name MinigameVisualKit
extends RefCounted
## KOHPITIAM — Shared Hi-Bit Pixel Art Visual & Native Godot 4.8 Game-Feel Toolkit for All 12 Minigames
## 1:1 Web Parity + Native Godot 4.8 (gl_compatibility) Upgrade:
## - Warm Outline & 5 Locked Indonesian Mood Palettes (dawn, morning, golden, night, bank)
## - Procedural Pixel Frames, Wood Grain, Comic Starbursts, Smear Arcs, Monochrome Impact Frame
## - Reusable NativeStageRig: Isolated SubViewport + Camera2D (shake, zoom punch, tilt) + GPUParticles2D Burst Pool
##   + GL-Compatibility Hitstop/Impact Shader (safe local hitstop, never locks Engine.time_scale) + Floating Damage/Score
## - Reusable DiegeticTimerBar Control & Combo Meter
## - GameFeelState (Hitstop, Directional Shake, Squash & Stretch, Particles, Float Popups, Smears)

const HITSTOP_SHADER_PATH: String = "res://assets/shaders/minigame_hitstop.gdshader"

const OUTLINE_PRIMARY: Color = Color("#2A1A14")
const OUTLINE_SECONDARY: Color = Color("#472B1F")
const WOOD_MID: Color = Color("#7A4A28")
const WOOD_HI: Color = Color("#A86E3E")
const WOOD_FRAME: Color = Color("#4A2B18")
const OUTLINE_NIGHT: Color = Color("#1D1D2E")
const SHADOW_WARM: Color = Color(0.165, 0.102, 0.078, 0.38)
const CREAM: Color = Color("#F4E7CB")
const PAPER: Color = Color("#E8D5AE")
const BRASS: Color = Color("#D9A441")
const GOLD_BRIGHT: Color = Color("#FAD4A6")

static var _burst_tex_cache: ImageTexture = null
static var _radial_light_tex_cache: GradientTexture2D = null
static var _cone_light_tex_cache: ImageTexture = null

static func create_hitstop_material() -> ShaderMaterial:
	var mat: ShaderMaterial = ShaderMaterial.new()
	var sh: Shader = load(HITSTOP_SHADER_PATH) as Shader
	if sh != null:
		mat.shader = sh
	return mat

static func get_radial_light_texture() -> GradientTexture2D:
	if _radial_light_tex_cache != null:
		return _radial_light_tex_cache
	var grad: Gradient = Gradient.new()
	grad.offsets = PackedFloat32Array([0.0, 0.35, 0.72, 1.0])
	grad.colors = PackedColorArray([
		Color(1.0, 1.0, 1.0, 1.0),
		Color(1.0, 1.0, 1.0, 0.65),
		Color(1.0, 1.0, 1.0, 0.18),
		Color(1.0, 1.0, 1.0, 0.0),
	])
	var tex: GradientTexture2D = GradientTexture2D.new()
	tex.gradient = grad
	tex.fill = GradientTexture2D.FILL_RADIAL
	tex.fill_from = Vector2(0.5, 0.5)
	tex.fill_to = Vector2(0.5, 0.0)
	tex.width = 128
	tex.height = 128
	_radial_light_tex_cache = tex
	return _radial_light_tex_cache

static func get_cone_light_texture() -> ImageTexture:
	if _cone_light_tex_cache != null:
		return _cone_light_tex_cache
	# Directional headlight cone pointing +X from center (64, 64)
	var sz: int = 128
	var img: Image = Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	var origin: Vector2 = Vector2(64.0, 64.0)
	for y in range(sz):
		for x in range(sz):
			var d: Vector2 = Vector2(float(x), float(y)) - origin
			var dist: float = d.length()
			if dist < 1.0 or dist > 62.0:
				continue
			var ang: float = absf(atan2(d.y, d.x))
			if ang > 0.62:
				continue
			var ang_fall: float = clampf(1.0 - (ang / 0.62), 0.0, 1.0)
			var dist_fall: float = clampf(1.0 - (dist / 62.0), 0.0, 1.0)
			var a: float = pow(ang_fall, 1.4) * pow(dist_fall, 1.15)
			if a > 0.01:
				img.set_pixel(x, y, Color(1.0, 1.0, 1.0, a))
	_cone_light_tex_cache = ImageTexture.create_from_image(img)
	return _cone_light_tex_cache

static func get_burst_particle_texture() -> ImageTexture:
	if _burst_tex_cache != null:
		return _burst_tex_cache
	var img: Image = Image.create(8, 8, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	# Crisp 6x6 warm pixel diamond/square with subtle outline for hi-bit bursts
	for y in range(1, 7):
		for x in range(1, 7):
			var edge: bool = (x == 1 or x == 6 or y == 1 or y == 6)
			if edge and ((x == 1 or x == 6) and (y == 1 or y == 6)):
				continue
			img.set_pixel(x, y, Color(0.20, 0.12, 0.09, 0.85) if edge else Color(1.0, 1.0, 1.0, 1.0))
	_burst_tex_cache = ImageTexture.create_from_image(img)
	return _burst_tex_cache

const MOOD_PALETTES: Dictionary = {
	"dawn": {
		"sky_top": Color("#2B3E63"), "sky_mid": Color("#6E7DA2"), "horizon": Color("#E89B6C"),
		"cloud": Color("#FAD4A6"), "shadow_arch": Color("#2A2538"), "lantern": Color("#F5B841"),
		"tint": Color(0.91, 0.61, 0.42, 0.12), "god_ray": Color(0.98, 0.83, 0.65, 0.16),
	},
	"morning": {
		"sky_top": Color("#5E8AB4"), "sky_mid": Color("#B8D4DE"), "horizon": Color("#FFF1C2"),
		"cloud": Color("#FFF8E4"), "shadow_arch": Color("#3A241A"), "lantern": Color("#F2BE4B"),
		"tint": Color(1.0, 0.91, 0.66, 0.10), "god_ray": Color(1.0, 0.94, 0.76, 0.18),
	},
	"golden": {
		"sky_top": Color("#4A426E"), "sky_mid": Color("#C86452"), "horizon": Color("#F2A65A"),
		"cloud": Color("#FFD88A"), "shadow_arch": Color("#3B2938"), "lantern": Color("#FFD166"),
		"tint": Color(0.91, 0.49, 0.22, 0.18), "god_ray": Color(1.0, 0.85, 0.54, 0.22),
	},
	"night": {
		"sky_top": Color("#182238"), "sky_mid": Color("#243452"), "horizon": Color("#3C5173"),
		"cloud": Color("#8CB8DE"), "shadow_arch": Color("#141B2D"), "lantern": Color("#FFCA5C"),
		"tint": Color(0.08, 0.13, 0.23, 0.34), "god_ray": Color(0.55, 0.72, 0.87, 0.12),
	},
	"bank": {
		"sky_top": Color("#1E2836"), "sky_mid": Color("#2A394C"), "horizon": Color("#4E2B1E"),
		"cloud": Color("#90B4D8"), "shadow_arch": Color("#17202C"), "lantern": Color("#F4DC9A"),
		"tint": Color(0.09, 0.13, 0.20, 0.24), "god_ray": Color(0.96, 0.86, 0.60, 0.16),
	},
}

static func get_mood_palette(mood: String = "morning") -> Dictionary:
	return MOOD_PALETTES.get(mood, MOOD_PALETTES["morning"])

# ==============================================================================
# PROCEDURAL PIXEL DRAWING PRIMITIVES
# ==============================================================================

static func draw_warm_pixel_frame(canvas: CanvasItem, rect: Rect2, fill: Color = Color("#38261B"), border: Color = WOOD_FRAME, bevel: Color = WOOD_HI, shadow: bool = true) -> void:
	var rx: float = round(rect.position.x)
	var ry: float = round(rect.position.y)
	var rw: float = round(rect.size.x)
	var rh: float = round(rect.size.y)
	if shadow:
		canvas.draw_rect(Rect2(rx + 3, ry + 4, rw, rh), SHADOW_WARM)
	canvas.draw_rect(Rect2(rx - 2, ry - 2, rw + 4, rh + 4), OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(rx, ry, rw, rh), border)
	canvas.draw_rect(Rect2(rx + 2, ry + 2, maxf(0.0, rw - 4), 2), bevel)
	canvas.draw_rect(Rect2(rx + 2, ry + 2, 2, maxf(0.0, rh - 4)), bevel)
	canvas.draw_rect(Rect2(rx + 4, ry + 4, maxf(0.0, rw - 8), maxf(0.0, rh - 8)), fill)

static func draw_wood_grain_rect(canvas: CanvasItem, rect: Rect2, base: Color = Color("#6B3F24"), light: Color = Color("#8C5834"), plank_h: float = 22.0) -> void:
	canvas.draw_rect(rect, base)
	var count: int = int(ceil(rect.size.y / maxf(8.0, plank_h)))
	for p in range(count):
		var py: float = rect.position.y + float(p) * plank_h
		var ph: float = minf(plank_h, rect.end.y - py)
		if ph <= 0.0:
			break
		var wash: Color = Color(1.0, 0.89, 0.70, 0.05) if p % 2 == 0 else Color(0.16, 0.10, 0.08, 0.08)
		canvas.draw_rect(Rect2(rect.position.x, py, rect.size.x, ph), wash)
		canvas.draw_rect(Rect2(rect.position.x, py + 2.0, rect.size.x, 2.0), Color(light.r, light.g, light.b, 0.45))
		canvas.draw_rect(Rect2(rect.position.x, py + ph - 2.0, rect.size.x, 2.0), OUTLINE_PRIMARY)

static func draw_mood_backdrop(canvas: CanvasItem, w: float, h: float, mood: String = "dawn", t: float = 0.0) -> void:
	var pal: Dictionary = get_mood_palette(mood)
	var top_c: Color = pal["sky_top"] as Color
	var mid_c: Color = pal["sky_mid"] as Color
	var hor_c: Color = pal["horizon"] as Color
	var bands: int = 8
	for i in range(bands):
		var frac: float = float(i) / float(bands - 1)
		var col: Color = top_c.lerp(mid_c, frac * 2.0) if frac < 0.5 else mid_c.lerp(hor_c, (frac - 0.5) * 2.0)
		var by: float = (h * float(i)) / float(bands)
		var bh: float = ceil(h / float(bands)) + 1.0
		canvas.draw_rect(Rect2(0.0, by, w, bh), col)

	# Soft drifting pixel clouds
	var cl_col: Color = pal["cloud"] as Color
	for i in range(4):
		var cx: float = fposmod(float(i * 220) + t * (6.0 + float(i) * 1.6), w + 140.0) - 70.0
		var cy: float = 18.0 + float((i * 23) % 52)
		var cw: float = 76.0 + float(i % 3) * 26.0
		canvas.draw_rect(Rect2(cx, cy, cw, 12.0), Color(cl_col.r, cl_col.g, cl_col.b, 0.22))
		canvas.draw_rect(Rect2(cx + 12.0, cy - 7.0, cw - 24.0, 8.0), Color(cl_col.r, cl_col.g, cl_col.b, 0.18))

	# Slanted volumetric god rays
	var ray_c: Color = pal["god_ray"] as Color
	for i in range(3):
		var rx: float = w * (0.18 + float(i) * 0.30) + sin(t * 0.4 + float(i)) * 12.0
		var poly: PackedVector2Array = PackedVector2Array([
			Vector2(rx, 0.0), Vector2(rx + 46.0, 0.0),
			Vector2(rx + 120.0, h), Vector2(rx + 42.0, h),
		])
		canvas.draw_colored_polygon(poly, ray_c)

static func draw_comic_starburst(canvas: CanvasItem, center: Vector2, outer_r: float, inner_r: float, spikes: int, fill: Color, stroke: Color) -> void:
	var pts: PackedVector2Array = PackedVector2Array()
	var n: int = maxi(4, spikes) * 2
	for i in range(n):
		var r: float = outer_r if i % 2 == 0 else inner_r
		var a: float = (float(i) * PI) / float(maxi(4, spikes))
		pts.append(center + Vector2(cos(a) * r, sin(a) * r))
	canvas.draw_colored_polygon(pts, fill)
	pts.append(pts[0])
	canvas.draw_polyline(pts, stroke, 2.2, true)

static func draw_orbiting_stars(canvas: CanvasItem, center: Vector2, rx: float, ry: float, t: float, count: int = 3) -> void:
	for i in range(count):
		var ang: float = t * 7.5 + (float(i) * TAU) / float(maxi(1, count))
		var p: Vector2 = center + Vector2(cos(ang) * rx, sin(ang) * ry)
		draw_comic_starburst(canvas, p, 8.0, 3.5, 5, Color("#FFE066"), Color("#9A5B08"))

static func draw_smear_arc(canvas: CanvasItem, pos: Vector2, angle: float, progress: float, col: Color, kind: String = "bonk") -> void:
	if progress <= 0.0 or progress >= 1.0:
		return
	var env: float = 1.0 - progress
	match kind:
		"scissor":
			# Crisp twin diagonal slash smear
			var len_s: float = 52.0 * (0.5 + progress * 0.7)
			var d1: Vector2 = Vector2(cos(angle + 0.35), sin(angle + 0.35)) * len_s
			var d2: Vector2 = Vector2(cos(angle - 0.35), sin(angle - 0.35)) * len_s
			canvas.draw_line(pos - d1, pos + d1, Color(col.r, col.g, col.b, env), 6.0 * env, true)
			canvas.draw_line(pos - d2, pos + d2, Color(1.0, 0.98, 0.88, env), 4.0 * env, true)
		"gavel":
			# Concentric radial impact shockwave rings
			var rad: float = 16.0 + progress * 58.0
			canvas.draw_arc(pos, rad, 0.0, TAU, 28, Color(col.r, col.g, col.b, env * 0.9), 4.5 * env, true)
			canvas.draw_arc(pos, rad * 0.62, 0.0, TAU, 20, Color(1.0, 0.96, 0.82, env * 0.7), 2.5 * env, true)
		_:
			# Classic curved anime bonk / broom sweep smear arc
			var rad2: float = 28.0 + progress * 22.0
			var span: float = 1.75 * env
			canvas.draw_arc(pos, rad2, angle - span, angle + span, 18, Color(col.r, col.g, col.b, env * 0.92), 10.0 * env, true)
			canvas.draw_arc(pos, rad2 - 4.0, angle - span * 0.8, angle + span * 0.8, 16, Color(1.0, 0.98, 0.88, env * 0.85), 4.0 * env, true)

static func draw_impact_frame(canvas: CanvasItem, w: float, h: float, alpha: float) -> void:
	if alpha <= 0.01:
		return
	var a: float = clampf(alpha, 0.0, 0.88)
	canvas.draw_rect(Rect2(0, 0, w, h), Color(0.98, 0.95, 0.88, a * 0.65))
	# Radial high-contrast impact speedlines
	var c: Vector2 = Vector2(w * 0.5, h * 0.5)
	var r_out: float = maxf(w, h) * 0.8
	var r_in: float = minf(w, h) * 0.22
	for i in range(20):
		var ang: float = (float(i) / 20.0) * TAU
		canvas.draw_line(c + Vector2(cos(ang), sin(ang)) * r_in, c + Vector2(cos(ang), sin(ang)) * r_out, Color(0.10, 0.06, 0.05, a * 0.8), 3.0)

static func draw_diegetic_timer_bar(canvas: CanvasItem, rect: Rect2, ratio: float, urgent: bool = false, accent: String = "gold", label: String = "", t: float = 0.0) -> void:
	var clamped: float = clampf(ratio, 0.0, 1.0)
	draw_warm_pixel_frame(
		canvas, rect, Color("#20130C"),
		Color("#8C2323") if urgent else WOOD_FRAME,
		Color("#F29494") if urgent else BRASS,
		false
	)
	var ix: float = rect.position.x + 4.0
	var iy: float = rect.position.y + 4.0
	var iw: float = maxf(0.0, rect.size.x - 8.0)
	var ih: float = maxf(4.0, rect.size.y - 8.0)
	var fw: float = round(iw * clamped)
	if fw > 0.0:
		var col_main: Color = (Color("#E85D5D") if sin(t * 12.0) > 0.0 else Color("#C93B3B")) if urgent else (Color("#45D19E") if accent == "cyan" else BRASS)
		var col_hi: Color = Color("#FFB0B0") if urgent else (Color("#A7F3D0") if accent == "cyan" else Color("#FFF1C9"))
		canvas.draw_rect(Rect2(ix, iy, fw, ih), col_main)
		canvas.draw_rect(Rect2(ix, iy, fw, 2.0), col_hi)

	# Calibration notches every 10%
	for i in range(1, 10):
		var nx: float = ix + round((iw * float(i)) / 10.0)
		canvas.draw_rect(Rect2(nx, iy, 2.0, ih), Color(0.165, 0.102, 0.078, 0.55))

	if not label.is_empty():
		var mono: Font = ThemeBuilder.get_font_mono(700)
		var lw: float = mono.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, 11).x
		var tx: float = rect.end.x - lw - 7.0
		var ty: float = rect.end.y - 4.0
		canvas.draw_string(mono, Vector2(tx + 1.0, ty + 1.0), label, HORIZONTAL_ALIGNMENT_LEFT, -1, 11, OUTLINE_PRIMARY)
		canvas.draw_string(mono, Vector2(tx, ty), label, HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#FFD6D6") if urgent else Color("#FFF8E4"))

static func draw_diegetic_combo_meter(canvas: CanvasItem, center: Vector2, combo: int, squash: Vector2 = Vector2.ONE, show_idle: bool = false) -> void:
	if combo < 2 and not show_idle:
		return
	var fill: Color = Color("#7A2E1B") if combo >= 6 else (Color("#5C3A21") if combo >= 4 else Color("#244A3A"))
	var bevel: Color = Color("#FFD166") if combo >= 6 else (Color("#F5B841") if combo >= 4 else Color("#52B788"))
	var tcol: Color = Color("#FFF1C9") if combo >= 6 else (Color("#FAD4A6") if combo >= 4 else Color("#8BF5CB"))
	var bw: float = 128.0 * squash.x
	var bh: float = 28.0 * squash.y
	var r: Rect2 = Rect2(center.x - bw * 0.5, center.y - bh * 0.5, bw, bh)
	draw_warm_pixel_frame(canvas, r, fill, WOOD_FRAME, bevel, true)
	var mono: Font = ThemeBuilder.get_font_mono(700)
	var txt: String = "COMBO x%d" % combo
	var tw: float = mono.get_string_size(txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x
	var ftex: Texture2D = PixelAtlas.get_icon("fire")
	if ftex != null:
		canvas.draw_texture_rect(ftex, Rect2(center.x - tw * 0.5 - 12.0, center.y - 7.0, 14.0, 14.0), false)
	canvas.draw_string(mono, Vector2(center.x - tw * 0.5 + 7.0, center.y + 5.0), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 12, OUTLINE_PRIMARY)
	canvas.draw_string(mono, Vector2(center.x - tw * 0.5 + 6.0, center.y + 4.0), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 12, tcol)

# ==============================================================================
# REUSABLE GAME-FEEL STATE ENGINE (HITSTOP, SHAKE, SQUASH, PARTICLES, SMEARS)
# ==============================================================================

class GameFeelState extends RefCounted:
	var hitstop_ms: float = 0.0
	var hitstop_max_ms: float = 60.0
	var shake_vec: Vector2 = Vector2.ZERO
	var shake_time: float = 0.0
	var shake_dur: float = 0.18
	var impact_frame_t: float = 0.0
	var impact_frame_dur: float = 0.08
	var impact_accent: Color = GOLD_BRIGHT
	var flash_t: float = 0.0
	var flash_dur: float = 0.16
	var flash_color: Color = GOLD_BRIGHT
	var cam_zoom_punch: float = 0.0
	var cam_tilt_impulse: float = 0.0
	var squashes: Dictionary = {} # id -> { sx, sy, t, dur }
	var particles: Array = []
	var floats: Array = []
	var smears: Array = []
	var _attached_rig: NativeStageRig = null

	func attach_rig(rig: NativeStageRig) -> void:
		_attached_rig = rig

	func trigger_hitstop(ms: float = 60.0) -> void:
		var clamped_ms: float = clampf(ms, 30.0, 95.0)
		hitstop_ms = maxf(hitstop_ms, clamped_ms)
		hitstop_max_ms = maxf(hitstop_max_ms, clamped_ms)

	func trigger_shake(dx: float = 6.0, dy: float = 3.0, dur: float = 0.18) -> void:
		shake_vec = Vector2(dx, dy)
		shake_dur = maxf(0.06, dur)
		shake_time = shake_dur

	func trigger_zoom_punch(amount: float = 0.045, tilt_rad: float = 0.0) -> void:
		cam_zoom_punch = maxf(cam_zoom_punch, clampf(amount, 0.0, 0.14))
		if absf(tilt_rad) > 0.0001:
			cam_tilt_impulse = clampf(tilt_rad, -0.05, 0.05)

	func trigger_flash(col: Color = GOLD_BRIGHT, dur: float = 0.15) -> void:
		flash_color = col
		flash_dur = maxf(0.05, dur)
		flash_t = flash_dur

	func trigger_impact_frame(dur: float = 0.08, accent: Color = GOLD_BRIGHT) -> void:
		impact_frame_dur = maxf(0.04, dur)
		impact_frame_t = impact_frame_dur
		impact_accent = accent
		trigger_zoom_punch(0.055)

	func trigger_squash(id: String = "main", sx: float = 1.22, sy: float = 0.82, dur: float = 0.22) -> void:
		squashes[id] = {"sx": sx, "sy": sy, "t": 0.0, "dur": maxf(0.08, dur)}

	func sample_squash(id: String = "main") -> Vector2:
		if not squashes.has(id):
			return Vector2.ONE
		var s: Dictionary = squashes[id]
		var p: float = clampf(float(s["t"]) / float(s["dur"]), 0.0, 1.0)
		var decay: float = exp(-p * 5.2) * cos(p * PI * 2.2)
		return Vector2(1.0 + (float(s["sx"]) - 1.0) * decay, 1.0 + (float(s["sy"]) - 1.0) * decay)

	func spawn_particles(pos: Vector2, preset: String = "spark", count: int = 10) -> void:
		if _attached_rig != null and is_instance_valid(_attached_rig):
			_attached_rig.spawn_gpu_burst(pos, preset, count)
		var palettes: Dictionary = {
			"spark": [Color("#FFF1C9"), Color("#F5B841"), Color("#E88835")],
			"dust": [Color("#E8D5AE"), Color("#CBB79C"), Color("#9E8568")],
			"paper": [Color("#FFF9EB"), Color("#F4E7CB"), Color("#D9A441")],
			"good": [Color("#8BF5CB"), Color("#52B788"), Color("#FAD4A6")],
			"bad": [Color("#FF9C9C"), Color("#E85D5D"), Color("#F2A65A")],
			"steam": [Color("#FFF8E8"), Color("#E8DEC8"), Color("#CBD5E1")],
			"electric": [Color("#BAE6FD"), Color("#38BDF8"), Color("#FAD4A6")],
			"ink": [Color("#2B1C14"), Color("#B8332A"), Color("#D9A441")],
		}
		var cols: Array = palettes.get(preset, palettes["spark"])
		var n: int = clampi(count, 1, 36)
		for i in range(n):
			var ang: float = (TAU * float(i)) / float(n) + randf_range(-0.32, 0.32)
			var spd: float = randf_range(24.0, 78.0) if (preset == "dust" or preset == "steam") else randf_range(75.0, 210.0)
			var grav: float = -45.0 if preset == "steam" else (140.0 if preset == "paper" else 340.0)
			var ml: float = randf_range(0.34, 0.62)
			particles.append({
				"pos": pos,
				"vel": Vector2(cos(ang) * spd, sin(ang) * spd - (65.0 if preset == "paper" else 35.0)),
				"grav": grav,
				"size": 5.0 if preset == "paper" else float(3 + (i % 2) * 2),
				"col": cols[i % cols.size()],
				"life": ml,
				"max_life": ml,
			})

	func spawn_float(pos: Vector2, text: String, col: Color = GOLD_BRIGHT, fsize: int = 15, dur: float = 0.72) -> void:
		floats.append({
			"pos": pos, "text": text, "col": col, "size": fsize,
			"vy": -54.0, "life": dur, "max_life": dur, "pop_t": 0.0,
		})

	func spawn_smear(pos: Vector2, angle: float = 0.0, kind: String = "bonk", col: Color = Color("#FFD166"), dur: float = 0.22) -> void:
		smears.append({
			"pos": pos, "angle": angle, "kind": kind, "col": col,
			"t": 0.0, "dur": maxf(0.08, dur),
		})

	func step(raw_dt: float) -> float:
		var dt: float = clampf(raw_dt, 0.0, 0.08)
		var dt_ms: float = dt * 1000.0

		if shake_time > 0.0:
			shake_time = maxf(0.0, shake_time - dt)
		if impact_frame_t > 0.0:
			impact_frame_t = maxf(0.0, impact_frame_t - dt)
		if flash_t > 0.0:
			flash_t = maxf(0.0, flash_t - dt)
		if cam_zoom_punch > 0.0:
			cam_zoom_punch = lerpf(cam_zoom_punch, 0.0, clampf(dt * 12.0, 0.0, 1.0))
			if cam_zoom_punch < 0.001:
				cam_zoom_punch = 0.0
		if absf(cam_tilt_impulse) > 0.0005:
			cam_tilt_impulse = lerpf(cam_tilt_impulse, 0.0, clampf(dt * 10.0, 0.0, 1.0))
		else:
			cam_tilt_impulse = 0.0

		var dead_sq: Array = []
		for k in squashes.keys():
			var s: Dictionary = squashes[k]
			s["t"] = float(s["t"]) + dt
			if float(s["t"]) >= float(s["dur"]):
				dead_sq.append(k)
		for k in dead_sq:
			squashes.erase(k)

		for i in range(particles.size() - 1, -1, -1):
			var p: Dictionary = particles[i]
			p["life"] = float(p["life"]) - dt
			if float(p["life"]) <= 0.0:
				particles.remove_at(i)
				continue
			var v: Vector2 = p["vel"] as Vector2
			v.y += float(p["grav"]) * dt
			p["vel"] = v
			p["pos"] = (p["pos"] as Vector2) + v * dt

		for i in range(floats.size() - 1, -1, -1):
			var f: Dictionary = floats[i]
			f["life"] = float(f["life"]) - dt
			f["pop_t"] = float(f.get("pop_t", 0.0)) + dt
			if float(f["life"]) <= 0.0:
				floats.remove_at(i)
				continue
			var fp: Vector2 = f["pos"] as Vector2
			fp.y += float(f["vy"]) * dt
			f["pos"] = fp
			f["vy"] = float(f["vy"]) * 0.93

		for i in range(smears.size() - 1, -1, -1):
			var sm: Dictionary = smears[i]
			sm["t"] = float(sm["t"]) + dt
			if float(sm["t"]) >= float(sm["dur"]):
				smears.remove_at(i)

		if hitstop_ms > 0.0:
			if dt_ms <= hitstop_ms:
				hitstop_ms -= dt_ms
				return 0.0
			var rem: float = (dt_ms - hitstop_ms) / 1000.0
			hitstop_ms = 0.0
			return rem
		return dt

	var shake_offset: Vector2:
		get:
			return get_shake_offset()

	func get_shake_offset() -> Vector2:
		if shake_time <= 0.0:
			return Vector2.ZERO
		var ratio: float = shake_time / shake_dur
		var osc: float = sin(ratio * PI * 5.0)
		return shake_vec * (ratio * osc)

	func is_hitstopped() -> bool:
		return hitstop_ms > 0.0

	func get_hitstop_ratio() -> float:
		if hitstop_ms <= 0.0 or hitstop_max_ms <= 0.001:
			return 0.0
		return clampf(hitstop_ms / hitstop_max_ms, 0.0, 1.0)

	func get_counts() -> Dictionary:
		return {"particles": particles.size(), "floats": floats.size(), "smears": smears.size(), "squashes": squashes.size()}

	func draw_all(canvas: CanvasItem, stage_size: Vector2 = Vector2.ZERO, _accent: Color = GOLD_BRIGHT) -> void:
		var sz: Vector2 = stage_size
		if sz == Vector2.ZERO and canvas is Control:
			sz = (canvas as Control).size
		render(canvas, sz.x, sz.y)

	func render(canvas: CanvasItem, w: float, h: float, skip_gpu_handled: bool = false) -> void:
		for sm in smears:
			var pr: float = clampf(float(sm["t"]) / float(sm["dur"]), 0.0, 1.0)
			MinigameVisualKit.draw_smear_arc(canvas, sm["pos"] as Vector2, float(sm["angle"]), pr, sm["col"] as Color, str(sm["kind"]))

		if not skip_gpu_handled:
			for p in particles:
				var a: float = clampf(float(p["life"]) / float(p["max_life"]), 0.0, 1.0)
				var pos: Vector2 = p["pos"] as Vector2
				var sz: float = float(p["size"])
				var c: Color = p["col"] as Color
				canvas.draw_rect(Rect2(pos.x - 1.0, pos.y - 1.0, sz + 2.0, sz + 2.0), Color(OUTLINE_PRIMARY.r, OUTLINE_PRIMARY.g, OUTLINE_PRIMARY.b, a))
				canvas.draw_rect(Rect2(pos.x, pos.y, sz, sz), Color(c.r, c.g, c.b, a))

		var mono: Font = ThemeBuilder.get_font_mono(700)
		for f in floats:
			var a2: float = clampf(float(f["life"]) / (float(f["max_life"]) * 0.45), 0.0, 1.0)
			var pop_t: float = float(f.get("pop_t", 0.2))
			var pop_scale: float = 1.0 + maxf(0.0, 1.0 - pop_t / 0.14) * 0.28
			var pos2: Vector2 = f["pos"] as Vector2
			var txt: String = str(f["text"])
			var fsz: int = int(round(float(int(f["size"])) * pop_scale))
			var tw: float = mono.get_string_size(txt, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz).x
			var c2: Color = f["col"] as Color
			# Crisp outlined floating damage / score badge
			var rx: float = round(pos2.x - tw * 0.5)
			var ry: float = round(pos2.y)
			for off in [Vector2(-1, 0), Vector2(1, 0), Vector2(0, -1), Vector2(0, 1), Vector2(2, 2)]:
				canvas.draw_string(mono, Vector2(rx, ry) + (off as Vector2), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color(OUTLINE_PRIMARY.r, OUTLINE_PRIMARY.g, OUTLINE_PRIMARY.b, a2))
			canvas.draw_string(mono, Vector2(rx, ry), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color(c2.r, c2.g, c2.b, a2))

		if not skip_gpu_handled and impact_frame_t > 0.0:
			MinigameVisualKit.draw_impact_frame(canvas, w, h, impact_frame_t / impact_frame_dur)

# ==============================================================================
# REUSABLE DIEGETIC TIMER BAR CONTROL
# ==============================================================================

class DiegeticTimerBar extends Control:
	var ratio: float = 1.0
	var urgent: bool = false
	var accent: String = "gold"
	var label_text: String = ""
	var anim_t: float = 0.0

	func _init(p_accent: String = "gold") -> void:
		accent = p_accent
		custom_minimum_size = Vector2(120, 16)
		size_flags_horizontal = Control.SIZE_EXPAND_FILL
		mouse_filter = Control.MOUSE_FILTER_IGNORE

	func set_state(p_ratio: float, p_urgent: bool, p_label: String, dt: float = 0.016) -> void:
		ratio = clampf(p_ratio, 0.0, 1.0)
		urgent = p_urgent
		label_text = p_label
		anim_t += dt
		queue_redraw()

	func _draw() -> void:
		if size.x < 12.0 or size.y < 6.0:
			return
		MinigameVisualKit.draw_diegetic_timer_bar(
			self,
			Rect2(Vector2.ZERO, size),
			ratio,
			urgent,
			accent,
			label_text,
			anim_t
		)

# ==============================================================================
# REUSABLE NATIVE GODOT 4.8 MINIGAME STAGE RIG
# (SubViewport + Camera2D Shake/Zoom/Tilt + GPUParticles2D Burst Pool + Hitstop Shader)
# ==============================================================================

class NativeStageRig extends Control:
	signal stage_draw(canvas: Node2D)
	signal overlay_draw(canvas: Node2D)

	var logical_size: Vector2 = Vector2(820.0, 430.0)
	var viewport: SubViewport = null
	var world_root: Node2D = null
	var scene_canvas: Node2D = null
	var fx_canvas: Node2D = null
	var particles_root: Node2D = null
	var lighting_root: Node2D = null
	var ambient_modulate: CanvasModulate = null
	var point_lights: Array = [] # Array[PointLight2D]
	var burst_pool: Array = [] # Array[GPUParticles2D]
	var camera: Camera2D = null
	var display: TextureRect = null
	var hitstop_mat: ShaderMaterial = null
	var diegetic_timer: DiegeticTimerBar = null

	var _burst_cursor: int = 0
	var _shader_time: float = 0.0
	var _show_diegetic_timer: bool = false

	func _init(p_size: Vector2 = Vector2(820.0, 430.0), p_show_diegetic_timer: bool = true, p_timer_accent: String = "gold") -> void:
		logical_size = Vector2(maxf(64.0, p_size.x), maxf(64.0, p_size.y))
		_show_diegetic_timer = p_show_diegetic_timer
		size_flags_horizontal = Control.SIZE_EXPAND_FILL
		size_flags_vertical = Control.SIZE_EXPAND_FILL
		mouse_filter = Control.MOUSE_FILTER_STOP
		_build_rig(p_timer_accent)

	func _ready() -> void:
		if camera != null and camera.is_inside_tree():
			camera.make_current()

	func _build_rig(timer_accent: String) -> void:
		# 1. Isolated SubViewport (world_2d = World2D.new()) -> zero Camera2D leak to HUD / Modals!
		viewport = SubViewport.new()
		viewport.name = "MinigameStageViewport"
		viewport.size = Vector2i(int(logical_size.x), int(logical_size.y))
		viewport.disable_3d = true
		viewport.world_2d = World2D.new()
		viewport.transparent_bg = false
		viewport.handle_input_locally = false
		viewport.snap_2d_transforms_to_pixel = true
		viewport.canvas_item_default_texture_filter = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
		viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
		add_child(viewport)

		world_root = Node2D.new()
		world_root.name = "StageWorldRoot"
		viewport.add_child(world_root)

		scene_canvas = Node2D.new()
		scene_canvas.name = "StageSceneCanvas"
		scene_canvas.z_index = 0
		scene_canvas.light_mask = 1
		scene_canvas.draw.connect(func(): stage_draw.emit(scene_canvas))
		world_root.add_child(scene_canvas)

		# 1b. Isolated 2D Lighting Rig inside SubViewport (gl_compatibility safe, zero leak to HUD/Modals!)
		lighting_root = Node2D.new()
		lighting_root.name = "StageLightingRig"
		lighting_root.z_index = 5
		world_root.add_child(lighting_root)

		# 2. Reusable 4-slot GPUParticles2D Burst Pool (gl_compatibility safe!)
		particles_root = Node2D.new()
		particles_root.name = "GpuBurstPool"
		particles_root.z_index = 15
		var p_unshaded: CanvasItemMaterial = CanvasItemMaterial.new()
		p_unshaded.light_mode = CanvasItemMaterial.LIGHT_MODE_UNSHADED
		particles_root.material = p_unshaded
		world_root.add_child(particles_root)
		var btex: ImageTexture = MinigameVisualKit.get_burst_particle_texture()
		for i in range(4):
			var gp: GPUParticles2D = GPUParticles2D.new()
			gp.name = "BurstParticles%d" % i
			gp.one_shot = true
			gp.explosiveness = 0.90
			gp.amount = 18
			gp.lifetime = 0.52
			gp.emitting = false
			gp.texture = btex
			gp.light_mask = 0
			gp.material = p_unshaded
			gp.visibility_rect = Rect2(-logical_size.x, -logical_size.y, logical_size.x * 2.0, logical_size.y * 2.0)
			var pmat: ParticleProcessMaterial = ParticleProcessMaterial.new()
			pmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
			pmat.emission_sphere_radius = 6.0
			pmat.spread = 180.0
			pmat.direction = Vector3(0.0, -1.0, 0.0)
			pmat.gravity = Vector3(0.0, 340.0, 0.0)
			pmat.initial_velocity_min = 75.0
			pmat.initial_velocity_max = 215.0
			pmat.scale_min = 0.75
			pmat.scale_max = 1.45
			pmat.color = Color("#FFD166")
			gp.process_material = pmat
			particles_root.add_child(gp)
			burst_pool.append(gp)

		fx_canvas = Node2D.new()
		fx_canvas.name = "StageFxOverlay"
		fx_canvas.z_index = 25
		fx_canvas.light_mask = 0
		var fx_unshaded: CanvasItemMaterial = CanvasItemMaterial.new()
		fx_unshaded.light_mode = CanvasItemMaterial.LIGHT_MODE_UNSHADED
		fx_canvas.material = fx_unshaded
		fx_canvas.draw.connect(func(): overlay_draw.emit(fx_canvas))
		world_root.add_child(fx_canvas)

		# 3. Native Camera2D (Directional Shake, Micro-Zoom Punch & Penalty Tilt)
		camera = Camera2D.new()
		camera.name = "StageCamera"
		camera.anchor_mode = Camera2D.ANCHOR_MODE_DRAG_CENTER
		camera.ignore_rotation = false
		camera.position = logical_size * 0.5
		camera.zoom = Vector2.ONE
		camera.enabled = true
		viewport.add_child(camera)

		# 4. StageDisplay TextureRect with Hitstop / Impact Frame / Urgent Pulse Shader
		display = TextureRect.new()
		display.name = "StageDisplay"
		display.set_anchors_preset(Control.PRESET_FULL_RECT)
		display.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		display.stretch_mode = TextureRect.STRETCH_SCALE
		display.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		display.mouse_filter = Control.MOUSE_FILTER_IGNORE
		display.texture = viewport.get_texture()
		hitstop_mat = MinigameVisualKit.create_hitstop_material()
		hitstop_mat.set_shader_parameter("aspect", logical_size.x / maxf(1.0, logical_size.y))
		display.material = hitstop_mat
		add_child(display)

		# 5. Optional Embedded Diegetic Timer Bar (top-left compact diegetic strip inside stage)
		if _show_diegetic_timer:
			diegetic_timer = DiegeticTimerBar.new(timer_accent)
			diegetic_timer.set_anchors_preset(Control.PRESET_TOP_LEFT)
			diegetic_timer.offset_left = 10.0
			diegetic_timer.offset_top = 8.0
			diegetic_timer.offset_right = 158.0
			diegetic_timer.offset_bottom = 24.0
			add_child(diegetic_timer)

	func to_logical(local_pos: Vector2) -> Vector2:
		if size.x <= 1.0 or size.y <= 1.0:
			return local_pos
		return Vector2((local_pos.x / size.x) * logical_size.x, (local_pos.y / size.y) * logical_size.y)

	func spawn_gpu_burst(pos: Vector2, preset: String = "spark", count: int = 14) -> void:
		if burst_pool.is_empty():
			return
		var gp: GPUParticles2D = burst_pool[_burst_cursor % burst_pool.size()] as GPUParticles2D
		_burst_cursor = (_burst_cursor + 1) % burst_pool.size()
		if gp == null:
			return
		gp.position = pos
		gp.amount = clampi(count, 4, 36)
		var pmat: ParticleProcessMaterial = gp.process_material as ParticleProcessMaterial
		if pmat != null:
			match preset:
				"good":
					pmat.color = Color("#52D68A")
					pmat.gravity = Vector3(0.0, 180.0, 0.0)
					pmat.initial_velocity_min = 90.0
					pmat.initial_velocity_max = 220.0
				"bad":
					pmat.color = Color("#EF6461")
					pmat.gravity = Vector3(0.0, 320.0, 0.0)
					pmat.initial_velocity_min = 80.0
					pmat.initial_velocity_max = 195.0
				"paper":
					pmat.color = Color("#FFF4D6")
					pmat.gravity = Vector3(0.0, 140.0, 0.0)
					pmat.initial_velocity_min = 65.0
					pmat.initial_velocity_max = 175.0
				"dust":
					pmat.color = Color("#D8C5A2")
					pmat.gravity = Vector3(0.0, 90.0, 0.0)
					pmat.initial_velocity_min = 28.0
					pmat.initial_velocity_max = 86.0
				"steam":
					pmat.color = Color("#F5EFE0")
					pmat.gravity = Vector3(0.0, -70.0, 0.0)
					pmat.initial_velocity_min = 22.0
					pmat.initial_velocity_max = 68.0
				"electric":
					pmat.color = Color("#7DD3FC")
					pmat.gravity = Vector3(0.0, 80.0, 0.0)
					pmat.initial_velocity_min = 110.0
					pmat.initial_velocity_max = 250.0
				"ink":
					pmat.color = Color("#C93B3B")
					pmat.gravity = Vector3(0.0, 260.0, 0.0)
					pmat.initial_velocity_min = 70.0
					pmat.initial_velocity_max = 185.0
				"spore":
					pmat.color = Color("#84CC16")
					pmat.gravity = Vector3(0.0, -55.0, 0.0)
					pmat.initial_velocity_min = 24.0
					pmat.initial_velocity_max = 76.0
				"sparkle":
					pmat.color = Color("#FFF3B0")
					pmat.gravity = Vector3(0.0, -35.0, 0.0)
					pmat.initial_velocity_min = 42.0
					pmat.initial_velocity_max = 135.0
				_:
					pmat.color = Color("#FFD166")
					pmat.gravity = Vector3(0.0, 320.0, 0.0)
					pmat.initial_velocity_min = 95.0
					pmat.initial_velocity_max = 235.0
		gp.restart()
		gp.emitting = true

	func add_ambient_particles(p_name: String, pos: Vector2, kind: String = "steam", amount: int = 16, box_extents: Vector2 = Vector2(18.0, 6.0)) -> GPUParticles2D:
		var gp: GPUParticles2D = GPUParticles2D.new()
		gp.name = p_name
		gp.position = pos
		gp.one_shot = false
		gp.amount = clampi(amount, 4, 48)
		gp.lifetime = 1.25
		gp.emitting = true
		gp.texture = MinigameVisualKit.get_burst_particle_texture()
		gp.light_mask = 0
		var unshaded: CanvasItemMaterial = CanvasItemMaterial.new()
		unshaded.light_mode = CanvasItemMaterial.LIGHT_MODE_UNSHADED
		gp.material = unshaded
		gp.visibility_rect = Rect2(-logical_size.x, -logical_size.y, logical_size.x * 2.0, logical_size.y * 2.0)
		var pmat: ParticleProcessMaterial = ParticleProcessMaterial.new()
		pmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
		pmat.emission_box_extents = Vector3(box_extents.x, box_extents.y, 1.0)
		pmat.spread = 38.0
		pmat.scale_min = 0.85
		pmat.scale_max = 2.0
		match kind:
			"spore":
				gp.lifetime = 1.55
				pmat.direction = Vector3(0.0, -1.0, 0.0)
				pmat.gravity = Vector3(0.0, -18.0, 0.0)
				pmat.initial_velocity_min = 10.0
				pmat.initial_velocity_max = 32.0
				pmat.color = Color(0.58, 0.88, 0.16, 0.78)
				pmat.scale_min = 0.7
				pmat.scale_max = 1.45
			"sparkle":
				gp.lifetime = 1.05
				pmat.direction = Vector3(0.0, -1.0, 0.0)
				pmat.spread = 180.0
				pmat.gravity = Vector3(0.0, -24.0, 0.0)
				pmat.initial_velocity_min = 12.0
				pmat.initial_velocity_max = 42.0
				pmat.color = Color(1.0, 0.96, 0.72, 0.85)
				pmat.scale_min = 0.75
				pmat.scale_max = 1.6
			_: # "steam"
				gp.lifetime = 1.15
				pmat.direction = Vector3(0.0, -1.0, 0.0)
				pmat.gravity = Vector3(0.0, -45.0, 0.0)
				pmat.initial_velocity_min = 24.0
				pmat.initial_velocity_max = 68.0
				pmat.color = Color(0.94, 0.97, 1.0, 0.56)
				pmat.scale_min = 1.2
				pmat.scale_max = 2.6
		gp.process_material = pmat
		particles_root.add_child(gp)
		return gp

	func sync_from_feel(fx: GameFeelState, raw_dt: float, time_ratio: float = 1.0, is_urgent: bool = false, timer_label: String = "") -> void:
		_shader_time += raw_dt
		if camera != null and fx != null:
			camera.offset = fx.get_shake_offset()
			var z: float = 1.0 + fx.cam_zoom_punch + absf(sin(fx.cam_tilt_impulse)) * 0.8
			camera.zoom = Vector2(z, z)
			camera.rotation = fx.cam_tilt_impulse

		if hitstop_mat != null and fx != null:
			hitstop_mat.set_shader_parameter("time_sec", _shader_time)
			hitstop_mat.set_shader_parameter("hitstop_amount", fx.get_hitstop_ratio())
			var imp_amt: float = 0.0
			var imp_inv: float = 0.0
			if fx.impact_frame_t > 0.0 and fx.impact_frame_dur > 0.001:
				var ip: float = 1.0 - (fx.impact_frame_t / fx.impact_frame_dur)
				imp_amt = 1.0
				imp_inv = 0.0 if ip < 0.48 else 1.0
			hitstop_mat.set_shader_parameter("impact_amount", imp_amt)
			hitstop_mat.set_shader_parameter("impact_invert", imp_inv)
			hitstop_mat.set_shader_parameter("impact_accent", fx.impact_accent)
			var fl_amt: float = clampf(fx.flash_t / maxf(0.01, fx.flash_dur), 0.0, 1.0) if fx.flash_t > 0.0 else 0.0
			hitstop_mat.set_shader_parameter("flash_amount", fl_amt)
			hitstop_mat.set_shader_parameter("flash_color", fx.flash_color)
			var urg_v: float = clampf(1.0 - time_ratio / 0.30, 0.25, 1.0) if is_urgent else 0.0
			hitstop_mat.set_shader_parameter("urgent_pulse", urg_v)

		if diegetic_timer != null:
			diegetic_timer.set_state(time_ratio, is_urgent, timer_label, raw_dt)

		if scene_canvas != null:
			scene_canvas.queue_redraw()
		if fx_canvas != null:
			fx_canvas.queue_redraw()

	func set_ambient_modulate(col: Color) -> CanvasModulate:
		if ambient_modulate == null:
			ambient_modulate = CanvasModulate.new()
			ambient_modulate.name = "StageAmbientModulate"
			world_root.add_child(ambient_modulate)
		ambient_modulate.color = col
		return ambient_modulate

	func add_point_light(light_name: String, pos: Vector2, col: Color, energy: float = 1.0, scale_val: float = 2.0, tex_kind: String = "radial") -> PointLight2D:
		var pl: PointLight2D = PointLight2D.new()
		pl.name = light_name
		pl.position = pos
		pl.color = col
		pl.energy = energy
		pl.texture_scale = scale_val
		pl.shadow_enabled = false
		pl.blend_mode = Light2D.BLEND_MODE_ADD
		pl.range_item_cull_mask = 1
		pl.texture = MinigameVisualKit.get_cone_light_texture() if tex_kind == "cone" else MinigameVisualKit.get_radial_light_texture()
		lighting_root.add_child(pl)
		point_lights.append(pl)
		return pl

	func get_rig_info() -> Dictionary:
		return {
			"subviewport": viewport,
			"camera": camera,
			"burst_pool": burst_pool,
			"hitstop_material": hitstop_mat,
			"diegetic_timer": diegetic_timer,
			"scene_canvas": scene_canvas,
			"fx_canvas": fx_canvas,
			"ambient_modulate": ambient_modulate,
			"point_lights": point_lights,
		}
