class_name MinigameOverlay
extends ColorRect
## KOHPITIAM — Modular Minigame Launcher & Registry (7 Story + 5 Endless Hardcore Crises)
## All 12 minigames run via dedicated BaseMinigame modules under scripts/minigames/.

signal minigame_finished(mg_id: String, won: bool, extra: Dictionary)

static var _modular_factories: Dictionary = {} # mg_id -> Callable returning MinigameShared.BaseMinigame

static func register_module(mg_id: String, factory: Callable) -> void:
	_modular_factories[mg_id] = factory

static func has_module(mg_id: String) -> bool:
	return _modular_factories.has(mg_id)

var _root: VBoxContainer
var _active_id: String = ""
var _active_module: MinigameShared.BaseMinigame = null

func _ready() -> void:
	color = Color(0.05, 0.03, 0.02, 0.90)
	set_anchors_preset(Control.PRESET_FULL_RECT)
	visible = false
	_register_default_modules()
	var center: CenterContainer = CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(center)
	var panel: PanelContainer = ThemeBuilder.make_card(ThemeBuilder.BG_PANEL, ThemeBuilder.BRASS, 20)
	panel.custom_minimum_size = Vector2(920, 560)
	center.add_child(panel)
	_root = VBoxContainer.new()
	_root.add_theme_constant_override("separation", 10)
	panel.add_child(_root)

func _register_default_modules() -> void:
	register_module("day1_banner", func() -> MinigameShared.BaseMinigame: return MgDay1Banner.new())
	register_module("day2_jukir", func() -> MinigameShared.BaseMinigame: return MgDay2Jukir.new())
	register_module("day3_ormas", func() -> MinigameShared.BaseMinigame: return MgDay3Ormas.new())
	register_module("day4_traffic", func() -> MinigameShared.BaseMinigame: return MgDay4Traffic.new())
	register_module("day5_rats", func() -> MinigameShared.BaseMinigame: return MgDay5Rats.new())
	register_module("day6_audit", func() -> MinigameShared.BaseMinigame: return MgDay6Audit.new())
	register_module("day7_duel", func() -> MinigameShared.BaseMinigame: return MgDay7Duel.new())
	register_module("endless_espresso_rush", func() -> MinigameShared.BaseMinigame: return MgEndlessEspressoRush.new())
	register_module("endless_bpom_inspect", func() -> MinigameShared.BaseMinigame: return MgEndlessBpomInspect.new())
	register_module("endless_fake_qris", func() -> MinigameShared.BaseMinigame: return MgEndlessFakeQris.new())
	register_module("endless_blackout", func() -> MinigameShared.BaseMinigame: return MgEndlessBlackout.new())
	register_module("endless_flash_viral", func() -> MinigameShared.BaseMinigame: return MgEndlessFlashViral.new())

func launch(mg_id: String) -> void:
	_active_id = mg_id
	_active_module = null
	for c in _root.get_children():
		c.queue_free()
	visible = true
	SoundFX.play_track(SoundFX.get_minigame_bgm_track(mg_id))

	if _modular_factories.has(mg_id):
		var fn: Callable = _modular_factories[mg_id]
		if fn.is_valid():
			var mod: MinigameShared.BaseMinigame = fn.call() as MinigameShared.BaseMinigame
			if mod != null:
				_active_module = mod
				mod.completed.connect(func(w: bool, ex: Dictionary): _finish(w, ex))
				_root.add_child(mod)
				return

	push_warning("[MinigameOverlay] Unknown minigame id: %s" % mg_id)
	_finish(true, {})

func _finish(won: bool, extra: Dictionary = {}) -> void:
	if not visible:
		return
	visible = false
	_active_module = null
	if won:
		SoundFX.win()
	else:
		SoundFX.lose()
	minigame_finished.emit(_active_id, won, extra)
