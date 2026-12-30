# RULES: Aturan Kerja Permanen Proyek KOHPITIAM

Aturan ini wajib dipatuhi di setiap sesi pengembangan oleh AI:

1. **Batas Folder Kerja:** Semua perubahan hanya dilakukan di dalam `kohpitiam/`. Jangan mengubah, menghapus, atau menyinkronkan `kohpitiam_godot/` kecuali diminta eksplisit.
2. **Satu Sumber Kebenaran untuk Angka & Teks:** Semua konstanta balancing, timer minigame, target skor, parameter pasar, bunga/plafon pinjaman, dan syarat ending wajib berada di `js/config/balanceConfig.js` (dan koordinat ruang di `js/config/layoutConfig.js`). Teks UI (`conditionText`, briefing Subuh, label BA Task) wajib di-render dari nilai konfigurasi tersebut agar tidak pernah bertentangan dengan kode.
3. **Dilarang Mutasi Kas/Stat Sembarangan:** Setelah lapisan transaksi kas terpasang, semua perubahan `state.kas` wajib lewat helper transaksi terpadu (bukan `state.kas +=` atau `state.kas -=` langsung di UI) agar `dailyLedger`, Waterfall, dan `saveGame` selalu sinkron.
4. **Tanpa Placeholder & Jalan Pintas:** Dilarang menulis stub kosong, komentar TODO pengganti fitur, angka dummy permanen (seperti What-If terpisah dari engine), atau kunci jawaban terang-terangan di minigame.
5. **Satu Tugas per Sesi:** Hanya kerjakan satu item checkbox paling atas yang belum dicentang di `ROADMAP.md`. Jangan melakukan refaktor besar di luar lingkup tugas tersebut.
6. **Rencana Dulu, Kode Belakangan:** Sebelum mengedit file kode apa pun, wajib jelaskan rencana singkat (file yang diubah, dampak ke fitur lain, dan cara uji), lalu tunggu balasan "Lanjut".
7. **Jaga Modularitas & DOM Stabil:** Hindari menambah beban ke file monolitik. Untuk UI Fase Prep, prioritaskan pembaruan DOM parsial agar fokus input dan posisi scroll tidak melompat.
8. **Verifikasi Wajib & Transparan:** Jangan menyatakan tugas selesai sebelum dicek dari error sintaks/logika dan (jika menyentuh rumus ekonomi, ending, save, atau API) lulus skrip tes otomatis. Jangan menandai `[x]` di `ROADMAP.md` sebelum pemain mengonfirmasi hasil tes.
9. **Kompatibilitas Save:** Setiap perubahan struktur `state` wajib menaikkan `schemaVersion` dan menyediakan jalur migrasi di `loadGame()` agar save lama di `localStorage` tidak rusak.
10. **Diet Teks UI:** Teks yang tampil langsung di kartu, tombol, atau instruksi maksimal sekitar 12 kata. Penjelasan bisnis yang panjang wajib masuk toggle Detail/Info opsional.
11. **Gaya Bahasa:** Pakai Bahasa Indonesia sehari-hari yang santai dan membumi (tanpa kata korporat kaku seperti "optimalisasi", "komprehensif", "signifikan", "implementasi", "oleh karena itu", "krusial"). Dilarang memakai tanda em-dash dan titik koma di teks game.
