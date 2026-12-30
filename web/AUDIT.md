# AUDIT TEKNIS & GAMEPLAY — KOHPITIAM: The Business Analyst Tycoon

> **Ruang Lingkup Audit:** Seluruh struktur folder dan file kode pada proyek utama `kohpitiam/` (~23.954 baris kode di 30 file teks + 25 aset gambar + SQLite DB), beserta perbandingan singkat dengan folder prototipe lama `kohpitiam_godot/`.  
> **Sifat Laporan:** Evaluasi jujur berbasis inspeksi kode langsung (tanpa perubahan kode di sesi ini).

---

## 1. Ringkasan Arsitektur, Alur Loop Permainan & Teknologi

### Teknologi yang Dipakai
- **Frontend:** Vanilla HTML5 (`index.html`, 198 baris), CSS3 (`css/style.css`, 3.657 baris), dan ES Modules JavaScript murni (`js/**/*.js`, 22 file, tanpa TypeScript, tanpa bundler, tanpa framework UI).
- **Rendering:** 100% HTML5 Canvas 2D API untuk dunia kedai (`kopitiamCanvas.js`), peta kota (`cityMapCanvas.js`), grafik analitik (`dashboard.js`), panggung cutscene (`cinemaDirector.js`, `cutsceneEngine.js`, `minigameCutscenes.js`), dan minigame aksi (`minigames.js`), digabung DOM string template (`innerHTML`) untuk HUD, modal, dan tab persiapan.
- **Audio:** 100% procedural Web Audio API synthesizer (`js/engine/audio.js`, 737 baris — 17 pola track BGM + SFX). Tidak ada satu pun file audio rekaman (`.mp3`/`.ogg`/`.wav`).
- **Backend & Persistensi:**
  - Server lokal Python 3 (`server.py`, 340 baris) memakai `http.server.ThreadingHTTPServer` + `sqlite3` (`data/kohpitiam_scores.db`) untuk menyajikan file statis sekaligus REST API papan skor Endless (`/api/health`, `/api/scores`).
  - Save game, galeri 11 ending, dan pencapaian disimpan lokal di `localStorage` (`state.js`, `endings.js`, `achievements.js`).
- **Pipeline Aset Offline:** Skrip Python `tools/process_sprites.py` (164 baris, memakai `rembg` + `Pillow`) untuk memotong background potret (`assets/art/cutout_*.png`) dan mengompilasi sprite full-body ke `assets/sprites/manifest.json`.
- **Proyek Duplikat di Workspace Induk:** Folder saudara `kohpitiam_godot/` (12 file GDScript Godot 4) adalah prototipe lama yang sudah terputus perkembangannya (masih grid `8×4`, 7 minigame lama, tanpa Peta Cabang, tanpa YouTuber VIP, tanpa Endless Scoreboard, tanpa Multi-OST).

### Peta Arsitektur Modul (`kohpitiam/`)
| Layer | File Utama & Ukuran | Tanggung Jawab |
| :--- | :--- | :--- |
| **Controller** | `js/main.js` (718 baris) | Memegang singleton `state`, `sim`, `opsRafId`, navigasi 6 layar, hotkey `Tab`/`Esc`, dan orkestrasi transisi fase. |
| **Data** | `js/data/gameData.js` (1.484), `endings.js` (198), `achievements.js` (41) | Katalog bahan, menu, furnitur, karyawan, cabang, pinjaman, kebijakan, 6 VIP streamer, `DAYS_CONFIG` 7 hari, dan matriks 11 ending. |
| **Engine** | `js/engine/state.js` (1.067), `simulation.js` (970), `audio.js` (737), `scoreboardApi.js` (204) | State awal, fluktuasi harga pasar, rumus HPP/BEP/Kepuasan/Tutup Buku, simulasi pelanggan + pathfinding A* 2D, synth audio, klien API SQLite. |
| **Render** | `pixelArtAtlas.js` (1.976), `kopitiamCanvas.js` (1.233), `cinemaDirector.js` (1.008), `spriteSheetEngine.js` (439), `cityMapCanvas.js` (373), `animeFx.js` (272), `pixelSprites.js` (71) | Loader 14 gambar `.webp`, baking ikon bahan/menu/furnitur/potret VIP secara prosedural, render kedai 960×580, kamera/efek anime, dan peta kota. |
| **UI & Scene** | `minigames.js` (2.685), `prepPhase.js` (1.477), `minigameCutscenes.js` (1.167), `cutsceneEngine.js` (1.120), `dashboard.js` (1.049), `screens.js` (742), `journalModal.js` (138) | 12 minigame (7 Story + 5 Endless), 7 tab persiapan pagi, cutscene VN/komedi, dashboard BA & laporan malam, title/ending/scoreboard. |

### Alur Game Loop Saat Ini
1. **Title (`screens.js:renderTitleScreen`):** Pemain memilih **Story Mode (7 Hari)** atau **Mode Endless/Sandbox**, atau membuka Galeri Ending / Papan Skor.
2. **Fase 1 — Subuh 05:30 (`main.js:startDay` → `cutsceneEngine.js` → `minigames.js`):**
   - `rollDailyMarket(state)` mengacak harga 6 bahan mentah harian/mingguan.
   - **Story:** Cutscene pembuka hari → Minigame Subuh wajib (Hari 1–6) → Cutscene komedi pasca-minigame (`minigameCutscenes.js`) → `applySubuhMinigameConsequence()`.
   - **Endless:** Hari 1 intro Paman Hok; Hari 2+ memanggil `rollEndlessMinigame()` (peluang 30% memicu 1 dari 11 minigame krisis).
3. **Fase 2 — Persiapan Pagi (`main.js:enterPrepPhase` → `prepPhase.js:renderPrepScreen`):** Pemain mengatur Tugas BA (Story), Lab Strategi & 3 Tuas Kebijakan, belanja bahan, pasang furnitur 1-per-1 pada grid `7×3` + alat dapur otomatis, HR & marketing, ekspansi cabang/bank/R&D, serta harga menu & BEP.
4. **Fase 3 — Operasional Real-Time (`main.js:enterOpsPhase` → `OperationalSimulation.update` + `renderKopitiamScene`):** Berjalan 06:30–17:00 (Hari 7 sampai 12:00) pada loop `requestAnimationFrame`. Pelanggan masuk lewat A* grid, antre di konter terpadu, duduk atau take-out; VIP YouTuber Live muncul pukul 09:25 (dan 14:15 di Endless).
5. **Fase 4 — Tutup Buku & Evaluasi (`state.js:applyEndOfDayClosing` → `dashboard.js:renderNightlyReport`):** Potong OpEx, gaji, bunga bank, sewa mingguan, hitung profit pasif cabang, hitung waste bahan basi, simpan ke `localStorage`. Di Endless, `checkEndlessGameOver()` memeriksa kebangkrutan kas/reputasi. Di Story Hari 7, jam 13:30 masuk Cutscene Bank → `day7_duel` → `evaluateEnding()` (11 Ending).

---

## 2. Fitur Inti yang Setengah Jadi, Dangkal, Placeholder, atau Dummy

1. **Sistem Multi-Cabang Murni Mesin Uang Spreadsheet Pasif**
   - **Lokasi:** `js/engine/state.js` (`getBranchDailyProjection` L520–540, `applyEndOfDayClosing` L708–728), `js/render/cityMapCanvas.js`, `js/ui/prepPhase.js` (`renderEmpireTab` L1087–1270).
   - **Kondisi:** Cabang 2–4 tidak bisa dikunjungi, tidak punya tata ruang, tidak mengonsumsi `state.stock`, tidak membaca `state.menuPrices`, tidak terpengaruh cuaca, tren harga pasar, atau krisis harian. Pendapatan cabang hanyalah perkalian statis `def.baseDailyRev * mult` dengan HPP tetap `32%` (`rev * 0.32`). Menugaskan karyawan sebagai manajer hanya menaikkan `mult` dari `0.65` menjadi `0.85..1.40`.

2. **Sistem Bonds / Relasi Karakter 100% Kosmetik**
   - **Lokasi:** `js/engine/state.js` (`createInitialState` L182, `adjustBond` L874–878), `js/ui/journalModal.js` (seluruh 138 baris).
   - **Kondisi:** `state.bonds` (`pakhok`, `kaksiti`, `engkong`, `bryan`, `ratna`) hanya menampilkan ikon hati dan menukar 1 dari 3 baris kutipan statis di modal Jurnal. Tidak ada satu pun fungsi di `simulation.js`, `state.js`, `prepPhase.js`, atau `endings.js` yang membaca nilai `state.bonds` untuk memengaruhi gameplay, loyalitas staf, atau ending.

3. **Stat `stamina` & `morale` Karyawan Tidak Pernah Dipakai, Spesialisasi Staf Hanya 1 Orang, dan Potret Daur Ulang**
   - **Lokasi:** `js/data/gameData.js` (`EMPLOYEE_ROSTER_POOL`), `js/engine/state.js` (`getTeamStats` L485–518), `js/ui/prepPhase.js` (`applyBaChoice` L107, `renderHrTab` L1003, `renderEmployeeCard` L1064).
   - **Kondisi:**
     - Setiap kartu karyawan menampilkan progress bar `🔋 Stamina`, dan tombol pelatihan/BA Task mengubah `emp.morale`, tetapi **`stamina` dan `morale` tidak pernah dibaca di fungsi logika mana pun**. Karyawan tidak pernah lelah dan moral rendah tidak menurunkan performa.
     - Efek spesialisasi karyawan hanya di-hardcode untuk 1 ID tunggal (`const hasUdin = emps.some((e) => e.id === 'udin_logistik')` di `state.js:503`). Peran lain (Kasir, Roaster, Pelayan, Manajer) melebur jadi rata-rata angka `speed/quality/service`.
     - 5 dari 6 kandidat HR tidak punya potret asli — mendaur ulang potret karakter cerita (`budi_magang` → `awen`, `rina_kasir` & `cici_mei` → `ratna`, `joko_roaster` → `darto`, `dinda_pelayan` → `kaksiti`, `udin_logistik` → `ojol`).

4. **Pipeline Sprite Full-Body Anime Sudah Dibangun tapi Kosong Total**
   - **Lokasi:** `assets/sprites/manifest.json` (3 baris), `js/render/spriteSheetEngine.js` (439 baris), `tools/process_sprites.py` (164 baris), `PROMPT_ASET_SPRITE.md`.
   - **Kondisi:** `manifest.json` berisi `{ "characters": {} }` dan folder `assets/sprites/raw/` belum berisi gambar karakter. Akibatnya seluruh 439 baris loader/animator `spriteSheetEngine.js` tidak pernah mengeksekusi jalur sprite asli; 100% karakter di lantai kedai & cutscene komedi jatuh kembali ke vektor prosedural `pixelArtAtlas.js:drawDetailedCharacter`.

5. **Karyawan di Layar Operasional Hanyalah Patung Statis (Cap Maksimal 5 Orang)**
   - **Lokasi:** `js/render/kopitiamCanvas.js` (`renderKopitiamScene`, array `staffSpots`).
   - **Kondisi:** Staf tidak pernah bergerak membuat kopi, mengantar ke meja, atau merapikan cangkir — hanya berdiri di titik tetap sambil naik-turun `±6px`. Karena `staffSpots` hanya menyediakan 5 slot, staf ke-6 dan ke-7 yang direkrut hilang dari tampilan canvas.

6. **Duel Final Hari 7 & Duel Ormas Hari 3 Memberi Kunci Jawaban Terang-Terangan**
   - **Lokasi:** `js/ui/minigames.js` (`runDay3Ormas` L935–940, `runDay7Duel` L1962–2041).
   - **Kondisi:**
     - Di `runDay7Duel`, kotak hijau `hintFormula` mencetak langsung hasil perhitungan persisnya (`= ${realHpp}%`, `= ${realMargin}%`, `= ${realSolvency}%`) tepat di atas tombol pilihan, sementara kartu salah secara eksplisit bertuliskan `"Klaim Audit Palsu Bryan"`, `"Manipulasi Bryan Cafe"`, `"Angka Fiktif"`. Pemain tidak perlu membuka Dashboard atau berpikir analitis sama sekali.
     - Di `runDay3Ormas`, setiap kartu bukti mencantumkan `"Cocok untuk mematahkan: [nama persis item klaim]"` sehingga tinggal dicocokkan hurufnya.

7. **Simulasi What-If Menggunakan Angka Linear Dummy yang Terputus dari Engine**
   - **Lokasi:** `js/ui/dashboard.js` (`updateWhatIf` L205–244).
   - **Kondisi:** Proyeksi What-If tidak membaca `BRANCH_CATALOG`, `EMPLOYEE_ROSTER_POOL`, maupun kurva elastisitas `PERSONAS`. Semua dihitung dengan rumus kasar: `baseVol = Math.max(42, todayServed || 52)`, sensitivitas harga datar `0.85`, gaji staf flat `85000`, dan laba cabang flat `+520000/hari` tanpa memperhitungkan biaya buka cabang ataupun sewa mingguan cabang.

8. **Aset & Infrastruktur Tidak Lengkap / Dead Code / Usang**
   - **`MAIN_KOHPITIAM.bat` (L9):** Masih menjalankan `python -m http.server 8080`, bukan `python server.py`. Menjalankan game lewat file `.bat` ini otomatis **mematikan database SQLite Papan Skor** (`scoreboardApi.js` diam-diam fallback ke `localStorage`).
   - **Aset Background Bank Hilang (`js/render/pixelArtAtlas.js` L5–20):** Hanya ada 3 background (`bg_kopitiam_interior.webp`, `bg_cutscene_street.webp`, `bg_cutscene_dawn.webp`). Tidak ada `bg_cutscene_bank.webp` untuk adegan klimaks Sidang Bank Hari 7 (`day7_pre_duel`).
   - **Dead Code:** `js/render/pixelSprites.js:drawEndingScene` (L17–71) masih diimpor di `screens.js` tetapi tidak pernah dipanggil. Konstanta `WEEKLY_RENT_SANDBOX = 950000` (`gameData.js`) diimpor di `main.js:3` dan `prepPhase.js:14`, tetapi diabaikan oleh `state.js:getEndlessWeeklyRent`.
   - **Dokumentasi Usang:** `README.md` masih menyebut grid `8×4`, sewa `Rp950.000`, `7 Minigame`, dan perintah `python -m http.server 8080`.

---

## 3. Daftar Nilai Gameplay yang Masih Di-Hardcode di File Logika

Seluruh angka di bawah ini tertanam langsung di dalam fungsi logika/UI dan seharusnya dipindahkan ke file konfigurasi terpusat (misalnya `js/config/balanceConfig.js`):

| File | Fungsi / Baris | Nilai Hardcode | Dampak Gameplay |
| :--- | :--- | :--- | :--- |
| `js/engine/state.js` | `getEndlessWeeklyRent` (L29–30) | `base = 1150000`, `Math.pow(1.15, week - 1)`, rounding `50000` | Mengabaikan `WEEKLY_RENT_SANDBOX` (`gameData.js`) & mengunci kurva sewa Endless. |
| `js/engine/state.js` | `computeEndlessScore` (L36–52) | Bobot `1000/hari`, `100/porsi`, `profit/1000`, `750/mg`, `2500/cabang`, `150/percaya`, `150/data`; Rank `60000/35000/20000/10000/4500` | Formula skor dan tier leaderboard sulit di-tuning tanpa edit engine. |
| `js/engine/state.js` | `rollDailyMarket` (L318–323) | `volScale = 1.45`, inflasi `+0.05/mgg` (cap `0.28`), `meanPull = 0.28`, `weekWave = 0.08`, pajak Hari 5 `+0.35` | Dinamika fluktuasi harga bahan mentah & tingkat kesulitan Endless. |
| `js/engine/state.js` | `getTeamStats` (L490–513) | Solo `speedMult = 0.72`, `headcountBonus = min(0.9, n*0.24)`, clamp `[0.65, 2.2]`, ID `'udin_logistik' -> 0.15` | Keseimbangan merekrut staf vs solo; spesialisasi staf terkunci ke 1 string ID. |
| `js/engine/state.js` | `getBranchDailyProjection` (L525–529) | Autopilot `0.65`, manajer `0.85 + sum/300 * 0.55`, COGS flat `0.32` | Profitabilitas cabang tidak bisa diseimbangkan dari data katalog cabang. |
| `js/engine/state.js` | `calculateStockForecast` (L585–603) | Base pelanggan `34`/`58`, boost `1.2 / 1.25 / 1.15`, rasio bahan `0.58 / 0.54 / 0.28 / 0.16 / 0.65` | Akurasi rekomendasi restok otomatis tidak otomatis mengikuti perubahan menu/resep. |
| `js/engine/state.js` | `computeSatisfactionIndex` (L664–688) | Base `84 / 82 / 78`, penalti `-22 / -30 / -45 / -20 / -22 / -18 / +10`, bobot `0.4 / 0.3 / 0.3` | Indeks kepuasan pelanggan dan penalti krisis harian. |
| `js/engine/state.js` | `applyEndOfDayClosing` (L744–786) | Potongan jukir `0.05`, waste mult `0.72` (`prunedMenu` & `fifoAudit`), ambang basi `remaining > 5`, ubah `percaya` di `sat >= 88 && served >= 18` / `sat < 55` | Ekonomi bahan basi dan pertumbuhan reputasi sosial. |
| `js/engine/state.js` | `getCumulativeAnalytics` (L835), `getCompetitorBenchmarks` (L882–889) | Pembagi solvabilitas `5000000`; harga Bryan `1.22x`, sinus `0.06`, diskon spanduk `0.75` | Pembagi rasio solvabilitas & harga pembanding rival. |
| `js/engine/state.js` | `generateDailyBaConsultation` (L919–1026) | Ambang trigger `angryCount >= 4 && seats <= 6`, `wasteCost >= 35000` + seluruh efek opsi | Kasus harian Lab Strategi BA terkunci di dalam file engine. |
| `js/engine/simulation.js` | Konstanta top-level (L29–37), `update` (L106–161) | `NAV_ORIGIN`, `QUEUE_SLOTS_X`, kecepatan jam `dt * 15`, jam spawn VIP `09:25` & `14:15`, overtime `+45` menit | Tata ruang fisik terkunci ke resolusi canvas, pacing waktu shift, jadwal YouTuber. |
| `js/engine/simulation.js` | `computeNextSpawnDelay` (L184–213), `pickPersona` (L223–236), `pickOrder` (L254–266) | Delay `0.62s`/`0.44s`, 10+ pengali modifier (`1.35..0.66`), eskalasi Endless `1.08 + 0.1/mgg` (cap `1.55`), floor `0.24s`, bobot persona & sensitivitas harga `1.4` | Laju kedatangan pelanggan & konversi pesanan menu. |
| `js/engine/simulation.js` | `serveCustomer` (L735–793), `handleCanvasClick` (L908–948) | Ambang tip `0.42`, chance tip `0.38`, combo `min(3500, streak*400)`, VIP viewers `+12500`, cooldown Mochi `6s` (`+18%` sabar), klik instan `prepLeft = 0` | Penghasilan tips/combo dan kekuatan interaksi klik pemain. |
| `js/main.js` | `updateHud` (L140), `applySubuhMinigameConsequence` (L249–379) | Target bar kas Endless `10000000`; seluruh denda/bonus 11 minigame (`Rp600rb`, `40%`/`50%` stok rusak, `Rp1jt`, `Rp450rb/650rb/550rb/400rb/200rb`) | Konsekuensi finansial dan stat semua minigame menumpuk di satu rantai `if/else`. |
| `js/ui/prepPhase.js` | `applyBaChoice` (L66–148), `renderInteriorBuilderTab` (L816), `renderHrTab` (L1001–1006), `renderPricingBepTab` (L1404–1469) | Efek kas/stat 6 BA Task (`+450rb`, `-800rb`, `+350rb`, `-400rb`, `+1,5jt`, `+20%` harga), refund jual `70%`, biaya latih `Rp50rb` (`+3` stats, `+1 percaya`), step harga `±1000`, ambang margin `55%/35%` | Seluruh angka ekonomi prep menyatu dengan handler tombol UI. |
| `js/data/endings.js` | `evaluateEnding` (L135–173) | Ambang kas `5jt/8jt/6jt/5.5jt/3jt`, ambang `percaya` (`-3/-1/2/6/7/9`), ambang `data` (`4/5/7`) | Penentuan ending terpisah dari teks deskripsi syarat `ENDINGS[i].conditionText`. |
| `js/ui/minigames.js` | `rollEndlessMinigame` (L32–33) & ke-12 fungsi `run*` (L295–2685) | Peluang `0.3`, semua timer (`30s/35s/48s/60s/20s/65s/40s`), target (`8` jukir, `5` audit, `5` viral, `7` BPOM), penalti waktu (`-1s/-2s/-3s`), speed jarum espresso, interval MCB anjlok `2800ms` | Tingkat kesulitan seluruh minigame Story & Endless sulit dikalibrasi ulang. |
| `js/ui/dashboard.js` | `renderDashboardModal` (L40–44, L98, L214–225) | Ambang badge Margin `58%`, Gaji `26%`, gauge kas Endless `15000000`, konstanta What-If (`0.85, 0.12, 85000, 520000`) | Indikator kesehatan finansial & simulasi What-If. |

---

## 4. Kelemahan Terbesar pada Game Feel, Kejelasan Visual, Animasi/Feedback, UI & Pengalaman Pemain

1. **Core Loop Fase Operasional Terbelah: Terlalu Pasif atau Terlalu Mudah Dieksploitasi**
   - Di `js/engine/simulation.js:handleCanvasClick` (L942–949), mengklik pelanggan yang antre langsung menetapkan `c.prepLeft = 0` dan mengeksekusi `serveCustomer()` **tanpa cooldown**. Pemain cukup spam klik di baris antrean untuk melayani dalam 0 detik — membuat investasi mesin dapur dan rekrutmen barista cepat terasa tidak berguna. Sebaliknya, tanpa spam klik, Fase Operasional nyaris seperti *screensaver* di mana pemain hanya menekan kecepatan `3x` atau tombol `Tutup` (`fastForwardToClose`, `main.js:698`).

2. **Benturan Gaya Visual (Art Style Clash) yang Sangat Mencolok**
   - Dalam satu layar yang sama terjadi tabrakan 4 bahasa visual berbeda:
     1. Background painterly semi-realistis (`assets/art/bg_kopitiam_interior.webp`).
     2. Potret anime cutout ber-shading halus (`assets/art/cutout_*.png`).
     3. Sprite karakter di lantai kedai & cutscene komedi yang digambar prosedural vektor datar (`pixelArtAtlas.js:drawDetailedCharacter`) dengan siluet kaku.
     4. Potret 6 YouTuber VIP hasil baking Canvas prosedural (`pixelArtAtlas.js:bakeVipStreamerPortrait`) serta puluhan emoji OS (`🔥☕🍞🚧🪳`) yang bertebaran di UI dan minigame.

3. **Animasi Karakter & Cutscene Masih Terasa "Boneka Kertas / Tweening"**
   - Karena sprite sheet di `assets/sprites/manifest.json` kosong, gerakan jalan karakter di kedai maupun adegan komedi (`minigameCutscenes.js`) hanya berupa rotasi/geser bagian tubuh sederhana berbasis `Math.sin`.
   - Cutscene anime (`cutsceneEngine.js` + `cinemaDirector.js`) sangat mengandalkan geser/zoom/getar cutout statis ditambah speedlines (`animeFx.js`), sehingga meskipun kamera dinamis, ekspresi wajah dan pose karakter tetap beku pada satu pose potret yang sama.

4. **Kelebihan Beban Kognitif UI di Fase Prep (`prepPhase.js`) & Masalah Scroll Jump**
   - Pemain langsung dihadapkan pada **7 tab** (`Tugas BA`, `Lab Strategi`, `Pasar Bahan`, `Interior`, `Karyawan`, `Peta Cabang/Bank/R&D`, `Harga & BEP`) ditambah 4 kartu sidebar kanan sejak Hari 1.
   - Setiap klik mikro (menekan `+5` jumlah beli, menaikkan harga `+Rp1.000`, memilih item furnitur) memanggil `render()` (`prepPhase.js:175`) yang menghancurkan dan menulis ulang seluruh `container.innerHTML`. Ini memicu kedipan tampilan, hilangnya fokus pada `<input type="number">`, dan berisiko membuat posisi layar melompat-lompat.

5. **Kualitas Visual & Feedback Antar-Minigame Sangat Tidak Merata**
   - Minigame Hari 1, 2, 3, dan 5 memakai panggung Canvas penuh dengan screen shake, hit flash, dan anime cut-in. Sebaliknya, Hari 4 (`runDay4Traffic`), Hari 6 (`runDay6Audit`), dan 4 dari 5 minigame Endless (`runEndlessBpomInspect`, `runEndlessFakeQris`, `runEndlessBlackout`, `runEndlessFlashViral`) hanya berupa grid tombol HTML polos dengan emoji dan nyaris tanpa animasi feedback yang memuaskan.

6. **Audio 100% Synth Prosedural Cepat Terasa Repetitif**
   - `js/engine/audio.js` berhasil menghadirkan variasi 17 track (termasuk 6 tema unik YouTuber VIP), tetapi semuanya dihasilkan dari osilator dasar Web Audio (`square`, `triangle`, `sawtooth`) dalam loop pendek 16–32 langkah tanpa instrumen sample, tanpa reverb/mastering, dan perpindahan track langsung memutus ritme tanpa crossfade — terasa melelahkan saat bermain Endless berhari-hari.

7. **Onboarding Konsep Business Analyst Masih Lemah**
   - Game memasang target sebagai simulasi analisis bisnis (`BEP`, `HPP Live`, `Margin Kontribusi`, `Matriks BCG`, `Solvabilitas`, `FIFO`, `Leverage Pinjaman`), tetapi tidak ada tutorial terpandu atau sorotan interaktif pada Hari 1 yang membimbing pemain membaca sebab-akibat antar keputusan (misalnya bagaimana merekrut 1 staf menggeser `BEP` dan kebutuhan stok harian).

8. **Layout Canvas Kaku & CSS Membengkak**
   - Seluruh hit-box pintu, konter, kucing, meja `7×3`, dan antrean terikat erat pada resolusi tetap `960×580` (`kopitiamCanvas.js`, `simulation.js:29–37`). Di sisi lain, `css/style.css` sudah mencapai **3.657 baris** dengan 20 deklarasi `!important` dan 9 `@media` query terfragmentasi (`720/760/780/820/860/900/960/1024px`), membuat penyesuaian layar laptop kecil atau tablet rawan tumpang tindih.

---

## 5. Masalah Teknis, Potensi Bug & Area Rawan Konflik Saat Tambah Fitur

### A. Bug & Exploit Aktif yang Sudah Ditemukan di Kode
1. **Exploit Pinjaman Bank Tak Terbatas + Utang Bank Diabaikan Saat Ending (`prepPhase.js:1273–1285`, `endings.js:127–174`)**
   - Tidak ada plafon pinjaman maksimum di `take-loan-btn`; pemain bisa mencairkan pinjaman Rp3.000.000 berkali-kali sejak Hari 1.
   - `evaluateEnding()` (`endings.js:128`) hanya memeriksa `state.kas >= 5000000` dan **tidak pernah mengurangi atau memeriksa `state.bankDebt`**. Pemain bisa membeli True Good Ending Hari 7 murni dari uang utang bank.
   - Menarik pinjaman baru menimpa `state.bankInterestRate = ln.dailyInterestRate` (`prepPhase.js:1279`) secara global, sehingga mengambil pinjaman KUR 1,8% setelah Mikro 2,5% otomatis menurunkan bunga utang lama (dan sebaliknya).

2. **Exploit Infinite Farming via "Latih Karyawan" & "Save-Scum Menu → Lanjutkan"**
   - `prepPhase.js:998–1012` (`bonus-emp-btn`): setiap klik tombol Latih Rp50.000 menambah `state.percaya += 1` tanpa batas harian — reputasi `percaya` dan stat 99 bisa dibeli kapan saja.
   - `main.js:666–670` (`btn-menu`) menyimpan `state` di tengah Fase Prep/Ops, lalu `continueGame()` (`main.js:171–183`) menghitung `nextDay = (state.history?.length || 0) + 1` dan memanggil ulang `startDay(nextDay)`. Hari yang sedang berjalan di-reset (minigame, BA Task, dan BA Case Study bisa diambil ulang), sementara perubahan kas, stok, furnitur, `data`, dan `percaya` dari percobaan sebelumnya tetap tersimpan!

3. **Ketidaksinkronan Akuntansi di 4 Rumus Inti Business Analyst**
   - **Konflik `portionSop` antara HPP dan Stok (`state.js:372` vs `simulation.js:297–304`):** `calculateMenuHPP()` mengalikan HPP dengan `sop.hppMult` (`0.85` untuk Hemat, `1.10` untuk Signature), namun `consumeStockForMenu()` tetap mengurangi jumlah stok integer 1:1 sesuai resep dasar. Akibatnya pencatatan COGS di laporan berbeda dengan konsumsi stok fisik dan kas belanja.
   - **Sewa Mingguan Cabang Hilang dari Rumus BEP (`state.js:543–576` vs `721–724`):** `applyEndOfDayClosing()` memotong `def.weeklyRent` tiap hari ke-7 untuk setiap cabang, tetapi `calculateBreakEvenAnalysis()` tidak pernah memasukkan pro-rata sewa cabang ke `fixedDailyCost`.
   - **Grafik Waterfall Laporan Malam Tidak Balance (`dashboard.js:430–438`):** Bar akhir menampilkan `Selisih Kas (state.kas - ledger.kasStart)`, tetapi komponen di sebelahnya tidak menyertakan belanja furnitur/alat dapur, biaya buka cabang, pencairan/cicilan pinjaman bank, biaya R&D, kampanye marketing, rekrutmen/pelatihan HR, serta bonus/denda kas BA Task. Total visual bar tidak akan cocok dengan perubahan kas riil.
   - **Bonus Tunai YouTuber VIP Mengacaukan Rasio HPP & Margin (`simulation.js:772–773`, `state.js:818`):** `vipBonus` (Rp100rb–Rp180rb) dicatat ke `ledger.tips`, kemudian `getCumulativeAnalytics()` menjumlahkan `revenue + tips` menjadi `totalRev`. Rasio HPP% dan Labor Cost% turun secara artifisial setiap kali VIP dilayani.

4. **Kontradiksi Teks UI vs Logika Eksekusi**
   - **Syarat Ending (`endings.js`):** Deskripsi `conditionText` tidak cocok dengan logika `if` di `evaluateEnding()` pada minimal 4 ending:
     - Ending 1: teks `Percaya ≥ 8 | Data ≥ 6 | Menang Ormas & Pungli` vs kode `percaya >= 6 && data >= 4 && (wonOrmas || wonPungli)` (ditambah fallback L164 cukup `percaya >= 6`).
     - Ending 2: teks `Data ≥ 8 | Percaya -2..7` vs kode `data >= 7 && percaya >= -2 && percaya <= 6`.
     - Ending 7: teks `Percaya ≥ 8 | Data ≥ 6` vs kode `percaya >= 7 && data >= 5`.
     - Ending 8: teks `Kas Rp3,5jt–4,99jt | Data ≥ 7 | Percaya ≥ 5` vs kode `kas >= 3000000 && (data >= 5 || percaya >= 5)`.
   - **Timer & Target Minigame (`gameData.js:DAYS_CONFIG` vs `minigames.js`):** Seluruh 6 teks alert Subuh Hari 1–6 berbeda dengan kode aslinya (H1: teks 20d vs kode 30d; H2: teks 12 tepok/25d vs kode 8 tepok/35d; H3: teks 30d vs kode 48d; H4: teks 35d vs kode 60d; H5: teks 25d vs kode 20d; H6: teks 40d vs kode 65d), dan `runEndlessBpomInspect` (L2303 vs L2336) menulis `-2.5 detik` padahal memotong `-3 detik`.
   - **Target Gauge Kas Endless Berbeda di 3 File:** `main.js:140` memakai `10.000.000`, `dashboard.js:98` memakai `15.000.000`, dan `state.js:835` memakai `5.000.000`.
   - **Teks Waste BA Task Hari 1:** `gameData.js:1214` menulis `Waste -30%`, `prepPhase.js:71` menulis `Waste -28%` (kode `state.js:756` = `0.72` / `-28%`).

5. **Bug Edge-Case & Migrasi Save Rapuh**
   - `prepPhase.js:104` (`pay_siti`): langsung mengeksekusi `state.kas -= 800000` tanpa cek `state.kas >= 800000`, memungkinkan kas menjadi negatif di Story Mode.
   - `simulation.js:848` (`failCustomer` VIP): `this.state.percaya = Math.max(0, this.state.percaya - 1)` — jika pemain sedang mengejar jalur jahat (`percaya < 0`, syarat Ending 4), gagal melayani VIP justru **menaikkan** `percaya` kembali ke `0`.
   - `state.js:loadGame` (L1029–1059): tidak memiliki `schemaVersion` dan hanya memigrasi `installedUpgrades` & `policies`; save lama berisiko kehilangan properti baru (`visitedVips`, `endlessScore`, `endlessMinigamesWon`, `lastEndlessMgId`, `baCaseChoice`, `bonds`, `journalEntries`, `branches`, `bankDebt`).
   - `main.js:opsLoop` (L495–501): blok `catch` mencatat error lalu tetap memanggil `requestAnimationFrame(opsLoop)` tanpa batas retry (berpotensi membanjiri error 60fps jika ada exception).

### B. Bagian Kode yang Paling Rawan Konflik Saat Menambah Fitur Baru
1. **God-Files Monolitik:** `style.css` (3.657 baris), `minigames.js` (2.685 baris), `pixelArtAtlas.js` (1.976 baris), `gameData.js` (1.484 baris), `prepPhase.js` (1.477 baris), `kopitiamCanvas.js` (1.233 baris), `minigameCutscenes.js` (1.167 baris), `cutsceneEngine.js` (1.120 baris), `state.js` (1.067 baris), `dashboard.js` (1.049 baris), `cinemaDirector.js` (1.008 baris). Hampir setiap penambahan fitur baru memaksa pengeditan bersamaan di 5–8 file besar ini.
2. **Mutasi Langsung `state.*` Tanpa Lapisan Transaksi / Event Bus:** `state.kas`, `state.percaya`, `state.data`, dan `state.stock` dimodifikasi langsung dari 6+ modul berbeda (`main.js`, `prepPhase.js`, `simulation.js`, `state.js`, `cutsceneEngine.js`). Setiap fitur keuangan baru rawan terlewat dari `dailyLedger`, `dashboard.js`, BEP, dan `saveGame`.
3. **Kopling Ketat Geometri Canvas ↔ Pathfinding:** Konstanta `NAV_ORIGIN_X/Y`, `QUEUE_SLOTS_X` di `simulation.js:29–37` harus sinkron manual sampai tingkat piksel dengan `FLOOR_GRID`, `DOOR_POS`, `UNIFIED_COUNTER_POS`, dan gambar `bg_kopitiam_interior.webp` di `kopitiamCanvas.js`. Mengubah tata letak kedai atau menambah objek lantai baru sangat mudah menghidupkan kembali bug clipping.
4. **Keamanan & Keandalan Backend Skor (`server.py`):** Endpoint `POST /api/scores` terbuka dengan `Access-Control-Allow-Origin: *`, tanpa rate-limit dan tanpa validasi konsistensi skor (siapa pun bisa mengirim `score: 999999999` via HTTP request), dan skema SQLite tidak memiliki tabel versi migrasi.
5. **Nol Pengujian Otomatis (Zero Automated Tests):** Tidak ada satu pun unit test untuk memvalidasi akurasi rumus HPP/BEP/Arus Kas, ketercapaian 11 ending, migrasi `loadGame()`, maupun endpoint `server.py`.

---

## 6. Tiga Prioritas Perbaikan Pondasi Paling Penting Sebelum Masuk ke Fitur Baru

### Prioritas 1: Sentralisasi Konfigurasi Balance & Lapisan Transaksi Ekonomi Tunggal
- **Target File:** Buat `js/config/balanceConfig.js`, refaktor `js/engine/state.js`, `js/data/endings.js`, `js/ui/dashboard.js`, `js/ui/prepPhase.js`, `js/main.js`.
- **Tindakan Konkret:**
  1. Tarik semua angka hardcode (sewa Endless, bobot skor, parameter pasar, efek minigame, ambang ending, timer/target minigame) ke satu file konfigurasi, lalu render teks UI (`conditionText`, alert briefing, label BA Task) langsung dari nilai konfigurasi tersebut agar teks tidak pernah lagi bertentangan dengan kode.
  2. Terapkan fungsi mutasi keuangan terpadu (misalnya `recordCashTransaction(state, category, amount, note)`) untuk **semua** kas masuk/keluar (belanja stok, furnitur, HR, R&D, pinjaman, BA Task, VIP bonus) sehingga P&L, Arus Kas Waterfall (`dashboard.js:430`), dan BEP (`state.js:543`) selalu cocok 100%.
  3. Tutup seluruh exploit ekonomi & save: masukkan `bankDebt` ke syarat evaluasi akhir (`endings.js`) + plafon pinjaman + bunga per kontrak; batasi pelatihan HR (`prepPhase.js:998`); sinkronkan `portionSop` dengan konsumsi stok (`simulation.js:297`); tambahkan `schemaVersion` di `loadGame()` serta simpan `phase`/snapshot agar `continueGame()` (`main.js:171`) tidak mengulang `startDay()` secara eksploitatif.

### Prioritas 2: Pemecahan Monolit, Perbaikan Core Loop Operasional & Otomatisasi Uji Inti
- **Target File:** `js/ui/minigames.js`, `js/ui/prepPhase.js`, `js/engine/simulation.js`, `js/engine/state.js`, `MAIN_KOHPITIAM.bat`.
- **Tindakan Konkret:**
  1. Pecah `minigames.js` (2.685 baris) menjadi modul per minigame (`js/ui/minigames/<id>.js`) dengan registry terpusat, serta pecah `prepPhase.js` (1.477 baris) menjadi modul per tab dengan **update DOM parsial** (tidak menimpa seluruh `container.innerHTML` di setiap klik kecil agar fokus input & posisi scroll terjaga).
  2. Desain ulang interaksi Fase Operasional di `simulation.js:942`: hapus *instant-serve zero-cooldown* saat mengklik pelanggan; ganti dengan aksi aktif ber-cooldown/barista boost yang tetap menghargai stats karyawan & mesin dapur, sekaligus aktifkan fungsi nyata bagi `stamina`, `morale`, dan peran karyawan di `state.js:getTeamStats`.
  3. Perbaiki `MAIN_KOHPITIAM.bat` agar menjalankan `python server.py`, hapus dead code (`pixelSprites.js:drawEndingScene`, konstanta yatim `WEEKLY_RENT_SANDBOX`), dan tambahkan skrip tes otomatis sederhana untuk memverifikasi keseimbangan kas/BEP, 11 ending, dan API SQLite setiap kali ada perubahan.

### Prioritas 3: Konsolidasi Arah Visual, Data Tata Ruang Tunggal & Pembersihan CSS
- **Target File:** `assets/sprites/`, `assets/art/`, `js/render/pixelArtAtlas.js`, `js/render/kopitiamCanvas.js`, `js/engine/simulation.js`, `css/style.css`.
- **Tindakan Konkret:**
  1. Tetapkan **satu gaya visual terpadu** agar tidak ada benturan 4 gaya gambar: isi aset karakter full-body di `assets/sprites/raw/` untuk mengaktifkan `spriteSheetEngine.js` & `manifest.json` (beserta potret unik untuk 5 kandidat HR, 6 VIP YouTuber, dan `bg_cutscene_bank.webp`), serta ganti emoji mentah di minigame/UI dengan ikon terkurasi dari atlas.
  2. Satukan koordinat geometri ruko (`FLOOR_GRID`, pintu, konter, `staffSpots`, `NAV_*`, `QUEUE_SLOTS_X`) ke satu definisi layout bersama agar `kopitiamCanvas.js` dan `simulation.js` tidak lagi duplikasi angka piksel dan perubahan ruangan tidak memicu bug clipping baru.
  3. Rapikan `css/style.css` (3.657 baris, 20 `!important`, 9 `@media` tumpang tindih) menjadi stylesheet modular per layar (`base.css`, `prep.css`, `ops.css`, `modals.css`) dengan 2–3 breakpoint responsif yang konsisten.
