extends SceneTree
## Generates res://assets/themes/kopitiam_theme.tres deterministically from ThemeBuilder.
## Run: Godot_v4.8-stable_win64_console.exe --headless --path C:\Users\PF3VT\Games\kohpitiam_godot --script res://tools/generate_theme_resource.gd

func _init() -> void:
	var err: Error = ThemeBuilder.save_theme_resource(ThemeBuilder.THEME_RES_PATH)
	if err != OK:
		printerr("[THEME FAIL] Could not save theme resource: error=%d" % err)
		quit(1)
		return
	var loaded: Resource = load(ThemeBuilder.THEME_RES_PATH)
	if not (loaded is Theme):
		printerr("[THEME FAIL] Saved theme could not be reloaded as Theme")
		quit(1)
		return
	print("[THEME OK] Generated & verified %s" % ThemeBuilder.THEME_RES_PATH)
	quit(0)
