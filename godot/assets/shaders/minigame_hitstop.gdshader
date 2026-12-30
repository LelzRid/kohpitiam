shader_type canvas_item;
render_mode unshaded;

// KOHPITIAM Batch B — Lightweight GL-Compatibility Minigame Hitstop, Impact Frame & Urgent Pulse Shader
uniform float time_sec = 0.0;
uniform float hitstop_amount : hint_range(0.0, 1.0) = 0.0;
uniform float impact_amount : hint_range(0.0, 1.0) = 0.0;
uniform float impact_invert : hint_range(0.0, 1.0) = 0.0;
uniform vec4 impact_accent : source_color = vec4(1.0, 0.82, 0.40, 1.0);
uniform float urgent_pulse : hint_range(0.0, 1.0) = 0.0;
uniform vec4 flash_color : source_color = vec4(1.0, 0.94, 0.78, 1.0);
uniform float flash_amount : hint_range(0.0, 1.0) = 0.0;
uniform float aspect = 1.907;

void fragment() {
	vec4 tex = texture(TEXTURE, UV);
	vec3 col = tex.rgb;
	float lum = dot(col, vec3(0.299, 0.587, 0.114));

	// 1. Tactile Hitstop Contrast & Warm Flash Pop (safe visual hitstop without freezing Engine.time_scale)
	if (hitstop_amount > 0.001) {
		vec3 boosted = (col - vec3(0.5)) * (1.0 + hitstop_amount * 0.28) + vec3(0.5);
		col = mix(col, clamp(boosted, 0.0, 1.0), hitstop_amount);
		col = mix(col, flash_color.rgb, hitstop_amount * 0.18);
	}

	// 2. Hit Flash Overlay (e.g. damage / error / combo accent)
	if (flash_amount > 0.001) {
		col = mix(col, flash_color.rgb, flash_amount * 0.45);
	}

	// 3. Urgent Timer Crimson Edge Vignette Pulse
	if (urgent_pulse > 0.001) {
		vec2 d = (UV - vec2(0.5)) * vec2(1.18, 1.08);
		float edge = smoothstep(0.42, 0.84, length(d));
		float beat = 0.55 + 0.45 * sin(time_sec * 12.0);
		col = mix(col, vec3(0.78, 0.12, 0.14), edge * urgent_pulse * beat * 0.48);
	}

	// 4. High-Contrast Anime Monochrome + Accent Impact Frame
	if (impact_amount > 0.001) {
		vec3 cream = vec3(1.0, 0.961, 0.863);
		vec3 ink = vec3(0.141, 0.078, 0.055);
		vec3 hi_col = mix(cream, ink, impact_invert);
		vec3 lo_col = mix(ink, cream, impact_invert);
		float bw = smoothstep(0.42, 0.56, lum);
		vec3 mono = mix(lo_col, hi_col, bw);

		vec2 cd = UV - vec2(0.5);
		cd.x *= aspect;
		float r = length(cd);
		float ang = atan(cd.y, cd.x);
		float rays = smoothstep(0.75, 0.95, abs(sin(ang * 12.0 + time_sec * 4.0)));
		float radial_mask = smoothstep(0.14, 0.36, r);
		mono = mix(mono, impact_accent.rgb, rays * radial_mask * 0.72);
		col = mix(col, mono, impact_amount);
	}

	COLOR = vec4(col, tex.a);
}
