// KOHPITIAM — Centralized Per-Screen Spotlight Tutorial Scripts (Everyday Indonesian, Live Numbers)

import {
  calculateBreakEvenAnalysis,
  calculateStockForecast,
  formatRp
} from '../engine/state.js';

function compactShortRp(num) {
  const n = Math.round(Number(num) || 0);
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs >= 1000000) return `${sign}Rp${(abs / 1000000).toFixed(2).replace('.', ',')} Juta`;
  if (abs >= 1000) return `${sign}Rp${Math.round(abs / 1000)} Ribu`;
  return `${sign}Rp${abs}`;
}

export const PREP_TAB_TO_TOUR = {
  batask: 'prep_task',
  supply: 'prep_market',
  pricing: 'prep_pricing',
  strategy: 'prep_strategy',
  interior: 'prep_interior',
  hr: 'prep_hr',
  empire: 'prep_empire'
};

export const TUTORIAL_SCRIPTS = {
  prep_task: {
    key: 'prep_task',
    label: 'Tugas Analisis Bisnis',
    buildSteps({ state }) {
      const bep = calculateBreakEvenAnalysis(state);
      const forecast = calculateStockForecast(state);
      return [
        {
          selector: '[data-tour="prep-tabs"]',
          shape: 'rounded',
          preferredSide: 'bottom',
          title: 'Tab Pagi: Prioritas vs Ekspansi',
          subtitle: 'Urutan cek persiapan tiap pagi',
          body: 'Fokus cek 3 tab <strong>Prioritas Hari Ini</strong> dulu tiap pagi. Tab <strong>Ekspansi Lanjutan</strong> boleh dibuka nanti kalau kas sudah longgar.'
        },
        {
          selector: '[data-tour="prep-task-card"]',
          shape: 'rounded',
          preferredSide: 'right',
          title: 'Keputusan Wajib Pagi Ini',
          subtitle: 'Pilih 1 kartu sebelum buka kedai',
          body: 'Pilih 1 kartu keputusan buat menentukan arah kedai hari ini. Klik <strong>Lihat Detail &amp; Pertimbangan Bisnis</strong> di bawahnya kalau mau baca alasannya.'
        },
        {
          selector: '[data-tour="prep-sidebar"]',
          shape: 'rounded',
          preferredSide: 'left',
          title: 'Info Harian & Target BEP',
          subtitle: 'Koran, cuaca, dan minimal laku',
          body: `Pantau berita, perkiraan <strong>~${forecast.expectedCustomers} tamu</strong>, dan target impas <strong>${bep.bepUnits} porsi</strong> hari ini di sisi kanan.`
        },
        {
          selector: '[data-tour="prep-open-btn"]',
          shape: 'rounded',
          preferredSide: 'bottom',
          title: 'Tombol Buka Kedai',
          subtitle: 'Terbuka otomatis setelah memilih',
          body: 'Selama belum memilih keputusan, tombol ini masih terkunci. Begitu kamu pilih 1 kartu, tombol langsung berubah jadi <strong>Buka Kedai</strong>.'
        }
      ];
    }
  },

  prep_market: {
    key: 'prep_market',
    label: 'Pasar Bahan Mentah',
    buildSteps({ state }) {
      const forecast = calculateStockForecast(state);
      return [
        {
          selector: '[data-tour="market-news"]',
          shape: 'rounded',
          preferredSide: 'bottom',
          title: 'Berita Pasar Harian',
          subtitle: 'Sinyal bahan diskon atau naik harga',
          body: 'Baca kabar pasar pagi ini dulu biar tahu bahan mana yang lagi murah buat diborong atau lagi mahal.'
        },
        {
          selectors: [
            '[data-tour="market-stock-badge"]',
            '[data-tour="market-stock-status"]',
            '[data-tour="market-trend"]'
          ],
          shape: 'rounded',
          preferredSide: 'bottom',
          title: 'Cek Stok & Grafik Tren',
          subtitle: 'Angka stok, status Kurang/Cukup, dan TREN',
          body: `Angka bulat di kiri itu stok sekarang, label <strong>Kurang/Cukup</strong> nunjukin kebutuhan ~${forecast.expectedCustomers} tamu, dan grafik <strong>TREN</strong> lihat arah harganya.`
        },
        {
          selector: '[data-tour="market-buy-controls"]',
          shape: 'rounded',
          preferredSide: 'left',
          title: 'Atur Jumlah & Beli',
          subtitle: 'Tambah jumlah cepat lalu bayar',
          body: 'Pakai tombol <strong>-5, +5, +20</strong> buat atur jumlah belanja, lalu klik tombol <strong>Beli</strong> di bawahnya.'
        },
        {
          selector: '[data-tour="market-auto-gap"]',
          shape: 'rounded',
          preferredSide: 'bottom',
          allowTargetClick: true,
          title: 'Isi Cepat Sesuai Perkiraan',
          subtitle: 'Tombol pintas lengkapi stok',
          body: 'Malas hitung satu per satu? Klik tombol ini buat langsung melengkapi bahan yang masih kurang hari ini.'
        }
      ];
    }
  },

  prep_pricing: {
    key: 'prep_pricing',
    label: 'Harga Jual, HPP & BEP',
    buildSteps({ state }) {
      const bep = calculateBreakEvenAnalysis(state);
      const avgProfitPct = Math.min(95, Math.max(5, Math.round((bep.avgContributionMargin / Math.max(1, bep.avgPrice)) * 100)));
      const avgHppPct = 100 - avgProfitPct;
      return [
        {
          selector: '[data-tour="pricing-kpi-tiles"]',
          shape: 'rounded',
          preferredSide: 'bottom',
          title: '4 Angka Inti Harga & BEP',
          subtitle: 'Biaya tetap, untung per porsi, dan impas',
          body: `Biaya tetap hari ini <strong>${formatRp(bep.fixedDailyCost)}</strong> dan untung <strong>${formatRp(bep.avgContributionMargin)}/porsi</strong>, jadi minimal laku <strong>${bep.bepUnits} porsi</strong> (<strong>${formatRp(bep.bepRevenue)}</strong>).`
        },
        {
          selectors: [
            '[data-tour="pricing-ratio-legend"]',
            '[data-tour="pricing-ratio-track"]'
          ],
          shape: 'rounded',
          preferredSide: 'bottom',
          title: 'Modal Bahan vs Laba Kotor',
          subtitle: 'Perbandingan biaya bahan dan untung',
          body: `Bagian oranye itu modal bahan (<strong>${avgHppPct}%</strong>) dan bagian hijau itu laba kotor per porsi (<strong>${avgProfitPct}%</strong>).`
        },
        {
          selector: '[data-tour="pricing-first-menu"]',
          shape: 'rounded',
          preferredSide: 'top',
          title: 'Atur Harga Tiap Menu',
          subtitle: 'Cek modal, label harga, dan tombol - / +',
          body: 'Lihat modal bahan vs bungkus dan status harga (<strong>Pas</strong>, <strong>Laris</strong>, atau <strong>Mahal</strong>), lalu pakai <strong>- / +</strong> buat geser harga jual.'
        }
      ];
    }
  },

  prep_strategy: {
    key: 'prep_strategy',
    label: 'Lab Strategi & Kebijakan',
    buildSteps() {
      return [
        {
          selector: '[data-tour="strategy-diag-bars"]',
          shape: 'rounded',
          preferredSide: 'bottom',
          title: 'Indikator Kesehatan Kedai',
          subtitle: 'Margin Kotor & Solvabilitas Kas',
          body: 'Cek dua bar ini dulu buat lihat kesehatan untung dan kas kedai hari ini sebelum pilih strategi.'
        },
        {
          selectors: [
            '[data-tour="strategy-decision-banner"]',
            '[data-tour="strategy-options"]',
            '[data-tour="strategy-detail"]'
          ],
          shape: 'rounded',
          preferredSide: 'bottom',
          title: 'Strategi Harian (Opsional)',
          subtitle: 'Bonus Data +1 kalau dipilih',
          body: 'Bagian ini opsional tapi kasih bonus <strong>Data +1</strong>. Klik <strong>Lihat Detail Dampak</strong> di bawahnya kalau mau baca plus minusnya.'
        },
        {
          selector: '[data-tour="strategy-policies"]',
          shape: 'rounded',
          preferredSide: 'top',
          title: '3 Tuas Kebijakan Harian',
          subtitle: 'Takaran, Kanal Jual, Happy Hour',
          body: 'Atur takaran resep, fokus kanal jualan, dan diskon sore di sini. Setelannya bisa kamu ubah kapan saja.'
        }
      ];
    }
  },

  prep_interior: {
    key: 'prep_interior',
    label: 'Interior & Alat Dapur',
    buildSteps() {
      return [
        {
          selectors: [
            '[data-tour="interior-floorplan"]',
            '[data-tour="interior-auto-note"]'
          ],
          shape: 'rounded',
          preferredSide: 'bottom',
          title: 'Lantai Duduk & Alat Otomatis',
          subtitle: 'Pasang meja atau sofa 1 per 1',
          body: 'Klik petak kosong buat pasang meja atau sofa di lantai. Alat dapur dan AC langsung terpasang otomatis tanpa makan kursi.'
        },
        {
          selector: '[data-tour="interior-toolbar"]',
          shape: 'rounded',
          preferredSide: 'bottom',
          title: 'Rapikan atau Jual Furnitur',
          subtitle: 'Mode Angkat & Jual Terpilih (70%)',
          body: 'Pakai <strong>Mode Angkat / Pindah</strong> buat mengangkat meja dari lantai. Kalau mau dijual, pilih barangnya lalu klik <strong>Jual Terpilih (70%)</strong>.'
        },
        {
          selector: '[data-tour="interior-floor-catalog"]',
          shape: 'rounded',
          preferredSide: 'top',
          title: 'Katalog Furnitur Ruang Duduk',
          subtitle: 'Tambah kursi biar antrean lancar',
          body: 'Klik <strong>+ Beli 1</strong> buat beli meja, sofa, atau dekorasi ke tas, lalu pasang langsung di lantai atas.'
        }
      ];
    }
  },

  prep_hr: {
    key: 'prep_hr',
    label: 'Karyawan & Rekrutmen',
    buildSteps() {
      return [
        {
          selector: '[data-tour="hr-shift-bar"]',
          shape: 'rounded',
          preferredSide: 'bottom',
          title: 'Kondisi Shift Kedai Utama',
          subtitle: 'Output, Energi, Moral & Bonus Peran',
          body: 'Bar ini nunjukin tenaga, moral, kecepatan tim, dan bonus peran aktif yang langsung ngaruh ke ramai kedai.'
        },
        {
          selector: '[data-tour="hr-active-card"]',
          fallbackSelector: '[data-tour="hr-active-body"]',
          shape: 'rounded',
          preferredSide: 'right',
          title: 'Rawat Staf Aktif',
          subtitle: 'Energi, Moral, 4 Stat & Tombol Aksi',
          body: 'Pantau <strong>Energi Shift</strong>, <strong>Moral Kerja</strong>, dan 4 stat tiap staf. Pakai <strong>Latih &amp; Bonus</strong>, <strong>Istirahat</strong>, atau <strong>Pecat</strong> sesuai kebutuhan.'
        },
        {
          selector: '[data-tour="hr-candidates"]',
          shape: 'rounded',
          preferredSide: 'top',
          title: 'Bursa Pencari Kerja',
          subtitle: 'Cek spesialisasi peran sebelum rekrut',
          body: 'Tiap pelamar punya peran unik seperti kasir, roaster, atau logistik. Cek efek peran dan gajinya dulu sebelum klik <strong>+ Rekrut</strong>.'
        }
      ];
    }
  },

  prep_empire: {
    key: 'prep_empire',
    label: 'Peta Cabang, Bank & Riset',
    buildSteps() {
      return [
        {
          selector: '[data-tour="empire-map-panel"]',
          shape: 'rounded',
          preferredSide: 'bottom',
          title: 'Peta Kota & Ekspansi Cabang',
          subtitle: 'Cek lokasi, sewa, laba & ROI',
          body: 'Klik lokasi di peta buat cek keramaian, sewa mingguan, perkiraan laba autopilot, dan hitungan balik modal (ROI) di kanan.'
        },
        {
          selector: '[data-tour="empire-bank-section"]',
          shape: 'rounded',
          preferredSide: 'top',
          title: 'Bank & Pinjaman Modal Usaha',
          subtitle: 'Plafon, bunga kontrak & Hari 7',
          body: 'Pinjaman ikut plafon kredit dengan bunga terkunci per kontrak. Ingat, sisa utang ikut memotong penilaian kas bersih Hari 7.'
        },
        {
          selector: '[data-tour="empire-rd-supplier"]',
          shape: 'rounded',
          preferredSide: 'top',
          title: 'R&D Menu & Kualitas Supplier',
          subtitle: 'Grosir Ekonomis, Standar, Artisan',
          body: 'Pilih tier supplier sesuai target rasa dan modal bahan, lalu riset resep spesial buat nambah menu untung besar.'
        }
      ];
    }
  },

  ops_phase: {
    key: 'ops_phase',
    label: 'Operasional Kedai',
    buildSteps() {
      return [
        {
          selector: '[data-tour="ops-clock"]',
          shape: 'rounded',
          preferredSide: 'bottom',
          title: 'Jam Shift & Status Toko',
          subtitle: 'Pantau waktu, kas, stok & kepuasan',
          body: 'Pantau jam buka sampai tutup shift di sini. Cek juga <strong>Kas Riil</strong> di bar atas dan <strong>Ringkasan Live</strong> di kanan buat lihat omzet, stok, dan kepuasan tamu.'
        },
        {
          selector: '[data-tour="ops-speed-controls"]',
          shape: 'rounded',
          preferredSide: 'bottom',
          title: 'Kecepatan, Jeda & Tutup Cepat',
          subtitle: 'Atur tempo shift sesuai selera',
          body: 'Pakai <strong>1x, 2x, 3x</strong> buat atur kecepatan, tombol jeda buat berhenti sebentar, atau <strong>Tutup</strong> buat langsung mempercepat sampai akhir shift.'
        },
        {
          selector: '[data-tour="ops-boost-btn"]',
          shape: 'rounded',
          preferredSide: 'bottom',
          title: 'Fokus Seduh (Barista Boost)',
          subtitle: 'Percepat layanan saat ramai',
          body: 'Saat antrean mulai padat, tekan <strong>SPASI</strong> atau klik tombol ini buat mengaktifkan <strong>Fokus Seduh</strong> biar pesanan cepat beres.'
        },
        {
          selector: '#kopitiam-canvas',
          canvasRect: { x: 108, y: 210, w: 324, h: 216, logicalW: 960, logicalH: 580 },
          shape: 'rounded',
          preferredSide: 'right',
          title: 'Interaksi Langsung di Kedai',
          subtitle: 'Antrean, koin tip, Mochi & VIP',
          body: 'Klik pelanggan antre buat seduh cepat, klik koin di meja buat ambil tip, elus kucing <strong>Mochi</strong>, dan sambut <strong>VIP YouTuber Live</strong> saat datang.'
        }
      ];
    }
  },

  dashboard: {
    key: 'dashboard',
    label: 'Dashboard Analitik',
    buildSteps({ prefix = 'dash', state, bep, servedCount = 0, netVal = 0, cashTargetLabel = 'Rp5 Juta' }) {
      const activeBep = bep || calculateBreakEvenAnalysis(state);
      const netStr = `${netVal >= 0 ? '+' : ''}${compactShortRp(netVal)}`;
      const kasStr = compactShortRp(state.kas);
      return [
        {
          selector: `[data-tour="${prefix}-laba"]`,
          shape: 'rounded',
          preferredSide: 'bottom',
          title: 'Laba / Rugi',
          subtitle: 'Uang masuk dikurangi semua biaya',
          body: `Hari ini hasil bersih kedai <strong>${netStr}</strong>. Jaga angka ini tetap hijau biar usaha makin kuat.`
        },
        {
          selector: `[data-tour="${prefix}-bep"]`,
          shape: 'rounded',
          preferredSide: 'bottom',
          title: 'Titik Impas (BEP)',
          subtitle: 'Minimal porsi laku biar modal balik',
          body: `Minimal laku <strong>${activeBep.bepUnits} porsi</strong> hari ini (baru terjual <strong>${servedCount}</strong>). Lewat angka ini kedai mulai untung.`
        },
        {
          selector: `[data-tour="${prefix}-kas"]`,
          shape: 'rounded',
          preferredSide: 'bottom',
          title: 'Saldo Kas',
          subtitle: 'Uang tunai siap dipakai besok',
          body: `Kas sekarang <strong>${kasStr}</strong> dari target <strong>${cashTargetLabel}</strong>. Uang ini dipakai belanja bahan dan bayar bank.`
        },
        {
          selector: `[data-tour="${prefix}-advanced"]`,
          shape: 'rounded',
          preferredSide: 'top',
          allowTargetClick: true,
          title: 'Analisis Lengkap',
          subtitle: 'Detail tambahan (opsional)',
          body: 'Mau ngintip grafik arus kas, menu terlaris, dan stok gudang? Klik baris ini kapan saja kalau butuh detail.'
        }
      ];
    }
  }
};

export function hasTutorialScript(tourKey) {
  return Boolean(tourKey && TUTORIAL_SCRIPTS[tourKey]);
}

export function getTutorialSteps(tourKey, ctx = {}) {
  const def = TUTORIAL_SCRIPTS[tourKey];
  if (!def || typeof def.buildSteps !== 'function') return [];
  return def.buildSteps(ctx) || [];
}
