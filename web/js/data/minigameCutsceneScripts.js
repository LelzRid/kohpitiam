// KOHPITIAM — Declarative Post-Minigame Anime Storyboard Scripts (Gold Standard: Day 1 & Day 3 Win/Lose)
// Designed so remaining minigames can be added cleanly as pure storyboard objects without touching director code.
// Optional Key CG auto-slots: assets/art/cg/minigame_<id>_win.webp & minigame_<id>_lose.webp (via manifest.json)
// Optional multi-expression portraits: assets/art/portraits/<char>_<expression>.png

export const MINIGAME_CUTSCENE_SCRIPTS = {
  day1_banner: {
    win: {
      id: 'day1_banner',
      won: true,
      pattern: 'victory_hype',
      keyCgId: 'minigame_day1_banner_win',
      themeParticles: 'coffee_gold',
      openingImpact: {
        durationMs: 145,
        word: 'SLASH!!',
        accent: '#FAD4A6',
        sfx: 'victory_fanfare'
      },
      cutIn: {
        durationSec: 0.78,
        actor: 'awen',
        label: 'POTONG SABOTASE!',
        accent: '#52B788',
        rimColor: '#FFD88A'
      },
      beats: [
        {
          sceneId: 'street_front',
          bg: 'bg_street',
          mood: 'sunset',
          letterboxPx: 22,
          speedLines: 'rgba(255, 216, 138, 0.34)',
          transition: 'slash_wipe',
          callout: { text: 'PLAK!!', color: '#FFD166', x: 0.28, y: 0.32, rot: -0.14 },
          camera: { zoomStart: 1.2, zoomEnd: 1.32, panXStart: -36, panXEnd: 38, dutchAngle: -0.02 },
          actors: [
            { id: 'awen', x: 0.28, facing: 1, emotion: 'proud', actType: 'lunge', manpu: 'exclaim', active: false, rimColor: '#FFD88A' },
            { id: 'bryan', x: 0.68, facing: -1, emotion: 'shock', actType: 'recoil', manpu: 'shock_bolts', active: true, rimColor: '#FF85B3' }
          ],
          speaker: 'Bryan (Rival)',
          speakerId: 'bryan',
          speakerEmotion: 'shock',
          accent: '#FF85B3',
          beatPauseMs: 360,
          sfx: 'animeShock',
          text: 'T-TIDAK MUNGKIN!! Spanduk promo mahal milikku malah terbang membungkus mukaku sendiri?!'
        },
        {
          sceneId: 'street_front',
          bg: 'bg_street',
          mood: 'sunset',
          letterboxPx: 20,
          useKeyCg: true,
          celebration: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.04, zoomEnd: 1.13, panXStart: 16, panXEnd: -20, dutchAngle: 0 },
          actors: [
            { id: 'awen', x: 0.5, facing: 1, emotion: 'proud', actType: 'celebrate_hop', manpu: 'sparkle', active: true, rimColor: '#FFD88A' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'proud',
          accent: '#52B788',
          beatPauseMs: 440,
          sfx: 'animeTwinkle',
          text: 'Papan menu Kedai Hok Seng kembali bersih. Sekarang kita menangkan persaingan pagi ini lewat aroma kopi dan data!'
        }
      ]
    },

    lose: {
      id: 'day1_banner',
      won: false,
      pattern: 'defeat_despair',
      keyCgId: 'minigame_day1_banner_lose',
      themeParticles: 'rain_gloom',
      openingImpact: {
        durationMs: 135,
        word: 'GAWAT!!',
        accent: '#E85D5D',
        sfx: 'defeat_scratch',
        slowMoSec: 0.58
      },
      beats: [
        {
          sceneId: 'street_front',
          bg: 'bg_street',
          mood: 'rain',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.82,
          callout: { text: 'HEH...!!', color: '#FF85B3', x: 0.26, y: 0.34, rot: -0.12 },
          camera: { zoomStart: 1.26, zoomEnd: 1.08, panXStart: 28, panXEnd: -10, dutchAngle: 0.055 },
          actors: [
            { id: 'awen', x: 0.3, facing: 1, emotion: 'sweat', actType: 'despair_shiver', manpu: 'cloud_gloom', active: false, rimColor: '#8CB8DE' },
            { id: 'bryan', x: 0.66, facing: -1, emotion: 'smug', actType: 'smug_lean', manpu: 'menacing', active: true, rimColor: '#D94E8A' }
          ],
          speaker: 'Bryan (Rival)',
          speakerId: 'bryan',
          speakerEmotion: 'smug',
          accent: '#FF85B3',
          beatPauseMs: 420,
          sfx: 'dramatic',
          text: 'Heh, terlambat! Spanduk diskon 50% tetap berdiri megah — semua pelanggan pagi pasti belok ke kafeku!'
        },
        {
          sceneId: 'kopitiam_rain',
          bg: 'bg_street',
          mood: 'rain',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.9,
          useKeyCg: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.18, zoomEnd: 1.04, panXStart: -8, panXEnd: -28, dutchAngle: -0.025 },
          actors: [
            { id: 'awen', x: 0.5, facing: 1, emotion: 'despair', actType: 'despair_shiver', manpu: 'head_steam', active: true, rimColor: '#8CB8DE' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'despair',
          accent: '#93C5FD',
          beatPauseMs: 560,
          sfx: 'beatPauseSting',
          text: 'Ukh... kepala rasanya mau berasap. Pelanggan pagi turun, tapi belum selesai — kita balas lewat kualitas layanan di dalam kedai!'
        }
      ]
    }
  },

  day2_jukir: {
    win: {
      id: 'day2_jukir',
      won: true,
      pattern: 'victory_hype',
      keyCgId: 'minigame_day2_jukir_win',
      themeParticles: 'comedy_petals',
      openingImpact: {
        durationMs: 140,
        word: 'KAPOK!!',
        accent: '#FFD166',
        sfx: 'victory_fanfare'
      },
      cutIn: {
        durationSec: 0.78,
        actor: 'kaksiti',
        label: 'WARGA BERSATU!!',
        accent: '#FFD166',
        rimColor: '#FFD88A'
      },
      beats: [
        {
          sceneId: 'street_front',
          bg: 'bg_street',
          mood: 'sunset',
          letterboxPx: 22,
          speedLines: 'rgba(255, 209, 102, 0.36)',
          transition: 'slash_wipe',
          callout: { text: 'PLAK!!', color: '#FFD166', x: 0.3, y: 0.3, rot: -0.14 },
          camera: { zoomStart: 1.2, zoomEnd: 1.33, panXStart: -40, panXEnd: 36, dutchAngle: -0.02 },
          actors: [
            { id: 'kaksiti', x: 0.24, facing: 1, emotion: 'angry', actType: 'lunge', manpu: 'anger_vein', active: false, rimColor: '#FFD166' },
            { id: 'ojol', x: 0.42, facing: 1, emotion: 'proud', actType: 'lunge', manpu: 'exclaim', active: false, rimColor: '#52B788' },
            { id: 'jukir', x: 0.72, facing: -1, emotion: 'shock', actType: 'recoil', manpu: 'shock_bolts', active: true, rimColor: '#FF8585' }
          ],
          speaker: 'Oknum Jukir',
          speakerId: 'jukir',
          speakerEmotion: 'shock',
          accent: '#FF8585',
          beatPauseMs: 360,
          sfx: 'animeShock',
          text: 'ADUH AMPUN BU SITI!! AMPUN BANG OJOL!! Saya kapok tidak berani tarik parkir liar di depan Hok Seng lagi!!'
        },
        {
          sceneId: 'street_front',
          bg: 'bg_street',
          mood: 'sunset',
          letterboxPx: 20,
          useKeyCg: true,
          celebration: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.04, zoomEnd: 1.13, panXStart: 18, panXEnd: -18, dutchAngle: 0 },
          actors: [
            { id: 'engkong', x: 0.36, facing: 1, emotion: 'happy', actType: 'celebrate_hop', manpu: 'sparkle', active: false, rimColor: '#FFD88A' },
            { id: 'awen', x: 0.62, facing: -1, emotion: 'proud', actType: 'celebrate_hop', manpu: 'sparkle', active: true, rimColor: '#FFD88A' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'proud',
          accent: '#52B788',
          beatPauseMs: 440,
          sfx: 'animeTwinkle',
          text: 'Parkir depan Kedai Hok Seng 100% gratis dan aman! Tanpa Biaya Siluman pungli, kenyamanan pelanggan pagi langsung melejit!'
        }
      ]
    },

    lose: {
      id: 'day2_jukir',
      won: false,
      pattern: 'defeat_despair',
      keyCgId: 'minigame_day2_jukir_lose',
      themeParticles: 'rain_gloom',
      openingImpact: {
        durationMs: 135,
        word: 'PRIIIT!!',
        accent: '#F97316',
        sfx: 'defeat_scratch',
        slowMoSec: 0.56
      },
      beats: [
        {
          sceneId: 'street_front',
          bg: 'bg_street',
          mood: 'rain',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.84,
          callout: { text: 'PRIIIT!!', color: '#F97316', x: 0.26, y: 0.32, rot: -0.12 },
          camera: { zoomStart: 1.25, zoomEnd: 1.07, panXStart: 26, panXEnd: -12, dutchAngle: 0.055 },
          actors: [
            { id: 'kaksiti', x: 0.3, facing: 1, emotion: 'sweat', actType: 'despair_shiver', manpu: 'sweatdrop', active: false, rimColor: '#8CB8DE' },
            { id: 'jukir', x: 0.66, facing: -1, emotion: 'smug', actType: 'smug_lean', manpu: 'menacing', active: true, rimColor: '#F97316' }
          ],
          speaker: 'Oknum Jukir',
          speakerId: 'jukir',
          speakerEmotion: 'smug',
          accent: '#F97316',
          beatPauseMs: 420,
          sfx: 'dramatic',
          text: 'Heh, parkir depan sini tetap wajib setor! Jangan harap pelangganmu bisa berhenti tenang tanpa peluitku!'
        },
        {
          sceneId: 'kopitiam_rain',
          bg: 'bg_street',
          mood: 'rain',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.9,
          useKeyCg: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.18, zoomEnd: 1.04, panXStart: -10, panXEnd: -26, dutchAngle: -0.025 },
          actors: [
            { id: 'kaksiti', x: 0.36, facing: 1, emotion: 'despair', actType: 'despair_shiver', manpu: 'cloud_gloom', active: false, rimColor: '#8CB8DE' },
            { id: 'awen', x: 0.62, facing: -1, emotion: 'despair', actType: 'despair_shiver', manpu: 'head_steam', active: true, rimColor: '#8CB8DE' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'despair',
          accent: '#93C5FD',
          beatPauseMs: 520,
          sfx: 'beatPauseSting',
          text: 'Aduh... sebagian omzet hari ini tergerus setoran liar dan pelanggan agak kesal. Kita harus kejar lewat kecepatan seduh di dalam!'
        }
      ]
    }
  },

  day4_traffic: {
    win: {
      id: 'day4_traffic',
      won: true,
      pattern: 'victory_hype',
      keyCgId: 'minigame_day4_traffic_win',
      themeParticles: 'coffee_gold',
      openingImpact: {
        durationMs: 145,
        word: 'SKRRRT!!',
        accent: '#52B788',
        sfx: 'victory_fanfare'
      },
      cutIn: {
        durationSec: 0.78,
        actor: 'ojol',
        label: 'ON-TIME 100%!',
        accent: '#52B788',
        rimColor: '#FAD4A6'
      },
      beats: [
        {
          sceneId: 'street_front',
          bg: 'bg_street',
          mood: 'dawn',
          letterboxPx: 22,
          speedLines: 'rgba(82, 183, 136, 0.34)',
          transition: 'slash_wipe',
          callout: { text: 'WUUUSH!!', color: '#8BF5CB', x: 0.28, y: 0.3, rot: -0.1 },
          camera: { zoomStart: 1.18, zoomEnd: 1.3, panXStart: -44, panXEnd: 34, dutchAngle: -0.02 },
          actors: [
            { id: 'ojol', x: 0.34, facing: 1, emotion: 'proud', actType: 'lunge', manpu: 'exclaim', active: true, rimColor: '#8BF5CB' },
            { id: 'awen', x: 0.66, facing: -1, emotion: 'happy', actType: 'hop', manpu: 'sparkle', active: false, rimColor: '#FAD4A6' }
          ],
          speaker: 'Sopir Logistik',
          speakerId: 'ojol',
          speakerEmotion: 'proud',
          accent: '#52B788',
          beatPauseMs: 360,
          sfx: 'mgWhoosh',
          text: 'Gila akuratnya rute gang tikus dari Mas Awen! Pikap nge-drift mulus lewatin barikade macet sampai ayam tetangga ikut loncat!'
        },
        {
          sceneId: 'street_front',
          bg: 'bg_street',
          mood: 'sunset',
          letterboxPx: 20,
          useKeyCg: true,
          celebration: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.04, zoomEnd: 1.13, panXStart: 16, panXEnd: -20, dutchAngle: 0 },
          actors: [
            { id: 'ojol', x: 0.36, facing: 1, emotion: 'happy', actType: 'celebrate_hop', manpu: 'sparkle', active: false, rimColor: '#FFD88A' },
            { id: 'awen', x: 0.62, facing: -1, emotion: 'proud', actType: 'celebrate_hop', manpu: 'sparkle', active: true, rimColor: '#FFD88A' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'proud',
          accent: '#52B788',
          beatPauseMs: 440,
          sfx: 'animeTwinkle',
          text: 'Semua peti susu, es kristal, roti, dan telur tiba 100% segar tepat sebelum buka. Rantai pasok aman — kedai siap tempur penuh!'
        }
      ]
    },

    lose: {
      id: 'day4_traffic',
      won: false,
      pattern: 'defeat_despair',
      keyCgId: 'minigame_day4_traffic_lose',
      themeParticles: 'rain_gloom',
      openingImpact: {
        durationMs: 140,
        word: 'MACET!!',
        accent: '#F59E0B',
        sfx: 'defeat_scratch',
        slowMoSec: 0.58
      },
      beats: [
        {
          sceneId: 'kopitiam_rain',
          bg: 'bg_street',
          mood: 'night',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.85,
          callout: { text: 'TIIT!!', color: '#F59E0B', x: 0.28, y: 0.34, rot: 0.1 },
          camera: { zoomStart: 1.25, zoomEnd: 1.06, panXStart: 28, panXEnd: -12, dutchAngle: -0.052 },
          actors: [
            { id: 'ojol', x: 0.34, facing: 1, emotion: 'despair', actType: 'despair_shiver', manpu: 'sweatdrop', active: true, rimColor: '#8CB8DE' },
            { id: 'bryan', x: 0.68, facing: -1, emotion: 'smug', actType: 'smug_lean', manpu: 'menacing', active: false, rimColor: '#D94E8A' }
          ],
          speaker: 'Sopir Logistik',
          speakerId: 'ojol',
          speakerEmotion: 'despair',
          accent: '#F59E0B',
          beatPauseMs: 440,
          sfx: 'dramatic',
          text: 'Maaf banget Mas Awen, jalur protokol macet total... sebagian es batu keburu mencair dan stok susu rusak di dalam peti!'
        },
        {
          sceneId: 'kopitiam_rain',
          bg: 'bg_street',
          mood: 'rain',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.92,
          useKeyCg: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.18, zoomEnd: 1.03, panXStart: -12, panXEnd: -28, dutchAngle: 0.024 },
          actors: [
            { id: 'ojol', x: 0.36, facing: 1, emotion: 'sweat', actType: 'despair_shiver', manpu: 'cloud_gloom', active: false, rimColor: '#8CB8DE' },
            { id: 'awen', x: 0.62, facing: -1, emotion: 'despair', actType: 'despair_shiver', manpu: 'head_steam', active: true, rimColor: '#8CB8DE' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'despair',
          accent: '#93C5FD',
          beatPauseMs: 540,
          sfx: 'beatPauseSting',
          text: 'Es Kopi dan Telur terpaksa terkunci di sesi pagi... tapi jangan panik! Kita optimalkan menu hangat dan atur ulang stok di Fase Prep!'
        }
      ]
    }
  },

  day3_ormas: {
    win: {
      id: 'day3_ormas',
      won: true,
      pattern: 'victory_hype',
      keyCgId: 'minigame_day3_ormas_win',
      themeParticles: 'receipt_notes',
      openingImpact: {
        durationMs: 155,
        word: 'AMBRUK!!',
        accent: '#FFD166',
        sfx: 'victory_fanfare'
      },
      cutIn: {
        durationSec: 0.82,
        actor: 'awen',
        label: 'PASAL SKAKMAT!!',
        accent: '#FFD166',
        rimColor: '#FFD88A'
      },
      beats: [
        {
          sceneId: 'street_front',
          bg: 'bg_street',
          mood: 'sunset',
          letterboxPx: 22,
          speedLines: 'rgba(255, 166, 77, 0.36)',
          transition: 'slash_wipe',
          callout: { text: 'KRAAAK!!', color: '#FB923C', x: 0.26, y: 0.3, rot: -0.14 },
          camera: { zoomStart: 1.22, zoomEnd: 1.35, panXStart: -30, panXEnd: 42, dutchAngle: -0.025 },
          actors: [
            { id: 'kaksiti', x: 0.25, facing: 1, emotion: 'angry', actType: 'lunge', manpu: 'anger_vein', active: false, rimColor: '#FFD166' },
            { id: 'ormas', x: 0.67, facing: -1, emotion: 'shock', actType: 'recoil', manpu: 'shock_bolts', active: true, rimColor: '#FB923C' }
          ],
          speaker: 'Oknum Ormas',
          speakerId: 'ormas',
          speakerEmotion: 'shock',
          accent: '#FB923C',
          beatPauseMs: 380,
          sfx: 'animeShock',
          text: 'AMPUN WARGA!! Semua kwitansi TPS, NIB, sampai Perda lengkap banget?! Kami kibarin bendera putih dan bubar sekarang juga!!'
        },
        {
          sceneId: 'street_front',
          bg: 'bg_street',
          mood: 'sunset',
          letterboxPx: 20,
          useKeyCg: true,
          celebration: true,
          overrideParticles: 'comedy_petals',
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.05, zoomEnd: 1.14, panXStart: 22, panXEnd: -16, dutchAngle: 0 },
          actors: [
            { id: 'pakhok', x: 0.36, facing: 1, emotion: 'happy', actType: 'celebrate_hop', manpu: 'sparkle', active: true, rimColor: '#FFD88A' },
            { id: 'awen', x: 0.64, facing: -1, emotion: 'proud', actType: 'celebrate_hop', manpu: 'sparkle', active: true, rimColor: '#FFD88A' }
          ],
          speaker: 'Pak Hok',
          speakerId: 'pakhok',
          speakerEmotion: 'happy',
          accent: '#FFD166',
          beatPauseMs: 480,
          sfx: 'animeTwinkle',
          text: 'Luar biasa, Wen! Pembukuan yang rapi dan kepercayaan warga Pecinan membuat premanisme tak lagi berkutik di depan kedai kita!'
        }
      ]
    },

    lose: {
      id: 'day3_ormas',
      won: false,
      pattern: 'defeat_despair',
      keyCgId: 'minigame_day3_ormas_lose',
      themeParticles: 'rain_gloom',
      openingImpact: {
        durationMs: 140,
        word: 'PALAK!!',
        accent: '#F97316',
        sfx: 'defeat_scratch',
        slowMoSec: 0.6
      },
      beats: [
        {
          sceneId: 'kopitiam_rain',
          bg: 'bg_street',
          mood: 'rain',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.85,
          callout: { text: 'BAYAR!!', color: '#F97316', x: 0.28, y: 0.34, rot: 0.1 },
          camera: { zoomStart: 1.25, zoomEnd: 1.07, panXStart: 30, panXEnd: -12, dutchAngle: -0.055 },
          actors: [
            { id: 'awen', x: 0.3, facing: 1, emotion: 'sweat', actType: 'despair_shiver', manpu: 'sweatdrop', active: false, rimColor: '#8CB8DE' },
            { id: 'ormas', x: 0.66, facing: -1, emotion: 'smug', actType: 'smug_lean', manpu: 'menacing', active: true, rimColor: '#F97316' }
          ],
          speaker: 'Oknum Ormas',
          speakerId: 'ormas',
          speakerEmotion: 'smug',
          accent: '#F97316',
          beatPauseMs: 440,
          sfx: 'dramatic',
          text: 'Waktu debat habis, bos muda. Hujan badai begini, pilih tanda tangan kwitansi damai atau kami bikin gaduh di depan ruko!'
        },
        {
          sceneId: 'kopitiam_rain',
          bg: 'bg_street',
          mood: 'rain',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.92,
          useKeyCg: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.18, zoomEnd: 1.03, panXStart: -12, panXEnd: -28, dutchAngle: 0.025 },
          actors: [
            { id: 'awen', x: 0.5, facing: 1, emotion: 'despair', actType: 'despair_shiver', manpu: 'cloud_gloom', active: true, rimColor: '#8CB8DE' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'despair',
          accent: '#93C5FD',
          beatPauseMs: 580,
          sfx: 'beatPauseSting',
          text: 'Aduh... kas kedai terpaksa terpotong uang pungli. Aku harus segera menutup kebocoran ini lewat strategi margin yang lebih ketat!'
        }
      ]
    }
  },

  day5_rats: {
    win: {
      id: 'day5_rats',
      won: true,
      pattern: 'victory_hype',
      keyCgId: 'minigame_day5_rats_win',
      themeParticles: 'coffee_gold',
      openingImpact: {
        durationMs: 140,
        word: 'PLAK!!',
        accent: '#FAD4A6',
        sfx: 'victory_fanfare'
      },
      cutIn: {
        durationSec: 0.78,
        actor: 'awen',
        label: 'SAPU BERSIH!!',
        accent: '#FAD4A6',
        rimColor: '#FFD88A'
      },
      beats: [
        {
          sceneId: 'pantry_night',
          bg: 'bg_dawn',
          mood: 'dawn',
          letterboxPx: 22,
          speedLines: 'rgba(250, 212, 166, 0.34)',
          transition: 'slash_wipe',
          callout: { text: 'WUUUSH!!', color: '#FAD4A6', x: 0.28, y: 0.3, rot: -0.12 },
          camera: { zoomStart: 1.18, zoomEnd: 1.3, panXStart: -36, panXEnd: 34, dutchAngle: -0.02 },
          actors: [
            { id: 'awen', x: 0.36, facing: 1, emotion: 'proud', actType: 'lunge', manpu: 'exclaim', active: true, rimColor: '#FAD4A6' },
            { id: 'kaksiti', x: 0.66, facing: -1, emotion: 'happy', actType: 'hop', manpu: 'sparkle', active: false, rimColor: '#FFD88A' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'proud',
          accent: '#FAD4A6',
          beatPauseMs: 360,
          sfx: 'purr',
          text: 'Sapu lidi dan Mochi bekerja sama sempurna! Seluruh kawanan tikus gudang lari terbirit-birit sebelum menyentuh karung kopi!'
        },
        {
          sceneId: 'kopitiam_dawn',
          bg: 'bg_dawn',
          mood: 'morning',
          letterboxPx: 20,
          useKeyCg: true,
          celebration: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.04, zoomEnd: 1.13, panXStart: 16, panXEnd: -18, dutchAngle: 0 },
          actors: [
            { id: 'pakhok', x: 0.36, facing: 1, emotion: 'happy', actType: 'celebrate_hop', manpu: 'sparkle', active: true, rimColor: '#FFD88A' },
            { id: 'awen', x: 0.64, facing: -1, emotion: 'proud', actType: 'celebrate_hop', manpu: 'sparkle', active: false, rimColor: '#FFD88A' }
          ],
          speaker: 'Pak Hok',
          speakerId: 'pakhok',
          speakerEmotion: 'happy',
          accent: '#FFD166',
          beatPauseMs: 440,
          sfx: 'animeTwinkle',
          text: 'Syukurlah, Wen! 100% stok kopi sangrai dan roti tawar kemarin selamat utuh tanpa kerugian sedikit pun!'
        }
      ]
    },

    lose: {
      id: 'day5_rats',
      won: false,
      pattern: 'defeat_despair',
      keyCgId: 'minigame_day5_rats_lose',
      themeParticles: 'rain_gloom',
      openingImpact: {
        durationMs: 140,
        word: 'KRAAAK!!',
        accent: '#E85D5D',
        sfx: 'defeat_scratch',
        slowMoSec: 0.58
      },
      beats: [
        {
          sceneId: 'pantry_night',
          bg: 'bg_dawn',
          mood: 'night',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.86,
          callout: { text: 'CIIT!!', color: '#E85D5D', x: 0.28, y: 0.34, rot: -0.14 },
          camera: { zoomStart: 1.24, zoomEnd: 1.07, panXStart: 24, panXEnd: -14, dutchAngle: 0.055 },
          actors: [
            { id: 'pakhok', x: 0.34, facing: 1, emotion: 'shock', actType: 'despair_shiver', manpu: 'sweatdrop', active: true, rimColor: '#8CB8DE' },
            { id: 'awen', x: 0.66, facing: -1, emotion: 'sweat', actType: 'despair_shiver', manpu: 'cloud_gloom', active: false, rimColor: '#8CB8DE' }
          ],
          speaker: 'Pak Hok',
          speakerId: 'pakhok',
          speakerEmotion: 'shock',
          accent: '#FCA5A5',
          beatPauseMs: 440,
          sfx: 'dramatic',
          text: 'Aduh Wen... tikus-tikus itu keburu menggigiti sebagian karung biji kopi dan peti roti tawar kita di sudut gudang!'
        },
        {
          sceneId: 'pantry_night',
          bg: 'bg_dawn',
          mood: 'night',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.92,
          useKeyCg: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.18, zoomEnd: 1.04, panXStart: -10, panXEnd: -26, dutchAngle: -0.025 },
          actors: [
            { id: 'pakhok', x: 0.36, facing: 1, emotion: 'sad', actType: 'slump', manpu: 'gloom_lines', active: false, rimColor: '#8CB8DE' },
            { id: 'awen', x: 0.62, facing: -1, emotion: 'despair', actType: 'despair_shiver', manpu: 'head_steam', active: true, rimColor: '#8CB8DE' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'despair',
          accent: '#93C5FD',
          beatPauseMs: 540,
          sfx: 'beatPauseSting',
          text: 'Gawat... sekarang kita dihadapkan pada dilema berat: buang bahan yang terkontaminasi demi reputasi higienis, atau nekat menyajikannya?'
        }
      ]
    }
  },

  day6_audit: {
    win: {
      id: 'day6_audit',
      won: true,
      pattern: 'victory_hype',
      keyCgId: 'minigame_day6_audit_win',
      themeParticles: 'receipt_notes',
      openingImpact: {
        durationMs: 150,
        word: 'PALSU!!',
        accent: '#FFD166',
        sfx: 'victory_fanfare'
      },
      cutIn: {
        durationSec: 0.8,
        actor: 'awen',
        label: 'AUDIT SKAKMAT!!',
        accent: '#52B788',
        rimColor: '#FFD88A'
      },
      beats: [
        {
          sceneId: 'kopitiam_dawn',
          bg: 'bg_dawn',
          mood: 'morning',
          letterboxPx: 22,
          speedLines: 'rgba(255, 209, 102, 0.36)',
          transition: 'slash_wipe',
          callout: { text: 'TERBONGKAR!!', color: '#FFD166', x: 0.3, y: 0.3, rot: -0.12 },
          camera: { zoomStart: 1.2, zoomEnd: 1.33, panXStart: -34, panXEnd: 38, dutchAngle: -0.024 },
          actors: [
            { id: 'awen', x: 0.28, facing: 1, emotion: 'proud', actType: 'lunge', manpu: 'exclaim', active: false, rimColor: '#FFD88A' },
            { id: 'mafia', x: 0.68, facing: -1, emotion: 'shock', actType: 'recoil', manpu: 'shock_bolts', active: true, rimColor: '#E85D5D' }
          ],
          speaker: 'Mafia Tanah',
          speakerId: 'mafia',
          speakerEmotion: 'shock',
          accent: '#FF8585',
          beatPauseMs: 360,
          sfx: 'animeShock',
          text: 'T-TUNGGU DULU!! Bagaimana kau bisa membongkar stempel, tanggal 31 Februari, sampai meterai palsu kami secepat itu?! ADUH KEPLESET EMBER PEL!!'
        },
        {
          sceneId: 'kopitiam_dawn',
          bg: 'bg_dawn',
          mood: 'sunset',
          letterboxPx: 20,
          useKeyCg: true,
          celebration: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.05, zoomEnd: 1.14, panXStart: 18, panXEnd: -18, dutchAngle: 0 },
          actors: [
            { id: 'pakhok', x: 0.36, facing: 1, emotion: 'happy', actType: 'celebrate_hop', manpu: 'sparkle', active: false, rimColor: '#FFD88A' },
            { id: 'awen', x: 0.64, facing: -1, emotion: 'proud', actType: 'celebrate_hop', manpu: 'sparkle', active: true, rimColor: '#FFD88A' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'proud',
          accent: '#52B788',
          beatPauseMs: 460,
          sfx: 'animeTwinkle',
          text: 'Seluruh 5 bukti pemalsuan sudah dicap sah dan diserahkan ke polisi! Kedai Hok Seng aman — sekarang tinggal satu langkah menuju Sidang Bank Hari 7!'
        }
      ]
    },

    lose: {
      id: 'day6_audit',
      won: false,
      pattern: 'defeat_despair',
      keyCgId: 'minigame_day6_audit_lose',
      themeParticles: 'rain_gloom',
      openingImpact: {
        durationMs: 140,
        word: 'BLOKADE!!',
        accent: '#C93B3B',
        sfx: 'defeat_scratch',
        slowMoSec: 0.58
      },
      beats: [
        {
          sceneId: 'kopitiam_rain',
          bg: 'bg_street',
          mood: 'rain',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.86,
          callout: { text: 'SEGEL!!', color: '#E85D5D', x: 0.28, y: 0.34, rot: 0.1 },
          camera: { zoomStart: 1.25, zoomEnd: 1.06, panXStart: 28, panXEnd: -12, dutchAngle: -0.056 },
          actors: [
            { id: 'pakhok', x: 0.3, facing: 1, emotion: 'sweat', actType: 'despair_shiver', manpu: 'sweatdrop', active: false, rimColor: '#8CB8DE' },
            { id: 'mafia', x: 0.66, facing: -1, emotion: 'smug', actType: 'smug_lean', manpu: 'menacing', active: true, rimColor: '#C93B3B' }
          ],
          speaker: 'Mafia Tanah',
          speakerId: 'mafia',
          speakerEmotion: 'smug',
          accent: '#FF8585',
          beatPauseMs: 440,
          sfx: 'dramatic',
          text: 'Waktu auditmu habis, anak muda! Bayar uang damai dan terima blokade separuh meja ruko kalian hari ini!'
        },
        {
          sceneId: 'kopitiam_rain',
          bg: 'bg_street',
          mood: 'rain',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.92,
          useKeyCg: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.18, zoomEnd: 1.03, panXStart: -12, panXEnd: -28, dutchAngle: 0.025 },
          actors: [
            { id: 'pakhok', x: 0.36, facing: 1, emotion: 'despair', actType: 'despair_shiver', manpu: 'head_steam', active: false, rimColor: '#8CB8DE' },
            { id: 'awen', x: 0.62, facing: -1, emotion: 'despair', actType: 'despair_shiver', manpu: 'cloud_gloom', active: true, rimColor: '#8CB8DE' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'despair',
          accent: '#93C5FD',
          beatPauseMs: 560,
          sfx: 'beatPauseSting',
          text: 'Separuh meja diblokir dan kas terpotong uang damai... tapi kita tidak boleh tumbang di sini — kita harus kejar target kas demi Sidang Bank besok!'
        }
      ]
    }
  },

  day7_duel: {
    win: {
      id: 'day7_duel',
      won: true,
      pattern: 'victory_hype',
      keyCgId: 'minigame_day7_duel_win',
      themeParticles: 'receipt_notes',
      openingImpact: {
        durationMs: 160,
        word: 'SKAKMAT!!',
        accent: '#FFD166',
        sfx: 'victory_fanfare'
      },
      cutIn: {
        durationSec: 0.84,
        actor: 'ratna',
        label: 'PALU DIKETOK SAH!',
        accent: '#F4DC9A',
        rimColor: '#FFD88A'
      },
      beats: [
        {
          sceneId: 'bank_office',
          bg: 'bg_bank',
          mood: 'court',
          letterboxPx: 24,
          speedLines: 'rgba(244, 220, 154, 0.36)',
          transition: 'slash_wipe',
          callout: { text: 'MUSTAHIL!!', color: '#FF85B3', x: 0.28, y: 0.3, rot: -0.14 },
          camera: { zoomStart: 1.2, zoomEnd: 1.34, panXStart: -36, panXEnd: 38, dutchAngle: -0.024 },
          actors: [
            { id: 'ratna', x: 0.24, facing: 1, emotion: 'proud', actType: 'lunge', manpu: 'exclaim', active: false, rimColor: '#F4DC9A' },
            { id: 'awen', x: 0.44, facing: 1, emotion: 'proud', actType: 'lunge', manpu: 'sparkle', active: false, rimColor: '#52B788' },
            { id: 'bryan', x: 0.74, facing: -1, emotion: 'shock', actType: 'recoil', manpu: 'shock_bolts', active: true, rimColor: '#FF85B3' }
          ],
          speaker: 'Bryan (Rival)',
          speakerId: 'bryan',
          speakerEmotion: 'shock',
          accent: '#FF85B3',
          beatPauseMs: 420,
          sfx: 'gavelSlam',
          text: 'T-TIDAK MUNGKIN!! Rasio HPP, Margin Kotor, sampai Solvabilitas Kas kalian benar semua?! Cek lelangku... SOBEK DI DEPAN KOMITE BANK?!'
        },
        {
          sceneId: 'bank_office',
          bg: 'bg_bank',
          mood: 'sunset',
          letterboxPx: 20,
          useKeyCg: true,
          celebration: true,
          overrideParticles: 'comedy_petals',
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.04, zoomEnd: 1.14, panXStart: 16, panXEnd: -16, dutchAngle: 0 },
          actors: [
            { id: 'pakhok', x: 0.34, facing: 1, emotion: 'happy', actType: 'celebrate_hop', manpu: 'sparkle', active: false, rimColor: '#FFD88A' },
            { id: 'awen', x: 0.64, facing: -1, emotion: 'proud', actType: 'celebrate_hop', manpu: 'sparkle', active: true, rimColor: '#FFD88A' }
          ],
          speaker: 'Bu Ratna (Bank)',
          speakerId: 'ratna',
          speakerEmotion: 'happy',
          accent: '#F4DC9A',
          beatPauseMs: 500,
          sfx: 'animeTwinkle',
          text: 'Palu diketok sah! Integritas pembukuan Kedai Kopi Hok Seng terbukti tak terbantahkan — mari kita masuk ke Evaluasi Akhir Bank Nusantara!'
        }
      ]
    },

    lose: {
      id: 'day7_duel',
      won: false,
      pattern: 'defeat_despair',
      keyCgId: 'minigame_day7_duel_lose',
      themeParticles: 'rain_gloom',
      openingImpact: {
        durationMs: 150,
        word: 'DITOLAK!!',
        accent: '#C93B3B',
        sfx: 'defeat_scratch',
        slowMoSec: 0.62
      },
      beats: [
        {
          sceneId: 'bank_office',
          bg: 'bg_bank',
          mood: 'court',
          letterboxPx: 36,
          cracks: true,
          desaturate: 0.88,
          callout: { text: 'LELANG!!', color: '#FF85B3', x: 0.28, y: 0.32, rot: 0.1 },
          camera: { zoomStart: 1.26, zoomEnd: 1.06, panXStart: 30, panXEnd: -14, dutchAngle: 0.058 },
          actors: [
            { id: 'ratna', x: 0.32, facing: 1, emotion: 'sad', actType: 'slump', manpu: 'ellipsis', active: false, rimColor: '#90B4D8' },
            { id: 'bryan', x: 0.68, facing: -1, emotion: 'smug', actType: 'smug_lean', manpu: 'menacing', active: true, rimColor: '#D94E8A' }
          ],
          speaker: 'Bryan (Rival)',
          speakerId: 'bryan',
          speakerEmotion: 'smug',
          accent: '#FF85B3',
          beatPauseMs: 460,
          sfx: 'dramatic',
          text: 'Lihat sendiri, Bu Ratna! Mereka bahkan tidak bisa memverifikasi laporan keuangannya sendiri. Silakan sahkan proposal lelangku!'
        },
        {
          sceneId: 'bank_office',
          bg: 'bg_bank',
          mood: 'rain',
          letterboxPx: 36,
          cracks: true,
          desaturate: 0.94,
          useKeyCg: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.18, zoomEnd: 1.03, panXStart: -10, panXEnd: -28, dutchAngle: -0.026 },
          actors: [
            { id: 'pakhok', x: 0.36, facing: 1, emotion: 'despair', actType: 'slump', manpu: 'gloom_lines', active: false, rimColor: '#8CB8DE' },
            { id: 'awen', x: 0.62, facing: -1, emotion: 'despair', actType: 'despair_shiver', manpu: 'cloud_gloom', active: true, rimColor: '#8CB8DE' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'despair',
          accent: '#93C5FD',
          beatPauseMs: 600,
          sfx: 'beatPauseSting',
          text: 'Maafkan aku, Yah... aku gelagapan membaca data di momen paling menentukan di hadapan Komite Kredit Bank.'
        }
      ]
    }
  },

  endless_espresso_rush: {
    win: {
      id: 'endless_espresso_rush',
      won: true,
      pattern: 'victory_hype',
      keyCgId: 'minigame_endless_espresso_rush_win',
      themeParticles: 'coffee_gold',
      openingImpact: {
        durationMs: 140,
        word: 'STABIL!!',
        accent: '#FAD4A6',
        sfx: 'victory_fanfare'
      },
      cutIn: {
        durationSec: 0.76,
        actor: 'awen',
        label: 'KENDALI UAP 100%!',
        accent: '#52B788',
        rimColor: '#FFD88A'
      },
      beats: [
        {
          sceneId: 'kopitiam_dawn',
          bg: 'bg_dawn',
          mood: 'morning',
          letterboxPx: 22,
          speedLines: 'rgba(255, 224, 130, 0.34)',
          transition: 'slash_wipe',
          callout: { text: 'PSSSST!!', color: '#FAD4A6', x: 0.3, y: 0.3, rot: -0.1 },
          camera: { zoomStart: 1.18, zoomEnd: 1.28, panXStart: -30, panXEnd: 28, dutchAngle: -0.018 },
          actors: [
            { id: 'awen', x: 0.36, facing: 1, emotion: 'proud', actType: 'lunge', manpu: 'exclaim', active: true, rimColor: '#FFD88A' },
            { id: 'kaksiti', x: 0.66, facing: -1, emotion: 'happy', actType: 'hop', manpu: 'sparkle', active: false, rimColor: '#FAD4A6' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'proud',
          accent: '#52B788',
          beatPauseMs: 350,
          sfx: 'mgWhoosh',
          text: 'Katup tekanan pas di 9 bar sempurna! Crema kopi saring keluar keemasan tanpa setetes pun terbuang!'
        },
        {
          sceneId: 'kopitiam_dawn',
          bg: 'bg_dawn',
          mood: 'sunset',
          letterboxPx: 20,
          useKeyCg: true,
          celebration: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.04, zoomEnd: 1.12, panXStart: 14, panXEnd: -16, dutchAngle: 0 },
          actors: [
            { id: 'kaksiti', x: 0.36, facing: 1, emotion: 'happy', actType: 'celebrate_hop', manpu: 'sparkle', active: true, rimColor: '#FFD88A' },
            { id: 'awen', x: 0.64, facing: -1, emotion: 'proud', actType: 'celebrate_hop', manpu: 'sparkle', active: false, rimColor: '#FFD88A' }
          ],
          speaker: 'Kak Siti',
          speakerId: 'kaksiti',
          speakerEmotion: 'happy',
          accent: '#FFD166',
          beatPauseMs: 420,
          sfx: 'animeTwinkle',
          text: 'Hebat Mas Awen! Mesin jadi super responsif — kecepatan seduh minuman naik drastis sepanjang hari ini!'
        }
      ]
    },

    lose: {
      id: 'endless_espresso_rush',
      won: false,
      pattern: 'defeat_despair',
      keyCgId: 'minigame_endless_espresso_rush_lose',
      themeParticles: 'rain_gloom',
      openingImpact: {
        durationMs: 135,
        word: 'MELEDAK!!',
        accent: '#E85D5D',
        sfx: 'defeat_scratch',
        slowMoSec: 0.56
      },
      beats: [
        {
          sceneId: 'kopitiam_dawn',
          bg: 'bg_dawn',
          mood: 'rain',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.84,
          callout: { text: 'DUAAR!!', color: '#E85D5D', x: 0.28, y: 0.32, rot: -0.14 },
          camera: { zoomStart: 1.24, zoomEnd: 1.06, panXStart: 24, panXEnd: -12, dutchAngle: 0.052 },
          actors: [
            { id: 'awen', x: 0.36, facing: 1, emotion: 'shock', actType: 'recoil', manpu: 'head_steam', active: true, rimColor: '#8CB8DE' },
            { id: 'kaksiti', x: 0.66, facing: -1, emotion: 'sweat', actType: 'despair_shiver', manpu: 'sweatdrop', active: false, rimColor: '#8CB8DE' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'shock',
          accent: '#FCA5A5',
          beatPauseMs: 420,
          sfx: 'dramatic',
          text: 'UHUK! Katup ketel kelewat batas — busa espresso muncrat sampai ke papan menu!'
        },
        {
          sceneId: 'kopitiam_rain',
          bg: 'bg_dawn',
          mood: 'rain',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.9,
          useKeyCg: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.16, zoomEnd: 1.03, panXStart: -10, panXEnd: -24, dutchAngle: -0.022 },
          actors: [
            { id: 'kaksiti', x: 0.36, facing: 1, emotion: 'despair', actType: 'despair_shiver', manpu: 'cloud_gloom', active: false, rimColor: '#8CB8DE' },
            { id: 'awen', x: 0.62, facing: -1, emotion: 'despair', actType: 'despair_shiver', manpu: 'head_steam', active: true, rimColor: '#8CB8DE' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'despair',
          accent: '#93C5FD',
          beatPauseMs: 520,
          sfx: 'beatPauseSting',
          text: 'Terpaksa keluar biaya servis darurat dan seduhan minuman agak melambat hari ini. Lain kali kita jaga jarum tetap di zona hijau!'
        }
      ]
    }
  },

  endless_bpom_inspect: {
    win: {
      id: 'endless_bpom_inspect',
      won: true,
      pattern: 'victory_hype',
      keyCgId: 'minigame_endless_bpom_inspect_win',
      themeParticles: 'comedy_petals',
      openingImpact: {
        durationMs: 145,
        word: 'GRADE A+!!',
        accent: '#52B788',
        sfx: 'victory_fanfare'
      },
      cutIn: {
        durationSec: 0.78,
        actor: 'kaksiti',
        label: 'HIGIENIS 100%!',
        accent: '#52B788',
        rimColor: '#FFD88A'
      },
      beats: [
        {
          sceneId: 'kopitiam_dawn',
          bg: 'bg_dawn',
          mood: 'morning',
          letterboxPx: 22,
          speedLines: 'rgba(82, 183, 136, 0.34)',
          transition: 'slash_wipe',
          callout: { text: 'KINCONG!!', color: '#8BF5CB', x: 0.3, y: 0.3, rot: -0.1 },
          camera: { zoomStart: 1.18, zoomEnd: 1.3, panXStart: -32, panXEnd: 32, dutchAngle: -0.02 },
          actors: [
            { id: 'kaksiti', x: 0.34, facing: 1, emotion: 'proud', actType: 'lunge', manpu: 'sparkle', active: false, rimColor: '#8BF5CB' },
            { id: 'ratna', x: 0.66, facing: -1, emotion: 'happy', actType: 'hop', manpu: 'exclaim', active: true, rimColor: '#FFD88A' }
          ],
          speaker: 'Inspektur Dinas',
          speakerId: 'ratna',
          speakerEmotion: 'happy',
          accent: '#52B788',
          beatPauseMs: 360,
          sfx: 'stamp',
          text: 'Luar biasa bersih! Semua toples berlabel rapi, zero bahan kedaluwarsa — Kedai Hok Seng resmi mendapat Sertifikat Higienis A+!'
        },
        {
          sceneId: 'kopitiam_dawn',
          bg: 'bg_dawn',
          mood: 'sunset',
          letterboxPx: 20,
          useKeyCg: true,
          celebration: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.04, zoomEnd: 1.12, panXStart: 14, panXEnd: -16, dutchAngle: 0 },
          actors: [
            { id: 'kaksiti', x: 0.36, facing: 1, emotion: 'happy', actType: 'celebrate_hop', manpu: 'sparkle', active: false, rimColor: '#FFD88A' },
            { id: 'awen', x: 0.64, facing: -1, emotion: 'proud', actType: 'celebrate_hop', manpu: 'sparkle', active: true, rimColor: '#FFD88A' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'proud',
          accent: '#52B788',
          beatPauseMs: 440,
          sfx: 'animeTwinkle',
          text: 'Pajang stiker A+ di kaca depan! Pelanggan makin percaya dan bonus tips hari ini bakal mengalir deras!'
        }
      ]
    },

    lose: {
      id: 'endless_bpom_inspect',
      won: false,
      pattern: 'defeat_despair',
      keyCgId: 'minigame_endless_bpom_inspect_lose',
      themeParticles: 'rain_gloom',
      openingImpact: {
        durationMs: 140,
        word: 'SANKSI!!',
        accent: '#E85D5D',
        sfx: 'defeat_scratch',
        slowMoSec: 0.56
      },
      beats: [
        {
          sceneId: 'kopitiam_dawn',
          bg: 'bg_dawn',
          mood: 'rain',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.85,
          callout: { text: 'TEGURAN!!', color: '#E85D5D', x: 0.28, y: 0.32, rot: 0.1 },
          camera: { zoomStart: 1.24, zoomEnd: 1.06, panXStart: 24, panXEnd: -12, dutchAngle: 0.052 },
          actors: [
            { id: 'kaksiti', x: 0.32, facing: 1, emotion: 'sweat', actType: 'despair_shiver', manpu: 'sweatdrop', active: false, rimColor: '#8CB8DE' },
            { id: 'ratna', x: 0.66, facing: -1, emotion: 'angry', actType: 'lunge', manpu: 'anger_vein', active: true, rimColor: '#E85D5D' }
          ],
          speaker: 'Inspektur Dinas',
          speakerId: 'ratna',
          speakerEmotion: 'angry',
          accent: '#FCA5A5',
          beatPauseMs: 420,
          sfx: 'dramatic',
          text: 'Masih ditemukan barang cacat di rak dapur! Kami wajib menerbitkan surat teguran dan denda kebersihan hari ini.'
        },
        {
          sceneId: 'kopitiam_rain',
          bg: 'bg_dawn',
          mood: 'rain',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.9,
          useKeyCg: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.16, zoomEnd: 1.03, panXStart: -10, panXEnd: -26, dutchAngle: -0.024 },
          actors: [
            { id: 'kaksiti', x: 0.36, facing: 1, emotion: 'despair', actType: 'despair_shiver', manpu: 'cloud_gloom', active: false, rimColor: '#8CB8DE' },
            { id: 'awen', x: 0.62, facing: -1, emotion: 'despair', actType: 'despair_shiver', manpu: 'head_steam', active: true, rimColor: '#8CB8DE' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'despair',
          accent: '#93C5FD',
          beatPauseMs: 520,
          sfx: 'beatPauseSting',
          text: 'Aduh, reputasi dan kas terpotong denda sidak... segera bersihkan seluruh rak sebelum pelanggan siang datang!'
        }
      ]
    }
  },

  endless_fake_qris: {
    win: {
      id: 'endless_fake_qris',
      won: true,
      pattern: 'victory_hype',
      keyCgId: 'minigame_endless_fake_qris_win',
      themeParticles: 'receipt_notes',
      openingImpact: {
        durationMs: 145,
        word: 'TERDETEKSI!!',
        accent: '#FFD166',
        sfx: 'victory_fanfare'
      },
      cutIn: {
        durationSec: 0.78,
        actor: 'awen',
        label: 'SCAN FORENSIK!',
        accent: '#52B788',
        rimColor: '#FFD88A'
      },
      beats: [
        {
          sceneId: 'kopitiam_dawn',
          bg: 'bg_dawn',
          mood: 'morning',
          letterboxPx: 22,
          speedLines: 'rgba(255, 209, 102, 0.35)',
          transition: 'slash_wipe',
          callout: { text: 'EDITAN!!', color: '#FFD166', x: 0.3, y: 0.3, rot: -0.14 },
          camera: { zoomStart: 1.2, zoomEnd: 1.32, panXStart: -34, panXEnd: 34, dutchAngle: -0.022 },
          actors: [
            { id: 'awen', x: 0.3, facing: 1, emotion: 'proud', actType: 'lunge', manpu: 'exclaim', active: false, rimColor: '#FFD88A' },
            { id: 'mafia', x: 0.68, facing: -1, emotion: 'shock', actType: 'recoil', manpu: 'shock_bolts', active: true, rimColor: '#E85D5D' }
          ],
          speaker: 'Penipu Struk',
          speakerId: 'mafia',
          speakerEmotion: 'shock',
          accent: '#FF8585',
          beatPauseMs: 360,
          sfx: 'animeShock',
          text: 'WADUH!! Font nominal dan jam transfer editanku langsung ketahuan scanner UV?! Ampun Mas, saya bayar tunai sekarang juga!!'
        },
        {
          sceneId: 'kopitiam_dawn',
          bg: 'bg_dawn',
          mood: 'sunset',
          letterboxPx: 20,
          useKeyCg: true,
          celebration: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.04, zoomEnd: 1.13, panXStart: 16, panXEnd: -16, dutchAngle: 0 },
          actors: [
            { id: 'kaksiti', x: 0.36, facing: 1, emotion: 'happy', actType: 'celebrate_hop', manpu: 'sparkle', active: false, rimColor: '#FFD88A' },
            { id: 'awen', x: 0.64, facing: -1, emotion: 'proud', actType: 'celebrate_hop', manpu: 'sparkle', active: true, rimColor: '#FFD88A' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'proud',
          accent: '#52B788',
          beatPauseMs: 440,
          sfx: 'animeTwinkle',
          text: 'Laci kas aman 100%! Tidak ada satu rupiah pun bocor dari bukti transfer QRIS palsu!'
        }
      ]
    },

    lose: {
      id: 'endless_fake_qris',
      won: false,
      pattern: 'defeat_despair',
      keyCgId: 'minigame_endless_fake_qris_lose',
      themeParticles: 'rain_gloom',
      openingImpact: {
        durationMs: 140,
        word: 'BOCOR!!',
        accent: '#E85D5D',
        sfx: 'defeat_scratch',
        slowMoSec: 0.56
      },
      beats: [
        {
          sceneId: 'kopitiam_rain',
          bg: 'bg_street',
          mood: 'rain',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.85,
          callout: { text: 'KABUR!!', color: '#E85D5D', x: 0.28, y: 0.34, rot: 0.1 },
          camera: { zoomStart: 1.24, zoomEnd: 1.06, panXStart: 26, panXEnd: -12, dutchAngle: -0.052 },
          actors: [
            { id: 'awen', x: 0.32, facing: 1, emotion: 'sweat', actType: 'despair_shiver', manpu: 'sweatdrop', active: false, rimColor: '#8CB8DE' },
            { id: 'mafia', x: 0.66, facing: -1, emotion: 'smug', actType: 'smug_lean', manpu: 'menacing', active: true, rimColor: '#E85D5D' }
          ],
          speaker: 'Penipu Struk',
          speakerId: 'mafia',
          speakerEmotion: 'smug',
          accent: '#FF8585',
          beatPauseMs: 420,
          sfx: 'dramatic',
          text: 'Haha, kopi gratis lagi! Kasirnya lengah tidak cek mutasi masuk di mesin!'
        },
        {
          sceneId: 'kopitiam_rain',
          bg: 'bg_dawn',
          mood: 'rain',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.9,
          useKeyCg: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.16, zoomEnd: 1.03, panXStart: -10, panXEnd: -26, dutchAngle: 0.022 },
          actors: [
            { id: 'kaksiti', x: 0.36, facing: 1, emotion: 'despair', actType: 'despair_shiver', manpu: 'cloud_gloom', active: false, rimColor: '#8CB8DE' },
            { id: 'awen', x: 0.62, facing: -1, emotion: 'despair', actType: 'despair_shiver', manpu: 'head_steam', active: true, rimColor: '#8CB8DE' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'despair',
          accent: '#93C5FD',
          beatPauseMs: 520,
          sfx: 'beatPauseSting',
          text: 'Sial... kecolongan struk QRIS editan dan tercatat di Biaya Siluman. Mulai sekarang tiap transaksi wajib cek mutasi riil!'
        }
      ]
    }
  },

  endless_blackout: {
    win: {
      id: 'endless_blackout',
      won: true,
      pattern: 'victory_hype',
      keyCgId: 'minigame_endless_blackout_win',
      themeParticles: 'coffee_gold',
      openingImpact: {
        durationMs: 150,
        word: 'MENYALA!!',
        accent: '#FFD166',
        sfx: 'victory_fanfare'
      },
      cutIn: {
        durationSec: 0.78,
        actor: 'darto',
        label: 'GENSET 100% POWER!',
        accent: '#FFD166',
        rimColor: '#FFD88A'
      },
      beats: [
        {
          sceneId: 'pantry_night',
          bg: 'bg_dawn',
          mood: 'morning',
          letterboxPx: 22,
          speedLines: 'rgba(255, 224, 120, 0.38)',
          transition: 'slash_wipe',
          callout: { text: 'BZZZZT!!', color: '#FFD166', x: 0.3, y: 0.3, rot: -0.12 },
          camera: { zoomStart: 1.18, zoomEnd: 1.3, panXStart: -30, panXEnd: 30, dutchAngle: -0.02 },
          actors: [
            { id: 'darto', x: 0.36, facing: 1, emotion: 'proud', actType: 'lunge', manpu: 'exclaim', active: true, rimColor: '#FFD166' },
            { id: 'awen', x: 0.66, facing: -1, emotion: 'happy', actType: 'hop', manpu: 'sparkle', active: false, rimColor: '#FFD88A' }
          ],
          speaker: 'Bang Darto',
          speakerId: 'darto',
          speakerEmotion: 'proud',
          accent: '#FFD166',
          beatPauseMs: 360,
          sfx: 'mgSuccess',
          text: 'KLIK! Semua MCB kembali naik dan genset meraung stabil 100%! Lampu gantung ruko dan kulkas es langsung menyala terang lagi!'
        },
        {
          sceneId: 'kopitiam_dawn',
          bg: 'bg_dawn',
          mood: 'sunset',
          letterboxPx: 20,
          useKeyCg: true,
          celebration: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.04, zoomEnd: 1.12, panXStart: 14, panXEnd: -16, dutchAngle: 0 },
          actors: [
            { id: 'pakhok', x: 0.36, facing: 1, emotion: 'happy', actType: 'celebrate_hop', manpu: 'sparkle', active: false, rimColor: '#FFD88A' },
            { id: 'awen', x: 0.64, facing: -1, emotion: 'proud', actType: 'celebrate_hop', manpu: 'sparkle', active: true, rimColor: '#FFD88A' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'proud',
          accent: '#52B788',
          beatPauseMs: 440,
          sfx: 'animeTwinkle',
          text: 'Gerak cepat! Seluruh stok es batu dan susu segar terselamatkan sebelum sempat mencair!'
        }
      ]
    },

    lose: {
      id: 'endless_blackout',
      won: false,
      pattern: 'defeat_despair',
      keyCgId: 'minigame_endless_blackout_lose',
      themeParticles: 'rain_gloom',
      openingImpact: {
        durationMs: 140,
        word: 'PADAM!!',
        accent: '#90B4D8',
        sfx: 'defeat_scratch',
        slowMoSec: 0.58
      },
      beats: [
        {
          sceneId: 'pantry_night',
          bg: 'bg_dawn',
          mood: 'night',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.88,
          callout: { text: 'JEGLEK!!', color: '#90B4D8', x: 0.28, y: 0.34, rot: -0.1 },
          camera: { zoomStart: 1.24, zoomEnd: 1.06, panXStart: 24, panXEnd: -12, dutchAngle: 0.054 },
          actors: [
            { id: 'darto', x: 0.34, facing: 1, emotion: 'sweat', actType: 'despair_shiver', manpu: 'sweatdrop', active: true, rimColor: '#8CB8DE' },
            { id: 'awen', x: 0.66, facing: -1, emotion: 'despair', actType: 'despair_shiver', manpu: 'cloud_gloom', active: false, rimColor: '#8CB8DE' }
          ],
          speaker: 'Bang Darto',
          speakerId: 'darto',
          speakerEmotion: 'sweat',
          accent: '#93C5FD',
          beatPauseMs: 440,
          sfx: 'dramatic',
          text: 'Waduh, gensetnya telat naik... kulkas padam kelamaan sampai sebagian es kristal dan susu keburu rusak!'
        },
        {
          sceneId: 'pantry_night',
          bg: 'bg_dawn',
          mood: 'night',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.92,
          useKeyCg: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.16, zoomEnd: 1.03, panXStart: -10, panXEnd: -26, dutchAngle: -0.024 },
          actors: [
            { id: 'darto', x: 0.36, facing: 1, emotion: 'sad', actType: 'slump', manpu: 'gloom_lines', active: false, rimColor: '#8CB8DE' },
            { id: 'awen', x: 0.62, facing: -1, emotion: 'despair', actType: 'despair_shiver', manpu: 'head_steam', active: true, rimColor: '#8CB8DE' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'despair',
          accent: '#93C5FD',
          beatPauseMs: 520,
          sfx: 'beatPauseSting',
          text: 'Biaya solar darurat keluar dan stok dingin menyusut... kita harus hemat bahan di sesi operasional hari ini!'
        }
      ]
    }
  },

  endless_flash_viral: {
    win: {
      id: 'endless_flash_viral',
      won: true,
      pattern: 'victory_hype',
      keyCgId: 'minigame_endless_flash_viral_win',
      themeParticles: 'comedy_petals',
      openingImpact: {
        durationMs: 145,
        word: 'TRENDING!!',
        accent: '#FFD166',
        sfx: 'victory_fanfare'
      },
      cutIn: {
        durationSec: 0.78,
        actor: 'kaksiti',
        label: 'SERVIS KILAT!!',
        accent: '#FFD166',
        rimColor: '#FFD88A'
      },
      beats: [
        {
          sceneId: 'kopitiam_dawn',
          bg: 'bg_dawn',
          mood: 'sunset',
          letterboxPx: 22,
          speedLines: 'rgba(255, 209, 102, 0.38)',
          transition: 'slash_wipe',
          callout: { text: 'FLASH!!', color: '#FFF5DC', x: 0.3, y: 0.3, rot: -0.12 },
          camera: { zoomStart: 1.18, zoomEnd: 1.32, panXStart: -34, panXEnd: 34, dutchAngle: -0.02 },
          actors: [
            { id: 'kaksiti', x: 0.34, facing: 1, emotion: 'proud', actType: 'lunge', manpu: 'sparkle', active: true, rimColor: '#FFD88A' },
            { id: 'awen', x: 0.66, facing: -1, emotion: 'happy', actType: 'hop', manpu: 'exclaim', active: false, rimColor: '#FAD4A6' }
          ],
          speaker: 'Kak Siti',
          speakerId: 'kaksiti',
          speakerEmotion: 'proud',
          accent: '#FFD166',
          beatPauseMs: 360,
          sfx: 'vip',
          text: 'Semua 5 pesanan viral tersaji tanpa satu pun salah racik! Kamera konten kreator sampai melongo lihat kecepatan dapur kita!'
        },
        {
          sceneId: 'street_front',
          bg: 'bg_street',
          mood: 'sunset',
          letterboxPx: 20,
          useKeyCg: true,
          celebration: true,
          overrideParticles: 'coffee_gold',
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.04, zoomEnd: 1.13, panXStart: 16, panXEnd: -16, dutchAngle: 0 },
          actors: [
            { id: 'pakhok', x: 0.36, facing: 1, emotion: 'happy', actType: 'celebrate_hop', manpu: 'sparkle', active: false, rimColor: '#FFD88A' },
            { id: 'awen', x: 0.64, facing: -1, emotion: 'proud', actType: 'celebrate_hop', manpu: 'sparkle', active: true, rimColor: '#FFD88A' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'proud',
          accent: '#52B788',
          beatPauseMs: 440,
          sfx: 'animeTwinkle',
          text: 'Bintang lima penuh di kolom komentar! Traffic pelanggan melonjak +35% dan bonus tips langsung masuk laci kas!'
        }
      ]
    },

    lose: {
      id: 'endless_flash_viral',
      won: false,
      pattern: 'defeat_despair',
      keyCgId: 'minigame_endless_flash_viral_lose',
      themeParticles: 'rain_gloom',
      openingImpact: {
        durationMs: 140,
        word: 'CHAOS!!',
        accent: '#D94E8A',
        sfx: 'defeat_scratch',
        slowMoSec: 0.56
      },
      beats: [
        {
          sceneId: 'kopitiam_rain',
          bg: 'bg_dawn',
          mood: 'rain',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.85,
          callout: { text: '1 STAR!!', color: '#E85D5D', x: 0.28, y: 0.34, rot: 0.1 },
          camera: { zoomStart: 1.24, zoomEnd: 1.06, panXStart: 24, panXEnd: -12, dutchAngle: -0.052 },
          actors: [
            { id: 'kaksiti', x: 0.34, facing: 1, emotion: 'sweat', actType: 'despair_shiver', manpu: 'sweatdrop', active: true, rimColor: '#8CB8DE' },
            { id: 'awen', x: 0.66, facing: -1, emotion: 'shock', actType: 'despair_shiver', manpu: 'head_steam', active: false, rimColor: '#8CB8DE' }
          ],
          speaker: 'Kak Siti',
          speakerId: 'kaksiti',
          speakerEmotion: 'sweat',
          accent: '#FCA5A5',
          beatPauseMs: 420,
          sfx: 'dramatic',
          text: 'Aduh Mas Awen, pesanan viral keteteran sampai ada yang ke-upload review bintang satu di FYP!'
        },
        {
          sceneId: 'kopitiam_rain',
          bg: 'bg_street',
          mood: 'rain',
          letterboxPx: 34,
          cracks: true,
          desaturate: 0.9,
          useKeyCg: true,
          transition: 'cross_dissolve',
          camera: { zoomStart: 1.16, zoomEnd: 1.03, panXStart: -10, panXEnd: -26, dutchAngle: 0.022 },
          actors: [
            { id: 'kaksiti', x: 0.36, facing: 1, emotion: 'despair', actType: 'despair_shiver', manpu: 'cloud_gloom', active: false, rimColor: '#8CB8DE' },
            { id: 'awen', x: 0.62, facing: -1, emotion: 'despair', actType: 'despair_shiver', manpu: 'head_steam', active: true, rimColor: '#8CB8DE' }
          ],
          speaker: 'Awen',
          speakerId: 'awen',
          speakerEmotion: 'despair',
          accent: '#93C5FD',
          beatPauseMs: 520,
          sfx: 'beatPauseSting',
          text: 'Reputasi turun dan pelanggan agak sepi hari ini... tapi tenang, kita buktikan konsistensi rasa untuk memulihkan nama baik Hok Seng!'
        }
      ]
    }
  }
};

export function getMinigameCutsceneScript(minigameId, won) {
  const entry = MINIGAME_CUTSCENE_SCRIPTS[minigameId];
  if (!entry) return null;
  return won ? entry.win : entry.lose;
}
