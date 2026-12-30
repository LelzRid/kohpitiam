class_name CinemaFx
extends RefCounted
## KOHPITIAM — Studio Anime Cinematography & Film Direction Effects (Native Godot 4.8 gl_compatibility)
## 1:1 Web Parity + Native Godot Cinema Upgrade:
## - 8 Anime Manpu Icons (sparkle, anger_vein, sweatdrop, shock_bolts, menacing, heart, gloom_lines, exclaim)
## - 10 Multi-Shot Camera2D Presets + Directional Screen Shake + Dutch Angle (loss/crisis tilt)
## - Lightweight GL-Compatibility Shader Materials (Grading + Vignette + Gloom + Impact Frame + Radial Speedlines)
## - Native GPUParticles2D Builders (Rain, Victory Sparkle, Floating Dust)
## - Facial Animation Overlays (Organic Eye Blink & 3-State Typewriter Lip-Sync)
## - Persona 5 Eye Cut-In Band, Diagonal Showdown Split-Screen, Manga Callout & Scene Transitions

const GRADE_IMPACT_SHADER_PATH: String = "res://assets/shaders/cinema_grade_impact.gdshader"
const SPEEDLINES_SHADER_PATH: String = "res://assets/shaders/cinema_speedlines.gdshader"

const GRADING_PRESETS: Dictionary = {
	"dawn": {
		"tint": Color(1.03, 0.96, 0.88, 1.0),
		"shadow": Color(0.16, 0.14, 0.24, 1.0),
		"highlight": Color(1.0, 0.86, 0.66, 1.0),
		"strength": 0.28,
		"vignette": 0.26,
		"gloom": 0.0,
		"desat": 0.0,
	},
	"morning": {
		"tint": Color(1.04, 1.01, 0.92, 1.0),
		"shadow": Color(0.20, 0.16, 0.14, 1.0),
		"highlight": Color(1.0, 0.95, 0.78, 1.0),
		"strength": 0.22,
		"vignette": 0.18,
		"gloom": 0.0,
		"desat": 0.0,
	},
	"sunset": {
		"tint": Color(1.08, 0.92, 0.76, 1.0),
		"shadow": Color(0.24, 0.12, 0.18, 1.0),
		"highlight": Color(1.0, 0.85, 0.56, 1.0),
		"strength": 0.34,
		"vignette": 0.30,
		"gloom": 0.0,
		"desat": 0.0,
	},
	"golden_win": {
		"tint": Color(1.12, 0.98, 0.78, 1.0),
		"shadow": Color(0.26, 0.16, 0.10, 1.0),
		"highlight": Color(1.0, 0.92, 0.62, 1.0),
		"strength": 0.42,
		"vignette": 0.24,
		"gloom": 0.0,
		"desat": 0.0,
	},
	"hot": {
		"tint": Color(1.10, 0.94, 0.74, 1.0),
		"shadow": Color(0.28, 0.12, 0.08, 1.0),
		"highlight": Color(1.0, 0.90, 0.62, 1.0),
		"strength": 0.34,
		"vignette": 0.26,
		"gloom": 0.0,
		"desat": 0.0,
	},
	"rain": {
		"tint": Color(0.76, 0.86, 1.04, 1.0),
		"shadow": Color(0.08, 0.12, 0.24, 1.0),
		"highlight": Color(0.68, 0.82, 0.98, 1.0),
		"strength": 0.46,
		"vignette": 0.42,
		"gloom": 0.36,
		"desat": 0.28,
	},
	"defeat_gloom": {
		"tint": Color(0.68, 0.80, 1.06, 1.0),
		"shadow": Color(0.06, 0.10, 0.22, 1.0),
		"highlight": Color(0.62, 0.76, 0.96, 1.0),
		"strength": 0.56,
		"vignette": 0.52,
		"gloom": 0.82,
		"desat": 0.58,
	},
	"night": {
		"tint": Color(0.74, 0.82, 1.02, 1.0),
		"shadow": Color(0.07, 0.10, 0.20, 1.0),
		"highlight": Color(0.96, 0.80, 0.46, 1.0),
		"strength": 0.44,
		"vignette": 0.44,
		"gloom": 0.16,
		"desat": 0.18,
	},
	"court": {
		"tint": Color(0.92, 0.95, 1.02, 1.0),
		"shadow": Color(0.09, 0.14, 0.24, 1.0),
		"highlight": Color(0.98, 0.88, 0.64, 1.0),
		"strength": 0.34,
		"vignette": 0.38,
		"gloom": 0.10,
		"desat": 0.10,
	},
}

# Normalized facial landmarks for full-body cutouts (x, y relative to cutout rect) & portraits (px, py relative to portrait rect)
const FACE_ANCHORS: Dictionary = {
	"awen": {"eye_y": 0.195, "eye_x": 0.50, "eye_sep": 0.085, "mouth_y": 0.258, "mouth_x": 0.50, "p_eye_y": 0.44, "p_eye_sep": 0.15, "p_mouth_y": 0.63, "skin": Color("#F0C5A2")},
	"pakhok": {"eye_y": 0.190, "eye_x": 0.50, "eye_sep": 0.085, "mouth_y": 0.255, "mouth_x": 0.50, "p_eye_y": 0.43, "p_eye_sep": 0.15, "p_mouth_y": 0.63, "skin": Color("#E2B38C")},
	"kaksiti": {"eye_y": 0.192, "eye_x": 0.50, "eye_sep": 0.082, "mouth_y": 0.254, "mouth_x": 0.50, "p_eye_y": 0.44, "p_eye_sep": 0.14, "p_mouth_y": 0.62, "skin": Color("#DCA780")},
	"engkong": {"eye_y": 0.198, "eye_x": 0.50, "eye_sep": 0.084, "mouth_y": 0.262, "mouth_x": 0.50, "p_eye_y": 0.45, "p_eye_sep": 0.15, "p_mouth_y": 0.64, "skin": Color("#DFB490")},
	"bryan": {"eye_y": 0.188, "eye_x": 0.50, "eye_sep": 0.084, "mouth_y": 0.250, "mouth_x": 0.50, "p_eye_y": 0.43, "p_eye_sep": 0.15, "p_mouth_y": 0.62, "skin": Color("#F2C8A8")},
	"jukir": {"eye_y": 0.196, "eye_x": 0.50, "eye_sep": 0.086, "mouth_y": 0.260, "mouth_x": 0.50, "p_eye_y": 0.44, "p_eye_sep": 0.15, "p_mouth_y": 0.63, "skin": Color("#CC956D")},
	"ormas": {"eye_y": 0.192, "eye_x": 0.50, "eye_sep": 0.088, "mouth_y": 0.256, "mouth_x": 0.50, "p_eye_y": 0.44, "p_eye_sep": 0.16, "p_mouth_y": 0.63, "skin": Color("#C98E66")},
	"mafia": {"eye_y": 0.188, "eye_x": 0.50, "eye_sep": 0.084, "mouth_y": 0.252, "mouth_x": 0.50, "p_eye_y": 0.43, "p_eye_sep": 0.15, "p_mouth_y": 0.62, "skin": Color("#D9A682")},
	"ratna": {"eye_y": 0.188, "eye_x": 0.50, "eye_sep": 0.080, "mouth_y": 0.250, "mouth_x": 0.50, "p_eye_y": 0.43, "p_eye_sep": 0.14, "p_mouth_y": 0.61, "skin": Color("#E8BC98")},
	"darto": {"eye_y": 0.194, "eye_x": 0.50, "eye_sep": 0.085, "mouth_y": 0.258, "mouth_x": 0.50, "p_eye_y": 0.44, "p_eye_sep": 0.15, "p_mouth_y": 0.63, "skin": Color("#D59E76")},
	"ojol": {"eye_y": 0.196, "eye_x": 0.50, "eye_sep": 0.084, "mouth_y": 0.260, "mouth_x": 0.50, "p_eye_y": 0.44, "p_eye_sep": 0.15, "p_mouth_y": 0.63, "skin": Color("#D49B72")},
}

static var _rain_tex_cache: ImageTexture = null
static var _sparkle_tex_cache: ImageTexture = null
static var _dust_tex_cache: ImageTexture = null

const MANPU_TYPES: Array = [
	"sparkle",
	"anger_vein",
	"sweatdrop",
	"shock_bolts",
	"menacing",
	"heart",
	"gloom_lines",
	"exclaim",
]

const LETTERBOX_PRESETS: Dictionary = {
	"none": 0.0,
	"subtle": 12.0,
	"cg": 18.0,
	"cinema": 34.0,
	"intense": 46.0,
}

const MOOD_WASH_PALETTES: Dictionary = {
	"dawn": {
		"top": Color(43.0 / 255.0, 62.0 / 255.0, 99.0 / 255.0, 0.18),
		"bot": Color(232.0 / 255.0, 155.0 / 255.0, 108.0 / 255.0, 0.18),
		"ray": Color(250.0 / 255.0, 212.0 / 255.0, 166.0 / 255.0, 0.15),
		"mote": Color(250.0 / 255.0, 212.0 / 255.0, 166.0 / 255.0, 0.50),
	},
	"morning": {
		"top": Color(255.0 / 255.0, 241.0 / 255.0, 194.0 / 255.0, 0.12),
		"bot": Color(242.0 / 255.0, 190.0 / 255.0, 75.0 / 255.0, 0.10),
		"ray": Color(255.0 / 255.0, 241.0 / 255.0, 194.0 / 255.0, 0.18),
		"mote": Color(255.0 / 255.0, 241.0 / 255.0, 194.0 / 255.0, 0.52),
	},
	"sunset": {
		"top": Color(200.0 / 255.0, 100.0 / 255.0, 82.0 / 255.0, 0.19),
		"bot": Color(59.0 / 255.0, 41.0 / 255.0, 56.0 / 255.0, 0.24),
		"ray": Color(255.0 / 255.0, 216.0 / 255.0, 138.0 / 255.0, 0.18),
		"mote": Color(255.0 / 255.0, 216.0 / 255.0, 138.0 / 255.0, 0.54),
	},
	"hot": {
		"top": Color(245.0 / 255.0, 178.0 / 255.0, 72.0 / 255.0, 0.22),
		"bot": Color(140.0 / 255.0, 58.0 / 255.0, 32.0 / 255.0, 0.16),
		"ray": Color(255.0 / 255.0, 232.0 / 255.0, 162.0 / 255.0, 0.20),
		"mote": Color(255.0 / 255.0, 224.0 / 255.0, 145.0 / 255.0, 0.52),
	},
	"rain": {
		"top": Color(24.0 / 255.0, 34.0 / 255.0, 56.0 / 255.0, 0.42),
		"bot": Color(36.0 / 255.0, 52.0 / 255.0, 82.0 / 255.0, 0.36),
		"ray": Color(140.0 / 255.0, 184.0 / 255.0, 222.0 / 255.0, 0.10),
		"mote": Color(140.0 / 255.0, 184.0 / 255.0, 222.0 / 255.0, 0.34),
	},
	"night": {
		"top": Color(20.0 / 255.0, 30.0 / 255.0, 54.0 / 255.0, 0.46),
		"bot": Color(24.0 / 255.0, 34.0 / 255.0, 56.0 / 255.0, 0.38),
		"ray": Color(140.0 / 255.0, 184.0 / 255.0, 222.0 / 255.0, 0.14),
		"mote": Color(255.0 / 255.0, 202.0 / 255.0, 92.0 / 255.0, 0.52),
	},
	"court": {
		"top": Color(22.0 / 255.0, 34.0 / 255.0, 52.0 / 255.0, 0.30),
		"bot": Color(30.0 / 255.0, 40.0 / 255.0, 54.0 / 255.0, 0.26),
		"ray": Color(244.0 / 255.0, 220.0 / 255.0, 154.0 / 255.0, 0.18),
		"mote": Color(244.0 / 255.0, 220.0 / 255.0, 154.0 / 255.0, 0.46),
	},
}

static func ease_in_out_quad(x: float) -> float:
	var c: float = clampf(x, 0.0, 1.0)
	if c < 0.5:
		return 2.0 * c * c
	return 1.0 - pow(-2.0 * c + 2.0, 2.0) / 2.0

static func ease_out_cubic(x: float) -> float:
	var c: float = clampf(x, 0.0, 1.0)
	return 1.0 - pow(1.0 - c, 3.0)

static func ease_out_expo(x: float) -> float:
	var c: float = clampf(x, 0.0, 1.0)
	if c >= 1.0:
		return 1.0
	if c <= 0.0:
		return 0.0
	return 1.0 - pow(2.0, -10.0 * c)

static func get_mouth_open_for_char(ch: String) -> int:
	if ch.is_empty():
		return 0
	if " \t\n.,!?;:—-()'\"…".contains(ch):
		return 0
	if "aiueoAIUEO".contains(ch):
		return 2
	return 1

static func resolve_letterbox_height(line: Dictionary, script: Dictionary, current_scene: String = "") -> float:
	if not str(line.get("key_cg", "")).is_empty():
		return float(LETTERBOX_PRESETS["cg"])
	var lb: String = str(line.get("letterbox", ""))
	if LETTERBOX_PRESETS.has(lb):
		return float(LETTERBOX_PRESETS[lb])
	var shot: String = str(line.get("shot", "two_shot"))
	var sc: String = current_scene if not current_scene.is_empty() else str(script.get("scene", ""))
	var mood: String = str(script.get("mood", script.get("time_of_day", "dawn")))
	if sc == "bank_office" or mood == "court" or shot == "dutch_villain" or shot == "clash" or str(script.get("cinematic_letterbox", "")) == "intense":
		return float(LETTERBOX_PRESETS["intense"])
	if sc == "kopitiam_rain" or sc == "pantry_night" or mood == "rain" or mood == "night" or shot == "spotlight" or str(script.get("cinematic_letterbox", "")) == "cinema":
		return float(LETTERBOX_PRESETS["cinema"])
	if str(script.get("cinematic_letterbox", "")) == "none":
		return float(LETTERBOX_PRESETS["none"])
	return float(LETTERBOX_PRESETS["subtle"])

static func get_shot_targets(shot: String, is_right_speaker: bool, bar_h: float) -> Dictionary:
	match shot:
		"wide":
			return {"zoom": 1.05, "pan_x": 0.0, "pan_y": 4.0, "rot": 0.0, "bar_h": bar_h}
		"key_cg":
			return {"zoom": 1.0, "pan_x": 0.0, "pan_y": 0.0, "rot": 0.0, "bar_h": bar_h}
		"closeup_left":
			return {"zoom": 1.28, "pan_x": -72.0, "pan_y": -8.0, "rot": -0.01, "bar_h": bar_h}
		"closeup_right":
			return {"zoom": 1.28, "pan_x": 72.0, "pan_y": -8.0, "rot": 0.01, "bar_h": bar_h}
		"dutch_villain":
			return {"zoom": 1.26, "pan_x": 64.0, "pan_y": -4.0, "rot": 0.048, "bar_h": bar_h}
		"dutch_hero":
			return {"zoom": 1.24, "pan_x": -54.0, "pan_y": -4.0, "rot": -0.04, "bar_h": bar_h}
		"spotlight":
			return {"zoom": 1.20, "pan_x": 46.0 if is_right_speaker else -46.0, "pan_y": -6.0, "rot": 0.0, "bar_h": bar_h}
		"hero_rise":
			return {"zoom": 1.26, "pan_x": 50.0 if is_right_speaker else -50.0, "pan_y": -10.0, "rot": 0.018 if is_right_speaker else -0.018, "bar_h": bar_h}
		"clash":
			return {"zoom": 1.22, "pan_x": 0.0, "pan_y": 0.0, "rot": 0.0, "bar_h": bar_h}
		_:
			return {"zoom": 1.11, "pan_x": 34.0 if is_right_speaker else -34.0, "pan_y": 6.0, "rot": 0.0, "bar_h": bar_h}

static func draw_mood_grading(canvas: CanvasItem, w: float, h: float, mood_from: String, mood_to: String, blend: float, t: float) -> void:
	var p_a: Dictionary = MOOD_WASH_PALETTES.get(mood_from, MOOD_WASH_PALETTES["dawn"])
	var p_b: Dictionary = MOOD_WASH_PALETTES.get(mood_to, MOOD_WASH_PALETTES["dawn"])
	var b: float = clampf(blend, 0.0, 1.0)
	var c_top: Color = (p_a["top"] as Color).lerp(p_b["top"] as Color, b)
	var c_bot: Color = (p_a["bot"] as Color).lerp(p_b["bot"] as Color, b)
	var c_ray: Color = (p_a["ray"] as Color).lerp(p_b["ray"] as Color, b)
	canvas.draw_rect(Rect2(0.0, 0.0, w, h * 0.55), c_top)
	canvas.draw_rect(Rect2(0.0, h * 0.45, w, h * 0.55), c_bot)
	# Subtle volumetric god-rays in upper-left/center
	if mood_to != "rain":
		var sway: float = sin(t * 0.45) * 18.0
		for ri in range(3):
			var rx0: float = w * (0.14 + float(ri) * 0.24) + sway
			var poly: PackedVector2Array = PackedVector2Array([
				Vector2(rx0, 0.0),
				Vector2(rx0 + 78.0, 0.0),
				Vector2(rx0 + 210.0, h * 0.78),
				Vector2(rx0 + 96.0, h * 0.78),
			])
			canvas.draw_colored_polygon(poly, Color(c_ray.r, c_ray.g, c_ray.b, c_ray.a * (0.7 + float(ri % 2) * 0.3)))

# ==============================================================================
# 1. ANIME MANPU (漫符) EXPRESSION ICONS
# ==============================================================================

static func draw_manpu(canvas: CanvasItem, mtype: String, pos: Vector2, t: float, scale: float = 1.0) -> void:
	if mtype.is_empty():
		return
	var s: float = maxf(0.5, scale)
	var outline: Color = Color("#2A1A14")

	match mtype:
		"sparkle":
			# Kirakira 4-point orbiting anime sparkles
			for i in range(3):
				var ang: float = t * 1.6 + float(i) * 2.1
				var off: Vector2 = Vector2(cos(ang) * 16.0, sin(ang) * 11.0) * s
				var r: float = (8.0 + absf(sin(t * 5.0 + float(i))) * 5.0) * s * (1.0 if i == 0 else 0.72)
				_draw_4pt_star(canvas, pos + off, r, Color("#FFF9DB") if i == 0 else Color("#FFD166"), outline)

		"anger_vein":
			# Pulsing crimson 4-arc anime cross-pop mark
			var p: float = (0.92 + absf(sin(t * 14.0)) * 0.22) * s
			var d: float = 11.0 * p
			var g: float = 4.0 * p
			for quad in [Vector2(-1, -1), Vector2(1, -1), Vector2(-1, 1), Vector2(1, 1)]:
				var q: Vector2 = quad as Vector2
				var pts: PackedVector2Array = PackedVector2Array([
					pos + Vector2(q.x * d, q.y * g),
					pos + Vector2(q.x * g, q.y * g),
					pos + Vector2(q.x * g, q.y * d),
				])
				canvas.draw_polyline(pts, outline, 5.5 * p, true)
				canvas.draw_polyline(pts, Color("#EF4444"), 3.0 * p, true)

		"sweatdrop":
			# Glossy cyan anime sweatdrop sliding gently downward
			var drop_y: float = fmod(t * 14.0, 12.0) * s
			var c: Vector2 = pos + Vector2(0.0, drop_y)
			var pts: PackedVector2Array = PackedVector2Array([
				c + Vector2(0, -14) * s,
				c + Vector2(8, 2) * s,
				c + Vector2(6, 10) * s,
				c + Vector2(0, 13) * s,
				c + Vector2(-6, 10) * s,
				c + Vector2(-8, 2) * s,
			])
			canvas.draw_colored_polygon(pts, Color("#38BDF8"))
			canvas.draw_polyline(pts, outline, 2.2 * s, true)
			canvas.draw_circle(c + Vector2(-2.5, 3.0) * s, 2.6 * s, Color("#E0F7FF"))

		"shock_bolts":
			# Jagged golden electric shock bolts radiating outward
			var jitter: float = sin(t * 28.0) * 2.5 * s
			for i in range(3):
				var a: float = -1.2 + float(i) * 0.9
				var dir: Vector2 = Vector2(cos(a), sin(a))
				var perp: Vector2 = Vector2(-dir.y, dir.x)
				var p0: Vector2 = pos + dir * (6.0 * s)
				var p1: Vector2 = pos + dir * (16.0 * s) + perp * (5.0 * s + jitter)
				var p2: Vector2 = pos + dir * (22.0 * s) - perp * (4.0 * s)
				var p3: Vector2 = pos + dir * (32.0 * s) + perp * (3.0 * s)
				var bolt: PackedVector2Array = PackedVector2Array([p0, p1, p2, p3])
				canvas.draw_polyline(bolt, outline, 5.5 * s, true)
				canvas.draw_polyline(bolt, Color("#FFE066"), 3.0 * s, true)

		"menacing":
			# Floating JoJo-style purple menacing aura glyphs (ゴゴゴ)
			var font: Font = ThemeBuilder.get_font_sans(700)
			for i in range(3):
				var dy: float = -fmod(t * 18.0 + float(i * 12), 34.0) * s
				var dx: float = (float(i - 1) * 16.0 + sin(t * 4.5 + float(i)) * 4.0) * s
				var gp: Vector2 = pos + Vector2(dx, dy)
				var fsz: int = int(round((18.0 - float(i) * 2.0) * s))
				canvas.draw_string(font, gp + Vector2(2, 2), "ゴ", HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color("#1A0824"))
				canvas.draw_string(font, gp, "ゴ", HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color("#C084FC"))

		"heart":
			# Bouncing glossy pink-red heart
			var bob: float = sin(t * 6.0) * 4.0 * s
			var c: Vector2 = pos + Vector2(0.0, bob)
			var r: float = 7.0 * s
			canvas.draw_circle(c + Vector2(-r * 0.65, -r * 0.25), r * 1.15, outline)
			canvas.draw_circle(c + Vector2(r * 0.65, -r * 0.25), r * 1.15, outline)
			var tri_out: PackedVector2Array = PackedVector2Array([
				c + Vector2(-r * 1.72, 0.0),
				c + Vector2(r * 1.72, 0.0),
				c + Vector2(0.0, r * 2.0),
			])
			canvas.draw_colored_polygon(tri_out, outline)
			canvas.draw_circle(c + Vector2(-r * 0.65, -r * 0.25), r * 0.88, Color("#FF5C8A"))
			canvas.draw_circle(c + Vector2(r * 0.65, -r * 0.25), r * 0.88, Color("#FF5C8A"))
			var tri_in: PackedVector2Array = PackedVector2Array([
				c + Vector2(-r * 1.4, 0.0),
				c + Vector2(r * 1.4, 0.0),
				c + Vector2(0.0, r * 1.65),
			])
			canvas.draw_colored_polygon(tri_in, Color("#FF5C8A"))
			canvas.draw_circle(c + Vector2(-r * 0.75, -r * 0.45), r * 0.28, Color("#FFE4EC"))

		"gloom_lines":
			# Vertical indigo depression lines hanging above head
			var sway: float = sin(t * 2.5) * 2.0 * s
			for i in range(5):
				var lx: float = pos.x + (float(i - 2) * 9.0) * s
				var lh: float = (22.0 + float((i * 7) % 10)) * s
				var ly0: float = pos.y - 16.0 * s + sway
				canvas.draw_line(Vector2(lx, ly0), Vector2(lx, ly0 + lh), Color(0.28, 0.36, 0.62, 0.85), 3.0 * s)
				canvas.draw_line(Vector2(lx + 1.5, ly0 + 2.0), Vector2(lx + 1.5, ly0 + lh - 2.0), Color(0.55, 0.68, 0.92, 0.55), 1.2 * s)

		"exclaim":
			# Bold bouncing exclamation mark (!) with comic pop
			var pop: float = (1.0 + absf(sin(t * 10.0)) * 0.16) * s
			var bar: Rect2 = Rect2(pos.x - 4.0 * pop, pos.y - 20.0 * pop, 8.0 * pop, 16.0 * pop)
			canvas.draw_rect(bar.grow(2.0), outline)
			canvas.draw_rect(bar, Color("#FFD166"))
			canvas.draw_circle(pos + Vector2(0.0, 5.0 * pop), 5.5 * pop, outline)
			canvas.draw_circle(pos + Vector2(0.0, 5.0 * pop), 3.5 * pop, Color("#EF4444"))

		"cloud_gloom":
			# Dark stormy anime gloom cloud hovering above head
			var bob2: float = sin(t * 3.0) * 2.5 * s
			var c2: Vector2 = pos + Vector2(0.0, -8.0 * s + bob2)
			for off in [Vector2(-12, 2), Vector2(0, -4), Vector2(12, 2), Vector2(-6, 5), Vector2(6, 5)]:
				canvas.draw_circle(c2 + (off as Vector2) * s, 9.0 * s, Color(0.18, 0.22, 0.34, 0.90))
			canvas.draw_line(c2 + Vector2(-4, 8) * s, c2 + Vector2(-7, 17) * s, Color("#60A5FA"), 2.0 * s)
			canvas.draw_line(c2 + Vector2(4, 8) * s, c2 + Vector2(1, 17) * s, Color("#60A5FA"), 2.0 * s)

		"head_steam":
			# Rising stressed anime steam puffs above head
			for i in range(3):
				var sp: float = fmod(t * 1.4 + float(i) * 0.33, 1.0)
				var px: float = pos.x + (float(i - 1) * 11.0 + sin(t * 6.0 + float(i)) * 4.0) * s
				var py: float = pos.y - sp * 28.0 * s
				var rad: float = (5.0 + sp * 6.0) * s
				canvas.draw_circle(Vector2(px, py), rad, Color(0.95, 0.92, 0.90, (1.0 - sp) * 0.72))

		"ellipsis":
			# Floating dramatic "..." thought dots
			for i in range(3):
				var dy2: float = sin(t * 4.5 + float(i) * 0.8) * 3.0 * s
				var p_dot: Vector2 = pos + Vector2(float(i - 1) * 10.0 * s, dy2)
				canvas.draw_circle(p_dot, 4.5 * s, outline)
				canvas.draw_circle(p_dot, 2.8 * s, Color("#FFF7E4"))

static func _draw_4pt_star(canvas: CanvasItem, c: Vector2, r: float, fill: Color, stroke: Color) -> void:
	var ir: float = r * 0.28
	var pts: PackedVector2Array = PackedVector2Array([
		c + Vector2(0, -r), c + Vector2(ir, -ir),
		c + Vector2(r, 0), c + Vector2(ir, ir),
		c + Vector2(0, r), c + Vector2(-ir, ir),
		c + Vector2(-r, 0), c + Vector2(-ir, -ir),
	])
	canvas.draw_colored_polygon(pts, fill)
	canvas.draw_polyline(pts, stroke, 1.4, true)

# ==============================================================================
# 2. ATMOSPHERE OVERLAYS (SPOTLIGHT, HERO RISE, DUTCH VILLAIN, CLASH SPEEDLINES)
# ==============================================================================

static func draw_atmosphere_overlay(canvas: CanvasItem, w: float, h: float, shot: String, focus_x: float, t: float, accent: Color = Color("#FFD166")) -> void:
	match shot:
		"spotlight":
			# Darken background + pour volumetric golden cone onto focus_x
			canvas.draw_rect(Rect2(0, 0, w, h), Color(0.02, 0.03, 0.06, 0.46))
			var cone: PackedVector2Array = PackedVector2Array([
				Vector2(focus_x - 36.0, 0.0),
				Vector2(focus_x + 36.0, 0.0),
				Vector2(focus_x + 175.0, h),
				Vector2(focus_x - 175.0, h),
			])
			canvas.draw_colored_polygon(cone, Color(1.0, 0.90, 0.62, 0.16))

		"hero_rise":
			# Rising golden rays behind focal hero
			var orig: Vector2 = Vector2(focus_x, h * 0.26)
			for i in range(10):
				var a: float = -0.35 + float(i) * 0.36 + sin(t * 0.5) * 0.06
				var ray: PackedVector2Array = PackedVector2Array([
					orig,
					orig + Vector2(cos(a) * w, sin(a) * w),
					orig + Vector2(cos(a + 0.11) * w, sin(a + 0.11) * w),
				])
				canvas.draw_colored_polygon(ray, Color(accent.r, accent.g, accent.b, 0.10))

		"dutch_villain":
			# Ominous tilted magenta-crimson tension wedge
			var wedge: PackedVector2Array = PackedVector2Array([
				Vector2(w * 0.48, 0.0), Vector2(w, 0.0),
				Vector2(w, h), Vector2(w * 0.30, h),
			])
			canvas.draw_colored_polygon(wedge, Color(0.68, 0.10, 0.36, 0.22))

		"clash":
			# Dynamic manga radial speed lines around perimeter
			var center: Vector2 = Vector2(w * 0.5, h * 0.44)
			var outer_r: float = maxf(w, h) * 0.85
			var inner_r: float = minf(w, h) * 0.30
			for i in range(28):
				var ang: float = (float(i) / 28.0) * TAU + sin(t * 14.0 + float(i)) * 0.03
				var p0: Vector2 = center + Vector2(cos(ang) * inner_r, sin(ang) * inner_r)
				var p1: Vector2 = center + Vector2(cos(ang) * outer_r, sin(ang) * outer_r)
				canvas.draw_line(p0, p1, Color(1.0, 0.94, 0.78, 0.16 if i % 2 == 0 else 0.09), 2.0)

# ==============================================================================
# 3. PERSONA 5 EYE CUT-IN BAND
# ==============================================================================

static func draw_persona_eye_cut_in(canvas: CanvasItem, w: float, h: float, progress: float, opts: Dictionary = {}) -> void:
	if progress <= 0.0 or progress >= 1.0:
		return
	var char_id: String = str(opts.get("portrait_key", "awen"))
	var label: String = str(opts.get("label", ""))
	var accent: Color = opts.get("accent", Color("#FFD166")) as Color

	# Fast enter (0..0.18), hold (0.18..0.80), fast exit (0.80..1.0)
	var env: float = 1.0
	if progress < 0.18:
		env = ease_out_expo(progress / 0.18)
	elif progress > 0.80:
		env = 1.0 - ease_out_cubic((progress - 0.80) / 0.20)

	var cy: float = h * float(opts.get("y_ratio", 0.36))
	var band_h: float = h * float(opts.get("band_ratio", 0.26)) * env
	var from_right: bool = bool(opts.get("from_right", false))
	var slant: float = -28.0 if from_right else 28.0
	var top_l: Vector2 = Vector2(0.0, cy - band_h * 0.5 + slant)
	var top_r: Vector2 = Vector2(w, cy - band_h * 0.5 - slant)
	var bot_r: Vector2 = Vector2(w, cy + band_h * 0.5 - slant)
	var bot_l: Vector2 = Vector2(0.0, cy + band_h * 0.5 + slant)

	# Band dark fill + glowing accent borders
	canvas.draw_colored_polygon(PackedVector2Array([top_l, top_r, bot_r, bot_l]), Color(0.06, 0.04, 0.05, 0.94 * env))
	canvas.draw_line(top_l, top_r, accent, 4.0 * env, true)
	canvas.draw_line(bot_l, bot_r, accent, 4.0 * env, true)

	# Dramatic zoomed portrait sliding horizontally inside band
	var ptex: Texture2D = GameData.get_portrait_texture(char_id)
	if ptex != null and env > 0.15:
		var psize: float = band_h * 1.38
		var px: float = lerpf(w + 20.0, w * 0.64, ease_out_cubic(minf(1.0, progress * 3.5))) if from_right else lerpf(-psize, w * 0.18, ease_out_cubic(minf(1.0, progress * 3.5)))
		var py: float = cy - psize * 0.5
		canvas.draw_texture_rect(ptex, Rect2(px, py, psize, psize), false, Color(1.0, 1.0, 1.0, env))
		if bool(opts.get("glint", true)):
			_draw_4pt_star(canvas, Vector2(px + psize * 0.65, cy - 6.0), 16.0 * env, Color.WHITE, accent)

	# Bold cut-in callout label
	if not label.is_empty() and env > 0.15:
		var font: Font = ThemeBuilder.get_font_sans(700)
		var fsz: int = 30
		var tx: float = lerpf(-260.0, w * 0.12, ease_out_expo(minf(1.0, progress * 3.2))) if from_right else lerpf(w + 40.0, w * 0.42, ease_out_expo(minf(1.0, progress * 3.2)))
		var ty: float = cy + 10.0
		canvas.draw_string(font, Vector2(tx + 3.0, ty + 3.0), label, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color(0, 0, 0, 0.9 * env))
		canvas.draw_string(font, Vector2(tx, ty), label, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color(accent.r, accent.g, accent.b, env))

# ==============================================================================
# 4. DIAGONAL SHOWDOWN SPLIT-SCREEN (CLASH SHOT)
# ==============================================================================

static func draw_diagonal_showdown(canvas: CanvasItem, w: float, h: float, left_id: String, right_id: String, progress: float, t: float, left_accent: Color = Color("#45D19E"), right_accent: Color = Color("#FF499E")) -> void:
	var slide: float = ease_out_expo(minf(1.0, progress * 2.8))
	var slant: float = 52.0
	var mid_top: float = w * 0.5 + slant
	var mid_bot: float = w * 0.5 - slant

	# Left & right colored backdrop halves
	canvas.draw_colored_polygon(PackedVector2Array([
		Vector2(0, 0), Vector2(mid_top, 0), Vector2(mid_bot, h), Vector2(0, h)
	]), Color(left_accent.r * 0.25, left_accent.g * 0.28, left_accent.b * 0.25, 0.58 * slide))

	canvas.draw_colored_polygon(PackedVector2Array([
		Vector2(mid_top, 0), Vector2(w, 0), Vector2(w, h), Vector2(mid_bot, h)
	]), Color(right_accent.r * 0.30, right_accent.g * 0.14, right_accent.b * 0.24, 0.58 * slide))

	# Glowing diagonal clash seam + electric sparks
	var pulse: float = 0.78 + absf(sin(t * 14.0)) * 0.22
	canvas.draw_line(Vector2(mid_top, 0), Vector2(mid_bot, h), Color(1.0, 0.94, 0.68, 0.92 * pulse), 5.0)
	canvas.draw_line(Vector2(mid_top, 0), Vector2(mid_bot, h), Color.WHITE, 2.0)

	# VS starburst badge at center seam
	var vs_pos: Vector2 = Vector2(w * 0.5, h * 0.36)
	_draw_4pt_star(canvas, vs_pos, 32.0 * slide * pulse, Color("#FFD166"), Color("#1A110C"))
	var font: Font = ThemeBuilder.get_font_mono(700)
	var vsw: float = font.get_string_size("VS", HORIZONTAL_ALIGNMENT_LEFT, -1, 18).x
	canvas.draw_string(font, vs_pos + Vector2(-vsw * 0.5, 6.0), "VS", HORIZONTAL_ALIGNMENT_LEFT, -1, 18, Color("#1A110C"))

	# Optional zoomed corner accent portraits if provided
	var lp: Texture2D = GameData.get_portrait_texture(left_id)
	if lp != null:
		var lx: float = lerpf(-90.0, 26.0, slide)
		canvas.draw_rect(Rect2(lx - 3, 52, 74, 74), left_accent)
		canvas.draw_texture_rect(lp, Rect2(lx, 55, 68, 68), false)
	var rp: Texture2D = GameData.get_portrait_texture(right_id)
	if rp != null:
		var rx: float = lerpf(w + 20.0, w - 98.0, slide)
		canvas.draw_rect(Rect2(rx - 3, 52, 74, 74), right_accent)
		canvas.draw_texture_rect(rp, Rect2(rx, 55, 68, 68), false)

# ==============================================================================
# 5. MANGA IMPACT CALLOUT & SCENE TRANSITIONS
# ==============================================================================

static func draw_manga_callout(canvas: CanvasItem, w: float, h: float, text: String, progress: float, accent: Color, shake_off: Vector2) -> void:
	if text.is_empty() or progress >= 1.0:
		return
	var env: float = 1.0 - maxf(0.0, (progress - 0.65) / 0.35)
	var pop: float = 0.85 + ease_out_expo(minf(1.0, progress * 6.0)) * 0.25
	var font: Font = ThemeBuilder.get_font_sans(700)
	var fsz: int = int(round(36.0 * pop))
	var tw: float = font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz).x
	var cx: float = w * 0.5 + shake_off.x
	var cy: float = h * 0.23 + shake_off.y

	# Starburst backdrop
	var pts: PackedVector2Array = PackedVector2Array()
	var spikes: int = 12
	for i in range(spikes * 2):
		var a: float = (float(i) / float(spikes * 2)) * TAU
		var rx: float = (tw * 0.62 + 24.0) * (1.12 if i % 2 == 0 else 0.78)
		var ry: float = 34.0 * (1.15 if i % 2 == 0 else 0.75)
		pts.append(Vector2(cx + cos(a) * rx, cy - 8.0 + sin(a) * ry))
	canvas.draw_colored_polygon(pts, Color(0.10, 0.05, 0.04, 0.88 * env))
	canvas.draw_polyline(pts, Color(accent.r, accent.g, accent.b, env), 2.5, true)

	# Outlined callout text
	var tx: float = cx - tw * 0.5
	canvas.draw_string(font, Vector2(tx + 3, cy + 3), text, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color(0, 0, 0, 0.92 * env))
	canvas.draw_string(font, Vector2(tx, cy), text, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color(accent.r, accent.g, accent.b, env))

static func draw_transition(canvas: CanvasItem, w: float, h: float, trans_type: String, progress: float) -> void:
	if progress <= 0.0 or progress >= 1.0:
		return
	match trans_type:
		"dip_to_black":
			var alpha: float = (progress / 0.5) if progress < 0.5 else ((1.0 - progress) / 0.5)
			canvas.draw_rect(Rect2(0, 0, w, h), Color(0.02, 0.015, 0.015, clampf(alpha, 0.0, 1.0)))
		"slash_wipe":
			var x_pos: float = lerpf(-w * 0.3, w * 1.3, ease_out_cubic(progress))
			var band: PackedVector2Array = PackedVector2Array([
				Vector2(x_pos - 120.0, 0), Vector2(x_pos + 80.0, 0),
				Vector2(x_pos - 40.0, h), Vector2(x_pos - 240.0, h),
			])
			canvas.draw_colored_polygon(band, Color("#120A08"))
			canvas.draw_line(Vector2(x_pos + 80.0, 0), Vector2(x_pos - 40.0, h), Color("#FFD166"), 4.0)
		"cross_dissolve":
			var a2: float = (1.0 - progress) * 0.55
			canvas.draw_rect(Rect2(0, 0, w, h), Color(0.04, 0.025, 0.02, clampf(a2, 0.0, 0.6)))

# ==============================================================================
# 6. POST-MINIGAME WIN/LOSE FX (CRACKS, DESATURATE WASH, CELEBRATION PARTICLES)
# ==============================================================================

static func draw_desaturate_wash(canvas: CanvasItem, w: float, h: float, strength: float) -> void:
	if strength <= 0.01:
		return
	var a: float = clampf(strength * 0.42, 0.0, 0.52)
	canvas.draw_rect(Rect2(0, 0, w, h), Color(0.10, 0.14, 0.22, a))

static func draw_screen_cracks(canvas: CanvasItem, w: float, h: float, alpha: float = 0.85) -> void:
	var c_dark: Color = Color(0.05, 0.04, 0.06, alpha)
	var c_hi: Color = Color(0.92, 0.96, 1.0, alpha * 0.55)
	var cracks: Array = [
		PackedVector2Array([Vector2(0, 0), Vector2(46, 38), Vector2(92, 26), Vector2(144, 72)]),
		PackedVector2Array([Vector2(46, 38), Vector2(30, 88), Vector2(68, 128)]),
		PackedVector2Array([Vector2(w, 0), Vector2(w - 58, 42), Vector2(w - 108, 30), Vector2(w - 156, 84)]),
		PackedVector2Array([Vector2(w - 58, 42), Vector2(w - 38, 96)]),
		PackedVector2Array([Vector2(0, h), Vector2(54, h - 46), Vector2(114, h - 32)]),
		PackedVector2Array([Vector2(w, h), Vector2(w - 64, h - 44), Vector2(w - 118, h - 68)]),
	]
	for cr in cracks:
		var pts: PackedVector2Array = cr as PackedVector2Array
		canvas.draw_polyline(pts, c_dark, 3.2, true)
		var off_pts: PackedVector2Array = PackedVector2Array()
		for p in pts:
			off_pts.append(p + Vector2(1.5, 1.5))
		canvas.draw_polyline(off_pts, c_hi, 1.2, true)

static func draw_celebration_particles(canvas: CanvasItem, w: float, h: float, theme: String, t: float) -> void:
	match theme:
		"coffee_gold":
			for i in range(26):
				var px: float = fposmod(float(i * 47 + 19) + sin(t * 1.4 + float(i)) * 22.0, w)
				var py: float = h - fposmod(t * (38.0 + float(i % 5) * 10.0) + float(i * 33), h)
				var col: Color = Color("#FFD166") if i % 2 == 0 else Color("#FAD4A6")
				_draw_4pt_star(canvas, Vector2(px, py), 5.0 + float(i % 3) * 2.0, col, Color("#2A1A14"))
		"comedy_petals":
			var cols: Array = [Color("#FFD166"), Color("#52B788"), Color("#FF85B3"), Color("#7EC8F7")]
			for i in range(28):
				var px: float = fposmod(float(i * 53) + sin(t * 2.2 + float(i)) * 32.0, w)
				var py: float = fposmod(t * (54.0 + float(i % 4) * 14.0) + float(i * 29), h)
				var c: Color = cols[i % cols.size()] as Color
				canvas.draw_rect(Rect2(px, py, 8.0, 5.0), c)
		"receipt_notes":
			for i in range(18):
				var px: float = fposmod(float(i * 61) + sin(t * 1.8 + float(i)) * 26.0, w)
				var py: float = fposmod(t * (42.0 + float(i % 3) * 12.0) + float(i * 41), h)
				canvas.draw_rect(Rect2(px, py, 14.0, 18.0), Color(0.98, 0.95, 0.86, 0.82))
				canvas.draw_line(Vector2(px + 3, py + 6), Vector2(px + 11, py + 6), Color("#52B788"), 1.5)
				canvas.draw_line(Vector2(px + 3, py + 11), Vector2(px + 10, py + 11), Color("#D9A441"), 1.5)
		"rain_gloom":
			for i in range(36):
				var rx: float = fposmod(float(i * 39) - t * 40.0, w)
				var ry: float = fposmod(t * 260.0 + float(i * 27), h)
				canvas.draw_line(Vector2(rx, ry), Vector2(rx - 5.0, ry + 18.0), Color(0.68, 0.78, 0.92, 0.36), 1.4)

# ==============================================================================
# 7. IMPACT FREEZE FRAME, KEY CG PRESENTATION, SFX CALLOUT & CHOICE FEEDBACK PILL
# ==============================================================================

static func draw_clean_impact_flash(canvas: CanvasItem, w: float, h: float, focus_x: float, focus_y: float, word: String, accent: Color, progress: float) -> void:
	var p: float = clampf(progress, 0.0, 1.0)
	var is_light: bool = p < 0.48
	var bg_col: Color = Color("#FFF5DC") if is_light else Color("#24140E")
	var ink_col: Color = Color("#24140E") if is_light else Color("#FFF5DC")
	canvas.draw_rect(Rect2(0.0, 0.0, w, h), bg_col)
	var center: Vector2 = Vector2(focus_x, focus_y)
	var max_r: float = maxf(w, h) * 0.95
	for i in range(28):
		var ang: float = (float(i) / 28.0) * TAU + p * 0.12
		var p0: Vector2 = center + Vector2(cos(ang) * 70.0, sin(ang) * 70.0)
		var p1: Vector2 = center + Vector2(cos(ang) * max_r, sin(ang) * max_r)
		canvas.draw_line(p0, p1, ink_col if i % 2 == 0 else accent, 3.0 if i % 3 == 0 else 1.5)
	if not word.is_empty():
		var font: Font = ThemeBuilder.get_font_sans(700)
		var fsz: int = 44
		var tw: float = font.get_string_size(word, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz).x
		var pos: Vector2 = Vector2(w * 0.5 - tw * 0.5, h * 0.48)
		canvas.draw_string(font, pos + Vector2(4.0, 4.0), word, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, accent)
		canvas.draw_string(font, pos, word, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, ink_col)

static func draw_impact_freeze_frame(canvas: CanvasItem, w: float, h: float, progress: float, word: String, accent: Color) -> void:
	draw_clean_impact_flash(canvas, w, h, w * 0.5, h * 0.46, word, accent, progress)

static func draw_key_cg_frame(canvas: CanvasItem, w: float, h: float, cg_id: String, fallback_bg: Texture2D, progress: float, mood: String, t: float, pan_off: Vector2 = Vector2.ZERO) -> void:
	var cg_tex: Texture2D = GameData.get_key_cg_texture(cg_id)
	var tex: Texture2D = cg_tex if cg_tex != null else fallback_bg
	var zoom: float = lerpf(1.0, 1.06, clampf(progress, 0.0, 1.0))
	if tex != null:
		var dw: float = w * zoom
		var dh: float = h * zoom
		canvas.draw_texture_rect(tex, Rect2((w - dw) * 0.5 - pan_off.x, (h - dh) * 0.5 - pan_off.y, dw, dh), false, Color(1.0, 0.97, 0.92, 1.0))
	else:
		canvas.draw_rect(Rect2(0.0, 0.0, w, h), Color("#1E1410"))

	# If no custom CG texture was dropped into manifest yet, render composed cinematic Key CG motif
	if cg_tex == null:
		match cg_id:
			"cg_day1_opening":
				draw_mood_grading(canvas, w, h, "dawn", "dawn", 1.0, t)
				var ptex: Texture2D = GameData.get_cutout_texture("pakhok")
				if ptex != null:
					var sh: float = h * 0.72
					var sw: float = sh * 0.68
					canvas.draw_texture_rect(ptex, Rect2(w * 0.32 - sw * 0.5, h - 120.0 - sh, sw, sh), false, Color(0.98, 0.90, 0.80, 0.96))
				# Rising warm brass kettle steam plumes
				for si in range(6):
					var sp: float = fmod(t * 0.34 + float(si) / 6.0, 1.0)
					var sx: float = w * 0.56 + sin(t * 2.0 + float(si) * 1.7) * 16.0 * sp
					var sy: float = h * 0.58 - sp * 110.0
					canvas.draw_circle(Vector2(sx, sy), 9.0 + sp * 18.0, Color(1.0, 0.94, 0.82, (1.0 - sp) * 0.24))
			"cg_day3_ormas":
				draw_mood_grading(canvas, w, h, "rain", "rain", 1.0, t)
				draw_atmosphere_overlay(canvas, w, h, "dutch_villain", w * 0.62, t, Color("#D94E8A"))
				var otex: Texture2D = GameData.get_cutout_texture("ormas")
				if otex != null:
					var sh2: float = h * 0.74
					var sw2: float = sh2 * 0.68
					canvas.draw_texture_rect(otex, Rect2(w * 0.62 - sw2 * 0.5, h - 115.0 - sh2, sw2, sh2), false, Color(0.95, 0.86, 0.88, 0.96))
			"cg_day7_bank":
				draw_mood_grading(canvas, w, h, "court", "court", 1.0, t)
				draw_atmosphere_overlay(canvas, w, h, "spotlight", w * 0.50, t, Color("#F4DC9A"))
				var rtex: Texture2D = GameData.get_cutout_texture("ratna")
				if rtex != null:
					var sh3: float = h * 0.74
					var sw3: float = sh3 * 0.68
					canvas.draw_texture_rect(rtex, Rect2(w * 0.50 - sw3 * 0.5, h - 115.0 - sh3, sw3, sh3), false, Color(0.98, 0.95, 0.90, 0.98))
			_:
				draw_mood_grading(canvas, w, h, mood, mood, 1.0, t)

	# Subtle warm golden cinematic frame border for Key CG
	canvas.draw_rect(Rect2(14.0, 26.0, w - 28.0, h - 52.0), Color(0.95, 0.80, 0.45, 0.24), false, 2.0)

static func draw_sfx_callout(canvas: CanvasItem, pos: Vector2, text: String, accent: Color, rot_rad: float, progress: float) -> void:
	if text.is_empty() or progress < 0.0 or progress >= 1.0:
		return
	var env: float = 1.0 - maxf(0.0, (progress - 0.70) / 0.30)
	var pop: float = 0.82 + ease_out_expo(minf(1.0, progress * 5.0)) * 0.24
	var font: Font = ThemeBuilder.get_font_sans(700)
	var fsz: int = int(round(30.0 * pop))
	var tw: float = font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz).x
	canvas.draw_set_transform(pos, rot_rad, Vector2.ONE)
	var box: Rect2 = Rect2(-tw * 0.5 - 14.0, -24.0, tw + 28.0, 38.0)
	canvas.draw_rect(box, Color(0.11, 0.06, 0.04, 0.88 * env))
	canvas.draw_rect(box, Color(accent.r, accent.g, accent.b, env), false, 2.2)
	canvas.draw_string(font, Vector2(-tw * 0.5 + 2.0, 6.0), text, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color(0.0, 0.0, 0.0, 0.9 * env))
	canvas.draw_string(font, Vector2(-tw * 0.5, 4.0), text, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color(accent.r, accent.g, accent.b, env))
	canvas.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)

static func draw_choice_feedback_pill(canvas: CanvasItem, w: float, text: String, progress: float) -> void:
	if text.is_empty() or progress < 0.0 or progress >= 1.0:
		return
	var alpha: float = (progress / 0.15) if progress < 0.15 else (((1.0 - progress) / 0.22) if progress > 0.78 else 1.0)
	alpha = clampf(alpha, 0.0, 1.0)
	var fy: float = 82.0 - progress * 24.0
	var font: Font = ThemeBuilder.get_font_mono(700)
	var fsz: int = 13
	var tw: float = font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz).x + 36.0
	var rect: Rect2 = Rect2(w * 0.5 - tw * 0.5, fy - 16.0, tw, 32.0)
	canvas.draw_rect(rect, Color(0.165, 0.102, 0.078, 0.94 * alpha))
	canvas.draw_rect(rect, Color(0.851, 0.643, 0.255, alpha), false, 2.0)
	canvas.draw_string(font, Vector2(w * 0.5 - (tw - 36.0) * 0.5, fy + 5.0), text, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color(0.957, 0.906, 0.796, alpha))

# ==============================================================================
# 8. NATIVE GODOT 4.8 SHADERS, CAMERA2D HELPERS, GPUPARTICLES2D & FACIAL ANIM
# ==============================================================================

static func create_grade_impact_material() -> ShaderMaterial:
	var mat: ShaderMaterial = ShaderMaterial.new()
	var sh: Shader = load(GRADE_IMPACT_SHADER_PATH) as Shader
	if sh != null:
		mat.shader = sh
	return mat

static func create_speedlines_material() -> ShaderMaterial:
	var mat: ShaderMaterial = ShaderMaterial.new()
	var sh: Shader = load(SPEEDLINES_SHADER_PATH) as Shader
	if sh != null:
		mat.shader = sh
	return mat

static func get_grading_params(mood_from: String, mood_to: String, blend: float, is_post_minigame: bool, is_victory: bool, extra_desat: float = 0.0, shot: String = "two_shot") -> Dictionary:
	var k_a: String = mood_from if GRADING_PRESETS.has(mood_from) else "dawn"
	var k_b: String = mood_to if GRADING_PRESETS.has(mood_to) else "dawn"
	if is_post_minigame:
		if is_victory:
			k_b = "golden_win"
			if mood_from == mood_to:
				k_a = "golden_win"
		else:
			k_b = "defeat_gloom"
			if mood_from == mood_to:
				k_a = "defeat_gloom"
	var pa: Dictionary = GRADING_PRESETS[k_a] as Dictionary
	var pb: Dictionary = GRADING_PRESETS[k_b] as Dictionary
	var t: float = clampf(blend, 0.0, 1.0)

	var vig: float = lerpf(float(pa["vignette"]), float(pb["vignette"]), t)
	if shot == "spotlight":
		vig = maxf(vig, 0.50)
	elif shot == "dutch_villain" or shot == "clash":
		vig = maxf(vig, 0.44)
	elif shot == "hero_rise":
		vig = maxf(vig, 0.32)

	var gloom: float = lerpf(float(pa["gloom"]), float(pb["gloom"]), t)
	if is_post_minigame and not is_victory:
		gloom = maxf(gloom, 0.80)
	elif shot == "dutch_villain":
		gloom = maxf(gloom, 0.28)

	var desat: float = maxf(lerpf(float(pa["desat"]), float(pb["desat"]), t), clampf(extra_desat * 0.72, 0.0, 0.85))
	return {
		"grade_tint": (pa["tint"] as Color).lerp(pb["tint"] as Color, t),
		"shadow_tint": (pa["shadow"] as Color).lerp(pb["shadow"] as Color, t),
		"highlight_tint": (pa["highlight"] as Color).lerp(pb["highlight"] as Color, t),
		"grade_strength": lerpf(float(pa["strength"]), float(pb["strength"]), t),
		"vignette_strength": clampf(vig, 0.0, 0.85),
		"vignette_softness": 0.58 if (shot == "spotlight" or (is_post_minigame and not is_victory)) else 0.50,
		"gloom_strength": clampf(gloom, 0.0, 1.0),
		"desaturate": clampf(desat, 0.0, 0.90),
	}

static func compute_directional_shake(shake_t: float, shake_dur: float, dir: Vector2, strength: float, anim_t: float) -> Vector2:
	if shake_t <= 0.0 or shake_dur <= 0.001 or strength <= 0.001:
		return Vector2.ZERO
	var ratio: float = clampf(shake_t / shake_dur, 0.0, 1.0)
	var decay: float = ratio * ratio
	var d_norm: Vector2 = dir.normalized() if dir.length_squared() > 0.0001 else Vector2(1.0, 0.35).normalized()
	var perp: Vector2 = Vector2(-d_norm.y, d_norm.x)
	var primary: float = sin(anim_t * 82.0) * strength * decay
	var secondary: float = cos(anim_t * 64.0) * strength * 0.35 * decay
	return d_norm * primary + perp * secondary

static func get_dutch_angle_for_context(shot: String, cam_anim: Dictionary, is_post_minigame: bool, is_victory: bool, is_crisis: bool = false) -> float:
	if not cam_anim.is_empty():
		var explicit_dutch: float = float(cam_anim.get("dutch_angle", 0.0))
		if is_post_minigame and not is_victory and absf(explicit_dutch) < 0.015:
			return 0.036
		return explicit_dutch
	if is_post_minigame and not is_victory:
		return 0.040
	if shot == "dutch_villain":
		return 0.050
	if shot == "dutch_hero":
		return -0.042
	if is_crisis:
		return 0.026
	return 0.0

static func _get_rain_particle_texture() -> ImageTexture:
	if _rain_tex_cache != null:
		return _rain_tex_cache
	var img: Image = Image.create(3, 18, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	for y in range(18):
		var a: float = sin((float(y) / 17.0) * PI)
		img.set_pixel(1, y, Color(0.78, 0.90, 1.0, a * 0.90))
		img.set_pixel(0, y, Color(0.70, 0.85, 1.0, a * 0.35))
		img.set_pixel(2, y, Color(0.70, 0.85, 1.0, a * 0.35))
	_rain_tex_cache = ImageTexture.create_from_image(img)
	return _rain_tex_cache

static func _get_sparkle_particle_texture() -> ImageTexture:
	if _sparkle_tex_cache != null:
		return _sparkle_tex_cache
	var img: Image = Image.create(13, 13, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	var c: Vector2 = Vector2(6.0, 6.0)
	for y in range(13):
		for x in range(13):
			var dx: float = absf(float(x) - c.x)
			var dy: float = absf(float(y) - c.y)
			# Crisp 4-point anime sparkle silhouette
			var star_val: float = maxf(0.0, 1.0 - (dx / 6.0 + dy / 2.2))
			var star_val2: float = maxf(0.0, 1.0 - (dy / 6.0 + dx / 2.2))
			var core: float = maxf(0.0, 1.0 - Vector2(dx, dy).length() / 3.2)
			var a: float = clampf(maxf(maxf(star_val, star_val2), core), 0.0, 1.0)
			if a > 0.02:
				img.set_pixel(x, y, Color(1.0, 0.98, 0.88, a))
	_sparkle_tex_cache = ImageTexture.create_from_image(img)
	return _sparkle_tex_cache

static func _get_dust_particle_texture() -> ImageTexture:
	if _dust_tex_cache != null:
		return _dust_tex_cache
	var img: Image = Image.create(11, 11, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	var c: Vector2 = Vector2(5.0, 5.0)
	for y in range(11):
		for x in range(11):
			var d: float = Vector2(float(x) - c.x, float(y) - c.y).length() / 5.0
			var a: float = clampf(1.0 - d * d, 0.0, 1.0)
			if a > 0.02:
				img.set_pixel(x, y, Color(1.0, 0.97, 0.86, a * 0.85))
	_dust_tex_cache = ImageTexture.create_from_image(img)
	return _dust_tex_cache

static func create_rain_particles(stage_size: Vector2) -> GPUParticles2D:
	var p: GPUParticles2D = GPUParticles2D.new()
	p.name = "RainParticles"
	p.amount = 90
	p.lifetime = 1.25
	p.preprocess = 0.6
	p.emitting = false
	p.texture = _get_rain_particle_texture()
	p.position = Vector2(stage_size.x * 0.55, -24.0)
	p.visibility_rect = Rect2(-stage_size.x * 0.8, -40.0, stage_size.x * 1.6, stage_size.y + 120.0)
	var mat: ParticleProcessMaterial = ParticleProcessMaterial.new()
	mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	mat.emission_box_extents = Vector3(stage_size.x * 0.65, 16.0, 0.0)
	mat.direction = Vector3(-0.22, 1.0, 0.0)
	mat.spread = 4.0
	mat.gravity = Vector3(-45.0, 480.0, 0.0)
	mat.initial_velocity_min = 420.0
	mat.initial_velocity_max = 620.0
	mat.scale_min = 0.85
	mat.scale_max = 1.35
	mat.angle_min = 12.0
	mat.angle_max = 15.0
	mat.color = Color(0.74, 0.88, 1.0, 0.55)
	p.process_material = mat
	return p

static func create_victory_sparkle_particles(stage_size: Vector2) -> GPUParticles2D:
	var p: GPUParticles2D = GPUParticles2D.new()
	p.name = "VictorySparkleParticles"
	p.amount = 44
	p.lifetime = 2.4
	p.preprocess = 0.4
	p.emitting = false
	p.texture = _get_sparkle_particle_texture()
	p.position = Vector2(stage_size.x * 0.5, stage_size.y * 0.52)
	p.visibility_rect = Rect2(-stage_size.x * 0.65, -stage_size.y * 0.65, stage_size.x * 1.3, stage_size.y * 1.3)
	var cmat: CanvasItemMaterial = CanvasItemMaterial.new()
	cmat.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	p.material = cmat
	var mat: ParticleProcessMaterial = ParticleProcessMaterial.new()
	mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	mat.emission_box_extents = Vector3(stage_size.x * 0.48, stage_size.y * 0.42, 0.0)
	mat.direction = Vector3(0.0, -1.0, 0.0)
	mat.spread = 42.0
	mat.gravity = Vector3(0.0, -18.0, 0.0)
	mat.initial_velocity_min = 24.0
	mat.initial_velocity_max = 72.0
	mat.angular_velocity_min = -45.0
	mat.angular_velocity_max = 45.0
	mat.scale_min = 0.65
	mat.scale_max = 1.55
	mat.color = Color(1.0, 0.86, 0.44, 0.88)
	p.process_material = mat
	return p

static func configure_victory_particles(p: GPUParticles2D, theme_name: String) -> void:
	if p == null or not (p.process_material is ParticleProcessMaterial):
		return
	var mat: ParticleProcessMaterial = p.process_material as ParticleProcessMaterial
	match theme_name:
		"comedy_petals":
			mat.color = Color(0.98, 0.72, 0.82, 0.86)
			mat.gravity = Vector3(12.0, 42.0, 0.0)
			mat.direction = Vector3(0.2, 1.0, 0.0)
		"receipt_notes":
			mat.color = Color(0.68, 0.96, 0.78, 0.84)
			mat.gravity = Vector3(0.0, -10.0, 0.0)
			mat.direction = Vector3(0.0, -1.0, 0.0)
		_:
			mat.color = Color(1.0, 0.86, 0.44, 0.90)
			mat.gravity = Vector3(0.0, -18.0, 0.0)
			mat.direction = Vector3(0.0, -1.0, 0.0)

static func create_dust_particles(stage_size: Vector2) -> GPUParticles2D:
	var p: GPUParticles2D = GPUParticles2D.new()
	p.name = "FloatingDustParticles"
	p.amount = 36
	p.lifetime = 5.5
	p.preprocess = 2.0
	p.emitting = true
	p.texture = _get_dust_particle_texture()
	p.position = Vector2(stage_size.x * 0.5, stage_size.y * 0.52)
	p.visibility_rect = Rect2(-stage_size.x * 0.65, -stage_size.y * 0.65, stage_size.x * 1.3, stage_size.y * 1.3)
	var cmat: CanvasItemMaterial = CanvasItemMaterial.new()
	cmat.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	p.material = cmat
	var mat: ParticleProcessMaterial = ParticleProcessMaterial.new()
	mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	mat.emission_box_extents = Vector3(stage_size.x * 0.50, stage_size.y * 0.44, 0.0)
	mat.direction = Vector3(0.35, -1.0, 0.0)
	mat.spread = 35.0
	mat.gravity = Vector3(2.0, -4.5, 0.0)
	mat.initial_velocity_min = 6.0
	mat.initial_velocity_max = 18.0
	mat.scale_min = 0.45
	mat.scale_max = 1.15
	mat.color = Color(1.0, 0.88, 0.62, 0.42)
	p.process_material = mat
	return p

static func update_particle_bounds(rain_p: GPUParticles2D, sparkle_p: GPUParticles2D, dust_p: GPUParticles2D, stage_size: Vector2) -> void:
	if rain_p != null:
		rain_p.position = Vector2(stage_size.x * 0.55, -24.0)
		rain_p.visibility_rect = Rect2(-stage_size.x * 0.8, -40.0, stage_size.x * 1.6, stage_size.y + 120.0)
		if rain_p.process_material is ParticleProcessMaterial:
			(rain_p.process_material as ParticleProcessMaterial).emission_box_extents = Vector3(stage_size.x * 0.65, 16.0, 0.0)
	if sparkle_p != null:
		sparkle_p.position = Vector2(stage_size.x * 0.5, stage_size.y * 0.52)
		sparkle_p.visibility_rect = Rect2(-stage_size.x * 0.65, -stage_size.y * 0.65, stage_size.x * 1.3, stage_size.y * 1.3)
		if sparkle_p.process_material is ParticleProcessMaterial:
			(sparkle_p.process_material as ParticleProcessMaterial).emission_box_extents = Vector3(stage_size.x * 0.48, stage_size.y * 0.42, 0.0)
	if dust_p != null:
		dust_p.position = Vector2(stage_size.x * 0.5, stage_size.y * 0.52)
		dust_p.visibility_rect = Rect2(-stage_size.x * 0.65, -stage_size.y * 0.65, stage_size.x * 1.3, stage_size.y * 1.3)
		if dust_p.process_material is ParticleProcessMaterial:
			(dust_p.process_material as ParticleProcessMaterial).emission_box_extents = Vector3(stage_size.x * 0.50, stage_size.y * 0.44, 0.0)

static func draw_actor_facial_anim(canvas: CanvasItem, actor_id: String, rect: Rect2, blink_alpha: float, mouth_open: int, tint: Color = Color.WHITE) -> void:
	var anc: Dictionary = FACE_ANCHORS.get(actor_id, FACE_ANCHORS["awen"]) as Dictionary
	var skin: Color = (anc["skin"] as Color) * tint
	var lash: Color = Color("#24140E") * tint

	# Organic eye blink (soft skin-toned eyelid sweep + anime lash arc)
	if blink_alpha > 0.05:
		var ey: float = rect.position.y + rect.size.y * float(anc["eye_y"])
		var ex_c: float = rect.position.x + rect.size.x * float(anc["eye_x"])
		var sep: float = rect.size.x * float(anc["eye_sep"])
		var ew: float = maxf(6.0, rect.size.x * 0.068)
		var eh: float = maxf(2.5, rect.size.y * 0.022 * blink_alpha)
		for side in [-1.0, 1.0]:
			var cx: float = ex_c + float(side) * sep
			canvas.draw_rect(Rect2(cx - ew * 0.55, ey - eh * 0.5, ew * 1.1, eh), Color(skin.r, skin.g, skin.b, 0.88 * blink_alpha))
			var arc_pts: PackedVector2Array = PackedVector2Array([
				Vector2(cx - ew * 0.52, ey + eh * 0.15),
				Vector2(cx, ey + eh * 0.45),
				Vector2(cx + ew * 0.52, ey + eh * 0.15),
			])
			canvas.draw_polyline(arc_pts, Color(lash.r, lash.g, lash.b, 0.92 * blink_alpha), maxf(1.6, rect.size.x * 0.009), true)

	# 3-State Typewriter Lip-Sync (0=closed, 1=consonant slot, 2=vowel open)
	if mouth_open > 0:
		var mx: float = rect.position.x + rect.size.x * float(anc["mouth_x"])
		var my: float = rect.position.y + rect.size.y * float(anc["mouth_y"])
		var mw: float = maxf(6.0, rect.size.x * (0.058 if mouth_open == 1 else 0.068))
		var mh: float = maxf(2.2, rect.size.y * (0.011 if mouth_open == 1 else 0.024))
		# Soft skin mask under mouth + crisp anime open mouth oval
		canvas.draw_rect(Rect2(mx - mw * 0.62, my - mh * 0.65, mw * 1.24, mh * 1.3), Color(skin.r, skin.g, skin.b, 0.68))
		var mouth_col: Color = Color("#5A2322") * tint
		var tongue_col: Color = Color("#C96B6B") * tint
		canvas.draw_rect(Rect2(mx - mw * 0.5, my - mh * 0.45, mw, mh), Color(mouth_col.r, mouth_col.g, mouth_col.b, 0.92))
		if mouth_open >= 2:
			canvas.draw_rect(Rect2(mx - mw * 0.34, my + mh * 0.05, mw * 0.68, mh * 0.36), Color(tongue_col.r, tongue_col.g, tongue_col.b, 0.85))
		canvas.draw_rect(Rect2(mx - mw * 0.5, my - mh * 0.45, mw, mh), Color(lash.r, lash.g, lash.b, 0.90), false, 1.4)

static func draw_portrait_facial_anim(canvas: CanvasItem, actor_id: String, sz: Vector2, blink_alpha: float, mouth_open: int) -> void:
	if sz.x < 24.0 or sz.y < 24.0:
		return
	var anc: Dictionary = FACE_ANCHORS.get(actor_id, FACE_ANCHORS["awen"]) as Dictionary
	var skin: Color = anc["skin"] as Color
	var lash: Color = Color("#24140E")
	if blink_alpha > 0.05:
		var ey: float = sz.y * float(anc["p_eye_y"])
		var sep: float = sz.x * float(anc["p_eye_sep"])
		var ew: float = maxf(6.0, sz.x * 0.14)
		var eh: float = maxf(2.5, sz.y * 0.065 * blink_alpha)
		for side in [-1.0, 1.0]:
			var cx: float = sz.x * 0.5 + float(side) * sep
			canvas.draw_rect(Rect2(cx - ew * 0.5, ey - eh * 0.5, ew, eh), Color(skin.r, skin.g, skin.b, 0.84 * blink_alpha))
			canvas.draw_line(Vector2(cx - ew * 0.5, ey + eh * 0.2), Vector2(cx + ew * 0.5, ey + eh * 0.2), Color(lash.r, lash.g, lash.b, 0.92 * blink_alpha), 1.8, true)
	if mouth_open > 0:
		var mx: float = sz.x * 0.5
		var my: float = sz.y * float(anc["p_mouth_y"])
		var mw: float = maxf(6.0, sz.x * (0.12 if mouth_open == 1 else 0.15))
		var mh: float = maxf(2.0, sz.y * (0.032 if mouth_open == 1 else 0.068))
		canvas.draw_rect(Rect2(mx - mw * 0.55, my - mh * 0.55, mw * 1.1, mh * 1.1), Color(skin.r, skin.g, skin.b, 0.65))
		canvas.draw_rect(Rect2(mx - mw * 0.5, my - mh * 0.45, mw, mh), Color(0.35, 0.13, 0.13, 0.92))
		if mouth_open >= 2:
			canvas.draw_rect(Rect2(mx - mw * 0.32, my + mh * 0.04, mw * 0.64, mh * 0.36), Color(0.80, 0.42, 0.42, 0.88))
		canvas.draw_rect(Rect2(mx - mw * 0.5, my - mh * 0.45, mw, mh), lash, false, 1.2)
