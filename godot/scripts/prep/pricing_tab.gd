class_name PricingTab
extends RefCounted
## KOHPITIAM — Prep Tab 3: Menu Pricing, HPP, Gross Margin, BEP KPI Tiles & Visual HPP/Margin Ratio Bars

static func build(container: VBoxContainer, on_changed: Callable, _on_toast: Callable) -> void:
	var bep: Dictionary = GameState.calculate_bep()
	var avg_price: int = maxi(1, int(bep["avg_price"]))
	var avg_cm: int = int(bep["avg_cm"])
	var avg_hpp: int = maxi(0, avg_price - avg_cm)
	var hpp_pct: int = clampi(int(round((float(avg_hpp) / float(avg_price)) * 100.0)), 0, 100)
	var profit_pct: int = 100 - hpp_pct

	var kpi_card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.GOLD_BRIGHT, 12)
	var hero_vb: VBoxContainer = VBoxContainer.new()
	hero_vb.add_theme_constant_override("separation", 8)

	var hdr_hb: HBoxContainer = HBoxContainer.new()
	hdr_hb.add_theme_constant_override("separation", 8)
	hdr_hb.add_child(PixelAtlas.make_icon_label_row("tag", "Harga Jual, Modal Bahan & Titik Impas", 15, ThemeBuilder.GOLD_BRIGHT, 16))
	hdr_hb.add_child(BaGlossary.make_term_label("hpp_live", "HPP"))
	hdr_hb.add_child(BaGlossary.make_term_label("bep", "BEP"))
	hdr_hb.add_child(BaGlossary.make_term_label("opex", "OpEx"))
	hero_vb.add_child(hdr_hb)

	var kpi_hb: HBoxContainer = HBoxContainer.new()
	TutorialScripts.tag_target(kpi_hb, "pricing-kpi-tiles")
	kpi_hb.add_theme_constant_override("separation", 10)
	var tiles: Array = [
		["BIAYA TETAP & OPEX", GameState.format_rp(int(bep["fixed_daily_cost"])), Color("#F2A65A")],
		["MARGIN KONTRIBUSI/PORSI", GameState.format_rp(avg_cm), Color("#52B788")],
		["TITIK IMPAS (BEP)", "%d Porsi" % int(bep["bep_units"]), Color("#FFD166")],
		["OMZET IMPAS", GameState.format_rp(int(bep["bep_revenue"])), Color("#8CB8DE")],
	]
	for idx_t in range(tiles.size()):
		var t: Array = tiles[idx_t]
		var is_bep_tile: bool = (idx_t == 2)
		var tc: PanelContainer = ThemeBuilder.make_card(
			Color(0.14, 0.43, 0.33, 0.20) if is_bep_tile else Color("#20140E"),
			ThemeBuilder.JADE_GLOW if is_bep_tile else ThemeBuilder.WOOD_BEVEL,
			8, 2, 8
		)
		tc.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var tvb: VBoxContainer = VBoxContainer.new()
		tvb.add_theme_constant_override("separation", 2)
		tvb.add_child(ThemeBuilder.make_bold_label(str(t[0]), 10, ThemeBuilder.TEXT_MUTED, true))
		tvb.add_child(ThemeBuilder.make_mono_label(str(t[1]), 14, t[2] as Color, 700, true))
		tc.add_child(tvb)
		kpi_hb.add_child(tc)
	hero_vb.add_child(kpi_hb)

	# Visual Ratio Bar: Modal Bahan (HPP%) vs Laba Kotor (Margin%) — 1:1 with Web pricingTab.js!
	var leg_hb: HBoxContainer = HBoxContainer.new()
	TutorialScripts.tag_target(leg_hb, "pricing-ratio-legend")
	var leg_hpp: Label = ThemeBuilder.make_mono_label("[HPP] Modal Bahan: %d%% (%s)" % [hpp_pct, GameState.format_rp(avg_hpp)], 11, Color("#F2A65A"))
	leg_hpp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var leg_prof: Label = ThemeBuilder.make_mono_label("[MARGIN] Laba Kotor: %d%% (+%s)" % [profit_pct, GameState.format_rp(avg_cm)], 11, Color("#52B788"))
	leg_prof.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	leg_hb.add_child(leg_hpp)
	leg_hb.add_child(leg_prof)
	hero_vb.add_child(leg_hb)

	var ratio_bar: Control = Control.new()
	TutorialScripts.tag_target(ratio_bar, "pricing-ratio-track")
	ratio_bar.custom_minimum_size = Vector2(0, 14)
	ratio_bar.draw.connect(_draw_ratio_bar.bind(ratio_bar, float(hpp_pct) / 100.0))
	hero_vb.add_child(ratio_bar)

	kpi_card.add_child(hero_vb)
	container.add_child(kpi_card)

	var step: int = int(BalanceConfig.PREP_BALANCE["pricing"]["price_step"])
	var first_menu_card: bool = true
	for m in GameData.MENUS:
		var mid: String = str(m["id"])
		var unlocked: bool = bool(GameState.enabled_menus.get(mid, false)) or bool(m.get("core", false)) or bool(m.get("heritage", false))
		if int(m.get("rd_cost", 0)) > 0 and not bool(GameState.enabled_menus.get(mid, false)):
			continue
		if bool(m.get("unlockable", false)) and not bool(GameState.enabled_menus.get(mid, false)):
			continue
		if not unlocked:
			continue

		var is_on: bool = bool(GameState.enabled_menus.get(mid, false))
		var price: int = int(GameState.menu_prices.get(mid, int(m["base_price"])))
		var hpp_in: int = GameState.calculate_menu_hpp(mid, false)
		var hpp_out: int = GameState.calculate_menu_hpp(mid, true)
		var margin: int = int(round(GameState.calculate_menu_margin(mid, false)))
		var menu_hpp_frac: float = clampf(float(hpp_in) / float(maxi(1, price)), 0.0, 1.0)
		var base_p: int = int(m["base_price"])
		var mood: String = "Mahal" if float(price) > float(base_p) * 1.2 else ("Laris/Murah" if float(price) < float(base_p) * 0.9 else "Pas")
		var m_col: Color = Color("#52B788") if margin >= 55 else (Color("#FFD166") if margin >= 35 else Color("#FF7675"))

		var card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD if is_on else Color("#201510"), ThemeBuilder.WOOD_BEVEL, 10)
		if first_menu_card:
			TutorialScripts.tag_target(card, "pricing-first-menu")
			first_menu_card = false
		var hb: HBoxContainer = HBoxContainer.new()
		hb.add_theme_constant_override("separation", 10)

		# Pixel Icon + Margin Ring (matches Web .pricing-art-thumb)
		var thumb_box: PanelContainer = ThemeBuilder.make_card(Color("#21140E"), ThemeBuilder.BRASS, 4, 2, 10)
		var thumb_vb: VBoxContainer = VBoxContainer.new()
		thumb_vb.alignment = BoxContainer.ALIGNMENT_CENTER
		thumb_vb.custom_minimum_size = Vector2(52, 50)
		thumb_vb.add_theme_constant_override("separation", 2)
		thumb_vb.add_child(PixelAtlas.make_icon_rect("menu_" + mid, 32))
		var m_ring: Label = ThemeBuilder.make_mono_label("%d%%" % margin, 11, m_col)
		m_ring.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		thumb_vb.add_child(m_ring)
		thumb_box.add_child(thumb_vb)
		hb.add_child(thumb_box)

		# Details + Per-Menu HPP vs Margin Split Bar
		var ivb: VBoxContainer = VBoxContainer.new()
		ivb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		ivb.add_theme_constant_override("separation", 3)
		ivb.add_child(ThemeBuilder.make_bold_label("%s — %s (%s)" % [str(m["name"]), GameState.format_rp(price), mood], 13, ThemeBuilder.TEXT_LIGHT if is_on else Color("#8A7B6D"), true))
		ivb.add_child(ThemeBuilder.make_mono_label("HPP Dine-in: %s | Bungkus: %s | Untung: +%s" % [
			GameState.format_rp(hpp_in), GameState.format_rp(hpp_out), GameState.format_rp(price - hpp_in)
		], 11, m_col, 700, true))
		var m_bar: Control = Control.new()
		m_bar.custom_minimum_size = Vector2(0, 8)
		m_bar.draw.connect(_draw_ratio_bar.bind(m_bar, menu_hpp_frac))
		ivb.add_child(m_bar)
		hb.add_child(ivb)

		var b_minus: Button = Button.new()
		b_minus.text = "-1rb"
		b_minus.disabled = price <= int(m["min_price"])
		ThemeBuilder.style_button(b_minus, "secondary", true)
		b_minus.pressed.connect(func():
			SoundFX.click()
			GameState.menu_prices[mid] = maxi(int(m["min_price"]), price - step)
			on_changed.call()
		)
		hb.add_child(b_minus)

		var b_plus: Button = Button.new()
		b_plus.text = "+1rb"
		b_plus.disabled = price >= int(m["max_price"])
		ThemeBuilder.style_button(b_plus, "secondary", true)
		b_plus.pressed.connect(func():
			SoundFX.click()
			GameState.menu_prices[mid] = mini(int(m["max_price"]), price + step)
			on_changed.call()
		)
		hb.add_child(b_plus)

		var b_tog: Button = Button.new()
		b_tog.text = "AKTIF" if is_on else "NONAKTIF"
		ThemeBuilder.style_button(b_tog, "success" if is_on else "secondary", true)
		b_tog.pressed.connect(func():
			SoundFX.click()
			GameState.enabled_menus[mid] = not is_on
			on_changed.call()
		)
		hb.add_child(b_tog)

		card.add_child(hb)
		container.add_child(card)

static func _draw_ratio_bar(canvas: Control, hpp_frac: float) -> void:
	var w: float = canvas.size.x
	var h: float = canvas.size.y
	if w <= 8.0 or h <= 2.0:
		return
	var hf: float = clampf(hpp_frac, 0.0, 1.0)
	var split_x: float = w * hf
	canvas.draw_rect(Rect2(0, 0, split_x, h), Color("#F2A65A"))
	canvas.draw_rect(Rect2(split_x, 0, w - split_x, h), Color("#52B788"))
	canvas.draw_rect(Rect2(0, 0, w, h), Color("#5B3A24"), false, 1.0)
