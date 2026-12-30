// KOHPITIAM — Steam-Style 12 Achievements & Trophy Persistence System

export const ACHIEVEMENTS = [
  { id: 'first_brew', icon: '☕', title: 'Seduhan Pertama', desc: 'Melayani pelanggan pertama di Kedai Kopi Hok Seng.' },
  { id: 'combo_king', icon: '🔥', title: 'Barista Tanpa Celah', desc: 'Mencapai Combo Pelayanan 8x berturut-turut tanpa pelanggan kecewa.' },
  { id: 'viral_vip', icon: '📸', title: 'Bintang Kuliner Viral', desc: 'Sukses melayani Vlogger Kuliner VIP dan dapat Review 5 Bintang!' },
  { id: 'pet_mochi', icon: '🐱', title: 'Sahabat Kucing Mochi', desc: 'Mengelus Kucing Mochi di teras kedai hingga pelanggan makin betah.' },
  { id: 'clean_street', icon: '🧹', title: 'Pahlawan Trotoar', desc: 'Berhasil mengusir Jukir Pungli atau Ormas tanpa bayar upeti.' },
  { id: 'interior_designer', icon: '🛋️', title: 'Desainer Interior Ruko', desc: 'Memasang minimal 5 furnitur di ruang duduk kedai.' },
  { id: 'kitchen_pro', icon: '🛠️', title: 'Dapur Profesional', desc: 'Memasang minimal 2 alat dapur, AC, atau fasilitas otomatis.' },
  { id: 'hr_boss', icon: '👥', title: 'Bos Teladan', desc: 'Memiliki minimal 2 karyawan aktif sekaligus di tim.' },
  { id: 'millionaire', icon: '💰', title: 'Jutawan Pecinan Raya', desc: 'Mengumpulkan Saldo Kas Riil minimal Rp5.000.000.' },
  { id: 'multi_branch', icon: '🗺️', title: 'Bos Multi-Cabang', desc: 'Membuka cabang baru pertama di Peta Kota Nusantara.' },
  { id: 'bep_master', icon: '⚖️', title: 'Ahli Titik Impas', desc: 'Menembus target Titik Impas (Break-Even Point) dalam satu hari.' },
  { id: 'ending_collector', icon: '🏆', title: 'Penjaga Warisan 1998', desc: 'Menyelesaikan Story Mode dan membuka Ending pertama.' }
];

const ACH_KEY = 'kohpitiam_achievements_v1';

export function getUnlockedAchievements() {
  try {
    const raw = localStorage.getItem(ACH_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function unlockAchievement(id) {
  const def = ACHIEVEMENTS.find((a) => a.id === id);
  if (!def) return null;
  const list = getUnlockedAchievements();
  if (list.includes(id)) return null;
  list.push(id);
  try {
    localStorage.setItem(ACH_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
  return def;
}
