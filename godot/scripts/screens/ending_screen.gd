class_name EndingScreen
extends Control
## KOHPITIAM — 11 Endings Final Showcase Screen with Animated 11-Theme Epilog Canvas
## Supports all 11 scene_theme animations:
## golden_heritage, cloud_kitchen, community_shield, ruthless_tycoon, gray_satire,
## franchise, coffee_cart, second_chance, exodus, bryan_takeover, red_seal

signal return_title_requested
signal start_endless_requested
signal open_gallery_requested

const SCENE_THEMES: Array = [
	"golden_heritage",
	"cloud_kitchen",
	"community_shield",
	"ruthless_tycoon",
	"gray_satire",
	"franchise",
	"coffee_cart",
	"second_chance",
	"exodus",
	"bryan_takeover",
	"red_seal",
]

var _scene_canvas: EndingSceneCanvas = null

class EndingSceneCanvas extends Control:
	var scene_theme: String = "golden_heritage"
	var bg_tex: Texture2D = null
	var cast_textures: Dictionary = {}
	var elapsed: float = 0.0

	func setup(p_theme: String, p_bg_path: String) -> void:
		scene_theme = p_theme
		bg_tex = GameData.get_texture_cached(p_bg_path)
		cast_textures.clear()
		for cid in _get_cast_ids():
			var tex: Texture2D = GameData.get_texture_cached("res://assets/art/cutout_%s.png" % cid)
			if tex != null:
				cast_textures[cid] = tex
		queue_redraw()

	func _get_cast_ids() -> Array:
		match scene_theme:
			"golden_heritage":
				return ["kaksiti", "pakhok", "awen", "ratna"]
			"cloud_kitchen":
				return ["ojol", "awen"]
			"community_shield":
				return ["engkong", "kaksiti", "pakhok", "awen"]
			"ruthless_tycoon":
				return ["awen"]
			"gray_satire":
				return ["ormas", "awen", "mafia"]
			"franchise":
				return ["pakhok", "awen", "bryan", "ratna"]
			"coffee_cart":
				return ["kaksiti", "pakhok", "awen"]
			"second_chance":
				return ["pakhok", "awen", "ratna"]
			"exodus":
				return ["pakhok", "awen"]
			"bryan_takeover":
				return ["awen", "bryan"]
			"red_seal":
				return ["awen", "bryan"]
			_:
				return ["pakhok", "awen"]

	func _process(delta: float) -> void:
		if not visible:
			return
		elapsed += delta
		queue_redraw()

	func _draw() -> void:
		var w: float = size.x
		var h: float = size.y
		if w < 20.0 or h < 20.0:
			return
		var t: float = elapsed
		var mono: Font = ThemeBuilder.get_font_mono(700)
		var sans: Font = ThemeBuilder.get_font_sans(700)

		# 1. Ken Burns animated backdrop
		draw_rect(Rect2(0, 0, w, h), Color("#120C09"))
		if bg_tex != null:
			var zoom: float = 1.08 + sin(t * 0.35) * 0.04
			var pan_x: float = sin(t * 0.22) * 14.0
			var dw: float = w * zoom
			var dh: float = h * zoom
			var bx: float = (w - dw) * 0.5 + pan_x
			var by: float = (h - dh) * 0.5
			var tint: Color = _get_bg_tint()
			draw_texture_rect(bg_tex, Rect2(bx, by, dw, dh), false, tint)

		# 2. Theme-specific back atmosphere layer
		_draw_theme_back_fx(w, h, t)

		# 3. Animated cast cutouts with subtle breathing bob
		var ids: Array = _get_cast_ids()
		var n: int = maxi(1, ids.size())
		for i in range(ids.size()):
			var cid: String = str(ids[i])
			var tex: Texture2D = cast_textures.get(cid, null)
			if tex == null:
				continue
			var frac: float = (float(i) + 0.5) / float(n)
			var cx: float = lerpf(w * 0.16, w * 0.84, frac) if n > 1 else w * 0.5
			var ch: float = h * (0.76 if n <= 2 else 0.70)
			if scene_theme == "bryan_takeover" and cid == "bryan":
				ch = h * 0.82
				cx = w * 0.68
			elif scene_theme == "bryan_takeover" and cid == "awen":
				cx = w * 0.30
			var aspect: float = float(tex.get_width()) / float(maxi(1, tex.get_height()))
			var cw: float = ch * aspect
			var bob: float = sin(t * 2.1 + float(i) * 1.1) * 3.0
			var mod_c: Color = Color.WHITE
			if (scene_theme == "bryan_takeover" or scene_theme == "red_seal") and cid == "awen":
				mod_c = Color(0.68, 0.72, 0.82, 0.96)
			elif scene_theme == "ruthless_tycoon":
				mod_c = Color(0.86, 0.92, 0.95, 0.98)
			draw_texture_rect(tex, Rect2(cx - cw * 0.5, h - ch + 8.0 + bob, cw, ch), false, mod_c)

		# 4. Theme-specific foreground props, particles & stamps
		_draw_theme_front_fx(w, h, t, sans, mono)

		# 5. Subtle cinema vignette border
		draw_rect(Rect2(0, 0, w, 12), Color(0, 0, 0, 0.45))
		draw_rect(Rect2(0, h - 14, w, 14), Color(0, 0, 0, 0.52))
		draw_rect(Rect2(0, 0, w, h), ThemeBuilder.BRASS, false, 2.0)

	func _get_bg_tint() -> Color:
		match scene_theme:
			"golden_heritage":
				return Color(1.0, 0.92, 0.72, 0.95)
			"cloud_kitchen":
				return Color(0.55, 0.88, 0.98, 0.88)
			"community_shield":
				return Color(1.0, 0.86, 0.66, 0.92)
			"ruthless_tycoon":
				return Color(0.45, 0.56, 0.62, 0.85)
			"gray_satire":
				return Color(0.66, 0.58, 0.68, 0.82)
			"franchise":
				return Color(0.95, 0.95, 0.80, 0.95)
			"coffee_cart":
				return Color(0.95, 0.82, 0.70, 0.90)
			"second_chance":
				return Color(0.82, 0.88, 0.98, 0.90)
			"exodus":
				return Color(0.58, 0.48, 0.52, 0.82)
			"bryan_takeover":
				return Color(0.76, 0.36, 0.68, 0.86)
			"red_seal":
				return Color(0.52, 0.32, 0.34, 0.84)
			_:
				return Color.WHITE

	func _draw_theme_back_fx(w: float, h: float, t: float) -> void:
		match scene_theme:
			"golden_heritage", "franchise":
				# Radiant rising sunbeams
				var origin: Vector2 = Vector2(w * 0.5, h * 0.15)
				for i in range(8):
					var a0: float = -0.3 + float(i) * 0.42 + sin(t * 0.4) * 0.08
					var poly: PackedVector2Array = PackedVector2Array([
						origin,
						origin + Vector2(cos(a0) * w, sin(a0) * w),
						origin + Vector2(cos(a0 + 0.14) * w, sin(a0 + 0.14) * w),
					])
					draw_colored_polygon(poly, Color(1.0, 0.86, 0.45, 0.10))
			"cloud_kitchen":
				# Digital perspective grid
				for gx in range(0, int(w), 32):
					draw_line(Vector2(gx, 0), Vector2(gx, h), Color(0.22, 0.85, 0.98, 0.12), 1.0)
				for gy in range(0, int(h), 28):
					draw_line(Vector2(0, gy), Vector2(w, gy), Color(0.22, 0.85, 0.98, 0.12), 1.0)
			"bryan_takeover":
				# Neon magenta diagonal takeover slash
				var slash: PackedVector2Array = PackedVector2Array([
					Vector2(w * 0.52, 0), Vector2(w, 0), Vector2(w, h), Vector2(w * 0.34, h)
				])
				draw_colored_polygon(slash, Color(0.95, 0.18, 0.56, 0.22))
			"red_seal":
				# Occasional lightning flash
				var flash: float = maxf(0.0, sin(t * 2.7) * sin(t * 7.3) - 0.86) * 4.5
				if flash > 0.0:
					draw_rect(Rect2(0, 0, w, h), Color(1.0, 0.88, 0.88, clampf(flash, 0.0, 0.35)))
			"ruthless_tycoon":
				# Dramatic cold spotlight
				var spot: PackedVector2Array = PackedVector2Array([
					Vector2(w * 0.5, 0), Vector2(w * 0.22, h), Vector2(w * 0.78, h)
				])
				draw_colored_polygon(spot, Color(0.72, 0.92, 0.95, 0.14))

	func _draw_theme_front_fx(w: float, h: float, t: float, sans: Font, mono: Font) -> void:
		match scene_theme:
			"golden_heritage":
				for i in range(18):
					var px: float = fmod(float(i * 67 + 23) + sin(t * 0.7 + float(i)) * 18.0, w)
					var py: float = h - fmod(t * (22.0 + float(i % 5) * 6.0) + float(i * 39), h)
					draw_circle(Vector2(px, py), 3.0 + float(i % 3), Color(1.0, 0.88, 0.48, 0.55))
				_draw_epilog_badge(w, "WARISAN KULINER 1998", Color("#FFD166"), Color("#24150C"), mono, "star")
			"cloud_kitchen":
				for i in range(6):
					var bx: float = fmod(t * (48.0 + float(i) * 14.0) + float(i * 80), w + 60.0) - 30.0
					var by: float = 28.0 + float(i * 36)
					BaCharts._draw_rounded_rect(self, Rect2(bx, by, 54, 18), Color(0.06, 0.22, 0.28, 0.82), 4.0, Color("#38BDF8"), 1.0)
					draw_string(mono, Vector2(bx + 6, by + 13), "#OJOL+%d" % (i + 1), HORIZONTAL_ALIGNMENT_LEFT, -1, 9, Color("#7DD3FC"))
				_draw_epilog_badge(w, "CLOUD KITCHEN +300%", Color("#38BDF8"), Color("#0B1A24"), mono, "bolt")
			"community_shield":
				# Floating warm lanterns
				for i in range(12):
					var lx: float = fmod(float(i * 44) + sin(t + float(i)) * 10.0, w)
					var ly: float = 24.0 + float((i * 19) % 58) + sin(t * 1.4 + float(i)) * 5.0
					draw_circle(Vector2(lx, ly), 7.0, Color(1.0, 0.62, 0.22, 0.45))
					draw_circle(Vector2(lx, ly), 3.5, Color("#FFE28A"))
				_draw_epilog_badge(w, "SOLIDARITAS WARGA", Color("#45D19E"), Color("#10241C"), mono, "heart")
			"ruthless_tycoon":
				# Falling metallic coins
				for i in range(16):
					var cx: float = fmod(float(i * 37 + 12), w)
					var cy: float = fmod(t * (55.0 + float(i % 4) * 18.0) + float(i * 31), h)
					draw_circle(Vector2(cx, cy), 4.5, Color("#D9A441"))
					draw_circle(Vector2(cx, cy), 2.2, Color("#FFF0A8"))
				_draw_epilog_badge(w, "LABA MAKSIMAL • JIWA KOSONG", Color("#EF6461"), Color("#240E0E"), mono, "coin")
			"gray_satire":
				# Drifting smoky haze bands
				for i in range(5):
					var sy: float = 30.0 + float(i * 45)
					var sx: float = sin(t * 0.6 + float(i)) * 22.0
					draw_rect(Rect2(sx - 20.0, sy, w + 40.0, 22.0), Color(0.42, 0.36, 0.46, 0.16))
				_draw_epilog_badge(w, "KOMPROMI ABU-ABU", Color("#C490D1"), Color("#1E1424"), mono, "cloud")
			"franchise":
				# Connected franchise network star nodes
				var nodes: Array = [Vector2(w * 0.14, 52), Vector2(w * 0.36, 36), Vector2(w * 0.64, 42), Vector2(w * 0.86, 56)]
				for i in range(nodes.size() - 1):
					draw_line(nodes[i], nodes[i + 1], Color(1.0, 0.84, 0.38, 0.65), 2.0)
				for nd in nodes:
					var p: Vector2 = nd as Vector2
					draw_circle(p, 7.0 + sin(t * 3.0) * 1.5, Color(1.0, 0.84, 0.38, 0.35))
					draw_circle(p, 4.0, Color("#FFD166"))
				_draw_epilog_badge(w, "WARALABA NUSANTARA", Color("#FFD166"), Color("#24150C"), mono, "building")
			"coffee_cart":
				# Wooden coffee cart silhouette + rising coffee steam
				var cart_r: Rect2 = Rect2(w * 0.06, h - 78, 92, 56)
				BaCharts._draw_rounded_rect(self, cart_r, Color("#5C351E"), 5.0, ThemeBuilder.BRASS, 2.0)
				draw_rect(Rect2(cart_r.position.x - 6, cart_r.position.y - 10, 104, 12), Color("#8F261E"))
				draw_circle(Vector2(cart_r.position.x + 18, h - 18), 11.0, Color("#24140B"))
				draw_circle(Vector2(cart_r.position.x + 74, h - 18), 11.0, Color("#24140B"))
				for i in range(6):
					var sx: float = cart_r.position.x + 30.0 + float(i * 8) + sin(t * 2.0 + float(i)) * 4.0
					var sy: float = cart_r.position.y - 16.0 - fmod(t * 22.0 + float(i * 12), 42.0)
					draw_circle(Vector2(sx, sy), 4.0, Color(1.0, 0.96, 0.88, 0.38))
				_draw_epilog_badge(w, "GEROBAK KOPI BERMARTABAT", Color("#7EC8F7"), Color("#0F1E2A"), mono, "coffee")
			"second_chance":
				# Brass 90-day extension seal pulse
				var pulse: float = 0.88 + sin(t * 3.0) * 0.12
				var seal_c: Vector2 = Vector2(w - 58.0, 56.0)
				draw_circle(seal_c, 32.0 * pulse, Color(0.85, 0.64, 0.25, 0.25))
				draw_arc(seal_c, 26.0, 0.0, TAU, 32, Color("#FFD166"), 2.5, true)
				draw_string(mono, Vector2(seal_c.x - 20.0, seal_c.y + 4.0), "90 HARI", HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#FFD166"))
				_draw_epilog_badge(w, "DISPENSASI RESTRUKTURISASI", Color("#FFD166"), Color("#24150C"), mono, "scroll")
			"exodus":
				# Gentle melancholic rain streaks
				for i in range(26):
					var rx: float = fmod(float(i * 29) - t * 25.0, w)
					if rx < 0.0:
						rx += w
					var ry: float = fmod(t * 140.0 + float(i * 37), h)
					draw_line(Vector2(rx, ry), Vector2(rx - 4.0, ry + 14.0), Color(0.76, 0.84, 0.94, 0.38), 1.2)
				_draw_epilog_badge(w, "TUTUP SUKARELA", Color("#F4A261"), Color("#24150C"), mono, "rain")
			"bryan_takeover":
				# Rival neon banner
				_draw_epilog_badge(w, "BRYAN MODERN CAFE TAKEOVER", Color("#FF499E"), Color("#240A18"), mono, "bolt")
			"red_seal":
				# Heavy rain + diagonal yellow caution stripe + pulsing SEGEL MERAH stamp
				for i in range(36):
					var rx: float = fmod(float(i * 23) - t * 40.0, w)
					if rx < 0.0:
						rx += w
					var ry: float = fmod(t * 210.0 + float(i * 31), h)
					draw_line(Vector2(rx, ry), Vector2(rx - 6.0, ry + 18.0), Color(0.85, 0.90, 0.98, 0.44), 1.4)
				draw_line(Vector2(0, h - 54), Vector2(w, h - 30), Color("#FACC15"), 10.0)
				draw_line(Vector2(0, h - 54), Vector2(w, h - 30), Color("#1A110C"), 2.0)
				var sw: float = 196.0
				var sh: float = 40.0
				var pulse2: float = 0.85 + absf(sin(t * 3.5)) * 0.15
				BaCharts._draw_rounded_rect(self, Rect2((w - sw) * 0.5, 22.0, sw, sh), Color(0.68, 0.08, 0.08, 0.92 * pulse2), 6.0, Color("#FF9B9B"), 2.5)
				var stxt: String = "SEGEL MERAH LELANG"
				var stw: float = sans.get_string_size(stxt, HORIZONTAL_ALIGNMENT_LEFT, -1, 14).x
				draw_string(sans, Vector2((w - stw) * 0.5, 47.0), stxt, HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color("#FFF7E4"))

	func _draw_epilog_badge(w: float, text: String, border_c: Color, bg_c: Color, mono: Font, icon_id: String = "star") -> void:
		var ic_w: float = 16.0
		var tw: float = mono.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, 10).x + 20.0 + ic_w
		var bx: float = clampf((w - tw) * 0.5, 8.0, w - tw - 8.0)
		BaCharts._draw_rounded_rect(self, Rect2(bx, 10.0, tw, 22.0), Color(bg_c.r, bg_c.g, bg_c.b, 0.90), 5.0, border_c, 1.5)
		var ic_tex: Texture2D = PixelAtlas.get_icon(icon_id)
		if ic_tex != null:
			draw_texture_rect(ic_tex, Rect2(bx + 6.0, 14.0, 14.0, 14.0), false)
		draw_string(mono, Vector2(bx + 24.0, 25.0), text, HORIZONTAL_ALIGNMENT_LEFT, -1, 10, border_c)

func show_ending(ending: Dictionary) -> void:
	for c in get_children():
		c.queue_free()
	_scene_canvas = null

	var bg_path: String = str(ending.get("bg", "res://assets/art/bg_kopitiam_interior.webp"))
	var bg_tex: Texture2D = GameData.get_texture_cached(bg_path)
	if bg_tex != null:
		var bg: TextureRect = TextureRect.new()
		bg.texture = bg_tex
		bg.set_anchors_preset(Control.PRESET_FULL_RECT)
		bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		bg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		bg.modulate = Color(0.35, 0.32, 0.30, 1.0)
		add_child(bg)

	var shade: ColorRect = ColorRect.new()
	shade.color = Color(0.06, 0.03, 0.02, 0.72)
	shade.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(shade)

	var sc: ScrollContainer = ScrollContainer.new()
	sc.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(sc)

	var m: MarginContainer = MarginContainer.new()
	m.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	m.add_theme_constant_override("margin_left", 96)
	m.add_theme_constant_override("margin_right", 96)
	m.add_theme_constant_override("margin_top", 24)
	m.add_theme_constant_override("margin_bottom", 24)
	sc.add_child(m)

	var tone: String = str(ending.get("tone", "gold"))
	var bd_col: Color = ThemeBuilder.BRASS if tone == "gold" else (ThemeBuilder.DANGER if tone == "danger" else (ThemeBuilder.JADE_GLOW if tone == "pos" else ThemeBuilder.INFO))
	var card: PanelContainer = ThemeBuilder.make_modal_panel(0, bd_col)
	m.add_child(card)

	var shell_vb: VBoxContainer = VBoxContainer.new()
	shell_vb.add_theme_constant_override("separation", 0)
	card.add_child(shell_vb)

	var hero_pad: MarginContainer = MarginContainer.new()
	hero_pad.add_theme_constant_override("margin_left", 24)
	hero_pad.add_theme_constant_override("margin_right", 24)
	hero_pad.add_theme_constant_override("margin_top", 22)
	hero_pad.add_theme_constant_override("margin_bottom", 20)

	# 2-Column Hero (Left: Narrative + Lesson, Right: Animated Scene Canvas + Evaluation Scorecard)
	var hero_hb: HBoxContainer = HBoxContainer.new()
	hero_hb.add_theme_constant_override("separation", 18)

	# Left Column
	var left_vb: VBoxContainer = VBoxContainer.new()
	left_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_vb.size_flags_stretch_ratio = 1.22
	left_vb.add_theme_constant_override("separation", 10)

	var badge_bg: Color = Color("#6B4B12") if tone == "gold" else (Color("#6C1E1E") if tone == "danger" else (ThemeBuilder.JADE if tone == "pos" else Color("#1D4E89")))
	var badge_fg: Color = ThemeBuilder.GOLD_BRIGHT if tone == "gold" else Color("#FFF7E4")
	var badge_wrap: HBoxContainer = HBoxContainer.new()
	badge_wrap.add_child(ThemeBuilder.make_pixel_badge(
		"ENDING %d / 11 • %s" % [int(ending.get("id", 1)), str(ending.get("category", "")).to_upper()],
		badge_bg,
		badge_fg,
		8,
		bd_col
	))
	left_vb.add_child(badge_wrap)
	left_vb.add_child(ThemeBuilder.make_bold_label("\"%s\"" % str(ending.get("name", "")), 24, ThemeBuilder.GOLD_BRIGHT, true))
	left_vb.add_child(ThemeBuilder.make_bold_label(str(ending.get("subtitle", "")), 14, ThemeBuilder.JADE_GLOW, true))

	var story_card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.WOOD_BEVEL, 14)
	story_card.add_child(ThemeBuilder.make_label(str(ending.get("story", "")), 13, ThemeBuilder.TEXT_LIGHT, true))
	left_vb.add_child(story_card)

	var lesson_card: PanelContainer = ThemeBuilder.make_accent_card(Color("#1A2D24"), ThemeBuilder.JADE_GLOW, ThemeBuilder.JADE_GLOW, 13, 5, 8)
	var lvb: VBoxContainer = VBoxContainer.new()
	lvb.add_theme_constant_override("separation", 4)
	lvb.add_child(PixelAtlas.make_icon_label_row("bulb", "Pelajaran Business Analyst:", 13, ThemeBuilder.STATUS_GOOD, 16))
	lvb.add_child(ThemeBuilder.make_label(str(ending.get("lesson", "")), 13, Color("#EBF8F1"), true))
	lesson_card.add_child(lvb)
	left_vb.add_child(lesson_card)
	hero_hb.add_child(left_vb)

	# Right Column: Animated 11-Theme Epilog Canvas + Evaluation Stats
	var right_vb: VBoxContainer = VBoxContainer.new()
	right_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_vb.size_flags_stretch_ratio = 0.85
	right_vb.add_theme_constant_override("separation", 10)

	_scene_canvas = EndingSceneCanvas.new()
	_scene_canvas.custom_minimum_size = Vector2(360, 240)
	_scene_canvas.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_scene_canvas.setup(str(ending.get("scene_theme", "golden_heritage")), bg_path)
	right_vb.add_child(_scene_canvas)

	var total_debt: int = GameState.get_total_bank_debt()
	var net_kas: int = GameState.kas - total_debt
	var duel_won: bool = bool(GameState.minigame_results.get("day7_duel", false))

	var stats_card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.WOOD_BEVEL, 12)
	var svb: VBoxContainer = VBoxContainer.new()
	svb.add_theme_constant_override("separation", 5)
	svb.add_child(_make_stat_row("Kas Akhir:", GameState.format_rp(GameState.kas), ThemeBuilder.GOLD_BRIGHT))
	if total_debt > 0:
		svb.add_child(_make_stat_row("Utang Bank Aktif:", "-" + GameState.format_rp(total_debt), ThemeBuilder.STATUS_DANGER))
		svb.add_child(_make_stat_row("Kas Bersih (Evaluasi):", GameState.format_rp(net_kas), ThemeBuilder.STATUS_GOOD if net_kas >= GameData.BANK_TARGET_KAS else ThemeBuilder.STATUS_DANGER))
	svb.add_child(_make_stat_row("Skor Percaya:", str(GameState.percaya), ThemeBuilder.STATUS_GOOD))
	svb.add_child(_make_stat_row("Skor Data:", str(GameState.data_score), ThemeBuilder.INFO))
	svb.add_child(_make_stat_row("Duel Meja Bank:", "MENANG" if duel_won else "KALAH", ThemeBuilder.STATUS_GOOD if duel_won else ThemeBuilder.STATUS_DANGER))
	stats_card.add_child(svb)
	right_vb.add_child(stats_card)

	hero_hb.add_child(right_vb)
	hero_pad.add_child(hero_hb)
	shell_vb.add_child(hero_pad)

	# Distinct Dark Story Footer (matches Web .story-footer)
	var foot_panel: PanelContainer = PanelContainer.new()
	var foot_sb: StyleBoxFlat = StyleBoxFlat.new()
	foot_sb.bg_color = Color(0.11, 0.07, 0.05, 0.92)
	foot_sb.border_color = ThemeBuilder.WOOD_BEVEL
	foot_sb.border_width_top = 2
	foot_sb.content_margin_left = 24
	foot_sb.content_margin_right = 24
	foot_sb.content_margin_top = 14
	foot_sb.content_margin_bottom = 14
	foot_panel.add_theme_stylebox_override("panel", foot_sb)

	var foot_hb: HBoxContainer = HBoxContainer.new()
	foot_hb.add_theme_constant_override("separation", 10)
	var col_hb: HBoxContainer = HBoxContainer.new()
	col_hb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	col_hb.add_theme_constant_override("separation", 6)
	col_hb.add_child(ThemeBuilder.make_label("Koleksi Ending Terbuka:", 13, ThemeBuilder.TEXT_MUTED, false))
	col_hb.add_child(ThemeBuilder.make_mono_label("%d / 11" % GameState.get_unlocked_endings().size(), 14, ThemeBuilder.GOLD_BRIGHT))
	foot_hb.add_child(col_hb)

	var b_endless: Button = Button.new()
	b_endless.text = "Lanjut Mode Endless"
	b_endless.icon = PixelAtlas.get_icon("fire")
	ThemeBuilder.style_button(b_endless, "gold", true)
	b_endless.pressed.connect(func():
		SoundFX.play_click()
		start_endless_requested.emit()
	)
	foot_hb.add_child(b_endless)

	var b_gal: Button = Button.new()
	b_gal.text = "Koleksi 11 Ending"
	b_gal.icon = PixelAtlas.get_icon("trophy")
	ThemeBuilder.style_button(b_gal, "secondary", true)
	b_gal.pressed.connect(func():
		SoundFX.play_click()
		open_gallery_requested.emit()
	)
	foot_hb.add_child(b_gal)

	var b_home: Button = Button.new()
	b_home.text = "Menu Utama"
	b_home.icon = PixelAtlas.get_icon("home")
	ThemeBuilder.style_button(b_home, "primary", true)
	b_home.pressed.connect(func():
		SoundFX.play_click()
		return_title_requested.emit()
	)
	foot_hb.add_child(b_home)

	foot_panel.add_child(foot_hb)
	shell_vb.add_child(foot_panel)

func _make_stat_row(k: String, v: String, vcol: Color) -> HBoxContainer:
	var hb: HBoxContainer = HBoxContainer.new()
	var kl: Label = ThemeBuilder.make_label(k, 12, ThemeBuilder.TEXT_MUTED, false)
	kl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hb.add_child(kl)
	hb.add_child(ThemeBuilder.make_mono_label(v, 13, vcol))
	return hb
