shader_type canvas_item;
render_mode unshaded;

// KOHPITIAM Batch A — Lightweight GL-Compatibility Cinema Grading, Vignette, Gloom Lines & Impact Frame
uniform float time_sec = 0.0;
uniform vec4 grade_tint : source_color = vec4(1.0, 0.96, 0.90, 1.0);
uniform vec4 shadow_tint : source_color = vec4(0.16, 0.10, 0.08, 1.0);
uniform vec4 highlight_tint : source_color = vec4(1.0, 0.92, 0.74, 1.0);
uniform float grade_strength : hint_range(0.0, 1.0) = 0.28;
uniform float desaturate : hint_range(0.0, 1.0) = 0.0;
uniform float vignette_strength : hint_range(0.0, 1.0) = 0.28;
uniform float vignette_softness : hint_range(0.1, 1.0) = 0.55;
uniform float gloom_strength : hint_range(0.0, 1.0) = 0.0;
uniform float impact_amount : hint_range(0.0, 1.0) = 0.0;
uniform float impact_invert : hint_range(0.0, 1.0) = 0.0;
uniform vec4 impact_accent : source_color = vec4(0.96, 0.72, 0.25, 1.0);
uniform vec2 impact_focus = vec2(0.5, 0.46);
uniform float aspect = 1.7777;

void fragment() {
	vec4 tex = texture(TEXTURE, UV);
	float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));

	// 1. Optional desaturation (defeat / tense moments)
	vec3 col = mix(tex.rgb, vec3(lum), desaturate);

	// 2. Smooth split-tone color grading (Golden Hour vs Cool Defeat Blue)
	vec3 tinted = col * grade_tint.rgb;
	vec3 split_col = mix(shadow_tint.rgb, highlight_tint.rgb, smoothstep(0.14, 0.88, lum));
	vec3 graded = mix(tinted, split_col, grade_strength * 0.30);
	col = mix(col, graded, grade_strength);

	// 3. Vertical anime gloom lines at top of frame (defeat / dread)
	if (gloom_strength > 0.001) {
		float top_mask = smoothstep(0.56, 0.0, UV.y);
		float wave_a = sin(UV.x * 168.0 + sin(UV.x * 27.0) * 1.6) * 0.5 + 0.5;
		float wave_b = sin(UV.x * 94.0 - time_sec * 1.2) * 0.5 + 0.5;
		float streak = smoothstep(0.60, 0.92, wave_a * 0.72 + wave_b * 0.28) * top_mask;
		float pulse = 0.84 + 0.16 * sin(time_sec * 2.8 + UV.x * 14.0);
		vec3 gloom_ink = vec3(0.05, 0.09, 0.20);
		col = mix(col, gloom_ink, streak * gloom_strength * 0.66 * pulse);
	}

	// 4. Soft cinematic lens vignette
	vec2 vig_uv = (UV - vec2(0.5)) * vec2(1.14, 1.0);
	float dist = length(vig_uv);
	float vig_edge = clamp(0.78 - vignette_softness * 0.42, 0.22, 0.75);
	float vig = smoothstep(vig_edge, 0.95, dist);
	col = mix(col, shadow_tint.rgb * 0.28, vig * vignette_strength);

	// 5. High-contrast Monochrome + Accent Anime Impact Frame
	if (impact_amount > 0.001) {
		vec3 cream = vec3(1.0, 0.961, 0.863);
		vec3 ink = vec3(0.141, 0.078, 0.055);
		vec3 hi_col = mix(cream, ink, impact_invert);
		vec3 lo_col = mix(ink, cream, impact_invert);
		float contrast_mask = smoothstep(0.40, 0.54, lum);
		vec3 mono = mix(lo_col, hi_col, contrast_mask);

		vec2 d = UV - impact_focus;
		d.x *= aspect;
		float r = length(d);
		float ang = atan(d.y, d.x);
		float burst = smoothstep(0.74, 0.96, abs(sin(ang * 14.0 + time_sec * 3.0)));
		float radial_mask = smoothstep(0.12, 0.34, r);
		mono = mix(mono, impact_accent.rgb, burst * radial_mask * 0.76);
		col = mix(col, mono, impact_amount);
	}

	COLOR = vec4(col, tex.a);
}
