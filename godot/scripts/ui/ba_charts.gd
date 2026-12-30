class_name BaCharts
extends RefCounted
## KOHPITIAM — Reusable Visual-First Business Analyst Charts & Scorecards
## Ported 1:1 from kohpitiam/js/ui/dashboard.js:
## 1. Arc Gauge (Solvabilitas / BEP / Margin)
## 2. Reconciled Cash Waterfall Chart
## 3. Smooth Area Chart (Daily Revenue & Margin)
## 4. Cost Donut Chart (Revenue Mix)
## 5. Interactive Menu Bar Chart (Top 6 Omzet vs HPP + Hover Tooltip)
## 6. 4-Quadrant BCG Menu Engineering Matrix
## 7. What-If Multi-Day Cash Trajectory Line Chart
## 8. Mini Sparkline & Visual Menu Performance Cards

static func compact_rp(num: int) -> String:
	var sign_s: String = "-" if num < 0 else ""
	var a: int = absi(num)
	if a >= 1000000:
		var v: float = float(a) / 1000000.0
		if a % 1000000 == 0:
			return "%s%djt" % [sign_s, int(v)]
		return "%s%sjt" % [sign_s, ("%.1f" % v).replace(".", ",")]
	if a >= 1000:
		return "%s%drb" % [sign_s, int(round(float(a) / 1000.0))]
	return "%s%d" % [sign_s, a]

static func wrap_label(text: String, max_chars: int = 11, max_lines: int = 2) -> Array:
	var raw: String = text.strip_edges()
	if raw.is_empty():
		return [""]
	if raw.length() <= max_chars:
		return [raw]
	var tokens: PackedStringArray = raw.split(" ", false)
	if tokens.size() == 1 and raw.find("/") > 0:
		var parts: PackedStringArray = raw.split("/", false)
		if parts.size() == 2:
			return [parts[0] + "/", parts[1]]
	var lines: Array = []
	var cur: String = ""
	for i in range(tokens.size()):
		var w: String = tokens[i]
		var cand: String = (cur + " " + w) if not cur.is_empty() else w
		if cand.length() <= max_chars or cur.is_empty():
			cur = cand
		elif lines.size() < max_lines - 1:
			lines.append(cur)
			cur = w
		else:
			if cand.length() <= max_chars + 2:
				cur = cand
			break
	if not cur.is_empty():
		lines.append(cur)
	if lines.size() > max_lines:
		lines = lines.slice(0, max_lines)
	return lines

static func _draw_dashed_line(canvas: CanvasItem, p0: Vector2, p1: Vector2, col: Color, width: float = 1.5, dash: float = 5.0, gap: float = 4.0) -> void:
	var total: float = p0.distance_to(p1)
	if total <= 0.01:
		return
	var dir: Vector2 = (p1 - p0) / total
	var d: float = 0.0
	while d < total:
		var seg_end: float = minf(total, d + dash)
		canvas.draw_line(p0 + dir * d, p0 + dir * seg_end, col, width, true)
		d += dash + gap

static func _draw_rounded_rect(canvas: CanvasItem, rect: Rect2, col: Color, radius: float = 5.0, border_col: Color = Color(0, 0, 0, 0), border_w: float = 0.0) -> void:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = col
	var r: int = int(round(radius))
	sb.set_corner_radius_all(r)
	if border_w > 0.0 and border_col.a > 0.0:
		sb.border_color = border_col
		sb.set_border_width_all(int(ceil(border_w)))
	canvas.draw_style_box(sb, rect)

# ==============================================================================
# 1. SEMICIRCULAR SPEEDOMETER ARC GAUGE
# ==============================================================================

static func wrap_label_px(font: Font, font_size: int, text: String, max_px: float, max_lines: int = 2) -> Array:
	var raw: String = text.strip_edges()
	if raw.is_empty():
		return [""]
	var limit: float = maxf(28.0, max_px)
	if font.get_string_size(raw, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size).x <= limit:
		return [raw]

	var tokens: PackedStringArray = raw.split(" ", false)
	var lines: Array = []
	var cur: String = ""
	for i in range(tokens.size()):
		var word: String = tokens[i]
		var cand: String = (cur + " " + word) if not cur.is_empty() else word
		if font.get_string_size(cand, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size).x <= limit:
			cur = cand
		elif not cur.is_empty() and lines.size() < max_lines - 1:
			lines.append(cur)
			cur = word
		else:
			if lines.size() < max_lines - 1 and cur.is_empty():
				lines.append(_fit_single_line_px(font, font_size, word, limit))
				cur = ""
			else:
				cur = _fit_single_line_px(font, font_size, cand, limit)
				break
	if not cur.is_empty():
		lines.append(_fit_single_line_px(font, font_size, cur, limit))
	if lines.size() > max_lines:
		lines = lines.slice(0, max_lines)
	return lines

static func _fit_single_line_px(font: Font, font_size: int, text: String, max_px: float) -> String:
	if font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size).x <= max_px:
		return text
	var ell: String = "…"
	var s: String = text
	while s.length() > 1 and font.get_string_size(s + ell, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size).x > max_px:
		s = s.substr(0, s.length() - 1)
	return s.strip_edges() + ell

static func layout_label_no_clip(font: Font, text: String, max_px: float, max_lines: int = 3, preferred_font_size: int = 10, min_font_size: int = 8) -> Dictionary:
	var raw: String = text.strip_edges()
	if raw.is_empty():
		return {"font_size": preferred_font_size, "lines": [""], "truncated": false, "max_line_w": 0.0}
	var limit: float = maxf(32.0, max_px)

	# Try shrinking font gently (10 -> 9 -> 8) so full menu / waterfall labels fit without ellipsis clipping
	for fsz in range(preferred_font_size, min_font_size - 1, -1):
		if font.get_string_size(raw, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz).x <= limit:
			var w0: float = font.get_string_size(raw, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz).x
			return {"font_size": fsz, "lines": [raw], "truncated": false, "max_line_w": w0}

		var tokens: Array = []
		for raw_tok in raw.split(" ", false):
			var tok_s: String = str(raw_tok)
			if font.get_string_size(tok_s, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz).x > limit and tok_s.find("/") > 0:
				var slash_p: PackedStringArray = tok_s.split("/", false)
				for si in range(slash_p.size()):
					tokens.append(slash_p[si] + ("/" if si < slash_p.size() - 1 else ""))
			else:
				tokens.append(tok_s)

		var lines: Array = []
		var cur: String = ""
		var overflowed: bool = false
		for ti in range(tokens.size()):
			var w_tok: String = str(tokens[ti])
			if font.get_string_size(w_tok, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz).x > limit:
				overflowed = true
				break
			var cand: String = (cur + " " + w_tok) if not cur.is_empty() else w_tok
			if font.get_string_size(cand, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz).x <= limit:
				cur = cand
			else:
				if not cur.is_empty():
					lines.append(cur)
				cur = w_tok
				if lines.size() >= max_lines:
					overflowed = true
					break
		if not overflowed and not cur.is_empty():
			lines.append(cur)
		if not overflowed and lines.size() <= max_lines:
			var mxw: float = 0.0
			for ln in lines:
				mxw = maxf(mxw, font.get_string_size(str(ln), HORIZONTAL_ALIGNMENT_LEFT, -1, fsz).x)
			return {"font_size": fsz, "lines": lines, "truncated": false, "max_line_w": mxw}

	# Last-resort clean wrap at min_font_size
	var fb_lines: Array = wrap_label_px(font, min_font_size, raw, limit, max_lines)
	var fb_maxw: float = 0.0
	var was_trunc: bool = false
	for ln2 in fb_lines:
		var s2: String = str(ln2)
		if s2.ends_with("…"):
			was_trunc = true
		fb_maxw = maxf(fb_maxw, font.get_string_size(s2, HORIZONTAL_ALIGNMENT_LEFT, -1, min_font_size).x)
	return {"font_size": min_font_size, "lines": fb_lines, "truncated": was_trunc, "max_line_w": fb_maxw}

static func compute_gauge_text_layout(w: float, h: float, center_text: String, mono: Font) -> Dictionary:
	var cx: float = round(w * 0.5)
	var cy: float = round(h - 9.0)
	var lw: float = clampf(minf(w, h) * 0.088, 7.0, 10.0)
	var r: float = maxf(24.0, minf(w * 0.40, h - 17.0))
	var arc_inner_edge: float = maxf(14.0, r - lw * 0.5)
	var safe_pad: float = 5.5
	var inner_r: float = maxf(10.0, arc_inner_edge - safe_pad)
	var text_y: float = round(cy - 3.0)

	# Exact chord-circle intersection check at the top corners of the text bounding box!
	# Guarantees hypot(text_w * 0.5, dy_top) <= inner_r < arc_inner_edge for crisp zero-collision numbers.
	var fsize: int = 16
	var draw_text: String = center_text
	var tw: float = 0.0
	var dy_top: float = 0.0
	var chord_safe_w: float = 24.0
	var found: bool = false

	while fsize >= 9:
		var ascent: float = maxf(float(fsize) * 0.78, mono.get_ascent(fsize))
		dy_top = (cy - text_y) + ascent
		tw = mono.get_string_size(center_text, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize).x
		if dy_top < inner_r - 1.5:
			chord_safe_w = maxf(16.0, 2.0 * sqrt(maxf(0.0, inner_r * inner_r - dy_top * dy_top)) - 2.0)
			if tw <= chord_safe_w:
				found = true
				break
		fsize -= 1

	if not found:
		fsize = 9
		var asc_fb: float = maxf(float(fsize) * 0.78, mono.get_ascent(fsize))
		dy_top = minf(inner_r - 2.0, (cy - text_y) + asc_fb)
		chord_safe_w = maxf(16.0, 2.0 * sqrt(maxf(0.0, inner_r * inner_r - dy_top * dy_top)) - 2.0)
		draw_text = _fit_single_line_px(mono, fsize, center_text, chord_safe_w)
		tw = mono.get_string_size(draw_text, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize).x

	var corner_dist: float = sqrt((tw * 0.5) * (tw * 0.5) + dy_top * dy_top)
	var clearance_px: float = arc_inner_edge - corner_dist
	return {
		"cx": cx,
		"cy": cy,
		"r": r,
		"lw": lw,
		"inner_r": inner_r,
		"safe_w": chord_safe_w,
		"font_size": fsize,
		"text": draw_text,
		"text_w": tw,
		"text_x": round(cx - tw * 0.5),
		"text_y": text_y,
		"clearance_px": clearance_px,
	}

static func make_arc_gauge(pct: float, center_text: String, accent_col: Color, min_size: Vector2 = Vector2(148, 92)) -> Control:
	var c: Control = Control.new()
	c.custom_minimum_size = min_size
	c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var clamped: float = clampf(pct, 0.0, 100.0)
	c.draw.connect(func():
		var w: float = c.size.x
		var h: float = c.size.y
		if w < 20.0 or h < 20.0:
			return
		var mono: Font = ThemeBuilder.get_font_mono(700)
		var lay: Dictionary = compute_gauge_text_layout(w, h, center_text, mono)
		var cx: float = float(lay["cx"])
		var cy: float = float(lay["cy"])
		var r: float = float(lay["r"])
		var lw: float = float(lay["lw"])

		# Smooth 64-segment background track arc (PI -> TAU)
		c.draw_arc(Vector2(cx, cy), r, PI, TAU, 64, Color(1.0, 0.94, 0.82, 0.14), lw, true)
		c.draw_circle(Vector2(cx - r, cy), lw * 0.5, Color(1.0, 0.94, 0.82, 0.14))
		c.draw_circle(Vector2(cx + r, cy), lw * 0.5, Color(1.0, 0.94, 0.82, 0.14))

		# Active crisp arc with subtle highlight glow
		if clamped > 0.0:
			var end_ang: float = PI + (clamped / 100.0) * PI
			var segs: int = maxi(12, int(round(64.0 * (clamped / 100.0))))
			c.draw_arc(Vector2(cx, cy), r, PI, end_ang, segs, Color(accent_col.r, accent_col.g, accent_col.b, 0.22), lw + 3.0, true)
			c.draw_arc(Vector2(cx, cy), r, PI, end_ang, segs, accent_col, lw, true)
			c.draw_circle(Vector2(cx - r, cy), lw * 0.5, accent_col)
			c.draw_circle(Vector2(cx + cos(end_ang) * r, cy + sin(end_ang) * r), lw * 0.5, accent_col)

		# Pixel-snapped crisp mono number — guaranteed mathematical clearance inside inner arc!
		var fsize: int = int(lay["font_size"])
		var tx: float = float(lay["text_x"])
		var ty: float = float(lay["text_y"])
		var txt: String = str(lay["text"])
		c.draw_string(mono, Vector2(tx + 1.0, ty + 1.0), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize, Color(0.05, 0.03, 0.02, 0.75))
		c.draw_string(mono, Vector2(tx, ty), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize, Color("#FFF7E4"))
	)
	return c

# ==============================================================================
# 2. RECONCILED CASH WATERFALL CHART (TRUE RUNNING-BALANCE FLOATING STEPS)
# ==============================================================================

static func compute_waterfall_layout(steps: Array) -> Dictionary:
	var bars: Array = []
	var running: int = 0
	var min_v: float = 0.0
	var max_v: float = 0.0
	var component_sum: int = 0
	var total_val: int = 0
	var has_total: bool = false

	for idx in range(steps.size()):
		var s: Dictionary = steps[idx] as Dictionary
		var val: int = int(s.get("val", 0))
		var stype: String = str(s.get("type", "pos"))
		var start_v: int = 0
		var end_v: int = val
		if stype == "total":
			start_v = 0
			end_v = val
			total_val = val
			has_total = true
		else:
			start_v = running
			end_v = running + val
			running = end_v
			component_sum += val
		min_v = minf(min_v, minf(float(start_v), float(end_v)))
		max_v = maxf(max_v, maxf(float(start_v), float(end_v)))
		bars.append({
			"label": str(s.get("label", "")),
			"val": val,
			"type": stype,
			"start_v": start_v,
			"end_v": end_v,
		})

	var balanced: bool = (not has_total) or (component_sum == total_val)
	if absf(max_v - min_v) < 100000.0:
		max_v = maxf(max_v, 150000.0)
	return {
		"bars": bars,
		"min_v": min_v,
		"max_v": max_v,
		"component_sum": component_sum,
		"total_val": total_val if has_total else component_sum,
		"has_total": has_total,
		"balanced": balanced,
	}

static func make_waterfall_chart(steps: Array, min_size: Vector2 = Vector2(0, 244)) -> Control:
	var c: Control = Control.new()
	c.custom_minimum_size = min_size
	c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var data: Array = steps.duplicate(true)
	c.draw.connect(func():
		var w: float = c.size.x
		var h: float = c.size.y
		if w < 40.0 or h < 40.0:
			return
		var sans: Font = ThemeBuilder.get_font_sans(700)
		var mono: Font = ThemeBuilder.get_font_mono(700)
		_draw_rounded_rect(c, Rect2(0, 0, w, h), Color("#1A110C"), 8.0)

		if data.is_empty():
			var msg: String = "Belum ada arus kas"
			var mw: float = sans.get_string_size(msg, HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x
			c.draw_string(sans, Vector2((w - mw) * 0.5, h * 0.5), msg, HORIZONTAL_ALIGNMENT_LEFT, -1, 13, Color("#E2D2B8"))
			return

		var wf: Dictionary = compute_waterfall_layout(data)
		var bars: Array = wf["bars"] as Array
		var min_v: float = float(wf["min_v"])
		var max_v: float = float(wf["max_v"])
		var span_raw: float = maxf(150000.0, max_v - min_v)
		var y_max: float = max_v + span_raw * 0.14
		var y_min: float = min_v - (span_raw * 0.14 if min_v < 0.0 else 0.0)
		var y_span: float = maxf(1.0, y_max - y_min)

		var pad_l: float = 14.0
		var pad_r: float = 14.0
		var pad_t: float = 34.0
		var slot_w: float = (w - pad_l - pad_r) / float(bars.size())

		# Pre-compute wrapped labels (no clipping!) to adapt bottom padding cleanly
		var label_layouts: Array = []
		var max_lbl_lines: int = 1
		var pref_lfsz: int = 10 if bars.size() >= 8 else 11
		for b_item in bars:
			var ll: Dictionary = layout_label_no_clip(sans, str((b_item as Dictionary)["label"]), maxf(34.0, slot_w - 4.0), 3, pref_lfsz, 8)
			label_layouts.append(ll)
			max_lbl_lines = maxi(max_lbl_lines, (ll["lines"] as Array).size())

		var pad_b: float = 20.0 + float(max_lbl_lines) * 13.0
		var chart_h: float = maxf(36.0, h - pad_t - pad_b)
		var bw: float = clampf(slot_w * 0.56, 16.0, 50.0)

		var map_y := func(v: float) -> float:
			return pad_t + ((y_max - v) / y_span) * chart_h

		# Subtle horizontal grid lines
		for gi in range(4):
			var gy: float = pad_t + (chart_h / 3.0) * float(gi)
			c.draw_line(Vector2(pad_l, gy), Vector2(w - pad_r, gy), Color(0.96, 0.91, 0.80, 0.10), 1.0)

		# True Zero Baseline (gold dashed/solid rule)
		var zero_y: float = clampf(map_y.call(0.0), pad_t, pad_t + chart_h)
		c.draw_line(Vector2(pad_l, zero_y), Vector2(w - pad_r, zero_y), Color(0.85, 0.64, 0.25, 0.55), 1.6)
		c.draw_line(Vector2(pad_l, h - pad_b), Vector2(w - pad_r, h - pad_b), Color(0.96, 0.91, 0.80, 0.22), 1.0)

		# Draw floating waterfall bars + dashed balance connector bridges
		for idx in range(bars.size()):
			var b: Dictionary = bars[idx] as Dictionary
			var val: int = int(b["val"])
			var stype: String = str(b["type"])
			var s_y: float = map_y.call(float(int(b["start_v"])))
			var e_y: float = map_y.call(float(int(b["end_v"])))
			var cx: float = pad_l + float(idx) * slot_w + slot_w * 0.5
			var bx: float = cx - bw * 0.5
			var top_y: float = minf(s_y, e_y)
			var bot_y: float = maxf(s_y, e_y)
			var bh: float = maxf(6.0, bot_y - top_y)
			if bot_y - top_y < 6.0:
				top_y = clampf(top_y - (6.0 - (bot_y - top_y)) * 0.5, pad_t, h - pad_b - 6.0)

			var col: Color = Color("#45d19e")
			if stype == "neg":
				col = Color("#f4a261")
			elif stype == "danger":
				col = Color("#ef6461")
			elif stype == "total":
				col = Color("#ffd166") if val >= 0 else Color("#ef6461")

			# Running-balance dashed connector bridge to next bar
			if idx < bars.size() - 1:
				var next_cx: float = pad_l + float(idx + 1) * slot_w + slot_w * 0.5
				var next_bx: float = next_cx - bw * 0.5
				_draw_dashed_line(c, Vector2(bx + bw, e_y), Vector2(next_bx, e_y), Color(0.96, 0.91, 0.80, 0.34), 1.2, 3.0, 3.0)

			# Body + highlight sheen
			_draw_rounded_rect(c, Rect2(bx, top_y, bw, bh), col.darkened(0.18), 4.0, col, 1.5)
			c.draw_rect(Rect2(bx + 2.0, top_y + 2.0, maxf(2.0, bw - 4.0), minf(bh * 0.42, 16.0)), Color(col.r, col.g, col.b, 0.42))

			# Crisp value pill positioned cleanly above bar (never clipped at top)
			var prefix: String = "+" if (val > 0 and stype != "total") else ""
			var val_str: String = "%s%s" % [prefix, compact_rp(val)]
			var vfsize: int = 9 if bars.size() >= 9 else 10
			var tw: float = mono.get_string_size(val_str, HORIZONTAL_ALIGNMENT_LEFT, -1, vfsize).x
			var pw: float = tw + 8.0
			var ph: float = float(vfsize) + 6.0
			var py: float = clampf(top_y - ph - 3.0, 5.0, h - pad_b - ph - 2.0)
			var px: float = clampf(cx - pw * 0.5, 4.0, w - pw - 4.0)
			_draw_rounded_rect(c, Rect2(px, py, pw, ph), Color(0.07, 0.04, 0.03, 0.92), 4.0, Color(0.96, 0.91, 0.80, 0.22), 1.0)
			c.draw_string(mono, Vector2(round(px + (pw - tw) * 0.5), round(py + ph - 4.0)), val_str, HORIZONTAL_ALIGNMENT_LEFT, -1, vfsize, Color("#FFF9EC"))

			# Bottom multi-line label (zero clip/overlap)
			var ll2: Dictionary = label_layouts[idx] as Dictionary
			var lfsize: int = int(ll2["font_size"])
			var lines: Array = ll2["lines"] as Array
			for li in range(lines.size()):
				var ln: String = str(lines[li])
				var lw2: float = sans.get_string_size(ln, HORIZONTAL_ALIGNMENT_LEFT, -1, lfsize).x
				c.draw_string(sans, Vector2(round(cx - lw2 * 0.5), round(h - pad_b + 13.0 + float(li) * 12.5)), ln, HORIZONTAL_ALIGNMENT_LEFT, -1, lfsize, Color("#F6ECD4"))
	)
	return c

# ==============================================================================
# 3. SMOOTH AREA CHART (DAILY REVENUE & MARGIN)
# ==============================================================================

static func make_area_chart(daily_margins: Array, min_size: Vector2 = Vector2(0, 232)) -> Control:
	var c: Control = Control.new()
	c.custom_minimum_size = min_size
	c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var recent: Array = daily_margins.slice(maxi(0, daily_margins.size() - 10), daily_margins.size())
	c.draw.connect(func():
		var w: float = c.size.x
		var h: float = c.size.y
		if w < 40.0 or h < 40.0:
			return
		var sans: Font = ThemeBuilder.get_font_sans(700)
		var mono: Font = ThemeBuilder.get_font_mono(700)
		_draw_rounded_rect(c, Rect2(0, 0, w, h), Color("#1A110C"), 8.0)

		if recent.is_empty():
			var msg: String = "Grafik aktif setelah Hari 1 selesai"
			var mw: float = sans.get_string_size(msg, HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x
			c.draw_string(sans, Vector2((w - mw) * 0.5, h * 0.5), msg, HORIZONTAL_ALIGNMENT_LEFT, -1, 13, Color("#E2D2B8"))
			return

		var max_rev: float = 350000.0
		for d in recent:
			max_rev = maxf(max_rev, float(int(d.get("revenue", 0))))

		var pad_l: float = 52.0
		var pad_r: float = 22.0
		var pad_t: float = 32.0
		var pad_b: float = 38.0
		var cw: float = maxf(30.0, w - pad_l - pad_r)
		var ch: float = maxf(30.0, h - pad_t - pad_b)

		# Horizontal grid + Y ticks
		for gi in range(4):
			var gy: float = pad_t + (ch / 3.0) * float(gi)
			var tval: int = int(round((float(3 - gi) / 3.0) * max_rev))
			c.draw_line(Vector2(pad_l, gy), Vector2(w - pad_r, gy), Color(0.96, 0.91, 0.80, 0.12), 1.0)
			var tstr: String = compact_rp(tval) if tval > 0 else "0"
			var tw: float = mono.get_string_size(tstr, HORIZONTAL_ALIGNMENT_LEFT, -1, 10).x
			c.draw_string(mono, Vector2(pad_l - tw - 7.0, gy + 4.0), tstr, HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#E8DAC0"))

		# Legend
		c.draw_rect(Rect2(pad_l, 9.0, 10.0, 10.0), Color("#45d19e"))
		c.draw_string(sans, Vector2(pad_l + 15.0, 18.0), "Omzet Harian & Margin %", HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#F6ECD4"))

		# Points
		var pts: PackedVector2Array = PackedVector2Array()
		for idx in range(recent.size()):
			var d: Dictionary = recent[idx]
			var rev: float = float(int(d.get("revenue", 0)))
			var px: float = (pad_l + cw * 0.5) if recent.size() == 1 else (pad_l + (float(idx) / float(recent.size() - 1)) * cw)
			var py: float = pad_t + ch - (rev / max_rev) * ch
			pts.append(Vector2(px, py))

		if pts.size() >= 2:
			var poly: PackedVector2Array = PackedVector2Array()
			poly.append(Vector2(pts[0].x, h - pad_b))
			for p in pts:
				poly.append(p)
			poly.append(Vector2(pts[pts.size() - 1].x, h - pad_b))
			c.draw_colored_polygon(poly, Color(0.27, 0.82, 0.62, 0.24))
			c.draw_polyline(pts, Color("#45d19e"), 3.0, true)

		for idx in range(pts.size()):
			var p: Vector2 = pts[idx]
			var d: Dictionary = recent[idx]
			var rev_v: int = int(d.get("revenue", 0))
			var mp: int = int(d.get("margin_pct", 0))
			c.draw_circle(p, 5.5, Color("#141c18"))
			c.draw_circle(p, 4.0, Color("#ffd166"))

			var rstr: String = compact_rp(rev_v)
			var rw: float = mono.get_string_size(rstr, HORIZONTAL_ALIGNMENT_LEFT, -1, 10).x
			c.draw_string(mono, Vector2(p.x - rw * 0.5, maxf(pad_t - 2.0, p.y - 9.0)), rstr, HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#FFF9EC"))

			var dstr: String = "Hr %d" % int(d.get("day", idx + 1))
			var dw: float = sans.get_string_size(dstr, HORIZONTAL_ALIGNMENT_LEFT, -1, 10).x
			c.draw_string(sans, Vector2(p.x - dw * 0.5, h - 20.0), dstr, HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#F6ECD4"))

			var mstr: String = "%d%%" % mp
			var mw2: float = mono.get_string_size(mstr, HORIZONTAL_ALIGNMENT_LEFT, -1, 9).x
			c.draw_string(mono, Vector2(p.x - mw2 * 0.5, h - 7.0), mstr, HORIZONTAL_ALIGNMENT_LEFT, -1, 9, Color("#52B788"))
	)
	return c

# ==============================================================================
# 4. COST DONUT CHART (REVENUE / COST MIX)
# ==============================================================================

static func make_cost_donut_chart(cum: Dictionary, min_size: Vector2 = Vector2(0, 232)) -> Control:
	var c: Control = Control.new()
	c.custom_minimum_size = min_size
	c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var raw_slices: Array = [
		{"label": "Laba Bersih", "val": maxi(0, int(cum.get("net_profit", 0))), "col": Color("#45d19e")},
		{"label": "Modal Bahan", "val": maxi(0, int(cum.get("total_cogs", 0))), "col": Color("#ffd166")},
		{"label": "Gaji Staf", "val": maxi(0, int(cum.get("total_payroll", 0))), "col": Color("#4ea8de")},
		{"label": "Operasional", "val": maxi(0, int(cum.get("total_opex", 0)) + int(cum.get("total_rent", 0)) + int(cum.get("total_interest", 0))), "col": Color("#f4a261")},
		{"label": "Pungli", "val": maxi(0, int(cum.get("total_illegal", 0))), "col": Color("#ef6461")},
	]
	var slices: Array = []
	var total: int = 0
	for s in raw_slices:
		if int(s["val"]) > 0:
			slices.append(s)
			total += int(s["val"])

	c.draw.connect(func():
		var w: float = c.size.x
		var h: float = c.size.y
		if w < 40.0 or h < 40.0:
			return
		var sans: Font = ThemeBuilder.get_font_sans(700)
		var mono: Font = ThemeBuilder.get_font_mono(700)
		_draw_rounded_rect(c, Rect2(0, 0, w, h), Color("#1A110C"), 8.0)

		if total <= 0 or slices.is_empty():
			var msg: String = "Belum ada data transaksi"
			var mw: float = sans.get_string_size(msg, HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x
			c.draw_string(sans, Vector2((w - mw) * 0.5, h * 0.5), msg, HORIZONTAL_ALIGNMENT_LEFT, -1, 13, Color("#E8DAC0"))
			return

		var outer_r: float = minf(76.0, minf(h * 0.34, w * 0.21))
		var inner_r: float = outer_r * 0.60
		var cx: float = maxf(outer_r + 18.0, w * 0.27)
		var cy: float = h * 0.5
		var leg_x: float = maxf(cx + outer_r + 18.0, w * 0.52)

		var ang: float = -PI * 0.5
		for s in slices:
			var sweep: float = (float(int(s["val"])) / float(total)) * TAU
			var segs: int = maxi(6, int(ceil(sweep / 0.14)))
			var poly: PackedVector2Array = PackedVector2Array()
			for k in range(segs + 1):
				var a: float = ang + sweep * (float(k) / float(segs))
				poly.append(Vector2(cx + cos(a) * outer_r, cy + sin(a) * outer_r))
			for k in range(segs, -1, -1):
				var a: float = ang + sweep * (float(k) / float(segs))
				poly.append(Vector2(cx + cos(a) * inner_r, cy + sin(a) * inner_r))
			c.draw_colored_polygon(poly, s["col"] as Color)
			ang += sweep

		# Center hole text
		var lbl1: String = "TOTAL"
		var w1: float = sans.get_string_size(lbl1, HORIZONTAL_ALIGNMENT_LEFT, -1, 10).x
		c.draw_string(sans, Vector2(cx - w1 * 0.5, cy - 5.0), lbl1, HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#E8DAC0"))
		var lbl2: String = compact_rp(total)
		var w2: float = mono.get_string_size(lbl2, HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x
		c.draw_string(mono, Vector2(cx - w2 * 0.5, cy + 12.0), lbl2, HORIZONTAL_ALIGNMENT_LEFT, -1, 13, Color("#ffd166"))

		# Right-side Legend
		var row_step: float = minf(38.0, (h - 24.0) / float(maxi(1, slices.size())))
		var start_y: float = maxf(16.0, (h - float(slices.size()) * row_step) * 0.5)
		for i in range(slices.size()):
			var s: Dictionary = slices[i]
			var ly: float = start_y + float(i) * row_step
			var pct: int = int(round((float(int(s["val"])) / float(total)) * 100.0))
			_draw_rounded_rect(c, Rect2(leg_x, ly + 2.0, 11.0, 11.0), s["col"] as Color, 3.0)
			c.draw_string(sans, Vector2(leg_x + 17.0, ly + 11.0), "%s %d%%" % [str(s["label"]), pct], HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#F6ECD4"))
			c.draw_string(mono, Vector2(leg_x + 17.0, ly + 25.0), GameState.format_short_rp(int(s["val"])), HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#C7B59B"))
	)
	return c

# ==============================================================================
# 5. INTERACTIVE MENU BAR CHART (TOP 6 OMZET VS HPP + HOVER TOOLTIP)
# ==============================================================================

class MenuBarChartControl extends Control:
	var items: Array = []
	var hover_idx: int = -1
	var hover_pos: Vector2 = Vector2.ZERO

	func _init(p_items: Array) -> void:
		items = p_items
		mouse_filter = Control.MOUSE_FILTER_PASS
		mouse_exited.connect(func():
			hover_idx = -1
			queue_redraw()
		)

	func _gui_input(event: InputEvent) -> void:
		if event is InputEventMouseMotion:
			var mm: InputEventMouseMotion = event as InputEventMouseMotion
			hover_pos = mm.position
			var new_idx: int = _hit_test(mm.position.x)
			if new_idx != hover_idx or hover_idx >= 0:
				hover_idx = new_idx
				queue_redraw()

	func _hit_test(mx: float) -> int:
		if items.is_empty():
			return -1
		var pad_l: float = 14.0
		var pad_r: float = 14.0
		var group_w: float = (size.x - pad_l - pad_r) / float(items.size())
		if mx < pad_l or mx > size.x - pad_r or group_w <= 1.0:
			return -1
		return clampi(int((mx - pad_l) / group_w), 0, items.size() - 1)

	func _draw() -> void:
		var w: float = size.x
		var h: float = size.y
		if w < 40.0 or h < 40.0:
			return
		var sans: Font = ThemeBuilder.get_font_sans(700)
		var mono: Font = ThemeBuilder.get_font_mono(700)
		BaCharts._draw_rounded_rect(self, Rect2(0, 0, w, h), Color("#1A110C"), 8.0)

		if items.is_empty():
			var msg: String = "Belum ada data penjualan menu"
			var mw: float = sans.get_string_size(msg, HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x
			draw_string(sans, Vector2((w - mw) * 0.5, h * 0.5), msg, HORIZONTAL_ALIGNMENT_LEFT, -1, 13, Color("#E8DAC0"))
			return

		var max_rev: float = 100000.0
		for it in items:
			max_rev = maxf(max_rev, float(int(it.get("revenue", 0))))

		var pad_l: float = 14.0
		var pad_r: float = 14.0
		var pad_t: float = 44.0
		var group_w: float = (w - pad_l - pad_r) / float(items.size())

		# Pre-layout all Top 6 Menu labels with zero ellipsis clipping & adaptive bottom margin
		var label_layouts: Array = []
		var max_lbl_lines: int = 1
		for it_lbl in items:
			var ll: Dictionary = BaCharts.layout_label_no_clip(sans, str((it_lbl as Dictionary).get("name", "")), maxf(40.0, group_w - 6.0), 3, 10, 8)
			label_layouts.append(ll)
			max_lbl_lines = maxi(max_lbl_lines, (ll["lines"] as Array).size())

		var pad_b: float = 20.0 + float(max_lbl_lines) * 13.0
		var ch: float = maxf(34.0, h - pad_t - pad_b)

		for gi in range(4):
			var gy: float = pad_t + (ch / 3.0) * float(gi)
			draw_line(Vector2(pad_l, gy), Vector2(w - pad_r, gy), Color(0.96, 0.91, 0.80, 0.12), 1.0)
		draw_line(Vector2(pad_l, h - pad_b), Vector2(w - pad_r, h - pad_b), Color(0.85, 0.64, 0.25, 0.45), 1.5)

		# Legend top-right
		var leg_w: float = 152.0
		var leg_x: float = w - leg_w - 10.0
		var leg_y: float = 7.0
		BaCharts._draw_rounded_rect(self, Rect2(leg_x, leg_y, leg_w, 22.0), Color(0.07, 0.04, 0.03, 0.90), 5.0, Color(0.85, 0.64, 0.25, 0.45), 1.0)
		draw_rect(Rect2(leg_x + 10.0, leg_y + 5.0, 11.0, 11.0), Color("#45d19e"))
		draw_string(sans, Vector2(leg_x + 25.0, leg_y + 15.0), "Omzet", HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#FFF9EC"))
		draw_rect(Rect2(leg_x + 84.0, leg_y + 5.0, 11.0, 11.0), Color("#f4a261"))
		draw_string(sans, Vector2(leg_x + 99.0, leg_y + 15.0), "HPP", HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#FFF9EC"))

		for idx in range(items.size()):
			var it: Dictionary = items[idx]
			var slot_l: float = pad_l + float(idx) * group_w
			var cx: float = slot_l + group_w * 0.5
			var bw: float = clampf(group_w * 0.32, 12.0, 26.0)
			var gap: float = 4.0
			var bx: float = cx - (bw * 2.0 + gap) * 0.5
			var rev: int = int(it.get("revenue", 0))
			var cogs: int = int(it.get("cogs", 0))
			var rev_h: float = maxf(6.0, (float(rev) / max_rev) * ch)
			var cogs_h: float = maxf(4.0, (float(cogs) / max_rev) * ch)

			if hover_idx == idx:
				BaCharts._draw_rounded_rect(self, Rect2(slot_l + 3.0, pad_t - 4.0, group_w - 6.0, ch + 8.0), Color(1.0, 0.82, 0.40, 0.12), 6.0)

			BaCharts._draw_rounded_rect(self, Rect2(bx, h - pad_b - rev_h, bw, rev_h), Color("#45d19e"), 4.0)
			BaCharts._draw_rounded_rect(self, Rect2(bx + bw + gap, h - pad_b - cogs_h, bw, cogs_h), Color("#f4a261"), 4.0)

			var rlbl: String = BaCharts.compact_rp(rev)
			var rw: float = mono.get_string_size(rlbl, HORIZONTAL_ALIGNMENT_LEFT, -1, 10).x + 8.0
			var py: float = maxf(33.0, h - pad_b - rev_h - 19.0)
			var px: float = clampf(cx - rw * 0.5, 4.0, w - rw - 4.0)
			BaCharts._draw_rounded_rect(self, Rect2(px, py, rw, 16.0), Color(0.07, 0.04, 0.03, 0.92), 4.0)
			draw_string(mono, Vector2(round(px + 4.0), round(py + 12.0)), rlbl, HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#FFF9EC"))

			var ll2: Dictionary = label_layouts[idx] as Dictionary
			var lfsize: int = int(ll2["font_size"])
			var lines: Array = ll2["lines"] as Array
			var ncol: Color = Color("#FFD166") if hover_idx == idx else Color("#F6ECD4")
			for li in range(lines.size()):
				var ln: String = str(lines[li])
				var lw2: float = sans.get_string_size(ln, HORIZONTAL_ALIGNMENT_LEFT, -1, lfsize).x
				draw_string(sans, Vector2(round(cx - lw2 * 0.5), round(h - pad_b + 14.0 + float(li) * 12.5)), ln, HORIZONTAL_ALIGNMENT_LEFT, -1, lfsize, ncol)

		# Interactive Hover Tooltip
		if hover_idx >= 0 and hover_idx < items.size():
			var hi: Dictionary = items[hover_idx]
			var h_rev: int = int(hi.get("revenue", 0))
			var h_cogs: int = int(hi.get("cogs", 0))
			var h_prof: int = maxi(0, h_rev - h_cogs)
			var h_m: int = int(round((float(h_prof) / float(h_rev)) * 100.0)) if h_rev > 0 else 0
			var tw2: float = 178.0
			var th2: float = 78.0
			var tx: float = clampf(hover_pos.x - tw2 * 0.5, 8.0, w - tw2 - 8.0)
			var ty: float = clampf(hover_pos.y - th2 - 12.0, 8.0, h - th2 - 8.0)
			BaCharts._draw_rounded_rect(self, Rect2(tx, ty, tw2, th2), Color(0.10, 0.06, 0.04, 0.96), 6.0, ThemeBuilder.GOLD_BRIGHT, 1.5)
			draw_string(sans, Vector2(tx + 9.0, ty + 16.0), str(hi.get("name", "")), HORIZONTAL_ALIGNMENT_LEFT, int(tw2 - 16.0), 11, ThemeBuilder.GOLD_BRIGHT)
			draw_string(mono, Vector2(tx + 9.0, ty + 32.0), "Terjual: %d porsi" % int(hi.get("sold", 0)), HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#F6ECD4"))
			draw_string(mono, Vector2(tx + 9.0, ty + 46.0), "Omzet: %s" % GameState.format_short_rp(h_rev), HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#45d19e"))
			draw_string(mono, Vector2(tx + 9.0, ty + 60.0), "HPP: %s" % GameState.format_short_rp(h_cogs), HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#f4a261"))
			draw_string(mono, Vector2(tx + 9.0, ty + 73.0), "Laba: %s (%d%%)" % [GameState.format_short_rp(h_prof), h_m], HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#8CB8DE"))

static func make_menu_bar_chart(ledger: Dictionary, min_size: Vector2 = Vector2(0, 236)) -> Control:
	var items: Array = []
	var ms: Dictionary = ledger.get("menu_stats", {})
	for v in ms.values():
		if int(v.get("revenue", 0)) > 0:
			items.append(v)
	items.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("revenue", 0)) > int(b.get("revenue", 0)))
	if items.size() > 6:
		items = items.slice(0, 6)
	var chart: MenuBarChartControl = MenuBarChartControl.new(items)
	chart.custom_minimum_size = min_size
	chart.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return chart

# ==============================================================================
# 6. 4-QUADRANT MENU ENGINEERING (BCG) MATRIX
# ==============================================================================

static func make_bcg_matrix(ledger: Dictionary, min_size: Vector2 = Vector2(0, 236)) -> Control:
	var c: Control = Control.new()
	c.custom_minimum_size = min_size
	c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var items: Array = []
	var ms: Dictionary = ledger.get("menu_stats", {})
	for v in ms.values():
		if int(v.get("sold", 0)) > 0:
			items.append(v)

	c.draw.connect(func():
		var w: float = c.size.x
		var h: float = c.size.y
		if w < 40.0 or h < 40.0:
			return
		var sans: Font = ThemeBuilder.get_font_sans(700)
		var mono: Font = ThemeBuilder.get_font_mono(700)
		_draw_rounded_rect(c, Rect2(0, 0, w, h), Color("#1A110C"), 8.0)

		var pad_l: float = 34.0
		var pad_r: float = 14.0
		var pad_t: float = 16.0
		var pad_b: float = 30.0
		var cw: float = maxf(40.0, w - pad_l - pad_r)
		var ch: float = maxf(40.0, h - pad_t - pad_b)
		var mid_x: float = pad_l + cw * 0.5
		var mid_y: float = pad_t + ch * 0.5

		# 4 Quadrant fills
		c.draw_rect(Rect2(pad_l, pad_t, cw * 0.5, ch * 0.5), Color(1.0, 0.82, 0.40, 0.11))       # Top-left: Teka-teki
		c.draw_rect(Rect2(mid_x, pad_t, cw * 0.5, ch * 0.5), Color(0.27, 0.82, 0.62, 0.15))      # Top-right: Bintang
		c.draw_rect(Rect2(pad_l, mid_y, cw * 0.5, ch * 0.5), Color(0.91, 0.36, 0.36, 0.12))      # Bottom-left: Beban
		c.draw_rect(Rect2(mid_x, mid_y, cw * 0.5, ch * 0.5), Color(0.31, 0.66, 0.87, 0.11))      # Bottom-right: Kuda Beban

		# Dashed crosshairs
		_draw_dashed_line(c, Vector2(mid_x, pad_t), Vector2(mid_x, pad_t + ch), Color(1, 1, 1, 0.28), 1.5, 5.0, 4.0)
		_draw_dashed_line(c, Vector2(pad_l, mid_y), Vector2(pad_l + cw, mid_y), Color(1, 1, 1, 0.28), 1.5, 5.0, 4.0)

		# Quadrant titles
		c.draw_string(sans, Vector2(pad_l + 8.0, pad_t + 16.0), "TEKA-TEKI (Promo)", HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#ffe28a"))
		c.draw_string(sans, Vector2(pad_l + 8.0, pad_t + ch - 8.0), "BEBAN (Evaluasi)", HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#ff9c9c"))
		var b_txt: String = "BINTANG (Andalan)"
		var bw2: float = sans.get_string_size(b_txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 10).x
		c.draw_string(sans, Vector2(pad_l + cw - bw2 - 8.0, pad_t + 16.0), b_txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#7be3b3"))
		var k_txt: String = "KUDA BEBAN (Cek Harga)"
		var kw2: float = sans.get_string_size(k_txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 10).x
		c.draw_string(sans, Vector2(pad_l + cw - kw2 - 8.0, pad_t + ch - 8.0), k_txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#93c5fd"))

		# Axis captions
		c.draw_string(mono, Vector2(4.0, pad_t + 12.0), "LABA↑", HORIZONTAL_ALIGNMENT_LEFT, -1, 9, Color("#F6ECD4"))
		var x_txt: String = "JUMLAH TERJUAL (POPULARITAS) →"
		var xw: float = mono.get_string_size(x_txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 10).x
		c.draw_string(mono, Vector2(mid_x - xw * 0.5, h - 9.0), x_txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#F6ECD4"))

		if items.is_empty():
			var empty_msg: String = "Buka kedai untuk melihat peta kuadran menu!"
			var ew: float = minf(cw - 20.0, sans.get_string_size(empty_msg, HORIZONTAL_ALIGNMENT_LEFT, -1, 11).x + 24.0)
			_draw_rounded_rect(c, Rect2(mid_x - ew * 0.5, mid_y - 16.0, ew, 32.0), Color(0.08, 0.05, 0.04, 0.94), 7.0, Color(0.85, 0.64, 0.25, 0.65), 1.5)
			var tw3: float = sans.get_string_size(empty_msg, HORIZONTAL_ALIGNMENT_LEFT, -1, 11).x
			c.draw_string(sans, Vector2(mid_x - tw3 * 0.5, mid_y + 4.0), empty_msg, HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#FFF7E4"))
			return

		var max_sold: float = 6.0
		var max_up: float = 14000.0
		var ups: Array = []
		for it in items:
			var s_cnt: int = maxi(1, int(it.get("sold", 0)))
			max_sold = maxf(max_sold, float(s_cnt))
			var up: float = maxf(0.0, float(int(it.get("revenue", 0)) - int(it.get("cogs", 0))) / float(s_cnt))
			ups.append(up)
			max_up = maxf(max_up, up)

		for idx in range(items.size()):
			var it: Dictionary = items[idx]
			var s_cnt: int = int(it.get("sold", 0))
			var up: float = float(ups[idx])
			var px: float = pad_l + 22.0 + (float(s_cnt) / max_sold) * (cw - 44.0)
			var py: float = pad_t + ch - 28.0 - (up / max_up) * (ch - 60.0)
			var is_star: bool = float(s_cnt) >= max_sold * 0.5 and up >= max_up * 0.5

			c.draw_circle(Vector2(px, py), 13.0, Color("#101814"))
			c.draw_circle(Vector2(px, py), 11.0, Color("#45d19e") if is_star else Color("#ffd166"))

			var mid: String = str(it.get("id", ""))
			var icon_tex: Texture2D = PixelAtlas.get_menu_icon(mid)
			if icon_tex != null:
				c.draw_texture_rect(icon_tex, Rect2(px - 8.0, py - 8.0, 16.0, 16.0), false)
			else:
				var m_meta: Dictionary = GameData.get_menu_by_id(mid)
				var short_i: String = str(m_meta.get("name", "M")).left(2).to_upper()
				c.draw_string(mono, Vector2(px - 7.0, py + 4.0), short_i, HORIZONTAL_ALIGNMENT_LEFT, -1, 9, Color("#101814"))

			var tag: String = "%dx" % s_cnt
			var tw4: float = mono.get_string_size(tag, HORIZONTAL_ALIGNMENT_LEFT, -1, 10).x
			c.draw_string(mono, Vector2(px - tw4 * 0.5, py + 23.0), tag, HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#FFF9EC"))
	)
	return c

# ==============================================================================
# 7. WHAT-IF MULTI-DAY CASH TRAJECTORY LINE CHART
# ==============================================================================

static func make_what_if_chart(sim_data: Dictionary, min_size: Vector2 = Vector2(0, 198)) -> Control:
	var c: Control = Control.new()
	c.custom_minimum_size = min_size
	c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var d: Dictionary = sim_data.duplicate(true)

	c.draw.connect(func():
		var w: float = c.size.x
		var h: float = c.size.y
		if w < 40.0 or h < 40.0:
			return
		var sans: Font = ThemeBuilder.get_font_sans(700)
		var mono: Font = ThemeBuilder.get_font_mono(700)
		_draw_rounded_rect(c, Rect2(0, 0, w, h), Color("#1A110C"), 8.0)

		var start_kas: float = float(d.get("start_kas", GameState.kas))
		var base_daily: float = float(d.get("base_daily_net", 0))
		var proj_daily: float = float(d.get("proj_daily_net", 0))
		var capex: float = float(d.get("total_upfront_capex", 0))
		var rem_days: int = maxi(1, int(d.get("rem_days", 5)))
		var show_target: bool = bool(d.get("show_target", GameState.mode == "story"))
		var target_kas: float = float(GameData.BANK_TARGET_KAS)

		# Build multi-day series from day 0 .. rem_days
		var base_vals: Array = []
		var sim_vals: Array = []
		var min_v: float = 0.0
		var max_v: float = maxf(1000000.0, target_kas if show_target else start_kas * 1.2)
		for step_i in range(rem_days + 1):
			var bv: float = start_kas + base_daily * float(step_i)
			var sv: float = (start_kas - capex) + proj_daily * float(step_i)
			base_vals.append(bv)
			sim_vals.append(sv)
			min_v = minf(min_v, minf(bv, sv))
			max_v = maxf(max_v, maxf(bv, sv))

		var span: float = maxf(200000.0, (max_v - min_v) * 1.15)
		var y_min: float = min_v - span * 0.06
		var y_max: float = y_min + span

		var pad_l: float = 54.0
		var pad_r: float = 54.0
		var pad_t: float = 34.0
		var pad_b: float = 34.0
		var cw: float = maxf(40.0, w - pad_l - pad_r)
		var ch: float = maxf(30.0, h - pad_t - pad_b)

		var map_y := func(val: float) -> float:
			return pad_t + ch - ((val - y_min) / maxf(1.0, y_max - y_min)) * ch

		# Grid lines + Y axis ticks
		for gi in range(4):
			var frac: float = float(gi) / 3.0
			var gy: float = pad_t + ch * frac
			var gv: int = int(round(lerpf(y_max, y_min, frac)))
			c.draw_line(Vector2(pad_l, gy), Vector2(w - pad_r, gy), Color(0.96, 0.91, 0.80, 0.12), 1.0)
			var ts: String = compact_rp(gv)
			var tw: float = mono.get_string_size(ts, HORIZONTAL_ALIGNMENT_LEFT, -1, 9).x
			c.draw_string(mono, Vector2(pad_l - tw - 6.0, gy + 3.0), ts, HORIZONTAL_ALIGNMENT_LEFT, -1, 9, Color("#C7B59B"))

		# Story mode 5jt target dashed line
		if show_target:
			var ty: float = clampf(map_y.call(target_kas), pad_t, pad_t + ch)
			_draw_dashed_line(c, Vector2(pad_l, ty), Vector2(w - pad_r, ty), Color("#ffd166"), 1.5, 5.0, 4.0)
			c.draw_string(mono, Vector2(w - pad_r + 4.0, ty + 3.0), "Target", HORIZONTAL_ALIGNMENT_LEFT, -1, 9, Color("#ffd166"))

		var base_pts: PackedVector2Array = PackedVector2Array()
		var sim_pts: PackedVector2Array = PackedVector2Array()
		for step_i in range(rem_days + 1):
			var px: float = pad_l + (float(step_i) / float(rem_days)) * cw
			base_pts.append(Vector2(px, clampf(map_y.call(float(base_vals[step_i])), pad_t, pad_t + ch)))
			sim_pts.append(Vector2(px, clampf(map_y.call(float(sim_vals[step_i])), pad_t, pad_t + ch)))
			# X-axis tick
			if rem_days <= 7 or step_i == 0 or step_i == rem_days or step_i % 2 == 0:
				var xl: String = "Kini" if step_i == 0 else "+%dH" % step_i
				var xw: float = sans.get_string_size(xl, HORIZONTAL_ALIGNMENT_LEFT, -1, 10).x
				c.draw_string(sans, Vector2(px - xw * 0.5, h - 10.0), xl, HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#E8DAC0"))

		var end_base: float = float(base_vals[rem_days])
		var end_sim: float = float(sim_vals[rem_days])
		var better: bool = end_sim >= end_base and end_sim >= 0.0
		var sim_col: Color = Color("#45d19e") if better else Color("#ef6461")

		# Kini line (dashed sky-blue)
		for i in range(base_pts.size() - 1):
			_draw_dashed_line(c, base_pts[i], base_pts[i + 1], Color("#4ea8de"), 2.2, 6.0, 4.0)
		for p in base_pts:
			c.draw_circle(p, 3.0, Color("#4ea8de"))

		# Simulasi area + solid line
		var poly: PackedVector2Array = PackedVector2Array()
		poly.append(Vector2(sim_pts[0].x, pad_t + ch))
		for p in sim_pts:
			poly.append(p)
		poly.append(Vector2(sim_pts[sim_pts.size() - 1].x, pad_t + ch))
		c.draw_colored_polygon(poly, Color(sim_col.r, sim_col.g, sim_col.b, 0.16))
		c.draw_polyline(sim_pts, sim_col, 3.0, true)
		for p in sim_pts:
			c.draw_circle(p, 4.0, Color("#141c18"))
			c.draw_circle(p, 3.0, sim_col)

		# End readout labels on right margin
		var eb_pt: Vector2 = base_pts[base_pts.size() - 1]
		var es_pt: Vector2 = sim_pts[sim_pts.size() - 1]
		var es_y: float = es_pt.y
		var eb_y: float = eb_pt.y
		if absf(es_y - eb_y) < 14.0:
			if es_y <= eb_y:
				es_y -= 7.0
				eb_y += 7.0
			else:
				eb_y -= 7.0
				es_y += 7.0
		c.draw_string(mono, Vector2(eb_pt.x + 5.0, eb_y + 4.0), compact_rp(int(round(end_base))), HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#93c5fd"))
		c.draw_string(mono, Vector2(es_pt.x + 5.0, es_y + 4.0), compact_rp(int(round(end_sim))), HORIZONTAL_ALIGNMENT_LEFT, -1, 10, sim_col)

		# Top legend + Laba/Hari comparison
		c.draw_rect(Rect2(12.0, 9.0, 10.0, 10.0), Color("#4ea8de"))
		c.draw_string(sans, Vector2(26.0, 18.0), "Kini (%s/hr)" % compact_rp(int(round(base_daily))), HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#CFE9F7"))
		c.draw_rect(Rect2(150.0, 9.0, 10.0, 10.0), sim_col)
		c.draw_string(sans, Vector2(164.0, 18.0), "Simulasi (%s/hr)" % compact_rp(int(round(proj_daily))), HORIZONTAL_ALIGNMENT_LEFT, -1, 10, sim_col)
	)
	return c

# ==============================================================================
# 8. MINI SPARKLINE (FOR SUPPLY TANKS)
# ==============================================================================

static func make_mini_sparkline(history: Array, base_price: int, min_size: Vector2 = Vector2(130, 36)) -> Control:
	var c: Control = Control.new()
	c.custom_minimum_size = min_size
	c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var pts_data: Array = history.slice(maxi(0, history.size() - 8), history.size()) if history.size() >= 2 else [base_price, int(history[0]) if not history.is_empty() else base_price]

	c.draw.connect(func():
		var w: float = c.size.x
		var h: float = c.size.y
		if w < 24.0 or h < 16.0:
			return
		_draw_rounded_rect(c, Rect2(0, 0, w, h), Color("#1A110C"), 4.0)
		var min_p: float = float(base_price)
		var max_p: float = float(base_price)
		for v in pts_data:
			min_p = minf(min_p, float(v))
			max_p = maxf(max_p, float(v))
		min_p *= 0.92
		max_p *= 1.08
		var span: float = maxf(100.0, max_p - min_p)

		var base_y: float = h - 6.0 - ((float(base_price) - min_p) / span) * (h - 12.0)
		_draw_dashed_line(c, Vector2(4.0, base_y), Vector2(w - 4.0, base_y), Color(1.0, 0.82, 0.40, 0.35), 1.0, 3.0, 3.0)

		var last_v: float = float(pts_data[pts_data.size() - 1])
		var lcol: Color = Color("#45d19e") if last_v <= float(base_price) else Color("#ff8585")
		var pts: PackedVector2Array = PackedVector2Array()
		for i in range(pts_data.size()):
			var px: float = 6.0 + (float(i) / float(maxi(1, pts_data.size() - 1))) * (w - 12.0)
			var py: float = h - 6.0 - ((float(pts_data[i]) - min_p) / span) * (h - 12.0)
			pts.append(Vector2(px, py))
		if pts.size() >= 2:
			c.draw_polyline(pts, lcol, 2.0, true)
		var ep: Vector2 = pts[pts.size() - 1]
		c.draw_circle(ep, 3.5, lcol)
	)
	return c

# ==============================================================================
# 9. VISUAL MENU PERFORMANCE CARDS GRID
# ==============================================================================

static func build_visual_menu_cards(ledger: Dictionary) -> Control:
	var ms: Dictionary = ledger.get("menu_stats", {})
	var rows: Array = []
	for v in ms.values():
		if int(v.get("sold", 0)) > 0 or int(v.get("lost_stock", 0)) > 0:
			rows.append(v)
	rows.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("revenue", 0)) > int(b.get("revenue", 0)))

	if rows.is_empty():
		return PixelAtlas.make_icon_label_row("coffee", "Belum ada penjualan menu hari ini — buka kedai untuk melihat performa!", 12, ThemeBuilder.TEXT_MUTED, 16, true)

	var max_rev: int = 50000
	for r in rows:
		max_rev = maxi(max_rev, int(r.get("revenue", 0)))

	var grid: GridContainer = GridContainer.new()
	grid.columns = 2
	grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	grid.add_theme_constant_override("h_separation", 10)
	grid.add_theme_constant_override("v_separation", 8)

	for r in rows:
		var mid: String = str(r.get("id", ""))
		var rev: int = int(r.get("revenue", 0))
		var cogs: int = int(r.get("cogs", 0))
		var prof: int = rev - cogs
		var prof_pct: int = clampi(int(round((float(prof) / float(rev)) * 100.0)), 0, 100) if rev > 0 else 0
		var sold: int = int(r.get("sold", 0))
		var lost_s: int = int(r.get("lost_stock", 0))

		var card: PanelContainer = ThemeBuilder.make_card(Color("#20140E"), ThemeBuilder.WOOD_BEVEL, 9)
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var vb: VBoxContainer = VBoxContainer.new()
		vb.add_theme_constant_override("separation", 5)

		var top_hb: HBoxContainer = HBoxContainer.new()
		top_hb.add_theme_constant_override("separation", 8)
		var icon_tex: Texture2D = PixelAtlas.get_menu_icon(mid)
		if icon_tex != null:
			var tr: TextureRect = TextureRect.new()
			tr.texture = icon_tex
			tr.custom_minimum_size = Vector2(28, 28)
			tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			top_hb.add_child(tr)

		var meta_vb: VBoxContainer = VBoxContainer.new()
		meta_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		meta_vb.add_child(ThemeBuilder.make_label(str(r.get("name", mid)), 12, ThemeBuilder.TEXT_LIGHT, false))
		meta_vb.add_child(ThemeBuilder.make_mono_label(
			"+%s  •  Margin %d%%" % [GameState.format_short_rp(prof), prof_pct],
			11,
			Color("#45d19e") if prof >= 0 else Color("#ef6461")
		))
		top_hb.add_child(meta_vb)
		top_hb.add_child(ThemeBuilder.make_badge("%dx" % sold, ThemeBuilder.JADE, ThemeBuilder.BG_CREAM))
		vb.add_child(top_hb)

		# Split visual bar: total width = revenue share, green part = gross profit %
		var bar_c: Control = Control.new()
		bar_c.custom_minimum_size = Vector2(0, 8)
		bar_c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var rev_frac: float = clampf(float(rev) / float(max_rev), 0.08, 1.0)
		var prof_frac: float = clampf(float(prof_pct) / 100.0, 0.0, 1.0)
		bar_c.draw.connect(func():
			var bw2: float = bar_c.size.x
			var bh2: float = bar_c.size.y
			_draw_rounded_rect(bar_c, Rect2(0, 0, bw2, bh2), Color("#140D09"), 3.0)
			var rw2: float = bw2 * rev_frac
			_draw_rounded_rect(bar_c, Rect2(0, 0, rw2, bh2), Color("#f4a261"), 3.0)
			if prof_frac > 0.0:
				_draw_rounded_rect(bar_c, Rect2(0, 0, rw2 * prof_frac, bh2), Color("#45d19e"), 3.0)
		)
		vb.add_child(bar_c)

		if lost_s > 0:
			vb.add_child(PixelAtlas.make_icon_label_row("warning", "%d batal (stok habis)" % lost_s, 10, Color("#ff8585"), 12))

		card.add_child(vb)
		grid.add_child(card)
	return grid
