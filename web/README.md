# KOHPITIAM: The Business Analyst Tycoon
**Big Ambitions × Edisi Realitas Usaha Indonesia** — 2D Pixel Art Business Management Simulation / Satirical Narrative Tycoon.

## Cara Menjalankan
```powershell
cd c:\Users\PF3VT\Games\kohpitiam
python server.py
```
Atau jalankan langsung `MAIN_KOHPITIAM.bat` (otomatis menyalakan server lokal + API SQLite Papan Skor di `/api/health` & `/api/scores` serta membuka **http://localhost:8080** di browser desktop).

## 2 Mode Permainan
1. **📖 Story Mode (7 Hari Selamatkan Kedai Hok Seng)**: Mengikuti penuh GDD 7 hari cerita, target cicilan bank Rp5.000.000, 7 Minigame Subuh/Bank, 6 BA Task harian, dan **Pohon 11 Ending**.
2. **♾️ Mode Endless / Sandbox (Big Ambitions Style)**: Main bebas tanpa batas hari! Mulai dari ruko kosong + modal awal bantuan Paman Hok Rp4.200.000 + 1 Meja Marmer di gudang, bayar sewa ruko mingguan progresif (mulai **Rp1.150.000/minggu**, naik +15% per minggu dibulatkan kelipatan Rp50.000), hadapi 5 krisis minigame Endless tambahan, dan catat skor ke **Papan Skor SQLite lokal**.

## Fitur Utama (GDD + Big Ambitions)
- **🛋️ Beli & Pasang Interior 1-per-1 (Floorplan Builder)**: Beli satuan meja & dekorasi lantai (*Meja Marmer*, *Sofa Rotan Vintage*, *Meja Komunal 4 Kursi*, *Lampion Peranakan*, dll.) ke inventaris lalu **klik & pasang sendiri di petak lantai 7×3 ruko** (bisa diangkat, dipindah, atau dijual kembali 70%). Alat dapur & fasilitas (*Ketel Kopi Pro*, *Mesin Sangrai*, *Toaster Otomatis*, *Kulkas Freezer*, *AC Split 2 PK*, *WiFi & Stop Kontak*, *Booth Ojol*) terpasang otomatis di area dapur, dinding, atau konter.
- **👥 Rekrutmen Karyawan & HR Berbasis Stats**: Pilih sendiri siapa yang direkrut (*Kak Siti, Budi, Rina, Mas Joko, Dinda, Bang Udin, Cici Mei*) berdasarkan **4 Stats (Kecepatan, Kualitas, Layanan, Stamina)** & **Gaji Harian**, latih staf untuk naikkan stats, atau pecat untuk tekan rasio biaya gaji! Setiap karyawan muncul & bekerja langsung di kanvas kedai.
- **📈 Bursa Bahan Mentah Fluktuatif (Harian & Mingguan)**: Bebas pilih jumlah unit yang ingin dibeli untuk tiap bahan mentah (*Biji Kopi, Susu, Roti & Srikaya, Telur, Es & Gula, Cup Plastik*). Harga berubah tiap hari & tiap minggu lengkap dengan **berita pasar**, **% perubahan harga**, **grafik sparkline**, dan **forecast kebutuhan harian vs stok**.
- **📊 Suite Business Analyst Mendalam (`TAB` kapan saja)**:
  - **Kalkulator Break-Even Point (BEP)** harian (`Biaya Tetap ÷ Margin Kontribusi`).
  - **Laporan Laba Rugi (P&L) Lengkap**: Omzet, COGS/HPP, Gross Margin %, Payroll/Labor Cost %, OpEx, Sewa Mingguan, Biaya Siluman (Pungli/Ormas), Dead Stock & Waste, hingga Net Profit %.
- **🎮 12 Minigame (7 Story + 5 Endless) & 11 Ending**: Lengkap dengan Koleksi 11 Ending (Gallery), Papan Skor SQLite Endless (`data/kohpitiam_scores.db`), & auto-save `localStorage`.

## Tes Otomatis Inti
```powershell
cd c:\Users\PF3VT\Games\kohpitiam
node tests/run_core_tests.mjs
```
Menjalankan seluruh pengujian rumus HPP/BEP/Waterfall/What-If, ketercapaian 11 Ending, migrasi save lama (`schemaVersion`), invarian kode, dan validasi live API SQLite (`/api/health` & `/api/scores`).
