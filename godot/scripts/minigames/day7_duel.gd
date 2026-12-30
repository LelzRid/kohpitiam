class_name MgDay7Duel
extends MinigameShared.BaseMinigame
## HARI 7: DUEL FINAL SIDANG BANK NUSANTARA — Full Bank Courtroom Stage (Awen vs Bryan & Bu Ratna),
## 3 Live-Data Rounds (avg_hpp_ratio, avg_gross_margin, solvency_ratio), 4 Dynamic Distractor Cards,
## 15s Read Pause, Free Formula Hint, Key Metrics + Full Balance Drawer, 2.8s Explanation Feedback & Gavel Slam!

const STAGE_W: float = 820.0
const STAGE_H: float = 204.0

var questions: Array = []
var q_index: int = 0
var correct_count: int = 0
var min_correct_to_win: int = 2
var max_q_dur: float = 60.0
var read_pause_dur: float = 15.0
var read_pause_left: float = 0.0
var read_pause_used_this_round: bool = false
var hint_open_this_round: bool = false
var hint_level: int = 0 # 0=closed, 1=Rumus konsep, 2=Susun angka tanpa bocoran jawaban
var full_data_open: bool = false
var locked: bool = false

var _cfg: Dictionary = {}
var _feedback_timer: float = -1.0
var _feedback_read_sec: float = 2.8
var _elapsed: float = 0.0
var _glasses_glint_t: float = 0.0
var _awen_point_t: float = 0.0
var _bryan_hit_t: float = 0.0
var _bryan_smug_t: float = 0.0
var _ratna_gavel_t: float = 0.0
var _cut_in_t: float = 0.0
var _cut_in_dur: float = 0.52
var _cut_in_title: String = "SKAKMAT DATA!!"
var _projectile: Dictionary = {}
var _impacts: Array = []
var _mug_steam: Array = []

var _awen_tex: Texture2D = null
var _bryan_tex: Texture2D = null

var _stage_rig: MinigameVisualKit.NativeStageRig = null
var _court_spot_light: PointLight2D = null
var _awen_lamp_light: PointLight2D = null
var _bryan_lamp_light: PointLight2D = null
var _score_lbl: Label = null
var _round_title_lbl: Label = null
var _bryan_lbl: Label = null
var _ratna_lbl: Label = null
var _key_metrics_hb: HBoxContainer = null
var _hint_btn: Button = null
var _hint_tier2_btn: Button = null
var _pause_btn: Button = null
var _hint_box: PanelContainer = null
var _hint_lbl: Label = null
var _full_toggle_btn: Button = null
var _full_grid: GridContainer = null
var _cards_grid: GridContainer = null
var _feedback_panel: PanelContainer = null
var _feedback_lbl: Label = null
var _next_btn: Button = null

func get_stage_rig() -> MinigameVisualKit.NativeStageRig:
	return _stage_rig

static func build_distinct_percent_options(correct_val: int, candidate_offsets: Array, min_val: int, max_val: int) -> Array:
	var used: Dictionary = {correct_val: true}
	var distractors: Array = []
	for off_v in candidate_offsets:
		var offset: int = int(off_v)
		var candidate: int = clampi(correct_val + offset, min_val, max_val)
		var step: int = 0
		while used.has(candidate) and step < 40:
			step += 1
			var dir: int = 1 if offset >= 0 else -1
			var alt: int = clampi(candidate + dir * (step * 7), min_val, max_val)
			if not used.has(alt):
				candidate = alt
				break
			var alt_opp: int = clampi(correct_val - dir * (step * 9), min_val, max_val)
			if not used.has(alt_opp):
				candidate = alt_opp
				break
		if not used.has(candidate):
			used[candidate] = true
			distractors.append(candidate)
		if distractors.size() == 3:
			break
	var fallback: int = min_val
	while distractors.size() < 3:
		if not used.has(fallback):
			used[fallback] = true
			distractors.append(fallback)
		fallback += 9
	var out: Array = [{"value": correct_val, "valid": true}]
	for dv in distractors:
		out.append({"value": int(dv), "valid": false})
	return MinigameShared.shuffle_array(out)

func _ready() -> void:
	_cfg = BalanceConfig.MINIGAME_BALANCE["day7_duel"]
	max_q_dur = float(_cfg.get("duration_per_question_sec", 60.0))
	read_pause_dur = float(_cfg.get("read_pause_sec", 15.0))
	_feedback_read_sec = float(_cfg.get("feedback_read_ms", 2800)) / 1000.0
	min_correct_to_win = int(_cfg.get("min_correct_to_win", 2))
	var total_q: int = int(_cfg.get("total_questions", 3))

	setup_shell(
		"day7_duel",
		"SIDANG FINAL BANK NUSANTARA — AUDIT DATA MEJA KOMITE",
		"Jawab minimal %d dari %d audit keuangan berdasarkan pembukuan asli kedaimu! Gunakan Hint Rumus Gratis & Jeda Baca (%ds/ronde)." % [min_correct_to_win, total_q, int(read_pause_dur)],
		max_q_dur,
		float(_cfg.get("urgent_sec", 8.0)),
		"cyan"
	)

	var analytics: Dictionary = GameState.get_cumulative_analytics()
	var total_rev: int = int(analytics.get("total_rev", 0))
	var total_cogs: int = int(analytics.get("total_cogs", 0))
	var gross_profit: int = total_rev - total_cogs
	var cash_target: int = int(BalanceConfig.ECONOMY_BALANCE["story_cash_target"])
	var real_hpp: int = int(analytics.get("avg_hpp_ratio", 30))
	var real_margin: int = int(analytics.get("avg_gross_margin", 70))
	var real_solvency: int = int(analytics.get("solvency_ratio", 0))

	questions = [
		{
			"id": "hpp",
			"title": "Ronde 1/%d: Porsi Modal Bahan" % total_q,
			"bryan_claim": "Modal bahan kedai ini boros, pasti habis buat belanja!",
			"ratna_prompt": "Berapa persen Modal Bahan dibanding Total Omzet Anda?",
			"formula_guide": "Bagi Modal Bahan dengan Total Omzet, lalu kalikan 100.",
			"step_guide": "Susun angka: %s ÷ %s × 100 = ?%% (bandingkan hasilnya dengan 4 kartu di bawah)" % [GameState.format_rp(total_cogs), GameState.format_rp(total_rev)],
			"key_metrics": [
				{"label": "Modal Bahan (HPP)", "value": GameState.format_rp(total_cogs), "tone": Color("#C84B31")},
				{"label": "Total Omzet", "value": GameState.format_rp(total_rev), "tone": Color("#F6ECD4")},
			],
			"explain_line": "Modal Bahan %s ÷ Total Omzet %s × 100 = %d%%." % [GameState.format_rp(total_cogs), GameState.format_rp(total_rev), real_hpp],
			"real_answer_text": "%d%%" % real_hpp,
			"cards": _make_cards("Rasio Modal Bahan", build_distinct_percent_options(real_hpp, [27, -18, 44], 6, 96)),
		},
		{
			"id": "margin",
			"title": "Ronde 2/%d: Sisa Laba Kotor" % total_q,
			"bryan_claim": "Untung kotor kedai tua ini tipis banget, Bu Ratna.",
			"ratna_prompt": "Berapa persen Margin Kotor dari Total Omzet kedai Anda?",
			"formula_guide": "Bagi Laba Kotor dengan Total Omzet, lalu kalikan 100.",
			"step_guide": "Susun angka: %s ÷ %s × 100 = ?%% (bandingkan hasilnya dengan 4 kartu di bawah)" % [GameState.format_rp(gross_profit), GameState.format_rp(total_rev)],
			"key_metrics": [
				{"label": "Laba Kotor", "value": GameState.format_rp(gross_profit), "tone": Color("#52B788")},
				{"label": "Total Omzet", "value": GameState.format_rp(total_rev), "tone": Color("#F6ECD4")},
			],
			"explain_line": "Laba Kotor %s ÷ Total Omzet %s × 100 = %d%%." % [GameState.format_rp(gross_profit), GameState.format_rp(total_rev), real_margin],
			"real_answer_text": "%d%%" % real_margin,
			"cards": _make_cards("Margin Kotor", build_distinct_percent_options(real_margin, [-28, -46, 22], 4, 96)),
		},
		{
			"id": "solvency",
			"title": "Ronde 3/%d: Kesiapan Bayar Bank" % total_q,
			"bryan_claim": "Kas mereka belum jelas cukup buat cicilan bank.",
			"ratna_prompt": "Berapa persen Saldo Kas Anda dibanding Target Cicilan?",
			"formula_guide": "Bagi Saldo Kas Sekarang dengan Target Cicilan, lalu kalikan 100.",
			"step_guide": "Susun angka: %s ÷ %s × 100 = ?%% (bandingkan hasilnya dengan 4 kartu di bawah)" % [GameState.format_rp(GameState.kas), GameState.format_rp(cash_target)],
			"key_metrics": [
				{"label": "Saldo Kas Sekarang", "value": GameState.format_rp(GameState.kas), "tone": Color("#FFD166")},
				{"label": "Target Cicilan Bank", "value": GameState.format_rp(cash_target), "tone": Color("#8CB8DE")},
			],
			"explain_line": "Saldo Kas %s ÷ Target Cicilan %s × 100 = %d%%." % [GameState.format_rp(GameState.kas), GameState.format_rp(cash_target), real_solvency],
			"real_answer_text": "%d%%" % real_solvency,
			"cards": _make_cards("Kesiapan Kas", build_distinct_percent_options(real_solvency, [-34, 38, -58], 8, maxi(240, real_solvency + 60))),
		},
	]

	_awen_tex = GameData.get_portrait_texture("awen")
	_bryan_tex = GameData.get_portrait_texture("bryan")

	# 1. Courtroom Stage Canvas (NativeStageRig + Bank Chamber PointLight2D Atmosphere)
	var stage_card: PanelContainer = ThemeBuilder.make_card(Color("#141B26"), ThemeBuilder.BRASS, 4)
	_stage_rig = MinigameVisualKit.NativeStageRig.new(Vector2(STAGE_W, STAGE_H), true, "cyan")
	_stage_rig.custom_minimum_size = Vector2(780, 182)
	_stage_rig.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	if _stage_rig.diegetic_timer != null:
		_stage_rig.diegetic_timer.set_anchors_preset(Control.PRESET_TOP_LEFT)
		_stage_rig.diegetic_timer.offset_left = 86.0
		_stage_rig.diegetic_timer.offset_right = 254.0
		_stage_rig.diegetic_timer.offset_top = 12.0
		_stage_rig.diegetic_timer.offset_bottom = 28.0
	_stage_rig.set_ambient_modulate(Color("#808EA8"))
	_court_spot_light = _stage_rig.add_point_light("CourtCenterSpot", Vector2(410.0, 96.0), Color("#FFE9AE"), 1.18, 3.2, "radial")
	_awen_lamp_light = _stage_rig.add_point_light("AwenBankerLamp", Vector2(226.0, 142.0), Color("#7AE8B8"), 0.95, 2.3, "radial")
	_bryan_lamp_light = _stage_rig.add_point_light("BryanBankerLamp", Vector2(578.0, 142.0), Color("#F49BC4"), 0.90, 2.3, "radial")
	_stage_rig.add_point_light("WindowShaftLight", Vector2(410.0, 34.0), Color("#9CC4EA"), 0.52, 3.4, "radial")

	_stage_rig.stage_draw.connect(_draw_stage)
	_stage_rig.overlay_draw.connect(_draw_fx_overlay)
	fx.attach_rig(_stage_rig)
	stage_card.add_child(_stage_rig)
	main_vb.add_child(stage_card)

	# 2. Workspace Row: Left Dialogue/Question Card + Right Live Data & Tools Card
	var ws: HBoxContainer = HBoxContainer.new()
	ws.add_theme_constant_override("separation", 10)

	var q_card: PanelContainer = ThemeBuilder.make_card(Color("#232B3A"), Color("#8CB8DE"), 10)
	q_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	q_card.size_flags_stretch_ratio = 0.96
	var qvb: VBoxContainer = VBoxContainer.new()
	qvb.add_theme_constant_override("separation", 4)
	var qtop: HBoxContainer = HBoxContainer.new()
	_round_title_lbl = ThemeBuilder.make_label("Ronde 1/3", 12, ThemeBuilder.GOLD_BRIGHT, false)
	_round_title_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_score_lbl = ThemeBuilder.make_mono_label("BENAR: 0 / %d" % total_q, 11, Color("#52B788"))
	qtop.add_child(_round_title_lbl)
	qtop.add_child(_score_lbl)
	qvb.add_child(qtop)
	_bryan_lbl = ThemeBuilder.make_label("", 11, Color("#FBCFE8"), true)
	_ratna_lbl = ThemeBuilder.make_label("", 12, Color("#FFF5DC"), true)
	qvb.add_child(_bryan_lbl)
	qvb.add_child(_ratna_lbl)
	q_card.add_child(qvb)
	ws.add_child(q_card)

	var d_card: PanelContainer = ThemeBuilder.make_card(Color("#2C1E16"), ThemeBuilder.BRASS, 10)
	d_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	d_card.size_flags_stretch_ratio = 1.15
	var dvb: VBoxContainer = VBoxContainer.new()
	dvb.add_theme_constant_override("separation", 5)

	var dhead: HBoxContainer = HBoxContainer.new()
	dhead.add_theme_constant_override("separation", 6)
	var dtitle: HBoxContainer = PixelAtlas.make_icon_label_row("ledger", "DATA KUNCI RONDE INI", 11, ThemeBuilder.GOLD_BRIGHT, 14)
	dtitle.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	dhead.add_child(dtitle)

	_hint_btn = Button.new()
	_hint_btn.text = "Hint Rumus"
	_hint_btn.icon = PixelAtlas.get_icon("bulb")
	ThemeBuilder.style_button(_hint_btn, "info")
	_hint_btn.add_theme_font_size_override("font_size", 10)
	_hint_btn.pressed.connect(func(): toggle_hint_formula())
	dhead.add_child(_hint_btn)

	_pause_btn = Button.new()
	_pause_btn.text = "Jeda Baca (%ds)" % int(read_pause_dur)
	_pause_btn.icon = PixelAtlas.get_icon("pause")
	ThemeBuilder.style_button(_pause_btn, "gold")
	_pause_btn.add_theme_font_size_override("font_size", 10)
	_pause_btn.pressed.connect(func(): toggle_read_pause())
	dhead.add_child(_pause_btn)
	dvb.add_child(dhead)

	_key_metrics_hb = HBoxContainer.new()
	_key_metrics_hb.add_theme_constant_override("separation", 8)
	dvb.add_child(_key_metrics_hb)

	_hint_box = ThemeBuilder.make_card(Color("#1A2D3E"), Color("#8CB8DE"), 6)
	_hint_box.visible = false
	var hint_vb: VBoxContainer = VBoxContainer.new()
	hint_vb.add_theme_constant_override("separation", 4)
	_hint_lbl = ThemeBuilder.make_label("", 11, Color("#E0F6FF"), true)
	hint_vb.add_child(_hint_lbl)
	_hint_tier2_btn = Button.new()
	_hint_tier2_btn.text = "Buka Hint Tingkat 2 (Susun Angka — Tanpa Bocoran)"
	_hint_tier2_btn.icon = PixelAtlas.get_icon("compass")
	ThemeBuilder.style_button(_hint_tier2_btn, "secondary", true)
	_hint_tier2_btn.add_theme_font_size_override("font_size", 10)
	_hint_tier2_btn.pressed.connect(func(): advance_hint_tier())
	hint_vb.add_child(_hint_tier2_btn)
	_hint_box.add_child(hint_vb)
	dvb.add_child(_hint_box)

	_full_toggle_btn = Button.new()
	_full_toggle_btn.text = "[+] Data Lengkap Neraca (5 Angka)"
	_full_toggle_btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
	_full_toggle_btn.flat = true
	_full_toggle_btn.add_theme_font_size_override("font_size", 10)
	_full_toggle_btn.add_theme_color_override("font_color", ThemeBuilder.TEXT_MUTED)
	_full_toggle_btn.pressed.connect(func():
		full_data_open = not full_data_open
		_full_grid.visible = full_data_open
		_full_toggle_btn.text = ("[-]" if full_data_open else "[+]") + " Data Lengkap Neraca (5 Angka)"
	)
	dvb.add_child(_full_toggle_btn)

	_full_grid = GridContainer.new()
	_full_grid.columns = 5
	_full_grid.visible = false
	_full_grid.add_theme_constant_override("h_separation", 6)
	var full_items: Array = [
		["Omzet", GameState.format_rp(total_rev)],
		["HPP", GameState.format_rp(total_cogs)],
		["Laba Kotor", GameState.format_rp(gross_profit)],
		["Saldo Kas", GameState.format_rp(GameState.kas)],
		["Target Bank", GameState.format_rp(cash_target)],
	]
	for fi in full_items:
		var fc: PanelContainer = ThemeBuilder.make_card(Color("#1E1410"), ThemeBuilder.WOOD_BEVEL, 4)
		fc.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var fvb: VBoxContainer = VBoxContainer.new()
		fvb.add_child(ThemeBuilder.make_label(str(fi[0]), 9, ThemeBuilder.TEXT_MUTED, false))
		fvb.add_child(ThemeBuilder.make_mono_label(str(fi[1]), 10, ThemeBuilder.GOLD_BRIGHT))
		fc.add_child(fvb)
		_full_grid.add_child(fc)
	dvb.add_child(_full_grid)

	d_card.add_child(dvb)
	ws.add_child(d_card)
	main_vb.add_child(ws)

	# 3. 4 Dynamic Distractor Cards (2x2 Grid)
	_cards_grid = GridContainer.new()
	_cards_grid.columns = 2
	_cards_grid.add_theme_constant_override("h_separation", 10)
	_cards_grid.add_theme_constant_override("v_separation", 8)
	_cards_grid.size_flags_vertical = Control.SIZE_EXPAND_FILL
	main_vb.add_child(_cards_grid)

	# 4. 2.8s Explanation Feedback Bar (Hidden until answered/timeout)
	_feedback_panel = ThemeBuilder.make_card(Color("#183329"), Color("#52B788"), 8)
	_feedback_panel.visible = false
	var fhb: HBoxContainer = HBoxContainer.new()
	fhb.add_theme_constant_override("separation", 10)
	_feedback_lbl = ThemeBuilder.make_label("", 11, Color("#F6ECD4"), true)
	_feedback_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	fhb.add_child(_feedback_lbl)
	_next_btn = Button.new()
	_next_btn.text = "Ronde Berikutnya →"
	ThemeBuilder.style_button(_next_btn, "primary")
	_next_btn.pressed.connect(func():
		SoundFX.click()
		advance_to_next_round(false)
	)
	fhb.add_child(_next_btn)
	_feedback_panel.add_child(fhb)
	main_vb.add_child(_feedback_panel)

	_render_round_ui()

func _make_cards(prefix: String, opts: Array) -> Array:
	var out: Array = []
	for i in range(opts.size()):
		var o: Dictionary = opts[i]
		out.append({
			"label": "%s %d%%" % [prefix, int(o["value"])],
			"sub": "Perhitungan Catatan #%d" % (i + 1),
			"value": int(o["value"]),
			"valid": bool(o["valid"]),
		})
	return out

func toggle_hint_formula() -> bool:
	if not active or locked:
		return false
	if hint_open_this_round:
		hint_open_this_round = false
		hint_level = 0
	else:
		hint_open_this_round = true
		hint_level = 1
	_sync_hint_box_ui()
	SoundFX.click()
	return hint_open_this_round

func advance_hint_tier() -> int:
	if not active or locked or q_index >= questions.size():
		return hint_level
	hint_open_this_round = true
	hint_level = mini(2, hint_level + 1)
	_sync_hint_box_ui()
	SoundFX.click()
	return hint_level

func _sync_hint_box_ui() -> void:
	if _hint_box == null or q_index >= questions.size():
		return
	var q: Dictionary = questions[q_index]
	_hint_box.visible = hint_open_this_round and hint_level > 0
	if _hint_btn != null:
		_hint_btn.text = "Tutup Hint" if hint_open_this_round else "Hint Rumus"
	if _hint_lbl != null:
		if hint_level >= 2:
			_hint_lbl.text = "Hint 1 (Rumus): %s\nHint 2: %s" % [str(q["formula_guide"]), str(q.get("step_guide", ""))]
		else:
			_hint_lbl.text = "Hint 1 (Rumus): %s" % str(q["formula_guide"])
	if _hint_tier2_btn != null:
		_hint_tier2_btn.visible = (hint_level == 1)

func toggle_read_pause() -> bool:
	if not active or locked:
		return false
	if read_pause_left > 0.0:
		read_pause_left = 0.0
		_update_pause_btn_ui()
		SoundFX.click()
		return false
	if read_pause_used_this_round:
		return false
	read_pause_used_this_round = true
	read_pause_left = read_pause_dur
	_update_pause_btn_ui()
	SoundFX.click()
	return true

func _update_pause_btn_ui() -> void:
	if _pause_btn == null:
		return
	if read_pause_left > 0.0:
		_pause_btn.disabled = false
		_pause_btn.text = "Jeda: %ds (Lanjut)" % int(ceil(read_pause_left))
		_pause_btn.icon = PixelAtlas.get_icon("play")
	elif read_pause_used_this_round:
		_pause_btn.disabled = true
		_pause_btn.text = "Jeda Terpakai"
		_pause_btn.icon = PixelAtlas.get_icon("pause")
	else:
		_pause_btn.disabled = false
		_pause_btn.text = "Jeda Baca (%ds)" % int(read_pause_dur)
		_pause_btn.icon = PixelAtlas.get_icon("pause")

func submit_answer(card_idx: int, instant_advance: bool = false) -> bool:
	if not active or locked or q_index >= questions.size():
		return false
	var q: Dictionary = questions[q_index]
	var cards: Array = q["cards"]
	if card_idx < 0 or card_idx >= cards.size():
		return false
	locked = true
	read_pause_left = 0.0
	_update_pause_btn_ui()

	var card: Dictionary = cards[card_idx]
	var is_ok: bool = bool(card["valid"])
	for c in _cards_grid.get_children():
		if c is Button:
			(c as Button).disabled = true

	if is_ok:
		correct_count += 1
		add_combo(1)
		if _score_lbl != null:
			_score_lbl.text = "BENAR: %d / %d" % [correct_count, questions.size()]
		var is_fin: bool = (q_index == questions.size() - 1) and (correct_count >= min_correct_to_win)
		_trigger_checkmate_strike(is_fin)
	else:
		reset_combo()
		_bryan_smug_t = 0.80
		SoundFX.mg_buzz()
		fx.trigger_shake(10.0, 3.0, 0.26)
		fx.spawn_particles(Vector2(626, 134), "bad", 10)
		fx.spawn_float(Vector2(626, 98), "MELESET!", Color("#FFB0B0"), 14)

	q_index += 1
	_show_round_feedback(q, is_ok, false)
	if instant_advance:
		advance_to_next_round(true)
	else:
		_feedback_timer = _feedback_read_sec
	return is_ok

func handle_question_timeout(instant_advance: bool = false) -> void:
	if not active or locked or q_index >= questions.size():
		return
	var q: Dictionary = questions[q_index]
	locked = true
	read_pause_left = 0.0
	reset_combo()
	_bryan_smug_t = 0.80
	SoundFX.mg_buzz()
	fx.trigger_shake(9.0, 3.0, 0.25)
	fx.spawn_float(Vector2(410, 96), "WAKTU SOAL HABIS!", Color("#FFB0B0"), 14)
	q_index += 1
	_show_round_feedback(q, false, true)
	if instant_advance:
		advance_to_next_round(true)
	else:
		_feedback_timer = _feedback_read_sec

func advance_to_next_round(instant_finish: bool = false) -> void:
	if _done:
		return
	_feedback_timer = -1.0
	if q_index >= questions.size():
		var won: bool = correct_count >= min_correct_to_win
		if won:
			SoundFX.mg_success(2)
			fx.trigger_impact_frame(0.076)
			fx.spawn_particles(Vector2(410, 118), "spark", 28)
			finish_game(
				true,
				{"correct_count": correct_count, "total_questions": questions.size()},
				"SKAKMAT %d/%d! KLAIM BRYAN RUNTUH!" % [correct_count, questions.size()],
				"Bu Ratna mengesahkan pembukuan Kedai Kopi Hok Seng!",
				instant_finish
			)
		else:
			SoundFX.mg_buzz()
			finish_game(
				false,
				{"correct_count": correct_count, "total_questions": questions.size()},
				"VERIFIKASI GAGAL (%d/%d)" % [correct_count, questions.size()],
				"Data gagal dipertahankan di hadapan Komite Bank Nusantara.",
				instant_finish
			)
		return
	locked = false
	_render_round_ui()

func _trigger_checkmate_strike(is_final_win: bool) -> void:
	_glasses_glint_t = 0.25
	_awen_point_t = 0.80
	_ratna_gavel_t = 1.0
	SoundFX.gavel_slam()
	SoundFX.anime_cut_in()
	SoundFX.mg_whoosh(1)
	_cut_in_t = 0.001
	_cut_in_title = "SKAKMAT FINAL!!" if is_final_win else "SKAKMAT DATA!!"
	_projectile = {"x": 202.0, "y": 132.0, "target_x": 626.0, "is_final": is_final_win}
	fx.spawn_smear(Vector2(410, 96), PI * 0.5, "gavel", Color("#F4DC9A"), 0.22)
	fx.spawn_float(Vector2(410, 56), "DATA VALID! (%d/%d)" % [correct_count, questions.size()], Color("#8BF5CB"), 14)

func _show_round_feedback(q: Dictionary, is_correct: bool, is_timeout: bool) -> void:
	if _feedback_panel == null:
		return
	var is_last: bool = q_index >= questions.size()
	var head: String = ("[WAKTU HABIS] Jawaban tepat: %s." % str(q["real_answer_text"])) if is_timeout else (
		("[TEPAT] Hasilnya memang %s." % str(q["real_answer_text"])) if is_correct else ("[BELUM PAS] Jawaban tepat: %s." % str(q["real_answer_text"]))
	)
	_feedback_lbl.text = "%s\nHitungan: %s" % [head, str(q["explain_line"])]
	_next_btn.text = "Lihat Hasil →" if is_last else "Ronde Berikutnya →"
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = Color("#183329") if is_correct else Color("#3B1A1A")
	sb.border_color = Color("#52B788") if is_correct else Color("#E85D5D")
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(6)
	sb.set_content_margin_all(8)
	_feedback_panel.add_theme_stylebox_override("panel", sb)
	_feedback_panel.visible = true

func _render_round_ui() -> void:
	if q_index >= questions.size():
		return
	var q: Dictionary = questions[q_index]
	time_left = max_q_dur
	read_pause_left = 0.0
	read_pause_used_this_round = false
	hint_open_this_round = false
	hint_level = 0
	_update_pause_btn_ui()
	_sync_hint_box_ui()
	if _feedback_panel != null:
		_feedback_panel.visible = false
	if _round_title_lbl != null:
		_round_title_lbl.text = str(q["title"])
	if _bryan_lbl != null:
		_bryan_lbl.text = "Bryan: \"%s\"" % str(q["bryan_claim"])
	if _ratna_lbl != null:
		_ratna_lbl.text = "Bu Ratna: \"%s\"" % str(q["ratna_prompt"])

	if _key_metrics_hb != null:
		for c in _key_metrics_hb.get_children():
			c.queue_free()
		for m in q["key_metrics"]:
			var mc: PanelContainer = ThemeBuilder.make_card(Color("#1E1410"), ThemeBuilder.BRASS, 6)
			mc.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			var mvb: VBoxContainer = VBoxContainer.new()
			mvb.add_theme_constant_override("separation", 2)
			mvb.add_child(ThemeBuilder.make_label(str(m["label"]) + "  [FOKUS]", 10, ThemeBuilder.TEXT_MUTED, false))
			mvb.add_child(ThemeBuilder.make_mono_label(str(m["value"]), 14, m["tone"] as Color))
			mc.add_child(mvb)
			_key_metrics_hb.add_child(mc)

	if _cards_grid != null:
		for c in _cards_grid.get_children():
			c.queue_free()
		var cards: Array = q["cards"]
		for idx in range(cards.size()):
			var cd: Dictionary = cards[idx]
			var btn: Button = Button.new()
			btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
			btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			btn.custom_minimum_size = Vector2(0, 56)
			btn.text = "[%d] %s\n%s" % [idx + 1, str(cd["label"]), str(cd["sub"])]
			btn.icon = PixelAtlas.get_icon("chart")
			ThemeBuilder.style_button(btn, "secondary")
			btn.add_theme_font_size_override("font_size", 12)
			var ci: int = idx
			btn.pressed.connect(func(): submit_answer(ci))
			_cards_grid.add_child(btn)

	if hud != null:
		hud.max_duration = max_q_dur
		hud.update_timer(time_left, 0.0)

func _unhandled_input(event: InputEvent) -> void:
	if not active or locked or not visible:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var kc: Key = event.keycode
		if kc >= KEY_1 and kc <= KEY_4:
			submit_answer(int(kc) - int(KEY_1))
			get_viewport().set_input_as_handled()
		elif kc == KEY_H:
			toggle_hint_formula()
			get_viewport().set_input_as_handled()
		elif kc == KEY_P:
			toggle_read_pause()
			get_viewport().set_input_as_handled()

func _process(delta: float) -> void:
	if _banner_timer >= 0.0:
		_banner_timer -= delta
		if _banner_timer <= 0.0:
			_banner_timer = -1.0
			completed.emit(_pending_won, _pending_extra)
		return
	if not active:
		return

	var sim_dt: float = fx.step(delta)
	_tick_courtroom_fx(sim_dt, delta)

	if _feedback_timer >= 0.0:
		_feedback_timer -= delta
		if _feedback_timer <= 0.0:
			advance_to_next_round(false)
		return

	if not locked:
		if read_pause_left > 0.0:
			read_pause_left = maxf(0.0, read_pause_left - delta)
			_update_pause_btn_ui()
			if hud != null:
				hud.timer_lbl.text = "JEDA %ds" % int(ceil(read_pause_left)) if read_pause_left > 0.0 else "%.0fs" % ceil(time_left)
				hud.timer_lbl.add_theme_color_override("font_color", Color("#8CB8DE") if read_pause_left > 0.0 else Color("#52B788"))
		else:
			time_left = maxf(0.0, time_left - delta)
			if hud != null:
				hud.update_timer(time_left, delta)
			if time_left <= 0.0:
				handle_question_timeout(false)

func _tick_courtroom_fx(sim_dt: float, raw_dt: float) -> void:
	_elapsed += sim_dt
	if _glasses_glint_t > 0.0:
		_glasses_glint_t = maxf(0.0, _glasses_glint_t - raw_dt)
	if _awen_point_t > 0.0:
		_awen_point_t = maxf(0.0, _awen_point_t - sim_dt)
	if _bryan_hit_t > 0.0:
		_bryan_hit_t = maxf(0.0, _bryan_hit_t - sim_dt)
	if _bryan_smug_t > 0.0:
		_bryan_smug_t = maxf(0.0, _bryan_smug_t - sim_dt)
	if _ratna_gavel_t > 0.0:
		_ratna_gavel_t = maxf(0.0, _ratna_gavel_t - raw_dt * 2.2)
	if _cut_in_t > 0.0:
		_cut_in_t += raw_dt
		if _cut_in_t >= _cut_in_dur:
			_cut_in_t = 0.0

	if randf() < sim_dt * 4.5:
		_mug_steam.append({"pos": Vector2(76.0 + randf() * 6.0, 140.0), "vel": Vector2(2.0 + randf() * 4.0, -14.0), "life": 1.0})
	for i in range(_mug_steam.size() - 1, -1, -1):
		var sp: Dictionary = _mug_steam[i]
		sp["life"] = float(sp["life"]) - sim_dt * 1.1
		sp["pos"] = (sp["pos"] as Vector2) + (sp["vel"] as Vector2) * sim_dt
		if float(sp["life"]) <= 0.0:
			_mug_steam.remove_at(i)

	if not _projectile.is_empty():
		_projectile["x"] = float(_projectile["x"]) + raw_dt * 1500.0
		if float(_projectile["x"]) >= float(_projectile["target_x"]):
			var is_fin: bool = bool(_projectile["is_final"])
			_projectile.clear()
			_bryan_hit_t = 1.30 if is_fin else 0.85
			SoundFX.hit()
			fx.trigger_hitstop(80.0 if is_fin else 60.0)
			fx.trigger_shake(13.0 if is_fin else 9.0, -3.0, 0.30 if is_fin else 0.22)
			fx.trigger_zoom_punch(0.068 if is_fin else 0.04)
			fx.trigger_flash(Color("#F4DC9A"), 0.12)
			fx.trigger_impact_frame(0.075 if is_fin else 0.055)
			fx.spawn_particles(Vector2(626, 134), "spark", 24 if is_fin else 15)
			fx.spawn_particles(Vector2(626, 144), "paper", 10)
			_impacts.append({"pos": Vector2(626, 98), "text": "SKAKMAT!" if is_fin else "VALID!", "life": 0.90, "max_life": 0.90, "big": is_fin})

	for i in range(_impacts.size() - 1, -1, -1):
		var im: Dictionary = _impacts[i]
		im["life"] = float(im["life"]) - raw_dt
		im["pos"] = (im["pos"] as Vector2) + Vector2(0, -18.0 * raw_dt)
		if float(im["life"]) <= 0.0:
			_impacts.remove_at(i)

	if _court_spot_light != null:
		_court_spot_light.energy = 1.65 if _ratna_gavel_t > 0.2 else (1.16 + sin(_elapsed * 2.5) * 0.06)
	if _awen_lamp_light != null:
		_awen_lamp_light.energy = 1.35 if _awen_point_t > 0.0 else 0.94
	if _bryan_lamp_light != null:
		_bryan_lamp_light.energy = 1.35 if _bryan_smug_t > 0.0 else (0.55 if _bryan_hit_t > 0.0 else 0.88)

	if _stage_rig != null:
		var ratio: float = clampf(time_left / maxf(1.0, max_q_dur), 0.0, 1.0)
		var is_urg: bool = (read_pause_left <= 0.0) and (time_left <= 8.0) and (time_left > 0.0)
		var t_lbl: String = ("JEDA %ds" % int(ceil(read_pause_left))) if read_pause_left > 0.0 else ("%.1fs" % time_left)
		_stage_rig.sync_from_feel(fx, raw_dt, ratio, is_urg, t_lbl)

func _draw_fx_overlay(canvas: Node2D) -> void:
	fx.render(canvas, STAGE_W, STAGE_H, true)
	if combo >= 2:
		MinigameVisualKit.draw_diegetic_combo_meter(canvas, Vector2(STAGE_W * 0.5, 184.0), combo)

func _draw_stage(canvas: Node2D) -> void:
	var font: Font = ThemeBuilder.get_font_mono()

	# 1. Formal Bank Chamber Backdrop + Tall Arched Windows + Mahogany Paneling
	MinigameVisualKit.draw_mood_backdrop(canvas, STAGE_W, STAGE_H, "bank", _elapsed)
	for wx in [118.0, 616.0]:
		canvas.draw_rect(Rect2(wx - 4, 14, 92, 110), Color("#1D1D2E"))
		canvas.draw_rect(Rect2(wx, 18, 84, 102), Color("#334B69"))
		canvas.draw_rect(Rect2(wx + 6, 24, 72, 90), Color("#6E95BC"))
		canvas.draw_rect(Rect2(wx + 40, 18, 4, 102), Color("#1E2836"))
		canvas.draw_rect(Rect2(wx, 66, 84, 4), Color("#1E2836"))

	canvas.draw_rect(Rect2(0, 104, STAGE_W, STAGE_H - 104), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(0, 108, STAGE_W, STAGE_H - 108), Color("#4E2B1E"))
	canvas.draw_rect(Rect2(0, 108, STAGE_W, 7), Color("#6E3F2B"))
	for px in range(20, int(STAGE_W) - 20, 86):
		canvas.draw_rect(Rect2(float(px), 120, 74, 44), Color("#3B1F15"))
		canvas.draw_rect(Rect2(float(px) + 3, 123, 68, 38), Color("#5E3424"))

	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(326, 10, 168, 42), Color("#2B1A15"), MinigameVisualKit.WOOD_FRAME, Color("#D9A441"), false)
	canvas.draw_string(font, Vector2(330, 28), "BANK NUSANTARA", HORIZONTAL_ALIGNMENT_CENTER, 160, 10, Color("#F4DC9A"))
	canvas.draw_string(font, Vector2(330, 42), "SIDANG KOMITE KREDIT", HORIZONTAL_ALIGNMENT_CENTER, 160, 9, Color("#90B4D8"))

	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(314, 118, 192, 50), Color("#4E2B1E"), MinigameVisualKit.OUTLINE_PRIMARY, Color("#8C5338"), false)
	canvas.draw_rect(Rect2(326, 130, 168, 3), Color("#D9A441"))
	canvas.draw_rect(Rect2(396, 112, 28, 7), Color("#8C5338"))

	for dx in [56.0, 536.0]:
		MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(dx, 150, 228, 50), Color("#4E2B1E"), MinigameVisualKit.OUTLINE_PRIMARY, Color("#8C5338"), false)
		var lx: float = dx + 178.0 if dx < 200.0 else dx + 22.0
		canvas.draw_rect(Rect2(lx, 134, 28, 16), MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(Rect2(lx + 2, 136, 24, 9), Color("#1E5C48"))
		canvas.draw_rect(Rect2(lx + 4, 137, 20, 3), Color("#52B788"))
		canvas.draw_rect(Rect2(lx + 11, 145, 6, 7), Color("#D9A441"))

	canvas.draw_rect(Rect2(72, 138, 14, 14), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(74, 140, 10, 10), Color("#F4E7CB"))
	for sp in _mug_steam:
		var p: Vector2 = sp["pos"] as Vector2
		canvas.draw_rect(Rect2(p.x, p.y, 3, 3), Color(0.96, 0.91, 0.80, float(sp["life"]) * 0.45))

	# 2. Chibi Characters: Bu Ratna (Center), Awen (Left), Bryan (Right)
	_draw_ratna(canvas, Vector2(410, 96))
	_draw_awen(canvas, Vector2(166, 130))
	var bx: float = 644.0 + (sin(_elapsed * 58.0) * 5.0 if _bryan_hit_t > 0.0 else 0.0)
	_draw_bryan(canvas, Vector2(bx, 130))
	if _bryan_hit_t > 0.0:
		MinigameVisualKit.draw_orbiting_stars(canvas, Vector2(644, 88), 28.0, 8.0, _elapsed, 3)

	# 3. Portrait Medallions & Desk Nameplates
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(22, 10, 48, 48), Color("#1E2836"), MinigameVisualKit.WOOD_FRAME, Color("#52B788"), false)
	if _awen_tex != null:
		canvas.draw_texture_rect(_awen_tex, Rect2(25, 13, 42, 42), false)
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(STAGE_W - 70, 10, 48, 48), Color("#1E2836"), MinigameVisualKit.WOOD_FRAME, Color("#C93B3B") if _bryan_hit_t > 0.0 else Color("#D94E8A"), false)
	if _bryan_tex != null:
		canvas.draw_texture_rect(_bryan_tex, Rect2(STAGE_W - 67, 13, 42, 42), false)

	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(108, 168, 120, 22), Color("#1E3A2F"), MinigameVisualKit.WOOD_FRAME, Color("#52B788"), false)
	canvas.draw_string(font, Vector2(110, 183), "AWEN • HOK SENG", HORIZONTAL_ALIGNMENT_CENTER, 116, 10, Color("#C9FFE2"))
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(584, 168, 124, 22), Color("#3A1E2F"), MinigameVisualKit.WOOD_FRAME, Color("#D94E8A"), false)
	canvas.draw_string(font, Vector2(586, 183), "BRYAN • PENGGUGAT", HORIZONTAL_ALIGNMENT_CENTER, 120, 10, Color("#FBCFE8"))

	# 4. Projectile, Impact Starbursts & Cut-In Band
	if not _projectile.is_empty():
		var px: float = float(_projectile["x"])
		var py: float = float(_projectile["y"])
		canvas.draw_rect(Rect2(px - 100, py - 7, 100, 14), Color(0.85, 0.64, 0.25, 0.58))
		MinigameVisualKit.draw_comic_starburst(canvas, Vector2(px, py), 20.0, 10.0, 8, Color("#F4DC9A"), Color("#52B788"))

	for im in _impacts:
		var p: Vector2 = im["pos"] as Vector2
		var big: bool = bool(im["big"])
		MinigameVisualKit.draw_comic_starburst(canvas, p + Vector2(0, 8), 46.0 if big else 32.0, 20.0 if big else 15.0, 10, Color("#F4DC9A"), Color("#C93B3B"))
		canvas.draw_string(font, p + Vector2(-56, 13), str(im["text"]), HORIZONTAL_ALIGNMENT_CENTER, 112, 13 if big else 11, Color("#FFF9EB"))

	if _cut_in_t > 0.0:
		var prog: float = clampf(_cut_in_t / _cut_in_dur, 0.0, 1.0)
		var alpha: float = sin(prog * PI)
		canvas.draw_rect(Rect2(0, 70, STAGE_W, 54), Color(0.12, 0.36, 0.28, 0.88 * alpha))
		canvas.draw_rect(Rect2(0, 68, STAGE_W, 3), Color(0.96, 0.86, 0.60, alpha))
		canvas.draw_rect(Rect2(0, 124, STAGE_W, 3), Color(0.96, 0.86, 0.60, alpha))
		canvas.draw_string(font, Vector2(0, 103), _cut_in_title, HORIZONTAL_ALIGNMENT_CENTER, STAGE_W, 20, Color(1.0, 0.96, 0.85, alpha))

	canvas.draw_rect(Rect2(0, 0, 14, STAGE_H), Color(0.09, 0.06, 0.07, 0.84))
	canvas.draw_rect(Rect2(STAGE_W - 14, 0, 14, STAGE_H), Color(0.09, 0.06, 0.07, 0.84))

func _draw_awen(canvas: Node2D, pos: Vector2) -> void:
	var lean: float = 7.0 if _awen_point_t > 0.0 else 0.0
	var p: Vector2 = Vector2(round(pos.x + lean), round(pos.y))
	canvas.draw_rect(Rect2(p.x - 14, p.y - 6, 28, 28), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(p.x - 12, p.y - 4, 24, 24), Color("#F4E7CB"))
	canvas.draw_rect(Rect2(p.x - 8, p.y - 2, 16, 22), Color("#246E54"))
	canvas.draw_rect(Rect2(p.x + (14.0 if _awen_point_t > 0.0 else 9.0), p.y - 2, 10, 6), Color("#F2C6A0"))
	canvas.draw_rect(Rect2(p.x - 12, p.y - 28, 24, 22), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(p.x - 10, p.y - 24, 20, 16), Color("#F2C6A0"))
	canvas.draw_rect(Rect2(p.x - 11, p.y - 28, 22, 7), Color("#2A1A14"))
	canvas.draw_rect(Rect2(p.x - 7, p.y - 19, 7, 5), Color("#2A1A14"))
	canvas.draw_rect(Rect2(p.x + 2, p.y - 19, 7, 5), Color("#2A1A14"))
	canvas.draw_rect(Rect2(p.x - 6, p.y - 18, 5, 3), Color("#BAE6FD"))
	canvas.draw_rect(Rect2(p.x + 3, p.y - 18, 5, 3), Color("#BAE6FD"))
	if _glasses_glint_t > 0.0:
		canvas.draw_rect(Rect2(p.x + 4, p.y - 22, 2, 10), Color("#FFF9E4"))
		canvas.draw_rect(Rect2(p.x, p.y - 18, 10, 2), Color("#FFF9E4"))

func _draw_ratna(canvas: Node2D, pos: Vector2) -> void:
	var p: Vector2 = Vector2(round(pos.x), round(pos.y))
	canvas.draw_rect(Rect2(p.x - 15, p.y - 4, 30, 26), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(p.x - 13, p.y - 2, 26, 22), Color("#1D3557"))
	canvas.draw_rect(Rect2(p.x - 4, p.y - 2, 8, 12), Color("#F4E7CB"))
	canvas.draw_rect(Rect2(p.x - 2, p.y + 4, 4, 4), Color("#D9A441"))
	canvas.draw_rect(Rect2(p.x - 11, p.y - 26, 22, 22), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(p.x - 9, p.y - 22, 18, 16), Color("#F0C09A"))
	canvas.draw_rect(Rect2(p.x - 10, p.y - 27, 20, 7), Color("#2A1A14"))
	canvas.draw_rect(Rect2(p.x - 5, p.y - 31, 10, 5), Color("#2A1A14"))
	canvas.draw_rect(Rect2(p.x - 5, p.y - 16, 3, 3), Color("#2A1A14"))
	canvas.draw_rect(Rect2(p.x + 2, p.y - 16, 3, 3), Color("#2A1A14"))
	var gy: float = -18.0 if _ratna_gavel_t > 0.55 else (6.0 if _ratna_gavel_t > 0.0 else -6.0)
	canvas.draw_rect(Rect2(p.x + 14, p.y + gy, 4, 16), Color("#8C5338"))
	canvas.draw_rect(Rect2(p.x + 8, p.y + gy - 5, 16, 7), Color("#6E3F2B"))
	canvas.draw_rect(Rect2(p.x + 11, p.y + gy - 5, 2, 7), Color("#D9A441"))

func _draw_bryan(canvas: Node2D, pos: Vector2) -> void:
	var p: Vector2 = Vector2(round(pos.x), round(pos.y))
	canvas.draw_rect(Rect2(p.x - 15, p.y - 6, 30, 28), Color("#1D1D2E"))
	canvas.draw_rect(Rect2(p.x - 13, p.y - 4, 26, 24), Color("#2B2338"))
	canvas.draw_rect(Rect2(p.x - 3, p.y - 2, 6, 18), Color("#D94E8A"))
	canvas.draw_rect(Rect2(p.x - 12, p.y - 28, 24, 22), Color("#1D1D2E"))
	canvas.draw_rect(Rect2(p.x - 10, p.y - 24, 20, 16), Color("#E8B796"))
	canvas.draw_rect(Rect2(p.x - 11, p.y - 29, 22, 8), Color("#2A1A14"))
	if _bryan_hit_t > 0.0:
		canvas.draw_rect(Rect2(p.x - 8, p.y - 19, 6, 6), Color("#FFF5DC"))
		canvas.draw_rect(Rect2(p.x + 2, p.y - 19, 6, 6), Color("#FFF5DC"))
		canvas.draw_rect(Rect2(p.x - 6, p.y - 17, 2, 2), Color("#2A1A14"))
		canvas.draw_rect(Rect2(p.x + 4, p.y - 17, 2, 2), Color("#2A1A14"))
		canvas.draw_rect(Rect2(p.x + 10, p.y - 22, 3, 6), Color("#7DD3FC"))
	else:
		canvas.draw_rect(Rect2(p.x - 9, p.y - 19, 8, 5), Color("#1D1D2E"))
		canvas.draw_rect(Rect2(p.x + 1, p.y - 19, 8, 5), Color("#1D1D2E"))
		canvas.draw_rect(Rect2(p.x - 7, p.y - 18, 3, 1), Color("#D94E8A"))
		canvas.draw_rect(Rect2(p.x + 3, p.y - 18, 3, 1), Color("#D94E8A"))
