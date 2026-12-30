extends Control
## KOHPITIAM: The Business Analyst Tycoon — Main Modular Godot 4.8 Orchestrator (Web-Parity Edition)

@onready var _hud_bar: PanelContainer = $RootVBox/HudBar
@onready var _brand_badge: PanelContainer = $RootVBox/HudBar/HudHBox/BrandBadge
@onready var _weather_pill: PanelContainer = $RootVBox/HudBar/HudHBox/WeatherPill
@onready var _kas_card: PanelContainer = $RootVBox/HudBar/HudHBox/KasCard
@onready var _kas_bar: ProgressBar = $RootVBox/HudBar/HudHBox/KasCard/KasVBox/KasBar
@onready var _percaya_card: PanelContainer = $RootVBox/HudBar/HudHBox/PercayaCard
@onready var _data_card: PanelContainer = $RootVBox/HudBar/HudHBox/DataCard
@onready var _score_card: PanelContainer = $RootVBox/HudBar/HudHBox/ScoreCard
@onready var _hud_day_lbl: Label = $RootVBox/HudBar/HudHBox/DayStack/HudDay
@onready var _hud_phase_lbl: Label = $RootVBox/HudBar/HudHBox/DayStack/HudPhase
@onready var _hud_weather_icon: TextureRect = $RootVBox/HudBar/HudHBox/WeatherPill/WeatherHBox/HudWeatherIcon
@onready var _hud_weather_lbl: Label = $RootVBox/HudBar/HudHBox/WeatherPill/WeatherHBox/HudWeather
@onready var _hud_kas_lbl: Label = $RootVBox/HudBar/HudHBox/KasCard/KasVBox/HudKas
@onready var _hud_percaya_lbl: Label = $RootVBox/HudBar/HudHBox/PercayaCard/VBox/HudPercaya
@onready var _hud_data_lbl: Label = $RootVBox/HudBar/HudHBox/DataCard/VBox/HudData
@onready var _hud_score_lbl: Label = $RootVBox/HudBar/HudHBox/ScoreCard/VBox/HudScore
@onready var _audio_btn: Button = $RootVBox/HudBar/HudHBox/BtnAudio
@onready var _stage: MarginContainer = $RootVBox/Stage

@onready var _screen_title: TitleScreen = $RootVBox/Stage/TitleScreen
@onready var _screen_story: StoryScreen = $RootVBox/Stage/StoryScreen
@onready var _screen_prep: PrepScreen = $RootVBox/Stage/PrepScreen
@onready var _screen_ops: OpsScreen = $RootVBox/Stage/OpsScreen
@onready var _screen_report: ReportScreen = $RootVBox/Stage/ReportScreen
@onready var _screen_ending: EndingScreen = $RootVBox/Stage/EndingScreen

@onready var _minigame_overlay: MinigameOverlay = $MinigameOverlay
@onready var _dashboard_modal: DashboardModal = $DashboardModal
@onready var _journal_modal: JournalModal = $JournalModal
@onready var _gallery_modal: GalleryModal = $GalleryModal
@onready var _scoreboard_modal: ScoreboardModal = $ScoreboardModal
@onready var _tutorial_overlay: TutorialOverlay = $TutorialOverlay
@onready var _toast_panel: PanelContainer = $ToastPanel
@onready var _toast_lbl: Label = $ToastPanel/ToastLabel

var _toast_timer: float = 0.0
var _story_next_action: Callable

func _ready() -> void:
	theme = ThemeBuilder.create_theme()
	_style_hud()
	_connect_signals()
	if not _try_handle_cli_direct_launch():
		_open_title()

func _try_handle_cli_direct_launch() -> bool:
	var args: PackedStringArray = OS.get_cmdline_user_args()
	if args.is_empty():
		args = OS.get_cmdline_args()
	for raw_arg in args:
		var a: String = str(raw_arg).strip_edges()
		if a.begins_with("--cutscene="):
			var key: String = a.trim_prefix("--cutscene=").strip_edges()
			GameState.init_new_game("sandbox" if key == "sandbox" else "story")
			if key.begins_with("day") and key.length() == 4:
				GameState.day = int(key.substr(3, 1))
			elif key == "day7_pre_duel":
				GameState.day = 7
			GameState.phase = "story"
			_story_next_action = _open_title
			_screen_story.show_named_cutscene(key)
			_show_screen(_screen_story, true, true)
			return true
		if a.begins_with("--post-mg="):
			var spec: String = a.trim_prefix("--post-mg=").strip_edges()
			var parts: PackedStringArray = spec.split(":")
			var mg_id: String = str(parts[0]) if parts.size() >= 1 else "day1_banner"
			var won: bool = true if parts.size() < 2 else (str(parts[1]).to_lower() != "lose")
			GameState.init_new_game("sandbox" if mg_id.begins_with("endless_") else "story")
			GameState.phase = "story"
			_story_next_action = _open_title
			_screen_story.show_post_minigame_cutscene(mg_id, won, "", true)
			_show_screen(_screen_story, true, true)
			return true
		if a.begins_with("--minigame="):
			var mg_id2: String = a.trim_prefix("--minigame=").strip_edges()
			GameState.init_new_game("sandbox" if mg_id2.begins_with("endless_") else "story")
			GameState.phase = "minigame"
			_show_screen(_screen_prep, true, false)
			_minigame_overlay.launch(mg_id2)
			return true
	return false

func _style_hud() -> void:
	var hud_sb: StyleBoxFlat = StyleBoxFlat.new()
	hud_sb.bg_color = Color("#2F1C11")
	hud_sb.border_color = ThemeBuilder.WOOD_HI
	hud_sb.border_width_bottom = 3
	hud_sb.content_margin_top = 5
	hud_sb.content_margin_bottom = 5
	hud_sb.content_margin_left = 12
	hud_sb.content_margin_right = 12
	hud_sb.shadow_color = Color(0.08, 0.05, 0.04, 0.55)
	hud_sb.shadow_size = 6
	hud_sb.shadow_offset = Vector2(0, 3)
	_hud_bar.add_theme_stylebox_override("panel", hud_sb)

	var badge_sb: StyleBoxFlat = StyleBoxFlat.new()
	badge_sb.bg_color = ThemeBuilder.JADE
	badge_sb.border_color = ThemeBuilder.JADE_GLOW
	badge_sb.set_border_width_all(2)
	badge_sb.set_corner_radius_all(4)
	badge_sb.content_margin_left = 8
	badge_sb.content_margin_right = 8
	badge_sb.content_margin_top = 4
	badge_sb.content_margin_bottom = 4
	_brand_badge.add_theme_stylebox_override("panel", badge_sb)
	var brand_lbl: Label = _brand_badge.get_node_or_null("BrandLabel") as Label
	if brand_lbl != null:
		ThemeBuilder.apply_pixel_font(brand_lbl, 9)
		brand_lbl.add_theme_color_override("font_color", ThemeBuilder.BG_CREAM)

	var pill_sb: StyleBoxFlat = StyleBoxFlat.new()
	pill_sb.bg_color = Color("#2C1A11")
	pill_sb.border_color = ThemeBuilder.WOOD_BEVEL
	pill_sb.set_border_width_all(2)
	pill_sb.set_corner_radius_all(5)
	pill_sb.content_margin_left = 9
	pill_sb.content_margin_right = 9
	pill_sb.content_margin_top = 4
	pill_sb.content_margin_bottom = 4
	_weather_pill.add_theme_stylebox_override("panel", pill_sb)

	for mc in [_percaya_card, _data_card]:
		var csb: StyleBoxFlat = StyleBoxFlat.new()
		csb.bg_color = Color("#2B1A10")
		csb.border_color = ThemeBuilder.WOOD_BEVEL
		csb.set_border_width_all(2)
		csb.set_corner_radius_all(5)
		csb.content_margin_left = 9
		csb.content_margin_right = 9
		csb.content_margin_top = 3
		csb.content_margin_bottom = 3
		mc.add_theme_stylebox_override("panel", csb)

	var kas_sb: StyleBoxFlat = StyleBoxFlat.new()
	kas_sb.bg_color = Color("#331F14")
	kas_sb.border_color = ThemeBuilder.BRASS
	kas_sb.set_border_width_all(2)
	kas_sb.set_corner_radius_all(5)
	kas_sb.content_margin_left = 9
	kas_sb.content_margin_right = 9
	kas_sb.content_margin_top = 3
	kas_sb.content_margin_bottom = 3
	_kas_card.add_theme_stylebox_override("panel", kas_sb)

	var kas_bg_sb: StyleBoxFlat = StyleBoxFlat.new()
	kas_bg_sb.bg_color = Color(0.08, 0.05, 0.03, 0.72)
	kas_bg_sb.set_corner_radius_all(3)
	var kas_fill_sb: StyleBoxFlat = StyleBoxFlat.new()
	kas_fill_sb.bg_color = ThemeBuilder.JADE_GLOW
	kas_fill_sb.set_corner_radius_all(3)
	_kas_bar.add_theme_stylebox_override("background", kas_bg_sb)
	_kas_bar.add_theme_stylebox_override("fill", kas_fill_sb)

	var score_sb: StyleBoxFlat = kas_sb.duplicate()
	score_sb.bg_color = Color("#3A2B14")
	_score_card.add_theme_stylebox_override("panel", score_sb)

	ThemeBuilder.apply_mono_font(_hud_day_lbl, 13, 700)
	ThemeBuilder.apply_sans_font(_hud_phase_lbl, 11, 600)
	ThemeBuilder.apply_mono_font(_hud_kas_lbl, 15, 700)
	ThemeBuilder.apply_mono_font(_hud_percaya_lbl, 15, 700)
	ThemeBuilder.apply_mono_font(_hud_data_lbl, 15, 700)
	ThemeBuilder.apply_mono_font(_hud_score_lbl, 15, 700)

	var btn_j: Button = $RootVBox/HudBar/HudHBox/BtnJournal
	var btn_d: Button = $RootVBox/HudBar/HudHBox/BtnDashboard
	var btn_m: Button = $RootVBox/HudBar/HudHBox/BtnMenu
	btn_j.text = "JURNAL"
	btn_j.icon = PixelAtlas.get_icon("journal")
	btn_d.text = "DASHBOARD [TAB]"
	btn_d.tooltip_text = "Buka Dashboard Analisis Bisnis (TAB)"
	btn_d.icon = PixelAtlas.get_icon("chart")
	_audio_btn.text = ""
	_audio_btn.icon = PixelAtlas.get_icon("sound_on")
	_audio_btn.tooltip_text = "Toggle Suara / Musik"
	btn_m.text = ""
	btn_m.icon = PixelAtlas.get_icon("home")
	btn_m.tooltip_text = "Menu Utama"
	ThemeBuilder.style_button(btn_j, "secondary_gold", true)
	ThemeBuilder.style_button(btn_d, "ba", true)
	ThemeBuilder.style_button(_audio_btn, "secondary", true)
	ThemeBuilder.style_button(btn_m, "secondary", true)
	_toast_panel.visible = false

func _connect_signals() -> void:
	$RootVBox/HudBar/HudHBox/BtnJournal.pressed.connect(func(): SoundFX.play_click(); _journal_modal.open_modal())
	$RootVBox/HudBar/HudHBox/BtnDashboard.pressed.connect(func(): SoundFX.play_click(); _toggle_dashboard())
	_audio_btn.pressed.connect(func():
		var m: bool = SoundFX.toggle_mute()
		_audio_btn.icon = PixelAtlas.get_icon("sound_off" if m else "sound_on")
	)
	$RootVBox/HudBar/HudHBox/BtnMenu.pressed.connect(func():
		SoundFX.play_click()
		GameState.save_prepared_game()
		_open_title()
	)

	GameState.state_changed.connect(_update_hud)
	GameState.achievement_unlocked.connect(func(ach: Dictionary):
		SoundFX.achievement()
		_show_toast("TROFI TERBUKA: %s!" % str(ach["title"]))
	)
	SoundFX.track_changed.connect(func(_tid: String, tname: String):
		if _audio_btn != null:
			_audio_btn.tooltip_text = "Musik Dimatikan" if SoundFX.muted else ("Sedang diputar: %s" % tname)
	)

	_screen_title.start_story_requested.connect(_start_new_game.bind("story"))
	_screen_title.start_endless_requested.connect(_start_new_game.bind("sandbox"))
	_screen_title.continue_save_requested.connect(_continue_saved_game)
	_screen_title.open_gallery_requested.connect(func(): _gallery_modal.open_modal())
	_screen_title.open_scoreboard_requested.connect(func(): _scoreboard_modal.open_modal())

	_screen_story.proceed_requested.connect(func():
		if _story_next_action.is_valid():
			_story_next_action.call()
	)
	_screen_story.choice_feedback.connect(func(msg: String):
		_show_toast(msg)
		_update_hud()
	)

	_screen_prep.hud_refresh_requested.connect(_update_hud)
	_screen_prep.toast_requested.connect(_show_toast)
	_screen_prep.open_shop_requested.connect(_enter_ops_phase)
	_screen_prep.tutorial_requested.connect(func(key: String): _tutorial_overlay.maybe_start(key, true))

	_screen_ops.day_completed.connect(_finish_ops_day)
	_screen_ops.hud_refresh_requested.connect(_update_hud)
	_screen_ops.tutorial_replay_requested.connect(func(): _tutorial_overlay.maybe_start("ops_phase", true))

	_screen_report.next_day_requested.connect(_advance_next_day)
	_screen_report.day7_duel_requested.connect(_launch_day7_duel)
	_screen_report.return_title_requested.connect(_open_title)
	_screen_report.open_scoreboard_requested.connect(func(): _scoreboard_modal.open_modal())
	_screen_report.tutorial_replay_requested.connect(func(): _tutorial_overlay.maybe_start("dashboard", true, {"prefix": "report"}))

	_dashboard_modal.closed.connect(func():
		if _screen_ops != null and _screen_ops.world != null:
			_screen_ops.world.release_pause("dashboard")
	)
	_dashboard_modal.tutorial_replay_requested.connect(func(): _tutorial_overlay.maybe_start("dashboard", true, {"prefix": "dash"}))

	_tutorial_overlay.tutorial_opened.connect(func(_tk: String):
		if _screen_ops != null and _screen_ops.world != null and GameState.phase == "ops":
			_screen_ops.world.acquire_pause("tutorial")
	)
	_tutorial_overlay.tutorial_closed.connect(func(_tk: String, _reason: String):
		if _screen_ops != null and _screen_ops.world != null:
			_screen_ops.world.release_pause("tutorial")
	)

	_screen_ending.return_title_requested.connect(_open_title)
	_screen_ending.start_endless_requested.connect(_start_new_game.bind("sandbox"))
	_screen_ending.open_gallery_requested.connect(func(): _gallery_modal.open_modal())

	_minigame_overlay.minigame_finished.connect(_on_minigame_finished)
	_journal_modal.tutorials_reset_requested.connect(func(): _show_toast("Semua panduan tutorial direset!"))
	_journal_modal.toast_requested.connect(_show_toast)

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST:
		if GameState.phase != "title" and GameState.phase != "ending":
			GameState.save_prepared_game()

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and (event as InputEventKey).pressed and not (event as InputEventKey).echo:
		if (event as InputEventKey).keycode == KEY_TAB and _hud_bar.visible and not _minigame_overlay.visible:
			_toggle_dashboard()
			get_viewport().set_input_as_handled()

func _process(delta: float) -> void:
	if _toast_timer > 0.0:
		_toast_timer -= delta
		if _toast_timer <= 0.0:
			if DisplayServer.get_name() == "headless":
				_toast_panel.visible = false
			else:
				var tw: Tween = _toast_panel.create_tween()
				tw.tween_property(_toast_panel, "modulate:a", 0.0, 0.22)
				tw.tween_callback(func():
					if _toast_timer <= 0.0 and is_instance_valid(_toast_panel):
						_toast_panel.visible = false
						_toast_panel.modulate = Color.WHITE
				)

func _show_toast(msg: String) -> void:
	_toast_lbl.text = msg
	var accent: Color = ThemeBuilder.BRASS
	var low_msg: String = msg.to_lower()
	if low_msg.begins_with("[berhasil]") or low_msg.begins_with("trofi") or low_msg.contains("lunas") or low_msg.contains("berhasil"):
		accent = ThemeBuilder.JADE_GLOW
	elif low_msg.begins_with("[gagal]") or low_msg.begins_with("[peringatan]") or low_msg.begins_with("[biaya siluman]") or low_msg.contains("gagal") or low_msg.contains("tidak cukup"):
		accent = ThemeBuilder.DANGER
	var tsb: StyleBoxFlat = StyleBoxFlat.new()
	tsb.bg_color = Color("#3D2415")
	tsb.border_color = accent
	tsb.border_width_left = 5
	tsb.border_width_top = 2
	tsb.border_width_right = 2
	tsb.border_width_bottom = 2
	tsb.set_corner_radius_all(6)
	tsb.content_margin_left = 14
	tsb.content_margin_right = 14
	tsb.content_margin_top = 10
	tsb.content_margin_bottom = 10
	tsb.shadow_color = Color(0.06, 0.03, 0.02, 0.60)
	tsb.shadow_size = 12
	tsb.shadow_offset = Vector2(0, 6)
	_toast_panel.add_theme_stylebox_override("panel", tsb)
	_toast_panel.visible = true
	_toast_timer = 3.4
	if DisplayServer.get_name() != "headless" and _toast_panel.is_inside_tree():
		_toast_panel.modulate = Color(1.0, 1.0, 1.0, 0.0)
		_toast_panel.offset_left = -336.0
		_toast_panel.offset_right = 12.0
		var tw: Tween = _toast_panel.create_tween()
		tw.set_parallel(true)
		tw.set_ease(Tween.EASE_OUT)
		tw.set_trans(Tween.TRANS_CUBIC)
		tw.tween_property(_toast_panel, "modulate:a", 1.0, 0.20)
		tw.tween_property(_toast_panel, "offset_left", -364.0, 0.20)
		tw.tween_property(_toast_panel, "offset_right", -16.0, 0.20)

func _toggle_dashboard() -> void:
	if _dashboard_modal.visible:
		_dashboard_modal.close_modal()
		if _screen_ops != null and _screen_ops.world != null:
			_screen_ops.world.release_pause("dashboard")
	else:
		if _screen_ops != null and _screen_ops.world != null and GameState.phase == "ops":
			_screen_ops.world.acquire_pause("dashboard")
		_dashboard_modal.open_modal()

func _show_screen(target: Control, show_hud: bool = true, full_bleed: bool = false) -> void:
	for sc in [_screen_title, _screen_story, _screen_prep, _screen_ops, _screen_report, _screen_ending]:
		sc.visible = (sc == target)
	_hud_bar.visible = show_hud
	var pad: int = 0 if full_bleed else 12
	_stage.add_theme_constant_override("margin_left", pad)
	_stage.add_theme_constant_override("margin_right", pad)
	_stage.add_theme_constant_override("margin_top", 0 if full_bleed else 10)
	_stage.add_theme_constant_override("margin_bottom", 0 if full_bleed else 10)
	if show_hud:
		_update_hud()

func _update_hud() -> void:
	var day_cfg: Dictionary = GameState.get_day_config()
	var wid: String = str(day_cfg.get("weather", "normal"))
	var wdef: Dictionary = GameData.WEATHER_TYPES.get(wid, GameData.WEATHER_TYPES["normal"])
	if GameState.mode == "sandbox":
		_hud_day_lbl.text = "ENDLESS HARI %d" % GameState.day
		_score_card.visible = true
		_hud_score_lbl.text = str(GameState.endless_score)
	else:
		_hud_day_lbl.text = "HARI %d / 7" % GameState.day
		_score_card.visible = false

	var phase_map: Dictionary = {
		"story": "05:30 SUBUH",
		"prep": "06:00 PERSIAPAN",
		"ops": "06:30 OPERASIONAL",
		"report": "17:30 TUTUP BUKU",
	}
	_hud_phase_lbl.text = str(phase_map.get(GameState.phase, "05:30 SUBUH"))
	if _hud_weather_icon != null:
		_hud_weather_icon.texture = PixelAtlas.get_weather_icon(wid)
	_hud_weather_lbl.text = "%s (%s)" % [str(wdef["name"]), str(wdef["temp"])]
	_hud_kas_lbl.text = GameState.format_rp(GameState.kas)
	var target_kas: float = float(BalanceConfig.get_cash_gauge_target(GameState.mode))
	_kas_bar.value = clampf((float(GameState.kas) / maxf(1.0, target_kas)) * 100.0, 0.0, 100.0)
	_hud_percaya_lbl.text = str(GameState.percaya)
	_hud_data_lbl.text = str(GameState.data_score)

func _open_title() -> void:
	SoundFX.stop_ambient()
	SoundFX.play_track("title")
	_screen_title.rebuild()
	_show_screen(_screen_title, false, true)

func _start_new_game(mode_str: String) -> void:
	GameState.clear_save()
	GameState.init_new_game(mode_str)
	GameState.roll_daily_market()
	_begin_day()

func _continue_saved_game() -> void:
	if not GameState.load_game():
		_show_toast("Gagal memuat save!")
		return
	if GameState.pending_day7_duel:
		_launch_day7_duel()
		return
	if GameState.phase == "prep":
		if GameState.daily_ledger.is_empty():
			GameState.daily_ledger = GameState.create_daily_ledger()
		_enter_prep_phase()
		return
	if GameState.phase == "ops":
		if not GameState.pre_ops_snapshot.is_empty():
			GameState.restore_phase_snapshot(GameState.pre_ops_snapshot, false, true)
		if GameState.daily_ledger.is_empty():
			GameState.daily_ledger = GameState.create_daily_ledger()
		_enter_ops_phase()
		return
	if GameState.phase == "report" and not GameState.daily_ledger.is_empty():
		_screen_report.rebuild()
		_show_screen(_screen_report, true, false)
		return
	if (GameState.phase == "story" or GameState.phase == "minigame") and not GameState.day_start_snapshot.is_empty():
		GameState.restore_phase_snapshot(GameState.day_start_snapshot, true, false)
		_run_subuh_sequence()
		return
	# Fallback for legacy saves without active phase snapshot
	GameState.day = (GameState.history.size() + 1) if GameState.mode == "sandbox" else mini(7, GameState.history.size() + 1)
	GameState.roll_daily_market()
	_begin_day()

func roll_endless_minigame(force_trigger: bool = false) -> Dictionary:
	var et: Dictionary = BalanceConfig.MINIGAME_BALANCE.get(
		"endless_trigger",
		BalanceConfig.MINIGAME_BALANCE.get("endlessTrigger", {"min_day": 2, "daily_chance": 0.3})
	)
	var min_day: int = int(et.get("min_day", 2))
	var daily_chance: float = float(et.get("daily_chance", 0.3))
	if GameState.mode != "sandbox" or GameState.day < min_day:
		return {}
	if not force_trigger and randf() >= daily_chance:
		GameState.endless_days_since_mg += 1
		return {}
	var pool: Array = GameData.ENDLESS_MINIGAME_POOL
	if pool.is_empty():
		return {}
	var candidates: Array = []
	for m in pool:
		if str(m["id"]) != GameState.last_endless_mg_id:
			candidates.append(m)
	if candidates.is_empty():
		candidates = pool
	var chosen: Dictionary = candidates[randi() % candidates.size()]
	var cid: String = str(chosen["id"])
	GameState.last_endless_mg_id = cid
	GameState.endless_days_since_mg = 0
	return chosen

func _begin_day() -> void:
	GameState.day_modifiers = {}
	GameState.ba_task_choice = ""
	GameState.ba_case_choice = ""
	GameState.hr_train_count_today = 0
	GameState.hr_trained_ids_today = []
	GameState.pending_day7_duel = false
	GameState.pending_endless_mg_id = ""
	GameState.pre_ops_snapshot = {}
	GameState.daily_ledger = GameState.create_daily_ledger()

	# Pre-roll Endless crisis BEFORE Day-Start snapshot so reloading cannot dodge it or reroll market
	if GameState.mode == "sandbox" and GameState.day >= 2:
		var chosen_mg: Dictionary = roll_endless_minigame()
		if not chosen_mg.is_empty():
			GameState.pending_endless_mg_id = str(chosen_mg["id"])

	GameState.phase = ("minigame" if not GameState.pending_endless_mg_id.is_empty() else "prep") if (GameState.mode == "sandbox" and GameState.day >= 2) else "story"
	GameState.day_start_snapshot = GameState.create_phase_snapshot()
	GameState.save_game()
	_run_subuh_sequence()

func _run_subuh_sequence() -> void:
	if GameState.mode == "story":
		GameState.phase = "story"
		var day_cfg: Dictionary = GameState.get_day_config()
		var mg_id: String = str(day_cfg.get("minigame_id", ""))
		var timing: String = str(day_cfg.get("minigame_timing", ""))
		if not mg_id.is_empty() and timing == "subuh":
			_story_next_action = func():
				GameState.phase = "minigame"
				_update_hud()
				_minigame_overlay.launch(mg_id)
		else:
			_story_next_action = _enter_prep_phase
		_screen_story.show_day_cutscene(GameState.day, "story")
		_show_screen(_screen_story, true, true)
		return

	# Sandbox / Endless Mode Day 1 Prolog Cutscene (matches Web cutsceneEngine.js!)
	if GameState.day == 1:
		GameState.phase = "story"
		_story_next_action = _enter_prep_phase
		_screen_story.show_day_cutscene(1, "sandbox")
		_show_screen(_screen_story, true, true)
		return

	if not GameState.pending_endless_mg_id.is_empty():
		var cid: String = GameState.pending_endless_mg_id
		var chosen: Dictionary = GameData.ENDLESS_MINIGAME_POOL[0]
		for m in GameData.ENDLESS_MINIGAME_POOL:
			if str(m["id"]) == cid:
				chosen = m
				break
		GameState.phase = "story"
		_story_next_action = func():
			GameState.phase = "minigame"
			_update_hud()
			_minigame_overlay.launch(cid)
		_screen_story.show_custom_cutscene(
			"KRISIS ENDLESS HARI %d" % GameState.day,
			str(chosen["bg"]),
			[{"speaker": "Laporan Darurat", "speaker_name": "Laporan Darurat", "speaker_id": str(chosen["portrait"]), "portrait": str(chosen["portrait"]), "side": "right", "impact_word": "DARURAT!!", "text": str(chosen["desc"])}],
			str(chosen["title"]),
			"HADAPI KRISIS SEKARANG ->"
		)
		_show_screen(_screen_story, true, true)
	else:
		_enter_prep_phase()

func _enter_prep_phase() -> void:
	GameState.phase = "prep"
	GameState.day_start_snapshot = {}
	GameState.pre_ops_snapshot = {}
	GameState.save_game()
	SoundFX.play_track("prep")
	var day_cfg: Dictionary = GameState.get_day_config()
	SoundFX.set_ambient_weather(str(day_cfg.get("weather", "normal")), str(day_cfg.get("weather", "normal")) == "rain")
	var has_pending_ba_task: bool = (day_cfg.get("ba_task", null) != null and GameState.ba_task_choice.is_empty())
	var promote_interior: bool = (GameState.mode == "sandbox" and GameState.placed_furniture.is_empty())
	if has_pending_ba_task:
		_screen_prep.active_tab = "batask"
	elif promote_interior:
		_screen_prep.active_tab = "interior"
	else:
		_screen_prep.active_tab = "supply"
	_screen_prep.refresh()
	_show_screen(_screen_prep, true, false)
	var tour_key: String = "prep_task" if _screen_prep.active_tab == "batask" else ("prep_interior" if _screen_prep.active_tab == "interior" else "prep_market")
	_tutorial_overlay.maybe_start(tour_key)

func _enter_ops_phase() -> void:
	GameState.pre_ops_snapshot = GameState.create_phase_snapshot()
	GameState.phase = "ops"
	GameState.save_game()
	SoundFX.play_track("ops")
	SoundFX.set_ambient_weather(str(GameState.get_day_config().get("weather", "normal")), true)
	_show_screen(_screen_ops, true, false)
	_screen_ops.start_shift()
	_tutorial_overlay.maybe_start("ops_phase")

func _finish_ops_day() -> void:
	GameState.phase = "report"
	GameState.apply_end_of_day_closing()
	SoundFX.stop_ambient()
	SoundFX.play_track("report")
	_screen_report.rebuild()
	_show_screen(_screen_report, true, false)

func _advance_next_day() -> void:
	GameState.day += 1
	GameState.roll_daily_market()
	_begin_day()

func _launch_day7_duel() -> void:
	GameState.pending_day7_duel = true
	GameState.day_start_snapshot = {}
	GameState.pre_ops_snapshot = {}
	GameState.phase = "story"
	GameState.save_game()
	_story_next_action = func():
		GameState.phase = "minigame"
		_update_hud()
		_minigame_overlay.launch("day7_duel")
	_screen_story.show_named_cutscene("day7_pre_duel")
	_show_screen(_screen_story, true, true)

func _on_minigame_finished(mg_id: String, won: bool, extra: Dictionary) -> void:
	var post_script: Dictionary = MinigameCutsceneScripts.build_story_script(mg_id, won)
	if not post_script.is_empty():
		GameState.phase = "story"
		_story_next_action = func():
			_apply_minigame_consequences_and_continue(mg_id, won, extra)
		_screen_story.show_post_minigame_cutscene(mg_id, won, "", false, extra)
		_show_screen(_screen_story, true, true)
		return
	_apply_minigame_consequences_and_continue(mg_id, won, extra)

func _apply_minigame_consequences_and_continue(mg_id: String, won: bool, extra: Dictionary) -> void:
	GameState.minigame_results[mg_id] = won
	if not GameState.daily_ledger.is_empty():
		GameState.daily_ledger["minigame_won"] = won

	var cons: Dictionary = BalanceConfig.MINIGAME_CONSEQUENCES.get(mg_id, {})
	var bond_fx: Dictionary = GameState.get_bond_effects()
	var pen_red: float = float(bond_fx["crisis_penalty_reduction"])
	var engkong_note: String = " (ditekan solidaritas Engkong -25%)" if pen_red > 0.0 else ""
	var mg_win_pts: int = int(BalanceConfig.ENDLESS_SCORE_BALANCE.get("weights", {}).get("per_minigame_win", 750))

	if mg_id == "day7_duel":
		GameState.pending_day7_duel = false
		if won:
			GameState.data_score += 1
		var ending: Dictionary = GameState.evaluate_ending()
		GameState.phase = "ending"
		GameState.unlock_ending(int(ending["id"]))
		GameState.clear_save()
		var bad_end: bool = str(ending.get("tone", "")) == "danger"
		SoundFX.play_track("cutscene_tension" if bad_end else "cutscene_warm")
		_screen_ending.show_ending(ending)
		_show_screen(_screen_ending, false, true)
		return

	if GameState.mode == "sandbox":
		GameState.pending_endless_mg_id = ""
		GameState.endless_minigames_played += 1
		if won:
			GameState.endless_minigames_won += 1

	match mg_id:
		"day1_banner":
			var c: Dictionary = cons
			if won:
				var d_gain: int = int((c.get("win", {}) as Dictionary).get("data", 1))
				GameState.data_score += d_gain
				GameState.day_modifiers["banner_win_boost"] = true
				_show_toast("[BERHASIL] Menang! Visibilitas 100%%, Komuter pagi +20%%, Data +%d." % d_gain)
			else:
				GameState.day_modifiers["bryan_banner_penalty"] = true
				_show_toast("[PERINGATAN] Kalah! Spanduk Bryan menutupi ruko (-30% traffic pagi).")
		"day2_jukir":
			var c: Dictionary = cons
			if won:
				GameState.unlock_achievement("clean_street")
				_show_toast("[BERHASIL] Trotoar bersih dari pungli parkir! Biaya siluman Rp0.")
			else:
				GameState.day_modifiers["jukir_penalty"] = true
				if GameState.mode == "story":
					var delta_f: int = int((c.get("lose", {}) as Dictionary).get("ormas_failed_delta", 1))
					GameState.flags["ormas_failed_count"] = int(GameState.flags.get("ormas_failed_count", 0)) + delta_f
				var cut_pct: int = int(round(float(BalanceConfig.CLOSING_BALANCE.get("jukir_revenue_cut_rate", 0.05)) * 100.0))
				_show_toast("[PERINGATAN] Kalah! Parkir liar aktif (-15%% kepuasan & potong omzet %d%%)." % cut_pct)
		"day3_ormas":
			var c: Dictionary = cons
			if won:
				var w: Dictionary = c.get("win", {}) as Dictionary
				var d_gain: int = int(w.get("data", 2))
				var p_gain: int = int(w.get("percaya", 1))
				GameState.data_score += d_gain
				GameState.percaya += p_gain
				GameState.unlock_achievement("clean_street")
				_show_toast("[BERHASIL] Ormas mundur! Rp0 keluar, Data +%d, Percaya +%d." % [d_gain, p_gain])
			else:
				if GameState.mode == "story":
					GameState.flags["ormas_failed_count"] = int(GameState.flags.get("ormas_failed_count", 0)) + int(c.get("lose_ormas_failed_delta", 1))
				var lp: Dictionary = c.get("lose_pay", {}) as Dictionary
				var base_fee: float = float(lp.get("illegal_surcharge", 600000))
				var fee: int = int(round(base_fee * (1.0 - pen_red)))
				var wants_pay: bool = bool(extra.get("paid_upeti", false)) or str(extra.get("ormas_choice", "")) == "pay"
				if wants_pay and GameState.kas >= fee:
					GameState.record_cash_transaction("illegal", -fee, "Kwitansi Damai Ormas%s" % engkong_note)
					GameState.percaya += int(lp.get("percaya", -1))
					if GameState.mode == "story":
						GameState.flags["paid_upeti"] = true
					_show_toast("[BIAYA SILUMAN] Bayar kwitansi ormas %s%s (masuk Biaya Siluman)." % [GameState.format_rp(fee), engkong_note])
				else:
					GameState.day_modifiers["ormas_banner"] = true
					_show_toast("[PERINGATAN] Ormas pasang spanduk intimidasi di depan ruko (-35% pelanggan)!")
		"day4_traffic":
			var c: Dictionary = cons
			if won:
				_show_toast("[BERHASIL] Pikap logistik tiba tepat waktu! Bahan segar 100%.")
			else:
				var keep_r: float = float((c.get("lose", {}) as Dictionary).get("stock_keep_ratio", 0.6))
				GameState.stock["esgula"] = floor(float(GameState.stock.get("esgula", 0)) * keep_r)
				GameState.stock["susu"] = floor(float(GameState.stock.get("susu", 0)) * keep_r)
				GameState.day_modifiers["morning_menu_locked"] = true
				var loss_pct: int = int(round((1.0 - keep_r) * 100.0))
				_show_toast("[PERINGATAN] Logistik telat! %d%% es & susu rusak, Es Kopi & Telur terkunci sesi pagi." % loss_pct)
		"day5_rats":
			var c: Dictionary = cons
			if won:
				_show_toast("[BERHASIL] Gudang aman! 100% sisa stok kemarin terselamatkan.")
			elif str(extra.get("rat_choice", "discard")) == "serve":
				var pen_p: int = int((c.get("lose_serve", {}) as Dictionary).get("percaya", -4))
				GameState.percaya += pen_p
				if GameState.mode == "story":
					GameState.flags["served_contaminated"] = true
				GameState.day_modifiers["contaminated_today"] = true
				_show_toast("[PERINGATAN] Nekat pakai bahan terkontaminasi! Reputasi jatuh (Percaya %d)." % pen_p)
			else:
				var ld: Dictionary = c.get("lose_discard", {}) as Dictionary
				var keep_r: float = float(ld.get("stock_keep_ratio", 0.5))
				var d_gain: int = int(ld.get("data", 1))
				GameState.stock["kopi"] = floor(float(GameState.stock.get("kopi", 0)) * keep_r)
				GameState.stock["roti"] = floor(float(GameState.stock.get("roti", 0)) * keep_r)
				GameState.data_score += d_gain
				var loss_pct: int = int(round((1.0 - keep_r) * 100.0))
				_show_toast("[PERINGATAN] %d%% stok kopi & roti sisa dibuang demi higienitas (Data +%d)." % [loss_pct, d_gain])
		"day6_audit":
			var c: Dictionary = cons
			if won:
				var w: Dictionary = c.get("win", {}) as Dictionary
				var d_gain: int = int(w.get("data", 2))
				var p_gain: int = int(w.get("percaya", 2))
				GameState.data_score += d_gain
				GameState.percaya += p_gain
				_show_toast("[BERHASIL] Mafia tanah kabur! Data +%d, Percaya +%d!" % [d_gain, p_gain])
			else:
				var l: Dictionary = c.get("lose", {}) as Dictionary
				var fine: int = int(round(float(l.get("illegal_surcharge", 1000000)) * (1.0 - pen_red)))
				GameState.record_cash_transaction("illegal", -fine, "Uang Damai Sengketa Mafia Tanah%s" % engkong_note)
				GameState.day_modifiers["half_tables_blocked"] = true
				_show_toast("[GAGAL] Gagal audit! %s%s keluar & 50%% meja diblokir seharian!" % [GameState.format_rp(fine), engkong_note])
		"endless_espresso_rush":
			var c: Dictionary = cons
			if won:
				GameState.day_modifiers["espresso_boost"] = true
				GameState.data_score += int((c.get("win", {}) as Dictionary).get("data", 1))
				_show_toast("[BERHASIL] Ketel espresso stabil! Seduh minuman +22%% lebih cepat (+%d Skor)!" % mg_win_pts)
			else:
				var l: Dictionary = c.get("lose", {}) as Dictionary
				GameState.record_cash_transaction("illegal", int(l.get("cash", -450000)), "Servis Darurat Ketel Espresso")
				GameState.day_modifiers["espresso_penalty"] = true
				_show_toast("[GAGAL] Ketel meledak! Servis darurat -%s & seduhan melambat!" % GameState.format_rp(int(l.get("illegal_surcharge", 450000))))
		"endless_bpom_inspect":
			var c: Dictionary = cons
			if won:
				var p_gain: int = int((c.get("win", {}) as Dictionary).get("percaya", 2))
				GameState.percaya += p_gain
				GameState.day_modifiers["bpom_bonus"] = true
				_show_toast("[BERHASIL] Lolos Sidak Higienis A+! Percaya +%d, Tips +15%% (+%d Skor)!" % [p_gain, mg_win_pts])
			else:
				var l: Dictionary = c.get("lose", {}) as Dictionary
				var bpom_fee: int = int(round(float(l.get("illegal_surcharge", 650000)) * (1.0 - pen_red)))
				GameState.record_cash_transaction("illegal", -bpom_fee, "Denda Sidak Dinas Kesehatan%s" % engkong_note)
				var p_pen: int = int(l.get("percaya", -2))
				GameState.percaya += p_pen
				_show_toast("[GAGAL] Kena sanksi sidak! Denda -%s%s & Percaya %d!" % [GameState.format_rp(bpom_fee), engkong_note, p_pen])
		"endless_fake_qris":
			var c: Dictionary = cons
			if won:
				var d_gain: int = int((c.get("win", {}) as Dictionary).get("data", 2))
				GameState.data_score += d_gain
				_show_toast("[BERHASIL] Struk QRIS palsu terbongkar! Kas aman, Data +%d (+%d Skor)!" % [d_gain, mg_win_pts])
			else:
				var l: Dictionary = c.get("lose", {}) as Dictionary
				var qris_fee: int = int(round(float(l.get("illegal_surcharge", 550000)) * (1.0 - pen_red)))
				GameState.record_cash_transaction("illegal", -qris_fee, "Kebocoran Struk QRIS Palsu%s" % engkong_note)
				_show_toast("[GAGAL] Kecolongan QRIS editan! Kas bocor -%s%s!" % [GameState.format_rp(qris_fee), engkong_note])
		"endless_blackout":
			var c: Dictionary = cons
			if won:
				GameState.data_score += int((c.get("win", {}) as Dictionary).get("data", 1))
				_show_toast("[BERHASIL] Genset darurat stabil 100%%! Semua es & susu selamat (+%d Skor)!" % mg_win_pts)
			else:
				var l: Dictionary = c.get("lose", {}) as Dictionary
				GameState.record_cash_transaction("illegal", int(l.get("cash", -400000)), "Solar & Perbaikan Listrik Padam")
				var keep_r: float = float(l.get("stock_keep_ratio", 0.5))
				GameState.stock["esgula"] = floor(float(GameState.stock.get("esgula", 0)) * keep_r)
				GameState.stock["susu"] = floor(float(GameState.stock.get("susu", 0)) * keep_r)
				var loss_pct: int = int(round((1.0 - keep_r) * 100.0))
				_show_toast("[GAGAL] Mati lampu! %d%% es & susu rusak + biaya darurat -%s!" % [loss_pct, GameState.format_rp(int(l.get("illegal_surcharge", 400000)))])
		"endless_flash_viral":
			var c: Dictionary = cons
			if won:
				var w: Dictionary = c.get("win", {}) as Dictionary
				GameState.day_modifiers["flash_viral_boost"] = true
				var bonus_cash: int = int(w.get("cash", 200000))
				GameState.record_cash_transaction("minigame_bonus", bonus_cash, "Bonus Pesanan Viral")
				GameState.percaya += int(w.get("percaya", 1))
				_show_toast("[BERHASIL] Pesanan viral sukses! Traffic +35%%, Bonus +%s (+%d Skor)!" % [GameState.format_rp(bonus_cash), mg_win_pts])
			else:
				var l: Dictionary = c.get("lose", {}) as Dictionary
				GameState.day_modifiers["flash_viral_penalty"] = true
				var p_pen: int = int(l.get("percaya", -2))
				GameState.percaya += p_pen
				_show_toast("[GAGAL] Antrean viral kacau! Percaya %d & traffic -20%% hari ini!" % p_pen)
	_enter_prep_phase()
