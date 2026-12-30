# KOHPITIAM — Panduan & Inventaris Aset Visual Terpadu

Dokumen ini menjadi katalog tunggal untuk seluruh aset visual **KOHPITIAM** — mencakup aset yang sudah aktif, daftar slot aset yang belum terisi (beserta fallback otomatisnya), dan prosedur pipeline otomatis lewat [tools/process_sprites.py](tools/process_sprites.py).

---

## 1. Aset yang Sudah Terpasang (`assets/art/`)

| Kategori | File | Resolusi / Format | Status |
| :--- | :--- | :--- | :--- |
| Latar Interior Kedai | `bg_kopitiam_interior.webp` | 16:9 WebP | ✅ Terpasang |
| Latar Jalanan Pecinan | `bg_cutscene_street.webp` | 16:9 WebP | ✅ Terpasang |
| Latar Subuh Kedai | `bg_cutscene_dawn.webp` | 16:9 WebP | ✅ Terpasang |
| Latar Sidang Bank Hari 7 | `bg_cutscene_bank.webp` | 16:9 WebP | ✅ Terpasang (`bank_office` & `day7_pre_duel`) |
| Potret Cerita & Krisis (11) | `portrait_{awen,pakhok,kaksiti,bryan,ratna,engkong,jukir,ormas,mafia,darto,ojol}.webp` | 1:1 WebP | ✅ Terpasang |
| Cutout Transparan (11) | `cutout_{awen,pakhok,kaksiti,bryan,ratna,engkong,jukir,ormas,mafia,darto,ojol}.png` | RGBA PNG | ✅ Terpasang |

---

## 2. Daftar Slot Aset Opsional / Kurang (Siap Pakai Otomatis!)

Kode di [pixelArtAtlas.js](js/render/pixelArtAtlas.js), [spriteSheetEngine.js](js/render/spriteSheetEngine.js), dan [gameData.js](js/data/gameData.js) **tidak lagi memaksa daur ulang potret**. Cukup masukkan file gambar sesuai nama persis di bawah lalu jalankan `tools/process_sprites.py` — game otomatis memprioritaskan aset baru dan tetap memakai fallback rapi bila file belum tersedia (tanpa error `404` di Console).

### A. Potret Unik Karyawan HR (6 Slot — `assets/art/`)
*(Catatan: `kaksiti` sudah punya `portrait_kaksiti.webp` sendiri.)*

| ID Staf | Nama File Target | Peran | Fallback Otomatis Saat Kosong |
| :--- | :--- | :--- | :--- |
| `budi_magang` | `assets/art/portrait_budi_magang.webp` | Barista Junior | `portrait_awen.webp` |
| `rina_kasir` | `assets/art/portrait_rina_kasir.webp` | Kasir & Frontdesk | `portrait_ratna.webp` |
| `joko_roaster` | `assets/art/portrait_joko_roaster.webp` | Master Barista & Dapur | `portrait_darto.webp` |
| `dinda_pelayan` | `assets/art/portrait_dinda_pelayan.webp` | Pramusaji & Take-out | `portrait_kaksiti.webp` |
| `udin_logistik` | `assets/art/portrait_udin_logistik.webp` | Staf Gudang & Kebersihan | `portrait_ojol.webp` |
| `cici_mei` | `assets/art/portrait_cici_mei.webp` | Supervisor Operasional | `portrait_ratna.webp` |

*Rekomendasi spesifikasi:* `512×512` (1:1), WebP atau PNG, gaya potret 32-bit anime serasi dengan `portrait_awen.webp`.

### B. Potret Studio VIP Streamer (6 Slot — `assets/art/`)

| ID VIP | Nama File Target | Karakter | Fallback Otomatis Saat Kosong |
| :--- | :--- | :--- | :--- |
| `vip_windah` | `assets/art/portrait_vip_windah.webp` | Bang Brando (Windah) | Prosedural `bakeVipStreamerPortrait()` |
| `vip_miawaug` | `assets/art/portrait_vip_miawaug.webp` | Bang Reggie (MiawAug) | Prosedural `bakeVipStreamerPortrait()` |
| `vip_deankt` | `assets/art/portrait_vip_deankt.webp` | Mas Dean (DeanKT) | Prosedural `bakeVipStreamerPortrait()` |
| `vip_luthfi` | `assets/art/portrait_vip_luthfi.webp` | Bang Upi (Luthfi) | Prosedural `bakeVipStreamerPortrait()` |
| `vip_tara` | `assets/art/portrait_vip_tara.webp` | Bang Tara (Tara Arts) | Prosedural `bakeVipStreamerPortrait()` |
| `vip_arap` | `assets/art/portrait_vip_arap.webp` | Bang Arap (Reza Arap) | Prosedural `bakeVipStreamerPortrait()` |

### C. Full-Body Character Sprites & Sprite Sheets (`assets/sprites/raw/`)

Letakkan gambar karakter full-body (PNG/WebP/JPG, latar transparan atau polos) di folder `assets/sprites/raw/` dengan konvensi penamaan:
- `<charId>.png` → pose diam (`idle`, 1 frame)
- `<charId>_walk.png` → animasi jalan (strip horizontal 2, 4, atau 6 frame)
- `<charId>_run.png` → animasi lari/sprint saat **Fokus Seduh** (strip horizontal 2, 4, atau 6 frame)

**Daftar `<charId>` yang didukung langsung oleh `kopitiamCanvas.js` & `cinemaDirector.js`:**
- Karakter utama: `awen`, `pakhok`, `kaksiti`, `bryan`, `ratna`, `engkong`, `jukir`, `ormas`, `mafia`, `darto`, `ojol`
- Karyawan HR: `budi_magang`, `rina_kasir`, `joko_roaster`, `dinda_pelayan`, `udin_logistik`, `cici_mei`
- VIP Streamer: `vip_windah`, `vip_miawaug`, `vip_deankt`, `vip_luthfi`, `vip_tara`, `vip_arap`

---

## 3. Cara Mengaktifkan Aset Baru (Pipeline Otomatis)

Setelah menaruh file potret baru di `assets/art/` atau full-body sprite di `assets/sprites/raw/`, jalankan salah satu perintah berikut dari folder `kohpitiam/`:

```powershell
# 1. Pindai cepat & perbarui assets/sprites/manifest.json (tanpa rembg, langsung aktifkan potret/bg/sprite transparan):
python tools/process_sprites.py --manifest-only

# 2. Potong latar & potong frame otomatis hanya untuk sprite baru di assets/sprites/raw/:
python tools/process_sprites.py --raw-only

# 3. Proses penuh: cutout seluruh potret + proses seluruh sprite raw + perbarui manifest.json:
python tools/process_sprites.py
```

`assets/sprites/manifest.json` akan langsung dibaca oleh `pixelArtAtlas.js` dan `spriteSheetEngine.js` saat game dibuka (dengan `cache: 'no-store'`), sehingga aset baru langsung menggantikan fallback tanpa perlu mengubah satu baris kode pun.
