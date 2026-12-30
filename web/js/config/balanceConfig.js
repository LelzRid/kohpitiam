// KOHPITIAM — Single Source of Truth for Economy, Market, Team, Analytics & Ending Balance

export const ECONOMY_BALANCE = {
  storyCashTarget: 5000000,
  endlessCashTarget: 10000000
};

export function getCashGaugeTarget(mode = 'story') {
  return mode === 'sandbox' ? ECONOMY_BALANCE.endlessCashTarget : ECONOMY_BALANCE.storyCashTarget;
}

export const ENDLESS_RENT_BALANCE = {
  daysPerWeek: 7,
  baseWeeklyRent: 1150000,
  weeklyGrowthMultiplier: 1.15,
  roundStep: 50000
};

export const ENDLESS_SCORE_BALANCE = {
  weights: {
    perDay: 1000,
    perServed: 100,
    profitDivisor: 1000,
    perMinigameWin: 750,
    perBranch: 2500,
    perPercaya: 150,
    perData: 150
  },
  ranks: [
    { minScore: 60000, rank: 'S+', rankTitle: 'TYCOON LEGENDA NUSANTARA', rankColor: '#ffe066' },
    { minScore: 35000, rank: 'S', rankTitle: 'MASTER BUSINESS ANALYST', rankColor: '#ffd166' },
    { minScore: 20000, rank: 'A', rankTitle: 'BOS KOPITIAM TANGGUH', rankColor: '#45d19e' },
    { minScore: 10000, rank: 'B', rankTitle: 'PEJUANG UMKM HANDAL', rankColor: '#38bdf8' },
    { minScore: 4500, rank: 'C', rankTitle: 'PENGUSAHA PEMULA', rankColor: '#f4a261' },
    { minScore: 0, rank: 'D', rankTitle: 'NYARIS GULUNG TIKAR', rankColor: '#ff8585' }
  ]
};

export const MARKET_BALANCE = {
  daysPerWeek: 7,
  sandboxWeatherThresholds: {
    normalMax: 0.34,
    rainMax: 0.67
  },
  storyDay5TaxShifts: {
    kopi: 0.35,
    susu: 0.35
  },
  weeklyCycleShiftAmplitudes: {
    kopi: 0.28,
    susu: 0.25,
    telur: 0.3
  },
  volScale: {
    story: 1.0,
    sandbox: 1.45
  },
  endlessInflationPerWeek: 0.05,
  endlessInflationCap: 0.28,
  meanPullFactor: 0.28,
  weekWaveFreq: 0.9,
  weekWaveAmp: 0.08,
  storyTaxRandomFactor: 0.35,
  priceRoundStep: 50,
  historyMaxDays: 14
};

export const ROLE_SPECIALIZATIONS = {
  barista: {
    id: 'barista',
    icon: '☕',
    label: 'Barista',
    summary: 'Seduh minuman +8%',
    drinkSpeedBonus: 0.08
  },
  kasir: {
    id: 'kasir',
    icon: '🧾',
    label: 'Kasir & Frontdesk',
    summary: 'Sabar antre +10% • Speed tim +5%',
    patienceBonusPct: 10,
    teamSpeedMultAdd: 0.05
  },
  roaster: {
    id: 'roaster',
    icon: '🔥',
    label: 'Roaster & Dapur',
    summary: 'Kualitas +8 • Tips +6% • Seduh +6%',
    qualityBonus: 8,
    tipBonusRate: 0.06,
    drinkSpeedBonus: 0.06
  },
  pelayan: {
    id: 'pelayan',
    icon: '🛵',
    label: 'Pelayan & Take-out',
    summary: 'Take-out +16% • Turnover meja +10%',
    takeOutSpeedBonus: 0.16,
    tableTurnoverBonus: 0.1
  },
  logistik: {
    id: 'logistik',
    icon: '📦',
    label: 'Logistik & Gudang',
    summary: 'Waste bahan -15% • Prep dapur +5%',
    wasteReduction: 0.15,
    foodSpeedBonus: 0.05
  },
  manajer: {
    id: 'manajer',
    icon: '👑',
    label: 'Manajer Operasional',
    summary: 'Speed tim +10% • Hemat stamina -25% & moral -35%',
    teamSpeedMultAdd: 0.1,
    staminaDrainReduction: 0.25,
    moraleDecayReduction: 0.35
  }
};

export const TEAM_STATS_BALANCE = {
  soloFallback: {
    speedMult: 0.72,
    qualityBonus: 0,
    serviceBonus: 0,
    wasteReduction: 0,
    avgSpeed: 58,
    avgQuality: 70,
    avgService: 68,
    avgStamina: 100,
    avgMorale: 85,
    avgConditionPct: 100,
    restingCount: 0,
    drinkSpeedBonus: 0,
    foodSpeedBonus: 0,
    takeOutSpeedBonus: 0,
    patienceBonusPct: 0,
    tipBonusRate: 0,
    tableTurnoverBonus: 0,
    staminaDrainReduction: 0,
    moraleDecayReduction: 0,
    activeRoles: []
  },
  headcountBonusPerStaff: 0.24,
  headcountBonusMax: 0.9,
  baseSpeedMult: 0.78,
  speedBaseline: 60,
  speedDivisor: 100,
  speedScale: 0.35,
  minSpeedMult: 0.5,
  maxSpeedMult: 2.3,
  qualityBaseline: 70,
  qualityScale: 0.35,
  serviceBaseline: 68,
  serviceScale: 0.35,
  defaultCurrentStamina: 100,
  defaultMorale: 85,
  staminaPenaltyBelow: 60,
  staminaFloorMult: 0.58,
  moralePenaltyBelow: 60,
  moraleFloorMult: 0.72,
  moraleBonusAbove: 80,
  moraleBonusMax: 0.08,
  dailyStaminaBaseDrain: 18,
  dailyStaminaPerServed: 0.14,
  dailyStaminaEnduranceRef: 80,
  dailyStaminaEnduranceSlope: 0.015,
  dailyStaminaMinDrain: 8,
  dailyStaminaMaxDrain: 34,
  restStaminaRecover: 45,
  restMoraleRecover: 15,
  overworkStaminaThreshold: 35,
  overworkMoraleLoss: 10,
  lowSatThreshold: 60,
  lowSatMoraleLoss: 6,
  highSatThreshold: 82,
  highSatMoraleGain: 3,
  roleCaps: {
    drinkSpeedBonus: 0.35,
    foodSpeedBonus: 0.25,
    takeOutSpeedBonus: 0.35,
    patienceBonusPct: 25,
    tipBonusRate: 0.2,
    tableTurnoverBonus: 0.25,
    wasteReduction: 0.4,
    teamSpeedMultAdd: 0.3,
    staminaDrainReduction: 0.5,
    moraleDecayReduction: 0.6
  }
};

export const BRANCH_BALANCE = {
  autopilotMult: 0.65,
  managerBaseMult: 0.84,
  managerStatsDivisor: 300,
  managerStatsScale: 0.48,
  branchSupplyOverheadMult: 1.15,
  minCogsRatio: 0.14,
  maxCogsRatio: 0.72,
  priceRiseElasticityScale: 1.15,
  priceDiscountElasticityScale: 0.85,
  minDemandMult: 0.35,
  maxDemandMult: 1.35,
  roleFitMults: {
    preferred: 1.14,
    secondary: 1.06,
    mismatch: 0.94
  },
  campaignBonuses: {
    kampusBrosur: 0.12,
    kampusPromoEs: 0.1,
    cloudOjolEndorse: 0.14
  },
  weatherMultsByBranch: {
    cabang_kampus: { normal: 1.0, rain: 0.84, hot: 1.16 },
    cabang_cbd: { normal: 1.03, rain: 0.92, hot: 1.05 },
    cabang_cloud: { normal: 1.0, rain: 1.2, hot: 1.08 }
  },
  roundStep: 1000
};

export const STOCK_FORECAST_BALANCE = {
  halfDayCloseHour: 12,
  baseCustomers: {
    halfDay: 34,
    fullDay: 58
  },
  multipliers: {
    brosurKampus: 1.2,
    endorseOjol: 1.25,
    ojolBooth: 1.15
  },
  warmBias: {
    rain: 1.25,
    hot: 0.75,
    normal: 1.0
  },
  coldBias: {
    hot: 1.45,
    rain: 0.55,
    normal: 1.0
  },
  endorseOjolTakeOutAdd: 0.16,
  maxTakeOutRatio: 0.88,
  ingredientRatios: {
    kopi: 0.58,
    susu: 0.54,
    roti: 0.28,
    telur: 0.16,
    esgulaColdCoeff: 0.65,
    esgulaBaseCoeff: 0.35
  }
};

export const SATISFACTION_BALANCE = {
  bases: {
    taste: 84,
    speed: 82,
    comfort: 78
  },
  modifiers: {
    cheapIngredientsTastePenalty: 22,
    contaminatedTastePenalty: 30,
    teamSpeedScale: 18,
    furnitureSpeedScale: 14,
    failRateSpeedPenalty: 45,
    jukirComfortPenalty: 20,
    ormasBannerComfortPenalty: 22,
    halfTablesComfortPenalty: 18,
    acHotComfortBonus: 10
  },
  clamp: {
    min: 20,
    max: 100
  },
  weights: {
    taste: 0.4,
    speed: 0.3,
    comfort: 0.3
  }
};

export const CLOSING_BALANCE = {
  defaultBankInterestRate: 0.025,
  rentCycleDays: 7,
  jukirRevenueCutRate: 0.05,
  prunedMenuWasteMult: 0.72,
  fifoAuditWasteMult: 0.72,
  perishableMinStockToSpoil: 5,
  perishableSafeBuffer: 4,
  trustFeedback: {
    gainMinSatisfaction: 88,
    gainMinServed: 18,
    gainDelta: 1,
    lossBelowSatisfaction: 55,
    lossDelta: -1
  }
};

export const ANALYTICS_BALANCE = {
  defaultAvgHppRatio: 30,
  defaultAvgGrossMargin: 70
};

export const COMPETITOR_BALANCE = {
  bryan: {
    sinFreq: 1.3,
    sinAmp: 0.06,
    premiumMult: 1.22,
    day1BannerDiscountMult: 0.75,
    roundStep: 1000
  }
};

export const ENDING_BALANCE = {
  bankKasMin: ECONOMY_BALANCE.storyCashTarget,
  ending1: {
    percayaMin: 6,
    dataMin: 4
  },
  ending2: {
    dataMin: 7,
    percayaMin: -2,
    percayaMax: 6
  },
  ending3: {
    kasMin: ECONOMY_BALANCE.storyCashTarget,
    kasMax: 5500000,
    percayaMin: 9
  },
  ending4: {
    kasMin: 8000000,
    percayaMax: -3,
    exploitativeFlagsPercayaMax: -1
  },
  ending5: {
    percayaMax: 2
  },
  ending6: {
    kasMin: 6000000,
    dataMin: 7
  },
  groupAFallback: {
    goodPercayaMin: 6,
    upetiPercayaMax: 2
  },
  ending7: {
    percayaMin: 7,
    dataMin: 5
  },
  ending8: {
    kasMin: 3000000,
    dataMin: 5,
    percayaMin: 5
  }
};

export const PREP_BALANCE = {
  baTasks: {
    day1: {
      pruneMenuDataDelta: 1,
      keepHeritagePercayaDelta: 1
    },
    day2: {
      bundleDataDelta: 1,
      bundlePercayaDelta: 1,
      raisePriceMult: 1.2,
      raisePriceRoundStep: 1000,
      raisePricePercayaDelta: -1
    },
    day3: {
      rejectDartoPercayaDelta: 2,
      rejectDartoDataDelta: 1,
      acceptDartoCashGain: 450000,
      acceptDartoPercayaDelta: -2,
      cheapKopiPriceMult: 0.5
    },
    day4: {
      paySitiCost: 800000,
      paySitiPercayaDelta: 3,
      paySitiMorale: 100,
      letSitiGoPercayaDelta: -2
    },
    day5: {
      rejectBryanPercayaDelta: 2,
      rejectBryanDataDelta: 1,
      keepBryanCashGain: 350000,
      keepBryanPercayaDelta: -2
    },
    day6: {
      promoEsCost: 400000,
      promoEsDataDelta: 1,
      holdCashDataDelta: 1,
      franchiseLoanCashGain: 1500000,
      franchiseLoanDataDelta: 1
    }
  },
  hrTraining: {
    cost: 50000,
    moraleGain: 15,
    staminaRecover: 25,
    maxMorale: 100,
    speedGain: 3,
    serviceGain: 3,
    maxStat: 99,
    percayaGain: 1,
    maxSessionsPerDay: 1
  },
  interior: {
    sellRefundRate: 0.7
  },
  pricing: {
    priceStep: 1000,
    marginGoodMin: 55,
    marginMidMin: 35,
    moodExpensiveMult: 1.2,
    moodCheapMult: 0.9
  }
};

export const MINIGAME_CONSEQUENCES = {
  day1_banner: {
    win: { data: 1 },
    lose: {}
  },
  day2_jukir: {
    win: {},
    lose: { ormasFailedDelta: 1 }
  },
  day3_ormas: {
    win: { data: 2, percaya: 1 },
    loseOrmasFailedDelta: 1,
    losePay: { cash: -600000, percaya: -1, illegalSurcharge: 600000 },
    loseRefuse: {}
  },
  day4_traffic: {
    win: {},
    lose: { stockKeepRatio: 0.6 }
  },
  day5_rats: {
    win: {},
    loseServe: { percaya: -4 },
    loseDiscard: { stockKeepRatio: 0.5, data: 1 }
  },
  day6_audit: {
    win: { data: 2, percaya: 2 },
    lose: { cash: -1000000, illegalSurcharge: 1000000 }
  },
  endless_espresso_rush: {
    win: { data: 1 },
    lose: { cash: -450000, illegalSurcharge: 450000 }
  },
  endless_bpom_inspect: {
    win: { percaya: 2 },
    lose: { cash: -650000, percaya: -2, illegalSurcharge: 650000 }
  },
  endless_fake_qris: {
    win: { data: 2 },
    lose: { cash: -550000, illegalSurcharge: 550000 }
  },
  endless_blackout: {
    win: { data: 1 },
    lose: { cash: -400000, stockKeepRatio: 0.5, illegalSurcharge: 400000 }
  },
  endless_flash_viral: {
    win: { cash: 200000, percaya: 1 },
    lose: { percaya: -2 }
  }
};

export const MINIGAME_BALANCE = {
  endlessTrigger: {
    minDay: 2,
    dailyChance: 0.3
  },
  day1_banner: {
    durationSec: 30,
    urgentSec: 6,
    knotCount: 4
  },
  day2_jukir: {
    durationSec: 35,
    targetHits: 8,
    citizenScorePenalty: 1,
    spawnIntervalSec: 0.52,
    jukirChance: 0.86,
    jukirStaySec: 2.1,
    citizenStaySec: 1.15,
    urgentSec: 6
  },
  day3_ormas: {
    durationSec: 48,
    claimCount: 4,
    wrongMatchTimePenaltySec: 1,
    minTimeAfterPenaltySec: 1,
    urgentSec: 8
  },
  day4_traffic: {
    durationSec: 60,
    urgentSec: 8
  },
  day5_rats: {
    durationSec: 20,
    initialHp: 100,
    ratDamage: 12,
    spawnIntervalSec: 0.92,
    ratSpeedMin: 52,
    ratSpeedRange: 34,
    urgentSec: 6
  },
  day6_audit: {
    durationSec: 65,
    targetSpots: 5,
    urgentSec: 8
  },
  day7_duel: {
    durationPerQuestionSec: 60,
    readPauseSec: 15,
    hintFreeFirstOpen: true,
    feedbackReadMs: 2800,
    totalQuestions: 3,
    minCorrectToWin: 2,
    urgentSec: 8
  },
  endless_espresso_rush: {
    baseTargetHits: 5,
    maxTargetHits: 8,
    weekPerExtraHit: 2,
    baseDurationSec: 23,
    minDurationSec: 16,
    baseNeedleSpeed: 1.35,
    weekNeedleSpeedAdd: 0.16,
    hitNeedleSpeedAdd: 0.18,
    baseZoneWidth: 0.24,
    weekZoneShrink: 0.015,
    minInitialZoneWidth: 0.13,
    hitZoneShrinkMult: 0.92,
    minHitZoneWidth: 0.11,
    missTimePenaltySec: 2,
    minTimeAfterPenaltySec: 1,
    maxMisses: 4,
    urgentSec: 6
  },
  endless_bpom_inspect: {
    baseDurationSec: 20,
    minDurationSec: 14,
    weekPerSecReduction: 2,
    targetBadItems: 7,
    wrongClickTimePenaltySec: 3,
    minTimeAfterPenaltySec: 1,
    urgentSec: 6
  },
  endless_fake_qris: {
    durationSec: 24,
    totalCases: 5,
    minCorrectToWin: 4,
    urgentSec: 6
  },
  endless_blackout: {
    durationSec: 20,
    initialPower: 20,
    targetPower: 100,
    crankGain: 7,
    tripIntervalMs: 2800,
    tripPowerLoss: 4,
    minPowerAfterTrip: 5,
    urgentSec: 6
  },
  endless_flash_viral: {
    durationSec: 23,
    targetOrders: 5,
    wrongStepTimePenaltySec: 2,
    minTimeAfterPenaltySec: 1,
    urgentSec: 6
  }
};

export const WHATIF_BALANCE = {
  priceRiseElasticityScale: 1.15,
  priceDiscountElasticityScale: 0.85,
  minVolumeMult: 0.25,
  maxVolumeMult: 1.45,
  staffSpeedToVolumeScale: 0.45,
  personaBaseWeights: {
    mahasiswa: 25,
    pekerja: 31.5,
    ojol: 24,
    engkong: 18
  },
  personaModifiers: {
    brosurKampusMahasiswaAdd: 18,
    trafficBonusMahasiswaAdd: 10,
    ojolPromoOjolAdd: 22,
    ojolPromoPekerjaAdd: 10,
    jukirOjolMult: 0.5,
    jukirMahasiswaMult: 0.65
  },
  storyHorizonTargetDay: 8,
  endlessHorizonDays: 7
};

export const BANK_LOAN_BALANCE = {
  storyMaxDebt: 4500000,
  endlessBaseMaxDebt: 6500000,
  endlessPerBranchBonus: 2500000,
  endlessMaxDebtCap: 14000000,
  partialRepayStep: 500000
};

export const OPS_BOOST_BALANCE = {
  activeDurationSec: 4.5,
  cooldownSec: 12.0,
  prepSpeedMultiplier: 1.85,
  targetInstantTrimRatio: 0.25,
  minPrepLeftAfterTrimSec: 0.25,
  targetPatienceGainRatio: 0.12
};

export const BOND_PERKS_BALANCE = {
  pakhok: {
    threshold: 4,
    ingredientCostDiscount: 0.06,
    title: 'Jaringan Pemasok Lama 1998',
    bonusDialog: 'Ayah sudah hubungi pemasok lama di pasar induk — harga beli bahan baku kita dapat diskon sahabat!'
  },
  kaksiti: {
    threshold: 4,
    moraleDecayReduction: 0.3,
    teamSpeedBonus: 0.05,
    title: 'Semangat Dapur Keluarga',
    bonusDialog: 'Selama saya di dapur bareng Mas Awen, moral tim makin tahan banting dan ritme seduh makin sigap!'
  },
  engkong: {
    threshold: 4,
    crisisPenaltyReduction: 0.25,
    engkongTipBonus: 0.1,
    generalTipBonus: 0.03,
    title: 'Solidaritas Warga Pecinan',
    bonusDialog: 'Warga Pecinan ikut pasang badan! Denda krisis lapangan kepangkas dan pelanggan lama makin royal kasih tips!'
  },
  ratna: {
    threshold: 3,
    loanInterestDiscount: 0.2,
    loanCreditLimitBonus: 1000000,
    title: 'Kredibilitas Kreditur Bank',
    bonusDialog: 'Pembukuan Anda sangat rapi, Saudara Awen. Bank menyetujui ekstra plafon & diskon bunga untuk pinjaman baru.'
  },
  bryan: {
    threshold: 2,
    rivalCrossTrafficBonus: 0.08,
    unlocksMarketIntel: true,
    title: 'Respek & Intelijen Rival',
    bonusDialog: 'Jujur, analisismu tajam Wen. Pelanggan kafeku ikut penasaran nyebrang, plus ini intel peluang harga bahan!'
  }
};
