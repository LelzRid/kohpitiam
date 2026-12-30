extends Node
## KOHPITIAM — Single Source of Truth for Economy, Market, Team, Analytics & Ending Balance
## Loaded directly from res://data/balance_config.json (exported read-only from kohpitiam/js/config/balanceConfig.js)

const DATA_PATH: String = "res://data/balance_config.json"

var ECONOMY_BALANCE: Dictionary = {}
var ENDLESS_RENT_BALANCE: Dictionary = {}
var ENDLESS_SCORE_BALANCE: Dictionary = {}
var MARKET_BALANCE: Dictionary = {}
var ROLE_SPECIALIZATIONS: Dictionary = {}
var TEAM_STATS_BALANCE: Dictionary = {}
var BRANCH_BALANCE: Dictionary = {}
var STOCK_FORECAST_BALANCE: Dictionary = {}
var SATISFACTION_BALANCE: Dictionary = {}
var CLOSING_BALANCE: Dictionary = {}
var ANALYTICS_BALANCE: Dictionary = {}
var COMPETITOR_BALANCE: Dictionary = {}
var ENDING_BALANCE: Dictionary = {}
var PREP_BALANCE: Dictionary = {}
var MINIGAME_CONSEQUENCES: Dictionary = {}
var MINIGAME_BALANCE: Dictionary = {}
var WHATIF_BALANCE: Dictionary = {}
var BANK_LOAN_BALANCE: Dictionary = {}
var OPS_BOOST_BALANCE: Dictionary = {}
var BOND_PERKS_BALANCE: Dictionary = {}

var _loaded_from_json: bool = false
var _loaded_sections: int = 0

func _init() -> void:
	reload_from_json()

func _ready() -> void:
	if not _loaded_from_json:
		reload_from_json()

func reload_from_json(path: String = DATA_PATH) -> bool:
	_loaded_from_json = false
	_loaded_sections = 0
	if not FileAccess.file_exists(path):
		push_error("[BalanceConfig] Missing JSON data file: %s" % path)
		return false
	var f: FileAccess = FileAccess.open(path, FileAccess.READ)
	if f == null:
		push_error("[BalanceConfig] Unable to open JSON data file: %s" % path)
		return false
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	if typeof(parsed) != TYPE_DICTIONARY:
		push_error("[BalanceConfig] Invalid JSON root in: %s" % path)
		return false
	var d: Dictionary = parsed

	ECONOMY_BALANCE = d.get("economy_balance", {}) as Dictionary
	ENDLESS_RENT_BALANCE = d.get("endless_rent_balance", {}) as Dictionary
	ENDLESS_SCORE_BALANCE = d.get("endless_score_balance", {}) as Dictionary
	MARKET_BALANCE = d.get("market_balance", {}) as Dictionary
	ROLE_SPECIALIZATIONS = d.get("role_specializations", {}) as Dictionary
	TEAM_STATS_BALANCE = d.get("team_stats_balance", {}) as Dictionary
	BRANCH_BALANCE = d.get("branch_balance", {}) as Dictionary
	STOCK_FORECAST_BALANCE = d.get("stock_forecast_balance", {}) as Dictionary
	SATISFACTION_BALANCE = d.get("satisfaction_balance", {}) as Dictionary
	CLOSING_BALANCE = d.get("closing_balance", {}) as Dictionary
	ANALYTICS_BALANCE = d.get("analytics_balance", {}) as Dictionary
	COMPETITOR_BALANCE = d.get("competitor_balance", {}) as Dictionary
	ENDING_BALANCE = d.get("ending_balance", {}) as Dictionary
	PREP_BALANCE = d.get("prep_balance", {}) as Dictionary
	MINIGAME_CONSEQUENCES = d.get("minigame_consequences", {}) as Dictionary
	MINIGAME_BALANCE = d.get("minigame_balance", {}) as Dictionary
	WHATIF_BALANCE = d.get("whatif_balance", {}) as Dictionary
	BANK_LOAN_BALANCE = d.get("bank_loan_balance", {}) as Dictionary
	OPS_BOOST_BALANCE = d.get("ops_boost_balance", {}) as Dictionary
	BOND_PERKS_BALANCE = d.get("bond_perks_balance", {}) as Dictionary

	_loaded_sections = d.size()
	_loaded_from_json = _loaded_sections >= 20 and not ECONOMY_BALANCE.is_empty()
	return _loaded_from_json

func is_loaded_from_json() -> bool:
	return _loaded_from_json

func get_loaded_section_count() -> int:
	return _loaded_sections

func get_cash_gauge_target(mode: String = "story") -> int:
	if mode == "sandbox":
		return int(ECONOMY_BALANCE.get("endless_cash_target", 10000000))
	return int(ECONOMY_BALANCE.get("story_cash_target", 5000000))
