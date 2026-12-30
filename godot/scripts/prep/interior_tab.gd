class_name InteriorTab
extends RefCounted
## KOHPITIAM — Prep Tab 5: Big Ambitions 7x3 Floorplan Editor + Auto-Installed Equipment Catalog

static func build(container: VBoxContainer, ui_state: Dictionary, on_changed: Callable, on_toast: Callable) -> void:
	var sel_item: String = str(ui_state.get("selected_item", "meja_marmer"))
	var remove_mode: bool = bool(ui_state.get("remove_mode", false))
	var eff: Dictionary = GameState.get_furniture_effects()
	var total_cells: int = LayoutConfig.FLOOR_GRID_COLS * LayoutConfig.FLOOR_GRID_ROWS
	var free_cells: int = maxi(0, total_cells - GameState.placed_furniture.size())

	# Interactive 7x3 Floorplan Editor Card
	var fp_card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.GOLD_BRIGHT, 12)
	var fp_vb: VBoxContainer = VBoxContainer.new()
	fp_vb.add_theme_constant_override("separation", 8)
	fp_vb.add_child(PixelAtlas.make_icon_label_row("chair", "DENAH LANTAI KEDAI (7×3) — Klik petak untuk pasang / angkat furnitur!", 15, ThemeBuilder.GOLD_BRIGHT, 16, true))

	var stats_lbl: Label = ThemeBuilder.make_mono_label("Kursi: %d  |  Slot Meja: %d  |  Petak Kosong: %d/%d  |  Listrik Alat: %s/hr  |  Nyaman: +%d" % [
		int(eff["total_seats"]), GameState.get_table_capacity(), free_cells, total_cells,
		GameState.format_short_rp(int(eff["daily_upkeep"])), int(eff["comfort_bonus"])
	], 11, ThemeBuilder.STATUS_GOOD, 700, true)
	stats_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	fp_vb.add_child(stats_lbl)

	# Toolbar: Remove Mode + Inventory items + 70% Sell Refund
	var tb: HFlowContainer = HFlowContainer.new()
	tb.add_theme_constant_override("h_separation", 6)
	tb.add_theme_constant_override("v_separation", 4)
	var b_rem: Button = Button.new()
	b_rem.text = "Mode Angkat/Pindah (AKTIF)" if remove_mode else "Angkat / Pindah Furnitur"
	b_rem.icon = PixelAtlas.get_icon("chair")
	ThemeBuilder.style_button(b_rem, "gold" if remove_mode else "secondary")
	b_rem.pressed.connect(func():
		SoundFX.click()
		ui_state["remove_mode"] = not remove_mode
		on_changed.call()
	)
	tb.add_child(b_rem)

	var has_any_inv: bool = false
	for iid in GameState.furniture_inventory.keys():
		var cnt: int = int(GameState.furniture_inventory[iid])
		if cnt <= 0:
			continue
		has_any_inv = true
		var def: Dictionary = GameData.get_furniture(str(iid))
		var ib: Button = Button.new()
		ib.text = "Pasang %s (×%d)" % [str(def.get("short_label", iid)), cnt]
		ib.icon = PixelAtlas.get_icon("chair")
		ThemeBuilder.style_button(ib, "success" if (not remove_mode and sel_item == str(iid)) else "secondary")
		ib.pressed.connect(func():
			SoundFX.click()
			ui_state["remove_mode"] = false
			ui_state["selected_item"] = str(iid)
			on_changed.call()
		)
		tb.add_child(ib)

	if not remove_mode and int(GameState.furniture_inventory.get(sel_item, 0)) > 0:
		var def_s: Dictionary = GameData.get_furniture(sel_item)
		var refund: int = int(round(float(def_s.get("cost", 0)) * float(BalanceConfig.PREP_BALANCE["interior"]["sell_refund_rate"])))
		var sell_b: Button = Button.new()
		sell_b.text = "Jual 1 %s (70%%: %s)" % [str(def_s.get("short_label", "")), GameState.format_short_rp(refund)]
		sell_b.icon = PixelAtlas.get_icon("coin")
		ThemeBuilder.style_button(sell_b, "danger")
		sell_b.pressed.connect(func():
			GameState.furniture_inventory[sel_item] = int(GameState.furniture_inventory[sel_item]) - 1
			GameState.record_cash_transaction("furniture", refund, "Jual Furnitur: %s" % str(def_s["name"]))
			SoundFX.coin()
			on_toast.call("Furnitur dijual (+%s)" % GameState.format_rp(refund))
			on_changed.call()
		)
		tb.add_child(sell_b)

	if not has_any_inv and not remove_mode:
		tb.add_child(ThemeBuilder.make_label("Gudang lantai kosong — beli meja/dekorasi di bawah atau klik 'Angkat' untuk memindah.", 11, ThemeBuilder.TEXT_MUTED, false))

	fp_vb.add_child(tb)
	TutorialScripts.tag_target(tb, "interior-toolbar")

	var editor_world: KopitiamWorld = KopitiamWorld.new()
	TutorialScripts.tag_target(editor_world, "interior-floorplan")
	editor_world.custom_minimum_size = Vector2(540, 310)
	editor_world.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	editor_world.set_editor_mode(sel_item, remove_mode)
	editor_world.editor_cell_clicked.connect(func(col: int, row: int):
		if remove_mode:
			var picked: String = GameState.pickup_furniture_at(col, row)
			if not picked.is_empty():
				SoundFX.click()
				ui_state["selected_item"] = picked
				ui_state["remove_mode"] = false
				on_toast.call("Furnitur diangkat ke gudang! Klik petak kosong untuk memindah atau klik Jual 70%.")
				on_changed.call()
		else:
			if GameState.place_furniture_item(sel_item, col, row):
				SoundFX.win()
				on_toast.call("Furnitur terpasang di petak (%d, %d)!" % [col + 1, row + 1])
				on_changed.call()
			else:
				SoundFX.error()
				on_toast.call("Petak terisi atau stok item di gudang kosong — beli dulu di katalog bawah!")
	)
	fp_vb.add_child(editor_world)
	fp_card.add_child(fp_vb)
	container.add_child(fp_card)

	# Catalog 1: Floor Furniture (2-column)
	container.add_child(PixelAtlas.make_icon_label_row("chair", "KATALOG FURNITUR RUANG DUDUK & DEKORASI (PASANG DI LANTAI 7×3)", 14, ThemeBuilder.GOLD_BRIGHT, 16))
	var g1: GridContainer = GridContainer.new()
	TutorialScripts.tag_target(g1, "interior-floor-catalog")
	g1.columns = 2
	g1.add_theme_constant_override("h_separation", 8)
	g1.add_theme_constant_override("v_separation", 8)
	for f in GameData.FURNITURE_CATALOG:
		if str(f.get("placement", "floor")) != "floor":
			continue
		var fid: String = str(f["id"])
		var cost: int = int(f["cost"])
		var inv_cnt: int = int(GameState.furniture_inventory.get(fid, 0))
		var card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, ThemeBuilder.WOOD_BEVEL, 10)
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var vb: VBoxContainer = VBoxContainer.new()
		vb.add_theme_constant_override("separation", 4)
		var top_hb: HBoxContainer = HBoxContainer.new()
		top_hb.add_theme_constant_override("separation", 8)
		top_hb.add_child(PixelAtlas.make_icon_rect("furn_" + fid, 44))
		var top_info: VBoxContainer = VBoxContainer.new()
		top_info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		top_info.add_child(ThemeBuilder.make_label("%s — %s" % [str(f["name"]), GameState.format_rp(cost)], 13, ThemeBuilder.TEXT_LIGHT, true))
		top_info.add_child(ThemeBuilder.make_label("%s  |  Di Gudang: %d" % [str(f["effect"]), inv_cnt], 11, ThemeBuilder.TEXT_MUTED, true))
		top_hb.add_child(top_info)
		vb.add_child(top_hb)
		var b: Button = Button.new()
		b.text = "+ Beli 1 (%s)" % GameState.format_short_rp(cost)
		b.disabled = GameState.kas < cost
		ThemeBuilder.style_button(b, "gold")
		b.pressed.connect(func():
			if GameState.kas < cost:
				return
			GameState.furniture_inventory[fid] = int(GameState.furniture_inventory.get(fid, 0)) + 1
			GameState.record_cash_transaction("furniture", -cost, "Beli Furnitur: %s" % str(f["name"]))
			ui_state["selected_item"] = fid
			ui_state["remove_mode"] = false
			SoundFX.coin()
			on_toast.call("%s masuk gudang! Klik petak kosong di lantai 7×3 untuk memasang." % str(f["name"]))
			on_changed.call()
		)
		vb.add_child(b)
		card.add_child(vb)
		g1.add_child(card)
	container.add_child(g1)

	# Catalog 2: Auto-installed Kitchen / Wall / Counter Equipment (2-column)
	container.add_child(PixelAtlas.make_icon_label_row("strategy", "ALAT DAPUR, DINDING & KONTER (OTOMATIS TERPASANG TANPA MAKAN KURSI)", 14, Color("#8CB8DE"), 16))
	var g2: GridContainer = GridContainer.new()
	g2.columns = 2
	g2.add_theme_constant_override("h_separation", 8)
	g2.add_theme_constant_override("v_separation", 8)
	for f in GameData.FURNITURE_CATALOG:
		if str(f.get("placement", "floor")) != "auto":
			continue
		var fid: String = str(f["id"])
		var cost: int = int(f["cost"])
		var owned: int = int(GameState.installed_upgrades.get(fid, 0))
		var max_o: int = int(f.get("max_owned", 1))
		var card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_CARD, Color("#52B788") if owned > 0 else ThemeBuilder.WOOD_BEVEL, 10)
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var vb: VBoxContainer = VBoxContainer.new()
		vb.add_theme_constant_override("separation", 4)
		var eq_hb: HBoxContainer = HBoxContainer.new()
		eq_hb.add_theme_constant_override("separation", 8)
		eq_hb.add_child(PixelAtlas.make_icon_rect("furn_" + fid, 44))
		var eq_info: VBoxContainer = VBoxContainer.new()
		eq_info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		eq_info.add_child(ThemeBuilder.make_label("%s (%d/%d) — %s" % [str(f["name"]), owned, max_o, GameState.format_rp(cost)], 13, ThemeBuilder.TEXT_LIGHT, true))
		eq_info.add_child(ThemeBuilder.make_label("%s  |  Listrik/hari: %s" % [str(f["effect"]), GameState.format_rp(int(f["daily_upkeep"]))], 11, ThemeBuilder.TEXT_MUTED, true))
		eq_hb.add_child(eq_info)
		vb.add_child(eq_hb)
		var b: Button = Button.new()
		b.text = "SUDAH MAKSIMAL" if owned >= max_o else "Pasang Otomatis (%s)" % GameState.format_short_rp(cost)
		b.icon = PixelAtlas.get_icon("star" if owned >= max_o else "bolt")
		b.disabled = owned >= max_o or GameState.kas < cost
		ThemeBuilder.style_button(b, "success" if owned >= max_o else "primary")
		b.pressed.connect(func():
			if owned >= max_o or GameState.kas < cost:
				return
			GameState.installed_upgrades[fid] = owned + 1
			GameState.record_cash_transaction("furniture", -cost, "Pasang Alat: %s" % str(f["name"]))
			var total_auto: int = 0
			for v in GameState.installed_upgrades.values():
				total_auto += int(v)
			if total_auto >= 2:
				GameState.unlock_achievement("kitchen_pro")
			SoundFX.win()
			on_toast.call("%s langsung terpasang di %s!" % [str(f["name"]), str(f.get("install_spot", "Dapur"))])
			on_changed.call()
		)
		vb.add_child(b)
		card.add_child(vb)
		g2.add_child(card)
	container.add_child(g2)
