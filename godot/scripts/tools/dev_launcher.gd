extends Control
## KOHPITIAM — Direct Batch Test Launcher (Cutscenes & Minigames)
## Tekan F6 di Godot Editor pada res://scenes/dev_launcher.tscn untuk langsung menguji:
## - Semua 9 Opening/Story/Climax Cutscenes (Prolog Endless, Hari 1-7, Sidang Bank Hari 7 day7_pre_duel)
## - Semua 24 Post-Minigame Cutscenes (12 Minigame x Win / Lose)
## - Semua 12 Minigames (untuk Batch B s.d. Batch G tanpa harus main dari Hari 1)

var _menu_root: Control = null
var _story_screen: StoryScreen = null
var _minigame_overlay: MinigameOverlay = null
var _charts_preview: Control = null
var _charts_body_vb: VBoxContainer = null
var _charts_scenario: String = "surplus"
var _charts_extreme_gauges: bool = false
var _status_lbl: Label = null
var _back_bar: HBoxContainer = null

const OPENING_TARGETS: Array = [
	{"key": "sandbox", "label": "Prolog Endless (Sandbox)", "day": 1, "mode": "sandbox"},
	{"key": "day1", "label": "Hari 1 — Sabotase Spanduk", "day": 1, "mode": "story"},
	{"key": "day2", "label": "Hari 2 — Oknum Jukir", "day": 2, "mode": "story"},
	{"key": "day3", "label": "Hari 3 — Amplop Ormas", "day": 3, "mode": "story"},
	{"key": "day4", "label": "Hari 4 — Macet & Gaji", "day": 4, "mode": "story"},
	{"key": "day5", "label": "Hari 5 — Tikus & Cek 300 Jt", "day": 5, "mode": "story"},
	{"key": "day6", "label": "Hari 6 — Mafia Tanah", "day": 6, "mode": "story"},
	{"key": "day7", "label": "Hari 7 — Pagi Evaluasi Bank", "day": 7, "mode": "story"},
	{"key": "day7_pre_duel", "label": "KLIMAKS Hari 7 — Sidang Bank (day7_pre_duel)", "day": 7, "mode": "story"},
]

func _ready() -> void:
	theme = ThemeBuilder.create_theme()
	GameState.init_new_game("story")
	_build_ui()

func _build_ui() -> void:
	var bg: ColorRect = ColorRect.new()
	bg.color = Color("#1B120E")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)

	_menu_root = MarginContainer.new()
	_menu_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	_menu_root.add_theme_constant_override("margin_left", 24)
	_menu_root.add_theme_constant_override("margin_right", 24)
	_menu_root.add_theme_constant_override("margin_top", 20)
	_menu_root.add_theme_constant_override("margin_bottom", 20)
	add_child(_menu_root)

	var root_vb: VBoxContainer = VBoxContainer.new()
	root_vb.add_theme_constant_override("separation", 12)
	_menu_root.add_child(root_vb)

	var head_hb: HBoxContainer = HBoxContainer.new()
	head_hb.add_theme_constant_override("separation", 10)
	root_vb.add_child(head_hb)

	var title_lbl: Label = ThemeBuilder.make_label("KOHPITIAM — DIRECT CUTSCENE & MINIGAME TEST LAUNCHER", 18, Color("#FAD4A6"), false)
	title_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	head_hb.add_child(title_lbl)

	var open_main_btn: Button = Button.new()
	open_main_btn.text = "Buka Game Utama"
	ThemeBuilder.style_button(open_main_btn, "secondary")
	open_main_btn.pressed.connect(func():
		get_tree().change_scene_to_file("res://scenes/main.tscn")
	)
	head_hb.add_child(open_main_btn)

	_status_lbl = ThemeBuilder.make_label("Pilih cutscene atau minigame di bawah untuk tes langsung (Spasi/Enter=Lanjut, A=Auto, L=Log, Esc=Skip, 1/2=Opsi).", 12, Color("#E8DAC0"), true)
	root_vb.add_child(_status_lbl)

	var scroll: ScrollContainer = ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root_vb.add_child(scroll)

	var body_vb: VBoxContainer = VBoxContainer.new()
	body_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	body_vb.add_theme_constant_override("separation", 14)
	scroll.add_child(body_vb)

	# Section 1: 9 Opening & Climax Cutscenes
	var sec1: PanelContainer = ThemeBuilder.make_card(Color("#2B1C14"), Color("#D9A441"), 12)
	body_vb.add_child(sec1)
	var s1_vb: VBoxContainer = VBoxContainer.new()
	s1_vb.add_theme_constant_override("separation", 8)
	sec1.add_child(s1_vb)
	s1_vb.add_child(ThemeBuilder.make_label("BATCH A — 9 OPENING & CLIMAX CUTSCENES (dari res://data/story_cutscenes.json)", 14, Color("#FFD166"), false))

	var g1: GridContainer = GridContainer.new()
	g1.columns = 3
	g1.add_theme_constant_override("h_separation", 8)
	g1.add_theme_constant_override("v_separation", 8)
	s1_vb.add_child(g1)

	for item in OPENING_TARGETS:
		var d: Dictionary = item as Dictionary
		var b: Button = Button.new()
		b.text = str(d["label"])
		b.custom_minimum_size = Vector2(0, 38)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		ThemeBuilder.style_button(b, "gold" if str(d["key"]) == "day7_pre_duel" else "primary")
		b.pressed.connect(_launch_opening_cutscene.bind(str(d["key"]), int(d["day"]), str(d["mode"])))
		g1.add_child(b)

	# Section 2: 24 Post-Minigame Cutscenes + Direct Minigame Launch
	var sec2: PanelContainer = ThemeBuilder.make_card(Color("#2B1C14"), Color("#52B788"), 12)
	body_vb.add_child(sec2)
	var s2_vb: VBoxContainer = VBoxContainer.new()
	s2_vb.add_theme_constant_override("separation", 8)
	sec2.add_child(s2_vb)
	s2_vb.add_child(ThemeBuilder.make_label("BATCH A (24 POST-MINIGAME CUTSCENES) & BATCH B–G (12 MINIGAMES LANGSUNG)", 14, Color("#86EFAC"), false))

	var g2: GridContainer = GridContainer.new()
	g2.columns = 2
	g2.add_theme_constant_override("h_separation", 10)
	g2.add_theme_constant_override("v_separation", 8)
	s2_vb.add_child(g2)

	for mg_id_v in MinigameCutsceneScripts.MINIGAME_IDS:
		var mg_id: String = str(mg_id_v)
		var row_card: PanelContainer = ThemeBuilder.make_card(Color("#221610"), Color("#7A4A28"), 8)
		row_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		g2.add_child(row_card)

		var rhb: HBoxContainer = HBoxContainer.new()
		rhb.add_theme_constant_override("separation", 6)
		row_card.add_child(rhb)

		var mlbl: Label = ThemeBuilder.make_label(mg_id, 12, Color("#F6ECD4"), false)
		ThemeBuilder.apply_mono_font(mlbl, 12, 700)
		mlbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		rhb.add_child(mlbl)

		var b_win: Button = Button.new()
		b_win.text = "Post WIN"
		b_win.custom_minimum_size = Vector2(84, 30)
		ThemeBuilder.style_button(b_win, "primary")
		b_win.pressed.connect(_launch_post_minigame.bind(mg_id, true))
		rhb.add_child(b_win)

		var b_lose: Button = Button.new()
		b_lose.text = "Post LOSE"
		b_lose.custom_minimum_size = Vector2(88, 30)
		ThemeBuilder.style_button(b_lose, "danger")
		b_lose.pressed.connect(_launch_post_minigame.bind(mg_id, false))
		rhb.add_child(b_lose)

		var b_play: Button = Button.new()
		b_play.text = "Play MG"
		b_play.custom_minimum_size = Vector2(80, 30)
		ThemeBuilder.style_button(b_play, "gold")
		b_play.pressed.connect(_launch_minigame_direct.bind(mg_id))
		rhb.add_child(b_play)

	# Section 3: Batch A — BA Charts Visual Verification (4 Gauge Cards, Top 6 Menu, Reconciled Waterfall)
	var sec3: PanelContainer = ThemeBuilder.make_card(Color("#2B1C14"), Color("#4EA8DE"), 12)
	body_vb.add_child(sec3)
	var s3_vb: VBoxContainer = VBoxContainer.new()
	s3_vb.add_theme_constant_override("separation", 8)
	sec3.add_child(s3_vb)
	s3_vb.add_child(ThemeBuilder.make_label("BATCH A — PREVIEW GRAFIK BA (4 Gauge Skor, Top 6 Menu Anti-Potong & Waterfall Balance)", 14, Color("#93C5FD"), false))
	var s3_hb: HBoxContainer = HBoxContainer.new()
	s3_hb.add_theme_constant_override("separation", 8)
	s3_vb.add_child(s3_hb)
	for scen in [
		["surplus", "Preview BA Charts (Surplus)", "primary"],
		["defisit", "Preview BA Charts (Defisit / Rugi)", "danger"],
		["mixed", "Preview BA Charts (Campuran 10 Pos)", "gold"],
	]:
		var cb: Button = Button.new()
		cb.text = str(scen[1])
		cb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		cb.custom_minimum_size = Vector2(0, 38)
		ThemeBuilder.style_button(cb, str(scen[2]))
		cb.pressed.connect(_open_charts_preview.bind(str(scen[0])))
		s3_hb.add_child(cb)

	# Embedded StoryScreen (full-rect, hidden until launched)
	_story_screen = StoryScreen.new()
	_story_screen.set_anchors_preset(Control.PRESET_FULL_RECT)
	_story_screen.visible = false
	_story_screen.proceed_requested.connect(_return_to_launcher.bind("Cutscene selesai."))
	_story_screen.choice_feedback.connect(func(msg: String):
		_status_lbl.text = "Terakhir: " + msg
	)
	add_child(_story_screen)

	# Embedded Batch A BA Charts Preview Screen
	_charts_preview = _build_charts_preview_shell()
	_charts_preview.visible = false
	add_child(_charts_preview)

	# Embedded MinigameOverlay (for testing minigames + auto post-cutscene)
	var ov_scene: PackedScene = load("res://scenes/ui/minigame_overlay.tscn")
	if ov_scene != null:
		_minigame_overlay = ov_scene.instantiate() as MinigameOverlay
		_minigame_overlay.visible = false
		_minigame_overlay.minigame_finished.connect(func(mg_id: String, won: bool, extra: Dictionary):
			_launch_post_minigame(mg_id, won, extra)
		)
		add_child(_minigame_overlay)

	# Floating "Kembali ke Launcher" bar when viewing a cutscene
	_back_bar = HBoxContainer.new()
	_back_bar.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	_back_bar.offset_left = -210
	_back_bar.offset_right = -18
	_back_bar.offset_top = 44
	_back_bar.offset_bottom = 76
	_back_bar.visible = false
	var back_btn: Button = Button.new()
	back_btn.text = "<- Kembali ke Launcher"
	ThemeBuilder.style_button(back_btn, "secondary")
	back_btn.pressed.connect(_return_to_launcher.bind("Kembali ke Dev Launcher."))
	_back_bar.add_child(back_btn)
	add_child(_back_bar)

func _build_charts_preview_shell() -> Control:
	var root: ColorRect = ColorRect.new()
	root.color = Color("#18100C")
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	var sc: ScrollContainer = ScrollContainer.new()
	sc.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.add_child(sc)
	var pad: MarginContainer = MarginContainer.new()
	pad.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	pad.add_theme_constant_override("margin_left", 28)
	pad.add_theme_constant_override("margin_right", 28)
	pad.add_theme_constant_override("margin_top", 20)
	pad.add_theme_constant_override("margin_bottom", 24)
	sc.add_child(pad)
	_charts_body_vb = VBoxContainer.new()
	_charts_body_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_charts_body_vb.add_theme_constant_override("separation", 12)
	pad.add_child(_charts_body_vb)
	return root

func _open_charts_preview(scenario: String) -> void:
	_charts_scenario = scenario
	_charts_extreme_gauges = (scenario == "defisit")
	_menu_root.visible = false
	_story_screen.visible = false
	if _minigame_overlay != null:
		_minigame_overlay.visible = false
	_charts_preview.visible = true
	_back_bar.visible = true
	_rebuild_charts_preview()

func _rebuild_charts_preview() -> void:
	if _charts_body_vb == null:
		return
	for c in _charts_body_vb.get_children():
		c.queue_free()

	var hdr_hb: HBoxContainer = HBoxContainer.new()
	hdr_hb.add_theme_constant_override("separation", 8)
	var ttl: Label = ThemeBuilder.make_label("BATCH A — PREVIEW GRAFIK BA (Resize jendela untuk uji anti-tabrak busur & anti-potong label)", 15, Color("#FAD4A6"), false)
	ttl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hdr_hb.add_child(ttl)
	for sopt in [["surplus", "Surplus"], ["defisit", "Defisit"], ["mixed", "Campuran 10 Pos"]]:
		var sb: Button = Button.new()
		sb.text = str(sopt[1])
		ThemeBuilder.style_button(sb, "gold" if _charts_scenario == str(sopt[0]) else "secondary", true)
		sb.pressed.connect(func():
			_charts_scenario = str(sopt[0])
			_charts_extreme_gauges = (_charts_scenario == "defisit")
			_rebuild_charts_preview()
		)
		hdr_hb.add_child(sb)
	_charts_body_vb.add_child(hdr_hb)

	# 1. 4 Gauge Cards (Testing longest text strings like +100%, 100/100, RUGI, BEP)
	var g_hb: HBoxContainer = HBoxContainer.new()
	g_hb.add_theme_constant_override("separation", 10)
	var g_specs: Array = [
		[100.0, "RUGI" if _charts_extreme_gauges else "+100%", Color("#ef6461") if _charts_extreme_gauges else Color("#45d19e"), "LABA / RUGI", "-Rp420 Ribu" if _charts_extreme_gauges else "+Rp1,45 Juta"],
		[100.0 if not _charts_extreme_gauges else 48.0, "BEP" if not _charts_extreme_gauges else "48%", Color("#45d19e") if not _charts_extreme_gauges else Color("#ffd166"), "TITIK IMPAS (BEP)", "42 / 36 porsi" if not _charts_extreme_gauges else "17 / 36 porsi"],
		[100.0 if not _charts_extreme_gauges else 24.0, "100%" if not _charts_extreme_gauges else "24%", Color("#45d19e") if not _charts_extreme_gauges else Color("#f4a261"), "SALDO KAS AKHIR", "Rp5,40 Juta" if not _charts_extreme_gauges else "Rp1,20 Juta"],
		[100.0 if not _charts_extreme_gauges else 54.0, "100/100" if not _charts_extreme_gauges else "54/100", Color("#45d19e") if not _charts_extreme_gauges else Color("#ef6461"), "KEPUASAN TAMU", "100%" if not _charts_extreme_gauges else "54%"],
	]
	for gs in g_specs:
		var card: PanelContainer = ThemeBuilder.make_card(Color("#2B1C13"), Color(0.85, 0.64, 0.25, 0.55), 11, 2, 11)
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var vb: VBoxContainer = VBoxContainer.new()
		vb.add_theme_constant_override("separation", 3)
		vb.add_child(BaCharts.make_arc_gauge(float(gs[0]), str(gs[1]), gs[2] as Color, Vector2(150, 90)))
		var rl: Label = ThemeBuilder.make_mono_label(str(gs[4]), 15, gs[2] as Color, 700, true)
		rl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		vb.add_child(rl)
		var tl: Label = ThemeBuilder.make_bold_label(str(gs[3]), 12, ThemeBuilder.TEXT_LIGHT, true)
		tl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		vb.add_child(tl)
		card.add_child(vb)
		g_hb.add_child(card)
	_charts_body_vb.add_child(g_hb)

	# 2. Waterfall + Top 6 Menu side-by-side (matching ReportScreen proportions!)
	var wf_steps: Array = []
	if _charts_scenario == "defisit":
		wf_steps = [
			{"label": "Omzet", "val": 620000, "type": "pos"},
			{"label": "Belanja", "val": -380000, "type": "neg"},
			{"label": "Gaji Staf", "val": -240000, "type": "neg"},
			{"label": "OpEx/Sewa", "val": -270000, "type": "neg"},
			{"label": "Pungli", "val": -150000, "type": "danger"},
			{"label": "Selisih Kas", "val": -420000, "type": "total"},
		]
	elif _charts_scenario == "mixed":
		wf_steps = [
			{"label": "Omzet", "val": 1480000, "type": "pos"},
			{"label": "Bonus/VIP", "val": 220000, "type": "pos"},
			{"label": "Laba Cbg", "val": 310000, "type": "pos"},
			{"label": "Pinjaman", "val": 500000, "type": "pos"},
			{"label": "Belanja", "val": -420000, "type": "neg"},
			{"label": "Furnitur", "val": -350000, "type": "neg"},
			{"label": "Marketing", "val": -150000, "type": "neg"},
			{"label": "Gaji Staf", "val": -280000, "type": "neg"},
			{"label": "OpEx/Sewa", "val": -290000, "type": "neg"},
			{"label": "Selisih Kas", "val": 1020000, "type": "total"},
		]
	else:
		wf_steps = [
			{"label": "Omzet", "val": 1650000, "type": "pos"},
			{"label": "Tips/VIP", "val": 240000, "type": "pos"},
			{"label": "Modal Bahan", "val": -480000, "type": "neg"},
			{"label": "Gaji Staf", "val": -220000, "type": "neg"},
			{"label": "Operasional", "val": -190000, "type": "neg"},
			{"label": "Selisih Kas", "val": 1000000, "type": "total"},
		]

	var wf_meta: Dictionary = BaCharts.compute_waterfall_layout(wf_steps)
	var sample_ledger: Dictionary = {"menu_stats": {}}
	var rev_seed: int = 520000
	for mi in range(mini(6, GameData.MENUS.size())):
		var m: Dictionary = GameData.MENUS[mi] as Dictionary
		var mid: String = str(m["id"])
		sample_ledger["menu_stats"][mid] = {
			"id": mid,
			"name": str(m["name"]),
			"sold": 26 - mi * 3,
			"revenue": rev_seed - mi * 68000,
			"cogs": int(round(float(rev_seed - mi * 68000) * 0.36)),
		}

	var charts_hb: HBoxContainer = HBoxContainer.new()
	charts_hb.add_theme_constant_override("separation", 12)

	var wf_c: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.BRASS, 12)
	wf_c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var wf_vb: VBoxContainer = VBoxContainer.new()
	wf_vb.add_theme_constant_override("separation", 6)
	var wf_hdr: HBoxContainer = HBoxContainer.new()
	wf_hdr.add_child(PixelAtlas.make_icon_label_row("coin", "Waterfall Arus Kas (%s)" % _charts_scenario.to_upper(), 13, ThemeBuilder.GOLD_BRIGHT, 16))
	var wf_sp: Control = Control.new()
	wf_sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	wf_hdr.add_child(wf_sp)
	wf_hdr.add_child(ThemeBuilder.make_badge("BALANCE OK" if bool(wf_meta["balanced"]) else "UNBALANCED", ThemeBuilder.JADE if bool(wf_meta["balanced"]) else ThemeBuilder.DANGER, ThemeBuilder.BG_CREAM))
	wf_vb.add_child(wf_hdr)
	wf_vb.add_child(BaCharts.make_waterfall_chart(wf_steps, Vector2(0, 248)))
	wf_c.add_child(wf_vb)
	charts_hb.add_child(wf_c)

	var mb_c: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.JADE_GLOW, 12)
	mb_c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var mb_vb: VBoxContainer = VBoxContainer.new()
	mb_vb.add_theme_constant_override("separation", 6)
	mb_vb.add_child(PixelAtlas.make_icon_label_row("coffee", "Top 6 Menu — Label Utuh Tanpa Terpotong (Hover untuk Detail)", 13, Color("#52B788"), 16))
	mb_vb.add_child(BaCharts.make_menu_bar_chart(sample_ledger, Vector2(0, 248)))
	mb_c.add_child(mb_vb)
	charts_hb.add_child(mb_c)

	_charts_body_vb.add_child(charts_hb)

func _launch_opening_cutscene(script_key: String, day_num: int, mode_str: String) -> void:
	GameState.init_new_game(mode_str)
	GameState.day = day_num
	GameState.phase = "story"
	_menu_root.visible = false
	_story_screen.visible = true
	_back_bar.visible = true
	_story_screen.show_named_cutscene(script_key)

func _launch_post_minigame(mg_id: String, won: bool, extra: Dictionary = {}) -> void:
	GameState.init_new_game("sandbox" if mg_id.begins_with("endless_") else "story")
	if mg_id.begins_with("day") and mg_id.length() >= 4:
		GameState.day = int(mg_id.substr(3, 1))
	GameState.phase = "story"
	_menu_root.visible = false
	_story_screen.visible = true
	_back_bar.visible = true
	_story_screen.show_post_minigame_cutscene(mg_id, won, "", true, extra)

func _launch_minigame_direct(mg_id: String) -> void:
	if _minigame_overlay == null:
		return
	GameState.init_new_game("sandbox" if mg_id.begins_with("endless_") else "story")
	if mg_id == "day7_duel":
		GameState.day = 7
		GameState.history = [
			{"day": 1, "revenue": 1100000, "hpp": 400000, "net": 450000},
			{"day": 2, "revenue": 1250000, "hpp": 440000, "net": 520000},
		]
	elif mg_id.begins_with("day") and mg_id.length() >= 4:
		GameState.day = int(mg_id.substr(3, 1))
	GameState.phase = "minigame"
	_menu_root.visible = false
	_story_screen.visible = false
	_back_bar.visible = true
	_minigame_overlay.launch(mg_id)

func _return_to_launcher(msg: String) -> void:
	_story_screen.visible = false
	if _charts_preview != null:
		_charts_preview.visible = false
	if _minigame_overlay != null:
		_minigame_overlay.visible = false
	_back_bar.visible = false
	_menu_root.visible = true
	_status_lbl.text = "%s (Percaya=%d | Data=%d | Jurnal=%d)" % [msg, GameState.percaya, GameState.data_score, GameState.journal_entries.size()]
	SoundFX.play_track("title")
