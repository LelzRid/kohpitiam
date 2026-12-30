# GDD: KOHPITIAM - The Business Analyst Tycoon

## 1. Konsep Inti & Tujuan Pemain
Game simulasi manajemen kedai kopi lokal dan analisis bisnis berbasis web (HTML5 Canvas 2D + ES Modules + backend SQLite lokal via `server.py`). Pemain berperan sebagai pengelola sekaligus Business Analyst yang mempertahankan dan mengembangkan Kohpitiam dari krisis harian hingga audit akhir bank.

- **Story Mode (7 Hari):** Bertahan dari konflik operasional dan bisnis lokal sampai Sidang Bank Hari 7 (`day7_pre_duel` ke `day7_duel`) untuk membuka salah satu dari 11 Ending yang jujur terhadap metrik kas bersih (setelah utang bank), reputasi (`percaya`), dan kualitas data (`data`).
- **Mode Endless / Sandbox:** Mengelola arus kas, fluktuasi harga bahan, ekspansi cabang, dan krisis acak selama mungkin untuk mencetak skor di papan skor SQLite (`/api/scores`).
- **Ruang Lingkup Proyek Aktif:** Hanya folder `kohpitiam/`. Folder `kohpitiam_godot/` adalah arsip lama dan tidak ikut diubah.

## 2. Alur Loop Utama (4 Fase per Hari)
1. **Subuh 05:30:** `rollDailyMarket()` memperbarui harga 6 bahan mentah.
   - Story: Cutscene pembuka hari, minigame wajib (Hari 1 sampai 6), cutscene komedi pasca-minigame, lalu konsekuensi finansial/stat.
   - Endless: Hari 1 intro Paman Hok, Hari 2+ peluang krisis acak dari `rollEndlessMinigame()` (nilai peluang diatur di `balanceConfig.js`).
2. **Persiapan Pagi (Prep):** Pemain mengatur Tugas BA (Story), Lab Strategi & 3 Tuas Kebijakan, belanja bahan, tata ruang grid `7x3` dan alat dapur otomatis, HR & marketing, cabang/bank/R&D, serta harga menu & analisis BEP.
   - **Standar UX:** Tab dibuka bertahap atau diberi label jelas (`Wajib` vs `Opsional`) di Hari 1 sampai 2 agar pemain baru tidak tenggelam di 7 tab sekaligus.
3. **Operasional Real-Time (06:30 sampai 17:00, Hari 7 sampai 12:00):** Simulasi pelanggan via pathfinding A*, antrean konter terpadu, dine-in/take-out, dan kunjungan VIP YouTuber Live (09:25, serta 14:15 di Endless).
   - **Standar Game Feel:** Klik pemain adalah aksi aktif ber-cooldown (barista boost / percepat seduhan) yang tetap menghargai stats karyawan dan mesin dapur, bukan instant-serve 0 detik tanpa batas.
4. **Tutup Buku & Evaluasi:** Memotong OpEx, gaji, bunga bank per kontrak, sewa mingguan, menghitung laba cabang, waste bahan basi, menyimpan progres dengan versi skema (`schemaVersion`), dan menampilkan laporan malam dengan arus kas Waterfall yang seimbang 100% terhadap perubahan kas riil.

## 3. Sistem Inti & Standar Kualitas
- **Akuntansi & Analitik BA (Wajib Konsisten):**
  - Semua kas masuk dan keluar tercatat di satu jalur transaksi agar P&L, Waterfall, BEP, dan What-If selalu cocok.
  - `portionSop` wajib sinkron antara HPP dan pengurangan stok fisik.
  - Bonus tunai VIP dipisahkan dari omzet makanan/minuman agar rasio HPP% dan Labor Cost% tidak bias.
  - Utang bank (`bankDebt`) memiliki plafon, bunga terkunci per kontrak pinjaman, dan wajib diperhitungkan dalam evaluasi Ending Hari 7.
- **Minigame (12 Total: 7 Story + 5 Endless):**
  - Setiap minigame wajib memakai feedback visual dan audio setara (indikator timer jelas, animasi berhasil/gagal, ikon terkurasi, tanpa emoji mentah polos).
  - Minigame analitis (`runDay3Ormas` dan `runDay7Duel`) dilarang membocorkan kunci jawaban atau label "Palsu/Fiktif". Pemain harus mencocokkan bukti atau membaca snapshot laporan keuangan.
- **Karyawan (HR), Relasi (Bonds), & Cabang:**
  - `stamina` dan `morale` wajib berpengaruh langsung ke performa kerja dan bisa pulih/turun secara mekanis.
  - Setiap peran staf (Kasir, Roaster, Pelayan, Logistik, Manajer) memiliki spesialisasi berbasis data, bukan hardcode 1 ID (`udin_logistik`).
  - `state.bonds` (`pakhok`, `kaksiti`, `engkong`, `bryan`, `ratna`) harus memberi efek nyata pada gameplay (misal diskon pemasok, petunjuk krisis, aura moral, negosiasi bank, atau jalur cerita).
  - Cabang 2 sampai 4 terhubung dengan harga menu, kondisi pasar/cuaca, dan sewa mingguan pro-rata di rumus BEP.

## 4. Arah Visual & Audio
- **Visual Terpadu:** Satu arah gaya karakter dan UI yang konsisten. Aktifkan pipeline sprite full-body (`assets/sprites/raw/` ke `manifest.json` untuk `spriteSheetEngine.js`), lengkapi potret unik 5 kandidat HR, 6 VIP YouTuber, dan `bg_cutscene_bank.webp`, serta ganti emoji OS di UI dengan ikon dari atlas.
- **Tata Ruang Tunggal:** Semua koordinat lantai, pintu, konter, grid `7x3`, slot antrean, dan posisi staf (`staffSpots` dinamis untuk 7+ orang) berasal dari satu file konfigurasi layout.
- **Audio Hangat & Dinamis:** Tetap berbasis Web Audio API (17 pola track), ditingkatkan dengan filter kehangatan/kompresor master, reverb ringan, crossfade antar track, dan SFX combo/kasir.