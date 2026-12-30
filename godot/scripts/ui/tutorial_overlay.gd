class_name TutorialOverlay
extends ColorRect
## KOHPITIAM — True Spotlight Guided Tutorial Engine (1:1 Parity with tutorialSpotlight.js)
## Features:
## - True transparent Spotlight Hole Cutout Mask surrounding Control.get_global_rect() or canvas_rect sub-region
## - 4 outer click-blockers + toggleable center blocker (allow_target_click passthrough)
## - Pure anti-overlap geometry solver compute_spotlight_layout()
## - Animated retro Pixel-Art Pointer Cursor bouncing smoothly toward highlighted target
## - Full keyboard support (Esc = Skip, Right/Enter = Next, Left = Prev)

signal tutorial_opened(tour_key: String)
signal tutorial_closed(tour_key: String, reason: String)

const DIM_COLOR: Color = Color(0.04, 0.025, 0.015, 0.78)
const SHADER_PATH: String = "res://assets/shaders/spotlight_cutout.gdshader"
const CARD_DEFAULT_W: float = 344.0
const CARD_DEFAULT_H: float = 196.0
const CURSOR_SIZE: float = 34.0

var _veil_rect: ColorRect
var _veil_mat: ShaderMaterial

var _tour_key: String = ""
var _steps: Array = []
var _idx: int = 0
var _active: bool = false
var _ctx: Dictionary = {}
var _elapsed: float = 0.0
var _layout: Dictionary = {}
var _allow_target_click: bool = false

var _b_top: Control
var _b_bottom: Control
var _b_left: Control
var _b_right: Control
var _b_center: Control

var _card: PanelContainer
var _badge_lbl: Label
var _title_lbl: Label
var _sub_lbl: Label
var _body_rtl: RichTextLabel
var _skip_btn: Button
var _prev_btn: Button
var _next_btn: Button
var _disable_btn: Button

# ==============================================================================
# PURE GEOMETRY SOLVERS (TESTABLE HEADLESS)
# ==============================================================================

static func project_canvas_sub_rect(canvas_rect: Rect2, sub_rect: Dictionary) -> Rect2:
	if sub_rect.is_empty():
		return canvas_rect
	var log_w: float = maxf(1.0, float(sub_rect.get("logical_w", sub_rect.get("logicalW", 960.0))))
	var log_h: float = maxf(1.0, float(sub_rect.get("logical_h", sub_rect.get("logicalH", 580.0))))
	var sx: float = (canvas_rect.size.x if canvas_rect.size.x > 0.0 else log_w) / log_w
	var sy: float = (canvas_rect.size.y if canvas_rect.size.y > 0.0 else log_h) / log_h
	var left: float = canvas_rect.position.x + float(sub_rect.get("x", 0.0)) * sx
	var top: float = canvas_rect.position.y + float(sub_rect.get("y", 0.0)) * sy
	var w: float = maxf(36.0, float(sub_rect.get("w", 160.0)) * sx)
	var h: float = maxf(32.0, float(sub_rect.get("h", 120.0)) * sy)
	return Rect2(left, top, w, h)

static func _rects_overlap_area(a: Rect2, b: Rect2) -> float:
	var xo: float = maxf(0.0, minf(a.end.x, b.end.x) - maxf(a.position.x, b.position.x))
	var yo: float = maxf(0.0, minf(a.end.y, b.end.y) - maxf(a.position.y, b.position.y))
	return xo * yo

static func compute_spotlight_layout(target_rect: Rect2, viewport_size: Vector2 = Vector2(1280, 720), card_size: Vector2 = Vector2(340, 196), opts: Dictionary = {}) -> Dictionary:
	var vw: float = maxf(320.0, viewport_size.x)
	var vh: float = maxf(320.0, viewport_size.y)
	var pad: float = float(opts.get("padding", 8.0))
	var margin: float = 14.0
	var gap: float = 18.0
	var csz: float = CURSOR_SIZE

	var raw_x: float = target_rect.position.x - pad
	var raw_y: float = target_rect.position.y - pad
	var raw_w: float = maxf(36.0, target_rect.size.x + pad * 2.0)
	var raw_h: float = maxf(32.0, target_rect.size.y + pad * 2.0)

	var hx: float = clampf(raw_x, 6.0, maxf(6.0, vw - 42.0))
	var hy: float = clampf(raw_y, 6.0, maxf(6.0, vh - 38.0))
	var hw: float = minf(raw_w, vw - hx - 6.0)
	var hh: float = minf(raw_h, vh - hy - 6.0)
	var rx: float = 12.0

	if str(opts.get("shape", "rounded")) == "circle":
		var side: float = minf(maxf(hw, hh), minf(vw - 12.0, vh - 12.0))
		var cx0: float = hx + hw * 0.5
		var cy0: float = hy + hh * 0.5
		hx = clampf(cx0 - side * 0.5, 6.0, maxf(6.0, vw - side - 6.0))
		hy = clampf(cy0 - side * 0.5, 6.0, maxf(6.0, vh - side - 6.0))
		hw = side
		hh = side
		rx = round(side * 0.5)

	var hole: Rect2 = Rect2(round(hx), round(hy), round(hw), round(hh))
	var cw: float = minf(maxf(240.0, card_size.x), vw - margin * 2.0)
	var ch: float = minf(maxf(120.0, card_size.y), vh - margin * 2.0)
	var hole_cx: float = hole.position.x + hole.size.x * 0.5
	var hole_cy: float = hole.position.y + hole.size.y * 0.5

	var side_order: Array = []
	var pref: String = str(opts.get("preferred_side", ""))
	if not pref.is_empty():
		side_order.append(pref)
	for s in ["bottom", "top", "right", "left"]:
		if not side_order.has(s):
			side_order.append(s)

	var candidates: Array = []
	for side in side_order:
		var x: float = margin
		var y: float = margin
		match side:
			"bottom":
				x = clampf(hole_cx - cw * 0.5, margin, vw - cw - margin)
				y = hole.end.y + gap
			"top":
				x = clampf(hole_cx - cw * 0.5, margin, vw - cw - margin)
				y = hole.position.y - ch - gap
			"right":
				x = hole.end.x + gap
				y = clampf(hole_cy - ch * 0.5, margin, vh - ch - margin)
			_:
				x = hole.position.x - cw - gap
				y = clampf(hole_cy - ch * 0.5, margin, vh - ch - margin)
		var cx_clamped: float = clampf(x, margin, maxf(margin, vw - cw - margin))
		var cy_clamped: float = clampf(y, margin, maxf(margin, vh - ch - margin))
		var fits_raw: bool = x >= margin and y >= margin and x + cw <= vw - margin and y + ch <= vh - margin
		var ov: float = _rects_overlap_area(Rect2(cx_clamped, cy_clamped, cw, ch), hole)
		candidates.append({
			"side": side,
			"x": round(cx_clamped),
			"y": round(cy_clamped),
			"fits_raw": fits_raw,
			"overlap": ov,
		})

	var chosen: Dictionary = {}
	for c in candidates:
		if bool(c["fits_raw"]) and float(c["overlap"]) <= 0.01:
			chosen = c
			break
	if chosen.is_empty():
		candidates.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return float(a["overlap"]) < float(b["overlap"]))
		chosen = candidates[0]

	var card_rect: Rect2 = Rect2(float(chosen["x"]), float(chosen["y"]), cw, ch)
	var cursor_options: Array = [
		{"edge": "top", "dir": "down", "x": clampf(hole_cx - csz * 0.5, margin, vw - csz - margin), "y": hole.position.y - csz - 6.0},
		{"edge": "bottom", "dir": "up", "x": clampf(hole_cx - csz * 0.5, margin, vw - csz - margin), "y": hole.end.y + 6.0},
		{"edge": "left", "dir": "right", "x": hole.position.x - csz - 6.0, "y": clampf(hole_cy - csz * 0.5, margin, vh - csz - margin)},
		{"edge": "right", "dir": "left", "x": hole.end.x + 6.0, "y": clampf(hole_cy - csz * 0.5, margin, vh - csz - margin)},
	]
	var scored: Array = []
	for opt in cursor_options:
		var ox: float = float(opt["x"])
		var oy: float = float(opt["y"])
		var in_bounds: bool = ox >= 4.0 and oy >= 4.0 and ox + csz <= vw - 4.0 and oy + csz <= vh - 4.0
		var cov: float = _rects_overlap_area(Rect2(ox, oy, csz, csz), card_rect)
		var same_side: float = 120.0 if str(opt["edge"]) == str(chosen["side"]) else 0.0
		var sc: float = (0.0 if in_bounds else 10000.0) + cov * 10.0 + same_side
		var entry: Dictionary = opt.duplicate()
		entry["score"] = sc
		scored.append(entry)
	scored.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return float(a["score"]) < float(b["score"]))
	var best_c: Dictionary = scored[0]

	return {
		"hole": hole,
		"hole_rx": rx,
		"card": {
			"x": float(chosen["x"]),
			"y": float(chosen["y"]),
			"w": round(cw),
			"h": round(ch),
			"side": str(chosen["side"]),
		},
		"cursor": {
			"x": round(clampf(float(best_c["x"]), 4.0, vw - csz - 4.0)),
			"y": round(clampf(float(best_c["y"]), 4.0, vh - csz - 4.0)),
			"dir": str(best_c["dir"]),
			"edge": str(best_c["edge"]),
		},
	}

# ==============================================================================
# LIFECYCLE & SHELL
# ==============================================================================

func _ready() -> void:
	color = Color(0.0, 0.0, 0.0, 0.0) # True cutout drawn in _draw()
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_preset(Control.PRESET_FULL_RECT)
	visible = false
	_build_ui()

func _process(delta: float) -> void:
	if not _active or not visible:
		return
	_elapsed += delta
	queue_redraw()

func _unhandled_input(event: InputEvent) -> void:
	if not _active or not visible:
		return
	if event is InputEventKey and (event as InputEventKey).pressed and not (event as InputEventKey).echo:
		var kc: Key = (event as InputEventKey).keycode
		if kc == KEY_ESCAPE:
			skip_tour()
			get_viewport().set_input_as_handled()
		elif kc == KEY_RIGHT or kc == KEY_ENTER or kc == KEY_KP_ENTER:
			next_step()
			get_viewport().set_input_as_handled()
		elif kc == KEY_LEFT:
			prev_step()
			get_viewport().set_input_as_handled()

func _notification(what: int) -> void:
	if what == NOTIFICATION_RESIZED and _active and visible:
		_update_geometry()

func _build_ui() -> void:
	# True GPU Shader Rounded-Rect / Circle Cutout Veil (ColorRect + ShaderMaterial)
	_veil_rect = ColorRect.new()
	_veil_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	_veil_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_veil_rect.show_behind_parent = true
	_veil_rect.color = DIM_COLOR
	if ResourceLoader.exists(SHADER_PATH):
		var sh: Resource = load(SHADER_PATH)
		if sh is Shader:
			_veil_mat = ShaderMaterial.new()
			_veil_mat.shader = sh as Shader
			_veil_mat.set_shader_parameter("veil_color", DIM_COLOR)
			_veil_mat.set_shader_parameter("feather_px", 1.8)
			_veil_rect.material = _veil_mat
	add_child(_veil_rect)

	# 4 outer click-blockers + 1 center hole blocker (toggled by allow_target_click)
	_b_top = _make_blocker()
	_b_bottom = _make_blocker()
	_b_left = _make_blocker()
	_b_right = _make_blocker()
	_b_center = _make_blocker()
	for b in [_b_top, _b_bottom, _b_left, _b_right, _b_center]:
		add_child(b)

	# Floating Spotlight Explanation Card (matches Web .tut-spotlight-card)
	_card = ThemeBuilder.make_card(Color(0.18, 0.11, 0.08, 0.98), ThemeBuilder.STATUS_GOLD, 15, 3, 12)
	_card.custom_minimum_size = Vector2(CARD_DEFAULT_W, 0)
	_card.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(_card)

	var vb: VBoxContainer = VBoxContainer.new()
	vb.add_theme_constant_override("separation", 8)
	_card.add_child(vb)

	# Card Head: Step Badge + Title & Subtitle
	var head_hb: HBoxContainer = HBoxContainer.new()
	head_hb.add_theme_constant_override("separation", 9)
	var badge_panel: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.STATUS_GOLD, ThemeBuilder.GOLD_BRIGHT, 4, 1, 6)
	_badge_lbl = ThemeBuilder.make_mono_label("1/1", 11, Color("#24140B"))
	badge_panel.add_child(_badge_lbl)
	head_hb.add_child(badge_panel)

	var tvb: VBoxContainer = VBoxContainer.new()
	tvb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	tvb.add_theme_constant_override("separation", 2)
	_title_lbl = ThemeBuilder.make_bold_label("", 14, Color("#FFE599"), true)
	_sub_lbl = ThemeBuilder.make_label("", 11, Color("#D7C6AA"), true)
	tvb.add_child(_title_lbl)
	tvb.add_child(_sub_lbl)
	head_hb.add_child(tvb)
	vb.add_child(head_hb)

	# RichText Body (supports [b]...[/b] highlights)
	_body_rtl = RichTextLabel.new()
	_body_rtl.bbcode_enabled = true
	_body_rtl.fit_content = true
	_body_rtl.scroll_active = false
	_body_rtl.add_theme_font_override("normal_font", ThemeBuilder.get_font_sans(500))
	_body_rtl.add_theme_font_override("bold_font", ThemeBuilder.get_font_sans(700))
	_body_rtl.add_theme_font_size_override("normal_font_size", 13)
	_body_rtl.add_theme_font_size_override("bold_font_size", 13)
	_body_rtl.add_theme_color_override("default_color", ThemeBuilder.TEXT_LIGHT)
	vb.add_child(_body_rtl)

	# Action buttons row
	var act_hb: HBoxContainer = HBoxContainer.new()
	act_hb.add_theme_constant_override("separation", 6)

	_skip_btn = Button.new()
	_skip_btn.text = "Lewati"
	ThemeBuilder.style_button(_skip_btn, "secondary", true)
	_skip_btn.pressed.connect(skip_tour)
	act_hb.add_child(_skip_btn)

	var sp: Control = Control.new()
	sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	act_hb.add_child(sp)

	_prev_btn = Button.new()
	_prev_btn.text = "← Kembali"
	ThemeBuilder.style_button(_prev_btn, "secondary", true)
	_prev_btn.pressed.connect(prev_step)
	act_hb.add_child(_prev_btn)

	_next_btn = Button.new()
	_next_btn.text = "Lanjut →"
	ThemeBuilder.style_button(_next_btn, "gold", true)
	_next_btn.pressed.connect(next_step)
	act_hb.add_child(_next_btn)
	vb.add_child(act_hb)

	# Disable auto-tour subtle footer (matches Web .tut-card-footer-opt)
	vb.add_child(HSeparator.new())
	var foot_hb: HBoxContainer = HBoxContainer.new()
	foot_hb.alignment = BoxContainer.ALIGNMENT_END
	_disable_btn = Button.new()
	_disable_btn.text = "Matikan tur otomatis"
	_disable_btn.flat = true
	_disable_btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	_disable_btn.add_theme_font_size_override("font_size", 11)
	_disable_btn.add_theme_color_override("font_color", Color("#D7C6AA"))
	_disable_btn.add_theme_color_override("font_hover_color", Color("#FFE599"))
	_disable_btn.pressed.connect(disable_auto_tours)
	foot_hb.add_child(_disable_btn)
	vb.add_child(foot_hb)

func _make_blocker() -> Control:
	var c: Control = Control.new()
	c.mouse_filter = Control.MOUSE_FILTER_STOP
	return c

# ==============================================================================
# PUBLIC API
# ==============================================================================

func is_active() -> bool:
	return _active and visible

func get_current_step_index() -> int:
	return _idx

func get_total_steps() -> int:
	return _steps.size()

func get_current_layout() -> Dictionary:
	return _layout

func has_spotlight_shader() -> bool:
	return _veil_mat != null and _veil_mat.shader != null

static func ensure_target_scrolled_into_view(ctrl: Control) -> bool:
	if ctrl == null or not is_instance_valid(ctrl):
		return false
	var scrolled: bool = false
	var p: Node = ctrl.get_parent()
	while p != null:
		if p is ScrollContainer:
			var sc: ScrollContainer = p as ScrollContainer
			var sc_rect: Rect2 = sc.get_global_rect()
			var t_rect: Rect2 = ctrl.get_global_rect()
			var outside_v: bool = t_rect.position.y < sc_rect.position.y + 8.0 or t_rect.end.y > sc_rect.end.y - 8.0
			var outside_h: bool = t_rect.position.x < sc_rect.position.x + 8.0 or t_rect.end.x > sc_rect.end.x - 8.0
			if outside_v or outside_h:
				sc.ensure_control_visible(ctrl)
				# Deterministic fallback when viewport has not yet performed a layout pass
				if outside_v and sc_rect.size.y > 16.0:
					var rel_y: float = t_rect.position.y - sc_rect.position.y + float(sc.scroll_vertical)
					var desired_v: int = maxi(0, int(round(rel_y - sc_rect.size.y * 0.25)))
					sc.scroll_vertical = desired_v
				scrolled = true
		p = p.get_parent()
	return scrolled

func maybe_start(tour_key: String, force: bool = false, ctx: Dictionary = {}) -> bool:
	if not TutorialScripts.has_script(tour_key):
		return false
	if not force and (GameState.tutorial_auto_disabled or GameState.is_tutorial_done(tour_key)):
		return false
	var built: Array = TutorialScripts.get_steps(tour_key, ctx)
	if built.is_empty():
		return false
	_tour_key = tour_key
	_ctx = ctx.duplicate(true)
	_steps = built
	_idx = 0
	_elapsed = 0.0
	_active = true
	visible = true
	SoundFX.set_modal_muffle("tutorial", true)
	tutorial_opened.emit(_tour_key)
	_render_step()
	return true

func next_step() -> void:
	if not _active:
		return
	SoundFX.play_click()
	if _idx < _steps.size() - 1:
		_idx += 1
		_render_step()
	else:
		_finish("complete")

func prev_step() -> void:
	if not _active or _idx <= 0:
		return
	SoundFX.play_click()
	_idx -= 1
	_render_step()

func skip_tour() -> void:
	if not _active:
		return
	SoundFX.play_click()
	_finish("skip")

func disable_auto_tours() -> void:
	if not _active:
		return
	SoundFX.play_click()
	GameState.tutorial_auto_disabled = true
	_finish("disable_auto")

func close_active(reason: String = "dismiss") -> void:
	if not _active:
		return
	var tk: String = _tour_key
	_active = false
	visible = false
	SoundFX.set_modal_muffle("tutorial", false)
	tutorial_closed.emit(tk, reason)

func _finish(reason: String) -> void:
	var tk: String = _tour_key
	if not tk.is_empty():
		GameState.set_tutorial_done(tk, true)
	_active = false
	visible = false
	SoundFX.set_modal_muffle("tutorial", false)
	tutorial_closed.emit(tk, reason)

# ==============================================================================
# STEP RENDERING & TARGET RESOLUTION
# ==============================================================================

func _render_step() -> void:
	if not _active or _idx < 0 or _idx >= _steps.size():
		return
	var st: Dictionary = _steps[_idx]
	_badge_lbl.text = "%d/%d" % [_idx + 1, _steps.size()]
	_title_lbl.text = str(st.get("title", ""))
	var sub: String = str(st.get("subtitle", ""))
	_sub_lbl.text = sub
	_sub_lbl.visible = not sub.is_empty()
	_body_rtl.text = str(st.get("body", ""))
	_prev_btn.visible = _idx > 0
	_prev_btn.disabled = _idx == 0
	_next_btn.text = "Lanjut ->" if _idx < _steps.size() - 1 else "Selesai"
	_allow_target_click = bool(st.get("allow_target_click", false))

	_update_geometry()
	ThemeBuilder.animate_tab_swap(_card)
	# Re-sync cleanly on next frame after RichTextLabel layout settles
	call_deferred("_update_geometry")

func _find_controls_by_tour_id(root: Node, target_id: String, out: Array) -> void:
	if root == null:
		return
	if root is Control:
		var ctrl: Control = root as Control
		if not ctrl.is_visible_in_tree():
			return
		if ctrl.has_meta("tour_id") and str(ctrl.get_meta("tour_id")) == target_id:
			out.append(ctrl)
	for child in root.get_children():
		_find_controls_by_tour_id(child, target_id, out)

func _resolve_step_rect(step: Dictionary, vp_size: Vector2) -> Rect2:
	var root: Node = get_tree().root if is_inside_tree() else get_parent()
	var targets: Array = []

	if step.has("selectors"):
		for sel in (step["selectors"] as Array):
			_find_controls_by_tour_id(root, str(sel), targets)
	if targets.is_empty() and step.has("selector"):
		_find_controls_by_tour_id(root, str(step["selector"]), targets)
	if targets.is_empty() and step.has("fallback_selector"):
		_find_controls_by_tour_id(root, str(step["fallback_selector"]), targets)

	if not targets.is_empty():
		ensure_target_scrolled_into_view(targets[0] as Control)

	var union_rect: Rect2 = Rect2()
	var has_rect: bool = false
	for t in targets:
		var c: Control = t as Control
		var r: Rect2 = c.get_global_rect()
		if r.size.x > 0.0 or r.size.y > 0.0:
			union_rect = r if not has_rect else union_rect.merge(r)
			has_rect = true

	if has_rect and step.has("canvas_rect"):
		union_rect = project_canvas_sub_rect(union_rect, step["canvas_rect"] as Dictionary)

	if not has_rect:
		return Rect2(vp_size.x * 0.35, vp_size.y * 0.25, 280.0, 150.0)
	return union_rect

func _update_geometry() -> void:
	if not _active or _idx < 0 or _idx >= _steps.size():
		return
	var st: Dictionary = _steps[_idx]
	var vp: Vector2 = size if (size.x > 64.0 and size.y > 64.0) else Vector2(1280.0, 720.0)
	var target_rect: Rect2 = _resolve_step_rect(st, vp)

	var card_min: Vector2 = _card.get_combined_minimum_size()
	var csz: Vector2 = Vector2(
		maxf(CARD_DEFAULT_W, card_min.x),
		maxf(150.0, card_min.y if card_min.y > 60.0 else CARD_DEFAULT_H)
	)
	_layout = compute_spotlight_layout(target_rect, vp, csz, {
		"padding": float(st.get("padding", 8.0)),
		"shape": str(st.get("shape", "rounded")),
		"preferred_side": str(st.get("preferred_side", "bottom")),
	})

	var hole: Rect2 = _layout["hole"] as Rect2
	var card_d: Dictionary = _layout["card"]

	# Sync GPU Spotlight Cutout Shader uniforms (rounded-rect or circle hole)
	if _veil_mat != null:
		var rx: float = minf(float(_layout.get("hole_rx", 12.0)), minf(hole.size.x, hole.size.y) * 0.5)
		_veil_mat.set_shader_parameter("viewport_size", vp)
		_veil_mat.set_shader_parameter("hole_rect", Vector4(hole.position.x, hole.position.y, hole.size.x, hole.size.y))
		_veil_mat.set_shader_parameter("hole_radius", rx)
		_veil_mat.set_shader_parameter("veil_color", DIM_COLOR)

	# Position 4 outer blockers around the transparent spotlight hole
	_apply_box(_b_top, 0.0, 0.0, vp.x, hole.position.y)
	_apply_box(_b_bottom, 0.0, hole.end.y, vp.x, maxf(0.0, vp.y - hole.end.y))
	_apply_box(_b_left, 0.0, hole.position.y, hole.position.x, hole.size.y)
	_apply_box(_b_right, hole.end.x, hole.position.y, maxf(0.0, vp.x - hole.end.x), hole.size.y)

	# Center blocker: allow passthrough click when allow_target_click == true!
	_apply_box(_b_center, hole.position.x, hole.position.y, hole.size.x, hole.size.y)
	_b_center.mouse_filter = Control.MOUSE_FILTER_IGNORE if _allow_target_click else Control.MOUSE_FILTER_STOP

	# Position floating card
	_card.position = Vector2(float(card_d["x"]), float(card_d["y"]))
	_card.size = Vector2(float(card_d["w"]), csz.y)
	queue_redraw()

func _apply_box(ctrl: Control, x: float, y: float, w: float, h: float) -> void:
	ctrl.position = Vector2(maxf(0.0, x), maxf(0.0, y))
	ctrl.size = Vector2(maxf(0.0, w), maxf(0.0, h))

# ==============================================================================
# TRUE SPOTLIGHT HOLE CUTOUT MASK & ANIMATED PIXEL CURSOR RENDERER
# ==============================================================================

func _draw() -> void:
	if not _active or _layout.is_empty():
		return
	var w: float = size.x
	var h: float = size.y
	if w < 10.0 or h < 10.0:
		return

	var hole: Rect2 = _layout["hole"] as Rect2
	var rx: float = minf(float(_layout.get("hole_rx", 12.0)), minf(hole.size.x, hole.size.y) * 0.5)

	# 1. Fallback 4-rect dark veil ONLY if shader material is unavailable
	if _veil_mat == null:
		draw_rect(Rect2(0.0, 0.0, w, maxf(0.0, hole.position.y)), DIM_COLOR)
		draw_rect(Rect2(0.0, hole.end.y, w, maxf(0.0, h - hole.end.y)), DIM_COLOR)
		draw_rect(Rect2(0.0, hole.position.y, maxf(0.0, hole.position.x), hole.size.y), DIM_COLOR)
		draw_rect(Rect2(hole.end.x, hole.position.y, maxf(0.0, w - hole.end.x), hole.size.y), DIM_COLOR)

	# 2. Pulsing Golden Spotlight Ring around the cutout hole
	var pulse: float = 0.72 + absf(sin(_elapsed * 3.2)) * 0.28
	var ring_sb: StyleBoxFlat = StyleBoxFlat.new()
	ring_sb.bg_color = Color(0, 0, 0, 0)
	ring_sb.border_color = Color(1.0, 0.82, 0.40, pulse)
	ring_sb.set_border_width_all(3)
	ring_sb.set_corner_radius_all(int(round(rx)))
	draw_style_box(ring_sb, hole.grow(1.0))

	var outer_sb: StyleBoxFlat = StyleBoxFlat.new()
	outer_sb.bg_color = Color(0, 0, 0, 0)
	outer_sb.border_color = Color(1.0, 0.82, 0.40, 0.28 * pulse)
	outer_sb.set_border_width_all(2)
	outer_sb.set_corner_radius_all(int(round(rx)) + 3)
	draw_style_box(outer_sb, hole.grow(5.0))

	# 3. Animated Retro Pixel-Art Pointer Cursor
	var cur: Dictionary = _layout.get("cursor", {})
	if not cur.is_empty():
		var dir: String = str(cur.get("dir", "down"))
		var bounce: float = sin(_elapsed * 6.0) * 5.0
		var offset: Vector2 = Vector2.ZERO
		match dir:
			"down":
				offset = Vector2(0.0, bounce)
			"up":
				offset = Vector2(0.0, -bounce)
			"right":
				offset = Vector2(bounce, 0.0)
			"left":
				offset = Vector2(-bounce, 0.0)
		var pos: Vector2 = Vector2(float(cur["x"]), float(cur["y"])) + offset
		_draw_pixel_cursor(pos, dir)

func _draw_pixel_cursor(top_left: Vector2, dir: String) -> void:
	var center: Vector2 = top_left + Vector2(CURSOR_SIZE * 0.5, CURSOR_SIZE * 0.5)
	var angle: float = 0.0
	match dir:
		"left":
			angle = PI * 0.5
		"up":
			angle = PI
		"right":
			angle = PI * 1.5
		_:
			angle = 0.0

	# Retro chunky pixel arrow (outline + bright gold body + cream shine)
	var outline: PackedVector2Array = PackedVector2Array([
		Vector2(-5, -14), Vector2(5, -14), Vector2(5, -2),
		Vector2(12, -2), Vector2(0, 14), Vector2(-12, -2), Vector2(-5, -2),
	])
	var body: PackedVector2Array = PackedVector2Array([
		Vector2(-3, -12), Vector2(3, -12), Vector2(3, 0),
		Vector2(9, 0), Vector2(0, 11), Vector2(-9, 0), Vector2(-3, 0),
	])
	var shine: PackedVector2Array = PackedVector2Array([
		Vector2(-2, -10), Vector2(0, -10), Vector2(0, -1), Vector2(-2, -1),
	])

	draw_colored_polygon(_xform_poly(outline, center, angle), Color("#2A1A14"))
	draw_colored_polygon(_xform_poly(body, center, angle), Color("#FFD166"))
	draw_colored_polygon(_xform_poly(shine, center, angle), Color("#FFF7D6"))

func _xform_poly(pts: PackedVector2Array, origin: Vector2, angle: float) -> PackedVector2Array:
	var out: PackedVector2Array = PackedVector2Array()
	for p in pts:
		out.append(origin + p.rotated(angle))
	return out
