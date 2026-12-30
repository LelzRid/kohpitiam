extends Node
## KOHPITIAM — Everyday Business Glossary & Accessible Live Tooltips
## Loaded directly from res://data/ba_glossary.json (exported read-only from kohpitiam/js/ui/baGlossary.js)

const DATA_PATH: String = "res://data/ba_glossary.json"

var GLOSSARY: Dictionary = {}
var _loaded_from_json: bool = false

func _init() -> void:
	reload_from_json()

func _ready() -> void:
	if not _loaded_from_json:
		reload_from_json()

func reload_from_json(path: String = DATA_PATH) -> bool:
	_loaded_from_json = false
	if not FileAccess.file_exists(path):
		push_error("[BaGlossary] Missing JSON data file: %s" % path)
		return false
	var f: FileAccess = FileAccess.open(path, FileAccess.READ)
	if f == null:
		push_error("[BaGlossary] Unable to open JSON data file: %s" % path)
		return false
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	if typeof(parsed) != TYPE_DICTIONARY:
		push_error("[BaGlossary] Invalid JSON root in: %s" % path)
		return false
	var g: Variant = (parsed as Dictionary).get("glossary", {})
	if typeof(g) != TYPE_DICTIONARY:
		return false
	GLOSSARY = (g as Dictionary).duplicate(true)
	_loaded_from_json = not GLOSSARY.is_empty()
	return _loaded_from_json

func is_loaded_from_json() -> bool:
	return _loaded_from_json

func get_entry(term_key: String) -> Dictionary:
	return GLOSSARY.get(term_key, {})

func get_tooltip_text(term_key: String, custom_tooltip: String = "") -> String:
	if not custom_tooltip.is_empty():
		return custom_tooltip
	var entry: Dictionary = get_entry(term_key)
	if entry.is_empty():
		return ""
	return "%s (%s)\n%s\nRumus: %s" % [
		str(entry["term"]),
		str(entry["plain"]),
		str(entry["short"]),
		str(entry["formula"]),
	]

func make_term_label(term_key: String, display_label: String = "", font_size: int = 12, color: Color = Color("#FAD4A6"), custom_tooltip: String = "") -> Label:
	var entry: Dictionary = get_entry(term_key)
	var text_lbl: String = display_label if not display_label.is_empty() else str(entry.get("term", term_key))
	var lbl: Label = Label.new()
	lbl.text = "%s [?]" % text_lbl
	lbl.add_theme_font_size_override("font_size", font_size)
	lbl.add_theme_color_override("font_color", color)
	lbl.mouse_filter = Control.MOUSE_FILTER_PASS
	lbl.mouse_default_cursor_shape = Control.CURSOR_HELP
	lbl.tooltip_text = get_tooltip_text(term_key, custom_tooltip)
	return lbl
