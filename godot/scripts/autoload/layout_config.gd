extends Node
## KOHPITIAM — Single Source of Truth for Kopitiam Floorplan (7x3), Navigation Grid (33x11), Landmarks & Staff Spots
## Loaded directly from res://data/layout_config.json (exported read-only from kohpitiam/js/config/layoutConfig.js)

const DATA_PATH: String = "res://data/layout_config.json"

var CANVAS_SIZE: Vector2 = Vector2(960.0, 580.0)

var FLOOR_GRID_COLS: int = 7
var FLOOR_GRID_ROWS: int = 3
var GRID_ORIGIN_X: float = 114.0
var GRID_ORIGIN_Y: float = 278.0
var GRID_CELL_W: float = 104.0
var GRID_CELL_H: float = 42.0

var UNIFIED_COUNTER_POS: Vector2 = Vector2(148.0, 268.0)
var COUNTER_POS: Vector2 = UNIFIED_COUNTER_POS
var TAKEOUT_POS: Vector2 = UNIFIED_COUNTER_POS

var DOOR_POS: Vector2 = Vector2(480.0, 526.0)
var CAT_POS: Vector2 = Vector2(356.0, 402.0)
var FOYER_Y: float = 406.0
var CORRIDOR_Y: float = 268.0
var LEFT_AISLE_X: float = 76.0
var RIGHT_AISLE_X: float = 884.0

var AWEN_POS: Dictionary = {"x": 156.0, "y": 210.0, "tag_y": 136.0}
var PAKHOK_POS: Dictionary = {"x": 860.0, "y": 204.0, "tag_y": 130.0}

var NAV_ORIGIN_X: float = 62.0
var NAV_ORIGIN_Y: float = 268.0
var NAV_STEP_X: float = 26.0
var NAV_STEP_Y: float = 14.0
var NAV_COLS: int = 33
var NAV_ROWS: int = 11
var NAV_GRID: Dictionary = {}

var QUEUE_SLOT_COUNT: int = 10
var QUEUE_SLOT_SPACING: float = 54.0
var QUEUE_SLOTS_X: Array = []
var STAFF_SPOTS: Array = []

var _loaded_from_json: bool = false

func _init() -> void:
	reload_from_json()

func _ready() -> void:
	if not _loaded_from_json:
		reload_from_json()

func _dict_to_vec2(d: Dictionary, fallback: Vector2) -> Vector2:
	if d.is_empty():
		return fallback
	return Vector2(float(d.get("x", d.get("width", fallback.x))), float(d.get("y", d.get("height", fallback.y))))

func reload_from_json(path: String = DATA_PATH) -> bool:
	_loaded_from_json = false
	if not FileAccess.file_exists(path):
		push_error("[LayoutConfig] Missing JSON data file: %s" % path)
		return false
	var f: FileAccess = FileAccess.open(path, FileAccess.READ)
	if f == null:
		push_error("[LayoutConfig] Unable to open JSON data file: %s" % path)
		return false
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	if typeof(parsed) != TYPE_DICTIONARY:
		push_error("[LayoutConfig] Invalid JSON root in: %s" % path)
		return false
	var d: Dictionary = parsed

	var cs: Dictionary = d.get("canvas_size", {}) as Dictionary
	CANVAS_SIZE = Vector2(float(cs.get("width", 960.0)), float(cs.get("height", 580.0)))

	var fg: Dictionary = d.get("floor_grid", {}) as Dictionary
	FLOOR_GRID_COLS = int(fg.get("cols", 7))
	FLOOR_GRID_ROWS = int(fg.get("rows", 3))
	GRID_ORIGIN_X = float(fg.get("origin_x", 114.0))
	GRID_ORIGIN_Y = float(fg.get("origin_y", 278.0))
	GRID_CELL_W = float(fg.get("cell_w", 104.0))
	GRID_CELL_H = float(fg.get("cell_h", 42.0))

	UNIFIED_COUNTER_POS = _dict_to_vec2(d.get("unified_counter_pos", {}) as Dictionary, Vector2(148.0, 268.0))
	COUNTER_POS = UNIFIED_COUNTER_POS
	TAKEOUT_POS = UNIFIED_COUNTER_POS

	DOOR_POS = _dict_to_vec2(d.get("door_pos", {}) as Dictionary, Vector2(480.0, 526.0))
	CAT_POS = _dict_to_vec2(d.get("cat_pos", {}) as Dictionary, Vector2(356.0, 402.0))
	FOYER_Y = float(d.get("foyer_y", 406.0))
	CORRIDOR_Y = float(d.get("corridor_y", 268.0))
	LEFT_AISLE_X = float(d.get("left_aisle_x", 76.0))
	RIGHT_AISLE_X = float(d.get("right_aisle_x", 884.0))

	AWEN_POS = (d.get("awen_pos", AWEN_POS) as Dictionary).duplicate(true)
	PAKHOK_POS = (d.get("pakhok_pos", PAKHOK_POS) as Dictionary).duplicate(true)

	var ng: Dictionary = d.get("nav_grid", {}) as Dictionary
	NAV_ORIGIN_X = float(ng.get("origin_x", 62.0))
	NAV_ORIGIN_Y = float(ng.get("origin_y", CORRIDOR_Y))
	NAV_STEP_X = float(ng.get("step_x", 26.0))
	NAV_STEP_Y = float(ng.get("step_y", 14.0))
	NAV_COLS = int(ng.get("cols", 33))
	NAV_ROWS = int(ng.get("rows", 11))
	NAV_GRID = {
		"origin_x": NAV_ORIGIN_X,
		"origin_y": NAV_ORIGIN_Y,
		"step_x": NAV_STEP_X,
		"step_y": NAV_STEP_Y,
		"cols": NAV_COLS,
		"rows": NAV_ROWS,
	}

	QUEUE_SLOT_COUNT = int(d.get("queue_slot_count", 10))
	QUEUE_SLOT_SPACING = float(d.get("queue_slot_spacing", 54.0))
	QUEUE_SLOTS_X = (d.get("queue_slots_x", []) as Array).duplicate(true)
	STAFF_SPOTS = (d.get("staff_spots", []) as Array).duplicate(true)

	_loaded_from_json = NAV_COLS == 33 and NAV_ROWS == 11 and not STAFF_SPOTS.is_empty()
	return _loaded_from_json

func is_loaded_from_json() -> bool:
	return _loaded_from_json

func get_queue_slot_x(index: int) -> float:
	var idx: int = clampi(index, 0, QUEUE_SLOT_COUNT - 1)
	if idx < QUEUE_SLOTS_X.size():
		return float(QUEUE_SLOTS_X[idx])
	return UNIFIED_COUNTER_POS.x + float(idx) * QUEUE_SLOT_SPACING

func get_queue_slots_x() -> Array:
	if QUEUE_SLOTS_X.size() == QUEUE_SLOT_COUNT:
		return QUEUE_SLOTS_X.duplicate()
	var out: Array = []
	for i in range(QUEUE_SLOT_COUNT):
		out.append(UNIFIED_COUNTER_POS.x + float(i) * QUEUE_SLOT_SPACING)
	return out

func nav_to_canvas(col: int, row: int) -> Vector2:
	return Vector2(
		NAV_ORIGIN_X + float(col) * NAV_STEP_X,
		NAV_ORIGIN_Y + float(row) * NAV_STEP_Y
	)

func canvas_to_nav(pos: Vector2) -> Vector2i:
	var col: int = clampi(int(round((pos.x - NAV_ORIGIN_X) / NAV_STEP_X)), 0, NAV_COLS - 1)
	var row: int = clampi(int(round((pos.y - NAV_ORIGIN_Y) / NAV_STEP_Y)), 0, NAV_ROWS - 1)
	return Vector2i(col, row)

func get_staff_spot(index: int) -> Dictionary:
	if index >= 0 and index < STAFF_SPOTS.size():
		return STAFF_SPOTS[index]
	var extra: int = maxi(0, index - STAFF_SPOTS.size())
	var x: float = minf(744.0, 344.0 + float(extra % 6) * 76.0)
	var y: float = 256.0 + float(extra / 6) * 14.0
	return {"zone": "floor", "x": x, "y": y, "tag_y": y - 72.0}

func grid_to_canvas_center(col: int, row: int) -> Vector2:
	return Vector2(
		GRID_ORIGIN_X + float(col) * GRID_CELL_W + GRID_CELL_W * 0.5,
		GRID_ORIGIN_Y + float(row) * GRID_CELL_H + GRID_CELL_H * 0.5
	)

func canvas_to_grid(pos: Vector2) -> Dictionary:
	var col: int = int(floor((pos.x - GRID_ORIGIN_X) / GRID_CELL_W))
	var row: int = int(floor((pos.y - GRID_ORIGIN_Y) / GRID_CELL_H))
	if col < 0 or col >= FLOOR_GRID_COLS or row < 0 or row >= FLOOR_GRID_ROWS:
		return {}
	return {"col": col, "row": row}

func get_chair_canvas_pos(slot: Dictionary) -> Vector2:
	var base: Vector2 = grid_to_canvas_center(int(slot.get("col", 0)), int(slot.get("row", 0)))
	var item_id: String = str(slot.get("item_id", ""))
	if item_id == "meja_komunal":
		var dx: float = -30.0 if int(slot.get("sub_index", 0)) == 0 else 30.0
		return Vector2(base.x + dx, base.y + 11.0)
	if item_id == "sofa_vintage":
		var dx2: float = -14.0 if base.x < 480.0 else 14.0
		return Vector2(base.x + dx2, base.y + 7.0)
	if item_id == "meja_bar_jendela":
		var dx3: float = -26.0 if base.x < 480.0 else 26.0
		return Vector2(base.x + dx3, base.y + 11.0)
	var dx4: float = -27.0 if base.x < 480.0 else 27.0
	return Vector2(base.x + dx4, base.y + 11.0)

func get_table_slot_canvas_pos(slot: Dictionary) -> Vector2:
	var base: Vector2 = grid_to_canvas_center(int(slot.get("col", 0)), int(slot.get("row", 0)))
	if int(slot.get("total_sub", 1)) == 2:
		var dx: float = -24.0 if int(slot.get("sub_index", 0)) == 0 else 24.0
		return Vector2(base.x + dx, base.y)
	return base
