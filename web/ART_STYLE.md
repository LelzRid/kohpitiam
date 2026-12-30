# ART STYLE BIBLE — KOHPITIAM: The Business Analyst Tycoon

> **Arah Seni Resmi:** Perpaduan **A Space for the Unbound** *(cutscene sinematik, langit & pencahayaan nostalgia Indonesia 90-an/2000-an, pixel art hi-bit kaya detail)* × **Stardew Valley** *(lantai kedai 3/4 top-down super terbaca, animasi keseharian hangat & santai, panel UI kayu jati & kertas perkamen)*.  
> **Status Dokumen:** Standar acuan permanen (berlaku bersama [RULES.md](RULES.md) dan [ASSETS.md](ASSETS.md)).  
> **Catatan Arsitektur Saat Ini:** Stylesheet lama `css/style.css` kini sudah terpecah ke 6 modul (`css/base.css`, `css/layout.css`, `css/prep.css`, `css/ops.css`, `css/modals.css`, `css/minigames.css`). Dokumen ini memetakan langsung seluruh file visual aktif di `js/render/`, `js/ui/`, `css/`, dan `assets/`.

---

## 1. Resolusi Virtual, Nearest-Neighbor Scaling & Integer Coordinate Snapping

### 1.1 Diagnosis Masalah Saat Ini di Kode
Hasil audit langsung terhadap file renderer & CSS menunjukkan 3 sumber utama *pixel blur* dan ketidakseragaman skala:
1. **Konflik smoothing Canvas vs CSS:** Seluruh renderer Canvas 2D masih menyalakan bilinear smoothing (`ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'`) di `kopitiamCanvas.js:74`, `pixelArtAtlas.js:283/333`, `cutsceneEngine.js:877`, `minigameCutscenes.js:290`, dan `screens.js:116/290` — bertentangan dengan `image-rendering: pixelated` di `css/layout.css:306` dan `css/minigames.css:61`.
2. **Resolusi canvas terfragmentasi:** Terdapat >10 ukuran canvas berbeda (`960×580`, `960×370`, `1280×720`, `820×430`, `820×390`, `820×330`, `760×220`, `380×240`) yang bukan kelipatan bulat satu grid piksel yang sama.
3. **Koordinat pecahan (*sub-pixel*):** Posisi kamera (`cam.panX`, `handX`), gerak karakter (`c.x`, `c.y`, `Math.sin(...)`), dan partikel belum selalu dibulatkan ke bilangan bulat sebelum `drawImage`/`fillRect`, menyebabkan *pixel shimmer* dan garis pinggir bergerigi saat bergerak.

### 1.2 Standar Resolusi Virtual Terkunci (Base Pixel Grid)
Seluruh tampilan dunia game mengadopsi rasio dasar **16:9 hi-bit pixel art** (mengikuti standar *A Space for the Unbound* dan *Stardew Valley* modern):

| Permukaan Render | Resolusi Virtual (Logical Pixel) | Skala Presentasi Ideal | Ukuran Tile / Karakter | Catatan Implementasi |
| :--- | :--- | :--- | :--- | :--- |
| **Dunia Kedai (`#kopitiam-canvas`, `#floorplan-canvas`)** | **`480 × 290`** *(internal)* → dirender 2× ke **`960 × 580`** | `2×` (960×580) / `3×` (1440×870) | Tile dasar **`16×16`** *(petak meja `52×21` virtual = `104×42` display, menjaga kompatibilitas [layoutConfig.js](js/config/layoutConfig.js))* | Karakter berdiri tinggi **`32–34` virtual px** (`64–68` px pada skala 2×), proporsi 3/4 top-down Stardew. |
| **Panggung Cutscene & Home (`#cutscene-canvas`, `#home-bg-canvas`)** | **`480 × 270`** (16:9 penuh) | `2×` (960×540) / `3×` (1440×810) | Karakter cutscene tinggi **`120–160` virtual px** | Menghilangkan pemotongan ekstrem `960×370` dengan menampilkan panggung 16:9 penuh + letterbox dinamis di dalam frame. |
| **Cutscene Pasca-Minigame (`#mg-comedy-canvas`)** | **`410 × 165`** → skala `2×` (`820 × 330`) | `2×` integer | Karakter stage **`32–36` virtual px** | Menyelaraskan ketajaman piksel dengan cutscene utama. |
| **Minigame Aksi Canvas (`day1`, `day2`, `day5`, `espresso`, `blackout`, `viral`)** | **`410 × 215`** (`2×` = `820×430`) atau **`380 × 110`** (`2×` = `760×220`) | `2×` integer | Ikon/objek kelipatan `16×16` | Dilarang mengombinasikan `ctx.scale(1.37)` pecahan pada sprite pixel art. |
| **Peta Kota (`#city-map-canvas`)** | **`410 × 195`** → skala `2×` (`820 × 390`) | `2×` integer | Landmark bangunan `24×24` – `32×32` virtual px | Jalan, sungai, dan kendaraan snap ke grid piksel virtual. |
| **Potret Dialog (`#rpg-portrait`, kartu HR/Jurnal)** | **`64 × 64`** atau **`80 × 80`** virtual px | `2×` (`128×128` / `160×160`) | Pixel density seragam dengan sprite | Dilarang mencampur potret lukis 320px blur dengan sprite 32px. |
| **Ikon UI / Bahan / Menu / Badge** | **`16 × 16`** (ikon kecil) & **`32 × 32`** (kartu/menu) | `2×` (`32×32` / `64×64`) | Grid ikon tunggal | Menggantikan 100% emoji OS. |

### 1.3 Aturan Nearest-Neighbor Scaling & Integer Coordinate Snapping
1. **Wajib matikan smoothing di setiap frame Canvas 2D** untuk seluruh aset pixel art:
   ```js
   ctx.imageSmoothingEnabled = false;
   ```
   *(Pengecualian tunggal: grafik analitik murni di `dashboard.js` seperti kurva area/donat boleh tetap memakai anti-aliasing untuk keterbacaan angka/kurva, tetapi ikon & sprite di dalam dashboard tetap `imageSmoothingEnabled = false`.)*
2. **Wajib CSS nearest-neighbor pada seluruh `<canvas>` game & `<img>` sprite/ikon pixel:**
   ```css
   image-rendering: pixelated;
   image-rendering: crisp-edges;
   ```
3. **Integer Snapping sebelum render (`snapPx`):**
   - Fisika dan pergerakan (`c.x`, `c.y`, `cam.panX`, `staffActor.x/y`) tetap dihitung dalam `float` agar kecepatan mulus di berbagai refresh rate (`dt`), **tetapi wajib dibulatkan tepat saat menggambar**:
     `const drawX = Math.round(x); const drawY = Math.round(y);` (atau `Math.round(x / 2) * 2` saat menggambar di buffer `2×` agar tidak pernah jatuh di setengah piksel virtual!).
   - **Dilarang memutar sprite pixel art sembarang derajat (`ctx.rotate`)** untuk animasi jalan/berdiri biasa karena rotasi raster menghancurkan grid piksel (*mixels*). Untuk ekspresi miring/aksi, gunakan **frame sprite tergambar khusus** atau geser piksel bulat (`±2px` *anticipation/recoil*). Rotasi ringan hanya diizinkan pada partikel non-sprite (konfeti, sinar cahaya atmosfer) atau frame dampak singkat `< 120ms`.
   - **Skala zoom kamera cutscene:** Gunakan buffer virtual `480×270` lalu upscale ke layar, atau batasi zoom pixel art pada langkah halus dengan integer snap pada layer sprite utama agar *pixel grid* tidak berdenyut (*shimmering*).

---

## 2. Palet Warna Terkunci Berdasarkan Waktu & Suasana

### 2.1 Aturan Emas Outline & Bayangan (Pengganti Hitam Pekat)
- **DILARANG keras** memakai hitam murni `#000000`, `#06080b`, `#0f172a`, `#111827`, atau `#18181b` sebagai outline sprite, furnitur, atau bayangan lantai.
- **Outline Master Hangat (Warm Deep Espresso / Umber):**
  - Outline Primer Karakter & Furnitur: **`#2A1A14`** (Cokelat Espresso Gelap)
  - Outline Sekunder / Detail Dalam (*Sel-out*): **`#472B1F`** (Cokelat Jati Tua) & **`#6B3F28`** (Kayu Hangat)
  - Outline Dingin Khusus Malam / Hujan / Bank: **`#1D1D2E`** (Indigo Gelap Lembut, bukan hitam netral)
  - Bayangan Kontak Lantai (*Contact Shadow*): **`rgba(42, 26, 20, 0.38)`** (siang/sore) atau **`rgba(24, 28, 48, 0.45)`** (malam/hujan) — selalu berwarna (*tinted*), tidak pernah abu-abu mati.
- **Prinsip *Hue-Shifting*:** Warna terang (*highlight*) bergeser ke kuning/krem hangat (`#FFF1C9`), warna gelap (*shadow*) bergeser ke ungu/cokelat/biru tua agar gambar terasa hidup seperti *A Space for the Unbound*.

### 2.2 Lima Palet Suasana Terkunci

#### A. Subuh (05:30 — Kabut Biru-Oranye Pecinan)
*Dipakai di: Cutscene Subuh, Minigame Hari 1/4/5, pembukaan hari.*
| Peran | Hex | Deskripsi |
| :--- | :--- | :--- |
| Langit Atas (Zenith) | `#2B3E63` | Biru fajar nostalgia |
| Langit Tengah (Kabut) | `#6E7DA2` | Kabut lembap subuh |
| Horizon Matahari Terbit | `#E89B6C` | Oranye persik lembut |
| Cahaya Puncak / Awan | `#FAD4A6` | Emas pucat fajar |
| Bayangan Arsitektur | `#2A2538` | Ungu-biru sejuk |
| Aksen Lentera Ruko | `#F5B841` | Kuning bohlam hangat |
| Tint Overlay Canvas | `rgba(232, 155, 108, 0.12)` | Gradien atas-biru → bawah-oranye tipis |

#### B. Pagi Hangat Keemasan (06:30–11:30 — Operasional Utama Stardew Vibe)
*Dipakai di: Fase Persiapan, Fase Operasional Pagi, Interior Kedai normal.*
| Peran | Hex | Deskripsi |
| :--- | :--- | :--- |
| Sinar Matahari Jendela | `#FFF1C2` | Cahaya pagi bersih & ramah |
| Dinding / Tegel Peranakan | `#EBD9B7` / `#2E7D63` | Krem kapur hangat & hijau giok klasik |
| Kayu Jati Konter & Meja | `#7C4A2A` / `#A86A3D` | Tekstur kayu hangat ala Stardew |
| Sorotan Kuningan Ketel | `#F2BE4B` | Kilau keemasan |
| Bayangan Interior | `#3A241A` | Cokelat hangat lembut |
| Tint Overlay Canvas | `rgba(255, 232, 168, 0.10)` | Berkas cahaya jendela miring + debu emas |

#### C. Sore *Golden Hour* (14:30–17:00 — Nostalgia Indonesia *ASFTU*)
*Dipakai di: Fase Operasional Sore, Cutscene Jalanan Pecinan (`street_front`), Epilog Kemenangan.*
| Peran | Hex | Deskripsi |
| :--- | :--- | :--- |
| Langit Atas | `#4A426E` | Lembayung senja |
| Langit Tengah | `#C86452` | Merah bata senja tropis |
| Horizon Emas | `#F2A65A` | Oranye keemasan pekat |
| Rim Light Karakter | `#FFD88A` | Garis tepi cahaya belakang keemasan |
| Aspal & Bayangan Panjang | `#3B2938` | Ungu cokelat hangat |
| Neon Rival (Bryan) | `#D94E8A` / `#4AC6B7` | Diredam agar tetap harmonis dengan palet senja (bukan neon RGB menyilaukan) |
| Tint Overlay Canvas | `rgba(232, 126, 56, 0.18)` | Hangat menyeluruh + siluet debu melayang |

#### D. Malam Biru Tua + Glow Lampu Ruko Kuning (17:00+ / Hujan / Gudang Malam)
*Dipakai di: `pantry_night`, `kopitiam_rain`, Laporan Tutup Buku, Blackout.*
| Peran | Hex | Deskripsi |
| :--- | :--- | :--- |
| Langit / Ambient Malam | `#182238` | Biru malam tropis pekat |
| Midtone Bayangan | `#243452` | Biru baja lembut |
| Cahaya Bulan / Hujan | `#8CB8DE` | Biru perak pucat |
| Glow Lentera & Jendela Ruko | `#FFCA5C` / `#E88835` | Kontras hangat yang mengundang (*cozy*) |
| Refleksi Aspal Basah | `#3C5173` + `#E0A84B` | Pantulan biru-kuning patah piksel |
| Tint Overlay Canvas | `rgba(20, 32, 58, 0.36)` | Ditambah titik cahaya `screen` kuning di tiap lampu |

#### E. Sidang Bank Tegang Kontras Dingin (`bank_office` / Hari 7 Duel)
*Dipakai di: Cutscene Pra-Duel Hari 7, `day7_duel`, evaluasi akhir Bank Nusantara.*
| Peran | Hex | Deskripsi |
| :--- | :--- | :--- |
| Ambient Ruangan | `#1E2836` | Biru abu-abu formal & menekan |
| Panel Kayu Mahoni Gelap | `#4E2B1E` / `#6E3F2B` | Mahoni dingin berwibawa |
| Kulit Kursi & Lampu Banker | `#1E5C48` / `#52B788` | Hijau botol klasik ruang kredit bank |
| Sorotan Lampu Meja (Key) | `#F4DC9A` | Kuning hangat tajam hanya di atas berkas & wajah pembicara |
| Rim Light Kontras Dingin | `#90B4D8` | Biru baja dari jendela tinggi |
| Aksen Bahaya / Gugatan | `#C93B3B` | Merah stempel hukum |
| Tint Overlay Canvas | `rgba(22, 34, 52, 0.24)` | Kontras tinggi: sisi terang hangat, sisi gelap biru dingin |

### 2.3 Palet UI Panel Kayu & Perkamen (Gaya Stardew Valley)
Menggantikan panel gelap generik (`#141a17` / `#1d2622` di `css/base.css`) secara bertahap menjadi identitas **Kedai Kopi Peranakan × Stardew Valley**:
- **Bingkai Kayu Jati Luar:** `#4A2B18` (border luar), `#7A4A28` (bevel tengah), `#A86E3E` (highlight bevel atas), `#2A1A14` (outline 2px).
- **Isi Panel Perkamen (Konten Utama / Dialog / Jurnal / Laporan):** `#F4E7CB` (dasar), `#E8D5AE` (bayangan tepi/kartu dalam), `#2C1B12` (teks utama kontras tinggi), `#6B4E37` (teks sekunder/label).
- **Panel Gelap Kontras (Khusus HUD Atas & Grafik Dashboard Analitik):** `#231A15` (kayu gelap espresso) dengan bingkai kuningan `#D9A441` dan teks krem `#F7EBD2` agar grafik warna tetap mencolok tanpa terasa seperti dashboard SaaS dingin.

---

## 3. Standar Penyutradaraan Cutscene Anime (*A Space for the Unbound* Style)

### 3.1 Rasio, Framing & Letterbox Sinematik
- **Canvas Cutscene:** Resolusi virtual **`480 × 270`** (`16:9`), dirender `2×` ke `960 × 540` di dalam panggung cutscene (di atas kotak dialog kayu-perkamen Stardew yang selalu menempel rapi di bawah tanpa menutupi karakter).
- **Letterbox Dinamis (Smooth Interpolated):**
  - *Dialog Santai / Eksplorasi:* bar hitam-espresso (`#140D0A`) tipis **`10` virtual px** atas & bawah (`20px` display).
  - *Konfrontasi / Emosi Tinggi / Sidang Bank:* bar melebar halus menjadi **`26` virtual px** (`52px` display, setara rasio anamorfik `~2.35:1`).
  - *Momen Key CG:* bar menyusut ke `12` virtual px agar ilustrasi penuh leluasa dinikmati.

### 3.2 Tiga Lapis Parallax Wajib (Background / Midground / Foreground)
Menggantikan gambar tunggal datar di `cinemaDirector.js:drawCinemaBackdrop` & `drawForegroundParallax`:
1. **Layer 0 — Far Background (`speed 0.25×`):** Langit gradien pixel art, awan tropis bergerak pelan, siluet atap kota Pecinan / gedung jauh, matahari atau bulan.
2. **Layer 1 — Midground (`speed 1.0×`):** Arsitektur utama (fasad ruko Hok Seng, kafe Bryan di seberang, interior kedai, meja sidang Bank Nusantara), plus animasi lingkungan ringan (uap ketel, lampu berkedip pelan, kipas plafon berputar).
3. **Layer 2 — Actors Stage (`speed 1.0×`):** Karakter pixel art berdiri/duduk dengan rim light sesuai palet waktu.
4. **Layer 3 — Foreground Parallax (`speed 1.45×`):** Aset pixel art siluet dekat kamera (bukan sekadar `fillRect` polos!) seperti daun tanaman pot, bingkai kusen kayu jendela, kabel listrik melintang khas jalanan Indonesia, ranting pohon angsana, atau tiang lampu jalan.

### 3.3 Bahasa Kamera, *Shot-Reverse-Shot* & *Beat Pause*
- **Shot Library Terstruktur (`line.shot` di `cutsceneEngine.js`):**
  - `wide`: Establishing shot 2 karakter + lingkungan (membuka tiap adegan minimal 1 baris).
  - `two_shot`: Percakapan dua arah seimbang (pembicara aktif disorot rim light, pendengar sedikit diredupkan dengan tint suasana — bukan abu-abu pudar).
  - `closeup_left` / `closeup_right` (**Shot-Reverse-Shot**): Pergantian cepat saat debat panas (Awen vs Bryan, Awen vs Ormas, Awen vs Bu Ratna) dengan kamera bergeser halus ke Rule-of-Thirds (`1/3` kiri atau kanan).
  - `dutch_villain` / `dutch_hero`: Kemiringan tipis terkendali (`±2.5°` hingga `±3.5°`) hanya pada puncak ketegangan.
  - `key_cg`: Kamera slow-push (`zoom 1.00 → 1.04`) di atas ilustrasi Key CG penuh layar.
- **Aturan *Beat Pause* (`line.beatPauseMs`):**
  - Tambahkan jeda dramatis **`350–650ms`** sebelum baris klimaks atau setelah jawaban tak terduga (teks berhenti mengetik sejenak, musik tetap mengalir atau diturunkan halus, karakter menampilkan *manpu* kecil seperti `...` atau `!`).
  - Tanda baca elipsis (`...`) dan em-dash (`—`) di dalam teks otomatis memperlambat *typewriter* sejenak (`+140ms`) agar ritme bicara terasa manusiawi seperti *A Space for the Unbound*.
- **Impact Frame yang Terkendali:**
  - *Impact Frame* 2-frame monokrom hangat (`#FFF5DC` & `#24140E`, bukan putih/hitam tajam neon) dibatasi maksimal **1–2 kali per adegan klimaks** (contoh: ketok palu Bu Ratna, bukti pemalsuan terbongkar, tawaran cek Bryan ditolak).
  - Kurangi penggunaan `animeFx.js` yang terlalu berisik (hapus teks katakana JoJo `ゴゴゴ` dan `shadowBlur` neon berlebih; ganti dengan *manpu* pixel art bersih: tetes keringat, tanda seru `!`, kilau bintang kecil, urat marah, dan awan murung).

### 3.4 Sistem Ekspresi, Kedip Mata & Lip-Sync Potret
Mengaktifkan parameter `_blinking` yang saat ini belum terpakai di `pixelArtAtlas.js:273` (`drawExpressivePortrait`) serta mengganti warna tint kotak emosi menjadi **aset potret multi-ekspresi nyata**:
- **Minimum 5 Ekspresi per Karakter Utama:** `neutral`, `happy`, `worried`, `angry`, `determined` *(opsional ke-6: `smug` untuk Bryan/Mafia/Ormas, `shock` untuk momen klimaks)*.
- **Layout Sheet Potret (`portrait_<id>_sheet.png`):** Grid **`64×64` virtual px per sel**:
  - Baris = Ekspresi (`0: neutral`, `1: happy`, `2: worried`, `3: angry`, `4: determined`, `5: smug/shock`).
  - Kolom = State animasi wajah:
    - `Col 0`: Diam (mata terbuka, mulut tertutup)
    - `Col 1`: **Kedip mata** (mata tertutup — dipicu otomatis tiap `2.8–4.8 detik` selama `110ms`, acak organik)
    - `Col 2`: **Lip-sync bicara 1** (mulut setengah terbuka — bergantian sinkron dengan `isTyping` dan `sfx.voiceBlip`)
    - `Col 3`: **Lip-sync bicara 2** (mulut terbuka lebar pada huruf vokal `a/i/u/e/o`)
- **Fallback Rapi:** Selama sheet ekspresi belum tersedia untuk karakter minor, tetap tampilkan potret tunggal yang ada + micro-bounce halus tanpa tint kotak transparan kasar.

### 3.5 Dukungan Ilustrasi *Key CG* Full-Screen
Tambahkan dukungan properti `keyCg: '<cg_id>'` pada skrip `cutsceneEngine.js` (dan `ending` di `screens.js`) dengan ukuran **`480 × 270`** pixel art detail tinggi:
- Momen wajib Key CG (lihat Daftar Aset di Bagian 4): Prolog Warisan 1998, Hujan Badai & Solidaritas Hari 3, Sidang Meja Bank Hari 7, Epilog True Good Ending, dan Epilog Kebangkrutan.
- Saat `keyCg` aktif, aktor cutout disembunyikan otomatis, kamera melakukan *slow ken-burns pan/zoom* lembut (`1.00 → 1.05`), partikel atmosfer (debu emas/hujan) tetap melayang di atas CG, dan kotak dialog bergeser menjadi subtitle sinematik semi-transparan di bawah.

---

## 4. Pemisahan Tegas: Render Kode vs Aset Gambar Pixel Art Wajib (`assets/`)

### 4.1 Elemen yang DIRENDER DARI KODE (Canvas 2D / SVG / CSS)
Elemen berikut **harus tetap prosedural/kode** karena dinamis, responsif terhadap angka ekonomi, atau hemat memori:
1. **Panel UI Kayu & Perkamen (`css/base.css` – `css/minigames.css`):** Bingkai 9-slice kayu jati, tekstur perkamen, tombol bevel pixel, tab prioritas, tooltip glosarium BA, dan bar progress/BEP.
2. **Efek Cuaca & Partikel Lingkungan (`kopitiamCanvas.js`, `cinemaDirector.js`):** Tetes hujan miring, riak genangan, partikel debu emas (*dust motes*), uap kopi dari ketel & cangkir, percikan listrik genset, konfeti perayaan, dan kilau koin meja.
3. **Overlay Pencahayaan & Mood (`drawAtmosphereAndWeather`, `drawCinemaBackdrop`):** Berkas cahaya jendela miring, gradien warna waktu (Subuh/Pagi/Sore/Malam/Bank), halo lampu lentera/banker (`globalCompositeOperation = 'screen'`), vignette, dan letterbox sinematik.
4. **Grafik Data & HUD Dinamis (`dashboard.js`):** Speedometer BEP/Solvabilitas/Margin, Grafik Waterfall arus kas, Matriks BCG, What-If chart, sparkline pasar bahan, dan bar kesabaran pelanggan.
5. **Ikon Pixel/SVG Mikro (`shared.js` / `pixelIconSheet`):** Tanda status kecil (`!`, `?`, hati ikatan, bintang combo, panah tren naik/turun, ceklis, gembok, tombol kecepatan) yang ukurannya `12–16px` dan dirender tajam tanpa emoji OS.

### 4.2 Aset Gambar Pixel Art WAJIB di `assets/`
Seluruh elemen naratif, arsitektur, karakter, dan item utama **tidak boleh lagi mengandalkan gambar vektor prosedural `drawDetailedCharacter()` atau `bakeVipStreamerPortrait()` sebagai hasil akhir**, melainkan menggunakan aset gambar pixel art terpadu:

| # | Kategori Aset | Path Target | Spesifikasi | Status Saat Ini | Prioritas |
| :---: | :--- | :--- | :--- | :--- | :---: |
| 1 | **Latar Sidang Bank Hari 7** | `assets/art/bg_cutscene_bank.webp` | `480×270` (atau `960×540` 2× pixel art) | ✅ Sudah terpasang (gaya painterly — perlu selaras pixel art saat overhaul) | Tinggi |
| 2 | **Latar Parallax 3-Lapis (4 Lokasi)** | `assets/art/layers/<scene>_{sky,mid,fg}.png` untuk `dawn`, `street`, `bank`, `pantry_night` | `480×270` PNG RGBA (mid & fg transparan) | ❌ Belum ada (masih 1 lapis datar) | Tinggi |
| 3 | **Interior Kedai 3/4 Top-Down + Tileset** | `assets/art/bg_kopitiam_interior.webp` + `assets/art/tiles_furniture.png` | `480×290` (`2×` = `960×580`), grid `16×16` sejajar [layoutConfig.js](js/config/layoutConfig.js) | ⚠️ Ada versi painterly; furnitur masih dibake via Canvas (`pixelArtAtlas.js`) | Tinggi |
| 4 | **Multi-Ekspresi Karakter Utama (6 Tokoh)** | `assets/art/portraits/portrait_<id>_sheet.png` (`awen`, `pakhok`, `kaksiti`, `bryan`, `ratna`, `engkong`) | `256×384` (grid `4 kolom × 6 baris` sel `64×64`: diam, kedip, bicara 1–2 × 6 ekspresi) | ❌ Belum ada (masih 1 pose statis `320×320` WebP) | Tinggi |
| 5 | **5–6 Potret Unik Karyawan HR** | `assets/art/portrait_{budi_magang,rina_kasir,joko_roaster,dinda_pelayan,udin_logistik,cici_mei}.webp` | `64×64` virtual (`256×256` 4× nearest-neighbor) | ❌ Kosong di disk (jalur loader & fallback sudah siap di Task 3.3) | Tinggi |
| 6 | **6 Potret VIP Streamer** | `assets/art/portrait_{vip_windah,vip_miawaug,vip_deankt,vip_luthfi,vip_tara,vip_arap}.webp` | `64×64` virtual (`256×256` 4× nearest-neighbor) | ❌ Kosong di disk (masih fallback `bakeVipStreamerPortrait`) | Sedang |
| 7 | **Key CG Klimaks Full-Screen (5–6 Adegan)** | `assets/art/cg/cg_{prolog_1998,day3_ormas,day6_mafia,day7_bank_verdict,ending_true_good,ending_collapse}.webp` | `480×270` (`2×` = `960×540`) hi-bit pixel art | ❌ Belum ada | Tinggi |
| 8 | **Sprite Sheet Full-Body (`manifest.json`)** | `assets/sprites/raw/<charId>_{idle,walk,run,work}.png` → diproses `tools/process_sprites.py` ke `assets/sprites/manifest.json` | Tinggi karakter `32–34` virtual px, strip horizontal 4 frame (walk/run) & 2 frame (idle/work), outline `#2A1A14` | ❌ `assets/sprites/raw/` kosong (`characters: {}` di `manifest.json`) | Kritis |
| 9 | **Atlas Ikon Pixel UI & Menu/Bahan** | `assets/art/ui_icons_16.png` & `assets/art/items_32.png` | Grid `16×16` (ikon HUD/tab/cuaca/stat) & `32×32` (6 bahan + 8 menu + koin + medali) | ❌ Belum ada (masih 562 emoji OS + Canvas bake) | Tinggi |

> **Catatan Pipeline:** Skrip [tools/process_sprites.py](tools/process_sprites.py) wajib mempertahankan `Image.Resampling.NEAREST` (bukan `LANCZOS`/`BICUBIC`) saat memproses aset pixel art agar tidak menimbulkan halo semi-transparan atau blur di tepi sprite.

---

## 5. Rencana Pembersihan Benturan Gaya Visual Saat Ini

Saat ini masih ada **5 benturan gaya visual aktif** di dalam game yang harus dibersihkan secara bertahap agar mencapai kesatuan *A Space for the Unbound × Stardew Valley*:

### 5.1 Pemetaan 5 Benturan Visual & Solusinya
1. **Tabrakan 4 Gaya Karakter (Painterly vs Anime Halus vs Vektor Kaku vs Prosedural VIP):**
   - *Masalah:* Latar interior painterly (`bg_kopitiam_interior.webp`), cutout anime halus (`cutout_*.png`), karakter lantai vektor (`drawDetailedCharacter`), dan potret VIP Canvas (`bakeVipStreamerPortrait`) saling bertabrakan dalam satu layar.
   - *Solusi:* Terapkan satu bahasa **Hi-Bit Pixel Art (outline `#2A1A14`)** seragam. Aktifkan sprite sheet pixel art nyata di `assets/sprites/manifest.json`, ganti `bakeVipStreamerPortrait` dengan 6 potret pixel art asli, dan isi 6 potret HR unik.
2. **Penghapusan 562 Emoji OS Mentah di UI, Canvas & Minigame:**
   - *Data Audit Saat Ini:* Masih terdapat **562 kemunculan emoji OS mentah** tersebar di `index.html` (16) dan file `js/` — terbesar di `gameData.js` (98), `dashboard.js` (64), `screens.js` (52), `cutsceneEngine.js` (32), `simulation.js` (30), `prep/index.js` (28), `hrTab.js` (26), `kopitiamCanvas.js` (24), `day3_ormas.js` (20), `empireTab.js` (17), dan `interiorTab.js` (14). *(Catatan: 6 minigame dari Task 3.4 sudah memigrasikan kartu utamanya ke SVG/atlas, tetapi judul/badge dan minigame lain seperti `day1_banner`, `day3_ormas`, `day7_duel` masih menyisakan emoji).*
   - *Solusi:* Buat satu helper ikon terpusat **`renderPixelIcon(iconId, size = 16)`** (membaca `assets/art/ui_icons_16.png` atau SVG pixel grid tajam dengan fallback teks bersih) dan gantikan seluruh emoji di:
     - **Prioritas A (Layar Main Langsung):** `kopitiamCanvas.js` (gelembung pesanan/emote/VIP), `cityMapCanvas.js` (pin distrik), `index.html` (HUD cuaca, tombol Jurnal/Dashboard/Audio/Menu, Fokus Seduh), dan 12 modul di `js/ui/minigames/`.
     - **Prioritas B (Prep & Manajemen):** `prep/index.js`, `hrTab.js`, `supplyTab.js`, `interiorTab.js`, `empireTab.js`, `pricingTab.js`, `strategyTab.js`, `baTaskTab.js`.
     - **Prioritas C (Modal, Laporan & Data):** `dashboard.js`, `journalModal.js`, `screens.js`, `gameData.js`, `achievements.js`, `cutsceneEngine.js`.
3. **Ketidakselarasan Tema UI Gelap Modern vs Kayu/Perkamen Stardew:**
   - *Masalah:* Saat ini `css/base.css` menggunakan palet abu-hijau gelap modern (`#141a17`, `#1d2622`, `border-radius: 12px` halus), sedangkan `.warta-paper-card`, `.journal-book-page`, dan `.rpg-dialogue-box` memakai kayu & perkamen hangat.
   - *Solusi:* Perbarui token di [css/base.css](css/base.css) agar seluruh panel utama (Prep, Modal Jurnal, Laporan Malam, Kotak Dialog, Kartu Karyawan) memakai bingkai kayu jati 2px/bevel pixel + permukaan perkamen/kayu espresso hangat yang konsisten.
4. **Efek Anime Berlebih (`animeFx.js`) vs Nuansa Nostalgia Halus:**
   - *Masalah:* `drawAnimePortraitAura` (api merah, aura ungu JoJo `ゴゴゴ`), `shadowBlur` neon besar, dan speedlines penuh layar terasa terlalu *over-the-top* dibanding nuansa puitis *A Space for the Unbound*.
   - *Solusi:* Kalibrasi ulang `animeFx.js` & `cinemaDirector.js` menjadi efek pixel art yang lebih puitis dan tajam (cahaya *rim light* warna senja/fajar, kilau kaca mata 1-frame tajam, *manpu* pixel art bersih, dan *impact frame* terbatas hanya pada puncak cerita).
5. **Bilinear Smoothing & Sub-Pixel Drift:**
   - *Masalah:* `imageSmoothingEnabled = true` di 7 titik renderer mengaburkan tepi piksel.
   - *Solusi:* Buat utilitas tunggal `js/render/pixelContext.js` (`configurePixelCtx(ctx)`, `snap(v)`, `drawPixelImage(ctx, img, ...)`) yang wajib dipakai semua renderer visual agar aturan nearest-neighbor & integer snapping tidak pernah terlewat lagi.

### 5.2 Urutan Eksekusi Bertahap yang Disarankan (Siap Masuk Roadmap Fase 5)
1. **Tahap A — Fondasi Pixel Crisp & Token Palet:** Buat `js/render/pixelContext.js` + `js/config/paletteConfig.js` (5 palet waktu & outline `#2A1A14`), matikan `imageSmoothingEnabled` di semua renderer pixel, dan selaraskan token UI kayu/perkamen di `css/base.css`–`css/minigames.css`.
2. **Tahap B — Pustaka Ikon Pixel & Pembersihan 562 Emoji OS:** Buat `ui_icons_16.png` / helper `renderPixelIcon()`, bersihkan emoji dari Canvas (`kopitiamCanvas.js`, `cityMapCanvas.js`), `index.html`, minigame, lalu Prep & Dashboard.
3. **Tahap C — Upgrade Pipeline Aset & Sprite Sheet:** Ubah `tools/process_sprites.py` agar mendukung mode `--pixel-art` (nearest-neighbor), isi sprite sheet full-body di `assets/sprites/raw/`, 6 potret HR, dan 6 potret VIP.
4. **Tahap D — Upgrade Cutscene Sinematik *ASFTU*:** Aktifkan 3-lapis parallax nyata, sistem ekspresi + kedip mata + lip-sync di `pixelArtAtlas.js`/`cutsceneEngine.js`, `beatPauseMs`, dan dukungan `keyCg` full-screen.
