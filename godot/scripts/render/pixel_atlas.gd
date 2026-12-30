class_name PixelAtlas
extends RefCounted
## KOHPITIAM — Baked Web Pixel-Art Atlas Loader & Safe Procedural Fallback
## Loads 91 crisp PNG assets exported from kohpitiam/js/render/pixelArtAtlas.js
## (45 UI 16x16, 6 Ingredients 76x76, 16 Menus 80x80, 18 Furniture/Equipment, 6 VIP Portraits 128x128)
## via ResourceLoader (Nearest filter), with deterministic procedural fallback if a file is missing.

const BAKED_BASE: String = "res://assets/baked"
const MANIFEST_PATH: String = "res://assets/baked/atlas_manifest.json"

const OUTLINE: Color = Color("#2A1A14")
const GOLD: Color = Color("#FFD166")
const BRASS: Color = Color("#D9A441")
const JADE: Color = Color("#246E54")
const JADE_HI: Color = Color("#52B788")
const CREAM: Color = Color("#F4E7CB")
const COFFEE: Color = Color("#5C3A21")
const COFFEE_HI: Color = Color("#9C6644")
const BRICK: Color = Color("#C84B31")
const RED: Color = Color("#E85D5D")
const SKY: Color = Color("#63C5F7")
const ICE: Color = Color("#BAE6FD")
const WOOD: Color = Color("#7A4A28")
const WOOD_HI: Color = Color("#A86E3E")

static var _manifest_cache: Dictionary = {}
static var _manifest_loaded: bool = false
static var _icon_cache: Dictionary = {}
static var _ing_cache: Dictionary = {}
static var _menu_cache: Dictionary = {}
static var _furn_cache: Dictionary = {}
static var _vip_cache: Dictionary = {}

const INGREDIENT_TO_ICON: Dictionary = {
	"kopi": "coffee",
	"susu": "milk",
	"roti": "toast",
	"telur": "egg",
	"esgula": "snowflake",
	"cup": "iced_drink",
}

const MENU_TO_ICON: Dictionary = {
	"kopi_susu_panas": "coffee",
	"kopi_susu": "coffee",
	"es_kopi_susu": "iced_drink",
	"kopi_o": "coffee",
	"teh_tarik": "tea",
	"roti_srikaya": "toast",
	"telur_kampung": "egg",
	"pisang_goreng_kaya": "toast",
	"es_teh_leci": "iced_drink",
	"paket_pagi": "bundle",
	"kaya_bun_warisan": "toast",
	"kopi_butter_rd": "coffee",
	"kopi_butter_spesial": "coffee",
	"matcha_kaya_rd": "toast",
	"cold_brew_rd": "iced_drink",
	"mie_kari_kopitiam": "noodle",
	"nasi_lemak_komplit": "noodle",
	"kopi_gula_aren_botol": "iced_drink",
}

const MENU_ALIASES: Dictionary = {
	"kopi_susu": "kopi_susu_panas",
	"kopi_butter_spesial": "kopi_butter_rd",
}

const UI_ALIASES: Dictionary = {
	"normal": "cloud",
	"cloudy": "cloud",
	"tea": "coffee",
	"money": "coin",
	"cash": "coin",
	"lock": "warning",
	"search": "compass",
	"book": "journal",
	"alert": "warning",
	"spark": "star",
	"sparkles": "star",
	"shield": "trophy",
	"sword": "bolt",
	"shop": "home",
	"store": "home",
	"bank": "building",
	"rocket": "bolt",
	"trash": "box",
	"recycle": "box",
	"tool": "strategy",
	"tools": "strategy",
	"lab": "bulb",
	"flask": "bulb",
	"clock": "hourglass",
	"timer": "hourglass",
	"medal": "trophy",
	"check": "star",
	"ok": "star",
	"smile": "heart",
	"happy": "heart",
	"sad": "rain",
	"angry": "anger",
	"cat": "heart",
	"delivery": "scooter",
	"ojol": "scooter",
	"sofa": "chair",
	"table": "chair",
	"news": "scroll",
	"paper": "scroll",
	"doc": "scroll",
	"contract": "scroll",
	"legal": "ledger",
	"scale": "ledger",
	"balance": "ledger",
	"bep": "ledger",
	"graph": "chart",
	"analytics": "chart",
	"dashboard": "chart",
	"moon": "cloud",
	"sunrise": "sun",
	"sunset": "sun",
	"save": "ledger",
	"disk": "ledger",
	"brain": "bulb",
	"idea": "bulb",
	"graduation": "trophy",
	"train": "bolt",
	"rest": "hourglass",
	"hand": "chair",
	"move": "chair",
	"card": "coin",
	"loan": "coin",
	"infinity": "star",
	"endless": "fire",
	"phone": "camera",
	"qris": "camera",
	"microscope": "bulb",
	"broom": "bolt",
	"truck": "scooter",
	"traffic": "warning",
	"scissors": "bolt",
	"vest": "warning",
	"boom": "fire",
	"steam": "cloud",
	"drop": "rain",
	"water": "rain",
	"target": "star",
	"pin": "map",
	"chat": "megaphone",
}

static func get_manifest() -> Dictionary:
	if _manifest_loaded:
		return _manifest_cache
	_manifest_loaded = true
	if FileAccess.file_exists(MANIFEST_PATH):
		var raw: String = FileAccess.get_file_as_string(MANIFEST_PATH)
		var parsed: Variant = JSON.parse_string(raw)
		if parsed is Dictionary:
			_manifest_cache = parsed as Dictionary
	return _manifest_cache

static func _load_baked_texture(category: String, item_id: String) -> Texture2D:
	var key: String = item_id.to_lower().strip_edges()
	if key.is_empty():
		return null
	var res_path: String = "%s/%s/%s.png" % [BAKED_BASE, category, key]
	if ResourceLoader.exists(res_path):
		var res: Resource = load(res_path)
		if res is Texture2D:
			return res as Texture2D
	if FileAccess.file_exists(res_path):
		var img: Image = Image.load_from_file(ProjectSettings.globalize_path(res_path))
		if img != null and not img.is_empty():
			return ImageTexture.create_from_image(img)
	return null

static func _px(img: Image, x: int, y: int, w: int, h: int, col: Color) -> void:
	var x0: int = clampi(x, 0, img.get_width())
	var y0: int = clampi(y, 0, img.get_height())
	var x1: int = clampi(x + w, 0, img.get_width())
	var y1: int = clampi(y + h, 0, img.get_height())
	for yy in range(y0, y1):
		for xx in range(x0, x1):
			img.set_pixel(xx, yy, col)

static func get_icon(icon_name: String) -> Texture2D:
	var key: String = icon_name.to_lower().strip_edges()
	if key.is_empty():
		key = "coffee"
	if _icon_cache.has(key):
		return _icon_cache[key] as Texture2D

	# Handle explicit category prefixes if passed directly
	if key.begins_with("ing_"):
		return get_ingredient_icon(key.substr(4))
	if key.begins_with("menu_"):
		return get_menu_icon(key.substr(5))
	if key.begins_with("furn_"):
		return get_furniture_texture(key.substr(5))
	if key.begins_with("vip_"):
		var vt: Texture2D = bake_vip_portrait(key)
		if vt != null:
			return vt

	# 1. Try baked PNG directly from res://assets/baked/ui/<key>.png
	var baked: Texture2D = _load_baked_texture("ui", key)
	if baked != null:
		_icon_cache[key] = baked
		return baked

	# 2. Try alias mapping to baked UI icon
	if UI_ALIASES.has(key):
		var aliased_key: String = str(UI_ALIASES[key])
		var aliased_tex: Texture2D = _load_baked_texture("ui", aliased_key)
		if aliased_tex != null:
			_icon_cache[key] = aliased_tex
			return aliased_tex

	# 3. Special fallback for milk / bundle -> baked ingredient/menu PNG
	if key == "milk":
		var m_tex: Texture2D = _load_baked_texture("ingredients", "susu")
		if m_tex != null:
			_icon_cache[key] = m_tex
			return m_tex
	if key == "bundle":
		var b_tex: Texture2D = _load_baked_texture("menus", "paket_pagi")
		if b_tex != null:
			_icon_cache[key] = b_tex
			return b_tex

	# 4. Safe deterministic 16x16 procedural fallback
	var tex: ImageTexture = _bake_procedural_icon(key)
	_icon_cache[key] = tex
	return tex

static func get_ingredient_icon(ing_id: String) -> Texture2D:
	var key: String = ing_id.to_lower().strip_edges()
	if _ing_cache.has(key):
		return _ing_cache[key] as Texture2D
	var baked: Texture2D = _load_baked_texture("ingredients", key)
	if baked != null:
		_ing_cache[key] = baked
		return baked
	var fb: Texture2D = get_icon(str(INGREDIENT_TO_ICON.get(key, "box")))
	_ing_cache[key] = fb
	return fb

static func get_menu_icon(menu_id: String) -> Texture2D:
	var key: String = menu_id.to_lower().strip_edges()
	if _menu_cache.has(key):
		return _menu_cache[key] as Texture2D
	var lookup: String = str(MENU_ALIASES.get(key, key))
	var baked: Texture2D = _load_baked_texture("menus", lookup)
	if baked != null:
		_menu_cache[key] = baked
		return baked
	var fb: Texture2D = get_icon(str(MENU_TO_ICON.get(key, "coffee")))
	_menu_cache[key] = fb
	return fb

static func get_furniture_texture(furn_id: String) -> Texture2D:
	var key: String = furn_id.to_lower().strip_edges()
	if _furn_cache.has(key):
		return _furn_cache[key] as Texture2D
	var baked: Texture2D = _load_baked_texture("furniture", key)
	if baked != null:
		_furn_cache[key] = baked
		return baked
	var fb: Texture2D = get_icon("chair")
	_furn_cache[key] = fb
	return fb

static func get_weather_icon(weather_id: String) -> Texture2D:
	var key: String = weather_id.to_lower().strip_edges()
	if key == "rain" or key == "hujan":
		return get_icon("rain")
	if key == "hot" or key == "terik":
		return get_icon("hot")
	if key == "sun" or key == "cerah":
		return get_icon("sun")
	return get_icon("cloud")

static func get_branch_icon(branch_id: String) -> Texture2D:
	var key: String = branch_id.to_lower().strip_edges()
	if key.contains("kampus"):
		return get_icon("campus")
	if key.contains("cbd"):
		return get_icon("building")
	if key.contains("cloud"):
		return get_icon("scooter")
	return get_icon("lantern")

static func get_achievement_icon(ach_id: String) -> Texture2D:
	var key: String = ach_id.to_lower().strip_edges()
	if key.contains("kas") or key.contains("profit") or key.contains("rich") or key.contains("miliar") or key.contains("cuan"):
		return get_icon("coin")
	if key.contains("vip") or key.contains("viral") or key.contains("stream"):
		return get_icon("camera")
	if key.contains("bep") or key.contains("data") or key.contains("analis") or key.contains("audit"):
		return get_icon("chart")
	if key.contains("branch") or key.contains("cabang") or key.contains("empire") or key.contains("ekspansi"):
		return get_icon("map")
	if key.contains("bond") or key.contains("heart") or key.contains("percaya") or key.contains("warga"):
		return get_icon("heart")
	if key.contains("cat") or key.contains("mochi"):
		return get_icon("heart")
	if key.contains("combo") or key.contains("rush") or key.contains("seduh"):
		return get_icon("fire")
	if key.contains("hr") or key.contains("tim") or key.contains("staf"):
		return get_icon("users")
	if key.contains("kopi") or key.contains("barista") or key.contains("menu"):
		return get_icon("coffee")
	return get_icon("trophy")

static func map_emoji_to_icon_name(ch: String) -> String:
	var s: String = ch.strip_edges()
	if s.is_empty():
		return "coffee"
	for i in range(s.length()):
		var cp: int = s.unicode_at(i)
		match cp:
			0x2615, 0x1FAD6: return "coffee"
			0x1F35E, 0x1F950, 0x1F956, 0x1F34C: return "toast"
			0x1F95A, 0x1F373: return "egg"
			0x1F35C, 0x1F35B, 0x1F35A: return "noodle"
			0x1F9CB, 0x1F9CA, 0x1F964, 0x1F375: return "iced_drink"
			0x1F4A2, 0x1F620: return "anger"
			0x1F4F8, 0x1F3A5: return "camera"
			0x1F525: return "fire"
			0x26A1: return "bolt"
			0x1F327: return "rain"
			0x2600: return "sun"
			0x26C5: return "cloud"
			0x2764, 0x2665, 0x1F60B, 0x1F60A, 0x1F929: return "heart"
			0x2B50, 0x1F31F, 0x2728: return "star"
			0x1F3C6, 0x1F3C5: return "trophy"
			0x1F4B0, 0x1F4B8, 0x1F4B3: return "coin"
			0x1F4CA, 0x1F4C8: return "chart"
			0x1F4D5, 0x1F4D6, 0x1F4D2: return "journal"
			0x1F4DC, 0x1F4C4: return "scroll"
			0x1F4CB: return "clipboard"
			0x1F4E6: return "box"
			0x1F5FA: return "map"
			0x1F3E0, 0x1F3EA: return "home"
			0x1F3E6, 0x1F3D9, 0x1F3DB: return "building"
			0x1F465: return "users"
			0x1F6CB, 0x1FA91: return "chair"
			0x1F3F7: return "tag"
			0x1F6F5, 0x1F69A: return "scooter"
			0x26A0, 0x1F6A8, 0x1F512: return "warning"
			0x1F4A1, 0x1F9EA, 0x1F9E0: return "bulb"
			0x23F3, 0x23F1: return "hourglass"
			0x1F4E2, 0x1F4AC: return "megaphone"
			0x2696: return "ledger"
	return "coffee"

static func make_texture_rect(tex: Texture2D, px_size: int = 18) -> TextureRect:
	var tr: TextureRect = TextureRect.new()
	tr.texture = tex
	tr.custom_minimum_size = Vector2(px_size, px_size)
	tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	tr.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	tr.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	return tr

static func make_icon_rect(icon_name: String, px_size: int = 18) -> TextureRect:
	var key: String = icon_name.to_lower().strip_edges()
	var tex: Texture2D = null
	if key.begins_with("ing_"):
		tex = get_ingredient_icon(key.substr(4))
	elif key.begins_with("menu_"):
		tex = get_menu_icon(key.substr(5))
	elif key.begins_with("furn_"):
		tex = get_furniture_texture(key.substr(5))
	elif key.begins_with("vip_"):
		tex = bake_vip_portrait(key)
	elif key.begins_with("weather_"):
		tex = get_weather_icon(key.substr(8))
	elif key.begins_with("branch_"):
		tex = get_branch_icon(key.substr(7))
	else:
		tex = get_icon(key)
	return make_texture_rect(tex, px_size)

static func make_icon_label_row(icon_name: String, text: String, font_size: int = 14, color: Color = CREAM, icon_size: int = 16, wrap: bool = false) -> HBoxContainer:
	var hb: HBoxContainer = HBoxContainer.new()
	hb.add_theme_constant_override("separation", 6)
	hb.alignment = BoxContainer.ALIGNMENT_BEGIN
	hb.add_child(make_icon_rect(icon_name, icon_size))
	var lbl: Label = Label.new()
	lbl.text = text
	lbl.add_theme_font_size_override("font_size", font_size)
	lbl.add_theme_color_override("font_color", color)
	if wrap:
		lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hb.add_child(lbl)
	return hb

static func strip_emojis(text: String) -> String:
	var out: String = ""
	for i in range(text.length()):
		var cp: int = text.unicode_at(i)
		var is_emoji: bool = (
			(cp >= 0x1F300 and cp <= 0x1FAFF)
			or (cp >= 0x2600 and cp <= 0x27BF)
			or (cp >= 0x231A and cp <= 0x23FF)
			or cp == 0xFE0F
			or cp == 0x200D
			or cp == 0x2B50
			or cp == 0x2B55
		)
		if not is_emoji:
			out += text.substr(i, 1)
	return out.strip_edges()

# 1:1 Web VIP Streamer Portrait (loads 128x128 baked PNG; safe 64x64 procedural fallback)
static func get_vip_portrait(vip_id: String) -> Texture2D:
	return bake_vip_portrait(vip_id)

static func bake_vip_portrait(vip_id: String) -> Texture2D:
	var key: String = vip_id.to_lower().strip_edges()
	if _vip_cache.has(key):
		return _vip_cache[key] as Texture2D

	var baked: Texture2D = _load_baked_texture("vip", key)
	if baked != null:
		_vip_cache[key] = baked
		return baked

	var cfgs: Dictionary = {
		"vip_windah": {"bg1": "#5E2424", "bg2": "#241414", "accent": "#E85D5D", "shirt": "#343642", "trim": "#E85D5D", "skin": "#EAB991", "hair": "#2A1A14", "glasses": false, "shades": false, "headphones": false, "beanie": false, "cap": false, "mustache": false},
		"vip_miawaug": {"bg1": "#6E2239", "bg2": "#24141A", "accent": "#F0718A", "shirt": "#8C2D46", "trim": "#FAD4A6", "skin": "#ECC09A", "hair": "#3B241A", "glasses": false, "shades": false, "headphones": true, "beanie": false, "cap": false, "mustache": false},
		"vip_deankt": {"bg1": "#6E451E", "bg2": "#241710", "accent": "#F5B841", "shirt": "#2E3A4D", "trim": "#F5B841", "skin": "#E0AE86", "hair": "#2A1A14", "glasses": true, "shades": false, "headphones": false, "beanie": false, "cap": false, "mustache": true},
		"vip_luthfi": {"bg1": "#264173", "bg2": "#182238", "accent": "#8CB8DE", "shirt": "#3B376E", "trim": "#8CB8DE", "skin": "#ECC09C", "hair": "#2A1A14", "glasses": true, "shades": false, "headphones": false, "beanie": false, "cap": false, "mustache": false},
		"vip_tara": {"bg1": "#732626", "bg2": "#241412", "accent": "#F5B841", "shirt": "#A83232", "trim": "#F5B841", "skin": "#DFAC84", "hair": "#2A1A14", "glasses": false, "shades": false, "headphones": false, "beanie": false, "cap": true, "mustache": false},
		"vip_arap": {"bg1": "#4A2C6B", "bg2": "#1D1D2E", "accent": "#D94E8A", "shirt": "#262432", "trim": "#D94E8A", "skin": "#E4B38C", "hair": "#221C26", "glasses": false, "shades": true, "headphones": false, "beanie": true, "cap": false, "mustache": false},
	}
	if not cfgs.has(key):
		return null
	var cfg: Dictionary = cfgs[key]
	var img: Image = Image.create(64, 64, false, Image.FORMAT_RGBA8)
	var bg1: Color = Color(str(cfg["bg1"]))
	var bg2: Color = Color(str(cfg["bg2"]))
	var acc: Color = Color(str(cfg["accent"]))
	var shirt: Color = Color(str(cfg["shirt"]))
	var trim: Color = Color(str(cfg["trim"]))
	var skin: Color = Color(str(cfg["skin"]))
	var hair: Color = Color(str(cfg["hair"]))

	_px(img, 0, 0, 64, 64, bg2)
	_px(img, 2, 2, 60, 42, bg1)
	_px(img, 4, 34, 56, 4, acc)

	_px(img, 10, 44, 44, 20, OUTLINE)
	_px(img, 12, 46, 40, 18, shirt)
	_px(img, 24, 46, 16, 10, CREAM)
	_px(img, 24, 46, 2, 10, trim); _px(img, 38, 46, 2, 10, trim); _px(img, 28, 48, 8, 6, trim)

	if bool(cfg["headphones"]):
		_px(img, 18, 44, 6, 10, OUTLINE); _px(img, 19, 45, 4, 8, Color("#C93B3B"))
		_px(img, 40, 44, 6, 10, OUTLINE); _px(img, 41, 45, 4, 8, Color("#C93B3B"))

	_px(img, 26, 38, 12, 8, OUTLINE); _px(img, 28, 39, 8, 7, Color("#C48A62"))
	_px(img, 16, 12, 32, 28, OUTLINE); _px(img, 18, 14, 28, 24, hair)
	_px(img, 20, 18, 24, 22, OUTLINE); _px(img, 21, 19, 22, 19, skin)

	_px(img, 24, 26, 4, 4, Color("#FFF8E8")); _px(img, 25, 27, 3, 3, OUTLINE); _px(img, 25, 27, 1, 1, Color("#FFF8E8"))
	_px(img, 36, 26, 4, 4, Color("#FFF8E8")); _px(img, 36, 27, 3, 3, OUTLINE); _px(img, 36, 27, 1, 1, Color("#FFF8E8"))
	_px(img, 23, 23, 6, 2, OUTLINE); _px(img, 35, 23, 6, 2, OUTLINE)

	if bool(cfg["shades"]):
		_px(img, 22, 24, 9, 6, OUTLINE); _px(img, 23, 25, 7, 4, Color("#1D1D2E")); _px(img, 24, 25, 3, 2, acc)
		_px(img, 33, 24, 9, 6, OUTLINE); _px(img, 34, 25, 7, 4, Color("#1D1D2E")); _px(img, 35, 25, 3, 2, acc)
		_px(img, 31, 26, 2, 2, OUTLINE)
	elif bool(cfg["glasses"]):
		_px(img, 22, 24, 9, 6, OUTLINE); _px(img, 23, 25, 7, 4, Color(0.85, 0.92, 1.0, 0.45)); _px(img, 25, 27, 2, 2, OUTLINE)
		_px(img, 33, 24, 9, 6, OUTLINE); _px(img, 34, 25, 7, 4, Color(0.85, 0.92, 1.0, 0.45)); _px(img, 36, 27, 2, 2, OUTLINE)
		_px(img, 31, 26, 2, 1, OUTLINE)

	if bool(cfg["mustache"]):
		_px(img, 27, 32, 10, 2, OUTLINE); _px(img, 29, 36, 6, 2, OUTLINE)
	_px(img, 28, 34, 8, 2, Color("#8C4332")); _px(img, 29, 34, 6, 1, Color("#FFF8E8"))

	_px(img, 18, 12, 28, 9, OUTLINE); _px(img, 19, 13, 26, 7, hair)
	if bool(cfg["beanie"]):
		_px(img, 17, 7, 30, 12, OUTLINE); _px(img, 18, 8, 28, 10, Color("#262432")); _px(img, 18, 15, 28, 3, acc)
	elif bool(cfg["cap"]):
		_px(img, 17, 8, 30, 10, OUTLINE); _px(img, 18, 9, 28, 8, Color("#A83232")); _px(img, 20, 15, 30, 3, OUTLINE); _px(img, 22, 16, 26, 2, acc)

	_px(img, 3, 3, 18, 7, Color("#DC2626"))
	_px(img, 5, 5, 3, 3, Color("#FFFFFF"))

	var tex: ImageTexture = ImageTexture.create_from_image(img)
	_vip_cache[key] = tex
	return tex

static func _bake_procedural_icon(key: String) -> ImageTexture:
	var img: Image = Image.create(16, 16, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	match key:
		"sun":
			_px(img, 5, 5, 6, 6, OUTLINE); _px(img, 6, 6, 4, 4, GOLD)
			_px(img, 7, 1, 2, 3, GOLD); _px(img, 7, 12, 2, 3, GOLD)
			_px(img, 1, 7, 3, 2, GOLD); _px(img, 12, 7, 3, 2, GOLD)
		"hot", "fire":
			_px(img, 4, 4, 8, 10, OUTLINE); _px(img, 5, 5, 6, 8, BRICK)
			_px(img, 6, 3, 4, 6, RED); _px(img, 6, 7, 4, 5, GOLD); _px(img, 7, 9, 2, 3, CREAM)
		"rain":
			_px(img, 3, 3, 10, 5, OUTLINE); _px(img, 4, 4, 8, 3, Color("#94A3B8"))
			_px(img, 4, 10, 2, 4, SKY); _px(img, 8, 11, 2, 4, SKY); _px(img, 11, 9, 2, 4, ICE)
		"cloud":
			_px(img, 2, 6, 12, 6, OUTLINE); _px(img, 3, 7, 10, 4, Color("#CBD5E1"))
			_px(img, 5, 4, 6, 4, Color("#F1F5F9"))
		"coffee", "tea":
			_px(img, 3, 6, 9, 8, OUTLINE); _px(img, 4, 7, 7, 6, CREAM if key == "coffee" else JADE_HI)
			_px(img, 4, 7, 7, 3, COFFEE if key == "coffee" else Color("#B45309"))
			_px(img, 12, 8, 2, 4, CREAM)
		"warning":
			_px(img, 7, 2, 2, 2, GOLD); _px(img, 5, 4, 6, 4, GOLD); _px(img, 3, 8, 10, 5, GOLD)
			_px(img, 7, 6, 2, 4, OUTLINE); _px(img, 7, 11, 2, 2, OUTLINE)
		"star":
			_px(img, 7, 1, 2, 14, GOLD); _px(img, 1, 7, 14, 2, GOLD); _px(img, 4, 4, 8, 8, GOLD); _px(img, 6, 6, 4, 4, CREAM)
		"heart":
			_px(img, 2, 4, 5, 5, RED); _px(img, 9, 4, 5, 5, RED); _px(img, 4, 6, 8, 5, RED); _px(img, 6, 11, 4, 3, RED)
		_:
			_px(img, 3, 3, 10, 10, OUTLINE); _px(img, 4, 4, 8, 8, GOLD)
	return ImageTexture.create_from_image(img)
