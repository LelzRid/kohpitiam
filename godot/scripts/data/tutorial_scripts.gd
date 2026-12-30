class_name TutorialScripts
extends RefCounted
## KOHPITIAM — Centralized Per-Screen Spotlight Tutorial Scripts
## Loaded directly from res://data/tutorials.json (exported read-only from kohpitiam/js/data/tutorialScripts.js)

const DATA_PATH: String = "res://data/tutorials.json"

const PREP_TAB_TO_TOUR: Dictionary = {
	"batask": "prep_task",
	"supply": "prep_market",
	"pricing": "prep_pricing",
	"strategy": "prep_strategy",
	"interior": "prep_interior",
	"hr": "prep_hr",
	"empire": "prep_empire",
}

const TOUR_KEYS: Array = [
	"prep_task",
	"prep_market",
	"prep_pricing",
	"prep_strategy",
	"prep_interior",
	"prep_hr",
	"prep_empire",
	"ops_phase",
	"dashboard",
]

static var _cache: Dictionary = {}

static func _ensure_loaded() -> Dictionary:
	if not _cache.is_empty():
		return _cache
	if not FileAccess.file_exists(DATA_PATH):
		push_error("[TutorialScripts] Missing JSON file: %s" % DATA_PATH)
		return {}
	var f: FileAccess = FileAccess.open(DATA_PATH, FileAccess.READ)
	if f == null:
		return {}
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	if typeof(parsed) == TYPE_DICTIONARY:
		_cache = parsed as Dictionary
	return _cache

static func is_loaded_from_json() -> bool:
	var data: Dictionary = _ensure_loaded()
	return not data.is_empty() and (data.get("tours", {}) as Dictionary).size() >= 9

static func get_total_step_count() -> int:
	var data: Dictionary = _ensure_loaded()
	return int(data.get("total_steps", 0))

static func tag_target(ctrl: Control, tour_id: String) -> void:
	if ctrl != null and not tour_id.is_empty():
		ctrl.set_meta("tour_id", tour_id)

static func has_script(tour_key: String) -> bool:
	var data: Dictionary = _ensure_loaded()
	var tours: Dictionary = data.get("tours", {}) as Dictionary
	if not tours.is_empty():
		return tours.has(tour_key)
	return TOUR_KEYS.has(tour_key)

static func compact_short_rp(num: int) -> String:
	var sign_s: String = "-" if num < 0 else ""
	var a: int = absi(num)
	if a >= 1000000:
		return "%sRp%s Juta" % [sign_s, ("%.2f" % (float(a) / 1000000.0)).replace(".", ",")]
	if a >= 1000:
		return "%sRp%d Ribu" % [sign_s, int(round(float(a) / 1000.0))]
	return "%sRp%d" % [sign_s, a]

static func _apply_placeholders(tpl: String, tokens: Dictionary) -> String:
	var out: String = tpl
	for k in tokens.keys():
		out = out.replace("{" + str(k) + "}", str(tokens[k]))
	return out

static func get_steps(tour_key: String, ctx: Dictionary = {}) -> Array:
	var data: Dictionary = _ensure_loaded()
	var tours: Dictionary = data.get("tours", {}) as Dictionary
	if not tours.has(tour_key):
		return []

	var bep: Dictionary = ctx.get("bep", GameState.calculate_bep()) as Dictionary
	var forecast: Dictionary = ctx.get("forecast", GameState.calculate_stock_forecast()) as Dictionary
	var avg_price: int = maxi(1, int(bep.get("avg_price", 19000)))
	var avg_margin: int = int(bep.get("avg_contribution_margin", 13000))
	var avg_profit_pct: int = clampi(int(round(float(avg_margin) / float(avg_price) * 100.0)), 5, 95)
	var avg_hpp_pct: int = 100 - avg_profit_pct

	var prefix: String = str(ctx.get("prefix", "dash"))
	var served_count: int = int(ctx.get("served_count", GameState.daily_ledger.get("served_count", 0)))
	var net_val: int = int(ctx.get("net_val", GameState.daily_ledger.get("revenue", 0) - GameState.daily_ledger.get("cogs", 0) - GameState.daily_ledger.get("opex", 0)))
	var net_str: String = "%s%s" % ["+" if net_val >= 0 else "", compact_short_rp(net_val)]
	var kas_str: String = compact_short_rp(GameState.kas)
	var cash_target_lbl: String = str(ctx.get("cash_target_label", "Rp10 Juta" if GameState.mode == "sandbox" else "Rp5 Juta"))

	var tokens: Dictionary = {
		"prefix": prefix,
		"expected_customers": str(int(forecast.get("expected_customers", 0))),
		"bep_units": str(int(bep.get("bep_units", 0))),
		"fixed_daily_cost": GameState.format_rp(int(bep.get("fixed_daily_cost", 0))),
		"avg_contribution_margin": GameState.format_rp(avg_margin),
		"bep_revenue": GameState.format_rp(int(bep.get("bep_revenue", 0))),
		"avg_hpp_pct": str(avg_hpp_pct),
		"avg_profit_pct": str(avg_profit_pct),
		"net_str": net_str,
		"served_count": str(served_count),
		"kas_str": kas_str,
		"cash_target_label": cash_target_lbl,
	}

	var tour_def: Dictionary = tours[tour_key] as Dictionary
	var raw_steps: Array = tour_def.get("steps", []) as Array
	var result: Array = []

	for raw_st in raw_steps:
		if typeof(raw_st) != TYPE_DICTIONARY:
			continue
		var st: Dictionary = raw_st as Dictionary
		var step_out: Dictionary = {
			"selector": _apply_placeholders(str(st.get("selector", "")), tokens),
			"shape": str(st.get("shape", "rounded")),
			"preferred_side": str(st.get("preferred_side", "bottom")),
			"title": str(st.get("title", "")),
			"subtitle": str(st.get("subtitle", "")),
			"body": _apply_placeholders(str(st.get("body_bbcode", st.get("body", ""))), tokens),
		}
		if st.has("selectors") and typeof(st["selectors"]) == TYPE_ARRAY:
			var sels: Array = []
			for s in (st["selectors"] as Array):
				sels.append(_apply_placeholders(str(s), tokens))
			step_out["selectors"] = sels
		if st.has("fallback_selector"):
			step_out["fallback_selector"] = _apply_placeholders(str(st["fallback_selector"]), tokens)
		if bool(st.get("allow_target_click", false)):
			step_out["allow_target_click"] = true
		if st.has("canvas_rect") and typeof(st["canvas_rect"]) == TYPE_DICTIONARY:
			step_out["canvas_rect"] = (st["canvas_rect"] as Dictionary).duplicate(true)
		result.append(step_out)

	return result
