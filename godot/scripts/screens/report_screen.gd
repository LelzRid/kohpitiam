class_name ReportScreen
extends Control
## KOHPITIAM — Visual-First Nightly Scorecard & Financial Report
## 1:1 Parity with kohpitiam/js/ui/dashboard.js (renderNightlyReport):
## - Top 3 Core Speedometer Arc Gauges (Laba/Rugi Hari Ini, Titik Impas BEP, Saldo Kas Akhir)
## - Compact Telemetry Chips (Kepuasan, OpEx, Pungli Breakdown, Dead Stock, Cabang, Skor Endless)
## - Collapsible "Analisis Lengkap" (Reconciled Cash Waterfall, Interactive Top 6 Menu Bar Chart,
##   Visual Menu Performance Cards, Detailed P&L Table, Waste & Branches)
## - Full Endless Game-Over Handler with SQLite + Local Fallback Scoreboard Submission

signal next_day_requested
signal day7_duel_requested
signal return_title_requested
signal open_scoreboard_requested
signal tutorial_replay_requested

var _advanced_open: bool = false
var _advanced_user_toggled: bool = false

func rebuild() -> void:
	if not _advanced_user_toggled:
		_advanced_open = GameState.day > 1
	_render()

func _render() -> void:
	for c in get_children():
		c.queue_free()

	var sc: ScrollContainer = ScrollContainer.new()
	sc.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(sc)

	var wrap: MarginContainer = MarginContainer.new()
	wrap.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	wrap.add_theme_constant_override("margin_left", 36)
	wrap.add_theme_constant_override("margin_right", 36)
	wrap.add_theme_constant_override("margin_top", 14)
	wrap.add_theme_constant_override("margin_bottom", 24)
	sc.add_child(wrap)

	var vb: VBoxContainer = VBoxContainer.new()
	vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vb.add_theme_constant_override("separation", 12)
	wrap.add_child(vb)

	var l: Dictionary = GameState.daily_ledger
	var bep: Dictionary = GameState.calculate_bep()
	var rev: int = int(l.get("revenue", 0))
	var tips: int = int(l.get("tips", 0))
	var vip_b: int = int(l.get("vip_bonus", 0))
	var branch_net: int = int(l.get("branch_net_profit", 0))
	var cogs: int = int(l.get("cogs", 0))
	var opex: int = int(l.get("opex", 0))
	var payroll: int = int(l.get("payroll", 0))
	var rent_p: int = int(l.get("rent_paid", 0))
	var int_p: int = int(l.get("interest_paid", 0))
	var ill: int = int(l.get("illegal_surcharges", 0))
	var waste: int = int(l.get("waste_cost", 0))
	var net: int = rev + tips + vip_b + branch_net - cogs - opex - payroll - rent_p - int_p - ill

	var served: int = int(l.get("served_count", 0))
	var bep_units: int = maxi(1, int(bep.get("bep_units", 1)))
	var bep_pct: int = mini(100, int(round((float(served) / float(bep_units)) * 100.0)))
	var cash_target: int = BalanceConfig.get_cash_gauge_target(GameState.mode)
	var kas_pct: int = clampi(int(round((float(GameState.kas) / float(maxi(1, cash_target))) * 100.0)), 0, 100)
	var sat: int = int(l.get("satisfaction_score", 85))
	var sat_icon_id: String = "star" if sat >= 85 else ("heart" if sat >= 70 else "warning")
	var margin_pct: int = clampi(int(round((float(net) / float(rev)) * 100.0)), 0, 100) if rev > 0 else 0
	var go: Dictionary = GameState.check_endless_game_over()
	var is_game_over: bool = bool(go.get("failed", false))

	# 1. Header Strip (Matches Web Nightly Scorecard Header + Top CTA)
	var hdr: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_PANEL, ThemeBuilder.BRASS, 14)
	var hdr_hb: HBoxContainer = HBoxContainer.new()
	hdr_hb.add_theme_constant_override("separation", 12)
	var h_left: VBoxContainer = VBoxContainer.new()
	h_left.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h_left.add_theme_constant_override("separation", 4)
	var day_badge_txt: String = "TUTUP BUKU • HARI %d%s" % [int(l.get("day", GameState.day)), "/7" if GameState.mode == "story" else ""]
	h_left.add_child(ThemeBuilder.make_pixel_badge(day_badge_txt, Color("#6B4B12"), ThemeBuilder.GOLD_BRIGHT, 8))
	h_left.add_child(ThemeBuilder.make_bold_label("Ringkasan Malam Hari %d" % int(l.get("day", GameState.day)), 20, ThemeBuilder.GOLD_BRIGHT, true))
	h_left.add_child(ThemeBuilder.make_mono_label(
		"Terlayani: %d tamu (Dine-in %d | Bungkus %d) • Gagal/Batal: %d • Rasa %d | Cepat %d | Nyaman %d" % [
			served, int(l.get("dine_in_count", 0)), int(l.get("take_out_count", 0)),
			int(l.get("lost_count", 0)) + int(l.get("angry_count", 0)),
			int(l.get("taste_score", 85)), int(l.get("speed_score", 85)), int(l.get("comfort_score", 85)),
		],
		11,
		ThemeBuilder.TEXT_MUTED,
		600,
		true
	))
	hdr_hb.add_child(h_left)

	var h_right: HBoxContainer = HBoxContainer.new()
	h_right.add_theme_constant_override("separation", 8)
	h_right.alignment = BoxContainer.ALIGNMENT_CENTER
	var tut_b: Button = Button.new()
	tut_b.text = "? Panduan"
	ThemeBuilder.style_button(tut_b, "secondary")
	tut_b.pressed.connect(func():
		SoundFX.play_click()
		tutorial_replay_requested.emit()
	)
	h_right.add_child(tut_b)

	if not is_game_over:
		var top_cta: Button = _make_proceed_button(false)
		h_right.add_child(top_cta)
	hdr_hb.add_child(h_right)
	hdr.add_child(hdr_hb)
	vb.add_child(hdr)

	# 2. Core 4 Speedometer Arc Gauges (Laba/Rugi, BEP, Saldo Kas Akhir, Kepuasan Tamu)
	var g_hb: HBoxContainer = HBoxContainer.new()
	g_hb.add_theme_constant_override("separation", 10)

	var net_col: Color = Color("#45d19e") if net >= 0 else Color("#ef6461")
	var r_laba_card: PanelContainer = _make_gauge_card(
		float(maxi(12, margin_pct)) if net >= 0 else 100.0,
		("+%d%%" % margin_pct) if net >= 0 else "RUGI",
		net_col,
		GameState.format_short_rp(net),
		Color("#5be3b3") if net >= 0 else Color("#ff8585"),
		"LABA / RUGI",
		"uang masuk dikurangi semua biaya",
		GameState.format_rp(net),
		BaGlossary.get_tooltip_text("laba_rugi"),
		"coin"
	)
	TutorialScripts.tag_target(r_laba_card, "report-laba")
	g_hb.add_child(r_laba_card)

	var bep_col: Color = Color("#45d19e") if bep_pct >= 100 else Color("#ffd166")
	var r_bep_card: PanelContainer = _make_gauge_card(
		float(bep_pct),
		"BEP" if bep_pct >= 100 else "%d%%" % bep_pct,
		bep_col,
		"BEP OK" if bep_pct >= 100 else "%d%%" % bep_pct,
		bep_col,
		"TITIK IMPAS (BEP)",
		"minimal porsi biar modal balik",
		"%s  •  %d/%d porsi" % [GameState.format_short_rp(rev + tips), served, bep_units],
		BaGlossary.get_tooltip_text("bep"),
		"ledger"
	)
	TutorialScripts.tag_target(r_bep_card, "report-bep")
	g_hb.add_child(r_bep_card)

	var kas_col: Color = Color("#45d19e") if kas_pct >= 100 else Color("#ffd166")
	var kas_sub: String = ("%s / %s" % [GameState.format_rp(GameState.kas), GameState.format_short_rp(cash_target)]) if GameState.mode == "story" else ("%s  •  Skor %d" % [GameState.format_rp(GameState.kas), GameState.endless_score])
	var r_kas_card: PanelContainer = _make_gauge_card(
		float(kas_pct),
		"%d%%" % kas_pct,
		kas_col,
		GameState.format_short_rp(GameState.kas),
		kas_col,
		"SALDO KAS AKHIR",
		"uang tunai siap dipakai besok",
		kas_sub,
		BaGlossary.get_tooltip_text("solvabilitas"),
		"building"
	)
	TutorialScripts.tag_target(r_kas_card, "report-kas")
	g_hb.add_child(r_kas_card)

	var sat_col: Color = Color("#45d19e") if sat >= 80 else (Color("#ffd166") if sat >= 60 else Color("#ef6461"))
	var r_sat_card: PanelContainer = _make_gauge_card(
		float(sat),
		"%d/100" % sat,
		sat_col,
		"%d%%" % sat,
		sat_col,
		"KEPUASAN TAMU",
		"rasa, kecepatan saji & nyaman",
		"Rasa %d • Cepat %d • Nyaman %d" % [int(l.get("taste_score", 85)), int(l.get("speed_score", 85)), int(l.get("comfort_score", 85))],
		"Skor Kepuasan = Rasa 40% + Kecepatan Saji 30% + Kenyamanan 30%",
		sat_icon_id
	)
	TutorialScripts.tag_target(r_sat_card, "report-sat")
	g_hb.add_child(r_sat_card)
	vb.add_child(g_hb)

	# 3. Compact Telemetry Chip Strip
	var chip_flow: HFlowContainer = HFlowContainer.new()
	chip_flow.add_theme_constant_override("h_separation", 8)
	chip_flow.add_theme_constant_override("v_separation", 6)
	chip_flow.add_child(_make_chip("Kepuasan %d/100" % sat, "good" if sat >= 75 else "warn", "", sat_icon_id))
	chip_flow.add_child(_make_chip("OpEx %s" % GameState.format_short_rp(opex), "warn", BaGlossary.get_tooltip_text("opex"), "bolt"))
	if ill > 0:
		var ib_list: Array = l.get("illegal_breakdown", [])
		if ib_list.is_empty():
			chip_flow.add_child(_make_chip("Pungli: -%s" % GameState.format_short_rp(ill), "danger", "", "warning"))
		else:
			for b in ib_list:
				chip_flow.add_child(_make_chip("%s: -%s" % [str(b.get("label", "Pungli")), GameState.format_short_rp(int(b.get("amount", 0)))], "danger", "", "warning"))
	else:
		chip_flow.add_child(_make_chip("Bebas Pungli", "good", "", "star"))
	chip_flow.add_child(_make_chip(
		("Basi: -%s" % GameState.format_short_rp(waste)) if waste > 0 else "Nol Basi",
		"warn" if waste > 0 else "good",
		"",
		"box" if waste > 0 else "star"
	))
	if branch_net != 0:
		chip_flow.add_child(_make_chip(
			"Cabang %s%s" % ["+" if branch_net > 0 else "", GameState.format_short_rp(branch_net)],
			"good" if branch_net > 0 else "danger",
			"",
			"home"
		))
	if GameState.mode == "sandbox":
		var sc_data: Dictionary = GameState.compute_endless_score()
		chip_flow.add_child(_make_chip(
			"Skor %d (%s — %s)" % [int(sc_data["total"]), str(sc_data["rank"]), str(sc_data["rank_title"])],
			"good",
			"",
			"trophy"
		))
	vb.add_child(chip_flow)

	# 4. Collapsible "Analisis Lengkap" (Charts + Menu Cards + Detailed P&L)
	var adv_card: PanelContainer = ThemeBuilder.make_card(Color("#211610"), ThemeBuilder.WOOD_BEVEL, 12)
	var adv_vb: VBoxContainer = VBoxContainer.new()
	adv_vb.add_theme_constant_override("separation", 12)

	var toggle_hb: HBoxContainer = HBoxContainer.new()
	TutorialScripts.tag_target(toggle_hb, "report-advanced")
	toggle_hb.add_theme_constant_override("separation", 10)
	var toggle_btn: Button = Button.new()
	toggle_btn.text = "%s Analisis Lengkap (Arus Kas, Top 6 Menu & Rincian Laba Rugi)" % ("[-]" if _advanced_open else "[+]")
	toggle_btn.icon = PixelAtlas.get_icon("chart")
	toggle_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	toggle_btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
	ThemeBuilder.style_button(toggle_btn, "secondary")
	toggle_btn.pressed.connect(func():
		SoundFX.play_click()
		_advanced_open = not _advanced_open
		_advanced_user_toggled = true
		_render()
	)
	toggle_hb.add_child(toggle_btn)
	toggle_hb.add_child(ThemeBuilder.make_badge(
		"TERBUKA" if _advanced_open else "KLIK BUKA",
		ThemeBuilder.JADE if _advanced_open else ThemeBuilder.WOOD_BEVEL,
		ThemeBuilder.BG_CREAM
	))
	adv_vb.add_child(toggle_hb)

	if _advanced_open:
		# Row A: Reconciled Cash Waterfall + Interactive Top 6 Menu Bar Chart
		var charts_hb: HBoxContainer = HBoxContainer.new()
		charts_hb.add_theme_constant_override("separation", 12)

		var wf_c: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.BRASS, 12)
		wf_c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var wf_vb: VBoxContainer = VBoxContainer.new()
		wf_vb.add_theme_constant_override("separation", 6)
		wf_vb.add_child(PixelAtlas.make_icon_label_row("coin", "Arus Kas Hari %d (Reconciled Waterfall)" % int(l.get("day", GameState.day)), 14, ThemeBuilder.GOLD_BRIGHT, 16))
		wf_vb.add_child(BaCharts.make_waterfall_chart(GameState.build_cash_waterfall_steps(l), Vector2(0, 236)))
		wf_c.add_child(wf_vb)
		charts_hb.add_child(wf_c)

		var mb_c: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.JADE_GLOW, 12)
		mb_c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var mb_vb: VBoxContainer = VBoxContainer.new()
		mb_vb.add_theme_constant_override("separation", 6)
		mb_vb.add_child(PixelAtlas.make_icon_label_row("coffee", "Omzet vs Modal Bahan (Top 6 Menu — Arahkan Kursor)", 14, Color("#52B788"), 16))
		mb_vb.add_child(BaCharts.make_menu_bar_chart(l, Vector2(0, 236)))
		mb_c.add_child(mb_vb)
		charts_hb.add_child(mb_c)
		adv_vb.add_child(charts_hb)

		# Row B: Visual Menu Performance Cards
		var mcards_c: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.WOOD_BEVEL, 12)
		var mcvb: VBoxContainer = VBoxContainer.new()
		mcvb.add_theme_constant_override("separation", 8)
		mcvb.add_child(PixelAtlas.make_icon_label_row("trophy", "Kartu Menu Terlaris Hari %d" % int(l.get("day", GameState.day)), 14, ThemeBuilder.GOLD_BRIGHT, 16))
		mcvb.add_child(BaCharts.build_visual_menu_cards(l))
		mcards_c.add_child(mcvb)
		adv_vb.add_child(mcards_c)

		# Row C: Detailed P&L + Waste & Branches Breakdown
		var cols: HBoxContainer = HBoxContainer.new()
		cols.add_theme_constant_override("separation", 12)

		var pnl_card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.WOOD_BEVEL, 12)
		pnl_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var pvb: VBoxContainer = VBoxContainer.new()
		pvb.add_theme_constant_override("separation", 4)
		pvb.add_child(PixelAtlas.make_icon_label_row("chart", "RINCIAN LABA RUGI HARIAN (P&L)", 14, ThemeBuilder.GOLD_BRIGHT, 16))
		var lines: Array = [
			["Omzet Menu", GameState.format_rp(rev), Color("#45d19e")],
			["Tips Pelanggan", GameState.format_rp(tips), Color("#45d19e")],
			["Bonus VIP Streamer", GameState.format_rp(vip_b), Color("#ffd166")],
			["Laba Bersih Cabang", GameState.format_rp(branch_net), Color("#38bdf8")],
			["(-) HPP Bahan Terpakai", "-" + GameState.format_rp(cogs), Color("#f4a261")],
			["(-) OpEx & Listrik Alat", "-" + GameState.format_rp(opex), Color("#f4a261")],
			["(-) Gaji Karyawan", "-" + GameState.format_rp(payroll), Color("#f4a261")],
			["(-) Sewa Mingguan", "-" + GameState.format_rp(rent_p), Color("#ff8585")],
			["(-) Bunga Pinjaman Bank", "-" + GameState.format_rp(int_p), Color("#ff8585")],
			["(-) Biaya Siluman / Pungli", "-" + GameState.format_rp(ill), Color("#ff8585")],
		]
		for item in lines:
			var r: HBoxContainer = HBoxContainer.new()
			var k: Label = ThemeBuilder.make_label(str(item[0]), 12, ThemeBuilder.TEXT_LIGHT, false)
			k.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			r.add_child(k)
			r.add_child(ThemeBuilder.make_mono_label(str(item[1]), 12, item[2] as Color))
			pvb.add_child(r)
		pvb.add_child(HSeparator.new())
		var net_r: HBoxContainer = HBoxContainer.new()
		var nk: Label = ThemeBuilder.make_label("LABA BERSIH HARI INI", 14, Color("#FFF7E4"), false)
		nk.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		net_r.add_child(nk)
		net_r.add_child(ThemeBuilder.make_mono_label(GameState.format_rp(net), 15, Color("#45d19e") if net >= 0 else Color("#ff7675")))
		pvb.add_child(net_r)

		var kas_r: HBoxContainer = HBoxContainer.new()
		var kk: Label = ThemeBuilder.make_bold_label("SALDO KAS AKHIR (Utang Bank: %s)" % GameState.format_short_rp(GameState.get_total_bank_debt()), 12, ThemeBuilder.GOLD_BRIGHT, true)
		kk.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		kas_r.add_child(kk)
		kas_r.add_child(ThemeBuilder.make_mono_label(GameState.format_rp(GameState.kas), 14, ThemeBuilder.GOLD_BRIGHT))
		pvb.add_child(kas_r)
		pnl_card.add_child(pvb)
		cols.add_child(pnl_card)

		var det_card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.WOOD_BEVEL, 12)
		det_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var dvb: VBoxContainer = VBoxContainer.new()
		dvb.add_theme_constant_override("separation", 7)
		dvb.add_child(PixelAtlas.make_icon_label_row("box", "DEAD STOCK & BAHAN BASI: " + GameState.format_rp(waste), 14, Color("#f4a261"), 16))
		var wlist: Array = l.get("waste_details", [])
		if wlist.is_empty():
			dvb.add_child(ThemeBuilder.make_label("Hebat! Tidak ada bahan basi hari ini.", 12, Color("#45d19e"), true))
		else:
			for w in wlist:
				dvb.add_child(ThemeBuilder.make_label("• %s: %d porsi (%s)" % [str(w["name"]), int(w["qty"]), GameState.format_rp(int(w["value"]))], 12, Color("#ffadad"), true))

		var blist: Array = l.get("branch_breakdown", [])
		if not blist.is_empty():
			dvb.add_child(HSeparator.new())
			dvb.add_child(PixelAtlas.make_icon_label_row("map", "LAPORAN CABANG HARIAN", 14, Color("#38bdf8"), 16))
			for br in blist:
				dvb.add_child(ThemeBuilder.make_label("• %s (%s): Omzet %s | Laba %s" % [str(br["name"]), str(br["manager"]), GameState.format_rp(int(br["rev"])), GameState.format_rp(int(br["net"]))], 12, Color("#cfe9f7"), true))

		if GameState.mode == "sandbox":
			dvb.add_child(HSeparator.new())
			dvb.add_child(ThemeBuilder.make_label("Sewa Ruko Mingguan Berikutnya: %s (tiap Hari kelipatan 7)" % GameState.format_rp(GameState.get_endless_weekly_rent(GameState.day + 1)), 12, ThemeBuilder.GOLD_BRIGHT, true))

		det_card.add_child(dvb)
		cols.add_child(det_card)
		adv_vb.add_child(cols)

	adv_card.add_child(adv_vb)
	vb.add_child(adv_card)

	# 5. Endless Game Over Handler (if failed) OR Bottom Proceed CTA
	if is_game_over:
		var score_data: Dictionary = GameState.compute_endless_score()
		var go_card: PanelContainer = ThemeBuilder.make_card(Color("#361515"), Color("#ff6b6b"), 16)
		var gvb: VBoxContainer = VBoxContainer.new()
		gvb.add_theme_constant_override("separation", 8)
		gvb.add_child(PixelAtlas.make_icon_label_row("warning", str(go["headline"]), 20, Color("#ff8585"), 20))
		gvb.add_child(ThemeBuilder.make_label(str(go["detail"]), 13, Color("#ffd9d9"), true))
		gvb.add_child(ThemeBuilder.make_mono_label("Skor Akhir: %d | Peringkat: %s (%s) | Bertahan %d Hari" % [int(score_data["total"]), str(score_data["rank"]), str(score_data["rank_title"]), int(score_data["days_survived"])], 13, Color("#FFD166"), 700, true))

		var name_hb: HBoxContainer = HBoxContainer.new()
		var name_in: LineEdit = LineEdit.new()
		name_in.placeholder_text = "Nama kamu di Scoreboard (maks 24 huruf)"
		var saved_name: String = ScoreboardStore.get_last_player_name()
		name_in.text = saved_name if not saved_name.is_empty() else "Awen"
		name_in.max_length = 24
		name_in.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		name_hb.add_child(name_in)

		var submit_status: Label = ThemeBuilder.make_label("", 12, Color("#cfe3d8"), true)
		var save_sb: Button = Button.new()
		save_sb.text = "SIMPAN KE SCOREBOARD"
		save_sb.icon = PixelAtlas.get_icon("ledger")
		ThemeBuilder.style_button(save_sb, "gold")
		save_sb.pressed.connect(func():
			var clean_n: String = ScoreboardStore.sanitize_player_name(name_in.text)
			if clean_n.is_empty():
				SoundFX.play_error()
				submit_status.text = "Mohon masukkan namamu terlebih dahulu!"
				submit_status.add_theme_color_override("font_color", Color("#ff8585"))
				return
			save_sb.disabled = true
			save_sb.text = "MENYIMPAN..."
			save_sb.icon = PixelAtlas.get_icon("hourglass")
			ScoreboardStore.submit_score_async(score_data, clean_n, str(go["reason"]), func(res: Dictionary):
				if not is_inside_tree():
					return
				if not bool(res.get("ok", false)):
					SoundFX.play_error()
					save_sb.disabled = false
					save_sb.text = "SIMPAN KE SCOREBOARD"
					save_sb.icon = PixelAtlas.get_icon("ledger")
					submit_status.text = "Gagal menyimpan: %s" % str(res.get("error", "kesalahan tidak dikenal"))
					submit_status.add_theme_color_override("font_color", Color("#ff8585"))
					return
				SoundFX.play_success()
				var src_label: String = "SQLite Server" if str(res.get("source", "local")) == "sqlite" else "Penyimpanan Lokal"
				save_sb.text = "TERSIMPAN (#%d • %s)" % [int(res.get("position", 1)), src_label]
				save_sb.icon = PixelAtlas.get_icon("star")
				submit_status.text = "Skor tersimpan ke %s di posisi #%d!" % [src_label, int(res.get("position", 1))]
				submit_status.add_theme_color_override("font_color", Color("#45d19e"))
				open_scoreboard_requested.emit()
			)
		)
		name_hb.add_child(save_sb)
		gvb.add_child(name_hb)
		gvb.add_child(submit_status)

		var home_b: Button = Button.new()
		home_b.text = "Kembali ke Menu Utama"
		ThemeBuilder.style_button(home_b, "secondary")
		home_b.pressed.connect(func():
			SoundFX.play_click()
			GameState.clear_save()
			return_title_requested.emit()
		)
		gvb.add_child(home_b)
		go_card.add_child(gvb)
		vb.add_child(go_card)
		return

	vb.add_child(_make_proceed_button(true))

func _make_proceed_button(full_width: bool) -> Button:
	var act_b: Button = Button.new()
	act_b.custom_minimum_size = Vector2(0, 48) if full_width else Vector2(180, 40)
	if GameState.mode == "story" and GameState.day >= 7:
		act_b.text = "13:30 — MASUK KE MEJA BANK & DUEL DATA TERAKHIR! ->" if full_width else "Evaluasi Akhir ->"
		act_b.icon = PixelAtlas.get_icon("ledger")
		ThemeBuilder.style_button(act_b, "gold")
		act_b.pressed.connect(func():
			SoundFX.play_click()
			day7_duel_requested.emit()
		)
	else:
		act_b.text = ("LANJUT KE HARI %d ->" % (GameState.day + 1)) if full_width else ("Hari %d ->" % (GameState.day + 1))
		act_b.icon = PixelAtlas.get_icon("sun")
		ThemeBuilder.style_button(act_b, "gold")
		act_b.pressed.connect(func():
			SoundFX.play_click()
			next_day_requested.emit()
		)
	return act_b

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
		vb.add_child(t_hb)
	else:
		var t_lbl: Label = ThemeBuilder.make_bold_label(title, 12, ThemeBuilder.TEXT_LIGHT, true)
		t_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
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
		p.add_child(ThemeBuilder.make_label(text, 11, fg, false))
	return p
