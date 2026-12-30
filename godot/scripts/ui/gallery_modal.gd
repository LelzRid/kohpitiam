class_name GalleryModal
extends ColorRect
## KOHPITIAM — Filterable 12 Achievements Trophy Shelf & 11 Endings Collection Tree
## 1:1 Parity with kohpitiam/js/ui/screens.js (renderGalleryModal)

var _modal_holder: MarginContainer
var _content_vb: VBoxContainer
var _active_tab: String = "achievements"

func _ready() -> void:
	color = Color(0.08, 0.05, 0.04, 0.84)
	set_anchors_preset(Control.PRESET_FULL_RECT)
	visible = false
	_build_shell()

func open_modal() -> void:
	refresh()
	ThemeBuilder.animate_modal_open(self, _modal_holder)

func close_modal() -> void:
	ThemeBuilder.animate_modal_close(self, _modal_holder)

func set_active_tab(tab_id: String) -> void:
	_active_tab = tab_id
	refresh()
	ThemeBuilder.animate_tab_swap(_content_vb)

func _build_shell() -> void:
	_modal_holder = MarginContainer.new()
	_modal_holder.set_anchors_preset(Control.PRESET_FULL_RECT)
	_modal_holder.add_theme_constant_override("margin_left", 56)
	_modal_holder.add_theme_constant_override("margin_right", 56)
	_modal_holder.add_theme_constant_override("margin_top", 24)
	_modal_holder.add_theme_constant_override("margin_bottom", 24)
	add_child(_modal_holder)

	var panel: PanelContainer = ThemeBuilder.make_modal_panel(18, ThemeBuilder.WOOD_HI)
	_modal_holder.add_child(panel)

	var vb: VBoxContainer = VBoxContainer.new()
	vb.add_theme_constant_override("separation", 10)
	panel.add_child(vb)

	var hdr: HBoxContainer = HBoxContainer.new()
	hdr.add_theme_constant_override("separation", 10)
	var h_left: VBoxContainer = VBoxContainer.new()
	h_left.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h_left.add_theme_constant_override("separation", 4)
	var b_wrap: HBoxContainer = HBoxContainer.new()
	b_wrap.add_child(ThemeBuilder.make_pixel_badge("TROFI & POHON ENDING", ThemeBuilder.JADE, ThemeBuilder.BG_CREAM, 8))
	h_left.add_child(b_wrap)
	h_left.add_child(PixelAtlas.make_icon_label_row("trophy", "Pencapaian & Koleksi 11 Ending", 17, ThemeBuilder.GOLD_BRIGHT, 18, true))
	hdr.add_child(h_left)

	var close_b: Button = Button.new()
	close_b.text = "Tutup"
	ThemeBuilder.style_button(close_b, "secondary", true)
	close_b.pressed.connect(func():
		SoundFX.play_click()
		close_modal()
	)
	hdr.add_child(close_b)
	vb.add_child(hdr)
	vb.add_child(HSeparator.new())

	var sc: ScrollContainer = ScrollContainer.new()
	sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_content_vb = VBoxContainer.new()
	_content_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_content_vb.add_theme_constant_override("separation", 10)
	sc.add_child(_content_vb)
	vb.add_child(sc)

func refresh() -> void:
	if _content_vb == null:
		return
	for c in _content_vb.get_children():
		c.queue_free()

	var un_ach: Array = GameState.get_unlocked_achievements()
	var un_end: Array = GameState.get_unlocked_endings()

	# Filter Tabs inside .ba-tablet-tabs bar (Cream Active Tab)
	var tab_panel: PanelContainer = ThemeBuilder.make_card(Color("#23160F"), ThemeBuilder.WOOD_BEVEL, 5, 2, 6)
	var tab_hb: HBoxContainer = HBoxContainer.new()
	tab_hb.add_theme_constant_override("separation", 6)
	var b_ach: Button = Button.new()
	b_ach.text = "Pencapaian Trofi (%d / %d)" % [un_ach.size(), GameData.ACHIEVEMENTS.size()]
	b_ach.icon = PixelAtlas.get_icon("star")
	b_ach.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ThemeBuilder.style_button(b_ach, "tab_active" if _active_tab == "achievements" else "tab_inactive", true)
	b_ach.pressed.connect(func():
		if _active_tab == "achievements":
			return
		SoundFX.play_click()
		_active_tab = "achievements"
		refresh()
		ThemeBuilder.animate_tab_swap(_content_vb)
	)
	tab_hb.add_child(b_ach)

	var b_end: Button = Button.new()
	b_end.text = "Koleksi 11 Ending (%d / 11)" % un_end.size()
	b_end.icon = PixelAtlas.get_icon("trophy")
	b_end.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ThemeBuilder.style_button(b_end, "tab_active" if _active_tab == "endings" else "tab_inactive", true)
	b_end.pressed.connect(func():
		if _active_tab == "endings":
			return
		SoundFX.play_click()
		_active_tab = "endings"
		refresh()
		ThemeBuilder.animate_tab_swap(_content_vb)
	)
	tab_hb.add_child(b_end)
	tab_panel.add_child(tab_hb)
	_content_vb.add_child(tab_panel)

	if _active_tab == "achievements":
		_build_achievements_tab(un_ach)
	else:
		_build_endings_tab(un_end)

func _build_achievements_tab(un_ach: Array) -> void:
	var total: int = maxi(1, GameData.ACHIEVEMENTS.size())
	var pct: int = int(round((float(un_ach.size()) / float(total)) * 100.0))

	# Progress Banner
	_content_vb.add_child(_make_progress_banner(
		"Progres Koleksi Trofi Kedai Hok Seng",
		"%d / %d (%d%%)" % [un_ach.size(), total, pct],
		float(pct),
		Color("#45d19e")
	))

	var ag: GridContainer = GridContainer.new()
	ag.columns = 2
	ag.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ag.add_theme_constant_override("h_separation", 10)
	ag.add_theme_constant_override("v_separation", 10)

	for a in GameData.ACHIEVEMENTS:
		var got: bool = un_ach.has(str(a["id"]))
		var ac: PanelContainer = ThemeBuilder.make_card(
			Color("#1D3328") if got else Color("#241812"),
			ThemeBuilder.STATUS_GOLD if got else ThemeBuilder.WOOD_BEVEL,
			11, 2, 10
		)
		ac.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		if not got:
			ac.modulate = Color(1.0, 1.0, 1.0, 0.66)
		var avb: VBoxContainer = VBoxContainer.new()
		avb.add_theme_constant_override("separation", 5)

		var top_hb: HBoxContainer = HBoxContainer.new()
		top_hb.add_theme_constant_override("separation", 8)
		var icon_box: PanelContainer = ThemeBuilder.make_card(Color("#1A110C"), ThemeBuilder.BRASS if got else ThemeBuilder.WOOD_BEVEL, 5, 1, 8)
		var icon_tr: TextureRect = PixelAtlas.make_texture_rect(PixelAtlas.get_achievement_icon(str(a["id"])), 24)
		if not got:
			icon_tr.modulate = Color(0.45, 0.40, 0.35, 0.75)
		icon_box.add_child(icon_tr)
		top_hb.add_child(icon_box)
		var title_lbl: Label = ThemeBuilder.make_bold_label(str(a["title"]), 13, ThemeBuilder.GOLD_BRIGHT if got else ThemeBuilder.TEXT_MUTED, true)
		title_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		top_hb.add_child(title_lbl)
		top_hb.add_child(ThemeBuilder.make_badge(
			"TERBUKA" if got else "TERKUNCI",
			Color("#6B4B12") if got else Color("#3A281E"),
			ThemeBuilder.GOLD_BRIGHT if got else ThemeBuilder.TEXT_MUTED
		))
		avb.add_child(top_hb)

		avb.add_child(ThemeBuilder.make_label(str(a["desc"]), 12, ThemeBuilder.TEXT_LIGHT if got else Color("#A59584"), true))
		ac.add_child(avb)
		ag.add_child(ac)

	_content_vb.add_child(ag)

func _build_endings_tab(un_end: Array) -> void:
	var pct: int = int(round((float(un_end.size()) / 11.0) * 100.0))
	_content_vb.add_child(_make_progress_banner(
		"Progres Pohon 11 Ending Story Mode (Kas, Percaya, Data & Duel Hari 7)",
		"%d / 11 (%d%%)" % [un_end.size(), pct],
		float(pct),
		ThemeBuilder.GOLD_BRIGHT
	))

	var grid: GridContainer = GridContainer.new()
	grid.columns = 2
	grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	grid.add_theme_constant_override("h_separation", 10)
	grid.add_theme_constant_override("v_separation", 10)

	for i in range(1, 12):
		var e: Dictionary = GameData.get_ending(i)
		var got: bool = un_end.has(i)
		var tone: String = str(e.get("tone", "gold"))
		var badge_bg: Color = ThemeBuilder.BRASS if tone == "gold" else (Color("#B83232") if tone == "danger" else (Color("#2B8A68") if tone == "pos" else Color("#2A6F97")))
		var badge_fg: Color = Color("#1A110C") if tone == "gold" else Color("#FFF7E4")

		var ec: PanelContainer = ThemeBuilder.make_card(
			ThemeBuilder.BG_CARD if got else Color("#221610"),
			ThemeBuilder.BRASS if got else ThemeBuilder.WOOD_BEVEL,
			12, 2, 10
		)
		ec.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		if not got:
			ec.modulate = Color(1.0, 1.0, 1.0, 0.65)
		var evb: VBoxContainer = VBoxContainer.new()
		evb.add_theme_constant_override("separation", 5)

		var eh: HBoxContainer = HBoxContainer.new()
		eh.add_child(ThemeBuilder.make_badge("#%d %s" % [i, str(e["category"])], badge_bg, badge_fg))
		var sp: Control = Control.new()
		sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		eh.add_child(sp)
		eh.add_child(PixelAtlas.make_icon_label_row("star" if got else "warning", "Terbuka" if got else "Terkunci", 11, ThemeBuilder.STATUS_GOOD if got else ThemeBuilder.TEXT_MUTED, 14))
		evb.add_child(eh)

		evb.add_child(ThemeBuilder.make_bold_label(
			str(e["name"]) if got else "??? [Ending #%d Terkunci]" % i,
			14, ThemeBuilder.GOLD_BRIGHT if got else ThemeBuilder.TEXT_MUTED, true
		))
		evb.add_child(ThemeBuilder.make_label("Syarat: " + str(e["condition_text"]), 12, ThemeBuilder.JADE_GLOW, true))
		if got:
			evb.add_child(PixelAtlas.make_icon_label_row("bulb", str(e["lesson"]), 12, Color("#D8F5E8"), 14, true))
		else:
			evb.add_child(ThemeBuilder.make_label("Mainkan Story Mode dan temukan kombinasi strategi bisnis untuk membuka ending ini.", 12, ThemeBuilder.TEXT_MUTED, true))

		ec.add_child(evb)
		grid.add_child(ec)

	_content_vb.add_child(grid)

func _make_progress_banner(title: String, readout: String, pct: float, bar_col: Color) -> PanelContainer:
	var card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.WOOD_BEVEL, 12)
	var vb: VBoxContainer = VBoxContainer.new()
	vb.add_theme_constant_override("separation", 6)

	var hb: HBoxContainer = HBoxContainer.new()
	var tl: Label = ThemeBuilder.make_label(title, 13, ThemeBuilder.TEXT_LIGHT, true)
	tl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hb.add_child(tl)
	hb.add_child(ThemeBuilder.make_mono_label(readout, 13, bar_col))
	vb.add_child(hb)

	var pb: ProgressBar = ProgressBar.new()
	pb.min_value = 0.0
	pb.max_value = 100.0
	pb.value = clampf(pct, 0.0, 100.0)
	pb.show_percentage = false
	pb.custom_minimum_size = Vector2(0, 10)
	var bg_sb: StyleBoxFlat = StyleBoxFlat.new()
	bg_sb.bg_color = Color("#140D09")
	bg_sb.set_corner_radius_all(5)
	pb.add_theme_stylebox_override("background", bg_sb)
	var fill_sb: StyleBoxFlat = StyleBoxFlat.new()
	fill_sb.bg_color = bar_col
	fill_sb.set_corner_radius_all(5)
	pb.add_theme_stylebox_override("fill", fill_sb)
	vb.add_child(pb)

	card.add_child(vb)
	return card
