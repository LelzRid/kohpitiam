class_name DashboardModal
extends ColorRect
## KOHPITIAM — Visual-First Steam-Grade Business Analyst Tablet (TAB)
## 1:1 Parity with kohpitiam/js/ui/dashboard.js:
## - 3 Core Speedometer Arc Gauges (Laba & Margin, BEP, Solvabilitas Kas)
## - Collapsible "Analisis Lengkap" (defaults collapsed on Day 1, open on Day > 1)
## - 6 Live Telemetry Chips + 4 Sub-Tabs:
##   1. Grafik Utama (Smooth Area Chart + Cost Donut Chart)
##   2. Rival & Simulasi (Duel Harga vs Bryan + Interactive What-If Multi-Day Line Chart)
##   3. Laba Rugi & Menu (Reconciled P&L Waterfall + 4-Quadrant BCG Matrix + Visual Menu Cards)
##   4. Gudang & Pasar (Ingredient Tank Gauges + Live Price Delta + 8-Day Mini Sparklines)

signal closed
signal tutorial_replay_requested

var _modal_holder: MarginContainer
var _content_vb: VBoxContainer
var _active_sub_tab: String = "exec"
var _advanced_open: bool = false
var _advanced_user_toggled: bool = false
var _whatif_price: float = 0.0
var _whatif_staff: int = 0
var _whatif_branches: int = 0
var _whatif_chart_host: VBoxContainer = null
var _whatif_pills_hb: HFlowContainer = null
var _whatif_price_lbl: Label = null
var _whatif_staff_lbl: Label = null
var _whatif_branch_lbl: Label = null

func _ready() -> void:
	color = Color(0.08, 0.05, 0.04, 0.84)
	set_anchors_preset(Control.PRESET_FULL_RECT)
	visible = false
	_build_shell()

func open_modal() -> void:
	SoundFX.set_modal_muffle("dashboard", true)
	if not _advanced_user_toggled:
		_advanced_open = GameState.day > 1
	refresh()
	ThemeBuilder.animate_modal_open(self, _modal_holder)

func close_modal() -> void:
	if visible:
		SoundFX.set_modal_muffle("dashboard", false)
		closed.emit()
		ThemeBuilder.animate_modal_close(self, _modal_holder)

func set_sub_tab(tab_id: String) -> void:
	_active_sub_tab = tab_id
	_advanced_open = true
	_advanced_user_toggled = true
	refresh()
	ThemeBuilder.animate_tab_swap(_content_vb)

func _build_shell() -> void:
	_modal_holder = MarginContainer.new()
	_modal_holder.set_anchors_preset(Control.PRESET_FULL_RECT)
	_modal_holder.add_theme_constant_override("margin_left", 40)
	_modal_holder.add_theme_constant_override("margin_right", 40)
	_modal_holder.add_theme_constant_override("margin_top", 18)
	_modal_holder.add_theme_constant_override("margin_bottom", 18)
	add_child(_modal_holder)

	var panel: PanelContainer = ThemeBuilder.make_modal_panel(18, ThemeBuilder.WOOD_HI)
	_modal_holder.add_child(panel)

	var root_vb: VBoxContainer = VBoxContainer.new()
	root_vb.add_theme_constant_override("separation", 10)
	panel.add_child(root_vb)

	var hdr: HBoxContainer = HBoxContainer.new()
	hdr.add_theme_constant_override("separation", 10)
	var h_left: VBoxContainer = VBoxContainer.new()
	h_left.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h_left.add_theme_constant_override("separation", 4)
	var b_wrap: HBoxContainer = HBoxContainer.new()
	b_wrap.add_child(ThemeBuilder.make_pixel_badge("PUSAT ANALISIS BISNIS", ThemeBuilder.JADE, ThemeBuilder.BG_CREAM, 8))
	h_left.add_child(b_wrap)
	h_left.add_child(PixelAtlas.make_icon_label_row("chart", "Dashboard Analitik Kedai Hok Seng", 17, ThemeBuilder.GOLD_BRIGHT, 18, true))
	hdr.add_child(h_left)

	var tut_b: Button = Button.new()
	tut_b.text = "? Panduan"
	ThemeBuilder.style_button(tut_b, "secondary", true)
	tut_b.pressed.connect(func():
		SoundFX.play_click()
		tutorial_replay_requested.emit()
	)
	hdr.add_child(tut_b)

	var close_b: Button = Button.new()
	close_b.text = "Tutup [TAB]"
	ThemeBuilder.style_button(close_b, "secondary", true)
	close_b.pressed.connect(func():
		SoundFX.play_click()
		close_modal()
	)
	hdr.add_child(close_b)
	root_vb.add_child(hdr)
	root_vb.add_child(HSeparator.new())

	var sc: ScrollContainer = ScrollContainer.new()
	sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_content_vb = VBoxContainer.new()
	_content_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_content_vb.add_theme_constant_override("separation", 12)
	sc.add_child(_content_vb)
	root_vb.add_child(sc)

func refresh() -> void:
	if _content_vb == null:
		return
	for c in _content_vb.get_children():
		c.queue_free()
	_whatif_chart_host = null
	_whatif_pills_hb = null

	var cum: Dictionary = GameState.get_cumulative_analytics()
	var bep: Dictionary = GameState.calculate_bep()
	var ledger: Dictionary = GameState.daily_ledger if not GameState.daily_ledger.is_empty() else (GameState.history[-1] if GameState.history.size() > 0 else {})
	var cash_target: int = BalanceConfig.get_cash_gauge_target(GameState.mode)
	var cash_gauge_pct: int = clampi(int(round((float(GameState.kas) / float(maxi(1, cash_target))) * 100.0)), 0, 100)
	var today_served: int = int(ledger.get("served_count", 0))
	var bep_units: int = maxi(1, int(bep.get("bep_units", 1)))
	var bep_pct: int = mini(100, int(round((float(today_served) / float(bep_units)) * 100.0)))
	var sat_score: int = int(ledger.get("satisfaction_score", 78))
	var sat_icon_id: String = "star" if sat_score >= 85 else ("heart" if sat_score >= 70 else ("warning" if sat_score >= 50 else "anger"))
	var low_count: int = 0
	for ing in GameData.INGREDIENTS:
		if float(GameState.stock.get(str(ing["id"]), 0.0)) <= 6.0:
			low_count += 1
	var daily_opex: int = GameData.DAILY_BASE_OPEX + int(bep.get("furniture_upkeep", 0))
	var net_profit: int = int(cum.get("net_profit", 0))
	var avg_gm: int = int(cum.get("avg_gross_margin", 0))
	var avg_hpp: int = int(cum.get("avg_hpp_ratio", 0))
	var labor_ratio: int = int(cum.get("labor_cost_ratio", 0))
	var total_illegal: int = int(cum.get("total_illegal", 0))

	# 1. Core heading
	_content_vb.add_child(ThemeBuilder.make_label("4 Angka Inti Kedai — Hari %d" % GameState.day, 14, ThemeBuilder.GOLD_BRIGHT, false))

	# 2. Core 4 Speedometer Arc Gauges Grid (Laba, BEP, Kas, Kepuasan — anti-overlap arc text!)
	var g_hb: HBoxContainer = HBoxContainer.new()
	g_hb.add_theme_constant_override("separation", 10)

	var gm_col: Color = Color("#45d19e") if avg_gm >= 60 else (Color("#ffd166") if avg_gm >= 45 else Color("#ef6461"))
	var g_laba_card: PanelContainer = _make_gauge_card(
		float(avg_gm),
		"%d%%" % avg_gm,
		gm_col,
		("%s%s" % ["+" if net_profit >= 0 else "", GameState.format_short_rp(net_profit)]),
		Color("#5be3b3") if net_profit >= 0 else Color("#ff8585"),
		"LABA & MARGIN",
		"uang masuk dikurangi semua biaya",
		"Margin %d%%  •  HPP %d%%" % [avg_gm, avg_hpp],
		BaGlossary.get_tooltip_text("margin_kontribusi"),
		"chart"
	)
	TutorialScripts.tag_target(g_laba_card, "dash-laba")
	g_hb.add_child(g_laba_card)

	var bep_col: Color = Color("#45d19e") if bep_pct >= 100 else (Color("#ffd166") if bep_pct >= 60 else Color("#f4a261"))
	var g_bep_card: PanelContainer = _make_gauge_card(
		float(bep_pct),
		"BEP" if bep_pct >= 100 else "%d%%" % bep_pct,
		bep_col,
		"%d / %d porsi" % [today_served, bep_units],
		bep_col,
		"TITIK IMPAS (BEP)",
		"minimal porsi biar modal balik",
		"Sudah Lampaui BEP" if bep_pct >= 100 else "%d%% menuju impas (Biaya %s/hr)" % [bep_pct, GameState.format_short_rp(int(bep.get("fixed_daily_cost", 0)))],
		BaGlossary.get_tooltip_text("bep"),
		"ledger"
	)
	TutorialScripts.tag_target(g_bep_card, "dash-bep")
	g_hb.add_child(g_bep_card)

	var kas_col: Color = Color("#45d19e") if cash_gauge_pct >= 100 else Color("#ffd166")
	var kas_sub: String = ("Target %s" % GameState.format_short_rp(cash_target)) if GameState.mode == "story" else ("Target %s  •  %d Cabang" % [GameState.format_short_rp(cash_target), 1 + GameState.branches.size()])
	var g_kas_card: PanelContainer = _make_gauge_card(
		float(cash_gauge_pct),
		"%d%%" % cash_gauge_pct,
		kas_col,
		GameState.format_short_rp(GameState.kas),
		kas_col,
		"SALDO KAS",
		"uang tunai siap dipakai besok",
		kas_sub,
		BaGlossary.get_tooltip_text("solvabilitas"),
		"building"
	)
	TutorialScripts.tag_target(g_kas_card, "dash-kas")
	g_hb.add_child(g_kas_card)

	var sat_col: Color = Color("#45d19e") if sat_score >= 80 else (Color("#ffd166") if sat_score >= 60 else Color("#ef6461"))
	var g_sat_card: PanelContainer = _make_gauge_card(
		float(sat_score),
		"%d/100" % sat_score,
		sat_col,
		"%d%%" % sat_score,
		sat_col,
		"KEPUASAN TAMU",
		"rasa, kecepatan saji & nyaman",
		"Rasa %d • Cepat %d • Nyaman %d" % [int(ledger.get("taste_score", 78)), int(ledger.get("speed_score", 78)), int(ledger.get("comfort_score", 78))],
		"Skor Kepuasan = Rasa 40% + Kecepatan Saji 30% + Kenyamanan 30%",
		sat_icon_id
	)
	TutorialScripts.tag_target(g_sat_card, "dash-sat")
	g_hb.add_child(g_sat_card)
	_content_vb.add_child(g_hb)

	# 3. Collapsible "Analisis Lengkap" section
	var adv_card: PanelContainer = ThemeBuilder.make_card(Color("#211610"), ThemeBuilder.WOOD_BEVEL, 12)
	var adv_vb: VBoxContainer = VBoxContainer.new()
	adv_vb.add_theme_constant_override("separation", 10)

	var toggle_hb: HBoxContainer = HBoxContainer.new()
	TutorialScripts.tag_target(toggle_hb, "dash-advanced")
	toggle_hb.add_theme_constant_override("separation", 10)
	var toggle_btn: Button = Button.new()
	toggle_btn.text = "%s Analisis Lengkap (Grafik, Kepuasan, Rival & Gudang)" % ("[-]" if _advanced_open else "[+]")
	toggle_btn.icon = PixelAtlas.get_icon("chart")
	toggle_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	toggle_btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
	ThemeBuilder.style_button(toggle_btn, "secondary")
	toggle_btn.pressed.connect(func():
		SoundFX.play_click()
		_advanced_open = not _advanced_open
		_advanced_user_toggled = true
		refresh()
	)
	toggle_hb.add_child(toggle_btn)
	toggle_hb.add_child(ThemeBuilder.make_badge(
		"TERBUKA" if _advanced_open else "KLIK BUKA",
		ThemeBuilder.JADE if _advanced_open else ThemeBuilder.WOOD_BEVEL,
		ThemeBuilder.BG_CREAM
	))
	adv_vb.add_child(toggle_hb)

	if _advanced_open:
		# Telemetry chip strip
		var chip_flow: HFlowContainer = HFlowContainer.new()
		chip_flow.add_theme_constant_override("h_separation", 8)
		chip_flow.add_theme_constant_override("v_separation", 6)
		chip_flow.add_child(_make_chip(
			"Margin %d%%" % avg_gm,
			"good" if avg_gm >= 58 else "warn",
			BaGlossary.get_tooltip_text("margin_kontribusi"),
			"star" if avg_gm >= 58 else "warning"
		))
		chip_flow.add_child(_make_chip("Gaji %d%%" % labor_ratio, "good" if labor_ratio <= 26 else "warn", "", "users"))
		chip_flow.add_child(_make_chip("OpEx %s/hr" % GameState.format_short_rp(daily_opex), "warn", BaGlossary.get_tooltip_text("opex"), "bolt"))
		chip_flow.add_child(_make_chip("Kepuasan %d/100" % sat_score, "good" if sat_score >= 75 else "warn", "", sat_icon_id))
		chip_flow.add_child(_make_chip(
			("Pungli -%s" % GameState.format_short_rp(total_illegal)) if total_illegal > 0 else "0 Pungli",
			"danger" if total_illegal > 0 else "good",
			"",
			"warning" if total_illegal > 0 else "star"
		))
		chip_flow.add_child(_make_chip(
			("%d Bahan Tipis" % low_count) if low_count > 0 else "Stok Aman",
			"danger" if low_count > 0 else "good",
			"",
			"box"
		))
		adv_vb.add_child(chip_flow)

		# 4 Sub-Tab buttons inside Web .ba-tablet-tabs bar (cream active tab!)
		var tab_bar_panel: PanelContainer = ThemeBuilder.make_card(Color("#23160F"), ThemeBuilder.WOOD_BEVEL, 5, 2, 6)
		var tab_hb: HBoxContainer = HBoxContainer.new()
		tab_hb.add_theme_constant_override("separation", 6)
		var sub_tabs: Array = [
			["exec", "chart", "Grafik Utama"],
			["whatif", "bolt", "Rival & Simulasi"],
			["pnl", "coin", "Laba Rugi & Menu"],
			["supply", "box", "Gudang & Pasar"],
		]
		for st in sub_tabs:
			var tid: String = str(st[0])
			var tb: Button = Button.new()
			tb.text = str(st[2])
			tb.icon = PixelAtlas.get_icon(str(st[1]))
			tb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			ThemeBuilder.style_button(tb, "tab_active" if _active_sub_tab == tid else "tab_inactive", true)
			tb.pressed.connect(func():
				if _active_sub_tab == tid:
					return
				SoundFX.play_click()
				_active_sub_tab = tid
				refresh()
				ThemeBuilder.animate_tab_swap(_content_vb)
			)
			tab_hb.add_child(tb)
		tab_bar_panel.add_child(tab_hb)
		adv_vb.add_child(tab_bar_panel)

		# Render active sub-tab body
		match _active_sub_tab:
			"exec":
				_build_subtab_exec(adv_vb, cum)
			"whatif":
				_build_subtab_whatif(adv_vb, today_served)
			"pnl":
				_build_subtab_pnl(adv_vb, cum, ledger)
			"supply":
				_build_subtab_supply(adv_vb)

	adv_card.add_child(adv_vb)
	_content_vb.add_child(adv_card)

func _build_subtab_exec(parent: VBoxContainer, cum: Dictionary) -> void:
	var hb: HBoxContainer = HBoxContainer.new()
	hb.add_theme_constant_override("separation", 12)

	var c1: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.WOOD_HI, 12)
	c1.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	c1.size_flags_stretch_ratio = 1.35
	var v1: VBoxContainer = VBoxContainer.new()
	v1.add_theme_constant_override("separation", 6)
	var h1: HBoxContainer = HBoxContainer.new()
	h1.add_child(PixelAtlas.make_icon_label_row("chart", "Tren Omzet & Margin", 14, ThemeBuilder.GOLD_BRIGHT, 16))
	var sp1: Control = Control.new()
	sp1.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h1.add_child(sp1)
	h1.add_child(ThemeBuilder.make_badge("HARIAN", ThemeBuilder.JADE, ThemeBuilder.BG_CREAM))
	v1.add_child(h1)
	v1.add_child(BaCharts.make_area_chart(cum.get("daily_margins", []), Vector2(0, 232)))
	c1.add_child(v1)
	hb.add_child(c1)

	var c2: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.BRASS, 12)
	c2.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var v2: VBoxContainer = VBoxContainer.new()
	v2.add_theme_constant_override("separation", 6)
	var h2: HBoxContainer = HBoxContainer.new()
	h2.add_child(PixelAtlas.make_icon_label_row("coin", "Porsi Biaya & Laba", 14, ThemeBuilder.GOLD_BRIGHT, 16))
	var sp2: Control = Control.new()
	sp2.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h2.add_child(sp2)
	h2.add_child(ThemeBuilder.make_badge("MIX", ThemeBuilder.BRASS, Color("#1A110C")))
	v2.add_child(h2)
	v2.add_child(BaCharts.make_cost_donut_chart(cum, Vector2(0, 232)))
	c2.add_child(v2)
	hb.add_child(c2)

	parent.add_child(hb)

func _build_subtab_whatif(parent: VBoxContainer, today_served: int) -> void:
	var hb: HBoxContainer = HBoxContainer.new()
	hb.add_theme_constant_override("separation", 12)

	# Left: Duel Harga vs Bryan (visual bars)
	var comp_c: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.WOOD_BEVEL, 12)
	comp_c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var cvb: VBoxContainer = VBoxContainer.new()
	cvb.add_theme_constant_override("separation", 6)
	var chdr: HBoxContainer = HBoxContainer.new()
	chdr.add_child(PixelAtlas.make_icon_label_row("bolt", "Duel Harga vs Bryan", 14, Color("#8CB8DE"), 16))
	var csp: Control = Control.new()
	csp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	chdr.add_child(csp)
	chdr.add_child(ThemeBuilder.make_badge("Kamu", Color("#45d19e"), Color("#101814")))
	chdr.add_child(ThemeBuilder.make_badge("Bryan", Color("#ff499e"), Color("#FFF7E4")))
	cvb.add_child(chdr)

	var bench: Array = GameState.get_competitor_benchmarks()
	var max_p: int = 30000
	for b in bench:
		max_p = maxi(max_p, maxi(int(b["my_price"]), int(b["bryan_price"])))

	for b in bench.slice(0, 7):
		var dp: int = int(b["diff_pct"])
		var row_vb: VBoxContainer = VBoxContainer.new()
		row_vb.add_theme_constant_override("separation", 3)
		var rh: HBoxContainer = HBoxContainer.new()
		rh.add_theme_constant_override("separation", 6)
		rh.add_child(PixelAtlas.make_icon_rect("menu_" + str(b.get("id", "kopi_susu_panas")), 18))
		var nlbl: Label = ThemeBuilder.make_label(str(b["name"]), 11, ThemeBuilder.TEXT_LIGHT, false)
		nlbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		rh.add_child(nlbl)
		var btype: String = "good" if dp <= -5 else ("danger" if dp >= 8 else "warn")
		rh.add_child(_make_chip(("%d%%" % dp) if dp <= 0 else ("+%d%%" % dp), btype))
		row_vb.add_child(rh)

		var bar_c: Control = Control.new()
		bar_c.custom_minimum_size = Vector2(0, 26)
		bar_c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var my_p: int = int(b["my_price"])
		var br_p: int = int(b["bryan_price"])
		bar_c.draw.connect(func():
			var bw: float = bar_c.size.x
			var mono: Font = ThemeBuilder.get_font_mono(700)
			var my_w: float = clampf((float(my_p) / float(max_p)) * bw, 56.0, bw)
			var br_w: float = clampf((float(br_p) / float(max_p)) * bw, 56.0, bw)
			BaCharts._draw_rounded_rect(bar_c, Rect2(0, 0, bw, 11), Color("#1A110C"), 3.0)
			BaCharts._draw_rounded_rect(bar_c, Rect2(0, 0, my_w, 11), Color("#2B8A68"), 3.0)
			bar_c.draw_string(mono, Vector2(5, 9), GameState.format_short_rp(my_p), HORIZONTAL_ALIGNMENT_LEFT, -1, 9, Color("#FFF7E4"))
			BaCharts._draw_rounded_rect(bar_c, Rect2(0, 14, bw, 11), Color("#1A110C"), 3.0)
			BaCharts._draw_rounded_rect(bar_c, Rect2(0, 14, br_w, 11), Color("#B83276"), 3.0)
			bar_c.draw_string(mono, Vector2(5, 23), GameState.format_short_rp(br_p), HORIZONTAL_ALIGNMENT_LEFT, -1, 9, Color("#FFF7E4"))
		)
		row_vb.add_child(bar_c)
		cvb.add_child(row_vb)

	comp_c.add_child(cvb)
	hb.add_child(comp_c)

	# Right: Engine-Live What-If Simulator + Multi-Day Trajectory Chart
	var base_sim: Dictionary = GameState.compute_what_if_projection({"today_served": today_served})
	var max_add_staff: int = mini(3, int(base_sim.get("available_staff_count", 0)))
	var max_add_branches: int = int(base_sim.get("available_branch_count", 0))
	_whatif_staff = clampi(_whatif_staff, 0, max_add_staff)
	_whatif_branches = clampi(_whatif_branches, 0, max_add_branches)

	var wi_c: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, Color("#4ea8de"), 12)
	wi_c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var wvb: VBoxContainer = VBoxContainer.new()
	wvb.add_theme_constant_override("separation", 6)

	var whdr: HBoxContainer = HBoxContainer.new()
	whdr.add_child(PixelAtlas.make_icon_label_row("strategy", "Simulasi What-If", 14, Color("#52B788"), 16))
	var wsp: Control = Control.new()
	wsp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	whdr.add_child(wsp)
	whdr.add_child(ThemeBuilder.make_badge("ENGINE LIVE", ThemeBuilder.JADE, ThemeBuilder.BG_CREAM))
	wvb.add_child(whdr)

	# Slider 1: Harga Jual (-20% .. +30%)
	var p_row: HBoxContainer = HBoxContainer.new()
	var pt: HBoxContainer = PixelAtlas.make_icon_label_row("tag", "Harga Jual (Sensitivitas %.2fx)" % float(base_sim.get("weighted_sensitivity", 1.0)), 11, ThemeBuilder.TEXT_LIGHT, 14)
	pt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	p_row.add_child(pt)
	_whatif_price_lbl = ThemeBuilder.make_mono_label("%+.0f%%" % _whatif_price, 12, ThemeBuilder.GOLD_BRIGHT)
	p_row.add_child(_whatif_price_lbl)
	wvb.add_child(p_row)

	var p_sl: HSlider = HSlider.new()
	p_sl.min_value = -20.0
	p_sl.max_value = 30.0
	p_sl.step = 5.0
	p_sl.value = clampf(_whatif_price, -20.0, 30.0)
	p_sl.value_changed.connect(func(v: float):
		_whatif_price = v
		_refresh_whatif_visuals(today_served)
	)
	wvb.add_child(p_sl)

	# Slider 2: Tambah Staf
	var s_row: HBoxContainer = HBoxContainer.new()
	var st_l: HBoxContainer = PixelAtlas.make_icon_label_row("users", "Tambah Staf (Sisa %d)" % int(base_sim.get("available_staff_count", 0)), 11, ThemeBuilder.TEXT_LIGHT, 14)
	st_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	s_row.add_child(st_l)
	_whatif_staff_lbl = ThemeBuilder.make_mono_label("+%d staf" % _whatif_staff, 12, ThemeBuilder.GOLD_BRIGHT)
	s_row.add_child(_whatif_staff_lbl)
	wvb.add_child(s_row)

	var s_sl: HSlider = HSlider.new()
	s_sl.min_value = 0
	s_sl.max_value = maxf(1.0, float(max_add_staff))
	s_sl.step = 1
	s_sl.value = _whatif_staff
	s_sl.editable = max_add_staff > 0
	s_sl.value_changed.connect(func(v: float):
		_whatif_staff = int(v)
		_refresh_whatif_visuals(today_served)
	)
	wvb.add_child(s_sl)

	# Slider 3: Buka Cabang
	var b_row: HBoxContainer = HBoxContainer.new()
	var bt_l: HBoxContainer = PixelAtlas.make_icon_label_row("home", "Buka Cabang (Sisa %d)" % max_add_branches, 11, ThemeBuilder.TEXT_LIGHT, 14)
	bt_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b_row.add_child(bt_l)
	_whatif_branch_lbl = ThemeBuilder.make_mono_label("+%d cabang" % _whatif_branches, 12, ThemeBuilder.GOLD_BRIGHT)
	b_row.add_child(_whatif_branch_lbl)
	wvb.add_child(b_row)

	var b_sl: HSlider = HSlider.new()
	b_sl.min_value = 0
	b_sl.max_value = maxf(1.0, float(max_add_branches))
	b_sl.step = 1
	b_sl.value = _whatif_branches
	b_sl.editable = max_add_branches > 0
	b_sl.value_changed.connect(func(v: float):
		_whatif_branches = int(v)
		_refresh_whatif_visuals(today_served)
	)
	wvb.add_child(b_sl)

	_whatif_chart_host = VBoxContainer.new()
	_whatif_chart_host.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	wvb.add_child(_whatif_chart_host)

	_whatif_pills_hb = HFlowContainer.new()
	_whatif_pills_hb.add_theme_constant_override("h_separation", 6)
	_whatif_pills_hb.add_theme_constant_override("v_separation", 5)
	wvb.add_child(_whatif_pills_hb)

	_refresh_whatif_visuals(today_served)
	wi_c.add_child(wvb)
	hb.add_child(wi_c)
	parent.add_child(hb)

func _refresh_whatif_visuals(today_served: int) -> void:
	if _whatif_chart_host == null or _whatif_pills_hb == null:
		return
	var sim: Dictionary = GameState.compute_what_if_projection({
		"price_delta_pct": _whatif_price,
		"add_staff": _whatif_staff,
		"add_branches": _whatif_branches,
		"today_served": today_served,
	})
	if _whatif_price_lbl != null:
		_whatif_price_lbl.text = "%+.0f%%" % _whatif_price
	if _whatif_staff_lbl != null:
		_whatif_staff_lbl.text = ("+%d (%s/hr)" % [_whatif_staff, GameState.format_short_rp(int(sim["added_payroll"]))]) if _whatif_staff > 0 else "+0 staf"
	if _whatif_branch_lbl != null:
		_whatif_branch_lbl.text = ("+%d (Modal %s)" % [_whatif_branches, GameState.format_short_rp(int(sim["branch_open_capex"]))]) if _whatif_branches > 0 else "+0 cabang"

	for c in _whatif_chart_host.get_children():
		c.queue_free()
	var chart_data: Dictionary = sim.duplicate(true)
	chart_data["start_kas"] = GameState.kas
	chart_data["show_target"] = GameState.mode == "story"
	_whatif_chart_host.add_child(BaCharts.make_what_if_chart(chart_data, Vector2(0, 198)))

	for c in _whatif_pills_hb.get_children():
		c.queue_free()
	var cash_target_now: int = BalanceConfig.get_cash_gauge_target(GameState.mode)
	var end_kas: int = int(sim["proj_end_kas"])
	_whatif_pills_hb.add_child(_make_chip("%d porsi/hr" % int(sim["proj_vol"]), "neutral", "", "coffee"))
	_whatif_pills_hb.add_child(_make_chip("BEP %d porsi" % int(sim["proj_bep"]), "warn", "", "ledger"))
	if int(sim["total_upfront_capex"]) > 0:
		_whatif_pills_hb.add_child(_make_chip("Modal -%s" % GameState.format_short_rp(int(sim["total_upfront_capex"])), "danger", "", "coin"))
	_whatif_pills_hb.add_child(_make_chip(
		"Kas +%dH: %s" % [int(sim["rem_days"]), GameState.format_short_rp(end_kas)],
		"good" if end_kas >= cash_target_now else ("danger" if end_kas < 0 else "warn"),
		"",
		"building"
	))

func _build_subtab_pnl(parent: VBoxContainer, cum: Dictionary, ledger: Dictionary) -> void:
	var hb: HBoxContainer = HBoxContainer.new()
	hb.add_theme_constant_override("separation", 12)

	# Cumulative P&L Waterfall
	var wf_c: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.BRASS, 12)
	wf_c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var wf_vb: VBoxContainer = VBoxContainer.new()
	wf_vb.add_theme_constant_override("separation", 6)
	var wh: HBoxContainer = HBoxContainer.new()
	wh.add_child(PixelAtlas.make_icon_label_row("coin", "Alur Laba Rugi (Waterfall)", 14, ThemeBuilder.GOLD_BRIGHT, 16))
	var wsp: Control = Control.new()
	wsp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	wh.add_child(wsp)
	wh.add_child(ThemeBuilder.make_badge("LABA RUGI", ThemeBuilder.BRASS, Color("#1A110C")))
	wf_vb.add_child(wh)

	var wf_steps: Array = [
		{"label": "Omzet", "val": int(cum.get("total_rev", 0)), "type": "pos"},
	]
	var tips_vip: int = int(cum.get("total_tips", 0)) + int(cum.get("total_vip_bonus", 0))
	if tips_vip > 0:
		wf_steps.append({"label": "Tips/VIP", "val": tips_vip, "type": "pos"})
	if int(cum.get("total_branch_net", 0)) != 0:
		wf_steps.append({"label": "Cabang", "val": int(cum.get("total_branch_net", 0)), "type": "pos" if int(cum.get("total_branch_net", 0)) >= 0 else "neg"})
	wf_steps.append({"label": "Modal Bahan", "val": -int(cum.get("total_cogs", 0)), "type": "neg"})
	wf_steps.append({"label": "Gaji Staf", "val": -int(cum.get("total_payroll", 0)), "type": "neg"})
	wf_steps.append({"label": "Operasional", "val": -(int(cum.get("total_opex", 0)) + int(cum.get("total_rent", 0)) + int(cum.get("total_interest", 0))), "type": "neg"})
	if int(cum.get("total_illegal", 0)) > 0:
		wf_steps.append({"label": "Pungli", "val": -int(cum.get("total_illegal", 0)), "type": "danger"})
	wf_steps.append({"label": "Laba Bersih", "val": int(cum.get("net_profit", 0)), "type": "total"})

	wf_vb.add_child(BaCharts.make_waterfall_chart(wf_steps, Vector2(0, 236)))
	wf_c.add_child(wf_vb)
	hb.add_child(wf_c)

	# 4-Quadrant BCG Matrix
	var bcg_c: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.JADE_GLOW, 12)
	bcg_c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var bcg_vb: VBoxContainer = VBoxContainer.new()
	bcg_vb.add_theme_constant_override("separation", 6)
	var bh: HBoxContainer = HBoxContainer.new()
	var b_lbl: HBoxContainer = PixelAtlas.make_icon_label_row("star", "Matriks Menu BCG (Laris vs Untung)", 14, Color("#52B788"), 16)
	b_lbl.tooltip_text = BaGlossary.get_tooltip_text("matriks_bcg")
	bh.add_child(b_lbl)
	var bsp: Control = Control.new()
	bsp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bh.add_child(bsp)
	bh.add_child(ThemeBuilder.make_badge("MENU", ThemeBuilder.JADE, ThemeBuilder.BG_CREAM))
	bcg_vb.add_child(bh)
	bcg_vb.add_child(BaCharts.make_bcg_matrix(ledger, Vector2(0, 236)))
	bcg_c.add_child(bcg_vb)
	hb.add_child(bcg_c)

	parent.add_child(hb)

	# Visual Menu Performance Cards
	var mc_panel: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.WOOD_BEVEL, 12)
	var mcvb: VBoxContainer = VBoxContainer.new()
	mcvb.add_theme_constant_override("separation", 8)
	mcvb.add_child(PixelAtlas.make_icon_label_row("coffee", "Kartu Performa Menu — Hari %d" % int(ledger.get("day", GameState.day)), 14, ThemeBuilder.GOLD_BRIGHT, 16))
	mcvb.add_child(BaCharts.build_visual_menu_cards(ledger))
	mc_panel.add_child(mcvb)
	parent.add_child(mc_panel)

func _build_subtab_supply(parent: VBoxContainer) -> void:
	var tip_row: HBoxContainer = PixelAtlas.make_icon_label_row(
		"box",
		"Pakai prinsip FIFO (stok lama dipakai dulu) biar bahan tidak basi  •  Harga pasar langsung masuk ke HPP (modal bahan).",
		12,
		ThemeBuilder.TEXT_MUTED,
		14,
		true
	)
	tip_row.tooltip_text = BaGlossary.get_tooltip_text("fifo")
	parent.add_child(tip_row)

	var grid: GridContainer = GridContainer.new()
	grid.columns = 2
	grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	grid.add_theme_constant_override("h_separation", 10)
	grid.add_theme_constant_override("v_separation", 10)

	for ing in GameData.INGREDIENTS:
		var iid: String = str(ing["id"])
		var qty: float = float(GameState.stock.get(iid, 0.0))
		var max_tank: float = 50.0 if (iid == "cup" or iid == "esgula") else 36.0
		var fill_frac: float = clampf(qty / max_tank, 0.04, 1.0)
		var base_p: int = int(ing.get("base_price", 2000))
		var live_p: int = GameState.get_ingredient_unit_cost(iid)
		var pct_vs_base: int = int(round((float(live_p - base_p) / float(maxi(1, base_p))) * 100.0))
		var tank_col: Color = Color("#ef6461") if qty <= 0.0 else (Color("#ffd166") if qty <= 8.0 else Color("#45d19e"))
		var delta_type: String = "good" if pct_vs_base <= -5 else ("danger" if pct_vs_base >= 8 else "warn")

		var card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.WOOD_BEVEL, 10)
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var hb: HBoxContainer = HBoxContainer.new()
		hb.add_theme_constant_override("separation", 10)

		# Vertical liquid tank gauge
		var tank_c: Control = Control.new()
		tank_c.custom_minimum_size = Vector2(36, 70)
		var q_str: String = "%.0f" % qty
		tank_c.draw.connect(func():
			var tw: float = tank_c.size.x
			var th: float = tank_c.size.y
			BaCharts._draw_rounded_rect(tank_c, Rect2(2, 2, tw - 4, th - 4), Color("#140D09"), 6.0, ThemeBuilder.WOOD_BEVEL, 1.5)
			var lh: float = (th - 8.0) * fill_frac
			BaCharts._draw_rounded_rect(tank_c, Rect2(4, th - 4.0 - lh, tw - 8, lh), Color(tank_col.r, tank_col.g, tank_col.b, 0.78), 4.0)
			var mono: Font = ThemeBuilder.get_font_mono(700)
			var qw: float = mono.get_string_size(q_str, HORIZONTAL_ALIGNMENT_LEFT, -1, 11).x
			tank_c.draw_string(mono, Vector2((tw - qw) * 0.5, th * 0.5 + 4.0), q_str, HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#FFF7E4"))
		)
		hb.add_child(tank_c)

		# Pixel icon
		var icon_tex: Texture2D = PixelAtlas.get_ingredient_icon(iid)
		if icon_tex != null:
			var tr: TextureRect = TextureRect.new()
			tr.texture = icon_tex
			tr.custom_minimum_size = Vector2(34, 34)
			tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			hb.add_child(tr)

		# Info + Price + Mini Sparkline
		var ivb: VBoxContainer = VBoxContainer.new()
		ivb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		ivb.add_theme_constant_override("separation", 4)
		ivb.add_child(ThemeBuilder.make_label(str(ing["name"]), 13, ThemeBuilder.TEXT_LIGHT, false))

		var phb: HBoxContainer = HBoxContainer.new()
		phb.add_theme_constant_override("separation", 8)
		phb.add_child(ThemeBuilder.make_mono_label(GameState.format_rp(live_p), 12, ThemeBuilder.GOLD_BRIGHT))
		var dtxt: String = ("+%d%%" % pct_vs_base) if pct_vs_base > 0 else (("%d%%" % pct_vs_base) if pct_vs_base < 0 else "0%")
		phb.add_child(_make_chip(dtxt, delta_type))
		ivb.add_child(phb)

		var hist: Array = GameState.market_history.get(iid, [base_p])
		ivb.add_child(BaCharts.make_mini_sparkline(hist, base_p, Vector2(0, 36)))
		hb.add_child(ivb)

		card.add_child(hb)
		grid.add_child(card)

	parent.add_child(grid)

func _make_gauge_card(pct: float, center_text: String, arc_col: Color, readout: String, readout_col: Color, title: String, plain_sub: String, mono_sub: String, tip: String = "", icon_id: String = "") -> PanelContainer:
	var card: PanelContainer = ThemeBuilder.make_card(Color("#2B1C13"), Color(0.85, 0.64, 0.25, 0.55), 11, 2, 11)
	card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	if not tip.is_empty():
		card.tooltip_text = tip
	var vb: VBoxContainer = VBoxContainer.new()
	vb.add_theme_constant_override("separation", 3)
	vb.add_child(BaCharts.make_arc_gauge(pct, center_text, arc_col, Vector2(150, 90)))

	var r_lbl: Label = ThemeBuilder.make_mono_label(readout, 16, readout_col, 700, true)
	r_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(r_lbl)

	if not icon_id.is_empty():
		var t_hb: HBoxContainer = PixelAtlas.make_icon_label_row(icon_id, title, 12, ThemeBuilder.TEXT_LIGHT, 14)
		t_hb.alignment = BoxContainer.ALIGNMENT_CENTER
		if not tip.is_empty():
			t_hb.tooltip_text = tip
		vb.add_child(t_hb)
	else:
		var t_lbl: Label = ThemeBuilder.make_bold_label(title, 12, ThemeBuilder.TEXT_LIGHT, true)
		t_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		if not tip.is_empty():
			t_lbl.tooltip_text = tip
		vb.add_child(t_lbl)

	var p_lbl: Label = ThemeBuilder.make_label(plain_sub, 11, Color("#FFE599"), true)
	p_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(p_lbl)

	var m_lbl: Label = ThemeBuilder.make_mono_label(mono_sub, 11, ThemeBuilder.TEXT_MUTED, 700, true)
	m_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(m_lbl)

	card.add_child(vb)
	return card

func _make_chip(text: String, kind: String = "neutral", tip: String = "", icon_id: String = "") -> PanelContainer:
	var bg: Color = Color("#2A1E17")
	var bd: Color = ThemeBuilder.WOOD_BEVEL
	var fg: Color = ThemeBuilder.TEXT_LIGHT
	match kind:
		"good":
			bg = Color("#133326")
			bd = Color("#45d19e")
			fg = Color("#8bf5cb")
		"warn":
			bg = Color("#362612")
			bd = Color("#f4a261")
			fg = Color("#ffe28a")
		"danger":
			bg = Color("#3A1616")
			bd = Color("#ef6461")
			fg = Color("#ffb0b0")
	var p: PanelContainer = ThemeBuilder.make_card(bg, bd, 5)
	if not tip.is_empty():
		p.tooltip_text = tip
	if not icon_id.is_empty():
		p.add_child(PixelAtlas.make_icon_label_row(icon_id, text, 11, fg, 14))
	else:
		var l: Label = ThemeBuilder.make_label(text, 11, fg, false)
		p.add_child(l)
	return p
