class_name BaTaskTab
extends RefCounted
## KOHPITIAM — Prep Tab 1: Daily Business Analyst Decision Task
## 1:1 Parity with css/prep.css (.ba-task-card, .decision-banner, 2-col .ba-options, numbered cards, chips & Pareto chart)

static func build(container: VBoxContainer, on_changed: Callable, on_toast: Callable) -> void:
	var day_cfg: Dictionary = GameState.get_day_config()
	var task: Variant = day_cfg.get("ba_task", null)
	if task == null or typeof(task) != TYPE_DICTIONARY:
		var card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.JADE_GLOW, 16)
		var vb: VBoxContainer = VBoxContainer.new()
		vb.add_theme_constant_override("separation", 8)
		if GameState.mode == "sandbox":
			vb.add_child(PixelAtlas.make_icon_label_row("fire", "MODE ENDLESS HARDCORE — KEBEBASAN PENUH!", 17, ThemeBuilder.STATUS_GOOD, 20, true))
			vb.add_child(ThemeBuilder.make_label(
				"Tidak ada tugas cerita wajib di mode Endless. Fokus atur stok bahan, harga jual, interior 7×3, rekrutmen HR, ekspansi cabang, dan siapkan kas untuk sewa mingguan (%s tiap kelipatan Hari 7)!" % GameState.format_rp(GameState.get_endless_weekly_rent()),
				13, ThemeBuilder.TEXT_LIGHT, true
			))
		else:
			vb.add_child(PixelAtlas.make_icon_label_row("ledger", "HARI KE-7 — PERSIAPAN SETENGAH HARI (06:30–12:00)", 17, ThemeBuilder.GOLD_BRIGHT, 20, true))
			vb.add_child(ThemeBuilder.make_label(
				"Hari ini tidak ada BA Task wajib. Pastikan stok cukup, kas bersih (Kas - Utang Bank) ≥ Rp5.000.000, lalu hadapi Duel Data Meja Bank pukul 13:30!",
				13, ThemeBuilder.TEXT_LIGHT, true
			))
		card.add_child(vb)
		container.add_child(card)
		return

	var tdict: Dictionary = task
	var is_chosen: bool = not GameState.ba_task_choice.is_empty()

	# Main Prominent BA Task Card (matches Web .ba-task-card)
	var main_card: PanelContainer = ThemeBuilder.make_card(Color("#362317"), ThemeBuilder.BRASS, 15, 2, 8)
	TutorialScripts.tag_target(main_card, "prep-task-card")
	var mvb: VBoxContainer = VBoxContainer.new()
	mvb.add_theme_constant_override("separation", 10)

	mvb.add_child(PixelAtlas.make_icon_label_row("bulb", str(tdict["title"]), 16, ThemeBuilder.GOLD_BRIGHT, 18, true))
	mvb.add_child(HSeparator.new())
	mvb.add_child(ThemeBuilder.make_label(str(tdict.get("summary", tdict["desc"])), 13, ThemeBuilder.TEXT_LIGHT, true))

	# Prominent Decision Banner (matches Web .decision-banner / .decision-banner.resolved)
	var ban_bg: Color = Color("#1A4533") if is_chosen else Color("#5E2E0E")
	var ban_accent: Color = ThemeBuilder.STATUS_GOOD if is_chosen else ThemeBuilder.STATUS_GOLD
	var ban_fg: Color = Color("#C7F9E5") if is_chosen else Color("#FFF5D6")
	var ban_card: PanelContainer = ThemeBuilder.make_accent_card(ban_bg, ban_accent, ban_accent, 9, 6, 7)
	var ban_hb: HBoxContainer = HBoxContainer.new()
	ban_hb.add_theme_constant_override("separation", 10)
	var ban_icon_lbl: HBoxContainer = PixelAtlas.make_icon_label_row(
		"star" if is_chosen else "bolt",
		"KEPUTUSAN HARI INI SUDAH DIPILIH" if is_chosen else "WAJIB PILIH 1 KEPUTUSAN SEBELUM BUKA KEDAI",
		12, ban_fg, 15, true
	)
	ban_icon_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ban_hb.add_child(ban_icon_lbl)
	ban_hb.add_child(ThemeBuilder.make_badge(
		"DIPILIH" if is_chosen else "KLIK 1 KARTU",
		ThemeBuilder.JADE if is_chosen else Color("#24140C"),
		Color("#FFFFFF") if is_chosen else Color("#FFE28A"),
		ThemeBuilder.STATUS_GOOD if is_chosen else ThemeBuilder.BRASS
	))
	ban_card.add_child(ban_hb)
	mvb.add_child(ban_card)

	# 2-Column Decision Option Cards (matches Web .ba-options)
	var bt: Dictionary = BalanceConfig.PREP_BALANCE["ba_tasks"]
	var opts: Array = tdict.get("options", [])
	var opt_grid: GridContainer = GridContainer.new()
	opt_grid.columns = 2 if opts.size() <= 2 else (3 if opts.size() == 3 else 2)
	opt_grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	opt_grid.add_theme_constant_override("h_separation", 10)
	opt_grid.add_theme_constant_override("v_separation", 10)

	for idx in range(opts.size()):
		var opt: Dictionary = opts[idx]
		var oid: String = str(opt["id"])
		var selected: bool = (GameState.ba_task_choice == oid)
		var req_cash: int = int(bt["day4"]["pay_siti_cost"]) if oid == "pay_siti" else (int(bt["day6"]["promo_es_cost"]) if oid == "promo_es_kampus" else 0)
		var lacking_cash: bool = (not is_chosen) and req_cash > 0 and GameState.kas < req_cash

		var card_bg: Color = Color("#1B4736") if selected else Color("#3E271B")
		var card_bd: Color = ThemeBuilder.STATUS_GOOD if selected else (Color("#C8933B") if not is_chosen else ThemeBuilder.WOOD_BEVEL)
		var card: PanelContainer = ThemeBuilder.make_card(card_bg, card_bd, 12, 2, 10)
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		if is_chosen and not selected:
			card.modulate = Color(1.0, 1.0, 1.0, 0.62)

		var ovb: VBoxContainer = VBoxContainer.new()
		ovb.add_theme_constant_override("separation", 8)

		# Head: Numbered square badge (1 / 2) + Option Title
		var head_hb: HBoxContainer = HBoxContainer.new()
		head_hb.add_theme_constant_override("separation", 8)
		var num_box: PanelContainer = ThemeBuilder.make_card(
			ThemeBuilder.JADE if selected else Color("#24140C"),
			ThemeBuilder.STATUS_GOOD if selected else Color("#E5B44D"),
			3, 2, 6
		)
		num_box.custom_minimum_size = Vector2(26, 26)
		var num_lbl: Label = ThemeBuilder.make_mono_label(str(idx + 1), 12, Color("#FFFFFF") if selected else Color("#FFE28A"))
		num_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		num_box.add_child(num_lbl)
		head_hb.add_child(num_box)

		var title_lbl: Label = ThemeBuilder.make_bold_label(str(opt["title"]), 14, Color("#FFF4D6"), true)
		title_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		head_hb.add_child(title_lbl)
		ovb.add_child(head_hb)

		ovb.add_child(ThemeBuilder.make_label(str(opt["desc"]), 12, ThemeBuilder.TEXT_MUTED, true))

		# Colored Impact Chips (JetBrainsMono numeric chips)
		var chips: Array = opt.get("chips", [])
		var chip_flow: HFlowContainer = HFlowContainer.new()
		chip_flow.add_theme_constant_override("h_separation", 6)
		chip_flow.add_theme_constant_override("v_separation", 5)
		if not chips.is_empty():
			for ch in chips:
				chip_flow.add_child(ThemeBuilder.make_chip(str(ch.get("text", "")), str(ch.get("tone", "info")), true))
		else:
			chip_flow.add_child(ThemeBuilder.make_chip(str(opt.get("impact", "")), "info", true))
		if lacking_cash:
			chip_flow.add_child(ThemeBuilder.make_chip("Butuh %s" % GameState.format_rp(req_cash), "neg", true))
		ovb.add_child(chip_flow)

		var sp: Control = Control.new()
		sp.size_flags_vertical = Control.SIZE_EXPAND_FILL
		ovb.add_child(sp)

		ovb.add_child(HSeparator.new())
		var b: Button = Button.new()
		b.custom_minimum_size = Vector2(0, 38)
		if selected:
			b.text = "KEPUTUSAN DIPILIH"
			b.icon = PixelAtlas.get_icon("star")
			b.disabled = true
			ThemeBuilder.style_button(b, "primary", true)
		elif lacking_cash:
			b.text = "KAS KURANG (%s)" % GameState.format_short_rp(req_cash)
			b.icon = PixelAtlas.get_icon("warning")
			b.disabled = true
			ThemeBuilder.style_button(b, "danger", true)
		elif is_chosen:
			b.text = "TERKUNCI"
			b.disabled = true
			ThemeBuilder.style_button(b, "secondary", true)
		else:
			b.text = "PILIH KEPUTUSAN INI ->"
			b.icon = PixelAtlas.get_icon("bolt")
			ThemeBuilder.style_button(b, "gold", true)
			b.pressed.connect(func():
				SoundFX.stamp()
				_apply_ba_task(oid, on_toast)
				on_changed.call()
			)
		ovb.add_child(b)
		card.add_child(ovb)
		opt_grid.add_child(card)
	mvb.add_child(opt_grid)

	# Day 1 Pareto Horizontal Bar Chart (1:1 with Web baTaskTab.js)
	var chart_data: Array = tdict.get("chart_data", [])
	if not chart_data.is_empty():
		var pareto_box: PanelContainer = ThemeBuilder.make_card(Color("#1E1410"), ThemeBuilder.WOOD_BEVEL, 10, 2, 7)
		var pvb: VBoxContainer = VBoxContainer.new()
		pvb.add_theme_constant_override("separation", 6)
		pvb.add_child(PixelAtlas.make_icon_label_row("chart", "DATA PENJUALAN PAK HOK (% OMZET)", 12, ThemeBuilder.GOLD_BRIGHT, 15))
		var p_canvas: Control = Control.new()
		p_canvas.custom_minimum_size = Vector2(0, maxi(92, chart_data.size() * 28 + 14))
		p_canvas.draw.connect(_draw_pareto_chart.bind(p_canvas, chart_data))
		pvb.add_child(p_canvas)
		pareto_box.add_child(pvb)
		mvb.add_child(pareto_box)

	main_card.add_child(mvb)
	container.add_child(main_card)

static func _draw_pareto_chart(canvas: Control, rows: Array) -> void:
	var w: float = canvas.size.x
	var h: float = canvas.size.y
	if w <= 20.0 or h <= 20.0:
		return
	var font: Font = ThemeBuilder.get_font_sans(600)
	var mono: Font = ThemeBuilder.get_font_mono(700)
	canvas.draw_rect(Rect2(0, 0, w, h), Color("#18100C"))
	var max_val: float = 1.0
	for r in rows:
		max_val = maxf(max_val, float(r.get("val", 0)))
	var label_w: float = minf(195.0, w * 0.36)
	var bar_max_w: float = maxf(40.0, w - label_w - 64.0)
	var row_h: float = 26.0
	for i in range(rows.size()):
		var r: Dictionary = rows[i]
		var val: float = float(r.get("val", 0))
		var ry: float = 8.0 + float(i) * row_h
		var frac: float = clampf(val / maxf(1.0, max_val), 0.0, 1.0)
		var bar_col: Color = ThemeBuilder.JADE_GLOW if val >= 24.0 else ThemeBuilder.WARNING
		canvas.draw_string(font, Vector2(8.0, ry + 15.0), str(r.get("label", "")), HORIZONTAL_ALIGNMENT_LEFT, int(label_w - 10.0), 11, ThemeBuilder.BG_CREAM)
		canvas.draw_rect(Rect2(label_w, ry + 4.0, bar_max_w, 14.0), Color("#2B1B12"))
		canvas.draw_rect(Rect2(label_w, ry + 4.0, maxf(6.0, bar_max_w * frac), 14.0), bar_col)
		canvas.draw_string(mono, Vector2(label_w + bar_max_w + 8.0, ry + 15.0), "%d%%" % int(round(val)), HORIZONTAL_ALIGNMENT_LEFT, 48, 11, bar_col)

static func _apply_ba_task(oid: String, on_toast: Callable) -> void:
	GameState.ba_task_choice = oid
	var bt: Dictionary = BalanceConfig.PREP_BALANCE["ba_tasks"]
	match oid:
		"prune_menu":
			GameState.enabled_menus["kaya_bun_warisan"] = false
			GameState.flags["pruned_menu"] = true
			GameState.data_score += int(bt["day1"]["prune_menu_data_delta"])
			GameState.adjust_bond("ratna", 1)
			on_toast.call("Menu warisan dipangkas! Bahan basi turun -28%, Data +1.")
		"keep_heritage":
			GameState.enabled_menus["kaya_bun_warisan"] = true
			GameState.percaya += int(bt["day1"]["keep_heritage_percaya_delta"])
			GameState.adjust_bond("pakhok", 1)
			GameState.adjust_bond("engkong", 1)
			on_toast.call("Menu warisan dipertahankan! Pak Hok & Engkong senang (Percaya +1).")
		"bundle_pagi":
			GameState.enabled_menus["paket_pagi"] = true
			GameState.day_modifiers["bundle_boost"] = true
			GameState.data_score += int(bt["day2"]["bundle_data_delta"])
			GameState.percaya += int(bt["day2"]["bundle_percaya_delta"])
			on_toast.call("Paket Pagi Hemat dibuka! Data +1, Percaya +1.")
		"raise_price_20":
			var mult: float = float(bt["day2"]["raise_price_mult"])
			for mid in GameState.menu_prices.keys():
				var cur: int = int(GameState.menu_prices[mid])
				GameState.menu_prices[mid] = int(round(float(cur) * mult / 1000.0) * 1000.0)
			GameState.percaya += int(bt["day2"]["raise_price_percaya_delta"])
			on_toast.call("Semua harga jual naik +20%! Percaya -1.")
		"reject_darto":
			GameState.percaya += int(bt["day3"]["reject_darto_percaya_delta"])
			GameState.data_score += int(bt["day3"]["reject_darto_data_delta"])
			GameState.adjust_bond("engkong", 1)
			on_toast.call("Kopi oplosan ditolak! Kualitas terjaga (Percaya +2, Data +1).")
		"accept_darto":
			GameState.flags["used_cheap_ingredients"] = true
			GameState.day_modifiers["cheap_kopi_today"] = true
			GameState.record_cash_transaction("ba_task", int(bt["day3"]["accept_darto_cash_gain"]), "Diskon Kopi Oplosan Bang Darto")
			GameState.percaya += int(bt["day3"]["accept_darto_percaya_delta"])
			GameState.adjust_bond("engkong", -2)
			on_toast.call("Kopi oplosan dibeli (+Rp450.000, harga kopi -50% hari ini, Percaya -2).")
		"pay_siti":
			var cost: int = int(bt["day4"]["pay_siti_cost"])
			if GameState.kas < cost:
				GameState.ba_task_choice = ""
				SoundFX.error()
				on_toast.call("Kas tidak cukup %s untuk melunasi tunggakan Kak Siti!" % GameState.format_rp(cost))
				return
			GameState.record_cash_transaction("ba_task", -cost, "Pelunasan Tunggakan Gaji Kak Siti")
			GameState.percaya += int(bt["day4"]["pay_siti_percaya_delta"])
			GameState.adjust_bond("kaksiti", 2)
			for e in GameState.employees:
				if str(e["id"]) == "kaksiti":
					e["morale"] = int(bt["day4"]["pay_siti_morale"])
			GameState.add_journal_entry("Janji untuk Kak Siti", "Aku melunasi tunggakan gaji Kak Siti Rp800.000. Beliau tersenyum lega dan berjanji menjaga dapur Kedai Hok Seng sampai tuntas.")
			on_toast.call("Tunggakan Kak Siti lunas! Percaya +3, Moral 100%.")
		"let_siti_go":
			GameState.flags["kaksiti_left"] = true
			GameState.flags["cut_staff_wage"] = true
			GameState.percaya += int(bt["day4"]["let_siti_go_percaya_delta"])
			GameState.adjust_bond("kaksiti", -3)
			var kept: Array = []
			for e in GameState.employees:
				if str(e["id"]) != "kaksiti":
					kept.append(e)
			GameState.employees = kept
			on_toast.call("Kak Siti keluar menuju kafe Bryan. Percaya -2.")
		"reject_bryan_check":
			GameState.percaya += int(bt["day5"]["reject_bryan_percaya_delta"])
			GameState.data_score += int(bt["day5"]["reject_bryan_data_delta"])
			GameState.adjust_bond("pakhok", 1)
			GameState.adjust_bond("bryan", 1)
			on_toast.call("Cek Rp300 juta Bryan ditolak! Percaya +2, Data +1.")
		"keep_bryan_check":
			GameState.flags["kept_bryan_check"] = true
			GameState.record_cash_transaction("ba_task", int(bt["day5"]["keep_bryan_cash_gain"]), "Cadangan Dapur Darurat")
			GameState.percaya += int(bt["day5"]["keep_bryan_percaya_delta"])
			on_toast.call("Cek Bryan disimpan di laci (+Rp350.000, Percaya -2).")
		"promo_es_kampus":
			var pcost: int = int(bt["day6"]["promo_es_cost"])
			if GameState.kas < pcost:
				GameState.ba_task_choice = ""
				SoundFX.error()
				on_toast.call("Kas tidak cukup %s untuk promo es kampus!" % GameState.format_rp(pcost))
				return
			GameState.record_cash_transaction("ba_task", -pcost, "Sewa Gerobak Es & Promo Kampus")
			GameState.day_modifiers["promo_es_kampus"] = true
			GameState.data_score += int(bt["day6"]["promo_es_data_delta"])
			on_toast.call("Promo Es Kampus aktif! Pesanan bungkus +65%, Data +1.")
		"hold_cash":
			GameState.data_score += int(bt["day6"]["hold_cash_data_delta"])
			GameState.adjust_bond("ratna", 1)
			on_toast.call("Kas diamankan untuk sidang besok! Data +1.")
		"franchise_loan":
			GameState.flags["took_franchise_loan"] = true
			GameState.record_cash_transaction("ba_task", int(bt["day6"]["franchise_loan_cash_gain"]), "Modal Investor Waralaba")
			GameState.data_score += int(bt["day6"]["franchise_loan_data_delta"])
			on_toast.call("Modal waralaba masuk +Rp1.500.000! Data +1.")
	GameState.save_game()
