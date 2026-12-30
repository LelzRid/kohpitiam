// KOHPITIAM — Complete 11 Endings Matrix & Evaluation Engine (GDD Pages 8-13)

import { ENDING_BALANCE } from '../config/balanceConfig.js';
import { getTotalBankDebt } from '../engine/state.js';

function fmtRpEnd(num) {
  return `Rp${Math.round(Number(num) || 0).toLocaleString('id-ID')}`;
}

export const ENDINGS = {
  1: {
    id: 1,
    name: 'Ikon Pusaka Kawasan',
    subtitle: 'True Good Ending',
    category: 'True Good',
    badgeClass: 'gold',
    sceneTheme: 'golden_heritage',
    get conditionText() {
      const eb = ENDING_BALANCE;
      return `Menang Duel H7 | Kas Bersih ≥ ${fmtRpEnd(eb.bankKasMin)} | Percaya ≥ ${eb.ending1.percayaMin} | Data ≥ ${eb.ending1.dataMin} | Menang Ormas atau Pungli`;
    },
    story: 'Bu Ratna mengagumi laporan keuangan yang rapi dan bukti legalitas yang tak terbantahkan. Bank menyetujui restrukturisasi penuh sekaligus menawarkan modal ekspansi. Kedai Hok Seng naik level ke Tier 3 dengan interior marmer peranakan klasik. Kak Siti mendapat kenaikan gaji, trotoar bersih dari pungli berkat persatuan pedagang ruko, dan kedai dinobatkan sebagai warisan kuliner legendaris kawasan.',
    lesson: 'Keberhasilan bisnis bukan sekadar menumpuk laba, melainkan menjaga harmoni antara tata kelola data yang presisi dan kepercayaan komunitas.'
  },
  2: {
    id: 2,
    name: 'Raja Kopi Ojol & Cloud Kitchen',
    subtitle: 'Modern Digital Pivot',
    category: 'Tech / Pivot',
    badgeClass: '',
    sceneTheme: 'cloud_kitchen',
    get conditionText() {
      const eb = ENDING_BALANCE;
      return `Menang Duel H7 | Kas Bersih ≥ ${fmtRpEnd(eb.bankKasMin)} | Data ≥ ${eb.ending2.dataMin} | Percaya ${eb.ending2.percayaMin} s.d. ${eb.ending2.percayaMax} (atau jalur netral)`;
    },
    story: 'Awen menyadari bahwa omzet terbesar datang dari take-out cup plastik saat cuaca panas terik dan pesanan aplikasi daring. Area ruko fisik diperkecil menjadi dapur seduh cepat saji (cloud kitchen), menghilangkan area meja nongkrong. Omzet melesat 300%, utang bank lunas dalam sekejap. Pak Hok sempat rindu suasana meja marmer yang ramai obrolan, namun bangga kedainya bertahan di era digital.',
    lesson: 'Adaptasi model bisnis berbasis data tren pesanan sering kali menuntut pengorbanan romantisme masa lalu demi efisiensi operasional.'
  },
  3: {
    id: 3,
    name: 'Benteng Solidaritas Rakyat',
    subtitle: 'Community Shield',
    category: 'Communal',
    badgeClass: '',
    sceneTheme: 'community_shield',
    get conditionText() {
      const eb = ENDING_BALANCE;
      return `Menang Duel H7 | Kas Bersih ${fmtRpEnd(eb.ending3.kasMin)}–${fmtRpEnd(eb.ending3.kasMax)} | Percaya ≥ ${eb.ending3.percayaMin} | Menang Pungli & Mafia Tanah`;
    },
    story: 'Margin kedai sangat tipis karena Awen menolak menaikkan harga demi menjaga daya beli mahasiswa dan tukang ojek. Namun, saat mafia tanah dan oknum preman mencoba menekan kedai, ratusan pelanggan tetap dan warga sekitar turun tangan membuat barikade di depan ruko. Bank menerima setoran cicilan tepat waktu, dan kedai Pak Hok resmi diakui sebagai rumah komunal bersama warga kota.',
    lesson: 'Modal sosial (social capital) yang kuat adalah aset tak berwujud yang mampu melindungi bisnis dari risiko eksternal non-finansial.'
  },
  4: {
    id: 4,
    name: 'Untung Berlimpah, Jiwa Melayang',
    subtitle: 'The Ruthless Tycoon',
    category: 'Bad Capitalist',
    badgeClass: 'danger',
    sceneTheme: 'ruthless_tycoon',
    get conditionText() {
      const eb = ENDING_BALANCE;
      return `Menang Duel H7 | Kas Bersih ≥ ${fmtRpEnd(eb.ending4.kasMin)} & Percaya ≤ ${eb.ending4.percayaMax} (atau Oplosan + Potong Gaji & Percaya ≤ ${eb.ending4.exploitativeFlagsPercayaMax})`;
    },
    story: 'Utang bank lunas dengan sangat mudah. Namun, Kak Siti mengundurkan diri sambil menangis karena gajinya dipotong, dan Engkong Lim tidak pernah datang lagi setelah tahu kopi susunya dioplos jagung. Kedai ramai oleh pembeli selewat yang tidak peduli rasa, namun kehangatan kedai ayah telah musnah sepenuhnya.',
    lesson: 'Mengorbankan etika dan kepuasan pelanggan demi cash balance instan akan menciptakan bisnis yang rapuh dalam jangka panjang.'
  },
  5: {
    id: 5,
    name: 'Sarang Upeti & Kompromi Abu-Abu',
    subtitle: 'The Co-opted Business',
    category: 'Gray Satire',
    badgeClass: 'danger',
    sceneTheme: 'gray_satire',
    get conditionText() {
      const eb = ENDING_BALANCE;
      return `Menang Duel H7 | Kas Bersih ≥ ${fmtRpEnd(eb.bankKasMin)} | Percaya ≤ ${eb.ending5.percayaMax} | Kompromi / Kalah Ormas atau Pungli`;
    },
    story: 'Cicilan bank terbayar, namun kedai berubah fungsi. Separuh meja luar ruko secara permanen dikuasai oleh oknum ormas dan juru parkir liar sebagai "markas kumpul". Pembeli umum risih dan hanya segelintir pelanggan yang berani masuk. Awen berhasil menyelamatkan sertifikat ruko, tetapi harus hidup di bawah bayang-bayang setoran mingguan selamanya.',
    lesson: 'Kompromi terhadap biaya pungli ilegal tanpa mitigasi tegas hanya akan mengubah beban insidental menjadi beban tetap (fixed overhead) yang menggerus profitabilitas.'
  },
  6: {
    id: 6,
    name: 'Kedai Kemitraan Waralaba',
    subtitle: 'Corporate Franchising',
    category: 'Corporate',
    badgeClass: 'gold',
    sceneTheme: 'franchise',
    get conditionText() {
      const eb = ENDING_BALANCE;
      return `Menang Duel H7 | Kas Bersih ≥ ${fmtRpEnd(eb.ending6.kasMin)} | Data ≥ ${eb.ending6.dataMin} | Ambil Pinjaman Ekspansi Hari 6`;
    },
    story: 'Pembukuan Awen yang sangat rapi memikat investor ventura lokal. Kedai Pak Hok diubah menjadi gerai pilot project sistem waralaba (franchise). Resep kopi dan roti srikaya distandarisasi lewat mesin pabrikan. Awen menjadi manajer operasional korporat, kedai selamat, namun nuansa otentik seduhan tangan Pak Hok digantikan SOP kaku korporasi.',
    lesson: 'Skalabilitas menuntut standarisasi, tetapi sering kali mengikis keunikan budaya lokal yang menjadi identitas awal produk.'
  },
  7: {
    id: 7,
    name: 'Pailit Bermartabat & Gerobak Kopi',
    subtitle: 'Noble Relocation',
    category: 'Bittersweet',
    badgeClass: '',
    sceneTheme: 'coffee_cart',
    get conditionText() {
      const eb = ENDING_BALANCE;
      return `Menang Duel H7 | Kas Bersih < ${fmtRpEnd(eb.bankKasMin)} | Percaya ≥ ${eb.ending7.percayaMin} | Data ≥ ${eb.ending7.dataMin}`;
    },
    story: 'Bu Ratna terkesan dengan data Awen dan simpati pada perjuangannya, namun regulasi perbankan tetap kaku: ruko harus disita karena kas bersih kurang dari cicilan. Di hari pengosongan, Kak Siti, Engkong Lim, dan para pelanggan patungan membelikan Awen dan Pak Hok gerobak kopi kayu estetik. Kedai Hok Seng beroperasi kembali di trotoar legal pasar, tetap ramai dan dicintai warga.',
    lesson: 'Kegagalan likuiditas finansial tidak serta-merta membunuh sebuah brand jika reputasi dan integritas tetap terjaga utuh.'
  },
  8: {
    id: 8,
    name: 'Restrukturisasi Darurat 90 Hari',
    subtitle: 'The Second Chance',
    category: 'Extension',
    badgeClass: 'gold',
    sceneTheme: 'second_chance',
    get conditionText() {
      const eb = ENDING_BALANCE;
      return `Menang Duel H7 | Kas Bersih ${fmtRpEnd(eb.ending8.kasMin)}–${fmtRpEnd(eb.bankKasMin - 1)} | Data ≥ ${eb.ending8.dataMin} atau Percaya ≥ ${eb.ending8.percayaMin}`;
    },
    story: 'Karena Awen membuktikan lewat dashboard bahwa proyeksi margin ke depan sangat positif dan kekurangan kas hanya akibat bencana pasokan serta lonjakan pajak, Bu Ratna memberikan dispensasi khusus: penundaan sita selama 3 bulan dengan syarat audit berkala. Kedai tetap beroperasi di bawah pengawasan ketat, memberi napas tambahan bagi Awen dan ayahnya.',
    lesson: 'Data historis yang akurat dan laporan arus kas yang transparan mampu meyakinkan kreditur saat terjadi krisis likuiditas jangka pendek.'
  },
  9: {
    id: 9,
    name: 'Kalah di Tanah Sendiri',
    subtitle: 'Exodus Regulasi & Pajak',
    category: 'Tragedy',
    badgeClass: 'danger',
    sceneTheme: 'exodus',
    get conditionText() {
      const eb = ENDING_BALANCE;
      return `Menang Duel H7 | Kas Bersih < ${fmtRpEnd(eb.bankKasMin)} (tidak memenuhi Ending 7 & 8, mis. Kas Bersih < ${fmtRpEnd(eb.ending8.kasMin)})`;
    },
    story: 'Awen berhasil menangkis tuduhan Bryan di depan bank, namun angka di rekening tidak bisa berbohong. Tercekik pajak pasokan bahan baku yang dinaikkan gila-gilaan dan beban biaya operasional, Awen dan Pak Hok memutuskan membubarkan kedai secara sukarela sebelum dilelang paksa. Awen kembali bekerja sebagai staf analis kantoran di Jakarta.',
    lesson: 'Kegagalan memperhitungkan risiko makroekonomi (kebijakan fiskal, inflasi bahan baku impor) dapat melumpuhkan unit bisnis terkecil sekalipun.'
  },
  10: {
    id: 10,
    name: 'Ruko Jatuh ke Tangan Rival',
    subtitle: 'Hostile Takeover by Bryan',
    category: 'Bad Ending',
    badgeClass: 'danger',
    sceneTheme: 'bryan_takeover',
    get conditionText() {
      return `KALAH Duel H7 (INSTA-LOCK) | Kas Bersih ≥ ${fmtRpEnd(ENDING_BALANCE.bankKasMin)}`;
    },
    story: 'Meskipun kas di laci cukup, Awen panik dan gelagapan memaparkan rasio margin saat dicecar Bu Ratna dan dipojokkan oleh Bryan. Bu Ratna menilai manajemen kedai tidak kompeten dan memiliki risiko gagal bayar tersembunyi. Bryan langsung menyodorkan cek pelunasan instan untuk mengambil alih hak sewa ruko. Ruko Pak Hok resmi berganti plang menjadi kafe kekinian milik Bryan.',
    lesson: 'Memiliki modal uang saja tidak cukup jika pengambil keputusan tidak mampu membaca, mempertanggungjawabkan, dan mempertahankan data bisnisnya di hadapan pemangku kepentingan.'
  },
  11: {
    id: 11,
    name: 'Segel Merah & Kebangkrutan Total',
    subtitle: 'Absolute Collapse',
    category: 'Worst Ending',
    badgeClass: 'danger',
    sceneTheme: 'red_seal',
    get conditionText() {
      return `KALAH Duel H7 (INSTA-LOCK) | Kas Bersih < ${fmtRpEnd(ENDING_BALANCE.bankKasMin)}`;
    },
    story: 'Bencana terburuk. Kas bersih tidak cukup, data pembukuan berantakan, dan Bryan mempermalukan Awen di depan bank. Bu Ratna mengetuk palu penolakan. Tim juru sita bank langsung memasang garis pembatas kuning dan plang merah bertuliskan: "RUKO INI DALAM PENGAWASAN DAN AKAN DILELANG HAK TANGGUNGAN". Pak Hok jatuh terduduk di trotoar saat seluruh inventaris diangkut truk lelang.',
    lesson: 'Ketidakmampuan mengelola arus kas ditambah kelemahan mitigasi risiko lapangan berujung pada kematian mutlak sebuah entitas bisnis.'
  }
};

export function evaluateEnding(state) {
  const debt = getTotalBankDebt(state);
  const netKas = (state.kas || 0) - debt;
  const percaya = state.percaya || 0;
  const data = state.data || 0;
  const flags = state.flags || {};
  const mg = state.minigameResults || {};
  const wonDay7 = Boolean(mg.day7_duel);
  const eb = ENDING_BALANCE;

  // KELOMPOK C: KALAH DUEL HARI 7 (INSTA-LOCK)
  if (!wonDay7) {
    return netKas >= eb.bankKasMin ? ENDINGS[10] : ENDINGS[11];
  }

  const wonPungli = Boolean(mg.day2_jukir);
  const wonOrmas = Boolean(mg.day3_ormas);
  const wonMafia = Boolean(mg.day6_audit);

  // KELOMPOK A: MENANG DUEL HARI 7 & KAS BERSIH (SETELAH UTANG BANK) >= TARGET BANK
  if (netKas >= eb.bankKasMin) {
    // Ending 4: Ruthless Tycoon
    if (netKas >= eb.ending4.kasMin && percaya <= eb.ending4.percayaMax) return ENDINGS[4];
    if (flags.usedCheapIngredients && flags.cutStaffWage && percaya <= eb.ending4.exploitativeFlagsPercayaMax) return ENDINGS[4];

    // Ending 5: Sarang Upeti
    if (percaya <= eb.ending5.percayaMax && (!wonOrmas || !wonPungli || flags.paidUpeti)) return ENDINGS[5];

    // Ending 6: Kemitraan Waralaba
    if (netKas >= eb.ending6.kasMin && data >= eb.ending6.dataMin && flags.tookFranchiseLoan) return ENDINGS[6];

    // Ending 3: Benteng Solidaritas Rakyat
    if (netKas >= eb.ending3.kasMin && netKas <= eb.ending3.kasMax && percaya >= eb.ending3.percayaMin && wonPungli && wonMafia) return ENDINGS[3];

    // Ending 1: True Good Ending (wajib kas bersih >= target, percaya >= 6, data >= 4, menang ormas atau pungli)
    if (percaya >= eb.ending1.percayaMin && data >= eb.ending1.dataMin && (wonOrmas || wonPungli)) return ENDINGS[1];

    // Ending 2: Raja Kopi Ojol & Cloud Kitchen
    if (data >= eb.ending2.dataMin && percaya >= eb.ending2.percayaMin && percaya <= eb.ending2.percayaMax) return ENDINGS[2];

    // Fallbacks inside Group A for edge combinations (never bypass Ending 1 requirements!)
    if (percaya <= eb.groupAFallback.upetiPercayaMax) return ENDINGS[5];
    if (flags.tookFranchiseLoan) return ENDINGS[6];
    return ENDINGS[2];
  }

  // KELOMPOK B: MENANG DUEL HARI 7 & KAS BERSIH < TARGET BANK
  if (percaya >= eb.ending7.percayaMin && data >= eb.ending7.dataMin) return ENDINGS[7];
  if (netKas >= eb.ending8.kasMin && (data >= eb.ending8.dataMin || percaya >= eb.ending8.percayaMin)) return ENDINGS[8];
  return ENDINGS[9];
}

const GALLERY_KEY = 'kohpitiam_unlocked_endings_v1';

export function getUnlockedEndings() {
  try {
    const raw = localStorage.getItem(GALLERY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function unlockEnding(endingId) {
  const list = getUnlockedEndings();
  if (!list.includes(endingId)) {
    list.push(endingId);
    try {
      localStorage.setItem(GALLERY_KEY, JSON.stringify(list));
    } catch {
      // ignore storage errors
    }
  }
  return list;
}
