class_name KopitiamWorld
extends Control
## KOHPITIAM — 32-Bit Peranakan Kopitiam World Renderer & 1:1 Live Operational Simulation
## Architecture:
## - Isolated SubViewport (960x580, Nearest, pixel-snapped) -> CanvasLayer(0) WorldLitLayer:
##   WorldSceneCanvas (light_mask=1) + CanvasModulate + PointLight2D rig (gl_compatibility safe) +
##   Additive GodRaysLayer + GPUParticles2D (steam, dust motes, slanted rain, splashes, coin/star burst)
## - CrispOverlayCanvas (outside SubViewport, native DPI, 100% immune to CanvasModulate & PointLight2D):
##   Signboard, Counter Plaques, Staggered Staff Nameplates, De-overlapped Customer Bubbles, Banners & Cut-Ins
## - Preserves 100% click precision (Mochi, table coins, queue customers, 7x3 editor) & A* 33x11 navigation.

signal stats_updated(clock_str: String, is_open: bool, boost_info: Dictionary)
signal log_emitted(msg: String)
signal day_finished
signal editor_cell_clicked(col: int, row: int)

const LOGICAL_W: float = 960.0
const LOGICAL_H: float = 580.0
const CHIBI_OUTLINE: Color = Color("#2A1A14")

const LANTERN_POSITIONS: Array = [
	Vector2(74.0, 58.0),
	Vector2(346.0, 58.0),
	Vector2(588.0, 58.0),
	Vector2(892.0, 58.0),
]
const KITCHEN_LIGHT_POS: Vector2 = Vector2(138.0, 152.0)
const FLOOR_LIGHT_DEFAULTS: Array = [
	Vector2(480.0, 305.0),
	Vector2(790.0, 224.0),
]

const PERSONA_CHATTER: Dictionary = {
	"engkong": [
		"Kopi saring Pak Hok tiada dua!",
		"Aromanya masih persis tahun 98...",
		"Enak banget ngopi pagi di sini!",
	],
	"mahasiswa": [
		"WiFi lancar, skripsi aman!",
		"Es kopi susunya nagih banget!",
		"Harganya ramah kantong mahasiswa!",
	],
	"pekerja": [
		"Roti srikaya lumer, semangat kerja!",
		"Lebih nikmat dari kafe mahal seberang!",
		"Pas banget buat sarapan cepat!",
	],
	"ojol": [
		"Alhamdulillah parkir gratis & adem!",
		"Layanannya sat-set banget!",
		"Rekomen banget buat driver!",
	],
}

var mode_type: String = "ops" # "ops" | "editor"
var editor_selected_item: String = ""
var editor_remove_mode: bool = false
var hover_grid: Dictionary = {}

# Simulation runtime
var running: bool = false
var paused: bool = false
var pause_locks: Dictionary = {}
var sim_speed: float = 1.0
var sim_minutes: float = 390.0 # 06:30
var close_minutes: float = 1020.0 # 17:00
var elapsed_anim: float = 0.0
var sim_time: float = 0.0
var spawn_timer: float = 0.7
var next_cust_id: int = 1

# A* 33x11 Walkability Grid
var nav_blocked: PackedByteArray = PackedByteArray()

# Actors & Entities
var customers: Array = []
var staff_actors: Array = []
var awen_state: String = "idle" # "idle" | "brewing" | "serving"
var awen_serve_timer: float = 0.0
var awen_order_icon: String = ""
var table_slots: Array = []
var table_coins: Array = [] # Array[int] parallel to table_slots
var popups: Array = []
var confetti: Array = []

# Fokus Seduh (Barista Boost), Combo & Mochi
var boost_active_left: float = 0.0
var boost_cooldown_left: float = 0.0
var focused_customer_id: int = -1
var combo_count: int = 0
var max_combo: int = 0
var mochi_pet_cooldown: float = 0.0
var mochi_happy_timer: float = 0.0

# VIP Streamer & Anime Cut-In state
var vip_spawned_today: bool = false
var vip_afternoon_spawned: bool = false
var active_vip: Dictionary = {}
var active_streamer_id: int = -1
var viral_streamer_label: String = ""
var viral_minutes_left: float = 0.0
var vip_chat_index: int = 0
var vip_chat_timer: float = 0.0

var rush_cutin_shown: bool = false
var active_cutin: Dictionary = {} # { elapsed, duration, speaker, title, subtitle, accent, bg_start, bg_end }

# Isolated Native Godot 4.8 World Pipeline
var _world_viewport: SubViewport
var _world_lit_layer: CanvasLayer
var _world_scene_canvas: Node2D
var _atmosphere_modulate: CanvasModulate
var _lighting_rig: Node2D
var _lantern_lights: Array = [] # Array[PointLight2D]
var _kitchen_light: PointLight2D
var _floor_lights: Array = [] # Array[PointLight2D]
var _god_rays_layer: Node2D
var _particles_root: Node2D
var _steam_particles: GPUParticles2D
var _dust_particles: GPUParticles2D
var _rain_particles: GPUParticles2D
var _rain_splash_particles: GPUParticles2D
var _sparkle_particles: GPUParticles2D
var _world_display: TextureRect
var _crisp_overlay: Control

var _last_light_state: Dictionary = {}
var _soft_light_tex: GradientTexture2D
var _sparkle_tex: ImageTexture
var _pipeline_ready: bool = false

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP
	custom_minimum_size = Vector2(720, 440)
	nav_blocked = build_nav_grid()
	_build_world_pipeline()
	update_lighting_and_particles()

# ==============================================================================
# NATIVE GODOT 4.8 SUBVIEWPORT + CANVASLAYER + LIGHTING + PARTICLES PIPELINE
# ==============================================================================

func _build_world_pipeline() -> void:
	if _pipeline_ready:
		return
	_pipeline_ready = true

	# 1. SubViewport isolates World2D lighting (CanvasModulate & PointLight2D) from HUD, Modals & TutorialOverlay
	_world_viewport = SubViewport.new()
	_world_viewport.name = "WorldViewport"
	_world_viewport.size = Vector2i(int(LOGICAL_W), int(LOGICAL_H))
	_world_viewport.transparent_bg = false
	_world_viewport.disable_3d = true
	_world_viewport.handle_input_locally = false
	_world_viewport.snap_2d_transforms_to_pixel = true
	_world_viewport.snap_2d_vertices_to_pixel = false
	_world_viewport.canvas_item_default_texture_filter = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
	_world_viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(_world_viewport)

	# 2. WorldLitLayer (CanvasLayer 0 inside SubViewport)
	_world_lit_layer = CanvasLayer.new()
	_world_lit_layer.name = "WorldLitLayer"
	_world_lit_layer.layer = 0
	_world_viewport.add_child(_world_lit_layer)

	_world_scene_canvas = Node2D.new()
	_world_scene_canvas.name = "WorldSceneCanvas"
	_world_scene_canvas.z_index = 0
	_world_scene_canvas.light_mask = 1
	_world_scene_canvas.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_world_scene_canvas.draw.connect(_draw_world_scene)
	_world_lit_layer.add_child(_world_scene_canvas)

	# 3. Dynamic Day-Cycle & Weather CanvasModulate (scoped ONLY to WorldLitLayer!)
	_atmosphere_modulate = CanvasModulate.new()
	_atmosphere_modulate.name = "AtmosphereModulate"
	_atmosphere_modulate.color = Color("#FFF4DE")
	_world_lit_layer.add_child(_atmosphere_modulate)

	# 4. PointLight2D Rig (soft radial GradientTexture2D, gl_compatibility safe, <= 7 total lights)
	_soft_light_tex = _create_soft_radial_light_texture()
	_lighting_rig = Node2D.new()
	_lighting_rig.name = "LightingRig"
	_world_lit_layer.add_child(_lighting_rig)

	_lantern_lights.clear()
	for i in range(LANTERN_POSITIONS.size()):
		var lpos: Vector2 = LANTERN_POSITIONS[i] as Vector2
		var pl: PointLight2D = _make_safe_point_light(
			"LanternLight%d" % i,
			lpos,
			Color("#FFB852"),
			0.35,
			2.7
		)
		_lighting_rig.add_child(pl)
		_lantern_lights.append(pl)

	_kitchen_light = _make_safe_point_light(
		"KitchenBrewLight",
		KITCHEN_LIGHT_POS,
		Color("#FFAD47"),
		0.42,
		2.5
	)
	_lighting_rig.add_child(_kitchen_light)

	_floor_lights.clear()
	for fi in range(FLOOR_LIGHT_DEFAULTS.size()):
		var fl: PointLight2D = _make_safe_point_light(
			"FloorWarmLight%d" % fi,
			FLOOR_LIGHT_DEFAULTS[fi] as Vector2,
			Color("#FFBC5E"),
			0.18,
			3.1
		)
		_lighting_rig.add_child(fl)
		_floor_lights.append(fl)

	# 5. Additive Unshaded God Rays (window sunlight shafts)
	var add_unshaded: CanvasItemMaterial = CanvasItemMaterial.new()
	add_unshaded.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	add_unshaded.light_mode = CanvasItemMaterial.LIGHT_MODE_UNSHADED

	_god_rays_layer = Node2D.new()
	_god_rays_layer.name = "GodRaysLayer"
	_god_rays_layer.z_index = 20
	_god_rays_layer.light_mask = 0
	_god_rays_layer.material = add_unshaded
	_god_rays_layer.draw.connect(_draw_god_rays)
	_world_lit_layer.add_child(_god_rays_layer)

	# 6. GPUParticles2D Atmospheric & Gameplay Feedback Suite
	_particles_root = Node2D.new()
	_particles_root.name = "WorldParticles"
	_particles_root.z_index = 25
	_world_lit_layer.add_child(_particles_root)
	_build_gpu_particles(add_unshaded)

	# 7. WorldDisplay (maps 960x580 SubViewport 1:1 onto KopitiamWorld Control rect)
	_world_display = TextureRect.new()
	_world_display.name = "WorldDisplay"
	_world_display.set_anchors_preset(Control.PRESET_FULL_RECT)
	_world_display.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_world_display.stretch_mode = TextureRect.STRETCH_SCALE
	_world_display.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_world_display.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_world_display.texture = _world_viewport.get_texture()
	add_child(_world_display)

	# 8. CrispOverlayCanvas (OUTSIDE SubViewport -> native screen DPI, zero modulation!)
	_crisp_overlay = Control.new()
	_crisp_overlay.name = "CrispOverlayCanvas"
	_crisp_overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	_crisp_overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_crisp_overlay.draw.connect(_draw_crisp_overlay)
	add_child(_crisp_overlay)

func _create_soft_radial_light_texture() -> GradientTexture2D:
	var grad: Gradient = Gradient.new()
	grad.offsets = PackedFloat32Array([0.0, 0.35, 0.70, 1.0])
	grad.colors = PackedColorArray([
		Color(1.0, 0.97, 0.88, 1.0),
		Color(1.0, 0.86, 0.56, 0.62),
		Color(1.0, 0.70, 0.30, 0.18),
		Color(1.0, 0.60, 0.20, 0.0),
	])
	var tex: GradientTexture2D = GradientTexture2D.new()
	tex.gradient = grad
	tex.width = 128
	tex.height = 128
	tex.fill = GradientTexture2D.FILL_RADIAL
	tex.fill_from = Vector2(0.5, 0.5)
	tex.fill_to = Vector2(0.5, 0.0)
	return tex

func _make_safe_point_light(node_name: String, pos: Vector2, col: Color, energy: float, tex_scale: float) -> PointLight2D:
	var pl: PointLight2D = PointLight2D.new()
	pl.name = node_name
	pl.position = pos
	pl.texture = _soft_light_tex
	pl.color = col
	pl.energy = energy
	pl.texture_scale = tex_scale
	pl.blend_mode = Light2D.BLEND_MODE_ADD
	pl.shadow_enabled = false
	pl.range_layer_min = 0
	pl.range_layer_max = 0
	pl.range_item_cull_mask = 1
	return pl

func _make_pixel_particle_texture(w: int, h: int, shape: String) -> ImageTexture:
	var img: Image = Image.create(w, h, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	match shape:
		"steam":
			for yy in range(1, h - 1):
				for xx in range(1, w - 1):
					img.set_pixel(xx, yy, Color(1.0, 0.98, 0.93, 0.82))
			img.set_pixel(1, 0, Color(1.0, 0.98, 0.93, 0.45))
			img.set_pixel(w - 2, 0, Color(1.0, 0.98, 0.93, 0.45))
		"dust":
			for yy in range(h):
				for xx in range(w):
					img.set_pixel(xx, yy, Color(1.0, 0.94, 0.72, 0.90))
		"rain":
			# Crisp slanted 2px pixel rain streak
			for yy in range(h):
				var sx: int = clampi(w - 2 - int(yy / 4), 0, w - 2)
				var a: float = clampf(0.35 + (float(yy) / float(maxi(1, h - 1))) * 0.65, 0.35, 1.0)
				img.set_pixel(sx, yy, Color(0.70, 0.86, 1.0, a))
				img.set_pixel(sx + 1, yy, Color(0.84, 0.94, 1.0, a * 0.85))
		"splash":
			for xx in range(w):
				img.set_pixel(xx, h - 1, Color(0.78, 0.91, 1.0, 0.85))
			if w >= 4 and h >= 2:
				img.set_pixel(1, 0, Color(0.90, 0.97, 1.0, 0.75))
				img.set_pixel(w - 2, 0, Color(0.90, 0.97, 1.0, 0.75))
		"star":
			# Crisp 7x7 golden pixel star/coin sparkle with dark espresso edge
			var cx: int = w / 2
			var cy: int = h / 2
			for i in range(w):
				img.set_pixel(i, cy, Color("#FFD166"))
			for j in range(h):
				img.set_pixel(cx, j, Color("#FFD166"))
			if cx > 0 and cy > 0:
				img.set_pixel(cx - 1, cy - 1, Color("#FFF4B8"))
				img.set_pixel(cx + 1, cy - 1, Color("#FFF4B8"))
				img.set_pixel(cx - 1, cy + 1, Color("#F5B841"))
				img.set_pixel(cx + 1, cy + 1, Color("#F5B841"))
			img.set_pixel(cx, cy, Color("#FFFFFF"))
		_:
			img.fill(Color.WHITE)
	return ImageTexture.create_from_image(img)

func _build_gpu_particles(add_unshaded: CanvasItemMaterial) -> void:
	var unshaded: CanvasItemMaterial = CanvasItemMaterial.new()
	unshaded.light_mode = CanvasItemMaterial.LIGHT_MODE_UNSHADED

	# 1. Coffee Steam rising from brass kopi boiler & kitchen pots
	_steam_particles = GPUParticles2D.new()
	_steam_particles.name = "CoffeeSteamParticles"
	_steam_particles.position = Vector2(142.0, 124.0)
	_steam_particles.amount = 18
	_steam_particles.lifetime = 2.3
	_steam_particles.preprocess = 1.0
	_steam_particles.texture = _make_pixel_particle_texture(5, 5, "steam")
	_steam_particles.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_steam_particles.light_mask = 0
	_steam_particles.material = unshaded
	var steam_mat: ParticleProcessMaterial = ParticleProcessMaterial.new()
	steam_mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	steam_mat.emission_box_extents = Vector3(44.0, 16.0, 1.0)
	steam_mat.direction = Vector3(0.08, -1.0, 0.0)
	steam_mat.spread = 14.0
	steam_mat.gravity = Vector3(4.0, -8.0, 0.0)
	steam_mat.initial_velocity_min = 12.0
	steam_mat.initial_velocity_max = 24.0
	steam_mat.scale_min = 0.8
	steam_mat.scale_max = 1.5
	var steam_grad: Gradient = Gradient.new()
	steam_grad.offsets = PackedFloat32Array([0.0, 0.25, 1.0])
	steam_grad.colors = PackedColorArray([Color(1.0, 0.98, 0.93, 0.0), Color(1.0, 0.97, 0.90, 0.50), Color(1.0, 0.97, 0.90, 0.0)])
	var steam_ramp: GradientTexture1D = GradientTexture1D.new()
	steam_ramp.gradient = steam_grad
	steam_mat.color_ramp = steam_ramp
	_steam_particles.process_material = steam_mat
	_steam_particles.emitting = true
	_particles_root.add_child(_steam_particles)

	# 2. Floating Sunlit Dust Motes drifting lazily in window sunbeams
	_dust_particles = GPUParticles2D.new()
	_dust_particles.name = "DustMotesParticles"
	_dust_particles.position = Vector2(480.0, 325.0)
	_dust_particles.amount = 28
	_dust_particles.lifetime = 4.6
	_dust_particles.preprocess = 2.0
	_dust_particles.texture = _make_pixel_particle_texture(2, 2, "dust")
	_dust_particles.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_dust_particles.light_mask = 0
	_dust_particles.material = add_unshaded
	var dust_mat: ParticleProcessMaterial = ParticleProcessMaterial.new()
	dust_mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	dust_mat.emission_box_extents = Vector3(390.0, 115.0, 1.0)
	dust_mat.direction = Vector3(0.35, -0.85, 0.0)
	dust_mat.spread = 45.0
	dust_mat.gravity = Vector3(0.0, -2.5, 0.0)
	dust_mat.initial_velocity_min = 4.0
	dust_mat.initial_velocity_max = 12.0
	dust_mat.scale_min = 0.9
	dust_mat.scale_max = 1.6
	var dust_grad: Gradient = Gradient.new()
	dust_grad.offsets = PackedFloat32Array([0.0, 0.35, 0.72, 1.0])
	dust_grad.colors = PackedColorArray([
		Color(1.0, 0.94, 0.72, 0.0),
		Color(1.0, 0.94, 0.72, 0.55),
		Color(1.0, 0.88, 0.62, 0.45),
		Color(1.0, 0.88, 0.62, 0.0),
	])
	var dust_ramp: GradientTexture1D = GradientTexture1D.new()
	dust_ramp.gradient = dust_grad
	dust_mat.color_ramp = dust_ramp
	_dust_particles.process_material = dust_mat
	_dust_particles.emitting = true
	_particles_root.add_child(_dust_particles)

	# 3. Slanted Pixel Rain outside front glass & wet street (weather == "rain")
	_rain_particles = GPUParticles2D.new()
	_rain_particles.name = "RainParticles"
	_rain_particles.position = Vector2(510.0, 412.0)
	_rain_particles.amount = 92
	_rain_particles.lifetime = 0.45
	_rain_particles.preprocess = 0.4
	_rain_particles.texture = _make_pixel_particle_texture(5, 12, "rain")
	_rain_particles.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_rain_particles.light_mask = 0
	_rain_particles.material = unshaded
	var rain_mat: ParticleProcessMaterial = ParticleProcessMaterial.new()
	rain_mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	rain_mat.emission_box_extents = Vector3(520.0, 14.0, 1.0)
	rain_mat.direction = Vector3(-0.26, 0.96, 0.0)
	rain_mat.spread = 3.0
	rain_mat.gravity = Vector3(-35.0, 180.0, 0.0)
	rain_mat.initial_velocity_min = 420.0
	rain_mat.initial_velocity_max = 560.0
	rain_mat.scale_min = 0.9
	rain_mat.scale_max = 1.2
	_rain_particles.process_material = rain_mat
	_rain_particles.emitting = false
	_particles_root.add_child(_rain_particles)

	# 4. Sidewalk Rain Splash Particles on wet street outside
	_rain_splash_particles = GPUParticles2D.new()
	_rain_splash_particles.name = "RainSplashParticles"
	_rain_splash_particles.position = Vector2(480.0, 558.0)
	_rain_splash_particles.amount = 36
	_rain_splash_particles.lifetime = 0.34
	_rain_splash_particles.texture = _make_pixel_particle_texture(5, 3, "splash")
	_rain_splash_particles.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_rain_splash_particles.light_mask = 0
	_rain_splash_particles.material = unshaded
	var splash_mat: ParticleProcessMaterial = ParticleProcessMaterial.new()
	splash_mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	splash_mat.emission_box_extents = Vector3(450.0, 16.0, 1.0)
	splash_mat.direction = Vector3(0.0, -1.0, 0.0)
	splash_mat.spread = 65.0
	splash_mat.gravity = Vector3(0.0, 140.0, 0.0)
	splash_mat.initial_velocity_min = 24.0
	splash_mat.initial_velocity_max = 52.0
	var sp_grad: Gradient = Gradient.new()
	sp_grad.offsets = PackedFloat32Array([0.0, 0.5, 1.0])
	sp_grad.colors = PackedColorArray([Color(0.82, 0.93, 1.0, 0.85), Color(0.75, 0.89, 1.0, 0.65), Color(0.75, 0.89, 1.0, 0.0)])
	var sp_ramp: GradientTexture1D = GradientTexture1D.new()
	sp_ramp.gradient = sp_grad
	splash_mat.color_ramp = sp_ramp
	_rain_splash_particles.process_material = splash_mat
	_rain_splash_particles.emitting = false
	_particles_root.add_child(_rain_splash_particles)

	# 5. Coin / Star Sparkle Burst for Combos, Tips & VIP Service
	_sparkle_tex = _make_pixel_particle_texture(7, 7, "star")
	_sparkle_particles = GPUParticles2D.new()
	_sparkle_particles.name = "SparkleBurstParticles"
	_sparkle_particles.position = Vector2(480.0, 280.0)
	_sparkle_particles.amount = 24
	_sparkle_particles.lifetime = 0.72
	_sparkle_particles.one_shot = true
	_sparkle_particles.explosiveness = 0.92
	_sparkle_particles.texture = _sparkle_tex
	_sparkle_particles.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_sparkle_particles.light_mask = 0
	_sparkle_particles.material = add_unshaded
	var spark_mat: ParticleProcessMaterial = ParticleProcessMaterial.new()
	spark_mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	spark_mat.emission_sphere_radius = 12.0
	spark_mat.direction = Vector3(0.0, -1.0, 0.0)
	spark_mat.spread = 180.0
	spark_mat.gravity = Vector3(0.0, 210.0, 0.0)
	spark_mat.initial_velocity_min = 65.0
	spark_mat.initial_velocity_max = 175.0
	spark_mat.scale_min = 0.85
	spark_mat.scale_max = 1.45
	var sk_grad: Gradient = Gradient.new()
	sk_grad.offsets = PackedFloat32Array([0.0, 0.65, 1.0])
	sk_grad.colors = PackedColorArray([Color("#FFF7CC"), Color("#FFD166"), Color(1.0, 0.72, 0.20, 0.0)])
	var sk_ramp: GradientTexture1D = GradientTexture1D.new()
	sk_ramp.gradient = sk_grad
	spark_mat.color_ramp = sk_ramp
	_sparkle_particles.process_material = spark_mat
	_sparkle_particles.emitting = false
	_particles_root.add_child(_sparkle_particles)

func trigger_sparkle_burst(logical_pos: Vector2, is_vip: bool = false) -> void:
	if _sparkle_particles == null:
		return
	_sparkle_particles.position = logical_pos
	_sparkle_particles.amount = 34 if is_vip else 20
	_sparkle_particles.restart()
	_sparkle_particles.emitting = true

# ==============================================================================
# DYNAMIC DAYLIGHT & WEATHER CYCLE (06:30 -> 17:00, STARDEW x ASFTU)
# ==============================================================================

func get_lighting_state(hour_override: float = -1.0, weather_override: String = "") -> Dictionary:
	var h_raw: float = hour_override if hour_override >= 0.0 else (sim_minutes / 60.0 if mode_type == "ops" else 8.5)
	var h: float = clampf(h_raw, 6.5, 17.5)
	var day_t: float = clampf((h - 6.5) / 10.5, 0.0, 1.0) # 0.0 at 06:30, 1.0 at 17:00
	var wid: String = weather_override if not weather_override.is_empty() else str(GameState.get_day_config().get("weather", "normal"))
	var is_rain: bool = (wid == "rain")
	var is_hot: bool = (wid == "hot")
	var is_editor: bool = (mode_type == "editor")

	var sun_shift_x: float = round(-28.0 + day_t * 60.0)
	var shadow_offset_x: float = round(-3.0 + day_t * 6.0)

	# Compute CanvasModulate tint
	var mod_col: Color = Color("#FFFBF2")
	var phase_name: String = "day"
	var morning_ray_alpha: float = 0.0
	var sunset_progress: float = 0.0
	var sunset_ray_alpha: float = 0.0
	var lantern_energy: float = 0.28
	var kitchen_energy: float = 0.34
	var floor_energy: float = 0.08
	var lantern_col: Color = Color("#FFC66B")

	if is_editor:
		mod_col = Color("#FFF9EC")
		phase_name = "editor"
		lantern_energy = 0.26
		kitchen_energy = 0.30
		floor_energy = 0.06
	elif is_rain:
		# Cozy soft rain-blue atmosphere while interior lamps glow extra warm!
		var late_rain: float = clampf((h - 13.5) / 3.5, 0.0, 1.0)
		mod_col = Color("#92AECB").lerp(Color("#7D99BA"), late_rain)
		phase_name = "rain"
		lantern_energy = 0.82 + late_rain * 0.24
		kitchen_energy = 0.88 + late_rain * 0.18
		floor_energy = 0.42 + late_rain * 0.16
		lantern_col = Color("#FFAE48")
	else:
		if h < 10.2:
			# 06:30 -> 10:12: Fresh golden morning
			var mt: float = clampf((h - 6.5) / 3.7, 0.0, 1.0)
			mod_col = Color("#F5DCBC").lerp(Color("#FFFBF0"), mt)
			phase_name = "morning"
			morning_ray_alpha = clampf((1.0 - maxf(0.0, h - 8.2) / 2.8) * 0.20, 0.04, 0.20)
			lantern_energy = lerpf(0.50, 0.22, mt)
			kitchen_energy = lerpf(0.55, 0.30, mt)
			floor_energy = lerpf(0.22, 0.06, mt)
		elif h < 14.0:
			# 10:12 -> 14:00: Bright warm midday
			mod_col = Color("#FFF2D6") if is_hot else Color("#FFFDF7")
			phase_name = "hot_midday" if is_hot else "midday"
			morning_ray_alpha = 0.06 if is_hot else 0.03
			lantern_energy = 0.18
			kitchen_energy = 0.26
			floor_energy = 0.04
		else:
			# 14:00 -> 17:00: Nostalgic ASFTU golden-hour orange wash + warm glowing lanterns
			sunset_progress = clampf((h - 14.0) / 3.0, 0.0, 1.0)
			mod_col = Color("#FFF6E4").lerp(Color("#D88E62"), sunset_progress)
			phase_name = "golden_hour"
			sunset_ray_alpha = lerpf(0.06, 0.24, sunset_progress)
			lantern_energy = lerpf(0.32, 0.96, sunset_progress)
			kitchen_energy = lerpf(0.38, 0.92, sunset_progress)
			floor_energy = lerpf(0.10, 0.48, sunset_progress)
			lantern_col = Color("#FFC66B").lerp(Color("#FFA33C"), sunset_progress)

	return {
		"game_hour": h,
		"day_t": day_t,
		"weather": wid,
		"phase": phase_name,
		"is_rain": is_rain,
		"is_hot": is_hot,
		"sun_shift_x": sun_shift_x,
		"shadow_offset_x": shadow_offset_x,
		"modulate_color": mod_col,
		"morning_ray_alpha": morning_ray_alpha,
		"sunset_progress": sunset_progress,
		"sunset_ray_alpha": sunset_ray_alpha,
		"lantern_energy": lantern_energy,
		"kitchen_energy": kitchen_energy,
		"floor_energy": floor_energy,
		"lantern_color": lantern_col,
	}

func update_lighting_and_particles(hour_override: float = -1.0, weather_override: String = "") -> void:
	if not _pipeline_ready:
		return
	var st: Dictionary = get_lighting_state(hour_override, weather_override)
	_last_light_state = st

	_atmosphere_modulate.color = st["modulate_color"] as Color

	var pulse: float = sin(elapsed_anim * 2.4) * 0.05
	var l_col: Color = st["lantern_color"] as Color
	var l_energy: float = float(st["lantern_energy"])
	for i in range(_lantern_lights.size()):
		var pl: PointLight2D = _lantern_lights[i] as PointLight2D
		pl.color = l_col
		pl.energy = maxf(0.05, l_energy + sin(elapsed_anim * 2.2 + float(i) * 0.9) * 0.04)

	var furn_eff: Dictionary = GameState.get_furniture_effects()
	var ketel_boost: float = 0.22 if bool(furn_eff.get("has_ketel_pro", false)) else 0.0
	var boost_glow: float = 0.35 if boost_active_left > 0.0 else 0.0
	_kitchen_light.color = Color("#FFE066") if boost_active_left > 0.0 else Color("#FFAD47")
	_kitchen_light.energy = float(st["kitchen_energy"]) + ketel_boost + boost_glow + pulse

	# Snap floor warm pool lights to placed lampion_peranakan if present, else cozy center pools
	var lampion_positions: Array = []
	for pf in GameState.placed_furniture:
		if str(pf.get("item_id", "")) == "lampion_peranakan":
			lampion_positions.append(LayoutConfig.grid_to_canvas_center(int(pf["col"]), int(pf["row"])) + Vector2(0, -8))
	var f_energy: float = float(st["floor_energy"])
	for fi in range(_floor_lights.size()):
		var fl: PointLight2D = _floor_lights[fi] as PointLight2D
		if fi < lampion_positions.size():
			fl.position = lampion_positions[fi] as Vector2
			fl.energy = maxf(0.32, f_energy + 0.28) + pulse
			fl.texture_scale = 2.1
		else:
			fl.position = FLOOR_LIGHT_DEFAULTS[fi] as Vector2
			fl.energy = f_energy
			fl.texture_scale = 3.1
		fl.color = l_col

	var is_rain: bool = bool(st["is_rain"])
	var is_editor: bool = (mode_type == "editor")
	if _steam_particles != null:
		_steam_particles.emitting = true
		_steam_particles.amount = 24 if bool(furn_eff.get("has_ketel_pro", false)) else 18
	if _dust_particles != null:
		_dust_particles.emitting = (not is_rain) and (not is_editor)
	if _rain_particles != null:
		_rain_particles.emitting = is_rain and (not is_editor)
	if _rain_splash_particles != null:
		_rain_splash_particles.emitting = is_rain and (not is_editor)

func get_world_fx_summary() -> Dictionary:
	return {
		"subviewport": _world_viewport,
		"canvas_layer": _world_lit_layer,
		"scene_canvas": _world_scene_canvas,
		"canvas_modulate": _atmosphere_modulate,
		"point_lights": _lantern_lights + ([_kitchen_light] if _kitchen_light != null else []) + _floor_lights,
		"god_rays": _god_rays_layer,
		"crisp_overlay": _crisp_overlay,
		"particles": {
			"steam": _steam_particles,
			"dust": _dust_particles,
			"rain": _rain_particles,
			"rain_splash": _rain_splash_particles,
			"sparkle": _sparkle_particles,
		},
		"last_light_state": _last_light_state.duplicate(true),
	}

func _queue_all_redraws() -> void:
	if _world_scene_canvas != null:
		_world_scene_canvas.queue_redraw()
	if _god_rays_layer != null:
		_god_rays_layer.queue_redraw()
	if _crisp_overlay != null:
		_crisp_overlay.queue_redraw()
	queue_redraw()

# ==============================================================================
# PAUSE LOCKS (MULTI-REASON, 1:1 WITH WEB simulation.js)
# ==============================================================================

func acquire_pause(reason: String = "manual") -> bool:
	pause_locks[reason] = true
	paused = true
	return paused

func release_pause(reason: String = "manual") -> bool:
	pause_locks.erase(reason)
	paused = not pause_locks.is_empty()
	return paused

func is_paused_by(reason: String) -> bool:
	return pause_locks.has(reason)

func clear_all_pauses() -> void:
	pause_locks.clear()
	paused = false

# ==============================================================================
# LIFECYCLE
# ==============================================================================

func start_ops() -> void:
	mode_type = "ops"
	running = true
	clear_all_pauses()
	sim_speed = 1.0
	sim_minutes = 390.0 # 06:30
	sim_time = 0.0
	var day_cfg: Dictionary = GameState.get_day_config()
	close_minutes = float(int(day_cfg.get("close_hour", 17)) * 60)
	spawn_timer = 0.7
	next_cust_id = 1

	customers.clear()
	popups.clear()
	confetti.clear()
	boost_active_left = 0.0
	boost_cooldown_left = 0.0
	focused_customer_id = -1
	combo_count = 0
	max_combo = 0
	mochi_pet_cooldown = 0.0
	mochi_happy_timer = 0.0

	vip_spawned_today = false
	vip_afternoon_spawned = false
	active_vip = {}
	active_streamer_id = -1
	viral_streamer_label = ""
	viral_minutes_left = 0.0
	vip_chat_index = 0
	vip_chat_timer = 0.0
	rush_cutin_shown = false
	active_cutin = {}

	awen_state = "idle"
	awen_serve_timer = 0.0
	awen_order_icon = ""

	_rebuild_table_slots()
	nav_blocked = build_nav_grid()
	staff_actors = init_staff_actors()

	var wid: String = str(day_cfg.get("weather", "normal"))
	var wdef: Dictionary = GameData.WEATHER_TYPES.get(wid, GameData.WEATHER_TYPES["normal"])
	var furn_eff: Dictionary = GameState.get_furniture_effects()
	log_emitted.emit("Kedai dibuka! Cuaca: %s • %d kursi • %d staf. Klik antrean / SPASI untuk Fokus Seduh!" % [
		str(wdef["name"]), int(furn_eff["total_seats"]), GameState.employees.size()
	])
	update_lighting_and_particles()
	_emit_stats()
	_queue_all_redraws()

func set_editor_mode(selected_item: String, remove_mode: bool) -> void:
	mode_type = "editor"
	running = false
	editor_selected_item = selected_item
	editor_remove_mode = remove_mode
	_rebuild_table_slots()
	nav_blocked = build_nav_grid()
	staff_actors = init_staff_actors()
	update_lighting_and_particles()
	_queue_all_redraws()

func skip_to_close() -> void:
	if not running:
		return
	var prev_speed: float = sim_speed
	clear_all_pauses()
	sim_speed = 1.0
	var guard: int = 0
	while running and guard < 2400:
		_step_sim(0.18, 0.016)
		guard += 1
	sim_speed = prev_speed
	update_lighting_and_particles()
	_queue_all_redraws()

func _rebuild_table_slots() -> void:
	table_slots.clear()
	table_coins.clear()
	var eff: Dictionary = GameState.get_furniture_effects()
	var raw_slots: Array = eff["table_slots"]
	for i in range(raw_slots.size()):
		var s: Dictionary = raw_slots[i]
		table_slots.append({
			"uid": str(s["uid"]),
			"item_id": str(s["item_id"]),
			"col": int(s["col"]),
			"row": int(s["row"]),
			"sub_index": int(s["sub_index"]),
			"total_sub": int(s["total_sub"]),
			"pos": LayoutConfig.get_table_slot_canvas_pos(s),
			"chair_pos": LayoutConfig.get_chair_canvas_pos(s),
			"occupant_id": -1,
		})
		table_coins.append(0)

func get_occupied_table_count() -> int:
	var occ: int = 0
	for s in table_slots:
		if int(s.get("occupant_id", -1)) != -1:
			occ += 1
	return occ

# ==============================================================================
# A* 33x11 COLLISION-FREE NAVIGATION GRID (1:1 WITH WEB simulation.js)
# ==============================================================================

func build_nav_grid() -> PackedByteArray:
	var cols: int = LayoutConfig.NAV_COLS
	var rows: int = LayoutConfig.NAV_ROWS
	var blocked: PackedByteArray = PackedByteArray()
	blocked.resize(cols * rows)
	blocked.fill(0)

	var placed: Array = GameState.placed_furniture
	for gy in range(rows):
		var wy: float = LayoutConfig.NAV_ORIGIN_Y + float(gy) * LayoutConfig.NAV_STEP_Y
		for gx in range(cols):
			var wx: float = LayoutConfig.NAV_ORIGIN_X + float(gx) * LayoutConfig.NAV_STEP_X
			# Keep queue corridor (gy == 0), foyer (gy == rows - 1), and outer aisles always walkable!
			if gy == 0 or gy == rows - 1 or gx <= 1 or gx >= cols - 2:
				continue
			# Avoid stepping on Mochi the Kopitiam Cat!
			if Vector2(wx, wy).distance_to(LayoutConfig.CAT_POS) < 24.0:
				blocked[gy * cols + gx] = 1
				continue
			# Mark placed furniture center footprints impassable while keeping lanes between rows/cols open!
			for f in placed:
				var fc: Vector2 = LayoutConfig.grid_to_canvas_center(int(f["col"]), int(f["row"]))
				if absf(wx - fc.x) <= 34.0 and wy >= fc.y - 13.0 and wy <= fc.y + 11.0:
					blocked[gy * cols + gx] = 1
					break
	return blocked

func nearest_walkable_node(pos: Vector2) -> Vector2i:
	var cols: int = LayoutConfig.NAV_COLS
	var rows: int = LayoutConfig.NAV_ROWS
	if nav_blocked.size() != cols * rows:
		nav_blocked = build_nav_grid()
	var gx0: int = clampi(int(round((pos.x - LayoutConfig.NAV_ORIGIN_X) / LayoutConfig.NAV_STEP_X)), 0, cols - 1)
	var gy0: int = clampi(int(round((pos.y - LayoutConfig.NAV_ORIGIN_Y) / LayoutConfig.NAV_STEP_Y)), 0, rows - 1)
	if nav_blocked[gy0 * cols + gx0] == 0:
		return Vector2i(gx0, gy0)
	var best: Vector2i = Vector2i(0, 0)
	var best_d: float = 1e12
	for gy in range(rows):
		var wy: float = LayoutConfig.NAV_ORIGIN_Y + float(gy) * LayoutConfig.NAV_STEP_Y
		for gx in range(cols):
			if nav_blocked[gy * cols + gx] != 0:
				continue
			var wx: float = LayoutConfig.NAV_ORIGIN_X + float(gx) * LayoutConfig.NAV_STEP_X
			var d: float = pos.distance_to(Vector2(wx, wy))
			if d < best_d:
				best_d = d
				best = Vector2i(gx, gy)
	return best

func find_floor_path(start_pos: Vector2, end_pos: Vector2) -> Array:
	var cols: int = LayoutConfig.NAV_COLS
	var rows: int = LayoutConfig.NAV_ROWS
	if nav_blocked.size() != cols * rows:
		nav_blocked = build_nav_grid()

	var start: Vector2i = nearest_walkable_node(start_pos)
	var goal: Vector2i = nearest_walkable_node(end_pos)
	var total: int = cols * rows

	var g_score: PackedFloat32Array = PackedFloat32Array()
	g_score.resize(total)
	g_score.fill(1e9)
	var f_score: PackedFloat32Array = PackedFloat32Array()
	f_score.resize(total)
	f_score.fill(1e9)
	var came_from: PackedInt32Array = PackedInt32Array()
	came_from.resize(total)
	came_from.fill(-1)
	var closed: PackedByteArray = PackedByteArray()
	closed.resize(total)
	closed.fill(0)

	var start_idx: int = start.y * cols + start.x
	var goal_idx: int = goal.y * cols + goal.x
	g_score[start_idx] = 0.0
	f_score[start_idx] = float(absi(goal.x - start.x) + absi(goal.y - start.y))
	var open: Array = [start_idx]
	var dirs: Array = [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]
	var found: bool = false

	while not open.is_empty():
		var best_pos: int = 0
		var best_f: float = f_score[int(open[0])]
		for i in range(1, open.size()):
			var fi: float = f_score[int(open[i])]
			if fi < best_f:
				best_f = fi
				best_pos = i
		var cur: int = int(open[best_pos])
		open.remove_at(best_pos)
		if cur == goal_idx:
			found = true
			break
		if closed[cur] != 0:
			continue
		closed[cur] = 1
		var cx: int = cur % cols
		var cy: int = int(cur / cols)

		for dv in dirs:
			var nx: int = cx + (dv as Vector2i).x
			var ny: int = cy + (dv as Vector2i).y
			if nx < 0 or nx >= cols or ny < 0 or ny >= rows:
				continue
			var n_idx: int = ny * cols + nx
			if closed[n_idx] != 0 or nav_blocked[n_idx] != 0:
				continue
			var tentative: float = g_score[cur] + 1.0
			if tentative < g_score[n_idx]:
				came_from[n_idx] = cur
				g_score[n_idx] = tentative
				f_score[n_idx] = tentative + float(absi(goal.x - nx) + absi(goal.y - ny))
				open.append(n_idx)

	var raw_pts: Array = []
	if found:
		var cur_i: int = goal_idx
		while cur_i != -1:
			var gx: int = cur_i % cols
			var gy: int = int(cur_i / cols)
			raw_pts.append(LayoutConfig.nav_to_canvas(gx, gy))
			cur_i = came_from[cur_i]
		raw_pts.reverse()
	else:
		raw_pts.append(Vector2(LayoutConfig.LEFT_AISLE_X, start_pos.y))
		raw_pts.append(Vector2(LayoutConfig.LEFT_AISLE_X, end_pos.y))

	# Simplify collinear waypoints for silky-smooth cornering
	var simplified: Array = []
	for i in range(raw_pts.size()):
		if i == 0 or i == raw_pts.size() - 1:
			simplified.append(raw_pts[i])
		else:
			var a: Vector2 = raw_pts[i - 1]
			var b: Vector2 = raw_pts[i]
			var c: Vector2 = raw_pts[i + 1]
			if absf((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)) > 0.01:
				simplified.append(b)
	if simplified.is_empty() or (simplified[-1] as Vector2).distance_to(end_pos) > 3.0:
		simplified.append(end_pos)
	return simplified

# ==============================================================================
# STOCK & QUEUE HELPERS (1:1 WITH WEB simulation.js)
# ==============================================================================

func has_stock_for_menu(menu: Dictionary, is_takeout: bool) -> bool:
	var usage: Dictionary = GameState.get_menu_ingredient_usage(menu, is_takeout)
	for ing_id in usage.keys():
		if float(GameState.stock.get(ing_id, 0.0)) + 1e-6 < float(usage[ing_id]):
			return false
	return true

func consume_stock_for_menu(menu: Dictionary, is_takeout: bool) -> void:
	var usage: Dictionary = GameState.get_menu_ingredient_usage(menu, is_takeout)
	for ing_id in usage.keys():
		var cur: float = float(GameState.stock.get(ing_id, 0.0))
		GameState.stock[ing_id] = maxf(0.0, snappedf(cur - float(usage[ing_id]), 0.01))

func _allocate_queue_slot() -> int:
	var used: Dictionary = {}
	for c in customers:
		var st: String = str(c["state"])
		var qs: int = int(c.get("queue_slot", -1))
		if (st == "entering" or st == "queue" or st == "waiting_takeout") and qs >= 0:
			used[qs] = true
	for i in range(LayoutConfig.QUEUE_SLOT_COUNT):
		if not used.has(i):
			return i
	return -1

func _advance_queue_line() -> void:
	var line: Array = []
	for c in customers:
		var st: String = str(c["state"])
		if (st == "entering" or st == "queue" or st == "waiting_takeout") and int(c.get("queue_slot", -1)) >= 0:
			line.append(c)
	line.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		return int(a["queue_slot"]) < int(b["queue_slot"])
	)
	for idx in range(line.size()):
		var c: Dictionary = line[idx]
		if idx < LayoutConfig.QUEUE_SLOT_COUNT and int(c["queue_slot"]) != idx:
			c["queue_slot"] = idx
			var qx: float = LayoutConfig.get_queue_slot_x(idx)
			c["target_queue_x"] = qx
			var wps: Array = c.get("waypoints", [])
			if str(c["state"]) == "entering" and not wps.is_empty():
				wps[wps.size() - 1] = Vector2(qx, LayoutConfig.CORRIDOR_Y)

func _set_exit_path(c: Dictionary) -> void:
	c["queue_slot"] = -1
	var door_lane_x: float = LayoutConfig.DOOR_POS.x + float((int(c["id"]) % 3) - 1) * 9.0
	var wps: Array = find_floor_path(c["pos"] as Vector2, Vector2(door_lane_x, LayoutConfig.FOYER_Y))
	wps.append(Vector2(door_lane_x, LayoutConfig.FOYER_Y))
	wps.append(Vector2(door_lane_x, LayoutConfig.DOOR_POS.y + 18.0))
	c["waypoints"] = wps
	c["state"] = "leaving"
	_advance_queue_line()

func is_rush_hour() -> bool:
	var h: float = sim_minutes / 60.0
	return (h >= 7.5 and h <= 9.0) or (h >= 11.75 and h <= 13.25)

# ==============================================================================
# ANIMATED STAFF STATE MACHINE (1:1 WITH WEB simulation.js)
# ==============================================================================

func init_staff_actors() -> Array:
	var actors: Array = []
	var idx: int = 0
	for emp in GameState.employees:
		if not str(emp.get("assigned_branch", "")).is_empty() or bool(emp.get("resting_today", false)):
			continue
		var sp: Dictionary = LayoutConfig.get_staff_spot(idx)
		actors.append({
			"id": str(emp.get("id", "staff_%d" % idx)),
			"emp": emp,
			"idx": idx,
			"zone": str(sp["zone"]),
			"home_x": float(sp["x"]),
			"home_y": float(sp["y"]),
			"tag_y": float(sp["tag_y"]),
			"tag_offset_y": float(sp["tag_y"]) - float(sp["y"]),
			"x": float(sp["x"]),
			"y": float(sp["y"]),
			"state": "idle", # idle | brewing | delivering | serving | returning
			"state_timer": 0.0,
			"walk_phase": 0.0,
			"facing": 1,
			"carrying_cup": false,
			"order_icon": "",
			"waypoints": [],
			"target_customer_id": -1,
		})
		idx += 1
	return actors

func _advance_actor_waypoints(actor: Dictionary, dt: float, move_speed: float) -> bool:
	var wps: Array = actor.get("waypoints", [])
	if wps.is_empty():
		return true
	var wp: Vector2 = wps[0] as Vector2
	var ax: float = float(actor["x"])
	var ay: float = float(actor["y"])
	var dx: float = wp.x - ax
	var dy: float = wp.y - ay
	var dist: float = sqrt(dx * dx + dy * dy)
	if absf(dx) > 1.2:
		actor["facing"] = 1 if dx >= 0.0 else -1
	actor["walk_phase"] = float(actor["walk_phase"]) + dt * maxf(4.0, move_speed / 22.0)
	if dist <= move_speed * dt + 2.0:
		actor["x"] = wp.x
		actor["y"] = wp.y
		wps.remove_at(0)
		return wps.is_empty()
	actor["x"] = ax + (dx / dist) * move_speed * dt
	actor["y"] = ay + (dy / dist) * move_speed * dt
	return false

func assign_staff_delivery(customer: Dictionary, free_table: int) -> void:
	var icon: String = str(customer.get("menu_id", "kopi_susu_panas"))
	awen_state = "serving"
	awen_serve_timer = 0.9
	awen_order_icon = icon

	# Counter staff briefly animate handoff
	for actor in staff_actors:
		var z: String = str(actor["zone"])
		if z == "left" or z == "right":
			actor["state"] = "serving"
			actor["state_timer"] = 0.95
			actor["carrying_cup"] = true
			actor["order_icon"] = icon

	# Floor staff carry tray to customer's table via collision-free A* path!
	var floor_actors: Array = []
	for a in staff_actors:
		if str(a["zone"]) == "floor":
			floor_actors.append(a)
	if floor_actors.is_empty():
		return

	var cid: int = int(customer["id"])
	var chosen: Dictionary = {}
	for a in floor_actors:
		if str(a["state"]) == "brewing" and int(a["target_customer_id"]) == cid:
			chosen = a; break
	if chosen.is_empty():
		for a in floor_actors:
			if str(a["state"]) == "brewing":
				chosen = a; break
	if chosen.is_empty():
		for a in floor_actors:
			if str(a["state"]) == "idle":
				chosen = a; break
	if chosen.is_empty():
		for a in floor_actors:
			if str(a["state"]) == "returning":
				chosen = a; break
	if chosen.is_empty():
		return

	var cpos: Vector2 = customer["pos"] as Vector2
	var target_x: float = clampf(cpos.x, LayoutConfig.UNIFIED_COUNTER_POS.x + 16.0, 620.0)
	var target_y: float = LayoutConfig.CORRIDOR_Y
	if not bool(customer["is_takeout"]) and free_table >= 0 and free_table < table_slots.size():
		var slot_pos: Vector2 = table_slots[free_table]["pos"] as Vector2
		target_x = slot_pos.x
		target_y = clampf(slot_pos.y - 8.0, LayoutConfig.CORRIDOR_Y, LayoutConfig.FOYER_Y - 6.0)

	chosen["state"] = "delivering"
	chosen["carrying_cup"] = true
	chosen["order_icon"] = icon
	chosen["target_customer_id"] = cid
	chosen["state_timer"] = 0.0
	chosen["waypoints"] = find_floor_path(Vector2(float(chosen["x"]), float(chosen["y"])), Vector2(target_x, target_y))

func update_staff_actors(dt: float) -> void:
	var waiting: Array = []
	for c in customers:
		var st: String = str(c["state"])
		if st == "queue" or st == "waiting_takeout":
			waiting.append(c)
	var boost_active: bool = boost_active_left > 0.0
	var boost_mult: float = 1.35 if boost_active else 1.0

	# Awen counter state machine
	if awen_serve_timer > 0.0:
		awen_serve_timer = maxf(0.0, awen_serve_timer - dt)
		awen_state = "serving"
	elif not waiting.is_empty() or boost_active:
		awen_state = "brewing"
		awen_order_icon = str(waiting[0].get("menu_id", "kopi_susu_panas")) if not waiting.is_empty() else "kopi_susu_panas"
	else:
		awen_state = "idle"
		awen_order_icon = ""

	var brewing_floor_count: int = 0
	for a in staff_actors:
		if str(a["zone"]) == "floor" and str(a["state"]) == "brewing":
			brewing_floor_count += 1

	for actor in staff_actors:
		var z: String = str(actor["zone"])
		if z == "left" or z == "right":
			if str(actor["state"]) == "serving":
				actor["state_timer"] = float(actor["state_timer"]) - dt
				var handoff_x: float = float(actor["home_x"]) + (12.0 if z == "left" else -12.0)
				actor["x"] = float(actor["x"]) + (handoff_x - float(actor["x"])) * minf(1.0, dt * 8.0)
				actor["walk_phase"] = float(actor["walk_phase"]) + dt * 6.5 * boost_mult
				if float(actor["state_timer"]) <= 0.0:
					actor["state"] = "brewing" if (not waiting.is_empty() or boost_active) else "idle"
			elif not waiting.is_empty() or boost_active:
				actor["state"] = "brewing"
				actor["carrying_cup"] = (z == "left")
				actor["order_icon"] = str(waiting[0].get("menu_id", "kopi_susu_panas")) if not waiting.is_empty() else "kopi_susu_panas"
				var target_x: float = float(actor["home_x"]) + sin(sim_time * 2.2 * boost_mult + float(actor["idx"])) * 10.0
				actor["x"] = float(actor["x"]) + (target_x - float(actor["x"])) * minf(1.0, dt * 7.0)
				actor["walk_phase"] = float(actor["walk_phase"]) + dt * 5.2 * boost_mult
			else:
				actor["state"] = "idle"
				actor["carrying_cup"] = false
				actor["order_icon"] = ""
				actor["x"] = float(actor["x"]) + (float(actor["home_x"]) - float(actor["x"])) * minf(1.0, dt * 6.0)
				actor["walk_phase"] = 0.0
			continue

		# Floor staff state machine: idle <-> brewing -> delivering -> serving -> returning -> idle
		var emp_stats: Dictionary = (actor["emp"] as Dictionary).get("stats", {})
		var stat_scale: float = clampf(float(emp_stats.get("speed", 75)) / 75.0, 0.85, 1.25)
		var move_speed: float = 148.0 * boost_mult * stat_scale
		var ast: String = str(actor["state"])

		if ast == "delivering":
			if _advance_actor_waypoints(actor, dt, move_speed):
				actor["state"] = "serving"
				actor["state_timer"] = 0.65
				actor["walk_phase"] = 0.0
		elif ast == "serving":
			actor["state_timer"] = float(actor["state_timer"]) - dt
			if float(actor["state_timer"]) <= 0.0:
				actor["carrying_cup"] = false
				actor["order_icon"] = ""
				actor["target_customer_id"] = -1
				actor["state"] = "returning"
				var ret_wps: Array = find_floor_path(Vector2(float(actor["x"]), float(actor["y"])), Vector2(float(actor["home_x"]), LayoutConfig.CORRIDOR_Y))
				ret_wps.append(Vector2(float(actor["home_x"]), float(actor["home_y"])))
				actor["waypoints"] = ret_wps
		elif ast == "returning":
			if _advance_actor_waypoints(actor, dt, move_speed):
				actor["x"] = float(actor["home_x"])
				actor["y"] = float(actor["home_y"])
				actor["state"] = "idle"
				actor["walk_phase"] = 0.0
		elif ast == "brewing":
			if waiting.is_empty() and not boost_active:
				actor["carrying_cup"] = false
				actor["order_icon"] = ""
				actor["target_customer_id"] = -1
				actor["state"] = "returning"
				var ret_wps2: Array = find_floor_path(Vector2(float(actor["x"]), float(actor["y"])), Vector2(float(actor["home_x"]), LayoutConfig.CORRIDOR_Y))
				ret_wps2.append(Vector2(float(actor["home_x"]), float(actor["home_y"])))
				actor["waypoints"] = ret_wps2
				continue
			if _advance_actor_waypoints(actor, dt, move_speed):
				actor["carrying_cup"] = true
				actor["order_icon"] = str(waiting[0].get("menu_id", "kopi_susu_panas")) if not waiting.is_empty() else "kopi_susu_panas"
				actor["walk_phase"] = float(actor["walk_phase"]) + dt * 4.2 * boost_mult
		else:
			actor["x"] = float(actor["home_x"])
			actor["y"] = float(actor["home_y"])
			actor["carrying_cup"] = false
			actor["order_icon"] = ""
			actor["walk_phase"] = 0.0
			if not waiting.is_empty() and brewing_floor_count < mini(2, waiting.size()):
				var cust: Dictionary = waiting[brewing_floor_count % waiting.size()]
				var pickup_x: float = LayoutConfig.UNIFIED_COUNTER_POS.x + 34.0 + float(int(actor["idx"]) % 3) * 18.0
				actor["state"] = "brewing"
				actor["target_customer_id"] = int(cust["id"])
				actor["order_icon"] = str(cust.get("menu_id", "kopi_susu_panas"))
				actor["waypoints"] = find_floor_path(Vector2(float(actor["x"]), float(actor["y"])), Vector2(pickup_x, LayoutConfig.CORRIDOR_Y))
				brewing_floor_count += 1

# ==============================================================================
# ANIME CUT-INS, CONFETTI, BOOST & INTERACTIONS
# ==============================================================================

func trigger_anime_cutin(speaker: String, title: String, subtitle: String, accent: Color, bg_start: Color, bg_end: Color) -> void:
	SoundFX.anime_cut_in()
	active_cutin = {
		"elapsed": 0.0,
		"duration": 0.92,
		"speaker": speaker,
		"title": title,
		"subtitle": subtitle,
		"accent": accent,
		"bg_start": bg_start,
		"bg_end": bg_end,
	}

func spawn_confetti(pos: Vector2, count: int = 20) -> void:
	var colors: Array = [Color("#ffd166"), Color("#45d19e"), Color("#38bdf8"), Color("#ff8fa3"), Color("#ffffff")]
	for i in range(count):
		var ang: float = randf() * TAU
		var spd: float = randf_range(70.0, 240.0)
		confetti.append({
			"x": pos.x,
			"y": pos.y,
			"vx": cos(ang) * spd,
			"vy": sin(ang) * spd - 90.0,
			"col": colors[i % colors.size()],
			"life": randf_range(0.9, 1.4),
		})
	trigger_sparkle_burst(pos, count >= 30)

func _update_confetti(dt: float) -> void:
	for i in range(confetti.size() - 1, -1, -1):
		var p: Dictionary = confetti[i]
		p["x"] = float(p["x"]) + float(p["vx"]) * dt
		p["y"] = float(p["y"]) + float(p["vy"]) * dt
		p["vy"] = float(p["vy"]) + 260.0 * dt
		p["life"] = float(p["life"]) - dt
		if float(p["life"]) <= 0.0:
			confetti.remove_at(i)

func get_barista_boost_status() -> Dictionary:
	var ob: Dictionary = BalanceConfig.OPS_BOOST_BALANCE
	var pct: int = int(round((float(ob["prep_speed_multiplier"]) - 1.0) * 100.0))
	if boost_active_left > 0.0:
		return {
			"state": "active",
			"ratio": clampf(boost_active_left / float(ob["active_duration_sec"]), 0.0, 1.0),
			"active": boost_active_left,
			"cooldown": boost_cooldown_left,
			"speed_bonus_pct": pct,
		}
	if boost_cooldown_left > 0.0:
		return {
			"state": "cooldown",
			"ratio": clampf(1.0 - boost_cooldown_left / float(ob["cooldown_sec"]), 0.0, 1.0),
			"active": 0.0,
			"cooldown": boost_cooldown_left,
			"speed_bonus_pct": pct,
		}
	return {
		"state": "ready",
		"ratio": 1.0,
		"active": 0.0,
		"cooldown": 0.0,
		"speed_bonus_pct": pct,
	}

func trigger_fokus_seduh(target_cust: Dictionary = {}) -> bool:
	var res: Dictionary = activate_barista_boost(target_cust)
	return bool(res.get("ok", false))

func activate_barista_boost(target_cust: Dictionary = {}) -> Dictionary:
	if not running or paused:
		return {"ok": false, "reason": "inactive"}
	if boost_active_left > 0.0:
		return {"ok": false, "reason": "active", "active_left": boost_active_left}
	if boost_cooldown_left > 0.0:
		return {"ok": false, "reason": "cooldown", "cooldown_left": boost_cooldown_left}

	var ob: Dictionary = BalanceConfig.OPS_BOOST_BALANCE
	boost_active_left = float(ob["active_duration_sec"])
	boost_cooldown_left = float(ob["cooldown_sec"])

	var focus: Dictionary = target_cust
	if focus.is_empty():
		for c in customers:
			var st: String = str(c["state"])
			if st == "queue" or st == "waiting_takeout":
				focus = c
				break
	focused_customer_id = int(focus["id"]) if not focus.is_empty() else -1

	if not focus.is_empty():
		focus["prep_left"] = maxf(
			float(ob["min_prep_left_after_trim_sec"]),
			float(focus["prep_left"]) * (1.0 - float(ob["target_instant_trim_ratio"]))
		)
		focus["patience"] = minf(
			float(focus["max_patience"]),
			float(focus["patience"]) + float(focus["max_patience"]) * float(ob["target_patience_gain_ratio"])
		)

	SoundFX.stamp()
	var pct: int = int(round((float(ob["prep_speed_multiplier"]) - 1.0) * 100.0))
	var pop_pos: Vector2 = ((focus["pos"] as Vector2) + Vector2(0, -54)) if not focus.is_empty() else (LayoutConfig.UNIFIED_COUNTER_POS + Vector2(0, -44))
	trigger_sparkle_burst(pop_pos + Vector2(0, 18), false)
	_spawn_popup(pop_pos, "Fokus Seduh +%d%%!" % pct, Color("#ffe066"))
	_emit_stats()
	return {"ok": true, "focused_id": focused_customer_id, "speed_bonus_pct": pct}

func _to_logical(local_pos: Vector2) -> Vector2:
	return Vector2(local_pos.x / maxf(0.01, size.x / LOGICAL_W), local_pos.y / maxf(0.01, size.y / LOGICAL_H))

func _to_screen(logical_pos: Vector2) -> Vector2:
	return Vector2(logical_pos.x * (size.x / LOGICAL_W), logical_pos.y * (size.y / LOGICAL_H))

func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion:
		hover_grid = LayoutConfig.canvas_to_grid(_to_logical((event as InputEventMouseMotion).position))
		if mode_type == "editor":
			_queue_all_redraws()
	elif event is InputEventMouseButton and (event as InputEventMouseButton).pressed and (event as InputEventMouseButton).button_index == MOUSE_BUTTON_LEFT:
		var lpos: Vector2 = _to_logical((event as InputEventMouseButton).position)
		if mode_type == "editor":
			var cell: Dictionary = LayoutConfig.canvas_to_grid(lpos)
			if not cell.is_empty():
				editor_cell_clicked.emit(int(cell["col"]), int(cell["row"]))
			return
		if mode_type == "ops" and running and not paused:
			_handle_ops_click(lpos)

func _handle_ops_click(lpos: Vector2) -> void:
	# 0. Pet Mochi the Kopitiam Cat (1:1 Web cooldown 6s + 18% patience buff)
	if lpos.distance_to(LayoutConfig.CAT_POS) < 34.0:
		SoundFX.purr()
		mochi_happy_timer = 1.6
		GameState.unlock_achievement("pet_mochi")
		trigger_sparkle_burst(LayoutConfig.CAT_POS + Vector2(0, -10), false)
		if mochi_pet_cooldown <= 0.0:
			mochi_pet_cooldown = 6.0
			for cust in customers:
				var st: String = str(cust["state"])
				if st == "queue" or st == "waiting_takeout":
					cust["patience"] = minf(float(cust["max_patience"]), float(cust["patience"]) + float(cust["max_patience"]) * 0.18)
			_spawn_popup(LayoutConfig.CAT_POS + Vector2(0, -26), "Meow! Pelanggan makin sabar!", Color("#ff8fa3"))
			log_emitted.emit("Kamu mengelus Mochi! Pelanggan di antrean jadi lebih santai!")
		else:
			_spawn_popup(LayoutConfig.CAT_POS + Vector2(0, -24), "Purrr~ Mochi senang!", Color("#ff8fa3"))
		return

	# 1. Collect table tip coins
	for i in range(mini(table_slots.size(), table_coins.size())):
		var amt: int = int(table_coins[i])
		if amt > 0:
			var tpos: Vector2 = (table_slots[i]["pos"] as Vector2) + Vector2(0, -10)
			if lpos.distance_to(tpos) < 40.0:
				table_coins[i] = 0
				GameState.record_cash_transaction("tips", amt, "Tips Koin Meja")
				SoundFX.play_coin()
				trigger_sparkle_burst(tpos, false)
				_spawn_popup(tpos + Vector2(0, -20), "Tips +%s" % GameState.format_rp(amt), Color("#ffd166"))
				_emit_stats()
				return

	# 2. Click queuing customer -> activate Fokus Seduh boost
	for cust in customers:
		var st: String = str(cust["state"])
		if (st == "queue" or st == "waiting_takeout") and lpos.distance_to((cust["pos"] as Vector2) + Vector2(0, -26)) < 46.0:
			var res: Dictionary = activate_barista_boost(cust)
			if not bool(res.get("ok", false)):
				var reason: String = str(res.get("reason", ""))
				if reason == "active":
					_spawn_popup((cust["pos"] as Vector2) + Vector2(0, -52), "Fokus Seduh Aktif!", Color("#ffe066"))
				elif reason == "cooldown":
					SoundFX.play_click()
					_spawn_popup((cust["pos"] as Vector2) + Vector2(0, -52), "Isi Ulang (%ds)" % int(ceil(float(res.get("cooldown_left", 0.0)))), Color("#9eb3a8"))
			return

# ==============================================================================
# SIMULATION TICK (15 GAME-MINUTES / SIM-SEC — 1:1 WITH WEB)
# ==============================================================================

func _process(delta: float) -> void:
	elapsed_anim += delta
	if mode_type == "ops" and running and not paused:
		_step_sim(delta * sim_speed, delta)
	update_lighting_and_particles()
	_queue_all_redraws()

func step_simulation_for_test(dt: float) -> void:
	if running and not paused:
		_step_sim(dt, dt)
	update_lighting_and_particles()

func _step_sim(dt: float, raw_dt: float) -> void:
	sim_time += dt
	sim_minutes += dt * 15.0
	if viral_minutes_left > 0.0:
		viral_minutes_left = maxf(0.0, viral_minutes_left - dt * 15.0)
	if mochi_pet_cooldown > 0.0:
		mochi_pet_cooldown = maxf(0.0, mochi_pet_cooldown - dt)
	if mochi_happy_timer > 0.0:
		mochi_happy_timer = maxf(0.0, mochi_happy_timer - dt)
	if boost_active_left > 0.0:
		boost_active_left = maxf(0.0, boost_active_left - dt)
		if boost_active_left <= 0.0:
			focused_customer_id = -1
	elif boost_cooldown_left > 0.0:
		boost_cooldown_left = maxf(0.0, boost_cooldown_left - dt)

	if not active_cutin.is_empty():
		active_cutin["elapsed"] = float(active_cutin["elapsed"]) + raw_dt
		if float(active_cutin["elapsed"]) >= float(active_cutin["duration"]):
			active_cutin = {}

	# Rush Hour Cut-In (1:1 Web)
	if not rush_cutin_shown and is_rush_hour():
		rush_cutin_shown = true
		trigger_anime_cutin("awen", "JAM SIBUK!!", "RUSH HOUR FEVER • SEDUH KILAT!", Color("#ffd166"), Color("#9a3412"), Color("#450a0a"))

	# VIP YouTuber Live Spawns: Morning ~09:25 (Story & Endless) + 2nd Afternoon ~14:15 (Endless only!)
	if not vip_spawned_today and sim_minutes >= 9.0 * 60.0 + 25.0 and sim_minutes < close_minutes - 45.0:
		vip_spawned_today = true
		spawn_customer(true)
	if GameState.mode == "sandbox" and not vip_afternoon_spawned and sim_minutes >= 14.0 * 60.0 + 15.0 and sim_minutes < close_minutes - 50.0:
		vip_afternoon_spawned = true
		spawn_customer(true)

	# VIP live chat reaction ticker
	if not active_vip.is_empty():
		vip_chat_timer += raw_dt
		if vip_chat_timer >= 2.2:
			vip_chat_timer = 0.0
			var reacts: Array = active_vip.get("chat_reactions", [])
			if not reacts.is_empty():
				vip_chat_index = (vip_chat_index + 1) % reacts.size()

	var is_open: bool = sim_minutes < close_minutes
	if is_open:
		spawn_timer -= dt
		if spawn_timer <= 0.0:
			spawn_customer(false)
			spawn_timer = _compute_next_spawn_delay()

	_update_customers(dt)
	update_staff_actors(dt)
	_update_popups(dt)
	_update_confetti(dt)

	# Dynamic Live Operations OST (1:1 Web simulation.js: VIP Signature -> Rush/Viral -> Daytime Swing)
	var live_vip_track: String = ""
	for c in customers:
		if bool(c.get("is_vip", false)) and str(c["state"]) != "gone":
			var vd: Dictionary = c.get("vip_data", {})
			live_vip_track = str(vd.get("bgm_track", ""))
			break
	if not live_vip_track.is_empty():
		SoundFX.play_track(live_vip_track)
	elif viral_minutes_left > 0.0 or is_rush_hour():
		SoundFX.play_track("ops_rush")
	else:
		SoundFX.play_track("ops")

	# Check closing condition (1:1 Web: close_minutes reached and no active customers OR 45m grace expired)
	var active_cnt: int = 0
	for c in customers:
		if str(c["state"]) != "gone":
			active_cnt += 1
	if sim_minutes >= close_minutes and (active_cnt == 0 or sim_minutes >= close_minutes + 45.0):
		_collect_all_remaining_coins()
		running = false
		SoundFX.stop_bgm()
		GameState.compute_satisfaction_index(GameState.daily_ledger)
		_emit_stats()
		day_finished.emit()
		return

	_emit_stats()

func _compute_next_spawn_delay() -> float:
	var hour: float = sim_minutes / 60.0
	var base_delay: float = 0.44 if ((hour >= 7.0 and hour <= 9.0) or (hour >= 11.5 and hour <= 13.5)) else 0.62
	var furn_eff: Dictionary = GameState.get_furniture_effects()
	var bond_fx: Dictionary = GameState.get_bond_effects()
	var ch_pol: Dictionary = GameState.get_channel_focus()
	var hh_pol: Dictionary = GameState.get_happy_hour_policy()

	base_delay /= 1.0 + float(furn_eff["traffic_bonus"]) + float(furn_eff["take_out_boost"]) * 0.45 + float(bond_fx["rival_cross_traffic_bonus"])
	if bool(GameState.day_modifiers.get("bryan_banner_penalty", false)) and hour < 10.5: base_delay *= 1.35
	if bool(GameState.day_modifiers.get("banner_win_boost", false)) and hour < 10.5: base_delay *= 0.84
	if bool(GameState.day_modifiers.get("ormas_banner", false)): base_delay *= 1.45
	if int(GameState.campaigns.get("endorse_ojol", 0)) > 0: base_delay *= 0.72
	if int(GameState.campaigns.get("brosur_kampus", 0)) > 0: base_delay *= 0.85
	if bool(GameState.day_modifiers.get("promo_es_kampus", false)): base_delay *= 0.72
	if bool(GameState.day_modifiers.get("bundle_boost", false)) and hour < 10.0: base_delay *= 0.85
	if bool(GameState.day_modifiers.get("flash_viral_boost", false)): base_delay *= 0.66
	if bool(GameState.day_modifiers.get("flash_viral_penalty", false)): base_delay *= 1.24
	if viral_minutes_left > 0.0: base_delay *= 0.68

	if GameState.mode == "sandbox":
		var week: int = int(floor(float(GameState.day - 1) / 7.0)) + 1
		var rush_scale: float = minf(1.55, 1.08 + float(week - 1) * 0.1)
		base_delay /= rush_scale

	if float(ch_pol.get("traffic_mod", 0.0)) != 0.0:
		base_delay /= maxf(0.2, 1.0 + float(ch_pol["traffic_mod"]))
	if hour >= 15.0 and float(hh_pol.get("afternoon_vol_mult", 1.0)) > 1.0:
		base_delay /= float(hh_pol["afternoon_vol_mult"])

	return maxf(0.24, base_delay * randf_range(0.78, 1.22))

func _pick_persona() -> Dictionary:
	var hour: float = sim_minutes / 60.0
	var furn_eff: Dictionary = GameState.get_furniture_effects()
	var weights: Dictionary = {
		"mahasiswa": 25.0 + (18.0 if int(GameState.campaigns.get("brosur_kampus", 0)) > 0 else 0.0) + (10.0 if float(furn_eff["traffic_bonus"]) > 0.0 else 0.0),
		"pekerja": 45.0 if hour < 10.0 else 18.0,
		"ojol": 34.0 if hour >= 10.5 else 14.0,
		"engkong": 18.0,
	}
	if bool(GameState.day_modifiers.get("jukir_penalty", false)):
		weights["ojol"] = float(weights["ojol"]) * 0.5
		weights["mahasiswa"] = float(weights["mahasiswa"]) * 0.65
	if int(GameState.campaigns.get("endorse_ojol", 0)) > 0 or bool(furn_eff["has_ojol_booth"]):
		weights["ojol"] = float(weights["ojol"]) + 22.0
		weights["pekerja"] = float(weights["pekerja"]) + 10.0

	var total: float = 0.0
	for k in weights.keys():
		total += float(weights[k])
	var r: float = randf() * total
	for k in weights.keys():
		r -= float(weights[k])
		if r <= 0.0:
			var p: Dictionary = (GameData.PERSONAS[k] as Dictionary).duplicate(true)
			p["id"] = str(k)
			return p
	var fb: Dictionary = (GameData.PERSONAS["mahasiswa"] as Dictionary).duplicate(true)
	fb["id"] = "mahasiswa"
	return fb

func _pick_order(persona: Dictionary, is_takeout: bool) -> Dictionary:
	var hour: float = sim_minutes / 60.0
	var wid: String = str(GameState.get_day_config().get("weather", "normal"))
	var weather: Dictionary = GameData.WEATHER_TYPES.get(wid, GameData.WEATHER_TYPES["normal"])
	var prefs: Array = persona.get("prefers", [])
	var scored: Array = []
	var total: float = 0.0

	for m in GameData.MENUS:
		var mid: String = str(m["id"])
		if not bool(GameState.enabled_menus.get(mid, false)):
			continue
		var score: float = float(m.get("popularity", 1.0))
		if prefs.has(mid): score *= 1.85
		if str(m.get("temp", "")) == "warm": score *= float(weather.get("warm_boost", 1.0))
		if str(m.get("temp", "")) == "cold": score *= float(weather.get("cold_boost", 1.0))
		if is_takeout and mid == "es_kopi_susu": score *= 1.6
		if bool(GameState.day_modifiers.get("promo_es_kampus", false)) and mid == "es_kopi_susu": score *= 1.8

		var price: float = float(GameState.menu_prices.get(mid, int(m["base_price"])))
		var ratio: float = price / maxf(1.0, float(m["base_price"]))
		if ratio > 1.05:
			score *= maxf(0.2, 1.0 - (ratio - 1.0) * float(persona.get("price_sensitivity", 1.0)) * 1.4)
		elif ratio < 0.95:
			score *= 1.25
		if bool(GameState.day_modifiers.get("morning_menu_locked", false)) and hour < 10.5 and (mid == "es_kopi_susu" or mid == "telur_kampung"):
			score = 0.0
		if score > 0.0:
			scored.append({"menu": m, "score": score})
			total += score

	if scored.is_empty():
		return {}
	var r: float = randf() * total
	for item in scored:
		r -= float(item["score"])
		if r <= 0.0:
			return item["menu"]
	return scored[0]["menu"]

func pick_vip_streamer() -> Dictionary:
	var pool: Array = []
	for v in GameData.VIP_STREAMERS:
		if not GameState.visited_vips.has(str(v["id"])):
			pool.append(v)
	if pool.is_empty():
		var last_id: String = str(GameState.visited_vips[-1]) if not GameState.visited_vips.is_empty() else ""
		GameState.visited_vips.clear()
		for v in GameData.VIP_STREAMERS:
			if str(v["id"]) != last_id:
				pool.append(v)
	var pick: Dictionary = pool[randi() % pool.size()] if not pool.is_empty() else GameData.VIP_STREAMERS[0]
	GameState.visited_vips.append(str(pick["id"]))
	return pick

func spawn_customer(is_vip: bool = false) -> void:
	var furn_eff: Dictionary = GameState.get_furniture_effects()
	var team: Dictionary = GameState.get_team_stats()
	var ch_pol: Dictionary = GameState.get_channel_focus()
	var wid: String = str(GameState.get_day_config().get("weather", "normal"))
	var weather: Dictionary = GameData.WEATHER_TYPES.get(wid, GameData.WEATHER_TYPES["normal"])

	var vip_data: Dictionary = pick_vip_streamer() if is_vip else {}
	var persona: Dictionary = {}
	if is_vip and not vip_data.is_empty():
		persona = {
			"id": str(vip_data["id"]),
			"name": str(vip_data["name"]),
			"shirt_color": str(vip_data["shirt_color"]),
			"hair_color": str(vip_data.get("hair_color", "#18181b")),
			"prefers": vip_data.get("prefers", []),
			"patience": float(vip_data["patience"]),
			"dwell_seconds": float(vip_data["dwell_seconds"]),
			"price_sensitivity": float(vip_data.get("price_sensitivity", 0.7)),
			"tip_factor": float(vip_data["tip_factor"]),
		}
	else:
		persona = _pick_persona()

	var to_chance: float = 0.0 if is_vip else clampf(float(weather["take_out_ratio"]) + float(ch_pol.get("takeout_bonus", 0.0)), 0.08, 0.92)
	if str(persona["id"]) == "ojol": to_chance = minf(0.92, to_chance + 0.35)
	if int(GameState.campaigns.get("endorse_ojol", 0)) > 0: to_chance = minf(0.88, to_chance + 0.16)
	if bool(furn_eff["has_ojol_booth"]): to_chance = minf(0.90, to_chance + 0.12)
	if bool(GameState.day_modifiers.get("promo_es_kampus", false)): to_chance = minf(0.85, to_chance + 0.15)
	var is_takeout: bool = false if is_vip else (randf() < to_chance)

	var menu: Dictionary = _pick_order(persona, is_takeout)
	if menu.is_empty():
		GameState.daily_ledger["lost_count"] = int(GameState.daily_ledger.get("lost_count", 0)) + 1
		log_emitted.emit("Pelanggan batal: menu pagi terkunci akibat logistik telat!")
		return

	var mid: String = str(menu["id"])
	var price: int = int(GameState.menu_prices.get(mid, int(menu["base_price"])))
	var endless_tight: float = 0.10 if GameState.mode == "sandbox" else 0.0
	if float(price) > float(menu["base_price"]) * (1.42 - endless_tight - (float(persona.get("price_sensitivity", 1.0)) - 0.8) * 0.25):
		GameState.daily_ledger["lost_count"] = int(GameState.daily_ledger.get("lost_count", 0)) + 1
		_spawn_popup(LayoutConfig.DOOR_POS + Vector2(0, -25), "Kemahalan!", Color("#ff8585"))
		log_emitted.emit("%s batal beli %s (%s kemahalan)." % [str(persona["name"]), str(menu["name"]), GameState.format_rp(price)])
		return

	# Dynamic prep time driven by Employee Stats, Role Specializations & Placed Machines (1:1 Web)
	var prep: float = (float(menu.get("prep_seconds", 2.2)) * 0.82) / maxf(0.2, float(team["speed_mult"]))
	if str(menu.get("category", "drink")) == "drink":
		prep /= 1.0 + float(furn_eff["drink_speed_bonus"]) + float(team["drink_speed_bonus"])
		if bool(GameState.day_modifiers.get("espresso_boost", false)): prep *= 0.82
		if bool(GameState.day_modifiers.get("espresso_penalty", false)): prep *= 1.28
	else:
		prep /= 1.0 + float(furn_eff["food_speed_bonus"]) + float(team["food_speed_bonus"])
	if is_takeout and bool(furn_eff["has_ojol_booth"]): prep *= 0.80
	if is_takeout and float(team["take_out_speed_bonus"]) > 0.0:
		prep /= 1.0 + float(team["take_out_speed_bonus"])
	if bool(GameState.day_modifiers.get("fast_turnover_boost", false)): prep *= 0.82
	prep = maxf(0.42, prep)

	var svc_pat_mult: float = 1.0 + (float(team["service_bonus"]) + float(team["patience_bonus_pct"]) + float(furn_eff["comfort_bonus"]) * 0.5) / 100.0
	var endless_pat_mult: float = maxf(0.62, 0.88 - float(int(floor(float(GameState.day - 1) / 7.0))) * 0.04) if GameState.mode == "sandbox" else 1.0
	var max_pat: float = float(persona["patience"]) * svc_pat_mult * endless_pat_mult * (0.85 if bool(GameState.day_modifiers.get("jukir_penalty", false)) else 1.0)

	var qslot: int = _allocate_queue_slot()
	if qslot == -1:
		GameState.daily_ledger["lost_count"] = int(GameState.daily_ledger.get("lost_count", 0)) + 1
		_spawn_popup(LayoutConfig.DOOR_POS + Vector2(0, -26), "Antrean Penuh!", Color("#f4a261"))
		return

	var queue_x: float = LayoutConfig.get_queue_slot_x(qslot)
	var queue_y: float = LayoutConfig.CORRIDOR_Y
	var cid: int = next_cust_id
	next_cust_id += 1
	var door_lane_x: float = LayoutConfig.DOOR_POS.x + float((cid % 3) - 1) * 9.0
	var enter_wps: Array = [Vector2(door_lane_x, LayoutConfig.FOYER_Y)]
	enter_wps.append_array(find_floor_path(Vector2(door_lane_x, LayoutConfig.FOYER_Y), Vector2(queue_x, queue_y)))

	if is_vip and not vip_data.is_empty():
		active_vip = vip_data
		active_streamer_id = cid
		vip_chat_index = 0
		vip_chat_timer = 0.0
		SoundFX.vip()
		var v_track: String = str(vip_data.get("bgm_track", ""))
		if not v_track.is_empty():
			SoundFX.play_track(v_track)
		elif not str(vip_data.get("bgm_file", "")).is_empty():
			SoundFX.play_bgm_file(str(vip_data["bgm_file"]))
		_spawn_popup(Vector2(LayoutConfig.DOOR_POS.x, LayoutConfig.FOYER_Y - 36.0), "%s!" % str(vip_data["tag"]), Color(str(vip_data["accent"])))
		log_emitted.emit(str(vip_data["enter_msg"]))

	var dwell_left: float = (float(persona["dwell_seconds"]) * float(weather["dwell_mult"])) / (1.0 + float(team["table_turnover_bonus"]))
	customers.append({
		"id": cid,
		"persona": persona,
		"persona_id": str(persona["id"]),
		"is_vip": is_vip,
		"vip_data": vip_data,
		"live_viewers": int(vip_data.get("base_viewers", 0)) if is_vip else 0,
		"name": str(vip_data["short_name"]) if is_vip else str(persona["name"]),
		"shirt_color": Color(str(persona["shirt_color"])),
		"hair_color": Color(str(persona.get("hair_color", "#18181b"))),
		"accent_color": Color(str(vip_data.get("accent", "#ffd166"))) if is_vip else Color("#ffd166"),
		"menu": menu,
		"menu_id": mid,
		"menu_icon": mid,
		"is_takeout": is_takeout,
		"pos": Vector2(door_lane_x, LayoutConfig.DOOR_POS.y),
		"facing": -1,
		"walk_speed": 214.0 + float(cid % 5) * 8.0,
		"walk_ph": 0.0,
		"queue_slot": qslot,
		"target_queue_x": queue_x,
		"waypoints": enter_wps,
		"state": "entering", # entering | queue | waiting_takeout | walking_table | seated | leaving | gone
		"prep_total": prep,
		"prep_left": prep,
		"max_patience": max_pat,
		"patience": max_pat,
		"dwell_left": dwell_left,
		"table_idx": -1,
		"emote": "",
		"chatter": "",
		"chatter_timer": 0.0,
	})

func _find_free_table(max_tables: int) -> int:
	var cap: int = mini(max_tables, table_slots.size())
	for i in range(cap):
		if int(table_slots[i]["occupant_id"]) == -1:
			return i
	return -1

func _update_customers(dt: float) -> void:
	var max_tables: int = GameState.get_table_capacity()
	var furn_eff: Dictionary = GameState.get_furniture_effects()
	var boost_mult: float = float(BalanceConfig.OPS_BOOST_BALANCE["prep_speed_multiplier"]) if boost_active_left > 0.0 else 1.0
	var wid: String = str(GameState.get_day_config().get("weather", "normal"))

	for c in customers:
		var st: String = str(c["state"])
		if st == "gone":
			continue

		if st == "entering" or st == "walking_table" or st == "leaving":
			var wps: Array = c.get("waypoints", [])
			if wps.is_empty():
				if st == "entering":
					c["state"] = "waiting_takeout" if bool(c["is_takeout"]) else "queue"
				elif st == "walking_table":
					c["state"] = "seated"
				elif st == "leaving":
					_mark_customer_gone(c)
				continue
			var wp: Vector2 = wps[0] as Vector2
			var pos: Vector2 = c["pos"] as Vector2
			var delta_v: Vector2 = wp - pos
			var dist: float = delta_v.length()
			var spd: float = float(c.get("walk_speed", 225.0))
			if absf(delta_v.x) > 1.5:
				c["facing"] = 1 if delta_v.x >= 0.0 else -1
			c["walk_ph"] = float(c["walk_ph"]) + dt * 9.0
			if dist <= spd * dt + 2.0:
				c["pos"] = wp
				wps.remove_at(0)
				if wps.is_empty():
					if st == "entering":
						c["state"] = "waiting_takeout" if bool(c["is_takeout"]) else "queue"
					elif st == "walking_table":
						c["state"] = "seated"
					elif st == "leaving":
						_mark_customer_gone(c)
			else:
				c["pos"] = pos + (delta_v / dist) * spd * dt
		elif st == "queue" or st == "waiting_takeout":
			var pos2: Vector2 = c["pos"] as Vector2
			var tqx: float = float(c.get("target_queue_x", pos2.x))
			if absf(pos2.x - tqx) > 1.5:
				var dir_x: float = 1.0 if tqx > pos2.x else -1.0
				c["facing"] = int(dir_x)
				pos2.x += dir_x * minf(absf(tqx - pos2.x), 150.0 * dt)
				c["pos"] = pos2
				c["walk_ph"] = float(c["walk_ph"]) + dt * 8.0

			c["patience"] = float(c["patience"]) - dt
			if float(c["patience"]) <= 0.0:
				var reason_txt: String = "Tidak ada meja!" if (not bool(c["is_takeout"]) and max_tables == 0) else "Kelamaan!"
				fail_customer(c, reason_txt, "angry")
				continue

			if not bool(c["is_takeout"]):
				if _find_free_table(max_tables) == -1:
					continue

			c["prep_left"] = float(c["prep_left"]) - dt * boost_mult
			if float(c["prep_left"]) <= 0.0:
				_serve_customer(c, max_tables)
		elif st == "seated":
			c["dwell_left"] = float(c["dwell_left"]) - dt
			if bool(c["is_vip"]) and int(c.get("live_viewers", 0)) > 0:
				c["live_viewers"] = int(c["live_viewers"]) + int(round(dt * 420.0))
			if str(c.get("chatter", "")).is_empty() and randf() < dt * (0.55 if bool(c["is_vip"]) else 0.28):
				var pool: Array = []
				if bool(c["is_vip"]):
					pool = (c["vip_data"] as Dictionary).get("chatter", [])
				if pool.is_empty():
					pool = PERSONA_CHATTER.get(str(c["persona_id"]), PERSONA_CHATTER["mahasiswa"])
				if not pool.is_empty():
					c["chatter"] = str(pool[randi() % pool.size()])
					c["chatter_timer"] = 3.4 if bool(c["is_vip"]) else 2.6
			if float(c.get("chatter_timer", 0.0)) > 0.0:
				c["chatter_timer"] = float(c["chatter_timer"]) - dt
				if float(c["chatter_timer"]) <= 0.0:
					c["chatter"] = ""
			if float(c["dwell_left"]) <= 0.0:
				var tidx: int = int(c.get("table_idx", -1))
				if tidx >= 0 and tidx < table_slots.size():
					table_slots[tidx]["occupant_id"] = -1
					var ac_bonus: float = (1.0 + float(furn_eff["hot_tip_bonus"])) if (bool(furn_eff["has_ac"]) and wid == "hot") else 1.0
					var tip_coin: int = int(round((1500.0 + randf() * 2500.0) * ac_bonus))
					if randf() < 0.55:
						table_coins[tidx] = int(table_coins[tidx]) + tip_coin
				_set_exit_path(c)

	if customers.size() > 65:
		var kept: Array = []
		for c in customers:
			if str(c["state"]) != "gone":
				kept.append(c)
		customers = kept

func _mark_customer_gone(c: Dictionary) -> void:
	c["state"] = "gone"
	if bool(c.get("is_vip", false)) and int(c["id"]) == active_streamer_id:
		active_vip = {}
		active_streamer_id = -1
		SoundFX.stop_bgm()

func _serve_customer(c: Dictionary, max_tables: int) -> void:
	var ledger: Dictionary = GameState.daily_ledger
	var menu: Dictionary = c["menu"]
	var mid: String = str(c["menu_id"])
	var is_to: bool = bool(c["is_takeout"])

	if not has_stock_for_menu(menu, is_to):
		var ms0: Dictionary = ledger.get("menu_stats", {})
		if ms0.has(mid):
			ms0[mid]["lost_stock"] = int(ms0[mid].get("lost_stock", 0)) + 1
		fail_customer(c, "Stok Habis!", "stock")
		return

	var free_table: int = -1
	if not is_to:
		free_table = _find_free_table(max_tables)
		if free_table == -1:
			return

	consume_stock_for_menu(menu, is_to)
	var hh: Dictionary = GameState.get_happy_hour_policy()
	var is_hh: bool = sim_minutes >= 15.0 * 60.0 and float(hh.get("afternoon_price_mult", 1.0)) < 1.0
	var raw_price: int = int(GameState.menu_prices.get(mid, int(menu.get("base_price", 18000))))
	var price: int = int(round((float(raw_price) * float(hh["afternoon_price_mult"])) / 500.0) * 500.0) if is_hh else raw_price
	var hpp: int = GameState.calculate_menu_hpp(mid, is_to)

	var team: Dictionary = GameState.get_team_stats()
	var furn_eff: Dictionary = GameState.get_furniture_effects()
	var bond_fx: Dictionary = GameState.get_bond_effects()
	var wid: String = str(GameState.get_day_config().get("weather", "normal"))

	var tip: int = 0
	if float(c["patience"]) / maxf(0.1, float(c["max_patience"])) > 0.42:
		var s_tier: Dictionary = GameData.get_supplier_tier(GameState.supplier_tier)
		var sop: Dictionary = GameState.get_portion_sop()
		var chan: Dictionary = GameState.get_channel_focus()
		var p_dict: Dictionary = c["persona"]
		var tip_mult: float = (
			float(p_dict.get("tip_factor", 0.08))
			+ maxf(0.0, float(team["quality_bonus"])) * 0.005
			+ float(team["tip_bonus_rate"])
			+ (float(bond_fx["engkong_tip_bonus"]) if str(c["persona_id"]) == "engkong" else float(bond_fx["general_tip_bonus"]))
			+ float(s_tier.get("tip_mod", 0.0))
			+ float(sop.get("tip_mod", 0.0))
			+ (float(chan.get("dine_bonus", 0.0)) if not is_to else 0.0)
		)
		if not is_to and bool(furn_eff["has_ac"]) and wid == "hot":
			tip_mult += float(furn_eff["hot_tip_bonus"])
		if bool(GameState.day_modifiers.get("bpom_bonus", false)):
			tip_mult += 0.15
		if tip_mult > 0.0 and randf() < 0.38:
			tip = int(round((float(price) * tip_mult) / 500.0) * 500.0)

	var cpos: Vector2 = c["pos"] as Vector2
	combo_count += 1
	if combo_count > max_combo:
		max_combo = combo_count
	if combo_count >= 3:
		tip += mini(3500, combo_count * 400)
		SoundFX.combo(combo_count)
		trigger_sparkle_burst(cpos + Vector2(0, -28), false)
	else:
		SoundFX.coin(maxi(0, combo_count - 1))

	if combo_count == 5:
		trigger_anime_cutin("awen", "COMBO x5!!", "SHOKUGEKI KOPI FEVER!", Color("#ffd166"), Color("#14532d"), Color("#064e3b"))
	elif combo_count == 10:
		trigger_anime_cutin("kaksiti", "GOD BARISTA!!", "COMBO x10 TANPA CELAH!", Color("#ffe066"), Color("#991b1b"), Color("#4c0519"))

	if bool(c.get("is_vip", false)):
		var vd: Dictionary = c["vip_data"]
		var vip_bonus: int = int(vd.get("cash_bonus", 120000))
		var p_bonus: int = int(vd.get("percaya_bonus", 1))
		var d_bonus: int = int(vd.get("data_bonus", 0))
		GameState.record_cash_transaction("vip_bonus", vip_bonus, "Bonus VIP Live: %s" % str(vd.get("short_name", "VIP")))
		GameState.percaya += p_bonus
		if d_bonus != 0:
			GameState.data_score += d_bonus
		viral_minutes_left = maxf(viral_minutes_left, float(vd.get("viral_minutes", 120)))
		viral_streamer_label = "%s RAID!" % str(vd.get("short_name", "VIP"))
		c["live_viewers"] = int(c.get("live_viewers", 0)) + 12500
		spawn_confetti(cpos + Vector2(0, -30), 38)
		trigger_anime_cutin(
			str(vd.get("id", "awen")),
			str(vd.get("cut_in_title", "REVIEW VIRAL!!")),
			PixelAtlas.strip_emojis(str(vd.get("cut_in_sub", "+%s & +%d PERCAYA!" % [GameState.format_rp(vip_bonus), p_bonus]))),
			Color(str(vd.get("accent", "#ffe066"))),
			Color(str(vd.get("bg_start", "#b45309"))),
			Color(str(vd.get("bg_end", "#451a03")))
		)
		SoundFX.play_success()
		var extra_tag: String = (" & +%d DATA" % d_bonus) if d_bonus > 0 else ""
		_spawn_popup(cpos + Vector2(0, -62), "[LIVE] %s! +%s & +%d PERCAYA%s!" % [str(vd.get("short_name", "VIP")), GameState.format_rp(vip_bonus), p_bonus, extra_tag], Color(str(vd.get("accent", "#ffd166"))))
		log_emitted.emit(PixelAtlas.strip_emojis(str(vd.get("win_log", "Vlogger Kuliner VIP mengunggah review 5 bintang!"))))
		GameState.unlock_achievement("viral_vip")

	GameState.record_cash_transaction("revenue", price, "Penjualan: %s" % str(menu.get("name", mid)))
	if tip > 0:
		GameState.record_cash_transaction("tips", tip, "Tips & Combo: %s" % str(menu.get("name", mid)))

	ledger["cogs"] = int(ledger.get("cogs", 0)) + hpp
	ledger["served_count"] = int(ledger.get("served_count", 0)) + 1
	if is_to:
		ledger["take_out_count"] = int(ledger.get("take_out_count", 0)) + 1
	else:
		ledger["dine_in_count"] = int(ledger.get("dine_in_count", 0)) + 1

	var ms: Dictionary = ledger.get("menu_stats", {})
	if ms.has(mid):
		ms[mid]["sold"] = int(ms[mid]["sold"]) + 1
		if is_to: ms[mid]["take_out_sold"] = int(ms[mid].get("take_out_sold", 0)) + 1
		else: ms[mid]["dine_in_sold"] = int(ms[mid].get("dine_in_sold", 0)) + 1
		ms[mid]["revenue"] = int(ms[mid]["revenue"]) + price
		ms[mid]["cogs"] = int(ms[mid]["cogs"]) + hpp

	GameState.unlock_achievement("first_brew")
	if combo_count >= 8:
		GameState.unlock_achievement("combo_king")

	var srv_cnt: int = int(ledger["served_count"])
	if srv_cnt == 1:
		log_emitted.emit("Pesanan pertama tersaji: %s untuk %s (+%s)." % [str(menu["name"]), str(c["name"]), GameState.format_rp(price)])
	elif srv_cnt % 5 == 0:
		log_emitted.emit("%d porsi tersaji! Omzet berjalan %s (Combo x%d)." % [srv_cnt, GameState.format_rp(int(ledger["revenue"]) + int(ledger["tips"])), combo_count])

	var combo_tag: String = (" COMBO x%d" % combo_count) if combo_count >= 3 else ""
	_spawn_popup(cpos + Vector2(0, -36), "+%s%s%s" % [GameState.format_rp(price), " (+tip)" if tip > 0 else "", combo_tag], Color("#7be3b3"))

	if is_to:
		c["emote"] = "heart"
		_set_exit_path(c)
	else:
		c["queue_slot"] = -1
		c["table_idx"] = free_table
		table_slots[free_table]["occupant_id"] = int(c["id"])
		var chair_pos: Vector2 = table_slots[free_table]["chair_pos"] as Vector2
		c["state"] = "walking_table"
		c["waypoints"] = find_floor_path(cpos, chair_pos)
		_advance_queue_line()

	assign_staff_delivery(c, free_table)
	GameState.compute_satisfaction_index(ledger)

func fail_customer(c: Dictionary, popup_text: String, reason: String) -> void:
	var ledger: Dictionary = GameState.daily_ledger
	combo_count = 0
	if reason == "angry":
		ledger["angry_count"] = int(ledger.get("angry_count", 0)) + 1
	else:
		ledger["lost_count"] = int(ledger.get("lost_count", 0)) + 1
	c["emote"] = "warning" if reason == "stock" else "anger"
	_set_exit_path(c)
	var cpos: Vector2 = c["pos"] as Vector2
	if bool(c.get("is_vip", false)):
		var vd: Dictionary = c["vip_data"]
		GameState.percaya -= 1
		_spawn_popup(cpos + Vector2(0, -54), "KENA KLIP LIVE %s! -1 PERCAYA" % str(vd.get("short_name", "VIP")), Color("#ff5c7c"))
		log_emitted.emit(PixelAtlas.strip_emojis(str(vd.get("fail_log", "VIP pergi kecewa!"))))
	else:
		_spawn_popup(cpos + Vector2(0, -36), popup_text, Color("#ff8585"))
		var menu_name: String = str((c.get("menu", {}) as Dictionary).get("name", "menu"))
		log_emitted.emit("%s pergi kecewa (%s)." % [str(c.get("name", "Tamu")), ("bahan %s habis" % menu_name) if reason == "stock" else "meja penuh / antre lama"])
	SoundFX.play_error()
	GameState.compute_satisfaction_index(ledger)

func _collect_all_remaining_coins() -> void:
	for i in range(table_coins.size()):
		var amt: int = int(table_coins[i])
		if amt > 0:
			table_coins[i] = 0
			GameState.record_cash_transaction("tips", amt, "Tips Koin Meja (Tutup Kedai)")

func _spawn_popup(pos: Vector2, text: String, col: Color) -> void:
	var py: float = pos.y
	for p in popups:
		var pp: Vector2 = p["pos"] as Vector2
		if absf(pp.x - pos.x) < 42.0 and absf(pp.y - py) < 20.0:
			py -= 18.0
	popups.append({"pos": Vector2(pos.x, py), "text": text, "color": col, "life": 1.35})

func _update_popups(dt: float) -> void:
	for i in range(popups.size() - 1, -1, -1):
		var p: Dictionary = popups[i]
		p["life"] = float(p["life"]) - dt
		p["pos"] = (p["pos"] as Vector2) + Vector2(0, -28.0 * dt)
		if float(p["life"]) <= 0.0:
			popups.remove_at(i)

func _emit_stats() -> void:
	var binfo: Dictionary = get_barista_boost_status()
	binfo["combo"] = combo_count
	binfo["viral"] = viral_minutes_left > 0.0
	binfo["viral_label"] = viral_streamer_label
	binfo["occupied_tables"] = get_occupied_table_count()
	binfo["max_tables"] = GameState.get_table_capacity()
	stats_updated.emit("%02d:%02d" % [int(sim_minutes) / 60, int(sim_minutes) % 60], sim_minutes < close_minutes, binfo)

# ==============================================================================
# COUNTER LAYERING METADATA (PAK HOK & AWEN ANTI-SINK PARITY)
# ==============================================================================

func get_counter_layer_layout() -> Dictionary:
	# Full-body chibi sprite (~60px tall at scale 1.06 behind counter) anchored so head & torso
	# sit proudly above the wooden/marble counter lips (y=198..200) without ever sinking!
	var awen_y: float = float(LayoutConfig.AWEN_POS["y"])
	var pakhok_y: float = float(LayoutConfig.PAKHOK_POS["y"]) - 4.0
	return {
		"awen_pos": Vector2(float(LayoutConfig.AWEN_POS["x"]), awen_y),
		"awen_head_top_y": awen_y - 62.0,
		"pakhok_pos": Vector2(float(LayoutConfig.PAKHOK_POS["x"]), pakhok_y),
		"pakhok_head_top_y": pakhok_y - 60.0,
		"left_counter_lip_y": 200.0,
		"right_counter_lip_y": 198.0,
		"left_slices": [Rect2(62, 200, 116, 59), Rect2(178, 160, 136, 99)],
		"right_slices": [Rect2(782, 198, 104, 62), Rect2(886, 174, 58, 86)],
	}

# ==============================================================================
# WORLD SCENE PASS (960x580 LOGICAL, LIT BY CanvasModulate + PointLight2D)
# ==============================================================================

func _draw_world_scene() -> void:
	var c: Node2D = _world_scene_canvas
	if c == null:
		return
	var light: Dictionary = _last_light_state if not _last_light_state.is_empty() else get_lighting_state()
	var furn_eff: Dictionary = GameState.get_furniture_effects()
	var bg_tex: Texture2D = GameData.get_texture_cached("res://assets/art/bg_kopitiam_interior.webp")

	# 1. 32-Bit Peranakan Kopitiam Interior Backdrop
	if bg_tex != null:
		c.draw_texture_rect(bg_tex, Rect2(0.0, 0.0, LOGICAL_W, LOGICAL_H), false, Color.WHITE)
	else:
		c.draw_rect(Rect2(0.0, 0.0, LOGICAL_W, LOGICAL_H), Color("#241712"))

	# 2. Installed Wall/Kitchen/Pantry Equipment using baked PixelAtlas textures (exact kopitiamCanvas.js spots)
	_draw_world_installed_upgrades(c, furn_eff)

	# 3. Counter Staff BEHIND Left & Right Counters -> Re-Stamp 4 Exact Counter Slices!
	var awen_busy: bool = awen_state != "idle"
	var boost_sprint: bool = boost_active_left > 0.0
	var awen_shift_x: float = round(sin(elapsed_anim * (5.5 if boost_sprint else 3.2)) * 5.0) if awen_busy else 0.0
	var awen_walk: float = elapsed_anim * (6.5 if boost_sprint else 4.2) if awen_busy else 0.0
	var awen_pos: Vector2 = Vector2(float(LayoutConfig.AWEN_POS["x"]) + awen_shift_x, float(LayoutConfig.AWEN_POS["y"]))

	# 3a. Left Counter Staff (Awen + left-zone employees)
	_draw_chibi_character(c, awen_pos, {
		"shirt": Color("#2E7D63"),
		"hair": Color("#2A1A14"),
		"apron": true,
		"apron_color": Color("#7A4A28"),
		"glasses": true,
		"carrying_cup": awen_busy,
		"sprint": boost_sprint and awen_busy,
		"walk_phase": awen_walk,
		"scale": 1.04,
		"draw_shadow": false,
	})
	for actor in staff_actors:
		if str(actor["zone"]) != "left":
			continue
		var emp_l: Dictionary = actor["emp"]
		var eid_l: String = str(emp_l.get("id", ""))
		_draw_chibi_character(c, Vector2(float(actor["x"]), float(actor["y"])), {
			"shirt": Color("#F4E7CB") if eid_l == "kaksiti" else Color(str(emp_l.get("shirt_color", "#E6A938"))),
			"hair": Color(str(emp_l.get("hair_color", "#2A1A14"))),
			"apron": true,
			"apron_color": Color("#D9A441") if eid_l == "kaksiti" else Color("#6B3F28"),
			"hijab": Color("#2E7D63") if eid_l == "kaksiti" else Color(0, 0, 0, 0),
			"carrying_cup": bool(actor["carrying_cup"]),
			"sprint": boost_sprint and str(actor["state"]) != "idle",
			"walk_phase": float(actor["walk_phase"]),
			"scale": 1.02,
			"draw_shadow": false,
		})

	# RE-STAMP Left Marble Counter Front & Pastry Case IN FRONT of Left Counter Staff
	if bg_tex != null:
		_stamp_bg_slice_logical(c, bg_tex, 62.0, 200.0, 116.0, 59.0)
		_stamp_bg_slice_logical(c, bg_tex, 178.0, 160.0, 136.0, 99.0)

	# 3b. Right Counter Staff (Pak Hok + right-zone employees) — elevated y-4 so Pak Hok NEVER sinks!
	var pakhok_pos: Vector2 = Vector2(float(LayoutConfig.PAKHOK_POS["x"]), float(LayoutConfig.PAKHOK_POS["y"]) - 4.0)
	_draw_chibi_character(c, pakhok_pos, {
		"shirt": Color("#F4E7CB"),
		"hair": Color("#D8DEE3"),
		"apron": true,
		"apron_color": Color("#8C5128"),
		"glasses": true,
		"mustache": true,
		"persona_id": "pakhok",
		"walk_phase": 0.0,
		"scale": 1.04,
		"draw_shadow": false,
	})
	for actor in staff_actors:
		if str(actor["zone"]) != "right":
			continue
		var emp_r: Dictionary = actor["emp"]
		_draw_chibi_character(c, Vector2(float(actor["x"]), float(actor["y"]) - 4.0), {
			"shirt": Color(str(emp_r.get("shirt_color", "#E6A938"))),
			"hair": Color(str(emp_r.get("hair_color", "#2A1A14"))),
			"apron": true,
			"apron_color": Color("#6B3F28"),
			"carrying_cup": bool(actor["carrying_cup"]),
			"sprint": boost_sprint and str(actor["state"]) != "idle",
			"walk_phase": float(actor["walk_phase"]),
			"scale": 1.02,
			"draw_shadow": false,
		})

	# RE-STAMP Right Wooden Cashier Counter, Glass Jars & Cash Register IN FRONT of Right Counter Staff
	if bg_tex != null:
		_stamp_bg_slice_logical(c, bg_tex, 782.0, 198.0, 104.0, 62.0)
		_stamp_bg_slice_logical(c, bg_tex, 886.0, 174.0, 58.0, 86.0)

	# 4. Y-Depth Sorted Draw List (Furniture + Mochi + Floor Staff + Customers!)
	var draw_list: Array = []
	var max_active_tables: int = GameState.get_table_capacity()
	var slot_counter: int = 0
	for pf in GameState.placed_furniture:
		if int(pf["col"]) >= LayoutConfig.FLOOR_GRID_COLS or int(pf["row"]) >= LayoutConfig.FLOOR_GRID_ROWS:
			continue
		var ctr: Vector2 = LayoutConfig.grid_to_canvas_center(int(pf["col"]), int(pf["row"]))
		var fid: String = str(pf.get("item_id", ""))
		var slot_a: int = -1
		var slot_b: int = -1
		if fid == "meja_marmer" or fid == "sofa_vintage" or fid == "meja_bar_jendela":
			slot_a = slot_counter
			slot_counter += 1
		elif fid == "meja_komunal":
			slot_a = slot_counter
			slot_b = slot_counter + 1
			slot_counter += 2
		var furn_sort_y: float = ctr.y + (3.0 if fid == "sofa_vintage" else 7.0)
		draw_list.append({
			"y": furn_sort_y,
			"kind": "furn",
			"data": pf,
			"pos": ctr,
			"slot_a": slot_a,
			"slot_b": slot_b,
		})

	draw_list.append({"y": LayoutConfig.CAT_POS.y, "kind": "mochi", "pos": LayoutConfig.CAT_POS})

	for actor in staff_actors:
		if str(actor["zone"]) == "floor":
			draw_list.append({"y": float(actor["y"]), "kind": "staff", "data": actor})

	for cust in customers:
		if str(cust["state"]) != "gone":
			draw_list.append({"y": (cust["pos"] as Vector2).y, "kind": "cust", "data": cust, "pos": cust["pos"]})

	draw_list.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		return float(a["y"]) < float(b["y"])
	)

	for item in draw_list:
		match str(item["kind"]):
			"furn":
				_draw_world_furniture(
					c,
					item["data"] as Dictionary,
					item["pos"] as Vector2,
					int(item["slot_a"]),
					int(item["slot_b"]),
					max_active_tables,
					light
				)
			"mochi":
				_draw_world_mochi(c, LayoutConfig.CAT_POS)
			"staff":
				_draw_world_floor_staff(c, item["data"] as Dictionary)
			"cust":
				_draw_world_customer(c, item["data"] as Dictionary)

	# 5. RE-STAMP Front Wooden Partition, Open Door Leaves & Potted Plants (doorway gap x=442..518 stays open!)
	if bg_tex != null:
		_stamp_bg_slice_logical(c, bg_tex, 0.0, 413.0, 442.0, 128.0)
		_stamp_bg_slice_logical(c, bg_tex, 518.0, 413.0, LOGICAL_W - 518.0, 128.0)
		_stamp_bg_slice_logical(c, bg_tex, 438.0, 413.0, 84.0, 17.0)

	# 6. Sidewalk Jukir Character (when penalty active) + Wet Sidewalk Puddle Ripples during rain
	if bool(GameState.day_modifiers.get("jukir_penalty", false)):
		var jx: float = round(635.0 + sin(elapsed_anim * 2.0) * 28.0)
		_draw_chibi_character(c, Vector2(jx, 558.0), {
			"shirt": Color("#E06D2B"),
			"hair": Color("#2A1A14"),
			"persona_id": "jukir_vest",
			"profile": true,
			"walk_phase": elapsed_anim * 4.0,
			"scale": 0.90,
		})

	if bool(light.get("is_rain", false)) and mode_type != "editor":
		for i in range(6):
			var rp: float = fposmod(elapsed_anim * 1.4 + float(i) * 0.37, 1.0)
			var rx: float = 110.0 + float(i) * 145.0
			var ry: float = 548.0 + float(i % 2) * 16.0
			_draw_ellipse_ring(c, Vector2(rx, ry), maxf(2.0, rp * 16.0), maxf(1.0, rp * 4.5), Color(0.60, 0.80, 0.96, (1.0 - rp) * 0.58), 1.4)

	# 7. Celebration Confetti inside world space
	for cf in confetti:
		var lf: float = clampf(float(cf["life"]), 0.0, 1.0)
		var col: Color = cf["col"] as Color
		c.draw_rect(Rect2(float(cf["x"]) - 3.0, float(cf["y"]) - 2.0, 6.0, 4.0), Color(col.r, col.g, col.b, lf))

func _draw_world_installed_upgrades(c: Node2D, furn_eff: Dictionary) -> void:
	# 1. Wall-mounted AC Split 2PK (with gentle breeze waves)
	if bool(furn_eff.get("has_ac", false)):
		c.draw_rect(Rect2(622, 32, 92, 26), Color(0.06, 0.09, 0.16, 0.34))
		c.draw_rect(Rect2(620, 26, 92, 26), Color("#E2E8F0"))
		c.draw_rect(Rect2(620, 26, 92, 10), Color("#FFFFFF"))
		c.draw_rect(Rect2(620, 26, 92, 26), CHIBI_OUTLINE, false, 1.8)
		c.draw_rect(Rect2(628, 43, 76, 5), Color("#1E293B"))
		var wave: float = fposmod(elapsed_anim * 18.0, 14.0)
		var wa: float = clampf(0.55 - wave / 28.0, 0.05, 0.55)
		for bx in [640.0, 666.0, 692.0]:
			c.draw_line(Vector2(bx, 54.0 + wave), Vector2(bx - 3.0, 60.0 + wave), Color(0.50, 0.84, 0.99, wa), 1.6)
			c.draw_line(Vector2(bx - 3.0, 60.0 + wave), Vector2(bx, 66.0 + wave), Color(0.50, 0.84, 0.99, wa), 1.6)

	# 2. Wall-mounted WiFi & Charging Station
	if bool(furn_eff.get("has_wifi", false)):
		c.draw_rect(Rect2(330, 127, 46, 23), Color("#1E293B"))
		c.draw_rect(Rect2(330, 127, 46, 23), Color("#38BDF8"), false, 1.6)
		var blink: bool = sin(elapsed_anim * 5.0) > 0.0
		c.draw_circle(Vector2(340, 138), 3.0, Color("#4ADE80") if blink else Color("#15803D"))

	# 3..9. Baked PixelAtlas equipment sprites mounted at exact kopitiamCanvas.js kitchen/counter/wall slots
	var auto_slots: Array = [
		["has_toaster", "toaster_auto", Rect2(54, 146, 44, 40)],
		["has_freezer", "kulkas_freezer", Rect2(694, 136, 54, 52)],
		["has_ojol_booth", "booth_ojol", Rect2(270, 174, 48, 44)],
		["has_roaster", "mesin_roaster", Rect2(198, 128, 44, 40)],
		["has_pos_qris", "sistem_pos_qris", Rect2(766, 178, 44, 40)],
		["has_cctv", "cctv_keamanan", Rect2(260, 22, 46, 42)],
	]
	for spec in auto_slots:
		if bool(furn_eff.get(str(spec[0]), false)):
			var tex: Texture2D = PixelAtlas.get_furniture_texture(str(spec[1]))
			if tex != null:
				c.draw_texture_rect(tex, spec[2] as Rect2, false)

func _draw_world_furniture(c: Node2D, pf: Dictionary, lpos: Vector2, slot_a: int, slot_b: int, max_active_tables: int, light: Dictionary) -> void:
	var iid: String = str(pf.get("item_id", ""))
	var x: float = round(lpos.x)
	var y: float = round(lpos.y)
	var sx_off: float = float(light.get("shadow_offset_x", 0.0))
	var shadow_col: Color = Color(0.09, 0.13, 0.22, 0.40) if bool(light.get("is_rain", false)) else Color(0.165, 0.102, 0.078, 0.34)
	var ftex: Texture2D = PixelAtlas.get_furniture_texture(iid)

	var draw_w: float = 52.0
	var draw_h: float = 44.0
	var off_y: float = -22.0
	var sh_rx: float = 20.0
	var sh_ry: float = 7.0
	match iid:
		"meja_marmer":
			draw_w = 72.0; draw_h = 42.0; off_y = -21.0; sh_rx = 28.0; sh_ry = 9.0
		"sofa_vintage", "meja_bar_jendela":
			draw_w = 76.0; draw_h = 42.0; off_y = -21.0; sh_rx = 31.0; sh_ry = 9.0
		"meja_komunal":
			draw_w = 84.0; draw_h = 42.0; off_y = -21.0; sh_rx = 34.0; sh_ry = 10.0
		"lampion_peranakan":
			draw_w = 48.0; draw_h = 44.0; off_y = -23.0; sh_rx = 16.0; sh_ry = 6.0

	_draw_ellipse_filled(c, Vector2(x + sx_off, y + 13.0), sh_rx, sh_ry, shadow_col)

	if ftex != null:
		c.draw_texture_rect(ftex, Rect2(x - draw_w * 0.5, y + off_y, draw_w, draw_h), false)
	else:
		c.draw_rect(Rect2(x - 24, y - 14, 48, 26), Color("#7A4A28"))
		c.draw_rect(Rect2(x - 24, y - 14, 48, 26), CHIBI_OUTLINE, false, 2.0)

	# Cups on occupied tables + Sengketa tape + Table tip coins
	if slot_a >= 0:
		var occ_a: bool = slot_a < table_slots.size() and int(table_slots[slot_a].get("occupant_id", -1)) != -1
		if iid == "meja_komunal":
			var occ_b: bool = slot_b >= 0 and slot_b < table_slots.size() and int(table_slots[slot_b].get("occupant_id", -1)) != -1
			if occ_a:
				_draw_cup_on_table(c, Vector2(x - 15.0, y - 4.0))
			if occ_b:
				_draw_cup_on_table(c, Vector2(x + 15.0, y - 4.0))
		elif occ_a:
			_draw_cup_on_table(c, Vector2(x, y + (8.0 if iid == "sofa_vintage" else -5.0)))

		if slot_a >= max_active_tables:
			c.draw_line(Vector2(x - 28, y - 12), Vector2(x + 28, y + 12), Color("#FFD166"), 4.0)
			c.draw_line(Vector2(x - 28, y + 12), Vector2(x + 28, y - 12), Color("#C93B3B"), 2.5)

		var coin_amt: int = int(table_coins[slot_a]) if slot_a < table_coins.size() else 0
		if slot_b >= 0 and slot_b < table_coins.size():
			coin_amt += int(table_coins[slot_b])
		if coin_amt > 0:
			var bob: float = round(sin(elapsed_anim * 6.5 + float(slot_a)) * 3.0)
			var ctex: Texture2D = PixelAtlas.get_icon("coin")
			_draw_ellipse_filled(c, Vector2(x, y - 6.0), 8.0, 3.0, Color(0.16, 0.10, 0.08, 0.32))
			if ctex != null:
				c.draw_texture_rect(ctex, Rect2(x - 9.0, y - 28.0 + bob, 18.0, 18.0), false)

func _draw_cup_on_table(c: Node2D, pos: Vector2) -> void:
	var cx: float = round(pos.x)
	var cy: float = round(pos.y)
	c.draw_rect(Rect2(cx - 6, cy + 1, 12, 4), CHIBI_OUTLINE)
	c.draw_rect(Rect2(cx - 5, cy + 2, 10, 2), Color("#F4E7CB"))
	c.draw_rect(Rect2(cx - 5, cy - 5, 10, 7), CHIBI_OUTLINE)
	c.draw_rect(Rect2(cx - 4, cy - 4, 8, 5), Color("#FFF8E8"))
	c.draw_rect(Rect2(cx - 4, cy - 2, 8, 2), Color("#2E7D63"))
	c.draw_rect(Rect2(cx - 3, cy - 4, 6, 2), Color("#5C3A21"))
	var sp: float = fposmod(elapsed_anim * 0.8 + cx * 0.03, 1.0)
	c.draw_rect(Rect2(cx - 1.0 + round(sin(elapsed_anim * 4.0 + cx) * 2.0), round(cy - 8.0 - sp * 10.0), 2.0, 3.0), Color(1.0, 0.97, 0.91, (1.0 - sp) * 0.65))

func _draw_world_mochi(c: Node2D, lpos: Vector2) -> void:
	var x: float = round(lpos.x)
	var y: float = round(lpos.y)
	var breath: float = sin(elapsed_anim * 2.6) * 0.9
	var tail_x: float = sin(elapsed_anim * 5.0) * 5.0
	# Soft contact shadow
	_draw_ellipse_filled(c, Vector2(x, y + 6.0), 15.0, 6.0, Color(0.165, 0.102, 0.078, 0.34))
	# Tail with dark outline
	c.draw_line(Vector2(x + 9, y + 2), Vector2(x + 17 + tail_x, y - 5), CHIBI_OUTLINE, 5.0)
	c.draw_line(Vector2(x + 9, y + 2), Vector2(x + 17 + tail_x, y - 5), Color("#E76F51"), 3.0)
	# Curled calico tabby body (outlined #2A1A14)
	_draw_ellipse_filled(c, Vector2(x, y + 1.0 - breath * 0.4), 14.0, 9.0 + breath * 0.4, CHIBI_OUTLINE)
	_draw_ellipse_filled(c, Vector2(x, y + 1.0 - breath * 0.4), 12.2, 7.2 + breath * 0.4, Color("#E89643"))
	_draw_ellipse_filled(c, Vector2(x - 4.0, y + 2.0), 6.0, 4.2, Color("#FFF5E4"))
	_draw_ellipse_filled(c, Vector2(x + 5.0, y - 1.0), 4.5, 3.0, Color("#5C3A21"))
	# Cute head + ears
	c.draw_circle(Vector2(x - 8, y - 3), 7.8, CHIBI_OUTLINE)
	c.draw_circle(Vector2(x - 8, y - 3), 6.3, Color("#F0A654"))
	var ear_l: PackedVector2Array = PackedVector2Array([Vector2(x - 14, y - 7), Vector2(x - 12, y - 14), Vector2(x - 8, y - 8)])
	var ear_r: PackedVector2Array = PackedVector2Array([Vector2(x - 7, y - 8), Vector2(x - 3, y - 14), Vector2(x - 1, y - 6)])
	c.draw_colored_polygon(ear_l, CHIBI_OUTLINE)
	c.draw_colored_polygon(ear_r, CHIBI_OUTLINE)
	var ear_li: PackedVector2Array = PackedVector2Array([Vector2(x - 13, y - 7), Vector2(x - 11.5, y - 12), Vector2(x - 9, y - 8)])
	var ear_ri: PackedVector2Array = PackedVector2Array([Vector2(x - 6, y - 8), Vector2(x - 3.5, y - 12), Vector2(x - 2, y - 7)])
	c.draw_colored_polygon(ear_li, Color("#F0A654"))
	c.draw_colored_polygon(ear_ri, Color("#F0A654"))
	# Closed happy eyes
	c.draw_arc(Vector2(x - 10.2, y - 3.0), 1.8, 0.1 * PI, 0.9 * PI, 6, CHIBI_OUTLINE, 1.4)
	c.draw_arc(Vector2(x - 5.6, y - 3.0), 1.8, 0.1 * PI, 0.9 * PI, 6, CHIBI_OUTLINE, 1.4)
	# Floating heart icons when petted
	if mochi_happy_timer > 0.0:
		var htex: Texture2D = PixelAtlas.get_icon("heart")
		if htex != null:
			var rise: float = (1.6 - mochi_happy_timer) * 14.0
			c.draw_texture_rect(htex, Rect2(x - 15.0, y - 26.0 - rise, 12.0, 12.0), false)
			c.draw_texture_rect(htex, Rect2(x + 3.0, y - 22.0 - rise * 0.8, 10.0, 10.0), false)

func _draw_world_floor_staff(c: Node2D, actor: Dictionary) -> void:
	var emp: Dictionary = actor["emp"]
	var eid: String = str(emp.get("id", ""))
	var boost_sprint: bool = boost_active_left > 0.0 and str(actor["state"]) != "idle"
	var pos: Vector2 = Vector2(float(actor["x"]), float(actor["y"]))
	_draw_chibi_character(c, pos, {
		"shirt": Color("#F4E7CB") if eid == "kaksiti" else Color(str(emp.get("shirt_color", "#E6A938"))),
		"hair": Color(str(emp.get("hair_color", "#2A1A14"))),
		"apron": true,
		"apron_color": Color("#D9A441") if eid == "kaksiti" else Color("#6B3F28"),
		"hijab": Color("#2E7D63") if eid == "kaksiti" else Color(0, 0, 0, 0),
		"carrying_cup": bool(actor.get("carrying_cup", false)),
		"sprint": boost_sprint,
		"walk_phase": float(actor.get("walk_phase", 0.0)),
		"scale": 0.92,
	})
	# Draw tray + menu icon in hand when delivering
	if bool(actor.get("carrying_cup", false)):
		var dir_x: float = 16.0 * float(int(actor.get("facing", 1)))
		var step_f: int = _get_stepped_walk_frame(float(actor.get("walk_phase", 0.0)), false)
		var bob: float = 2.0 if (step_f == 1 or step_f == 3) else 0.0
		c.draw_rect(Rect2(pos.x + dir_x - 9.0, pos.y - 24.0 - bob, 18.0, 4.0), CHIBI_OUTLINE)
		c.draw_rect(Rect2(pos.x + dir_x - 8.0, pos.y - 23.0 - bob, 16.0, 2.0), Color("#A86E3E"))
		var otex: Texture2D = PixelAtlas.get_menu_icon(str(actor.get("order_icon", "kopi_susu_panas")))
		if otex != null:
			c.draw_texture_rect(otex, Rect2(pos.x + dir_x - 8.0, pos.y - 39.0 - bob, 16.0, 16.0), false)

func _draw_world_customer(c: Node2D, cust: Dictionary) -> void:
	var pos: Vector2 = cust["pos"] as Vector2
	var is_vip: bool = bool(cust.get("is_vip", false))
	var is_focused: bool = (int(cust["id"]) == focused_customer_id and boost_active_left > 0.0)
	var st: String = str(cust["state"])
	var is_moving: bool = (st == "entering" or st == "walking_table" or st == "leaving")
	var pid: String = str(cust.get("persona_id", "mahasiswa"))

	if is_focused:
		var pulse: float = 22.0 + sin(elapsed_anim * 9.0) * 2.5
		_draw_ellipse_filled(c, pos + Vector2(0, 3.0), pulse, 8.5, Color(1.0, 0.88, 0.30, 0.28))
		_draw_ellipse_ring(c, pos + Vector2(0, 3.0), pulse, 8.5, Color("#FFE066"), 2.4)

	if is_vip:
		var acc: Color = cust.get("accent_color", Color("#FFD166")) as Color
		var vp: float = 0.28 + absf(sin(elapsed_anim * 5.5)) * 0.16
		_draw_ellipse_filled(c, pos + Vector2(0, 2.0), 24.0, 9.0, Color(acc.r, acc.g, acc.b, vp))

	_draw_chibi_character(c, pos, {
		"shirt": cust["shirt_color"] as Color,
		"hair": cust.get("hair_color", Color("#2A1A14")) as Color,
		"helmet": pid == "ojol",
		"glasses": pid == "engkong" or pid == "vip_deankt" or pid == "vip_luthfi",
		"mustache": pid == "engkong" or pid == "vip_deankt",
		"persona_id": pid,
		"seated": st == "seated",
		"holding_live_cam": is_vip,
		"carrying_cup": st == "walking_table" or (st == "leaving" and bool(cust.get("is_takeout", false)) and str(cust.get("emote", "")) == "heart"),
		"walk_phase": float(cust.get("walk_ph", 0.0)) if is_moving else 0.0,
		"scale": 0.96 if is_vip else 0.90,
	})

# ==============================================================================
# COZY STARDEW-STYLE DETAILED CHIBI SPRITE RENDERER (OUTLINE #2A1A14 + STEPPED WALK)
# ==============================================================================

static func _get_stepped_walk_frame(walk_phase: float, seated: bool = false) -> int:
	if seated or absf(walk_phase) < 0.001:
		return 0
	return posmod(int(floor(absf(walk_phase) * 1.45)), 4)

func _px_box(c: Node2D, origin: Vector2, sc: float, rx: float, ry: float, rw: float, rh: float, fill: Color) -> void:
	c.draw_rect(Rect2(round(origin.x + rx * sc), round(origin.y + ry * sc), maxf(1.0, round(rw * sc)), maxf(1.0, round(rh * sc))), fill)

func _outlined_box(c: Node2D, origin: Vector2, sc: float, rx: float, ry: float, rw: float, rh: float, fill: Color) -> void:
	_px_box(c, origin, sc, rx - 1.0, ry - 1.0, rw + 2.0, rh + 2.0, CHIBI_OUTLINE)
	_px_box(c, origin, sc, rx, ry, rw, rh, fill)

func _draw_chibi_character(c: Node2D, pos: Vector2, opts: Dictionary) -> void:
	var shirt: Color = opts.get("shirt", Color("#4EA8DE")) as Color
	var pants: Color = opts.get("pants", Color("#353A48")) as Color
	var skin: Color = opts.get("skin", Color("#EAB991")) as Color
	var hair: Color = opts.get("hair", Color("#2A1A14")) as Color
	var apron: bool = bool(opts.get("apron", false))
	var apron_col: Color = opts.get("apron_color", Color("#7A4A28")) as Color
	var hijab: Color = opts.get("hijab", Color(0, 0, 0, 0)) as Color
	var has_hijab: bool = hijab.a > 0.05
	var helmet: bool = bool(opts.get("helmet", false))
	var glasses: bool = bool(opts.get("glasses", false))
	var mustache: bool = bool(opts.get("mustache", false))
	var carrying_cup: bool = bool(opts.get("carrying_cup", false))
	var holding_live_cam: bool = bool(opts.get("holding_live_cam", false))
	var pid: String = str(opts.get("persona_id", ""))
	var profile: bool = bool(opts.get("profile", false))
	var sprint: bool = bool(opts.get("sprint", false))
	var seated: bool = bool(opts.get("seated", false))
	var walk_phase: float = float(opts.get("walk_phase", 0.0))
	var sc: float = float(opts.get("scale", 0.92))
	var draw_shadow: bool = bool(opts.get("draw_shadow", true))

	# Discrete 4-frame stepped pixel walk cycle
	var step_frame: int = _get_stepped_walk_frame(walk_phase, seated)
	var step_stride: int = 1 if step_frame == 1 else (-1 if step_frame == 3 else 0)
	var bob: float = 0.0 if seated else ((3.0 if sprint else 2.0) if (step_frame == 1 or step_frame == 3) else 0.0)

	var origin: Vector2 = Vector2(round(pos.x), round(pos.y - bob * sc + (7.0 * sc if seated else 0.0)))

	# 1. Soft Tinted Espresso Ground Contact Shadow
	if draw_shadow and not seated:
		_draw_ellipse_filled(c, Vector2(origin.x, origin.y + (2.0 + bob) * sc), 13.0 * sc, 4.2 * sc, Color(0.165, 0.102, 0.078, 0.36))

	var body_w: float = 16.0
	var half_w: float = 8.0
	var shoe_col: Color = Color("#C93B3B") if pid == "mahasiswa" else Color("#4A2B18")
	var sleeve_col: Color = Color("#1E6B45") if (pid == "ojol" or helmet) else shirt

	# 2. Stepped Pixel Chibi Legs & Shoes
	var hip_y: float = -13.0 if seated else -17.0
	var l_foot_dy: float = 0.0 if seated else (-2.0 if step_stride == 1 else (1.0 if step_stride == -1 else 0.0))
	var r_foot_dy: float = 0.0 if seated else (-2.0 if step_stride == -1 else (1.0 if step_stride == 1 else 0.0))
	var l_foot_dx: float = (float(step_stride) * (4.0 if sprint else 3.0)) if profile else 0.0
	var r_foot_dx: float = (-float(step_stride) * (4.0 if sprint else 3.0)) if profile else 0.0

	if seated:
		_outlined_box(c, origin, sc, -6, hip_y, 5, 9, pants)
		_outlined_box(c, origin, sc, 1, hip_y, 5, 9, pants)
		_outlined_box(c, origin, sc, -6, hip_y + 8, 5, 4, shoe_col)
		_outlined_box(c, origin, sc, 1, hip_y + 8, 5, 4, shoe_col)
	else:
		_outlined_box(c, origin, sc, -6 + l_foot_dx, hip_y + l_foot_dy, 5, 12, pants)
		_outlined_box(c, origin, sc, 1 + r_foot_dx, hip_y + r_foot_dy, 5, 12, pants)
		_px_box(c, origin, sc, -6 + l_foot_dx, hip_y + l_foot_dy, 2, 11, Color(0.165, 0.102, 0.078, 0.22))
		_px_box(c, origin, sc, 1 + r_foot_dx, hip_y + r_foot_dy, 2, 11, Color(0.165, 0.102, 0.078, 0.22))
		_outlined_box(c, origin, sc, -7 + l_foot_dx, -4 + l_foot_dy, 6, 4, shoe_col)
		_outlined_box(c, origin, sc, 1 + r_foot_dx, -4 + r_foot_dy, 6, 4, shoe_col)
		_px_box(c, origin, sc, -6 + l_foot_dx, -1 + l_foot_dy, 5, 1, Color("#E8D5AE"))
		_px_box(c, origin, sc, 1 + r_foot_dx, -1 + r_foot_dy, 5, 1, Color("#E8D5AE"))

	# 3. Torso & Persona-Matched Costumes
	var torso_top: float = hip_y - 17.0
	_outlined_box(c, origin, sc, -half_w, torso_top, body_w, 17, shirt)
	_px_box(c, origin, sc, -half_w, torso_top, 4, 17, Color(0.165, 0.102, 0.078, 0.18))
	_px_box(c, origin, sc, -half_w, hip_y - 3, body_w, 2, Color("#3B2416"))
	_px_box(c, origin, sc, -2, hip_y - 3, 4, 2, Color("#D9A441"))

	if pid == "jukir_vest":
		_px_box(c, origin, sc, -half_w, torso_top, body_w, 15, Color("#E06D2B"))
		_px_box(c, origin, sc, -3, torso_top, 6, 5, Color("#787A68"))
		_px_box(c, origin, sc, -half_w, torso_top + 8, body_w, 2, Color("#E8EEF2"))
		_px_box(c, origin, sc, -half_w, torso_top + 12, body_w, 2, Color("#E8EEF2"))
	elif pid == "pekerja":
		_px_box(c, origin, sc, -3, torso_top, 6, 12, Color("#F4E7CB"))
		_px_box(c, origin, sc, -1, torso_top + 1, 2, 11, Color("#A82626"))
		_px_box(c, origin, sc, -1, torso_top + 7, 2, 1, Color("#D9A441"))
	elif pid == "ojol" or helmet:
		_px_box(c, origin, sc, -half_w, torso_top, body_w, 5, Color("#262432"))
		_px_box(c, origin, sc, -half_w, torso_top + 5, body_w, 2, Color("#52B788"))
		_px_box(c, origin, sc, 0, torso_top + 1, 1, 14, Color("#E8D5AE"))
	elif pid == "mahasiswa":
		_px_box(c, origin, sc, -3, torso_top, 6, 14, Color("#F4E7CB"))
		_px_box(c, origin, sc, -half_w + 1, torso_top + 2, 2, 12, Color("#3B4D63"))
	elif pid == "vip_windah":
		_px_box(c, origin, sc, -half_w, torso_top, body_w, 15, Color("#262834"))
		_px_box(c, origin, sc, -4, torso_top + 4, 8, 3, Color("#E85D5D"))
		_px_box(c, origin, sc, -2, torso_top + 8, 4, 2, Color("#F4E7CB"))
	elif pid == "vip_miawaug":
		_px_box(c, origin, sc, -half_w, torso_top, body_w, 15, Color("#8C2D46"))
		_px_box(c, origin, sc, -3, torso_top + 3, 1, 7, Color("#FAD4A6"))
		_px_box(c, origin, sc, 2, torso_top + 3, 1, 7, Color("#FAD4A6"))
		_px_box(c, origin, sc, -6, torso_top + 1, 3, 4, CHIBI_OUTLINE)
		_px_box(c, origin, sc, 3, torso_top + 1, 3, 4, CHIBI_OUTLINE)
	elif pid == "vip_deankt":
		_px_box(c, origin, sc, -half_w, torso_top, body_w, 15, Color("#2E3A4D"))
		_px_box(c, origin, sc, -3, torso_top, 6, 14, Color("#F4E7CB"))
		_px_box(c, origin, sc, -3, torso_top, 1, 14, Color("#F5B841"))
		_px_box(c, origin, sc, 2, torso_top, 1, 14, Color("#F5B841"))
	elif pid == "vip_luthfi":
		_px_box(c, origin, sc, -half_w, torso_top, body_w, 15, Color("#3B376E"))
		_px_box(c, origin, sc, -3, torso_top, 6, 14, Color("#F4E7CB"))
		_px_box(c, origin, sc, -half_w, torso_top + 12, body_w, 2, Color("#8CB8DE"))
	elif pid == "vip_tara":
		_px_box(c, origin, sc, -half_w, torso_top, body_w, 15, Color("#A83232"))
		_px_box(c, origin, sc, -4, torso_top, 8, 15, Color("#262432"))
		_px_box(c, origin, sc, -4, torso_top + 4, 8, 2, Color("#F5B841"))
	elif pid == "vip_arap":
		_px_box(c, origin, sc, -half_w, torso_top, body_w, 15, Color("#262432"))
		_px_box(c, origin, sc, -half_w, torso_top + 12, body_w, 2, Color("#D94E8A"))
		_px_box(c, origin, sc, -2, torso_top + 3, 4, 6, Color("#D94E8A"))
	else:
		_px_box(c, origin, sc, -3, torso_top, 6, 3, Color("#FFF8E8"))

	# Barista Apron / Pak Hok Waistcoat
	if apron:
		if pid == "pakhok":
			_outlined_box(c, origin, sc, -half_w + 1, torso_top + 1, body_w - 2, 14, apron_col)
			_px_box(c, origin, sc, -2, torso_top + 1, 4, 6, Color("#F4E7CB"))
			_px_box(c, origin, sc, -1, torso_top + 8, 2, 2, Color("#D9A441"))
			_px_box(c, origin, sc, -1, torso_top + 12, 2, 2, Color("#D9A441"))
		else:
			_outlined_box(c, origin, sc, -half_w + 2, torso_top + 4, body_w - 4, 15, apron_col)
			_px_box(c, origin, sc, -4, torso_top, 2, 5, apron_col)
			_px_box(c, origin, sc, 2, torso_top, 2, 5, apron_col)
			_px_box(c, origin, sc, -4, torso_top + 4, 2, 2, Color("#D9A441"))
			_px_box(c, origin, sc, 2, torso_top + 4, 2, 2, Color("#D9A441"))

	# 4. Stepped Chibi Arms
	var l_arm_y: float = torso_top + 2.0 + (-1.0 if step_stride == -1 else (1.0 if step_stride == 1 else 0.0))
	var r_arm_y: float = torso_top + 2.0 + (-1.0 if step_stride == 1 else (1.0 if step_stride == -1 else 0.0))
	_outlined_box(c, origin, sc, -half_w - 4, l_arm_y, 4, 10, sleeve_col)
	_px_box(c, origin, sc, -half_w - 4, l_arm_y + 8, 4, 3, skin)
	_outlined_box(c, origin, sc, half_w, r_arm_y, 4, 10, sleeve_col)
	_px_box(c, origin, sc, half_w, r_arm_y + 8, 4, 3, skin)

	# 5. Expressive Stardew Chibi Head (~20x18px)
	var head_top: float = torso_top - 19.0
	if has_hijab:
		_outlined_box(c, origin, sc, -11, head_top - 1, 22, 21, hijab)
		_outlined_box(c, origin, sc, -9, torso_top - 1, 18, 6, hijab)
		_px_box(c, origin, sc, 2, torso_top + 1, 2, 2, Color("#F5B841"))
	elif not helmet:
		_outlined_box(c, origin, sc, -11, head_top - 1, 22, 16, hair)

	_outlined_box(c, origin, sc, -9, head_top + 3, 18, 15, skin)
	_px_box(c, origin, sc, -9, head_top + 4, 3, 13, Color(0.65, 0.36, 0.21, 0.20))
	_px_box(c, origin, sc, -7, head_top + 12, 2, 1, Color(0.91, 0.47, 0.39, 0.42))
	_px_box(c, origin, sc, 5, head_top + 12, 2, 1, Color(0.91, 0.47, 0.39, 0.42))

	var eye_y: float = head_top + 9.0
	var eye_lx: float = -2.0 if profile else -5.0
	var eye_rx: float = 4.0 if profile else 3.0
	_px_box(c, origin, sc, eye_lx, eye_y, 2, 3, CHIBI_OUTLINE)
	_px_box(c, origin, sc, eye_lx, eye_y, 1, 1, Color("#FFF8E8"))
	_px_box(c, origin, sc, eye_rx, eye_y, 2, 3, CHIBI_OUTLINE)
	_px_box(c, origin, sc, eye_rx, eye_y, 1, 1, Color("#FFF8E8"))

	if pid == "vip_arap":
		_px_box(c, origin, sc, eye_lx - 2, eye_y - 1, 6, 4, Color("#1D1D2E"))
		_px_box(c, origin, sc, eye_rx - 2, eye_y - 1, 6, 4, Color("#1D1D2E"))
		_px_box(c, origin, sc, eye_lx + 4, eye_y, maxf(1.0, eye_rx - eye_lx - 6.0), 1, CHIBI_OUTLINE)
		_px_box(c, origin, sc, eye_lx - 1, eye_y, 2, 1, Color("#8CB8DE"))
		_px_box(c, origin, sc, eye_rx - 1, eye_y, 2, 1, Color("#8CB8DE"))
	elif glasses:
		var g_col: Color = Color("#6E7DA2") if (pid == "engkong" or pid == "pakhok") else Color("#4A2B18")
		c.draw_rect(Rect2(round(origin.x + (eye_lx - 2.0) * sc), round(origin.y + (eye_y - 1.0) * sc), round(5.0 * sc), round(4.0 * sc)), g_col, false, 1.0)
		c.draw_rect(Rect2(round(origin.x + (eye_rx - 1.0) * sc), round(origin.y + (eye_y - 1.0) * sc), round(5.0 * sc), round(4.0 * sc)), g_col, false, 1.0)
		_px_box(c, origin, sc, eye_lx + 3, eye_y, maxf(1.0, eye_rx - eye_lx - 4.0), 1, g_col)

	var mx: float = 2.0 if profile else 0.0
	if mustache:
		_px_box(c, origin, sc, mx - 4, head_top + 13, 8, 2, hair)
	else:
		_px_box(c, origin, sc, mx - 2, head_top + 14, 4, 1, Color("#8C4332"))

	# Front Hair / Helmet / Cap / Beanie
	if helmet or pid == "ojol":
		_outlined_box(c, origin, sc, -11, head_top - 2, 22, 11, Color("#2E8B57"))
		_px_box(c, origin, sc, -9, head_top - 1, 14, 3, Color("#52B788"))
		_outlined_box(c, origin, sc, -8, head_top + 6, 16, 4, Color(0.73, 0.93, 0.81, 0.85))
	elif has_hijab:
		_outlined_box(c, origin, sc, -10, head_top - 1, 20, 6, hijab)
		_px_box(c, origin, sc, -6, head_top, 10, 2, Color(1.0, 0.95, 0.79, 0.22))
	else:
		_outlined_box(c, origin, sc, -10, head_top - 2, 20, 8, hair)
		_px_box(c, origin, sc, -8, head_top + 5, 4, 3, hair)
		_px_box(c, origin, sc, -1, head_top + 5, 4, 3, hair)
		_px_box(c, origin, sc, 5, head_top + 5, 4, 3, hair)
		_px_box(c, origin, sc, -6, head_top, 11, 2, Color(1.0, 0.95, 0.79, 0.24))
		if pid == "jukir_vest" or pid == "vip_tara":
			_outlined_box(c, origin, sc, -10, head_top - 3, 20, 6, Color("#262432") if pid == "vip_tara" else Color("#2E3A4D"))
			_outlined_box(c, origin, sc, 0 if profile else -4, head_top + 1, 13, 3, Color("#C93B3B") if pid == "vip_tara" else Color("#2E3A4D"))
		elif pid == "vip_arap":
			_outlined_box(c, origin, sc, -10, head_top - 4, 20, 8, Color("#262432"))
			_px_box(c, origin, sc, -10, head_top + 2, 20, 2, Color("#D94E8A"))

	# 6. Held Props (Engkong cane, coffee cup, VIP live camera gimbal)
	if pid == "engkong":
		_px_box(c, origin, sc, -half_w - 4, l_arm_y + 8, 2, 22, Color("#6B3F28"))
		_px_box(c, origin, sc, -half_w - 5, l_arm_y + 8, 4, 2, Color("#A86E3E"))
	if carrying_cup:
		_outlined_box(c, origin, sc, half_w + 1, r_arm_y + 3, 7, 6, Color("#F4E7CB"))
		_px_box(c, origin, sc, half_w + 2, r_arm_y + 5, 5, 2, Color("#2E7D63"))
		_px_box(c, origin, sc, half_w + 3, r_arm_y, 1, 2, Color("#FFF1C9"))
	if holding_live_cam:
		var gx: float = -half_w - 5.0
		var gy: float = l_arm_y - 10.0
		_px_box(c, origin, sc, gx + 2, gy + 8, 2, 10, Color("#4A5568"))
		_outlined_box(c, origin, sc, gx - 2, gy - 1, 8, 10, Color("#8CB8DE"))
		_px_box(c, origin, sc, gx + 3, gy + 1, 2, 2, Color("#C93B3B"))
		_px_box(c, origin, sc, gx - 4, gy - 3, 12, 14, Color(1.0, 0.95, 0.79, 0.34))

func _stamp_bg_slice_logical(c: Node2D, bg_tex: Texture2D, lx: float, ly: float, lw: float, lh: float) -> void:
	var tex_sz: Vector2 = bg_tex.get_size()
	if tex_sz.x <= 0.0 or tex_sz.y <= 0.0:
		return
	var src_rect: Rect2 = Rect2(
		(lx / LOGICAL_W) * tex_sz.x,
		(ly / LOGICAL_H) * tex_sz.y,
		(lw / LOGICAL_W) * tex_sz.x,
		(lh / LOGICAL_H) * tex_sz.y
	)
	c.draw_texture_rect_region(bg_tex, Rect2(lx, ly, lw, lh), src_rect)

func _draw_ellipse_filled(c: CanvasItem, center: Vector2, rx: float, ry: float, col: Color) -> void:
	var pts: PackedVector2Array = PackedVector2Array()
	var segs: int = 16
	for i in range(segs):
		var a: float = float(i) * TAU / float(segs)
		pts.append(center + Vector2(cos(a) * rx, sin(a) * ry))
	c.draw_colored_polygon(pts, col)

func _draw_ellipse_ring(c: CanvasItem, center: Vector2, rx: float, ry: float, col: Color, width: float = 1.5) -> void:
	var pts: PackedVector2Array = PackedVector2Array()
	var segs: int = 20
	for i in range(segs + 1):
		var a: float = float(i) * TAU / float(segs)
		pts.append(center + Vector2(cos(a) * rx, sin(a) * ry))
	c.draw_polyline(pts, col, width, true)

# ==============================================================================
# ADDITIVE GOD RAYS PASS (SLANTED WINDOW SUNBEAMS, UNSHADED)
# ==============================================================================

func _draw_god_rays() -> void:
	var g: Node2D = _god_rays_layer
	if g == null or mode_type == "editor":
		return
	var st: Dictionary = _last_light_state if not _last_light_state.is_empty() else get_lighting_state()
	if bool(st.get("is_rain", false)):
		return

	var shift: float = float(st.get("sun_shift_x", 0.0))
	var m_a: float = float(st.get("morning_ray_alpha", 0.0))
	var s_a: float = float(st.get("sunset_ray_alpha", 0.0))
	var ray_alpha: float = maxf(m_a, s_a)
	if ray_alpha <= 0.01:
		return

	var top_col: Color = Color(1.0, 0.94, 0.74, ray_alpha) if m_a >= s_a else Color(1.0, 0.68, 0.34, ray_alpha * 1.15)
	var bot_col: Color = Color(top_col.r, top_col.g, top_col.b, 0.0)
	var shimmer: float = 0.90 + sin(elapsed_anim * 1.1) * 0.10
	top_col.a *= shimmer

	# Left & Right slanted kopitiam front window sun shafts
	var rays: Array = [
		PackedVector2Array([Vector2(175.0, 244.0), Vector2(405.0, 244.0), Vector2(315.0 + shift, 488.0), Vector2(72.0 + shift, 488.0)]),
		PackedVector2Array([Vector2(692.0, 244.0), Vector2(918.0, 244.0), Vector2(860.0 + shift, 488.0), Vector2(612.0 + shift, 488.0)]),
	]
	for poly in rays:
		g.draw_polygon(poly, PackedColorArray([top_col, top_col, bot_col, bot_col]))

	# Soft warm golden-hour rim glow along top-right during late afternoon
	if s_a > 0.04:
		var rim: PackedVector2Array = PackedVector2Array([
			Vector2(0.0, 0.0), Vector2(LOGICAL_W, 0.0), Vector2(LOGICAL_W, 180.0), Vector2(0.0, 180.0)
		])
		var rc: Color = Color(1.0, 0.56, 0.22, s_a * 0.42)
		var rc0: Color = Color(1.0, 0.56, 0.22, 0.0)
		g.draw_polygon(rim, PackedColorArray([rc, rc, rc0, rc0]))

# ==============================================================================
# CRISP NATIVE-DPI OVERLAY PASS (OUTSIDE SUBVIEWPORT — IMMUNE TO DARKENING!)
# ==============================================================================

func _draw_crisp_overlay() -> void:
	var ov: Control = _crisp_overlay
	if ov == null or size.x < 8.0 or size.y < 8.0:
		return
	var sx: float = size.x / LOGICAL_W
	var sy: float = size.y / LOGICAL_H
	var font: Font = ThemeBuilder.get_font_sans(700)
	var mono_font: Font = ThemeBuilder.get_font_mono(700)
	var furn_eff: Dictionary = GameState.get_furniture_effects()

	# 1. Crisp Heritage Wall Signboard + AC Badge
	_draw_crisp_signboard(ov, sx, sy, font, mono_font, furn_eff)

	# 2. 7x3 Floorplan Editor Grid Overlay (only in Phase 2 Interior Editor)
	if mode_type == "editor":
		_draw_crisp_editor_grid(ov, sx, sy)

	# 3. Crisp Counter Signage Plaques & Staggered Staff Nameplates
	_draw_crisp_counter_plaques(ov, sx, sy, mono_font)
	var awen_busy: bool = awen_state != "idle"
	var boost_sprint: bool = boost_active_left > 0.0
	var awen_shift_x: float = round(sin(elapsed_anim * (5.5 if boost_sprint else 3.2)) * 5.0) if awen_busy else 0.0
	_draw_crisp_label_tag(ov, Vector2(float(LayoutConfig.AWEN_POS["x"]) + awen_shift_x, float(LayoutConfig.AWEN_POS.get("tag_y", 136.0))), "AWEN", Color("#7BE3B3"), sx, sy, font, awen_order_icon if awen_busy else "")
	_draw_crisp_label_tag(ov, Vector2(float(LayoutConfig.PAKHOK_POS["x"]), float(LayoutConfig.PAKHOK_POS.get("tag_y", 130.0))), "PAK HOK", Color("#FFF1C9"), sx, sy, font)

	var overlay_bubbles: Array = []
	for actor in staff_actors:
		var z_tag: String = str(actor["zone"])
		var emp_t: Dictionary = actor["emp"]
		var tag_t: String = _format_staff_tag(str(emp_t.get("name", "Staf")))
		var icon_t: String = str(actor["order_icon"]) if bool(actor.get("carrying_cup", false)) else ""
		if z_tag == "left" or z_tag == "right":
			_draw_crisp_label_tag(ov, Vector2(float(actor["x"]), float(actor.get("tag_y", 120.0))), tag_t, Color("#FAD4A6"), sx, sy, font, icon_t)
		else:
			var ay_tag: float = float(actor["y"]) + float(actor.get("tag_offset_y", -72.0))
			var col_f: Color = Color("#7BE3B3") if str(actor.get("state", "")) == "delivering" else Color("#FAD4A6")
			overlay_bubbles.append({
				"x": float(actor["x"]),
				"y": ay_tag,
				"w": 78.0,
				"h": 18.0,
				"kind": "staff_tag",
				"text": tag_t,
				"color": col_f,
				"icon": icon_t,
			})

	# Mochi label / sleeping z
	var mp: Vector2 = _to_screen(LayoutConfig.CAT_POS)
	if mochi_happy_timer > 0.0:
		ov.draw_string(font, mp + Vector2(-14.0 * sx, 20.0 * sy), "PURR!", HORIZONTAL_ALIGNMENT_LEFT, -1, maxi(9, int(round(10.0 * sy))), Color("#FF8FA3"))
	else:
		var zp: float = fposmod(elapsed_anim * 0.55, 1.0)
		ov.draw_string(mono_font, mp + Vector2((-14.0 - zp * 5.0) * sx, (-14.0 - zp * 14.0) * sy), "z", HORIZONTAL_ALIGNMENT_LEFT, -1, maxi(9, int(round(10.0 * sy))), Color(1.0, 0.94, 0.78, (1.0 - zp) * 0.9))
		ov.draw_string(font, mp + Vector2(-18.0 * sx, 20.0 * sy), "MOCHI", HORIZONTAL_ALIGNMENT_LEFT, -1, maxi(9, int(round(10.0 * sy))), Color("#FAD4A6"))

	# 4. Sidewalk Event Signboards (crisp text on top of front sidewalk)
	_draw_crisp_sidewalk_banners(ov, sx, sy, font, mono_font)

	# 5. Collect Customer Overlays (VIP badge, order+patience, chatter, emote) -> De-overlap Pass!
	for cust in customers:
		if str(cust["state"]) == "gone":
			continue
		_collect_customer_bubbles(cust, overlay_bubbles)
	_draw_deoverlapped_bubbles(ov, overlay_bubbles, sx, sy, font, mono_font)

	# 6. Live Ops Banners (Combo Streak, VIP Stream Top Pill, Viral, Rush Hour)
	if mode_type == "ops":
		_draw_crisp_live_banners(ov, sx, sy, font, mono_font)

	# 7. Floating Popups
	for p in popups:
		var pp: Vector2 = _to_screen(p["pos"] as Vector2)
		var fsz: int = maxi(11, int(round(13.0 * sy)))
		var ptxt: String = str(p["text"])
		ov.draw_string(font, pp + Vector2(1.5, 1.5), ptxt, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color(0.06, 0.03, 0.02, 0.85))
		ov.draw_string(font, pp, ptxt, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, p["color"] as Color)

	# 8. Fokus Seduh Speedlines & Anime Cut-In Banner
	if boost_active_left > 0.0:
		ov.draw_rect(Rect2(Vector2.ZERO, size), Color(1.0, 0.82, 0.25, 0.08))
		for k in range(16):
			var ang: float = float(k) * (TAU / 16.0) + elapsed_anim * 1.8
			var ctr: Vector2 = size * 0.5
			ov.draw_line(ctr + Vector2(cos(ang), sin(ang)) * size.x * 0.36, ctr + Vector2(cos(ang), sin(ang)) * size.x * 0.65, Color(1.0, 0.90, 0.45, 0.42), 2.2)

	if not active_cutin.is_empty():
		var bh: float = 72.0 * sy
		var by: float = size.y * 0.15
		var bg_c: Color = active_cutin["bg_start"] as Color
		var acc: Color = active_cutin["accent"] as Color
		ov.draw_rect(Rect2(0, by, size.x, bh), Color(bg_c.r, bg_c.g, bg_c.b, 0.94))
		ov.draw_rect(Rect2(0, by, size.x, 4.0), acc)
		ov.draw_rect(Rect2(0, by + bh - 4.0, size.x, 4.0), acc)
		ov.draw_string(ThemeBuilder.get_font_pixel(), Vector2(28, by + 34 * sy), str(active_cutin["title"]), HORIZONTAL_ALIGNMENT_LEFT, -1, maxi(13, int(round(18.0 * sy))), acc)
		ov.draw_string(font, Vector2(28, by + 57 * sy), str(active_cutin["subtitle"]), HORIZONTAL_ALIGNMENT_LEFT, -1, maxi(11, int(round(13.0 * sy))), Color("#F6ECD4"))

func _draw_crisp_signboard(ov: Control, sx: float, sy: float, font: Font, mono_font: Font, furn_eff: Dictionary) -> void:
	var sb_r: Rect2 = Rect2(326.0 * sx, 16.0 * sy, 284.0 * sx, 54.0 * sy)
	ov.draw_rect(Rect2(sb_r.position + Vector2(2.0 * sx, 5.0 * sy), sb_r.size), Color(0.08, 0.05, 0.03, 0.56))
	ov.draw_rect(sb_r, Color("#3B2112"))
	ov.draw_rect(Rect2(sb_r.position, Vector2(sb_r.size.x, sb_r.size.y * 0.45)), Color("#54301A"))
	ov.draw_rect(sb_r, Color("#E5B44D"), false, 2.2)
	ov.draw_rect(sb_r.grow(2.0), Color("#1D100A"), false, 1.5)

	var title_s: String = "KEDAI HOK SENG SANDBOX" if GameState.mode == "sandbox" else "KEDAI KOPI HOK SENG"
	var t_sz: int = maxi(10, int(round(14.0 * sy)))
	var s_sz: int = maxi(8, int(round(11.0 * sy)))
	var tw: float = font.get_string_size(title_s, HORIZONTAL_ALIGNMENT_LEFT, -1, t_sz).x
	var tx: float = sb_r.position.x + (sb_r.size.x - tw) * 0.5
	ov.draw_string(font, Vector2(tx + 1.5, 40.5 * sy), title_s, HORIZONTAL_ALIGNMENT_LEFT, -1, t_sz, Color("#160A05"))
	ov.draw_string(font, Vector2(tx, 39.0 * sy), title_s, HORIZONTAL_ALIGNMENT_LEFT, -1, t_sz, Color("#FFF3CF"))

	var sub_s: String = "EST. 1998 • PERANAKAN KOPI"
	var sw: float = mono_font.get_string_size(sub_s, HORIZONTAL_ALIGNMENT_LEFT, -1, s_sz).x
	var sx_pos: float = sb_r.position.x + (sb_r.size.x - sw) * 0.5
	ov.draw_string(mono_font, Vector2(sx_pos + 1.0, 59.0 * sy), sub_s, HORIZONTAL_ALIGNMENT_LEFT, -1, s_sz, Color("#160A05"))
	ov.draw_string(mono_font, Vector2(sx_pos, 58.0 * sy), sub_s, HORIZONTAL_ALIGNMENT_LEFT, -1, s_sz, Color("#F6ECD4"))

	if bool(furn_eff.get("has_ac", false)):
		var ac_r: Rect2 = Rect2(396.0 * sx, 75.0 * sy, 144.0 * sx, 23.0 * sy)
		ov.draw_rect(ac_r, Color(0.07, 0.14, 0.20, 0.96))
		ov.draw_rect(ac_r, Color("#8CB8DE"), false, 1.6)
		var sf_tex: Texture2D = PixelAtlas.get_icon("snowflake")
		if sf_tex != null:
			ov.draw_texture_rect(sf_tex, Rect2(404.0 * sx, 79.0 * sy, 14.0 * sx, 14.0 * sy), false)
		ov.draw_string(mono_font, Vector2(424.0 * sx, 91.0 * sy), "AC 2PK AKTIF", HORIZONTAL_ALIGNMENT_LEFT, int(112.0 * sx), maxi(9, int(round(11.0 * sy))), Color("#F2F9FF"))
		ov.draw_string(mono_font, Vector2(674.0 * sx, 39.0 * sy), "18C", HORIZONTAL_ALIGNMENT_LEFT, -1, maxi(8, int(round(10.0 * sy))), Color("#38BDF8"))
	if bool(furn_eff.get("has_wifi", false)):
		ov.draw_string(mono_font, Vector2(346.0 * sx, 142.0 * sy), "WiFi", HORIZONTAL_ALIGNMENT_LEFT, -1, maxi(8, int(round(10.0 * sy))), Color("#7DD3FC"))

func _draw_crisp_editor_grid(ov: Control, sx: float, sy: float) -> void:
	for r in range(LayoutConfig.FLOOR_GRID_ROWS):
		for c_idx in range(LayoutConfig.FLOOR_GRID_COLS):
			var rect: Rect2 = Rect2(
				(LayoutConfig.GRID_ORIGIN_X + float(c_idx) * LayoutConfig.GRID_CELL_W) * sx,
				(LayoutConfig.GRID_ORIGIN_Y + float(r) * LayoutConfig.GRID_CELL_H) * sy,
				LayoutConfig.GRID_CELL_W * sx,
				LayoutConfig.GRID_CELL_H * sy
			)
			var is_hov: bool = not hover_grid.is_empty() and int(hover_grid["col"]) == c_idx and int(hover_grid["row"]) == r
			var occ: bool = false
			for pf in GameState.placed_furniture:
				if int(pf["col"]) == c_idx and int(pf["row"]) == r:
					occ = true
					break
			ov.draw_rect(rect, Color(0.14, 0.09, 0.06, 0.22))
			ov.draw_rect(rect, Color(1.0, 0.82, 0.40, 0.48), false, 1.5)
			if is_hov:
				if editor_remove_mode:
					ov.draw_rect(rect, Color(1.0, 0.82, 0.40, 0.36) if occ else Color(0.95, 0.78, 0.28, 0.16))
					ov.draw_rect(rect, Color("#FFD166"), false, 2.5)
				else:
					var fill_c: Color = Color(0.91, 0.36, 0.36, 0.42) if occ else Color(0.27, 0.82, 0.62, 0.42)
					var edge_c: Color = Color("#FF8585") if occ else Color("#45D19E")
					ov.draw_rect(rect, fill_c)
					ov.draw_rect(rect, edge_c, false, 2.8)

func _draw_crisp_counter_plaques(ov: Control, sx: float, sy: float, mono_font: Font) -> void:
	var fsz: int = maxi(9, int(round(11.5 * sy)))
	# Left Service Counter Plaque
	var r1: Rect2 = Rect2(58.0 * sx, 234.0 * sy, 268.0 * sx, 25.0 * sy)
	ov.draw_rect(r1, Color(0.063, 0.141, 0.110, 0.97))
	ov.draw_rect(r1, Color("#E5B44D"), false, 1.8)
	var cof_tex: Texture2D = PixelAtlas.get_icon("coffee")
	if cof_tex != null:
		ov.draw_texture_rect(cof_tex, Rect2(66.0 * sx, 239.0 * sy, 14.0 * sx, 14.0 * sy), false)
	ov.draw_string(mono_font, Vector2(86.0 * sx, 252.0 * sy), "SEDUH • KASIR • TAKE-OUT", HORIZONTAL_ALIGNMENT_LEFT, int(236.0 * sx), fsz, Color("#0D0805"))
	ov.draw_string(mono_font, Vector2(85.0 * sx, 251.0 * sy), "SEDUH • KASIR • TAKE-OUT", HORIZONTAL_ALIGNMENT_LEFT, int(236.0 * sx), fsz, Color("#FFF5D6"))

	# Right Bookkeeping Desk Plaque
	var r2: Rect2 = Rect2(750.0 * sx, 234.0 * sy, 186.0 * sx, 25.0 * sy)
	ov.draw_rect(r2, Color(0.102, 0.059, 0.039, 0.97))
	ov.draw_rect(r2, Color("#E5B44D"), false, 1.8)
	var led_tex: Texture2D = PixelAtlas.get_icon("ledger")
	if led_tex != null:
		ov.draw_texture_rect(led_tex, Rect2(758.0 * sx, 239.0 * sy, 14.0 * sx, 14.0 * sy), false)
	ov.draw_string(mono_font, Vector2(777.0 * sx, 252.0 * sy), "MEJA PEMBUKUAN", HORIZONTAL_ALIGNMENT_LEFT, int(156.0 * sx), fsz, Color("#0D0805"))
	ov.draw_string(mono_font, Vector2(776.0 * sx, 251.0 * sy), "MEJA PEMBUKUAN", HORIZONTAL_ALIGNMENT_LEFT, int(156.0 * sx), fsz, Color("#FFF7E4"))

func _format_staff_tag(full_name: String) -> String:
	var parts: PackedStringArray = full_name.strip_edges().split(" ", false)
	var honorifics: Array = ["kak", "mas", "bang", "pak", "bu", "cici", "koh", "mbok", "mba", "om", "tante"]
	if parts.size() >= 2 and honorifics.has(str(parts[0]).to_lower()):
		return ("%s %s" % [str(parts[0]), str(parts[1])]).to_upper()
	return (str(parts[0]) if parts.size() > 0 else "STAF").to_upper()

func _draw_crisp_label_tag(ov: Control, lpos: Vector2, tag: String, fg_color: Color, sx: float, sy: float, font: Font, carry_icon: String = "") -> void:
	var p: Vector2 = _to_screen(lpos)
	var fsz: int = maxi(9, int(round(11.0 * sy)))
	var has_ic: bool = not carry_icon.is_empty()
	var text_w: float = font.get_string_size(tag, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz).x
	var tw: float = maxf(48.0, text_w + (30.0 if has_ic else 14.0))
	var th: float = maxf(18.0, 21.0 * sy)
	var rx: float = clampf(p.x - tw * 0.5, 6.0, maxf(6.0, size.x - tw - 6.0))
	var ry: float = clampf(p.y - th * 0.6, 4.0, maxf(4.0, size.y - th - 4.0))
	var box: Rect2 = Rect2(rx, ry, tw, th)
	ov.draw_rect(box, Color(0.07, 0.04, 0.03, 0.96))
	ov.draw_rect(box, Color(0.90, 0.71, 0.30, 0.92), false, 1.5)
	var tx_off: float = 7.0
	if has_ic:
		var mtex: Texture2D = PixelAtlas.get_menu_icon(carry_icon)
		if mtex != null:
			ov.draw_texture_rect(mtex, Rect2(box.position.x + 4.0, box.position.y + (th - 13.0) * 0.5, 13.0, 13.0), false)
			tx_off = 20.0
	ov.draw_string(font, Vector2(box.position.x + tx_off + 1.0, box.position.y + th * 0.73 + 1.0), tag, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color("#0D0704"))
	ov.draw_string(font, Vector2(box.position.x + tx_off, box.position.y + th * 0.73), tag, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, fg_color)

func _draw_crisp_sidewalk_banners(ov: Control, sx: float, sy: float, font: Font, mono_font: Font) -> void:
	var fsz: int = maxi(9, int(round(10.5 * sy)))
	if bool(GameState.minigame_results.get("day1_banner", false)):
		var r: Rect2 = Rect2(284.0 * sx, 510.0 * sy, 122.0 * sx, 38.0 * sy)
		ov.draw_rect(r, Color("#2B160C"))
		ov.draw_rect(r, Color("#E5B44D"), false, 2.0)
		var ct: Texture2D = PixelAtlas.get_icon("coffee")
		if ct != null:
			ov.draw_texture_rect(ct, Rect2(292.0 * sx, 516.0 * sy, 13.0 * sx, 13.0 * sy), false)
		ov.draw_string(mono_font, Vector2(310.0 * sx, 527.0 * sy), "KOPI HOK", HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color("#FFF5DE"))
		ov.draw_string(mono_font, Vector2(296.0 * sx, 542.0 * sy), "OTENTIK 1998", HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color("#FFF5DE"))
	elif bool(GameState.day_modifiers.get("bryan_banner_penalty", false)):
		var r2: Rect2 = Rect2(178.0 * sx, 512.0 * sy, 224.0 * sx, 34.0 * sy)
		ov.draw_rect(r2, Color("#9E1F53"))
		ov.draw_rect(r2, Color("#5EEAD4"), false, 2.0)
		ov.draw_string(font, Vector2(194.0 * sx, 533.0 * sy), "BRYAN CAFE DISKON 50%!", HORIZONTAL_ALIGNMENT_LEFT, int(200.0 * sx), fsz, Color("#FFFDF5"))

	if bool(GameState.day_modifiers.get("jukir_penalty", false)):
		var jx: float = round(635.0 + sin(elapsed_anim * 2.0) * 28.0)
		_draw_crisp_label_tag(ov, Vector2(jx, 488.0), "PUNGLI 5%", Color("#FFB76B"), sx, sy, font)

	if bool(GameState.day_modifiers.get("ormas_banner", false)):
		var r3: Rect2 = Rect2(556.0 * sx, 512.0 * sy, 218.0 * sx, 34.0 * sy)
		ov.draw_rect(r3, Color("#8C2323"))
		ov.draw_rect(r3, Color("#F5B841"), false, 2.0)
		var wt: Texture2D = PixelAtlas.get_icon("warning")
		if wt != null:
			ov.draw_texture_rect(wt, Rect2(566.0 * sx, 522.0 * sy, 14.0 * sx, 14.0 * sy), false)
			ov.draw_texture_rect(wt, Rect2(748.0 * sx, 522.0 * sy, 14.0 * sx, 14.0 * sy), false)
		ov.draw_string(font, Vector2(604.0 * sx, 533.0 * sy), "SPANDUK ORMAS", HORIZONTAL_ALIGNMENT_LEFT, int(140.0 * sx), fsz, Color("#FFF2CC"))

	if int(GameState.campaigns.get("brosur_kampus", 0)) > 0:
		var r4: Rect2 = Rect2(68.0 * sx, 514.0 * sy, 140.0 * sx, 32.0 * sy)
		ov.draw_rect(r4, Color("#203B6B"))
		ov.draw_rect(r4, Color("#F5B841"), false, 1.8)
		var mt: Texture2D = PixelAtlas.get_icon("megaphone")
		if mt != null:
			ov.draw_texture_rect(mt, Rect2(75.0 * sx, 523.0 * sy, 14.0 * sx, 14.0 * sy), false)
		ov.draw_string(font, Vector2(95.0 * sx, 534.0 * sy), "PROMO KAMPUS", HORIZONTAL_ALIGNMENT_LEFT, int(110.0 * sx), fsz, Color("#FFF2CC"))

	if GameState.mode == "story":
		var r5: Rect2 = Rect2((LOGICAL_W - 224.0) * sx, 544.0 * sy, 210.0 * sx, 28.0 * sy)
		ov.draw_rect(r5, Color(0.094, 0.094, 0.165, 0.95))
		ov.draw_rect(r5, Color("#E85D9C"), false, 2.0)
		ov.draw_string(font, Vector2((LOGICAL_W - 208.0) * sx, 562.0 * sy), "BRYAN CAFE SEBERANG", HORIZONTAL_ALIGNMENT_LEFT, int(190.0 * sx), fsz, Color("#5EEAD4"))

func _collect_customer_bubbles(cust: Dictionary, out: Array) -> void:
	var cpos: Vector2 = cust["pos"] as Vector2
	var is_vip: bool = bool(cust.get("is_vip", false))
	var st: String = str(cust["state"])

	if is_vip:
		var vd: Dictionary = cust.get("vip_data", {})
		var viewers_k: float = float(int(cust.get("live_viewers", int(vd.get("base_viewers", 1000))))) / 1000.0
		var lbl: String = "LIVE %s • %.1fK" % [str(vd.get("short_name", "VIP")), viewers_k]
		out.append({
			"x": cpos.x,
			"y": cpos.y - 84.0,
			"w": 146.0,
			"h": 21.0,
			"kind": "vip_badge",
			"text": lbl,
			"accent": Color(str(vd.get("accent", "#EF4444"))),
		})
		# Floating chat reactions rising beside streaming VIP
		if st == "queue" or st == "seated" or st == "waiting_takeout":
			var reacts: Array = vd.get("chat_reactions", ["HYPE!", "GG!", "MANTAP!"])
			if not reacts.is_empty():
				for i in range(mini(3, reacts.size())):
					var rp: float = fposmod(elapsed_anim * 0.65 + float(i) * 0.33, 1.0)
					var rx: float = cpos.x + 24.0 + sin(elapsed_anim * 3.5 + float(i) * 2.1) * 7.0
					var ry: float = cpos.y - 24.0 - rp * 44.0
					var rtxt: String = PixelAtlas.strip_emojis(str(reacts[(int(floor(elapsed_anim * 0.65)) + i) % reacts.size()]))
					if not rtxt.is_empty():
						out.append({
							"x": rx,
							"y": ry,
							"w": 56.0,
							"h": 12.0,
							"kind": "vip_chat",
							"text": rtxt,
							"alpha": sin(rp * PI) * 0.92,
							"color": Color(str(vd.get("accent", "#FAD4A6"))) if i == 0 else Color("#FFF8E8"),
						})

	if st == "queue" or st == "waiting_takeout":
		out.append({
			"x": cpos.x,
			"y": cpos.y - 62.0,
			"w": 46.0,
			"h": 30.0,
			"kind": "order",
			"cust": cust,
		})
	elif st == "seated" and not str(cust.get("chatter", "")).is_empty():
		out.append({
			"x": cpos.x,
			"y": cpos.y - 62.0,
			"w": 180.0,
			"h": 24.0,
			"kind": "chatter",
			"cust": cust,
			"text": str(cust["chatter"]),
		})
	elif not str(cust.get("emote", "")).is_empty():
		out.append({
			"x": cpos.x,
			"y": cpos.y - 54.0,
			"w": 28.0,
			"h": 22.0,
			"kind": "emote",
			"icon": str(cust["emote"]),
		})

func _draw_deoverlapped_bubbles(ov: Control, bubbles: Array, sx: float, sy: float, font: Font, mono_font: Font) -> void:
	var placed: Array = []
	var fsz: int = maxi(9, int(round(10.5 * sy)))
	for b in bubbles:
		var kind: String = str(b["kind"])
		if kind == "vip_chat":
			var sp_chat: Vector2 = _to_screen(Vector2(float(b["x"]), float(b["y"])))
			var col_c: Color = b["color"] as Color
			var al_c: float = float(b["alpha"])
			ov.draw_string(mono_font, sp_chat + Vector2(1, 1), str(b["text"]), HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color(0.10, 0.05, 0.03, al_c))
			ov.draw_string(mono_font, sp_chat, str(b["text"]), HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color(col_c.r, col_c.g, col_c.b, al_c))
			continue

		var bx: float = clampf(float(b["x"]), 28.0, LOGICAL_W - 28.0)
		var by: float = maxf(26.0, float(b["y"]))
		var bw: float = float(b["w"])
		var bh: float = float(b["h"])
		for _try in range(4):
			var hit: bool = false
			for pl in placed:
				if absf(bx - float(pl["x"])) < (bw + float(pl["w"])) * 0.46 and absf(by - float(pl["y"])) < (bh + float(pl["h"])) * 0.56:
					by = maxf(20.0, by - maxf(18.0, float(pl["h"]) * 0.78))
					hit = true
					break
			if not hit:
				break
		placed.append({"x": bx, "y": by, "w": bw, "h": bh})

		var p: Vector2 = _to_screen(Vector2(bx, by))
		match kind:
			"staff_tag":
				_draw_crisp_label_tag(ov, Vector2(bx, by), str(b["text"]), b["color"] as Color, sx, sy, font, str(b["icon"]))
			"vip_badge":
				var lbl: String = str(b["text"])
				var tw: float = mono_font.get_string_size(lbl, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz).x + 24.0
				var vr: Rect2 = Rect2(clampf(p.x - tw * 0.5, 6.0, size.x - tw - 6.0), p.y - 11.0, tw, 20.0)
				ov.draw_rect(vr, Color(0.08, 0.04, 0.055, 0.96))
				ov.draw_rect(vr, b["accent"] as Color, false, 1.6)
				var dot_c: Color = Color("#EF4444") if sin(elapsed_anim * 8.0) > -0.2 else Color("#7F1D1D")
				ov.draw_circle(Vector2(vr.position.x + 9.0, vr.position.y + 10.0), 3.4, dot_c)
				ov.draw_string(mono_font, Vector2(vr.position.x + 17.0, vr.position.y + 14.0), lbl, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color("#FFF8F5"))
			"order":
				var cust: Dictionary = b["cust"]
				var pat_r: float = clampf(float(cust["patience"]) / maxf(0.1, float(cust["max_patience"])), 0.0, 1.0)
				var prep_r: float = clampf(1.0 - float(cust["prep_left"]) / maxf(0.1, float(cust["prep_total"])), 0.0, 1.0)
				var is_foc: bool = (int(cust["id"]) == focused_customer_id and boost_active_left > 0.0)
				var is_v: bool = bool(cust.get("is_vip", false))
				var is_to: bool = bool(cust.get("is_takeout", false))
				var ox: float = round(p.x)
				var oy: float = round(p.y)
				var border_c: Color = Color("#D9A441") if is_v else (Color("#C93B3B") if pat_r < 0.35 else (Color("#2E7D63") if is_to else Color("#7A4A28")))
				ov.draw_rect(Rect2(ox - 21.0, oy - 15.0, 42.0, 23.0), CHIBI_OUTLINE)
				ov.draw_rect(Rect2(ox - 19.0, oy - 13.0, 38.0, 19.0), Color("#F4E7CB"))
				ov.draw_rect(Rect2(ox - 20.0, oy - 14.0, 40.0, 21.0), border_c, false, 2.0)
				var icon_tex: Texture2D = PixelAtlas.get_icon("anger") if pat_r < 0.30 else (PixelAtlas.get_icon("camera") if is_v else PixelAtlas.get_menu_icon(str(cust.get("menu_id", "kopi_susu_panas"))))
				if icon_tex != null:
					ov.draw_texture_rect(icon_tex, Rect2(ox - 8.0, oy - 12.0, 16.0, 16.0), false)
				# Patience bar + Prep progress bar
				ov.draw_rect(Rect2(ox - 18.0, oy + 9.0, 36.0, 4.0), CHIBI_OUTLINE)
				ov.draw_rect(Rect2(ox - 18.0, oy + 9.0, 36.0 * pat_r, 4.0), Color("#52B788") if pat_r > 0.5 else (Color("#F5B841") if pat_r > 0.25 else Color("#C93B3B")))
				ov.draw_rect(Rect2(ox - 18.0, oy + 14.0, 36.0, 3.0), Color(0.12, 0.08, 0.06, 0.9))
				ov.draw_rect(Rect2(ox - 18.0, oy + 14.0, 36.0 * prep_r, 3.0), Color("#FFE066") if is_foc else Color("#63C5F7"))
			"chatter":
				var cust2: Dictionary = b["cust"]
				var txt: String = str(b["text"])
				var is_vb: bool = bool(cust2.get("is_vip", false))
				var cw: float = clampf(font.get_string_size(txt, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz).x + 18.0, 76.0, 238.0)
				var ch_h: float = 22.0
				var cx: float = clampf(p.x - cw * 0.5, 8.0, size.x - cw - 8.0)
				var cy: float = maxf(10.0, p.y - ch_h * 0.5)
				var cr: Rect2 = Rect2(cx, cy, cw, ch_h)
				var acc_b: Color = (cust2.get("accent_color", Color("#F5B841")) as Color) if is_vb else Color("#4A2B18")
				ov.draw_rect(cr, Color(0.125, 0.075, 0.105, 0.96) if is_vb else Color("#F8EED6"))
				ov.draw_rect(cr, acc_b, false, 1.8)
				ov.draw_string(font, Vector2(cr.position.x + 8.0, cr.position.y + 15.0), txt, HORIZONTAL_ALIGNMENT_LEFT, int(cw - 14.0), fsz, Color("#FFF8E8") if is_vb else Color("#24140B"))
			"emote":
				var ox2: float = round(p.x)
				var oy2: float = round(p.y)
				ov.draw_rect(Rect2(ox2 - 11.0, oy2 - 11.0, 22.0, 20.0), Color("#F4E7CB"))
				ov.draw_rect(Rect2(ox2 - 11.0, oy2 - 11.0, 22.0, 20.0), CHIBI_OUTLINE, false, 2.0)
				var etex: Texture2D = PixelAtlas.get_icon(str(b["icon"]))
				if etex != null:
					ov.draw_texture_rect(etex, Rect2(ox2 - 7.0, oy2 - 8.0, 14.0, 14.0), false)

func _draw_crisp_live_banners(ov: Control, sx: float, sy: float, font: Font, mono_font: Font) -> void:
	var fsz: int = maxi(9, int(round(11.0 * sy)))
	# Combo Streak Pill
	if combo_count >= 2:
		var cr: Rect2 = Rect2(94.0 * sx, 50.0 * sy, 144.0 * sx, 26.0 * sy)
		ov.draw_rect(cr, Color(0.11, 0.067, 0.047, 0.95))
		ov.draw_rect(cr, Color("#F5B841") if combo_count >= 5 else Color("#52B788"), false, 2.0)
		var ftex: Texture2D = PixelAtlas.get_icon("fire")
		if ftex != null:
			ov.draw_texture_rect(ftex, Rect2(cr.position.x + 8.0, cr.position.y + 5.0 * sy, 14.0 * sx, 14.0 * sy), false)
		ov.draw_string(mono_font, Vector2(cr.position.x + 28.0 * sx, cr.position.y + 17.5 * sy), "COMBO x%d!" % combo_count, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz, Color("#FFF0C8") if combo_count >= 5 else Color("#8BF5CB"))

	# Top Center Live Banner (VIP Stream > Viral > Rush Hour)
	var live_c: Dictionary = {}
	if not active_vip.is_empty():
		for c in customers:
			if int(c["id"]) == active_streamer_id and str(c["state"]) != "gone":
				live_c = c
				break
	if not live_c.is_empty():
		var viewers_k: float = float(int(live_c.get("live_viewers", int(active_vip.get("base_viewers", 1000))))) / 1000.0
		var acc_c: Color = Color(str(active_vip.get("accent", "#E85D5D")))
		var reacts: Array = active_vip.get("chat_reactions", [])
		var rtxt: String = PixelAtlas.strip_emojis(str(reacts[vip_chat_index % reacts.size()])) if not reacts.is_empty() else str(active_vip.get("bgm_label", "LIVE STREAM"))
		var btxt: String = "LIVE: %s (%.1fK) • %s" % [str(active_vip.get("short_name", "VIP")).to_upper(), viewers_k, rtxt]
		var bw: float = clampf(mono_font.get_string_size(btxt, HORIZONTAL_ALIGNMENT_LEFT, -1, fsz).x + 42.0, 280.0 * sx, 620.0 * sx)
		var br: Rect2 = Rect2((size.x - bw) * 0.5, 92.0 * sy, bw, 26.0 * sy)
		ov.draw_rect(br, Color(0.11, 0.059, 0.067, 0.96))
		ov.draw_rect(br, acc_c, false, 2.0)
		ov.draw_rect(Rect2(br.position.x + 12.0, br.position.y + 9.0 * sy, 8.0, 8.0), Color("#EF4444") if sin(elapsed_anim * 7.0) > -0.25 else Color("#7F1D1D"))
		ov.draw_string(mono_font, Vector2(br.position.x + 28.0, br.position.y + 17.5 * sy), btxt, HORIZONTAL_ALIGNMENT_LEFT, int(bw - 34.0), fsz, Color("#FFF5DE"))
	elif viral_minutes_left > 0.0:
		var bw2: float = 330.0 * sx
		var br2: Rect2 = Rect2((size.x - bw2) * 0.5, 92.0 * sy, bw2, 26.0 * sy)
		ov.draw_rect(br2, Color(0.43, 0.19, 0.06, 0.96))
		ov.draw_rect(br2, Color("#F5B841"), false, 2.0)
		var ftex2: Texture2D = PixelAtlas.get_icon("fire")
		if ftex2 != null:
			ov.draw_texture_rect(ftex2, Rect2(br2.position.x + 10.0, br2.position.y + 5.0 * sy, 14.0 * sx, 14.0 * sy), false)
		var vtxt: String = "%s PELANGGAN +45%%" % (viral_streamer_label if not viral_streamer_label.is_empty() else "KEDAI VIRAL!")
		ov.draw_string(font, Vector2(br2.position.x + 30.0 * sx, br2.position.y + 17.5 * sy), vtxt, HORIZONTAL_ALIGNMENT_LEFT, int(bw2 - 36.0), fsz, Color("#FFF5DE"))
	elif is_rush_hour():
		var bw3: float = 280.0 * sx
		var br3: Rect2 = Rect2((size.x - bw3) * 0.5, 92.0 * sy, bw3, 26.0 * sy)
		ov.draw_rect(br3, Color(0.41, 0.094, 0.094, 0.95))
		ov.draw_rect(br3, Color("#F5B841"), false, 2.0)
		var btex: Texture2D = PixelAtlas.get_icon("bolt")
		if btex != null:
			ov.draw_texture_rect(btex, Rect2(br3.position.x + 10.0, br3.position.y + 5.0 * sy, 14.0 * sx, 14.0 * sy), false)
		ov.draw_string(font, Vector2(br3.position.x + 30.0 * sx, br3.position.y + 17.5 * sy), "JAM SIBUK — PESANAN RAMAI!", HORIZONTAL_ALIGNMENT_LEFT, int(bw3 - 36.0), fsz, Color("#FFF2CC"))
