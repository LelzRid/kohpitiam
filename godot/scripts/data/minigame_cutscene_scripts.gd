class_name MinigameCutsceneScripts
extends RefCounted
## KOHPITIAM — Complete 12×2 = 24 Post-Minigame Win/Lose Anime Storyboards
## Loaded directly from res://data/minigame_cutscenes.json (exported read-only from kohpitiam/js/data/minigameCutsceneScripts.js)

const DATA_PATH: String = "res://data/minigame_cutscenes.json"

const BG_MAP: Dictionary = {
	"bg_street": "res://assets/art/bg_cutscene_street.webp",
	"bg_dawn": "res://assets/art/bg_cutscene_dawn.webp",
	"bg_bank": "res://assets/art/bg_cutscene_bank.webp",
	"bg_interior": "res://assets/art/bg_kopitiam_interior.webp",
}

const MINIGAME_IDS: Array = [
	"day1_banner",
	"day2_jukir",
	"day3_ormas",
	"day4_traffic",
	"day5_rats",
	"day6_audit",
	"day7_duel",
	"endless_espresso_rush",
	"endless_bpom_inspect",
	"endless_fake_qris",
	"endless_blackout",
	"endless_flash_viral",
]

static var _cache: Dictionary = {}

static func _ensure_loaded() -> Dictionary:
	if not _cache.is_empty():
		return _cache
	if not FileAccess.file_exists(DATA_PATH):
		push_error("[MinigameCutsceneScripts] Missing JSON file: %s" % DATA_PATH)
		return {}
	var f: FileAccess = FileAccess.open(DATA_PATH, FileAccess.READ)
	if f == null:
		return {}
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	if typeof(parsed) == TYPE_DICTIONARY:
		_cache = parsed as Dictionary
	return _cache

static func is_loaded_from_json() -> bool:
	var data: Dictionary = _ensure_loaded()
	return int(data.get("total_storyboards", 0)) >= 24

static func get_storyboard(mg_id: String, won: bool) -> Dictionary:
	var data: Dictionary = _ensure_loaded()
	var storyboards: Dictionary = data.get("storyboards", {}) as Dictionary
	if not storyboards.has(mg_id):
		return {}
	var pair: Dictionary = storyboards[mg_id] as Dictionary
	var key: String = "win" if won else "lose"
	if not pair.has(key):
		return {}
	return (pair[key] as Dictionary).duplicate(true)

static func _normalize_actors(raw_actors: Array) -> Array:
	var out: Array = []
	for raw_a in raw_actors:
		if typeof(raw_a) != TYPE_DICTIONARY:
			continue
		var a: Dictionary = (raw_a as Dictionary).duplicate(true)
		if not a.has("act") and a.has("act_type"):
			a["act"] = str(a["act_type"])
		out.append(a)
	return out

static func _infer_side(beat: Dictionary) -> String:
	if beat.has("side") and not str(beat["side"]).is_empty():
		return str(beat["side"])
	var spk_id: String = str(beat.get("speaker_id", "")).to_lower()
	for raw_a in (beat.get("actors", []) as Array):
		if typeof(raw_a) == TYPE_DICTIONARY:
			var a: Dictionary = raw_a as Dictionary
			if bool(a.get("active", false)) or str(a.get("id", "")).to_lower() == spk_id:
				return "right" if float(a.get("x", 0.35)) >= 0.52 else "left"
	return "left"

static func _extract_callout_text(callout_val: Variant) -> String:
	if typeof(callout_val) == TYPE_DICTIONARY:
		return str((callout_val as Dictionary).get("text", ""))
	if typeof(callout_val) == TYPE_STRING:
		return str(callout_val)
	return ""

static func build_story_script(mg_id: String, won: bool) -> Dictionary:
	var board: Dictionary = get_storyboard(mg_id, won)
	if board.is_empty():
		return {}
	var beats: Array = board.get("beats", []) as Array
	if beats.is_empty():
		return {}

	var opening: Dictionary = board.get("opening_impact", {}) as Dictionary
	var cut_in: Dictionary = board.get("cut_in", {}) as Dictionary
	var default_particles: String = str(board.get("theme_particles", "coffee_gold"))
	var first_bg_key: String = str((beats[0] as Dictionary).get("bg", "bg_street"))
	var first_bg: String = str(BG_MAP.get(first_bg_key, BG_MAP["bg_street"]))

	var lines: Array = []
	for i in range(beats.size()):
		var b: Dictionary = beats[i] as Dictionary
		var bg_path: String = str(BG_MAP.get(str(b.get("bg", first_bg_key)), first_bg))
		var sl_raw: Variant = b.get("speed_lines", false)
		var has_speed_lines: bool = false
		if typeof(sl_raw) == TYPE_BOOL:
			has_speed_lines = bool(sl_raw)
		elif typeof(sl_raw) == TYPE_STRING:
			has_speed_lines = not str(sl_raw).strip_edges().is_empty()
		var callout_raw: Variant = b.get("callout", {})
		var callout_dict: Dictionary = {}
		if typeof(callout_raw) == TYPE_DICTIONARY:
			callout_dict = (callout_raw as Dictionary).duplicate(true)
		elif typeof(callout_raw) == TYPE_STRING and not str(callout_raw).is_empty():
			callout_dict = {"text": str(callout_raw), "x": 0.5, "y": 0.24, "color": "#FFD166", "rot": -0.10}
		var line: Dictionary = {
			"speaker": str(b.get("speaker", "Awen")),
			"speaker_name": str(b.get("speaker", "Awen")),
			"speaker_id": str(b.get("speaker_id", "awen")),
			"portrait": str(b.get("speaker_id", "awen")),
			"emotion": str(b.get("speaker_emotion", "neutral")),
			"side": _infer_side(b),
			"bg_switch": bg_path,
			"scene_id": str(b.get("scene_id", "street_front")),
			"mood": str(b.get("mood", "sunset" if won else "rain")),
			"letterbox_px": float(b.get("letterbox_px", 22.0 if won else 34.0)),
			"speed_lines": has_speed_lines,
			"speed_lines_color": str(sl_raw) if typeof(sl_raw) == TYPE_STRING else "",
			"cracks": bool(b.get("cracks", false)),
			"desaturate": float(b.get("desaturate", 0.0 if won else 0.85)),
			"celebration": bool(b.get("celebration", false)),
			"theme_particles": str(b.get("override_particles", default_particles)),
			"transition": str(b.get("transition", "")),
			"camera_anim": (b.get("camera", {}) as Dictionary).duplicate(true),
			"actors": _normalize_actors(b.get("actors", []) as Array),
			"beat_pause_ms": int(b.get("beat_pause_ms", 350)),
			"sfx_event": str(b.get("sfx", "")),
			"shake": (i == 0),
			"callout": callout_dict,
			"use_key_cg": bool(b.get("use_key_cg", false)),
			"key_cg": str(board.get("key_cg_id", "")) if bool(b.get("use_key_cg", false)) else "",
			"text": str(b.get("text", "")),
		}
		if i == 0 and not cut_in.is_empty():
			line["cut_in_label"] = str(cut_in.get("label", ""))
			line["cut_in_actor"] = str(cut_in.get("actor", "awen"))
			line["cut_in_accent"] = str(cut_in.get("accent", "#FFD166"))
		lines.append(line)

	var tag_status: String = "KEMENANGAN KRISIS" if won else "DAMPAK KRISIS"
	var action_lbl: String = "MASUK EVALUASI AKHIR BANK ->" if mg_id == "day7_duel" else "LANJUT KE FASE PERSIAPAN ->"
	return {
		"id": "%s_%s" % [mg_id, "win" if won else "lose"],
		"minigame_id": mg_id,
		"pattern": str(board.get("pattern", "")),
		"key_cg_id": str(board.get("key_cg_id", "")),
		"theme_particles": default_particles,
		"opening_impact": opening.duplicate(true),
		"cut_in": cut_in.duplicate(true),
		"episode_code": "PASCA-MINIGAME",
		"chapter_title": "",
		"chapter_tag": "%s  •  HARI %d" % [tag_status, GameState.day],
		"location": "Reaksi Lapangan Kedai Hok Seng",
		"bg": first_bg,
		"mood": str((beats[0] as Dictionary).get("mood", "sunset" if won else "rain")),
		"bgm_track": "cutscene_warm" if won else "cutscene_tension",
		"cinematic_letterbox": "subtle" if won else "cinema",
		"is_post_minigame": true,
		"won": won,
		"action_label": action_lbl,
		"lines": lines,
	}

static func build_consequence_summary(mg_id: String, won: bool, extra: Dictionary = {}) -> Dictionary:
	var cons: Dictionary = BalanceConfig.MINIGAME_CONSEQUENCES.get(mg_id, {})
	var bond_fx: Dictionary = GameState.get_bond_effects()
	var pen_red: float = float(bond_fx.get("crisis_penalty_reduction", 0.0))
	var headline: String = "Krisis Lapangan Teratasi!" if won else "Dampak Operasional Berlaku Hari Ini"
	var summary: String = ""

	if mg_id.begins_with("endless_"):
		if won:
			var w: Dictionary = cons.get("win", {})
			var parts: Array = []
			if int(w.get("cash", 0)) != 0:
				parts.append("Bonus Kas +%s" % GameState.format_rp(int(w["cash"])))
			if int(w.get("data", 0)) != 0:
				parts.append("Data +%d" % int(w["data"]))
			if int(w.get("percaya", 0)) != 0:
				parts.append("Percaya +%d" % int(w["percaya"]))
			headline = "Krisis Endless Berhasil Diatasi!"
			summary = "Penanganan cepat menjaga reputasi kedai. " + (", ".join(parts) if not parts.is_empty() else "Skor Endless bertambah.")
		else:
			var l: Dictionary = cons.get("lose", {})
			var parts_l: Array = []
			var cash_pen: int = int(round(float(l.get("cash", 0)) * (1.0 - pen_red)))
			if cash_pen != 0:
				parts_l.append("Biaya Darurat %s" % GameState.format_rp(cash_pen))
			if int(l.get("percaya", 0)) != 0:
				parts_l.append("Percaya %d" % int(l["percaya"]))
			if float(l.get("stock_keep_ratio", 1.0)) < 1.0:
				parts_l.append("Sisa stok terselamatkan %d%%" % int(round(float(l["stock_keep_ratio"]) * 100.0)))
			headline = "Krisis Endless Belum Teratasi"
			summary = "Kerugian operasional tercatat hari ini: " + (", ".join(parts_l) if not parts_l.is_empty() else "Efisiensi shift menurun.")
		return {"headline": headline, "summary": summary}

	match mg_id:
		"day1_banner":
			headline = "Spanduk Sabotase Bryan Tumbang!" if won else "Spanduk Bryan Masih Terpasang"
			summary = "Papan menu otentik Hok Seng berdiri tegak. Data +1." if won else "Lalu lintas pelanggan pagi terpotong -18% hari ini akibat spanduk rival."
		"day2_jukir":
			headline = "Trotoar Bebas Pungli Parkir!" if won else "Oknum Jukir Menguasai Parkiran"
			summary = "Pelanggan parkir nyaman tanpa pungli liar. Trofi Jalanan Bersih terbuka." if won else "Potongan liar 5% omzet harian berlaku selama shift Hari 2."
		"day3_ormas":
			headline = "Proposal Fiktif Ormas Dipatahkan!" if won else "Intimidasi Ormas Berdampak Hari Ini"
			if won:
				summary = "Pasal retribusi resmi membungkam pungli. Data +2, Percaya +1."
			elif bool(extra.get("paid_upeti", false)):
				var fee: int = int(round(600000.0 * (1.0 - pen_red)))
				summary = "Setoran upeti dibayar (-%s, Percaya -1) agar meja teras tetap bisa dipakai." % GameState.format_rp(fee)
			else:
				summary = "Menolak membayar pungli — separuh meja teras diblokir oknum hari ini."
		"day4_traffic":
			headline = "Pikap Logistik Tiba Tepat Waktu!" if won else "Pikap Bahan Terjebak Macet"
			summary = "Seluruh pasokan susu, roti, telur, dan es kristal tiba 100% aman." if won else "40% stok bahan segar rusak di perjalanan akibat keterlambatan."
		"day5_rats":
			headline = "Kawanan Tikus Gudang Berhasil Dihalau!" if won else "Dilema Stok Gudang Terkontaminasi"
			if won:
				summary = "100% stok gudang selamat di tengah lonjakan pajak impor +40%."
			elif str(extra.get("rat_choice", "discard")) == "serve":
				var pen_p: int = int(cons.get("lose_serve", {}).get("percaya", -3))
				summary = "Memilih tetap menyajikan stok terkontaminasi (Percaya %d & risiko reputasi serius)." % pen_p
			else:
				var d_gain: int = int(cons.get("lose_discard", {}).get("data", 1))
				summary = "50%% stok kopi & roti dibuang demi higienitas pangan (Data +%d)." % d_gain
		"day6_audit":
			headline = "Sertifikat Palsu Mafia Tanah Terbongkar!" if won else "Somasi Gagal Dibantah Penuh"
			if won:
				summary = "Audit forensik mempermalukan mafia tanah di depan warga! Data +2, Percaya +2, Ikatan Engkong +1."
			else:
				var fine: int = int(round(1000000.0 * (1.0 - pen_red)))
				summary = "Biaya sengketa hukum darurat terpotong -%s dari kas." % GameState.format_rp(fine)
		"day7_duel":
			headline = "Sidang Evaluasi Bank Nusantara Dimenangkan!" if won else "Argumen Data Belum Meyakinkan Bank"
			summary = "Pembukuan dan rasio keuangan Kedai Hok Seng terbukti akurat (Data +1). Lanjut ke keputusan akhir Bank!" if won else "Palu evaluasi jatuh sebelum semua rasio terjawab. Lanjut ke hasil akhir Bank Nusantara."
		_:
			summary = "Dampak hasil minigame telah dicatat ke pembukuan hari ini."

	return {"headline": headline, "summary": summary}
