class_name HrTab
extends RefCounted
## KOHPITIAM — Prep Tab 6: Big Ambitions HR, Colored Stamina/Morale Progress Bars, Training Cap & 2-Col Recruitment

static func _bar_color(val: int) -> Color:
	if val >= 60: return Color("#52B788")
	if val >= 35: return Color("#F59E0B")
	return Color("#E85D5D")

static func _make_stat_bar(label_txt: String, val: int, fill_col: Color, icon_id: String = "") -> HBoxContainer:
	var hb: HBoxContainer = HBoxContainer.new()
	hb.add_theme_constant_override("separation", 6)
	if not icon_id.is_empty():
		hb.add_child(PixelAtlas.make_icon_rect(icon_id, 14))
	var l: Label = ThemeBuilder.make_label(label_txt, 11, ThemeBuilder.TEXT_MUTED, false)
	l.custom_minimum_size = Vector2(84, 0)
	hb.add_child(l)
	var pb: ProgressBar = ProgressBar.new()
	pb.min_value = 0.0
	pb.max_value = 100.0
	pb.value = clampf(float(val), 0.0, 100.0)
	pb.show_percentage = false
	pb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	pb.custom_minimum_size = Vector2(70, 10)
	var fsb: StyleBoxFlat = StyleBoxFlat.new()
	fsb.bg_color = fill_col
	fsb.set_corner_radius_all(3)
	pb.add_theme_stylebox_override("fill", fsb)
	hb.add_child(pb)
	var vl: Label = ThemeBuilder.make_mono_label("%d%%" % val, 11, fill_col)
	vl.custom_minimum_size = Vector2(36, 0)
	vl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	hb.add_child(vl)
	return hb

static func build(container: VBoxContainer, on_changed: Callable, on_toast: Callable) -> void:
	var team: Dictionary = GameState.get_team_stats()
	var train_cfg: Dictionary = BalanceConfig.PREP_BALANCE["hr_training"]
	var train_cost: int = int(train_cfg["cost"])
	var max_train: int = int(train_cfg["max_sessions_per_day"])
	var train_capped: bool = GameState.hr_train_count_today >= max_train

	# Header Team Shift Summary
	var bar: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.GOLD_BRIGHT, 12)
	TutorialScripts.tag_target(bar, "hr-shift-bar")
	var bvb: VBoxContainer = VBoxContainer.new()
	bvb.add_theme_constant_override("separation", 5)
	bvb.add_child(PixelAtlas.make_icon_label_row(
		"users",
		"TIM KEDAI UTAMA: %d Aktif (%d Istirahat)  |  Speed: %d%%  |  Output: %d%%  |  Gaji: %s/hr  |  Latih: %d/%d" % [
			int(team["count"]), int(team["resting_count"]), int(round(float(team["speed_mult"]) * 100.0)),
			int(team["avg_condition_pct"]), GameState.format_short_rp(GameState.get_daily_payroll()),
			GameState.hr_train_count_today, max_train
		],
		12, ThemeBuilder.GOLD_BRIGHT, 16, true
	))
	var roles_arr: Array = []
	for r in team["active_roles"]:
		roles_arr.append("%s (%s)" % [str(r["label"]), str(r["summary"])])
	bvb.add_child(ThemeBuilder.make_label("Bonus Peran Aktif: " + (", ".join(roles_arr) if not roles_arr.is_empty() else "Mode Awen Solo (72% Speed)"), 12, Color("#7BE3B3"), true))
	bar.add_child(bvb)
	container.add_child(bar)

	# Active Employees
	container.add_child(PixelAtlas.make_icon_label_row("clipboard", "KARYAWAN AKTIF (%d)  •  Kuota Latih Hari Ini: %d/%d" % [GameState.employees.size(), GameState.hr_train_count_today, max_train], 14, Color("#52B788"), 16))
	if GameState.employees.is_empty():
		container.add_child(ThemeBuilder.make_label("Kamu bekerja sendirian (Awen Solo). Hemat gaji Rp0/hari, tetapi layanan lebih lambat (72%). Rekrut staf di bawah saat omzet ramai!", 12, ThemeBuilder.TEXT_MUTED, true))

	for idx in range(GameState.employees.size()):
		var emp: Dictionary = GameState.employees[idx]
		var eid: String = str(emp["id"])
		var cond: Dictionary = GameState.get_employee_condition_factor(emp)
		var spec: Dictionary = GameState.get_employee_role_spec(emp)
		var st_d: Dictionary = emp.get("stats", {})
		var br_id: String = str(emp.get("assigned_branch", ""))
		var resting: bool = bool(emp.get("resting_today", false))
		var stamina_v: int = int(cond["stamina"])
		var morale_v: int = int(cond["morale"])

		var card: PanelContainer = ThemeBuilder.make_card(Color("#251A13") if resting else ThemeBuilder.BG_CARD, ThemeBuilder.GOLD_BRIGHT if resting else ThemeBuilder.WOOD_BEVEL, 10)
		if idx == 0:
			TutorialScripts.tag_target(card, "hr-active-card")
		var hb: HBoxContainer = HBoxContainer.new()
		hb.add_theme_constant_override("separation", 10)
		hb.add_child(ThemeBuilder.make_portrait(str(emp.get("portrait", "awen")), Vector2(64, 64)))

		var ivb: VBoxContainer = VBoxContainer.new()
		ivb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		ivb.add_theme_constant_override("separation", 3)
		var loc_tag: String = "  •  Cabang: %s" % br_id if not br_id.is_empty() else ("  •  CUTI ISTIRAHAT (+45 Energi, +15 Moral)" if resting else "  •  Kedai Utama (Output %d%%)" % int(round(float(cond["condition_mult"]) * 100.0)))
		ivb.add_child(ThemeBuilder.make_bold_label("%s — %s%s" % [str(emp["name"]), str(emp["role"]), loc_tag], 13, ThemeBuilder.TEXT_LIGHT, true))
		ivb.add_child(ThemeBuilder.make_mono_label("%s: %s  |  Gaji: %s/hr  |  SPD:%d QLT:%d SVC:%d STA:%d" % [
			str(spec["label"]), str(spec["summary"]), GameState.format_short_rp(int(emp["daily_wage"])),
			int(st_d.get("speed", 60)), int(st_d.get("quality", 60)), int(st_d.get("service", 60)), int(st_d.get("stamina", 75))
		], 11, ThemeBuilder.STATUS_GOOD, 700, true))
		ivb.add_child(_make_stat_bar("Energi Shift", stamina_v, _bar_color(stamina_v), "bolt"))
		ivb.add_child(_make_stat_bar("Moral Kerja", morale_v, _bar_color(morale_v), "heart"))
		hb.add_child(ivb)

		var act_vb: VBoxContainer = VBoxContainer.new()
		act_vb.add_theme_constant_override("separation", 4)
		var b_tr: Button = Button.new()
		b_tr.text = "Kuota Latih Habis" if train_capped else "Latih (+%d Energi, %s)" % [int(train_cfg["stamina_recover"]), GameState.format_short_rp(train_cost)]
		b_tr.icon = PixelAtlas.get_icon("star" if train_capped else "trophy")
		b_tr.disabled = train_capped or GameState.kas < train_cost
		ThemeBuilder.style_button(b_tr, "primary")
		b_tr.pressed.connect(func():
			var res: Dictionary = GameState.train_employee(eid)
			if not bool(res.get("ok", false)):
				SoundFX.error()
				if str(res.get("reason", "")) == "cap_reached":
					on_toast.call("Kuota pelatihan staf hari ini sudah habis (maks %d×/hari)." % max_train)
				return
			SoundFX.serve()
			on_toast.call("Bonus & pelatihan %s untuk %s! Energi +%d, Moral +%d, Speed/Service +%d, Percaya +%d." % [
				GameState.format_rp(train_cost), str(emp["name"]),
				int(train_cfg["stamina_recover"]), int(train_cfg["morale_gain"]),
				int(train_cfg["speed_gain"]), int(train_cfg["percaya_gain"])
			])
			on_changed.call()
		)
		act_vb.add_child(b_tr)

		var row2: HBoxContainer = HBoxContainer.new()
		row2.add_theme_constant_override("separation", 4)
		var b_rest: Button = Button.new()
		b_rest.text = "Masuk" if resting else "Istirahat"
		b_rest.icon = PixelAtlas.get_icon("play" if resting else "hourglass")
		b_rest.disabled = not br_id.is_empty()
		ThemeBuilder.style_button(b_rest, "gold" if resting else "secondary")
		b_rest.pressed.connect(func():
			SoundFX.click()
			emp["resting_today"] = not resting
			on_changed.call()
		)
		row2.add_child(b_rest)

		var b_fire: Button = Button.new()
		b_fire.text = "Pecat"
		ThemeBuilder.style_button(b_fire, "danger")
		b_fire.pressed.connect(func():
			SoundFX.click()
			GameState.employees.remove_at(idx)
			on_toast.call("%s diberhentikan dari tim (hemat %s/hari)." % [str(emp["name"]), GameState.format_rp(int(emp["daily_wage"]))])
			on_changed.call()
		)
		row2.add_child(b_fire)
		act_vb.add_child(row2)

		hb.add_child(act_vb)
		card.add_child(hb)
		container.add_child(card)

	# Hiring Pool (Clean 2-Column Candidate Grid)
	container.add_child(PixelAtlas.make_icon_label_row("compass", "BURSA PENCARI KERJA (REKRUTMEN SESUAI SPESIALISASI PERAN)", 14, ThemeBuilder.GOLD_BRIGHT, 16))
	var cand_grid: GridContainer = GridContainer.new()
	TutorialScripts.tag_target(cand_grid, "hr-candidates")
	cand_grid.columns = 2
	cand_grid.add_theme_constant_override("h_separation", 8)
	cand_grid.add_theme_constant_override("v_separation", 8)
	for tpl in GameData.EMPLOYEE_ROSTER_POOL:
		var tid: String = str(tpl["id"])
		var hired: bool = false
		for e in GameState.employees:
			if str(e["id"]) == tid:
				hired = true
				break
		if hired or (tid == "kaksiti" and bool(GameState.flags.get("kaksiti_left", false))):
			continue
		var fee: int = int(tpl["hire_fee"])
		var spec: Dictionary = GameState.get_employee_role_spec(tpl)
		var st_t: Dictionary = tpl["stats"]

		var card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.WOOD_BEVEL, 10)
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var cvb: VBoxContainer = VBoxContainer.new()
		cvb.add_theme_constant_override("separation", 6)

		var head_hb: HBoxContainer = HBoxContainer.new()
		head_hb.add_theme_constant_override("separation", 8)
		head_hb.add_child(ThemeBuilder.make_portrait(str(tpl.get("portrait", "awen")), Vector2(52, 52)))
		var ivb: VBoxContainer = VBoxContainer.new()
		ivb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		ivb.add_child(ThemeBuilder.make_bold_label("%s — %s" % [str(tpl["name"]), str(tpl["role"])], 13, ThemeBuilder.GOLD_BRIGHT, true))
		ivb.add_child(ThemeBuilder.make_mono_label("Gaji: %s/hr | Rekrut: %s" % [GameState.format_short_rp(int(tpl["daily_wage"])), GameState.format_short_rp(fee) if fee > 0 else "Gratis"], 11, ThemeBuilder.TEXT_LIGHT, 700, true))
		ivb.add_child(ThemeBuilder.make_label("%s: %s" % [str(spec["label"]), str(spec["summary"])], 11, ThemeBuilder.STATUS_GOOD, true))
		head_hb.add_child(ivb)
		cvb.add_child(head_hb)

		cvb.add_child(ThemeBuilder.make_mono_label("SPD:%d  •  QLT:%d  •  SVC:%d  •  STA:%d" % [int(st_t["speed"]), int(st_t["quality"]), int(st_t["service"]), int(st_t["stamina"])], 11, ThemeBuilder.TEXT_MUTED, 700, true))

		var b_hire: Button = Button.new()
		b_hire.text = "+ Rekrut %s" % (("(%s)" % GameState.format_rp(fee)) if fee > 0 else "(Gratis)")
		b_hire.disabled = GameState.kas < fee
		ThemeBuilder.style_button(b_hire, "gold")
		b_hire.pressed.connect(func():
			if GameState.kas < fee:
				return
			var rec: Dictionary = tpl.duplicate(true)
			rec["morale"] = int(BalanceConfig.TEAM_STATS_BALANCE["default_morale"])
			rec["current_stamina"] = int(BalanceConfig.TEAM_STATS_BALANCE["default_current_stamina"])
			rec["resting_today"] = false
			rec["days_worked"] = 0
			rec["assigned_branch"] = ""
			GameState.employees.append(GameState.normalize_employee_record(rec))
			if fee > 0:
				GameState.record_cash_transaction("hr", -fee, "Rekrut Staf: %s" % str(tpl["name"]))
			if GameState.employees.size() >= 2:
				GameState.unlock_achievement("hr_boss")
			SoundFX.win()
			on_toast.call("%s resmi bergabung ke tim Kedai Hok Seng!" % str(tpl["name"]))
			on_changed.call()
		)
		cvb.add_child(b_hire)
		card.add_child(cvb)
		cand_grid.add_child(card)
	container.add_child(cand_grid)
