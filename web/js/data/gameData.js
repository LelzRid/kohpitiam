// KOHPITIAM: The Business Analyst Tycoon — Core Data (GDD + Big Ambitions Interior, HR & Commodity Market)

import {
  CLOSING_BALANCE,
  ECONOMY_BALANCE,
  MINIGAME_BALANCE,
  PREP_BALANCE
} from '../config/balanceConfig.js';
import { FLOOR_GRID_COLS, FLOOR_GRID_ROWS } from '../config/layoutConfig.js';

export { FLOOR_GRID_COLS, FLOOR_GRID_ROWS };

function fmtRpCfg(num) {
  const n = Math.round(Number(num) || 0);
  const sign = n < 0 ? '-' : '';
  return `${sign}Rp${Math.abs(n).toLocaleString('id-ID')}`;
}

function fmtShortRpCfg(num) {
  const n = Math.round(Number(num) || 0);
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs >= 1000000) {
    const val = (abs / 1000000).toFixed(abs % 1000000 === 0 ? 0 : 1).replace('.', ',');
    return `${sign}Rp${val}jt`;
  }
  if (abs >= 1000) return `${sign}Rp${Math.round(abs / 1000)}rb`;
  return `${sign}Rp${abs}`;
}

export const BANK_TARGET_KAS = ECONOMY_BALANCE.storyCashTarget;
export const STARTING_KAS = 3100000;
export const SANDBOX_STARTING_KAS = 4200000; // Modal awal bantuan Paman Hok untuk sewa & isi ruko kosong
export const STARTING_PERCAYA = 4;
export const STARTING_DATA = 2;
export const DAILY_BASE_OPEX = 95000; // Air, kebersihan, gas dasar

export const WEATHER_TYPES = {
  normal: {
    id: 'normal',
    name: 'Cerah Berawan',
    icon: '⛅',
    temp: '29°C',
    dineInRatio: 0.5,
    takeOutRatio: 0.5,
    warmBoost: 1.0,
    coldBoost: 1.0,
    dwellMultiplier: 1.0,
    desc: 'Keseimbangan normal antara pelanggan Dine-in (50%) dan Take-out (50%).'
  },
  rain: {
    id: 'rain',
    name: 'Hujan Lebat / Badai',
    icon: '🌧️',
    temp: '24°C',
    dineInRatio: 0.85,
    takeOutRatio: 0.15,
    warmBoost: 1.6,
    coldBoost: 0.45,
    dwellMultiplier: 1.6,
    desc: 'Rasio Dine-in melonjak ke 85%! Pelanggan duduk lebih lama (turnover melambat). Minuman hangat & roti bakar naik +60%. Pastikan meja cukup!'
  },
  hot: {
    id: 'hot',
    name: 'Panas Terik Ekstrem',
    icon: '🔥',
    temp: '36°C',
    dineInRatio: 0.3,
    takeOutRatio: 0.7,
    warmBoost: 0.65,
    coldBoost: 1.75,
    dwellMultiplier: 0.85,
    desc: 'Rasio Take-out mencapai 70%! Es Kopi Susu Cup laris manis. Stok cup plastik & es batu cepat menipis. Kecepatan saji sangat krusial!'
  }
};

// Raw Materials with per-unit pricing + daily/weekly volatility
export const INGREDIENTS = [
  {
    id: 'kopi',
    name: 'Biji Kopi Robusta & Arabika',
    unit: 'porsi',
    baseUnitPrice: 2200,
    minMult: 0.72,
    maxMult: 1.55,
    volatility: 0.16,
    perishable: false,
    spoilRate: 0.04,
    importSensitive: true,
    icon: '🫘',
    tip: 'Tahan lama! Beli banyak saat harga turun (diskon panen) untuk menekan HPP.'
  },
  {
    id: 'susu',
    name: 'Susu Kental Manis & Evaporasi',
    unit: 'porsi',
    baseUnitPrice: 1900,
    minMult: 0.78,
    maxMult: 1.55,
    volatility: 0.15,
    perishable: true,
    spoilRate: 0.34,
    importSensitive: true,
    icon: '🥛',
    tip: 'Mudah basi jika overstock! Pasang Kulkas Display untuk menekan waste.'
  },
  {
    id: 'roti',
    name: 'Roti Tawar & Selai Srikaya',
    unit: 'porsi',
    baseUnitPrice: 2600,
    minMult: 0.8,
    maxMult: 1.4,
    volatility: 0.14,
    perishable: true,
    spoilRate: 0.42,
    importSensitive: false,
    icon: '🍞',
    tip: 'Cepat mengeras/basi. Hitung kebutuhan harian dari prakiraan cuaca.'
  },
  {
    id: 'telur',
    name: 'Telur Ayam Kampung',
    unit: 'porsi',
    baseUnitPrice: 2800,
    minMult: 0.78,
    maxMult: 1.45,
    volatility: 0.18,
    perishable: true,
    spoilRate: 0.25,
    importSensitive: false,
    icon: '🥚',
    tip: 'Harga telur lokal sering berfluktuasi tajam tiap pekan.'
  },
  {
    id: 'esgula',
    name: 'Es Batu Kristal & Gula Pasir',
    unit: 'porsi',
    baseUnitPrice: 1000,
    minMult: 0.75,
    maxMult: 1.5,
    volatility: 0.15,
    perishable: true,
    spoilRate: 0.55,
    importSensitive: false,
    icon: '🧊',
    tip: 'Cepat mencair jika tidak habis! Melonjak drastis saat hari panas 36°C.'
  },
  {
    id: 'cup',
    name: 'Cup Plastik + Sedotan',
    unit: 'pcs',
    baseUnitPrice: 900,
    minMult: 0.75,
    maxMult: 1.35,
    volatility: 0.1,
    perishable: false,
    spoilRate: 0,
    importSensitive: false,
    icon: '🥤',
    tip: 'Tidak basi! Wajib diborong saat murah sebelum cuaca panas / promo Ojol.'
  }
];

export const MARKET_NEWS_POOL = [
  { text: 'Panen Raya Kopi Gayo & Lampung melimpah — harga Biji Kopi turun!', shifts: { kopi: -0.18 } },
  { text: 'Gangguan distribusi pelabuhan — harga Susu & Biji Kopi naik!', shifts: { kopi: 0.16, susu: 0.18 } },
  { text: 'Harga pakan ternak naik — Telur Ayam Kampung melonjak!', shifts: { telur: 0.22 } },
  { text: 'Promo grosir pabrik kemasan plastik — Cup & Sedotan diskon!', shifts: { cup: -0.16 } },
  { text: 'Gelombang panas kota — permintaan Es Kristal bikin harga naik!', shifts: { esgula: 0.2 } },
  { text: 'Toko roti lokal cuci gudang — Roti Tawar & Srikaya lebih murah!', shifts: { roti: -0.15 } },
  { text: 'Inflasi gula & susu mingguan — biaya bahan minuman meningkat.', shifts: { susu: 0.14, esgula: 0.14 } },
  { text: 'Pasar induk stabil — harga bahan baku cenderung normal hari ini.', shifts: {} }
];

// Big Ambitions–style Furniture & Equipment Catalog
// placement: 'floor' -> Beli 1-per-1 & Pasang manual di lantai area duduk!
// placement: 'auto'  -> Alat Dapur, Dinding & Fasilitas -> LANGSUNG TERPASANG di dapur/dinding/pantry (tidak makan tempat duduk!)
export const FURNITURE_CATALOG = [
  // === 1. FURNITUR RUANG DUDUK (PASANG MANUAL DI LANTAI) ===
  {
    id: 'meja_marmer',
    name: 'Meja Marmer & 2 Kursi',
    category: 'Ruang Duduk',
    placement: 'floor',
    cost: 350000,
    dailyUpkeep: 0,
    icon: '🪑',
    color: '#f5efe6',
    accent: '#6b4226',
    seats: 2,
    isTable: true,
    effect: '+1 Meja (2 kursi) • Pasang di lantai duduk',
    shortLabel: 'Meja 2 Kursi'
  },
  {
    id: 'sofa_vintage',
    name: 'Sofa Rotan Vintage (2 Kursi)',
    category: 'Ruang Duduk',
    placement: 'floor',
    cost: 520000,
    dailyUpkeep: 0,
    icon: '🛋️',
    color: '#2b8a6b',
    accent: '#ffd166',
    seats: 2,
    isTable: true,
    comfortBonus: 10,
    hotTipBonus: 0.08,
    effect: '+2 Kursi • Nyaman +10 • Tips +8%',
    shortLabel: 'Sofa 2 Kursi'
  },
  {
    id: 'meja_komunal',
    name: 'Meja Komunal (4 Kursi)',
    category: 'Ruang Duduk',
    placement: 'floor',
    cost: 650000,
    dailyUpkeep: 0,
    icon: '🪑',
    color: '#e6d5b8',
    accent: '#1e6b52',
    seats: 4,
    isTable: true,
    effect: '+2 Slot (4 kursi) • Hemat ruang',
    shortLabel: 'Meja 4 Kursi'
  },
  {
    id: 'lampion_peranakan',
    name: 'Lampion Berdiri Peranakan',
    category: 'Dekorasi',
    placement: 'floor',
    cost: 250000,
    dailyUpkeep: 0,
    icon: '🏮',
    color: '#e85d5d',
    accent: '#ffd166',
    comfortBonus: 6,
    tasteBonus: 3,
    effect: 'Nyaman +6 • Rasa +3 • Bebas listrik',
    shortLabel: 'LAMPION'
  },
  {
    id: 'tanaman_monstera',
    name: 'Pot Keramik Monstera',
    category: 'Dekorasi',
    placement: 'floor',
    cost: 220000,
    dailyUpkeep: 0,
    icon: '🌿',
    color: '#2ea86a',
    accent: '#2563eb',
    comfortBonus: 8,
    trafficBonus: 0.05,
    effect: 'Nyaman +8 • Pengunjung +5% • Estetik',
    shortLabel: 'Monstera'
  },
  {
    id: 'meja_bar_jendela',
    name: 'Meja Bar Kayu & 2 Kursi Tinggi',
    category: 'Ruang Duduk',
    placement: 'floor',
    cost: 440000,
    dailyUpkeep: 0,
    icon: '🪑',
    color: '#c4834b',
    accent: '#d49e35',
    seats: 2,
    isTable: true,
    comfortBonus: 7,
    trafficBonus: 0.06,
    effect: '+2 Kursi Tinggi • Nyaman +7 • Pengunjung +6%',
    shortLabel: 'Bar 2 Kursi'
  },
  {
    id: 'rak_buku_kopi',
    name: 'Rak Buku & Majalah Vintage',
    category: 'Dekorasi',
    placement: 'floor',
    cost: 320000,
    dailyUpkeep: 0,
    icon: '📚',
    color: '#6b3e22',
    accent: '#e9c46a',
    comfortBonus: 11,
    hotTipBonus: 0.06,
    effect: 'Nyaman +11 • Tips +6% • Suasana santai membaca',
    shortLabel: 'Rak Buku'
  },
  {
    id: 'jam_antik_bandul',
    name: 'Jam Bandul Antik 1998',
    category: 'Dekorasi',
    placement: 'floor',
    cost: 380000,
    dailyUpkeep: 0,
    icon: '🕰️',
    color: '#5c3318',
    accent: '#ffd166',
    comfortBonus: 8,
    tasteBonus: 5,
    effect: 'Nyaman +8 • Persepsi Rasa +5 • Nilai nostalgia tinggi',
    shortLabel: 'Jam Antik'
  },
  {
    id: 'panggung_akustik',
    name: 'Sudut Gitar Akustik & Vinyl',
    category: 'Dekorasi',
    placement: 'floor',
    cost: 780000,
    dailyUpkeep: 10000,
    icon: '🎸',
    color: '#d98a3c',
    accent: '#ffd166',
    comfortBonus: 14,
    trafficBonus: 0.12,
    hotTipBonus: 0.1,
    effect: 'Nyaman +14 • Pengunjung +12% • Tips +10%',
    shortLabel: 'Sudut Vinyl'
  },

  // === 2. ALAT DAPUR & FASILITAS (OTOMATIS TERPASANG DI DAPUR / DINDING / KONTER!) ===
  {
    id: 'ketel_pro',
    name: 'Ketel Kopi & Espresso Pro',
    category: 'Alat Dapur',
    placement: 'auto',
    installSpot: 'Bar Dapur Kiri',
    maxOwned: 2,
    cost: 550000,
    dailyUpkeep: 15000,
    icon: '☕',
    color: '#d4a338',
    accent: '#5c3a21',
    drinkSpeedBonus: 0.22,
    tasteBonus: 5,
    effect: 'Seduh +22% • Rasa +5 • Pasang otomatis di Bar Dapur',
    shortLabel: 'Ketel Pro'
  },
  {
    id: 'mesin_roaster',
    name: 'Mesin Sangrai Kopi Mini (In-House)',
    category: 'Alat Dapur',
    placement: 'auto',
    installSpot: 'Bar Dapur Kiri',
    maxOwned: 1,
    cost: 950000,
    dailyUpkeep: 25000,
    icon: '🔥',
    color: '#b45309',
    accent: '#ffd166',
    coffeeHppDiscount: 0.15,
    tasteBonus: 8,
    effect: 'Modal Biji Kopi -15% • Rasa +8 • Integrasi hulu dapur!',
    shortLabel: 'Roaster Kopi'
  },
  {
    id: 'toaster_auto',
    name: 'Toaster Roti Otomatis',
    category: 'Alat Dapur',
    placement: 'auto',
    installSpot: 'Konter Dapur Kiri',
    maxOwned: 2,
    cost: 600000,
    dailyUpkeep: 15000,
    icon: '🔥',
    color: '#cbd5e1',
    accent: '#38bdf8',
    foodSpeedBonus: 0.38,
    effect: 'Panggang -38% • Pasang otomatis di Dapur',
    shortLabel: 'Toaster'
  },
  {
    id: 'kulkas_freezer',
    name: 'Kulkas & Freezer Komersial',
    category: 'Alat Dapur',
    placement: 'auto',
    installSpot: 'Pantry Kanan',
    maxOwned: 1,
    cost: 500000,
    dailyUpkeep: 20000,
    icon: '🧊',
    color: '#9ad5ff',
    accent: '#1d4e89',
    wasteReduction: 0.35,
    effect: 'Bahan Basi -35% • Pasang otomatis di Pantry',
    shortLabel: 'Freezer'
  },
  {
    id: 'sistem_pos_qris',
    name: 'Kasir Digital POS & QRIS Instan',
    category: 'Konter',
    placement: 'auto',
    installSpot: 'Meja Kasir Kanan',
    maxOwned: 1,
    cost: 480000,
    dailyUpkeep: 10000,
    icon: '💳',
    color: '#0f172a',
    accent: '#38bdf8',
    drinkSpeedBonus: 0.16,
    foodSpeedBonus: 0.16,
    effect: 'Kecepatan transaksi semua menu +16% • Tanpa antre kembalian!',
    shortLabel: 'POS & QRIS'
  },
  {
    id: 'ac_split',
    name: 'AC Split 2 PK Dingin',
    category: 'Dinding',
    placement: 'auto',
    installSpot: 'Dinding Atas',
    maxOwned: 1,
    cost: 1250000,
    dailyUpkeep: 45000,
    icon: '❄️',
    color: '#f1f5f9',
    accent: '#38bdf8',
    comfortBonus: 14,
    hotTipBonus: 0.2,
    effect: 'Nyaman +14 • Tips Panas +20% • Pasang di Dinding',
    shortLabel: 'AC 2 PK'
  },
  {
    id: 'wifi_colokan',
    name: 'Router WiFi & Colokan',
    category: 'Dinding',
    placement: 'auto',
    installSpot: 'Dinding Tengah',
    maxOwned: 1,
    cost: 400000,
    dailyUpkeep: 15000,
    icon: '🔌',
    color: '#4ea8de',
    accent: '#1b2621',
    trafficBonus: 0.14,
    comfortBonus: 8,
    effect: 'Pengunjung +14% • Nyaman +8 • Pasang di Dinding',
    shortLabel: 'WiFi & Colokan'
  },
  {
    id: 'cctv_keamanan',
    name: 'Kamera CCTV & Papan Parkir Resmi',
    category: 'Dinding',
    placement: 'auto',
    installSpot: 'Dinding Atas Kiri',
    maxOwned: 1,
    cost: 520000,
    dailyUpkeep: 10000,
    icon: '📹',
    color: '#e2e8f0',
    accent: '#38bdf8',
    comfortBonus: 9,
    illegalReduction: 0.4,
    effect: 'Keamanan +9 • Menekan kebocoran biaya pungli/siluman -40%!',
    shortLabel: 'CCTV 24 Jam'
  },
  {
    id: 'booth_ojol',
    name: 'Rak Pickup Pesan Antar & Ojol',
    category: 'Konter',
    placement: 'auto',
    installSpot: 'Ujung Bar Take-Out',
    maxOwned: 1,
    cost: 700000,
    dailyUpkeep: 15000,
    icon: '📱',
    color: '#2dc653',
    accent: '#111111',
    takeOutBoost: 0.45,
    effect: 'Pesanan Ojol +45% • Pasang otomatis di Bar Take-Out',
    shortLabel: 'Rak Ojol'
  }
];

// Big Ambitions–style Individual Employees with Stats & Wages!
export const EMPLOYEE_ROSTER_POOL = [
  {
    id: 'kaksiti',
    name: 'Kak Siti',
    role: 'Barista Senior',
    roleType: 'barista',
    portrait: 'kaksiti',
    shirtColor: '#e6a938',
    hairColor: '#2b6e56',
    dailyWage: 95000,
    hireFee: 0,
    stats: { speed: 78, quality: 84, service: 82, stamina: 80 },
    bio: 'Staf setia kedai Pak Hok sejak lama. Seduhan kopi tariknya sangat dicintai Engkong.'
  },
  {
    id: 'budi_magang',
    name: 'Budi Santoso',
    role: 'Barista Junior',
    roleType: 'barista',
    portrait: 'budi_magang',
    fallbackPortrait: 'awen',
    shirtColor: '#4ea8de',
    hairColor: '#1f1b18',
    dailyWage: 65000,
    hireFee: 100000,
    stats: { speed: 62, quality: 58, service: 68, stamina: 75 },
    bio: 'Mahasiswa part-time yang murah dan rajin. Cocok untuk tekan biaya gaji awal!'
  },
  {
    id: 'rina_kasir',
    name: 'Rina Kusuma',
    role: 'Kasir & Frontdesk',
    roleType: 'kasir',
    portrait: 'rina_kasir',
    fallbackPortrait: 'ratna',
    shirtColor: '#ff8fa3',
    hairColor: '#2d1e17',
    dailyWage: 85000,
    hireFee: 150000,
    stats: { speed: 84, quality: 65, service: 90, stamina: 78 },
    bio: 'Ramah dan super cekatan menghitung pesanan. Membuat pelanggan jauh lebih sabar!'
  },
  {
    id: 'joko_roaster',
    name: 'Mas Joko',
    role: 'Master Barista & Dapur',
    roleType: 'roaster',
    portrait: 'joko_roaster',
    fallbackPortrait: 'darto',
    shirtColor: '#8d5b4c',
    hairColor: '#1a1512',
    dailyWage: 135000,
    hireFee: 250000,
    stats: { speed: 88, quality: 95, service: 72, stamina: 85 },
    bio: 'Eks kepala barista kafe besar. Gaji lumayan, tapi kualitas rasa & kecepatan top tier!'
  },
  {
    id: 'dinda_pelayan',
    name: 'Dinda Putri',
    role: 'Pramusaji & Take-out',
    roleType: 'pelayan',
    portrait: 'dinda_pelayan',
    fallbackPortrait: 'kaksiti',
    shirtColor: '#45d19e',
    hairColor: '#261a16',
    dailyWage: 75000,
    hireFee: 120000,
    stats: { speed: 76, quality: 64, service: 86, stamina: 88 },
    bio: 'Lincah antar pesanan meja & siapkan kantong Ojol. Tidak mudah lelah saat jam ramai!'
  },
  {
    id: 'udin_logistik',
    name: 'Bang Udin',
    role: 'Staf Gudang & Kebersihan',
    roleType: 'logistik',
    portrait: 'udin_logistik',
    fallbackPortrait: 'ojol',
    shirtColor: '#2dc653',
    hairColor: '#111111',
    dailyWage: 70000,
    hireFee: 100000,
    stats: { speed: 65, quality: 70, service: 74, stamina: 94 },
    bio: 'Menjaga gudang rapi (waste bahan -15%) dan meja selalu bersih mengilap!'
  },
  {
    id: 'cici_mei',
    name: 'Cici Mei',
    role: 'Supervisor Operasional',
    roleType: 'manajer',
    portrait: 'cici_mei',
    fallbackPortrait: 'ratna',
    shirtColor: '#ffd166',
    hairColor: '#1e1916',
    dailyWage: 165000,
    hireFee: 320000,
    stats: { speed: 92, quality: 90, service: 94, stamina: 90 },
    bio: 'All-rounder kelas atas! Mahal, tapi mendongkrak kecepatan, rasa, dan tips secara masif.'
  }
];

export const MARKETING_CAMPAIGNS = [
  {
    id: 'brosur_kampus',
    name: 'Spanduk Banner & Brosur Kampus',
    cost: 350000,
    durationDays: 2,
    icon: '📢',
    effect: 'Traffic segmen Mahasiswa +35% selama 2 hari.'
  },
  {
    id: 'endorse_ojol',
    name: 'Endorsement Kuliner Lokal & Listing Ojol',
    cost: 900000,
    durationDays: 5,
    icon: '📱',
    effect: 'Menggandakan pesanan Take-out & membuka akses pekerja kantoran jarak jauh (5 hari).'
  }
];

export const MENUS = [
  {
    id: 'kopi_susu_panas',
    name: 'Kopi Susu Saring',
    temp: 'warm',
    category: 'drink',
    core: true,
    basePrice: 19000,
    minPrice: 12000,
    maxPrice: 32000,
    prepSeconds: 2.2,
    recipe: { kopi: 1, susu: 1, esgula: 1 },
    icon: '☕',
    popularity: 1.35,
    desc: 'Andalan warisan Pak Hok. Disukai Engkong & Pekerja.'
  },
  {
    id: 'es_kopi_susu',
    name: 'Es Kopi Susu Cup',
    temp: 'cold',
    category: 'drink',
    core: true,
    basePrice: 21000,
    minPrice: 14000,
    maxPrice: 35000,
    prepSeconds: 2.0,
    recipe: { kopi: 1, susu: 1, esgula: 2 },
    icon: '🧋',
    popularity: 1.4,
    desc: 'Juara Take-out & cuaca panas! Favorit Ojol & Mahasiswa.'
  },
  {
    id: 'kopi_o',
    name: 'Kopi O Tubruk Panas',
    temp: 'warm',
    category: 'drink',
    core: true,
    basePrice: 15000,
    minPrice: 9000,
    maxPrice: 26000,
    prepSeconds: 1.6,
    recipe: { kopi: 1, esgula: 1 },
    icon: '🍵',
    popularity: 1.0,
    desc: 'Kopi hitam pekat otentik, margin tinggi & cepat saji.'
  },
  {
    id: 'teh_tarik',
    name: 'Teh Tarik Panas',
    temp: 'warm',
    category: 'drink',
    core: true,
    basePrice: 17000,
    minPrice: 10000,
    maxPrice: 28000,
    prepSeconds: 2.0,
    recipe: { susu: 1, esgula: 1 },
    icon: '🫖',
    popularity: 0.95,
    desc: 'Laris manis saat hujan badai, tidak memakai biji kopi.'
  },
  {
    id: 'roti_srikaya',
    name: 'Roti Bakar Srikaya',
    temp: 'warm',
    category: 'food',
    core: true,
    basePrice: 18000,
    minPrice: 11000,
    maxPrice: 30000,
    prepSeconds: 3.3,
    recipe: { roti: 1 },
    icon: '🥪',
    popularity: 1.25,
    desc: 'Dipanggang hangat. Jauh lebih cepat jika kamu memasang Toaster Otomatis!'
  },
  {
    id: 'telur_kampung',
    name: 'Telur 1/2 Matang',
    temp: 'warm',
    category: 'food',
    core: true,
    basePrice: 16000,
    minPrice: 10000,
    maxPrice: 28000,
    prepSeconds: 2.4,
    recipe: { telur: 1 },
    icon: '🍳',
    popularity: 0.85,
    desc: 'Menu sarapan klasik pekerja pagi & pensiunan.'
  },
  {
    id: 'paket_pagi',
    name: 'Paket Pagi Hemat',
    temp: 'warm',
    category: 'bundle',
    core: false,
    unlockable: true,
    basePrice: 22000,
    minPrice: 16000,
    maxPrice: 30000,
    prepSeconds: 2.5,
    recipe: { kopi: 1, susu: 1, roti: 1 },
    icon: '🍱',
    popularity: 1.5,
    desc: 'Bundling Kopi Susu + Roti Srikaya untuk kejar volume transaksi!'
  },
  {
    id: 'kaya_bun_warisan',
    name: 'Kaya Butter Warisan',
    temp: 'warm',
    category: 'food',
    core: false,
    heritage: true,
    basePrice: 18000,
    minPrice: 12000,
    maxPrice: 28000,
    prepSeconds: 3.5,
    recipe: { roti: 1, susu: 1 },
    icon: '🥐',
    popularity: 0.35,
    desc: 'Menu warisan nostalgia Pak Hok — jarang dipesan, rawan dead stock.'
  },
  {
    id: 'kopi_butter_rd',
    name: 'Kopi Butter Peranakan',
    temp: 'warm',
    category: 'drink',
    core: false,
    rdCost: 450000,
    basePrice: 26000,
    minPrice: 18000,
    maxPrice: 38000,
    prepSeconds: 2.1,
    recipe: { kopi: 1, susu: 1, esgula: 1 },
    icon: '🧈',
    popularity: 1.45,
    desc: 'Menu R&D signature! Kopi saring kental dengan butter wangi premium.'
  },
  {
    id: 'matcha_kaya_rd',
    name: 'Matcha Kaya Toast',
    temp: 'warm',
    category: 'food',
    core: false,
    rdCost: 550000,
    basePrice: 25000,
    minPrice: 17000,
    maxPrice: 36000,
    prepSeconds: 2.6,
    recipe: { roti: 1, susu: 1 },
    icon: '🍵',
    popularity: 1.35,
    desc: 'Menu R&D modern! Roti bakar srikaya matcha favorit Mahasiswa & Pekerja.'
  },
  {
    id: 'cold_brew_rd',
    name: 'Cold Brew Botol 250ml',
    temp: 'cold',
    category: 'drink',
    core: false,
    rdCost: 700000,
    basePrice: 32000,
    minPrice: 22000,
    maxPrice: 44000,
    prepSeconds: 1.2,
    recipe: { kopi: 2, esgula: 1 },
    icon: '🍾',
    popularity: 1.5,
    desc: 'Menu riset margin tertinggi! Cepat saji & sangat laris untuk pesan antar.'
  },
  {
    id: 'pisang_goreng_kaya',
    name: 'Pisang Goreng Srikaya Madu',
    temp: 'warm',
    category: 'food',
    core: true,
    basePrice: 19000,
    minPrice: 13000,
    maxPrice: 32000,
    prepSeconds: 2.4,
    recipe: { roti: 1, esgula: 1 },
    icon: '🍌',
    popularity: 1.18,
    desc: 'Camilan sore renyah favorit warga & mahasiswa! Margin besar & bikin betah.'
  },
  {
    id: 'es_teh_leci',
    name: 'Es Teh Leci Segar',
    temp: 'cold',
    category: 'drink',
    core: true,
    basePrice: 17000,
    minPrice: 11000,
    maxPrice: 28000,
    prepSeconds: 1.5,
    recipe: { esgula: 1 },
    icon: '🍹',
    popularity: 1.22,
    desc: 'Minuman segar hemat biji kopi! Margin hingga 80% di hari panas.'
  },
  {
    id: 'mie_kari_kopitiam',
    name: 'Mie Kari Laksa Peranakan',
    temp: 'warm',
    category: 'food',
    core: false,
    rdCost: 620000,
    basePrice: 29000,
    minPrice: 20000,
    maxPrice: 44000,
    prepSeconds: 3.1,
    recipe: { telur: 1, susu: 1, roti: 1 },
    icon: '🍜',
    popularity: 1.48,
    desc: 'Menu berat bintang makan siang & hujan deras! Nilai transaksi sangat tinggi.'
  },
  {
    id: 'nasi_lemak_komplit',
    name: 'Nasi Lemak Telur & Sambal',
    temp: 'warm',
    category: 'food',
    core: false,
    rdCost: 680000,
    basePrice: 31000,
    minPrice: 22000,
    maxPrice: 46000,
    prepSeconds: 3.0,
    recipe: { telur: 2, roti: 1 },
    icon: '🍛',
    popularity: 1.42,
    desc: 'Menu sarapan & makan siang komplit! Menaikkan omzet rata-rata per tamu.'
  },
  {
    id: 'kopi_gula_aren_botol',
    name: 'Kopi Susu Literan (1 Liter)',
    temp: 'cold',
    category: 'drink',
    core: false,
    rdCost: 850000,
    basePrice: 68000,
    minPrice: 52000,
    maxPrice: 92000,
    prepSeconds: 2.2,
    recipe: { kopi: 3, susu: 2, esgula: 2 },
    icon: '🧴',
    popularity: 1.32,
    desc: 'Paket kantoran & pesanan Ojol ukuran jumbo! Satu transaksi langsung dongkrak kas.'
  }
];

// Daily Business Analyst Operational Policy Levers (Strategic Trade-offs!)
export const BUSINESS_POLICIES = {
  portionSop: [
    { id: 'hemat', label: 'Hemat Bahan', icon: '✂️', hppMult: 0.9, tasteMod: -6, tipMod: -0.04, desc: 'Modal bahan -10%, skor rasa -6' },
    { id: 'standar', label: 'Takaran Standar', icon: '⚖️', hppMult: 1.0, tasteMod: 0, tipMod: 0, desc: 'Seimbang rasa & biaya' },
    { id: 'signature', label: 'Racikan Premium', icon: '✨', hppMult: 1.1, tasteMod: 10, tipMod: 0.16, desc: 'Modal +10%, rasa +10 & tips +16%' }
  ],
  channelFocus: [
    { id: 'seimbang', label: 'Kanal Seimbang', icon: '⚖️', dineBonus: 0, takeoutBonus: 0, trafficMod: 0, desc: 'Dine-in & bungkus seimbang' },
    { id: 'dinein', label: 'Fokus Makan di Tempat', icon: '🛋️', dineBonus: 0.18, takeoutBonus: -0.1, trafficMod: 0.05, desc: 'Tips duduk +15%, butuh cukup kursi' },
    { id: 'takeout', label: 'Fokus Ojol & Bungkus', icon: '🛵', dineBonus: -0.1, takeoutBonus: 0.28, trafficMod: 0.16, desc: 'Volume cepat +16%, butuh banyak cup' }
  ],
  happyHour: [
    { id: 'normal', label: 'Harga Normal Seharian', icon: '🏷️', wasteMult: 1.0, afternoonPriceMult: 1.0, afternoonVolMult: 1.0, desc: 'Margin utuh sampai tutup' },
    { id: 'cuci_gudang', label: 'Happy Hour Sore (-15%)', icon: '🌅', wasteMult: 0.55, afternoonPriceMult: 0.85, afternoonVolMult: 1.35, desc: 'Diskon jam 15:00+, bahan basi -45%!' }
  ]
};

export const BRANCH_CATALOG = [
  {
    id: 'cabang_kampus',
    name: 'Cabang 2: Kios Kopi Area Kampus',
    district: 'Koridor Universitas',
    openCost: 2200000,
    weeklyRent: 500000,
    baseDailyRev: 780000,
    baseDailyOpex: 240000,
    primaryPersona: 'mahasiswa',
    takeOutRatio: 0.45,
    preferredRoles: ['kasir', 'barista'],
    secondaryRoles: ['manajer', 'pelayan'],
    icon: '🎓',
    desc: 'Traffic mahasiswa padat sepanjang hari! Sensitif harga & sangat ramai saat cuaca panas.'
  },
  {
    id: 'cabang_cbd',
    name: 'Cabang 3: Booth CBD Sudirman',
    district: 'Distrik Perkantoran',
    openCost: 3800000,
    weeklyRent: 850000,
    baseDailyRev: 1350000,
    baseDailyOpex: 420000,
    primaryPersona: 'pekerja',
    takeOutRatio: 0.5,
    preferredRoles: ['roaster', 'manajer'],
    secondaryRoles: ['barista', 'kasir'],
    icon: '🏙️',
    desc: 'Pekerja kantoran berdaya beli tinggi! Tahan harga premium & sangat cocok dipimpin Roaster/Manajer.'
  },
  {
    id: 'cabang_cloud',
    name: 'Cabang 4: Cloud Kitchen & Drive-Thru Ojol',
    district: 'Hub Logistik Kota',
    openCost: 4500000,
    weeklyRent: 950000,
    baseDailyRev: 1750000,
    baseDailyOpex: 540000,
    primaryPersona: 'ojol',
    takeOutRatio: 0.95,
    preferredRoles: ['pelayan', 'logistik'],
    secondaryRoles: ['manajer', 'kasir'],
    icon: '🛵',
    desc: '95% pesanan Take-out & aplikasi daring! Melonjak tajam saat hujan & optimal dipimpin Pelayan/Logistik.'
  }
];

export const LOAN_PRODUCTS = [
  {
    id: 'kur_mikro',
    name: 'KUR Mikro Modal Kerja',
    amount: 2000000,
    dailyInterestRate: 0.025,
    desc: 'Pinjaman cepat Rp2.000.000 (bunga 2,5%/hari) untuk borong bahan murah atau beli mesin.'
  },
  {
    id: 'kredit_ekspansi',
    name: 'Kredit Ekspansi Cabang',
    amount: 4500000,
    dailyInterestRate: 0.03,
    desc: 'Modal ekspansi Rp4.500.000 (bunga 3%/hari) untuk langsung membuka Cabang 2 atau 3!'
  }
];

export const SUPPLIER_TIERS = [
  {
    id: 'ekonomis',
    name: 'Grosir Ekonomis',
    priceMult: 0.88,
    tasteMod: -8,
    tipMod: -0.03,
    desc: 'Harga beli bahan mentah -12%, tetapi Skor Rasa turun -8.'
  },
  {
    id: 'standar',
    name: 'Otentik Standar Pak Hok',
    priceMult: 1.0,
    tasteMod: 0,
    tipMod: 0,
    desc: 'Kualitas resep asli 1998 yang seimbang antara HPP dan kepuasan.'
  },
  {
    id: 'specialty',
    name: 'Specialty Artisan Grade',
    priceMult: 1.16,
    tasteMod: 12,
    tipMod: 0.14,
    desc: 'Harga beli +16%, namun Skor Rasa +12 & Tips pelanggan melonjak +14%!'
  }
];

export const PERSONAS = {
  mahasiswa: {
    id: 'mahasiswa',
    name: 'Mahasiswa',
    priceSensitivity: 1.25,
    dwellSeconds: 7.5,
    patience: 20,
    tipFactor: 0.04,
    prefers: ['es_kopi_susu', 'paket_pagi', 'roti_srikaya', 'teh_tarik'],
    shirtColor: '#4ea8de',
    hairColor: '#1f1b18'
  },
  pekerja: {
    id: 'pekerja',
    name: 'Pekerja Kantoran',
    priceSensitivity: 0.72,
    dwellSeconds: 4.5,
    patience: 14,
    tipFactor: 0.16,
    prefers: ['kopi_susu_panas', 'paket_pagi', 'telur_kampung', 'es_kopi_susu'],
    shirtColor: '#e9ecef',
    hairColor: '#252422'
  },
  ojol: {
    id: 'ojol',
    name: 'Driver Ojol',
    priceSensitivity: 1.2,
    dwellSeconds: 3.8,
    patience: 16,
    tipFactor: 0.05,
    prefers: ['es_kopi_susu', 'kopi_o', 'teh_tarik'],
    shirtColor: '#2dc653',
    hairColor: '#111111'
  },
  engkong: {
    id: 'engkong',
    name: 'Engkong Tetap',
    priceSensitivity: 0.85,
    dwellSeconds: 7.0,
    patience: 21,
    tipFactor: 0.12,
    prefers: ['kopi_o', 'kopi_susu_panas', 'telur_kampung', 'roti_srikaya', 'kaya_bun_warisan'],
    shirtColor: '#f5ebd6',
    hairColor: '#d9d9d9'
  }
};

// Iconic Indonesian Gaming YouTubers & IRL Livestreamers visiting Kedai Hok Seng LIVE!
// Each streamer carries their authentic personality, inside jokes, quirks, and custom signature BGM track!
export const VIP_STREAMERS = [
  {
    id: 'vip_windah',
    name: 'Windah Basudara',
    shortName: 'WINDAH',
    handle: '@WindahBasudara',
    tag: '🔴 LIVE • WINDAH BASUDARA',
    bgmTrack: 'vip_windah',
    bgmLabel: 'Retro PS1 Adventure',
    baseViewers: 54200,
    shirtColor: '#1e222a',
    hairColor: '#18181b',
    accent: '#ef4444',
    bgStart: '#991b1b',
    bgEnd: '#27070a',
    prefers: ['es_kopi_susu', 'pisang_goreng_kaya', 'paket_pagi', 'roti_srikaya'],
    patience: 20,
    dwellSeconds: 8.0,
    priceSensitivity: 0.35,
    tipFactor: 0.5,
    cashBonus: 145000,
    percayaBonus: 1,
    dataBonus: 0,
    viralMinutes: 135,
    cutInTitle: 'BOCIL KEMATIAN RAID!!',
    cutInSub: '🔴 WINDAH BASUDARA LIVE • +Rp145.000 & CHARITY RAID!',
    enterMsg: '🔴 WINDAH BASUDARA masuk sambil LIVE STREAM (54.2K Bocil Kematian)! Backsound Retro PS1 menyala!',
    winLog: '🔴 WINDAH BASUDARA akting dramatis & teriak "TAMAT!! GG PARAH!" di Live! Raid Bocil Kematian membanjiri kedai (+Rp145.000, Percaya +1)!',
    failLog: '😱 KENA KLIP LIVE! Windah melotot kaget ("Gak bahaya ta stoknya habis pas live?!") di depan 54K penonton. Percaya -1!',
    chatReactions: ['GAK BAHAYA TA?!', 'BOCIL HADIR!', 'TAMAT!!', 'GG PARAH!', '🔥', '❤️'],
    chatter: [
      'Halo guys! Kita lagi main Simulator Kopitiam di dunia nyata nih!',
      'Woi bocil kematian jangan spam "Gak bahaya ta?"! Kopinya GG parah!',
      'Aroma kopinya bikin nostalgia PS2... TAMAT!! Traktir warga Pecinan!',
      'Eh seberang ada Bryan Cafe? Gak bahaya ta lawan Kedai Hok Seng?!'
    ]
  },
  {
    id: 'vip_miawaug',
    name: 'MiawAug',
    shortName: 'MIAWAUG',
    handle: '@MiawAug',
    tag: '🔴 LIVE • MIAWAUG',
    bgmTrack: 'vip_miawaug',
    bgmLabel: 'Cozy Indie Pop',
    baseViewers: 38600,
    shirtColor: '#9f1239',
    hairColor: '#1f1714',
    accent: '#fb7185',
    bgStart: '#881337',
    bgEnd: '#2e0814',
    prefers: ['kopi_susu_panas', 'roti_srikaya', 'teh_tarik', 'kaya_bun_warisan'],
    patience: 23,
    dwellSeconds: 8.5,
    priceSensitivity: 0.3,
    tipFactor: 0.55,
    cashBonus: 130000,
    percayaBonus: 2,
    dataBonus: 0,
    viralMinutes: 120,
    cutInTitle: 'COZY REVIEW 10/10!!',
    cutInSub: '🔴 MIAWAUG LIVE • +Rp130.000 & +2 PERCAYA WARGA!',
    enterMsg: '🔴 MIAWAUG (Bang Reggie) masuk ramah sambil LIVE (38.6K penonton)! Backsound Cozy Indie Pop mengalun!',
    winLog: '🔴 MIAWAUG memuji kehangatan & kebersihan Kedai Hok Seng tanpa toxic! Penonton langsung sayang (+Rp130.000, Percaya +2)!',
    failLog: '😱 ADUH! Bang Reggie tetap sopan tapi terpaksa pulang karena lama menunggu saat live. Percaya -1!',
    chatReactions: ['HALO REGGIE!', 'COZY BGT~', 'HALO PUS!', 'ANTI TOXIC', '❤️', '🐾'],
    chatter: [
      'Halo semuanya, kembali lagi bersama MiawAug! Adem banget kedainya!',
      'Aduh kaget suara ketel uapnya—hahaha! Kirain jumpscare lagi!',
      'Eh ada pus Mochi lagi bobo! Halo pus~ Ramah keluarga banget di sini!',
      'Tetap semangat ya Mas Awen & Pak Hok! Sampai jumpa di kunjungan berikutnya!'
    ]
  },
  {
    id: 'vip_deankt',
    name: 'DeanKT',
    shortName: 'DEANKT',
    handle: '@DeanKT',
    tag: '🔴 LIVE • DEANKT',
    bgmTrack: 'vip_deankt',
    bgmLabel: 'Lo-Fi Podcast Groove',
    baseViewers: 47900,
    shirtColor: '#1e293b',
    hairColor: '#18181b',
    accent: '#f59e0b',
    bgStart: '#92400e',
    bgEnd: '#271204',
    prefers: ['kopi_o', 'kopi_butter_rd', 'telur_kampung', 'kopi_susu_panas'],
    patience: 18,
    dwellSeconds: 7.5,
    priceSensitivity: 0.3,
    tipFactor: 0.6,
    cashBonus: 160000,
    percayaBonus: 1,
    dataBonus: 0,
    viralMinutes: 145,
    cutInTitle: 'TIER S+ NO DEBAT!!',
    cutInSub: '🔴 DEANKT LIVE • +Rp160.000 SAWERIA & SERBUAN BALATENTARA!',
    enterMsg: '🔴 DEANKT (Mas Dean) datang sambil IRL PODCAST (47.9K Balatentara)! Backsound Lo-Fi Boom-Bap menyala!',
    winLog: '🔴 DEANKT kasih penilaian tegas "Draft operasional rapi, Tier S+ No Debat!" Balatentara serbu (+Rp160.000, Percaya +1)!',
    failLog: '😱 KENA ROASTING TEGAS! Mas Dean pasang muka datar saat stok habis di depan 47K Balatentara. Percaya -1!',
    chatReactions: ['NO DEBAT!', 'TIER S+!', 'MUKA DATAR', 'BALATENTARA!', '💰', '🔥'],
    chatter: [
      'Gue jujur aja ya chat, secara operasional kedai ini draft-nya rapi!',
      'Kafe seberang cuma bakar duit promo. Bisnis itu marathon, bukan sprint!',
      'Balatentara mana suaranya? Kopi di sini jelas tier S+, no debat!',
      'Lu jaga konsistensi HPP & margin kayak gini, auto lolos playoff!'
    ]
  },
  {
    id: 'vip_luthfi',
    name: 'Luthfi Halimawan',
    shortName: 'LUTHFI H.',
    handle: '@LuthfiHalimawan',
    tag: '🔴 LIVE • LUTHFI HALIMAWAN',
    bgmTrack: 'vip_luthfi',
    bgmLabel: 'Shibuya-Kei Vlog Funk',
    baseViewers: 31400,
    shirtColor: '#312e81',
    hairColor: '#1c1917',
    accent: '#38bdf8',
    bgStart: '#1e3a8a',
    bgEnd: '#0b1433',
    prefers: ['matcha_kaya_rd', 'es_kopi_susu', 'roti_srikaya', 'kopi_butter_rd'],
    patience: 20,
    dwellSeconds: 8.0,
    priceSensitivity: 0.38,
    tipFactor: 0.5,
    cashBonus: 135000,
    percayaBonus: 1,
    dataBonus: 1,
    viralMinutes: 125,
    cutInTitle: 'PULL SSR — 10/10!!',
    cutInSub: '🔴 LUTHFI HALIMAWAN LIVE • +Rp135.000 & +1 DATA ANALIS!',
    enterMsg: '🔴 LUTHFI HALIMAWAN (Bang Upi) masuk sambil UNBOXING VLOG (31.4K penonton)! Backsound Shibuya-Kei Funk menyala!',
    winLog: '🔴 LUTHFI HALIMAWAN review detail vibe anime & kualitas racikan Hok Seng ("Ini pull SSR!") (+Rp135.000, Percaya +1, Data +1)!',
    failLog: '😱 ZONK GACHA! Luthfi pasang ekspresi pasrah melongo karena stok habis di vlog live. Percaya -1!',
    chatReactions: ['PULL SSR!!', 'ANIME BGT!', 'UNBOXING!', 'ANTI ZONK', '✨', '📊'],
    chatter: [
      'Yo guys! Vibes kedai ini gokil sih, berasa masuk anime slice-of-life!',
      'Semoga pesenanku nggak zonk kayak gacha kemarin... wah SSR ini sih!',
      'Chat, kita unboxing Roti Srikaya Hok Seng! Auto masuk tier list atas!',
      'Bukan endorse ya chat, emang racikan & kontrol kualitasnya niat banget!'
    ]
  },
  {
    id: 'vip_tara',
    name: 'Tara Arts',
    shortName: 'TARA ARTS',
    handle: '@TaraArtsGame',
    tag: '🔴 LIVE • TARA ARTS',
    bgmTrack: 'vip_tara',
    bgmLabel: 'Retro Arcade Rock',
    baseViewers: 26500,
    shirtColor: '#b91c1c',
    hairColor: '#18181b',
    accent: '#ffd166',
    bgStart: '#7f1d1d',
    bgEnd: '#1c0a0a',
    prefers: ['kopi_susu_panas', 'pisang_goreng_kaya', 'kopi_o', 'roti_srikaya'],
    patience: 20,
    dwellSeconds: 7.5,
    priceSensitivity: 0.35,
    tipFactor: 0.5,
    cashBonus: 125000,
    percayaBonus: 1,
    dataBonus: 0,
    viralMinutes: 120,
    cutInTitle: 'MANTAP JIWA!!',
    cutInSub: '🔴 TARA ARTS LIVE • +Rp125.000 & VLOG RETRO VIRAL!',
    enterMsg: '🔴 TARA ARTS masuk sambil VLOG RETRO (26.5K penonton)! Backsound Arcade Rock Retro menyala!',
    winLog: '🔴 TARA ARTS teriak "MANTAP JIWA!" di vlog retro! Penonton nostalgia serbu kedai (+Rp125.000, Percaya +1)!',
    failLog: '😱 WADUH! Tara Arts batal bikin review karena antrean/stok bermasalah saat live. Percaya -1!',
    chatReactions: ['MANTAP JIWA!', 'ERA PS1!', 'NOSTALGIA!', '🕹️', '🔥', 'GG!'],
    chatter: [
      'Yo guys! Kedai tahun 1998 nih, sejaman sama rental PS1 dulu! Mantap jiwa!',
      'Kopi klasik plus pisang goreng kaya = combo legendaris tak terkalahkan!',
      'Tongkrongan asli ya kopitiam begini, bikin inget masa kecil!'
    ]
  },
  {
    id: 'vip_arap',
    name: 'Reza Arap',
    shortName: 'REZA ARAP',
    handle: '@ybrap',
    tag: '🔴 LIVE • REZA ARAP',
    bgmTrack: 'vip_arap',
    bgmLabel: 'Marapthon EDM Trap',
    baseViewers: 62100,
    shirtColor: '#111318',
    hairColor: '#111318',
    accent: '#a855f7',
    bgStart: '#581c87',
    bgEnd: '#140624',
    prefers: ['es_kopi_susu', 'kopi_butter_rd', 'paket_pagi', 'matcha_kaya_rd'],
    patience: 17,
    dwellSeconds: 7.0,
    priceSensitivity: 0.25,
    tipFactor: 0.65,
    cashBonus: 180000,
    percayaBonus: 1,
    dataBonus: 0,
    viralMinutes: 155,
    cutInTitle: 'MARAPTHON HYPE!!',
    cutInSub: '🔴 REZA ARAP LIVE • +Rp180.000 TRAKTIR KRU & VIRAL +55%!',
    enterMsg: '🔴 REZA ARAP mampir di tengah MARAPTHON LIVE (62.1K penonton)! Backsound EDM Trap langsung menggema!',
    winLog: '🔴 REZA ARAP traktir seluruh kru & spam api di live 62K penonton (+Rp180.000, Percaya +1, Viral Besar)!',
    failLog: '😱 DRAMA MARAPTHON! Reza Arap keluar tanpa pesanan di depan 62K penonton live! Percaya -1!',
    chatReactions: ['MARAPTHON!', 'NO CAP!', 'SPAM API!!', '🔥', '🚀', 'TRAKTIR!'],
    chatter: [
      'Yo chat! Stop bentar marapthon-nya, kita isi bensin kopi di sini!',
      'Gila rame amat, es kopi susunya beneran enak no cap!',
      'Ambilin kopi buat seluruh kru! Chat spam api biar kedai ini trending!'
    ]
  }
];

export const DAYS_CONFIG = [
  {
    day: 1,
    title: 'Perang Dingin Seberang Jalan & Realitas Meja Kasir',
    weather: 'normal',
    taxMultiplier: { kopi: 1.0, susu: 1.0 },
    closeHour: 17,
    minigameId: 'day1_banner',
    minigameTiming: 'subuh',
    briefing: [
      {
        speaker: 'Pak Hok',
        portrait: 'pakhok',
        text: 'Wen... cicilan bank Rp5.000.000 jatuh tempo 7 hari lagi. Ruko kita masih sederhana dengan 2 meja tua. Kelola tata ruang, stok bahan, karyawan, dan pembukuan dengan cerdas ya!'
      },
      {
        speaker: 'Awen (Kamu)',
        portrait: 'awen',
        text: 'Siap, Yah! Aku lulusan Business Analyst. Kita atur sendiri interior ruko satu per satu, pantau harga bahan mentah harian, rekrut staf sesuai kebutuhan, dan kejar BEP tiap hari!'
      },
      {
        speaker: 'Bryan (Rival)',
        portrait: 'bryan',
        text: 'Pagi, kopitiam tua! Lihat spanduk DISKON 50% kafe modernku? Sengaja kupasang nutupin papan nama kalian biar komuter pagi pindah ke tempatku!'
      }
    ],
    get alertText() {
      return `KRISIS SUBUH (05:30): Spanduk liar Bryan menutupi ruko! Lepas ikatan tali spanduknya dan pasang papan chalkboard menu otentik di trotoar strategis dalam ${MINIGAME_BALANCE.day1_banner.durationSec} detik!`;
    },
    baTask: {
      title: 'Keputusan Hari 1: Pilih Menu Utama',
      summary: '70% omzet datang dari Kopi Susu & Roti Srikaya.',
      desc: 'Dari audit buku kas Pak Hok, 70% omzet datang dari Kopi Susu & Roti Srikaya. Menu warisan lain jarang dipesan sehingga bahan sering basi.',
      chartData: [
        { label: 'Kopi Susu & Es', val: 46 },
        { label: 'Roti Srikaya', val: 24 },
        { label: 'Kopi O / Teh / Telur', val: 22 },
        { label: 'Menu Warisan Sepi', val: 8 }
      ],
      options: [
        {
          id: 'prune_menu',
          title: 'Fokus 6 Menu Terlaris',
          desc: 'Pangkas menu warisan yang jarang laku supaya stok bahan lebih awet dan tidak cepat basi.',
          get chips() {
            const wasteCutPct = Math.round((1 - CLOSING_BALANCE.prunedMenuWasteMult) * 100);
            return [
              { text: `Data +${PREP_BALANCE.baTasks.day1.pruneMenuDataDelta}`, tone: 'info' },
              { text: `Bahan Basi -${wasteCutPct}%`, tone: 'pos' }
            ];
          },
          get impact() {
            const wasteCutPct = Math.round((1 - CLOSING_BALANCE.prunedMenuWasteMult) * 100);
            return `Data +${PREP_BALANCE.baTasks.day1.pruneMenuDataDelta} | Waste -${wasteCutPct}%`;
          }
        },
        {
          id: 'keep_heritage',
          title: 'Pertahankan Menu Warisan Ayah',
          desc: 'Tetap jual Kaya Butter Warisan demi menjaga tradisi Pak Hok dan Engkong Lim.',
          get chips() {
            return [
              { text: `Percaya +${PREP_BALANCE.baTasks.day1.keepHeritagePercayaDelta}`, tone: 'pos' },
              { text: 'Risiko Basi Tinggi', tone: 'warn' }
            ];
          },
          get impact() {
            return `Percaya +${PREP_BALANCE.baTasks.day1.keepHeritagePercayaDelta} | Risiko stok basi lebih tinggi`;
          }
        }
      ]
    }
  },
  {
    day: 2,
    title: 'Serbuan Rompi Oranye & Elastisitas Sarapan',
    weather: 'normal',
    taxMultiplier: { kopi: 1.0, susu: 1.05 },
    closeHour: 17,
    minigameId: 'day2_jukir',
    minigameTiming: 'subuh',
    briefing: [
      {
        speaker: 'Kak Siti',
        portrait: 'kaksiti',
        text: 'Mas Awen, gawat! Tiba-tiba gerombolan juru parkir liar berompi oranye pasang tali rafia depan ruko! Motor ditembak Rp5.000, mobil Rp10.000!'
      },
      {
        speaker: 'Oknum Jukir',
        portrait: 'jukir',
        text: 'Priiit! Terus, terus! Parkir sini bayar uang koordinasi lahan dulu, Bang! Kalau nggak, pelanggan lu pada males mampir!'
      },
      {
        speaker: 'Awen (Kamu)',
        portrait: 'awen',
        text: 'Halaman ruko ini parkir gratis untuk pelanggan! Ayo usir para oknum sebelum jam sibuk pekerja 07:00!'
      }
    ],
    get alertText() {
      return `KRISIS SUBUH (05:30): Tepok Pungli Parkir! Klik oknum rompi oranye yang muncul dari balik kendaraan (target ${MINIGAME_BALANCE.day2_jukir.targetHits} tepokan dalam ${MINIGAME_BALANCE.day2_jukir.durationSec} detik) tanpa mengenai pelanggan yang lewat!`;
    },
    baTask: {
      title: 'Keputusan Hari 2: Atur Harga Pagi',
      summary: 'Pekerja pagi cari sarapan cepat dengan harga pas.',
      desc: 'Tamu jam 06:30 sampai 08:30 ingin sarapan cepat dan ramah kantong setelah ribut parkir tadi. Mau kejar ramai atau naikin harga?',
      options: [
        {
          id: 'bundle_pagi',
          title: 'Buka Paket Pagi Hemat',
          desc: 'Jual paket Kopi Susu + Roti Srikaya biar pesanan pagi makin ramai.',
          get chips() {
            const d2 = PREP_BALANCE.baTasks.day2;
            return [
              { text: `Data +${d2.bundleDataDelta}`, tone: 'info' },
              { text: `Percaya +${d2.bundlePercayaDelta}`, tone: 'pos' },
              { text: 'Tamu Pagi +20%', tone: 'pos' }
            ];
          },
          get impact() {
            const d2 = PREP_BALANCE.baTasks.day2;
            return `Data +${d2.bundleDataDelta} | Percaya +${d2.bundlePercayaDelta} | Tamu pagi +20%`;
          }
        },
        {
          id: 'raise_price_20',
          get title() {
            const pct = Math.round((PREP_BALANCE.baTasks.day2.raisePriceMult - 1) * 100);
            return `Naikkan Semua Harga +${pct}%`;
          },
          desc: 'Ambil untung lebih besar per gelas untuk tutup biaya harian dan pungli.',
          get chips() {
            const d2 = PREP_BALANCE.baTasks.day2;
            const pct = Math.round((d2.raisePriceMult - 1) * 100);
            return [
              { text: `Harga +${pct}%`, tone: 'warn' },
              { text: `Percaya ${d2.raisePricePercayaDelta}`, tone: 'neg' }
            ];
          },
          get impact() {
            const d2 = PREP_BALANCE.baTasks.day2;
            const pct = Math.round((d2.raisePriceMult - 1) * 100);
            return `Harga jual +${pct}% | Percaya ${d2.raisePricePercayaDelta}`;
          }
        }
      ]
    }
  },
  {
    day: 3,
    title: 'Surat Kaleng Ormas & Badai Pasokan',
    weather: 'rain',
    taxMultiplier: { kopi: 1.1, susu: 1.05 },
    closeHour: 17,
    minigameId: 'day3_ormas',
    minigameTiming: 'subuh',
    briefing: [
      {
        speaker: 'Oknum Ormas',
        portrait: 'ormas',
        text: 'Selamat pagi, Bos muda. Ini ada "Proposal Dana Pembinaan Kebersihan & Keamanan Kawasan" resmi dari kami. Totalnya cuma Rp1.200.000 kok, biar usaha lancar.'
      },
      {
        speaker: 'Bang Darto',
        portrait: 'darto',
        text: 'Pssst Wen, hujan badai gini harga kopi lagi naik. Gua ada stok kopi bubuk "spesial" campur jagung, setengah harga! Lumayan buat nebelin kas bank.'
      },
      {
        speaker: 'Awen (Kamu)',
        portrait: 'awen',
        text: 'Urus dulu proposal fiktif ormas ini pakai data izin resmi & retribusi kelurahan! Lalu kita hitung ulang tawaran Bang Darto.'
      }
    ],
    get alertText() {
      return `KRISIS SUBUH (05:30): Hitung Cepat Proposal Ormas! Patahkan ${MINIGAME_BALANCE.day3_ormas.claimCount} biaya fiktif di proposal menggunakan pasal legal & bukti retribusi sah sampai total klaim Rp0 dalam ${MINIGAME_BALANCE.day3_ormas.durationSec} detik!`;
    },
    baTask: {
      title: 'Keputusan Hari 3: Kopi Asli atau Oplosan?',
      summary: 'Hujan badai hari ini. Bang Darto tawari kopi jagung setengah harga.',
      desc: 'Hujan deras bikin 85% tamu makan di tempat dan minuman panas laris. Bang Darto menawarkan kopi bubuk campuran jagung setengah harga.',
      options: [
        {
          id: 'reject_darto',
          title: 'Tolak Kopi Oplosan Darto',
          desc: 'Tetap pakai biji kopi asli Pak Hok biar rasa dan kepercayaan pelanggan aman.',
          get chips() {
            const d3 = PREP_BALANCE.baTasks.day3;
            return [
              { text: `Percaya +${d3.rejectDartoPercayaDelta}`, tone: 'pos' },
              { text: `Data +${d3.rejectDartoDataDelta}`, tone: 'info' }
            ];
          },
          get impact() {
            const d3 = PREP_BALANCE.baTasks.day3;
            return `Percaya +${d3.rejectDartoPercayaDelta} | Data +${d3.rejectDartoDataDelta}`;
          }
        },
        {
          id: 'accept_darto',
          title: 'Beli Kopi Oplosan Darto',
          get desc() {
            const d3 = PREP_BALANCE.baTasks.day3;
            const disc = Math.round((1 - d3.cheapKopiPriceMult) * 100);
            return `Harga kopi turun ${disc}% hari ini dan dapat tambahan kas +${fmtRpCfg(d3.acceptDartoCashGain)}, tapi rasa kopi jatuh.`;
          },
          get chips() {
            const d3 = PREP_BALANCE.baTasks.day3;
            const disc = Math.round((1 - d3.cheapKopiPriceMult) * 100);
            return [
              { text: `Kas +${fmtShortRpCfg(d3.acceptDartoCashGain)}`, tone: 'pos' },
              { text: `Kopi -${disc}%`, tone: 'warn' },
              { text: `Percaya ${d3.acceptDartoPercayaDelta}`, tone: 'neg' }
            ];
          },
          get impact() {
            const d3 = PREP_BALANCE.baTasks.day3;
            const disc = Math.round((1 - d3.cheapKopiPriceMult) * 100);
            return `Kas +${fmtRpCfg(d3.acceptDartoCashGain)} | Harga kopi -${disc}% | Percaya ${d3.acceptDartoPercayaDelta}`;
          }
        }
      ]
    }
  },
  {
    day: 4,
    title: 'Jalur Logistik Macet & Krisis Dapur',
    weather: 'normal',
    taxMultiplier: { kopi: 1.1, susu: 1.15 },
    closeHour: 17,
    minigameId: 'day4_traffic',
    minigameTiming: 'subuh',
    briefing: [
      {
        speaker: 'Sopir Logistik',
        portrait: 'ojol',
        text: 'Halo Mas Awen! Truk kontainer mogok di jalan protokol! Pikap susu segar, roti, telur, dan es kristal terjebak macet total. Kalau telat, es cair dan susu basi!'
      },
      {
        speaker: 'Kak Siti',
        portrait: 'kaksiti',
        text: 'Mas Awen... maaf saya harus jujur. Gaji saya sudah nunggak 2 bulan. Bryan barusan nawarin saya kerja di kafenya mulai hari ini.'
      },
      {
        speaker: 'Awen (Kamu)',
        portrait: 'awen',
        text: 'Tahan dulu, Kak Siti! Biar aku arahkan pikap lewat gang tikus sekarang, habis itu kita selesaikan hak gaji Kak Siti!'
      }
    ],
    get alertText() {
      return `KRISIS SUBUH (05:30): Ekspedisi Logistik Macet! Putar jalur jalan & singkirkan hambatan macet agar pikap menemukan rute gang tikus ke kedai dalam ${MINIGAME_BALANCE.day4_traffic.durationSec} detik!`;
    },
    baTask: {
      title: 'Keputusan Hari 4: Pertahankan Kak Siti?',
      summary: 'Gaji Kak Siti nunggak 2 bulan dan Bryan nawarin pindah.',
      desc: 'Kak Siti adalah barista senior andalanmu. Kalau dia keluar, dapur langsung melambat kecuali kamu rekrut staf baru di tab HR.',
      options: [
        {
          id: 'pay_siti',
          title: 'Lunasi Tunggakan Kak Siti',
          get desc() {
            return `Bayar ${fmtRpCfg(PREP_BALANCE.baTasks.day4.paySitiCost)} sekarang supaya Kak Siti tetap bertahan dan semangat kerja tim penuh.`;
          },
          get chips() {
            const d4 = PREP_BALANCE.baTasks.day4;
            return [
              { text: `Kas -${fmtShortRpCfg(d4.paySitiCost)}`, tone: 'neg' },
              { text: `Percaya +${d4.paySitiPercayaDelta}`, tone: 'pos' },
              { text: `Moral ${d4.paySitiMorale}%`, tone: 'pos' }
            ];
          },
          get impact() {
            const d4 = PREP_BALANCE.baTasks.day4;
            return `Kas -${fmtRpCfg(d4.paySitiCost)} | Percaya +${d4.paySitiPercayaDelta} | Moral ${d4.paySitiMorale}%`;
          }
        },
        {
          id: 'let_siti_go',
          title: 'Tahan Kas & Lepas Kak Siti',
          desc: 'Kak Siti keluar dan pindah ke kafe Bryan supaya kas aman sementara.',
          get chips() {
            const d4 = PREP_BALANCE.baTasks.day4;
            return [
              { text: `Hemat ${fmtShortRpCfg(d4.paySitiCost)}`, tone: 'warn' },
              { text: `Percaya ${d4.letSitiGoPercayaDelta}`, tone: 'neg' },
              { text: 'Kak Siti Keluar', tone: 'neg' }
            ];
          },
          get impact() {
            const d4 = PREP_BALANCE.baTasks.day4;
            return `Hemat ${fmtRpCfg(d4.paySitiCost)} | Percaya ${d4.letSitiGoPercayaDelta} | Kak Siti keluar`;
          }
        }
      ]
    }
  },
  {
    day: 5,
    title: 'Serangan Tikus Gudang & Ledakan Pajak Pasokan',
    weather: 'rain',
    taxMultiplier: { kopi: 1.4, susu: 1.4 },
    closeHour: 17,
    minigameId: 'day5_rats',
    minigameTiming: 'subuh',
    briefing: [
      {
        speaker: 'Pak Hok',
        portrait: 'pakhok',
        text: 'Awen! Pemanggang roti korsleting, gudang lembap, dan tikus-tikus got jebol ventilasi menyerbu karung biji kopi & peti roti sisa kemarin!'
      },
      {
        speaker: 'Berita Pagi',
        portrait: 'ratna',
        text: 'BREAKING NEWS: Pemerintah kota resmi menerapkan lonjakan tarif pajak & cukai impor bahan baku sebesar +40% mulai hari ini!'
      },
      {
        speaker: 'Bryan (Rival)',
        portrait: 'bryan',
        text: 'Hahaha, pajak impor naik 40%, alat rusak pula! Nih, cek tunai Rp300 juta buat beli ruko ini sekarang juga. Nyerah aja, Wen.'
      }
    ],
    get alertText() {
      return `KRISIS SUBUH (05:30): Serangan Tikus Gudang! Klik cepat untuk menghalau kawanan tikus dengan sapu sebelum mereka menjarah karung kopi & roti selama ${MINIGAME_BALANCE.day5_rats.durationSec} detik!`;
    },
    baTask: {
      title: 'Keputusan Hari 5: Cek Rp300 Juta Bryan',
      summary: 'Pajak bahan naik +40% dan Bryan sodorkan cek beli ruko.',
      desc: 'Harga kopi & susu lonjak +40% hari ini. Sementara Bryan menawarkan cek Rp300 juta untuk mengambil alih ruko Pak Hok.',
      options: [
        {
          id: 'reject_bryan_check',
          title: 'Tolak Cek Bryan & Pertahankan Kedai',
          desc: 'Jaga harga diri kedai keluarga dan atur ulang harga menu menghadapi pajak naik.',
          get chips() {
            const d5 = PREP_BALANCE.baTasks.day5;
            return [
              { text: `Percaya +${d5.rejectBryanPercayaDelta}`, tone: 'pos' },
              { text: `Data +${d5.rejectBryanDataDelta}`, tone: 'info' }
            ];
          },
          get impact() {
            const d5 = PREP_BALANCE.baTasks.day5;
            return `Percaya +${d5.rejectBryanPercayaDelta} | Data +${d5.rejectBryanDataDelta}`;
          }
        },
        {
          id: 'keep_bryan_check',
          title: 'Simpan Cek Bryan di Laci',
          desc: 'Simpan cek sebagai cadangan darurat dan pangkas biaya dapur demi tabungan kas.',
          get chips() {
            const d5 = PREP_BALANCE.baTasks.day5;
            return [
              { text: `Kas +${fmtShortRpCfg(d5.keepBryanCashGain)}`, tone: 'pos' },
              { text: `Percaya ${d5.keepBryanPercayaDelta}`, tone: 'neg' }
            ];
          },
          get impact() {
            const d5 = PREP_BALANCE.baTasks.day5;
            return `Kas +${fmtRpCfg(d5.keepBryanCashGain)} | Percaya ${d5.keepBryanPercayaDelta}`;
          }
        }
      ]
    }
  },
  {
    day: 6,
    title: 'Gugatan Sertifikat Palsu & Gelombang Panas 36°C',
    weather: 'hot',
    taxMultiplier: { kopi: 1.25, susu: 1.25 },
    closeHour: 17,
    minigameId: 'day6_audit',
    minigameTiming: 'subuh',
    briefing: [
      {
        speaker: 'Mafia Tanah',
        portrait: 'mafia',
        text: 'Pagi! Berdasarkan surat somasi & sertifikat lelang resmi ini, ruko Hok Seng sudah berpindah tangan. Silakan kosongkan kedai sebelum kami rantai!'
      },
      {
        speaker: 'Engkong Lim',
        portrait: 'engkong',
        text: 'Eh kurang ajar! Pak Hok pegang sertifikat asli dari tahun 1998! Awen, periksa surat mereka dengan mata analis kamu!'
      },
      {
        speaker: 'Awen (Kamu)',
        portrait: 'awen',
        text: 'Suhu hari ini diprediksi tembus 36°C — puncak penjualan Es Kopi Take-out! Aku nggak akan biarkan mafia tanah ini menyegel ruko kita!'
      }
    ],
    get alertText() {
      return `KRISIS SUBUH (05:30): Bongkar Sertifikat Palsu! Bandingkan dokumen asli Pak Hok (kiri) dengan somasi penipu (kanan) dan klik ${MINIGAME_BALANCE.day6_audit.targetSpots} kejanggalan fatal dalam ${MINIGAME_BALANCE.day6_audit.durationSec} detik!`;
    },
    baTask: {
      title: 'Keputusan Hari 6: Langkah Terakhir Sebelum Sidang',
      summary: 'Besok jatuh tempo Rp5 juta. Hari ini panas 36°C.',
      desc: 'Besok cicilan bank Rp5.000.000 jatuh tempo. Hari ini panas terik (bungkus 70%+) dan ada investor lokal yang menawari modal waralaba.',
      options: [
        {
          id: 'promo_es_kampus',
          title: 'Sewa Gerobak Es & Promo Kampus',
          desc: 'Kejar lonjakan pesanan Es Kopi Susu saat cuaca panas 36°C.',
          get chips() {
            const d6 = PREP_BALANCE.baTasks.day6;
            return [
              { text: `Kas -${fmtShortRpCfg(d6.promoEsCost)}`, tone: 'neg' },
              { text: `Data +${d6.promoEsDataDelta}`, tone: 'info' },
              { text: 'Bungkus +65%', tone: 'pos' }
            ];
          },
          get impact() {
            const d6 = PREP_BALANCE.baTasks.day6;
            return `Kas -${fmtRpCfg(d6.promoEsCost)} | Data +${d6.promoEsDataDelta} | Bungkus +65%`;
          }
        },
        {
          id: 'hold_cash',
          title: 'Tahan Kas Buat Cicilan',
          desc: 'Simpan seluruh uang kas supaya pelunasan Rp5 juta ke Bu Ratna besok aman.',
          get chips() {
            return [
              { text: 'Risiko Rp0', tone: 'pos' },
              { text: `Data +${PREP_BALANCE.baTasks.day6.holdCashDataDelta}`, tone: 'info' }
            ];
          },
          get impact() {
            return `Rp0 risiko | Data +${PREP_BALANCE.baTasks.day6.holdCashDataDelta}`;
          }
        },
        {
          id: 'franchise_loan',
          title: 'Terima Modal Investor Waralaba',
          get desc() {
            return `Investor masukin ${fmtRpCfg(PREP_BALANCE.baTasks.day6.franchiseLoanCashGain)} modal dengan syarat buka jalur waralaba.`;
          },
          get chips() {
            const d6 = PREP_BALANCE.baTasks.day6;
            return [
              { text: `Kas +${fmtShortRpCfg(d6.franchiseLoanCashGain)}`, tone: 'pos' },
              { text: `Data +${d6.franchiseLoanDataDelta}`, tone: 'info' },
              { text: 'Jalur Waralaba', tone: 'warn' }
            ];
          },
          get impact() {
            const d6 = PREP_BALANCE.baTasks.day6;
            return `Kas +${fmtRpCfg(d6.franchiseLoanCashGain)} | Data +${d6.franchiseLoanDataDelta} | Jalur Waralaba`;
          }
        }
      ]
    }
  },
  {
    day: 7,
    title: 'Hari Penentuan Meja Bank & Duel Terakhir',
    weather: 'hot',
    taxMultiplier: { kopi: 1.15, susu: 1.15 },
    closeHour: 12,
    minigameId: 'day7_duel',
    minigameTiming: 'afternoon',
    briefing: [
      {
        speaker: 'Bu Ratna (Bank)',
        portrait: 'ratna',
        text: 'Selamat pagi, Saudara Awen. Hari ini batas akhir pelunasan cicilan Rp5.000.000. Kedai boleh beroperasi setengah hari sampai jam 12:00. Tepat jam 13:00 kita evaluasi pembukuan.'
      },
      {
        speaker: 'Bryan (Rival)',
        portrait: 'bryan',
        text: 'Jam 13:30 aku juga bakal hadir bawa audit tandinganku ke Bu Ratna. Siap-siap lihat ruko kalian dilelang ke perusahaanku!'
      },
      {
        speaker: 'Awen (Kamu)',
        portrait: 'awen',
        text: 'Ini babak penentuan! Maksimalkan omzet pagi ini (06:30–12:00), lalu patahkan semua fitnah Bryan dengan data finansial asli kita di Meja Bank!'
      }
    ],
    alertText: 'PERHATIAN HARI KE-7: Operasional hanya setengah hari (06:30–12:00)! Setelah itu pukul 13:30 kamu akan menghadapi DUEL DATA MEJA BANK melawan Bryan. Kalah di Duel Bank = Instant Bad Ending!',
    baTask: null
  }
];
