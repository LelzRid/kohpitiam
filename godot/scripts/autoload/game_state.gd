extends Node
## KOHPITIAM — Central Game State, Big Ambitions Systems, BA Formulas, What-If Simulator, Bonds, Expansion & Save Migration

signal state_changed
signal achievement_unlocked(ach: Dictionary)

const SAVE_PATH: String = "user://kohpitiam_save_v3.json"
const GALLERY_PATH: String = "user://kohpitiam_endings_v1.json"
const ACH_PATH: String = "user://kohpitiam_achievements_v1.json"
const SAVE_SCHEMA_VERSION: int = 8

const DEFAULT_TUTORIAL_PROGRESS: Dictionary = {
	"prep_task": false,
	"prep_market": false,
	"prep_pricing": false,
	"prep_strategy": false,
	"prep_interior": false,
	"prep_hr": false,
	"prep_empire": false,
	"ops_phase": false,
	"dashboard": false,
}

var mode: String = "story" # "story" | "sandbox"
var day: int = 1
var phase: String = "title"
var kas: int = 3100000
var percaya: int = 4
var data_score: int = 2

var stock: Dictionary = {}
var menu_prices: Dictionary = {}
var enabled_menus: Dictionary = {}

# Big Ambitions 1-by-1 Floor Interior + Auto-Installed Equipment
var placed_furniture: Array = [] # [{ "uid": String, "item_id": String, "col": int, "row": int }]
var furniture_inventory: Dictionary = {}
var installed_upgrades: Dictionary = {}
var next_furn_uid: int = 10

# Big Ambitions HR
var employees: Array = []

# Multi-Branch Expansion, Banking & Supplier Tier
var branches: Array = [] # [{ "id": String, "manager_id": String, "opened_day": int }]
var bank_debt: int = 0
var bank_loans: Array = []
var next_loan_seq: int = 0
var bank_interest_rate: float = 0.025
var supplier_tier: String = "standar"

# Daily BA Policy Levers & Root-Cause Case Choice
var policies: Dictionary = {
	"portion_sop": "standar",
	"channel_focus": "seimbang",
	"happy_hour": "normal",
}
var ba_case_choice: String = ""

# Marketing Campaigns
var campaigns: Dictionary = {"brosur_kampus": 0, "endorse_ojol": 0}

# Dynamic Commodity Market
var market_prices: Dictionary = {}
var market_prev_prices: Dictionary = {}
var market_history: Dictionary = {}
var market_news: String = ""
var sandbox_weather: String = "normal"

# Story Flags, Character Bonds & Journal
var flags: Dictionary = {}
var bonds: Dictionary = {}
var journal_entries: Array = []
var minigame_results: Dictionary = {}
var day_modifiers: Dictionary = {}
var ba_task_choice: String = ""
var hr_train_count_today: int = 0
var hr_trained_ids_today: Array = []
var visited_vips: Array = []
var pending_day7_duel: bool = false
var pending_endless_mg_id: String = ""

# Tutorial progress & Phase Snapshots (anti-save-scum)
var dashboard_tutorial_done: bool = false
var tutorial_progress: Dictionary = {}
var tutorial_auto_disabled: bool = false
var day_start_snapshot: Dictionary = {}
var pre_ops_snapshot: Dictionary = {}

# Ledgers & History
var daily_ledger: Dictionary = {}
var history: Array = []

# Endless Hardcore Score-Attack Telemetry
var endless_score: int = 0
var endless_minigames_won: int = 0
var endless_minigames_played: int = 0
var endless_days_since_mg: int = 0
var last_endless_mg_id: String = ""

func _ready() -> void:
	randomize()
	init_new_game("story")

func format_rp(amount: int) -> String:
	var neg: bool = amount < 0
	var s: String = str(absi(amount))
	var out: String = ""
	var count: int = 0
	for i in range(s.length() - 1, -1, -1):
		out = s[i] + out
		count += 1
		if count % 3 == 0 and i > 0:
			out = "." + out
	return ("-Rp" if neg else "Rp") + out

func format_short_rp(amount: int) -> String:
	var neg: bool = amount < 0
	var a: float = float(absi(amount))
	var sign_s: String = "-" if neg else ""
	if a >= 1000000.0:
		return "%sRp%.2fjt" % [sign_s, a / 1000000.0]
	if a >= 1000.0:
		return "%sRp%drb" % [sign_s, int(round(a / 1000.0))]
	return "%sRp%d" % [sign_s, int(a)]

func init_new_game(p_mode: String = "story") -> void:
	mode = "sandbox" if p_mode == "sandbox" else "story"
	var is_sb: bool = (mode == "sandbox")
	day = 1
	phase = "title"
	kas = GameData.SANDBOX_STARTING_KAS if is_sb else GameData.STARTING_KAS
	percaya = GameData.STARTING_PERCAYA
	data_score = GameData.STARTING_DATA

	stock = {
		"kopi": 10.0 if is_sb else 18.0,
		"susu": 10.0 if is_sb else 18.0,
		"roti": 8.0 if is_sb else 14.0,
		"telur": 5.0 if is_sb else 10.0,
		"esgula": 12.0 if is_sb else 22.0,
		"cup": 12.0 if is_sb else 22.0,
	}

	menu_prices.clear()
	enabled_menus.clear()
	for m in GameData.MENUS:
		var mid: String = str(m["id"])
		menu_prices[mid] = int(m["base_price"])
		enabled_menus[mid] = bool(m.get("core", false)) or ((not is_sb) and bool(m.get("heritage", false)))

	if is_sb:
		placed_furniture = []
		furniture_inventory = {"meja_marmer": 1}
	else:
		placed_furniture = [
			{"uid": "f_init_1", "item_id": "meja_marmer", "col": 1, "row": 0},
			{"uid": "f_init_2", "item_id": "meja_marmer", "col": 3, "row": 1},
			{"uid": "f_init_3", "item_id": "meja_marmer", "col": 5, "row": 0},
			{"uid": "f_init_4", "item_id": "lampion_peranakan", "col": 6, "row": 2},
		]
		furniture_inventory = {}
	installed_upgrades = {}
	next_furn_uid = 10

	employees = []
	if not is_sb:
		var siti: Dictionary = GameData.get_employee_template("kaksiti").duplicate(true)
		siti["morale"] = 80
		siti["current_stamina"] = int(BalanceConfig.TEAM_STATS_BALANCE["default_current_stamina"])
		siti["resting_today"] = false
		siti["days_worked"] = 0
		siti["assigned_branch"] = ""
		employees.append(normalize_employee_record(siti))

	branches = []
	bank_debt = 0
	bank_loans = []
	next_loan_seq = 0
	bank_interest_rate = float(BalanceConfig.CLOSING_BALANCE["default_bank_interest_rate"])
	supplier_tier = "standar"

	policies = {
		"portion_sop": "standar",
		"channel_focus": "seimbang",
		"happy_hour": "normal",
	}
	ba_case_choice = ""
	campaigns = {"brosur_kampus": 0, "endorse_ojol": 0}

	market_prices.clear()
	market_prev_prices.clear()
	market_history.clear()
	for ing in GameData.INGREDIENTS:
		var iid: String = str(ing["id"])
		var bp: int = int(ing["base_price"])
		market_prices[iid] = bp
		market_prev_prices[iid] = bp
		market_history[iid] = [bp]
	market_news = "Pasar induk dibuka stabil — pantau harga bahan mentah tiap hari!"
	sandbox_weather = "normal"

	flags = {
		"pruned_menu": false,
		"used_cheap_ingredients": false,
		"cut_staff_wage": false,
		"kaksiti_left": false,
		"kept_bryan_check": false,
		"took_franchise_loan": false,
		"paid_upeti": false,
		"served_contaminated": false,
		"ormas_failed_count": 0,
	}
	bonds = {"pakhok": 3, "kaksiti": 3, "engkong": 3, "bryan": 1, "ratna": 2}
	journal_entries = [
		{
			"day": 1,
			"title": "Bab I — Pulang ke Aroma Kopi Saring",
			"text": "Pagi ini aku berdiri lagi di depan Kedai Kopi Hok Seng. Bau arang dan kopi robusta tua langsung membawa ingatanku ke masa kecil. Cicilan bank Rp5.000.000 tinggal 7 hari lagi, tapi aku yakin data dan ketulusan bisa menyelamatkan rumah ini.",
		}
	]
	minigame_results = {}
	day_modifiers = {}
	ba_task_choice = ""
	hr_train_count_today = 0
	hr_trained_ids_today = []
	visited_vips = []
	pending_day7_duel = false
	pending_endless_mg_id = ""

	dashboard_tutorial_done = false
	tutorial_progress = DEFAULT_TUTORIAL_PROGRESS.duplicate(true)
	tutorial_auto_disabled = false
	day_start_snapshot = {}
	pre_ops_snapshot = {}

	history = []
	endless_score = 0
	endless_minigames_won = 0
	endless_minigames_played = 0
	endless_days_since_mg = 0
	last_endless_mg_id = ""
	daily_ledger = create_daily_ledger()
	state_changed.emit()

func get_endless_weekly_rent(p_day: int = -1) -> int:
	var d: int = day if p_day < 0 else p_day
	var erb: Dictionary = BalanceConfig.ENDLESS_RENT_BALANCE
	var week: int = maxi(1, int(floor(float(d - 1) / float(erb["days_per_week"]))) + 1)
	var raw: float = float(erb["base_weekly_rent"]) * pow(float(erb["weekly_growth_multiplier"]), float(week - 1))
	var step: float = float(erb["round_step"])
	return int(round(raw / step) * step)

func get_day_config(p_day: int = -1) -> Dictionary:
	var d: int = day if p_day < 0 else p_day
	if mode == "sandbox":
		var week: int = int(floor(float(d - 1) / 7.0)) + 1
		return {
			"day": d,
			"title": "Minggu %d • Hari %d (Mode Endless Hardcore)" % [week, d],
			"weather": sandbox_weather,
			"tax_multiplier": {},
			"close_hour": 17,
			"minigame_id": "",
			"minigame_timing": "",
			"is_rent_day": (d % 7 == 0),
			"weekly_rent": get_endless_weekly_rent(d),
			"ba_task": null,
			"bg": "res://assets/art/bg_kopitiam_interior.webp",
		}
	var idx: int = clampi(d - 1, 0, GameData.DAYS_CONFIG.size() - 1)
	return GameData.DAYS_CONFIG[idx]

func roll_daily_market() -> void:
	var day_cfg: Dictionary = get_day_config(day)
	var mb: Dictionary = BalanceConfig.MARKET_BALANCE
	var week_num: int = int(floor(float(day - 1) / float(mb["days_per_week"]))) + 1

	if mode == "sandbox":
		var r: float = randf()
		var thr: Dictionary = mb["sandbox_weather_thresholds"]
		if r < float(thr["normal_max"]):
			sandbox_weather = "normal"
		elif r < float(thr["rain_max"]):
			sandbox_weather = "rain"
		else:
			sandbox_weather = "hot"

	var news_obj: Dictionary = GameData.MARKET_NEWS_POOL[randi() % GameData.MARKET_NEWS_POOL.size()]
	if mode == "story" and day == 5:
		news_obj = {
			"text": "[DARURAT] LONJAKAN PAJAK IMPOR +40%! Tarif cukai Biji Kopi & Susu melonjak tajam hari ini!",
			"shifts": mb["story_day5_tax_shifts"],
		}
	elif mode == "story" and day == 1:
		news_obj = {
			"text": "Pasar induk pagi hari stabil. Manfaatkan harga normal untuk restok awal!",
			"shifts": {},
		}
	elif day > 1 and day % int(mb["days_per_week"]) == 1:
		var amp: Dictionary = mb["weekly_cycle_shift_amplitudes"]
		news_obj = {
			"text": "SIKLUS MINGGU KE-%d: Pemasok grosir memperbarui daftar harga komoditas mingguan!" % week_num,
			"shifts": {
				"kopi": (randf() - 0.5) * float(amp["kopi"]),
				"susu": (randf() - 0.5) * float(amp["susu"]),
				"telur": (randf() - 0.5) * float(amp["telur"]),
			},
		}
	market_news = str(news_obj["text"])

	var vol_scale: float = float(mb["vol_scale"]["sandbox"]) if mode == "sandbox" else float(mb["vol_scale"]["story"])
	var endless_inf: float = minf(float(mb["endless_inflation_cap"]), float(week_num - 1) * float(mb["endless_inflation_per_week"])) if mode == "sandbox" else 0.0
	var tax_mults: Dictionary = day_cfg.get("tax_multiplier", {})

	for ing in GameData.INGREDIENTS:
		var iid: String = str(ing["id"])
		var bp: float = float(ing["base_price"])
		var prev: float = float(market_prices.get(iid, bp))
		market_prev_prices[iid] = int(prev)

		var mean_pull: float = (bp * (1.0 + endless_inf) - prev) * float(mb["mean_pull_factor"])
		var random_swing: float = (randf() * 2.0 - 1.0) * float(ing["volatility"]) * vol_scale * bp
		var week_wave: float = sin(float(day + iid.length()) * float(mb["week_wave_freq"])) * float(mb["week_wave_amp"]) * bp
		var shifts: Dictionary = news_obj.get("shifts", {})
		var news_delta: float = float(shifts.get(iid, 0.0)) * bp

		var next_price: float = prev + mean_pull + random_swing + week_wave + news_delta
		if mode == "story" and tax_mults.has(iid):
			next_price = bp * float(tax_mults[iid]) + random_swing * float(mb["story_tax_random_factor"])

		next_price = clampf(next_price, bp * float(ing["min_mult"]), bp * float(ing["max_mult"]))
		var step: float = float(mb["price_round_step"])
		var final_p: int = int(round(next_price / step) * step)
		market_prices[iid] = final_p
		if not market_history.has(iid):
			market_history[iid] = []
		var arr: Array = market_history[iid]
		arr.append(final_p)
		if arr.size() > int(mb["history_max_days"]):
			arr.pop_front()

func get_bond_effects() -> Dictionary:
	var bp: Dictionary = BalanceConfig.BOND_PERKS_BALANCE
	var pakhok_h: int = clampi(int(bonds.get("pakhok", 3)), 0, 5)
	var kaksiti_h: int = clampi(int(bonds.get("kaksiti", 3)), 0, 5)
	var engkong_h: int = clampi(int(bonds.get("engkong", 3)), 0, 5)
	var ratna_h: int = clampi(int(bonds.get("ratna", 2)), 0, 5)
	var bryan_h: int = clampi(int(bonds.get("bryan", 1)), 0, 5)

	var pakhok_on: bool = pakhok_h >= int(bp["pakhok"]["threshold"])
	var kaksiti_on: bool = kaksiti_h >= int(bp["kaksiti"]["threshold"]) and not bool(flags.get("kaksiti_left", false))
	var engkong_on: bool = engkong_h >= int(bp["engkong"]["threshold"])
	var ratna_on: bool = ratna_h >= int(bp["ratna"]["threshold"])
	var bryan_on: bool = bryan_h >= int(bp["bryan"]["threshold"])

	var perks: Dictionary = {
		"pakhok": {
			"id": "pakhok", "hearts": pakhok_h, "threshold": int(bp["pakhok"]["threshold"]), "unlocked": pakhok_on,
			"title": str(bp["pakhok"]["title"]), "bonus_dialog": str(bp["pakhok"]["bonus_dialog"]),
			"effect_summary": "Diskon harga beli bahan mentah -%d%% (HPP & restok lebih hemat)" % int(round(float(bp["pakhok"]["ingredient_cost_discount"]) * 100.0)),
		},
		"kaksiti": {
			"id": "kaksiti", "hearts": kaksiti_h, "threshold": int(bp["kaksiti"]["threshold"]), "unlocked": kaksiti_on,
			"blocked_note": "Nonaktif (Kak Siti pindah ke kafe Bryan)" if bool(flags.get("kaksiti_left", false)) else "",
			"title": str(bp["kaksiti"]["title"]), "bonus_dialog": str(bp["kaksiti"]["bonus_dialog"]),
			"effect_summary": "Tahan penurunan moral tim -%d%% & kecepatan seduh tim +%d%%" % [
				int(round(float(bp["kaksiti"]["morale_decay_reduction"]) * 100.0)),
				int(round(float(bp["kaksiti"]["team_speed_bonus"]) * 100.0)),
			],
		},
		"engkong": {
			"id": "engkong", "hearts": engkong_h, "threshold": int(bp["engkong"]["threshold"]), "unlocked": engkong_on,
			"title": str(bp["engkong"]["title"]), "bonus_dialog": str(bp["engkong"]["bonus_dialog"]),
			"effect_summary": "Pangkas denda krisis -%d%% & tips +%d%% (Engkong) / +%d%% (umum)" % [
				int(round(float(bp["engkong"]["crisis_penalty_reduction"]) * 100.0)),
				int(round(float(bp["engkong"]["engkong_tip_bonus"]) * 100.0)),
				int(round(float(bp["engkong"]["general_tip_bonus"]) * 100.0)),
			],
		},
		"ratna": {
			"id": "ratna", "hearts": ratna_h, "threshold": int(bp["ratna"]["threshold"]), "unlocked": ratna_on,
			"title": str(bp["ratna"]["title"]), "bonus_dialog": str(bp["ratna"]["bonus_dialog"]),
			"effect_summary": "Diskon bunga pinjaman baru -%d%% & ekstra plafon kredit +%s" % [
				int(round(float(bp["ratna"]["loan_interest_discount"]) * 100.0)),
				format_rp(int(bp["ratna"]["loan_credit_limit_bonus"])),
			],
		},
		"bryan": {
			"id": "bryan", "hearts": bryan_h, "threshold": int(bp["bryan"]["threshold"]), "unlocked": bryan_on,
			"title": str(bp["bryan"]["title"]), "bonus_dialog": str(bp["bryan"]["bonus_dialog"]),
			"effect_summary": "Cross-traffic pelanggan +%d%% & buka Intel Peluang Harga di Pasar Bahan" % int(round(float(bp["bryan"]["rival_cross_traffic_bonus"]) * 100.0)),
		},
	}

	var unlocked_cnt: int = 0
	for k in perks.keys():
		if bool(perks[k]["unlocked"]):
			unlocked_cnt += 1

	return {
		"perks": perks,
		"unlocked_count": unlocked_cnt,
		"ingredient_cost_discount": float(bp["pakhok"]["ingredient_cost_discount"]) if pakhok_on else 0.0,
		"morale_decay_reduction": float(bp["kaksiti"]["morale_decay_reduction"]) if kaksiti_on else 0.0,
		"team_speed_bonus": float(bp["kaksiti"]["team_speed_bonus"]) if kaksiti_on else 0.0,
		"crisis_penalty_reduction": float(bp["engkong"]["crisis_penalty_reduction"]) if engkong_on else 0.0,
		"engkong_tip_bonus": float(bp["engkong"]["engkong_tip_bonus"]) if engkong_on else 0.0,
		"general_tip_bonus": float(bp["engkong"]["general_tip_bonus"]) if engkong_on else 0.0,
		"loan_interest_discount": float(bp["ratna"]["loan_interest_discount"]) if ratna_on else 0.0,
		"loan_credit_limit_bonus": int(bp["ratna"]["loan_credit_limit_bonus"]) if ratna_on else 0,
		"rival_cross_traffic_bonus": float(bp["bryan"]["rival_cross_traffic_bonus"]) if bryan_on else 0.0,
		"has_market_intel": bryan_on and bool(bp["bryan"]["unlocks_market_intel"]),
	}

func adjust_bond(char_id: String, delta: int) -> void:
	var cur: int = int(bonds.get(char_id, 2))
	bonds[char_id] = clampi(cur + delta, 0, 5)

func add_journal_entry(title: String, text: String) -> void:
	for e in journal_entries:
		if str(e.get("title", "")) == title:
			return
	journal_entries.push_front({"day": day, "title": title, "text": text})

func get_portion_sop() -> Dictionary:
	var pid: String = str(policies.get("portion_sop", "standar"))
	for p in GameData.BUSINESS_POLICIES["portion_sop"]:
		if str(p["id"]) == pid:
			return p
	return GameData.BUSINESS_POLICIES["portion_sop"][1]

func get_channel_focus() -> Dictionary:
	var cid: String = str(policies.get("channel_focus", "seimbang"))
	for p in GameData.BUSINESS_POLICIES["channel_focus"]:
		if str(p["id"]) == cid:
			return p
	return GameData.BUSINESS_POLICIES["channel_focus"][0]

func get_happy_hour_policy() -> Dictionary:
	var hid: String = str(policies.get("happy_hour", "normal"))
	for p in GameData.BUSINESS_POLICIES["happy_hour"]:
		if str(p["id"]) == hid:
			return p
	return GameData.BUSINESS_POLICIES["happy_hour"][0]

func get_ingredient_unit_cost(ing_id: String) -> int:
	var price: int = int(market_prices.get(ing_id, 0))
	if price <= 0:
		var ing: Dictionary = GameData.get_ingredient(ing_id)
		price = int(ing.get("base_price", 1500))
	var tier: Dictionary = GameData.get_supplier_tier(supplier_tier)
	price = int(round((float(price) * float(tier["price_mult"])) / 50.0) * 50.0)
	if ing_id == "kopi" and bool(day_modifiers.get("cheap_kopi_today", false)):
		var mult: float = float(BalanceConfig.PREP_BALANCE["ba_tasks"]["day3"]["cheap_kopi_price_mult"])
		price = int(round((float(price) * mult) / 50.0) * 50.0)
	var bond_fx: Dictionary = get_bond_effects()
	var disc: float = float(bond_fx["ingredient_cost_discount"])
	if disc > 0.0:
		price = maxi(50, int(round((float(price) * (1.0 - disc)) / 50.0) * 50.0))
	return price

func get_menu_ingredient_usage(menu: Dictionary, is_takeout: bool = false) -> Dictionary:
	if menu.is_empty():
		return {}
	var sop: Dictionary = get_portion_sop()
	var mult: float = float(sop.get("hpp_mult", 1.0))
	var usage: Dictionary = {}
	var recipe: Dictionary = menu.get("recipe", {})
	for ing_id in recipe.keys():
		usage[ing_id] = snappedf(float(recipe[ing_id]) * mult, 0.01)
	if is_takeout:
		usage["cup"] = float(usage.get("cup", 0.0)) + 1.0
	return usage

func calculate_menu_hpp(menu_id: String, is_takeout: bool = false) -> int:
	var menu: Dictionary = GameData.get_menu(menu_id)
	if menu.is_empty():
		return 0
	var furn_eff: Dictionary = get_furniture_effects()
	var usage: Dictionary = get_menu_ingredient_usage(menu, is_takeout)
	var total: float = 0.0
	for ing_id in usage.keys():
		var unit: float = float(get_ingredient_unit_cost(str(ing_id)))
		if str(ing_id) == "kopi" and float(furn_eff["coffee_hpp_discount"]) > 0.0:
			unit = round(unit * (1.0 - float(furn_eff["coffee_hpp_discount"])))
		total += float(usage[ing_id]) * unit
	return int(round(total))

func calculate_menu_margin(menu_id: String, is_takeout: bool = false) -> float:
	var price: int = int(menu_prices.get(menu_id, 0))
	if price <= 0:
		return 0.0
	var hpp: int = calculate_menu_hpp(menu_id, is_takeout)
	return (float(price - hpp) / float(price)) * 100.0

func get_furniture_effects() -> Dictionary:
	var eff: Dictionary = {
		"table_slots": [],
		"total_seats": 0,
		"drink_speed_bonus": 0.0,
		"food_speed_bonus": 0.0,
		"waste_reduction": 0.0,
		"comfort_bonus": 0,
		"taste_bonus": 0,
		"hot_tip_bonus": 0.0,
		"traffic_bonus": 0.0,
		"take_out_boost": 0.0,
		"daily_upkeep": 0,
		"coffee_hpp_discount": 0.0,
		"illegal_reduction": 0.0,
		"has_ac": false,
		"has_toaster": false,
		"has_ojol_booth": false,
		"has_ketel_pro": false,
		"has_freezer": false,
		"has_wifi": false,
		"has_roaster": false,
		"has_pos_qris": false,
		"has_cctv": false,
	}

	var apply_def := func(def: Dictionary) -> void:
		eff["daily_upkeep"] = int(eff["daily_upkeep"]) + int(def.get("daily_upkeep", 0))
		eff["drink_speed_bonus"] = float(eff["drink_speed_bonus"]) + float(def.get("drink_speed_bonus", 0.0))
		eff["food_speed_bonus"] = float(eff["food_speed_bonus"]) + float(def.get("food_speed_bonus", 0.0))
		eff["waste_reduction"] = minf(0.75, float(eff["waste_reduction"]) + float(def.get("waste_reduction", 0.0)))
		eff["comfort_bonus"] = int(eff["comfort_bonus"]) + int(def.get("comfort_bonus", 0))
		eff["taste_bonus"] = int(eff["taste_bonus"]) + int(def.get("taste_bonus", 0))
		eff["hot_tip_bonus"] = float(eff["hot_tip_bonus"]) + float(def.get("hot_tip_bonus", 0.0))
		eff["traffic_bonus"] = float(eff["traffic_bonus"]) + float(def.get("traffic_bonus", 0.0))
		eff["take_out_boost"] = float(eff["take_out_boost"]) + float(def.get("take_out_boost", 0.0))
		eff["coffee_hpp_discount"] = minf(0.30, float(eff["coffee_hpp_discount"]) + float(def.get("coffee_hpp_discount", 0.0)))
		eff["illegal_reduction"] = minf(0.60, float(eff["illegal_reduction"]) + float(def.get("illegal_reduction", 0.0)))
		var did: String = str(def["id"])
		if did == "ac_split": eff["has_ac"] = true
		elif did == "toaster_auto": eff["has_toaster"] = true
		elif did == "booth_ojol": eff["has_ojol_booth"] = true
		elif did == "ketel_pro": eff["has_ketel_pro"] = true
		elif did == "kulkas_freezer": eff["has_freezer"] = true
		elif did == "wifi_colokan": eff["has_wifi"] = true
		elif did == "mesin_roaster": eff["has_roaster"] = true
		elif did == "sistem_pos_qris": eff["has_pos_qris"] = true
		elif did == "cctv_keamanan": eff["has_cctv"] = true

	for placed in placed_furniture:
		var def: Dictionary = GameData.get_furniture(str(placed.get("item_id", "")))
		if def.is_empty():
			continue
		apply_def.call(def)
		if bool(def.get("is_table", false)):
			var seats: int = int(def.get("seats", 2))
			eff["total_seats"] = int(eff["total_seats"]) + seats
			var slot_cnt: int = 2 if seats >= 4 else 1
			for s in range(slot_cnt):
				eff["table_slots"].append({
					"uid": "%s_%d" % [str(placed["uid"]), s],
					"placed_uid": str(placed["uid"]),
					"item_id": str(placed["item_id"]),
					"col": int(placed["col"]),
					"row": int(placed["row"]),
					"sub_index": s,
					"total_sub": slot_cnt,
				})

	for uid_key in installed_upgrades.keys():
		var cnt: int = int(installed_upgrades[uid_key])
		var def2: Dictionary = GameData.get_furniture(str(uid_key))
		if def2.is_empty() or cnt <= 0:
			continue
		for _i in range(cnt):
			apply_def.call(def2)

	return eff

func get_table_capacity() -> int:
	var eff: Dictionary = get_furniture_effects()
	var slots: int = (eff["table_slots"] as Array).size()
	if bool(day_modifiers.get("half_tables_blocked", false)):
		slots = maxi(1, int(slots / 2))
	return slots

func get_daily_payroll() -> int:
	var sum: int = 0
	for emp in employees:
		sum += int(emp.get("daily_wage", 0))
	return sum

func get_employee_role_spec(emp: Dictionary) -> Dictionary:
	var role_type: String = str(emp.get("role_type", ""))
	if role_type.is_empty():
		var tpl: Dictionary = GameData.get_employee_template(str(emp.get("id", "")))
		role_type = str(tpl.get("role_type", "barista"))
	return BalanceConfig.ROLE_SPECIALIZATIONS.get(role_type, BalanceConfig.ROLE_SPECIALIZATIONS["barista"])

func normalize_employee_record(emp: Dictionary) -> Dictionary:
	var tb: Dictionary = BalanceConfig.TEAM_STATS_BALANCE
	var tpl: Dictionary = GameData.get_employee_template(str(emp.get("id", "")))
	if not tpl.is_empty():
		var tpl_port: String = str(tpl.get("portrait", ""))
		var tpl_fb: String = str(tpl.get("fallback_portrait", ""))
		var cur_port: String = str(emp.get("portrait", ""))
		if cur_port.is_empty() or (not tpl_fb.is_empty() and cur_port == tpl_fb):
			if not tpl_port.is_empty():
				emp["portrait"] = tpl_port
		if not tpl_fb.is_empty():
			emp["fallback_portrait"] = tpl_fb
	var spec: Dictionary = get_employee_role_spec(emp)
	emp["role_type"] = str(spec["id"])
	emp["current_stamina"] = clampi(int(emp.get("current_stamina", tb["default_current_stamina"])), 0, 100)
	emp["morale"] = clampi(int(emp.get("morale", tb["default_morale"])), 0, 100)
	emp["resting_today"] = bool(emp.get("resting_today", false))
	emp["days_worked"] = maxi(0, int(emp.get("days_worked", 0)))
	if not emp.has("assigned_branch"):
		emp["assigned_branch"] = ""
	return emp

func train_employee(emp_id: String) -> Dictionary:
	var tr: Dictionary = BalanceConfig.PREP_BALANCE["hr_training"]
	var max_sess: int = int(tr["max_sessions_per_day"])
	if hr_train_count_today >= max_sess:
		return {"ok": false, "reason": "cap_reached", "max_sessions": max_sess}
	var target: Dictionary = {}
	for e in employees:
		if str(e.get("id", "")) == emp_id:
			target = e
			break
	if target.is_empty():
		return {"ok": false, "reason": "not_found"}
	var cost: int = int(tr["cost"])
	if kas < cost:
		return {"ok": false, "reason": "insufficient_cash", "cost": cost}
	normalize_employee_record(target)
	record_cash_transaction("hr", -cost, "Pelatihan & Bonus Staf: %s" % str(target.get("name", emp_id)))
	target["morale"] = mini(int(tr["max_morale"]), int(target.get("morale", 80)) + int(tr["morale_gain"]))
	target["current_stamina"] = mini(100, int(target.get("current_stamina", 100)) + int(tr["stamina_recover"]))
	var st_d: Dictionary = target.get("stats", {})
	st_d["speed"] = mini(int(tr["max_stat"]), int(st_d.get("speed", 60)) + int(tr["speed_gain"]))
	st_d["service"] = mini(int(tr["max_stat"]), int(st_d.get("service", 60)) + int(tr["service_gain"]))
	target["stats"] = st_d
	percaya += int(tr["percaya_gain"])
	hr_train_count_today += 1
	if not hr_trained_ids_today.has(emp_id):
		hr_trained_ids_today.append(emp_id)
	state_changed.emit()
	return {"ok": true, "employee": target, "cost": cost, "percaya_gain": int(tr["percaya_gain"])}

func get_employee_condition_factor(emp: Dictionary) -> Dictionary:
	var tb: Dictionary = BalanceConfig.TEAM_STATS_BALANCE
	var stamina: float = clampf(float(emp.get("current_stamina", tb["default_current_stamina"])), 0.0, 100.0)
	var morale: float = clampf(float(emp.get("morale", tb["default_morale"])), 0.0, 100.0)

	var st_below: float = float(tb["stamina_penalty_below"])
	var st_floor: float = float(tb["stamina_floor_mult"])
	var stamina_mult: float = 1.0 if stamina >= st_below else st_floor + (stamina / st_below) * (1.0 - st_floor)

	var mo_below: float = float(tb["morale_penalty_below"])
	var mo_floor: float = float(tb["morale_floor_mult"])
	var mo_above: float = float(tb["morale_bonus_above"])
	var mo_bmax: float = float(tb["morale_bonus_max"])
	var morale_mult: float = 1.0
	if morale < mo_below:
		morale_mult = mo_floor + (morale / mo_below) * (1.0 - mo_floor)
	elif morale > mo_above:
		morale_mult = 1.0 + ((morale - mo_above) / (100.0 - mo_above)) * mo_bmax

	var cond_mult: float = clampf(stamina_mult * morale_mult, 0.45, 1.12)
	var tier: String = "fit"
	if stamina < float(tb["overwork_stamina_threshold"]) or morale < 45.0:
		tier = "exhausted"
	elif stamina < st_below or morale < mo_below:
		tier = "tired"
	var label: String = "Kelelahan" if tier == "exhausted" else ("Lelah" if tier == "tired" else "Bugar")
	return {
		"stamina": int(stamina),
		"morale": int(morale),
		"stamina_mult": stamina_mult,
		"morale_mult": morale_mult,
		"condition_mult": cond_mult,
		"tier": tier,
		"label": label,
	}

func get_team_stats() -> Dictionary:
	var tb: Dictionary = BalanceConfig.TEAM_STATS_BALANCE
	var caps: Dictionary = tb["role_caps"]
	var main_emps: Array = []
	var resting_cnt: int = 0
	for e in employees:
		if str(e.get("assigned_branch", "")).is_empty():
			if bool(e.get("resting_today", false)):
				resting_cnt += 1
			else:
				main_emps.append(e)

	if main_emps.is_empty():
		var fb: Dictionary = (tb["solo_fallback"] as Dictionary).duplicate(true)
		fb["count"] = 0
		fb["resting_count"] = resting_cnt
		fb["active_roles"] = []
		return fb

	var eff_spd: float = 0.0
	var eff_q: float = 0.0
	var eff_svc: float = 0.0
	var st_sum: float = 0.0
	var mo_sum: float = 0.0
	var cond_sum: float = 0.0

	var drink_b: float = 0.0
	var food_b: float = 0.0
	var to_b: float = 0.0
	var pat_b: float = 0.0
	var tip_b: float = 0.0
	var turn_b: float = 0.0
	var waste_r: float = 0.0
	var spd_add: float = 0.0
	var q_role: int = 0
	var st_drain_r: float = 0.0
	var mo_dec_r: float = 0.0
	var active_role_map: Dictionary = {}

	for e in main_emps:
		var cond: Dictionary = get_employee_condition_factor(e)
		var cm: float = float(cond["condition_mult"])
		var st_d: Dictionary = e.get("stats", {})
		eff_spd += float(st_d.get("speed", 60)) * cm
		eff_q += float(st_d.get("quality", 65)) * cm
		eff_svc += float(st_d.get("service", 65)) * cm
		st_sum += float(cond["stamina"])
		mo_sum += float(cond["morale"])
		cond_sum += cm

		var spec: Dictionary = get_employee_role_spec(e)
		drink_b += float(spec.get("drink_speed_bonus", 0.0))
		food_b += float(spec.get("food_speed_bonus", 0.0))
		to_b += float(spec.get("take_out_speed_bonus", 0.0))
		pat_b += float(spec.get("patience_bonus_pct", 0.0))
		tip_b += float(spec.get("tip_bonus_rate", 0.0))
		turn_b += float(spec.get("table_turnover_bonus", 0.0))
		waste_r += float(spec.get("waste_reduction", 0.0))
		spd_add += float(spec.get("team_speed_mult_add", 0.0))
		q_role += int(spec.get("quality_bonus", 0))
		st_drain_r += float(spec.get("stamina_drain_reduction", 0.0))
		mo_dec_r += float(spec.get("morale_decay_reduction", 0.0))
		var sid: String = str(spec["id"])
		if not active_role_map.has(sid):
			var cp: Dictionary = spec.duplicate(true)
			cp["count"] = 1
			active_role_map[sid] = cp
		else:
			active_role_map[sid]["count"] = int(active_role_map[sid]["count"]) + 1

	var bond_fx: Dictionary = get_bond_effects()
	drink_b = minf(float(caps["drink_speed_bonus"]), drink_b)
	food_b = minf(float(caps["food_speed_bonus"]), food_b)
	to_b = minf(float(caps["take_out_speed_bonus"]), to_b)
	pat_b = minf(float(caps["patience_bonus_pct"]), pat_b)
	tip_b = minf(float(caps["tip_bonus_rate"]), tip_b)
	turn_b = minf(float(caps["table_turnover_bonus"]), turn_b)
	waste_r = minf(float(caps["waste_reduction"]), waste_r)
	spd_add = minf(float(caps["team_speed_mult_add"]), spd_add + float(bond_fx["team_speed_bonus"]))
	st_drain_r = minf(float(caps["stamina_drain_reduction"]), st_drain_r)
	mo_dec_r = minf(float(caps["morale_decay_reduction"]), mo_dec_r + float(bond_fx["morale_decay_reduction"]))

	var n: float = float(main_emps.size())
	var avg_spd: float = eff_spd / n
	var avg_q: float = eff_q / n
	var avg_svc: float = eff_svc / n
	var avg_cond: float = cond_sum / n

	var hc_bonus: float = minf(float(tb["headcount_bonus_max"]), n * float(tb["headcount_bonus_per_staff"]))
	var raw_spd: float = (
		float(tb["base_speed_mult"]) + hc_bonus + ((avg_spd - float(tb["speed_baseline"])) / float(tb["speed_divisor"])) * float(tb["speed_scale"]) + spd_add
	) * clampf(avg_cond, 0.65, 1.06)

	return {
		"count": main_emps.size(),
		"resting_count": resting_cnt,
		"speed_mult": clampf(raw_spd, float(tb["min_speed_mult"]), float(tb["max_speed_mult"])),
		"quality_bonus": int(round((avg_q - float(tb["quality_baseline"])) * float(tb["quality_scale"]))) + q_role,
		"service_bonus": int(round((avg_svc - float(tb["service_baseline"])) * float(tb["service_scale"]))),
		"waste_reduction": waste_r,
		"avg_speed": int(round(avg_spd)),
		"avg_quality": int(round(avg_q)),
		"avg_service": int(round(avg_svc)),
		"avg_stamina": int(round(st_sum / n)),
		"avg_morale": int(round(mo_sum / n)),
		"avg_condition_pct": int(round(avg_cond * 100.0)),
		"drink_speed_bonus": drink_b,
		"food_speed_bonus": food_b,
		"take_out_speed_bonus": to_b,
		"patience_bonus_pct": pat_b,
		"tip_bonus_rate": tip_b,
		"table_turnover_bonus": turn_b,
		"stamina_drain_reduction": st_drain_r,
		"morale_decay_reduction": mo_dec_r,
		"active_roles": active_role_map.values(),
	}

# Multi-Branch Daily Projection
func get_branch_daily_projection(branch_rec: Dictionary) -> Dictionary:
	var def: Dictionary = GameData.get_branch(str(branch_rec.get("id", "")))
	if def.is_empty():
		return {"rev": 0, "cogs": 0, "opex": 0, "net": 0, "manager_name": "Tutup", "efficiency_pct": 0, "role_fit_label": "-"}
	var bb: Dictionary = BalanceConfig.BRANCH_BALANCE
	var active_menus: Array = []
	for m in GameData.MENUS:
		if bool(enabled_menus.get(str(m["id"]), false)):
			active_menus.append(m)
	if active_menus.is_empty():
		active_menus = GameData.MENUS

	var to_ratio: float = float(def.get("take_out_ratio", 0.5))
	var base_sum: float = 0.0
	var cur_sum: float = 0.0
	var hpp_sum: float = 0.0
	for m in active_menus:
		var mid: String = str(m["id"])
		base_sum += float(m["base_price"])
		cur_sum += float(menu_prices.get(mid, int(m["base_price"])))
		var h_in: float = float(calculate_menu_hpp(mid, false))
		var h_out: float = float(calculate_menu_hpp(mid, true))
		hpp_sum += h_in * (1.0 - to_ratio) + h_out * to_ratio

	var avg_base: float = base_sum / float(active_menus.size())
	var avg_cur: float = cur_sum / float(active_menus.size())
	var avg_hpp: float = hpp_sum / float(active_menus.size())
	var price_index: float = (avg_cur / avg_base) if avg_base > 0.0 else 1.0

	var persona: Dictionary = GameData.PERSONAS.get(str(def["primary_persona"]), GameData.PERSONAS["pekerja"])
	var sens: float = float(persona.get("price_sensitivity", 1.0))
	var pdiff: float = price_index - 1.0
	var raw_dem: float = (1.0 - pdiff * sens * float(bb["price_rise_elasticity_scale"])) if pdiff >= 0.0 else (1.0 + (-pdiff) * sens * float(bb["price_discount_elasticity_scale"]))
	var demand_mult: float = clampf(raw_dem, float(bb["min_demand_mult"]), float(bb["max_demand_mult"]))

	var real_cogs_ratio: float = clampf(
		(avg_hpp * float(bb["branch_supply_overhead_mult"])) / maxf(1.0, avg_cur),
		float(bb["min_cogs_ratio"]),
		float(bb["max_cogs_ratio"])
	)

	var weather_id: String = str(get_day_config(day).get("weather", "normal"))
	var weather_def: Dictionary = GameData.WEATHER_TYPES.get(weather_id, GameData.WEATHER_TYPES["normal"])
	var wmap: Dictionary = (bb["weather_mults_by_branch"] as Dictionary).get(str(def["id"]), {})
	var weather_mult: float = float(wmap.get(weather_id, 1.0))

	var camp_mult: float = 1.0
	if str(def["id"]) == "cabang_kampus":
		if int(campaigns.get("brosur_kampus", 0)) > 0:
			camp_mult += float(bb["campaign_bonuses"]["kampus_brosur"])
		if bool(day_modifiers.get("promo_es_kampus", false)):
			camp_mult += float(bb["campaign_bonuses"]["kampus_promo_es"])
	elif str(def["id"]) == "cabang_cloud":
		if int(campaigns.get("endorse_ojol", 0)) > 0:
			camp_mult += float(bb["campaign_bonuses"]["cloud_ojol_endorse"])

	var mgr: Dictionary = {}
	for e in employees:
		if str(e.get("assigned_branch", "")) == str(branch_rec["id"]):
			mgr = e
			break

	var pref_roles: Array = def.get("preferred_roles", [])
	var sec_roles: Array = def.get("secondary_roles", [])
	var mgr_mult: float = float(bb["autopilot_mult"])
	var fit_label: String = "Autopilot"
	if not mgr.is_empty():
		var cond: Dictionary = get_employee_condition_factor(mgr)
		var spec: Dictionary = get_employee_role_spec(mgr)
		var rid: String = str(spec["id"])
		var rfit: float = float(bb["role_fit_mults"]["mismatch"])
		if pref_roles.has(rid):
			rfit = float(bb["role_fit_mults"]["preferred"])
			fit_label = "Cocok Ideal (+%d%%)" % int(round((rfit - 1.0) * 100.0))
		elif sec_roles.has(rid):
			rfit = float(bb["role_fit_mults"]["secondary"])
			fit_label = "Cukup Cocok (+%d%%)" % int(round((rfit - 1.0) * 100.0))
		else:
			fit_label = "Kurang Cocok (%d%%)" % int(round((rfit - 1.0) * 100.0))
		var st_d: Dictionary = mgr.get("stats", {})
		var stat_score: float = float(int(st_d.get("speed", 65)) + int(st_d.get("quality", 65)) + int(st_d.get("service", 65))) / float(bb["manager_stats_divisor"])
		var base_mgr: float = float(bb["manager_base_mult"]) + stat_score * float(bb["manager_stats_scale"])
		mgr_mult = base_mgr * rfit * clampf(float(cond["condition_mult"]), 0.68, 1.06)

	var vol_mult: float = mgr_mult * weather_mult * demand_mult * camp_mult
	var rstep: float = float(bb["round_step"])
	var rev: int = maxi(0, int(round((float(def["base_daily_rev"]) * vol_mult * price_index) / rstep) * rstep))
	var cogs: int = int(round((float(rev) * real_cogs_ratio) / rstep) * rstep)
	var opex: int = int(def["base_daily_opex"])
	var net: int = rev - cogs - opex

	return {
		"rev": rev,
		"cogs": cogs,
		"opex": opex,
		"net": net,
		"cogs_ratio_pct": int(round(real_cogs_ratio * 100.0)),
		"price_index_pct": int(round(price_index * 100.0)),
		"weather_id": str(weather_def.get("id", "normal")),
		"weather_mult": weather_mult,
		"weather_name": "%s %s" % [str(weather_def["icon"]), str(weather_def["name"])],
		"demand_mult": demand_mult,
		"role_fit": fit_label,
		"role_fit_label": fit_label,
		"manager_name": str(mgr["name"]) if not mgr.is_empty() else "Autopilot (%d%%)" % int(round(float(bb["autopilot_mult"]) * 100.0)),
		"efficiency_pct": int(round(vol_mult * 100.0)),
	}

# Bank Credit Limit & Per-Contract Loan Helpers
func get_loan_credit_limit() -> int:
	var b: Dictionary = BalanceConfig.BANK_LOAN_BALANCE
	var bonus: int = int(get_bond_effects()["loan_credit_limit_bonus"])
	if mode == "sandbox":
		return mini(int(b["endless_max_debt_cap"]), int(b["endless_base_max_debt"]) + branches.size() * int(b["endless_per_branch_bonus"]) + bonus)
	return int(b["story_max_debt"]) + bonus

func ensure_bank_loans_migrated() -> Array:
	var def_rate: float = float(BalanceConfig.CLOSING_BALANCE["default_bank_interest_rate"])
	if bank_loans.is_empty() and bank_debt > 0:
		var legacy_debt: int = maxi(0, bank_debt)
		bank_loans = [{
			"id": "loan_legacy_1",
			"product_id": "legacy",
			"name": "Pinjaman Bank Aktif",
			"principal": legacy_debt,
			"remaining": legacy_debt,
			"daily_interest_rate": bank_interest_rate if bank_interest_rate > 0.0 else def_rate,
			"taken_day": 1,
		}]
	var active: Array = []
	var total: int = 0
	var weighted_int: float = 0.0
	for l in bank_loans:
		if typeof(l) != TYPE_DICTIONARY:
			continue
		var rem: int = maxi(0, int(round(float(l.get("remaining", 0)))))
		if rem <= 0:
			continue
		l["remaining"] = rem
		var rate: float = float(l.get("daily_interest_rate", l.get("dailyInterestRate", def_rate)))
		l["daily_interest_rate"] = rate
		if not l.has("taken_day"):
			l["taken_day"] = int(l.get("takenDay", 1))
		active.append(l)
		total += rem
		weighted_int += float(rem) * rate
	bank_loans = active
	bank_debt = total
	bank_interest_rate = (weighted_int / float(total)) if total > 0 else def_rate
	return bank_loans

func get_total_bank_debt() -> int:
	if not bank_loans.is_empty():
		var sum: int = 0
		for l in bank_loans:
			sum += maxi(0, int(l.get("remaining", 0)))
		bank_debt = sum
		return sum
	return maxi(0, bank_debt)

func get_daily_bank_interest() -> int:
	var def_rate: float = float(BalanceConfig.CLOSING_BALANCE["default_bank_interest_rate"])
	if not bank_loans.is_empty():
		var sum: int = 0
		for l in bank_loans:
			var rem: int = maxi(0, int(l.get("remaining", 0)))
			var rate: float = float(l.get("daily_interest_rate", def_rate))
			sum += int(round(float(rem) * rate))
		return sum
	if bank_debt > 0:
		return int(round(float(bank_debt) * (bank_interest_rate if bank_interest_rate > 0.0 else def_rate)))
	return 0

func take_bank_loan(loan_product: Dictionary) -> Dictionary:
	ensure_bank_loans_migrated()
	var limit: int = get_loan_credit_limit()
	var cur_debt: int = get_total_bank_debt()
	var rem_limit: int = maxi(0, limit - cur_debt)
	var amt: int = int(loan_product.get("amount", 0))
	if amt <= 0 or cur_debt + amt > limit:
		return {"ok": false, "reason": "limit_exceeded", "credit_limit": limit, "current_debt": cur_debt, "remaining_limit": rem_limit}
	next_loan_seq += 1
	var disc: float = float(get_bond_effects()["loan_interest_discount"])
	var base_rate: float = float(loan_product.get("daily_interest_rate", BalanceConfig.CLOSING_BALANCE["default_bank_interest_rate"]))
	var eff_rate: float = snappedf(base_rate * (1.0 - disc), 0.0001)
	var contract: Dictionary = {
		"id": "loan_d%d_%d" % [day, next_loan_seq],
		"product_id": str(loan_product["id"]),
		"name": str(loan_product["name"]),
		"principal": amt,
		"remaining": amt,
		"daily_interest_rate": eff_rate,
		"taken_day": day,
	}
	bank_loans.append(contract)
	ensure_bank_loans_migrated()
	record_cash_transaction("loan", amt, "Pencairan Pinjaman: %s" % str(loan_product["name"]))
	return {"ok": true, "contract": contract, "credit_limit": limit, "current_debt": bank_debt, "remaining_limit": maxi(0, limit - bank_debt)}

func repay_bank_loan(max_amount: int) -> Dictionary:
	ensure_bank_loans_migrated()
	var cur_debt: int = get_total_bank_debt()
	var target: int = mini(mini(maxi(0, max_amount), cur_debt), maxi(0, kas))
	if target <= 0:
		return {"ok": false, "paid": 0, "remaining_debt": cur_debt}
	# Pay down highest-interest contracts first; tie-break by earliest taken_day (1:1 with Web)
	bank_loans.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		var ra: float = float(a.get("daily_interest_rate", 0.0))
		var rb: float = float(b.get("daily_interest_rate", 0.0))
		if absf(ra - rb) > 0.000001:
			return ra > rb
		return int(a.get("taken_day", 1)) < int(b.get("taken_day", 1))
	)
	var left: int = target
	for l in bank_loans:
		if left <= 0:
			break
		var rem: int = int(l.get("remaining", 0))
		var chunk: int = mini(left, rem)
		l["remaining"] = maxi(0, rem - chunk)
		left -= chunk
	ensure_bank_loans_migrated()
	record_cash_transaction("loan", -target, "Pelunasan Utang Bank" if bank_debt == 0 else "Cicilan Utang Bank")
	return {"ok": true, "paid": target, "remaining_debt": bank_debt}

func calculate_bep() -> Dictionary:
	var furn_eff: Dictionary = get_furniture_effects()
	var payroll: int = get_daily_payroll()
	var main_rent_prorata: int = int(round(float(get_endless_weekly_rent(day)) / 7.0)) if mode == "sandbox" else 0
	var branch_rent_prorata: int = 0
	for br in branches:
		var def: Dictionary = GameData.get_branch(str(br["id"]))
		if not def.is_empty():
			branch_rent_prorata += int(round(float(def.get("weekly_rent", 0)) / 7.0))
	var rent_prorata: int = main_rent_prorata + branch_rent_prorata
	var daily_int: int = get_daily_bank_interest()
	var fixed_cost: int = GameData.DAILY_BASE_OPEX + int(furn_eff["daily_upkeep"]) + payroll + rent_prorata + daily_int

	var active_cnt: int = 0
	var sum_price: int = 0
	var sum_margin: int = 0
	for m in GameData.MENUS:
		var mid: String = str(m["id"])
		if bool(enabled_menus.get(mid, false)):
			var p: int = int(menu_prices.get(mid, int(m["base_price"])))
			var hpp: int = calculate_menu_hpp(mid, false)
			sum_price += p
			sum_margin += maxi(1000, p - hpp)
			active_cnt += 1
	var avg_price: int = int(round(float(sum_price) / float(active_cnt))) if active_cnt > 0 else 18000
	var avg_cm: int = int(round(float(sum_margin) / float(active_cnt))) if active_cnt > 0 else 11000
	var bep_units: int = int(ceil(float(fixed_cost) / float(maxi(1000, avg_cm))))
	var bep_revenue: int = bep_units * avg_price

	return {
		"base_opex": GameData.DAILY_BASE_OPEX,
		"furniture_upkeep": int(furn_eff["daily_upkeep"]),
		"payroll": payroll,
		"main_rent_prorata": main_rent_prorata,
		"main_shop_rent_pro_rata": main_rent_prorata,
		"branch_rent_prorata": branch_rent_prorata,
		"branch_rent_pro_rata": branch_rent_prorata,
		"rent_prorata": rent_prorata,
		"rent_pro_rata": rent_prorata,
		"daily_interest": daily_int,
		"fixed_daily_cost": fixed_cost,
		"avg_price": avg_price,
		"avg_cm": avg_cm,
		"avg_contribution_margin": avg_cm,
		"bep_units": bep_units,
		"bep_revenue": bep_revenue,
	}

func calculate_stock_forecast() -> Dictionary:
	var day_cfg: Dictionary = get_day_config(day)
	var wid: String = str(day_cfg.get("weather", "normal"))
	var weather: Dictionary = GameData.WEATHER_TYPES.get(wid, GameData.WEATHER_TYPES["normal"])
	var furn_eff: Dictionary = get_furniture_effects()
	var sf: Dictionary = BalanceConfig.STOCK_FORECAST_BALANCE
	var is_half: bool = int(day_cfg.get("close_hour", 17)) <= int(sf["half_day_close_hour"])

	var expected: float = float(sf["base_customers"]["half_day"]) if is_half else float(sf["base_customers"]["full_day"])
	expected *= 1.0 + float(furn_eff["traffic_bonus"])
	if int(campaigns.get("brosur_kampus", 0)) > 0:
		expected *= float(sf["multipliers"]["brosur_kampus"])
	if int(campaigns.get("endorse_ojol", 0)) > 0:
		expected *= float(sf["multipliers"]["endorse_ojol"])
	if bool(furn_eff["has_ojol_booth"]):
		expected *= float(sf["multipliers"]["ojol_booth"])
	var exp_int: int = int(round(expected))

	var warm_bias: float = float((sf["warm_bias"] as Dictionary).get(wid, 1.0))
	var cold_bias: float = float((sf["cold_bias"] as Dictionary).get(wid, 1.0))
	var to_ratio: float = minf(
		float(sf["max_take_out_ratio"]),
		float(weather["take_out_ratio"]) + (float(sf["endorse_ojol_take_out_add"]) if int(campaigns.get("endorse_ojol", 0)) > 0 else 0.0)
	)
	var r: Dictionary = sf["ingredient_ratios"]
	return {
		"expected_customers": exp_int,
		"needed": {
			"kopi": int(round(float(exp_int) * float(r["kopi"]))),
			"susu": int(round(float(exp_int) * float(r["susu"]))),
			"roti": int(round(float(exp_int) * float(r["roti"]) * warm_bias)),
			"telur": int(round(float(exp_int) * float(r["telur"]) * warm_bias)),
			"esgula": int(round(float(exp_int) * (float(r["esgula_cold_coeff"]) * cold_bias + float(r["esgula_base_coeff"])))),
			"cup": int(round(float(exp_int) * to_ratio)),
		},
	}

func create_daily_ledger() -> Dictionary:
	var furn_eff: Dictionary = get_furniture_effects()
	var menu_stats: Dictionary = {}
	for m in GameData.MENUS:
		var mid: String = str(m["id"])
		menu_stats[mid] = {"id": mid, "name": str(m["name"]), "sold": 0, "dine_in_sold": 0, "take_out_sold": 0, "revenue": 0, "cogs": 0, "lost_stock": 0}
	return {
		"day": day,
		"weather": str(get_day_config(day).get("weather", "normal")),
		"kas_start": kas,
		"kas_end": kas,
		"revenue": 0,
		"tips": 0,
		"vip_bonus": 0,
		"cogs": 0,
		"restock_spent": 0,
		"opex": GameData.DAILY_BASE_OPEX + int(furn_eff["daily_upkeep"]),
		"payroll": get_daily_payroll(),
		"rent_paid": 0,
		"interest_paid": 0,
		"branch_net_profit": 0,
		"branch_breakdown": [],
		"illegal_surcharges": 0,
		"illegal_breakdown": [],
		"waste_cost": 0,
		"waste_details": [],
		"cash_transactions": [],
		"cash_by_category": {},
		"served_count": 0,
		"dine_in_count": 0,
		"take_out_count": 0,
		"lost_count": 0,
		"angry_count": 0,
		"menu_stats": menu_stats,
		"satisfaction_score": 85,
		"taste_score": 85,
		"speed_score": 85,
		"comfort_score": 85,
		"minigame_won": null,
	}

func record_cash_transaction(category: String, amount: int, note: String = "") -> Dictionary:
	if daily_ledger.is_empty():
		daily_ledger = create_daily_ledger()
	if amount == 0:
		daily_ledger["kas_end"] = kas
		return {"amount": 0, "balance_after": kas}

	kas += amount
	var tx: Dictionary = {
		"day": day,
		"phase": phase,
		"category": category,
		"amount": amount,
		"note": note if not note.is_empty() else category,
		"balance_after": kas,
	}
	(daily_ledger["cash_transactions"] as Array).append(tx)
	var by_cat: Dictionary = daily_ledger["cash_by_category"]
	by_cat[category] = int(by_cat.get(category, 0)) + amount

	match category:
		"revenue":
			daily_ledger["revenue"] = int(daily_ledger.get("revenue", 0)) + amount
		"tips":
			daily_ledger["tips"] = int(daily_ledger.get("tips", 0)) + amount
		"vip_bonus":
			daily_ledger["vip_bonus"] = int(daily_ledger.get("vip_bonus", 0)) + amount
		"restock":
			daily_ledger["restock_spent"] = int(daily_ledger.get("restock_spent", 0)) + maxi(0, -amount)
		"illegal":
			var abs_amt: int = maxi(0, -amount)
			daily_ledger["illegal_surcharges"] = int(daily_ledger.get("illegal_surcharges", 0)) + abs_amt
			if abs_amt > 0:
				(daily_ledger["illegal_breakdown"] as Array).append({"label": note if not note.is_empty() else "Biaya Siluman", "amount": abs_amt})
		"rent":
			daily_ledger["rent_paid"] = int(daily_ledger.get("rent_paid", 0)) + maxi(0, -amount)
		"interest":
			daily_ledger["interest_paid"] = int(daily_ledger.get("interest_paid", 0)) + maxi(0, -amount)
		"branch_net":
			daily_ledger["branch_net_profit"] = int(daily_ledger.get("branch_net_profit", 0)) + amount

	daily_ledger["kas_end"] = kas
	if kas >= 5000000:
		unlock_achievement("millionaire")
	state_changed.emit()
	return tx

func compute_satisfaction_index(ledger: Dictionary) -> int:
	var furn_eff: Dictionary = get_furniture_effects()
	var team: Dictionary = get_team_stats()
	var tier: Dictionary = GameData.get_supplier_tier(supplier_tier)
	var sop: Dictionary = get_portion_sop()
	var sb: Dictionary = BalanceConfig.SATISFACTION_BALANCE
	var mod: Dictionary = sb["modifiers"]

	var taste: float = float(sb["bases"]["taste"]) + float(furn_eff["taste_bonus"]) + float(team["quality_bonus"]) + float(tier["taste_mod"]) + float(sop["taste_mod"])
	if bool(flags.get("used_cheap_ingredients", false)):
		taste -= float(mod["cheap_ingredients_taste_penalty"])
	if bool(day_modifiers.get("contaminated_today", false)):
		taste -= float(mod["contaminated_taste_penalty"])

	var speed: float = float(sb["bases"]["speed"]) + (float(team["speed_mult"]) - 1.0) * float(mod["team_speed_scale"]) + (float(furn_eff["drink_speed_bonus"]) + float(furn_eff["food_speed_bonus"])) * float(mod["furniture_speed_scale"])
	var total_dem: int = int(ledger.get("served_count", 0)) + int(ledger.get("lost_count", 0)) + int(ledger.get("angry_count", 0))
	if total_dem > 0:
		var fail_rate: float = float(int(ledger.get("lost_count", 0)) + int(ledger.get("angry_count", 0))) / float(total_dem)
		speed -= fail_rate * float(mod["fail_rate_speed_penalty"])

	var comfort: float = float(sb["bases"]["comfort"]) + float(furn_eff["comfort_bonus"]) + float(team["service_bonus"])
	if bool(day_modifiers.get("jukir_penalty", false)): comfort -= float(mod["jukir_comfort_penalty"])
	if bool(day_modifiers.get("ormas_banner", false)): comfort -= float(mod["ormas_banner_comfort_penalty"])
	if bool(day_modifiers.get("half_tables_blocked", false)): comfort -= float(mod["half_tables_comfort_penalty"])
	if bool(furn_eff["has_ac"]) and str(get_day_config(day).get("weather", "normal")) == "hot":
		comfort += float(mod["ac_hot_comfort_bonus"])

	var cmin: int = int(sb["clamp"]["min"])
	var cmax: int = int(sb["clamp"]["max"])
	var t_i: int = clampi(int(round(taste)), cmin, cmax)
	var s_i: int = clampi(int(round(speed)), cmin, cmax)
	var c_i: int = clampi(int(round(comfort)), cmin, cmax)
	var sat: int = int(round(float(t_i) * float(sb["weights"]["taste"]) + float(s_i) * float(sb["weights"]["speed"]) + float(c_i) * float(sb["weights"]["comfort"])))

	ledger["taste_score"] = t_i
	ledger["speed_score"] = s_i
	ledger["comfort_score"] = c_i
	ledger["satisfaction_score"] = sat
	return sat

func apply_end_of_day_closing() -> void:
	if daily_ledger.is_empty():
		return
	var furn_eff: Dictionary = get_furniture_effects()
	var team: Dictionary = get_team_stats()
	var cb: Dictionary = BalanceConfig.CLOSING_BALANCE

	daily_ledger["opex"] = GameData.DAILY_BASE_OPEX + int(furn_eff["daily_upkeep"])
	daily_ledger["payroll"] = get_daily_payroll()

	ensure_bank_loans_migrated()
	var interest: int = get_daily_bank_interest()
	record_cash_transaction("opex", -int(daily_ledger["opex"]), "Biaya Operasional & Listrik Harian")
	record_cash_transaction("payroll", -int(daily_ledger["payroll"]), "Gaji Harian Karyawan")
	record_cash_transaction("interest", -interest, "Bunga Pinjaman Bank Harian")

	# Multi-Branch earnings & weekly rent
	var branch_total_net: int = 0
	var branch_bd: Array = []
	for br in branches:
		var def: Dictionary = GameData.get_branch(str(br["id"]))
		if def.is_empty():
			continue
		var proj: Dictionary = get_branch_daily_projection(br)
		branch_total_net += int(proj["net"])
		branch_bd.append({"name": str(def["name"]), "manager": str(proj["manager_name"]), "rev": int(proj["rev"]), "net": int(proj["net"])})
		if day % int(cb["rent_cycle_days"]) == 0:
			record_cash_transaction("rent", -int(def["weekly_rent"]), "Sewa Mingguan %s" % str(def["name"]))
	daily_ledger["branch_breakdown"] = branch_bd
	record_cash_transaction("branch_net", branch_total_net, "Laba Bersih Harian Cabang")

	# Endless Weekly Rent
	if mode == "sandbox" and day % int(cb["rent_cycle_days"]) == 0:
		var rent_due: int = get_endless_weekly_rent(day)
		record_cash_transaction("rent", -rent_due, "Sewa Ruko Mingguan Endless (Hari %d)" % day)

	# Jukir illegal fee
	if bool(day_modifiers.get("jukir_penalty", false)) and int(daily_ledger.get("revenue", 0)) > 0:
		var bond_fx: Dictionary = get_bond_effects()
		var cut: int = int(round(
			float(daily_ledger["revenue"]) * float(cb["jukir_revenue_cut_rate"]) * (1.0 - float(furn_eff["illegal_reduction"])) * (1.0 - float(bond_fx["crisis_penalty_reduction"]))
		))
		record_cash_transaction("illegal", -cut, "Setoran Liar Jukir")

	# Dead Stock & Waste
	var hh: Dictionary = get_happy_hour_policy()
	var waste_mult: float = (
		(float(cb["pruned_menu_waste_mult"]) if bool(flags.get("pruned_menu", false)) else 1.0)
		* (1.0 - float(furn_eff["waste_reduction"]))
		* (1.0 - float(team["waste_reduction"]))
		* float(hh["waste_mult"])
		* (float(cb["fifo_audit_waste_mult"]) if bool(day_modifiers.get("fifo_audit", false)) else 1.0)
	)
	var total_waste: int = 0
	var waste_details: Array = []
	for ing in GameData.INGREDIENTS:
		var iid: String = str(ing["id"])
		var rem: float = float(stock.get(iid, 0.0))
		if bool(ing["perishable"]) and rem > float(cb["perishable_min_stock_to_spoil"]):
			var spoiled: int = int(floor((rem - float(cb["perishable_safe_buffer"])) * float(ing["spoil_rate"]) * waste_mult))
			if spoiled > 0:
				var ucost: int = get_ingredient_unit_cost(iid)
				var lost_val: int = spoiled * ucost
				stock[iid] = maxf(0.0, snappedf(rem - float(spoiled), 0.01))
				total_waste += lost_val
				waste_details.append({"name": str(ing["name"]), "qty": spoiled, "value": lost_val})
	daily_ledger["waste_cost"] = total_waste
	daily_ledger["waste_details"] = waste_details

	# Satisfaction & Social Trust feedback
	var sat: int = compute_satisfaction_index(daily_ledger)
	var tf: Dictionary = cb["trust_feedback"]
	if sat >= int(tf["gain_min_satisfaction"]) and int(daily_ledger.get("served_count", 0)) >= int(tf["gain_min_served"]):
		percaya += int(tf["gain_delta"])
	elif sat < int(tf["loss_below_satisfaction"]):
		percaya += int(tf["loss_delta"])

	# Check BEP achievement
	var bep: Dictionary = calculate_bep()
	if int(daily_ledger.get("served_count", 0)) >= int(bep["bep_units"]) and int(daily_ledger.get("served_count", 0)) > 0:
		unlock_achievement("bep_master")

	# Employee Stamina / Morale daily dynamics
	var tb: Dictionary = BalanceConfig.TEAM_STATS_BALANCE
	for emp in employees:
		normalize_employee_record(emp)
		if bool(emp["resting_today"]):
			emp["current_stamina"] = mini(100, int(emp["current_stamina"]) + int(tb["rest_stamina_recover"]))
			emp["morale"] = mini(100, int(emp["morale"]) + int(tb["rest_morale_recover"]))
			emp["resting_today"] = false
			continue
		emp["days_worked"] = int(emp["days_worked"]) + 1
		var endur: float = float((emp.get("stats", {}) as Dictionary).get("stamina", tb["daily_stamina_endurance_ref"]))
		var escale: float = clampf(1.0 - (endur - float(tb["daily_stamina_endurance_ref"])) * float(tb["daily_stamina_endurance_slope"]), 0.60, 1.35)
		var workload: float = 25.0 if not str(emp.get("assigned_branch", "")).is_empty() else float(daily_ledger.get("served_count", 0))
		var raw_drain: float = (float(tb["daily_stamina_base_drain"]) + workload * float(tb["daily_stamina_per_served"])) * escale
		var drain: int = int(round(clampf(raw_drain * (1.0 - float(team["stamina_drain_reduction"])), float(tb["daily_stamina_min_drain"]), float(tb["daily_stamina_max_drain"]))))
		emp["current_stamina"] = maxi(0, int(emp["current_stamina"]) - drain)

		var mdelta: int = 0
		if int(emp["current_stamina"]) < int(tb["overwork_stamina_threshold"]):
			mdelta -= int(tb["overwork_morale_loss"])
		if str(emp.get("assigned_branch", "")).is_empty():
			if sat < int(tb["low_sat_threshold"]):
				mdelta -= int(tb["low_sat_morale_loss"])
			elif sat >= int(tb["high_sat_threshold"]) and int(emp["current_stamina"]) >= int(tb["stamina_penalty_below"]):
				mdelta += int(tb["high_sat_morale_gain"])
		if mdelta < 0:
			mdelta = int(round(float(mdelta) * (1.0 - float(team["morale_decay_reduction"]))))
		emp["morale"] = clampi(int(emp["morale"]) + mdelta, 0, 100)

	if int(campaigns.get("brosur_kampus", 0)) > 0:
		campaigns["brosur_kampus"] = int(campaigns["brosur_kampus"]) - 1
	if int(campaigns.get("endorse_ojol", 0)) > 0:
		campaigns["endorse_ojol"] = int(campaigns["endorse_ojol"]) - 1

	daily_ledger["kas_end"] = kas
	day_start_snapshot = {}
	pre_ops_snapshot = {}
	history.append(daily_ledger.duplicate(true))
	if mode == "sandbox":
		endless_score = int(compute_endless_score()["total"])
	save_game()

func get_cumulative_analytics() -> Dictionary:
	var all_days: Array = history.duplicate()
	if not daily_ledger.is_empty():
		var exists: bool = false
		for h in all_days:
			if int(h.get("day", -1)) == int(daily_ledger.get("day", -2)):
				exists = true
				break
		if not exists:
			all_days.append(daily_ledger)

	var total_rev: int = 0
	var total_tips: int = 0
	var total_vip: int = 0
	var total_cogs: int = 0
	var total_opex: int = 0
	var total_payroll: int = 0
	var total_rent: int = 0
	var total_interest: int = 0
	var total_branch: int = 0
	var total_illegal: int = 0
	var total_waste: int = 0
	var total_served: int = 0
	var daily_margins: Array = []

	for d in all_days:
		var rev: int = int(d.get("revenue", 0))
		total_rev += rev
		total_tips += int(d.get("tips", 0))
		total_vip += int(d.get("vip_bonus", 0))
		total_cogs += int(d.get("cogs", 0))
		total_opex += int(d.get("opex", 0))
		total_payroll += int(d.get("payroll", 0))
		total_rent += int(d.get("rent_paid", 0))
		total_interest += int(d.get("interest_paid", 0))
		total_branch += int(d.get("branch_net_profit", 0))
		total_illegal += int(d.get("illegal_surcharges", 0))
		total_waste += int(d.get("waste_cost", 0))
		total_served += int(d.get("served_count", 0))
		var mp: float = ((float(rev - int(d.get("cogs", 0))) / float(rev)) * 100.0) if rev > 0 else 0.0
		daily_margins.append({"day": int(d.get("day", 1)), "margin_pct": int(round(mp)), "revenue": rev})

	var ab: Dictionary = BalanceConfig.ANALYTICS_BALANCE
	var avg_hpp_ratio: int = int(round((float(total_cogs) / float(total_rev)) * 100.0)) if total_rev > 0 else int(ab["default_avg_hpp_ratio"])
	var avg_gm: int = int(round((float(total_rev - total_cogs) / float(total_rev)) * 100.0)) if total_rev > 0 else int(ab["default_avg_gross_margin"])
	var cash_target: int = BalanceConfig.get_cash_gauge_target(mode)
	var solvency: int = int(round((float(kas) / float(cash_target)) * 100.0))
	var net_profit: int = total_rev + total_tips + total_vip + total_branch - total_cogs - total_opex - total_payroll - total_rent - total_interest - total_illegal
	var labor_ratio: int = int(round((float(total_payroll) / float(total_rev)) * 100.0)) if total_rev > 0 else 0

	return {
		"total_rev": total_rev,
		"total_tips": total_tips,
		"total_vip_bonus": total_vip,
		"total_cogs": total_cogs,
		"total_opex": total_opex,
		"total_payroll": total_payroll,
		"total_rent": total_rent,
		"total_interest": total_interest,
		"total_branch_net": total_branch,
		"total_illegal": total_illegal,
		"total_waste": total_waste,
		"total_served": total_served,
		"avg_hpp_ratio": avg_hpp_ratio,
		"avg_gross_margin": avg_gm,
		"solvency_ratio": solvency,
		"net_profit": net_profit,
		"labor_cost_ratio": labor_ratio,
		"daily_margins": daily_margins,
	}

func compute_endless_score() -> Dictionary:
	var cum: Dictionary = get_cumulative_analytics()
	var w: Dictionary = BalanceConfig.ENDLESS_SCORE_BALANCE["weights"]
	var days_surv: int = maxi(1, history.size() if history.size() > 0 else day)
	var days_pts: int = days_surv * int(w["per_day"])
	var served_pts: int = int(cum["total_served"]) * int(w["per_served"])
	var profit_pts: int = maxi(0, int(round(float(cum["net_profit"]) / float(w["profit_divisor"]))))
	var mg_pts: int = endless_minigames_won * int(w["per_minigame_win"])
	var br_pts: int = branches.size() * int(w["per_branch"])
	var rep_pts: int = maxi(0, percaya * int(w["per_percaya"]) + data_score * int(w["per_data"]))
	var total: int = days_pts + served_pts + profit_pts + mg_pts + br_pts + rep_pts

	var matched: Dictionary = BalanceConfig.ENDLESS_SCORE_BALANCE["ranks"][-1]
	for r in BalanceConfig.ENDLESS_SCORE_BALANCE["ranks"]:
		if total >= int(r["min_score"]):
			matched = r
			break
	return {
		"total": total,
		"days_survived": days_surv,
		"total_served": int(cum["total_served"]),
		"net_profit": int(cum["net_profit"]),
		"mg_wins": endless_minigames_won,
		"mg_played": endless_minigames_played,
		"branches": branches.size(),
		"breakdown": {"days_pts": days_pts, "served_pts": served_pts, "profit_pts": profit_pts, "minigame_pts": mg_pts, "branch_pts": br_pts, "rep_pts": rep_pts},
		"rank": str(matched["rank"]),
		"rank_title": str(matched["rank_title"]),
		"rank_color": str(matched["rank_color"]),
	}

func check_endless_game_over() -> Dictionary:
	if mode != "sandbox":
		return {"failed": false}
	if kas < 0:
		return {
			"failed": true,
			"reason": "bankrupt",
			"headline": "GULUNG TIKAR — KAS MINUS!",
			"detail": "Kas usahamu jatuh ke %s setelah potong biaya operasional, gaji karyawan, dan sewa ruko mingguan." % format_rp(kas),
		}
	if percaya <= 0:
		return {
			"failed": true,
			"reason": "reputation",
			"headline": "REPUTASI HANCUR — KEDAI DIBOIKOT!",
			"detail": "Skor Percaya pelanggan dan warga anjlok hingga 0. Pelanggan berhenti datang dan usaha terpaksa ditutup.",
		}
	return {"failed": false}

func get_competitor_benchmarks() -> Array:
	var b: Dictionary = BalanceConfig.COMPETITOR_BALANCE["bryan"]
	var shift: float = 1.0 + sin(float(day) * float(b["sin_freq"])) * float(b["sin_amp"])
	var rstep: float = float(b["round_step"])
	var out: Array = []
	for m in GameData.MENUS:
		var mid: String = str(m["id"])
		if not bool(enabled_menus.get(mid, false)):
			continue
		var my_p: int = int(menu_prices.get(mid, int(m["base_price"])))
		var base_bryan: int = int(round((float(m["base_price"]) * float(b["premium_mult"]) * shift) / rstep) * rstep)
		var bryan_p: int = int(round((float(base_bryan) * float(b["day1_banner_discount_mult"])) / rstep) * rstep) if (day == 1 and bool(day_modifiers.get("bryan_banner_penalty", false))) else base_bryan
		var diff_pct: int = int(round((float(my_p - bryan_p) / float(maxi(1, bryan_p))) * 100.0))
		out.append({
			"id": mid,
			"name": str(m["name"]),
			"icon": str(m["icon"]),
			"my_price": my_p,
			"bryan_price": bryan_p,
			"diff_pct": diff_pct,
			"margin": int(round(calculate_menu_margin(mid, false))),
		})
	return out

# Reconciled Cash Waterfall builder (1:1 Web dashboard.js): sum of all component bars ALWAYS equals (kas - ledger.kas_start)
func build_cash_waterfall_steps(p_ledger: Dictionary = {}) -> Array:
	var ledger: Dictionary = p_ledger if not p_ledger.is_empty() else daily_ledger
	if ledger.is_empty():
		return []
	var kas_start: int = int(ledger.get("kas_start", kas))
	var total_delta: int = kas - kas_start
	var cbc_raw: Variant = ledger.get("cash_by_category", null)
	var txs_raw: Variant = ledger.get("cash_transactions", null)
	var has_unified: bool = (typeof(cbc_raw) == TYPE_DICTIONARY and typeof(txs_raw) == TYPE_ARRAY)

	var steps: Array = []
	var push_step := func(label: String, val: int, forced_type: String = "") -> void:
		if val == 0:
			return
		var t: String = forced_type if not forced_type.is_empty() else ("pos" if val > 0 else "neg")
		steps.append({"label": label, "val": val, "type": t})

	if has_unified:
		var raw_map: Dictionary = cbc_raw
		# Normalize legacy Godot category aliases into canonical Web categories
		var cbc: Dictionary = {}
		var alias_map: Dictionary = {
			"hr_training": "hr",
			"hr_hire": "hr",
			"branch_open": "branch_capex",
			"rd_menu": "rd",
			"furniture_sell": "furniture",
			"upgrade": "furniture",
			"minigame": "minigame_bonus",
		}
		for k in raw_map.keys():
			var ks: String = str(k)
			var canonical: String = str(alias_map.get(ks, ks))
			cbc[canonical] = int(cbc.get(canonical, 0)) + int(round(float(raw_map[k])))

		var known_keys: Array = [
			"revenue", "tips", "vip_bonus", "minigame_bonus", "branch_net",
			"ba_task", "loan", "restock", "furniture", "branch_capex",
			"rd", "marketing", "hr", "payroll", "opex", "rent", "interest", "illegal"
		]
		var omzet: int = int(cbc.get("revenue", 0)) + int(cbc.get("tips", 0))
		var bonus_vip: int = int(cbc.get("vip_bonus", 0)) + int(cbc.get("minigame_bonus", 0))
		var branch_net: int = int(cbc.get("branch_net", 0))
		var ba_task: int = int(cbc.get("ba_task", 0))
		var loan: int = int(cbc.get("loan", 0))
		var restock: int = int(cbc.get("restock", 0))
		var furniture: int = int(cbc.get("furniture", 0))
		var branch_capex: int = int(cbc.get("branch_capex", 0))
		var rd: int = int(cbc.get("rd", 0))
		var marketing: int = int(cbc.get("marketing", 0))
		var hr: int = int(cbc.get("hr", 0))
		var payroll: int = int(cbc.get("payroll", 0))
		var opex_sewa: int = int(cbc.get("opex", 0)) + int(cbc.get("rent", 0)) + int(cbc.get("interest", 0))
		var illegal: int = int(cbc.get("illegal", 0))
		var other: int = 0
		for k in cbc.keys():
			if not known_keys.has(str(k)):
				other += int(cbc[k])

		push_step.call("Omzet", omzet, "pos" if omzet >= 0 else "neg")
		push_step.call("Bonus/VIP", bonus_vip, "pos" if bonus_vip >= 0 else "neg")
		push_step.call("Laba Cbg", branch_net)
		push_step.call("BA Task", ba_task)
		push_step.call("Pinjaman", loan)
		push_step.call("Belanja", restock, "neg" if restock <= 0 else "pos")
		push_step.call("Furnitur", furniture)
		push_step.call("Buka Cbg", branch_capex, "neg" if branch_capex <= 0 else "pos")
		push_step.call("R&D", rd, "neg" if rd <= 0 else "pos")
		push_step.call("Marketing", marketing, "neg" if marketing <= 0 else "pos")
		push_step.call("HR/Latih", hr, "neg" if hr <= 0 else "pos")
		push_step.call("Gaji Staf", payroll, "neg" if payroll <= 0 else "pos")
		push_step.call("OpEx/Sewa", opex_sewa, "neg" if opex_sewa <= 0 else "pos")
		push_step.call("Pungli", illegal, "danger")
		push_step.call("Lainnya", other)
	else:
		push_step.call("Omzet", int(ledger.get("revenue", 0)) + int(ledger.get("tips", 0)), "pos")
		push_step.call("Bonus/VIP", int(ledger.get("vip_bonus", 0)), "pos")
		push_step.call("Laba Cbg", int(ledger.get("branch_net_profit", 0)))
		push_step.call("Belanja", -int(ledger.get("restock_spent", 0)), "neg")
		push_step.call("Gaji Staf", -int(ledger.get("payroll", 0)), "neg")
		push_step.call("OpEx/Sewa", -(int(ledger.get("opex", 0)) + int(ledger.get("rent_paid", 0)) + int(ledger.get("interest_paid", 0))), "neg")
		push_step.call("Pungli", -int(ledger.get("illegal_surcharges", 0)), "danger")

	var comp_sum: int = 0
	for s in steps:
		comp_sum += int(s["val"])
	var residual: int = total_delta - comp_sum
	if residual != 0:
		push_step.call("Lainnya", residual)

	steps.append({"label": "Selisih Kas", "val": total_delta, "type": "total"})
	return steps

# Engine-connected What-If Simulator (1:1 Web dashboard.js): weighted persona elasticity, real HR & Branch catalogs
func compute_what_if_projection(params: Dictionary = {}) -> Dictionary:
	var price_delta_pct: float = float(params.get("price_delta_pct", 0.0))
	var add_staff: int = maxi(0, int(params.get("add_staff", 0)))
	var add_branches: int = maxi(0, int(params.get("add_branches", 0)))
	var today_served: int = maxi(0, int(params.get("today_served", 0)))

	var bep: Dictionary = calculate_bep()
	var forecast: Dictionary = calculate_stock_forecast()
	var furn_eff: Dictionary = get_furniture_effects()
	var cur_team: Dictionary = get_team_stats()
	var wb: Dictionary = BalanceConfig.WHATIF_BALANCE

	# 1. Weighted Persona Price Sensitivity
	var pm: Dictionary = wb["persona_modifiers"]
	var pbw: Dictionary = wb["persona_base_weights"]
	var weights: Dictionary = {
		"mahasiswa": float(pbw["mahasiswa"])
			+ (float(pm["brosur_kampus_mahasiswa_add"]) if int(campaigns.get("brosur_kampus", 0)) > 0 else 0.0)
			+ (float(pm["traffic_bonus_mahasiswa_add"]) if float(furn_eff["traffic_bonus"]) > 0.0 else 0.0),
		"pekerja": float(pbw["pekerja"]),
		"ojol": float(pbw["ojol"]),
		"engkong": float(pbw["engkong"]),
	}
	if bool(day_modifiers.get("jukir_penalty", false)):
		weights["ojol"] = float(weights["ojol"]) * float(pm["jukir_ojol_mult"])
		weights["mahasiswa"] = float(weights["mahasiswa"]) * float(pm["jukir_mahasiswa_mult"])
	if int(campaigns.get("endorse_ojol", 0)) > 0 or bool(furn_eff["has_ojol_booth"]):
		weights["ojol"] = float(weights["ojol"]) + float(pm["ojol_promo_ojol_add"])
		weights["pekerja"] = float(weights["pekerja"]) + float(pm["ojol_promo_pekerja_add"])

	var weight_sum: float = 0.0
	var sens_sum: float = 0.0
	for pid in weights.keys():
		var w: float = float(weights[pid])
		if w <= 0.0 or not GameData.PERSONAS.has(pid):
			continue
		var persona: Dictionary = GameData.PERSONAS[pid]
		weight_sum += w
		sens_sum += w * float(persona.get("price_sensitivity", 1.0))
	var weighted_sens: float = (sens_sum / weight_sum) if weight_sum > 0.0 else 1.0

	# 2. Real baseline volume & existing branches
	var base_vol: int = today_served if (phase == "report" and today_served > 0) else maxi(today_served, int(forecast["expected_customers"]))
	var existing_branch_net: int = 0
	for br in branches:
		existing_branch_net += int(get_branch_daily_projection(br)["net"])
	var base_daily_net: float = float(base_vol) * float(bep["avg_cm"]) + float(existing_branch_net) - float(bep["fixed_daily_cost"])

	# 3. Real unhired candidates from EMPLOYEE_ROSTER_POOL
	var hired_ids: Dictionary = {}
	for e in employees:
		hired_ids[str(e.get("id", ""))] = true
	var avail_staff: Array = []
	for tpl in GameData.EMPLOYEE_ROSTER_POOL:
		if not hired_ids.has(str(tpl["id"])):
			avail_staff.append(tpl)
	var pick_staff_cnt: int = mini(add_staff, avail_staff.size())
	var picked_staff: Array = avail_staff.slice(0, pick_staff_cnt)
	var added_payroll: int = 0
	var staff_hire_capex: int = 0
	for e in picked_staff:
		added_payroll += int(e.get("daily_wage", 0))
		staff_hire_capex += int(e.get("hire_fee", 0))

	var staff_vol_mult: float = 1.0
	if not picked_staff.is_empty():
		var orig_emps: Array = employees
		var sim_emps: Array = employees.duplicate()
		for tpl in picked_staff:
			sim_emps.append(normalize_employee_record(tpl.duplicate(true)))
		employees = sim_emps
		var sim_team: Dictionary = get_team_stats()
		employees = orig_emps
		var speed_ratio: float = float(sim_team["speed_mult"]) / maxf(0.1, float(cur_team["speed_mult"]))
		staff_vol_mult = maxf(1.0, 1.0 + (speed_ratio - 1.0) * float(wb["staff_speed_to_volume_scale"]))

	# 4. Real unopened branches from BRANCH_CATALOG (with simulated menu prices)
	var p_frac: float = price_delta_pct / 100.0
	var orig_prices: Dictionary = menu_prices
	if absf(price_delta_pct) > 0.0001:
		var sim_prices: Dictionary = menu_prices.duplicate()
		for m in GameData.MENUS:
			var mid: String = str(m["id"])
			var cur_p: int = int(sim_prices.get(mid, int(m["base_price"])))
			sim_prices[mid] = clampi(int(round(float(cur_p) * (1.0 + p_frac))), int(m["min_price"]), int(m["max_price"]))
		menu_prices = sim_prices

	var sim_existing_branch_net: int = 0
	for br in branches:
		sim_existing_branch_net += int(get_branch_daily_projection(br)["net"])

	var opened_ids: Dictionary = {}
	for b in branches:
		opened_ids[str(b.get("id", ""))] = true
	var avail_branches: Array = []
	for bc in GameData.BRANCH_CATALOG:
		if not opened_ids.has(str(bc["id"])):
			avail_branches.append(bc)
	var pick_br_cnt: int = mini(add_branches, avail_branches.size())
	var picked_branches: Array = avail_branches.slice(0, pick_br_cnt)

	var added_branch_daily_net: int = 0
	var added_branch_rent_prorata: int = 0
	var branch_open_capex: int = 0
	var rent_cycle: float = float(BalanceConfig.CLOSING_BALANCE["rent_cycle_days"])
	for bc in picked_branches:
		added_branch_daily_net += int(get_branch_daily_projection({"id": str(bc["id"])})["net"])
		added_branch_rent_prorata += int(round(float(bc.get("weekly_rent", 0)) / rent_cycle))
		branch_open_capex += int(bc.get("open_cost", 0))

	menu_prices = orig_prices

	# 5. Price elasticity & active-menu unit economics
	var price_dem_mult: float = maxf(float(wb["min_volume_mult"]), 1.0 - p_frac * weighted_sens * float(wb["price_rise_elasticity_scale"])) if p_frac >= 0.0 else minf(float(wb["max_volume_mult"]), 1.0 + (-p_frac) * weighted_sens * float(wb["price_discount_elasticity_scale"]))
	var proj_vol: int = maxi(1, int(round(float(base_vol) * price_dem_mult * staff_vol_mult)))

	var active_menus: Array = []
	for m in GameData.MENUS:
		if bool(enabled_menus.get(str(m["id"]), false)):
			active_menus.append(m)
	var proj_avg_price: int = int(bep["avg_price"])
	var proj_cm: int = int(bep["avg_cm"])
	if absf(p_frac) > 0.0001 and not active_menus.is_empty():
		var sum_p: int = 0
		var sum_cm: int = 0
		for m in active_menus:
			var mid: String = str(m["id"])
			var cur_p: int = int(menu_prices.get(mid, int(m["base_price"])))
			var new_p: int = int(round(float(cur_p) * (1.0 + p_frac)))
			var hpp: int = calculate_menu_hpp(mid, false)
			sum_p += new_p
			sum_cm += maxi(1000, new_p - hpp)
		proj_avg_price = int(round(float(sum_p) / float(active_menus.size())))
		proj_cm = int(round(float(sum_cm) / float(active_menus.size())))

	var proj_fixed: int = int(bep["fixed_daily_cost"]) + added_payroll + added_branch_rent_prorata
	var proj_bep: int = int(ceil(float(proj_fixed) / float(maxi(1000, proj_cm))))
	var proj_daily_net: int = int(round(float(proj_vol) * float(proj_cm) + float(sim_existing_branch_net) + float(added_branch_daily_net) - float(proj_fixed)))
	var rem_days: int = maxi(1, int(wb["story_horizon_target_day"]) - day) if mode == "story" else int(wb["endless_horizon_days"])
	var total_upfront_capex: int = staff_hire_capex + branch_open_capex
	var base_end_kas: int = int(round(float(kas) + base_daily_net * float(rem_days)))
	var proj_end_kas: int = int(round(float(kas - total_upfront_capex) + float(proj_daily_net) * float(rem_days)))

	return {
		"base_vol": base_vol,
		"proj_vol": proj_vol,
		"base_daily_net": int(round(base_daily_net)),
		"proj_daily_net": proj_daily_net,
		"base_end_kas": base_end_kas,
		"proj_end_kas": proj_end_kas,
		"rem_days": rem_days,
		"proj_fixed": proj_fixed,
		"proj_bep": proj_bep,
		"proj_avg_price": proj_avg_price,
		"proj_cm": proj_cm,
		"weighted_sensitivity": snappedf(weighted_sens, 0.01),
		"available_staff_count": avail_staff.size(),
		"available_branch_count": avail_branches.size(),
		"picked_staff": picked_staff,
		"picked_branches": picked_branches,
		"added_payroll": added_payroll,
		"staff_hire_capex": staff_hire_capex,
		"added_branch_daily_net": added_branch_daily_net,
		"added_branch_rent_prorata": added_branch_rent_prorata,
		"branch_open_capex": branch_open_capex,
		"total_upfront_capex": total_upfront_capex,
	}

func simulate_what_if(price_delta_pct: float, extra_staff: int, extra_branches: int = 0) -> Dictionary:
	var today_served: int = int(daily_ledger.get("served_count", 0)) if not daily_ledger.is_empty() else 0
	var proj: Dictionary = compute_what_if_projection({
		"price_delta_pct": price_delta_pct,
		"add_staff": extra_staff,
		"add_branches": extra_branches,
		"today_served": today_served,
	})
	return {
		"proj_served": int(proj["proj_vol"]),
		"new_avg_price": int(proj["proj_avg_price"]),
		"new_cm": int(proj["proj_cm"]),
		"proj_bep_units": int(proj["proj_bep"]),
		"proj_rev": int(proj["proj_vol"]) * int(proj["proj_avg_price"]),
		"proj_net": int(proj["proj_daily_net"]),
		"horizon_days": int(proj["rem_days"]),
		"proj_kas_horizon": int(proj["proj_end_kas"]),
		"raw": proj,
	}

func generate_daily_ba_consultation() -> Dictionary:
	var furn_eff: Dictionary = get_furniture_effects()
	var cum: Dictionary = get_cumulative_analytics()
	var seats: int = int(furn_eff["total_seats"])
	var last_day: Dictionary = history[-1] if history.size() > 0 else {}

	if not last_day.is_empty() and int(last_day.get("angry_count", 0)) >= 4 and seats <= 6:
		return {
			"id": "bottleneck_d%d" % day,
			"badge": "MASALAH KURSI",
			"title": "Antrean Membludak & Tamu Batal Duduk",
			"symptom": "Kemarin %d tamu pulang kecewa, padahal kursi baru ada %d." % [int(last_day["angry_count"]), seats],
			"options": [
				{"id": "pivot_takeout", "icon_id": "scooter", "title": "Fokus Pesan Antar & Bungkus", "pro": "Beban kursi turun, pesanan bungkus naik +16% hari ini (Data +1).", "con": "Butuh stok Cup & Sedotan lebih banyak."},
				{"id": "fast_turnover", "icon_id": "bolt", "title": "Pakai Layanan Seduh Kilat", "pro": "Kecepatan seduh & saji +18% tanpa keluar modal (Data +1).", "con": "Ritme kerja dapur lebih cepat."},
			],
		}
	if not last_day.is_empty() and int(last_day.get("waste_cost", 0)) >= 35000:
		return {
			"id": "waste_d%d" % day,
			"badge": "MASALAH BAHAN BASI",
			"title": "Kerugian Bahan Basi Kemarin Tinggi",
			"symptom": "Tutup buku kemarin mencatat bahan basi sebesar %s." % format_rp(int(last_day["waste_cost"])),
			"options": [
				{"id": "enable_happy_hour", "icon_id": "sun", "title": "Aktifkan Happy Hour Sore", "pro": "Habiskan stok sebelum tutup, bahan basi turun -45% & Data +1.", "con": "Untung per gelas jam 15:00+ sedikit lebih tipis."},
				{"id": "tight_fifo", "icon_id": "clipboard", "title": "Pakai Aturan Stok FIFO", "pro": "Tekan bahan basi -28% tanpa turunkan harga jual (Data +1, Percaya +1).", "con": "Dapur butuh pengecekan bahan lebih rapi."},
			],
		}
	return {
		"id": "growth_d%d" % day,
		"badge": "ARAH HARI INI",
		"title": "Kejar Rasa Premium atau Pesanan Cepat?",
		"symptom": "Margin Kotor %d%%, Saldo Kas %s." % [int(cum["avg_gross_margin"]), format_rp(kas)],
		"options": [
			{"id": "value_premium", "icon_id": "star", "title": "Fokus Racikan Premium", "pro": "Rasa +10, Tips +16%, Percaya +1, Data +1.", "con": "Modal bahan per porsi naik +10%."},
			{"id": "cost_leadership", "icon_id": "scooter", "title": "Fokus Pesanan Bungkus Cepat", "pro": "Tamu naik +16% dan layanan lebih cepat (Data +1).", "con": "Butuh stok cup & bahan lebih banyak."},
		],
	}

func apply_ba_consultation_choice(choice_id: String) -> void:
	ba_case_choice = choice_id
	match choice_id:
		"pivot_takeout", "cost_leadership":
			policies["channel_focus"] = "takeout"
			data_score += 1
		"fast_turnover":
			day_modifiers["fast_turnover_boost"] = true
			data_score += 1
		"enable_happy_hour":
			policies["happy_hour"] = "cuci_gudang"
			data_score += 1
		"tight_fifo":
			day_modifiers["fifo_audit"] = true
			data_score += 1
			percaya += 1
		"value_premium":
			policies["portion_sop"] = "signature"
			percaya += 1
			data_score += 1
	state_changed.emit()

func is_cell_occupied(col: int, row: int) -> bool:
	for f in placed_furniture:
		if int(f["col"]) == col and int(f["row"]) == row:
			return true
	return false

func can_place_furniture(col: int, row: int) -> bool:
	if col < 0 or col >= LayoutConfig.FLOOR_GRID_COLS or row < 0 or row >= LayoutConfig.FLOOR_GRID_ROWS:
		return false
	return not is_cell_occupied(col, row)

func place_furniture_item(item_id: String, col: int, row: int) -> bool:
	if int(furniture_inventory.get(item_id, 0)) <= 0 or not can_place_furniture(col, row):
		return false
	furniture_inventory[item_id] = int(furniture_inventory[item_id]) - 1
	next_furn_uid += 1
	placed_furniture.append({"uid": "f_%d" % next_furn_uid, "item_id": item_id, "col": col, "row": row})
	if placed_furniture.size() >= 5:
		unlock_achievement("interior_designer")
	state_changed.emit()
	return true

func pickup_furniture_at(col: int, row: int) -> String:
	for i in range(placed_furniture.size()):
		var f: Dictionary = placed_furniture[i]
		if int(f["col"]) == col and int(f["row"]) == row:
			var iid: String = str(f["item_id"])
			placed_furniture.remove_at(i)
			furniture_inventory[iid] = int(furniture_inventory.get(iid, 0)) + 1
			state_changed.emit()
			return iid
	return ""

func evaluate_ending() -> Dictionary:
	var debt: int = get_total_bank_debt()
	var net_kas: int = kas - debt
	var won_day7: bool = bool(minigame_results.get("day7_duel", false))
	var eb: Dictionary = BalanceConfig.ENDING_BALANCE

	if not won_day7:
		return GameData.get_ending(10 if net_kas >= int(eb["bank_kas_min"]) else 11)

	var won_pungli: bool = bool(minigame_results.get("day2_jukir", false))
	var won_ormas: bool = bool(minigame_results.get("day3_ormas", false))
	var won_mafia: bool = bool(minigame_results.get("day6_audit", false))

	if net_kas >= int(eb["bank_kas_min"]):
		if net_kas >= int(eb["ending4"]["kas_min"]) and percaya <= int(eb["ending4"]["percaya_max"]):
			return GameData.get_ending(4)
		if bool(flags.get("used_cheap_ingredients", false)) and bool(flags.get("cut_staff_wage", false)) and percaya <= int(eb["ending4"]["exploitative_flags_percaya_max"]):
			return GameData.get_ending(4)
		if percaya <= int(eb["ending5"]["percaya_max"]) and ((not won_ormas) or (not won_pungli) or bool(flags.get("paid_upeti", false))):
			return GameData.get_ending(5)
		if net_kas >= int(eb["ending6"]["kas_min"]) and data_score >= int(eb["ending6"]["data_min"]) and bool(flags.get("took_franchise_loan", false)):
			return GameData.get_ending(6)
		if net_kas >= int(eb["ending3"]["kas_min"]) and net_kas <= int(eb["ending3"]["kas_max"]) and percaya >= int(eb["ending3"]["percaya_min"]) and won_pungli and won_mafia:
			return GameData.get_ending(3)
		if percaya >= int(eb["ending1"]["percaya_min"]) and data_score >= int(eb["ending1"]["data_min"]) and (won_ormas or won_pungli):
			return GameData.get_ending(1)
		if data_score >= int(eb["ending2"]["data_min"]) and percaya >= int(eb["ending2"]["percaya_min"]) and percaya <= int(eb["ending2"]["percaya_max"]):
			return GameData.get_ending(2)
		if percaya <= int(eb["group_a_fallback"]["upeti_percaya_max"]):
			return GameData.get_ending(5)
		if bool(flags.get("took_franchise_loan", false)):
			return GameData.get_ending(6)
		return GameData.get_ending(2)

	if percaya >= int(eb["ending7"]["percaya_min"]) and data_score >= int(eb["ending7"]["data_min"]):
		return GameData.get_ending(7)
	if net_kas >= int(eb["ending8"]["kas_min"]) and (data_score >= int(eb["ending8"]["data_min"]) or percaya >= int(eb["ending8"]["percaya_min"])):
		return GameData.get_ending(8)
	return GameData.get_ending(9)

# === PERSISTENCE: SAVE / LOAD, ENDINGS GALLERY, ACHIEVEMENTS, TUTORIALS ===

func is_tutorial_done(tour_key: String) -> bool:
	if tour_key.is_empty():
		return false
	if tutorial_progress.has(tour_key):
		return bool(tutorial_progress[tour_key])
	if tour_key == "dashboard":
		return dashboard_tutorial_done
	return false

func set_tutorial_done(tour_key: String, done: bool = true) -> void:
	if tour_key.is_empty():
		return
	tutorial_progress[tour_key] = done
	if tour_key == "dashboard":
		dashboard_tutorial_done = done
	save_game()

func set_dashboard_tutorial_done(done: bool = true) -> void:
	set_tutorial_done("dashboard", done)

func is_dashboard_tutorial_done() -> bool:
	return is_tutorial_done("dashboard")

func is_tutorial_auto_disabled() -> bool:
	return tutorial_auto_disabled

func set_tutorial_auto_disabled(disabled: bool = true) -> void:
	tutorial_auto_disabled = disabled
	save_game()

func reset_all_tutorials() -> void:
	tutorial_progress = DEFAULT_TUTORIAL_PROGRESS.duplicate(true)
	dashboard_tutorial_done = false
	tutorial_auto_disabled = false
	save_game()

func get_unlocked_endings() -> Array:
	if not FileAccess.file_exists(GALLERY_PATH):
		return []
	var f: FileAccess = FileAccess.open(GALLERY_PATH, FileAccess.READ)
	if f == null:
		return []
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	return parsed if typeof(parsed) == TYPE_ARRAY else []

func unlock_ending(ending_id: int) -> Array:
	var list: Array = get_unlocked_endings()
	if not list.has(ending_id):
		list.append(ending_id)
		var f: FileAccess = FileAccess.open(GALLERY_PATH, FileAccess.WRITE)
		if f != null:
			f.store_string(JSON.stringify(list))
	unlock_achievement("ending_collector")
	return list

func get_unlocked_achievements() -> Array:
	if not FileAccess.file_exists(ACH_PATH):
		return []
	var f: FileAccess = FileAccess.open(ACH_PATH, FileAccess.READ)
	if f == null:
		return []
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	return parsed if typeof(parsed) == TYPE_ARRAY else []

func unlock_achievement(ach_id: String) -> Dictionary:
	var def: Dictionary = GameData.get_achievement(ach_id)
	if def.is_empty():
		return {}
	var list: Array = get_unlocked_achievements()
	if list.has(ach_id):
		return {}
	list.append(ach_id)
	var f: FileAccess = FileAccess.open(ACH_PATH, FileAccess.WRITE)
	if f != null:
		f.store_string(JSON.stringify(list))
	achievement_unlocked.emit(def)
	return def

func to_save_dict(include_snapshots: bool = true) -> Dictionary:
	var d: Dictionary = {
		"schema_version": SAVE_SCHEMA_VERSION,
		"mode": mode,
		"day": day,
		"phase": phase,
		"kas": kas,
		"percaya": percaya,
		"data_score": data_score,
		"stock": stock.duplicate(true),
		"menu_prices": menu_prices.duplicate(true),
		"enabled_menus": enabled_menus.duplicate(true),
		"placed_furniture": placed_furniture.duplicate(true),
		"furniture_inventory": furniture_inventory.duplicate(true),
		"installed_upgrades": installed_upgrades.duplicate(true),
		"next_furn_uid": next_furn_uid,
		"employees": employees.duplicate(true),
		"branches": branches.duplicate(true),
		"bank_debt": bank_debt,
		"bank_loans": bank_loans.duplicate(true),
		"next_loan_seq": next_loan_seq,
		"bank_interest_rate": bank_interest_rate,
		"supplier_tier": supplier_tier,
		"policies": policies.duplicate(true),
		"ba_case_choice": ba_case_choice,
		"campaigns": campaigns.duplicate(true),
		"market_prices": market_prices.duplicate(true),
		"market_prev_prices": market_prev_prices.duplicate(true),
		"market_history": market_history.duplicate(true),
		"market_news": market_news,
		"sandbox_weather": sandbox_weather,
		"flags": flags.duplicate(true),
		"bonds": bonds.duplicate(true),
		"journal_entries": journal_entries.duplicate(true),
		"minigame_results": minigame_results.duplicate(true),
		"day_modifiers": day_modifiers.duplicate(true),
		"ba_task_choice": ba_task_choice,
		"hr_train_count_today": hr_train_count_today,
		"hr_trained_ids_today": hr_trained_ids_today.duplicate(true),
		"visited_vips": visited_vips.duplicate(true),
		"pending_day7_duel": pending_day7_duel,
		"pending_endless_mg_id": pending_endless_mg_id,
		"dashboard_tutorial_done": dashboard_tutorial_done,
		"tutorial_progress": tutorial_progress.duplicate(true),
		"tutorial_auto_disabled": tutorial_auto_disabled,
		"daily_ledger": daily_ledger.duplicate(true),
		"history": history.duplicate(true),
		"endless_score": endless_score,
		"endless_minigames_won": endless_minigames_won,
		"endless_minigames_played": endless_minigames_played,
		"endless_days_since_mg": endless_days_since_mg,
		"last_endless_mg_id": last_endless_mg_id,
	}
	if include_snapshots:
		d["day_start_snapshot"] = day_start_snapshot.duplicate(true)
		d["pre_ops_snapshot"] = pre_ops_snapshot.duplicate(true)
	return d

func create_phase_snapshot() -> Dictionary:
	return to_save_dict(false)

func _build_restored_snapshot_dict(snapshot: Dictionary, keep_day_start: bool = false, keep_pre_ops: bool = false) -> Dictionary:
	if snapshot.is_empty():
		return to_save_dict(true)
	var restored: Dictionary = snapshot.duplicate(true)
	restored["schema_version"] = SAVE_SCHEMA_VERSION
	restored["day_start_snapshot"] = snapshot.duplicate(true) if keep_day_start else {}
	restored["pre_ops_snapshot"] = snapshot.duplicate(true) if keep_pre_ops else {}
	return migrate_save_state(restored)

func restore_phase_snapshot(snapshot: Dictionary, keep_day_start: bool = false, keep_pre_ops: bool = false) -> bool:
	if snapshot.is_empty():
		return false
	var restored: Dictionary = _build_restored_snapshot_dict(snapshot, keep_day_start, keep_pre_ops)
	if restored.is_empty():
		return false
	apply_state_dict(restored)
	return true

func prepare_state_for_save(raw: Dictionary = {}) -> Dictionary:
	var src: Dictionary = raw if not raw.is_empty() else to_save_dict(true)
	if bool(src.get("pending_day7_duel", false)):
		var snap: Dictionary = src.duplicate(true)
		snap["phase"] = "story"
		snap["pending_day7_duel"] = true
		snap["day_start_snapshot"] = {}
		snap["pre_ops_snapshot"] = {}
		snap["schema_version"] = SAVE_SCHEMA_VERSION
		return snap
	var cur_phase: String = str(src.get("phase", "prep"))
	var pre_ops_snap: Variant = src.get("pre_ops_snapshot", {})
	if cur_phase == "ops" and typeof(pre_ops_snap) == TYPE_DICTIONARY and not (pre_ops_snap as Dictionary).is_empty():
		var rolled: Dictionary = _build_restored_snapshot_dict(pre_ops_snap as Dictionary, false, true)
		rolled["phase"] = "ops"
		return rolled
	var day_start_snap: Variant = src.get("day_start_snapshot", {})
	if (cur_phase == "story" or cur_phase == "minigame") and typeof(day_start_snap) == TYPE_DICTIONARY and not (day_start_snap as Dictionary).is_empty():
		var rolled2: Dictionary = _build_restored_snapshot_dict(day_start_snap as Dictionary, true, false)
		rolled2["phase"] = cur_phase
		return rolled2
	var out: Dictionary = src.duplicate(true)
	out["schema_version"] = SAVE_SCHEMA_VERSION
	return out

func _pick_key(raw: Dictionary, snake_key: String, camel_key: String = "", default_val: Variant = null) -> Variant:
	if raw.has(snake_key):
		return raw[snake_key]
	if not camel_key.is_empty() and raw.has(camel_key):
		return raw[camel_key]
	return default_val

func migrate_save_state(raw: Dictionary) -> Dictionary:
	if raw.is_empty():
		return {}
	var m_mode: String = "sandbox" if str(raw.get("mode", "story")) == "sandbox" else "story"
	var is_sb: bool = (m_mode == "sandbox")
	var raw_schema: int = int(_pick_key(raw, "schema_version", "schemaVersion", 0))
	var migrated_day: int = maxi(1, int(round(float(raw.get("day", 1)))))
	var raw_hist: Variant = raw.get("history", [])
	var migrated_history: Array = (raw_hist as Array).duplicate(true) if typeof(raw_hist) == TYPE_ARRAY else []
	var legacy_has_progress: bool = raw_schema < SAVE_SCHEMA_VERSION and (migrated_day > 1 or migrated_history.size() > 0)

	# Tutorial progress migration (1:1 with Web state.js v8 rules)
	var raw_prog_v: Variant = _pick_key(raw, "tutorial_progress", "tutorialProgress", {})
	var raw_prog: Dictionary = raw_prog_v if typeof(raw_prog_v) == TYPE_DICTIONARY else {}
	var has_explicit_dash_done: bool = raw.has("dashboard_tutorial_done") or raw.has("dashboardTutorialDone")
	var explicit_dash_done: bool = bool(_pick_key(raw, "dashboard_tutorial_done", "dashboardTutorialDone", false))
	var migrated_prog: Dictionary = DEFAULT_TUTORIAL_PROGRESS.duplicate(true)
	for key in DEFAULT_TUTORIAL_PROGRESS.keys():
		if raw_prog.has(key) and typeof(raw_prog[key]) == TYPE_BOOL:
			migrated_prog[key] = bool(raw_prog[key])
		elif key == "dashboard" and has_explicit_dash_done:
			migrated_prog[key] = explicit_dash_done
		else:
			migrated_prog[key] = legacy_has_progress
	for k in raw_prog.keys():
		if not migrated_prog.has(k) and typeof(raw_prog[k]) == TYPE_BOOL:
			migrated_prog[k] = bool(raw_prog[k])
	var migrated_dash_done: bool = bool(migrated_prog.get("dashboard", false))
	var migrated_auto_dis: bool = bool(_pick_key(raw, "tutorial_auto_disabled", "tutorialAutoDisabled", false))

	# Base defaults for the selected mode
	var base_stock: Dictionary = {
		"kopi": 10.0 if is_sb else 18.0,
		"susu": 10.0 if is_sb else 18.0,
		"roti": 8.0 if is_sb else 14.0,
		"telur": 5.0 if is_sb else 10.0,
		"esgula": 12.0 if is_sb else 22.0,
		"cup": 12.0 if is_sb else 22.0,
	}
	if typeof(raw.get("stock")) == TYPE_DICTIONARY:
		base_stock.merge(raw["stock"], true)

	var base_prices: Dictionary = {}
	var base_enabled: Dictionary = {}
	for m in GameData.MENUS:
		var mid: String = str(m["id"])
		base_prices[mid] = int(m["base_price"])
		base_enabled[mid] = bool(m.get("core", false)) or ((not is_sb) and bool(m.get("heritage", false)))
	var rp_v: Variant = _pick_key(raw, "menu_prices", "menuPrices", null)
	if typeof(rp_v) == TYPE_DICTIONARY:
		base_prices.merge(rp_v, true)
	var re_v: Variant = _pick_key(raw, "enabled_menus", "enabledMenus", null)
	if typeof(re_v) == TYPE_DICTIONARY:
		base_enabled.merge(re_v, true)

	var base_placed: Array = [] if is_sb else [
		{"uid": "f_init_1", "item_id": "meja_marmer", "col": 1, "row": 0},
		{"uid": "f_init_2", "item_id": "meja_marmer", "col": 3, "row": 1},
		{"uid": "f_init_3", "item_id": "meja_marmer", "col": 5, "row": 0},
		{"uid": "f_init_4", "item_id": "lampion_peranakan", "col": 6, "row": 2},
	]
	var pf_v: Variant = _pick_key(raw, "placed_furniture", "placedFurniture", null)
	var migrated_placed: Array = (pf_v as Array).duplicate(true) if typeof(pf_v) == TYPE_ARRAY else base_placed
	var fi_v: Variant = _pick_key(raw, "furniture_inventory", "furnitureInventory", null)
	var migrated_inv: Dictionary = (fi_v as Dictionary).duplicate(true) if typeof(fi_v) == TYPE_DICTIONARY else ({"meja_marmer": 1} if is_sb else {})
	var iu_v: Variant = _pick_key(raw, "installed_upgrades", "installedUpgrades", null)
	var migrated_upgrades: Dictionary = (iu_v as Dictionary).duplicate(true) if typeof(iu_v) == TYPE_DICTIONARY else {}

	# Auto-migrate any legacy placement=="auto" equipment off seating floor / inventory into installed_upgrades
	var auto_ids: Dictionary = {}
	for f in GameData.FURNITURE_CATALOG:
		if str(f.get("placement", "floor")) == "auto":
			auto_ids[str(f["id"])] = true
	var cleaned_placed: Array = []
	for p in migrated_placed:
		if typeof(p) != TYPE_DICTIONARY:
			continue
		var item_id: String = str(p.get("item_id", p.get("itemId", "")))
		p["item_id"] = item_id
		if auto_ids.has(item_id):
			migrated_upgrades[item_id] = int(migrated_upgrades.get(item_id, 0)) + 1
		else:
			cleaned_placed.append(p)
	migrated_placed = cleaned_placed
	for iid in migrated_inv.keys().duplicate():
		if auto_ids.has(str(iid)) and int(migrated_inv[iid]) > 0:
			migrated_upgrades[str(iid)] = int(migrated_upgrades.get(str(iid), 0)) + int(migrated_inv[iid])
			migrated_inv.erase(iid)

	# Employees normalization
	var base_emps: Array = []
	if not is_sb:
		var siti: Dictionary = GameData.get_employee_template("kaksiti").duplicate(true)
		siti["morale"] = 80
		siti["current_stamina"] = int(BalanceConfig.TEAM_STATS_BALANCE["default_current_stamina"])
		siti["resting_today"] = false
		siti["days_worked"] = 0
		siti["assigned_branch"] = ""
		base_emps.append(normalize_employee_record(siti))
	var emps_v: Variant = raw.get("employees", null)
	var migrated_emps: Array = []
	if typeof(emps_v) == TYPE_ARRAY:
		for e in emps_v:
			if typeof(e) == TYPE_DICTIONARY:
				var ec: Dictionary = (e as Dictionary).duplicate(true)
				if ec.has("dailyWage") and not ec.has("daily_wage"): ec["daily_wage"] = int(ec["dailyWage"])
				if ec.has("roleType") and not ec.has("role_type"): ec["role_type"] = str(ec["roleType"])
				if ec.has("currentStamina") and not ec.has("current_stamina"): ec["current_stamina"] = int(ec["currentStamina"])
				if ec.has("restingToday") and not ec.has("resting_today"): ec["resting_today"] = bool(ec["restingToday"])
				if ec.has("daysWorked") and not ec.has("days_worked"): ec["days_worked"] = int(ec["daysWorked"])
				if ec.has("assignedBranch") and not ec.has("assigned_branch"): ec["assigned_branch"] = str(ec["assignedBranch"])
				migrated_emps.append(normalize_employee_record(ec))
	else:
		migrated_emps = base_emps

	# Bank loans migration (handles legacy bank_debt without bank_loans)
	var def_rate: float = float(BalanceConfig.CLOSING_BALANCE["default_bank_interest_rate"])
	var raw_debt: int = maxi(0, int(round(float(_pick_key(raw, "bank_debt", "bankDebt", 0)))))
	var raw_rate: float = float(_pick_key(raw, "bank_interest_rate", "bankInterestRate", def_rate))
	var bl_v: Variant = _pick_key(raw, "bank_loans", "bankLoans", null)
	var migrated_loans: Array = []
	if typeof(bl_v) == TYPE_ARRAY:
		for l in bl_v:
			if typeof(l) == TYPE_DICTIONARY and int(round(float(l.get("remaining", 0)))) > 0:
				var lc: Dictionary = (l as Dictionary).duplicate(true)
				lc["remaining"] = int(round(float(lc["remaining"])))
				if lc.has("dailyInterestRate") and not lc.has("daily_interest_rate"):
					lc["daily_interest_rate"] = float(lc["dailyInterestRate"])
				if not lc.has("daily_interest_rate"):
					lc["daily_interest_rate"] = def_rate
				if lc.has("takenDay") and not lc.has("taken_day"):
					lc["taken_day"] = int(lc["takenDay"])
				if not lc.has("taken_day"):
					lc["taken_day"] = 1
				migrated_loans.append(lc)
	elif raw_debt > 0:
		migrated_loans.append({
			"id": "loan_legacy_1",
			"product_id": "legacy",
			"name": "Pinjaman Bank Aktif",
			"principal": raw_debt,
			"remaining": raw_debt,
			"daily_interest_rate": raw_rate if raw_rate > 0.0 else def_rate,
			"taken_day": 1,
		})
	var total_debt: int = 0
	var weighted_int: float = 0.0
	for l in migrated_loans:
		var r: int = int(l["remaining"])
		total_debt += r
		weighted_int += float(r) * float(l["daily_interest_rate"])
	var migrated_rate: float = (weighted_int / float(total_debt)) if total_debt > 0 else def_rate

	# Market prices / history defaults
	var base_mp: Dictionary = {}
	var base_mpp: Dictionary = {}
	var base_mh: Dictionary = {}
	for ing in GameData.INGREDIENTS:
		var iid: String = str(ing["id"])
		var bp: int = int(ing["base_price"])
		base_mp[iid] = bp
		base_mpp[iid] = bp
		base_mh[iid] = [bp]
	var mp_v: Variant = _pick_key(raw, "market_prices", "marketPrices", null)
	if typeof(mp_v) == TYPE_DICTIONARY: base_mp.merge(mp_v, true)
	var mpp_v: Variant = _pick_key(raw, "market_prev_prices", "marketPrevPrices", null)
	if typeof(mpp_v) == TYPE_DICTIONARY: base_mpp.merge(mpp_v, true)
	var mh_v: Variant = _pick_key(raw, "market_history", "marketHistory", null)
	if typeof(mh_v) == TYPE_DICTIONARY: base_mh.merge(mh_v, true)

	var base_policies: Dictionary = {"portion_sop": "standar", "channel_focus": "seimbang", "happy_hour": "normal"}
	if typeof(raw.get("policies")) == TYPE_DICTIONARY:
		var rp: Dictionary = raw["policies"]
		if rp.has("portionSop") and not rp.has("portion_sop"): base_policies["portion_sop"] = str(rp["portionSop"])
		if rp.has("channelFocus") and not rp.has("channel_focus"): base_policies["channel_focus"] = str(rp["channelFocus"])
		if rp.has("happyHour") and not rp.has("happy_hour"): base_policies["happy_hour"] = str(rp["happyHour"])
		for k in ["portion_sop", "channel_focus", "happy_hour"]:
			if rp.has(k): base_policies[k] = str(rp[k])

	var base_campaigns: Dictionary = {"brosur_kampus": 0, "endorse_ojol": 0}
	if typeof(raw.get("campaigns")) == TYPE_DICTIONARY:
		base_campaigns.merge(raw["campaigns"], true)

	var base_flags: Dictionary = {
		"pruned_menu": false, "used_cheap_ingredients": false, "cut_staff_wage": false,
		"kaksiti_left": false, "kept_bryan_check": false, "took_franchise_loan": false,
		"paid_upeti": false, "served_contaminated": false, "ormas_failed_count": 0,
	}
	if typeof(raw.get("flags")) == TYPE_DICTIONARY:
		base_flags.merge(raw["flags"], true)

	var base_bonds: Dictionary = {"pakhok": 3, "kaksiti": 3, "engkong": 3, "bryan": 1, "ratna": 2}
	if typeof(raw.get("bonds")) == TYPE_DICTIONARY:
		base_bonds.merge(raw["bonds"], true)

	var dl_v: Variant = _pick_key(raw, "daily_ledger", "dailyLedger", null)
	var migrated_ledger: Dictionary = {}
	if typeof(dl_v) == TYPE_DICTIONARY and not (dl_v as Dictionary).is_empty():
		migrated_ledger = {
			"vip_bonus": 0,
			"cash_transactions": [],
			"cash_by_category": {},
			"minigame_won": null,
		}
		migrated_ledger.merge(dl_v as Dictionary, true)

	var ds_snap_v: Variant = _pick_key(raw, "day_start_snapshot", "dayStartSnapshot", null)
	var po_snap_v: Variant = _pick_key(raw, "pre_ops_snapshot", "preOpsSnapshot", null)
	var default_kas: int = GameData.SANDBOX_STARTING_KAS if is_sb else GameData.STARTING_KAS

	var branches_v: Variant = raw.get("branches", [])
	var je_v: Variant = _pick_key(raw, "journal_entries", "journalEntries", null)
	var mgr_v: Variant = _pick_key(raw, "minigame_results", "minigameResults", {})
	var dm_v: Variant = _pick_key(raw, "day_modifiers", "dayModifiers", {})
	var hrt_v: Variant = _pick_key(raw, "hr_trained_ids_today", "hrTrainedIdsToday", [])
	var vv_v: Variant = _pick_key(raw, "visited_vips", "visitedVips", [])

	return {
		"schema_version": SAVE_SCHEMA_VERSION,
		"mode": m_mode,
		"day": migrated_day,
		"phase": str(raw.get("phase", "prep")),
		"kas": int(round(float(raw.get("kas", default_kas)))),
		"percaya": int(raw.get("percaya", GameData.STARTING_PERCAYA)),
		"data_score": int(_pick_key(raw, "data_score", "data", GameData.STARTING_DATA)),
		"stock": base_stock,
		"menu_prices": base_prices,
		"enabled_menus": base_enabled,
		"placed_furniture": migrated_placed,
		"furniture_inventory": migrated_inv,
		"installed_upgrades": migrated_upgrades,
		"next_furn_uid": int(_pick_key(raw, "next_furn_uid", "nextFurnUid", 10)),
		"employees": migrated_emps,
		"branches": (branches_v as Array).duplicate(true) if typeof(branches_v) == TYPE_ARRAY else [],
		"bank_debt": total_debt,
		"bank_loans": migrated_loans,
		"next_loan_seq": int(_pick_key(raw, "next_loan_seq", "nextLoanSeq", 0)),
		"bank_interest_rate": migrated_rate,
		"supplier_tier": str(_pick_key(raw, "supplier_tier", "supplierTier", "standar")),
		"policies": base_policies,
		"ba_case_choice": str(_pick_key(raw, "ba_case_choice", "baCaseChoice", "")) if _pick_key(raw, "ba_case_choice", "baCaseChoice", "") != null else "",
		"campaigns": base_campaigns,
		"market_prices": base_mp,
		"market_prev_prices": base_mpp,
		"market_history": base_mh,
		"market_news": str(_pick_key(raw, "market_news", "marketNews", "Pasar induk dibuka stabil — pantau harga bahan mentah tiap hari!")),
		"sandbox_weather": str(_pick_key(raw, "sandbox_weather", "sandboxWeather", "normal")),
		"flags": base_flags,
		"bonds": base_bonds,
		"journal_entries": (je_v as Array).duplicate(true) if typeof(je_v) == TYPE_ARRAY else journal_entries.duplicate(true),
		"minigame_results": (mgr_v as Dictionary).duplicate(true) if typeof(mgr_v) == TYPE_DICTIONARY else {},
		"day_modifiers": (dm_v as Dictionary).duplicate(true) if typeof(dm_v) == TYPE_DICTIONARY else {},
		"ba_task_choice": str(_pick_key(raw, "ba_task_choice", "baTaskChoice", "")) if _pick_key(raw, "ba_task_choice", "baTaskChoice", "") != null else "",
		"hr_train_count_today": maxi(0, int(_pick_key(raw, "hr_train_count_today", "hrTrainCountToday", 0))),
		"hr_trained_ids_today": (hrt_v as Array).duplicate(true) if typeof(hrt_v) == TYPE_ARRAY else [],
		"visited_vips": (vv_v as Array).duplicate(true) if typeof(vv_v) == TYPE_ARRAY else [],
		"pending_day7_duel": bool(_pick_key(raw, "pending_day7_duel", "pendingDay7Duel", false)),
		"pending_endless_mg_id": str(_pick_key(raw, "pending_endless_mg_id", "pendingEndlessMgId", "")) if _pick_key(raw, "pending_endless_mg_id", "pendingEndlessMgId", "") != null else "",
		"dashboard_tutorial_done": migrated_dash_done,
		"tutorial_progress": migrated_prog,
		"tutorial_auto_disabled": migrated_auto_dis,
		"day_start_snapshot": (ds_snap_v as Dictionary).duplicate(true) if typeof(ds_snap_v) == TYPE_DICTIONARY else {},
		"pre_ops_snapshot": (po_snap_v as Dictionary).duplicate(true) if typeof(po_snap_v) == TYPE_DICTIONARY else {},
		"daily_ledger": migrated_ledger,
		"history": migrated_history,
		"endless_score": int(_pick_key(raw, "endless_score", "endlessScore", 0)),
		"endless_minigames_won": int(_pick_key(raw, "endless_minigames_won", "endlessMinigamesWon", 0)),
		"endless_minigames_played": int(_pick_key(raw, "endless_minigames_played", "endlessMinigamesPlayed", 0)),
		"endless_days_since_mg": int(_pick_key(raw, "endless_days_since_mg", "endlessDaysSinceMg", 0)),
		"last_endless_mg_id": str(_pick_key(raw, "last_endless_mg_id", "lastEndlessMgId", "")) if _pick_key(raw, "last_endless_mg_id", "lastEndlessMgId", "") != null else "",
	}

func apply_state_dict(d: Dictionary) -> void:
	if d.is_empty():
		return
	mode = str(d.get("mode", "story"))
	day = maxi(1, int(d.get("day", 1)))
	phase = str(d.get("phase", "prep"))
	kas = int(d.get("kas", kas))
	percaya = int(d.get("percaya", percaya))
	data_score = int(d.get("data_score", data_score))
	stock = (d.get("stock", {}) as Dictionary).duplicate(true)
	menu_prices = (d.get("menu_prices", {}) as Dictionary).duplicate(true)
	enabled_menus = (d.get("enabled_menus", {}) as Dictionary).duplicate(true)
	placed_furniture = (d.get("placed_furniture", []) as Array).duplicate(true)
	furniture_inventory = (d.get("furniture_inventory", {}) as Dictionary).duplicate(true)
	installed_upgrades = (d.get("installed_upgrades", {}) as Dictionary).duplicate(true)
	next_furn_uid = int(d.get("next_furn_uid", 10))
	employees = (d.get("employees", []) as Array).duplicate(true)
	branches = (d.get("branches", []) as Array).duplicate(true)
	bank_loans = (d.get("bank_loans", []) as Array).duplicate(true)
	bank_debt = int(d.get("bank_debt", 0))
	next_loan_seq = int(d.get("next_loan_seq", 0))
	bank_interest_rate = float(d.get("bank_interest_rate", BalanceConfig.CLOSING_BALANCE["default_bank_interest_rate"]))
	ensure_bank_loans_migrated()
	supplier_tier = str(d.get("supplier_tier", "standar"))
	policies = (d.get("policies", {}) as Dictionary).duplicate(true)
	ba_case_choice = str(d.get("ba_case_choice", ""))
	campaigns = (d.get("campaigns", {}) as Dictionary).duplicate(true)
	market_prices = (d.get("market_prices", {}) as Dictionary).duplicate(true)
	market_prev_prices = (d.get("market_prev_prices", {}) as Dictionary).duplicate(true)
	market_history = (d.get("market_history", {}) as Dictionary).duplicate(true)
	market_news = str(d.get("market_news", market_news))
	sandbox_weather = str(d.get("sandbox_weather", "normal"))
	flags = (d.get("flags", {}) as Dictionary).duplicate(true)
	bonds = (d.get("bonds", {}) as Dictionary).duplicate(true)
	journal_entries = (d.get("journal_entries", []) as Array).duplicate(true)
	minigame_results = (d.get("minigame_results", {}) as Dictionary).duplicate(true)
	day_modifiers = (d.get("day_modifiers", {}) as Dictionary).duplicate(true)
	ba_task_choice = str(d.get("ba_task_choice", ""))
	hr_train_count_today = int(d.get("hr_train_count_today", 0))
	hr_trained_ids_today = (d.get("hr_trained_ids_today", []) as Array).duplicate(true)
	visited_vips = (d.get("visited_vips", []) as Array).duplicate(true)
	pending_day7_duel = bool(d.get("pending_day7_duel", false))
	pending_endless_mg_id = str(d.get("pending_endless_mg_id", ""))
	dashboard_tutorial_done = bool(d.get("dashboard_tutorial_done", false))
	tutorial_progress = (d.get("tutorial_progress", DEFAULT_TUTORIAL_PROGRESS) as Dictionary).duplicate(true)
	tutorial_auto_disabled = bool(d.get("tutorial_auto_disabled", false))
	day_start_snapshot = (d.get("day_start_snapshot", {}) as Dictionary).duplicate(true)
	pre_ops_snapshot = (d.get("pre_ops_snapshot", {}) as Dictionary).duplicate(true)
	var dl: Dictionary = d.get("daily_ledger", {})
	daily_ledger = dl.duplicate(true) if not dl.is_empty() else create_daily_ledger()
	history = (d.get("history", []) as Array).duplicate(true)
	endless_score = int(d.get("endless_score", 0))
	endless_minigames_won = int(d.get("endless_minigames_won", 0))
	endless_minigames_played = int(d.get("endless_minigames_played", 0))
	endless_days_since_mg = int(d.get("endless_days_since_mg", 0))
	last_endless_mg_id = str(d.get("last_endless_mg_id", ""))
	state_changed.emit()

func save_game(use_prepared: bool = false) -> void:
	var payload: Dictionary = prepare_state_for_save() if use_prepared else to_save_dict(true)
	var f: FileAccess = FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f != null:
		f.store_string(JSON.stringify(payload, "\t"))

func save_prepared_game() -> void:
	save_game(true)

func has_save() -> bool:
	return FileAccess.file_exists(SAVE_PATH)

func peek_save_summary() -> Dictionary:
	if not FileAccess.file_exists(SAVE_PATH):
		return {}
	var f: FileAccess = FileAccess.open(SAVE_PATH, FileAccess.READ)
	if f == null:
		return {}
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	if typeof(parsed) != TYPE_DICTIONARY:
		return {}
	var d: Dictionary = parsed as Dictionary
	var m: String = "sandbox" if str(d.get("mode", "story")) == "sandbox" else "story"
	var hist: Variant = d.get("history", [])
	var hist_len: int = (hist as Array).size() if typeof(hist) == TYPE_ARRAY else 0
	var saved_day: int = maxi(1, int(d.get("day", hist_len + 1)))
	return {
		"exists": true,
		"mode": m,
		"day": saved_day if m == "sandbox" else mini(7, saved_day),
		"phase": str(d.get("phase", "prep")),
		"kas": int(d.get("kas", 0)),
		"endless_score": int(d.get("endless_score", d.get("endlessScore", 0))),
	}

func load_game() -> bool:
	if not FileAccess.file_exists(SAVE_PATH):
		return false
	var f: FileAccess = FileAccess.open(SAVE_PATH, FileAccess.READ)
	if f == null:
		return false
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	if typeof(parsed) != TYPE_DICTIONARY:
		return false
	var migrated: Dictionary = migrate_save_state(parsed as Dictionary)
	if migrated.is_empty():
		return false
	apply_state_dict(migrated)
	return true

func clear_save() -> void:
	if FileAccess.file_exists(SAVE_PATH):
		DirAccess.remove_absolute(ProjectSettings.globalize_path(SAVE_PATH))
