extends Node
## KOHPITIAM — Endless Hardcore Scoreboard API Client (HTTPRequest to server.py + user:// Local Fallback)
## Endpoints:
##   GET  /api/health
##   GET  /api/scores?limit=100&q=<query>
##   POST /api/scores
## Automatically falls back to user://kohpitiam_endless_scores_v2.json (up to 200 entries) if server.py is offline.

signal scoreboard_loaded(result: Dictionary)
signal score_submitted(result: Dictionary)

const SCOREBOARD_PATH: String = "user://kohpitiam_endless_scores_v2.json"
const LAST_NAME_PATH: String = "user://kohpitiam_last_player_name.txt"
const MAX_RECORDS: int = 200
const DEFAULT_API_BASE: String = "http://127.0.0.1:8080"

var api_base_url: String = DEFAULT_API_BASE
var records: Array = []
var last_source: String = "local" # "sqlite" | "local"
var last_total_count: int = 0
var _exiting: bool = false

func _ready() -> void:
	var env_url: String = OS.get_environment("KOHPITIAM_API_URL").strip_edges()
	if not env_url.is_empty():
		api_base_url = env_url.trim_suffix("/")
	load_scores()

func _exit_tree() -> void:
	_exiting = true
	cancel_pending_requests()

func cancel_pending_requests() -> void:
	for c in get_children():
		if c is HTTPRequest:
			(c as HTTPRequest).cancel_request()
			c.queue_free()

func set_api_base_url(url: String) -> void:
	var cleaned: String = url.strip_edges().trim_suffix("/")
	api_base_url = cleaned if not cleaned.is_empty() else DEFAULT_API_BASE

func sanitize_player_name(raw_name: String) -> String:
	var trimmed: String = raw_name.strip_edges()
	var parts: PackedStringArray = trimmed.split(" ", false)
	var clean: String = " ".join(parts)
	clean = clean.replace("<", "").replace(">", "")
	if clean.length() > 24:
		clean = clean.substr(0, 24).strip_edges()
	return clean

func get_last_player_name() -> String:
	if not FileAccess.file_exists(LAST_NAME_PATH):
		return ""
	var f: FileAccess = FileAccess.open(LAST_NAME_PATH, FileAccess.READ)
	if f == null:
		return ""
	return sanitize_player_name(f.get_as_text())

func save_last_player_name(raw_name: String) -> String:
	var clean: String = sanitize_player_name(raw_name)
	if clean.is_empty():
		return ""
	var f: FileAccess = FileAccess.open(LAST_NAME_PATH, FileAccess.WRITE)
	if f != null:
		f.store_string(clean)
	return clean

func get_rank_color_for(rank_code: String) -> String:
	for r in (BalanceConfig.ENDLESS_SCORE_BALANCE.get("ranks", []) as Array):
		if str(r.get("rank", "")) == rank_code:
			return str(r.get("rank_color", "#ff8585"))
	return "#ff8585"

func get_fail_reason_badge(reason: String) -> Dictionary:
	var r: String = reason.strip_edges().to_lower()
	var badges: Variant = GameData.get_ui_text("scoreboard", "fail_reason_badges", {})
	if typeof(badges) == TYPE_DICTIONARY and (badges as Dictionary).has(r):
		var b: Dictionary = (badges as Dictionary)[r] as Dictionary
		return {
			"text": str(b.get("label", "Bangkrut")),
			"icon_id": "anger" if r == "reputation" else ("scroll" if r == "retired" else "coin"),
			"bg": Color(str(b.get("bg", "#4A1A1A"))),
			"fg": Color(str(b.get("fg", "#FCA5A5"))),
		}
	if r == "reputation":
		return {"text": "Diboikot", "icon_id": "anger", "bg": Color("#4A1936"), "fg": Color("#FF9ECD")}
	if r == "retired":
		return {"text": "Pensiun", "icon_id": "scroll", "bg": Color("#1E3A5F"), "fg": Color("#93C5FD")}
	return {"text": "Bangkrut", "icon_id": "coin", "bg": Color("#4A1A1A"), "fg": Color("#FCA5A5")}

func normalize_score_row(raw: Dictionary, idx: int = 0) -> Dictionary:
	var rank_code: String = str(raw.get("rank", "D"))
	var pname: String = str(raw.get("player_name", raw.get("playerName", "Pemain Lokal")))
	var rtitle: String = str(raw.get("rank_title", raw.get("rankTitle", "")))
	var rcol: String = str(raw.get("rank_color", raw.get("rankColor", get_rank_color_for(rank_code))))
	return {
		"id": str(raw.get("id", "local_%d_%d" % [idx, int(raw.get("score", 0))])),
		"position": int(raw.get("position", idx + 1)),
		"player_name": pname,
		"score": int(raw.get("score", 0)),
		"rank": rank_code,
		"rank_title": rtitle,
		"rank_color": rcol,
		"days": maxi(1, int(raw.get("days", 1))),
		"served": maxi(0, int(raw.get("served", 0))),
		"net_profit": int(raw.get("net_profit", raw.get("netProfit", 0))),
		"mg_wins": maxi(0, int(raw.get("mg_wins", raw.get("mgWins", 0)))),
		"mg_played": maxi(0, int(raw.get("mg_played", raw.get("mgPlayed", 0)))),
		"branches": maxi(0, int(raw.get("branches", 0))),
		"reason": str(raw.get("reason", "bankrupt")),
		"date": str(raw.get("date", "")),
	}

func _sort_and_rank(list: Array) -> Array:
	var norm: Array = []
	for i in range(list.size()):
		if typeof(list[i]) == TYPE_DICTIONARY:
			norm.append(normalize_score_row(list[i] as Dictionary, i))
	norm.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		var sa: int = int(a.get("score", 0))
		var sb: int = int(b.get("score", 0))
		if sa != sb:
			return sa > sb
		return int(a.get("days", 1)) > int(b.get("days", 1))
	)
	if norm.size() > MAX_RECORDS:
		norm = norm.slice(0, MAX_RECORDS)
	for i in range(norm.size()):
		norm[i]["position"] = i + 1
	return norm

func load_scores() -> Array:
	if not FileAccess.file_exists(SCOREBOARD_PATH):
		records = []
		last_total_count = 0
		return records
	var f: FileAccess = FileAccess.open(SCOREBOARD_PATH, FileAccess.READ)
	if f == null:
		records = []
		last_total_count = 0
		return records
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	if typeof(parsed) == TYPE_ARRAY:
		records = _sort_and_rank(parsed as Array)
	else:
		records = []
	last_total_count = records.size()
	return records

func save_scores() -> void:
	records = _sort_and_rank(records)
	last_total_count = records.size()
	var f: FileAccess = FileAccess.open(SCOREBOARD_PATH, FileAccess.WRITE)
	if f != null:
		f.store_string(JSON.stringify(records, "\t"))

func get_cached_top_score() -> Dictionary:
	load_scores()
	return records[0] if not records.is_empty() else {}

func get_top_scores(limit: int = 15, query_text: String = "") -> Array:
	load_scores()
	var q: String = query_text.strip_edges().to_lower()
	var filtered: Array = []
	if q.is_empty():
		filtered = records.duplicate(true)
	else:
		for r in records:
			if str(r.get("player_name", "")).to_lower().contains(q):
				filtered.append(r.duplicate(true))
	if filtered.size() <= limit:
		return filtered
	return filtered.slice(0, limit)

func build_api_payload(score_data: Dictionary, player_name: String, fail_reason: String = "bankrupt") -> Dictionary:
	var clean: String = sanitize_player_name(player_name)
	var reason_clean: String = fail_reason.strip_edges().to_lower()
	if not ["bankrupt", "reputation", "retired"].has(reason_clean):
		reason_clean = "bankrupt"
	return {
		"playerName": clean,
		"score": int(score_data.get("total", 0)),
		"rank": str(score_data.get("rank", "D")),
		"rankTitle": str(score_data.get("rank_title", "")),
		"days": maxi(1, int(score_data.get("days_survived", 1))),
		"served": maxi(0, int(score_data.get("total_served", 0))),
		"netProfit": int(score_data.get("net_profit", 0)),
		"mgWins": maxi(0, int(score_data.get("mg_wins", 0))),
		"mgPlayed": maxi(0, int(score_data.get("mg_played", 0))),
		"branches": maxi(0, int(score_data.get("branches", 0))),
		"reason": reason_clean,
	}

func submit_score(score_data: Dictionary, player_name: String = "Awen", fail_reason: String = "bankrupt") -> Dictionary:
	load_scores()
	var clean: String = sanitize_player_name(player_name)
	if clean.is_empty():
		clean = "Awen"
	save_last_player_name(clean)
	var dt: Dictionary = Time.get_datetime_dict_from_system()
	var date_str: String = "%02d/%02d/%04d %02d:%02d" % [
		int(dt.get("day", 1)),
		int(dt.get("month", 1)),
		int(dt.get("year", 2026)),
		int(dt.get("hour", 0)),
		int(dt.get("minute", 0)),
	]
	var eid: String = "local_%d_%d" % [int(Time.get_unix_time_from_system()), randi() % 9999]
	var entry: Dictionary = normalize_score_row({
		"id": eid,
		"player_name": clean,
		"score": int(score_data.get("total", 0)),
		"rank": str(score_data.get("rank", "D")),
		"rank_title": str(score_data.get("rank_title", "")),
		"rank_color": str(score_data.get("rank_color", get_rank_color_for(str(score_data.get("rank", "D"))))),
		"days": int(score_data.get("days_survived", 1)),
		"served": int(score_data.get("total_served", 0)),
		"net_profit": int(score_data.get("net_profit", 0)),
		"mg_wins": int(score_data.get("mg_wins", 0)),
		"mg_played": int(score_data.get("mg_played", 0)),
		"branches": int(score_data.get("branches", 0)),
		"reason": fail_reason,
		"date": date_str,
	})
	records.append(entry)
	save_scores()
	var saved_row: Dictionary = records[0] if not records.is_empty() else entry
	for r in records:
		if str(r.get("id", "")) == eid:
			saved_row = r
			break
	last_source = "local"
	var pos: int = int(saved_row.get("position", 1))
	return {
		"ok": true,
		"source": "local",
		"entry": saved_row,
		"position": pos,
		"total_count": records.size(),
		"is_new_best": pos == 1,
		"scores": records.duplicate(true),
		"top": records.duplicate(true),
	}

func _build_local_fetch_result(limit: int, query_text: String) -> Dictionary:
	load_scores()
	last_source = "local"
	return {
		"ok": true,
		"source": "local",
		"total_count": records.size(),
		"scores": get_top_scores(limit, query_text),
	}

func check_backend_health_async(callback: Callable = Callable()) -> void:
	var req: HTTPRequest = HTTPRequest.new()
	req.timeout = 3.0
	add_child(req)
	req.request_completed.connect(func(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray):
		req.queue_free()
		if _exiting or not is_inside_tree():
			return
		var out: Dictionary = {"ok": false, "source": "local"}
		if result == HTTPRequest.RESULT_SUCCESS and response_code == 200:
			var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
			if typeof(parsed) == TYPE_DICTIONARY and bool((parsed as Dictionary).get("ok", false)):
				out = {"ok": true, "source": "sqlite", "data": parsed}
		if callback.is_valid():
			callback.call(out)
	)
	var err: Error = req.request(api_base_url + "/api/health")
	if err != OK:
		req.queue_free()
		if callback.is_valid():
			callback.call({"ok": false, "source": "local"})

func fetch_scoreboard_async(limit: int = 100, query_text: String = "", callback: Callable = Callable()) -> void:
	var q_clean: String = query_text.strip_edges()
	var url: String = "%s/api/scores?limit=%d" % [api_base_url, clampi(limit, 1, 200)]
	if not q_clean.is_empty():
		url += "&q=" + q_clean.uri_encode()

	var req: HTTPRequest = HTTPRequest.new()
	req.timeout = 3.5
	add_child(req)
	req.request_completed.connect(func(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray):
		req.queue_free()
		if _exiting or not is_inside_tree():
			return
		if result == HTTPRequest.RESULT_SUCCESS and response_code == 200:
			var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
			if typeof(parsed) == TYPE_DICTIONARY and bool((parsed as Dictionary).get("ok", false)):
				var d: Dictionary = parsed
				var raw_scores: Variant = d.get("scores", [])
				if typeof(raw_scores) == TYPE_ARRAY:
					var norm_list: Array = []
					for i in range((raw_scores as Array).size()):
						if typeof((raw_scores as Array)[i]) == TYPE_DICTIONARY:
							norm_list.append(normalize_score_row((raw_scores as Array)[i] as Dictionary, i))
					if q_clean.is_empty():
						records = norm_list.duplicate(true)
						save_scores()
					last_source = "sqlite"
					last_total_count = int(d.get("totalCount", norm_list.size()))
					var ok_res: Dictionary = {
						"ok": true,
						"source": "sqlite",
						"total_count": last_total_count,
						"scores": norm_list,
					}
					scoreboard_loaded.emit(ok_res)
					if callback.is_valid():
						callback.call(ok_res)
					return
		var fb: Dictionary = _build_local_fetch_result(limit, q_clean)
		scoreboard_loaded.emit(fb)
		if callback.is_valid():
			callback.call(fb)
	)
	var err: Error = req.request(url, PackedStringArray(["Cache-Control: no-store"]), HTTPClient.METHOD_GET)
	if err != OK:
		req.queue_free()
		var fb: Dictionary = _build_local_fetch_result(limit, q_clean)
		scoreboard_loaded.emit(fb)
		if callback.is_valid():
			callback.call(fb)

func submit_score_async(score_data: Dictionary, player_name: String, fail_reason: String = "bankrupt", callback: Callable = Callable()) -> void:
	var clean: String = sanitize_player_name(player_name)
	if clean.is_empty():
		var err_msg: String = str(GameData.get_ui_text("scoreboard", "empty_name_error", "Mohon masukkan namamu terlebih dahulu!"))
		var err_res: Dictionary = {"ok": false, "error": err_msg}
		score_submitted.emit(err_res)
		if callback.is_valid():
			callback.call(err_res)
		return
	save_last_player_name(clean)

	var payload: Dictionary = build_api_payload(score_data, clean, fail_reason)
	var req: HTTPRequest = HTTPRequest.new()
	req.timeout = 4.5
	add_child(req)
	req.request_completed.connect(func(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray):
		req.queue_free()
		if _exiting or not is_inside_tree():
			return
		if result == HTTPRequest.RESULT_SUCCESS:
			var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
			if typeof(parsed) == TYPE_DICTIONARY:
				var d: Dictionary = parsed
				if response_code >= 200 and response_code < 300 and bool(d.get("ok", false)):
					var raw_scores: Variant = d.get("scores", [])
					var norm_list: Array = []
					if typeof(raw_scores) == TYPE_ARRAY:
						for i in range((raw_scores as Array).size()):
							if typeof((raw_scores as Array)[i]) == TYPE_DICTIONARY:
								norm_list.append(normalize_score_row((raw_scores as Array)[i] as Dictionary, i))
						records = norm_list.duplicate(true)
						save_scores()
					last_source = "sqlite"
					last_total_count = int(d.get("totalCount", norm_list.size()))
					var ok_res: Dictionary = {
						"ok": true,
						"source": "sqlite",
						"entry": normalize_score_row(d.get("entry", {}) as Dictionary, 0) if typeof(d.get("entry")) == TYPE_DICTIONARY else {},
						"position": int(d.get("position", 1)),
						"total_count": last_total_count,
						"is_new_best": bool(d.get("isNewBest", false)),
						"scores": norm_list,
					}
					score_submitted.emit(ok_res)
					if callback.is_valid():
						callback.call(ok_res)
					return
				if d.has("error"):
					var val_err: Dictionary = {"ok": false, "error": str(d["error"])}
					score_submitted.emit(val_err)
					if callback.is_valid():
						callback.call(val_err)
					return
		var local_res: Dictionary = submit_score(score_data, clean, fail_reason)
		score_submitted.emit(local_res)
		if callback.is_valid():
			callback.call(local_res)
	)
	var headers: PackedStringArray = PackedStringArray(["Content-Type: application/json"])
	var err: Error = req.request(api_base_url + "/api/scores", headers, HTTPClient.METHOD_POST, JSON.stringify(payload))
	if err != OK:
		req.queue_free()
		var local_res: Dictionary = submit_score(score_data, clean, fail_reason)
		score_submitted.emit(local_res)
		if callback.is_valid():
			callback.call(local_res)

func clear_scores() -> void:
	records = []
	last_total_count = 0
	if FileAccess.file_exists(SCOREBOARD_PATH):
		DirAccess.remove_absolute(ProjectSettings.globalize_path(SCOREBOARD_PATH))
	if FileAccess.file_exists(LAST_NAME_PATH):
		DirAccess.remove_absolute(ProjectSettings.globalize_path(LAST_NAME_PATH))
