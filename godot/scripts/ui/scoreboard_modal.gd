class_name ScoreboardModal
extends ColorRect
## KOHPITIAM — Endless Hardcore Scoreboard Modal (1:1 Parity with css/modals.css & screens.js)
## Features: 3-Box Stats Strip, Structured Table Header, SQLite + Local Fallback, Search, Rank Pills & Tween Transitions

var _modal_holder: MarginContainer
var _content_vb: VBoxContainer
var _source_badge: PanelContainer
var _source_lbl: Label
var _stat_count_lbl: Label
var _stat_champ_lbl: Label
var _search_in: LineEdit
var _status_lbl: Label
var _current_query: String = ""

func _ready() -> void:
	color = Color(0.08, 0.05, 0.04, 0.84)
	set_anchors_preset(Control.PRESET_FULL_RECT)
	visible = false
	_build_shell()

func open_modal() -> void:
	_current_query = ""
	if _search_in != null:
		_search_in.text = ""
	_render_rows(ScoreboardStore.get_top_scores(100, ""), ScoreboardStore.last_source, ScoreboardStore.records.size())
	ThemeBuilder.animate_modal_open(self, _modal_holder)
	_fetch_live()

func close_modal() -> void:
	ThemeBuilder.animate_modal_close(self, _modal_holder)

func _build_shell() -> void:
	_modal_holder = MarginContainer.new()
	_modal_holder.set_anchors_preset(Control.PRESET_FULL_RECT)
	_modal_holder.add_theme_constant_override("margin_left", 64)
	_modal_holder.add_theme_constant_override("margin_right", 64)
	_modal_holder.add_theme_constant_override("margin_top", 26)
	_modal_holder.add_theme_constant_override("margin_bottom", 26)
	add_child(_modal_holder)

	var panel: PanelContainer = ThemeBuilder.make_modal_panel(18, ThemeBuilder.WOOD_HI)
	_modal_holder.add_child(panel)

	var vb: VBoxContainer = VBoxContainer.new()
	vb.add_theme_constant_override("separation", 10)
	panel.add_child(vb)

	# 1. Header Row (matches Web index.html #modal-scoreboard)
	var hdr: HBoxContainer = HBoxContainer.new()
	hdr.add_theme_constant_override("separation", 10)
	var h_left: VBoxContainer = VBoxContainer.new()
	h_left.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h_left.add_theme_constant_override("separation", 4)
	var b_wrap: HBoxContainer = HBoxContainer.new()
	b_wrap.add_child(ThemeBuilder.make_pixel_badge("PAPAN PERINGKAT ENDLESS", Color("#6B4B12"), ThemeBuilder.GOLD_BRIGHT, 8))
	h_left.add_child(b_wrap)
	h_left.add_child(PixelAtlas.make_icon_label_row("trophy", "Scoreboard Mode Endless Hardcore", 17, ThemeBuilder.GOLD_BRIGHT, 18, true))
	hdr.add_child(h_left)

	var close_b: Button = Button.new()
	close_b.text = "Tutup"
	ThemeBuilder.style_button(close_b, "secondary", true)
	close_b.pressed.connect(func(): SoundFX.play_click(); close_modal())
	hdr.add_child(close_b)
	vb.add_child(hdr)
	vb.add_child(HSeparator.new())

	# 2. 3-Box Stats Strip (matches Web .sb-stats-strip)
	var stats_hb: HBoxContainer = HBoxContainer.new()
	stats_hb.add_theme_constant_override("separation", 10)

	var s1: PanelContainer = ThemeBuilder.make_card(Color("#20140E"), ThemeBuilder.WOOD_BEVEL, 10, 1, 9)
	s1.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var s1_vb: VBoxContainer = VBoxContainer.new()
	s1_vb.add_theme_constant_override("separation", 3)
	s1_vb.add_child(ThemeBuilder.make_bold_label("TOTAL PEMAIN TERCATAT", 10, ThemeBuilder.TEXT_MUTED, false))
	_stat_count_lbl = ThemeBuilder.make_mono_label("0 Skor", 16, ThemeBuilder.GOLD_BRIGHT)
	s1_vb.add_child(_stat_count_lbl)
	s1.add_child(s1_vb)
	stats_hb.add_child(s1)

	var s2: PanelContainer = ThemeBuilder.make_card(Color("#20140E"), ThemeBuilder.WOOD_BEVEL, 10, 1, 9)
	s2.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var s2_vb: VBoxContainer = VBoxContainer.new()
	s2_vb.add_theme_constant_override("separation", 3)
	s2_vb.add_child(ThemeBuilder.make_bold_label("JUARA #1 SAAT INI", 10, ThemeBuilder.TEXT_MUTED, false))
	_stat_champ_lbl = ThemeBuilder.make_mono_label("Belum ada", 14, ThemeBuilder.GOLD_BRIGHT, 700, true)
	s2_vb.add_child(_stat_champ_lbl)
	s2.add_child(s2_vb)
	stats_hb.add_child(s2)

	var s3: PanelContainer = ThemeBuilder.make_card(Color("#20140E"), ThemeBuilder.WOOD_BEVEL, 10, 1, 9)
	s3.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var s3_vb: VBoxContainer = VBoxContainer.new()
	s3_vb.add_theme_constant_override("separation", 4)
	s3_vb.add_child(ThemeBuilder.make_bold_label("STATUS PENYIMPANAN", 10, ThemeBuilder.TEXT_MUTED, false))
	var src_wrap: HBoxContainer = HBoxContainer.new()
	_source_badge = PanelContainer.new()
	_source_lbl = ThemeBuilder.make_bold_label("Lokal", 11, ThemeBuilder.BG_CREAM, false)
	_source_badge.add_child(_source_lbl)
	_style_source_badge("local")
	src_wrap.add_child(_source_badge)
	s3_vb.add_child(src_wrap)
	s3.add_child(s3_vb)
	stats_hb.add_child(s3)

	vb.add_child(stats_hb)

	# 3. Search & Refresh Bar (matches Web .sb-search-bar)
	var bar: HBoxContainer = HBoxContainer.new()
	bar.add_theme_constant_override("separation", 8)
	_search_in = LineEdit.new()
	_search_in.placeholder_text = "Cari nama pemain di database..."
	_search_in.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_search_in.text_submitted.connect(func(txt: String):
		_current_query = txt.strip_edges()
		_fetch_live()
	)
	bar.add_child(_search_in)

	var search_b: Button = Button.new()
	search_b.text = "Cari"
	search_b.icon = PixelAtlas.get_icon("compass")
	ThemeBuilder.style_button(search_b, "primary", true)
	search_b.pressed.connect(func():
		SoundFX.play_click()
		_current_query = _search_in.text.strip_edges()
		_fetch_live()
	)
	bar.add_child(search_b)

	var reset_b: Button = Button.new()
	reset_b.text = "Reset"
	ThemeBuilder.style_button(reset_b, "secondary", true)
	reset_b.pressed.connect(func():
		SoundFX.play_click()
		_search_in.text = ""
		_current_query = ""
		_fetch_live()
	)
	bar.add_child(reset_b)

	var ref_b: Button = Button.new()
	ref_b.text = "↺ Muat Ulang"
	ThemeBuilder.style_button(ref_b, "secondary", true)
	ref_b.pressed.connect(func():
		SoundFX.play_click()
		_fetch_live()
	)
	bar.add_child(ref_b)
	vb.add_child(bar)

	_status_lbl = ThemeBuilder.make_label("Memeriksa server SQLite (localhost:8080)...", 11, ThemeBuilder.TEXT_MUTED, true)
	vb.add_child(_status_lbl)

	# 4. Structured Scoreboard Table Frame (matches Web .sb-table-wrap)
	var tbl_frame: PanelContainer = ThemeBuilder.make_card(Color("#1A110C"), ThemeBuilder.WOOD_BEVEL, 0, 2, 8)
	tbl_frame.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var tbl_vb: VBoxContainer = VBoxContainer.new()
	tbl_vb.add_theme_constant_override("separation", 0)

	# Sticky Table Header Row
	var thead: PanelContainer = PanelContainer.new()
	var th_sb: StyleBoxFlat = StyleBoxFlat.new()
	th_sb.bg_color = Color("#261912")
	th_sb.border_color = Color(0.85, 0.64, 0.25, 0.35)
	th_sb.border_width_bottom = 1
	th_sb.content_margin_left = 10
	th_sb.content_margin_right = 10
	th_sb.content_margin_top = 7
	th_sb.content_margin_bottom = 7
	thead.add_theme_stylebox_override("panel", th_sb)
	var th_hb: HBoxContainer = HBoxContainer.new()
	th_hb.add_theme_constant_override("separation", 8)
	var cols: Array = [
		["#", 40, false],
		["NAMA PEMAIN", 0, true],
		["RANK", 48, false],
		["SKOR", 90, false],
		["HARI", 54, false],
		["TAMU", 54, false],
		["KRISIS", 54, false],
		["STATUS AKHIR", 126, false],
		["TANGGAL", 112, false],
	]
	for col_def in cols:
		var cl: Label = ThemeBuilder.make_bold_label(str(col_def[0]), 11, ThemeBuilder.TEXT_MUTED, false)
		if bool(col_def[2]):
			cl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		else:
			cl.custom_minimum_size = Vector2(float(col_def[1]), 0)
		th_hb.add_child(cl)
	thead.add_child(th_hb)
	tbl_vb.add_child(thead)

	var sc: ScrollContainer = ScrollContainer.new()
	sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_content_vb = VBoxContainer.new()
	_content_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_content_vb.add_theme_constant_override("separation", 0)
	sc.add_child(_content_vb)
	tbl_vb.add_child(sc)

	tbl_frame.add_child(tbl_vb)
	vb.add_child(tbl_frame)

func _style_source_badge(source: String) -> void:
	if _source_badge == null or _source_lbl == null:
		return
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.set_corner_radius_all(99)
	sb.content_margin_left = 9
	sb.content_margin_right = 9
	sb.content_margin_top = 3
	sb.content_margin_bottom = 3
	if source == "sqlite":
		sb.bg_color = Color(0.14, 0.43, 0.33, 0.28)
		sb.border_color = ThemeBuilder.JADE_GLOW
		sb.set_border_width_all(1)
		_source_lbl.text = "SQLite DB (server.py)"
		_source_lbl.add_theme_color_override("font_color", ThemeBuilder.STATUS_GOOD)
	else:
		sb.bg_color = Color(0.85, 0.64, 0.25, 0.20)
		sb.border_color = ThemeBuilder.BRASS
		sb.set_border_width_all(1)
		_source_lbl.text = "Penyimpanan Lokal"
		_source_lbl.add_theme_color_override("font_color", Color("#FFE28A"))
	_source_badge.add_theme_stylebox_override("panel", sb)

func _fetch_live() -> void:
	if _status_lbl != null:
		_status_lbl.text = "Menghubungi server SQLite..."
	ScoreboardStore.fetch_scoreboard_async(100, _current_query, func(res: Dictionary):
		if not is_inside_tree():
			return
		var src: String = str(res.get("source", "local"))
		var list: Array = res.get("scores", [])
		var total: int = int(res.get("total_count", list.size()))
		_render_rows(list, src, total)
	)

func refresh() -> void:
	_render_rows(ScoreboardStore.get_top_scores(100, _current_query), ScoreboardStore.last_source, ScoreboardStore.records.size())

func _render_rows(rows: Array, source: String, total_count: int) -> void:
	if _content_vb == null:
		return
	_style_source_badge(source)
	if _stat_count_lbl != null:
		_stat_count_lbl.text = "%d Skor" % total_count
	if _stat_champ_lbl != null and _current_query.is_empty():
		if not rows.is_empty():
			var top: Dictionary = rows[0]
			_stat_champ_lbl.text = "%s (%d)" % [str(top.get("player_name", "Awen")), int(top.get("score", 0))]
		else:
			_stat_champ_lbl.text = "Belum ada"
	if _status_lbl != null:
		var src_txt: String = "Terhubung ke SQLite server.py (localhost:8080)" if source == "sqlite" else "Mode Offline (server.py tidak aktif — menampilkan skor lokal, maks 200)"
		var q_txt: String = (" • Filter: \"%s\"" % _current_query) if not _current_query.is_empty() else ""
		_status_lbl.text = "%s • Total %d catatan%s" % [src_txt, total_count, q_txt]

	for c in _content_vb.get_children():
		c.queue_free()

	if rows.is_empty():
		var empty_pad: MarginContainer = MarginContainer.new()
		empty_pad.add_theme_constant_override("margin_left", 16)
		empty_pad.add_theme_constant_override("margin_right", 16)
		empty_pad.add_theme_constant_override("margin_top", 24)
		empty_pad.add_theme_constant_override("margin_bottom", 24)
		var empty_msg: String = (
			"Tidak ada pemain dengan nama \"%s\"." % _current_query
			if not _current_query.is_empty()
			else "Belum ada rekor Mode Endless Hardcore. Mainkan Mode Endless dan catat skor terbaikmu!"
		)
		var el: Label = ThemeBuilder.make_label(empty_msg, 13, ThemeBuilder.TEXT_MUTED, true)
		el.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		empty_pad.add_child(el)
		_content_vb.add_child(empty_pad)
		return

	for i in range(rows.size()):
		var r: Dictionary = rows[i]
		var pos: int = int(r.get("position", i + 1))
		var is_top: bool = (pos == 1)

		var row_panel: PanelContainer = PanelContainer.new()
		var rsb: StyleBoxFlat = StyleBoxFlat.new()
		rsb.bg_color = Color(0.85, 0.64, 0.25, 0.14) if is_top else (Color("#1F150F") if i % 2 == 0 else Color("#1A110C"))
		rsb.border_color = Color(1.0, 1.0, 1.0, 0.06)
		rsb.border_width_bottom = 1
		rsb.content_margin_left = 10
		rsb.content_margin_right = 10
		rsb.content_margin_top = 7
		rsb.content_margin_bottom = 7
		row_panel.add_theme_stylebox_override("panel", rsb)

		var hb: HBoxContainer = HBoxContainer.new()
		hb.add_theme_constant_override("separation", 8)

		var pos_lbl: Label = ThemeBuilder.make_mono_label("#%d" % pos, 13, ThemeBuilder.STATUS_GOLD if is_top else ThemeBuilder.TEXT_LIGHT)
		pos_lbl.custom_minimum_size = Vector2(40, 0)
		hb.add_child(pos_lbl)

		var nm_lbl: Label = ThemeBuilder.make_bold_label(str(r.get("player_name", "Awen")), 13, Color("#FFE066") if is_top else ThemeBuilder.TEXT_LIGHT, false)
		nm_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		nm_lbl.clip_text = true
		nm_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		hb.add_child(nm_lbl)

		var rcode: String = str(r.get("rank", "D"))
		var rcol: Color = Color(str(r.get("rank_color", ScoreboardStore.get_rank_color_for(rcode))))
		var r_wrap: CenterContainer = CenterContainer.new()
		r_wrap.custom_minimum_size = Vector2(48, 0)
		var r_pill: PanelContainer = ThemeBuilder.make_card(Color(rcol.r * 0.25, rcol.g * 0.25, rcol.b * 0.25, 1.0), rcol, 3, 1, 5)
		var r_lbl: Label = ThemeBuilder.make_mono_label(rcode, 11, rcol)
		r_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		r_pill.add_child(r_lbl)
		r_wrap.add_child(r_pill)
		hb.add_child(r_wrap)

		var score_lbl: Label = ThemeBuilder.make_mono_label(str(int(r.get("score", 0))), 13, Color("#FFE066") if is_top else ThemeBuilder.TEXT_LIGHT)
		score_lbl.custom_minimum_size = Vector2(90, 0)
		hb.add_child(score_lbl)

		var days_lbl: Label = ThemeBuilder.make_mono_label("%d Hr" % int(r.get("days", 1)), 12, ThemeBuilder.TEXT_MUTED)
		days_lbl.custom_minimum_size = Vector2(54, 0)
		hb.add_child(days_lbl)

		var srv_lbl: Label = ThemeBuilder.make_mono_label(str(int(r.get("served", 0))), 12, ThemeBuilder.TEXT_MUTED)
		srv_lbl.custom_minimum_size = Vector2(54, 0)
		hb.add_child(srv_lbl)

		var mg_lbl: Label = ThemeBuilder.make_mono_label(str(int(r.get("mg_wins", 0))), 12, ThemeBuilder.TEXT_MUTED)
		mg_lbl.custom_minimum_size = Vector2(54, 0)
		hb.add_child(mg_lbl)

		var badge_info: Dictionary = ScoreboardStore.get_fail_reason_badge(str(r.get("reason", "bankrupt")))
		var rsn_wrap: HBoxContainer = HBoxContainer.new()
		rsn_wrap.custom_minimum_size = Vector2(126, 0)
		var rsn_chip: PanelContainer = ThemeBuilder.make_card(badge_info["bg"] as Color, Color(0, 0, 0, 0), 3, 0, 5)
		var rsn_lbl: Label = ThemeBuilder.make_bold_label(str(badge_info["text"]), 11, badge_info["fg"] as Color, false)
		rsn_chip.add_child(rsn_lbl)
		rsn_wrap.add_child(rsn_chip)
		hb.add_child(rsn_wrap)

		var dt_lbl: Label = ThemeBuilder.make_mono_label(str(r.get("date", "-")), 11, ThemeBuilder.TEXT_MUTED)
		dt_lbl.custom_minimum_size = Vector2(112, 0)
		dt_lbl.clip_text = true
		dt_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		hb.add_child(dt_lbl)

		row_panel.add_child(hb)
		_content_vb.add_child(row_panel)
