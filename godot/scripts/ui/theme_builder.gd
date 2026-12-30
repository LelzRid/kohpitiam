class_name ThemeBuilder
extends RefCounted
## KOHPITIAM — Authentic Stardew Carved Teak Wood & Peranakan Brass Theme + Web Google Fonts + Native Tween Juice
## Palette 1:1 with kohpitiam/css/base.css, layout.css, prep.css, ops.css, modals.css
## Fonts: PressStart2P (Display/Sharp Badges), SpaceGrotesk (Body/Buttons/Tabs), JetBrainsMono (Numeric/Rp/%/Clock/BEP/Score)

const THEME_RES_PATH: String = "res://assets/themes/kopitiam_theme.tres"

# Latar & Panel
const BG_DEEP: Color = Color("#1E1410")
const BG_PANEL: Color = Color("#2C1E16")
const BG_CARD: Color = Color("#38261B")
const BG_CREAM: Color = Color("#F4E7CB")
const BG_PAPER: Color = Color("#E8D5AE")

# Kayu & Border
const WOOD_OUTLINE: Color = Color("#2A1A14")
const WOOD_FRAME: Color = Color("#4A2B18")
const WOOD_BEVEL: Color = Color("#7A4A28")
const WOOD_HI: Color = Color("#A86E3E")
const BRASS: Color = Color("#D9A441")
const GOLD_BRIGHT: Color = Color("#FAD4A6")
const COFFEE: Color = Color("#5C3A21")
const COFFEE_DARK: Color = Color("#382112")

# Status & Aksen
const JADE: Color = Color("#246E54")
const JADE_LIGHT: Color = Color("#2E8B6A")
const JADE_GLOW: Color = Color("#52B788")
const STATUS_GOOD: Color = Color("#7BE3B3")
const BRICK: Color = Color("#C84B31")
const DANGER: Color = Color("#D9534F")
const STATUS_DANGER: Color = Color("#FF8585")
const WARNING: Color = Color("#F2A65A")
const INFO: Color = Color("#8CB8DE")
const STATUS_GOLD: Color = Color("#FFD166")

# Teks
const TEXT_LIGHT: Color = Color("#F6ECD4")
const TEXT_MUTED: Color = Color("#E8DAC0")
const TEXT_DARK: Color = Color("#2C1B12")

const FONT_PIXEL_PATH: String = "res://assets/fonts/PressStart2P-Regular.ttf"
const FONT_SANS_PATH: String = "res://assets/fonts/SpaceGrotesk.ttf"
const FONT_MONO_PATH: String = "res://assets/fonts/JetBrainsMono.ttf"

static var _font_cache: Dictionary = {}
static var _theme_cache: Theme = null

static func _load_font_file(path: String) -> FontFile:
	if _font_cache.has(path):
		return _font_cache[path] as FontFile
	if ResourceLoader.exists(path):
		var res: Resource = load(path)
		if res is FontFile:
			_font_cache[path] = res
			return res as FontFile
	var ff: FontFile = FontFile.new()
	if FileAccess.file_exists(path) and ff.load_dynamic_font(path) == OK:
		_font_cache[path] = ff
		return ff
	return null

static func get_font_pixel() -> Font:
	var ff: FontFile = _load_font_file(FONT_PIXEL_PATH)
	return ff if ff != null else ThemeDB.fallback_font

static func get_font_sans(weight: int = 500) -> Font:
	var cache_k: String = "sans_%d" % weight
	if _font_cache.has(cache_k):
		return _font_cache[cache_k] as Font
	var ff: FontFile = _load_font_file(FONT_SANS_PATH)
	if ff == null:
		return ThemeDB.fallback_font
	var fv: FontVariation = FontVariation.new()
	fv.base_font = ff
	fv.variation_opentype = {"wght": weight}
	_font_cache[cache_k] = fv
	return fv

static func get_font_mono(weight: int = 700) -> Font:
	var cache_k: String = "mono_%d" % weight
	if _font_cache.has(cache_k):
		return _font_cache[cache_k] as Font
	var ff: FontFile = _load_font_file(FONT_MONO_PATH)
	if ff == null:
		return ThemeDB.fallback_font
	var fv: FontVariation = FontVariation.new()
	fv.base_font = ff
	fv.variation_opentype = {"wght": weight}
	_font_cache[cache_k] = fv
	return fv

static func apply_pixel_font(ctrl: Control, font_size: int = 16) -> void:
	ctrl.add_theme_font_override("font", get_font_pixel())
	ctrl.add_theme_font_size_override("font_size", font_size)

static func apply_sans_font(ctrl: Control, font_size: int = 14, weight: int = 600) -> void:
	ctrl.add_theme_font_override("font", get_font_sans(weight))
	ctrl.add_theme_font_size_override("font_size", font_size)

static func apply_mono_font(ctrl: Control, font_size: int = 14, weight: int = 700) -> void:
	ctrl.add_theme_font_override("font", get_font_mono(weight))
	ctrl.add_theme_font_size_override("font_size", font_size)

static func _make_box(bg: Color, border: Color, border_w: int = 2, radius: int = 6, pad: int = 8, shadow_size: int = 0, bottom_bevel_extra: int = 0) -> StyleBoxFlat:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(border_w)
	if bottom_bevel_extra > 0:
		sb.border_width_bottom = border_w + bottom_bevel_extra
	sb.set_corner_radius_all(radius)
	sb.set_content_margin_all(pad)
	if shadow_size > 0:
		sb.shadow_color = Color(0.08, 0.05, 0.04, 0.56)
		sb.shadow_size = shadow_size
		sb.shadow_offset = Vector2(0, 3)
	return sb

static func build_theme_resource() -> Theme:
	var t: Theme = Theme.new()
	var font_sans_500: Font = get_font_sans(500)
	var font_sans_700: Font = get_font_sans(700)
	var font_pixel: Font = get_font_pixel()
	var font_mono_700: Font = get_font_mono(700)

	t.default_font = font_sans_500
	t.default_font_size = 14

	# PanelContainer (carved teak wood frame: #2C1E16 + 2px #7A4A28)
	t.set_stylebox("panel", "PanelContainer", _make_box(BG_PANEL, WOOD_BEVEL, 2, 7, 12, 6))

	# ModalFrame variation (thick carved wood modal box: #2C1E16 + 3px #A86E3E + deep shadow)
	t.set_type_variation("ModalFrame", "PanelContainer")
	var modal_sb: StyleBoxFlat = _make_box(BG_PANEL, WOOD_HI, 3, 8, 18, 16, 1)
	t.set_stylebox("panel", "ModalFrame", modal_sb)

	# CreamLedger / WartaPaper variation (aged cream paper cards: #F4E7CB + 3px #6B4226)
	t.set_type_variation("CreamLedger", "PanelContainer")
	t.set_stylebox("panel", "CreamLedger", _make_box(BG_CREAM, Color("#6B4226"), 3, 7, 12, 5))

	# BadgeChip variation (compact jade pill)
	t.set_type_variation("BadgeChip", "PanelContainer")
	var chip_sb: StyleBoxFlat = _make_box(JADE, JADE_GLOW, 2, 4, 5, 0)
	chip_sb.content_margin_left = 8
	chip_sb.content_margin_right = 8
	t.set_stylebox("panel", "BadgeChip", chip_sb)

	# Typography Variations: PixelHeading, PixelBadge, MonoNumeric
	t.set_type_variation("PixelHeading", "Label")
	t.set_font("font", "PixelHeading", font_pixel)
	t.set_font_size("font_size", "PixelHeading", 16)
	t.set_color("font_color", "PixelHeading", STATUS_GOLD)

	t.set_type_variation("PixelBadge", "Label")
	t.set_font("font", "PixelBadge", font_pixel)
	t.set_font_size("font_size", "PixelBadge", 9)
	t.set_color("font_color", "PixelBadge", BG_CREAM)

	t.set_type_variation("MonoNumeric", "Label")
	t.set_font("font", "MonoNumeric", font_mono_700)
	t.set_font_size("font_size", "MonoNumeric", 14)
	t.set_color("font_color", "MonoNumeric", GOLD_BRIGHT)

	# Button (Web .btn-secondary teak default with 3D bottom lip)
	t.set_font("font", "Button", font_sans_700)
	t.set_font_size("font_size", "Button", 13)
	var btn_n: StyleBoxFlat = _make_box(WOOD_FRAME, WOOD_HI, 2, 5, 8, 2, 1)
	btn_n.content_margin_left = 12
	btn_n.content_margin_right = 12
	var btn_h: StyleBoxFlat = _make_box(Color("#5C361E"), BRASS, 2, 5, 8, 3, 1)
	btn_h.content_margin_left = 12
	btn_h.content_margin_right = 12
	var btn_p: StyleBoxFlat = _make_box(Color("#341D10"), BRASS, 2, 5, 8, 0, 0)
	btn_p.content_margin_left = 12
	btn_p.content_margin_right = 12
	var btn_d: StyleBoxFlat = _make_box(Color("#291B13"), Color("#4E3526"), 2, 5, 8, 0, 0)
	btn_d.content_margin_left = 12
	btn_d.content_margin_right = 12
	var btn_f: StyleBoxFlat = _make_box(Color(0, 0, 0, 0), GOLD_BRIGHT, 2, 5, 8, 0)
	t.set_stylebox("normal", "Button", btn_n)
	t.set_stylebox("hover", "Button", btn_h)
	t.set_stylebox("pressed", "Button", btn_p)
	t.set_stylebox("disabled", "Button", btn_d)
	t.set_stylebox("focus", "Button", btn_f)
	t.set_color("font_color", "Button", BG_CREAM)
	t.set_color("font_hover_color", "Button", Color("#FFFDF5"))
	t.set_color("font_pressed_color", "Button", GOLD_BRIGHT)
	t.set_color("font_disabled_color", "Button", Color("#9B8672"))

	# LineEdit (dark espresso input matching .sb-name-input & .sb-search-input)
	t.set_font("font", "LineEdit", font_sans_500)
	var le_n: StyleBoxFlat = _make_box(Color("#1A110C"), WOOD_BEVEL, 2, 6, 9, 0)
	var le_f: StyleBoxFlat = _make_box(Color("#221610"), BRASS, 2, 6, 9, 0)
	t.set_stylebox("normal", "LineEdit", le_n)
	t.set_stylebox("focus", "LineEdit", le_f)
	t.set_stylebox("read_only", "LineEdit", _make_box(Color("#20150F"), Color("#473022"), 2, 6, 9, 0))
	t.set_color("font_color", "LineEdit", TEXT_LIGHT)
	t.set_color("font_placeholder_color", "LineEdit", Color("#A48E78"))
	t.set_color("caret_color", "LineEdit", GOLD_BRIGHT)
	t.set_color("selection_color", "LineEdit", Color(0.85, 0.64, 0.25, 0.35))

	# TabBar & TabContainer (Active tab = Warm Cream #F4E7CB + dark ink #2C1B12 + Brass border — exact CSS!)
	t.set_font("font", "TabBar", font_sans_700)
	t.set_stylebox("tab_selected", "TabBar", _make_box(BG_CREAM, BRASS, 2, 5, 8, 0))
	t.set_stylebox("tab_unselected", "TabBar", _make_box(BG_CARD, WOOD_BEVEL, 2, 5, 8, 0))
	t.set_stylebox("tab_hovered", "TabBar", _make_box(WOOD_FRAME, BRASS, 2, 5, 8, 0))
	t.set_color("font_selected_color", "TabBar", TEXT_DARK)
	t.set_color("font_unselected_color", "TabBar", TEXT_MUTED)
	t.set_color("font_hovered_color", "TabBar", BG_CREAM)
	t.set_stylebox("panel", "TabContainer", _make_box(BG_PANEL, WOOD_BEVEL, 2, 7, 10, 4))

	# ProgressBar
	var pb_bg: StyleBoxFlat = _make_box(Color(0.08, 0.05, 0.03, 0.88), WOOD_OUTLINE, 1, 4, 0, 0)
	var pb_fill: StyleBoxFlat = _make_box(JADE_GLOW, JADE_GLOW, 0, 4, 0, 0)
	t.set_stylebox("background", "ProgressBar", pb_bg)
	t.set_stylebox("fill", "ProgressBar", pb_fill)
	t.set_font("font", "ProgressBar", font_mono_700)
	t.set_color("font_color", "ProgressBar", TEXT_LIGHT)

	# HSlider (warm brass grabber)
	var sl_bg: StyleBoxFlat = _make_box(Color("#1A110C"), WOOD_BEVEL, 1, 4, 3, 0)
	var sl_fill: StyleBoxFlat = _make_box(BRASS, BRASS, 0, 4, 3, 0)
	t.set_stylebox("slider", "HSlider", sl_bg)
	t.set_stylebox("grabber_area", "HSlider", sl_fill)
	t.set_stylebox("grabber_area_highlight", "HSlider", _make_box(STATUS_GOLD, STATUS_GOLD, 0, 4, 3, 0))

	# HSeparator (subtle dashed/warm wood rule)
	var sep_sb: StyleBoxLine = StyleBoxLine.new()
	sep_sb.color = Color(0.659, 0.431, 0.243, 0.36)
	sep_sb.thickness = 1
	t.set_stylebox("separator", "HSeparator", sep_sb)

	# Scrollbars (subtle warm teak thumb)
	var sb_track: StyleBoxFlat = _make_box(Color("#1A110C"), Color("#2E1D14"), 1, 4, 2, 0)
	var sb_grab: StyleBoxFlat = _make_box(WOOD_BEVEL, WOOD_HI, 1, 4, 2, 0)
	var sb_grab_hl: StyleBoxFlat = _make_box(WOOD_HI, BRASS, 1, 4, 2, 0)
	for bar_type in ["VScrollBar", "HScrollBar"]:
		t.set_stylebox("scroll", bar_type, sb_track)
		t.set_stylebox("grabber", bar_type, sb_grab)
		t.set_stylebox("grabber_highlight", bar_type, sb_grab_hl)
		t.set_stylebox("grabber_pressed", bar_type, sb_grab_hl)

	# TooltipPanel & TooltipLabel (for BA Glossary ? tooltips)
	var tt_sb: StyleBoxFlat = _make_box(Color("#1B120C"), BRASS, 2, 8, 10, 8)
	t.set_stylebox("panel", "TooltipPanel", tt_sb)
	t.set_font("font", "TooltipLabel", font_sans_500)
	t.set_font_size("font_size", "TooltipLabel", 12)
	t.set_color("font_color", "TooltipLabel", TEXT_LIGHT)

	# PopupPanel / PopupMenu
	t.set_stylebox("panel", "PopupPanel", _make_box(BG_PANEL, BRASS, 2, 7, 10, 8))
	t.set_stylebox("panel", "PopupMenu", _make_box(BG_PANEL, BRASS, 2, 7, 6, 8))
	t.set_stylebox("hover", "PopupMenu", _make_box(WOOD_FRAME, BRASS, 1, 4, 4, 0))
	t.set_color("font_color", "PopupMenu", TEXT_LIGHT)

	# Label & RichTextLabel
	t.set_color("font_color", "Label", TEXT_LIGHT)
	t.set_color("default_color", "RichTextLabel", TEXT_LIGHT)
	t.set_font("bold_font", "RichTextLabel", font_sans_700)
	t.set_font("mono_font", "RichTextLabel", font_mono_700)
	return t

static func create_theme() -> Theme:
	if _theme_cache != null:
		return _theme_cache
	if ResourceLoader.exists(THEME_RES_PATH):
		var loaded: Resource = load(THEME_RES_PATH)
		if loaded is Theme:
			_theme_cache = loaded as Theme
			return _theme_cache
	_theme_cache = build_theme_resource()
	return _theme_cache

static func save_theme_resource(path: String = THEME_RES_PATH) -> Error:
	var built: Theme = build_theme_resource()
	var dir_path: String = path.get_base_dir()
	if not DirAccess.dir_exists_absolute(ProjectSettings.globalize_path(dir_path)):
		DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(dir_path))
	var err: Error = ResourceSaver.save(built, path)
	if err == OK:
		_theme_cache = built
	return err

# ==============================================================================
# CARD & PANEL FACTORIES (1:1 WITH CSS .panel-card, .modal-box, .warta-paper-card)
# ==============================================================================

static func make_card(bg: Color = Color("#2C1E16"), border: Color = Color("#7A4A28"), pad: int = 12, border_w: int = 2, radius: int = 7) -> PanelContainer:
	var p: PanelContainer = PanelContainer.new()
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	var final_bg: Color = bg
	var final_bd: Color = border
	if bg == Color("#15201b") or bg == Color("#151f1b") or bg == Color("#141e1a") or bg == Color("#121a16"):
		final_bg = BG_PANEL
	elif bg == Color("#192620") or bg == Color("#18221e") or bg == Color("#18241e") or bg == Color("#16211c"):
		final_bg = BG_CARD
	elif bg == Color("#111a16") or bg == Color("#121c17"):
		final_bg = Color("#241710")
	if border == Color("#345445") or border == Color("#2c4a3d") or border == Color("#2a3a32"):
		final_bd = WOOD_BEVEL
	elif border == Color("#ffd166"):
		final_bd = BRASS

	sb.bg_color = final_bg
	sb.border_color = final_bd
	sb.set_border_width_all(border_w)
	sb.set_corner_radius_all(radius)
	sb.set_content_margin_all(pad)
	sb.shadow_color = Color(0.08, 0.05, 0.04, 0.48)
	sb.shadow_size = 6
	sb.shadow_offset = Vector2(0, 3)
	p.add_theme_stylebox_override("panel", sb)
	return p

static func make_modal_panel(pad: int = 18, accent_border: Color = WOOD_HI) -> PanelContainer:
	var p: PanelContainer = PanelContainer.new()
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = BG_PANEL
	sb.border_color = accent_border
	sb.set_border_width_all(3)
	sb.border_width_bottom = 4
	sb.set_corner_radius_all(8)
	sb.set_content_margin_all(pad)
	sb.shadow_color = Color(0.04, 0.02, 0.01, 0.78)
	sb.shadow_size = 18
	sb.shadow_offset = Vector2(0, 8)
	p.add_theme_stylebox_override("panel", sb)
	return p

static func make_warta_card(pad: int = 12) -> PanelContainer:
	var p: PanelContainer = PanelContainer.new()
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = BG_CREAM
	sb.border_color = Color("#6B4226")
	sb.set_border_width_all(3)
	sb.set_corner_radius_all(7)
	sb.set_content_margin_all(pad)
	sb.shadow_color = Color(0.08, 0.05, 0.04, 0.46)
	sb.shadow_size = 6
	sb.shadow_offset = Vector2(0, 3)
	p.add_theme_stylebox_override("panel", sb)
	return p

static func make_accent_card(bg: Color, border_col: Color, left_accent: Color, pad: int = 10, left_w: int = 5, radius: int = 7) -> PanelContainer:
	var p: PanelContainer = PanelContainer.new()
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = left_accent
	sb.border_width_left = left_w
	sb.border_width_top = 2
	sb.border_width_right = 2
	sb.border_width_bottom = 2
	sb.set_corner_radius_all(radius)
	sb.set_content_margin_all(pad)
	sb.shadow_color = Color(0.06, 0.03, 0.02, 0.42)
	sb.shadow_size = 4
	sb.shadow_offset = Vector2(0, 2)
	if border_col != left_accent:
		# Blend outer tint subtly on shadow so left stripe stays focal
		sb.border_color = left_accent
	p.add_theme_stylebox_override("panel", sb)
	return p

# ==============================================================================
# BUTTON STYLING & NATIVE GODOT UI JUICE (TWEEN MICRO-INTERACTIONS)
# ==============================================================================

static func style_button(btn: Button, kind: String = "primary", compact: bool = false) -> void:
	var bg: Color = WOOD_FRAME
	var bd: Color = WOOD_HI
	var txt: Color = BG_CREAM
	var hov_bg: Color = Color("#5C361E")
	var hov_bd: Color = BRASS
	var hov_txt: Color = Color("#FFFDF5")
	var dis_bg: Color = Color("#2A1D16")
	var dis_bd: Color = Color("#4A3326")
	var dis_txt: Color = Color("#9B8672")
	var radius: int = 5
	var b_extra: int = 1

	match kind:
		"gold":
			bg = Color("#DF9E2E")
			bd = Color("#FFF1C9")
			txt = WOOD_OUTLINE
			hov_bg = Color("#F0B443")
			hov_bd = Color("#FFF8E0")
			hov_txt = WOOD_OUTLINE
			b_extra = 2
		"decision_lock":
			bg = Color("#D99422")
			bd = Color("#FFF3CF")
			txt = Color("#241307")
			hov_bg = Color("#F5B841")
			hov_bd = Color("#FFF8E0")
			hov_txt = Color("#241307")
			dis_bg = Color("#C4841C")
			dis_bd = Color("#FAD4A6")
			dis_txt = Color("#241307")
			b_extra = 2
		"primary", "success":
			bg = JADE
			bd = JADE_GLOW
			txt = TEXT_LIGHT
			hov_bg = JADE_LIGHT
			hov_bd = STATUS_GOOD
			hov_txt = Color("#FFFFFF")
			b_extra = 2
		"danger":
			bg = BRICK
			bd = Color("#F29494")
			txt = Color("#FFFFFF")
			hov_bg = Color("#D9534F")
			hov_bd = Color("#FFC6C6")
			hov_txt = Color("#FFFFFF")
			b_extra = 2
		"ba", "info":
			bg = Color("#2B4E6E")
			bd = INFO
			txt = TEXT_LIGHT
			hov_bg = Color("#345E84")
			hov_bd = Color("#B8DAFA")
			hov_txt = Color("#FFFFFF")
			b_extra = 1
		"continue":
			bg = Color("#2563EB")
			bd = Color("#93C5FD")
			txt = Color("#FFFFFF")
			hov_bg = Color("#3B82F6")
			hov_bd = Color("#BFDBFE")
			hov_txt = Color("#FFFFFF")
			b_extra = 2
		"purple":
			bg = Color("#5C2D7A")
			bd = Color("#D8B4FE")
			txt = Color("#FAF5FF")
			hov_bg = Color("#713996")
			hov_bd = Color("#E9D5FF")
			hov_txt = Color("#FFFFFF")
		"secondary_gold":
			bg = WOOD_FRAME
			bd = BRASS
			txt = BG_CREAM
			hov_bg = Color("#5C361E")
			hov_bd = GOLD_BRIGHT
			hov_txt = Color("#FFFDF5")
		"tab_active":
			bg = BG_CREAM
			bd = BRASS
			txt = TEXT_DARK
			hov_bg = Color("#FAF0D8")
			hov_bd = STATUS_GOLD
			hov_txt = TEXT_DARK
			b_extra = 0
		"tab_inactive":
			bg = Color("#362216")
			bd = WOOD_BEVEL
			txt = TEXT_MUTED
			hov_bg = WOOD_FRAME
			hov_bd = BRASS
			hov_txt = BG_CREAM
			b_extra = 0
		"secondary":
			bg = WOOD_FRAME
			bd = WOOD_HI
			txt = BG_CREAM
			hov_bg = Color("#5C361E")
			hov_bd = BRASS
			hov_txt = Color("#FFFDF5")

	var pad_v: int = 5 if compact else 8
	var pad_h: int = 8 if compact else 12

	var n: StyleBoxFlat = StyleBoxFlat.new()
	n.bg_color = bg
	n.border_color = bd
	n.set_border_width_all(2)
	n.border_width_bottom = 2 + b_extra
	n.set_corner_radius_all(radius)
	n.content_margin_left = pad_h
	n.content_margin_right = pad_h
	n.content_margin_top = pad_v
	n.content_margin_bottom = pad_v
	n.shadow_color = Color(0.06, 0.03, 0.02, 0.36)
	n.shadow_size = 3
	n.shadow_offset = Vector2(0, 2)

	var h: StyleBoxFlat = n.duplicate()
	h.bg_color = hov_bg
	h.border_color = hov_bd
	h.shadow_size = 4

	var p: StyleBoxFlat = n.duplicate()
	p.bg_color = bg.darkened(0.14)
	p.border_width_bottom = 2
	p.shadow_size = 0
	p.shadow_offset = Vector2.ZERO

	var d: StyleBoxFlat = n.duplicate()
	d.bg_color = dis_bg
	d.border_color = dis_bd
	d.border_width_bottom = 2
	d.shadow_size = 0

	var f: StyleBoxFlat = StyleBoxFlat.new()
	f.bg_color = Color(0, 0, 0, 0)
	f.border_color = GOLD_BRIGHT
	f.set_border_width_all(2)
	f.set_corner_radius_all(radius)

	btn.add_theme_stylebox_override("normal", n)
	btn.add_theme_stylebox_override("hover", h)
	btn.add_theme_stylebox_override("pressed", p)
	btn.add_theme_stylebox_override("disabled", d)
	btn.add_theme_stylebox_override("focus", f)
	btn.add_theme_color_override("font_color", txt)
	btn.add_theme_color_override("font_hover_color", hov_txt)
	btn.add_theme_color_override("font_pressed_color", txt)
	btn.add_theme_color_override("font_disabled_color", dis_txt)
	btn.add_theme_font_override("font", get_font_sans(700))
	btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	attach_button_juice(btn)

static func attach_button_juice(btn: Button) -> void:
	if btn == null or btn.has_meta("_juice_attached"):
		return
	btn.set_meta("_juice_attached", true)
	btn.mouse_entered.connect(func():
		if not is_instance_valid(btn) or not btn.is_inside_tree() or btn.disabled:
			return
		_tween_btn(btn, Vector2(1.018, 1.018), Color(1.06, 1.04, 1.01, 1.0), 0.10, Tween.TRANS_QUAD)
	)
	btn.mouse_exited.connect(func():
		if not is_instance_valid(btn) or not btn.is_inside_tree():
			return
		_tween_btn(btn, Vector2.ONE, Color.WHITE, 0.12, Tween.TRANS_QUAD)
	)
	btn.button_down.connect(func():
		if not is_instance_valid(btn) or not btn.is_inside_tree() or btn.disabled:
			return
		_tween_btn(btn, Vector2(0.972, 0.972), Color(0.96, 0.94, 0.90, 1.0), 0.06, Tween.TRANS_QUAD)
	)
	btn.button_up.connect(func():
		if not is_instance_valid(btn) or not btn.is_inside_tree() or btn.disabled:
			return
		var target_scale: Vector2 = Vector2(1.015, 1.015) if btn.is_hovered() else Vector2.ONE
		var target_mod: Color = Color(1.05, 1.03, 1.0, 1.0) if btn.is_hovered() else Color.WHITE
		_tween_btn(btn, target_scale, target_mod, 0.14, Tween.TRANS_BACK)
	)

static func _tween_btn(btn: Control, target_scale: Vector2, target_mod: Color, dur: float, trans: Tween.TransitionType) -> void:
	if DisplayServer.get_name() == "headless":
		return
	if btn.has_meta("_juice_tween"):
		var old_tw: Variant = btn.get_meta("_juice_tween")
		if old_tw is Tween and (old_tw as Tween).is_valid():
			(old_tw as Tween).kill()
	btn.pivot_offset = btn.size * 0.5
	var tw: Tween = btn.create_tween()
	tw.set_parallel(true)
	tw.set_ease(Tween.EASE_OUT)
	tw.set_trans(trans)
	tw.tween_property(btn, "scale", target_scale, dur)
	tw.tween_property(btn, "modulate", target_mod, dur)
	btn.set_meta("_juice_tween", tw)

static func animate_modal_open(backdrop: Control, slide_holder: Control = null) -> void:
	if backdrop == null:
		return
	if backdrop.has_meta("_modal_tween"):
		var old_tw: Variant = backdrop.get_meta("_modal_tween")
		if old_tw is Tween and (old_tw as Tween).is_valid():
			(old_tw as Tween).kill()
	backdrop.visible = true
	if DisplayServer.get_name() == "headless" or not backdrop.is_inside_tree():
		backdrop.modulate = Color.WHITE
		if slide_holder != null:
			slide_holder.offset_top = 0.0
			slide_holder.offset_bottom = 0.0
			slide_holder.modulate = Color.WHITE
		return
	backdrop.modulate = Color(1.0, 1.0, 1.0, 0.0)
	var tw: Tween = backdrop.create_tween()
	tw.set_parallel(true)
	tw.set_ease(Tween.EASE_OUT)
	tw.set_trans(Tween.TRANS_CUBIC)
	tw.tween_property(backdrop, "modulate:a", 1.0, 0.18)
	if slide_holder != null:
		slide_holder.offset_top = 16.0
		slide_holder.offset_bottom = 16.0
		slide_holder.modulate = Color(1.0, 1.0, 1.0, 0.0)
		tw.tween_property(slide_holder, "offset_top", 0.0, 0.22)
		tw.tween_property(slide_holder, "offset_bottom", 0.0, 0.22)
		tw.tween_property(slide_holder, "modulate:a", 1.0, 0.18)
	backdrop.set_meta("_modal_tween", tw)

static func animate_modal_close(backdrop: Control, slide_holder: Control = null, on_finished: Callable = Callable()) -> void:
	if backdrop == null:
		return
	if backdrop.has_meta("_modal_tween"):
		var old_tw: Variant = backdrop.get_meta("_modal_tween")
		if old_tw is Tween and (old_tw as Tween).is_valid():
			(old_tw as Tween).kill()
	if not backdrop.visible:
		return
	if DisplayServer.get_name() == "headless" or not backdrop.is_inside_tree():
		backdrop.visible = false
		backdrop.modulate = Color.WHITE
		if slide_holder != null:
			slide_holder.offset_top = 0.0
			slide_holder.offset_bottom = 0.0
			slide_holder.modulate = Color.WHITE
		if on_finished.is_valid():
			on_finished.call()
		return
	var tw: Tween = backdrop.create_tween()
	tw.set_parallel(true)
	tw.set_ease(Tween.EASE_IN)
	tw.set_trans(Tween.TRANS_CUBIC)
	tw.tween_property(backdrop, "modulate:a", 0.0, 0.13)
	if slide_holder != null:
		tw.tween_property(slide_holder, "offset_top", 12.0, 0.13)
		tw.tween_property(slide_holder, "offset_bottom", 12.0, 0.13)
		tw.tween_property(slide_holder, "modulate:a", 0.0, 0.12)
	tw.set_parallel(false)
	tw.tween_callback(func():
		if is_instance_valid(backdrop):
			backdrop.visible = false
			backdrop.modulate = Color.WHITE
		if slide_holder != null and is_instance_valid(slide_holder):
			slide_holder.offset_top = 0.0
			slide_holder.offset_bottom = 0.0
			slide_holder.modulate = Color.WHITE
		if on_finished.is_valid():
			on_finished.call()
	)
	backdrop.set_meta("_modal_tween", tw)

static func animate_tab_swap(content: Control) -> void:
	if content == null or DisplayServer.get_name() == "headless" or not content.is_inside_tree():
		return
	if content.has_meta("_tab_tween"):
		var old_tw: Variant = content.get_meta("_tab_tween")
		if old_tw is Tween and (old_tw as Tween).is_valid():
			(old_tw as Tween).kill()
	content.modulate = Color(1.0, 1.0, 1.0, 0.18)
	var tw: Tween = content.create_tween()
	tw.set_ease(Tween.EASE_OUT)
	tw.set_trans(Tween.TRANS_CUBIC)
	tw.tween_property(content, "modulate:a", 1.0, 0.16)
	content.set_meta("_tab_tween", tw)

static func pulse_control(ctrl: Control, glow_col: Color = Color(1.14, 1.08, 0.96, 1.0)) -> void:
	if ctrl == null or DisplayServer.get_name() == "headless" or not ctrl.is_inside_tree():
		return
	if ctrl.has_meta("_pulse_tween"):
		var old_tw: Variant = ctrl.get_meta("_pulse_tween")
		if old_tw is Tween and (old_tw as Tween).is_valid():
			(old_tw as Tween).kill()
	ctrl.pivot_offset = ctrl.size * 0.5
	var tw: Tween = ctrl.create_tween()
	tw.set_ease(Tween.EASE_OUT)
	tw.set_trans(Tween.TRANS_QUAD)
	tw.tween_property(ctrl, "modulate", glow_col, 0.12)
	tw.parallel().tween_property(ctrl, "scale", Vector2(1.015, 1.015), 0.12)
	tw.tween_property(ctrl, "modulate", Color.WHITE, 0.28)
	tw.parallel().tween_property(ctrl, "scale", Vector2.ONE, 0.28)
	ctrl.set_meta("_pulse_tween", tw)

# ==============================================================================
# TYPOGRAPHY & BADGE FACTORIES (3-FONT DISCIPLINE)
# ==============================================================================

static func make_label(text: String, size: int = 14, color: Color = Color("#F6ECD4"), wrap: bool = true) -> Label:
	var l: Label = Label.new()
	l.text = text
	l.add_theme_font_override("font", get_font_sans(500))
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	if wrap:
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return l

static func make_bold_label(text: String, size: int = 14, color: Color = Color("#F6ECD4"), wrap: bool = true) -> Label:
	var l: Label = make_label(text, size, color, wrap)
	l.add_theme_font_override("font", get_font_sans(700))
	return l

static func make_mono_label(text: String, size: int = 14, color: Color = Color("#FAD4A6"), weight: int = 700, wrap: bool = false) -> Label:
	var l: Label = make_label(text, size, color, wrap)
	apply_mono_font(l, size, weight)
	return l

static func make_pixel_label(text: String, size: int = 16, color: Color = Color("#FFD166"), wrap: bool = false) -> Label:
	var l: Label = make_label(text, size, color, wrap)
	apply_pixel_font(l, size)
	return l

static func make_badge(text: String, bg: Color = Color("#246E54"), txt: Color = Color("#F4E7CB"), border_override: Color = Color(0, 0, 0, 0)) -> PanelContainer:
	var p: PanelContainer = PanelContainer.new()
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = bg
	if border_override.a > 0.0:
		sb.border_color = border_override
	elif bg == JADE:
		sb.border_color = JADE_GLOW
	elif bg == Color("#6C1E1E") or bg == BRICK or bg == DANGER:
		sb.border_color = DANGER
	else:
		sb.border_color = BRASS
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(4)
	sb.content_margin_left = 8
	sb.content_margin_right = 8
	sb.content_margin_top = 3
	sb.content_margin_bottom = 3
	p.add_theme_stylebox_override("panel", sb)
	var l: Label = make_bold_label(text, 11, txt, false)
	p.add_child(l)
	return p

static func make_pixel_badge(text: String, bg: Color = Color("#246E54"), txt: Color = Color("#F4E7CB"), font_size: int = 9, border_override: Color = Color(0, 0, 0, 0)) -> PanelContainer:
	var p: PanelContainer = PanelContainer.new()
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = bg
	if border_override.a > 0.0:
		sb.border_color = border_override
	elif bg == JADE:
		sb.border_color = JADE_GLOW
	elif bg == Color("#6C1E1E") or bg == BRICK or bg == DANGER:
		sb.border_color = DANGER
	else:
		sb.border_color = GOLD_BRIGHT
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(4)
	sb.content_margin_left = 8
	sb.content_margin_right = 8
	sb.content_margin_top = 4
	sb.content_margin_bottom = 4
	p.add_theme_stylebox_override("panel", sb)
	var l: Label = make_pixel_label(text, font_size, txt, false)
	p.add_child(l)
	return p

static func make_chip(text: String, tone: String = "info", mono: bool = false) -> PanelContainer:
	var bg: Color = Color("#1F3F57")
	var bd: Color = INFO
	var fg: Color = Color("#C7E4FF")
	match tone:
		"pos", "success", "good":
			bg = Color("#1D523E")
			bd = JADE_GLOW
			fg = STATUS_GOOD
		"neg", "danger":
			bg = Color("#5B1E1E")
			bd = Color("#F29494")
			fg = Color("#FFC0C0")
		"warn", "warning":
			bg = Color("#5E3A17")
			bd = WARNING
			fg = Color("#FFE599")
		"gold":
			bg = Color("#634715")
			bd = BRASS
			fg = Color("#FFF4CE")
		"neutral":
			bg = Color("#241710")
			bd = WOOD_BEVEL
			fg = TEXT_LIGHT
	var p: PanelContainer = PanelContainer.new()
	var sb: StyleBoxFlat = _make_box(bg, bd, 1, 5, 3, 0)
	sb.content_margin_left = 8
	sb.content_margin_right = 8
	p.add_theme_stylebox_override("panel", sb)
	var l: Label = make_mono_label(text, 11, fg, 700, false) if mono else make_bold_label(text, 11, fg, false)
	p.add_child(l)
	return p

static func make_portrait(char_id: String, sz: Vector2 = Vector2(72, 72)) -> PanelContainer:
	var frame: PanelContainer = PanelContainer.new()
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = BG_DEEP
	sb.border_color = BRASS
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(8)
	sb.set_content_margin_all(2)
	frame.add_theme_stylebox_override("panel", sb)
	var tr: TextureRect = TextureRect.new()
	if char_id.to_lower().begins_with("vip_"):
		tr.texture = PixelAtlas.bake_vip_portrait(char_id)
		tr.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	else:
		var ml: MainLoop = Engine.get_main_loop()
		var gd: Node = ml.root.get_node_or_null("GameData") if ml is SceneTree else null
		if gd != null and gd.has_method("get_portrait_texture"):
			tr.texture = gd.call("get_portrait_texture", char_id)
	tr.custom_minimum_size = sz
	tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	frame.add_child(tr)
	return frame
