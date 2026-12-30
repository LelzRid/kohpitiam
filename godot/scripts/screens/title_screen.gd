class_name TitleScreen
extends Control
## KOHPITIAM — Steam-Grade Full-Bleed Animated Home Screen (1:1 with Web css/layout.css & screens.js)

signal start_story_requested
signal start_endless_requested
signal continue_save_requested
signal open_gallery_requested
signal open_scoreboard_requested

var _anim_t: float = 0.0
var _motes: Array = []
var _bg_tex: Texture2D = null
var _audio_btn: Button = null
var _endless_btn: Button = null
var _endless_sub_lbl: Label = null
var _confirm_dialog: ConfirmationDialog = null
var _pending_start_mode: String = ""

func _ready() -> void:
	_bg_tex = GameData.get_texture_cached("res://assets/art/bg_cutscene_street.webp")
	_motes.clear()
	for _i in range(36):
		_motes.append({
			"x": randf(),
			"y": randf(),
			"r": randf_range(1.6, 3.6),
			"spd": randf_range(0.015, 0.042),
			"phase": randf_range(0.0, TAU),
		})
	rebuild()

func _process(delta: float) -> void:
	if not visible:
		return
	_anim_t += delta
	queue_redraw()

func _draw() -> void:
	# 1. Full-bleed slow cinematic pan & zoom of Jl. Pecinan Raya (bg_cutscene_street.webp)
	if _bg_tex != null:
		var zoom: float = 1.07 + sin(_anim_t * 0.25) * 0.02
		var dw: float = size.x * zoom
		var dh: float = size.y * zoom
		var dx: float = (size.x - dw) * 0.5 + sin(_anim_t * 0.18) * 18.0
		var dy: float = (size.y - dh) * 0.5
		draw_texture_rect(_bg_tex, Rect2(dx, dy, dw, dh), false, Color(0.95, 0.92, 0.88, 1.0))
	else:
		draw_rect(Rect2(Vector2.ZERO, size), ThemeBuilder.BG_DEEP)

	# 2. Warm pulsing Peranakan lantern glow on street
	var pulse: float = 0.14 + absf(sin(_anim_t * 2.2)) * 0.09
	var lpos: Vector2 = Vector2(size.x * 0.24, size.y * 0.55)
	draw_circle(lpos, 150.0, Color(1.0, 0.76, 0.35, pulse * 0.55))
	draw_circle(lpos, 75.0, Color(1.0, 0.82, 0.42, pulse))

	# 3. 36 Golden floating dawn fireflies
	for m in _motes:
		var mx: float = fposmod(float(m["x"]) + sin(_anim_t * 0.6 + float(m["phase"])) * 0.018, 1.0) * size.x
		var my: float = fposmod(float(m["y"]) - _anim_t * float(m["spd"]), 1.0) * size.y
		var alpha: float = clampf(0.35 + sin(_anim_t * 3.0 + float(m["phase"])) * 0.25, 0.1, 0.85)
		draw_circle(Vector2(mx, my), float(m["r"]), Color(1.0, 0.88, 0.57, alpha))

	# 4. Warm cinematic dark vignette
	draw_rect(Rect2(Vector2.ZERO, size), Color(0.06, 0.04, 0.03, 0.52))

func _make_home_cta(icon_id: String, title_txt: String, sub_txt: String, kind: String, mono_sub: bool = false) -> Dictionary:
	var btn: Button = Button.new()
	btn.text = ""
	btn.custom_minimum_size = Vector2(0, 62)
	btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ThemeBuilder.style_button(btn, kind)

	var is_gold: bool = (kind == "gold")
	var fg_main: Color = Color("#1E1307") if is_gold else Color("#FFFFFF")
	var fg_sub: Color = Color(0.16, 0.10, 0.04, 0.90) if is_gold else Color(0.96, 0.93, 0.86, 0.88)

	var pad: MarginContainer = MarginContainer.new()
	pad.set_anchors_preset(Control.PRESET_FULL_RECT)
	pad.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pad.add_theme_constant_override("margin_left", 14)
	pad.add_theme_constant_override("margin_right", 14)
	pad.add_theme_constant_override("margin_top", 7)
	pad.add_theme_constant_override("margin_bottom", 9)

	var vb: VBoxContainer = VBoxContainer.new()
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	vb.add_theme_constant_override("separation", 3)

	var title_hb: HBoxContainer = HBoxContainer.new()
	title_hb.alignment = BoxContainer.ALIGNMENT_CENTER
	title_hb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	title_hb.add_theme_constant_override("separation", 7)
	var ic: TextureRect = PixelAtlas.make_icon_rect(icon_id, 16)
	ic.mouse_filter = Control.MOUSE_FILTER_IGNORE
	title_hb.add_child(ic)
	var t_lbl: Label = ThemeBuilder.make_bold_label(title_txt, 15, fg_main, false)
	t_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	title_hb.add_child(t_lbl)
	vb.add_child(title_hb)

	var s_lbl: Label = (
		ThemeBuilder.make_mono_label(sub_txt, 11, fg_sub, 600, false)
		if mono_sub
		else ThemeBuilder.make_label(sub_txt, 11, fg_sub, false)
	)
	s_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	s_lbl.clip_text = true
	s_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	s_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	s_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	vb.add_child(s_lbl)

	pad.add_child(vb)
	btn.add_child(pad)
	return {"button": btn, "sub_label": s_lbl}

func _style_mini_btn(btn: Button, gold_accent: bool = false) -> void:
	ThemeBuilder.style_button(btn, "secondary_gold" if gold_accent else "secondary", true)
	btn.add_theme_font_size_override("font_size", 12)
	btn.clip_text = true
	btn.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	btn.custom_minimum_size = Vector2(0, 36)
	btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	if gold_accent:
		btn.add_theme_color_override("font_color", Color("#FFE28A"))

func rebuild() -> void:
	for c in get_children():
		c.queue_free()
	_endless_btn = null
	_endless_sub_lbl = null

	var center: CenterContainer = CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(center)

	var col: VBoxContainer = VBoxContainer.new()
	col.custom_minimum_size = Vector2(490, 0)
	col.add_theme_constant_override("separation", 18)
	center.add_child(col)

	# 1. Logo Block (matches Web .home-logo-block)
	var logo_vb: VBoxContainer = VBoxContainer.new()
	logo_vb.alignment = BoxContainer.ALIGNMENT_CENTER
	logo_vb.add_theme_constant_override("separation", 6)

	var eye_wrap: CenterContainer = CenterContainer.new()
	var eye_pill: PanelContainer = PanelContainer.new()
	var eye_sb: StyleBoxFlat = StyleBoxFlat.new()
	eye_sb.bg_color = Color(0.11, 0.14, 0.12, 0.86)
	eye_sb.border_color = Color(0.85, 0.64, 0.25, 0.72)
	eye_sb.set_border_width_all(2)
	eye_sb.set_corner_radius_all(18)
	eye_sb.content_margin_left = 14
	eye_sb.content_margin_right = 14
	eye_sb.content_margin_top = 5
	eye_sb.content_margin_bottom = 5
	eye_pill.add_theme_stylebox_override("panel", eye_sb)
	var eye_lbl: Label = ThemeBuilder.make_pixel_label("EDISI REALITAS USAHA INDONESIA", 8, Color("#FFE3A3"), false)
	eye_pill.add_child(eye_lbl)
	eye_wrap.add_child(eye_pill)
	logo_vb.add_child(eye_wrap)

	var title_lbl: Label = Label.new()
	title_lbl.text = "KOHPITIAM"
	title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	ThemeBuilder.apply_pixel_font(title_lbl, 42)
	title_lbl.add_theme_color_override("font_color", Color("#FFD166"))
	title_lbl.add_theme_color_override("font_shadow_color", Color("#4D2A09"))
	title_lbl.add_theme_constant_override("shadow_offset_x", 0)
	title_lbl.add_theme_constant_override("shadow_offset_y", 6)
	logo_vb.add_child(title_lbl)

	var tag_lbl: Label = ThemeBuilder.make_bold_label("The Business Analyst Tycoon", 18, Color("#A8F5D6"), false)
	tag_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	tag_lbl.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.85))
	tag_lbl.add_theme_constant_override("shadow_offset_y", 2)
	logo_vb.add_child(tag_lbl)
	col.add_child(logo_vb)

	# 2. Frosted Teak Menu Card (matches Web .home-menu)
	var menu_card: PanelContainer = PanelContainer.new()
	var msb: StyleBoxFlat = StyleBoxFlat.new()
	msb.bg_color = Color(0.11, 0.08, 0.06, 0.84)
	msb.border_color = Color(0.85, 0.64, 0.25, 0.56)
	msb.set_border_width_all(2)
	msb.set_corner_radius_all(14)
	msb.set_content_margin_all(18)
	msb.shadow_color = Color(0.04, 0.02, 0.01, 0.68)
	msb.shadow_size = 20
	msb.shadow_offset = Vector2(0, 10)
	menu_card.add_theme_stylebox_override("panel", msb)
	col.add_child(menu_card)

	var mvb: VBoxContainer = VBoxContainer.new()
	mvb.add_theme_constant_override("separation", 10)
	menu_card.add_child(mvb)

	var save_info: Dictionary = GameState.peek_save_summary()
	var has_existing_save: bool = bool(save_info.get("exists", false))

	if has_existing_save:
		var cont_sub: String = (
			"Mode Endless • Skor %d • Hari %d" % [int(save_info["endless_score"]), int(save_info["day"])]
			if str(save_info["mode"]) == "sandbox"
			else "Story Mode • Hari %d • Kas %s" % [int(save_info["day"]), GameState.format_short_rp(int(save_info["kas"]))]
		)
		var cont_cta: Dictionary = _make_home_cta("play", "LANJUTKAN", cont_sub, "continue", true)
		var cont_b: Button = cont_cta["button"] as Button
		cont_b.pressed.connect(func():
			SoundFX.play_click()
			continue_save_requested.emit()
		)
		mvb.add_child(cont_b)

	var story_cta: Dictionary = _make_home_cta(
		"journal",
		"STORY MODE",
		"7 Hari Selamatkan Kedai Hok Seng • 11 Ending",
		"primary",
		false
	)
	var story_b: Button = story_cta["button"] as Button
	story_b.pressed.connect(func():
		_request_new_game("story")
	)
	mvb.add_child(story_b)

	var top_entry: Dictionary = ScoreboardStore.get_cached_top_score()
	var endless_sub: String = _format_endless_sub(top_entry)
	var endless_cta: Dictionary = _make_home_cta(
		"fire",
		"MODE ENDLESS / SANDBOX (HARDCORE)",
		endless_sub,
		"gold",
		not top_entry.is_empty()
	)
	_endless_btn = endless_cta["button"] as Button
	_endless_sub_lbl = endless_cta["sub_label"] as Label
	_endless_btn.pressed.connect(func():
		_request_new_game("sandbox")
	)
	mvb.add_child(_endless_btn)
	_refresh_top_score_async()

	# 2-column sub-row (matches Web .home-sub-row)
	var sub_grid: GridContainer = GridContainer.new()
	sub_grid.columns = 2
	sub_grid.add_theme_constant_override("h_separation", 8)
	sub_grid.add_theme_constant_override("v_separation", 8)

	var sb_b: Button = Button.new()
	sb_b.text = "Papan Skor Endless"
	sb_b.icon = PixelAtlas.get_icon("trophy")
	_style_mini_btn(sb_b, true)
	sb_b.pressed.connect(func(): SoundFX.play_click(); open_scoreboard_requested.emit())
	sub_grid.add_child(sb_b)

	var gal_b: Button = Button.new()
	gal_b.text = "Trofi (%d/12) & Ending (%d/11)" % [GameState.get_unlocked_achievements().size(), GameState.get_unlocked_endings().size()]
	gal_b.tooltip_text = gal_b.text
	gal_b.icon = PixelAtlas.get_icon("star")
	_style_mini_btn(gal_b, false)
	gal_b.pressed.connect(func(): SoundFX.play_click(); open_gallery_requested.emit())
	sub_grid.add_child(gal_b)

	_audio_btn = Button.new()
	_audio_btn.text = "Musik: MATI" if SoundFX.muted else "Musik: AKTIF"
	_audio_btn.icon = PixelAtlas.get_icon("sound_off" if SoundFX.muted else "sound_on")
	_style_mini_btn(_audio_btn, false)
	_audio_btn.pressed.connect(func():
		var m: bool = SoundFX.toggle_mute()
		_audio_btn.text = "Musik: MATI" if m else "Musik: AKTIF"
		_audio_btn.icon = PixelAtlas.get_icon("sound_off" if m else "sound_on")
	)
	sub_grid.add_child(_audio_btn)

	var tut_b: Button = Button.new()
	tut_b.text = "↺ Reset Tutorial"
	tut_b.icon = PixelAtlas.get_icon("compass")
	_style_mini_btn(tut_b, false)
	tut_b.pressed.connect(func():
		SoundFX.play_click()
		GameState.reset_all_tutorials()
		tut_b.text = "Tutorial Direset!"
	)
	sub_grid.add_child(tut_b)

	mvb.add_child(sub_grid)

	if GameState.has_save():
		var rst_b: Button = Button.new()
		rst_b.text = "Hapus Data Simpanan Saat Ini"
		rst_b.icon = PixelAtlas.get_icon("warning")
		rst_b.custom_minimum_size = Vector2(0, 34)
		ThemeBuilder.style_button(rst_b, "danger", true)
		rst_b.add_theme_font_size_override("font_size", 12)
		rst_b.pressed.connect(func():
			SoundFX.play_click()
			GameState.clear_save()
			rebuild()
		)
		mvb.add_child(rst_b)

	# 3. Footer note
	var foot: Label = ThemeBuilder.make_label("32-Bit Pixel Art • Tekan TAB kapan saja untuk Dashboard Analisis Bisnis", 12, Color(0.96, 0.93, 0.85, 0.82), true)
	foot.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	col.add_child(foot)

	# 4. Overwrite Save Confirmation Dialog (1:1 with Web screens.js confirm)
	_confirm_dialog = ConfirmationDialog.new()
	_confirm_dialog.title = "Timpa Data Simpanan?"
	_confirm_dialog.ok_button_text = "Ya, Mulai Baru"
	_confirm_dialog.cancel_button_text = "Batal"
	_confirm_dialog.confirmed.connect(func():
		SoundFX.play_success()
		if _pending_start_mode == "sandbox":
			start_endless_requested.emit()
		else:
			start_story_requested.emit()
	)
	add_child(_confirm_dialog)

func _request_new_game(mode_str: String) -> void:
	if GameState.has_save():
		SoundFX.play_click()
		_pending_start_mode = mode_str
		var m_lbl: String = "Mode Endless Hardcore" if mode_str == "sandbox" else "Story Mode (Hari 1)"
		_confirm_dialog.dialog_text = "Kamu masih memiliki progres tersimpan.\nMulai %s baru dan timpa simpanan lama?" % m_lbl
		_confirm_dialog.popup_centered()
	else:
		SoundFX.play_success()
		if mode_str == "sandbox":
			start_endless_requested.emit()
		else:
			start_story_requested.emit()

func _format_endless_sub(top_entry: Dictionary) -> String:
	if top_entry.is_empty():
		return "Lebih Susah • Krisis Acak 30% • Catat Skor ke Scoreboard!"
	return "Juara #1: %s — Skor %d (%s, %d Hari)" % [
		str(top_entry.get("player_name", "Awen")),
		int(top_entry.get("score", 0)),
		str(top_entry.get("rank", "D")),
		int(top_entry.get("days", 1)),
	]

func _refresh_top_score_async() -> void:
	if not is_inside_tree():
		return
	ScoreboardStore.fetch_scoreboard_async(1, "", func(res: Dictionary):
		if not is_inside_tree() or _endless_sub_lbl == null or not is_instance_valid(_endless_sub_lbl):
			return
		var sc_list: Array = res.get("scores", [])
		if not sc_list.is_empty() and typeof(sc_list[0]) == TYPE_DICTIONARY:
			_endless_sub_lbl.text = _format_endless_sub(sc_list[0] as Dictionary)
	)
