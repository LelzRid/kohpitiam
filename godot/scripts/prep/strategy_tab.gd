class_name StrategyTab
extends RefCounted
## KOHPITIAM — Prep Tab 4: BA Consultation Lab (Diagnostic Health Bars), 3 Policy Levers & Marketing Campaigns

static func _make_diag_bar(label_txt: String, val_txt: String, pct: float, bar_col: Color) -> VBoxContainer:
	var vb: VBoxContainer = VBoxContainer.new()
	vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vb.add_theme_constant_override("separation", 3)
	var top: HBoxContainer = HBoxContainer.new()
	var l1: Label = ThemeBuilder.make_label(label_txt, 11, ThemeBuilder.TEXT_MUTED, false)
	l1.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var l2: Label = ThemeBuilder.make_mono_label(val_txt, 11, bar_col)
	top.add_child(l1)
	top.add_child(l2)
	vb.add_child(top)

	var bar: ProgressBar = ProgressBar.new()
	bar.min_value = 0.0
	bar.max_value = 100.0
	bar.value = clampf(pct, 0.0, 100.0)
	bar.show_percentage = false
	bar.custom_minimum_size = Vector2(0, 10)
	var fill_sb: StyleBoxFlat = StyleBoxFlat.new()
	fill_sb.bg_color = bar_col
	fill_sb.set_corner_radius_all(3)
	bar.add_theme_stylebox_override("fill", fill_sb)
	vb.add_child(bar)
	return vb

static func build(container: VBoxContainer, on_changed: Callable, on_toast: Callable) -> void:
	var cum: Dictionary = GameState.get_cumulative_analytics()
	var bep: Dictionary = GameState.calculate_bep()
	var cons: Dictionary = GameState.generate_daily_ba_consultation()

	# 1. Kesehatan Kedai Diagnostic Strip (Margin Kotor, Solvabilitas Kas, Labor Cost)
	var diag_card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.BRASS, 12)
	TutorialScripts.tag_target(diag_card, "strategy-diag-bars")
	var dvb: VBoxContainer = VBoxContainer.new()
	dvb.add_theme_constant_override("separation", 8)
	var dhdr: HBoxContainer = HBoxContainer.new()
	dhdr.add_theme_constant_override("separation", 8)
	dhdr.add_child(PixelAtlas.make_icon_label_row("chart", "DIAGNOSTIK KESEHATAN KEDAI HARI %d" % GameState.day, 14, ThemeBuilder.GOLD_BRIGHT, 16))
	dhdr.add_child(BaGlossary.make_term_label("margin_kontribusi", "Margin"))
	dhdr.add_child(BaGlossary.make_term_label("solvabilitas", "Solvabilitas"))
	dvb.add_child(dhdr)

	var bars_hb: HBoxContainer = HBoxContainer.new()
	bars_hb.add_theme_constant_override("separation", 14)
	var gm: int = int(cum["avg_gross_margin"])
	var solv: int = int(cum["solvency_ratio"])
	var labor: int = int(cum["labor_cost_ratio"])
	bars_hb.add_child(_make_diag_bar("Margin Kotor (Target ≥60%)", "%d%%" % gm, float(gm), Color("#52B788") if gm >= 60 else Color("#FFD166")))
	bars_hb.add_child(_make_diag_bar("Solvabilitas Kas (Target 100%)", "%d%% (%s)" % [solv, GameState.format_short_rp(GameState.kas)], float(solv), Color("#52B788") if solv >= 100 else (Color("#FFD166") if solv >= 50 else Color("#FF7675"))))
	bars_hb.add_child(_make_diag_bar("Rasio Gaji / Omzet (BEP %d porsi)" % int(bep["bep_units"]), "%d%%" % labor, float(labor), Color("#52B788") if labor <= 25 else Color("#F2A65A")))
	dvb.add_child(bars_hb)
	diag_card.add_child(dvb)
	container.add_child(diag_card)

	# 2. Daily BA Root-Cause Consultation
	var c_card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.BRASS, 14)
	TutorialScripts.tag_target(c_card, "strategy-decision-banner")
	var cvb: VBoxContainer = VBoxContainer.new()
	cvb.add_theme_constant_override("separation", 8)
	var opt_ban: PanelContainer = ThemeBuilder.make_accent_card(
		Color("#1A4533") if not GameState.ba_case_choice.is_empty() else Color("#214536"),
		ThemeBuilder.JADE_GLOW,
		ThemeBuilder.STATUS_GOOD,
		8, 5, 6
	)
	var c_hdr: HBoxContainer = HBoxContainer.new()
	c_hdr.add_theme_constant_override("separation", 8)
	c_hdr.add_child(ThemeBuilder.make_badge(str(cons["badge"]), Color("#4A2F13"), Color("#FFE08A")))
	var c_ttl: HBoxContainer = PixelAtlas.make_icon_label_row("strategy", "KONSULTASI STRATEGI HARIAN (OPSIONAL, +1 DATA)", 13, Color("#E7FFF4"), 15, true)
	c_ttl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	c_hdr.add_child(c_ttl)
	opt_ban.add_child(c_hdr)
	cvb.add_child(opt_ban)
	cvb.add_child(ThemeBuilder.make_label("%s — %s" % [str(cons["title"]), str(cons["symptom"])], 13, ThemeBuilder.TEXT_LIGHT, true))

	var opt_hb: HBoxContainer = HBoxContainer.new()
	opt_hb.add_theme_constant_override("separation", 10)
	for opt in cons["options"]:
		var oid: String = str(opt["id"])
		var chosen: bool = (GameState.ba_case_choice == oid)
		var oc: PanelContainer = ThemeBuilder.make_card(Color("#1F3A2E") if chosen else Color("#20140E"), Color("#52B788") if chosen else ThemeBuilder.WOOD_BEVEL, 10)
		oc.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var ovb: VBoxContainer = VBoxContainer.new()
		ovb.add_theme_constant_override("separation", 5)
		ovb.add_child(PixelAtlas.make_icon_label_row(str(opt.get("icon_id", "strategy")), PixelAtlas.strip_emojis(str(opt["title"])), 14, ThemeBuilder.GOLD_BRIGHT if chosen else ThemeBuilder.TEXT_LIGHT, 16, true))
		ovb.add_child(ThemeBuilder.make_label("+ " + str(opt["pro"]), 11, Color("#7BE3B3"), true))
		ovb.add_child(ThemeBuilder.make_label("! " + str(opt["con"]), 11, Color("#F2A65A"), true))
		var b: Button = Button.new()
		b.text = "DIPILIH" if chosen else "TERAPKAN STRATEGI"
		if chosen:
			b.icon = PixelAtlas.get_icon("star")
		b.disabled = not GameState.ba_case_choice.is_empty()
		ThemeBuilder.style_button(b, "success" if chosen else "primary")
		b.pressed.connect(func():
			SoundFX.stamp()
			GameState.apply_ba_consultation_choice(oid)
			on_toast.call("Strategi harian diterapkan! Data +1.")
			on_changed.call()
		)
		ovb.add_child(b)
		oc.add_child(ovb)
		opt_hb.add_child(oc)
	cvb.add_child(opt_hb)
	c_card.add_child(cvb)
	container.add_child(c_card)

	# 3. 3 Policy Levers
	var pol_defs: Array = [
		["portion_sop", "ledger", "SOP Takaran Resep (Memengaruhi HPP & Skor Rasa)", GameData.BUSINESS_POLICIES["portion_sop"]],
		["channel_focus", "scooter", "Fokus Kanal Penjualan (Dine-In vs Take-Out)", GameData.BUSINESS_POLICIES["channel_focus"]],
		["happy_hour", "sun", "Kebijakan Happy Hour Sore (Jam 15:00+)", GameData.BUSINESS_POLICIES["happy_hour"]],
	]
	for pd in pol_defs:
		var key: String = str(pd[0])
		var pcard: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.WOOD_BEVEL, 12)
		TutorialScripts.tag_target(pcard, "strategy-policies")
		var pvb: VBoxContainer = VBoxContainer.new()
		pvb.add_theme_constant_override("separation", 6)
		pvb.add_child(PixelAtlas.make_icon_label_row(str(pd[1]), str(pd[2]), 14, ThemeBuilder.GOLD_BRIGHT, 16))
		var row: GridContainer = GridContainer.new()
		row.columns = mini(3, (pd[3] as Array).size())
		row.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_theme_constant_override("h_separation", 8)
		row.add_theme_constant_override("v_separation", 8)
		for item in pd[3]:
			var iid: String = str(item["id"])
			var active: bool = (str(GameState.policies.get(key, "")) == iid)
			var btn: Button = Button.new()
			btn.text = ""
			btn.custom_minimum_size = Vector2(0, 74)
			btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			ThemeBuilder.style_button(btn, "primary" if active else "secondary", true)
			var pm: MarginContainer = MarginContainer.new()
			pm.set_anchors_preset(Control.PRESET_FULL_RECT)
			pm.mouse_filter = Control.MOUSE_FILTER_IGNORE
			pm.add_theme_constant_override("margin_left", 9)
			pm.add_theme_constant_override("margin_right", 9)
			pm.add_theme_constant_override("margin_top", 6)
			pm.add_theme_constant_override("margin_bottom", 6)
			var inner_vb: VBoxContainer = VBoxContainer.new()
			inner_vb.mouse_filter = Control.MOUSE_FILTER_IGNORE
			inner_vb.add_theme_constant_override("separation", 3)
			var thb: HBoxContainer = PixelAtlas.make_icon_label_row(
				PixelAtlas.map_emoji_to_icon_name(str(item.get("icon", ""))),
				str(item["label"]),
				12,
				Color("#FFFDF5") if active else ThemeBuilder.GOLD_BRIGHT,
				14,
				true
			)
			thb.mouse_filter = Control.MOUSE_FILTER_IGNORE
			inner_vb.add_child(thb)
			var dlbl: Label = ThemeBuilder.make_label(str(item["desc"]), 11, Color("#E2FCEB") if active else ThemeBuilder.TEXT_MUTED, true)
			dlbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
			inner_vb.add_child(dlbl)
			pm.add_child(inner_vb)
			btn.add_child(pm)
			btn.pressed.connect(func():
				SoundFX.click()
				GameState.policies[key] = iid
				on_changed.call()
			)
			row.add_child(btn)
		pvb.add_child(row)
		pcard.add_child(pvb)
		container.add_child(pcard)

	# 4. Marketing Campaigns
	var m_card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.WOOD_BEVEL, 12)
	var mvb: VBoxContainer = VBoxContainer.new()
	mvb.add_theme_constant_override("separation", 8)
	mvb.add_child(PixelAtlas.make_icon_label_row("megaphone", "KAMPANYE PEMASARAN AKTIF", 14, ThemeBuilder.GOLD_BRIGHT, 16))
	for camp in GameData.MARKETING_CAMPAIGNS:
		var cid: String = str(camp["id"])
		var rem: int = int(GameState.campaigns.get(cid, 0))
		var cost: int = int(camp["cost"])
		var hb: HBoxContainer = HBoxContainer.new()
		hb.add_theme_constant_override("separation", 8)
		hb.add_child(PixelAtlas.make_icon_rect(PixelAtlas.map_emoji_to_icon_name(str(camp.get("icon", ""))), 18))
		var lbl: Label = ThemeBuilder.make_label("%s — %s (%s)" % [str(camp["name"]), str(camp["effect"]), ("AKTIF %d hari lagi" % rem) if rem > 0 else GameState.format_rp(cost)], 12, Color("#52B788") if rem > 0 else ThemeBuilder.TEXT_LIGHT, true)
		lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		hb.add_child(lbl)
		var cb: Button = Button.new()
		cb.text = "AKTIF (%dH)" % rem if rem > 0 else "JALANKAN (%s)" % GameState.format_short_rp(cost)
		cb.disabled = rem > 0 or GameState.kas < cost
		ThemeBuilder.style_button(cb, "primary" if rem <= 0 else "secondary")
		cb.pressed.connect(func():
			if GameState.kas < cost:
				return
			GameState.campaigns[cid] = int(camp["duration_days"])
			GameState.record_cash_transaction("marketing", -cost, "Kampanye: %s" % str(camp["name"]))
			SoundFX.win()
			on_toast.call("Kampanye %s aktif selama %d hari!" % [str(camp["name"]), int(camp["duration_days"])])
			on_changed.call()
		)
		hb.add_child(cb)
		mvb.add_child(hb)
	m_card.add_child(mvb)
	container.add_child(m_card)
