# KOHPITIAM: The Business Analyst Tycoon

Monorepo resmi untuk **KOHPITIAM: The Business Analyst Tycoon** — mencakup versi Web dan port native **Godot 4.8 (`gl_compatibility`)**.

## Struktur Folder

- [`web/`](./web/) — Versi Web HTML5/JS asli (lengkap dengan aset, data, minigame, dan konfigurasi Vercel).
- [`godot/`](./godot/) — Port native Godot 4.8 (`gl_compatibility`) dengan upgrade visual & penyutradaraan native:
  - **Batch A**: Cutscene Anime (`Camera2D`, 3-layer parallax, letterbox, shader color grading + impact frame + speedlines, `GPUParticles2D`, blink & lip-sync) + grafik BA (`ba_charts.gd`).
  - **Batch B**: `NativeStageRig` + hitstop shader + `GPUParticles2D` + `Camera2D` shake (Day 1–3).
  - **Batch C**: Pencahayaan 2D native `PointLight2D` & `CanvasModulate` + Hint 2 tingkat tanpa bocoran (Day 4–7).
  - **Batch D**: 5 Minigame Endless native (Blackout senter + kilat, Fake QRIS glitch & UV scanner shader, BPOM kaca pembesar + spora/kilau, Flash Viral flash kamera + komentar, Espresso Rush uap + combo glow).
