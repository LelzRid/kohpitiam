class_name MgDay3Ormas
extends MinigameShared.BaseMinigame
## HARI 3: DUEL & HAJAR KLAIM ORMAS — Golden Hour Pixel Duel Stage, Live Rp1.200.000 HP Drop,
## 4 Neutral Legal Evidence Cards, Gavel Smear, Team Rocket Twinkle & Lose Dilemma Choice!

const STAGE_W: float = 820.0
const STAGE_H: float = 216.0

const HIT_SHOUTS: Array = [
	"ADUH! SAKIT PASALNYA!",
	"AMPUN BANG, JANGAN PAKE DATA!",
	"WADUH KENA STEMPEL!",
	"AMPUN KABURRR!",
]

var items: Array = []
var args: Array = []
var selected_id: String = "keamanan"
var total_claim_initial: int = 1200000
var hit_count: int = 0
var dilemma_open: bool = false

var _cfg: Dictionary = {}
var _elapsed: float = 0.0
var _awen_dash: float = 0.0
var _awen_windup: float = 0.0
var _glasses_glint_t: float = 0.0
var _ormas_hit_t: float = 0.0
var _ormas_recoil_x: float = 0.0
var _ormas_ko: bool = false
var _ormas_ko_t: float = 0.0
var _ormas_fly: Vector2 = Vector2.ZERO
var _ormas_spin: float = 0.0
var _ormas_shout: String = "Bayar Rp1,2jt dek! Jangan pelit!"
var _awen_shout: String = "Cek berkas hukumku!"
var _cut_in_t: float = 0.0
var _cut_in_dur: float = 0.56
var _cut_in_title: String = "OBJECTION!!"
var _projectile: Dictionary = {}
var _impacts: Array = []
var _steam_puffs: Array = []

var _stage_rig: MinigameVisualKit.NativeStageRig = null
var _items_box: VBoxContainer = null
var _args_box: VBoxContainer = null
var _sum_lbl: Label = null
var _claim_badge: Label = null
var _fb_lbl: Label = null
var _dilemma_overlay: Control = null
var _awen_tex: Texture2D = null
var _ormas_tex: Texture2D = null

func get_stage_rig() -> MinigameVisualKit.NativeStageRig:
	return _stage_rig

func _ready() -> void:
	_cfg = BalanceConfig.MINIGAME_BALANCE["day3_ormas"]
	setup_shell(
		"day3_ormas",
		"HARI 3 — PATAHKAN PROPOSAL FIKTIF ORMAS DENGAN BUKTI HUKUM!",
		"Pilih pos tagihan di kiri [W/S], lalu cocokkan dengan 1 bukti hukum netral di kanan [1–4]! Salah bukti -%ds." % int(_cfg.get("wrong_match_time_penalty_sec", 1)),
		float(_cfg.get("duration_sec", 48.0)),
		float(_cfg.get("urgent_sec", 8.0)),
		"gold"
	)

	items = [
		{"id": "keamanan", "label": "Iuran Keamanan Kawasan", "amount": 500000, "cleared": false},
		{"id": "jalan", "label": "Biaya Koordinasi Jalan", "amount": 300000, "cleared": false},
		{"id": "bersih", "label": "Dana Pembinaan Kebersihan", "amount": 250000, "cleared": false},
		{"id": "rokok", "label": "Uang Rokok & Stempel", "amount": 150000, "cleared": false},
	]
	total_claim_initial = 0
	for it in items:
		total_claim_initial += int(it["amount"])
	selected_id = str(items[0]["id"])

	# Neutral legal evidence cards — zero answer leaks or color spoilers
	args = MinigameShared.shuffle_array([
		{
			"match_id": "bersih",
			"icon_id": "scroll",
			"title": "Kwitansi Retribusi TPS Kelurahan",
			"desc": "Bukti lunas layanan pengangkutan sampah & sanitasi pasar resmi bulan berjalan.",
		},
		{
			"match_id": "keamanan",
			"icon_id": "clipboard",
			"title": "NIB & Jadwal Siskamling RW 04",
			"desc": "Legalitas usaha mikro serta kontribusi pos jaga malam resmi bersama pengurus lingkungan.",
		},
		{
			"match_id": "rokok",
			"icon_id": "journal",
			"title": "Buku Besar Kas & Standar Audit Nota",
			"desc": "Aturan akuntansi kedai: setiap kas keluar wajib disertai faktur/kwitansi resmi.",
		},
		{
			"match_id": "jalan",
			"icon_id": "ledger",
			"title": "Perda Ketertiban Umum & Akses Fasum",
			"desc": "Regulasi daerah bahwa trotoar dan jalur lintas umum bebas pungutan pribadi.",
		},
	])

	_awen_tex = GameData.get_portrait_texture("awen")
	_ormas_tex = GameData.get_portrait_texture("ormas")

	# Top Golden Hour Visual Battle Stage (NativeStageRig: Camera2D shake/zoom + GPUParticles2D burst + Hitstop Shader)
	var stage_card: PanelContainer = ThemeBuilder.make_card(Color("#1A110C"), ThemeBuilder.BRASS, 4)
	_stage_rig = MinigameVisualKit.NativeStageRig.new(Vector2(STAGE_W, STAGE_H), true, "gold")
	_stage_rig.custom_minimum_size = Vector2(780, 198)
	_stage_rig.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	if _stage_rig.diegetic_timer != null:
		# Place diegetic timer cleanly in bottom-left away from Awen medallion & Ormas HP bar
		_stage_rig.diegetic_timer.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
		_stage_rig.diegetic_timer.offset_left = 14.0
		_stage_rig.diegetic_timer.offset_right = 188.0
		_stage_rig.diegetic_timer.offset_top = -24.0
		_stage_rig.diegetic_timer.offset_bottom = -8.0
	_stage_rig.stage_draw.connect(_draw_stage)
	_stage_rig.overlay_draw.connect(_draw_fx_overlay)
	fx.attach_rig(_stage_rig)
	stage_card.add_child(_stage_rig)
	main_vb.add_child(stage_card)

	# Bottom Dual-Column Proposal & Evidence Dossier Layout
	var cols: HBoxContainer = HBoxContainer.new()
	cols.size_flags_vertical = Control.SIZE_EXPAND_FILL
	cols.add_theme_constant_override("separation", 12)

	# Left: Aged Proposal Paper Sheet + Read-Only Legal Archive
	var left_card: PanelContainer = ThemeBuilder.make_card(Color("#F2E5C6"), Color("#7A4A28"), 10)
	left_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_card.size_flags_stretch_ratio = 0.96
	var lvb: VBoxContainer = VBoxContainer.new()
	lvb.add_theme_constant_override("separation", 5)

	var phead: HBoxContainer = HBoxContainer.new()
	var pt: HBoxContainer = PixelAtlas.make_icon_label_row("scroll", "PROPOSAL DANA ORMAS", 13, Color("#3B2112"), 15)
	pt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_claim_badge = ThemeBuilder.make_mono_label("KLAIM: %s" % GameState.format_rp(total_claim_initial), 12, Color("#B8332A"))
	phead.add_child(pt)
	phead.add_child(_claim_badge)
	lvb.add_child(phead)

	_items_box = VBoxContainer.new()
	_items_box.add_theme_constant_override("separation", 4)
	lvb.add_child(_items_box)

	var sum_hb: HBoxContainer = HBoxContainer.new()
	var sum_t: Label = ThemeBuilder.make_label("SISA TAGIHAN:", 12, Color("#3B2112"), false)
	sum_t.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_sum_lbl = ThemeBuilder.make_mono_label(GameState.format_rp(total_claim_initial), 13, Color("#B8332A"))
	sum_hb.add_child(sum_t)
	sum_hb.add_child(_sum_lbl)
	lvb.add_child(sum_hb)

	var arch: PanelContainer = ThemeBuilder.make_card(Color("#E3CE9E"), Color("#8C5834"), 6)
	var avb: VBoxContainer = VBoxContainer.new()
	avb.add_theme_constant_override("separation", 2)
	avb.add_child(PixelAtlas.make_icon_label_row("compass", "ARSIP LEGAL KEDAI (READ-ONLY)", 10, Color("#4A2B18"), 12))
	avb.add_child(ThemeBuilder.make_label("• NIB Mikro: Aktif  • Siskamling RW 04: Lunas\n• Retribusi TPS: Lunas  • Kas: Wajib Faktur", 10, Color("#2C1B12"), true))
	arch.add_child(avb)
	lvb.add_child(arch)
	left_card.add_child(lvb)
	cols.add_child(left_card)

	# Right: 4 Neutral Legal Evidence Cards + Feedback Strip
	var rvb: VBoxContainer = VBoxContainer.new()
	rvb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	rvb.size_flags_stretch_ratio = 1.12
	rvb.add_theme_constant_override("separation", 5)

	var rhead: HBoxContainer = HBoxContainer.new()
	var rt: HBoxContainer = PixelAtlas.make_icon_label_row("ledger", "PILIH BUKTI HUKUM UNTUK POS TERPILIH:", 12, ThemeBuilder.GOLD_BRIGHT, 14)
	rt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	rhead.add_child(rt)
	rhead.add_child(ThemeBuilder.make_mono_label("[W/S] POS • [1-4] BUKTI", 11, ThemeBuilder.TEXT_MUTED))
	rvb.add_child(rhead)

	_args_box = VBoxContainer.new()
	_args_box.add_theme_constant_override("separation", 5)
	_args_box.size_flags_vertical = Control.SIZE_EXPAND_FILL
	rvb.add_child(_args_box)

	var fbhb: HBoxContainer = HBoxContainer.new()
	fbhb.add_theme_constant_override("separation", 8)
	fbhb.add_child(ThemeBuilder.make_portrait("awen", Vector2(28, 28)))
	_fb_lbl = ThemeBuilder.make_label("Pilih pos tagihan di kiri, lalu cocokan dengan dokumen hukum yang relevan di kanan!", 11, ThemeBuilder.TEXT_LIGHT, true)
	_fb_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	fbhb.add_child(_fb_lbl)
	rvb.add_child(fbhb)

	cols.add_child(rvb)
	main_vb.add_child(cols)

	_rebuild_cards()

func get_remaining_claim() -> int:
	var rem: int = 0
	for it in items:
		if not bool(it["cleared"]):
			rem += int(it["amount"])
	return rem

func select_item(item_id: String) -> bool:
	if not active or dilemma_open:
		return false
	for it in items:
		if str(it["id"]) == item_id and not bool(it["cleared"]):
			selected_id = item_id
			SoundFX.click()
			_rebuild_cards()
			return true
	return false

func submit_arg(match_id: String, instant_finish: bool = false) -> bool:
	if not active or dilemma_open:
		return false
	var target_item: Dictionary = {}
	for it in items:
		if str(it["id"]) == selected_id:
			target_item = it
			break
	if target_item.is_empty() or bool(target_item.get("cleared", false)):
		return false

	if match_id == selected_id:
		target_item["cleared"] = true
		add_combo(1)
		var next_id: String = ""
		for it in items:
			if not bool(it["cleared"]):
				next_id = str(it["id"])
				break
		var is_final: bool = next_id.is_empty()
		_launch_strike(int(target_item["amount"]), is_final)
		if _fb_lbl != null:
			_fb_lbl.text = "[TELAK] %s gugur jadi Rp0!" % str(target_item["label"])
			_fb_lbl.add_theme_color_override("font_color", Color("#8BF5CB"))
		if is_final:
			_rebuild_cards()
			SoundFX.mg_success(2)
			finish_game(
				true,
				{"headline": "K.O.! Oknum Ormas Kabur Terbirit-Birit!"},
				"K.O.! PROPOSAL FIKTIF GUGUR!",
				"Oknum Ormas kabur terbirit-birit kena pasal hukum!",
				instant_finish
			)
			return true
		selected_id = next_id
		_rebuild_cards()
		return true

	# Wrong legal evidence match (no answer spoiler!)
	reset_combo()
	var pen: float = float(_cfg.get("wrong_match_time_penalty_sec", 1.0))
	var min_t: float = float(_cfg.get("min_time_after_penalty_sec", 1.0))
	time_left = maxf(min_t, time_left - pen)
	if hud != null:
		hud.update_timer(time_left, 0.0)
	SoundFX.mg_buzz()
	fx.trigger_shake(9.0, 2.0, 0.24)
	fx.trigger_zoom_punch(0.018, 0.028)
	fx.trigger_flash(Color("#EF4444"), 0.16)
	fx.trigger_squash("ormas", 1.14, 0.88, 0.20)
	fx.spawn_particles(Vector2(616, 118), "bad", 10)
	fx.spawn_float(Vector2(616, 86), "-%.0fs" % pen, Color("#FFB0B0"), 15)
	_ormas_shout = "HEHE! SALAH PASAL DEK!"
	if _fb_lbl != null:
		_fb_lbl.text = "[SALAH] Bukti belum sesuai pos tagihan terpilih! Cermati arsip legal kedai (-%.0f detik)" % pen
		_fb_lbl.add_theme_color_override("font_color", Color("#FFB0B0"))
	return false

func _launch_strike(dmg_amount: int, is_final: bool) -> void:
	_awen_windup = 0.0
	_glasses_glint_t = 0.24
	_awen_dash = 1.0
	_awen_shout = "FINAL SKAKMAT!" if is_final else "OBJECTION!"
	fx.trigger_squash("awen", 1.24, 0.80, 0.22)
	SoundFX.anime_cut_in()
	SoundFX.mg_whoosh(1)
	_cut_in_t = 0.001
	_cut_in_title = "FINAL K.O.!!" if is_final else "OBJECTION!!"
	_projectile = {
		"x": 204.0,
		"y": 122.0,
		"target_x": 608.0,
		"dmg": dmg_amount,
		"is_final": is_final,
	}
	fx.spawn_smear(Vector2(260, 120), 0.0, "gavel", Color("#FAD4A6"), 0.22)
	fx.spawn_float(Vector2(410, 62), "PASAL TELAK! -%drb" % int(round(float(dmg_amount) / 1000.0)), Color("#8BF5CB"), 14)

func trigger_timeout_loss() -> void:
	if _done or dilemma_open:
		return
	active = false
	dilemma_open = true
	SoundFX.mg_buzz()
	fx.trigger_shake(11.0, 4.0, 0.30)
	_show_lose_dilemma()

func _on_time_expired() -> void:
	trigger_timeout_loss()

func choose_lose_dilemma(pay_upeti: bool) -> bool:
	if _done:
		return false
	var pay_need: int = _get_upeti_cost()
	if pay_upeti and GameState.kas < pay_need:
		return false
	dilemma_open = false
	if _dilemma_overlay != null and is_instance_valid(_dilemma_overlay):
		_dilemma_overlay.queue_free()
		_dilemma_overlay = null
	SoundFX.click()
	finish_game(false, {"paid_upeti": pay_upeti, "ormas_choice": "pay" if pay_upeti else "refuse"}, "", "", true)
	return true

func _get_upeti_cost() -> int:
	var mc: Dictionary = BalanceConfig.MINIGAME_CONSEQUENCES["day3_ormas"]["lose_pay"]
	var bond_fx: Dictionary = GameState.get_bond_effects()
	var pen_red: float = float(bond_fx.get("crisis_penalty_reduction", 0.0))
	return int(round(float(mc.get("illegal_surcharge", 600000)) * (1.0 - pen_red)))

func _show_lose_dilemma() -> void:
	if _dilemma_overlay != null and is_instance_valid(_dilemma_overlay):
		_dilemma_overlay.queue_free()
	var pay_need: int = _get_upeti_cost()
	var can_pay: bool = GameState.kas >= pay_need
	var rem_claim: int = get_remaining_claim()

	var ov: ColorRect = ColorRect.new()
	ov.color = Color(0.05, 0.03, 0.02, 0.84)
	ov.set_anchors_preset(Control.PRESET_FULL_RECT)
	var cen: CenterContainer = CenterContainer.new()
	cen.set_anchors_preset(Control.PRESET_FULL_RECT)
	ov.add_child(cen)

	var card: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_PANEL, Color("#E85D5D"), 18)
	card.custom_minimum_size = Vector2(560, 0)
	var vb: VBoxContainer = VBoxContainer.new()
	vb.add_theme_constant_override("separation", 10)

	var head: Label = ThemeBuilder.make_mono_label("WAKTU DEBAT HABIS — WAJIB PILIH 1 KEPUTUSAN", 13, Color("#FF9C9C"))
	head.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(head)

	var sub: Label = ThemeBuilder.make_label(
		"Ormas menekan Awen di depan ruko! Masih tersisa klaim %s yang belum terpatahkan." % GameState.format_rp(rem_claim),
		12, ThemeBuilder.TEXT_LIGHT, true
	)
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(sub)

	var row: HBoxContainer = HBoxContainer.new()
	row.add_theme_constant_override("separation", 12)

	var btn_pay: Button = Button.new()
	btn_pay.text = "1) Bayar Uang Damai\nKas -%s • Percaya -1 • Ormas Pergi%s" % [
		GameState.format_rp(pay_need),
		"" if can_pay else " (KAS KURANG)"
	]
	btn_pay.icon = PixelAtlas.get_icon("coin")
	ThemeBuilder.style_button(btn_pay, "gold" if can_pay else "secondary")
	btn_pay.disabled = not can_pay
	btn_pay.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	btn_pay.custom_minimum_size = Vector2(0, 74)
	btn_pay.pressed.connect(func(): choose_lose_dilemma(true))
	row.add_child(btn_pay)

	var btn_ref: Button = Button.new()
	btn_ref.text = "2) Tolak Bayar\nKas Rp0 • Separuh Meja Teras Diblokir Hari Ini"
	btn_ref.icon = PixelAtlas.get_icon("warning")
	ThemeBuilder.style_button(btn_ref, "danger")
	btn_ref.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	btn_ref.custom_minimum_size = Vector2(0, 74)
	btn_ref.pressed.connect(func(): choose_lose_dilemma(false))
	row.add_child(btn_ref)

	vb.add_child(row)
	card.add_child(vb)
	cen.add_child(card)
	add_child(ov)
	_dilemma_overlay = ov

func _rebuild_cards() -> void:
	var rem: int = get_remaining_claim()
	if _claim_badge != null:
		_claim_badge.text = "KLAIM: %s" % GameState.format_rp(rem)
	if _sum_lbl != null:
		_sum_lbl.text = GameState.format_rp(rem)

	if _items_box != null:
		for c in _items_box.get_children():
			c.queue_free()
		for it in items:
			var cleared: bool = bool(it["cleared"])
			var is_sel: bool = str(it["id"]) == selected_id and not cleared
			var btn: Button = Button.new()
			btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
			btn.text = "%s %s   —   %s" % [
				"[OK]" if cleared else (">" if is_sel else "-"),
				str(it["label"]),
				"Rp0 (GUGUR)" if cleared else GameState.format_rp(int(it["amount"]))
			]
			btn.disabled = cleared
			var sb: StyleBoxFlat = StyleBoxFlat.new()
			sb.bg_color = Color("#D6E8D8") if cleared else (Color("#FFE9B3") if is_sel else Color("#EAD8B1"))
			sb.border_color = Color("#2E8B6A") if cleared else (Color("#C93B3B") if is_sel else Color("#A68356"))
			sb.set_border_width_all(2 if is_sel else 1)
			sb.set_corner_radius_all(5)
			sb.content_margin_left = 8
			sb.content_margin_right = 8
			sb.content_margin_top = 5
			sb.content_margin_bottom = 5
			btn.add_theme_stylebox_override("normal", sb)
			btn.add_theme_stylebox_override("hover", sb)
			btn.add_theme_stylebox_override("disabled", sb)
			btn.add_theme_color_override("font_color", Color("#1D523E") if cleared else Color("#2A1A14"))
			btn.add_theme_color_override("font_disabled_color", Color("#2E7D63"))
			btn.add_theme_font_size_override("font_size", 11)
			var iid: String = str(it["id"])
			btn.pressed.connect(func(): select_item(iid))
			_items_box.add_child(btn)

	if _args_box != null:
		for c in _args_box.get_children():
			c.queue_free()
		for idx in range(args.size()):
			var a: Dictionary = args[idx]
			var mid: String = str(a["match_id"])
			var used: bool = false
			for it in items:
				if str(it["id"]) == mid and bool(it["cleared"]):
					used = true
					break
			var btn: Button = Button.new()
			btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
			btn.disabled = used
			btn.text = "[%d] %s\n%s" % [idx + 1, str(a["title"]), str(a["desc"])]
			btn.icon = PixelAtlas.get_icon(str(a.get("icon_id", "scroll")))
			var sb: StyleBoxFlat = StyleBoxFlat.new()
			sb.bg_color = Color("#1B2A22") if used else Color("#2C1E16")
			sb.border_color = Color("#3A5A48") if used else ThemeBuilder.BRASS
			sb.set_border_width_all(2)
			sb.set_corner_radius_all(6)
			sb.content_margin_left = 10
			sb.content_margin_right = 10
			sb.content_margin_top = 6
			sb.content_margin_bottom = 6
			var sbh: StyleBoxFlat = sb.duplicate() as StyleBoxFlat
			sbh.bg_color = Color("#3D291C")
			sbh.border_color = ThemeBuilder.GOLD_BRIGHT
			btn.add_theme_stylebox_override("normal", sb)
			btn.add_theme_stylebox_override("hover", sbh)
			btn.add_theme_stylebox_override("disabled", sb)
			btn.add_theme_color_override("font_color", ThemeBuilder.GOLD_BRIGHT if not used else Color("#6E9E86"))
			btn.add_theme_color_override("font_disabled_color", Color("#6E9E86"))
			btn.add_theme_font_size_override("font_size", 11)
			btn.pressed.connect(func(): submit_arg(mid))
			_args_box.add_child(btn)

func _unhandled_input(event: InputEvent) -> void:
	if not active or dilemma_open or not visible:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var kc: Key = event.keycode
		var active_items: Array = []
		for it in items:
			if not bool(it["cleared"]):
				active_items.append(str(it["id"]))
		if active_items.is_empty():
			return
		if kc == KEY_DOWN or kc == KEY_S:
			var ci: int = maxi(0, active_items.find(selected_id))
			select_item(str(active_items[(ci + 1) % active_items.size()]))
			get_viewport().set_input_as_handled()
		elif kc == KEY_UP or kc == KEY_W:
			var ci: int = maxi(0, active_items.find(selected_id))
			select_item(str(active_items[(ci + active_items.size() - 1) % active_items.size()]))
			get_viewport().set_input_as_handled()
		elif kc >= KEY_1 and kc <= KEY_4:
			var idx: int = int(kc) - int(KEY_1)
			if idx >= 0 and idx < args.size():
				submit_arg(str(args[idx]["match_id"]))
				get_viewport().set_input_as_handled()

func _on_game_tick(sim_dt: float, raw_dt: float) -> void:
	_elapsed += sim_dt
	if _glasses_glint_t > 0.0:
		_glasses_glint_t = maxf(0.0, _glasses_glint_t - raw_dt)
	if _cut_in_t > 0.0:
		_cut_in_t += raw_dt
		if _cut_in_t >= _cut_in_dur:
			_cut_in_t = 0.0
	if _awen_dash > 0.0:
		_awen_dash = maxf(0.0, _awen_dash - sim_dt * 3.4)
	if _ormas_hit_t > 0.0:
		_ormas_hit_t = maxf(0.0, _ormas_hit_t - sim_dt)
		_ormas_recoil_x = _ormas_hit_t * 56.0
	else:
		_ormas_recoil_x = 0.0

	# Rising coffee steam from Kedai Hok Seng
	if randf() < sim_dt * 6.0:
		_steam_puffs.append({
			"pos": Vector2(52.0 + randf() * 140.0, 112.0),
			"vel": Vector2(4.0 + randf() * 6.0, -14.0 - randf() * 10.0),
			"life": 1.0,
		})
	for i in range(_steam_puffs.size() - 1, -1, -1):
		var sp: Dictionary = _steam_puffs[i]
		sp["life"] = float(sp["life"]) - sim_dt * 0.9
		sp["pos"] = (sp["pos"] as Vector2) + (sp["vel"] as Vector2) * sim_dt
		if float(sp["life"]) <= 0.0:
			_steam_puffs.remove_at(i)

	# Flying gavel / legal dossier projectile
	if not _projectile.is_empty():
		_projectile["x"] = float(_projectile["x"]) + raw_dt * 1450.0
		if float(_projectile["x"]) >= float(_projectile["target_x"]):
			var is_fin: bool = bool(_projectile["is_final"])
			var dmg: int = int(_projectile["dmg"])
			_projectile.clear()
			_ormas_hit_t = 1.35 if is_fin else 0.88
			_ormas_shout = str(HIT_SHOUTS[mini(hit_count, HIT_SHOUTS.size() - 1)])
			hit_count += 1
			SoundFX.hit()
			fx.trigger_hitstop(85.0 if is_fin else 62.0)
			fx.trigger_shake(13.0 if is_fin else 9.0, -3.0, 0.34 if is_fin else 0.22)
			fx.trigger_zoom_punch(0.075 if is_fin else 0.042, -0.02 if is_fin else 0.0)
			fx.trigger_flash(Color("#FFD166"), 0.12)
			fx.trigger_squash("ormas", 1.28, 0.74, 0.28)
			fx.trigger_impact_frame(0.08 if is_fin else 0.055)
			fx.spawn_particles(Vector2(616, 124), "spark", 24 if is_fin else 14)
			fx.spawn_particles(Vector2(616, 134), "paper", 10)
			_impacts.append({
				"pos": Vector2(616, 96),
				"text": "K.O.!!" if is_fin else "PLAK! -%drb" % int(round(float(dmg) / 1000.0)),
				"life": 0.95,
				"max_life": 0.95,
				"big": is_fin,
			})
			if is_fin:
				_ormas_ko = true
				_ormas_ko_t = 0.0
				SoundFX.anime_twinkle()

	if _ormas_ko:
		_ormas_ko_t += raw_dt
		_ormas_fly.x += raw_dt * 420.0
		_ormas_fly.y -= raw_dt * 210.0
		_ormas_spin += raw_dt * 16.0

	for i in range(_impacts.size() - 1, -1, -1):
		var im: Dictionary = _impacts[i]
		im["life"] = float(im["life"]) - raw_dt
		var p: Vector2 = im["pos"] as Vector2
		p.y -= 20.0 * raw_dt
		im["pos"] = p
		if float(im["life"]) <= 0.0:
			_impacts.remove_at(i)

	if _stage_rig != null:
		var ratio: float = clampf(time_left / maxf(1.0, max_duration), 0.0, 1.0)
		var is_urg: bool = time_left <= 8.0 and time_left > 0.0
		_stage_rig.sync_from_feel(fx, raw_dt, ratio, is_urg, "%.1fs" % time_left)

func _draw_fx_overlay(canvas: Node2D) -> void:
	fx.render(canvas, STAGE_W, STAGE_H, true)
	if combo >= 2:
		MinigameVisualKit.draw_diegetic_combo_meter(canvas, Vector2(STAGE_W * 0.5, 22.0), combo)

func _draw_stage(canvas: Node2D) -> void:
	# 1. Golden Hour Sky + Low Sunset Sun + Distant Pecinan Rooftops
	MinigameVisualKit.draw_mood_backdrop(canvas, STAGE_W, 134.0, "golden", _elapsed)
	canvas.draw_rect(Rect2(354, 48, 112, 58), Color(1.0, 0.88, 0.58, 0.24))
	canvas.draw_rect(Rect2(382, 62, 56, 36), Color("#FFD88A"))
	canvas.draw_rect(Rect2(392, 68, 36, 22), Color("#FFF5DC"))

	var roofs: Array = [
		Rect2(0, 74, 88, 56), Rect2(88, 60, 74, 70), Rect2(162, 82, 86, 48),
		Rect2(248, 68, 72, 62), Rect2(320, 92, 168, 38), Rect2(488, 66, 84, 64),
		Rect2(572, 78, 94, 52), Rect2(666, 56, 78, 74), Rect2(744, 72, 76, 58),
	]
	for rr in roofs:
		var r2: Rect2 = rr as Rect2
		canvas.draw_rect(r2, Color("#3B2938"))
		canvas.draw_rect(Rect2(r2.position.x + 2, r2.position.y, r2.size.x - 4, 3), Color("#553848"))

	# 2. Left Kedai Kopi Hok Seng Storefront
	canvas.draw_rect(Rect2(10, 42, 236, 102), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(14, 66, 228, 76), Color("#EBD9B7"))
	canvas.draw_rect(Rect2(14, 66, 228, 12), Color("#D5BC91"))
	canvas.draw_rect(Rect2(238, 66, 4, 76), Color("#FFF4D6"))
	canvas.draw_rect(Rect2(6, 42, 244, 24), Color("#9E3A26"))
	canvas.draw_rect(Rect2(8, 44, 240, 8), Color("#C95439"))
	for i in range(14):
		canvas.draw_rect(Rect2(16 + i * 16, 84, 16, 14), Color("#246E54") if i % 2 == 0 else Color("#E6A938"))
		canvas.draw_rect(Rect2(16 + i * 16, 94, 16, 4), Color("#1A523E") if i % 2 == 0 else Color("#B57D20"))
	for wr in [Rect2(30, 104, 54, 34), Rect2(104, 102, 48, 40), Rect2(168, 104, 54, 34)]:
		var w2: Rect2 = wr as Rect2
		canvas.draw_rect(w2, MinigameVisualKit.OUTLINE_PRIMARY)
		canvas.draw_rect(w2.grow(-2), Color("#FFCA5C"))
	canvas.draw_rect(Rect2(54, 66, 148, 16), Color("#4A2B18"))
	canvas.draw_rect(Rect2(56, 68, 144, 2), Color("#D9A441"))
	var font: Font = ThemeBuilder.get_font_mono()
	canvas.draw_string(font, Vector2(62, 78), "KEDAI HOK SENG • 1998", HORIZONTAL_ALIGNMENT_LEFT, -1, 9, Color("#FFF1C9"))

	# 3. Right Rival Shophouse Silhouette
	canvas.draw_rect(Rect2(584, 54, 228, 90), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(588, 74, 220, 68), Color("#4C3642"))
	canvas.draw_rect(Rect2(588, 74, 5, 68), Color("#6A4C59"))
	canvas.draw_rect(Rect2(580, 54, 234, 20), Color("#7A3229"))
	canvas.draw_rect(Rect2(622, 82, 118, 12), Color("#D94E8A"))
	canvas.draw_rect(Rect2(626, 84, 110, 8), Color("#33222B"))

	# 4. Sidewalk & Sunset Asphalt + Steam Puffs
	canvas.draw_rect(Rect2(0, 140, STAGE_W, 4), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(0, 144, STAGE_W, 16), Color("#8F735B"))
	canvas.draw_rect(Rect2(0, 144, STAGE_W, 4), Color("#B89674"))
	canvas.draw_rect(Rect2(0, 160, STAGE_W, STAGE_H - 160), Color("#3B2938"))
	canvas.draw_rect(Rect2(72, 174, 68, 4), Color(1.0, 0.79, 0.36, 0.24))
	canvas.draw_rect(Rect2(360, 182, 100, 5), Color(1.0, 0.79, 0.36, 0.24))
	canvas.draw_rect(Rect2(582, 178, 56, 4), Color(1.0, 0.79, 0.36, 0.24))

	for sp in _steam_puffs:
		var pos: Vector2 = sp["pos"] as Vector2
		var lf: float = float(sp["life"])
		var sz: float = round(3.0 + (1.0 - lf) * 4.0)
		canvas.draw_rect(Rect2(pos.x, pos.y, sz, sz), Color(1.0, 0.96, 0.88, lf * 0.42))

	# 5. Chibi Awen (Left) & Chibi Oknum Ormas (Right)
	var awen_x: float = 186.0 + sin(_awen_dash * PI) * 68.0
	var awen_y: float = 148.0
	_draw_chibi_awen(canvas, Vector2(awen_x, awen_y))

	var is_hit: bool = _ormas_hit_t > 0.0
	var ormas_x: float = 616.0 + _ormas_recoil_x + _ormas_fly.x + (sin(_elapsed * 60.0) * 5.0 if is_hit else 0.0)
	var ormas_y: float = 148.0 + _ormas_fly.y
	_draw_chibi_ormas(canvas, Vector2(ormas_x, ormas_y), is_hit)

	if is_hit and not _ormas_ko:
		MinigameVisualKit.draw_orbiting_stars(canvas, Vector2(ormas_x, ormas_y - 40.0), 32.0, 9.0, _elapsed, 4)

	# 6. Portrait Medallions, Speech Plaques & Boss Claim HP Bar
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(18, 12, 54, 54), Color("#2A1A14"), MinigameVisualKit.WOOD_FRAME, Color("#52B788"), false)
	if _awen_tex != null:
		canvas.draw_texture_rect(_awen_tex, Rect2(22, 16, 46, 46), false)

	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(STAGE_W - 72, 12, 54, 54), Color("#2A1A14"), MinigameVisualKit.WOOD_FRAME, Color("#E85D5D") if is_hit else Color("#F5B841"), false)
	if _ormas_tex != null:
		canvas.draw_texture_rect(_ormas_tex, Rect2(STAGE_W - 68, 16, 46, 46), false)

	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(80, 14, 240, 28), Color("#233329"), MinigameVisualKit.WOOD_FRAME, Color("#52B788"), false)
	canvas.draw_string(font, Vector2(88, 32), "AWEN: \"%s\"" % _awen_shout, HORIZONTAL_ALIGNMENT_LEFT, 224, 10, Color("#C9FFE2"))

	var rem: int = get_remaining_claim()
	var hp_ratio: float = float(rem) / maxf(1.0, float(total_claim_initial))
	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(438, 14, 302, 26), Color("#241714"), MinigameVisualKit.WOOD_FRAME, Color("#C93B3B"), false)
	if hp_ratio > 0.0:
		var bw: float = maxf(6.0, round(292.0 * hp_ratio))
		canvas.draw_rect(Rect2(443, 19, bw, 16), Color("#C93B3B"))
		canvas.draw_rect(Rect2(443, 19, bw, 5), Color("#F28B50"))
	canvas.draw_string(font, Vector2(444, 31), "HP KLAIM ORMAS: %s" % GameState.format_rp(rem), HORIZONTAL_ALIGNMENT_CENTER, 290, 10, Color("#FFF5DC"))

	MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(386, 98, 48, 30), Color("#4A2B18"), MinigameVisualKit.WOOD_FRAME, Color("#D9A441"), false)
	canvas.draw_string(font, Vector2(388, 118), "VS", HORIZONTAL_ALIGNMENT_CENTER, 44, 12, Color("#FFF1C9"))

	if not _ormas_ko:
		MinigameVisualKit.draw_warm_pixel_frame(canvas, Rect2(456, 180, 294, 26), Color("#5A1B1B") if is_hit else Color("#362118"), MinigameVisualKit.WOOD_FRAME, Color("#FFD166") if is_hit else Color("#D96B27"), false)
		canvas.draw_string(font, Vector2(462, 197), "ORMAS: \"%s\"" % _ormas_shout, HORIZONTAL_ALIGNMENT_CENTER, 282, 10, Color("#FFF1C9") if is_hit else Color("#FAD4A6"))

	# 7. Flying Gavel Projectile & Comic Hit Explosions
	if not _projectile.is_empty():
		var px: float = float(_projectile["x"])
		var py: float = float(_projectile["y"])
		canvas.draw_rect(Rect2(px - 104, py - 8, 104, 16), Color(0.95, 0.65, 0.25, 0.55))
		MinigameVisualKit.draw_comic_starburst(canvas, Vector2(px, py), 22.0, 11.0, 8, Color("#FFD166"), Color("#C93B3B"))
		canvas.draw_rect(Rect2(px - 8, py - 5, 16, 8), Color("#6B3F24"))
		canvas.draw_rect(Rect2(px - 2, py + 3, 4, 10), Color("#D9A441"))

	for im in _impacts:
		var pos: Vector2 = im["pos"] as Vector2
		var r: float = clampf(float(im["life"]) / float(im["max_life"]), 0.0, 1.0)
		var big: bool = bool(im["big"])
		var rad: float = (52.0 if big else 36.0) * (0.72 + (1.0 - r) * 0.45)
		if r > 0.25:
			MinigameVisualKit.draw_comic_starburst(canvas, pos + Vector2(0, 10), rad, rad * 0.48, 10, Color("#FFD166"), Color("#C93B3B"))
		canvas.draw_string(font, pos + Vector2(-58, 15), str(im["text"]), HORIZONTAL_ALIGNMENT_CENTER, 120, 14 if big else 11, Color("#FFF9EB"))

	# 8. Team Rocket Sky-Twinkle on K.O.
	if _ormas_ko and _ormas_ko_t > 0.35:
		var tw_r: float = 8.0 + abs(sin(_elapsed * 16.0)) * 12.0
		MinigameVisualKit.draw_comic_starburst(canvas, Vector2(738, 42), tw_r, tw_r * 0.28, 4, Color("#FFF9E4"), Color("#FFD166"))

	# 9. Diagonal Anime Cut-In Band ("OBJECTION!!" / "FINAL K.O.!!")
	if _cut_in_t > 0.0:
		var prog: float = clampf(_cut_in_t / _cut_in_dur, 0.0, 1.0)
		var alpha: float = sin(prog * PI)
		canvas.draw_rect(Rect2(0, 74, STAGE_W, 56), Color(0.11, 0.30, 0.23, 0.88 * alpha))
		canvas.draw_rect(Rect2(0, 72, STAGE_W, 3), Color(1.0, 0.82, 0.40, alpha))
		canvas.draw_rect(Rect2(0, 130, STAGE_W, 3), Color(1.0, 0.82, 0.40, alpha))
		canvas.draw_string(font, Vector2(0, 108), _cut_in_title, HORIZONTAL_ALIGNMENT_CENTER, STAGE_W, 20, Color(1.0, 0.96, 0.85, alpha))

	# 10. Foreground Utility Poles
	canvas.draw_rect(Rect2(-2, 0, 10, STAGE_H), Color(0.13, 0.08, 0.10, 0.85))
	canvas.draw_rect(Rect2(STAGE_W - 8, 0, 10, STAGE_H), Color(0.13, 0.08, 0.10, 0.85))
	canvas.draw_line(Vector2(6, 16), Vector2(STAGE_W - 6, 22), Color(0.15, 0.09, 0.11, 0.65), 2.0)

func _draw_chibi_awen(canvas: Node2D, pos: Vector2) -> void:
	var bob: float = 0.0 if int(floor(_elapsed * 4.0)) % 2 == 0 else -1.0
	var lean: float = 6.0 if _awen_dash > 0.1 else 0.0
	var p: Vector2 = Vector2(round(pos.x + lean), round(pos.y + bob))
	canvas.draw_rect(Rect2(p.x - 16, p.y + 24, 32, 6), MinigameVisualKit.SHADOW_WARM)
	canvas.draw_rect(Rect2(p.x - 10, p.y + 20, 8, 6), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(p.x + 2, p.y + 20, 8, 6), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(p.x - 9, p.y + 10, 7, 12), Color("#2B3E52"))
	canvas.draw_rect(Rect2(p.x + 2, p.y + 10, 7, 12), Color("#2B3E52"))
	canvas.draw_rect(Rect2(p.x - 13, p.y - 8, 26, 20), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(p.x - 11, p.y - 6, 22, 16), Color("#F4E7CB"))
	canvas.draw_rect(Rect2(p.x - 8, p.y - 4, 16, 16), Color("#246E54"))
	canvas.draw_rect(Rect2(p.x - 6, p.y - 2, 6, 12), Color("#389674"))
	var arm_x: float = 14.0 if _awen_dash > 0.1 else 10.0
	canvas.draw_rect(Rect2(p.x + arm_x, p.y - 2, 8, 5), Color("#F2C6A0"))
	canvas.draw_rect(Rect2(p.x + arm_x + 5, p.y - 6, 8, 10), Color("#D9A441"))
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

func _draw_chibi_ormas(canvas: Node2D, pos: Vector2, is_hit: bool) -> void:
	var bob: float = -4.0 if is_hit else (0.0 if int(floor(_elapsed * 3.5)) % 2 == 0 else -1.0)
	var p: Vector2 = Vector2(round(pos.x), round(pos.y + bob))
	if not _ormas_ko:
		canvas.draw_rect(Rect2(p.x - 18, p.y + 24, 36, 6), MinigameVisualKit.SHADOW_WARM)
	canvas.draw_rect(Rect2(p.x - 12, p.y + 20, 10, 6), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(p.x + 2, p.y + 20, 10, 6), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(p.x - 11, p.y + 10, 9, 12), Color("#33262A"))
	canvas.draw_rect(Rect2(p.x + 2, p.y + 10, 9, 12), Color("#33262A"))
	canvas.draw_rect(Rect2(p.x - 16, p.y - 10, 32, 22), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(p.x - 14, p.y - 8, 28, 18), Color("#D96B27"))
	canvas.draw_rect(Rect2(p.x - 14, p.y - 8, 6, 18), Color("#F2994A"))
	canvas.draw_rect(Rect2(p.x - 8, p.y - 8, 4, 18), Color("#2A1A14"))
	canvas.draw_rect(Rect2(p.x + 2, p.y - 8, 4, 18), Color("#2A1A14"))
	canvas.draw_rect(Rect2(p.x + 10, p.y - 8, 3, 18), Color("#2A1A14"))
	canvas.draw_rect(Rect2(p.x - 5, p.y - 4, 10, 3), Color("#FFD166"))
	canvas.draw_rect(Rect2(p.x - 20, p.y - 2, 8, 10), Color("#F4E7CB"))
	canvas.draw_rect(Rect2(p.x - 13, p.y - 30, 26, 22), MinigameVisualKit.OUTLINE_PRIMARY)
	canvas.draw_rect(Rect2(p.x - 11, p.y - 24, 22, 14), Color("#D89E72"))
	canvas.draw_rect(Rect2(p.x - 12, p.y - 29, 24, 6), Color("#B8332A"))
	if is_hit:
		canvas.draw_rect(Rect2(p.x - 8, p.y - 21, 5, 5), Color("#FFF5DC"))
		canvas.draw_rect(Rect2(p.x + 3, p.y - 21, 5, 5), Color("#FFF5DC"))
		canvas.draw_rect(Rect2(p.x - 7, p.y - 20, 3, 3), Color("#C93B3B"))
		canvas.draw_rect(Rect2(p.x + 4, p.y - 20, 3, 3), Color("#C93B3B"))
	else:
		canvas.draw_rect(Rect2(p.x - 10, p.y - 21, 9, 5), Color("#2A1A14"))
		canvas.draw_rect(Rect2(p.x + 1, p.y - 21, 9, 5), Color("#2A1A14"))
		canvas.draw_rect(Rect2(p.x - 8, p.y - 20, 3, 1), Color("#F5B841"))
		canvas.draw_rect(Rect2(p.x + 3, p.y - 20, 3, 1), Color("#F5B841"))
