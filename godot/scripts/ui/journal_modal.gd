class_name JournalModal
extends ColorRect
## KOHPITIAM — Awen's Red Book Journal, 5 Character Bonds with Real Perks & Tutorial Settings
## 1:1 Parity with kohpitiam/js/ui/journalModal.js

signal tutorials_reset_requested
signal toast_requested(msg: String)

var _modal_holder: MarginContainer
var _content_vb: VBoxContainer
var _active_tab: String = "memories"

func _ready() -> void:
	color = Color(0.08, 0.05, 0.04, 0.84)
	set_anchors_preset(Control.PRESET_FULL_RECT)
	visible = false
	_build_shell()

func open_modal() -> void:
	SoundFX.set_modal_muffle("journal", true)
	refresh()
	ThemeBuilder.animate_modal_open(self, _modal_holder)

func close_modal() -> void:
	if visible:
		SoundFX.set_modal_muffle("journal", false)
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

	# Carved teak modal frame with warm brass/red accent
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
	b_wrap.add_child(ThemeBuilder.make_pixel_badge("JURNAL MERAH AWEN", Color("#6B4B12"), ThemeBuilder.GOLD_BRIGHT, 8))
	h_left.add_child(b_wrap)
	h_left.add_child(PixelAtlas.make_icon_label_row("journal", "Kenangan & Ikatan Karakter", 17, ThemeBuilder.GOLD_BRIGHT, 18, true))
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

	var entries: Array = GameState.journal_entries
	var bond_fx: Dictionary = GameState.get_bond_effects()
	var unlocked_cnt: int = int(bond_fx.get("unlocked_count", 0))

	# 1. Sub-Tabs inside .ba-tablet-tabs bar (Cream Active Tab)
	var tab_panel: PanelContainer = ThemeBuilder.make_card(Color("#23160F"), ThemeBuilder.WOOD_BEVEL, 5, 2, 6)
	var tab_hb: HBoxContainer = HBoxContainer.new()
	tab_hb.add_theme_constant_override("separation", 6)
	var b_mem: Button = Button.new()
	b_mem.text = "Catatan Kenangan Awen (%d)" % entries.size()
	b_mem.icon = PixelAtlas.get_icon("scroll")
	b_mem.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ThemeBuilder.style_button(b_mem, "tab_active" if _active_tab == "memories" else "tab_inactive", true)
	b_mem.pressed.connect(func():
		if _active_tab == "memories":
			return
		SoundFX.play_click()
		_active_tab = "memories"
		refresh()
		ThemeBuilder.animate_tab_swap(_content_vb)
	)
	tab_hb.add_child(b_mem)

	var b_bond: Button = Button.new()
	b_bond.text = "Ikatan Karakter (%d/5 Efek Aktif)" % unlocked_cnt
	b_bond.icon = PixelAtlas.get_icon("heart")
	b_bond.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ThemeBuilder.style_button(b_bond, "tab_active" if _active_tab == "bonds" else "tab_inactive", true)
	b_bond.pressed.connect(func():
		if _active_tab == "bonds":
			return
		SoundFX.play_click()
		_active_tab = "bonds"
		refresh()
		ThemeBuilder.animate_tab_swap(_content_vb)
	)
	tab_hb.add_child(b_bond)
	tab_panel.add_child(tab_hb)
	_content_vb.add_child(tab_panel)

	# 2. Tab Body
	if _active_tab == "memories":
		_build_memories_page(entries)
	else:
		_build_bonds_page(bond_fx)

	# 3. Bottom Tutorial & Auto-Tour Help Bar
	_build_tutorial_help_bar()

func _build_memories_page(entries: Array) -> void:
	# Authentic warm parchment red-book page (#F4E7CB + #6B3F1F border + #2C1B12 dark ink)
	var book_page: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CREAM, Color("#6B3F1F"), 18, 4, 10)
	var pvb: VBoxContainer = VBoxContainer.new()
	pvb.add_theme_constant_override("separation", 10)

	var banner: HBoxContainer = HBoxContainer.new()
	banner.add_child(PixelAtlas.make_icon_label_row("journal", "BUKU CATATAN HARIAN — KEDAI KOPI HOK SENG (1998)", 13, Color("#7C2D12"), 16))
	var sp: Control = Control.new()
	sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	banner.add_child(sp)
	banner.add_child(ThemeBuilder.make_mono_label("%d Entri" % entries.size(), 11, Color("#5C3A21")))
	pvb.add_child(banner)

	var sep_bar: ColorRect = ColorRect.new()
	sep_bar.custom_minimum_size = Vector2(0, 2)
	sep_bar.color = Color("#6B3F1F")
	pvb.add_child(sep_bar)

	if entries.is_empty():
		pvb.add_child(ThemeBuilder.make_label("Belum ada catatan kenangan... Jalani cerita harian untuk mengisi buku merah Awen.", 13, Color("#5C3A21"), true))
	else:
		for je in entries:
			var ec: PanelContainer = ThemeBuilder.make_card(Color("#FAF1DD"), Color("#C9B08A"), 12, 1, 7)
			var evb: VBoxContainer = VBoxContainer.new()
			evb.add_theme_constant_override("separation", 5)
			var eh: HBoxContainer = HBoxContainer.new()
			var t_row: HBoxContainer = PixelAtlas.make_icon_label_row("journal", str(je.get("title", "Catatan")), 14, Color("#7C2D12"), 15, true)
			t_row.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			eh.add_child(t_row)
			eh.add_child(ThemeBuilder.make_badge("Hari %d" % int(je.get("day", 1)), Color("#8F261E"), Color("#FFF7E4")))
			evb.add_child(eh)
			evb.add_child(ThemeBuilder.make_label("\"%s\"" % str(je.get("text", "")), 13, ThemeBuilder.TEXT_DARK, true))
			ec.add_child(evb)
			pvb.add_child(ec)

	book_page.add_child(pvb)
	_content_vb.add_child(book_page)

func _build_bonds_page(bond_fx: Dictionary) -> void:
	var perks: Dictionary = bond_fx.get("perks", {})
	var unlocked_cnt: int = int(bond_fx.get("unlocked_count", 0))

	var info_bar: PanelContainer = ThemeBuilder.make_card(Color("#153026"), Color("#45d19e"), 10)
	var ihb: HBoxContainer = HBoxContainer.new()
	ihb.add_theme_constant_override("separation", 8)
	var ilbl: HBoxContainer = PixelAtlas.make_icon_label_row(
		"star",
		"Efek Gameplay Ikatan Karakter: Capai ambang hati tiap tokoh lewat pilihan cerita & keputusan bisnis untuk membuka bonus permanen!",
		12, Color("#D8F5E8"), 15, true
	)
	ilbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ihb.add_child(ilbl)
	ihb.add_child(ThemeBuilder.make_badge("%d / 5 AKTIF" % unlocked_cnt, ThemeBuilder.BRASS, Color("#1A110C")))
	info_bar.add_child(ihb)
	_content_vb.add_child(info_bar)

	var grid: GridContainer = GridContainer.new()
	grid.columns = 2
	grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	grid.add_theme_constant_override("h_separation", 10)
	grid.add_theme_constant_override("v_separation", 10)

	for prof in GameData.BOND_PROFILES:
		var cid: String = str(prof["id"])
		var pk: Dictionary = perks.get(cid, {})
		var hearts: int = int(pk.get("hearts", 2))
		var thresh: int = int(pk.get("threshold", 4))
		var unlocked: bool = bool(pk.get("unlocked", false))
		var blocked_note: String = str(pk.get("blocked_note", ""))
		var bonus_dialog: String = str(pk.get("bonus_dialog", ""))
		var quotes: Array = prof["quotes"]
		var q_idx: int = 2 if hearts >= 4 else (1 if hearts >= 2 else 0)
		var active_quote: String = bonus_dialog if (unlocked and not bonus_dialog.is_empty()) else str(quotes[q_idx])

		var card: PanelContainer = ThemeBuilder.make_card(
			Color("#1D2E25") if unlocked else ThemeBuilder.BG_CARD,
			Color("#45d19e") if unlocked else (Color("#ef6461") if not blocked_note.is_empty() else ThemeBuilder.WOOD_BEVEL),
			12
		)
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var cvb: VBoxContainer = VBoxContainer.new()
		cvb.add_theme_constant_override("separation", 7)

		# Top: Portrait + Name/Role/Hearts
		var top_hb: HBoxContainer = HBoxContainer.new()
		top_hb.add_theme_constant_override("separation", 10)
		top_hb.add_child(ThemeBuilder.make_portrait(str(prof["portrait"]), Vector2(72, 72)))
		var meta_vb: VBoxContainer = VBoxContainer.new()
		meta_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		meta_vb.add_theme_constant_override("separation", 2)
		meta_vb.add_child(ThemeBuilder.make_label(str(prof["name"]), 15, ThemeBuilder.GOLD_BRIGHT, true))
		meta_vb.add_child(ThemeBuilder.make_label(str(prof["role"]), 11, Color("#52B788"), true))
		var h_row: HBoxContainer = HBoxContainer.new()
		h_row.add_theme_constant_override("separation", 3)
		for hi in range(5):
			var htr: TextureRect = PixelAtlas.make_icon_rect("heart", 14)
			if hi >= hearts:
				htr.modulate = Color(0.35, 0.28, 0.25, 0.55)
			h_row.add_child(htr)
		h_row.add_child(ThemeBuilder.make_mono_label(" (%d/5)" % hearts, 11, Color("#FF7B89")))
		meta_vb.add_child(h_row)
		top_hb.add_child(meta_vb)
		cvb.add_child(top_hb)

		# Bio
		if prof.has("bio"):
			cvb.add_child(ThemeBuilder.make_label(str(prof["bio"]), 11, ThemeBuilder.TEXT_MUTED, true))

		# Bond Perk Box with Active / Blocked / Locked status badge
		var pbox: PanelContainer = ThemeBuilder.make_card(
			Color("#143528") if unlocked else (Color("#331818") if not blocked_note.is_empty() else Color("#20140E")),
			Color("#45d19e") if unlocked else (Color("#ef6461") if not blocked_note.is_empty() else ThemeBuilder.WOOD_BEVEL),
			9
		)
		var pvb: VBoxContainer = VBoxContainer.new()
		pvb.add_theme_constant_override("separation", 4)
		var ph: HBoxContainer = HBoxContainer.new()
		var ptitle: Label = ThemeBuilder.make_label(str(pk.get("title", "Ikatan Khusus")), 12, ThemeBuilder.GOLD_BRIGHT if unlocked else ThemeBuilder.TEXT_LIGHT, true)
		ptitle.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		ph.add_child(ptitle)
		if unlocked:
			ph.add_child(ThemeBuilder.make_badge("EFEK AKTIF (%d/%d)" % [hearts, thresh], ThemeBuilder.BRASS, Color("#1A110C")))
		elif not blocked_note.is_empty():
			ph.add_child(ThemeBuilder.make_badge("NONAKTIF", Color("#B83232"), Color("#FFF7E4")))
		else:
			ph.add_child(ThemeBuilder.make_badge("BUTUH %d HATI (%d/%d)" % [thresh, hearts, thresh], ThemeBuilder.WOOD_BEVEL, ThemeBuilder.TEXT_LIGHT))
		pvb.add_child(ph)

		var pdesc: String = blocked_note if not blocked_note.is_empty() else str(pk.get("effect_summary", ""))
		pvb.add_child(ThemeBuilder.make_label(pdesc, 11, Color("#C7F9E5") if unlocked else (Color("#FFB0B0") if not blocked_note.is_empty() else ThemeBuilder.TEXT_MUTED), true))
		pbox.add_child(pvb)
		cvb.add_child(pbox)

		# Bonus Dialog / Heart Quote box
		var qbox: PanelContainer = ThemeBuilder.make_card(Color("#1A110C"), ThemeBuilder.BRASS if unlocked else ThemeBuilder.WOOD_BEVEL, 8)
		qbox.add_child(PixelAtlas.make_icon_label_row(
			"star" if unlocked else "megaphone",
			("%s\"%s\"" % ["Dialog Bonus: " if unlocked else "", active_quote]),
			11,
			Color("#FFF3D4") if unlocked else ThemeBuilder.TEXT_LIGHT,
			14,
			true
		))
		cvb.add_child(qbox)

		card.add_child(cvb)
		grid.add_child(card)

	_content_vb.add_child(grid)

func _build_tutorial_help_bar() -> void:
	var total_tours: int = maxi(1, GameState.tutorial_progress.size())
	var done_tours: int = 0
	for k in GameState.tutorial_progress.keys():
		if bool(GameState.tutorial_progress[k]):
			done_tours += 1
	var auto_off: bool = GameState.tutorial_auto_disabled

	var bar: PanelContainer = ThemeBuilder.make_card(Color("#20140E"), ThemeBuilder.WOOD_BEVEL, 10)
	var hb: HBoxContainer = HBoxContainer.new()
	hb.add_theme_constant_override("separation", 8)
	var lbl: HBoxContainer = PixelAtlas.make_icon_label_row(
		"compass",
		"Bantuan & Panduan Tur  •  Selesai %d/%d layar  •  Tur otomatis: %s" % [done_tours, total_tours, "MATI" if auto_off else "AKTIF"],
		12,
		ThemeBuilder.GOLD_BRIGHT,
		15,
		true
	)
	lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hb.add_child(lbl)

	var tog_b: Button = Button.new()
	tog_b.text = "Aktifkan Tur Otomatis" if auto_off else "Matikan Tur Otomatis"
	ThemeBuilder.style_button(tog_b, "secondary", true)
	tog_b.pressed.connect(func():
		SoundFX.play_click()
		GameState.tutorial_auto_disabled = not GameState.tutorial_auto_disabled
		toast_requested.emit("Tur otomatis dimatikan. Kamu tetap bisa buka lewat tombol ? Panduan." if GameState.tutorial_auto_disabled else "Tur otomatis diaktifkan lagi.")
		refresh()
	)
	hb.add_child(tog_b)

	var rst_b: Button = Button.new()
	rst_b.text = "↺ Reset Semua Tutorial"
	ThemeBuilder.style_button(rst_b, "secondary_gold", true)
	rst_b.pressed.connect(func():
		SoundFX.play_click()
		GameState.reset_all_tutorials()
		toast_requested.emit("Semua panduan direset. Tur akan muncul lagi saat tiap tab dibuka.")
		tutorials_reset_requested.emit()
		refresh()
	)
	hb.add_child(rst_b)

	bar.add_child(hb)
	_content_vb.add_child(bar)
