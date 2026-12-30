class_name OpsScreen
extends Control
## KOHPITIAM — Modular Operational Shift Screen (KopitiamWorld + Fokus Seduh Track + Live Table/Stock Indicators)

signal day_completed
signal hud_refresh_requested
signal tutorial_replay_requested

var world: KopitiamWorld
var _clock_lbl: Label
var _status_lbl: Label
var _boost_btn: Button
var _boost_bar: ProgressBar
var _pause_btn: Button
var _speed_btns: Dictionary = {}
var _stats_lbl: Label
var _live_stat_vals: Dictionary = {}
var _stock_vb: VBoxContainer
var _log_lbl: Label
var _logs: Array = []
var _stock_rows: Dictionary = {} # iid -> { bar: ProgressBar, lbl: Label }

func _ready() -> void:
	_build_ui()

func _unhandled_input(event: InputEvent) -> void:
	if not visible:
		return
	if event is InputEventKey and (event as InputEventKey).pressed and not (event as InputEventKey).echo:
		if (event as InputEventKey).keycode == KEY_SPACE:
			world.trigger_fokus_seduh()
			get_viewport().set_input_as_handled()

func start_shift() -> void:
	_logs.clear()
	_log_lbl.text = ""
	_pause_btn.text = "Jeda"
	_pause_btn.icon = PixelAtlas.get_icon("pause")
	world.start_ops()
	_refresh_speed_buttons()

func _refresh_speed_buttons() -> void:
	var cur: int = int(round(world.sim_speed)) if world != null else 1
	for spd_k in _speed_btns.keys():
		var b: Button = _speed_btns[spd_k] as Button
		if b != null:
			ThemeBuilder.style_button(b, "gold" if int(spd_k) == cur else "secondary")

func _build_ui() -> void:
	var hb: HBoxContainer = HBoxContainer.new()
	hb.set_anchors_preset(Control.PRESET_FULL_RECT)
	hb.add_theme_constant_override("separation", 12)
	add_child(hb)

	# Left: Controls + KopitiamWorld Canvas
	var left_vb: VBoxContainer = VBoxContainer.new()
	left_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_vb.size_flags_stretch_ratio = 2.6
	left_vb.add_theme_constant_override("separation", 8)
	hb.add_child(left_vb)

	var top_bar: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_PANEL, ThemeBuilder.WOOD_BEVEL, 8)
	var tb_hb: HBoxContainer = HBoxContainer.new()
	tb_hb.add_theme_constant_override("separation", 8)
	var clock_hb: HBoxContainer = HBoxContainer.new()
	clock_hb.add_theme_constant_override("separation", 6)
	TutorialScripts.tag_target(clock_hb, "ops-clock")
	_clock_lbl = ThemeBuilder.make_mono_label("06:30", 20, ThemeBuilder.GOLD_BRIGHT)
	_status_lbl = ThemeBuilder.make_label("BUKA", 12, Color("#52B788"), false)
	clock_hb.add_child(_clock_lbl)
	clock_hb.add_child(_status_lbl)
	tb_hb.add_child(clock_hb)

	# Fokus Seduh Button + Visual Cooldown/Active Progress Track
	var boost_vb: VBoxContainer = VBoxContainer.new()
	boost_vb.add_theme_constant_override("separation", 2)
	TutorialScripts.tag_target(boost_vb, "ops-boost-btn")
	_boost_btn = Button.new()
	_boost_btn.text = "Fokus Seduh: SIAP [SPASI]"
	_boost_btn.icon = PixelAtlas.get_icon("bolt")
	ThemeBuilder.style_button(_boost_btn, "gold")
	_boost_btn.pressed.connect(func(): world.trigger_fokus_seduh())
	boost_vb.add_child(_boost_btn)

	_boost_bar = ProgressBar.new()
	_boost_bar.min_value = 0.0
	_boost_bar.max_value = 100.0
	_boost_bar.value = 100.0
	_boost_bar.show_percentage = false
	_boost_bar.custom_minimum_size = Vector2(180, 6)
	boost_vb.add_child(_boost_bar)
	tb_hb.add_child(boost_vb)

	var sp: Control = Control.new()
	sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	tb_hb.add_child(sp)

	var spd_hb: HBoxContainer = HBoxContainer.new()
	spd_hb.add_theme_constant_override("separation", 4)
	TutorialScripts.tag_target(spd_hb, "ops-speed-controls")
	for spd in [1, 2, 3]:
		var sb: Button = Button.new()
		sb.text = "%dx" % spd
		ThemeBuilder.style_button(sb, "gold" if spd == 1 else "secondary")
		sb.pressed.connect(func():
			SoundFX.click()
			world.sim_speed = float(spd)
			_refresh_speed_buttons()
		)
		_speed_btns[spd] = sb
		spd_hb.add_child(sb)

	_pause_btn = Button.new()
	_pause_btn.text = "Jeda"
	_pause_btn.icon = PixelAtlas.get_icon("pause")
	ThemeBuilder.style_button(_pause_btn, "secondary")
	_pause_btn.pressed.connect(func():
		if world.is_paused_by("manual"):
			world.release_pause("manual")
		else:
			world.acquire_pause("manual")
		var is_p: bool = world.is_paused_by("manual")
		_pause_btn.text = "Lanjut" if is_p else "Jeda"
		_pause_btn.icon = PixelAtlas.get_icon("play" if is_p else "pause")
	)
	spd_hb.add_child(_pause_btn)

	var skip_b: Button = Button.new()
	skip_b.text = "Tutup"
	skip_b.icon = PixelAtlas.get_icon("fast_forward")
	ThemeBuilder.style_button(skip_b, "primary")
	skip_b.pressed.connect(func():
		SoundFX.click()
		world.skip_to_close()
	)
	spd_hb.add_child(skip_b)
	tb_hb.add_child(spd_hb)

	var tut_b: Button = Button.new()
	tut_b.text = "? Panduan"
	ThemeBuilder.style_button(tut_b, "secondary")
	tut_b.pressed.connect(func():
		SoundFX.click()
		tutorial_replay_requested.emit()
	)
	tb_hb.add_child(tut_b)

	top_bar.add_child(tb_hb)
	left_vb.add_child(top_bar)

	var world_card: PanelContainer = ThemeBuilder.make_card(Color("#1C120D"), ThemeBuilder.WOOD_FRAME, 4, 4, 7)
	world_card.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var world_vb: VBoxContainer = VBoxContainer.new()
	world_vb.add_theme_constant_override("separation", 0)
	world = KopitiamWorld.new()
	TutorialScripts.tag_target(world, "kopitiam-canvas")
	world.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	world.size_flags_vertical = Control.SIZE_EXPAND_FILL
	world.stats_updated.connect(_on_stats_updated)
	world.log_emitted.connect(_on_log_emitted)
	world.day_finished.connect(func(): day_completed.emit())
	world_vb.add_child(world)

	# Warm Cream Tip Bar (exact match with css/ops.css .ops-tip-bar!)
	var tip_bar: PanelContainer = PanelContainer.new()
	var tip_sb: StyleBoxFlat = StyleBoxFlat.new()
	tip_sb.bg_color = ThemeBuilder.BG_CREAM
	tip_sb.border_color = ThemeBuilder.WOOD_FRAME
	tip_sb.border_width_top = 3
	tip_sb.content_margin_left = 12
	tip_sb.content_margin_right = 12
	tip_sb.content_margin_top = 6
	tip_sb.content_margin_bottom = 6
	tip_bar.add_theme_stylebox_override("panel", tip_sb)
	tip_bar.add_child(PixelAtlas.make_icon_label_row(
		"bulb",
		"Klik pelanggan antre / tekan SPASI untuk Fokus Seduh • Klik koin meja untuk tips • Elus Mochi • Tekan TAB untuk Dashboard BA.",
		12, ThemeBuilder.TEXT_DARK, 14, true
	))
	world_vb.add_child(tip_bar)
	world_card.add_child(world_vb)
	left_vb.add_child(world_card)

	# Right: Live Sidebar (exact 3-panel Web .ops-sidebar)
	var side_vb: VBoxContainer = VBoxContainer.new()
	side_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	side_vb.size_flags_stretch_ratio = 1.0
	side_vb.custom_minimum_size = Vector2(305, 0)
	side_vb.add_theme_constant_override("separation", 10)
	hb.add_child(side_vb)

	var c1: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_PANEL, ThemeBuilder.WOOD_BEVEL, 11)
	var v1: VBoxContainer = VBoxContainer.new()
	v1.add_theme_constant_override("separation", 7)
	v1.add_child(PixelAtlas.make_icon_label_row("chart", "Ringkasan Live", 13, ThemeBuilder.GOLD_BRIGHT, 16))
	v1.add_child(HSeparator.new())

	# 2x3 Live Stat Grid (matches Web .live-grid / .live-stat)
	var live_grid: GridContainer = GridContainer.new()
	live_grid.columns = 2
	live_grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	live_grid.add_theme_constant_override("h_separation", 7)
	live_grid.add_theme_constant_override("v_separation", 7)
	var stat_specs: Array = [
		["omzet", "Omzet Hari Ini", "Rp0", ThemeBuilder.GOLD_BRIGHT],
		["served", "Terlayani", "0", ThemeBuilder.STATUS_GOOD],
		["lost", "Gagal / Batal", "0", ThemeBuilder.STATUS_DANGER],
		["sat", "Kepuasan", "100%", ThemeBuilder.STATUS_GOOD],
		["tables", "Meja Terisi", "0 / 4", ThemeBuilder.TEXT_LIGHT],
		["illegal", "Biaya Siluman", "Rp0", ThemeBuilder.STATUS_DANGER],
	]
	for sp_item in stat_specs:
		var sid: String = str(sp_item[0])
		var scard: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, Color("#4E3220"), 7, 1, 6)
		scard.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var svb: VBoxContainer = VBoxContainer.new()
		svb.add_theme_constant_override("separation", 1)
		svb.add_child(ThemeBuilder.make_label(str(sp_item[1]), 11, ThemeBuilder.TEXT_MUTED, false))
		var v_lbl: Label = ThemeBuilder.make_mono_label(str(sp_item[2]), 13, sp_item[3] as Color)
		svb.add_child(v_lbl)
		scard.add_child(svb)
		live_grid.add_child(scard)
		_live_stat_vals[sid] = v_lbl
	v1.add_child(live_grid)

	_stats_lbl = ThemeBuilder.make_mono_label("", 10, ThemeBuilder.TEXT_MUTED, 600, true)
	v1.add_child(_stats_lbl)
	c1.add_child(v1)
	side_vb.add_child(c1)

	var c2: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.WOOD_BEVEL, 10)
	var v2: VBoxContainer = VBoxContainer.new()
	v2.add_theme_constant_override("separation", 4)
	v2.add_child(PixelAtlas.make_icon_label_row("box", "STOK RANTAI PASOK (LIVE)", 13, ThemeBuilder.GOLD_BRIGHT, 16))
	_stock_vb = VBoxContainer.new()
	_stock_vb.add_theme_constant_override("separation", 4)
	for ing in GameData.INGREDIENTS:
		var iid: String = str(ing["id"])
		var rhb: HBoxContainer = HBoxContainer.new()
		rhb.add_theme_constant_override("separation", 6)
		rhb.add_child(PixelAtlas.make_icon_rect("ing_" + iid, 18))
		var nm: Label = ThemeBuilder.make_label(str(ing["name"]).split(" ")[0], 11, ThemeBuilder.TEXT_LIGHT, false)
		nm.custom_minimum_size = Vector2(54, 0)
		rhb.add_child(nm)
		var sb2: ProgressBar = ProgressBar.new()
		sb2.min_value = 0.0
		sb2.max_value = 25.0
		sb2.show_percentage = false
		sb2.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		sb2.custom_minimum_size = Vector2(56, 8)
		rhb.add_child(sb2)
		var ql: Label = ThemeBuilder.make_mono_label("0", 11, Color("#52B788"))
		ql.custom_minimum_size = Vector2(36, 0)
		ql.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		rhb.add_child(ql)
		_stock_vb.add_child(rhb)
		_stock_rows[iid] = {"bar": sb2, "lbl": ql}
	v2.add_child(_stock_vb)
	c2.add_child(v2)
	side_vb.add_child(c2)

	var c3: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.WOOD_BEVEL, 10)
	c3.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var v3: VBoxContainer = VBoxContainer.new()
	v3.add_child(PixelAtlas.make_icon_label_row("scroll", "LOG OPERASIONAL", 13, ThemeBuilder.GOLD_BRIGHT, 16))
	var sc: ScrollContainer = ScrollContainer.new()
	sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_log_lbl = ThemeBuilder.make_label("", 11, ThemeBuilder.TEXT_LIGHT, true)
	_log_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sc.add_child(_log_lbl)
	v3.add_child(sc)
	c3.add_child(v3)
	side_vb.add_child(c3)

func _on_stats_updated(clock_str: String, is_open: bool, boost_info: Dictionary) -> void:
	_clock_lbl.text = clock_str
	_status_lbl.text = "BUKA" if is_open else "TUTUP (Menyelesaikan tamu)"
	_status_lbl.add_theme_color_override("font_color", Color("#52B788") if is_open else Color("#F2A65A"))

	var act: float = float(boost_info.get("active", 0.0))
	var cd: float = float(boost_info.get("cooldown", 0.0))
	var ratio: float = clampf(float(boost_info.get("ratio", 1.0)), 0.0, 1.0)
	_boost_bar.value = ratio * 100.0
	var b_fill: StyleBoxFlat = StyleBoxFlat.new()
	b_fill.set_corner_radius_all(3)
	if act > 0.0:
		_boost_btn.text = "FOKUS AKTIF (%.1fs)" % act
		_boost_btn.icon = PixelAtlas.get_icon("fire")
		_boost_btn.disabled = false
		b_fill.bg_color = Color("#FFE066")
	elif cd > 0.0:
		_boost_btn.text = "Isi Ulang %.0fs" % ceil(cd)
		_boost_btn.icon = PixelAtlas.get_icon("hourglass")
		_boost_btn.disabled = true
		b_fill.bg_color = Color("#8CB8DE")
	else:
		_boost_btn.text = "Fokus Seduh: SIAP [SPASI]"
		_boost_btn.icon = PixelAtlas.get_icon("bolt")
		_boost_btn.disabled = false
		b_fill.bg_color = Color("#52B788")
	_boost_bar.add_theme_stylebox_override("fill", b_fill)

	var l: Dictionary = GameState.daily_ledger
	var sat: int = GameState.compute_satisfaction_index(l)
	var combo: int = int(boost_info.get("combo", 0))
	var vlabel: String = str(boost_info.get("viral_label", ""))
	var viral_str: String = (" | [LIVE] %s" % (vlabel if not vlabel.is_empty() else "VIRAL LIVE!")) if bool(boost_info.get("viral", false)) else ""
	var occ_t: int = int(boost_info.get("occupied_tables", 0))
	var max_t: int = int(boost_info.get("max_tables", GameState.get_table_capacity()))
	var queue_cnt: int = 0
	if world != null:
		for c in world.customers:
			var cst: String = str(c.get("state", ""))
			if cst == "queue" or cst == "waiting_takeout":
				queue_cnt += 1
	var rev_now: int = int(l.get("revenue", 0))
	var tips_now: int = int(l.get("tips", 0))
	var served_now: int = int(l.get("served_count", 0))
	var lost_now: int = int(l.get("lost_count", 0)) + int(l.get("angry_count", 0))
	var ill_now: int = int(l.get("illegal_surcharges", 0))
	if _live_stat_vals.has("omzet"):
		(_live_stat_vals["omzet"] as Label).text = GameState.format_short_rp(rev_now)
	if _live_stat_vals.has("served"):
		(_live_stat_vals["served"] as Label).text = str(served_now)
	if _live_stat_vals.has("lost"):
		(_live_stat_vals["lost"] as Label).text = str(lost_now)
	if _live_stat_vals.has("sat"):
		var sl: Label = _live_stat_vals["sat"] as Label
		sl.text = "%d%%" % sat
		sl.add_theme_color_override("font_color", ThemeBuilder.STATUS_GOOD if sat >= 75 else (ThemeBuilder.GOLD_BRIGHT if sat >= 55 else ThemeBuilder.STATUS_DANGER))
	if _live_stat_vals.has("tables"):
		(_live_stat_vals["tables"] as Label).text = "%d / %d" % [occ_t, max_t]
	if _live_stat_vals.has("illegal"):
		(_live_stat_vals["illegal"] as Label).text = GameState.format_short_rp(ill_now)

	_stats_lbl.text = "Tips: +%s • Antrean: %d • Combo: %dx • Meja Terisi: %d/%d%s" % [
		GameState.format_short_rp(tips_now),
		queue_cnt,
		combo,
		occ_t,
		max_t,
		viral_str,
	]

	# Update live stock bars with critical low-stock warning colors
	for iid in _stock_rows.keys():
		var row: Dictionary = _stock_rows[iid]
		var qty: float = float(GameState.stock.get(iid, 0.0))
		var sb2: ProgressBar = row["bar"] as ProgressBar
		var ql: Label = row["lbl"] as Label
		sb2.value = minf(25.0, qty)
		var scol: Color = Color("#FF6B6B") if qty <= 4.0 else (Color("#FFD166") if qty <= 8.0 else Color("#52B788"))
		var fsb: StyleBoxFlat = StyleBoxFlat.new()
		fsb.bg_color = scol
		fsb.set_corner_radius_all(3)
		sb2.add_theme_stylebox_override("fill", fsb)
		ql.text = ("!%.0f" % qty) if qty <= 4.0 else ("%.0f" % qty)
		ql.add_theme_color_override("font_color", scol)

	hud_refresh_requested.emit()

func _on_log_emitted(msg: String) -> void:
	_logs.push_front("[%s] %s" % [_clock_lbl.text, msg])
	if _logs.size() > 30:
		_logs.pop_back()
	_log_lbl.text = "\n".join(_logs)
