shader_type canvas_item;
render_mode unshaded;

// Lightweight GLES3/gl_compatibility smartphone receipt glitch & UV optical scanner shader
// Placed directly over PHONE_SCREEN inside NativeStageRig's isolated SubViewport.

uniform sampler2D screen_tex : hint_screen_texture, filter_nearest;
uniform float time_sec = 0.0;
uniform float uv_scan_y : hint_range(0.0, 1.0) = 0.5;
uniform float glitch_amount : hint_range(0.0, 1.0) = 0.12;
uniform float verdict_flash : hint_range(0.0, 1.0) = 0.0;
uniform vec4 verdict_color : source_color = vec4(0.32, 0.72, 0.53, 1.0);

float hash11(float p) {
	p = fract(p * 0.1031);
	p *= p + 33.33;
	p *= p + p;
	return fract(p);
}

void fragment() {
	vec2 uv = UV;
	vec2 suv = SCREEN_UV;

	// Subtle quantized horizontal glitch bands (stronger near UV beam & on fake receipts)
	float row_id = floor(uv.y * 42.0);
	float tick = floor(time_sec * 16.0);
	float rnd = hash11(row_id * 17.3 + tick * 3.7);
	float near_uv = exp(-abs(uv.y - uv_scan_y) * 14.0);
	float active_glitch = glitch_amount * (0.45 + 0.85 * near_uv);
	float tear_mask = step(1.0 - active_glitch * 0.38, rnd);
	float x_shift = (rnd - 0.5) * 0.014 * active_glitch * tear_mask;

	// Subtle RGB chromatic split on tampered/scanned bands
	float chroma = (0.0012 + 0.0045 * active_glitch) * (0.35 + 0.65 * near_uv + 0.7 * tear_mask);
	vec3 col;
	col.r = texture(screen_tex, suv + vec2(x_shift + chroma, 0.0)).r;
	col.g = texture(screen_tex, suv + vec2(x_shift, 0.0)).g;
	col.b = texture(screen_tex, suv + vec2(x_shift - chroma, 0.0)).b;

	// Fine smartphone LCD scanline texture
	float lcd_line = sin(uv.y * 260.0) * 0.5 + 0.5;
	col *= mix(0.965, 1.0, lcd_line);

	// Crisp cyan/violet UV optical scanner beam + soft glowing aura
	float dist_scan = abs(uv.y - uv_scan_y);
	float beam_core = smoothstep(0.012, 0.0, dist_scan);
	float beam_halo = exp(-dist_scan * 18.0);
	vec3 uv_col = mix(vec3(0.22, 0.74, 0.97), vec3(0.75, 0.36, 0.96), clamp(glitch_amount * 1.15, 0.0, 0.65));
	col += uv_col * (beam_halo * 0.24 + beam_core * 0.72);

	// Tamper anomaly magenta/cyan highlight bars when UV scanner passes over fake receipt
	if (tear_mask > 0.5 && active_glitch > 0.18) {
		col = mix(col, vec3(0.92, 0.32, 0.58), 0.22 * active_glitch);
	}

	// Verdict stamp screen wash
	if (verdict_flash > 0.01) {
		col = mix(col, verdict_color.rgb, verdict_flash * 0.38);
	}

	COLOR = vec4(col, 1.0);
}
