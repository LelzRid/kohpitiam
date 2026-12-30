class_name MinigameShared
extends RefCounted
## KOHPITIAM — Shared Minigame HUD, Rule Summary & Base Modular Minigame Class
## 1:1 Port of kohpitiam/js/ui/minigames/shared.js & index.js metadata:
## - Single source of truth get_rule_summary()
## - Diegetic Timer Bar + Urgent Heartbeat + Combo Meter + Outcome Banner
## - BaseMinigame base class for modular 1-file-per-minigame architecture in scripts/minigames/

const MINIGAME_META: Dictionary = {
	"day1_banner": {"id": "day1_banner", "mood": "dawn", "category": "action", "stage_type": "canvas"},
	"day2_jukir": {"id": "day2_jukir", "mood": "dawn", "category": "action", "stage_type": "canvas"},
	"day3_ormas": {"id": "day3_ormas", "mood": "golden", "category": "debate", "stage_type": "hybrid"},
	"day4_traffic": {"id": "day4_traffic", "mood": "dawn", "category": "tactical", "stage_type": "hybrid"},
	"day5_rats": {"id": "day5_rats", "mood": "night", "category": "action", "stage_type": "canvas"},
	"day6_audit": {"id": "day6_audit", "mood": "morning", "category": "debate", "stage_type": "hybrid"},
	"day7_duel": {"id": "day7_duel", "mood": "bank", "category": "debate", "stage_type": "hybrid"},
	"endless_espresso_rush": {"id": "endless_espresso_rush", "mood": "morning", "category": "crisis", "stage_type": "canvas"},
	"endless_bpom_inspect": {"id": "endless_bpom_inspect", "mood": "morning", "category": "crisis", "stage_type": "hybrid"},
	"endless_fake_qris": {"id": "endless_fake_qris", "mood": "golden", "category": "debate", "stage_type": "hybrid"},
	"endless_blackout": {"id": "endless_blackout", "mood": "night", "category": "crisis", "stage_type": "hybrid"},
	"endless_flash_viral": {"id": "endless_flash_viral", "mood": "golden", "category": "crisis", "stage_type": "hybrid"},
}

static func shuffle_array(arr: Array) -> Array:
	var copy: Array = arr.duplicate(true)
	for i in range(copy.size() - 1, 0, -1):
		var j: int = randi() % (i + 1)
		var tmp: Variant = copy[i]
		copy[i] = copy[j]
		copy[j] = tmp
	return copy

static func get_rule_summary(mg_id: String) -> Dictionary:
	if not BalanceConfig.MINIGAME_BALANCE.has(mg_id):
		return {}
	var cfg: Dictionary = BalanceConfig.MINIGAME_BALANCE[mg_id]
	var dur: float = float(cfg.get("duration_sec", cfg.get("base_duration_sec", cfg.get("duration_per_question_sec", 25.0))))
	var pen: float = float(cfg.get("wrong_click_time_penalty_sec", cfg.get("wrong_match_time_penalty_sec", cfg.get("miss_time_penalty_sec", cfg.get("wrong_step_time_penalty_sec", 0.0)))))
	var tgt: int = int(cfg.get("target_hits", cfg.get("target_bad_items", cfg.get("target_spots", cfg.get("target_orders", cfg.get("target_power", cfg.get("min_correct_to_win", cfg.get("claim_count", cfg.get("knot_count", cfg.get("initial_hp", cfg.get("base_target_hits", 0)))))))))))
	return {
		"id": mg_id,
		"duration_sec": dur,
		"penalty_sec": pen,
		"urgent_sec": float(cfg.get("urgent_sec", 6.0)),
		"target": tgt,
		"raw": cfg,
	}

# ==============================================================================
# SHARED DIEGETIC MINIGAME HUD BAR (TITLE, URGENT TIMER BAR, COMBO METER)
# ==============================================================================

class HudBar extends VBoxContainer:
	var title_lbl: Label
	var subtitle_lbl: Label
	var combo_badge: PanelContainer
	var combo_lbl: Label
	var timer_lbl: Label
	var timer_canvas: Control

	var max_duration: float = 25.0
	var time_left: float = 25.0
	var urgent_sec: float = 6.0
	var accent: String = "gold"
	var combo: int = 0
	var anim_t: float = 0.0

	func _init(p_title: String = "", p_sub: String = "", p_duration: float = 25.0, p_urgent: float = 6.0, p_accent: String = "gold") -> void:
		max_duration = maxf(1.0, p_duration)
		time_left = p_duration
		urgent_sec = p_urgent
		accent = p_accent
		add_theme_constant_override("separation", 6)

		var top_hb: HBoxContainer = HBoxContainer.new()
		top_hb.add_theme_constant_override("separation", 10)

		var tvb: VBoxContainer = VBoxContainer.new()
		tvb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		tvb.add_theme_constant_override("separation", 2)
		title_lbl = ThemeBuilder.make_label(p_title, 17, ThemeBuilder.GOLD_BRIGHT, true)
		subtitle_lbl = ThemeBuilder.make_label(p_sub, 12, ThemeBuilder.TEXT_MUTED, true)
		tvb.add_child(title_lbl)
		tvb.add_child(subtitle_lbl)
		top_hb.add_child(tvb)

		# Diegetic Combo Meter Pill (hidden until combo >= 2)
		combo_badge = ThemeBuilder.make_card(Color("#244A3A"), Color("#52B788"), 6)
		combo_badge.visible = false
		var combo_hb: HBoxContainer = HBoxContainer.new()
		combo_hb.add_theme_constant_override("separation", 4)
		combo_hb.add_child(PixelAtlas.make_icon_rect("fire", 14))
		combo_lbl = ThemeBuilder.make_mono_label("COMBO x2", 12, Color("#8BF5CB"))
		combo_hb.add_child(combo_lbl)
		combo_badge.add_child(combo_hb)
		top_hb.add_child(combo_badge)

		var timer_hb: HBoxContainer = HBoxContainer.new()
		timer_hb.add_theme_constant_override("separation", 5)
		timer_hb.add_child(PixelAtlas.make_icon_rect("hourglass", 18))
		timer_lbl = ThemeBuilder.make_mono_label("%.0fs" % p_duration, 20, Color("#52B788"))
		timer_hb.add_child(timer_lbl)
		top_hb.add_child(timer_hb)
		add_child(top_hb)

		timer_canvas = Control.new()
		timer_canvas.custom_minimum_size = Vector2(0, 16)
		timer_canvas.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		timer_canvas.draw.connect(_draw_timer_bar)
		add_child(timer_canvas)

	func _draw_timer_bar() -> void:
		var ratio: float = clampf(time_left / maxf(1.0, max_duration), 0.0, 1.0)
		var is_urg: bool = time_left <= urgent_sec
		MinigameVisualKit.draw_diegetic_timer_bar(
			timer_canvas,
			Rect2(Vector2.ZERO, timer_canvas.size),
			ratio,
			is_urg,
			accent,
			"%.1fs" % maxf(0.0, time_left),
			anim_t
		)

	func update_timer(p_left: float, dt: float = 0.016) -> void:
		time_left = maxf(0.0, p_left)
		anim_t += dt
		var is_urg: bool = time_left <= urgent_sec and time_left > 0.0
		timer_lbl.text = "%.0fs" % ceil(time_left)
		timer_lbl.add_theme_color_override("font_color", Color("#FF6B6B") if is_urg else Color("#52B788"))
		if is_urg:
			var urgency: float = clampf(1.0 - time_left / maxf(1.0, urgent_sec), 0.15, 1.0)
			SoundFX.mg_heartbeat(urgency)
		timer_canvas.queue_redraw()

	func set_combo(p_combo: int) -> void:
		combo = maxi(0, p_combo)
		if combo < 2:
			combo_badge.visible = false
			return
		combo_badge.visible = true
		combo_lbl.text = "COMBO x%d" % combo
		var bg: Color = Color("#7A2E1B") if combo >= 5 else (Color("#5C3A21") if combo >= 3 else Color("#244A3A"))
		var bd: Color = Color("#FFD166") if combo >= 5 else (Color("#F5B841") if combo >= 3 else Color("#52B788"))
		var sb: StyleBoxFlat = StyleBoxFlat.new()
		sb.bg_color = bg
		sb.border_color = bd
		sb.set_border_width_all(2)
		sb.set_corner_radius_all(6)
		sb.content_margin_left = 8
		sb.content_margin_right = 8
		sb.content_margin_top = 4
		sb.content_margin_bottom = 4
		combo_badge.add_theme_stylebox_override("panel", sb)
		combo_lbl.add_theme_color_override("font_color", Color("#FFF1C9") if combo >= 5 else Color("#8BF5CB"))

# ==============================================================================
# OUTCOME BANNER OVERLAY (WIN / LOSE STAMP CARD)
# ==============================================================================

static func create_outcome_banner(won: bool, title: String, subtitle: String = "") -> Control:
	var ov: ColorRect = ColorRect.new()
	ov.color = Color(0.05, 0.03, 0.02, 0.72)
	ov.set_anchors_preset(Control.PRESET_FULL_RECT)
	var cen: CenterContainer = CenterContainer.new()
	cen.set_anchors_preset(Control.PRESET_FULL_RECT)
	ov.add_child(cen)

	var bd_col: Color = Color("#45D19E") if won else Color("#EF6461")
	var card: PanelContainer = ThemeBuilder.make_card(Color("#1A2B22") if won else Color("#331414"), bd_col, 18)
	card.custom_minimum_size = Vector2(440, 0)
	var vb: VBoxContainer = VBoxContainer.new()
	vb.add_theme_constant_override("separation", 6)

	var stamp: Label = ThemeBuilder.make_mono_label("BERHASIL!" if won else "GAGAL!", 24, bd_col)
	stamp.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(stamp)

	var t_lbl: Label = ThemeBuilder.make_label(title, 16, ThemeBuilder.GOLD_BRIGHT, true)
	t_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(t_lbl)

	if not subtitle.is_empty():
		var s_lbl: Label = ThemeBuilder.make_label(subtitle, 12, ThemeBuilder.TEXT_LIGHT, true)
		s_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		vb.add_child(s_lbl)

	card.add_child(vb)
	cen.add_child(card)
	return ov

# ==============================================================================
# BASE MODULAR MINIGAME STAGE (FOR 1-FILE-PER-MINIGAME ARCHITECTURE IN F2–F8)
# ==============================================================================

class BaseMinigame extends Control:
	signal completed(won: bool, extra: Dictionary)

	var mg_id: String = ""
	var hud: HudBar = null
	var fx: MinigameVisualKit.GameFeelState = MinigameVisualKit.GameFeelState.new()
	var main_vb: VBoxContainer = null
	var time_left: float = 25.0
	var max_duration: float = 25.0
	var combo: int = 0
	var active: bool = false
	var _done: bool = false
	var _banner_timer: float = -1.0
	var _pending_won: bool = false
	var _pending_extra: Dictionary = {}

	func setup_shell(p_id: String, title: String, subtitle: String, duration: float, urgent_sec: float = 6.0, accent: String = "gold") -> void:
		mg_id = p_id
		max_duration = maxf(1.0, duration)
		time_left = max_duration
		combo = 0
		active = true
		_done = false
		size_flags_horizontal = Control.SIZE_EXPAND_FILL
		size_flags_vertical = Control.SIZE_EXPAND_FILL
		custom_minimum_size = Vector2(860, 500)

		main_vb = VBoxContainer.new()
		main_vb.set_anchors_preset(Control.PRESET_FULL_RECT)
		main_vb.add_theme_constant_override("separation", 8)
		add_child(main_vb)

		hud = HudBar.new(title, subtitle, max_duration, urgent_sec, accent)
		main_vb.add_child(hud)

	func add_combo(step: int = 1) -> int:
		combo += step
		if hud != null:
			hud.set_combo(combo)
		if combo >= 2:
			SoundFX.mg_combo(combo)
		return combo

	func reset_combo() -> void:
		combo = 0
		if hud != null:
			hud.set_combo(0)

	func apply_time_penalty(sec: float) -> void:
		time_left = maxf(0.0, time_left - sec)
		if hud != null:
			hud.update_timer(time_left, 0.0)
		fx.trigger_shake(8.0, 4.0, 0.22)
		SoundFX.mg_buzz()

	func finish_game(won: bool, extra: Dictionary = {}, banner_title: String = "", banner_sub: String = "", instant: bool = false) -> void:
		if _done:
			return
		_done = true
		active = false
		if won:
			SoundFX.win()
		else:
			SoundFX.lose()
		if instant or banner_title.is_empty():
			completed.emit(won, extra)
			return
		add_child(MinigameShared.create_outcome_banner(won, banner_title, banner_sub))
		_pending_won = won
		_pending_extra = extra
		_banner_timer = 0.85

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
		time_left = maxf(0.0, time_left - delta)
		if hud != null:
			hud.update_timer(time_left, delta)
		_on_game_tick(sim_dt, delta)
		if time_left <= 0.0 and active:
			_on_time_expired()

	func _on_game_tick(_sim_dt: float, _raw_dt: float) -> void:
		pass

	func _on_time_expired() -> void:
		finish_game(false, {}, "Waktu Habis!", "")
