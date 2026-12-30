shader_type canvas_item;

uniform vec2 viewport_size = vec2(1280.0, 720.0);
uniform vec4 hole_rect = vec4(100.0, 100.0, 200.0, 120.0);
uniform float hole_radius = 12.0;
uniform float feather_px = 1.8;
uniform vec4 veil_color : source_color = vec4(0.04, 0.025, 0.015, 0.78);

float sd_rounded_box(vec2 p, vec2 b, float r) {
	vec2 q = abs(p) - b + vec2(r);
	return min(max(q.x, q.y), 0.0) + length(max(q, vec2(0.0))) - r;
}

void fragment() {
	vec2 px = UV * viewport_size;
	vec2 half_sz = max(hole_rect.zw * 0.5, vec2(1.0));
	vec2 center = hole_rect.xy + half_sz;
	float r = clamp(hole_radius, 0.0, min(half_sz.x, half_sz.y));
	float d = sd_rounded_box(px - center, half_sz, r);
	float mask = smoothstep(0.0, max(0.5, feather_px), d);
	COLOR = vec4(veil_color.rgb, veil_color.a * mask);
}
