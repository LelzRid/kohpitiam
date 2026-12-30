# KOHPITIAM — Parity Roadmap (Porting Penuh Web → Godot 4.8)

> **Aturan Pengerjaan:**
> - `kohpitiam/` bersifat **READ-ONLY** (sumber kebenaran).
> - Semua perubahan dilakukan eksklusif di dalam `kohpitiam_godot/`.
> - **1 item tugas = 1 sesi pengerjaan kecil** yang fokus dan langsung diverifikasi lewat `test_runner.tscn` (headless Godot 4.8).
> - **Maksimal 2 minigame per item tugas.**

---

## Fase A — Fondasi Data, Konfigurasi, Font & Aset Visual

- [x] **A1. Sinkronisasi Penuh Data & Layout (`layout_config.gd`, `game_data.gd`, `ba_glossary.gd`)**
  - Port `NAV_GRID` (33×11 walkability grid) ke `layout_config.gd`.
  - Lengkapi `VIP_STREAMERS` (`chat_reactions`, `chatter`), `DAYS_CONFIG` (`chart_data` Hari 1 & `chips` tone), dan `ENDINGS` (`scene_theme`).
  - Buat `scripts/autoload/ba_glossary.gd` berisi 8 istilah BA + helper tooltip `?`.
  - Buat loader `assets/sprites/manifest.json` di `game_data.gd` untuk dukungan `backgrounds`, `portraits`, `cutouts`, `layers`, `keyCgs`, `portraitSheets`, dan `minigames`.

- [x] **A2. Tipografi Asli & Pixel Icon Atlas (`assets/fonts/`, `pixel_atlas.gd`, `theme_builder.gd`)**
  - Tambahkan font lokal `.ttf` setara/asli (`Press Start 2P`, `Space Grotesk`, `JetBrains Mono`) ke `kohpitiam_godot/assets/fonts/` dan daftarkan di `ThemeBuilder` (heading pixel, UI sans, angka tabular mono).
  - Buat `scripts/render/pixel_atlas.gd` (generator tekstur pixel-art `ImageTexture` 16×16/24×24 crisp nearest-neighbor untuk ikon HUD, bahan mentah, menu, dan minigame — menggantikan emoji mentah yang tidak seragam).

---

## Fase B — Engine Inti, Simulasi A*, & Backend Save/Scoreboard

- [x] **B1. Hardening State, Phase Snapshots & Migrasi Save v8 (`game_state.gd`)**
  - Port `day_start_snapshot`, `pre_ops_snapshot`, `create_phase_snapshot`, `restore_phase_snapshot`, dan `prepare_state_for_save` (aman saat keluar di tengah ops/cutscene/Duel H7).
  - Port `migrate_save_state` lengkap (migrasi save legacy, auto-migrasi upgrade alat dapur dari `placed_furniture` ke `installed_upgrades`, normalisasi karyawan & kontrak bank).
  - Port **`build_cash_waterfall_steps()`** (terrekonsiliasi 100% dengan `kas - kas_start`) dan samakan rumus **`compute_what_if_projection()`** (berbasis bobot persona + parameter `add_branches`).
  - Samakan aturan training HR (`max_sessions_per_day = 1` + `percaya_gain = 1`) dan tie-break pelunasan pinjaman.

- [x] **B2. Simulasi Operasional 1:1 — A* Grid 33×11, Staff Delivery & Tempo (`kopitiam_world.gd`)**
  - Implementasi `build_nav_grid()`, `nearest_walkable_node()`, dan A* / BFS `find_floor_path()` pada grid 33×11 agar pelanggan & staf tidak pernah menembus meja.
  - Implementasi **Animated Staff State Machine** (`init_staff_actors`, `assign_staff_delivery`, `update_staff_actors` — staf lantai berjalan membawa pesanan ke meja) + `awen_state` / `awen_serve_timer`.
  - Samakan kecepatan jam (`15 menit/detik` seperti Web), tambah `pause_locks` multi-alasan, **2× spawn VIP di Endless** (pagi 09:25 + sore 14:15), **live chatter & chat reactions VIP**, **Rush Hour cut-in (`JAM SIBUK!!`)**, **confetti**, dan highlight `focused_customer_id`.

- [x] **B3. Integrasi Backend SQLite API `server.py` + Fallback Lokal (`scoreboard_store.gd`, `scoreboard_modal.gd`)**
  - Upgrade `scoreboard_store.gd` dengan `HTTPRequest` async ke `http://localhost:8080/api/health` dan `/api/scores` (`GET` dengan `limit` & `q`, `POST` submit skor) + timeout & fallback otomatis ke `user://` (maks 200 skor).
  - Simpan & muat `last_player_name`; tambah fitur pencarian nama, indikator sumber (`SQLite` vs `Lokal`), dan badge alasan gagal di `scoreboard_modal.gd` serta preview Juara #1 di `title_screen.gd`.

---

## Fase C — Audio Engine Lengkap (17 Track BGM + 30+ SFX)

- [x] **C1. Procedural Synth BGM Sequencer & Dual-Deck Crossfade (`sound_fx.gd`)**
  - Bangun synthesizer/sequencer prosedural berbasis `AudioStreamGenerator` (polyphonic chords + synth lead + bassline + drum/shaker) atau pre-baked WAV buffer di memori untuk seluruh **12 track BGM prosedural** (`title`, `prep`, `ops`, `ops_rush`, `cutscene_warm`, `cutscene_tension`, `cutscene_court`, `mg_action`, `mg_debate`, `mg_crisis`, `report`, `vip_deankt`).
  - Implementasi dual-deck crossfade (`play_track(track_id)`) antara 12 track prosedural & 5 file `.mp3` VIP + fitur **BGM ducking** (`duck_bgm()`).

- [x] **C2. Katalog 30+ SFX & Voice Blip Karakter (`sound_fx.gd` + integrasi ke semua layar)**
  - Implementasi seluruh SFX dari `audio.js`: `voice_blip(pitch)`, `coin(streak)`, `serve(combo)`, `stamp`, `dramatic`, `gavel_slam`, `impact_hit`, `cg_reveal`, `anime_victory_fanfare`, `anime_record_scratch`, `anime_bass_drop`, `mg_combo`, `mg_success`, `mg_buzz`, `mg_heartbeat`, `mg_whoosh`, `purr`, `achievement`, `anime_cut_in`, `anime_twinkle`, `anime_shock`.
  - Sambungkan pemanggilan track BGM otomatis per fase (`title` → `cutscene_*` → `mg_*` → `prep` → `ops`/`ops_rush`/`vip_*` → `report`).

---

## Fase D — Layar UI & Visualisasi Data 1:1 dengan Web

- [x] **D1. Polish Title Screen, Top HUD & 3 Tab Prioritas Prep (`title_screen.gd`, `ba_task_tab.gd`, `supply_tab.gd`, `pricing_tab.gd`)**
  - Title Screen: dialog konfirmasi timpa save + detail mode/hari/skor pada tombol `▶ LANJUTKAN`.
  - Prep Tab Bar: pisahkan grup visual **Prioritas Hari Ini (3 tab)** vs **Ekspansi Lanjutan (4 tab)** + pasang BA Glossary `?` tooltip.
  - `ba_task_tab.gd`: tambah grafik batang Pareto Hari 1 & chips dampak berwarna (`pos`/`neg`/`info`/`warn`).
  - `supply_tab.gd`: tambah **grafik sparkline tren harga 14 hari** per bahan + stepper jumlah `-5 / +5 / +20` & tombol Beli terpisah.
  - `pricing_tab.gd`: tambah **bar rasio visual Modal Bahan vs Laba Kotor** di bawah 4 KPI tiles.

- [x] **D2. Polish 4 Tab Ekspansi Prep & Layar Operasional (`strategy_tab.gd`, `interior_tab.gd`, `hr_tab.gd`, `empire_tab.gd`, `ops_screen.gd`)**
  - `strategy_tab.gd`: tambah bar diagnostik Kesehatan Kedai (Margin Kotor & Solvabilitas Kas) + detail dampak.
  - `interior_tab.gd`: pastikan katalog 2-kolom & toolbar angkat/jual 70% sinkron dengan pratinjau lantai 7×3 ber-grid bersih.
  - `hr_tab.gd`: tambah progress bar Energi Shift & Moral Kerja berwarna, batas sesi training harian, dan kartu pelamar rapi.
  - `empire_tab.gd` & `city_map_view.gd`: tambah hitung balik modal (ROI) cabang, peta kota bergaya pixel Nusantara yang lebih detail, & tampilan kontrak pinjaman aktif.
  - `ops_screen.gd`: tambah track bar cooldown Fokus Seduh, metrik `Meja Terisi X / Y`, dan bar indikator stok kritis.

- [x] **D3. Visual-First Dashboard BA & Laporan Tutup Buku (`dashboard_modal.gd`, `report_screen.gd`, `scripts/ui/ba_charts.gd`)**
  - Buat modul grafik reusable `scripts/ui/ba_charts.gd`: **Arc Gauge** (Solvabilitas/BEP), **Reconciled Cash Waterfall**, **Smooth Area Chart** margin harian, **Cost Donut Chart**, **Menu Bar Chart**, **BCG Matrix 4 kuadran**, dan **What-If Multi-Day Line Chart**.
  - Samakan layout Dashboard `[TAB]` (ringkasan utama + bagian collapsible "Analisis Lengkap") dan Nightly Report scorecard.

- [x] **D4. Polish Jurnal Merah, Galeri 11 Ending, & Epilog Ending Screen (`journal_modal.gd`, `gallery_modal.gd`, `ending_screen.gd`)**
  - Jurnal: tata letak buku merah Awen + dialog bonus saat Bond perk terbuka + indikator status aktif/nonaktif.
  - Galeri: filter/tab Trofi vs Pohon 11 Ending + bar progres koleksi.
  - Ending Screen: kanvas animasi epilog sesuai 11 `scene_theme` (`golden_heritage`, `cloud_kitchen`, `community_shield`, `ruthless_tycoon`, `gray_satire`, `franchise`, `coffee_cart`, `second_chance`, `exodus`, `bryan_takeover`, `red_seal`).

- [x] **D5. Spotlight Guided Tutorial Engine 1:1 (`tutorial_overlay.gd`, `tutorial_scripts.gd`)**
  - Port penuh `tutorialScripts.js` (9 tur, 29 langkah dengan angka live dinamis dari `GameState`).
  - Bangun **true Spotlight Hole Cutout Mask** (overlay gelap dengan lubang transparan tepat mengelilingi `Control.get_global_rect()` atau `canvasRect` sub-region) + **animated pixel pointer cursor** + `compute_spotlight_layout()` anti-tumpang tindih + `allow_target_click`.

---

## Fase E — Sinematografi Cutscene & 24 Storyboard Pasca-Minigame

- [x] **E1. Upgrade Cutscene Director — Multi-Shot Camera, Manpu, Ekspresi & `day7_pre_duel` (`story_screen.gd`, `cinema_fx.gd`)**
  - Tambah **manpu anime icons** (`sparkle`, `anger_vein`, `sweatdrop`, `shock_bolts`, `menacing`, `heart`, `gloom_lines`, `exclaim`), **multi-shot camera** (`closeup_left/right`, `dutch_villain`, `clash`, `hero_rise`, `spotlight`), **Persona eye cut-in**, **diagonal showdown**, **beat pauses**, dan voice blip saat typewriter.
  - Tambahkan **Cutscene Klimaks `day7_pre_duel`** sebelum Sidang Bank Hari 7.

- [x] **E2. Port 24 Cutscene Pasca-Minigame Win/Lose (`minigame_cutscene_scripts.gd` + `story_screen.gd`)**
  - Port seluruh 12×2 = **24 storyboard reaksi menang/kalah** dari `minigameCutsceneScripts.js` (opening impact, cut-in, camera pan/zoom, screen cracks/desaturate saat kalah, selebrasi & partikel saat menang).
  - Hubungkan alur: `Minigame Selesai → Cutscene Pasca-Minigame (Win/Lose) → Konsekuensi → Prep/Ending`.

---

## Fase F — Porting 1:1 Seluruh 12 Minigame (Maksimal 2 Minigame per Tugas)

- [x] **F1. Minigame Visual Kit & Shared HUD (`scripts/minigames/minigame_visual_kit.gd`, `minigame_shared.gd`)**
  - Buat komponen kanvas reusable: timer bar urgent + heartbeat, diegetic combo meter, float popups, stage shake, monochrome impact frame, smear effects, outcome banner, dan arsitektur modular 1 file per minigame di `scripts/minigames/`.

- [x] **F2. Story Minigame 1 & 2 (`day1_banner.gd` & `day2_jukir.gd`)**
  - `day1_banner.gd`: Kanvas toko 3-layer, 4 ikatan tali fisik yang jatuh saat dipotong, **drag-and-drop papan chalkboard** ke zona target trotoar, scissor smear & impact frame.
  - `day2_jukir.gd`: Kanvas parkiran 3×3 dengan kendaraan 3-tone (motor/mobil), animasi pop-up Jukir vs Engkong/Ojol, bonk smear, exhaust puffs & combo meter.

- [x] **F3. Story Minigame 3 & 4 (`day3_ormas.gd` & `day4_traffic.gd`)**
  - `day3_ormas.gd`: Panggung duel visual + nominal Rp1.200.000 turun real-time, 4 kartu bukti legal netral, gavel smear, Team Rocket twinkle, & pilihan dilema saat kalah.
  - `day4_traffic.gd`: **Puzzle rotasi ubin jalan 5×5 asli** (straight/corner/block + barikade macet yang bisa dihancurkan + BFS rute hijau + diorama kedai kanan + animasi pikap melaju sampai garis finis!).

- [x] **F4. Story Minigame 5 & 6 (`day5_rats.gd` & `day6_audit.gd`)**
  - `day5_rats.gd`: Kanvas gudang detail + tikus animasi bergerak + kursor sapu + bonk smear + **pilihan dilema saat kalah** (*Buang 50% stok* vs *Tetap sajikan terkontaminasi* yang memicu flag Ending!).
  - `day6_audit.gd`: Kanvas meja kayu + 2 dokumen aged-ledger side-by-side + **kaca pembesar** + 8 zona inspeksi klik langsung (5 pemalsuan asli + 3 umpan) + tombol hint.

- [x] **F5. Story Minigame 7 (`day7_duel.gd`) — Sidang Final Bank Nusantara**
  - Panggung sidang Bank Nusantara penuh (Awen vs Bryan & Bu Ratna), **3 ronde data asli (`avg_hpp_ratio`, `avg_gross_margin`, `solvency_ratio`)**, 4 kartu distraktor dinamis (`build_distinct_percent_options`), **Jeda Baca 15 detik**, **Hint Rumus Gratis**, panel metrik kunci, feedback penjelasan 2,8 detik, & gavel slam.

- [x] **F6. Endless Minigame 1 & 2 (`endless_espresso_rush.gd` & `endless_bpom_inspect.gd`)**
  - `endless_espresso_rush.gd`: Panggung mesin espresso + tekanan uap + scaling minggu + combo meter + shake/flash.
  - `endless_bpom_inspect.gd`: Kanvas rak dapur inspeksi BPOM tanpa bocoran warna tombol (deteksi visual jamur/basi vs bahan segar) + scaling durasi per minggu.

- [x] **F7. Endless Minigame 3 & 4 (`endless_fake_qris.gd` & `endless_blackout.gd`)**
  - `endless_fake_qris.gd`: Visual layar HP bukti QRIS + detail struk/jam/nama merchant/status mutasi yang harus diaudit nyata.
  - `endless_blackout.gd`: Visual ruang genset gelap + senter/indikator daya + sekring trip interaktif + engkol klik/SPASI.

- [x] **F8. Endless Minigame 5 (`endless_flash_viral.gd`) & Verifikasi End-to-End Akhir**
  - `endless_flash_viral.gd`: Panggung pesanan viral medsos FYP dengan ikon bahan visual, antrean live, & combo meter.
  - Perluas `run_godot_tests.gd` agar menguji seluruh invarian `tests/run_core_tests.mjs` (Cash Waterfall terrekonsiliasi, A* pathfinding, 11 Ending, 12 Minigame, Save migration v8, & SQLite API fallback) sampai **100% PASS**.
