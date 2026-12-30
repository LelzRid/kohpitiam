class_name EmpireTab
extends RefCounted
## KOHPITIAM — Prep Tab 7: Nusantara City Map, Multi-Branch ROI, Active Loan Contracts, R&D Menus & Supplier Tiers

static func build(container: VBoxContainer, ui_state: Dictionary, on_changed: Callable, on_toast: Callable) -> void:
	var sel_branch_id: String = str(ui_state.get("selected_branch", "cabang_kampus"))

	# 1. City Map + Selected Branch Panel with ROI Payback Calculation
	var map_card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.GOLD_BRIGHT, 12)
	TutorialScripts.tag_target(map_card, "empire-map-panel")
	var mvb: VBoxContainer = VBoxContainer.new()
	mvb.add_theme_constant_override("separation", 8)
	mvb.add_child(PixelAtlas.make_icon_label_row("map", "PETA KOTA NUSANTARA & EKSPANSI CABANG (%d / 3 Cabang Aktif)" % GameState.branches.size(), 15, ThemeBuilder.GOLD_BRIGHT, 16))

	var mhb: HBoxContainer = HBoxContainer.new()
	mhb.add_theme_constant_override("separation", 12)

	var map_view: CityMapView = CityMapView.new()
	map_view.selected_id = sel_branch_id
	map_view.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	map_view.location_selected.connect(func(loc_id: String):
		ui_state["selected_branch"] = loc_id
		on_changed.call()
	)
	mhb.add_child(map_view)

	var det_card: PanelContainer = ThemeBuilder.make_card(Color("#20140E"), ThemeBuilder.WOOD_BEVEL, 12)
	det_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var dvb: VBoxContainer = VBoxContainer.new()
	dvb.add_theme_constant_override("separation", 6)

	if sel_branch_id == "pusat_pecinan":
		var main_loc: Dictionary = CityMapView.get_location_def("pusat_pecinan")
		var furn_eff: Dictionary = GameState.get_furniture_effects()
		var active_local_staff: int = 0
		for e in GameState.employees:
			if str(e.get("assigned_branch", "")).is_empty() and not bool(e.get("resting_today", false)):
				active_local_staff += 1
		dvb.add_child(PixelAtlas.make_icon_label_row("lantern", str(main_loc.get("name", "Cabang 1: Kedai Hok Seng Pusat")), 15, ThemeBuilder.GOLD_BRIGHT, 18, true))
		dvb.add_child(ThemeBuilder.make_label("Ruko induk warisan Pak Hok di Jl. Pecinan Raya (Est. 1998) — pusat operasional utama dan basis suplai seluruh cabang.", 12, ThemeBuilder.TEXT_MUTED, true))
		dvb.add_child(ThemeBuilder.make_mono_label(
			"Status: PUSAT AKTIF (Utama)\nDemografi: %s\nKapasitas: %d kursi (%d meja) | Staf Aktif: %d\nCabang Terbuka: %d / %d" % [
				str(main_loc.get("demographics", "")),
				int(furn_eff.get("total_seats", 0)),
				GameState.get_table_capacity(),
				active_local_staff,
				GameState.branches.size(),
				GameData.BRANCH_CATALOG.size(),
			],
			11, Color("#7BE3B3"), 700, true
		))
	else:
		var def: Dictionary = GameData.get_branch(sel_branch_id)
		var owned_rec: Dictionary = {}
		for br in GameState.branches:
			if str(br["id"]) == sel_branch_id:
				owned_rec = br
				break
		var is_owned: bool = not owned_rec.is_empty()
		var proj: Dictionary = GameState.get_branch_daily_projection({"id": sel_branch_id})
		var open_cost: int = int(def.get("open_cost", 0))
		var weekly_rent: int = int(def.get("weekly_rent", 0))
		var rent_per_day: float = float(weekly_rent) / 7.0
		var true_daily_net: float = float(proj["net"]) - rent_per_day
		var roi_str: String = ("~%d hari balik modal" % int(ceil(float(open_cost) / true_daily_net))) if true_daily_net > 1000.0 else "Rugi/Butuh Manajer Cocok"

		dvb.add_child(PixelAtlas.make_icon_label_row("branch_" + sel_branch_id, str(def.get("name", "")), 15, ThemeBuilder.GOLD_BRIGHT, 18, true))
		dvb.add_child(ThemeBuilder.make_label(str(def.get("desc", "")), 12, ThemeBuilder.TEXT_MUTED, true))
		dvb.add_child(ThemeBuilder.make_mono_label(
			"Biaya Buka: %s | Sewa/Mgg: %s (%s/hr)\nOmzet/Hr: %s | Laba Ops: %s (%d%% eff)\nLaba Bersih: %s • ROI: %s\nPengelola: %s (%s)" % [
				GameState.format_short_rp(open_cost), GameState.format_short_rp(weekly_rent), GameState.format_short_rp(int(round(rent_per_day))),
				GameState.format_short_rp(int(proj["rev"])), GameState.format_short_rp(int(proj["net"])), int(proj["efficiency_pct"]),
				GameState.format_short_rp(int(round(true_daily_net))), roi_str,
				str(proj["manager_name"]), str(proj["role_fit_label"]),
			],
			11, Color("#9AD5FF"), 700, true
		))

		if not is_owned:
			var ob: Button = Button.new()
			ob.text = "BUKA CABANG INI (%s)" % GameState.format_rp(open_cost)
			ob.icon = PixelAtlas.get_icon("bolt")
			ob.disabled = GameState.kas < open_cost
			ThemeBuilder.style_button(ob, "gold")
			ob.pressed.connect(func():
				if GameState.kas < open_cost:
					return
				GameState.branches.append({"id": sel_branch_id, "manager_id": "", "opened_day": GameState.day})
				GameState.record_cash_transaction("branch_capex", -open_cost, "Buka Cabang: %s" % str(def["name"]))
				GameState.unlock_achievement("multi_branch")
				SoundFX.win()
				on_toast.call("Selamat! %s resmi dibuka!" % str(def["name"]))
				on_changed.call()
			)
			dvb.add_child(ob)
		else:
			dvb.add_child(ThemeBuilder.make_label("Tugaskan Manajer Cabang (boost efisiensi & ROI):", 12, Color("#52B788"), false))
			var mgr_row: HFlowContainer = HFlowContainer.new()
			mgr_row.add_theme_constant_override("h_separation", 6)
			mgr_row.add_theme_constant_override("v_separation", 4)
			var auto_b: Button = Button.new()
			auto_b.text = "Autopilot"
			ThemeBuilder.style_button(auto_b, "secondary")
			auto_b.pressed.connect(func():
				for e in GameState.employees:
					if str(e.get("assigned_branch", "")) == sel_branch_id:
						e["assigned_branch"] = ""
				SoundFX.click()
				on_changed.call()
			)
			mgr_row.add_child(auto_b)
			for emp in GameState.employees:
				var ab: String = str(emp.get("assigned_branch", ""))
				if ab.is_empty() or ab == sel_branch_id:
					var eb: Button = Button.new()
					eb.text = str(emp["name"]).split(" ")[0]
					ThemeBuilder.style_button(eb, "success" if ab == sel_branch_id else "secondary")
					eb.pressed.connect(func():
						for e2 in GameState.employees:
							if str(e2.get("assigned_branch", "")) == sel_branch_id:
								e2["assigned_branch"] = ""
						emp["assigned_branch"] = sel_branch_id
						SoundFX.click()
						on_toast.call("%s ditugaskan mengelola %s!" % [str(emp["name"]), str(def["name"])])
						on_changed.call()
					)
					mgr_row.add_child(eb)
			dvb.add_child(mgr_row)

	det_card.add_child(dvb)
	mhb.add_child(det_card)
	mvb.add_child(mhb)
	map_card.add_child(mvb)
	container.add_child(map_card)

	# 2. Bank Loans + Active Contracts Breakdown
	var bank_card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, Color("#38BDF8"), 12)
	TutorialScripts.tag_target(bank_card, "empire-bank-section")
	var bvb: VBoxContainer = VBoxContainer.new()
	bvb.add_theme_constant_override("separation", 8)
	var debt: int = GameState.get_total_bank_debt()
	var limit: int = GameState.get_loan_credit_limit()
	var daily_int: int = GameState.get_daily_bank_interest()

	var bhdr: HBoxContainer = HBoxContainer.new()
	bhdr.add_theme_constant_override("separation", 8)
	bhdr.add_child(PixelAtlas.make_icon_label_row("building", "BANK NUSANTARA & KONTRAK PINJAMAN MODAL", 15, Color("#8CB8DE"), 16))
	bhdr.add_child(BaGlossary.make_term_label("solvabilitas", "Solvabilitas"))
	bvb.add_child(bhdr)

	bvb.add_child(ThemeBuilder.make_mono_label(
		"Utang Aktif: %s / Plafon: %s  |  Bunga/Hr: %s  |  Kas Bersih: %s" % [
			GameState.format_rp(debt), GameState.format_rp(limit), GameState.format_rp(daily_int), GameState.format_rp(GameState.kas - debt)
		],
		12, Color("#CFE9F7"), 700, true
	))

	# Active Loan Contracts Table
	if not GameState.bank_loans.is_empty():
		var cbox: PanelContainer = ThemeBuilder.make_card(Color("#1A120D"), ThemeBuilder.WOOD_BEVEL, 8)
		var cvb: VBoxContainer = VBoxContainer.new()
		cvb.add_theme_constant_override("separation", 4)
		cvb.add_child(PixelAtlas.make_icon_label_row("scroll", "KONTRAK PINJAMAN AKTIF (%d) — Cicilan otomatis melunasi bunga tertinggi lebih dulu:" % GameState.bank_loans.size(), 11, ThemeBuilder.GOLD_BRIGHT, 14, true))
		for l in GameState.bank_loans:
			var rem_l: int = int(l.get("remaining", 0))
			var rate_l: float = float(l.get("daily_interest_rate", 0.025))
			var int_l: int = int(round(float(rem_l) * rate_l))
			cvb.add_child(ThemeBuilder.make_mono_label(
				"• %s (H%d): Sisa %s / Pokok %s • Bunga %.2f%%/hr (%s/hr)" % [
					str(l.get("name", "Pinjaman")), int(l.get("taken_day", 1)),
					GameState.format_rp(rem_l), GameState.format_rp(int(l.get("principal", rem_l))),
					rate_l * 100.0, GameState.format_rp(int_l)
				],
				11, ThemeBuilder.STATUS_DANGER, 700, true
			))
		cbox.add_child(cvb)
		bvb.add_child(cbox)

	var lrow: GridContainer = GridContainer.new()
	lrow.columns = mini(2, GameData.LOAN_PRODUCTS.size())
	lrow.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	lrow.add_theme_constant_override("h_separation", 8)
	lrow.add_theme_constant_override("v_separation", 8)
	for prod in GameData.LOAN_PRODUCTS:
		var amt: int = int(prod["amount"])
		var lb: Button = Button.new()
		lb.text = ""
		lb.custom_minimum_size = Vector2(0, 56)
		lb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		lb.disabled = (debt + amt > limit)
		ThemeBuilder.style_button(lb, "primary", true)
		var lm: MarginContainer = MarginContainer.new()
		lm.set_anchors_preset(Control.PRESET_FULL_RECT)
		lm.mouse_filter = Control.MOUSE_FILTER_IGNORE
		lm.add_theme_constant_override("margin_left", 10)
		lm.add_theme_constant_override("margin_right", 10)
		lm.add_theme_constant_override("margin_top", 6)
		lm.add_theme_constant_override("margin_bottom", 6)
		var lvb: VBoxContainer = VBoxContainer.new()
		lvb.alignment = BoxContainer.ALIGNMENT_CENTER
		lvb.mouse_filter = Control.MOUSE_FILTER_IGNORE
		lvb.add_theme_constant_override("separation", 2)
		var ltop: HBoxContainer = PixelAtlas.make_icon_label_row("coin", "Ajukan %s" % str(prod["name"]), 12, ThemeBuilder.TEXT_LIGHT, 14, true)
		ltop.mouse_filter = Control.MOUSE_FILTER_IGNORE
		lvb.add_child(ltop)
		var lsub: Label = ThemeBuilder.make_mono_label("+%s (Bunga %.1f%%/hari)" % [GameState.format_short_rp(amt), float(prod["daily_interest_rate"]) * 100.0], 11, ThemeBuilder.GOLD_BRIGHT, 700, true)
		lsub.mouse_filter = Control.MOUSE_FILTER_IGNORE
		lvb.add_child(lsub)
		lm.add_child(lvb)
		lb.add_child(lm)
		lb.pressed.connect(func():
			var res: Dictionary = GameState.take_bank_loan(prod)
			if bool(res["ok"]):
				SoundFX.coin()
				on_toast.call("Pinjaman %s cair!" % GameState.format_rp(amt))
				on_changed.call()
			else:
				SoundFX.error()
				on_toast.call("Melebihi plafon kredit bank!")
		)
		lrow.add_child(lb)
	bvb.add_child(lrow)

	if debt > 0:
		var repay_hb: HBoxContainer = HBoxContainer.new()
		repay_hb.add_theme_constant_override("separation", 8)
		var b_part: Button = Button.new()
		b_part.text = "Cicil Rp500rb"
		b_part.disabled = GameState.kas < 500000
		ThemeBuilder.style_button(b_part, "success")
		b_part.pressed.connect(func():
			var r: Dictionary = GameState.repay_bank_loan(500000)
			if bool(r["ok"]):
				SoundFX.win()
				on_toast.call("Cicilan utang %s terbayar!" % GameState.format_rp(int(r["paid"])))
				on_changed.call()
		)
		repay_hb.add_child(b_part)

		var b_full: Button = Button.new()
		b_full.text = "Lunasi Semua (%s)" % GameState.format_rp(debt)
		b_full.disabled = GameState.kas < debt
		ThemeBuilder.style_button(b_full, "gold")
		b_full.pressed.connect(func():
			var r: Dictionary = GameState.repay_bank_loan(debt)
			if bool(r["ok"]):
				SoundFX.win()
				on_toast.call("Seluruh utang bank LUNAS!")
				on_changed.call()
		)
		repay_hb.add_child(b_full)
		bvb.add_child(repay_hb)

	bank_card.add_child(bvb)
	container.add_child(bank_card)

	# 3. Supplier Quality Tiers + R&D Signature Menus
	var rd_card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, Color("#52B788"), 12)
	TutorialScripts.tag_target(rd_card, "empire-rd-supplier")
	var rvb: VBoxContainer = VBoxContainer.new()
	rvb.add_theme_constant_override("separation", 8)
	rvb.add_child(PixelAtlas.make_icon_label_row("bulb", "TIER KUALITAS SUPPLIER & R&D MENU SIGNATURE", 15, Color("#52B788"), 16))

	var t_row: GridContainer = GridContainer.new()
	t_row.columns = mini(3, GameData.SUPPLIER_TIERS.size())
	t_row.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	t_row.add_theme_constant_override("h_separation", 8)
	t_row.add_theme_constant_override("v_separation", 8)
	for tier in GameData.SUPPLIER_TIERS:
		var tid: String = str(tier["id"])
		var is_sel: bool = (GameState.supplier_tier == tid)
		var tb: Button = Button.new()
		tb.text = ""
		tb.custom_minimum_size = Vector2(0, 68)
		tb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		ThemeBuilder.style_button(tb, "tab_active" if is_sel else "secondary", true)
		var tm: MarginContainer = MarginContainer.new()
		tm.set_anchors_preset(Control.PRESET_FULL_RECT)
		tm.mouse_filter = Control.MOUSE_FILTER_IGNORE
		tm.add_theme_constant_override("margin_left", 8)
		tm.add_theme_constant_override("margin_right", 8)
		tm.add_theme_constant_override("margin_top", 5)
		tm.add_theme_constant_override("margin_bottom", 5)
		var tvb: VBoxContainer = VBoxContainer.new()
		tvb.mouse_filter = Control.MOUSE_FILTER_IGNORE
		tvb.add_theme_constant_override("separation", 2)
		var t_head: Label = ThemeBuilder.make_bold_label("%s%s" % ["[AKTIF] " if is_sel else "", str(tier["name"])], 12, ThemeBuilder.TEXT_DARK if is_sel else ThemeBuilder.GOLD_BRIGHT, true)
		t_head.mouse_filter = Control.MOUSE_FILTER_IGNORE
		tvb.add_child(t_head)
		var t_desc: Label = ThemeBuilder.make_label(str(tier["desc"]), 11, Color("#422B1A") if is_sel else ThemeBuilder.TEXT_MUTED, true)
		t_desc.mouse_filter = Control.MOUSE_FILTER_IGNORE
		tvb.add_child(t_desc)
		tm.add_child(tvb)
		tb.add_child(tm)
		tb.pressed.connect(func():
			SoundFX.click()
			GameState.supplier_tier = tid
			on_toast.call("Tier supplier diubah ke %s!" % str(tier["name"]))
			on_changed.call()
		)
		t_row.add_child(tb)
	rvb.add_child(t_row)

	var rd_grid: GridContainer = GridContainer.new()
	rd_grid.columns = 2
	rd_grid.add_theme_constant_override("h_separation", 8)
	rd_grid.add_theme_constant_override("v_separation", 8)
	for m in GameData.MENUS:
		var rd_cost: int = int(m.get("rd_cost", 0))
		if rd_cost <= 0:
			continue
		var mid: String = str(m["id"])
		var unlocked: bool = bool(GameState.enabled_menus.get(mid, false))
		var mc: PanelContainer = ThemeBuilder.make_card(Color("#20140E"), Color("#52B788") if unlocked else ThemeBuilder.WOOD_BEVEL, 10)
		mc.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var mvb2: VBoxContainer = VBoxContainer.new()
		var mh: HBoxContainer = HBoxContainer.new()
		mh.add_theme_constant_override("separation", 8)
		mh.add_child(PixelAtlas.make_icon_rect("menu_" + mid, 38))
		var minfo: VBoxContainer = VBoxContainer.new()
		minfo.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		minfo.add_child(ThemeBuilder.make_label("%s — Harga Dasar %s" % [str(m["name"]), GameState.format_rp(int(m["base_price"]))], 13, ThemeBuilder.TEXT_LIGHT, true))
		minfo.add_child(ThemeBuilder.make_label(str(m["desc"]), 11, ThemeBuilder.TEXT_MUTED, true))
		mh.add_child(minfo)
		mvb2.add_child(mh)
		var rb: Button = Button.new()
		rb.text = "SUDAH DIRISET & AKTIF" if unlocked else "Riset Resep (%s)" % GameState.format_short_rp(rd_cost)
		rb.icon = PixelAtlas.get_icon("star" if unlocked else "bulb")
		rb.disabled = unlocked or GameState.kas < rd_cost
		ThemeBuilder.style_button(rb, "success" if unlocked else "gold")
		rb.pressed.connect(func():
			if unlocked or GameState.kas < rd_cost:
				return
			GameState.enabled_menus[mid] = true
			GameState.record_cash_transaction("rd", -rd_cost, "R&D Menu: %s" % str(m["name"]))
			GameState.data_score += 1
			SoundFX.win()
			on_toast.call("Menu %s berhasil diriset & masuk daftar jual! Data +1." % str(m["name"]))
			on_changed.call()
		)
		mvb2.add_child(rb)
		mc.add_child(mvb2)
		rd_grid.add_child(mc)
	rvb.add_child(rd_grid)
	rd_card.add_child(rvb)
	container.add_child(rd_card)
