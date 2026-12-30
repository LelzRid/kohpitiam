shader_type canvas_item;
render_mode unshaded;

// KOHPITIAM Batch A — Lightweight GL-Compatibility Radial Anime Speedlines
uniform float time_sec = 0.0;
uniform float intensity : hint_range(0.0, 1.0) = 0.0;
uniform vec2 focus_uv = vec2(0.5, 0.44);
uniform vec4 line_color : source_color = vec4(1.0, 0.93, 0.74, 0.88);
uniform float line_density : hint_range(16.0, 96.0) = 46.0;
uniform float inner_radius : hint_range(0.10, 0.65) = 0.30;
uniform float speed = 10.0;
uniform float aspect = 1.7777;

float hash11(float p) {
	p = fract(p * 0.1031);
	p *= p + 33.33;
	p *= p + p;
	return fract(p);
}

void fragment() {
	if (intensity <= 0.001) {
		COLOR = vec4(0.0);
	} else {
		vec2 d = UV - focus_uv;
		d.x *= aspect;
		float r = length(d);
		float ang = atan(d.y, d.x);

		// Discretize radial wedges with slight organic temporal jitter
		float wedge_f = (ang + 3.14159265) / 6.2831853 * line_density;
		float wedge_id = floor(wedge_f);
		float wedge_local = abs(fract(wedge_f) - 0.5) * 2.0;

		float rnd = hash11(wedge_id + floor(time_sec * speed) * 0.37);
		float thick = mix(0.12, 0.42, rnd);
		float radial_start = inner_radius + (rnd - 0.5) * 0.14;
		float radial_mask = smoothstep(radial_start, radial_start + 0.24, r);

		float streak = smoothstep(thick, thick * 0.15, wedge_local);
		float flicker = 0.65 + 0.35 * sin(time_sec * speed * 1.4 + wedge_id * 2.1);
		float alpha = streak * radial_mask * flicker * intensity * line_color.a;

		COLOR = vec4(line_color.rgb, clamp(alpha, 0.0, 1.0));
	}
}
