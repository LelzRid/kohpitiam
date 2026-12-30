extends Node
## KOHPITIAM — Backwards-Compatible ScoreboardStore Facade delegating 100% to ScoreboardApi Autoload
## Keeps existing screens/tests referencing ScoreboardStore working seamlessly alongside ScoreboardApi.

signal scoreboard_loaded(result: Dictionary)
signal score_submitted(result: Dictionary)

const SCOREBOARD_PATH: String = "user://kohpitiam_endless_scores_v2.json"
const LAST_NAME_PATH: String = "user://kohpitiam_last_player_name.txt"
const MAX_RECORDS: int = 200
const DEFAULT_API_BASE: String = "http://127.0.0.1:8080"

var api_base_url: String:
	get: return ScoreboardApi.api_base_url
	set(v): ScoreboardApi.api_base_url = v

var records: Array:
	get: return ScoreboardApi.records
	set(v): ScoreboardApi.records = v

var last_source: String:
	get: return ScoreboardApi.last_source
	set(v): ScoreboardApi.last_source = v

var last_total_count: int:
	get: return ScoreboardApi.last_total_count
	set(v): ScoreboardApi.last_total_count = v

func _ready() -> void:
	ScoreboardApi.scoreboard_loaded.connect(func(res: Dictionary): scoreboard_loaded.emit(res))
	ScoreboardApi.score_submitted.connect(func(res: Dictionary): score_submitted.emit(res))

func sanitize_player_name(raw_name: String) -> String:
	return ScoreboardApi.sanitize_player_name(raw_name)

func get_last_player_name() -> String:
	return ScoreboardApi.get_last_player_name()

func save_last_player_name(raw_name: String) -> String:
	return ScoreboardApi.save_last_player_name(raw_name)

func get_rank_color_for(rank_code: String) -> String:
	return ScoreboardApi.get_rank_color_for(rank_code)

func get_fail_reason_badge(reason: String) -> Dictionary:
	return ScoreboardApi.get_fail_reason_badge(reason)

func normalize_score_row(raw: Dictionary, idx: int = 0) -> Dictionary:
	return ScoreboardApi.normalize_score_row(raw, idx)

func load_scores() -> Array:
	return ScoreboardApi.load_scores()

func save_scores() -> void:
	ScoreboardApi.save_scores()

func get_cached_top_score() -> Dictionary:
	return ScoreboardApi.get_cached_top_score()

func get_top_scores(limit: int = 15, query_text: String = "") -> Array:
	return ScoreboardApi.get_top_scores(limit, query_text)

func build_api_payload(score_data: Dictionary, player_name: String, fail_reason: String = "bankrupt") -> Dictionary:
	return ScoreboardApi.build_api_payload(score_data, player_name, fail_reason)

func submit_score(score_data: Dictionary, player_name: String = "Awen", fail_reason: String = "bankrupt") -> Dictionary:
	return ScoreboardApi.submit_score(score_data, player_name, fail_reason)

func check_backend_health_async(callback: Callable = Callable()) -> void:
	ScoreboardApi.check_backend_health_async(callback)

func cancel_pending_requests() -> void:
	ScoreboardApi.cancel_pending_requests()

func fetch_scoreboard_async(limit: int = 100, query_text: String = "", callback: Callable = Callable()) -> void:
	ScoreboardApi.fetch_scoreboard_async(limit, query_text, callback)

func submit_score_async(score_data: Dictionary, player_name: String, fail_reason: String = "bankrupt", callback: Callable = Callable()) -> void:
	ScoreboardApi.submit_score_async(score_data, player_name, fail_reason, callback)

func clear_scores() -> void:
	ScoreboardApi.clear_scores()
