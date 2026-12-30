# KOHPITIAM — Parity Audit (Web Terbaru vs Godot 4.8)

> **Sumber Kebenaran (Read-Only):** `c:\Users\PF3VT\Games\kohpitiam\` (~38.646 baris JS + 5.813 baris CSS + 214 baris HTML + 440 baris Python SQLite API + 32 aset art/audio)  
> **Target Porting:** `c:\Users\PF3VT\Games\kohpitiam_godot\` (Godot **4.8 stable**, renderer `GL Compatibility`, **53 file `.gd`** / **~23.908 baris GDScript**, **15 `.tscn`**, **8 autoloads**, **11 file JSON terverifikasi SHA-256**, **3 font `.ttf`**, **32 aset art/audio Web** + **41 aset WAV offline ter-import `.wav.import`**)  
> **Tujuan Dokumen:** Ringkasan jujur dan mutakhir lapis demi lapis antara versi Web dan port Godot 4.8 setelah penyelesaian seluruh batch porting + audit perbaikan bug/dead-code terbaru.

---

## Ringkasan Status Paritas Global

| Lapisan | Web Terbaru (`kohpitiam/`) | Godot Saat Ini (`kohpitiam_godot/`) | Tingkat Paritas Jujur |
| :--- | :--- | :--- | :--- |
| **1. Data & Konfigurasi** | 6 file data/config + `baGlossary.js` + `tutorialScripts.js` + `minigameCutsceneScripts.js` + `cutsceneEngine.js` | **11 file JSON** diekspor via `tools/export_web_data.mjs` + SHA-256 `_export_manifest.json` + autoload `BalanceConfig`, `LayoutConfig` (`NAV_GRID` 33×11), `BaGlossary` (8 istilah), `GameData` (11 pool Endless, 6 VIP chatter, 11 Ending `scene_theme`) | **~99%** (single-source-of-truth JSON diverifikasi 100% via `--verify` & `verify_manifest_integrity()`) |
| **2. Engine & Logika** | `state.js` + `simulation.js` + `main.js` | `game_state.gd` + `kopitiam_world.gd` (1.837 baris world) + `main.gd` (641 baris) — A* 33×11, Staff Delivery State Machine, tempo 15 mnt/dtk, `pause_locks`, 2× VIP Endless, Cash Waterfall 100% terrekonsiliasi, What-If katalog, Save v8 + phase snapshot, pool Endless 11 kandidat + anti-repeat `last_endless_mg_id`, promosi tab `interior` Sandbox H1 | **~98%** (seluruh rumus inti & skenario golden JS==Godot cocok 1:1 di test suite) |
| **3. Aset Visual & Tipografi** | 32 aset art/audio + 3 Google Fonts + `pixelArtAtlas.js` + `manifest.json` | 32 aset identik (hash SHA-256 cocok) + 3 font `.ttf` bundled (`PressStart2P-Regular`, `SpaceGrotesk`, `JetBrainsMono`) + `kopitiam_theme.tres` + `PixelAtlas` (ikon 16×16, bahan, menu, 64×64 VIP baker) + `manifest.json` loader + `CinemaFx` lip-sync & 6 emosi | **~92%** (seluruh aset, font, pixel icon, & lip-sync aktif; beberapa efek CSS/filter browser direplikasi prosedural di CanvasItem) |
| **4. Audio (BGM + SFX)** | `audio.js`: 17 track BGM + crossfade + ducking + 30+ SFX | `sound_fx.gd` (780 baris) + `bgm_synth.gd` (561 baris): 17 track (5 MP3 VIP + 12 BGM WAV offline PCM 16-bit `LOOP_FORWARD` mulus) + 29 SFX WAV offline + dual-deck crossfade + BGM ducking + 8-voice SFX pool + fallback synth; **41/41 WAV memiliki `.wav.import`** dan dimuat lewat `ResourceLoader`/`load()` (aman untuk export `.pck`) | **~98%** (17/17 BGM, 30+ SFX, crossfade, ducking, pitch ladder, dan loop frame-exact) |
| **5. Backend & Save** | `server.py` SQLite API (`/api/health`, `/api/scores`) + `localStorage` fallback (200 entri) + migrasi v8 | `scoreboard_api.gd` (`HTTPRequest` ke `server.py`) + `scoreboard_store.gd` (hybrid SQLite ↔ lokal `user://` maks 200 entri, pencarian `?q=`, `last_player_name`, badge alasan gagal) + migrasi save v8 & rollback anti-save-scum | **~97%** (skema payload camelCase & fallback offline identik; bergantung pada `server.py` bila ingin sinkronisasi SQLite lokal) |
| **6. Layar UI & UX** | 7 tab Prep (2 grup) + 8 grafik Dashboard/Report + Buku Merah Jurnal + Galeri + Spotlight Tutorial mask | `prep_screen.gd` + 7 tab di `scripts/prep/` (promosi `interior` di Sandbox H1, anti-clip 1024px) + `BaCharts` (8 grafik kanvas) + `DashboardModal` + `ReportScreen` + `JournalModal` + `GalleryModal` + `EndingScreen` (11 tema animasi) + `TutorialOverlay` (GPU shader `spotlight_cutout.gdshader`, 9 tur / 31 langkah live, auto-scroll, auto-pause ops) | **~95%** (seluruh alur, grafik, dan spotlight berfungsi penuh; micro-styling ringan menyesuaikan layout native Control Godot) |
| **7. Cutscene & 12 Minigame** | 9 opening/climax cutscene (`day7_pre_duel`) + 24 post-minigame storyboards + 12 minigame kanvas | 9 opening/climax cutscene (`story_cutscenes.json`, Title Card, AUTO/LOG, Choice Hati/Data) + 24/24 post-minigame Win/Lose storyboards (`minigame_cutscenes.json`) + `CinemaFx` (8 manpu, multi-shot camera, eye cut-in, showdown) + **12/12 minigame modular** (`scripts/minigames/`, 5.917 baris) + `MinigameOverlay` bersih (68 baris) + `DevLauncher` aktif | **~96%** (seluruh 12 mekanik minigame, dilema kalah, dan 33 cutscene terimplementasi & teruji otomatis) |

---

## Detail Audit Per Lapisan

### 1. Struktur Proyek & Engine (`project.godot`)
- **Versi Engine:** `config_version=5`, Godot **4.8 stable** (`GL Compatibility`), viewport `1280×720` (`canvas_items`, `expand`), `default_texture_filter=0` (Nearest).
- **Autoloads terdaftar (8):** `BalanceConfig`, `LayoutConfig`, `BaGlossary`, `GameData`, `GameState`, `SoundFX`, `ScoreboardApi`, `ScoreboardStore`.
- **Scenes (15):** `scenes/main.tscn`, `scenes/dev_launcher.tscn`, `scenes/test_runner.tscn`, 6 scene di `scenes/screens/`, 6 scene di `scenes/ui/`.
- **Skrip (53 `.gd`, ~23.908 baris):** `autoload` (8), `audio` (1), `data` (2), `minigames` (14), `prep` (7), `render` (2), `screens` (6), `ui` (8), `world` (2), `tools` (1), `tests` (1), `main.gd` (1).
- **Binary Godot lokal:** `C:\Users\PF3VT\Games\tools\godot\Godot_v4.8-stable_win64.exe` dan `_console.exe` (`4.8.stable.official`).

### 2. Data & Konfigurasi (JSON-Driven Parity)
- Seluruh data diekspor otomatis dari `kohpitiam/` (read-only) ke `kohpitiam_godot/data/` melalui `tools/export_web_data.mjs` dan diverifikasi hash SHA-256 oleh `_export_manifest.json`:
  - `balance_config.json` (20 seksi), `layout_config.json` (`NAV_GRID` 33×11, 10 queue slots, 8 staff spots), `catalogs.json` (6 bahan, 18 furnitur, 7 staf HR, 16 menu, 3 kebijakan, 3 cabang, 2 pinjaman, 3 tier supplier, 4 persona, 6 VIP streamer, 5 profil bond), `days_config.json` (7 hari Story + **11 kandidat `endless_minigame_pool`**), `endings.json` (11 ending + `scene_theme`), `achievements.json` (12 trofi), `ba_glossary.json` (8 istilah), `tutorials.json` (9 tur / 31 langkah dinamis), `minigame_cutscenes.json` (24 storyboard Win/Lose), `story_cutscenes.json` (9 skrip opening/prolog/`day7_pre_duel`), `ui_texts.json`.
  - `_parity_golden_scenarios.json` dipakai untuk menguji paritas angka JS vs GDScript secara lintas-runtime.

### 3. Engine, Operasional & Alur `main.gd`
- **Ekonomi & Analitik (`game_state.gd`):** HPP dine-in/take-out + `portion_sop` + diskon Pak Hok & Roaster, BEP termasuk pro-rata sewa cabang & Endless mingguan, Cash Waterfall 100% terrekonsiliasi (`SUM(steps) == kas - kas_start`), What-If berbasis katalog & persona, pinjaman bank multi-kontrak dengan pelunasan avalanche + tie-break `taken_day`, 5 Character Bond perks, 11 Ending + anti-exploit Net Cash, migrasi save v8 & anti-save-scum phase snapshot (`day_start_snapshot`, `pre_ops_snapshot`).
- **Simulasi Operasional (`kopitiam_world.gd`):** Pathfinding A* 33×11 anti-tembus furnitur, Staff Delivery State Machine (left/right/floor), tempo 15 menit/detik, multi-reason `pause_locks`, 2× VIP Endless (09:25 & 14:15) dengan live chatter/reactions, Rush Hour cut-in (`JAM SIBUK!!`), Fokus Seduh terarah (`focused_customer_id`), confetti, serta layering counter Pak Hok & Awen anti-sink.
- **Alur Endless & Prep (`main.gd` + `prep_screen.gd`):**
  - Sandbox Hari 1 saat ruko kosong otomatis mempromosikan tombol tab `Interior` ke baris **Prioritas Hari Ini** dan langsung membuka tab `"interior"` (beserta tur `"prep_interior"`), persis `js/ui/prep/index.js`.
  - Pool krisis Endless memuat seluruh **11 kandidat** (`day1_banner` s.d. `day6_audit` + 5 `endless_*`) dengan filter `last_endless_mg_id` agar minigame tidak berulang 2 hari berturut-turut, serta key lookup aman `endless_trigger`/`endlessTrigger`.
  - Konsekuensi seluruh 11 minigame (termasuk `day1_banner`..`day6_audit` saat muncul di mode Sandbox) menyamakan seluruh `day_modifiers` dengan Web (`banner_win_boost`, `bryan_banner_penalty`, `jukir_penalty`, `ormas_banner`, `morning_menu_locked`, `contaminated_today`, `half_tables_blocked`, `espresso_boost/penalty`, `bpom_bonus`, `flash_viral_boost/penalty`), memperbarui `endless_minigames_played/won` & `pending_endless_mg_id`, serta menjaga agar flag Story-only (`ormas_failed_count`, `paid_upeti`, `served_contaminated`) tidak ikut termutasi di Sandbox.

### 4. Audio (17 Track BGM + 30+ SFX + Export `.pck` Ready)
- **Aset ter-import:** 5 MP3 VIP + **12 BGM WAV offline** (`assets/audio/bgm/bgm_*.wav` + `.wav.import` dengan `compress/mode=0` PCM 16-bit lossless & `edit/loop_mode=1` `LOOP_FORWARD`) + **29 SFX WAV offline** (`assets/audio/sfx/sfx_*.wav` + `.wav.import`). Total **41/41 WAV** memiliki `.wav.import`.
- **Pemuatan `.pck`-safe (`sound_fx.gd`):** `_load_wav_file()` memprioritaskan `ResourceLoader.exists()` + `load()` terlebih dahulu (sehingga build export `.pck` tetap berjalan mulus tanpa file `.wav` mentah), sambil mempertahankan fallback `AudioStreamWAV.load_from_file()` untuk environment dev/unimported serta perhitungan `loop_end` berbasis sample frames yang akurat untuk PCM maupun format terkompresi.

### 5. Cutscene, 12 Minigame Modular & Dev Launcher
- **Cutscene:** 9 opening/prolog/`day7_pre_duel` + 24 post-minigame Win/Lose storyboards diputar oleh `StoryScreen` + `CinemaFx` (8 manpu, multi-shot camera, Persona eye cut-in, beat pause, lip-sync, AUTO/LOG, Choice Hati/Data).
- **12 Minigame Modular (`scripts/minigames/`):**
  1. `day1_banner.gd` — 3-layer shopfront canvas, potong 4 tali + drag-and-drop papan chalkboard.
  2. `day2_jukir.gd` — kanvas jalan 3×3 kendaraan, pop-up Jukir vs Warga/Ojol, bonk smear & combo.
  3. `day3_ormas.gd` — panggung debat, counter klaim Rp1.200.000 real-time, kartu bukti netral + dilema kalah.
  4. `day4_traffic.gd` — puzzle rotasi jalan 5×5 + pecahkan barikade macet + BFS rute + diorama pikap.
  5. `day5_rats.gd` — kanvas gudang + sapu tikus + dilema kalah (*buang 50%* vs *tetap sajikan*).
  6. `day6_audit.gd` — meja kayu + 2 dokumen side-by-side + kaca pembesar + 8 zona forensik (5 palsu + 3 decoy) + hint.
  7. `day7_duel.gd` — sidang Bank Nusantara 3 ronde data live (HPP %, Margin %, Solvabilitas %), 4 kartu dinamis, Jeda Baca 15 dtk, Hint Rumus Gratis.
  8. `endless_espresso_rush.gd` — tekanan ketel + scaling mingguan + combo & game-feel shake/flash.
  9. `endless_bpom_inspect.gd` — rak dapur 12 item (7 buruk + 5 bersih) + penilaian Grade higienis.
  10. `endless_fake_qris.gd` — inspeksi 5 struk layar HP QRIS forensik (min 4 benar).
  11. `endless_blackout.gd` — panel 6 sekring MCB trip acak + engkol genset hingga 100%.
  12. `endless_flash_viral.gd` — panggung live FYP + rakit 5 urutan pesanan kilat + counter penonton.
- **Registry & Dev Tools:** `scripts/ui/minigame_overlay.gd` sudah dibersihkan dari ~600 baris dead legacy code (kini 68 baris bersih, 100% registry modular), dan `scripts/tools/dev_launcher.gd` sudah diperbaiki path overlay-nya ke `res://scenes/ui/minigame_overlay.tscn` sehingga seluruh 12 tombol `Play MG`, 9 Opening/Climax, dan 24 Post-Minigame berjalan normal.

---

## Ringkasan Perbaikan Audit Terbaru (Sesi Ini)
1. **Broken Path `DevLauncher` & Draw Fix:** Memperbaiki `res://scenes/modals/minigame_overlay.tscn` → `res://scenes/ui/minigame_overlay.tscn` di `scripts/tools/dev_launcher.gd` serta menambahkan properti `GameFeelState.shake_offset` dan alias `GameFeelState.draw_all()` di `scripts/minigames/minigame_visual_kit.gd` agar seluruh 12 tombol `Play MG` dan `_draw_stage()` berjalan mulus tanpa satu pun script error.
2. **Paritas `main.gd` & `prep_screen.gd`:**
   - Mempromosikan & membuka tab `interior` secara otomatis di Sandbox Hari 1 saat ruko kosong (selaras dengan `js/ui/prep/index.js`).
   - Memperluas `ENDLESS_MINIGAME_POOL` di `tools/export_web_data.mjs` + `data/days_config.json` + `data/_export_manifest.json` dari 5 menjadi **11 kandidat** (`day1_banner`..`day6_audit` + 5 `endless_*`), menambahkan filter anti-repeat `last_endless_mg_id`, memperbaiki key lookup `endless_trigger`/`endlessTrigger`, serta menyamakan seluruh `day_modifiers` & isolasi flag Story-only untuk mode Sandbox.
3. **Pembersihan Dead Code:** Menghapus ~617 baris handler legacy & variabel tak terpakai di `scripts/ui/minigame_overlay.gd`.
4. **Import 41 Aset WAV & Seamless Loop:** Menjalankan headless import untuk 12 BGM WAV (lossless PCM 16-bit + `LOOP_FORWARD`) dan 29 SFX WAV (`41/41` `.wav.import`), serta memprioritaskan `ResourceLoader`/`load()` di `sound_fx.gd` demi kompatibilitas export `.pck`.
5. **Verifikasi Otomatis:** Menambahkan test regresi menyeluruh di `scripts/tests/run_godot_tests.gd` dan memverifikasi kelulusan penuh via Godot 4.8 CLI headless.
