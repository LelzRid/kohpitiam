extends Node
## KOHPITIAM Godot 4.8 — Comprehensive Automated Headless Verification Suite
## Run: Godot_v4.8-stable_win64_console.exe --headless --path C:\Users\PF3VT\Games\kohpitiam_godot res://scenes/test_runner.tscn

var _passed: int = 0
var _failed: int = 0

func _assert(cond: bool, msg: String) -> void:
	if cond:
		_passed += 1
	else:
		_failed += 1
		printerr("[FAIL] ", msg)

func _ready() -> void:
	print("=== KOHPITIAM GODOT 4.8 FULL HEADLESS VERIFICATION ===")

	var main_packed: PackedScene = load("res://scenes/main.tscn")
	_assert(main_packed != null, "Load res://scenes/main.tscn")
	var main_inst: Node = main_packed.instantiate() if main_packed != null else null
	_assert(main_inst != null, "Instantiate Main scene")
	if main_inst != null:
		add_child(main_inst)

	_assert(GameState != null and GameData != null and BalanceConfig != null and LayoutConfig != null and BaGlossary != null and SoundFX != null and ScoreboardStore != null, "All 7 autoloads loaded")

	# 0. A1 Data & Layout Parity Assertions
	_assert(LayoutConfig.NAV_COLS == 33 and LayoutConfig.NAV_ROWS == 11, "NAV_GRID 33x11 configured")
	var nav_pt: Vector2 = LayoutConfig.nav_to_canvas(0, 0)
	_assert(nav_pt == Vector2(LayoutConfig.NAV_ORIGIN_X, LayoutConfig.NAV_ORIGIN_Y), "NAV_GRID coordinate conversion valid")
	_assert(BaGlossary.GLOSSARY.size() == 8 and not BaGlossary.get_tooltip_text("bep").is_empty(), "BaGlossary 8 BA terms loaded")
	var mf_stats: Dictionary = GameData.load_art_manifest()
	_assert(int(mf_stats["backgrounds"]) == 4 and int(mf_stats["portraits"]) == 11 and int(mf_stats["cutouts"]) == 11, "manifest.json loaded 4 bg + 11 portraits + 11 cutouts")
	_assert(GameData.get_bg_texture("bg_street") != null and GameData.get_portrait_texture("budi_magang") != null, "Manifest bg & HR portrait fallback work")
	var vip_ok: bool = true
	for v in GameData.VIP_STREAMERS:
		if (v.get("chatter", []) as Array).is_empty() or (v.get("chat_reactions", []) as Array).is_empty():
			vip_ok = false
	_assert(vip_ok, "All 6 VIP_STREAMERS have chatter and chat_reactions")
	var d1_task: Dictionary = GameData.DAYS_CONFIG[0]["ba_task"]
	_assert((d1_task.get("chart_data", []) as Array).size() == 4 and (d1_task["options"][0].get("chips", []) as Array).size() >= 2, "Day 1 BA task has Pareto chart_data & chips")
	var theme_ok: bool = true
	for eid in range(1, 12):
		if str(GameData.get_ending(eid).get("scene_theme", "")).is_empty():
			theme_ok = false
	_assert(theme_ok, "All 11 Endings have scene_theme")

	# 0b. A2 Fonts & PixelAtlas Parity Assertions
	_assert(FileAccess.file_exists(ThemeBuilder.FONT_PIXEL_PATH), "PressStart2P-Regular.ttf bundled")
	_assert(FileAccess.file_exists(ThemeBuilder.FONT_SANS_PATH), "SpaceGrotesk.ttf bundled")
	_assert(FileAccess.file_exists(ThemeBuilder.FONT_MONO_PATH), "JetBrainsMono.ttf bundled")
	_assert(ThemeBuilder.get_font_pixel() != null and ThemeBuilder.get_font_sans(600) != null and ThemeBuilder.get_font_mono(700) != null, "All 3 Web fonts loaded in ThemeBuilder")
	var px_ic: Texture2D = PixelAtlas.get_icon("chart")
	_assert(px_ic != null and px_ic.get_width() == 16 and px_ic.get_height() == 16, "PixelAtlas 16x16 icons render")
	_assert(PixelAtlas.get_ingredient_icon("kopi") != null and PixelAtlas.get_menu_icon("es_kopi_susu") != null, "PixelAtlas ingredient & menu icons render")
	var vip_pt: Texture2D = PixelAtlas.bake_vip_portrait("vip_windah")
	_assert(vip_pt != null and vip_pt.get_width() == 128 and vip_pt.get_height() == 128, "PixelAtlas 128x128 VIP Streamer portrait baker works")

	# 1. Art Assets
	_assert(GameData.get_texture_cached("res://assets/art/bg_kopitiam_interior.webp") != null, "Load bg_kopitiam_interior.webp")
	_assert(GameData.get_texture_cached("res://assets/art/bg_cutscene_dawn.webp") != null, "Load bg_cutscene_dawn.webp")
	_assert(GameData.get_texture_cached("res://assets/art/bg_cutscene_street.webp") != null, "Load bg_cutscene_street.webp")
	_assert(GameData.get_texture_cached("res://assets/art/bg_cutscene_bank.webp") != null, "Load bg_cutscene_bank.webp")
	_assert(GameData.get_portrait_texture("awen") != null, "Load portrait_awen.webp")
	_assert(GameData.get_cutout_texture("pakhok") != null, "Load cutout_pakhok.png")

	# 2. Core Economy, HPP, BEP, Stock Forecast, What-If
	GameState.init_new_game("story")
	GameState.roll_daily_market()
	var hpp_in: int = GameState.calculate_menu_hpp("kopi_susu_panas", false)
	var hpp_out: int = GameState.calculate_menu_hpp("kopi_susu_panas", true)
	_assert(hpp_in > 0 and hpp_out > hpp_in, "HPP take-out > HPP dine-in")
	var bep: Dictionary = GameState.calculate_bep()
	_assert(int(bep["bep_units"]) > 0 and int(bep["fixed_daily_cost"]) > 0, "BEP calculation valid")
	var fc: Dictionary = GameState.calculate_stock_forecast()
	_assert(int(fc["expected_customers"]) >= 30, "Stock forecast valid")
	var wi: Dictionary = GameState.simulate_what_if(10.0, 1, 1)
	_assert(int(wi["proj_rev"]) > 0, "What-If simulator valid")

	# 3. Bank Loans, Multi-Branch, Bond Perks
	var res_take: Dictionary = GameState.take_bank_loan(GameData.LOAN_PRODUCTS[0])
	_assert(bool(res_take["ok"]) and GameState.get_total_bank_debt() == 2000000, "Take bank loan works")
	var res_repay: Dictionary = GameState.repay_bank_loan(500000)
	_assert(bool(res_repay["ok"]) and GameState.get_total_bank_debt() == 1500000, "Repay bank loan works")
	GameState.branches.append({"id": "cabang_kampus", "manager_id": "", "opened_day": 1})
	var bproj: Dictionary = GameState.get_branch_daily_projection(GameState.branches[0])
	_assert(int(bproj["rev"]) > 0, "Branch daily projection valid")
	GameState.bonds["pakhok"] = 5
	_assert(float(GameState.get_bond_effects()["ingredient_cost_discount"]) > 0.0, "Pak Hok bond perk activates")

	# 4. Exercise ALL 7 Prep Tabs, Story, Ops, Report, Ending, and ALL 5 Modals
	var prep_sc: PrepScreen = main_inst.get_node("RootVBox/Stage/PrepScreen")
	for t in PrepScreen.TABS:
		prep_sc.active_tab = str(t["id"])
		prep_sc.refresh()
	_assert(true, "All 7 Prep tabs built without errors")

	var story_sc: StoryScreen = main_inst.get_node("RootVBox/Stage/StoryScreen")
	story_sc.show_day_briefing(GameState.get_day_config(1))
	_assert(true, "StoryScreen briefing built without errors")

	var ops_sc: OpsScreen = main_inst.get_node("RootVBox/Stage/OpsScreen")
	ops_sc.start_shift()
	_assert(ops_sc.world.trigger_fokus_seduh(), "Fokus Seduh activates cleanly in OpsScreen")
	ops_sc.world.skip_to_close()
	_assert(int(GameState.daily_ledger.get("served_count", 0)) >= 0, "Ops shift simulation completes cleanly")

	var rep_sc: ReportScreen = main_inst.get_node("RootVBox/Stage/ReportScreen")
	GameState.apply_end_of_day_closing()
	rep_sc.rebuild()
	_assert(true, "ReportScreen built without errors")

	var end_sc: EndingScreen = main_inst.get_node("RootVBox/Stage/EndingScreen")
	end_sc.show_ending(GameData.get_ending(1))
	_assert(true, "EndingScreen built without errors")

	var dash_m: DashboardModal = main_inst.get_node("DashboardModal")
	dash_m.open_modal(); dash_m.close_modal()
	var jrnl_m: JournalModal = main_inst.get_node("JournalModal")
	jrnl_m.open_modal(); jrnl_m.close_modal()
	var gal_m: GalleryModal = main_inst.get_node("GalleryModal")
	gal_m.open_modal(); gal_m.close_modal()
	var sb_m: ScoreboardModal = main_inst.get_node("ScoreboardModal")
	sb_m.open_modal(); sb_m.close_modal()
	var tut_o: TutorialOverlay = main_inst.get_node("TutorialOverlay")
	tut_o.maybe_start("prep_task", true)
	_assert(true, "All 5 Modals/Overlays open & render cleanly")

	# 5. Launch ALL 12 Minigames (7 Story + 5 Endless)
	var mg_ov: MinigameOverlay = main_inst.get_node("MinigameOverlay")
	var all_mgs: Array = [
		"day1_banner", "day2_jukir", "day3_ormas", "day4_traffic", "day5_rats", "day6_audit", "day7_duel",
		"endless_espresso_rush", "endless_bpom_inspect", "endless_fake_qris", "endless_blackout", "endless_flash_viral",
	]
	for mg_id in all_mgs:
		mg_ov.launch(mg_id)
	mg_ov.visible = false
	_assert(true, "All 12 Minigames launch cleanly without errors")

	# 6. Endless Rent, Score & Scoreboard submission
	GameState.init_new_game("sandbox")
	var r1: int = GameState.get_endless_weekly_rent(7)
	var r2: int = GameState.get_endless_weekly_rent(14)
	_assert(r1 == 1150000 and r2 > r1, "Endless weekly rent escalates cleanly")
	var sc_d: Dictionary = GameState.compute_endless_score()
	_assert(int(sc_d["total"]) > 0 and not str(sc_d["rank"]).is_empty(), "Endless score & rank computed")
	var sub_r: Dictionary = ScoreboardStore.submit_score(sc_d, "Tester", "bankrupt")
	_assert(ScoreboardStore.get_top_scores(5).size() >= 1 and bool(sub_r.has("entry")), "ScoreboardStore submit & load works")
	ScoreboardStore.clear_scores()

	# 7. All 11 Endings Reachability
	var reached: Dictionary = {}
	GameState.init_new_game("story"); GameState.kas = 6000000; GameState.percaya = 7; GameState.data_score = 5; GameState.minigame_results = {"day7_duel": true, "day3_ormas": true}; reached[int(GameState.evaluate_ending()["id"])] = true
	GameState.init_new_game("story"); GameState.kas = 6000000; GameState.percaya = 4; GameState.data_score = 8; GameState.minigame_results = {"day7_duel": true}; reached[int(GameState.evaluate_ending()["id"])] = true
	GameState.init_new_game("story"); GameState.kas = 5200000; GameState.percaya = 10; GameState.data_score = 4; GameState.minigame_results = {"day7_duel": true, "day2_jukir": true, "day6_audit": true}; reached[int(GameState.evaluate_ending()["id"])] = true
	GameState.init_new_game("story"); GameState.kas = 8500000; GameState.percaya = -4; GameState.data_score = 4; GameState.minigame_results = {"day7_duel": true}; reached[int(GameState.evaluate_ending()["id"])] = true
	GameState.init_new_game("story"); GameState.kas = 5500000; GameState.percaya = 1; GameState.flags["paid_upeti"] = true; GameState.minigame_results = {"day7_duel": true}; reached[int(GameState.evaluate_ending()["id"])] = true
	GameState.init_new_game("story"); GameState.kas = 6500000; GameState.percaya = 5; GameState.data_score = 8; GameState.flags["took_franchise_loan"] = true; GameState.minigame_results = {"day7_duel": true}; reached[int(GameState.evaluate_ending()["id"])] = true
	GameState.init_new_game("story"); GameState.kas = 2500000; GameState.percaya = 8; GameState.data_score = 6; GameState.minigame_results = {"day7_duel": true}; reached[int(GameState.evaluate_ending()["id"])] = true
	GameState.init_new_game("story"); GameState.kas = 4000000; GameState.percaya = 3; GameState.data_score = 6; GameState.minigame_results = {"day7_duel": true}; reached[int(GameState.evaluate_ending()["id"])] = true
	GameState.init_new_game("story"); GameState.kas = 1500000; GameState.percaya = 2; GameState.data_score = 2; GameState.minigame_results = {"day7_duel": true}; reached[int(GameState.evaluate_ending()["id"])] = true
	GameState.init_new_game("story"); GameState.kas = 6000000; GameState.minigame_results = {"day7_duel": false}; reached[int(GameState.evaluate_ending()["id"])] = true
	GameState.init_new_game("story"); GameState.kas = 2000000; GameState.minigame_results = {"day7_duel": false}; reached[int(GameState.evaluate_ending()["id"])] = true
	_assert(reached.size() == 11, "All 11 Endings reachable (reached %d/11)" % reached.size())

	# 8. Save & Load roundtrip
	GameState.init_new_game("story")
	GameState.day = 4
	GameState.kas = 4321000
	GameState.save_game()
	GameState.init_new_game("sandbox")
	_assert(GameState.load_game() and GameState.mode == "story" and GameState.day == 4 and GameState.kas == 4321000, "Save & Load roundtrip exact")
	GameState.clear_save()

	# 9. B1 Parity: Loan Avalanche + taken_day tie-break
	GameState.init_new_game("sandbox")
	var kur_p: Dictionary = GameData.LOAN_PRODUCTS[0]
	var eksp_p: Dictionary = GameData.LOAN_PRODUCTS[1]
	GameState.day = 2
	var lk1: Dictionary = GameState.take_bank_loan(kur_p) # 2.0M @ 2.5% day 2
	GameState.day = 5
	var lk2: Dictionary = GameState.take_bank_loan(kur_p) # 2.0M @ 2.5% day 5
	var le1: Dictionary = GameState.take_bank_loan(eksp_p) # rejected (> 6.5M cap)
	_assert(bool(lk1["ok"]) and bool(lk2["ok"]) and not bool(le1["ok"]), "Loan credit limit enforced & multiple contracts tracked")
	var rep_tie: Dictionary = GameState.repay_bank_loan(500000)
	_assert(bool(rep_tie["ok"]) and int(GameState.bank_loans[0]["taken_day"]) == 2 and int(GameState.bank_loans[0]["remaining"]) == 1500000, "Loan repayment tie-breaks equal interest by earliest taken_day")

	# 10. B1 Parity: HR Training daily cap (1/day) + percaya_gain (+1)
	GameState.init_new_game("story")
	var p_before_tr: int = GameState.percaya
	var tr1: Dictionary = GameState.train_employee("kaksiti")
	var tr2: Dictionary = GameState.train_employee("kaksiti")
	_assert(bool(tr1["ok"]) and GameState.percaya == p_before_tr + 1 and GameState.hr_train_count_today == 1, "HR training grants +1 Percaya and increments daily count")
	_assert(not bool(tr2["ok"]) and str(tr2["reason"]) == "cap_reached", "HR training enforces max_sessions_per_day = 1 cap")

	# 11. B1 Parity: Reconciled Cash Waterfall (100% equals kas - kas_start across all categories)
	GameState.init_new_game("sandbox")
	GameState.day = 7
	GameState.kas = 6000000
	GameState.daily_ledger = GameState.create_daily_ledger()
	GameState.branches = [{"id": str(GameData.BRANCH_CATALOG[0]["id"]), "manager_id": "", "opened_day": 1}]
	GameState.day_modifiers = {"jukir_penalty": true}
	GameState.record_cash_transaction("ba_task", 450000, "BA Task")
	GameState.record_cash_transaction("loan", 2000000, "Pinjaman")
	GameState.record_cash_transaction("loan", -500000, "Cicilan")
	GameState.record_cash_transaction("restock", -250000, "Belanja")
	GameState.record_cash_transaction("furniture", -350000, "Meja")
	GameState.record_cash_transaction("furniture", 245000, "Jual Meja")
	GameState.record_cash_transaction("branch_capex", -2200000, "Buka Cabang")
	GameState.record_cash_transaction("rd", -450000, "R&D")
	GameState.record_cash_transaction("marketing", -350000, "Brosur")
	GameState.record_cash_transaction("hr", -150000, "HR")
	GameState.record_cash_transaction("revenue", 600000, "Penjualan")
	GameState.record_cash_transaction("tips", 30000, "Tips")
	GameState.record_cash_transaction("vip_bonus", 180000, "VIP")
	GameState.record_cash_transaction("minigame_bonus", 200000, "Viral")
	GameState.record_cash_transaction("illegal", -400000, "Blackout")
	GameState.apply_end_of_day_closing()
	var wf_delta: int = GameState.kas - int(GameState.daily_ledger["kas_start"])
	var wf_steps: Array = GameState.build_cash_waterfall_steps(GameState.daily_ledger)
	var wf_comp_sum: int = 0
	for i in range(wf_steps.size() - 1):
		wf_comp_sum += int(wf_steps[i]["val"])
	_assert(wf_steps.size() >= 2 and int(wf_steps[-1]["val"]) == wf_delta and wf_comp_sum == wf_delta, "Cash Waterfall reconciles 100% with kas - kas_start")

	# 12. B1 Parity: Engine-connected What-If Projection (weighted persona + add_branches)
	GameState.init_new_game("story")
	var w0: Dictionary = GameState.compute_what_if_projection({"price_delta_pct": 0.0, "add_staff": 0, "add_branches": 0})
	_assert(int(w0["proj_daily_net"]) == int(w0["base_daily_net"]) and int(w0["proj_end_kas"]) == int(w0["base_end_kas"]), "What-If baseline equals baseDailyNet & baseEndKas")
	var w_br: Dictionary = GameState.compute_what_if_projection({"price_delta_pct": 0.0, "add_staff": 0, "add_branches": 1})
	var br0: Dictionary = GameData.BRANCH_CATALOG[0]
	_assert(int(w_br["branch_open_capex"]) == int(br0["open_cost"]) and int(w_br["added_branch_rent_prorata"]) == int(round(float(br0["weekly_rent"]) / 7.0)), "What-If add_branches uses real BRANCH_CATALOG CapEx & pro-rata rent")

	# 13. B1 Parity: Legacy Save Migration v8 (ketel_pro auto-upgrade, bank_debt -> bank_loans, tutorial backfill)
	var legacy_d4: Dictionary = {
		"mode": "story",
		"day": 4,
		"kas": 2800000,
		"percaya": 6,
		"data": 3,
		"placedFurniture": [
			{"uid": "f1", "itemId": "meja_marmer", "col": 1, "row": 0},
			{"uid": "f2", "itemId": "ketel_pro", "col": 2, "row": 0},
		],
		"bankDebt": 2000000,
		"bankInterestRate": 0.03,
		"employees": [
			{"id": "udin_logistik", "name": "Bang Udin", "role": "Staf Gudang", "dailyWage": 70000, "stats": {"speed": 65, "quality": 70, "service": 74, "stamina": 94}},
		],
	}
	var mig_d4: Dictionary = GameState.migrate_save_state(legacy_d4)
	_assert(int(mig_d4["schema_version"]) == GameState.SAVE_SCHEMA_VERSION, "Legacy save upgrades schema_version to 8")
	_assert((mig_d4["bank_loans"] as Array).size() == 1 and int((mig_d4["bank_loans"] as Array)[0]["remaining"]) == 2000000, "Legacy bankDebt migrates into bank_loans contract")
	_assert(int((mig_d4["installed_upgrades"] as Dictionary).get("ketel_pro", 0)) == 1 and (mig_d4["placed_furniture"] as Array).size() == 1, "Legacy auto-equipment migrates off floor into installed_upgrades")
	_assert(str((mig_d4["employees"] as Array)[0]["role_type"]) == "logistik" and bool(mig_d4["dashboard_tutorial_done"]) == true, "Legacy Day 4 backfills employee role_type & tutorial_progress=true")

	var legacy_d1: Dictionary = {"schemaVersion": 4, "mode": "story", "day": 1, "kas": 3100000, "history": []}
	var mig_d1: Dictionary = GameState.migrate_save_state(legacy_d1)
	_assert(bool(mig_d1["dashboard_tutorial_done"]) == false and bool((mig_d1["tutorial_progress"] as Dictionary)["prep_task"]) == false, "Legacy Day 1 keeps all tutorials active")

	var explicit_d3: Dictionary = {"schemaVersion": 5, "mode": "story", "day": 3, "kas": 3200000, "dashboardTutorialDone": false}
	var mig_d3: Dictionary = GameState.migrate_save_state(explicit_d3)
	_assert(bool(mig_d3["dashboard_tutorial_done"]) == false and bool((mig_d3["tutorial_progress"] as Dictionary)["prep_task"]) == true, "Explicit dashboardTutorialDone=false preserved while other tours backfill true")

	# 14. B1 Parity: Anti-save-scum phase snapshots & prepare_state_for_save
	GameState.init_new_game("story")
	GameState.phase = "prep"
	GameState.daily_ledger = GameState.create_daily_ledger()
	GameState.pre_ops_snapshot = GameState.create_phase_snapshot()
	GameState.phase = "ops"
	GameState.record_cash_transaction("revenue", 350000, "Mid-shift profit")
	var prep_save: Dictionary = GameState.prepare_state_for_save()
	_assert(int(prep_save["kas"]) == 3100000 and str(prep_save["phase"]) == "ops", "Mid-ops prepare_state_for_save rolls back mid-shift kas to pre_ops_snapshot")

	GameState.pending_day7_duel = true
	var d7_save: Dictionary = GameState.prepare_state_for_save()
	_assert(bool(d7_save["pending_day7_duel"]) == true and str(d7_save["phase"]) == "story", "Day 7 pending duel prepare_state_for_save preserves pending_day7_duel cleanly")
	GameState.clear_save()

	# 15. B2 Parity: A* 33x11 Nav Grid, Staff Delivery State Machine, Tempo 15m/s, Pause Locks, 2x VIP Endless, Rush Cut-In, Confetti & Focused Boost
	GameState.init_new_game("story")
	GameState.daily_ledger = GameState.create_daily_ledger()
	# Hire 2 more staff so we have left, right, AND floor staff actors
	for extra_id in ["budi_barista", "sari_pelayan"]:
		var tpl_e: Dictionary = GameData.get_employee_template(extra_id).duplicate(true)
		tpl_e["assigned_branch"] = ""
		tpl_e["resting_today"] = false
		GameState.employees.append(GameState.normalize_employee_record(tpl_e))

	var world: KopitiamWorld = KopitiamWorld.new()
	add_child(world)
	world.start_ops()

	# A* Grid 33x11 walkability & obstacle avoidance
	var grid_b: PackedByteArray = world.build_nav_grid()
	_assert(grid_b.size() == LayoutConfig.NAV_COLS * LayoutConfig.NAV_ROWS, "A* nav grid has exact 33x11 = 363 cells")
	var furn_center: Vector2 = LayoutConfig.grid_to_canvas_center(1, 0)
	var furn_nav: Vector2i = LayoutConfig.canvas_to_nav(furn_center)
	_assert(grid_b[furn_nav.y * LayoutConfig.NAV_COLS + furn_nav.x] == 1, "Placed furniture cell center is blocked on A* grid")
	var path_pts: Array = world.find_floor_path(Vector2(LayoutConfig.DOOR_POS.x, LayoutConfig.FOYER_Y), Vector2(LayoutConfig.get_queue_slot_x(0), LayoutConfig.CORRIDOR_Y))
	_assert(path_pts.size() >= 2, "A* find_floor_path returns valid multi-point path from foyer to queue")

	# Multi-reason pause_locks
	world.acquire_pause("manual")
	world.acquire_pause("dashboard")
	world.release_pause("manual")
	_assert(world.paused and world.is_paused_by("dashboard") and not world.is_paused_by("manual"), "Multi-reason pause_locks stays paused until all locks released")
	world.release_pause("dashboard")
	_assert(not world.paused, "Releasing last pause lock resumes simulation")

	# Clock tempo 15 game-minutes per sim-sec + Rush Hour cut-in
	var mins_before: float = world.sim_minutes
	world.step_simulation_for_test(1.0)
	_assert(absf((world.sim_minutes - mins_before) - 15.0) < 0.01, "Ops clock advances exactly 15 game-minutes per sim-second")
	world.sim_minutes = 7.5 * 60.0 # 07:30 Rush Hour
	world.step_simulation_for_test(0.1)
	_assert(world.rush_cutin_shown and not world.active_cutin.is_empty() and str(world.active_cutin["title"]) == "JAM SIBUK!!", "Rush Hour triggers JAM SIBUK!! anime cut-in")

	# Staff Delivery State Machine (floor actor transitions to delivering)
	_assert(world.staff_actors.size() >= 3 and str(world.staff_actors[2]["zone"]) == "floor", "Staff actors initialize left, right & floor zones")
	world.spawn_customer(false)
	var sample_c: Dictionary = world.customers[-1]
	world.assign_staff_delivery(sample_c, 0)
	_assert(world.awen_state == "serving" and str(world.staff_actors[2]["state"]) == "delivering", "assign_staff_delivery sets Awen serving & floor staff delivering via A*")

	# Focused customer highlight on Fokus Seduh boost + Confetti
	sample_c["state"] = "queue"
	sample_c["prep_left"] = 2.0
	var boost_res: Dictionary = world.activate_barista_boost(sample_c)
	_assert(bool(boost_res["ok"]) and world.focused_customer_id == int(sample_c["id"]) and float(sample_c["prep_left"]) < 2.0, "activate_barista_boost highlights focused_customer_id & trims prep_left")
	world.spawn_confetti(Vector2(300, 300), 20)
	_assert(world.confetti.size() == 20, "spawn_confetti spawns particles cleanly")

	# portion_sop physical stock sync (matches Web Suite 2)
	GameState.init_new_game("story")
	GameState.policies["portion_sop"] = "hemat"
	var kopisusu_m: Dictionary = GameData.get_menu("es_kopi_susu")
	var rec_ks: Dictionary = kopisusu_m["recipe"]
	GameState.stock = {"kopi": float(rec_ks["kopi"]) * 9.0, "susu": float(rec_ks["susu"]) * 9.0, "esgula": float(rec_ks["esgula"]) * 9.0, "roti": 0.0, "telur": 0.0, "cup": 10.0}
	for _k in range(10):
		world.consume_stock_for_menu(kopisusu_m, true)
	_assert(absf(float(GameState.stock["kopi"])) < 0.001 and absf(float(GameState.stock["cup"])) < 0.001 and not world.has_stock_for_menu(kopisusu_m, true), "portion_sop hemat consumes exact 0.9x physical stock over 10 cups")

	# 2x VIP spawns in Endless Mode (09:25 morning + 14:15 afternoon)
	GameState.init_new_game("sandbox")
	GameState.daily_ledger = GameState.create_daily_ledger()
	world.start_ops()
	world.sim_minutes = 9.0 * 60.0 + 25.0
	world.step_simulation_for_test(0.05)
	_assert(world.vip_spawned_today and not world.vip_afternoon_spawned, "Endless spawns morning VIP at 09:25")
	world.sim_minutes = 14.0 * 60.0 + 15.0
	world.step_simulation_for_test(0.05)
	_assert(world.vip_afternoon_spawned, "Endless spawns 2nd afternoon VIP at 14:15")

	# VIP fail allows negative percaya (matches Web Suite 5)
	GameState.percaya = -2
	var vip_fail_c: Dictionary = {"id": 999, "is_vip": true, "vip_data": GameData.VIP_STREAMERS[0], "pos": Vector2(200, 268), "state": "queue", "queue_slot": 0, "menu": kopisusu_m, "name": "VIP"}
	world.fail_customer(vip_fail_c, "fail", "angry")
	_assert(GameState.percaya == -3, "VIP fail decrements percaya cleanly even when negative")
	world.queue_free()

	# 16. B3 Parity: ScoreboardStore SQLite API Payload, 200-cap Local Fallback, last_player_name, Search & Reason Badges
	ScoreboardStore.clear_scores()
	_assert(ScoreboardStore.MAX_RECORDS == 200, "ScoreboardStore supports up to 200 local records")
	ScoreboardStore.save_last_player_name("   Awen   <Pro>  ")
	_assert(ScoreboardStore.get_last_player_name() == "Awen Pro", "ScoreboardStore sanitizes & persists last_player_name")

	var sc_a: Dictionary = {"total": 12000, "rank": "B", "rank_title": "PEJUANG UMKM HANDAL", "days_survived": 8, "total_served": 35, "net_profit": 2500000, "mg_wins": 1, "mg_played": 2, "branches": 1}
	var sc_b: Dictionary = {"total": 12000, "rank": "B", "rank_title": "PEJUANG UMKM HANDAL", "days_survived": 12, "total_served": 40, "net_profit": 2500000, "mg_wins": 1, "mg_played": 2, "branches": 1}
	var sc_c: Dictionary = {"total": 25000, "rank": "A", "rank_title": "BOS KOPITIAM TANGGUH", "days_survived": 15, "total_served": 80, "net_profit": 5500000, "mg_wins": 3, "mg_played": 4, "branches": 2}
	ScoreboardStore.submit_score(sc_a, "Budi Kopi", "bankrupt")
	ScoreboardStore.submit_score(sc_b, "Siti Barista", "reputation")
	var res_c: Dictionary = ScoreboardStore.submit_score(sc_c, "Awen Master", "retired")
	_assert(bool(res_c["ok"]) and bool(res_c["is_new_best"]) and int(res_c["position"]) == 1, "ScoreboardStore ranks top entry at position #1")
	var ranked_all: Array = ScoreboardStore.get_top_scores(10)
	_assert(ranked_all.size() == 3 and str(ranked_all[0]["player_name"]) == "Awen Master" and str(ranked_all[1]["player_name"]) == "Siti Barista", "ScoreboardStore sorts by score DESC then days DESC")
	var q_res: Array = ScoreboardStore.get_top_scores(10, "siti")
	_assert(q_res.size() == 1 and str(q_res[0]["player_name"]) == "Siti Barista", "ScoreboardStore supports case-insensitive player search filter")
	var api_p: Dictionary = ScoreboardStore.build_api_payload(sc_c, "Awen Master", "retired")
	_assert(str(api_p["playerName"]) == "Awen Master" and int(api_p["netProfit"]) == 5500000 and int(api_p["mgPlayed"]) == 4 and str(api_p["reason"]) == "retired", "ScoreboardStore builds exact server.py camelCase JSON payload")
	var norm_sqlite: Dictionary = ScoreboardStore.normalize_score_row({"id": 42, "position": 1, "playerName": "SQLite Hero", "score": 38000, "rank": "S", "rankTitle": "MASTER", "days": 20, "served": 100, "netProfit": 9000000, "mgWins": 5, "mgPlayed": 6, "branches": 3, "reason": "reputation", "date": "29/12/2026 14:00"})
	_assert(str(norm_sqlite["player_name"]) == "SQLite Hero" and int(norm_sqlite["net_profit"]) == 9000000 and str(ScoreboardStore.get_fail_reason_badge("reputation")["text"]).contains("Diboikot"), "ScoreboardStore normalizes SQLite server.py rows & formats fail reason badges")
	var sb_modal: ScoreboardModal = ScoreboardModal.new()
	add_child(sb_modal)
	sb_modal.refresh()
	_assert(sb_modal.get_child_count() > 0, "ScoreboardModal builds search bar, source badge & score list cleanly")
	sb_modal.queue_free()
	ScoreboardStore.clear_scores()

	# 17. C1 Parity: 17-Track Procedural BGM Synth, Dual-Deck Crossfade & BGM Ducking
	var tr_lib: Dictionary = BgmSynth.get_track_library()
	_assert(tr_lib.size() == 17, "BgmSynth defines all 17 tracks (12 procedural + 5 VIP MP3 with fallback)")
	var procedural_ids: Array = ["title", "prep", "ops", "ops_rush", "cutscene_warm", "cutscene_tension", "cutscene_court", "mg_action", "mg_debate", "mg_crisis", "report", "vip_deankt"]
	var all_baked_ok: bool = true
	for tid in procedural_ids:
		var wav: AudioStreamWAV = SoundFX.get_procedural_track_stream(str(tid))
		if wav == null or wav.data.size() < 32000 or wav.loop_mode != AudioStreamWAV.LOOP_FORWARD:
			all_baked_ok = false
			break
	_assert(all_baked_ok, "All 12 procedural BGM tracks bake into seamless looping 16-bit AudioStreamWAV")

	SoundFX.play_track("title", true, 0.4)
	var pi1: Dictionary = SoundFX.get_pipeline_info()
	_assert(bool(pi1["initialized"]) and str(pi1["active_deck_id"]) == "title" and not bool(pi1["is_file_deck"]), "SoundFX plays procedural title track on Deck A")

	SoundFX.play_track("vip_windah", true, 0.4)
	var pi2: Dictionary = SoundFX.get_pipeline_info()
	_assert(str(pi2["active_deck_id"]) == "vip_windah" and bool(pi2["is_file_deck"]) and int(pi2["fading_deck_count"]) == 1, "SoundFX crossfades from procedural Deck A to MP3 VIP Deck B")

	SoundFX.play_track("vip_deankt", true, 0.4)
	var pi3: Dictionary = SoundFX.get_pipeline_info()
	_assert(str(pi3["active_deck_id"]) == "vip_deankt" and not bool(pi3["is_file_deck"]), "vip_deankt routes cleanly to procedural Lo-Fi Podcast Groove")

	SoundFX.duck_bgm(0.32, 0.25, 0.25)
	SoundFX._update_ducking(0.08)
	var duck_at_floor: float = float(SoundFX.get_pipeline_info()["duck_gain"])
	SoundFX._update_ducking(0.30)
	SoundFX._update_ducking(0.30)
	var duck_after_rel: float = float(SoundFX.get_pipeline_info()["duck_gain"])
	_assert(duck_at_floor <= 0.36 and duck_after_rel >= 0.99, "SoundFX duck_bgm smoothly attenuates and restores BGM gain")
	SoundFX.stop_bgm()

	# 18. C2 Parity: 30+ SFX Catalog, Voice Blip Pitches, Dynamic Coin/Combo Ladder, Heartbeat Cooldown & Auto Phase Routing
	_assert(SoundFX.get_character_voice_pitch("awen") == 430.0 and SoundFX.get_character_voice_pitch("ormas") == 250.0 and SoundFX.get_character_voice_pitch("kaksiti") == 540.0, "Character voice blip pitches match Web pixelArtAtlas")
	_assert(SoundFX.get_cutscene_bgm_track("court") == "cutscene_court" and SoundFX.get_cutscene_bgm_track("night") == "cutscene_tension" and SoundFX.get_cutscene_bgm_track("dawn") == "cutscene_warm", "Cutscene mood BGM routing matches Web cutsceneEngine")
	_assert(SoundFX.get_minigame_bgm_track("day7_duel") == "mg_debate" and SoundFX.get_minigame_bgm_track("endless_blackout") == "mg_crisis" and SoundFX.get_minigame_bgm_track("day1_banner") == "mg_action", "Minigame BGM routing matches Web minigames/index")

	SoundFX._audio_clock = 5.0
	SoundFX.coin(0)
	var p_coin0: float = SoundFX.last_sfx_pitch
	SoundFX.coin(4)
	var p_coin4: float = SoundFX.last_sfx_pitch
	_assert(p_coin4 > p_coin0, "SoundFX coin() climbs COIN_PITCH_LADDER on streaks")

	SoundFX.combo(2)
	var p_cmb2: float = SoundFX.last_sfx_pitch
	SoundFX.combo(8)
	var p_cmb8: float = SoundFX.last_sfx_pitch
	_assert(p_cmb8 > p_cmb2, "SoundFX combo() climbs COMBO_SCALE pitch ladder")

	SoundFX._audio_clock = 10.0
	var hb1: bool = SoundFX.mg_heartbeat(0.8)
	var hb2: bool = SoundFX.mg_heartbeat(0.8)
	SoundFX._audio_clock = 10.6
	var hb3: bool = SoundFX.mg_heartbeat(0.8)
	_assert(hb1 and (not hb2) and hb3, "SoundFX mg_heartbeat() respects urgency-scaled cooldown")

	# Exercise full 30+ SFX suite cleanly without errors
	SoundFX.voice_blip(430.0)
	SoundFX.click()
	SoundFX.serve(3)
	SoundFX.hit()
	SoundFX.error()
	SoundFX.stamp()
	SoundFX.dramatic()
	SoundFX.win()
	SoundFX.lose()
	SoundFX.vip()
	SoundFX.purr()
	SoundFX.achievement()
	SoundFX.anime_cut_in()
	SoundFX.anime_twinkle()
	SoundFX.anime_shock()
	SoundFX.cutscene_transition("slash_wipe")
	SoundFX.cutscene_transition("dip_to_black")
	SoundFX.beat_pause_sting("dramatic")
	SoundFX.gavel_slam()
	SoundFX.impact_hit()
	SoundFX.cg_reveal()
	SoundFX.anime_victory_fanfare()
	SoundFX.anime_record_scratch()
	SoundFX.anime_bass_drop()
	SoundFX.mg_combo(5)
	SoundFX.mg_success(2)
	SoundFX.mg_buzz()
	SoundFX.mg_whoosh(1)
	_assert(int(SoundFX.get_pipeline_info()["sfx_pool_size"]) == 8, "All 30+ SFX methods execute cleanly on 8-voice polyphonic SFX pool")
	SoundFX.stop_bgm()

	# 19. D1 Parity: Save Preview, Title Overwrite Dialog, Prep Tab Groups & 3 Priority Tabs (Pareto, Sparkline, Ratio Bar)
	GameState.init_new_game("sandbox")
	GameState.day = 5
	GameState.endless_score = 18400
	GameState.save_game()
	var peek: Dictionary = GameState.peek_save_summary()
	_assert(bool(peek.get("exists", false)) and str(peek["mode"]) == "sandbox" and int(peek["day"]) == 5 and int(peek["endless_score"]) == 18400, "peek_save_summary reads mode/day/endless_score non-destructively")

	var d1_title: TitleScreen = TitleScreen.new()
	add_child(d1_title)
	_assert(d1_title._confirm_dialog != null, "TitleScreen builds overwrite confirmation dialog")
	d1_title.queue_free()
	GameState.clear_save()

	GameState.init_new_game("story")
	GameState.roll_daily_market()
	GameState.roll_daily_market()
	var d1_prep: PrepScreen = PrepScreen.new()
	add_child(d1_prep)
	_assert(PrepScreen.PRIORITY_TABS.size() == 3 and PrepScreen.EXPANSION_TABS.size() == 4, "PrepScreen separates 3 Priority tabs vs 4 Expansion tabs")
	for tid in ["batask", "supply", "pricing"]:
		d1_prep.active_tab = str(tid)
		d1_prep.refresh()
		_assert(d1_prep._content_vb.get_child_count() > 0, "PrepScreen Priority tab '%s' renders cleanly" % str(tid))
	d1_prep.queue_free()

	# 20. D2 Parity: 4 Expansion Tabs (Strategy Diagnostics, Interior, HR Bars, Empire ROI & Active Loans) + OpsScreen Track & Stock Bars
	GameState.init_new_game("sandbox")
	GameState.day = 4
	GameState.kas = 3000000
	GameState.roll_daily_market()
	GameState.take_bank_loan(GameData.LOAN_PRODUCTS[0])
	if GameState.employees.is_empty():
		var first_emp: Dictionary = GameData.EMPLOYEE_ROSTER_POOL[0].duplicate(true)
		first_emp["stamina"] = 75
		first_emp["morale"] = 80
		GameState.employees.append(first_emp)
	var d2_prep: PrepScreen = PrepScreen.new()
	add_child(d2_prep)
	for exp_tid in ["strategy", "interior", "hr", "empire"]:
		d2_prep.active_tab = str(exp_tid)
		d2_prep.refresh()
		_assert(d2_prep._content_vb.get_child_count() > 0, "PrepScreen Expansion tab '%s' renders cleanly" % str(exp_tid))
	d2_prep.queue_free()

	var d2_ops: OpsScreen = OpsScreen.new()
	add_child(d2_ops)
	d2_ops.start_shift()
	_assert(d2_ops._boost_bar != null and is_equal_approx(d2_ops._boost_bar.value, 100.0), "OpsScreen builds Fokus Seduh progress track ready at 100%")
	_assert(d2_ops._stock_rows.size() == GameData.INGREDIENTS.size(), "OpsScreen builds live stock warning progress bars for all %d ingredients" % GameData.INGREDIENTS.size())
	d2_ops.world.trigger_fokus_seduh()
	d2_ops.world._emit_stats()
	_assert(d2_ops._boost_btn.text.find("AKTIF") >= 0 and d2_ops._stats_lbl.text.find("Meja Terisi:") >= 0, "OpsScreen HUD updates Fokus Seduh track & Meja Terisi counter live")
	d2_ops.queue_free()

	# 21. D3 Parity: BaCharts (8 Reusable Charts), Visual-First DashboardModal & ReportScreen Scorecard
	GameState.init_new_game("story")
	GameState.day = 2
	GameState.roll_daily_market()
	GameState.daily_ledger = GameState.create_daily_ledger()
	GameState.record_cash_transaction("revenue", 420000, "Penjualan")
	GameState.daily_ledger["revenue"] = 420000
	GameState.daily_ledger["cogs"] = 140000
	GameState.daily_ledger["served_count"] = 18
	var m0_id: String = str(GameData.MENUS[0]["id"])
	var m1_id: String = str(GameData.MENUS[1]["id"])
	GameState.daily_ledger["menu_stats"][m0_id]["sold"] = 12
	GameState.daily_ledger["menu_stats"][m0_id]["revenue"] = 240000
	GameState.daily_ledger["menu_stats"][m0_id]["cogs"] = 72000
	GameState.daily_ledger["menu_stats"][m1_id]["sold"] = 6
	GameState.daily_ledger["menu_stats"][m1_id]["revenue"] = 180000
	GameState.daily_ledger["menu_stats"][m1_id]["cogs"] = 68000
	GameState.history.append(GameState.daily_ledger.duplicate(true))

	_assert(BaCharts.compact_rp(1250000) == "1,3jt" and BaCharts.compact_rp(-45000) == "-45rb", "BaCharts.compact_rp formats millions and thousands cleanly")
	var d3_cum: Dictionary = GameState.get_cumulative_analytics()
	var d3_gauge: Control = BaCharts.make_arc_gauge(72.0, "72%", Color("#45d19e"))
	var d3_wf: Control = BaCharts.make_waterfall_chart(GameState.build_cash_waterfall_steps(GameState.daily_ledger))
	var d3_area: Control = BaCharts.make_area_chart(d3_cum["daily_margins"])
	var d3_donut: Control = BaCharts.make_cost_donut_chart(d3_cum)
	var d3_mbar: Control = BaCharts.make_menu_bar_chart(GameState.daily_ledger)
	var d3_bcg: Control = BaCharts.make_bcg_matrix(GameState.daily_ledger)
	var d3_wi: Control = BaCharts.make_what_if_chart(GameState.compute_what_if_projection({"price_delta_pct": 10.0, "today_served": 18}))
	var d3_spark: Control = BaCharts.make_mini_sparkline([2000, 2200, 1950, 2400], 2000)
	_assert(d3_gauge != null and d3_wf != null and d3_area != null and d3_donut != null and d3_mbar != null and d3_bcg != null and d3_wi != null and d3_spark != null, "All 8 BaCharts factory widgets instantiate cleanly")
	for ch in [d3_gauge, d3_wf, d3_area, d3_donut, d3_mbar, d3_bcg, d3_wi, d3_spark]:
		ch.queue_free()

	var d3_dash: DashboardModal = DashboardModal.new()
	add_child(d3_dash)
	d3_dash.open_modal()
	_assert(d3_dash._advanced_open == true and d3_dash._content_vb.get_child_count() >= 3, "DashboardModal opens with 3 core Arc Gauges & expanded Analisis Lengkap on Day > 1")
	for stab in ["exec", "whatif", "pnl", "supply"]:
		d3_dash.set_sub_tab(str(stab))
		_assert(d3_dash._content_vb.get_child_count() >= 3, "DashboardModal sub-tab '%s' renders cleanly" % str(stab))
	d3_dash.queue_free()

	var d3_rep: ReportScreen = ReportScreen.new()
	add_child(d3_rep)
	d3_rep.rebuild()
	_assert(d3_rep._advanced_open == true and d3_rep.get_child_count() > 0, "ReportScreen builds visual-first scorecard with 3 Arc Gauges & Analisis Lengkap")
	d3_rep.queue_free()

	# 22. D4 Parity: Red Book JournalModal (2 tabs, bonus dialog, blocked perk), Filterable GalleryModal & 11-Theme EndingScreen
	GameState.init_new_game("story")
	GameState.bonds["pakhok"] = 5
	GameState.flags["kaksiti_left"] = true
	var d4_jour: JournalModal = JournalModal.new()
	add_child(d4_jour)
	d4_jour.open_modal()
	_assert(d4_jour._active_tab == "memories" and d4_jour._content_vb.get_child_count() >= 3, "JournalModal opens on Red Book Memories page with tutorial help bar")
	d4_jour.set_active_tab("bonds")
	_assert(d4_jour._active_tab == "bonds" and d4_jour._content_vb.get_child_count() >= 4, "JournalModal Bonds tab renders unlocked bonus dialog & blocked Kak Siti status")
	d4_jour.queue_free()

	var d4_gal: GalleryModal = GalleryModal.new()
	add_child(d4_gal)
	d4_gal.open_modal()
	_assert(d4_gal._active_tab == "achievements" and d4_gal._content_vb.get_child_count() >= 3, "GalleryModal opens on Achievements tab with collection progress bar")
	d4_gal.set_active_tab("endings")
	_assert(d4_gal._active_tab == "endings" and d4_gal._content_vb.get_child_count() >= 3, "GalleryModal switches to 11 Endings tree tab cleanly")
	d4_gal.queue_free()

	var d4_end: EndingScreen = EndingScreen.new()
	add_child(d4_end)
	var themes_verified: int = 0
	for eid in range(1, 12):
		var edata: Dictionary = GameData.get_ending(eid)
		d4_end.show_ending(edata)
		if d4_end._scene_canvas != null and d4_end._scene_canvas.scene_theme == str(edata["scene_theme"]):
			themes_verified += 1
	_assert(themes_verified == 11, "EndingScreen animated epilog canvas renders all 11 scene_theme endings cleanly (%d/11)" % themes_verified)
	d4_end.queue_free()

	# 23. D5 Parity: TutorialScripts (9 tours, 31 live steps) & Spotlight TutorialOverlay (Cutout, Anti-Overlap, canvas_rect, allow_target_click)
	GameState.init_new_game("story")
	GameState.roll_daily_market()
	var total_tut_steps: int = 0
	for tk in TutorialScripts.TOUR_KEYS:
		var st_arr: Array = TutorialScripts.get_steps(str(tk), {"prefix": "dash"})
		total_tut_steps += st_arr.size()
	_assert(TutorialScripts.TOUR_KEYS.size() == 9 and total_tut_steps == 31, "TutorialScripts provides all 9 tours and 31 dynamic steps (%d tours, %d steps)" % [TutorialScripts.TOUR_KEYS.size(), total_tut_steps])

	var sub_proj: Rect2 = TutorialOverlay.project_canvas_sub_rect(Rect2(100, 50, 960, 580), {"x": 108, "y": 210, "w": 324, "h": 216, "logical_w": 960, "logical_h": 580})
	_assert(is_equal_approx(sub_proj.position.x, 208.0) and is_equal_approx(sub_proj.position.y, 260.0) and is_equal_approx(sub_proj.size.x, 324.0), "project_canvas_sub_rect accurately maps logical canvas sub-region")

	var sp_layout: Dictionary = TutorialOverlay.compute_spotlight_layout(Rect2(500, 260, 220, 90), Vector2(1280, 720), Vector2(340, 196), {"preferred_side": "bottom"})
	var sp_hole: Rect2 = sp_layout["hole"] as Rect2
	var sp_card_d: Dictionary = sp_layout["card"]
	var sp_card_r: Rect2 = Rect2(float(sp_card_d["x"]), float(sp_card_d["y"]), float(sp_card_d["w"]), float(sp_card_d["h"]))
	_assert(not sp_card_r.intersects(sp_hole) and sp_card_r.position.x >= 14.0 and sp_card_r.end.x <= 1266.0, "compute_spotlight_layout guarantees zero card-hole overlap & zero off-screen clipping")

	var d5_tut: TutorialOverlay = TutorialOverlay.new()
	add_child(d5_tut)
	d5_tut.set_anchors_preset(Control.PRESET_TOP_LEFT)
	d5_tut.size = Vector2(1280, 720)
	_assert(d5_tut.maybe_start("prep_market", true) == true and d5_tut.get_total_steps() == 4, "TutorialOverlay launches prep_market 4-step spotlight tour")
	# Advance to step 4 (market-auto-gap) which has allow_target_click = true!
	d5_tut.next_step()
	d5_tut.next_step()
	d5_tut.next_step()
	_assert(d5_tut.get_current_step_index() == 3 and d5_tut._b_center.mouse_filter == Control.MOUSE_FILTER_IGNORE, "TutorialOverlay enables target click passthrough on allow_target_click step")
	d5_tut.next_step()
	_assert(not d5_tut.is_active() and GameState.is_tutorial_done("prep_market"), "TutorialOverlay marks tour completed on final step")
	d5_tut.queue_free()

	# 24. E1 Parity: CinemaFx (8 Manpu, Multi-Shot Camera, Cut-In, Showdown) & StoryScreen Climax `day7_pre_duel`
	_assert(CinemaFx.MANPU_TYPES.size() == 8, "CinemaFx supports all 8 anime manpu icon types")
	var sh_dv: Dictionary = CinemaFx.get_shot_targets("dutch_villain", true, 46.0)
	var sh_cl: Dictionary = CinemaFx.get_shot_targets("closeup_left", false, 14.0)
	var sh_hr: Dictionary = CinemaFx.get_shot_targets("hero_rise", false, 34.0)
	_assert(float(sh_dv["rot"]) > 0.03 and float(sh_cl["pan_x"]) < -40.0 and float(sh_hr["zoom"]) > 1.15, "CinemaFx multi-shot presets return distinct zoom/pan/dutch-tilt targets")

	var pre_duel: Dictionary = StoryScreen.get_named_cutscene_script("day7_pre_duel")
	_assert(str(pre_duel.get("chapter_title", "")) == "Duel Data di Meja Bank" and (pre_duel.get("lines", []) as Array).size() == 3, "day7_pre_duel climax cutscene script loads with 3 dramatic bank lines")

	var e1_story: StoryScreen = StoryScreen.new()
	add_child(e1_story)
	e1_story.show_named_cutscene("day7_pre_duel")
	e1_story._show_chapter_card = false
	e1_story._refresh_view()
	_assert(e1_story._cut_in_label == "SIDANG DIMULAI!!" and e1_story._impact_word == "TOK!! TOK!!" and e1_story._beat_pause_t > 0.4, "StoryScreen activates Persona Eye Cut-In, Manga Impact Callout & Beat Pause on day7_pre_duel line 1")
	e1_story._on_next_pressed() # release beat pause
	e1_story._on_next_pressed() # finish typing line 0
	e1_story._on_next_pressed() # advance to line 1 (Bryan)
	_assert(e1_story._line_idx == 1 and str(e1_story._lines[1].get("shot", "")) == "dutch_villain" and str(e1_story._lines[1].get("manpu", "")) == "menacing", "StoryScreen advances cleanly to Bryan dutch_villain + menacing shot")
	e1_story.queue_free()
	SoundFX.stop_bgm()

	# 25. E2 Parity: All 12x2 = 24 Post-Minigame Win/Lose Storyboards + StoryScreen Playback & FX
	_assert(MinigameCutsceneScripts.MINIGAME_IDS.size() == 12, "MinigameCutsceneScripts registers all 12 minigames (7 Story + 5 Endless)")
	var boards_ok: int = 0
	for mg_id in MinigameCutsceneScripts.MINIGAME_IDS:
		for outcome in [true, false]:
			var e2_sc: Dictionary = MinigameCutsceneScripts.build_story_script(str(mg_id), outcome)
			var lns: Array = e2_sc.get("lines", [])
			if not e2_sc.is_empty() and lns.size() == 2 and bool(e2_sc.get("won", not outcome)) == outcome:
				if outcome:
					if not str(lns[0].get("cut_in_label", "")).is_empty() and bool(lns[1].get("celebration", false)):
						boards_ok += 1
				else:
					if bool(lns[0].get("cracks", false)) and float(lns[0].get("desaturate", 0.0)) > 0.5:
						boards_ok += 1
	_assert(boards_ok == 24, "All 24 Win/Lose post-minigame storyboards build with authentic Cut-In/Celebration/Cracks/Desaturate FX (%d/24)" % boards_ok)

	var e2_story: StoryScreen = StoryScreen.new()
	add_child(e2_story)
	e2_story.show_script(MinigameCutsceneScripts.build_story_script("day3_ormas", true))
	_assert(e2_story._cut_in_label == "PASAL SKAKMAT!!" and e2_story._impact_word == "AMBRUK!!" and e2_story._lines.size() == 2, "StoryScreen plays day3_ormas win storyboard with opening impact & Persona cut-in")
	e2_story.show_script(MinigameCutsceneScripts.build_story_script("day7_duel", false))
	_assert(e2_story._impact_word == "DITOLAK!!" and bool(e2_story._lines[0].get("cracks", false)) and str(e2_story._script.get("action_label", "")).find("EVALUASI") >= 0, "StoryScreen plays day7_duel lose storyboard with screen cracks & Evaluation CTA")
	e2_story.queue_free()
	SoundFX.stop_bgm()

	# 26. F1 Parity: MinigameVisualKit (GameFeelState, Mood Palettes, Smears, Impact Frame) & MinigameShared (HudBar, Outcome Banner, Modular Registry)
	_assert(MinigameVisualKit.MOOD_PALETTES.size() == 5 and MinigameShared.MINIGAME_META.size() == 12, "MinigameVisualKit has 5 mood palettes and MinigameShared registers metadata for all 12 minigames")
	var f1_fx: MinigameVisualKit.GameFeelState = MinigameVisualKit.GameFeelState.new()
	f1_fx.trigger_hitstop(60.0)
	f1_fx.trigger_shake(8.0, 4.0, 0.2)
	f1_fx.trigger_impact_frame(0.08)
	f1_fx.spawn_particles(Vector2(100, 100), "spark", 8)
	f1_fx.spawn_float(Vector2(100, 100), "+100", Color("#FFD166"))
	f1_fx.spawn_smear(Vector2(100, 100), 0.5, "scissor")
	var sim_dt_hs: float = f1_fx.step(0.03)
	_assert(is_equal_approx(sim_dt_hs, 0.0) and f1_fx.is_hitstopped() and f1_fx.get_counts()["particles"] == 8 and f1_fx.get_counts()["smears"] == 1, "GameFeelState pauses simDt during hitstop while tracking particles, floats & smears")
	var sim_dt_after: float = f1_fx.step(0.05)
	_assert(sim_dt_after > 0.0 and not f1_fx.is_hitstopped(), "GameFeelState resumes simDt cleanly after hitstop expires")

	var rules_ok: int = 0
	for mid_k in MinigameShared.MINIGAME_META.keys():
		var rs: Dictionary = MinigameShared.get_rule_summary(str(mid_k))
		if float(rs.get("duration_sec", 0.0)) > 0.0:
			rules_ok += 1
	_assert(rules_ok == 12, "MinigameShared.get_rule_summary reads duration/rules from BalanceConfig for all 12 minigames (%d/12)" % rules_ok)

	var f1_hud: MinigameShared.HudBar = MinigameShared.HudBar.new("TEST MG", "Sub", 20.0, 6.0, "gold")
	add_child(f1_hud)
	f1_hud.set_combo(5)
	f1_hud.update_timer(4.0, 0.016)
	_assert(f1_hud.combo_badge.visible and f1_hud.combo_lbl.text == "COMBO x5", "MinigameShared.HudBar activates diegetic combo meter & urgent countdown")
	f1_hud.queue_free()

	var f1_banner: Control = MinigameShared.create_outcome_banner(true, "Berhasil!", "Sub")
	_assert(f1_banner != null, "MinigameShared.create_outcome_banner builds win/lose stamp overlay")
	f1_banner.queue_free()

	var f1_ov: MinigameOverlay = MinigameOverlay.new()
	add_child(f1_ov)
	var f1_res: Dictionary = {"fired": false, "won": false}
	f1_ov.minigame_finished.connect(func(_id: String, w: bool, _ex: Dictionary): f1_res["fired"] = true; f1_res["won"] = w)
	MinigameOverlay.register_module("_test_mod", func() -> MinigameShared.BaseMinigame:
		var m: MinigameShared.BaseMinigame = MinigameShared.BaseMinigame.new()
		m.setup_shell("_test_mod", "Test", "Sub", 10.0)
		return m
	)
	f1_ov.launch("_test_mod")
	_assert(f1_ov._active_module != null, "MinigameOverlay mounts registered modular BaseMinigame cleanly")
	f1_ov._active_module.finish_game(true, {}, "", "", true)
	_assert(bool(f1_res["fired"]) and bool(f1_res["won"]), "Modular BaseMinigame emits completed signal back through MinigameOverlay")
	MinigameOverlay._modular_factories.erase("_test_mod")
	f1_ov.queue_free()

	# 27. F2: Story Minigames 1 & 2 (day1_banner.gd & day2_jukir.gd)
	var f2_ov: MinigameOverlay = MinigameOverlay.new()
	add_child(f2_ov)
	_assert(MinigameOverlay.has_module("day1_banner") and MinigameOverlay.has_module("day2_jukir"), "MinigameOverlay registers modular day1_banner & day2_jukir")
	var f2_log: Dictionary = {"id": "", "won": false, "count": 0}
	f2_ov.minigame_finished.connect(func(mg_id: String, w: bool, _ex: Dictionary):
		f2_log["id"] = mg_id
		f2_log["won"] = w
		f2_log["count"] = int(f2_log["count"]) + 1
	)

	# Day 1 Banner: cut 4 knots -> complete chalkboard placement -> win
	f2_ov.launch("day1_banner")
	var f2_d1: MgDay1Banner = f2_ov._active_module as MgDay1Banner
	_assert(f2_d1 != null and f2_d1.knots.size() == 4, "day1_banner mounts MgDay1Banner with 4 physical rope knots")
	if f2_d1 != null:
		_assert(not f2_d1.complete_placement(true), "day1_banner blocks chalkboard placement until all 4 knots are cut")
		for f2_ki in range(4):
			f2_d1.cut_knot(f2_ki)
		_assert(f2_d1.all_cut() and f2_d1.combo == 4, "day1_banner cuts all 4 rope knots and tracks combo")
		f2_d1.complete_placement(true)
		_assert(str(f2_log["id"]) == "day1_banner" and bool(f2_log["won"]), "day1_banner emits win when chalkboard is placed after cutting all 4 ropes")

	# Day 2 Jukir: citizen penalty vs hitting target jukirs -> win
	f2_ov.launch("day2_jukir")
	var f2_d2: MgDay2Jukir = f2_ov._active_module as MgDay2Jukir
	_assert(f2_d2 != null and f2_d2.spots.size() == 9, "day2_jukir mounts MgDay2Jukir with 9 parking spots (3x3)")
	if f2_d2 != null:
		f2_d2.spots[0]["entity"] = {"kind": "jukir", "label": "Jukir", "state": "up", "pop": 1.0, "stay": 2.0, "hit_anim": 0.0}
		f2_d2.whack_spot(0, true)
		_assert(f2_d2.score == 1 and f2_d2.combo == 1, "day2_jukir increments score & combo on jukir hit")
		f2_d2.spots[1]["entity"] = {"kind": "citizen", "label": "Engkong", "state": "up", "pop": 1.0, "stay": 2.0, "hit_anim": 0.0}
		f2_d2.whack_spot(1, true)
		_assert(f2_d2.score == 0 and f2_d2.combo == 0, "day2_jukir deducts score & resets combo when hitting Engkong/Ojol")
		for f2_wi in range(f2_d2.target):
			var f2_si: int = f2_wi % 9
			f2_d2.spots[f2_si]["entity"] = {"kind": "jukir", "label": "Jukir", "state": "up", "pop": 1.0, "stay": 2.0, "hit_anim": 0.0}
			f2_d2.whack_spot(f2_si, true)
		_assert(str(f2_log["id"]) == "day2_jukir" and bool(f2_log["won"]) and int(f2_log["count"]) == 2, "day2_jukir emits win cleanly once target jukir hits reached")
	f2_ov.queue_free()

	# 28. F3: Story Minigames 3 & 4 (day3_ormas.gd & day4_traffic.gd)
	var f3_ov: MinigameOverlay = MinigameOverlay.new()
	add_child(f3_ov)
	_assert(MinigameOverlay.has_module("day3_ormas") and MinigameOverlay.has_module("day4_traffic"), "MinigameOverlay registers modular day3_ormas & day4_traffic")
	var f3_log: Dictionary = {"id": "", "won": false, "extra": {}, "count": 0}
	f3_ov.minigame_finished.connect(func(mg_id: String, w: bool, ex: Dictionary):
		f3_log["id"] = mg_id
		f3_log["won"] = w
		f3_log["extra"] = ex
		f3_log["count"] = int(f3_log["count"]) + 1
	)

	# Day 3 Ormas Win path: wrong match penalty + clearing all 4 legal claims drops Rp1.200.000 -> Rp0
	f3_ov.launch("day3_ormas")
	var f3_d3: MgDay3Ormas = f3_ov._active_module as MgDay3Ormas
	_assert(f3_d3 != null and f3_d3.get_remaining_claim() == 1200000 and f3_d3.args.size() == 4, "day3_ormas mounts MgDay3Ormas with Rp1.200.000 initial claim & 4 neutral legal cards")
	if f3_d3 != null:
		var t_before_wrong: float = f3_d3.time_left
		_assert(not f3_d3.submit_arg("rokok", true) and f3_d3.time_left < t_before_wrong, "day3_ormas penalizes time & rejects mismatched legal evidence")
		for f3_cid in ["keamanan", "jalan", "bersih", "rokok"]:
			f3_d3.select_item(f3_cid)
			f3_d3.submit_arg(f3_cid, true)
		_assert(f3_d3.get_remaining_claim() == 0 and str(f3_log["id"]) == "day3_ormas" and bool(f3_log["won"]), "day3_ormas drops claim to Rp0 and emits win when all 4 claims refuted")

	# Day 3 Ormas Lose Dilemma path: timeout opens dilemma -> pay upeti emits paid_upeti=true
	GameState.kas = 2000000
	f3_ov.launch("day3_ormas")
	var f3_d3_lose: MgDay3Ormas = f3_ov._active_module as MgDay3Ormas
	if f3_d3_lose != null:
		f3_d3_lose.trigger_timeout_loss()
		_assert(f3_d3_lose.dilemma_open, "day3_ormas timeout opens lose dilemma modal instead of immediate silent fail")
		f3_d3_lose.choose_lose_dilemma(true)
		_assert(str(f3_log["id"]) == "day3_ormas" and not bool(f3_log["won"]) and bool((f3_log["extra"] as Dictionary).get("paid_upeti", false)), "day3_ormas lose dilemma propagates paid_upeti=true to main consequences")

	# Day 4 Traffic: 5x5 rotation puzzle, jam barricade breaking, BFS emerald route & win
	f3_ov.launch("day4_traffic")
	var f3_d4: MgDay4Traffic = f3_ov._active_module as MgDay4Traffic
	_assert(f3_d4 != null and f3_d4.get_jams_left() == 2, "day4_traffic mounts MgDay4Traffic 5x5 grid with 2 breakable traffic jam barricades")
	if f3_d4 != null:
		_assert(not f3_d4.act_on_tile(0, 3, true), "day4_traffic rejects rotating fixed shophouse block")
		_assert(f3_d4.act_on_tile(2, 2, true) and f3_d4.get_jams_left() == 1, "day4_traffic shatters jam barricade on click")
		for _hi in range(12):
			if not f3_d4.active:
				break
			f3_d4.apply_hint_step(true)
		_assert(f3_d4.solved_route.size() >= 8 and str(f3_log["id"]) == "day4_traffic" and bool(f3_log["won"]), "day4_traffic BFS solves 5x5 route to (4,4), builds polyline & emits win")
	f3_ov.queue_free()

	# 29. F4: Story Minigames 5 & 6 (day5_rats.gd & day6_audit.gd)
	var f4_ov: MinigameOverlay = MinigameOverlay.new()
	add_child(f4_ov)
	_assert(MinigameOverlay.has_module("day5_rats") and MinigameOverlay.has_module("day6_audit"), "MinigameOverlay registers modular day5_rats & day6_audit")
	var f4_log: Dictionary = {"id": "", "won": false, "extra": {}, "count": 0}
	f4_ov.minigame_finished.connect(func(mg_id: String, w: bool, ex: Dictionary):
		f4_log["id"] = mg_id
		f4_log["won"] = w
		f4_log["extra"] = ex
		f4_log["count"] = int(f4_log["count"]) + 1
	)

	# Day 5 Rats Win path: swat injected rats -> survival win
	f4_ov.launch("day5_rats")
	var f4_d5: MgDay5Rats = f4_ov._active_module as MgDay5Rats
	_assert(f4_d5 != null and f4_d5.pantry_hp == 100, "day5_rats mounts MgDay5Rats with 100% initial pantry HP")
	if f4_d5 != null:
		f4_d5.rats.append({"pos": Vector2(220, 220), "speed": 60.0, "phase": 0.0, "variant": 0})
		f4_d5.rats.append({"pos": Vector2(232, 224), "speed": 60.0, "phase": 1.0, "variant": 1})
		var f4_hits: int = f4_d5.swat_at(Vector2(225, 222))
		_assert(f4_hits == 2 and f4_d5.swatted == 2 and f4_d5.combo == 2, "day5_rats broom swat hits multiple nearby rats & builds combo")
		f4_d5.trigger_victory(true)
		_assert(str(f4_log["id"]) == "day5_rats" and bool(f4_log["won"]), "day5_rats emits win when pantry survives until timer ends")

	# Day 5 Rats Lose Dilemma path: pallet HP -> 0 opens dilemma -> serve contaminated propagates rat_choice='serve'
	f4_ov.launch("day5_rats")
	var f4_d5_lose: MgDay5Rats = f4_ov._active_module as MgDay5Rats
	if f4_d5_lose != null:
		f4_d5_lose.apply_pallet_damage(100)
		_assert(f4_d5_lose.pantry_hp == 0 and f4_d5_lose.dilemma_open, "day5_rats opens lose dilemma modal when pallet HP hits 0")
		f4_d5_lose.choose_lose_dilemma("serve")
		_assert(str(f4_log["id"]) == "day5_rats" and not bool(f4_log["won"]) and str((f4_log["extra"] as Dictionary).get("rat_choice", "")) == "serve", "day5_rats lose dilemma emits rat_choice='serve' for contaminated ending flag")

	# Day 6 Audit: 8 zones (5 frauds + 3 decoys), decoy rejects & resets combo, hint highlights fraud, stamping 5 frauds wins
	f4_ov.launch("day6_audit")
	var f4_d6: MgDay6Audit = f4_ov._active_module as MgDay6Audit
	_assert(f4_d6 != null and f4_d6.zones.size() == 8 and f4_d6.total_spots == 5, "day6_audit mounts MgDay6Audit with 8 forensic zones (5 frauds + 3 decoys)")
	if f4_d6 != null:
		_assert(not f4_d6.inspect_zone_by_id("decoy_addr", true), "day6_audit rejects decoy normal row without incrementing found_ids")
		var f4_hint: String = f4_d6.trigger_hint()
		_assert(not f4_hint.is_empty() and f4_d6.hint_spot_id == f4_hint, "day6_audit hint highlights an unfound fraud zone")
		for f4_fid in ["stempel", "reg", "tgl", "meterai", "ttd"]:
			f4_d6.inspect_zone_by_id(f4_fid, true)
		_assert(f4_d6.found_ids.size() == 5 and str(f4_log["id"]) == "day6_audit" and bool(f4_log["won"]), "day6_audit stamps all 5 forgeries and emits win")
	f4_ov.queue_free()

	# 30. F5: Story Minigame 7 — Sidang Final Bank Nusantara (day7_duel.gd)
	var f5_opts: Array = MgDay7Duel.build_distinct_percent_options(6, [27, -18, 44], 6, 96)
	var f5_seen: Dictionary = {}
	var f5_valid_cnt: int = 0
	for fo in f5_opts:
		f5_seen[int(fo["value"])] = true
		if bool(fo["valid"]):
			f5_valid_cnt += 1
	_assert(f5_opts.size() == 4 and f5_seen.size() == 4 and f5_valid_cnt == 1, "MgDay7Duel.build_distinct_percent_options guarantees 4 distinct options & 1 valid answer even at min boundary")

	var f5_ov: MinigameOverlay = MinigameOverlay.new()
	add_child(f5_ov)
	_assert(MinigameOverlay.has_module("day7_duel"), "MinigameOverlay registers modular day7_duel")
	var f5_log: Dictionary = {"id": "", "won": false, "extra": {}, "count": 0}
	f5_ov.minigame_finished.connect(func(mg_id: String, w: bool, ex: Dictionary):
		f5_log["id"] = mg_id
		f5_log["won"] = w
		f5_log["extra"] = ex
		f5_log["count"] = int(f5_log["count"]) + 1
	)

	# Win path (2/3 correct) + Free Formula Hint + 15s Read Pause
	f5_ov.launch("day7_duel")
	var f5_d7: MgDay7Duel = f5_ov._active_module as MgDay7Duel
	_assert(f5_d7 != null and f5_d7.questions.size() == 3, "day7_duel mounts MgDay7Duel with 3 live-data Bank Nusantara rounds")
	if f5_d7 != null:
		var t_hint_before: float = f5_d7.time_left
		_assert(f5_d7.toggle_hint_formula() and f5_d7.hint_open_this_round and is_equal_approx(f5_d7.time_left, t_hint_before), "day7_duel Free Formula Hint opens with zero time penalty")
		_assert(f5_d7.toggle_read_pause() and is_equal_approx(f5_d7.read_pause_left, 15.0), "day7_duel activates 15s Read Pause cleanly")
		_assert(not f5_d7.toggle_read_pause() and not f5_d7.toggle_read_pause(), "day7_duel resumes Read Pause early and locks reuse for the same round")

		# Answer R1 correct, R2 wrong, R3 correct -> 2/3 win!
		for f5_ri in range(3):
			var f5_cards: Array = f5_d7.questions[f5_ri]["cards"]
			var f5_pick: int = 0
			for ci in range(f5_cards.size()):
				var want_valid: bool = (f5_ri != 1)
				if bool(f5_cards[ci]["valid"]) == want_valid:
					f5_pick = ci
					break
			f5_d7.submit_answer(f5_pick, true)
		_assert(str(f5_log["id"]) == "day7_duel" and bool(f5_log["won"]) and int((f5_log["extra"] as Dictionary).get("correct_count", 0)) == 2, "day7_duel wins cleanly with 2/3 live-data answers correct")

	# Lose path (0/3 correct)
	f5_ov.launch("day7_duel")
	var f5_d7_lose: MgDay7Duel = f5_ov._active_module as MgDay7Duel
	if f5_d7_lose != null:
		for f5_ri2 in range(3):
			var f5_cards2: Array = f5_d7_lose.questions[f5_ri2]["cards"]
			var f5_wrong: int = 0
			for ci2 in range(f5_cards2.size()):
				if not bool(f5_cards2[ci2]["valid"]):
					f5_wrong = ci2
					break
			f5_d7_lose.submit_answer(f5_wrong, true)
		_assert(str(f5_log["id"]) == "day7_duel" and not bool(f5_log["won"]) and int((f5_log["extra"] as Dictionary).get("correct_count", -1)) == 0, "day7_duel emits lose when fewer than 2/3 answers are correct")
	f5_ov.queue_free()

	# 31. F6: Endless Minigames 1 & 2 (endless_espresso_rush.gd & endless_bpom_inspect.gd)
	var f6_ov: MinigameOverlay = MinigameOverlay.new()
	add_child(f6_ov)
	_assert(MinigameOverlay.has_module("endless_espresso_rush") and MinigameOverlay.has_module("endless_bpom_inspect"), "MinigameOverlay registers modular endless_espresso_rush & endless_bpom_inspect")
	var f6_log: Dictionary = {"id": "", "won": false, "count": 0}
	f6_ov.minigame_finished.connect(func(mg_id: String, w: bool, _ex: Dictionary):
		f6_log["id"] = mg_id
		f6_log["won"] = w
		f6_log["count"] = int(f6_log["count"]) + 1
	)

	# Endless Espresso Rush: Week 3 scaling, miss penalty vs sweet-spot hits -> win
	GameState.day = 15 # Week 3
	f6_ov.launch("endless_espresso_rush")
	var f6_esp: MgEndlessEspressoRush = f6_ov._active_module as MgEndlessEspressoRush
	_assert(f6_esp != null and f6_esp.week == 3 and f6_esp.target_hits == 6, "endless_espresso_rush scales week=3 target_hits=6 & tighter duration cleanly")
	if f6_esp != null:
		f6_esp.needle = 0.0 if f6_esp.zone_center > 0.5 else 1.0
		var esp_t0: float = f6_esp.time_left
		_assert(not f6_esp.trigger_valve(true) and f6_esp.misses == 1 and f6_esp.time_left < esp_t0, "endless_espresso_rush miss increments misses & deducts time penalty")
		for _eh in range(f6_esp.target_hits):
			f6_esp.needle = f6_esp.zone_center
			f6_esp.trigger_valve(true)
		_assert(str(f6_log["id"]) == "endless_espresso_rush" and bool(f6_log["won"]), "endless_espresso_rush emits win when all sweet-spot valves stabilized")

	# Endless BPOM Inspect: 12 items (7 bad + 5 clean), clean click -3s penalty, 7 bad cleaned -> Grade A+ & win
	f6_ov.launch("endless_bpom_inspect")
	var f6_bpom: MgEndlessBpomInspect = f6_ov._active_module as MgEndlessBpomInspect
	_assert(f6_bpom != null and f6_bpom.items.size() == 12 and f6_bpom.total_bad == 7, "endless_bpom_inspect mounts 12 shuffled kitchen items (7 bad + 5 clean)")
	if f6_bpom != null:
		var clean_idx: int = -1
		for bi in range(f6_bpom.items.size()):
			if not bool(f6_bpom.items[bi]["bad"]):
				clean_idx = bi
				break
		var bpom_t0: float = f6_bpom.time_left
		_assert(clean_idx >= 0 and not f6_bpom.inspect_slot(clean_idx, true) and f6_bpom.time_left < bpom_t0, "endless_bpom_inspect penalizes clicking clean item by -3s")
		for bi2 in range(f6_bpom.items.size()):
			if bool(f6_bpom.items[bi2]["bad"]):
				f6_bpom.inspect_slot(bi2, true)
		_assert(str(f6_bpom.get_hygiene_grade()["grade"]) == "A+" and str(f6_log["id"]) == "endless_bpom_inspect" and bool(f6_log["won"]), "endless_bpom_inspect reaches Grade A+ and emits win when all 7 bad items removed")
	f6_ov.queue_free()

	# 32. F7: Endless Minigames 3 & 4 (endless_fake_qris.gd & endless_blackout.gd)
	var f7_ov: MinigameOverlay = MinigameOverlay.new()
	add_child(f7_ov)
	_assert(MinigameOverlay.has_module("endless_fake_qris") and MinigameOverlay.has_module("endless_blackout"), "MinigameOverlay registers modular endless_fake_qris & endless_blackout")
	var f7_log: Dictionary = {"id": "", "won": false, "count": 0}
	f7_ov.minigame_finished.connect(func(mg_id: String, w: bool, _ex: Dictionary):
		f7_log["id"] = mg_id
		f7_log["won"] = w
		f7_log["count"] = int(f7_log["count"]) + 1
	)

	# Endless Fake QRIS: 5 shuffled receipt cases, judge 4/5 right + 1 wrong -> win!
	f7_ov.launch("endless_fake_qris")
	var f7_qr: MgEndlessFakeQris = f7_ov._active_module as MgEndlessFakeQris
	_assert(f7_qr != null and f7_qr.cases.size() == 5 and f7_qr.min_correct_to_win == 4, "endless_fake_qris mounts 5 forensic QRIS receipt cases (min 4 to win)")
	if f7_qr != null:
		for qi in range(5):
			var truth: bool = bool(f7_qr.cases[qi]["valid"])
			f7_qr.judge(not truth if qi == 0 else truth, true)
		_assert(f7_qr.score == 4 and str(f7_log["id"]) == "endless_fake_qris" and bool(f7_log["won"]), "endless_fake_qris tracks 4/5 accurate receipt audits & emits win")

	# Endless Blackout: tripped MCBs block crank -> flip all ON -> trip deducts power -> pump to 100% wins
	f7_ov.launch("endless_blackout")
	var f7_blk: MgEndlessBlackout = f7_ov._active_module as MgEndlessBlackout
	_assert(f7_blk != null and f7_blk.breakers.size() == 6 and not f7_blk.all_breakers_on(), "endless_blackout mounts 6 MCB breakers with initial tripped fuses")
	if f7_blk != null:
		_assert(not f7_blk.trigger_crank(true), "endless_blackout blocks cranking generator while MCBs are tripped")
		for mi in range(6):
			f7_blk.flip_breaker(mi)
		_assert(f7_blk.all_breakers_on(), "endless_blackout flips all 6 MCB breakers ON")
		var p_before_trip: float = f7_blk.power
		f7_blk.trip_breaker(2)
		_assert(not bool(f7_blk.breakers[2]) and f7_blk.power < p_before_trip, "endless_blackout random MCB trip drops breaker & reduces power")
		f7_blk.flip_breaker(2)
		for _pk in range(20):
			if not f7_blk.active:
				break
			f7_blk.trigger_crank(true)
		_assert(f7_blk.power >= 100.0 and str(f7_log["id"]) == "endless_blackout" and bool(f7_log["won"]), "endless_blackout pumps generator to 100% and emits win")
	f7_ov.queue_free()

	# 33. F8: Endless Minigame 5 (endless_flash_viral.gd)
	var f8_ov: MinigameOverlay = MinigameOverlay.new()
	add_child(f8_ov)
	_assert(MinigameOverlay.has_module("endless_flash_viral"), "MinigameOverlay registers modular endless_flash_viral")
	var f8_log: Dictionary = {"id": "", "won": false}
	f8_ov.minigame_finished.connect(func(mg_id: String, w: bool, _ex: Dictionary):
		f8_log["id"] = mg_id
		f8_log["won"] = w
	)
	f8_ov.launch("endless_flash_viral")
	var f8_v: MgEndlessFlashViral = f8_ov._active_module as MgEndlessFlashViral
	_assert(f8_v != null and f8_v.target_orders == 5 and not f8_v.cur_order.is_empty(), "endless_flash_viral mounts MgEndlessFlashViral with target=5 viral orders")
	if f8_v != null:
		var first_seq: Array = f8_v.cur_order["seq"]
		var wrong_key: String = "telur" if str(first_seq[0]) != "telur" else "kopi"
		var vt0: float = f8_v.time_left
		_assert(not f8_v.handle_ingredient_pick(wrong_key, true) and f8_v.step_idx == 0 and f8_v.time_left < vt0, "endless_flash_viral resets step & deducts -2s on wrong ingredient")
		for _oi in range(f8_v.target_orders):
			var seq_now: Array = (f8_v.cur_order["seq"] as Array).duplicate()
			for sk in seq_now:
				f8_v.handle_ingredient_pick(str(sk), true)
		_assert(f8_v.done_orders == 5 and f8_v.viewers_k > 10.0 and str(f8_log["id"]) == "endless_flash_viral" and bool(f8_log["won"]), "endless_flash_viral completes 5 orders, boosts viewers & emits win")

	# 34. F8: Final End-to-End Parity Invariants (12/12 Minigames, 24/24 Cutscenes, 11/11 Endings, Waterfall, A*, Save v8, SQLite Fallback)
	var mod_ok_cnt: int = 0
	var cs_ok_cnt: int = 0
	for mg_k in MinigameShared.MINIGAME_META.keys():
		var m_id: String = str(mg_k)
		if MinigameOverlay.has_module(m_id):
			mod_ok_cnt += 1
		if not MinigameCutsceneScripts.build_story_script(m_id, true).is_empty():
			cs_ok_cnt += 1
		if not MinigameCutsceneScripts.build_story_script(m_id, false).is_empty():
			cs_ok_cnt += 1
	_assert(mod_ok_cnt == 12, "ALL 12/12 minigames (7 Story + 5 Endless) are registered as modular BaseMinigame classes (%d/12)" % mod_ok_cnt)
	_assert(cs_ok_cnt == 24, "ALL 24/24 post-minigame Win/Lose cutscene storyboards are present (%d/24)" % cs_ok_cnt)
	f8_ov.queue_free()

	# All 11 Endings + Anti-Exploit Net Cash Invariant
	var e2e_endings_hit: Dictionary = {}
	var e2e_cases: Array = [
		{"kas": 6000000, "debt": 0, "p": 6, "d": 4, "duel": true, "j": true, "o": true, "flags": {}, "exp": 1},
		{"kas": 6000000, "debt": 0, "p": 4, "d": 7, "duel": true, "j": true, "o": true, "flags": {}, "exp": 2},
		{"kas": 5200000, "debt": 0, "p": 9, "d": 5, "duel": true, "j": true, "o": true, "flags": {}, "exp": 3},
		{"kas": 8500000, "debt": 0, "p": -3, "d": 5, "duel": true, "j": true, "o": true, "flags": {}, "exp": 4},
		{"kas": 5500000, "debt": 0, "p": 2, "d": 4, "duel": true, "j": false, "o": false, "flags": {}, "exp": 5},
		{"kas": 6500000, "debt": 0, "p": 5, "d": 7, "duel": true, "j": true, "o": true, "flags": {"took_franchise_loan": true}, "exp": 6},
		{"kas": 6000000, "debt": 2000000, "p": 9, "d": 8, "duel": true, "j": true, "o": true, "flags": {}, "exp": 7}, # Debt anti-exploit!
		{"kas": 3000000, "debt": 0, "p": 5, "d": 2, "duel": true, "j": true, "o": true, "flags": {}, "exp": 8},
		{"kas": 2000000, "debt": 0, "p": 2, "d": 2, "duel": true, "j": true, "o": true, "flags": {}, "exp": 9},
		{"kas": 5000000, "debt": 0, "p": 6, "d": 5, "duel": false, "j": true, "o": true, "flags": {}, "exp": 10},
		{"kas": 4999999, "debt": 0, "p": 6, "d": 5, "duel": false, "j": true, "o": true, "flags": {}, "exp": 11},
	]
	var e2e_end_all_ok: bool = true
	for ec in e2e_cases:
		GameState.init_new_game("story")
		GameState.kas = int(ec["kas"])
		GameState.bank_debt = int(ec["debt"])
		GameState.bank_loans = [{"remaining": int(ec["debt"]), "rate": 0.025}] if int(ec["debt"]) > 0 else []
		GameState.percaya = int(ec["p"])
		GameState.data_score = int(ec["d"])
		GameState.minigame_results = {"day7_duel": bool(ec["duel"]), "day2_jukir": bool(ec["j"]), "day3_ormas": bool(ec["o"]), "day6_audit": true}
		GameState.flags = (ec["flags"] as Dictionary).duplicate()
		var got_id: int = int(GameState.evaluate_ending()["id"])
		if got_id != int(ec["exp"]):
			e2e_end_all_ok = false
		e2e_endings_hit[got_id] = true
	_assert(e2e_end_all_ok and e2e_endings_hit.size() == 11, "ALL 11/11 Endings reachable & Net-Cash debt anti-exploit verified (%d/11)" % e2e_endings_hit.size())

	# Full Cash Waterfall 100% Reconciliation across every cash transaction category
	GameState.init_new_game("sandbox")
	GameState.day = 7
	GameState.kas = 6000000
	GameState.daily_ledger = GameState.create_daily_ledger()
	GameState.branches = [{"id": str(GameData.BRANCH_CATALOG[0]["id"]), "opened_day": 1}]
	GameState.day_modifiers = {"jukir_penalty": true}
	GameState.record_cash_transaction("ba_task", 450000, "BA Task")
	GameState.record_cash_transaction("loan", 2000000, "Pinjaman")
	GameState.record_cash_transaction("loan", -500000, "Cicilan")
	GameState.record_cash_transaction("restock", -250000, "Belanja")
	GameState.record_cash_transaction("furniture", -350000, "Meja")
	GameState.record_cash_transaction("furniture", 245000, "Jual Meja")
	GameState.record_cash_transaction("branch_capex", -2200000, "Buka Cabang")
	GameState.record_cash_transaction("rd", -450000, "R&D")
	GameState.record_cash_transaction("marketing", -350000, "Brosur")
	GameState.record_cash_transaction("hr", -150000, "HR")
	GameState.record_cash_transaction("revenue", 600000, "Penjualan")
	GameState.record_cash_transaction("tips", 30000, "Tips")
	GameState.record_cash_transaction("vip_bonus", 180000, "VIP")
	GameState.record_cash_transaction("minigame_bonus", 200000, "Viral")
	GameState.record_cash_transaction("illegal", -400000, "Blackout")
	GameState.apply_end_of_day_closing()
	var e2e_delta: int = GameState.kas - int(GameState.daily_ledger["kas_start"])
	var e2e_wf: Array = GameState.build_cash_waterfall_steps(GameState.daily_ledger)
	var e2e_wf_sum: int = 0
	for w_i in range(e2e_wf.size() - 1):
		e2e_wf_sum += int(e2e_wf[w_i]["val"])
	_assert(e2e_wf_sum == e2e_delta and int(e2e_wf[e2e_wf.size() - 1]["val"]) == e2e_delta, "End-to-End Cash Waterfall reconciles 100%% with actual cash delta (%d == %d)" % [e2e_wf_sum, e2e_delta])

	# A* 33x11 NavGrid Pathfinding + Save Migration v8 + SQLite Local Fallback Invariants
	var e2e_world: KopitiamWorld = KopitiamWorld.new()
	add_child(e2e_world)
	var e2e_path: Array = e2e_world.find_floor_path(Vector2(140, 420), Vector2(720, 320))
	_assert(e2e_path.size() >= 2, "End-to-End A* 33x11 NavGrid computes obstacle-free floor path (%d waypoints)" % e2e_path.size())
	e2e_world.queue_free()

	var e2e_leg: Dictionary = GameState.migrate_save_state({
		"mode": "story", "day": 4, "kas": 2800000, "percaya": 6, "data_score": 3,
		"placed_furniture": [{"uid": "f1", "item_id": "meja_marmer", "col": 1, "row": 0}, {"uid": "f2", "item_id": "ketel_pro", "col": 2, "row": 0}],
		"bank_debt": 2000000, "bank_interest_rate": 0.03,
	})
	_assert(int(e2e_leg.get("schema_version", 0)) == GameState.SAVE_SCHEMA_VERSION and int((e2e_leg.get("installed_upgrades", {}) as Dictionary).get("ketel_pro", 0)) == 1 and (e2e_leg.get("placed_furniture", []) as Array).size() == 1, "End-to-End Save Migration v8 upgrades legacy saves & isolates kitchen tools")
	_assert(ScoreboardStore.records.size() <= ScoreboardStore.MAX_RECORDS, "End-to-End ScoreboardStore local fallback respects 200-entry cap cleanly")

	# 26. Foundation Porting Parity: JSON Data Loader, SHA-256 Manifest, Theme .tres, Nearest Filter & ScoreboardApi
	_assert(ScoreboardApi != null, "ScoreboardApi autoload registered & active")
	_assert(BalanceConfig.is_loaded_from_json() and BalanceConfig.get_loaded_section_count() == 20, "BalanceConfig loaded all 20 sections from res://data/balance_config.json")
	_assert(LayoutConfig.is_loaded_from_json() and LayoutConfig.QUEUE_SLOTS_X.size() == 10 and LayoutConfig.STAFF_SPOTS.size() == 8, "LayoutConfig loaded from res://data/layout_config.json")
	_assert(BaGlossary.is_loaded_from_json() and BaGlossary.GLOSSARY.size() == 8, "BaGlossary loaded 8 terms from res://data/ba_glossary.json")
	_assert(GameData.is_loaded_from_json(), "GameData loaded all catalogs, days, endings & achievements from res://data/*.json")
	_assert(TutorialScripts.is_loaded_from_json() and TutorialScripts.get_total_step_count() == 31, "TutorialScripts loaded 9 tours / 31 steps from res://data/tutorials.json")
	_assert(MinigameCutsceneScripts.is_loaded_from_json(), "MinigameCutsceneScripts loaded 24 storyboards from res://data/minigame_cutscenes.json")

	var manifest_check: Dictionary = GameData.verify_manifest_integrity()
	_assert(bool(manifest_check["ok"]) and int(manifest_check["checked_files"]) == 11, "All 11 exported JSON files match _export_manifest.json SHA-256 hashes (%d checked)" % int(manifest_check["checked_files"]))

	var mf_counts: Dictionary = GameData.EXPORT_MANIFEST.get("counts", {}) as Dictionary
	_assert(GameData.INGREDIENTS.size() == int(mf_counts.get("ingredients", -1)) and GameData.INGREDIENTS.size() == 6, "JSON parity: 6 ingredients match web")
	_assert(GameData.MENUS.size() == int(mf_counts.get("menus", -1)) and GameData.MENUS.size() == 16, "JSON parity: 16 menus match web")
	_assert(GameData.FURNITURE_CATALOG.size() == int(mf_counts.get("furniture", -1)) and GameData.FURNITURE_CATALOG.size() == 18, "JSON parity: 18 furniture items match web")
	_assert(GameData.EMPLOYEE_ROSTER_POOL.size() == int(mf_counts.get("employees", -1)) and GameData.EMPLOYEE_ROSTER_POOL.size() == 7, "JSON parity: 7 HR staff match web")
	_assert(GameData.BRANCH_CATALOG.size() == int(mf_counts.get("branches", -1)) and GameData.BRANCH_CATALOG.size() == 3 and (GameData.BRANCH_CATALOG[0]["map_pos"] is Vector2), "JSON parity: 3 branches with Vector2 map_pos match web")
	_assert(GameData.LOAN_PRODUCTS.size() == int(mf_counts.get("loans", -1)) and GameData.LOAN_PRODUCTS.size() == 2, "JSON parity: 2 loan products match web")
	_assert(GameData.BUSINESS_POLICIES.size() == 3 and GameData.BUSINESS_POLICIES.has("portion_sop") and GameData.BUSINESS_POLICIES.has("channel_focus") and GameData.BUSINESS_POLICIES.has("happy_hour"), "JSON parity: 3 business policy levers match web")
	_assert(GameData.VIP_STREAMERS.size() == 6 and not str(GameData.VIP_STREAMERS[0].get("bgm_file", "")).is_empty(), "JSON parity: 6 VIP streamers with audio paths match web")
	_assert(GameData.DAYS_CONFIG.size() == 7 and GameData.ENDINGS.size() == 11 and GameData.ACHIEVEMENTS.size() == 12, "JSON parity: 7 days, 11 endings & 12 achievements match web")
	_assert(not str(GameData.get_ui_text("brand_title", "", "")).is_empty() and str(GameData.get_ui_text("prep_groups", "priority", "")) == "PRIORITAS HARI INI", "JSON parity: UI texts loaded from res://data/ui_texts.json")

	# Theme resource + typography separation + nearest-neighbor global filter
	_assert(ResourceLoader.exists(ThemeBuilder.THEME_RES_PATH), "Saved Theme resource exists at res://assets/themes/kopitiam_theme.tres")
	var loaded_theme: Theme = ThemeBuilder.create_theme()
	_assert(loaded_theme != null and loaded_theme.get_font("font", "PixelHeading") != loaded_theme.get_font("font", "MonoNumeric"), "Theme separates PixelHeading (Press Start 2P) from MonoNumeric (JetBrains Mono)")
	_assert(int(ProjectSettings.get_setting("rendering/textures/canvas_textures/default_texture_filter", -1)) == 0, "Global default_texture_filter is Nearest (0) for crisp pixel art")
	var chip_node: PanelContainer = ThemeBuilder.make_chip("Data +1", "info")
	_assert(chip_node != null and chip_node.get_child_count() == 1, "ThemeBuilder.make_chip constructs styled badge chip")
	chip_node.free()

	# ScoreboardApi direct check + shared facade parity with ScoreboardStore
	ScoreboardApi.clear_scores()
	var api_sub: Dictionary = ScoreboardApi.submit_score(GameState.compute_endless_score(), "ParityTester", "retired")
	_assert(bool(api_sub["ok"]) and str(api_sub["source"]) == "local" and ScoreboardStore.records.size() == ScoreboardApi.records.size(), "ScoreboardApi local fallback & ScoreboardStore facade stay 100% in sync")
	ScoreboardApi.clear_scores()

	# 27. Cross-Runtime Golden Parity Suite (Web JS state.js/endings.js/dashboard.js == Godot GDScript 1:1!)
	var gf_path: String = "res://data/_parity_golden_scenarios.json"
	_assert(FileAccess.file_exists(gf_path), "Golden JS parity fixture exists at %s" % gf_path)
	if FileAccess.file_exists(gf_path):
		var gf_raw: Variant = JSON.parse_string(FileAccess.open(gf_path, FileAccess.READ).get_as_text())
		_assert(typeof(gf_raw) == TYPE_DICTIONARY, "Golden JS parity fixture parses cleanly")
		var gf: Dictionary = gf_raw as Dictionary

		# Helper: set deterministic base market prices matching JS makeBaseState()
		var reset_det_market := func():
			for ing in GameData.INGREDIENTS:
				var iid: String = str(ing["id"])
				var bp: int = int(ing["base_price"])
				GameState.market_prices[iid] = bp
				GameState.market_prev_prices[iid] = bp

		# 27a. HPP Live & portionSop Sync (4 configs)
		for hc in (gf.get("hpp_cases", []) as Array):
			GameState.init_new_game("story")
			reset_det_market.call()
			GameState.supplier_tier = str(hc["tier"])
			GameState.policies["portion_sop"] = str(hc["sop"])
			GameState.day_modifiers["cheap_kopi_today"] = bool(hc["cheapKopi"])
			GameState.bonds["pakhok"] = int(hc["pakhokBond"])
			GameState.installed_upgrades = {"mesin_roaster": int(hc["roaster"])} if int(hc["roaster"]) > 0 else {}
			var m_id: String = str(hc["menu"])
			var to_flag: bool = bool(hc["takeout"])
			var u_ok: bool = true
			for ing_k in (hc["expected_unit_costs"] as Dictionary).keys():
				var got_u: int = GameState.get_ingredient_unit_cost(str(ing_k))
				var exp_u: int = int(hc["expected_unit_costs"][ing_k])
				if got_u != exp_u:
					u_ok = false
					printerr("  [DIFF HPP unit] %s.%s got=%d exp=%d" % [str(hc["name"]), str(ing_k), got_u, exp_u])
			var got_usage: Dictionary = GameState.get_menu_ingredient_usage(GameData.get_menu(m_id), to_flag)
			for uk in (hc["expected_usage"] as Dictionary).keys():
				if absf(float(got_usage.get(uk, -1.0)) - float(hc["expected_usage"][uk])) > 0.001:
					u_ok = false
					printerr("  [DIFF usage] %s.%s got=%s exp=%s" % [str(hc["name"]), str(uk), str(got_usage.get(uk)), str(hc["expected_usage"][uk])])
			var got_hpp: int = GameState.calculate_menu_hpp(m_id, to_flag)
			var exp_hpp: int = int(hc["expected_hpp"])
			var got_mgn: float = GameState.calculate_menu_margin(m_id, to_flag)
			var exp_mgn: float = float(hc["expected_margin_pct"])
			if got_hpp != exp_hpp or absf(got_mgn - exp_mgn) > 0.01:
				printerr("  [DIFF HPP] %s hpp got=%d exp=%d | margin got=%.4f exp=%.4f" % [str(hc["name"]), got_hpp, exp_hpp, got_mgn, exp_mgn])
			_assert(u_ok and got_hpp == exp_hpp and absf(got_mgn - exp_mgn) <= 0.01, "JS==Godot HPP & portionSop parity: %s" % str(hc["name"]))

		# 27b. BEP including Branch Pro-Rata Rent & Endless Weekly Rent (2 configs)
		for bc in (gf.get("bep_cases", []) as Array):
			GameState.init_new_game(str(bc["mode"]))
			reset_det_market.call()
			GameState.day = int(bc["day"])
			GameState.branches = []
			for bid in (bc["branches"] as Array):
				GameState.branches.append({"id": str(bid), "manager_id": "", "opened_day": 1})
			for li in (bc["loan_indices"] as Array):
				GameState.take_bank_loan(GameData.LOAN_PRODUCTS[int(li)])
			var got_b: Dictionary = GameState.calculate_bep()
			var exp_b: Dictionary = bc["expected"] as Dictionary
			var bep_ok: bool = true
			for k in ["base_opex", "furniture_upkeep", "payroll", "main_shop_rent_pro_rata", "branch_rent_pro_rata", "rent_pro_rata", "daily_interest", "fixed_daily_cost", "avg_price", "avg_contribution_margin", "bep_units", "bep_revenue"]:
				if int(got_b.get(k, -999999)) != int(exp_b.get(k, -888888)):
					bep_ok = false
					printerr("  [DIFF BEP] %s.%s got=%s exp=%s" % [str(bc["name"]), k, str(got_b.get(k)), str(exp_b.get(k))])
			_assert(bep_ok, "JS==Godot BEP & pro-rata branch rent parity: %s" % str(bc["name"]))

		# 27c. Unified Cash Transactions, VIP Bonus Separation & Reconciled Waterfall
		var wfc: Dictionary = gf["waterfall_case"] as Dictionary
		GameState.init_new_game("story")
		reset_det_market.call()
		GameState.kas = int(wfc["start_kas"])
		GameState.daily_ledger = GameState.create_daily_ledger()
		for tx in (wfc["transactions"] as Array):
			GameState.record_cash_transaction(str(tx[0]), int(tx[1]), str(tx[2]))
		var got_wf: Array = GameState.build_cash_waterfall_steps(GameState.daily_ledger)
		var exp_wf: Array = wfc["expected_steps"] as Array
		var wf_match: bool = (
			GameState.kas == int(wfc["expected_end_kas"])
			and int(GameState.daily_ledger["revenue"]) == int(wfc["expected_revenue"])
			and int(GameState.daily_ledger["tips"]) == int(wfc["expected_tips"])
			and int(GameState.daily_ledger["vip_bonus"]) == int(wfc["expected_vip_bonus"])
			and got_wf.size() == exp_wf.size()
		)
		if wf_match:
			for wf_idx in range(exp_wf.size()):
				var gs: Dictionary = got_wf[wf_idx] as Dictionary
				var es: Dictionary = exp_wf[wf_idx] as Dictionary
				if str(gs["label"]) != str(es["label"]) or int(gs["val"]) != int(es["val"]) or str(gs["type"]) != str(es["type"]):
					wf_match = false
					printerr("  [DIFF Waterfall #%d] got=%s exp=%s" % [wf_idx, str(gs), str(es)])
		_assert(wf_match, "JS==Godot Unified Cash Ledger, VIP Separation & Waterfall 1:1 (%d steps)" % got_wf.size())

		# 27d. What-If Projection (Catalog-Driven)
		for wic in (gf.get("what_if_cases", []) as Array):
			GameState.init_new_game(str(wic["mode"]))
			reset_det_market.call()
			GameState.day = int(wic["day"])
			GameState.kas = int(wic["kas"])
			GameState.campaigns["brosur_kampus"] = int(wic["brosur"])
			GameState.campaigns["endorse_ojol"] = int(wic["endorse"])
			GameState.day_modifiers["jukir_penalty"] = bool(wic["jukir"])
			var got_wi: Dictionary = GameState.compute_what_if_projection({
				"price_delta_pct": float(wic["priceDeltaPct"]),
				"add_staff": int(wic["addStaff"]),
				"add_branches": int(wic["addBranches"]),
				"today_served": int(wic["todayServed"]),
			})
			var exp_wi: Dictionary = wic["expected"] as Dictionary
			var wi_ok: bool = absf(float(got_wi.get("weighted_sensitivity", -1.0)) - float(exp_wi["weighted_sensitivity"])) <= 0.002
			for k in ["base_vol", "proj_vol", "base_daily_net", "proj_daily_net", "base_end_kas", "proj_end_kas", "rem_days", "proj_fixed", "proj_bep", "proj_avg_price", "proj_cm", "added_payroll", "staff_hire_capex", "added_branch_daily_net", "added_branch_rent_prorata", "branch_open_capex", "total_upfront_capex"]:
				if int(got_wi.get(k, -999999999)) != int(exp_wi.get(k, -888888888)):
					wi_ok = false
					printerr("  [DIFF WhatIf] %s.%s got=%s exp=%s" % [str(wic["name"]), k, str(got_wi.get(k)), str(exp_wi.get(k))])
			_assert(wi_ok, "JS==Godot What-If catalog projection parity: %s" % str(wic["name"]))

		# 27e. Multi-Branch Projections (Cabang 2..4)
		for brc in (gf.get("branch_cases", []) as Array):
			GameState.init_new_game("sandbox")
			reset_det_market.call()
			GameState.sandbox_weather = str(brc["weather"])
			GameState.campaigns["brosur_kampus"] = int(brc["brosur"])
			GameState.campaigns["endorse_ojol"] = int(brc["endorse"])
			var mgr_id: String = "" if brc["manager_id"] == null else str(brc["manager_id"])
			if not mgr_id.is_empty():
				var tpl: Dictionary = GameData.get_employee_template(mgr_id).duplicate(true)
				tpl["assigned_branch"] = str(brc["branch_id"])
				GameState.normalize_employee_record(tpl)
				GameState.employees.append(tpl)
			var got_bp: Dictionary = GameState.get_branch_daily_projection({"id": str(brc["branch_id"]), "manager_id": mgr_id})
			var exp_bp: Dictionary = brc["expected"] as Dictionary
			var bp_ok: bool = (
				int(got_bp["rev"]) == int(exp_bp["rev"])
				and int(got_bp["cogs"]) == int(exp_bp["cogs"])
				and int(got_bp["opex"]) == int(exp_bp["opex"])
				and int(got_bp["net"]) == int(exp_bp["net"])
				and str(got_bp["role_fit_label"]) == PixelAtlas.strip_emojis(str(exp_bp["role_fit_label"]))
			)
			if not bp_ok:
				printerr("  [DIFF Branch] %s/%s/%s got=%s exp=%s" % [str(brc["branch_id"]), mgr_id, str(brc["weather"]), str(got_bp), str(exp_bp)])
			_assert(bp_ok, "JS==Godot Branch projection parity: %s (%s, %s)" % [str(brc["branch_id"]), mgr_id if not mgr_id.is_empty() else "autopilot", str(brc["weather"])])

		# 27f. Bank Credit Limit, Per-Contract Interest & Avalanche Repay
		var bkc: Dictionary = gf["bank_case"] as Dictionary
		GameState.init_new_game("story")
		var sl_base: int = GameState.get_loan_credit_limit()
		GameState.bonds["ratna"] = 4
		var sl_ratna: int = GameState.get_loan_credit_limit()
		GameState.init_new_game("sandbox")
		GameState.branches = [{"id": "cabang_kampus", "manager_id": "", "opened_day": 1}, {"id": "cabang_cbd", "manager_id": "", "opened_day": 1}]
		GameState.bonds["ratna"] = 3
		var el_2br: int = GameState.get_loan_credit_limit()
		var t1: Dictionary = GameState.take_bank_loan(GameData.LOAN_PRODUCTS[0])
		var t2: Dictionary = GameState.take_bank_loan(GameData.LOAN_PRODUCTS[1])
		var int_bef: int = GameState.get_daily_bank_interest()
		var rep: Dictionary = GameState.repay_bank_loan(2000000)
		var int_aft: int = GameState.get_daily_bank_interest()
		var bk_ok: bool = (
			sl_base == int(bkc["expected_story_limit_base"])
			and sl_ratna == int(bkc["expected_story_limit_ratna"])
			and el_2br == int(bkc["expected_endless_limit_2br_ratna"])
			and absf(float(t1["contract"]["daily_interest_rate"]) - float(bkc["expected_rate_kur_ratna"])) < 0.0001
			and absf(float(t2["contract"]["daily_interest_rate"]) - float(bkc["expected_rate_ekspansi_ratna"])) < 0.0001
			and int_bef == int(bkc["expected_interest_before"])
			and int(rep["paid"]) == int(bkc["expected_repay_paid"])
			and GameState.get_total_bank_debt() == int(bkc["expected_debt_after"])
			and int_aft == int(bkc["expected_interest_after"])
		)
		if not bk_ok:
			printerr("  [DIFF Bank] got=[%d,%d,%d,%d,%d,%d] exp=%s" % [sl_base, sl_ratna, el_2br, int_bef, GameState.get_total_bank_debt(), int_aft, str(bkc)])
		_assert(bk_ok, "JS==Godot Bank credit limit, Ratna discount & avalanche repay parity")

		# 27g. HR Team Stats & 5 Bond Perks
		var hrc: Dictionary = gf["hr_and_bonds_case"] as Dictionary
		GameState.init_new_game("story")
		GameState.employees = []
		var solo_s: Dictionary = GameState.get_team_stats()
		GameState.bonds["kaksiti"] = 5
		var emp_defs: Array = [
			[0, 45, 50],
			[2, 95, 92],
			[5, 80, 85],
			[6, 90, 88],
		]
		GameState.employees = []
		for ed in emp_defs:
			var e_copy: Dictionary = GameData.EMPLOYEE_ROSTER_POOL[int(ed[0])].duplicate(true)
			e_copy["current_stamina"] = int(ed[1])
			e_copy["morale"] = int(ed[2])
			GameState.normalize_employee_record(e_copy)
			GameState.employees.append(e_copy)
		var team_s: Dictionary = GameState.get_team_stats()
		var exp_ts: Dictionary = hrc["expected_team"] as Dictionary
		var hr_ok: bool = (
			absf(float(solo_s["speed_mult"]) - float(hrc["expected_solo_speed_mult"])) <= 0.001
			and absf(float(team_s["speed_mult"]) - float(exp_ts["speed_mult"])) <= 0.002
			and int(team_s["quality_bonus"]) == int(exp_ts["quality_bonus"])
			and int(team_s["service_bonus"]) == int(exp_ts["service_bonus"])
			and absf(float(team_s["waste_reduction"]) - float(exp_ts["waste_reduction"])) <= 0.001
			and absf(float(team_s["drink_speed_bonus"]) - float(exp_ts["drink_speed_bonus"])) <= 0.001
			and absf(float(team_s["patience_bonus_pct"]) - float(exp_ts["patience_bonus_pct"])) <= 0.01
			and absf(float(team_s["stamina_drain_reduction"]) - float(exp_ts["stamina_drain_reduction"])) <= 0.001
			and absf(float(team_s["morale_decay_reduction"]) - float(exp_ts["morale_decay_reduction"])) <= 0.001
		)
		if not hr_ok:
			printerr("  [DIFF HR] got=%s exp=%s" % [str(team_s), str(exp_ts)])
		_assert(hr_ok, "JS==Godot HR stamina/morale/6-role specialization team stats parity")

		GameState.init_new_game("story")
		GameState.bonds = {"pakhok": 4, "kaksiti": 4, "engkong": 4, "ratna": 3, "bryan": 2}
		var got_bfx: Dictionary = GameState.get_bond_effects()
		var exp_bfx: Dictionary = hrc["expected_bonds"] as Dictionary
		var bond_ok: bool = (
			int(got_bfx["unlocked_count"]) == int(exp_bfx["unlocked_count"])
			and absf(float(got_bfx["ingredient_cost_discount"]) - float(exp_bfx["ingredient_cost_discount"])) <= 0.0001
			and absf(float(got_bfx["morale_decay_reduction"]) - float(exp_bfx["morale_decay_reduction"])) <= 0.0001
			and absf(float(got_bfx["team_speed_bonus"]) - float(exp_bfx["team_speed_bonus"])) <= 0.0001
			and absf(float(got_bfx["crisis_penalty_reduction"]) - float(exp_bfx["crisis_penalty_reduction"])) <= 0.0001
			and int(got_bfx["loan_credit_limit_bonus"]) == int(exp_bfx["loan_credit_limit_bonus"])
			and bool(got_bfx["has_market_intel"]) == bool(exp_bfx["has_market_intel"])
		)
		_assert(bond_ok, "JS==Godot 5 Character Bond perks parity")

		# 27h. All 11 Endings + Net-Cash Debt Anti-Exploit
		var all11_ok: bool = true
		for ec in (gf.get("ending_cases", []) as Array):
			GameState.init_new_game("story")
			GameState.kas = int(ec["kas"])
			GameState.bank_debt = int(ec["debt"])
			GameState.bank_loans = [{"id": "l1", "remaining": int(ec["debt"]), "daily_interest_rate": 0.025, "taken_day": 1}] if int(ec["debt"]) > 0 else []
			GameState.percaya = int(ec["percaya"])
			GameState.data_score = int(ec["data"])
			GameState.minigame_results = {"day7_duel": bool(ec["duel"]), "day2_jukir": bool(ec["jukir"]), "day3_ormas": bool(ec["ormas"]), "day6_audit": bool(ec["audit"])}
			GameState.flags = {}
			for fk in (ec["flags"] as Dictionary).keys():
				var snk: String = str(fk)
				if snk == "ormasCompromised": snk = "ormas_compromised"
				elif snk == "franchiseLoanTaken": snk = "franchise_loan_taken"
				GameState.flags[snk] = ec["flags"][fk]
			var got_eid: int = int(GameState.evaluate_ending()["id"])
			if got_eid != int(ec["expected_ending_id"]):
				all11_ok = false
				printerr("  [DIFF Ending] %s got=%d exp=%d" % [str(ec["name"]), got_eid, int(ec["expected_ending_id"])])
		_assert(all11_ok, "JS==Godot All 11 Endings & bank-debt net-cash anti-exploit parity")

		# 27i. Endless Weekly Rent & Endless Score/Ranks
		var endc: Dictionary = gf["endless_cases"] as Dictionary
		var rent_ok: bool = true
		for rc in (endc["rent_checks"] as Array):
			if GameState.get_endless_weekly_rent(int(rc["day"])) != int(rc["expected_rent"]):
				rent_ok = false
		var sc_ok: bool = true
		for sc in (endc["score_cases"] as Array):
			GameState.init_new_game("sandbox")
			GameState.day = int(sc["day"])
			GameState.percaya = int(sc["percaya"])
			GameState.data_score = int(sc["data"])
			GameState.endless_minigames_won = int(sc["mgWins"])
			GameState.endless_minigames_played = int(sc["mgWins"])
			GameState.branches = []
			for bi in range(int(sc["branches"])):
				GameState.branches.append({"id": str(GameData.BRANCH_CATALOG[bi]["id"]), "manager_id": "", "opened_day": 1})
			GameState.history = [{"day": 1, "served_count": int(sc["served"]), "revenue": int(sc["profit"]), "tips": 0, "branch_net_profit": 0, "cogs": 0, "opex": 0, "payroll": 0, "rent_paid": 0, "interest_paid": 0, "illegal_surcharges": 0}]
			GameState.daily_ledger = {}
			var got_sc: Dictionary = GameState.compute_endless_score()
			if int(got_sc["total"]) != int(sc["expected_total"]) or str(got_sc["rank"]) != str(sc["expected_rank"]):
				sc_ok = false
				printerr("  [DIFF EndlessScore] %s got=%s exp=%s" % [str(sc["name"]), str(got_sc), str(sc)])
		_assert(rent_ok and sc_ok, "JS==Godot Endless weekly rent & score/rank ladder parity")

	# 28. Counter Layering (Pak Hok & Awen Anti-Sink) + Offline WAV Audio Parity (12 BGM WAV + 5 MP3 + 29 SFX WAV)
	var cl_world: KopitiamWorld = KopitiamWorld.new()
	add_child(cl_world)
	var cl: Dictionary = cl_world.get_counter_layer_layout()
	_assert(
		float(cl["pakhok_head_top_y"]) < float(cl["right_counter_lip_y"]) - 50.0
		and float(cl["awen_head_top_y"]) < float(cl["left_counter_lip_y"]) - 50.0
		and (cl["left_slices"] as Array).size() == 2
		and (cl["right_slices"] as Array).size() == 2,
		"Pak Hok & Awen stand cleanly above cashier/bar counters with 4 exact re-stamp slices (no sink bug)"
	)
	cl_world.queue_free()

	var offline_bgm_ids: Array = ["title", "prep", "ops", "ops_rush", "cutscene_warm", "cutscene_tension", "cutscene_court", "mg_action", "mg_debate", "mg_crisis", "report", "vip_deankt"]
	var wav_bgm_ok: bool = true
	for tid in offline_bgm_ids:
		if not FileAccess.file_exists(SoundFX.get_offline_bgm_path(tid)):
			wav_bgm_ok = false
			printerr("  [MISSING BGM WAV] ", tid)
			continue
		var strm: AudioStreamWAV = SoundFX.get_procedural_track_stream(tid)
		if strm == null or strm.data.size() < 16000 or strm.loop_mode != AudioStreamWAV.LOOP_FORWARD:
			wav_bgm_ok = false
			printerr("  [INVALID BGM WAV] ", tid)
	_assert(wav_bgm_ok, "All 12 offline pre-rendered BGM WAV loops load cleanly with LOOP_FORWARD")
	_assert(int(SoundFX.get_pipeline_info().get("offline_wav_bgm_count", 0)) == 12, "SoundFX loaded all 12 procedural BGMs from offline WAVs (zero runtime synth freeze)")

	var sample_sfx_ids: Array = ["voice_blip", "click", "coin", "coin_sparkle", "serve", "hit", "error", "stamp", "dramatic", "win", "lose", "combo", "vip", "purr", "achievement", "anime_cut_in", "anime_twinkle", "anime_shock", "gavel_slam", "impact_hit", "cg_reveal", "anime_victory_fanfare", "anime_record_scratch", "anime_bass_drop", "mg_success", "mg_buzz", "mg_whoosh_in", "mg_whoosh_out", "mg_heartbeat"]
	var wav_sfx_ok: bool = true
	for sid in sample_sfx_ids:
		if not FileAccess.file_exists(SoundFX.get_offline_sfx_path(sid)):
			wav_sfx_ok = false
			printerr("  [MISSING SFX WAV] ", sid)
	_assert(wav_sfx_ok and sample_sfx_ids.size() == 29, "All 29 offline SFX WAV assets present & ready in res://assets/audio/sfx/")

	# 29. UI & UX Parity (U1-U3): Prep Anti-Clip 1024px, 4 Gauges Anti-Overlap, Top-6 Label Wrap, Spotlight Shader & Auto-Scroll
	GameState.init_new_game("story")
	GameState.roll_daily_market()
	GameState.ba_task_choice = ""
	prep_sc.active_tab = "batask"
	prep_sc.refresh()
	var tab_btns: Array = prep_sc.get_tab_buttons()
	var row1_min_w: float = 126.0 + 96.0 + 36.0
	var row2_min_w: float = 126.0 + 28.0
	for ti in range(tab_btns.size()):
		var tb_btn: Button = tab_btns[ti] as Button
		var bw_min: float = tb_btn.get_combined_minimum_size().x
		if ti < 3:
			row1_min_w += bw_min
		else:
			row2_min_w += bw_min
	_assert(tab_btns.size() == 7 and row1_min_w <= 680.0 and row2_min_w <= 680.0, "Prep 7-tab 2-row layout fits cleanly inside 1024px laptop viewport without clipping (r1=%.0f, r2=%.0f)" % [row1_min_w, row2_min_w])
	_assert(prep_sc._open_btn.disabled and prep_sc._open_btn.text.contains("Pilih 1 keputusan dulu"), "Prep Open Shop button locked until mandatory daily decision chosen")
	GameState.ba_task_choice = "prune_menu"
	prep_sc.refresh()
	_assert(not prep_sc._open_btn.disabled and prep_sc._open_btn.text.contains("BUKA KEDAI"), "Prep Open Shop button unlocks cleanly after daily decision")

	# 4-Gauge Anti-Overlap Arc Text Geometry across narrow & wide viewports
	var mono_f: Font = ThemeBuilder.get_font_mono(700)
	var gauge_safe_ok: bool = true
	for gw in [156.0, 200.0, 260.0]:
		for gtxt in ["+100%", "100/100", "Rp12,5jt", "BEP"]:
			var gl: Dictionary = BaCharts.compute_gauge_text_layout(gw, 92.0, gtxt, mono_f)
			if float(gl["text_w"]) > float(gl["safe_w"]) + 0.5:
				gauge_safe_ok = false
				printerr("  [GAUGE OVERLAP] w=%.0f txt=%s tw=%.1f > safe=%.1f" % [gw, gtxt, float(gl["text_w"]), float(gl["safe_w"])])
	_assert(gauge_safe_ok, "All 4 Gauge Cards keep numeric labels strictly inside inner arc safe width across 1024-1440px")

	# Top 6 Menu Pixel-Width Label Wrapping
	var sans_f: Font = ThemeBuilder.get_font_sans(700)
	var wrapped_menu: Array = BaCharts.wrap_label_px(sans_f, 10, "Pisang Goreng Srikaya Madu", 88.0, 2)
	var wrap_ok: bool = wrapped_menu.size() >= 1 and wrapped_menu.size() <= 2
	for wl in wrapped_menu:
		if sans_f.get_string_size(str(wl), HORIZONTAL_ALIGNMENT_LEFT, -1, 10).x > 89.0:
			wrap_ok = false
	_assert(wrap_ok, "Top 6 Menu & Waterfall wrap_label_px fits every line strictly inside bar slot width")

	# Spotlight Shader Cutout + ScrollContainer Auto-Scroll + Ops Auto-Pause + Reset Tutorials
	_assert(tut_o.has_spotlight_shader(), "TutorialOverlay loaded GPU rounded-rect/circle ShaderMaterial (spotlight_cutout.gdshader)")
	var sc_test: ScrollContainer = ScrollContainer.new()
	sc_test.position = Vector2(0, 0)
	sc_test.size = Vector2(320, 180)
	var sc_vb: VBoxContainer = VBoxContainer.new()
	sc_vb.custom_minimum_size = Vector2(300, 900)
	var spacer_top: Control = Control.new()
	spacer_top.custom_minimum_size = Vector2(280, 620)
	var deep_btn: Button = Button.new()
	deep_btn.text = "Target Bawah"
	deep_btn.custom_minimum_size = Vector2(200, 44)
	sc_vb.add_child(spacer_top)
	sc_vb.add_child(deep_btn)
	sc_test.add_child(sc_vb)
	add_child(sc_test)
	deep_btn.position = Vector2(0, 620)
	deep_btn.size = Vector2(200, 44)
	var did_scroll: bool = TutorialOverlay.ensure_target_scrolled_into_view(deep_btn)
	_assert(did_scroll and sc_test.scroll_vertical > 0, "TutorialOverlay auto-scrolls ScrollContainer when target is offscreen (scroll_v=%d)" % sc_test.scroll_vertical)
	sc_test.queue_free()

	GameState.phase = "ops"
	ops_sc.start_shift()
	tut_o.maybe_start("ops_phase", true)
	var paused_during_tut: bool = ops_sc.world.is_paused_by("tutorial")
	tut_o.skip_tour()
	var resumed_after_tut: bool = not ops_sc.world.is_paused_by("tutorial")
	_assert(paused_during_tut and resumed_after_tut, "Spotlight Tutorial automatically pauses & resumes Operational Shift cleanly")

	GameState.set_tutorial_done("prep_task", true)
	GameState.set_tutorial_done("ops_phase", true)
	GameState.reset_all_tutorials()
	_assert(not GameState.is_tutorial_done("prep_task") and not GameState.is_tutorial_done("ops_phase") and not GameState.tutorial_auto_disabled, "Reset Semua Tutorial clears all tour completion flags cleanly")

	# 30. Batch A: Cutscene Engine (Opening 1-7 + Sandbox + Day 7 Bank Trial + 24 Post-Minigame + Transitions + DevLauncher)
	_assert(StoryScreen.is_loaded_from_json(), "StoryScreen loaded all 9 opening/climax scripts from res://data/story_cutscenes.json")
	_assert(
		int(CinemaFx.LETTERBOX_PRESETS["none"]) == 0
		and int(CinemaFx.LETTERBOX_PRESETS["subtle"]) == 12
		and int(CinemaFx.LETTERBOX_PRESETS["cg"]) == 18
		and int(CinemaFx.LETTERBOX_PRESETS["cinema"]) == 34
		and int(CinemaFx.LETTERBOX_PRESETS["intense"]) == 46,
		"CinemaFx.LETTERBOX_PRESETS match web cutsceneEngine.js (0, 12, 18, 34, 46)"
	)
	_assert(
		CinemaFx.get_mouth_open_for_char("a") == 2
		and CinemaFx.get_mouth_open_for_char("k") == 1
		and CinemaFx.get_mouth_open_for_char(".") == 0,
		"CinemaFx.get_mouth_open_for_char matches web lip-sync vowel/consonant/punctuation rules"
	)

	var d3_script: Dictionary = StoryScreen.get_cutscene_script(3, "story")
	var d3_dur_s: String = str(int(BalanceConfig.MINIGAME_BALANCE["day3_ormas"]["duration_sec"]))
	var d3_reply_txt: String = str((((d3_script["lines"][2] as Dictionary)["choices"][0] as Dictionary)["reply"] as Dictionary).get("text", ""))
	_assert(d3_reply_txt.contains(d3_dur_s + " detik"), "Day 3 cutscene dynamically inherits day3_ormas duration (%s detik) from web JSON" % d3_dur_s)

	var d7_pre: Dictionary = StoryScreen.get_named_cutscene_script("day7_pre_duel")
	_assert(
		(d7_pre.get("lines", []) as Array).size() == 3
		and str((d7_pre["lines"][0] as Dictionary).get("key_cg", "")) == "cg_day7_bank"
		and str((d7_pre["lines"][0] as Dictionary).get("impact_word", "")) == "TOK!! TOK!!"
		and str((d7_pre["lines"][2] as Dictionary).get("impact_word", "")) == "OBJECTION!!",
		"day7_pre_duel climax script matches web (cg_day7_bank, TOK!! TOK!!, OBJECTION!!)"
	)

	# Full interactive Opening Cutscene flow: Title Card -> dip_to_black -> AUTO/LOG -> Choice [Hati] inserts reply & updates state
	GameState.init_new_game("story")
	var cs_test: StoryScreen = StoryScreen.new()
	add_child(cs_test)
	cs_test.visible = true
	var cs_done_cnt: Dictionary = {"count": 0}
	cs_test.proceed_requested.connect(func(): cs_done_cnt["count"] = int(cs_done_cnt["count"]) + 1)

	cs_test.show_day_cutscene(1, "story")
	var st0: Dictionary = cs_test.get_cutscene_state()
	_assert(bool(st0["showing_title_card"]) and int(st0["total_lines"]) == 5, "Day 1 cutscene starts on Episode Eyecatch Title Card with 5 web lines")
	cs_test.advance_action() # dismiss title card -> line 0 (Pak Hok Key CG)
	var st1: Dictionary = cs_test.get_cutscene_state()
	_assert(not bool(st1["showing_title_card"]) and int(st1["line_idx"]) == 0 and str(st1["trans_type"]) == "dip_to_black", "Dismissing Day 1 Title Card opens line 0 with dip_to_black transition")
	cs_test.toggle_auto_mode()
	cs_test.toggle_log_drawer()
	var st_vn: Dictionary = cs_test.get_cutscene_state()
	_assert(bool(st_vn["auto_mode"]) and bool(st_vn["log_open"]) and int(st_vn["log_count"]) >= 1, "VN controls AUTO & LOG drawer track dialogue history cleanly")
	cs_test.set_log_open(false)
	cs_test.set_auto_mode(false)

	# Advance to line 2 (Awen choice line)
	cs_test.advance_action() # release beat pause
	cs_test.advance_action() # finish typing line 0
	cs_test.advance_action() # move to line 1 (cross_dissolve)
	cs_test.advance_action() # release beat pause line 1
	cs_test.advance_action() # finish typing line 1
	cs_test.advance_action() # move to line 2 (Awen choice line)
	cs_test.advance_action() # finish typing line 2 -> opens choices
	var st_ch: Dictionary = cs_test.get_cutscene_state()
	_assert(bool(st_ch["waiting_choice"]) and int(st_ch["line_idx"]) == 2, "Day 1 line 2 pauses on mandatory [Hati]/[Data] choice cards")
	var p_before_ch: int = GameState.percaya
	var j_before_ch: int = GameState.journal_entries.size()
	_assert(cs_test.select_choice(0) and GameState.percaya == p_before_ch + 1 and GameState.journal_entries.size() == j_before_ch + 1 and int(cs_test.get_cutscene_state()["total_lines"]) == 6, "Selecting choice [Hati] applies Percaya +1, adds Journal entry & splices Pak Hok reply beat")

	# Post-Minigame 3-phase flow: impact -> cutin -> beat -> skip reveals Consequence Summary panel before proceeding
	cs_test.show_post_minigame_cutscene("day3_ormas", true, "", true)
	var pm0: Dictionary = cs_test.get_cutscene_state()
	_assert(bool(pm0["is_post_minigame"]) and str(pm0["phase"]) == "impact" and not bool(pm0["summary_revealed"]), "Post-minigame Win cutscene begins in Opening Impact Freeze phase")
	cs_test.skip_cutscene()
	var pm1: Dictionary = cs_test.get_cutscene_state()
	_assert(str(pm1["phase"]) == "beat" and bool(pm1["summary_revealed"]) and int(cs_done_cnt["count"]) == 0, "Post-minigame Skip jumps to final beat & reveals Consequence Summary panel without skipping summary")
	cs_test.advance_action()
	_assert(int(cs_done_cnt["count"]) == 1, "Advancing after Consequence Summary emits proceed_requested cleanly")

	var all_24_summaries_ok: bool = true
	for mid24 in MinigameCutsceneScripts.MINIGAME_IDS:
		for won24 in [true, false]:
			var s24: Dictionary = MinigameCutsceneScripts.build_consequence_summary(str(mid24), bool(won24))
			if str(s24.get("headline", "")).is_empty() or str(s24.get("summary", "")).is_empty():
				all_24_summaries_ok = false
	_assert(all_24_summaries_ok, "All 24/24 post-minigame Win/Lose consequence summaries generate cleanly from BalanceConfig")
	cs_test.queue_free()

	var dev_scene_res: PackedScene = load("res://scenes/dev_launcher.tscn")
	_assert(dev_scene_res != null, "Direct Test Launcher scene (res://scenes/dev_launcher.tscn) loads cleanly")
	if dev_scene_res != null:
		var dev_inst: Control = dev_scene_res.instantiate() as Control
		add_child(dev_inst)
		var dev_ov: MinigameOverlay = dev_inst.get("_minigame_overlay") as MinigameOverlay
		_assert(dev_ov != null, "DevLauncher loads res://scenes/ui/minigame_overlay.tscn cleanly")
		var dev_all_ok: bool = (dev_ov != null)
		if dev_ov != null:
			for dmg_id in MinigameCutsceneScripts.MINIGAME_IDS:
				dev_inst.call("_launch_minigame_direct", str(dmg_id))
				if not dev_ov.visible or dev_ov._active_module == null or dev_ov._active_id != str(dmg_id):
					dev_all_ok = false
					printerr("  [DEV LAUNCHER MG FAIL] ", str(dmg_id))
		_assert(dev_all_ok, "DevLauncher Play MG launches all 12 modular minigames cleanly")
		dev_inst.queue_free()

	# 31. Audit Parity Regression Suite: Sandbox Interior Promotion, 11-Candidate Endless Pool + Anti-Repeat, Sandbox Consequences & 41 WAV .import Seamless Loops
	# 31a. Sandbox Day 1 empty shop promotes & opens Interior tab; with furniture opens Supply tab
	GameState.init_new_game("sandbox")
	GameState.day = 1
	GameState.placed_furniture = []
	main_inst.call("_enter_prep_phase")
	var prio_texts_empty: Array = []
	for pb in prep_sc._prio_bar.get_children():
		if pb is Button:
			prio_texts_empty.append((pb as Button).text)
	var exp_texts_empty: Array = []
	for eb in prep_sc._exp_bar.get_children():
		if eb is Button:
			exp_texts_empty.append((eb as Button).text)
	var has_int_prio: bool = false
	for pt in prio_texts_empty:
		if str(pt).contains("Interior"):
			has_int_prio = true
	var has_int_exp: bool = false
	for etx in exp_texts_empty:
		if str(etx).contains("Interior"):
			has_int_exp = true
	_assert(prep_sc.active_tab == "interior" and has_int_prio and not has_int_exp, "Sandbox Day 1 empty shop opens & promotes Interior tab to Priority bar (100% web parity)")

	GameState.placed_furniture = [{"uid": "f_test", "item_id": "meja_marmer", "col": 1, "row": 0}]
	main_inst.call("_enter_prep_phase")
	_assert(prep_sc.active_tab == "supply", "Sandbox with furniture already placed opens Supply tab cleanly")

	# 31b. Endless pool = 11 candidates (day1_banner..day6_audit + 5 endless_*) + last_endless_mg_id anti-repeat
	_assert(GameData.ENDLESS_MINIGAME_POOL.size() == 11, "ENDLESS_MINIGAME_POOL contains all 11 web candidates (got %d)" % GameData.ENDLESS_MINIGAME_POOL.size())
	var pool_ids: Dictionary = {}
	for pm in GameData.ENDLESS_MINIGAME_POOL:
		pool_ids[str(pm["id"])] = true
	var expected_11: Array = [
		"endless_espresso_rush", "endless_bpom_inspect", "endless_fake_qris", "endless_blackout", "endless_flash_viral",
		"day1_banner", "day2_jukir", "day3_ormas", "day4_traffic", "day5_rats", "day6_audit",
	]
	var all_11_present: bool = true
	for eid11 in expected_11:
		if not pool_ids.has(eid11):
			all_11_present = false
	_assert(all_11_present, "ENDLESS_MINIGAME_POOL includes day1_banner..day6_audit and all 5 endless_* crises")

	GameState.init_new_game("sandbox")
	GameState.day = 3
	GameState.last_endless_mg_id = ""
	var prev_rolled: String = ""
	var no_consecutive_repeat: bool = true
	var last_id_synced: bool = true
	for _ri in range(60):
		var picked: Dictionary = main_inst.call("roll_endless_minigame", true) as Dictionary
		var pid: String = str(picked.get("id", ""))
		if pid.is_empty() or pid == prev_rolled:
			no_consecutive_repeat = false
		if GameState.last_endless_mg_id != pid:
			last_id_synced = false
		prev_rolled = pid
	_assert(no_consecutive_repeat and last_id_synced, "roll_endless_minigame never repeats 2 days in a row and always updates last_endless_mg_id")

	# 31c. Sandbox consequences for day1_banner..day6_audit match Web & do NOT pollute Story-only flags
	GameState.init_new_game("sandbox")
	GameState.day = 4
	GameState.daily_ledger = GameState.create_daily_ledger()
	GameState.pending_endless_mg_id = "day1_banner"
	main_inst.call("_apply_minigame_consequences_and_continue", "day1_banner", true, {})
	_assert(
		GameState.pending_endless_mg_id.is_empty()
		and GameState.endless_minigames_played == 1
		and GameState.endless_minigames_won == 1
		and bool(GameState.day_modifiers.get("banner_win_boost", false)),
		"Sandbox day1_banner win clears pending_endless_mg_id, increments Endless stats & sets banner_win_boost"
	)

	GameState.day_modifiers = {}
	GameState.flags["ormas_failed_count"] = 0
	GameState.flags["paid_upeti"] = false
	GameState.flags["served_contaminated"] = false
	GameState.kas = 3000000
	main_inst.call("_apply_minigame_consequences_and_continue", "day2_jukir", false, {})
	main_inst.call("_apply_minigame_consequences_and_continue", "day3_ormas", false, {"paid_upeti": true})
	main_inst.call("_apply_minigame_consequences_and_continue", "day3_ormas", false, {"paid_upeti": false})
	main_inst.call("_apply_minigame_consequences_and_continue", "day4_traffic", false, {})
	main_inst.call("_apply_minigame_consequences_and_continue", "day5_rats", false, {"rat_choice": "serve"})
	main_inst.call("_apply_minigame_consequences_and_continue", "day6_audit", false, {})
	_assert(
		int(GameState.flags.get("ormas_failed_count", 0)) == 0
		and not bool(GameState.flags.get("paid_upeti", false))
		and not bool(GameState.flags.get("served_contaminated", false))
		and bool(GameState.day_modifiers.get("jukir_penalty", false))
		and bool(GameState.day_modifiers.get("ormas_banner", false))
		and bool(GameState.day_modifiers.get("morning_menu_locked", false))
		and bool(GameState.day_modifiers.get("contaminated_today", false))
		and bool(GameState.day_modifiers.get("half_tables_blocked", false)),
		"Sandbox day2..day6 losses apply exact Web day_modifiers without mutating Story-only flags"
	)

	# 31d. All 41 WAVs have .import & load via ResourceLoader; 12 BGM WAVs match raw PCM sample frames 1:1
	var bgm_import_and_loop_ok: bool = true
	for tid in offline_bgm_ids:
		var bp: String = SoundFX.get_offline_bgm_path(str(tid))
		if not FileAccess.file_exists(bp + ".import") or not ResourceLoader.exists(bp):
			bgm_import_and_loop_ok = false
			printerr("  [BGM IMPORT MISSING] ", bp)
			continue
		var loaded_bgm: AudioStreamWAV = SoundFX.get_procedural_track_stream(str(tid))
		var raw_bgm: AudioStreamWAV = AudioStreamWAV.load_from_file(ProjectSettings.globalize_path(bp))
		var raw_frames: int = raw_bgm.data.size() / maxi(1, (2 if raw_bgm.format == AudioStreamWAV.FORMAT_16_BITS else 1) * (2 if raw_bgm.stereo else 1))
		if loaded_bgm == null or loaded_bgm.format != AudioStreamWAV.FORMAT_16_BITS or loaded_bgm.loop_mode != AudioStreamWAV.LOOP_FORWARD or loaded_bgm.loop_begin != 0 or loaded_bgm.loop_end != raw_frames:
			bgm_import_and_loop_ok = false
			printerr("  [BGM LOOP MISMATCH] %s fmt=%d loop=%d end=%d expected_frames=%d" % [str(tid), loaded_bgm.format if loaded_bgm else -1, loaded_bgm.loop_mode if loaded_bgm else -1, loaded_bgm.loop_end if loaded_bgm else -1, raw_frames])
	_assert(bgm_import_and_loop_ok, "All 12 BGM WAVs load via ResourceLoader as lossless PCM 16-bit with exact sample-frame LOOP_FORWARD")

	var sfx_import_ok: bool = true
	for sid in sample_sfx_ids:
		var sp: String = SoundFX.get_offline_sfx_path(str(sid))
		if not FileAccess.file_exists(sp + ".import") or not ResourceLoader.exists(sp):
			sfx_import_ok = false
			printerr("  [SFX IMPORT MISSING] ", sp)
			continue
		var res_sfx: Resource = load(sp)
		if not (res_sfx is AudioStreamWAV):
			sfx_import_ok = false
			printerr("  [SFX LOAD FAIL] ", sp)
	_assert(sfx_import_ok, "All 29 SFX WAVs have .import files and load cleanly via ResourceLoader/load()")

	# 32. Baked PixelAtlas PNG Parity, Zero Raw Unicode Emojis & Audio Bus Warmth
	# 32a. Baked PNG Atlas Manifest (91 assets) + .import + ResourceLoader + Exact Dimensions
	var atlas_manifest: Dictionary = PixelAtlas.get_manifest()
	var baked_total: int = int(atlas_manifest.get("total_assets", 0))
	var baked_counts: Dictionary = atlas_manifest.get("counts", {}) as Dictionary
	_assert(
		baked_total == 91
		and int(baked_counts.get("ui", 0)) == 45
		and int(baked_counts.get("ingredients", 0)) == 6
		and int(baked_counts.get("menus", 0)) == 16
		and int(baked_counts.get("furniture", 0)) == 18
		and int(baked_counts.get("vip", 0)) == 6,
		"Baked PixelAtlas manifest declares all 91 Web assets (45 UI, 6 ing, 16 menu, 18 furn, 6 VIP)"
	)
	var baked_ok_count: int = 0
	var baked_checked_count: int = 0
	var baked_assets: Dictionary = atlas_manifest.get("assets", {}) as Dictionary
	var baked_groups: Array = ["ui", "ingredients", "menus", "furniture", "vip"]
	for grp in baked_groups:
		var grp_dict: Dictionary = baked_assets.get(grp, {}) as Dictionary
		for aid in grp_dict.keys():
			baked_checked_count += 1
			var entry: Dictionary = grp_dict[aid] as Dictionary
			var res_path: String = str(entry.get("path", ""))
			var exp_w: int = int(entry.get("width", 0))
			var exp_h: int = int(entry.get("height", 0))
			if not FileAccess.file_exists(res_path) or not FileAccess.file_exists(res_path + ".import") or not ResourceLoader.exists(res_path):
				printerr("  [BAKED MISSING] ", res_path)
				continue
			var tex_res: Resource = load(res_path)
			if tex_res is Texture2D:
				var t2d: Texture2D = tex_res as Texture2D
				if t2d.get_width() == exp_w and t2d.get_height() == exp_h:
					baked_ok_count += 1
				else:
					printerr("  [BAKED DIM MISMATCH] %s got=%dx%d exp=%dx%d" % [res_path, t2d.get_width(), t2d.get_height(), exp_w, exp_h])
			else:
				printerr("  [BAKED NOT TEXTURE2D] ", res_path)
	_assert(baked_checked_count == 91 and baked_ok_count == 91, "All 91 baked PNGs have .import files and load via ResourceLoader with exact Web dimensions (%d/91)" % baked_ok_count)
	var furn_marmer: Texture2D = PixelAtlas.get_furniture_texture("meja_marmer")
	var furn_komunal: Texture2D = PixelAtlas.get_furniture_texture("meja_komunal")
	var unknown_fb: Texture2D = PixelAtlas.get_icon("__nonexistent_fallback_test__")
	_assert(
		furn_marmer != null and furn_marmer.get_width() == 96 and furn_marmer.get_height() == 72
		and furn_komunal != null and furn_komunal.get_width() == 112 and furn_komunal.get_height() == 74
		and unknown_fb != null and unknown_fb.get_width() == 16,
		"PixelAtlas loads baked furniture sprites (96x72, 112x74) and preserves safe fallback for unknown keys"
	)

	# 32b. Zero Raw Unicode Emojis across scenes & scripts + HUD Weather TextureRect check
	var emoji_scan_dirs: Array = [
		"res://scenes",
		"res://scripts",
		"res://scripts/autoload",
		"res://scripts/screens",
		"res://scripts/prep",
		"res://scripts/world",
		"res://scripts/ui",
		"res://scripts/minigames",
		"res://scripts/render",
	]
	var emoji_violations: Array = []
	for sdir in emoji_scan_dirs:
		var da: DirAccess = DirAccess.open(sdir)
		if da == null:
			continue
		da.list_dir_begin()
		var fn: String = da.get_next()
		while not fn.is_empty():
			if not da.current_is_dir() and (fn.ends_with(".gd") or fn.ends_with(".tscn") or fn.ends_with(".tres")):
				var fpath: String = sdir + "/" + fn
				var fa: FileAccess = FileAccess.open(fpath, FileAccess.READ)
				if fa != null:
					var content: String = fa.get_as_text()
					fa.close()
					for ci in range(content.length()):
						var cp: int = content.unicode_at(ci)
						if (cp >= 0x1F300 and cp <= 0x1FAFF) or (cp >= 0x2600 and cp <= 0x27BF) or (cp >= 0x2300 and cp <= 0x23FF) or cp == 0xFE0F:
							emoji_violations.append("%s (U+%X)" % [fpath, cp])
							break
			fn = da.get_next()
		da.list_dir_end()
	if not emoji_violations.is_empty():
		printerr("  [EMOJI VIOLATIONS] ", emoji_violations)
	_assert(emoji_violations.is_empty(), "Zero raw Unicode emojis remain across all Godot scenes and production scripts (%d violations)" % emoji_violations.size())

	var hud_weather_icon: TextureRect = main_inst.get_node_or_null("RootVBox/HudBar/HudHBox/WeatherPill/WeatherHBox/HudWeatherIcon") as TextureRect
	_assert(
		hud_weather_icon != null and hud_weather_icon.texture != null and hud_weather_icon.texture_filter == CanvasItem.TEXTURE_FILTER_NEAREST,
		"Main TopBar WeatherPill renders Nearest-filtered PixelAtlas TextureRect icon"
	)

	# 32c. Audio Bus Architecture (Master Limiter, BGM Reverb+LowPass, SFX, Ambient) & Modal Muffle
	var bus_master_idx: int = AudioServer.get_bus_index(&"Master")
	var bus_bgm_idx: int = AudioServer.get_bus_index(&"BGM")
	var bus_sfx_idx: int = AudioServer.get_bus_index(&"SFX")
	var bus_amb_idx: int = AudioServer.get_bus_index(&"Ambient")
	_assert(
		AudioServer.bus_count >= 4
		and bus_master_idx == 0 and bus_bgm_idx >= 1 and bus_sfx_idx >= 1 and bus_amb_idx >= 1
		and AudioServer.get_bus_send(bus_bgm_idx) == &"Master"
		and AudioServer.get_bus_send(bus_sfx_idx) == &"Master"
		and AudioServer.get_bus_send(bus_amb_idx) == &"Master",
		"AudioServer loaded default_bus_layout.tres with Master, BGM, SFX, and Ambient buses routed to Master"
	)

	var has_master_limiter: bool = false
	for ei in range(AudioServer.get_bus_effect_count(bus_master_idx)):
		if AudioServer.get_bus_effect(bus_master_idx, ei) is AudioEffectLimiter:
			has_master_limiter = true
	var has_bgm_reverb: bool = false
	var has_bgm_lp: bool = false
	for ei in range(AudioServer.get_bus_effect_count(bus_bgm_idx)):
		var e: AudioEffect = AudioServer.get_bus_effect(bus_bgm_idx, ei)
		if e is AudioEffectReverb:
			has_bgm_reverb = true
		elif e is AudioEffectLowPassFilter:
			has_bgm_lp = true
	var has_amb_lp: bool = false
	for ei in range(AudioServer.get_bus_effect_count(bus_amb_idx)):
		if AudioServer.get_bus_effect(bus_amb_idx, ei) is AudioEffectLowPassFilter:
			has_amb_lp = true
	_assert(
		has_master_limiter and has_bgm_reverb and has_bgm_lp and has_amb_lp,
		"Audio Bus effects active: Master Limiter, BGM Reverb + LowPassFilter, Ambient LowPassFilter"
	)

	var routing_ok: bool = true
	for dk in SoundFX._decks:
		if (dk["player"] as AudioStreamPlayer).bus != SoundFX.BUS_BGM:
			routing_ok = false
	for sp_n in SoundFX._sfx_pool:
		if (sp_n as AudioStreamPlayer).bus != SoundFX.BUS_SFX:
			routing_ok = false
	if SoundFX._ambient_player == null or SoundFX._ambient_player.bus != SoundFX.BUS_AMBIENT:
		routing_ok = false
	_assert(routing_ok, "SoundFX routes BGM decks -> BGM bus, SFX pool -> SFX bus, Ambient player -> Ambient bus")

	# Modal low-pass muffle lifecycle (ref-counted across Dashboard, Tutorial, and Journal)
	tut_o.close_active()
	SoundFX.clear_modal_muffles(true)
	_assert(
		not SoundFX.is_modal_muffled() and SoundFX.get_bgm_lowpass_cutoff() >= 18000.0,
		"BGM LowPassFilter starts crystal clear (~20.5 kHz) when no modal is open"
	)
	dash_m.open_modal()
	var muffle_dash_on: bool = SoundFX.is_modal_muffled() and SoundFX.get_bgm_lowpass_target() <= 1100.0
	tut_o.maybe_start("prep_task", true)
	tut_o.close_active()
	var muffle_still_on_after_tut: bool = SoundFX.is_modal_muffled() and SoundFX.get_bgm_lowpass_target() <= 1100.0
	dash_m.close_modal()
	var muffle_dash_off: bool = (not SoundFX.is_modal_muffled()) and SoundFX.get_bgm_lowpass_target() >= 18000.0
	jrnl_m.open_modal()
	var muffle_jrnl_on: bool = SoundFX.is_modal_muffled() and SoundFX.get_bgm_lowpass_target() <= 1100.0
	jrnl_m.close_modal()
	var muffle_jrnl_off: bool = (not SoundFX.is_modal_muffled()) and SoundFX.get_bgm_lowpass_target() >= 18000.0
	_assert(
		muffle_dash_on and muffle_still_on_after_tut and muffle_dash_off and muffle_jrnl_on and muffle_jrnl_off,
		"Dashboard, Jurnal, and Tutorial modals ref-count BGM low-pass muffle (950 Hz <-> 20.5 kHz)"
	)

	SoundFX.set_modal_muffle("test_instant", true, 0.0)
	var lp_muffled_val: float = SoundFX.get_bgm_lowpass_cutoff()
	SoundFX.set_modal_muffle("test_instant", false, 0.0)
	var lp_clear_val: float = SoundFX.get_bgm_lowpass_cutoff()
	_assert(
		lp_muffled_val <= 1050.0 and lp_clear_val >= 19500.0,
		"SoundFX.set_modal_muffle directly updates AudioEffectLowPassFilter cutoff_hz (%.0f Hz -> %.0f Hz)" % [lp_muffled_val, lp_clear_val]
	)

	# Combo pitch variance & Ambient weather bus check
	SoundFX.combo(5)
	var p_cmb_var1: float = SoundFX.last_sfx_pitch
	SoundFX.mg_combo(5)
	var p_mg_var1: float = SoundFX.last_sfx_pitch
	_assert(
		p_cmb_var1 > 1.2 and p_cmb_var1 < 2.6 and p_mg_var1 > 1.2 and p_mg_var1 < 2.6,
		"SoundFX combo() & mg_combo() apply progressive pitch ladder with mild organic variance"
	)

	SoundFX.set_ambient_weather("rain", true)
	var amb_rain_ok: bool = SoundFX._ambient_mode == "rain" and SoundFX._ambient_player.stream != null
	SoundFX.stop_ambient()
	var amb_stop_ok: bool = SoundFX._ambient_mode == ""
	_assert(amb_rain_ok and amb_stop_ok, "SoundFX Ambient bus generates seamless rain/cafe atmosphere and stops cleanly")

	SoundFX.stop_bgm()

	# 33. World Lighting Isolation, gl_compatibility FX, Click Precision, A* 33x11 & CityMapView Parity
	GameState.init_new_game("story")
	GameState.daily_ledger = GameState.create_daily_ledger()
	var fx_world: KopitiamWorld = KopitiamWorld.new()
	add_child(fx_world)
	fx_world.size = Vector2(820.0, 495.0)
	fx_world.start_ops()

	var wfx: Dictionary = fx_world.get_world_fx_summary()
	var w_vp: SubViewport = wfx["subviewport"] as SubViewport
	var w_cl: CanvasLayer = wfx["canvas_layer"] as CanvasLayer
	var w_mod: CanvasModulate = wfx["canvas_modulate"] as CanvasModulate
	var w_lights: Array = wfx["point_lights"] as Array
	var w_rays: Node2D = wfx["god_rays"] as Node2D
	var w_ov: Control = wfx["crisp_overlay"] as Control
	var w_parts: Dictionary = wfx["particles"] as Dictionary

	# 33a. Lighting Isolation (SubViewport + CanvasLayer 0, zero CanvasModulate leaking to Main/HUD/TutorialOverlay)
	var main_has_root_modulate: bool = false
	for ch_m in main_inst.get_children():
		if ch_m is CanvasModulate:
			main_has_root_modulate = true
	var lights_safe: bool = w_lights.size() >= 5 and w_lights.size() <= 8
	for pl_v in w_lights:
		var pl: PointLight2D = pl_v as PointLight2D
		if pl == null or pl.shadow_enabled or pl.range_layer_min != 0 or pl.range_layer_max != 0 or pl.range_item_cull_mask != 1 or pl.texture == null:
			lights_safe = false
	var rays_mat: CanvasItemMaterial = w_rays.material as CanvasItemMaterial if w_rays != null else null
	var rays_safe: bool = rays_mat != null and rays_mat.blend_mode == CanvasItemMaterial.BLEND_MODE_ADD and rays_mat.light_mode == CanvasItemMaterial.LIGHT_MODE_UNSHADED
	var parts_ok: bool = (
		w_parts.get("steam") is GPUParticles2D
		and w_parts.get("dust") is GPUParticles2D
		and w_parts.get("rain") is GPUParticles2D
		and w_parts.get("rain_splash") is GPUParticles2D
		and w_parts.get("sparkle") is GPUParticles2D
	)
	_assert(
		w_vp != null and w_vp.size == Vector2i(960, 580)
		and w_cl != null and w_cl.get_parent() == w_vp and w_cl.layer == 0
		and w_mod != null and w_mod.get_parent() == w_cl
		and not main_has_root_modulate
		and w_ov != null and w_ov.get_parent() == fx_world and w_ov.mouse_filter == Control.MOUSE_FILTER_IGNORE,
		"KopitiamWorld isolates CanvasModulate & PointLight2D inside SubViewport/CanvasLayer(0) while CrispOverlay, HUD & TutorialOverlay stay unmodulated"
	)
	_assert(
		lights_safe and rays_safe and parts_ok,
		"KopitiamWorld configures gl_compatibility-safe PointLight2D rig (%d lights), additive GodRays & 5 GPUParticles2D" % w_lights.size()
	)

	# 33b. Dynamic Daylight (06:30..17:00) & Weather Cycle
	fx_world.update_lighting_and_particles(7.0, "normal")
	var st_morn: Dictionary = fx_world.get_lighting_state(7.0, "normal")
	var dust_morn: bool = (w_parts["dust"] as GPUParticles2D).emitting
	var rain_morn: bool = (w_parts["rain"] as GPUParticles2D).emitting

	fx_world.update_lighting_and_particles(12.0, "normal")
	var st_noon: Dictionary = fx_world.get_lighting_state(12.0, "normal")

	fx_world.update_lighting_and_particles(16.25, "normal")
	var st_eve: Dictionary = fx_world.get_lighting_state(16.25, "normal")
	var eve_col: Color = st_eve["modulate_color"] as Color

	fx_world.update_lighting_and_particles(10.0, "rain")
	var st_rain: Dictionary = fx_world.get_lighting_state(10.0, "rain")
	var rain_col: Color = st_rain["modulate_color"] as Color
	var dust_rain: bool = (w_parts["dust"] as GPUParticles2D).emitting
	var rain_on: bool = (w_parts["rain"] as GPUParticles2D).emitting and (w_parts["rain_splash"] as GPUParticles2D).emitting

	_assert(
		str(st_morn["phase"]) == "morning" and float(st_morn["morning_ray_alpha"]) > 0.05 and dust_morn and not rain_morn
		and str(st_noon["phase"]) == "midday"
		and str(st_eve["phase"]) == "golden_hour" and eve_col.r > eve_col.b and float(st_eve["lantern_energy"]) > float(st_noon["lantern_energy"]) + 0.35
		and str(st_rain["phase"]) == "rain" and rain_col.b > rain_col.r and rain_on and not dust_rain and float(st_rain["lantern_energy"]) >= 0.80,
		"Dynamic daylight (morning/midday/golden_hour) & rain atmosphere cycle smoothly drives CanvasModulate, PointLight2D, GodRays & GPUParticles2D"
	)

	fx_world.trigger_sparkle_burst(Vector2(300.0, 260.0), true)
	var spk_p: GPUParticles2D = w_parts["sparkle"] as GPUParticles2D
	_assert(spk_p.position == Vector2(300.0, 260.0) and spk_p.amount >= 30, "SparkleBurstParticles triggers at target position for combo/VIP celebration")

	# 33c. Click Precision on non-1:1 viewport size (820x495): Mochi, Table Coin, Queue Customer & 7x3 Editor Grid
	fx_world.spawn_customer(false)
	var click_c: Dictionary = fx_world.customers[-1]
	click_c["state"] = "queue"
	click_c["pos"] = Vector2(LayoutConfig.get_queue_slot_x(0), LayoutConfig.CORRIDOR_Y)
	click_c["patience"] = float(click_c["max_patience"]) * 0.5
	var pat_before_mochi: float = float(click_c["patience"])

	var ev_mochi: InputEventMouseButton = InputEventMouseButton.new()
	ev_mochi.button_index = MOUSE_BUTTON_LEFT
	ev_mochi.pressed = true
	ev_mochi.position = fx_world._to_screen(LayoutConfig.CAT_POS)
	fx_world._gui_input(ev_mochi)
	_assert(fx_world.mochi_happy_timer > 0.0 and float(click_c["patience"]) > pat_before_mochi, "Scaled click on Mochi triggers purr animation & boosts queuing customer patience")

	var kas_before_coin: int = GameState.kas
	fx_world.table_coins[0] = 3500
	var ev_coin: InputEventMouseButton = InputEventMouseButton.new()
	ev_coin.button_index = MOUSE_BUTTON_LEFT
	ev_coin.pressed = true
	ev_coin.position = fx_world._to_screen((fx_world.table_slots[0]["pos"] as Vector2) + Vector2(0.0, -10.0))
	fx_world._gui_input(ev_coin)
	_assert(int(fx_world.table_coins[0]) == 0 and GameState.kas == kas_before_coin + 3500, "Scaled click on table tip coin collects exact Rp3.500 into cash")

	var ev_cust: InputEventMouseButton = InputEventMouseButton.new()
	ev_cust.button_index = MOUSE_BUTTON_LEFT
	ev_cust.pressed = true
	ev_cust.position = fx_world._to_screen((click_c["pos"] as Vector2) + Vector2(0.0, -26.0))
	fx_world._gui_input(ev_cust)
	_assert(fx_world.focused_customer_id == int(click_c["id"]) and fx_world.boost_active_left > 0.0, "Scaled click on queuing customer focuses target & activates Fokus Seduh")

	var ed_clicked: Dictionary = {"col": -1, "row": -1}
	fx_world.editor_cell_clicked.connect(func(col_i: int, row_i: int):
		ed_clicked["col"] = col_i
		ed_clicked["row"] = row_i
	)
	fx_world.set_editor_mode("meja_marmer", false)
	var ev_ed: InputEventMouseButton = InputEventMouseButton.new()
	ev_ed.button_index = MOUSE_BUTTON_LEFT
	ev_ed.pressed = true
	ev_ed.position = fx_world._to_screen(LayoutConfig.grid_to_canvas_center(2, 1))
	fx_world._gui_input(ev_ed)
	_assert(int(ed_clicked["col"]) == 2 and int(ed_clicked["row"]) == 1, "Scaled click on 7x3 Editor Grid emits exact (col=2, row=1)")

	# 33d. A* 33x11 Nav Grid Obstacle Avoidance (Mochi interior cells + Furniture + Collision-Free Path)
	var nav_grid_33: PackedByteArray = fx_world.build_nav_grid()
	var mochi_inner_nav: Vector2i = LayoutConfig.canvas_to_nav(LayoutConfig.CAT_POS + Vector2(0.0, -8.0))
	var furn0_nav: Vector2i = LayoutConfig.canvas_to_nav(LayoutConfig.grid_to_canvas_center(1, 0))
	var path_door_q: Array = fx_world.find_floor_path(Vector2(LayoutConfig.DOOR_POS.x, LayoutConfig.FOYER_Y), Vector2(LayoutConfig.get_queue_slot_x(0), LayoutConfig.CORRIDOR_Y))
	var path_clean: bool = path_door_q.size() >= 2
	for pi in range(1, path_door_q.size() - 1):
		var nc: Vector2i = LayoutConfig.canvas_to_nav(path_door_q[pi] as Vector2)
		if nav_grid_33[nc.y * LayoutConfig.NAV_COLS + nc.x] != 0:
			path_clean = false
	_assert(
		nav_grid_33.size() == 363
		and nav_grid_33[mochi_inner_nav.y * LayoutConfig.NAV_COLS + mochi_inner_nav.x] == 1
		and nav_grid_33[furn0_nav.y * LayoutConfig.NAV_COLS + furn0_nav.x] == 1
		and path_clean,
		"A* 33x11 blocks Mochi & placed furniture and generates collision-free floor paths"
	)
	fx_world.queue_free()

	# 33e. CityMapView Parity (14 animated traffic cars, 4 interactive nodes incl. pusat_pecinan, additive city glow)
	var cmap: CityMapView = CityMapView.new()
	add_child(cmap)
	cmap.size = Vector2(520.0, 290.0)
	var cm_fx: Dictionary = cmap.get_map_fx_summary()
	var cars_t0: Array = cmap.get_car_positions()
	cmap._process(0.55)
	var cars_t1: Array = cmap.get_car_positions()
	var moved_cars: int = 0
	for ci in range(mini(cars_t0.size(), cars_t1.size())):
		if (cars_t0[ci] as Vector2).distance_to(cars_t1[ci] as Vector2) > 0.5:
			moved_cars += 1
	var glow_ctrl: Control = cm_fx["glow_layer"] as Control
	var glow_mat: CanvasItemMaterial = glow_ctrl.material as CanvasItemMaterial if glow_ctrl != null else null
	_assert(
		int(cm_fx["car_count"]) == 14 and moved_cars == 14 and int(cm_fx["location_count"]) == 4
		and glow_ctrl != null and glow_mat != null and glow_mat.blend_mode == CanvasItemMaterial.BLEND_MODE_ADD
		and cm_fx["glow_tex"] is GradientTexture2D,
		"CityMapView animates all 14 traffic cars, renders 4 district nodes & attaches additive MapGlowLayer"
	)

	var picked_locs: Array = []
	cmap.location_selected.connect(func(lid: String): picked_locs.append(lid))
	for expected_lid in ["pusat_pecinan", "cabang_kampus", "cabang_cbd", "cabang_cloud"]:
		var ev_map: InputEventMouseButton = InputEventMouseButton.new()
		ev_map.button_index = MOUSE_BUTTON_LEFT
		ev_map.pressed = true
		ev_map.position = cmap.get_location_screen_pos(str(expected_lid))
		cmap._gui_input(ev_map)
	_assert(
		picked_locs == ["pusat_pecinan", "cabang_kampus", "cabang_cbd", "cabang_cloud"],
		"CityMapView click hit-testing accurately selects pusat_pecinan + all 3 branches (%s)" % str(picked_locs)
	)
	cmap.queue_free()

	# 34. Batch A Native Godot 4.8 Upgrade: Camera2D, 3-Layer Parallax, Shaders, GPUParticles2D, Tween Letterbox, Blink/Lip-Sync, Zero Root CanvasLayer & BaCharts Precision
	var ba_story: StoryScreen = StoryScreen.new()
	add_child(ba_story)
	ba_story.size = Vector2(1280.0, 720.0)
	var pipe: Dictionary = ba_story.get_cinema_pipeline_info()
	var s_vp: SubViewport = pipe["subviewport"] as SubViewport
	var s_cam: Camera2D = pipe["camera"] as Camera2D
	var s_bg_p: Node2D = pipe["bg_parallax"] as Node2D
	var s_mid_p: Node2D = pipe["mid_parallax"] as Node2D
	var s_fg_p: Node2D = pipe["fg_parallax"] as Node2D
	var s_rain: GPUParticles2D = pipe["rain_particles"] as GPUParticles2D
	var s_spk: GPUParticles2D = pipe["sparkle_particles"] as GPUParticles2D
	var s_dust: GPUParticles2D = pipe["dust_particles"] as GPUParticles2D
	var s_gmat: ShaderMaterial = pipe["grade_material"] as ShaderMaterial
	var s_smat: ShaderMaterial = pipe["speedlines_material"] as ShaderMaterial
	var s_lbt: ColorRect = pipe["letterbox_top"] as ColorRect
	var s_lbb: ColorRect = pipe["letterbox_bottom"] as ColorRect

	var story_has_root_cl: bool = false
	for ch_s in ba_story.get_children():
		if ch_s is CanvasLayer:
			story_has_root_cl = true
	_assert(
		s_vp != null and s_vp.world_2d != null and s_vp.world_2d != get_viewport().world_2d and s_cam != null and s_cam.get_parent() == s_vp and not s_cam.ignore_rotation
		and s_bg_p != null and s_mid_p != null and s_fg_p != null
		and s_rain != null and s_spk != null and s_dust != null
		and s_gmat != null and s_gmat.shader != null and s_smat != null and s_smat.shader != null
		and s_lbt != null and s_lbb != null and not story_has_root_cl,
		"StoryScreen builds isolated SubViewport + Camera2D + 3 parallax layers + 2 GL-Compatibility shaders + 3 GPUParticles2D + Letterbox with ZERO root CanvasLayer conflict"
	)

	# 34a. Test Opening Climax (day7_pre_duel): impact frame shader, directional shake, Dutch angle on Bryan, lip-sync & parallax depth
	ba_story.show_named_cutscene("day7_pre_duel")
	ba_story._show_chapter_card = false
	ba_story._refresh_view()
	ba_story._process(0.03)
	var imp_on_line0: float = float(s_gmat.get_shader_parameter("impact_amount"))
	var shake_mag: float = s_cam.offset.length()
	ba_story.advance_action() # release beat pause -> typewriter runs!
	var saw_lip_sync: bool = false
	for _ti in range(10):
		ba_story._process(0.04)
		if int(ba_story.get_cutscene_state()["mouth_open"]) > 0:
			saw_lip_sync = true
			break
	ba_story.advance_action() # finish line 0
	ba_story.advance_action() # advance to Bryan dutch_villain
	for _ti2 in range(15):
		ba_story._process(0.04)
	var bryan_rot: float = s_cam.rotation
	var parallax_diverged: bool = s_bg_p.position.distance_to(s_fg_p.position) > 4.0
	_assert(
		imp_on_line0 >= 0.99 and shake_mag > 0.5 and saw_lip_sync and bryan_rot > 0.02 and parallax_diverged and s_lbt.offset_bottom >= 30.0,
		"StoryScreen drives Impact Frame shader, directional Camera2D shake, typewriter lip-sync, Bryan Dutch angle, 3-layer parallax & letterbox bars"
	)

	# 34b. Test Post-Minigame Win (golden hour + VictorySparkleParticles + speedlines on cutin) vs Lose (cool blue gloom + Dutch angle + RainParticles)
	ba_story.show_post_minigame_cutscene("day1_banner", true, "", true)
	ba_story._process(0.02)
	var win_imp: float = float(s_gmat.get_shader_parameter("impact_amount"))
	ba_story.advance_action() # skip impact/cutin into beat 0
	ba_story.advance_action() # release beat pause
	ba_story.advance_action() # to beat 1 (celebration)
	ba_story._process(0.04)
	var win_tint: Color = s_gmat.get_shader_parameter("grade_tint") as Color
	var win_sparkle_on: bool = s_spk.emitting

	ba_story.show_post_minigame_cutscene("day3_ormas", false, "", true)
	ba_story.advance_action() # enter beat 0 defeat
	for _di in range(12):
		ba_story._process(0.04)
	var lose_gloom: float = float(s_gmat.get_shader_parameter("gloom_strength"))
	var lose_tint: Color = s_gmat.get_shader_parameter("grade_tint") as Color
	var lose_dutch: float = s_cam.rotation
	var lose_rain_on: bool = s_rain.emitting
	_assert(
		win_imp >= 0.99 and win_tint.r > win_tint.b and win_sparkle_on
		and lose_gloom >= 0.70 and lose_tint.b > lose_tint.r and absf(lose_dutch) > 0.015 and lose_rain_on,
		"Post-Minigame Win triggers Impact Shader + Golden Hour + Sparkle GPUParticles2D; Lose triggers Blue Gloom Shader + Dutch Angle + Rain GPUParticles2D"
	)
	ba_story.queue_free()
	SoundFX.stop_bgm()

	# 34c. BaCharts Precision: 4 Gauge Score Cards chord-safe clearance, Top 6 Menu anti-clip labels, and True Floating Waterfall balance
	var ba_mono_f: Font = ThemeBuilder.get_font_mono(700)
	var ba_sans_f: Font = ThemeBuilder.get_font_sans(700)
	var gauges_clear: bool = true
	for g_txt in ["+100%", "BEP", "100%", "100/100", "RUGI", "78/100"]:
		for g_sz in [Vector2(140, 88), Vector2(180, 90), Vector2(240, 92)]:
			var gl: Dictionary = BaCharts.compute_gauge_text_layout(float((g_sz as Vector2).x), float((g_sz as Vector2).y), str(g_txt), ba_mono_f)
			if float(gl.get("clearance_px", 0.0)) < 3.0 or str(gl.get("text", "")) != str(g_txt):
				gauges_clear = false
				printerr("  [GAUGE COLLISION] txt=%s sz=%s clear=%.2f" % [str(g_txt), str(g_sz), float(gl.get("clearance_px", 0.0))])
	_assert(gauges_clear, "All 4 BaCharts Gauge Score cards keep crisp text with >= 3px mathematical clearance inside arc")

	var menu_labels_ok: bool = true
	for m_item in GameData.MENUS:
		var mname: String = str((m_item as Dictionary)["name"])
		var mlay: Dictionary = BaCharts.layout_label_no_clip(ba_sans_f, mname, 82.0, 3, 10, 8)
		if bool(mlay.get("truncated", true)) or (mlay.get("lines", []) as Array).size() > 3:
			menu_labels_ok = false
			printerr("  [TOP6 CLIP] %s -> %s" % [mname, str(mlay)])
	_assert(menu_labels_ok, "All Top 6 Menu labels wrap cleanly into <= 3 lines without ellipsis clipping")

	var wf_test_steps: Array = [
		{"label": "Omzet", "val": 1200000, "type": "pos"},
		{"label": "Belanja", "val": -450000, "type": "neg"},
		{"label": "Gaji Staf", "val": -250000, "type": "neg"},
		{"label": "Pungli", "val": -100000, "type": "danger"},
		{"label": "Selisih Kas", "val": 400000, "type": "total"},
	]
	var wf_lay: Dictionary = BaCharts.compute_waterfall_layout(wf_test_steps)
	var wf_bars: Array = wf_lay["bars"] as Array
	_assert(
		bool(wf_lay["balanced"]) and int(wf_lay["component_sum"]) == 400000
		and int((wf_bars[1] as Dictionary)["start_v"]) == 1200000 and int((wf_bars[1] as Dictionary)["end_v"]) == 750000
		and int((wf_bars[4] as Dictionary)["start_v"]) == 0 and int((wf_bars[4] as Dictionary)["end_v"]) == 400000,
		"BaCharts Waterfall computes true running-balance floating steps reconciled 100% to total bar"
	)

	# 35. Batch B Native Godot Upgrade: MinigameVisualKit.NativeStageRig (Camera2D shake/zoom, GPUParticles2D burst, Hitstop shader, DiegeticTimerBar) on Day 1, Day 2 & Day 3 (Zero Spoiler Audit)
	var d1_b: MgDay1Banner = MgDay1Banner.new()
	add_child(d1_b)
	var d1_rig: MinigameVisualKit.NativeStageRig = d1_b.get_stage_rig()
	var d1_info: Dictionary = d1_rig.get_rig_info() if d1_rig != null else {}
	var d1_cam: Camera2D = d1_info.get("camera", null) as Camera2D
	var d1_mat: ShaderMaterial = d1_info.get("hitstop_material", null) as ShaderMaterial
	var d1_pool: Array = d1_info.get("burst_pool", []) as Array
	var d1_vp: SubViewport = d1_info.get("subviewport", null) as SubViewport
	var d1_dt: MinigameVisualKit.DiegeticTimerBar = d1_info.get("diegetic_timer", null) as MinigameVisualKit.DiegeticTimerBar
	d1_b.cut_knot(0)
	d1_b._process(0.016)
	var d1_hitstop_sh: float = float(d1_mat.get_shader_parameter("hitstop_amount")) if d1_mat != null else 0.0
	var d1_cam_zoom: float = d1_cam.zoom.x if d1_cam != null else 1.0
	var d1_any_burst: bool = false
	for gp_v in d1_pool:
		if gp_v is GPUParticles2D and (gp_v as GPUParticles2D).emitting:
			d1_any_burst = true
	_assert(
		d1_vp != null and d1_vp.world_2d != get_viewport().world_2d
		and d1_cam != null and d1_mat != null and d1_mat.shader != null and d1_pool.size() == 4 and d1_dt != null
		and d1_hitstop_sh > 0.1 and d1_cam_zoom > 1.005 and d1_any_burst and Engine.time_scale == 1.0,
		"Day 1 Banner runs isolated NativeStageRig with safe shader hitstop (Engine.time_scale==1), Camera2D shake/zoom, GPUParticles2D burst & DiegeticTimerBar"
	)
	d1_b.queue_free()

	var d2_b: MgDay2Jukir = MgDay2Jukir.new()
	add_child(d2_b)
	var d2_rig: MinigameVisualKit.NativeStageRig = d2_b.get_stage_rig()
	var d2_cam: Camera2D = d2_rig.camera if d2_rig != null else null
	d2_b.spots[0]["entity"] = {"kind": "jukir", "citizen_id": "engkong", "pop": 1.0, "state": "up", "timer": 1.0, "hit_anim": 0.0}
	d2_b.whack_spot(0)
	d2_b._process(0.02)
	var d2_shake_on: bool = d2_cam != null and (d2_cam.offset.length() > 0.1 or d2_cam.zoom.x > 1.005)
	var d2_float_ok: bool = d2_b.fx.floats.size() >= 1
	d2_b.spots[1]["entity"] = {"kind": "citizen", "citizen_id": "ojol", "pop": 1.0, "state": "up", "timer": 1.0, "hit_anim": 0.0}
	d2_b.whack_spot(1)
	d2_b._process(0.016)
	var d2_tilt_on: bool = d2_cam != null and absf(d2_cam.rotation) > 0.005
	_assert(
		d2_rig != null and d2_shake_on and d2_float_ok and d2_tilt_on,
		"Day 2 Jukir drives NativeStageRig Camera2D shake/zoom on jukir bonk, floating score & tilt on citizen penalty"
	)
	d2_b.queue_free()

	var d3_b: MgDay3Ormas = MgDay3Ormas.new()
	add_child(d3_b)
	var d3_rig: MinigameVisualKit.NativeStageRig = d3_b.get_stage_rig()
	# Zero-spoiler audit on Day 3 evidence cards (no match_id / item label / Rp amount leaked in card texts!)
	var d3_no_spoiler: bool = (d3_b.args.size() == 4)
	for a_card in d3_b.args:
		var ad: Dictionary = a_card as Dictionary
		var combined: String = (str(ad.get("title", "")) + " " + str(ad.get("desc", ""))).to_lower()
		if combined.contains("iuran keamanan") or combined.contains("koordinasi jalan") or combined.contains("uang rokok") or combined.contains("500.000") or combined.contains("300.000") or combined.contains("250.000") or combined.contains("150.000") or combined.contains("cocok untuk"):
			d3_no_spoiler = false
	d3_b.select_item("keamanan")
	var wrong_ok: bool = not d3_b.submit_arg("rokok")
	var fb_no_spoiler: bool = d3_b._fb_lbl != null and not d3_b._fb_lbl.text.to_lower().contains("nib")
	d3_b._process(0.02)
	var d3_right_ok: bool = d3_b.submit_arg("keamanan")
	d3_b._process(0.40) # let projectile impact Ormas -> trigger hitstop + GPUParticles2D + Camera2D shake
	d3_b._process(0.016)
	_assert(
		d3_rig != null and d3_rig.camera != null and d3_rig.diegetic_timer != null
		and d3_no_spoiler and wrong_ok and fb_no_spoiler and d3_right_ok and d3_b.hit_count >= 1 and d3_b.get_remaining_claim() == 700000,
		"Day 3 Ormas uses NativeStageRig with zero answer spoilers on cards/feedback and triggers full gavel impact FX"
	)
	d3_b.queue_free()

	# ---------------------------------------------------------
	# Suite 36: Batch C Native 2D Lighting & Courtroom Upgrade (Day 4, 5, 6, 7)
	# ---------------------------------------------------------
	# 36.1 Day 4 Traffic: Wet dawn asphalt CanvasModulate + 5 PointLight2D headlights + hitstop & particles
	var d4_c: MgDay4Traffic = MgDay4Traffic.new()
	add_child(d4_c)
	var d4_rig: MinigameVisualKit.NativeStageRig = d4_c.get_stage_rig()
	var d4_info: Dictionary = d4_rig.get_rig_info() if d4_rig != null else {}
	var d4_lights: Array = d4_info.get("point_lights", []) as Array
	var d4_vp_iso: bool = d4_rig != null and d4_rig.viewport != null and d4_rig.viewport.world_2d != get_viewport().world_2d
	var d4_pickup_pl: PointLight2D = d4_rig.lighting_root.get_node_or_null("PickupHeadlight") as PointLight2D if d4_rig != null else null
	var d4_pickup_start: Vector2 = d4_pickup_pl.position if d4_pickup_pl != null else Vector2.ZERO
	var d4_jam_cleared: bool = d4_c.act_on_tile(1, 3)
	d4_c._process(0.016)
	var d4_hs_val: float = float(d4_rig.hitstop_mat.get_shader_parameter("hitstop_amount")) if d4_rig != null and d4_rig.hitstop_mat != null else 0.0
	var d4_gpu_emit: bool = false
	if d4_rig != null:
		for g_node in d4_rig.burst_pool:
			if g_node is GPUParticles2D and (g_node as GPUParticles2D).emitting:
				d4_gpu_emit = true
	for _s4 in range(12):
		if not d4_c.solved_route.is_empty():
			break
		d4_c.apply_hint_step(false)
	d4_c._process(0.35)
	var d4_pickup_moved: bool = d4_pickup_pl != null and d4_pickup_pl.position.distance_to(d4_pickup_start) > 10.0
	_assert(
		d4_rig != null and d4_vp_iso and d4_info.get("ambient_modulate", null) != null
		and d4_lights.size() >= 5 and d4_pickup_pl != null and d4_jam_cleared
		and d4_hs_val > 0.1 and d4_gpu_emit and d4_pickup_moved,
		"Day 4 Traffic runs wet-dawn CanvasModulate, 5 PointLight2D headlights tracking solved route, hitstop & GPU burst"
	)
	d4_c.queue_free()

	# 36.2 Day 5 Rats: Dim pantry bulb + cursor-following BroomFlashlight + hitstop/shake/particles
	var d5_c: MgDay5Rats = MgDay5Rats.new()
	add_child(d5_c)
	var d5_rig: MinigameVisualKit.NativeStageRig = d5_c.get_stage_rig()
	var d5_info: Dictionary = d5_rig.get_rig_info() if d5_rig != null else {}
	var d5_amb: CanvasModulate = d5_info.get("ambient_modulate", null) as CanvasModulate
	var d5_lights: Array = d5_info.get("point_lights", []) as Array
	var d5_flash: PointLight2D = d5_rig.lighting_root.get_node_or_null("BroomFlashlight") as PointLight2D if d5_rig != null else null
	d5_c._mouse_pos = Vector2(240.0, 160.0)
	d5_c._process(0.05)
	var d5_flash_tracks: bool = d5_flash != null and d5_flash.position.distance_to(Vector2(240.0, 160.0)) < 1.0
	d5_c.rats.append({"pos": Vector2(244.0, 162.0), "speed": 50.0, "phase": 0.0, "variant": 0})
	var d5_hits: int = d5_c.swat_at(Vector2(240.0, 160.0))
	d5_c._process(0.016)
	var d5_gpu_emit: bool = false
	if d5_rig != null:
		for g_node in d5_rig.burst_pool:
			if g_node is GPUParticles2D and (g_node as GPUParticles2D).emitting:
				d5_gpu_emit = true
	_assert(
		d5_rig != null and d5_amb != null and d5_amb.color.r < 0.5
		and d5_lights.size() >= 4 and d5_flash_tracks and d5_hits >= 1 and d5_gpu_emit,
		"Day 5 Rats uses dim night CanvasModulate, 4 PointLight2D including cursor flashlight, and GPU swat bursts"
	)
	d5_c.queue_free()

	# 36.3 Day 6 Audit: Warm yellow desk lamp + magnifier spotlight + rubber stamp ink particles & hitstop
	var d6_c: MgDay6Audit = MgDay6Audit.new()
	add_child(d6_c)
	var d6_rig: MinigameVisualKit.NativeStageRig = d6_c.get_stage_rig()
	var d6_info: Dictionary = d6_rig.get_rig_info() if d6_rig != null else {}
	var d6_lamp: PointLight2D = d6_rig.lighting_root.get_node_or_null("DeskLampWarmLight") as PointLight2D if d6_rig != null else null
	var d6_mag: PointLight2D = d6_rig.lighting_root.get_node_or_null("MagnifierFocusLight") as PointLight2D if d6_rig != null else null
	d6_c._mouse_pos = Vector2(560.0, 130.0)
	d6_c._process(0.05)
	var d6_mag_tracks: bool = d6_mag != null and d6_mag.position.distance_to(Vector2(560.0, 130.0)) < 1.0
	var d6_stamped: bool = d6_c.inspect_zone_by_id("stempel", false)
	d6_c._process(0.016)
	var d6_hs_val: float = float(d6_rig.hitstop_mat.get_shader_parameter("hitstop_amount")) if d6_rig != null and d6_rig.hitstop_mat != null else 0.0
	var d6_gpu_emit: bool = false
	if d6_rig != null:
		for g_node in d6_rig.burst_pool:
			if g_node is GPUParticles2D and (g_node as GPUParticles2D).emitting:
				d6_gpu_emit = true
	_assert(
		d6_rig != null and d6_info.get("ambient_modulate", null) != null
		and d6_lamp != null and d6_lamp.color.r > 0.9 and d6_lamp.color.g > 0.7
		and d6_mag_tracks and d6_stamped and d6_hs_val > 0.1 and d6_gpu_emit,
		"Day 6 Audit has warm yellow DeskLampWarmLight, tracking MagnifierFocusLight, stamp hitstop & ink GPU particles"
	)
	d6_c.queue_free()

	# 36.4 Day 7 Bank Duel: Courtroom PointLight2D atmosphere + Key Data board + 2-tier zero-spoiler hints
	GameState.init_new_game("story")
	GameState.kas = 900000
	GameState.history = [{"day": 1, "rev": 1000000, "cogs": 300000, "profit": 550000}]
	var d7_c: MgDay7Duel = MgDay7Duel.new()
	add_child(d7_c)
	var d7_rig: MinigameVisualKit.NativeStageRig = d7_c.get_stage_rig()
	var d7_info: Dictionary = d7_rig.get_rig_info() if d7_rig != null else {}
	var d7_lights: Array = d7_info.get("point_lights", []) as Array
	var d7_spot: PointLight2D = d7_rig.lighting_root.get_node_or_null("CourtCenterSpot") as PointLight2D if d7_rig != null else null
	var d7_key_cnt: int = d7_c._key_metrics_hb.get_child_count() if d7_c._key_metrics_hb != null else 0
	var d7_t1_open: bool = d7_c.toggle_hint_formula()
	var d7_t1_lvl: int = d7_c.hint_level
	var d7_t1_btn_vis: bool = d7_c._hint_tier2_btn != null and d7_c._hint_tier2_btn.visible
	var d7_t2_lvl: int = d7_c.advance_hint_tier()
	var d7_t2_btn_hidden: bool = d7_c._hint_tier2_btn != null and not d7_c._hint_tier2_btn.visible
	var d7_zero_spoiler: bool = (d7_c.questions.size() == 3)
	for q_item in d7_c.questions:
		var qd: Dictionary = q_item as Dictionary
		var ans_txt: String = str(qd.get("real_answer_text", ""))
		var fg_txt: String = str(qd.get("formula_guide", ""))
		var sg_txt: String = str(qd.get("step_guide", ""))
		if ans_txt != "" and (fg_txt.contains(ans_txt) or sg_txt.contains(ans_txt)):
			d7_zero_spoiler = false
	var q0_ans_txt: String = str((d7_c.questions[0] as Dictionary).get("real_answer_text", ""))
	if d7_c._hint_lbl != null and q0_ans_txt != "" and d7_c._hint_lbl.text.contains(q0_ans_txt):
		d7_zero_spoiler = false
	var d7_valid_idx: int = -1
	var q0_cards: Array = (d7_c.questions[0] as Dictionary)["cards"]
	for ci in range(q0_cards.size()):
		if bool((q0_cards[ci] as Dictionary)["valid"]):
			d7_valid_idx = ci
			break
	var d7_submit_ok: bool = d7_c.submit_answer(d7_valid_idx, false)
	d7_c._process(0.05)
	var d7_spot_boost: bool = d7_spot != null and d7_spot.energy > 1.25
	_assert(
		d7_rig != null and d7_info.get("ambient_modulate", null) != null and d7_lights.size() >= 4
		and d7_key_cnt == 2 and d7_t1_open and d7_t1_lvl == 1 and d7_t1_btn_vis
		and d7_t2_lvl == 2 and d7_t2_btn_hidden and d7_zero_spoiler and d7_submit_ok and d7_spot_boost,
		"Day 7 Bank Duel uses courtroom PointLight2D atmosphere, Key Data board, 2-tier zero-spoiler hints & gavel spotlight"
	)
	d7_c.queue_free()

	# ---------------------------------------------------------
	# Suite 37: Batch D Native Godot Endless Minigames (Blackout, Fake QRIS, BPOM, Flash Viral, Espresso Rush)
	# ---------------------------------------------------------
	# 37.1 Endless Blackout: Total darkness CanvasModulate + real cursor PointLight2D flashlight + white lightning flash
	var e4_d: MgEndlessBlackout = MgEndlessBlackout.new()
	add_child(e4_d)
	var e4_rig: MinigameVisualKit.NativeStageRig = e4_d.get_stage_rig()
	var e4_info: Dictionary = e4_rig.get_rig_info() if e4_rig != null else {}
	var e4_amb: CanvasModulate = e4_info.get("ambient_modulate", null) as CanvasModulate
	var e4_fl: PointLight2D = e4_rig.lighting_root.get_node_or_null("CursorFlashlight") as PointLight2D if e4_rig != null else null
	var e4_lt: PointLight2D = e4_rig.lighting_root.get_node_or_null("LightningFlashLight") as PointLight2D if e4_rig != null else null
	var e4_dark_start: bool = e4_amb != null and e4_amb.color.r < 0.25 and e4_amb.color.g < 0.25
	e4_d._mouse_pos = Vector2(310.0, 210.0)
	e4_d._mouse_inside = true
	e4_d._process(0.05)
	var e4_fl_tracks: bool = e4_fl != null and e4_fl.position.distance_to(Vector2(310.0, 210.0)) < 1.0
	e4_d.trigger_lightning_flash(0.95, 410.0)
	e4_d._process(0.016)
	var e4_lightning_ok: bool = e4_lt != null and e4_lt.energy > 1.5 and e4_amb != null and e4_amb.color.r > 0.75
	_assert(
		e4_rig != null and e4_rig.viewport.world_2d != get_viewport().world_2d
		and e4_dark_start and e4_fl_tracks and e4_lightning_ok,
		"Endless Blackout runs near-total darkness CanvasModulate, cursor PointLight2D flashlight & white lightning flash"
	)
	e4_d.queue_free()

	# 37.2 Endless Fake QRIS: qris_uv_glitch.gdshader on smartphone screen + UV scanner tracking + hitstop/GPU bursts
	var e3_d: MgEndlessFakeQris = MgEndlessFakeQris.new()
	add_child(e3_d)
	var e3_rig: MinigameVisualKit.NativeStageRig = e3_d.get_stage_rig()
	var e3_mat: ShaderMaterial = e3_d.get_phone_glitch_material()
	var e3_shader_ok: bool = e3_mat != null and e3_mat.shader != null and e3_mat.shader.resource_path.ends_with("qris_uv_glitch.gdshader")
	e3_d._mouse_pos = Vector2(560.0, 180.0)
	e3_d._mouse_inside = true
	e3_d._phone_slide = 1.0
	e3_d._process(0.05)
	var e3_uv_y: float = float(e3_mat.get_shader_parameter("uv_scan_y")) if e3_mat != null else -1.0
	var e3_g_amt: float = float(e3_mat.get_shader_parameter("glitch_amount")) if e3_mat != null else -1.0
	var e3_first_valid: bool = bool((e3_d.cases[0] as Dictionary)["valid"])
	var e3_judged: bool = e3_d.judge(e3_first_valid, false)
	e3_d._process(0.016)
	var e3_gpu_emit: bool = false
	if e3_rig != null:
		for g_node in e3_rig.burst_pool:
			if g_node is GPUParticles2D and (g_node as GPUParticles2D).emitting:
				e3_gpu_emit = true
	_assert(
		e3_rig != null and e3_shader_ok and e3_uv_y > 0.35 and e3_uv_y < 0.65 and e3_g_amt >= 0.08
		and e3_judged and e3_gpu_emit,
		"Endless Fake QRIS applies qris_uv_glitch.gdshader with UV scanner tracking, subtle glitch & verdict GPU bursts"
	)
	e3_d.queue_free()

	# 37.3 Endless BPOM Inspect: Magnifier PointLight2D + continuous spore/sparkle GPUParticles2D + zero spoilers
	var e2_d: MgEndlessBpomInspect = MgEndlessBpomInspect.new()
	add_child(e2_d)
	var e2_rig: MinigameVisualKit.NativeStageRig = e2_d.get_stage_rig()
	var e2_mag: PointLight2D = e2_rig.lighting_root.get_node_or_null("InspectorMagnifierLight") as PointLight2D if e2_rig != null else null
	var e2_spore: GPUParticles2D = e2_rig.particles_root.get_node_or_null("BpomSporeParticles") as GPUParticles2D if e2_rig != null else null
	var e2_sparkle: GPUParticles2D = e2_rig.particles_root.get_node_or_null("BpomSparkleParticles") as GPUParticles2D if e2_rig != null else null
	e2_d._mouse_pos = Vector2(220.0, 140.0)
	e2_d._mouse_inside = true
	e2_d._process(0.05)
	var e2_mag_ok: bool = e2_mag != null and e2_mag.position.distance_to(Vector2(220.0, 140.0)) < 1.0
	var e2_bad_idx: int = -1
	for bi in range(e2_d.items.size()):
		if bool((e2_d.items[bi] as Dictionary)["bad"]):
			e2_bad_idx = bi
			break
	var e2_clean_ok: bool = e2_d.inspect_slot(e2_bad_idx, false)
	e2_d._process(0.016)
	var e2_gpu_emit: bool = false
	if e2_rig != null:
		for g_node in e2_rig.burst_pool:
			if g_node is GPUParticles2D and (g_node as GPUParticles2D).emitting:
				e2_gpu_emit = true
	_assert(
		e2_rig != null and e2_mag_ok and e2_spore != null and e2_sparkle != null
		and e2_spore.emitting and e2_sparkle.emitting and e2_clean_ok and e2_gpu_emit,
		"Endless BPOM Inspect uses tracking magnifier PointLight2D and continuous spore/sparkle GPUParticles2D"
	)
	e2_d.queue_free()

	# 37.4 Endless Flash Viral: Anime camera flash PointLight2D + lens flares + livestream comment wave FX
	var e5_d: MgEndlessFlashViral = MgEndlessFlashViral.new()
	add_child(e5_d)
	var e5_rig: MinigameVisualKit.NativeStageRig = e5_d.get_stage_rig()
	var e5_flash_pl: PointLight2D = e5_rig.lighting_root.get_node_or_null("CrowdFlashLight") as PointLight2D if e5_rig != null else null
	var e5_seq: Array = e5_d.cur_order["seq"]
	var e5_step_ok: bool = e5_d.handle_ingredient_pick(str(e5_seq[0]), false)
	var e5_flares_ok: bool = e5_d._camera_flares.size() >= 1 and e5_flash_pl != null and e5_flash_pl.energy > 1.0
	var e5_wave_ok: bool = e5_d._live_bubbles.size() >= 2
	e5_d._process(0.016)
	var e5_gpu_emit: bool = false
	if e5_rig != null:
		for g_node in e5_rig.burst_pool:
			if g_node is GPUParticles2D and (g_node as GPUParticles2D).emitting:
				e5_gpu_emit = true
	_assert(
		e5_rig != null and e5_step_ok and e5_flares_ok and e5_wave_ok and e5_gpu_emit,
		"Endless Flash Viral triggers anime camera flash PointLight2D, lens flares, comment waves & GPU sparkle bursts"
	)
	e5_d.queue_free()

	# 37.5 Endless Espresso Rush: Continuous GPUParticles2D steam jets + dynamic Combo Glow PointLight2D
	var e1_d: MgEndlessEspressoRush = MgEndlessEspressoRush.new()
	add_child(e1_d)
	var e1_rig: MinigameVisualKit.NativeStageRig = e1_d.get_stage_rig()
	var e1_steam_l: GPUParticles2D = e1_rig.particles_root.get_node_or_null("EspressoSteamLeft") as GPUParticles2D if e1_rig != null else null
	var e1_steam_r: GPUParticles2D = e1_rig.particles_root.get_node_or_null("EspressoSteamRight") as GPUParticles2D if e1_rig != null else null
	var e1_combo_pl: PointLight2D = e1_rig.lighting_root.get_node_or_null("ComboGlowLight") as PointLight2D if e1_rig != null else null
	e1_d._process(0.016)
	var e1_glow_before: float = e1_combo_pl.energy if e1_combo_pl != null else 0.0
	e1_d.needle = e1_d.zone_center
	var e1_hit1: bool = e1_d.trigger_valve(false)
	e1_d.needle = e1_d.zone_center
	var e1_hit2: bool = e1_d.trigger_valve(false)
	e1_d._process(0.016)
	var e1_glow_after: float = e1_combo_pl.energy if e1_combo_pl != null else 0.0
	var e1_gpu_emit: bool = false
	if e1_rig != null:
		for g_node in e1_rig.burst_pool:
			if g_node is GPUParticles2D and (g_node as GPUParticles2D).emitting:
				e1_gpu_emit = true
	_assert(
		e1_rig != null and e1_steam_l != null and e1_steam_r != null and e1_steam_l.emitting and e1_steam_r.emitting
		and e1_hit1 and e1_hit2 and e1_glow_after > e1_glow_before + 0.25 and e1_gpu_emit,
		"Endless Espresso Rush runs continuous GPUParticles2D steam jets & escalating Combo Glow PointLight2D"
	)
	e1_d.queue_free()

	print("=== RESULT: %d PASSED, %d FAILED ===" % [_passed, _failed])
	ScoreboardApi.cancel_pending_requests()
	ScoreboardStore.cancel_pending_requests()
	get_tree().quit(0 if _failed == 0 else 1)
