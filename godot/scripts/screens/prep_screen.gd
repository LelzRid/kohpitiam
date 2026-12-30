class_name PrepScreen
extends Control
## KOHPITIAM — Modular 7-Tab Morning Preparation Screen (1:1 Parity with css/prep.css & js/ui/prep/index.js)
## Top Header + Top-Right CTA, Full-Width 2-Group Tab Bar (Cream Active Tab, Anti-Clip 1024-1440px),
## 4-Card Right Sidebar (Warta Cream Paper + Hot Menus, Cuaca, BEP, Operasional Ruko) & Smooth Tween Transitions.

signal hud_refresh_requested
signal toast_requested(msg: String)
signal open_shop_requested
signal tutorial_requested(tour_key: String)

const PRIORITY_TABS: Array = [
	{"id": "batask", "label": "Tugas BA", "icon_id": "clipboard", "tour": "prep_task"},
	{"id": "supply", "label": "Pasar Bahan", "icon_id": "box", "tour": "prep_market"},
	{"id": "pricing", "label": "Harga & BEP", "icon_id": "coin", "tour": "prep_pricing"},
]

const EXPANSION_TABS: Array = [
	{"id": "strategy", "label": "Strategi", "icon_id": "strategy", "tour": "prep_strategy"},
	{"id": "interior", "label": "Interior", "icon_id": "chair", "tour": "prep_interior"},
	{"id": "hr", "label": "Karyawan", "icon_id": "users", "tour": "prep_hr"},
	{"id": "empire", "label": "Cabang & Bank", "icon_id": "map", "tour": "prep_empire"},
]

const TABS: Array = [
	{"id": "batask", "label": "Tugas BA", "icon_id": "clipboard", "tour": "prep_task"},
	{"id": "supply", "label": "Pasar Bahan", "icon_id": "box", "tour": "prep_market"},
	{"id": "pricing", "label": "Harga & BEP", "icon_id": "coin", "tour": "prep_pricing"},
	{"id": "strategy", "label": "Strategi", "icon_id": "strategy", "tour": "prep_strategy"},
	{"id": "interior", "label": "Interior", "icon_id": "chair", "tour": "prep_interior"},
	{"id": "hr", "label": "Karyawan", "icon_id": "users", "tour": "prep_hr"},
	{"id": "empire", "label": "Cabang & Bank", "icon_id": "map", "tour": "prep_empire"},
]

const WARTA_HEADLINES: Array = [
	"Kopi Saring Tradisional Kembali Jadi Primadona Pekerja Pagi!",
	"Warga Keluhkan Parkir Liar di Kawasan Kuliner Pecinan!",
	"Hujan Deras Diprediksi Picu Lonjakan Minuman Hangat & Roti Bakar!",
	"Driver Ojol Serbu Kedai Kopi yang Parkirnya Gratis & Cepat!",
	"Tarif Impor Naik, Pengusaha Kopi Diminta Pintar Atur Harga!",
	"Gelombang Panas 36°C: Es Kopi Susu Jadi Incaran Mahasiswa!",
	"Sidang Kreditur Bank Digelar Siang Ini di Jalan Pecinan Raya!",
]

var active_tab: String = "batask"
var ui_state: Dictionary = {
	"selected_item": "meja_marmer",
	"remove_mode": false,
	"selected_branch": "cabang_kampus",
	"buy_quantities": {"kopi": 10, "susu": 10, "roti": 10, "telur": 10, "esgula": 10, "cup": 10},
}

var _phase_badge_host: HBoxContainer
var _title_lbl: Label
var _impact_banner: PanelContainer
var _impact_lbl: Label
var _prio_bar: HBoxContainer
var _exp_bar: HBoxContainer
var _content_sc: ScrollContainer
var _content_vb: VBoxContainer
var _side_vb: VBoxContainer
var _open_btn: Button
var _tab_buttons: Array = []
var _last_snap: Dictionary = {}
var _last_rendered_tab: String = ""

func _ready() -> void:
	_build_shell()

func get_tab_buttons() -> Array:
	return _tab_buttons

func _get_active_tour_key() -> String:
	for t in PRIORITY_TABS:
		if str(t["id"]) == active_tab: return str(t["tour"])
	for t in EXPANSION_TABS:
		if str(t["id"]) == active_tab: return str(t["tour"])
	return "prep_task"

func refresh() -> void:
	if _content_vb == null:
		return
	var tab_changed: bool = (_last_rendered_tab != active_tab)
	_last_rendered_tab = active_tab

	_update_header()
	_update_impact_banner()
	_rebuild_tab_bar()
	for c in _content_vb.get_children():
		c.queue_free()

	var on_chg := func() -> void:
		hud_refresh_requested.emit()
		refresh()
	var on_tst := func(m: String) -> void:
		toast_requested.emit(m)

	match active_tab:
		"batask": BaTaskTab.build(_content_vb, on_chg, on_tst)
		"supply": SupplyTab.build(_content_vb, ui_state, on_chg, on_tst)
		"pricing": PricingTab.build(_content_vb, on_chg, on_tst)
		"strategy": StrategyTab.build(_content_vb, on_chg, on_tst)
		"interior": InteriorTab.build(_content_vb, ui_state, on_chg, on_tst)
		"hr": HrTab.build(_content_vb, on_chg, on_tst)
		"empire": EmpireTab.build(_content_vb, ui_state, on_chg, on_tst)

	if tab_changed:
		ThemeBuilder.animate_tab_swap(_content_vb)

	_rebuild_sidebar()
	_update_open_button()

func _build_shell() -> void:
	var outer_vb: VBoxContainer = VBoxContainer.new()
	outer_vb.set_anchors_preset(Control.PRESET_FULL_RECT)
	outer_vb.add_theme_constant_override("separation", 8)
	add_child(outer_vb)

	# 1. Top Prep Header (exact Web .prep-header: Phase Badge + Title left, ? Panduan + BUKA KEDAI right)
	var hdr_hb: HBoxContainer = HBoxContainer.new()
	hdr_hb.add_theme_constant_override("separation", 12)

	var hdr_left: VBoxContainer = VBoxContainer.new()
	hdr_left.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hdr_left.add_theme_constant_override("separation", 4)
	_phase_badge_host = HBoxContainer.new()
	hdr_left.add_child(_phase_badge_host)
	_title_lbl = ThemeBuilder.make_bold_label("Hari 1: Persiapan Pagi", 18, ThemeBuilder.GOLD_BRIGHT, true)
	hdr_left.add_child(_title_lbl)
	hdr_hb.add_child(hdr_left)

	var hdr_right: HBoxContainer = HBoxContainer.new()
	hdr_right.alignment = BoxContainer.ALIGNMENT_END
	hdr_right.add_theme_constant_override("separation", 8)

	var tut_b: Button = Button.new()
	tut_b.text = "? Panduan"
	tut_b.custom_minimum_size = Vector2(96, 40)
	ThemeBuilder.style_button(tut_b, "secondary", true)
	tut_b.pressed.connect(func():
		SoundFX.play_click()
		tutorial_requested.emit(_get_active_tour_key())
	)
	hdr_right.add_child(tut_b)

	_open_btn = Button.new()
	_open_btn.custom_minimum_size = Vector2(236, 44)
	TutorialScripts.tag_target(_open_btn, "prep-open-btn")
	_open_btn.pressed.connect(_on_open_shop)
	hdr_right.add_child(_open_btn)

	hdr_hb.add_child(hdr_right)
	outer_vb.add_child(hdr_hb)

	# 2. Live Cause-Effect Delta Banner (matches Web .prep-impact-banner, hidden until delta occurs)
	_impact_banner = ThemeBuilder.make_card(Color("#3D2415"), ThemeBuilder.BRASS, 7, 2, 6)
	_impact_banner.visible = false
	var imp_hb: HBoxContainer = HBoxContainer.new()
	imp_hb.add_theme_constant_override("separation", 8)
	imp_hb.add_child(PixelAtlas.make_icon_rect("bulb", 15))
	_impact_lbl = ThemeBuilder.make_label("", 12, Color("#FFF1C9"), true)
	_impact_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	imp_hb.add_child(_impact_lbl)
	imp_hb.add_child(ThemeBuilder.make_pixel_badge("SEBAB -> AKIBAT", Color("#6B4B12"), ThemeBuilder.GOLD_BRIGHT, 8))
	_impact_banner.add_child(imp_hb)
	outer_vb.add_child(_impact_banner)

	# 3. Full-Width 2-Row Grouped Tab Bar (matches Web .prep-tabs: Priority brass row + Expansion wood row)
	var tabs_wrap: VBoxContainer = VBoxContainer.new()
	tabs_wrap.add_theme_constant_override("separation", 5)
	TutorialScripts.tag_target(tabs_wrap, "prep-tabs")

	# Row 1: Priority Tabs (3)
	var prio_panel: PanelContainer = ThemeBuilder.make_card(Color("#342015"), ThemeBuilder.BRASS, 6, 2, 6)
	var row1_hb: HBoxContainer = HBoxContainer.new()
	row1_hb.add_theme_constant_override("separation", 7)
	var prio_tag: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.WOOD_FRAME, ThemeBuilder.BRASS, 4, 1, 4)
	prio_tag.custom_minimum_size = Vector2(142, 0)
	var p_hdr: String = str(GameData.get_ui_text("prep_groups", "priority", "PRIORITAS HARI INI"))
	prio_tag.add_child(PixelAtlas.make_icon_label_row("star", p_hdr, 10, ThemeBuilder.GOLD_BRIGHT, 13))
	row1_hb.add_child(prio_tag)

	_prio_bar = HBoxContainer.new()
	_prio_bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_prio_bar.add_theme_constant_override("separation", 6)
	row1_hb.add_child(_prio_bar)
	prio_panel.add_child(row1_hb)
	tabs_wrap.add_child(prio_panel)

	# Row 2: Expansion Tabs (4)
	var exp_panel: PanelContainer = ThemeBuilder.make_card(Color("#261810"), ThemeBuilder.WOOD_BEVEL, 6, 2, 6)
	var row2_hb: HBoxContainer = HBoxContainer.new()
	row2_hb.add_theme_constant_override("separation", 7)
	var exp_tag: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.WOOD_OUTLINE, ThemeBuilder.WOOD_BEVEL, 4, 1, 4)
	exp_tag.custom_minimum_size = Vector2(142, 0)
	var e_hdr: String = str(GameData.get_ui_text("prep_groups", "expansion", "EKSPANSI LANJUTAN"))
	exp_tag.add_child(PixelAtlas.make_icon_label_row("bolt", e_hdr, 10, ThemeBuilder.TEXT_MUTED, 13))
	row2_hb.add_child(exp_tag)

	_exp_bar = HBoxContainer.new()
	_exp_bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_exp_bar.add_theme_constant_override("separation", 6)
	row2_hb.add_child(_exp_bar)
	exp_panel.add_child(row2_hb)
	tabs_wrap.add_child(exp_panel)

	outer_vb.add_child(tabs_wrap)

	# 4. 2-Column Prep Grid (1.5fr Main Tab Content + 0.95fr 4-Card Right Sidebar)
	var body_hb: HBoxContainer = HBoxContainer.new()
	body_hb.size_flags_vertical = Control.SIZE_EXPAND_FILL
	body_hb.add_theme_constant_override("separation", 14)

	_content_sc = ScrollContainer.new()
	_content_sc.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_content_sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_content_sc.size_flags_stretch_ratio = 1.52
	_content_sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_content_vb = VBoxContainer.new()
	_content_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_content_vb.add_theme_constant_override("separation", 10)
	_content_sc.add_child(_content_vb)
	body_hb.add_child(_content_sc)

	var side_sc: ScrollContainer = ScrollContainer.new()
	side_sc.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	side_sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	side_sc.size_flags_stretch_ratio = 0.95
	side_sc.custom_minimum_size = Vector2(340, 0)
	side_sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	TutorialScripts.tag_target(side_sc, "prep-sidebar")
	_side_vb = VBoxContainer.new()
	_side_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_side_vb.add_theme_constant_override("separation", 10)
	side_sc.add_child(_side_vb)
	body_hb.add_child(side_sc)

	outer_vb.add_child(body_hb)

func _update_header() -> void:
	if _phase_badge_host == null or _title_lbl == null:
		return
	for c in _phase_badge_host.get_children():
		c.queue_free()
	var day_cfg: Dictionary = GameState.get_day_config()
	if GameState.mode == "sandbox":
		var wk: int = int(floor(float(GameState.day - 1) / 7.0)) + 1
		_phase_badge_host.add_child(ThemeBuilder.make_pixel_badge("MODE ENDLESS • MINGGU %d" % wk, Color("#6B4B12"), ThemeBuilder.GOLD_BRIGHT, 8))
	else:
		_phase_badge_host.add_child(ThemeBuilder.make_pixel_badge("FASE 2: PAGI • PERENCANAAN, INTERIOR, HR & RESTOK", ThemeBuilder.JADE, ThemeBuilder.BG_CREAM, 8))
	_title_lbl.text = "Hari %d: %s" % [GameState.day, str(day_cfg.get("title", "Persiapan Pagi"))]

func _compute_total_stock_gap(forecast: Dictionary) -> int:
	var needed: Dictionary = forecast.get("needed", {})
	var gap_sum: int = 0
	for ing in GameData.INGREDIENTS:
		var iid: String = str(ing["id"])
		var req: int = int(needed.get(iid, 0))
		var cur: float = float(GameState.stock.get(iid, 0.0))
		if float(req) > cur:
			gap_sum += int(ceil(float(req) - cur))
	return gap_sum

func _update_impact_banner() -> void:
	if _impact_banner == null:
		return
	var bep: Dictionary = GameState.calculate_bep()
	var forecast: Dictionary = GameState.calculate_stock_forecast()
	var team: Dictionary = GameState.get_team_stats()
	var cur_snap: Dictionary = {
		"day": GameState.day,
		"bep_units": int(bep["bep_units"]),
		"fixed": int(bep["fixed_daily_cost"]),
		"cm": int(bep["avg_cm"]),
		"gap": _compute_total_stock_gap(forecast),
		"speed": int(round(float(team["speed_mult"]) * 100.0)),
	}
	if not _last_snap.is_empty() and int(_last_snap.get("day", -1)) == GameState.day:
		var diffs: Array = []
		var d_fixed: int = int(cur_snap["fixed"]) - int(_last_snap["fixed"])
		var d_cm: int = int(cur_snap["cm"]) - int(_last_snap["cm"])
		var d_bep: int = int(cur_snap["bep_units"]) - int(_last_snap["bep_units"])
		var d_gap: int = int(cur_snap["gap"]) - int(_last_snap["gap"])
		var d_spd: int = int(cur_snap["speed"]) - int(_last_snap["speed"])
		if d_fixed != 0:
			diffs.append("Biaya Tetap %s%s/hr" % ["+" if d_fixed > 0 else "", GameState.format_short_rp(d_fixed)])
		if d_cm != 0:
			diffs.append("Margin %s%s/porsi" % ["+" if d_cm > 0 else "", GameState.format_short_rp(d_cm)])
		if d_bep != 0:
			diffs.append("BEP %d -> %d porsi" % [int(_last_snap["bep_units"]), int(cur_snap["bep_units"])])
		if d_gap != 0:
			diffs.append("Kurang Stok %d -> %d unit" % [int(_last_snap["gap"]), int(cur_snap["gap"])])
		if d_spd != 0:
			diffs.append("Kecepatan Tim %d%% -> %d%%" % [int(_last_snap["speed"]), int(cur_snap["speed"])])
		if not diffs.is_empty():
			_impact_lbl.text = "Dampak Keputusan: " + " • ".join(diffs)
			_impact_banner.visible = true
			ThemeBuilder.pulse_control(_impact_banner)
	elif int(_last_snap.get("day", -1)) != GameState.day:
		_impact_banner.visible = false
	_last_snap = cur_snap

func _rebuild_tab_bar() -> void:
	_tab_buttons.clear()
	for c in _prio_bar.get_children():
		_prio_bar.remove_child(c)
		c.queue_free()
	for c in _exp_bar.get_children():
		_exp_bar.remove_child(c)
		c.queue_free()

	var day_cfg: Dictionary = GameState.get_day_config()
	var has_ba_task: bool = (day_cfg.get("ba_task", null) != null)
	var need_task: bool = (GameState.mode == "story" and has_ba_task and GameState.ba_task_choice.is_empty())
	var promote_interior: bool = (GameState.mode == "sandbox" and GameState.placed_furniture.is_empty())
	var forecast: Dictionary = GameState.calculate_stock_forecast()
	var stock_gap: int = _compute_total_stock_gap(forecast)
	var inv_total: int = 0
	for v in GameState.furniture_inventory.values():
		inv_total += int(v)

	var interior_tab: Dictionary = EXPANSION_TABS[1]
	var prio_list: Array = []
	for t in PRIORITY_TABS:
		var tid: String = str(t["id"])
		if tid == "batask":
			if has_ba_task:
				prio_list.append(t)
			continue
		if tid == "supply" and promote_interior:
			prio_list.append(interior_tab)
		prio_list.append(t)

	var exp_list: Array = []
	for t in EXPANSION_TABS:
		var tid: String = str(t["id"])
		if tid == "interior" and promote_interior:
			continue
		exp_list.append(t)

	for t in prio_list:
		var tid: String = str(t["id"])
		var b: Button = Button.new()
		var suffix: String = ""
		if tid == "batask" and need_task:
			suffix = " [WAJIB]"
		elif tid == "interior" and promote_interior:
			suffix = " [WAJIB]"
		elif tid == "supply" and stock_gap > 0:
			suffix = " (-%d)" % stock_gap
		b.text = "%s%s" % [str(t["label"]), suffix]
		b.icon = PixelAtlas.get_icon(str(t.get("icon_id", "clipboard")))
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.clip_text = false
		ThemeBuilder.style_button(b, "tab_active" if active_tab == tid else "tab_inactive", true)
		b.add_theme_font_size_override("font_size", 12)
		b.pressed.connect(func():
			if active_tab == tid:
				return
			SoundFX.play_click()
			active_tab = tid
			if _content_sc != null:
				_content_sc.scroll_vertical = 0
			refresh()
		)
		_prio_bar.add_child(b)
		_tab_buttons.append(b)

	for t in exp_list:
		var tid: String = str(t["id"])
		var b: Button = Button.new()
		var suffix: String = ""
		if tid == "hr":
			suffix = " (%d)" % GameState.employees.size()
		elif tid == "empire":
			suffix = " (%d)" % (1 + GameState.branches.size())
		elif tid == "interior" and inv_total > 0:
			suffix = " (+%d)" % inv_total
		b.text = "%s%s" % [str(t["label"]), suffix]
		b.icon = PixelAtlas.get_icon(str(t.get("icon_id", "chair")))
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.clip_text = false
		ThemeBuilder.style_button(b, "tab_active" if active_tab == tid else "tab_inactive", true)
		b.add_theme_font_size_override("font_size", 12)
		b.pressed.connect(func():
			if active_tab == tid:
				return
			SoundFX.play_click()
			active_tab = tid
			if _content_sc != null:
				_content_sc.scroll_vertical = 0
			refresh()
		)
		_exp_bar.add_child(b)
		_tab_buttons.append(b)

func _make_kv_row(k_txt: String, v_txt: String, v_col: Color = ThemeBuilder.TEXT_LIGHT, mono_val: bool = true) -> HBoxContainer:
	var hb: HBoxContainer = HBoxContainer.new()
	hb.add_theme_constant_override("separation", 6)
	var kl: Label = ThemeBuilder.make_label(k_txt, 12, ThemeBuilder.TEXT_MUTED, true)
	kl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hb.add_child(kl)
	var vl: Label = (
		ThemeBuilder.make_mono_label(v_txt, 12, v_col, 700, false)
		if mono_val
		else ThemeBuilder.make_bold_label(v_txt, 12, v_col, true)
	)
	vl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	hb.add_child(vl)
	return hb

func _rebuild_sidebar() -> void:
	for c in _side_vb.get_children():
		c.queue_free()

	var day_cfg: Dictionary = GameState.get_day_config()
	var wid: String = str(day_cfg.get("weather", "normal"))
	var weather: Dictionary = GameData.WEATHER_TYPES.get(wid, GameData.WEATHER_TYPES["normal"])
	var forecast: Dictionary = GameState.calculate_stock_forecast()
	var bep: Dictionary = GameState.calculate_bep()
	var eff: Dictionary = GameState.get_furniture_effects()
	var team: Dictionary = GameState.get_team_stats()
	var bond_fx: Dictionary = GameState.get_bond_effects()

	# CARD 1: WARTA PECINAN RAYA (Warm Cream Paper #F4E7CB + #2C1B12 dark ink + weather-favored menu pills)
	var warta_card: PanelContainer = ThemeBuilder.make_warta_card(12)
	var wvb: VBoxContainer = VBoxContainer.new()
	wvb.add_theme_constant_override("separation", 6)

	var mast_hb: HBoxContainer = HBoxContainer.new()
	var mast_l: HBoxContainer = PixelAtlas.make_icon_label_row("scroll", "WARTA PECINAN RAYA", 11, Color("#6B2412"), 14)
	mast_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	mast_hb.add_child(mast_l)
	mast_hb.add_child(ThemeBuilder.make_mono_label("EDISI HARI %d" % GameState.day, 11, Color("#6B2412")))
	wvb.add_child(mast_hb)

	var rule1: ColorRect = ColorRect.new()
	rule1.custom_minimum_size = Vector2(0, 2)
	rule1.color = Color("#5C3418")
	wvb.add_child(rule1)

	var hl_idx: int = (maxi(1, GameState.day) - 1) % WARTA_HEADLINES.size()
	var headline_txt: String = str(WARTA_HEADLINES[hl_idx])
	wvb.add_child(ThemeBuilder.make_bold_label(headline_txt, 13, Color("#211309"), true))

	if not GameState.market_news.is_empty():
		wvb.add_child(ThemeBuilder.make_label(PixelAtlas.strip_emojis(GameState.market_news), 11, Color("#4A2B18"), true))

	wvb.add_child(ThemeBuilder.make_bold_label("MENU PALING DICARI CUACA INI:", 10, Color("#6B2412"), false))
	var hot_flow: HFlowContainer = HFlowContainer.new()
	hot_flow.add_theme_constant_override("h_separation", 5)
	hot_flow.add_theme_constant_override("v_separation", 5)
	var hot_count: int = 0
	for m in GameData.MENUS:
		var mid: String = str(m["id"])
		if not bool(GameState.enabled_menus.get(mid, false)):
			continue
		var mtemp: String = str(m.get("temp", "warm"))
		var matches_w: bool = (wid == "rain" and mtemp == "warm") or (wid == "hot" and mtemp == "cold") or (wid != "rain" and wid != "hot" and bool(m.get("core", false)))
		if not matches_w:
			continue
		var pill: PanelContainer = PanelContainer.new()
		var psb: StyleBoxFlat = StyleBoxFlat.new()
		psb.bg_color = Color(1.0, 0.99, 0.95, 0.92)
		psb.border_color = Color("#9C6638")
		psb.set_border_width_all(1)
		psb.set_corner_radius_all(8)
		psb.content_margin_left = 5
		psb.content_margin_right = 7
		psb.content_margin_top = 2
		psb.content_margin_bottom = 2
		pill.add_theme_stylebox_override("panel", psb)
		var phb: HBoxContainer = HBoxContainer.new()
		phb.add_theme_constant_override("separation", 4)
		phb.add_child(PixelAtlas.make_icon_rect("menu_" + mid, 18))
		phb.add_child(ThemeBuilder.make_bold_label(str(m["name"]), 11, ThemeBuilder.TEXT_DARK, false))
		pill.add_child(phb)
		hot_flow.add_child(pill)
		hot_count += 1
		if hot_count >= 3:
			break
	wvb.add_child(hot_flow)
	warta_card.add_child(wvb)
	_side_vb.add_child(warta_card)

	# CARD 2: PRAKIRAAN CUACA & PERMINTAAN (Info Blue border #8CB8DE + 3 ratio/forecast badges)
	var wx_card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_PANEL, ThemeBuilder.INFO, 12)
	var wx_vb: VBoxContainer = VBoxContainer.new()
	wx_vb.add_theme_constant_override("separation", 7)

	var wx_hdr: HBoxContainer = HBoxContainer.new()
	var wx_t: HBoxContainer = PixelAtlas.make_icon_label_row("weather_" + wid, "Prakiraan Cuaca & Permintaan", 13, ThemeBuilder.GOLD_BRIGHT, 16)
	wx_t.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	wx_hdr.add_child(wx_t)
	wx_hdr.add_child(ThemeBuilder.make_mono_label(str(weather["temp"]), 12, ThemeBuilder.GOLD_BRIGHT))
	wx_vb.add_child(wx_hdr)
	wx_vb.add_child(HSeparator.new())
	wx_vb.add_child(ThemeBuilder.make_label("%s — %s" % [str(weather["name"]), str(weather["desc"])], 12, ThemeBuilder.TEXT_LIGHT, true))

	var wx_chips: HFlowContainer = HFlowContainer.new()
	wx_chips.add_theme_constant_override("h_separation", 5)
	wx_chips.add_theme_constant_override("v_separation", 5)
	var dine_pct: int = int(round(float(weather.get("dine_in_ratio", 0.6)) * 100.0))
	var take_pct: int = int(round(float(weather.get("take_out_ratio", 0.4)) * 100.0))
	wx_chips.add_child(ThemeBuilder.make_badge("Dine-In %d%%" % dine_pct, ThemeBuilder.JADE, ThemeBuilder.BG_CREAM))
	wx_chips.add_child(ThemeBuilder.make_badge("Bungkus %d%%" % take_pct, Color("#6B4B12"), ThemeBuilder.GOLD_BRIGHT))
	wx_chips.add_child(ThemeBuilder.make_badge("Estimasi ~%d Tamu" % int(forecast["expected_customers"]), ThemeBuilder.JADE, ThemeBuilder.BG_CREAM))
	wx_vb.add_child(wx_chips)
	wx_card.add_child(wx_vb)
	_side_vb.add_child(wx_card)

	# CARD 3: RINGKASAN TITIK IMPAS (BEP) (Brass border #D9A441 + structured key-value + jade BEP target box)
	var bep_card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_PANEL, ThemeBuilder.BRASS, 12)
	var bep_vb: VBoxContainer = VBoxContainer.new()
	bep_vb.add_theme_constant_override("separation", 5)

	var bep_hdr: HBoxContainer = HBoxContainer.new()
	var bep_t: HBoxContainer = PixelAtlas.make_icon_label_row("ledger", "Ringkasan Titik Impas (BEP)", 13, ThemeBuilder.GOLD_BRIGHT, 16)
	bep_t.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bep_hdr.add_child(bep_t)
	bep_hdr.add_child(BaGlossary.make_term_label("bep", "BEP", 11))
	bep_vb.add_child(bep_hdr)
	bep_vb.add_child(HSeparator.new())
	bep_vb.add_child(ThemeBuilder.make_label("BEP = minimal porsi biar modal balik", 11, Color("#FFE599"), true))

	var daily_opex: int = GameData.DAILY_BASE_OPEX + int(bep.get("furniture_upkeep", 0))
	bep_vb.add_child(_make_kv_row("Total Biaya Tetap Harian", GameState.format_rp(int(bep["fixed_daily_cost"])), ThemeBuilder.GOLD_BRIGHT))
	bep_vb.add_child(_make_kv_row("• Gaji Karyawan (%d staf)" % GameState.employees.size(), "%s/hr" % GameState.format_short_rp(int(bep["payroll"])), ThemeBuilder.TEXT_LIGHT))
	bep_vb.add_child(_make_kv_row("• OpEx & Listrik Alat", "%s/hr" % GameState.format_short_rp(daily_opex), ThemeBuilder.TEXT_LIGHT))
	if int(bep.get("rent_pro_rata", 0)) > 0:
		bep_vb.add_child(_make_kv_row("• Pro-Rata Sewa Mingguan", "%s/hr" % GameState.format_short_rp(int(bep["rent_pro_rata"])), ThemeBuilder.WARNING))
	bep_vb.add_child(_make_kv_row("Untung/Porsi (Margin)", "%s/porsi" % GameState.format_rp(int(bep["avg_cm"])), ThemeBuilder.STATUS_GOOD))

	var bep_hl: PanelContainer = ThemeBuilder.make_card(Color(0.14, 0.43, 0.33, 0.24), ThemeBuilder.JADE_GLOW, 8, 1, 6)
	var bhl_hb: HBoxContainer = HBoxContainer.new()
	var bhl_k: Label = ThemeBuilder.make_bold_label("Target BEP:", 12, ThemeBuilder.TEXT_LIGHT, false)
	bhl_k.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bhl_hb.add_child(bhl_k)
	bhl_hb.add_child(ThemeBuilder.make_mono_label("%d porsi (%s)" % [int(bep["bep_units"]), GameState.format_short_rp(int(bep["bep_revenue"]))], 13, ThemeBuilder.STATUS_GOOD))
	bep_hl.add_child(bhl_hb)
	bep_vb.add_child(bep_hl)

	var gflow: HFlowContainer = HFlowContainer.new()
	gflow.add_theme_constant_override("h_separation", 6)
	gflow.add_theme_constant_override("v_separation", 3)
	for term_id in ["hpp_live", "margin_kontribusi", "opex", "fifo"]:
		gflow.add_child(BaGlossary.make_term_label(str(term_id), "", 10))
	bep_vb.add_child(gflow)

	bep_card.add_child(bep_vb)
	_side_vb.add_child(bep_card)

	# CARD 4: RINGKASAN OPERASIONAL RUKO (Teak panel + structured key-value stats)
	var ruko_card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_PANEL, ThemeBuilder.WOOD_BEVEL, 12)
	var rvb: VBoxContainer = VBoxContainer.new()
	rvb.add_theme_constant_override("separation", 5)

	rvb.add_child(PixelAtlas.make_icon_label_row("home", "Ringkasan Operasional Ruko", 13, ThemeBuilder.GOLD_BRIGHT, 16))
	rvb.add_child(HSeparator.new())

	var speed_pct: int = int(round(float(team["speed_mult"]) * 100.0))
	var cond_pct: int = int(team["avg_condition_pct"])
	var cond_col: Color = ThemeBuilder.STATUS_GOOD if cond_pct >= 85 else (ThemeBuilder.GOLD_BRIGHT if cond_pct >= 70 else ThemeBuilder.STATUS_DANGER)
	var waste_prot: int = int(round((1.0 - (1.0 - float(eff["waste_reduction"])) * (1.0 - float(team["waste_reduction"]))) * 100.0))
	var roles_list: Array = []
	for r in team.get("active_roles", []):
		roles_list.append(str(r["label"]))
	var roles_str: String = ", ".join(roles_list) if not roles_list.is_empty() else "Solo (Awen)"

	rvb.add_child(_make_kv_row("Meja & Kursi", "%d Slot (%d kursi)" % [GameState.get_table_capacity(), int(eff["total_seats"])], ThemeBuilder.TEXT_LIGHT))
	rvb.add_child(_make_kv_row("Furnitur Terpasang", "%d / 21 petak" % GameState.placed_furniture.size(), ThemeBuilder.TEXT_LIGHT))
	rvb.add_child(_make_kv_row("Kecepatan Tim", "%d%%" % speed_pct, ThemeBuilder.STATUS_GOOD))
	rvb.add_child(_make_kv_row("Kondisi Tim", "%d%% (%d/%d)" % [cond_pct, int(team.get("avg_stamina", 100)), int(team.get("avg_morale", 100))], cond_col))
	rvb.add_child(_make_kv_row("Peran Aktif", roles_str, Color("#B7FFD8"), false))
	rvb.add_child(_make_kv_row("Proteksi Waste (FIFO)", "-%d%%" % waste_prot, ThemeBuilder.TEXT_LIGHT))
	rvb.add_child(_make_kv_row("Karyawan / Cabang", "%d staf | %d cbg" % [GameState.employees.size(), GameState.branches.size()], ThemeBuilder.TEXT_LIGHT))
	rvb.add_child(_make_kv_row("Utang Bank / Ikatan", "%s | %d/5" % [GameState.format_short_rp(GameState.get_total_bank_debt()), int(bond_fx["unlocked_count"])], ThemeBuilder.GOLD_BRIGHT))

	if GameState.mode == "sandbox":
		var next_rent: int = GameState.get_endless_weekly_rent()
		var next_rent_day: int = int(ceil(float(GameState.day) / 7.0)) * 7
		rvb.add_child(_make_kv_row("Sewa Berikutnya", "H%d (%s)" % [next_rent_day, GameState.format_short_rp(next_rent)], ThemeBuilder.WARNING))
		rvb.add_child(_make_kv_row("Skor Endless", str(GameState.endless_score), ThemeBuilder.STATUS_GOOD))
	else:
		rvb.add_child(_make_kv_row("Target Solvabilitas H7", GameState.format_rp(GameData.BANK_TARGET_KAS), ThemeBuilder.GOLD_BRIGHT))

	ruko_card.add_child(rvb)
	_side_vb.add_child(ruko_card)

func _update_open_button() -> void:
	var day_cfg: Dictionary = GameState.get_day_config()
	var need_task: bool = (GameState.mode == "story" and day_cfg.get("ba_task", null) != null and GameState.ba_task_choice.is_empty())
	var close_lbl: String = "06:30–12:00" if int(day_cfg.get("close_hour", 17)) <= 12 else "06:30–17:00"
	if need_task:
		_open_btn.text = "Pilih 1 keputusan dulu ->"
		_open_btn.icon = PixelAtlas.get_icon("warning")
		_open_btn.tooltip_text = "Pilih 1 keputusan harian di tab Tugas BA sebelum membuka kedai."
		_open_btn.disabled = true
		ThemeBuilder.style_button(_open_btn, "decision_lock")
	elif GameState.get_table_capacity() <= 0:
		_open_btn.text = "Pasang minimal 1 meja!"
		_open_btn.icon = PixelAtlas.get_icon("warning")
		_open_btn.tooltip_text = "Buka tab Interior dan pasang minimal 1 meja untuk melayani tamu."
		_open_btn.disabled = true
		ThemeBuilder.style_button(_open_btn, "danger")
	else:
		_open_btn.text = "BUKA KEDAI (%s) ->" % close_lbl
		_open_btn.icon = PixelAtlas.get_icon("coffee")
		_open_btn.tooltip_text = "Buka kedai untuk memulai operasional harian."
		_open_btn.disabled = false
		ThemeBuilder.style_button(_open_btn, "primary")

func _on_open_shop() -> void:
	SoundFX.play_success()
	open_shop_requested.emit()
