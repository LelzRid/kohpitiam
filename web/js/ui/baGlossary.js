// KOHPITIAM — Everyday Business Glossary & Accessible Live Tooltips (Single Source of Truth)

export const BA_GLOSSARY = {
  hpp_live: {
    term: 'HPP',
    plain: 'modal bahan per porsi',
    short: 'Modal bahan mentah untuk bikin 1 porsi menu sesuai harga pasar hari ini.',
    formula: 'HPP = Total harga bahan dipakai per porsi'
  },
  margin_kontribusi: {
    term: 'Margin Kontribusi',
    plain: 'untung per porsi setelah potong bahan',
    short: 'Sisa untung dari 1 porsi setelah potong modal bahan, dipakai nutup biaya harian.',
    formula: 'Untung/Porsi = Harga Jual - HPP'
  },
  solvabilitas: {
    term: 'Solvabilitas',
    plain: 'uang siap pakai buat bayar bank',
    short: 'Uang kas bersih (setelah kurangi utang bank) dibanding target cicilan Hari 7.',
    formula: 'Kas Bersih = Saldo Kas - Utang Bank'
  },
  opex: {
    term: 'OpEx',
    plain: 'biaya rutin di luar bahan',
    short: 'Biaya operasional rutin harian di luar belanja bahan seperti listrik, air, dan gas.',
    formula: 'OpEx = Biaya dasar harian + listrik alat'
  },
  laba_rugi: {
    term: 'Laba / Rugi',
    plain: 'untung bersih setelah semua biaya',
    short: 'Sisa uang dari penjualan setelah dipotong modal bahan, gaji staf, OpEx, dan sewa.',
    formula: 'Laba Bersih = Omzet - Bahan - Gaji - OpEx'
  },
  fifo: {
    term: 'FIFO',
    plain: 'pakai stok lama dulu biar tidak basi',
    short: 'Habiskan stok bahan lama lebih dulu supaya susu, roti, dan es tidak basi.',
    formula: 'Bahan basi ditekan lewat Freezer dan staf gudang'
  },
  matriks_bcg: {
    term: 'Matriks BCG',
    plain: 'peta menu laris vs untung besar',
    short: 'Peta pengelompokan menu dari yang paling laris sampai yang paling menguntungkan.',
    formula: 'Kanan = makin laris, Atas = makin untung per porsi'
  },
  bep: {
    term: 'Titik Impas (BEP)',
    plain: 'minimal porsi biar modal balik',
    short: 'Minimal porsi yang harus laku hari ini supaya biaya gaji, listrik, dan sewa ketutup.',
    formula: 'BEP = Biaya Tetap Harian ÷ Untung per Porsi'
  }
};

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderBaTerm(termKey, displayLabel = null, customTooltip = null) {
  const entry = BA_GLOSSARY[termKey];
  if (!entry) return displayLabel || termKey;
  const label = displayLabel || entry.term;
  const tipText = customTooltip || `${entry.short}\n${entry.formula}`;
  const safeTip = escapeAttr(tipText);
  return `<span class="ba-term-tip" tabindex="0" data-ba-term="${termKey}" data-tooltip="${safeTip}" title="${safeTip}">${label}<span class="ba-tip-icon" aria-hidden="true">?</span></span>`;
}
