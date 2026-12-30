extends Node
## KOHPITIAM: The Business Analyst Tycoon — JSON-Driven Core Data Loader & Asset Manifest Manager
## Loads all catalogs, DAYS_CONFIG, 11 Endings, 12 Achievements, UI texts & art manifest from res://data/*.json
## (exported read-only from kohpitiam/ via tools/export_web_data.mjs).

const CATALOGS_PATH: String = "res://data/catalogs.json"
const DAYS_CONFIG_PATH: String = "res://data/days_config.json"
const ENDINGS_PATH: String = "res://data/endings.json"
const ACHIEVEMENTS_PATH: String = "res://data/achievements.json"
const UI_TEXTS_PATH: String = "res://data/ui_texts.json"
const EXPORT_MANIFEST_PATH: String = "res://data/_export_manifest.json"
const ART_MANIFEST_PATH: String = "res://assets/sprites/manifest.json"

const EMOTION_LIST: Array = ["neutral", "happy", "angry", "shock", "sad", "smug"]

var BANK_TARGET_KAS: int = 5000000
var STARTING_KAS: int = 3100000
var SANDBOX_STARTING_KAS: int = 4200000
var STARTING_PERCAYA: int = 4
var STARTING_DATA: int = 2
var DAILY_BASE_OPEX: int = 95000

var WEATHER_TYPES: Dictionary = {}
var INGREDIENTS: Array = []
var MARKET_NEWS_POOL: Array = []
var FURNITURE_CATALOG: Array = []
var EMPLOYEE_ROSTER_POOL: Array = []
var MARKETING_CAMPAIGNS: Array = []
var MENUS: Array = []
var BUSINESS_POLICIES: Dictionary = {}
var BRANCH_CATALOG: Array = []
var LOAN_PRODUCTS: Array = []
var SUPPLIER_TIERS: Array = []
var PERSONAS: Dictionary = {}
var VIP_STREAMERS: Array = []
var BOND_PROFILES: Array = []
var ACHIEVEMENTS: Array = []
var ENDLESS_MINIGAME_POOL: Array = []
var DAYS_CONFIG: Array = []
var ENDINGS: Dictionary = {}
var UI_TEXTS: Dictionary = {}
var EXPORT_MANIFEST: Dictionary = {}

var PORTRAIT_FALLBACK_MAP: Dictionary = {
	"budi_magang": "awen",
	"rina_kasir": "ratna",
	"joko_roaster": "darto",
	"dinda_pelayan": "kaksiti",
	"udin_logistik": "ojol",
	"cici_mei": "ratna",
}

# Texture & manifest caches
var _tex_cache: Dictionary = {}
var _art_backgrounds: Dictionary = {
	"bg_interior": "res://assets/art/bg_kopitiam_interior.webp",
	"bg_street": "res://assets/art/bg_cutscene_street.webp",
	"bg_dawn": "res://assets/art/bg_cutscene_dawn.webp",
	"bg_bank": "res://assets/art/bg_cutscene_bank.webp",
}
var _art_portraits: Dictionary = {}
var _art_cutouts: Dictionary = {}
var _art_layers: Dictionary = {}
var _art_key_cgs: Dictionary = {}
var _art_portrait_sheets: Dictionary = {}
var _art_portrait_states: Dictionary = {}
var _art_minigames: Dictionary = {}
var _manifest_loaded: bool = false
var _loaded_from_json: bool = false

func _init() -> void:
	reload_all_data()

func _ready() -> void:
	if not _loaded_from_json:
		reload_all_data()
	load_art_manifest()

func _read_json_dict(path: String) -> Dictionary:
	if not FileAccess.file_exists(path):
		push_error("[GameData] Missing JSON file: %s" % path)
		return {}
	var f: FileAccess = FileAccess.open(path, FileAccess.READ)
	if f == null:
		push_error("[GameData] Cannot open JSON file: %s" % path)
		return {}
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	if typeof(parsed) != TYPE_DICTIONARY:
		push_error("[GameData] Invalid JSON object in: %s" % path)
		return {}
	return parsed as Dictionary

func reload_all_data() -> bool:
	_loaded_from_json = false

	var cat: Dictionary = _read_json_dict(CATALOGS_PATH)
	var days_d: Dictionary = _read_json_dict(DAYS_CONFIG_PATH)
	var end_d: Dictionary = _read_json_dict(ENDINGS_PATH)
	var ach_d: Dictionary = _read_json_dict(ACHIEVEMENTS_PATH)
	var ui_d: Dictionary = _read_json_dict(UI_TEXTS_PATH)
	EXPORT_MANIFEST = _read_json_dict(EXPORT_MANIFEST_PATH)

	if cat.is_empty() or days_d.is_empty() or end_d.is_empty() or ach_d.is_empty():
		return false

	var consts: Dictionary = cat.get("constants", {}) as Dictionary
	BANK_TARGET_KAS = int(consts.get("bank_target_kas", 5000000))
	STARTING_KAS = int(consts.get("starting_kas", 3100000))
	SANDBOX_STARTING_KAS = int(consts.get("sandbox_starting_kas", 4200000))
	STARTING_PERCAYA = int(consts.get("starting_percaya", 4))
	STARTING_DATA = int(consts.get("starting_data", 2))
	DAILY_BASE_OPEX = int(consts.get("daily_base_opex", 95000))

	WEATHER_TYPES = (cat.get("weather_types", {}) as Dictionary).duplicate(true)
	INGREDIENTS = (cat.get("ingredients", []) as Array).duplicate(true)
	MARKET_NEWS_POOL = (cat.get("market_news_pool", []) as Array).duplicate(true)
	FURNITURE_CATALOG = (cat.get("furniture_catalog", []) as Array).duplicate(true)
	EMPLOYEE_ROSTER_POOL = (cat.get("employee_roster_pool", []) as Array).duplicate(true)
	MARKETING_CAMPAIGNS = (cat.get("marketing_campaigns", []) as Array).duplicate(true)
	MENUS = (cat.get("menus", []) as Array).duplicate(true)
	BUSINESS_POLICIES = (cat.get("business_policies", {}) as Dictionary).duplicate(true)
	LOAN_PRODUCTS = (cat.get("loan_products", []) as Array).duplicate(true)
	SUPPLIER_TIERS = (cat.get("supplier_tiers", []) as Array).duplicate(true)
	PERSONAS = (cat.get("personas", {}) as Dictionary).duplicate(true)
	VIP_STREAMERS = (cat.get("vip_streamers", []) as Array).duplicate(true)
	BOND_PROFILES = (cat.get("bond_profiles", []) as Array).duplicate(true)

	# Convert Branch map_pos dict {x, y} -> Vector2 for CityMapView compatibility
	BRANCH_CATALOG = []
	for raw_b in (cat.get("branch_catalog", []) as Array):
		if typeof(raw_b) == TYPE_DICTIONARY:
			var b: Dictionary = (raw_b as Dictionary).duplicate(true)
			var mp: Variant = b.get("map_pos", null)
			if typeof(mp) == TYPE_DICTIONARY:
				b["map_pos"] = Vector2(float((mp as Dictionary).get("x", 0.5)), float((mp as Dictionary).get("y", 0.5)))
			elif not (mp is Vector2):
				b["map_pos"] = Vector2(0.5, 0.5)
			BRANCH_CATALOG.append(b)

	# Auto-populate portrait fallbacks from employee roster
	for emp in EMPLOYEE_ROSTER_POOL:
		if typeof(emp) == TYPE_DICTIONARY:
			var eid: String = str((emp as Dictionary).get("id", "")).to_lower()
			var fb: String = str((emp as Dictionary).get("fallback_portrait", "")).to_lower()
			if not eid.is_empty() and not fb.is_empty():
				PORTRAIT_FALLBACK_MAP[eid] = fb

	DAYS_CONFIG = (days_d.get("days", []) as Array).duplicate(true)
	ENDLESS_MINIGAME_POOL = (days_d.get("endless_minigame_pool", []) as Array).duplicate(true)

	# Index ENDINGS by integer id (1..11) for direct GameData.ENDINGS[id] access
	ENDINGS = {}
	var raw_endings: Dictionary = end_d.get("endings", {}) as Dictionary
	for k in raw_endings.keys():
		var e_obj: Variant = raw_endings[k]
		if typeof(e_obj) == TYPE_DICTIONARY:
			var eid_int: int = int((e_obj as Dictionary).get("id", int(str(k))))
			ENDINGS[eid_int] = (e_obj as Dictionary).duplicate(true)

	ACHIEVEMENTS = (ach_d.get("achievements", []) as Array).duplicate(true)
	UI_TEXTS = ui_d.duplicate(true)

	_loaded_from_json = (
		INGREDIENTS.size() > 0
		and MENUS.size() > 0
		and DAYS_CONFIG.size() == 7
		and ENDINGS.size() == 11
		and ACHIEVEMENTS.size() == 12
	)
	return _loaded_from_json

func is_loaded_from_json() -> bool:
	return _loaded_from_json

func get_ui_text(section: String, key: String = "", fallback: Variant = "") -> Variant:
	if key.is_empty():
		return UI_TEXTS.get(section, fallback)
	var sec: Variant = UI_TEXTS.get(section, {})
	if typeof(sec) == TYPE_DICTIONARY:
		return (sec as Dictionary).get(key, fallback)
	return fallback

func verify_manifest_integrity() -> Dictionary:
	var result: Dictionary = {"ok": true, "checked_files": 0, "errors": []}
	if EXPORT_MANIFEST.is_empty():
		result["ok"] = false
		(result["errors"] as Array).append("Missing _export_manifest.json")
		return result
	var files_map: Dictionary = EXPORT_MANIFEST.get("files", {}) as Dictionary
	for fname in files_map.keys():
		var path: String = "res://data/" + str(fname)
		if not FileAccess.file_exists(path):
			result["ok"] = false
			(result["errors"] as Array).append("Missing data file: " + path)
			continue
		var expected_sha: String = str((files_map[fname] as Dictionary).get("sha256", ""))
		var actual_sha: String = FileAccess.get_sha256(path)
		if not expected_sha.is_empty() and actual_sha != expected_sha:
			result["ok"] = false
			(result["errors"] as Array).append("SHA-256 mismatch for %s" % path)
		result["checked_files"] = int(result["checked_files"]) + 1
	return result

func normalize_emotion(emotion: String = "neutral") -> String:
	var key: String = emotion.to_lower().strip_edges()
	if EMOTION_LIST.has(key):
		return key
	if key in ["worried", "gloom", "tired", "despair"]:
		return "sad"
	if key in ["surprised", "panic", "sweat"]:
		return "shock"
	if key in ["determined", "serious", "calm"]:
		return "neutral"
	if key == "proud":
		return "happy"
	if key == "smirk":
		return "smug"
	if key in ["furious", "mad"]:
		return "angry"
	return "neutral"

func _normalize_res_path(raw_path: String) -> String:
	var p: String = raw_path.strip_edges()
	if p.begins_with("res://"):
		return p
	if p.begins_with("./"):
		return "res://" + p.substr(2)
	if p.begins_with("/"):
		return "res://" + p.substr(1)
	return "res://" + p

func load_art_manifest(path: String = ART_MANIFEST_PATH) -> Dictionary:
	var stats: Dictionary = {
		"backgrounds": 0, "portraits": 0, "cutouts": 0, "layers": 0,
		"key_cgs": 0, "portrait_sheets": 0, "portrait_states": 0, "minigames": 0,
	}
	if not FileAccess.file_exists(path):
		return stats
	var f: FileAccess = FileAccess.open(path, FileAccess.READ)
	if f == null:
		return stats
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	if typeof(parsed) != TYPE_DICTIONARY:
		return stats
	var art: Dictionary = (parsed as Dictionary).get("art", {})
	if typeof(art) != TYPE_DICTIONARY:
		return stats

	for bg_k in (art.get("backgrounds", {}) as Dictionary).keys():
		var src: String = _normalize_res_path(str(art["backgrounds"][bg_k]))
		_art_backgrounds[str(bg_k)] = src
		stats["backgrounds"] = int(stats["backgrounds"]) + 1

	for p_k in (art.get("portraits", {}) as Dictionary).keys():
		var cid: String = str(p_k).to_lower().trim_prefix("portrait_")
		_art_portraits[cid] = _normalize_res_path(str(art["portraits"][p_k]))
		stats["portraits"] = int(stats["portraits"]) + 1

	for c_k in (art.get("cutouts", {}) as Dictionary).keys():
		var cid2: String = str(c_k).to_lower().trim_prefix("cutout_")
		_art_cutouts[cid2] = _normalize_res_path(str(art["cutouts"][c_k]))
		stats["cutouts"] = int(stats["cutouts"]) + 1

	for sc_id in (art.get("layers", {}) as Dictionary).keys():
		var lset: Variant = art["layers"][sc_id]
		if typeof(lset) == TYPE_DICTIONARY:
			var norm_l: Dictionary = {}
			for slot in ["sky", "mid", "fg"]:
				if (lset as Dictionary).has(slot) and not str(lset[slot]).is_empty():
					norm_l[slot] = _normalize_res_path(str(lset[slot]))
					stats["layers"] = int(stats["layers"]) + 1
			_art_layers[str(sc_id)] = norm_l

	for cg_dict_key in ["keyCgs", "minigameCgs"]:
		var cg_map: Variant = art.get(cg_dict_key, {})
		if typeof(cg_map) == TYPE_DICTIONARY:
			for cg_k in (cg_map as Dictionary).keys():
				_art_key_cgs[str(cg_k)] = _normalize_res_path(str(cg_map[cg_k]))
				stats["key_cgs"] = int(stats["key_cgs"]) + 1

	for ps_k in (art.get("portraitSheets", {}) as Dictionary).keys():
		var meta: Variant = art["portraitSheets"][ps_k]
		if typeof(meta) == TYPE_STRING:
			_art_portrait_sheets[str(ps_k).to_lower()] = {"src": _normalize_res_path(str(meta)), "cols": 4, "rows": 6, "emotions": EMOTION_LIST}
			stats["portrait_sheets"] = int(stats["portrait_sheets"]) + 1
		elif typeof(meta) == TYPE_DICTIONARY:
			_art_portrait_sheets[str(ps_k).to_lower()] = {
				"src": _normalize_res_path(str(meta.get("src", ""))),
				"cols": int(meta.get("cols", 4)),
				"rows": int(meta.get("rows", 6)),
				"emotions": meta.get("emotions", EMOTION_LIST),
			}
			stats["portrait_sheets"] = int(stats["portrait_sheets"]) + 1

	for st_k in (art.get("portraitStates", {}) as Dictionary).keys():
		var emap: Variant = art["portraitStates"][st_k]
		if typeof(emap) == TYPE_DICTIONARY:
			var cid3: String = str(st_k).to_lower()
			if not _art_portrait_states.has(cid3):
				_art_portrait_states[cid3] = {}
			for emo_k in (emap as Dictionary).keys():
				_art_portrait_states[cid3][str(emo_k).to_lower()] = _normalize_res_path(str(emap[emo_k]))
				stats["portrait_states"] = int(stats["portrait_states"]) + 1

	for mg_k in (art.get("minigames", {}) as Dictionary).keys():
		var smap: Variant = art["minigames"][mg_k]
		if typeof(smap) == TYPE_DICTIONARY:
			var norm_mg: Dictionary = {}
			for sl_k in (smap as Dictionary).keys():
				norm_mg[str(sl_k)] = _normalize_res_path(str(smap[sl_k]))
				stats["minigames"] = int(stats["minigames"]) + 1
			_art_minigames[str(mg_k)] = norm_mg

	_manifest_loaded = true
	return stats

func get_texture_cached(path: String) -> Texture2D:
	if path.is_empty():
		return null
	if _tex_cache.has(path):
		return _tex_cache[path]
	if ResourceLoader.exists(path):
		var res: Resource = load(path)
		if res is Texture2D:
			_tex_cache[path] = res
			return res
	var img: Image = Image.new()
	var abs_path: String = ProjectSettings.globalize_path(path)
	if FileAccess.file_exists(path) and img.load(abs_path) == OK:
		var tex: ImageTexture = ImageTexture.create_from_image(img)
		_tex_cache[path] = tex
		return tex
	return null

func get_bg_texture(bg_key: String) -> Texture2D:
	var path: String = str(_art_backgrounds.get(bg_key, bg_key))
	return get_texture_cached(path)

func get_scene_layers(scene_id: String) -> Dictionary:
	var entry: Dictionary = _art_layers.get(scene_id, {})
	return {
		"sky": get_texture_cached(str(entry.get("sky", ""))),
		"mid": get_texture_cached(str(entry.get("mid", ""))),
		"fg": get_texture_cached(str(entry.get("fg", ""))),
	}

func get_key_cg_texture(cg_id: String) -> Texture2D:
	if cg_id.is_empty() or not _art_key_cgs.has(cg_id):
		return null
	return get_texture_cached(str(_art_key_cgs[cg_id]))

func get_minigame_art_texture(mg_id: String, slot: String) -> Texture2D:
	var smap: Dictionary = _art_minigames.get(mg_id, {})
	if not smap.has(slot):
		return null
	return get_texture_cached(str(smap[slot]))

func get_portrait_texture(char_id: String, emotion: String = "neutral") -> Texture2D:
	var cid: String = char_id.to_lower()
	var emo: String = normalize_emotion(emotion)
	if _art_portrait_states.has(cid):
		var emap: Dictionary = _art_portrait_states[cid]
		if emap.has(emo):
			var etex: Texture2D = get_texture_cached(str(emap[emo]))
			if etex != null:
				return etex
	if _art_portraits.has(cid):
		var mtex: Texture2D = get_texture_cached(str(_art_portraits[cid]))
		if mtex != null:
			return mtex
	var direct: Texture2D = get_texture_cached("res://assets/art/portrait_%s.webp" % cid)
	if direct != null:
		return direct
	if PORTRAIT_FALLBACK_MAP.has(cid):
		var fb_id: String = str(PORTRAIT_FALLBACK_MAP[cid])
		var fb_tex: Texture2D = get_texture_cached(str(_art_portraits.get(fb_id, "res://assets/art/portrait_%s.webp" % fb_id)))
		if fb_tex != null:
			return fb_tex
	return get_texture_cached("res://assets/art/portrait_awen.webp")

func get_cutout_texture(char_id: String) -> Texture2D:
	var cid: String = char_id.to_lower()
	if _art_cutouts.has(cid):
		var mtex: Texture2D = get_texture_cached(str(_art_cutouts[cid]))
		if mtex != null:
			return mtex
	var direct: Texture2D = get_texture_cached("res://assets/art/cutout_%s.png" % cid)
	if direct != null:
		return direct
	if PORTRAIT_FALLBACK_MAP.has(cid):
		var fb_id: String = str(PORTRAIT_FALLBACK_MAP[cid])
		return get_texture_cached(str(_art_cutouts.get(fb_id, "res://assets/art/cutout_%s.png" % fb_id)))
	return null

func get_menu(menu_id: String) -> Dictionary:
	for m in MENUS:
		if str(m["id"]) == menu_id:
			return m
	return {}

func get_furniture(item_id: String) -> Dictionary:
	for f in FURNITURE_CATALOG:
		if str(f["id"]) == item_id:
			return f
	return {}

func get_ingredient(ing_id: String) -> Dictionary:
	for ing in INGREDIENTS:
		if str(ing["id"]) == ing_id:
			return ing
	return {}

func get_employee_template(emp_id: String) -> Dictionary:
	for e in EMPLOYEE_ROSTER_POOL:
		if str(e["id"]) == emp_id:
			return e
	return {}

func get_branch(branch_id: String) -> Dictionary:
	for b in BRANCH_CATALOG:
		if str(b["id"]) == branch_id:
			return b
	return {}

func get_supplier_tier(tier_id: String) -> Dictionary:
	for t in SUPPLIER_TIERS:
		if str(t["id"]) == tier_id:
			return t
	return SUPPLIER_TIERS[1] if SUPPLIER_TIERS.size() > 1 else {}

func get_ending(ending_id: int) -> Dictionary:
	if ENDINGS.has(ending_id):
		return ENDINGS[ending_id]
	return ENDINGS.get(11, {})

func get_achievement(ach_id: String) -> Dictionary:
	for a in ACHIEVEMENTS:
		if str(a["id"]) == ach_id:
			return a
	return {}

func get_endless_minigame_info(mg_id: String) -> Dictionary:
	for m in ENDLESS_MINIGAME_POOL:
		if str(m["id"]) == mg_id:
			return m
	return ENDLESS_MINIGAME_POOL[0] if not ENDLESS_MINIGAME_POOL.is_empty() else {}
