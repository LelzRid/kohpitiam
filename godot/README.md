# KOHPITIAM: The Business Analyst Tycoon (Godot 4.8 Edition)
**Big Ambitions × Edisi Realitas Usaha Indonesia** — Versi Native **Godot Engine 4.8** dengan paritas penuh versi Web!

## Cara Cepat Membuka & Bermain
Godot 4.8 sudah terpasang portabel di `C:\Users\PF3VT\Games\tools\godot\`. Kamu cukup klik ganda salah satu file berikut:
- **`MAIN_GODOT.bat`** → Langsung mainkan game KOHPITIAM di Godot 4.8!
- **`BUKA_EDITOR.bat`** → Buka proyek ini di **Godot 4.8 Editor** untuk lanjut develop scene/script.

## Struktur Modular Proyek
- **Autoloads (`scripts/autoload/`)**: `BalanceConfig`, `LayoutConfig`, `GameData`, `GameState`, `SoundFX`, `ScoreboardStore`.
- **Scenes Modular (`scenes/screens/` & `scenes/ui/`)**: `title_screen.tscn`, `story_screen.tscn`, `prep_screen.tscn`, `ops_screen.tscn`, `report_screen.tscn`, `ending_screen.tscn`, `dashboard_modal.tscn`, `journal_modal.tscn`, `gallery_modal.tscn`, `scoreboard_modal.tscn`, `minigame_overlay.tscn`, `tutorial_overlay.tscn` — semua dirangkai di `scenes/main.tscn`.
- **7 Tab Persiapan Pagi (`scripts/prep/`)**: Tugas BA, Pasar Bahan Fluktuatif, Harga & BEP, Lab Strategi & Kebijakan, Interior Floorplan 7×3, HR Karyawan (Stamina/Moral/Peran), serta Ekspansi Peta Kota, Cabang, Bank & R&D Menu.
- **Aset Lengkap (`assets/`)**: 4 Background `.webp`, 11 Portrait karakter, 11 Cutout standee cutscene, dan 5 BGM `.mp3` VIP Streamer.
- **12 Minigame**: 7 Krisis Story Mode (Hari 1–7) + 5 Krisis Endless Hardcore (*Espresso Rush, Sidak BPOM, QRIS Palsu, Mati Lampu, Flash Viral*).

## Tes Otomatis Headless
```powershell
& C:\Users\PF3VT\Games\tools\godot\Godot_v4.8-stable_win64_console.exe --headless --path C:\Users\PF3VT\Games\kohpitiam_godot res://scenes/test_runner.tscn
```
