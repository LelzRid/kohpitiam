// KOHPITIAM — Studio Anime Cinematography & Interactive Visual Novel Cutscene Engine
// Direction: A Space for the Unbound (cinematic framing, color grading, parallax, Key CG, beat pauses)
// × Stardew Valley (warm teak wood & parchment VN dialogue box, crisp nearest-neighbor pixel art)

import {
  CHARACTER_STYLES,
  drawExpressivePortrait,
  normalizeEmotion
} from '../render/pixelArtAtlas.js';
import {
  MOOD_PALETTES,
  drawAnamorphicGlint,
  drawAnimeAtmosphereOverlay,
  drawCinemaBackdrop,
  drawCinemaTransition,
  drawCinemaVignette,
  drawCleanImpactFlash,
  drawDiagonalShowdown,
  drawForegroundParallax,
  drawKeyCgFrame,
  drawMangaActionCallout,
  drawPersonaEyeCutIn,
  easeOutCubic
} from '../render/cinemaDirector.js';
import { drawAnimeSpeedLines } from '../render/animeFx.js';
import { drawAnimatedStudioCutout } from '../render/spriteSheetEngine.js';
import { MINIGAME_BALANCE } from '../config/balanceConfig.js';
import { addJournalEntry, adjustBond } from '../engine/state.js';
import { sfx } from '../engine/audio.js';

let activeCutsceneCleanup = null;

export function stopActiveCutscene() {
  if (activeCutsceneCleanup) {
    activeCutsceneCleanup();
    activeCutsceneCleanup = null;
  }
}

export const LETTERBOX_PRESETS = {
  none: 0,
  subtle: 12,
  cg: 18,
  cinema: 34,
  intense: 46
};

export function resolveLetterboxHeight(line, script, currentScene) {
  if (line?.keyCg) return LETTERBOX_PRESETS.cg;
  if (line?.letterbox && LETTERBOX_PRESETS[line.letterbox] !== undefined) {
    return LETTERBOX_PRESETS[line.letterbox];
  }
  const shot = line?.shot || 'two_shot';
  if (
    currentScene === 'bank_office' ||
    script?.cinematicLetterbox === 'intense' ||
    shot === 'dutch_villain' ||
    shot === 'clash'
  ) {
    return LETTERBOX_PRESETS.intense;
  }
  if (
    currentScene === 'kopitiam_rain' ||
    currentScene === 'pantry_night' ||
    script?.cinematicLetterbox === 'cinema' ||
    shot === 'spotlight'
  ) {
    return LETTERBOX_PRESETS.cinema;
  }
  if (script?.cinematicLetterbox === 'none') {
    return LETTERBOX_PRESETS.none;
  }
  return LETTERBOX_PRESETS.subtle;
}

export function getMouthOpenForChar(ch) {
  if (!ch || /[\s.,!?;:—\-()'"…]/.test(ch)) return 0;
  if (/[aiueoAIUEO]/.test(ch)) return 2;
  return 1;
}

function escapeLogHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function getCutsceneScript(day, mode = 'story') {
  if (mode === 'sandbox') {
    return {
      episodeCode: 'EPISODE EX // MODE ENDLESS HARDCORE',
      chapterNum: 'PROLOG SANDBOX',
      chapterTitle: 'Ruko Kosong di Ujung Fajar',
      epigraph: '"Setiap kedai legendaris selalu dimulai dari satu meja marmer dan secangkir kopi pertama."',
      chapterTag: 'PROLOG ENDLESS • HARI 1 — 06:00 PAGI',
      locationTitle: 'Ruko Kosong Jl. Pecinan Raya No. 18',
      scene: 'street_front',
      timeOfDay: 'morning',
      cinematicLetterbox: 'none',
      castLeft: ['pakhok', 'awen'],
      castRight: [],
      lines: [
        {
          speaker: 'pakhok', name: 'Paman Hok', emotion: 'happy', side: 'left',
          shot: 'wide', act: 'hop', manpu: 'sparkle', letterbox: 'subtle',
          moodFrom: 'dawn', mood: 'morning', moodDurationSec: 2.2,
          text: 'Selamat pagi, Awen! Lihat ruko klasik di depan kita ini... Hari ini resmi menjadi awal bisnis kopitiam pertamamu!'
        },
        {
          speaker: 'awen', name: 'Awen (Kamu)', emotion: 'happy', side: 'left',
          shot: 'closeup_left', act: 'lunge', manpu: 'exclaim', letterbox: 'none',
          text: 'Wah, ruangannya luas banget, Paman! Masih polos kosong seperti kanvas. Kita bisa beli & tata sendiri meja, mesin kopi, freezer, sampai AC satu per satu!'
        },
        {
          speaker: 'pakhok', name: 'Paman Hok', emotion: 'neutral', side: 'left',
          shot: 'hero_rise', act: 'none', manpu: 'sparkle', letterbox: 'subtle', beatPauseMs: 340,
          text: 'Paman bantu modal awal Rp4.200.000 plus 1 Meja Marmer di gudangmu. Ingat ya, di Mode Endless Hardcore sewa ruko mulai Rp1.150.000/minggu dan terus naik, plus krisis mendadak siap menguji nyalimu! Apa mimpimu, Wen?',
          choices: [
            {
              label: '[Hati] "Aku ingin kedai hangat tempat semua warga merasa pulang."',
              effect: { percaya: 1, bond: ['pakhok', 1] },
              journal: { title: 'Janji Pagi di Ruko Kosong', text: 'Aku berjanji pada Paman Hok: kedai ini bukan sekadar mesin uang, melainkan tempat hangat di mana aroma kopi menyatukan warga.' },
              reply: {
                speaker: 'pakhok', name: 'Paman Hok', emotion: 'happy', side: 'left',
                shot: 'spotlight', act: 'hop', manpu: 'heart', letterbox: 'cinema',
                text: 'Jawaban yang bikin hati Paman hangat, Wen! Kalau pelanggan merasa dihargai, mereka akan selalu kembali.'
              }
            },
            {
              label: '[Data] "Aku mau bangun imperium multi-cabang berbasis data & pecahkan rekor!"',
              effect: { data: 1, bond: ['pakhok', 1] },
              journal: { title: 'Visi Imperium Kopitiam', text: 'Dari satu ruko kosong di Pecinan, aku akan memetakan pasar kota, mengelola HPP dengan presisi, dan membuka cabang hingga ke CBD!' },
              reply: {
                speaker: 'pakhok', name: 'Paman Hok', emotion: 'happy', side: 'left',
                shot: 'hero_rise', act: 'lunge', manpu: 'sparkle', cutInLabel: 'VISI TYCOON!!',
                text: 'Wah, ambisi sejati seorang Business Analyst! Paman nggak sabar lihat namamu memuncaki Papan Skor Endless!'
              }
            }
          ]
        }
      ],
      actionLabel: 'Masuk & Tata Ruko Pertamamu ->'
    };
  }

  const scripts = {
    1: {
      episodeCode: 'EPISODE 01 // BAB I',
      chapterNum: 'BAB I',
      chapterTitle: 'Aroma Kopi di Bawah Bayang Neon',
      epigraph: '"Beberapa kenangan tidak bisa dihitung di neraca laba rugi, tapi tanpa neraca yang sehat, kenangan itu akan disita."',
      chapterTag: 'PROLOG & HARI 1 • SUBUH 05:30',
      locationTitle: 'Kedai Kopi Hok Seng — Jl. Pecinan Raya',
      scene: 'kopitiam_dawn',
      timeOfDay: 'dawn',
      cinematicLetterbox: 'cinema',
      castLeft: ['pakhok', 'awen'],
      castRight: ['bryan'],
      lines: [
        {
          speaker: 'pakhok', name: 'Pak Hok', emotion: 'sad', side: 'left',
          keyCg: 'cg_day1_opening', shot: 'key_cg', letterbox: 'cg',
          transition: 'dip_to_black', beatPauseMs: 420, mood: 'dawn',
          text: 'Sejak 1998, uap ketel kuningan ini selalu menyapa warga Pecinan sebelum matahari naik... tapi pagi ini terasa jauh lebih sunyi.'
        },
        {
          speaker: 'pakhok', name: 'Pak Hok', emotion: 'sad', side: 'left',
          shot: 'spotlight', act: 'slump', manpu: 'gloom_lines', letterbox: 'cinema',
          transition: 'cross_dissolve', beatPauseMs: 360,
          text: 'Hah... sudah subuh lagi. Nota cicilan bank Rp5.000.000 jatuh tempo persis 7 hari dari sekarang. Ayah merasa gagal, Wen... dunia berubah terlalu cepat untuk orang tua seperti Ayah.'
        },
        {
          speaker: 'awen', name: 'Awen (Kamu)', emotion: 'neutral', side: 'left',
          shot: 'hero_rise', act: 'lunge', manpu: 'sparkle', cutInLabel: 'TEKAD ANALIS!!',
          letterbox: 'subtle', moodFrom: 'dawn', mood: 'morning', moodDurationSec: 2.0,
          text: 'Ayah nggak pernah gagal. Aku pulang membawa ilmu Sistem Informasi & Business Analyst—sekarang giliranku berjuang di sisi Ayah!',
          choices: [
            {
              label: '[Hati] "Racikan tangan Ayah sejak 1998 nggak akan pernah bisa ditiru mesin kafe modern."',
              effect: { percaya: 1, bond: ['pakhok', 1] },
              journal: { title: 'Bab I — Janji di Depan Ketel Tua', text: 'Mata Ayah berkaca-kaca saat aku bilang racikan tangannya tak tergantikan. Kita akan menjaga jiwa Kedai Hok Seng sambil membenahi angkanya.' },
              reply: {
                speaker: 'pakhok', name: 'Pak Hok', emotion: 'happy', side: 'left',
                shot: 'closeup_left', act: 'hop', manpu: 'heart', letterbox: 'subtle',
                text: 'Terima kasih, Nak... Mendengar itu membuat bahu Ayah jauh lebih ringan. Tapi lihat keluar jendela sana...'
              }
            },
            {
              label: '[Data] "Dengan audit HPP, margin, dan kontrol stok, kita pasti tembus Rp5 juta dalam 7 hari!"',
              effect: { data: 1, bond: ['pakhok', 1] },
              journal: { title: 'Bab I — Blueprint Penyelamatan 7 Hari', text: 'Aku membuka laptop dan buku kas Ayah yang kusut. Angka tidak pernah berbohong—jika kita disiplin membaca data, kedai ini pasti selamat.' },
              reply: {
                speaker: 'pakhok', name: 'Pak Hok', emotion: 'happy', side: 'left',
                shot: 'closeup_left', act: 'hop', manpu: 'sparkle', letterbox: 'subtle',
                text: 'Ayah percaya penuh pada ketajaman analisamu, Wen! Eh, tunggu... lihat di seberang jalan sana...'
              }
            }
          ]
        },
        {
          speaker: 'bryan', name: 'Bryan (Rival)', emotion: 'smug', side: 'right', shake: true,
          sceneSwitch: 'street_front', transition: 'dip_to_black',
          moodFrom: 'morning', mood: 'sunset', moodDurationSec: 2.4,
          shot: 'dutch_villain', act: 'smug_lean', manpu: 'menacing', letterbox: 'intense',
          beatPauseMs: 460, impactWord: 'DOOON!!', cutInLabel: 'BRYAN — RIVAL NEON!',
          text: 'Pagi, kopitiam kuno! Keren kan spanduk DISKON 50% raksasaku? Sengaja kupasang menutupi papan nama kalian biar semua komuter pagi belok ke kafe estetikku!'
        },
        {
          speaker: 'awen', name: 'Awen (Kamu)', emotion: 'angry', side: 'left', shake: true,
          shot: 'clash', act: 'lunge', manpu: 'anger_vein', letterbox: 'intense',
          sfxWord: 'GAAAH!!',
          text: 'Licik banget cara mainmu, Bryan! Tunggu saja—aku bakal robek spanduk liar ini, pasang papan menu otentik kita, dan kalahkan kafemu pakai DATA!'
        }
      ],
      actionLabel: 'Hadapi Sabotase Spanduk Rival (Minigame) ->'
    },
    2: {
      episodeCode: 'EPISODE 02 // BAB II',
      chapterNum: 'BAB II',
      chapterTitle: 'Suara Peluit di Trotoar Pagi',
      epigraph: '"Di jalanan kota, kebocoran terbesar sebuah usaha sering kali tidak tertulis di buku pelajaran ekonomi."',
      chapterTag: 'HARI 2 • SUBUH 05:30',
      locationTitle: 'Trotoar Depan Ruko Hok Seng',
      scene: 'street_front',
      timeOfDay: 'morning',
      cinematicLetterbox: 'subtle',
      castLeft: ['awen', 'kaksiti'],
      castRight: ['jukir'],
      lines: [
        {
          speaker: 'kaksiti', name: 'Kak Siti', emotion: 'shock', side: 'left',
          shot: 'closeup_left', act: 'hop', manpu: 'shock_bolts', sfxWord: 'GAWAT!!',
          text: 'Mas Awen! Cepat keluar! Ada gerombolan juru parkir liar berompi oranye tiba-tiba pasang tali rafia di depan ruko kita!'
        },
        {
          speaker: 'jukir', name: 'Oknum Jukir', emotion: 'smug', side: 'right', shake: true,
          shot: 'dutch_villain', act: 'smug_lean', manpu: 'menacing', letterbox: 'intense',
          beatPauseMs: 380, impactWord: 'PRIIIT!!', cutInLabel: 'PUNGLI TROTOAR!',
          text: 'Priiit! Terus, terus! Motor Rp5.000, mobil Rp10.000! Kalau kedai lu mau aman, kasih jatah setoran 5% omzet harian juga buat anak-anak sini!',
          choices: [
            {
              label: '[Pelanggan] "Lindungi pelanggan dulu, Kak Siti! Halaman ruko ini parkir gratis resmi!"',
              effect: { percaya: 1, bond: ['kaksiti', 1] },
              journal: { title: 'Bab II — Trotoar Milik Bersama', text: 'Kak Siti salut melihat kita tidak gentar membela kenyamanan pelanggan. Parkir tembak Rp5.000 itu membunuh minat mahasiswa dan ojol.' },
              reply: {
                speaker: 'kaksiti', name: 'Kak Siti', emotion: 'happy', side: 'left',
                shot: 'hero_rise', act: 'lunge', manpu: 'sparkle', letterbox: 'subtle',
                text: 'Betul Mas Awen! Saya bantu awasi pelanggan yang lewat—Mas Awen usir oknum rompi oranye itu!'
              }
            },
            {
              label: '[Data] "Potongan 5% omzet itu langsung memangkas laba bersih 15%! Nggak akan kukasih!"',
              effect: { data: 1 },
              journal: { title: 'Bab II — Dampak Biaya Siluman', text: 'Aku langsung menghitung di kepala: kehilangan 5% omzet kotor setara menghancurkan hampir seperlima margin bersih harian. Tidak boleh kompromi!' },
              reply: {
                speaker: 'jukir', name: 'Oknum Jukir', emotion: 'angry', side: 'right', shake: true,
                shot: 'clash', act: 'lunge', manpu: 'anger_vein', letterbox: 'intense',
                text: 'Wih, ngomongnya tinggi amat anak kuliahan! Coba aja usir kami kalau berani!'
              }
            }
          ]
        }
      ],
      actionLabel: 'Usir Pungli Parkir Liar (Minigame) ->'
    },
    3: {
      episodeCode: 'EPISODE 03 // BAB III',
      chapterNum: 'BAB III',
      chapterTitle: 'Hujan di Atas Amplop Cokelat',
      epigraph: '"Saat langit runtuh menjadi badai, di situlah keteguhan prinsip sebuah usaha benar-benar diuji."',
      chapterTag: 'HARI 3 • SUBUH 05:30 — HUJAN BADAI',
      locationTitle: 'Kedai Kopi Hok Seng (Hujan Deras)',
      scene: 'kopitiam_rain',
      timeOfDay: 'rain',
      cinematicLetterbox: 'cinema',
      castLeft: ['awen', 'darto'],
      castRight: ['ormas'],
      lines: [
        {
          speaker: 'ormas', name: 'Oknum Ormas', emotion: 'smug', side: 'right', shake: true,
          keyCg: 'cg_day3_ormas', shot: 'key_cg', letterbox: 'cg',
          transition: 'dip_to_black', beatPauseMs: 480, impactWord: 'BRAK!!',
          text: 'Pagi, Bos muda! Hujan deras begini enaknya ngopi sambil tanda tangan "Proposal Dana Pembinaan Keamanan & Kebersihan Kawasan". Cuma Rp1.200.000 kok!'
        },
        {
          speaker: 'darto', name: 'Bang Darto', emotion: 'smug', side: 'left',
          shot: 'spotlight', act: 'smug_lean', manpu: 'sweatdrop', letterbox: 'cinema',
          transition: 'cross_dissolve', beatPauseMs: 340, sfxWord: 'PSSST...',
          text: 'Pssst Wen... pas banget hujan badai gini harga kopi naik. Gua bawa kopi bubuk "spesial" oplosan jagung setengah harga! Lumayan buat nebelin kas bank.'
        },
        {
          speaker: 'awen', name: 'Awen (Kamu)', emotion: 'angry', side: 'left',
          shot: 'hero_rise', act: 'lunge', manpu: 'exclaim', letterbox: 'intense',
          cutInLabel: 'TOLAK PUNGLI!!',
          text: 'Satu per satu! Pertama kita hadapi dulu amplop proposal fiktif ini di depan mata semua orang!',
          choices: [
            {
              label: '[Hukum] "Semua retribusi resmi kami tercatat sah di kelurahan. Mari kita bedah rincian kalian!"',
              effect: { data: 1, bond: ['ratna', 1] },
              journal: { title: 'Bab III — Hujan & Kertas Legal', text: 'Di tengah derai hujan badai, aku menyadari satu kekuatan terbesar pebisnis jujur: pembukuan dan izin resmi yang tidak bisa dibantah intimidasi.' },
              reply: {
                speaker: 'ormas', name: 'Oknum Ormas', emotion: 'angry', side: 'right', shake: true,
                shot: 'clash', act: 'lunge', manpu: 'anger_vein', letterbox: 'intense',
                text: `Heh, berani juga lu adu pasal sama kami! Coba buktikan dalam ${MINIGAME_BALANCE.day3_ormas.durationSec} detik!`
              }
            },
            {
              label: '[Warga] "Kami warga ruko sudah saling jaga sejak 1998. Jangan menakuti pelanggan kami!"',
              effect: { percaya: 1, bond: ['engkong', 1] },
              journal: { title: 'Bab III — Harga Diri Kedai Tua', text: 'Engkong Lim dan tetangga ruko ikut menatap tajam ke arah oknum ormas itu. Kedai ini tidak sendirian.' },
              reply: {
                speaker: 'ormas', name: 'Oknum Ormas', emotion: 'smug', side: 'right',
                shot: 'clash', act: 'smug_lean', manpu: 'menacing', letterbox: 'intense',
                text: 'Oke, kalau memang merasa legal, tunjukkan bukti pasalmu sekarang!'
              }
            }
          ]
        }
      ],
      actionLabel: 'Negosiasi & Audit Proposal Ormas (Minigame) ->'
    },
    4: {
      episodeCode: 'EPISODE 04 // BAB IV',
      chapterNum: 'BAB IV',
      chapterTitle: 'Roda yang Berhenti di Jalan Protokol',
      epigraph: '"Sebuah bisnis bukan hanya bangunan dan mesin—ia bernapas lewat tangan-tangan lelah orang yang menjaganya."',
      chapterTag: 'HARI 4 • SUBUH 05:30',
      locationTitle: 'Jalan Protokol Macet & Dapur Kedai',
      scene: 'street_front',
      timeOfDay: 'dawn',
      cinematicLetterbox: 'cinema',
      castLeft: ['awen', 'kaksiti'],
      castRight: ['ojol'],
      lines: [
        {
          speaker: 'ojol', name: 'Sopir Logistik', emotion: 'shock', side: 'right', shake: true,
          shot: 'dutch_hero', act: 'recoil', manpu: 'shock_bolts', letterbox: 'cinema',
          impactWord: 'DARURAT!!',
          text: 'Gawat Mas Awen! Truk kontainer mogok melintang di jalan protokol! Pikap bahan segar kita—susu, roti, telur, es kristal—terjebak macet total!'
        },
        {
          speaker: 'kaksiti', name: 'Kak Siti', emotion: 'sad', side: 'left',
          shot: 'spotlight', act: 'slump', manpu: 'sweatdrop', letterbox: 'cinema',
          transition: 'cross_dissolve', beatPauseMs: 480,
          text: 'Mas... saya juga harus jujur hari ini. Gaji saya sudah menunggak 2 bulan dan uang sekolah adik saya jatuh tempo. Bryan barusan menawari saya kerja di kafenya...',
          choices: [
            {
              label: '[Hati] "Maafkan kami, Kak Siti. Hak Kak Siti adalah prioritas—habis urus pikap kita selesaikan!"',
              effect: { percaya: 1, bond: ['kaksiti', 1] },
              journal: { title: 'Bab IV — Tangan yang Menyeduh Kopi', text: 'Baru kali ini aku melihat Kak Siti setegang itu. Sebagai analis, mudah melihat gaji sebagai sekadar angka beban—padahal di baliknya ada keluarga yang bergantung.' },
              reply: {
                speaker: 'kaksiti', name: 'Kak Siti', emotion: 'happy', side: 'left',
                shot: 'closeup_left', act: 'hop', manpu: 'heart', letterbox: 'subtle',
                text: 'Makasih banyak, Mas Awen... Saya masih ingin bertahan di Kedai Pak Hok. Ayo selamatkan pikap bahan dulu!'
              }
            },
            {
              label: '[Data] "Beri aku 5 menit pandu pikap lewat gang tikus, lalu kita buka proyeksi arus kas bersama."',
              effect: { data: 1 },
              journal: { title: 'Bab IV — Krisis Ganda Rantai Pasok & SDM', text: 'Logistik macet dan risiko kehilangan barista senior datang bersamaan. Aku harus tenang dan menyelesaikannya satu per satu dengan terukur.' },
              reply: {
                speaker: 'ojol', name: 'Sopir Logistik', emotion: 'shock', side: 'right',
                shot: 'closeup_right', act: 'lunge', manpu: 'exclaim', letterbox: 'subtle',
                text: 'Cepat Mas Awen! Es batunya mulai mencair di bak belakang!'
              }
            }
          ]
        }
      ],
      actionLabel: 'Pandu Rute Gang Tikus Logistik (Minigame) ->'
    },
    5: {
      episodeCode: 'EPISODE 05 // BAB V',
      chapterNum: 'BAB V',
      chapterTitle: 'Harga Sebuah Kenangan',
      epigraph: '"Selalu ada seseorang yang datang membawa cek tunai tepat di saat kakimu paling goyah."',
      chapterTag: 'HARI 5 • SUBUH 05:30 — KRISIS GUDANG & PAJAK +40%',
      locationTitle: 'Kedai & Gudang Penyimpanan Belakang',
      scene: 'pantry_night',
      timeOfDay: 'night',
      cinematicLetterbox: 'cinema',
      castLeft: ['pakhok', 'awen'],
      castRight: ['bryan'],
      lines: [
        {
          speaker: 'pakhok', name: 'Pak Hok', emotion: 'shock', side: 'left', shake: true,
          shot: 'closeup_left', act: 'recoil', manpu: 'shock_bolts', letterbox: 'cinema',
          impactWord: 'KRAAAK!!',
          text: 'Awen!! Ventilasi gudang jebol semalaman! Kawanan tikus kota menyerbu karung biji kopi dan peti roti sisa kemarin!'
        },
        {
          speaker: 'awen', name: 'Awen (Kamu)', emotion: 'sad', side: 'left',
          shot: 'dutch_hero', act: 'slump', manpu: 'gloom_lines', letterbox: 'cinema',
          beatPauseMs: 360,
          text: 'Dan barusan masuk berita pemerintah menaikkan tarif pajak impor bahan baku +40%! Kalau stok sisa ini rusak, HPP hari ini bakal meledak!'
        },
        {
          speaker: 'bryan', name: 'Bryan (Rival)', emotion: 'smug', side: 'right', shake: true,
          shot: 'dutch_villain', act: 'smug_lean', manpu: 'menacing', letterbox: 'intense',
          transition: 'cross_dissolve', beatPauseMs: 440, cutInLabel: 'TAWARAN Rp300 JUTA!',
          text: 'Hahaha, kasihan amat sih! Nih, cek tunai Rp300 juta buat beli ruko tua kalian sekarang juga. Ambil uangnya, istirahat yang tenang!',
          choices: [
            {
              label: '[Prinsip] "Simpan cekmu, Bryan! Warisan keluarga ini tidak dijual dengan harga berapa pun!"',
              effect: { percaya: 1, bond: ['pakhok', 1] },
              journal: { title: 'Bab V — Cek Rp300 Juta', text: 'Bryan pikir semua hal di dunia bisa dinilai dengan angka nol di selembar cek. Wajah bangga Ayah saat aku menolaknya lebih berharga dari itu.' },
              reply: {
                speaker: 'pakhok', name: 'Pak Hok', emotion: 'happy', side: 'left',
                shot: 'hero_rise', act: 'hop', manpu: 'heart', letterbox: 'subtle',
                text: 'Ayo ambil sapu, Wen! Kita usir tikus-tikus ini bareng-bareng!'
              }
            },
            {
              label: '[Data] "Valuasi aset ruko & brand Hok Seng jauh di atas Rp300 juta. Hitunganmu ngawur, Bryan."',
              effect: { data: 1, bond: ['bryan', 1] },
              journal: { title: 'Bab V — Valuasi Undervalued', text: 'Bryan tampak terkejut saat aku mematahkan tawarannya pakai valuasi properti & goodwill brand. Sekarang saatnya menyelamatkan stok gudang!' },
              reply: {
                speaker: 'bryan', name: 'Bryan (Rival)', emotion: 'angry', side: 'right', shake: true,
                shot: 'clash', act: 'lunge', manpu: 'anger_vein', letterbox: 'intense',
                text: 'Cih, sombong sekali! Lihat saja apakah kalian selamat dari pajak impor +40% hari ini!'
              }
            }
          ]
        }
      ],
      actionLabel: 'Usir Kawanan Tikus Gudang (Minigame) ->'
    },
    6: {
      episodeCode: 'EPISODE 06 // BAB VI',
      chapterNum: 'BAB VI',
      chapterTitle: 'Tinta Palsu di Kertas Tua',
      epigraph: '"Di bawah matahari 36 derajat, kebohongan paling rapi pun selalu meninggalkan celah di ujung materai."',
      chapterTag: 'HARI 6 • SUBUH 05:30 — GELOMBANG PANAS 36°C',
      locationTitle: 'Depan Ruko Kedai Hok Seng (Panas Terik)',
      scene: 'street_front',
      timeOfDay: 'hot',
      cinematicLetterbox: 'cinema',
      castLeft: ['awen', 'engkong'],
      castRight: ['mafia'],
      lines: [
        {
          speaker: 'mafia', name: 'Mafia Tanah', emotion: 'smug', side: 'right', shake: true,
          shot: 'dutch_villain', act: 'smug_lean', manpu: 'menacing', letterbox: 'intense',
          beatPauseMs: 420, impactWord: 'SOMASI!!', cutInLabel: 'MAFIA TANAH!',
          text: 'Selamat pagi! Berdasarkan surat somasi berkop resmi ini, sertifikat ruko Hok Seng telah dilelang sepihak. Silakan kosongkan kedai sebelum kami rantai!'
        },
        {
          speaker: 'engkong', name: 'Engkong Lim', emotion: 'angry', side: 'left', shake: true,
          shot: 'closeup_left', act: 'lunge', manpu: 'anger_vein', letterbox: 'cinema',
          sfxWord: 'KURANG AJAR!!',
          text: 'Eh kurang ajar!! Saya saksi mata Pak Hok beli sewa sah sejak tahun 1998! Awen, periksa surat mereka dengan ketelitian analis kamu!',
          choices: [
            {
              label: '[Audit] "Serahkan surat itu ke sini! Aku akan audit setiap huruf, tanggal, dan tanda tangannya!"',
              effect: { data: 1, bond: ['engkong', 1] },
              journal: { title: 'Bab VI — Audit di Depan Warga', text: 'Engkong Lim berdiri tepat di sampingku membela kedai Ayah. Kini aku akan membuktikan bahwa mata seorang Business Analyst lebih tajam dari gertakan mafia tanah!' },
              reply: {
                speaker: 'engkong', name: 'Engkong Lim', emotion: 'happy', side: 'left',
                shot: 'hero_rise', act: 'hop', manpu: 'sparkle', cutInLabel: 'AUDIT FORENSIK!!',
                text: 'Nah gitu dong! Bikin malu penipu berdasi itu di depan seluruh Pecinan Raya!'
              }
            },
            {
              label: '[Hati] "Terima kasih sudah selalu berdiri bersama kami, Engkong. Kedai ini aman di tanganku!"',
              effect: { percaya: 1, bond: ['engkong', 1] },
              journal: { title: 'Bab VI — Solidaritas Pecinan Raya', text: 'Kehangatan Engkong Lim dan para pelanggan setia mengingatkan kenapa kedai ini layak diperjuangkan mati-matian.' },
              reply: {
                speaker: 'mafia', name: 'Mafia Tanah', emotion: 'smug', side: 'right',
                shot: 'clash', act: 'smug_lean', manpu: 'menacing', letterbox: 'intense',
                text: 'Banyak drama! Coba temukan kejanggalan di surat kami kalau memang sanggup!'
              }
            }
          ]
        }
      ],
      actionLabel: 'Audit Sertifikat Palsu Mafia Tanah (Minigame) ->'
    },
    7: {
      episodeCode: 'EPISODE 07 // FINAL',
      chapterNum: 'BAB VII (FINAL)',
      chapterTitle: 'Di Hadapan Palu dan Pembukuan',
      epigraph: '"Tujuh hari penuh keringat, hujan, dan angka kini bermuara di satu meja penentuan."',
      chapterTag: 'HARI 7 (FINAL) • 06:00 PAGI — PENENTUAN NASIB',
      locationTitle: 'Kedai Hok Seng & Ruang Evaluasi Bank Nusantara',
      scene: 'bank_office',
      timeOfDay: 'court',
      cinematicLetterbox: 'intense',
      castLeft: ['pakhok', 'awen'],
      castRight: ['ratna', 'bryan'],
      lines: [
        {
          speaker: 'ratna', name: 'Bu Ratna (Bank)', emotion: 'neutral', side: 'right',
          shot: 'spotlight', act: 'none', manpu: 'exclaim', letterbox: 'intense',
          transition: 'dip_to_black', beatPauseMs: 460,
          text: 'Selamat pagi, Saudara Awen dan Pak Hok. Hari ini batas akhir pelunasan cicilan Rp5.000.000. Kedai boleh beroperasi setengah hari sampai pukul 12:00.'
        },
        {
          speaker: 'bryan', name: 'Bryan (Rival)', emotion: 'smug', side: 'right', shake: true,
          shot: 'dutch_villain', act: 'smug_lean', manpu: 'menacing', letterbox: 'intense',
          beatPauseMs: 380, impactWord: 'TANTANGAN!!', cutInLabel: 'BRYAN — AUDIT TANDINGAN!',
          text: 'Tepat jam 13:30 aku akan memaparkan audit tandinganku di meja ini, Bu Ratna! Aku siap bayar tunai lelang ruko mereka begitu mereka gagal menjawab!'
        },
        {
          speaker: 'pakhok', name: 'Pak Hok', emotion: 'happy', side: 'left',
          shot: 'closeup_left', act: 'none', manpu: 'heart', letterbox: 'cinema',
          transition: 'cross_dissolve', beatPauseMs: 420,
          text: 'Apapun hasilnya siang nanti, Ayah sudah sangat bangga melihat perjuanganmu selama 7 hari ini, Wen.',
          choices: [
            {
              label: '[Hati] "Kita sudah melangkah sejauh ini bersama, Yah. Hari ini kita menangkan untuk Kedai Hok Seng!"',
              effect: { percaya: 1, bond: ['pakhok', 1] },
              journal: { title: 'Bab VII — Pagi Terakhir Sebelum Sidang', text: 'Senyum tenang Ayah di pagi ketujuh menghilangkan seluruh rasa gugupku. Kita akan membuka kedai setengah hari dengan sepenuh hati.' },
              reply: {
                speaker: 'awen', name: 'Awen (Kamu)', emotion: 'neutral', side: 'left',
                shot: 'hero_rise', act: 'lunge', manpu: 'sparkle', cutInLabel: 'HARI PENENTUAN!!',
                letterbox: 'intense',
                text: 'Ayo maksimalkan sesi pagi 06:30–12:00, lalu jam 13:30 kita patahkan semua fitnah Bryan!'
              }
            },
            {
              label: '[Data] "Bu Ratna, saya siap mempertanggungjawabkan rasio HPP, Margin, dan Solvabilitas kami!"',
              effect: { data: 1, bond: ['ratna', 1] },
              journal: { title: 'Bab VII — Kesiapan Data Final', text: 'Bu Ratna mengangguk tipis menghargai kesiapan pembukuanku. Aku harus memeriksa Dashboard TAB sebelum pukul 12:00!' },
              reply: {
                speaker: 'ratna', name: 'Bu Ratna (Bank)', emotion: 'happy', side: 'right',
                shot: 'closeup_right', act: 'none', manpu: 'sparkle', letterbox: 'cinema',
                text: 'Sikap yang profesional, Saudara Awen. Saya tunggu laporan lengkap Anda pukul 13:30.'
              }
            }
          ]
        }
      ],
      actionLabel: 'Masuk Persiapan Terakhir Hari 7 ->'
    },
    day7_pre_duel: {
      episodeCode: 'EPISODE FINAL // KLIMAKS',
      chapterNum: 'KLIMAKS',
      chapterTitle: 'Duel Data di Meja Bank',
      epigraph: '"Kebenaran data adalah perisai terakhir seorang Business Analyst."',
      chapterTag: 'KLIMAKS HARI 7 • 13:30 — SIDANG BANK NUSANTARA',
      locationTitle: 'Sidang Evaluasi Kreditur — Bank Nusantara',
      scene: 'bank_office',
      timeOfDay: 'court',
      cinematicLetterbox: 'intense',
      castLeft: ['pakhok', 'awen'],
      castRight: ['ratna', 'bryan'],
      lines: [
        {
          speaker: 'ratna', name: 'Bu Ratna (Bank)', emotion: 'neutral', side: 'right', shake: true,
          keyCg: 'cg_day7_bank', shot: 'key_cg', letterbox: 'cg',
          transition: 'dip_to_black', beatPauseMs: 560,
          sfxEvent: 'gavel', impactWord: 'TOK!! TOK!!', cutInLabel: 'SIDANG DIMULAI!!',
          text: 'Pukul 13:30 tepat. Sidang evaluasi pelunasan utang Kedai Kopi Hok Seng dimulai! Saudara Bryan mengajukan klaim bahwa pembukuan kedai Anda merugi.'
        },
        {
          speaker: 'bryan', name: 'Bryan (Rival)', emotion: 'smug', side: 'right',
          shot: 'dutch_villain', act: 'smug_lean', manpu: 'menacing', letterbox: 'intense',
          transition: 'cross_dissolve', beatPauseMs: 420, sfxWord: 'HEH...',
          text: 'Heh, lihat saja Bu Ratna—dia pasti panik dan nggak hafal rasio HPP, Margin Kotor, maupun Solvabilitas Kas kedainya sendiri!'
        },
        {
          speaker: 'awen', name: 'Awen (Kamu)', emotion: 'angry', side: 'left', shake: true,
          shot: 'clash', act: 'lunge', manpu: 'sparkle', letterbox: 'intense',
          beatPauseMs: 360, impactWord: 'OBJECTION!!', cutInLabel: 'SKAKMAT DATA!!',
          text: 'Silakan tanya apapun, Bu Ratna! Semua pembukuan, nota, dan rasio finansial Kedai Hok Seng ada di ujung jariku!'
        }
      ],
      actionLabel: 'MULAI DUEL DATA MEJA BANK! ->'
    }
  };

  return scripts[day] || scripts[1];
}

// Camera Shot Presets (16:9 960x540 Cinema Framing!)
function getShotTargets(shot, isRightSpeaker, barH) {
  switch (shot) {
    case 'wide':
      return { zoom: 1.05, panX: 0, panY: 4, rot: 0, barH };
    case 'key_cg':
      return { zoom: 1.0, panX: 0, panY: 0, rot: 0, barH };
    case 'closeup_left':
      return { zoom: 1.28, panX: -72, panY: -8, rot: -0.01, barH };
    case 'closeup_right':
      return { zoom: 1.28, panX: 72, panY: -8, rot: 0.01, barH };
    case 'dutch_villain':
      return { zoom: 1.26, panX: 64, panY: -4, rot: 0.048, barH };
    case 'dutch_hero':
      return { zoom: 1.24, panX: -54, panY: -4, rot: -0.04, barH };
    case 'spotlight':
      return { zoom: 1.2, panX: isRightSpeaker ? 46 : -46, panY: -6, rot: 0, barH };
    case 'hero_rise':
      return { zoom: 1.26, panX: isRightSpeaker ? 50 : -50, panY: -10, rot: isRightSpeaker ? 0.018 : -0.018, barH };
    case 'clash':
      return { zoom: 1.22, panX: 0, panY: 0, rot: 0, barH };
    case 'two_shot':
    default:
      return { zoom: 1.11, panX: isRightSpeaker ? 34 : -34, panY: 6, rot: 0, barH };
  }
}

export function playCutscene(container, script, state, onComplete, onStateChanged = () => {}) {
  stopActiveCutscene();

  const STAGE_W = 960;
  const STAGE_H = 540;

  let lineQueue = script.lines.map((l) => ({ ...l }));
  let lineIdx = 0;
  let charIdx = 0;
  let typingAcc = 0;
  let punctPause = 0;
  let beatPauseRemaining = 0;
  let elapsed = 0;
  let shakeTime = 0;
  let currentScene = script.scene;
  let rafId = 0;
  let showingTitleCard = Boolean(script.chapterTitle);
  let titleCardTime = 0;
  let awaitingChoice = false;
  let autoMode = false;
  let autoWaitTimer = 0;
  let logOpen = false;
  const dialogueLog = [];

  let leftActor = script.castLeft?.[0] || 'awen';
  let rightActor = script.castRight?.[0] || null;
  let speakerSlide = 0;
  let lineTime = 0;
  let sceneTime = 0;
  let impactTimer = 0;
  let impactWord = '';
  let impactAccent = '#F5B841';
  let sfxCallout = null;
  let choiceFeedback = null;

  // Color-grading smooth transition state (e.g. morning -> sunset!)
  let moodFrom = script.timeOfDay || 'dawn';
  let moodTo = script.timeOfDay || 'dawn';
  let moodBlend = 1;
  let moodDuration = 1.6;

  // Scene Transition state (cut | cross_dissolve | dip_to_black | slash_wipe)
  let transitionState = null; // { type, elapsed, duration, swapped, pendingLine }
  let snapshotCanvas = null;
  if (typeof document !== 'undefined') {
    snapshotCanvas = document.createElement('canvas');
    snapshotCanvas.width = STAGE_W;
    snapshotCanvas.height = STAGE_H;
  }

  // Organic random blink timer (active on both portrait & stage cutout!)
  let blinkCooldown = 2.4 + Math.random() * 2.0;
  let blinkTimer = 0;
  let currentMouthOpen = 0;

  // Smooth Virtual Anime Camera State
  const initialBarH = resolveLetterboxHeight(lineQueue[0], script, currentScene);
  const cam = { zoom: 1.06, panX: 0, panY: 4, rot: 0, barH: initialBarH };
  let camTarget = { zoom: 1.06, panX: 0, panY: 4, rot: 0, barH: initialBarH };
  let cutInState = null;

  container.innerHTML = `
    <div class="cutscene-shell">
      <div class="cutscene-topbar">
        <div class="cutscene-topbar-left">
          <span class="pixel-badge gold">${script.chapterTag}</span>
          <span class="cutscene-loc">${script.locationTitle}</span>
        </div>
        <div class="cutscene-controls">
          <button id="btn-cutscene-auto" class="vn-ctrl-btn" title="Mode Auto-Lanjut (Tombol A)">AUTO</button>
          <button id="btn-cutscene-log" class="vn-ctrl-btn" title="Riwayat Dialog (Tombol L)">LOG</button>
          <button id="btn-cutscene-skip" class="vn-ctrl-btn vn-ctrl-skip" title="Lewati Adegan (Tombol Esc)">LEWATI</button>
        </div>
      </div>

      <div class="cutscene-stage-wrap">
        <canvas id="cutscene-canvas" width="${STAGE_W}" height="${STAGE_H}"></canvas>

        <!-- Anime Episode Eyecatch Title Card -->
        <div id="chapter-card-overlay" class="chapter-card-overlay ${showingTitleCard ? '' : 'hidden'}">
          <div class="chapter-ep-code">${script.episodeCode || script.chapterNum || ''}</div>
          <div class="chapter-eyecatch-line"></div>
          <h2 class="chapter-title">"${script.chapterTitle || ''}"</h2>
          <p class="chapter-epigraph">${script.epigraph || ''}</p>
          <span class="chapter-hint">Klik atau tekan SPASI untuk mulai...</span>
        </div>

        <!-- Parchment Dialogue Backlog Drawer -->
        <div id="cutscene-log-drawer" class="cutscene-log-drawer hidden">
          <div class="cutscene-log-head">
            <span>RIWAYAT DIALOG — ${script.chapterNum || 'ADEGAN'}</span>
            <button id="btn-cutscene-log-close" class="vn-ctrl-btn">TUTUP [ESC]</button>
          </div>
          <div id="cutscene-log-body" class="cutscene-log-body"></div>
        </div>

        <!-- Warm Stardew × ASFTU Pixel-Art Visual Novel Dialogue Box -->
        <div class="rpg-dialogue-box ${showingTitleCard ? 'hidden' : ''}" id="rpg-box">
          <div class="rpg-portrait-frame">
            <canvas id="rpg-portrait" width="128" height="128"></canvas>
            <div id="rpg-nameplate" class="rpg-nameplate">Awen</div>
          </div>
          <div class="rpg-text-col">
            <div id="rpg-text" class="rpg-text"></div>
            <div id="rpg-choices" class="rpg-choices hidden"></div>
            <div class="rpg-prompt-row" id="rpg-prompt-row">
              <div class="rpg-meta-left">
                <span id="rpg-step-indicator" class="rpg-step-ind">1 / ${lineQueue.length}</span>
                <span id="rpg-mode-pill" class="rpg-mode-pill hidden">AUTO AKTIF</span>
              </div>
              <span id="rpg-next-hint" class="rpg-next-hint">Klik / Tekan SPASI ▼</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const stageCanvas = container.querySelector('#cutscene-canvas');
  const ctx = stageCanvas.getContext('2d');
  const portCanvas = container.querySelector('#rpg-portrait');
  const nameEl = container.querySelector('#rpg-nameplate');
  const textEl = container.querySelector('#rpg-text');
  const choicesEl = container.querySelector('#rpg-choices');
  const promptRowEl = container.querySelector('#rpg-prompt-row');
  const stepEl = container.querySelector('#rpg-step-indicator');
  const hintEl = container.querySelector('#rpg-next-hint');
  const modePillEl = container.querySelector('#rpg-mode-pill');
  const cardOverlay = container.querySelector('#chapter-card-overlay');
  const rpgBox = container.querySelector('#rpg-box');
  const autoBtn = container.querySelector('#btn-cutscene-auto');
  const logBtn = container.querySelector('#btn-cutscene-log');
  const logDrawer = container.querySelector('#cutscene-log-drawer');
  const logBody = container.querySelector('#cutscene-log-body');
  const logCloseBtn = container.querySelector('#btn-cutscene-log-close');

  function pushLogEntry(speakerName, text, isChoice = false) {
    if (!text) return;
    const prev = dialogueLog[dialogueLog.length - 1];
    if (prev && prev.speaker === speakerName && prev.text === text) return;
    dialogueLog.push({ speaker: speakerName, text, isChoice });
  }

  function renderLogDrawer() {
    if (!logBody) return;
    if (dialogueLog.length === 0) {
      logBody.innerHTML = '<div class="cutscene-log-empty">Belum ada percakapan yang tercatat.</div>';
      return;
    }
    logBody.innerHTML = dialogueLog
      .map((entry) => `
        <div class="cutscene-log-item ${entry.isChoice ? 'is-choice' : ''}">
          <div class="cutscene-log-speaker">${escapeLogHtml(entry.speaker)}</div>
          <div class="cutscene-log-text">${escapeLogHtml(entry.text)}</div>
        </div>
      `)
      .join('');
    logBody.scrollTop = logBody.scrollHeight;
  }

  function setLogOpen(open) {
    logOpen = Boolean(open);
    if (logOpen) {
      renderLogDrawer();
      logDrawer.classList.remove('hidden');
      logBtn.classList.add('active');
    } else {
      logDrawer.classList.add('hidden');
      logBtn.classList.remove('active');
    }
  }

  function setAutoMode(enabled) {
    autoMode = Boolean(enabled);
    autoWaitTimer = 0;
    autoBtn.classList.toggle('active', autoMode);
    if (modePillEl) modePillEl.classList.toggle('hidden', !autoMode);
  }

  function captureStageSnapshot() {
    if (!snapshotCanvas || !stageCanvas) return;
    const sctx = snapshotCanvas.getContext('2d');
    if (!sctx) return;
    sctx.clearRect(0, 0, STAGE_W, STAGE_H);
    sctx.drawImage(stageCanvas, 0, 0, STAGE_W, STAGE_H);
  }

  function deriveMoodForLine(line, sceneId) {
    if (line?.mood) return line.mood;
    if (sceneId === 'kopitiam_rain') return 'rain';
    if (sceneId === 'pantry_night') return 'night';
    if (sceneId === 'bank_office') return 'court';
    if (script.timeOfDay === 'hot') return 'hot';
    if (script.timeOfDay === 'morning' && sceneId === script.scene) return 'morning';
    if (sceneId === 'street_front') return 'sunset';
    return 'dawn';
  }

  function startTransitionForLine(line, isFirstLine = false) {
    const trType = line.transition || (line.sceneSwitch && line.sceneSwitch !== currentScene ? 'cross_dissolve' : 'cut');
    if (isFirstLine && trType === 'dip_to_black') {
      applyLineEffects(line);
      transitionState = { type: 'dip_to_black', elapsed: 0.28, duration: 0.62, swapped: true, pendingLine: null };
      sfx.cutsceneTransition('dip_to_black');
      return;
    }
    if (trType === 'cut' || isFirstLine) {
      applyLineEffects(line);
      return;
    }
    captureStageSnapshot();
    sfx.cutsceneTransition(trType);
    if (trType === 'dip_to_black') {
      transitionState = { type: 'dip_to_black', elapsed: 0, duration: 0.56, swapped: false, pendingLine: line };
    } else {
      applyLineEffects(line);
      transitionState = {
        type: trType,
        elapsed: 0,
        duration: trType === 'slash_wipe' ? 0.34 : 0.44,
        swapped: true,
        pendingLine: null
      };
    }
  }

  function dismissTitleCard() {
    if (!showingTitleCard) return;
    showingTitleCard = false;
    cardOverlay.classList.add('hidden');
    rpgBox.classList.remove('hidden');
    startTransitionForLine(lineQueue[0], true);
  }

  function applyLineEffects(line) {
    awaitingChoice = false;
    autoWaitTimer = 0;
    choicesEl.classList.add('hidden');
    choicesEl.innerHTML = '';
    promptRowEl.classList.remove('hidden');
    lineTime = 0;
    punctPause = 0;
    currentMouthOpen = 0;
    textEl.textContent = '';

    if (line.sceneSwitch && line.sceneSwitch !== currentScene) {
      currentScene = line.sceneSwitch;
      sceneTime = 0;
    }

    // Color-grading transition (supports explicit moodFrom -> mood or smooth shift from previous mood)
    const nextMood = deriveMoodForLine(line, currentScene);
    if (line.moodFrom) {
      moodFrom = line.moodFrom;
      moodTo = nextMood;
      moodBlend = 0;
      moodDuration = Number(line.moodDurationSec) || 2.0;
    } else if (nextMood !== moodTo) {
      moodFrom = moodTo;
      moodTo = nextMood;
      moodBlend = 0;
      moodDuration = Number(line.moodDurationSec) || 1.2;
    }

    const isRight = line.side === 'right';
    if (isRight) {
      rightActor = line.speaker;
    } else {
      leftActor = line.speaker;
    }
    speakerSlide = 1.0;

    // Dramatic Beat Pause (300-800ms) before important dialogue begins!
    const rawBeat = Number(line.beatPauseMs) || 0;
    beatPauseRemaining = rawBeat > 0 ? Math.max(0.28, Math.min(0.85, rawBeat / 1000)) : 0;
    if (beatPauseRemaining > 0 && !line.impactWord && !line.sfxEvent) {
      sfx.beatPauseSting(line.emotion === 'happy' || line.emotion === 'sad' ? 'warm' : 'dramatic');
    }

    // Key CG presentation cue + atmospheric chime
    rpgBox.classList.toggle('cg-mode', Boolean(line.keyCg));
    if (line.keyCg) {
      sfx.cgReveal();
    }

    // Set storyboard camera target & smooth letterbox height
    const shot = line.keyCg ? 'key_cg' : (line.shot || 'two_shot');
    const targetBarH = resolveLetterboxHeight(line, script, currentScene);
    camTarget = getShotTargets(shot, isRight, targetBarH);

    // Dynamic Anime Cutscene Soundtrack switching per scene & beat mood
    if (currentScene === 'bank_office') {
      sfx.playTrack('cutscene_court');
    } else if (
      ['bryan', 'jukir', 'ormas', 'mafia'].includes(line.speaker) ||
      shot === 'dutch_villain' ||
      shot === 'clash' ||
      currentScene === 'pantry_night'
    ) {
      sfx.playTrack('cutscene_tension');
    } else {
      sfx.playTrack('cutscene_warm');
    }

    // Courtroom gavel or 2-frame warm monochrome impact flash
    if (line.sfxEvent === 'gavel') {
      sfx.gavelSlam();
    }
    if (line.impactWord) {
      impactTimer = 0.14;
      impactWord = line.impactWord;
      impactAccent = ['bryan', 'ormas', 'jukir', 'mafia'].includes(line.speaker) ? '#D94E8A' : '#F5B841';
      shakeTime = 0.34;
      if (line.sfxEvent !== 'gavel') sfx.impactHit();
    } else if (line.shake || normalizeEmotion(line.emotion) === 'angry') {
      shakeTime = 0.24;
    }

    if (line.sfxWord) {
      sfxCallout = {
        text: line.sfxWord,
        elapsed: 0,
        duration: 1.25,
        color: ['bryan', 'ormas', 'jukir', 'mafia'].includes(line.speaker) ? '#D94E8A' : '#FAD4A6',
        x: isRight ? 300 : 660,
        y: 138,
        rot: isRight ? 0.11 : -0.11
      };
    }

    if (line.cutInLabel) {
      sfx.animeCutIn();
      const isHero = ['awen', 'pakhok', 'kaksiti', 'engkong', 'ratna'].includes(line.speaker);
      cutInState = {
        elapsed: 0,
        duration: 0.9,
        portraitKey: line.speaker,
        label: line.cutInLabel,
        accent: isHero ? '#F5B841' : '#D94E8A',
        tint: normalizeEmotion(line.emotion) === 'angry' ? 'rgba(201, 59, 59, 0.2)' : null,
        glint: ['awen', 'ratna', 'engkong', 'pakhok'].includes(line.speaker),
        fromRight: isRight
      };
    } else if (normalizeEmotion(line.emotion) === 'shock' && line.act === 'recoil') {
      sfx.animeShock();
    }

    pushLogEntry(line.name, line.text, false);
    nameEl.textContent = line.name;
    stepEl.textContent = `${lineIdx + 1} / ${lineQueue.length}`;
    hintEl.textContent = lineIdx === lineQueue.length - 1 && !line.choices ? script.actionLabel : 'Klik / Tekan SPASI ▼';
  }

  function showChoicesForLine(line) {
    if (!line.choices || awaitingChoice) return;
    awaitingChoice = true;
    autoWaitTimer = 0;
    promptRowEl.classList.add('hidden');
    choicesEl.classList.remove('hidden');
    choicesEl.innerHTML = `
      <div class="rpg-choice-banner">
        <span>⚡ WAJIB PILIH 1 JAWABAN</span>
        <span>KLIK 1 OPSI</span>
      </div>
      ${line.choices
        .map((ch, idx) => {
          const effChips = [];
          if (ch.effect?.percaya) effChips.push(`<span class="rpg-choice-chip">Percaya +${ch.effect.percaya}</span>`);
          if (ch.effect?.data) effChips.push(`<span class="rpg-choice-chip data">Data +${ch.effect.data}</span>`);
          if (ch.effect?.bond) effChips.push(`<span class="rpg-choice-chip">Ikatan +1</span>`);
          return `
            <button class="rpg-choice-btn" data-cidx="${idx}">
              <span class="rpg-choice-main">
                <span class="rpg-choice-num">${idx + 1}</span>
                <span>${ch.label}</span>
              </span>
              <span class="rpg-choice-side">
                ${effChips.join('')}
                <span class="rpg-choice-cta">PILIH →</span>
              </span>
            </button>`;
        })
        .join('')}
    `;

    choicesEl.querySelectorAll('.rpg-choice-btn').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const ch = line.choices[Number(btn.dataset.cidx)];
        sfx.serve();
        pushLogEntry('Pilihan Awen', ch.label, true);
        const tags = [];
        if (state && ch.effect) {
          if (ch.effect.percaya) {
            state.percaya += ch.effect.percaya;
            tags.push(`+${ch.effect.percaya} PERCAYA`);
          }
          if (ch.effect.data) {
            state.data += ch.effect.data;
            tags.push(`+${ch.effect.data} DATA`);
          }
          if (ch.effect.bond) {
            adjustBond(state, ch.effect.bond[0], ch.effect.bond[1]);
            tags.push('IKATAN +1');
          }
        }
        if (tags.length > 0) {
          choiceFeedback = { text: tags.join('  •  '), elapsed: 0, duration: 1.7 };
        }
        if (state && ch.journal) {
          addJournalEntry(state, ch.journal.title, ch.journal.text);
        }
        onStateChanged();

        if (ch.reply) {
          lineQueue.splice(lineIdx + 1, 0, ch.reply);
        }
        line.choices = null;
        awaitingChoice = false;
        lineIdx++;
        charIdx = 0;
        textEl.textContent = '';
        if (lineIdx < lineQueue.length) {
          startTransitionForLine(lineQueue[lineIdx], false);
        } else {
          finishCutscene();
        }
      };
    });
  }

  if (!showingTitleCard) {
    startTransitionForLine(lineQueue[0], true);
  }

  function advance() {
    if (logOpen) {
      setLogOpen(false);
      return;
    }
    if (showingTitleCard) {
      sfx.click();
      dismissTitleCard();
      return;
    }
    if (awaitingChoice) {
      if (choicesEl && choicesEl.classList) {
        choicesEl.classList.remove('decision-pulse');
        void choicesEl.offsetWidth;
        choicesEl.classList.add('decision-pulse');
      }
      sfx.click();
      return;
    }

    // If mid dip-to-black waiting to swap, snap cleanly to the new line
    if (transitionState && !transitionState.swapped && transitionState.pendingLine) {
      const pending = transitionState.pendingLine;
      transitionState.swapped = true;
      transitionState.pendingLine = null;
      transitionState = null;
      applyLineEffects(pending);
      return;
    }

    // Clicking during a beat pause releases the pause immediately so controls always feel responsive!
    if (beatPauseRemaining > 0) {
      beatPauseRemaining = 0;
      return;
    }

    const line = lineQueue[lineIdx];
    if (charIdx < line.text.length) {
      charIdx = line.text.length;
      textEl.textContent = line.text;
      currentMouthOpen = 0;
      sfx.click();
      if (line.choices) showChoicesForLine(line);
      return;
    }
    if (line.choices) {
      showChoicesForLine(line);
      return;
    }
    if (lineIdx < lineQueue.length - 1) {
      lineIdx++;
      charIdx = 0;
      textEl.textContent = '';
      sfx.click();
      startTransitionForLine(lineQueue[lineIdx], false);
    } else {
      sfx.serve();
      finishCutscene();
    }
  }

  function finishCutscene() {
    stopActiveCutscene();
    onComplete();
  }

  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (logOpen) {
        sfx.click();
        setLogOpen(false);
      } else {
        sfx.click();
        finishCutscene();
      }
      return;
    }
    if (e.key === 'l' || e.key === 'L') {
      if (!showingTitleCard) {
        e.preventDefault();
        sfx.click();
        setLogOpen(!logOpen);
      }
      return;
    }
    if (e.key === 'a' || e.key === 'A') {
      if (!showingTitleCard && !logOpen) {
        e.preventDefault();
        sfx.click();
        setAutoMode(!autoMode);
      }
      return;
    }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      advance();
    }
  };
  window.addEventListener('keydown', onKey);
  cardOverlay.onclick = advance;
  rpgBox.onclick = advance;
  stageCanvas.onclick = advance;
  autoBtn.onclick = (e) => {
    e.stopPropagation();
    sfx.click();
    setAutoMode(!autoMode);
  };
  logBtn.onclick = (e) => {
    e.stopPropagation();
    sfx.click();
    setLogOpen(!logOpen);
  };
  logCloseBtn.onclick = (e) => {
    e.stopPropagation();
    sfx.click();
    setLogOpen(false);
  };
  container.querySelector('#btn-cutscene-skip').onclick = (e) => {
    e.stopPropagation();
    sfx.click();
    finishCutscene();
  };

  let lastTs = 0;

  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.max(0.001, Math.min(0.05, (ts - lastTs) / 1000));
    lastTs = ts;
    elapsed += dt;
    sceneTime += dt;
    lineTime += dt;

    // Smooth camera & letterbox slide-in/out interpolation
    const camLerp = Math.min(1, dt * 4.8);
    cam.zoom += (camTarget.zoom - cam.zoom) * camLerp;
    cam.panX += (camTarget.panX - cam.panX) * camLerp;
    cam.panY += (camTarget.panY - cam.panY) * camLerp;
    cam.rot += (camTarget.rot - cam.rot) * camLerp;
    cam.barH += (camTarget.barH - cam.barH) * Math.min(1, dt * 4.2);

    // Smooth color-grading interpolation (e.g. morning -> sunset!)
    if (moodBlend < 1) {
      moodBlend = Math.min(1, moodBlend + dt / Math.max(0.25, moodDuration));
    }

    // Scene transition update (swap scene cleanly at dip-to-black midpoint!)
    if (transitionState) {
      transitionState.elapsed += dt;
      const tp = transitionState.elapsed / transitionState.duration;
      if (transitionState.type === 'dip_to_black' && !transitionState.swapped && tp >= 0.48) {
        transitionState.swapped = true;
        const pending = transitionState.pendingLine;
        transitionState.pendingLine = null;
        if (pending) applyLineEffects(pending);
      }
      if (tp >= 1) transitionState = null;
    }

    // Organic random blink timer (every 2.6 - 4.8s for 110ms)
    if (blinkTimer > 0) {
      blinkTimer = Math.max(0, blinkTimer - dt);
    } else {
      blinkCooldown -= dt;
      if (blinkCooldown <= 0) {
        blinkTimer = 0.11;
        blinkCooldown = 2.6 + Math.random() * 2.2;
      }
    }
    const isBlinking = blinkTimer > 0;

    if (speakerSlide > 0) speakerSlide = Math.max(0, speakerSlide - dt * 4.5);
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    if (impactTimer > 0) impactTimer = Math.max(0, impactTimer - dt);
    if (cutInState) {
      cutInState.elapsed += dt;
      if (cutInState.elapsed >= cutInState.duration) cutInState = null;
    }
    if (sfxCallout) {
      sfxCallout.elapsed += dt;
      if (sfxCallout.elapsed >= sfxCallout.duration) sfxCallout = null;
    }
    if (choiceFeedback) {
      choiceFeedback.elapsed += dt;
      if (choiceFeedback.elapsed >= choiceFeedback.duration) choiceFeedback = null;
    }

    if (showingTitleCard) {
      titleCardTime += dt;
      if (titleCardTime >= 2.8) dismissTitleCard();
    }

    const line = lineQueue[lineIdx] || lineQueue[0];
    const waitingTransitionSwap = Boolean(transitionState && !transitionState.swapped);

    // Beat pause countdown before typing starts
    if (!showingTitleCard && !logOpen && !waitingTransitionSwap && beatPauseRemaining > 0) {
      beatPauseRemaining = Math.max(0, beatPauseRemaining - dt);
    }

    const isTyping =
      !showingTitleCard &&
      !awaitingChoice &&
      !logOpen &&
      !waitingTransitionSwap &&
      beatPauseRemaining <= 0 &&
      charIdx < line.text.length;

    if (isTyping) {
      if (punctPause > 0) {
        punctPause = Math.max(0, punctPause - dt);
        currentMouthOpen = 0;
      } else {
        typingAcc += dt * 44;
        const nextIdx = Math.min(line.text.length, Math.floor(typingAcc) + charIdx);
        if (nextIdx > charIdx) {
          typingAcc -= nextIdx - charIdx;
          const prevChar = line.text[nextIdx - 1];
          charIdx = nextIdx;
          textEl.textContent = line.text.slice(0, charIdx);
          currentMouthOpen = getMouthOpenForChar(prevChar);

          // Natural ASFTU micro-pause on ellipsis or em-dash
          if (prevChar === '—' || (prevChar === '.' && line.text.slice(Math.max(0, charIdx - 3), charIdx) === '...')) {
            punctPause = 0.14;
          } else if (prevChar === ',' || prevChar === ';') {
            punctPause = 0.055;
          }

          if (currentMouthOpen > 0 && charIdx % 3 === 0) {
            const style = CHARACTER_STYLES[line.speaker] || CHARACTER_STYLES.awen;
            const vowelLift = currentMouthOpen === 2 ? 1.04 : 0.98;
            sfx.voiceBlip((style.voicePitch || 420) * vowelLift);
          }
          if (charIdx >= line.text.length) {
            currentMouthOpen = 0;
            if (line.choices) showChoicesForLine(line);
          }
        }
      }
    } else {
      currentMouthOpen = 0;
    }

    // Auto-advance mode (pauses on choices, log drawer, or title card)
    if (autoMode && !showingTitleCard && !awaitingChoice && !logOpen && !isTyping && beatPauseRemaining <= 0 && !waitingTransitionSwap) {
      autoWaitTimer += dt;
      const readDelay = Math.min(4.2, 1.35 + line.text.length * 0.026);
      if (autoWaitTimer >= readDelay) {
        autoWaitTimer = 0;
        advance();
      }
    }

    if (!showingTitleCard) {
      drawExpressivePortrait(portCanvas, line.speaker, line.emotion || 'neutral', isTyping, isBlinking, {
        t: elapsed,
        mouthOpen: currentMouthOpen
      });
    }

    const W = STAGE_W;
    const H = STAGE_H;
    const shot = showingTitleCard ? 'wide' : (line.keyCg ? 'key_cg' : (line.shot || 'two_shot'));
    const isRightSpeaker = line.side === 'right';

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 0. 2-FRAME WARM MONOCHROME IMPACT FLASH (#FFF5DC / #24140E)
    if (impactTimer > 0 && !showingTitleCard) {
      const impP = 1 - impactTimer / 0.14;
      drawCleanImpactFlash(ctx, W, H, isRightSpeaker ? W * 0.64 : W * 0.36, H * 0.46, impactWord, impactAccent, impP);
      drawCinemaVignette(ctx, W, H, Math.round(cam.barH));
      ctx.restore();
      rafId = requestAnimationFrame(loop);
      return;
    }

    // Subtle organic handheld camera sway (integer-snapped inside draw calls) + trauma shake
    const handX = Math.sin(elapsed * 0.8) * 3.0;
    const handY = Math.cos(elapsed * 0.6) * 2.0;
    if (shakeTime > 0) {
      const mag = (shakeTime / 0.34) * 8.0;
      ctx.translate(Math.round(Math.sin(elapsed * 78) * mag), Math.round(Math.cos(elapsed * 70) * mag * 0.6));
    }

    // 1. FULL-SCREEN KEY CG SLOT (or artistic composed fallback if custom CG file not yet added)
    if (!showingTitleCard && line.keyCg) {
      const cgProgress = Math.min(1, lineTime / 9.5);
      drawKeyCgFrame(ctx, W, H, line.keyCg, {
        progress: cgProgress,
        zoomStart: 1.0,
        zoomEnd: 1.06,
        panX: handX,
        panY: handY,
        mood: moodTo,
        t: elapsed
      });
    } else if (!showingTitleCard && shot === 'clash' && leftActor && rightActor) {
      // 2. DIAGONAL ANIME SPLIT-SCREEN CLASH SHOT
      const clashP = Math.min(1, lineTime * 1.15);
      drawDiagonalShowdown(ctx, W, H, leftActor, rightActor, clashP, elapsed, {
        leftAccent: '#2E7D63',
        rightAccent: '#D94E8A',
        rightShock: !isRightSpeaker && lineTime > 0.25
      });
      drawAnimeSpeedLines(
        ctx, W, H, W / 2, H / 2, elapsed,
        isRightSpeaker ? 'rgba(217, 78, 138, 0.24)' : 'rgba(245, 184, 65, 0.24)',
        32, 0.38
      );
      if (lineTime > 0.2) {
        drawAnamorphicGlint(
          ctx,
          isRightSpeaker ? W * 0.72 : W * 0.27,
          H * 0.32,
          0.55 + Math.sin(elapsed * 4.5) * 0.3,
          '#FFF1C9'
        );
      }
    } else {
      // 3. 3-LAYER PARALLAX BACKDROP + COLOR GRADING + ATMOSPHERE!
      const imgKey =
        currentScene === 'street_front'
          ? 'bg_street'
          : currentScene === 'bank_office'
            ? 'bg_bank'
            : 'bg_dawn';
      const mood = moodTo || deriveMoodForLine(line, currentScene);

      const liveZoom = cam.zoom + Math.min(0.045, lineTime * 0.011) + Math.sin(sceneTime * 0.32) * 0.01;
      drawCinemaBackdrop(ctx, W, H, imgKey, {
        sceneId: currentScene,
        zoom: liveZoom,
        panX: cam.panX + handX,
        panY: cam.panY + handY,
        rot: cam.rot,
        mood,
        moodFrom,
        moodBlend,
        t: elapsed
      });

      // Day 3 Storm Lightning Flash
      if (mood === 'rain' && Math.sin(elapsed * 1.7) > 0.968) {
        ctx.fillStyle = 'rgba(214, 232, 250, 0.22)';
        ctx.fillRect(0, 0, W, H);
      }

      // Dramatic atmosphere behind actors
      const focusX = isRightSpeaker ? W * 0.64 : W * 0.36;
      drawAnimeAtmosphereOverlay(ctx, W, H, shot, focusX, elapsed);

      if (!showingTitleCard && (shot === 'hero_rise' || normalizeEmotion(line.emotion) === 'angry')) {
        drawAnimeSpeedLines(
          ctx, W, H, focusX, H * 0.48, elapsed,
          normalizeEmotion(line.emotion) === 'angry' ? 'rgba(201, 59, 59, 0.2)' : 'rgba(245, 184, 65, 0.2)',
          28, 0.44
        );
      }

      // LAYER 2: EXPRESSIVE STUDIO ACTORS (Rule-of-Thirds Shot-Reverse-Shot + Breathing + Lip-Sync + Blink)
      if (!showingTitleCard) {
        const isLeftSpeaker = line.speaker === leftActor;
        const slideEase = easeOutCubic(speakerSlide);
        const isCloseUp =
          shot === 'closeup_left' ||
          shot === 'closeup_right' ||
          shot === 'dutch_villain' ||
          shot === 'dutch_hero' ||
          shot === 'spotlight' ||
          shot === 'hero_rise';

        const activePal = MOOD_PALETTES[mood] || MOOD_PALETTES.dawn;
        const sceneRim = line.speaker === 'bryan' ? 'rgba(217, 78, 138, 0.38)' : activePal.rimColor;

        const drawActorSlot = (actorId, isLeft) => {
          if (!actorId) return;
          const active = isLeft ? isLeftSpeaker : !isLeftSpeaker;

          let targetX;
          let targetH;
          let bottomY = H + 12;
          if (isCloseUp && active) {
            targetX = isLeft ? W * 0.35 : W * 0.65;
            targetH = shot === 'spotlight' ? H * 0.78 : H * 0.82;
          } else if (isCloseUp && !active) {
            targetX = isLeft ? W * 0.14 : W * 0.86;
            targetH = H * 0.66;
          } else if (shot === 'wide') {
            targetX = isLeft ? W * 0.27 : W * 0.73;
            targetH = H * 0.7;
          } else {
            targetX = isLeft ? W * 0.26 : W * 0.74;
            targetH = H * 0.75;
          }

          const x = Math.round(targetX - cam.panX * 0.22 + handX * 0.4 + (active ? (isLeft ? -slideEase * 48 : slideEase * 48) : 0));
          const emo = active ? (line.emotion || 'neutral') : 'neutral';
          const effectiveManpu = active
            ? (beatPauseRemaining > 0 && !line.manpu ? 'ellipsis' : (line.manpu || null))
            : null;

          ctx.save();
          if (cam.rot) {
            ctx.translate(W / 2, H / 2);
            ctx.rotate(cam.rot * 0.6);
            ctx.translate(-W / 2, -H / 2);
          }

          drawAnimatedStudioCutout(ctx, actorId, x, bottomY, {
            height: targetH,
            facing: 1,
            active,
            emotion: emo,
            typing: active && isTyping,
            blinking: active && isBlinking,
            mouthOpen: active ? currentMouthOpen : 0,
            slideAmt: active ? speakerSlide : 0,
            actType: active ? (line.act || 'none') : 'none',
            actTimer: active ? lineTime : 99,
            manpu: effectiveManpu,
            rimColor: active ? sceneRim : null,
            t: elapsed
          });

          if (active && (emo === 'determined' || emo === 'happy') && ['awen', 'pakhok', 'ratna', 'engkong'].includes(actorId)) {
            const gp = Math.max(0, Math.sin(elapsed * 3.4));
            if (gp > 0.55) {
              drawAnamorphicGlint(ctx, x + 8, bottomY - targetH * 0.68, (gp - 0.55) * 1.4, '#FFF1C9');
            }
          }
          ctx.restore();
        };

        if (isLeftSpeaker) {
          drawActorSlot(rightActor, false);
          drawActorSlot(leftActor, true);
        } else {
          drawActorSlot(leftActor, true);
          drawActorSlot(rightActor, false);
        }
      }

      // LAYER 3: FOREGROUND DEPTH PARALLAX (1.45x speed)
      drawForegroundParallax(ctx, W, H, currentScene, cam.panX + handX, elapsed);
    }

    // 4. CEL-SHADED ONOMATOPOEIA CALLOUT
    if (sfxCallout && !showingTitleCard) {
      drawMangaActionCallout(
        ctx,
        sfxCallout.x,
        sfxCallout.y,
        sfxCallout.text,
        sfxCallout.color,
        sfxCallout.rot,
        sfxCallout.elapsed / sfxCallout.duration
      );
    }

    // 5. STUDIO EYE-STRIP CUT-IN ON DRAMATIC BEATS
    if (cutInState && !showingTitleCard) {
      drawPersonaEyeCutIn(ctx, W, H, cutInState.elapsed / cutInState.duration, {
        portraitKey: cutInState.portraitKey,
        label: cutInState.label,
        accent: cutInState.accent,
        tint: cutInState.tint,
        glint: cutInState.glint,
        yRatio: 0.44,
        bandRatio: 0.32,
        fromRight: cutInState.fromRight
      });
    }

    // 6. FLOATING CHOICE STAT REWARD PILL (Warm Espresso & Brass — zero OS emojis!)
    if (choiceFeedback && !showingTitleCard) {
      const fp = choiceFeedback.elapsed / choiceFeedback.duration;
      const fa = fp < 0.15 ? fp / 0.15 : fp > 0.78 ? (1 - fp) / 0.22 : 1;
      const fy = Math.round(74 - fp * 22);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, fa));
      ctx.font = '800 13px "JetBrains Mono", monospace';
      const tw = Math.round(ctx.measureText(choiceFeedback.text).width + 32);
      ctx.fillStyle = 'rgba(42, 26, 20, 0.92)';
      ctx.strokeStyle = '#D9A441';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(Math.round(W / 2 - tw / 2), fy - 15, tw, 30, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F4E7CB';
      ctx.textAlign = 'center';
      ctx.fillText(choiceFeedback.text, Math.round(W / 2), fy + 4);
      ctx.restore();
    }

    // 7. CINEMA SCENE TRANSITIONS (Cross-Dissolve / Dip-to-Black / Slash Wipe)
    if (transitionState) {
      drawCinemaTransition(
        ctx,
        W,
        H,
        transitionState.type,
        transitionState.elapsed / transitionState.duration,
        snapshotCanvas,
        '#F5B841'
      );
    }

    // 8. WARM ESPRESSO LETTERBOX & LENS VIGNETTE
    drawCinemaVignette(ctx, W, H, Math.round(cam.barH));
    ctx.restore();

    rafId = requestAnimationFrame(loop);
  }

  activeCutsceneCleanup = () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKey);
  };

  rafId = requestAnimationFrame(loop);
}
