class_name SupplyTab
extends RefCounted
## KOHPITIAM — Prep Tab 2: Fluctuating Commodity Market, 14-Day Sparklines, Stepper & Auto-Gap Restock

static func build(container: VBoxContainer, ui_state: Dictionary, on_changed: Callable, on_toast: Callable) -> void:
	var forecast: Dictionary = GameState.calculate_stock_forecast()
	var needed: Dictionary = forecast["needed"]
	var bond_fx: Dictionary = GameState.get_bond_effects()
	if not ui_state.has("buy_quantities") or typeof(ui_state["buy_quantities"]) != TYPE_DICTIONARY:
		ui_state["buy_quantities"] = {"kopi": 10, "susu": 10, "roti": 10, "telur": 10, "esgula": 10, "cup": 10}
	var buy_qtys: Dictionary = ui_state["buy_quantities"]

	# Market News, Glossary Hints & Quick Auto-Gap
	var news_card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.GOLD_BRIGHT, 12)
	TutorialScripts.tag_target(news_card, "market-news")
	var nvb: VBoxContainer = VBoxContainer.new()
	nvb.add_theme_constant_override("separation", 6)
	nvb.add_child(PixelAtlas.make_icon_label_row("scroll", "BERITA PASAR HARI %d: %s" % [GameState.day, PixelAtlas.strip_emojis(GameState.market_news)], 13, ThemeBuilder.GOLD_BRIGHT, 16, true))

	var info_hb: HBoxContainer = HBoxContainer.new()
	info_hb.add_theme_constant_override("separation", 8)
	var sub_txt: String = "Perkiraan tamu: ~%d  •  Tier Pemasok: %s" % [int(forecast["expected_customers"]), str(GameData.get_supplier_tier(GameState.supplier_tier)["name"])]
	if float(bond_fx["ingredient_cost_discount"]) > 0.0:
		sub_txt += "  •  [Ikatan] Diskon Pak Hok -%d%%" % int(round(float(bond_fx["ingredient_cost_discount"]) * 100.0))
	var sub_lbl: Label = ThemeBuilder.make_label(sub_txt, 12, ThemeBuilder.TEXT_MUTED, true)
	sub_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	info_hb.add_child(sub_lbl)
	info_hb.add_child(BaGlossary.make_term_label("fifo", "FIFO"))
	info_hb.add_child(BaGlossary.make_term_label("hpp_live", "HPP Live"))
	nvb.add_child(info_hb)

	if bool(bond_fx["has_market_intel"]):
		var cheap_names: Array = []
		var pricey_names: Array = []
		for ing in GameData.INGREDIENTS:
			var uc: int = GameState.get_ingredient_unit_cost(str(ing["id"]))
			var bp: float = float(ing["base_price"])
			if float(uc) <= bp * 0.94:
				cheap_names.append(str(ing["name"]).split(" ")[0])
			elif float(uc) >= bp * 1.12:
				pricey_names.append(str(ing["name"]).split(" ")[0])
		var intel_str: String = "Intel Pasar Bryan (Aktif): "
		intel_str += ("Peluang borong murah -> " + ", ".join(cheap_names)) if not cheap_names.is_empty() else "Harga bahan stabil di kisaran normal."
		if not pricey_names.is_empty():
			intel_str += "  |  Tahan stok: " + ", ".join(pricey_names)
		nvb.add_child(PixelAtlas.make_icon_label_row("compass", intel_str, 12, Color("#8CB8DE"), 14, true))

	var auto_cost: int = 0
	var gaps: Dictionary = {}
	for ing in GameData.INGREDIENTS:
		var iid: String = str(ing["id"])
		var cur: int = int(floor(float(GameState.stock.get(iid, 0.0))))
		var req: int = int(needed.get(iid, 10))
		var gap: int = maxi(0, req - cur)
		gaps[iid] = gap
		auto_cost += gap * GameState.get_ingredient_unit_cost(iid)

	var auto_b: Button = Button.new()
	TutorialScripts.tag_target(auto_b, "market-auto-gap")
	if auto_cost > 0:
		auto_b.text = "ISI KEKURANGAN SESUAI FORECAST (%s)" % GameState.format_rp(auto_cost)
		auto_b.icon = PixelAtlas.get_icon("bolt")
		ThemeBuilder.style_button(auto_b, "gold")
		auto_b.disabled = GameState.kas < auto_cost
		auto_b.pressed.connect(func():
			if GameState.kas < auto_cost:
				SoundFX.error()
				on_toast.call("Kas tidak cukup untuk isi cepat!")
				return
			for iid2 in gaps.keys():
				var g: int = int(gaps[iid2])
				if g > 0:
					GameState.stock[iid2] = float(GameState.stock.get(iid2, 0.0)) + float(g)
			GameState.record_cash_transaction("restock", -auto_cost, "Isi Cepat Stok Bahan Harian")
			SoundFX.coin()
			on_toast.call("Semua stok kurang berhasil diisi! (-%s)" % GameState.format_rp(auto_cost))
			on_changed.call()
		)
	else:
		auto_b.text = "SEMUA STOK SUDAH CUKUP UNTUK PERKIRAAN HARI INI"
		auto_b.icon = PixelAtlas.get_icon("star")
		auto_b.disabled = true
	nvb.add_child(auto_b)
	news_card.add_child(nvb)
	container.add_child(news_card)

	# Ingredient rows with PixelAtlas Icon + Stock Progress Bar + 14-Day Sparkline + Stepper (-5 / qty / +5 / +20) & Buy Button
	var first_ing: bool = true
	for ing in GameData.INGREDIENTS:
		var iid: String = str(ing["id"])
		var cur_st: float = float(GameState.stock.get(iid, 0.0))
		var req_st: int = int(needed.get(iid, 10))
		var unit_p: int = GameState.get_ingredient_unit_cost(iid)
		var prev_p: int = int(GameState.market_prev_prices.get(iid, int(ing["base_price"])))
		var pct: int = int(round((float(unit_p - prev_p) / float(maxi(1, prev_p))) * 100.0))
		var gap_n: int = maxi(0, req_st - int(floor(cur_st)))
		var is_low: bool = cur_st < float(req_st) * 0.6
		var cur_qty: int = clampi(int(buy_qtys.get(iid, 10)), 1, 200)
		buy_qtys[iid] = cur_qty
		var total_buy_cost: int = cur_qty * unit_p

		var row_card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.WOOD_BEVEL, 10)
		var hb: HBoxContainer = HBoxContainer.new()
		hb.add_theme_constant_override("separation", 10)

		# 1. Framed Pixel Icon + Stock Quantity Badge (matches Web .art-thumb-box)
		var thumb_frame: PanelContainer = ThemeBuilder.make_card(Color("#21140E"), ThemeBuilder.BRASS if not is_low else ThemeBuilder.DANGER, 5, 2, 10)
		var thumb_vb: VBoxContainer = VBoxContainer.new()
		thumb_vb.alignment = BoxContainer.ALIGNMENT_CENTER
		thumb_vb.custom_minimum_size = Vector2(54, 52)
		thumb_vb.add_theme_constant_override("separation", 2)
		thumb_vb.add_child(PixelAtlas.make_icon_rect("ing_" + iid, 32))
		var st_badge: Label = ThemeBuilder.make_mono_label("%.0f" % cur_st, 11, ThemeBuilder.STATUS_DANGER if is_low else ThemeBuilder.STATUS_GOOD)
		st_badge.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		thumb_vb.add_child(st_badge)
		thumb_frame.add_child(thumb_vb)
		hb.add_child(thumb_frame)

		# 2. Name, Price Delta, Stock Progress Bar
		var info_vb: VBoxContainer = VBoxContainer.new()
		info_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		info_vb.add_theme_constant_override("separation", 3)
		var pct_str: String = ("+%d%%" % pct) if pct > 0 else (("%d%%" % pct) if pct < 0 else "0%")
		var intel_tag: String = "  [MURAH!]" if (bool(bond_fx["has_market_intel"]) and unit_p < int(ing["base_price"])) else ""
		info_vb.add_child(ThemeBuilder.make_bold_label("%s (%s)%s" % [str(ing["name"]), pct_str, intel_tag], 13, ThemeBuilder.TEXT_LIGHT, true))
		info_vb.add_child(ThemeBuilder.make_mono_label("%s / %s  (Normal %s)" % [GameState.format_rp(unit_p), str(ing["unit"]), GameState.format_rp(int(ing["base_price"]))], 11, ThemeBuilder.GOLD_BRIGHT, 700, true))

		var bar_hb: HBoxContainer = HBoxContainer.new()
		bar_hb.add_theme_constant_override("separation", 8)
		var pbar: ProgressBar = ProgressBar.new()
		pbar.min_value = 0.0
		pbar.max_value = float(maxi(1, req_st))
		pbar.value = minf(float(req_st), cur_st)
		pbar.show_percentage = false
		pbar.custom_minimum_size = Vector2(110, 10)
		bar_hb.add_child(pbar)
		var gap_txt: String = ("Kurang %d (~%d)" % [gap_n, req_st]) if gap_n > 0 else ("Cukup (~%d)" % req_st)
		bar_hb.add_child(ThemeBuilder.make_mono_label(gap_txt, 11, Color("#FFD166") if gap_n > 0 else Color("#52B788")))
		info_vb.add_child(bar_hb)
		hb.add_child(info_vb)

		# 3. 14-Day Price Trend Sparkline
		var sp_vb: VBoxContainer = VBoxContainer.new()
		sp_vb.alignment = BoxContainer.ALIGNMENT_CENTER
		var sp_title: Label = ThemeBuilder.make_label("TREN 14H", 9, ThemeBuilder.TEXT_MUTED, false)
		sp_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		sp_vb.add_child(sp_title)
		var hist_arr: Array = GameState.market_history.get(iid, [unit_p])
		var sp_canvas: Control = Control.new()
		sp_canvas.custom_minimum_size = Vector2(92, 30)
		sp_canvas.draw.connect(_draw_sparkline.bind(sp_canvas, hist_arr))
		sp_vb.add_child(sp_canvas)
		hb.add_child(sp_vb)

		# 4. Stepper (-5 / qty / +5 / +20) + Separate Buy Button (1:1 Web supplyTab.js)
		var ctrl_vb: VBoxContainer = VBoxContainer.new()
		if first_ing:
			TutorialScripts.tag_target(thumb_vb, "market-stock-badge")
			TutorialScripts.tag_target(bar_hb, "market-stock-status")
			TutorialScripts.tag_target(sp_vb, "market-trend")
			TutorialScripts.tag_target(ctrl_vb, "market-buy-controls")
			first_ing = false
		ctrl_vb.add_theme_constant_override("separation", 4)
		var step_hb: HBoxContainer = HBoxContainer.new()
		step_hb.add_theme_constant_override("separation", 4)

		var qty_lbl: Label = ThemeBuilder.make_mono_label(str(cur_qty), 13, ThemeBuilder.TEXT_LIGHT)
		qty_lbl.custom_minimum_size = Vector2(34, 0)
		qty_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

		var buy_b: Button = Button.new()
		buy_b.text = "Beli %d (%s)" % [cur_qty, GameState.format_short_rp(total_buy_cost)]
		buy_b.disabled = GameState.kas < total_buy_cost
		ThemeBuilder.style_button(buy_b, "primary", true)

		var update_qty := func(delta: int) -> void:
			SoundFX.click()
			var nq: int = clampi(int(buy_qtys.get(iid, 10)) + delta, 1, 200)
			buy_qtys[iid] = nq
			qty_lbl.text = str(nq)
			var ncost: int = nq * unit_p
			buy_b.text = "Beli %d (%s)" % [nq, GameState.format_short_rp(ncost)]
			buy_b.disabled = GameState.kas < ncost

		var b_m5: Button = Button.new(); b_m5.text = "-5"; b_m5.pressed.connect(update_qty.bind(-5))
		var b_p5: Button = Button.new(); b_p5.text = "+5"; b_p5.pressed.connect(update_qty.bind(5))
		var b_p20: Button = Button.new(); b_p20.text = "+20"; b_p20.pressed.connect(update_qty.bind(20))
		for sb in [b_m5, b_p5, b_p20]:
			ThemeBuilder.style_button(sb, "secondary", true)
		step_hb.add_child(b_m5)
		step_hb.add_child(qty_lbl)
		step_hb.add_child(b_p5)
		step_hb.add_child(b_p20)
		ctrl_vb.add_child(step_hb)

		buy_b.pressed.connect(func():
			var q_now: int = clampi(int(buy_qtys.get(iid, 10)), 1, 200)
			var c_now: int = q_now * unit_p
			if GameState.kas < c_now:
				SoundFX.error()
				return
			GameState.stock[iid] = float(GameState.stock.get(iid, 0.0)) + float(q_now)
			GameState.record_cash_transaction("restock", -c_now, "Beli %d %s" % [q_now, str(ing["name"])])
			SoundFX.coin()
			on_toast.call("Beli +%d %s (-%s)" % [q_now, str(ing["name"]), GameState.format_rp(c_now)])
			on_changed.call()
		)
		ctrl_vb.add_child(buy_b)
		hb.add_child(ctrl_vb)

		row_card.add_child(hb)
		container.add_child(row_card)

static func _draw_sparkline(canvas: Control, history: Array) -> void:
	var w: float = canvas.size.x
	var h: float = canvas.size.y
	if w <= 10.0 or h <= 10.0:
		return
	canvas.draw_rect(Rect2(0, 0, w, h), Color("#1A110C"))
	canvas.draw_rect(Rect2(0, 0, w, h), Color("#4E3321"), false, 1.0)
	if history.size() < 2:
		canvas.draw_line(Vector2(6, h * 0.5), Vector2(w - 6, h * 0.5), Color("#9EB3A8"), 1.5)
		return
	var min_v: float = float(history[0])
	var max_v: float = float(history[0])
	for v in history:
		var fv: float = float(v)
		if fv < min_v: min_v = fv
		if fv > max_v: max_v = fv
	var span: float = maxf(100.0, max_v - min_v)
	var last_v: float = float(history[-1])
	var prev_v: float = float(history[-2])
	var col: Color = Color("#FF8585") if last_v > prev_v else (Color("#7BE3B3") if last_v < prev_v else Color("#FFD166"))

	var pts: PackedVector2Array = PackedVector2Array()
	for i in range(history.size()):
		var px: float = 5.0 + (float(i) / float(history.size() - 1)) * (w - 10.0)
		var py: float = (h - 5.0) - ((float(history[i]) - min_v) / span) * (h - 10.0)
		pts.append(Vector2(px, py))
	canvas.draw_polyline(pts, col, 2.0, true)
	canvas.draw_circle(pts[-1], 2.5, col)
